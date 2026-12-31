import { useState, type FormEvent } from 'react'
import { Button } from '@/components/ui/button'
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { usd } from '@/lib/boardroom-format'
import { localDay } from '@/lib/boardroom-tools'
import type { Contract, TradeEvent, TradeType } from '@/lib/trade-journal/engine'

export interface TradeFormTarget { type: TradeType; contract?: Contract }

const TITLES: Record<TradeType, [string, string]> = {
  STO: ['Add a contract', 'Save contract'], BUY: ['Add a stock you bought', 'Save stock'], SELL: ['Record a stock sale', 'Save sale'],
  EXP: ['The contract expired', 'Mark expired'], BTC: ['You bought the contract back', 'Save'], ASG: ['Your shares were sold', 'Save sale'],
}

const explain = ({ type, contract }: TradeFormTarget) => type === 'EXP' ? 'You keep your shares and the whole fee.'
  : type === 'ASG' && contract ? `We\u2019ll record 100 shares per contract sold at ${usd(contract.strike, 2)}. You keep the fee.`
    : type === 'STO' ? 'The fee is per share. One contract is 100 shares, so a $1.00 fee is $100.' : ''

type FieldProps = React.ComponentProps<typeof Input> & { label: string; name: string }
function Field({ label, name, ...props }: FieldProps) {
  return <div className="space-y-2"><Label htmlFor={`trade-${name}`}>{label}</Label><Input id={`trade-${name}`} name={name} required {...props} /></div>
}

interface TradeFormProps { target: TradeFormTarget | null; nextSeq: () => number; onClose: () => void; onSave: (events: TradeEvent[], type: TradeType) => Promise<void> }

export function TradeForm({ target, nextSeq, onClose, onSave }: TradeFormProps) {
  return (
    <Dialog open={!!target} onOpenChange={open => { if (!open) onClose() }}>
      <DialogContent className="max-h-[90dvh] w-[calc(100%-1.5rem)] overflow-y-auto rounded-lg p-5 sm:p-6">
        {target && <TradeFields target={target} nextSeq={nextSeq} onClose={onClose} onSave={onSave} />}
      </DialogContent>
    </Dialog>
  )
}

function TradeFields({ target, nextSeq, onClose, onSave }: TradeFormProps & { target: TradeFormTarget }) {
  const { type, contract: c } = target
  const [problem, setProblem] = useState('')
  const [busy, setBusy] = useState(false)
  const today = localDay()

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (busy) return
    const form = new FormData(event.currentTarget)
    const v = (name: string) => String(form.get(name) ?? '')
    const sym = (c?.sym || v('sym')).trim().toUpperCase()
    const base: TradeEvent = { id: `m:${crypto.randomUUID()}`, date: v('date'), type, sym, qty: +v('qty'), price: +(v('price') || 0), fees: +(v('fees') || 0), seq: nextSeq() }
    if (!/^[A-Z][A-Z./-]{0,6}$/.test(sym)) { setProblem('Enter a stock symbol, like KO.'); return }
    if (type === 'STO') {
      base.strike = +v('strike')
      base.exp = v('exp')
      if (base.exp < base.date) { setProblem('The end date has to be on or after the day you sold it.'); return }
    }
    if (c) { base.strike = c.strike; base.exp = c.exp }
    const events = [base]
    if (type === 'ASG') events.push({ id: `m:${crypto.randomUUID()}`, date: base.date, type: 'SELL', sym, qty: base.qty * 100, price: c!.strike, fees: 0, seq: base.seq + 1 })
    setProblem('')
    setBusy(true)
    try { await onSave(events, type) } catch (error) { setProblem((error as Error).message); setBusy(false) }
  }

  const amount = { type: 'number', inputMode: 'decimal' as const, min: 0.01, step: 0.01 }
  const symbol = <Field label="Stock symbol" name="sym" maxLength={7} placeholder="KO" autoCapitalize="characters" autoComplete="off" className="uppercase" />
  const contracts = <Field label="How many contracts" name="qty" type="number" inputMode="numeric" min={1} max={c?.rem} step={1} defaultValue={c?.rem} />
  const shares = <Field label="Shares" name="qty" type="number" inputMode="decimal" min={0.0001} step={0.0001} />
  const costs = <Field label="Broker costs, total ($)" name="fees" {...amount} min={0} required={false} placeholder="0" />
  const price = <Field label="Price per share ($)" name="price" {...amount} />
  const date = (label: string) => <Field label={label} name="date" type="date" min={c?.open || '2000-01-01'} max={today} defaultValue={c && type !== 'BTC' && c.exp <= today ? c.exp : today} />
  const fields = {
    STO: <>{symbol}{contracts}<Field label="Price you set ($)" name="strike" {...amount} /><Field label="Fee per share ($)" name="price" {...amount} />{date('Date you sold it')}<Field label="End date" name="exp" type="date" />{costs}</>,
    BUY: <>{symbol}{shares}{price}{date('Date you bought it')}{costs}</>,
    SELL: <>{symbol}{shares}{price}{date('Date you sold it')}{costs}</>,
    EXP: <>{contracts}{date('Date it expired')}</>,
    BTC: <>{contracts}<Field label="What you paid per share ($)" name="price" {...amount} min={0} />{date('Date you bought it back')}{costs}</>,
    ASG: <>{contracts}{date('Date the shares were sold')}</>,
  }[type]
  const help = explain(target)

  return (
    <form onSubmit={submit} className="space-y-5">
      <DialogHeader className="pr-6 text-left"><DialogTitle>{TITLES[type][0]}</DialogTitle><DialogDescription className={help ? '' : 'sr-only'}>{help || 'Fill in the trade.'}</DialogDescription></DialogHeader>
      <div className="grid gap-4 sm:grid-cols-2">{fields}</div>
      {problem && <p role="alert" className="text-destructive">{problem}</p>}
      <div className="flex flex-wrap gap-3">
        <Button type="submit" variant="secondary" disabled={busy}>{busy ? 'Saving...' : TITLES[type][1]}</Button>
        <Button type="button" variant="outline" onClick={onClose}>Cancel</Button>
      </div>
    </form>
  )
}
