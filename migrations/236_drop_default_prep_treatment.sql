-- ═════════════════════════════════════════════════════════════════════════════════════════════
-- Migration 236 — إزالةُ علاج «تحضير» من الكتالوج الافتراضي
-- Date: 30 November 2026 | Idempotent: yes | Applied via Supabase MCP (rollback-tested first)
--
-- WHY: the owner asked (30/11) to drop the default treatment «تحضير» (custom_1784742823602). It was
-- added before follow-up sessions existed (M210); tooth preparation is now recorded as a «＋ متابعة»
-- visit of the crown / bridge session itself, so a separate catalog item is redundant.
--
-- WHAT: (1) handle_new_doctor() re-created without the «تحضير» row (catalog 41 → 40; same signature,
--       SECURITY DEFINER, search_path=public; rows after it move up one sort_order — 8…41 → 7…40,
--       as the parity guard requires a gap-free order). treatments.html CLINIC_CATALOG drops the same row in the same release (parity guard).
--       (2) the row is deleted from existing clinics — all accounts are test accounts (owner, 30/11) and
--       at writing time no teeth_status / ledger_sessions / lab_orders / template row references the key
--       (verified live: 4 catalog rows, 0 references). The DELETE is guarded by NOT EXISTS anyway.
--
-- EFFECT: no schema / RPC / policy change · no financial path (FIFO · payment_splits · realloc untouched).
--
-- ROLLBACK: re-run the handle_new_doctor section of 235_pulpotomy_chamber.sql (restores the 41-row function); the deleted catalog
--           rows come back per clinic via «استعادة الافتراضي» only if the row is re-added to CLINIC_CATALOG.
-- ═════════════════════════════════════════════════════════════════════════════════════════════

BEGIN;

-- [1] حذفُ العلاج من الحسابات الموجودة — فقط حيث لا يشير إليه أي سجل
DELETE FROM public.treatments t
 WHERE t.treatment_key = 'custom_1784742823602'
   AND NOT EXISTS (SELECT 1 FROM public.teeth_status x        WHERE x.doctor_id = t.doctor_id AND x.treatment_key = t.treatment_key)
   AND NOT EXISTS (SELECT 1 FROM public.teeth_status_history x WHERE x.doctor_id = t.doctor_id AND x.treatment_key = t.treatment_key)
   AND NOT EXISTS (SELECT 1 FROM public.ledger_sessions x     WHERE x.doctor_id = t.doctor_id AND x.treatment_key = t.treatment_key)
   AND NOT EXISTS (SELECT 1 FROM public.lab_orders x          WHERE x.doctor_id = t.doctor_id AND x.treatment_key = t.treatment_key);

