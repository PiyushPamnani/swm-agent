import { Avatar, Box, Paper, Stack, Typography } from "@mui/material";
import CakeRoundedIcon from "@mui/icons-material/CakeRounded";
import type { ChatMessage } from "../types/chat";
import { QuestionOptions } from "./QuestionOptions";
import { TypingIndicator } from "./TypingIndicator";
import { formatMessageText } from "../utils/formatText";

interface MessageBubbleProps {
  message: ChatMessage;
  showOptions: boolean;
  optionsDisabled: boolean;
  onSelectOption: (value: string) => void;
}

export const MessageBubble = ({
  message,
  showOptions,
  optionsDisabled,
  onSelectOption,
}: MessageBubbleProps) => {
  const isUser = message.role === "user";
  const showTyping = message.streaming && message.text.length === 0;

  return (
    <Stack
      direction="row"
      sx={{
        justifyContent: isUser ? "flex-end" : "flex-start",
        alignItems: "flex-end",
        gap: 1,
        width: "100%",
      }}
    >
      {!isUser && (
        <Avatar
          sx={{
            width: 30,
            height: 30,
            bgcolor: "secondary.light",
            color: "secondary.dark",
            display: { xs: "none", sm: "flex" },
          }}
        >
          <CakeRoundedIcon sx={{ fontSize: 18 }} />
        </Avatar>
      )}

      <Paper
        elevation={0}
        sx={{
          px: 2,
          py: 1.25,
          maxWidth: { xs: "84%", sm: "72%", md: "62%" },
          borderRadius: 3,
          ...(isUser
            ? {
                bgcolor: "primary.main",
                color: "primary.contrastText",
                borderBottomRightRadius: 6,
              }
            : {
                bgcolor: "background.paper",
                color: "text.primary",
                border: "1px solid",
                borderColor: "divider",
                borderBottomLeftRadius: 6,
              }),
        }}
      >
        {showTyping ? (
          <TypingIndicator />
        ) : (
          <>
            {message.imageUrl && (
              <Box
                component="img"
                src={message.imageUrl}
                alt="Attached reference"
                loading="lazy"
                sx={{
                  display: "block",
                  width: "100%",
                  maxWidth: { xs: 200, sm: 240 },
                  maxHeight: { xs: 200, sm: 240 },
                  objectFit: "cover",
                  borderRadius: 2,
                  mb: message.text ? 1 : 0,
                }}
              />
            )}
            {message.text && (
              <Typography
                component="div"
                variant="body2"
                sx={{
                  whiteSpace: "pre-wrap",
                  wordBreak: "break-word",
                  lineHeight: 1.6,
                }}
              >
                {formatMessageText(message.text)}
              </Typography>
            )}
          </>
        )}

        {!isUser &&
          showOptions &&
          message.options &&
          message.options.length > 0 && (
            <QuestionOptions
              options={message.options}
              allowOther={Boolean(message.allowOther)}
              disabled={optionsDisabled}
              onSelect={onSelectOption}
            />
          )}
      </Paper>

      {isUser && <Box sx={{ width: { xs: 0, sm: 30 } }} />}
    </Stack>
  );
};
