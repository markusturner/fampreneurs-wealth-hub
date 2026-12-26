CREATE OR REPLACE FUNCTION public.markus_plan_tier(p_user uuid)
RETURNS text
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_program text;
  v_tier text;
BEGIN
  IF p_user IS NULL THEN RETURN NULL; END IF;
  -- A signed-in member may only read their own plan; server code may read any.
  IF auth.uid() IS NOT NULL AND auth.uid() <> p_user THEN RETURN NULL; END IF;
  IF public.has_role(p_user, 'admin'::member_role) OR public.has_role(p_user, 'owner'::member_role) THEN RETURN NULL; END IF;
  SELECT program_name INTO v_program FROM public.profiles WHERE user_id = p_user LIMIT 1;
  -- Only Markus-only accounts are limited; members of other programs keep their access.
  IF v_program IS NULL OR EXISTS (
    SELECT 1 FROM unnest(string_to_array(v_program, ',')) AS n
    WHERE btrim(n) <> '' AND lower(btrim(n)) <> 'markus ai'
  ) OR NOT EXISTS (
    SELECT 1 FROM unnest(string_to_array(v_program, ',')) AS n WHERE lower(btrim(n)) = 'markus ai'
  ) THEN RETURN NULL; END IF;
  SELECT lower(subscription_tier) INTO v_tier FROM public.subscribers WHERE user_id = p_user ORDER BY updated_at DESC LIMIT 1;
  IF v_tier = 'markus ai plus' THEN RETURN 'plus'; END IF;
  IF v_tier = 'markus ai pro' THEN RETURN 'pro'; END IF;
  RETURN 'legacy';
END;
$$;

REVOKE ALL ON FUNCTION public.markus_plan_tier(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.markus_plan_tier(uuid) TO authenticated, service_role;

CREATE POLICY "Markus Plus cannot connect accounts" ON public.connected_accounts
  AS RESTRICTIVE FOR INSERT TO authenticated
  WITH CHECK (public.markus_plan_tier(auth.uid()) IS DISTINCT FROM 'plus');

CREATE POLICY "Markus Plus cannot upload statements" ON public.bank_statement_uploads
  AS RESTRICTIVE FOR INSERT TO authenticated
  WITH CHECK (public.markus_plan_tier(auth.uid()) IS DISTINCT FROM 'plus');

CREATE POLICY "Markus plan family member limit" ON public.family_members
  AS RESTRICTIVE FOR INSERT TO authenticated
  WITH CHECK (
    public.markus_plan_tier(auth.uid()) IS DISTINCT FROM 'plus'
    AND (
      public.markus_plan_tier(auth.uid()) IS DISTINCT FROM 'pro'
      OR public.get_family_member_count_secure() < 5
    )
  );

CREATE POLICY "Markus Plus cannot add office members" ON public.family_office_members
  AS RESTRICTIVE FOR INSERT TO authenticated
  WITH CHECK (public.markus_plan_tier(auth.uid()) IS DISTINCT FROM 'plus');

CREATE POLICY "Markus Plus cannot add advisors" ON public.financial_advisors
  AS RESTRICTIVE FOR INSERT TO authenticated
  WITH CHECK (public.markus_plan_tier(auth.uid()) IS DISTINCT FROM 'plus');