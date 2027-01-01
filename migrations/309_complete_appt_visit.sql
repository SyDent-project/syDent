-- ═══════════════════════════════════════════════════════════════════════
-- M309 (01/01/2027) — إنهاءُ الموعد بمعاملةٍ واحدة: العلاجات + فكُّ ما لم يُنجز + «مكتمل» + ختمُ الخروج
--
-- بلاغُ المالك (31/12/2026، ربا): «خرج + إكمال المحدد» ← العلاجُ صار «منجز» والموعدُ بقي «على الكرسي» وزرُّ «خرج» ظاهر.
-- السجلّ: PATCH الجلسة وصل 14:22:12، تُركت الصفحةُ 14:22:15 أثناء قراءات الحسابات، وPATCH الموعد لم يُرسَل أبداً.
-- M277 قدّم الختمَ خطوةً؛ وبقيت الفجوةُ لأن الجلسة والموعد كتابتان منفصلتان بينهما ثوانٍ. هنا كتابةٌ واحدة: كلُّها أو لا شيء.
--
-- SECURITY INVOKER: سياساتُ الجدولين (عزلُ العيادة · وضعُ القراءة) تحكم كما في كتابة الصفحة، وكلُّ صفٍّ لم يُكتب يُلغي المعاملة
-- (RLS يُرجع صفر صفوف بلا خطأ — فالعددُ يُفحص).
--   p_sessions  علاجاتُ الموعد التي أُنجزت (مخطّطة ⇐ منجزة؛ المنجزُ أصلاً لا يُمسّ — إعادةُ المحاولة بعد انقطاع الردّ آمنة)
--   p_detach    مخطّطٌ لم يُنجز ⇒ يُفكّ من الموعد
--   p_complete  الموعدُ «مكتمل» (كلُّ علاجاته أُنجزت) · p_stamp ختمُ الخروج (لا يُكتب فوق ختمٍ قائم)
--   p_unify     طبيبُ الموعد لكل العلاجات
-- تاريخُ زيارة المتابعة = يومُ موعدها، ولا يتجاوز اليوم (M213/M241). المالُ لا يُمسّ هنا.
--
-- Rollback: DROP FUNCTION public.complete_appt_visit(uuid, uuid[], uuid[], boolean, timestamptz, boolean);
-- ═══════════════════════════════════════════════════════════════════════

BEGIN;

CREATE OR REPLACE FUNCTION public.complete_appt_visit(
  p_appt uuid, p_sessions uuid[] DEFAULT '{}', p_detach uuid[] DEFAULT '{}',
  p_complete boolean DEFAULT false, p_stamp timestamptz DEFAULT NULL, p_unify boolean DEFAULT false)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY INVOKER
SET search_path = public
AS $$
DECLARE
  v_uid   uuid := auth.uid();
  v_today date := (now() AT TIME ZONE 'Asia/Damascus')::date;
  v_sess  uuid[] := COALESCE(p_sessions, '{}');
  v_det   uuid[] := COALESCE(p_detach, '{}');
  v_want  int;
  v_n     int;
  v_detached int := 0;
  a       RECORD;
BEGIN
  IF v_uid IS NULL THEN RAISE EXCEPTION 'visit_not_allowed' USING ERRCODE = 'P0001'; END IF;
  IF v_sess && v_det THEN RAISE EXCEPTION 'visit_bad_request' USING ERRCODE = 'P0001'; END IF;

  SELECT id, date, provider_id, is_planned INTO a
    FROM public.appointments WHERE id = p_appt AND doctor_id = v_uid FOR UPDATE;
  IF NOT FOUND THEN RAISE EXCEPTION 'visit_appt_missing' USING ERRCODE = 'P0001'; END IF;
  IF a.is_planned THEN RAISE EXCEPTION 'visit_appt_planned' USING ERRCODE = 'P0001'; END IF;

  SELECT count(DISTINCT x) INTO v_want FROM unnest(v_sess) x;
  IF v_want > 0 THEN
    UPDATE public.ledger_sessions s
       SET status = 'completed',
           provider_id = CASE WHEN p_unify AND a.provider_id IS NOT NULL THEN a.provider_id ELSE s.provider_id END,
           date = CASE WHEN s.parent_id IS NOT NULL AND a.date IS NOT NULL THEN LEAST(a.date, v_today) ELSE s.date END
     WHERE s.id = ANY (v_sess) AND s.doctor_id = v_uid AND s.appointment_id = p_appt AND s.status = 'planned';
    SELECT count(*) INTO v_n FROM public.ledger_sessions s
     WHERE s.id = ANY (v_sess) AND s.doctor_id = v_uid AND s.appointment_id = p_appt AND s.status = 'completed';
    IF v_n <> v_want THEN RAISE EXCEPTION 'visit_session_missing' USING ERRCODE = 'P0001'; END IF;
  END IF;

  IF cardinality(v_det) > 0 THEN
    UPDATE public.ledger_sessions s SET appointment_id = NULL
     WHERE s.id = ANY (v_det) AND s.doctor_id = v_uid AND s.appointment_id = p_appt AND s.status = 'planned';
    GET DIAGNOSTICS v_detached = ROW_COUNT;
  END IF;

  IF p_complete OR p_stamp IS NOT NULL THEN
    UPDATE public.appointments t
       SET status = CASE WHEN p_complete THEN 'completed' ELSE t.status END,
           dismissed_at = COALESCE(t.dismissed_at, p_stamp)
     WHERE t.id = p_appt AND t.doctor_id = v_uid;
    GET DIAGNOSTICS v_n = ROW_COUNT;
    IF v_n <> 1 THEN RAISE EXCEPTION 'visit_not_allowed' USING ERRCODE = 'P0001'; END IF;
  END IF;

  RETURN (SELECT jsonb_build_object('status', t.status, 'dismissed_at', t.dismissed_at, 'completed', v_want, 'detached', v_detached)
            FROM public.appointments t WHERE t.id = p_appt);
END $$;

COMMENT ON FUNCTION public.complete_appt_visit(uuid, uuid[], uuid[], boolean, timestamptz, boolean) IS
  'M309: إنهاءُ الموعد بمعاملةٍ واحدة — العلاجاتُ المنجزة وفكُّ الباقي و«مكتمل» وختمُ الخروج معاً أو لا شيء.';

REVOKE ALL ON FUNCTION public.complete_appt_visit(uuid, uuid[], uuid[], boolean, timestamptz, boolean) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.complete_appt_visit(uuid, uuid[], uuid[], boolean, timestamptz, boolean) TO authenticated, service_role;

COMMIT;
