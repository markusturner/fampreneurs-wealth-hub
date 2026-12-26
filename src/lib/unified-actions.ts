import { officeActions, type OfficeAction } from '@/lib/family-office'
import { MARKUS_GETTING_STARTED_STEPS } from '@/lib/markus-member'
import { PLUS_HIDDEN_STEPS, type MarkusPlanTier } from '@/lib/markus-plan'
import type { BankingAccount, BankingRecord, BankingTransaction } from '@/lib/banking'

export const MAX_PRIORITY_ACTIONS = 5
export const ACTIONS_UPDATED_EVENT = 'truheirs:actions-updated'

export type UnifiedActionItem = {
  id: string
  title: string
  detail: string
  actionLabel: string
  href?: string
  target?: OfficeAction['target']
  tab?: string
  section?: string
  done: boolean
  source: 'getting-started' | 'office'
  stepKey?: string
}

export function gettingStartedStorageKey(userId?: string) {
  return `markus-getting-started:${userId ?? 'guest'}`
}

export function readLegacyGettingStartedDone(userId?: string): string[] {
  if (typeof window === 'undefined') return []
  try {
    const parsed = JSON.parse(localStorage.getItem(gettingStartedStorageKey(userId)) || '[]')
    return Array.isArray(parsed) ? parsed.map(String) : []
  } catch {
    return []
  }
}

export function buildUnifiedActions(params: {
  accounts: BankingAccount[]
  transactions: BankingTransaction[]
  records: BankingRecord[]
  doneMap?: Record<string, unknown>
  legacyGettingStartedDone?: string[]
  now?: Date
  community?: { label: string; href: string }
  markusPlan?: MarkusPlanTier | null
}): {
  all: UnifiedActionItem[]
  todo: UnifiedActionItem[]
  openTotal: number
  done: UnifiedActionItem[]
  badgeCount: number
} {
  const doneMap = params.doneMap || {}
  const legacyDone = new Set(params.legacyGettingStartedDone || [])

  // Merge Getting Started and Family Office actions into one unified list (deduping overlapping course step).
  const gettingStartedItems: UnifiedActionItem[] = MARKUS_GETTING_STARTED_STEPS.filter((step) => params.markusPlan !== 'plus' || !PLUS_HIDDEN_STEPS.includes(step.key)).map((step) => {
    const id = `gs:${step.key}`
    return {
      id,
      title: step.title,
      detail: step.key === 'community' && params.community ? `Say hello to other members in ${params.community.label} community.` : step.body,
      actionLabel: step.action,
      href: step.key === 'community' && params.community ? params.community.href : step.href,
      done: Boolean(doneMap[id]) || legacyDone.has(step.key),
      source: 'getting-started',
      stepKey: step.key,
    }
  })

  const officeItems: UnifiedActionItem[] = officeActions(
    params.accounts,
    params.transactions,
    params.records,
    params.now,
  )
    .filter((task) => task.id !== 'courses')
    .map((task) => ({
      id: task.id,
      title: task.title,
      detail: task.detail,
      actionLabel: task.button,
      target: task.target,
      tab: task.tab,
      section: task.section,
      done: Boolean(doneMap[task.id]),
      source: 'office',
    }))

  // Keep any previously completed custom/older office tasks in Done
  const knownIds = new Set([...gettingStartedItems, ...officeItems].map((i) => i.id))
  const archivedDone: UnifiedActionItem[] = Object.entries(doneMap)
    .filter(([id, val]) => !knownIds.has(id) && val && typeof val === 'object' && 'title' in (val as Record<string, unknown>))
    .map(([id, val]) => {
      const raw = val as Record<string, any>
      return {
        id,
        title: String(raw.title || 'Completed action'),
        detail: String(raw.detail || ''),
        actionLabel: String(raw.button || raw.actionLabel || 'Review'),
        href: raw.href,
        target: raw.target,
        tab: raw.tab,
        section: raw.section,
        done: true,
        source: 'office',
      }
    })

  const all = [...gettingStartedItems, ...officeItems, ...archivedDone]
  const openAll = all.filter((item) => !item.done)
  const todo = openAll.slice(0, MAX_PRIORITY_ACTIONS)
  const done = all.filter((item) => item.done)

  return {
    all,
    todo,
    openTotal: openAll.length,
    done,
    badgeCount: todo.length,
  }
}