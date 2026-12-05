import { expect, test } from 'bun:test'
import { estateAmounts, estatePeople } from '../src/lib/family-estate'
import type { BankingAccount } from '../src/lib/banking'

const members = [
  { id: 'parent', full_name: 'Alex', family_position: 'Family head', email: 'alex@example.com', office_role: null },
  { id: 'child', full_name: 'Sam', family_position: 'Child', office_role: null },
  { id: 'advisor', full_name: 'Taylor', family_position: 'Office team', office_role: 'Accountant' },
]
const self = { id: 'owner', name: 'Alex', email: 'alex@example.com', position: 'Trustee' }
const totals = { cash: 300, investments: 600, assets: 1000, debt: 100, net: 900 }

test('estate people connect to the family list but never include advisors', () => {
  expect(estatePeople(members, self, totals, false).map(p => p.id)).toEqual(['parent', 'child'])
})
test('inviting a relative never reveals that person’s financial totals', () => {
  const people = estatePeople(members, self, totals, false)
  expect(people.find(p => p.id === 'child')?.amounts).toBeNull()
  expect(people.find(p => p.self)?.amounts?.net).toBe(900)
})
test('demo person values add up to the same displayed estate totals', () => {
  const people = estatePeople(members, self, totals, true)
  expect(people.reduce((sum, p) => sum + (p.amounts?.net || 0), 0)).toBeCloseTo(900)
  expect(people.reduce((sum, p) => sum + (p.amounts?.debt || 0), 0)).toBeCloseTo(100)
  expect(estatePeople([], self, totals, true)).toEqual([])
})
test('estate investment totals use manual balance overrides just like the dashboard', () => {
  const accounts = [{ id: 'investment', account_type: 'brokerage', balance: 500, manual_balance_override: true, manual_balance_amount: 750 }] as BankingAccount[]
  expect(estateAmounts(accounts, []).investments).toBe(750)
  expect(estateAmounts(accounts, []).net).toBe(750)
})