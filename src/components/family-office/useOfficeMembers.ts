import { useEffect } from 'react'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { supabase } from '@/integrations/supabase/client'
import { DEMO_FAMILY_MEMBERS, DEMO_OFFICE_MEMBERS } from '@/lib/dfo-demo'

export function useOfficeMembers(userId: string | undefined, demo: boolean) {
  const client = useQueryClient()
  const key = ['office-family-members', userId]
  const query = useQuery({
    queryKey: key,
    enabled: Boolean(userId) && !demo,
    queryFn: async () => {
      if (!userId) return []
      const { data, error } = await supabase.from('family_members').select('*')
        .eq('added_by', userId).order('created_at', { ascending: true })
      if (error) throw error
      return data || []
    },
  })
  useEffect(() => {
    if (!userId || demo) return
    const refresh = () => { void client.invalidateQueries({ queryKey: ['office-family-members', userId] }) }
    const channel = supabase.channel(`office-members-${userId}-${crypto.randomUUID()}`)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'family_members', filter: `added_by=eq.${userId}` }, refresh)
      .subscribe()
    window.addEventListener('familyMemberAdded', refresh)
    return () => {
      window.removeEventListener('familyMemberAdded', refresh)
      void supabase.removeChannel(channel)
    }
  }, [userId, demo, client])
  return {
    members: demo ? [...DEMO_FAMILY_MEMBERS, ...DEMO_OFFICE_MEMBERS] : query.data || [],
    loading: !demo && query.isLoading && Boolean(userId),
    error: !demo && query.error ? 'Family members could not be loaded.' : '',
    refresh: query.refetch,
  }
}