import { NavLink, useLocation, useNavigate } from 'react-router-dom'
import { Calendar, MessageSquare, BookOpen, LayoutGrid, LayoutDashboard, FileText, Users, Shield, ScrollText, Sprout, Settings, LogOut, ChevronRight, HeartPulse, BarChart3, ClipboardList, Bot, Landmark, Calculator, ListChecks, NotebookPen, ScanSearch } from 'lucide-react'
import { cn } from '@/lib/utils'
import { useAuth } from '@/contexts/AuthContext'
import { useUserRole } from '@/hooks/useUserRole'
import { useOwnerRole } from '@/hooks/useOwnerRole'
import { useSubscription } from '@/hooks/useSubscription'
import { useEffect, useState } from 'react'
import { profileProgramCodes } from '@/lib/programs'
import { isVipWeekendProgram } from '@/lib/workbook'
import { isMarkusMemberProgram } from '@/lib/markus-member'
import { useActionItemsCount } from '@/hooks/useActionItemsCount'
import { useCommunityGroups } from '@/hooks/useCommunityGroups'
import { useBoardroomMenu } from '@/hooks/useToolAccess'
import { communityProgramHref, isCustomCommunityGroup, placeHeirsAndShares } from '@/lib/community-groups'
import { Button } from '@/components/ui/button'
import {
  Sheet,
  SheetContent,
} from '@/components/ui/sheet'


const PROGRAM_SLUGS: Record<string, { slug: string; label: string }> = {
  'The Trust Vault': { slug: 'tfv', label: 'The Trust Vault' },
  'The Private Estate Accelerator': { slug: 'tfba', label: 'The Private Estate Accelerator' },
  'The Legacy InnerCircle': { slug: 'tffm', label: 'The Legacy InnerCircle' },
}

const ALL_COMMUNITIES: { id?: string; slug: string; label: string }[] = [
  { slug: 'tfv', label: 'The Trust Vault' },
  { slug: 'tfba', label: 'The Private Estate Accelerator' },
  { slug: 'tffm', label: 'The Legacy InnerCircle' },
]

