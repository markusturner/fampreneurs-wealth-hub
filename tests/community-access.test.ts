import { beforeAll, describe, expect, test } from 'bun:test'
import type { PGlite } from '@electric-sql/pglite'
import {
  attempt, become, commentIn, createDatabase, DEAL, GROUPS, hardeningSql, HEIRS, heirsSql, matrix, ownPost, PEOPLE, postIn,
  precheckSql, rollbackSql, snapshot, monitoringFixSql, type Person,
} from './community-access/db'

// Runs the review SQL on a private in-memory database with made-up people. Nothing here talks to the live one.
const MEMBERS: Person[] = ['pea', 'legacy', 'heirs', 'markus', 'vip']
const IN_OWN_COMMUNITY = [
  'read own community', 'post in own community', 'edit own post', 'comment in own community', 'react in own community',
  'react to a comment in own community', 'vote in own community', 'change own vote', 'add a poll to own post',
  'upload a community photo or video', 'join a public custom community',
]
const GAPS = [
  'post in another community', 'reply post under a hidden post', 'move own post to another community', 'comment in another community',
  'react in another community', 'react to a comment in another community', 'vote in another community',
  'add a poll to another person\'s post', 'create a community', 'read a community by copying its name',
  'rename own community to match another', 'join with a raised role', 'publish a course into a community',
]
const NEVER = ['read another community', 'join a private community', 'rename a community', 'raise own role']

let db: PGlite
let before: Record<Person, Awaited<ReturnType<typeof matrix>>>
let after: typeof before
let original: string
const everyone = async () => {
  const result = {} as typeof before
  for (const person of Object.keys(PEOPLE) as Person[]) result[person] = await matrix(db, person)
  return result
}
const pick = (row: Record<string, boolean>, keys: string[]) => Object.fromEntries(keys.map(key => [key, row[key]]))
const all = (keys: string[], value: boolean) => Object.fromEntries(keys.map(key => [key, value]))

beforeAll(async () => {
  db = await createDatabase()
  original = await snapshot(db)
  before = await everyone()
  await db.exec(hardeningSql)
  after = await everyone()
}, 60_000)

test('before the fix, a signed-in person with no community could get in', () => {
  expect(pick(before.nobody, GAPS)).toEqual(all(GAPS, true))
})

for (const person of MEMBERS) {
  test(`${person} member keeps everything in their own community and gets nothing elsewhere`, () => {
    expect(pick(after[person], IN_OWN_COMMUNITY)).toEqual(all(IN_OWN_COMMUNITY, true))
    expect(pick(after[person], [...GAPS, ...NEVER])).toEqual(all([...GAPS, ...NEVER], false))
    expect(after[person]['move own post to a lower program']).toBe(false)
  })
}

test('a signed-in person with nothing can only join a community that is open to everyone', () => {
  const allowed = Object.entries(after.nobody).filter(([, ok]) => ok).map(([name]) => name)
  expect(allowed).toEqual(['join a public custom community'])
})

test('a signed-out visitor can do nothing', () => {
  expect(Object.values(after.signedOut).some(Boolean)).toBe(false)
})

test('owners and admins keep full access but cannot create two communities with one name', () => {
  const blocked = ['add a poll to another person\'s post', 'raise own role', 'read a community by copying its name', 'rename own community to match another']
  for (const person of ['admin', 'owner'] as const) {
    expect(Object.entries(after[person]).filter(([, ok]) => !ok).map(([name]) => name).sort()).toEqual([...blocked].sort())
  }
})

test('higher programs still post in the programs below them', async () => {
  const say = (program: string, person: 'pea' | 'legacy') => attempt(db, person,
    `INSERT INTO community_posts (user_id, content, program) VALUES ('${PEOPLE[person].id}', 'Hi', '${program}')`)
  for (const program of ['fbu', 'tfv', 'tfba']) expect(await say(program, 'pea')).toBe(true)
  expect(await say('tffm', 'pea')).toBe(false)
  for (const program of ['fbu', 'tfv', 'tfba', 'tffm']) expect(await say(program, 'legacy')).toBe(true)
})

test('server jobs still post everywhere and add members', async () => {
  for (const program of ['fbu', 'tfv', 'tfba', 'tffm', 'markusai', DEAL]) {
    expect(await attempt(db, 'service', `INSERT INTO community_posts (user_id, content, program) VALUES ('${PEOPLE.admin.id}', 'Job', '${program}')`)).toBe(true)
  }
  expect(await attempt(db, 'service', `INSERT INTO group_memberships (group_id, user_id) VALUES ('${GROUPS.markusai}', '${PEOPLE.nobody.id}')`)).toBe(true)
})

