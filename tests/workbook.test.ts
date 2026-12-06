import { test, expect } from 'bun:test'
import { welcomeSections, documentsToBring, buildStructure, formatSSN, formatBusinessPhone, WORKBOOK_DEFAULTS } from '../src/lib/workbook'
import { workbookSections } from '../src/lib/workbook-answers'

test('admins and owners access the workbook through Community, not a separate welcome section', () => {
  expect(welcomeSections(true, null)).toEqual(['community', 'content', 'dashboard'])
})
test('VIP Weekend clients see only DFO and workbook', () => {
  expect(welcomeSections(false, 'The Private Estate Accelerator (VIP Weekend)')).toEqual(['workbook', 'dashboard'])
})
test('other clients do not see the workbook', () => {
  expect(welcomeSections(false, 'The Trust Vault (TTV)')).not.toContain('workbook')
})
test('owning a home asks for the deed', () => {
  const docs = documentsToBring({ owns_home: 'yes', assets: [] }).flatMap(g => g.items)
  expect(docs).toContain('Recorded deed for each property')
})
test('no home means no deed', () => {
  const docs = documentsToBring({ owns_home: 'no', assets: [] }).flatMap(g => g.items)
  expect(docs).not.toContain('Recorded deed for each property')
})
test('gold asks for purchase receipts', () => {
  const docs = documentsToBring({ assets: [], commodities: ['Gold'] }).flatMap(g => g.items)
  expect(docs).toContain('Purchase receipts or certificates for metals')
})
test('revocable trust asks for signed copy', () => {
  const docs = documentsToBring({ assets: [], has_revocable: 'yes' }).flatMap(g => g.items)
  expect(docs).toContain('Full signed copy of the revocable trust')
})
test('offshore trust only shows with foreign assets', () => {
  expect(buildStructure({ assets: [], foreign_assets: 'no' })[0].key).toBe('family')
  expect(buildStructure({ assets: [], foreign_assets: 'yes' })[0].key).toBe('offshore')
})
test('the workbook form starts with empty social security and business phone fields', () => {
  expect(WORKBOOK_DEFAULTS.social_security_number).toBe('')
  expect(WORKBOOK_DEFAULTS.business_phone_number).toBe('')
})
test('social security numbers keep only digits and lay out as 123-45-6789', () => {
  expect(formatSSN('123456789')).toBe('123-45-6789')
  expect(formatSSN('12 345 678 9')).toBe('123-45-6789')
  expect(formatSSN('1234567890000')).toBe('123-45-6789')
  expect(formatSSN('12')).toBe('12')
})
test('business phone numbers keep only digits and lay out as (555) 123-4567', () => {
  expect(formatBusinessPhone('5551234567')).toBe('(555) 123-4567')
  expect(formatBusinessPhone('555 123 4567 ext 9')).toBe('(555) 123-4567')
  expect(formatBusinessPhone('55512')).toBe('(555) 12')
})
test('answered social security and business phone show under About You', () => {
  const about = workbookSections({ social_security_number: '123-45-6789', business_phone_number: '(555) 123-4567' })
    .find(s => s.title === 'About You')
  const labels = about ? about.fields.map(([, l]) => l) : []
  expect(labels).toContain('Social Security number')
  expect(labels).toContain('Business phone number')
})
test('blank social security and business phone are not shown as answers', () => {
  const sections = workbookSections({ social_security_number: '', business_phone_number: '' })
  expect(sections.some(s => s.fields.some(([k]) => k === 'social_security_number'))).toBe(false)
  expect(sections.some(s => s.fields.some(([k]) => k === 'business_phone_number'))).toBe(false)
})
