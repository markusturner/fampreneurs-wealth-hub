import { PGlite } from '@electric-sql/pglite'
import { readFileSync } from 'node:fs'

const read = (path: string) => readFileSync(new URL(path, import.meta.url), 'utf8')
export const hardeningSql = read('../../.lovable/reviews/community-access-hardening.sql')
export const rollbackSql = read('../../.lovable/reviews/community-access-rollback.sql')
export const precheckSql = read('../../.lovable/reviews/community-access-precheck.sql')
export const heirsSql = read('../../.lovable/reviews/heirs-and-shares-community.sql')
export const monitoringFixSql = read('../../supabase/migrations/20270102010017_14ac2b90-f182-45df-9701-2ce09ed4c37a.sql')
const baselineSql = read('./baseline.sql')

export const GROUPS = {
  fbu: 'c238a3bf-56f1-44ca-84e9-84e51110a01c',
  tfv: 'e03335fa-3e1f-4e64-9f0b-d89b103ba80c',
  tfba: '2dc58020-a889-4b5f-b5f2-1613a57caa66',
  tffm: '3948275b-06bf-4731-a89f-e0850e26f0e4',
  vip: '5b55305a-cecd-42a3-ad77-a391f1a9e45f',
  markusai: 'd2b6e12a-f45e-4625-a87c-df6cce787ebd',
  deal: 'f5d63502-9bc4-4e54-a008-d3f75fc00022',
  heirs: '566b6657-ff96-47cf-9548-79ebe22156e4',
}
export const HEIRS = 'Heirs & Shares Boardroom'
export const DEAL = 'The Deal Boardroom'

const uid = (n: number) => `00000000-0000-4000-8000-${String(n).padStart(12, '0')}`
// Made-up people. `own` is a community they belong to, `other` one they do not.
export const PEOPLE = {
  admin: { id: uid(1), own: HEIRS, other: 'tffm' },
  owner: { id: uid(2), own: HEIRS, other: 'tffm' },
  pea: { id: uid(3), own: 'tfba', other: HEIRS },
  legacy: { id: uid(4), own: 'tffm', other: HEIRS },
  heirs: { id: uid(5), own: HEIRS, other: 'tfba' },
  markus: { id: uid(6), own: 'markusai', other: HEIRS },
  vip: { id: uid(7), own: 'vip', other: HEIRS },
  nobody: { id: uid(8), own: null, other: HEIRS },
  signedOut: { id: null, own: null, other: HEIRS },
} as const
export type Person = keyof typeof PEOPLE
const AUTHOR = uid(9) // staff member who wrote the seeded posts

export const PROGRAMS = ['fbu', 'tfv', 'tfba', 'tffm', 'vip', 'markusai', DEAL, HEIRS]
const at = (kind: number, i: number) => `00000000-0000-4000-8${String(kind).padStart(3, '0')}-${String(i).padStart(12, '0')}`
export const postIn = (program: string) => at(1, PROGRAMS.indexOf(program))
export const commentIn = (program: string) => at(2, PROGRAMS.indexOf(program))
export const pollIn = (program: string) => at(3, PROGRAMS.indexOf(program))
export const ownPost = (person: Person) => at(4, Object.keys(PEOPLE).indexOf(person))
export const PRIVATE_COURSE = at(5, 1)
export const OPEN_COURSE = at(5, 2)
export const PUBLIC_CUSTOM = at(6, 1)
const lit = (v: string | null) => (v === null ? 'NULL' : `'${v.replace(/'/g, "''")}'`)

