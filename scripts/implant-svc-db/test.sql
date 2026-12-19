-- M281 on a real Postgres: the two tags and their constraints, and the catalogue a new account receives.
\set ON_ERROR_STOP 1
CREATE TEMP TABLE r (n serial, ok boolean, name text);
GRANT ALL ON r TO authenticated; GRANT ALL ON SEQUENCE r_n_seq TO authenticated;
CREATE FUNCTION pg_temp.fails(q text) RETURNS boolean LANGUAGE plpgsql AS $$
BEGIN EXECUTE q; RETURN false; EXCEPTION WHEN check_violation THEN RETURN true; END $$;
INSERT INTO auth.users (id, email, raw_user_meta_data) VALUES ('00000000-0000-0000-0000-0000000000a1', 'a@t.t', '{"name":"د. تجربة"}');
SELECT public.handle_new_doctor_run('00000000-0000-0000-0000-0000000000a1');
INSERT INTO r (ok, name) SELECT count(*) = 47, 'a new account receives 47 catalogue treatments' FROM treatments WHERE doctor_id = '00000000-0000-0000-0000-0000000000a1';
INSERT INTO r (ok, name) SELECT count(*) = 6 AND bool_and(target_part = 'arch' AND category = 'implantology' AND price = 0 AND denture_svc IS NULL AND bridge_svc IS NULL AND dentition_scope = 'permanent'),
  'six implant-site services: jaw treatments, implantology, price 0' FROM treatments WHERE implant_svc IS NOT NULL;
INSERT INTO r (ok, name) SELECT string_agg(treatment_key || '=' || implant_svc, ',' ORDER BY sort_order) = 'implant-crown=crown,implant-bone-graft=graft,implant-membrane=membrane,sinus-lift-open=sinus,sinus-lift-closed=sinus,implant-soft-graft=soft',
  'their keys and kinds, in order' FROM treatments WHERE implant_svc IS NOT NULL;
