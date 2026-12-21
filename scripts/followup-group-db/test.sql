-- M290 on a real Postgres: one visit recorded (or planned) for several treatments, all or nothing.
\set ON_ERROR_STOP 1
CREATE TEMP TABLE r (n serial, ok boolean, name text);
GRANT ALL ON r TO authenticated; GRANT ALL ON SEQUENCE r_n_seq TO authenticated;
CREATE FUNCTION pg_temp.err(q text) RETURNS text LANGUAGE plpgsql AS $$
BEGIN EXECUTE q; RETURN ''; EXCEPTION WHEN OTHERS THEN RETURN SQLERRM; END $$;
CREATE FUNCTION pg_temp.n(p uuid) RETURNS bigint LANGUAGE sql AS $$ SELECT count(*) FROM ledger_sessions WHERE parent_id = p $$;
SELECT set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-0000000000a1', false);
SET ROLE authenticated;
\set V1 '''00000000-0000-0000-0000-000000000011'''
\set V2 '''00000000-0000-0000-0000-000000000012'''
\set V3 '''00000000-0000-0000-0000-000000000013'''
\set CR '''00000000-0000-0000-0000-000000000021'''
\set PL '''00000000-0000-0000-0000-000000000031'''
\set OP '''00000000-0000-0000-0000-000000000041'''
\set OC '''00000000-0000-0000-0000-000000000051'''
\set KD '''00000000-0000-0000-0000-000000000062'''
-- (A) one done visit for three veneers
CREATE TEMP TABLE j AS SELECT public.session_followup_add_many(ARRAY[:V3, :V1, :V2, :V3]::uuid[], current_date, '00000000-0000-0000-0000-0000000000d1', '  تجربة  ', 'ملاحظة', false) AS v;
INSERT INTO r (ok, name) SELECT jsonb_array_length(v -> 'sessions') = 3, 'three treatments ⇒ three follow-ups (a repeated id counts once)' FROM j;
INSERT INTO r (ok, name) SELECT (v -> 'sessions' -> 0 ->> 'parent_id') = '00000000-0000-0000-0000-000000000013' AND (v -> 'sessions' -> 2 ->> 'parent_id') = '00000000-0000-0000-0000-000000000012', '… in the order they were given' FROM j;
INSERT INTO r (ok, name) SELECT bool_and(parent_id IS NOT NULL AND cost = 0 AND status = 'completed' AND date = current_date AND description = 'تجربة' AND notes = 'ملاحظة'
    AND provider_id = '00000000-0000-0000-0000-0000000000d1' AND type = 'متابعة — فينير' AND currency = 'SYP' AND tooth_num IS NULL), 'each is a free completed follow-up under its own treatment, same day, step and doctor'
  FROM ledger_sessions WHERE parent_id IN (:V1, :V2, :V3) AND status = 'completed';
INSERT INTO r (ok, name) SELECT count(*) = 3 AND bool_and(followup_state = 'open'), 'the three treatments read «قيد الإنجاز»' FROM ledger_sessions WHERE id IN (:V1, :V2, :V3);
INSERT INTO r (ok, name) SELECT (v -> 'states' ->> '00000000-0000-0000-0000-000000000013') = 'open' AND (v ->> 'dropped')::int = 0, 'the answer carries each state' FROM j;
INSERT INTO r (ok, name) SELECT count(*) = 1, 'the planned visit of a veneer stays (not the last visit)' FROM ledger_sessions WHERE id = :KD;
-- (B) all or nothing: one invalid treatment in the list ⇒ nothing saved
INSERT INTO r (ok, name) VALUES (pg_temp.err($$SELECT public.session_followup_add_many(ARRAY['00000000-0000-0000-0000-000000000012', '00000000-0000-0000-0000-000000000031']::uuid[], current_date, NULL, 'x', NULL, false)$$) LIKE '%followup_base_invalid%', 'a planned (not done) treatment in the list is refused…');
INSERT INTO r (ok, name) VALUES (pg_temp.n(:V2) = 1, '… and the valid one beside it got nothing (all or nothing)');
INSERT INTO r (ok, name) VALUES (pg_temp.err($$SELECT public.session_followup_add_many(ARRAY['00000000-0000-0000-0000-000000000012', '00000000-0000-0000-0000-000000000062']::uuid[], current_date, NULL, 'x', NULL, false)$$) LIKE '%followup_base_invalid%', 'a follow-up row is no treatment to follow');
INSERT INTO r (ok, name) VALUES (pg_temp.err($$SELECT public.session_followup_add_many(ARRAY['00000000-0000-0000-0000-000000000051']::uuid[], current_date, NULL, 'x', NULL, false)$$) LIKE '%followup_base_invalid%', 'another clinic''s treatment is refused');
INSERT INTO r (ok, name) VALUES (pg_temp.err($$SELECT public.session_followup_add_many(ARRAY['00000000-0000-0000-0000-000000000012', '00000000-0000-0000-0000-000000000041']::uuid[], current_date, NULL, 'x', NULL, false)$$) LIKE '%followup_group_invalid%', 'two patients in one list are refused');
INSERT INTO r (ok, name) VALUES (pg_temp.err($$SELECT public.session_followup_add_many(ARRAY[]::uuid[], current_date, NULL, 'x', NULL, false)$$) LIKE '%followup_group_invalid%'
  AND pg_temp.err($$SELECT public.session_followup_add_many(ARRAY[NULL]::uuid[], current_date, NULL, 'x', NULL, false)$$) LIKE '%followup_group_invalid%'
  AND pg_temp.err($$SELECT public.session_followup_add_many(NULL, current_date, NULL, 'x', NULL, false)$$) LIKE '%followup_group_invalid%', 'an empty list is refused');
