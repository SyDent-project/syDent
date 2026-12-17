-- ════════════════════════════════════════════════════════════════════════════
-- M274 (17/12/2026) — الحجز بالخدمات ج2: الموارد — الكرسي/الغرفة والجهاز يحجزهما النظام
-- ════════════════════════════════════════════════════════════════════════════
-- بعد ج1 (M272): «ج2 = ربط الخدمة بمواردها (كرسي/غرفة/جهاز بعينه) يحجزها النظام تلقائياً» (Fresha · Square · Pabau).
--
-- • clinic_resources — أجهزةُ العيادة (ليزر · جهاز تنظيف بشرة …) لكلٍّ عددُ وحداته (1–20) · RLS المالك + بوابة الاشتراك.
-- • appointment_types.resource_ids — الأجهزةُ التي يحتاجها القالب (كلُّ موعدٍ بهذا القالب يشغلها، بالحجز والعيادة).
-- • appointment_types.online_operatory_ids — الكراسي/الغرف التي تُقدَّم فيها الخدمة على صفحة الحجز (فارغ = كلُّها).
-- • booking_requests.operatory_id — الكرسيُّ الذي حجزه النظامُ للطلب (يُعبّأ بنافذة التأكيد).
--
-- المحرّك (_booking_svc_slots) فوق M272: يُرجع الكرسيَّ أيضاً. شرطان جديدان:
--   الكرسي — إن عرّفت العيادة كراسي: كرسيٌّ مسموحٌ للخدمة فارغٌ طوال المدة (لا موعد ولا طلب عليه ولا إغلاق)،
--     كرسيُّ القالب أولاً ثم كرسيُّ الطبيب ثم ترتيبُ الكراسي — فوق سعة الكراسي العامة كما في M272.
--   الجهاز — لكلّ جهازٍ يحتاجه القالب: المواعيدُ والطلباتُ التي تشغله (بقالبٍ يحتاجه) أقلُّ من عدد وحداته بكل لحظة.
-- _booking_create_svc: يحفظ الكرسيّ · «أي طبيب» يُذكر فقط إن كان للخدمة أكثرُ من طبيب (ملاحظة مراجعة ج1).
--
-- الرجوع: إعادةُ _booking_svc_slots و_booking_create_svc من migrations/272_booking_services.sql (DROP الأولى أولاً —
--   تغيّر نوعُ ما تُرجعه) ثم ALTER TABLE public.booking_requests DROP COLUMN operatory_id;
--   ALTER TABLE public.appointment_types DROP COLUMN online_operatory_ids, DROP COLUMN resource_ids;
--   DROP TABLE public.clinic_resources;
-- ════════════════════════════════════════════════════════════════════════════

BEGIN;

CREATE TABLE IF NOT EXISTS public.clinic_resources (
  id          uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  owner_id    uuid NOT NULL DEFAULT auth.uid() REFERENCES auth.users(id) ON DELETE CASCADE,
  name        text NOT NULL CHECK (char_length(btrim(name)) BETWEEN 1 AND 60),
  quantity    smallint NOT NULL DEFAULT 1 CHECK (quantity BETWEEN 1 AND 20),
  is_active   boolean NOT NULL DEFAULT true,
  sort_order  integer,
  created_at  timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_clinic_resources_owner ON public.clinic_resources (owner_id);
ALTER TABLE public.clinic_resources ENABLE ROW LEVEL SECURITY;
DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE schemaname = 'public' AND tablename = 'clinic_resources' AND policyname = 'clinic_resources_owner_all') THEN
    CREATE POLICY clinic_resources_owner_all ON public.clinic_resources
      USING (owner_id = (SELECT auth.uid()))
      WITH CHECK (owner_id = (SELECT auth.uid()));
  END IF;
END $$;
SELECT public._sub_guard_table('public.clinic_resources');
REVOKE ALL ON public.clinic_resources FROM anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.clinic_resources TO authenticated;

ALTER TABLE public.appointment_types
  ADD COLUMN IF NOT EXISTS resource_ids uuid[],
  ADD COLUMN IF NOT EXISTS online_operatory_ids uuid[];
