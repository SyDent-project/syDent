-- ═════════════════════════════════════════════════════════════════════════════════════════════
-- Migration 245 — ملفُّ التقويم (ج2): سجلُّ زيارات التقويم
-- Date: 9 December 2026 | Idempotent: yes | Applied via Supabase MCP (rollback-tested first) | Needs M244
--
-- WHY: every orthodontic system reviewed keeps a visit record of its own beside the ledger (Dentrix Ascend «visit
--   tracking»: arch wires · elastics · appliances · hygiene · notes; OrthoTrac's treatment card: upper/lower arch wire,
--   elastics, cooperation; WaveOrtho: what is planned for the next visit). SyDent could only write a follow-up
--   session with a free-text step.
--
-- WHY NOT a follow-up session (ledger_sessions.parent_id): deleting the orthodontic session — a billing correction —
--   cascades to its follow-ups and would erase the clinical visits with it; a file can be opened before any completed
--   session exists; and a patient often has two orthodontic sessions (upper and lower arch) for one visit.
--
-- WHAT:
--   ortho_visits   one row per orthodontic visit of a file: its date and provider, the wire in each arch after the
--                  visit, the elastics prescribed (validated JSON), what was done (a closed vocabulary), hygiene and
--                  cooperation, and what is planned next (interval in weeks + text).
--   Clinical documentation only — no financial reader touches it, and it never writes a session.
--
-- SECURITY: RLS owner-only (doctor_id = auth.uid()) with an ownership check on the file AND its patient + the
--   subscription gate (M141) + no anon grant. Realtime publication.
--
-- ROLLBACK: ALTER PUBLICATION supabase_realtime DROP TABLE public.ortho_visits;
--           DROP TABLE IF EXISTS public.ortho_visits;
--           DROP FUNCTION IF EXISTS public._ortho_elastics_ok(jsonb);
--           DROP FUNCTION IF EXISTS public._ortho_done_ok(text[]);
-- ═════════════════════════════════════════════════════════════════════════════════════════════

BEGIN;

-- ── 1) validators (IMMUTABLE, used by CHECK constraints) ──────────────────────────────────────
-- elastics: an array of at most 6 objects { kind, side, size?, hours?, from?, to? }
CREATE OR REPLACE FUNCTION public._ortho_elastics_ok(p JSONB)
RETURNS BOOLEAN
LANGUAGE plpgsql IMMUTABLE SET search_path = public
AS $$
DECLARE e JSONB; k TEXT;
BEGIN
  IF p IS NULL THEN RETURN true; END IF;
  IF jsonb_typeof(p) <> 'array' OR jsonb_array_length(p) > 6 THEN RETURN false; END IF;
  FOR e IN SELECT * FROM jsonb_array_elements(p) LOOP
    IF jsonb_typeof(e) <> 'object' THEN RETURN false; END IF;
    FOR k IN SELECT * FROM jsonb_object_keys(e) LOOP
      IF k NOT IN ('kind', 'side', 'size', 'hours', 'from', 'to') THEN RETURN false; END IF;
    END LOOP;
    IF (e ->> 'kind') IS NULL OR (e ->> 'kind') NOT IN ('class2', 'class3', 'cross', 'box', 'triangle', 'vertical', 'midline', 'other') THEN RETURN false; END IF;
    IF (e ->> 'side') IS NULL OR (e ->> 'side') NOT IN ('right', 'left', 'both', 'anterior') THEN RETURN false; END IF;
    IF e ? 'size' AND (jsonb_typeof(e -> 'size') <> 'string' OR char_length(e ->> 'size') > 30) THEN RETURN false; END IF;
    IF e ? 'hours' AND (jsonb_typeof(e -> 'hours') <> 'number' OR (e ->> 'hours') !~ '^[0-9]{1,2}$' OR (e ->> 'hours')::int NOT BETWEEN 1 AND 24) THEN RETURN false; END IF;
    IF e ? 'from' AND (jsonb_typeof(e -> 'from') <> 'number' OR (e ->> 'from') !~ '^[1-4][1-8]$') THEN RETURN false; END IF;
    IF e ? 'to'   AND (jsonb_typeof(e -> 'to')   <> 'number' OR (e ->> 'to')   !~ '^[1-4][1-8]$') THEN RETURN false; END IF;
  END LOOP;
  RETURN true;
END; $$;

CREATE OR REPLACE FUNCTION public._ortho_done_ok(p TEXT[])
RETURNS BOOLEAN
LANGUAGE sql IMMUTABLE SET search_path = public
AS $$
  SELECT p IS NULL OR (cardinality(p) <= 14 AND p <@ ARRAY['wire_change', 'activation', 'ligature', 'power_chain', 'bend', 'rebond', 'band', 'ipr',
    'elastics', 'debond', 'retainer', 'retainer_check', 'records', 'emergency']::text[]);
$$;

-- The CHECKs run them as the writing role: the clinic's own session needs EXECUTE, nobody else does.
REVOKE ALL ON FUNCTION public._ortho_elastics_ok(jsonb) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public._ortho_elastics_ok(jsonb) TO authenticated, service_role;
REVOKE ALL ON FUNCTION public._ortho_done_ok(text[]) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public._ortho_done_ok(text[]) TO authenticated, service_role;

