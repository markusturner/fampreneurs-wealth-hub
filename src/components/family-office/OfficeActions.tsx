import { useState } from 'react'
import { ArrowRight, CheckCircle2 } from 'lucide-react'
import { useOffice } from './OfficeContext'
import { inBooks, officeActions } from '@/lib/family-office'
import { Button } from '@/components/ui/button'
import { ActionChecklistItem } from './ActionChecklistItem'
import { GettingStartedChecklist } from '@/pages/MarkusGettingStarted'
import { cn } from '@/lib/utils'

export function OfficeActions() {
  const { store, books, open } = useOffice()
  const [view, setView] = useState<'To do' | 'Done'>('To do')
  const state = store.records.find(record => record.kind === 'office-actions')
  const done: Record<string, any> = state?.data.done || {}
  const accounts = inBooks(store.accounts, books)
  const transactions = inBooks(store.transactions, books)
  const tasks = officeActions(accounts, transactions, store.records)
  const visible = view === 'Done' ? Object.values(done) : tasks.filter(task => !done[task.id])

  const toggle = (task: any) => {
    const next = { ...done }
    if (done[task.id]) delete next[task.id]
    else next[task.id] = task
    void store.saveRecord('office-actions', { done: next }, state)
  }

  return (
    <div className="space-y-8">
      <GettingStartedChecklist />
      <section aria-label="Actions" className="space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-lg font-semibold">Actions <span className="text-muted-foreground">({tasks.filter(task => !done[task.id]).length})</span></h2>
          <div className="inline-flex rounded-full border border-border bg-card p-1" aria-label="Action progress">
            {(['To do', 'Done'] as const).map(option => (
              <Button key={option} variant="ghost" size="sm" onClick={() => setView(option)} aria-pressed={view === option}
                className={cn('rounded-full', view === option && 'bg-secondary text-secondary-foreground hover:bg-secondary/90')}>{option}</Button>
            ))}
          </div>
        </div>
        <ol className="space-y-3">
          {visible.map((task: any) => (
            <ActionChecklistItem key={task.id} title={task.title} detail={task.detail} checked={!!done[task.id]}
              disabled={store.demo} onToggle={() => toggle(task)} label={done[task.id] ? 'Completed action' : 'Next action'}
              action={<Button variant="outline" size="sm" onClick={() => open(task.target, task.tab, task.section)}>
                {done[task.id] ? 'Review' : task.button}<ArrowRight className="h-4 w-4" />
              </Button>} />
          ))}
        </ol>
        {!visible.length && <p className="surface-card rounded-lg border border-border bg-card p-5 text-sm text-muted-foreground">{view === 'Done' ? 'No completed tasks yet.' : 'Nothing needs attention.'}</p>}
        <div className="space-y-2 text-sm text-muted-foreground">
          {transactions.length > 0 && transactions.every(transaction => transaction.category !== 'Uncategorized') && <p className="flex gap-2"><CheckCircle2 className="h-4 w-4 text-accent" />Every transaction is categorized</p>}
          {store.connections.some(connection => connection.connected) && <p className="flex gap-2"><CheckCircle2 className="h-4 w-4 text-accent" />Bank feed connected</p>}
        </div>
      </section>
    </div>
  )
}
