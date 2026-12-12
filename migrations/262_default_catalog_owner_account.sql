-- ═════════════════════════════════════════════════════════════════════════════
-- Migration 262 — الكتالوج الافتراضي = علاجاتُ حساب د. أيهم غنيم (بلا أسعار)
-- Date: 12 December 2026 | Idempotent: yes | Applied via Supabase MCP (rollback-tested first)
--
-- WHY: the owner (12/12) asked that the treatments he arranged in his own account (ayhamgho@gmail.com)
-- become the defaults every account gets — on sign-up and through «استعادة الافتراضي» — with all
-- prices 0 («خلي الاسعار 0»), «حشوة املغم» removed, and «الصاق جسر» under «تعويضات ثابتة».
--
-- WHAT: handle_new_doctor() re-created (same signature, SECURITY DEFINER, search_path=public):
--   · «حشوة املغم» (treated) dropped from the seed
--   · «معالجة لبية» → «معالجة لبية امامية» · «حشوة عصب» → «معالجة لبية ضواحك» (keys unchanged)
--   · new «معالجة لبية ارحاء» (custom_1797065783502) after the premolars, and «الصاق جسر»
--     (custom_1797092825110 · prosthodontics · applies to a bridge · shows on an extracted tooth)
--     after the bridges — fields copied from his account, prices 0
--   · material (M256) seeded explicitly: تاج خزف على معدن pfm · تاج زركون zirconia · جسر pfm ·
--     جسر (زركون) zirconia · تاج ستانلس ستيل metal (as in his account)
--   · gap-free sort_order 1..41. treatments.html CLINIC_CATALOG carries the same 41 rows in the same
--     release (check-catalog-parity, now including material).
--   Existing accounts are NOT touched (no delete / rename): «استعادة الافتراضي» only adds what a clinic
--   is missing, so older accounts gain the two new rows and keep their own names and amalgam row.
--
-- EFFECT: no schema / RPC / policy change · no financial path.
-- ROLLBACK: re-run the handle_new_doctor section of 236_drop_default_prep_treatment.sql.
-- ═════════════════════════════════════════════════════════════════════════════

