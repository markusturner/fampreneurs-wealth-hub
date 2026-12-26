import { useEffect, useState } from 'react'
import { supabase } from '@/integrations/supabase/client'
import { useAuth } from '@/contexts/AuthContext'
import type { CommunityGroupSummary } from '@/lib/community-groups'

// RLS limits this list to public groups, staff, and the member's joined groups.
export function useCommunityGroups() {
  const { user } = useAuth()
  const [groups, setGroups] = useState<CommunityGroupSummary[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    let active = true
    if (!user?.id) {
      setGroups([])
      setLoading(false)
      return () => { active = false }
    }

    setLoading(true)
    supabase
      .from('community_groups')
      .select('id, name, description, image_url, order_index')
      .order('order_index', { ascending: true })
      .order('name', { ascending: true })
      .then(({ data, error }) => {
        if (!active) return
        if (error) {
          console.error('Error loading community groups:', error)
          setGroups([])
        } else {
          setGroups((data || []) as CommunityGroupSummary[])
        }
        setLoading(false)
      })

    return () => { active = false }
  }, [user?.id])

  return { groups, loading }
}
