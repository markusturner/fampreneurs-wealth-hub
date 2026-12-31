import { useMemo, useRef, useState, type ReactNode } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { AlertDialog, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from '@/components/ui/alert-dialog'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Textarea } from '@/components/ui/textarea'
import { useAuth } from '@/contexts/AuthContext'
import { useMarketKey } from '@/hooks/useMarketKey'
import { useSavedJournal, useTradeJournal, type TradeJournalStore } from '@/hooks/useTradeJournal'
import { useToast } from '@/hooks/use-toast'
import { marketFetcherFor } from '@/lib/boardroom-server'
import { niceDate, saveFile, usd } from '@/lib/boardroom-format'
import { localDay } from '@/lib/boardroom-tools'
import { cn } from '@/lib/utils'
import { derive, parseSchwab, review, toCSV, type Contract, type JournalResult } from '@/lib/trade-journal/engine'
import { backupText, contractEventIds, parseBackup, type JournalData } from '@/lib/trade-journal/storage'
import { AiExplanation } from './AiExplanation'
import { BoardroomPage, LoadFailed, Loading, SaveStatus, TextButton } from './BoardroomPage'
import { MarketKeyForm } from './MarketKeyForm'
import { TradeForm, type TradeFormTarget } from './TradeForm'

const FOOTER = 'Your trades are saved to your TruHeirs account. Results are estimates, so use your broker\u2019s statements for taxes.'
type Confirm = { title: string; text: string; button: string; run: () => Promise<void> }
interface ViewProps { journal: TradeJournalStore; result: JournalResult; readOnly: boolean; show: (tab: string) => void; openForm: (target: TradeFormTarget) => void; confirm: (c: Confirm) => void }

/** `noAccess` is shown instead when someone without access has no trades to read. */
export function TradeJournalTool({ readOnly = false, noAccess }: { readOnly?: boolean; noAccess?: ReactNode }) {
  const { user } = useAuth()
  const saved = useSavedJournal(user?.id)
  if (noAccess && saved.data && !saved.data.events.length) return <>{noAccess}</>
  return (
    <BoardroomPage tool="trade_journal" footer={FOOTER}>
      {saved.data ? <Journal userId={user!.id} initial={saved.data} readOnly={readOnly} />
        : saved.isError ? <LoadFailed message="We couldn&rsquo;t load your trades. They&rsquo;re still saved. Check your internet and try again." onRetry={() => { void saved.refetch() }} />
          : <Loading label="Loading your trades..." />}
    </BoardroomPage>
  )
}

