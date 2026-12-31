-- NOT APPLIED. Review and approve before running from the main project.
-- Adds the private "Heirs & Shares Boardroom" community. Safe to run more than once:
-- it does nothing when the fixed id or the name already exists.
-- No memberships, and no changes to existing rows, policies or functions.
INSERT INTO public.community_groups (id, name, description, is_private, order_index, created_by)
SELECT
  '566b6657-ff96-47cf-9548-79ebe22156e4',
  'Heirs & Shares Boardroom',
  'Learn how to charge investors a fee from the stocks you own, together with your kids.',
  true,
  (SELECT COALESCE(MAX(order_index), -1) + 1 FROM public.community_groups),
  'be40b593-93de-4edc-baae-99d8b1c6757e'
WHERE NOT EXISTS (
  SELECT 1 FROM public.community_groups
  WHERE id = '566b6657-ff96-47cf-9548-79ebe22156e4' OR name = 'Heirs & Shares Boardroom'
);
