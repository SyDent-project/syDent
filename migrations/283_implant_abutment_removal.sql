-- ═══════════════════════════════════════════════════════════════════════
-- M283 (20/12/2026) — الزرع ج3: «دعامة على زرعة» + سببُ إزالة الزرعة وتاريخُها
--
-- طلبُ المالك (20/12/2026): «ازا كل شي تمام ابدا ب ج٣» — خطةُ ج3 المعتمدة 19/12: الدعامة · فشلُ الزرعة وإزالتُها بسبب.
--
-- (1) treatments.implant_svc يقبل 'abutment' — «دعامة على زرعة» خدمةُ موقعٍ كالتاج (علاجُ فكٍّ موسوم، صفرُ كتابةٍ على المخطط).
-- (2) ledger_sessions.implant_mat يقبل لجلسة الموقع أنواعَ الدعامة (abut_stock · abut_custom · abut_tibase · abut_multiunit ·
--     abut_temp) مع أنواع الطعم والغشاء؛ شطرُ «طعم عظمي (حفاظ سنخ)» (M282) حرفياً كما هو.
-- (3) implant_log: removed_at (تاريخُ الإزالة) · removal_reason (قائمةٌ مغلقة) · removal_note (نصٌّ قصير لـ«سبب آخر»).
--     السجلُّ نفسُه يبقى (الشركة · المقاس · Lot) فيُقرأ تاريخُ الزرعة الفاشلة بملف الزرع وبتقرير ج4. لا سببَ ولا ملاحظةَ بلا تاريخ.
-- (4) handle_new_doctor: الكتالوج 47 ← 48 («دعامة على زرعة»، سعرُها 0). الحساباتُ القائمة تأخذها بـ«استعادة الافتراضي»
--     (قرارُ المالك 19/12/2026) — لا إدراجَ تلقائياً. الدالةُ منسوخةٌ من تعريفها الحي (md5 7325bd6101bbaa4c1340f0c654edc15c = M281)
--     ثم: سطرُ التعليق + صفٌّ واحد.
--
-- Rollback: migrations/281_implant_site_services.sql (الدالة) و282 (قيدُ implant_mat) ثم:
--   ALTER TABLE implant_log DROP CONSTRAINT IF EXISTS implant_log_removal_valid, DROP COLUMN IF EXISTS removal_note,
--     DROP COLUMN IF EXISTS removal_reason, DROP COLUMN IF EXISTS removed_at;
--   وقيدُ treatments_implant_svc_check بقائمة M281 (بعد التأكد أن لا علاجَ موسوماً abutment).
-- ═══════════════════════════════════════════════════════════════════════

BEGIN;

ALTER TABLE public.treatments DROP CONSTRAINT IF EXISTS treatments_implant_svc_check;
ALTER TABLE public.treatments ADD CONSTRAINT treatments_implant_svc_check
  CHECK (implant_svc IS NULL OR (implant_svc = ANY (ARRAY['graft', 'membrane', 'sinus', 'soft', 'crown', 'abutment', 'other'])
         AND target_part = 'arch' AND denture_svc IS NULL AND bridge_svc IS NULL));

ALTER TABLE public.ledger_sessions DROP CONSTRAINT IF EXISTS ledger_sessions_implant_mat_valid;
ALTER TABLE public.ledger_sessions ADD CONSTRAINT ledger_sessions_implant_mat_valid
  CHECK (implant_mat IS NULL
         OR (implant_site IS NOT NULL
             AND implant_mat = ANY (ARRAY['autograft', 'allograft', 'xenograft', 'alloplast', 'resorbable', 'nonresorbable',
                                          'abut_stock', 'abut_custom', 'abut_tibase', 'abut_multiunit', 'abut_temp']))
         OR (implant_site IS NULL AND tooth_num IS NOT NULL AND treatment_key IS NOT NULL AND treatment_key = 'socket-graft'
             AND implant_mat = ANY (ARRAY['autograft', 'allograft', 'xenograft', 'alloplast'])));

