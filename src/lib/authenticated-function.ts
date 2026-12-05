type FunctionSession = { access_token: string; expires_at?: number; user: { id: string } }
type SessionResult = { data: { session: FunctionSession | null }; error?: unknown }
type FunctionClient = {
  auth: { getSession: () => Promise<SessionResult>; refreshSession: () => Promise<SessionResult> }
  functions: { invoke: (name: string, options: { body: Record<string, unknown>; headers: Record<string, string> }) => Promise<{ data: any; error: any }> }
}
const refreshes = new WeakMap<FunctionClient['auth'], Promise<SessionResult>>()
function refresh(auth: FunctionClient['auth']) {
  const existing = refreshes.get(auth)
  if (existing) return existing
  const pending = auth.refreshSession().finally(() => refreshes.delete(auth))
  refreshes.set(auth, pending)
  return pending
}
function requiredSession(result: SessionResult, userId: string) {
  if (result.error || !result.data.session?.access_token || result.data.session.user.id !== userId) {
    throw new Error('Your sign-in could not be verified. Please sign in again before connecting accounts.')
  }
  return result.data.session
}

// Never let the SDK fall back to the public anon key for a private operation.
export async function invokeAuthenticatedFunction(client: FunctionClient, userId: string, name: string, body: Record<string, unknown>) {
  let session = requiredSession(await client.auth.getSession(), userId)
  if (session.expires_at && session.expires_at <= Date.now() / 1000 + 60) {
    session = requiredSession(await refresh(client.auth), userId)
  }
  const send = () => client.functions.invoke(name, { body, headers: { Authorization: `Bearer ${session.access_token}` } })
  let result = await send()
  if (result.error?.context?.status === 401) {
    session = requiredSession(await refresh(client.auth), userId)
    result = await send()
  }
  return result
}

// Existing bank screens expect an SDK-style result rather than a thrown error.
export async function invokeBankingFunction(client: FunctionClient, userId: string | undefined, name: string, options: { body: Record<string, unknown>; headers?: Record<string, string> }) {
  try {
    if (!userId) throw new Error('Please sign in before connecting accounts.')
    return await invokeAuthenticatedFunction(client, userId, name, options.body)
  } catch (error) {
    return { data: null, error }
  }
}