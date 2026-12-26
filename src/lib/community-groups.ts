export interface CommunityGroupSummary {
  id: string
  name: string
  description: string | null
  image_url: string | null
  order_index: number | null
}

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

export function customCommunityCourseSections<T extends { community_ids: string[] }>(
  groups: CommunityGroupSummary[],
  courses: T[],
) {
  return groups.filter(isCustomCommunityGroup).map(group => ({
    group,
    courses: courses.filter(course => (course.community_ids || []).includes(group.id)),
  }))
}
