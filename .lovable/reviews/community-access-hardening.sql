-- NOT APPLIED. Review and approve before running from the main project.
--
-- Community access hardening. One transaction, safe to run twice, touches no rows.
-- Goal: a signed-in person can read, post, comment, react, vote or upload only in
-- communities they belong to, and cannot get in by creating or renaming a community.
-- Undo with community-access-rollback.sql. Run community-access-precheck.sql first.
--
-- "Access" everywhere below is the check reading already uses:
--   owner/admin, or the post's program is in current_user_community_programs().
-- Service-role jobs and SECURITY DEFINER triggers (community manager, recordings,
-- Stripe, trust wins) do not go through these policies and keep working as today.

BEGIN;
SET LOCAL lock_timeout = '10s';

-- ---------------------------------------------------------------------------
-- 1. Shared checks (new functions, nothing existing is replaced)
-- ---------------------------------------------------------------------------

CREATE OR REPLACE FUNCTION public.can_access_community_program(p_program text)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT COALESCE(public.is_current_user_staff() OR p_program = ANY (public.current_user_community_programs()), false)
$$;

CREATE OR REPLACE FUNCTION public.can_access_community_post(p_post_id uuid)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT EXISTS (SELECT 1 FROM public.community_posts p
                  WHERE p.id = p_post_id AND public.can_access_community_program(p.program))
$$;

CREATE OR REPLACE FUNCTION public.can_access_community_comment(p_comment_id uuid)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT EXISTS (SELECT 1 FROM public.community_comments c
                  WHERE c.id = p_comment_id AND public.can_access_community_post(c.post_id))
$$;

CREATE OR REPLACE FUNCTION public.can_access_community_poll(p_poll_id uuid)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT EXISTS (SELECT 1 FROM public.community_polls pl
                  WHERE pl.id = p_poll_id AND public.can_access_community_post(pl.post_id))
$$;

-- Anyone with at least one community, for files that are uploaded before the post exists.
CREATE OR REPLACE FUNCTION public.has_any_community_access()
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT COALESCE(public.is_current_user_staff() OR cardinality(public.current_user_community_programs()) > 0, false)
$$;

-- The built-in program a name or code stands for, ignoring case and outer spaces; NULL for custom names.
CREATE OR REPLACE FUNCTION public.community_builtin_program(p_name text)
RETURNS text LANGUAGE sql IMMUTABLE SET search_path = public AS $$
  SELECT CASE
    WHEN n IN ('fbu','community','the community','family business university','the family business university') THEN 'fbu'
    WHEN n IN ('tfv','ttv','trust vault','the trust vault','family vault','the family vault') THEN 'tfv'
    WHEN n IN ('tfba','pea','private estate accelerator','the private estate accelerator',
               'family business accelerator','the family business accelerator') THEN 'tfba'
    WHEN n IN ('tffm','tss','legacy innercircle','the legacy innercircle','succession society','the succession society',
               'family fortune mastermind','the family fortune mastermind') THEN 'tffm'
    WHEN n IN ('vip','tflvip','vip weekend','the family legacy: vip weekend') THEN 'vip'
    WHEN n IN ('markusai','markus ai','markus ai members') THEN 'markusai'
  END
  FROM (SELECT lower(regexp_replace(p_name, '^\s+|\s+$', '', 'g')) AS n) x
$$;

-- Self-join: public communities only, and a built-in one only when the person already has that program.
CREATE OR REPLACE FUNCTION public.can_self_join_community(p_group_id uuid)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.community_groups g
     WHERE g.id = p_group_id
       AND g.is_private IS FALSE
       AND (g.is_premium IS NOT TRUE OR public.user_has_premium_subscription(auth.uid()))
       AND (public.community_builtin_program(g.name) IS NULL
            OR public.community_builtin_program(g.name) = ANY (public.current_user_community_programs())))
$$;

REVOKE ALL ON FUNCTION public.can_access_community_program(text), public.can_access_community_post(uuid),
  public.can_access_community_comment(uuid), public.can_access_community_poll(uuid),
  public.has_any_community_access(), public.can_self_join_community(uuid), public.community_builtin_program(text)
  FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.can_access_community_program(text), public.can_access_community_post(uuid),
  public.can_access_community_comment(uuid), public.can_access_community_poll(uuid),
  public.has_any_community_access(), public.can_self_join_community(uuid), public.community_builtin_program(text)
  TO authenticated, service_role;

