import { supabase } from '@/integrations/supabase/client'
import { useEffect, useRef } from "react"
import { useNavigate, useLocation } from "react-router-dom"
import { useAuth } from "@/contexts/AuthContext"
import { useOnboardingStatus } from "@/hooks/useOnboardingStatus"
import { useAgreementStatus } from "@/hooks/useAgreementStatus"
import { useIsAdminOrOwner } from "@/hooks/useIsAdminOrOwner"
import { useOwnerRole } from "@/hooks/useOwnerRole"
import { useSubscription } from "@/hooks/useSubscription"
import { AppSidebar } from "./AppSidebar"
import { LockedPageOverlay } from "@/components/dashboard/LockedPageOverlay"
import { Loader2 } from "lucide-react"
import { NotificationBell } from "@/components/dashboard/notification-bell"
import { FamilyToggleBar } from "./FamilyToggleBar"
import { DfoDemoToggle } from "@/components/dashboard/dfo-demo-toggle"
import { WebPushPrompt } from "@/components/dashboard/web-push-prompt"
import { isMarkusMemberProgram, markusPathAllowed } from "@/lib/markus-member"
import { MARKUS_ONBOARDING_PATH, markusOnboardedKey } from "@/lib/markus-onboarding"
import { MarkusSidebar, useShowMarkusNav } from "@/components/markus/MarkusNav"


const FAMILY_TOGGLE_ROUTES = ['/digital-family-office', '/family-constitution', '/calendar', '/members', '/handoff']
const DFO_DEMO_ROUTES = ['/dashboard', ...FAMILY_TOGGLE_ROUTES]

// Routes that require TruHeirs subscription (not accessible without it)
const TRUHEIRS_ROUTES = [
  '/dashboard',
  '/digital-family-office',
  '/documents',
  '/family-constitution',
  '/calendar',
  '/members',
  '/family-constitution/setup',
  '/investments',
]

// Routes blocked for TruHeirs Lite (FBU community only) users
const LITE_BLOCKED_ROUTES = [
  '/dashboard',
  '/digital-family-office',
  '/documents',
  '/family-constitution',
  '/calendar',
  '/members',
  '/family-constitution/setup',
  '/investments',
  '/trust-creation',
  '/succession-planning',
  '/admin-settings',
]


const SOFTWARE_BLOCKED_PREFIXES = ['/community', '/workspace-community', '/classroom', '/courses', '/course/', '/sops', '/sop/', '/workspace-calendar', '/workspace-members', '/members', '/tutorial-videos']

interface AppLayoutProps {
  children: React.ReactNode
}