test('a recording posted by a member is still copied to The Trust Vault and stays in sync', async () => {
  expect(await attempt(db, 'pea',
    `INSERT INTO community_posts (id, user_id, content, program, category) VALUES ('${GROUPS.heirs}', '${PEOPLE.pea.id}', 'Call', 'tfba', 'recordings')`,
    `UPDATE community_posts SET content = 'Call, edited' WHERE id = '${GROUPS.heirs}'`,
    `SELECT id FROM community_posts WHERE recording_source_post_id = '${GROUPS.heirs}' AND program = 'tfv' AND content = 'Call, edited'`)).toBe(true)
})

describe('community names', () => {
  const create = (name: string) => attempt(db, 'admin', `INSERT INTO community_groups (name, created_by) VALUES ('${name}', '${PEOPLE.admin.id}')`)
  const rename = (id: string, ...names: string[]) => attempt(db, 'admin', ...names.map(name => `UPDATE community_groups SET name = '${name}' WHERE id = '${id}'`))

  test('copies are refused, ignoring case and outer spaces', async () => {
    for (const name of [HEIRS, `  ${HEIRS.toUpperCase()}  `, 'the deal boardroom']) expect(await create(name)).toBe(false)
    expect(await rename(GROUPS.deal, ` ${HEIRS.toLowerCase()}`)).toBe(false)
  })
  test('built-in names and codes are refused', async () => {
    for (const name of ['tfba', ' PEA ', 'TTV', 'Family Business University', 'the trust vault', 'Markus AI', 'vip', 'Community']) expect(await create(name)).toBe(false)
  })
  test('new names, unchanged names and renaming a built-in back all work', async () => {
    expect(await create('Garden Club')).toBe(true)
    expect(await rename(GROUPS.deal, DEAL)).toBe(true)
    expect(await rename(GROUPS.tfv, 'Vault', 'The Trust Vault')).toBe(true)
  })
  test('renaming a custom community keeps its posts and replies visible to members', async () => {
    const renamed = 'The Deal Boardroom Renamed'
    await db.exec('BEGIN')
    try {
      await db.exec(monitoringFixSql)
      await become(db, 'admin')
      await db.exec(`UPDATE community_groups SET name = '${renamed}' WHERE id = '${GROUPS.deal}'`)
      await db.exec(`INSERT INTO group_memberships (group_id, user_id) VALUES ('${GROUPS.deal}', '${PEOPLE.heirs.id}')`)
      await become(db, 'heirs')
      const posts = await db.query(`SELECT id, program FROM community_posts WHERE id = '${postIn(DEAL)}'`)
      const comments = await db.query(`SELECT id FROM community_comments WHERE id = '${commentIn(DEAL)}'`)
      expect(posts.rows).toEqual([{ id: postIn(DEAL), program: renamed }])
      expect(comments.rows).toEqual([{ id: commentIn(DEAL) }])
    } finally {
      await db.exec('ROLLBACK')
    }
  })

  test('an existing duplicate can still be edited', async () => {
    const twin = '00000000-0000-4000-8006-000000000009'
    await db.exec(`SET session_replication_role = replica; INSERT INTO community_groups (id, name, created_by) VALUES ('${twin}', '${DEAL}', '${PEOPLE.admin.id}'); SET session_replication_role = origin;`)
    expect(await attempt(db, 'admin', `UPDATE community_groups SET name = '${DEAL}', description = 'New text' WHERE id = '${twin}'`)).toBe(true)
    await db.exec(`DELETE FROM community_groups WHERE id = '${twin}'`)
  })
})

