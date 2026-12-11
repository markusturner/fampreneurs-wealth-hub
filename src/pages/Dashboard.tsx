import { PageTutorial } from '@/components/tutorials/PageTutorial'
import { isMarkusMemberProgram } from "@/lib/markus-member"
import { EducationalDisclaimer } from '@/components/legal/EducationalDisclaimer'
import { useEffect, useState } from 'react'
import { useNavigate, useLocation } from 'react-router-dom'
import { useAuth } from '@/contexts/AuthContext'
import { DashboardStats } from "@/components/dashboard/dashboard-stats"
import { OverviewSection } from "@/components/dashboard/overview-section"
import { Loader2 } from 'lucide-react'
import { FamilyToggleBar, type FamilyTab } from '@/components/layout/FamilyToggleBar'
import { useUserRole } from "@/hooks/useUserRole"
import { useTutorialVideo } from "@/hooks/useTutorialVideo"
import { TutorialVideoModal } from "@/components/dashboard/tutorial-video-modal"
import { supabase } from "@/integrations/supabase/client"
import { profileProgramCodes } from "@/lib/programs"
import { LockedPageOverlay } from "@/components/dashboard/LockedPageOverlay"

import { useSubscription } from "@/hooks/useSubscription"
import { useIsAdminOrOwner } from "@/hooks/useIsAdminOrOwner"
import { useOwnerRole } from "@/hooks/useOwnerRole"
import Community from '@/pages/Community'
import Documents from '@/pages/Documents'
import CalendarPage from '@/pages/Calendar'
import Members from '@/pages/Members'
import { AssetProtectionSection } from '@/components/dashboard/asset-protection-section'
import { OwnershipMap } from '@/components/dashboard/ownership-map'
import { HandoffPanel } from '@/components/dashboard/handoff-panel'
import { useDfoUsageTracking } from '@/hooks/useDfoUsageTracking'
import { OfficeProvider, OfficeControls } from '@/components/family-office/OfficeContext'
import { OfficeDashboard } from '@/components/family-office/OfficeDashboard'
import { OfficeEstate } from '@/components/family-office/OfficeEstate'
import { DfoDemoToggle } from '@/components/dashboard/dfo-demo-toggle'
import { OfficeCalendar } from '@/components/family-office/OfficeCalendar'
import { OfficeTree } from '@/components/family-office/OfficeTree'
import { OfficeGovernanceDemo } from '@/components/family-office/OfficeGovernanceDemo'
import { useDfoDemo } from '@/lib/dfo-demo'
import { DashboardMarkus } from '@/components/markus/DashboardMarkus'
import { Button } from '@/components/ui/button'


