-- ════════════════════════════════════════════════════════════════════
-- Migration 233 — وتد الجذر: فايبر · برغي (root posts with their own chart row and drawing)
-- Date: 29 November 2026 | Idempotent: yes | Applied via Supabase MCP (rollback-tested first)
--
-- WHY: the owner's decision (29/11/2026 «ابدا», after the competitor review — Open Dental PostBU ·
-- CareStack «Post and Pin» · Denticon «Pins» · SoftDent — and the prototype he tried). «وتد فايبر»
-- gets a dedicated in-root drawing and becomes a protected special treatment, and a second one,
-- «وتد برغي» (threaded metal post), joins it.
--
-- A post used to be a plain root treatment: its chart row sat on the root surface (R1…) and so
-- REPLACED the root-canal row there — the chart keeps one row per surface (the tooth-36 report of
-- v260). From now on the post has a row of its own, next to the canal row, and removing it leaves
-- the root canal in place.
--
-- WHAT:
--   1. treatments.root_post: 'fiber' | 'screw' | NULL — a ROOT treatment (target_part = 'root')
--      tagged as a post. No new target_part value: every other screen treats an unknown one as a
--      crown surface (the M208 lesson), and a post IS root work for all of them.
--   2. the reference fiber-post rows (catalogue key custom_1783255139568) are tagged 'fiber'.
--      «وتد برغي» is NOT inserted into existing accounts (the owner's standing rule since M202:
--      new default treatments are added by the clinic from «الافتراضي»).
--   3. teeth_status + ledger_sessions: reserved post surfaces P1 / P2 / P3 and their composites,
--      letter for letter beside R1 / R2 / R3. Rows written before this migration (a post on R…)
--      stay where they are — the client draws them as posts and removes them with the post button.
--   4. handle_new_doctor: catalogue 40 → 41 (+ the new column). Everything else is M208 verbatim.
--
-- EFFECT: additive · idempotent · one nullable column + a data tag on catalogue rows · two CHECKs
--         widened (every value accepted before is still accepted) · no RPC, no policy, no trigger,
--         no financial path (FIFO · payment_splits · realloc untouched).
--
-- ROLLBACK: delete the P… rows first (DELETE FROM public.teeth_status WHERE surface ~ '^(P[123]){1,3}$';
--           UPDATE public.ledger_sessions SET surface = replace(surface, 'P', 'R') WHERE surface ~ '^(P[123]){1,3}$';),
--           then re-apply the two surface checks from migrations/226_supernumerary_tooth.sql, the
--           function from migrations/208_denture_services.sql, and
--           ALTER TABLE public.treatments DROP CONSTRAINT treatments_root_post_check, DROP COLUMN root_post;
-- ════════════════════════════════════════════════════════════════════

BEGIN;

-- [1] وسمُ وتد الجذر بالكتالوج
ALTER TABLE public.treatments ADD COLUMN IF NOT EXISTS root_post text;
ALTER TABLE public.treatments DROP CONSTRAINT IF EXISTS treatments_root_post_check;
ALTER TABLE public.treatments ADD CONSTRAINT treatments_root_post_check
  CHECK (root_post IS NULL OR (root_post = ANY (ARRAY['fiber'::text, 'screw'::text]) AND target_part = 'root'));

-- [2] وتد الفايبر المرجعي بكل حساب (مفتاحُ الكتالوج) — ما زال علاجَ جذرٍ ولم يُوسَم بعد
UPDATE public.treatments
   SET root_post = 'fiber'
 WHERE treatment_key = 'custom_1783255139568' AND target_part = 'root' AND root_post IS NULL;

-- [3] سطوحُ الوتد المحجوزة — بمحاذاة سطوح الجذور (كلُّ ما كان مقبولاً يبقى مقبولاً)
ALTER TABLE public.teeth_status DROP CONSTRAINT IF EXISTS teeth_status_surface_check;
ALTER TABLE public.teeth_status ADD CONSTRAINT teeth_status_surface_check
  CHECK (
    ((surface ~ '^M?[OI]?D?B?L?V?$'::text) AND (surface <> ''::text))
    OR (surface = ANY (ARRAY[
      'WHOLE'::text, 'PONTIC'::text, 'CROWN_FULL'::text, 'BRIDGE'::text,
      'SPACER'::text, 'SOCKET'::text, 'COND'::text, 'SN'::text, 'DENTURE'::text,
      'R1'::text, 'R2'::text, 'R3'::text,
      'R1R2'::text, 'R1R3'::text, 'R2R3'::text, 'R1R2R3'::text,
      'P1'::text, 'P2'::text, 'P3'::text,
      'P1P2'::text, 'P1P3'::text, 'P2P3'::text, 'P1P2P3'::text
    ]))
  );

