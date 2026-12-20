-- M283 on a real Postgres: the abutment tag and its types, the implant removal record, and the catalogue a new account receives.
\set ON_ERROR_STOP 1
CREATE TEMP TABLE r (n serial, ok boolean, name text);
GRANT ALL ON r TO authenticated; GRANT ALL ON SEQUENCE r_n_seq TO authenticated;
CREATE FUNCTION pg_temp.fails(q text) RETURNS boolean LANGUAGE plpgsql AS $$
BEGIN EXECUTE q; RETURN false; EXCEPTION WHEN check_violation THEN RETURN true; END $$;
INSERT INTO auth.users (id, email, raw_user_meta_data) VALUES ('00000000-0000-0000-0000-0000000000a1', 'a@t.t', '{"name":"د. تجربة"}');
SELECT public.handle_new_doctor_run('00000000-0000-0000-0000-0000000000a1');
INSERT INTO r (ok, name) SELECT count(*) = 48, 'a new account receives 48 catalogue treatments' FROM treatments WHERE doctor_id = '00000000-0000-0000-0000-0000000000a1';
INSERT INTO r (ok, name) SELECT count(*) = 1 AND bool_and(name = 'دعامة على زرعة' AND implant_svc = 'abutment' AND target_part = 'arch' AND category = 'implantology' AND price = 0 AND sort_order = 48 AND NOT needs_lab AND is_active),
  'the abutment row: a tagged jaw treatment in the implant category, price 0, last in order' FROM treatments WHERE doctor_id = '00000000-0000-0000-0000-0000000000a1' AND treatment_key = 'implant-abutment';
INSERT INTO r (ok, name) SELECT count(*) = 7 AND count(DISTINCT sort_order) = 7, 'seven site services, the six of M281 untouched' FROM treatments WHERE doctor_id = '00000000-0000-0000-0000-0000000000a1' AND implant_svc IS NOT NULL;
SELECT public.handle_new_doctor_run('00000000-0000-0000-0000-0000000000a1');
INSERT INTO r (ok, name) SELECT count(*) = 48, 'running it again adds nothing' FROM treatments WHERE doctor_id = '00000000-0000-0000-0000-0000000000a1';
SET ROLE authenticated;
INSERT INTO r (ok, name) VALUES (NOT pg_temp.fails($$INSERT INTO treatments (doctor_id, treatment_key, name, label, fill, stroke, target_part, implant_svc) VALUES ('00000000-0000-0000-0000-0000000000a1', 'custom_ab', 'دعامة مخصصة', 'د', '#000', '#000', 'arch', 'abutment')$$), 'a clinic treatment may be tagged abutment');
INSERT INTO r (ok, name) VALUES (pg_temp.fails($$INSERT INTO treatments (doctor_id, treatment_key, name, label, fill, stroke, target_part, implant_svc) VALUES ('00000000-0000-0000-0000-0000000000a1', 'custom_ab2', 'x', 'x', '#000', '#000', 'crown', 'abutment')$$), 'the abutment tag needs a jaw treatment');
INSERT INTO r (ok, name) VALUES (pg_temp.fails($$INSERT INTO treatments (doctor_id, treatment_key, name, label, fill, stroke, target_part, implant_svc) VALUES ('00000000-0000-0000-0000-0000000000a1', 'custom_ab3', 'x', 'x', '#000', '#000', 'arch', 'abutments')$$), 'an unknown tag is refused');
INSERT INTO r (ok, name) VALUES (NOT pg_temp.fails($$INSERT INTO treatments (doctor_id, treatment_key, name, label, fill, stroke, target_part, implant_svc) VALUES ('00000000-0000-0000-0000-0000000000a1', 'custom_cr', 'x', 'x', '#000', '#000', 'arch', 'crown')$$), 'the older tags still pass');
INSERT INTO r (ok, name) SELECT bool_and(NOT pg_temp.fails(format($f$INSERT INTO ledger_sessions (doctor_id, type, cost, currency, arch, implant_site, implant_mat) VALUES ('00000000-0000-0000-0000-0000000000a1', 'دعامة', 0, 'USD', 'L', '36', %L)$f$, v))),
  'a site session takes each of the five abutment types' FROM unnest(ARRAY['abut_stock', 'abut_custom', 'abut_tibase', 'abut_multiunit', 'abut_temp']) v;
INSERT INTO r (ok, name) SELECT bool_and(NOT pg_temp.fails(format($f$INSERT INTO ledger_sessions (doctor_id, type, cost, currency, arch, implant_site, implant_mat) VALUES ('00000000-0000-0000-0000-0000000000a1', 'طعم', 0, 'USD', 'U', '16', %L)$f$, v))),
  'the graft and membrane types still pass on a site session' FROM unnest(ARRAY['autograft', 'allograft', 'xenograft', 'alloplast', 'resorbable', 'nonresorbable']) v;
