import { PageTutorial } from '@/components/tutorials/PageTutorial'
import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { ArrowRight, CheckCircle2 } from 'lucide-react'
import { useOffice } from './OfficeContext'
import { inBooks } from '@/lib/family-office'
import { Button } from '@/components/ui/button'
import { Progress } from '@/components/ui/progress'
import { ActionChecklistItem } from './ActionChecklistItem'
import { useAuth } from '@/contexts/AuthContext'
import { useMarkusPlan } from '@/hooks/useMarkusPlan'
import {
  ACTIONS_UPDATED_EVENT,
  buildUnifiedActions,
  gettingStartedStorageKey,
  readLegacyGettingStartedDone,
  type UnifiedActionItem,
} from '@/lib/unified-actions'

const GOOGLE_PLAY_URL = 'https://play.google.com/store/search?q=TruHeirs&c=apps'
import { cn } from '@/lib/utils'
import { useSubscription } from '@/hooks/useSubscription'
import { useIsAdminOrOwner } from '@/hooks/useIsAdminOrOwner'
import { isMarkusMemberProgram } from '@/lib/markus-member'
import { COMMUNITY_OPTIONS, communityAccess } from '@/lib/software-navigation'

export function OfficeActions() {
  const { user, profile } = useAuth()
  const markusPlan = useMarkusPlan()
  const { subscriptionStatus } = useSubscription()
  const { isAdminOrOwner } = useIsAdminOrOwner()
  // Members are sent to their own community; owners, admins and Markus AI members keep the default step.
  const memberCommunity = (() => {
    if (isAdminOrOwner || isMarkusMemberProgram(profile?.program_name)) return undefined
    const { primaryCode, primaryHref } = communityAccess(profile?.program_name, subscriptionStatus.programs || [], false)
    const label = COMMUNITY_OPTIONS.find(c => c.code === primaryCode)?.label || 'your'
    return { label, href: primaryHref }
  })()
  const { store, books, open } = useOffice()
  const [view, setView] = useState<'To do' | 'Done'>('To do')
  const [legacyDone, setLegacyDone] = useState<string[]>([])

  useEffect(() => {
    setLegacyDone(readLegacyGettingStartedDone(user?.id))
  }, [user?.id])

  const state = store.records.find((record) => record.kind === 'office-actions')
  const doneMap: Record<string, any> = state?.data.done || {}
  const accounts = inBooks(store.accounts, books)
  const transactions = inBooks(store.transactions, books)
  const { all, todo, done, openTotal } = buildUnifiedActions({
    accounts,
    transactions,
    records: store.records,
    doneMap,
    legacyGettingStartedDone: legacyDone,
    community: memberCommunity,
    markusPlan,
  })
  const visible = view === 'Done' ? done : todo
  const totalCount = all.length || 1

  const toggle = async (item: UnifiedActionItem) => {
    const nextDoneMap = { ...doneMap }
    if (item.done) delete nextDoneMap[item.id]
    else nextDoneMap[item.id] = { id: item.id, title: item.title, detail: item.detail, button: item.actionLabel, href: item.href, target: item.target, tab: item.tab, section: item.section }

    if (item.stepKey) {
      const nextLegacy = item.done ? legacyDone.filter((k) => k !== item.stepKey) : Array.from(new Set([...legacyDone, item.stepKey]))
      setLegacyDone(nextLegacy)
      try { localStorage.setItem(gettingStartedStorageKey(user?.id), JSON.stringify(nextLegacy)) } catch { /* ignore */ }
    }

    if (!store.demo) {
      await store.saveRecord('office-actions', { done: nextDoneMap }, state)
    }
    window.dispatchEvent(new Event(ACTIONS_UPDATED_EVENT))
  }

  return (
    <section aria-label="Actions" className="space-y-3">
      <PageTutorial topic="actions" />
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-lg font-semibold">
          Actions <span className="text-muted-foreground">({todo.length})</span>
        </h2>
        <div className="inline-flex rounded-full border border-border bg-card p-1" aria-label="Action progress">
          {(['To do', 'Done'] as const).map((option) => (
            <Button key={option} variant="ghost" size="sm" onClick={() => setView(option)} aria-pressed={view === option}
              className={cn('rounded-full', view === option && 'bg-secondary text-secondary-foreground hover:bg-secondary/90')}>{option}</Button>
          ))}
        </div>
      </div>

      <div className="surface-card rounded-lg border border-border bg-card px-4 py-3">
        <div className="flex items-center justify-between text-sm font-medium">
          <span>Your progress</span>
          <span className="text-muted-foreground">{done.length} of {all.length} done</span>
        </div>
        <Progress value={(done.length / totalCount) * 100} className="mt-2 h-2" />
        {view === 'To do' && openTotal > todo.length && (
          <p className="mt-2 text-xs text-muted-foreground">Showing your first {todo.length} steps. More appear as you finish these.</p>
        )}
      </div>

      <ol className="space-y-2">
        {visible.map((item, i) => (
          <ActionChecklistItem
            key={item.id}
            title={item.title}
            detail={item.detail}
            checked={item.done}
            disabled={store.demo && item.source === 'office'}
            onToggle={() => void toggle(item)}
            label={item.done ? 'Completed' : `Step ${i + 1}`}
            action={
              item.id === 'gs:apps' ? (
                <div className="flex flex-wrap gap-2">
                  <Button asChild variant="outline" size="sm"><a href={item.href} target="_blank" rel="noopener noreferrer">App Store<ArrowRight className="h-4 w-4" /></a></Button>
                  <Button asChild variant="outline" size="sm"><a href={GOOGLE_PLAY_URL} target="_blank" rel="noopener noreferrer">Google Play<ArrowRight className="h-4 w-4" /></a></Button>
                </div>
              ) : item.href?.startsWith('https://') ? (
                <Button asChild variant="outline" size="sm">
                  <a href={item.href} target="_blank" rel="noopener noreferrer">{item.done ? 'Review' : item.actionLabel}<ArrowRight className="h-4 w-4" /></a>
                </Button>
              ) : item.href ? (
                <Button asChild variant="outline" size="sm">
                  <Link to={item.href}>{item.done ? 'Review' : item.actionLabel}<ArrowRight className="h-4 w-4" /></Link>
                </Button>
              ) : (
                <Button variant="outline" size="sm" onClick={() => item.target && open(item.target, item.tab, item.section)}>
                  {item.done ? 'Review' : item.actionLabel}<ArrowRight className="h-4 w-4" />
                </Button>
              )
            }
          />
        ))}
      </ol>

      {!visible.length && (
        <p className="surface-card rounded-lg border border-border bg-card p-5 text-sm text-muted-foreground">
          {view === 'Done' ? 'No completed actions yet.' : 'You are all caught up.'}
        </p>
      )}

      <div className="space-y-2 text-sm text-muted-foreground">
        {transactions.length > 0 && transactions.every((transaction) => transaction.category !== 'Uncategorized') && <p className="flex gap-2"><CheckCircle2 className="h-4 w-4 text-accent" />Every transaction is categorized</p>}
        {store.connections.some((connection) => connection.connected) && <p className="flex gap-2"><CheckCircle2 className="h-4 w-4 text-accent" />Bank feed connected</p>}
      </div>
    </section>
  )
}
