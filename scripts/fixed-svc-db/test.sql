-- M291 on a real Postgres: one tooth or a whole bridge on a fixed-restoration service, the rename, and the catalogue.
\set ON_ERROR_STOP 1
CREATE TEMP TABLE r (n serial, ok boolean, name text);
GRANT ALL ON r TO authenticated; GRANT ALL ON SEQUENCE r_n_seq TO authenticated;
CREATE FUNCTION pg_temp.fails(q text) RETURNS boolean LANGUAGE plpgsql AS $$
BEGIN EXECUTE q; RETURN false; EXCEPTION WHEN check_violation THEN RETURN true; END $$;
-- the rename: the default name on a tagged service only
INSERT INTO r (ok, name) SELECT name = 'إعادة إلصاق' AND price = 500 AND bridge_svc, 'the clinic''s «الصاق جسر» becomes «إعادة إلصاق» (price and tag kept)'
  FROM treatments WHERE doctor_id = '00000000-0000-0000-0000-0000000000d1';
INSERT INTO r (ok, name) SELECT name = 'الصاق جسر العيادة', 'a name the clinic changed is left alone' FROM treatments WHERE doctor_id = '00000000-0000-0000-0000-0000000000d2';
INSERT INTO r (ok, name) SELECT name = 'الصاق جسر' AND target_part = 'bridge', 'an untagged old row (a bridge treatment) is left alone' FROM treatments WHERE doctor_id = '00000000-0000-0000-0000-0000000000d3';
INSERT INTO r (ok, name) SELECT name = 'الصاق جسر', 'another key with the same name is left alone' FROM treatments WHERE doctor_id = '00000000-0000-0000-0000-0000000000d4';
INSERT INTO r (ok, name) SELECT bridge_teeth = '14,15,16' AND type = 'الصاق جسر' AND cost = 500, 'a recorded bridge session is untouched' FROM ledger_sessions WHERE id = '00000000-0000-0000-0000-0000000000e1';
-- the catalogue a new account receives
INSERT INTO auth.users (id, email, raw_user_meta_data) VALUES ('00000000-0000-0000-0000-0000000000a1', 'a@t.t', '{"name":"د. تجربة"}');
SELECT public.handle_new_doctor_run('00000000-0000-0000-0000-0000000000a1');
INSERT INTO r (ok, name) SELECT count(*) = 52, 'a new account receives the 52 catalogue treatments' FROM treatments WHERE doctor_id = '00000000-0000-0000-0000-0000000000a1';
INSERT INTO r (ok, name) SELECT count(*) = 1 AND bool_and(name = 'إعادة إلصاق' AND target_part = 'arch' AND bridge_svc AND price = 0 AND sort_order = 11 AND NOT post_extraction),
  '… with «إعادة إلصاق» as the fixed-restoration service' FROM treatments WHERE doctor_id = '00000000-0000-0000-0000-0000000000a1' AND treatment_key = 'custom_1797092825110';
INSERT INTO r (ok, name) SELECT count(*) = 0, '… and no «الصاق جسر» any more' FROM treatments WHERE doctor_id = '00000000-0000-0000-0000-0000000000a1' AND name = 'الصاق جسر';
SET ROLE authenticated;
-- the session shape: one permanent tooth now, a bridge still
INSERT INTO r (ok, name) VALUES (NOT pg_temp.fails($$INSERT INTO ledger_sessions (doctor_id, type, cost, currency, arch, bridge_teeth) VALUES ('00000000-0000-0000-0000-0000000000d1', 'إعادة إلصاق', 0, 'SYP', 'U', '16')$$), 'one tooth (a crown) is accepted');
INSERT INTO r (ok, name) VALUES (NOT pg_temp.fails($$INSERT INTO ledger_sessions (doctor_id, type, cost, currency, arch, bridge_teeth) VALUES ('00000000-0000-0000-0000-0000000000d1', 'إعادة إلصاق', 0, 'SYP', 'L', '34,35,36')$$), 'a whole bridge is still accepted');
INSERT INTO r (ok, name) VALUES (NOT pg_temp.fails($$INSERT INTO ledger_sessions (doctor_id, type, cost, currency, arch, bridge_teeth) VALUES ('00000000-0000-0000-0000-0000000000d1', 'x', 0, 'SYP', 'U', '11,12,13,14,15,16,17,18,21,22,23,24,25,26,27,28')$$), 'sixteen teeth are accepted');
INSERT INTO r (ok, name) SELECT bool_and(pg_temp.fails(format($f$INSERT INTO ledger_sessions (doctor_id, type, cost, currency, arch, bridge_teeth) VALUES ('00000000-0000-0000-0000-0000000000d1', 'x', 0, 'SYP', 'U', %L)$f$, v))),
  'no malformed list passes (empty · primary tooth · 19 · trailing comma · spaces · 17 teeth)' FROM unnest(ARRAY['', '55', '19', '16,', ',16', '16, 17', '1', '11,12,13,14,15,16,17,18,21,22,23,24,25,26,27,28,31']) v;
INSERT INTO r (ok, name) VALUES (pg_temp.fails($$INSERT INTO ledger_sessions (doctor_id, type, cost, currency, arch, bridge_teeth, tooth_num) VALUES ('00000000-0000-0000-0000-0000000000d1', 'x', 0, 'SYP', 'U', '16', '16')$$), 'one tooth still rides on a jaw session (no tooth_num)');
INSERT INTO r (ok, name) VALUES (pg_temp.fails($$INSERT INTO ledger_sessions (doctor_id, type, cost, currency, bridge_teeth) VALUES ('00000000-0000-0000-0000-0000000000d1', 'x', 0, 'SYP', '16')$$), '… with its jaw');
INSERT INTO r (ok, name) VALUES (pg_temp.fails($$INSERT INTO ledger_sessions (doctor_id, type, cost, currency, arch, bridge_teeth, unit_teeth) VALUES ('00000000-0000-0000-0000-0000000000d1', 'x', 0, 'SYP', 'U', '16', '16')$$), '… and never with a denture''s teeth');
RESET ROLE;
SELECT CASE WHEN ok THEN 'ok ' ELSE 'FAIL ' END || n || ' ' || name FROM r ORDER BY n;
SELECT count(*) FILTER (WHERE ok) || '/' || count(*) FROM r;