-- ---------------------------------------------------------------------------
-- 2. Posts
-- ---------------------------------------------------------------------------

-- Was: any signed-in person could post into any program (only user_id was checked).
DROP POLICY IF EXISTS "Authenticated users can create posts" ON public.community_posts;
DROP POLICY IF EXISTS "Members can post in their communities" ON public.community_posts;
CREATE POLICY "Members can post in their communities" ON public.community_posts
  FOR INSERT TO authenticated
  WITH CHECK (auth.uid() = user_id
    AND public.can_access_community_program(program)
    AND (parent_id IS NULL OR public.can_access_community_post(parent_id)));

-- Was: authors could edit forever and set any program, moving a post into a community they are not in.
DROP POLICY IF EXISTS "Users can update own posts only" ON public.community_posts;
DROP POLICY IF EXISTS "Members can edit own posts in their communities" ON public.community_posts;
CREATE POLICY "Members can edit own posts in their communities" ON public.community_posts
  FOR UPDATE TO authenticated
  USING (auth.uid() = user_id AND public.can_access_community_program(program))
  WITH CHECK (auth.uid() = user_id AND public.can_access_community_program(program));

-- New: rows cannot be re-pointed after they are written, even between two communities the
-- person belongs to. Staff, server jobs and other triggers are exempt.
CREATE OR REPLACE FUNCTION public.prevent_community_move()
RETURNS trigger LANGUAGE plpgsql SET search_path = public AS $$
DECLARE col text;
BEGIN
  IF auth.role() IN ('anon', 'authenticated') AND pg_trigger_depth() = 1 AND NOT public.is_current_user_staff() THEN
    FOREACH col IN ARRAY TG_ARGV LOOP
      IF to_jsonb(NEW) ->> col IS DISTINCT FROM to_jsonb(OLD) ->> col THEN
        RAISE EXCEPTION 'This cannot be moved to another community or post' USING ERRCODE = '42501';
      END IF;
    END LOOP;
  END IF;
  RETURN NEW;
END $$;
REVOKE ALL ON FUNCTION public.prevent_community_move() FROM PUBLIC, anon, authenticated;

DROP TRIGGER IF EXISTS prevent_community_move ON public.community_posts;
CREATE TRIGGER prevent_community_move BEFORE UPDATE ON public.community_posts
  FOR EACH ROW EXECUTE FUNCTION public.prevent_community_move('program', 'parent_id');
DROP TRIGGER IF EXISTS prevent_community_move ON public.community_comments;
CREATE TRIGGER prevent_community_move BEFORE UPDATE ON public.community_comments
  FOR EACH ROW EXECUTE FUNCTION public.prevent_community_move('post_id');
DROP TRIGGER IF EXISTS prevent_community_move ON public.community_reactions;
CREATE TRIGGER prevent_community_move BEFORE UPDATE ON public.community_reactions
  FOR EACH ROW EXECUTE FUNCTION public.prevent_community_move('post_id', 'comment_id');
DROP TRIGGER IF EXISTS prevent_community_move ON public.community_polls;
CREATE TRIGGER prevent_community_move BEFORE UPDATE ON public.community_polls
  FOR EACH ROW EXECUTE FUNCTION public.prevent_community_move('post_id');
DROP TRIGGER IF EXISTS prevent_community_move ON public.community_poll_votes;
CREATE TRIGGER prevent_community_move BEFORE UPDATE ON public.community_poll_votes
  FOR EACH ROW EXECUTE FUNCTION public.prevent_community_move('poll_id');

-- ---------------------------------------------------------------------------
-- 3. Comments, reactions, polls, votes and view receipts: only on posts in the person's communities
-- ---------------------------------------------------------------------------

-- Was: only user_id was checked, so anyone could comment on any post id.
DROP POLICY IF EXISTS "Users can create comments" ON public.community_comments;
CREATE POLICY "Users can create comments" ON public.community_comments
  FOR INSERT TO authenticated
  WITH CHECK (auth.uid() = user_id AND public.can_access_community_post(post_id));

-- Was: authors could edit forever and attach the comment to any other post.
DROP POLICY IF EXISTS "Users can update their own comments" ON public.community_comments;
CREATE POLICY "Users can update their own comments" ON public.community_comments
  FOR UPDATE TO authenticated
  USING (auth.uid() = user_id AND public.can_access_community_post(post_id))
  WITH CHECK (auth.uid() = user_id AND public.can_access_community_post(post_id));

