-- ════════════════════════════════════════════════════════════════════
-- Migration 295 — رصيدُ راتب الموظف: بدايةُ الراتب · سجلُّ الراتب بتاريخ سريان · الخصومات (ج1)
-- Date: 23 December 2026 | Idempotent: yes | Applied via Supabase MCP (rollback-tested first)
--
-- WHY: طلبُ المالك (23/12/2026): تبويبٌ بالتقارير يُظهر لكل موظفٍ براتب «أديش دفعت · أديش عليّ · أديش إلي» مع الدفع الأسبوعي
-- والدفعات المقدَّمة، والخصمُ على الموظف. الرصيدُ الجاري يحتاج ثلاثةَ أشياء لم تكن بالبيانات:
--   • clinic_employees.salary_start — أولُ يومٍ يُحسب منه الراتب. NULL = الحسابُ لم يُفتح (لا رقمَ يُخترع لعيادةٍ قائمة).
--   • clinic_employees.salary_history — [{from, amount, cur}] تصاعدياً: الراتبُ الساري من كل تاريخ، فرفعُ الراتب لا يعيد حسابَ ما قبله.
--     فارغٌ = الراتبُ الحالي على كل الفترة. مقدارٌ 0 = لا راتبَ يُستحق (تعطيلُ الموظف أو تحوّلُه لنسبة).
--     يكتبه مشغّلٌ مع كل تغييرٍ للراتب/العملة/النموذج/التفعيل، فنسخةٌ قديمة مخزَّنة بالمتصفح تسجّله أيضاً (#831)؛
--     والواجهةُ تعيد تأريخَ آخر مدخلٍ إن اختار المالكُ «يسري من» غيرَ اليوم.
--   • staff_deductions — خصمٌ لمرةٍ واحدة بتاريخٍ وسبب: يُنقص المستحقَّ ولا يُعدّ دفعةً ولا مصروفاً ولا حركةَ صندوق.
--
-- EFFECT: additive · one trigger on clinic_employees · provider_payouts and every money path unchanged ·
--   _backup_tables() redefined with the new table (the other backup functions stay as M280 left them).
-- SECURITY: RLS owner-only + employee ownership + subscription gate (M141) · no anon access.
--
-- ROLLBACK:
--   DROP TABLE IF EXISTS public.staff_deductions;
--   DROP TRIGGER IF EXISTS trg_staff_salary_track ON public.clinic_employees; DROP FUNCTION IF EXISTS public._staff_salary_track();
--   ALTER TABLE public.clinic_employees DROP CONSTRAINT IF EXISTS clinic_employees_salary_history_ok;
--   ALTER TABLE public.clinic_employees DROP COLUMN IF EXISTS salary_history, DROP COLUMN IF EXISTS salary_start;
--   DROP FUNCTION IF EXISTS public._salary_history_ok(jsonb);  + re-run _backup_tables() from M280
-- ════════════════════════════════════════════════════════════════════

BEGIN;

-- ── 1) عقدُ السجل: مصفوفةٌ تصاعدية بلا تاريخٍ مكرَّر ─────────────────────
CREATE OR REPLACE FUNCTION public._salary_history_ok(p jsonb)
RETURNS boolean
LANGUAGE plpgsql IMMUTABLE SET search_path = public
AS $$
DECLARE e jsonb; f text; prev text := '';
BEGIN
  IF p IS NULL OR jsonb_typeof(p) <> 'array' OR jsonb_array_length(p) > 200 THEN RETURN false; END IF;
  FOR e IN SELECT * FROM jsonb_array_elements(p) LOOP
    IF jsonb_typeof(e) <> 'object' OR jsonb_typeof(e -> 'amount') IS DISTINCT FROM 'number' THEN RETURN false; END IF;
    f := e ->> 'from';
    IF f IS NULL OR f !~ '^\d{4}-\d{2}-\d{2}$' OR f <= prev THEN RETURN false; END IF;
    BEGIN
      IF to_char(f::date, 'YYYY-MM-DD') <> f THEN RETURN false; END IF;
    EXCEPTION WHEN others THEN RETURN false;
    END;
    IF (e ->> 'amount')::numeric < 0 OR COALESCE(e ->> 'cur', '') NOT IN ('SYP', 'USD') THEN RETURN false; END IF;
    prev := f;
  END LOOP;
  RETURN true;
