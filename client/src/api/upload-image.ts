import { API_BASE_URL } from "./config";

export const uploadImage = async (file: File, threadId?: string | null) => {
  const form = new FormData();
  form.append("file", file);
  if (threadId) form.append("threadId", threadId);
  const response = await fetch(`${API_BASE_URL}/api/upload-image`, {
    method: "POST",
    credentials: "include",
    body: form,
  });

  if (!response.ok || !response.body) {
    let message = `Request failed with status ${response.status}`;
    try {
      const body = await response.json();
      if (body?.error) message = body.error;
    } catch {
      console.error("Failed to parse error response body as JSON");
    }
    throw new Error(message);
  }

  return response.json();
};
