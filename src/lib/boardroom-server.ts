import { supabase } from '@/integrations/supabase/client'
import { invokeAuthenticatedFunction } from '@/lib/authenticated-function'
import { KeyError, type MarketFetcher } from '@/lib/stock-finder/engine'

type Invoke = (body: Record<string, unknown>) => Promise<{ data: any; error: any }>

export const NO_KEY_MESSAGE = 'Add your free data key first.'
export const OFFLINE_MESSAGE = 'We couldn\u2019t reach the stock data. Check your internet and try again.'

/** Turns a failed server call into plain words. Finnhub answers never arrive this way. */
async function serverMessage(error: any, fallback: string): Promise<string> {
  const response = error?.context
  if (response && typeof response.json === 'function') {
    if (response.status === 401) return 'Your TruHeirs sign-in ended. Sign in again to keep going.'
    const body = await response.json().catch(() => null)
    if (typeof body?.error === 'string' && response.status !== 404) return body.error
  }
  return fallback
}

const invokeAs = (userId: string, name: string): Invoke => body => invokeAuthenticatedFunction(supabase as any, userId, name, body)

/**
 * Lets the stock finder's own client talk to our server instead of Finnhub, so the data
 * key never reaches the browser. The server reports Finnhub's answer inside its reply.
 */
export function createMarketFetcher(invoke: Invoke): MarketFetcher {
  return async (url, { signal }) => {
    const stopped = () => new DOMException('stop', 'AbortError')
    if (signal?.aborted) throw stopped()
    const target = new URL(url)
    const params = Object.fromEntries(target.searchParams)
    delete params.token
    const request = invoke({ action: 'get', path: target.pathname.replace('/api/v1/', ''), params })
    const { data, error } = await new Promise<{ data: any; error: any }>((resolve, reject) => {
      const abort = () => reject(stopped())
      signal?.addEventListener('abort', abort, { once: true })
      request.then(resolve, reject).finally(() => signal?.removeEventListener('abort', abort))
    })
    if (error) throw new Error(await serverMessage(error, OFFLINE_MESSAGE))
    if (data?.code === 'no_key') throw new KeyError(NO_KEY_MESSAGE)
    if (typeof data?.status !== 'number') throw new Error(OFFLINE_MESSAGE)
    return { status: data.status, ok: data.status >= 200 && data.status < 300, json: async () => data.data }
  }
}

export const marketFetcherFor = (userId: string) => createMarketFetcher(invokeAs(userId, 'market-data'))

export async function marketKeyRequest(userId: string, body: { action: 'status' | 'remove' } | { action: 'save'; api_key: string }): Promise<boolean> {
  const { data, error } = await invokeAs(userId, 'market-data')(body)
  if (error || typeof data?.saved !== 'boolean') throw new Error(await serverMessage(error, 'We couldn\u2019t reach your data key settings. Try again in a minute.'))
  return data.saved
}

export type AiRequest =
  | { mode: 'explain_stock'; symbol: string; name: string; facts: string[]; risks: string[] }
  | { mode: 'review_journal'; fees: string; stock: string; total: string; incomplete: boolean; working: string[]; fix: string[]; notes: string[] }

export async function askBoardroomAi(userId: string, body: AiRequest): Promise<string> {
  const { data, error } = await invokeAs(userId, 'boardroom-ai')(body)
  if (error || typeof data?.text !== 'string') throw new Error(await serverMessage(error, 'AI couldn\u2019t run right now. Try again in a few minutes.'))
  return data.text
}
