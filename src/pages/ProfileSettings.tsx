import { useAuth } from '@/contexts/AuthContext'
import { useState } from 'react'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { AffiliateProgram } from '@/components/dashboard/affiliate-program'
import { AffiliateLinksManager } from '@/components/dashboard/affiliate-links-manager'
import { AccountSettings } from '@/components/dashboard/account-settings'
import { TruHeirsBillingCard } from '@/components/dashboard/truheirs-billing-card'
import { DesktopPushToggle } from '@/components/dashboard/web-push-prompt'
import { Badge } from '@/components/ui/badge'
import { Settings, User, Link2, Shield, Lock } from 'lucide-react'
import { TwoFactorSetup } from '@/components/auth/two-factor-setup'
import { SecurityActions } from '@/components/auth/SecurityActions'
import { PrivacyCenter } from '@/components/settings/PrivacyCenter'

import { useSearchParams } from 'react-router-dom'
import { useIsMobile } from '@/hooks/use-mobile'
import { useIsAdminOrOwner } from '@/hooks/useIsAdminOrOwner'

export function ProfileSettings() {
  const { isAdminOrOwner } = useIsAdminOrOwner()
  const { profile, user } = useAuth()
  const isMobile = useIsMobile()
  const [searchParams] = useSearchParams()
  const [settingsTab, setSettingsTab] = useState(searchParams.get('tab') === 'privacy' ? 'privacy' : 'account')

  return (
    <div className="profile-settings container mx-auto py-3 md:py-6 px-3 sm:px-4 space-y-4 md:space-y-6 pb-16 md:pb-6">
      <div className="flex items-start justify-between gap-4">
        <div className="flex items-center gap-2 md:gap-4 min-w-0 flex-1">
          <div className="min-w-0 flex-1">
            <h1 className="text-xl md:text-3xl font-bold truncate">Profile Settings</h1>
            <p className="text-sm md:text-base text-muted-foreground hidden sm:block">
              Manage your account and affiliate settings
            </p>
          </div>
        </div>
        <div className="flex flex-col sm:flex-row gap-1 sm:gap-2 shrink-0">
          {profile && (
            <Badge variant="secondary" className="text-xs">
              <User className="h-3 w-3 mr-1" />
              {profile.display_name || profile.first_name || 'User'}
            </Badge>
          )}
        </div>
      </div>

      <Tabs value={settingsTab} onValueChange={setSettingsTab} className="space-y-4 md:space-y-6">
        <div className="overflow-x-auto scrollbar-hide -mx-3 px-3 md:mx-0 md:px-0">
          <TabsList className={`inline-flex w-max min-w-full justify-start xl:grid xl:w-full ${isAdminOrOwner ? 'xl:grid-cols-5' : 'xl:grid-cols-4'}`}>
            <TabsTrigger value="account" className="flex shrink-0 items-center gap-1.5 md:gap-2 text-xs sm:text-sm whitespace-nowrap px-3">
              <User className="h-4 w-4 shrink-0" />
              {isMobile ? "Account" : "Account Settings"}
            </TabsTrigger>
            <TabsTrigger value="security" className="flex shrink-0 items-center gap-1.5 md:gap-2 text-xs sm:text-sm whitespace-nowrap px-3">
              <Shield className="h-4 w-4 shrink-0" />
              Security
            </TabsTrigger>
            <TabsTrigger value="privacy" className="flex shrink-0 items-center gap-1.5 md:gap-2 text-xs sm:text-sm whitespace-nowrap px-3">
              <Lock className="h-4 w-4 shrink-0" />
              Privacy
            </TabsTrigger>
            <TabsTrigger value="affiliate" className="flex shrink-0 items-center gap-1.5 md:gap-2 text-xs sm:text-sm whitespace-nowrap px-3">
              <Settings className="h-4 w-4 shrink-0" />
              Referral
            </TabsTrigger>
            {isAdminOrOwner && (
              <TabsTrigger value="affiliate-manager" className="flex shrink-0 items-center gap-1.5 md:gap-2 text-xs sm:text-sm whitespace-nowrap px-3">
                <Link2 className="h-4 w-4 shrink-0" />
                {isMobile ? "Links" : "Affiliate Links"}
              </TabsTrigger>
            )}
          </TabsList>
        </div>

        <TabsContent value="account" className="space-y-4">
          <TruHeirsBillingCard />
          <DesktopPushToggle />
          <AccountSettings />
        </TabsContent>

        <TabsContent value="security" className="space-y-4">
          <TwoFactorSetup
            email={user?.email || ''}
            onComplete={() => {}}
            onSkip={() => setSettingsTab('account')}
          />
          <SecurityActions />
        </TabsContent>

        <TabsContent value="privacy">
          <PrivacyCenter />
        </TabsContent>

        <TabsContent value="affiliate">
          <AffiliateProgram />
        </TabsContent>

        {isAdminOrOwner && (
          <TabsContent value="affiliate-manager">
            <AffiliateLinksManager />
          </TabsContent>
        )}
      </Tabs>
    </div>
  )
}

export default ProfileSettings
