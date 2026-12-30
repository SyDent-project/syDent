-- ════════════════════════════════════════════════════════════════════
-- Migration 302 — قالبُ واتساب «رفض طلب التسجيل» خامسُ قوالب المنصة
-- Date: 30 December 2026 | Idempotent: yes | Applied via Supabase MCP (rollback-tested first)
--
-- WHY: الجولة ٢ من التحقق من المسجِّلين (طلبُ المالك 29/12/2026 — docs/SIGNUP_VERIFICATION.md): رفضُ الطلب صار بسببٍ
--      جاهز («ليس طبيب أسنان» …)، وبعده زرٌّ يُبلغ المتقدّم عبر واتساب. نصُّ الرسالة قالبٌ يعدّله المشرف كباقي
--      رسائل المنصة (قاعدة المالك: نصوصُ الرسائل بالإعدادات لا بالكود).
-- WHAT: ١) notification_templates_code_check يقبل 'wa_rejected' مع الأربعة القائمة.
--       ٢) بذرةُ القالب (مرآتها FALLBACK_TEMPLATES.wa_rejected بـadmin-wa.js حرفياً). ON CONFLICT DO NOTHING:
--          نصٌّ عدّله المشرف لا يُدهس.
-- EFFECT: additive · one row · four existing templates untouched · policies unchanged.
-- ROLLBACK:
--   DELETE FROM public.notification_templates WHERE code = 'wa_rejected';
--   ALTER TABLE public.notification_templates DROP CONSTRAINT IF EXISTS notification_templates_code_check;
--   ALTER TABLE public.notification_templates ADD CONSTRAINT notification_templates_code_check
--     CHECK (code IN ('wa_reminder','wa_welcome','wa_suspended','wa_renewed'));
-- ════════════════════════════════════════════════════════════════════

BEGIN;

ALTER TABLE public.notification_templates DROP CONSTRAINT IF EXISTS notification_templates_code_check;
ALTER TABLE public.notification_templates ADD CONSTRAINT notification_templates_code_check
  CHECK (code IN ('wa_reminder','wa_welcome','wa_suspended','wa_renewed','wa_rejected'));

INSERT INTO public.notification_templates
  (code, channel, title_ar, description, body, variables, sort_order)
VALUES (
  'wa_rejected',
  'whatsapp',
  'إشعار رفض طلب التسجيل',
  'يُفتح من نافذة رفض الطلب بعد الرفض. {reason} = السبب المختار بالنافذة.',
  E'مرحباً {name}،\n\n' ||
  E'شكراً لاهتمامك بـ SyDent 🦷\n\n' ||
  E'نعتذر، لم يُقبل طلب التسجيل:\n' ||
  E'{reason}\n\n' ||
  E'للاستفسار: {support_phone}',
  '[
    {"key":"name","desc":"اسم المتقدّم"},
    {"key":"reason","desc":"سبب الرفض المختار بنافذة الرفض"},
    {"key":"support_phone","desc":"رقم الدعم الفني لـ SyDent"},
    {"key":"support_email","desc":"إيميل الدعم الفني لـ SyDent"}
  ]'::jsonb,
  50
) ON CONFLICT (code) DO NOTHING;

COMMIT;

-- ════════════════════════════════════════════════════════════════════
-- VERIFICATION (run AFTER apply)
-- ════════════════════════════════════════════════════════════════════
-- 1) SELECT code, is_active, sort_order FROM public.notification_templates ORDER BY sort_order;   -- 5 rows, wa_rejected last (50)
-- 2) SELECT count(*) FROM public.notification_templates WHERE code <> 'wa_rejected';             -- 4 (untouched)
