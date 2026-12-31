import type { Notes, Prices, TradeEvent, TradeType } from './engine'

export interface JournalData { events: TradeEvent[]; prices: Prices; notes: Notes }
export interface JournalRow {
  id: string; date: string; type: TradeType; symbol: string; quantity: number; price: number; fees: number
  strike: number | null; expiration: string | null; source: string | null; seq: number
}

export const JOURNAL_COLUMNS = 'id, date, type, symbol, quantity, price, fees, strike, expiration, source, seq'

export function toRow(e: TradeEvent): JournalRow {
  return { id: e.id, date: e.date, type: e.type, symbol: e.sym, quantity: e.qty, price: e.price, fees: e.fees || 0, strike: e.strike ?? null, expiration: e.exp ?? null, source: e.src ?? null, seq: e.seq }
}

export function fromRow(r: JournalRow): TradeEvent {
  const e: TradeEvent = { id: r.id, date: r.date, type: r.type, sym: r.symbol, qty: Number(r.quantity), price: Number(r.price), fees: Number(r.fees), seq: Number(r.seq) }
  // Left off rather than empty, so duplicate checks compare the same way as fresh trades.
  if (r.strike !== null) e.strike = Number(r.strike)
  if (r.expiration !== null) e.exp = r.expiration
  if (r.source !== null) e.src = r.source
  return e
}

/** Reads every page, because the database returns at most 1000 rows at a time. */
export async function loadAllRows<T>(page: (from: number, to: number) => PromiseLike<{ data: T[] | null; error: unknown }>, size = 1000): Promise<T[]> {
  const all: T[] = []
  for (;;) {
    const { data, error } = await page(all.length, all.length + size - 1)
    if (error) throw error
    if (!data?.length) return all
    all.push(...data)
  }
}

const TYPES: TradeType[] = ['BUY', 'SELL', 'STO', 'BTC', 'EXP', 'ASG']
const isDay = (v: unknown): v is string => typeof v === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(v) && !isNaN(Date.parse(`${v}T00:00:00Z`)) && new Date(`${v}T00:00:00Z`).toISOString().startsWith(v)
const isAmount = (v: unknown): v is number => typeof v === 'number' && isFinite(v) && v >= 0
const isRecord = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v)

function readEvent(e: unknown): TradeEvent | null {
  if (!isRecord(e)) return null
  const contract = ['STO', 'BTC', 'EXP', 'ASG'].includes(e.type as string)
  const fees = e.fees ?? 0
  if (typeof e.id !== 'string' || !e.id || e.id.length > 300 || !isDay(e.date) || !TYPES.includes(e.type as TradeType)) return null
  if (typeof e.sym !== 'string' || !e.sym || e.sym.length > 40 || !isAmount(e.qty) || !e.qty || !isAmount(e.price ?? 0) || !isAmount(fees)) return null
  if (contract && (!isAmount(e.strike) || !isDay(e.exp))) return null
  return {
    id: e.id, date: e.date, type: e.type as TradeType, sym: e.sym, qty: e.qty, price: (e.price ?? 0) as number, fees,
    seq: Number.isInteger(e.seq) ? e.seq as number : 0,
    ...(contract ? { strike: e.strike as number, exp: e.exp as string } : {}),
    ...(typeof e.src === 'string' ? { src: e.src.slice(0, 40) } : {}),
  }
}

/** Reads a backup from this page or from the browser extension, and refuses it if any trade is broken. */
export function parseBackup(text: string): JournalData {
  let backup: any
  try { backup = JSON.parse(text) } catch { /* reported below */ }
  if (!backup || backup.app !== 'hsb-journal' || !Array.isArray(backup.data?.events)) throw new Error('That isn\u2019t a journal backup file.')
  const events: (TradeEvent | null)[] = backup.data.events.map(readEvent)
  if (events.includes(null) || new Set(events.map(e => e!.id)).size !== events.length) throw new Error('Some trades in that backup can\u2019t be read, so nothing was changed.')
  const prices: Prices = {}, notes: Notes = {}
  if (isRecord(backup.data.prices)) for (const [sym, v] of Object.entries(backup.data.prices)) if (isRecord(v) && isAmount(v.p)) prices[sym] = { p: v.p, d: isDay(v.d) ? v.d : new Date().toISOString().slice(0, 10) }
  if (isRecord(backup.data.notes)) for (const [id, v] of Object.entries(backup.data.notes)) if (typeof v === 'string' && v) notes[id] = v
  return { events: events as TradeEvent[], prices, notes }
}

export function backupText({ events, prices, notes }: JournalData): string {
  return JSON.stringify({ app: 'hsb-journal', v: 1, data: { events, prices, notes } })
}

/** The contract and the trades that closed it. */
export function contractEventIds(events: TradeEvent[], c: { id: string; sym: string; exp: string; strike: number; qty: number; rem: number }): string[] {
  let q = c.qty - c.rem
  return events.filter(e => {
    if (e.id === c.id) return true
    if (q > 0 && ['EXP', 'BTC', 'ASG'].includes(e.type) && e.sym === c.sym && e.exp === c.exp && e.strike === c.strike && e.qty <= q) { q -= e.qty; return true }
    return false
  }).map(e => e.id)
}
