export type ReleaseUpdate = {
  summary: string
  changedFiles: string[]
  adminOnly: boolean
}

const ADMIN_PATH = /(^|\/)(client-metrics|client-retention|admin-settings)(\/|\.|$)|src\/pages\/(ClientMetrics|ClientRetention|AdminSettings)\.tsx$|src\/components\/dashboard\/(admin-|client-retention|client-metrics)/i
const ADMIN_TEXT = /\b(client metrics|client retention|admin settings)\b/i
const GENERIC_SUMMARY = 'We made improvements to your TruHeirs workspace. Open the app to see what is new.'

function record(value: unknown): Record<string, unknown> {
  return value && typeof value === 'object' && !Array.isArray(value) ? value as Record<string, unknown> : {}
}

function strings(value: unknown): string[] {
  if (!Array.isArray(value)) return []
  return value.map(item => {
    if (typeof item === 'string') return item.trim()
    const row = record(item)
    return String(row.description ?? row.title ?? row.path ?? '').trim()
  }).filter(Boolean).slice(0, 30)
}

function text(...values: unknown[]): string {
  for (const value of values) {
    if (typeof value === 'string' && value.trim()) return value.trim().replace(/\s+/g, ' ').slice(0, 700)
  }
  return ''
}

/** Uses only signed publish-event fields and removes staff-only work from member notes. */
export function readReleaseUpdate(event: Record<string, unknown>): ReleaseUpdate {
  const data = record(event.data)
  const project = record(data.project)
  const changedFiles = [...new Set([
    ...strings(data.changed_files), ...strings(data.changedFiles), ...strings(event.changed_files),
    ...strings(record(data.commit).files), ...strings(record(event.commit).files),
  ])].slice(0, 100)
  const changes = [...strings(data.changes), ...strings(data.changelog), ...strings(event.changes)]
    .filter(change => !ADMIN_TEXT.test(change))
  const summary = text(
    data.summary, data.description, data.commit_message, data.prompt,
    event.summary, event.description, event.commit_message,
    project.description,
  )
  const allChangesWereAdmin = (strings(data.changes).length + strings(data.changelog).length + strings(event.changes).length) > 0 && changes.length === 0
  const adminOnly = (changedFiles.length > 0 && changedFiles.every(file => ADMIN_PATH.test(file)))
    || allChangesWereAdmin
    || (changedFiles.length === 0 && changes.length === 0 && ADMIN_TEXT.test(summary))
  const memberSummary = [ADMIN_TEXT.test(summary) ? '' : summary, ...changes].filter(Boolean).join(' ').slice(0, 1000)
  return { summary: memberSummary || GENERIC_SUMMARY, changedFiles, adminOnly }
}
