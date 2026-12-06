import { isMarkusMemberProgram } from '@/lib/markus-member'
import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Helmet } from 'react-helmet-async'
import { useAuth } from '@/contexts/AuthContext'
import { useUserRole } from '@/hooks/useUserRole'
import { useOwnerRole } from '@/hooks/useOwnerRole'
import { useIsAdminOrOwner } from '@/hooks/useIsAdminOrOwner'
import { canCheckMemberSetup } from '@/lib/onboarding-status'
import { NotificationBell } from '@/components/dashboard/notification-bell'
import { Avatar, AvatarImage, AvatarFallback } from '@/components/ui/avatar'
import { AlertTriangle, ArrowRight, BarChart3, HeartPulse, Loader2, LogOut, Shield, Sparkles, User, Video } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { TutorialVideoModal } from '@/components/dashboard/tutorial-video-modal'
import { useTutorialVideo } from '@/hooks/useTutorialVideo'
import { profileProgramCodes, programLabel } from '@/lib/programs'
import { supabase } from '@/integrations/supabase/client'
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger } from '@/components/ui/dropdown-menu'
import { mobileEntryPath } from '@/lib/mobile-entry'
import { useIsMobile } from '@/hooks/use-mobile'
import { useSubscription } from '@/hooks/useSubscription'
import { SOFTWARE_ENTRY_PATH } from '@/lib/software-navigation'

