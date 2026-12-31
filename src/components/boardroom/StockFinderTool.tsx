import { useEffect, useRef, useState, type FormEvent } from 'react'
import { useQuery } from '@tanstack/react-query'
import { useSearchParams } from 'react-router-dom'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { Checkbox } from '@/components/ui/checkbox'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Progress } from '@/components/ui/progress'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Textarea } from '@/components/ui/textarea'
import { useAuth } from '@/contexts/AuthContext'
import { useAutosave } from '@/hooks/useAutosave'
import { useMarketKey } from '@/hooks/useMarketKey'
import { useToast } from '@/hooks/use-toast'
import { supabase } from '@/integrations/supabase/client'
import { marketFetcherFor, NO_KEY_MESSAGE } from '@/lib/boardroom-server'
import { niceDate, usd } from '@/lib/boardroom-format'
import { localDay } from '@/lib/boardroom-tools'
import { client, KeyError, RULES, scan, type RuleId, type StockResult } from '@/lib/stock-finder/engine'
import { finderState, nameOf, parseSymbols, type FinderState, type LastScan } from '@/lib/stock-finder/state'
import { LIST } from '@/lib/stock-finder/universe'
import { AiExplanation } from './AiExplanation'
import { BoardroomPage, LoadFailed, Loading, SaveStatus, TextButton } from './BoardroomPage'
import { MarketKeyForm } from './MarketKeyForm'

const FOOTER = 'This tool filters stocks by your rules. It doesn\u2019t tell you what to buy, and you can lose money on any stock.'
const WAITING = 'Your free data plan allows 60 lookups a minute. We\u2019ll keep going in a moment. Leave this tab open.'

export function StockFinderTool() {
  const { user } = useAuth()
  const saved = useQuery({
    queryKey: ['stock-finder', user?.id], enabled: Boolean(user?.id), staleTime: Infinity, gcTime: 0, retry: 1,
    queryFn: async () => {
      const { data, error } = await supabase.from('stock_finder_state' as any).select('state').eq('user_id', user!.id).maybeSingle()
      if (error) throw error
      return finderState((data as { state?: Partial<FinderState> } | null)?.state)
    },
  })
  const market = useMarketKey()
  return (
    <BoardroomPage tool="stock_finder" footer={FOOTER}>
      {saved.data && !market.loading ? <Finder userId={user!.id} initial={saved.data} hasKey={market.saved} />
        : saved.isError ? <LoadFailed message="We couldn't load your saved stocks. Check your internet and try again." onRetry={() => { void saved.refetch() }} />
          : <Loading />}
    </BoardroomPage>
  )
}

