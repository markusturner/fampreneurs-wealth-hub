import { startTrademarks } from "./lib/trademark";
startTrademarks();

import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import { HelmetProvider } from "react-helmet-async";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { AuthProvider } from "@/contexts/AuthContext";
import { MeetingsProvider } from "@/contexts/MeetingsContext";
import { useZapierNotifications } from "@/hooks/useZapierNotifications";
import { ThemeProvider } from "@/components/theme-provider";
import { AppLayout } from "@/components/layout/AppLayout";
import { LegalConsentGate } from "@/components/legal/LegalConsentGate";
import { CookieConsentBanner } from "@/components/legal/CookieConsentBanner";
import CommunityGuidelines from "./pages/CommunityGuidelines";
import Disclaimer from "./pages/Disclaimer";
import Dmca from "./pages/Dmca";
import Dashboard from "./pages/Dashboard";
import Auth from "./pages/Auth";
import AuthFamily from "./pages/AuthFamily";
import SignUp from "./pages/SignUp";
import ThankYou from "./pages/ThankYou";
import InviteAccept from "./pages/InviteAccept";
import SetupLogin from "./pages/SetupLogin";
import Community from "./pages/Community";
import Courses from "./pages/Courses";
import Documents from "./pages/Documents";
import Members from "./pages/Members";
import Calendar from "./pages/Calendar";
import Investments from "./pages/Investments";
import StockFinder from "./pages/StockFinder";
import TradeJournal from "./pages/TradeJournal";
import WorkspaceCommunity from "./pages/WorkspaceCommunity";
import Classroom from "./pages/Classroom";
import CourseDetail from "./pages/CourseDetail";
import SOPDetail from "./pages/SOPDetail";
import WorkspaceMembers from "./pages/WorkspaceMembers";
import WorkspaceCalendar from "./pages/WorkspaceCalendar";
import MarkusGettingStarted from "./pages/MarkusGettingStarted";
import { MarkusVoicePage, MarkusCoursesPage, MarkusKnowledgePage, MarkusMemoriesPage, MarkusSkillsPage } from "./pages/MarkusTools";
import MarkusOnboarding from "./pages/MarkusOnboarding";
import MarkusLanding, { MarkusCheckout, MarkusThankYou } from "./pages/MarkusLanding";
import OnboardingSubmissions from "./pages/OnboardingSubmissions";


import FamilyConstitutionSetup from "./pages/FamilyConstitutionSetup";
import Search from "./pages/Search";

import Onboarding from "./pages/Onboarding";
import ProfileSettings from "./pages/ProfileSettings";
import AdminSettings from "./pages/AdminSettings";
import ClientMetrics from "./pages/ClientMetrics";
import ClientRetention from "./pages/ClientRetention";
import SurveyPublic from "./pages/SurveyPublic";
import HandoffAccept from "./pages/HandoffAccept";
import NotFound from "./pages/NotFound";
import TutorialVideos from "./pages/TutorialVideos";
import Help from "./pages/Help";
import Contact from "./pages/Contact";
import ContactSupport from "./pages/ContactSupport";
import PrivacyPolicy from "./pages/PrivacyPolicy";
import Security from "./pages/Security";
import TermsOfService from "./pages/TermsOfService";
import CookiePolicy from "./pages/CookiePolicy";

import { MobileBottomNav } from "@/components/ui/mobile-bottom-nav";
import { SoftwareUpdateBanner } from "@/components/notifications/SoftwareUpdateBanner";
import TrustCreation from "./pages/TrustCreation";
import ProtectionWorkbook from "./pages/ProtectionWorkbook";
import AssetInventoryPreview from "./pages/AssetInventoryPreview";
import SuccessionPlanning from "./pages/SuccessionPlanning";
import TrustFormSubmissions from "./pages/TrustFormSubmissions";
import ProgramAgreement from "./pages/ProgramAgreement";
import ProgramAgreements from "./pages/ProgramAgreements";
import AgreementTemplates from "./pages/AgreementTemplates";
import OnboardingExplanation from "./pages/OnboardingExplanation";
import ProfilePhotoUpload from "./pages/ProfilePhotoUpload";
import ResetPassword from "./pages/ResetPassword";
import TrustDesignBooking from "./pages/TrustDesignBooking";
import Apply from "./pages/Apply";
import Welcome from "./pages/Welcome";


import { initializeMobileServices } from "./lib/mobile";
import "./index.css";

const queryClient = new QueryClient();

// Global keyboard shortcuts
document.addEventListener('keydown', (e) => {
  // Ctrl+K or Cmd+K to open search
  if ((e.ctrlKey || e.metaKey) && e.key === 'k') {
    e.preventDefault()
    window.location.href = '/search'
  }
})

