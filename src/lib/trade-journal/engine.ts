export type TradeType = 'BUY' | 'SELL' | 'STO' | 'BTC' | 'EXP' | 'ASG'
export interface TradeEvent {
  id: string
  date: string
  type: TradeType
  sym: string
  qty: number
  price: number
  fees?: number
  seq: number
  /** The price they set and the end date, for contracts only. */
  strike?: number
  exp?: string
  src?: string
  _used?: boolean
}
export type Prices = Record<string, { p: number; d: string }>
export type Notes = Record<string, string>
export interface ContractClose { type: TradeType; qty: number; date: string; price: number; fees: number }
export interface Contract {
  id: string; sym: string; strike: number; exp: string; qty: number; rem: number; open: string; premium: number; fees: number
  closes: ContractClose[]; collected: number; spent: number; net: number; status: string; closed: string | null
}
export interface Holding { sym: string; shares: number; avg: number; paid: number; price: number | null; gain: number | null; promised: number }
export interface SymbolResult { sym: string; fees: number; stock: number; total: number; missing: boolean }
export interface JournalResult {
  contracts: Contract[]; holdings: Holding[]; unmatched: (TradeEvent & { left: number })[]
  fees: number; openFees: number; sold: number; held: number; stock: number; total: number
  missing: string[]; months: Record<string, number>; bySym: SymbolResult[]; closed: number; won: number
}

const r2 = (n: number) => Math.round((n + Number.EPSILON) * 100) / 100
export const keyOf = (e: { sym: string; exp?: string; strike?: number }) => `${e.sym}|${e.exp}|${e.strike}`

export function derive(events: TradeEvent[], prices: Prices | Record<string, { p: number }> = {}, today?: string): JournalResult {
  const ev = [...events].sort((a, b) => a.date.localeCompare(b.date) || a.seq - b.seq)
  const lots: Record<string, { qty: number; cost: number; date: string }[]> = {}
  const contracts: Contract[] = []
  const sales: { sym: string; date: string; qty: number; profit: number }[] = []
  const unmatched: (TradeEvent & { left: number })[] = []
  for (const e of ev) {
    if (e.type === 'BUY') {
      (lots[e.sym] ??= []).push({ qty: e.qty, cost: e.price + (e.fees || 0) / e.qty, date: e.date })
    } else if (e.type === 'SELL') {
      // Oldest shares are sold first.
      let q = e.qty
      const net = e.price - (e.fees || 0) / e.qty
      for (const l of lots[e.sym] || []) {
        if (q <= 1e-9) break
        const t = Math.min(q, l.qty)
        if (t <= 0) continue
        l.qty -= t
        q -= t
        sales.push({ sym: e.sym, date: e.date, qty: t, profit: (net - l.cost) * t })
      }
      if (q > 1e-9) unmatched.push({ ...e, left: q })
    } else if (e.type === 'STO') {
      contracts.push({ id: e.id, sym: e.sym, strike: e.strike!, exp: e.exp!, qty: e.qty, rem: e.qty, open: e.date, premium: e.price, fees: e.fees || 0, closes: [] } as unknown as Contract)
    } else {
      let q = e.qty
      for (const c of contracts) {
        if (q <= 0) break
        if (!c.rem || keyOf(c) !== keyOf(e)) continue
        const t = Math.min(q, c.rem)
        c.rem -= t
        q -= t
        c.closes.push({ type: e.type, qty: t, date: e.date, price: e.type === 'BTC' ? e.price : 0, fees: (e.fees || 0) * t / e.qty })
      }
      if (q > 0) unmatched.push({ ...e, left: q })
    }
  }
  const NAME: Partial<Record<TradeType, string>> = { BTC: 'Bought back', EXP: 'Expired', ASG: 'Shares sold' }
  for (const c of contracts) {
    c.collected = r2(c.premium * 100 * c.qty - c.fees)
    c.spent = r2(c.closes.reduce((s, x) => s + x.price * 100 * x.qty + x.fees, 0))
    c.net = r2(c.collected - c.spent)
    const kinds = new Set(c.closes.map(x => x.type))
    c.status = c.rem ? (today && c.exp < today ? 'Needs an update' : 'Open') : kinds.size === 1 ? NAME[[...kinds][0]]! : 'Closed'
    c.closed = c.rem ? null : c.closes[c.closes.length - 1].date
  }
  const holdings: Holding[] = Object.entries(lots).map(([sym, ls]) => {
    const shares = ls.reduce((s, l) => s + l.qty, 0), paid = ls.reduce((s, l) => s + l.qty * l.cost, 0), price = prices[sym]?.p ?? null
    const open = contracts.filter(c => c.sym === sym && c.rem).sort((a, b) => a.strike - b.strike)
    let left = shares, value = 0
    if (price !== null) {
      // While a contract is open, gains stop at the price they set.
      for (const c of open) {
        const t = Math.min(left, c.rem * 100)
        value += t * Math.min(price, c.strike)
        left -= t
      }
      value += left * price
    }
    return { sym, shares, avg: shares ? paid / shares : 0, paid: r2(paid), price, gain: price === null ? null : r2(value - paid), promised: open.reduce((s, c) => s + c.rem * 100, 0) }
  }).filter(h => h.shares > 1e-9).sort((a, b) => a.sym.localeCompare(b.sym))
  for (const c of contracts) {
    if (c.rem && !holdings.some(h => h.sym === c.sym)) {
      holdings.push({ sym: c.sym, shares: 0, avg: 0, paid: 0, price: null, gain: 0, promised: contracts.filter(x => x.sym === c.sym).reduce((s, x) => s + x.rem * 100, 0) })
    }
  }
  const closed = contracts.filter(c => !c.rem), fees = r2(contracts.reduce((s, c) => s + c.net, 0)), openFees = r2(contracts.filter(c => c.rem).reduce((s, c) => s + c.net, 0))
  const sold = r2(sales.reduce((s, x) => s + x.profit, 0)), missing = holdings.filter(h => h.shares && h.gain === null).map(h => h.sym)
  const held = r2(holdings.reduce((s, h) => s + (h.gain || 0), 0)), stock = r2(sold + held)
  const months: Record<string, number> = {}
  const m = (d: string, v: number) => { const k = d.slice(0, 7); months[k] = r2((months[k] || 0) + v) }
  for (const c of contracts) {
    m(c.open, c.collected)
    for (const x of c.closes) if (x.price || x.fees) m(x.date, -(x.price * 100 * x.qty + x.fees))
  }
  const by: Record<string, { fees: number; stock: number }> = {}
  for (const c of contracts) (by[c.sym] ??= { fees: 0, stock: 0 }).fees += c.net
  for (const s of sales) (by[s.sym] ??= { fees: 0, stock: 0 }).stock += s.profit
  for (const h of holdings) (by[h.sym] ??= { fees: 0, stock: 0 }).stock += h.gain || 0
  const bySym = Object.entries(by).map(([sym, v]) => ({ sym, fees: r2(v.fees), stock: r2(v.stock), total: r2(v.fees + v.stock), missing: missing.includes(sym) })).sort((a, b) => b.total - a.total)
  return { contracts, holdings, unmatched, fees, openFees, sold, held, stock, total: r2(fees + stock), missing, months, bySym, closed: closed.length, won: closed.filter(c => c.net > 0).length }
}

