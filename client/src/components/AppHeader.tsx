import {
  AppBar,
  Avatar,
  Box,
  Button,
  IconButton,
  Stack,
  Toolbar,
  Typography,
} from "@mui/material";
import AddCircleRoundedIcon from "@mui/icons-material/AddCircleRounded";
import CakeRoundedIcon from "@mui/icons-material/CakeRounded";
import MenuRoundedIcon from "@mui/icons-material/MenuRounded";
import { colors } from "../theme/colors";
import { theme } from "../theme/theme";

interface AppHeaderProps {
  threadTitle: string | null;
  onNewOrder: () => void;
  newOrderDisabled: boolean;
  onMenuClick: () => void;
}

export const AppHeader = ({
  threadTitle,
  onNewOrder,
  newOrderDisabled,
  onMenuClick,
}: AppHeaderProps) => {
  return (
    <AppBar
      position="static"
      elevation={0}
      sx={{
        bgcolor: colors.pink[50],
        color: theme.palette.text.primary,
        borderBottom: "1px solid",
        borderColor: "divider",
      }}
    >
      <Toolbar sx={{ gap: 1.5, py: 1 }}>
        <IconButton
          onClick={onMenuClick}
          sx={{ display: { xs: "inline-flex", md: "none" }, flexShrink: 0 }}
          aria-label="Open order list"
        >
          <MenuRoundedIcon />
        </IconButton>

        <Avatar
          sx={{
            bgcolor: colors.gold[100],
            color: colors.gold[600],
            width: 40,
            height: 40,
            border: "2px solid",
            borderColor: colors.gold[300],
          }}
        >
          <CakeRoundedIcon />
        </Avatar>

        <Box sx={{ flex: 1, minWidth: 0 }}>
          <Typography
            variant="h6"
            noWrap
            sx={{ fontFamily: theme.typography.h6, lineHeight: 1.1 }}
          >
            Sprinkled with Mithaas
          </Typography>
          <Stack direction="row" sx={{ alignItems: "center", gap: 0.75 }}>
            <Typography
              variant="caption"
              noWrap
              sx={{ color: theme.palette.text.secondary }}
            >
              The Cake Studio Order Assistant
            </Typography>
            {threadTitle && (
              <>
                <Box
                  sx={{
                    width: 4,
                    height: 4,
                    borderRadius: "50%",
                    bgcolor: "text.secondary",
                    flexShrink: 0,
                  }}
                />
                <Typography
                  variant="caption"
                  noWrap
                  sx={{ fontWeight: 700, color: theme.palette.text.primary }}
                >
                  {threadTitle}
                </Typography>
              </>
            )}
          </Stack>
        </Box>

        <Button
          size="small"
          variant="outlined"
          disabled={newOrderDisabled}
          onClick={onNewOrder}
          startIcon={<AddCircleRoundedIcon />}
          sx={{
            flexShrink: 0,
            display: { xs: "none", sm: "inline-flex" },
            bgcolor: colors.cream.paper,
          }}
        >
          New Order
        </Button>
        <Button
          size="small"
          variant="outlined"
          color="secondary"
          disabled={newOrderDisabled}
          onClick={onNewOrder}
          sx={{
            flexShrink: 0,
            display: { xs: "inline-flex", sm: "none" },
            minWidth: 0,
            px: 1,
          }}
        >
          <AddCircleRoundedIcon fontSize="small" />
        </Button>
      </Toolbar>
    </AppBar>
  );
};