ALTER TABLE public.appointment_types DROP CONSTRAINT IF EXISTS appointment_types_resources_check;
ALTER TABLE public.appointment_types ADD CONSTRAINT appointment_types_resources_check
  CHECK ((resource_ids IS NULL OR cardinality(resource_ids) <= 10) AND (online_operatory_ids IS NULL OR cardinality(online_operatory_ids) <= 50));

ALTER TABLE public.booking_requests
  ADD COLUMN IF NOT EXISTS operatory_id uuid REFERENCES public.operatories(id) ON DELETE SET NULL;
CREATE INDEX IF NOT EXISTS idx_booking_requests_operatory ON public.booking_requests (operatory_id) WHERE operatory_id IS NOT NULL;

-- ── المحرّك (داخلي) — نوعُ ما يُرجعه تغيّر (+operatory_id) ⇒ يُحذف ويُنشأ ─────────────
DROP FUNCTION IF EXISTS public._booking_svc_slots(uuid, uuid, uuid, date, date);
CREATE OR REPLACE FUNCTION public._booking_svc_slots(p_clinic uuid, p_type uuid, p_provider uuid, p_from date, p_to date)
RETURNS TABLE(d date, t time without time zone, provider_id uuid, operatory_id uuid)
LANGUAGE sql STABLE SECURITY DEFINER
SET search_path TO 'public'
AS $fn$
  WITH info AS (SELECT * FROM public.booking_clinic_info(p_clinic)),
  nw AS (SELECT (now() AT TIME ZONE 'Asia/Damascus') AS ts),
  svc AS (   -- the service: an active template marked for the page, 10–240 minutes
    SELECT at.default_duration_min AS dur, at.online_provider_ids AS pids, at.online_operatory_ids AS oids,
           at.resource_ids AS rids, at.default_operatory_id AS def_op
      FROM public.appointment_types at
     WHERE at.id = p_type AND at.doctor_id = p_clinic AND at.is_active IS NOT FALSE
       AND at.online_bookable AND at.default_duration_min BETWEEN 10 AND 240
       AND EXISTS (SELECT 1 FROM info)
  ),
  docs AS (   -- its doctors: active dentists of this clinic, narrowed by the template's list and the patient's pick
    SELECT cd.id FROM public.clinic_doctors cd CROSS JOIN svc
     WHERE cd.owner_id = p_clinic AND cd.is_active IS NOT FALSE
       AND COALESCE(cd.provider_type, 'doctor') = 'doctor'
       AND (svc.pids IS NULL OR cardinality(svc.pids) = 0 OR cd.id = ANY (svc.pids))
       AND (p_provider IS NULL OR cd.id = p_provider)
  ),
  days AS (   -- today … today + max_days_ahead, working weekdays only, capped at 366
    SELECT g.d::date AS d FROM info i CROSS JOIN nw
     CROSS JOIN LATERAL generate_series(GREATEST(p_from, nw.ts::date),
                                        LEAST(p_to, nw.ts::date + LEAST(GREATEST(COALESCE(i.max_days_ahead, 30), 1), 365)),
                                        interval '1 day') AS g(d)
     WHERE p_from IS NOT NULL AND p_to IS NOT NULL AND p_to >= p_from AND (p_to - p_from) <= 366
       AND EXTRACT(DOW FROM g.d)::int::text = ANY (string_to_array(regexp_replace(COALESCE(i.work_days, ''), '\s', '', 'g'), ','))
  ),
  cand AS (   -- starts on the booking grid; the whole service fits before the end of the day; not in the past (Damascus)
    SELECT dd.d,
           (i.work_start + make_interval(mins => n * i.slot_minutes))::time AS t,
           i.work_start::interval + make_interval(mins => n * i.slot_minutes) AS s,
           i.work_start::interval + make_interval(mins => n * i.slot_minutes + sv.dur) AS e
      FROM days dd CROSS JOIN info i CROSS JOIN svc sv CROSS JOIN nw
     CROSS JOIN LATERAL generate_series(0, GREATEST(-1, floor((EXTRACT(EPOCH FROM (i.work_end - i.work_start)) / 60 - sv.dur) / i.slot_minutes)::int)) AS n
     WHERE dd.d > nw.ts::date OR (i.work_start + make_interval(mins => n * i.slot_minutes))::time > nw.ts::time
  ),
  blk AS (SELECT b.d, b.t::interval AS s, b.t::interval + make_interval(mins => b.dur) AS e
            FROM public.booking_blocked_slots(p_clinic, p_from, p_to) b),
  off AS (SELECT o.provider_id AS pid, o.d, o.t::interval AS s, o.t::interval + make_interval(mins => o.dur) AS e
            FROM public._provider_off_slots(p_clinic, p_from, p_to) o),
  busy AS (   -- what already holds a doctor, a chair and a device: live appointments + pending requests
    SELECT a.date AS d, a.provider_id AS pid, a.operatory_id AS oid, a.appointment_type_id AS tid, a.time::interval AS s,
           a.time::interval + make_interval(mins => COALESCE(a.duration, 30)) AS e
      FROM public.appointments a
     WHERE a.doctor_id = p_clinic AND a.is_planned IS NOT TRUE AND a.date BETWEEN p_from AND p_to
       AND a.time IS NOT NULL AND a.status NOT IN ('cancelled','broken','no_show')
    UNION ALL
    SELECT br.requested_date, br.provider_id, br.operatory_id, br.appointment_type_id, br.requested_time::interval,
           br.requested_time::interval + make_interval(mins => br.duration)
      FROM public.booking_requests br
     WHERE br.clinic_id = p_clinic AND br.status = 'pending' AND br.requested_date BETWEEN p_from AND p_to
  ),
  ops AS (SELECT o.id, o.default_provider_id, o.sort_order FROM public.operatories o WHERE o.doctor_id = p_clinic AND o.is_active IS NOT FALSE),
  nch AS (SELECT count(*)::int AS n FROM ops),
  aops AS (   -- M274: the chairs/rooms the service may use (none listed = every active chair)
    SELECT o.* FROM ops o CROSS JOIN svc WHERE svc.oids IS NULL OR cardinality(svc.oids) = 0 OR o.id = ANY (svc.oids)
  ),
  chb AS (   -- a chair's own blocks (not a doctor's), one row per day
    SELECT dd.d, b.operatory_id AS oid, COALESCE(b.start_time, '00:00'::time)::interval AS s,
           CASE WHEN b.end_time IS NULL THEN '24:00'::interval ELSE b.end_time::interval END AS e
      FROM public.schedule_blocks b
      JOIN days dd ON dd.d >= b.date_from AND (b.date_to IS NULL OR dd.d <= b.date_to)
     WHERE b.doctor_id = p_clinic AND b.blocks_scheduling AND b.operatory_id IS NOT NULL AND b.provider_id IS NULL
       AND (b.weekdays IS NULL OR cardinality(b.weekdays) = 0 OR EXTRACT(DOW FROM dd.d)::smallint = ANY (b.weekdays))
       AND EXISTS (SELECT 1 FROM ops o WHERE o.id = b.operatory_id)
  ),
  dev AS (   -- M274: the devices the service needs (active ones of this clinic), each with its quantity
    SELECT r.id, r.quantity AS q FROM public.clinic_resources r CROSS JOIN svc
     WHERE r.owner_id = p_clinic AND r.is_active AND r.id = ANY (COALESCE(svc.rids, '{}'::uuid[]))
  ),
  dbusy AS (   -- who holds each of those devices: anything booked with a template that needs it
    SELECT x.d, u.rid, x.s, x.e
      FROM busy x JOIN public.appointment_types t2 ON t2.id = x.tid AND t2.doctor_id = p_clinic
     CROSS JOIN LATERAL unnest(COALESCE(t2.resource_ids, '{}'::uuid[])) AS u(rid)
     WHERE u.rid IN (SELECT id FROM dev)
  ),
  base AS (
    SELECT c.d, c.t, c.s, c.e, dc.id AS pid
      FROM cand c CROSS JOIN docs dc CROSS JOIN nch
     WHERE NOT EXISTS (SELECT 1 FROM blk WHERE blk.d = c.d AND blk.s < c.e AND c.s < blk.e)
       AND NOT EXISTS (SELECT 1 FROM off WHERE off.pid = dc.id AND off.d = c.d AND off.s < c.e AND c.s < off.e)
       AND NOT EXISTS (SELECT 1 FROM busy x WHERE x.d = c.d AND (x.pid = dc.id OR x.pid IS NULL) AND x.s < c.e AND c.s < x.e)
       AND (nch.n = 0 OR NOT EXISTS (   -- chairs: at the busiest moment of the service, one chair must still be free
             SELECT 1 FROM (SELECT c.s AS p
                            UNION SELECT x.s FROM busy x WHERE x.d = c.d AND x.s > c.s AND x.s < c.e
                            UNION SELECT h.s FROM chb h WHERE h.d = c.d AND h.s > c.s AND h.s < c.e) pts
              WHERE (SELECT count(*) FROM busy x WHERE x.d = c.d AND x.s <= pts.p AND pts.p < x.e)
                  + (SELECT count(*) FROM chb h WHERE h.d = c.d AND h.s <= pts.p AND pts.p < h.e) >= nch.n))
       AND NOT EXISTS (   -- M274 devices: at the busiest moment, every needed device keeps one unit free
             SELECT 1 FROM dev v
              WHERE EXISTS (SELECT 1 FROM (SELECT c.s AS p UNION SELECT y.s FROM dbusy y
                                            WHERE y.rid = v.id AND y.d = c.d AND y.s > c.s AND y.s < c.e) pts
                             WHERE (SELECT count(*) FROM dbusy y WHERE y.rid = v.id AND y.d = c.d AND y.s <= pts.p AND pts.p < y.e) >= v.q))
  )
  SELECT b.d, b.t, b.pid, ch.id
    FROM base b CROSS JOIN nch
    LEFT JOIN LATERAL (   -- M274: the chair the request will hold — an allowed chair free for the whole service;
                          -- the template's chair first, then the doctor's own chair, then the chairs' order
      SELECT o.id FROM aops o CROSS JOIN svc
       WHERE NOT EXISTS (SELECT 1 FROM busy x WHERE x.d = b.d AND x.oid = o.id AND x.s < b.e AND b.s < x.e)
         AND NOT EXISTS (SELECT 1 FROM chb h WHERE h.d = b.d AND h.oid = o.id AND h.s < b.e AND b.s < h.e)
       ORDER BY (o.id = svc.def_op) DESC NULLS LAST, (o.default_provider_id = b.pid) DESC NULLS LAST, o.sort_order NULLS LAST, o.id
       LIMIT 1) ch ON true
   WHERE nch.n = 0 OR ch.id IS NOT NULL;
