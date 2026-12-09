import { Webhook } from 'npm:standardwebhooks@1'
import { createClient } from 'npm:@supabase/supabase-js@2'
import { Resend } from 'npm:resend@4.0.0'
import { corsHeaders } from 'npm:@supabase/supabase-js@2/cors'
import { readReleaseUpdate } from './release-update.ts'

const projectId = '27136ee7-1259-4a9a-9864-1109582fab4d'
const appUrl = 'https://truheirs.app'
const reply = (status: number, body: Record<string, unknown>) => new Response(JSON.stringify(body), { status, headers: { ...corsHeaders, 'Content-Type': 'application/json' } })
const escapeHtml = (value: string) => value.replace(/[&<>"']/g, character => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[character] || character)

Deno.serve(async req => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders })
  if (req.method !== 'POST') return reply(405, { error: 'POST required' })
  const secret = Deno.env.get('LOVABLE_EVENTS_SIGNING_SECRET')
  if (!secret) return reply(503, { error: 'Connect the publish signing secret first' })
  const raw = await req.text()
  if (raw.length > 100_000) return reply(413, { error: 'Delivery too large' })
  let event: Record<string, unknown>
  try {
    event = new Webhook(secret).verify(raw, Object.fromEntries(req.headers)) as Record<string, unknown>
  } catch {
    return reply(401, { error: 'Invalid delivery signature' })
  }
  const data = event.data && typeof event.data === 'object' ? event.data as Record<string, unknown> : {}
  const project = data.project && typeof data.project === 'object' ? data.project as Record<string, unknown> : {}
  const type = event.type ?? event.event_type
  const id = data.project_id ?? project.id ?? event.project_id
  if (type !== 'project.published.v1' || id !== projectId) return reply(200, { ignored: true })
  const release = readReleaseUpdate(event)
  if (release.adminOnly) return reply(200, { ignored: true, reason: 'staff_only_update' })
  const eventId = req.headers.get('webhook-id')
  if (!eventId || eventId.length > 200) return reply(400, { error: 'Delivery ID required' })

  try {
    const client = createClient(Deno.env.get('SUPABASE_URL') || '', Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') || '')
    const { data: count, error } = await client.rpc('notify_software_update', { p_event_id: eventId, p_summary: release.summary })
    if (error) throw error
    if (!count) return reply(200, { notified: 0, emailsSent: 0, duplicate: true })

    const profiles: { user_id: string; display_name: string | null; email: string | null }[] = []
    for (let offset = 0; ; offset += 1000) {
      const { data: rows, error: profilesError } = await client.from('profiles').select('user_id,display_name,email').eq('truheirs_access', true).order('user_id').range(offset, offset + 999)
      if (profilesError) throw profilesError
      profiles.push(...(rows || []))
      if (!rows || rows.length < 1000) break
    }
    const optedOut = new Set<string>()
    for (let offset = 0; offset < profiles.length; offset += 200) {
      const ids = profiles.slice(offset, offset + 200).map(profile => profile.user_id)
      const { data: preferences } = await client.from('communication_preferences').select('user_id').eq('email_updates', false).in('user_id', ids)
      ;(preferences || []).forEach(preference => optedOut.add(preference.user_id))
    }
    const authEmails = new Map<string, string>()
    for (let page = 1; ; page++) {
      const { data: users, error: usersError } = await client.auth.admin.listUsers({ page, perPage: 1000 })
      if (usersError) throw usersError
      for (const user of users.users) if (user.email) authEmails.set(user.id, user.email)
      if (users.users.length < 1000) break
    }

    const resendKey = Deno.env.get('RESEND_API_KEY')
    if (!resendKey) return reply(200, { notified: count, emailsSent: 0, emailError: 'Email service is not configured' })
    const resend = new Resend(resendKey)
    const fromEmail = Deno.env.get('RESEND_FROM_EMAIL') || 'onboarding@resend.dev'
    let emailsSent = 0
    let emailFailures = 0
    const recipients = profiles.filter(profile => !optedOut.has(profile.user_id) && (authEmails.get(profile.user_id) || profile.email))
    for (let offset = 0; offset < recipients.length; offset += 20) {
      await Promise.all(recipients.slice(offset, offset + 20).map(async profile => {
        const email = authEmails.get(profile.user_id) || profile.email
        if (!email) return
        const greeting = escapeHtml(profile.display_name || 'there')
        const summary = escapeHtml(release.summary)
        const { error: emailError } = await resend.emails.send({
          from: `TruHeirs <${fromEmail}>`,
          to: [email],
          subject: 'What is new in TruHeirs',
          html: `<!doctype html><html><body style="margin:0;background:#f7f6f3;font-family:Arial,sans-serif;color:#290a52"><div style="max-width:600px;margin:auto;padding:24px"><div style="background:#290a52;color:#fff;padding:28px;border-radius:16px 16px 0 0"><h1 style="margin:0;font-size:24px">What is new in TruHeirs</h1></div><div style="background:#fff;padding:28px;border:1px solid #e7e3dc;border-top:0;border-radius:0 0 16px 16px"><p>Hi ${greeting},</p><p>We just published an update to your workspace.</p><div style="border-left:4px solid #ffb500;background:#f7f6f3;padding:16px;margin:20px 0">${summary}</div><a href="${appUrl}/dashboard" style="display:inline-block;background:#ffb500;color:#290a52;text-decoration:none;font-weight:bold;padding:12px 22px;border-radius:8px">Open TruHeirs</a><p style="font-size:12px;color:#6b6560;margin-top:28px">You receive product updates as a TruHeirs member. <a href="${appUrl}/profile-settings?tab=privacy">Manage email preferences</a>.</p><p style="font-size:12px;color:#6b6560">VNCI, LLC (TruHeirs), 1650 Marietta Boulevard NW Unit D58, Atlanta, GA 30318</p></div></div></body></html>`,
        })
        if (emailError) { emailFailures++; console.error('Update email failed', emailError) }
        else emailsSent++
      }))
    }
    return reply(200, { notified: count, emailsSent, emailFailures })
  } catch (error) {
    console.error('Software update delivery failed', error)
    return reply(500, { error: 'Update alerts could not be delivered' })
  }
})