// Fix mobile viewport height for consistent mobile UI - with proper cleanup
let viewportHeightInitialized = false

const setViewportHeight = () => {
  const vh = window.innerHeight * 0.01
  document.documentElement.style.setProperty('--vh', `${vh}px`)
}

if (!viewportHeightInitialized) {
  setViewportHeight()
  window.addEventListener('resize', setViewportHeight, { passive: true })
  window.addEventListener('orientationchange', setViewportHeight, { passive: true })
  viewportHeightInitialized = true
}

// Initialize mobile services
initializeMobileServices();

/** Wrap a page in the authenticated sidebar layout */
function WithLayout({ children }: { children: React.ReactNode }) {
  return <AppLayout>{children}</AppLayout>
}

function AppWithNotifications() {
  useZapierNotifications()
  return (
    <>
      <a href="#main-content" className="sr-only focus:not-sr-only focus:fixed focus:left-3 focus:top-3 focus:z-[100] focus:rounded-md focus:bg-background focus:px-4 focus:py-2 focus:text-foreground focus:shadow">
        Skip to main content
      </a>
      <LegalConsentGate />
      <CookieConsentBanner />
      <Routes>
        {/* Public routes - no sidebar */}
        <Route path="/" element={<Auth />} />
        <Route path="/apply" element={<Apply />} />
        <Route path="/markusturnerai" element={<MarkusLanding />} />
        <Route path="/markusturnerai/checkout" element={<MarkusCheckout />} />
        <Route path="/markusturnerai/thank-you" element={<MarkusThankYou />} />
        <Route path="/markusai" element={<Navigate to="/markusturnerai" replace />} />
        <Route path="/markus" element={<Navigate to="/markusturnerai" replace />} />
        <Route path="/auth" element={<Auth />} />
        <Route path="/auth/family" element={<AuthFamily />} />
        <Route path="/signup" element={<SignUp />} />
        <Route path="/thank-you" element={<ThankYou />} />
        <Route path="/invite/:token" element={<InviteAccept />} />
        <Route path="/setup-login" element={<SetupLogin />} />
        <Route path="/privacy-policy" element={<PrivacyPolicy />} />
        <Route path="/security" element={<Security />} />
        <Route path="/terms-of-service" element={<TermsOfService />} />
        <Route path="/cookie-policy" element={<CookiePolicy />} />
        <Route path="/community-guidelines" element={<CommunityGuidelines />} />
        <Route path="/disclaimer" element={<Disclaimer />} />
        <Route path="/dmca" element={<Dmca />} />
        <Route path="/onboarding-explanation" element={<OnboardingExplanation />} />
        <Route path="/onboarding" element={<Onboarding />} />
        <Route path="/program-agreement" element={<ProgramAgreement />} />
        <Route path="/profile-photo" element={<ProfilePhotoUpload />} />
        <Route path="/trust-design-booking" element={<TrustDesignBooking />} />
        <Route path="/reset-password" element={<ResetPassword />} />
        <Route path="/welcome" element={<Welcome />} />

        {/* Authenticated routes - with sidebar */}
        <Route path="/dashboard" element={<WithLayout><Dashboard /></WithLayout>} />
        <Route path="/community" element={<WithLayout><Community /></WithLayout>} />
        <Route path="/digital-family-office" element={<WithLayout><Community /></WithLayout>} />
        <Route path="/workspace-community" element={<WithLayout><WorkspaceCommunity /></WithLayout>} />
        <Route path="/classroom" element={<WithLayout><Classroom /></WithLayout>} />
        <Route path="/classroom/:courseId" element={<WithLayout><CourseDetail /></WithLayout>} />
        <Route path="/sops" element={<Navigate to="/classroom" replace />} />
        <Route path="/sops/:sopId" element={<WithLayout><SOPDetail /></WithLayout>} />
        <Route path="/workspace-members" element={<WithLayout><WorkspaceMembers /></WithLayout>} />
        <Route path="/workspace-calendar" element={<WithLayout><WorkspaceCalendar /></WithLayout>} />
        <Route path="/dashboard/start" element={<MarkusOnboarding />} />
        <Route path="/markus-ai/*" element={<Navigate to="/dashboard" replace />} />
        <Route path="/dashboard/voice" element={<WithLayout><MarkusVoicePage /></WithLayout>} />
        <Route path="/dashboard/courses" element={<WithLayout><MarkusCoursesPage /></WithLayout>} />
        <Route path="/dashboard/knowledge" element={<WithLayout><MarkusKnowledgePage /></WithLayout>} />
        <Route path="/dashboard/memories" element={<WithLayout><MarkusMemoriesPage /></WithLayout>} />
        <Route path="/dashboard/skills" element={<WithLayout><MarkusSkillsPage /></WithLayout>} />
        <Route path="/dashboard/getting-started" element={<WithLayout><MarkusGettingStarted /></WithLayout>} />
        <Route path="/messenger" element={<Navigate to="/workspace-community" replace />} />
        <Route path="/onboarding-submissions" element={<WithLayout><OnboardingSubmissions /></WithLayout>} />
        <Route path="/courses" element={<WithLayout><Courses /></WithLayout>} />
        <Route path="/documents" element={<WithLayout><Documents /></WithLayout>} />
        <Route path="/family-constitution" element={<WithLayout><Documents /></WithLayout>} />
        <Route path="/family-roundtable" element={<WithLayout><Dashboard /></WithLayout>} />
        <Route path="/family-constitution/setup" element={<WithLayout><FamilyConstitutionSetup /></WithLayout>} />
        <Route path="/calendar" element={<WithLayout><Calendar /></WithLayout>} />
        <Route path="/members" element={<WithLayout><Members /></WithLayout>} />
        <Route path="/handoff" element={<WithLayout><Dashboard /></WithLayout>} />

        <Route path="/investments" element={<WithLayout><Investments /></WithLayout>} />
        <Route path="/stock-finder" element={<WithLayout><StockFinder /></WithLayout>} />
        <Route path="/trade-journal" element={<WithLayout><TradeJournal /></WithLayout>} />
        <Route path="/profile-settings" element={<WithLayout><ProfileSettings /></WithLayout>} />
        <Route path="/admin-settings" element={<WithLayout><AdminSettings /></WithLayout>} />
        <Route path="/client-metrics" element={<WithLayout><ClientMetrics /></WithLayout>} />
        <Route path="/client-retention" element={<WithLayout><ClientRetention /></WithLayout>} />
        <Route path="/survey" element={<SurveyPublic />} />
        <Route path="/survey/:surveyId" element={<SurveyPublic />} />
        <Route path="/handoff/accept/:token" element={<HandoffAccept />} />
        <Route path="/tutorial-videos" element={<WithLayout><TutorialVideos /></WithLayout>} />
        <Route path="/help" element={<WithLayout><Help /></WithLayout>} />
        <Route path="/contact" element={<WithLayout><Contact /></WithLayout>} />
        <Route path="/contact-support" element={<ContactSupport />} />
        <Route path="/search" element={<WithLayout><Search /></WithLayout>} />
        <Route path="/protection-workbook" element={<WithLayout><ProtectionWorkbook /></WithLayout>} />
        <Route path="/trust-creation" element={<WithLayout><TrustCreation /></WithLayout>} />
        <Route path="/asset-inventory-preview" element={<WithLayout><AssetInventoryPreview /></WithLayout>} />
        <Route path="/asset-inventory-preview/:id" element={<WithLayout><AssetInventoryPreview /></WithLayout>} />
        <Route path="/succession-planning" element={<WithLayout><SuccessionPlanning /></WithLayout>} />
        <Route path="/trust-form-submissions" element={<WithLayout><TrustFormSubmissions /></WithLayout>} />
        <Route path="/program-agreements" element={<WithLayout><ProgramAgreements /></WithLayout>} />
        <Route path="/agreement-templates" element={<WithLayout><AgreementTemplates /></WithLayout>} />
        <Route path="/onboarding-submissions" element={<WithLayout><OnboardingSubmissions /></WithLayout>} />
        
        <Route path="/survey/" element={<SurveyPublic />} />
        <Route path="*" element={<NotFound />} />

      </Routes>
      <MobileBottomNav />
      <SoftwareUpdateBanner />
    </>
  )
}

const container = document.getElementById("root")!;
const w = window as unknown as { __app_root?: ReturnType<typeof createRoot> };
const root = w.__app_root ?? (w.__app_root = createRoot(container));
root.render(
  <StrictMode>
    <HelmetProvider>
      <QueryClientProvider client={queryClient}>
        <BrowserRouter>
          <ThemeProvider defaultTheme="light" storageKey="family-dashboard-theme">
            <AuthProvider>
              <MeetingsProvider>
                <AppWithNotifications />

                <Toaster />
              </MeetingsProvider>
            </AuthProvider>
          </ThemeProvider>
        </BrowserRouter>
      </QueryClientProvider>
    </HelmetProvider>
  </StrictMode>
);