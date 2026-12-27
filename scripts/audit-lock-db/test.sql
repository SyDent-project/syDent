\set QUIET 1
CREATE TEMP TABLE r(n int GENERATED ALWAYS AS IDENTITY, ok boolean, m text);
GRANT ALL ON r TO PUBLIC;
-- runs one statement as a role: 'ok N' (rows touched) or the SQLSTATE
CREATE FUNCTION pg_temp.go(p_role text, p_uid text, q text) RETURNS text LANGUAGE plpgsql AS $$
DECLARE c int; res text;
BEGIN
  PERFORM set_config('t.uid', p_uid, true);
  EXECUTE format('SET LOCAL ROLE %I', p_role);
  BEGIN EXECUTE q; GET DIAGNOSTICS c = ROW_COUNT; res := 'ok ' || c; EXCEPTION WHEN OTHERS THEN res := SQLSTATE; END;
  RESET ROLE; RETURN res;
END $$;
\set A '\'00000000-0000-0000-0000-00000000000a\''
\set B '\'00000000-0000-0000-0000-00000000000b\''
INSERT INTO r(ok, m) SELECT pg_temp.go('authenticated', :A, $q$INSERT INTO audit_log(id,owner_id,employee_id,patient_id,action_type,description) VALUES ('00000000-0000-0000-0000-000000000001','00000000-0000-0000-0000-00000000000a','00000000-0000-0000-0000-0000000000e1','00000000-0000-0000-0000-0000000000f1','payment.delete','حذف دفعة')$q$) = 'ok 1', 'the clinic adds a line';
INSERT INTO r(ok, m) SELECT pg_temp.go('authenticated', :A, $q$SELECT * FROM audit_log$q$) = 'ok 1', 'the clinic reads its lines';
INSERT INTO r(ok, m) SELECT pg_temp.go('authenticated', :A, $q$UPDATE audit_log SET is_archived = true, archived_at = now() WHERE NOT is_archived RETURNING id$q$) = 'ok 1', 'archiving works (as the page does it)';
INSERT INTO r(ok, m) SELECT pg_temp.go('authenticated', :A, $q$UPDATE audit_log SET is_archived = false, archived_at = null WHERE is_archived RETURNING id$q$) = 'ok 1', 'restoring from the archive works';
INSERT INTO r(ok, m) SELECT pg_temp.go('authenticated', :A, format('UPDATE audit_log SET %I = %I', c, c)) = '42501', 'no change to ' || c
  FROM unnest(ARRAY['id','owner_id','employee_id','employee_name_snapshot','employee_role_snapshot','action_type','entity_type','entity_id','patient_id','patient_name_snapshot','description','old_value','new_value','is_alert','alert_reason','created_at']) c;
INSERT INTO r(ok, m) SELECT pg_temp.go('authenticated', :A, $q$UPDATE audit_log SET is_archived = true, description = 'x'$q$) = '42501', 'a change hidden inside an archive is refused';
INSERT INTO r(ok, m) SELECT pg_temp.go('authenticated', :A, 'DELETE FROM audit_log') = '42501', 'no deletion';
INSERT INTO r(ok, m) SELECT pg_temp.go('authenticated', :A, 'TRUNCATE audit_log') = '42501', 'no truncation';
INSERT INTO r(ok, m) SELECT pg_temp.go('authenticated', :A, $q$INSERT INTO audit_log(id,owner_id,action_type,description) VALUES ('00000000-0000-0000-0000-000000000001','00000000-0000-0000-0000-00000000000a','x.y','overwrite') ON CONFLICT (id) DO UPDATE SET description = excluded.description$q$) = '42501', 'no overwrite through an upsert';
INSERT INTO r(ok, m) SELECT pg_temp.go('authenticated', :B, $q$UPDATE audit_log SET is_archived = true$q$) = 'ok 0' AND pg_temp.go('authenticated', :B, 'SELECT * FROM audit_log') = 'ok 0', 'another clinic neither sees nor archives them';
INSERT INTO r(ok, m) SELECT pg_temp.go('anon', '', q) = '42501', 'anon: ' || left(q, 6) FROM unnest(ARRAY['SELECT * FROM audit_log', 'DELETE FROM audit_log', 'UPDATE audit_log SET is_archived = true', $q$INSERT INTO audit_log(owner_id,action_type) VALUES ('00000000-0000-0000-0000-00000000000a','x.y')$q$]) q;
INSERT INTO r(ok, m) SELECT pg_temp.go('anon', '', $q$SELECT portal_like('00000000-0000-0000-0000-00000000000a')$q$) = 'ok 1', 'the patient portal still writes its line';
-- the clock
INSERT INTO r(ok, m) SELECT pg_temp.go('authenticated', :A, $q$INSERT INTO audit_log(id,owner_id,action_type,created_at) VALUES ('00000000-0000-0000-0000-000000000002','00000000-0000-0000-0000-00000000000a','a.b', now() + interval '3 days'), ('00000000-0000-0000-0000-000000000003','00000000-0000-0000-0000-00000000000a','a.b', now() - interval '5 hours')$q$) = 'ok 2', 'lines written offline arrive';
INSERT INTO r(ok, m) SELECT created_at <= now(), 'a clock running ahead is brought back to now' FROM audit_log WHERE id = '00000000-0000-0000-0000-000000000002';
INSERT INTO r(ok, m) SELECT created_at < now() - interval '4 hours', 'the real time of an offline action is kept' FROM audit_log WHERE id = '00000000-0000-0000-0000-000000000003';
INSERT INTO r(ok, m) SELECT string_agg(tgname, ',' ORDER BY tgname) = 'trg_audit_log_time,trg_detect_audit_alerts', 'the clock is corrected before the alert rules' FROM pg_trigger WHERE tgrelid = 'audit_log'::regclass AND NOT tgisinternal;
-- what the program itself does
INSERT INTO r(ok, m) SELECT pg_temp.go('authenticated', :A, 'DELETE FROM patients') = 'ok 1' AND pg_temp.go('authenticated', :A, 'DELETE FROM clinic_employees') = 'ok 1', 'deleting a patient or an employee still works';
INSERT INTO r(ok, m) SELECT patient_id IS NULL AND employee_id IS NULL AND description = 'حذف دفعة', 'their lines stay, only the link is cleared' FROM audit_log WHERE id = '00000000-0000-0000-0000-000000000001';
INSERT INTO r(ok, m) SELECT pg_temp.go('service_role', '', $q$DELETE FROM audit_log WHERE id = '00000000-0000-0000-0000-000000000003'$q$) = 'ok 1', 'the server key is unchanged';
INSERT INTO r(ok, m) SELECT pg_temp.go('authenticated', :A, 'SELECT delete_my_account()') = 'ok 1', 'deleting the whole account still works';
INSERT INTO r(ok, m) SELECT NOT EXISTS (SELECT 1 FROM audit_log WHERE owner_id = :A) AND NOT EXISTS (SELECT 1 FROM auth.users WHERE id = :A), 'and removes its log with it';
SELECT 'FAIL ' || m FROM r WHERE ok IS NOT TRUE ORDER BY n;
SELECT count(*) FILTER (WHERE ok) || '/' || count(*) FROM r;
