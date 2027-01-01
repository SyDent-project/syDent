-- ══════════════════════════════════════════════════════════════════
-- Migration 310 — ملفُّ التقويم: جهازٌ مختلف لكل فك (ج4)
-- Date: 1 January 2027 | Idempotent: yes | Rollback-tested first (local Postgres 16) | Needs M245 · M308
--
-- WHY: the orthodontic file carried ONE appliance for both arches. Real cases often differ per arch: an expander on
--   the upper arch with braces on the lower, ceramic brackets above and metal below, braces on one arch and a removable
--   appliance on the other. The owner asked (31/12/2026) for «جهاز مختلف لكل فك» as round ج4 of the appliance review.
--
-- WHAT (two additive columns, nothing rewritten, no function replaced):
--   ortho_cases.appliance_l   TEXT NULL. The LOWER arch's appliance when it differs from `appliance`
--                             (which then describes the upper arch). NULL = one appliance for the file, as before.
--                             The CHECK accepts the vocabulary of `appliance` only — deliberately no cross-column rule:
--                             a client still running the previous version edits arches/appliance without knowing this
--                             column, and a cross-column CHECK would refuse its save. The reader decides when the file
--                             is «split» (both arches + an appliance + a known, different lower appliance); anything
--                             else is read as one appliance.
--   ortho_cases.components_l  JSONB NOT NULL DEFAULT '{}'. The parts of the lower arch's appliance when the file is
--                             split and that appliance is one without a wire (removable · functional · expander ·
--                             aligners). Same shape and the SAME validator as `components` (_ortho_components_ok, M308).
--                             `components` then holds the upper arch's parts.
--   Clinical documentation only — no financial reader touches it.
--
-- SECURITY: no new table, no new function, no new grant: both columns inherit ortho_cases' RLS and subscription gate.
--
-- ROLLBACK: ALTER TABLE public.ortho_cases DROP CONSTRAINT IF EXISTS ortho_cases_components_l_ok;
--           ALTER TABLE public.ortho_cases DROP CONSTRAINT IF EXISTS ortho_cases_appliance_l_check;
--           ALTER TABLE public.ortho_cases DROP COLUMN IF EXISTS components_l;
--           ALTER TABLE public.ortho_cases DROP COLUMN IF EXISTS appliance_l;
-- ══════════════════════════════════════════════════════════════════

BEGIN;

ALTER TABLE public.ortho_cases ADD COLUMN IF NOT EXISTS appliance_l TEXT;
ALTER TABLE public.ortho_cases ADD COLUMN IF NOT EXISTS components_l JSONB NOT NULL DEFAULT '{}'::jsonb;

DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'ortho_cases_appliance_l_check' AND conrelid = 'public.ortho_cases'::regclass) THEN
    ALTER TABLE public.ortho_cases ADD CONSTRAINT ortho_cases_appliance_l_check CHECK (appliance_l IS NULL OR appliance_l IN
      ('fixed_metal', 'fixed_ceramic', 'self_ligating', 'lingual', 'removable', 'functional', 'expander', 'aligners', 'other'));
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'ortho_cases_components_l_ok' AND conrelid = 'public.ortho_cases'::regclass) THEN
    ALTER TABLE public.ortho_cases ADD CONSTRAINT ortho_cases_components_l_ok CHECK (public._ortho_components_ok(components_l));
  END IF;
END $$;

COMMENT ON COLUMN public.ortho_cases.appliance_l IS
  'جهازُ الفك السفلي حين يختلف عن appliance (M310) — NULL = جهازٌ واحد للملف. القارئ يعدّ الملفَّ «بجهازين» للفكّين معاً وبجهازٍ سفليٍّ معروفٍ مختلف فقط.';
COMMENT ON COLUMN public.ortho_cases.components_l IS
  'مكوّناتُ جهاز الفك السفلي حين يكون للملف جهازان (M310) — شكلُ components نفسه ومدقّقُه (_ortho_components_ok). {} = التلقائي.';

COMMIT;

-- Verification (Rule #238):
-- SELECT column_name, data_type, is_nullable, column_default FROM information_schema.columns
--   WHERE table_schema = 'public' AND table_name = 'ortho_cases' AND column_name IN ('appliance_l', 'components_l') ORDER BY 1;
--   -- appliance_l text YES NULL · components_l jsonb NO '{}'::jsonb
-- SELECT conname FROM pg_constraint WHERE conrelid = 'public.ortho_cases'::regclass AND conname IN ('ortho_cases_appliance_l_check', 'ortho_cases_components_l_ok') ORDER BY 1;   -- two rows
-- SELECT count(*) FILTER (WHERE appliance_l IS NOT NULL) AS split, count(*) FILTER (WHERE components_l <> '{}'::jsonb) AS parts_l, count(*) AS cases FROM public.ortho_cases;   -- 0 · 0 · n
