-- ════════════════════════════════════════════════════════════════════════════
-- M256 — مادة التعويض على العلاج (ج2 · صفحة العلاجات · 11/12/2026)
-- ════════════════════════════════════════════════════════════════════════════
-- طلب المالك (صور ميدينوس: «تاج» وتحته المادة): المادةُ صفةٌ للعلاج — خزف على معدن · زركون ·
-- e.max · معدن · ذهب · مؤقت · كومبوزيت مخبري. تظهر على بطاقة العلاج وبنافذة «الأثر على المخطط»
-- وبورقة طلب المخبر، ولا تغيّر الرسمَ على المخطط (اللونُ والشكلُ كما هما).
--
-- (1) العمود: نصٌّ بقائمةٍ مغلقة أو NULL (غير محدّدة).
-- (2) treatment_material_guess(name): المادةُ من اسم العلاج — مرآةُ MATERIAL_RULES بـtreatments.html
--     حرفاً بحرف (prove-tx-effect.js يقارن القائمتين). التطبيعُ نفسُه: بلا تشكيلٍ ولا تطويل · أإآٱ→ا · ة→ه · ى→ي.
-- (3) تريغر قبل الإدراج: علاجُ تاجٍ كامل/جسرٍ/زرعةٍ بلا مادة ⇒ مادةُ اسمه إن عُرفت — يغطّي بذرَ
--     handle_new_doctor و«استعادة الافتراضي» بلا مساسٍ بتماثل الكتالوج (CATALOG-PARITY).
-- (4) تعبئةٌ لمرة واحدة للعلاجات القائمة بالشرط نفسه. لا يمسّ ما حُدّدت مادتُه، ولا السعرَ ولا العملة.
--
-- الرجوع: ALTER TABLE public.treatments DROP COLUMN material;
--         DROP TRIGGER trg_treatments_material_default ON public.treatments;
--         DROP FUNCTION public.treatments_material_default(); DROP FUNCTION public.treatment_material_guess(text);
-- ════════════════════════════════════════════════════════════════════════════

ALTER TABLE public.treatments ADD COLUMN IF NOT EXISTS material text;
ALTER TABLE public.treatments DROP CONSTRAINT IF EXISTS treatments_material_chk;
ALTER TABLE public.treatments ADD CONSTRAINT treatments_material_chk
  CHECK (material IS NULL OR material IN ('pfm', 'zirconia', 'emax', 'metal', 'gold', 'temp', 'composite'));

-- MATERIAL-MIRROR-START (prove-tx-effect.js)
CREATE OR REPLACE FUNCTION public.treatment_material_guess(p_name text) RETURNS text
LANGUAGE sql IMMUTABLE SET search_path = '' AS $$
  SELECT CASE
    WHEN n ~ '(زرك|زيرك|zircon)' THEN 'zirconia'
    WHEN n ~ '(ايماكس|e\.?max|ليثيوم)' THEN 'emax'
    WHEN n ~ '(غراديا|gradia|كومبوزيت مخبري|كومبوزت مخبري)' THEN 'composite'
    WHEN n ~ '(ذهب|gold)' THEN 'gold'
    WHEN n ~ '(مؤقت|temporary|pmma)' THEN 'temp'
    WHEN n ~ '(خزف|بورسلان|porcelain|pfm)' THEN 'pfm'
    WHEN n ~ '(معدن|metal|ستانلس|stainless)' THEN 'metal'
    ELSE NULL
  END
  FROM (SELECT regexp_replace(translate(lower(coalesce(p_name, '')), 'أإآٱةى', 'ااااهي'),
                              '[\u064B-\u0652\u0670\u0640]', '', 'g') AS n) x;
$$;
-- MATERIAL-MIRROR-END

CREATE OR REPLACE FUNCTION public.treatments_material_default() RETURNS trigger
LANGUAGE plpgsql SET search_path = '' AS $$
BEGIN
  IF NEW.material IS NULL AND NEW.target_part IN ('crown_full', 'bridge', 'implant') THEN
    NEW.material := public.treatment_material_guess(NEW.name);
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_treatments_material_default ON public.treatments;
CREATE TRIGGER trg_treatments_material_default BEFORE INSERT ON public.treatments
  FOR EACH ROW EXECUTE FUNCTION public.treatments_material_default();

UPDATE public.treatments
   SET material = public.treatment_material_guess(name)
 WHERE material IS NULL
   AND target_part IN ('crown_full', 'bridge', 'implant')
   AND public.treatment_material_guess(name) IS NOT NULL;
