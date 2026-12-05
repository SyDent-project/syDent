-- ════════════════════════════════════════════════════════════════════════════
-- Migration 241 — جلساتُ المتابعة: «توقّف العلاج» · الإغلاقُ يلغي الزيارة المخطّطة · تاريخُ الزيارة يتبع موعدها من كل مسار
-- Date: 4 December 2026 | Idempotent: yes | rollback-tested first | applied before the matching client deploy
--
-- WHY (owner's review request, 4 Dec 2026 — «ابدا مع توصياتك»):
--   1. A treatment could be closed («اكتمل») while a planned next visit — and its appointment — stayed under it.
--   2. Linking a planned visit to an appointment from the appointments page left the visit on its old day
--      (the patient card wrote the day itself; M216 only follows a later move of the appointment).
--   3. Completing an appointment before its day from the appointments page wrote a completed follow-up dated
--      in the future.
--   4. A treatment that was abandoned (tooth extracted during endodontics · the patient never came back) had no
--      honest exit: «اكتمل» was the only way out of «قيد الإنجاز». CDT keeps a separate code for incomplete
--      endodontic therapy (D3332) and the NHS claim form records an incomplete course by its last visit.
--
-- WHAT:
--   ledger_sessions.followup_state gains 'stopped' («توقّف العلاج» — on the base session only, with or without
--     follow-ups); ledger_sessions.followup_reason (≤ 120 chars) holds the doctor's reason, only while stopped.
--   session_followup_set_state(session, state, reason DEFAULT NULL) replaces the two-argument function (dropped so
--     PostgREST never sees two candidates; a cached client calling with two named arguments resolves to this one).
--     'closed' and 'stopped' delete the treatment's PLANNED visits in the same call (their appointments stay) and
--     return how many («dropped»). 'stopped' is allowed without follow-ups; 'closed' still needs a visit that happened.
--   session_followup_add(…, close => true) deletes the planned visits too; any state written by the three RPCs
--     clears a stale reason.
--   ledger_sessions_followup_guard (BEFORE INSERT OR UPDATE) — the M210 function literally, plus:
--     • a PLANNED follow-up that gets an appointment takes that appointment's day when it is today or later
--       (one rule for every linking path: patient card · appointments page · dashboard);
--     • a COMPLETED follow-up never carries a day after tomorrow (Damascus) — it is written as today;
--     • followup_reason is cleared whenever the state is not 'stopped'.
--   ledger_sessions_followup_after_delete — the M214 function literally, plus: a stopped treatment stays stopped
--     when its last follow-up is deleted (deleting a visit record does not restart a treatment).
--
-- SAFETY: SECURITY INVOKER everywhere (RLS and the subscription gate as they are) · authenticated only · no money
--   touched (follow-up rows are cost = 0 by constraint; no existing financial function changes) · additive column.
-- ROLLBACK: re-run the function bodies from 210 ([3] guard · [5] add), 211 (set_state — after
--   DROP FUNCTION public.session_followup_set_state(uuid, text, text)), 213 (plan) and 214 (after_delete); then
--   UPDATE public.ledger_sessions SET followup_state = 'closed' WHERE followup_state = 'stopped' AND EXISTS (child),
--   = NULL otherwise; restore the M210 state constraint; DROP the reason constraint and column.
-- ════════════════════════════════════════════════════════════════════════════

BEGIN;

-- [1] الحالةُ الثالثة وسببُها
ALTER TABLE public.ledger_sessions ADD COLUMN IF NOT EXISTS followup_reason text;

ALTER TABLE public.ledger_sessions DROP CONSTRAINT IF EXISTS ledger_sessions_followup_state_valid;
ALTER TABLE public.ledger_sessions
  ADD CONSTRAINT ledger_sessions_followup_state_valid
  CHECK (followup_state IS NULL
      OR (followup_state = ANY (ARRAY['open'::text, 'closed'::text, 'stopped'::text]) AND parent_id IS NULL AND status = 'completed'));

ALTER TABLE public.ledger_sessions DROP CONSTRAINT IF EXISTS ledger_sessions_followup_reason_valid;
ALTER TABLE public.ledger_sessions
  ADD CONSTRAINT ledger_sessions_followup_reason_valid
  CHECK (followup_reason IS NULL
      OR (followup_state IS NOT NULL AND followup_state = 'stopped' AND char_length(followup_reason) BETWEEN 1 AND 120));

COMMENT ON COLUMN public.ledger_sessions.followup_state IS
  'M210/M241: على الجلسة الأساسية وحدها — open (قيد الإنجاز) · closed (اكتمل العلاج) · stopped (توقّف ولم يكتمل) · NULL (جلسة عادية). عرضيٌّ: لا يدخل أي حساب مالي.';
COMMENT ON COLUMN public.ledger_sessions.followup_reason IS
  'M241: سببُ توقّف العلاج (followup_state = stopped وحدها) — نصٌّ قصير يكتبه الطبيب. عرضيٌّ.';

-- [2] الحارس: M210 حرفياً + يومُ الموعد للزيارة المخطّطة · لا متابعةَ منجزة بيومٍ لم يأتِ · السببُ مع «توقّف» وحدها
CREATE OR REPLACE FUNCTION public.ledger_sessions_followup_guard()
RETURNS trigger LANGUAGE plpgsql SET search_path = public AS $$
DECLARE b RECORD; v_today date; v_day date;
BEGIN
  IF TG_OP = 'UPDATE' AND NEW.parent_id IS DISTINCT FROM OLD.parent_id THEN
    RAISE EXCEPTION 'followup_link_fixed' USING ERRCODE = 'P0001';
  END IF;

  IF NEW.parent_id IS NOT NULL THEN
    IF TG_OP = 'INSERT'
       OR NEW.doctor_id IS DISTINCT FROM OLD.doctor_id OR NEW.patient_id IS DISTINCT FROM OLD.patient_id
       OR NEW.currency IS DISTINCT FROM OLD.currency THEN
      SELECT s.doctor_id, s.patient_id, s.parent_id, s.status, s.currency INTO b
        FROM public.ledger_sessions s WHERE s.id = NEW.parent_id;
      IF NOT FOUND
         OR b.doctor_id IS DISTINCT FROM NEW.doctor_id
         OR b.patient_id IS DISTINCT FROM NEW.patient_id
         OR b.parent_id IS NOT NULL
         OR COALESCE(b.status, 'completed') <> 'completed'
         OR b.currency IS DISTINCT FROM NEW.currency THEN
        RAISE EXCEPTION 'followup_base_invalid' USING ERRCODE = 'P0001';
      END IF;
    END IF;
    /* M241 */
    v_today := (now() AT TIME ZONE 'Asia/Damascus')::date;
    IF COALESCE(NEW.status, 'completed') = 'planned' AND NEW.appointment_id IS NOT NULL
       AND (TG_OP = 'INSERT' OR NEW.appointment_id IS DISTINCT FROM OLD.appointment_id) THEN
      SELECT a.date INTO v_day FROM public.appointments a WHERE a.id = NEW.appointment_id;
      IF v_day IS NOT NULL AND v_day >= v_today THEN NEW.date := v_day; END IF;
    END IF;
    IF COALESCE(NEW.status, 'completed') = 'completed' AND NEW.date IS NOT NULL AND NEW.date > v_today + 1 THEN
      NEW.date := v_today;
    END IF;
    RETURN NEW;
  END IF;

  /* جلسةٌ عادية أو أساسية */
  IF TG_OP = 'UPDATE' AND (NEW.status IS DISTINCT FROM OLD.status
                        OR NEW.patient_id IS DISTINCT FROM OLD.patient_id
                        OR NEW.doctor_id IS DISTINCT FROM OLD.doctor_id) THEN
    IF EXISTS (SELECT 1 FROM public.ledger_sessions c WHERE c.parent_id = NEW.id) THEN
      IF COALESCE(NEW.status, 'completed') <> 'completed'
         OR NEW.patient_id IS DISTINCT FROM OLD.patient_id
         OR NEW.doctor_id IS DISTINCT FROM OLD.doctor_id THEN
        RAISE EXCEPTION 'followup_base_has_children' USING ERRCODE = 'P0001';
      END IF;
    ELSIF COALESCE(NEW.status, 'completed') <> 'completed' THEN
      NEW.followup_state := NULL;   /* لا متابعات والجلسةُ لم تعد منجزة ⇒ لا حالة */
    END IF;
  END IF;
  IF NEW.followup_state IS DISTINCT FROM 'stopped' THEN NEW.followup_reason := NULL; END IF;   /* M241 */
  RETURN NEW;
END $$;

-- [3] بعد الحذف: M214 حرفياً + «توقّف» يبقى بعد حذف آخر متابعة
CREATE OR REPLACE FUNCTION public.ledger_sessions_followup_after_delete()
RETURNS trigger LANGUAGE plpgsql SET search_path = public AS $$
BEGIN
  IF OLD.parent_id IS NOT NULL THEN
    UPDATE public.ledger_sessions b SET followup_state = NULL
     WHERE b.id = OLD.parent_id AND b.followup_state IS NOT NULL
       AND b.followup_state <> 'stopped'
       AND NOT (COALESCE(OLD.status, 'completed') = 'planned' AND b.followup_state = 'open')
       AND NOT EXISTS (SELECT 1 FROM public.ledger_sessions c WHERE c.parent_id = OLD.parent_id);
  END IF;
  RETURN NULL;
END $$;

-- [4] تسجيلُ متابعة: M210 حرفياً + «آخر جلسة» تلغي الزيارات المخطّطة
CREATE OR REPLACE FUNCTION public.session_followup_add(
  p_parent uuid, p_date date, p_provider uuid DEFAULT NULL, p_step text DEFAULT NULL,
  p_notes text DEFAULT NULL, p_close boolean DEFAULT false)
RETURNS jsonb LANGUAGE plpgsql SECURITY INVOKER SET search_path = public AS $$
DECLARE
  b       public.ledger_sessions;
  c       public.ledger_sessions;
  v_step  text := NULLIF(btrim(regexp_replace(COALESCE(p_step, ''), '\s+', ' ', 'g')), '');
  v_notes text := NULLIF(btrim(COALESCE(p_notes, '')), '');
  v_state text := CASE WHEN p_close THEN 'closed' ELSE 'open' END;
  v_today date := (now() AT TIME ZONE 'Asia/Damascus')::date;
  v_drop  int := 0;
BEGIN
  SELECT * INTO b FROM public.ledger_sessions
   WHERE id = p_parent AND doctor_id = (SELECT auth.uid()) FOR UPDATE;
  IF NOT FOUND OR b.parent_id IS NOT NULL OR COALESCE(b.status, 'completed') <> 'completed' THEN
    RAISE EXCEPTION 'followup_base_invalid' USING ERRCODE = 'P0001';
  END IF;
  IF p_date IS NULL OR p_date > v_today + 1 OR (b.date IS NOT NULL AND p_date < b.date) THEN
    RAISE EXCEPTION 'followup_date_invalid' USING ERRCODE = 'P0001';
  END IF;
  IF char_length(COALESCE(v_step, '')) > 80 OR char_length(COALESCE(v_notes, '')) > 2000 THEN
    RAISE EXCEPTION 'followup_text_too_long' USING ERRCODE = 'P0001';
  END IF;
  /* فحصُ FK لا يمرّ بـRLS — الطبيبُ المعالج من أطباء العيادة نفسها */
  IF p_provider IS NOT NULL AND NOT EXISTS (
       SELECT 1 FROM public.clinic_doctors d WHERE d.id = p_provider AND d.owner_id = b.doctor_id) THEN
    RAISE EXCEPTION 'followup_provider_invalid' USING ERRCODE = 'P0001';
  END IF;

  IF p_close THEN   /* M241: علاجٌ اكتمل لا زيارةَ قادمة له */
    DELETE FROM public.ledger_sessions k WHERE k.parent_id = b.id AND COALESCE(k.status, 'completed') = 'planned';
    GET DIAGNOSTICS v_drop = ROW_COUNT;
  END IF;

  INSERT INTO public.ledger_sessions
    (doctor_id, patient_id, type, description, cost, date, notes, status, provider_id, currency, parent_id)
  VALUES
    (b.doctor_id, b.patient_id,
     left('متابعة — ' || COALESCE(NULLIF(btrim(b.type), ''), 'علاج'), 200),
     v_step, 0, p_date, v_notes, 'completed', COALESCE(p_provider, b.provider_id), b.currency, b.id)
  RETURNING * INTO c;

  UPDATE public.ledger_sessions SET followup_state = v_state WHERE id = b.id;

  RETURN jsonb_build_object('session', to_jsonb(c), 'state', v_state, 'dropped', v_drop);
END $$;

REVOKE ALL ON FUNCTION public.session_followup_add(uuid, date, uuid, text, text, boolean) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.session_followup_add(uuid, date, uuid, text, text, boolean) TO authenticated;

-- [5] حالةُ العلاج: open · closed · stopped (مع سبب) · NULL
DROP FUNCTION IF EXISTS public.session_followup_set_state(uuid, text);

CREATE OR REPLACE FUNCTION public.session_followup_set_state(p_session uuid, p_state text, p_reason text DEFAULT NULL)
RETURNS jsonb LANGUAGE plpgsql SECURITY INVOKER SET search_path = public AS $$
DECLARE
  b        public.ledger_sessions;
  kids     boolean;
  v_reason text := NULLIF(btrim(regexp_replace(COALESCE(p_reason, ''), '\s+', ' ', 'g')), '');
  v_drop   int := 0;
BEGIN
  IF p_state IS NOT NULL AND NOT (p_state = ANY (ARRAY['open'::text, 'closed'::text, 'stopped'::text])) THEN
    RAISE EXCEPTION 'followup_state_invalid' USING ERRCODE = 'P0001';
  END IF;
  IF char_length(COALESCE(v_reason, '')) > 120 THEN
    RAISE EXCEPTION 'followup_text_too_long' USING ERRCODE = 'P0001';
  END IF;
  SELECT * INTO b FROM public.ledger_sessions
   WHERE id = p_session AND doctor_id = (SELECT auth.uid()) FOR UPDATE;
  IF NOT FOUND OR b.parent_id IS NOT NULL OR COALESCE(b.status, 'completed') <> 'completed' THEN
    RAISE EXCEPTION 'followup_base_invalid' USING ERRCODE = 'P0001';
  END IF;
  /* «اكتمل» يشترط زيارةً تمّت (المخطّطةُ لم تحدث) — كما M211 لمن له متابعاتٌ منجزة، وأدقّ لمن له مخطّطةٌ فقط */
  IF p_state = 'closed' AND NOT EXISTS (
       SELECT 1 FROM public.ledger_sessions c WHERE c.parent_id = b.id AND COALESCE(c.status, 'completed') = 'completed') THEN
    RAISE EXCEPTION 'followup_base_invalid' USING ERRCODE = 'P0001';
  END IF;
  kids := EXISTS (SELECT 1 FROM public.ledger_sessions c WHERE c.parent_id = b.id);
  IF p_state IS NULL AND kids THEN
    RAISE EXCEPTION 'followup_base_has_children' USING ERRCODE = 'P0001';
  END IF;
  IF p_state IN ('closed', 'stopped') THEN   /* علاجٌ انتهى (اكتمل أو توقّف) لا زيارةَ قادمة له — موعدُها يبقى بالمواعيد */
    DELETE FROM public.ledger_sessions k WHERE k.parent_id = b.id AND COALESCE(k.status, 'completed') = 'planned';
    GET DIAGNOSTICS v_drop = ROW_COUNT;
  END IF;
  UPDATE public.ledger_sessions
     SET followup_state = p_state, followup_reason = CASE WHEN p_state = 'stopped' THEN v_reason END
   WHERE id = b.id RETURNING * INTO b;
  RETURN jsonb_build_object('id', b.id, 'state', b.followup_state, 'reason', b.followup_reason, 'dropped', v_drop);
END $$;

REVOKE ALL ON FUNCTION public.session_followup_set_state(uuid, text, text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.session_followup_set_state(uuid, text, text) TO authenticated;

COMMIT;

NOTIFY pgrst, 'reload schema';

-- التحقق (يدوياً):
-- SELECT pg_get_function_identity_arguments(oid) FROM pg_proc WHERE proname = 'session_followup_set_state';   -- صفٌّ واحد: uuid, text, text
-- SELECT has_function_privilege('anon','public.session_followup_set_state(uuid,text,text)','EXECUTE');          -- false
-- SELECT has_function_privilege('authenticated','public.session_followup_set_state(uuid,text,text)','EXECUTE'); -- true
