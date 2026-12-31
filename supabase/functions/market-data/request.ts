// Checks what the page asked for. Only three Finnhub reads are allowed.
export type MarketRequest =
  | { action: 'status' }
  | { action: 'remove' }
  | { action: 'save'; apiKey: string }
  | { action: 'get'; path: 'quote' | 'stock/metric' | 'calendar/earnings'; params: Record<string, string> }

const isSymbol = (v: unknown): v is string => typeof v === 'string' && /^[A-Z][A-Z./-]{0,6}$/.test(v)
const isDay = (v: unknown): v is string => {
  if (typeof v !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(v)) return false
  const date = new Date(`${v}T00:00:00Z`)
  return !isNaN(date.getTime()) && date.toISOString().startsWith(v)
}
const onlyKeys = (o: Record<string, unknown>, keys: string[]) => Object.keys(o).length === keys.length && keys.every((k) => k in o)

export function readMarketRequest(body: unknown): MarketRequest | null {
  if (typeof body !== 'object' || body === null) return null
  const b = body as Record<string, unknown>
  if (b.action === 'status' || b.action === 'remove') return { action: b.action }
  if (b.action === 'save') {
    const apiKey = typeof b.api_key === 'string' ? b.api_key.trim() : ''
    return /^[A-Za-z0-9_-]{10,100}$/.test(apiKey) ? { action: 'save', apiKey } : null
  }
  if (b.action !== 'get' || typeof b.params !== 'object' || b.params === null) return null
  const p = b.params as Record<string, unknown>
  if (!isSymbol(p.symbol)) return null
  const params = p as Record<string, string>
  if (b.path === 'quote' && onlyKeys(p, ['symbol'])) return { action: 'get', path: b.path, params }
  if (b.path === 'stock/metric' && onlyKeys(p, ['symbol', 'metric']) && p.metric === 'all') return { action: 'get', path: b.path, params }
  if (b.path === 'calendar/earnings' && onlyKeys(p, ['symbol', 'from', 'to']) && isDay(p.from) && isDay(p.to) && p.from <= p.to) return { action: 'get', path: b.path, params }
  return null
}
