-- ═════════════════════════════════════════════════════════════════════════════════════════════
-- Migration 249 — تحليلُ السيفالومتريك (ج1): نقاطُ صورة السيفالومتريك الجانبية
-- Date: 9 December 2026 | Idempotent: yes | Applied via Supabase MCP (rollback-tested first) | Needs M192 · M245
--
-- WHY: the owner's round «تحليل السيفالومتريك» (9/12/2026, after the Dentlac advert). Reviewed first: WebCeph ·
--   CephX · Dolphin Imaging · OnyxCeph · AudaxCeph — all of them trace the lateral ceph as named landmarks on the
--   image, compute the analyses from them, and let the doctor move any point and approve the tracing. SyDent could
--   only draw free annotations on an X-ray (patient_documents.annotations), which carry no landmark names.
--
-- WHAT:
--   ceph_analyses   one tracing per cephalometric image: the landmarks (named points in the image's own pixels),
--                   the image size they were placed on, the analyses chosen (Steiner · Downs · McNamara), an
--                   optional link to the patient's orthodontic file and its stage, and a draft/approved state.
--   Approval belongs to the points it approved: moving any point of an approved tracing turns it back into a draft
--   (enforced here, not only in the page).
--   Clinical documentation only — no financial reader touches it, and it never writes a session.
--   The calibration stays where it already lives (patient_documents.calib_mm_per_px, M192) — one image, one scale.
--
-- SECURITY: RLS owner-only (doctor_id = auth.uid(), the clinical-table convention) with an ownership check on the
--   patient; the trigger also checks the image (same owner, same patient, an X-ray) and the orthodontic file
--   (same owner, same patient) + the subscription gate (M141) + no anon grant. Realtime publication.
--
-- ROLLBACK: ALTER PUBLICATION supabase_realtime DROP TABLE public.ceph_analyses;
--           DROP TABLE IF EXISTS public.ceph_analyses;
--           DROP FUNCTION IF EXISTS public._ceph_guard();
--           DROP FUNCTION IF EXISTS public._ceph_points_ok(jsonb);
--   (clients before this release never read or write it; ceph.js treats a missing table as «not available yet».)
-- ═════════════════════════════════════════════════════════════════════════════════════════════

BEGIN;

-- ── 1) the landmark shape (IMMUTABLE, used by a CHECK constraint) ─────────────────────────────
-- An object { "<code>": { "x": <number>, "y": <number> }, … } — known codes only (ceph-core.js LANDMARKS mirrors
-- this list), exactly the two numeric keys, each within ±100000 image pixels.
CREATE OR REPLACE FUNCTION public._ceph_points_ok(p JSONB)
RETURNS BOOLEAN
LANGUAGE plpgsql IMMUTABLE SET search_path = public
AS $$
DECLARE k TEXT; v JSONB;
BEGIN
  IF p IS NULL OR jsonb_typeof(p) <> 'object' THEN RETURN false; END IF;
  FOR k, v IN SELECT * FROM jsonb_each(p) LOOP
    IF k NOT IN ('S', 'N', 'Po', 'Or', 'Ba', 'Ptm', 'Co', 'ANS', 'A', 'U1A', 'U1', 'U1F', 'L1', 'L1A', 'L1F',
                 'B', 'Pog', 'Gn', 'Me', 'Go', 'Mo') THEN RETURN false; END IF;
    IF jsonb_typeof(v) <> 'object' THEN RETURN false; END IF;
    IF (SELECT count(*) FROM jsonb_object_keys(v)) <> 2 THEN RETURN false; END IF;
    IF jsonb_typeof(v -> 'x') IS DISTINCT FROM 'number' OR jsonb_typeof(v -> 'y') IS DISTINCT FROM 'number' THEN RETURN false; END IF;
    IF abs((v ->> 'x')::numeric) > 100000 OR abs((v ->> 'y')::numeric) > 100000 THEN RETURN false; END IF;
  END LOOP;
  RETURN true;
END $$;
REVOKE ALL ON FUNCTION public._ceph_points_ok(JSONB) FROM anon;

