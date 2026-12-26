import { expect, test } from "bun:test";
import { MARKUS_CHECKOUT_PLANS, markusBillingPeriod } from "../supabase/functions/_shared/markus-offer";

for (const [plan, amount, interval] of [
  ["plus_monthly", 29700, "month"], ["plus_annual", 297000, "year"],
  ["pro_monthly", 49700, "month"], ["pro_annual", 497000, "year"],
] as const) test(`${plan} uses its approved price and billing interval`, () => {
  expect(MARKUS_CHECKOUT_PLANS[plan].amount).toBe(amount);
  expect(MARKUS_CHECKOUT_PLANS[plan].interval).toBe(interval);
  expect(MARKUS_CHECKOUT_PLANS[plan].priceId).toMatch(/^price_/);
  expect(markusBillingPeriod(plan)).toBe(interval === "year" ? "annual" : "monthly");
});

test("legacy subscriptions keep their billing periods but cannot be selected for new purchases", () => {
  expect(markusBillingPeriod("annual")).toBe("annual");
  expect(markusBillingPeriod("monthly")).toBe("monthly");
  expect(Object.hasOwn(MARKUS_CHECKOUT_PLANS, "annual")).toBe(false);
  expect(Object.hasOwn(MARKUS_CHECKOUT_PLANS, "monthly")).toBe(false);
  expect(Object.hasOwn(MARKUS_CHECKOUT_PLANS, "private")).toBe(false);
});