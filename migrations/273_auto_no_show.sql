-- ═══════════════════════════════════════════════════════════════════════
-- M273 (17/12/2026) — موعدٌ مضى يومُه بلا وصول ⇒ «عدم حضور» تلقائياً
--
-- قرارُ المالك (16/12/2026): «ازا مرق يوم الموعد يعني تخطت الساعة ١٢ نص الليل والموعد ما تسجل وصل
-- وجلس وخرج المفروض تلقائيا تتحول حالتو لعدم حضور». من مواعيد 16/12/2026 وطالع فقط — الأقدم تبقى
-- «بلا نتيجة» يحسمها بنفسه (تنبيه اللوحة «موعد مضى بلا نتيجة» يعرضها حتى تُحسم).
--
-- auto_mark_no_shows() (SECURITY DEFINER · لا يُستدعى من العميل) — كلَّ ساعة بـpg_cron:
--   موعدٌ غيرُ مخطّط · تاريخُه ≥ 2026-12-16 و< اليوم بتوقيت دمشق · بلا وصل/جلس/خرج ·
--   حالتُه ليست مكتمل/ملغى/عدم حضور/broken (الفارغة تُحسب — كـppApptBucket «بلا نتيجة»)
--   ⇒ status='no_show' + auto_no_show_at=now() + صفٌّ بسجل النشاطات («تحويل تلقائي لعدم حضور»).
--   كلَّ ساعة لا مرةً عند منتصف الليل: تشغيلٌ فائت يلحقه التالي.
--   حاضرٌ بلا خروج (وصل/جلس) لا يُمسّ — يبقى «حضر».
-- رسمُ عدم الحضور لا يُسجَّل هنا أبداً (الطبقةُ المالية لا تُمسّ): إن كان مفعّلاً بالإعدادات يظهر
--   بلوحة التحكم تنبيهُ «غاب — رسم عدم الحضور؟» والطبيبُ يطبّقه من الموعد (المسارُ القائم) أو يختار
--   «بدون رسم» ⇒ no_show_fee_waived_at.
--
-- Rollback:
--   SELECT cron.unschedule('sydent-auto-no-show');
--   DROP FUNCTION public.auto_mark_no_shows();
--   ALTER TABLE public.appointments DROP COLUMN no_show_fee_waived_at, DROP COLUMN auto_no_show_at;
-- ═══════════════════════════════════════════════════════════════════════

BEGIN;

ALTER TABLE public.appointments
  ADD COLUMN IF NOT EXISTS auto_no_show_at       timestamptz,
  ADD COLUMN IF NOT EXISTS no_show_fee_waived_at timestamptz;

COMMENT ON COLUMN public.appointments.auto_no_show_at IS
  'M273: متى حوّلته auto_mark_no_shows() إلى no_show (NULL = لم يحوَّل تلقائياً).';
COMMENT ON COLUMN public.appointments.no_show_fee_waived_at IS
  'M273: الطبيبُ اختار «بدون رسم» لعدم الحضور — يُخفي تنبيه اللوحة.';

CREATE OR REPLACE FUNCTION public.auto_mark_no_shows()
RETURNS integer
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public
AS $$
DECLARE
  v_today date := (now() AT TIME ZONE 'Asia/Damascus')::date;
  v_n     integer;
BEGIN
  WITH cand AS (
    SELECT a.id, a.status AS old_status
      FROM public.appointments a
     WHERE a.is_planned IS NOT TRUE
       AND a.doctor_id IS NOT NULL
       AND a.date IS NOT NULL
       AND a.date >= DATE '2026-12-16'
       AND a.date <  v_today
       AND (a.status IS NULL OR a.status NOT IN ('completed','cancelled','no_show','broken'))
       AND a.arrived_at IS NULL AND a.seated_at IS NULL AND a.dismissed_at IS NULL
     FOR UPDATE SKIP LOCKED
  ), hit AS (
    UPDATE public.appointments a
       SET status = 'no_show', auto_no_show_at = now()
      FROM cand
     WHERE a.id = cand.id
    RETURNING a.id, a.doctor_id, a.patient_id, a.patient_name, a.date, a.time, cand.old_status
  )
  INSERT INTO public.audit_log (owner_id, employee_name_snapshot, action_type, entity_type, entity_id,
                                patient_id, patient_name_snapshot, description, old_value, new_value)
  SELECT h.doctor_id, 'تلقائي', 'appointment.status_change', 'appointment', h.id,
         h.patient_id, h.patient_name,
         'تحويل تلقائي لعدم حضور: موعد ' || COALESCE(NULLIF(h.patient_name, ''), 'مريض')
           || ' يوم ' || to_char(h.date, 'DD/MM/YYYY') || ' — مضى يومه بلا تسجيل وصول',
         jsonb_build_object('date', h.date, 'time', h.time, 'status', h.old_status),
         jsonb_build_object('date', h.date, 'time', h.time, 'status', 'no_show', 'auto', true)
    FROM hit h;
  GET DIAGNOSTICS v_n = ROW_COUNT;
  RETURN v_n;
END; $$;

REVOKE ALL ON FUNCTION public.auto_mark_no_shows() FROM PUBLIC, anon, authenticated;

-- الجدولة: كلَّ ساعة عند الدقيقة 1 (منتصفُ ليل دمشق = 21:00 UTC ⇒ أوّلُ تشغيلٍ بعده 21:01).
-- بلا pg_cron (Postgres محلي للمثبت) تُتخطّى الجدولةُ وتبقى الدالة.
DO $do$
BEGIN
  IF EXISTS (SELECT 1 FROM pg_available_extensions WHERE name = 'pg_cron') THEN
    EXECUTE 'CREATE EXTENSION IF NOT EXISTS pg_cron WITH SCHEMA pg_catalog';
    EXECUTE $s$SELECT cron.schedule('sydent-auto-no-show', '1 * * * *', 'SELECT public.auto_mark_no_shows()')$s$;
  END IF;
END
$do$;

COMMIT;

-- أوّلُ تشغيل فوراً (مواعيدُ 16/12 التي مضى يومها):
SELECT public.auto_mark_no_shows();
