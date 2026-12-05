import { test, expect } from 'bun:test'
import { invokeAuthenticatedFunction } from '../src/lib/authenticated-function'

function fixture(firstStatus?: number, refreshFails = false) {
  const headers: string[] = []
  let refreshCount = 0
  const session = { access_token: 'sample-old', expires_at: Date.now() / 1000 + 3600, user: { id: 'member' } }
  const client = {
    auth: {
      getSession: async () => ({ data: { session } }),
      refreshSession: async () => { refreshCount++; return { data: { session: refreshFails ? null : { ...session, access_token: 'sample-new' } }, error: refreshFails ? new Error('rejected') : null } },
    },
    functions: { invoke: async (_name: string, options: { headers: Record<string, string> }) => {
      headers.push(options.headers.Authorization)
      return headers.length === 1 && firstStatus ? { data: null, error: { context: { status: firstStatus } } } : { data: { connections: [] }, error: null }
    } },
  }
  return { client, headers, refreshCount: () => refreshCount }
}
test('banking sends the signed-in user token explicitly', async () => {
  const f = fixture(); await invokeAuthenticatedFunction(f.client, 'member', 'ai-chat', { action: 'status' })
  expect(f.headers).toEqual(['Bearer sample-old'])
  expect(f.refreshCount()).toBe(0)
})
test('a rejected token is refreshed and retried once', async () => {
  const f = fixture(401); const result = await invokeAuthenticatedFunction(f.client, 'member', 'ai-chat', { action: 'status' })
  expect(f.headers).toEqual(['Bearer sample-old', 'Bearer sample-new'])
  expect(f.refreshCount()).toBe(1)
  expect(result.data).toEqual({ connections: [] })
})
test('revoked sessions do not fall back to public credentials', async () => {
  const f = fixture(401, true)
  await expect(invokeAuthenticatedFunction(f.client, 'member', 'ai-chat', {})).rejects.toThrow('sign-in could not be verified')
  expect(f.headers).toEqual(['Bearer sample-old'])
})
test('a different account cannot connect using a stale user identity', async () => {
  const f = fixture()
  await expect(invokeAuthenticatedFunction(f.client, 'other-member', 'ai-chat', {})).rejects.toThrow('sign-in could not be verified')
  expect(f.headers).toHaveLength(0)
})
test('non-authentication failures are never retried', async () => {
  const f = fixture(400); await invokeAuthenticatedFunction(f.client, 'member', 'ai-chat', {})
  expect(f.headers).toHaveLength(1)
  expect(f.refreshCount()).toBe(0)
})
test('tokens near expiry refresh before sending private requests', async () => {
  const f = fixture()
  f.client.auth.getSession = async () => ({ data: { session: { access_token: 'sample-expired', expires_at: 1, user: { id: 'member' } } } })
  await invokeAuthenticatedFunction(f.client, 'member', 'ai-chat', {})
  expect(f.headers).toEqual(['Bearer sample-new'])
})
test('a second unauthorized response stops after one refresh', async () => {
  const f = fixture()
  let calls = 0
  f.client.functions.invoke = async () => { calls++; return { data: null, error: { context: { status: 401 } } } }
  const result = await invokeAuthenticatedFunction(f.client, 'member', 'ai-chat', {})
  expect(result.error.context.status).toBe(401)
  expect(calls).toBe(2)
  expect(f.refreshCount()).toBe(1)
})
test('concurrent bank status requests share token refresh', async () => {
  const f = fixture()
  let refreshCount = 0
  f.client.auth.getSession = async () => ({ data: { session: { access_token: 'sample-old', expires_at: 1, user: { id: 'member' } } } })
  f.client.auth.refreshSession = async () => {
    refreshCount++
    await new Promise(resolve => setTimeout(resolve, 5))
    return { data: { session: { access_token: 'sample-new', expires_at: Date.now() / 1000 + 3600, user: { id: 'member' } } }, error: null }
  }
  await Promise.all([invokeAuthenticatedFunction(f.client, 'member', 'ai-chat', {}), invokeAuthenticatedFunction(f.client, 'member', 'ai-chat', {})])
  expect(refreshCount).toBe(1)
  expect(f.headers).toEqual(['Bearer sample-new', 'Bearer sample-new'])
})