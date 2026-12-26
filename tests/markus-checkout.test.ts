import { expect, test } from "bun:test";
import { MARKUS_CHECKOUT_PLANS, markusBillingPeriod } from "../supabase/functions/_shared/markus-offer";
import { markusSessionParams } from "../supabase/functions/signup-create-checkout/markus-checkout";

for (const [plan, amount, interval, priceId] of [
  ["plus_monthly", 29700, "month", "price_1UqjI2KKuJwlPZFrxMkMY9Cy"], ["plus_annual", 297000, "year", "price_1UqjIHKKuJwlPZFrCOm6zvgn"],
  ["pro_monthly", 49700, "month", "price_1UqjI5KKuJwlPZFrKk97omBM"], ["pro_annual", 497000, "year", "price_1UqjIIKKuJwlPZFrx7lvEevu"],
] as const) test(`${plan} uses its approved price and billing interval`, () => {
  expect(MARKUS_CHECKOUT_PLANS[plan].amount).toBe(amount);
  expect(MARKUS_CHECKOUT_PLANS[plan].interval).toBe(interval);
  const input = { plan, firstName: "Checkout", lastName: "QA", email: "qa@example.com", phone: "2025550199", price_id: "price_untrusted" };
  const params = markusSessionParams(input);
  expect(params.line_items).toEqual([{ price: priceId, quantity: 1 }]);
  expect(params.mode).toBe("subscription");
  expect(params.metadata.plan).toBe(plan);
  expect(params.subscription_data.metadata.markus_tier).toBe(plan.startsWith("pro_") ? "pro" : "plus");
  expect(markusBillingPeriod(plan)).toBe(interval === "year" ? "annual" : "monthly");
});

test("legacy subscriptions keep their billing periods but cannot be selected for new purchases", () => {
  expect(markusBillingPeriod("annual")).toBe("annual");
  expect(markusBillingPeriod("monthly")).toBe("monthly");
  expect(Object.hasOwn(MARKUS_CHECKOUT_PLANS, "annual")).toBe(false);
  expect(Object.hasOwn(MARKUS_CHECKOUT_PLANS, "monthly")).toBe(false);
  expect(Object.hasOwn(MARKUS_CHECKOUT_PLANS, "private")).toBe(false);
});