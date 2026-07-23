import { generateText, Output } from "ai";

import { ollama } from "ai-sdk-ollama";
import { createOpenAI } from "@ai-sdk/openai";
import { createGoogleGenerativeAI } from "@ai-sdk/google";

import { z } from "zod";

import { orderDb } from "./orderDb";

// const EXTRACTION_MODEL = process.env.OLLAMA_MODEL;
// if (!EXTRACTION_MODEL) {
//   throw new Error(
//     "OLLAMA_MODEL must be set to a valid model name available on your Ollama " +
//       "endpoint — the server refuses to start without it.",
//   );
// }

export const orderStateSchema = z.object({
  name: z.string().nullable(),
  deliveryDateTime: z.string().nullable(),
  hasReferenceImage: z.enum(["Yes", "No"]).nullable(),
  referenceCakeImage: z.string().nullable(),
  cakeType: z.string().nullable(),
  isTierCake: z
    .enum(["Yes, it's a tier cake", "No, it's not a tier cake", "N/A"])
    .nullable(),
  baseTierFlavour: z.string().nullable(),
  tier1Flavour: z.string().nullable(),
  tier2Flavour: z.string().nullable(),
  baseTierSize: z.string().nullable(),
  tier1Size: z.string().nullable(),
  tier2Size: z.string().nullable(),
  quantity: z.string().nullable(),
  flavour: z.string().nullable(),
  customization: z.string().nullable(),
  deliveryMethod: z.enum(["Delivery", "Pickup"]).nullable(),
  deliveryAddress: z.string().nullable(),
  phoneNumber: z.string().nullable(),
});

export type OrderState = z.infer<typeof orderStateSchema>;

export const EMPTY_ORDER_STATE: OrderState = {
  name: null,
  deliveryDateTime: null,
  hasReferenceImage: null,
  referenceCakeImage: null,
  cakeType: null,
  isTierCake: null,
  baseTierFlavour: null,
  tier1Flavour: null,
  tier2Flavour: null,
  baseTierSize: null,
  tier1Size: null,
  tier2Size: null,
  quantity: null,
  flavour: null,
  customization: null,
  deliveryMethod: null,
  deliveryAddress: null,
  phoneNumber: null,
};

const FIELD_LABELS: Record<keyof OrderState, string> = {
  name: "Name",
  deliveryDateTime: "Delivery Date/Time",
  hasReferenceImage: "Has Reference Image",
  referenceCakeImage: "Reference Cake Image URL",
  cakeType: "Cake Type",
  isTierCake: "Is Tier Cake",
  baseTierFlavour: "Base Tier Flavour",
  tier1Flavour: "Tier 1 Flavour",
  tier2Flavour: "Tier 2 Flavour",
  baseTierSize: "Base Tier Size",
  tier1Size: "Tier 1 Size",
  tier2Size: "Tier 2 Size",
  quantity: "Quantity",
  flavour: "Flavour",
  customization: "Customization",
  deliveryMethod: "Delivery Method",
  deliveryAddress: "Delivery Address",
  phoneNumber: "Phone Number",
};

export async function getOrderState(threadId: string): Promise<OrderState> {
  const result = await orderDb.query<{ state: OrderState }>(
    `SELECT state FROM order_drafts WHERE thread_id = $1`,
    [threadId],
  );
  if (result.rows.length === 0) return { ...EMPTY_ORDER_STATE };
  return { ...EMPTY_ORDER_STATE, ...result.rows[0].state };
}

export async function saveOrderState(
  threadId: string,
  state: OrderState,
): Promise<void> {
  await orderDb.query(
    `INSERT INTO order_drafts (thread_id, state, updated_at)
     VALUES ($1, $2, NOW())
     ON CONFLICT (thread_id) DO UPDATE SET state = $2, updated_at = NOW()`,
    [threadId, JSON.stringify(state)],
  );
}

export async function extractOrderState(
  currentState: OrderState,
  latestUserMessage: string,
  imageUrl?: string,
): Promise<OrderState> {
  const referenceCakeImage = imageUrl ?? currentState.referenceCakeImage;

  const hasReferenceImage: "Yes" | undefined = referenceCakeImage
    ? "Yes"
    : undefined;

  const needsImageAnalysis =
    Boolean(referenceCakeImage) &&
    (!currentState.cakeType || currentState.isTierCake === null);

  try {
    // const model = (() => {
    //   const openAiApiKey = process.env.OPENAI_API_KEY;
    //   if (!openAiApiKey) {
    //     throw new Error("OPENAI_API_KEY is not configured");
    //   }
    //   const openai = createOpenAI({ apiKey: openAiApiKey });
    //   return openai.chat("gpt-5-mini");
    // })();
    const model = (() => {
      const geminiApiKey = process.env.GEMINI_API_KEY;
      if (!geminiApiKey) {
        throw new Error("GEMINI_API_KEY is not configured");
      }
      const gemini = createGoogleGenerativeAI({ apiKey: geminiApiKey });
      return gemini.chat("gemini-3.1-flash-lite-preview");
    })();

    const instructions = `You update a cake order's tracked state. You are given the CURRENT STATE (already
confirmed with the customer in earlier turns) and the customer's LATEST MESSAGE.

Return the COMPLETE updated state:
- Copy every field from CURRENT STATE unchanged UNLESS the latest message clearly provides a new
  or corrected value for it.
- Only set a field from the latest message if the customer actually answered it — never guess,
  invent, or infer a value they didn't give.
- Never clear a field back to null just because the latest message didn't mention it.
- If cakeType is being set to "Bento Cake", set isTierCake to "N/A" (Bento cakes are never tiered).
${
  needsImageAnalysis
    ? `- A reference cake image is attached above — look at it and, ONLY for whichever of these
  is still unset in CURRENT STATE, fill it in from what you see: cakeType (a short, concrete
  description of the cake shown, e.g. "Two-tier floral cake" or "Chocolate drip cake") and
  isTierCake ("Yes, it's a tier cake" if it clearly has multiple stacked tiers, otherwise "No,
  it's not a tier cake"). Do not overwrite a field that's already set in CURRENT STATE.`
    : ""
}

CURRENT STATE (JSON):
${JSON.stringify(currentState)}

LATEST MESSAGE:
"""${latestUserMessage}"""`;

    const result = await generateText({
      model,
      output: Output.object({
        schema: orderStateSchema,
      }),
      temperature: 0,
      prompt: needsImageAnalysis
        ? [
            {
              role: "user" as const,
              content: [
                { type: "text" as const, text: instructions },
                {
                  type: "file" as const,
                  data: referenceCakeImage as string,
                  mediaType: "image/*",
                },
              ],
            },
          ]
        : instructions,
    });

    return {
      ...(result.output as OrderState),
      referenceCakeImage,
      hasReferenceImage: hasReferenceImage ?? result.output.hasReferenceImage,
    };
  } catch (error) {
    console.error(
      "⚠️ Order state extraction failed, keeping previous state:",
      error,
    );
    return {
      ...currentState,
      referenceCakeImage,
      hasReferenceImage: hasReferenceImage ?? currentState.hasReferenceImage,
    };
  }
}

export function formatOrderStateBlock(state: OrderState): string {
  return (Object.keys(FIELD_LABELS) as (keyof OrderState)[])
    .map(
      (key) => `- ${FIELD_LABELS[key]}: ${state[key] ?? "(not provided yet)"}`,
    )
    .join("\n");
}
