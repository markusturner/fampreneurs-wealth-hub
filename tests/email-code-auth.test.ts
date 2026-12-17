import { expect, test } from 'bun:test'
import { emailCodeErrorMessage, isCompleteEmailCode, normalizeEmailCode, normalizeLoginEmail, requestEmailCode, requestEmailCodes, verifyEmailCode, type EmailCodeAuthClient } from '../src/lib/email-code-auth'

function fixture() {
  const calls: { signIn?: any; verify?: any } = {}
  const client: EmailCodeAuthClient = {
    auth: {
      signInWithOtp: async (options) => { calls.signIn = options; return { data: {}, error: null } },
      verifyOtp: async (options) => { calls.verify = options; return { data: { user: { id: 'member' } }, error: null } },
    },
  }
  return { client, calls }
}

test('email sign-in normalizes the address and never creates a new account', async () => {
  const { client, calls } = fixture()
  await requestEmailCode(client, '  MEMBER@Example.COM ')
  expect(calls.signIn).toEqual({ email: 'member@example.com', options: { shouldCreateUser: false } })
})

test('resending a member code sends OTP requests without resetting a password or ending sessions', async () => {
  const sent: unknown[] = []
  let passwordResets = 0
  let signOuts = 0
  const client = {
    auth: {
      signInWithOtp: async (options: unknown) => { sent.push(options); return { data: {}, error: null } },
      verifyOtp: async () => ({ data: {}, error: null }),
      updateUser: async () => { passwordResets++; return { data: {}, error: null } },
      signOut: async () => { signOuts++; return { error: null } },
    },
  }
  await requestEmailCode(client, ' MEMBER@example.com ')
  await requestEmailCode(client, ' MEMBER@example.com ')
  expect(sent).toEqual(Array(2).fill({ email: 'member@example.com', options: { shouldCreateUser: false } }))
  expect(passwordResets).toBe(0)
  expect(signOuts).toBe(0)
})

test('linked-account resend tries every unique email even when one request fails', async () => {
  const sent: string[] = []
  const client: EmailCodeAuthClient = {
    auth: {
      signInWithOtp: async ({ email }) => {
        sent.push(email)
        return email === 'first@example.com'
          ? { data: {}, error: { message: 'Temporary email failure' } }
          : { data: {}, error: null }
      },
      verifyOtp: async () => ({ data: {}, error: null }),
    },
  }
  const results = await requestEmailCodes(client, [
    'First@example.com',
    'second@example.com',
    'first@example.com',
  ])
  expect(sent).toEqual(['first@example.com', 'second@example.com'])
  expect(results.map((result) => result.error?.message ?? null)).toEqual(['Temporary email failure', null])
})

test('email code accepts six digits and removes spaces or pasted punctuation', async () => {
  const { client, calls } = fixture()
  await verifyEmailCode(client, ' MEMBER@example.com ', '123-456')
  expect(calls.verify).toEqual({ email: 'member@example.com', token: '123456', type: 'email' })
  expect(normalizeEmailCode('12ab3456789')).toBe('123456')
  expect(isCompleteEmailCode('123456')).toBe(true)
})

test('incomplete email codes never reach the auth service', async () => {
  const { client, calls } = fixture()
  await expect(verifyEmailCode(client, 'member@example.com', '12345')).rejects.toThrow('6-digit')
  expect(calls.verify).toBeUndefined()
  expect(isCompleteEmailCode('12345')).toBe(false)
})

test('rejected code guidance does not label network failures as an expired code', () => {
  expect(emailCodeErrorMessage({ code: 'otp_expired', message: 'token has expired or is invalid' })).toContain('Send a new code')
  expect(emailCodeErrorMessage({ message: 'Failed to fetch' })).toBe('Failed to fetch')
})
