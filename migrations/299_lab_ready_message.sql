-- ════════════════════════════════════════════════════════════════════
-- Migration 299 — رسالةُ «عملك جاهز» لمريض المخبر
-- Date: 27 December 2026 | Idempotent: yes | Applied via Supabase MCP (rollback-tested first)
--
-- WHY: طلبُ المالك 27/12/2026: حين يجهز تاجُ المريض أو جسرُه يُرسَل له واتساب بأنه جاهز، ومعه رابطُ بوابته ليحجز موعداً —
--      ونصُّها قالبٌ يُعدَّل من الإعدادات كباقي رسائل المريض (M178).
-- WHAT: ١) clinic_settings.whatsapp_lab_ready_template (text) — NULL = الافتراضي (مرآة: settings.html · lab-ready.js).
--       ٢) lab_orders.ready_notified_at (timestamptz) — متى أُبلغ المريض بهذه الجاهزية؛ عرضيٌّ، لا يدخل أي حساب.
--       ٣) تريغر: متى فرغ تاريخُ الاستلام (إعادة · مرحلةٌ تالية · رجوعٌ عن الخطوة) يفرغ معه تاريخُ التبليغ — جاهزيةٌ جديدة، تبليغٌ جديد.
--          اسمُه بعد trg_lab_orders_stage_cycle أبجدياً: يرى تاريخَ الاستلام بعد أن يضبطه.
--       ٤) patient_messages.kind يقبل 'lab_ready' (سجلُّ المراسلات).
-- EFFECT: additive · two nullable columns · one BEFORE UPDATE trigger · CHECK widened. No money column, no policy change.
-- ROLLBACK:
--   DROP TRIGGER IF EXISTS trg_lab_orders_zz_ready_notified ON public.lab_orders; DROP FUNCTION IF EXISTS public._lab_orders_ready_notified();
--   ALTER TABLE public.lab_orders DROP COLUMN IF EXISTS ready_notified_at;
--   ALTER TABLE public.clinic_settings DROP COLUMN IF EXISTS whatsapp_lab_ready_template;
--   (وقيدُ kind يعود لنصّ M180 بعد تحويل صفوف 'lab_ready' إلى 'other')
-- ════════════════════════════════════════════════════════════════════

BEGIN;

ALTER TABLE public.clinic_settings ADD COLUMN IF NOT EXISTS whatsapp_lab_ready_template text;
COMMENT ON COLUMN public.clinic_settings.whatsapp_lab_ready_template IS 'قالبُ رسالة جاهزية عمل المخبر ({patient_name} {patient_first_name} {clinic_name} {clinic_phone} {lab_work} {lab_step} {portal_link} {day_of_week} {date} {time}). NULL = الافتراضي. M299.';

ALTER TABLE public.lab_orders ADD COLUMN IF NOT EXISTS ready_notified_at timestamptz;
COMMENT ON COLUMN public.lab_orders.ready_notified_at IS 'M299: متى فُتح واتساب بإبلاغ المريض أن العمل جاهز (الجاهزيةُ الحالية). يفرغ مع date_received. عرضيٌّ: لا يدخل أي حساب مالي.';

CREATE OR REPLACE FUNCTION public._lab_orders_ready_notified() RETURNS trigger
LANGUAGE plpgsql SET search_path = public AS $function$
BEGIN
  IF NEW.date_received IS NULL THEN NEW.ready_notified_at := NULL; END IF;
  RETURN NEW;
END;
$function$;
REVOKE ALL ON FUNCTION public._lab_orders_ready_notified() FROM PUBLIC, anon, authenticated;

DROP TRIGGER IF EXISTS trg_lab_orders_zz_ready_notified ON public.lab_orders;
CREATE TRIGGER trg_lab_orders_zz_ready_notified BEFORE UPDATE ON public.lab_orders
  FOR EACH ROW WHEN (NEW.ready_notified_at IS NOT NULL)
  EXECUTE FUNCTION public._lab_orders_ready_notified();

ALTER TABLE public.patient_messages DROP CONSTRAINT IF EXISTS patient_messages_kind_check;
ALTER TABLE public.patient_messages ADD CONSTRAINT patient_messages_kind_check
  CHECK (kind = ANY (ARRAY['prescription','instructions','plan','installment','recall','birthday','review','referral','free','other','intake','portal','lab_ready']));

COMMIT;
