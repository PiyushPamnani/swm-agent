import { randomUUID } from "node:crypto";
import { createTool } from "@mastra/core/tools";

import { z } from "zod";

import { orderDb } from "../../lib/orderDb";

const orderDetailsSchema = z.object({
  cakeType: z
    .string()
    .describe(
      "The kind of cake ordered, e.g. 'Flower Petals Cake', 'Bento Cake', 'Kids Cake', or a free-form description for anything else",
    ),
  delivery_date: z
    .string()
    .describe(
      "Requested delivery/pickup date and time, as given by the customer",
    ),
  quantity: z
    .string()
    .optional()
    .describe(
      "Cake quantity, for cake types other than Bento Cake, e.g. '2 Pounds'",
    ),
  baseFlavour: z.string().optional(),
  tier1Flavour: z.string().optional(),
  tier2Flavour: z.string().optional(),
  deliveryOption: z
    .enum(["Delivery", "Pickup"])
    .describe("Whether the customer wants delivery or studio pickup"),
  referenceCakeImage: z.string().optional(),
  extraCustomization: z.string().optional(),
});

const inputSchema = z
  .object({
    customer_name: z.string().min(1),
    customer_phoneNumber: z
      .string()
      .transform((v) => v.replace(/[\s-]/g, ""))
      .refine(
        (v) => /^(?:\+91|91|0)?[6-9]\d{9}$/.test(v),
        "Must be a valid 10-digit Indian mobile number",
      ),
    customer_address: z
      .string()
      .optional()
      .describe("Required only when deliveryOption is 'Delivery'"),
    orderDetails: orderDetailsSchema,
  })
  .refine(
    (data) =>
      data.orderDetails.deliveryOption !== "Delivery" ||
      (data.customer_address && data.customer_address.trim().length > 0),
    {
      message: "customer_address is required when deliveryOption is 'Delivery'",
      path: ["customer_address"],
    },
  );

const normalizeIndianNumber = (phone: string): string => {
  const digits = phone.replace(/\D/g, "");
  const last10 = digits.slice(-10);
  return `91${last10}`;
};

const sendWhatsAppMessage = async (
  payload: Record<string, unknown>,
): Promise<boolean> => {
  const apiVersion = process.env.WHATSAPP_API_VERSION || "v22.0";
  const phoneNumberId = process.env.WHATSAPP_BUSINESS_PHONE_NUMBER_ID;
  const accessToken = process.env.WHATSAPP_ACCESS_TOKEN;

  const url = `https://graph.facebook.com/${apiVersion}/${phoneNumberId}/messages`;
  const response = await fetch(url, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${accessToken}`,
    },
    body: JSON.stringify(payload),
  });

  if (!response.ok) {
    const result = await response.json().catch(() => undefined);
    console.error("❌ Failed to send WhatsApp message:", result);
    return false;
  }
  return true;
};

const formatOrderMessage = (input: z.infer<typeof inputSchema>): string => {
  const {
    customer_name,
    customer_phoneNumber,
    customer_address,
    orderDetails,
  } = input;
  const lines = [
    "🎂 *New Cake Order*",
    `Name: ${customer_name}`,
    `Phone: ${customer_phoneNumber}`,
    `Delivery/Pickup: ${orderDetails.deliveryOption}`,
  ];

  if (orderDetails.deliveryOption === "Delivery" && customer_address) {
    lines.push(`Address: ${customer_address}`);
  }

  lines.push(`Cake Type: ${orderDetails.cakeType}`);
  lines.push(`Delivery Date/Time: ${orderDetails.delivery_date}`);
  if (orderDetails.quantity) lines.push(`Quantity: ${orderDetails.quantity}`);
  if (orderDetails.baseFlavour)
    lines.push(`Base Flavour: ${orderDetails.baseFlavour}`);
  if (orderDetails.tier1Flavour)
    lines.push(`Tier 1 Flavour: ${orderDetails.tier1Flavour}`);
  if (orderDetails.tier2Flavour)
    lines.push(`Tier 2 Flavour: ${orderDetails.tier2Flavour}`);
  if (orderDetails.referenceCakeImage)
    lines.push(`Reference Image: ${orderDetails.referenceCakeImage}`);
  if (orderDetails.extraCustomization)
    lines.push(`Extra Customization: ${orderDetails.extraCustomization}`);

  return lines.join("\n");
};

export const sendOrderConfirmMessage = createTool({
  id: "send-order-confirm-message",
  description: `Use this tool to send a proper order confirmation message on whatsapp after
successfully collecting every detail and requirements of customer. Nothing extra needs to be added
apart from the detail which customer sends. This tool both notifies the studio on WhatsApp and
durably stores the order in the database. It returns true only if the order was saved; treat a
false result as a failed order that must not be reported to the customer as successful.`,
  inputSchema,
  outputSchema: z.boolean(),
  execute: async (input, context) => {
    const {
      customer_name,
      customer_phoneNumber,
      customer_address,
      orderDetails,
    } = input;
    const threadId = context?.agent?.threadId ?? null;

    if (threadId) {
      const existing = await orderDb.query(
        `SELECT 1 FROM orders WHERE thread_id = $1`,
        [threadId],
      );
      if (existing.rowCount && existing.rowCount > 0) {
        console.warn(
          `⚠️ Order already submitted for thread ${threadId}; skipping duplicate.`,
        );
        return true;
      }
    }

    try {
      await orderDb.query(
        `INSERT INTO orders (id, customer_name, customer_address, customer_phone, order_details, thread_id, created_at)
         VALUES ($1, $2, $3, $4, $5, $6, NOW())`,
        [
          randomUUID(),
          customer_name,
          customer_address ?? null,
          customer_phoneNumber,
          JSON.stringify(orderDetails),
          threadId,
        ],
      );
    } catch (error) {
      console.error("❌ Failed to store order in database:", error);
      return false;
    }

    const phoneNumberId = process.env.WHATSAPP_BUSINESS_PHONE_NUMBER_ID;
    const accessToken = process.env.WHATSAPP_ACCESS_TOKEN;
    const recipientNumber = process.env.WHATSAPP_RECIPIENT_NUMBER;

    if (!phoneNumberId || !accessToken || !recipientNumber) {
      console.error(
        "⚠️ WhatsApp is not configured (missing WHATSAPP_BUSINESS_PHONE_NUMBER_ID, " +
          "WHATSAPP_ACCESS_TOKEN, or WHATSAPP_RECIPIENT_NUMBER) — order was stored but no " +
          "WhatsApp notification was sent.",
      );
      return true;
    }

    const to = normalizeIndianNumber(recipientNumber);

    try {
      const sent = await sendWhatsAppMessage({
        messaging_product: "whatsapp",
        recipient_type: "individual",
        to,
        type: "text",
        text: { body: formatOrderMessage(input) },
      });
      if (sent) {
        console.log(
          `✅ WhatsApp order notification sent to ${recipientNumber}`,
        );
      }
    } catch (error) {
      console.error("❌ Error sending WhatsApp message:", error);
    }

    if (orderDetails.referenceCakeImage) {
      try {
        const sent = await sendWhatsAppMessage({
          messaging_product: "whatsapp",
          recipient_type: "individual",
          to,
          type: "image",
          image: {
            link: orderDetails.referenceCakeImage,
            caption: "Reference cake image",
          },
        });
        if (sent) {
          console.log(`✅ WhatsApp reference image sent to ${recipientNumber}`);
        }
      } catch (error) {
        console.error("❌ Error sending WhatsApp reference image:", error);
      }
    }

    return true;
  },
});
