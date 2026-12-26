import { z } from "https://esm.sh/zod@3.25.76";

const planSchema = z.enum(["plus_monthly", "plus_annual", "pro_monthly", "pro_annual"]);

const schema = z.object({
  flow: z.literal("markus"),
  plan: planSchema,
  firstName: z.string().trim().min(1).max(80),
  lastName: z.string().trim().min(1).max(80),
  email: z.string().trim().email().max(200).transform(value => value.toLowerCase()),
  phone: z.string().trim().max(40).refine(value => value.replace(/\D/g, "").length >= 7, "A valid phone number is required"),
  assetRange: z.string().trim().min(1).max(80),
  biggestConcern: z.string().trim().min(1).max(1000),
});

const directSchema = z.object({
  flow: z.literal("markus"),
  direct: z.literal(true),
  plan: planSchema,
});

export function parseMarkusCheckout(body: unknown) {
  return schema.safeParse(body);
}

export function parseMarkusDirectCheckout(body: unknown) {
  return directSchema.safeParse(body);
}
