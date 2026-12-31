import { expect, test } from 'bun:test'
import {
  communityProgramFromSearch,
  communityProgramHref,
  customCommunityCourseSections,
  HEIRS_AND_SHARES_COMMUNITY_ID,
  isCustomCommunityGroup,
  manageableCommunities,
  memberSearchFilters,
  placeHeirsAndShares,
  programMembershipChanges,
} from '../src/lib/community-groups'
import { communityAccess } from '../src/lib/software-navigation'

const group = {
  id: 'deal-group',
  name: 'The Deal Boardroom',
  description: null,
  image_url: null,
  order_index: 7,
}

test('new communities get their own classroom section with their assigned courses', () => {
  const sections = customCommunityCourseSections([group], [
    { id: 'business-acquisition', community_ids: ['deal-group'] },
    { id: 'trust-course', community_ids: ['trust-group'] },
  ])

  expect(sections).toHaveLength(1)
  expect(sections[0].group.name).toBe('The Deal Boardroom')
  expect(sections[0].courses.map(course => course.id)).toEqual(['business-acquisition'])
})

test('built-in communities keep their existing classroom treatment', () => {
  expect(isCustomCommunityGroup({ name: 'The Legacy InnerCircle' })).toBe(false)
  expect(isCustomCommunityGroup(group)).toBe(true)
})

test('custom community links preserve spaces in the program name', () => {
  expect(communityProgramHref('The Deal Boardroom')).toBe('/workspace-community?program=The%20Deal%20Boardroom')
})

const heirs = { id: HEIRS_AND_SHARES_COMMUNITY_ID, name: 'Heirs & Shares Boardroom', description: null, image_url: null, order_index: 8 }

// Same composition as the sidebar: entitled programs, then custom communities in database order.
function navigationOrder(programName: string | null, customs: typeof group[], staff = false) {
  const { communities } = communityAccess(programName, [], staff)
  return placeHeirsAndShares([
    ...communities.map(c => ({ key: c.code as string, label: c.label })),
    ...customs.map(c => ({ key: c.id, label: c.name })),
  ], c => c.key, communities.length).map(c => c.label)
}

test('staff see Heirs & Shares directly before The Legacy InnerCircle', () => {
  expect(navigationOrder(null, [group, heirs], true)).toEqual([
    'The Trust Vault', 'The Private Estate Accelerator', 'Heirs & Shares Boardroom', 'The Legacy InnerCircle', 'The Deal Boardroom',
  ])
})

test('a member with only Heirs & Shares sees only that community', () => {
  expect(navigationOrder(null, [heirs])).toEqual(['Heirs & Shares Boardroom'])
})

test('without The Legacy InnerCircle it still follows the programs and precedes other custom communities', () => {
  expect(navigationOrder('The Private Estate Accelerator', [group, heirs])).toEqual([
    'The Trust Vault', 'The Private Estate Accelerator', 'Heirs & Shares Boardroom', 'The Deal Boardroom',
  ])
})

test('Legacy InnerCircle members do not get Heirs & Shares automatically', () => {
  expect(navigationOrder('The Legacy InnerCircle', [group])).toEqual([
    'The Trust Vault', 'The Private Estate Accelerator', 'The Legacy InnerCircle', 'The Deal Boardroom',
  ])
})

test('nothing changes while the community row does not exist', () => {
  const items = ['tfv', 'tfba', 'tffm', group.id]
  expect(placeHeirsAndShares(items, id => id, 3)).toEqual(['tfv', 'tfba', 'tffm', group.id])
})

test('renaming Heirs & Shares keeps its position', () => {
  expect(navigationOrder(null, [group, { ...heirs, name: 'A New Name' }], true)).toEqual([
    'The Trust Vault', 'The Private Estate Accelerator', 'A New Name', 'The Legacy InnerCircle', 'The Deal Boardroom',
  ])
})

test('links keep the "&" in the community name, including saved notification links', () => {
  expect(communityProgramHref(heirs.name)).toBe('/workspace-community?program=Heirs%20%26%20Shares%20Boardroom')
  const search = (href: string) => href.slice(href.indexOf('?'))
  expect(communityProgramFromSearch(search(communityProgramHref(heirs.name)))).toBe(heirs.name)
  expect(communityProgramFromSearch('?program=Heirs & Shares Boardroom&post=123')).toBe(heirs.name)
  expect(communityProgramFromSearch('?program=Heirs%20&%20Shares%20Boardroom&post=123')).toBe(heirs.name)
  expect(communityProgramFromSearch('?program=tfv&view=events')).toBe('tfv')
  expect(communityProgramFromSearch('?program=tfv&other=1')).toBe('tfv')
  expect(communityProgramFromSearch('?post=123')).toBe('')
})

test('the staff screen lists custom communities only, Heirs & Shares first', () => {
  const builtIn = { ...group, id: 'pea', name: 'The Private Estate Accelerator' }
  expect(manageableCommunities([builtIn, group, heirs]).map(c => c.name)).toEqual(['Heirs & Shares Boardroom', 'The Deal Boardroom'])
  expect(manageableCommunities([builtIn, group]).map(c => c.name)).toEqual(['The Deal Boardroom'])
})

test('member search matches every typed word and treats symbols as plain text', () => {
  const filters = memberSearchFilters('  Jane   Doe ')
  expect(filters).toHaveLength(2)
  expect(filters[0]).toBe('display_name.ilike."%Jane%",first_name.ilike."%Jane%",last_name.ilike."%Jane%",email.ilike."%Jane%"')
  expect(memberSearchFilters('a_b"),x')[0]).toStartWith(String.raw`display_name.ilike."%a\\_b\"),x%",`)
})

test('saving a user never removes a custom community', () => {
  const groups = [{ id: 'pea', name: 'The Private Estate Accelerator' }, { id: 'ttv', name: 'The Trust Vault' }, group, heirs]
  const programs = ['The Private Estate Accelerator', 'The Trust Vault']
  const current = ['pea', group.id, heirs.id]
  expect(programMembershipChanges(groups, programs, ['The Private Estate Accelerator'], current)).toEqual({ toAdd: [], toRemove: [] })
  expect(programMembershipChanges(groups, programs, ['The Trust Vault'], current)).toEqual({ toAdd: ['ttv'], toRemove: ['pea'] })
  expect(programMembershipChanges(groups, programs, [], current)).toEqual({ toAdd: [], toRemove: ['pea'] })
})
