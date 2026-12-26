import { expect, test } from 'bun:test'
import { communityProgramHref, customCommunityCourseSections, isCustomCommunityGroup } from '../src/lib/community-groups'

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
