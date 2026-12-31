-- Boardroom tools: AI Stock Finder and AI Trade Journal.
-- Additive only: new tables, new functions, and policies and triggers on those new tables.
-- Nothing that already exists is altered, dropped, renamed, backfilled or deleted.

-- 1) Who may use each tool. No row means no access.
CREATE TABLE public.tool_access (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES public.profiles(user_id) ON DELETE CASCADE,
  tool text NOT NULL CHECK (tool IN ('stock_finder', 'trade_journal')),
  enabled boolean NOT NULL DEFAULT false,
  expires_at timestamptz,
  granted_by uuid,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (user_id, tool)
);
REVOKE ALL ON public.tool_access FROM anon, authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.tool_access TO authenticated;
GRANT ALL ON public.tool_access TO service_role;
ALTER TABLE public.tool_access ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Members can view their own tool access" ON public.tool_access
  FOR SELECT TO authenticated USING (user_id = (SELECT auth.uid()));
CREATE POLICY "Admins and owners can view tool access" ON public.tool_access
  FOR SELECT TO authenticated
  USING (public.has_role((SELECT auth.uid()), 'admin'::member_role) OR public.has_role((SELECT auth.uid()), 'owner'::member_role));
CREATE POLICY "Admins and owners can add tool access" ON public.tool_access
  FOR INSERT TO authenticated
  WITH CHECK (public.has_role((SELECT auth.uid()), 'admin'::member_role) OR public.has_role((SELECT auth.uid()), 'owner'::member_role));
CREATE POLICY "Admins and owners can change tool access" ON public.tool_access
  FOR UPDATE TO authenticated
  USING (public.has_role((SELECT auth.uid()), 'admin'::member_role) OR public.has_role((SELECT auth.uid()), 'owner'::member_role))
  WITH CHECK (public.has_role((SELECT auth.uid()), 'admin'::member_role) OR public.has_role((SELECT auth.uid()), 'owner'::member_role));
CREATE POLICY "Admins and owners can remove tool access" ON public.tool_access
  FOR DELETE TO authenticated
  USING (public.has_role((SELECT auth.uid()), 'admin'::member_role) OR public.has_role((SELECT auth.uid()), 'owner'::member_role));

-- Records who made each change, whatever the page sends.
CREATE FUNCTION public.stamp_tool_access() RETURNS trigger
LANGUAGE plpgsql SET search_path TO 'public' AS $$
BEGIN
  NEW.granted_by := COALESCE(auth.uid(), NEW.granted_by);
  NEW.updated_at := now();
  RETURN NEW;
END;
$$;
REVOKE ALL ON FUNCTION public.stamp_tool_access() FROM PUBLIC, anon, authenticated;
CREATE TRIGGER stamp_tool_access BEFORE INSERT OR UPDATE ON public.tool_access
  FOR EACH ROW EXECUTE FUNCTION public.stamp_tool_access();

CREATE FUNCTION public.has_tool_access(_user_id uuid, _tool text) RETURNS boolean
LANGUAGE sql STABLE SECURITY DEFINER SET search_path TO 'public' AS $$
  SELECT CASE
    WHEN _user_id IS NULL OR _tool IS NULL OR _tool NOT IN ('stock_finder', 'trade_journal') THEN false
    -- A signed-in member may only ask about themselves. Staff and server code may ask about anyone.
    WHEN auth.uid() IS NOT NULL AND auth.uid() <> _user_id
      AND NOT public.has_role(auth.uid(), 'admin'::member_role)
      AND NOT public.has_role(auth.uid(), 'owner'::member_role) THEN false
    ELSE public.has_role(_user_id, 'admin'::member_role)
      OR public.has_role(_user_id, 'owner'::member_role)
      OR EXISTS (
        SELECT 1 FROM public.tool_access t
        WHERE t.user_id = _user_id AND t.tool = _tool AND t.enabled
          AND (t.expires_at IS NULL OR t.expires_at > now())
      )
  END
$$;
REVOKE ALL ON FUNCTION public.has_tool_access(uuid, text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.has_tool_access(uuid, text) TO authenticated, service_role;

-- 2) Each member's own Finnhub key. Only server code can read it: signed-in people have
-- no grant and there is no policy, on purpose.
CREATE TABLE public.market_data_keys (
  user_id uuid PRIMARY KEY REFERENCES public.profiles(user_id) ON DELETE CASCADE,
  api_key text NOT NULL,
  updated_at timestamptz NOT NULL DEFAULT now()
);
REVOKE ALL ON public.market_data_keys FROM PUBLIC, anon, authenticated;
GRANT ALL ON public.market_data_keys TO service_role;
ALTER TABLE public.market_data_keys ENABLE ROW LEVEL SECURITY;
COMMENT ON TABLE public.market_data_keys IS 'Server only. No policies on purpose, so no browser can read a key back.';