function Finder({ userId, initial, hasKey }: { userId: string; initial: FinderState; hasKey: boolean | undefined }) {
  const [st, setSt] = useState(initial)
  const latest = useRef(initial)
  const { toast } = useToast()
  const { saver, state: saveState } = useAutosave<FinderState>(async state => {
    const { error } = await supabase.from('stock_finder_state' as any).upsert({ user_id: userId, state, updated_at: new Date().toISOString() } as any)
    if (error) throw error
  })
  const update = (patch: Partial<FinderState>) => {
    latest.current = { ...latest.current, ...patch }
    setSt(latest.current)
    saver.schedule(latest.current)
  }

  const [params, setParams] = useSearchParams()
  const asked = params.get('tab')
  const tab = asked === 'find' || asked === 'mine' || asked === 'settings' ? asked : hasKey === false ? 'settings' : 'find'
  const show = (next: string) => setParams(prev => { const q = new URLSearchParams(prev); q.set('tab', next); return q }, { replace: true })

  const [budget, setBudget] = useState(String(initial.budget))
  const [limit, setLimit] = useState(String(initial.limit))
  const [progress, setProgress] = useState<{ value: number; text: string } | null>(null)
  const [problem, setProblem] = useState<{ text: string; key?: boolean } | null>(null)
  const running = useRef<AbortController | null>(null)
  useEffect(() => () => running.current?.abort(), [])

  const run = async () => {
    if (hasKey === false) { show('settings'); toast({ title: NO_KEY_MESSAGE }); return }
    const b = +budget, l = +limit
    if (l > b) { setProblem({ text: 'The most you\u2019d put in one stock can\u2019t be more than you have to invest.' }); return }
    const { rules, symbols } = latest.current
    const controller = running.current = new AbortController()
    const { signal } = controller
    update({ budget: b, limit: l })
    setProblem(null)
    setProgress({ value: 0, text: 'Starting...' })
    try {
      const call = client({
        key: '', fetcher: marketFetcherFor(userId),
        onWait: () => setProgress(p => ({ value: p?.value ?? 0, text: WAITING })),
        // Stop works right away, even during the one-minute wait.
        sleep: ms => new Promise<void>(resolve => {
          const timer = setTimeout(resolve, ms)
          signal.addEventListener('abort', () => { clearTimeout(timer); resolve() }, { once: true })
        }),
      })
      const now = new Date()
      const result = await scan({
        symbols: symbols.map(symbol => ({ symbol, name: nameOf(symbol) })), call, rules, limit: l, budget: b, signal,
        today: localDay(now), horizon: localDay(new Date(now.getTime() + (rules.earnings.n ?? 0) * 864e5)),
        onProgress: (step, done, total) => setProgress({ value: done / total * 100, text: step === 'price' ? `Checking prices: ${done} of ${total}` : `Checking your rules: ${done} of ${total}` }),
      })
      update({ last: { ...result, when: Date.now(), budget: b, limit: l } })
    } catch (error) {
      const e = error as Error
      if (e.name === 'AbortError') setProblem({ text: 'Scan stopped.' })
      else setProblem({ text: e.message, key: e instanceof KeyError })
    } finally {
      running.current = null
      setProgress(null)
    }
  }

  return (
    <Tabs value={tab} onValueChange={show} className="space-y-4">
      <div className="-mx-3 overflow-x-auto px-3 scrollbar-hide sm:mx-0 sm:px-0">
        <TabsList aria-label="Sections" className="inline-flex w-max justify-start">
          <TabsTrigger value="find" className="min-h-10 px-4">Find stocks</TabsTrigger>
          <TabsTrigger value="mine" className="min-h-10 px-4">My list</TabsTrigger>
          <TabsTrigger value="settings" className="min-h-10 px-4">Settings</TabsTrigger>
        </TabsList>
      </div>
      <SaveStatus state={saveState} onRetry={() => { void saver.flush() }} />

      <TabsContent value="find" className="space-y-6">
        <Card className="p-4 sm:p-5">
          <form className="space-y-3" onSubmit={event => { event.preventDefault(); if (running.current) running.current.abort(); else void run() }}>
            <div className="grid items-end gap-4 sm:grid-cols-[1fr_1fr_auto]">
              <div className="space-y-2"><Label htmlFor="budget">How much do you have to invest? ($)</Label><Input id="budget" type="number" inputMode="decimal" min={100} step={100} required placeholder="10000" value={budget} disabled={!!progress} onChange={e => setBudget(e.target.value)} /></div>
              <div className="space-y-2"><Label htmlFor="limit">Most you&rsquo;d put in one stock ($)</Label><Input id="limit" type="number" inputMode="decimal" min={100} step={100} required placeholder="5000" value={limit} disabled={!!progress} onChange={e => setLimit(e.target.value)} /></div>
              <Button type="submit" variant={progress ? 'outline' : 'secondary'} className="w-full sm:w-36">{progress ? 'Stop' : 'Find stocks'}</Button>
            </div>
            <p className="text-sm text-muted-foreground">You need 100 shares for each contract, so we price every stock at 100 shares. Checking {st.symbols.length} stocks.</p>
          </form>
        </Card>
        <div role="status" className="empty:hidden">
          {progress && <div className="space-y-2"><Progress value={progress.value} aria-label="Scan progress" className="h-2 bg-muted [&>div]:bg-secondary" /><p className="text-sm text-muted-foreground">{progress.text}</p></div>}
          {problem && <p className="text-destructive">{problem.text} {problem.key && <TextButton onClick={() => show('settings')}>Open Settings</TextButton>}</p>}
        </div>
        {st.last && !progress && <Results last={st.last} mine={st.mine} onPick={s => {
          if (!st.mine[s.symbol]) update({ mine: { ...st.mine, [s.symbol]: { name: s.name || '', price: s.price, cost: s.cost, when: localDay(), why: '' } } })
          show('mine')
        }} />}
      </TabsContent>

      <TabsContent value="mine" className="space-y-4">
        <MyList mine={st.mine} onChange={mine => update({ mine })} onFind={() => show('find')} />
      </TabsContent>

      <TabsContent value="settings" className="space-y-6">
        <Card className="space-y-3 p-4 sm:p-5">
          <h2 className="text-xl font-semibold">Stock data key</h2>
          <p className="text-muted-foreground">Stock prices come from Finnhub. Make a free account, copy your API key, and paste it here. It&rsquo;s saved to your TruHeirs account.</p>
          <p><a className="font-medium underline underline-offset-4" href="https://finnhub.io/register" target="_blank" rel="noopener noreferrer">Get a free Finnhub key</a></p>
          <MarketKeyForm onSaved={() => show('find')} />
        </Card>
        <SettingsForm state={st} disabled={!!progress} onSave={async patch => {
          update({ ...patch, last: null })
          if (await saver.flush()) { toast({ title: 'Settings saved.' }); if (hasKey) show('find') }
        }} />
      </TabsContent>
    </Tabs>
  )
}

