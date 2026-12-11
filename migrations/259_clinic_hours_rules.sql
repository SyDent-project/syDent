-- ════════════════════════════════════════════════════════════════════
-- Migration 259 — دوامٌ مؤقت بتاريخ ودوامٌ استثنائي ليوم واحد (dated clinic hours: Ramadan hours, a one-day exception)
-- Date: 12 December 2026 | Idempotent: yes | Applied via Supabase MCP | Needs Migration 257
--
-- WHY (ج3 of the clinic-hours round — Dentally «calendar overrides» for one day · Dentrix Ascend working hours
-- for a time frame): the weekly hours could be closed for a period (schedule_blocks) but never CHANGED for one:
-- no Ramadan hours, no opening on a day that is normally off, no shorter day before a holiday.
--
-- Model:
--   • clinic_settings.hours_rules JSONB — NULL/[] = none. A list (≤ 30) of
--       {"id": text, "title": text, "from": "YYYY-MM-DD", "to": "YYYY-MM-DD", "hours": <weekday map as work_hours; {} = closed>}
--     For a given date the rule with the SHORTEST range covering it wins (a one-day exception beats Ramadan
--     hours), the later entry on a tie. Inside a rule a missing weekday is a day off. No new table: the row,
--     its RLS, its subscription gate and its backup are the clinic_settings ones.
--   • _clinic_hours_on(clinic, date) — internal: the periods in force that date (rule → map → legacy columns).
--   • _clinic_closed_slots — now per DATE through _clinic_hours_on (was per weekday from the map).
--   • booking_clinic_info — the envelope (working days · earliest start · latest end) the public page builds
--     its grid on is widened by the rules that touch the booking horizon, so a rule may open a weekday or an
--     hour the base week does not have; every slot outside that date's real periods is closed by branch (d).
--     Body otherwise = the live one (account gate · M141 subscription gate · M83 plan gate · Δ5).
--   book.html and portal.html are NOT touched.
--
-- ROLLBACK: re-apply booking_clinic_info from Migration 141/83 (live body before this) and
--   _clinic_closed_slots from Migration 257;
--   DROP FUNCTION IF EXISTS public._clinic_hours_on(uuid, date);
--   ALTER TABLE public.clinic_settings DROP CONSTRAINT IF EXISTS clinic_settings_hours_rules_ok, DROP COLUMN IF EXISTS hours_rules;
--   DROP FUNCTION IF EXISTS public._clinic_hours_rules_ok(jsonb);
-- ════════════════════════════════════════════════════════════════════

BEGIN;

-- ── 1) validator ───────────────────────────────────────────────────────────────────────────────────
CREATE OR REPLACE FUNCTION public._clinic_hours_rules_ok(p JSONB)
RETURNS BOOLEAN
LANGUAGE plpgsql IMMUTABLE SET search_path = public
AS $$
DECLARE r JSONB; f TEXT; t TEXT; df DATE; dt DATE;
BEGIN
  IF p IS NULL THEN RETURN true; END IF;
  IF jsonb_typeof(p) <> 'array' OR jsonb_array_length(p) > 30 THEN RETURN false; END IF;
  FOR r IN SELECT * FROM jsonb_array_elements(p) LOOP
    IF jsonb_typeof(r) <> 'object' THEN RETURN false; END IF;
    f := r ->> 'from'; t := r ->> 'to';
    IF f IS NULL OR t IS NULL OR f !~ '^\d{4}-\d{2}-\d{2}$' OR t !~ '^\d{4}-\d{2}-\d{2}$' THEN RETURN false; END IF;
    BEGIN df := f::date; dt := t::date; EXCEPTION WHEN others THEN RETURN false; END;
    IF dt < df OR (dt - df) > 366 THEN RETURN false; END IF;
    IF jsonb_typeof(r -> 'id') IS DISTINCT FROM 'string' OR char_length(r ->> 'id') NOT BETWEEN 1 AND 40 THEN RETURN false; END IF;
    IF r ? 'title' AND jsonb_typeof(r -> 'title') NOT IN ('string', 'null') THEN RETURN false; END IF;
    IF char_length(COALESCE(r ->> 'title', '')) > 60 THEN RETURN false; END IF;
    IF r -> 'hours' IS NULL OR NOT public._clinic_hours_ok(r -> 'hours', true) THEN RETURN false; END IF;
  END LOOP;
  RETURN true;
END; $$;
REVOKE ALL ON FUNCTION public._clinic_hours_rules_ok(jsonb) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public._clinic_hours_rules_ok(jsonb) TO authenticated, service_role;

ALTER TABLE public.clinic_settings ADD COLUMN IF NOT EXISTS hours_rules JSONB;
DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'clinic_settings_hours_rules_ok') THEN
    ALTER TABLE public.clinic_settings
      ADD CONSTRAINT clinic_settings_hours_rules_ok CHECK (public._clinic_hours_rules_ok(hours_rules));
  END IF;
