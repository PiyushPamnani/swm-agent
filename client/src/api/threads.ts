import { API_BASE_URL } from "./config";

export interface ThreadSummary {
  id: string;
  title: string | null;
  createdAt?: string;
  updatedAt?: string;
}

export interface ThreadMessage {
  role: string;
  content: string;
  imageContent?: string;
}

const json = async <T>(response: Response): Promise<T> => {
  if (!response.ok) {
    const body = await response.json().catch(() => undefined);
    throw new Error(
      body?.error ?? `Request failed with status ${response.status}`,
    );
  }
  return response.json() as Promise<T>;
};

export const fetchThreads = async (): Promise<ThreadSummary[]> => {
  const response = await fetch(`${API_BASE_URL}/api/threads`, {
    credentials: "include",
  });
  const data = await json<{ threads: ThreadSummary[] }>(response);
  return data.threads;
};

export const fetchThreadMessages = async (
  threadId: string,
): Promise<ThreadMessage[]> => {
  const response = await fetch(
    `${API_BASE_URL}/api/threads/${threadId}/messages`,
    {
      credentials: "include",
    },
  );
  const data = await json<{ messages: ThreadMessage[] }>(response);
  return data.messages;
};

export const deleteThread = async (threadId: string): Promise<void> => {
  const response = await fetch(`${API_BASE_URL}/api/threads/${threadId}`, {
    method: "DELETE",
    credentials: "include",
  });
  if (!response.ok && response.status !== 204) {
    const body = await response.json().catch(() => undefined);
    throw new Error(
      body?.error ?? `Request failed with status ${response.status}`,
    );
  }
};