export function AppLayout({ children }: AppLayoutProps) {
  const { user, loading, profile } = useAuth()
  const { completed: onboardingCompleted, loading: onboardingLoading } = useOnboardingStatus()
  const { signed: agreementSigned, loading: agreementLoading, needsAgreement, completed: agreementCompleted } = useAgreementStatus()
  const { isAdminOrOwner, isLoading: roleLoading } = useIsAdminOrOwner()
  const { isOwner } = useOwnerRole(user?.id ?? null)
  const { subscriptionStatus } = useSubscription()
  const navigate = useNavigate()
  const location = useLocation()
  const canUseDfoDemo = isAdminOrOwner || isOwner || profile?.is_admin === true
  

  const isTruHeirsRoute = TRUHEIRS_ROUTES.includes(location.pathname)
  const hasTruHeirsAccess = isAdminOrOwner || isOwner || profile?.truheirs_access === true || subscriptionStatus.subscribed || subscriptionStatus.loading
  const isLite = subscriptionStatus.isLite && !isAdminOrOwner && !isOwner && profile?.truheirs_access !== true

  const p: any = profile
  // TruHeirs subscription is software only: no community or content
  // VIP Weekend clients get Digital Family Office only (no community or content)
  const isVipWeekend = /vip weekend/i.test(p?.program_name || '')
  const isMarkusMember = isMarkusMemberProgram(p?.program_name) && !isAdminOrOwner && !isOwner
  const showMarkusNav = useShowMarkusNav()
  const softwareOnly = (p?.software_only === true || isVipWeekend) && !isAdminOrOwner && !isOwner && !isMarkusMember
  useEffect(() => {
    if (isMarkusMember && !markusPathAllowed(location.pathname, location.search)) navigate('/markus-ai', { replace: true })
  }, [isMarkusMember, location.pathname, location.search, navigate])
  // Markus AI members fill out their goals and accept the terms once before seeing the Markus AI pages.
  useEffect(() => {
    if (!isMarkusMember || !user?.id || (user as any).user_metadata?.needs_password_setup) return
    if (localStorage.getItem(markusOnboardedKey(user.id)) === '1') return
    let active = true
    supabase.from('markus_onboarding' as any).select('user_id').eq('user_id', user.id).maybeSingle().then(({ data, error }) => {
      if (!active || error) return
      if (data) localStorage.setItem(markusOnboardedKey(user.id), '1')
      else navigate(MARKUS_ONBOARDING_PATH, { replace: true })
    })
    return () => { active = false }
  }, [isMarkusMember, user, navigate])
  useEffect(() => {
    if (softwareOnly && SOFTWARE_BLOCKED_PREFIXES.some((r) => location.pathname.startsWith(r))) {
      navigate('/dashboard')
    }
  }, [softwareOnly, location.pathname, navigate])

  // Paused accounts keep their data but can only reach the billing page to resume
  const isPaused = p?.subscription_paused === true && !isAdminOrOwner && !isOwner
  useEffect(() => {
    if (isPaused && location.pathname !== '/profile-settings') {
      navigate('/profile-settings')
    }
  }, [isPaused, location.pathname, navigate])

  // Redirect Lite users away from blocked routes
  useEffect(() => {
    if (isLite && LITE_BLOCKED_ROUTES.includes(location.pathname)) {
      navigate('/workspace-community?program=fbu')
    }
  }, [isLite, location.pathname, navigate])

  useEffect(() => {
    if (!loading && !user) {
      navigate("/auth")
    }
  }, [user, loading, navigate])

  // Users granted free access skip the whole onboarding funnel
  const skipOnboarding = (profile as any)?.skip_onboarding === true

  // ONBOARDING EXPLANATION — show explanation first if not seen (non-admin only)
  useEffect(() => {
    if (!loading && !onboardingLoading && !roleLoading && user && !isAdminOrOwner && !skipOnboarding) {
      if (onboardingCompleted === false) {
        const explained = localStorage.getItem(`onboarding_explained_${user.id}`)
        if (!explained && location.pathname !== '/onboarding-explanation' && location.pathname !== '/onboarding') {
          navigate("/onboarding-explanation")
        } else if (explained && location.pathname !== '/onboarding') {
          navigate("/onboarding")
        }
      }
    }
  }, [user, loading, onboardingLoading, roleLoading, onboardingCompleted, isAdminOrOwner, skipOnboarding, navigate, location.pathname])

  // THEN agreement — only redirect to agreement AFTER onboarding is done
  useEffect(() => {
    if (!loading && !onboardingLoading && !agreementLoading && !roleLoading && user && !isAdminOrOwner && !skipOnboarding) {
      if (onboardingCompleted === false) return
      if (needsAgreement && agreementCompleted === false && location.pathname !== '/program-agreement' && location.pathname !== '/profile-photo' && location.pathname !== '/profile-settings') {
        navigate("/program-agreement")
      }
    }
  }, [user, loading, onboardingLoading, agreementLoading, roleLoading, onboardingCompleted, agreementCompleted, needsAgreement, isAdminOrOwner, skipOnboarding, navigate, location.pathname])

  // THEN profile photo — only after onboarding AND agreement are done
  useEffect(() => {
    if (!loading && !onboardingLoading && !agreementLoading && !roleLoading && user && !isAdminOrOwner && !skipOnboarding && profile) {
      if (onboardingCompleted === false) return
      if (needsAgreement && agreementCompleted === false) return
      if (!profile.profile_photo_uploaded && location.pathname !== '/profile-photo' && location.pathname !== '/program-agreement') {
        navigate("/profile-photo")
      }
    }
  }, [user, loading, onboardingLoading, agreementLoading, roleLoading, onboardingCompleted, agreementCompleted, needsAgreement, isAdminOrOwner, skipOnboarding, profile, navigate, location.pathname])

  // THEN trust design booking — only on very first login. Once trust_design_booked
  // is true it stays true forever, so returning users are never sent here again.
  useEffect(() => {
    if (!loading && !onboardingLoading && !agreementLoading && !roleLoading && user && !isAdminOrOwner && !skipOnboarding && profile) {
      if (onboardingCompleted === false) return
      if (needsAgreement && agreementCompleted === false) return
      if (!profile.profile_photo_uploaded) return
      // Only prompt the booking once per session so a widget hiccup can't lock a user out.
      const alreadyPrompted = sessionStorage.getItem(`trust_design_prompted_${user.id}`) === '1'
      if (profile.trust_design_booked === false && !alreadyPrompted && location.pathname !== '/trust-design-booking') {
        sessionStorage.setItem(`trust_design_prompted_${user.id}`, '1')
        navigate("/trust-design-booking")
      }
    }
  }, [user, loading, onboardingLoading, agreementLoading, roleLoading, onboardingCompleted, agreementCompleted, needsAgreement, isAdminOrOwner, skipOnboarding, profile, navigate, location.pathname])

  // Only block the WHOLE app on the very first auth load. After that, let pages
  // render while background hooks (subscription, roles, onboarding) refetch.
  // This prevents the "page refreshes on navigation / after a moment" feeling.
  const initializedRef = useRef(false)
  if (!loading && user) initializedRef.current = true

  if (!initializedRef.current && (loading || (user && (onboardingLoading || agreementLoading || roleLoading)))) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="text-center">
          <Loader2 className="h-8 w-8 animate-spin mx-auto mb-4 text-accent" />
          <p className="text-muted-foreground">Loading...</p>
        </div>
      </div>
    )
  }

  if (!user) return null

  return (
    <div className="flex min-h-screen w-full bg-background">
      <WebPushPrompt />
      {DFO_DEMO_ROUTES.includes(location.pathname) && location.pathname !== '/dashboard' && canUseDfoDemo && (
        <div className="fixed right-4 top-16 md:top-4 z-[70] rounded-full bg-background/95 shadow-md backdrop-blur-sm">
          <DfoDemoToggle />
        </div>
      )}
      {showMarkusNav && <MarkusSidebar className="hidden md:flex" />}
      {/* Main content area */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Mobile top bar */}
        <header className={`${location.pathname === '/workspace-community' || location.pathname === '/markus-ai' || location.pathname === '/markus-ai/community' ? 'hidden' : 'md:hidden'} sticky top-0 z-50 flex items-center justify-between px-4 h-14 bg-card/80 backdrop-blur-xl border-b border-border/50`}>
          <div className="flex items-center gap-2">
            <img
              src="/lovable-uploads/f9de210b-406b-4d7d-9a44-c0e6e5114825.png"
              alt="TruHeirs"
              className="w-8 h-8 object-contain"
            />
            <span className="font-montserrat font-bold text-sm">TruHeirs</span>
          </div>
          <div className="flex items-center gap-1">
            <NotificationBell />
          </div>
        </header>

        {/* Page content */}
        <main id="main-content" tabIndex={-1} className={`flex-1 ${location.pathname.startsWith('/classroom/') || location.pathname === '/workspace-community' || location.pathname === '/markus-ai' || location.pathname === '/markus-ai/community' ? 'overflow-hidden' : 'pb-20 md:pb-0'}`}>
          {FAMILY_TOGGLE_ROUTES.includes(location.pathname) && (
            <div className="sticky top-0 z-40 flex items-center justify-center px-4 py-3 sm:px-6 sm:py-4 bg-background/80 backdrop-blur-md border-b border-border/50">
              <FamilyToggleBar />
            </div>
          )}
          {isTruHeirsRoute && !hasTruHeirsAccess ? (
            <LockedPageOverlay locked={true} programFilter="fbu" title="Unlock TruHeirs">
              {children}
            </LockedPageOverlay>
          ) : (
            children
          )}
        </main>
      </div>
      
    </div>
  )
}
