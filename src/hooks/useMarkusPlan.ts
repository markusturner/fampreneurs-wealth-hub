import { useQuery } from '@tanstack/react-query'
import { useAuth } from '@/contexts/AuthContext'
import { supabase } from '@/integrations/supabase/client'
import { isMarkusMemberProgram } from '@/lib/markus-member'
import { markusPlanTier, type MarkusPlanTier } from '@/lib/markus-plan'

// The signed-in Markus-only member's plan. The server and database enforce the same limits.
export function useMarkusPlan(): MarkusPlanTier | null {
  const { user, profile } = useAuth()
  const enabled = Boolean(user?.id) && isMarkusMemberProgram(profile?.program_name)
  const { data } = useQuery({
    queryKey: ['markus-plan', user?.id],
    enabled,
    staleTime: 5 * 60 * 1000,
    queryFn: async () => {
      const { data, error } = await supabase.from('subscribers').select('subscription_tier').eq('user_id', user!.id).order('updated_at', { ascending: false }).limit(1).maybeSingle()
      if (error) throw error
      return markusPlanTier(data?.subscription_tier)
    },
  })
  return enabled ? data ?? null : null
}