function Journal({ userId, initial, readOnly }: { userId: string; initial: JournalData; readOnly: boolean }) {
  const journal = useTradeJournal(userId, initial)
  const { toast } = useToast()
  const result = useMemo(() => derive(journal.events, journal.prices, localDay()), [journal.events, journal.prices])
  const [form, setForm] = useState<TradeFormTarget | null>(null)
  const [asking, setAsking] = useState<Confirm | null>(null)
  const [params, setParams] = useSearchParams()
  const asked = params.get('tab') || ''
  const tab = ['results', 'contracts', 'stocks', 'data'].includes(asked) ? asked : 'results'
  const show = (next: string) => setParams(prev => { const q = new URLSearchParams(prev); q.set('tab', next); return q }, { replace: true })
  const view: ViewProps = { journal, result, readOnly, show, openForm: setForm, confirm: setAsking }
  const empty = !journal.events.length

  return (
    <Tabs value={tab} onValueChange={show} className="space-y-4">
      {readOnly && <Card className="space-y-3 p-4 sm:p-5"><p>Your access to this tool has ended. You can still read and download your journal, but you can&rsquo;t change it.</p><Button asChild variant="secondary"><Link to="/contact">Contact us</Link></Button></Card>}
      <div className="-mx-3 overflow-x-auto px-3 scrollbar-hide sm:mx-0 sm:px-0">
        <TabsList aria-label="Sections" className="inline-flex w-max justify-start">
          <TabsTrigger value="results" className="min-h-10 px-3">Results</TabsTrigger>
          <TabsTrigger value="contracts" className="min-h-10 px-3">Contracts</TabsTrigger>
          <TabsTrigger value="stocks" className="min-h-10 px-3">Stocks I own</TabsTrigger>
          <TabsTrigger value="data" className="min-h-10 px-3">{readOnly ? 'Downloads' : 'Import and backup'}</TabsTrigger>
        </TabsList>
      </div>
      {!readOnly && <SaveStatus state={journal.saveState} onRetry={() => { void journal.flush() }} />}
      <TabsContent value="results" className="space-y-6">{empty ? <Empty {...view} /> : <ResultsView {...view} />}</TabsContent>
      <TabsContent value="contracts" className="space-y-5">{empty ? <Empty {...view} /> : <ContractsView {...view} />}</TabsContent>
      <TabsContent value="stocks" className="space-y-5">{empty ? <Empty {...view} /> : <StocksView userId={userId} {...view} />}</TabsContent>
      <TabsContent value="data" className="space-y-5"><DataView {...view} /></TabsContent>
      <TradeForm target={form} onClose={() => setForm(null)} nextSeq={() => journal.getLatest().events.reduce((max, e) => Math.max(max, e.seq || 0), 0) + 1}
        onSave={async (events, type) => { await journal.addEvents(events); setForm(null); show(type === 'BUY' || type === 'SELL' ? 'stocks' : 'contracts'); toast({ title: 'Saved.' }) }} />
      <ConfirmBox ask={asking} onClose={() => setAsking(null)} />
    </Tabs>
  )
}

function ConfirmBox({ ask, onClose }: { ask: Confirm | null; onClose: () => void }) {
  const [busy, setBusy] = useState(false)
  const [problem, setProblem] = useState('')
  const close = () => { setProblem(''); onClose() }
  return (
    <AlertDialog open={!!ask} onOpenChange={open => { if (!open && !busy) close() }}>
      <AlertDialogContent className="w-[calc(100%-1.5rem)] rounded-lg">
        <AlertDialogHeader><AlertDialogTitle>{ask?.title}</AlertDialogTitle><AlertDialogDescription>{ask?.text}</AlertDialogDescription></AlertDialogHeader>
        {problem && <p role="alert" className="text-destructive">{problem}</p>}
        <AlertDialogFooter className="gap-2">
          <AlertDialogCancel disabled={busy}>Cancel</AlertDialogCancel>
          <Button variant="destructive" disabled={busy} onClick={async () => {
            setBusy(true)
            setProblem('')
            try { await ask!.run(); close() } catch (error) { setProblem((error as Error).message) } finally { setBusy(false) }
          }}>{busy ? 'Working...' : ask?.button}</Button>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  )
}

const Amount = ({ value }: { value: number }) => <span className={cn('tabular-nums', value < 0 ? 'text-destructive' : 'text-success')}>{value > 0 ? '+' : ''}{usd(value)}</span>

function Empty({ show, openForm }: ViewProps) {
  return (
    <Card className="space-y-4 p-5">
      <h2 className="text-xl font-semibold">Add your first trade</h2>
      <p className="max-w-prose text-muted-foreground">Import your history from Schwab, or type trades in yourself. Add the stock first, then the contract you sold on it.</p>
      <div className="flex flex-wrap gap-3"><Button variant="secondary" onClick={() => show('data')}>Import from Schwab</Button><Button variant="outline" onClick={() => openForm({ type: 'BUY' })}>Add a stock I bought</Button></div>
    </Card>
  )
}

