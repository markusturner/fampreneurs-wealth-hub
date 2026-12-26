import { expect, test } from "bun:test";
import { pausedMarkusCheckout } from "../supabase/functions/signup-create-checkout/markus-checkout";

test("unverified Markus checkout cannot return a payment URL or an old-price session", async () => {
  const response = pausedMarkusCheckout({ "Access-Control-Allow-Origin": "*" });
  expect(response.status).toBe(503);
  expect(response.headers.get("Content-Type")).toBe("application/json");
  expect(response.headers.get("Access-Control-Allow-Origin")).toBe("*");
  const result = await response.json();
  expect(result.code).toBe("markus_checkout_paused");
  expect(result.url).toBeUndefined();
});