ALTER TABLE public.implant_log ADD COLUMN IF NOT EXISTS removed_at date;
ALTER TABLE public.implant_log ADD COLUMN IF NOT EXISTS removal_reason text;
ALTER TABLE public.implant_log ADD COLUMN IF NOT EXISTS removal_note text;
ALTER TABLE public.implant_log DROP CONSTRAINT IF EXISTS implant_log_removal_valid;
ALTER TABLE public.implant_log ADD CONSTRAINT implant_log_removal_valid
  CHECK ((removal_reason IS NULL OR removal_reason = ANY (ARRAY['no_osseo', 'periimplantitis', 'fracture', 'position', 'pain', 'patient', 'other']))
         AND (removal_note IS NULL OR char_length(removal_note) <= 200)
         AND (removed_at IS NOT NULL OR (removal_reason IS NULL AND removal_note IS NULL)));

CREATE OR REPLACE FUNCTION public.handle_new_doctor()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
BEGIN
  -- إنشاء صف الدكتور
  INSERT INTO public.doctors (id, email, name)
  VALUES (
    NEW.id,
    NEW.email,
    COALESCE(NEW.raw_user_meta_data->>'name', '')
  )
  ON CONFLICT (id) DO NOTHING;

  -- زرع الكتالوج المرجعي (48 علاجاً · كل الأسعار 0 · M262: كتالوجُ حساب د. أيهم غنيم · M266: «الصاق جسر» خدمةٌ على جسر · M281: خدماتُ موقع الزرع الست · M283: «دعامة على زرعة»)
  -- CATALOG-PARITY-START
  INSERT INTO public.treatments
    (doctor_id, treatment_key, name, label, fill, stroke, price, builtin, needs_lab,
     target_part, category, sort_order, post_extraction, is_favorite, is_active, layman_name, dentition_scope, denture_svc, root_post, pulpotomy, material, bridge_svc, implant_svc)
  VALUES
    (NEW.id, 'custom_1781292854422', 'حشوة كومبوزت', 'ح', '#0f6b99', '#0b4b6b', 0, false, false, 'crown', 'restorative', 1, false, true, true, 'حشوة تجميلية', 'all', NULL, NULL, NULL, NULL, NULL, NULL),
    (NEW.id, 'root-canal', 'معالجة لبية امامية', 'ق', '#a78bfa', '#7c5cbf', 0, true, false, 'root', 'endodontics', 2, false, true, true, 'سحب عصب', 'all', NULL, NULL, NULL, NULL, NULL, NULL),
    (NEW.id, 'custom_1784310641369', 'معالجة لبية ضواحك', 'ح', '#ff4d6a', '#b3364a', 0, false, false, 'root', 'endodontics', 3, false, true, true, '', 'all', NULL, NULL, NULL, NULL, NULL, NULL),
    (NEW.id, 'custom_1797065783502', 'معالجة لبية ارحاء', 'ح', '#ff4d6a', '#b3364a', 0, false, false, 'root', 'endodontics', 4, false, false, true, '', 'all', NULL, NULL, NULL, NULL, NULL, NULL),
    (NEW.id, 'custom_1783204794478', 'اعادة معالجة', 'ا', '#00f2a1', '#00a971', 0, false, false, 'root', 'endodontics', 5, false, true, true, '', 'all', NULL, NULL, NULL, NULL, NULL, NULL),
    (NEW.id, 'custom_1783255139568', 'وتد فايبر', 'و', '#999999', '#6b6b6b', 0, false, false, 'root', 'endodontics', 6, false, true, true, '', 'all', NULL, 'fiber', NULL, NULL, NULL, NULL),
    (NEW.id, 'crown', 'تاج خزف على معدن', 'ت', '#ff6b00', '#b34b00', 0, true, true, 'crown_full', 'prosthodontics', 7, false, true, true, 'تاج خزف', 'all', NULL, NULL, NULL, 'pfm', NULL, NULL),
    (NEW.id, 'custom_1784821896689', 'تاج زركون', 'ت', '#e5e5f4', '#a0a0ab', 0, false, true, 'crown_full', 'prosthodontics', 8, false, true, true, 'تاج زركونيا', 'all', NULL, NULL, NULL, 'zirconia', NULL, NULL),
    (NEW.id, 'bridge', 'جسر', 'ج', '#dc2626', '#991b1b', 0, true, true, 'bridge', 'prosthodontics', 9, false, true, true, '', 'all', NULL, NULL, NULL, 'pfm', NULL, NULL),
    (NEW.id, 'custom_1784316215415', 'جسر (زركون)', 'ج', '#c44dff', '#8936b3', 0, false, true, 'bridge', 'prosth_cosmetic', 10, false, true, true, '', 'all', NULL, NULL, NULL, 'zirconia', NULL, NULL),
    (NEW.id, 'custom_1797092825110', 'الصاق جسر', 'ا', '#0284c7', '#0ea5e9', 0, false, false, 'arch', 'prosthodontics', 11, false, false, true, '', 'all', NULL, NULL, NULL, NULL, true, NULL),
    (NEW.id, 'extracted', 'قلع', '✕', '#ef5350', '#c62828', 0, true, false, 'extraction', 'surgical', 12, false, true, true, '', 'all', NULL, NULL, NULL, NULL, NULL, NULL),
    (NEW.id, 'implant', 'زراعة', 'ز', '#b5e0ff', '#7f9db3', 0, true, true, 'implant', 'implantology', 13, false, false, true, '', 'all', NULL, NULL, NULL, NULL, NULL, NULL),
    (NEW.id, 'socket-graft', 'طعم عظمي (حفاظ سنخ)', 'ط', '#f97316', '#c2410c', 0, false, false, 'whole', 'surgical', 14, true, false, true, '', 'all', NULL, NULL, NULL, NULL, NULL, NULL),
    (NEW.id, 'socket-dressing', 'ضماد سنخ', 'ض', '#fbbf24', '#b45309', 0, false, false, 'whole', 'surgical', 15, true, false, true, '', 'all', NULL, NULL, NULL, NULL, NULL, NULL),
    (NEW.id, 'ortho-fixed', 'تقويم ثابت', '⚓', '#f25100', '#a93900', 0, false, true, 'arch', 'orthodontics', 16, false, false, true, '', 'all', NULL, NULL, NULL, NULL, NULL, NULL),
    (NEW.id, 'ortho-removable', 'تقويم متحرك', '⚙', '#22d3ee', '#0e90a8', 0, false, true, 'arch', 'orthodontics', 17, false, false, true, '', 'all', NULL, NULL, NULL, NULL, NULL, NULL),
    (NEW.id, 'ortho-retainer', 'مثبّت تقويم', 'ث', '#5eead4', '#2bb3a3', 0, false, true, 'arch', 'orthodontics', 18, false, false, true, '', 'all', NULL, NULL, NULL, NULL, NULL, NULL),
    (NEW.id, 'cleaning', 'تنظيف', 'ن', '#06b6d4', '#0a809a', 0, false, false, 'mouth', 'preventive', 19, false, false, true, '', 'all', NULL, NULL, NULL, NULL, NULL, NULL),
    (NEW.id, 'consult', 'استشارة', 'س', '#fb923c', '#c2691f', 0, false, false, 'mouth', 'diagnostic', 20, false, false, true, '', 'all', NULL, NULL, NULL, NULL, NULL, NULL),
    (NEW.id, 'xray', 'أشعة', 'أ', '#a3a3a3', '#6b6b6b', 0, false, false, 'whole', 'diagnostic', 21, false, false, true, '', 'all', NULL, NULL, NULL, NULL, NULL, NULL),
    (NEW.id, 'whitening', 'تبييض', 'ب', '#84cc16', '#5a9410', 0, false, false, 'arch', 'cosmetic', 22, false, false, true, '', 'all', NULL, NULL, NULL, NULL, NULL, NULL),
    (NEW.id, 'perio-scaling', 'تقليح', 'ت', '#f2f200', '#a9a900', 0, false, false, 'mouth', 'periodontics', 23, false, false, true, '', 'all', NULL, NULL, NULL, NULL, NULL, NULL),
    (NEW.id, 'pedo-spacer', 'حافظ مسافة', 'م', '#d946ef', '#86198f', 0, false, true, 'arch', 'pediatric', 24, false, false, true, '', 'all', NULL, NULL, NULL, NULL, NULL, NULL),
    (NEW.id, 'pedo-pulpotomy', 'بتر لب', 'ب', '#f472b6', '#be185d', 0, false, false, 'whole', 'pediatric', 25, false, false, true, 'علاج عصب السن اللبني', 'primary', NULL, NULL, true, NULL, NULL, NULL),
    (NEW.id, 'pedo-pulpectomy', 'استئصال لب لبني', 'ا', '#be185d', '#831843', 0, false, false, 'root', 'pediatric', 26, false, false, true, 'سحب عصب السن اللبني', 'primary', NULL, NULL, NULL, NULL, NULL, NULL),
    (NEW.id, 'pedo-ssc', 'تاج ستانلس ستيل', 'ت', '#94a3b8', '#475569', 0, false, false, 'crown_full', 'pediatric', 27, false, false, true, 'تاج معدني جاهز', 'primary', NULL, NULL, NULL, 'metal', NULL, NULL),
    (NEW.id, 'fissure-sealant', 'سادّ شقوق', 'س', '#2563eb', '#1e40af', 0, false, false, 'crown', 'preventive', 28, false, false, true, 'طبقة حماية من التسوّس', 'all', NULL, NULL, NULL, NULL, NULL, NULL),
    (NEW.id, 'fluoride', 'تطبيق فلورايد', 'ف', '#0ea5e9', '#0369a1', 0, false, false, 'mouth', 'preventive', 29, false, false, true, '', 'all', NULL, NULL, NULL, NULL, NULL, NULL),
    (NEW.id, 'denture-full', 'جهاز متحرك كامل', 'ك', '#e11d74', '#9d174d', 0, false, true, 'denture_full', 'prosth_removable', 30, false, false, true, 'طقم أسنان كامل', 'permanent', NULL, NULL, NULL, NULL, NULL, NULL),
    (NEW.id, 'denture-partial-acrylic', 'جهاز متحرك جزئي (أكريل)', 'ج', '#f4728f', '#be123c', 0, false, true, 'denture_partial', 'prosth_removable', 31, false, false, true, 'طقم أسنان جزئي', 'permanent', NULL, NULL, NULL, NULL, NULL, NULL),
    (NEW.id, 'denture-partial-metal', 'جهاز متحرك جزئي (هيكل معدني)', 'ج', '#9aa8bd', '#56657b', 0, false, true, 'denture_partial', 'prosth_removable', 32, false, false, true, 'طقم أسنان جزئي بهيكل معدني', 'permanent', NULL, NULL, NULL, NULL, NULL, NULL),
    (NEW.id, 'denture-partial-flex', 'جهاز متحرك جزئي (مرن)', 'ج', '#b45309', '#78350f', 0, false, true, 'denture_partial', 'prosth_removable', 33, false, false, true, 'طقم أسنان جزئي مرن', 'permanent', NULL, NULL, NULL, NULL, NULL, NULL),
    (NEW.id, 'denture-reline-chair', 'تبطين جهاز (بالعيادة)', 'ط', '#f9a8d4', '#be185d', 0, false, false, 'arch', 'prosth_removable', 34, false, false, true, 'تعديل قاعدة الطقم لتثبت أكثر', 'permanent', 'service', NULL, NULL, NULL, NULL, NULL),
    (NEW.id, 'denture-reline-lab', 'تبطين جهاز (مخبري)', 'ط', '#f472b6', '#9d174d', 0, false, true, 'arch', 'prosth_removable', 35, false, false, true, 'تجديد قاعدة الطقم بالمخبر', 'permanent', 'service', NULL, NULL, NULL, NULL, NULL),
    (NEW.id, 'denture-repair', 'إصلاح كسر جهاز', 'ص', '#e2607a', '#9f1239', 0, false, true, 'arch', 'prosth_removable', 36, false, false, true, 'إصلاح كسر بالطقم', 'permanent', 'service', NULL, NULL, NULL, NULL, NULL),
    (NEW.id, 'denture-tooth-replace', 'تبديل سن مكسور بالجهاز', 'س', '#fda4af', '#be123c', 0, false, true, 'arch', 'prosth_removable', 37, false, false, true, 'تبديل سن مكسور بالطقم', 'permanent', 'service', NULL, NULL, NULL, NULL, NULL),
    (NEW.id, 'denture-add-tooth', 'إضافة سن لجهاز جزئي', '+', '#e879f9', '#86198f', 0, false, true, 'arch', 'prosth_removable', 38, false, false, true, 'إضافة سن للطقم الجزئي', 'permanent', 'add', NULL, NULL, NULL, NULL, NULL),
    (NEW.id, 'denture-clasp', 'إضافة أو إصلاح ضمة', 'ض', '#94a3b8', '#475569', 0, false, true, 'arch', 'prosth_removable', 39, false, false, true, 'إضافة أو إصلاح مشبك الطقم', 'permanent', 'service', NULL, NULL, NULL, NULL, NULL),
    (NEW.id, 'denture-adjust', 'تعديل جهاز', 'ع', '#fbcfe8', '#be185d', 0, false, false, 'arch', 'prosth_removable', 40, false, false, true, 'تعديل الطقم لإزالة نقاط الضغط', 'permanent', 'service', NULL, NULL, NULL, NULL, NULL),
    (NEW.id, 'post-screw', 'وتد برغي', 'ب', '#e0b23a', '#8a6914', 0, false, false, 'root', 'endodontics', 41, false, true, true, 'وتد معدني', 'all', NULL, 'screw', NULL, NULL, NULL, NULL),
    (NEW.id, 'implant-crown', 'تاج على زرعة', 'ت', '#38bdf8', '#0369a1', 0, false, true, 'arch', 'implantology', 42, false, false, true, 'تاج فوق الزرعة', 'permanent', NULL, NULL, NULL, NULL, NULL, 'crown'),
    (NEW.id, 'implant-bone-graft', 'طعم عظمي (موقع زرعة)', 'ط', '#ea580c', '#9a3412', 0, false, false, 'arch', 'implantology', 43, false, false, true, 'إضافة عظم لمكان الزرعة', 'permanent', NULL, NULL, NULL, NULL, NULL, 'graft'),
    (NEW.id, 'implant-membrane', 'غشاء (موقع زرعة)', 'غ', '#14b8a6', '#0f766e', 0, false, false, 'arch', 'implantology', 44, false, false, true, 'غشاء يحمي الطعم العظمي', 'permanent', NULL, NULL, NULL, NULL, NULL, 'membrane'),
    (NEW.id, 'sinus-lift-open', 'رفع جيب مفتوح', 'ر', '#8b5cf6', '#5b21b6', 0, false, false, 'arch', 'implantology', 45, false, false, true, 'رفع الجيب الفكي', 'permanent', NULL, NULL, NULL, NULL, NULL, 'sinus'),
    (NEW.id, 'sinus-lift-closed', 'رفع جيب مغلق', 'ر', '#a78bfa', '#6d28d9', 0, false, false, 'arch', 'implantology', 46, false, false, true, 'رفع الجيب الفكي', 'permanent', NULL, NULL, NULL, NULL, NULL, 'sinus'),
    (NEW.id, 'implant-soft-graft', 'طعم لثوي (موقع زرعة)', 'ل', '#fb7185', '#be123c', 0, false, false, 'arch', 'implantology', 47, false, false, true, 'طعم لثة حول الزرعة', 'permanent', NULL, NULL, NULL, NULL, NULL, 'soft'),
    (NEW.id, 'implant-abutment', 'دعامة على زرعة', 'د', '#94a3b8', '#475569', 0, false, false, 'arch', 'implantology', 48, false, false, true, 'القطعة التي تصل الزرعة بالتاج', 'permanent', NULL, NULL, NULL, NULL, NULL, 'abutment')
  ON CONFLICT (doctor_id, treatment_key) DO NOTHING;
  -- CATALOG-PARITY-END

  RETURN NEW;
EXCEPTION WHEN OTHERS THEN
  -- نسجّل الخطأ لكن لا نمنع التسجيل
  RAISE WARNING 'handle_new_doctor error: %', SQLERRM;
  RETURN NEW;
END;
$function$;

COMMIT;
