-- READ ONLY. Run before community-access-hardening.sql. Returns one table with a check name,
-- a count and row ids. It never returns names, emails or post text.
--
-- What to expect: every count can be anything, nothing here blocks the hardening file.
-- 1-2 list existing name clashes (left as they are). 3 lists communities to look at by hand.
-- 4-6 list authors who will no longer be able to edit those posts, comments or reactions.
-- 7 lists memberships with a raised role. 8 lists courses placed in a community by non-staff.

BEGIN TRANSACTION READ ONLY;

WITH staff AS (
  SELECT DISTINCT user_id FROM public.user_roles WHERE role IN ('admin', 'owner')
), groups AS (
  SELECT g.*, lower(regexp_replace(g.name, '^\s+|\s+$', '', 'g')) AS key FROM public.community_groups g
), builtin(key, group_id) AS (
  SELECT k, id::uuid FROM (VALUES
    ('c238a3bf-56f1-44ca-84e9-84e51110a01c', ARRAY['fbu','community','the community','family business university','the family business university']),
    ('e03335fa-3e1f-4e64-9f0b-d89b103ba80c', ARRAY['tfv','ttv','trust vault','the trust vault','family vault','the family vault']),
    ('2dc58020-a889-4b5f-b5f2-1613a57caa66', ARRAY['tfba','pea','private estate accelerator','the private estate accelerator','family business accelerator','the family business accelerator']),
    ('3948275b-06bf-4731-a89f-e0850e26f0e4', ARRAY['tffm','tss','legacy innercircle','the legacy innercircle','succession society','the succession society','family fortune mastermind','the family fortune mastermind']),
    ('5b55305a-cecd-42a3-ad77-a391f1a9e45f', ARRAY['vip','tflvip','vip weekend','the family legacy: vip weekend']),
    ('d2b6e12a-f45e-4625-a87c-df6cce787ebd', ARRAY['markusai','markus ai','markus ai members'])
  ) v(id, names), unnest(names) k
), tiers AS (
  -- Same rules as current_user_community_programs(), worked out for every person at once.
  SELECT gm.user_id, public.community_program_tier(g.name) AS t
    FROM public.group_memberships gm JOIN public.community_groups g ON g.id = gm.group_id
  UNION ALL
  SELECT p.user_id, public.community_program_tier(regexp_replace(btrim(x), '\s*\([^)]*\)\s*$', ''))
    FROM public.profiles p, unnest(string_to_array(p.program_name, ',')) x
  UNION ALL
  SELECT s.user_id, 0 FROM public.subscribers s
   WHERE s.subscribed AND NOT EXISTS (SELECT 1 FROM public.profiles p WHERE p.user_id = s.user_id AND p.program_name ILIKE '%markus ai%')
), access AS (
  SELECT DISTINCT user_id, (ARRAY['fbu','tfv','tfba','tffm'])[i] AS program
    FROM (SELECT user_id, max(t) AS m FROM tiers GROUP BY 1) top, generate_series(1, 4) i WHERE i <= top.m + 1
  UNION
  SELECT gm.user_id, CASE g.name WHEN 'The Family Legacy: VIP Weekend' THEN 'vip' WHEN 'Markus AI Members' THEN 'markusai' ELSE g.name END
    FROM public.group_memberships gm JOIN public.community_groups g ON g.id = gm.group_id
   WHERE public.community_program_tier(g.name) IS NULL
  UNION
  SELECT user_id, 'markusai' FROM public.profiles WHERE program_name ILIKE '%markus ai%'
), blocked_posts AS (
  SELECT p.id FROM public.community_posts p
   WHERE p.user_id NOT IN (SELECT user_id FROM staff)
     AND NOT EXISTS (SELECT 1 FROM access a WHERE a.user_id = p.user_id AND a.program = p.program)
), blocked_comments AS (
  SELECT c.id FROM public.community_comments c JOIN public.community_posts p ON p.id = c.post_id
   WHERE c.user_id NOT IN (SELECT user_id FROM staff)
     AND NOT EXISTS (SELECT 1 FROM access a WHERE a.user_id = c.user_id AND a.program = p.program)
), blocked_reactions AS (
  SELECT r.id FROM public.community_reactions r
    LEFT JOIN public.community_comments c ON c.id = r.comment_id
    JOIN public.community_posts p ON p.id = COALESCE(r.post_id, c.post_id)
   WHERE r.user_id NOT IN (SELECT user_id FROM staff)
     AND NOT EXISTS (SELECT 1 FROM access a WHERE a.user_id = r.user_id AND a.program = p.program)
), results(check_name, id) AS (
  SELECT '1. communities sharing a name with another community', a.id FROM groups a
   WHERE EXISTS (SELECT 1 FROM groups b WHERE b.key = a.key AND b.id <> a.id)
  UNION ALL SELECT '2. communities using a built-in program name or code', g.id FROM groups g JOIN builtin b ON b.key = g.key AND b.group_id <> g.id
  UNION ALL SELECT '3. communities created by someone who is not an owner or admin', id FROM groups WHERE created_by NOT IN (SELECT user_id FROM staff)
  UNION ALL SELECT '4. posts whose author has no access to that community', id FROM blocked_posts
  UNION ALL SELECT '5. comments whose author has no access to that community', id FROM blocked_comments
  UNION ALL SELECT '6. reactions whose author has no access to that community', id FROM blocked_reactions
  UNION ALL SELECT '7. memberships with a role above member, held by non-staff', id FROM public.group_memberships
    WHERE role <> 'member' AND user_id NOT IN (SELECT user_id FROM staff)
  UNION ALL SELECT '8. courses placed in a community by non-staff', id FROM public.courses
    WHERE cardinality(community_ids) > 0 AND (created_by IS NULL OR created_by NOT IN (SELECT user_id FROM staff))
), names(check_name) AS (VALUES
  ('1. communities sharing a name with another community'), ('2. communities using a built-in program name or code'),
  ('3. communities created by someone who is not an owner or admin'), ('4. posts whose author has no access to that community'),
  ('5. comments whose author has no access to that community'), ('6. reactions whose author has no access to that community'),
  ('7. memberships with a role above member, held by non-staff'), ('8. courses placed in a community by non-staff'))
SELECT n.check_name, count(r.id) AS rows_found, COALESCE(array_agg(r.id) FILTER (WHERE r.id IS NOT NULL), '{}') AS ids
  FROM names n LEFT JOIN results r USING (check_name) GROUP BY 1 ORDER BY 1;

COMMIT;
