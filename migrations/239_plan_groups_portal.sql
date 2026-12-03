-- ═════════════════════════════════════════════════════════════════════════════════════════════
-- Migration 239 — ج3: البوابةُ تقرأ البدائلَ مجموعةً مجموعة (والموافقاتُ بـM240)
-- Date: 3 December 2026 | Idempotent: yes (CREATE OR REPLACE) | Applied via Supabase MCP (rollback-tested first)
--
-- WHY: since ج1 (M237) every problem (tooth / bridge unit / denture) has its own alternatives and its own adoption.
--   Two server readers still used the pre-ج1 patient-wide rule «>1 distinct plan_option anywhere»:
--   • portal_info hid the WHOLE plan from the patient while any one tooth still had open alternatives — even the
--     items already adopted, with their totals;
--   • _consent_sync skipped every alternative of the patient while any group anywhere was open (fixed by M240).
--
-- WHAT:
--   _plan_open_groups(owner, patient) → text[]   the open groups: planned non-follow-up rows of one group
--       (plan_group::text, or 'P' for the legacy patient-wide group) carrying ≥2 distinct letters (plan_option +
--       plan_also bits). Same rule as the patient card (planOptGroups/planGroupLetters). Internal: no grant.
--   portal_info: «items/totals» = everything planned except rows of open groups (the adopted plan, as before);
--       new «groups»: per open group its options (letter, items, per-currency totals) and «rec» — the recommended
--       letter (M238), only while it still exists. pending_options stays (= an open group exists) so portal pages
--       cached before this release keep showing their notice instead of a partial plan. Everything else is the M217
--       function literally.
--   (_consent_sync follows in M240 — kept apart so no migration that defines it mentions the settings table.)
--
-- SAFETY: no table, no column, no RLS change, zero writes added. portal_info stays SECURITY DEFINER · STABLE ·
--   search_path=public · anon/authenticated; the amounts it adds are the planned costs it already returned before
--   ج1 for the same rows (plan prices, behind the clinic's «show plan» switch — never the balance).
-- ROLLBACK: roll M240 back first, then re-run 217_portal_history_followups.sql and
--   DROP FUNCTION public._plan_open_groups(uuid, uuid).
-- ═════════════════════════════════════════════════════════════════════════════════════════════

BEGIN;

CREATE OR REPLACE FUNCTION public._plan_open_groups(p_owner UUID, p_patient UUID)
RETURNS TEXT[]
LANGUAGE sql STABLE SET search_path = public
AS $$
  SELECT COALESCE(array_agg(x.gk ORDER BY x.gk), '{}'::text[])
    FROM (SELECT COALESCE(s.plan_group::text, 'P') AS gk
            FROM public.ledger_sessions s
            CROSS JOIN LATERAL (SELECT o FROM generate_series(1, 3) o
                                 WHERE o = s.plan_option OR (COALESCE(s.plan_also, 0) & (1 << (o - 1))) <> 0) l
           WHERE s.doctor_id = p_owner AND s.patient_id = p_patient
             AND COALESCE(s.status, 'completed') = 'planned' AND s.parent_id IS NULL
             AND s.plan_option BETWEEN 1 AND 3
           GROUP BY 1
          HAVING count(DISTINCT l.o) > 1) x;
$$;
REVOKE ALL ON FUNCTION public._plan_open_groups(uuid, uuid) FROM PUBLIC, anon, authenticated;

CREATE OR REPLACE FUNCTION public.portal_info(p_token TEXT)
RETURNS JSONB
LANGUAGE plpgsql SECURITY DEFINER STABLE SET search_path = public
AS $$
DECLARE
  v        RECORD;
  cs       RECORD;
  v_today  DATE := (now() AT TIME ZONE 'Asia/Damascus')::date;
  v_out    JSONB;
  v_appts  JSONB;
  v_plan   JSONB;
  v_bal    JSONB;
  v_notes  JSONB;
  v_intake TEXT;
  v_ik     JSONB;
  v_open   TEXT[];   -- M239: open alternatives groups (replaces v_opts)
  v_hist   JSONB;
  v_htot   INT;
BEGIN
  IF p_token IS NULL OR p_token !~ '^[0-9a-f]{64}$' THEN RETURN NULL; END IF;
  SELECT pp.id, pp.owner_id, pp.patient_id, pp.expires_at, pp.revoked_at, p.name AS patient_name
    INTO v
    FROM public.patient_portals pp
    JOIN public.patients p ON p.id = pp.patient_id AND p.doctor_id = pp.owner_id
   WHERE pp.token = p_token LIMIT 1;
  IF NOT FOUND THEN RETURN NULL; END IF;
  IF NOT public._intake_clinic_open(v.owner_id) THEN RETURN NULL; END IF;

  SELECT c.clinic_name, c.clinic_phone,
         COALESCE(c.portal_show_appts, true)    AS show_appts,
         COALESCE(c.portal_show_plan, true)     AS show_plan,
         COALESCE(c.portal_show_balance, false) AS show_balance,
         COALESCE(c.portal_show_notes, true)    AS show_notes,
         COALESCE(c.portal_show_history, true)  AS show_history,
         COALESCE(c.portal_allow_changes, false) AS allow_changes,
         COALESCE(c.portal_cancel_mode, 'direct') AS cancel_mode,
         COALESCE(c.portal_cutoff_hours, 24)    AS cutoff_hours,
         c.portal_msg_cancelled AS msg_cancelled, c.portal_msg_requested AS msg_requested, c.portal_msg_too_late AS msg_too_late,
         c.portal_msg_rejected AS msg_rejected
    INTO cs FROM public.clinic_settings c WHERE c.owner_id = v.owner_id;
  IF NOT FOUND THEN
    SELECT NULL::text AS clinic_name, NULL::text AS clinic_phone,
           true AS show_appts, true AS show_plan, false AS show_balance, true AS show_notes,
           true AS show_history, false AS allow_changes, 'direct'::text AS cancel_mode, 24 AS cutoff_hours,
           NULL::text AS msg_cancelled, NULL::text AS msg_requested, NULL::text AS msg_too_late, NULL::text AS msg_rejected INTO cs;
  END IF;

  IF v.revoked_at IS NOT NULL THEN
    RETURN jsonb_build_object('status', 'revoked', 'clinic_name', cs.clinic_name, 'clinic_phone', cs.clinic_phone);
  END IF;
  IF v.expires_at < now() THEN
    RETURN jsonb_build_object('status', 'expired', 'clinic_name', cs.clinic_name, 'clinic_phone', cs.clinic_phone);
  END IF;

  v_out := jsonb_build_object(
    'status', 'ok',
    'clinic_name', cs.clinic_name, 'clinic_phone', cs.clinic_phone,
    'patient_name', v.patient_name,
    'expires_at', v.expires_at,
    'show', jsonb_build_object('appts', cs.show_appts, 'plan', cs.show_plan, 'balance', cs.show_balance, 'notes', cs.show_notes,
                               'history', cs.show_history, 'changes', (cs.allow_changes AND cs.show_appts))
  );

  -- ── appointments: upcoming (today onward, still live) + past 12 months ──
  IF cs.show_appts THEN
    SELECT jsonb_build_object(
      'upcoming', COALESCE((
        SELECT jsonb_agg(jsonb_build_object(
                 'id', a.id, 'date', a.date, 'time', to_char(a.time, 'HH24:MI'), 'duration', a.duration,
                 -- M187: the cutoff is decided here (clinic clock · Asia/Damascus); portal_appt_change re-checks it on write
                 'can_change', (((a.date + COALESCE(a.time, '00:00'::time)) AT TIME ZONE 'Asia/Damascus') - now()) >= make_interval(hours => cs.cutoff_hours),
                 'open_request', (SELECT r.kind FROM public.portal_requests r
                                   WHERE r.appointment_id = a.id AND r.owner_id = v.owner_id AND r.status = 'new' AND r.applied = false
                                   ORDER BY r.created_at DESC LIMIT 1),
                 -- M189: the slot the patient asked for (shown back to him as «طلبك نقله إلى …»)
                 'open_request_at', (SELECT to_char(r.requested_date, 'YYYY-MM-DD') || ' ' || to_char(r.requested_time, 'HH24:MI')
                                       FROM public.portal_requests r
                                      WHERE r.appointment_id = a.id AND r.owner_id = v.owner_id AND r.status = 'new' AND r.applied = false
                                        AND r.kind = 'change' AND r.requested_date IS NOT NULL AND r.requested_time IS NOT NULL
                                      ORDER BY r.created_at DESC LIMIT 1),
                 -- M191: the clinic rejected his latest request on this appointment (last 7 days, nothing open now) ⇒ the page says so
                 'last_rejected', (SELECT r.kind FROM public.portal_requests r
                                    WHERE r.appointment_id = a.id AND r.owner_id = v.owner_id AND r.status = 'dismissed'
                                      AND r.handled_at > now() - interval '7 days'
                                      AND NOT EXISTS (SELECT 1 FROM public.portal_requests q
                                                       WHERE q.appointment_id = a.id AND q.status = 'new' AND q.applied = false)
                                      AND NOT EXISTS (SELECT 1 FROM public.portal_requests q2
                                                       WHERE q2.appointment_id = a.id AND q2.created_at > r.created_at)
                                    ORDER BY r.created_at DESC LIMIT 1),
                 'type', a.type, 'status', a.status, 'confirmation', a.confirmation_status,
                 'doctor', d.name) ORDER BY a.date, a.time)
          FROM (SELECT * FROM public.appointments x
                 WHERE x.doctor_id = v.owner_id AND x.patient_id = v.patient_id AND x.is_planned = false
                   AND x.date >= v_today AND COALESCE(x.status, 'pending') NOT IN ('cancelled','broken','completed','no_show')
                 ORDER BY x.date, x.time LIMIT 20) a
          LEFT JOIN public.clinic_doctors d ON d.id = a.provider_id AND d.owner_id = v.owner_id), '[]'::jsonb),
      'past', COALESCE((
        SELECT jsonb_agg(jsonb_build_object(
                 'date', a.date, 'time', to_char(a.time, 'HH24:MI'), 'duration', a.duration,
                 'type', a.type, 'status', a.status, 'confirmation', a.confirmation_status,
                 'doctor', d.name) ORDER BY a.date DESC, a.time DESC)
          FROM (SELECT * FROM public.appointments x
                 WHERE x.doctor_id = v.owner_id AND x.patient_id = v.patient_id AND x.is_planned = false
                   AND x.date < v_today AND x.date >= v_today - 365
                 ORDER BY x.date DESC, x.time DESC LIMIT 20) a
          LEFT JOIN public.clinic_doctors d ON d.id = a.provider_id AND d.owner_id = v.owner_id), '[]'::jsonb)
    ) INTO v_appts;
    v_out := v_out || jsonb_build_object('appts', v_appts);
  END IF;

  -- ── M187: cancel / change requests — config only when the clinic switched it on (and appointments are shown) ──
  IF cs.allow_changes AND cs.show_appts THEN
    v_out := v_out || jsonb_build_object('changes', jsonb_build_object(
      'mode', cs.cancel_mode, 'cutoff_hours', cs.cutoff_hours,
      -- M189: the clinic's online-booking hours exist ⇒ the patient picks a real free slot (else morning/evening)
      'slots', EXISTS (SELECT 1 FROM public.booking_clinic_info(v.owner_id)),
      'tpl', jsonb_build_object('cancelled', cs.msg_cancelled, 'requested', cs.msg_requested, 'too_late', cs.msg_too_late, 'rejected', cs.msg_rejected)));
  END IF;

  -- ── M187: past treatments (CareStack «Past Treatment») — completed sessions only, last 24 months, 60 rows;
  --    amounts ride ONLY with the balance switch (no money leaks through history); internal notes never leave ──
  IF cs.show_history THEN
    SELECT count(*) INTO v_htot FROM public.ledger_sessions s
     WHERE s.doctor_id = v.owner_id AND s.patient_id = v.patient_id AND COALESCE(s.status, 'completed') = 'completed';
    SELECT COALESCE(jsonb_agg(jsonb_strip_nulls(jsonb_build_object(
             'date', h.d, 'type', h.type, 'tooth', h.tooth_num, 'arch', h.arch, 'teeth', h.unit_teeth, 'units', h.units, 'doctor', d.name,
             'fu', CASE WHEN h.parent_id IS NOT NULL THEN true END,   -- M217: زيارة متابعة ⇒ «ضمن العلاج» بالبوابة
             'cost', CASE WHEN cs.show_balance THEN h.cost END,
             'currency', CASE WHEN cs.show_balance THEN (CASE WHEN h.currency = 'USD' THEN 'USD' ELSE 'SYP' END) END))
             ORDER BY h.d DESC, h.created_at DESC), '[]'::jsonb)
      INTO v_hist
      FROM (SELECT s.type, s.tooth_num, s.units, s.cost, s.currency, s.provider_id, s.created_at,
                   COALESCE(s.date, (s.created_at AT TIME ZONE 'Asia/Damascus')::date) AS d,
                   s.arch, s.unit_teeth,  -- M205: بعد العمود 8 — «ORDER BY 8» أدناه يبقى على التاريخ
                   s.parent_id            -- M217: صفّ متابعة (بعد العمود 8 أيضاً)
              FROM public.ledger_sessions s
             WHERE s.doctor_id = v.owner_id AND s.patient_id = v.patient_id
               AND COALESCE(s.status, 'completed') = 'completed'
               AND COALESCE(s.date, (s.created_at AT TIME ZONE 'Asia/Damascus')::date) >= v_today - 730
             ORDER BY 8 DESC, s.created_at DESC LIMIT 60) h
      LEFT JOIN public.clinic_doctors d ON d.id = h.provider_id AND d.owner_id = v.owner_id;
    v_out := v_out || jsonb_build_object('history', jsonb_build_object('items', v_hist, 'more', v_htot > jsonb_array_length(v_hist)));
  END IF;

  -- ── plan (M239 · ج3): the adopted plan + each problem's open alternatives (Dentrix: alternates linked per
  --    problem, one marked «Recommended»). An OPEN group = planned non-follow-up rows of one group (plan_group, or
  --    the legacy patient-wide 'P') carrying ≥2 distinct letters (plan_option + plan_also bits). Rows of open groups
  --    leave items/totals and come back under groups: per letter its items + per-currency totals, and the group's
  --    recommended letter (M238 plan_rec, only while that letter still exists). Before M239 one open group hid the
  --    whole plan. pending_options = an open group exists ⇒ pages cached before M239 keep their notice. ──
  IF cs.show_plan THEN
    v_open := public._plan_open_groups(v.owner_id, v.patient_id);
    SELECT jsonb_build_object(
      'pending_options', cardinality(v_open) > 0,
      'items', COALESCE((
        SELECT jsonb_agg(jsonb_build_object(
                 'type', s.type, 'tooth', s.tooth_num, 'arch', s.arch, 'teeth', s.unit_teeth, 'phase', s.phase, 'units', s.units,
                 'cost', s.cost, 'currency', CASE WHEN s.currency = 'USD' THEN 'USD' ELSE 'SYP' END)
               ORDER BY COALESCE(s.phase, 9), s.date NULLS LAST, s.created_at)
          FROM public.ledger_sessions s
         WHERE s.doctor_id = v.owner_id AND s.patient_id = v.patient_id
           AND COALESCE(s.status, 'completed') = 'planned' AND s.parent_id IS NULL
           AND NOT (COALESCE(s.plan_option, 0) BETWEEN 1 AND 3 AND COALESCE(s.plan_group::text, 'P') = ANY (v_open))), '[]'::jsonb),
      'totals', COALESCE((
        SELECT jsonb_agg(jsonb_build_object('currency', t.cur, 'total', t.tot) ORDER BY t.cur DESC)
          FROM (SELECT CASE WHEN s.currency = 'USD' THEN 'USD' ELSE 'SYP' END cur, sum(COALESCE(s.cost, 0)) tot
                  FROM public.ledger_sessions s
                 WHERE s.doctor_id = v.owner_id AND s.patient_id = v.patient_id
                   AND COALESCE(s.status, 'completed') = 'planned' AND s.parent_id IS NULL
                   AND NOT (COALESCE(s.plan_option, 0) BETWEEN 1 AND 3 AND COALESCE(s.plan_group::text, 'P') = ANY (v_open))
                 GROUP BY 1) t), '[]'::jsonb),
      'groups', COALESCE((
        WITH r AS (
          SELECT s.*, COALESCE(s.plan_group::text, 'P') AS gk
            FROM public.ledger_sessions s
           WHERE s.doctor_id = v.owner_id AND s.patient_id = v.patient_id
             AND COALESCE(s.status, 'completed') = 'planned' AND s.parent_id IS NULL
             AND s.plan_option BETWEEN 1 AND 3 AND COALESCE(s.plan_group::text, 'P') = ANY (v_open)
        ), lo AS (
          SELECT r.*, l.o FROM r
            CROSS JOIN LATERAL (SELECT o FROM generate_series(1, 3) o
                                 WHERE o = r.plan_option OR (COALESCE(r.plan_also, 0) & (1 << (o - 1))) <> 0) l
        ), opt AS (
          SELECT lo.gk, lo.o,
                 jsonb_agg(jsonb_build_object(
                   'type', lo.type, 'tooth', lo.tooth_num, 'arch', lo.arch, 'teeth', lo.unit_teeth, 'phase', lo.phase, 'units', lo.units,
                   'cost', lo.cost, 'currency', CASE WHEN lo.currency = 'USD' THEN 'USD' ELSE 'SYP' END)
                   ORDER BY COALESCE(lo.phase, 9), lo.date NULLS LAST, lo.created_at) AS items
            FROM lo GROUP BY lo.gk, lo.o
        ), tot AS (
          SELECT t.gk, t.o, jsonb_agg(jsonb_build_object('currency', t.cur, 'total', t.tot) ORDER BY t.cur DESC) AS totals
            FROM (SELECT lo.gk, lo.o, CASE WHEN lo.currency = 'USD' THEN 'USD' ELSE 'SYP' END cur, sum(COALESCE(lo.cost, 0)) tot
                    FROM lo GROUP BY 1, 2, 3) t
           GROUP BY t.gk, t.o
        ), grp AS (
          SELECT r.gk, min(r.created_at) AS first,
                 (SELECT x.plan_rec FROM r x
                   WHERE x.gk = r.gk AND x.plan_rec BETWEEN 1 AND 3
                   ORDER BY x.created_at, x.id LIMIT 1) AS rec0
            FROM r GROUP BY r.gk
        )
        SELECT jsonb_agg(jsonb_build_object(
                 'rec', CASE WHEN EXISTS (SELECT 1 FROM opt WHERE opt.gk = grp.gk AND opt.o = grp.rec0) THEN grp.rec0 END,
                 'options', (SELECT jsonb_agg(jsonb_build_object('o', opt.o, 'items', opt.items, 'totals', tot.totals) ORDER BY opt.o)
                               FROM opt JOIN tot ON tot.gk = opt.gk AND tot.o = opt.o
                              WHERE opt.gk = grp.gk))
               ORDER BY (grp.gk = 'P') DESC, grp.first)
          FROM grp), '[]'::jsonb)
    ) INTO v_plan;
    v_out := v_out || jsonb_build_object('plan', v_plan);
  END IF;

  -- ── balance: computeFinancials per currency layer, literally ──────────
  --   completed = Σ cost of every non-planned session · paid = Σ payments
  --   a split is EARNED only if is_unearned=false AND it sits on a session whose
  --   status is exactly 'completed'; otherwise it is mobile credit (unearned).
  --   no splits in a layer ⇒ allocated = paid (legacy). refund eats unearned
  --   credit first, the rest re-opens earned balance. discount/write_off reduce.
  --   A layer is reported only when it carries money (bagMoney — v337).
  IF cs.show_balance THEN
    WITH ses AS (
      SELECT s.id, CASE WHEN s.currency = 'USD' THEN 'USD' ELSE 'SYP' END cur, COALESCE(s.cost, 0) cost,
             COALESCE(s.status, 'completed') st
        FROM public.ledger_sessions s WHERE s.doctor_id = v.owner_id AND s.patient_id = v.patient_id
    ), pay AS (
      SELECT CASE WHEN p.currency = 'USD' THEN 'USD' ELSE 'SYP' END cur, COALESCE(p.amount, 0) amount
        FROM public.ledger_payments p WHERE p.doctor_id = v.owner_id AND p.patient_id = v.patient_id
    ), spl AS (
      SELECT CASE WHEN sp.currency = 'USD' THEN 'USD' ELSE 'SYP' END cur, COALESCE(sp.amount, 0) amount,
             (COALESCE(sp.is_unearned, false) OR sp.session_id IS NULL OR COALESCE(se.st, '') <> 'completed') AS mobile
        FROM public.payment_splits sp
        LEFT JOIN ses se ON se.id = sp.session_id
       WHERE sp.doctor_id = v.owner_id AND sp.patient_id = v.patient_id
    ), adj AS (
      SELECT CASE WHEN a.currency = 'USD' THEN 'USD' ELSE 'SYP' END cur, a.kind, a.amount
        FROM public.account_adjustments a
       WHERE a.doctor_id = v.owner_id AND a.patient_id = v.patient_id AND a.amount > 0
    ), layers AS (
      SELECT c.cur,
        COALESCE((SELECT sum(cost) FROM ses WHERE cur = c.cur AND st <> 'planned'), 0) completed,
        COALESCE((SELECT sum(amount) FROM pay WHERE cur = c.cur), 0) paid,
        EXISTS (SELECT 1 FROM spl WHERE cur = c.cur) has_splits,
        COALESCE((SELECT sum(amount) FROM spl WHERE cur = c.cur AND NOT mobile), 0) allocated_raw,
        COALESCE((SELECT sum(amount) FROM spl WHERE cur = c.cur AND mobile), 0) unearned_raw,
        COALESCE((SELECT sum(amount) FROM adj WHERE cur = c.cur AND kind = 'refund'), 0) refunds,
        COALESCE((SELECT sum(amount) FROM adj WHERE cur = c.cur AND kind IN ('discount','write_off')), 0) reductions
      FROM (VALUES ('SYP'), ('USD')) c(cur)
    ), fin AS (
      SELECT l.cur, l.completed, l.paid, l.refunds, l.reductions, l.has_splits,
             CASE WHEN l.has_splits THEN l.allocated_raw ELSE l.paid END AS allocated,
             l.unearned_raw - LEAST(l.refunds, l.unearned_raw) AS unearned,
             (l.completed - l.reductions) - (CASE WHEN l.has_splits THEN l.allocated_raw ELSE l.paid END)
               + (l.refunds - LEAST(l.refunds, l.unearned_raw)) AS true_balance
        FROM layers l
    )
    SELECT COALESCE(jsonb_agg(jsonb_build_object(
             'currency', f.cur, 'completed', f.completed, 'paid', f.paid, 'reductions', f.reductions,
             'refunds', f.refunds, 'unearned', f.unearned, 'true_balance', f.true_balance) ORDER BY f.cur DESC), '[]'::jsonb)
      INTO v_bal
      FROM fin f
     WHERE f.completed <> 0 OR f.paid <> 0 OR f.allocated <> 0 OR f.unearned <> 0 OR f.reductions <> 0 OR f.refunds <> 0 OR f.has_splits;

    -- installment plans (ppPlanCalc, literally): covered = Σ same-currency
    -- payments dated on/after start_date, capped at total; k = floor(covered/inst);
    -- next due = start + k periods (monthly clamps to month end; weekly 7·k; biweekly 14·k).
    v_out := v_out || jsonb_build_object('balance', v_bal, 'installments', COALESCE((
      SELECT jsonb_agg(jsonb_build_object(
               'title', q.title, 'currency', q.cur, 'total', q.total, 'installment', q.inst, 'frequency', q.frequency,
               'covered', q.covered, 'remaining', GREATEST(0, q.total - q.covered),
               'count', CASE WHEN q.inst > 0 THEN ceil(q.total / q.inst) ELSE 0 END,
               'done', (q.covered >= q.total - 0.5),
               'next_due', CASE WHEN q.covered >= q.total - 0.5 OR q.inst <= 0 THEN NULL
                                WHEN q.frequency = 'weekly'   THEN q.start_date + (7  * floor(q.covered / q.inst))::int
                                WHEN q.frequency = 'biweekly' THEN q.start_date + (14 * floor(q.covered / q.inst))::int
                                ELSE (q.start_date + (floor(q.covered / q.inst)::int || ' months')::interval)::date END,
               'today', v_today) ORDER BY q.created_at)
        FROM (SELECT pl.title, pl.frequency, pl.start_date, pl.created_at,
                     CASE WHEN pl.currency = 'USD' THEN 'USD' ELSE 'SYP' END cur,
                     pl.total::numeric total, pl.installment_amount::numeric inst,
                     LEAST(pl.total::numeric, COALESCE((
                       SELECT sum(p.amount) FROM public.ledger_payments p
                        WHERE p.doctor_id = v.owner_id AND p.patient_id = v.patient_id
                          AND (CASE WHEN p.currency = 'USD' THEN 'USD' ELSE 'SYP' END) = (CASE WHEN pl.currency = 'USD' THEN 'USD' ELSE 'SYP' END)
                          AND COALESCE(p.date, (p.created_at AT TIME ZONE 'UTC')::date) >= pl.start_date), 0)) covered
                FROM public.payment_plans pl
               WHERE pl.doctor_id = v.owner_id AND pl.patient_id = v.patient_id AND pl.status = 'active') q), '[]'::jsonb));
  END IF;

  -- ── post-op instructions + prescriptions (what the two tabs hold) ──────
  IF cs.show_notes THEN
    SELECT jsonb_build_object(
      'postop', COALESCE((
        SELECT jsonb_agg(jsonb_build_object('body', n.body, 'created_at', n.created_at) ORDER BY n.created_at DESC)
          FROM (SELECT * FROM public.post_op_notes x WHERE x.owner_id = v.owner_id AND x.patient_id = v.patient_id
                 ORDER BY x.created_at DESC LIMIT 20) n), '[]'::jsonb),
      'rx', COALESCE((
        SELECT jsonb_agg(jsonb_build_object('created_at', r.created_at, 'notes', r.notes, 'doctor', d.name,
                 'items', COALESCE((SELECT jsonb_agg(jsonb_build_object('drug', i.drug_name, 'dosage', i.dosage, 'frequency', i.frequency,
                                      'duration', i.duration, 'instructions', i.instructions) ORDER BY i.sort_order, i.id)
                                      FROM public.prescription_items i WHERE i.prescription_id = r.id AND i.owner_id = v.owner_id), '[]'::jsonb))
               ORDER BY r.created_at DESC)
          FROM (SELECT * FROM public.prescriptions x WHERE x.owner_id = v.owner_id AND x.patient_id = v.patient_id
                 ORDER BY x.created_at DESC LIMIT 20) r
          LEFT JOIN public.clinic_doctors d ON d.id = r.provider_id AND d.owner_id = v.owner_id), '[]'::jsonb)
    ) INTO v_notes;
    v_out := v_out || jsonb_build_object('notes', v_notes);
  END IF;

  -- ── intake (M177) in three states (M181): a live pending link ⇒ fill it; the latest
  --    submitted/reviewed one ⇒ «received ✓» (no answers are exposed); otherwise nothing ──
  SELECT i.token INTO v_intake FROM public.patient_intakes i
   WHERE i.owner_id = v.owner_id AND i.patient_id = v.patient_id
     AND i.status = 'pending' AND i.expires_at > now()
   ORDER BY i.created_at DESC LIMIT 1;
  IF v_intake IS NOT NULL THEN
    v_out := v_out || jsonb_build_object('intake_token', v_intake, 'intake', jsonb_build_object('status', 'pending', 'token', v_intake));
  ELSE
    SELECT jsonb_build_object('status', 'submitted', 'submitted_at', i.submitted_at) INTO v_ik
      FROM public.patient_intakes i
     WHERE i.owner_id = v.owner_id AND i.patient_id = v.patient_id AND i.status IN ('submitted', 'reviewed')
     ORDER BY COALESCE(i.submitted_at, i.created_at) DESC LIMIT 1;
    IF FOUND THEN v_out := v_out || jsonb_build_object('intake', v_ik); END IF;
  END IF;

  RETURN v_out;
END; $$;

REVOKE ALL ON FUNCTION public.portal_info(text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.portal_info(text) TO anon, authenticated;

COMMIT;
