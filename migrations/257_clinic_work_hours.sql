-- ════════════════════════════════════════════════════════════════════
-- Migration 257 — دوامُ العيادة: كل يومٍ بساعاته، وفترتان باليوم (clinic working hours per weekday, split shifts)
-- Date: 12 December 2026 | Idempotent: yes | Applied via Supabase MCP
--
-- WHY (owner's review, 11/12/2026 — Dentally «Opening hours» per day · Dentrix «Practice Schedule» ·
-- Open Dental several time blocks a day · Dentrix Ascend separate online-booking hours):
-- the clinic's hours were ONE start/end for every working day, stored inside the online-booking settings
-- (booking_work_days/start/end) and editable only from the booking card — which a plan without the booking
-- module replaces with a lock note, although calendar shading, dashboard gaps, lab due dates and leave
-- counting all read those columns.
--
-- Model:
--   • clinic_settings.work_hours JSONB — NULL = the legacy model (one start/end for every working day).
--     Otherwise a map weekday '0'..'6' (0 = Sunday, JS getDay / schedule_blocks convention) → one or two
--     periods [["HH:MM","HH:MM"], …], ascending and not overlapping. A missing weekday is a day off.
--   • The legacy columns stay the single thing every existing reader needs: a BEFORE trigger derives them
--     from the map (working days · earliest start · latest end = the envelope the booking grid is built on).
--     An OLD cached client that edits the legacy columns directly (map untouched in the same write) puts the
--     legacy model back in force (work_hours := NULL) — its edit is never silently ignored.
--   • clinic_settings.booking_from / booking_to TIME — optional narrower window for PATIENT self-booking
--     (public page + portal); NULL = the whole working day.
--   • _hours_periods(map, dow) — periods of one weekday; accepts the flat single pair too (the per-person
--     work_schedule of M222), so one reader serves both.
--   • _clinic_closed_slots(clinic, from, to) — internal: booking-grid slots that are not wholly inside a
--     period of their weekday, or outside the patient window. Zero rows without building the grid when the
--     clinic has neither a map nor a window.
--   • booking_blocked_slots gains branch (d) = those slots. book.html and portal.html are NOT touched:
--     booking_busy_slots / booking_create_request / _portal_free_slots already read this function.
--
-- Security: no new table, no policy change (clinic_settings_owner_all + sub gate already cover the row).
--   The validator is executable by the writing role only; the two internal functions by nobody but definers.
--
-- ROLLBACK:
--   re-apply booking_blocked_slots from Migration 223;
--   DROP FUNCTION IF EXISTS public._clinic_closed_slots(uuid, date, date);
--   DROP TRIGGER IF EXISTS trg_clinic_settings_hours_sync ON public.clinic_settings;
--   DROP FUNCTION IF EXISTS public._clinic_settings_hours_sync();
--   ALTER TABLE public.clinic_settings DROP CONSTRAINT IF EXISTS clinic_settings_work_hours_ok,
--     DROP CONSTRAINT IF EXISTS clinic_settings_booking_window_ok,
--     DROP COLUMN IF EXISTS work_hours, DROP COLUMN IF EXISTS booking_from, DROP COLUMN IF EXISTS booking_to;
--   DROP FUNCTION IF EXISTS public._hours_periods(jsonb, integer);
--   DROP FUNCTION IF EXISTS public._clinic_hours_ok(jsonb, boolean);
-- ════════════════════════════════════════════════════════════════════

BEGIN;

