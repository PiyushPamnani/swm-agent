import { useCallback, useEffect, useRef, useState } from "react";
import { streamChat } from "../api/chat";
import { fetchThreadMessages } from "../api/threads";
import {
  parseAssistantMessage,
  stripPartialMarkerTail,
} from "../utils/parseAssistantMessage";
import type { ChatMessage } from "../types/chat";

const makeId = (): string => {
  return crypto.randomUUID();
};

interface UseChatOptions {
  threadId: string | null;
  onThreadResolved: (threadId: string) => void;
  onThreadNotFound: () => void;
}

export const useChat = ({
  threadId: routeThreadId,
  onThreadResolved,
  onThreadNotFound,
}: UseChatOptions) => {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [threadTitle, setThreadTitle] = useState<string | null>(null);
  const [isStreaming, setIsStreaming] = useState(false);
  const [isLoadingHistory, setIsLoadingHistory] = useState(
    Boolean(routeThreadId),
  );
  const [error, setError] = useState<string | null>(null);

  const assistantMessageIdRef = useRef<string | null>(null);
  const rawTextRef = useRef("");
  const threadIdRef = useRef<string | null>(routeThreadId);
  const onThreadResolvedRef = useRef(onThreadResolved);
  const onThreadNotFoundRef = useRef(onThreadNotFound);
  useEffect(() => {
    onThreadResolvedRef.current = onThreadResolved;
    onThreadNotFoundRef.current = onThreadNotFound;
  });

  useEffect(() => {
    if (!routeThreadId) return;

    let cancelled = false;
    fetchThreadMessages(routeThreadId)
      .then((history) => {
        if (cancelled) return;
        setMessages(
          history
            .filter((m) => m.role === "user" || m.role === "assistant")
            .map((m) => {
              if (m.role === "assistant") {
                const parsed = parseAssistantMessage(m.content);
                return {
                  id: makeId(),
                  role: "assistant",
                  text: parsed.text,
                  options: parsed.options,
                  allowOther: parsed.allowOther,
                } satisfies ChatMessage;
              }
              return {
                id: makeId(),
                role: "user",
                text: m.content,
                imageUrl: m.imageContent,
              } satisfies ChatMessage;
            }),
        );
      })
      .catch(() => {
        if (!cancelled) onThreadNotFoundRef.current();
      })
      .finally(() => {
        if (!cancelled) setIsLoadingHistory(false);
      });

    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const sendMessage = useCallback(
    async (text: string, imageUrl?: string) => {
      const trimmed = text.trim();
      if ((!trimmed && !imageUrl) || isStreaming) return;

      setError(null);
      setMessages((prev) => [
        ...prev,
        { id: makeId(), role: "user", text: trimmed, imageUrl },
      ]);

      const assistantId = makeId();
      assistantMessageIdRef.current = assistantId;
      rawTextRef.current = "";
      setMessages((prev) => [
        ...prev,
        { id: assistantId, role: "assistant", text: "", streaming: true },
      ]);
      setIsStreaming(true);

      const updateAssistant = (patch: Partial<ChatMessage>) => {
        setMessages((prev) =>
          prev.map((m) => (m.id === assistantId ? { ...m, ...patch } : m)),
        );
      };

      try {
        await streamChat(
          { message: trimmed, imageUrl, threadId: threadIdRef.current },
          {
            onThread: (data) => {
              const isNewThread = data.threadId !== threadIdRef.current;
              threadIdRef.current = data.threadId;
              if (isNewThread) onThreadResolvedRef.current(data.threadId);
              if (data.title) setThreadTitle(data.title);
            },
            onDelta: (chunk) => {
              rawTextRef.current += chunk;
              updateAssistant({
                text: stripPartialMarkerTail(rawTextRef.current),
              });
            },
            onDone: (data) => {
              const parsed = parseAssistantMessage(rawTextRef.current);
              updateAssistant({
                text: parsed.text,
                options: parsed.options,
                allowOther: parsed.allowOther,
                streaming: false,
              });
              if (data.title) setThreadTitle(data.title);
            },
            onError: (message) => {
              updateAssistant({
                text: "Sorry, something went wrong on our end. Please try sending that again.",
                streaming: false,
              });
              setError(message);
            },
          },
        );
      } catch (err) {
        updateAssistant({
          text: "Sorry, I couldn't reach the server. Please check your connection and try again.",
          streaming: false,
        });
        setError(err instanceof Error ? err.message : "Something went wrong.");
      } finally {
        setIsStreaming(false);
      }
    },
    [isStreaming],
  );

  return {
    messages,
    threadTitle,
    isStreaming,
    isLoadingHistory,
    error,
    sendMessage,
    clearError: () => setError(null),
  };
};