const Dashboard = () => {
  const { user, profile, loading } = useAuth()
  const demo = useDfoDemo()
  const { isFamilyOfficeOnly, isLoading: roleLoading } = useUserRole()
  const { isAdminOrOwner } = useIsAdminOrOwner()
  const { isOwner } = useOwnerRole(user?.id ?? null)
  const { subscriptionStatus } = useSubscription()
  const navigate = useNavigate()
  const location = useLocation()
  const { shouldShowTutorial, isLoading: tutorialLoading, markAsWatched } = useTutorialVideo(user?.id || null)
  const [manualTutorialOpen, setManualTutorialOpen] = useState(false)
  const [activeTab, setActiveTab] = useState<FamilyTab>(
    location.pathname === '/handoff' ? 'handoff' : new URLSearchParams(location.search).get('tab') === 'estate' ? 'estate' : 'dashboard'
  )

  const [govTab, setGovTab] = useState<'constitution' | 'calendar' | 'tree' | 'handoff'>('constitution')
  const [officeView, setOfficeView] = useState('banking')
  const [officeBankTab, setOfficeBankTab] = useState('accounts')
  const [officeBankSection, setOfficeBankSection] = useState('Bank & cards')
  const openOffice = (target: string, tab?: string, section?: string) => {
    if (target === 'estate') { setActiveTab('estate'); return }
    if (target === 'courses') { navigate(isMarkusMemberProgram(profile?.program_name) ? '/dashboard/courses' : '/courses'); return }
    setActiveTab('office')
    setOfficeView(target)
    if (tab) setOfficeBankTab(tab)
    if (section) setOfficeBankSection(section)
  }
  useDfoUsageTracking(user?.id, activeTab, activeTab === 'governance' ? govTab : null)


  // Only show tutorial if user actually has TruHeirs access
  const hasTruHeirsAccess = isAdminOrOwner || isOwner || profile?.truheirs_access === true || subscriptionStatus.subscribed
  const showTutorial = shouldShowTutorial && hasTruHeirsAccess

  // Governance + Handoff are Legacy InnerCircle (succession planning) only
  const inSuccessionProgram =
    profileProgramCodes(profile?.program_name).includes('tffm') ||
    subscriptionStatus.programs?.includes('tffm')
  const successionLocked = !(isAdminOrOwner || isOwner || inSuccessionProgram)

  const handleTutorialSkipped = async () => {
    if (!user?.id) return;
    try {
      await supabase.from("notifications").insert({
        sender_id: user.id,
        user_id: user.id,
        notification_type: "tutorial_reminder",
        title: "Tutorial Video Available",
        message: "You skipped the tutorial video. Watch it anytime to get started!",
        is_read: false,
      });
    } catch (error) {
      console.error("Error creating notification:", error);
    }
    markAsWatched();
  };

  useEffect(() => {
    if (!loading && !user) {
      navigate('/auth')
    }
  }, [user, loading, navigate])
  useEffect(() => {
    const t = new URLSearchParams(location.search).get('tab')
    if (location.pathname === '/handoff' || t === 'handoff') { setActiveTab('governance'); setGovTab('handoff') }
    else if (t === 'estate' || t === 'office' || t === 'governance') setActiveTab(t)
    if (!t && location.pathname !== '/handoff') setActiveTab('dashboard')
    const view = new URLSearchParams(location.search).get('view')
    if (view) setOfficeView(view)
  }, [location.pathname, location.search])

  if (loading || roleLoading) {
    return (
      <div className="flex items-center justify-center py-20">
        <div className="text-center">
          <Loader2 className="h-8 w-8 animate-spin mx-auto mb-4 text-accent" />
          <p className="text-muted-foreground">Loading your dashboard...</p>
        </div>
      </div>
    )
  }

  if (!user) return null
  if (new URLSearchParams(location.search).get('tab') === 'markus') return <DashboardMarkus />

  const displayName = profile?.display_name || profile?.first_name || 'Family'
  return (
    <OfficeProvider open={openOffice} inlineControls>
    <div className="px-3 sm:px-6 lg:px-8 pt-3 pb-6 space-y-4 max-w-full overflow-x-clip">
      <div className="md:hidden">
        <FamilyToggleBar value={activeTab} onChange={setActiveTab} />
      </div>
      <div className="flex flex-wrap items-center justify-between gap-3">
        {!(activeTab === 'office' && officeView === 'actions') && <OfficeControls />}
        {activeTab === 'estate' && <DfoDemoToggle />}
      </div>

      {activeTab === 'estate' ? (
        <OfficeEstate />
      ) : activeTab === 'dashboard' ? (
        <OfficeDashboard />
      ) : activeTab === 'office' ? (
        <Community showDemoToggle={false} view={officeView} onViewChange={setOfficeView} bankTab={officeBankTab} bankSection={officeBankSection} />
      ) : activeTab === 'governance' ? (
        <LockedPageOverlay locked={successionLocked} programFilter="tffm" title="Legacy InnerCircle Only">
          <div className="space-y-4">
            {!successionLocked && <PageTutorial topic="governance" />}
            <div className="flex justify-center">
              <div className="inline-flex max-w-full overflow-x-auto [scrollbar-width:none] items-center gap-1 rounded-full border border-border bg-card p-1 shadow-sm">
                {([
                  { key: 'constitution', label: 'Constitution' },
                  { key: 'calendar', label: 'Calendar' },
                  { key: 'tree', label: 'Family tree' },
                  { key: 'handoff', label: 'Handoff' },
                ] as const).map(({ key, label }) => (
                  <Button variant="ghost"
                    key={key}
                    onClick={() => setGovTab(key)}
                    className={`shrink-0 whitespace-nowrap rounded-full px-3 sm:px-4 py-1.5 text-xs sm:text-sm font-medium transition-all ${
                      govTab === key
                        ? 'bg-secondary text-secondary-foreground shadow-sm'
                        : 'text-muted-foreground hover:text-foreground hover:bg-muted/50'
                    }`}
                  >
                    {label}
                  </Button>
                ))}
              </div>
            </div>
            {govTab === 'constitution' ? demo ? <OfficeGovernanceDemo /> : <Documents /> : govTab === 'calendar' ? <OfficeCalendar /> : govTab === 'tree' ? <OfficeTree /> : <HandoffPanel />}
          </div>
        </LockedPageOverlay>
      ) : activeTab === 'handoff' ? (
        <LockedPageOverlay locked={successionLocked} programFilter="tffm" title="Legacy InnerCircle Only">
          <HandoffPanel />
        </LockedPageOverlay>
      ) : null}


      <EducationalDisclaimer className="mt-6" />
      {user && (showTutorial || manualTutorialOpen) && (
        <TutorialVideoModal
          isOpen={showTutorial || manualTutorialOpen}
          onClose={() => { markAsWatched(); setManualTutorialOpen(false); }}
          onWatched={() => { markAsWatched(); setManualTutorialOpen(false); }}
          onSkipped={() => { handleTutorialSkipped(); setManualTutorialOpen(false); }}
          userId={user.id}
        />
      )}
    </div>
    </OfficeProvider>
  );
};

export default Dashboard;
