import { isMarkusMemberProgram } from '@/lib/markus-member'
import { useState, useRef, useEffect } from "react"
import { useNavigate, useLocation } from "react-router-dom"
import { cn } from "@/lib/utils"
import { useAuth } from "@/contexts/AuthContext"
import { useUserRole } from "@/hooks/useUserRole"
import { useOwnerRole } from "@/hooks/useOwnerRole"
import { useSubscription } from "@/hooks/useSubscription"
import { StripePaymentModal } from "@/components/dashboard/StripePaymentModal"
import {
  BookOpen,
  Bot,
  Calendar,
  ChevronDown,
  ClipboardList, FileText,
  HeartPulse,
  Home,
  LayoutDashboard,
  Landmark,
  Rocket,
  Lock,
  LogOut,
  MessageSquare,
  Search,
  Shield,
  Users,
  BarChart3,
  PanelLeftClose,
  PanelLeftOpen,
  ExternalLink,
  NotebookPen,
  ScanSearch,
} from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { ScrollArea } from "@/components/ui/scroll-area"
import { NotificationBell } from "@/components/dashboard/notification-bell"
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import type { ProgramId } from "@/lib/stripe-programs"
import { CONTENT_PATH, communityAccess } from "@/lib/software-navigation"
import { useActionItemsCount } from "@/hooks/useActionItemsCount"
import { useLegacyInnerCircle } from "@/hooks/useLegacyInnerCircle"
import { useBoardroomMenu } from "@/hooks/useToolAccess"
import { useCommunityGroups } from "@/hooks/useCommunityGroups"
import { communityProgramHref, isCustomCommunityGroup, placeHeirsAndShares } from "@/lib/community-groups"

interface NavItemProps {
  label: string
  icon: React.ComponentType<{ className?: string }>
  href?: string
  active?: boolean
  locked?: boolean
  onClick?: () => void
  children?: React.ReactNode
  defaultOpen?: boolean
  className?: string
  badge?: number
}

function NavItem({ label, icon: Icon, href, active, locked, onClick, children, defaultOpen = false, className: extraClassName, badge }: NavItemProps) {
  const [open, setOpen] = useState(defaultOpen)
  const navigate = useNavigate()
  const hasChildren = !!children

  const handleClick = () => {
    if (locked) {
      // Just navigate — the LockedPageOverlay on that page handles the blurred view + unlock prompt
      if (href) navigate(href)
      return
    }
    if (hasChildren) { setOpen(!open) }
    else if (href) { navigate(href) }
    else if (onClick) { onClick() }
  }

  return (
    <div>
      <Button variant="ghost" aria-expanded={hasChildren ? open : undefined}
        onClick={handleClick}
        className={cn(
          "w-full h-auto flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-normal transition-all duration-200",
          "hover:bg-sidebar-accent/60 group",
          active && !hasChildren && "bg-accent/20 text-accent font-medium",
          locked && "opacity-60",
          extraClassName
        )}
      >
        <Icon className={cn("h-4 w-4 flex-shrink-0", active && !hasChildren && "text-accent", extraClassName && extraClassName)} />
        <span className="flex-1 text-left truncate">{label}</span>
        {badge !== undefined && badge > 0 && (
          <span className="ml-auto inline-flex items-center justify-center min-w-[20px] h-5 px-1.5 rounded-full bg-secondary text-secondary-foreground text-[11px] font-bold shadow-sm">
            {badge}
          </span>
        )}
        {locked && <Lock className="h-3.5 w-3.5 text-muted-foreground" />}
        {hasChildren && !locked && (
          <ChevronDown className={cn("h-4 w-4 text-muted-foreground transition-transform", open && "rotate-180")} />
        )}
      </Button>
      {hasChildren && open && !locked && (
        <div className="ml-3 pl-2.5 border-l border-sidebar-border space-y-0.5 mt-0.5">
          {children}
        </div>
      )}
    </div>
  )
}

