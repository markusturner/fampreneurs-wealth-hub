export type MarkusTier = 'plus' | 'pro'
export type MarkusBilling = 'monthly' | 'annual'
export type MarkusOfferPlan = `${MarkusTier}_${MarkusBilling}`
export const MARKUS_PRIVATE_URL = 'https://calendly.com/turnermarkus50/pea-yt?utm_source=markus-ai'

// New sales offer only. Legacy subscriptions and member entitlements stay unchanged.
export const MARKUS_OFFER = {
  plus: {
    name: 'Plus', monthly: 297, annual: 2970,
    line: 'See everything you own in one place.',
    features: ['1 person', 'Markus AI by text, 24/7', 'Net worth dashboard', 'Exposure check', 'Private document vault', 'Markus AI Members community', 'TruHeirs iPhone app'],
  },
  pro: {
    name: 'Pro', monthly: 497, annual: 4970,
    line: 'Run your family, trusts and companies.',
    features: ['Everything in Plus', 'Up to 5 family members', 'Track trusts and companies', 'Talk to Markus AI by voice (60 minutes per month)', 'Books: banking, reports and taxes', 'Advisor access', 'Family tree and family calendar'],
  },
} as const

export const MARKUS_INVITE_ONLY = {
  name: 'Invite Only',
  line: 'Work directly with Markus and his team.',
  features: ['Everything in Pro', "Hands-on help from Markus's team", 'Direct access to Markus and his team', 'Apply, then book a call to see if it is a fit'],
} as const

export function offerPlan(tier: MarkusTier, billing: MarkusBilling): MarkusOfferPlan { return `${tier}_${billing}` }
export function parseOfferPlan(value: string | null): { tier: MarkusTier; billing: MarkusBilling } {
  switch (value) {
    case 'plus_annual': return { tier: 'plus', billing: 'annual' }
    case 'pro_monthly': return { tier: 'pro', billing: 'monthly' }
    case 'pro_annual': return { tier: 'pro', billing: 'annual' }
    default: return { tier: 'plus', billing: 'monthly' }
  }
}
export function offerPrice(tier: MarkusTier, billing: MarkusBilling): string {
  return `$${MARKUS_OFFER[tier][billing].toLocaleString('en-US')}`
}

export const MARKUS_COMPARISON = [
  ['Built-in AI guidance', 'Interpret the data yourself', true, true, true],
  ['Trained on how Markus teaches', 'Bring your own planning method', true, true, 'Direct access to his team'],
  ['Built-in net worth dashboard', 'Track balances and performance', true, true, true],
  ['Built-in asset exposure check', 'Review risks with your advisors', true, true, true],
  ['Family document vault', 'Store and organize your files', true, true, true],
  ['Private member community', 'Find a peer group separately', true, true, true],
  ['People included', 'Set up household access', '1', 'Up to 5', 'Your family'],
  ["Calls in Markus's AI voice", 'Choose a separate voice assistant', false, '60 min per month', true],
  ['Trust and company tracking', 'Maintain ownership records', false, true, true],
  ['Books: banking, reports, taxes', 'Run your finance workflows', false, true, true],
  ['Advisor access', 'Share records with your advisors', false, true, true],
  ['Family tree and calendar', 'Coordinate your family plan', false, true, true],
  ["Hands-on help from Markus's team", 'Arrange hands-on help separately', false, false, true],
  ['How to join', 'Choose and set up your tools', 'Start Plus button', 'Start Pro button', 'Apply for an invitation'],
] as const
