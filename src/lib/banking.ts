export const BOOKS = ['Business', 'Personal', 'Trust'] as const
export type Books = typeof BOOKS[number]
export const SECTIONS = ['Bank & cards', 'Retirement', 'Investments', 'Property & heirs', 'Insurance', 'Debts'] as const
export const ASSET_CLASSES = ['Cash & bank', 'Stocks & funds', 'Retirement', 'Business', 'Insurance (cash value)', 'Crypto', 'Real estate', 'Other investments'] as const
export const CATEGORIES: Record<Books, string[]> = {
  Business: ['Income', 'Education & Training', 'Software', 'Advertising', 'Contractors', 'Office', 'Travel', 'Fees', 'Owner Draw / Transfer', 'Refund', 'Uncategorized'],
  Personal: ['Income', 'Housing', 'Groceries', 'Dining', 'Transportation', 'Utilities', 'Healthcare', 'Insurance', 'Subscriptions', 'Fees', 'Withdrawal', 'Kids & Family', 'Charity', 'Shopping', 'Education & Training', 'Transfer', 'Uncategorized'],
  Trust: ['Income', 'Distribution to Beneficiary', 'Contribution to Trust', 'Taxes Paid by Trust', 'Fees', 'Transfer', 'Uncategorized'],
}
export type BankingAccount = { id: string; account_name: string; account_type: string; provider: string; balance: number; books: Books; asset_class?: string; owner_entity?: string; last_sync?: string; bank_balance_date?: string; opening_balance?: number; opening_balance_date?: string; updated_at?: string; metadata?: Record<string, any>; [key: string]: any }
export type BankingTransaction = { id: string; table: 'account_transactions' | 'bank_statement_transactions'; account_id: string | null; date: string; description: string; amount: number; category: string; books: Books; reviewed: boolean; manual_category: boolean; transfer: boolean; updated_at: string; raw: Record<string, any> }
export type BankingRecord = { id: string; user_id: string; kind: string; data: Record<string, any>; version: number; updated_at: string }
export const cents = (n: number) => Math.round(n * 100)
export function accountSection(a: Pick<BankingAccount, 'account_name' | 'account_type' | 'asset_class'>) {
  if (a.asset_class === 'Retirement') return 'Retirement'
  if (a.asset_class && ['Stocks & funds', 'Crypto', 'Other investments'].includes(a.asset_class)) return 'Investments'
  if (a.asset_class) return 'Bank & cards'
  if (!/checking|savings|credit.?card|debit.?card/i.test(a.account_name) && /\bIRA\b|roth|401\(?k\)?|403\(?b\)?|\bSEP\b|\bHSA\b|pension|\bTSP\b|charles schwab/i.test(a.account_name)) return 'Retirement'
  return ['brokerage', 'crypto'].includes(a.account_type) ? 'Investments' : 'Bank & cards'
}
export function linkedLoan(a: BankingAccount) { return !/card/i.test(a.account_name) && /mortgage|loan|HELOC|line of credit/i.test(a.account_name) && !['manual', 'file'].includes(a.provider) }
export function normalizedSign(description: string, amount: number) {
  return /zelle\s+(?:payment\s+)?(?:from|received)|(?:received|incoming).*zelle/i.test(description) ? Math.abs(amount) : amount
}
export function amountMatches(amount: number, query: string) {
  const q = query.replace(/[$,\s]/g, '')
  return !!q && (String(amount).includes(q) || Math.abs(amount).toFixed(2).includes(q))
}
export function similarDescription(a: string, b: string) {
  const clean = (s: string) => s.toLowerCase().replace(/[^a-z0-9 ]/g, ' ').replace(/\s+/g, ' ').trim()
  const x = clean(a), y = clean(b)
  if (!x || !y) return false
  if (x === y || (Math.min(x.length, y.length) >= 8 && (x.includes(y) || y.includes(x)))) return true
  const aw = new Set(x.split(' ')), bw = new Set(y.split(' '))
  return [...aw].filter(w => bw.has(w)).length / Math.max(aw.size, bw.size) >= .8
}
export function duplicateTransaction(a: {date: string; amount: number; description: string; account_id?: string | null}, b: {date: string; amount: number; description: string; account_id?: string | null}) {
  return a.date === b.date && cents(a.amount) === cents(b.amount) && (!a.account_id || !b.account_id || a.account_id === b.account_id) && similarDescription(a.description, b.description)
}
export function historyMissing(dates: string[], year: number) {
  const sorted = [...new Set(dates.filter(d => d.startsWith(`${year}-`)))].sort()
  if (!sorted.length) return true
  return sorted[0] > `${year}-01-01` || sorted.some((d, i) => i > 0 && Date.parse(d) - Date.parse(sorted[i - 1]) > 30 * 86400000)
}
export function importWindows(start: number, end: number) {
  const windows: { start: number; end: number }[] = []
  while (end > start) { const next = Math.max(start, end - 45 * 86400); windows.push({ start: next, end }); end = next }
  return windows
}
export function payoffMonths(balance: number, annualRate: number, payment: number) {
  if (balance <= 0) return 0
  if (payment <= 0) return null
  const r = annualRate / 1200
  if (r === 0) return Math.ceil(balance / payment)
  if (payment <= balance * r) return null
  return Math.ceil(-Math.log(1 - balance * r / payment) / Math.log(1 + r))
}
export function heirSharesValid(heirs: { name: string; share: number }[]) { return heirs.length > 0 && heirs.every(h => !!h.name.trim() && h.share > 0 && h.share <= 100) && Math.abs(heirs.reduce((s,h) => s + h.share, 0) - 100) < .001 }
export function reconcile(opening: number | null, amounts: number[], bank: number | null) {
  const moneyIn = amounts.filter(n => n >= 0).reduce((s,n) => s + cents(n), 0) / 100
  const moneyOut = -amounts.filter(n => n < 0).reduce((s,n) => s + cents(n), 0) / 100
  const closing = opening === null ? null : (cents(opening) + cents(moneyIn) - cents(moneyOut)) / 100
  const difference = closing === null || bank === null ? null : (cents(closing) - cents(bank)) / 100
  return { opening, moneyIn, moneyOut, closing, bank, difference, status: difference === null ? 'Not verified' : difference === 0 ? 'Reconciled' : 'Needs attention' }
}
export function netWorth(accounts: BankingAccount[], records: BankingRecord[]) {
  return accounts.reduce((s,a) => s + Number(a.manual_balance_override ? a.manual_balance_amount : a.balance || 0), 0)
    + records.filter(r => r.kind === 'property').reduce((s,r) => s + Number(r.data.value || 0), 0)
    + records.filter(r => r.kind === 'insurance').reduce((s,r) => s + Number(r.data.cashValue || 0), 0)
    - records.filter(r => r.kind === 'debt' && !r.data.linkedAccountId).reduce((s,r) => s + Math.abs(Number(r.data.balance || 0)), 0)
}
export function mergeFields(base: Record<string, any>, current: Record<string, any>, changes: Record<string, any>) {
  const result = { ...current }; const conflicts: string[] = []
  for (const [key, value] of Object.entries(changes)) {
    if (JSON.stringify(base[key]) !== JSON.stringify(current[key]) && JSON.stringify(value) !== JSON.stringify(current[key])) conflicts.push(key)
    else result[key] = value
  }
  return { result, conflicts }
}
export const IRS_2026 = { IRA: 7500, '401(k)': 24500, HSA: 4400, 'HSA family': 8750 } as const
export function transferPairs(transactions: BankingTransaction[]) {
  const pairs: string[][] = []; const used = new Set<string>()
  for (const t of transactions) {
    if (used.has(t.id) || !t.account_id || !/transfer|payout|payment to|payment from/i.test(t.description)) continue
    const other = transactions.find(o => o.id !== t.id && !used.has(o.id) && o.account_id && o.account_id !== t.account_id && cents(o.amount) === -cents(t.amount) && Math.abs(Date.parse(o.date)-Date.parse(t.date)) <= 3*86400000 && /transfer|payout|payment to|payment from/i.test(o.description))
    if (other) { pairs.push([t.id,other.id]);used.add(t.id);used.add(other.id) }
  }
  return pairs
}
export function rulePattern(description: string) {
  const person = description.match(/zelle\s+(?:payment\s+)?(from|to)\s+(.+?)(?:\s+(?:on|ref|confirmation|conf)\b|$)/i)
  return person ? `zelle ${person[1].toLowerCase()} ${person[2].trim().toLowerCase()}` : description.toLowerCase().trim()
}
export function signedTransaction(amount:number,type:string,description:string,manual=false) {
  const signed=type==='debit'?-Math.abs(amount):type==='credit'?Math.abs(amount):amount
  return manual?signed:normalizedSign(description,signed)
}
export function profitLoss(transactions: BankingTransaction[]) {
  const lines: Record<string, number> = {}
  for (const t of transactions) {
    if (t.transfer || /transfer|owner draw|contribution to trust|distribution to beneficiary/i.test(t.category)) continue
    lines[t.category] = (lines[t.category] || 0) + t.amount
  }
  return lines
}
