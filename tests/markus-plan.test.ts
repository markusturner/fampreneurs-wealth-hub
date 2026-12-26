import { describe, expect, it } from 'vitest'
import { markusPlanTier, markusPlusPathAllowed } from '../src/lib/markus-plan'
import { buildUnifiedActions } from '../src/lib/unified-actions'
import { markusSubscriptionTier, markusTierForPrice } from '../supabase/functions/_shared/markus-offer'
import { MARKUS_COMPARISON } from '../src/lib/markus-offer'

describe('Markus plan access', () => {
  it('a Plus purchase is recorded as Plus, never Pro', () => {
    expect(markusSubscriptionTier('plus_monthly')).toBe('Markus AI Plus')
    expect(markusSubscriptionTier('plus_annual')).toBe('Markus AI Plus')
    expect(markusSubscriptionTier('pro_monthly')).toBe('Markus AI Pro')
    expect(markusSubscriptionTier('pro_annual')).toBe('Markus AI Pro')
    expect(markusTierForPrice('price_1UqjI2KKuJwlPZFrxMkMY9Cy')).toBe('Markus AI Plus')
    expect(markusTierForPrice('price_1UqjIIKKuJwlPZFrx7lvEevu')).toBe('Markus AI Pro')
    expect(markusPlanTier('Markus AI Plus')).toBe('plus')
    expect(markusPlanTier('Markus AI Pro')).toBe('pro')
  })
  it('earlier Markus AI members keep their access', () => {
    expect(markusSubscriptionTier('annual')).toBe('Markus AI')
    expect(markusPlanTier('Markus AI')).toBe('legacy')
    expect(markusTierForPrice('price_other')).toBeNull()
  })
  it('Plus keeps text chat, dashboard, documents, community and courses', () => {
    for (const [path, search] of [['/dashboard', ''], ['/dashboard', '?tab=markus'], ['/dashboard', '?tab=markus&tool=knowledge'], ['/dashboard', '?tab=office&view=documents'], ['/dashboard', '?tab=office&view=actions'], ['/workspace-community', '?program=markusai'], ['/classroom', '?tab=markus']]) {
      expect(markusPlusPathAllowed(path, search)).toBe(true)
    }
  })
  it('Plus cannot open voice calls, Books, Family Estate, family members or calendar', () => {
    for (const [path, search] of [['/dashboard', '?tab=markus&tool=voice'], ['/dashboard/voice', ''], ['/digital-family-office', '?view=banking'], ['/digital-family-office', ''], ['/dashboard', '?tab=estate'], ['/dashboard', '?tab=office&view=reports'], ['/members', ''], ['/calendar', ''], ['/handoff', ''], ['/family-constitution', '']]) {
      expect(markusPlusPathAllowed(path, search)).toBe(false)
    }
  })
  it('Plus is not asked to connect a bank or try a voice call', () => {
    const base = { accounts: [], transactions: [], records: [] }
    const plus = buildUnifiedActions({ ...base, markusPlan: 'plus' }).all.map((i) => i.id)
    const pro = buildUnifiedActions({ ...base, markusPlan: 'pro' }).all.map((i) => i.id)
    expect(plus).not.toContain('gs:dfo')
    expect(plus).not.toContain('gs:voice')
    expect(pro).toContain('gs:dfo')
    expect(pro).toContain('gs:voice')
  })
  it('General AI is only credited with answering questions', () => {
    const credited = MARKUS_COMPARISON.filter((row) => row[1] !== false).map((row) => row[0])
    expect(credited).toEqual(['Answers to trust and money questions'])
  })
})
