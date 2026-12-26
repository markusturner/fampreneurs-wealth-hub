import { serve } from "https://deno.land/std@0.190.0/http/server.ts";
import Stripe from "https://esm.sh/stripe@18.5.0";
import { markusDirectSessionParams, markusSessionParams } from "./markus-checkout.ts";
import { parseMarkusCheckout, parseMarkusDirectCheckout } from "./markus-checkout-validation.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.45.0";
import { ghlUpsertContact, ghlAddNote } from "../_shared/ghl.ts";
import { MARKUS_CHECKOUT_PLANS } from "../_shared/markus-offer.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
};

serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const body = await req.json();
    if (body?.flow === "markus") {
      if (body?.direct === true) {
        const parsed = parseMarkusDirectCheckout(body);
        if (!parsed.success) return new Response(JSON.stringify({ error: "Choose a valid plan.", fields: parsed.error.flatten().fieldErrors }), { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } });
        const input = parsed.data;
        const stripe = new Stripe(Deno.env.get("STRIPE_SECRET_KEY") || "", { apiVersion: "2025-08-27.basil" });
        const expected = MARKUS_CHECKOUT_PLANS[input.plan];
        const price = await stripe.prices.retrieve(expected.priceId);
        if (!price.active || !price.livemode || price.currency !== "usd" || price.unit_amount !== expected.amount || price.recurring?.interval !== expected.interval || price.recurring?.interval_count !== 1) throw new Error("This plan is unavailable. Please try again later.");
        const session = await stripe.checkout.sessions.create(markusDirectSessionParams(input));
        return new Response(JSON.stringify({ url: session.url }), { headers: { ...corsHeaders, "Content-Type": "application/json" } });
      }
      const parsed = parseMarkusCheckout(body);
      if (!parsed.success) return new Response(JSON.stringify({ error: "Check your name, email, phone and plan.", fields: parsed.error.flatten().fieldErrors }), { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } });
      const input = parsed.data;
      const stripe = new Stripe(Deno.env.get("STRIPE_SECRET_KEY") || "", { apiVersion: "2025-08-27.basil" });
      // Verify the catalog before recording a lead or creating a session.
      const expected = MARKUS_CHECKOUT_PLANS[input.plan];
      const price = await stripe.prices.retrieve(expected.priceId);
      if (!price.active || !price.livemode || price.currency !== "usd" || price.unit_amount !== expected.amount || price.recurring?.interval !== expected.interval || price.recurring?.interval_count !== 1) throw new Error("This plan is unavailable. Please try again later.");
      const admin = createClient(Deno.env.get("SUPABASE_URL") ?? "", Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? "", { auth: { persistSession: false } });
      const ghl = await ghlUpsertContact({ ...input, tags: ["markusai"] });
      if (ghl.id) await ghlAddNote(ghl.id, `Markus AI lead\nPlan: ${expected.label}\nAsset range: ${input.assetRange}\nBiggest concern: ${input.biggestConcern}`);
      const { data: lead, error: leadError } = await admin.from("markus_leads").insert({
        first_name: input.firstName, last_name: input.lastName, email: input.email, phone: input.phone, plan: input.plan,
        asset_range: input.assetRange, biggest_concern: input.biggestConcern, ghl_contact_id: ghl.id ?? null, ghl_error: ghl.error ?? null,
      }).select("id").single();
      if (leadError) throw new Error("Could not save your details. Please try again.");
      const session = await stripe.checkout.sessions.create(markusSessionParams(input, lead.id, ghl.id ?? ""), { idempotencyKey: `markus-checkout-${lead.id}` });
      await admin.from("markus_leads").update({ stripe_session_id: session.id }).eq("id", lead.id);
      return new Response(JSON.stringify({ url: session.url }), { headers: { ...corsHeaders, "Content-Type": "application/json" } });
    }
    const {
      price_id,
      mode,
      email,
      firstName,
      lastName,
      zipCode,
      programName,
      programId,
    } = body;

    if (!price_id) throw new Error("price_id is required");
    if (!mode || !["subscription", "payment"].includes(mode)) throw new Error("Valid mode is required");
    if (!email) throw new Error("email is required");
    if (!firstName || !lastName) throw new Error("firstName and lastName are required");

    const stripe = new Stripe(Deno.env.get("STRIPE_SECRET_KEY") || "", {
      apiVersion: "2025-08-27.basil",
    });

    const origin = req.headers.get("origin") || "https://truheirs.app";

    const session = await stripe.checkout.sessions.create({
      customer_email: email,
      line_items: [{ price: price_id, quantity: 1 }],
      mode: mode as "subscription" | "payment",
      success_url: `${origin}/auth?signup=success&program=${encodeURIComponent(programName || "")}`,
      cancel_url: `${origin}/signup?payment=cancelled`,
      allow_promotion_codes: true,
      metadata: {
        signup_flow: "true",
        first_name: firstName,
        last_name: lastName,
        email: email,
        zip_code: zipCode || "",
        program_name: programName || "",
        program_id: programId || "",
      },
    });

    return new Response(JSON.stringify({ url: session.url }), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
      status: 200,
    });
  } catch (error) {
    const msg = error instanceof Error ? error.message : String(error);
    console.error("signup-create-checkout error:", msg);
    return new Response(JSON.stringify({ error: msg }), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
      status: 500,
    });
  }
});
