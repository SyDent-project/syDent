-- M287 on a real Postgres: the veneer tag, the VENEER surface on both tables, and the catalogue a new account receives.
\set ON_ERROR_STOP 1
CREATE TEMP TABLE r (n serial, ok boolean, name text);
GRANT ALL ON r TO authenticated; GRANT ALL ON SEQUENCE r_n_seq TO authenticated;
CREATE FUNCTION pg_temp.fails(q text) RETURNS boolean LANGUAGE plpgsql AS $$
BEGIN EXECUTE q; RETURN false; EXCEPTION WHEN check_violation THEN RETURN true; END $$;
INSERT INTO auth.users (id, email, raw_user_meta_data) VALUES ('00000000-0000-0000-0000-0000000000a1', 'a@t.t', '{"name":"د. تجربة"}');
SELECT public.handle_new_doctor_run('00000000-0000-0000-0000-0000000000a1');
INSERT INTO r (ok, name) SELECT count(*) = 50, 'a new account receives 50 catalogue treatments' FROM treatments WHERE doctor_id = '00000000-0000-0000-0000-0000000000a1';
INSERT INTO r (ok, name) SELECT count(*) = 1 AND bool_and(name = 'فينير غير مباشر (مخبري)' AND resto_kind = 'veneer' AND target_part = 'crown' AND category = 'prosth_cosmetic'
    AND needs_lab AND material = 'emax' AND dentition_scope = 'permanent' AND price = 0 AND sort_order = 49 AND NOT is_favorite AND is_active AND fill = '#db2777'),
  'the indirect veneer: a tagged crown treatment, lab, e.max, permanent teeth, price 0' FROM treatments WHERE doctor_id = '00000000-0000-0000-0000-0000000000a1' AND treatment_key = 'veneer';
INSERT INTO r (ok, name) SELECT count(*) = 1 AND bool_and(name = 'فينير مباشر (كومبوزيت)' AND resto_kind = 'veneer' AND target_part = 'crown' AND category = 'prosth_cosmetic'
    AND NOT needs_lab AND material IS NULL AND dentition_scope = 'permanent' AND price = 0 AND sort_order = 50 AND fill = '#f0abfc'),
  'the direct veneer: a tagged crown treatment, chairside, no material' FROM treatments WHERE doctor_id = '00000000-0000-0000-0000-0000000000a1' AND treatment_key = 'veneer-direct';
INSERT INTO r (ok, name) SELECT count(*) = 2, 'exactly two tagged treatments in the catalogue' FROM treatments WHERE doctor_id = '00000000-0000-0000-0000-0000000000a1' AND resto_kind IS NOT NULL;
INSERT INTO r (ok, name) SELECT count(*) = 50 AND count(DISTINCT sort_order) = 50, 'catalogue order stays one row per position' FROM treatments WHERE doctor_id = '00000000-0000-0000-0000-0000000000a1';
-- a clinic renamed its veneer: the seed running again must keep the clinic's row as it is (#868 — the mutant «DO UPDATE» was alive)
UPDATE treatments SET name = 'فينير العيادة' WHERE doctor_id = '00000000-0000-0000-0000-0000000000a1' AND treatment_key = 'veneer';
SELECT public.handle_new_doctor_run('00000000-0000-0000-0000-0000000000a1');
INSERT INTO r (ok, name) SELECT count(*) = 50, 'running it again adds nothing' FROM treatments WHERE doctor_id = '00000000-0000-0000-0000-0000000000a1';
INSERT INTO r (ok, name) SELECT name = 'فينير العيادة', '… and keeps a clinic''s own name for it' FROM treatments WHERE doctor_id = '00000000-0000-0000-0000-0000000000a1' AND treatment_key = 'veneer';
SET ROLE authenticated;
-- the tag
INSERT INTO r (ok, name) VALUES (NOT pg_temp.fails($$INSERT INTO treatments (doctor_id, treatment_key, name, label, fill, stroke, target_part, resto_kind) VALUES ('00000000-0000-0000-0000-0000000000a1', 'custom_v1', 'فينير زركون', 'ف', '#db2777', '#be185d', 'crown', 'veneer')$$), 'a clinic veneer on a crown surface is accepted');
INSERT INTO r (ok, name) VALUES (pg_temp.fails($$INSERT INTO treatments (doctor_id, treatment_key, name, label, fill, stroke, target_part, resto_kind) VALUES ('00000000-0000-0000-0000-0000000000a1', 'custom_v2', 'x', 'x', '#000000', '#000000', 'crown_full', 'veneer')$$), 'the tag on a full-crown treatment is refused');
INSERT INTO r (ok, name) VALUES (pg_temp.fails($$INSERT INTO treatments (doctor_id, treatment_key, name, label, fill, stroke, target_part, resto_kind) VALUES ('00000000-0000-0000-0000-0000000000a1', 'custom_v3', 'x', 'x', '#000000', '#000000', 'root', 'veneer')$$), 'the tag on a root treatment is refused');
INSERT INTO r (ok, name) VALUES (pg_temp.fails($$INSERT INTO treatments (doctor_id, treatment_key, name, label, fill, stroke, target_part, resto_kind) VALUES ('00000000-0000-0000-0000-0000000000a1', 'custom_v4', 'x', 'x', '#000000', '#000000', 'crown', 'inlay')$$), 'any other tag value is refused (round 1)');
INSERT INTO r (ok, name) VALUES (NOT pg_temp.fails($$INSERT INTO treatments (doctor_id, treatment_key, name, label, fill, stroke, target_part) VALUES ('00000000-0000-0000-0000-0000000000a1', 'custom_v5', 'x', 'x', '#000000', '#000000', 'mouth')$$), 'an untagged treatment of any target is untouched');
INSERT INTO r (ok, name) VALUES (pg_temp.fails($$UPDATE treatments SET target_part = 'root' WHERE treatment_key = 'veneer'$$), 'a veneer cannot be moved off the crown surface');
-- the surface on the chart
INSERT INTO r (ok, name) VALUES (NOT pg_temp.fails($$INSERT INTO teeth_status (doctor_id, patient_id, tooth_num, surface, treatment_key) VALUES ('00000000-0000-0000-0000-0000000000a1', '00000000-0000-0000-0000-0000000000b1', '11', 'VENEER', 'veneer')$$), 'the chart takes a VENEER row');
INSERT INTO r (ok, name) VALUES (NOT pg_temp.fails($$INSERT INTO teeth_status (doctor_id, patient_id, tooth_num, surface, treatment_key) VALUES ('00000000-0000-0000-0000-0000000000a1', '00000000-0000-0000-0000-0000000000b1', '11', 'B', 'custom_1781292854422')$$), 'a filling on B beside it is still accepted');
INSERT INTO r (ok, name) SELECT bool_and(NOT pg_temp.fails(format($f$INSERT INTO teeth_status (doctor_id, patient_id, tooth_num, surface, treatment_key) VALUES ('00000000-0000-0000-0000-0000000000a1', '00000000-0000-0000-0000-0000000000b2', '%s', %L, 'x')$f$, 10 + n, v))),
  'every surface accepted before is still accepted on the chart' FROM unnest(ARRAY['O','MOD','MODBLV','I','WHOLE','PONTIC','CROWN_FULL','BRIDGE','SPACER','SOCKET','COND','SN','DENTURE','R1','R1R2R3','P1','P1P2P3']) WITH ORDINALITY u(v, n);
