-- ══════════════════════════════════════════════════════════════════════════════
-- Migration 315 — ملفُّ التقويم: حاصراتٌ على الأسنان اللبنية (ج6)
-- Date: 2 January 2027 | Idempotent: yes | Rollback-tested first (local Postgres 16) | Needs M248
--
-- WHY: a fixed appliance in a mixed dentition (the «2×4» appliance, or a bracket bonded on a primary canine or
--   molar) could not be recorded: the brackets validator accepted permanent teeth only (11–48), the appliance tab
--   showed the permanent row whatever the chart showed, and the main chart drew a bracket on every primary tooth
--   with no way to remove it. The owner asked (2/1/2027) to close it, with «بلا حاصرة» as the default on a primary tooth.
--
-- WHAT (one function replaced, nothing else):
--   _ortho_brackets_ok   the tooth key now accepts a permanent tooth (11–48) OR a primary tooth (51–85, FDI).
--                        The body is the function of M248 with that one line changed: same states, same ceiling.
--                        It only WIDENS what is accepted, so every stored row stays valid and the CHECK on
--                        `brackets` needs no re-validation. CREATE OR REPLACE keeps the grants of M248.
--   Clinical documentation only — no financial reader touches it.
--
-- SECURITY: no new table, no new column, no new grant.
--
-- ROLLBACK: re-run the CREATE OR REPLACE FUNCTION public._ortho_brackets_ok of migrations/248_ortho_brackets.sql
--           (key pattern '^[1-4][1-8]$') — only after no row carries a primary tooth:
--           SELECT count(*) FROM public.ortho_cases c WHERE EXISTS (SELECT 1 FROM jsonb_object_keys(c.brackets) k WHERE k ~ '^[5-8]');   -- must be 0
-- ══════════════════════════════════════════════════════════════════════════════

BEGIN;

CREATE OR REPLACE FUNCTION public._ortho_brackets_ok(p JSONB)
RETURNS BOOLEAN
LANGUAGE plpgsql IMMUTABLE SET search_path = public
AS $$
DECLARE k TEXT; v JSONB; n INT := 0;
BEGIN
  IF p IS NULL OR jsonb_typeof(p) <> 'object' THEN RETURN false; END IF;
  FOR k, v IN SELECT * FROM jsonb_each(p) LOOP
    n := n + 1;
    IF n > 32 THEN RETURN false; END IF;
    IF k !~ '^([1-4][1-8]|[5-8][1-5])$' THEN RETURN false; END IF;   -- M315: permanent 11–48 or primary 51–85
    IF jsonb_typeof(v) <> 'string' OR (v #>> '{}') NOT IN ('bracket', 'band', 'off', 'none') THEN RETURN false; END IF;
  END LOOP;
  RETURN true;
END; $$;

COMMIT;

-- Verification (Rule #238):
-- SELECT public._ortho_brackets_ok('{}'), public._ortho_brackets_ok('{"16":"none","53":"bracket","55":"band","85":"off"}'),
--        public._ortho_brackets_ok('{"56":"bracket"}'), public._ortho_brackets_ok('{"91":"bracket"}'), public._ortho_brackets_ok('{"19":"bracket"}'),
--        public._ortho_brackets_ok('{"5":"bracket"}'), public._ortho_brackets_ok('{"53":"adams"}'), public._ortho_brackets_ok(NULL);   -- t t f f f f f f
-- SELECT has_function_privilege('anon', 'public._ortho_brackets_ok(jsonb)', 'EXECUTE'), has_function_privilege('authenticated', 'public._ortho_brackets_ok(jsonb)', 'EXECUTE');   -- f t
-- SELECT count(*) FROM public.ortho_cases WHERE NOT public._ortho_brackets_ok(brackets);   -- 0
