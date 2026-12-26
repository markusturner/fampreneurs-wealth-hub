// New purchases only. Never mutate legacy subscriptions or member entitlements.
export const MARKUS_CHECKOUT_PLANS = {
  plus_monthly: { priceId: "price_1UqjI2KKuJwlPZFrxMkMY9Cy", amount: 29700, interval: "month", tier: "plus", label: "Markus AI Plus Monthly ($297/mo)" },
  plus_annual: { priceId: "price_1UqjIHKKuJwlPZFrCOm6zvgn", amount: 297000, interval: "year", tier: "plus", label: "Markus AI Plus Annual ($2,970/yr)" },
  pro_monthly: { priceId: "price_1UqjI5KKuJwlPZFrKk97omBM", amount: 49700, interval: "month", tier: "pro", label: "Markus AI Pro Monthly ($497/mo)" },
  pro_annual: { priceId: "price_1UqjIIKKuJwlPZFrx7lvEevu", amount: 497000, interval: "year", tier: "pro", label: "Markus AI Pro Annual ($4,970/yr)" },
} as const;

export function markusBillingPeriod(plan: string): "annual" | "monthly" {
  return plan === "annual" || plan === "plus_annual" || plan === "pro_annual" ? "annual" : "monthly";
}

export function markusPaidPlanLabel(plan: string): string {
  if (Object.hasOwn(MARKUS_CHECKOUT_PLANS, plan)) return MARKUS_CHECKOUT_PLANS[plan as keyof typeof MARKUS_CHECKOUT_PLANS].label;
  return plan === "annual" ? "Markus AI Annual ($8,997/yr)" : "Markus AI Monthly ($1,000/mo)";
}

// What the member's account records. The older single plan stays "Markus AI" and keeps its access.
export function markusSubscriptionTier(plan: string): "Markus AI Plus" | "Markus AI Pro" | "Markus AI" {
  if (!Object.hasOwn(MARKUS_CHECKOUT_PLANS, plan)) return "Markus AI";
  return MARKUS_CHECKOUT_PLANS[plan as keyof typeof MARKUS_CHECKOUT_PLANS].tier === "plus" ? "Markus AI Plus" : "Markus AI Pro";
}
export function markusTierForPrice(priceId?: string | null): "Markus AI Plus" | "Markus AI Pro" | null {
  const plan = Object.values(MARKUS_CHECKOUT_PLANS).find((p) => p.priceId === priceId);
  return plan ? (plan.tier === "plus" ? "Markus AI Plus" : "Markus AI Pro") : null;
}
