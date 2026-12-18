-- ═══════════════════════════════════════════════════════════════════════
-- M277 (18/12/2026) — موعدٌ يصير «مكتمل» اليوم ⇒ يُختم خروجُه (dismissed_at) إن كان فارغاً
--
-- بلاغُ المالك (17/12/2026، رمال بالحاج): «خرج» ← نافذةُ الإكمال ← «تأكيد» ⇒ العلاجُ اكتمل والموعدُ
-- «مكتمل»، لكن بادجُ «✅ خرج» لم يظهر باللوحة. السجلّ: PATCH status='completed' وصل (18:05:07)، ثم تُركت
-- الصفحةُ بعد ثانية — وختمُ الخروج كان آخرَ خطوةٍ بعد إعادة التحميل وفحص المواد فلم يُرسَل أبداً.
-- ومساران آخران يكملان بلا ختمٍ أصلاً: زرُّ «إكمال الموعد + كل العلاجات» بنافذة الموعد، وحفظُ «مكتمل»
-- من بطاقة المريض. الإصلاحُ بالعميل يكتب الختمَ مع الحالة نفسها؛ وهذه القاعدةُ شبكةُ الأمان لكل مسار
-- (الطابورُ الأوفلاين وأيُّ مسارٍ لاحق).
--
-- القاعدة (BEFORE INSERT OR UPDATE OF status):
--   الحالةُ الجديدة 'completed' · وكانت قبلها غيرَها (أو صفٌّ جديد) · الموعدُ غيرُ مخطّط ·
--   تاريخُه اليومُ بتوقيت دمشق · dismissed_at فارغ   ⇒   dismissed_at = now().
--   • موعدٌ أُكمل لاحقاً عن يومٍ مضى لا يُختم: وقتٌ مخترع ليس خروجاً (الحالةُ «مكتمل» تكفي لـ«حضر»).
--   • ختمٌ موجود لا يُمسّ · موعدٌ مكتمل أصلاً لا يُعاد ختمه (مسحُ الختم يدوياً بالنقر المزدوج يبقى كما هو).
--
-- Rollback:
--   DROP TRIGGER IF EXISTS trg_appt_completed_dismissed ON public.appointments;
--   DROP FUNCTION IF EXISTS public.appt_completed_stamp_dismissed();
-- ═══════════════════════════════════════════════════════════════════════

BEGIN;

CREATE OR REPLACE FUNCTION public.appt_completed_stamp_dismissed()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = public
AS $$
BEGIN
  IF NEW.status = 'completed'
     AND (TG_OP = 'INSERT' OR OLD.status IS DISTINCT FROM 'completed')
     AND NEW.is_planned IS NOT TRUE
     AND NEW.dismissed_at IS NULL
     AND NEW.date = (now() AT TIME ZONE 'Asia/Damascus')::date THEN
    NEW.dismissed_at := now();
  END IF;
  RETURN NEW;
END $$;

COMMENT ON FUNCTION public.appt_completed_stamp_dismissed() IS
  'M277: موعدُ اليوم يصير مكتملاً بلا ختم خروج ⇒ dismissed_at = now() (بادج «✅ خرج» لا يضيع إن تُركت الصفحة).';

DROP TRIGGER IF EXISTS trg_appt_completed_dismissed ON public.appointments;
CREATE TRIGGER trg_appt_completed_dismissed
  BEFORE INSERT OR UPDATE OF status ON public.appointments
  FOR EACH ROW EXECUTE FUNCTION public.appt_completed_stamp_dismissed();

REVOKE ALL ON FUNCTION public.appt_completed_stamp_dismissed() FROM PUBLIC, anon, authenticated;

COMMIT;
