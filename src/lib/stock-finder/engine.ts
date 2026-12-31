export type RuleId = 'profit' | 'cap' | 'volume' | 'beta' | 'year' | 'earnings'
export interface RuleSetting { on: boolean; n?: number }
export type Rules = Record<RuleId, RuleSetting>
export interface RuleInfo { id: RuleId; label: string; unit?: string; min?: number; step?: number }

export const DEFAULT_RULES: Rules = {
  profit: { on: true }, cap: { on: true, n: 10 }, volume: { on: true, n: 1 }, beta: { on: true, n: 1.5 }, year: { on: true, n: 20 }, earnings: { on: true, n: 30 },
}
export const RULES: RuleInfo[] = [
  { id: 'profit', label: 'The company made money over the last 12 months' },
  { id: 'cap', label: 'The company is worth at least', unit: 'billion dollars', min: 0, step: 1 },
  { id: 'volume', label: 'It trades at least', unit: 'million shares a day', min: 0, step: 0.5 },
  { id: 'beta', label: 'Its price swings no more than', unit: 'times the market', min: 0.1, step: 0.1 },
  { id: 'year', label: 'It hasn\u2019t dropped more than', unit: '% over the last year', min: 1, step: 1 },
  { id: 'earnings', label: 'No earnings report in the next', unit: 'days', min: 1, step: 1 },
]

export type CheckState = 'pass' | 'fail' | 'unknown'
export interface Check { id: RuleId | 'price'; state: CheckState; text: string }
export interface StockFacts {
  symbol: string
  name?: string
  price: number
  metric?: Record<string, unknown>
  /** A date, null when nothing is listed, or undefined when it could not be checked. */
  earnings?: string | null
}
export interface StockResult {
  symbol: string
  name?: string
  price: number
  cost: number
  checks: Check[]
  watch: string[]
  pass: boolean
  missed: Check[]
}

const num = (v: unknown): number | null => (typeof v === 'number' && isFinite(v) ? v : null)
const f = (n: number, d = 0) => n.toLocaleString('en-US', { maximumFractionDigits: d })
const usd = (n: number) => '$' + f(n)

export function evaluate(s: StockFacts, rules: Rules, limit: number, budget?: number): StockResult {
  const m = s.metric || {}
  const c: Check[] = []
  const add = (id: Check['id'], state: CheckState, text: string) => c.push({ id, state, text })
  const cost = s.price * 100
  add('price', cost <= limit ? 'pass' : 'fail', cost <= limit ? `100 shares cost ${usd(cost)}, under your ${usd(limit)} limit` : `100 shares cost ${usd(cost)}, over your ${usd(limit)} limit`)
  // A missing number is "unknown", which never counts as a pass.
  const test = (id: RuleId, v: number | null, ok: (v: number) => boolean, yes: (v: number) => string, no: (v: number) => string, none: string) => {
    if (!rules[id].on) return
    if (v === null) add(id, 'unknown', none)
    else add(id, ok(v) ? 'pass' : 'fail', ok(v) ? yes(v) : no(v))
  }
  test('profit', num(m.epsTTM), v => v > 0, v => `Made $${v.toFixed(2)} of profit per share over the last 12 months`, v => `Lost $${Math.abs(v).toFixed(2)} per share over the last 12 months`, 'No profit numbers available')
  const cap = num(m.marketCapitalization)
  test('cap', cap === null ? null : cap / 1000, v => v >= rules.cap.n!, v => `Large company, worth about $${f(v)} billion`, v => `Worth about $${f(v, 1)} billion, under your ${rules.cap.n} billion rule`, 'No company size available')
  test('volume', num(m['10DayAverageTradingVolume']), v => v >= rules.volume.n!, v => `Trades about ${f(v, 1)} million shares a day`, v => `Only trades about ${f(v, 1)} million shares a day`, 'No trading volume available')
  test('beta', num(m.beta), v => v <= rules.beta.n!, v => `Price swings about ${v.toFixed(1)} times as much as the market`, v => `Price swings about ${v.toFixed(1)} times as much as the market, over your ${rules.beta.n} rule`, 'No price swing number available')
  test('year', num(m['52WeekPriceReturnDaily']), v => v >= -rules.year.n!, v => `${v >= 0 ? 'Up' : 'Down'} ${f(Math.abs(v))}% over the last year`, v => `Down ${f(Math.abs(v))}% over the last year`, 'No one-year price change available')
  if (rules.earnings.on) {
    if (s.earnings === undefined) add('earnings', 'unknown', 'Couldn\u2019t check the earnings date')
    else if (s.earnings) add('earnings', 'fail', `Reports earnings on ${s.earnings}`)
    else add('earnings', 'pass', `No earnings report listed in the next ${rules.earnings.n} days`)
  }
  const watch = [`If it drops 20%, you\u2019d be down ${usd(cost * 0.2)} on 100 shares`]
  if (budget && cost > budget * 0.5) watch.push(`Uses ${f(cost / budget * 100)}% of your money on one stock`)
  const hi = num(m['52WeekHigh']), lo = num(m['52WeekLow']), b = num(m.beta), g = num(m.revenueGrowthTTMYoy)
  if (hi && s.price >= hi * 0.95) watch.push('Close to its highest price of the last year')
  if (lo && s.price <= lo * 1.08) watch.push('Close to its lowest price of the last year')
  if (b !== null && b > 1.15) watch.push('Moves up and down more than the market')
  if (g !== null && g < 0) watch.push(`Sales shrank ${f(Math.abs(g))}% over the last year`)
  return {
    symbol: s.symbol, name: s.name, price: s.price, cost, checks: c, watch,
    pass: c.every(x => x.state === 'pass'), missed: c.filter(x => x.state !== 'pass'),
  }
}

