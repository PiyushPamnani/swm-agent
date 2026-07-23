import { Mastra } from "@mastra/core";

import { swmAgent } from "./agents/swm-agent";

export const mastra = new Mastra({
  agents: { swmAgent },
});
