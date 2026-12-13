-- ════════════════════════════════════════════════════════════════════════════
-- M268 — شكل المطبوعات (حجم الشعار · لون الترويسة · علامة مائية) — 12/12/2026
-- ════════════════════════════════════════════════════════════════════════════
-- M261 وضع شعار العيادة وعنوانها بترويسة المطبوعات بشكلٍ واحد ثابت. هنا يختار الطبيب ثلاثة أشياء فقط:
--   • logo_size : 's' | 'm' | 'l'            (الغياب = 'm' — شكل اليوم حرفياً)
--   • accent    : '#rrggbb' (ست خانات صغيرة)  (الغياب = أخضر SyDent — شكل اليوم حرفياً)
--   • watermark : true | false                (الغياب = false)
-- عمودٌ واحد jsonb على clinic_settings بقيدٍ يحصر المفاتيح والقيم: القيمة تدخل style المطبوعات، فلا يُقبل
-- إلا شكلٌ معروف. NULL (كل الصفوف اليوم) = لا تغيير على أي ورقة.
--
-- صفر تغيير على RLS: العمود يرث سياسات clinic_settings. قابلة للإعادة.
-- الرجوع:
--   ALTER TABLE public.clinic_settings DROP CONSTRAINT IF EXISTS clinic_settings_print_style_chk;
--   ALTER TABLE public.clinic_settings DROP COLUMN IF EXISTS print_style;
-- ════════════════════════════════════════════════════════════════════════════

BEGIN;

ALTER TABLE public.clinic_settings ADD COLUMN IF NOT EXISTS print_style jsonb;

ALTER TABLE public.clinic_settings DROP CONSTRAINT IF EXISTS clinic_settings_print_style_chk;
ALTER TABLE public.clinic_settings ADD CONSTRAINT clinic_settings_print_style_chk CHECK (
  print_style IS NULL OR (
    jsonb_typeof(print_style) = 'object'
    AND (print_style - 'logo_size' - 'accent' - 'watermark') = '{}'::jsonb
    AND (NOT print_style ? 'logo_size' OR (jsonb_typeof(print_style->'logo_size') = 'string' AND print_style->>'logo_size' IN ('s', 'm', 'l')))
    AND (NOT print_style ? 'accent'    OR (jsonb_typeof(print_style->'accent') = 'string' AND print_style->>'accent' ~ '^#[0-9a-f]{6}$'))
    AND (NOT print_style ? 'watermark' OR jsonb_typeof(print_style->'watermark') = 'boolean')
  )
);

COMMIT;