-- ── 1) validator: {"0".."6": [["HH:MM","HH:MM"], ["HH:MM","HH:MM"]?]} ──────────────────────────────
--    p_allow_empty: a dated schedule may be «closed all week» ({}); the clinic's base map may not.
CREATE OR REPLACE FUNCTION public._clinic_hours_ok(p JSONB, p_allow_empty BOOLEAN DEFAULT false)
RETURNS BOOLEAN
LANGUAGE plpgsql IMMUTABLE SET search_path = public
AS $$
DECLARE k TEXT; v JSONB; per JSONB; a TEXT; b TEXT; prev TEXT; n INT := 0;
BEGIN
  IF p IS NULL THEN RETURN true; END IF;
  IF jsonb_typeof(p) <> 'object' THEN RETURN false; END IF;
  FOR k, v IN SELECT * FROM jsonb_each(p) LOOP
    IF k !~ '^[0-6]$' OR jsonb_typeof(v) <> 'array' OR jsonb_array_length(v) NOT BETWEEN 1 AND 2 THEN RETURN false; END IF;
    prev := NULL;
    FOR per IN SELECT * FROM jsonb_array_elements(v) LOOP
      IF jsonb_typeof(per) <> 'array' OR jsonb_array_length(per) <> 2 THEN RETURN false; END IF;
      a := per ->> 0; b := per ->> 1;
      IF a IS NULL OR b IS NULL OR a !~ '^([01][0-9]|2[0-3]):[0-5][0-9]$' OR b !~ '^([01][0-9]|2[0-3]):[0-5][0-9]$' THEN RETURN false; END IF;
      IF b <= a THEN RETURN false; END IF;
      IF prev IS NOT NULL AND a < prev THEN RETURN false; END IF;   -- second period starts at/after the first one's end
      prev := b;
    END LOOP;
    n := n + 1;
  END LOOP;
  RETURN n > 0 OR p_allow_empty;
END; $$;

REVOKE ALL ON FUNCTION public._clinic_hours_ok(jsonb, boolean) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public._clinic_hours_ok(jsonb, boolean) TO authenticated, service_role;

-- ── 2) periods of one weekday (both shapes: list of periods, or the flat single pair of M222) ───────
CREATE OR REPLACE FUNCTION public._hours_periods(p JSONB, p_dow INTEGER)
RETURNS TABLE(s TIME WITHOUT TIME ZONE, e TIME WITHOUT TIME ZONE)
LANGUAGE sql IMMUTABLE SET search_path = public
AS $$
  SELECT (x.v ->> 0)::time, (x.v ->> 1)::time
    FROM (SELECT CASE WHEN jsonb_typeof(p -> p_dow::text -> 0) = 'array' THEN p -> p_dow::text
                      WHEN jsonb_typeof(p -> p_dow::text)      = 'array' THEN jsonb_build_array(p -> p_dow::text)
                 END AS arr) a
   CROSS JOIN LATERAL jsonb_array_elements(COALESCE(a.arr, '[]'::jsonb)) AS x(v);
$$;
REVOKE ALL ON FUNCTION public._hours_periods(jsonb, integer) FROM PUBLIC, anon, authenticated;

-- ── 3) clinic_settings — the map + the patient self-booking window ─────────────────────────────────
ALTER TABLE public.clinic_settings
  ADD COLUMN IF NOT EXISTS work_hours   JSONB,
  ADD COLUMN IF NOT EXISTS booking_from TIME WITHOUT TIME ZONE,
  ADD COLUMN IF NOT EXISTS booking_to   TIME WITHOUT TIME ZONE;
DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'clinic_settings_work_hours_ok') THEN
    ALTER TABLE public.clinic_settings
      ADD CONSTRAINT clinic_settings_work_hours_ok CHECK (public._clinic_hours_ok(work_hours, false));
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'clinic_settings_booking_window_ok') THEN
    ALTER TABLE public.clinic_settings
      ADD CONSTRAINT clinic_settings_booking_window_ok
      CHECK (booking_from IS NULL OR booking_to IS NULL OR booking_to > booking_from);
  END IF;
END $$;
COMMENT ON COLUMN public.clinic_settings.work_hours IS
  'دوامُ العيادة (M257): NULL = النموذجُ القديم (booking_work_days/start/end) · خريطة يوم الأسبوع ''0''..''6'' (0 = الأحد) ⇒ فترةٌ أو فترتان [["HH:MM","HH:MM"],…] · اليومُ الغائب عطلة. الأعمدةُ القديمة تُشتقّ منها بالمشغِّل.';
COMMENT ON COLUMN public.clinic_settings.booking_from IS
  'بدايةُ نافذة حجز المريض الذاتي (M257): NULL = من أول الدوام.';
COMMENT ON COLUMN public.clinic_settings.booking_to IS
  'نهايةُ نافذة حجز المريض الذاتي (M257): NULL = حتى آخر الدوام.';