-- Was: only user_id was checked.
DROP POLICY IF EXISTS "Users can create comment reactions" ON public.community_comment_reactions;
CREATE POLICY "Users can create comment reactions" ON public.community_comment_reactions
  FOR INSERT TO authenticated
  WITH CHECK (auth.uid() = user_id AND public.can_access_community_comment(comment_id));

-- Was: only user_id was checked.
DROP POLICY IF EXISTS "Authenticated users can create reactions" ON public.community_reactions;
CREATE POLICY "Authenticated users can create reactions" ON public.community_reactions
  FOR INSERT TO authenticated
  WITH CHECK (auth.uid() = user_id
    AND (public.can_access_community_post(post_id) OR public.can_access_community_comment(comment_id)));

-- Was: only user_id was checked, so a reaction could be moved to a hidden post.
DROP POLICY IF EXISTS "Users can update own reactions only" ON public.community_reactions;
CREATE POLICY "Users can update own reactions only" ON public.community_reactions
  FOR UPDATE TO authenticated
  USING (auth.uid() = user_id
    AND (public.can_access_community_post(post_id) OR public.can_access_community_comment(comment_id)))
  WITH CHECK (auth.uid() = user_id
    AND (public.can_access_community_post(post_id) OR public.can_access_community_comment(comment_id)));

-- Was: only user_id was checked, so a poll could be attached to anybody's post.
DROP POLICY IF EXISTS "Users can create polls on their own posts" ON public.community_polls;
CREATE POLICY "Users can create polls on their own posts" ON public.community_polls
  FOR INSERT TO authenticated
  WITH CHECK (auth.uid() = user_id AND public.can_access_community_post(post_id)
    AND EXISTS (SELECT 1 FROM public.community_posts p WHERE p.id = community_polls.post_id AND p.user_id = auth.uid()));

-- Was: no community check for the author.
DROP POLICY IF EXISTS "Authors and admins can update polls" ON public.community_polls;
CREATE POLICY "Authors and admins can update polls" ON public.community_polls
  FOR UPDATE TO authenticated
  USING ((auth.uid() = user_id AND public.can_access_community_post(post_id)) OR public.has_role(auth.uid(), 'admin'::public.member_role))
  WITH CHECK ((auth.uid() = user_id AND public.can_access_community_post(post_id)) OR public.has_role(auth.uid(), 'admin'::public.member_role));

-- Was: only user_id was checked.
DROP POLICY IF EXISTS "Users can cast their own poll vote" ON public.community_poll_votes;
CREATE POLICY "Users can cast their own poll vote" ON public.community_poll_votes
  FOR INSERT TO authenticated
  WITH CHECK (auth.uid() = user_id AND public.can_access_community_poll(poll_id));

-- Was: only user_id was checked, so a vote could be moved to a hidden poll.
DROP POLICY IF EXISTS "Users can change their own poll vote" ON public.community_poll_votes;
CREATE POLICY "Users can change their own poll vote" ON public.community_poll_votes
  FOR UPDATE TO authenticated
  USING (auth.uid() = user_id AND public.can_access_community_poll(poll_id))
  WITH CHECK (auth.uid() = user_id AND public.can_access_community_poll(poll_id));

-- Was: a person could mark themselves as a viewer of a post they cannot see.
DROP POLICY IF EXISTS "Members record own views" ON public.community_post_views;
CREATE POLICY "Members record own views" ON public.community_post_views
  FOR INSERT TO authenticated
  WITH CHECK (user_id = auth.uid() AND public.can_access_community_post(post_id));

-- ---------------------------------------------------------------------------
-- 4. Communities: owners and admins only
-- ---------------------------------------------------------------------------

-- Was: any signed-in person could create a community, including one with the name of a private one.
DROP POLICY IF EXISTS "Authenticated users can create groups" ON public.community_groups;
DROP POLICY IF EXISTS "Staff can create communities" ON public.community_groups;
CREATE POLICY "Staff can create communities" ON public.community_groups
  FOR INSERT TO authenticated
  WITH CHECK (public.is_current_user_staff() AND auth.uid() = created_by);

