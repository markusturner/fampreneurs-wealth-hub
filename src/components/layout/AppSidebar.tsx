import { isMarkusMemberProgram, MARKUS_NAV } from '@/lib/markus-member'
import { MARKUS_NAV_ICONS, isMarkusNavActive } from '@/components/markus/MarkusNav'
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
  HeartHandshake,
  Lock,
  LogOut,
  MessageSquare,
  Search,
  Shield,
  Users,
  BarChart3,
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
import { COMMUNITY_OPTIONS, CONTENT_PATH, communityAccess } from "@/lib/software-navigation"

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
}

function NavItem({ label, icon: Icon, href, active, locked, onClick, children, defaultOpen = false, className: extraClassName }: NavItemProps) {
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
      <button
        onClick={handleClick}
        className={cn(
          "w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm transition-all duration-200",
          "hover:bg-sidebar-accent/60 group",
          active && !hasChildren && "bg-accent/20 text-accent font-medium",
          locked && "opacity-60",
          extraClassName
        )}
      >
        <Icon className={cn("h-4 w-4 flex-shrink-0", active && !hasChildren && "text-accent", extraClassName && extraClassName)} />
        <span className="flex-1 text-left truncate">{label}</span>
        {locked && <Lock className="h-3.5 w-3.5 text-muted-foreground" />}
        {hasChildren && !locked && (
          <ChevronDown className={cn("h-4 w-4 text-muted-foreground transition-transform", open && "rotate-180")} />
        )}
      </button>
      {hasChildren && open && !locked && (
        <div className="ml-4 pl-3 border-l border-sidebar-border space-y-0.5 mt-0.5">
          {children}
        </div>
      )}
    </div>
  )
}

function SubNavItem({ label, href, active, onClick }: { label: string; href?: string; active?: boolean; onClick?: () => void }) {
  const navigate = useNavigate()
  return (
    <button
      onClick={() => { if (href) navigate(href); else if (onClick) onClick() }}
      className={cn(
        "w-full text-left px-3 py-2 rounded-lg text-sm transition-colors",
        "hover:bg-sidebar-accent/60",
        active && "bg-accent/20 text-accent font-medium"
      )}
    >
      {label}
    </button>
  )
}

const DFO_PAGES = [
  { label: 'Dashboard', href: '/dashboard' },
  { label: 'Family Office', href: '/digital-family-office' },
  { label: 'Family Constitution', href: '/family-constitution' },
  { label: 'Family Calendar', href: '/calendar' },
  { label: 'Family Members', href: '/members' },
]

