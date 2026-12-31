-- Test fixture: the community tables, functions, triggers and policies as they were
-- live on 2026-12-31, before community-access-hardening.sql. Structure only, no member data.
-- Local stand-ins replace the platform schemas; net.http_post only records the call.
SET check_function_bodies = off;
CREATE ROLE anon NOLOGIN;
CREATE ROLE authenticated NOLOGIN;
CREATE ROLE service_role NOLOGIN BYPASSRLS;
CREATE SCHEMA auth;
CREATE SCHEMA net;
CREATE SCHEMA storage;
GRANT USAGE ON SCHEMA public, auth, storage, net TO anon, authenticated, service_role;
CREATE TABLE auth.users (id uuid PRIMARY KEY, email text);
CREATE FUNCTION auth.uid() RETURNS uuid LANGUAGE sql STABLE AS $$ SELECT NULLIF(current_setting('request.jwt.claims', true)::jsonb ->> 'sub', '')::uuid $$;
CREATE FUNCTION auth.role() RETURNS text LANGUAGE sql STABLE AS $$ SELECT current_setting('request.jwt.claims', true)::jsonb ->> 'role' $$;
CREATE TABLE net.calls (id serial, url text, body jsonb);
CREATE FUNCTION net.http_post(url text, body jsonb DEFAULT '{}', params jsonb DEFAULT '{}', headers jsonb DEFAULT '{}', timeout_milliseconds int DEFAULT 5000)
RETURNS bigint LANGUAGE sql SECURITY DEFINER AS $$ INSERT INTO net.calls (url, body) VALUES ($1, $2) RETURNING id::bigint $$;
CREATE TABLE storage.objects (id uuid PRIMARY KEY DEFAULT gen_random_uuid(), bucket_id text, name text);
CREATE FUNCTION storage.foldername(name text) RETURNS text[] LANGUAGE sql IMMUTABLE AS $$ SELECT (string_to_array(name, '/'))[1:array_length(string_to_array(name, '/'), 1) - 1] $$;
ALTER TABLE storage.objects ENABLE ROW LEVEL SECURITY;
GRANT ALL ON storage.objects TO anon, authenticated, service_role;
CREATE TYPE public.member_role AS ENUM ('member', 'billing_manager', 'admin', 'moderator', 'group_owner', 'accountability_partner', 'owner');
CREATE FUNCTION public.issue_job_token(p_purpose text) RETURNS text LANGUAGE sql AS $$ SELECT 'test-token'::text $$;

