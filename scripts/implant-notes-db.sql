-- ═══════════════════════════════════════════════════════════════════════════
-- SyDent — scripts/implant-notes-db.sql · behaviour test of M282 (implant notes)
-- LOCAL THROWAWAY DATABASE ONLY (see scripts/lab-stages-db.sql for how to build it); everything is rolled back,
-- including the test-only stub of _intake_clinic_open.
--     psql -v ON_ERROR_STOP=1 -d <db> -f scripts/implant-notes-db.sql
-- ١) portal_info carries 'site' (ledger_sessions.implant_site) for an implant-site service in the three places a place is
--    read: past treatments (stripped when NULL, so ordinary rows keep their exact key set) · plan items · alternatives items.
-- ٢) ledger_sessions_implant_mat_valid: the graft type is accepted on a «socket-graft» tooth session too (the four graft
--    types only), and stays refused on any other tooth session, on a jaw session with no site, and for membrane types.
-- On M281 (before M282) both parts fail: no 'site' key, and the tooth-session type is refused.
-- ═══════════════════════════════════════════════════════════════════════════
BEGIN;
CREATE OR REPLACE FUNCTION public._intake_clinic_open(p_clinic uuid) RETURNS boolean LANGUAGE sql AS $f$ SELECT true $f$;   -- test only, rolled back
CREATE FUNCTION pg_temp.refused(q text) RETURNS boolean LANGUAGE plpgsql AS $f$
BEGIN EXECUTE q; RETURN false; EXCEPTION WHEN check_violation THEN RETURN true; END $f$;
DO $t$
DECLARE d uuid := '00000000-0000-0000-0000-0000000000f1'; p uuid := '00000000-0000-0000-0000-0000000000f2';
  tok text := md5('e') || md5('f'); j jsonb; r text := ''; ins text;
