import { Box, keyframes } from "@mui/material";
import { colors } from "../theme/colors";

const bounce = keyframes`
  0%, 80%, 100% { transform: scale(0.6); opacity: 0.5; }
  40% { transform: scale(1); opacity: 1; }
`;

export const TypingIndicator = () => {
  return (
    <Box
      sx={{ display: "flex", gap: 0.6, alignItems: "center", px: 1, py: 0.5 }}
    >
      {[0, 1, 2].map((i) => (
        <Box
          key={i}
          sx={{
            width: 7,
            height: 7,
            borderRadius: "50%",
            backgroundColor: colors.pink[400],
            animation: `${bounce} 1.2s ${i * 0.15}s infinite ease-in-out`,
          }}
        />
      ))}
    </Box>
  );
};
