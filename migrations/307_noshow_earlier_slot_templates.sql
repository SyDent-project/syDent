-- ════════════════════════════════════════════════════════════════════
-- Migration 307 — قالبا «الغياب عن الموعد» و«الموعد الأبكر»
-- Date: 30 December 2026 | Idempotent: yes | Applied via Supabase MCP (rollback-tested first)
--
-- WHY: بلاغُ المالك 30/12/2026 بصورة: رسالةُ من لم يحضر («متابعة المرضى» ← «غابوا») نصٌّ ثابتٌ بالكود لا قالبَ له بالإعدادات،
--      ومثلُها رسالةُ «تحرّر لدينا موعد أبكر» بقائمة الانتظار. القاعدة (M178): كلُّ نصٍّ يصل المريض قالبٌ يُعدَّل.
-- WHAT: clinic_settings.whatsapp_noshow_template · clinic_settings.whatsapp_earlier_slot_template (text · ≤ 2000).
--       NULL = الافتراضي (مرآة: settings.html · patients.html · appt-wa.js). الإعداداتُ تحفظ NULL حين يطابق النصُّ الافتراضي.
-- EFFECT: additive · two nullable columns · no data change · policies, triggers and functions unchanged.
-- ROLLBACK: ALTER TABLE public.clinic_settings DROP COLUMN IF EXISTS whatsapp_noshow_template,
--                                              DROP COLUMN IF EXISTS whatsapp_earlier_slot_template;
-- ════════════════════════════════════════════════════════════════════
ALTER TABLE public.clinic_settings
  ADD COLUMN IF NOT EXISTS whatsapp_noshow_template text,
  ADD COLUMN IF NOT EXISTS whatsapp_earlier_slot_template text;

ALTER TABLE public.clinic_settings DROP CONSTRAINT IF EXISTS clinic_settings_whatsapp_noshow_len;
ALTER TABLE public.clinic_settings ADD CONSTRAINT clinic_settings_whatsapp_noshow_len
  CHECK (whatsapp_noshow_template IS NULL OR char_length(whatsapp_noshow_template) <= 2000);
ALTER TABLE public.clinic_settings DROP CONSTRAINT IF EXISTS clinic_settings_whatsapp_earlier_slot_len;
ALTER TABLE public.clinic_settings ADD CONSTRAINT clinic_settings_whatsapp_earlier_slot_len
  CHECK (whatsapp_earlier_slot_template IS NULL OR char_length(whatsapp_earlier_slot_template) <= 2000);

COMMENT ON COLUMN public.clinic_settings.whatsapp_noshow_template IS 'قالبُ رسالة من غاب عن موعده أو أُلغي بلا بديل ({patient_name} {patient_first_name} {clinic_name} {clinic_phone} {appt_outcome} {last_date} {booking_link}). NULL = الافتراضي. M307.';
COMMENT ON COLUMN public.clinic_settings.whatsapp_earlier_slot_template IS 'قالبُ عرض موعدٍ أبكر على قائمة الانتظار ({patient_name} {patient_first_name} {clinic_name} {clinic_phone} {doctor_name} {day_of_week} {date} {time}). NULL = الافتراضي. M307.';