ALTER TABLE public.ledger_sessions DROP CONSTRAINT IF EXISTS ledger_sessions_surface_check;
ALTER TABLE public.ledger_sessions ADD CONSTRAINT ledger_sessions_surface_check
  CHECK (
    surface IS NULL
    OR ((surface ~ '^M?[OI]?D?B?L?V?$'::text) AND (surface <> ''::text))
    OR (surface = ANY (ARRAY[
      'WHOLE'::text, 'PONTIC'::text, 'CROWN_FULL'::text, 'BRIDGE'::text,
      'SPACER'::text, 'SOCKET'::text,
      'R1'::text, 'R2'::text, 'R3'::text,
      'R1R2'::text, 'R1R3'::text, 'R2R3'::text, 'R1R2R3'::text,
      'P1'::text, 'P2'::text, 'P3'::text,
      'P1P2'::text, 'P1P3'::text, 'P2P3'::text, 'P1P2P3'::text
    ]))
  );

-- [4] استبدال الدالة (نفس التوقيع والخصائص: SECURITY DEFINER · search_path=public) — الكتالوج 40 → 41 + العمود الجديد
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

  -- زرع الكتالوج المرجعي (41 علاجاً · كل الأسعار 0)
  -- CATALOG-PARITY-START
  INSERT INTO public.treatments
    (doctor_id, treatment_key, name, label, fill, stroke, price, builtin, needs_lab,
     target_part, category, sort_order, post_extraction, is_favorite, is_active, layman_name, dentition_scope, denture_svc, root_post)
  VALUES
    (NEW.id, 'treated', 'حشوة املغم', 'ح', '#312f27', '#22211b', 0, true, false, 'crown', 'restorative', 1, false, true, true, 'حشوة معدنية', 'all', NULL, NULL),
    (NEW.id, 'custom_1781292854422', 'حشوة كومبوزت', 'ح', '#0f6b99', '#0b4b6b', 0, false, false, 'crown', 'restorative', 2, false, true, true, 'حشوة تجميلية', 'all', NULL, NULL),
    (NEW.id, 'root-canal', 'معالجة لبية', 'ق', '#a78bfa', '#7c5cbf', 0, true, false, 'root', 'endodontics', 3, false, true, true, 'سحب عصب', 'all', NULL, NULL),
    (NEW.id, 'custom_1784310641369', 'حشوة عصب', 'ح', '#ff4d6a', '#b3364a', 0, false, false, 'root', 'endodontics', 4, false, true, true, '', 'all', NULL, NULL),
    (NEW.id, 'custom_1783204794478', 'اعادة معالجة', 'ا', '#00f2a1', '#00a971', 0, false, false, 'root', 'endodontics', 5, false, true, true, '', 'all', NULL, NULL),
    (NEW.id, 'custom_1783255139568', 'وتد فايبر', 'و', '#999999', '#6b6b6b', 0, false, false, 'root', 'endodontics', 6, false, true, true, '', 'all', NULL, 'fiber'),
    (NEW.id, 'custom_1784742823602', 'تحضير', 'ت', '#218800', '#175f00', 0, false, true, 'crown_full', 'prosthodontics', 7, false, true, true, 'تحضير الاسنان للتلبيس', 'all', NULL, NULL),
    (NEW.id, 'crown', 'تاج خزف على معدن', 'ت', '#ff6b00', '#b34b00', 0, true, true, 'crown_full', 'prosthodontics', 8, false, true, true, 'تاج خزف', 'all', NULL, NULL),
    (NEW.id, 'custom_1784821896689', 'تاج زركون', 'ت', '#e5e5f4', '#a0a0ab', 0, false, true, 'crown_full', 'prosthodontics', 9, false, true, true, 'تاج زركونيا', 'all', NULL, NULL),
    (NEW.id, 'bridge', 'جسر', 'ج', '#dc2626', '#991b1b', 0, true, true, 'bridge', 'prosthodontics', 10, false, true, true, '', 'all', NULL, NULL),
    (NEW.id, 'custom_1784316215415', 'جسر (زركون)', 'ج', '#c44dff', '#8936b3', 0, false, true, 'bridge', 'prosth_cosmetic', 11, false, true, true, '', 'all', NULL, NULL),
    (NEW.id, 'extracted', 'قلع', '✕', '#ef5350', '#c62828', 0, true, false, 'extraction', 'surgical', 12, false, true, true, '', 'all', NULL, NULL),
    (NEW.id, 'implant', 'زراعة', 'ز', '#b5e0ff', '#7f9db3', 0, true, true, 'implant', 'implantology', 13, false, false, true, '', 'all', NULL, NULL),
    (NEW.id, 'socket-graft', 'طعم عظمي (حفاظ سنخ)', 'ط', '#f97316', '#c2410c', 0, false, false, 'whole', 'surgical', 14, true, false, true, '', 'all', NULL, NULL),
    (NEW.id, 'socket-dressing', 'ضماد سنخ', 'ض', '#fbbf24', '#b45309', 0, false, false, 'whole', 'surgical', 15, true, false, true, '', 'all', NULL, NULL),
    (NEW.id, 'ortho-fixed', 'تقويم ثابت', '⚓', '#f25100', '#a93900', 0, false, true, 'arch', 'orthodontics', 16, false, false, true, '', 'all', NULL, NULL),
    (NEW.id, 'ortho-removable', 'تقويم متحرك', '⚙', '#22d3ee', '#0e90a8', 0, false, true, 'arch', 'orthodontics', 17, false, false, true, '', 'all', NULL, NULL),
    (NEW.id, 'ortho-retainer', 'مثبّت تقويم', 'ث', '#5eead4', '#2bb3a3', 0, false, true, 'arch', 'orthodontics', 18, false, false, true, '', 'all', NULL, NULL),
    (NEW.id, 'cleaning', 'تنظيف', 'ن', '#06b6d4', '#0a809a', 0, false, false, 'mouth', 'preventive', 19, false, false, true, '', 'all', NULL, NULL),
    (NEW.id, 'consult', 'استشارة', 'س', '#fb923c', '#c2691f', 0, false, false, 'mouth', 'diagnostic', 20, false, false, true, '', 'all', NULL, NULL),
    (NEW.id, 'xray', 'أشعة', 'أ', '#a3a3a3', '#6b6b6b', 0, false, false, 'whole', 'diagnostic', 21, false, false, true, '', 'all', NULL, NULL),
    (NEW.id, 'whitening', 'تبييض', 'ب', '#84cc16', '#5a9410', 0, false, false, 'arch', 'cosmetic', 22, false, false, true, '', 'all', NULL, NULL),
    (NEW.id, 'perio-scaling', 'تقليح', 'ت', '#f2f200', '#a9a900', 0, false, false, 'mouth', 'periodontics', 23, false, false, true, '', 'all', NULL, NULL),
    (NEW.id, 'pedo-spacer', 'حافظ مسافة', 'م', '#d946ef', '#86198f', 0, false, true, 'arch', 'pediatric', 24, false, false, true, '', 'all', NULL, NULL),
    (NEW.id, 'pedo-pulpotomy', 'بتر لب', 'ب', '#f472b6', '#be185d', 0, false, false, 'whole', 'pediatric', 25, false, false, true, 'علاج عصب السن اللبني', 'primary', NULL, NULL),
    (NEW.id, 'pedo-pulpectomy', 'استئصال لب لبني', 'ا', '#be185d', '#831843', 0, false, false, 'root', 'pediatric', 26, false, false, true, 'سحب عصب السن اللبني', 'primary', NULL, NULL),
    (NEW.id, 'pedo-ssc', 'تاج ستانلس ستيل', 'ت', '#94a3b8', '#475569', 0, false, false, 'crown_full', 'pediatric', 27, false, false, true, 'تاج معدني جاهز', 'primary', NULL, NULL),
    (NEW.id, 'fissure-sealant', 'سادّ شقوق', 'س', '#2563eb', '#1e40af', 0, false, false, 'crown', 'preventive', 28, false, false, true, 'طبقة حماية من التسوّس', 'all', NULL, NULL),
    (NEW.id, 'fluoride', 'تطبيق فلورايد', 'ف', '#0ea5e9', '#0369a1', 0, false, false, 'mouth', 'preventive', 29, false, false, true, '', 'all', NULL, NULL),
    (NEW.id, 'denture-full', 'جهاز متحرك كامل', 'ك', '#e11d74', '#9d174d', 0, false, true, 'denture_full', 'prosth_removable', 30, false, false, true, 'طقم أسنان كامل', 'permanent', NULL, NULL),
    (NEW.id, 'denture-partial-acrylic', 'جهاز متحرك جزئي (أكريل)', 'ج', '#f4728f', '#be123c', 0, false, true, 'denture_partial', 'prosth_removable', 31, false, false, true, 'طقم أسنان جزئي', 'permanent', NULL, NULL),
    (NEW.id, 'denture-partial-metal', 'جهاز متحرك جزئي (هيكل معدني)', 'ج', '#9aa8bd', '#56657b', 0, false, true, 'denture_partial', 'prosth_removable', 32, false, false, true, 'طقم أسنان جزئي بهيكل معدني', 'permanent', NULL, NULL),
    (NEW.id, 'denture-partial-flex', 'جهاز متحرك جزئي (مرن)', 'ج', '#b45309', '#78350f', 0, false, true, 'denture_partial', 'prosth_removable', 33, false, false, true, 'طقم أسنان جزئي مرن', 'permanent', NULL, NULL),
    (NEW.id, 'denture-reline-chair', 'تبطين جهاز (بالعيادة)', 'ط', '#f9a8d4', '#be185d', 0, false, false, 'arch', 'prosth_removable', 34, false, false, true, 'تعديل قاعدة الطقم لتثبت أكثر', 'permanent', 'service', NULL),
    (NEW.id, 'denture-reline-lab', 'تبطين جهاز (مخبري)', 'ط', '#f472b6', '#9d174d', 0, false, true, 'arch', 'prosth_removable', 35, false, false, true, 'تجديد قاعدة الطقم بالمخبر', 'permanent', 'service', NULL),
    (NEW.id, 'denture-repair', 'إصلاح كسر جهاز', 'ص', '#e2607a', '#9f1239', 0, false, true, 'arch', 'prosth_removable', 36, false, false, true, 'إصلاح كسر بالطقم', 'permanent', 'service', NULL),
    (NEW.id, 'denture-tooth-replace', 'تبديل سن مكسور بالجهاز', 'س', '#fda4af', '#be123c', 0, false, true, 'arch', 'prosth_removable', 37, false, false, true, 'تبديل سن مكسور بالطقم', 'permanent', 'service', NULL),
    (NEW.id, 'denture-add-tooth', 'إضافة سن لجهاز جزئي', '+', '#e879f9', '#86198f', 0, false, true, 'arch', 'prosth_removable', 38, false, false, true, 'إضافة سن للطقم الجزئي', 'permanent', 'add', NULL),
    (NEW.id, 'denture-clasp', 'إضافة أو إصلاح ضمة', 'ض', '#94a3b8', '#475569', 0, false, true, 'arch', 'prosth_removable', 39, false, false, true, 'إضافة أو إصلاح مشبك الطقم', 'permanent', 'service', NULL),
    (NEW.id, 'denture-adjust', 'تعديل جهاز', 'ع', '#fbcfe8', '#be185d', 0, false, false, 'arch', 'prosth_removable', 40, false, false, true, 'تعديل الطقم لإزالة نقاط الضغط', 'permanent', 'service', NULL),
    (NEW.id, 'post-screw', 'وتد برغي', 'ب', '#e0b23a', '#8a6914', 0, false, false, 'root', 'endodontics', 41, false, true, true, 'وتد معدني', 'all', NULL, 'screw')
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
-- SELECT column_name FROM information_schema.columns WHERE table_schema='public' AND table_name='treatments' AND column_name='root_post';
-- SELECT pg_get_constraintdef(oid) FROM pg_constraint WHERE conname IN ('teeth_status_surface_check','ledger_sessions_surface_check','treatments_root_post_check');
-- SELECT (pg_get_functiondef('public.handle_new_doctor'::regproc) LIKE '%post-screw%') AS catalog_41;
