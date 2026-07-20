import { useState } from "react";
import {
  Box,
  Chip,
  IconButton,
  InputAdornment,
  Stack,
  TextField,
} from "@mui/material";
import SendRoundedIcon from "@mui/icons-material/SendRounded";
import EditRoundedIcon from "@mui/icons-material/EditRounded";

interface QuestionOptionsProps {
  options: string[];
  allowOther: boolean;
  disabled?: boolean;
  onSelect: (value: string) => void;
}

export const QuestionOptions = ({
  options,
  allowOther,
  disabled = false,
  onSelect,
}: QuestionOptionsProps) => {
  const [showOtherInput, setShowOtherInput] = useState(false);
  const [otherValue, setOtherValue] = useState("");

  if (options.length === 0 && !allowOther) return null;

  const submitOther = () => {
    const trimmed = otherValue.trim();
    if (!trimmed) return;
    onSelect(trimmed);
    setOtherValue("");
    setShowOtherInput(false);
  };

  return (
    <Box sx={{ mt: 1.25 }}>
      <Stack direction="row" sx={{ flexWrap: "wrap", gap: 1 }}>
        {options.map((option) => (
          <Chip
            key={option}
            label={option}
            clickable={!disabled}
            disabled={disabled}
            onClick={() => onSelect(option)}
            variant="outlined"
            sx={{
              borderColor: "secondary.main",
              borderWidth: 1.5,
              bgcolor: "background.paper",
              "&:hover": { bgcolor: "secondary.light" },
              px: 0.5,
            }}
          />
        ))}
        {allowOther && !showOtherInput && (
          <Chip
            icon={<EditRoundedIcon sx={{ fontSize: 16 }} />}
            label="Other"
            clickable={!disabled}
            disabled={disabled}
            onClick={() => setShowOtherInput(true)}
            variant="outlined"
            sx={{
              borderStyle: "dashed",
              borderColor: "text.secondary",
              px: 0.5,
            }}
          />
        )}
      </Stack>

      {allowOther && showOtherInput && (
        <TextField
          autoFocus
          fullWidth
          size="small"
          placeholder="Type your own answer..."
          value={otherValue}
          disabled={disabled}
          onChange={(e) => setOtherValue(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter") {
              e.preventDefault();
              submitOther();
            }
          }}
          sx={{ mt: 1, maxWidth: 320 }}
          slotProps={{
            input: {
              endAdornment: (
                <InputAdornment position="end">
                  <IconButton
                    size="small"
                    color="primary"
                    disabled={disabled || !otherValue.trim()}
                    onClick={submitOther}
                  >
                    <SendRoundedIcon fontSize="small" />
                  </IconButton>
                </InputAdornment>
              ),
            },
          }}
        />
      )}
    </Box>
  );
};