INSERT INTO r (ok, name) VALUES (pg_temp.fails($$INSERT INTO ledger_sessions (doctor_id, type, cost, currency, arch, implant_site, implant_mat) VALUES ('00000000-0000-0000-0000-0000000000a1', 'x', 0, 'USD', 'L', '36', 'abut_gold')$$), 'an unknown abutment type is refused');
INSERT INTO r (ok, name) VALUES (pg_temp.fails($$INSERT INTO ledger_sessions (doctor_id, type, cost, currency, tooth_num, surface, treatment_key, implant_mat) VALUES ('00000000-0000-0000-0000-0000000000a1', 'x', 0, 'USD', '46', 'WHOLE', 'socket-graft', 'abut_stock')$$), 'a socket-graft tooth session takes no abutment type');
INSERT INTO r (ok, name) VALUES (NOT pg_temp.fails($$INSERT INTO ledger_sessions (doctor_id, type, cost, currency, tooth_num, surface, treatment_key, implant_mat) VALUES ('00000000-0000-0000-0000-0000000000a1', 'طعم', 0, 'USD', '46', 'WHOLE', 'socket-graft', 'xenograft')$$), 'a socket-graft tooth session keeps its graft type (M282)');
INSERT INTO r (ok, name) VALUES (pg_temp.fails($$INSERT INTO ledger_sessions (doctor_id, type, cost, currency, tooth_num, surface, treatment_key, implant_mat) VALUES ('00000000-0000-0000-0000-0000000000a1', 'x', 0, 'USD', '46', 'WHOLE', 'socket-graft', 'resorbable')$$), 'a socket-graft tooth session still takes no membrane type (M282)');
INSERT INTO r (ok, name) VALUES (pg_temp.fails($$INSERT INTO ledger_sessions (doctor_id, type, cost, currency, arch, implant_mat) VALUES ('00000000-0000-0000-0000-0000000000a1', 'x', 0, 'USD', 'L', 'abut_stock')$$), 'a jaw session with no site takes no type');
-- the implant record: removal date, reason, note
INSERT INTO r (ok, name) VALUES (NOT pg_temp.fails($$INSERT INTO implant_log (owner_id, patient_id, tooth_num, brand) VALUES ('00000000-0000-0000-0000-0000000000a1', '00000000-0000-0000-0000-0000000000b1', '36', 'X')$$), 'a record with no removal passes as before');
INSERT INTO r (ok, name) SELECT bool_and(NOT pg_temp.fails(format($f$INSERT INTO implant_log (owner_id, patient_id, tooth_num, removed_at, removal_reason) VALUES ('00000000-0000-0000-0000-0000000000a1', '00000000-0000-0000-0000-0000000000b1', '36', '2026-12-20', %L)$f$, v))),
  'a removal takes each of the seven reasons' FROM unnest(ARRAY['no_osseo', 'periimplantitis', 'fracture', 'position', 'pain', 'patient', 'other']) v;
INSERT INTO r (ok, name) VALUES (NOT pg_temp.fails($$INSERT INTO implant_log (owner_id, patient_id, tooth_num, removed_at) VALUES ('00000000-0000-0000-0000-0000000000a1', '00000000-0000-0000-0000-0000000000b1', '36', '2026-12-20')$$), 'a removal date with no reason passes');
INSERT INTO r (ok, name) VALUES (NOT pg_temp.fails($$INSERT INTO implant_log (owner_id, patient_id, tooth_num, removed_at, removal_reason, removal_note) VALUES ('00000000-0000-0000-0000-0000000000a1', '00000000-0000-0000-0000-0000000000b1', '36', '2026-12-20', 'other', 'حادث')$$), 'a note with its date passes');
INSERT INTO r (ok, name) VALUES (pg_temp.fails($$INSERT INTO implant_log (owner_id, patient_id, tooth_num, removal_reason) VALUES ('00000000-0000-0000-0000-0000000000a1', '00000000-0000-0000-0000-0000000000b1', '36', 'fracture')$$), 'a reason with no removal date is refused');
INSERT INTO r (ok, name) VALUES (pg_temp.fails($$INSERT INTO implant_log (owner_id, patient_id, tooth_num, removal_note) VALUES ('00000000-0000-0000-0000-0000000000a1', '00000000-0000-0000-0000-0000000000b1', '36', 'x')$$), 'a note with no removal date is refused');
INSERT INTO r (ok, name) VALUES (pg_temp.fails($$INSERT INTO implant_log (owner_id, patient_id, tooth_num, removed_at, removal_reason) VALUES ('00000000-0000-0000-0000-0000000000a1', '00000000-0000-0000-0000-0000000000b1', '36', '2026-12-20', 'failed')$$), 'an unknown reason is refused');
INSERT INTO r (ok, name) VALUES (pg_temp.fails($$INSERT INTO implant_log (owner_id, patient_id, tooth_num, removed_at, removal_note) VALUES ('00000000-0000-0000-0000-0000000000a1', '00000000-0000-0000-0000-0000000000b1', '36', '2026-12-20', repeat('x', 201))$$), 'a note over 200 characters is refused');
INSERT INTO r (ok, name) VALUES (NOT pg_temp.fails($$UPDATE implant_log SET removed_at = '2026-12-20', removal_reason = 'no_osseo' WHERE brand = 'X'$$), 'an existing record takes its removal');
RESET ROLE;
INSERT INTO r (ok, name) SELECT count(*) = 3, 'three new columns on implant_log, all nullable' FROM information_schema.columns WHERE table_schema = 'public' AND table_name = 'implant_log' AND column_name IN ('removed_at', 'removal_reason', 'removal_note') AND is_nullable = 'YES';
SELECT 'FAIL ' || name FROM r WHERE NOT ok ORDER BY n;
SELECT count(*) FILTER (WHERE ok) || '/' || count(*) FROM r;