export function MobileBottomNav() {
  const location = useLocation()
  const navigate = useNavigate()
  const { user, profile, signOut } = useAuth()
  const { isAdmin, isFamilyMember } = useUserRole()
  const { isOwner } = useOwnerRole(user?.id ?? null)
  const { subscriptionStatus } = useSubscription()
  const [moreOpen, setMoreOpen] = useState(false)
  const [communityPickerOpen, setCommunityPickerOpen] = useState(false)
  const { groups: communityGroups } = useCommunityGroups()
  const boardroomTools = useBoardroomMenu()
  const customCommunities = communityGroups.filter(isCustomCommunityGroup).map(group => ({ id: group.id, slug: group.name, label: group.name }))

  // Radix can leave the page unclickable for a moment after a sheet closes; clear it immediately.
  useEffect(() => {
    if (!moreOpen && !communityPickerOpen) {
      const clear = () => { document.body.style.pointerEvents = '' }
      clear()
      const t = window.setTimeout(clear, 50)
      return () => window.clearTimeout(t)
    }
  }, [moreOpen, communityPickerOpen])



  const isLite = subscriptionStatus.isLite && !isAdmin && !isOwner && profile?.truheirs_access !== true
  const actionCount = useActionItemsCount(!isLite)
  const isVipClient = isVipWeekendProgram(profile?.program_name) && !isAdmin && !isOwner
  const isMarkusMember = isMarkusMemberProgram(profile?.program_name) && !isAdmin && !isOwner

  const onboardingRoutes = ['/onboarding-explanation', '/onboarding', '/program-agreement', '/profile-photo', '/trust-design-booking']
  const isOnboardingRoute = onboardingRoutes.some(r => location.pathname === r)
  const shouldShowNav = user && !location.pathname.includes('/sign-up') && !location.pathname.includes('/auth') && location.pathname !== '/' && location.pathname !== '/welcome' && !isOnboardingRoute

  if (!shouldShowNav) return null

  // Derive the user's program slug for auto-routing
  const programName = profile?.program_name?.toLowerCase() || ''
  let programSlug = 'fbu'
  const profileCodes = profileProgramCodes(profile?.program_name)
  if (profileCodes.length > 0) programSlug = profileCodes[0]
  else if (programName.includes('vault')) programSlug = 'tfv'
  else if (programName.includes('accelerator')) programSlug = 'tfba'
  else if (programName.includes('mastermind') || programName.includes('fortune') || programName.includes('succession')) programSlug = 'tffm'

  // Determine which communities the user can access
  const getUserCommunities = () => {
    if (isAdmin || isOwner) return [...ALL_COMMUNITIES, ...customCommunities]

    const accessible = new Set<string>()

    // From subscription
    subscriptionStatus.programs.forEach(p => accessible.add(p))

    // From profile program_name
    if (profile?.program_name && PROGRAM_SLUGS[profile.program_name]) {
      accessible.add(PROGRAM_SLUGS[profile.program_name].slug)
    }

    // Fallback to derived slug
    if (accessible.size === 0) accessible.add(programSlug)

    return [...ALL_COMMUNITIES.filter(c => accessible.has(c.slug)).slice(0, 1), ...customCommunities]
  }

  // Unplaced order decides the default community; the picker shows the placed order.
  const userCommunities = getUserCommunities()
  const pickerCommunities = placeHeirsAndShares(userCommunities, c => c.id ?? c.slug, userCommunities.filter(c => !c.id).length)

  const handleCommunityClick = (e?: React.MouseEvent) => {
    if (userCommunities.length > 1) {
      e?.preventDefault()
      setCommunityPickerOpen(true)
    }
    // If only 1 community, default NavLink behavior handles it
  }

  // Remember the last community the user opened on mobile
  const urlProgram = location.pathname === '/workspace-community'
    ? new URLSearchParams(location.search).get('program')
    : null
  if (urlProgram && typeof window !== 'undefined') {
    try { localStorage.setItem('mobile:lastCommunity', urlProgram) } catch { /* ignore */ }
  }
  const storedCommunity = typeof window !== 'undefined'
    ? (() => { try { return localStorage.getItem('mobile:lastCommunity') } catch { return null } })()
    : null
  const activeCommunitySlug = urlProgram
    || (storedCommunity && userCommunities.some(c => c.slug === storedCommunity) ? storedCommunity : null)
    || userCommunities[0]?.slug
    || programSlug

  const communityHref = communityProgramHref(activeCommunitySlug)
  const calendarHref = `${communityHref}&view=events`

  const classroomHref = '/classroom'

  const isActive = (href: string) => {
    const [path, query] = href.split('?')
    if (location.pathname !== path) return false
    if (query) return location.search.includes(query)
    return true
  }

  const isEventsView = new URLSearchParams(location.search).get('view') === 'events'
  const isCommunityActive = location.pathname === '/workspace-community' && !isEventsView

  const navItems = isMarkusMember ? [
    { name: 'Community', href: '/workspace-community?program=markusai', icon: MessageSquare },
    { name: 'Digital Family Office', href: '/dashboard', icon: LayoutDashboard },
  ] : isVipClient ? [
    { name: 'VIP Weekend Mastermind', href: '/protection-workbook', icon: FileText },
    { name: 'Digital Family Office', href: '/dashboard', icon: LayoutDashboard },
  ] : [
    { name: 'Calendar', href: calendarHref, icon: Calendar, isCalendar: true },
    { name: 'Community', href: communityHref, icon: MessageSquare, isCommunity: true },
    { name: 'Classroom', href: classroomHref, icon: BookOpen },
  ]


  

  const workspaceItems = (isVipClient || isMarkusMember) ? [] : [
    ...(!isLite ? [{ name: 'Actions', href: '/dashboard?tab=office&view=actions', icon: ClipboardList }, { name: 'Markus AI', href: '/dashboard?tab=markus', icon: Bot }] : []),
    ...(!isFamilyMember ? [{ name: 'Trust Creation', href: '/trust-creation', icon: ScrollText }] : []),
    ...(!isFamilyMember ? [{ name: 'Succession Planning', href: '/succession-planning', icon: Sprout }] : []),
    { name: 'Members', href: '/workspace-members', icon: Users },
  ]

  const truHeirsItems = isLite ? [] : [
    ...(isMarkusMember ? [{ name: 'Actions', href: '/dashboard?tab=office&view=actions', icon: ClipboardList }, { name: 'Markus AI', href: '/dashboard?tab=markus', icon: Bot }] : []),
    { name: 'Family Estate', href: '/dashboard?tab=estate', icon: Users },
    { name: 'Dashboard', href: '/dashboard', icon: LayoutDashboard },
    { name: 'Family documents', href: '/dashboard?tab=office&view=documents', icon: FileText },
    { name: 'Banking', href: '/digital-family-office?view=banking', icon: Landmark },
    { name: 'Reports', href: '/digital-family-office?view=reports', icon: BarChart3 },
    { name: 'Taxes', href: '/digital-family-office?view=taxes', icon: Calculator },
    { name: 'Rules & activity', href: '/digital-family-office?view=rules', icon: ListChecks },
    ...(!isMarkusMember ? [{ name: 'Governance', href: '/dashboard?tab=governance', icon: Shield }] : []),
    { name: 'Giving & budget', href: '/dashboard?tab=office&view=giving', icon: HeartPulse },
  ]

  const boardroomItems = boardroomTools.map(({ tool, name, href }) => ({ name, href, icon: tool === 'stock_finder' ? ScanSearch : NotebookPen }))

  const moreItems = [...workspaceItems, ...truHeirsItems, ...boardroomItems]

  const adminItems = (isAdmin || isOwner) && !isLite ? [
    { name: 'Client Metrics', href: '/client-metrics', icon: BarChart3 },
    { name: 'Admin Settings', href: '/admin-settings', icon: Shield },
    { name: 'Client Retention', href: '/client-retention', icon: HeartPulse },
  ] : []

  const isMoreItemActive = (href: string) => {
    const [path, query] = href.split('?')
    if (location.pathname !== path) return false
    if (!query) return !location.search
    const expected = new URLSearchParams(query)
    const actual = new URLSearchParams(location.search)
    return Array.from(expected.entries()).every(([k, v]) => actual.get(k) === v)
  }
  const isMoreActive = [...moreItems, ...adminItems].some(i => isMoreItemActive(i.href))

  return (
    <div className="fixed bottom-0 left-0 right-0 z-50 md:hidden px-4 pb-[max(0.75rem,env(safe-area-inset-bottom))]">
      <nav className="bg-sidebar backdrop-blur-xl rounded-full px-4 shadow-lg">
        <div className="flex items-center justify-around h-14">
          {navItems.map((item) => {
            const active = (item as any).isCommunity
              ? isCommunityActive
              : (item as any).isCalendar
                ? (location.pathname === '/workspace-community' && isEventsView)
                : isActive(item.href)

            const Icon = item.icon

            if ((item as any).isCommunity && userCommunities.length > 1) {
              return (
                <button
                  key={item.name}
                  onClick={handleCommunityClick}
                  className="flex items-center justify-center"
                >
                  <div className={cn(
                    "flex items-center gap-2 px-3 py-2 rounded-full transition-all duration-300",
                    active
                      ? "bg-card text-foreground shadow-lg"
                      : "text-sidebar-foreground/70 hover:text-sidebar-foreground active:scale-95"
                  )}>
                    <Icon className="h-5 w-5 flex-shrink-0" />
                    {active && (
                      <span className="text-xs font-semibold whitespace-nowrap animate-in slide-in-from-left-2 fade-in duration-300">
                        {item.name}
                      </span>
                    )}
                  </div>
                </button>
              )
            }

            return (
              <NavLink
                key={item.name}
                to={item.href}
                className="flex items-center justify-center"
              >
                <div className={cn(
                  "relative flex items-center gap-2 px-3 py-2 rounded-full transition-all duration-300",
                  active
                    ? "bg-card text-foreground shadow-lg"
                    : "text-sidebar-foreground/70 hover:text-sidebar-foreground active:scale-95"
                )}>
                  <div className="relative">
                    <Icon className="h-5 w-5 flex-shrink-0" />
                  </div>
                  {active && (
                    <span className="text-xs font-semibold whitespace-nowrap animate-in slide-in-from-left-2 fade-in duration-300">
                      {item.name}
                    </span>
                  )}
                </div>
              </NavLink>
            )
          })}

          {/* More button */}
          <Sheet open={moreOpen} onOpenChange={setMoreOpen}>
            <button
              type="button"
              aria-label="More"
              onPointerDown={(e) => {
                e.preventDefault()
                e.stopPropagation()
                if (typeof document !== 'undefined') document.body.style.pointerEvents = ''
                setMoreOpen(true)
              }}
              onClick={(e) => {
                e.preventDefault()
                if (!moreOpen) setMoreOpen(true)
              }}
              className="flex items-center justify-center min-w-[44px] min-h-[44px] touch-manipulation select-none"
            >
              <div className={cn(
                "relative flex items-center gap-2 px-3 py-2 rounded-full transition-all duration-300 pointer-events-none",
                isMoreActive
                  ? "bg-card text-foreground shadow-lg"
                  : "text-sidebar-foreground/70 active:scale-95"
              )}>
                <LayoutGrid className="h-5 w-5 flex-shrink-0" />
                {actionCount > 0 && !isMoreActive && (
                  <span className="absolute -top-0.5 right-1 h-2.5 w-2.5 rounded-full bg-secondary ring-2 ring-sidebar" />
                )}
                {isMoreActive && (
                  <span className="text-xs font-semibold whitespace-nowrap">
                    More
                  </span>
                )}
              </div>
            </button>

            <SheetContent side="bottom" className="rounded-t-3xl px-4 pt-3 pb-8 max-h-[75vh] overflow-hidden flex flex-col">
              {/* Handle */}
              <div className="flex justify-center mb-4 flex-shrink-0">
                <div className="w-10 h-1 rounded-full bg-border" />
              </div>

              <div className="space-y-1 overflow-y-auto flex-1 -mx-1 px-1">
                {/* Workspace Section */}
                {workspaceItems.length > 0 && <div className="pt-1 pb-1 px-3">
                  <p className="text-[10px] font-semibold text-muted-foreground uppercase tracking-widest">Workspace</p>
                </div>}
                {workspaceItems.map((item) => {
                  const Icon = item.icon
                  const active = isMoreItemActive(item.href)
                  return (
                    <button
                      key={item.href}
                      onClick={() => { navigate(item.href); setMoreOpen(false) }}
                      className={cn(
                        "w-full flex items-center gap-3 px-3 py-3 rounded-xl text-sm font-medium transition-colors",
                        active
                          ? "bg-accent/10 text-accent"
                          : "text-foreground hover:bg-muted/50 active:bg-muted"
                      )}
                    >
                      <Icon className="h-4 w-4 flex-shrink-0" />
                      <span className="flex-1 text-left">{item.name}</span>
                      {item.name === 'Actions' && actionCount > 0 && (
                        <span className="inline-flex items-center justify-center min-w-[20px] h-5 px-1.5 rounded-full bg-secondary text-secondary-foreground text-[11px] font-bold">
                          {actionCount}
                        </span>
                      )}
                      <ChevronRight className="h-3.5 w-3.5 text-muted-foreground/50" />
                    </button>
                  )
                })}

                {/* Digital Family Office Section */}
                {truHeirsItems.length > 0 && <div className="pt-2 pb-1 px-3">
                  <p className="text-[10px] font-semibold text-muted-foreground uppercase tracking-widest">Digital Family Office</p>
                </div>}
                {truHeirsItems.map((item) => {
                  const Icon = item.icon
                  const active = isMoreItemActive(item.href)
                  return (
                    <button
                      key={item.href}
                      onClick={() => { navigate(item.href); setMoreOpen(false) }}
                      className={cn(
                        "w-full flex items-center gap-3 px-3 py-3 rounded-xl text-sm font-medium transition-colors",
                        active
                          ? "bg-accent/10 text-accent"
                          : "text-foreground hover:bg-muted/50 active:bg-muted"
                      )}
                    >
                      <Icon className="h-4 w-4 flex-shrink-0" />
                      <span className="flex-1 text-left">{item.name}</span>
                      {item.name === 'Actions' && actionCount > 0 && (
                        <span className="inline-flex items-center justify-center min-w-[20px] h-5 px-1.5 rounded-full bg-secondary text-secondary-foreground text-[11px] font-bold">
                          {actionCount}
                        </span>
                      )}
                      <ChevronRight className="h-3.5 w-3.5 text-muted-foreground/50" />
                    </button>
                  )
                })}

                {boardroomItems.length > 0 && <div className="pt-2 pb-1 px-3">
                  <p className="text-[10px] font-semibold text-muted-foreground uppercase tracking-widest">Boardroom tools</p>
                </div>}
                {boardroomItems.map((item) => {
                  const Icon = item.icon
                  return (
                    <button
                      key={item.href}
                      onClick={() => { navigate(item.href); setMoreOpen(false) }}
                      className={cn(
                        "w-full flex items-center gap-3 px-3 py-3 rounded-xl text-sm font-medium transition-colors",
                        location.pathname === item.href
                          ? "bg-accent/10 text-accent"
                          : "text-foreground hover:bg-muted/50 active:bg-muted"
                      )}
                    >
                      <Icon className="h-4 w-4 flex-shrink-0" />
                      <span className="flex-1 text-left">{item.name}</span>
                      <ChevronRight className="h-3.5 w-3.5 text-muted-foreground/50" />
                    </button>
                  )
                })}

                {adminItems.length > 0 && (
                  <>
                    <div className="pt-2 pb-1 px-3">
                      <p className="text-[10px] font-semibold text-muted-foreground uppercase tracking-widest">Admin</p>
                    </div>
                    {adminItems.map((item) => {
                      const Icon = item.icon
                      const active = location.pathname === item.href
                      return (
                        <button
                          key={item.href}
                          onClick={() => { navigate(item.href); setMoreOpen(false) }}
                          className={cn(
                            "w-full flex items-center gap-3 px-3 py-3 rounded-xl text-sm font-medium transition-colors",
                            active
                              ? "bg-accent/10 text-accent"
                              : "text-foreground hover:bg-muted/50 active:bg-muted"
                          )}
                        >
                          <Icon className="h-4 w-4 flex-shrink-0" />
                          <span className="flex-1 text-left">{item.name}</span>
                          <ChevronRight className="h-3.5 w-3.5 text-muted-foreground/50" />
                        </button>
                      )
                    })}
                  </>
                )}

                {/* Profile & Logout */}
                <div className="pt-3 border-t border-border/30 mt-2">
                  <button
                    onClick={() => { navigate('/profile-settings'); setMoreOpen(false) }}
                    className="w-full flex items-center gap-3 px-3 py-3 rounded-xl text-sm font-medium text-foreground hover:bg-muted/50 active:bg-muted transition-colors"
                  >
                    <Settings className="h-4 w-4 flex-shrink-0" />
                    <span className="flex-1 text-left">Profile Settings</span>
                    <ChevronRight className="h-3.5 w-3.5 text-muted-foreground/50" />
                  </button>
                  <button
                    onClick={() => { signOut(); setMoreOpen(false) }}
                    className="w-full flex items-center gap-3 px-3 py-3 rounded-xl text-sm font-medium text-destructive hover:bg-destructive/10 transition-colors"
                  >
                    <LogOut className="h-4 w-4" />
                    <span>Log out</span>
                  </button>
                </div>
              </div>
            </SheetContent>
          </Sheet>
        </div>
      </nav>

      {/* Community Picker Sheet */}
      <Sheet open={communityPickerOpen} onOpenChange={setCommunityPickerOpen}>
        <SheetContent side="bottom" className="rounded-t-3xl px-4 pt-3 pb-8 max-h-[50vh] overflow-hidden flex flex-col">
          <div className="flex justify-center mb-4 flex-shrink-0">
            <div className="w-10 h-1 rounded-full bg-border" />
          </div>
          <h3 className="text-sm font-semibold text-foreground px-3 mb-3">Choose Community</h3>
          <div className="space-y-1 overflow-y-auto flex-1">
            {pickerCommunities.map((community) => {
              const isCurrentCommunity = location.pathname === '/workspace-community' && new URLSearchParams(location.search).get('program') === community.slug
              return (
                <button
                  key={community.slug}
                  onClick={() => {
                    navigate(communityProgramHref(community.slug))
                    setCommunityPickerOpen(false)
                  }}
                  className={cn(
                    "w-full flex items-center gap-3 px-3 py-3 rounded-xl text-sm font-medium transition-colors",
                    isCurrentCommunity
                      ? "bg-secondary/10 text-secondary"
                      : "text-foreground hover:bg-muted/50 active:bg-muted"
                  )}
                >
                  <MessageSquare className="h-4 w-4 flex-shrink-0" />
                  <span className="flex-1 text-left">{community.label}</span>
                  {isCurrentCommunity && (
                    <span className="text-[10px] font-medium text-secondary bg-secondary/10 px-2 py-0.5 rounded-full">Active</span>
                  )}
                  <ChevronRight className="h-3.5 w-3.5 text-muted-foreground/50" />
                </button>
              )
            })}
            {(isAdmin || isOwner) && (
              <Button
                variant="ghost"
                onClick={() => { navigate('/protection-workbook'); setCommunityPickerOpen(false) }}
                className="h-auto w-full justify-start gap-3 px-3 py-3 text-sm"
              >
                <FileText className="h-4 w-4 shrink-0" />
                <span className="text-left">VIP Weekend Mastermind</span>
              </Button>
            )}
          </div>
        </SheetContent>
      </Sheet>
    </div>
  )
}
