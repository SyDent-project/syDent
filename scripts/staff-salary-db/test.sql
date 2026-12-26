-- M295 on a real Postgres: the salary account (start · history) and the deductions table, as the clinic's own session (authenticated).
\set ON_ERROR_STOP 1
CREATE TEMP TABLE r (n serial, ok boolean, name text);
GRANT ALL ON r TO authenticated, anon; GRANT ALL ON SEQUENCE r_n_seq TO authenticated, anon;
CREATE FUNCTION pg_temp.err(q text) RETURNS text LANGUAGE plpgsql AS $$
BEGIN EXECUTE q; RETURN ''; EXCEPTION WHEN OTHERS THEN RETURN SQLERRM; END $$;
CREATE FUNCTION pg_temp.d(n int) RETURNS text LANGUAGE sql AS $$ SELECT to_char((now() AT TIME ZONE 'Asia/Damascus')::date + n, 'YYYY-MM-DD') $$;
CREATE FUNCTION pg_temp.h(e text) RETURNS text LANGUAGE sql AS $$
  SELECT COALESCE(string_agg((x ->> 'from') || '=' || (x ->> 'amount')::numeric::float8 || (x ->> 'cur'), ' ' ORDER BY o), '') FROM clinic_employees c, jsonb_array_elements(c.salary_history) WITH ORDINALITY j(x, o) WHERE c.name = e $$;
\set A '''00000000-0000-0000-0000-0000000000a1'''
\set E1 '''00000000-0000-0000-0000-0000000000e1'''
\set E9 '''00000000-0000-0000-0000-0000000000e9'''
SELECT set_config('t.uid', :A, false);
SET ROLE authenticated;
-- (A) the clinic that is already running: nothing is invented
INSERT INTO r (ok, name) SELECT salary_start IS NULL AND salary_history = '[]', 'an existing employee: the account is not opened by the migration' FROM clinic_employees WHERE name = 'علا';
UPDATE clinic_employees SET monthly_salary = 16000 WHERE name = 'علا';
INSERT INTO r (ok, name) SELECT salary_start IS NULL AND salary_history = '[]', '… and a raise before it is opened records nothing' FROM clinic_employees WHERE name = 'علا';
UPDATE clinic_employees SET monthly_salary = 15000, salary_start = (pg_temp.d(-60))::date WHERE name = 'علا';
INSERT INTO r (ok, name) SELECT salary_start = pg_temp.d(-60)::date AND salary_history = '[]', 'the owner opens it from his date: today''s salary for the whole time' FROM clinic_employees WHERE name = 'علا';
-- (B) changes write themselves
UPDATE clinic_employees SET phone = '1', monthly_salary = 15000 WHERE name = 'علا';
INSERT INTO r (ok, name) VALUES (pg_temp.h('علا') = '', 'saving the same salary writes no history');
UPDATE clinic_employees SET monthly_salary = 18000 WHERE name = 'علا';
INSERT INTO r (ok, name) VALUES (pg_temp.h('علا') = pg_temp.d(-60) || '=15000SYP ' || pg_temp.d(0) || '=18000SYP', 'a raise: the old salary up to yesterday, the new one from today');
UPDATE clinic_employees SET monthly_salary = 18500 WHERE name = 'علا';
INSERT INTO r (ok, name) VALUES (pg_temp.h('علا') = pg_temp.d(-60) || '=15000SYP ' || pg_temp.d(0) || '=18500SYP', 'a second edit the same day replaces the first');
UPDATE clinic_employees SET salary_history = jsonb_set(salary_history, '{1,from}', to_jsonb(pg_temp.d(-20))) WHERE name = 'علا';
INSERT INTO r (ok, name) VALUES (pg_temp.h('علا') = pg_temp.d(-60) || '=15000SYP ' || pg_temp.d(-20) || '=18500SYP', 'the page may re-date the last change');
UPDATE clinic_employees SET is_active = false WHERE name = 'علا';
INSERT INTO r (ok, name) VALUES (pg_temp.h('علا') LIKE '%=18500SYP ' || pg_temp.d(1) || '=0SYP', 'deactivated: today is still earned, nothing from tomorrow');
UPDATE clinic_employees SET is_active = true WHERE name = 'علا';
INSERT INTO r (ok, name) VALUES (pg_temp.h('علا') = pg_temp.d(-60) || '=15000SYP ' || pg_temp.d(-20) || '=18500SYP ' || pg_temp.d(0) || '=18500SYP', 'reactivated the same day: the stop is gone');
UPDATE clinic_employees SET salary_currency = 'USD' WHERE name = 'علا';
INSERT INTO r (ok, name) VALUES (pg_temp.h('علا') LIKE '%' || pg_temp.d(0) || '=18500USD', 'a change of currency alone is recorded');
UPDATE clinic_employees SET monthly_salary = 175, salary_history = jsonb_build_array(jsonb_build_object('from', pg_temp.d(-60), 'amount', 175, 'cur', 'USD')) WHERE name = 'علا';
INSERT INTO r (ok, name) VALUES (pg_temp.h('علا') = pg_temp.d(-60) || '=175USD', 'a writer that sends its own history with the change keeps it');
UPDATE clinic_employees SET monthly_salary = 150 WHERE name = 'علا';
INSERT INTO r (ok, name) VALUES (pg_temp.h('علا') LIKE '%' || pg_temp.d(0) || '=150USD', 'a change of currency is recorded with its currency');
UPDATE clinic_employees SET compensation_model = 'percentage', monthly_salary = NULL WHERE name = 'علا';
INSERT INTO r (ok, name) VALUES (pg_temp.h('علا') LIKE '%' || pg_temp.d(0) || '=0USD', 'moved to a percentage: no salary from today');
UPDATE clinic_employees SET compensation_model = 'hybrid', monthly_salary = 200 WHERE name = 'علا';
INSERT INTO r (ok, name) VALUES (pg_temp.h('علا') LIKE '%' || pg_temp.d(0) || '=200USD', 'salary + percentage counts as a salary');
-- (C) new employees
INSERT INTO clinic_employees (id, owner_id, name, role, compensation_model, monthly_salary, salary_currency) VALUES ('00000000-0000-0000-0000-0000000000e2', :A, 'جديدة', 'secretary', 'salary', 100, 'USD'),
  ('00000000-0000-0000-0000-0000000000e3', :A, 'نسبة', 'doctor', 'percentage', NULL, 'SYP');
