CREATE OR REPLACE FUNCTION public.notify_software_update(p_event_id text, p_summary text)
RETURNS integer
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  claimed text;
  total integer;
  sender uuid;
  clean_summary text;
BEGIN
  IF p_event_id IS NULL OR length(p_event_id) > 200 OR btrim(p_event_id) = '' THEN
    RAISE EXCEPTION 'Invalid update event';
  END IF;
  clean_summary := left(btrim(coalesce(nullif(p_summary, ''), 'We made improvements to your TruHeirs workspace.')), 1000);
  SELECT r.user_id INTO sender
  FROM public.user_roles r
  JOIN auth.users u ON u.id = r.user_id
  WHERE r.role = 'owner'
  ORDER BY r.user_id
  LIMIT 1;
  IF sender IS NULL THEN
    RAISE EXCEPTION 'Update sender is not configured';
  END IF;
  INSERT INTO public.software_update_deliveries(event_id)
  VALUES (p_event_id)
  ON CONFLICT DO NOTHING
  RETURNING event_id INTO claimed;
  IF claimed IS NULL THEN
    RETURN 0;
  END IF;
  INSERT INTO public.notifications(user_id, sender_id, notification_type, title, message, link)
  SELECT p.user_id, sender, 'software_update', 'What is new in TruHeirs', clean_summary, '/dashboard'
  FROM public.profiles p
  JOIN auth.users u ON u.id = p.user_id
  WHERE p.truheirs_access = true;
  GET DIAGNOSTICS total = ROW_COUNT;
  RETURN total;
END;
$$;
REVOKE ALL ON FUNCTION public.notify_software_update(text, text) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.notify_software_update(text, text) TO service_role;
CREATE OR REPLACE FUNCTION public.notify_software_update(p_event_id text)
RETURNS integer
LANGUAGE sql
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT public.notify_software_update(p_event_id, 'We made improvements to your TruHeirs workspace. Open the app to see what is new.');
$$;
REVOKE ALL ON FUNCTION public.notify_software_update(text) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.notify_software_update(text) TO service_role;