export async function createDatabase() {
  const db = new PGlite()
  await db.exec(baselineSql)
  await db.exec(`SET search_path = public; SET session_replication_role = replica;`)
  await db.exec(`INSERT INTO user_roles (user_id, role) VALUES ('be40b593-93de-4edc-baae-99d8b1c6757e', 'owner');`)
  const users = [...Object.entries(PEOPLE).filter(([, p]) => p.id).map(([name, p]) => [p.id!, name]), [AUTHOR, 'author']]
  const programs: Record<string, string> = { pea: 'The Private Estate Accelerator', legacy: 'The Legacy InnerCircle', markus: 'Markus AI', vip: 'The Family Legacy: VIP Weekend' }
  for (const [id, name] of users) {
    await db.exec(`INSERT INTO auth.users VALUES (${lit(id)}, '${name}@example.test');
      INSERT INTO profiles (user_id, email, display_name, is_admin, program_name) VALUES (${lit(id)}, '${name}@example.test', '${name}', ${name === 'admin' || name === 'author'}, ${lit(programs[name] ?? null)});
      INSERT INTO user_roles (user_id, role) VALUES (${lit(id)}, 'member')${name === 'admin' || name === 'author' ? `, (${lit(id)}, 'admin')` : name === 'owner' ? `, (${lit(id)}, 'owner')` : ''};`)
  }
  await db.exec(`INSERT INTO community_groups (id, name, is_private, created_by, order_index) VALUES
      ('${GROUPS.fbu}', 'Community', false, 'be40b593-93de-4edc-baae-99d8b1c6757e', 0), ('${GROUPS.tfv}', 'The Trust Vault', true, 'be40b593-93de-4edc-baae-99d8b1c6757e', 2),
      ('${GROUPS.tfba}', 'The Private Estate Accelerator', true, 'be40b593-93de-4edc-baae-99d8b1c6757e', 3), ('${GROUPS.vip}', 'The Family Legacy: VIP Weekend', true, 'be40b593-93de-4edc-baae-99d8b1c6757e', 4),
      ('${GROUPS.tffm}', 'The Legacy InnerCircle', true, 'be40b593-93de-4edc-baae-99d8b1c6757e', 5), ('${GROUPS.markusai}', 'Markus AI Members', true, 'be40b593-93de-4edc-baae-99d8b1c6757e', 6),
      ('${GROUPS.deal}', '${DEAL}', true, 'be40b593-93de-4edc-baae-99d8b1c6757e', 7), ('${PUBLIC_CUSTOM}', 'Open House', false, 'be40b593-93de-4edc-baae-99d8b1c6757e', 8);
    ${heirsSql}
    INSERT INTO group_memberships (group_id, user_id) VALUES ('${GROUPS.tfba}', '${PEOPLE.pea.id}'), ('${GROUPS.tffm}', '${PEOPLE.legacy.id}'),
      ('${GROUPS.heirs}', '${PEOPLE.heirs.id}'), ('${GROUPS.markusai}', '${PEOPLE.markus.id}'), ('${GROUPS.vip}', '${PEOPLE.vip.id}');
    INSERT INTO courses (id, title, is_private, community_ids, created_by) VALUES ('${PRIVATE_COURSE}', 'Private lessons', true, ARRAY['${GROUPS.heirs}']::uuid[], '${AUTHOR}'), ('${OPEN_COURSE}', 'Open lessons', false, '{}', '${AUTHOR}');
    INSERT INTO storage.objects (bucket_id, name) VALUES ('community-images', '${AUTHOR}/community/1.png');`)
  for (const program of PROGRAMS) {
    await db.exec(`INSERT INTO community_posts (id, user_id, content, program) VALUES ('${postIn(program)}', '${AUTHOR}', 'Hello', ${lit(program)});
      INSERT INTO community_comments (id, post_id, user_id, content) VALUES ('${commentIn(program)}', '${postIn(program)}', '${AUTHOR}', 'Reply');
      INSERT INTO community_polls (id, post_id, user_id, question, options) VALUES ('${pollIn(program)}', '${postIn(program)}', '${AUTHOR}', 'Pick', '["a","b"]');`)
  }
  for (const [name, p] of Object.entries(PEOPLE)) {
    if (p.id) await db.exec(`INSERT INTO community_posts (id, user_id, content, program) VALUES ('${ownPost(name as Person)}', '${p.id}', 'Mine', ${lit(p.own ?? 'tfba')});`)
  }
  await db.exec(`SET session_replication_role = origin;`)
  return db
}

