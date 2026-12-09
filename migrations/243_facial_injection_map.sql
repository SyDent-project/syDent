-- ============================================================================
-- Migration 243 — خريطة الوجه (ج1): حقنُ التجميل (بوتوكس · فيلر…) على بطاقة المريض مع الجلسات
-- ----------------------------------------------------------------------------
-- الطلب (المالك، 9 كانون الأول 2026، من إعلان منافس): أماكنُ حقن الفيلر والبوتوكس تُضاف على بطاقة المريض مع الجلسات.
-- المراجعة: Pabau (النقاط على مخطط وجه مع المنتج والوحدات ورقم التشغيلة داخل ملاحظة العلاج) · Zenoti (وحداتٌ لكل
--   موقع والخرائط السابقة بنقرة) · Jane (قالب مخطط الوجه). القاعدةُ عندهم: الخريطةُ جزءٌ من سجل العلاج.
--   [1] clinic_settings.facial_enabled — مفتاحُ الميزة، مطفأ افتراضياً (أغلبُ العيادات سنيةٌ بحتة).
--   [2] treatments.face_unit ('u' وحدة · 'ml' مل) — وسمُ علاج الوجه على علاج «فم كامل» (سابقةُ denture_svc M208 ·
--       root_post M233 · pulpotomy M235): لا نوعَ تطبيقٍ جديد، فكلُّ قارئٍ قديم يراه علاجاً بلا سن.
--       treatments.face_per_unit — السعرُ للوحدة/المل (وإلا سعرٌ ثابت للجلسة). عرضيٌّ: يقترح التكلفة فقط.
--   [3] ledger_sessions.face_points (jsonb) — نقاطُ الحقن على الجلسة نفسها: كتابةٌ واحدة ذرّية، تُحذف بحذف جلستها،
--       وتدخل النسخةَ الاحتياطية معها. الشكلُ تفرضه face_points_ok (مرآةُ pointsOk بـface-core.js):
--       مصفوفةٌ من 1..120 نقطة · كلُّ نقطة {z منطقة · s جهة R/L/M · x,y موضع 0..100 · a كمية (0, 999.99] · u وحدة}
--       بلا مفاتيح أخرى، والوحدةُ واحدة للجلسة. والجلسةُ الحاملةُ لها بلا سن ولا سطح ولا ربع ولا فك ولا وحدة،
--       وحالتُها منجزة أو مخطّطة.
-- بلا backfill وبلا تغيير كتالوج: العلاجاتُ الجاهزة تُضاف من الواجهة عند تفعيل الميزة (face-core.js TEMPLATES).
-- الأثر: additive · idempotent · صفر صف · صفر RLS (أعمدةٌ على جداول محمية بسياساتها) · صفر أثر مالي
--        (الجلسةُ جلسةٌ عادية: التكلفة والدفعات وإعادة التوزيع كما هي).
-- التراجع (rollback): أسفل الملف.
-- ============================================================================

BEGIN;

-- [1] مفتاحُ الميزة
ALTER TABLE public.clinic_settings
  ADD COLUMN IF NOT EXISTS facial_enabled boolean NOT NULL DEFAULT false;
COMMENT ON COLUMN public.clinic_settings.facial_enabled IS
  'M243: تجميل الوجه (خريطة حقن البوتوكس والفيلر) مفعّل للعيادة. مطفأ افتراضياً؛ إطفاؤه يُخفي الواجهة ولا يحذف جلسةً ولا علاجاً.';

-- [2] وسمُ علاج الوجه
ALTER TABLE public.treatments ADD COLUMN IF NOT EXISTS face_unit text;
ALTER TABLE public.treatments ADD COLUMN IF NOT EXISTS face_per_unit boolean NOT NULL DEFAULT false;
ALTER TABLE public.treatments DROP CONSTRAINT IF EXISTS treatments_face_unit_check;
ALTER TABLE public.treatments ADD CONSTRAINT treatments_face_unit_check
  CHECK (face_unit IS NULL OR (face_unit = ANY (ARRAY['u'::text, 'ml'::text]) AND target_part = 'mouth'::text));
ALTER TABLE public.treatments DROP CONSTRAINT IF EXISTS treatments_face_per_unit_check;
ALTER TABLE public.treatments ADD CONSTRAINT treatments_face_per_unit_check
  CHECK (face_per_unit = false OR face_unit IS NOT NULL);
COMMENT ON COLUMN public.treatments.face_unit IS
  'M243: علاجُ وجه (حقن تجميل) ووحدةُ قياسه: u وحدة · ml مل. NULL = علاجٌ عادي. يشترط target_part = mouth.';
COMMENT ON COLUMN public.treatments.face_per_unit IS
  'M243: السعرُ للوحدة/المل (التكلفةُ المقترحة = السعر × مجموع النقاط). عرضيٌّ بحت: التكلفةُ المخزَّنة بالجلسة هي المرجع المالي.';

-- [3] نقاطُ الحقن على الجلسة
CREATE OR REPLACE FUNCTION public.face_points_ok(p jsonb)
 RETURNS boolean
 LANGUAGE plpgsql
 IMMUTABLE
 SET search_path TO 'public', 'pg_temp'
AS $function$
DECLARE
  e jsonb;
  n integer;
  unit text := NULL;
