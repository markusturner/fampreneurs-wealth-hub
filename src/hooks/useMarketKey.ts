import { useQuery, useQueryClient } from '@tanstack/react-query'
import { useAuth } from '@/contexts/AuthContext'
import { marketKeyRequest } from '@/lib/boardroom-server'

/** Whether this member saved a Finnhub key. The key itself never comes back to the page. */
export function useMarketKey(enabled = true) {
  const { user } = useAuth()
  const queryClient = useQueryClient()
  const queryKey = ['market-key', user?.id]
  const status = useQuery({
    queryKey, enabled: enabled && Boolean(user?.id), staleTime: Infinity, retry: 1,
    queryFn: () => marketKeyRequest(user!.id, { action: 'status' }),
  })
  const send = async (body: Parameters<typeof marketKeyRequest>[1]) => {
    const saved = await marketKeyRequest(user!.id, body)
    queryClient.setQueryData(queryKey, saved)
  }
  return {
    saved: status.data, loading: status.isLoading, error: status.error as Error | null, retry: () => { void status.refetch() },
    save: (key: string) => send({ action: 'save', api_key: key }), remove: () => send({ action: 'remove' }),
  }
}
