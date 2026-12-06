import { serve } from "https://deno.land/std@0.190.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.49.1";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
};

const COPY_TO = "info@fampreneurs.com";
const json = (b: unknown, status = 200) =>
  new Response(JSON.stringify(b), { status, headers: { ...corsHeaders, "Content-Type": "application/json" } });
const esc = (t: string) => String(t).replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c] as string));

async function emailPdf(body: any, userEmail: string): Promise<Response> {
    const pdf = typeof body?.pdf_base64 === "string" ? body.pdf_base64 : "";
    const filename = typeof body?.filename === "string" ? body.filename.replace(/[^\w.-]/g, "").slice(0, 120) || "Plan.pdf" : "Plan.pdf";
    const workbook = body?.mode === "workbook";
    const fullName = String(body?.full_name || "").slice(0, 200);
    const familyName = String(body?.family_name || "").slice(0, 200);
    const state = String(body?.state || "").slice(0, 100);
    if (!pdf || pdf.length > 15_000_000) return json({ error: "Invalid PDF" }, 400);

    const resendKey = Deno.env.get("RESEND_API_KEY");
    if (!resendKey) return json({ error: "Email not configured" }, 500);
    const from = Deno.env.get("RESEND_FROM_EMAIL") || "TruHeirs <noreply@truheirs.app>";
    const title = workbook ? "Family Protection Workbook" : "Family Protection Plan";
    const attachments = [{ filename, content: pdf }];
    const shell = (h: string, inner: string) => `<div style="font-family:Arial,sans-serif;max-width:560px;margin:auto;border:1px solid #eee;border-radius:12px;overflow:hidden">
<div style="background:#290a52;padding:20px 24px"><h2 style="color:#ffb500;margin:0">${h}</h2></div>
<div style="padding:24px;color:#222;line-height:1.5">${inner}<p style="color:#888;font-size:12px">The Fampreneurs Team</p></div></div>`;

    const send = (to: string, subject: string, html: string) => fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: { Authorization: `Bearer ${resendKey}`, "Content-Type": "application/json" },
      body: JSON.stringify({ from, to: [to], subject, html, attachments }),
    }).then(async r => { if (!r.ok) throw new Error(`Resend ${r.status}: ${await r.text()}`); });

    const name = fullName || userEmail || "A client";
    const results = await Promise.allSettled([
      userEmail ? send(userEmail, `Your ${title}`, shell(`Your ${title}`,
        `<p>Hi ${esc(fullName || "there")},</p><p>Thank you for filling out your ${title}. Your PDF is attached to this email so you can keep it handy.</p>`)) : Promise.resolve(),
      send(COPY_TO, `${title} submitted: ${name}`, shell(`${title} Submitted`,
        `<p><strong>${esc(name)}</strong>${userEmail ? ` (${esc(userEmail)})` : ""} just filled out the ${title}.</p><p>Family: ${esc(familyName || "-")}<br/>State: ${esc(state || "-")}</p><p>The PDF copy is attached.</p>`)),
    ]);
    const failed = results.filter(r => r.status === "rejected") as PromiseRejectedResult[];
    failed.forEach(f => console.error("[EMAIL-PROTECTION-PLAN]", f.reason));
    return json({ sent_to_client: !!userEmail && results[0].status === "fulfilled", sent_copy: results[1].status === "fulfilled" }, failed.length === 2 ? 500 : 200);
}

serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });

  try {
    const supabaseClient = createClient(
      Deno.env.get("SUPABASE_URL") ?? "",
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? "",
      { auth: { persistSession: false } }
    );

    const authHeader = req.headers.get("Authorization");
    if (!authHeader) throw new Error("Missing authorization");
    const token = authHeader.replace("Bearer ", "");
    const { data: userData, error: userErr } = await supabaseClient.auth.getUser(token);
    if (userErr || !userData.user) throw new Error("Not authenticated");
    const user = userData.user;

    const reqBody = await req.json();
    if (reqBody?.action === "email_pdf") return await emailPdf(reqBody, user.email || "");
    const { form_data, mode } = reqBody;
    const isWorkbook = mode === "workbook";
    const trustType = isWorkbook ? "vip_protection_workbook" : "family_protection_plan";
    if (!form_data) throw new Error("Missing form_data");

    const LOVABLE_API_KEY = Deno.env.get("LOVABLE_API_KEY");
    if (!LOVABLE_API_KEY) throw new Error("LOVABLE_API_KEY not configured");

    const systemPrompt = `You are an estate-planning writer for TruHeirs. TruHeirs specializes in IRREVOCABLE trusts. You create clear, kind, easy-to-read Family Protection Plans written at a 7th-grade reading level. Use short sentences. Avoid legal jargon. When you must use a legal term, explain it in plain words in parentheses.

Important rules you must always follow:
- The family's own guess about how risky they are is only a feeling. YOU decide and state their true risk level based on everything they submitted, and explain plainly why it is higher or lower than they thought.
- TruHeirs handles irrevocable trusts. Whenever an asset or situation calls for a REVOCABLE trust, say so and tell them to speak with our TruHeirs trust attorney to draw up those revocable documents.
- If they did not check "Life insurance" in their asset list, tell them to speak with our private TruHeirs insurance agent, and explain which policy types make sense for their income class and needs: convertible term (our top recommendation), IUL, and whole life — recommend one, two, or all three with reasons.`;

    // The client's Social Security number is saved with their record but never sent to the writer model.
    const formForWriter: Record<string, unknown> = { ...(form_data || {}) }
    delete formForWriter.social_security_number

    const userPrompt = `Create a custom Family Protection Plan document for this family. Use the answers below. Structure it with these exact sections and clear headings:

1. Family Overview
2. Our Mission & Top Goals
3. Your Risk Level (Legend)
   - First print this legend exactly, as a list:
     - Level 1 — Low Risk: Few assets exposed. Simple fixes.
     - Level 2 — Guarded: Some gaps. Fix within 6-12 months.
     - Level 3 — Elevated: Real exposure. Fix within 90 days.
     - Level 4 — High Risk: Assets could be lost now. Fix within 30 days.
     - Level 5 — Critical: One lawsuit, death, or illness could wipe you out. Fix now.
   - YOU assign the level. Compare: "You told us you felt your situation was a certain level of risk. Based on what you shared, your real level is X." Then explain in detail WHY, naming the exact risk types that apply to them (lawsuit/liability risk, probate risk, estate & tax risk, business risk, real estate risk, divorce or blended-family risk, incapacity risk, creditor risk, cross-border risk, and heir-readiness risk). For each risk that applies, say what could actually happen to their family in plain words.
4. Assets We Are Protecting
5. Which Trust Fits Each Asset (Irrevocable vs. Revocable)
   - Explain both in simple words: an irrevocable trust cannot be easily changed, which is what gives strong protection from lawsuits, creditors, probate, and estate tax. A revocable trust can be changed anytime, so it is better for assets that will likely change, sell, or move — but it gives far less protection.
   - Go asset by asset using their "assets" and "asset_purposes" answers. For each one, recommend irrevocable or revocable and say why (example: a personal home they will never sell fits an irrevocable trust; a short-term rental they may sell or refinance may fit a revocable trust).
   - TruHeirs specializes in irrevocable trusts. For every asset you place in a revocable trust, clearly say: "Bring this one to the TruHeirs trust attorney so they can draw up the revocable documents for you."
6. Assets Outside the United States
   - Use their "foreign_assets" answers. If yes or unsure, explain that foreign assets often do not transfer into a U.S. trust the same way, may face a second probate in that country, and may carry extra tax reporting. Tell them to review these with the TruHeirs trust attorney and a cross-border tax pro. If they have none, keep this section to one or two sentences.
7. Growth Risk: Why a Trust With No Growth Asset Loses
   - Explain that a trust holding only "sitting" assets slowly loses value to inflation, taxes, and upkeep, so heirs inherit less than expected.
   - Use their answers about growth assets. If they have none or are unsure, explain the danger clearly and give 3-5 growth options they can place inside the trust (business interest, rental property, dividend/index investments, cash-value life insurance, private lending).
8. Insurance Check
   - If "Life insurance" is NOT in their checked assets, say plainly that this is a major gap: without it, the family may have to sell assets to cover taxes, debts, or lost income. Tell them to connect with our private TruHeirs insurance agent.
   - Then explain the choices for their income class and net worth: convertible term (our top recommendation — low cost now, can convert to permanent later without a new health exam), IUL (growth tied to an index with a floor, good for higher earners who have maxed other accounts), and whole life (fixed, guaranteed, best for legacy and trust funding). Recommend one, two, or all three for THIS family and say why.
   - If they already have life insurance, confirm it and explain how to make the trust the owner/beneficiary so the payout is protected.
9. Trust Structure & Positions
   - Explain in simple words what a Trustee, Successor Trustee, and Trust Protector each do, and why each one is needed.
   - ASSIGN a specific person to each role. If they named someone, use that name and say why they fit. If they left a role blank or said they were unsure, choose the best fit from their "trusted_people" list and explain your reasoning. If no good fit exists, recommend the type of person or a professional trustee.
   - Do not leave any role empty.
10. Beneficiaries
   - Use their "has_heirs" and "heirs_alternative_notes" answers. If they said no or unsure, do NOT skip this. Explain warmly that a legacy does not require children, and lay out their real options: a charity or nonprofit, a church or ministry, a scholarship fund, a donor-advised fund, a private family foundation, close friends or chosen family, nieces/nephews/godchildren, a pet trust, or naming a cause as the remainder beneficiary. Explain what each option means in plain words and which fit their answers best.
11. Solutions & Recommended Next Steps
   - Give clear fixes for EVERY risk you named in section 3, every revocable-trust item from section 5, the foreign asset items, the growth gap, and the insurance gap. Number them and put the most urgent first.
12. Special Considerations
13. Important Disclaimer
   - End the document with this exact text as its own section: "This Family Protection Plan is for education only. It is not legal, tax, or financial advice, and no attorney-client relationship is created by it. Laws change and vary by state. Please review this plan with a licensed estate-planning attorney and a tax professional in your state before you act on anything in it."

${isWorkbook ? `This is the VIP Weekend Family Protection Workbook. Also add a section right before "Important Disclaimer" called "Your Trust Structure" that explains, using the TruHeirs framework, which assets go into the Private Irrevocable Family Trust, the 508(c)(1)(a) Ministry Trust, and the Irrevocable Business Trust (with Holding, Management, and Operating LLCs under the Business Trust, an Offshore Trust on top only if they have foreign assets, and retirement accounts staying personal). Use their answers to "structure_priority". If they have a revocable trust, explain how its assets will be reviewed and moved into the irrevocable trusts. Include commodities. Do not list documents to bring; that is shown separately.

` : ""}Keep the whole document under ${isWorkbook ? "2,500" : "2,000"} words. Use headings and short paragraphs or bullet points. Speak directly to the family ("You and your family..."). Be honest and direct about risk without scaring them, and always pair a risk with a solution.

Family answers:
${JSON.stringify(formForWriter, null, 2)}`;


    const requestPlan = () => fetch("https://ai.gateway.lovable.dev/v1/chat/completions", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "Authorization": `Bearer ${LOVABLE_API_KEY}`,
      },
      body: JSON.stringify({
        model: "google/gemini-3-flash-preview",
        messages: [
          { role: "system", content: systemPrompt },
          { role: "user", content: userPrompt },
        ],
      }),
    });

    let aiRes = await requestPlan();
    for (let attempt = 0; attempt < 2 && (aiRes.status === 429 || aiRes.status >= 500); attempt++) {
      await new Promise(resolve => setTimeout(resolve, 1500 * (attempt + 1)));
      aiRes = await requestPlan();
    }

    if (!aiRes.ok) {
      const errText = await aiRes.text();
      console.error("[FAMILY-PROTECTION-PLAN] AI ERROR:", aiRes.status, errText);
      if (aiRes.status === 429) throw new Error("Our writer is busy right now. Please try again in a minute.");
      if (aiRes.status === 402) throw new Error("AI credits are used up. Please contact support.");
      throw new Error("We could not build your plan right now. Please try again.");
    }

    const aiData = await aiRes.json();
    const planText: string = aiData.choices?.[0]?.message?.content ?? "";
    if (!planText) throw new Error("AI returned empty plan");

    // Optionally create a Google Doc if service account is configured
    let documentUrl: string | null = null;
    const serviceAccountJson = Deno.env.get("GOOGLE_SERVICE_ACCOUNT_JSON");
    if (serviceAccountJson) {
      try {
        const accessToken = await getGoogleAccessToken(serviceAccountJson);
        const title = `${form_data.family_name || "Family"} ${isWorkbook ? "Protection Workbook" : "Protection Plan"}`;
        const createRes = await fetch("https://docs.googleapis.com/v1/documents", {
          method: "POST",
          headers: { Authorization: `Bearer ${accessToken}`, "Content-Type": "application/json" },
          body: JSON.stringify({ title }),
        });
        if (createRes.ok) {
          const doc = await createRes.json();
          const docId = doc.documentId;
          await fetch(`https://docs.googleapis.com/v1/documents/${docId}:batchUpdate`, {
            method: "POST",
            headers: { Authorization: `Bearer ${accessToken}`, "Content-Type": "application/json" },
            body: JSON.stringify({
              requests: [{ insertText: { location: { index: 1 }, text: planText } }],
            }),
          });
          await fetch(`https://www.googleapis.com/drive/v3/files/${docId}/permissions`, {
            method: "POST",
            headers: { Authorization: `Bearer ${accessToken}`, "Content-Type": "application/json" },
            body: JSON.stringify({ role: "writer", type: "anyone" }),
          });
          documentUrl = `https://docs.google.com/document/d/${docId}/edit`;
        }
      } catch (e) {
        console.error("Google Doc creation skipped:", e);
      }
    }

    // Save submission (update the existing one instead of creating duplicates).
    const submission = {
      user_id: user.id,
      trust_type: trustType,
      form_data,
      generated_document: documentUrl,
      status: "completed",
    } as const;

    const { data: existing } = await supabaseClient
      .from("trust_submissions")
      .select("id")
      .eq("user_id", user.id)
      .eq("trust_type", trustType)
      .order("created_at", { ascending: false })
      .limit(1)
      .maybeSingle();

    let submissionError: any = null;
    if (existing?.id) {
      const res = await supabaseClient
        .from("trust_submissions")
        .update({ form_data, generated_document: documentUrl, status: "completed" } as any)
        .eq("id", existing.id);
      submissionError = res.error;
    } else {
      let { error } = await supabaseClient.from("trust_submissions").insert(submission as any);
      if (error) {
        await new Promise(resolve => setTimeout(resolve, 500));
        const retry = await supabaseClient.from("trust_submissions").insert(submission as any);
        error = retry.error;
      }
      submissionError = error;
    }

    if (submissionError) {
      console.error("[FAMILY-PROTECTION-PLAN] SAVE ERROR:", submissionError);
      throw new Error("Your plan was created, but could not be saved. Please try again.");
    }

    if (isWorkbook) {
      try { await notifyAdmins(supabaseClient, form_data, user.email ?? ""); }
      catch (e) { console.error("[FAMILY-PROTECTION-PLAN] admin email failed:", e); }
    }

    return new Response(JSON.stringify({ plan_text: planText, document_url: documentUrl }), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (error) {
    const msg = error instanceof Error ? error.message : String(error);
    console.error("[FAMILY-PROTECTION-PLAN] ERROR:", msg);
    return new Response(JSON.stringify({ error: msg }), {
      status: 500,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});

async function getGoogleAccessToken(serviceAccountJson: string): Promise<string> {
  const sa = JSON.parse(serviceAccountJson);
  const now = Math.floor(Date.now() / 1000);
  const header = { alg: "RS256", typ: "JWT" };
  const payload = {
    iss: sa.client_email,
    scope: "https://www.googleapis.com/auth/drive https://www.googleapis.com/auth/documents",
    aud: "https://oauth2.googleapis.com/token",
    iat: now,
    exp: now + 3600,
  };
  const encode = (o: unknown) =>
    btoa(JSON.stringify(o)).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
  const unsigned = `${encode(header)}.${encode(payload)}`;
  const pem = sa.private_key
    .replace("-----BEGIN PRIVATE KEY-----", "")
    .replace("-----END PRIVATE KEY-----", "")
    .replace(/\n/g, "");
  const bin = Uint8Array.from(atob(pem), c => c.charCodeAt(0));
  const key = await crypto.subtle.importKey(
    "pkcs8", bin, { name: "RSASSA-PKCS1-v1_5", hash: "SHA-256" }, false, ["sign"]
  );
  const sig = await crypto.subtle.sign("RSASSA-PKCS1-v1_5", key, new TextEncoder().encode(unsigned));
  const sigB64 = btoa(String.fromCharCode(...new Uint8Array(sig)))
    .replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
  const jwt = `${unsigned}.${sigB64}`;
  const res = await fetch("https://oauth2.googleapis.com/token", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: `grant_type=urn%3Aietf%3Aparams%3Aoauth%3Agrant-type%3Ajwt-bearer&assertion=${jwt}`,
  });
  if (!res.ok) throw new Error(`Google token exchange failed: ${await res.text()}`);
  const data = await res.json();
  return data.access_token;
}

async function notifyAdmins(sb: any, form: any, clientEmail: string) {
  const resendKey = Deno.env.get("RESEND_API_KEY");
  if (!resendKey) return;
  const fromEmail = Deno.env.get("RESEND_FROM_EMAIL") || "TruHeirs <noreply@truheirs.app>";
  const { data: roles } = await sb.from("user_roles").select("user_id").in("role", ["owner", "admin"]);
  const { data: admins } = await sb.from("profiles").select("user_id, email").eq("is_admin", true);
  const ids = new Set<string>([...(roles || []).map((r: any) => r.user_id), ...(admins || []).map((a: any) => a.user_id)]);
  if (!ids.size) return;
  const { data: profs } = await sb.from("profiles").select("email").in("user_id", [...ids]);
  const emails = [...new Set((profs || []).map((p: any) => (p.email || "").trim().toLowerCase()).filter(Boolean))];
  if (!emails.length) return;
  const name = form.full_name || clientEmail || "A client";
  const esc = (t: string) => String(t).replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c] as string));
  const html = `<div style="font-family:Arial,sans-serif;max-width:560px;margin:auto;border:1px solid #eee;border-radius:12px;overflow:hidden">
  <div style="background:#290a52;padding:20px 24px"><h2 style="color:#ffb500;margin:0">Protection Workbook Submitted</h2></div>
  <div style="padding:24px;color:#222;line-height:1.5">
  <p><strong>${esc(name)}</strong>${clientEmail ? ` (${esc(clientEmail)})` : ""} just finished the VIP Weekend Family Protection Workbook.</p>
  <p>Family: ${esc(form.family_name || "-")}<br/>State: ${esc(form.state || "-")}</p>
  <p><a href="https://truheirs.app/client-retention" style="background:#ffb500;color:#290a52;padding:10px 18px;border-radius:8px;text-decoration:none;font-weight:bold">View submission</a></p>
  <p style="color:#888;font-size:12px">The Fampreneurs Team</p></div></div>`;
  for (const to of emails) {
    await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: { Authorization: `Bearer ${resendKey}`, "Content-Type": "application/json" },
      body: JSON.stringify({ from: fromEmail, to: [to], subject: `Protection Workbook submitted: ${name}`, html }),
    });
  }
}
