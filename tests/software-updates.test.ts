import { expect, test } from 'bun:test'
import { readReleaseUpdate } from '../supabase/functions/software-update-notification/release-update'

test('member update alerts include the published change summary', () => {
  const release = readReleaseUpdate({ data: { summary: 'Welcome now opens with Enter before email sign-in.' } })
  expect(release.summary).toBe('Welcome now opens with Enter before email sign-in.')
  expect(release.adminOnly).toBe(false)
})

test('staff-only admin, metrics and retention changes do not alert members', () => {
  for (const file of ['src/pages/AdminSettings.tsx', 'src/pages/ClientMetrics.tsx', 'src/pages/ClientRetention.tsx']) {
    expect(readReleaseUpdate({ data: { changed_files: [file], summary: 'Staff page update' } }).adminOnly).toBe(true)
  }
})

test('staff-only notes are removed from a mixed member update', () => {
  const release = readReleaseUpdate({ data: { changes: ['Admin Settings has a new report.', 'Family Office saves now work.'] } })
  expect(release.summary).toBe('Family Office saves now work.')
  expect(release.summary).not.toContain('Admin Settings')
})

test('duplicate-safe fallback still tells members to open the updated app', () => {
  expect(readReleaseUpdate({ data: {} }).summary).toContain('Open the app')
})
