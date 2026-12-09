-- ============================================================================
-- Migration 246 — خريطة الوجه (ج3): الصور والبوابة
-- ----------------------------------------------------------------------------
-- الطلب (المالك، 9 كانون الأول 2026 — ج3 من خطة خريطة الوجه): الرسمُ على صورة المريض · ربطُ صور «قبل/بعد»
--   بالجلسة · العرضُ ببوابة المريض (مطفأ افتراضياً).
--   [1] ledger_sessions.face_photo_id — الصورةُ السريرية التي رُسمت عليها نقاطُ الجلسة (بدل المخطط). مرجعٌ إلى
--       patient_documents يُصفَّر بحذف الصورة (النقاطُ تبقى وتُعرض على المخطط). لا معنى له بلا نقاط.
--   [2] patient_documents.face_phase ('before' | 'after') — وسمُ صورةٍ سريرية مربوطة بجلسة وجه (session_id القائم).
--       الصورةُ صورةٌ عادية بتبويب الملفات: حذفُها ومشاركتُها بالبوابة بمسارهما القائم (portal_shared · M193).
--   [3] clinic_settings.portal_show_face — مفتاحُ عرض خرائط الجلسات بالبوابة، مطفأ افتراضياً ككل قسمٍ حسّاس.
--   [4] portal_face_list(token) — جلساتُ الوجه المنجزة لصاحب الرابط (آخر 12): التاريخ والمنتج والمجموع والنقاط.
--       بلا مبالغ وبلا ملاحظات الطبيب وبلا صور (الصورُ بمسار المشاركة القائم وحده). نفسُ حرّاس بقية دوال
--       البوابة: رمزٌ بصيغته · غيرُ ملغى ولا منتهٍ · العيادةُ مفتوحة · المفتاحُ مفعّل.
-- الأثر: additive · idempotent · صفر backfill · صفر RLS جديد (أعمدةٌ على جداول محمية بسياساتها؛ الدالةُ SECURITY
--        DEFINER تقرأ بصلاحيتها ما يخصّ صاحبَ الرمز فقط) · صفر أثر مالي.
-- التراجع (rollback): أسفل الملف.
-- ============================================================================

BEGIN;

-- [1] صورةُ الرسم
ALTER TABLE public.ledger_sessions
  ADD COLUMN IF NOT EXISTS face_photo_id uuid;
ALTER TABLE public.ledger_sessions DROP CONSTRAINT IF EXISTS ledger_sessions_face_photo_id_fkey;
ALTER TABLE public.ledger_sessions ADD CONSTRAINT ledger_sessions_face_photo_id_fkey
  FOREIGN KEY (face_photo_id) REFERENCES public.patient_documents(id) ON DELETE SET NULL;
ALTER TABLE public.ledger_sessions DROP CONSTRAINT IF EXISTS ledger_sessions_face_photo_check;
ALTER TABLE public.ledger_sessions ADD CONSTRAINT ledger_sessions_face_photo_check
  CHECK (face_photo_id IS NULL OR face_points IS NOT NULL);
CREATE INDEX IF NOT EXISTS ledger_sessions_face_photo_idx
  ON public.ledger_sessions (face_photo_id) WHERE face_photo_id IS NOT NULL;
COMMENT ON COLUMN public.ledger_sessions.face_photo_id IS
  'M246: الصورةُ السريرية (patient_documents) التي رُسمت عليها نقاطُ حقن هذه الجلسة؛ NULL = المخطط. تُصفَّر بحذف الصورة.';

-- [2] وسمُ قبل/بعد
ALTER TABLE public.patient_documents
  ADD COLUMN IF NOT EXISTS face_phase text;
ALTER TABLE public.patient_documents DROP CONSTRAINT IF EXISTS patient_documents_face_phase_check;
ALTER TABLE public.patient_documents ADD CONSTRAINT patient_documents_face_phase_check
  CHECK (face_phase IS NULL OR (face_phase = ANY (ARRAY['before'::text, 'after'::text]) AND category = 'clinical_photo'::text));
COMMENT ON COLUMN public.patient_documents.face_phase IS
  'M246: صورةُ «قبل» أو «بعد» لجلسة وجه (session_id) — للصور السريرية حصراً؛ NULL = صورةٌ عادية.';

