-- ════════════════════════════════════════════════════════════════════
-- Migration 292 — قوائمُ خطوات المتابعة تعدّلها العيادة («ما تمّ في هذه الجلسة»)
-- Date: 22 December 2026 | Idempotent: yes | Applied via Supabase MCP (rollback-tested first)
--
-- WHY: طلبُ المالك (22/12/2026، صورةُ نافذة المتابعة): «الجلسات المسجلة لكل العلاجات من الزرع للفينير لكل شي يجب ان يستطيع
-- الطبيب يضيف او يعدل او يحذف» ⇒ «موافق ابدا» على الخطة. القائمةُ كانت مكتوبةً بالكود (FU_STEPS بـpp-followup.js).
--
-- WHAT:
--   clinic_settings.followup_steps JSONB — NULL = القوائمُ الجاهزة. الشكل:
--     { "t": { "<treatment_key>": [خطوة…] },   قائمةُ علاجٍ بعينه (تغلب)
--       "c": { "<category>":      [خطوة…] },   قائمةُ تصنيفٍ كامل
--       "a": { "<اسمٌ عدّلته العيادة>": "<الاسمُ الأصلي>" } }  لتبقى الزياراتُ المسجّلة بالاسم المعدَّل مفهومةً للنظام
--     خطوة = { "n": الاسم, "f": خطوةٌ نهائية؟, "k": الاسمُ الأصلي (للجاهزة المعدَّلة الاسم وحدها) }
--   followup_steps_save(scope, key, list, treatment, aliases) — يكتب قائمةً واحدة ذرّياً (جهازان يعدّلان علاجين مختلفين لا يمسح
--     أحدُهما الآخر) · list = NULL ⇒ استعادةُ الافتراضي · treatment: قائمتُه الخاصة تُرفع حين يُحفظ أو يُستعاد التصنيفُ كلُّه.
--
-- EFFECT: additive · nullable column + closed-shape CHECK · one new function · no policy, trigger or money path change.
--         لا يمسّ أي جلسةٍ مسجَّلة: نصُّ الزيارة (ledger_sessions.description) يبقى كما كُتب. SECURITY INVOKER (RLS + بوابة الاشتراك).
--
-- ROLLBACK: DROP FUNCTION public.followup_steps_save(text, text, jsonb, text, jsonb);
--           ALTER TABLE public.clinic_settings DROP CONSTRAINT IF EXISTS clinic_settings_followup_steps_ok;
--           ALTER TABLE public.clinic_settings DROP COLUMN IF EXISTS followup_steps;
--           DROP FUNCTION public._followup_steps_ok(jsonb); DROP FUNCTION public._followup_step_list_ok(jsonb);
-- ════════════════════════════════════════════════════════════════════

BEGIN;

-- [1] قائمةٌ صالحة: ٠–٢٤ خطوة · اسمٌ ١–٤٠ حرفاً بلا فواصل الجمع (· ، , +) وبلا تكرار · مفاتيحُ مغلقة
CREATE OR REPLACE FUNCTION public._followup_step_list_ok(p jsonb)
RETURNS boolean LANGUAGE plpgsql IMMUTABLE SET search_path = public AS $$
DECLARE e jsonb; v_n text; seen text[] := '{}';
BEGIN
  IF p IS NULL OR jsonb_typeof(p) <> 'array' OR jsonb_array_length(p) > 24 THEN RETURN false; END IF;
  FOR e IN SELECT * FROM jsonb_array_elements(p) LOOP
    IF jsonb_typeof(e) <> 'object' OR (e - 'n' - 'f' - 'k') <> '{}'::jsonb THEN RETURN false; END IF;
    IF jsonb_typeof(e -> 'n') IS DISTINCT FROM 'string' OR jsonb_typeof(e -> 'f') IS DISTINCT FROM 'boolean' THEN RETURN false; END IF;
    v_n := e ->> 'n';
    IF char_length(v_n) NOT BETWEEN 1 AND 40 OR v_n <> btrim(v_n) OR v_n ~ '[·،,+]' OR v_n = ANY (seen) THEN RETURN false; END IF;
    seen := seen || v_n;
    IF e ? 'k' AND (jsonb_typeof(e -> 'k') <> 'string' OR char_length(e ->> 'k') NOT BETWEEN 1 AND 40) THEN RETURN false; END IF;
  END LOOP;
  RETURN true;
END $$;
REVOKE ALL ON FUNCTION public._followup_step_list_ok(jsonb) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public._followup_step_list_ok(jsonb) TO authenticated, service_role;

