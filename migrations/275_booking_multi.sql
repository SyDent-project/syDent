-- ════════════════════════════════════════════════════════════════════════════
-- M275 (17/12/2026) — الحجز بالخدمات ج3: تصنيفاتُ الخدمات وأكثرُ من خدمة بزيارةٍ واحدة
-- ════════════════════════════════════════════════════════════════════════════
-- بعد ج1 (M272) وج2 (M274): الخطة «ج3 = تصنيفات الخدمات · أكثر من خدمة بحجزٍ واحد · حزم الجلسات».
-- حزمُ الجلسات مؤجّلة: تمسّ الطبقة المالية (المسبقُ والمتبقّي من الجلسات) — بقرار المالك وحده.
--
-- • appointment_types.online_category — تصنيفُ الخدمة على صفحة الحجز (أسنان · تجميل · جلدية …، ≤ 40 حرفاً).
-- • booking_requests.extra_type_ids — الخدماتُ الإضافية بالزيارة نفسها (حتى اثنتين بعد الأولى، بترتيب المريض).
-- • المحرّك يأخذ مصفوفة خدمات (1–3، مختلفة، متتالية ≤ 240 دقيقة): طبيبٌ يقدّم كلَّها · غرفةٌ مسموحةٌ لكلّها ·
--   أجهزةُ كلّها محجوزةٌ طوال الزيارة (تحفّظ) · غرفةُ الخدمة الأولى أولاً. الطلبُ يشغل أجهزةَ خدماته كلّها.
-- • booking_service_slots وbooking_create_request: معاملٌ اختياري p_types — صفحةٌ قديمة (p_type وحده) كما هي.
-- • booking_services: «category» لكل خدمة.
--
-- الرجوع: من migrations/274_booking_resources.sql (_booking_svc_slots · _booking_create_svc — DROP الجديدتين أولاً،
--   التوقيعُ تغيّر) ومن migrations/272_booking_services.sql (booking_service_slots · booking_create_request ·
--   booking_services مع منحها) ثم ALTER TABLE public.booking_requests DROP COLUMN extra_type_ids;
--   ALTER TABLE public.appointment_types DROP COLUMN online_category;
-- ════════════════════════════════════════════════════════════════════════════

BEGIN;

ALTER TABLE public.appointment_types ADD COLUMN IF NOT EXISTS online_category text;
ALTER TABLE public.appointment_types DROP CONSTRAINT IF EXISTS appointment_types_online_category_check;
ALTER TABLE public.appointment_types ADD CONSTRAINT appointment_types_online_category_check
  CHECK (online_category IS NULL OR char_length(online_category) <= 40);

ALTER TABLE public.booking_requests ADD COLUMN IF NOT EXISTS extra_type_ids uuid[];
ALTER TABLE public.booking_requests DROP CONSTRAINT IF EXISTS booking_requests_extra_types_check;
ALTER TABLE public.booking_requests ADD CONSTRAINT booking_requests_extra_types_check
  CHECK (extra_type_ids IS NULL OR cardinality(extra_type_ids) BETWEEN 1 AND 2);