function Warnings({ result: d, show, readOnly }: ViewProps) {
  const names = (sale: boolean) => [...new Set(d.unmatched.filter(u => (u.type === 'SELL') === sale).map(u => u.sym))].join(', ')
  const sales = names(true), contracts = names(false)
  if (!d.missing.length && !sales && !contracts) return null
  return (
    <div className="space-y-2 rounded-lg border border-secondary bg-secondary/10 p-4">
      {d.missing.length > 0 && <p>Add the current price for {d.missing.join(', ')} to see your full result. {!readOnly && <TextButton onClick={() => show('stocks')}>Add prices</TextButton>}</p>}
      {sales && <p>You sold {sales}, but there&rsquo;s no record of what you paid. Add when you bought it, or those sales won&rsquo;t count.</p>}
      {contracts && <p>A contract on {contracts} was closed, but there&rsquo;s no record of when you sold it. Add it, or it won&rsquo;t count.</p>}
    </div>
  )
}

function ResultsView(view: ViewProps) {
  const { journal, result: d, readOnly } = view
  const r = review(d), partial = d.missing.length > 0 || d.unmatched.length > 0
  const tiles: [string, ReactNode, string][] = [
    ['Fees after costs', <Amount value={d.fees} />, d.openFees ? `${usd(d.openFees)} is from contracts still open` : 'All from closed contracts'],
    [d.missing.length ? 'Stock gain or loss (incomplete)' : 'Stock gain or loss', d.missing.length && !d.stock ? 'Needs prices' : <Amount value={d.stock} />, `${usd(d.sold)} sold, ${usd(d.held)} still held`],
    [partial ? 'Total so far (incomplete)' : 'Total result', <Amount value={d.total} />, 'Fees and stock combined'],
  ]
  const list = (title: string, items: string[], none: string) => (
    <div><h3 className="font-semibold">{title}</h3>{items.length ? <ul className="mt-2 list-disc space-y-2 pl-5">{items.map(x => <li key={x}>{x}</li>)}</ul> : <p className="mt-2 text-muted-foreground">{none}</p>}</div>
  )
  return (
    <>
      <Warnings {...view} />
      <Card className="grid divide-y divide-border md:grid-cols-3 md:divide-x md:divide-y-0">
        {tiles.map(([label, value, detail]) => <div key={label} className="space-y-1 p-4 sm:p-5"><p className="text-sm">{label}</p><p className="text-2xl font-bold">{value}</p><p className="text-sm text-muted-foreground">{detail}</p></div>)}
      </Card>
      <FeeChart months={d.months} />
      <Card className="space-y-5 p-4 sm:p-5">
        <h2 className="text-xl font-semibold">Review</h2>
        <div className="grid gap-6 md:grid-cols-2">
          {list('What\u2019s working', r.working, 'Nothing to show yet. Close a few contracts first.')}
          {list('What to look at', r.fix, 'Nothing stands out right now.')}
        </div>
        {!readOnly && <AiExplanation label="Review my trades with AI" waiting="Reading your trades..." stillHere="The review above is still complete."
          note="Written by AI from your journal. It can make mistakes, so check it against your numbers."
          request={() => ({
            mode: 'review_journal', fees: usd(d.fees), stock: usd(d.stock), total: usd(d.total), incomplete: partial, working: r.working.slice(0, 10), fix: r.fix.slice(0, 20),
            notes: d.contracts.filter(c => journal.notes[c.id]).slice(-8).map(c => `${c.sym}: ${journal.notes[c.id].slice(0, 200)}`.slice(0, 220)),
          })} />}
      </Card>
      <Card className="overflow-hidden">
        <h2 className="p-4 pb-2 text-xl font-semibold sm:p-5 sm:pb-2">Result by stock</h2>
        <Table>
          <TableHeader><TableRow><TableHead>Stock</TableHead><TableHead className="text-right">Fees</TableHead><TableHead className="text-right">Stock</TableHead><TableHead className="text-right">Total</TableHead></TableRow></TableHeader>
          <TableBody>{d.bySym.map(s => <TableRow key={s.sym}><TableCell className="font-semibold">{s.sym}</TableCell><TableCell className="text-right"><Amount value={s.fees} /></TableCell><TableCell className="text-right">{s.missing ? 'Needs a price' : <Amount value={s.stock} />}</TableCell><TableCell className="text-right">{s.missing ? '-' : <Amount value={s.total} />}</TableCell></TableRow>)}</TableBody>
        </Table>
      </Card>
      <p className="max-w-prose text-sm text-muted-foreground">While a contract is open, we don&rsquo;t count stock gains above the price you set, because you may have to sell at that price. We also don&rsquo;t count what it would cost to buy a contract back early.</p>
    </>
  )
}