CREATE TABLE public.channel_members (id uuid DEFAULT gen_random_uuid() NOT NULL, channel_id uuid NOT NULL, user_id uuid NOT NULL, role text DEFAULT 'member'::text NOT NULL, joined_at timestamp with time zone DEFAULT now() NOT NULL);
CREATE TABLE public.channels (id uuid DEFAULT gen_random_uuid() NOT NULL, name text NOT NULL, description text, is_private boolean DEFAULT false NOT NULL, created_by uuid NOT NULL, created_at timestamp with time zone DEFAULT now() NOT NULL, updated_at timestamp with time zone DEFAULT now() NOT NULL, associated_group_calls uuid[] DEFAULT '{}'::uuid[], associated_courses uuid[] DEFAULT '{}'::uuid[], order_index integer);
CREATE TABLE public.community_comment_reactions (id uuid DEFAULT gen_random_uuid() NOT NULL, comment_id uuid NOT NULL, user_id uuid NOT NULL, reaction_type text DEFAULT 'like'::text NOT NULL, created_at timestamp with time zone DEFAULT now() NOT NULL);
CREATE TABLE public.community_comments (id uuid DEFAULT gen_random_uuid() NOT NULL, post_id uuid NOT NULL, user_id uuid NOT NULL, content text NOT NULL, created_at timestamp with time zone DEFAULT now() NOT NULL, updated_at timestamp with time zone DEFAULT now() NOT NULL, image_url text, audio_url text, video_url text);
CREATE TABLE public.community_events (id uuid DEFAULT gen_random_uuid() NOT NULL, program text NOT NULL, title text NOT NULL, description text, event_at timestamp with time zone NOT NULL, duration_minutes integer DEFAULT 60 NOT NULL, location text, join_url text, cover_image_url text, created_by uuid NOT NULL, created_at timestamp with time zone DEFAULT now() NOT NULL, updated_at timestamp with time zone DEFAULT now() NOT NULL, recurrence text DEFAULT 'none'::text NOT NULL, recurrence_end_date date);
CREATE TABLE public.community_groups (id uuid DEFAULT gen_random_uuid() NOT NULL, name text NOT NULL, description text, is_private boolean DEFAULT false NOT NULL, created_by uuid NOT NULL, created_at timestamp with time zone DEFAULT now() NOT NULL, updated_at timestamp with time zone DEFAULT now() NOT NULL, is_premium boolean DEFAULT false NOT NULL, program_id uuid, associated_courses uuid[] DEFAULT '{}'::uuid[], associated_group_calls uuid[] DEFAULT '{}'::uuid[], order_index integer DEFAULT 0, image_url text);
CREATE TABLE public.community_manager_settings (id uuid DEFAULT gen_random_uuid() NOT NULL, enabled boolean DEFAULT true NOT NULL, persona_user_id uuid DEFAULT 'be40b593-93de-4edc-baae-99d8b1c6757e'::uuid NOT NULL, reply_enabled boolean DEFAULT true NOT NULL, post_hour_utc smallint DEFAULT 14 NOT NULL, last_post_at timestamp with time zone, updated_at timestamp with time zone DEFAULT now() NOT NULL);
CREATE TABLE public.community_member_activity (user_id uuid NOT NULL, last_seen_at timestamp with time zone DEFAULT now() NOT NULL);
CREATE TABLE public.community_poll_votes (id uuid DEFAULT gen_random_uuid() NOT NULL, poll_id uuid NOT NULL, user_id uuid NOT NULL, option_index integer NOT NULL, created_at timestamp with time zone DEFAULT now() NOT NULL);
CREATE TABLE public.community_polls (id uuid DEFAULT gen_random_uuid() NOT NULL, post_id uuid NOT NULL, user_id uuid NOT NULL, question text NOT NULL, options jsonb NOT NULL, created_at timestamp with time zone DEFAULT now() NOT NULL);
CREATE TABLE public.community_post_views (id uuid DEFAULT gen_random_uuid() NOT NULL, post_id uuid NOT NULL, user_id uuid NOT NULL, viewed_at timestamp with time zone DEFAULT now() NOT NULL);
CREATE TABLE public.community_posts (id uuid DEFAULT gen_random_uuid() NOT NULL, user_id uuid NOT NULL, content text NOT NULL, image_url text, created_at timestamp with time zone DEFAULT now() NOT NULL, updated_at timestamp with time zone DEFAULT now() NOT NULL, audio_url text, parent_id uuid, channel_id uuid, video_url text, category text DEFAULT 'discussion'::text, program text DEFAULT 'tfba'::text, pinned boolean DEFAULT false NOT NULL, pinned_at timestamp with time zone, title text, gif_url text, recording_source_post_id uuid);
CREATE TABLE public.community_reactions (id uuid DEFAULT gen_random_uuid() NOT NULL, user_id uuid NOT NULL, post_id uuid, comment_id uuid, reaction_type text DEFAULT 'like'::text NOT NULL, created_at timestamp with time zone DEFAULT now() NOT NULL);
CREATE TABLE public.course_certificates (id uuid DEFAULT gen_random_uuid() NOT NULL, user_id uuid NOT NULL, course_id uuid NOT NULL, certificate_number text NOT NULL, completion_date timestamp with time zone DEFAULT now() NOT NULL, created_at timestamp with time zone DEFAULT now() NOT NULL, updated_at timestamp with time zone DEFAULT now() NOT NULL);
CREATE TABLE public.course_enrollments (id uuid DEFAULT gen_random_uuid() NOT NULL, course_id uuid, user_id uuid, progress integer DEFAULT 0, completed_at timestamp with time zone, enrolled_at timestamp with time zone DEFAULT now() NOT NULL);
CREATE TABLE public.courses (id uuid DEFAULT gen_random_uuid() NOT NULL, title text NOT NULL, description text, instructor text, duration text, level text DEFAULT 'Beginner'::text, price text DEFAULT 'Free'::text, image_url text, category text, created_by uuid, created_at timestamp with time zone DEFAULT now() NOT NULL, updated_at timestamp with time zone DEFAULT now() NOT NULL, status text DEFAULT 'published'::text NOT NULL, is_private boolean DEFAULT false NOT NULL, community_ids uuid[] DEFAULT '{}'::uuid[] NOT NULL, order_index integer DEFAULT 0);
CREATE TABLE public.group_call_quotas (id uuid DEFAULT gen_random_uuid() NOT NULL, group_id uuid NOT NULL, period_start date NOT NULL, period_end date NOT NULL, group_calls_used integer DEFAULT 0 NOT NULL, individual_calls_used integer DEFAULT 0 NOT NULL, group_calls_limit integer DEFAULT 0 NOT NULL, individual_calls_limit integer DEFAULT 0 NOT NULL, created_at timestamp with time zone DEFAULT now() NOT NULL, updated_at timestamp with time zone DEFAULT now() NOT NULL);
CREATE TABLE public.group_courses (id uuid DEFAULT gen_random_uuid() NOT NULL, group_id uuid NOT NULL, course_id uuid NOT NULL, created_at timestamp with time zone DEFAULT now() NOT NULL);
CREATE TABLE public.group_memberships (id uuid DEFAULT gen_random_uuid() NOT NULL, group_id uuid NOT NULL, user_id uuid NOT NULL, role text DEFAULT 'member'::text NOT NULL, joined_at timestamp with time zone DEFAULT now() NOT NULL);
CREATE TABLE public.group_messages (id uuid DEFAULT gen_random_uuid() NOT NULL, group_id uuid NOT NULL, user_id uuid NOT NULL, content text NOT NULL, message_type text DEFAULT 'text'::text NOT NULL, file_url text, reply_to uuid, created_at timestamp with time zone DEFAULT now() NOT NULL, updated_at timestamp with time zone DEFAULT now() NOT NULL, attachment_url text, attachment_type text, attachment_name text, attachment_size integer);
CREATE TABLE public.notifications (id uuid DEFAULT gen_random_uuid() NOT NULL, user_id uuid NOT NULL, sender_id uuid NOT NULL, notification_type text NOT NULL, title text NOT NULL, message text NOT NULL, reference_id uuid, is_read boolean DEFAULT false NOT NULL, created_at timestamp with time zone DEFAULT now() NOT NULL, updated_at timestamp with time zone DEFAULT now() NOT NULL, link text);
CREATE TABLE public.profiles (id uuid DEFAULT gen_random_uuid() NOT NULL, user_id uuid NOT NULL, first_name text, last_name text, display_name text, avatar_url text, bio text, phone text, family_role text, created_at timestamp with time zone DEFAULT now() NOT NULL, updated_at timestamp with time zone DEFAULT now() NOT NULL, occupation text, is_admin boolean DEFAULT false, is_accountability_partner boolean DEFAULT false, accountability_specialties text[], admin_permissions text[], is_moderator boolean DEFAULT false, program_name text, membership_type text DEFAULT 'free'::text, profile_photo_uploaded boolean DEFAULT false NOT NULL, activation_point text, investment_amount numeric DEFAULT 0, backend_cash_collected numeric DEFAULT 0, cover_photo_url text, website text, location text, instagram_url text, youtube_url text, facebook_url text, linkedin_url text, email text, street_address text, city text, state text, zip_code text, mailing_address text, truheirs_access boolean DEFAULT true NOT NULL, needs_profile_completion boolean DEFAULT false, admin_notes text, admin_joined_date date, program_contract_value numeric, program_cash_collected numeric, stripe_subscription_id text, contract_start_date date, contract_due_date date, contract_extension_date date, activation_points text[] DEFAULT '{}'::text[], satisfaction_score integer, first_win_date date, testimonial_review text, trustpilot_review_url text, trust_design_booked boolean DEFAULT false, linked_user_ids uuid[] DEFAULT '{}'::uuid[] NOT NULL, partner_group_id uuid, skip_onboarding boolean DEFAULT false NOT NULL, software_only boolean DEFAULT false NOT NULL, truheirs_paid_until date, subscription_paused boolean DEFAULT false NOT NULL, paused_at timestamp with time zone);
CREATE TABLE public.programs (id uuid DEFAULT gen_random_uuid() NOT NULL, name text NOT NULL, description text, max_groups integer, monthly_group_calls integer DEFAULT 0, monthly_individual_calls integer DEFAULT 0, created_by uuid NOT NULL, created_at timestamp with time zone DEFAULT now() NOT NULL, updated_at timestamp with time zone DEFAULT now() NOT NULL, is_active boolean DEFAULT true NOT NULL);
CREATE TABLE public.subscribers (id uuid DEFAULT gen_random_uuid() NOT NULL, user_id uuid, email text NOT NULL, stripe_customer_id text, subscribed boolean DEFAULT false NOT NULL, subscription_tier text, subscription_end timestamp with time zone, updated_at timestamp with time zone DEFAULT now() NOT NULL, created_at timestamp with time zone DEFAULT now() NOT NULL, trial_start_date timestamp with time zone, trial_end_date timestamp with time zone, trial_days_remaining integer DEFAULT 0, early_payment_date timestamp with time zone, community_join_date timestamp with time zone, subscription_period text DEFAULT 'monthly'::text);
CREATE TABLE public.user_roles (id uuid DEFAULT gen_random_uuid() NOT NULL, user_id uuid NOT NULL, role member_role DEFAULT 'member'::member_role NOT NULL, assigned_by uuid, assigned_at timestamp with time zone DEFAULT now(), created_at timestamp with time zone DEFAULT now());
ALTER TABLE public.channel_members ADD CONSTRAINT channel_members_channel_id_user_id_key UNIQUE (channel_id, user_id);
ALTER TABLE public.channel_members ADD CONSTRAINT channel_members_pkey PRIMARY KEY (id);
ALTER TABLE public.channels ADD CONSTRAINT channels_pkey PRIMARY KEY (id);
ALTER TABLE public.community_comment_reactions ADD CONSTRAINT community_comment_reactions_comment_id_user_id_reaction_typ_key UNIQUE (comment_id, user_id, reaction_type);
ALTER TABLE public.community_comment_reactions ADD CONSTRAINT community_comment_reactions_pkey PRIMARY KEY (id);
ALTER TABLE public.community_comments ADD CONSTRAINT community_comments_pkey PRIMARY KEY (id);
ALTER TABLE public.community_events ADD CONSTRAINT community_events_pkey PRIMARY KEY (id);
ALTER TABLE public.community_events ADD CONSTRAINT community_events_recurrence_check CHECK ((recurrence = ANY (ARRAY['none'::text, 'daily'::text, 'weekly'::text, 'biweekly'::text, 'monthly'::text, 'monthly_nth'::text])));
ALTER TABLE public.community_groups ADD CONSTRAINT community_groups_pkey PRIMARY KEY (id);
ALTER TABLE public.community_manager_settings ADD CONSTRAINT community_manager_settings_pkey PRIMARY KEY (id);
ALTER TABLE public.community_member_activity ADD CONSTRAINT community_member_activity_pkey PRIMARY KEY (user_id);
ALTER TABLE public.community_poll_votes ADD CONSTRAINT community_poll_votes_pkey PRIMARY KEY (id);
ALTER TABLE public.community_poll_votes ADD CONSTRAINT community_poll_votes_poll_id_user_id_key UNIQUE (poll_id, user_id);
ALTER TABLE public.community_polls ADD CONSTRAINT community_polls_pkey PRIMARY KEY (id);
ALTER TABLE public.community_post_views ADD CONSTRAINT community_post_views_pkey PRIMARY KEY (id);
ALTER TABLE public.community_post_views ADD CONSTRAINT community_post_views_post_id_user_id_key UNIQUE (post_id, user_id);
ALTER TABLE public.community_posts ADD CONSTRAINT community_posts_pkey PRIMARY KEY (id);
ALTER TABLE public.community_reactions ADD CONSTRAINT community_reactions_check CHECK ((((post_id IS NOT NULL) AND (comment_id IS NULL)) OR ((post_id IS NULL) AND (comment_id IS NOT NULL))));
ALTER TABLE public.community_reactions ADD CONSTRAINT community_reactions_pkey PRIMARY KEY (id);
ALTER TABLE public.community_reactions ADD CONSTRAINT community_reactions_reaction_type_check CHECK ((reaction_type = ANY (ARRAY['like'::text, 'love'::text, 'laugh'::text, 'wow'::text, 'sad'::text, 'angry'::text])));
ALTER TABLE public.community_reactions ADD CONSTRAINT community_reactions_user_id_comment_id_reaction_type_key UNIQUE (user_id, comment_id, reaction_type);
ALTER TABLE public.community_reactions ADD CONSTRAINT community_reactions_user_id_post_id_reaction_type_key UNIQUE (user_id, post_id, reaction_type);
ALTER TABLE public.course_certificates ADD CONSTRAINT course_certificates_certificate_number_key UNIQUE (certificate_number);
ALTER TABLE public.course_certificates ADD CONSTRAINT course_certificates_pkey PRIMARY KEY (id);
ALTER TABLE public.course_certificates ADD CONSTRAINT course_certificates_user_id_course_id_key UNIQUE (user_id, course_id);
ALTER TABLE public.course_enrollments ADD CONSTRAINT course_enrollments_course_id_user_id_key UNIQUE (course_id, user_id);
ALTER TABLE public.course_enrollments ADD CONSTRAINT course_enrollments_pkey PRIMARY KEY (id);
ALTER TABLE public.course_enrollments ADD CONSTRAINT course_enrollments_progress_check CHECK (((progress >= 0) AND (progress <= 100)));
ALTER TABLE public.courses ADD CONSTRAINT courses_pkey PRIMARY KEY (id);
ALTER TABLE public.courses ADD CONSTRAINT courses_status_check CHECK ((status = ANY (ARRAY['draft'::text, 'published'::text])));
ALTER TABLE public.group_call_quotas ADD CONSTRAINT group_call_quotas_group_id_period_start_key UNIQUE (group_id, period_start);
ALTER TABLE public.group_call_quotas ADD CONSTRAINT group_call_quotas_pkey PRIMARY KEY (id);
ALTER TABLE public.group_courses ADD CONSTRAINT group_courses_group_id_course_id_key UNIQUE (group_id, course_id);
ALTER TABLE public.group_courses ADD CONSTRAINT group_courses_pkey PRIMARY KEY (id);
ALTER TABLE public.group_memberships ADD CONSTRAINT group_memberships_group_id_user_id_key UNIQUE (group_id, user_id);
ALTER TABLE public.group_memberships ADD CONSTRAINT group_memberships_pkey PRIMARY KEY (id);
ALTER TABLE public.group_messages ADD CONSTRAINT group_messages_pkey PRIMARY KEY (id);
ALTER TABLE public.notifications ADD CONSTRAINT notifications_notification_type_check CHECK ((notification_type = ANY (ARRAY['message'::text, 'meeting_scheduled'::text, 'community_post'::text, 'new_member'::text, 'trust_created'::text, 'course_created'::text, 'group_message'::text, 'family_message'::text, 'weekly_checkin'::text, 'feedback'::text, 'general'::text, 'post'::text])));
ALTER TABLE public.notifications ADD CONSTRAINT notifications_pkey PRIMARY KEY (id);
ALTER TABLE public.profiles ADD CONSTRAINT profiles_pkey PRIMARY KEY (id);
ALTER TABLE public.profiles ADD CONSTRAINT profiles_user_id_key UNIQUE (user_id);
ALTER TABLE public.programs ADD CONSTRAINT programs_pkey PRIMARY KEY (id);
ALTER TABLE public.subscribers ADD CONSTRAINT subscribers_email_key UNIQUE (email);
ALTER TABLE public.subscribers ADD CONSTRAINT subscribers_pkey PRIMARY KEY (id);
ALTER TABLE public.user_roles ADD CONSTRAINT user_roles_pkey PRIMARY KEY (id);
ALTER TABLE public.user_roles ADD CONSTRAINT user_roles_user_id_role_key UNIQUE (user_id, role);
ALTER TABLE public.channel_members ADD CONSTRAINT channel_members_channel_id_fkey FOREIGN KEY (channel_id) REFERENCES channels(id) ON DELETE CASCADE;
ALTER TABLE public.channel_members ADD CONSTRAINT channel_members_user_id_fkey FOREIGN KEY (user_id) REFERENCES auth.users(id) ON DELETE CASCADE;
ALTER TABLE public.channels ADD CONSTRAINT channels_created_by_fkey FOREIGN KEY (created_by) REFERENCES auth.users(id);
ALTER TABLE public.community_comment_reactions ADD CONSTRAINT community_comment_reactions_comment_id_fkey FOREIGN KEY (comment_id) REFERENCES community_comments(id) ON DELETE CASCADE;
ALTER TABLE public.community_comment_reactions ADD CONSTRAINT community_comment_reactions_user_id_fkey FOREIGN KEY (user_id) REFERENCES auth.users(id) ON DELETE CASCADE;
ALTER TABLE public.community_comments ADD CONSTRAINT community_comments_post_id_fkey FOREIGN KEY (post_id) REFERENCES community_posts(id) ON DELETE CASCADE;
ALTER TABLE public.community_groups ADD CONSTRAINT community_groups_program_id_fkey FOREIGN KEY (program_id) REFERENCES programs(id);
ALTER TABLE public.community_poll_votes ADD CONSTRAINT community_poll_votes_poll_id_fkey FOREIGN KEY (poll_id) REFERENCES community_polls(id) ON DELETE CASCADE;
ALTER TABLE public.community_polls ADD CONSTRAINT community_polls_post_id_fkey FOREIGN KEY (post_id) REFERENCES community_posts(id) ON DELETE CASCADE;
ALTER TABLE public.community_post_views ADD CONSTRAINT community_post_views_post_id_fkey FOREIGN KEY (post_id) REFERENCES community_posts(id) ON DELETE CASCADE;
ALTER TABLE public.community_posts ADD CONSTRAINT community_posts_channel_id_fkey FOREIGN KEY (channel_id) REFERENCES channels(id) ON DELETE SET NULL;
ALTER TABLE public.community_posts ADD CONSTRAINT community_posts_parent_id_fkey FOREIGN KEY (parent_id) REFERENCES community_posts(id) ON DELETE CASCADE;
ALTER TABLE public.community_posts ADD CONSTRAINT community_posts_recording_source_post_id_fkey FOREIGN KEY (recording_source_post_id) REFERENCES community_posts(id) ON DELETE SET NULL;
ALTER TABLE public.community_reactions ADD CONSTRAINT community_reactions_comment_id_fkey FOREIGN KEY (comment_id) REFERENCES community_comments(id) ON DELETE CASCADE;
ALTER TABLE public.community_reactions ADD CONSTRAINT community_reactions_post_id_fkey FOREIGN KEY (post_id) REFERENCES community_posts(id) ON DELETE CASCADE;
ALTER TABLE public.course_certificates ADD CONSTRAINT course_certificates_course_id_fkey FOREIGN KEY (course_id) REFERENCES courses(id) ON DELETE CASCADE;
ALTER TABLE public.course_certificates ADD CONSTRAINT course_certificates_user_id_fkey FOREIGN KEY (user_id) REFERENCES auth.users(id) ON DELETE CASCADE;
ALTER TABLE public.course_enrollments ADD CONSTRAINT course_enrollments_course_id_fkey FOREIGN KEY (course_id) REFERENCES courses(id) ON DELETE CASCADE;
ALTER TABLE public.course_enrollments ADD CONSTRAINT course_enrollments_user_id_fkey FOREIGN KEY (user_id) REFERENCES auth.users(id) ON DELETE CASCADE;
ALTER TABLE public.courses ADD CONSTRAINT courses_created_by_fkey FOREIGN KEY (created_by) REFERENCES auth.users(id) ON DELETE CASCADE;
ALTER TABLE public.group_call_quotas ADD CONSTRAINT group_call_quotas_group_id_fkey FOREIGN KEY (group_id) REFERENCES community_groups(id) ON DELETE CASCADE;
ALTER TABLE public.group_courses ADD CONSTRAINT group_courses_course_id_fkey FOREIGN KEY (course_id) REFERENCES courses(id) ON DELETE CASCADE;
ALTER TABLE public.group_courses ADD CONSTRAINT group_courses_group_id_fkey FOREIGN KEY (group_id) REFERENCES community_groups(id) ON DELETE CASCADE;
ALTER TABLE public.group_memberships ADD CONSTRAINT group_memberships_group_id_fkey FOREIGN KEY (group_id) REFERENCES community_groups(id) ON DELETE CASCADE;
ALTER TABLE public.group_messages ADD CONSTRAINT group_messages_group_id_fkey FOREIGN KEY (group_id) REFERENCES community_groups(id) ON DELETE CASCADE;
ALTER TABLE public.group_messages ADD CONSTRAINT group_messages_reply_to_fkey FOREIGN KEY (reply_to) REFERENCES group_messages(id);
ALTER TABLE public.notifications ADD CONSTRAINT notifications_sender_id_fkey FOREIGN KEY (sender_id) REFERENCES auth.users(id) ON DELETE CASCADE;
ALTER TABLE public.notifications ADD CONSTRAINT notifications_user_id_fkey FOREIGN KEY (user_id) REFERENCES auth.users(id) ON DELETE CASCADE;
ALTER TABLE public.profiles ADD CONSTRAINT profiles_user_id_fkey FOREIGN KEY (user_id) REFERENCES auth.users(id) ON DELETE CASCADE;
ALTER TABLE public.subscribers ADD CONSTRAINT subscribers_user_id_fkey FOREIGN KEY (user_id) REFERENCES auth.users(id) ON DELETE CASCADE;
CREATE UNIQUE INDEX community_posts_recording_source_unique ON public.community_posts USING btree (recording_source_post_id) WHERE (recording_source_post_id IS NOT NULL);
CREATE OR REPLACE FUNCTION public.assign_default_member_role()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
BEGIN
  -- Insert default 'member' role for new users
  INSERT INTO public.user_roles (user_id, role, assigned_by)
  VALUES (NEW.user_id, 'member', NEW.user_id)
  ON CONFLICT (user_id, role) DO NOTHING;
  
  RETURN NEW;
END;
$function$
;
CREATE OR REPLACE FUNCTION public.auto_assign_new_user_to_program_channel()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
BEGIN
  IF NEW.program_name IS NOT NULL THEN
    INSERT INTO public.group_memberships (group_id, user_id, role)
    SELECT id, NEW.user_id, 'member' FROM public.community_groups
    WHERE name = ANY(public.program_group_names(NEW.program_name))
    ON CONFLICT (group_id, user_id) DO NOTHING;
  END IF;
  RETURN NEW;
END;
$function$
;
CREATE OR REPLACE FUNCTION public.auto_assign_to_community_group()
 RETURNS trigger
 LANGUAGE plpgsql
 SET search_path TO 'public'
AS $function$
DECLARE program_item text;
BEGIN
  IF NEW.program_name IS NULL OR btrim(NEW.program_name) = '' THEN RETURN NEW; END IF;
  FOR program_item IN SELECT btrim(p) FROM unnest(string_to_array(NEW.program_name, ',')) AS p LOOP
    IF program_item = '' THEN CONTINUE; END IF;
    INSERT INTO group_memberships (group_id, user_id, role)
    SELECT id, NEW.user_id, 'member' FROM community_groups
    WHERE name = ANY(public.program_group_names(program_item))
    ON CONFLICT (group_id, user_id) DO NOTHING;
  END LOOP;
  RETURN NEW;
END;
$function$
;
CREATE OR REPLACE FUNCTION public.auto_assign_user_to_program_channel()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
BEGIN
  IF OLD.program_name IS DISTINCT FROM NEW.program_name THEN
    IF OLD.program_name IS NOT NULL THEN
      DELETE FROM public.group_memberships
       WHERE user_id = NEW.user_id
         AND group_id IN (SELECT id FROM public.community_groups
                          WHERE name = ANY(public.program_group_names(OLD.program_name)));
    END IF;
    IF NEW.program_name IS NOT NULL THEN
      INSERT INTO public.group_memberships (group_id, user_id, role)
      SELECT id, NEW.user_id, 'member' FROM public.community_groups
      WHERE name = ANY(public.program_group_names(NEW.program_name))
      ON CONFLICT (group_id, user_id) DO NOTHING;
    END IF;
  END IF;
  RETURN NEW;
