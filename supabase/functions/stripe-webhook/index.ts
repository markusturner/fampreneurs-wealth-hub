import { serve } from "https://deno.land/std@0.190.0/http/server.ts";
import Stripe from "https://esm.sh/stripe@14.21.0";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.45.0";
import { Resend } from "npm:resend@2.0.0";
import { ghlAddTags, ghlAddNote } from "../_shared/ghl.ts";
import { markusBillingPeriod, markusPaidPlanLabel, markusSubscriptionTier, markusTierForPrice } from "../_shared/markus-offer.ts";

const MARKUS_PROGRAM = "Markus AI";

const buildMarkusEmail = (firstName: string, email: string) => `
<!DOCTYPE html><html><body style="margin:0;background:#f5f5f5;font-family:Arial,sans-serif;color:#333;">
<div style="max-width:600px;margin:0 auto;padding:20px;">
<div style="background:#290a52;color:#fff;padding:30px;text-align:center;border-radius:8px 8px 0 0;"><h1 style="margin:0;font-size:26px;">Welcome to Markus AI</h1><p style="margin:8px 0 0;opacity:.9;">Your AI Family Office is ready</p></div>
<div style="background:#fff;padding:30px;border-radius:0 0 8px 8px;">
<p>Hi ${firstName},</p>
<p>Thank you for joining. Your account includes Markus AI, your Digital Family Office, and the private Markus AI Members community.</p>
<p><strong>Email:</strong> ${email}</p>
<p>Enter your email on the sign-in page to request a 6-digit code, then enter the latest code to sign in. You do not need a temporary password.</p>
<p style="text-align:center;margin:30px 0;"><a href="https://truheirs.app/auth" style="background:#ffb500;color:#290a52;padding:14px 36px;text-decoration:none;border-radius:8px;font-weight:bold;">Sign In</a></p>
<p>Questions? Just reply to info@fampreneurs.com.</p>
</div></div></body></html>`;

async function activateMarkusMember(db: any, meta: Record<string, string>, sessionId: string, customerId: string | null) {
  const email = (meta.email || "").toLowerCase();
  if (!email) return;
  const firstName = meta.first_name || "";
  const lastName = meta.last_name || "";
  const tempPassword = generateSecurePassword();
  const { data: prof } = await db.from("profiles").select("user_id").ilike("email", email).maybeSingle();
  let userId: string | undefined = prof?.user_id;
  if (userId) {
    // Existing account: keep their password and current programs, add Markus AI
    const { data: cur } = await db.from("profiles").select("program_name").eq("user_id", userId).maybeSingle();
    const names = (cur?.program_name || "").split(",").map((x: string) => x.trim()).filter(Boolean);
    if (!names.some((n: string) => /markus ai/i.test(n))) names.push(MARKUS_PROGRAM);
    await db.from("profiles").update({ program_name: names.join(", "), truheirs_access: true, phone: meta.phone || undefined }).eq("user_id", userId);
  } else {
    const { data: created, error } = await db.auth.admin.createUser({
      email, password: tempPassword, email_confirm: true,
      user_metadata: { first_name: firstName, last_name: lastName, program_name: MARKUS_PROGRAM, needs_password_setup: false },
    });
    if (error) { logStep("Markus user create failed", { error: error.message }); return; }
    userId = created.user?.id;
    if (userId) {
      await db.from("profiles").upsert({
        user_id: userId, first_name: firstName, last_name: lastName, email, phone: meta.phone || null,
        display_name: `${firstName} ${lastName}`.trim(), program_name: MARKUS_PROGRAM,
        software_only: true, truheirs_access: true, skip_onboarding: true,
      }, { onConflict: "user_id" });
    }
  }
  if (!userId) return;
  const { data: group } = await db.from("community_groups").select("id").eq("name", "Markus AI Members").maybeSingle();
  if (group?.id) {
    const { data: gm } = await db.from("group_memberships").select("id").eq("user_id", userId).eq("group_id", group.id).maybeSingle();
    if (!gm) await db.from("group_memberships").insert({ user_id: userId, group_id: group.id });
  }
  await db.from("subscribers").upsert({ email, user_id: userId, stripe_customer_id: customerId, subscribed: true, subscription_tier: markusSubscriptionTier(meta.plan), subscription_period: markusBillingPeriod(meta.plan), updated_at: new Date().toISOString() }, { onConflict: "email" });
  if (meta.lead_id) await db.from("markus_leads").update({ paid_at: new Date().toISOString(), user_id: userId, stripe_session_id: sessionId }).eq("id", meta.lead_id);
  if (meta.ghl_contact_id) {
    await ghlAddTags(meta.ghl_contact_id, ["markusai-paid"]);
    await ghlAddNote(meta.ghl_contact_id, `Paid for ${markusPaidPlanLabel(meta.plan)}`);
  }
  const resendKey = Deno.env.get("RESEND_API_KEY");
  if (!resendKey) { logStep("RESEND_API_KEY not set"); return; }
  const resend = new Resend(resendKey);
  const html = buildMarkusEmail(firstName || "there", email);
  const { error: mailErr } = await resend.emails.send({ from: "TruHeirs <noreply@truheirs.app>", to: [email], subject: "Your Markus AI login is ready", html });
  if (mailErr) logStep("Markus email failed", { error: mailErr.message }); else logStep("Markus email sent", { email });
}

