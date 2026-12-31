import { corsHeaders } from 'npm:@supabase/supabase-js@2/cors'
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'
import { getSignedInUserId } from '../_shared/caller-auth.ts'
import { readMarketRequest } from './request.ts'

const json = (data: unknown, status = 200) =>
  new Response(JSON.stringify(data), { status, headers: { ...corsHeaders, 'Content-Type': 'application/json', 'Cache-Control': 'no-store' } })

// Saves each member's own Finnhub key and reads stock data with it. The key is never sent
// back or logged. Finnhub's own status travels inside a normal 200 reply, so a rejected
// Finnhub key cannot be mistaken for an expired TruHeirs sign-in (a real 401 here).
export async function handler(req: Request): Promise<Response> {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders })
  if (req.method !== 'POST') return json({ error: 'POST only' }, 405)
  try {
    const userId = await getSignedInUserId(req)
    if (!userId) return json({ error: 'Please sign in again.' }, 401)

    const request = readMarketRequest(await req.json().catch(() => null))
    if (!request) return json({ error: 'Check what you entered and try again.' }, 400)

    const db = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!, { auth: { persistSession: false } })
    const hasAccess = async (tool: string) => {
      const { data, error } = await db.rpc('has_tool_access', { _user_id: userId, _tool: tool })
      if (error) throw new Error(`Access check failed: ${error.message}`)
      return data === true
    }
    // The journal may save a key and read prices. Everything else needs the stock finder.
    const journalAllowed = request.action !== 'get' || request.path === 'quote'
    const allowed = await hasAccess('stock_finder') || (journalAllowed && await hasAccess('trade_journal'))
    if (!allowed) return json({ error: 'You don\u2019t have access to this yet.', code: 'no_access' }, 403)

    if (request.action === 'save') {
      const { error } = await db.from('market_data_keys').upsert({ user_id: userId, api_key: request.apiKey, updated_at: new Date().toISOString() })
      if (error) throw new Error(`Key save failed: ${error.code}`)
      return json({ saved: true })
    }
    if (request.action === 'remove') {
      const { error } = await db.from('market_data_keys').delete().eq('user_id', userId)
      if (error) throw new Error(`Key removal failed: ${error.code}`)
      return json({ saved: false })
    }

    const { data: row, error } = await db.from('market_data_keys').select('api_key').eq('user_id', userId).maybeSingle()
    if (error) throw new Error(`Key lookup failed: ${error.code}`)
    if (request.action === 'status') return json({ saved: !!row })
    if (!row) return json({ code: 'no_key' })

    // The key goes in a header, so it can never show up in a logged address.
    let upstream: Response
    try {
      upstream = await fetch(`https://finnhub.io/api/v1/${request.path}?${new URLSearchParams(request.params)}`, {
        headers: { 'X-Finnhub-Token': row.api_key }, redirect: 'error', signal: AbortSignal.timeout(15_000),
      })
    } catch {
      return json({ status: 502 })
    }
    if (!upstream.ok) {
      await upstream.body?.cancel()
      return json({ status: upstream.status })
    }
    const data = await upstream.json().catch(() => null)
    return data === null ? json({ status: 502 }) : json({ status: 200, data })
  } catch (error) {
    console.error('market-data failed', error instanceof Error ? error.message : 'unknown error')
    return json({ error: 'We couldn\u2019t reach the stock data. Try again in a few minutes.' }, 500)
  }
}
