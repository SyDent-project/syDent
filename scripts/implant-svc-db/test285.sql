-- M285 on a real Postgres: the expanded implant record (torque · ISQ · bone · timing · stage) and the lot on a site-service session.
\set ON_ERROR_STOP 1
CREATE TEMP TABLE r (n serial, ok boolean, name text);
GRANT ALL ON r TO authenticated; GRANT ALL ON SEQUENCE r_n_seq TO authenticated;
CREATE FUNCTION pg_temp.fails(q text) RETURNS boolean LANGUAGE plpgsql AS $$
BEGIN EXECUTE q; RETURN false; EXCEPTION WHEN check_violation THEN RETURN true; END $$;
INSERT INTO implant_log (owner_id, patient_id, tooth_num, brand, removed_at, removal_reason) VALUES ('00000000-0000-0000-0000-0000000000a1', '00000000-0000-0000-0000-0000000000b1', '46', 'OLD', '2026-12-01', 'fracture');
SET ROLE authenticated;
\set L 'INSERT INTO implant_log (owner_id, patient_id, tooth_num'
\set V 'VALUES (''00000000-0000-0000-0000-0000000000a1'', ''00000000-0000-0000-0000-0000000000b1'', ''36'''
INSERT INTO r (ok, name) VALUES (NOT pg_temp.fails(:'L' || ', brand) ' || :'V' || $$, 'X')$$), 'a record with none of the new fields still saves');
INSERT INTO r (ok, name) VALUES (NOT pg_temp.fails(:'L' || ', torque_ncm, isq_place, isq_uncover, bone_type, timing, stage_mode) ' || :'V' || $$, 35, 72, 78, 'D2', 'immediate', 'one')$$), 'a full surgical record saves');
INSERT INTO r (ok, name) VALUES (NOT pg_temp.fails(:'L' || ', torque_ncm) ' || :'V' || $$, 0.5)$$) AND NOT pg_temp.fails(:'L' || ', torque_ncm) ' || :'V' || $$, 150)$$), 'torque: the bounds pass (decimals too)');
INSERT INTO r (ok, name) VALUES (pg_temp.fails(:'L' || ', torque_ncm) ' || :'V' || $$, 0)$$) AND pg_temp.fails(:'L' || ', torque_ncm) ' || :'V' || $$, -5)$$), 'torque: zero and negative are refused');
INSERT INTO r (ok, name) VALUES (pg_temp.fails(:'L' || ', torque_ncm) ' || :'V' || $$, 150.5)$$), 'torque: above 150 is refused');
INSERT INTO r (ok, name) VALUES (NOT pg_temp.fails(:'L' || ', isq_place, isq_uncover) ' || :'V' || $$, 1, 100)$$), 'ISQ: 1 and 100 pass');
INSERT INTO r (ok, name) VALUES (pg_temp.fails(:'L' || ', isq_place) ' || :'V' || $$, 0)$$) AND pg_temp.fails(:'L' || ', isq_place) ' || :'V' || $$, 101)$$), 'ISQ at placement outside 1–100 is refused');
INSERT INTO r (ok, name) VALUES (pg_temp.fails(:'L' || ', isq_uncover) ' || :'V' || $$, 0)$$) AND pg_temp.fails(:'L' || ', isq_uncover) ' || :'V' || $$, 101)$$), 'ISQ at uncovering outside 1–100 is refused');
INSERT INTO r (ok, name) SELECT bool_and(NOT pg_temp.fails(:'L' || ', bone_type) ' || :'V' || format(', %L)', v))), 'the four bone types pass' FROM unnest(ARRAY['D1', 'D2', 'D3', 'D4']) v;
INSERT INTO r (ok, name) VALUES (pg_temp.fails(:'L' || ', bone_type) ' || :'V' || $$, 'D5')$$) AND pg_temp.fails(:'L' || ', bone_type) ' || :'V' || $$, 'd2')$$), 'another bone type is refused');
INSERT INTO r (ok, name) SELECT bool_and(NOT pg_temp.fails(:'L' || ', timing) ' || :'V' || format(', %L)', v))), 'the three timings pass' FROM unnest(ARRAY['immediate', 'early', 'delayed']) v;
INSERT INTO r (ok, name) VALUES (pg_temp.fails(:'L' || ', timing) ' || :'V' || $$, 'late')$$), 'another timing is refused');
INSERT INTO r (ok, name) SELECT bool_and(NOT pg_temp.fails(:'L' || ', stage_mode) ' || :'V' || format(', %L)', v))), 'one-stage and two-stage pass' FROM unnest(ARRAY['one', 'two']) v;
INSERT INTO r (ok, name) VALUES (pg_temp.fails(:'L' || ', stage_mode) ' || :'V' || $$, 'three')$$), 'another stage mode is refused');
INSERT INTO r (ok, name) VALUES (NOT pg_temp.fails($$UPDATE implant_log SET isq_uncover = 80 WHERE brand = 'X'$$) AND pg_temp.fails($$UPDATE implant_log SET isq_uncover = 180 WHERE brand = 'X'$$), 'an existing record takes its ISQ later — within the bounds');
INSERT INTO r (ok, name) VALUES (NOT pg_temp.fails($$UPDATE implant_log SET torque_ncm = 30, bone_type = 'D3' WHERE brand = 'OLD'$$), 'a removed implant''s record can still be completed');
INSERT INTO r (ok, name) VALUES (pg_temp.fails($$UPDATE implant_log SET removal_reason = 'whatever' WHERE brand = 'OLD'$$), 'the removal constraint of M283 still holds');
-- the lot on a session
\set S 'INSERT INTO ledger_sessions (doctor_id, type, cost, currency'
\set W 'VALUES (''00000000-0000-0000-0000-0000000000a1'', ''x'', 0, ''USD'''
INSERT INTO r (ok, name) VALUES (NOT pg_temp.fails(:'S' || ', arch, implant_site, implant_mat, implant_lot) ' || :'W' || $$, 'L', '36', 'xenograft', 'BG-2291')$$), 'a site session takes a lot (with its type)');
INSERT INTO r (ok, name) VALUES (NOT pg_temp.fails(:'S' || ', arch, implant_site, implant_lot) ' || :'W' || $$, 'U', '16', 'L1')$$), 'a site session takes a lot with no type');
INSERT INTO r (ok, name) VALUES (NOT pg_temp.fails(:'S' || ', tooth_num, surface, treatment_key, implant_lot) ' || :'W' || $$, '46', 'WHOLE', 'socket-graft', 'SG-7')$$), 'the socket-graft tooth session takes a lot');
INSERT INTO r (ok, name) VALUES (pg_temp.fails(:'S' || ', tooth_num, surface, treatment_key, implant_lot) ' || :'W' || $$, '46', 'WHOLE', 'composite', 'L1')$$), 'another tooth treatment takes no lot');
INSERT INTO r (ok, name) VALUES (pg_temp.fails(:'S' || ', tooth_num, surface, implant_lot) ' || :'W' || $$, '46', 'WHOLE', 'L1')$$), 'a tooth session with no treatment key takes no lot (NULL-safe)');
INSERT INTO r (ok, name) VALUES (pg_temp.fails(:'S' || ', arch, implant_lot) ' || :'W' || $$, 'L', 'L1')$$), 'a jaw session with no site takes no lot');
INSERT INTO r (ok, name) VALUES (pg_temp.fails(:'S' || ', arch, implant_site, implant_lot) ' || :'W' || $$, 'L', '36', '')$$), 'an empty lot is refused (NULL means none)');
INSERT INTO r (ok, name) VALUES (NOT pg_temp.fails(:'S' || ', arch, implant_site, implant_lot) ' || :'W' || format(', %L, %L, %L)', 'L', '36', repeat('a', 60))) AND pg_temp.fails(:'S' || ', arch, implant_site, implant_lot) ' || :'W' || format(', %L, %L, %L)', 'L', '36', repeat('a', 61))), 'a lot of 60 characters passes, 61 is refused');
INSERT INTO r (ok, name) VALUES (NOT pg_temp.fails(:'S' || ', arch, implant_site) ' || :'W' || $$, 'L', '36')$$) AND NOT pg_temp.fails(:'S' || ', tooth_num, surface) ' || :'W' || $$, '11', 'O')$$), 'sessions with no lot save as before');
INSERT INTO r (ok, name) VALUES (pg_temp.fails(:'S' || ', arch, implant_site, implant_mat) ' || :'W' || $$, 'L', '36', 'gold')$$), 'the type constraint of M283 still holds');
RESET ROLE;
INSERT INTO r (ok, name) SELECT count(*) = 6 AND bool_and(is_nullable = 'YES') AND bool_and(column_default IS NULL), 'six new columns on implant_log, all nullable with no default' FROM information_schema.columns WHERE table_schema = 'public' AND table_name = 'implant_log' AND column_name IN ('torque_ncm', 'isq_place', 'isq_uncover', 'bone_type', 'timing', 'stage_mode');
INSERT INTO r (ok, name) SELECT count(*) = 1 AND bool_and(is_nullable = 'YES' AND data_type = 'text' AND column_default IS NULL), 'implant_lot on ledger_sessions: nullable text' FROM information_schema.columns WHERE table_schema = 'public' AND table_name = 'ledger_sessions' AND column_name = 'implant_lot';
INSERT INTO r (ok, name) SELECT count(*) = 1 AND bool_and(removed_at = '2026-12-01' AND removal_reason = 'fracture' AND isq_place IS NULL), 'the row that existed before the migration is untouched by it' FROM implant_log WHERE brand = 'OLD';
SELECT 'FAIL ' || name FROM r WHERE NOT ok ORDER BY n;
SELECT count(*) FILTER (WHERE ok) || '/' || count(*) FROM r;