END;
$function$
;
CREATE OR REPLACE FUNCTION public.auto_enroll_group_courses()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
BEGIN
  -- When a user joins a group, automatically enroll them in all group courses
  INSERT INTO public.course_enrollments (user_id, course_id)
  SELECT NEW.user_id, gc.course_id
  FROM public.group_courses gc
  WHERE gc.group_id = NEW.group_id
  AND NOT EXISTS (
    SELECT 1 FROM public.course_enrollments ce
    WHERE ce.user_id = NEW.user_id AND ce.course_id = gc.course_id
  );
  
  RETURN NEW;
END;
$function$
;
CREATE OR REPLACE FUNCTION public.auto_grant_channel_access()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE channel_id_to_grant UUID;
BEGIN
  IF NEW.program_name IS NULL THEN RETURN NEW; END IF;
  SELECT id INTO channel_id_to_grant FROM public.channels
  WHERE is_private = true
    AND name = ANY(public.program_group_names(NEW.program_name) || ARRAY[
      CASE WHEN 'The Trust Vault' = ANY(public.program_group_names(NEW.program_name)) THEN 'Family Vault' END,
      CASE WHEN 'The Private Estate Accelerator' = ANY(public.program_group_names(NEW.program_name)) THEN 'Family Business Accelerator' END,
      CASE WHEN 'The Succession Society' = ANY(public.program_group_names(NEW.program_name)) THEN 'Family Fortune Mastermind' END,
      CASE WHEN NEW.program_name = 'The Family Legacy: VIP Weekend' THEN 'Family Legacy VIP' END])
  LIMIT 1;
  IF channel_id_to_grant IS NOT NULL THEN
    INSERT INTO public.channel_members (channel_id, user_id, role)
    VALUES (channel_id_to_grant, NEW.user_id, 'member')
    ON CONFLICT (channel_id, user_id) DO NOTHING;
  END IF;
  RETURN NEW;
END;
$function$
;
CREATE OR REPLACE FUNCTION public.can_access_course(_course_id uuid)
 RETURNS boolean
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
  SELECT EXISTS (
    SELECT 1 FROM public.courses c
    WHERE c.id = _course_id
      AND (
        c.is_private IS NOT TRUE
        OR c.created_by = auth.uid()
        OR public.is_current_user_admin()
        OR public.is_current_user_owner()
        OR EXISTS (SELECT 1 FROM public.course_enrollments e
                   WHERE e.course_id = c.id AND e.user_id = auth.uid())
        OR EXISTS (SELECT 1 FROM public.group_memberships gm
                   WHERE gm.user_id = auth.uid()
                     AND c.community_ids IS NOT NULL
                     AND gm.group_id::text = ANY (c.community_ids::text[]))
      )
  )
$function$
;
CREATE OR REPLACE FUNCTION public.can_join_group(group_id uuid, user_id uuid)
 RETURNS boolean
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
  SELECT EXISTS (
    SELECT 1 FROM public.community_groups
    WHERE community_groups.id = $1 
    AND NOT community_groups.is_private
  ) OR EXISTS (
    SELECT 1 FROM public.group_memberships
    WHERE group_memberships.group_id = $1
    AND group_memberships.user_id = $2
    AND group_memberships.role IN ('admin', 'moderator')
  );
$function$
;
CREATE OR REPLACE FUNCTION public.community_has_everyone(p_content text)
 RETURNS boolean
 LANGUAGE sql
 IMMUTABLE
 SET search_path TO 'public'
AS $function$
 SELECT coalesce(regexp_replace(p_content,'<[^>]*>',' ','g') ~* '(^|[^[:alnum:]_@])@everyone\y',false);
$function$
;
CREATE OR REPLACE FUNCTION public.community_mentions_name(p_content text, p_name text)
 RETURNS boolean
 LANGUAGE sql
 IMMUTABLE
 SET search_path TO 'public'
AS $function$ SELECT nullif(btrim(p_name),'') IS NOT NULL AND regexp_replace(coalesce(p_content,''),'<[^>]*>',' ','g') ~* ('(^|[[:space:]])@'||regexp_replace(btrim(p_name),'([.\\+*?\[\](){}^$|])','\\\1','g')||'($|[^[:alnum:]_])'); $function$
;
CREATE OR REPLACE FUNCTION public.community_notification_recipients(p_program text, p_sender uuid)
 RETURNS TABLE(user_id uuid)
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
 SELECT DISTINCT gm.user_id FROM public.group_memberships gm
 JOIN public.community_groups cg ON cg.id=gm.group_id
 JOIN public.profiles p ON p.user_id=gm.user_id
 WHERE p_program IS NOT NULL AND btrim(p_program)<>''
 AND cg.name=ANY(public.program_group_names(p_program)) AND gm.user_id<>p_sender;
$function$
;
CREATE OR REPLACE FUNCTION public.community_program_tier(p_key text)
 RETURNS integer
 LANGUAGE sql
 IMMUTABLE
 SET search_path TO 'public'
AS $function$
  SELECT CASE
    WHEN p_key IN ('fbu','Community','Family Business University','The Family Business University') THEN 0
    WHEN p_key IN ('tfv','ttv','The Trust Vault','Trust Vault','The Family Vault') THEN 1
    WHEN p_key IN ('tfba','pea','The Private Estate Accelerator','Private Estate Accelerator','The Family Business Accelerator') THEN 2
    WHEN p_key IN ('tffm','tss','The Legacy InnerCircle','Legacy InnerCircle','The Succession Society','Succession Society','The Family Fortune Mastermind') THEN 3
    ELSE NULL END
$function$
;
CREATE OR REPLACE FUNCTION public.create_group_message_notification()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE
  sender_profile RECORD;
  member_record RECORD;
  group_info RECORD;
BEGIN
  -- Get sender profile and group info
  SELECT display_name, first_name, last_name 
  INTO sender_profile
  FROM public.profiles 
  WHERE user_id = NEW.user_id;
  
  SELECT name INTO group_info
  FROM public.community_groups 
  WHERE id = NEW.group_id;
  
  -- Create notifications for all group members except sender
  FOR member_record IN 
    SELECT user_id FROM public.group_memberships 
    WHERE group_id = NEW.group_id AND user_id != NEW.user_id
  LOOP
    INSERT INTO public.notifications (
      user_id,
      sender_id,
      notification_type,
      title,
      message,
      reference_id
    ) VALUES (
      member_record.user_id,
      NEW.user_id,
      'group_message',
      'New Group Message',
      COALESCE(
        sender_profile.display_name,
        CONCAT(sender_profile.first_name, ' ', sender_profile.last_name),
        'Someone'
      ) || ' posted in ' || COALESCE(group_info.name, 'a group'),
      NEW.id
    );
  END LOOP;
  
  RETURN NEW;
END;
$function$
;
CREATE OR REPLACE FUNCTION public.create_post_notification()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
BEGIN
  -- notify_community_post already notifies the same members; skip to avoid double pushes.
  RETURN NEW;
END;
$function$
;
CREATE OR REPLACE FUNCTION public.current_user_community_programs()
 RETURNS text[]
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
  WITH tiers AS (
    SELECT public.community_program_tier(cg.name) AS t
      FROM public.group_memberships gm JOIN public.community_groups cg ON cg.id = gm.group_id
     WHERE gm.user_id = auth.uid()
    UNION ALL
    SELECT public.community_program_tier(regexp_replace(btrim(x), '\s*\([^)]*\)\s*$', ''))
      FROM public.profiles p, unnest(string_to_array(p.program_name, ',')) AS x
     WHERE p.user_id = auth.uid()
    UNION ALL
    SELECT 0 FROM public.subscribers s WHERE s.user_id = auth.uid() AND s.subscribed IS TRUE
      AND NOT EXISTS (SELECT 1 FROM public.profiles p2 WHERE p2.user_id = auth.uid() AND p2.program_name ILIKE '%markus ai%')
  ), top AS (SELECT max(t) AS m FROM tiers)
  SELECT COALESCE(
    (SELECT (ARRAY['fbu','tfv','tfba','tffm'])[1:(top.m + 1)] FROM top WHERE top.m IS NOT NULL), ARRAY[]::text[])
    || CASE WHEN EXISTS (
         SELECT 1 FROM public.group_memberships gm JOIN public.community_groups cg ON cg.id = gm.group_id
          WHERE gm.user_id = auth.uid() AND cg.name = ANY(public.program_group_names('vip'))
       ) THEN ARRAY['vip'] ELSE ARRAY[]::text[] END
    || CASE WHEN EXISTS (
         SELECT 1 FROM public.group_memberships gm JOIN public.community_groups cg ON cg.id = gm.group_id
          WHERE gm.user_id = auth.uid() AND cg.name = 'Markus AI Members'
       ) OR EXISTS (
         SELECT 1 FROM public.profiles p WHERE p.user_id = auth.uid() AND p.program_name ILIKE '%markus ai%'
       ) THEN ARRAY['markusai'] ELSE ARRAY[]::text[] END
    || COALESCE((
         SELECT array_agg(cg.name ORDER BY cg.order_index, cg.name)
           FROM public.group_memberships gm
           JOIN public.community_groups cg ON cg.id = gm.group_id
          WHERE gm.user_id = auth.uid()
            AND public.community_program_tier(cg.name) IS NULL
            AND cg.name NOT IN ('The Family Legacy: VIP Weekend', 'Markus AI Members')
       ), ARRAY[]::text[])
$function$
;
CREATE OR REPLACE FUNCTION public.get_community_mention_members(p_program text)
 RETURNS TABLE(user_id uuid, display_name text, avatar_url text)
 LANGUAGE sql
 STABLE
 SET search_path TO 'public'
AS $function$
 WITH eligible AS (SELECT DISTINCT gm.user_id FROM public.group_memberships gm JOIN public.community_groups cg ON cg.id=gm.group_id WHERE cg.name=ANY(public.program_group_names(p_program)) AND auth.uid() IS NOT NULL AND (public.is_current_user_admin() OR public.is_current_user_owner() OR EXISTS(SELECT 1 FROM public.group_memberships own WHERE own.group_id=gm.group_id AND own.user_id=auth.uid()))) SELECT p.user_id,p.display_name,p.avatar_url FROM public.get_community_profiles(ARRAY(SELECT e.user_id FROM eligible e)) p WHERE nullif(btrim(p.display_name),'') IS NOT NULL ORDER BY p.display_name,p.user_id;
$function$
;
CREATE OR REPLACE FUNCTION public.get_community_profiles(p_user_ids uuid[])
 RETURNS TABLE(user_id uuid, display_name text, avatar_url text, first_initial text)
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
BEGIN
  RETURN QUERY
  SELECT 
    p.user_id,
    p.display_name,
    p.avatar_url,
    LEFT(COALESCE(p.first_name, p.display_name, ''), 1) as first_initial
  FROM profiles p
  WHERE p.user_id = ANY(get_community_profiles.p_user_ids);
END;
$function$
;
CREATE OR REPLACE FUNCTION public.get_community_profiles()
 RETURNS TABLE(user_id uuid, display_name text, avatar_url text, first_initial text)
 LANGUAGE sql
 STABLE
 SET search_path TO 'public'
AS $function$
  SELECT 
    p.user_id,
    p.display_name,
    p.avatar_url,
    CASE 
      WHEN LENGTH(COALESCE(p.first_name, '')) > 0 THEN LEFT(p.first_name, 1) || '.'
      ELSE NULL 
    END as first_initial
  FROM public.profiles p
  WHERE 
    -- Only return profiles that should be visible in community features
    p.display_name IS NOT NULL
    -- RLS policies will automatically apply when using SECURITY INVOKER
$function$
;
CREATE OR REPLACE FUNCTION public.guard_recording_source_post()
 RETURNS trigger
 LANGUAGE plpgsql
 SET search_path TO 'public'
AS $function$
BEGIN
 IF auth.role() IN ('anon','authenticated') AND pg_trigger_depth() = 1 THEN
  IF TG_OP = 'INSERT' THEN
   IF NEW.recording_source_post_id IS NOT NULL THEN
    RAISE EXCEPTION 'Recording copies are managed automatically';
   END IF;
  ELSE
   IF NEW.recording_source_post_id IS DISTINCT FROM OLD.recording_source_post_id THEN
    RAISE EXCEPTION 'Recording copies are managed automatically';
   END IF;
   IF OLD.recording_source_post_id IS NOT NULL
      AND NOT (COALESCE(public.is_current_user_admin(), false) OR COALESCE(public.is_current_user_owner(), false)) THEN
    RAISE EXCEPTION 'Recording copies are managed automatically';
   END IF;
  END IF;
 END IF;
 RETURN NEW;
END;
$function$
;
CREATE OR REPLACE FUNCTION public.handle_course_completion()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
BEGIN
  -- Check if progress reaches 100% and no certificate exists yet
  IF NEW.progress >= 100 AND (OLD.progress IS NULL OR OLD.progress < 100) THEN
    INSERT INTO public.course_certificates (
      user_id,
      course_id,
      certificate_number
    ) VALUES (
      NEW.user_id,
      NEW.course_id,
      public.generate_certificate_number()
    )
    ON CONFLICT (user_id, course_id) DO NOTHING;
  END IF;
  
  RETURN NEW;
END;
$function$
;
CREATE OR REPLACE FUNCTION public.handle_first_admin()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
BEGIN
  -- If no admins exist, make this user an admin
  IF NOT EXISTS (SELECT 1 FROM public.profiles WHERE is_admin = true) THEN
    NEW.is_admin = true;
    NEW.admin_permissions = ARRAY['manage_users', 'manage_groups', 'manage_settings'];
    
    -- Also insert into user_roles
    INSERT INTO public.user_roles (user_id, role, assigned_by)
    VALUES (NEW.user_id, 'admin', NEW.user_id);
  END IF;
  
  RETURN NEW;
END;
$function$
;
CREATE OR REPLACE FUNCTION public.has_role(_user_id uuid, _role member_role)
 RETURNS boolean
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
  SELECT EXISTS (
    SELECT 1
    FROM public.user_roles
    WHERE user_id = _user_id
      AND role = _role
  )
