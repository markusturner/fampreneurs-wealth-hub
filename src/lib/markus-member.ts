// Markus AI members get Markus AI tools, the Digital Family Office, their own community and their own courses.
export const MARKUS_COMMUNITY = 'markusai'

export const MARKUS_PLANS = {
  monthly: { label: 'Monthly', price: '$1,000', per: 'per month', amount: 1000 },
  annual: { label: 'Annual', price: '$8,997', per: 'per year', amount: 8997 },
} as const
export type MarkusPlan = keyof typeof MARKUS_PLANS

export function isMarkusMemberProgram(programName?: string | null): boolean {
  if (!programName) return false
  const names = programName.split(',').map((n) => n.trim()).filter(Boolean)
  // Only a Markus-only account is restricted; members of other programs keep their access.
  return names.length > 0 && names.every((n) => /^markus ai$/i.test(n))
}

const ALLOWED_PREFIXES = ['/dashboard', '/digital-family-office', '/documents', '/family-constitution', '/calendar', '/members', '/investments', '/profile-settings', '/handoff', '/stock-finder', '/trade-journal', '/contact']

export function markusPathAllowed(pathname: string, search: string): boolean {
  if (pathname === '/workspace-community') return new URLSearchParams(search).get('program') === MARKUS_COMMUNITY
  if (pathname === '/classroom') return new URLSearchParams(search).get('tab') === 'markus'
  // Course lessons retain their existing server-scoped access.
  if (pathname.startsWith('/classroom/')) return true
  return ALLOWED_PREFIXES.some((p) => pathname === p || pathname.startsWith(p + '/'))
}

// Left navigation for Markus-only members, in the order the owner asked for.
export const MARKUS_NAV = [
  { key: 'chat', label: 'Markus AI', href: '/dashboard?tab=markus' },
  { key: 'voice', label: 'Voice Call', href: '/dashboard?tab=markus&tool=voice' },
  { key: 'dfo', label: 'Digital Family Office', href: '/dashboard' },
  { key: 'community', label: 'Community', href: '/workspace-community?program=markusai' },
  { key: 'courses', label: 'Courses', href: '/classroom?tab=markus' },
  { key: 'knowledge', label: 'Knowledge Base', href: '/dashboard?tab=markus&tool=knowledge' },
  { key: 'memories', label: 'Memories', href: '/dashboard?tab=markus&tool=memories' },
  { key: 'skills', label: 'Skills', href: '/dashboard?tab=markus&tool=skills' },
] as const
export type MarkusNavKey = typeof MARKUS_NAV[number]['key']

// Pinned to the bottom of the Markus menu, apart from the main tools.
export const MARKUS_GETTING_STARTED = { label: 'Getting Started', href: '/dashboard?tab=office&view=actions' } as const

export const MARKUS_GETTING_STARTED_STEPS: { key: MarkusNavKey | 'apps'; title: string; body: string; action: string; href: string }[] = [
  { key: 'community', title: 'Introduce yourself', body: 'Say hello to other members in the private Markus AI community.', action: 'Open Community', href: '/workspace-community?program=markusai' },
  { key: 'apps', title: 'Download apps', body: 'Download the TruHeirs app on iPhone or Android to access your tools on your phone.', action: 'Open App Store', href: 'https://apps.apple.com/us/app/truheirs/id6755499709' },
  { key: 'dfo', title: 'Connect your bank accounts', body: 'Connect your bank so the AI bookkeeper can sort your money for you.', action: 'Open Banking', href: '/digital-family-office?view=banking' },
  { key: 'knowledge', title: 'Add to your Knowledge Base', body: 'Upload notes or files about your family and what you own. Markus uses them to give you better answers.', action: 'Open Knowledge Base', href: '/dashboard?tab=markus&tool=knowledge' },
  { key: 'courses', title: 'Watch a course', body: 'Learn the basics of mapping and protecting your family wealth at your own pace.', action: 'Open Courses', href: '/classroom?tab=markus' },
  { key: 'voice', title: 'Try a voice call', body: 'Talk to Markus out loud, just like a phone call. Your call notes save to your chats.', action: 'Start a call', href: '/dashboard?tab=markus&tool=voice' },
  { key: 'skills', title: 'Make your own skill', body: 'Create a skill so Markus handles a task the way you like it, every time.', action: 'Open Skills', href: '/dashboard?tab=markus&tool=skills' },
  { key: 'memories', title: 'Check your memories', body: 'See what Markus remembers about you. You can edit, delete or turn memory off.', action: 'Open Memories', href: '/dashboard?tab=markus&tool=memories' },
]

// Mirrors the server's community rule: any account whose program list names Markus AI
// (or that the server already lists as markusai) may open the Markus AI Members community.
export function hasMarkusCommunityAccess(programName?: string | null, programs: (string | null | undefined)[] = []): boolean {
  if (programs.some((p) => String(p || '').toLowerCase() === MARKUS_COMMUNITY)) return true
  return (programName || '').split(',').some((n) => /^markus ai$/i.test(n.trim()))
}
