-- ════════════════════════════════════════════════════════════════════
-- Migration 293 — تعديلُ زيارة متابعةٍ مسجَّلة: «ما تمّ» والملاحظات (ج2) — ومعها التاريخُ والطبيب
-- Date: 22 December 2026 | Idempotent: yes | Applied via Supabase MCP (rollback-tested first)
--
-- WHY: طلبُ المالك (22/12/2026): الطبيبُ يضيف ويعدّل ويحذف بجلسات المتابعة ⇒ «ازا كلشي تمام ابدا ب ج٢». زرُّ ✏️ بجدول الجلسات (M271)
-- يعدّل طبيبَ المتابعة وتاريخَها، ونصُّ «ما تمّ» لم يكن يُعدَّل إلا بحذفها وتسجيلها من جديد.
--
-- WHAT: session_followup_edit(id, date, provider, set_provider, step, set_step, notes, set_notes, visit) — معاملةٌ واحدة:
--   • متابعةٌ للعيادة نفسها وحدها (الأساسيةُ لها session_edit). التاريخُ والطبيبُ يمرّان بـsession_edit نفسها (M271) فقواعدُها واحدة
--     (منجزةٌ لا بالمستقبل · مخطّطةٌ بموعد تاريخُها موعدُها · طبيبٌ من العيادة).
--   • ومعها قاعدتا التسجيل (M210/M213): لا قبل تاريخ علاجها · المخطّطةُ لا قبل اليوم.
--   • p_visit: زيارةٌ واحدة سُجّلت لعدّة علاجات (M290 — صفوفُها كُتبت بمعاملةٍ واحدة فلها created_at نفسه) تُعدَّل كلُّها أو لا شيء.
--   • النصّ: ٨٠ للخطوة و٢٠٠٠ للملاحظات، ولا تُترك زيارةٌ بلا الاثنين معاً.
--
-- EFFECT: additive · one new function · session_edit, tables, policies, triggers unchanged · no money path (a follow-up costs 0). SECURITY INVOKER.
-- ROLLBACK: DROP FUNCTION public.session_followup_edit(uuid, date, uuid, boolean, text, boolean, text, boolean, boolean);
-- ════════════════════════════════════════════════════════════════════

BEGIN;

CREATE OR REPLACE FUNCTION public.session_followup_edit(
  p_id           uuid,
  p_date         date    DEFAULT NULL,    -- NULL = بلا تغيير
  p_provider     uuid    DEFAULT NULL,    -- يُقرأ فقط مع p_set_provider
  p_set_provider boolean DEFAULT false,
  p_step         text    DEFAULT NULL,
  p_set_step     boolean DEFAULT false,
  p_notes        text    DEFAULT NULL,
  p_set_notes    boolean DEFAULT false,
  p_visit        boolean DEFAULT false)   -- كلُّ علاجات الزيارة نفسها
RETURNS jsonb LANGUAGE plpgsql SECURITY INVOKER SET search_path = public AS $$
DECLARE
  v_uid   uuid := auth.uid();
  s       public.ledger_sessions;
  r       public.ledger_sessions;
  v_step  text := NULLIF(btrim(regexp_replace(COALESCE(p_step, ''), '\s+', ' ', 'g')), '');
  v_notes text := NULLIF(btrim(COALESCE(p_notes, '')), '');
  v_today date := (now() AT TIME ZONE 'Asia/Damascus')::date;
  v_base  date;
  v_out   jsonb := '[]'::jsonb;
BEGIN
  SELECT * INTO s FROM public.ledger_sessions WHERE id = p_id AND doctor_id = v_uid;
  IF NOT FOUND OR s.parent_id IS NULL THEN RAISE EXCEPTION 'followup_edit_invalid' USING ERRCODE = 'P0001'; END IF;
  IF char_length(COALESCE(v_step, '')) > 80 OR char_length(COALESCE(v_notes, '')) > 2000 THEN
    RAISE EXCEPTION 'followup_text_too_long' USING ERRCODE = 'P0001';
  END IF;

  FOR r IN
    SELECT * FROM public.ledger_sessions k
     WHERE k.doctor_id = v_uid
       AND (k.id = s.id OR (COALESCE(p_visit, false) AND k.patient_id = s.patient_id AND k.parent_id IS NOT NULL
            AND k.created_at = s.created_at AND COALESCE(k.status, 'completed') = COALESCE(s.status, 'completed')))
     ORDER BY k.id FOR UPDATE
  LOOP
    IF p_date IS NOT NULL AND p_date IS DISTINCT FROM r.date THEN
      SELECT b.date INTO v_base FROM public.ledger_sessions b WHERE b.id = r.parent_id AND b.doctor_id = v_uid;
      IF p_date < v_base OR (COALESCE(r.status, 'completed') = 'planned' AND p_date < v_today) THEN
        RAISE EXCEPTION 'followup_date_invalid' USING ERRCODE = 'P0001';
      END IF;
    END IF;
    IF (p_date IS NOT NULL OR COALESCE(p_set_provider, false)) THEN
      PERFORM public.session_edit(r.id, NULL, p_date, p_provider, COALESCE(p_set_provider, false), NULL, NULL);
    END IF;
    IF COALESCE(p_set_step, false) OR COALESCE(p_set_notes, false) THEN
      UPDATE public.ledger_sessions
         SET description = CASE WHEN p_set_step THEN v_step ELSE description END,
             notes = CASE WHEN p_set_notes THEN v_notes ELSE notes END
       WHERE id = r.id AND doctor_id = v_uid
       RETURNING * INTO r;
      IF r.description IS NULL AND r.notes IS NULL THEN RAISE EXCEPTION 'followup_text_empty' USING ERRCODE = 'P0001'; END IF;
    END IF;
    SELECT v_out || jsonb_build_array(jsonb_build_object('id', k.id, 'date', k.date, 'provider_id', k.provider_id, 'description', k.description, 'notes', k.notes))
      INTO v_out FROM public.ledger_sessions k WHERE k.id = r.id;
  END LOOP;
  RETURN jsonb_build_object('sessions', v_out);
END $$;
REVOKE ALL ON FUNCTION public.session_followup_edit(uuid, date, uuid, boolean, text, boolean, text, boolean, boolean) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.session_followup_edit(uuid, date, uuid, boolean, text, boolean, text, boolean, boolean) TO authenticated;

COMMIT;

-- ── Verification ──
SELECT has_function_privilege('anon', 'public.session_followup_edit(uuid,date,uuid,boolean,text,boolean,text,boolean,boolean)', 'EXECUTE') AS anon_can;   -- false
