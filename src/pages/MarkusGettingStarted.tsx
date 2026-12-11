import { useEffect, useState } from 'react'
import { Link, Navigate } from 'react-router-dom'
import { ArrowRight, Download } from 'lucide-react'
import { MARKUS_NAV_ICONS } from '@/components/markus/MarkusNav'
import { ActionChecklistItem } from '@/components/family-office/ActionChecklistItem'
import { Button } from '@/components/ui/button'
import { Progress } from '@/components/ui/progress'
import { useAuth } from '@/contexts/AuthContext'
import { MARKUS_GETTING_STARTED_STEPS } from '@/lib/markus-member'

const storageKey = (userId?: string) => `markus-getting-started:${userId ?? 'guest'}`

// Simple checklist that walks new members through each Markus AI tool.
export default function MarkusGettingStarted() {
  return <Navigate to="/dashboard?tab=office&view=actions" replace />
}

export function GettingStartedChecklist() {
  const { user } = useAuth()
  const [done, setDone] = useState<string[]>([])

  useEffect(() => {
    try { setDone(JSON.parse(localStorage.getItem(storageKey(user?.id)) || '[]')) } catch { setDone([]) }
  }, [user?.id])

  const toggle = (key: string) => {
    setDone((prev) => {
      const next = prev.includes(key) ? prev.filter((k) => k !== key) : [...prev, key]
      try { localStorage.setItem(storageKey(user?.id), JSON.stringify(next)) } catch { /* storage full or blocked */ }
      return next
    })
  }

  const total = MARKUS_GETTING_STARTED_STEPS.length
  const count = MARKUS_GETTING_STARTED_STEPS.filter((s) => done.includes(s.key)).length

  return (
    <section aria-label="Getting Started"><h2 className="mb-4 text-lg font-semibold">Getting Started</h2>
      <div className="surface-card rounded-lg border border-border bg-card p-5">
        <div className="flex items-center justify-between text-sm font-medium">
          <span>Your progress</span>
          <span className="text-muted-foreground">{count} of {total} done</span>
        </div>
        <Progress value={(count / total) * 100} className="mt-3 h-2" />
      </div>
      <ol className="mt-5 space-y-3">
        {MARKUS_GETTING_STARTED_STEPS.map((step, i) => {
          const Icon = step.key === 'apps' ? Download : MARKUS_NAV_ICONS[step.key]
          const checked = done.includes(step.key)
          return (
            <ActionChecklistItem key={step.key} title={step.title} detail={step.body} checked={checked}
              onToggle={() => toggle(step.key)} label={<><Icon className="h-3.5 w-3.5" />Step {i + 1}</>}
              action={<Button asChild variant="link" className="h-auto p-0 text-foreground whitespace-normal justify-start text-left">{step.href.startsWith('https://') ? <a href={step.href} target="_blank" rel="noopener noreferrer">{step.action}<ArrowRight className="h-4 w-4 shrink-0" /></a> : <Link to={step.href}>{step.action}<ArrowRight className="h-4 w-4 shrink-0" /></Link>}</Button>} />
          )
        })}
      </ol>
    </section>
  )
}