BEGIN
  INSERT INTO auth.users(id,email) VALUES (d,'f1@x') ON CONFLICT DO NOTHING;
  INSERT INTO public.patients(id, doctor_id, name) VALUES (p, d, 'P');
  -- past: a graft on implant site 36 · an ordinary lower-jaw session · a tooth session
  INSERT INTO public.ledger_sessions(doctor_id, patient_id, type, cost, currency, status, date, arch, implant_site, implant_mat)
    VALUES (d, p, 'G', 100, 'USD', 'completed', current_date - 3, 'L', '36', 'xenograft');
  INSERT INTO public.ledger_sessions(doctor_id, patient_id, type, cost, currency, status, date, arch) VALUES (d, p, 'J', 10, 'USD', 'completed', current_date - 2, 'L');
  INSERT INTO public.ledger_sessions(doctor_id, patient_id, type, cost, currency, status, date, tooth_num, surface) VALUES (d, p, 'T', 10, 'USD', 'completed', current_date - 1, '11', 'WHOLE');
  -- plan: a crown on implant site 26 · a tooth item; alternatives (one open group): a crown on site 46 (أ) vs a tooth item (ب)
  INSERT INTO public.ledger_sessions(doctor_id, patient_id, type, cost, currency, status, date, arch, implant_site) VALUES (d, p, 'C', 300, 'USD', 'planned', current_date, 'U', '26');
  INSERT INTO public.ledger_sessions(doctor_id, patient_id, type, cost, currency, status, date, tooth_num, surface) VALUES (d, p, 'PT', 20, 'USD', 'planned', current_date, '12', 'WHOLE');
  INSERT INTO public.ledger_sessions(doctor_id, patient_id, type, cost, currency, status, date, arch, implant_site, plan_option) VALUES (d, p, 'CA', 300, 'USD', 'planned', current_date, 'L', '46', 1);
  INSERT INTO public.ledger_sessions(doctor_id, patient_id, type, cost, currency, status, date, tooth_num, surface, plan_option) VALUES (d, p, 'TB', 50, 'USD', 'planned', current_date, '47', 'WHOLE', 2);
  INSERT INTO public.patient_portals(owner_id, patient_id, token) VALUES (d, p, tok);
  INSERT INTO public.clinic_settings(owner_id, portal_show_history, portal_show_plan) VALUES (d, true, true)
    ON CONFLICT (owner_id) DO UPDATE SET portal_show_history = true, portal_show_plan = true;
  j := public.portal_info(tok);
  r := r || ' status=' || COALESCE(j->>'status', 'null');
  r := r || ' hist=' || COALESCE((SELECT string_agg((x->>'type') || ':' || COALESCE(x->>'site', '-') || ':' || COALESCE(x->>'arch', '-') || ':' || COALESCE(x->>'tooth', '-'), ',' ORDER BY o)
                                    FROM jsonb_array_elements(j->'history'->'items') WITH ORDINALITY e(x, o)), 'none');
  r := r || ' jawkeys=' || COALESCE((SELECT string_agg(k, ',' ORDER BY k) FROM jsonb_object_keys(j->'history'->'items'->1) k), 'none');
  r := r || ' plan=' || COALESCE((SELECT string_agg((x->>'type') || ':' || COALESCE(x->>'site', '-'), ',' ORDER BY x->>'type')
                                    FROM jsonb_array_elements(j->'plan'->'items') x), 'none');
  r := r || ' alts=' || COALESCE((SELECT string_agg((x->>'type') || ':' || COALESCE(x->>'site', '-'), ',' ORDER BY x->>'type')
                                    FROM jsonb_array_elements(j->'plan'->'groups') g, jsonb_array_elements(g->'options') o, jsonb_array_elements(o->'items') x), 'none');
  -- the type on a tooth session: socket-graft + a graft type only
  ins := 'INSERT INTO public.ledger_sessions(doctor_id, patient_id, type, cost, currency, status, date, ';
  r := r || ' socket=' || (NOT pg_temp.refused(ins || $q$tooth_num, surface, treatment_key, implant_mat) VALUES ('00000000-0000-0000-0000-0000000000f1', '00000000-0000-0000-0000-0000000000f2', 'S', 0, 'USD', 'completed', current_date, '46', 'SOCKET', 'socket-graft', 'allograft')$q$))::text;
  r := r || ' membrane=' || pg_temp.refused(ins || $q$tooth_num, surface, treatment_key, implant_mat) VALUES ('00000000-0000-0000-0000-0000000000f1', '00000000-0000-0000-0000-0000000000f2', 'S', 0, 'USD', 'completed', current_date, '46', 'SOCKET', 'socket-graft', 'resorbable')$q$)::text;
  r := r || ' otherkey=' || pg_temp.refused(ins || $q$tooth_num, surface, treatment_key, implant_mat) VALUES ('00000000-0000-0000-0000-0000000000f1', '00000000-0000-0000-0000-0000000000f2', 'S', 0, 'USD', 'completed', current_date, '46', 'WHOLE', 'filling', 'allograft')$q$)::text;
  r := r || ' nokey=' || pg_temp.refused(ins || $q$tooth_num, surface, implant_mat) VALUES ('00000000-0000-0000-0000-0000000000f1', '00000000-0000-0000-0000-0000000000f2', 'S', 0, 'USD', 'completed', current_date, '46', 'WHOLE', 'allograft')$q$)::text;
  r := r || ' jaw=' || pg_temp.refused(ins || $q$arch, treatment_key, implant_mat) VALUES ('00000000-0000-0000-0000-0000000000f1', '00000000-0000-0000-0000-0000000000f2', 'S', 0, 'USD', 'completed', current_date, 'L', 'socket-graft', 'allograft')$q$)::text;
  r := r || ' site=' || (NOT pg_temp.refused(ins || $q$arch, implant_site, implant_mat) VALUES ('00000000-0000-0000-0000-0000000000f1', '00000000-0000-0000-0000-0000000000f2', 'M', 0, 'USD', 'completed', current_date, 'L', '36', 'nonresorbable')$q$))::text;
  r := r || ' sitebad=' || pg_temp.refused(ins || $q$arch, implant_site, implant_mat) VALUES ('00000000-0000-0000-0000-0000000000f1', '00000000-0000-0000-0000-0000000000f2', 'M', 0, 'USD', 'completed', current_date, 'L', '36', 'gold')$q$)::text;
  IF r IS NULL OR r <> ' status=ok hist=T:-:-:11,J:-:L:-,G:36:L:- jawkeys=arch,date,type plan=C:26,PT:- alts=CA:46,TB:- socket=true membrane=true otherkey=true nokey=true jaw=true site=true sitebad=true' THEN
    RAISE EXCEPTION 'implant-notes-db FAILED:%', r;
  END IF;
  RAISE NOTICE 'implant-notes-db: ok —%', r;
END $t$;
ROLLBACK;