BEGIN
  IF p IS NULL OR jsonb_typeof(p) <> 'array' THEN RETURN false; END IF;
  n := jsonb_array_length(p);
  IF n < 1 OR n > 120 THEN RETURN false; END IF;
  FOR e IN SELECT x.v FROM jsonb_array_elements(p) AS x(v) LOOP
    IF jsonb_typeof(e) <> 'object' THEN RETURN false; END IF;
    IF (SELECT count(*) FROM jsonb_object_keys(e)) <> 6 THEN RETURN false; END IF;
    IF NOT (e ? 'z' AND e ? 's' AND e ? 'x' AND e ? 'y' AND e ? 'a' AND e ? 'u') THEN RETURN false; END IF;
    IF jsonb_typeof(e -> 'z') <> 'string' OR (e ->> 'z') !~ '^[a-z_]{1,24}$' THEN RETURN false; END IF;
    IF jsonb_typeof(e -> 's') <> 'string' OR NOT ((e ->> 's') = ANY (ARRAY['R', 'L', 'M'])) THEN RETURN false; END IF;
    IF jsonb_typeof(e -> 'u') <> 'string' OR NOT ((e ->> 'u') = ANY (ARRAY['u', 'ml'])) THEN RETURN false; END IF;
    IF unit IS NULL THEN unit := e ->> 'u'; ELSIF unit <> (e ->> 'u') THEN RETURN false; END IF;
    IF jsonb_typeof(e -> 'x') <> 'number' OR jsonb_typeof(e -> 'y') <> 'number' OR jsonb_typeof(e -> 'a') <> 'number' THEN RETURN false; END IF;
    IF (e ->> 'x')::numeric < 0 OR (e ->> 'x')::numeric > 100 THEN RETURN false; END IF;
    IF (e ->> 'y')::numeric < 0 OR (e ->> 'y')::numeric > 100 THEN RETURN false; END IF;
    IF (e ->> 'a')::numeric <= 0 OR (e ->> 'a')::numeric > 999.99 THEN RETURN false; END IF;
  END LOOP;
  RETURN true;
END;
$function$;
COMMENT ON FUNCTION public.face_points_ok(jsonb) IS
  'M243: شكلُ نقاط حقن الوجه بجلسة (ledger_sessions.face_points) — مرآةُ pointsOk بـface-core.js. دالّةٌ نقية بلا قراءة جداول.';
-- القاعدة #764: الدوالُّ الجديدة تُسحب بالاسم. القيدُ يُقيَّم بدور الكاتب (authenticated) وبدور مالك الدوالّ الداخلية.
REVOKE ALL ON FUNCTION public.face_points_ok(jsonb) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.face_points_ok(jsonb) FROM anon;
GRANT EXECUTE ON FUNCTION public.face_points_ok(jsonb) TO authenticated, service_role;

ALTER TABLE public.ledger_sessions ADD COLUMN IF NOT EXISTS face_points jsonb;
ALTER TABLE public.ledger_sessions DROP CONSTRAINT IF EXISTS ledger_sessions_face_points_shape;
ALTER TABLE public.ledger_sessions ADD CONSTRAINT ledger_sessions_face_points_shape
  CHECK (
    face_points IS NULL
    OR (
      tooth_num IS NULL AND surface IS NULL AND quadrant IS NULL AND arch IS NULL
      AND unit_teeth IS NULL AND denture_unit IS NULL
      AND status = ANY (ARRAY['completed'::text, 'planned'::text])
      AND public.face_points_ok(face_points)
    )
  );
COMMENT ON COLUMN public.ledger_sessions.face_points IS
  'M243: نقاطُ حقن الوجه لهذه الجلسة [{z,s,x,y,a,u}] — عرضٌ وتوثيق؛ خارج كل منطقٍ مالي (التكلفةُ بعمود cost كأي جلسة).';

COMMIT;

-- ── Verification (Rule #238) ──
-- SELECT column_name FROM information_schema.columns
--  WHERE table_schema = 'public' AND (table_name, column_name) IN
--        (('clinic_settings','facial_enabled'), ('treatments','face_unit'), ('treatments','face_per_unit'), ('ledger_sessions','face_points'));
-- SELECT conname FROM pg_constraint
--  WHERE conname IN ('treatments_face_unit_check','treatments_face_per_unit_check','ledger_sessions_face_points_shape');
-- SELECT public.face_points_ok('[{"z":"forehead","s":"M","x":50,"y":20,"a":12,"u":"u"}]'::jsonb) AS ok_true,
--        public.face_points_ok('[{"z":"forehead","s":"M","x":50,"y":20,"a":0,"u":"u"}]'::jsonb)  AS zero_false;

-- ── Rollback ──
-- BEGIN;
-- ALTER TABLE public.ledger_sessions DROP CONSTRAINT IF EXISTS ledger_sessions_face_points_shape;
-- ALTER TABLE public.ledger_sessions DROP COLUMN IF EXISTS face_points;
-- DROP FUNCTION IF EXISTS public.face_points_ok(jsonb);
-- ALTER TABLE public.treatments DROP CONSTRAINT IF EXISTS treatments_face_per_unit_check;
-- ALTER TABLE public.treatments DROP CONSTRAINT IF EXISTS treatments_face_unit_check;
-- ALTER TABLE public.treatments DROP COLUMN IF EXISTS face_per_unit;
-- ALTER TABLE public.treatments DROP COLUMN IF EXISTS face_unit;
-- ALTER TABLE public.clinic_settings DROP COLUMN IF EXISTS facial_enabled;
-- COMMIT;
