-- NOT APPLIED. Undo for community-access-hardening.sql.
-- Restores the exact policies that were live on 2026-12-31 and removes only what the
-- hardening file added. It replaced no existing function, so no function needs restoring.
-- One transaction, safe to run twice, touches no rows. Running it reopens the access gaps.

BEGIN;
SET LOCAL lock_timeout = '10s';
SET LOCAL search_path = public;

-- 1. Previous policies
DROP POLICY IF EXISTS "Authenticated users can create posts" ON public.community_posts;
CREATE POLICY "Authenticated users can create posts" ON public.community_posts AS PERMISSIVE FOR INSERT TO authenticated WITH CHECK ((auth.uid() = user_id));

DROP POLICY IF EXISTS "Members can post in their communities" ON public.community_posts;
DROP POLICY IF EXISTS "Users can update own posts only" ON public.community_posts;
CREATE POLICY "Users can update own posts only" ON public.community_posts AS PERMISSIVE FOR UPDATE TO authenticated USING ((auth.uid() = user_id)) WITH CHECK ((auth.uid() = user_id));

DROP POLICY IF EXISTS "Members can edit own posts in their communities" ON public.community_posts;
DROP POLICY IF EXISTS "Users can create comments" ON public.community_comments;
CREATE POLICY "Users can create comments" ON public.community_comments AS PERMISSIVE FOR INSERT TO public WITH CHECK ((auth.uid() = user_id));

DROP POLICY IF EXISTS "Users can update their own comments" ON public.community_comments;
CREATE POLICY "Users can update their own comments" ON public.community_comments AS PERMISSIVE FOR UPDATE TO public USING ((auth.uid() = user_id));

DROP POLICY IF EXISTS "Users can create comment reactions" ON public.community_comment_reactions;
CREATE POLICY "Users can create comment reactions" ON public.community_comment_reactions AS PERMISSIVE FOR INSERT TO public WITH CHECK ((auth.uid() = user_id));

DROP POLICY IF EXISTS "Authenticated users can create reactions" ON public.community_reactions;
CREATE POLICY "Authenticated users can create reactions" ON public.community_reactions AS PERMISSIVE FOR INSERT TO authenticated WITH CHECK ((auth.uid() = user_id));

DROP POLICY IF EXISTS "Users can update own reactions only" ON public.community_reactions;
CREATE POLICY "Users can update own reactions only" ON public.community_reactions AS PERMISSIVE FOR UPDATE TO authenticated USING ((auth.uid() = user_id)) WITH CHECK ((auth.uid() = user_id));

DROP POLICY IF EXISTS "Users can create polls on their own posts" ON public.community_polls;
CREATE POLICY "Users can create polls on their own posts" ON public.community_polls AS PERMISSIVE FOR INSERT TO authenticated WITH CHECK ((auth.uid() = user_id));

DROP POLICY IF EXISTS "Authors and admins can update polls" ON public.community_polls;
CREATE POLICY "Authors and admins can update polls" ON public.community_polls AS PERMISSIVE FOR UPDATE TO authenticated USING (((auth.uid() = user_id) OR has_role(auth.uid(), 'admin'::member_role)));

DROP POLICY IF EXISTS "Users can cast their own poll vote" ON public.community_poll_votes;
CREATE POLICY "Users can cast their own poll vote" ON public.community_poll_votes AS PERMISSIVE FOR INSERT TO authenticated WITH CHECK ((auth.uid() = user_id));

DROP POLICY IF EXISTS "Users can change their own poll vote" ON public.community_poll_votes;
CREATE POLICY "Users can change their own poll vote" ON public.community_poll_votes AS PERMISSIVE FOR UPDATE TO authenticated USING ((auth.uid() = user_id));

DROP POLICY IF EXISTS "Members record own views" ON public.community_post_views;
CREATE POLICY "Members record own views" ON public.community_post_views AS PERMISSIVE FOR INSERT TO authenticated WITH CHECK ((user_id = auth.uid()));

DROP POLICY IF EXISTS "Authenticated users can create groups" ON public.community_groups;
CREATE POLICY "Authenticated users can create groups" ON public.community_groups AS PERMISSIVE FOR INSERT TO authenticated WITH CHECK ((auth.uid() = created_by));

DROP POLICY IF EXISTS "Staff can create communities" ON public.community_groups;
DROP POLICY IF EXISTS "Admins and creators can update groups" ON public.community_groups;
CREATE POLICY "Admins and creators can update groups" ON public.community_groups AS PERMISSIVE FOR UPDATE TO authenticated USING (((auth.uid() = created_by) OR is_current_user_admin() OR is_current_user_owner())) WITH CHECK (((auth.uid() = created_by) OR is_current_user_admin() OR is_current_user_owner()));

DROP POLICY IF EXISTS "Staff can update communities" ON public.community_groups;
DROP POLICY IF EXISTS "Group creators can delete their groups" ON public.community_groups;
CREATE POLICY "Group creators can delete their groups" ON public.community_groups AS PERMISSIVE FOR DELETE TO authenticated USING ((auth.uid() = created_by));

