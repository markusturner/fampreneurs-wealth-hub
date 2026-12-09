BEGIN;
DO $$
DECLARE
  test_user uuid;
  test_kind text;
  current_kinds text[] := ARRAY[
    'owner', 'property', 'insurance', 'debt', 'rule', 'journal', 'statement', 'account_preferences',
    'office-actions', 'office-layout', 'office-family-details', 'office-budget', 'office-gift',
    'office-giving-goal', 'office-report-view', 'office-weekly-check', 'office-document-settings',
    'office-tax-checklist', 'office-family-tree', 'office-document', 'office-event', 'office-filing'
  ];
BEGIN
  SELECT user_id INTO test_user FROM public.profiles ORDER BY created_at DESC LIMIT 1;
  IF test_user IS NULL THEN RAISE EXCEPTION 'A test member is required'; END IF;
  FOREACH test_kind IN ARRAY current_kinds LOOP
    INSERT INTO public.dfo_records(user_id, kind, data) VALUES (test_user, test_kind, '{}');
  END LOOP;
  BEGIN
    INSERT INTO public.dfo_records(user_id, kind, data) VALUES (test_user, 'bad kind!', '{}');
    RAISE EXCEPTION 'Invalid kind was accepted';
  EXCEPTION WHEN sqlstate 'P0001' THEN
    IF SQLERRM = 'Invalid kind was accepted' THEN RAISE; END IF;
  END;
END $$;
ROLLBACK;