INSERT INTO r (ok, name) SELECT bool_and(pg_temp.fails(format($f$INSERT INTO teeth_status (doctor_id, patient_id, tooth_num, surface, treatment_key) VALUES ('00000000-0000-0000-0000-0000000000a1', '00000000-0000-0000-0000-0000000000b3', '11', %L, 'x')$f$, v))),
  'no near-miss of the code passes on the chart' FROM unnest(ARRAY['veneer','VENEERS','VEN','BVENEER','']) v;
INSERT INTO r (ok, name) VALUES (NOT pg_temp.fails($$INSERT INTO ledger_sessions (doctor_id, type, cost, currency, tooth_num, surface, treatment_key) VALUES ('00000000-0000-0000-0000-0000000000a1', 'فينير', 0, 'USD', '11', 'VENEER', 'veneer')$$), 'a session takes the VENEER surface');
INSERT INTO r (ok, name) VALUES (NOT pg_temp.fails($$INSERT INTO ledger_sessions (doctor_id, type, cost, currency) VALUES ('00000000-0000-0000-0000-0000000000a1', 'x', 0, 'USD')$$), 'a session with no surface is still accepted');
INSERT INTO r (ok, name) SELECT bool_and(NOT pg_temp.fails(format($f$INSERT INTO ledger_sessions (doctor_id, type, cost, currency, tooth_num, surface) VALUES ('00000000-0000-0000-0000-0000000000a1', 'x', 0, 'USD', '11', %L)$f$, v))),
  'every surface accepted before is still accepted on a session' FROM unnest(ARRAY['O','MOD','WHOLE','PONTIC','CROWN_FULL','BRIDGE','SPACER','SOCKET','R1','R1R2R3','P1','P1P2P3']) v;
INSERT INTO r (ok, name) SELECT bool_and(pg_temp.fails(format($f$INSERT INTO ledger_sessions (doctor_id, type, cost, currency, tooth_num, surface) VALUES ('00000000-0000-0000-0000-0000000000a1', 'x', 0, 'USD', '11', %L)$f$, v))),
  'chart-only surfaces stay off sessions, and no near-miss passes' FROM unnest(ARRAY['COND','SN','DENTURE','veneer','VENEERS']) v;
RESET ROLE;
INSERT INTO r (ok, name) SELECT count(*) = 1 AND bool_and(is_nullable = 'YES'), 'one new nullable column on treatments' FROM information_schema.columns WHERE table_schema = 'public' AND table_name = 'treatments' AND column_name = 'resto_kind';
SELECT 'FAIL ' || name FROM r WHERE NOT ok ORDER BY n;
SELECT count(*) FILTER (WHERE ok) || '/' || count(*) FROM r;
