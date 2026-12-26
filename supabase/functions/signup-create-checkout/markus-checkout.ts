import { z } from "https://esm.sh/zod@3.25.76";
import { MARKUS_CHECKOUT_PLANS } from "../_shared/markus-offer.ts";

const schema = z.object({
  flow: z.literal("markus"),
  plan: z.enum(["plus_monthly", "plus_annual", "pro_monthly", "pro_annual"]),
  firstName: z.string().trim().min(1).max(80),
  lastName: z.string().trim().min(1).max(80),
  email: z.string().trim().email().max(200).transform(value => value.toLowerCase()),
  phone: z.string().trim().max(40).refine(value => value.replace(/\D/g, "").length >= 7, "A valid phone number is required"),
  assetRange: z.string().trim().min(1).max(80),
  biggestConcern: z.string().trim().min(1).max(1000),
});

export function parseMarkusCheckout(body: unknown) {
  return schema.safeParse(body);
}

export function markusSessionParams(input: z.infer<typeof schema>, leadId = "", contactId = "") {
  const plan = MARKUS_CHECKOUT_PLANS[input.plan];
  return {
    customer_email: input.email,
    mode: "subscription" as const,
    line_items: [{ price: plan.priceId, quantity: 1 }],
    success_url: "https://truheirs.app/markusturnerai/thank-you",
    cancel_url: "https://truheirs.app/markusturnerai?payment=cancelled",
    allow_promotion_codes: true,
    metadata: { markus_flow: "true", lead_id: leadId, ghl_contact_id: contactId, first_name: input.firstName, last_name: input.lastName, email: input.email, phone: input.phone, plan: input.plan, markus_tier: plan.tier },
    subscription_data: { metadata: { markus_flow: "true", email: input.email, plan: input.plan, markus_tier: plan.tier } },
  };
}