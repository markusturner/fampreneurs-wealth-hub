import { useEffect, useRef, useState } from 'react'
import { supabase } from '@/integrations/supabase/client'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Label } from '@/components/ui/label'
import { useToast } from '@/hooks/use-toast'
import { Loader2 } from 'lucide-react'
import { emailCodeErrorMessage, isCompleteEmailCode, normalizeEmailCode, requestEmailCode, verifyEmailCode } from '@/lib/email-code-auth'

export default function AuthFamily() {
  const [isLoading, setIsLoading] = useState(false)
  const [email, setEmail] = useState('')
  const [code, setCode] = useState('')
  const [codeSent, setCodeSent] = useState(false)
  const [codeError, setCodeError] = useState('')
  const requestInProgress = useRef(false)
  const [familySecretCode, setFamilySecretCode] = useState('')
  const { toast } = useToast()

  useEffect(() => {
    const checkUser = async () => {
      const { data: { session } } = await supabase.auth.getSession()
      if (session) window.location.href = '/welcome'
    }
    checkUser()
  }, [])

  const validateFamilyCode = async () => {
    try {
      const { data, error } = await supabase.functions.invoke('validate-family-code', {
        body: {
          code: familySecretCode.toUpperCase().trim(),
          ip_address: null,
          user_agent: navigator.userAgent,
        },
      })
      if (error || !data?.success) {
        toast({
          title: 'Invalid Family Code',
          description: data?.message || 'The family secret code is invalid or has expired.',
          variant: 'destructive',
        })
        return false
      }
      return true
    } catch {
      toast({ title: 'Code Validation Failed', description: 'Unable to validate family secret code. Please try again.', variant: 'destructive' })
      return false
    }
  }

  const sendCode = async () => {
    if (!await validateFamilyCode()) return false
    const { error } = await requestEmailCode(supabase, email)
    if (error) {
      toast({ title: 'Could not send code', description: error.message, variant: 'destructive' })
      return false
    }
    setCodeSent(true)
    setCode('')
    setCodeError('')
    toast({ title: 'Check your email', description: `We sent a 6-digit code to ${email.trim()}.` })
    return true
  }

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault()
    if (requestInProgress.current) return
    requestInProgress.current = true
    const submitter = (event.nativeEvent as SubmitEvent).submitter as HTMLButtonElement | null
    setIsLoading(true)
    try {
      if (!codeSent) {
        if (submitter?.value === 'existing-code') {
          if (await validateFamilyCode()) { setCodeSent(true); setCode(''); setCodeError('') }
          return
        }
        await sendCode()
        return
      }
      const { data, error } = await verifyEmailCode(supabase, email, code)
      if (error) {
        const description = emailCodeErrorMessage(error)
        setCodeError(description)
        setCode('')
        toast({ title: 'Code not accepted', description, variant: 'destructive' })
        return
      }
      if (data.user || data.session) {
        toast({ title: 'Welcome back!', description: 'Your email code was accepted.' })
        window.location.href = '/welcome'
      }
    } catch (error) {
      toast({ title: 'Something went wrong', description: error instanceof Error ? error.message : 'Please try again later.', variant: 'destructive' })
    } finally {
      requestInProgress.current = false
      setIsLoading(false)
    }
  }

  const resendCode = async () => {
    if (requestInProgress.current) return
    requestInProgress.current = true
    setIsLoading(true)
    try { await sendCode() } catch (error) {
      toast({ title: 'Could not resend code', description: error instanceof Error ? error.message : 'Please try again.', variant: 'destructive' })
    } finally { requestInProgress.current = false; setIsLoading(false) }
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-background via-background to-primary/5 flex items-center justify-center p-4">
      <Card className="w-full max-w-md shadow-soft relative">
        <CardHeader className="text-center">
          <div className="mx-auto w-20 h-20 rounded-full flex items-center justify-center mb-4">
            <img src="/lovable-uploads/cb7af8d2-0809-4d9d-8fa4-acfb507144de.png" alt="TruHeirs Logo" className="w-20 h-20 object-contain" />
          </div>
          <CardTitle className="text-2xl font-bold">TruHeirs</CardTitle>
          <CardDescription>Family Member Sign In</CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-3">
            <p className="text-[10px] text-muted-foreground leading-tight" aria-live="polite">
              {codeSent
                ? `Enter the 6-digit code sent to ${email.trim()}.`
                : 'Use the email and family secret code from your invitation, then wait for an email code.'}
            </p>
            {codeError && <p role="alert" className="rounded-lg border border-destructive/30 bg-destructive/5 p-3 text-sm text-destructive">{codeError}</p>}
            {codeSent ? (
              <div className="space-y-1.5">
                <Label htmlFor="signin-code" className="text-sm">Email code</Label>
                <Input
                  id="signin-code"
                  type="text"
                  inputMode="numeric"
                  autoComplete="one-time-code"
                  pattern="[0-9]*"
                  maxLength={6}
                  placeholder="6-digit code"
                  value={code}
                  onChange={(event) => setCode(normalizeEmailCode(event.target.value))}
                  required
                  autoFocus
                  disabled={isLoading}
                  className="h-9 text-center tracking-[0.4em]"
                />
              </div>
            ) : (
              <>
                <div className="space-y-1.5">
                  <Label htmlFor="signin-email" className="text-sm">Email</Label>
                  <Input id="signin-email" type="email" autoComplete="email" placeholder="Enter your email" value={email} onChange={(event) => setEmail(event.target.value)} required disabled={isLoading} className="h-9" />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="family-secret-code" className="text-sm">Family Secret Code *</Label>
                  <Input id="family-secret-code" type="text" placeholder="Enter family secret code" value={familySecretCode} onChange={(event) => setFamilySecretCode(event.target.value.toUpperCase())} required disabled={isLoading} className="font-mono h-9" maxLength={12} />
                  <p className="text-[10px] text-muted-foreground leading-tight pt-0.5">Provided by your family administrator</p>
                </div>
              </>
            )}
            <Button type="submit" className="w-full h-9 bg-secondary text-secondary-foreground hover:bg-secondary/90" disabled={isLoading || (codeSent && !isCompleteEmailCode(code))}>
              {isLoading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              {codeSent ? 'Log in' : 'Email me a code'}
            </Button>
            {!codeSent && <Button type="submit" name="code-action" value="existing-code" variant="outline" className="w-full" disabled={isLoading}>I already have a code</Button>}
            {codeSent && (
              <button type="button" onClick={resendCode} disabled={isLoading} className="w-full text-xs text-muted-foreground underline-offset-4 hover:text-secondary hover:underline disabled:opacity-50">
                Resend code
              </button>
            )}
          </form>
        </CardContent>
      </Card>
    </div>
  )
}
