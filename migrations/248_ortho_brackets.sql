-- ═════════════════════════════════════════════════════════════════════════════════════════════
-- Migration 248 — ملفُّ التقويم (ج3): حالةُ الحاصرة لكل سن
-- Date: 9 December 2026 | Idempotent: yes | Rollback-tested first | Needs M245
--
-- WHY: the chart drew one bracket on every tooth of the arch. A real appliance has bands on molars, teeth left out
--   (third molars, a tooth to be extracted) and — every few visits — a bracket that came off and waits for a rebond.
--   Dentlac and Dolphin draw the bracket per tooth; the wire follows the teeth that carry one.
--
-- WHAT:
--   ortho_cases.brackets   JSONB map { "<FDI tooth>": "bracket" | "band" | "off" | "none" }.
--                          Only teeth that differ from the default are stored (default: a bracket on every permanent
--                          tooth except the third molars). An empty object = the default appliance.
--   _ortho_brackets_ok     IMMUTABLE validator used by the CHECK: an object, permanent FDI keys only, known states.
--   Clinical documentation only — no financial reader touches it.
--
-- SECURITY: no new table and no new grant: the column inherits ortho_cases' RLS and subscription gate.
--
-- ROLLBACK: ALTER TABLE public.ortho_cases DROP CONSTRAINT IF EXISTS ortho_cases_brackets_ok;
--           ALTER TABLE public.ortho_cases DROP COLUMN IF EXISTS brackets;
--           DROP FUNCTION IF EXISTS public._ortho_brackets_ok(jsonb);
-- ═════════════════════════════════════════════════════════════════════════════════════════════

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
    IF k !~ '^[1-4][1-8]$' THEN RETURN false; END IF;
    IF jsonb_typeof(v) <> 'string' OR (v #>> '{}') NOT IN ('bracket', 'band', 'off', 'none') THEN RETURN false; END IF;
  END LOOP;
  RETURN true;
END; $$;

-- The CHECK runs it as the writing role: the clinic's own session needs EXECUTE, nobody else does.
REVOKE ALL ON FUNCTION public._ortho_brackets_ok(jsonb) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public._ortho_brackets_ok(jsonb) TO authenticated, service_role;

ALTER TABLE public.ortho_cases ADD COLUMN IF NOT EXISTS brackets JSONB NOT NULL DEFAULT '{}'::jsonb;

DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'ortho_cases_brackets_ok' AND conrelid = 'public.ortho_cases'::regclass) THEN
    ALTER TABLE public.ortho_cases ADD CONSTRAINT ortho_cases_brackets_ok CHECK (public._ortho_brackets_ok(brackets));
  END IF;
END $$;

COMMENT ON COLUMN public.ortho_cases.brackets IS
  'حالةُ الحاصرة لكل سن (M248): { "16": "band", "13": "off", "18": "bracket" } — يُكتب ما خالف الافتراض وحده (حاصرةٌ على كل سنٍّ دائم عدا الرحى الثالثة).';

COMMIT;

-- Verification (Rule #238):
-- SELECT public._ortho_brackets_ok('{"16":"band","13":"off"}'), public._ortho_brackets_ok('{"55":"band"}'), public._ortho_brackets_ok('{"16":"x"}'), public._ortho_brackets_ok('[]');   -- t f f f
-- SELECT column_name, column_default FROM information_schema.columns WHERE table_name = 'ortho_cases' AND column_name = 'brackets';