function FeeChart({ months }: { months: Record<string, number> }) {
  const keys = Object.keys(months).sort().slice(-12)
  if (!keys.length) return null
  const values = keys.map(k => months[k]), hi = Math.max(0, ...values), lo = Math.min(0, ...values), span = (hi - lo) || 1
  const zero = 16 + hi / span * 68
  const label = (k: string) => new Date(`${k}-15T12:00`).toLocaleDateString('en-US', { month: 'short', year: '2-digit' })
  return (
    <Card className="p-4 sm:p-5">
      <h2 className="text-xl font-semibold">Fees by month</h2>
      <div className="overflow-x-auto">
        <div role="img" aria-label={keys.map((k, i) => `${label(k)}: ${usd(values[i])}`).join(', ')} className="mt-3 flex gap-2" style={{ minWidth: keys.length * 58 }}>
          {keys.map((k, i) => {
            const v = values[i], h = Math.abs(v) / span * 68
            return (
              <div key={k} className="min-w-0 max-w-28 flex-1 text-center text-xs">
                <div className="relative h-44">
                  <div className="absolute inset-x-0 border-t border-border" style={{ top: `${zero}%` }} />
                  <div className={cn('absolute left-1/4 right-1/4', v < 0 ? 'rounded-b bg-destructive' : 'rounded-t bg-accent')} style={{ top: `${v < 0 ? zero : zero - h}%`, height: `${h}%` }} />
                  <span className="absolute inset-x-0 tabular-nums" style={{ top: v < 0 ? `calc(${zero + h}% + 2px)` : `calc(${zero - h}% - 18px)` }}>{usd(v)}</span>
                </div>
                <p className="text-muted-foreground">{label(k)}</p>
              </div>
            )
          })}
        </div>
      </div>
    </Card>
  )
}

function ContractsView(view: ViewProps) {
  const { journal, result: d, readOnly, openForm, confirm } = view
  const rows = [...d.contracts].sort((a, b) => Number(b.rem > 0) - Number(a.rem > 0) || b.open.localeCompare(a.open))
  const remove = (c: Contract) => confirm({
    title: `Delete the ${c.sym} contract?`, text: 'This removes the contract and how it was closed. It doesn\u2019t remove the stock.', button: 'Delete contract',
    run: () => journal.removeEvents(contractEventIds(journal.getLatest().events, c), c.id),
  })
  return (
    <>
      <Warnings {...view} />
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-xl font-semibold">Contracts</h2>
        {!readOnly && <div className="flex flex-wrap gap-3"><Button variant="secondary" onClick={() => openForm({ type: 'STO' })}>Add a contract</Button><Button variant="outline" onClick={() => openForm({ type: 'BUY' })}>Add a stock I bought</Button></div>}
      </div>
      {!rows.length ? <p className="text-muted-foreground">No contracts yet. Add the first one you sold.</p> : (
        <Card className="divide-y divide-border">
          {rows.map(c => (
            <article key={c.id} aria-label={`${c.sym} at ${usd(c.strike, c.strike % 1 ? 2 : 0)}`} className="grid gap-4 p-4 sm:p-5 md:grid-cols-[1fr_1fr]">
              <div className="space-y-2">
                <div className="flex items-start justify-between gap-3">
                  <div><h3 className="font-bold">{c.sym} at {usd(c.strike, c.strike % 1 ? 2 : 0)}</h3><p className="text-sm text-muted-foreground">{c.qty} {c.qty === 1 ? 'contract' : 'contracts'}, ends {niceDate(c.exp)}</p></div>
                  <div className="text-right"><p className="font-semibold"><Amount value={c.net} /></p><p className="text-sm text-muted-foreground">Fee result</p></div>
                </div>
                <p className="text-sm">Sold {niceDate(c.open)} for <span className="tabular-nums">{usd(c.premium, 2)}</span> a share</p>
                <p className={cn('font-medium', c.status === 'Needs an update' && 'text-destructive')}>{c.status}</p>
                {!readOnly && <div className="flex flex-wrap gap-x-5">
                  {c.rem > 0 && <><TextButton onClick={() => openForm({ type: 'EXP', contract: c })}>Expired</TextButton><TextButton onClick={() => openForm({ type: 'BTC', contract: c })}>Bought back</TextButton><TextButton onClick={() => openForm({ type: 'ASG', contract: c })}>Shares sold</TextButton></>}
                  <TextButton onClick={() => remove(c)} aria-label={`Delete the ${c.sym} contract`}>Delete</TextButton>
                </div>}
              </div>
              <div className="space-y-2"><Label htmlFor={`note-${c.id}`}>What did I learn?</Label><Textarea id={`note-${c.id}`} rows={3} readOnly={readOnly} value={journal.notes[c.id] || ''} onChange={e => journal.setNote(c.id, e.target.value)} /></div>
            </article>
          ))}
        </Card>
      )}
    </>
  )
}

