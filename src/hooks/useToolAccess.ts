import { useQuery } from '@tanstack/react-query'
import { useAuth } from '@/contexts/AuthContext'
import { supabase } from '@/integrations/supabase/client'
import { BOARDROOM_TOOLS, type BoardroomTool } from '@/lib/boardroom-tools'

/** Which Boardroom tools this person can open. The database and server check again on every save. */
export function useBoardroomAccess() {
  const { user } = useAuth()
  return useQuery({
    queryKey: ['tool-access', user?.id],
    enabled: Boolean(user?.id),
    staleTime: 60_000,
    retry: 1,
    queryFn: async () => {
      const checks = await Promise.all(BOARDROOM_TOOLS.map(({ tool }) => supabase.rpc('has_tool_access' as any, { _user_id: user!.id, _tool: tool } as any)))
      const failed = checks.find(check => check.error)
      if (failed) throw failed.error
      return BOARDROOM_TOOLS.filter((_, i) => (checks[i].data as unknown) === true).map(t => t.tool) as BoardroomTool[]
    },
  })
}

/** Menu entries for the tools this person can open. */
export function useBoardroomMenu() {
  const { data } = useBoardroomAccess()
  return BOARDROOM_TOOLS.filter(t => data?.includes(t.tool))
}