INSERT INTO r (ok, name) SELECT salary_start = pg_temp.d(0)::date AND salary_history = '[]', 'a new salaried employee starts today' FROM clinic_employees WHERE name = 'جديدة';
INSERT INTO r (ok, name) SELECT salary_start IS NULL, 'a percentage dentist has no salary account' FROM clinic_employees WHERE name = 'نسبة';
UPDATE clinic_employees SET compensation_model = 'salary', monthly_salary = 500 WHERE name = 'نسبة';
INSERT INTO r (ok, name) SELECT salary_start = pg_temp.d(0)::date AND salary_history = '[]', '… until he gets one: it starts that day' FROM clinic_employees WHERE name = 'نسبة';
-- (D) the shape of the history
INSERT INTO r (ok, name) SELECT bool_and(NOT _salary_history_ok(x::jsonb)), 'broken histories are refused: ' || string_agg(x, ' ') FILTER (WHERE _salary_history_ok(x::jsonb)) IS NOT DISTINCT FROM NULL || '' FROM unnest(ARRAY[
  '{}', '[1]', '[{"from":"2026-02-31","amount":1,"cur":"SYP"}]', '[{"from":"2026-01-01","amount":-1,"cur":"SYP"}]', '[{"from":"2026-01-01","amount":"5","cur":"SYP"}]', '[{"from":"2026-01-01","amount":5}]',
  '[{"from":"2026-01-01","amount":5,"cur":"EUR"}]', '[{"from":"2026-01-02","amount":5,"cur":"SYP"},{"from":"2026-01-01","amount":5,"cur":"SYP"}]', '[{"from":"2026-01-01","amount":5,"cur":"SYP"},{"from":"2026-01-01","amount":6,"cur":"SYP"}]', '[{"amount":5,"cur":"SYP"}]']) x;