-- Was: the creator could rename it to match another community, even without being staff.
DROP POLICY IF EXISTS "Admins and creators can update groups" ON public.community_groups;
DROP POLICY IF EXISTS "Staff can update communities" ON public.community_groups;
CREATE POLICY "Staff can update communities" ON public.community_groups
  FOR UPDATE TO authenticated
  USING (public.is_current_user_staff())
  WITH CHECK (public.is_current_user_staff());

-- Was: only the creator could delete.
DROP POLICY IF EXISTS "Group creators can delete their groups" ON public.community_groups;
DROP POLICY IF EXISTS "Staff can delete communities" ON public.community_groups;
CREATE POLICY "Staff can delete communities" ON public.community_groups
  FOR DELETE TO authenticated
  USING (public.is_current_user_staff());

-- New: no two communities with the same name (ignoring case and outer spaces), and built-in
-- names and codes stay with their own community. Checked only on new or renamed rows, so
-- existing duplicates, if any, are left alone and can still be edited.
CREATE OR REPLACE FUNCTION public.check_community_name()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  wanted text := lower(regexp_replace(NEW.name, '^\s+|\s+$', '', 'g'));
  owner_id uuid;
BEGIN
  IF TG_OP = 'UPDATE' AND wanted = lower(regexp_replace(OLD.name, '^\s+|\s+$', '', 'g')) THEN RETURN NEW; END IF;
  -- One name change at a time, so two people cannot take the same name together.
  PERFORM pg_advisory_xact_lock(hashtext('community_groups.name'));
  IF public.community_builtin_program(NEW.name) IS NOT NULL THEN
    owner_id := CASE public.community_builtin_program(NEW.name)
      WHEN 'fbu'      THEN 'c238a3bf-56f1-44ca-84e9-84e51110a01c'::uuid
      WHEN 'tfv'      THEN 'e03335fa-3e1f-4e64-9f0b-d89b103ba80c'::uuid
      WHEN 'tfba'     THEN '2dc58020-a889-4b5f-b5f2-1613a57caa66'::uuid
      WHEN 'tffm'     THEN '3948275b-06bf-4731-a89f-e0850e26f0e4'::uuid
      WHEN 'vip'      THEN '5b55305a-cecd-42a3-ad77-a391f1a9e45f'::uuid
      WHEN 'markusai' THEN 'd2b6e12a-f45e-4625-a87c-df6cce787ebd'::uuid
    END;
    IF NEW.id IS DISTINCT FROM owner_id THEN
      RAISE EXCEPTION 'That name belongs to a built-in program. Please choose another name.' USING ERRCODE = '23505';
    END IF;
  END IF;
  IF EXISTS (SELECT 1 FROM public.community_groups g
              WHERE g.id <> NEW.id AND lower(regexp_replace(g.name, '^\s+|\s+$', '', 'g')) = wanted) THEN
    RAISE EXCEPTION 'A community with that name already exists. Please choose another name.' USING ERRCODE = '23505';
  END IF;
  RETURN NEW;
END $$;
REVOKE ALL ON FUNCTION public.check_community_name() FROM PUBLIC, anon, authenticated;
DROP TRIGGER IF EXISTS check_community_name ON public.community_groups;
CREATE TRIGGER check_community_name BEFORE INSERT OR UPDATE OF name ON public.community_groups
  FOR EACH ROW EXECUTE FUNCTION public.check_community_name();

-- ---------------------------------------------------------------------------
-- 5. Memberships
-- ---------------------------------------------------------------------------

-- Was: anyone could join the public built-in "Community" program, and could write their own
-- role ('admin' or 'moderator') while joining. Staff adding and removing people, leaving a
-- community, and the sign-up triggers and service-role flows are unchanged. There is no
-- UPDATE policy on this table, so a role cannot be changed after joining either.
DROP POLICY IF EXISTS "Users can join groups they have permission for" ON public.group_memberships;
CREATE POLICY "Users can join groups they have permission for" ON public.group_memberships
  FOR INSERT TO authenticated
  WITH CHECK (auth.uid() = user_id AND role = 'member' AND public.can_self_join_community(group_id));

-- ---------------------------------------------------------------------------
-- 6. Group messages (table is empty and unused by the app today, same gap)
-- ---------------------------------------------------------------------------

-- Was: an author could move a message into a group they are not in.
DROP POLICY IF EXISTS "Users can update their own messages" ON public.group_messages;
CREATE POLICY "Users can update their own messages" ON public.group_messages
  FOR UPDATE TO authenticated
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id AND public.is_group_member(group_id, auth.uid()));