function StocksView({ userId, ...view }: ViewProps & { userId: string }) {
  const { journal, result: d, readOnly, openForm, confirm } = view
  const market = useMarketKey(!readOnly)
  const { toast } = useToast()
  const [updating, setUpdating] = useState(false)
  const held = d.holdings.filter(h => h.shares)
  const trades = journal.events.filter(e => e.type === 'BUY' || e.type === 'SELL').sort((a, b) => b.date.localeCompare(a.date) || b.seq - a.seq)

  const refresh = async () => {
    setUpdating(true)
    const found: Record<string, { p: number; d: string }> = {}, missed: string[] = []
    let problem = ''
    try {
      const fetcher = marketFetcherFor(userId)
      for (const h of held) {
        const r = await fetcher(`https://finnhub.io/api/v1/quote?${new URLSearchParams({ symbol: h.sym })}`, {})
        if (r.status === 401) throw new Error('Finnhub didn\u2019t accept your data key. Check it under Import and backup.')
        if (r.status === 429) throw new Error('Finnhub is busy. Wait a minute and try again.')
        const q = r.ok ? await r.json() : null
        if (q?.c > 0) found[h.sym] = { p: q.c, d: localDay() }
        else missed.push(h.sym)
      }
    } catch (error) { problem = (error as Error).message }
    if (Object.keys(found).length) {
      journal.setPrices(found)
      if (!await journal.flush()) problem = 'The new prices didn\u2019t save. Try again.'
    }
    toast({ title: problem || (missed.length ? `No price found for ${missed.join(', ')}. Type it in.` : 'Prices updated.'), variant: problem ? 'destructive' : 'default' })
    setUpdating(false)
  }
  const setPrice = (sym: string, text: string) => {
    const value = parseFloat(text)
    if ((d.holdings.find(h => h.sym === sym)?.price ?? NaN) === value || (isNaN(value) && !journal.prices[sym])) return
    journal.setPrices({ [sym]: value >= 0 ? { p: value, d: localDay() } : null })
  }

  return (
    <>
      <Warnings {...view} />
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-xl font-semibold">Stocks I own</h2>
        {!readOnly && <div className="flex flex-wrap gap-3">
          {market.saved && held.length > 0 && <Button variant="outline" disabled={updating} onClick={() => { void refresh() }}>{updating ? 'Updating...' : 'Update prices'}</Button>}
          <Button variant="secondary" onClick={() => openForm({ type: 'BUY' })}>Add a stock I bought</Button>
          <Button variant="outline" onClick={() => openForm({ type: 'SELL' })}>Record a sale</Button>
        </div>}
      </div>
      {!held.length ? <p className="text-muted-foreground">You don&rsquo;t own any stocks right now.</p> : (
        <Card className="divide-y divide-border">
          {held.map(h => (
            <article key={h.sym} aria-label={h.sym} className="grid grid-cols-2 items-start gap-x-4 gap-y-3 p-4 sm:p-5 md:grid-cols-5">
              <div className="col-span-2 md:col-span-1"><h3 className="font-bold">{h.sym}</h3>{h.promised > 0 && <p className={cn('text-sm', h.promised > h.shares ? 'text-destructive' : 'text-muted-foreground')}>{h.promised} shares in open contracts</p>}</div>
              <div><p className="text-sm text-muted-foreground">Shares</p><p className="tabular-nums">{(+h.shares.toFixed(4)).toLocaleString()}</p></div>
              <div><p className="text-sm text-muted-foreground">Paid per share</p><p className="tabular-nums">{usd(h.avg, 2)}</p></div>
              <div><Label htmlFor={`price-${h.sym}`} className="text-sm font-normal text-muted-foreground">Price now</Label>
                {readOnly ? <p className="tabular-nums">{h.price === null ? '-' : usd(h.price, 2)}</p>
                  : <Input key={h.price} id={`price-${h.sym}`} aria-label={`Price now for ${h.sym}`} type="number" inputMode="decimal" min={0} step={0.01} defaultValue={h.price ?? ''} className="mt-1 max-w-32"
                    onBlur={e => setPrice(h.sym, e.target.value)} onKeyDown={e => { if (e.key === 'Enter') e.currentTarget.blur() }} />}
                {journal.prices[h.sym] && <p className="mt-1 text-xs text-muted-foreground">as of {niceDate(journal.prices[h.sym].d)}</p>}
              </div>
              <div><p className="text-sm text-muted-foreground">Gain or loss</p><p className="font-semibold">{h.gain === null ? 'Needs a price' : <Amount value={h.gain} />}</p></div>
            </article>
          ))}
        </Card>
      )}
      {trades.length > 0 && (
        <details>
          <summary className="min-h-11 cursor-pointer py-2 font-semibold">Every stock purchase and sale</summary>
          <Card className="overflow-hidden"><Table><TableBody>
            {trades.map(e => (
              <TableRow key={e.id}>
                <TableCell className="whitespace-nowrap">{niceDate(e.date)}</TableCell>
                <TableCell>{e.type === 'BUY' ? 'Bought' : 'Sold'} {e.qty.toLocaleString()} {e.sym} at {usd(e.price, 2)}</TableCell>
                {!readOnly && <TableCell className="text-right"><TextButton onClick={() => confirm({ title: 'Delete this trade?', text: `${e.type === 'BUY' ? 'Bought' : 'Sold'} ${e.qty} ${e.sym} on ${niceDate(e.date)}.`, button: 'Delete trade', run: () => journal.removeEvents([e.id]) })}>Delete</TextButton></TableCell>}
              </TableRow>
            ))}
          </TableBody></Table></Card>
        </details>
      )}
    </>
  )
}