INSERT INTO r (ok, name) VALUES (_salary_history_ok('[]') AND _salary_history_ok('[{"from":"2026-01-01","amount":0,"cur":"SYP"},{"from":"2026-02-01","amount":10.5,"cur":"USD"}]'), 'a good history passes');
INSERT INTO r (ok, name) VALUES (pg_temp.err($$UPDATE clinic_employees SET salary_history = '[{"from":"x","amount":1,"cur":"SYP"}]' WHERE name = 'علا'$$) LIKE '%clinic_employees_salary_history_ok%', 'and the table enforces it');
-- (E) deductions
\set I 'INSERT INTO staff_deductions (owner_id, employee_id, date, amount, currency, reason, note, days) VALUES ('
INSERT INTO r (ok, name) VALUES (pg_temp.err(:'I' || quote_literal(:A) || ',' || quote_literal(:E1) || $$, '2026-12-23', 556, 'SYP', 'late', NULL, 1)$$) = '', 'the owner deducts a day');
INSERT INTO r (ok, name) VALUES (pg_temp.err(:'I' || quote_literal(:A) || ',' || quote_literal(:E1) || $$, '2026-12-23', 0, 'SYP', 'late', NULL, NULL)$$) LIKE '%amount_positive%', 'zero is refused');
INSERT INTO r (ok, name) VALUES (pg_temp.err(:'I' || quote_literal(:A) || ',' || quote_literal(:E1) || $$, '2026-12-23', 5, 'EUR', 'late', NULL, NULL)$$) LIKE '%currency_valid%', 'another currency is refused');
INSERT INTO r (ok, name) VALUES (pg_temp.err(:'I' || quote_literal(:A) || ',' || quote_literal(:E1) || $$, '2026-12-23', 5, 'SYP', 'absence', NULL, NULL)$$) LIKE '%reason_valid%', 'absence is not a deduction reason (its place is the leaves)');
INSERT INTO r (ok, name) VALUES (pg_temp.err(:'I' || quote_literal(:A) || ',' || quote_literal(:E1) || $$, '2026-12-23', 5, 'SYP', 'other', ' ', NULL)$$) LIKE '%other_note%', '«other» needs its text');
INSERT INTO r (ok, name) VALUES (pg_temp.err(:'I' || quote_literal(:A) || ',' || quote_literal(:E1) || $$, '2026-12-23', 5, 'SYP', 'late', NULL, 32)$$) LIKE '%days_ok%', 'more than a month of days is refused');
INSERT INTO r (ok, name) VALUES (pg_temp.err(:'I' || quote_literal(:A) || ',' || quote_literal(:E9) || $$, '2026-12-23', 5, 'SYP', 'late', NULL, NULL)$$) LIKE '%row-level security%', 'another clinic''s employee is refused');
INSERT INTO r (ok, name) VALUES (pg_temp.err(:'I' || $$'00000000-0000-0000-0000-0000000000a2',$$ || quote_literal(:E9) || $$, '2026-12-23', 5, 'SYP', 'late', NULL, NULL)$$) LIKE '%row-level security%', 'writing for another clinic is refused');
SELECT set_config('t.lvl', 'read', false);
INSERT INTO r (ok, name) VALUES (pg_temp.err(:'I' || quote_literal(:A) || ',' || quote_literal(:E1) || $$, '2026-12-23', 5, 'SYP', 'late', NULL, NULL)$$) LIKE '%row-level security%', 'an expired subscription does not write');
INSERT INTO r (ok, name) SELECT count(*) = 1, '… but still reads' FROM staff_deductions;
SELECT set_config('t.lvl', 'full', false), set_config('t.uid', '00000000-0000-0000-0000-0000000000a2', false);
INSERT INTO r (ok, name) SELECT count(*) = 0, 'another clinic sees none of them' FROM staff_deductions;
UPDATE staff_deductions SET amount = 1; DELETE FROM staff_deductions;
UPDATE clinic_employees SET salary_start = '2020-01-01' WHERE id = :E1;
RESET ROLE; SET ROLE anon;
INSERT INTO r (ok, name) VALUES (pg_temp.err('SELECT 1 FROM staff_deductions') LIKE '%permission denied%', 'a visitor has no access');
RESET ROLE;
INSERT INTO r (ok, name) SELECT count(*) = 1, 'changes reach open pages live' FROM pg_publication_tables WHERE pubname = 'supabase_realtime' AND tablename = 'staff_deductions';
INSERT INTO r (ok, name) VALUES (_backup_tables() ->> 'staff_deductions' = 'owner_id' AND _backup_tables() ->> 'clinic_employees' = 'owner_id' AND _backup_tables() ->> 'treatment_materials' = 'owner_id', 'the backup list carries the deductions');
INSERT INTO r (ok, name) SELECT count(*) = 1 AND bool_and(amount = 556), '… and can neither change nor delete them' FROM staff_deductions;
INSERT INTO r (ok, name) SELECT salary_start IS DISTINCT FROM '2020-01-01', '… nor move the salary start of this clinic''s employee' FROM clinic_employees WHERE id = :E1;
-- (F) M297: the pay cycle is a label — it changes nothing the balance reads
INSERT INTO r (ok, name) SELECT bool_and(pay_cycle = 'month'), 'every existing employee stays monthly' FROM clinic_employees;
CREATE TEMP TABLE was AS SELECT salary_start, salary_history FROM clinic_employees WHERE id = :E1;
UPDATE clinic_employees SET pay_cycle = 'week' WHERE id = :E1;
INSERT INTO r (ok, name) SELECT e.pay_cycle = 'week' AND e.salary_start IS NOT DISTINCT FROM w.salary_start AND e.salary_history = w.salary_history, 'going weekly touches neither the start nor the salary history' FROM clinic_employees e, was w WHERE e.id = :E1;
INSERT INTO r (ok, name) VALUES (pg_temp.err($$UPDATE clinic_employees SET pay_cycle = 'day'$$) LIKE '%pay_cycle_check%' AND pg_temp.err($$UPDATE clinic_employees SET pay_cycle = NULL$$) LIKE '%null value%', 'only month or week');
SET ROLE authenticated; SELECT set_config('t.uid', '00000000-0000-0000-0000-0000000000a2', false);
UPDATE clinic_employees SET pay_cycle = 'month' WHERE id = :E1;
RESET ROLE;
INSERT INTO r (ok, name) SELECT pay_cycle = 'week', 'another clinic cannot change it' FROM clinic_employees WHERE id = :E1;
INSERT INTO r (ok, name) SELECT count(*) = 1, 'absences reach open pages live' FROM pg_publication_tables WHERE pubname = 'supabase_realtime' AND tablename = 'staff_leaves';
DELETE FROM clinic_employees WHERE id = :E1;
INSERT INTO r (ok, name) SELECT count(*) = 0, 'deleting an employee leaves no orphan deduction' FROM staff_deductions;
SELECT 'FAIL ' || name FROM r WHERE ok IS NOT TRUE;
SELECT count(*) FILTER (WHERE ok) || '/' || count(*) FROM r;
