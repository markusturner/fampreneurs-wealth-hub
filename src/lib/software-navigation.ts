import { expandProgramCodes, profileProgramCodes, type ProgramCode } from './programs'
import { hasMarkusCommunityAccess } from './markus-member'

export const SOFTWARE_ENTRY_PATH = '/dashboard'
export const CONTENT_PATH = '/classroom'

export const COMMUNITY_OPTIONS: { code: ProgramCode; label: string }[] = [
  { code: 'tfv', label: 'The Trust Vault' },
  { code: 'tfba', label: 'The Private Estate Accelerator' },
  { code: 'tffm', label: 'The Legacy InnerCircle' },
]

export function communityAccess(programName?: string | null, programs: string[] = [], staff = false) {
  const eligible = staff
    ? ['tfv', 'tfba', 'tffm'] as ProgramCode[]
    : expandProgramCodes([...profileProgramCodes(programName), ...programs])
  const communities = COMMUNITY_OPTIONS.filter(({ code }) => eligible.includes(code))
  const primaryCode = staff
    ? communities[0]?.code || 'tfv'
    : eligible[eligible.length - 1] || 'fbu'
  return {
    communities,
    canSeeMarkusCommunity: staff || hasMarkusCommunityAccess(programName, programs),
    primaryCode,
    canPickCommunity: staff || communities.length > 1,
    primaryHref: `/workspace-community?program=${primaryCode}`,
  }
}
