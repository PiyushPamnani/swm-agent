import { useEffect, useRef } from "react";
import { Box, CircularProgress, Stack, Typography } from "@mui/material";
import CakeRoundedIcon from "@mui/icons-material/CakeRounded";
import { MessageBubble } from "./MessageBubble";
import type { ChatMessage } from "../types/chat";
import { colors } from "../theme/colors";
import { theme } from "../theme/theme";

interface ChatWindowProps {
  messages: ChatMessage[];
  isLoadingHistory: boolean;
  isStreaming: boolean;
  onSelectOption: (value: string) => void;
}

export const ChatWindow = ({
  messages,
  isLoadingHistory,
  isStreaming,
  onSelectOption,
}: ChatWindowProps) => {
  const bottomRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth", block: "end" });
  }, [messages.length, messages[messages.length - 1]?.text]);

  if (isLoadingHistory) {
    return (
      <Box
        sx={{
          flex: 1,
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
        }}
      >
        <CircularProgress
          size={28}
          sx={{ color: theme.palette.secondary.main }}
        />
      </Box>
    );
  }

  if (messages.length === 0) {
    return (
      <Box
        sx={{
          flex: 1,
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          justifyContent: "center",
          textAlign: "center",
          px: 3,
          gap: 1.5,
        }}
      >
        <Box
          sx={{
            width: 64,
            height: 64,
            borderRadius: "50%",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            bgcolor: colors.pink[100],
            color: colors.pink[500],
            mb: 1,
          }}
        >
          <CakeRoundedIcon sx={{ fontSize: 32 }} />
        </Box>
        <Typography variant="h6" sx={{ fontFamily: theme.typography.h6 }}>
          Let's plan your cake!
        </Typography>
        <Typography
          variant="body2"
          color="text.secondary"
          sx={{ maxWidth: 320 }}
        >
          Say hello to get started — the assistant will walk you through
          flavours, sizes and delivery details.
        </Typography>
      </Box>
    );
  }

  return (
    <Box
      sx={{
        flex: 1,
        overflowY: "auto",
        px: { xs: 1.5, sm: 3 },
        py: 2,
      }}
    >
      <Stack sx={{ gap: 1.75, mx: "auto" }}>
        {messages.map((message, index) => (
          <MessageBubble
            key={message.id}
            message={message}
            showOptions={index === messages.length - 1 && !isStreaming}
            optionsDisabled={isStreaming}
            onSelectOption={onSelectOption}
          />
        ))}
        <div ref={bottomRef} />
      </Stack>
    </Box>
  );
};
