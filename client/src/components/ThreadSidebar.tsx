import { useCallback, useEffect, useState } from "react";
import {
  Box,
  Drawer,
  IconButton,
  List,
  ListItemButton,
  ListItemText,
  Stack,
  Toolbar,
  Tooltip,
  Typography,
  CircularProgress,
  Button,
} from "@mui/material";
import CakeRoundedIcon from "@mui/icons-material/CakeRounded";
import AddCircleRoundedIcon from "@mui/icons-material/AddCircleRounded";
import DeleteOutlineRoundedIcon from "@mui/icons-material/DeleteOutlineRounded";
import { useNavigate, useParams } from "react-router-dom";
import { deleteThread, fetchThreads, type ThreadSummary } from "../api/threads";
import { colors } from "../theme/colors";
import { theme } from "../theme/theme";

const SIDEBAR_WIDTH = 280;

const formatRelativeTime = (iso?: string): string => {
  if (!iso) return "";
  const diffMs = Date.now() - new Date(iso).getTime();
  const minutes = Math.round(diffMs / 60000);
  if (minutes < 1) return "just now";
  if (minutes < 60) return `${minutes}m ago`;
  const hours = Math.round(minutes / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.round(hours / 24);
  if (days < 7) return `${days}d ago`;
  return new Date(iso).toLocaleDateString();
};

interface ThreadListContentProps {
  threads: ThreadSummary[];
  loading: boolean;
  activeThreadId: string | undefined;
  onNavigate: (threadId: string) => void;
  onDelete: (threadId: string) => void;
  onNewOrder: () => void;
}

const ThreadListContent = ({
  threads,
  loading,
  activeThreadId,
  onNavigate,
  onDelete,
  onNewOrder,
}: ThreadListContentProps) => {
  return (
    <Box sx={{ display: "flex", flexDirection: "column", height: "100%" }}>
      <Toolbar sx={{ px: 2, py: 1.5 }}>
        <Button
          fullWidth
          variant="contained"
          startIcon={<AddCircleRoundedIcon />}
          onClick={onNewOrder}
          sx={{
            borderRadius: 2.5,
            py: 1,
            bgcolor: theme.palette.secondary.main,
          }}
        >
          New Order
        </Button>
      </Toolbar>

      <Box sx={{ flex: 1, overflowY: "auto", px: 1, pb: 1 }}>
        {loading ? (
          <Stack sx={{ alignItems: "center", py: 4 }}>
            <CircularProgress
              size={22}
              sx={{ color: theme.palette.secondary.main }}
            />
          </Stack>
        ) : threads.length === 0 ? (
          <Typography
            variant="body2"
            color="text.secondary"
            sx={{ textAlign: "center", px: 2, py: 4 }}
          >
            No orders yet. Start a new one!
          </Typography>
        ) : (
          <List
            dense
            disablePadding
            sx={{ display: "flex", flexDirection: "column", gap: 0.5 }}
          >
            {threads.map((thread) => {
              const selected = thread.id === activeThreadId;
              return (
                <ListItemButton
                  key={thread.id}
                  selected={selected}
                  onClick={() => onNavigate(thread.id)}
                  sx={{
                    borderRadius: 2,
                    alignItems: "flex-start",
                    "&.Mui-selected": {
                      bgcolor: colors.pink[100],
                      "&:hover": { bgcolor: colors.pink[200] },
                    },
                  }}
                >
                  <CakeRoundedIcon
                    fontSize="small"
                    sx={{
                      mt: 0.4,
                      mr: 1,
                      color: selected ? colors.pink[500] : colors.gold[400],
                    }}
                  />
                  <ListItemText
                    primary={thread.title ?? "Untitled order"}
                    secondary={formatRelativeTime(
                      thread.updatedAt ?? thread.createdAt,
                    )}
                    slotProps={{
                      primary: {
                        noWrap: true,
                        sx: { fontWeight: selected ? 700 : 500 },
                      },
                      secondary: { noWrap: true },
                    }}
                  />
                  <Tooltip title="Delete conversation">
                    <IconButton
                      size="small"
                      onClick={(e) => {
                        e.stopPropagation();
                        onDelete(thread.id);
                      }}
                      sx={{ ml: 0.5, opacity: 0.6, "&:hover": { opacity: 1 } }}
                    >
                      <DeleteOutlineRoundedIcon fontSize="small" />
                    </IconButton>
                  </Tooltip>
                </ListItemButton>
              );
            })}
          </List>
        )}
      </Box>
    </Box>
  );
};

interface ThreadSidebarProps {
  mobileOpen: boolean;
  onMobileClose: () => void;
  refreshSignal: number;
  onNewOrder: () => void;
}

export const ThreadSidebar = ({
  mobileOpen,
  onMobileClose,
  refreshSignal,
  onNewOrder,
}: ThreadSidebarProps) => {
  const navigate = useNavigate();
  const { threadId: activeThreadId } = useParams<{ threadId: string }>();
  const [threads, setThreads] = useState<ThreadSummary[]>([]);
  const [loading, setLoading] = useState(true);

  const refresh = useCallback(() => {
    fetchThreads()
      .then((result) =>
        setThreads(
          [...result].sort((a, b) => {
            const bTime = new Date(b.updatedAt ?? b.createdAt ?? 0).getTime();
            const aTime = new Date(a.updatedAt ?? a.createdAt ?? 0).getTime();
            return bTime - aTime;
          }),
        ),
      )
      .catch(() => setThreads([]))
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    refresh();
  }, [refresh, refreshSignal]);

  const handleNavigate = (threadId: string) => {
    navigate(`/t/${threadId}`);
    onMobileClose();
  };

  const handleNewOrder = () => {
    onNewOrder();
    onMobileClose();
  };

  const handleDelete = async (threadId: string) => {
    setThreads((prev) => prev.filter((t) => t.id !== threadId));
    try {
      await deleteThread(threadId);
    } catch {
      refresh();
      return;
    }
    if (threadId === activeThreadId) navigate("/");
  };

  const content = (
    <ThreadListContent
      threads={threads}
      loading={loading}
      activeThreadId={activeThreadId}
      onNavigate={handleNavigate}
      onDelete={handleDelete}
      onNewOrder={handleNewOrder}
    />
  );

  return (
    <>
      <Drawer
        variant="permanent"
        sx={{
          display: { xs: "none", md: "block" },
          width: SIDEBAR_WIDTH,
          flexShrink: 0,
          "& .MuiDrawer-paper": {
            width: SIDEBAR_WIDTH,
            boxSizing: "border-box",
            borderRight: "1px solid",
            borderColor: "divider",
            bgcolor: colors.cream.subtle,
          },
        }}
      >
        {content}
      </Drawer>

      <Drawer
        variant="temporary"
        open={mobileOpen}
        onClose={onMobileClose}
        ModalProps={{ keepMounted: true }}
        sx={{
          display: { xs: "block", md: "none" },
          "& .MuiDrawer-paper": {
            width: SIDEBAR_WIDTH,
            boxSizing: "border-box",
            bgcolor: colors.cream.subtle,
          },
        }}
      >
        {content}
      </Drawer>
    </>
  );
};