export function review(d: JournalResult): { working: string[]; fix: string[] } {
  const w: string[] = [], x: string[] = []
  const f = (n: number) => (n < 0 ? '\u2212$' : '$') + Math.abs(n).toLocaleString('en-US', { maximumFractionDigits: 0 })
  if (d.closed) (d.won / d.closed >= 0.5 ? w : x).push(`${d.won} of ${d.closed} closed contracts kept a profit on the fee.`)
  for (const s of d.bySym.filter(s => !s.missing)) {
    if (s.total > 0 && w.length < 4) w.push(`${s.sym} is up ${f(s.total)} with fees and the stock combined.`)
    if (s.total < 0) x.push(`${s.sym} is down ${f(s.total * -1)}. ${s.fees > 0 ? `The ${f(s.fees)} in fees didn\u2019t cover the drop in the stock.` : ''} Do you still want to own it?`.replace(/\s+/g, ' '))
  }
  for (const h of d.holdings) if (h.promised > h.shares) x.push(`${h.sym}: your open contracts need ${h.promised} shares, but you only show ${Math.round(h.shares)}. If that\u2019s right, the contract isn\u2019t fully covered and the risk is much higher.`)
  const paid = d.holdings.reduce((s, h) => s + h.paid, 0)
  for (const h of d.holdings) if (d.holdings.length > 1 && h.paid / paid > 0.5) x.push(`${h.sym} is ${Math.round(h.paid / paid * 100)}% of the money you have in stocks.`)
  for (const c of d.contracts) if (c.status === 'Needs an update') x.push(`Your ${c.sym} ${f(c.strike)} contract ended on ${c.exp}. Record what happened.`)
  return { working: w, fix: x }
}

function csvRows(input: string): string[][] {
  const rows: string[][] = []
  let row: string[] = [], v = '', q = false
  const t = input.replace(/^\uFEFF/, '')
  for (let i = 0; i < t.length; i++) {
    const c = t[i]
    if (q) {
      if (c === '"') { if (t[i + 1] === '"') { v += '"'; i++ } else q = false } else v += c
    } else if (c === '"') q = true
    else if (c === ',') { row.push(v); v = '' }
    else if (c === '\n') { row.push(v); rows.push(row); row = []; v = '' }
    else if (c !== '\r') v += c
  }
  if (v || row.length) { row.push(v); rows.push(row) }
  return rows
}
const money = (s: unknown) => { const t = String(s || '').replace(/[$,\s]/g, ''); return t === '' ? 0 : Math.abs(parseFloat(t.replace(/[()]/g, ''))) || 0 }
const iso = (s: string) => { const m = /(\d{1,2})\/(\d{1,2})\/(\d{4})/.exec(s || ''); return m ? `${m[3]}-${m[1].padStart(2, '0')}-${m[2].padStart(2, '0')}` : null }

