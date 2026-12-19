-- M282 on a real Postgres: the graft type on a «socket-graft» tooth session, and the portal function's shape.
\set ON_ERROR_STOP 1
CREATE TEMP TABLE r (n serial, ok boolean, name text);
GRANT ALL ON r TO authenticated; GRANT ALL ON SEQUENCE r_n_seq TO authenticated;
CREATE FUNCTION pg_temp.fails(q text) RETURNS boolean LANGUAGE plpgsql AS $$
BEGIN EXECUTE q; RETURN false; EXCEPTION WHEN check_violation THEN RETURN true; END $$;
INSERT INTO r (ok, name) SELECT count(*) = 1 AND bool_and(p.prosecdef AND p.provolatile = 's' AND p.proconfig = ARRAY['search_path=public']
         AND has_function_privilege('anon', p.oid, 'EXECUTE') AND has_function_privilege('authenticated', p.oid, 'EXECUTE')
         AND NOT EXISTS (SELECT 1 FROM aclexplode(p.proacl) a WHERE a.grantee = 0)),
  'portal_info: one function, SECURITY DEFINER, STABLE, search_path pinned, anon + authenticated only'
  FROM pg_proc p JOIN pg_namespace n ON n.oid = p.pronamespace WHERE n.nspname = 'public' AND p.proname = 'portal_info';
INSERT INTO r (ok, name) SELECT count(*) = 3, 'portal_info carries the site key in three places' FROM regexp_matches((SELECT prosrc FROM pg_proc WHERE proname = 'portal_info'), '''site'', (?:h|s|lo)\.implant_site', 'g');
SET ROLE authenticated;
INSERT INTO r (ok, name) VALUES (NOT pg_temp.fails($$INSERT INTO ledger_sessions (doctor_id, type, cost, currency, tooth_num, surface, treatment_key, implant_mat) VALUES ('00000000-0000-0000-0000-0000000000a1', 'طعم', 0, 'USD', '46', 'SOCKET', 'socket-graft', 'allograft')$$), 'a socket-graft tooth session accepts a graft type');
INSERT INTO r (ok, name) VALUES (NOT pg_temp.fails($$INSERT INTO ledger_sessions (doctor_id, type, cost, currency, tooth_num, surface, treatment_key) VALUES ('00000000-0000-0000-0000-0000000000a1', 'طعم', 0, 'USD', '46', 'SOCKET', 'socket-graft')$$), 'and saves without one');
INSERT INTO r (ok, name) VALUES (pg_temp.fails($$INSERT INTO ledger_sessions (doctor_id, type, cost, currency, tooth_num, surface, treatment_key, implant_mat) VALUES ('00000000-0000-0000-0000-0000000000a1', 'x', 0, 'USD', '46', 'SOCKET', 'socket-graft', 'nonresorbable')$$), 'a membrane type on it is refused');
INSERT INTO r (ok, name) VALUES (pg_temp.fails($$INSERT INTO ledger_sessions (doctor_id, type, cost, currency, tooth_num, surface, treatment_key, implant_mat) VALUES ('00000000-0000-0000-0000-0000000000a1', 'x', 0, 'USD', '46', 'SOCKET', 'socket-graft', 'gold')$$), 'an unknown type on it is refused');
INSERT INTO r (ok, name) VALUES (pg_temp.fails($$INSERT INTO ledger_sessions (doctor_id, type, cost, currency, tooth_num, surface, treatment_key, implant_mat) VALUES ('00000000-0000-0000-0000-0000000000a1', 'x', 0, 'USD', '46', 'WHOLE', 'filling', 'allograft')$$), 'the type on another tooth treatment is refused');
INSERT INTO r (ok, name) VALUES (pg_temp.fails($$INSERT INTO ledger_sessions (doctor_id, type, cost, currency, tooth_num, surface, implant_mat) VALUES ('00000000-0000-0000-0000-0000000000a1', 'x', 0, 'USD', '46', 'WHOLE', 'allograft')$$), 'the type on a tooth session with no treatment key is refused');
INSERT INTO r (ok, name) VALUES (pg_temp.fails($$INSERT INTO ledger_sessions (doctor_id, type, cost, currency, arch, treatment_key, implant_mat) VALUES ('00000000-0000-0000-0000-0000000000a1', 'x', 0, 'USD', 'L', 'socket-graft', 'allograft')$$), 'the type on a jaw session with no site is refused, whatever its key');
INSERT INTO r (ok, name) VALUES (NOT pg_temp.fails($$INSERT INTO ledger_sessions (doctor_id, type, cost, currency, arch, implant_site, implant_mat) VALUES ('00000000-0000-0000-0000-0000000000a1', 'غشاء', 0, 'USD', 'L', '36', 'nonresorbable')$$), 'a site session keeps its six types (M281)');
INSERT INTO r (ok, name) VALUES (pg_temp.fails($$INSERT INTO ledger_sessions (doctor_id, type, cost, currency, arch, implant_site, implant_mat) VALUES ('00000000-0000-0000-0000-0000000000a1', 'x', 0, 'USD', 'L', '36', 'gold')$$), 'an unknown type on a site session is still refused');
RESET ROLE;
SELECT 'FAIL ' || name FROM r WHERE NOT ok ORDER BY n;
SELECT count(*) FILTER (WHERE ok) || '/' || count(*) FROM r;
