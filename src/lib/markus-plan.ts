// New Markus AI plans. Earlier Markus AI members ("legacy") keep the access they had.
export type MarkusPlanTier = 'plus' | 'pro' | 'legacy'

export function markusPlanTier(subscriptionTier?: string | null): MarkusPlanTier | null {
  const tier = (subscriptionTier || '').trim().toLowerCase()
  if (tier === 'markus ai plus') return 'plus'
  if (tier === 'markus ai pro') return 'pro'
  if (tier === 'markus ai') return 'legacy'
  return null
}

// Pro-only areas: Books, Family Estate, family members, advisors, family tree and calendar, voice calls.
const PLUS_BLOCKED_PREFIXES = ['/digital-family-office', '/members', '/calendar', '/family-constitution', '/handoff']
const PLUS_BLOCKED_TABS = ['estate', 'governance', 'handoff']
const PLUS_BLOCKED_VIEWS = ['banking', 'reports', 'taxes', 'rules', 'giving']

export function markusPlusPathAllowed(pathname: string, search: string): boolean {
  if (PLUS_BLOCKED_PREFIXES.some((p) => pathname === p || pathname.startsWith(p + '/'))) return false
  if (pathname === '/dashboard/voice') return false
  if (pathname === '/dashboard') {
    const q = new URLSearchParams(search)
    if (PLUS_BLOCKED_TABS.includes(q.get('tab') || '')) return false
    if (q.get('tool') === 'voice') return false
    if (PLUS_BLOCKED_VIEWS.includes(q.get('view') || '')) return false
  }
  return true
}

// Getting Started steps a Plus member cannot do.
export const PLUS_HIDDEN_STEPS = ['dfo', 'voice']