-- ── 4) the legacy columns follow the map ───────────────────────────────────────────────────────────
CREATE OR REPLACE FUNCTION public._clinic_settings_hours_sync()
RETURNS TRIGGER
LANGUAGE plpgsql SET search_path = public
AS $$
DECLARE v_days TEXT; v_s TIME; v_e TIME;
BEGIN
  IF NEW.work_hours IS NULL THEN RETURN NEW; END IF;
  -- An old cached client edits the legacy columns and never sends the map: its edit wins (legacy model back).
  IF TG_OP = 'UPDATE' AND NEW.work_hours IS NOT DISTINCT FROM OLD.work_hours
     AND (NEW.booking_work_days  IS DISTINCT FROM OLD.booking_work_days
       OR NEW.booking_work_start IS DISTINCT FROM OLD.booking_work_start
       OR NEW.booking_work_end   IS DISTINCT FROM OLD.booking_work_end) THEN
    NEW.work_hours := NULL;
    RETURN NEW;
  END IF;
  SELECT string_agg(DISTINCT k.key, ',' ORDER BY k.key), min(p.s), max(p.e)
    INTO v_days, v_s, v_e
    FROM jsonb_object_keys(NEW.work_hours) AS k(key)
   CROSS JOIN LATERAL public._hours_periods(NEW.work_hours, k.key::int) p;
  IF v_days IS NOT NULL THEN
    NEW.booking_work_days  := v_days;
    NEW.booking_work_start := v_s;
    NEW.booking_work_end   := v_e;
  END IF;
  RETURN NEW;
END; $$;
REVOKE ALL ON FUNCTION public._clinic_settings_hours_sync() FROM PUBLIC, anon, authenticated;

DROP TRIGGER IF EXISTS trg_clinic_settings_hours_sync ON public.clinic_settings;
CREATE TRIGGER trg_clinic_settings_hours_sync
  BEFORE INSERT OR UPDATE ON public.clinic_settings
  FOR EACH ROW EXECUTE FUNCTION public._clinic_settings_hours_sync();

-- ── 5) grid slots outside the clinic's periods / the patient window ────────────────────────────────
CREATE OR REPLACE FUNCTION public._clinic_closed_slots(p_clinic uuid, p_from date, p_to date)
RETURNS TABLE(d date, t time without time zone, dur integer)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public
AS $$
  WITH info AS (SELECT * FROM public.booking_clinic_info(p_clinic)),
  cs AS (SELECT c.work_hours, c.booking_from, c.booking_to FROM public.clinic_settings c
          WHERE c.owner_id = p_clinic
            AND (c.work_hours IS NOT NULL OR c.booking_from IS NOT NULL OR c.booking_to IS NOT NULL)),
  days AS (
    SELECT g.d::date AS d FROM info i
    CROSS JOIN LATERAL generate_series(p_from, p_to, interval '1 day') AS g(d)
    WHERE p_from IS NOT NULL AND p_to IS NOT NULL AND p_to >= p_from AND (p_to - p_from) <= 366
  ),
  slots AS (   -- the booking grid, built only when there is something to close
    SELECT dd.d, (i.work_start + (n * i.slot_minutes) * interval '1 minute')::time AS t, i.slot_minutes AS dur
      FROM days dd CROSS JOIN info i CROSS JOIN cs
      CROSS JOIN LATERAL generate_series(0, GREATEST(0, (EXTRACT(EPOCH FROM (i.work_end - i.work_start)) / 60 / i.slot_minutes)::int - 1)) AS n
  )
  SELECT s.d, s.t, s.dur
    FROM slots s CROSS JOIN cs
   WHERE (cs.work_hours IS NOT NULL AND NOT EXISTS (
            SELECT 1 FROM public._hours_periods(cs.work_hours, EXTRACT(DOW FROM s.d)::int) p
             WHERE s.t >= p.s AND s.t::interval + make_interval(mins => s.dur) <= p.e::interval))
      OR (cs.booking_from IS NOT NULL AND s.t < cs.booking_from)
      OR (cs.booking_to   IS NOT NULL AND s.t::interval + make_interval(mins => s.dur) > cs.booking_to::interval);
$$;
REVOKE ALL ON FUNCTION public._clinic_closed_slots(uuid, date, date) FROM PUBLIC, anon, authenticated;

