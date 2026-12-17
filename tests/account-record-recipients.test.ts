import { expect, test } from 'bun:test'
import { accountRecordCredentialEmails } from '../src/lib/account-record-recipients'

const tremeka = {
  user_id: 'tremeka',
  email: 'MekaBayless@gmail.com',
  partner_group_id: 'bayless-household',
  linked_user_ids: ['robert'],
}
const robert = {
  user_id: 'robert',
  email: 'robertbayless@ymail.com',
  partner_group_id: 'bayless-household',
  linked_user_ids: ['tremeka'],
}
const unrelated = {
  user_id: 'unrelated',
  email: 'other@example.com',
  partner_group_id: null,
  linked_user_ids: [],
}

test('Account Record resend includes both emails in a linked partner household', () => {
  expect(accountRecordCredentialEmails(tremeka, [tremeka, robert, unrelated])).toEqual([
    'mekabayless@gmail.com',
    'robertbayless@ymail.com',
  ])
  expect(accountRecordCredentialEmails(robert, [tremeka, robert, unrelated])).toEqual([
    'robertbayless@ymail.com',
    'mekabayless@gmail.com',
  ])
})

test('direct linked accounts are included even without a partner group', () => {
  const first = { user_id: 'first', email: 'first@example.com', linked_user_ids: ['second'] }
  const second = { user_id: 'second', email: 'second@example.com', linked_user_ids: [] }
  expect(accountRecordCredentialEmails(first, [first, second, unrelated])).toEqual([
    'first@example.com',
    'second@example.com',
  ])
  expect(accountRecordCredentialEmails(second, [first, second, unrelated])).toEqual([
    'second@example.com',
    'first@example.com',
  ])
})

test('unlinked clients and duplicate emails are not added to a resend', () => {
  const duplicate = { ...robert, user_id: 'robert-duplicate', email: 'RobertBayless@ymail.com' }
  expect(accountRecordCredentialEmails(tremeka, [tremeka, robert, duplicate, unrelated])).toEqual([
    'mekabayless@gmail.com',
    'robertbayless@ymail.com',
  ])
})