-- [2] الوثيقةُ كلُّها
CREATE OR REPLACE FUNCTION public._followup_steps_ok(p jsonb)
RETURNS boolean LANGUAGE plpgsql IMMUTABLE SET search_path = public AS $$
DECLARE s text; k text; v jsonb; n int;
BEGIN
  IF p IS NULL THEN RETURN true; END IF;
  IF jsonb_typeof(p) <> 'object' OR (p - 't' - 'c' - 'a') <> '{}'::jsonb THEN RETURN false; END IF;
  FOREACH s IN ARRAY ARRAY['t', 'c', 'a'] LOOP
    CONTINUE WHEN NOT p ? s;
    IF jsonb_typeof(p -> s) <> 'object' THEN RETURN false; END IF;
    n := 0;
    FOR k, v IN SELECT * FROM jsonb_each(p -> s) LOOP
      n := n + 1;
      IF n > 400 OR char_length(k) NOT BETWEEN 1 AND 120 THEN RETURN false; END IF;
      IF s = 'a' THEN
        IF jsonb_typeof(v) <> 'string' OR char_length(v #>> '{}') NOT BETWEEN 1 AND 40 THEN RETURN false; END IF;
      ELSIF NOT public._followup_step_list_ok(v) THEN RETURN false;
      END IF;
    END LOOP;
  END LOOP;
  RETURN true;
END $$;
REVOKE ALL ON FUNCTION public._followup_steps_ok(jsonb) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public._followup_steps_ok(jsonb) TO authenticated, service_role;

ALTER TABLE public.clinic_settings ADD COLUMN IF NOT EXISTS followup_steps jsonb;
ALTER TABLE public.clinic_settings DROP CONSTRAINT IF EXISTS clinic_settings_followup_steps_ok;
ALTER TABLE public.clinic_settings ADD CONSTRAINT clinic_settings_followup_steps_ok CHECK (public._followup_steps_ok(followup_steps));
COMMENT ON COLUMN public.clinic_settings.followup_steps IS
  'قوائمُ خطوات المتابعة المعدَّلة {t:{treatment_key:[{n,f,k?}]}, c:{category:[…]}, a:{اسم معدَّل: الاسم الأصلي}} — NULL = القوائم الجاهزة (pp-followup.js FU_STEPS).';

-- [3] حفظُ قائمةٍ واحدة (أو استعادةُ افتراضيها) — يعيد الوثيقةَ كاملةً كما صارت
CREATE OR REPLACE FUNCTION public.followup_steps_save(
  p_scope     text,                    -- 'treatment' | 'category'
  p_key       text,
  p_list      jsonb DEFAULT NULL,      -- NULL = استعادةُ الافتراضي
  p_treatment text  DEFAULT NULL,      -- مع 'category': العلاجُ الذي فُتحت منه النافذة — قائمتُه الخاصة تُرفع
  p_aliases   jsonb DEFAULT NULL)      -- أسماءٌ معدَّلة تُضاف (لا تُحذف القديمة)
RETURNS jsonb LANGUAGE plpgsql SECURITY INVOKER SET search_path = public AS $$
DECLARE
  v_uid uuid := auth.uid();
  v_key text := btrim(COALESCE(p_key, ''));
  v_s   text;
  v     jsonb;
BEGIN
  IF v_uid IS NULL THEN RAISE EXCEPTION 'followup_steps_auth' USING ERRCODE = '42501'; END IF;
  v_s := CASE p_scope WHEN 'treatment' THEN 't' WHEN 'category' THEN 'c' END;
  IF v_s IS NULL OR v_key = '' OR (p_list IS NOT NULL AND NOT public._followup_step_list_ok(p_list))
     OR (p_aliases IS NOT NULL AND jsonb_typeof(p_aliases) <> 'object') THEN
    RAISE EXCEPTION 'followup_steps_invalid' USING ERRCODE = 'P0001';
  END IF;

  INSERT INTO public.clinic_settings (owner_id) VALUES (v_uid) ON CONFLICT (owner_id) DO NOTHING;
  SELECT followup_steps INTO v FROM public.clinic_settings WHERE owner_id = v_uid FOR UPDATE;
  IF NOT FOUND THEN RAISE EXCEPTION 'followup_steps_denied' USING ERRCODE = '42501'; END IF;
  v := jsonb_build_object('t', '{}'::jsonb, 'c', '{}'::jsonb, 'a', '{}'::jsonb) || COALESCE(v, '{}'::jsonb);

  IF p_list IS NULL THEN v := v #- ARRAY[v_s, v_key];
  ELSE v := jsonb_set(v, ARRAY[v_s, v_key], p_list, true);
  END IF;
  IF v_s = 'c' AND COALESCE(p_treatment, '') <> '' THEN v := v #- ARRAY['t', p_treatment]; END IF;
  IF p_aliases IS NOT NULL THEN v := jsonb_set(v, '{a}', (v -> 'a') || p_aliases); END IF;
  IF NOT public._followup_steps_ok(v) THEN RAISE EXCEPTION 'followup_steps_invalid' USING ERRCODE = 'P0001'; END IF;

  UPDATE public.clinic_settings
     SET followup_steps = CASE WHEN v -> 't' = '{}'::jsonb AND v -> 'c' = '{}'::jsonb AND v -> 'a' = '{}'::jsonb THEN NULL ELSE v END,
         updated_at = now()
   WHERE owner_id = v_uid;
  IF NOT FOUND THEN RAISE EXCEPTION 'followup_steps_denied' USING ERRCODE = '42501'; END IF;
  RETURN v;
END $$;
REVOKE ALL ON FUNCTION public.followup_steps_save(text, text, jsonb, text, jsonb) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.followup_steps_save(text, text, jsonb, text, jsonb) TO authenticated;

COMMIT;

-- ── Verification ──
SELECT
  (SELECT count(*) FROM information_schema.columns WHERE table_schema = 'public' AND table_name = 'clinic_settings' AND column_name = 'followup_steps') AS col,       -- 1
  (SELECT count(*) FROM pg_constraint WHERE conname = 'clinic_settings_followup_steps_ok') AS chk,                                                                    -- 1
  has_function_privilege('anon', 'public.followup_steps_save(text,text,jsonb,text,jsonb)', 'EXECUTE') AS anon_can;                                                    -- false