-- ── 6) booking_blocked_slots = Migration 223 body + branch (d) ─────────────────────────────────────
CREATE OR REPLACE FUNCTION public.booking_blocked_slots(p_clinic uuid, p_from date, p_to date)
RETURNS TABLE(d date, t time without time zone, dur integer)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public
AS $$
  WITH info AS (SELECT * FROM public.booking_clinic_info(p_clinic)),
  days AS (
    SELECT g.d::date AS d FROM info i
    CROSS JOIN LATERAL generate_series(p_from, p_to, interval '1 day') AS g(d)
    WHERE p_from IS NOT NULL AND p_to IS NOT NULL AND p_to >= p_from AND (p_to - p_from) <= 366
  ),
  slots AS (   -- the booking grid, per day
    SELECT dd.d, (i.work_start + (n * i.slot_minutes) * interval '1 minute')::time AS t, i.slot_minutes AS dur
      FROM days dd CROSS JOIN info i
      CROSS JOIN LATERAL generate_series(0, GREATEST(0, (EXTRACT(EPOCH FROM (i.work_end - i.work_start)) / 60 / i.slot_minutes)::int - 1)) AS n
  ),
  inst AS (   -- clinic-wide and chair blocks, one row per day (a doctor's blocks live in _provider_off_slots)
    SELECT dd.d, b.operatory_id,
           COALESCE(b.start_time, '00:00'::time) AS s,
           CASE WHEN b.end_time IS NULL THEN '24:00'::interval ELSE b.end_time::interval END AS e
      FROM public.schedule_blocks b
      JOIN days dd ON dd.d >= b.date_from AND (b.date_to IS NULL OR dd.d <= b.date_to)
     WHERE b.doctor_id = p_clinic AND b.blocks_scheduling AND b.provider_id IS NULL
       AND (b.weekdays IS NULL OR cardinality(b.weekdays) = 0 OR EXTRACT(DOW FROM dd.d)::smallint = ANY (b.weekdays))
  ),
  nprov AS (SELECT count(*) AS n FROM public.clinic_doctors WHERE owner_id = p_clinic AND is_active IS NOT FALSE
               AND COALESCE(provider_type, 'doctor') = 'doctor'),
  ops   AS (SELECT id FROM public.operatories WHERE doctor_id = p_clinic AND is_active IS NOT FALSE),
  offc  AS (SELECT o.d, o.t, count(DISTINCT o.provider_id) AS n FROM public._provider_off_slots(p_clinic, p_from, p_to) o GROUP BY 1, 2),
  shut  AS (SELECT c.d, c.t FROM public._clinic_closed_slots(p_clinic, p_from, p_to) c)
  SELECT s.d, s.t, s.dur
    FROM slots s
    CROSS JOIN nprov
    LEFT JOIN offc ON offc.d = s.d AND offc.t = s.t
   WHERE
     -- (a) clinic-wide block
     EXISTS (SELECT 1 FROM inst i WHERE i.d = s.d AND i.operatory_id IS NULL
               AND i.s::interval < s.t::interval + make_interval(mins => s.dur) AND s.t::interval < i.e)
     -- (b) every active doctor is outside his hours or on leave
     OR (nprov.n > 0 AND COALESCE(offc.n, 0) = nprov.n)
     -- (c) every active chair is blocked
     OR ((SELECT count(*) FROM ops) > 0 AND NOT EXISTS (
           SELECT 1 FROM ops o WHERE NOT EXISTS (
             SELECT 1 FROM inst i WHERE i.d = s.d AND i.operatory_id = o.id
               AND i.s::interval < s.t::interval + make_interval(mins => s.dur) AND s.t::interval < i.e)))
     -- (d) M257: outside that weekday's periods (between two shifts, a shorter day) or the patient window
     OR EXISTS (SELECT 1 FROM shut c WHERE c.d = s.d AND c.t = s.t);
$$;

COMMIT;

-- Verification (Rule #238):
-- SELECT public._clinic_hours_ok('{"6":[["09:00","13:00"],["16:00","20:00"]]}'),   -- t
--        public._clinic_hours_ok('{"6":[["09:00","13:00"],["12:00","20:00"]]}'),   -- f (overlap)
--        public._clinic_hours_ok('{}'), public._clinic_hours_ok('{}', true);        -- f t
-- SELECT * FROM public._hours_periods('{"4":["09:00","14:00"]}', 4);               -- one row (flat pair)
