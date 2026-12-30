-- ════════════════════════════════════════════════════════════════════
-- Migration 306 — قالبُ «استكمال طلب»: سطرُ الصورة وسطرُ باقي البيانات يظهر كلٌّ منهما حين يلزم فقط
-- Date: 30 December 2026 | Idempotent: yes | Applied via Supabase MCP (rollback-tested first)
--
-- WHY: طلبُ المالك 30/12/2026 («عدّلو انت»). بذرةُ M305 تذكر دائماً «صورة البطاقة النقابية: سجّل الدخول… وارفعها»
--      حتى لو كان الناقصُ الرقمَ النقابي وحده، وتذكر «أي بيانات أخرى» حتى لو كان الناقصُ الصورةَ وحدها.
-- WHAT: نصٌّ جديد للقالب: سطرُ الصورة يحمل {login_url} وسطرُ الباقي يحمل {other_missing} — والواجهةُ
--       (waIncompleteLink بـadmin-wa.js) تملأ كلاً منهما حين يلزم فقط وتُسقط السطرَ الذي بقي متغيّرُه بلا قيمة
--       (كعُرف أسطر الدعم). يُبدَّل النصُّ **فقط إن كان ما زال بذرةَ M305 حرفياً**: نصٌّ عدّله المشرف لا يُمسّ.
-- EFFECT: one row at most (body + variables). No schema change.
-- ROLLBACK: re-run the INSERT values of migrations/305 as an UPDATE of body/variables for code 'wa_incomplete'.
-- ════════════════════════════════════════════════════════════════════

BEGIN;

UPDATE public.notification_templates
   SET body =
  E'مرحباً {name}،\n\n' ||
  E'شكراً لتسجيلك في SyDent 🦷\n\n' ||
  E'لإكمال مراجعة طلبك ينقصنا:\n' ||
  E'{missing}\n\n' ||
  E'📷 صورة البطاقة النقابية: سجّل الدخول بحسابك من {login_url} وارفعها من صفحة طلبك.\n' ||
  E'✍️ {other_missing}: أرسلها بالرد على هذه الرسالة.\n\n' ||
  E'للاستفسار: {support_phone}',
       variables = '[
    {"key":"name","desc":"اسم المتقدّم"},
    {"key":"missing","desc":"ما ينقص الطلب — سطرٌ لكل بند"},
    {"key":"login_url","desc":"رابط الموقع — يُملأ إن كانت الصورة ناقصة، وإلا يُحذف سطرُه"},
    {"key":"other_missing","desc":"الناقص غير الصورة — إن لم يوجد يُحذف سطرُه"},
    {"key":"support_phone","desc":"رقم الدعم الفني لـ SyDent"},
    {"key":"support_email","desc":"إيميل الدعم الفني لـ SyDent"}
  ]'::jsonb
 WHERE code = 'wa_incomplete'
   AND body =
  E'مرحباً {name}،\n\n' ||
  E'شكراً لتسجيلك في SyDent 🦷\n\n' ||
  E'لإكمال مراجعة طلبك ينقصنا:\n' ||
  E'{missing}\n\n' ||
  E'📷 صورة البطاقة النقابية: سجّل الدخول بحسابك من {login_url} وارفعها من صفحة طلبك.\n' ||
  E'✍️ أي بيانات أخرى: أرسلها بالرد على هذه الرسالة.\n\n' ||
  E'للاستفسار: {support_phone}';

COMMIT;
