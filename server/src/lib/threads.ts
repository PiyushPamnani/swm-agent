import type { MastraMemory } from "@mastra/core/memory";

import { swmAgent } from "../mastra/agents/swm-agent";

import { nextThreadNumber } from "./orderDb";

type Attachment = {
  url: string;
  contentType?: string;
  name?: string;
};

async function getMemory() {
  const memory = await swmAgent.getMemory();
  if (!memory) {
    throw new Error("Agent memory is not configured.");
  }
  return memory;
}

async function getOwnedThread(
  memory: MastraMemory,
  threadId: string,
  resourceId: string,
) {
  const thread = await memory.getThreadById({ threadId });
  if (!thread || thread.resourceId !== resourceId) {
    return null;
  }
  return thread;
}

export async function listThreads(resourceId: string) {
  const memory = await getMemory();
  return memory.listThreads({
    filter: { resourceId },
    page: 0,
    perPage: 50,
  });
}

export async function createThread(resourceId: string) {
  const memory = await getMemory();
  const orderNumber = await nextThreadNumber(resourceId);
  return memory.createThread({
    resourceId,
    title: `Order ${orderNumber}`,
  });
}

export async function getThread(threadId: string, resourceId: string) {
  const memory = await getMemory();
  const thread = await getOwnedThread(memory, threadId, resourceId);
  if (!thread) {
    throw new Error("Thread not found.");
  }
  return thread;
}

export async function findThread(threadId: string, resourceId: string) {
  const memory = await getMemory();
  return getOwnedThread(memory, threadId, resourceId);
}

export async function deleteThread(threadId: string, resourceId: string) {
  const memory = await getMemory();
  const thread = await getOwnedThread(memory, threadId, resourceId);
  if (!thread) {
    throw new Error("Thread not found.");
  }
  await memory.deleteThread(threadId);
}

export async function getThreadMessages(threadId: string, resourceId: string) {
  const memory = await getMemory();
  const thread = await getOwnedThread(memory, threadId, resourceId);
  if (!thread) {
    throw new Error("Thread not found.");
  }

  const { messages } = await memory.recall({ threadId, resourceId });

  return messages.map((m) => ({
    role: m.role,
    content:
      m.content.content ??
      m.content.parts
        .filter((p): p is { type: "text"; text: string } => p.type === "text")
        .map((p) => p.text)
        .join(""),
    imageContent: extractAttachments(m.content)[0]?.url,
  }));
}

const extractAttachments = (content: any): Attachment[] => {
  const attachments: Attachment[] = [];

  if (Array.isArray(content.parts)) {
    for (const part of content.parts) {
      if (part.type === "file") {
        attachments.push({
          url: part.data,
          contentType: part.mimeType ?? part.mediaType,
          name: part.filename,
        });
      }
    }
  }

  if (Array.isArray(content.experimental_attachments)) {
    for (const att of content.experimental_attachments) {
      attachments.push({
        url: att.url,
        contentType: att.contentType,
        name: att.name,
      });
    }
  }

  return attachments;
};
