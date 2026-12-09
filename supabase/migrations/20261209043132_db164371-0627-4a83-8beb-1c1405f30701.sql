CREATE OR REPLACE FUNCTION public.validate_dfo_record()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = public
AS $$
BEGIN
  IF NEW.kind IS NULL
    OR NEW.kind !~ '^[a-z][a-z0-9_]*(?:-[a-z0-9_]+)*$'
    OR char_length(NEW.kind) > 100
    OR jsonb_typeof(NEW.data) <> 'object'
    OR octet_length(NEW.data::text) > 500000 THEN
    RAISE EXCEPTION 'Invalid Family Office record';
  END IF;
  IF TG_OP = 'UPDATE' THEN
    NEW.version = OLD.version + 1;
  END IF;
  NEW.updated_at = now();
  RETURN NEW;
END;
$$;