-- [2] الدالة بلا «تحضير» — الكتالوج 41 → 40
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

  -- زرع الكتالوج المرجعي (40 علاجاً · كل الأسعار 0)
  -- CATALOG-PARITY-START
  INSERT INTO public.treatments
    (doctor_id, treatment_key, name, label, fill, stroke, price, builtin, needs_lab,
     target_part, category, sort_order, post_extraction, is_favorite, is_active, layman_name, dentition_scope, denture_svc, root_post, pulpotomy)
  VALUES
    (NEW.id, 'treated', 'حشوة املغم', 'ح', '#312f27', '#22211b', 0, true, false, 'crown', 'restorative', 1, false, true, true, 'حشوة معدنية', 'all', NULL, NULL, NULL),
    (NEW.id, 'custom_1781292854422', 'حشوة كومبوزت', 'ح', '#0f6b99', '#0b4b6b', 0, false, false, 'crown', 'restorative', 2, false, true, true, 'حشوة تجميلية', 'all', NULL, NULL, NULL),
    (NEW.id, 'root-canal', 'معالجة لبية', 'ق', '#a78bfa', '#7c5cbf', 0, true, false, 'root', 'endodontics', 3, false, true, true, 'سحب عصب', 'all', NULL, NULL, NULL),
    (NEW.id, 'custom_1784310641369', 'حشوة عصب', 'ح', '#ff4d6a', '#b3364a', 0, false, false, 'root', 'endodontics', 4, false, true, true, '', 'all', NULL, NULL, NULL),
    (NEW.id, 'custom_1783204794478', 'اعادة معالجة', 'ا', '#00f2a1', '#00a971', 0, false, false, 'root', 'endodontics', 5, false, true, true, '', 'all', NULL, NULL, NULL),
    (NEW.id, 'custom_1783255139568', 'وتد فايبر', 'و', '#999999', '#6b6b6b', 0, false, false, 'root', 'endodontics', 6, false, true, true, '', 'all', NULL, 'fiber', NULL),
    (NEW.id, 'crown', 'تاج خزف على معدن', 'ت', '#ff6b00', '#b34b00', 0, true, true, 'crown_full', 'prosthodontics', 7, false, true, true, 'تاج خزف', 'all', NULL, NULL, NULL),
    (NEW.id, 'custom_1784821896689', 'تاج زركون', 'ت', '#e5e5f4', '#a0a0ab', 0, false, true, 'crown_full', 'prosthodontics', 8, false, true, true, 'تاج زركونيا', 'all', NULL, NULL, NULL),
    (NEW.id, 'bridge', 'جسر', 'ج', '#dc2626', '#991b1b', 0, true, true, 'bridge', 'prosthodontics', 9, false, true, true, '', 'all', NULL, NULL, NULL),
    (NEW.id, 'custom_1784316215415', 'جسر (زركون)', 'ج', '#c44dff', '#8936b3', 0, false, true, 'bridge', 'prosth_cosmetic', 10, false, true, true, '', 'all', NULL, NULL, NULL),
    (NEW.id, 'extracted', 'قلع', '✕', '#ef5350', '#c62828', 0, true, false, 'extraction', 'surgical', 11, false, true, true, '', 'all', NULL, NULL, NULL),
    (NEW.id, 'implant', 'زراعة', 'ز', '#b5e0ff', '#7f9db3', 0, true, true, 'implant', 'implantology', 12, false, false, true, '', 'all', NULL, NULL, NULL),
    (NEW.id, 'socket-graft', 'طعم عظمي (حفاظ سنخ)', 'ط', '#f97316', '#c2410c', 0, false, false, 'whole', 'surgical', 13, true, false, true, '', 'all', NULL, NULL, NULL),
    (NEW.id, 'socket-dressing', 'ضماد سنخ', 'ض', '#fbbf24', '#b45309', 0, false, false, 'whole', 'surgical', 14, true, false, true, '', 'all', NULL, NULL, NULL),
    (NEW.id, 'ortho-fixed', 'تقويم ثابت', '⚓', '#f25100', '#a93900', 0, false, true, 'arch', 'orthodontics', 15, false, false, true, '', 'all', NULL, NULL, NULL),
    (NEW.id, 'ortho-removable', 'تقويم متحرك', '⚙', '#22d3ee', '#0e90a8', 0, false, true, 'arch', 'orthodontics', 16, false, false, true, '', 'all', NULL, NULL, NULL),
    (NEW.id, 'ortho-retainer', 'مثبّت تقويم', 'ث', '#5eead4', '#2bb3a3', 0, false, true, 'arch', 'orthodontics', 17, false, false, true, '', 'all', NULL, NULL, NULL),
    (NEW.id, 'cleaning', 'تنظيف', 'ن', '#06b6d4', '#0a809a', 0, false, false, 'mouth', 'preventive', 18, false, false, true, '', 'all', NULL, NULL, NULL),
    (NEW.id, 'consult', 'استشارة', 'س', '#fb923c', '#c2691f', 0, false, false, 'mouth', 'diagnostic', 19, false, false, true, '', 'all', NULL, NULL, NULL),
    (NEW.id, 'xray', 'أشعة', 'أ', '#a3a3a3', '#6b6b6b', 0, false, false, 'whole', 'diagnostic', 20, false, false, true, '', 'all', NULL, NULL, NULL),
    (NEW.id, 'whitening', 'تبييض', 'ب', '#84cc16', '#5a9410', 0, false, false, 'arch', 'cosmetic', 21, false, false, true, '', 'all', NULL, NULL, NULL),
    (NEW.id, 'perio-scaling', 'تقليح', 'ت', '#f2f200', '#a9a900', 0, false, false, 'mouth', 'periodontics', 22, false, false, true, '', 'all', NULL, NULL, NULL),
    (NEW.id, 'pedo-spacer', 'حافظ مسافة', 'م', '#d946ef', '#86198f', 0, false, true, 'arch', 'pediatric', 23, false, false, true, '', 'all', NULL, NULL, NULL),
    (NEW.id, 'pedo-pulpotomy', 'بتر لب', 'ب', '#f472b6', '#be185d', 0, false, false, 'whole', 'pediatric', 24, false, false, true, 'علاج عصب السن اللبني', 'primary', NULL, NULL, true),
    (NEW.id, 'pedo-pulpectomy', 'استئصال لب لبني', 'ا', '#be185d', '#831843', 0, false, false, 'root', 'pediatric', 25, false, false, true, 'سحب عصب السن اللبني', 'primary', NULL, NULL, NULL),
    (NEW.id, 'pedo-ssc', 'تاج ستانلس ستيل', 'ت', '#94a3b8', '#475569', 0, false, false, 'crown_full', 'pediatric', 26, false, false, true, 'تاج معدني جاهز', 'primary', NULL, NULL, NULL),
    (NEW.id, 'fissure-sealant', 'سادّ شقوق', 'س', '#2563eb', '#1e40af', 0, false, false, 'crown', 'preventive', 27, false, false, true, 'طبقة حماية من التسوّس', 'all', NULL, NULL, NULL),
    (NEW.id, 'fluoride', 'تطبيق فلورايد', 'ف', '#0ea5e9', '#0369a1', 0, false, false, 'mouth', 'preventive', 28, false, false, true, '', 'all', NULL, NULL, NULL),
    (NEW.id, 'denture-full', 'جهاز متحرك كامل', 'ك', '#e11d74', '#9d174d', 0, false, true, 'denture_full', 'prosth_removable', 29, false, false, true, 'طقم أسنان كامل', 'permanent', NULL, NULL, NULL),
    (NEW.id, 'denture-partial-acrylic', 'جهاز متحرك جزئي (أكريل)', 'ج', '#f4728f', '#be123c', 0, false, true, 'denture_partial', 'prosth_removable', 30, false, false, true, 'طقم أسنان جزئي', 'permanent', NULL, NULL, NULL),
    (NEW.id, 'denture-partial-metal', 'جهاز متحرك جزئي (هيكل معدني)', 'ج', '#9aa8bd', '#56657b', 0, false, true, 'denture_partial', 'prosth_removable', 31, false, false, true, 'طقم أسنان جزئي بهيكل معدني', 'permanent', NULL, NULL, NULL),
    (NEW.id, 'denture-partial-flex', 'جهاز متحرك جزئي (مرن)', 'ج', '#b45309', '#78350f', 0, false, true, 'denture_partial', 'prosth_removable', 32, false, false, true, 'طقم أسنان جزئي مرن', 'permanent', NULL, NULL, NULL),
    (NEW.id, 'denture-reline-chair', 'تبطين جهاز (بالعيادة)', 'ط', '#f9a8d4', '#be185d', 0, false, false, 'arch', 'prosth_removable', 33, false, false, true, 'تعديل قاعدة الطقم لتثبت أكثر', 'permanent', 'service', NULL, NULL),
    (NEW.id, 'denture-reline-lab', 'تبطين جهاز (مخبري)', 'ط', '#f472b6', '#9d174d', 0, false, true, 'arch', 'prosth_removable', 34, false, false, true, 'تجديد قاعدة الطقم بالمخبر', 'permanent', 'service', NULL, NULL),
    (NEW.id, 'denture-repair', 'إصلاح كسر جهاز', 'ص', '#e2607a', '#9f1239', 0, false, true, 'arch', 'prosth_removable', 35, false, false, true, 'إصلاح كسر بالطقم', 'permanent', 'service', NULL, NULL),
    (NEW.id, 'denture-tooth-replace', 'تبديل سن مكسور بالجهاز', 'س', '#fda4af', '#be123c', 0, false, true, 'arch', 'prosth_removable', 36, false, false, true, 'تبديل سن مكسور بالطقم', 'permanent', 'service', NULL, NULL),
    (NEW.id, 'denture-add-tooth', 'إضافة سن لجهاز جزئي', '+', '#e879f9', '#86198f', 0, false, true, 'arch', 'prosth_removable', 37, false, false, true, 'إضافة سن للطقم الجزئي', 'permanent', 'add', NULL, NULL),
    (NEW.id, 'denture-clasp', 'إضافة أو إصلاح ضمة', 'ض', '#94a3b8', '#475569', 0, false, true, 'arch', 'prosth_removable', 38, false, false, true, 'إضافة أو إصلاح مشبك الطقم', 'permanent', 'service', NULL, NULL),
    (NEW.id, 'denture-adjust', 'تعديل جهاز', 'ع', '#fbcfe8', '#be185d', 0, false, false, 'arch', 'prosth_removable', 39, false, false, true, 'تعديل الطقم لإزالة نقاط الضغط', 'permanent', 'service', NULL, NULL),
    (NEW.id, 'post-screw', 'وتد برغي', 'ب', '#e0b23a', '#8a6914', 0, false, false, 'root', 'endodontics', 40, false, true, true, 'وتد معدني', 'all', NULL, 'screw', NULL)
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

-- التحقق (يدوياً):
-- SELECT (pg_get_functiondef('public.handle_new_doctor'::regproc) LIKE '%custom_1784742823602%') AS still_has_prep;  -- false
-- SELECT count(*) FROM public.treatments WHERE treatment_key = 'custom_1784742823602';                               -- 0