// Runs one or more statements as a person, then rolls everything back.
// Returns true when the last statement changed or returned at least one row.
export async function attempt(db: PGlite, person: Person | 'service', ...statements: string[]) {
  await db.exec('BEGIN')
  try {
    await become(db, person)
    let rows = 0
    for (const sql of statements) {
      const result = await db.query(sql)
      rows = result.rows.length || result.affectedRows || 0
    }
    return rows > 0
  } catch {
    return false
  } finally {
    await db.exec('ROLLBACK')
  }
}

export async function become(db: PGlite, person: Person | 'service') {
  const id = person === 'service' ? null : PEOPLE[person].id
  const role = person === 'service' ? 'service_role' : id ? 'authenticated' : 'anon'
  await db.exec(`SELECT set_config('request.jwt.claims', '${JSON.stringify({ sub: id ?? '', role })}', true); SET LOCAL ROLE ${role};`)
}

export async function snapshot(db: PGlite) {
  const { rows } = await db.query(`SELECT string_agg(x, E'\\n' ORDER BY x) s FROM (
    SELECT concat_ws('|', schemaname, tablename, policyname, permissive, roles::text, cmd, qual, with_check) x FROM pg_policies
    UNION ALL SELECT pg_get_functiondef(p.oid) || p.proacl::text FROM pg_proc p JOIN pg_namespace n ON n.oid = p.pronamespace WHERE n.nspname = 'public' AND prokind = 'f'
    UNION ALL SELECT pg_get_triggerdef(oid) FROM pg_trigger WHERE NOT tgisinternal) t`)
  return (rows[0] as { s: string }).s
}

const me = (p: Person) => lit(PEOPLE[p].id ?? '00000000-0000-4000-8000-000000000099')
const post = (p: Person, program: string | null, extra = '') =>
  `INSERT INTO community_posts (user_id, content, program${extra ? ', parent_id' : ''}) VALUES (${me(p)}, 'Hi', ${lit(program)}${extra}) RETURNING id`

