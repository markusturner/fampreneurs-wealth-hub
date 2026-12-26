import { describe, expect, it } from 'vitest'
import { MARKUS_COMPARISON, MARKUS_INVITE_ONLY, MARKUS_OFFER, offerPlan, offerPrice, parseOfferPlan } from '../src/lib/markus-offer'

describe('new Markus sales offer', () => {
  it('Plus is 297 monthly and 2970 yearly, two months free', () => {
    expect(MARKUS_OFFER.plus.monthly).toBe(297)
    expect(MARKUS_OFFER.plus.annual).toBe(2970)
    expect(MARKUS_OFFER.plus.annual).toBe(MARKUS_OFFER.plus.monthly * 10)
  })
  it('Pro is 497 monthly and 4970 yearly, two months free', () => {
    expect(MARKUS_OFFER.pro.monthly).toBe(497)
    expect(MARKUS_OFFER.pro.annual).toBe(4970)
    expect(MARKUS_OFFER.pro.annual).toBe(MARKUS_OFFER.pro.monthly * 10)
  })
  it('keeps each tier and billing choice through checkout', () => {
    for (const tier of ['plus', 'pro'] as const) for (const billing of ['monthly', 'annual'] as const) {
      expect(parseOfferPlan(offerPlan(tier, billing))).toEqual({ tier, billing })
    }
    expect(offerPrice('pro', 'annual')).toBe('$4,970')
  })
  it('never interprets an unknown plan as a legacy high-price checkout', () => {
    expect(parseOfferPlan('annual')).toEqual({ tier: 'plus', billing: 'monthly' })
    expect(parseOfferPlan('private')).toEqual({ tier: 'plus', billing: 'monthly' })
  })
  it('names the application tier Invite Only and uses included comparison checkmarks', () => {
    expect(MARKUS_INVITE_ONLY.name).toBe('Invite Only')
    expect(MARKUS_INVITE_ONLY.features.length).toBeGreaterThan(0)
    expect(MARKUS_COMPARISON.flat()).not.toContain('Discussed on your call')
  })
})
