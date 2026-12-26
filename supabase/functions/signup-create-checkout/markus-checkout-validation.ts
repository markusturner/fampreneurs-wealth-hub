import { z } from "https://esm.sh/zod@3.25.76";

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