$function$
;
CREATE OR REPLACE FUNCTION public.is_current_user_admin()
 RETURNS boolean
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
  SELECT EXISTS (
    SELECT 1 FROM public.user_roles
    WHERE user_id = auth.uid() AND role = 'admin'::member_role
  )
$function$
;
CREATE OR REPLACE FUNCTION public.is_current_user_owner()
 RETURNS boolean
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
  SELECT public.has_role(auth.uid(), 'owner'::public.member_role)
$function$
;
CREATE OR REPLACE FUNCTION public.is_current_user_staff()
 RETURNS boolean
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
  SELECT public.is_current_user_admin() OR public.is_current_user_owner()
$function$
;
CREATE OR REPLACE FUNCTION public.is_group_member(group_id uuid, user_id uuid)
 RETURNS boolean
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
  SELECT EXISTS (
    SELECT 1 FROM public.group_memberships
    WHERE group_memberships.group_id = $1 
    AND group_memberships.user_id = $2
  );
$function$
;
CREATE OR REPLACE FUNCTION public.mirror_pea_recording_post()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
BEGIN
 IF NEW.program IS DISTINCT FROM 'tfba' OR NEW.category IS DISTINCT FROM 'recordings' OR NEW.parent_id IS NOT NULL OR NEW.recording_source_post_id IS NOT NULL THEN RETURN NEW; END IF;
 INSERT INTO public.community_posts (user_id,content,image_url,audio_url,video_url,gif_url,title,category,program,created_at,recording_source_post_id)
 VALUES (NEW.user_id,NEW.content,NEW.image_url,NEW.audio_url,NEW.video_url,NEW.gif_url,NEW.title,'recordings','tfv',NEW.created_at,NEW.id)
 ON CONFLICT (recording_source_post_id) WHERE recording_source_post_id IS NOT NULL DO UPDATE SET content=EXCLUDED.content,image_url=EXCLUDED.image_url,audio_url=EXCLUDED.audio_url,video_url=EXCLUDED.video_url,gif_url=EXCLUDED.gif_url,title=EXCLUDED.title,created_at=EXCLUDED.created_at;
 RETURN NEW;
END $function$
;
CREATE OR REPLACE FUNCTION public.notify_community_comment_everyone()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE post_program text; poster_name text; disp text; everyone boolean;
BEGIN
 SELECT program INTO post_program FROM public.community_posts WHERE id=NEW.post_id;
 SELECT display_name INTO poster_name FROM public.profiles WHERE user_id=NEW.user_id;
 disp:=coalesce(public.program_display_name(post_program),'Community'); everyone:=public.community_has_everyone(NEW.content);
 INSERT INTO public.notifications(user_id,sender_id,notification_type,title,message,reference_id,link)
 SELECT r.user_id,NEW.user_id,'community_post',CASE WHEN everyone THEN '@everyone in '||disp ELSE 'You were mentioned in '||disp END,
 coalesce(poster_name,'A member')||CASE WHEN everyone THEN ' mentioned everyone in a reply in ' ELSE ' mentioned you in a reply in ' END||disp,
 NEW.post_id,'/workspace-community?program='||post_program||'&post='||NEW.post_id FROM public.community_notification_recipients(post_program,NEW.user_id) r JOIN public.profiles p ON p.user_id=r.user_id WHERE everyone OR public.community_mentions_name(NEW.content,p.display_name);
 RETURN NEW;
END; $function$
;
CREATE OR REPLACE FUNCTION public.notify_community_post()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE poster_name text; disp text; everyone boolean;
BEGIN
 SELECT display_name INTO poster_name FROM public.profiles WHERE user_id=NEW.user_id;
 disp:=coalesce(public.program_display_name(NEW.program),'Community'); everyone:=public.community_has_everyone(NEW.content);
 INSERT INTO public.notifications(user_id,sender_id,notification_type,title,message,reference_id,link)
 SELECT r.user_id,NEW.user_id,'community_post',CASE WHEN everyone THEN '@everyone in '||disp WHEN public.community_mentions_name(NEW.content,p.display_name) THEN 'You were mentioned in '||disp ELSE 'New Post in '||disp END,
 coalesce(poster_name,'A member')||CASE WHEN everyone THEN ' mentioned everyone in ' WHEN public.community_mentions_name(NEW.content,p.display_name) THEN ' mentioned you in ' ELSE ' posted in ' END||disp,
 NEW.id,'/workspace-community?program='||NEW.program||'&post='||NEW.id FROM public.community_notification_recipients(NEW.program,NEW.user_id) r JOIN public.profiles p ON p.user_id=r.user_id;
 RETURN NEW;
END; $function$
;
CREATE OR REPLACE FUNCTION public.notify_course_created()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE
  creator_name TEXT;
  target_user RECORD;
BEGIN
  SELECT display_name INTO creator_name FROM public.profiles WHERE user_id = NEW.created_by;
  
  FOR target_user IN 
    SELECT user_id FROM public.profiles WHERE user_id != NEW.created_by
  LOOP
    INSERT INTO public.notifications (user_id, sender_id, notification_type, title, message, reference_id, link)
    VALUES (
      target_user.user_id,
      NEW.created_by,
      'course_created',
      'New Course: ' || NEW.title,
      COALESCE(creator_name, 'An admin') || ' added a new course',
      NEW.id,
      '/classroom'
    );
    RAISE LOG 'notification: type=course_created recipient=% ref=%', target_user.user_id, NEW.id;
  END LOOP;
  
  RETURN NEW;
END;
$function$
;
CREATE OR REPLACE FUNCTION public.notify_group_message()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE
  sender_name TEXT;
  target_user RECORD;
BEGIN
  SELECT display_name INTO sender_name FROM public.profiles WHERE user_id = NEW.user_id;
  
  FOR target_user IN 
    SELECT gm.user_id FROM public.group_memberships gm 
    WHERE gm.group_id = NEW.group_id AND gm.user_id != NEW.user_id
  LOOP
    INSERT INTO public.notifications (user_id, sender_id, notification_type, title, message, reference_id, link)
    VALUES (
      target_user.user_id,
      NEW.user_id,
      'group_message',
      'New Group Message',
      COALESCE(sender_name, 'A member') || ' sent a message in the group',
      NEW.id,
      '/community'
    );
    RAISE LOG 'notification: type=group_message recipient=% ref=%', target_user.user_id, NEW.id;
  END LOOP;
  
  RETURN NEW;
END;
$function$
;
CREATE OR REPLACE FUNCTION public.notify_new_member()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE
  target_user RECORD;
BEGIN
  FOR target_user IN 
    SELECT user_id FROM public.profiles WHERE user_id != NEW.user_id
  LOOP
    INSERT INTO public.notifications (user_id, sender_id, notification_type, title, message, reference_id, link)
    VALUES (
      target_user.user_id,
      NEW.user_id,
      'new_member',
      'New Member Joined',
      COALESCE(NEW.display_name, 'A new member') || ' has joined the community',
      NULL,
      '/workspace-members'
    );
    RAISE LOG 'notification: type=new_member recipient=% sender=%', target_user.user_id, NEW.user_id;
  END LOOP;
  
  RETURN NEW;
END;
$function$
;
CREATE OR REPLACE FUNCTION public.prevent_profile_privilege_escalation()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
BEGIN
  IF public.is_current_user_admin() THEN
    RETURN NEW;
  END IF;
  IF NEW.is_admin IS DISTINCT FROM OLD.is_admin
     OR NEW.is_moderator IS DISTINCT FROM OLD.is_moderator
     OR NEW.is_accountability_partner IS DISTINCT FROM OLD.is_accountability_partner
     OR NEW.admin_permissions IS DISTINCT FROM OLD.admin_permissions THEN
    RAISE EXCEPTION 'Not allowed to modify privilege fields on profile';
  END IF;
  RETURN NEW;
END;
$function$
;
CREATE OR REPLACE FUNCTION public.program_display_name(p_code text)
 RETURNS text
 LANGUAGE sql
 IMMUTABLE
 SET search_path TO 'public'
AS $function$
  SELECT CASE p_code
    WHEN 'fbu' THEN 'the Community'
    WHEN 'tfv' THEN 'The Trust Vault'
    WHEN 'tfba' THEN 'The Private Estate Accelerator'
    WHEN 'tffm' THEN 'The Legacy InnerCircle'
    WHEN 'vip' THEN 'The Family Legacy: VIP Weekend'
    WHEN 'markusai' THEN 'Markus AI'
    ELSE NULLIF(btrim(p_code), '')
  END
$function$
;
CREATE OR REPLACE FUNCTION public.program_group_names(p_key text)
 RETURNS text[]
 LANGUAGE sql
 IMMUTABLE
 SET search_path TO 'public'
AS $function$
  SELECT CASE
    WHEN p_key IN ('fbu','Community') THEN ARRAY['Community']
    WHEN p_key IN ('tfv','ttv','The Trust Vault','Trust Vault','The Family Vault') THEN ARRAY['The Trust Vault']
    WHEN p_key IN ('tfba','pea','The Private Estate Accelerator','Private Estate Accelerator','The Family Business Accelerator') THEN ARRAY['The Private Estate Accelerator','The Family Business Accelerator']
    WHEN p_key IN ('tffm','tss','The Legacy InnerCircle','Legacy InnerCircle','The Succession Society','Succession Society','The Family Fortune Mastermind') THEN ARRAY['The Legacy InnerCircle']
    WHEN p_key IN ('vip','The Family Legacy: VIP Weekend') THEN ARRAY['The Family Legacy: VIP Weekend']
    WHEN p_key IN ('markusai','Markus AI','Markus AI Members') THEN ARRAY['Markus AI Members']
    ELSE ARRAY[p_key] END $function$
;
CREATE OR REPLACE FUNCTION public.protect_profile_access_fields()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
BEGIN
  -- Server jobs (no signed-in user) and staff may change anything
  IF auth.uid() IS NULL OR public.is_current_user_staff() THEN
    RETURN NEW;
  END IF;

  IF TG_OP = 'INSERT' THEN
    NEW.program_name := NULL;
    NEW.membership_type := 'free';
    NEW.software_only := false;
    NEW.truheirs_paid_until := NULL;
    NEW.subscription_paused := false;
    NEW.paused_at := NULL;
    NEW.stripe_subscription_id := NULL;
    NEW.program_contract_value := NULL;
    NEW.program_cash_collected := NULL;
    NEW.investment_amount := 0;
    NEW.backend_cash_collected := 0;
    NEW.admin_notes := NULL;
    NEW.admin_joined_date := NULL;
    NEW.contract_start_date := NULL;
    NEW.contract_due_date := NULL;
    NEW.contract_extension_date := NULL;
    NEW.skip_onboarding := false;
    NEW.partner_group_id := NULL;
    NEW.linked_user_ids := '{}'::uuid[];
    RETURN NEW;
  END IF;

  IF NEW.program_name IS DISTINCT FROM OLD.program_name
     OR NEW.membership_type IS DISTINCT FROM OLD.membership_type
     OR NEW.truheirs_access IS DISTINCT FROM OLD.truheirs_access
     OR NEW.software_only IS DISTINCT FROM OLD.software_only
     OR NEW.truheirs_paid_until IS DISTINCT FROM OLD.truheirs_paid_until
     OR NEW.subscription_paused IS DISTINCT FROM OLD.subscription_paused
     OR NEW.paused_at IS DISTINCT FROM OLD.paused_at
     OR NEW.stripe_subscription_id IS DISTINCT FROM OLD.stripe_subscription_id
     OR NEW.program_contract_value IS DISTINCT FROM OLD.program_contract_value
     OR NEW.program_cash_collected IS DISTINCT FROM OLD.program_cash_collected
     OR NEW.investment_amount IS DISTINCT FROM OLD.investment_amount
     OR NEW.backend_cash_collected IS DISTINCT FROM OLD.backend_cash_collected
     OR NEW.admin_notes IS DISTINCT FROM OLD.admin_notes
     OR NEW.admin_joined_date IS DISTINCT FROM OLD.admin_joined_date
     OR NEW.contract_extension_date IS DISTINCT FROM OLD.contract_extension_date
     OR NEW.skip_onboarding IS DISTINCT FROM OLD.skip_onboarding
     OR NEW.partner_group_id IS DISTINCT FROM OLD.partner_group_id
     OR NEW.linked_user_ids IS DISTINCT FROM OLD.linked_user_ids
     -- Onboarding may fill program dates once, but never change them afterwards
     OR (OLD.contract_start_date IS NOT NULL AND NEW.contract_start_date IS DISTINCT FROM OLD.contract_start_date)
     OR (OLD.contract_due_date IS NOT NULL AND NEW.contract_due_date IS DISTINCT FROM OLD.contract_due_date)
  THEN
    RAISE EXCEPTION 'Only staff can change program, billing or access details';
  END IF;

  RETURN NEW;
END;
$function$
;
CREATE OR REPLACE FUNCTION public.restore_access_on_extension()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
BEGIN
  IF NEW.contract_extension_date IS NOT NULL
     AND NEW.contract_extension_date IS DISTINCT FROM OLD.contract_extension_date
     AND NEW.contract_extension_date >= current_date
     AND COALESCE(NEW.subscription_paused, false) = false THEN
    NEW.truheirs_access := true;
  END IF;
  RETURN NEW;
END;
$function$
;
CREATE OR REPLACE FUNCTION public.sync_partner_extension()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
BEGIN
  IF pg_trigger_depth() > 1 THEN RETURN NEW; END IF;
  IF NEW.contract_extension_date IS DISTINCT FROM OLD.contract_extension_date THEN
    UPDATE public.profiles p
    SET contract_extension_date = NEW.contract_extension_date
    WHERE p.user_id <> NEW.user_id
      AND p.contract_extension_date IS DISTINCT FROM NEW.contract_extension_date
      AND ((NEW.partner_group_id IS NOT NULL AND p.partner_group_id = NEW.partner_group_id)
           OR p.user_id = ANY(COALESCE(NEW.linked_user_ids, '{}')));
  END IF;
  RETURN NEW;
END; $function$
;
CREATE OR REPLACE FUNCTION public.trigger_community_manager_reply()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE
  settings_row public.community_manager_settings%ROWTYPE;
  parent_user uuid;
