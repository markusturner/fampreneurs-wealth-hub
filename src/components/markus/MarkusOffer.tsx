import { useState } from 'react'
import { Check, Minus } from 'lucide-react'
import { FunctionsHttpError } from '@supabase/supabase-js'
import { Button } from '@/components/ui/button'
import { useToast } from '@/hooks/use-toast'
import { supabase } from '@/integrations/supabase/client'
import { MARKUS_COMPARISON, MARKUS_INVITE_ONLY, MARKUS_OFFER, MARKUS_PRIVATE_URL, offerPlan, offerPrice, type MarkusBilling, type MarkusTier } from '@/lib/markus-offer'

const gold = 'bg-secondary text-secondary-foreground hover:bg-accent hover:text-accent-foreground'
function JoinButton({ tier, billing }: { tier: MarkusTier | 'private'; billing: MarkusBilling }) {
  const [submitting, setSubmitting] = useState(false)
  const { toast } = useToast()

  if (tier === 'private') return <Button asChild size="lg" className="w-full h-12 bg-foreground text-background hover:bg-accent hover:text-accent-foreground">
    <a href={MARKUS_PRIVATE_URL} target="_blank" rel="noopener noreferrer">Apply Now</a>
  </Button>

  const startCheckout = async () => {
    if (submitting) return
    setSubmitting(true)
    try {
      const { data, error } = await supabase.functions.invoke('signup-create-checkout', { body: { flow: 'markus', direct: true, plan: offerPlan(tier, billing) } })
      if (error) {
        let message = error.message
        if (error instanceof FunctionsHttpError) {
          const details = await error.context.json().catch(() => null)
          message = details?.error || message
        }
        throw new Error(message)
      }
      if (!data?.url) throw new Error('Secure checkout is unavailable. Please try again.')
      const url = new URL(data.url)
      if (url.protocol !== 'https:' || url.hostname !== 'checkout.stripe.com') throw new Error('Secure checkout is unavailable. Please try again.')
      window.location.assign(url.href)
    } catch (error) {
      toast({ title: 'Could not open Stripe', description: error instanceof Error ? error.message : 'Please try again.', variant: 'destructive' })
      setSubmitting(false)
    }
  }

  return <Button type="button" size="lg" disabled={submitting} aria-busy={submitting} onClick={startCheckout} className={`w-full h-12 ${tier === 'pro' ? gold : 'bg-foreground text-background hover:bg-accent hover:text-accent-foreground'}`}>
    {submitting ? 'Opening Stripe...' : `Start ${MARKUS_OFFER[tier].name}`}
  </Button>
}
function Cell({ value }: { value: string | boolean }) {
  if (typeof value === 'string') return <>{value}</>
  return value ? <><Check aria-hidden="true" className="mx-auto h-5 w-5 text-secondary" /><span className="sr-only">Included</span></> : <><Minus aria-hidden="true" className="mx-auto h-5 w-5 text-muted-foreground" /><span className="sr-only">Not included</span></>
}
export default function MarkusOffer() {
  const [billing, setBilling] = useState<MarkusBilling>('monthly')
  const [mobilePlan, setMobilePlan] = useState(2)
  const columns = ['General AI', 'Plus', 'Pro', 'Invite Only']
  return <section id="plans" className="relative border-t border-border/60 py-24">
    <div className="mx-auto max-w-6xl px-6">
      <p className="text-center text-xs font-semibold uppercase tracking-[0.25em] text-secondary">Membership</p>
      <h2 className="mt-3 text-center font-montserrat text-3xl font-bold sm:text-4xl">Choose your plan</h2>
      <div className="mt-7 flex flex-wrap items-center justify-center gap-3">
        <div role="group" aria-label="Billing period" className="inline-flex rounded-full border border-border bg-card/60 p-1">
          {(['monthly', 'annual'] as const).map(period => <button key={period} type="button" aria-pressed={billing === period} onClick={() => setBilling(period)} className={`rounded-full px-5 py-2 text-sm font-semibold ${billing === period ? gold : 'text-muted-foreground'}`}>{period === 'monthly' ? 'Monthly' : 'Annual'}</button>)}
        </div>
        <span className="text-xs font-semibold text-secondary">2 months free</span>
      </div>
      <div className="mt-12 grid gap-7 md:grid-cols-3">
        {(['plus', 'pro'] as const).map(tier => <article key={tier} aria-label={`${MARKUS_OFFER[tier].name} plan`} className={`relative flex flex-col rounded-3xl border p-6 sm:p-8 ${tier === 'pro' ? 'border-secondary bg-card shadow-2xl shadow-secondary/20' : 'border-border bg-card/50'}`}>
          {tier === 'pro' && <span className="absolute -top-4 left-1/2 -translate-x-1/2 whitespace-nowrap rounded-full bg-secondary px-5 py-1.5 text-xs font-extrabold text-secondary-foreground ring-2 ring-background">Most complete</span>}
          <h3 className="font-montserrat text-xl font-bold">{MARKUS_OFFER[tier].name}</h3>
          <p className="mt-4 font-montserrat text-4xl font-bold">{offerPrice(tier, billing)}</p>
          <p className="mt-1 text-sm text-muted-foreground">{billing === 'annual' ? 'per year' : 'per month'}</p>
          <p className="mt-5 text-sm font-semibold">{MARKUS_OFFER[tier].line}</p>
          <ul className="mb-8 mt-6 flex-1 space-y-3 text-sm text-muted-foreground">{MARKUS_OFFER[tier].features.map(feature => <li key={feature} className="flex items-start gap-2.5"><Check aria-hidden="true" className="mt-0.5 h-4 w-4 shrink-0 text-secondary" />{feature}</li>)}</ul>
          <JoinButton tier={tier} billing={billing} />
        </article>)}
        <article aria-label="Invite Only plan" className="flex flex-col rounded-3xl border border-border bg-card/50 p-6 sm:p-8">
          <span className="mb-4 w-fit rounded-full border border-accent/40 bg-accent/10 px-3 py-1 text-xs font-semibold text-accent">By application</span>
          <h3 className="font-montserrat text-xl font-bold">{MARKUS_INVITE_ONLY.name}</h3>
          <p className="mt-5 font-montserrat text-2xl font-semibold leading-snug">{MARKUS_INVITE_ONLY.line}</p>
          <ul className="mb-8 mt-6 flex-1 space-y-3 text-sm text-muted-foreground">{MARKUS_INVITE_ONLY.features.map(feature => <li key={feature} className="flex items-start gap-2.5"><Check aria-hidden="true" className="mt-0.5 h-4 w-4 shrink-0 text-secondary" />{feature}</li>)}</ul>
          <JoinButton tier="private" billing={billing} />
        </article>
      </div>
      <h2 className="mt-16 text-center font-montserrat text-2xl font-bold sm:text-3xl">How does Markus AI compare?</h2>
      <p className="mx-auto mb-7 mt-3 max-w-2xl text-center text-sm text-muted-foreground">General AI can answer trust and money questions, analyze files and offer voice conversations. Markus AI brings Markus's teaching method, your family office records and member support together in one place.</p>
      <p className="mx-auto mb-7 max-w-2xl text-center text-xs text-muted-foreground">General AI checkmarks reflect capabilities available in some AI tools, not every service or plan. Bookkeeping, reconciliation, reporting and tax strategy include AI guidance and analysis. Voice guidance does not automatically reconcile accounts. Tax guidance does not replace your CPA.</p>
      <div className="hidden max-h-[650px] overflow-y-auto rounded-2xl border border-border md:block">
        <table className="w-full table-fixed text-sm">
          <caption className="sr-only">Compare General AI, Plus, Pro and Invite Only</caption>
          <thead className="sticky top-0 z-10 bg-background"><tr><th scope="col" className="w-[28%] p-5 text-left">Feature</th>{columns.map(name => <th key={name} scope="col" className={`p-5 ${name === 'Pro' ? 'bg-secondary/15 text-secondary' : ''}`}>{name}</th>)}</tr></thead>
          <tbody>{MARKUS_COMPARISON.map(row => <tr key={row[0]} className="border-t border-border"><th scope="row" className="p-4 text-left font-medium">{row[0]}</th>{row.slice(1).map((value, i) => <td key={i} className={`p-4 text-center text-muted-foreground ${i === 2 ? 'bg-secondary/10' : ''}`}><Cell value={value} /></td>)}</tr>)}</tbody>
          <tfoot><tr className="border-t border-border"><th scope="row" className="p-4 text-left">Get started</th><td />{(['plus', 'pro', 'private'] as const).map(tier => <td key={tier} className={`p-3 ${tier === 'pro' ? 'bg-secondary/10' : ''}`}><JoinButton tier={tier} billing={billing} /></td>)}</tr></tfoot>
        </table>
      </div>
      <div className="md:hidden">
        <div role="tablist" aria-label="Compare plans" className="mb-4 grid grid-cols-4 gap-1 rounded-xl border border-border bg-card/60 p-1">{columns.map((name, i) => <button key={name} id={`compare-tab-${i}`} role="tab" aria-selected={mobilePlan === i} aria-controls="mobile-comparison" tabIndex={mobilePlan === i ? 0 : -1} onKeyDown={event => { if (['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(event.key)) { event.preventDefault(); const next = event.key === 'Home' ? 0 : event.key === 'End' ? 3 : (i + (event.key === 'ArrowRight' ? 1 : 3)) % 4; setMobilePlan(next); document.getElementById(`compare-tab-${next}`)?.focus() } }} onClick={() => setMobilePlan(i)} className={`rounded-lg px-1 py-2.5 text-xs font-semibold ${mobilePlan === i ? gold : 'text-muted-foreground'}`}>{name}</button>)}</div>
        <div role="tabpanel" id="mobile-comparison" aria-labelledby={`compare-tab-${mobilePlan}`} className="overflow-hidden rounded-2xl border border-border">
          <table className="w-full table-fixed text-sm"><thead><tr className="bg-card"><th scope="col" className="w-[56%] p-4 text-left">Feature</th><th scope="col" className={`p-4 ${mobilePlan === 2 ? 'text-secondary' : ''}`}>{columns[mobilePlan]}</th></tr></thead><tbody>{MARKUS_COMPARISON.map(row => <tr key={row[0]} className="border-t border-border"><th scope="row" className="p-4 text-left font-medium">{row[0]}</th><td className={`p-3 text-center text-muted-foreground ${mobilePlan === 2 ? 'bg-secondary/10' : ''}`}><Cell value={row[mobilePlan + 1]} /></td></tr>)}</tbody></table>
          {mobilePlan !== 0 && <div className="border-t border-border p-4"><JoinButton tier={(['plus', 'pro', 'private'] as const)[mobilePlan - 1]} billing={billing} /></div>}
        </div>
      </div>
    </div>
  </section>
}
