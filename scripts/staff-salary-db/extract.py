#!/usr/bin/env python3
"""base schema for the M295 prover: the live shape of clinic_employees from db/schema.sql with the columns of M295 and M297 stripped,
its two CHECK helpers (_work_schedule_ok · _staff_permissions_ok), the subscription-gate helper, and small stubs for auth.uid()
and my_access_level(). The backup list function is created by the migration itself."""
import os, re, sys
ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..'))
s = open(os.path.join(ROOT, 'db', 'schema.sql'), encoding='utf-8').read()
def fn(name):
    m = re.search(r'CREATE OR REPLACE FUNCTION "public"\."%s"\(.*?AS (\$\w*\$).*?\1;' % name, s, re.S)
    if not m: sys.exit('function not in snapshot: ' + name)
    return m.group(0)
out = ['CREATE SCHEMA IF NOT EXISTS auth;', 'CREATE TABLE auth.users (id uuid PRIMARY KEY);',
       "CREATE FUNCTION auth.uid() RETURNS uuid LANGUAGE sql STABLE AS $$ SELECT NULLIF(current_setting('t.uid', true), '')::uuid $$;",
       "CREATE FUNCTION public.my_access_level() RETURNS text LANGUAGE sql STABLE AS $$ SELECT COALESCE(NULLIF(current_setting('t.lvl', true), ''), 'full') $$;"]
for role in ('authenticated', 'anon', 'service_role'):
    out.append("DO $$ BEGIN IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname = '%s') THEN CREATE ROLE %s NOLOGIN; END IF; END $$;" % (role, role))
out.append('GRANT USAGE ON SCHEMA public, auth TO authenticated, anon, service_role;')
out += [fn('_work_schedule_ok'), fn('_staff_permissions_ok'), fn('_sub_guard_table')]
m = re.search(r'CREATE TABLE IF NOT EXISTS "public"\."clinic_employees" \((.*?)\n\);', s, re.S)
if not m: sys.exit('table not in snapshot: clinic_employees')
b = re.sub(r'\n    "(?:salary_start|salary_history|pay_cycle)"[^\n]*', '', m.group(1))
lines = [l for l in b.split('\n') if 'clinic_employees_salary_history_ok' not in l and 'clinic_employees_pay_cycle_check' not in l]
out.append('CREATE TABLE public.clinic_employees (%s\n);' % '\n'.join(lines).rstrip().rstrip(','))
out += ['ALTER TABLE public.clinic_employees ADD PRIMARY KEY (id);', 'ALTER TABLE public.clinic_employees ENABLE ROW LEVEL SECURITY;',
        'CREATE POLICY clinic_employees_owner_all ON public.clinic_employees USING (owner_id = auth.uid()) WITH CHECK (owner_id = auth.uid());',
        'GRANT ALL ON public.clinic_employees TO authenticated;', 'CREATE PUBLICATION supabase_realtime;', 'CREATE TABLE public.staff_leaves (id uuid PRIMARY KEY);']
A, B = '00000000-0000-0000-0000-0000000000a1', '00000000-0000-0000-0000-0000000000a2'
out += ["INSERT INTO auth.users VALUES ('%s'), ('%s');" % (A, B),
        "INSERT INTO public.clinic_employees (id, owner_id, name, role, compensation_model, monthly_salary, salary_currency) VALUES "
        "('00000000-0000-0000-0000-0000000000e1', '%s', 'علا', 'secretary', 'salary', 15000, 'SYP'), "
        "('00000000-0000-0000-0000-0000000000e9', '%s', 'غيرها', 'secretary', 'salary', 100, 'USD');" % (A, B)]
print('\n'.join(out))
