import { Agent } from "@mastra/core/agent";
import { Memory } from "@mastra/memory";
import { PostgresStore } from "@mastra/pg";

import { ollama } from "ai-sdk-ollama";

import { sendOrderConfirmMessage } from "../tools/send-message";

import { DATABASE_URL, pgSsl } from "../../lib/orderDb";
import { EMPTY_ORDER_STATE, formatOrderStateBlock } from "../../lib/orderState";

import { getSystemPrompt } from "./system-prompt";

// export const CHAT_MODEL = process.env.OLLAMA_MODEL;
// if (!CHAT_MODEL) {
//   throw new Error(
//     "OLLAMA_MODEL must be set to a valid model name available on your Ollama " +
//       "endpoint — the server refuses to start without it.",
//   );
// }

const memory = new Memory({
  storage: new PostgresStore({
    id: "swm-agent-memory",
    connectionString: DATABASE_URL,
    ssl: pgSsl,
  }),
  options: {
    lastMessages: 40,
    generateTitle: false,
  },
});

export const swmAgent = new Agent({
  id: "swm-agent",
  name: "SWM Agent",
  instructions: getSystemPrompt(formatOrderStateBlock(EMPTY_ORDER_STATE)),
  model: {
    id: "google/gemini-3.1-flash-lite-preview",
    apiKey: process.env.GEMINI_API_KEY,
  },
  tools: { sendOrderConfirmMessage },
  memory,
});