export class KeyError extends Error {}

export interface MarketResponse { status: number; ok: boolean; json: () => Promise<any> }
export type MarketFetcher = (url: string, init: { signal?: AbortSignal }) => Promise<MarketResponse>
export type MarketCall = (path: string, params: Record<string, string>, signal?: AbortSignal) => Promise<any>
export interface ClientOptions {
  key: string
  fetcher?: MarketFetcher
  perMin?: number
  sleep?: (ms: number) => Promise<unknown>
  now?: () => number
  onWait?: () => void
}

export function client({ key, fetcher = fetch as MarketFetcher, perMin = 55, sleep = ms => new Promise(r => setTimeout(r, ms)), now = Date.now, onWait }: ClientOptions): MarketCall {
  const hits: number[] = []
  return async function call(path, params, signal) {
    for (let tries = 0; ; tries++) {
      while (hits.length && now() - hits[0] > 61e3) hits.shift()
      if (hits.length >= perMin) {
        onWait?.()
        await sleep(Math.max(50, 61e3 - (now() - hits[0])))
        if (signal?.aborted) throw new DOMException('stop', 'AbortError')
        continue
      }
      hits.push(now())
      const r = await fetcher(`https://finnhub.io/api/v1/${path}?${new URLSearchParams({ ...params, token: key })}`, { signal })
      if (r.status === 401) throw new KeyError('Finnhub didn\u2019t accept your data key. Check it in Settings.')
      if (r.status === 429) {
        if (tries >= 3) throw new Error('Finnhub is busy. Wait a minute and scan again.')
        onWait?.()
        await sleep(2e4)
        continue
      }
      if (r.status === 403) return null
      if (!r.ok) throw new Error(`Finnhub had a problem (${r.status}). Try again in a few minutes.`)
      return r.json()
    }
  }
}

export interface ScanOptions {
  symbols: { symbol: string; name?: string }[]
  call: MarketCall
  rules: Rules
  limit: number
  budget: number
  signal?: AbortSignal
  onProgress?: (step: 'price' | 'rules', done: number, total: number) => void
  today: string
  horizon: string
}
export interface ScanResult { results: StockResult[]; noData: string[]; scanned: number; affordable: number }

export async function scan({ symbols, call, rules, limit, budget, signal, onProgress, today, horizon }: ScanOptions): Promise<ScanResult> {
  const priced: StockFacts[] = [], noData: string[] = [], out: StockResult[] = []
  let done = 0
  for (const { symbol, name } of symbols) {
    if (signal?.aborted) throw new DOMException('stop', 'AbortError')
    const q = await call('quote', { symbol }, signal)
    if (q && q.c > 0) { if (q.c * 100 <= limit) priced.push({ symbol, name, price: q.c }) } else noData.push(symbol)
    onProgress?.('price', ++done, symbols.length)
  }
  done = 0
  for (const s of priced) {
    if (signal?.aborted) throw new DOMException('stop', 'AbortError')
    const m = await call('stock/metric', { symbol: s.symbol, metric: 'all' }, signal)
    s.metric = m?.metric || {}
    if (rules.earnings.on) {
      const e = await call('calendar/earnings', { symbol: s.symbol, from: today, to: horizon }, signal)
      if (e && Array.isArray(e.earningsCalendar)) s.earnings = e.earningsCalendar.map((x: { date: string }) => x.date).filter((d: string) => d >= today).sort()[0] || null
    }
    out.push(evaluate(s, rules, limit, budget))
    onProgress?.('rules', ++done, priced.length)
  }
  return { results: out, noData, scanned: symbols.length, affordable: priced.length }
}
