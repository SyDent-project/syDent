-- ══════════════════════════════════════════════════════════════════════════════════════════
-- Migration 242 — سجلُّ إخفاقات مربع التحقق (Cloudflare Turnstile) — رمزُ الفشل يُحفَظ بالقاعدة
-- Date: 8 December 2026 | Idempotent: yes | rollback-tested first | applied before the matching client deploy
--
-- WHY (owner's report, 8 Dec 2026 — screenshots of «فشل التحقق» on the sign-in page, then «1 ابدا»):
--   The «أنا إنسان» box failed on the owner's phone for about a quarter of an hour (around a VPN session) and
--   then recovered by itself. Nothing reached the server while it failed — the failure happens inside
--   Cloudflare's box, before any request to SyDent — so the cause could only be guessed from screenshots.
--   From now on the page reports the box's failure code, so the next report can be traced.
--
-- WHAT:
--   turnstile_failures — one row per reported failure: which box (login · register · forgot · delete), the
--     code (Cloudflare's client error code, or: slow · no_load · unsupported · error), whether the page ran as
--     the installed app, the page language, the country Cloudflare saw, and the user-agent (≤ 300 chars).
--     NO address and NO account are stored. RLS on with no permissive policy: the API roles cannot read or
--     write the table; the only writer is the function below. Guarded by _sub_guard_table (the V10 contract:
--     every RLS table is guarded or exempt).
--   log_turnstile_failure(widget, code, standalone, lang) — SECURITY DEFINER, callable by anon (the sign-in
--     page has no session). It never raises: bad input, the per-address window (10 reports / 10 min — the M137
--     counter table, bucket «tsf:») and the global cap (60 rows a minute, so a forged address header cannot
--     grow the table) all end in a silent return. Rows older than 90 days are dropped opportunistically.
--     The address is read from cf-connecting-ip (set by the gateway) before x-forwarded-for.
--
-- ROLLBACK:
--   DROP FUNCTION IF EXISTS public.log_turnstile_failure(text, text, boolean, text);
--   DROP TABLE IF EXISTS public.turnstile_failures;
--   DELETE FROM public.login_resolve_hits WHERE bucket LIKE 'tsf:%';
-- ══════════════════════════════════════════════════════════════════════════════════════════

BEGIN;

CREATE TABLE IF NOT EXISTS public.turnstile_failures (
  id         bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  created_at timestamptz NOT NULL DEFAULT now(),
  widget     text NOT NULL CHECK (widget IN ('login', 'register', 'forgot', 'delete')),
  code       text NOT NULL CHECK (code ~ '^[a-z0-9_]{1,20}$'),
  standalone boolean,
  lang       text CHECK (lang IN ('ar', 'en')),
  country    text CHECK (country ~ '^[A-Z]{2}$'),
  ua         text CHECK (char_length(ua) <= 300)
);
CREATE INDEX IF NOT EXISTS turnstile_failures_created_at_idx ON public.turnstile_failures (created_at);

ALTER TABLE public.turnstile_failures ENABLE ROW LEVEL SECURITY;   -- no permissive policy on purpose
REVOKE ALL ON public.turnstile_failures FROM PUBLIC, anon, authenticated;
SELECT public._sub_guard_table('public.turnstile_failures');

CREATE OR REPLACE FUNCTION public.log_turnstile_failure(
  p_widget text, p_code text, p_standalone boolean DEFAULT NULL, p_lang text DEFAULT NULL)
RETURNS void
LANGUAGE plpgsql
VOLATILE SECURITY DEFINER
SET search_path TO 'public'
AS $$
DECLARE
  v_hdr    json;
  v_ip     text;
  v_cc     text;
  v_ua     text;
  v_recent integer;
BEGIN
  IF p_widget IS NULL OR p_widget NOT IN ('login', 'register', 'forgot', 'delete') THEN RETURN; END IF;
  IF p_code IS NULL OR p_code !~ '^[a-z0-9_]{1,20}$' THEN RETURN; END IF;

  BEGIN
    v_hdr := current_setting('request.headers', true)::json;
  EXCEPTION WHEN OTHERS THEN
    v_hdr := NULL;
  END;
  v_ip := coalesce(nullif(btrim(v_hdr->>'cf-connecting-ip'), ''),
                   nullif(btrim(split_part(v_hdr->>'x-forwarded-for', ',', 1)), ''), 'noip');

  -- per-address window (the M137 counter table); over the limit ⇒ the report is dropped, never an error
  BEGIN
    PERFORM public._login_resolve_bump('tsf:' || left(v_ip, 60), 10, interval '10 minutes');
  EXCEPTION WHEN SQLSTATE 'P0001' THEN
    RETURN;
  END;

  -- global cap: a forged address header must not be able to grow the table
  SELECT count(*) INTO v_recent FROM public.turnstile_failures WHERE created_at > now() - interval '1 minute';
  IF v_recent >= 60 THEN RETURN; END IF;

  v_cc := upper(left(coalesce(v_hdr->>'cf-ipcountry', ''), 2));
  IF v_cc !~ '^[A-Z]{2}$' THEN v_cc := NULL; END IF;
  v_ua := nullif(left(coalesce(v_hdr->>'user-agent', ''), 300), '');

  INSERT INTO public.turnstile_failures (widget, code, standalone, lang, country, ua)
  VALUES (p_widget, p_code, p_standalone, CASE WHEN p_lang IN ('ar', 'en') THEN p_lang END, v_cc, v_ua);

  IF random() < 0.02 THEN
    DELETE FROM public.turnstile_failures WHERE created_at < now() - interval '90 days';
  END IF;
END $$;

REVOKE ALL ON FUNCTION public.log_turnstile_failure(text, text, boolean, text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.log_turnstile_failure(text, text, boolean, text) TO anon, authenticated;

COMMIT;

NOTIFY pgrst, 'reload schema';

-- التحقق (يدوياً):
-- SELECT has_function_privilege('anon','public.log_turnstile_failure(text,text,boolean,text)','EXECUTE');   -- true
-- SELECT has_table_privilege('anon','public.turnstile_failures','SELECT');                                  -- false
-- SELECT widget, code, standalone, lang, country, count(*) FROM public.turnstile_failures
--  WHERE created_at > now() - interval '7 days' GROUP BY 1,2,3,4,5 ORDER BY 6 DESC;
