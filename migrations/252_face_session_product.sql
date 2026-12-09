-- ============================================================================
-- Migration 252 — خريطة الوجه: بيانات المنتج لكل جلسة (التتبّع)
-- ----------------------------------------------------------------------------
-- الطلب (المالك، 10 كانون الأول 2026): تحديدٌ أدقّ لكل جلسة حقن — المنتجُ بعينه (البوتوكس أو الفيلر المعيّن)
--   بعد مراجعة المنافسين (Pabau · Zenoti · PatientNow · Aesthetic Record): كلُّهم يسجّلون مع كل جلسة رقمَ الدفعة
--   وتاريخَ الصلاحية والتمديدَ للتوكسين، وبعضُهم الإبرة/الكانيولا — للتتبّع عند سحب منتجٍ أو حدوث مضاعفة.
--   المنتجُ نفسه = علاجُ الجلسة (treatment_key): كلُّ منتجٍ تجاري علاجٌ وجهيٌّ مستقل بصفحة العلاجات.
--   [1] ledger_sessions.face_meta jsonb — { lot, exp, dil, vial, tech } كلُّها اختيارية:
--       lot رقمُ الدفعة (1..60 حرفاً) · exp الصلاحية (تاريخ) · dil + vial التمديد للتوكسين فقط (مل المحلول على
--       عبوة vial وحدة؛ يأتيان معاً) · tech needle | cannula | both. لجلسات الوجه حصراً (face_points).
--   [2] face_meta_ok(jsonb, unit) — شكلُها (مرآةُ metaOk بـface-core.js)، immutable بلا قراءة جداول.
--   الدفعةُ المخصومة من المخزون تبقى بحركة المخزون (inventory_movements.session_id/batch_id) كما هي — هذا للعيادة
--   التي لا تستعمل المخزون، ولما يكتبه الطبيب عن العبوة التي بيده.
-- الأثر: additive · idempotent · صفر backfill · صفر RLS جديد (عمودٌ على جدولٍ محمي بسياسته) · صفر أثر مالي.
-- التراجع (rollback): أسفل الملف.
-- ============================================================================

BEGIN;

CREATE OR REPLACE FUNCTION public.face_meta_ok(p jsonb, p_unit text)
 RETURNS boolean
 LANGUAGE plpgsql
 IMMUTABLE
 SET search_path TO 'public', 'pg_temp'
AS $function$
DECLARE
  k text;
  d date;
BEGIN
  IF p IS NULL OR jsonb_typeof(p) <> 'object' THEN RETURN false; END IF;
  IF NOT EXISTS (SELECT 1 FROM jsonb_object_keys(p)) THEN RETURN false; END IF;
  FOR k IN SELECT jsonb_object_keys(p) LOOP
    IF NOT (k = ANY (ARRAY['lot', 'exp', 'dil', 'vial', 'tech'])) THEN RETURN false; END IF;
  END LOOP;
  IF p ? 'lot' THEN
    IF jsonb_typeof(p -> 'lot') <> 'string' THEN RETURN false; END IF;
    IF char_length(p ->> 'lot') NOT BETWEEN 1 AND 60 OR (p ->> 'lot') <> btrim(p ->> 'lot') OR (p ->> 'lot') ~ '[[:cntrl:]]' THEN RETURN false; END IF;
  END IF;
  IF p ? 'exp' THEN
    IF jsonb_typeof(p -> 'exp') <> 'string' OR (p ->> 'exp') !~ '^\d{4}-\d{2}-\d{2}$' THEN RETURN false; END IF;
    BEGIN d := (p ->> 'exp')::date; EXCEPTION WHEN others THEN RETURN false; END;
    IF to_char(d, 'YYYY-MM-DD') <> (p ->> 'exp') OR d < DATE '2000-01-01' OR d > DATE '2100-12-31' THEN RETURN false; END IF;
  END IF;
  IF (p ? 'dil') <> (p ? 'vial') THEN RETURN false; END IF;
  IF p ? 'dil' THEN
    IF p_unit IS DISTINCT FROM 'u' THEN RETURN false; END IF;
    IF jsonb_typeof(p -> 'dil') <> 'number' OR jsonb_typeof(p -> 'vial') <> 'number' THEN RETURN false; END IF;
    IF (p ->> 'dil')::numeric < 0.1 OR (p ->> 'dil')::numeric > 20 THEN RETURN false; END IF;
    IF (p ->> 'vial')::numeric <> trunc((p ->> 'vial')::numeric) OR (p ->> 'vial')::numeric < 1 OR (p ->> 'vial')::numeric > 1000 THEN RETURN false; END IF;
  END IF;
  IF p ? 'tech' THEN
    IF jsonb_typeof(p -> 'tech') <> 'string' OR NOT ((p ->> 'tech') = ANY (ARRAY['needle', 'cannula', 'both'])) THEN RETURN false; END IF;
  END IF;
  RETURN true;
END;
$function$;
COMMENT ON FUNCTION public.face_meta_ok(jsonb, text) IS
  'M252: شكلُ بيانات منتج جلسة الوجه (ledger_sessions.face_meta) — مرآةُ metaOk بـface-core.js. دالّةٌ نقية بلا قراءة جداول.';
REVOKE ALL ON FUNCTION public.face_meta_ok(jsonb, text) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.face_meta_ok(jsonb, text) FROM anon;
GRANT EXECUTE ON FUNCTION public.face_meta_ok(jsonb, text) TO authenticated, service_role;

ALTER TABLE public.ledger_sessions ADD COLUMN IF NOT EXISTS face_meta jsonb;
ALTER TABLE public.ledger_sessions DROP CONSTRAINT IF EXISTS ledger_sessions_face_meta_check;
ALTER TABLE public.ledger_sessions ADD CONSTRAINT ledger_sessions_face_meta_check
  CHECK (face_meta IS NULL OR (face_points IS NOT NULL AND public.face_meta_ok(face_meta, face_points -> 0 ->> 'u')));
COMMENT ON COLUMN public.ledger_sessions.face_meta IS
  'M252: بيانات منتج جلسة الوجه {lot, exp, dil, vial, tech} — الدفعة والصلاحية والتمديد وطريقة الحقن. توثيقٌ وتتبّع؛ خارج كل منطقٍ مالي.';

COMMIT;

-- ── Verification (Rule #238) ──
-- SELECT public.face_meta_ok('{"lot":"C1234","exp":"2027-03-31","dil":2.5,"vial":100,"tech":"needle"}'::jsonb, 'u');   -- true
-- SELECT public.face_meta_ok('{"dil":1,"vial":1}'::jsonb, 'ml');   -- false (التمديد للتوكسين فقط)
-- SELECT has_function_privilege('anon', 'public.face_meta_ok(jsonb,text)', 'EXECUTE');   -- false

-- ── Rollback ──
-- BEGIN;
-- ALTER TABLE public.ledger_sessions DROP CONSTRAINT IF EXISTS ledger_sessions_face_meta_check;
-- ALTER TABLE public.ledger_sessions DROP COLUMN IF EXISTS face_meta;
-- DROP FUNCTION IF EXISTS public.face_meta_ok(jsonb, text);
-- COMMIT;