$fn$;

REVOKE ALL ON FUNCTION public._booking_svc_slots(uuid, uuid, uuid, date, date) FROM anon, authenticated, public;

-- ── إنشاءُ طلب خدمة (داخلي): يحفظ الكرسي ───────────────────────────────────────
CREATE OR REPLACE FUNCTION public._booking_create_svc(p_clinic uuid, p_name text, p_phone text, p_date date, p_time time without time zone,
                                                     p_note text, p_type uuid, p_provider uuid, p_max integer)
RETURNS uuid
LANGUAGE plpgsql SECURITY DEFINER
SET search_path TO 'public'
AS $fn$
DECLARE
  v_now    TIMESTAMP := (now() AT TIME ZONE 'Asia/Damascus');
  v_svc    RECORD;
  v_choose BOOLEAN;
  v_any    BOOLEAN;
  v_doc    UUID;
  v_id     UUID;
  v_op     UUID;
BEGIN
  SELECT at.name, at.default_duration_min AS dur, at.online_provider_ids AS pids INTO v_svc
    FROM public.appointment_types at
   WHERE at.id = p_type AND at.doctor_id = p_clinic AND at.is_active IS NOT FALSE
     AND at.online_bookable AND at.default_duration_min BETWEEN 10 AND 240;
  IF NOT FOUND THEN RAISE EXCEPTION 'bad_service'; END IF;

  SELECT COALESCE(c.booking_choose_doctor, true) INTO v_choose FROM public.clinic_settings c WHERE c.owner_id = p_clinic;
  v_any := p_provider IS NULL OR NOT COALESCE(v_choose, true);
  IF NOT v_any AND NOT EXISTS (
    SELECT 1 FROM public.clinic_doctors cd
     WHERE cd.id = p_provider AND cd.owner_id = p_clinic AND cd.is_active IS NOT FALSE
       AND COALESCE(cd.provider_type, 'doctor') = 'doctor'
       AND (v_svc.pids IS NULL OR cardinality(v_svc.pids) = 0 OR cd.id = ANY (v_svc.pids))
  ) THEN RAISE EXCEPTION 'bad_provider'; END IF;

  -- a re-send after a timeout returns the same pending request (as M59)
  SELECT br.id INTO v_id FROM public.booking_requests br
   WHERE br.clinic_id = p_clinic AND br.phone = p_phone
     AND br.requested_date = p_date AND br.requested_time = p_time
     AND br.status = 'pending' AND br.appointment_type_id = p_type LIMIT 1;
  IF v_id IS NOT NULL THEN RETURN v_id; END IF;

  IF p_date < v_now::date OR p_date > v_now::date + LEAST(GREATEST(COALESCE(p_max, 30), 1), 365) THEN
    RAISE EXCEPTION 'date_out_of_range';
  END IF;
  IF p_date = v_now::date AND p_time <= v_now::time THEN
    RAISE EXCEPTION 'past_time';
  END IF;

  IF (SELECT count(*) FROM public.booking_requests br
      WHERE br.clinic_id = p_clinic AND br.phone = p_phone
        AND (br.created_at AT TIME ZONE 'Asia/Damascus')::date = v_now::date) >= 3 THEN
    RAISE EXCEPTION 'rate_phone';
  END IF;
  IF (SELECT count(*) FROM public.booking_requests br
      WHERE br.clinic_id = p_clinic
        AND (br.created_at AT TIME ZONE 'Asia/Damascus')::date = v_now::date) >= 40 THEN
    RAISE EXCEPTION 'rate_clinic';
  END IF;

  -- one writer per clinic-day: the check below and the insert see each other
  PERFORM pg_advisory_xact_lock(hashtextextended('sydent.booking:' || p_clinic::text || ':' || p_date::text, 0));

  SELECT s.provider_id, s.operatory_id INTO v_doc, v_op
    FROM public._booking_svc_slots(p_clinic, p_type, CASE WHEN v_any THEN NULL ELSE p_provider END, p_date, p_date) s
   WHERE s.d = p_date AND s.t = p_time
   ORDER BY (SELECT count(*) FROM public.appointments a
              WHERE a.doctor_id = p_clinic AND a.provider_id = s.provider_id AND a.date = p_date
                AND a.is_planned IS NOT TRUE AND a.status NOT IN ('cancelled','broken','no_show')), s.provider_id
   LIMIT 1;
  IF v_doc IS NULL THEN RAISE EXCEPTION 'slot_taken'; END IF;

  BEGIN
    INSERT INTO public.booking_requests
      (clinic_id, patient_name, phone, requested_date, requested_time, duration, note,
       appointment_type_id, provider_id, service_name, any_provider, operatory_id)
    VALUES
      (p_clinic, p_name, p_phone, p_date, p_time, v_svc.dur, NULLIF(btrim(COALESCE(p_note,'')), ''),
       p_type, v_doc, left(v_svc.name, 80),
       -- M274: «أي طبيب» يُذكر فقط حين كان للخدمة أكثرُ من طبيب يختار بينهم الخادم
       v_any AND (SELECT count(*) FROM public.clinic_doctors cd
                   WHERE cd.owner_id = p_clinic AND cd.is_active IS NOT FALSE AND COALESCE(cd.provider_type, 'doctor') = 'doctor'
                     AND (v_svc.pids IS NULL OR cardinality(v_svc.pids) = 0 OR cd.id = ANY (v_svc.pids))) > 1,
       v_op)
    RETURNING id INTO v_id;
  EXCEPTION WHEN unique_violation THEN
    RAISE EXCEPTION 'slot_taken';
  END;

  RETURN v_id;
END; $fn$;

REVOKE ALL ON FUNCTION public._booking_create_svc(uuid, text, text, date, time without time zone, text, uuid, uuid, integer) FROM anon, authenticated, public;

COMMIT;
