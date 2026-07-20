export type ChatRole = "user" | "assistant";

export interface ChatMessage {
  id: string;
  role: ChatRole;
  text: string;
  imageUrl?: string;
  options?: string[];
  allowOther?: boolean;
  streaming?: boolean;
}
