import { useState } from "react";
import { Box } from "@mui/material";
import { Outlet, useNavigate } from "react-router-dom";
import { ThreadSidebar } from "./ThreadSidebar";

export interface LayoutContext {
  onMenuClick: () => void;
  notifyThreadListChanged: () => void;
  sessionEpoch: number;
  sessionAssignedThreadId: string | null;
  assignSessionThread: (threadId: string) => void;
  startNewOrder: () => void;
}

export const Layout = () => {
  const navigate = useNavigate();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [refreshSignal, setRefreshSignal] = useState(0);
  const [session, setSession] = useState<{
    epoch: number;
    assignedThreadId: string | null;
  }>({
    epoch: 0,
    assignedThreadId: null,
  });

  const handleNewOrder = () => {
    setSession((s) => ({ epoch: s.epoch + 1, assignedThreadId: null }));
    navigate("/");
  };

  const context: LayoutContext = {
    onMenuClick: () => setMobileOpen(true),
    notifyThreadListChanged: () => setRefreshSignal((n) => n + 1),
    sessionEpoch: session.epoch,
    sessionAssignedThreadId: session.assignedThreadId,
    assignSessionThread: (threadId) =>
      setSession((s) => ({ ...s, assignedThreadId: threadId })),
    startNewOrder: handleNewOrder,
  };

  return (
    <Box sx={{ height: "100dvh", display: "flex" }}>
      <ThreadSidebar
        mobileOpen={mobileOpen}
        onMobileClose={() => setMobileOpen(false)}
        refreshSignal={refreshSignal}
        onNewOrder={handleNewOrder}
      />
      <Box
        sx={{ flex: 1, display: "flex", flexDirection: "column", minWidth: 0 }}
      >
        <Outlet context={context} />
      </Box>
    </Box>
  );
};