-- ── 2) the table ───────────────────────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS public.ceph_analyses (
  id           UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  doctor_id    UUID NOT NULL REFERENCES auth.users(id)               ON DELETE CASCADE,
  patient_id   UUID NOT NULL REFERENCES public.patients(id)          ON DELETE CASCADE,
  document_id  UUID NOT NULL REFERENCES public.patient_documents(id) ON DELETE CASCADE,
  case_id      UUID          REFERENCES public.ortho_cases(id)       ON DELETE SET NULL,   -- the orthodontic file, when there is one
  stage        TEXT CHECK (stage IS NULL OR stage IN ('pre', 'mid', 'post')),               -- before · during · after treatment
  points       JSONB NOT NULL DEFAULT '{}'::jsonb,
  img_w        INTEGER CHECK (img_w IS NULL OR img_w BETWEEN 1 AND 30000),                  -- the image the points were placed on
  img_h        INTEGER CHECK (img_h IS NULL OR img_h BETWEEN 1 AND 30000),
  analyses     TEXT[] NOT NULL DEFAULT ARRAY['steiner', 'downs', 'mcnamara']::text[]
               CHECK (analyses <@ ARRAY['steiner', 'downs', 'mcnamara']::text[] AND cardinality(analyses) BETWEEN 1 AND 3),
  status       TEXT NOT NULL DEFAULT 'draft' CHECK (status IN ('draft', 'approved')),
  approved_at  TIMESTAMPTZ,
  approved_by  TEXT CHECK (approved_by IS NULL OR char_length(approved_by) <= 80),
  note         TEXT CHECK (note IS NULL OR char_length(note) <= 1000),
  created_by   TEXT CHECK (created_by IS NULL OR char_length(created_by) <= 80),
  created_at   TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at   TIMESTAMPTZ NOT NULL DEFAULT now(),
  CONSTRAINT ceph_analyses_points_chk   CHECK (public._ceph_points_ok(points)),
  CONSTRAINT ceph_analyses_approved_chk CHECK ((status = 'approved') = (approved_at IS NOT NULL)),
  CONSTRAINT ceph_analyses_by_chk       CHECK (approved_by IS NULL OR status = 'approved')
);
-- one tracing per image
CREATE UNIQUE INDEX IF NOT EXISTS uq_ceph_analyses_document ON public.ceph_analyses (document_id);
CREATE INDEX IF NOT EXISTS idx_ceph_analyses_patient    ON public.ceph_analyses (doctor_id, patient_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_ceph_analyses_patient_fk ON public.ceph_analyses (patient_id);
CREATE INDEX IF NOT EXISTS idx_ceph_analyses_case       ON public.ceph_analyses (case_id) WHERE case_id IS NOT NULL;

-- ── 3) the guard: image · file · immutables · approval follows the points ─────────────────────
CREATE OR REPLACE FUNCTION public._ceph_guard()
RETURNS TRIGGER
LANGUAGE plpgsql SET search_path = public
AS $$
BEGIN
  IF TG_OP = 'UPDATE' THEN
    IF NEW.doctor_id IS DISTINCT FROM OLD.doctor_id OR NEW.patient_id IS DISTINCT FROM OLD.patient_id
       OR NEW.document_id IS DISTINCT FROM OLD.document_id THEN
      RAISE EXCEPTION 'ceph_analyses: doctor, patient and image are fixed' USING ERRCODE = '23514';
    END IF;
  ELSE
    -- a new tracing only on a cephalometric X-ray of the same patient and owner
    IF NOT EXISTS (SELECT 1 FROM public.patient_documents d
                    WHERE d.id = NEW.document_id AND d.owner_id = NEW.doctor_id AND d.patient_id = NEW.patient_id
                      AND d.category = 'xray' AND d.xray_type = 'cephalometric') THEN
      RAISE EXCEPTION 'ceph_analyses: the image is not a cephalometric X-ray of this patient' USING ERRCODE = '23514';
    END IF;
  END IF;
  IF NEW.case_id IS NOT NULL AND (TG_OP = 'INSERT' OR NEW.case_id IS DISTINCT FROM OLD.case_id)
     AND NOT EXISTS (SELECT 1 FROM public.ortho_cases c
                      WHERE c.id = NEW.case_id AND c.doctor_id = NEW.doctor_id AND c.patient_id = NEW.patient_id) THEN
    RAISE EXCEPTION 'ceph_analyses: the orthodontic file belongs to another patient' USING ERRCODE = '23514';
  END IF;
  -- approval: stamped here; moving a point of an approved tracing returns it to a draft
  IF TG_OP = 'UPDATE' AND OLD.status = 'approved' AND NEW.status = 'approved'
     AND (NEW.points IS DISTINCT FROM OLD.points OR NEW.analyses IS DISTINCT FROM OLD.analyses
          OR NEW.img_w IS DISTINCT FROM OLD.img_w OR NEW.img_h IS DISTINCT FROM OLD.img_h) THEN
    NEW.status := 'draft';
  END IF;
  IF NEW.status = 'approved' THEN
    IF TG_OP = 'INSERT' OR OLD.status <> 'approved' THEN NEW.approved_at := now(); ELSE NEW.approved_at := OLD.approved_at; END IF;
  ELSE
    NEW.approved_at := NULL; NEW.approved_by := NULL;
  END IF;
  RETURN NEW;
