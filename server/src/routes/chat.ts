import { Router } from "express";
import { z } from "zod";

import { swmAgent } from "../mastra/agents/swm-agent";
import { getSystemPrompt } from "../mastra/agents/system-prompt";
import { createThread, findThread } from "../lib/threads";
import { getOrCreateResourceId } from "../lib/session";
import { isTrustedImageUrl } from "../lib/cloudinary";
import {
  extractOrderState,
  formatOrderStateBlock,
  getOrderState,
  saveOrderState,
} from "../lib/orderState";

const router = Router();

const chatRequestSchema = z
  .object({
    message: z.string().max(4000),
    imageUrl: z
      .string()
      .refine(isTrustedImageUrl, "Invalid image URL.")
      .optional(),
    threadId: z.string().optional(),
  })
  .refine((data) => data.message.trim().length > 0 || Boolean(data.imageUrl), {
    message: "Message cannot be empty.",
    path: ["message"],
  });

router.post("/", async (req, res) => {
  const parsed = chatRequestSchema.safeParse(req.body);
  if (!parsed.success) {
    return res
      .status(400)
      .json({ error: parsed.error.issues[0]?.message ?? "Invalid request." });
  }
  const { message, imageUrl, threadId } = parsed.data;
  const resourceId = getOrCreateResourceId(req, res);

  res.setHeader("Content-Type", "text/event-stream");
  res.setHeader("Cache-Control", "no-cache");
  res.setHeader("Connection", "keep-alive");
  res.setHeader("X-Accel-Buffering", "no");
  res.flushHeaders?.();

  const send = (event: string, data: unknown) => {
    res.write(`event: ${event}\ndata: ${JSON.stringify(data)}\n\n`);
  };

  const heartbeat = setInterval(() => res.write(": ping\n\n"), 15_000);

  try {
    const thread =
      (threadId && (await findThread(threadId, resourceId))) ||
      (await createThread(resourceId));

    if (!thread?.id) {
      send("error", {
        message: "Could not create or resume the conversation thread.",
      });
      return;
    }

    send("thread", { threadId: thread.id, title: thread.title });

    const previousState = await getOrderState(thread.id);
    void extractOrderState(previousState, message, imageUrl)
      .then((updatedState) => saveOrderState(thread.id, updatedState))
      .catch((err) =>
        console.error("⚠️ Background order-state update failed:", err),
      );

    const userContent = imageUrl
      ? [
          ...(message.trim() ? [{ type: "text" as const, text: message }] : []),
          { type: "image" as const, image: imageUrl, mediaType: "image/*" },
        ]
      : message;

    const instructions = imageUrl
      ? `${getSystemPrompt(formatOrderStateBlock(previousState))}\n\n==================================================================\nATTACHED IMAGE (THIS TURN)\n==================================================================\nThe customer just attached a reference image — you can see its contents directly above. Its exact URL is: ${imageUrl}\nAcknowledge it briefly and naturally (this counts as answering the REFERENCE IMAGE step). "Has Reference Image" and "Reference Cake Image URL" are already recorded in CURRENT STATE from this upload, so you don't need to repeat or re-type the URL yourself — just move on to the next open step in the same reply.`
      : getSystemPrompt(formatOrderStateBlock(previousState));

    const stream = await swmAgent.stream(
      [{ role: "user", content: userContent }],
      {
        instructions,
        memory: {
          thread: { id: thread.id, title: thread.title },
          resource: resourceId,
        },
      },
    );

    for await (const chunk of stream.textStream) {
      send("delta", { text: chunk });
    }

    await stream.finishReason.catch(() => undefined);

    send("done", { threadId: thread.id, title: thread.title });
  } catch (err) {
    console.error("Chat stream failed:", err);
    send("error", {
      message: err instanceof Error ? err.message : "Something went wrong.",
    });
  } finally {
    clearInterval(heartbeat);
    res.end();
  }
});

export default router;
