import { useState } from 'react'
import { Button } from '@/components/ui/button'
import { useAuth } from '@/contexts/AuthContext'
import { askBoardroomAi, type AiRequest } from '@/lib/boardroom-server'

interface AiExplanationProps { label: string; waiting: string; note: string; stillHere: string; request: () => AiRequest }

/** Asks AI about the facts on screen and shows the answer as plain text. */
export function AiExplanation({ label, waiting, note, stillHere, request }: AiExplanationProps) {
  const { user } = useAuth()
  const [busy, setBusy] = useState(false)
  const [answer, setAnswer] = useState('')
  const [problem, setProblem] = useState('')

  const ask = async () => {
    if (!user) return
    setBusy(true)
    setProblem('')
    try { setAnswer(await askBoardroomAi(user.id, request())) }
    catch (error) { setProblem(`${(error as Error).message} ${stillHere}`) }
    finally { setBusy(false) }
  }

  return (
    <div className="space-y-3">
      <Button type="button" variant="outline" onClick={ask} disabled={busy}>{label}</Button>
      <div role="status">
        {busy && <p className="text-sm text-muted-foreground">{waiting}</p>}
        {!busy && problem && <p className="text-sm text-destructive">{problem}</p>}
        {!busy && !problem && answer && (
          <div className="rounded-lg border border-border bg-muted/40 p-4">
            <p className="whitespace-pre-wrap break-words leading-relaxed">{answer}</p>
            <p className="mt-3 text-sm text-muted-foreground">{note}</p>
          </div>
        )}
      </div>
    </div>
  )
}
