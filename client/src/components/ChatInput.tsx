import { useState, type KeyboardEvent } from "react";
import {
  Box,
  CircularProgress,
  IconButton,
  Paper,
  TextField,
  Typography,
} from "@mui/material";
import Dropzone from "react-dropzone";

import { uploadImage } from "../api/upload-image";
import {
  CloseRounded,
  AttachFileRounded,
  SendRounded,
} from "@mui/icons-material";

interface ChatInputProps {
  disabled: boolean;
  onSend: (text: string, imageUrl?: string) => void;
  threadId: string | null;
}

export const ChatInput = ({ disabled, onSend, threadId }: ChatInputProps) => {
  const [value, setValue] = useState("");
  const [imageUrls, setImageUrls] = useState({
    url: "",
    thumbnailUrl: "",
  });
  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState("");

  const handleSend = () => {
    const trimmed = value.trim();
    const hasImage = Boolean(imageUrls.url);
    if ((!trimmed && !hasImage) || disabled || uploading) return;
    onSend(trimmed, imageUrls.url || undefined);
    setValue("");
    setImageUrls({ url: "", thumbnailUrl: "" });
  };

  const handleKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  return (
    <Dropzone
      accept={{
        "image/jpeg": [],
        "image/jpg": [],
        "image/png": [],
        "image/webp": [],
      }}
      multiple={false}
      maxSize={10 * 1024 * 1024}
      noClick
      noKeyboard
      noDrag={false}
      onDrop={async (acceptedFiles, fileRejections) => {
        if (fileRejections.length > 0) {
          const reason = fileRejections[0].errors[0]?.code;
          setUploadError(
            reason === "file-too-large"
              ? "That image is over 10MB — please choose a smaller one."
              : "Please choose a JPEG, PNG, or WEBP image.",
          );
          return;
        }

        const file = acceptedFiles[0];
        if (!file) return;

        setUploadError("");
        setUploading(true);
        try {
          const data = await uploadImage(file, threadId);
          setImageUrls({ url: data?.url, thumbnailUrl: data?.thumbnailUrl });
        } catch (error) {
          console.error("Error uploading the image. Please try again", error);
          setUploadError("Upload failed. Please try again.");
        } finally {
          setUploading(false);
        }
      }}
    >
      {({ getRootProps, getInputProps, open, isDragAccept, isDragReject }) => (
        <div
          {...getRootProps({
            className: "dropzone",
          })}
        >
          <input {...getInputProps()} />
          <Paper
            elevation={0}
            sx={{
              p:
                uploading ||
                uploadError ||
                (imageUrls.thumbnailUrl && imageUrls.url)
                  ? 3
                  : 1,
              pb:
                uploading || (imageUrls.thumbnailUrl && imageUrls.url)
                  ? 1.5
                  : 1,
              display: "flex",
              alignItems: "flex-end",
              gap: 1,
              borderRadius: 4,
              border: "1px solid",
              borderColor: isDragAccept
                ? "success.main"
                : isDragReject
                  ? "error.main"
                  : "divider",
              bgcolor: "background.paper",
            }}
          >
            <Box
              sx={{
                display: "flex",
                flexDirection: "column",
                gap: 1,
                width: "100%",
              }}
            >
              {uploading && (!imageUrls.thumbnailUrl || !imageUrls.url) ? (
                <Box
                  sx={{
                    height: 80,
                    width: 70,
                    borderRadius: "18px",
                    border: "1px solid",
                    borderColor: "divider",
                    bgcolor: "background.paper",
                    display: "flex",
                    justifyContent: "center",
                    alignItems: "center",
                  }}
                >
                  <CircularProgress
                    size={22}
                    sx={{ color: "secondary.main" }}
                  />
                </Box>
              ) : imageUrls.thumbnailUrl || imageUrls.url ? (
                <Box
                  sx={{
                    position: "relative",
                    height: 80,
                    width: 70,
                    bgcolor: "background.paper",
                  }}
                >
                  <Box
                    component="img"
                    src={imageUrls.thumbnailUrl || imageUrls.url}
                    alt="Preview"
                    sx={{
                      width: "100%",
                      height: "100%",
                      objectFit: "cover",
                      borderRadius: "18px",
                    }}
                  />

                  <IconButton
                    size="small"
                    onClick={() => setImageUrls({ url: "", thumbnailUrl: "" })}
                    sx={{
                      position: "absolute",
                      top: -8,
                      right: -8,
                      bgcolor: "background.paper",
                      boxShadow: 1,
                      "&:hover": { bgcolor: "background.paper" },
                    }}
                  >
                    <CloseRounded fontSize="small" />
                  </IconButton>
                </Box>
              ) : null}

              {uploadError && (
                <Typography variant="caption" color="error.main" sx={{ px: 1 }}>
                  {uploadError}
                </Typography>
              )}

              <Box sx={{ width: "100%", flex: 1 }}>
                <TextField
                  fullWidth
                  multiline
                  maxRows={4}
                  variant="standard"
                  placeholder="Type your message..."
                  value={value}
                  disabled={disabled}
                  onChange={(e) => setValue(e.target.value)}
                  onKeyDown={handleKeyDown}
                  slotProps={{ input: { disableUnderline: true } }}
                  sx={{
                    px: 1.25,
                    py: 0.5,
                  }}
                />
              </Box>
            </Box>
            <Box
              sx={{
                pb: 0.25,
                pr: 0.25,
                display: "flex",
                flexDirection: "row",
                gap: 1.5,
              }}
            >
              <IconButton
                color="primary"
                onClick={open}
                disabled={
                  disabled ||
                  uploading ||
                  !!(imageUrls.url || imageUrls.thumbnailUrl)
                }
                sx={{
                  bgcolor: "secondary.main",
                  color: "secondary.contrastText",
                  "&:hover": { bgcolor: "secondary.dark" },
                  "&.Mui-disabled": { bgcolor: "action.disabledBackground" },
                }}
              >
                <AttachFileRounded fontSize="small" />
              </IconButton>

              <IconButton
                color="primary"
                onClick={handleSend}
                disabled={
                  disabled || uploading || (!value.trim() && !imageUrls.url)
                }
                sx={{
                  bgcolor: "primary.main",
                  color: "primary.contrastText",
                  "&:hover": { bgcolor: "primary.dark" },
                  "&.Mui-disabled": { bgcolor: "action.disabledBackground" },
                }}
              >
                <SendRounded fontSize="small" />
              </IconButton>
            </Box>
          </Paper>
        </div>
      )}
    </Dropzone>
  );
};
