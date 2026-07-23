export interface ThreadSummary {
  id: string;
  title: string | null;
  createdAt?: string;
  updatedAt?: string;
}

export interface ThreadMessage {
  role: string;
  content: string;
  imageContent?: string;
}