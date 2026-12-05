import { test, expect } from 'bun:test'
import { onboardingCompletion, canCheckMemberSetup } from '../src/lib/onboarding-status'

const member = { loading: false, roleLoading: false, hasUser: true, hasProfile: true, staff: false, skip: false, markus: false }
test('failed onboarding reads never mark a returning member incomplete', () => {
  expect(onboardingCompletion(null, { code: '42501' })).toBeNull()
})
test('successful empty onboarding reads still require new-member setup', () => {
  expect(onboardingCompletion(null, null)).toBe(false)
  expect(canCheckMemberSetup(member)).toBe(true)
})
test('existing onboarding records remain complete', () => {
  expect(onboardingCompletion({ id: 'completed' }, null)).toBe(true)
})
test('missing profiles cannot trigger onboarding redirects', () => {
  expect(canCheckMemberSetup({ ...member, hasProfile: false })).toBe(false)
})
test('failed owner checks cannot be treated as a regular-member account', () => {
  expect(canCheckMemberSetup({ ...member, roleError: { code: '42501' } })).toBe(false)
})
test('owners stay exempt from the member onboarding funnel', () => {
  expect(canCheckMemberSetup({ ...member, staff: true })).toBe(false)
})
test('Markus members use their own setup instead of the program onboarding funnel', () => {
  expect(canCheckMemberSetup({ ...member, markus: true })).toBe(false)
})