-- ---------------------------------------------------------------------------
-- 7. Community classrooms
-- ---------------------------------------------------------------------------

-- Was: anyone could enroll themselves in a private community's course, which then let them read it.
DROP POLICY IF EXISTS "Users can enroll in courses" ON public.course_enrollments;
CREATE POLICY "Users can enroll in courses" ON public.course_enrollments
  FOR INSERT TO authenticated
  WITH CHECK (auth.uid() = user_id AND public.can_access_course(course_id));

-- Was: an existing enrollment could be pointed at another course.
DROP POLICY IF EXISTS "Users can update their own enrollment progress" ON public.course_enrollments;
CREATE POLICY "Users can update their own enrollment progress" ON public.course_enrollments
  FOR UPDATE TO authenticated
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id AND public.can_access_course(course_id));

-- Was: anyone could publish a course into any community's classroom. Only staff see "Add course".
DROP POLICY IF EXISTS "Users can create courses" ON public.courses;
CREATE POLICY "Users can create courses" ON public.courses
  FOR INSERT TO authenticated
  WITH CHECK (auth.uid() = created_by
    AND (public.is_current_user_staff() OR COALESCE(cardinality(community_ids), 0) = 0));

DROP POLICY IF EXISTS "Users can update their own courses" ON public.courses;
CREATE POLICY "Users can update their own courses" ON public.courses
  FOR UPDATE TO authenticated
  USING (auth.uid() = created_by)
  WITH CHECK (auth.uid() = created_by
    AND (public.is_current_user_staff() OR COALESCE(cardinality(community_ids), 0) = 0));

-- ---------------------------------------------------------------------------
-- 8. Uploads
-- ---------------------------------------------------------------------------

-- Was: any signed-in person could upload to the community media bucket. The file is stored
-- before the post exists, so storage can only check that the person has some community; the
-- post or comment that shows the file is checked above.
DROP POLICY IF EXISTS "Users can upload community images" ON storage.objects;
CREATE POLICY "Users can upload community images" ON storage.objects
  FOR INSERT TO authenticated
  WITH CHECK (bucket_id = 'community-images' AND (auth.uid())::text = (storage.foldername(name))[1]
    AND public.has_any_community_access());

DROP POLICY IF EXISTS "Users can update their own community images" ON storage.objects;
CREATE POLICY "Users can update their own community images" ON storage.objects
  FOR UPDATE TO authenticated
  USING (bucket_id = 'community-images' AND (auth.uid())::text = (storage.foldername(name))[1]
    AND public.has_any_community_access());

-- Was: anyone, signed out too, could list every file in the bucket. Image links in posts are
-- served by the public bucket and do not use this policy.
DROP POLICY IF EXISTS "Anyone can view community images" ON storage.objects;
DROP POLICY IF EXISTS "Uploaders and staff can list community images" ON storage.objects;
CREATE POLICY "Uploaders and staff can list community images" ON storage.objects
  FOR SELECT TO authenticated
  USING (bucket_id = 'community-images'
    AND ((auth.uid())::text = (storage.foldername(name))[1] OR public.is_current_user_staff()));

-- Was: any signed-in person could upload community cover photos, and anyone could list them.
DROP POLICY IF EXISTS "Owners or admins can upload community photos" ON storage.objects;
CREATE POLICY "Owners or admins can upload community photos" ON storage.objects
  FOR INSERT TO authenticated
  WITH CHECK (bucket_id = 'community-photos' AND public.is_current_user_staff());

DROP POLICY IF EXISTS "Owners or admins can update community photos" ON storage.objects;
CREATE POLICY "Owners or admins can update community photos" ON storage.objects
  FOR UPDATE TO authenticated
  USING (bucket_id = 'community-photos' AND public.is_current_user_staff())
  WITH CHECK (bucket_id = 'community-photos' AND public.is_current_user_staff());

DROP POLICY IF EXISTS "Public read access for community photos" ON storage.objects;
DROP POLICY IF EXISTS "Staff can list community photos" ON storage.objects;
CREATE POLICY "Staff can list community photos" ON storage.objects
  FOR SELECT TO authenticated
  USING (bucket_id = 'community-photos' AND public.is_current_user_staff());

COMMIT;