export default function Welcome() {
  const { user, profile, loading, signOut } = useAuth()
  const { isAdmin, isFamilyOfficeOnly, isLoading: roleLoading } = useUserRole()
  const { isOwner, isLoading: ownerLoading } = useOwnerRole(user?.id ?? null)
  const isMobile = useIsMobile()
  const { subscriptionStatus } = useSubscription()
  const navigate = useNavigate()
  const [tutorialOpen, setTutorialOpen] = useState(false)
  const [mobileOnboardingReady, setMobileOnboardingReady] = useState(false)
  const { isAdminOrOwner: welcomeIsAdmin, isLoading: welcomeRoleLoading, error: welcomeRoleError } = useIsAdminOrOwner()
  const { markAsWatched } = useTutorialVideo(user?.id || null)

  useEffect(() => {
    if (!loading && (user as any)?.user_metadata?.needs_password_setup) navigate('/setup-login', { replace: true })
  }, [loading, user, navigate])

  useEffect(() => {
    if (loading || !profile || (user as any)?.user_metadata?.needs_password_setup) return
    if (isMarkusMemberProgram(profile.program_name)) navigate('/markus-ai', { replace: true })
  }, [loading, profile, user, navigate])

  useEffect(() => {
    if (!canCheckMemberSetup({
      loading,
      roleLoading: welcomeRoleLoading,
      roleError: welcomeRoleError,
      hasUser: Boolean(user),
      hasProfile: Boolean(profile),
      staff: welcomeIsAdmin,
      skip: false,
      markus: isMarkusMemberProgram(profile?.program_name),
    }) || !user) return
    if ((user as any)?.user_metadata?.needs_password_setup) return
    let cancelled = false
    ;(async () => {
      const [{ data: prof, error: profileError }, { data: onb, error: onboardingError }] = await Promise.all([
        supabase.from('profiles').select('skip_onboarding').eq('user_id', user.id).maybeSingle(),
        supabase.from('onboarding_responses').select('id').eq('user_id', user.id).order('created_at', { ascending: false }).limit(1).maybeSingle(),
      ])
      if (cancelled || profileError || onboardingError || !prof) return
      if ((prof as any)?.skip_onboarding || onb) {
        setMobileOnboardingReady(true)
        return
      }
      const explained = localStorage.getItem(`onboarding_explained_${user.id}`)
      navigate(explained ? '/onboarding' : '/onboarding-explanation', { replace: true })
    })()
    return () => { cancelled = true }
  }, [loading, welcomeRoleLoading, welcomeRoleError, welcomeIsAdmin, user, profile, navigate])

  useEffect(() => {
    if (!loading && !user) navigate('/auth', { replace: true })
  }, [user, loading, navigate])

  useEffect(() => {
    if (!isMobile || loading || !user || !profile || roleLoading || ownerLoading || subscriptionStatus.loading) return
    if ((user as any)?.user_metadata?.needs_password_setup || (!isAdmin && !isOwner && !mobileOnboardingReady)) return
    let lastCommunity: string | null = null
    try { lastCommunity = localStorage.getItem('mobile:lastCommunity') } catch {}
    navigate(mobileEntryPath({
      programName: profile.program_name,
      programs: subscriptionStatus.programs,
      isAdminOrOwner: isAdmin || isOwner,
      softwareOnly: (profile as any).software_only,
      familyOfficeOnly: isFamilyOfficeOnly,
      lastCommunity,
    }), { replace: true })
  }, [isMobile, mobileOnboardingReady, loading, user, profile, roleLoading, ownerLoading, subscriptionStatus.loading, subscriptionStatus.programs, isAdmin, isOwner, isFamilyOfficeOnly, navigate])

  if (loading || isMobile) {
    return <main className="min-h-screen flex items-center justify-center bg-background text-foreground"><Loader2 className="h-8 w-8 animate-spin text-secondary" /></main>
  }
  if (!user) return null

  const firstName = profile?.first_name || 'Member'
  const displayName = profile?.display_name || profile?.first_name || 'Member'
  const initials = `${profile?.first_name?.[0] || ''}${profile?.last_name?.[0] || ''}`.toUpperCase() || 'ME'
  const userCodes = profileProgramCodes(profile?.program_name)
  const programBadgeLabel = userCodes.length > 0
    ? userCodes.map(code => programLabel(code)).join(' • ')
    : (profile?.program_name || 'TruHeirs Member')

  return (
    <main className="relative min-h-[100dvh] overflow-x-hidden flex flex-col items-center justify-center px-4 pt-24 pb-12 sm:pt-24 sm:pb-16 bg-background text-foreground">
      <Helmet>
        <title>Welcome | TruHeirs</title>
        <meta name="description" content="Enter your TruHeirs software workspace." />
        <link rel="canonical" href="https://truheirs.app/welcome" />
        <meta property="og:title" content="Welcome | TruHeirs" />
        <meta property="og:description" content="Enter your TruHeirs software workspace." />
        <meta property="og:url" content="https://truheirs.app/welcome" />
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

      {(() => {
        const pr: any = profile
        const end: string | null = pr?.contract_extension_date || pr?.contract_due_date || null
        if (!end) return null
        const paid = !!pr?.truheirs_paid_until && pr.truheirs_paid_until >= new Date().toISOString().slice(0, 10)
        const days = Math.ceil((new Date(`${end}T00:00:00`).getTime() - Date.now()) / 86400000)
        if (paid || days > 30 || days < 0) return null
        return (
          <div role="alert" className="absolute top-4 left-4 sm:top-6 sm:left-8 z-20 max-w-[60vw] sm:max-w-sm flex items-start gap-2 rounded-xl border border-destructive/40 bg-destructive/10 px-3 py-2 text-xs sm:text-sm text-destructive">
            <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5" />
            <span>Your program ends in {days} day{days === 1 ? '' : 's'}. After it ends you will not be able to log in unless you start a TruHeirs subscription.</span>
          </div>
        )
      })()}

      <div className="absolute top-4 right-4 sm:top-6 sm:right-8 flex items-center gap-3 z-20">
        <Button variant="ghost" size="icon" className="h-9 w-9 shrink-0" onClick={() => setTutorialOpen(true)} title="Watch Tutorial Video">
          <Video className="h-5 w-5" />
        </Button>
        <NotificationBell />
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <button className="rounded-full focus:outline-none focus:ring-2 focus:ring-ring" aria-label="Open account menu">
              <Avatar className="h-9 w-9 sm:h-10 sm:w-10 border border-border/60 bg-secondary/20 cursor-pointer">
                {profile?.avatar_url && <AvatarImage src={profile.avatar_url} alt={displayName} />}
                <AvatarFallback className="text-[11px] font-semibold text-foreground bg-secondary/30">{initials}</AvatarFallback>
              </Avatar>
            </button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-56">
            <DropdownMenuItem onClick={() => navigate('/profile-settings')}><User className="h-4 w-4 mr-2" /> Profile Settings</DropdownMenuItem>
            {(isAdmin || isOwner) && (
              <>
                <DropdownMenuSeparator />
                <DropdownMenuItem onClick={() => navigate('/client-metrics')}><BarChart3 className="h-4 w-4 mr-2" /> Client Metrics</DropdownMenuItem>
                <DropdownMenuItem onClick={() => navigate('/admin-settings')}><Shield className="h-4 w-4 mr-2" /> Admin Settings</DropdownMenuItem>
                <DropdownMenuItem onClick={() => navigate('/client-retention')}><HeartPulse className="h-4 w-4 mr-2" /> Client Retention</DropdownMenuItem>
              </>
            )}
            <DropdownMenuSeparator />
            <DropdownMenuItem onClick={() => signOut()} className="text-destructive focus:text-destructive"><LogOut className="h-4 w-4 mr-2" /> Log out</DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>

      <div className="relative z-10 flex flex-col items-center text-center w-full max-w-4xl">
        <img src="/lovable-uploads/00df4658-d6df-420b-8c0d-7af68820837d.png" alt="TruHeirs" loading="eager" decoding="sync" fetchPriority="high" className="h-24 sm:h-32 w-auto mb-3 sm:mb-4" />
        <h1 className="font-montserrat font-semibold tracking-[0.22em] uppercase text-foreground text-3xl sm:text-5xl md:text-6xl mb-3 sm:mb-4">Welcome back, {firstName}</h1>
        <div className="mb-6 inline-flex items-center gap-2 rounded-full border border-secondary/50 bg-sidebar px-4 py-1.5 text-[10px] sm:text-xs font-semibold uppercase tracking-[0.22em] text-secondary shadow-sm">
          <Sparkles className="h-3.5 w-3.5 text-accent" />
          <span>{programBadgeLabel}</span>
        </div>
        <div className="w-32 sm:w-48 h-px bg-secondary mb-8 sm:mb-10" />
        <Button
          variant="ghost"
          onClick={() => navigate(SOFTWARE_ENTRY_PATH)}
          className="group h-auto rounded-full border border-secondary/50 bg-secondary/5 px-7 py-3 text-xs sm:text-sm uppercase tracking-[0.25em] font-medium text-foreground hover:bg-secondary/15 hover:text-secondary"
        >
          Enter
          <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
        </Button>
      </div>

      {tutorialOpen && (
        <TutorialVideoModal
          isOpen={tutorialOpen}
          onClose={() => { markAsWatched(); setTutorialOpen(false) }}
          onWatched={() => { markAsWatched(); setTutorialOpen(false) }}
          onSkipped={() => { markAsWatched(); setTutorialOpen(false) }}
          userId={user.id}
        />
      )}
    </main>
  )
}
