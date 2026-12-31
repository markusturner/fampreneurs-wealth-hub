import { describe, expect, test } from 'bun:test'
import { client, DEFAULT_RULES, evaluate, KeyError, scan } from '../src/lib/stock-finder/engine'
import { finderState, parseSymbols } from '../src/lib/stock-finder/state'
import { LIST } from '../src/lib/stock-finder/universe'

const good = { epsTTM: 2, marketCapitalization: 300000, '10DayAverageTradingVolume': 12, beta: 0.6, '52WeekPriceReturnDaily': 5 }

describe('stock rules', () => {
  test('a stock that meets every rule passes', () => {
    expect(evaluate({ symbol: 'A', price: 50, metric: good, earnings: null }, DEFAULT_RULES, 6000, 10000).pass).toBe(true)
  })
  test('a missing number never counts as a pass', () => {
    const r = evaluate({ symbol: 'A', price: 50, metric: {}, earnings: null }, DEFAULT_RULES, 6000, 10000)
    expect(r.pass).toBe(false)
    expect(r.missed.map(m => m.state)).toEqual(['unknown', 'unknown', 'unknown', 'unknown', 'unknown'])
    for (const key of Object.keys(good)) expect(evaluate({ symbol: 'A', price: 50, metric: { ...good, [key]: undefined }, earnings: null }, DEFAULT_RULES, 6000, 10000).pass).toBe(false)
  })
  test('an earnings date that could not be checked is not a pass', () => {
    expect(evaluate({ symbol: 'A', price: 50, metric: good }, DEFAULT_RULES, 6000, 1e4).pass).toBe(false)
  })
})

describe('stock data client', () => {
  test('keeps to the lookups allowed each minute and retries when Finnhub is busy', async () => {
    let clock = 0, n = 0
    const call = client({ key: 'k', perMin: 5, now: () => clock, sleep: async ms => { clock += ms }, fetcher: async () => { n++; return { status: n === 3 ? 429 : 200, ok: n !== 3, json: async () => ({ c: 10 }) } } })
    for (let i = 0; i < 12; i++) await call('quote', {})
    expect(n).toBe(13)
    expect(clock).toBeGreaterThan(1e5)
  })
  test('a rejected key and a paid-only answer are told apart', async () => {
    const reply = (status: number) => client({ key: 'k', fetcher: async () => ({ status, ok: false, json: async () => ({}) }) })('quote', {})
    await expect(reply(401)).rejects.toBeInstanceOf(KeyError)
    expect(await reply(403)).toBeNull()
  })
  test('a scan reports stocks with no price and stops when asked', async () => {
    const call = async (path: string, p: Record<string, string>) => path === 'quote' ? { c: { A: 50, B: 90, C: 0 }[p.symbol] } : path === 'stock/metric' ? { metric: good } : { earningsCalendar: [] }
    const options = { symbols: [{ symbol: 'A' }, { symbol: 'B' }, { symbol: 'C' }], call, rules: DEFAULT_RULES, limit: 6000, budget: 10000, today: '2026-01-01', horizon: '2026-01-31' }
    const r = await scan(options)
    expect([r.scanned, r.affordable, r.noData, r.results.map(x => [x.symbol, x.pass])]).toEqual([3, 1, ['C'], [['A', true]]])
    const stop = new AbortController()
    await expect(scan({ ...options, signal: stop.signal, onProgress: () => stop.abort() })).rejects.toMatchObject({ name: 'AbortError' })
  })
})

test('saved settings keep the member\u2019s choices and fill in the rest', () => {
  const s = finderState({ budget: 5000, rules: { ...DEFAULT_RULES, cap: { on: false, n: 3 } } })
  expect([s.budget, s.rules.cap, s.rules.beta, s.symbols.length]).toEqual([5000, { on: false, n: 3 }, { on: true, n: 1.5 }, LIST.length])
  expect(parseSymbols('ko, ko brk.b\n$bad 123')).toEqual(['KO', 'BRK.B'])
})
