-- Checks who can read and write the Boardroom tools data.
-- Run only on a throwaway local database, never on the live one:
--   it sets up small stand-ins for the sign-in system, then loads the migration.
\set ON_ERROR_STOP on
CREATE ROLE anon; CREATE ROLE authenticated; CREATE ROLE service_role BYPASSRLS;
CREATE SCHEMA auth; GRANT USAGE ON SCHEMA auth, public TO anon, authenticated, service_role;
CREATE FUNCTION auth.uid() RETURNS uuid LANGUAGE sql STABLE AS $$ SELECT NULLIF(current_setting('test.uid', true), '')::uuid $$;
CREATE TYPE public.member_role AS ENUM ('member', 'admin', 'owner');
CREATE TABLE public.profiles (id uuid PRIMARY KEY DEFAULT gen_random_uuid(), user_id uuid NOT NULL UNIQUE);
CREATE TABLE public.user_roles (user_id uuid, role member_role);
CREATE FUNCTION public.has_role(_user_id uuid, _role member_role) RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path TO 'public' AS
  $$ SELECT EXISTS (SELECT 1 FROM public.user_roles WHERE user_id = _user_id AND role = _role) $$;
-- a = admin, b = owner, 1 and 2 = members
INSERT INTO profiles(user_id) VALUES ('aaaaaaaa-0000-0000-0000-000000000000'), ('bbbbbbbb-0000-0000-0000-000000000000'), ('11111111-0000-0000-0000-000000000000'), ('22222222-0000-0000-0000-000000000000');
INSERT INTO user_roles VALUES ('aaaaaaaa-0000-0000-0000-000000000000', 'admin'), ('bbbbbbbb-0000-0000-0000-000000000000', 'owner');
\ir ../.lovable/reviews/boardroom-tools-migration.sql

CREATE FUNCTION public.check_that(ok boolean, what text) RETURNS void LANGUAGE plpgsql AS $$ BEGIN IF ok IS NOT TRUE THEN RAISE EXCEPTION 'FAILED: %', what; END IF; RAISE NOTICE 'ok: %', what; END $$;
CREATE FUNCTION public.check_refused(statement text, what text) RETURNS void LANGUAGE plpgsql AS $$ BEGIN
  BEGIN EXECUTE statement; EXCEPTION WHEN insufficient_privilege OR check_violation OR unique_violation THEN RAISE NOTICE 'ok: %', what; RETURN; END;
  RAISE EXCEPTION 'FAILED: %', what; END $$;
\set m1 '''11111111-0000-0000-0000-000000000000'''
\set m2 '''22222222-0000-0000-0000-000000000000'''
\set ev '''[{"id":"x","date":"2026-01-05","type":"BUY","symbol":"KO","quantity":10,"price":60,"fees":0,"seq":1}]'''

SET ROLE authenticated;
SET test.uid = '11111111-0000-0000-0000-000000000000';
SELECT check_that(NOT has_tool_access(:m1, 'trade_journal'), 'access is off by default');
SELECT check_refused($$INSERT INTO tool_access(user_id, tool, enabled) VALUES ('11111111-0000-0000-0000-000000000000', 'trade_journal', true)$$, 'a member cannot grant themselves access');
SELECT check_refused($$INSERT INTO journal_events(user_id, id, date, type, symbol, quantity) VALUES ('11111111-0000-0000-0000-000000000000', 'a', '2026-01-01', 'BUY', 'KO', 1)$$, 'no trades without access');
SELECT check_refused($$INSERT INTO journal_state(user_id) VALUES ('11111111-0000-0000-0000-000000000000')$$, 'no notes without access');
SELECT check_refused($$INSERT INTO stock_finder_state(user_id) VALUES ('11111111-0000-0000-0000-000000000000')$$, 'no stock finder without access');
SELECT check_refused($$SELECT replace_trade_journal('[]', '{}', '{}')$$, 'no restore without access');
SELECT check_refused($$SELECT * FROM market_data_keys$$, 'a member cannot read data keys');
SELECT check_refused($$SELECT * FROM boardroom_ai_usage$$, 'a member cannot reach AI counts');
SELECT check_refused($$SELECT use_boardroom_ai_request('11111111-0000-0000-0000-000000000000')$$, 'a member cannot call the AI counter');

