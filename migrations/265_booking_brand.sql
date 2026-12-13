-- ════════════════════════════════════════════════════════════════════════════
-- M265 — شعار العيادة وعنوانها بصفحة الحجز (book.html) — 13/12/2026
-- ════════════════════════════════════════════════════════════════════════════
-- book.html يعرض اليوم اسم العيادة وملاحظة الحجز من booking_clinic_info. هنا بابٌ مجهولٌ ثانٍ يعطيها
-- الشعار والعنوان (_clinic_brand من M263) خلف البوّابة نفسها حرفياً: يُستدعى booking_clinic_info نفسه
-- ولا يُرسل شيءٌ إلا إن أعاد صفّاً (الحساب مفعّل · الاشتراك كامل · الخطة تسمح بالحجز · الحجز مفعّل ·
-- إعدادات المواعيد سليمة). فلا تنجرف البوابتان: أي تشديدٍ لاحق على booking_clinic_info يسري هنا تلقائياً.
-- الشعار لا يُرسل إلا مع العلامة clinic_logo_at (داخل _clinic_brand).
--
-- لا جدول ولا عمود جديد. قابلة للإعادة.
-- الرجوع: DROP FUNCTION IF EXISTS public.booking_brand(uuid);
-- ════════════════════════════════════════════════════════════════════════════

BEGIN;

CREATE OR REPLACE FUNCTION public.booking_brand(p_clinic uuid)
RETURNS jsonb
LANGUAGE plpgsql STABLE SECURITY DEFINER
SET search_path TO 'public'
AS $fn$
BEGIN
  IF p_clinic IS NULL THEN RETURN NULL; END IF;
  IF NOT EXISTS (SELECT 1 FROM public.booking_clinic_info(p_clinic)) THEN RETURN NULL; END IF;
  RETURN public._clinic_brand(p_clinic);
END; $fn$;

REVOKE ALL ON FUNCTION public.booking_brand(uuid) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.booking_brand(uuid) TO anon, authenticated, service_role;

COMMIT;
