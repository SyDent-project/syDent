-- ════════════════════════════════════════════════════════════════════════════
-- M267 — شعار العيادة وعنوانها على صفحتَي المريض العامّتين (البوابة · الاستمارة) — 12/12/2026
-- ════════════════════════════════════════════════════════════════════════════
-- M261 أضاف الشعار والعنوان للمطبوعات. المريض يفتح بوابته واستمارته من هاتفه، وهناك تُعرَّف العيادة
-- باسمها ورقمها فقط. هذان بابان صغيران يعيدان العنوان والشعار لصاحب رابطٍ صالح:
--
--   • portal_brand(p_token)  — بوّابتُه بوّابةُ portal_info حرفياً: شكل التوكن · صفّ البوابة مع مريضه ·
--     العيادة مفتوحة (_intake_clinic_open). كما portal_info يعيد اسم العيادة ورقمها لرابطٍ موقوف أو منتهٍ،
--     يعيد هذا عنوانها وشعارها (هويةٌ معلنة لا بيانات مريض).
--   • intake_brand(p_token)  — بوّابتُه بوّابةُ intake_info: شكل التوكن · صفّ الاستمارة مع مريضها · العيادة مفتوحة.
--   • الصفحتان لا تحفظان شيئاً بمتصفح المريض غير مفتاح الثيم (قاعدةٌ قائمة يحرسها prove-portal)، فالشعار
--     يُطلب بكل فتح — بابٌ ثانويّ لا يؤخّر الصفحة، والصورة مصغَّرة (≤160000 حرف، غالباً أقلّ بكثير).
--   • _clinic_brand داخلية: لا تُنفَّذ من anon ولا authenticated.
--
-- صفر تغيير على portal_info / intake_info وعلى أي جدول. قابلة للإعادة.
-- الرجوع:
--   DROP FUNCTION IF EXISTS public.portal_brand(text);
--   DROP FUNCTION IF EXISTS public.intake_brand(text);
--   DROP FUNCTION IF EXISTS public._clinic_brand(uuid);
-- ════════════════════════════════════════════════════════════════════════════

BEGIN;

CREATE OR REPLACE FUNCTION public._clinic_brand(p_owner uuid)
RETURNS jsonb
LANGUAGE sql STABLE SECURITY DEFINER
SET search_path TO 'public'
AS $fn$
  SELECT jsonb_build_object(
    'clinic_address', cs.clinic_address,
    'logo', CASE WHEN cs.clinic_logo_at IS NULL THEN NULL
                 ELSE (SELECT l.data FROM public.clinic_logos l WHERE l.owner_id = p_owner) END)
  FROM public.clinic_settings cs
  WHERE cs.owner_id = p_owner;
$fn$;

CREATE OR REPLACE FUNCTION public.portal_brand(p_token text)
RETURNS jsonb
LANGUAGE plpgsql STABLE SECURITY DEFINER
SET search_path TO 'public'
AS $fn$
DECLARE v_owner uuid;
BEGIN
  IF p_token IS NULL OR p_token !~ '^[0-9a-f]{64}$' THEN RETURN NULL; END IF;
  SELECT pp.owner_id INTO v_owner
    FROM public.patient_portals pp
    JOIN public.patients p ON p.id = pp.patient_id AND p.doctor_id = pp.owner_id
   WHERE pp.token = p_token LIMIT 1;
  IF NOT FOUND THEN RETURN NULL; END IF;
  IF NOT public._intake_clinic_open(v_owner) THEN RETURN NULL; END IF;
  RETURN public._clinic_brand(v_owner);
END; $fn$;

CREATE OR REPLACE FUNCTION public.intake_brand(p_token text)
RETURNS jsonb
LANGUAGE plpgsql STABLE SECURITY DEFINER
SET search_path TO 'public'
AS $fn$
DECLARE v_owner uuid;
BEGIN
  IF p_token IS NULL OR p_token !~ '^[0-9a-f]{64}$' THEN RETURN NULL; END IF;
  SELECT i.owner_id INTO v_owner
    FROM public.patient_intakes i
    JOIN public.patients p ON p.id = i.patient_id AND p.doctor_id = i.owner_id
   WHERE i.token = p_token LIMIT 1;
  IF NOT FOUND THEN RETURN NULL; END IF;
  IF NOT public._intake_clinic_open(v_owner) THEN RETURN NULL; END IF;
  RETURN public._clinic_brand(v_owner);
END; $fn$;

REVOKE ALL ON FUNCTION public._clinic_brand(uuid) FROM PUBLIC;
REVOKE ALL ON FUNCTION public._clinic_brand(uuid) FROM anon, authenticated;
REVOKE ALL ON FUNCTION public.portal_brand(text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.portal_brand(text) TO anon, authenticated, service_role;
REVOKE ALL ON FUNCTION public.intake_brand(text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.intake_brand(text) TO anon, authenticated, service_role;

COMMIT;