-- 3) Daily AI request counts. Server only.
CREATE TABLE public.boardroom_ai_usage (
  user_id uuid NOT NULL REFERENCES public.profiles(user_id) ON DELETE CASCADE,
  day date NOT NULL,
  requests integer NOT NULL DEFAULT 0,
  PRIMARY KEY (user_id, day)
);
REVOKE ALL ON public.boardroom_ai_usage FROM PUBLIC, anon, authenticated;
GRANT ALL ON public.boardroom_ai_usage TO service_role;
ALTER TABLE public.boardroom_ai_usage ENABLE ROW LEVEL SECURITY;
COMMENT ON TABLE public.boardroom_ai_usage IS 'Server only. No policies on purpose.';

-- Counts one AI request and returns false once the member has used 30 that day (UTC).
CREATE FUNCTION public.use_boardroom_ai_request(_user_id uuid) RETURNS boolean
LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public' AS $$
DECLARE v_requests integer;
BEGIN
  INSERT INTO public.boardroom_ai_usage AS u (user_id, day, requests)
  VALUES (_user_id, (now() AT TIME ZONE 'utc')::date, 1)
  ON CONFLICT (user_id, day) DO UPDATE SET requests = u.requests + 1 WHERE u.requests < 30
  RETURNING requests INTO v_requests;
  RETURN v_requests IS NOT NULL;
END;
$$;
REVOKE ALL ON FUNCTION public.use_boardroom_ai_request(uuid) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.use_boardroom_ai_request(uuid) TO service_role;

