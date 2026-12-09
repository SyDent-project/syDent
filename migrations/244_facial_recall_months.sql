-- ============================================================================
-- Migration 244 — خريطة الوجه (ج2): تذكيرُ إعادة الحقن لكل علاج وجه
-- ----------------------------------------------------------------------------
-- الطلب (المالك، 9 كانون الأول 2026 — ج2 من خطة خريطة الوجه): تذكيرُ إعادة الحقن (بوتوكس كل 3–4 أشهر)
--   يظهر بقائمة المتابعة.
--   [1] treatments.recall_months (1..36 أو NULL) — بعد كم شهراً من آخر جلسةٍ منجزة يُذكَّر المريض بإعادة العلاج.
--       القارئُ الوحيد قائمةُ الاستدعاء بصفحة المرضى، وتحسب من جلسات face_points (علاجات الوجه). NULL = بلا تذكير
--       (الافتراضي). القيدُ على المدى وحده — لا يُربط بـface_unit كي لا تعلق صفحةٌ قديمة بالكاش تنقل علاجاً عن الوجه.
--   [2] backfill: «بوتوكس» الجاهز (treatment_key = 'face-botox') الذي أُضيف بين ج1 وج2 يأخذ 4 أشهر — القيمةُ التي
--       يحملها القالبُ نفسه من ج2 (face-core.js TEMPLATES). لا يمسّ علاجاً عُدّل تذكيرُه.
-- الأثر: additive · idempotent · صفر RLS (عمودٌ على جدولٍ محمي بسياسته) · صفر أثر مالي.
-- التراجع (rollback): أسفل الملف.
-- ============================================================================

BEGIN;

ALTER TABLE public.treatments
  ADD COLUMN IF NOT EXISTS recall_months smallint;

ALTER TABLE public.treatments DROP CONSTRAINT IF EXISTS treatments_recall_months_check;
ALTER TABLE public.treatments ADD CONSTRAINT treatments_recall_months_check
  CHECK (recall_months IS NULL OR (recall_months >= 1 AND recall_months <= 36));

COMMENT ON COLUMN public.treatments.recall_months IS
  'M244: تذكيرُ إعادة العلاج بعد N شهراً (1..36) من آخر جلسةٍ منجزة؛ NULL = بلا تذكير. يقرؤه استدعاءُ صفحة المرضى لعلاجات الوجه (جلسات face_points).';

UPDATE public.treatments
   SET recall_months = 4
 WHERE treatment_key = 'face-botox' AND face_unit = 'u' AND recall_months IS NULL;

COMMIT;

-- ── Verification (Rule #238) ──
-- SELECT column_name, data_type FROM information_schema.columns
--  WHERE table_schema = 'public' AND table_name = 'treatments' AND column_name = 'recall_months';
-- SELECT conname FROM pg_constraint WHERE conname = 'treatments_recall_months_check';

-- ── Rollback ──
-- BEGIN;
-- ALTER TABLE public.treatments DROP CONSTRAINT IF EXISTS treatments_recall_months_check;
-- ALTER TABLE public.treatments DROP COLUMN IF EXISTS recall_months;
-- COMMIT;
