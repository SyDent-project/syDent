-- M293 on a real Postgres: a recorded follow-up visit is edited — one row, or the whole visit, all or nothing.
\set ON_ERROR_STOP 1
CREATE TEMP TABLE r (n serial, ok boolean, name text);
GRANT ALL ON r TO authenticated; GRANT ALL ON SEQUENCE r_n_seq TO authenticated;
CREATE FUNCTION pg_temp.err(q text) RETURNS text LANGUAGE plpgsql AS $$
BEGIN EXECUTE q; RETURN ''; EXCEPTION WHEN OTHERS THEN RETURN SQLERRM; END $$;
SELECT set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-0000000000a1', false);
SET ROLE authenticated;
\set V1 00000000-0000-0000-0000-000000000011
\set V2 00000000-0000-0000-0000-000000000012
\set V3 00000000-0000-0000-0000-000000000013
\set CR 00000000-0000-0000-0000-000000000021
\set D1 00000000-0000-0000-0000-0000000000d1
\set D9 00000000-0000-0000-0000-0000000000d9
\set PL 00000000-0000-0000-0000-000000000062
CREATE TEMP TABLE j AS SELECT public.session_followup_add_many(ARRAY[:'V1', :'V2', :'V3']::uuid[], current_date, NULL, 'طبعة', 'ملاحظة', false) AS v;
SELECT v -> 'sessions' -> 0 ->> 'id' AS k1, v -> 'sessions' -> 1 ->> 'id' AS k2, v -> 'sessions' -> 2 ->> 'id' AS k3 FROM j \gset
CREATE TEMP TABLE j1 AS SELECT public.session_followup_add(:'CR', current_date, NULL, 'إلصاق', NULL, false) AS v;
SELECT v -> 'session' ->> 'id' AS kc FROM j1 \gset
INSERT INTO r (ok, name) SELECT count(DISTINCT created_at) = 1, 'the three rows of one visit carry one created_at' FROM ledger_sessions WHERE id IN (:'k1', :'k2', :'k3');
CREATE TEMP TABLE e1 AS SELECT public.session_followup_edit(:'k1', p_step => '  تجربة   أولى ', p_set_step => true) AS v;
INSERT INTO r (ok, name) SELECT description = 'تجربة أولى' AND notes = 'ملاحظة' AND date = current_date AND cost = 0, 'the step alone changes, trimmed; notes, date and cost stay' FROM ledger_sessions WHERE id = :'k1';
INSERT INTO r (ok, name) SELECT bool_and(description = 'طبعة'), 'the other treatments of the visit stay unless asked' FROM ledger_sessions WHERE id IN (:'k2', :'k3');
INSERT INTO r (ok, name) SELECT jsonb_array_length(v -> 'sessions') = 1 AND v -> 'sessions' -> 0 ->> 'description' = 'تجربة أولى', 'the answer carries the edited row' FROM e1;
CREATE TEMP TABLE e2 AS SELECT public.session_followup_edit(:'k2', p_date => current_date - 1, p_provider => :'D1', p_set_provider => true, p_step => 'تعديل', p_set_step => true, p_visit => true) AS v;
INSERT INTO r (ok, name) SELECT count(*) = 3 AND bool_and(description = 'تعديل' AND notes = 'ملاحظة' AND date = current_date - 1 AND provider_id = :'D1'), 'the whole visit: step, date and doctor on its three rows' FROM ledger_sessions WHERE id IN (:'k1', :'k2', :'k3');
INSERT INTO r (ok, name) SELECT jsonb_array_length(v -> 'sessions') = 3 AND v -> 'sessions' -> 0 ->> 'date' = (current_date - 1)::text, 'the answer carries all of them as saved' FROM e2;
INSERT INTO r (ok, name) SELECT description = 'إلصاق' AND date = current_date, 'another visit is untouched' FROM ledger_sessions WHERE id = :'kc';
INSERT INTO r (ok, name) VALUES (pg_temp.err(format('SELECT public.session_followup_edit(%L, p_date => current_date - 200, p_step => ''x'', p_set_step => true, p_visit => true)', :'k1')) LIKE '%followup_date_invalid%', 'a date before its treatment is refused');
INSERT INTO r (ok, name) SELECT bool_and(description = 'تعديل' AND date = current_date - 1), '… and nothing of the visit was saved' FROM ledger_sessions WHERE id IN (:'k1', :'k2', :'k3');
INSERT INTO r (ok, name) VALUES (pg_temp.err(format('SELECT public.session_followup_edit(%L, p_date => current_date + 5)', :'k1')) LIKE '%session_date_future%', 'a done visit cannot move to the future');
INSERT INTO r (ok, name) VALUES (pg_temp.err(format('SELECT public.session_followup_edit(%L, p_provider => %L, p_set_provider => true)', :'k1', :'D9')) LIKE '%session_provider_invalid%', 'another clinic''s doctor is refused');
INSERT INTO r (ok, name) VALUES (pg_temp.err(format('SELECT public.session_followup_edit(%L, p_date => current_date - 1)', :'PL')) LIKE '%followup_date_invalid%', 'a planned visit cannot move to the past');
INSERT INTO r (ok, name) VALUES (pg_temp.err(format('SELECT public.session_followup_edit(%L, p_date => current_date + 9)', :'PL')) = '', '… but moves to a coming day');
INSERT INTO r (ok, name) VALUES (pg_temp.err(format('SELECT public.session_followup_edit(%L, p_step => '' '', p_set_step => true, p_notes => NULL, p_set_notes => true)', :'k1')) LIKE '%followup_text_empty%', 'a visit is never left without a step and a note');
INSERT INTO r (ok, name) VALUES (pg_temp.err(format('SELECT public.session_followup_edit(%L, p_notes => NULL, p_set_notes => true)', :'k1')) = '', 'notes alone can be cleared');
INSERT INTO r (ok, name) SELECT notes IS NULL AND description = 'تعديل', '… and the step stays' FROM ledger_sessions WHERE id = :'k1';
INSERT INTO r (ok, name) VALUES (pg_temp.err(format('SELECT public.session_followup_edit(%L, p_step => repeat(''a'', 81), p_set_step => true)', :'k1')) LIKE '%followup_text_too_long%'
  AND pg_temp.err(format('SELECT public.session_followup_edit(%L, p_notes => repeat(''a'', 2001), p_set_notes => true)', :'k1')) LIKE '%followup_text_too_long%', 'too long a text is refused');
INSERT INTO r (ok, name) VALUES (pg_temp.err(format('SELECT public.session_followup_edit(%L, p_step => ''x'', p_set_step => true)', :'V1')) LIKE '%followup_edit_invalid%', 'a base treatment is never edited here');
SELECT set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-0000000000a2', false);
INSERT INTO r (ok, name) VALUES (pg_temp.err(format('SELECT public.session_followup_edit(%L, p_step => ''x'', p_set_step => true)', :'k1')) LIKE '%followup_edit_invalid%', 'another clinic''s visit is refused');
RESET ROLE;
INSERT INTO r (ok, name) SELECT NOT prosecdef AND NOT has_function_privilege('anon', oid, 'EXECUTE') AND has_function_privilege('authenticated', oid, 'EXECUTE'), 'runs as the caller, never for anon' FROM pg_proc WHERE proname = 'session_followup_edit';
SELECT 'FAIL ' || name FROM r WHERE ok IS NOT TRUE;
SELECT count(*) FILTER (WHERE ok) || '/' || count(*) FROM r;