END; $$;
-- القيدُ يشغّلها بدور الكاتب (#828)
REVOKE ALL ON FUNCTION public._salary_history_ok(jsonb) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public._salary_history_ok(jsonb) TO authenticated, service_role;

ALTER TABLE public.clinic_employees
  ADD COLUMN IF NOT EXISTS salary_start   date,
  ADD COLUMN IF NOT EXISTS salary_history jsonb NOT NULL DEFAULT '[]'::jsonb;
DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'clinic_employees_salary_history_ok') THEN
    ALTER TABLE public.clinic_employees
      ADD CONSTRAINT clinic_employees_salary_history_ok CHECK (public._salary_history_ok(salary_history));
  END IF;
END $$;
COMMENT ON COLUMN public.clinic_employees.salary_start IS
  'M295: أولُ يومٍ يُحسب منه الراتب برصيد الموظف (التقارير ← رواتب الموظفين). NULL = الحسابُ لم يُفتح.';
COMMENT ON COLUMN public.clinic_employees.salary_history IS
  'M295: [{from, amount, cur}] — الراتبُ الشهري الساري من كل تاريخ. فارغ = الراتبُ الحالي على كل الفترة · 0 = لا راتبَ يُستحق. يكتبه trg_staff_salary_track.';

-- ── 2) تتبُّعُ تغيّر الراتب ─────────────────────────────────────────────
-- الراتبُ الفعلي = المبلغُ إن كان الموظفُ مفعَّلاً ونموذجُه راتبٌ أو راتب+نسبة، وإلا 0.
CREATE OR REPLACE FUNCTION public._staff_salary_track()
RETURNS trigger
LANGUAGE plpgsql SECURITY INVOKER SET search_path = public
AS $$
DECLARE
  v_today date := (now() AT TIME ZONE 'Asia/Damascus')::date;
  v_new   numeric := CASE WHEN COALESCE(NEW.is_active, true) AND NEW.compensation_model IN ('salary', 'hybrid') THEN COALESCE(NEW.monthly_salary, 0) ELSE 0 END;
  v_old   numeric := 0;
  v_from  date := v_today;
  v_hist  jsonb;
BEGIN
  IF NEW.salary_history IS NULL THEN NEW.salary_history := '[]'::jsonb; END IF;
  IF TG_OP = 'INSERT' THEN
    IF v_new > 0 AND NEW.salary_start IS NULL THEN NEW.salary_start := v_today; END IF;   -- موظفٌ جديد: حسابُه من اليوم (والنموذجُ يغيّره)
    RETURN NEW;
  END IF;
  v_old := CASE WHEN COALESCE(OLD.is_active, true) AND OLD.compensation_model IN ('salary', 'hybrid') THEN COALESCE(OLD.monthly_salary, 0) ELSE 0 END;
  IF v_new = v_old AND (v_new = 0 OR NEW.salary_currency IS NOT DISTINCT FROM OLD.salary_currency) THEN RETURN NEW; END IF;
  IF OLD.salary_start IS NULL THEN
    IF v_old = 0 AND NEW.salary_start IS NULL THEN NEW.salary_start := v_today; END IF;   -- أولُ راتبٍ لهذا الموظف
    RETURN NEW;                                                                          -- حسابٌ لم يُفتح ⇒ لا سجلَّ له بعد
  END IF;
  IF NEW.salary_history IS DISTINCT FROM OLD.salary_history THEN RETURN NEW; END IF;      -- الكاتبُ حدّد السجلَّ بنفسه
  IF COALESCE(OLD.is_active, true) AND NOT COALESCE(NEW.is_active, true) THEN v_from := v_today + 1; END IF;   -- يومُ التعطيل نفسُه مستحقّ
  v_hist := OLD.salary_history;
  IF jsonb_array_length(v_hist) = 0 THEN
    v_hist := jsonb_build_array(jsonb_build_object('from', to_char(OLD.salary_start, 'YYYY-MM-DD'), 'amount', v_old, 'cur', OLD.salary_currency));
  END IF;
  SELECT COALESCE(jsonb_agg(x ORDER BY x ->> 'from'), '[]'::jsonb) INTO v_hist
    FROM jsonb_array_elements(v_hist) x WHERE x ->> 'from' < to_char(v_from, 'YYYY-MM-DD');
  NEW.salary_history := v_hist || jsonb_build_array(jsonb_build_object('from', to_char(v_from, 'YYYY-MM-DD'), 'amount', v_new, 'cur', NEW.salary_currency));
  RETURN NEW;
