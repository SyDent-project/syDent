-- ════════════════════════════════════════════════════════════════════
-- Migration 305 — قالبُ واتساب «طلب استكمال بيانات التسجيل» سادسُ قوالب المنصة
-- Date: 30 December 2026 | Idempotent: yes | Applied via Supabase MCP (rollback-tested first)
--
-- WHY: مراجعةُ ما بعد النشر (docs/SIGNUP_VERIFICATION.md — قرارُ المالك 30/12/2026 «طبّق توصياتك»). الطلبُ الناقص إن رُفض
--      عَلِق صاحبُه: حسابُه يُحظر ورقمُه وبريدُه محجوزان فلا يسجّل من جديد. الطريقُ الصحيح أن يبقى الطلبُ «جديداً»
--      ويُبلَّغ صاحبُه بما ينقص — زرٌّ على الطلب الناقص بلوحة المشرف يفتح واتساب برسالةٍ جاهزة. نصُّها قالبٌ
--      يعدّله المشرف كباقي رسائل المنصة (قاعدة المالك: نصوصُ الرسائل بالإعدادات لا بالكود).
-- WHAT: ١) notification_templates_code_check يقبل 'wa_incomplete' مع الخمسة القائمة.
--       ٢) بذرةُ القالب (مرآتها FALLBACK_TEMPLATES.wa_incomplete بـadmin-wa.js حرفياً). ON CONFLICT DO NOTHING:
--          نصٌّ عدّله المشرف لا يُدهس. sort_order 45: قبل «رفض طلب» (50).
-- EFFECT: additive · one row · five existing templates untouched · policies unchanged.
-- ROLLBACK:
--   DELETE FROM public.notification_templates WHERE code = 'wa_incomplete';
--   ALTER TABLE public.notification_templates DROP CONSTRAINT IF EXISTS notification_templates_code_check;
--   ALTER TABLE public.notification_templates ADD CONSTRAINT notification_templates_code_check
--     CHECK (code IN ('wa_reminder','wa_welcome','wa_suspended','wa_renewed','wa_rejected'));
-- ════════════════════════════════════════════════════════════════════

BEGIN;

ALTER TABLE public.notification_templates DROP CONSTRAINT IF EXISTS notification_templates_code_check;
ALTER TABLE public.notification_templates ADD CONSTRAINT notification_templates_code_check
  CHECK (code IN ('wa_reminder','wa_welcome','wa_suspended','wa_renewed','wa_rejected','wa_incomplete'));

INSERT INTO public.notification_templates
  (code, channel, title_ar, description, body, variables, sort_order)
VALUES (
  'wa_incomplete',
  'whatsapp',
  'طلب استكمال بيانات التسجيل',
  'يُفتح من زر «اطلب استكماله» على طلبٍ جديد ناقص. {missing} = ما ينقص الطلب (سطرٌ لكل بند).',
  E'مرحباً {name}،\n\n' ||
  E'شكراً لتسجيلك في SyDent 🦷\n\n' ||
  E'لإكمال مراجعة طلبك ينقصنا:\n' ||
  E'{missing}\n\n' ||
  E'📷 صورة البطاقة النقابية: سجّل الدخول بحسابك من {login_url} وارفعها من صفحة طلبك.\n' ||
  E'✍️ أي بيانات أخرى: أرسلها بالرد على هذه الرسالة.\n\n' ||
  E'للاستفسار: {support_phone}',
  '[
    {"key":"name","desc":"اسم المتقدّم"},
    {"key":"missing","desc":"ما ينقص الطلب — سطرٌ لكل بند"},
    {"key":"login_url","desc":"رابط الموقع"},
    {"key":"support_phone","desc":"رقم الدعم الفني لـ SyDent"},
    {"key":"support_email","desc":"إيميل الدعم الفني لـ SyDent"}
  ]'::jsonb,
  45
) ON CONFLICT (code) DO NOTHING;

COMMIT;

-- VERIFY:
-- 1) SELECT code, is_active, sort_order FROM public.notification_templates ORDER BY sort_order;   -- 6 rows, wa_incomplete at 45
-- 2) SELECT count(*) FROM public.notification_templates WHERE code <> 'wa_incomplete';            -- 5 (untouched)
