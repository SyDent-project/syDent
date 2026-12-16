-- ════════════════════════════════════════════════════════════════════════════
-- M272 (16/12/2026) — الحجز الإلكتروني بالخدمات: المريض يختار الخدمة ثم الطبيب (ج1)
-- ════════════════════════════════════════════════════════════════════════════
-- طلبُ المالك (16/12/2026): «ضفلي لرابط الحجز امكانية اختيار كرسي او علاج معين… لمراكز اكبر متل مراكز التجميل».
-- القرار بعد مراجعة المنافسين (Fresha · Square · Pabau): المريض يختار الخدمة (قالب موعد يُعلَّم «يظهر بالحجز»)
-- ثم الطبيب أو «أي طبيب متاح»؛ الكرسي لا يختاره المريض — يُحسب سعةً هنا، وربطُ الخدمة بمواردها جولةٌ لاحقة (ج2).
--
-- • appointment_types.online_bookable — القالب خدمةٌ على صفحة الحجز (افتراضياً لا ⇒ صفر تغيير لأي عيادة).
-- • appointment_types.online_provider_ids — أطباءُ الخدمة على الصفحة (فارغ = كلُّ أطباء الأسنان النشطين).
-- • clinic_settings.booking_choose_doctor — المريض يختار الطبيب (افتراضياً نعم).
-- • booking_requests: appointment_type_id · provider_id · service_name (لقطةُ الاسم) · any_provider («أي طبيب»).
-- • uq_booking_pending_slot صار لكلّ طبيب: طلبان بالوقت نفسه لطبيبين مختلفين مقبولان؛ بلا طبيب كما كان.
--
-- المحرّك (_booking_svc_slots — داخلي): بداياتٌ على شبكة الحجز نفسها (بداية الدوام + خطوة booking_slot_minutes)
-- بمدة الخدمة كاملةً، لطبيبٍ مؤهَّل:
--   خارج كل ما تغلقه booking_blocked_slots (إغلاقٌ عام · كلُّ الأطباء غائبون · كلُّ الكراسي مغلقة · خارج الدوام
--   ونافذة المريض) · خارج غياب الطبيب نفسه (_provider_off_slots: دوامُه وإجازاتُه وإغلاقاتُه) · بلا موعدٍ أو طلبٍ
--   معلّق له (موعدٌ أو طلبٌ بلا طبيب يُحسب على كلّ طبيب — تحفّظ) · وإن عرّفت العيادة كراسي: لا تبلغ المواعيدُ
--   والطلباتُ المتزامنة + الكراسي المغلقة عددَ الكراسي النشطة بأي لحظةٍ من المدة.
-- • booking_services(clinic) / booking_service_slots(...) — بابان مجهولان خلف booking_clinic_info نفسها.
-- • booking_create_request: معاملان اختياريان (p_type · p_provider). بلا p_type ⇒ جسمُ M184 حرفياً (صفحةٌ قديمة
--   مخزّنة وبوابةُ المريض لا تتغيّر)؛ مع p_type ⇒ _booking_create_svc: يعيد التحقق بالمحرّك نفسه تحت قفلٍ
--   استشاري لليوم (لا حجزان متداخلان لطبيبٍ واحد) ويختار لـ«أي طبيب» الأقلَّ مواعيدَ ذلك اليوم.
--
-- الرجوع (بالترتيب):
--   DROP FUNCTION public.booking_service_slots(uuid, uuid, uuid, date, date);
--   DROP FUNCTION public.booking_services(uuid);
--   DROP FUNCTION public.booking_create_request(uuid, text, text, date, time, text, uuid, uuid);
--   ثم booking_create_request من migrations/184_booking_arabic_digits.sql مع
--   GRANT EXECUTE ON FUNCTION public.booking_create_request(uuid, text, text, date, time, text) TO anon, authenticated, service_role;
--   DROP FUNCTION public._booking_create_svc(uuid, text, text, date, time, text, uuid, uuid, integer);
--   DROP FUNCTION public._booking_svc_slots(uuid, uuid, uuid, date, date);
--   DROP INDEX public.uq_booking_pending_slot; CREATE UNIQUE INDEX uq_booking_pending_slot ON public.booking_requests
--     (clinic_id, requested_date, requested_time) WHERE status = 'pending';   -- يفشل إن وُجد طلبان معلّقان بالوقت نفسه
--   ALTER TABLE public.booking_requests DROP COLUMN any_provider, DROP COLUMN service_name, DROP COLUMN provider_id, DROP COLUMN appointment_type_id;
--   ALTER TABLE public.clinic_settings DROP COLUMN booking_choose_doctor;
--   ALTER TABLE public.appointment_types DROP COLUMN online_provider_ids, DROP COLUMN online_bookable;
-- ════════════════════════════════════════════════════════════════════════════

BEGIN;

ALTER TABLE public.appointment_types
  ADD COLUMN IF NOT EXISTS online_bookable boolean NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS online_provider_ids uuid[];
ALTER TABLE public.appointment_types DROP CONSTRAINT IF EXISTS appointment_types_online_providers_check;
ALTER TABLE public.appointment_types ADD CONSTRAINT appointment_types_online_providers_check
  CHECK (online_provider_ids IS NULL OR cardinality(online_provider_ids) <= 50);