DROP POLICY IF EXISTS "Staff can delete communities" ON public.community_groups;
DROP POLICY IF EXISTS "Users can join groups they have permission for" ON public.group_memberships;
CREATE POLICY "Users can join groups they have permission for" ON public.group_memberships AS PERMISSIVE FOR INSERT TO public WITH CHECK (((auth.uid() = user_id) AND can_join_group(group_id, auth.uid()) AND ((NOT (EXISTS ( SELECT 1
   FROM community_groups
  WHERE ((community_groups.id = group_memberships.group_id) AND (community_groups.is_premium = true))))) OR user_has_premium_subscription(auth.uid()))));

DROP POLICY IF EXISTS "Users can update their own messages" ON public.group_messages;
CREATE POLICY "Users can update their own messages" ON public.group_messages AS PERMISSIVE FOR UPDATE TO public USING ((auth.uid() = user_id));

DROP POLICY IF EXISTS "Users can enroll in courses" ON public.course_enrollments;
CREATE POLICY "Users can enroll in courses" ON public.course_enrollments AS PERMISSIVE FOR INSERT TO public WITH CHECK ((auth.uid() = user_id));

DROP POLICY IF EXISTS "Users can update their own enrollment progress" ON public.course_enrollments;
CREATE POLICY "Users can update their own enrollment progress" ON public.course_enrollments AS PERMISSIVE FOR UPDATE TO public USING ((auth.uid() = user_id));

DROP POLICY IF EXISTS "Users can create courses" ON public.courses;
CREATE POLICY "Users can create courses" ON public.courses AS PERMISSIVE FOR INSERT TO public WITH CHECK ((auth.uid() = created_by));

DROP POLICY IF EXISTS "Users can update their own courses" ON public.courses;
CREATE POLICY "Users can update their own courses" ON public.courses AS PERMISSIVE FOR UPDATE TO public USING ((auth.uid() = created_by));

DROP POLICY IF EXISTS "Users can upload community images" ON storage.objects;
CREATE POLICY "Users can upload community images" ON storage.objects AS PERMISSIVE FOR INSERT TO authenticated WITH CHECK (((bucket_id = 'community-images'::text) AND ((auth.uid())::text = (storage.foldername(name))[1])));

DROP POLICY IF EXISTS "Users can update their own community images" ON storage.objects;
CREATE POLICY "Users can update their own community images" ON storage.objects AS PERMISSIVE FOR UPDATE TO authenticated USING (((bucket_id = 'community-images'::text) AND ((auth.uid())::text = (storage.foldername(name))[1])));

DROP POLICY IF EXISTS "Anyone can view community images" ON storage.objects;
CREATE POLICY "Anyone can view community images" ON storage.objects AS PERMISSIVE FOR SELECT TO public USING ((bucket_id = 'community-images'::text));

DROP POLICY IF EXISTS "Uploaders and staff can list community images" ON storage.objects;
DROP POLICY IF EXISTS "Owners or admins can upload community photos" ON storage.objects;
CREATE POLICY "Owners or admins can upload community photos" ON storage.objects AS PERMISSIVE FOR INSERT TO authenticated WITH CHECK (((bucket_id = 'community-photos'::text) AND (((auth.uid())::text = (storage.foldername(name))[1]) OR is_current_user_admin() OR is_current_user_owner())));

DROP POLICY IF EXISTS "Owners or admins can update community photos" ON storage.objects;
CREATE POLICY "Owners or admins can update community photos" ON storage.objects AS PERMISSIVE FOR UPDATE TO authenticated USING (((bucket_id = 'community-photos'::text) AND (((auth.uid())::text = (storage.foldername(name))[1]) OR is_current_user_admin() OR is_current_user_owner()))) WITH CHECK (((bucket_id = 'community-photos'::text) AND (((auth.uid())::text = (storage.foldername(name))[1]) OR is_current_user_admin() OR is_current_user_owner())));

DROP POLICY IF EXISTS "Public read access for community photos" ON storage.objects;
CREATE POLICY "Public read access for community photos" ON storage.objects AS PERMISSIVE FOR SELECT TO public USING ((bucket_id = 'community-photos'::text));

DROP POLICY IF EXISTS "Staff can list community photos" ON storage.objects;
-- 2. Triggers added by the hardening file
DROP TRIGGER IF EXISTS prevent_community_move ON public.community_posts;
DROP TRIGGER IF EXISTS prevent_community_move ON public.community_comments;
DROP TRIGGER IF EXISTS prevent_community_move ON public.community_reactions;
DROP TRIGGER IF EXISTS prevent_community_move ON public.community_polls;
DROP TRIGGER IF EXISTS prevent_community_move ON public.community_poll_votes;
DROP TRIGGER IF EXISTS check_community_name ON public.community_groups;

-- 3. Functions added by the hardening file
DROP FUNCTION IF EXISTS public.can_self_join_community(uuid);
DROP FUNCTION IF EXISTS public.has_any_community_access();
DROP FUNCTION IF EXISTS public.can_access_community_poll(uuid);
DROP FUNCTION IF EXISTS public.can_access_community_comment(uuid);
DROP FUNCTION IF EXISTS public.can_access_community_post(uuid);
DROP FUNCTION IF EXISTS public.can_access_community_program(text);
DROP FUNCTION IF EXISTS public.check_community_name();
DROP FUNCTION IF EXISTS public.community_builtin_program(text);
DROP FUNCTION IF EXISTS public.prevent_community_move();

COMMIT;