const generateSecurePassword = (): string => {
  const length = 14;
  const lower = "abcdefghjkmnpqrstuvwxyz";
  const upper = "ABCDEFGHJKMNPQRSTUVWXYZ";
  const digits = "23456789";
  const charset = lower + upper + digits;
  const array = new Uint8Array(length);
  crypto.getRandomValues(array);
  let password =
    lower[array[0] % lower.length] +
    upper[array[1] % upper.length] +
    digits[array[2] % digits.length];
  for (let i = 3; i < length; i++) password += charset[array[i] % charset.length];
  const shuffled = password.split("");
  for (let i = shuffled.length - 1; i > 0; i--) {
    const j = array[i] % (i + 1);
    [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
  }
  return shuffled.join("");
};

const buildCredentialsEmail = (firstName: string, email: string, tempPassword: string, programName: string) => `
<!DOCTYPE html><html><head><meta name="viewport" content="width=device-width, initial-scale=1.0"><style>
body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; margin: 0; padding: 0; }
.container { max-width: 600px; margin: 0 auto; padding: 20px; }
.header { background-color: #290a52; color: white; padding: 30px; text-align: center; border-radius: 8px 8px 0 0; }
.content { background-color: #f5f5f5; padding: 30px; border-radius: 0 0 8px 8px; }
.credentials { background-color: white; padding: 20px; border-radius: 8px; margin: 20px 0; }
.credential-item { margin: 15px 0; }
.label { font-weight: bold; color: #6B7280; }
.value { font-family: monospace; background-color: #F3F4F6; padding: 10px 15px; border-radius: 4px; display: block; margin-top: 5px; word-break: break-all; }
.button-container { text-align: center; margin: 30px 0; }
.button { display: inline-block; background-color: #ffb500; color: #290a52; padding: 16px 40px; text-decoration: none; border-radius: 8px; font-weight: bold; font-size: 18px; }
.footer { text-align: center; color: #6B7280; font-size: 12px; margin-top: 30px; }
</style></head><body><div class="container">
<div class="header"><h1 style="margin:0;font-size:28px;">Welcome to TruHeirs!</h1><p style="margin:10px 0 0;opacity:0.9;">Your account is ready</p></div>
<div class="content">
<p style="font-size:16px;">Hi ${firstName},</p>
<p style="font-size:16px;">Thank you for your purchase${programName ? ` of <strong>${programName}</strong>` : ""}! Your account has been created. Use the temporary credentials below to log in.</p>
<div class="credentials">
<div class="credential-item"><div class="label">Email:</div><div class="value">${email}</div></div>
<div class="credential-item"><div class="label">Temporary Password:</div><div class="value">${tempPassword}</div></div>
</div>
<p style="font-size:16px;"><strong style="color:#e53e3e;">⚠️ Important:</strong> Please change your password immediately after your first login from Profile Settings.</p>
<div class="button-container"><a href="https://truheirs.app/auth" class="button">Log In to Your Account</a></div>
<p style="font-size:16px;">If you have any questions, please reach out to our support team.</p>
</div>
<div class="footer"><p>This is an automated message. Please do not reply.</p></div>
</div></body></html>`;


const logStep = (step: string, details?: any) => {
  const detailsStr = details ? ` - ${JSON.stringify(details)}` : '';
  console.log(`[STRIPE-WEBHOOK] ${step}${detailsStr}`);
};

serve(async (req) => {
  const signature = req.headers.get("stripe-signature");
  const webhookSecret = Deno.env.get("STRIPE_WEBHOOK_SECRET");
  
  if (!signature || !webhookSecret) {
    logStep("Missing signature or webhook secret");
    return new Response("Webhook signature verification failed", { status: 400 });
  }

  const stripeKey = Deno.env.get("STRIPE_SECRET_KEY");
  if (!stripeKey) {
    logStep("STRIPE_SECRET_KEY not set");
    return new Response("Server configuration error", { status: 500 });
  }

  const stripe = new Stripe(stripeKey, { apiVersion: "2023-10-16" });
  const supabaseClient = createClient(
    Deno.env.get("SUPABASE_URL") ?? "",
    Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? "",
    { auth: { persistSession: false } }
  );

  try {
    const body = await req.text();
    const event = stripe.webhooks.constructEvent(body, signature, webhookSecret);
    
    logStep(`Webhook received: ${event.type}`);

    // Handle signup checkout completion - auto-create account with temp password
    if (event.type === 'checkout.session.completed') {
      const session = event.data.object as Stripe.Checkout.Session;
      const meta = session.metadata || {};
      if (meta.markus_flow === 'true') {
        const nameParts = (session.customer_details?.name || '').trim().split(/\s+/).filter(Boolean);
        const markusMeta = {
          ...meta,
          email: meta.email || session.customer_details?.email || session.customer_email || '',
          first_name: meta.first_name || nameParts[0] || '',
          last_name: meta.last_name || nameParts.slice(1).join(' ') || '',
          phone: meta.phone || session.customer_details?.phone || '',
        } as Record<string, string>;
        try { await activateMarkusMember(supabaseClient, markusMeta, session.id, (session.customer as string) || null); }
        catch (e) { logStep("Markus activation failed", { error: e instanceof Error ? e.message : String(e) }); }
      }
      // TruHeirs software-only subscription: turn access back on, software only
      if (meta.truheirs_software === 'true') {
        const payEmail = (session.customer_details?.email || session.customer_email || meta.email || '').toLowerCase();
        if (payEmail) {
          const paidUntil = new Date(Date.now() + 92 * 86400000).toISOString().slice(0, 10);
          const { data: prof } = await supabaseClient.from('profiles').select('user_id').ilike('email', payEmail).maybeSingle();
          if (prof?.user_id) {
            await supabaseClient.from('profiles').update({ truheirs_access: true, software_only: true, truheirs_paid_until: paidUntil }).eq('user_id', prof.user_id);
            const { data: noteRow } = await supabaseClient.from('client_retention_notes').select('user_id').eq('user_id', prof.user_id).maybeSingle();
            if (noteRow) await supabaseClient.from('client_retention_notes').update({ status_override: 'continuity' }).eq('user_id', prof.user_id);
            else await supabaseClient.from('client_retention_notes').insert({ user_id: prof.user_id, note: '', status_override: 'continuity' });
            logStep("TruHeirs software subscription activated", { userId: prof.user_id, paidUntil });
          }
        }
      }
      if (meta.signup_flow === 'true' && meta.email) {
        const email = meta.email as string;
        const firstName = (meta.first_name as string) || '';
        const lastName = (meta.last_name as string) || '';
        const zipCode = (meta.zip_code as string) || '';
        const programName = (meta.program_name as string) || '';

        try {
          const { data: existingUsers } = await supabaseClient.auth.admin.listUsers();
          const existing = existingUsers?.users?.find((u: any) => u.email === email);
          const tempPassword = generateSecurePassword();

          let userId: string | undefined;
          if (existing) {
            const { data: updated, error: updErr } = await supabaseClient.auth.admin.updateUserById(existing.id, {
              password: tempPassword,
              user_metadata: { first_name: firstName, last_name: lastName, role: 'trustee' },
            });
            if (updErr) logStep("Error updating existing user", { error: updErr.message });
            userId = updated?.user?.id || existing.id;
          } else {
            const { data: newUser, error: createErr } = await supabaseClient.auth.admin.createUser({
              email,
              password: tempPassword,
              email_confirm: true,
              user_metadata: {
                first_name: firstName,
                last_name: lastName,
                user_type: 'trustee',
                program_name: programName,
                zip_code: zipCode,
              },
            });
            if (createErr) logStep("Error creating user", { error: createErr.message });
            else {
              userId = newUser.user?.id;
              if (userId) await supabaseClient.from('user_roles').insert({ user_id: userId, role: 'trustee' });
            }
          }

          if (userId) {
            await supabaseClient.from('profiles').upsert({
              user_id: userId,
              first_name: firstName,
              last_name: lastName,
              email,
              program_name: programName,
              mailing_address: zipCode,
            }, { onConflict: 'user_id' });
          }

          const resendKey = Deno.env.get("RESEND_API_KEY");
          if (resendKey) {
            const resend = new Resend(resendKey);
            const { error: emailErr } = await resend.emails.send({
              from: "TruHeirs <noreply@truheirs.app>",
              to: [email],
              subject: "Welcome to TruHeirs — Your Login Credentials",
              html: buildCredentialsEmail(firstName || 'there', email, tempPassword, programName),
            });
            if (emailErr) logStep("Error sending credentials email", { error: emailErr.message });
            else logStep("Credentials email sent", { email });
          } else {
            logStep("RESEND_API_KEY not set");
          }
        } catch (e) {
          logStep("Signup auto-create failed", { error: e instanceof Error ? e.message : String(e) });
        }
      }
    }

    // Handle subscription events
    if (event.type.startsWith('customer.subscription.')) {
      const subscription = event.data.object as Stripe.Subscription;
      const customerId = subscription.customer as string;
      
      // Get customer details
      const customer = await stripe.customers.retrieve(customerId);
      if (!customer || customer.deleted) {
        logStep("Customer not found or deleted", { customerId });
        return new Response("OK", { status: 200 });
      }

      const email = (customer as Stripe.Customer).email;
      if (!email) {
        logStep("Customer has no email", { customerId });
        return new Response("OK", { status: 200 });
      }

      // Get user_id from profiles
      const { data: profile } = await supabaseClient
        .from('profiles')
        .select('user_id')
        .ilike('email', email)
        .maybeSingle();

      if (!profile) {
        logStep("No profile found for email", { email });
        return new Response("OK", { status: 200 });
      }

      // Markus AI: turn access off when the subscription ends or payment fails
      if ((subscription.metadata as any)?.markus_flow === 'true') {
        const live = event.type !== 'customer.subscription.deleted' && ['active', 'trialing'].includes(subscription.status);
        await supabaseClient.from('profiles').update({ truheirs_access: live }).eq('user_id', profile.user_id);
        // Keep the stored plan in step with the price the member pays, so an upgrade or downgrade changes access.
        const paidTier = markusTierForPrice(subscription.items?.data?.[0]?.price?.id);
        await supabaseClient.from('subscribers').update({ subscribed: live, ...(paidTier ? { subscription_tier: paidTier } : {}), updated_at: new Date().toISOString() }).eq('email', email);
        logStep("Markus subscription updated", { email, live });
        return new Response("OK", { status: 200 });
      }

      // Determine subscription tier and period
      let subscriptionTier: string | null = null;
      let subscriptionPeriod: string | null = null;
      let subscriptionEnd: string | null = null;
      let isActive = false;

      if (event.type === 'customer.subscription.deleted') {
        // Subscription cancelled/deleted
        isActive = false;
      } else if (subscription.status === 'active' || subscription.status === 'trialing') {
        isActive = true;
        subscriptionEnd = new Date(subscription.current_period_end * 1000).toISOString();
        
        // Get price details
        const priceId = subscription.items.data[0].price.id;
        const price = await stripe.prices.retrieve(priceId);
        const amount = price.unit_amount || 0;
        const interval = price.recurring?.interval;
        const intervalCount = price.recurring?.interval_count || 1;
        
        // Map to tier names: Starter ($97/mo), Professional ($247/qtr), Enterprise ($897/yr)
        if (amount === 9700) {
          subscriptionTier = "Starter";
          subscriptionPeriod = "monthly";
        } else if (amount === 24700) {
          subscriptionTier = "Professional";
          subscriptionPeriod = "quarterly";
        } else if (amount === 89700) {
          subscriptionTier = "Enterprise";
          subscriptionPeriod = "annual";
        } else {
          // Fallback
          subscriptionTier = amount >= 5000 ? "Enterprise" : amount >= 2000 ? "Professional" : "Starter";
          if (interval === "year") {
            subscriptionPeriod = "annual";
          } else if (interval === "month" && intervalCount === 3) {
            subscriptionPeriod = "quarterly";
          } else {
            subscriptionPeriod = "monthly";
          }
        }
      }

      // Update subscribers table
      const { error: upsertError } = await supabaseClient
        .from("subscribers")
        .upsert({
          email,
          user_id: profile.user_id,
          stripe_customer_id: customerId,
          subscribed: isActive,
          subscription_tier: subscriptionTier,
          subscription_period: subscriptionPeriod,
          subscription_end: subscriptionEnd,
          updated_at: new Date().toISOString(),
        }, { onConflict: 'email' });

      if (upsertError) {
        logStep("Error updating subscriber", { error: upsertError.message, email });
      } else {
        logStep("Successfully updated subscriber", { 
          email, 
          tier: subscriptionTier, 
          period: subscriptionPeriod,
          active: isActive 
        });
      }
    }

    return new Response("OK", { status: 200 });
  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : String(error);
    logStep("Webhook error", { error: errorMessage });
    return new Response(`Webhook error: ${errorMessage}`, { status: 400 });
  }
});
