import { useState } from 'react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { useToast } from '@/hooks/use-toast'
import { useMarketKey } from '@/hooks/useMarketKey'
import { TextButton } from './BoardroomPage'

export function MarketKeyForm({ onSaved }: { onSaved?: () => void }) {
  const market = useMarketKey()
  const { toast } = useToast()
  const [key, setKey] = useState('')
  const [busy, setBusy] = useState(false)
  const [problem, setProblem] = useState('')

  const run = async (work: () => Promise<void>, done: string) => {
    setBusy(true)
    setProblem('')
    try { await work(); setKey(''); toast({ title: done }); return true }
    catch (error) { setProblem((error as Error).message); return false }
    finally { setBusy(false) }
  }

  return (
    <form className="space-y-3" onSubmit={async event => {
      event.preventDefault()
      if (await run(() => market.save(key.trim()), 'Key saved.')) onSaved?.()
    }}>
      {market.saved && <p className="font-medium">Your data key is saved. For your safety, we don&rsquo;t show it again.</p>}
      {market.error && <p role="alert" className="text-sm text-destructive">{market.error.message} <TextButton onClick={market.retry}>Try again</TextButton></p>}
      <div className="max-w-md space-y-2">
        <Label htmlFor="market-key">{market.saved ? 'New Finnhub API key' : 'Finnhub API key'}</Label>
        <Input id="market-key" type="password" autoComplete="off" required value={key} onChange={event => setKey(event.target.value)} />
      </div>
      {problem && <p role="alert" className="text-sm text-destructive">{problem}</p>}
      <div className="flex flex-wrap items-center gap-4">
        <Button type="submit" variant="secondary" disabled={busy || !key.trim()}>{market.saved ? 'Replace key' : 'Save key'}</Button>
        {market.saved && <TextButton disabled={busy} onClick={() => { void run(market.remove, 'Key removed.') }}>Remove key</TextButton>}
      </div>
    </form>
  )
}
