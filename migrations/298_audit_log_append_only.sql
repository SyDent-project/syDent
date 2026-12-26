-- ════════════════════════════════════════════════════════════════════
-- Migration 298 — سجلُّ النشاطات للإضافة والأرشفة فقط
-- Date: 27 December 2026 | Idempotent: yes | Applied via Supabase MCP (rollback-tested first)
--
-- WHY: طلبُ المالك 27/12/2026 («ضيف» قفل السجل): العيادةُ كلُّها بحسابٍ واحد، فمن يحمل جلستَها كان يستطيع من خارج الواجهة
--      أن يعدّل سطراً بالسجل أو يحذفه — وسجلٌّ يُمحى ليس دليلاً.
-- WHAT: ١) حسابُ العيادة (authenticated): قراءةٌ وإضافةٌ وأرشفةٌ (is_archived · archived_at) لا غير — لا تعديلَ لأي عمودٍ آخر ولا حذف.
--       ٢) anon: لا شيء (لم يكن يقرأ شيئاً أصلاً — RLS).
--       ٣) وقتٌ بالمستقبل يُردّ إلى وقت الخادم: سطرٌ كُتب بلا اتصال يحمل ساعةَ جهازه (v1150)، وقد تكون متقدّمة.
-- EFFECT: الواجهةُ لا تتأثر (لا تحذف ولا تعدّل محتوى أصلاً). حذفُ المريض أو الموظف (SET NULL) والحسابِ كلِّه (CASCADE) يجري
--         بصلاحية مالك الجدول فيبقى كما هو؛ ودوالُّ البوابة وعدمُ الحضور التلقائي SECURITY DEFINER. سياساتُ RLS بلا تغيير.
-- ROLLBACK:
--   GRANT ALL ON TABLE public.audit_log TO anon, authenticated;
--   DROP TRIGGER IF EXISTS trg_audit_log_time ON public.audit_log; DROP FUNCTION IF EXISTS public._audit_log_time();
-- ════════════════════════════════════════════════════════════════════

BEGIN;

REVOKE ALL ON TABLE public.audit_log FROM PUBLIC, anon, authenticated;
GRANT SELECT, INSERT ON TABLE public.audit_log TO authenticated;
GRANT UPDATE (is_archived, archived_at) ON TABLE public.audit_log TO authenticated;

CREATE OR REPLACE FUNCTION public._audit_log_time() RETURNS trigger
LANGUAGE plpgsql SET search_path = public AS $function$
BEGIN
  IF NEW.created_at > now() THEN NEW.created_at := now(); END IF;
  RETURN NEW;
END;
$function$;
REVOKE ALL ON FUNCTION public._audit_log_time() FROM PUBLIC, anon, authenticated;

-- الاسمُ يسبق trg_detect_audit_alerts أبجدياً: قاعدةُ «5 تعديلات اليوم» ترى الوقتَ المصحَّح
DROP TRIGGER IF EXISTS trg_audit_log_time ON public.audit_log;
CREATE TRIGGER trg_audit_log_time BEFORE INSERT ON public.audit_log
  FOR EACH ROW EXECUTE FUNCTION public._audit_log_time();

COMMENT ON TABLE public.audit_log IS 'سجلُّ النشاطات — M298: حسابُ العيادة يضيف ويؤرشف فقط؛ لا تعديلَ لمحتوى سطرٍ ولا حذف.';

COMMIT;
