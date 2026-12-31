import { describe, expect, test } from 'bun:test'
import { derive, parseSchwab, review, toCSV, type TradeEvent, type TradeType } from '../src/lib/trade-journal/engine'
import { backupText, contractEventIds, fromRow, loadAllRows, parseBackup, toRow, type JournalRow } from '../src/lib/trade-journal/storage'

let s = 0
const e = (date: string, type: TradeType, sym: string, qty: number, price = 0, x: Partial<TradeEvent> = {}): TradeEvent => ({ id: 'e' + ++s, seq: s, date, type, sym, qty, price, fees: 0, ...x })
const k = { strike: 55, exp: '2026-02-20' }
const csv = `"Date","Action","Symbol","Description","Quantity","Price","Fees & Comm","Amount"
"02/20/2026","Sell","KO","COCA COLA CO","100","$75.00","","$7,500.00"
"02/23/2026 as of 02/20/2026","Assigned","KO 02/20/2026 75.00 C","CALL COCA COLA","1","","",""
"02/01/2026","Cash Dividend","KO","COCA COLA CO","","","","$51.00"
"01/20/2026","Buy to Open","KO 02/20/2026 60.00 P","PUT","1","$0.20","$0.66","-$20.66"
"01/12/2026","Sell to Open","KO 02/20/2026 75.00 C","CALL COCA COLA","1","$1.10","$0.66","$109.34"
"01/12/2026","Buy","KO","COCA COLA CO, INC","100","$70.00","","-$7,000.00"
`

describe('journal results', () => {
  test('shares sold at the price they set count the fee and the gain', () => {
    const d = derive([e('2026-01-05', 'BUY', 'A', 100, 50), e('2026-01-06', 'STO', 'A', 1, 1, k), e('2026-02-20', 'ASG', 'A', 1, 0, k), e('2026-02-20', 'SELL', 'A', 100, 55)], {})
    expect([d.fees, d.stock, d.total]).toEqual([100, 500, 600])
  })
  test('a stock loss is always part of the total', () => {
    const d = derive([e('2026-01-05', 'BUY', 'A', 100, 50), e('2026-01-06', 'STO', 'A', 1, 1, k), e('2026-02-20', 'EXP', 'A', 1, 0, k)], { A: { p: 40 } })
    expect([d.fees, d.stock, d.total, d.won]).toEqual([100, -1000, -900, 1])
    expect(review(d).fix[0]).toContain('900')
  })
  test('gains stop at the price they set while a contract is open', () => {
    const d = derive([e('2026-01-05', 'BUY', 'A', 200, 50), e('2026-01-06', 'STO', 'A', 1, 1, k)], { A: { p: 70 } })
    expect([d.stock, d.openFees]).toEqual([2500, 100])
  })
  test('a missing price is reported, and a partial buyback counts its costs', () => {
    const d = derive([e('2026-01-05', 'BUY', 'A', 100, 50), e('2026-01-06', 'STO', 'A', 2, 1, { ...k, fees: 1.3 }), e('2026-01-10', 'BTC', 'A', 1, 0.4, { ...k, fees: 0.65 })], {})
    expect([d.fees, d.missing[0], d.contracts[0].rem]).toEqual([158.05, 'A', 1])
    expect(toCSV(d)).toContain('Missing current price for A')
  })
  test('the oldest shares are sold first', () => {
    const d = derive([e('2026-01-05', 'BUY', 'A', 100, 50), e('2026-01-06', 'BUY', 'A', 100, 60), e('2026-01-07', 'SELL', 'A', 150, 70)], { A: { p: 60 } })
    expect([d.sold, d.holdings[0].shares, d.holdings[0].avg]).toEqual([2500, 50, 60])
  })
  test('uncovered and ended contracts are pointed out', () => {
    const d = derive([e('2026-01-06', 'STO', 'Z', 1, 1, k)], {}, '2026-03-01')
    expect(review(d).fix.some(x => x.includes('fully covered'))).toBe(true)
    expect(d.contracts[0].status).toBe('Needs an update')
    expect(derive([e('2026-01-06', 'SELL', 'Q', 10, 5)], {}).unmatched[0].left).toBe(10)
  })
})

describe('Schwab import', () => {
  test('reads trades, skips the rest, and never adds the same trade twice', () => {
    const r = parseSchwab(csv, [])
    expect(r.events.length).toBe(4)
    expect(r.skipped).toEqual({ 'Buy to Open': 1, 'Cash Dividend': 1 })
    const d = derive(r.events, {})
    expect([d.fees, d.stock, d.unmatched.length]).toEqual([109.34, 500, 0])
    expect(parseSchwab(csv, r.events).events.length).toBe(0)
    expect(() => parseSchwab('a,b\n1,2')).toThrow()
  })
  test('trades still match after being saved and loaded, even ones typed in by hand', () => {
    const saved = parseSchwab(csv, []).events.map(x => fromRow(toRow(x)))
    expect(saved).toEqual(parseSchwab(csv, []).events)
    expect(parseSchwab(csv, saved)).toMatchObject({ events: [], dup: 4 })
    const typed = saved.map((x, i) => { const y = { ...x, id: `m:${i}` }; delete y.src; return fromRow(toRow(y)) })
    expect(parseSchwab(csv, typed)).toMatchObject({ events: [], dup: 4 })
  })
})

describe('saved journal', () => {
  test('loads every trade past 1000, and a failed page is an error', async () => {
    const all = Array.from({ length: 2345 }, (_, i) => i)
    expect(await loadAllRows(async (from, to) => ({ data: all.slice(from, to + 1), error: null }))).toEqual(all)
    // A server that returns fewer rows than asked for still gives every row.
    expect((await loadAllRows(async from => ({ data: all.slice(from, from + 500), error: null }))).length).toBe(2345)
    await expect(loadAllRows(async from => from ? { data: null, error: new Error('offline') } : { data: [1] as number[], error: null })).rejects.toThrow('offline')
  })
  test('a backup comes back the same, and a broken one is refused', () => {
    const events = parseSchwab(csv, []).events, notes = { [events[1].id]: 'Set a higher price' }, prices = { KO: { p: 71, d: '2026-02-21' } }
    expect(parseBackup(backupText({ events, prices, notes }))).toEqual({ events, prices, notes })
    expect(() => parseBackup('{"app":"other"}')).toThrow('journal backup')
    expect(() => parseBackup(backupText({ events: [{ ...events[0], date: '2026-02-31' }], prices, notes }))).toThrow('nothing was changed')
    expect(() => parseBackup(backupText({ events: [events[0], events[0]], prices, notes }))).toThrow('nothing was changed')
  })
  test('deleting a contract removes how it closed but keeps the stock', () => {
    const events = [e('2026-01-05', 'BUY', 'A', 100, 50), e('2026-01-06', 'STO', 'A', 1, 1, k), e('2026-01-07', 'STO', 'A', 1, 2, k), e('2026-02-20', 'EXP', 'A', 1, 0, k)]
    const d = derive(events)
    expect(contractEventIds(events, d.contracts[0])).toEqual([events[1].id, events[3].id])
    expect(contractEventIds(events, d.contracts[1])).toEqual([events[2].id])
  })
})