-- [3] مفتاحُ البوابة
ALTER TABLE public.clinic_settings
  ADD COLUMN IF NOT EXISTS portal_show_face boolean NOT NULL DEFAULT false;
COMMENT ON COLUMN public.clinic_settings.portal_show_face IS
  'M246: عرضُ خرائط جلسات تجميل الوجه المنجزة ببوابة المريض. مطفأ افتراضياً.';

-- [4] قراءةُ البوابة
CREATE OR REPLACE FUNCTION public.portal_face_list(p_token text)
 RETURNS jsonb
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
DECLARE
  v RECORD;
  v_on BOOLEAN;
  v_items JSONB;
BEGIN
  IF p_token IS NULL OR p_token !~ '^[0-9a-f]{64}$' THEN RETURN jsonb_build_object('ok', false, 'reason', 'unavailable'); END IF;
  SELECT pp.owner_id, pp.patient_id INTO v FROM public.patient_portals pp
    JOIN public.patients p ON p.id = pp.patient_id AND p.doctor_id = pp.owner_id
   WHERE pp.token = p_token AND pp.revoked_at IS NULL AND pp.expires_at >= now() LIMIT 1;
  IF NOT FOUND OR NOT public._intake_clinic_open(v.owner_id) THEN RETURN jsonb_build_object('ok', false, 'reason', 'unavailable'); END IF;
  SELECT COALESCE(c.portal_show_face, false) INTO v_on FROM public.clinic_settings c WHERE c.owner_id = v.owner_id;
  IF v_on IS DISTINCT FROM true THEN RETURN jsonb_build_object('ok', false, 'reason', 'disabled'); END IF;
  SELECT COALESCE(jsonb_agg(jsonb_build_object(
           'date', s.date, 'type', s.type,
           'unit', s.face_points -> 0 ->> 'u',
           'total', (SELECT round(sum((e ->> 'a')::numeric), 2) FROM jsonb_array_elements(s.face_points) e),
           'points', (SELECT jsonb_agg(jsonb_build_object('x', e -> 'x', 'y', e -> 'y', 'a', e -> 'a')) FROM jsonb_array_elements(s.face_points) e)
         ) ORDER BY s.date DESC, s.created_at DESC), '[]'::jsonb)
    INTO v_items
    FROM (SELECT x.id, x.date, x.type, x.face_points, x.created_at FROM public.ledger_sessions x
           WHERE x.doctor_id = v.owner_id AND x.patient_id = v.patient_id
             AND x.status = 'completed' AND x.face_points IS NOT NULL
           ORDER BY x.date DESC, x.created_at DESC
           LIMIT 12) s;
  RETURN jsonb_build_object('ok', true, 'items', v_items);
END;
$function$;

REVOKE ALL ON FUNCTION public.portal_face_list(text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.portal_face_list(text) TO anon, authenticated, service_role;

COMMIT;

-- ── Verification (Rule #238) ──
-- SELECT column_name FROM information_schema.columns WHERE table_schema = 'public' AND (table_name, column_name) IN
--        (('ledger_sessions','face_photo_id'), ('patient_documents','face_phase'), ('clinic_settings','portal_show_face'));
-- SELECT public.portal_face_list('x');   -- {"ok": false, "reason": "unavailable"}
-- SELECT has_function_privilege('anon', 'public.portal_face_list(text)', 'EXECUTE');   -- true (كبقية قراءات البوابة برمزها)

-- ── Rollback ──
-- BEGIN;
-- DROP FUNCTION IF EXISTS public.portal_face_list(text);
-- ALTER TABLE public.clinic_settings DROP COLUMN IF EXISTS portal_show_face;
-- ALTER TABLE public.patient_documents DROP CONSTRAINT IF EXISTS patient_documents_face_phase_check;
-- ALTER TABLE public.patient_documents DROP COLUMN IF EXISTS face_phase;
-- DROP INDEX IF EXISTS public.ledger_sessions_face_photo_idx;
-- ALTER TABLE public.ledger_sessions DROP CONSTRAINT IF EXISTS ledger_sessions_face_photo_check;
-- ALTER TABLE public.ledger_sessions DROP CONSTRAINT IF EXISTS ledger_sessions_face_photo_id_fkey;
-- ALTER TABLE public.ledger_sessions DROP COLUMN IF EXISTS face_photo_id;
-- COMMIT;