BEGIN
  SELECT * INTO settings_row FROM public.community_manager_settings LIMIT 1;
  IF settings_row.reply_enabled IS NOT TRUE THEN RETURN NEW; END IF;
  IF NEW.user_id = settings_row.persona_user_id THEN RETURN NEW; END IF;
  IF NEW.parent_id IS NULL THEN RETURN NEW; END IF;
  SELECT user_id INTO parent_user FROM public.community_posts WHERE id = NEW.parent_id;
  IF parent_user IS DISTINCT FROM settings_row.persona_user_id THEN RETURN NEW; END IF;

  PERFORM net.http_post(
    url := 'https://tbofkvyezmpovoezjyyl.supabase.co/functions/v1/community-manager-reply',
    headers := jsonb_build_object(
      'Content-Type', 'application/json',
      'apikey', '[REDACTED]',
      'Authorization', 'Bearer [REDACTED]',
      'x-job-token', public.issue_job_token('community-manager-reply')
    ),
    body := jsonb_build_object('comment_id', NEW.id)
  );
  RETURN NEW;
END;
$function$
;
CREATE OR REPLACE FUNCTION public.trigger_community_post_email()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
BEGIN
  IF NEW.parent_id IS NULL THEN
    BEGIN
      PERFORM net.http_post(
        url := 'https://tbofkvyezmpovoezjyyl.supabase.co/functions/v1/notify-community-post-email',
        body := jsonb_build_object(
          'post_id', NEW.id,
          'user_id', NEW.user_id,
          'content', NEW.content,
          'program', NEW.program,
          'category', NEW.category
        ),
        params := '{}'::jsonb,
        headers := jsonb_build_object(
          'Content-Type', 'application/json',
          'Authorization', 'Bearer [REDACTED]',
          'x-job-token', public.issue_job_token('notify-community-post-email')
        ),
        timeout_milliseconds := 5000
      );
    EXCEPTION WHEN OTHERS THEN
      RAISE WARNING 'Community post email dispatch skipped: %', SQLERRM;
    END;
  END IF;
  RETURN NEW;
END;
$function$
;
CREATE OR REPLACE FUNCTION public.trigger_push_notification()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
BEGIN
  BEGIN
    PERFORM net.http_post(
      url := 'https://tbofkvyezmpovoezjyyl.supabase.co/functions/v1/send-push-notification',
      body := jsonb_build_object(
        'user_id', NEW.user_id,
        'title', NEW.title,
        'message', NEW.message,
        'notification_type', NEW.notification_type,
        'reference_id', NEW.reference_id,
        'link', NEW.link
      ),
      params := '{}'::jsonb,
      headers := jsonb_build_object(
        'Content-Type', 'application/json',
        'Authorization', 'Bearer [REDACTED]',
        'x-job-token', public.issue_job_token('send-push-notification')
      ),
      timeout_milliseconds := 5000
    );
  EXCEPTION WHEN OTHERS THEN
    RAISE WARNING 'Push notification dispatch skipped: %', SQLERRM;
  END;
  RETURN NEW;
END;
$function$
;
CREATE OR REPLACE FUNCTION public.update_group_call_quotas()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
BEGIN
  -- When a group gets assigned to a program, create or update quotas
  IF NEW.program_id IS NOT NULL AND (OLD.program_id IS NULL OR OLD.program_id != NEW.program_id) THEN
    INSERT INTO public.group_call_quotas (
      group_id, 
      period_start, 
      period_end,
      group_calls_limit,
      individual_calls_limit
    )
    SELECT 
      NEW.id,
      DATE_TRUNC('month', CURRENT_DATE),
      (DATE_TRUNC('month', CURRENT_DATE) + INTERVAL '1 month' - INTERVAL '1 day')::DATE,
      p.monthly_group_calls,
      p.monthly_individual_calls
    FROM public.programs p 
    WHERE p.id = NEW.program_id
    ON CONFLICT (group_id, period_start) 
    DO UPDATE SET
      group_calls_limit = EXCLUDED.group_calls_limit,
      individual_calls_limit = EXCLUDED.individual_calls_limit,
      updated_at = now();
  END IF;
  
  RETURN NEW;
END;
$function$
;
CREATE OR REPLACE FUNCTION public.update_updated_at_column()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
BEGIN
    NEW.updated_at = now();
    RETURN NEW;
END;
$function$
;
CREATE OR REPLACE FUNCTION public.user_has_premium_subscription(user_id uuid)
 RETURNS boolean
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
  SELECT EXISTS (
    SELECT 1 FROM public.subscribers
    WHERE subscribers.user_id = $1 
    AND subscribers.subscribed = true
    AND (subscribers.subscription_end IS NULL OR subscribers.subscription_end > now())
  );