ALTER TABLE public.clinic_settings
  ADD COLUMN IF NOT EXISTS booking_choose_doctor boolean NOT NULL DEFAULT true;

ALTER TABLE public.booking_requests
  ADD COLUMN IF NOT EXISTS appointment_type_id uuid REFERENCES public.appointment_types(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS provider_id uuid REFERENCES public.clinic_doctors(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS service_name text,
  ADD COLUMN IF NOT EXISTS any_provider boolean NOT NULL DEFAULT false;
ALTER TABLE public.booking_requests DROP CONSTRAINT IF EXISTS booking_requests_service_name_check;
ALTER TABLE public.booking_requests ADD CONSTRAINT booking_requests_service_name_check
  CHECK (service_name IS NULL OR char_length(service_name) <= 80);
CREATE INDEX IF NOT EXISTS idx_booking_requests_type ON public.booking_requests (appointment_type_id) WHERE appointment_type_id IS NOT NULL;
CREATE INDEX IF NOT EXISTS idx_booking_requests_provider ON public.booking_requests (provider_id) WHERE provider_id IS NOT NULL;

DROP INDEX IF EXISTS public.uq_booking_pending_slot;
CREATE UNIQUE INDEX uq_booking_pending_slot ON public.booking_requests
  (clinic_id, requested_date, requested_time, COALESCE(provider_id, '00000000-0000-0000-0000-000000000000'::uuid))
  WHERE status = 'pending';

-- ── المحرّك (داخلي) ────────────────────────────────────────────────────────────
CREATE OR REPLACE FUNCTION public._booking_svc_slots(p_clinic uuid, p_type uuid, p_provider uuid, p_from date, p_to date)
RETURNS TABLE(d date, t time without time zone, provider_id uuid)
LANGUAGE sql STABLE SECURITY DEFINER
SET search_path TO 'public'
AS $fn$
  WITH info AS (SELECT * FROM public.booking_clinic_info(p_clinic)),
  nw AS (SELECT (now() AT TIME ZONE 'Asia/Damascus') AS ts),
  svc AS (   -- the service: an active template marked for the page, 10–240 minutes
    SELECT at.default_duration_min AS dur, at.online_provider_ids AS pids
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
  busy AS (   -- what already holds a doctor and a chair: live appointments + pending requests
    SELECT a.date AS d, a.provider_id AS pid, a.time::interval AS s,
           a.time::interval + make_interval(mins => COALESCE(a.duration, 30)) AS e
      FROM public.appointments a
     WHERE a.doctor_id = p_clinic AND a.is_planned IS NOT TRUE AND a.date BETWEEN p_from AND p_to
       AND a.time IS NOT NULL AND a.status NOT IN ('cancelled','broken','no_show')
    UNION ALL
    SELECT br.requested_date, br.provider_id, br.requested_time::interval,
           br.requested_time::interval + make_interval(mins => br.duration)
      FROM public.booking_requests br
     WHERE br.clinic_id = p_clinic AND br.status = 'pending' AND br.requested_date BETWEEN p_from AND p_to
  ),
  nch AS (SELECT count(*)::int AS n FROM public.operatories WHERE doctor_id = p_clinic AND is_active IS NOT FALSE),
  chb AS (   -- a chair's own blocks (not a doctor's), one row per day
    SELECT dd.d, COALESCE(b.start_time, '00:00'::time)::interval AS s,
           CASE WHEN b.end_time IS NULL THEN '24:00'::interval ELSE b.end_time::interval END AS e
      FROM public.schedule_blocks b
      JOIN days dd ON dd.d >= b.date_from AND (b.date_to IS NULL OR dd.d <= b.date_to)
     WHERE b.doctor_id = p_clinic AND b.blocks_scheduling AND b.operatory_id IS NOT NULL AND b.provider_id IS NULL
       AND (b.weekdays IS NULL OR cardinality(b.weekdays) = 0 OR EXTRACT(DOW FROM dd.d)::smallint = ANY (b.weekdays))
       AND EXISTS (SELECT 1 FROM public.operatories o WHERE o.id = b.operatory_id AND o.doctor_id = p_clinic AND o.is_active IS NOT FALSE)
  )
  SELECT c.d, c.t, dc.id
    FROM cand c CROSS JOIN docs dc CROSS JOIN nch
   WHERE NOT EXISTS (SELECT 1 FROM blk WHERE blk.d = c.d AND blk.s < c.e AND c.s < blk.e)
     AND NOT EXISTS (SELECT 1 FROM off WHERE off.pid = dc.id AND off.d = c.d AND off.s < c.e AND c.s < off.e)
     AND NOT EXISTS (SELECT 1 FROM busy x WHERE x.d = c.d AND (x.pid = dc.id OR x.pid IS NULL) AND x.s < c.e AND c.s < x.e)
     AND (nch.n = 0 OR NOT EXISTS (   -- chairs: at the busiest moment of the service, one chair must still be free
           SELECT 1 FROM (SELECT c.s AS p
                          UNION SELECT x.s FROM busy x WHERE x.d = c.d AND x.s > c.s AND x.s < c.e
                          UNION SELECT h.s FROM chb h WHERE h.d = c.d AND h.s > c.s AND h.s < c.e) pts
            WHERE (SELECT count(*) FROM busy x WHERE x.d = c.d AND x.s <= pts.p AND pts.p < x.e)
                + (SELECT count(*) FROM chb h WHERE h.d = c.d AND h.s <= pts.p AND pts.p < h.e) >= nch.n));
$fn$;

REVOKE ALL ON FUNCTION public._booking_svc_slots(uuid, uuid, uuid, date, date) FROM anon, authenticated, public;

-- ── الخدمات على الصفحة (مجهول) ──────────────────────────────────────────────────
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
    SELECT at.id, at.name, at.default_duration_min AS dur, at.sort_order, at.created_at,
           (SELECT COALESCE(jsonb_agg(jsonb_build_object('id', dc.id, 'name', dc.name) ORDER BY dc.name), '[]'::jsonb)
              FROM docs dc
             WHERE at.online_provider_ids IS NULL OR cardinality(at.online_provider_ids) = 0 OR dc.id = ANY (at.online_provider_ids)) AS doctors
      FROM public.appointment_types at
     WHERE at.doctor_id = p_clinic AND at.is_active IS NOT FALSE AND at.online_bookable
       AND at.default_duration_min BETWEEN 10 AND 240
  )
  SELECT jsonb_build_object(
           'choose_doctor', cs.choose,
           'services', COALESCE((SELECT jsonb_agg(jsonb_build_object('id', sv.id, 'name', sv.name, 'dur', sv.dur,
                                                    'doctors', CASE WHEN cs.choose THEN sv.doctors ELSE '[]'::jsonb END)
                                  ORDER BY sv.sort_order NULLS LAST, sv.created_at)
                                   FROM sv WHERE jsonb_array_length(sv.doctors) > 0), '[]'::jsonb))
    FROM cs
   WHERE EXISTS (SELECT 1 FROM info);
$fn$;

REVOKE ALL ON FUNCTION public.booking_services(uuid) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.booking_services(uuid) TO anon, authenticated, service_role;

-- ── أوقاتُ خدمةٍ (مجهول) — «أي طبيب» = اتحادُ أوقات أطبائها ─────────────────────
CREATE OR REPLACE FUNCTION public.booking_service_slots(p_clinic uuid, p_type uuid, p_provider uuid, p_from date, p_to date)
RETURNS TABLE(d date, t time without time zone)
LANGUAGE sql STABLE SECURITY DEFINER
SET search_path TO 'public'
AS $fn$
  SELECT DISTINCT s.d, s.t
    FROM public._booking_svc_slots(p_clinic, p_type,
           CASE WHEN COALESCE((SELECT c.booking_choose_doctor FROM public.clinic_settings c WHERE c.owner_id = p_clinic), true)
                THEN p_provider END,
           p_from, p_to) s
   ORDER BY 1, 2;
$fn$;

REVOKE ALL ON FUNCTION public.booking_service_slots(uuid, uuid, uuid, date, date) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.booking_service_slots(uuid, uuid, uuid, date, date) TO anon, authenticated, service_role;

-- ── إنشاءُ طلب خدمة (داخلي — يُستدعى من booking_create_request وحدها) ───────────────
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

  SELECT s.provider_id INTO v_doc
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
       appointment_type_id, provider_id, service_name, any_provider)
    VALUES
      (p_clinic, p_name, p_phone, p_date, p_time, v_svc.dur, NULLIF(btrim(COALESCE(p_note,'')), ''),
       p_type, v_doc, left(v_svc.name, 80), v_any)
    RETURNING id INTO v_id;
  EXCEPTION WHEN unique_violation THEN
    RAISE EXCEPTION 'slot_taken';
  END;

  RETURN v_id;
END; $fn$;

REVOKE ALL ON FUNCTION public._booking_create_svc(uuid, text, text, date, time without time zone, text, uuid, uuid, integer) FROM anon, authenticated, public;

-- ── booking_create_request: جسمُ M184 + فرعُ الخدمة ──────────────────────────────
DROP FUNCTION IF EXISTS public.booking_create_request(uuid, text, text, date, time without time zone, text);
CREATE OR REPLACE FUNCTION public.booking_create_request(p_clinic uuid, p_name text, p_phone text, p_date date, p_time time without time zone, p_note text DEFAULT NULL::text, p_type uuid DEFAULT NULL::uuid, p_provider uuid DEFAULT NULL::uuid)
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
  IF p_type IS NOT NULL THEN
    RETURN public._booking_create_svc(p_clinic, v_name, v_phone, p_date, p_time, p_note, p_type, p_provider, v_info.max_days_ahead);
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

REVOKE ALL ON FUNCTION public.booking_create_request(uuid, text, text, date, time without time zone, text, uuid, uuid) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.booking_create_request(uuid, text, text, date, time without time zone, text, uuid, uuid) TO anon, authenticated, service_role;

COMMIT;
