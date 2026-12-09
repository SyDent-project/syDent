-- ═════════════════════════════════════════════════════════════════════════════════════════════
-- Migration 249 — ملفُّ التقويم (ج4): صورُ التقويم بالمراحل
-- Date: 9 December 2026 | Idempotent: yes | Rollback-tested first | Needs M245
--
-- WHY: orthodontic records are photographed in fixed views at fixed moments (before · during · end · retention) and
--   read side by side (Dolphin Imaging, Ortho2 Edge Imaging, Dentlac's «الصور» tab). SyDent kept clinical photos as a
--   flat list in the Files tab: nothing said which treatment course or which stage a photo belongs to.
--
-- WHAT: three columns on patient_documents — the photo stays an ordinary clinical photo (same bucket, same quota,
--   same Files tab), tagged with its orthodontic file, stage and view:
--   ortho_case_id   the orthodontic file (ON DELETE SET NULL: deleting the file keeps the photo as a clinical photo)
--   ortho_stage     before | during | end | retention
--   ortho_view      face_front | face_smile | face_profile | intra_front | intra_right | intra_left | occlusal_u |
--                   occlusal_l | other
--   Clinical documentation only — no financial reader touches it.
--
-- SECURITY: no new table, policy or grant (patient_documents' RLS and subscription gate apply). A BEFORE trigger
--   refuses a file that is not the same owner's and the same patient's (the pattern of M163 for lab orders).
--
-- ROLLBACK: DROP TRIGGER IF EXISTS trg_patient_documents_ortho_guard ON public.patient_documents;
--           DROP FUNCTION IF EXISTS public.patient_documents_ortho_guard();
--           DROP INDEX IF EXISTS public.idx_patient_documents_ortho_case;
--           ALTER TABLE public.patient_documents DROP CONSTRAINT IF EXISTS patient_documents_ortho_chk;
--           ALTER TABLE public.patient_documents DROP COLUMN IF EXISTS ortho_view, DROP COLUMN IF EXISTS ortho_stage, DROP COLUMN IF EXISTS ortho_case_id;
-- ═════════════════════════════════════════════════════════════════════════════════════════════

BEGIN;

ALTER TABLE public.patient_documents
  ADD COLUMN IF NOT EXISTS ortho_case_id UUID REFERENCES public.ortho_cases(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS ortho_stage   TEXT,
  ADD COLUMN IF NOT EXISTS ortho_view    TEXT;

DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'patient_documents_ortho_chk' AND conrelid = 'public.patient_documents'::regclass) THEN
    ALTER TABLE public.patient_documents ADD CONSTRAINT patient_documents_ortho_chk CHECK (
      (ortho_stage IS NULL OR ortho_stage IN ('before', 'during', 'end', 'retention'))
      AND (ortho_view IS NULL OR ortho_view IN ('face_front', 'face_smile', 'face_profile', 'intra_front', 'intra_right', 'intra_left', 'occlusal_u', 'occlusal_l', 'other'))
      -- a file's photo always says its stage and its view, and it is a clinical photo
      AND (ortho_case_id IS NULL OR (ortho_stage IS NOT NULL AND ortho_view IS NOT NULL AND category = 'clinical_photo'))
    );
  END IF;
END $$;

CREATE INDEX IF NOT EXISTS idx_patient_documents_ortho_case ON public.patient_documents (ortho_case_id) WHERE ortho_case_id IS NOT NULL;

-- the file must be the same clinic's and the same patient's
CREATE OR REPLACE FUNCTION public.patient_documents_ortho_guard()
RETURNS trigger LANGUAGE plpgsql SET search_path = public AS $$
BEGIN
  IF NEW.ortho_case_id IS NOT NULL AND NOT EXISTS (
       SELECT 1 FROM public.ortho_cases c
        WHERE c.id = NEW.ortho_case_id AND c.doctor_id = NEW.owner_id AND c.patient_id = NEW.patient_id) THEN
    RAISE EXCEPTION 'ortho_case_not_owned' USING ERRCODE = '42501';
  END IF;
  RETURN NEW;
END $$;
REVOKE ALL ON FUNCTION public.patient_documents_ortho_guard() FROM PUBLIC, anon;

DROP TRIGGER IF EXISTS trg_patient_documents_ortho_guard ON public.patient_documents;
CREATE TRIGGER trg_patient_documents_ortho_guard
  BEFORE INSERT OR UPDATE OF ortho_case_id, owner_id, patient_id ON public.patient_documents
  FOR EACH ROW EXECUTE FUNCTION public.patient_documents_ortho_guard();

COMMENT ON COLUMN public.patient_documents.ortho_case_id IS 'ملفُّ التقويم الذي تتبعه الصورة (M249) — حذفُ الملف يُبقي الصورةَ صورةً سريرية عادية.';
COMMENT ON COLUMN public.patient_documents.ortho_stage IS 'مرحلةُ صورة التقويم (M249): before | during | end | retention.';
COMMENT ON COLUMN public.patient_documents.ortho_view IS 'لقطةُ صورة التقويم (M249): وجه · داخل الفم · إطباقي.';

COMMIT;

-- Verification (Rule #238):
-- SELECT column_name FROM information_schema.columns WHERE table_name = 'patient_documents' AND column_name LIKE 'ortho_%';   -- 3 rows
-- SELECT tgname FROM pg_trigger WHERE tgrelid = 'public.patient_documents'::regclass AND tgname = 'trg_patient_documents_ortho_guard';
