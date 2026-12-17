import { normalizeLoginEmail } from './email-code-auth'

export type AccountRecordIdentity = {
  user_id: string
  email?: string | null
  partner_group_id?: string | null
  linked_user_ids?: string[] | null
}

// A household resend must reach every linked login, not only the primary profile.
export function accountRecordCredentialEmails(
  user: AccountRecordIdentity,
  users: AccountRecordIdentity[],
): string[] {
  const linkedIds = new Set([user.user_id, ...(user.linked_user_ids ?? [])])
  const recipients = users.filter((candidate) => {
    if (candidate.user_id === user.user_id) return true
    if (user.partner_group_id && candidate.partner_group_id === user.partner_group_id) return true
    return linkedIds.has(candidate.user_id) || Boolean(candidate.linked_user_ids?.includes(user.user_id))
  })

  const selectedRecipient = recipients.find((recipient) => recipient.user_id === user.user_id)
  const orderedRecipients = selectedRecipient
    ? [selectedRecipient, ...recipients.filter((recipient) => recipient.user_id !== user.user_id)]
    : recipients

  return Array.from(new Set(
    orderedRecipients
      .map((recipient) => normalizeLoginEmail(recipient.email ?? ''))
      .filter(Boolean),
  ))
}