INSERT INTO r (ok, name) SELECT bool_and(needs_lab = (treatment_key = 'implant-crown')), 'only the crown on an implant needs the lab' FROM treatments WHERE implant_svc IS NOT NULL;
INSERT INTO r (ok, name) SELECT count(*) = 41 AND count(*) FILTER (WHERE bridge_svc) = 1, 'the 41 earlier rows are untouched (one bridge service)' FROM treatments WHERE implant_svc IS NULL;
-- the tag: closed list, jaw treatments only, never with a denture or bridge tag
INSERT INTO r (ok, name) VALUES (pg_temp.fails($$UPDATE treatments SET implant_svc = 'veneer' WHERE treatment_key = 'whitening'$$), 'an unknown kind is refused');
INSERT INTO r (ok, name) VALUES (pg_temp.fails($$UPDATE treatments SET implant_svc = 'graft' WHERE treatment_key = 'implant'$$), 'the tag on a non-jaw treatment is refused');
INSERT INTO r (ok, name) VALUES (pg_temp.fails($$UPDATE treatments SET implant_svc = 'other' WHERE bridge_svc$$), 'the tag beside the bridge-service tag is refused');
INSERT INTO r (ok, name) VALUES (pg_temp.fails($$UPDATE treatments SET implant_svc = 'other' WHERE denture_svc = 'service' AND treatment_key = 'denture-adjust'$$), 'the tag beside a denture-service tag is refused');
INSERT INTO r (ok, name) VALUES (NOT pg_temp.fails($$UPDATE treatments SET implant_svc = 'other' WHERE treatment_key = 'whitening'$$), 'a jaw treatment may carry it');
-- the session: one permanent tooth, a jaw session of that tooth's jaw, no other unit
SET ROLE authenticated;
INSERT INTO r (ok, name) VALUES (NOT pg_temp.fails($$INSERT INTO ledger_sessions (doctor_id, type, cost, currency, arch, implant_site, implant_mat, status) VALUES ('00000000-0000-0000-0000-0000000000a1', 'طعم', 0, 'USD', 'L', '36', 'xenograft', 'completed')$$), 'a site session with its graft type is accepted (as authenticated)');
INSERT INTO r (ok, name) VALUES (NOT pg_temp.fails($$INSERT INTO ledger_sessions (doctor_id, type, cost, currency, arch, implant_site, status) VALUES ('00000000-0000-0000-0000-0000000000a1', 'تاج', 0, 'USD', 'U', '11', 'planned')$$), 'a site session without a type is accepted');
INSERT INTO r (ok, name) VALUES (pg_temp.fails($$INSERT INTO ledger_sessions (doctor_id, type, cost, currency, arch, implant_site) VALUES ('00000000-0000-0000-0000-0000000000a1', 'x', 0, 'USD', 'U', '36')$$), 'the wrong jaw for the tooth is refused');
INSERT INTO r (ok, name) VALUES (pg_temp.fails($$INSERT INTO ledger_sessions (doctor_id, type, cost, currency, arch, implant_site) VALUES ('00000000-0000-0000-0000-0000000000a1', 'x', 0, 'USD', 'L', '55')$$), 'a primary tooth is refused');
INSERT INTO r (ok, name) VALUES (pg_temp.fails($$INSERT INTO ledger_sessions (doctor_id, type, cost, currency, arch, implant_site) VALUES ('00000000-0000-0000-0000-0000000000a1', 'x', 0, 'USD', 'L', '36,37')$$), 'two teeth are refused');
INSERT INTO r (ok, name) VALUES (pg_temp.fails($$INSERT INTO ledger_sessions (doctor_id, type, cost, currency, arch, implant_site, tooth_num) VALUES ('00000000-0000-0000-0000-0000000000a1', 'x', 0, 'USD', 'L', '36', '36')$$), 'a tooth session cannot carry a site');
INSERT INTO r (ok, name) VALUES (pg_temp.fails($$INSERT INTO ledger_sessions (doctor_id, type, cost, currency, implant_site) VALUES ('00000000-0000-0000-0000-0000000000a1', 'x', 0, 'USD', '36')$$), 'a site without its jaw is refused');
INSERT INTO r (ok, name) VALUES (pg_temp.fails($$INSERT INTO ledger_sessions (doctor_id, type, cost, currency, arch, implant_site, bridge_teeth) VALUES ('00000000-0000-0000-0000-0000000000a1', 'x', 0, 'USD', 'L', '36', '35,36,37')$$), 'a site beside bridge teeth is refused');
INSERT INTO r (ok, name) VALUES (pg_temp.fails($$INSERT INTO ledger_sessions (doctor_id, type, cost, currency, arch, implant_site, implant_mat) VALUES ('00000000-0000-0000-0000-0000000000a1', 'x', 0, 'USD', 'L', '36', 'gold')$$), 'an unknown material is refused');
INSERT INTO r (ok, name) VALUES (pg_temp.fails($$INSERT INTO ledger_sessions (doctor_id, type, cost, currency, arch, implant_mat) VALUES ('00000000-0000-0000-0000-0000000000a1', 'x', 0, 'USD', 'L', 'xenograft')$$), 'a material without a site is refused');
INSERT INTO r (ok, name) VALUES (NOT pg_temp.fails($$INSERT INTO ledger_sessions (doctor_id, type, cost, currency, arch, bridge_teeth) VALUES ('00000000-0000-0000-0000-0000000000a1', 'x', 0, 'USD', 'U', '14,15,16')$$), 'a bridge-service session still passes');
INSERT INTO r (ok, name) VALUES (NOT pg_temp.fails($$INSERT INTO ledger_sessions (doctor_id, type, cost, currency, tooth_num, surface) VALUES ('00000000-0000-0000-0000-0000000000a1', 'x', 0, 'USD', '36', 'WHOLE')$$), 'an ordinary tooth session still passes');
RESET ROLE;
SELECT 'FAIL ' || name FROM r WHERE NOT ok ORDER BY n;
SELECT count(*) FILTER (WHERE ok) || '/' || count(*) FROM r;
