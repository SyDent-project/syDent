-- ════════════════════════════════════════════════════════════════════
-- Migration 297 — رواتب الموظفين: دورةُ الدفع (أسبوعي / شهري) + الإجازاتُ لحظية
-- Date: 26 December 2026 | Idempotent: yes | Applied via Supabase MCP (rollback-tested first)
--
-- WHY: طلبُ المالك 26/12/2026: راتبُ السكرتيرة شهري ويعطيها إياه كل أسبوع، وقد يعود شهرياً — «بدي اقدر اعطي شهري او اسبوعي
--      من غير مشاكل». الرصيدُ يومٌ بيوم أصلاً ولا يعرف كيف يُدفع؛ الناقصُ أن تعرف الواجهةُ أيَّ فترةٍ تعرض وعلى أيِّها تفتح الدفعة.
-- WHAT: ١) clinic_employees.pay_cycle ('month' | 'week') — عرضٌ فقط: لا يدخل بأي حساب، ولا يلمسه trg_staff_salary_track.
--       ٢) staff_leaves بالتحديث اللحظي (كما staff_deductions بـM295): غيابٌ يُسجَّل من جهازٍ يصل تبويبَ الرواتب بجهازٍ آخر.
-- EFFECT: additive · one column with a default (every existing employee stays monthly) · policies, grants and triggers unchanged.
-- ROLLBACK:
--   ALTER TABLE public.clinic_employees DROP CONSTRAINT IF EXISTS clinic_employees_pay_cycle_check, DROP COLUMN IF EXISTS pay_cycle;
--   ALTER PUBLICATION supabase_realtime DROP TABLE public.staff_leaves;
-- ════════════════════════════════════════════════════════════════════

BEGIN;

ALTER TABLE public.clinic_employees ADD COLUMN IF NOT EXISTS pay_cycle text NOT NULL DEFAULT 'month';
ALTER TABLE public.clinic_employees DROP CONSTRAINT IF EXISTS clinic_employees_pay_cycle_check;
ALTER TABLE public.clinic_employees ADD CONSTRAINT clinic_employees_pay_cycle_check
  CHECK (pay_cycle = ANY (ARRAY['month', 'week']));

COMMENT ON COLUMN public.clinic_employees.pay_cycle IS
  'M297: كيف يُدفع الراتبُ الشهري — month كل شهر · week كل أسبوع (سبت ← جمعة). للعرض وفترة الدفعة الافتراضية فقط؛ الرصيدُ لا يتغيّر به.';

DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM pg_publication WHERE pubname = 'supabase_realtime')
     AND NOT EXISTS (SELECT 1 FROM pg_publication_tables WHERE pubname = 'supabase_realtime' AND schemaname = 'public' AND tablename = 'staff_leaves') THEN
    ALTER PUBLICATION supabase_realtime ADD TABLE public.staff_leaves;
  END IF;
END $$;

COMMIT;

-- Verification:
-- SELECT pay_cycle, count(*) FROM public.clinic_employees GROUP BY 1;
-- SELECT 1 FROM pg_publication_tables WHERE pubname = 'supabase_realtime' AND tablename = 'staff_leaves';
