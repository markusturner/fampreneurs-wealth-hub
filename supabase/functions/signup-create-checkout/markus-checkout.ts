import { MARKUS_CHECKOUT_PLANS } from "../_shared/markus-offer.ts";

type MarkusCheckoutInput = {
  plan: keyof typeof MARKUS_CHECKOUT_PLANS;
  firstName: string; lastName: string; email: string; phone: string;
};

export function markusSessionParams(input: MarkusCheckoutInput, leadId = "", contactId = "") {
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

export function markusDirectSessionParams(input: Pick<MarkusCheckoutInput, "plan">) {
  const plan = MARKUS_CHECKOUT_PLANS[input.plan];
  return {
    mode: "subscription" as const,
    line_items: [{ price: plan.priceId, quantity: 1 }],
    success_url: "https://truheirs.app/markusturnerai/thank-you",
    cancel_url: "https://truheirs.app/markusturnerai?payment=cancelled",
    allow_promotion_codes: true,
    phone_number_collection: { enabled: true },
    metadata: { markus_flow: "true", plan: input.plan, markus_tier: plan.tier },
    subscription_data: { metadata: { markus_flow: "true", plan: input.plan, markus_tier: plan.tier } },
  };
}