function DataView({ journal, result, readOnly, show, confirm }: ViewProps) {
  const [message, setMessage] = useState<{ problem?: string; added?: number; dup?: number; skipped?: string } | null>(null)
  const [restoreProblem, setRestoreProblem] = useState('')
  const [busy, setBusy] = useState(false)
  const importRef = useRef<HTMLInputElement>(null), restoreRef = useRef<HTMLInputElement>(null)
  const { toast } = useToast()

  const importFile = async (file: File | undefined) => {
    if (!file) return
    setBusy(true)
    setMessage(null)
    try {
      const r = parseSchwab(await file.text(), journal.getLatest().events)
      await journal.addEvents(r.events)
      setMessage({ added: r.events.length, dup: r.dup, skipped: Object.entries(r.skipped).map(([k, v]) => `${k} (${v})`).join(', ') })
    } catch (error) { setMessage({ problem: (error as Error).message }) }
    if (importRef.current) importRef.current.value = ''
    setBusy(false)
  }
  const chooseBackup = async (file: File | undefined) => {
    if (!file) return
    setRestoreProblem('')
    try {
      const backup = parseBackup(await file.text())
      confirm({
        title: 'Replace your journal with this backup?', text: `The backup has ${backup.events.length} trades. Your journal now has ${journal.getLatest().events.length}.`, button: 'Replace journal',
        run: async () => { await journal.restore(backup); toast({ title: 'Your backup is restored.' }); show('results') },
      })
    } catch (error) { setRestoreProblem((error as Error).message) }
    if (restoreRef.current) restoreRef.current.value = ''
  }

  return (
    <>
      {!readOnly && <Card className="space-y-3 p-4 sm:p-5">
        <h2 className="text-xl font-semibold">Import from Schwab</h2>
        <p className="text-muted-foreground">In Schwab, go to Accounts, then History. Pick your dates and export the file as a CSV. You can import again anytime, and trades you already have won&rsquo;t be added twice.</p>
        <Label htmlFor="schwab-file">Schwab CSV file</Label>
        <Input ref={importRef} id="schwab-file" type="file" accept=".csv,text/csv" disabled={busy} className="h-auto max-w-md" onChange={e => { void importFile(e.target.files?.[0]) }} />
        <div role="status">
          {busy && <p className="text-sm text-muted-foreground">Saving your trades...</p>}
          {message?.problem && <p className="text-destructive">{message.problem}</p>}
          {message?.added !== undefined && <div className="space-y-2 rounded-lg border border-border bg-muted/40 p-4">
            <p>Added {message.added} {message.added === 1 ? 'trade' : 'trades'}.{message.dup ? ` Skipped ${message.dup} you already had.` : ''}</p>
            {message.skipped && <p className="text-sm text-muted-foreground">Not used, because they aren&rsquo;t stock or covered call trades: {message.skipped}.</p>}
            <TextButton onClick={() => show('results')}>See results</TextButton>
          </div>}
        </div>
      </Card>}
      <Card className="space-y-3 p-4 sm:p-5">
        <h2 className="text-xl font-semibold">Download your results</h2>
        <p className="text-muted-foreground">A spreadsheet with every contract, fees, stock results, and totals.</p>
        <Button variant="secondary" onClick={() => { void saveFile(`trade-journal-${localDay()}.csv`, '\uFEFF' + toCSV(result, journal.notes)) }}>Download spreadsheet</Button>
      </Card>
      <Card className="space-y-3 p-4 sm:p-5">
        <h2 className="text-xl font-semibold">Backup</h2>
        <p className="text-muted-foreground">Your journal is saved to your TruHeirs account. Save a backup every month so you have your own copy too.</p>
        <Button variant="outline" onClick={() => { void saveFile(`journal-backup-${localDay()}.json`, backupText(journal.getLatest()), 'application/json') }}>Save a backup</Button>
        {!readOnly && <div className="space-y-2 pt-2">
          <Label htmlFor="backup-file">Restore from a backup</Label>
          <Input ref={restoreRef} id="backup-file" type="file" accept=".json,application/json" className="h-auto max-w-md" onChange={e => { void chooseBackup(e.target.files?.[0]) }} />
          {restoreProblem && <p role="alert" className="text-destructive">{restoreProblem}</p>}
        </div>}
      </Card>
      {!readOnly && <Card className="space-y-3 p-4 sm:p-5">
        <h2 className="text-xl font-semibold">Automatic prices (optional)</h2>
        <p className="text-muted-foreground">Add the same free Finnhub key you use in the AI Stock Finder to update prices with one click. You only need to save it once.</p>
        <p><a className="font-medium underline underline-offset-4" href="https://finnhub.io/register" target="_blank" rel="noopener noreferrer">Get a free Finnhub key</a></p>
        <MarketKeyForm />
      </Card>}
    </>
  )
}
