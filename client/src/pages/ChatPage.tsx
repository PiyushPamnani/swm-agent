import { useCallback } from "react";
import { Alert, Box, Snackbar } from "@mui/material";
import { useNavigate, useOutletContext, useParams } from "react-router-dom";
import { AppHeader } from "../components/AppHeader";
import { ChatWindow } from "../components/ChatWindow";
import { ChatInput } from "../components/ChatInput";
import { useChat } from "../hooks/useChat";
import type { LayoutContext } from "../components/Layout";

export const ChatPage = () => {
  const { threadId } = useParams<{ threadId: string }>();
  const navigate = useNavigate();
  const {
    onMenuClick,
    notifyThreadListChanged,
    sessionEpoch,
    sessionAssignedThreadId,
    assignSessionThread,
    startNewOrder,
  } = useOutletContext<LayoutContext>();

  const handleThreadResolved = useCallback(
    (id: string) => {
      assignSessionThread(id);
      navigate(`/t/${id}`, { replace: true });
      notifyThreadListChanged();
    },
    [assignSessionThread, navigate, notifyThreadListChanged],
  );

  const handleThreadNotFound = useCallback(() => {
    navigate("/", { replace: true });
  }, [navigate]);

  const sessionKey =
    threadId && threadId === sessionAssignedThreadId
      ? `session-${sessionEpoch}`
      : (threadId ?? `session-${sessionEpoch}`);

  return (
    <ChatPanel
      key={sessionKey}
      threadId={threadId ?? null}
      onMenuClick={onMenuClick}
      onNewOrder={startNewOrder}
      onThreadResolved={handleThreadResolved}
      onThreadNotFound={handleThreadNotFound}
    />
  );
};

interface ChatPanelProps {
  threadId: string | null;
  onMenuClick: () => void;
  onNewOrder: () => void;
  onThreadResolved: (id: string) => void;
  onThreadNotFound: () => void;
}

const ChatPanel = ({
  threadId,
  onMenuClick,
  onNewOrder,
  onThreadResolved,
  onThreadNotFound,
}: ChatPanelProps) => {
  const {
    messages,
    threadTitle,
    isStreaming,
    isLoadingHistory,
    error,
    sendMessage,
    clearError,
  } = useChat({ threadId, onThreadResolved, onThreadNotFound });

  return (
    <Box
      sx={{
        height: "100%",
        display: "flex",
        flexDirection: "column",
        minWidth: 0,
      }}
    >
      <AppHeader
        threadTitle={threadTitle}
        onNewOrder={onNewOrder}
        newOrderDisabled={isStreaming}
        onMenuClick={onMenuClick}
      />

      <ChatWindow
        messages={messages}
        isLoadingHistory={isLoadingHistory}
        isStreaming={isStreaming}
        onSelectOption={sendMessage}
      />

      <Box sx={{ px: { xs: 1.5, sm: 3 }, pb: { xs: 1.5, sm: 2.5 }, pt: 1 }}>
        <ChatInput
          disabled={isStreaming || isLoadingHistory}
          onSend={sendMessage}
          threadId={threadId}
        />
      </Box>

      <Snackbar
        open={Boolean(error)}
        autoHideDuration={5000}
        onClose={clearError}
        anchorOrigin={{ vertical: "bottom", horizontal: "center" }}
      >
        <Alert
          severity="error"
          onClose={clearError}
          variant="filled"
          sx={{ borderRadius: 3 }}
        >
          {error}
        </Alert>
      </Snackbar>
    </Box>
  );
};
