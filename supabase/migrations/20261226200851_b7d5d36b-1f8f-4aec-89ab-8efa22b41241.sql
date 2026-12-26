CREATE OR REPLACE FUNCTION public.current_user_community_programs()
 RETURNS text[] LANGUAGE sql STABLE SECURITY DEFINER SET search_path TO 'public'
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
$function$;

CREATE OR REPLACE FUNCTION public.program_display_name(p_code text)
 RETURNS text LANGUAGE sql IMMUTABLE SET search_path TO 'public'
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
$function$;