import { useEffect, useRef, useState } from 'react'
import { Helmet } from 'react-helmet-async'
import { supabase } from '@/integrations/supabase/client'
import { useToast } from '@/hooks/use-toast'
import { ArrowRight, Loader2 } from 'lucide-react'
import { useAuth } from '@/contexts/AuthContext'
import { emailCodeErrorMessage, isCompleteEmailCode, normalizeEmailCode, requestEmailCode, verifyEmailCode } from '@/lib/email-code-auth'
import { afterSignInPath } from '@/lib/boardroom-tools'

type Stage = 'enter' | 'email' | 'code'

export default function Auth() {
  const [isLoading, setIsLoading] = useState(false)
  const [email, setEmail] = useState('')
  const [code, setCode] = useState('')
  const [stage, setStage] = useState<Stage>('enter')
  const [codeError, setCodeError] = useState('')
  const requestInProgress = useRef(false)
  const { toast } = useToast()
  const { session, loading } = useAuth()
  const emailRef = useRef<HTMLInputElement>(null)
  const codeRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    if (!loading && session) window.location.replace(afterSignInPath(window.location.search))
  }, [loading, session])

  const [blockReason] = useState<string | null>(() => {
    try { return sessionStorage.getItem('access_block_reason') } catch { return null }
  })

  const canSubmit = stage === 'code' ? isCompleteEmailCode(code) : email.trim().length > 0

  useEffect(() => {
    try {
      const params = new URLSearchParams(window.location.search)
      const refCode = params.get('ref')
      if (refCode) {
        sessionStorage.setItem('affiliate_ref', refCode)
        localStorage.setItem('affiliate_ref', refCode)
      }
      let visitorId = localStorage.getItem('visitor_id')
      if (!visitorId) {
        visitorId = crypto.randomUUID()
        localStorage.setItem('visitor_id', visitorId)
      }
      supabase.from('page_views').insert({
        page_path: '/auth',
        visitor_id: visitorId,
        user_agent: navigator.userAgent,
        referrer: document.referrer || null,
        ref_code: refCode || null,
      }).then(() => {})
    } catch (error) {
      console.error('page view tracking failed', error)
    }
  }, [])

  useEffect(() => {
    if (stage !== 'email' && stage !== 'code') return
    const id = window.setTimeout(() => {
      if (stage === 'email') emailRef.current?.focus()
      if (stage === 'code') codeRef.current?.focus()
    }, 260)
    return () => window.clearTimeout(id)
  }, [stage])

  const sendCode = async (resending = false) => {
    const { error } = await requestEmailCode(supabase, email)
    if (error) {
      toast({ title: 'Could not send code', description: error.message, variant: 'destructive' })
      return false
    }
    setCode('')
    setCodeError('')
    setStage('code')
    toast({ title: resending ? 'Code resent' : 'Check your email', description: `We sent a new 6-digit code to ${email.trim()}. Use the latest code to sign in.` })
    return true
  }

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault()
    if (requestInProgress.current) return
    const submitter = (event.nativeEvent as SubmitEvent).submitter as HTMLButtonElement | null
    if (stage === 'email' && submitter?.value === 'existing-code') {
      setCode('')
      setCodeError('')
      setStage('code')
      return
    }
    requestInProgress.current = true
    setIsLoading(true)
    try {
      if (stage !== 'code') {
        await sendCode()
        return
      }
      const { data, error } = await verifyEmailCode(supabase, email, code)
      if (error) {
        const description = emailCodeErrorMessage(error)
        setCodeError(description)
        setCode('')
        toast({
          title: 'Code not accepted',
          description,
          variant: 'destructive',
        })
        return
      }
      if (data.user || data.session) {
        toast({ title: 'Welcome back!', description: 'Your email code was accepted.' })
        window.location.replace(afterSignInPath(window.location.search))
      }
    } catch (error) {
      toast({
        title: 'Something went wrong',
        description: error instanceof Error ? error.message : 'Please try again later.',
        variant: 'destructive',
      })
    } finally {
      requestInProgress.current = false
      setIsLoading(false)
    }
  }

  const resendCode = async () => {
    if (requestInProgress.current) return
    requestInProgress.current = true
    setIsLoading(true)
    try {
      await sendCode(true)
    } catch (error) {
      toast({ title: 'Could not resend code', description: error instanceof Error ? error.message : 'Please try again.', variant: 'destructive' })
    } finally { requestInProgress.current = false; setIsLoading(false) }
  }

  return (
    <main className="relative min-h-screen overflow-hidden flex items-center justify-center p-4 bg-background text-foreground">
      <Helmet>
        <title>Sign In | TruHeirs Trustee Portal</title>
        <meta name="description" content="Sign in to TruHeirs with your email and a one-time email code." />
        <link rel="canonical" href="https://truheirs.app/auth" />
        <meta property="og:title" content="Sign In | TruHeirs Trustee Portal" />
        <meta property="og:description" content="Sign in to TruHeirs with your email and a one-time email code." />
        <meta property="og:url" content="https://truheirs.app/auth" />
      </Helmet>

      <div aria-hidden className="pointer-events-none absolute inset-0 overflow-hidden">
        <div className="th-blob th-blob-gold" />
        <div className="th-blob th-blob-purple" />
        <div className="th-blob th-blob-sky" />
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,transparent_0%,hsl(var(--background)/0.9)_55%,hsl(var(--background))_100%)]" />
      </div>

      <style>{`
        @keyframes th-drift-1 { 0% { transform: translate(-30%, -35%) scale(1);} 33% { transform: translate(40%, 20%) scale(1.3);} 66% { transform: translate(-20%, 30%) scale(0.9);} 100% { transform: translate(-30%, -35%) scale(1);} }
        @keyframes th-drift-2 { 0% { transform: translate(35%, 40%) scale(1.1);} 33% { transform: translate(-40%, -25%) scale(0.85);} 66% { transform: translate(25%, -30%) scale(1.25);} 100% { transform: translate(35%, 40%) scale(1.1);} }
        @keyframes th-drift-3 { 0% { transform: translate(45%, -35%) scale(0.9);} 33% { transform: translate(-40%, 35%) scale(1.2);} 66% { transform: translate(30%, 25%) scale(1);} 100% { transform: translate(45%, -35%) scale(0.9);} }
        .th-blob { position:absolute; border-radius:9999px; filter: blur(120px); will-change: transform; }
        .th-blob-gold { width:60vw; height:60vw; background:hsl(var(--secondary)); opacity:0.28; top:-10%; left:20%; animation: th-drift-1 14s ease-in-out infinite; }
        .th-blob-purple { width:65vw; height:65vw; background:hsl(var(--foreground)); opacity:0.1; top:20%; left:-15%; animation: th-drift-2 16s ease-in-out infinite; }
        .th-blob-sky { width:45vw; height:45vw; background:hsl(var(--accent)); opacity:0.22; bottom:-15%; right:-5%; animation: th-drift-3 18s ease-in-out infinite; }
      `}</style>

      <div className="relative z-10 w-full max-w-sm flex flex-col items-center">
        <img src="/lovable-uploads/00df4658-d6df-420b-8c0d-7af68820837d.png" alt="TruHeirs" className="h-28 w-auto mx-auto mb-4" />

        <div className="text-center">
          <h1 className="font-montserrat text-3xl font-semibold uppercase tracking-[0.18em]">Welcome</h1>
          <p className="mt-2 text-sm text-muted-foreground">Your family office starts here.</p>
        </div>

        {blockReason && (
          <div role="alert" className="mt-6 w-full rounded-xl border border-destructive/40 bg-destructive/10 px-4 py-3 text-sm text-destructive">
            <p className="font-semibold mb-0.5">Access paused</p>
            <p>{blockReason}</p>
          </div>
        )}

        <p className={`min-h-[1.25rem] w-full text-center text-xs leading-relaxed text-muted-foreground transition-all duration-500 ease-out ${stage === 'enter' ? 'mt-0 opacity-0' : 'mt-5 opacity-100'}`} aria-live="polite">
          {stage === 'code' ? `Enter the 6-digit code sent to ${email.trim()}.` : 'Enter your email and wait for a code in your email.'}
        </p>

        <div className="relative w-full mt-3 transition-all duration-500 ease-out" style={{ minHeight: stage === 'enter' ? 56 : stage === 'code' ? codeError ? 290 : 200 : 175 }}>
          <div className={`absolute inset-x-0 top-0 flex justify-center transition-all ease-out ${stage === 'enter' ? 'visible translate-y-0 opacity-100 duration-500' : 'invisible translate-y-12 opacity-0 duration-300'}`}>
            <button type="button" onClick={() => setStage('email')} className="group inline-flex items-center gap-2 rounded-full border border-secondary/50 bg-secondary/5 px-7 py-3 text-sm font-medium uppercase tracking-[0.25em] text-foreground transition hover:bg-secondary/15 hover:text-secondary">
              Enter <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
            </button>
          </div>

          <form onSubmit={handleSubmit} className={`absolute inset-x-0 top-0 space-y-4 transition-all ease-out ${stage === 'email' ? 'visible translate-y-0 opacity-100 duration-500 delay-150' : stage === 'code' ? 'invisible -translate-y-12 opacity-0 duration-300' : 'invisible translate-y-12 opacity-0 duration-300'}`}>
            <input ref={emailRef} id="signin-email" type="email" autoComplete="email" placeholder="Email" aria-label="Email" value={email}
              onChange={(event) => setEmail(event.target.value)} required disabled={isLoading}
              className="w-full h-12 px-4 rounded-md bg-card border border-border text-card-foreground placeholder:text-muted-foreground outline-none focus:border-secondary focus:ring-1 focus:ring-secondary/30 transition" />

            <div className="flex justify-center pt-3">
              <button type="submit" disabled={isLoading || !canSubmit} aria-label="Email me a code"
                className={`group inline-flex items-center justify-center rounded-full font-medium text-sm transition-all duration-500 ease-out disabled:opacity-60 ${canSubmit ? 'px-6 py-2.5 gap-2 bg-secondary text-secondary-foreground border border-secondary shadow-lg hover:bg-secondary/90' : 'p-2.5 text-secondary border border-secondary bg-secondary/15'}`}>
                {isLoading ? <Loader2 className="h-4 w-4 animate-spin" /> : (
                  <>
                    <span className={`overflow-hidden whitespace-nowrap transition-all duration-500 ease-out ${canSubmit ? 'max-w-36 opacity-100' : 'max-w-0 opacity-0'}`}>Email me a code</span>
                    <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
                  </>
                )}
              </button>
            </div>
            <div className="flex justify-center">
              <button type="submit" name="code-action" value="existing-code" disabled={isLoading || !canSubmit} className="min-h-11 rounded-full px-4 text-sm font-medium text-foreground underline underline-offset-4 disabled:opacity-50">I already have a code</button>
            </div>
          </form>

          <form onSubmit={handleSubmit} className={`absolute inset-x-0 top-0 space-y-4 transition-all ease-out ${stage === 'code' ? 'visible translate-y-0 opacity-100 duration-500 delay-150' : 'invisible translate-y-12 opacity-0 duration-300'}`}>
            <input ref={codeRef} id="signin-code" type="text" inputMode="numeric" autoComplete="one-time-code" pattern="[0-9]*" maxLength={6}
              placeholder="6-digit code" aria-label="Email code" value={code} onChange={(event) => setCode(normalizeEmailCode(event.target.value))}
              required disabled={isLoading}
              className="w-full h-12 px-4 rounded-md bg-card border border-border text-center text-lg tracking-[0.4em] text-card-foreground placeholder:text-sm placeholder:tracking-normal placeholder:text-muted-foreground outline-none focus:border-secondary focus:ring-1 focus:ring-secondary/30 transition" />

            {codeError && <p role="alert" className="rounded-lg border border-destructive/30 bg-destructive/5 p-3 text-sm text-destructive">{codeError}</p>}
            <div className="flex justify-center pt-3">
              <button type="submit" disabled={isLoading || !canSubmit} aria-label="Log in"
                className={`group inline-flex items-center justify-center rounded-full font-medium text-sm transition-all duration-500 ease-out disabled:opacity-60 ${canSubmit ? 'px-6 py-2.5 gap-2 bg-secondary text-secondary-foreground border border-secondary shadow-lg hover:bg-secondary/90' : 'p-2.5 text-secondary border border-secondary bg-secondary/15'}`}>
                {isLoading ? <Loader2 className="h-4 w-4 animate-spin" /> : (
                  <>
                    <span className={`overflow-hidden whitespace-nowrap transition-all duration-500 ease-out ${canSubmit ? 'max-w-36 opacity-100' : 'max-w-0 opacity-0'}`}>Log in</span>
                    <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
                  </>
                )}
              </button>
            </div>

            <div className="flex flex-col items-center gap-2 pt-1">
              <p className="text-sm text-muted-foreground">Didn't receive your code?</p>
              <button type="button" onClick={resendCode} disabled={isLoading} className="inline-flex min-h-11 items-center justify-center rounded-full border border-secondary bg-secondary/15 px-5 text-sm font-semibold text-foreground transition hover:bg-secondary/30 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-secondary disabled:opacity-50">Resend code</button>
            </div>
          </form>
        </div>

        <p className="pt-8 text-center text-[10px] tracking-[0.35em] text-muted-foreground uppercase">Licensed Members Only</p>
      </div>
    </main>
  )
}
