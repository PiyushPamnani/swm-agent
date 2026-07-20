import { API_BASE_URL } from "./config";

interface ThreadEventData {
  threadId: string;
  title?: string;
}

interface ErrorEventData {
  message: string;
}

export interface StreamChatHandlers {
  onThread?: (data: ThreadEventData) => void;
  onDelta?: (text: string) => void;
  onDone?: (data: ThreadEventData) => void;
  onError?: (message: string) => void;
}

export const streamChat = async (
  args: { message: string; imageUrl?: string; threadId: string | null },
  handlers: StreamChatHandlers,
  signal?: AbortSignal,
): Promise<void> => {
  const response = await fetch(`${API_BASE_URL}/api/chat`, {
    method: "POST",
    credentials: "include",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      message: args.message,
      imageUrl: args.imageUrl,
      threadId: args.threadId ?? undefined,
    }),
    signal,
  });

  if (!response.ok || !response.body) {
    let message = `Request failed with status ${response.status}`;
    try {
      const body = await response.json();
      if (body?.error) message = body.error;
    } catch {
      console.error("Failed to parse error response body as JSON");
    }
    throw new Error(message);
  }

  const reader = response.body.getReader();
  const decoder = new TextDecoder();
  let buffer = "";

  while (true) {
    const { value, done } = await reader.read();
    if (done) break;
    buffer += decoder.decode(value, { stream: true });

    let boundary = buffer.indexOf("\n\n");
    while (boundary !== -1) {
      const rawEvent = buffer.slice(0, boundary);
      buffer = buffer.slice(boundary + 2);
      handleEventFrame(rawEvent, handlers);
      boundary = buffer.indexOf("\n\n");
    }
  }
};

const handleEventFrame = (
  rawEvent: string,
  handlers: StreamChatHandlers,
): void => {
  const eventMatch = /^event:\s*(.*)$/m.exec(rawEvent);
  const dataMatch = /^data:\s*(.*)$/m.exec(rawEvent);
  if (!dataMatch) return;

  const eventName = eventMatch?.[1]?.trim() ?? "message";
  let data: unknown;
  try {
    data = JSON.parse(dataMatch[1]);
  } catch {
    return;
  }

  switch (eventName) {
    case "thread":
      handlers.onThread?.(data as ThreadEventData);
      break;
    case "delta":
      handlers.onDelta?.((data as { text: string }).text);
      break;
    case "done":
      handlers.onDone?.(data as ThreadEventData);
      break;
    case "error":
      handlers.onError?.((data as ErrorEventData).message);
      break;
  }
};