// Every action the access rules cover, for one person. true = it worked.
export async function matrix(db: PGlite, p: Person) {
  const { own, other } = PEOPLE[p]
  const go = (...sql: string[]) => attempt(db, p, ...sql)
  const mine = own ?? 'tfba'
  const copy = `INSERT INTO community_groups (name, created_by) VALUES (${lit(HEIRS)}, ${me(p)})`
  return {
    'read own community': !!own && await go(`SELECT id FROM community_posts WHERE id = '${postIn(mine)}'`),
    'read another community': await go(`SELECT id FROM community_posts WHERE id = '${postIn(other)}'`),
    'post in own community': !!own && await go(post(p, own)),
    'post in another community': await go(post(p, other)),
    'post with no community': await go(post(p, null)),
    'reply post under a hidden post': await go(post(p, mine, `, '${postIn(other)}'`)),
    'edit own post': await go(`UPDATE community_posts SET content = 'Edited' WHERE id = '${ownPost(p)}'`),
    'move own post to another community': await go(`UPDATE community_posts SET program = ${lit(other)} WHERE id = '${ownPost(p)}'`),
    'move own post to a lower program': await go(`UPDATE community_posts SET program = 'fbu' WHERE id = '${ownPost(p)}'`),
    'comment in own community': !!own && await go(`INSERT INTO community_comments (post_id, user_id, content) VALUES ('${postIn(mine)}', ${me(p)}, 'Hi')`),
    'comment in another community': await go(`INSERT INTO community_comments (post_id, user_id, content) VALUES ('${postIn(other)}', ${me(p)}, 'Hi')`),
    'move own comment to another community': !!own && await go(
      `INSERT INTO community_comments (id, post_id, user_id, content) VALUES ('${PUBLIC_CUSTOM}', '${postIn(mine)}', ${me(p)}, 'Hi')`,
      `UPDATE community_comments SET post_id = '${postIn(other)}' WHERE id = '${PUBLIC_CUSTOM}'`),
    'react in own community': !!own && await go(`INSERT INTO community_reactions (post_id, user_id) VALUES ('${postIn(mine)}', ${me(p)})`),
    'react in another community': await go(`INSERT INTO community_reactions (post_id, user_id) VALUES ('${postIn(other)}', ${me(p)})`),
    'react to a comment in own community': !!own && await go(`INSERT INTO community_comment_reactions (comment_id, user_id) VALUES ('${commentIn(mine)}', ${me(p)})`),
    'react to a comment in another community': await go(`INSERT INTO community_comment_reactions (comment_id, user_id) VALUES ('${commentIn(other)}', ${me(p)})`),
    'vote in own community': !!own && await go(`INSERT INTO community_poll_votes (poll_id, user_id, option_index) VALUES ('${pollIn(mine)}', ${me(p)}, 0)`),
    'change own vote': !!own && await go(
      `INSERT INTO community_poll_votes (poll_id, user_id, option_index) VALUES ('${pollIn(mine)}', ${me(p)}, 0)`,
      `UPDATE community_poll_votes SET option_index = 1 WHERE poll_id = '${pollIn(mine)}' AND user_id = ${me(p)}`),
    'vote in another community': await go(`INSERT INTO community_poll_votes (poll_id, user_id, option_index) VALUES ('${pollIn(other)}', ${me(p)}, 0)`),
    'add a poll to own post': await go(`INSERT INTO community_polls (post_id, user_id, question, options) VALUES ('${ownPost(p)}', ${me(p)}, 'Q', '["a"]')`),
    'add a poll to another person\'s post': await go(`INSERT INTO community_polls (post_id, user_id, question, options) VALUES ('${postIn(other)}', ${me(p)}, 'Q', '["a"]')`),
    'join a private community': await go(`INSERT INTO group_memberships (group_id, user_id) VALUES ('${other === 'tffm' ? GROUPS.tffm : other === 'tfba' ? GROUPS.tfba : GROUPS.heirs}', ${me(p)})`),
    'join the built-in Community': await go(`INSERT INTO group_memberships (group_id, user_id) VALUES ('${GROUPS.fbu}', ${me(p)})`),
    'join a public custom community': await go(`INSERT INTO group_memberships (group_id, user_id) VALUES ('${PUBLIC_CUSTOM}', ${me(p)})`),
    'create a community': await go(`INSERT INTO community_groups (name, created_by) VALUES ('My Club', ${me(p)})`),
    'read a community by copying its name': await go(copy,
      `INSERT INTO group_memberships (group_id, user_id) SELECT id, ${me(p)} FROM community_groups WHERE name = ${lit(HEIRS)} AND created_by = ${me(p)}`,
      `SELECT id FROM community_posts WHERE id = '${postIn(HEIRS)}'`),
    'rename a community': await go(`UPDATE community_groups SET name = 'Renamed' WHERE id = '${GROUPS.deal}'`),
    'rename own community to match another': await go(`INSERT INTO community_groups (name, created_by) VALUES ('My Club', ${me(p)})`,
      `UPDATE community_groups SET name = ${lit(HEIRS)} WHERE name = 'My Club'`),
    'raise own role': await go(`UPDATE group_memberships SET role = 'admin' WHERE user_id = ${me(p)}`),
    'join with a raised role': await go(`INSERT INTO group_memberships (group_id, user_id, role) VALUES ('${PUBLIC_CUSTOM}', ${me(p)}, 'admin')`),
    'open a private classroom by enrolling': await go(`INSERT INTO course_enrollments (course_id, user_id) VALUES ('${PRIVATE_COURSE}', ${me(p)})`,
      `SELECT id FROM courses WHERE id = '${PRIVATE_COURSE}'`),
    'publish a course into a community': await go(`INSERT INTO courses (title, created_by, community_ids) VALUES ('X', ${me(p)}, ARRAY['${GROUPS.heirs}']::uuid[])`),
    'upload a community photo or video': await go(`INSERT INTO storage.objects (bucket_id, name) VALUES ('community-images', ${lit(`${PEOPLE[p].id}/community/2.png`)})`),
    'list other people\'s community files': await go(`SELECT id FROM storage.objects WHERE bucket_id = 'community-images'`),
  }
}
