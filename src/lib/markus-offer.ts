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
    features: ['Everything in Plus', 'Up to 5 family members', 'Track trusts and companies', 'Talk to Markus AI by voice (60 minutes per month)', 'AI bookkeeping guidance to organize and categorize transactions', 'Reconciliation guidance by voice, plus tools to check bank balances', 'Financial reporting: profit & loss and balance sheets', 'Tax strategy: estimate taxes and prepare records for your CPA', 'Advisor access', 'Family tree and family calendar'],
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
  ['Answers to trust and money questions', true, true, true, true],
  ['Guidance built on how Markus teaches', 'General-purpose guidance', true, true, 'Direct access to his team'],
  ['Built-in net worth dashboard', 'Analyze financial data; some tools connect accounts', true, true, true],
  ['Built-in asset exposure check', 'Ask for a risk review of the details you share', true, true, true],
  ['Family document vault', 'Upload files for analysis', true, true, true],
  ['Private Markus member community', 'Use a separate community', true, true, true],
  ['People in your family office', 'An AI account, not a family membership', '1', 'Up to 5', 'Your family'],
  ["Calls in Markus's AI voice", 'General AI voice conversations', false, '60 min per month', true],
  ['Trust and company tracking', 'Discuss records you provide', false, true, true],
  ['AI bookkeeping guidance and transaction categorization', 'Ask for help categorizing financial data', false, true, true],
  ['Reconciliation guidance by voice and bank balance checks', 'Talk through figures you provide', false, true, true],
  ['Financial reporting: profit & loss and balance sheets', 'Generate analysis from data you share', false, true, true],
  ['Tax strategy, estimates and CPA-ready records', 'Explain tax concepts and help organize information', false, true, true],
  ['Advisor access to your family office', 'Share AI output with your advisors', false, true, true],
  ['Family tree and calendar', 'Ask for help drafting a family plan', false, true, true],
  ["Hands-on help from Markus's team", 'Find professional support separately', false, false, true],
  ['How to join', 'Choose a general AI service', 'Start Plus button', 'Start Pro button', 'Apply for an invitation'],
] as const
