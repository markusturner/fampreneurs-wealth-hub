import { useCallback, useEffect, useRef, useState } from 'react'
import { supabase } from '@/integrations/supabase/client'
import { useAuth } from '@/contexts/AuthContext'
import { useMarkusPlan } from '@/hooks/useMarkusPlan'
import { useDfoDemo } from '@/lib/dfo-demo'
import { invokeAuthenticatedFunction } from '@/lib/authenticated-function'
import {
  ACTIONS_UPDATED_EVENT,
  buildUnifiedActions,
  readLegacyGettingStartedDone,
  type UnifiedActionItem,
} from '@/lib/unified-actions'
import type { BankingAccount, BankingRecord, BankingTransaction } from '@/lib/banking'

const ALERT_STORAGE_PREFIX = 'truheirs-action-alert:'

export function useActionItemsCount(enabled = true) {
  const { user, loading: authLoading } = useAuth()
  const markusPlan = useMarkusPlan()
  const planRef = useRef(markusPlan)
  planRef.current = markusPlan
  const demo = useDfoDemo()
  const [count, setCount] = useState(0)
  const [topItems, setTopItems] = useState<UnifiedActionItem[]>([])
  const notifiedKeyRef = useRef('')

  const refresh = useCallback(async () => {
    if (!enabled || !user?.id) {
      setCount(0)
      setTopItems([])
      return
    }
    try {
      const [accRes, recRes, txRes] = await Promise.all([
        supabase.from('connected_accounts').select('id,account_name,provider,owner_entity,last_sync,books').eq('user_id', user.id),
        supabase.from('dfo_records').select('id,kind,data').eq('user_id', user.id).in('kind', ['office-actions', 'office-document', 'office-weekly-check', 'reconciliation']),
        supabase.from('account_transactions').select('id,reviewed,category').eq('user_id', user.id).or('reviewed.eq.false,category.is.null,category.eq.Uncategorized').limit(50),
      ])
      const accounts = (accRes.data || []) as unknown as BankingAccount[]
      const records = (recRes.data || []) as unknown as BankingRecord[]
      const transactions = (txRes.data || []).map((t: any) => ({
        id: t.id,
        reviewed: Boolean(t.reviewed),
        category: t.category || 'Uncategorized',
      })) as unknown as BankingTransaction[]
      const state = records.find((r) => r.kind === 'office-actions')
      const doneMap = (state?.data?.done || {}) as Record<string, unknown>
      const result = buildUnifiedActions({
        accounts,
        transactions,
        records,
        doneMap,
        legacyGettingStartedDone: readLegacyGettingStartedDone(user.id),
        markusPlan: planRef.current,
      })
      setCount(result.badgeCount)
      setTopItems(result.todo)
    } catch {
      // Keep previous count if network fails
    }
  }, [enabled, user?.id])

  useEffect(() => {
    if (authLoading) return
    void refresh()
    const onUpdate = () => void refresh()
    window.addEventListener(ACTIONS_UPDATED_EVENT, onUpdate)
    return () => window.removeEventListener(ACTIONS_UPDATED_EVENT, onUpdate)
  }, [authLoading, refresh])

  // Trigger in-app notification + email once per day when the user has open action items
  useEffect(() => {
    if (!enabled || authLoading || demo || !user?.id || topItems.length === 0) return
    const today = new Date().toISOString().slice(0, 10)
    const fingerprint = topItems.map((i) => i.id).join(',')
    const key = `${ALERT_STORAGE_PREFIX}${user.id}:${today}:${fingerprint}`
    if (notifiedKeyRef.current === key) return
    try {
      if (localStorage.getItem(key) === '1') {
        notifiedKeyRef.current = key
        return
      }
    } catch { /* ignore */ }
    notifiedKeyRef.current = key
    try { localStorage.setItem(key, '1') } catch { /* ignore */ }
    void invokeAuthenticatedFunction(supabase, user.id, 'send-mass-notification', {
      mode: 'action_items_alert',
      items: topItems.map((i) => ({ id: i.id, title: i.title })),
    })
  }, [enabled, authLoading, demo, user?.id, topItems])

  return count
}