-- 4) Saved work. Everyone, admins included, can reach only their own rows.
CREATE TABLE public.stock_finder_state (
  user_id uuid PRIMARY KEY REFERENCES public.profiles(user_id) ON DELETE CASCADE,
  state jsonb NOT NULL DEFAULT '{}'::jsonb CHECK (jsonb_typeof(state) = 'object'),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE public.journal_events (
  user_id uuid NOT NULL REFERENCES public.profiles(user_id) ON DELETE CASCADE,
  id text NOT NULL CHECK (length(id) BETWEEN 1 AND 300),
  date date NOT NULL,
  type text NOT NULL CHECK (type IN ('BUY', 'SELL', 'STO', 'BTC', 'EXP', 'ASG')),
  symbol text NOT NULL CHECK (length(symbol) BETWEEN 1 AND 40),
  quantity numeric NOT NULL CHECK (quantity > 0 AND quantity < 1e12),
  price numeric NOT NULL DEFAULT 0 CHECK (price >= 0 AND price < 1e12),
  fees numeric NOT NULL DEFAULT 0 CHECK (fees >= 0 AND fees < 1e12),
  strike numeric CHECK (strike >= 0 AND strike < 1e12),
  expiration date,
  source text,
  seq integer NOT NULL DEFAULT 0,
  PRIMARY KEY (user_id, id),
  CHECK (type IN ('BUY', 'SELL') OR (strike IS NOT NULL AND expiration IS NOT NULL))
);
CREATE INDEX journal_events_user_seq_idx ON public.journal_events (user_id, seq, id);
CREATE TABLE public.journal_state (
  user_id uuid PRIMARY KEY REFERENCES public.profiles(user_id) ON DELETE CASCADE,
  prices jsonb NOT NULL DEFAULT '{}'::jsonb CHECK (jsonb_typeof(prices) = 'object'),
  notes jsonb NOT NULL DEFAULT '{}'::jsonb CHECK (jsonb_typeof(notes) = 'object'),
  updated_at timestamptz NOT NULL DEFAULT now()
);

REVOKE ALL ON public.stock_finder_state, public.journal_events, public.journal_state FROM anon, authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.stock_finder_state, public.journal_events, public.journal_state TO authenticated;
GRANT ALL ON public.stock_finder_state, public.journal_events, public.journal_state TO service_role;
ALTER TABLE public.stock_finder_state ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.journal_events ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.journal_state ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Members can view their own stock finder" ON public.stock_finder_state
  FOR SELECT TO authenticated USING (user_id = (SELECT auth.uid()));
CREATE POLICY "Members with access can add their own stock finder" ON public.stock_finder_state
  FOR INSERT TO authenticated
  WITH CHECK (user_id = (SELECT auth.uid()) AND (SELECT public.has_tool_access(auth.uid(), 'stock_finder')));
CREATE POLICY "Members with access can change their own stock finder" ON public.stock_finder_state
  FOR UPDATE TO authenticated
  USING (user_id = (SELECT auth.uid()))
  WITH CHECK (user_id = (SELECT auth.uid()) AND (SELECT public.has_tool_access(auth.uid(), 'stock_finder')));
CREATE POLICY "Members can delete their own stock finder" ON public.stock_finder_state
  FOR DELETE TO authenticated USING (user_id = (SELECT auth.uid()));

CREATE POLICY "Members can view their own trades" ON public.journal_events
  FOR SELECT TO authenticated USING (user_id = (SELECT auth.uid()));
CREATE POLICY "Members with access can add their own trades" ON public.journal_events
  FOR INSERT TO authenticated
  WITH CHECK (user_id = (SELECT auth.uid()) AND (SELECT public.has_tool_access(auth.uid(), 'trade_journal')));
CREATE POLICY "Members with access can change their own trades" ON public.journal_events
  FOR UPDATE TO authenticated
  USING (user_id = (SELECT auth.uid()))
  WITH CHECK (user_id = (SELECT auth.uid()) AND (SELECT public.has_tool_access(auth.uid(), 'trade_journal')));
CREATE POLICY "Members can delete their own trades" ON public.journal_events
  FOR DELETE TO authenticated USING (user_id = (SELECT auth.uid()));

CREATE POLICY "Members can view their own journal notes" ON public.journal_state
  FOR SELECT TO authenticated USING (user_id = (SELECT auth.uid()));
CREATE POLICY "Members with access can add their own journal notes" ON public.journal_state
  FOR INSERT TO authenticated
  WITH CHECK (user_id = (SELECT auth.uid()) AND (SELECT public.has_tool_access(auth.uid(), 'trade_journal')));
CREATE POLICY "Members with access can change their own journal notes" ON public.journal_state
  FOR UPDATE TO authenticated
  USING (user_id = (SELECT auth.uid()))
  WITH CHECK (user_id = (SELECT auth.uid()) AND (SELECT public.has_tool_access(auth.uid(), 'trade_journal')));
CREATE POLICY "Members can delete their own journal notes" ON public.journal_state
  FOR DELETE TO authenticated USING (user_id = (SELECT auth.uid()));

-- 5) Restore a backup in one step. If anything fails, the old journal is kept.
-- Runs with the member's own permissions, so the policies above still apply.
CREATE FUNCTION public.replace_trade_journal(_events jsonb, _prices jsonb, _notes jsonb) RETURNS integer
LANGUAGE plpgsql SECURITY INVOKER SET search_path TO 'public' AS $$
DECLARE v_count integer;
BEGIN
  IF auth.uid() IS NULL OR NOT public.has_tool_access(auth.uid(), 'trade_journal') THEN
    RAISE EXCEPTION 'You need AI Trade Journal access to restore a backup' USING ERRCODE = '42501';
  END IF;
  DELETE FROM public.journal_events WHERE user_id = auth.uid();
  INSERT INTO public.journal_events (user_id, id, date, type, symbol, quantity, price, fees, strike, expiration, source, seq)
  SELECT auth.uid(), e.id, e.date, e.type, e.symbol, e.quantity, e.price, e.fees, e.strike, e.expiration, e.source, e.seq
  FROM jsonb_to_recordset(_events) AS e(id text, date date, type text, symbol text, quantity numeric, price numeric, fees numeric, strike numeric, expiration date, source text, seq integer);
  GET DIAGNOSTICS v_count = ROW_COUNT;
  INSERT INTO public.journal_state (user_id, prices, notes) VALUES (auth.uid(), _prices, _notes)
  ON CONFLICT (user_id) DO UPDATE SET prices = EXCLUDED.prices, notes = EXCLUDED.notes, updated_at = now();
  RETURN v_count;
END;
$$;
REVOKE ALL ON FUNCTION public.replace_trade_journal(jsonb, jsonb, jsonb) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.replace_trade_journal(jsonb, jsonb, jsonb) TO authenticated;
