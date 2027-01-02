import { beforeAll, expect, test } from 'bun:test'
import type { PGlite } from '@electric-sql/pglite'
import { readFileSync } from 'node:fs'
import { createDatabase, monitoringFixSql } from './community-access/db'

const updateFunctionSql = readFileSync(new URL('../supabase/migrations/20261209043229_91e92398-d4d3-4b9c-ac14-efdcebddb47a.sql', import.meta.url), 'utf8')

let db: PGlite

beforeAll(async () => {
  db = await createDatabase()
  await db.exec(`CREATE TABLE public.software_update_deliveries (
    event_id text PRIMARY KEY,
    created_at timestamptz NOT NULL DEFAULT now(),
    updated_at timestamptz NOT NULL DEFAULT now()
  )`)
  await db.exec(updateFunctionSql)
  await db.exec(monitoringFixSql)
  await db.exec('ALTER TABLE public.notifications DISABLE TRIGGER trigger_push_on_notification_insert')
}, 60_000)

test('software update alerts save with the banner type and deduplicate', async () => {
  const eventId = 'test-update-event'
  const summary = 'Community photos can now be enlarged.'
  const expected = Number((await db.query<{ count: number }>(`SELECT count(*)::int AS count
    FROM public.profiles p JOIN auth.users u ON u.id = p.user_id
    WHERE p.truheirs_access = true`)).rows[0].count)
  expect(expected).toBeGreaterThan(0)

  const first = await db.query<{ count: number }>('SELECT public.notify_software_update($1, $2) AS count', [eventId, summary])
  expect(first.rows[0].count).toBe(expected)

  const saved = await db.query<{ notification_type: string; title: string; message: string; link: string }>(
    'SELECT notification_type, title, message, link FROM public.notifications WHERE message = $1', [summary])
  expect(saved.rows).toHaveLength(expected)
  for (const row of saved.rows) {
    expect(row).toMatchObject({ notification_type: 'software_update', title: 'What is new in TruHeirs', message: summary, link: '/dashboard' })
  }

  const duplicate = await db.query<{ count: number }>('SELECT public.notify_software_update($1, $2) AS count', [eventId, summary])
  expect(duplicate.rows[0].count).toBe(0)

  const singleArgument = await db.query<{ count: number }>('SELECT public.notify_software_update($1) AS count', ['test-update-single-argument'])
  expect(singleArgument.rows[0].count).toBe(expected)
})