/** Opens another site in a new tab. */
function ExternalNavItem({ label, icon: Icon, href }: { label: string; icon: React.ElementType; href: string }) {
  return (
    <Button asChild variant="ghost" className="w-full h-auto flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-normal transition-all duration-200 hover:bg-sidebar-accent/60">
      <a href={href} target="_blank" rel="noopener">
        <Icon className="h-4 w-4 flex-shrink-0" />
        <span className="flex-1 text-left truncate">{label}</span>
        <ExternalLink aria-hidden className="h-3.5 w-3.5 text-muted-foreground" />
      </a>
    </Button>
  )
}

function SubNavItem({ label, href, active, onClick }: { label: string; href?: string; active?: boolean; onClick?: () => void }) {
  const navigate = useNavigate()
  return (
    <Button variant="ghost"
      onClick={() => { if (href) navigate(href); else if (onClick) onClick() }}
      className={cn(
        "w-full h-auto justify-start text-left px-2.5 py-2 rounded-lg text-sm font-normal transition-colors",
        "hover:bg-sidebar-accent/60",
        active && "bg-accent/20 text-accent font-medium"
      )}
    >
      {label}
    </Button>
  )
}

const DFO_PAGES = [
  { label: 'Dashboard', href: '/dashboard' },
  { label: 'Books', href: '/digital-family-office' },
  { label: 'Family Constitution', href: '/family-constitution' },
  { label: 'Family Calendar', href: '/calendar' },
  { label: 'Family Members', href: '/members' },
]

// Search suggestions with access requirements
const SEARCH_SUGGESTIONS = [
  { label: 'Dashboard', path: '/dashboard', requiresSubscription: true },
  { label: 'Books', path: '/digital-family-office', requiresSubscription: true },
  { label: 'Family documents', path: '/dashboard?tab=office&view=documents', requiresSubscription: true },
  { label: 'Giving & budget', path: '/dashboard?tab=office&view=giving', requiresSubscription: true },
  { label: 'Family Constitution', path: '/family-constitution', requiresSubscription: true },
  { label: 'Calendar', path: '/calendar', requiresSubscription: true },
  { label: 'Members', path: '/members', requiresSubscription: true },
  { label: 'Community', path: '/workspace-community', requiresSubscription: false },
  { label: 'Classroom', path: CONTENT_PATH, requiresSubscription: false },
  { label: 'Profile Settings', path: '/profile-settings', requiresSubscription: false },
  { label: 'Admin Settings', path: '/admin-settings', requiresAdmin: true },
  { label: 'Client Retention', path: '/client-retention', requiresAdmin: true },
]

