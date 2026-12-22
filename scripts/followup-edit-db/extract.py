#!/usr/bin/env python3
"""base schema for the M293 prover: the live shapes of the tables session_edit reads, session_edit itself and the follow-up functions,
verbatim from db/schema.sql, plus an auth.uid() stub reading the request claim, as Supabase does. Constraints that call functions are dropped."""
import os, re, sys
ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..'))
s = open(os.path.join(ROOT, 'db', 'schema.sql'), encoding='utf-8').read()
# roles are cluster-wide: each mutant run rebuilds the database on the same cluster, so they are created once (#868)
out = ['CREATE SCHEMA IF NOT EXISTS auth;', 'CREATE TABLE auth.users (id uuid PRIMARY KEY);',
       "CREATE FUNCTION auth.uid() RETURNS uuid LANGUAGE sql STABLE AS $$ SELECT NULLIF(current_setting('request.jwt.claim.sub', true), '')::uuid $$;",
       "DO $$ BEGIN IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'authenticated') THEN CREATE ROLE authenticated NOLOGIN; END IF; "
       "IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'anon') THEN CREATE ROLE anon NOLOGIN; END IF; END $$;",
       'GRANT USAGE ON SCHEMA auth TO authenticated;']
for t in ('clinic_doctors', 'ledger_sessions', 'ledger_payments', 'payment_splits', 'lab_orders', 'teeth_status'):
    m = re.search(r'CREATE TABLE IF NOT EXISTS "public"\."%s" \((.*?)\n\);' % t, s, re.S)
    if not m: sys.exit('table not in snapshot: ' + t)
    lines = [l for l in m.group(1).split('\n') if not re.search(r'CONSTRAINT .*"public"\."', l)]
    out.append('CREATE TABLE public.%s (%s\n);' % (t, '\n'.join(lines).rstrip().rstrip(',')))
for fn in ('session_edit', 'session_followup_add', 'session_followup_plan', '_followup_group_ids', 'session_followup_add_many'):
    m = re.search(r'CREATE OR REPLACE FUNCTION "public"\."%s"\(.*?\nEND;? ?\$\$;' % fn, s, re.S)
    if not m: sys.exit('function not in snapshot: ' + fn)
    out.append(m.group(0))
out += ['ALTER TABLE public.clinic_doctors ADD PRIMARY KEY (id);',
        'ALTER TABLE public.ledger_sessions ADD PRIMARY KEY (id);',
        'GRANT ALL ON ALL TABLES IN SCHEMA public TO authenticated;']
print('\n'.join(out))
