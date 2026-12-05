import { accountValue, balanceSheet } from './family-office'
import type { BankingAccount, BankingRecord } from './banking'

export type EstateMember = { id: string; full_name: string; email?: string | null; family_position: string; office_role?: string | null; status?: string | null; updated_at?: string | null }
export type EstatePerson = EstateMember & { self: boolean; amounts: { cash: number; investments: number; assets: number; debt: number; net: number } | null }

export function estateAmounts(accounts: BankingAccount[], records: BankingRecord[]) {
  const totals = balanceSheet(accounts, records)
  const investments = accounts.filter(a => /investment|brokerage|retirement|ira|401|crypto/i.test(`${a.account_type} ${a.asset_class} ${a.account_name}`)).reduce((sum, a) => sum + Math.max(0, accountValue(a)), 0)
  const cash = accounts.filter(a => /bank|cash|checking|savings/i.test(`${a.account_type} ${a.asset_class}`)).reduce((sum, a) => sum + Math.max(0, accountValue(a)), 0)
  return { cash, investments, assets: totals.assets, debt: totals.liabilities, net: totals.equity }
}

export function estatePeople(members: EstateMember[], self: { id: string; name: string; email?: string; position: string }, totals: ReturnType<typeof estateAmounts>, demo: boolean): EstatePerson[] {
  const relatives = members.filter(m => !m.office_role)
  if (demo) {
    const weights = relatives.map((_, i) => i === 0 ? 72 : i === 1 ? 13 : 15 / Math.max(1, relatives.length - 2))
    const sum = weights.reduce((a, b) => a + b, 0)
    return relatives.map((m, i) => ({ ...m, self: i === 0, amounts: Object.fromEntries(Object.entries(totals).map(([key, value]) => [key, value * weights[i] / sum])) as EstatePerson['amounts'] }))
  }
  const matched = self.email ? relatives.find(m => m.email?.trim().toLowerCase() === self.email?.trim().toLowerCase()) : undefined
  const own: EstatePerson = { id: matched?.id || self.id, full_name: self.name, family_position: self.position, self: true, amounts: totals }
  return [own, ...relatives.filter(m => m.id !== matched?.id).map(m => ({ ...m, self: false, amounts: null }))]
}