END $$;
COMMENT ON COLUMN public.clinic_settings.hours_rules IS
  'دوامٌ مؤقت/استثنائي (M259): قائمة {id, title, from, to, hours} — hours خريطةٌ كـwork_hours ({} = مغلق). لتاريخٍ بعينه يحكم الأقصرُ مدىً ثم الأحدث.';

-- ── 2) the periods in force on a date: rule → map → legacy columns ─────────────────────────────────
CREATE OR REPLACE FUNCTION public._clinic_hours_on(p_clinic uuid, p_date date)
RETURNS TABLE(s TIME WITHOUT TIME ZONE, e TIME WITHOUT TIME ZONE)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public
AS $$
  WITH cs AS (SELECT c.work_hours, c.hours_rules, c.booking_work_days, c.booking_work_start, c.booking_work_end
                FROM public.clinic_settings c WHERE c.owner_id = p_clinic),
  rule AS (
    SELECT r.v -> 'hours' AS hours
      FROM cs CROSS JOIN LATERAL jsonb_array_elements(COALESCE(cs.hours_rules, '[]'::jsonb)) WITH ORDINALITY AS r(v, ord)
     WHERE p_date BETWEEN (r.v ->> 'from')::date AND (r.v ->> 'to')::date
     ORDER BY ((r.v ->> 'to')::date - (r.v ->> 'from')::date), r.ord DESC
     LIMIT 1
  )
  SELECT p.s, p.e FROM rule CROSS JOIN LATERAL public._hours_periods(rule.hours, EXTRACT(DOW FROM p_date)::int) p
  UNION ALL
  SELECT p.s, p.e FROM cs CROSS JOIN LATERAL public._hours_periods(cs.work_hours, EXTRACT(DOW FROM p_date)::int) p
   WHERE cs.work_hours IS NOT NULL AND NOT EXISTS (SELECT 1 FROM rule)
  UNION ALL
  SELECT cs.booking_work_start, cs.booking_work_end FROM cs
   WHERE cs.work_hours IS NULL AND NOT EXISTS (SELECT 1 FROM rule)
     AND cs.booking_work_start IS NOT NULL AND cs.booking_work_end IS NOT NULL
     AND EXTRACT(DOW FROM p_date)::int::text = ANY (string_to_array(regexp_replace(COALESCE(cs.booking_work_days, ''), '\s', '', 'g'), ','));
$$;
REVOKE ALL ON FUNCTION public._clinic_hours_on(uuid, date) FROM PUBLIC, anon, authenticated;

-- ── 3) grid slots outside that DATE's periods / the patient window ─────────────────────────────────
CREATE OR REPLACE FUNCTION public._clinic_closed_slots(p_clinic uuid, p_from date, p_to date)
RETURNS TABLE(d date, t time without time zone, dur integer)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public
AS $$
  WITH info AS (SELECT * FROM public.booking_clinic_info(p_clinic)),
  cs AS (SELECT (c.work_hours IS NOT NULL OR jsonb_array_length(COALESCE(c.hours_rules, '[]'::jsonb)) > 0) AS mapped,
                c.booking_from, c.booking_to
           FROM public.clinic_settings c
          WHERE c.owner_id = p_clinic
            AND (c.work_hours IS NOT NULL OR jsonb_array_length(COALESCE(c.hours_rules, '[]'::jsonb)) > 0
                 OR c.booking_from IS NOT NULL OR c.booking_to IS NOT NULL)),
  days AS (
    SELECT g.d::date AS d FROM info i
    CROSS JOIN LATERAL generate_series(p_from, p_to, interval '1 day') AS g(d)
    WHERE p_from IS NOT NULL AND p_to IS NOT NULL AND p_to >= p_from AND (p_to - p_from) <= 366
  ),
  open AS (   -- that date's periods, resolved once per day
    SELECT dd.d, p.s, p.e FROM days dd CROSS JOIN cs CROSS JOIN LATERAL public._clinic_hours_on(p_clinic, dd.d) p
     WHERE cs.mapped
  ),
  slots AS (   -- the booking grid, built only when there is something to close
    SELECT dd.d, (i.work_start + (n * i.slot_minutes) * interval '1 minute')::time AS t, i.slot_minutes AS dur
      FROM days dd CROSS JOIN info i CROSS JOIN cs
      CROSS JOIN LATERAL generate_series(0, GREATEST(0, (EXTRACT(EPOCH FROM (i.work_end - i.work_start)) / 60 / i.slot_minutes)::int - 1)) AS n
  )
  SELECT s.d, s.t, s.dur
    FROM slots s CROSS JOIN cs
   WHERE (cs.mapped AND NOT EXISTS (
            SELECT 1 FROM open p
             WHERE p.d = s.d AND s.t >= p.s AND s.t::interval + make_interval(mins => s.dur) <= p.e::interval))
      OR (cs.booking_from IS NOT NULL AND s.t < cs.booking_from)
      OR (cs.booking_to   IS NOT NULL AND s.t::interval + make_interval(mins => s.dur) > cs.booking_to::interval);