function Results({ last, mine, onPick }: { last: LastScan; mine: FinderState['mine']; onPick: (s: StockResult) => void }) {
  const byName = (a: StockResult, b: StockResult) => a.symbol.localeCompare(b.symbol)
  const pass = last.results.filter(x => x.pass).sort(byName)
  const near = last.results.filter(x => !x.pass && x.missed.length === 1).sort(byName)
  const when = new Date(last.when).toLocaleString('en-US', { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' })
  return (
    <section className="space-y-5">
      <div className="space-y-2">
        <h2 className="text-xl font-semibold">{pass.length ? `${pass.length} ${pass.length === 1 ? 'stock passes' : 'stocks pass'} your rules` : 'No stocks pass all your rules'}</h2>
        <p className="text-muted-foreground">Checked {last.scanned} stocks on {when}. {last.affordable} fit your {usd(last.limit)} limit. Listed A to Z, not best to worst.</p>
        {!pass.length && <p>Try a higher limit per stock, or loosen a rule in Settings.</p>}
        {last.noData.length > 0 && <p className="text-sm text-muted-foreground">No price found for: {last.noData.join(', ')}.</p>}
      </div>
      {pass.map(s => (
        <Card key={s.symbol} role="article" aria-label={s.symbol} className="space-y-4 p-4 sm:p-5">
          <StockHead symbol={s.symbol} name={s.name} cost={s.cost} detail={`100 shares at ${usd(s.price, 2)}`} />
          <div className="grid gap-5 md:grid-cols-2">
            <div><h4 className="font-semibold">Why it made the list</h4><ul className="mt-2 list-disc space-y-1 pl-5">{s.checks.map(c => <li key={c.id}>{c.text}</li>)}</ul></div>
            <div><h4 className="font-semibold">Watch out for</h4><ul className="mt-2 list-disc space-y-1 pl-5">{s.watch.map(w => <li key={w}>{w}</li>)}</ul></div>
          </div>
          <div className="flex flex-wrap items-start gap-3">
            <Button variant="secondary" onClick={() => onPick(s)}>{mine[s.symbol] ? 'On my list' : 'Add to my list'}</Button>
            <AiExplanation label="Explain this with AI" waiting="Thinking..." stillHere="The facts above are still complete."
              note="Written by AI from the facts above. It can make mistakes, so check it against the list."
              request={() => ({ mode: 'explain_stock', symbol: s.symbol, name: s.name || '', facts: s.checks.map(c => c.text), risks: s.watch })} />
          </div>
        </Card>
      ))}
      {near.length > 0 && (
        <details>
          <summary className="min-h-11 cursor-pointer py-2 font-semibold">{near.length} missed by one rule</summary>
          <Card className="overflow-hidden">
            <Table>
              <TableHeader><TableRow><TableHead>Stock</TableHead><TableHead className="text-right">100 shares</TableHead><TableHead>What it missed</TableHead></TableRow></TableHeader>
              <TableBody>{near.map(s => <TableRow key={s.symbol}><TableCell><b>{s.symbol}</b> {s.name}</TableCell><TableCell className="text-right tabular-nums">{usd(s.cost)}</TableCell><TableCell className="min-w-44">{s.missed[0].text}</TableCell></TableRow>)}</TableBody>
            </Table>
          </Card>
        </details>
      )}
    </section>
  )
}

function StockHead({ symbol, name, cost, detail }: { symbol: string; name?: string; cost: number; detail: string }) {
  return (
    <div className="flex flex-wrap items-start justify-between gap-x-4 gap-y-1">
      <div className="min-w-0"><h3 className="text-lg font-bold">{symbol}</h3><p className="text-muted-foreground">{name}</p></div>
      <div className="tabular-nums sm:text-right"><p className="text-lg font-semibold">{usd(cost)}</p><p className="text-sm text-muted-foreground">{detail}</p></div>
    </div>
  )
}

function MyList({ mine, onChange, onFind }: { mine: FinderState['mine']; onChange: (mine: FinderState['mine']) => void; onFind: () => void }) {
  const symbols = Object.keys(mine).sort()
  if (!symbols.length) return (
    <Card className="space-y-4 p-5">
      <h2 className="text-xl font-semibold">My list is empty</h2>
      <p className="text-muted-foreground">Add stocks you want to look at closer. Then write down why you&rsquo;d own each one.</p>
      <Button variant="secondary" onClick={onFind}>Find stocks</Button>
    </Card>
  )
  return (
    <>
      <div className="space-y-1"><h2 className="text-xl font-semibold">My list</h2><p className="text-muted-foreground">If you can&rsquo;t explain why you&rsquo;d own it, you&rsquo;re not ready to buy it.</p></div>
      {symbols.map(symbol => {
        const m = mine[symbol]
        return (
          <Card key={symbol} className="space-y-3 p-4 sm:p-5">
            <StockHead symbol={symbol} name={m.name} cost={m.cost} detail={`100 shares at ${usd(m.price, 2)} on ${niceDate(m.when)}`} />
            <Label htmlFor={`why-${symbol}`}>Why would I be happy owning this company?</Label>
            <Textarea id={`why-${symbol}`} rows={2} value={m.why} onChange={e => onChange({ ...mine, [symbol]: { ...m, why: e.target.value } })} />
            <TextButton onClick={() => { const next = { ...mine }; delete next[symbol]; onChange(next) }}>Remove {symbol}</TextButton>
          </Card>
        )
      })}
    </>
  )
}

function SettingsForm({ state, disabled, onSave }: { state: FinderState; disabled: boolean; onSave: (patch: Pick<FinderState, 'rules' | 'symbols'>) => Promise<void> }) {
  const [on, setOn] = useState(() => Object.fromEntries(RULES.map(r => [r.id, state.rules[r.id].on])) as Record<RuleId, boolean>)
  const [numbers, setNumbers] = useState(() => Object.fromEntries(RULES.map(r => [r.id, String(state.rules[r.id].n ?? '')])) as Record<RuleId, string>)
  const [symbols, setSymbols] = useState(state.symbols.join(', '))
  const [problem, setProblem] = useState('')
  const [busy, setBusy] = useState(false)

  const submit = async (event: FormEvent) => {
    event.preventDefault()
    const list = parseSymbols(symbols)
    if (!list.length) { setProblem('Add at least one stock to the scan list.'); return }
    const bad = RULES.find(r => r.unit && !(numbers[r.id] !== '' && +numbers[r.id] >= r.min!))
    if (bad) { setProblem(`Check the number for: ${bad.label}`); document.getElementById(`number-${bad.id}`)?.focus(); return }
    setProblem('')
    setBusy(true)
    const rules = structuredClone(state.rules)
    for (const r of RULES) rules[r.id] = r.unit ? { on: on[r.id], n: +numbers[r.id] } : { on: on[r.id] }
    setSymbols(list.join(', '))
    await onSave({ rules, symbols: list })
    setBusy(false)
  }

  return (
    <form noValidate onSubmit={submit} className="space-y-6">
      <Card className="p-4 sm:p-5">
        <h2 className="text-xl font-semibold">My rules</h2>
        <p className="mt-2 text-muted-foreground">A stock has to pass every rule that&rsquo;s checked. If a number is missing, the stock doesn&rsquo;t pass.</p>
        <div className="mt-3 divide-y divide-border">
          {RULES.map(r => (
            <div key={r.id} className="flex flex-wrap items-center gap-x-3 gap-y-2 py-3">
              <Checkbox id={`rule-${r.id}`} checked={on[r.id]} onCheckedChange={v => setOn(p => ({ ...p, [r.id]: v === true }))} />
              <Label htmlFor={`rule-${r.id}`} className="min-w-0 flex-1 basis-52 text-base font-normal leading-snug sm:flex-none">{r.label}</Label>
              {r.unit && <span className="flex items-center gap-2 pl-8 sm:pl-0"><Input id={`number-${r.id}`} type="number" inputMode="decimal" className="w-24" min={r.min} step={r.step} value={numbers[r.id]} aria-label={`${r.label}, ${r.unit}`} onChange={e => setNumbers(p => ({ ...p, [r.id]: e.target.value }))} /><span>{r.unit}</span></span>}
            </div>
          ))}
        </div>
      </Card>
      <Card className="space-y-3 p-4 sm:p-5">
        <h2 className="text-xl font-semibold">Stocks to scan</h2>
        <Label htmlFor="symbols">Ticker symbols, separated by commas (300 max)</Label>
        <Textarea id="symbols" rows={5} value={symbols} onChange={e => setSymbols(e.target.value)} />
        <TextButton onClick={() => setSymbols(LIST.map(x => x.symbol).join(', '))}>Use the starting list</TextButton>
      </Card>
      {problem && <p role="alert" className="text-destructive">{problem}</p>}
      <Button type="submit" variant="secondary" disabled={disabled || busy}>Save settings</Button>
    </form>
  )
}
