-- ════════════════════════════════════════════════════════════════════
-- Migration 290 — متابعةٌ واحدة لعدّة علاجات (المتابعة الجماعية · الجولة ١)
-- Date: 21 December 2026 | Idempotent: yes | Applied via Supabase MCP (rollback-tested first)
--
-- WHY: طلبُ المالك (21/12/2026، صورةُ جدول الجلسات وفيه ستّةُ فينيرات «قيد الإنجاز» كلٌّ بزرّه): «المفروض يكون في تحديد
-- عالجلسات لاعملن متابعة واحدة» — «مو بس للفينير لكل العلاجات يلي بتحتاج متابعة» ⇒ «ابدا» على التوصية: زيارةٌ واحدة
-- تُسجَّل (أو تُخطَّط) لعدّة علاجات بنقرةٍ واحدة.
--
-- WHAT: دالّتان تلفّان دالّتَي المتابعة القائمتين (M210/M241 · M213) على قائمة أساسيات، بمعاملةٍ واحدة:
--   session_followup_add_many(parents[], date, provider, step, notes, close)  — «زيارة تمّت» لكل علاج
--   session_followup_plan_many(parents[], date, provider, step, notes)        — «الزيارة التالية» لكل علاج
-- كلُّ علاجٍ يأخذ متابعتَه الخاصة (صفٌّ بـparent_id، cost = 0) بالقواعد نفسها حرفياً (منجزة · ليست متابعة · للعيادة نفسها ·
-- التاريخ · النصّ · الطبيب)؛ أيُّ أساسيةٍ مرفوضة ⇒ لا يُحفظ شيء (كلُّها أو لا شيء). القائمةُ: ١–٣٢ معرّفاً، المكرّرُ يُحتسب
-- مرّةً بترتيب أول ظهور، ولمريضٍ واحد فقط (followup_group_invalid).
--
-- EFFECT: additive · two new functions · no table, column, policy or trigger change · no money path (cost = 0 by the
--         wrapped functions; FIFO · payment_splits · realloc untouched). SECURITY INVOKER like the wrapped ones (RLS applies).
--
-- ROLLBACK: DROP FUNCTION public.session_followup_add_many(uuid[], date, uuid, text, text, boolean);
--           DROP FUNCTION public.session_followup_plan_many(uuid[], date, uuid, text, text);
--           DROP FUNCTION public._followup_group_ids(uuid[]);
-- ════════════════════════════════════════════════════════════════════

BEGIN;

-- [1] قائمةُ الأساسيات: بلا NULL · بلا تكرار (بترتيب أول ظهور) · ١–٣٢ · لمريضٍ واحد
CREATE OR REPLACE FUNCTION public._followup_group_ids(p_parents uuid[])
RETURNS uuid[] LANGUAGE plpgsql STABLE SECURITY INVOKER SET search_path = public AS $$
DECLARE v uuid[];
BEGIN
  SELECT array_agg(x ORDER BY o) INTO v
    FROM (SELECT x, min(o) AS o FROM unnest(p_parents) WITH ORDINALITY u(x, o) WHERE x IS NOT NULL GROUP BY x) d;
  IF v IS NULL OR cardinality(v) < 1 OR cardinality(v) > 32 THEN
    RAISE EXCEPTION 'followup_group_invalid' USING ERRCODE = 'P0001';
  END IF;
  IF (SELECT count(DISTINCT s.patient_id) FROM public.ledger_sessions s WHERE s.id = ANY (v)) > 1 THEN
    RAISE EXCEPTION 'followup_group_invalid' USING ERRCODE = 'P0001';
  END IF;
  RETURN v;
END $$;
REVOKE ALL ON FUNCTION public._followup_group_ids(uuid[]) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public._followup_group_ids(uuid[]) TO authenticated;

-- [2] «زيارة تمّت» لعدّة علاجات — session_followup_add لكلٍّ منها بالمعاملة نفسها
CREATE OR REPLACE FUNCTION public.session_followup_add_many(
  p_parents uuid[], p_date date, p_provider uuid DEFAULT NULL, p_step text DEFAULT NULL,
  p_notes text DEFAULT NULL, p_close boolean DEFAULT false)
RETURNS jsonb LANGUAGE plpgsql SECURITY INVOKER SET search_path = public AS $$
DECLARE
  v_id     uuid;
  r        jsonb;
  v_out    jsonb := '[]'::jsonb;
  v_states jsonb := '{}'::jsonb;
  v_drop   int := 0;
BEGIN
  FOREACH v_id IN ARRAY public._followup_group_ids(p_parents) LOOP
    r := public.session_followup_add(v_id, p_date, p_provider, p_step, p_notes, p_close);
    v_out := v_out || jsonb_build_array(r -> 'session');
    v_states := v_states || jsonb_build_object(v_id::text, r ->> 'state');
    v_drop := v_drop + COALESCE((r ->> 'dropped')::int, 0);
  END LOOP;
  RETURN jsonb_build_object('sessions', v_out, 'states', v_states, 'dropped', v_drop);
END $$;
REVOKE ALL ON FUNCTION public.session_followup_add_many(uuid[], date, uuid, text, text, boolean) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.session_followup_add_many(uuid[], date, uuid, text, text, boolean) TO authenticated;

-- [3] «الزيارة التالية» لعدّة علاجات — session_followup_plan لكلٍّ منها بالمعاملة نفسها
CREATE OR REPLACE FUNCTION public.session_followup_plan_many(
  p_parents uuid[], p_date date, p_provider uuid DEFAULT NULL, p_step text DEFAULT NULL, p_notes text DEFAULT NULL)
RETURNS jsonb LANGUAGE plpgsql SECURITY INVOKER SET search_path = public AS $$
DECLARE
  v_id  uuid;
  r     jsonb;
  v_out jsonb := '[]'::jsonb;
BEGIN
  FOREACH v_id IN ARRAY public._followup_group_ids(p_parents) LOOP
    r := public.session_followup_plan(v_id, p_date, p_provider, p_step, p_notes);
    v_out := v_out || jsonb_build_array(r -> 'session');
  END LOOP;
  RETURN jsonb_build_object('sessions', v_out, 'state', 'open');
END $$;
REVOKE ALL ON FUNCTION public.session_followup_plan_many(uuid[], date, uuid, text, text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.session_followup_plan_many(uuid[], date, uuid, text, text) TO authenticated;

COMMIT;