$$;
REVOKE ALL ON FUNCTION public._clinic_closed_slots(uuid, date, date) FROM PUBLIC, anon, authenticated;

-- ── 4) booking_clinic_info = the live body; the envelope is widened by the rules inside the horizon ─
CREATE OR REPLACE FUNCTION public.booking_clinic_info(p_clinic uuid)
RETURNS TABLE(clinic_name text, clinic_phone text, slot_minutes integer, work_days text, work_start time without time zone, work_end time without time zone, max_days_ahead integer, booking_note text)
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path TO 'public'
AS $function$
DECLARE
  v_status  TEXT;
  v_plan    TEXT;
  v_allowed BOOLEAN;
  v_today   DATE := (now() AT TIME ZONE 'Asia/Damascus')::date;
BEGIN
  -- account gate: mirrors ensureAccountAccessible (fail-open on missing row)
  SELECT tr.status, tr.plan INTO v_status, v_plan FROM public.trial_requests tr
  WHERE tr.user_id = p_clinic LIMIT 1;
  IF v_status IN ('new','rejected','suspended') THEN RETURN; END IF;
  -- M141: subscription gate — expired (trial or paid) / missing row ⇒ booking closed.
  IF public.tenant_access_level(p_clinic) <> 'full' THEN RETURN; END IF;

  -- Migration 83 — per-plan module gate (server twin of SyDentPlan.can('booking')):
  -- blocked ONLY when the plan's entitlements JSONB carries an explicit
  -- booking=false. Everything else is fail-open (grandfather), matching the
  -- client contract exactly. v_allowed stays NULL when the plan row is
  -- missing → `IS FALSE` is false → allowed.
  IF v_plan IS NOT NULL THEN
    SELECT (COALESCE(sp.entitlements->>'booking', 'true') <> 'false')
      INTO v_allowed
      FROM public.subscription_plans sp
     WHERE sp.code = v_plan;
    IF v_allowed IS FALSE THEN RETURN; END IF;
  END IF;

  RETURN QUERY
  SELECT cs.clinic_name, cs.clinic_phone, cs.booking_slot_minutes,
         -- M259: working days ∪ the weekdays opened by the rules inside the booking horizon
         COALESCE((SELECT string_agg(DISTINCT u.d, ',' ORDER BY u.d)
                     FROM unnest(string_to_array(regexp_replace(COALESCE(cs.booking_work_days, ''), '\s', '', 'g'), ',')
                                 || string_to_array(COALESCE(x.days, ''), ',')) AS u(d)
                    WHERE u.d ~ '^[0-6]$'), cs.booking_work_days),
         LEAST(cs.booking_work_start, x.s), GREATEST(cs.booking_work_end, x.e),
         cs.booking_max_days_ahead, cs.booking_note
  FROM public.clinic_settings cs
  LEFT JOIN LATERAL (
    SELECT string_agg(DISTINCT k.key, ',') AS days, min(p.s) AS s, max(p.e) AS e
      FROM jsonb_array_elements(COALESCE(cs.hours_rules, '[]'::jsonb)) AS r(v)
     CROSS JOIN LATERAL jsonb_object_keys(r.v -> 'hours') AS k(key)
     CROSS JOIN LATERAL public._hours_periods(r.v -> 'hours', k.key::int) p
     WHERE (r.v ->> 'to')::date >= v_today
       AND (r.v ->> 'from')::date <= v_today + LEAST(GREATEST(COALESCE(cs.booking_max_days_ahead, 30), 1), 365)
  ) x ON true
  WHERE cs.owner_id = p_clinic
    AND cs.booking_enabled = true
    -- Δ5 hardening: insane slot config (e.g. 0 → division by zero in the
    -- grid check) renders the clinic unavailable rather than erroring.
    AND cs.booking_slot_minutes BETWEEN 10 AND 240;
END; $function$;

COMMIT;

-- Verification (Rule #238):
-- SELECT public._clinic_hours_rules_ok('[{"id":"a","from":"2027-02-08","to":"2027-03-09","hours":{"6":[["10:00","15:00"],["20:00","23:00"]]}}]'),  -- t
--        public._clinic_hours_rules_ok('[{"id":"a","from":"2027-03-09","to":"2027-02-08","hours":{}}]');                                         -- f
