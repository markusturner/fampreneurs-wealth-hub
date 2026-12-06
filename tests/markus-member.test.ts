import { describe, it, expect } from 'vitest'
import { isMarkusMemberProgram, markusPathAllowed, MARKUS_PLANS, MARKUS_NAV } from '../src/lib/markus-member'

describe('Markus AI members', () => {
  it('prices are $1,000 monthly and $8,997 annual', () => {
    expect(MARKUS_PLANS.monthly.amount).toBe(1000)
    expect(MARKUS_PLANS.annual.amount).toBe(8997)
  })
  it('only Markus-only accounts are restricted', () => {
    expect(isMarkusMemberProgram('Markus AI')).toBe(true)
    expect(isMarkusMemberProgram('The Trust Vault, Markus AI')).toBe(false)
    expect(isMarkusMemberProgram(null)).toBe(false)
  })
  it('allows Markus AI, the family office and the Markus community only', () => {
    expect(markusPathAllowed('/dashboard/voice', '')).toBe(true)
    expect(markusPathAllowed('/digital-family-office', '')).toBe(true)
    expect(markusPathAllowed('/workspace-community', '?program=markusai')).toBe(true)
    expect(markusPathAllowed('/classroom', '')).toBe(false)
  })
  it('blocks The Trust Vault community', () => {
    expect(markusPathAllowed('/workspace-community', '?program=tfv')).toBe(false)
  })
  it('blocks The Private Estate Accelerator community', () => {
    expect(markusPathAllowed('/workspace-community', '?program=tfba')).toBe(false)
  })
  it('blocks The Legacy InnerCircle community', () => {
    expect(markusPathAllowed('/workspace-community', '?program=tffm')).toBe(false)
  })
  it('blocks higher-program trust, succession and VIP workbook pages', () => {
    expect(markusPathAllowed('/trust-creation', '')).toBe(false)
    expect(markusPathAllowed('/succession-planning', '')).toBe(false)
    expect(markusPathAllowed('/protection-workbook', '')).toBe(false)
  })
  it('lets Markus members open their own course lessons and Markus tool pages', () => {
    expect(markusPathAllowed('/classroom/abc', '')).toBe(true)
    expect(markusPathAllowed('/dashboard/memories', '')).toBe(true)
    expect(markusPathAllowed('/dashboard/skills', '')).toBe(true)
  })
  it('left menu follows the requested order and has no Markus AI chat page', () => {
    expect(MARKUS_NAV.map((n) => n.label)).toEqual(['Voice Call', 'Digital Family Office', 'Community', 'Courses', 'Knowledge Base', 'Memories', 'Skills'])
    expect(MARKUS_NAV.some((n) => n.href.startsWith('/markus-ai'))).toBe(false)
  })
})

import { mobileEntryPath } from '../src/lib/mobile-entry'
describe('Markus AI member entry', () => {
  it('phones open the family office first for Markus-only members', () => {
    expect(mobileEntryPath({ programName: 'Markus AI', isAdminOrOwner: false, softwareOnly: true })).toBe('/dashboard')
  })
})

describe('Markus AI member pages', () => {
  it('family office and community stay inside the Markus area', () => {
    const href = (key: string) => MARKUS_NAV.find((i) => i.key === key)?.href
    expect(href('dfo')).toBe('/dashboard')
    expect(href('community')).toBe('/workspace-community?program=markusai')
  })
})
