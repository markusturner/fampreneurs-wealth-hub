ALTER TABLE public.notifications
  DROP CONSTRAINT IF EXISTS notifications_notification_type_check;

ALTER TABLE public.notifications
  ADD CONSTRAINT notifications_notification_type_check
  CHECK (notification_type IN (
    'message',
    'meeting_scheduled',
    'community_post',
    'new_member',
    'trust_created',
    'course_created',
    'group_message',
    'family_message',
    'weekly_checkin',
    'feedback',
    'general',
    'post',
    'software_update'
  ));

CREATE OR REPLACE FUNCTION public.sync_custom_community_post_program()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF NEW.name IS DISTINCT FROM OLD.name
    AND public.community_builtin_program(OLD.name) IS NULL
    AND public.community_builtin_program(NEW.name) IS NULL THEN
    UPDATE public.community_posts
    SET program = NEW.name
    WHERE program = OLD.name;
  END IF;
  RETURN NEW;
END;
$$;

REVOKE ALL ON FUNCTION public.sync_custom_community_post_program() FROM PUBLIC, anon, authenticated;

DROP TRIGGER IF EXISTS sync_custom_community_post_program ON public.community_groups;
CREATE TRIGGER sync_custom_community_post_program
  AFTER UPDATE OF name ON public.community_groups
  FOR EACH ROW
  EXECUTE FUNCTION public.sync_custom_community_post_program();