SET test.uid = 'aaaaaaaa-0000-0000-0000-000000000000';
SELECT check_that(has_tool_access('aaaaaaaa-0000-0000-0000-000000000000', 'stock_finder') AND has_tool_access('bbbbbbbb-0000-0000-0000-000000000000', 'trade_journal'), 'admins and owners always have access');
INSERT INTO tool_access(user_id, tool, enabled, granted_by) VALUES (:m1, 'trade_journal', true, :m2);
SELECT check_that((SELECT granted_by FROM tool_access) = 'aaaaaaaa-0000-0000-0000-000000000000', 'the real admin is recorded');

SET test.uid = '11111111-0000-0000-0000-000000000000';
SELECT check_that(has_tool_access(:m1, 'trade_journal') AND NOT has_tool_access(:m1, 'stock_finder'), 'each tool is separate');
SELECT check_that(NOT has_tool_access('aaaaaaaa-0000-0000-0000-000000000000', 'trade_journal'), 'a member cannot check another person');
UPDATE tool_access SET expires_at = '2099-01-01';
SELECT check_that((SELECT expires_at IS NULL FROM tool_access), 'a member cannot extend their own access');
SELECT check_that(replace_trade_journal(:ev, '{}', '{"x":"hi"}') = 1, 'restore works with access');
SELECT check_refused($$SELECT replace_trade_journal('[{"id":"y","date":"2026-01-05","type":"BUY","symbol":"KO","quantity":1,"price":1,"fees":0,"seq":1},{"id":"y","date":"2026-01-05","type":"BUY","symbol":"KO","quantity":1,"price":1,"fees":0,"seq":1}]', '{}', '{}')$$, 'a broken backup is refused');
SELECT check_that((SELECT string_agg(id, ',') FROM journal_events) = 'x' AND (SELECT notes->>'x' FROM journal_state) = 'hi', 'a failed restore keeps the old journal');
SELECT check_refused($$INSERT INTO journal_events(user_id, id, date, type, symbol, quantity) VALUES ('22222222-0000-0000-0000-000000000000', 'a', '2026-01-01', 'BUY', 'KO', 1)$$, 'no writing to another member');
SELECT check_refused($$UPDATE journal_events SET user_id = '22222222-0000-0000-0000-000000000000'$$, 'no handing trades to another member');

SET test.uid = '22222222-0000-0000-0000-000000000000';
SELECT check_that((SELECT count(*) FROM tool_access) = 0 AND (SELECT count(*) FROM journal_events) = 0, 'other members see nothing');
SELECT check_that(NOT has_tool_access(:m1, 'trade_journal'), 'other members cannot check access');
SET test.uid = 'aaaaaaaa-0000-0000-0000-000000000000';
SELECT check_that((SELECT count(*) FROM journal_events) = 0 AND (SELECT count(*) FROM journal_state) = 0, 'admins cannot read member trades');
SELECT check_that((SELECT count(*) FROM tool_access) = 1 AND has_tool_access(:m1, 'trade_journal'), 'admins can manage access');
SELECT check_refused($$SELECT * FROM market_data_keys$$, 'admins cannot read data keys');
UPDATE tool_access SET expires_at = now() - interval '1 minute';

SET test.uid = '11111111-0000-0000-0000-000000000000';
SELECT check_that(NOT has_tool_access(:m1, 'trade_journal'), 'access ends on the end date');
SELECT check_that((SELECT count(*) FROM journal_events) = 1, 'the journal can still be read after access ends');
SELECT check_refused($$UPDATE journal_events SET price = 1$$, 'no edits after access ends');
SELECT check_refused($$SELECT replace_trade_journal('[]', '{}', '{}')$$, 'no restore after access ends');

SET ROLE anon; SET test.uid = '';
SELECT check_refused($$SELECT has_tool_access('11111111-0000-0000-0000-000000000000', 'trade_journal')$$, 'signed-out visitors cannot check access');
SELECT check_refused($$SELECT * FROM journal_events$$, 'signed-out visitors cannot read trades');
SET ROLE service_role;
SELECT check_that((SELECT bool_and(use_boardroom_ai_request(:m1)) FROM generate_series(1, 30)), '30 AI requests are allowed');
SELECT check_that(NOT use_boardroom_ai_request(:m1) AND use_boardroom_ai_request(:m2), 'the 31st is refused, for that member only');