INSERT INTO r (ok, name) VALUES (pg_temp.err($$SELECT public.session_followup_add_many(ARRAY(SELECT gen_random_uuid() FROM generate_series(1, 33)), current_date, NULL, 'x', NULL, false)$$) LIKE '%followup_group_invalid%', 'more than 32 is refused');
INSERT INTO r (ok, name) VALUES (pg_temp.err($$SELECT public.session_followup_add_many(ARRAY['00000000-0000-0000-0000-000000000012', '00000000-0000-0000-0000-000000000013']::uuid[], current_date - 5, NULL, 'x', NULL, false)$$) LIKE '%followup_date_invalid%'
  AND pg_temp.n(:V2) = 1 AND pg_temp.n(:V3) = 1, 'a date before a treatment is refused for the whole list');
INSERT INTO r (ok, name) VALUES (pg_temp.err($$SELECT public.session_followup_add_many(ARRAY['00000000-0000-0000-0000-000000000012']::uuid[], current_date, '00000000-0000-0000-0000-0000000000d9', 'x', NULL, false)$$) LIKE '%followup_provider_invalid%', 'another clinic''s doctor is refused');
-- (C) the last visit: every treatment closes, each loses its own planned visits
CREATE TEMP TABLE j2 AS SELECT public.session_followup_add_many(ARRAY[:V1, :CR]::uuid[], current_date, NULL, 'إلصاق نهائي', NULL, true) AS v;
INSERT INTO r (ok, name) SELECT count(*) = 2 AND bool_and(followup_state = 'closed'), '«آخر جلسة» closes every treatment in the list' FROM ledger_sessions WHERE id IN (:V1, :CR);
INSERT INTO r (ok, name) SELECT (v ->> 'dropped')::int = 2 AND NOT EXISTS (SELECT 1 FROM ledger_sessions WHERE id IN ('00000000-0000-0000-0000-000000000061', '00000000-0000-0000-0000-000000000062')), '… and drops each one''s planned visit (counted together)' FROM j2;
INSERT INTO r (ok, name) SELECT (v -> 'sessions' -> 1 ->> 'currency') = 'USD', 'each follow-up keeps its own treatment''s currency' FROM j2;
-- (D) the next visit planned for several treatments at once
CREATE TEMP TABLE j3 AS SELECT public.session_followup_plan_many(ARRAY[:V2, :V3]::uuid[], current_date + 7, NULL, 'تجربة', NULL) AS v;
INSERT INTO r (ok, name) SELECT jsonb_array_length(v -> 'sessions') = 2 AND (v ->> 'state') = 'open', 'two treatments ⇒ two planned visits' FROM j3;
INSERT INTO r (ok, name) SELECT count(*) = 2 AND bool_and(status = 'planned' AND cost = 0 AND date = current_date + 7), 'planned, free, on the chosen day' FROM ledger_sessions WHERE parent_id IN (:V2, :V3) AND status = 'planned';
INSERT INTO r (ok, name) SELECT followup_state = 'open', 'a treatment with no state becomes «قيد الإنجاز» when its next visit is planned' FROM ledger_sessions WHERE id = :V3;
INSERT INTO r (ok, name) VALUES (pg_temp.err($$SELECT public.session_followup_plan_many(ARRAY['00000000-0000-0000-0000-000000000012', '00000000-0000-0000-0000-000000000013']::uuid[], current_date - 1, NULL, 'x', NULL)$$) LIKE '%followup_date_invalid%', 'a next visit in the past is refused');
INSERT INTO r (ok, name) VALUES (pg_temp.err($$SELECT public.session_followup_plan_many(ARRAY['00000000-0000-0000-0000-000000000012', '00000000-0000-0000-0000-000000000031']::uuid[], current_date + 3, NULL, 'x', NULL)$$) LIKE '%followup_base_invalid%'
  AND (SELECT count(*) FROM ledger_sessions WHERE parent_id = :V2 AND status = 'planned') = 1, 'planning is all or nothing too');
INSERT INTO r (ok, name) VALUES (pg_temp.err($$SELECT public.session_followup_plan_many(ARRAY['00000000-0000-0000-0000-000000000012', '00000000-0000-0000-0000-000000000041']::uuid[], current_date + 3, NULL, 'x', NULL)$$) LIKE '%followup_group_invalid%', 'planning for two patients is refused');
-- (E) the money never moves: follow-ups cost nothing
INSERT INTO r (ok, name) SELECT COALESCE(sum(cost), 0) = 0, 'every follow-up row is free' FROM ledger_sessions WHERE parent_id IS NOT NULL;
RESET ROLE;
-- (F) callers: the signed-in clinic only (anon has no execute)
INSERT INTO r (ok, name) SELECT NOT has_function_privilege('anon', 'public.session_followup_add_many(uuid[], date, uuid, text, text, boolean)', 'EXECUTE')
  AND NOT has_function_privilege('anon', 'public.session_followup_plan_many(uuid[], date, uuid, text, text)', 'EXECUTE')
  AND has_function_privilege('authenticated', 'public.session_followup_add_many(uuid[], date, uuid, text, text, boolean)', 'EXECUTE'), 'anon cannot call them; the signed-in clinic can';
INSERT INTO r (ok, name) SELECT bool_and(NOT p.prosecdef), 'they run as the caller (RLS applies)' FROM pg_proc p WHERE p.proname IN ('session_followup_add_many', 'session_followup_plan_many', '_followup_group_ids');
SELECT 'FAIL ' || name FROM r WHERE NOT ok ORDER BY n;
SELECT count(*) FILTER (WHERE ok) || '/' || count(*) FROM r;
