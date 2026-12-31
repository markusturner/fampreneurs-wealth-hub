export interface CommunityGroupSummary {
  id: string
  name: string
  description: string | null
  image_url: string | null
  order_index: number | null
}

// Fixed row ids, so renaming a community in settings never moves it.
export const HEIRS_AND_SHARES_COMMUNITY_ID = '566b6657-ff96-47cf-9548-79ebe22156e4'
export const LEGACY_INNER_CIRCLE_COMMUNITY_ID = '3948275b-06bf-4731-a89f-e0850e26f0e4'

// These groups already have dedicated navigation or classroom treatment.
const BUILT_IN_COMMUNITY_NAMES = new Set([
  'Community',
  'Family Business University',
  'The Family Business University',
  'The Trust Vault',
  'The Family Vault',
  'The Private Estate Accelerator',
  'The Family Business Accelerator',
  'The Legacy InnerCircle',
  'The Succession Society',
  'The Family Fortune Mastermind',
  'The Family Legacy: VIP Weekend',
  'Markus AI',
  'Markus AI Members',
])

export function isCustomCommunityGroup(group: Pick<CommunityGroupSummary, 'name'>) {
  return !BUILT_IN_COMMUNITY_NAMES.has(group.name)
}

export function communityProgramHref(program: string) {
  return `/workspace-community?program=${encodeURIComponent(program)}`
}

// Notification links store the raw community name, so an "&" in it would cut the name short.
export function communityProgramFromSearch(search: string) {
  const raw = search.match(/[?&]program=(.*?)(?=&(?:post|view|category)=|$)/)?.[1]
  if (!raw?.includes('&')) return new URLSearchParams(search).get('program') || ''
  // Only a bare "&" followed by a space belongs to the name; other parameters keep their meaning.
  const name = raw.match(/^.*?(?=&(?!\s|%20|\+)|$)/)?.[0] ?? raw
  try { return decodeURIComponent(name.replace(/\+/g, ' ')) } catch { return name }
}

// Puts Heirs & Shares Boardroom directly before The Legacy InnerCircle and leaves the rest as is.
// `keyOf` returns a community id, or the 'tffm' program code for the built-in Legacy InnerCircle entry.
// Without The Legacy InnerCircle in the list it goes to `fallbackIndex`, or stays where it was.
export function placeHeirsAndShares<T>(items: T[], keyOf: (item: T) => string, fallbackIndex?: number): T[] {
  const current = items.findIndex(item => keyOf(item) === HEIRS_AND_SHARES_COMMUNITY_ID)
  if (current < 0) return items
  const rest = items.filter((_, index) => index !== current)
  const legacy = rest.findIndex(item => ['tffm', LEGACY_INNER_CIRCLE_COMMUNITY_ID].includes(keyOf(item)))
  const target = legacy >= 0 ? legacy : fallbackIndex ?? current
  return [...rest.slice(0, target), items[current], ...rest.slice(target)]
}

export function customCommunityCourseSections<T extends { community_ids: string[] }>(
  groups: CommunityGroupSummary[],
  courses: T[],
) {
  return groups.filter(isCustomCommunityGroup).map(group => ({
    group,
    courses: courses.filter(course => (course.community_ids || []).includes(group.id)),
  }))
}

// Custom communities for the staff screen, with Heirs & Shares Boardroom first when it exists.
export function manageableCommunities<T extends Pick<CommunityGroupSummary, 'id' | 'name'>>(groups: T[]) {
  const custom = groups.filter(isCustomCommunityGroup)
  return [
    ...custom.filter(group => group.id === HEIRS_AND_SHARES_COMMUNITY_ID),
    ...custom.filter(group => group.id !== HEIRS_AND_SHARES_COMMUNITY_ID),
  ]
}

// One database "or" filter per typed word, so "Jane Doe" matches first and last name together.
export function memberSearchFilters(search: string) {
  return search.trim().split(/\s+/).filter(Boolean).slice(0, 5).map(word => {
    const pattern = `%${word.replace(/[\\%_]/g, '\\$&')}%`
    const quoted = `"${pattern.replace(/[\\"]/g, '\\$&')}"`
    return ['display_name', 'first_name', 'last_name', 'email'].map(column => `${column}.ilike.${quoted}`).join(',')
  })
}

// Which memberships change when staff save a person's programs. Only communities that belong to a
// program are ever removed, so custom communities stay as they are.
export function programMembershipChanges(
  groups: Pick<CommunityGroupSummary, 'id' | 'name'>[],
  programCommunityNames: string[],
  selectedCommunityNames: string[],
  currentGroupIds: string[],
) {
  const idsFor = (names: string[]) => new Set(groups.filter(group => names.includes(group.name)).map(group => group.id))
  const wanted = idsFor(selectedCommunityNames)
  const managed = idsFor(programCommunityNames)
  return {
    toAdd: [...wanted].filter(id => !currentGroupIds.includes(id)),
    toRemove: currentGroupIds.filter(id => managed.has(id) && !wanted.has(id)),
  }
}
