-- ════════════════════════════════════════════════════════════════════
-- Migration 258 — دوامُ الطبيب/الموظف على فترتين (per-person hours: an optional second period a day)
-- Date: 12 December 2026 | Idempotent: yes | Applied via Supabase MCP | Needs Migration 257 (_hours_periods)
--
-- WHY (ج2 of the clinic-hours round): the clinic's hours can now be two shifts a day (M257); a doctor's or an
-- employee's own hours (M222 · clinic_employees.work_schedule) could not — one ["HH:MM","HH:MM"] per weekday.
--
-- Model: a weekday's value is EITHER the flat pair it always was (one period — every existing row and every
--   reader stays valid) OR a list of one or two periods [["HH:MM","HH:MM"],["HH:MM","HH:MM"]], ascending and
--   not overlapping. Nothing is rewritten: existing rows keep their shape.
--   • _work_schedule_ok — the CHECK accepts both shapes.
--   • _provider_off_slots — Migration 223 body; a slot is inside the doctor's hours when it sits wholly inside
--     ANY of that weekday's periods (read through _hours_periods, which understands both shapes).
--   booking_blocked_slots / _portal_free_slots read it as before. book.html and portal.html are NOT touched.
--
-- ROLLBACK (only while no row carries two periods): re-apply _work_schedule_ok from Migration 222 and
--   _provider_off_slots from Migration 223.
-- ════════════════════════════════════════════════════════════════════

BEGIN;

-- ── 1) validator: {"0".."6": ["HH:MM","HH:MM"] | [["HH:MM","HH:MM"], ["HH:MM","HH:MM"]?]} ──────────
CREATE OR REPLACE FUNCTION public._work_schedule_ok(p JSONB)
RETURNS BOOLEAN
LANGUAGE plpgsql IMMUTABLE SET search_path = public
AS $$
DECLARE k TEXT; v JSONB; lst JSONB; per JSONB; a TEXT; b TEXT; prev TEXT;
BEGIN
  IF p IS NULL THEN RETURN true; END IF;
  IF jsonb_typeof(p) <> 'object' THEN RETURN false; END IF;
  FOR k, v IN SELECT * FROM jsonb_each(p) LOOP
    IF k !~ '^[0-6]$' OR jsonb_typeof(v) <> 'array' OR jsonb_array_length(v) = 0 THEN RETURN false; END IF;
    -- the flat pair (one period) or a list of one or two periods
    lst := CASE WHEN jsonb_typeof(v -> 0) = 'array' THEN v ELSE jsonb_build_array(v) END;
    IF jsonb_array_length(lst) NOT BETWEEN 1 AND 2 THEN RETURN false; END IF;
    prev := NULL;
    FOR per IN SELECT * FROM jsonb_array_elements(lst) LOOP
      IF jsonb_typeof(per) <> 'array' OR jsonb_array_length(per) <> 2 THEN RETURN false; END IF;
      a := per ->> 0; b := per ->> 1;
      IF a IS NULL OR b IS NULL OR a !~ '^([01][0-9]|2[0-3]):[0-5][0-9]$' OR b !~ '^([01][0-9]|2[0-3]):[0-5][0-9]$' THEN RETURN false; END IF;
      IF b <= a THEN RETURN false; END IF;
      IF prev IS NOT NULL AND a < prev THEN RETURN false; END IF;
      prev := b;
    END LOOP;
  END LOOP;
  RETURN true;
END; $$;

REVOKE ALL ON FUNCTION public._work_schedule_ok(jsonb) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public._work_schedule_ok(jsonb) TO authenticated, service_role;

-- ── 2) _provider_off_slots = Migration 223 body; «inside his hours» = wholly inside any period ──────
CREATE OR REPLACE FUNCTION public._provider_off_slots(p_clinic uuid, p_from date, p_to date)
RETURNS TABLE(provider_id uuid, d date, t time without time zone, dur integer)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public
AS $$
  WITH info AS (SELECT * FROM public.booking_clinic_info(p_clinic)),
  provs AS (
    SELECT cd.id,
           (SELECT e.work_schedule FROM public.clinic_employees e
             WHERE e.owner_id = p_clinic AND e.work_schedule IS NOT NULL
               AND (e.doctor_id = cd.id OR (cd.is_owner AND e.role = 'owner' AND e.doctor_id IS NULL))
             ORDER BY (e.doctor_id IS NOT NULL) DESC, e.created_at, e.id LIMIT 1) AS sched
      FROM public.clinic_doctors cd
     WHERE cd.owner_id = p_clinic AND cd.is_active IS NOT FALSE
       AND COALESCE(cd.provider_type, 'doctor') = 'doctor'   -- dentists only: a chair assistant never keeps the page open
  ),
  days AS (
    SELECT g.d::date AS d FROM info i
    CROSS JOIN LATERAL generate_series(p_from, p_to, interval '1 day') AS g(d)
    WHERE p_from IS NOT NULL AND p_to IS NOT NULL AND p_to >= p_from AND (p_to - p_from) <= 366
  ),
  inst AS (   -- blocking blocks in a doctor's name, one row per day (all-day = 00:00..24:00)
    SELECT dd.d, b.provider_id AS pid,
           COALESCE(b.start_time, '00:00'::time) AS s,
           CASE WHEN b.end_time IS NULL THEN '24:00'::interval ELSE b.end_time::interval END AS e
      FROM public.schedule_blocks b
      JOIN days dd ON dd.d >= b.date_from AND (b.date_to IS NULL OR dd.d <= b.date_to)
     WHERE b.doctor_id = p_clinic AND b.blocks_scheduling
       AND b.provider_id IS NOT NULL AND b.operatory_id IS NULL
       AND (b.weekdays IS NULL OR cardinality(b.weekdays) = 0 OR EXTRACT(DOW FROM dd.d)::smallint = ANY (b.weekdays))
  ),
  slots AS (
    SELECT dd.d, (i.work_start + (n * i.slot_minutes) * interval '1 minute')::time AS t, i.slot_minutes AS dur
      FROM days dd CROSS JOIN info i
      CROSS JOIN LATERAL generate_series(0, GREATEST(0, (EXTRACT(EPOCH FROM (i.work_end - i.work_start)) / 60 / i.slot_minutes)::int - 1)) AS n
     WHERE EXISTS (SELECT 1 FROM provs WHERE sched IS NOT NULL) OR EXISTS (SELECT 1 FROM inst)
  )
  SELECT p.id, s.d, s.t, s.dur
    FROM slots s CROSS JOIN provs p
   WHERE (p.sched IS NOT NULL AND NOT EXISTS (   -- M258: wholly inside one of that weekday's periods (a missing weekday = day off)
            SELECT 1 FROM public._hours_periods(p.sched, EXTRACT(DOW FROM s.d)::int) h
             WHERE s.t >= h.s AND s.t::interval + make_interval(mins => s.dur) <= h.e::interval))
      OR EXISTS (SELECT 1 FROM inst i WHERE i.d = s.d AND i.pid = p.id
                   AND i.s::interval < s.t::interval + make_interval(mins => s.dur) AND s.t::interval < i.e);
$$;
REVOKE ALL ON FUNCTION public._provider_off_slots(uuid, date, date) FROM anon, authenticated, public;

COMMIT;

-- Verification (Rule #238):
-- SELECT public._work_schedule_ok('{"0":["09:00","17:00"]}'),                              -- t (old shape)
--        public._work_schedule_ok('{"0":[["09:00","13:00"],["16:00","20:00"]]}'),         -- t
--        public._work_schedule_ok('{"0":[["09:00","13:00"],["12:00","20:00"]]}');         -- f (overlap)
