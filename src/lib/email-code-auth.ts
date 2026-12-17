export type EmailCodeAuthClient = {
  auth: {
    signInWithOtp: (options: {
      email: string
      options: { shouldCreateUser: false }
    }) => Promise<{ data: any; error: { message: string } | null }>
    verifyOtp: (options: {
      email: string
      token: string
      type: 'email'
    }) => Promise<{ data: any; error: { message: string } | null }>
  }
}

export function normalizeLoginEmail(email: string): string {
  return email.trim().toLowerCase()
}

export function normalizeEmailCode(code: string): string {
  return code.replace(/\D/g, '').slice(0, 6)
}

export function isCompleteEmailCode(code: string): boolean {
  return /^\d{6}$/.test(code)
}

export function emailCodeErrorMessage(error: { message: string; code?: string }): string {
  if (error.code === 'otp_expired' || /token has expired or is invalid/i.test(error.message)) {
    return 'That code was rejected. Send a new code, then enter the code from the newest email. Do not request another code while entering it.'
  }
  return error.message || 'Unable to check your code. Please try again.'
}

export function requestEmailCode(client: EmailCodeAuthClient, email: string) {
  return client.auth.signInWithOtp({
    email: normalizeLoginEmail(email),
    options: { shouldCreateUser: false },
  })
}

export type EmailCodeRequestResult = {
  email: string
  error: { message: string } | null
}

// Try every address even when one request fails, and never send twice to the same email.
export async function requestEmailCodes(client: EmailCodeAuthClient, emails: string[]): Promise<EmailCodeRequestResult[]> {
  const uniqueEmails = Array.from(new Set(emails.map(normalizeLoginEmail).filter(Boolean)))
  const results: EmailCodeRequestResult[] = []
  for (const email of uniqueEmails) {
    try {
      const { error } = await requestEmailCode(client, email)
      results.push({ email, error })
    } catch (error) {
      results.push({
        email,
        error: { message: error instanceof Error ? error.message : 'Unable to send a sign-in code.' },
      })
    }
  }
  return results
}

export async function verifyEmailCode(client: EmailCodeAuthClient, email: string, code: string) {
  const token = normalizeEmailCode(code)
  if (!isCompleteEmailCode(token)) throw new Error('Enter the 6-digit code from your email.')
  return client.auth.verifyOtp({ email: normalizeLoginEmail(email), token, type: 'email' })
}