-- ── 2) ortho_visits ───────────────────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS public.ortho_visits (
  id           UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  doctor_id    UUID NOT NULL REFERENCES auth.users(id)         ON DELETE CASCADE,
  patient_id   UUID NOT NULL REFERENCES public.patients(id)    ON DELETE CASCADE,
  case_id      UUID NOT NULL REFERENCES public.ortho_cases(id) ON DELETE CASCADE,
  visit_date   DATE NOT NULL,
  provider_id  UUID REFERENCES public.clinic_doctors(id) ON DELETE SET NULL,
  wire_u       TEXT CHECK (wire_u IS NULL OR char_length(wire_u) BETWEEN 1 AND 40),   -- the wire in the upper arch after this visit
  wire_l       TEXT CHECK (wire_l IS NULL OR char_length(wire_l) BETWEEN 1 AND 40),
  elastics     JSONB NOT NULL DEFAULT '[]'::jsonb,
  done         TEXT[] NOT NULL DEFAULT '{}',
  hygiene      TEXT CHECK (hygiene     IS NULL OR hygiene     IN ('good', 'fair', 'poor')),
  cooperation  TEXT CHECK (cooperation IS NULL OR cooperation IN ('good', 'fair', 'poor')),
  next_weeks   SMALLINT CHECK (next_weeks IS NULL OR next_weeks BETWEEN 1 AND 52),
  next_plan    TEXT CHECK (next_plan IS NULL OR char_length(next_plan) <= 300),
  notes        TEXT CHECK (notes IS NULL OR char_length(notes) <= 2000),
  created_by   TEXT CHECK (created_by IS NULL OR char_length(created_by) <= 80),
  created_at   TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at   TIMESTAMPTZ NOT NULL DEFAULT now(),
  CONSTRAINT ortho_visits_elastics_ok CHECK (public._ortho_elastics_ok(elastics)),
  CONSTRAINT ortho_visits_done_ok CHECK (public._ortho_done_ok(done)),
  -- a visit is recorded the day it happened (one day of slack for the time zone), never ahead
  CONSTRAINT ortho_visits_date_chk CHECK (visit_date <= (now() AT TIME ZONE 'Asia/Damascus')::date + 1)
);
CREATE INDEX IF NOT EXISTS idx_ortho_visits_case ON public.ortho_visits (case_id, visit_date DESC, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_ortho_visits_patient ON public.ortho_visits (doctor_id, patient_id, visit_date DESC);
CREATE INDEX IF NOT EXISTS idx_ortho_visits_patient_fk ON public.ortho_visits (patient_id);
CREATE INDEX IF NOT EXISTS idx_ortho_visits_provider_fk ON public.ortho_visits (provider_id);

DROP TRIGGER IF EXISTS trg_ortho_visits_updated_at ON public.ortho_visits;
CREATE TRIGGER trg_ortho_visits_updated_at BEFORE UPDATE ON public.ortho_visits
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

ALTER TABLE public.ortho_visits ENABLE ROW LEVEL SECURITY;
DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE schemaname = 'public' AND tablename = 'ortho_visits' AND policyname = 'ortho_visits_owner_all') THEN
    CREATE POLICY ortho_visits_owner_all ON public.ortho_visits
      USING (doctor_id = (SELECT auth.uid()))
      WITH CHECK (doctor_id = (SELECT auth.uid())
                  AND EXISTS (SELECT 1 FROM public.ortho_cases c WHERE c.id = case_id AND c.doctor_id = (SELECT auth.uid()) AND c.patient_id = ortho_visits.patient_id)
                  AND (provider_id IS NULL OR EXISTS (SELECT 1 FROM public.clinic_doctors d WHERE d.id = provider_id AND d.owner_id = (SELECT auth.uid()))));
  END IF;
END $$;
REVOKE ALL ON public.ortho_visits FROM anon;
SELECT public._sub_guard_table('public.ortho_visits');

COMMENT ON TABLE public.ortho_visits IS
  'زياراتُ التقويم (M245): سلكُ كل فكٍّ بعد الزيارة · المطاط · ما تمّ · التعاون · الزيارة القادمة — توثيقٌ سريري فقط، لا يُحسب منه مال ولا يكتب جلسة.';

-- Realtime
DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_publication_tables
                  WHERE pubname = 'supabase_realtime' AND schemaname = 'public' AND tablename = 'ortho_visits') THEN
    ALTER PUBLICATION supabase_realtime ADD TABLE public.ortho_visits;
  END IF;
END $$;

COMMIT;

-- Verification (Rule #238):
-- SELECT public._ortho_elastics_ok('[{"kind":"class2","side":"right","hours":22}]'), public._ortho_elastics_ok('[{"kind":"x","side":"right"}]'), public._ortho_elastics_ok('{}');   -- t f f
-- SELECT policyname, cmd, permissive FROM pg_policies WHERE tablename = 'ortho_visits';
-- SELECT has_table_privilege('anon', 'public.ortho_visits', 'select');   -- false