export function AppSidebar({ className }: { className?: string }) {
  const location = useLocation()
  const navigate = useNavigate()
  const { user, profile, signOut } = useAuth()
  const { isAdmin, isFamilyOfficeOnly, isFamilyMember } = useUserRole()
  const { isOwner } = useOwnerRole(user?.id ?? null)
  const { subscriptionStatus } = useSubscription()
  const isInnerCircle = useLegacyInnerCircle()
  const boardroomTools = useBoardroomMenu()
  const currentPath = location.pathname
  const officeView = new URLSearchParams(location.search).get('view') || 'banking'
  const isBooksPage = currentPath === '/digital-family-office' || (currentPath === '/dashboard' && new URLSearchParams(location.search).get('tab') === 'office')
  const inBooks = isBooksPage && ['banking', 'reports', 'taxes', 'rules'].includes(officeView)
  const [pricingOpen, setPricingOpen] = useState(false)
  const [pricingProgram, setPricingProgram] = useState<ProgramId | undefined>(undefined)
  const [searchOpen, setSearchOpen] = useState(false)
  const [collapsed, setCollapsed] = useState(() => localStorage.getItem('sidebar-collapsed') === '1')
  const toggleCollapsed = () => setCollapsed(c => { localStorage.setItem('sidebar-collapsed', c ? '0' : '1'); return !c })
  const [searchQuery, setSearchQuery] = useState('')
  const searchInputRef = useRef<HTMLInputElement>(null)

  // Admins/owners always have access. Users explicitly granted truheirs_access by admin (e.g. invited trustees)
  // also get full access without needing a Stripe subscription.
  const hasTruHeirsAccess = isAdmin || isOwner || profile?.truheirs_access === true || (subscriptionStatus.subscribed || subscriptionStatus.loading)
  // TruHeirs Lite users (FBU community only) — hide Trust, Succession, DFO, Admin
  const isLite = subscriptionStatus.isLite && !isAdmin && !isOwner && profile?.truheirs_access !== true
  const actionCount = useActionItemsCount(!isLite)
  const isMarkusMember = isMarkusMemberProgram(profile?.program_name) && !isAdmin && !isOwner
  const { groups: communityGroups } = useCommunityGroups()
  const { communities: entitledCommunities, primaryHref, canPickCommunity, canSeeMarkusCommunity } = communityAccess(
    profile?.program_name,
    subscriptionStatus.programs || [],
    isAdmin || isOwner,
  )
  const customCommunities = communityGroups.filter(isCustomCommunityGroup)
  const communityNavItems = placeHeirsAndShares([
    ...entitledCommunities.map(community => ({ key: community.code as string, label: community.label, program: community.code as string })),
    ...customCommunities.map(community => ({ key: community.id, label: community.name, program: community.name })),
  ], community => community.key, entitledCommunities.length)
  const activeCommunityProgram = new URLSearchParams(location.search).get('program')
  const hasCommunityPicker = canPickCommunity || canSeeMarkusCommunity || customCommunities.length > 0
  const communityHomeHref = entitledCommunities.length === 0 && customCommunities.length > 0
    ? communityProgramHref(customCommunities[0].name)
    : primaryHref

  const filteredSuggestions = SEARCH_SUGGESTIONS.filter(s => {
    // Filter by access
    if (s.requiresAdmin && !isAdmin && !isOwner) return false
    if (s.requiresSubscription && !hasTruHeirsAccess) return false
    // Filter by query
    if (searchQuery && !s.label.toLowerCase().includes(searchQuery.toLowerCase())) return false
    return true
  })

  useEffect(() => {
    if (searchOpen) setTimeout(() => searchInputRef.current?.focus(), 100)
  }, [searchOpen])

  const isActive = (path: string) => currentPath === path
  const handleLockedClick = (programId?: ProgramId) => {
    setPricingProgram(programId)
    setPricingOpen(true)
  }

  const getInitials = () => {
    if (profile?.first_name && profile?.last_name) return `${profile.first_name.charAt(0)}${profile.last_name.charAt(0)}`
    if (profile?.display_name) {
      const names = profile.display_name.split(' ')
      return names.length > 1 ? `${names[0].charAt(0)}${names[names.length - 1].charAt(0)}` : names[0].charAt(0)
    }
    return "U"
  }

  if (collapsed) return (
    <aside className={cn("flex flex-col items-center w-14 h-screen sticky top-0 bg-sidebar text-sidebar-foreground py-5 gap-4", className)}>
      <img src="/lovable-uploads/f9de210b-406b-4d7d-9a44-c0e6e5114825.png" alt="TruHeirs Logo" className="w-8 h-8 object-contain" />
      <Button variant="ghost" size="icon" aria-label="Open sidebar" title="Open sidebar" onClick={toggleCollapsed}><PanelLeftOpen /></Button>
    </aside>
  )

  return (
    <aside className={cn("flex flex-col w-72 h-screen sticky top-0 bg-sidebar text-sidebar-foreground", className)}>
      {/* Logo & Brand */}
      <div className="flex items-center gap-3 px-5 py-5">
        <img src="/lovable-uploads/f9de210b-406b-4d7d-9a44-c0e6e5114825.png" alt="TruHeirs Logo" className="w-10 h-10 object-contain" />
        <span className="font-montserrat font-bold text-lg text-sidebar-foreground">TruHeirs</span>
        <Button variant="ghost" size="icon" className="ml-auto" aria-label="Minimize sidebar" title="Minimize sidebar" onClick={toggleCollapsed}><PanelLeftClose /></Button>
      </div>



      <ScrollArea className="flex-1 px-3 py-1">
        {(!isFamilyOfficeOnly || isAdmin || isOwner || isFamilyMember || !!profile?.program_name) && <>
          <p className="px-3 py-1.5 text-xs font-semibold text-muted-foreground uppercase">Community</p>
          <div className="space-y-0.5">
            {!isLite && <NavItem label="Actions" icon={ClipboardList} href="/dashboard?tab=office&view=actions" active={currentPath === '/dashboard' && location.search.includes('view=actions')} badge={actionCount} />}
            {!isLite && <>
              <NavItem label="Markus AI" icon={Bot} href="/dashboard?tab=markus" active={currentPath === '/dashboard' && location.search.includes('tab=markus')} />
            </>}
            {!isMarkusMember && (hasCommunityPicker ? <NavItem label="Community" icon={MessageSquare} defaultOpen={currentPath.includes('/workspace-community')}>
              {canSeeMarkusCommunity && <SubNavItem label="Markus AI" href="/workspace-community?program=markusai" active={currentPath === '/workspace-community' && location.search.includes('program=markusai')} />}
              {communityNavItems.map(community => <SubNavItem key={community.key} label={community.label} href={communityProgramHref(community.program)} active={currentPath === '/workspace-community' && activeCommunityProgram === community.program} />)}
            </NavItem> : <NavItem label="Community" icon={MessageSquare} href={communityHomeHref} active={currentPath === '/workspace-community'} />)}
            {isMarkusMember && <NavItem label="Community" icon={MessageSquare} defaultOpen><SubNavItem label="Markus AI" href="/workspace-community?program=markusai" active={currentPath === '/workspace-community' && location.search.includes('program=markusai')} /></NavItem>}
            <NavItem label="Classroom" icon={BookOpen} href={isMarkusMember ? '/classroom?tab=markus' : CONTENT_PATH} active={currentPath === CONTENT_PATH || currentPath.startsWith(`${CONTENT_PATH}/`)} />
          </div>
        </>}

        {!isLite && <>
          <p className="px-3 py-1.5 mt-5 text-xs font-semibold text-muted-foreground uppercase">Digital Family Office</p>
          <div className="space-y-0.5">
            <NavItem label="Family Estate" icon={Users} href="/dashboard?tab=estate" active={currentPath === '/dashboard' && location.search.includes('tab=estate')} locked={!hasTruHeirsAccess} />
            <NavItem label="Dashboard" icon={LayoutDashboard} href="/dashboard" active={currentPath === '/dashboard' && !location.search} locked={!hasTruHeirsAccess} />
            <NavItem label="Books" icon={Landmark} href="/digital-family-office" active={inBooks} defaultOpen={inBooks} locked={!hasTruHeirsAccess}>
              {[
                { label: 'Banking', view: 'banking' },
                { label: 'Reports', view: 'reports' },
                { label: 'Taxes', view: 'taxes' },
                { label: 'Rules & activity', view: 'rules' },
              ].map(item => <SubNavItem key={item.view} label={item.label} href={`/digital-family-office?view=${item.view}`} active={inBooks && officeView === item.view} />)}
            </NavItem>
            <NavItem label="Family documents" icon={FileText} href="/dashboard?tab=office&view=documents" active={isBooksPage && officeView === 'documents'} locked={!hasTruHeirsAccess} />
            {!isMarkusMember && isInnerCircle && <NavItem label="Governance" icon={Shield} href="/dashboard?tab=governance" active={currentPath === '/dashboard' && (location.search.includes('tab=governance') || location.search.includes('tab=handoff'))} locked={!hasTruHeirsAccess} />}
            {isInnerCircle && <NavItem label="Giving & budget" icon={HeartPulse} href="/dashboard?tab=office&view=giving" active={isBooksPage && officeView === 'giving'} locked={!hasTruHeirsAccess} />}
          </div>
        </>}

        {boardroomTools.length > 0 && <>
          <p className="px-3 py-1.5 mt-5 text-xs font-semibold text-muted-foreground uppercase">Boardroom tools</p>
          <div className="space-y-0.5">
            {boardroomTools.map(({ tool, name, href }) => <ExternalNavItem key={tool} label={name} icon={tool === 'stock_finder' ? ScanSearch : NotebookPen} href={href} />)}
          </div>
        </>}
      </ScrollArea>


      {/* Bottom section */}
      <div className="p-3 space-y-3">
        <div className="flex items-center justify-evenly">
          <Popover open={searchOpen} onOpenChange={setSearchOpen}>
            <PopoverTrigger asChild>
              <Button variant="ghost" size="icon" className="h-8 w-8 hover:bg-sidebar-accent/60 rounded-lg" title="Search">
                <Search className="h-4 w-4" />
              </Button>
            </PopoverTrigger>
            <PopoverContent side="right" align="end" className="w-64 p-2">
              <div className="relative mb-2">
                <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground" />
                <Input
                  ref={searchInputRef}
                  placeholder="Search..."
                  value={searchQuery}
                  onChange={e => setSearchQuery(e.target.value)}
                  className="pl-8 h-8 text-sm"
                  onKeyDown={e => {
                    if (e.key === 'Enter' && filteredSuggestions.length > 0) {
                      navigate(filteredSuggestions[0].path)
                      setSearchOpen(false)
                      setSearchQuery('')
                    }
                  }}
                />
              </div>
              <div className="max-h-48 overflow-y-auto space-y-0.5">
                {filteredSuggestions.map(s => (
                  <button key={s.path} className="w-full text-left px-2 py-1.5 rounded text-sm hover:bg-muted/50 transition-colors" onClick={() => { navigate(s.path); setSearchOpen(false); setSearchQuery('') }}>
                    {s.label}
                  </button>
                ))}
                {filteredSuggestions.length === 0 && <p className="text-xs text-muted-foreground text-center py-2">No results</p>}
              </div>
            </PopoverContent>
          </Popover>
          {!isLite && <Button variant="ghost" size="icon" title="Getting Started" aria-label="Getting Started" className="h-8 w-8 hover:bg-sidebar-accent/60" onClick={() => navigate('/dashboard?tab=office&view=actions')}><Rocket className="h-4 w-4" /></Button>}
          <NotificationBell />
        </div>

        {/* Profile */}
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <div className="flex items-center gap-3 px-2 py-2.5 rounded-xl hover:bg-sidebar-accent/60 cursor-pointer transition-smooth">
              <div className="w-9 h-9 rounded-full overflow-hidden ring-2 ring-accent/30">
                {profile?.avatar_url ? (
                  <img src={profile.avatar_url} alt="Profile" className="w-full h-full object-cover" />
                ) : (
                  <div className="w-full h-full bg-accent text-accent-foreground flex items-center justify-center text-xs font-bold">
                    {getInitials()}
                  </div>
                )}
              </div>
              <div className="flex-1 min-w-0 text-left">
                <p className="text-sm font-medium truncate text-sidebar-foreground">{profile?.display_name || "User"}</p>
                <p className="text-xs text-muted-foreground truncate">{profile?.family_role || "Member"}</p>
              </div>
            </div>
          </DropdownMenuTrigger>
          <DropdownMenuContent side="top" align="start" className="w-56">
            <DropdownMenuItem onClick={() => navigate("/profile-settings")}>
              <Users className="h-4 w-4 mr-2" /> Profile Settings
            </DropdownMenuItem>
            {(isAdmin || isOwner) && !isLite && (
              <>
                <DropdownMenuSeparator />
                <DropdownMenuItem onClick={() => navigate("/client-metrics")}>
                  <BarChart3 className="h-4 w-4 mr-2" /> Client Metrics
                </DropdownMenuItem>
                <DropdownMenuItem onClick={() => navigate("/admin-settings")}>
                  <Shield className="h-4 w-4 mr-2" /> Admin Settings
                </DropdownMenuItem>
                <DropdownMenuItem onClick={() => navigate("/client-retention")}>
                  <HeartPulse className="h-4 w-4 mr-2" /> Client Retention
                </DropdownMenuItem>
              </>
            )}
          </DropdownMenuContent>
        </DropdownMenu>


        <Button
          variant="ghost"
          className="w-full justify-start gap-2 text-destructive hover:text-destructive hover:bg-destructive/10 rounded-xl"
          onClick={signOut}
        >
          <LogOut className="h-4 w-4" />
          Log out
        </Button>
      </div>

      <StripePaymentModal open={pricingOpen} onOpenChange={setPricingOpen} programFilter={pricingProgram} title="Unlock TruHeirs" />
    </aside>
  )
}
