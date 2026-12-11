import { PageTutorial } from '@/components/tutorials/PageTutorial'
import { Fragment, useState } from 'react'
import { useOffice } from './OfficeContext'
import { accountValue, balanceSheet, inBooks, reportLines, type ReportLine } from '@/lib/family-office'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Choice } from '@/components/banking/BankingFields'
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { ChevronDown, ChevronRight, Download, Plus, Save, RotateCcw } from 'lucide-react'
import type { BankingTransaction } from '@/lib/banking'

const MONTHS = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec']
const sum = (rows: BankingTransaction[]) => rows.reduce((s, t) => s + Math.round(t.amount * 100), 0) / 100
const fmt = (n: number) => { if (!n) return '-'; const s = Math.abs(n).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 }); return n < 0 ? `(${s})` : s }
const label = (b: string) => /^\d{4}-\d{2}$/.test(b) ? `${MONTHS[Number(b.slice(5)) - 1]} ${b.slice(0, 4)}` : b
const longDate = (d: string) => new Date(`${d}T12:00:00`).toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' })

export function OfficeReports() {
  const { store, books, money, open } = useOffice()
  const year = String(new Date().getUTCFullYear()); const today = new Date().toISOString().slice(0, 10)
  const [from, setFrom] = useState(`${year}-01-01`), [to, setTo] = useState(today), [account, setAccount] = useState('All accounts'), [category, setCategory] = useState('All categories'), [columns, setColumns] = useState('By month'), [compare, setCompare] = useState('None'), [drill, setDrill] = useState<{ title: string; rows: BankingTransaction[] } | null>(null), [tab, setTab] = useState<'pnl' | 'balance'>('pnl'), [asOf, setAsOf] = useState(today), [closed, setClosed] = useState<Record<string, boolean>>({})
  const accounts = inBooks(store.accounts, books), records = inBooks(store.records, books)
  const selected = inBooks(store.transactions, books).filter(t => (account === 'All accounts' || t.account_id === account) && (category === 'All categories' || t.category === category))
  const transactions = selected.filter(t => t.date >= from && t.date <= to), lines = reportLines(transactions)
  const shownAccounts = accounts.filter(a => account === 'All accounts' || a.id === account), totals = balanceSheet(shownAccounts, records)
  const bucketOf = (t: BankingTransaction) => columns === 'By month' ? t.date.slice(0, 7) : columns === 'By quarter' ? `Q${Math.ceil(Number(t.date.slice(5, 7)) / 3)} ${t.date.slice(0, 4)}` : columns === 'By year' ? t.date.slice(0, 4) : 'Total'
  const buckets = columns === 'Total only' ? [] : Array.from(new Set(transactions.map(bucketOf))).sort((a, b) => a.localeCompare(b, undefined, { numeric: true }))
  const span = Date.parse(to) - Date.parse(from) + 86400000
  const priorFrom = compare === 'Same period last year' ? `${Number(from.slice(0, 4)) - 1}${from.slice(4)}` : new Date(Date.parse(from) - span).toISOString().slice(0, 10)
  const priorTo = compare === 'Same period last year' ? `${Number(to.slice(0, 4)) - 1}${to.slice(4)}` : new Date(Date.parse(from) - 86400000).toISOString().slice(0, 10)
  const priorRows = selected.filter(t => t.date >= priorFrom && t.date <= priorTo)
  const reset = () => { setFrom(`${year}-01-01`); setTo(today); setAccount('All accounts'); setCategory('All categories'); setColumns('By month'); setCompare('None') }
  const saved = store.records.filter(r => r.kind === 'office-report-view')
  const exportReport = () => { const csv = ['Section,Category,Amount', ...lines.map(l => `"${l.section}","${l.category.replace(/"/g, '""')}",${l.amount}`)].join('\n'); const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv' })); const a = document.createElement('a'); a.href = url; a.download = `family-office-${from}-${to}.csv`; a.click(); URL.revokeObjectURL(url) }
  const unreviewed = transactions.filter(t => !t.reviewed).length
  const pnlName = books === 'Personal' ? 'Income & Spending' : 'Profit & Loss'
  const entity = books === 'All' ? 'All books' : books

  // flip sign for expense sections so costs read as positive numbers
  const Num = ({ rows, title, sign = 1, strong }: { rows: BankingTransaction[]; title: string; sign?: number; strong?: boolean }) => {
    const v = sum(rows) * sign
    return <td className={`px-3 py-2.5 text-right tabular-nums whitespace-nowrap ${strong ? 'font-semibold' : ''}`}>{v ? <button className="hover:text-secondary hover:underline underline-offset-4" onClick={() => setDrill({ title, rows })}>{fmt(v)}</button> : <span className="text-muted-foreground">-</span>}</td>
  }
  const cells = (rows: BankingTransaction[], title: string, sign = 1, strong = false) => <>
    {buckets.map(b => <Num key={b} rows={rows.filter(t => bucketOf(t) === b)} title={`${title} · ${label(b)}`} sign={sign} strong={strong} />)}
    <Num rows={rows} title={title} sign={sign} strong />
    {compare !== 'None' && <td className="px-3 py-2.5 text-right tabular-nums text-muted-foreground whitespace-nowrap">{fmt(sum(priorRows.filter(t => rows.some(r => r.category === t.category))) * sign)}</td>}
  </>
  const colCount = buckets.length + 2 + (compare !== 'None' ? 1 : 0)
  const section = (key: ReportLine['section'], name: string, sign: number) => {
    const items = lines.filter(l => l.section === key), all = items.flatMap(l => l.transactions), isOpen = !closed[key]
    return <Fragment key={key}>
      <tr className="bg-muted/40 border-t border-border"><td colSpan={colCount} className="px-4 py-2.5"><button className="flex items-center gap-1.5 font-semibold" onClick={() => setClosed(c => ({ ...c, [key]: isOpen }))}>{isOpen ? <ChevronDown className="size-4" /> : <ChevronRight className="size-4" />}{name}</button></td></tr>
      {isOpen && (items.length ? items.map(l => <tr key={l.category} className="border-t border-border/50 hover:bg-muted/30"><td className="pl-6 sm:pl-10 pr-3 py-2.5 sticky left-0 bg-card">{l.category}</td>{cells(l.transactions, l.category, sign)}</tr>) : <tr className="border-t border-border/50"><td colSpan={colCount} className="pl-6 sm:pl-10 py-2.5 text-muted-foreground">Nothing in this range.</td></tr>)}
      <tr className="border-t border-border bg-muted/20"><td className="px-4 py-2.5 font-semibold sticky left-0 bg-card">Total {name}</td>{cells(all, `Total ${name}`, sign, true)}</tr>
    </Fragment>
  }
  const income = lines.filter(l => l.section === 'Income').flatMap(l => l.transactions)
  const operating = lines.filter(l => l.section !== 'Other income').flatMap(l => l.transactions)

  const bsRow = (name: string, value: number, indent = 2, strong = false) => <div className={`flex justify-between gap-3 py-2.5 px-3 sm:px-4 border-t border-border/50 ${strong ? 'font-semibold bg-muted/20' : ''}`} style={{ paddingLeft: `${Math.min(indent, 2.5)}rem` }}><span className="min-w-0 break-words">{name}</span><span className="tabular-nums shrink-0">{fmt(value)}</span></div>
  const assetAccounts = shownAccounts.filter(a => accountValue(a) >= 0), debtAccounts = shownAccounts.filter(a => accountValue(a) < 0)
  const otherAssets = totals.assets - assetAccounts.reduce((s, a) => s + accountValue(a), 0)
  const otherDebts = totals.liabilities - debtAccounts.reduce((s, a) => s - accountValue(a), 0)

  return <div className="space-y-5 min-w-0"><PageTutorial topic="reports" />
    <div className="flex flex-wrap items-center justify-between gap-3">
      <div className="inline-flex rounded-full border border-border bg-card p-1">{(['pnl', 'balance'] as const).map(t => <button key={t} onClick={() => setTab(t)} className={`rounded-full px-4 py-1.5 text-sm font-medium transition ${tab === t ? 'bg-secondary text-secondary-foreground' : 'text-muted-foreground hover:text-foreground'}`}>{t === 'pnl' ? pnlName : 'Balance Sheet'}</button>)}</div>
      <div className="flex flex-wrap gap-2">
        {saved.map(v => <Button key={v.id} variant="ghost" size="sm" onClick={() => { setFrom(v.data.from); setTo(v.data.to); setAccount(v.data.account); setCategory(v.data.category); setColumns(v.data.columns); setCompare(v.data.compare) }}>{v.data.name}</Button>)}
        <Button variant="outline" size="sm" onClick={exportReport}><Download className="size-4" />Export</Button>
        <Button variant="outline" size="sm" disabled={store.demo} onClick={async () => { await store.saveRecord('office-report-view', { name: `${from} to ${to}`, from, to, account, category, columns, compare, books }) }}><Save className="size-4" />Save</Button>
        <Button variant="ghost" size="sm" onClick={reset}><RotateCcw className="size-4" />Reset</Button>
        <Button variant="outline" size="sm" onClick={() => open('banking', 'transactions')}><Plus className="size-4" />Journal entry</Button>
      </div>
    </div>

    <div className="grid grid-cols-2 sm:flex sm:flex-wrap sm:items-end gap-2.5 sm:gap-3">
      {tab === 'pnl' ? <>
        <label className="text-xs space-y-1 w-full sm:w-40">From<Input type="date" value={from} onChange={e => setFrom(e.target.value || `${year}-01-01`)} /></label>
        <label className="text-xs space-y-1 w-full sm:w-40">To<Input type="date" value={to} onChange={e => setTo(e.target.value || today)} /></label>
        <div className="w-full sm:w-36"><Choice label="Columns" value={columns} options={['Total only', 'By month', 'By quarter', 'By year']} onChange={setColumns} /></div>
        <div className="w-full sm:w-44"><Choice label="Compare" value={compare} options={['None', 'Previous period', 'Same period last year']} onChange={setCompare} /></div>
        <div className="w-full sm:w-44"><Choice label="Category" value={category} options={['All categories', ...new Set(selected.map(t => t.category))]} onChange={setCategory} /></div>
      </> : <label className="text-xs space-y-1 w-full sm:w-40">As of<Input type="date" value={asOf} max={today} onChange={e => setAsOf(e.target.value || today)} /></label>}
      <div className="w-full sm:w-44"><Choice label="Account" value={account} options={['All accounts', ...accounts.map(a => a.id)]} labels={Object.fromEntries(accounts.map(a => [a.id, a.account_name]))} onChange={setAccount} /></div>
    </div>

    <div className="text-center space-y-1 py-2">
      <p className="text-lg font-semibold tracking-[0.25em] uppercase">{entity}</p>
      <p className="text-sm font-semibold tracking-[0.15em] uppercase">{tab === 'pnl' ? pnlName : 'Balance Sheet'}</p>
      <p className="text-sm text-muted-foreground">{tab === 'pnl' ? `${longDate(from)} - ${longDate(to)}` : `As of ${longDate(asOf)}`}</p>
      {tab === 'pnl' && unreviewed > 0 && <p className="text-xs text-secondary">{unreviewed} transaction{unreviewed === 1 ? '' : 's'} still need review, so these numbers can change.</p>}
    </div>

    {tab === 'pnl' ? (from > to ? <p role="alert">Choose an end date after the start date.</p> :
      <div className="rounded-xl border border-border bg-card text-card-foreground shadow-sm overflow-x-auto">
        <table className="w-full text-sm">
          <thead><tr className="text-xs text-muted-foreground"><th className="text-left px-3 sm:px-4 py-3 font-medium sticky left-0 bg-card min-w-36 sm:min-w-48"></th>{buckets.map(b => <th key={b} className="text-right px-3 py-3 font-medium whitespace-nowrap">{label(b)}</th>)}<th className="text-right px-3 py-3 font-medium">Total</th>{compare !== 'None' && <th className="text-right px-3 py-3 font-medium whitespace-nowrap">Prior</th>}</tr></thead>
          <tbody>
            {section('Income', 'Income', 1)}
            {books !== 'Personal' && <tr className="border-t-2 border-border"><td className="px-4 py-3 font-semibold sticky left-0 bg-card">Gross Profit</td>{cells(income, 'Gross Profit', 1, true)}</tr>}
            {section('Expenses', books === 'Personal' ? 'Spending' : 'Expenses', -1)}
            <tr className="border-t-2 border-border"><td className="px-4 py-3 font-semibold sticky left-0 bg-card">Net Operating Income</td>{cells(operating, 'Net Operating Income', 1, true)}</tr>
            {section('Other income', 'Other Income', 1)}
            <tr className="border-t-2 border-secondary/60 bg-secondary/10"><td className="px-4 py-3.5 font-bold sticky left-0 bg-card">Net Income</td>{cells(lines.flatMap(l => l.transactions), 'Net Income', 1, true)}</tr>
          </tbody>
        </table>
      </div>)
      : <div className="rounded-xl border border-border bg-card text-card-foreground shadow-sm overflow-hidden text-sm">
        {asOf !== today ? <p className="p-6 text-muted-foreground">Past balance sheets need dated balance snapshots. Open Reconciliation to check that date.</p> : <>
          <div className="flex justify-between px-4 py-3 text-xs text-muted-foreground"><span></span><span>Total</span></div>
          <div className="bg-muted/40 border-t border-border px-4 py-2.5 font-semibold">Assets</div>
          {assetAccounts.map(a => <Fragment key={a.id}>{bsRow(a.account_name, accountValue(a))}</Fragment>)}
          {otherAssets > 0.004 && bsRow('Property and insurance value', otherAssets)}
          {bsRow('Total Assets', totals.assets, 1, true)}
          <div className="bg-muted/40 border-t border-border px-4 py-2.5 font-semibold">Liabilities</div>
          {debtAccounts.map(a => <Fragment key={a.id}>{bsRow(a.account_name, -accountValue(a))}</Fragment>)}
          {otherDebts > 0.004 && bsRow('Other debts', otherDebts)}
          {!debtAccounts.length && otherDebts <= 0.004 && <p className="pl-8 py-2.5 border-t border-border/50 text-muted-foreground">No liabilities.</p>}
          {bsRow('Total Liabilities', totals.liabilities, 1, true)}
          <div className="bg-muted/40 border-t border-border px-4 py-2.5 font-semibold">Equity</div>
          {bsRow('Net worth', totals.equity)}
          {bsRow('Total Liabilities and Equity', totals.liabilities + totals.equity, 1, true)}
        </>}
        <div className="border-t border-border px-4 py-3"><Button variant="link" className="px-0 h-auto text-foreground" onClick={() => open('banking', 'reconciliation')}>Open Reconciliation</Button></div>
      </div>}

    <p className="text-xs text-muted-foreground text-center">Cash basis. Transfers and owner draws are left out of profit. Click any number to see its transactions. Not tax advice.</p>

    <Dialog open={!!drill} onOpenChange={v => { if (!v) setDrill(null) }}><DialogContent className="max-h-[85dvh] overflow-y-auto bg-card"><DialogHeader><DialogTitle>{drill?.title}</DialogTitle></DialogHeader>{drill?.rows.map(t => <div key={`${t.table}:${t.id}`} className="flex gap-3 justify-between border-b border-border py-2 text-sm"><div className="min-w-0"><p className="break-words">{t.description}</p><p className="text-xs text-muted-foreground">{t.date} · {t.category}</p></div><span className="shrink-0 tabular-nums">{money(t.amount)}</span></div>)}<div className="flex justify-between font-semibold"><span>Total</span><span>{money(drill ? sum(drill.rows) : 0)}</span></div></DialogContent></Dialog>
  </div>
}
