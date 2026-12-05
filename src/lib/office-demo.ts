import type { BankingAccount, BankingRecord, BankingTransaction } from './banking'
import { DEMO_DFO_ACCOUNTS } from './dfo-demo'

// One disposable dataset for every office view. Never writes to a member's account.
export function officeDemo(now = new Date()) {
  const stamp = now.toISOString()
  const accounts: BankingAccount[] = DEMO_DFO_ACCOUNTS.map(a => ({ ...a, books: a.id === 'demo-a3' ? 'Personal' : a.id === 'demo-a4' ? 'Business' : 'Trust', owner_entity: a.id === 'demo-a4' ? 'Turner Business Trust' : a.owner_entity || '', updated_at: stamp, last_sync: stamp, bank_balance_date: stamp.slice(0, 10) }))
  accounts.push({id:'demo-retirement-account',account_name:'Family Roth IRA',account_type:'retirement',asset_class:'Retirement',provider:'Fidelity',balance:325000,books:'Personal',owner_entity:'Personal',last_sync:stamp,updated_at:stamp},{id:'demo-company-account',account_name:'Operating Company Checking',account_type:'bank',asset_class:'Cash & bank',provider:'Chase',balance:75000,books:'Business',owner_entity:'Turner Operating Company',last_sync:stamp,updated_at:stamp})
  const record = (id: string, kind: string, data: BankingRecord['data']): BankingRecord => ({ id, kind, data, user_id: 'demo', version: 1, updated_at: stamp })
  const transactions: BankingTransaction[] = []
  const records: BankingRecord[] = [
    record('demo-settings', 'office-document-settings', { businessTrustHolding: true, values: { 'Business Trust EIN Number': '12-3456789', 'Family Trust EIN Number': '98-7654321' } }),
    record('demo-statement', 'statement', {accountId:'demo-a1',month:stamp.slice(0,7),opening:48250,closing:48250,endDate:stamp.slice(0,10),books:'Trust'}),
    record('demo-reconciled', 'reconciliation', { accountId: 'demo-a1', month: stamp.slice(0,7), books: 'Trust' }),
    record('demo-retirement', 'office-activity', { text: 'Retirement account values reviewed', date: stamp }),
    record('demo-property', 'property', { name: 'Family home', value: 850000, owner_entity: 'Turner Family Trust', books: 'Trust' }),
    record('demo-debt', 'debt', { name: 'Home mortgage', balance: 240000, payment: 1850, rate: 5.25, books: 'Personal' }),
    record('demo-policy', 'insurance', { name: 'Family life policy', cashValue: 82000, coverage: 1000000, books: 'Trust', owner_entity: 'Turner Family Trust' }),
    record('demo-details', 'office-family-details', { name: 'Mark Turner', position: 'Trustee', notes: 'Quarterly family meetings and annual education.' }),
    record('demo-budget-all', 'office-budget', { books: 'All', income: 22700, percentages: { Software: 35, Housing: 10, Groceries: 3, Charity: 2 } }),
    record('demo-gift', 'office-gift', { who: 'Community Education Fund', amount: 300, date: stamp.slice(0,10), books: 'Personal', kind: 'cash', notes: 'Youth learning supplies', receipt: '' }),
    record('demo-budget', 'office-budget', { books: 'Personal', income: 7000, percentages: { Housing: 30, Groceries: 10, Transportation: 8, Charity: 5 } }),
    record('demo-goal', 'office-giving-goal', { year: now.getUTCFullYear(), goal: 6000 }),
    record('demo-rule', 'rule', { pattern: 'zelle from edward', category: 'Income', books: 'Business' }),
    record('demo-tax', 'office-tax-checklist', { completed: ['Separate your business account', 'Track real business expenses'] }),
    record('demo-weekly', 'office-weekly-check', { day: 'Friday', lastDone: '' }),
    record('demo-activity', 'office-activity', { text: 'Bank sync: 4 accounts updated', date: stamp }),
  ]
  for (const slot of ['Family Trust Document', 'Business Trust Document', 'Family Constitution', 'Operating company Articles', 'Operating company Operating agreement', 'Operating company EIN letter', 'Pour Over Will', 'Legacy Video']) records.push(record(`demo-doc-${slot}`, 'office-document', { slot, name: `${slot}.pdf`, sample: true }))
  const cashIn = [4500, 3200, 22000, 4800, 14500, 3600, 19000, 21000, 4900, 39000, 3200, 6500]
  const cashOut = [2000, 1800, 7000, 8400, 7200, 2400, 1800, 3000, 1900, 14000, 4500, 2700]
  for (let i = 0; i < 12; i++) {
    const date = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - 11 + i, Math.min(3, now.getUTCDate()))).toISOString().slice(0, 10)
    const tx = (id: string, amount: number, category: string, books: BankingTransaction['books'], account: string, transfer = false): BankingTransaction => ({ id, table: 'account_transactions', account_id: account, date, description: category === 'Income' ? 'Client payments' : category, amount, category, books, reviewed: i !== 11, manual_category: false, transfer, updated_at: stamp, raw: {} })
    transactions.push(tx(`demo-in-${i}`, cashIn[i], 'Income', 'Business', 'demo-a4'), tx(`demo-out-${i}`, -cashOut[i], 'Software', 'Business', 'demo-a4'), tx(`demo-pay-${i}`, 7000, 'Owner Draw / Transfer', 'Personal', 'demo-a3', true), tx(`demo-home-${i}`, -2100, 'Housing', 'Personal', 'demo-a3'), tx(`demo-food-${i}`, -640, 'Groceries', 'Personal', 'demo-a3'), tx(`demo-gift-${i}`, -300, 'Charity', 'Personal', 'demo-a3'))
    records.push(record(`demo-snapshot-${i}`, 'office-balance-snapshot', { date, books: 'All', equity: 3150000 + i * 34000 - (i === 8 ? 130000 : 0) }))
  }
  return { accounts, transactions, records }
}