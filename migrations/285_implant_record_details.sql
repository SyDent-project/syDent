-- ═══════════════════════════════════════════════════════════════════════
-- M285 (20/12/2026) — الزرع ج4-أ: سجلُّ الزرعة الموسّع + لوت خدمة الموقع
--
-- قرارُ المالك (20/12/2026): توسيعُ سجل الزرعة أولُ ج4 («طبق توصياتك» ثم «ابدا») — بطاقةُ الزرعة للمريض وربطُ اللوت بالمخزون
-- وتقريرُ الزرعات (ج4-ب/ج/د) تقرأ هذه الحقول. (الرقم 284 محجوزٌ لـPR #410 الموازي.)
--
-- (1) implant_log — كلُّها اختيارية:
--     torque_ncm   عزمُ الإدخال عند الوضع (Ncm · 0 < … ≤ 150)
--     isq_place    ISQ عند الوضع (1–100) · isq_uncover ISQ عند الكشف/قبل التحميل (1–100)
--     bone_type    نوعُ العظم D1–D4 (Misch)
--     timing       توقيتُ الزرع بعد القلع: immediate · early · delayed
--     stage_mode   one (مشكّل لثة فوراً) · two (زرعةٌ مدفونة تُكشف لاحقاً)
-- (2) ledger_sessions.implant_lot — رقمُ تشغيلة مادة الخدمة (طعم · غشاء · دعامة…) على جلسة الموقع، أو على جلسة سنِّ
--     «طعم عظمي (حفاظ سنخ)» — الشرطُ نفسُه الذي يحمل implant_mat (M282). ≤ 60 حرفاً.
--
-- لا تغييرَ على بيانات قائمة ولا على دوال. Rollback:
--   ALTER TABLE ledger_sessions DROP CONSTRAINT IF EXISTS ledger_sessions_implant_lot_valid, DROP COLUMN IF EXISTS implant_lot;
--   ALTER TABLE implant_log DROP CONSTRAINT IF EXISTS implant_log_details_valid, DROP COLUMN IF EXISTS stage_mode, DROP COLUMN IF EXISTS timing,
--     DROP COLUMN IF EXISTS bone_type, DROP COLUMN IF EXISTS isq_uncover, DROP COLUMN IF EXISTS isq_place, DROP COLUMN IF EXISTS torque_ncm;
-- ═══════════════════════════════════════════════════════════════════════

BEGIN;

ALTER TABLE public.implant_log ADD COLUMN IF NOT EXISTS torque_ncm numeric;
ALTER TABLE public.implant_log ADD COLUMN IF NOT EXISTS isq_place smallint;
ALTER TABLE public.implant_log ADD COLUMN IF NOT EXISTS isq_uncover smallint;
ALTER TABLE public.implant_log ADD COLUMN IF NOT EXISTS bone_type text;
ALTER TABLE public.implant_log ADD COLUMN IF NOT EXISTS timing text;
ALTER TABLE public.implant_log ADD COLUMN IF NOT EXISTS stage_mode text;
ALTER TABLE public.implant_log DROP CONSTRAINT IF EXISTS implant_log_details_valid;
ALTER TABLE public.implant_log ADD CONSTRAINT implant_log_details_valid
  CHECK ((torque_ncm IS NULL OR (torque_ncm > 0 AND torque_ncm <= 150))
         AND (isq_place IS NULL OR (isq_place >= 1 AND isq_place <= 100))
         AND (isq_uncover IS NULL OR (isq_uncover >= 1 AND isq_uncover <= 100))
         AND (bone_type IS NULL OR bone_type = ANY (ARRAY['D1', 'D2', 'D3', 'D4']))
         AND (timing IS NULL OR timing = ANY (ARRAY['immediate', 'early', 'delayed']))
         AND (stage_mode IS NULL OR stage_mode = ANY (ARRAY['one', 'two'])));

ALTER TABLE public.ledger_sessions ADD COLUMN IF NOT EXISTS implant_lot text;
ALTER TABLE public.ledger_sessions DROP CONSTRAINT IF EXISTS ledger_sessions_implant_lot_valid;
ALTER TABLE public.ledger_sessions ADD CONSTRAINT ledger_sessions_implant_lot_valid
  CHECK (implant_lot IS NULL
         OR (char_length(implant_lot) BETWEEN 1 AND 60
             AND (implant_site IS NOT NULL
                  OR (tooth_num IS NOT NULL AND treatment_key IS NOT NULL AND treatment_key = 'socket-graft'))));

COMMIT;
