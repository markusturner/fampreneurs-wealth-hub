import { useCallback, useRef, useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { useAutosave } from '@/hooks/useAutosave'
import { supabase } from '@/integrations/supabase/client'
import type { Notes, Prices, TradeEvent } from '@/lib/trade-journal/engine'
import { fromRow, JOURNAL_COLUMNS, loadAllRows, toRow, type JournalData, type JournalRow } from '@/lib/trade-journal/storage'

const SAVE_FAILED = 'We couldn\u2019t save that, so nothing changed. Check your internet and try again.'

/** Loads one member's whole journal. A failed load is an error, never an empty journal. */
export function useSavedJournal(userId: string | undefined) {
  return useQuery({
    queryKey: ['trade-journal', userId], enabled: Boolean(userId), staleTime: Infinity, gcTime: 0, retry: 1,
    queryFn: async (): Promise<JournalData> => {
      const [rows, state] = await Promise.all([
        loadAllRows<JournalRow>((from, to) => supabase.from('journal_events' as any).select(JOURNAL_COLUMNS).eq('user_id', userId!).order('seq').order('id').range(from, to) as any),
        supabase.from('journal_state' as any).select('prices, notes').eq('user_id', userId!).maybeSingle(),
      ])
      if (state.error) throw state.error
      const saved = state.data as { prices?: Prices; notes?: Notes } | null
      return { events: rows.map(fromRow), prices: saved?.prices ?? {}, notes: saved?.notes ?? {} }
    },
  })
}

/** Trades are saved before they appear on the page. Prices and notes save as they're typed. */
export function useTradeJournal(userId: string, initial: JournalData) {
  const [data, setData] = useState(initial)
  const latest = useRef(initial)
  const put = useCallback((patch: Partial<JournalData>) => {
    latest.current = { ...latest.current, ...patch }
    setData(latest.current)
  }, [])
  const { saver, state } = useAutosave<Pick<JournalData, 'prices' | 'notes'>>(async value => {
    const { error } = await supabase.from('journal_state' as any).upsert({ user_id: userId, prices: value.prices, notes: value.notes, updated_at: new Date().toISOString() } as any)
    if (error) throw error
  })
  const updateState = (patch: Partial<Pick<JournalData, 'prices' | 'notes'>>) => {
    put(patch)
    saver.schedule({ prices: latest.current.prices, notes: latest.current.notes })
  }
  const check = (error: unknown) => {
    if (!error) return
    console.error('Journal save failed', error)
    throw new Error(SAVE_FAILED)
  }

  return {
    ...data, saveState: state, flush: saver.flush,
    getLatest: () => latest.current,
    async addEvents(events: TradeEvent[]) {
      if (!events.length) return
      const rows = events.map(e => ({ user_id: userId, ...toRow(e) }))
      // One request, so a trade and its matching share sale are saved together or not at all.
      const { error } = await supabase.from('journal_events' as any).upsert(rows as any, { onConflict: 'user_id,id', ignoreDuplicates: true })
      check(error)
      put({ events: [...latest.current.events, ...events] })
    },
    async removeEvents(ids: string[], noteId?: string) {
      const { error } = await supabase.from('journal_events' as any).delete().eq('user_id', userId).in('id', ids)
      check(error)
      const gone = new Set(ids)
      put({ events: latest.current.events.filter(e => !gone.has(e.id)) })
      if (noteId && latest.current.notes[noteId]) {
        const notes = { ...latest.current.notes }
        delete notes[noteId]
        updateState({ notes })
      }
    },
    async restore(backup: JournalData) {
      // Let any typing finish saving first, so an old note can't land on top of the backup.
      await saver.flush()
      const { error } = await supabase.rpc('replace_trade_journal' as any, { _events: backup.events.map(toRow), _prices: backup.prices, _notes: backup.notes } as any)
      if (error) {
        console.error('Journal restore failed', error)
        throw new Error('The backup couldn\u2019t be restored. Your journal hasn\u2019t changed.')
      }
      saver.discard()
      put(backup)
    },
    setNote: (id: string, text: string) => updateState({ notes: { ...latest.current.notes, [id]: text } }),
    setPrices: (changes: Record<string, { p: number; d: string } | null>) => {
      const prices = { ...latest.current.prices }
      for (const [sym, price] of Object.entries(changes)) { if (price) prices[sym] = price; else delete prices[sym] }
      updateState({ prices })
    },
  }
}

export type TradeJournalStore = ReturnType<typeof useTradeJournal>