// Search suggestions with access requirements
const SEARCH_SUGGESTIONS = [
  { label: 'Dashboard', path: '/dashboard', requiresSubscription: true },
  { label: 'Family Office', path: '/digital-family-office', requiresSubscription: true },
  { label: 'Family Constitution', path: '/family-constitution', requiresSubscription: true },
  { label: 'Calendar', path: '/calendar', requiresSubscription: true },
  { label: 'Members', path: '/members', requiresSubscription: true },
  { label: 'Community', path: '/workspace-community', requiresSubscription: false },
  { label: 'Content', path: CONTENT_PATH, requiresSubscription: false },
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
  const currentPath = location.pathname
  const [pricingOpen, setPricingOpen] = useState(false)
  const [pricingProgram, setPricingProgram] = useState<ProgramId | undefined>(undefined)
  const [searchOpen, setSearchOpen] = useState(false)
  const [searchQuery, setSearchQuery] = useState('')
  const searchInputRef = useRef<HTMLInputElement>(null)

  // Admins/owners always have access. Users explicitly granted truheirs_access by admin (e.g. invited trustees)
  // also get full access without needing a Stripe subscription.
  const hasTruHeirsAccess = isAdmin || isOwner || profile?.truheirs_access === true || (subscriptionStatus.subscribed || subscriptionStatus.loading)
  // TruHeirs Lite users (FBU community only) — hide Trust, Succession, DFO, Admin
  const isLite = subscriptionStatus.isLite && !isAdmin && !isOwner && profile?.truheirs_access !== true
  const isMarkusMember = isMarkusMemberProgram(profile?.program_name) && !isAdmin && !isOwner
  const { communities: entitledCommunities, primaryHref, canPickCommunity } = communityAccess(
    profile?.program_name,
    subscriptionStatus.programs || [],
    isAdmin || isOwner,
  )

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

  return (
    <aside className={cn("flex flex-col w-64 h-screen sticky top-0 bg-sidebar text-sidebar-foreground", className)}>
      {/* Logo & Brand */}
      <div className="flex items-center gap-3 px-5 py-5">
        <img src="/lovable-uploads/f9de210b-406b-4d7d-9a44-c0e6e5114825.png" alt="TruHeirs Logo" className="w-10 h-10 object-contain" />
        <span className="font-montserrat font-bold text-lg text-sidebar-foreground">TruHeirs</span>
      </div>



      <ScrollArea className="flex-1 px-3 py-1">
        {/* WORKSPACE - show if not family-office-only, OR if user has a program assigned (admin-invited users) */}
        {isMarkusMember && (
          <>
            <div className="mb-1">
              <p className="px-3 py-1.5 text-xs font-semibold text-muted-foreground uppercase tracking-wider">Markus AI</p>
            </div>
            <div className="space-y-0.5">
              {MARKUS_NAV.map(item => item.key === 'dfo' ? (
                <NavItem key={item.key} label={item.label} icon={MARKUS_NAV_ICONS.dfo} defaultOpen={DFO_PAGES.some(p => p.href === currentPath)}>
                  {DFO_PAGES.map(p => <SubNavItem key={p.href} label={p.label} href={p.href} active={isActive(p.href)} />)}
                </NavItem>
              ) : (
                <NavItem key={item.key} label={item.label} icon={MARKUS_NAV_ICONS[item.key]} href={item.href} active={isMarkusNavActive(item.href, currentPath, location.search)} />
              ))}
            </div>
          </>
        )}
        {!isMarkusMember && (!isFamilyOfficeOnly || isAdmin || isOwner || isFamilyMember || !!profile?.program_name) && (
          <>
            <div className="mb-1">
              <p className="px-3 py-1.5 text-xs font-semibold text-muted-foreground uppercase tracking-wider">Markus AI</p>
            </div>
            <div className="space-y-0.5 mb-5">
              <NavItem label="Markus AI" icon={Bot} href={`${primaryHref}${primaryHref.includes('?') ? '&' : '?'}category=coach`} active={currentPath === "/workspace-community" && location.search.includes('category=coach')} />
              <NavItem label="Voice Call" icon={MARKUS_NAV_ICONS.voice} href="/dashboard/voice" active={isActive("/dashboard/voice")} />
              <NavItem label="Knowledge Base" icon={MARKUS_NAV_ICONS.knowledge} href="/dashboard/knowledge" active={isActive("/dashboard/knowledge")} />
              <NavItem label="Memories" icon={MARKUS_NAV_ICONS.memories} href="/dashboard/memories" active={isActive("/dashboard/memories")} />
            </div>
            <div className="mb-1">
              <p className="px-3 py-1.5 text-xs font-semibold text-muted-foreground uppercase tracking-wider">Community</p>
            </div>
            <div className="space-y-0.5">
              {canPickCommunity ? (
                <NavItem label="Community" icon={MessageSquare} defaultOpen={currentPath.includes("/workspace-community")}>
                  {entitledCommunities.map((community) => (
                    <SubNavItem
                      key={community.code}
                      label={community.label}
                      href={`/workspace-community?program=${community.code}`}
                      active={currentPath === "/workspace-community" && location.search.includes(`program=${community.code}`)}
                    />
                  ))}
                </NavItem>
              ) : (
                <NavItem
                  label="Community"
                  icon={MessageSquare}
                  href={primaryHref}
                  active={currentPath === "/workspace-community"}
                />
              )}
              <NavItem label="Content" icon={BookOpen} href={CONTENT_PATH} active={currentPath === CONTENT_PATH || currentPath.startsWith(`${CONTENT_PATH}/`)} />
              <NavItem label="Members" icon={Users} href="/workspace-members" active={isActive("/workspace-members")} />
              <NavItem label="Calendar" icon={Calendar} href="/workspace-calendar" active={isActive("/workspace-calendar")} />

            </div>
          </>
        )}

        {/* DIGITAL FAMILY OFFICE — hidden for Lite; Markus members reach it from their own menu */}
        {!isLite && !isMarkusMember && (
          <>
            <div className="mb-1 mt-5">
              <p className="px-3 py-1.5 text-xs font-semibold text-muted-foreground uppercase tracking-wider">Digital Family Office</p>
            </div>
            <div className="space-y-0.5">
              <NavItem label="Family Estate" icon={Users} href="/dashboard?tab=estate" active={currentPath === "/dashboard" && new URLSearchParams(location.search).get('tab') === 'estate'} locked={!hasTruHeirsAccess} onClick={() => handleLockedClick('fbu')} />
              <NavItem label="Dashboard" icon={LayoutDashboard} href="/dashboard" active={currentPath === "/dashboard" && !new URLSearchParams(location.search).get('tab')} locked={!hasTruHeirsAccess} onClick={() => handleLockedClick('fbu')} />
              <NavItem label="Family Office" icon={Home} href="/digital-family-office" active={isActive("/digital-family-office") || (currentPath === "/dashboard" && new URLSearchParams(location.search).get('tab') === 'office')} locked={!hasTruHeirsAccess} onClick={() => handleLockedClick('fbu')} />
              <NavItem label="Governance" icon={Landmark} href="/dashboard?tab=governance" active={currentPath === "/dashboard" && new URLSearchParams(location.search).get('tab') === 'governance'} locked={!hasTruHeirsAccess} onClick={() => handleLockedClick('fbu')} />
              <NavItem label="Handoff" icon={HeartHandshake} href="/dashboard?tab=handoff" active={isActive("/handoff") || (currentPath === "/dashboard" && new URLSearchParams(location.search).get('tab') === 'handoff')} locked={!hasTruHeirsAccess} onClick={() => handleLockedClick('fbu')} />
            </div>
          </>
        )}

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