describe('staff member screen', () => {
  const add = `INSERT INTO group_memberships (group_id, user_id, role) VALUES ('${GROUPS.heirs}', '${PEOPLE.pea.id}', 'member')`
  const drop = `DELETE FROM group_memberships WHERE group_id = '${GROUPS.heirs}' AND user_id = '${PEOPLE.heirs.id}' RETURNING id`

  test('only owners and admins can add or remove other people', async () => {
    for (const person of ['admin', 'owner'] as const) {
      expect(await attempt(db, person, add)).toBe(true)
      expect(await attempt(db, person, drop)).toBe(true)
    }
    for (const person of ['pea', 'legacy', 'markus', 'vip', 'nobody', 'signedOut'] as const) {
      expect(await attempt(db, person, add)).toBe(false)
      expect(await attempt(db, person, drop)).toBe(false)
    }
  })

  test('adding and removing send nothing and leave the person\'s account and posts alone', async () => {
    const state = async () => (await db.query(`SELECT (SELECT count(*) FROM notifications)::int AS alerts, (SELECT count(*) FROM net.calls)::int AS calls,
      (SELECT row_to_json(p)::text FROM profiles p WHERE user_id = '${PEOPLE.heirs.id}') AS profile,
      (SELECT count(*) FROM community_posts WHERE user_id = '${PEOPLE.heirs.id}')::int AS posts,
      (SELECT count(*) FROM course_enrollments)::int AS enrollments`)).rows[0]
    await db.exec('BEGIN')
    const start = await state()
    await become(db, 'admin')
    await db.exec(drop)
    await db.exec(`INSERT INTO group_memberships (group_id, user_id) VALUES ('${GROUPS.heirs}', '${PEOPLE.heirs.id}')`)
    await db.exec('RESET ROLE')
    expect(await state()).toEqual(start)
    await db.exec('ROLLBACK')
  })

  test('an added member gets one alert, one push and is in the email audience for each later post', async () => {
    await db.exec('BEGIN')
    await become(db, 'admin')
    await db.exec(add)
    await db.exec(`INSERT INTO community_posts (user_id, content, program) VALUES ('${PEOPLE.admin.id}', 'Welcome', '${HEIRS}')`)
    await db.exec('RESET ROLE')
    const alerts = (await db.query(`SELECT title FROM notifications WHERE user_id = '${PEOPLE.pea.id}'`)).rows
    const push = (await db.query(`SELECT id FROM net.calls WHERE url LIKE '%/send-push-notification' AND body->>'user_id' = '${PEOPLE.pea.id}'`)).rows
    const audience = (await db.query(`SELECT user_id FROM community_notification_recipients('${HEIRS}', '${PEOPLE.admin.id}')`)).rows
    await db.exec('ROLLBACK')
    expect(alerts).toEqual([{ title: `New Post in ${HEIRS}` }])
    expect(push).toHaveLength(1)
    expect(audience).toContainEqual({ user_id: PEOPLE.pea.id })
  })

  test('a removed member loses the community but keeps their own posts', async () => {
    await db.exec('BEGIN')
    await become(db, 'admin')
    await db.exec(drop)
    await become(db, 'heirs')
    const visible = (await db.query(`SELECT id FROM community_posts`)).rows
    await db.exec('ROLLBACK')
    expect(visible).toEqual([{ id: ownPost('heirs') }])
  })

  test('changing a person\'s program does not touch their custom community', async () => {
    await db.exec('BEGIN')
    await become(db, 'admin')
    await db.exec(add)
    await db.exec(`UPDATE profiles SET program_name = 'The Trust Vault' WHERE user_id = '${PEOPLE.pea.id}'`)
    const groups = (await db.query(`SELECT group_id FROM group_memberships WHERE user_id = '${PEOPLE.pea.id}'`)).rows.map(row => (row as { group_id: string }).group_id)
    await db.exec('ROLLBACK')
    expect(groups.sort()).toEqual([GROUPS.heirs, GROUPS.tfv].sort())
  })
})

test('the pre-check finds what it should and writes nothing', async () => {
  await db.exec(`SET session_replication_role = replica;
    INSERT INTO community_groups (id, name, created_by) VALUES ('00000000-0000-4000-8006-000000000008', ' the deal boardroom', '${PEOPLE.nobody.id}'); SET session_replication_role = origin;`)
  const results = await db.exec(precheckSql)
  const rows = results.flatMap(result => result.rows) as { check_name: string; rows_found: number; ids: string[] }[]
  await db.exec(`DELETE FROM community_groups WHERE id = '00000000-0000-4000-8006-000000000008'`)
  expect(rows.map(row => Number(row.rows_found))).toEqual([2, 0, 1, 1, 0, 0, 0, 0])
  expect(rows[3].ids).toEqual([ownPost('nobody')])
  expect(Object.keys(rows[0])).toEqual(['check_name', 'rows_found', 'ids'])
})

test('the community insert and the fix can run in either order, and both can run twice', async () => {
  const rules = await snapshot(db)
  await db.exec(hardeningSql)
  await db.exec(heirsSql)
  expect(await snapshot(db)).toBe(rules)
  await db.exec(`BEGIN; DELETE FROM community_groups WHERE id = '${GROUPS.heirs}';`)
  await db.exec(heirsSql)
  expect((await db.query(`SELECT id FROM community_groups WHERE id = '${GROUPS.heirs}'`)).rows).toHaveLength(1)
  await db.exec('ROLLBACK')
})

test('the rollback restores every earlier rule exactly and can run twice', async () => {
  await db.exec(rollbackSql)
  expect(await snapshot(db)).toBe(original)
  await db.exec(rollbackSql)
  expect(await snapshot(db)).toBe(original)
  expect(await attempt(db, 'nobody', `INSERT INTO community_comments (post_id, user_id, content) VALUES ('${postIn(HEIRS)}', '${PEOPLE.nobody.id}', 'Hi')`)).toBe(true)
}, 30_000)
