-- ════════════════════════════════════════════════════════════════════
-- Migration 294 — قالبا تأكيد الحجز والردّ على طلب الحجز
-- Date: 22 December 2026 | Idempotent: yes | Applied via Supabase MCP (rollback-tested first)
--
-- WHY: قاعدةُ المالك (10/10/2026 — M178): كلُّ نصٍّ يصل المريض قالبٌ يُعدَّل من الإعدادات. رسالةُ قبول طلب الحجز والردُّ عليه
--      كانتا ثابتتين بالكود (طلبُه 22/12/2026: «مو موجود قالب لرسالة قبول طلب حجز الموعد»).
-- WHAT: clinic_settings.whatsapp_booking_confirm_template · clinic_settings.whatsapp_booking_reply_template (text).
--       NULL = الافتراضي (مرآة بايت-بايت: settings.html · appt-booking.js). الإعداداتُ تحفظ NULL حين يطابق النصُّ الافتراضي.
-- EFFECT: additive · two nullable columns · no data change · policies, triggers and functions unchanged.
-- ROLLBACK: ALTER TABLE public.clinic_settings DROP COLUMN IF EXISTS whatsapp_booking_confirm_template,
--                                              DROP COLUMN IF EXISTS whatsapp_booking_reply_template;
-- ════════════════════════════════════════════════════════════════════
ALTER TABLE public.clinic_settings
  ADD COLUMN IF NOT EXISTS whatsapp_booking_confirm_template text,
  ADD COLUMN IF NOT EXISTS whatsapp_booking_reply_template text;

COMMENT ON COLUMN public.clinic_settings.whatsapp_booking_confirm_template IS 'قالبُ رسالة تأكيد الحجز ({patient_name} {patient_first_name} {clinic_name} {clinic_phone} {doctor_name} {day_of_week} {date} {time}). NULL = الافتراضي. M294.';
COMMENT ON COLUMN public.clinic_settings.whatsapp_booking_reply_template IS 'قالبُ الردّ على طلب الحجز ({patient_name} {patient_first_name} {clinic_name} {clinic_phone} {day_of_week} {date} {time}). NULL = الافتراضي. M294.';