$function$
;
REVOKE ALL ON FUNCTION assign_default_member_role() FROM PUBLIC, anon, authenticated; GRANT EXECUTE ON FUNCTION assign_default_member_role() TO PUBLIC; GRANT EXECUTE ON FUNCTION assign_default_member_role() TO anon; GRANT EXECUTE ON FUNCTION assign_default_member_role() TO authenticated; GRANT EXECUTE ON FUNCTION assign_default_member_role() TO service_role;
REVOKE ALL ON FUNCTION auto_assign_new_user_to_program_channel() FROM PUBLIC, anon, authenticated; GRANT EXECUTE ON FUNCTION auto_assign_new_user_to_program_channel() TO PUBLIC; GRANT EXECUTE ON FUNCTION auto_assign_new_user_to_program_channel() TO anon; GRANT EXECUTE ON FUNCTION auto_assign_new_user_to_program_channel() TO authenticated; GRANT EXECUTE ON FUNCTION auto_assign_new_user_to_program_channel() TO service_role;
REVOKE ALL ON FUNCTION auto_assign_to_community_group() FROM PUBLIC, anon, authenticated; GRANT EXECUTE ON FUNCTION auto_assign_to_community_group() TO PUBLIC; GRANT EXECUTE ON FUNCTION auto_assign_to_community_group() TO anon; GRANT EXECUTE ON FUNCTION auto_assign_to_community_group() TO authenticated; GRANT EXECUTE ON FUNCTION auto_assign_to_community_group() TO service_role;
REVOKE ALL ON FUNCTION auto_assign_user_to_program_channel() FROM PUBLIC, anon, authenticated; GRANT EXECUTE ON FUNCTION auto_assign_user_to_program_channel() TO PUBLIC; GRANT EXECUTE ON FUNCTION auto_assign_user_to_program_channel() TO anon; GRANT EXECUTE ON FUNCTION auto_assign_user_to_program_channel() TO authenticated; GRANT EXECUTE ON FUNCTION auto_assign_user_to_program_channel() TO service_role;
REVOKE ALL ON FUNCTION auto_enroll_group_courses() FROM PUBLIC, anon, authenticated; GRANT EXECUTE ON FUNCTION auto_enroll_group_courses() TO PUBLIC; GRANT EXECUTE ON FUNCTION auto_enroll_group_courses() TO anon; GRANT EXECUTE ON FUNCTION auto_enroll_group_courses() TO authenticated; GRANT EXECUTE ON FUNCTION auto_enroll_group_courses() TO service_role;
REVOKE ALL ON FUNCTION auto_grant_channel_access() FROM PUBLIC, anon, authenticated; GRANT EXECUTE ON FUNCTION auto_grant_channel_access() TO PUBLIC; GRANT EXECUTE ON FUNCTION auto_grant_channel_access() TO anon; GRANT EXECUTE ON FUNCTION auto_grant_channel_access() TO authenticated; GRANT EXECUTE ON FUNCTION auto_grant_channel_access() TO service_role;
REVOKE ALL ON FUNCTION can_access_course(uuid) FROM PUBLIC, anon, authenticated; GRANT EXECUTE ON FUNCTION can_access_course(uuid) TO PUBLIC; GRANT EXECUTE ON FUNCTION can_access_course(uuid) TO anon; GRANT EXECUTE ON FUNCTION can_access_course(uuid) TO authenticated; GRANT EXECUTE ON FUNCTION can_access_course(uuid) TO service_role;
REVOKE ALL ON FUNCTION can_join_group(uuid,uuid) FROM PUBLIC, anon, authenticated; GRANT EXECUTE ON FUNCTION can_join_group(uuid,uuid) TO PUBLIC; GRANT EXECUTE ON FUNCTION can_join_group(uuid,uuid) TO anon; GRANT EXECUTE ON FUNCTION can_join_group(uuid,uuid) TO authenticated; GRANT EXECUTE ON FUNCTION can_join_group(uuid,uuid) TO service_role;
REVOKE ALL ON FUNCTION community_has_everyone(text) FROM PUBLIC, anon, authenticated; GRANT EXECUTE ON FUNCTION community_has_everyone(text) TO authenticated; GRANT EXECUTE ON FUNCTION community_has_everyone(text) TO service_role;
REVOKE ALL ON FUNCTION community_mentions_name(text,text) FROM PUBLIC, anon, authenticated; GRANT EXECUTE ON FUNCTION community_mentions_name(text,text) TO PUBLIC; GRANT EXECUTE ON FUNCTION community_mentions_name(text,text) TO anon; GRANT EXECUTE ON FUNCTION community_mentions_name(text,text) TO authenticated; GRANT EXECUTE ON FUNCTION community_mentions_name(text,text) TO service_role;
REVOKE ALL ON FUNCTION community_notification_recipients(text,uuid) FROM PUBLIC, anon, authenticated; GRANT EXECUTE ON FUNCTION community_notification_recipients(text,uuid) TO service_role;
REVOKE ALL ON FUNCTION community_program_tier(text) FROM PUBLIC, anon, authenticated; GRANT EXECUTE ON FUNCTION community_program_tier(text) TO PUBLIC; GRANT EXECUTE ON FUNCTION community_program_tier(text) TO anon; GRANT EXECUTE ON FUNCTION community_program_tier(text) TO authenticated; GRANT EXECUTE ON FUNCTION community_program_tier(text) TO service_role;
REVOKE ALL ON FUNCTION create_group_message_notification() FROM PUBLIC, anon, authenticated; GRANT EXECUTE ON FUNCTION create_group_message_notification() TO PUBLIC; GRANT EXECUTE ON FUNCTION create_group_message_notification() TO anon; GRANT EXECUTE ON FUNCTION create_group_message_notification() TO authenticated; GRANT EXECUTE ON FUNCTION create_group_message_notification() TO service_role;
REVOKE ALL ON FUNCTION create_post_notification() FROM PUBLIC, anon, authenticated; GRANT EXECUTE ON FUNCTION create_post_notification() TO PUBLIC; GRANT EXECUTE ON FUNCTION create_post_notification() TO anon; GRANT EXECUTE ON FUNCTION create_post_notification() TO authenticated; GRANT EXECUTE ON FUNCTION create_post_notification() TO service_role;
REVOKE ALL ON FUNCTION current_user_community_programs() FROM PUBLIC, anon, authenticated; GRANT EXECUTE ON FUNCTION current_user_community_programs() TO authenticated; GRANT EXECUTE ON FUNCTION current_user_community_programs() TO service_role;
REVOKE ALL ON FUNCTION get_community_mention_members(text) FROM PUBLIC, anon, authenticated; GRANT EXECUTE ON FUNCTION get_community_mention_members(text) TO authenticated; GRANT EXECUTE ON FUNCTION get_community_mention_members(text) TO service_role;
REVOKE ALL ON FUNCTION get_community_profiles() FROM PUBLIC, anon, authenticated; GRANT EXECUTE ON FUNCTION get_community_profiles() TO authenticated; GRANT EXECUTE ON FUNCTION get_community_profiles() TO service_role;
REVOKE ALL ON FUNCTION get_community_profiles(uuid[]) FROM PUBLIC, anon, authenticated; GRANT EXECUTE ON FUNCTION get_community_profiles(uuid[]) TO PUBLIC; GRANT EXECUTE ON FUNCTION get_community_profiles(uuid[]) TO anon; GRANT EXECUTE ON FUNCTION get_community_profiles(uuid[]) TO authenticated; GRANT EXECUTE ON FUNCTION get_community_profiles(uuid[]) TO service_role;
REVOKE ALL ON FUNCTION guard_recording_source_post() FROM PUBLIC, anon, authenticated; GRANT EXECUTE ON FUNCTION guard_recording_source_post() TO service_role;
REVOKE ALL ON FUNCTION handle_course_completion() FROM PUBLIC, anon, authenticated; GRANT EXECUTE ON FUNCTION handle_course_completion() TO PUBLIC; GRANT EXECUTE ON FUNCTION handle_course_completion() TO anon; GRANT EXECUTE ON FUNCTION handle_course_completion() TO authenticated; GRANT EXECUTE ON FUNCTION handle_course_completion() TO service_role;
REVOKE ALL ON FUNCTION handle_first_admin() FROM PUBLIC, anon, authenticated; GRANT EXECUTE ON FUNCTION handle_first_admin() TO PUBLIC; GRANT EXECUTE ON FUNCTION handle_first_admin() TO anon; GRANT EXECUTE ON FUNCTION handle_first_admin() TO authenticated; GRANT EXECUTE ON FUNCTION handle_first_admin() TO service_role;
REVOKE ALL ON FUNCTION has_role(uuid,member_role) FROM PUBLIC, anon, authenticated; GRANT EXECUTE ON FUNCTION has_role(uuid,member_role) TO PUBLIC; GRANT EXECUTE ON FUNCTION has_role(uuid,member_role) TO anon; GRANT EXECUTE ON FUNCTION has_role(uuid,member_role) TO authenticated; GRANT EXECUTE ON FUNCTION has_role(uuid,member_role) TO service_role;
REVOKE ALL ON FUNCTION is_current_user_admin() FROM PUBLIC, anon, authenticated; GRANT EXECUTE ON FUNCTION is_current_user_admin() TO PUBLIC; GRANT EXECUTE ON FUNCTION is_current_user_admin() TO anon; GRANT EXECUTE ON FUNCTION is_current_user_admin() TO authenticated; GRANT EXECUTE ON FUNCTION is_current_user_admin() TO service_role;
REVOKE ALL ON FUNCTION is_current_user_owner() FROM PUBLIC, anon, authenticated; GRANT EXECUTE ON FUNCTION is_current_user_owner() TO PUBLIC; GRANT EXECUTE ON FUNCTION is_current_user_owner() TO anon; GRANT EXECUTE ON FUNCTION is_current_user_owner() TO authenticated; GRANT EXECUTE ON FUNCTION is_current_user_owner() TO service_role;
REVOKE ALL ON FUNCTION is_current_user_staff() FROM PUBLIC, anon, authenticated; GRANT EXECUTE ON FUNCTION is_current_user_staff() TO authenticated; GRANT EXECUTE ON FUNCTION is_current_user_staff() TO service_role;
REVOKE ALL ON FUNCTION is_group_member(uuid,uuid) FROM PUBLIC, anon, authenticated; GRANT EXECUTE ON FUNCTION is_group_member(uuid,uuid) TO PUBLIC; GRANT EXECUTE ON FUNCTION is_group_member(uuid,uuid) TO anon; GRANT EXECUTE ON FUNCTION is_group_member(uuid,uuid) TO authenticated; GRANT EXECUTE ON FUNCTION is_group_member(uuid,uuid) TO service_role;
REVOKE ALL ON FUNCTION mirror_pea_recording_post() FROM PUBLIC, anon, authenticated; GRANT EXECUTE ON FUNCTION mirror_pea_recording_post() TO service_role;
REVOKE ALL ON FUNCTION notify_community_comment_everyone() FROM PUBLIC, anon, authenticated; GRANT EXECUTE ON FUNCTION notify_community_comment_everyone() TO service_role;
REVOKE ALL ON FUNCTION notify_community_post() FROM PUBLIC, anon, authenticated; GRANT EXECUTE ON FUNCTION notify_community_post() TO PUBLIC; GRANT EXECUTE ON FUNCTION notify_community_post() TO anon; GRANT EXECUTE ON FUNCTION notify_community_post() TO authenticated; GRANT EXECUTE ON FUNCTION notify_community_post() TO service_role;
REVOKE ALL ON FUNCTION notify_course_created() FROM PUBLIC, anon, authenticated; GRANT EXECUTE ON FUNCTION notify_course_created() TO PUBLIC; GRANT EXECUTE ON FUNCTION notify_course_created() TO anon; GRANT EXECUTE ON FUNCTION notify_course_created() TO authenticated; GRANT EXECUTE ON FUNCTION notify_course_created() TO service_role;
REVOKE ALL ON FUNCTION notify_group_message() FROM PUBLIC, anon, authenticated; GRANT EXECUTE ON FUNCTION notify_group_message() TO PUBLIC; GRANT EXECUTE ON FUNCTION notify_group_message() TO anon; GRANT EXECUTE ON FUNCTION notify_group_message() TO authenticated; GRANT EXECUTE ON FUNCTION notify_group_message() TO service_role;
REVOKE ALL ON FUNCTION notify_new_member() FROM PUBLIC, anon, authenticated; GRANT EXECUTE ON FUNCTION notify_new_member() TO PUBLIC; GRANT EXECUTE ON FUNCTION notify_new_member() TO anon; GRANT EXECUTE ON FUNCTION notify_new_member() TO authenticated; GRANT EXECUTE ON FUNCTION notify_new_member() TO service_role;
REVOKE ALL ON FUNCTION prevent_profile_privilege_escalation() FROM PUBLIC, anon, authenticated; GRANT EXECUTE ON FUNCTION prevent_profile_privilege_escalation() TO PUBLIC; GRANT EXECUTE ON FUNCTION prevent_profile_privilege_escalation() TO anon; GRANT EXECUTE ON FUNCTION prevent_profile_privilege_escalation() TO authenticated; GRANT EXECUTE ON FUNCTION prevent_profile_privilege_escalation() TO service_role;
REVOKE ALL ON FUNCTION program_display_name(text) FROM PUBLIC, anon, authenticated; GRANT EXECUTE ON FUNCTION program_display_name(text) TO PUBLIC; GRANT EXECUTE ON FUNCTION program_display_name(text) TO anon; GRANT EXECUTE ON FUNCTION program_display_name(text) TO authenticated; GRANT EXECUTE ON FUNCTION program_display_name(text) TO service_role;
REVOKE ALL ON FUNCTION program_group_names(text) FROM PUBLIC, anon, authenticated; GRANT EXECUTE ON FUNCTION program_group_names(text) TO PUBLIC; GRANT EXECUTE ON FUNCTION program_group_names(text) TO anon; GRANT EXECUTE ON FUNCTION program_group_names(text) TO authenticated; GRANT EXECUTE ON FUNCTION program_group_names(text) TO service_role;
REVOKE ALL ON FUNCTION protect_profile_access_fields() FROM PUBLIC, anon, authenticated; GRANT EXECUTE ON FUNCTION protect_profile_access_fields() TO service_role;
REVOKE ALL ON FUNCTION restore_access_on_extension() FROM PUBLIC, anon, authenticated; GRANT EXECUTE ON FUNCTION restore_access_on_extension() TO service_role;
REVOKE ALL ON FUNCTION sync_partner_extension() FROM PUBLIC, anon, authenticated; GRANT EXECUTE ON FUNCTION sync_partner_extension() TO service_role;
REVOKE ALL ON FUNCTION trigger_community_manager_reply() FROM PUBLIC, anon, authenticated; GRANT EXECUTE ON FUNCTION trigger_community_manager_reply() TO PUBLIC; GRANT EXECUTE ON FUNCTION trigger_community_manager_reply() TO anon; GRANT EXECUTE ON FUNCTION trigger_community_manager_reply() TO authenticated; GRANT EXECUTE ON FUNCTION trigger_community_manager_reply() TO service_role;
REVOKE ALL ON FUNCTION trigger_community_post_email() FROM PUBLIC, anon, authenticated; GRANT EXECUTE ON FUNCTION trigger_community_post_email() TO PUBLIC; GRANT EXECUTE ON FUNCTION trigger_community_post_email() TO anon; GRANT EXECUTE ON FUNCTION trigger_community_post_email() TO authenticated; GRANT EXECUTE ON FUNCTION trigger_community_post_email() TO service_role;
REVOKE ALL ON FUNCTION trigger_push_notification() FROM PUBLIC, anon, authenticated; GRANT EXECUTE ON FUNCTION trigger_push_notification() TO PUBLIC; GRANT EXECUTE ON FUNCTION trigger_push_notification() TO anon; GRANT EXECUTE ON FUNCTION trigger_push_notification() TO authenticated; GRANT EXECUTE ON FUNCTION trigger_push_notification() TO service_role;
REVOKE ALL ON FUNCTION update_group_call_quotas() FROM PUBLIC, anon, authenticated; GRANT EXECUTE ON FUNCTION update_group_call_quotas() TO PUBLIC; GRANT EXECUTE ON FUNCTION update_group_call_quotas() TO anon; GRANT EXECUTE ON FUNCTION update_group_call_quotas() TO authenticated; GRANT EXECUTE ON FUNCTION update_group_call_quotas() TO service_role;
REVOKE ALL ON FUNCTION update_updated_at_column() FROM PUBLIC, anon, authenticated; GRANT EXECUTE ON FUNCTION update_updated_at_column() TO PUBLIC; GRANT EXECUTE ON FUNCTION update_updated_at_column() TO anon; GRANT EXECUTE ON FUNCTION update_updated_at_column() TO authenticated; GRANT EXECUTE ON FUNCTION update_updated_at_column() TO service_role;
REVOKE ALL ON FUNCTION user_has_premium_subscription(uuid) FROM PUBLIC, anon, authenticated; GRANT EXECUTE ON FUNCTION user_has_premium_subscription(uuid) TO PUBLIC; GRANT EXECUTE ON FUNCTION user_has_premium_subscription(uuid) TO anon; GRANT EXECUTE ON FUNCTION user_has_premium_subscription(uuid) TO authenticated; GRANT EXECUTE ON FUNCTION user_has_premium_subscription(uuid) TO service_role;
CREATE TRIGGER update_channels_updated_at BEFORE UPDATE ON public.channels FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER on_community_comment_everyone AFTER INSERT ON public.community_comments FOR EACH ROW EXECUTE FUNCTION notify_community_comment_everyone();
CREATE TRIGGER update_community_comments_updated_at BEFORE UPDATE ON public.community_comments FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER community_events_set_updated_at BEFORE UPDATE ON public.community_events FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER update_community_groups_updated_at BEFORE UPDATE ON public.community_groups FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER update_group_call_quotas_trigger AFTER UPDATE ON public.community_groups FOR EACH ROW EXECUTE FUNCTION update_group_call_quotas();
CREATE TRIGGER community_manager_reply_trigger AFTER INSERT ON public.community_posts FOR EACH ROW EXECUTE FUNCTION trigger_community_manager_reply();
CREATE TRIGGER guard_recording_source_post BEFORE INSERT OR UPDATE ON public.community_posts FOR EACH ROW EXECUTE FUNCTION guard_recording_source_post();
CREATE TRIGGER mirror_pea_recording_post AFTER INSERT OR UPDATE OF category, program, content, image_url, audio_url, video_url, gif_url, title ON public.community_posts FOR EACH ROW EXECUTE FUNCTION mirror_pea_recording_post();
CREATE TRIGGER on_community_post_created AFTER INSERT ON public.community_posts FOR EACH ROW EXECUTE FUNCTION notify_community_post();
CREATE TRIGGER on_community_post_send_email AFTER INSERT ON public.community_posts FOR EACH ROW EXECUTE FUNCTION trigger_community_post_email();
CREATE TRIGGER trigger_post_notification AFTER INSERT ON public.community_posts FOR EACH ROW EXECUTE FUNCTION create_post_notification();
CREATE TRIGGER update_community_posts_updated_at BEFORE UPDATE ON public.community_posts FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER update_course_certificates_updated_at BEFORE UPDATE ON public.course_certificates FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER course_completion_certificate_trigger AFTER UPDATE ON public.course_enrollments FOR EACH ROW EXECUTE FUNCTION handle_course_completion();
CREATE TRIGGER on_course_created AFTER INSERT ON public.courses FOR EACH ROW EXECUTE FUNCTION notify_course_created();
CREATE TRIGGER update_courses_updated_at BEFORE UPDATE ON public.courses FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER update_group_call_quotas_updated_at BEFORE UPDATE ON public.group_call_quotas FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER auto_enroll_group_courses_trigger AFTER INSERT ON public.group_memberships FOR EACH ROW EXECUTE FUNCTION auto_enroll_group_courses();
CREATE TRIGGER group_message_notification_trigger AFTER INSERT ON public.group_messages FOR EACH ROW EXECUTE FUNCTION create_group_message_notification();
CREATE TRIGGER on_group_message_created AFTER INSERT ON public.group_messages FOR EACH ROW EXECUTE FUNCTION notify_group_message();
CREATE TRIGGER update_group_messages_updated_at BEFORE UPDATE ON public.group_messages FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER trigger_push_on_notification_insert AFTER INSERT ON public.notifications FOR EACH ROW EXECUTE FUNCTION trigger_push_notification();
CREATE TRIGGER update_notifications_updated_at BEFORE UPDATE ON public.notifications FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER assign_member_role_on_signup AFTER INSERT ON public.profiles FOR EACH ROW EXECUTE FUNCTION assign_default_member_role();
CREATE TRIGGER auto_grant_channel_access_insert_trigger AFTER INSERT ON public.profiles FOR EACH ROW WHEN ((new.program_name IS NOT NULL)) EXECUTE FUNCTION auto_grant_channel_access();
CREATE TRIGGER auto_grant_channel_access_trigger AFTER UPDATE OF program_name ON public.profiles FOR EACH ROW WHEN (((new.program_name IS NOT NULL) AND (new.program_name IS DISTINCT FROM old.program_name))) EXECUTE FUNCTION auto_grant_channel_access();
CREATE TRIGGER on_new_member_joined AFTER INSERT ON public.profiles FOR EACH ROW EXECUTE FUNCTION notify_new_member();
CREATE TRIGGER on_profile_created_assign_member_role AFTER INSERT ON public.profiles FOR EACH ROW EXECUTE FUNCTION assign_default_member_role();
CREATE TRIGGER prevent_profile_privilege_escalation_trg BEFORE UPDATE ON public.profiles FOR EACH ROW EXECUTE FUNCTION prevent_profile_privilege_escalation();
CREATE TRIGGER profiles_prevent_privilege_escalation BEFORE UPDATE ON public.profiles FOR EACH ROW EXECUTE FUNCTION prevent_profile_privilege_escalation();
CREATE TRIGGER protect_profile_access_fields_trg BEFORE INSERT OR UPDATE ON public.profiles FOR EACH ROW EXECUTE FUNCTION protect_profile_access_fields();
CREATE TRIGGER restore_access_on_extension BEFORE UPDATE OF contract_extension_date ON public.profiles FOR EACH ROW EXECUTE FUNCTION restore_access_on_extension();
CREATE TRIGGER set_first_admin BEFORE INSERT ON public.profiles FOR EACH ROW EXECUTE FUNCTION handle_first_admin();
CREATE TRIGGER trg_sync_partner_extension AFTER UPDATE OF contract_extension_date ON public.profiles FOR EACH ROW EXECUTE FUNCTION sync_partner_extension();
CREATE TRIGGER trigger_auto_assign_community_group AFTER UPDATE OF program_name ON public.profiles FOR EACH ROW WHEN (((new.program_name IS DISTINCT FROM old.program_name) AND (new.program_name IS NOT NULL))) EXECUTE FUNCTION auto_assign_to_community_group();
CREATE TRIGGER trigger_auto_assign_community_group_insert AFTER INSERT ON public.profiles FOR EACH ROW WHEN ((new.program_name IS NOT NULL)) EXECUTE FUNCTION auto_assign_to_community_group();
CREATE TRIGGER trigger_auto_assign_new_user_program_channel AFTER INSERT ON public.profiles FOR EACH ROW EXECUTE FUNCTION auto_assign_new_user_to_program_channel();
CREATE TRIGGER trigger_auto_assign_program_channel AFTER UPDATE OF program_name ON public.profiles FOR EACH ROW EXECUTE FUNCTION auto_assign_user_to_program_channel();
CREATE TRIGGER update_profiles_updated_at BEFORE UPDATE ON public.profiles FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER update_programs_updated_at BEFORE UPDATE ON public.programs FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER update_subscribers_updated_at BEFORE UPDATE ON public.subscribers FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
ALTER TABLE public.channel_members ENABLE ROW LEVEL SECURITY; GRANT ALL ON public.channel_members TO anon; GRANT ALL ON public.channel_members TO authenticated; GRANT ALL ON public.channel_members TO service_role;
ALTER TABLE public.channels ENABLE ROW LEVEL SECURITY; GRANT ALL ON public.channels TO anon; GRANT ALL ON public.channels TO authenticated; GRANT ALL ON public.channels TO service_role;
ALTER TABLE public.community_comment_reactions ENABLE ROW LEVEL SECURITY; GRANT ALL ON public.community_comment_reactions TO anon; GRANT ALL ON public.community_comment_reactions TO authenticated; GRANT ALL ON public.community_comment_reactions TO service_role;
ALTER TABLE public.community_comments ENABLE ROW LEVEL SECURITY; GRANT ALL ON public.community_comments TO anon; GRANT ALL ON public.community_comments TO authenticated; GRANT ALL ON public.community_comments TO service_role;
ALTER TABLE public.community_events ENABLE ROW LEVEL SECURITY; GRANT ALL ON public.community_events TO anon; GRANT ALL ON public.community_events TO authenticated; GRANT ALL ON public.community_events TO service_role;
ALTER TABLE public.community_groups ENABLE ROW LEVEL SECURITY; GRANT ALL ON public.community_groups TO anon; GRANT ALL ON public.community_groups TO authenticated; GRANT ALL ON public.community_groups TO service_role;
ALTER TABLE public.community_manager_settings ENABLE ROW LEVEL SECURITY; GRANT ALL ON public.community_manager_settings TO anon; GRANT ALL ON public.community_manager_settings TO authenticated; GRANT ALL ON public.community_manager_settings TO service_role;
ALTER TABLE public.community_member_activity ENABLE ROW LEVEL SECURITY; GRANT ALL ON public.community_member_activity TO anon; GRANT ALL ON public.community_member_activity TO authenticated; GRANT ALL ON public.community_member_activity TO service_role;
ALTER TABLE public.community_poll_votes ENABLE ROW LEVEL SECURITY; GRANT ALL ON public.community_poll_votes TO anon; GRANT ALL ON public.community_poll_votes TO authenticated; GRANT ALL ON public.community_poll_votes TO service_role;
ALTER TABLE public.community_polls ENABLE ROW LEVEL SECURITY; GRANT ALL ON public.community_polls TO anon; GRANT ALL ON public.community_polls TO authenticated; GRANT ALL ON public.community_polls TO service_role;
ALTER TABLE public.community_post_views ENABLE ROW LEVEL SECURITY; GRANT ALL ON public.community_post_views TO anon; GRANT ALL ON public.community_post_views TO authenticated; GRANT ALL ON public.community_post_views TO service_role;
ALTER TABLE public.community_posts ENABLE ROW LEVEL SECURITY; GRANT ALL ON public.community_posts TO authenticated; GRANT ALL ON public.community_posts TO service_role;
ALTER TABLE public.community_reactions ENABLE ROW LEVEL SECURITY; GRANT ALL ON public.community_reactions TO authenticated; GRANT ALL ON public.community_reactions TO service_role;
ALTER TABLE public.course_certificates ENABLE ROW LEVEL SECURITY; GRANT ALL ON public.course_certificates TO anon; GRANT ALL ON public.course_certificates TO authenticated; GRANT ALL ON public.course_certificates TO service_role;
ALTER TABLE public.course_enrollments ENABLE ROW LEVEL SECURITY; GRANT ALL ON public.course_enrollments TO anon; GRANT ALL ON public.course_enrollments TO authenticated; GRANT ALL ON public.course_enrollments TO service_role;
ALTER TABLE public.courses ENABLE ROW LEVEL SECURITY; GRANT ALL ON public.courses TO anon; GRANT ALL ON public.courses TO authenticated; GRANT ALL ON public.courses TO service_role;
ALTER TABLE public.group_call_quotas ENABLE ROW LEVEL SECURITY; GRANT ALL ON public.group_call_quotas TO anon; GRANT ALL ON public.group_call_quotas TO authenticated; GRANT ALL ON public.group_call_quotas TO service_role;
ALTER TABLE public.group_courses ENABLE ROW LEVEL SECURITY; GRANT ALL ON public.group_courses TO anon; GRANT ALL ON public.group_courses TO authenticated; GRANT ALL ON public.group_courses TO service_role;
ALTER TABLE public.group_memberships ENABLE ROW LEVEL SECURITY; GRANT ALL ON public.group_memberships TO anon; GRANT ALL ON public.group_memberships TO authenticated; GRANT ALL ON public.group_memberships TO service_role;
ALTER TABLE public.group_messages ENABLE ROW LEVEL SECURITY; GRANT ALL ON public.group_messages TO anon; GRANT ALL ON public.group_messages TO authenticated; GRANT ALL ON public.group_messages TO service_role;
ALTER TABLE public.notifications ENABLE ROW LEVEL SECURITY; GRANT ALL ON public.notifications TO anon; GRANT ALL ON public.notifications TO authenticated; GRANT ALL ON public.notifications TO service_role;
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY; GRANT ALL ON public.profiles TO authenticated; GRANT ALL ON public.profiles TO service_role;
ALTER TABLE public.programs ENABLE ROW LEVEL SECURITY; GRANT ALL ON public.programs TO anon; GRANT ALL ON public.programs TO authenticated; GRANT ALL ON public.programs TO service_role;
ALTER TABLE public.subscribers ENABLE ROW LEVEL SECURITY; GRANT ALL ON public.subscribers TO anon; GRANT ALL ON public.subscribers TO authenticated; GRANT ALL ON public.subscribers TO service_role;
ALTER TABLE public.user_roles ENABLE ROW LEVEL SECURITY; GRANT ALL ON public.user_roles TO authenticated; GRANT ALL ON public.user_roles TO service_role;
CREATE POLICY "Users can join public channels" ON public.channel_members AS PERMISSIVE FOR INSERT TO public WITH CHECK (((auth.uid() = user_id) AND (EXISTS ( SELECT 1
   FROM channels
  WHERE ((channels.id = channel_members.channel_id) AND (NOT channels.is_private))))));
