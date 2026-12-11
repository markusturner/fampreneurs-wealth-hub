import { expect, test } from 'bun:test'
import { COMMUNITY_OPTIONS, CONTENT_PATH, SOFTWARE_ENTRY_PATH, communityAccess } from '../src/lib/software-navigation'

test('Enter opens the main software and Content opens the original content page', () => {
  expect(SOFTWARE_ENTRY_PATH).toBe('/dashboard')
  expect(CONTENT_PATH).toBe('/classroom')
})

test('one eligible community opens directly without a picker', () => {
  const access = communityAccess('The Trust Vault', [])
  expect(access.canPickCommunity).toBe(false)
  expect(access.primaryHref).toBe('/workspace-community?program=tfv')
  expect(access.communities.map(({ code }) => code)).toEqual(['tfv'])
})

test('members with several communities can switch between every eligible community', () => {
  const access = communityAccess('The Legacy InnerCircle', [])
  expect(access.canPickCommunity).toBe(true)
  expect(access.communities.map(({ code }) => code)).toEqual(['tfv', 'tfba', 'tffm'])
  expect(access.primaryHref).toBe('/workspace-community?program=tffm')
})

test('owners can switch among all communities', () => {
  const access = communityAccess(null, [], true)
  expect(access.canPickCommunity).toBe(true)
  expect(access.communities.map(({ code }) => code)).toEqual(COMMUNITY_OPTIONS.map(({ code }) => code))
  expect(access.canSeeMarkusCommunity).toBe(true)
})

test('Markus AI appears for its members without granting access to other program members', () => {
  expect(communityAccess('Markus AI').canSeeMarkusCommunity).toBe(true)
  expect(communityAccess('The Trust Vault', ['markusai']).canSeeMarkusCommunity).toBe(true)
  expect(communityAccess('The Trust Vault', ['tfv']).canSeeMarkusCommunity).toBe(false)
})

test('Lite members retain direct access to their FBU community', () => {
  const access = communityAccess('Family Business University', [])
  expect(access.canPickCommunity).toBe(false)
  expect(access.primaryHref).toBe('/workspace-community?program=fbu')
})
