import { useAuth } from "@/contexts/AuthContext"
import { useSubscription } from "@/hooks/useSubscription"
import { useIsAdminOrOwner } from "@/hooks/useIsAdminOrOwner"
import { profileProgramCodes } from "@/lib/programs"

// Governance, Giving & budget and Legacy Documents are for The Legacy InnerCircle (tffm) members and staff only.
export function useLegacyInnerCircle() {
  const { profile } = useAuth()
  const { subscriptionStatus } = useSubscription()
  const { isAdminOrOwner } = useIsAdminOrOwner()
  return isAdminOrOwner || profileProgramCodes(profile?.program_name).includes('tffm') || !!subscriptionStatus.programs?.includes('tffm')
}
