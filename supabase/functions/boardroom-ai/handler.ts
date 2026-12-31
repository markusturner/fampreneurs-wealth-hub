import { corsHeaders } from 'npm:@supabase/supabase-js@2/cors'
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'
import { streamResponse, GatewayError } from 'npm:@lovable.dev/ai-gateway@0.4.1'
import type {} from './generated/models.d.ts'
import { getSignedInUserId } from '../_shared/caller-auth.ts'
import { MAX_BODY, readAiRequest, safeAiText } from './prompts.ts'

const json = (data: unknown, status = 200) =>
  new Response(JSON.stringify(data), { status, headers: { ...corsHeaders, 'Content-Type': 'application/json', 'Cache-Control': 'no-store' } })

// Explains a stock or reviews a journal, using only the facts the page sends.
export async function handler(req: Request): Promise<Response> {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders })
  if (req.method !== 'POST') return json({ error: 'POST only' }, 405)
  try {
    const userId = await getSignedInUserId(req)
    if (!userId) return json({ error: 'Please sign in again.' }, 401)

    const raw = await req.text()
    if (raw.length > MAX_BODY) return json({ error: 'That\u2019s too much for AI to read at once.' }, 413)
    let body: unknown = null
    try { body = JSON.parse(raw) } catch { /* refused below */ }
    const job = readAiRequest(body)
    if (!job) return json({ error: 'AI couldn\u2019t read that. Refresh the page and try again.' }, 400)

    const db = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!, { auth: { persistSession: false } })
    const access = await db.rpc('has_tool_access', { _user_id: userId, _tool: job.tool })
    if (access.error) throw new Error(`Access check failed: ${access.error.message}`)
    if (access.data !== true) return json({ error: 'You don\u2019t have access to this yet.', code: 'no_access' }, 403)

    const usage = await db.rpc('use_boardroom_ai_request', { _user_id: userId })
    if (usage.error) throw new Error(`Daily count failed: ${usage.error.message}`)
    if (usage.data !== true) return json({ error: 'You\u2019ve used all 30 AI requests for today. Try again tomorrow.', code: 'daily_limit' }, 429)

    let output = ''
    let completed = false
    let refused = false
    const stream = await streamResponse({
      model: 'openai/gpt-6-astra', reasoning: { effort: 'low' },
      input: [{ role: 'system', content: job.system }, { role: 'user', content: job.input }],
    })
    for await (const event of stream) {
      if (event.type === 'response.output_text.delta') output += event.delta
      if (event.type === 'response.completed') completed = event.response.status === 'completed'
      if (event.type === 'response.refusal.delta') refused = true
    }
    if (!completed || refused) return json({ error: 'AI couldn\u2019t finish that answer. The facts on your page are still here.' }, 502)
    const text = safeAiText(output)
    if (!text) return json({ error: 'AI couldn\u2019t give a clear answer this time. Try again.' }, 502)
    return json({ text })
  } catch (error) {
    if (error instanceof GatewayError) {
      console.error('boardroom-ai gateway error', error.code, error.httpStatus)
      if (error.httpStatus === 402) return json({ error: 'AI is turned off for the moment. Please let our team know.', code: 'ai_credits' }, 402)
      if (error.httpStatus === 429) return json({ error: 'AI is busy right now. Wait a minute and try again.', code: 'ai_busy' }, 429)
    } else console.error('boardroom-ai failed', error instanceof Error ? error.message : 'unknown error')
    return json({ error: 'AI couldn\u2019t run right now. Try again in a few minutes.' }, 500)
  }
}
