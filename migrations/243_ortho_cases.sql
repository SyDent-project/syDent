-- ═════════════════════════════════════════════════════════════════════════════════════════════
-- Migration 243 — ملفُّ التقويم (ج1): الحالةُ والتشخيص التقويمي
-- Date: 9 December 2026 | Idempotent: yes | Applied via Supabase MCP (rollback-tested first)
--
-- WHY: the owner's round «ملف التقويم» (9/12/2026, after the Dentlac advert and a review of Dentrix Ascend's
--   Ortho tab · OrthoTrac's treatment card · Ortho2 Edge Cloud's Treatment Hub · Cloud 9 · Dentally's ortho
--   assessment). SyDent knew orthodontics only as an arch session (ledger_sessions.ortho_start / ortho_months)
--   with one wire drawn on the chart for ever: no diagnosis, no case status, no end of treatment.
--
-- WHAT:
--   ortho_cases   one row per orthodontic course of a patient: its status (assessment → active → retention →
--                 finished, or stopped), its dates, the appliance, and the orthodontic diagnosis (skeletal and
--                 dental classes, overjet/overbite, crowding/spacing, crossbite, open bite, midlines, habits).
--                 One OPEN case (assessment · active · retention) per patient at a time; finished/stopped cases
--                 stay as history.
--   Clinical documentation only — no column of it is read by FIFO / payment_splits / realloc / balances, and the
--   orthodontic session and its payments stay exactly as they are (the owner's constraint for this round).
--
-- SECURITY: RLS owner-only (doctor_id = auth.uid(), the clinical-table convention) with an ownership check on the
--   patient + the subscription gate (M141) + no anon grant. Realtime publication so a second device sees the file.
--
-- ROLLBACK: ALTER PUBLICATION supabase_realtime DROP TABLE public.ortho_cases;
--           DROP TABLE IF EXISTS public.ortho_cases;
--   (clients before this release never read or write it; pp-ortho.js treats a missing table as «no file».)
-- ═════════════════════════════════════════════════════════════════════════════════════════════

BEGIN;

CREATE TABLE IF NOT EXISTS public.ortho_cases (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  doctor_id       UUID NOT NULL REFERENCES auth.users(id)      ON DELETE CASCADE,
  patient_id      UUID NOT NULL REFERENCES public.patients(id) ON DELETE CASCADE,
  status          TEXT NOT NULL DEFAULT 'assessment'
                  CHECK (status IN ('assessment', 'active', 'retention', 'finished', 'stopped')),
  started_on      DATE,                                   -- appliance fitted (bonding)
  retention_on    DATE,                                   -- appliance removed, retention began
  ended_on        DATE,                                   -- case finished or stopped
  est_months      SMALLINT CHECK (est_months IS NULL OR est_months BETWEEN 1 AND 120),
  arches          TEXT NOT NULL DEFAULT 'both' CHECK (arches IN ('both', 'upper', 'lower')),
  appliance       TEXT CHECK (appliance IS NULL OR appliance IN
                  ('fixed_metal', 'fixed_ceramic', 'self_ligating', 'lingual', 'removable', 'functional', 'expander', 'aligners', 'other')),
  appliance_note  TEXT CHECK (appliance_note IS NULL OR char_length(appliance_note) <= 120),
  stop_reason     TEXT CHECK (stop_reason IS NULL OR char_length(stop_reason) <= 200),
  -- ── diagnosis ──
  dx_date         DATE,
  chief_complaint TEXT CHECK (chief_complaint IS NULL OR char_length(chief_complaint) <= 300),
  skeletal_class  SMALLINT CHECK (skeletal_class IS NULL OR skeletal_class BETWEEN 1 AND 3),
  vertical        TEXT CHECK (vertical IS NULL OR vertical IN ('low', 'normal', 'high')),
  profile         TEXT CHECK (profile IS NULL OR profile IN ('convex', 'straight', 'concave')),
  angle_class     TEXT CHECK (angle_class IS NULL OR angle_class IN ('I', 'II1', 'II2', 'III')),
  molar_r         TEXT CHECK (molar_r  IS NULL OR molar_r  IN ('I', 'II', 'III', 'E')),   -- E = end-on (half a unit)
  molar_l         TEXT CHECK (molar_l  IS NULL OR molar_l  IN ('I', 'II', 'III', 'E')),
  canine_r        TEXT CHECK (canine_r IS NULL OR canine_r IN ('I', 'II', 'III', 'E')),
  canine_l        TEXT CHECK (canine_l IS NULL OR canine_l IN ('I', 'II', 'III', 'E')),
  overjet_mm      NUMERIC(4,1) CHECK (overjet_mm  IS NULL OR overjet_mm  BETWEEN -15 AND 25),   -- negative = reverse overjet
  overbite_mm     NUMERIC(4,1) CHECK (overbite_mm IS NULL OR overbite_mm BETWEEN -15 AND 15),   -- negative = open bite
  crowd_u_mm      NUMERIC(4,1) CHECK (crowd_u_mm  IS NULL OR crowd_u_mm  BETWEEN 0 AND 30),
  crowd_l_mm      NUMERIC(4,1) CHECK (crowd_l_mm  IS NULL OR crowd_l_mm  BETWEEN 0 AND 30),
  space_u_mm      NUMERIC(4,1) CHECK (space_u_mm  IS NULL OR space_u_mm  BETWEEN 0 AND 30),
  space_l_mm      NUMERIC(4,1) CHECK (space_l_mm  IS NULL OR space_l_mm  BETWEEN 0 AND 30),
  crossbite_ant   BOOLEAN,
  crossbite_post  TEXT CHECK (crossbite_post IS NULL OR crossbite_post IN ('none', 'right', 'left', 'bilateral')),
  openbite        TEXT CHECK (openbite IS NULL OR openbite IN ('none', 'anterior', 'posterior', 'both')),
  midline_u_mm    NUMERIC(3,1) CHECK (midline_u_mm IS NULL OR midline_u_mm BETWEEN -10 AND 10),   -- + = to the patient's right · − = left
  midline_l_mm    NUMERIC(3,1) CHECK (midline_l_mm IS NULL OR midline_l_mm BETWEEN -10 AND 10),
  habits          TEXT[] NOT NULL DEFAULT '{}'
                  CHECK (habits <@ ARRAY['thumb', 'tongue', 'mouth_breathing', 'bruxism', 'nail', 'lip']::text[] AND cardinality(habits) <= 6),
  hygiene         TEXT CHECK (hygiene IS NULL OR hygiene IN ('good', 'fair', 'poor')),
  tmj             TEXT CHECK (tmj IS NULL OR char_length(tmj) <= 200),
  dx_summary      TEXT CHECK (dx_summary IS NULL OR char_length(dx_summary) <= 1000),
  notes           TEXT CHECK (notes IS NULL OR char_length(notes) <= 2000),
  created_by      TEXT CHECK (created_by IS NULL OR char_length(created_by) <= 80),
  created_at      TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at      TIMESTAMPTZ NOT NULL DEFAULT now(),
  CONSTRAINT ortho_cases_dates_chk CHECK (
    (retention_on IS NULL OR started_on IS NULL OR retention_on >= started_on)
    AND (ended_on IS NULL OR started_on IS NULL OR ended_on >= started_on)
    AND (ended_on IS NULL OR retention_on IS NULL OR ended_on >= retention_on)),
  -- a closed case carries its end date; an open one has none (one rule every reader can rely on)
  CONSTRAINT ortho_cases_end_chk CHECK ((status IN ('finished', 'stopped')) = (ended_on IS NOT NULL)),
  CONSTRAINT ortho_cases_stop_chk CHECK (stop_reason IS NULL OR status = 'stopped'),
  -- a running or retained appliance has its start; retention has the day the appliance came off (the chart rule reads it)
  CONSTRAINT ortho_cases_start_chk CHECK (status NOT IN ('active', 'retention') OR started_on IS NOT NULL),
  CONSTRAINT ortho_cases_ret_chk CHECK (status <> 'retention' OR retention_on IS NOT NULL)
);
CREATE INDEX IF NOT EXISTS idx_ortho_cases_patient ON public.ortho_cases (doctor_id, patient_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_ortho_cases_patient_fk ON public.ortho_cases (patient_id);
-- one open case per patient
CREATE UNIQUE INDEX IF NOT EXISTS uq_ortho_cases_open ON public.ortho_cases (patient_id)
  WHERE status IN ('assessment', 'active', 'retention');

DROP TRIGGER IF EXISTS trg_ortho_cases_updated_at ON public.ortho_cases;
CREATE TRIGGER trg_ortho_cases_updated_at BEFORE UPDATE ON public.ortho_cases
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

ALTER TABLE public.ortho_cases ENABLE ROW LEVEL SECURITY;
DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE schemaname = 'public' AND tablename = 'ortho_cases' AND policyname = 'ortho_cases_owner_all') THEN
    CREATE POLICY ortho_cases_owner_all ON public.ortho_cases
      USING (doctor_id = (SELECT auth.uid()))
      WITH CHECK (doctor_id = (SELECT auth.uid())
                  AND EXISTS (SELECT 1 FROM public.patients p WHERE p.id = patient_id AND p.doctor_id = (SELECT auth.uid())));
  END IF;
END $$;
REVOKE ALL ON public.ortho_cases FROM anon;
SELECT public._sub_guard_table('public.ortho_cases');

COMMENT ON TABLE public.ortho_cases IS
  'ملفُّ التقويم (M243): حالةُ العلاج التقويمي وتشخيصُه لكل مريض — توثيقٌ سريري فقط، لا يُحسب منه مال. ملفٌّ مفتوح واحد لكل مريض.';

-- Realtime — a second device sees the file change at once (SyLive, patient card)
DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_publication_tables
                  WHERE pubname = 'supabase_realtime' AND schemaname = 'public' AND tablename = 'ortho_cases') THEN
    ALTER PUBLICATION supabase_realtime ADD TABLE public.ortho_cases;
  END IF;
END $$;

COMMIT;

-- Verification (Rule #238):
-- SELECT policyname, cmd, permissive FROM pg_policies WHERE tablename = 'ortho_cases';   -- owner_all + 4 sub_gate_* (RESTRICTIVE)
-- SELECT has_table_privilege('anon', 'public.ortho_cases', 'select');                    -- false
-- SELECT 1 FROM pg_publication_tables WHERE pubname = 'supabase_realtime' AND tablename = 'ortho_cases';