CREATE POLICY "Users can leave channels" ON public.channel_members AS PERMISSIVE FOR DELETE TO public USING ((auth.uid() = user_id));
CREATE POLICY "Users can view channel memberships" ON public.channel_members AS PERMISSIVE FOR SELECT TO public USING (((user_id = auth.uid()) OR (EXISTS ( SELECT 1
   FROM channels
  WHERE ((channels.id = channel_members.channel_id) AND (channels.created_by = auth.uid()))))));
CREATE POLICY "Channel creators can delete their channels" ON public.channels AS PERMISSIVE FOR DELETE TO public USING ((auth.uid() = created_by));
CREATE POLICY "Channel creators can update their channels" ON public.channels AS PERMISSIVE FOR UPDATE TO public USING ((auth.uid() = created_by));
CREATE POLICY "Users can create channels" ON public.channels AS PERMISSIVE FOR INSERT TO public WITH CHECK ((auth.uid() = created_by));
CREATE POLICY "Users can view channels" ON public.channels AS PERMISSIVE FOR SELECT TO authenticated USING (((NOT is_private) OR (created_by = auth.uid())));
CREATE POLICY "Members can view reactions on visible comments" ON public.community_comment_reactions AS PERMISSIVE FOR SELECT TO authenticated USING (((user_id = auth.uid()) OR (EXISTS ( SELECT 1
   FROM community_comments c
  WHERE (c.id = community_comment_reactions.comment_id)))));
CREATE POLICY "Users can create comment reactions" ON public.community_comment_reactions AS PERMISSIVE FOR INSERT TO public WITH CHECK ((auth.uid() = user_id));
CREATE POLICY "Users can delete their own comment reactions" ON public.community_comment_reactions AS PERMISSIVE FOR DELETE TO public USING ((auth.uid() = user_id));
CREATE POLICY "Block anonymous access to community_comments" ON public.community_comments AS PERMISSIVE FOR ALL TO anon USING (false);
CREATE POLICY "Members can view comments on visible posts" ON public.community_comments AS PERMISSIVE FOR SELECT TO authenticated USING (((user_id = auth.uid()) OR (EXISTS ( SELECT 1
   FROM community_posts p
  WHERE (p.id = community_comments.post_id)))));
CREATE POLICY "Users can create comments" ON public.community_comments AS PERMISSIVE FOR INSERT TO public WITH CHECK ((auth.uid() = user_id));
CREATE POLICY "Users can delete their own comments" ON public.community_comments AS PERMISSIVE FOR DELETE TO public USING ((auth.uid() = user_id));
CREATE POLICY "Users can update their own comments" ON public.community_comments AS PERMISSIVE FOR UPDATE TO public USING ((auth.uid() = user_id));
CREATE POLICY "Admins and owners can delete community events" ON public.community_events AS PERMISSIVE FOR DELETE TO authenticated USING ((has_role(auth.uid(), 'admin'::member_role) OR has_role(auth.uid(), 'owner'::member_role)));
CREATE POLICY "Admins and owners can insert community events" ON public.community_events AS PERMISSIVE FOR INSERT TO authenticated WITH CHECK ((has_role(auth.uid(), 'admin'::member_role) OR has_role(auth.uid(), 'owner'::member_role)));
CREATE POLICY "Admins and owners can update community events" ON public.community_events AS PERMISSIVE FOR UPDATE TO authenticated USING ((has_role(auth.uid(), 'admin'::member_role) OR has_role(auth.uid(), 'owner'::member_role)));
CREATE POLICY "Members can view their community events" ON public.community_events AS PERMISSIVE FOR SELECT TO authenticated USING ((( SELECT is_current_user_staff() AS is_current_user_staff) OR (ARRAY[program] <@ ( SELECT current_user_community_programs() AS current_user_community_programs))));
CREATE POLICY "Admins and creators can update groups" ON public.community_groups AS PERMISSIVE FOR UPDATE TO authenticated USING (((auth.uid() = created_by) OR is_current_user_admin() OR is_current_user_owner())) WITH CHECK (((auth.uid() = created_by) OR is_current_user_admin() OR is_current_user_owner()));
CREATE POLICY "Authenticated users can create groups" ON public.community_groups AS PERMISSIVE FOR INSERT TO authenticated WITH CHECK ((auth.uid() = created_by));
CREATE POLICY "Group creators can delete their groups" ON public.community_groups AS PERMISSIVE FOR DELETE TO authenticated USING ((auth.uid() = created_by));
CREATE POLICY "Users can view accessible groups" ON public.community_groups AS PERMISSIVE FOR SELECT TO authenticated USING (((is_private IS NOT TRUE) OR (created_by = auth.uid()) OR is_current_user_admin() OR is_current_user_owner() OR (EXISTS ( SELECT 1
   FROM group_memberships gm
  WHERE ((gm.group_id = community_groups.id) AND (gm.user_id = auth.uid()))))));
CREATE POLICY "Admins read community manager settings" ON public.community_manager_settings AS PERMISSIVE FOR SELECT TO authenticated USING (has_role(auth.uid(), 'admin'::member_role));
CREATE POLICY "Admins update community manager settings" ON public.community_manager_settings AS PERMISSIVE FOR UPDATE TO authenticated USING ((has_role(auth.uid(), 'admin'::member_role) OR has_role(auth.uid(), 'owner'::member_role))) WITH CHECK ((has_role(auth.uid(), 'admin'::member_role) OR has_role(auth.uid(), 'owner'::member_role)));
CREATE POLICY "Users can view their own activity" ON public.community_member_activity AS PERMISSIVE FOR SELECT TO authenticated USING ((user_id = auth.uid()));
CREATE POLICY "Members can view votes on visible polls" ON public.community_poll_votes AS PERMISSIVE FOR SELECT TO authenticated USING (((user_id = auth.uid()) OR (EXISTS ( SELECT 1
   FROM community_polls pl
  WHERE (pl.id = community_poll_votes.poll_id)))));
CREATE POLICY "Users can cast their own poll vote" ON public.community_poll_votes AS PERMISSIVE FOR INSERT TO authenticated WITH CHECK ((auth.uid() = user_id));
CREATE POLICY "Users can change their own poll vote" ON public.community_poll_votes AS PERMISSIVE FOR UPDATE TO authenticated USING ((auth.uid() = user_id));
CREATE POLICY "Users can remove their own poll vote" ON public.community_poll_votes AS PERMISSIVE FOR DELETE TO authenticated USING ((auth.uid() = user_id));
CREATE POLICY "Authors and admins can delete polls" ON public.community_polls AS PERMISSIVE FOR DELETE TO authenticated USING (((auth.uid() = user_id) OR has_role(auth.uid(), 'admin'::member_role)));
CREATE POLICY "Authors and admins can update polls" ON public.community_polls AS PERMISSIVE FOR UPDATE TO authenticated USING (((auth.uid() = user_id) OR has_role(auth.uid(), 'admin'::member_role)));
CREATE POLICY "Members can view polls on visible posts" ON public.community_polls AS PERMISSIVE FOR SELECT TO authenticated USING (((user_id = auth.uid()) OR (EXISTS ( SELECT 1
   FROM community_posts p
  WHERE (p.id = community_polls.post_id)))));
