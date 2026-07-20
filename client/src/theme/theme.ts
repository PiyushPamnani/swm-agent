import { createTheme } from "@mui/material/styles";
import { colors } from "./colors";

export const theme = createTheme({
  palette: {
    mode: "light",
    primary: {
      main: colors.pink[500],
      light: colors.pink[300],
      dark: colors.pink[700],
      contrastText: colors.neutral.white,
    },
    secondary: {
      main: colors.gold[400],
      light: colors.gold[200],
      dark: colors.gold[600],
      contrastText: colors.neutral[900],
    },
    background: {
      default: colors.cream.background,
      paper: colors.cream.paper,
    },
    text: {
      primary: colors.neutral[900],
      secondary: colors.neutral[700],
    },
    success: { main: colors.feedback.success },
    error: { main: colors.feedback.error },
    info: { main: colors.feedback.info },
    divider: colors.cream.border,
  },
  shape: {
    borderRadius: 18,
  },
  typography: {
    fontFamily: '"Poppins", "Nunito", "Segoe UI", sans-serif',
    h1: { fontFamily: '"Quicksand", "Poppins", sans-serif', fontWeight: 700 },
    h2: { fontFamily: '"Quicksand", "Poppins", sans-serif', fontWeight: 700 },
    h3: { fontFamily: '"Quicksand", "Poppins", sans-serif', fontWeight: 700 },
    h4: { fontFamily: '"Quicksand", "Poppins", sans-serif', fontWeight: 700 },
    h5: { fontFamily: '"Quicksand", "Poppins", sans-serif', fontWeight: 600 },
    h6: { fontFamily: '"Quicksand", "Poppins", sans-serif', fontWeight: 600 },
    button: { fontWeight: 600, textTransform: "none" },
  },
  components: {
    MuiCssBaseline: {
      styleOverrides: {
        body: {
          backgroundColor: colors.cream.background,
          backgroundImage: `radial-gradient(ellipse 60% 40% at 8% 0%, ${colors.pink[100]}80, transparent 60%),
            radial-gradient(ellipse 55% 45% at 100% 10%, ${colors.gold[100]}70, transparent 60%),
            radial-gradient(ellipse 60% 50% at 0% 100%, ${colors.pink[100]}60, transparent 55%)`,
          backgroundAttachment: "fixed",
          minHeight: "100dvh",
        },
      },
    },
    MuiButton: {
      styleOverrides: {
        root: {
          borderRadius: 999,
          paddingInline: 20,
        },
      },
    },
    MuiChip: {
      styleOverrides: {
        root: {
          fontWeight: 600,
        },
      },
    },
    MuiPaper: {
      styleOverrides: {
        root: {
          backgroundImage: "none",
        },
      },
    },
    MuiTextField: {
      defaultProps: {
        variant: "outlined",
      },
    },
  },
});
