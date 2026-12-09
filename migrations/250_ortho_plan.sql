-- ═════════════════════════════════════════════════════════════════════════════════════════════
-- Migration 250 — ملفُّ التقويم (ج5): الخطةُ التقويمية والخطةُ الجراحية
-- Date: 9 December 2026 | Idempotent: yes | Rollback-tested first | Needs M245
--
-- WHY: the file held the diagnosis and the visits but not what was decided: extraction or not, which teeth, the
--   anchorage, the stages, the retention protocol — and, for surgical cases, the operation planned with the surgeon.
--   Dentlac's file has «الخطة» and «الخطة الجراحية التقويمية» tabs; Dolphin and OrthoTrac keep a treatment plan card.
--
-- WHAT (columns on ortho_cases — one plan per treatment course):
--   plan_type        nonextraction | extraction | camouflage | growth | surgical
--   plan_extract     SMALLINT[] of FDI teeth to extract (permanent 11–48 or primary 51–85), at most 12
--   plan_anchorage   min | mod | max
--   plan_goals · plan_mechanics · plan_retention · plan_notes   free text
--   surg_needed      the case needs orthognathic surgery
--   surg_procedures  TEXT[] ⊆ lefort1 · bsso · genioplasty · sarpe · segmental · other
--   surg_stage       pre | ready | done | post        surg_date · surg_surgeon · surg_moves · surg_notes
--   Clinical documentation only — no financial reader touches it, and nothing is written to a session.
--
-- SECURITY: no new table, policy or grant: the columns inherit ortho_cases' RLS and subscription gate.
--
-- ROLLBACK: ALTER TABLE public.ortho_cases DROP CONSTRAINT IF EXISTS ortho_cases_plan_chk, DROP CONSTRAINT IF EXISTS ortho_cases_surg_chk;
--           ALTER TABLE public.ortho_cases DROP COLUMN IF EXISTS plan_type, DROP COLUMN IF EXISTS plan_extract, DROP COLUMN IF EXISTS plan_anchorage,
--             DROP COLUMN IF EXISTS plan_goals, DROP COLUMN IF EXISTS plan_mechanics, DROP COLUMN IF EXISTS plan_retention, DROP COLUMN IF EXISTS plan_notes,
--             DROP COLUMN IF EXISTS surg_needed, DROP COLUMN IF EXISTS surg_procedures, DROP COLUMN IF EXISTS surg_stage, DROP COLUMN IF EXISTS surg_date,
--             DROP COLUMN IF EXISTS surg_surgeon, DROP COLUMN IF EXISTS surg_moves, DROP COLUMN IF EXISTS surg_notes;
--           DROP FUNCTION IF EXISTS public._ortho_teeth_ok(smallint[]);
-- ═════════════════════════════════════════════════════════════════════════════════════════════

BEGIN;

CREATE OR REPLACE FUNCTION public._ortho_teeth_ok(p SMALLINT[])
RETURNS BOOLEAN
LANGUAGE sql IMMUTABLE SET search_path = public
AS $$
  SELECT p IS NOT NULL AND cardinality(p) <= 12
     AND NOT EXISTS (SELECT 1 FROM unnest(p) AS t(n) WHERE n IS NULL OR n::text !~ '^([1-4][1-8]|[5-8][1-5])$');
$$;
REVOKE ALL ON FUNCTION public._ortho_teeth_ok(smallint[]) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public._ortho_teeth_ok(smallint[]) TO authenticated, service_role;

ALTER TABLE public.ortho_cases
  ADD COLUMN IF NOT EXISTS plan_type       TEXT,
  ADD COLUMN IF NOT EXISTS plan_extract    SMALLINT[] NOT NULL DEFAULT '{}',
  ADD COLUMN IF NOT EXISTS plan_anchorage  TEXT,
  ADD COLUMN IF NOT EXISTS plan_goals      TEXT,
  ADD COLUMN IF NOT EXISTS plan_mechanics  TEXT,
  ADD COLUMN IF NOT EXISTS plan_retention  TEXT,
  ADD COLUMN IF NOT EXISTS plan_notes      TEXT,
  ADD COLUMN IF NOT EXISTS surg_needed     BOOLEAN NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS surg_procedures TEXT[] NOT NULL DEFAULT '{}',
  ADD COLUMN IF NOT EXISTS surg_stage      TEXT,
  ADD COLUMN IF NOT EXISTS surg_date       DATE,
  ADD COLUMN IF NOT EXISTS surg_surgeon    TEXT,
  ADD COLUMN IF NOT EXISTS surg_moves      TEXT,
  ADD COLUMN IF NOT EXISTS surg_notes      TEXT;

DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'ortho_cases_plan_chk' AND conrelid = 'public.ortho_cases'::regclass) THEN
    ALTER TABLE public.ortho_cases ADD CONSTRAINT ortho_cases_plan_chk CHECK (
      (plan_type IS NULL OR plan_type IN ('nonextraction', 'extraction', 'camouflage', 'growth', 'surgical'))
      AND (plan_anchorage IS NULL OR plan_anchorage IN ('min', 'mod', 'max'))
      AND public._ortho_teeth_ok(plan_extract)
      AND (plan_goals IS NULL OR char_length(plan_goals) <= 1000)
      AND (plan_mechanics IS NULL OR char_length(plan_mechanics) <= 1500)
      AND (plan_retention IS NULL OR char_length(plan_retention) <= 300)
      AND (plan_notes IS NULL OR char_length(plan_notes) <= 1000)
    );
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'ortho_cases_surg_chk' AND conrelid = 'public.ortho_cases'::regclass) THEN
    ALTER TABLE public.ortho_cases ADD CONSTRAINT ortho_cases_surg_chk CHECK (
      (surg_stage IS NULL OR surg_stage IN ('pre', 'ready', 'done', 'post'))
      AND cardinality(surg_procedures) <= 6
      AND surg_procedures <@ ARRAY['lefort1', 'bsso', 'genioplasty', 'sarpe', 'segmental', 'other']::text[]
      AND (surg_moves IS NULL OR char_length(surg_moves) <= 600)
      AND (surg_surgeon IS NULL OR char_length(surg_surgeon) <= 120)
      AND (surg_notes IS NULL OR char_length(surg_notes) <= 1000)
      -- an operation that was done has its date
      AND (surg_stage IS NULL OR surg_stage NOT IN ('done', 'post') OR surg_date IS NOT NULL)
      -- no surgery ⇒ no surgical details left behind
      AND (surg_needed OR (surg_stage IS NULL AND surg_date IS NULL AND surg_surgeon IS NULL AND surg_moves IS NULL AND surg_notes IS NULL AND cardinality(surg_procedures) = 0))
    );
  END IF;
END $$;

COMMENT ON COLUMN public.ortho_cases.plan_extract IS 'الأسنانُ المقرَّر قلعُها بترقيم FDI (M250) — خطةٌ مكتوبة، لا تُنشئ علاجاً ولا جلسة.';
COMMENT ON COLUMN public.ortho_cases.surg_needed IS 'الحالةُ تحتاج جراحةً تقويمية (M250) — بلا ذلك حقولُ surg_* فارغة.';

COMMIT;

-- Verification (Rule #238):
-- SELECT public._ortho_teeth_ok('{14,24,34,44}'), public._ortho_teeth_ok('{19}'), public._ortho_teeth_ok('{}');   -- t f t
-- SELECT count(*) FROM information_schema.columns WHERE table_name = 'ortho_cases' AND (column_name LIKE 'plan_%' OR column_name LIKE 'surg_%');   -- 14