END $$;
REVOKE ALL ON FUNCTION public._ceph_guard() FROM anon;

DROP TRIGGER IF EXISTS trg_ceph_analyses_guard ON public.ceph_analyses;
CREATE TRIGGER trg_ceph_analyses_guard BEFORE INSERT OR UPDATE ON public.ceph_analyses
  FOR EACH ROW EXECUTE FUNCTION public._ceph_guard();
DROP TRIGGER IF EXISTS trg_ceph_analyses_updated_at ON public.ceph_analyses;
CREATE TRIGGER trg_ceph_analyses_updated_at BEFORE UPDATE ON public.ceph_analyses
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

-- ── 4) RLS · grants · subscription gate ───────────────────────────────────────────────────────
ALTER TABLE public.ceph_analyses ENABLE ROW LEVEL SECURITY;
DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE schemaname = 'public' AND tablename = 'ceph_analyses' AND policyname = 'ceph_analyses_owner_all') THEN
    CREATE POLICY ceph_analyses_owner_all ON public.ceph_analyses
      USING (doctor_id = (SELECT auth.uid()))
      WITH CHECK (doctor_id = (SELECT auth.uid())
                  AND EXISTS (SELECT 1 FROM public.patients p WHERE p.id = patient_id AND p.doctor_id = (SELECT auth.uid())));
  END IF;
END $$;
REVOKE ALL ON public.ceph_analyses FROM anon;
SELECT public._sub_guard_table('public.ceph_analyses');

COMMENT ON TABLE public.ceph_analyses IS
  'تحليلُ السيفالومتريك (M249): نقاطُ صورة السيفالومتريك الجانبية وحالةُ اعتمادها — توثيقٌ سريري فقط، لا يُحسب منه مال. تحليلٌ واحد لكل صورة.';

-- Realtime — a second device sees the tracing change (SyLive, patient card)
DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_publication_tables
                  WHERE pubname = 'supabase_realtime' AND schemaname = 'public' AND tablename = 'ceph_analyses') THEN
    ALTER PUBLICATION supabase_realtime ADD TABLE public.ceph_analyses;
  END IF;
END $$;

COMMIT;

-- Verification (Rule #238):
-- SELECT policyname, cmd, permissive FROM pg_policies WHERE tablename = 'ceph_analyses';   -- owner_all + 4 sub_gate_* (RESTRICTIVE)
-- SELECT has_table_privilege('anon', 'public.ceph_analyses', 'select');                    -- false
-- SELECT 1 FROM pg_publication_tables WHERE pubname = 'supabase_realtime' AND tablename = 'ceph_analyses';
