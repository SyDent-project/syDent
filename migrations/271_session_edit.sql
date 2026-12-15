-- ═══════════════════════════════════════════════════════════════════════
-- M271 (15/12/2026) — تعديلُ الجلسة: الطبيب · السعر · التاريخ (زر ✏️ جنب 🗑️ بجدول الجلسات)
--
-- طلبُ المالك (15/12/2026): «بدي صير اقدر عدل على الجلسة… الدكتور السعر… بدون ما اثر على شي».
-- حقولٌ ثلاثة فقط؛ العلاجُ والسنُّ والحالةُ والعملةُ لا تُعدَّل من هنا (المخطط · الإكمال · قفلُ العملة).
--
-- session_edit — تعديلٌ ذرّي واحد (SECURITY INVOKER: RLS والبوابةُ كما هي):
--   • الجلسة + توزيعاتُ دفعاتها (payment_splits.provider_id) + طلباتُ المخبر المربوطة + صفُّ المخطّط
--     الذي يمثّلها — حتى لا تبقى حصةُ الطبيب القديم بالتقارير.
--   • الرفض: سعرٌ سالب · سعرُ جلسة متابعة (دائماً صفر — M210) · سعرٌ أقلّ من توزيعٍ يدوي عليها
--     (التوزيعُ اليدوي محفوظ بإعادة التوزيع فكان سيزيد عن السعر) · منجزةٌ بتاريخٍ بالمستقبل ·
--     مخطّطةٌ مربوطة بموعد (تاريخُها تاريخُ الموعد) · طبيبٌ ليس من العيادة.
--   • إعادةُ توزيع الدفعات (FIFO) تبقى بالعميل بعد النجاح كما بعد الحذف — الطبقةُ المالية لا تُمسّ.
-- _staff_permissions_ok: المفتاحُ الجديد 'act.edit-session' (افتراضياً: المالك والأطباء).
--
-- Rollback: DROP FUNCTION public.session_edit(uuid, numeric, date, uuid, boolean, text, text);
--   ثم دالةُ _staff_permissions_ok من migrations/232_perm_dash_income.sql (بعد
--   UPDATE public.clinic_employees SET permissions = NULLIF(permissions - 'act.edit-session', '{}'::jsonb)
--   WHERE permissions ? 'act.edit-session';)
-- ═══════════════════════════════════════════════════════════════════════

BEGIN;

CREATE OR REPLACE FUNCTION public._staff_permissions_ok(p JSONB)
RETURNS BOOLEAN
LANGUAGE plpgsql IMMUTABLE SET search_path = public
AS $$
DECLARE k TEXT; v JSONB;
BEGIN
  IF p IS NULL THEN RETURN true; END IF;
  IF jsonb_typeof(p) <> 'object' THEN RETURN false; END IF;
  FOR k, v IN SELECT * FROM jsonb_each(p) LOOP
    IF k NOT IN ('patients','appointments','treatments','doctors','labs','radiology',
                 'accounting','expenses','payouts','provider-reports','inventory',
                 'audit-log','act.delete-patient','act.edit-session','dash.income') THEN RETURN false; END IF;
    IF jsonb_typeof(v) <> 'boolean' THEN RETURN false; END IF;
  END LOOP;
  RETURN true;
END; $$;

REVOKE ALL ON FUNCTION public._staff_permissions_ok(jsonb) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public._staff_permissions_ok(jsonb) TO authenticated, service_role;

CREATE OR REPLACE FUNCTION public.session_edit(
  p_id           UUID,
  p_cost         NUMERIC,    -- NULL = بلا تغيير
  p_date         DATE,       -- NULL = بلا تغيير
  p_provider     UUID,       -- يُقرأ فقط إن p_set_provider
  p_set_provider BOOLEAN,
  p_ts_surface   TEXT,       -- سطحُ صفّ المخطّط الذي يمثّل الجلسة (centerSurface بالعميل) أو NULL
  p_ts_key       TEXT        -- مفتاحُ علاجه (sessionTreatmentKey) أو NULL
)
RETURNS JSONB
LANGUAGE plpgsql SECURITY INVOKER SET search_path = public
AS $$
DECLARE
  v_uid    UUID := auth.uid();
  s        public.ledger_sessions%ROWTYPE;
  v_today  DATE := (now() AT TIME ZONE 'Asia/Damascus')::date;
  v_cost   NUMERIC;
  v_date   DATE;
  v_prov   UUID;
  v_manual NUMERIC;
  v_labs   INT := 0;
  v_ts     INT := 0;
  v_splits INT := 0;