END; $$;
REVOKE ALL ON FUNCTION public._staff_salary_track() FROM PUBLIC, anon, authenticated;

-- الاسمُ بعد trg_currency_… أبجدياً: عملةُ الراتب مشتقّةٌ قبل قراءتها هنا
DROP TRIGGER IF EXISTS trg_staff_salary_track ON public.clinic_employees;
CREATE TRIGGER trg_staff_salary_track BEFORE INSERT OR UPDATE ON public.clinic_employees
  FOR EACH ROW EXECUTE FUNCTION public._staff_salary_track();

-- ── 3) الخصومات ────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS public.staff_deductions (
  id           uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  owner_id     uuid NOT NULL REFERENCES auth.users(id)              ON DELETE CASCADE,
  employee_id  uuid NOT NULL REFERENCES public.clinic_employees(id) ON DELETE CASCADE,
  date         date NOT NULL,
  amount       numeric(14,2) NOT NULL,
  currency     text NOT NULL,
  days         numeric(4,1),
  reason       text NOT NULL,
  note         text,
  created_by   text,
  created_at   timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT staff_deductions_amount_positive CHECK (amount > 0),
  CONSTRAINT staff_deductions_currency_valid  CHECK (currency IN ('SYP', 'USD')),
  CONSTRAINT staff_deductions_days_ok         CHECK (days IS NULL OR (days > 0 AND days <= 31)),
  CONSTRAINT staff_deductions_reason_valid    CHECK (reason IN ('late', 'violation', 'damage', 'other')),
  CONSTRAINT staff_deductions_note_ok         CHECK (note IS NULL OR char_length(note) <= 200),
  CONSTRAINT staff_deductions_other_note      CHECK (reason <> 'other' OR char_length(btrim(COALESCE(note, ''))) > 0),
  CONSTRAINT staff_deductions_created_by_ok   CHECK (created_by IS NULL OR char_length(created_by) <= 80)
);
CREATE INDEX IF NOT EXISTS idx_staff_deductions_owner    ON public.staff_deductions (owner_id, date DESC);
CREATE INDEX IF NOT EXISTS idx_staff_deductions_employee ON public.staff_deductions (employee_id, date DESC);

ALTER TABLE public.staff_deductions ENABLE ROW LEVEL SECURITY;
DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE schemaname = 'public' AND tablename = 'staff_deductions' AND policyname = 'staff_deductions_owner_all') THEN
    CREATE POLICY staff_deductions_owner_all ON public.staff_deductions
      USING (owner_id = (SELECT auth.uid()))
      WITH CHECK (owner_id = (SELECT auth.uid())
                  AND EXISTS (SELECT 1 FROM public.clinic_employees e WHERE e.id = employee_id AND e.owner_id = (SELECT auth.uid())));
  END IF;
END $$;
SELECT public._sub_guard_table('public.staff_deductions');
REVOKE ALL ON TABLE public.staff_deductions FROM PUBLIC, anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.staff_deductions TO authenticated;
GRANT ALL ON TABLE public.staff_deductions TO service_role;

DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM pg_publication WHERE pubname = 'supabase_realtime')
     AND NOT EXISTS (SELECT 1 FROM pg_publication_tables WHERE pubname = 'supabase_realtime' AND schemaname = 'public' AND tablename = 'staff_deductions') THEN
    ALTER PUBLICATION supabase_realtime ADD TABLE public.staff_deductions;
  END IF;
END $$;

COMMENT ON TABLE public.staff_deductions IS
  'M295: خصمٌ لمرةٍ واحدة على راتب موظف (مبلغٌ أو أيام) — يُنقص المستحقَّ برصيده، وليس دفعةً ولا مصروفاً. الغيابُ مكانُه staff_leaves.';

-- ── 4) النسخةُ الاحتياطية تشمل الجدولَ الجديد (مرآةُ DASH_BACKUP_TABLES) ──
CREATE OR REPLACE FUNCTION public._backup_tables()
RETURNS jsonb
LANGUAGE sql IMMUTABLE
SET search_path = public
AS $$
  SELECT '{"clinic_settings":"owner_id","clinic_logos":"owner_id","clinic_doctors":"owner_id","clinic_employees":"owner_id","operatories":"doctor_id","clinic_resources":"owner_id","appointment_types":"doctor_id","treatments":"doctor_id","treatment_bundles":"owner_id","treatment_price_history":"owner_id","patient_seq":"owner_id","patients":"doctor_id","patient_intakes":"owner_id","patient_portals":"owner_id","consent_templates":"owner_id","patient_consents":"owner_id","appointments":"doctor_id","schedule_blocks":"doctor_id","staff_leaves":"owner_id","booking_requests":"clinic_id","portal_requests":"owner_id","ledger_sessions":"doctor_id","plan_rejected_items":"doctor_id","ledger_payments":"doctor_id","payment_splits":"doctor_id","payment_plans":"doctor_id","account_adjustments":"doctor_id","teeth_status":"doctor_id","teeth_status_history":"doctor_id","tooth_canals":"doctor_id","perio_exams":"doctor_id","perio_measurements":"doctor_id","ortho_cases":"doctor_id","ortho_visits":"doctor_id","clinical_note_templates":"owner_id","prescription_templates":"owner_id","prescriptions":"owner_id","prescription_items":"owner_id","post_op_templates":"owner_id","post_op_notes":"owner_id","implant_templates":"owner_id","implant_log":"owner_id","patient_recalls":"owner_id","patient_messages":"owner_id","patient_documents":"owner_id","ceph_analyses":"doctor_id","wa_message_templates":"owner_id","staff_messages":"owner_id","labs":"doctor_id","lab_order_templates":"owner_id","lab_orders":"doctor_id","lab_order_redos":"doctor_id","lab_payments":"doctor_id","expense_categories":"owner_id","expenses":"owner_id","provider_payouts":"owner_id","staff_deductions":"owner_id","day_closings":"owner_id","inventory_suppliers":"owner_id","inventory_items":"owner_id","inventory_batches":"owner_id","inventory_movements":"owner_id","inventory_orders":"owner_id","inventory_order_lines":"owner_id","inventory_receipts":"owner_id","inventory_receipt_lines":"owner_id","inventory_counts":"owner_id","inventory_count_lines":"owner_id","treatment_materials":"owner_id"}'::jsonb
$$;
REVOKE ALL ON FUNCTION public._backup_tables() FROM PUBLIC, anon, authenticated;

COMMIT;

-- Verification:
-- SELECT public._salary_history_ok('[{"from":"2026-12-12","amount":15000,"cur":"SYP"}]'), public._salary_history_ok('[{"from":"2026-02-31","amount":1,"cur":"SYP"}]');  -- t f
-- SELECT count(*) FROM pg_policies WHERE tablename = 'staff_deductions';
