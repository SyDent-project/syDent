-- ════════════════════════════════════════════════════════════════════
-- Migration 313 — قالبُ تذكير الحجز المؤكّد
-- Date: 2 January 2027 | Idempotent: yes | Applied via Supabase MCP (rollback-tested first)
--
-- WHY: طلبُ المالك 2/1/2027 («ساويها متل الباقي»): زرُّ 📱 على طلب حجزٍ صار موعداً يرسل «تذكير: موعدكم المؤكّد يوم …» وهو نصٌّ ثابتٌ
--      بالكود. القاعدة (M178): كلُّ نصٍّ يصل المريض قالبٌ يُعدَّل من الإعدادات.
-- WHAT: clinic_settings.whatsapp_booking_reminder_template (text · ≤ 2000).
--       NULL = الافتراضي (مرآة بايت-بايت: settings.html · appt-booking.js). الإعداداتُ تحفظ NULL حين يطابق النصُّ الافتراضي.
-- EFFECT: additive · one nullable column · no data change · policies, triggers and functions unchanged.
-- ROLLBACK: ALTER TABLE public.clinic_settings DROP COLUMN IF EXISTS whatsapp_booking_reminder_template;
-- ════════════════════════════════════════════════════════════════════
ALTER TABLE public.clinic_settings
  ADD COLUMN IF NOT EXISTS whatsapp_booking_reminder_template text;

ALTER TABLE public.clinic_settings DROP CONSTRAINT IF EXISTS clinic_settings_whatsapp_booking_reminder_len;
ALTER TABLE public.clinic_settings ADD CONSTRAINT clinic_settings_whatsapp_booking_reminder_len
  CHECK (whatsapp_booking_reminder_template IS NULL OR char_length(whatsapp_booking_reminder_template) <= 2000);

COMMENT ON COLUMN public.clinic_settings.whatsapp_booking_reminder_template IS 'قالبُ تذكير الحجز المؤكّد من «طلبات الحجز» ({patient_name} {patient_first_name} {clinic_name} {clinic_phone} {doctor_name} {day_of_week} {date} {time}). NULL = الافتراضي. M313.';