BEGIN;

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

  -- زرع الكتالوج المرجعي (41 علاجاً · كل الأسعار 0 · M262: كتالوجُ حساب د. أيهم غنيم)
  -- CATALOG-PARITY-START
  INSERT INTO public.treatments
    (doctor_id, treatment_key, name, label, fill, stroke, price, builtin, needs_lab,
     target_part, category, sort_order, post_extraction, is_favorite, is_active, layman_name, dentition_scope, denture_svc, root_post, pulpotomy, material)
  VALUES
    (NEW.id, 'custom_1781292854422', 'حشوة كومبوزت', 'ح', '#0f6b99', '#0b4b6b', 0, false, false, 'crown', 'restorative', 1, false, true, true, 'حشوة تجميلية', 'all', NULL, NULL, NULL, NULL),
    (NEW.id, 'root-canal', 'معالجة لبية امامية', 'ق', '#a78bfa', '#7c5cbf', 0, true, false, 'root', 'endodontics', 2, false, true, true, 'سحب عصب', 'all', NULL, NULL, NULL, NULL),
    (NEW.id, 'custom_1784310641369', 'معالجة لبية ضواحك', 'ح', '#ff4d6a', '#b3364a', 0, false, false, 'root', 'endodontics', 3, false, true, true, '', 'all', NULL, NULL, NULL, NULL),
    (NEW.id, 'custom_1797065783502', 'معالجة لبية ارحاء', 'ح', '#ff4d6a', '#b3364a', 0, false, false, 'root', 'endodontics', 4, false, false, true, '', 'all', NULL, NULL, NULL, NULL),
    (NEW.id, 'custom_1783204794478', 'اعادة معالجة', 'ا', '#00f2a1', '#00a971', 0, false, false, 'root', 'endodontics', 5, false, true, true, '', 'all', NULL, NULL, NULL, NULL),
    (NEW.id, 'custom_1783255139568', 'وتد فايبر', 'و', '#999999', '#6b6b6b', 0, false, false, 'root', 'endodontics', 6, false, true, true, '', 'all', NULL, 'fiber', NULL, NULL),
    (NEW.id, 'crown', 'تاج خزف على معدن', 'ت', '#ff6b00', '#b34b00', 0, true, true, 'crown_full', 'prosthodontics', 7, false, true, true, 'تاج خزف', 'all', NULL, NULL, NULL, 'pfm'),
    (NEW.id, 'custom_1784821896689', 'تاج زركون', 'ت', '#e5e5f4', '#a0a0ab', 0, false, true, 'crown_full', 'prosthodontics', 8, false, true, true, 'تاج زركونيا', 'all', NULL, NULL, NULL, 'zirconia'),
    (NEW.id, 'bridge', 'جسر', 'ج', '#dc2626', '#991b1b', 0, true, true, 'bridge', 'prosthodontics', 9, false, true, true, '', 'all', NULL, NULL, NULL, 'pfm'),
    (NEW.id, 'custom_1784316215415', 'جسر (زركون)', 'ج', '#c44dff', '#8936b3', 0, false, true, 'bridge', 'prosth_cosmetic', 10, false, true, true, '', 'all', NULL, NULL, NULL, 'zirconia'),
    (NEW.id, 'custom_1797092825110', 'الصاق جسر', 'ا', '#0284c7', '#0ea5e9', 0, false, false, 'bridge', 'prosthodontics', 11, true, false, true, '', 'all', NULL, NULL, NULL, NULL),
    (NEW.id, 'extracted', 'قلع', '✕', '#ef5350', '#c62828', 0, true, false, 'extraction', 'surgical', 12, false, true, true, '', 'all', NULL, NULL, NULL, NULL),
    (NEW.id, 'implant', 'زراعة', 'ز', '#b5e0ff', '#7f9db3', 0, true, true, 'implant', 'implantology', 13, false, false, true, '', 'all', NULL, NULL, NULL, NULL),
    (NEW.id, 'socket-graft', 'طعم عظمي (حفاظ سنخ)', 'ط', '#f97316', '#c2410c', 0, false, false, 'whole', 'surgical', 14, true, false, true, '', 'all', NULL, NULL, NULL, NULL),
    (NEW.id, 'socket-dressing', 'ضماد سنخ', 'ض', '#fbbf24', '#b45309', 0, false, false, 'whole', 'surgical', 15, true, false, true, '', 'all', NULL, NULL, NULL, NULL),
    (NEW.id, 'ortho-fixed', 'تقويم ثابت', '⚓', '#f25100', '#a93900', 0, false, true, 'arch', 'orthodontics', 16, false, false, true, '', 'all', NULL, NULL, NULL, NULL),
    (NEW.id, 'ortho-removable', 'تقويم متحرك', '⚙', '#22d3ee', '#0e90a8', 0, false, true, 'arch', 'orthodontics', 17, false, false, true, '', 'all', NULL, NULL, NULL, NULL),
    (NEW.id, 'ortho-retainer', 'مثبّت تقويم', 'ث', '#5eead4', '#2bb3a3', 0, false, true, 'arch', 'orthodontics', 18, false, false, true, '', 'all', NULL, NULL, NULL, NULL),
    (NEW.id, 'cleaning', 'تنظيف', 'ن', '#06b6d4', '#0a809a', 0, false, false, 'mouth', 'preventive', 19, false, false, true, '', 'all', NULL, NULL, NULL, NULL),
    (NEW.id, 'consult', 'استشارة', 'س', '#fb923c', '#c2691f', 0, false, false, 'mouth', 'diagnostic', 20, false, false, true, '', 'all', NULL, NULL, NULL, NULL),
    (NEW.id, 'xray', 'أشعة', 'أ', '#a3a3a3', '#6b6b6b', 0, false, false, 'whole', 'diagnostic', 21, false, false, true, '', 'all', NULL, NULL, NULL, NULL),
    (NEW.id, 'whitening', 'تبييض', 'ب', '#84cc16', '#5a9410', 0, false, false, 'arch', 'cosmetic', 22, false, false, true, '', 'all', NULL, NULL, NULL, NULL),
    (NEW.id, 'perio-scaling', 'تقليح', 'ت', '#f2f200', '#a9a900', 0, false, false, 'mouth', 'periodontics', 23, false, false, true, '', 'all', NULL, NULL, NULL, NULL),
    (NEW.id, 'pedo-spacer', 'حافظ مسافة', 'م', '#d946ef', '#86198f', 0, false, true, 'arch', 'pediatric', 24, false, false, true, '', 'all', NULL, NULL, NULL, NULL),
    (NEW.id, 'pedo-pulpotomy', 'بتر لب', 'ب', '#f472b6', '#be185d', 0, false, false, 'whole', 'pediatric', 25, false, false, true, 'علاج عصب السن اللبني', 'primary', NULL, NULL, true, NULL),
    (NEW.id, 'pedo-pulpectomy', 'استئصال لب لبني', 'ا', '#be185d', '#831843', 0, false, false, 'root', 'pediatric', 26, false, false, true, 'سحب عصب السن اللبني', 'primary', NULL, NULL, NULL, NULL),
    (NEW.id, 'pedo-ssc', 'تاج ستانلس ستيل', 'ت', '#94a3b8', '#475569', 0, false, false, 'crown_full', 'pediatric', 27, false, false, true, 'تاج معدني جاهز', 'primary', NULL, NULL, NULL, 'metal'),
    (NEW.id, 'fissure-sealant', 'سادّ شقوق', 'س', '#2563eb', '#1e40af', 0, false, false, 'crown', 'preventive', 28, false, false, true, 'طبقة حماية من التسوّس', 'all', NULL, NULL, NULL, NULL),
    (NEW.id, 'fluoride', 'تطبيق فلورايد', 'ف', '#0ea5e9', '#0369a1', 0, false, false, 'mouth', 'preventive', 29, false, false, true, '', 'all', NULL, NULL, NULL, NULL),
    (NEW.id, 'denture-full', 'جهاز متحرك كامل', 'ك', '#e11d74', '#9d174d', 0, false, true, 'denture_full', 'prosth_removable', 30, false, false, true, 'طقم أسنان كامل', 'permanent', NULL, NULL, NULL, NULL),
    (NEW.id, 'denture-partial-acrylic', 'جهاز متحرك جزئي (أكريل)', 'ج', '#f4728f', '#be123c', 0, false, true, 'denture_partial', 'prosth_removable', 31, false, false, true, 'طقم أسنان جزئي', 'permanent', NULL, NULL, NULL, NULL),
    (NEW.id, 'denture-partial-metal', 'جهاز متحرك جزئي (هيكل معدني)', 'ج', '#9aa8bd', '#56657b', 0, false, true, 'denture_partial', 'prosth_removable', 32, false, false, true, 'طقم أسنان جزئي بهيكل معدني', 'permanent', NULL, NULL, NULL, NULL),
    (NEW.id, 'denture-partial-flex', 'جهاز متحرك جزئي (مرن)', 'ج', '#b45309', '#78350f', 0, false, true, 'denture_partial', 'prosth_removable', 33, false, false, true, 'طقم أسنان جزئي مرن', 'permanent', NULL, NULL, NULL, NULL),
    (NEW.id, 'denture-reline-chair', 'تبطين جهاز (بالعيادة)', 'ط', '#f9a8d4', '#be185d', 0, false, false, 'arch', 'prosth_removable', 34, false, false, true, 'تعديل قاعدة الطقم لتثبت أكثر', 'permanent', 'service', NULL, NULL, NULL),
    (NEW.id, 'denture-reline-lab', 'تبطين جهاز (مخبري)', 'ط', '#f472b6', '#9d174d', 0, false, true, 'arch', 'prosth_removable', 35, false, false, true, 'تجديد قاعدة الطقم بالمخبر', 'permanent', 'service', NULL, NULL, NULL),
    (NEW.id, 'denture-repair', 'إصلاح كسر جهاز', 'ص', '#e2607a', '#9f1239', 0, false, true, 'arch', 'prosth_removable', 36, false, false, true, 'إصلاح كسر بالطقم', 'permanent', 'service', NULL, NULL, NULL),
    (NEW.id, 'denture-tooth-replace', 'تبديل سن مكسور بالجهاز', 'س', '#fda4af', '#be123c', 0, false, true, 'arch', 'prosth_removable', 37, false, false, true, 'تبديل سن مكسور بالطقم', 'permanent', 'service', NULL, NULL, NULL),
    (NEW.id, 'denture-add-tooth', 'إضافة سن لجهاز جزئي', '+', '#e879f9', '#86198f', 0, false, true, 'arch', 'prosth_removable', 38, false, false, true, 'إضافة سن للطقم الجزئي', 'permanent', 'add', NULL, NULL, NULL),
    (NEW.id, 'denture-clasp', 'إضافة أو إصلاح ضمة', 'ض', '#94a3b8', '#475569', 0, false, true, 'arch', 'prosth_removable', 39, false, false, true, 'إضافة أو إصلاح مشبك الطقم', 'permanent', 'service', NULL, NULL, NULL),
    (NEW.id, 'denture-adjust', 'تعديل جهاز', 'ع', '#fbcfe8', '#be185d', 0, false, false, 'arch', 'prosth_removable', 40, false, false, true, 'تعديل الطقم لإزالة نقاط الضغط', 'permanent', 'service', NULL, NULL, NULL),
    (NEW.id, 'post-screw', 'وتد برغي', 'ب', '#e0b23a', '#8a6914', 0, false, false, 'root', 'endodontics', 41, false, true, true, 'وتد معدني', 'all', NULL, 'screw', NULL, NULL)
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
