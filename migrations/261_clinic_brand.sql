-- ════════════════════════════════════════════════════════════════════════════
-- M261 — شعار العيادة وعنوانها (هوية العيادة · 12/12/2026)
-- ════════════════════════════════════════════════════════════════════════════
-- طلبُ المالك بعد مقارنة صفحة الإعدادات بمنافس: «هوية العيادة» اسمٌ وحده — لا شعار ولا عنوان.
--
--   • clinic_settings.clinic_address  — سطرُ العنوان الذي يُطبع بترويسة المطبوعات (حتى 200 حرف).
--   • clinic_settings.clinic_logo_at  — علامةُ «يوجد شعار، وهذا تاريخ آخر تغيير». صفُّ الإعدادات يُقرأ بكل
--     صفحة (select *)، فالصورة نفسها لا تسكن فيه: العلامةُ وحدها تكفي كي يعرف المتصفح هل نسختُه
--     المحفوظة من الشعار ما زالت صالحة، بلا طلبٍ إضافي.
--   • clinic_logos — صفٌّ واحد لكل عيادة: الشعار data URL مصغَّراً بالمتصفح (≤320px).
--     القيدُ يقبل PNG/JPEG/WebP بترميز base64 وحده وبحدٍّ للطول — لا SVG ولا أي نصٍّ آخر، فالقيمة
--     تُحقن كما هي في src صورةٍ بالمطبوعات. RLS: المالك وحده + حارسُ الاشتراك كباقي الجداول.
--
-- إضافية وقابلة للإعادة. لا تغيير على سياسات clinic_settings (clinic_settings_owner_all تغطي العمودين).
-- الرجوع:
--   DROP TABLE IF EXISTS public.clinic_logos;
--   ALTER TABLE public.clinic_settings DROP CONSTRAINT IF EXISTS clinic_settings_clinic_address_chk;
--   ALTER TABLE public.clinic_settings DROP COLUMN IF EXISTS clinic_address, DROP COLUMN IF EXISTS clinic_logo_at;
-- ════════════════════════════════════════════════════════════════════════════

BEGIN;

ALTER TABLE public.clinic_settings
  ADD COLUMN IF NOT EXISTS clinic_address TEXT,
  ADD COLUMN IF NOT EXISTS clinic_logo_at TIMESTAMPTZ;

ALTER TABLE public.clinic_settings DROP CONSTRAINT IF EXISTS clinic_settings_clinic_address_chk;
ALTER TABLE public.clinic_settings ADD CONSTRAINT clinic_settings_clinic_address_chk
  CHECK (clinic_address IS NULL OR char_length(clinic_address) <= 200);

COMMENT ON COLUMN public.clinic_settings.clinic_address IS 'M261: clinic address line printed in the header of patient printouts (≤200 chars).';
COMMENT ON COLUMN public.clinic_settings.clinic_logo_at IS 'M261: set when the clinic has a logo (row in clinic_logos); changes on every logo change so browsers know their cached copy is stale.';

CREATE TABLE IF NOT EXISTS public.clinic_logos (
  owner_id   UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  data       TEXT NOT NULL,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  CONSTRAINT clinic_logos_data_chk CHECK (
    char_length(data) <= 160000
    AND data ~ '^data:image/(png|jpeg|webp);base64,[A-Za-z0-9+/]+=*$'
  )
);

COMMENT ON TABLE public.clinic_logos IS 'M261: one logo per clinic as a small raster data URL (resized in the browser). Kept out of clinic_settings because that row is read on every page.';

ALTER TABLE public.clinic_logos ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS clinic_logos_owner_all ON public.clinic_logos;
CREATE POLICY clinic_logos_owner_all ON public.clinic_logos
  USING (owner_id = (SELECT auth.uid()))
  WITH CHECK (owner_id = (SELECT auth.uid()));
SELECT public._sub_guard_table('public.clinic_logos');

REVOKE ALL ON TABLE public.clinic_logos FROM PUBLIC;
REVOKE ALL ON TABLE public.clinic_logos FROM anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.clinic_logos TO authenticated;
GRANT ALL ON TABLE public.clinic_logos TO service_role;

COMMIT;
