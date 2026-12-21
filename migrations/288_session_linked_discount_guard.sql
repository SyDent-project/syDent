-- ═══════════════════════════════════════════════════════════════════════
-- M288 (21/12/2026) — جلسةٌ عليها خصمٌ مربوط تبقى متّسقةً معه (مراجعة M286)
--
-- طلبُ المالك (21/12/2026): «راجع كل الاجراءات يلي عملتها وتاكد ان كل شي تم بشكل امن وصحيح ومن غير اخطاء».
-- وجدت المراجعة أن M286 يفحص الخصمَ حين يُربط بجلسته (منجزة · بعملتها · لمريضها · مجموعُ خصوماتها ≤ سعرها)،
-- لكن لا شيء يمنع تغييرَ الجلسة نفسها بعد الربط: «✏ تعديل» (session_edit · M271) يقبل سعراً أقلَّ من خصوماتها،
-- فيصير الخصمُ أكبرَ من الجلسة — التوزيعُ يقصّها عند الصفر بينما تقاريرُ الأطباء تقتطع الخصمَ كاملاً.
--
-- trg_session_linked_adjustments_guard (BEFORE UPDATE OF cost, status, currency, patient_id, doctor_id ON ledger_sessions):
--   إن كان على الجلسة خصمٌ/إعدامٌ مربوط:
--     · سعرٌ أقلُّ من مجموعها ⇒ session_cost_below_discount:<المجموع>
--     · تصير غيرَ منجزة · أو تتغيّر عملتُها أو مريضُها أو عيادتُها ⇒ session_has_linked_discount
--   جلسةٌ بلا خصمٍ مربوط لا يتغيّر عليها شيء. حذفُ الجلسة يبقى مسموحاً (ON DELETE SET NULL — يفكّ الخصم،
--   وتقاريرُ الأطباء والرواتب لا تحسب خصماً فقدَ جلسته — مراجعة ج2).
--
-- الرقم: كُتبت 287 ثم أخذت جولةُ الفينير الموازية (#418) الرقمَ 287 قبل الدمج ⇒ 288؛ طُبّقت حياً باسم
-- 287_session_linked_discount_guard (`20261221081859`) ثم صُحّح الاسمُ بـschema_migrations إلى 288 ليطابق الملف.
--
-- لا تغييرَ على أي صفٍّ قائم. Rollback:
--   DROP TRIGGER IF EXISTS trg_session_linked_adjustments_guard ON public.ledger_sessions;
--   DROP FUNCTION IF EXISTS public.ledger_sessions_linked_adjustments_guard();
-- ═══════════════════════════════════════════════════════════════════════

BEGIN;

CREATE OR REPLACE FUNCTION public.ledger_sessions_linked_adjustments_guard() RETURNS trigger
    LANGUAGE plpgsql
    SET search_path TO 'public'
    AS $$
DECLARE
  v_sum numeric;
BEGIN
  IF NEW.cost IS NOT DISTINCT FROM OLD.cost AND NEW.status IS NOT DISTINCT FROM OLD.status
     AND NEW.currency IS NOT DISTINCT FROM OLD.currency AND NEW.patient_id IS NOT DISTINCT FROM OLD.patient_id
     AND NEW.doctor_id IS NOT DISTINCT FROM OLD.doctor_id THEN
    RETURN NEW;
  END IF;
  SELECT sum(a.amount) INTO v_sum
    FROM public.account_adjustments a
   WHERE a.session_id = OLD.id AND a.kind IN ('discount', 'write_off');
  IF v_sum IS NULL THEN
    RETURN NEW;
  END IF;
  IF COALESCE(NEW.status, 'completed') <> 'completed'
     OR NEW.currency IS DISTINCT FROM OLD.currency
     OR NEW.patient_id IS DISTINCT FROM OLD.patient_id
     OR NEW.doctor_id IS DISTINCT FROM OLD.doctor_id THEN
    RAISE EXCEPTION 'session_has_linked_discount' USING ERRCODE = 'P0001';
  END IF;
  IF COALESCE(NEW.cost, 0) + 0.005 < v_sum THEN
    RAISE EXCEPTION 'session_cost_below_discount:%', v_sum USING ERRCODE = 'P0001';
  END IF;
  RETURN NEW;
END $$;

ALTER FUNCTION public.ledger_sessions_linked_adjustments_guard() OWNER TO postgres;
REVOKE ALL ON FUNCTION public.ledger_sessions_linked_adjustments_guard() FROM PUBLIC, anon, authenticated;

DROP TRIGGER IF EXISTS trg_session_linked_adjustments_guard ON public.ledger_sessions;
CREATE TRIGGER trg_session_linked_adjustments_guard
  BEFORE UPDATE OF cost, status, currency, patient_id, doctor_id ON public.ledger_sessions
  FOR EACH ROW EXECUTE FUNCTION public.ledger_sessions_linked_adjustments_guard();

COMMIT;
