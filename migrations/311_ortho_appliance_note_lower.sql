-- ══════════════════════════════════════════════════════════════════
-- Migration 311 — ملفُّ التقويم: تفاصيلُ جهاز الفك السفلي (تكملةُ ج4)
-- Date: 2 January 2027 | Idempotent: yes | Rollback-tested first (local Postgres 16) | Needs M245 · M310
--
-- WHY: since M310 the file may carry a different appliance for each arch, but `appliance_note` («تفاصيل الجهاز»,
--   e.g. "MBT 0.022") stayed ONE text for the file, so the lower appliance had nowhere to keep its own details.
--   Listed as a known limit of ج4; the owner asked (2/1/2027) to close it.
--
-- WHAT (one additive column, nothing rewritten, no function replaced):
--   ortho_cases.appliance_note_l  TEXT NULL, at most 120 characters — the same limit as `appliance_note` (M245).
--                                 The details of the LOWER arch's appliance when the file is split (M310);
--                                 `appliance_note` then describes the upper arch's appliance. NULL otherwise.
--                                 No cross-column rule, as in M310: a client still running the previous version
--                                 saves the file without knowing this column and must not be refused. The reader
--                                 uses it only when the file is split; the writer stores NULL whenever it is not.
--   Clinical documentation only — no financial reader touches it.
--
-- SECURITY: no new table, no new function, no new grant: the column inherits ortho_cases' RLS and subscription gate.
--
-- ROLLBACK: ALTER TABLE public.ortho_cases DROP CONSTRAINT IF EXISTS ortho_cases_appliance_note_l_check;
--           ALTER TABLE public.ortho_cases DROP COLUMN IF EXISTS appliance_note_l;
-- ══════════════════════════════════════════════════════════════════

BEGIN;

ALTER TABLE public.ortho_cases ADD COLUMN IF NOT EXISTS appliance_note_l TEXT;

DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'ortho_cases_appliance_note_l_check' AND conrelid = 'public.ortho_cases'::regclass) THEN
    ALTER TABLE public.ortho_cases ADD CONSTRAINT ortho_cases_appliance_note_l_check CHECK (appliance_note_l IS NULL OR char_length(appliance_note_l) <= 120);
  END IF;
END $$;

COMMENT ON COLUMN public.ortho_cases.appliance_note_l IS
  'تفاصيلُ جهاز الفك السفلي حين يكون للملف جهازان (M311) — appliance_note عندها للفك العلوي. NULL لملفٍّ بجهازٍ واحد. 120 حرفاً كحدّ appliance_note.';

COMMIT;

-- Verification (Rule #238):
-- SELECT column_name, data_type, is_nullable, column_default FROM information_schema.columns
--   WHERE table_schema = 'public' AND table_name = 'ortho_cases' AND column_name = 'appliance_note_l';   -- appliance_note_l text YES NULL
-- SELECT conname FROM pg_constraint WHERE conrelid = 'public.ortho_cases'::regclass AND conname = 'ortho_cases_appliance_note_l_check';   -- one row
-- SELECT count(*) FILTER (WHERE appliance_note_l IS NOT NULL) AS notes_l, count(*) AS cases FROM public.ortho_cases;   -- 0 · n
