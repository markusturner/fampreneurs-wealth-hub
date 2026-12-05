import { cents, netWorth, type BankingAccount, type BankingRecord, type BankingTransaction, type Books } from './banking'
export type BookFilter = Books | 'All'
export type Period = 'Month' | 'Quarter' | 'Year to date'
export function periodDates(period: Period, now = new Date()) {
  const year = now.getUTCFullYear(), month = now.getUTCMonth()
  const start = new Date(Date.UTC(year, period === 'Month' ? month : period === 'Quarter' ? Math.floor(month / 3) * 3 : 0, 1))
  const days = Math.round((Date.UTC(year,month,now.getUTCDate())-start.getTime()) / 86400000) + 1
  return { from: start.toISOString().slice(0,10), to: now.toISOString().slice(0,10), previousFrom: new Date(start.getTime()-days*86400000).toISOString().slice(0,10), previousTo: new Date(start.getTime()-86400000).toISOString().slice(0,10) }
}
export function inBooks<T extends { books?: string; data?: Record<string, any> }>(rows: T[], books: BookFilter) { return rows.filter(r => books === 'All' || (r.books || r.data?.books || 'Personal') === books) }
export function accountValue(a: BankingAccount) { return Number(a.manual_balance_override ? a.manual_balance_amount : a.balance || 0) }
export function excludedFromProfit(t: BankingTransaction) {
  return t.transfer || /transfer|owner draw|contribution to trust|distribution to beneficiary|loan payment|loan principal|stripe payout advance/i.test(t.category) || t.raw?.pnl_excluded === true
}
export type ReportLine = { category: string; section: 'Income' | 'Expenses' | 'Other income'; amount: number; transactions: BankingTransaction[] }
export function reportLines(transactions: BankingTransaction[]): ReportLine[] {
  const grouped = new Map<string, BankingTransaction[]>()
  for (const t of transactions) { if (excludedFromProfit(t)) continue; const key=t.category || 'Uncategorized'; grouped.set(key,[...(grouped.get(key)||[]),t]) }
  return [...grouped].map(([category,rows]) => {
    const explicit = rows.find(t => t.raw?.category_type)?.raw.category_type
    const expense = explicit === 'expense' || rows.some(t => t.amount < 0) && explicit !== 'income' && !/^(income|sales|revenue|interest|dividends|rent income)$/i.test(category)
    const section: ReportLine['section'] = expense ? 'Expenses' : /interest|dividend|capital gain|other income/i.test(category) ? 'Other income' : 'Income'
    return {category,section,amount:rows.reduce((sum,t)=>sum+cents(t.amount),0)/100,transactions:rows}
  }).sort((a,b)=>a.category.localeCompare(b.category))
}
export function balanceSheet(accounts: BankingAccount[], records: BankingRecord[]) {
  const assets=accounts.reduce((s,a)=>s+Math.max(0,accountValue(a)),0)+records.filter(r=>r.kind==='property').reduce((s,r)=>s+Number(r.data.value||0),0)+records.filter(r=>r.kind==='insurance').reduce((s,r)=>s+Number(r.data.cashValue||0),0)
  const liabilities=accounts.reduce((s,a)=>s+Math.max(0,-accountValue(a)),0)+records.filter(r=>r.kind==='debt'&&!r.data.linkedAccountId).reduce((s,r)=>s+Math.abs(Number(r.data.balance||0)),0)
  return {assets,liabilities,equity:netWorth(accounts,records)}
}
export function trustShare(accounts: BankingAccount[], records: BankingRecord[]) {
  const items=[...accounts.filter(a=>accountValue(a)>0).map(a=>({value:accountValue(a),trust:/trust/i.test(a.owner_entity||'')})),...records.filter(r=>r.kind==='property'||r.kind==='insurance').map(r=>({value:Number(r.kind==='property'?r.data.value||0:r.data.cashValue||0),trust:/trust/i.test(r.data.owner_entity||r.data.owner||'')}))]
  const total=items.reduce((s,i)=>s+i.value,0),held=items.filter(i=>i.trust).reduce((s,i)=>s+i.value,0)
  return {held,total,percent:total?held/total*100:0,count:accounts.filter(a=>/trust/i.test(a.owner_entity||'')).length}
}
export type OfficeAction = {id:string;title:string;detail:string;target:'banking'|'documents'|'courses';tab?:string;section?:string;button:string}
export function officeActions(accounts: BankingAccount[], transactions: BankingTransaction[], records: BankingRecord[], now = new Date()): OfficeAction[] {
 const actions:OfficeAction[]=[]
 if(!accounts.length) actions.push({id:'connect',title:'Connect your bank or upload a file',detail:'Add your accounts to start your books.',target:'banking',button:'Open'})
 if(!records.some(r=>r.kind==='office-document')) actions.push({id:'documents',title:'Add your trust and legal documents',detail:'Keep the papers that support your family structure.',target:'documents',button:'Open'})
 actions.push({id:'courses',title:'Take the getting-started courses',detail:'Review the lessons for setting up your family office.',target:'courses',button:'Open'})
 const questions=transactions.filter(t=>!t.reviewed||t.category==='Uncategorized').length
 if(questions)actions.push({id:'questions',title:`Answer ${questions} transaction questions`,detail:'Check the category and owner of each transaction.',target:'banking',tab:'transactions',button:'Answer'})
 for(const a of accounts) {
   if(!['manual','file'].includes(a.provider)&&(!a.last_sync||now.getTime()-Date.parse(a.last_sync)>7*86400000))actions.push({id:`sync:${a.id}`,title:`Update ${a.account_name}`,detail:'Your bank feed has not synced in over a week.',target:'banking',button:'Open'})
   if(!a.owner_entity)actions.push({id:`owner:${a.id}`,title:`Link ${a.account_name}`,detail:'Choose the person, trust or company that owns it.',target:'banking',button:'Fix'})
   if(!records.some(r=>r.kind==='reconciliation'&&r.data.accountId===a.id))actions.push({id:`verify:${a.id}`,title:`Verify ${a.account_name}`,detail:'Compare your books with your bank statement.',target:'banking',tab:'reconciliation',button:'Open'})
 }
 const weekly=records.find(r=>r.kind==='office-weekly-check')
 if(!weekly?.data.lastDone||now.getTime()-Date.parse(weekly.data.lastDone)>=7*86400000)actions.push({id:`weekly:${now.toISOString().slice(0,10).slice(0,7)}:${Math.floor(now.getUTCDate()/7)}`,title:'Weekly check',detail:'Review balances, categories and documents.',target:'banking',button:'Open'})
 return actions
}
export const TAX_STEPS = [
 ['Separate your business account','Use a business account and close your books each week.'],
 ['Track real business expenses','Keep receipts and a clear business reason for each expense.'],
 ['Log miles and home office use','Track business miles. A home office must meet IRS rules.'],
 ['Review equipment purchases','Buy only what the business needs. Ask a CPA about timing and deductions.'],
 ['Pay estimated taxes','Ask a CPA whether quarterly payments are due.'],
 ['Check the pass-through deduction','You may qualify for a deduction of up to 20%. Limits and exceptions apply.'],
 ['Review health insurance and an HSA','Eligibility depends on your coverage and business setup.'],
 ['Fund retirement','Compare a Solo 401(k) and SEP-IRA with a licensed professional.'],
 ['Hire family for real work','Document real work, reasonable pay and payroll rules.'],
 ['Set up an accountable plan','Keep records for business expenses you pay personally.'],
 ['Ask about the Augusta rule','Higher audit risk. Keep records and use a CPA.'],
 ['Ask a CPA about an S-corp','Compare tax savings with payroll, filing and state costs.'],
 ["Check your state's pass-through election",'Rules vary by state and business type.'],
 ['Review a cash-balance plan','A plan specialist must check funding costs and eligibility.'],
 ['Consider giving appreciated assets','Ask about limits and reporting before making a gift.'],
 ['Connect business and estate planning','Review ownership, beneficiaries and your handoff plan with an attorney.'],
] as const
export function structureSummary(accounts: BankingAccount[], records: BankingRecord[]) {
 const settings=records.find(r=>r.kind==='office-document-settings')?.data||{}
 const definitions=[['family','Family trust'],['business',settings.businessTrustHolding?'Business trust · holding company':'Business trust'],['ministry','Ministry trust'],['nonprofit','Charity'],['holding',settings.parentCompany?'Parent company':'Holding company'],['management','Management company'],['operating','Operating company'],['real-estate','Real estate holding company'],['personal','Personal name']] as const
 const role=(owner:string)=>{const value=owner.toLowerCase();return !value||value.startsWith('personal')?'personal':/real estate|property holding/.test(value)?'real-estate':/ministry|508/.test(value)?'ministry':/business trust/.test(value)?'business':/trust/.test(value)?'family':/charity|non.?profit/.test(value)?'nonprofit':/management/.test(value)?'management':/holding|parent/.test(value)?'holding':'operating'}
 const slots=records.filter(r=>r.kind==='office-document'&&!r.data.removed).map(r=>String(r.data.slot))
 return definitions.map(([key,label])=>{
  const owned=accounts.filter(a=>role(a.owner_entity||'')===key),properties=records.filter(r=>r.kind==='property'&&role(r.data.owner_entity||r.data.owner||'')===key)
  const prefix=key==='holding'?'Holding company':key==='real-estate'?'Real estate holding company':key==='management'?'Management company':'Operating company'
  const required=['holding','real-estate','management','operating'].includes(key)?[`${prefix} Articles`,`${prefix} Operating agreement`,`${prefix} EIN letter`]:key==='business'&&settings.businessTrustHolding?['Business Trust Document','Business Trust EIN Number']:[]
  const missing=required.filter(slot=>!slots.includes(slot)&&!settings.values?.[slot])
  const unknown=owned.filter(a=>a.balance===null||a.balance===undefined).length+properties.filter(r=>r.data.value===null||r.data.value===undefined||r.data.value==='').length
  return {role:key,label,owners:[...new Set(owned.map(a=>a.owner_entity).filter(Boolean))] as string[],accounts:owned.length,properties:properties.map(r=>String(r.data.name||r.data.address||'Property')),unknown,required,missing,value:owned.reduce((s,a)=>s+accountValue(a),0)+properties.reduce((s,r)=>s+Number(r.data.value||0),0)}
 })
}
