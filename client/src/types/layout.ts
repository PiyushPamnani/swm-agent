export interface LayoutContext {
  onMenuClick: () => void;
  notifyThreadListChanged: () => void;
  sessionEpoch: number;
  sessionAssignedThreadId: string | null;
  assignSessionThread: (threadId: string) => void;
  startNewOrder: () => void;
}