CREATE POLICY "Users can create polls on their own posts" ON public.community_polls AS PERMISSIVE FOR INSERT TO authenticated WITH CHECK ((auth.uid() = user_id));
CREATE POLICY "Admins and owner see views" ON public.community_post_views AS PERMISSIVE FOR SELECT TO authenticated USING (((user_id = auth.uid()) OR is_current_user_admin() OR is_current_user_owner()));
CREATE POLICY "Members record own views" ON public.community_post_views AS PERMISSIVE FOR INSERT TO authenticated WITH CHECK ((user_id = auth.uid()));
CREATE POLICY "Admins and moderators can delete any post" ON public.community_posts AS PERMISSIVE FOR DELETE TO authenticated USING (is_current_user_admin());
CREATE POLICY "Admins and owners can update copied recordings" ON public.community_posts AS PERMISSIVE FOR UPDATE TO authenticated USING (((recording_source_post_id IS NOT NULL) AND (is_current_user_admin() OR is_current_user_owner()))) WITH CHECK (((recording_source_post_id IS NOT NULL) AND (is_current_user_admin() OR is_current_user_owner())));
CREATE POLICY "Authenticated users can create posts" ON public.community_posts AS PERMISSIVE FOR INSERT TO authenticated WITH CHECK ((auth.uid() = user_id));
CREATE POLICY "Block anonymous access to community_posts" ON public.community_posts AS PERMISSIVE FOR ALL TO anon USING (false);
CREATE POLICY "Members can view their community posts" ON public.community_posts AS PERMISSIVE FOR SELECT TO authenticated USING (((user_id = auth.uid()) OR ( SELECT is_current_user_staff() AS is_current_user_staff) OR (ARRAY[program] <@ ( SELECT current_user_community_programs() AS current_user_community_programs))));
CREATE POLICY "Users can delete own posts only" ON public.community_posts AS PERMISSIVE FOR DELETE TO authenticated USING ((auth.uid() = user_id));
CREATE POLICY "Users can update own posts only" ON public.community_posts AS PERMISSIVE FOR UPDATE TO authenticated USING ((auth.uid() = user_id)) WITH CHECK ((auth.uid() = user_id));
CREATE POLICY "Authenticated users can create reactions" ON public.community_reactions AS PERMISSIVE FOR INSERT TO authenticated WITH CHECK ((auth.uid() = user_id));
CREATE POLICY "Members can view reactions on visible content" ON public.community_reactions AS PERMISSIVE FOR SELECT TO authenticated USING (((user_id = auth.uid()) OR ((post_id IS NOT NULL) AND (EXISTS ( SELECT 1
   FROM community_posts p
  WHERE (p.id = community_reactions.post_id)))) OR ((comment_id IS NOT NULL) AND (EXISTS ( SELECT 1
   FROM community_comments c
  WHERE (c.id = community_reactions.comment_id))))));
CREATE POLICY "Users can delete own reactions only" ON public.community_reactions AS PERMISSIVE FOR DELETE TO authenticated USING ((auth.uid() = user_id));
CREATE POLICY "Users can update own reactions only" ON public.community_reactions AS PERMISSIVE FOR UPDATE TO authenticated USING ((auth.uid() = user_id)) WITH CHECK ((auth.uid() = user_id));
CREATE POLICY "Users can view their own certificates" ON public.course_certificates AS PERMISSIVE FOR SELECT TO public USING ((auth.uid() = user_id));
CREATE POLICY "Users can enroll in courses" ON public.course_enrollments AS PERMISSIVE FOR INSERT TO public WITH CHECK ((auth.uid() = user_id));
CREATE POLICY "Users can update their own enrollment progress" ON public.course_enrollments AS PERMISSIVE FOR UPDATE TO public USING ((auth.uid() = user_id));
CREATE POLICY "Users can view their own enrollments" ON public.course_enrollments AS PERMISSIVE FOR SELECT TO public USING ((auth.uid() = user_id));
CREATE POLICY "Block anonymous access to courses" ON public.courses AS PERMISSIVE FOR ALL TO anon USING (false);
CREATE POLICY "Users can create courses" ON public.courses AS PERMISSIVE FOR INSERT TO public WITH CHECK ((auth.uid() = created_by));
CREATE POLICY "Users can delete their own courses" ON public.courses AS PERMISSIVE FOR DELETE TO public USING ((auth.uid() = created_by));
CREATE POLICY "Users can update their own courses" ON public.courses AS PERMISSIVE FOR UPDATE TO public USING ((auth.uid() = created_by));
CREATE POLICY "Users can view accessible courses" ON public.courses AS PERMISSIVE FOR SELECT TO authenticated USING (((is_private IS NOT TRUE) OR (created_by = auth.uid()) OR is_current_user_admin() OR is_current_user_owner() OR (EXISTS ( SELECT 1
   FROM course_enrollments e
  WHERE ((e.course_id = courses.id) AND (e.user_id = auth.uid())))) OR (EXISTS ( SELECT 1
   FROM group_memberships gm
  WHERE ((gm.user_id = auth.uid()) AND (courses.community_ids IS NOT NULL) AND ((gm.group_id)::text = ANY ((courses.community_ids)::text[])))))));
CREATE POLICY "Admins can manage call quotas" ON public.group_call_quotas AS PERMISSIVE FOR ALL TO authenticated USING (is_current_user_admin()) WITH CHECK (is_current_user_admin());
CREATE POLICY "Group members can view their quotas" ON public.group_call_quotas AS PERMISSIVE FOR SELECT TO public USING ((EXISTS ( SELECT 1
   FROM group_memberships gm
  WHERE ((gm.group_id = group_call_quotas.group_id) AND (gm.user_id = auth.uid())))));
CREATE POLICY "Group admins can manage group courses" ON public.group_courses AS PERMISSIVE FOR ALL TO public USING ((EXISTS ( SELECT 1
   FROM group_memberships
  WHERE ((group_memberships.group_id = group_courses.group_id) AND (group_memberships.user_id = auth.uid()) AND (group_memberships.role = ANY (ARRAY['admin'::text, 'moderator'::text])))))) WITH CHECK ((EXISTS ( SELECT 1
   FROM group_memberships
  WHERE ((group_memberships.group_id = group_courses.group_id) AND (group_memberships.user_id = auth.uid()) AND (group_memberships.role = ANY (ARRAY['admin'::text, 'moderator'::text]))))));
CREATE POLICY "Users can view group courses for groups they belong to" ON public.group_courses AS PERMISSIVE FOR SELECT TO public USING ((EXISTS ( SELECT 1
   FROM group_memberships
  WHERE ((group_memberships.group_id = group_courses.group_id) AND (group_memberships.user_id = auth.uid())))));
CREATE POLICY "Admins and owners can add memberships for any user" ON public.group_memberships AS PERMISSIVE FOR INSERT TO authenticated WITH CHECK ((has_role(auth.uid(), 'admin'::member_role) OR has_role(auth.uid(), 'owner'::member_role)));
CREATE POLICY "Admins and owners can remove any membership" ON public.group_memberships AS PERMISSIVE FOR DELETE TO authenticated USING ((has_role(auth.uid(), 'admin'::member_role) OR has_role(auth.uid(), 'owner'::member_role)));
CREATE POLICY "Admins and owners can view all memberships" ON public.group_memberships AS PERMISSIVE FOR SELECT TO authenticated USING ((has_role(auth.uid(), 'admin'::member_role) OR has_role(auth.uid(), 'owner'::member_role)));
CREATE POLICY "Users can join groups they have permission for" ON public.group_memberships AS PERMISSIVE FOR INSERT TO public WITH CHECK (((auth.uid() = user_id) AND can_join_group(group_id, auth.uid()) AND ((NOT (EXISTS ( SELECT 1
   FROM community_groups
  WHERE ((community_groups.id = group_memberships.group_id) AND (community_groups.is_premium = true))))) OR user_has_premium_subscription(auth.uid()))));
CREATE POLICY "Users can leave groups" ON public.group_memberships AS PERMISSIVE FOR DELETE TO public USING ((auth.uid() = user_id));
CREATE POLICY "Users can view group memberships" ON public.group_memberships AS PERMISSIVE FOR SELECT TO public USING (is_group_member(group_id, auth.uid()));
CREATE POLICY "Users can delete their own messages" ON public.group_messages AS PERMISSIVE FOR DELETE TO public USING ((auth.uid() = user_id));
CREATE POLICY "Users can send messages to groups they belong to" ON public.group_messages AS PERMISSIVE FOR INSERT TO public WITH CHECK (((auth.uid() = user_id) AND (EXISTS ( SELECT 1
   FROM group_memberships
  WHERE ((group_memberships.group_id = group_messages.group_id) AND (group_memberships.user_id = auth.uid()))))));
CREATE POLICY "Users can update their own messages" ON public.group_messages AS PERMISSIVE FOR UPDATE TO public USING ((auth.uid() = user_id));
CREATE POLICY "Users can view messages in groups they belong to" ON public.group_messages AS PERMISSIVE FOR SELECT TO public USING ((EXISTS ( SELECT 1
   FROM group_memberships
  WHERE ((group_memberships.group_id = group_messages.group_id) AND (group_memberships.user_id = auth.uid())))));
CREATE POLICY "Members create own alerts, staff create any" ON public.notifications AS PERMISSIVE FOR INSERT TO authenticated WITH CHECK (((auth.uid() = user_id) OR is_current_user_staff()));
CREATE POLICY "Users can delete their own notifications" ON public.notifications AS PERMISSIVE FOR DELETE TO public USING ((auth.uid() = user_id));
CREATE POLICY "Users can update their own notifications" ON public.notifications AS PERMISSIVE FOR UPDATE TO public USING ((auth.uid() = user_id));
CREATE POLICY "Users can view their own notifications" ON public.notifications AS PERMISSIVE FOR SELECT TO public USING ((auth.uid() = user_id));
CREATE POLICY "Admins can update all profiles" ON public.profiles AS PERMISSIVE FOR UPDATE TO authenticated USING (is_current_user_admin()) WITH CHECK (is_current_user_admin());
CREATE POLICY "Admins can view all profiles" ON public.profiles AS PERMISSIVE FOR SELECT TO authenticated USING (is_current_user_admin());
CREATE POLICY "Block anonymous access to profiles" ON public.profiles AS PERMISSIVE FOR ALL TO anon USING (false);
CREATE POLICY "Owners can view all profiles" ON public.profiles AS PERMISSIVE FOR SELECT TO authenticated USING (is_current_user_owner());
CREATE POLICY "Users can delete their own profile" ON public.profiles AS PERMISSIVE FOR DELETE TO authenticated USING ((auth.uid() = user_id));
CREATE POLICY "Users can insert their own profile" ON public.profiles AS PERMISSIVE FOR INSERT TO authenticated WITH CHECK (((auth.uid() = user_id) AND (COALESCE(is_admin, false) = false) AND (COALESCE(is_moderator, false) = false) AND (COALESCE(is_accountability_partner, false) = false) AND (COALESCE(array_length(admin_permissions, 1), 0) = 0)));
CREATE POLICY "Users can update own profile" ON public.profiles AS PERMISSIVE FOR UPDATE TO authenticated USING ((auth.uid() = user_id)) WITH CHECK ((auth.uid() = user_id));
CREATE POLICY "Users can view own profile" ON public.profiles AS PERMISSIVE FOR SELECT TO authenticated USING ((auth.uid() = user_id));
CREATE POLICY service_role_delete_only ON public.profiles AS PERMISSIVE FOR DELETE TO service_role USING (true);
CREATE POLICY "Admins and owners can view programs" ON public.programs AS PERMISSIVE FOR SELECT TO authenticated USING (( SELECT is_current_user_staff() AS is_current_user_staff));
CREATE POLICY "Admins can manage programs" ON public.programs AS PERMISSIVE FOR ALL TO authenticated USING (is_current_user_admin()) WITH CHECK (is_current_user_admin());
CREATE POLICY "Admins can view all subscriptions" ON public.subscribers AS PERMISSIVE FOR SELECT TO authenticated USING (is_current_user_admin());
CREATE POLICY "Users can view own subscription" ON public.subscribers AS PERMISSIVE FOR SELECT TO authenticated USING ((auth.uid() = user_id));
CREATE POLICY "Admins and owners can view all roles" ON public.user_roles AS PERMISSIVE FOR SELECT TO authenticated USING ((has_role(auth.uid(), 'admin'::member_role) OR has_role(auth.uid(), 'owner'::member_role)));
CREATE POLICY "Admins can manage non-owner roles" ON public.user_roles AS PERMISSIVE FOR ALL TO authenticated USING ((has_role(auth.uid(), 'admin'::member_role) AND (NOT has_role(user_id, 'owner'::member_role)))) WITH CHECK ((has_role(auth.uid(), 'admin'::member_role) AND (role <> 'owner'::member_role)));
CREATE POLICY "Owners can manage all roles" ON public.user_roles AS PERMISSIVE FOR ALL TO authenticated USING (has_role(auth.uid(), 'owner'::member_role)) WITH CHECK (has_role(auth.uid(), 'owner'::member_role));
CREATE POLICY "Users can view own roles only" ON public.user_roles AS PERMISSIVE FOR SELECT TO authenticated USING ((auth.uid() = user_id));
CREATE POLICY "Anyone can view community images" ON storage.objects AS PERMISSIVE FOR SELECT TO public USING ((bucket_id = 'community-images'::text));
CREATE POLICY "Owners or admins can delete community photos" ON storage.objects AS PERMISSIVE FOR DELETE TO authenticated USING (((bucket_id = 'community-photos'::text) AND (((auth.uid())::text = (storage.foldername(name))[1]) OR is_current_user_admin() OR is_current_user_owner())));
CREATE POLICY "Owners or admins can update community photos" ON storage.objects AS PERMISSIVE FOR UPDATE TO authenticated USING (((bucket_id = 'community-photos'::text) AND (((auth.uid())::text = (storage.foldername(name))[1]) OR is_current_user_admin() OR is_current_user_owner()))) WITH CHECK (((bucket_id = 'community-photos'::text) AND (((auth.uid())::text = (storage.foldername(name))[1]) OR is_current_user_admin() OR is_current_user_owner())));
CREATE POLICY "Owners or admins can upload community photos" ON storage.objects AS PERMISSIVE FOR INSERT TO authenticated WITH CHECK (((bucket_id = 'community-photos'::text) AND (((auth.uid())::text = (storage.foldername(name))[1]) OR is_current_user_admin() OR is_current_user_owner())));
CREATE POLICY "Public read access for community photos" ON storage.objects AS PERMISSIVE FOR SELECT TO public USING ((bucket_id = 'community-photos'::text));
CREATE POLICY "Users can delete their own community images" ON storage.objects AS PERMISSIVE FOR DELETE TO authenticated USING (((bucket_id = 'community-images'::text) AND ((auth.uid())::text = (storage.foldername(name))[1])));
CREATE POLICY "Users can update their own community images" ON storage.objects AS PERMISSIVE FOR UPDATE TO authenticated USING (((bucket_id = 'community-images'::text) AND ((auth.uid())::text = (storage.foldername(name))[1])));
CREATE POLICY "Users can upload community images" ON storage.objects AS PERMISSIVE FOR INSERT TO authenticated WITH CHECK (((bucket_id = 'community-images'::text) AND ((auth.uid())::text = (storage.foldername(name))[1])));