-- ── المحرّك (داخلي): مصفوفةُ خدمات بدل خدمة ⇒ يُحذف القديم ─────────────────────────
DROP FUNCTION IF EXISTS public._booking_svc_slots(uuid, uuid, uuid, date, date);
CREATE OR REPLACE FUNCTION public._booking_svc_slots(p_clinic uuid, p_types uuid[], p_provider uuid, p_from date, p_to date)
RETURNS TABLE(d date, t time without time zone, provider_id uuid, operatory_id uuid)
LANGUAGE sql STABLE SECURITY DEFINER
SET search_path TO 'public'
AS $fn$
  WITH info AS (SELECT * FROM public.booking_clinic_info(p_clinic)),
  nw AS (SELECT (now() AT TIME ZONE 'Asia/Damascus') AS ts),
  tl AS (SELECT u.id, u.ord FROM unnest(p_types) WITH ORDINALITY AS u(id, ord)),
  svc0 AS (   -- M275: the visit's services (1–3, in the patient's order), each an active template marked for the page
    SELECT at.*, tl.ord
      FROM tl JOIN public.appointment_types at ON at.id = tl.id
     WHERE at.doctor_id = p_clinic AND at.is_active IS NOT FALSE
       AND at.online_bookable AND at.default_duration_min BETWEEN 10 AND 240
  ),
  svc AS (   -- one visit: back to back, total ≤ 240 min · devices of every service · the first service's room
    SELECT sum(s.default_duration_min)::int AS dur,
           (SELECT array_agg(DISTINCT r) FROM svc0 z CROSS JOIN LATERAL unnest(COALESCE(z.resource_ids, '{}'::uuid[])) AS r) AS rids,
           (SELECT z.default_operatory_id FROM svc0 z ORDER BY z.ord LIMIT 1) AS def_op
      FROM svc0 s
    HAVING count(*) = cardinality(p_types) AND count(*) = (SELECT count(DISTINCT id) FROM tl)
       AND count(*) BETWEEN 1 AND 3 AND sum(s.default_duration_min) <= 240
       AND EXISTS (SELECT 1 FROM info)
  ),
  docs AS (   -- doctors who offer every service of the visit (a service with no list = every active dentist), and the patient's pick
    SELECT cd.id FROM public.clinic_doctors cd CROSS JOIN svc
     WHERE cd.owner_id = p_clinic AND cd.is_active IS NOT FALSE
       AND COALESCE(cd.provider_type, 'doctor') = 'doctor'
       AND NOT EXISTS (SELECT 1 FROM svc0 z WHERE z.online_provider_ids IS NOT NULL AND cardinality(z.online_provider_ids) > 0
                                              AND NOT (cd.id = ANY (z.online_provider_ids)))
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
  busy AS (   -- what already holds a doctor, a chair and a device: live appointments + pending requests (M275: a request's every service)
    SELECT a.id AS k, a.date AS d, a.provider_id AS pid, a.operatory_id AS oid, ARRAY[a.appointment_type_id] AS tids, a.time::interval AS s,
           a.time::interval + make_interval(mins => COALESCE(a.duration, 30)) AS e
      FROM public.appointments a
     WHERE a.doctor_id = p_clinic AND a.is_planned IS NOT TRUE AND a.date BETWEEN p_from AND p_to
       AND a.time IS NOT NULL AND a.status NOT IN ('cancelled','broken','no_show')
    UNION ALL
    SELECT br.id, br.requested_date, br.provider_id, br.operatory_id,
           array_prepend(br.appointment_type_id, COALESCE(br.extra_type_ids, '{}'::uuid[])), br.requested_time::interval,
           br.requested_time::interval + make_interval(mins => br.duration)
      FROM public.booking_requests br
     WHERE br.clinic_id = p_clinic AND br.status = 'pending' AND br.requested_date BETWEEN p_from AND p_to
  ),
  ops AS (SELECT o.id, o.default_provider_id, o.sort_order FROM public.operatories o WHERE o.doctor_id = p_clinic AND o.is_active IS NOT FALSE),
  nch AS (SELECT count(*)::int AS n FROM ops),
  aops AS (   -- M274: the chairs/rooms the visit may use — allowed for every service (none listed = every active chair)
    SELECT o.* FROM ops o CROSS JOIN svc
     WHERE NOT EXISTS (SELECT 1 FROM svc0 z WHERE z.online_operatory_ids IS NOT NULL AND cardinality(z.online_operatory_ids) > 0
                                            AND NOT (o.id = ANY (z.online_operatory_ids)))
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
  dbusy AS (   -- who holds each of those devices: anything booked with a template that needs it (once per booking)
    SELECT DISTINCT x.k, x.d, u.rid, x.s, x.e
      FROM busy x CROSS JOIN LATERAL unnest(x.tids) AS tt(tid)
      JOIN public.appointment_types t2 ON t2.id = tt.tid AND t2.doctor_id = p_clinic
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

REVOKE ALL ON FUNCTION public._booking_svc_slots(uuid, uuid[], uuid, date, date) FROM anon, authenticated, public;

DROP FUNCTION IF EXISTS public._booking_create_svc(uuid, text, text, date, time without time zone, text, uuid, uuid, integer);
CREATE OR REPLACE FUNCTION public._booking_create_svc(p_clinic uuid, p_name text, p_phone text, p_date date, p_time time without time zone,
                                                     p_note text, p_types uuid[], p_provider uuid, p_max integer)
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
  -- M275: 1–3 distinct services in the patient's order, all on the page, back to back ≤ 240 min
  IF p_types IS NULL OR cardinality(p_types) NOT BETWEEN 1 AND 3
     OR (SELECT count(DISTINCT x) FROM unnest(p_types) AS x) <> cardinality(p_types) THEN RAISE EXCEPTION 'bad_service'; END IF;
  SELECT string_agg(at.name, ' + ' ORDER BY u.ord) AS name, sum(at.default_duration_min)::int AS dur, count(*) AS n INTO v_svc
    FROM unnest(p_types) WITH ORDINALITY AS u(id, ord)
    JOIN public.appointment_types at ON at.id = u.id
   WHERE at.doctor_id = p_clinic AND at.is_active IS NOT FALSE
     AND at.online_bookable AND at.default_duration_min BETWEEN 10 AND 240;
  IF v_svc.n IS DISTINCT FROM cardinality(p_types) THEN RAISE EXCEPTION 'bad_service'; END IF;
  IF v_svc.dur > 240 THEN RAISE EXCEPTION 'too_long'; END IF;

  SELECT COALESCE(c.booking_choose_doctor, true) INTO v_choose FROM public.clinic_settings c WHERE c.owner_id = p_clinic;
  v_any := p_provider IS NULL OR NOT COALESCE(v_choose, true);
  IF NOT v_any AND NOT EXISTS (
    SELECT 1 FROM public.clinic_doctors cd
     WHERE cd.id = p_provider AND cd.owner_id = p_clinic AND cd.is_active IS NOT FALSE
       AND COALESCE(cd.provider_type, 'doctor') = 'doctor'
       AND NOT EXISTS (SELECT 1 FROM public.appointment_types z WHERE z.id = ANY (p_types)
                         AND z.online_provider_ids IS NOT NULL AND cardinality(z.online_provider_ids) > 0
                         AND NOT (cd.id = ANY (z.online_provider_ids)))
  ) THEN RAISE EXCEPTION 'bad_provider'; END IF;

  -- a re-send after a timeout returns the same pending request (as M59)
  SELECT br.id INTO v_id FROM public.booking_requests br
   WHERE br.clinic_id = p_clinic AND br.phone = p_phone
     AND br.requested_date = p_date AND br.requested_time = p_time
     AND br.status = 'pending' AND br.appointment_type_id = p_types[1] LIMIT 1;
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
    FROM public._booking_svc_slots(p_clinic, p_types, CASE WHEN v_any THEN NULL ELSE p_provider END, p_date, p_date) s
   WHERE s.d = p_date AND s.t = p_time
   ORDER BY (SELECT count(*) FROM public.appointments a
              WHERE a.doctor_id = p_clinic AND a.provider_id = s.provider_id AND a.date = p_date
                AND a.is_planned IS NOT TRUE AND a.status NOT IN ('cancelled','broken','no_show')), s.provider_id
   LIMIT 1;
  IF v_doc IS NULL THEN RAISE EXCEPTION 'slot_taken'; END IF;

  BEGIN
    INSERT INTO public.booking_requests
      (clinic_id, patient_name, phone, requested_date, requested_time, duration, note,
       appointment_type_id, provider_id, service_name, any_provider, operatory_id, extra_type_ids)
    VALUES
      (p_clinic, p_name, p_phone, p_date, p_time, v_svc.dur, NULLIF(btrim(COALESCE(p_note,'')), ''),
       p_types[1], v_doc, left(v_svc.name, 80),
       -- M274: «أي طبيب» يُذكر فقط حين كان للخدمة أكثرُ من طبيب يختار بينهم الخادم
       v_any AND (SELECT count(*) FROM public.clinic_doctors cd
                   WHERE cd.owner_id = p_clinic AND cd.is_active IS NOT FALSE AND COALESCE(cd.provider_type, 'doctor') = 'doctor'
                     AND NOT EXISTS (SELECT 1 FROM public.appointment_types z WHERE z.id = ANY (p_types)
                                       AND z.online_provider_ids IS NOT NULL AND cardinality(z.online_provider_ids) > 0
                                       AND NOT (cd.id = ANY (z.online_provider_ids)))) > 1,
       v_op, NULLIF(p_types[2:3], '{}'::uuid[]))
    RETURNING id INTO v_id;
  EXCEPTION WHEN unique_violation THEN
    RAISE EXCEPTION 'slot_taken';
  END;

  RETURN v_id;
END; $fn$;

REVOKE ALL ON FUNCTION public._booking_create_svc(uuid, text, text, date, time without time zone, text, uuid[], uuid, integer) FROM anon, authenticated, public;

-- ── الأبواب المجهولة ───────────────────────────────────────────────────────────
CREATE OR REPLACE FUNCTION public.booking_services(p_clinic uuid)
RETURNS jsonb
LANGUAGE sql STABLE SECURITY DEFINER
SET search_path TO 'public'
AS $fn$
  WITH info AS (SELECT 1 AS ok FROM public.booking_clinic_info(p_clinic) LIMIT 1),
  cs AS (SELECT COALESCE((SELECT c.booking_choose_doctor FROM public.clinic_settings c WHERE c.owner_id = p_clinic), true) AS choose),
  docs AS (SELECT cd.id, cd.name FROM public.clinic_doctors cd
            WHERE cd.owner_id = p_clinic AND cd.is_active IS NOT FALSE AND COALESCE(cd.provider_type, 'doctor') = 'doctor'),
  sv AS (
    SELECT at.id, at.name, at.default_duration_min AS dur, at.sort_order, at.created_at, NULLIF(btrim(COALESCE(at.online_category, '')), '') AS cat,
           (SELECT COALESCE(jsonb_agg(jsonb_build_object('id', dc.id, 'name', dc.name) ORDER BY dc.name), '[]'::jsonb)
              FROM docs dc
             WHERE at.online_provider_ids IS NULL OR cardinality(at.online_provider_ids) = 0 OR dc.id = ANY (at.online_provider_ids)) AS doctors
      FROM public.appointment_types at
     WHERE at.doctor_id = p_clinic AND at.is_active IS NOT FALSE AND at.online_bookable
       AND at.default_duration_min BETWEEN 10 AND 240
  )
  SELECT jsonb_build_object(
           'choose_doctor', cs.choose,
           'services', COALESCE((SELECT jsonb_agg(jsonb_build_object('id', sv.id, 'name', sv.name, 'dur', sv.dur, 'category', sv.cat,
                                                    'doctors', CASE WHEN cs.choose THEN sv.doctors ELSE '[]'::jsonb END)
                                  ORDER BY sv.sort_order NULLS LAST, sv.created_at)
                                   FROM sv WHERE jsonb_array_length(sv.doctors) > 0), '[]'::jsonb))
    FROM cs
   WHERE EXISTS (SELECT 1 FROM info);
$fn$;

REVOKE ALL ON FUNCTION public.booking_services(uuid) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.booking_services(uuid) TO anon, authenticated, service_role;

DROP FUNCTION IF EXISTS public.booking_service_slots(uuid, uuid, uuid, date, date);
CREATE OR REPLACE FUNCTION public.booking_service_slots(p_clinic uuid, p_type uuid, p_provider uuid, p_from date, p_to date, p_types uuid[] DEFAULT NULL::uuid[])
RETURNS TABLE(d date, t time without time zone)
LANGUAGE sql STABLE SECURITY DEFINER
SET search_path TO 'public'
AS $fn$
  SELECT DISTINCT s.d, s.t
    FROM public._booking_svc_slots(p_clinic, COALESCE(p_types, ARRAY[p_type]),
           CASE WHEN COALESCE((SELECT c.booking_choose_doctor FROM public.clinic_settings c WHERE c.owner_id = p_clinic), true)
                THEN p_provider END,
           p_from, p_to) s
   ORDER BY 1, 2;
$fn$;

REVOKE ALL ON FUNCTION public.booking_service_slots(uuid, uuid, uuid, date, date, uuid[]) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.booking_service_slots(uuid, uuid, uuid, date, date, uuid[]) TO anon, authenticated, service_role;

DROP FUNCTION IF EXISTS public.booking_create_request(uuid, text, text, date, time without time zone, text, uuid, uuid);
CREATE OR REPLACE FUNCTION public.booking_create_request(p_clinic uuid, p_name text, p_phone text, p_date date, p_time time without time zone, p_note text DEFAULT NULL::text, p_type uuid DEFAULT NULL::uuid, p_provider uuid DEFAULT NULL::uuid, p_types uuid[] DEFAULT NULL::uuid[])
 RETURNS uuid
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE
  v_info    RECORD;
  v_now_dam TIMESTAMP;
  v_phone   TEXT;
  v_name    TEXT;
  v_days    INT[];
  v_new_id  UUID;
BEGIN
  SELECT * INTO v_info FROM public.booking_clinic_info(p_clinic);
  IF NOT FOUND THEN RAISE EXCEPTION 'booking_disabled'; END IF;

  v_name  := btrim(COALESCE(p_name, ''));
  -- M184 (v622): Arabic-Indic (٠-٩) and Persian (۰-۹) digits → Latin before stripping; an Arabic keyboard's default
  -- digits were stripped as non-digits ⇒ bad_phone, so the patient could not book.
  v_phone := regexp_replace(translate(COALESCE(p_phone,''), '٠١٢٣٤٥٦٧٨٩۰۱۲۳۴۵۶۷۸۹', '01234567890123456789'), '[^0-9+]', '', 'g');
  IF char_length(v_name) < 2 OR char_length(v_name) > 80 THEN RAISE EXCEPTION 'bad_name'; END IF;
  IF v_phone !~ '^\+?[0-9]{8,15}$' THEN RAISE EXCEPTION 'bad_phone'; END IF;
  IF p_note IS NOT NULL AND char_length(p_note) > 300 THEN RAISE EXCEPTION 'bad_note'; END IF;
  IF p_date IS NULL OR p_time IS NULL THEN RAISE EXCEPTION 'bad_slot'; END IF;

  -- M272: a request for a service (an online appointment template) — its own engine (duration · doctor · chairs)
  -- M275: or several services in one visit (p_types, in the patient's order)
  IF p_type IS NOT NULL OR p_types IS NOT NULL THEN
    RETURN public._booking_create_svc(p_clinic, v_name, v_phone, p_date, p_time, p_note,
                                      COALESCE(p_types, ARRAY[p_type]), p_provider, v_info.max_days_ahead);
  END IF;

  SELECT br.id INTO v_new_id FROM public.booking_requests br
  WHERE br.clinic_id = p_clinic AND br.phone = v_phone
    AND br.requested_date = p_date AND br.requested_time = p_time
    AND br.status = 'pending' LIMIT 1;
  IF v_new_id IS NOT NULL THEN RETURN v_new_id; END IF;

  v_now_dam := (now() AT TIME ZONE 'Asia/Damascus');
  IF p_date < v_now_dam::date
     OR p_date > v_now_dam::date + v_info.max_days_ahead THEN
    RAISE EXCEPTION 'date_out_of_range';
  END IF;
  IF p_date = v_now_dam::date AND p_time <= v_now_dam::time THEN
    RAISE EXCEPTION 'past_time';
  END IF;

  v_days := string_to_array(regexp_replace(v_info.work_days, '\s', '', 'g'), ',')::int[];
  IF NOT (EXTRACT(DOW FROM p_date)::int = ANY (v_days)) THEN
    RAISE EXCEPTION 'closed_day';
  END IF;
  IF p_time < v_info.work_start OR p_time >= v_info.work_end THEN
    RAISE EXCEPTION 'outside_hours';
  END IF;
  IF (v_info.work_end - p_time) < make_interval(mins => v_info.slot_minutes) THEN
    RAISE EXCEPTION 'outside_hours';
  END IF;
  IF (EXTRACT(EPOCH FROM (p_time - v_info.work_start))::int
      % (v_info.slot_minutes * 60)) <> 0 THEN
    RAISE EXCEPTION 'off_grid';
  END IF;

  IF (SELECT count(*) FROM public.booking_requests br
      WHERE br.clinic_id = p_clinic AND br.phone = v_phone
        AND (br.created_at AT TIME ZONE 'Asia/Damascus')::date = v_now_dam::date) >= 3 THEN
    RAISE EXCEPTION 'rate_phone';
  END IF;
  IF (SELECT count(*) FROM public.booking_requests br
      WHERE br.clinic_id = p_clinic
        AND (br.created_at AT TIME ZONE 'Asia/Damascus')::date = v_now_dam::date) >= 40 THEN
    RAISE EXCEPTION 'rate_clinic';
  END IF;

  IF EXISTS (
    SELECT 1 FROM public.appointments a
    WHERE a.doctor_id = p_clinic
      AND a.is_planned IS NOT TRUE
      AND a.date = p_date AND a.time IS NOT NULL
      AND a.status NOT IN ('cancelled','broken','no_show')
      AND a.time < p_time + make_interval(mins => v_info.slot_minutes)
      AND p_time < a.time + make_interval(mins => COALESCE(a.duration, 30))
  ) THEN RAISE EXCEPTION 'slot_taken'; END IF;

  IF EXISTS (
    SELECT 1 FROM public.booking_requests br
    WHERE br.clinic_id = p_clinic AND br.status = 'pending'
      AND br.requested_date = p_date
      AND br.requested_time < p_time + make_interval(mins => v_info.slot_minutes)
      AND p_time < br.requested_time + make_interval(mins => br.duration)
  ) THEN RAISE EXCEPTION 'slot_taken'; END IF;

  IF EXISTS (
    SELECT 1 FROM public.booking_blocked_slots(p_clinic, p_date, p_date) bs
    WHERE bs.d = p_date
      AND bs.t < p_time + make_interval(mins => v_info.slot_minutes)
      AND p_time < bs.t + make_interval(mins => bs.dur)
  ) THEN RAISE EXCEPTION 'slot_taken'; END IF;

  BEGIN
    INSERT INTO public.booking_requests
      (clinic_id, patient_name, phone, requested_date, requested_time, duration, note)
    VALUES
      (p_clinic, v_name, v_phone, p_date, p_time, v_info.slot_minutes,
       NULLIF(btrim(COALESCE(p_note,'')), ''))
    RETURNING id INTO v_new_id;
  EXCEPTION WHEN unique_violation THEN
    RAISE EXCEPTION 'slot_taken';
  END;

  RETURN v_new_id;
END; $function$;

REVOKE ALL ON FUNCTION public.booking_create_request(uuid, text, text, date, time without time zone, text, uuid, uuid, uuid[]) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.booking_create_request(uuid, text, text, date, time without time zone, text, uuid, uuid, uuid[]) TO anon, authenticated, service_role;

COMMIT;