BEGIN
  IF v_uid IS NULL THEN RAISE EXCEPTION 'session_edit_auth' USING ERRCODE = '42501'; END IF;
  SELECT * INTO s FROM public.ledger_sessions WHERE id = p_id AND doctor_id = v_uid FOR UPDATE;
  IF NOT FOUND THEN RAISE EXCEPTION 'session_not_found' USING ERRCODE = 'P0002'; END IF;

  v_cost := COALESCE(round(p_cost, 2), s.cost);
  v_date := COALESCE(p_date, s.date);
  v_prov := CASE WHEN COALESCE(p_set_provider, false) THEN p_provider ELSE s.provider_id END;

  IF v_cost IS NULL OR v_cost < 0 THEN RAISE EXCEPTION 'session_cost_invalid' USING ERRCODE = 'P0001'; END IF;
  IF s.parent_id IS NOT NULL AND v_cost IS DISTINCT FROM s.cost THEN
    RAISE EXCEPTION 'session_followup_cost' USING ERRCODE = 'P0001';
  END IF;
  IF v_date IS DISTINCT FROM s.date THEN
    IF COALESCE(s.status, 'completed') = 'completed' AND v_date > v_today THEN
      RAISE EXCEPTION 'session_date_future' USING ERRCODE = 'P0001';
    END IF;
    IF COALESCE(s.status, 'completed') = 'planned' AND s.appointment_id IS NOT NULL THEN
      RAISE EXCEPTION 'session_date_appt' USING ERRCODE = 'P0001';
    END IF;
  END IF;
  IF v_prov IS DISTINCT FROM s.provider_id AND v_prov IS NOT NULL
     AND NOT EXISTS (SELECT 1 FROM public.clinic_doctors d WHERE d.id = v_prov AND d.owner_id = v_uid) THEN
    RAISE EXCEPTION 'session_provider_invalid' USING ERRCODE = 'P0001';
  END IF;

  IF v_cost < s.cost THEN
    SELECT COALESCE(sum(ps.amount), 0) INTO v_manual
      FROM public.payment_splits ps
      JOIN public.ledger_payments lp ON lp.id = ps.payment_id
     WHERE ps.session_id = s.id AND ps.doctor_id = v_uid
       AND ps.is_unearned = false AND lp.manual_allocation = true;
    IF v_cost < v_manual - 0.005 THEN
      RAISE EXCEPTION 'session_cost_below_manual:%', v_manual USING ERRCODE = 'P0001';
    END IF;
  END IF;

  IF v_cost IS NOT DISTINCT FROM s.cost AND v_date IS NOT DISTINCT FROM s.date
     AND v_prov IS NOT DISTINCT FROM s.provider_id THEN
    RETURN jsonb_build_object('changed', false);
  END IF;

  UPDATE public.ledger_sessions SET cost = v_cost, date = v_date, provider_id = v_prov
   WHERE id = s.id AND doctor_id = v_uid;

  IF v_prov IS DISTINCT FROM s.provider_id THEN
    UPDATE public.payment_splits SET provider_id = v_prov
     WHERE session_id = s.id AND doctor_id = v_uid AND provider_id IS DISTINCT FROM v_prov;
    GET DIAGNOSTICS v_splits = ROW_COUNT;
    UPDATE public.lab_orders SET provider_id = v_prov
     WHERE session_id = s.id AND doctor_id = v_uid AND provider_id IS NOT DISTINCT FROM s.provider_id;
    GET DIAGNOSTICS v_labs = ROW_COUNT;
    IF s.tooth_num IS NOT NULL AND p_ts_surface IS NOT NULL AND p_ts_key IS NOT NULL THEN
      UPDATE public.teeth_status SET provider_id = v_prov
       WHERE doctor_id = v_uid AND patient_id = s.patient_id AND tooth_num = s.tooth_num
         AND surface = p_ts_surface AND treatment_key = p_ts_key AND unit_id IS NULL
         AND provider_id IS NOT DISTINCT FROM s.provider_id;
      GET DIAGNOSTICS v_ts = ROW_COUNT;
    END IF;
  END IF;

  RETURN jsonb_build_object('changed', true,
    'old', jsonb_build_object('cost', s.cost, 'date', s.date, 'provider_id', s.provider_id),
    'new', jsonb_build_object('cost', v_cost, 'date', v_date, 'provider_id', v_prov),
    'splits', v_splits, 'labs', v_labs, 'teeth', v_ts);
END $$;

REVOKE ALL ON FUNCTION public.session_edit(uuid, numeric, date, uuid, boolean, text, text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.session_edit(uuid, numeric, date, uuid, boolean, text, text) TO authenticated, service_role;

COMMIT;