export function parseSchwab(text: string, existing: TradeEvent[] = []): { events: TradeEvent[]; dup: number; skipped: Record<string, number> } {
  const rows = csvRows(text), hi = rows.findIndex(r => r.map(c => c.trim().toLowerCase()).includes('action') && r.some(c => c.trim().toLowerCase() === 'symbol'))
  if (hi < 0) throw new Error('This doesn\u2019t look like a Schwab transactions file. In Schwab, go to Accounts, then History, and export it as a CSV.')
  const H = rows[hi].map(c => c.trim().toLowerCase()), col = (n: string) => H.findIndex(h => h.startsWith(n))
  const C = { date: col('date'), action: col('action'), sym: col('symbol'), qty: col('quantity'), price: col('price'), fees: col('fees'), amt: col('amount') }
  const ACT: Record<string, TradeType> = { 'buy': 'BUY', 'sell': 'SELL', 'reinvest shares': 'BUY', 'sell to open': 'STO', 'buy to close': 'BTC', 'expired': 'EXP', 'assigned': 'ASG' }
  const out: TradeEvent[] = [], seen: Record<string, number> = {}, skipped: Record<string, number> = {}
  let seq = 0, dup = 0
  for (const e of existing) seq = Math.max(seq, e.seq || 0)
  const ids = new Set(existing.map(e => e.id))
  for (const r of rows.slice(hi + 1).reverse()) {
    const g = (k: keyof typeof C) => (r[C[k]] || '').trim(), action = g('action'), date = iso(g('date'))
    if (!date || !action) continue
    const type = ACT[action.toLowerCase()], opt = /^([A-Z./]+)\s+(\d{2}\/\d{2}\/\d{4})\s+([\d.]+)\s+([CP])$/.exec(g('sym')), isOpt = ['STO', 'BTC', 'EXP', 'ASG'].includes(type)
    const qty = money(g('qty'))
    if (!type || !qty || (isOpt && (!opt || opt[4] === 'P')) || (!isOpt && (opt || !g('sym')))) { skipped[action] = (skipped[action] || 0) + 1; continue }
    const raw = [date, type, g('sym'), qty, g('price'), g('amt')].join('|')
    seen[raw] = (seen[raw] || 0) + 1
    const id = 's:' + raw + '#' + seen[raw]
    const e: TradeEvent = { id, date, type, sym: isOpt ? opt![1] : g('sym'), qty, price: money(g('price')), fees: money(g('fees')), seq: ++seq, src: 'schwab' }
    if (isOpt) { e.strike = +opt![3]; e.exp = iso(opt![2])! }
    const twin = existing.find(x => x.src !== 'schwab' && !x._used && x.date === e.date && x.type === e.type && x.sym === e.sym && x.qty === e.qty && Math.abs(x.price - e.price) < 0.005 && x.strike === e.strike && x.exp === e.exp)
    if (ids.has(id) || twin) { dup++; if (twin) twin._used = true; continue }
    out.push(e)
  }
  existing.forEach(x => delete x._used)
  return { events: out, dup, skipped }
}

export function toCSV(d: JournalResult, notes: Notes = {}): string {
  // Text that a spreadsheet could run as a formula is quoted first.
  const q = (v: unknown) => `"${String(v ?? '').replace(/^([=+\-@])(?=.*[A-Za-z(])/, "'$1").replace(/"/g, '""')}"`
  const rows: unknown[][] = [
    ['Stock', 'Opened', 'Price you set', 'End date', 'Contracts', 'Fee per share', 'Collected', 'Spent to close', 'Fee result', 'Status', 'Closed', 'Notes'],
    ...d.contracts.map(c => [c.sym, c.open, c.strike, c.exp, c.qty, c.premium, c.collected, c.spent, c.net, c.status, c.closed || '', notes[c.id] || '']), [],
    ['Stock', 'Fee result', 'Stock result', 'Total', 'Note'], ...d.bySym.map(s => [s.sym, s.fees, s.missing ? '' : s.stock, s.missing ? '' : s.total, s.missing ? 'Missing current price' : '']),
    ['All', d.fees, d.missing.length ? '' : d.stock, d.missing.length ? '' : d.total, d.missing.length ? 'Missing current price for ' + d.missing.join(', ') : ''],
  ]
  return rows.map(r => r.map(q).join(',')).join('\r\n')
}
