#!/usr/bin/env python3
"""base schema for the M291 prover: the live shapes of doctors · treatments · ledger_sessions from db/schema.sql (the snapshot), with
the bridge_teeth check put back to its pre-M291 form (two teeth at least) — M291 re-creates it — plus an auth.users stub and the
(doctor_id, treatment_key) uniqueness handle_new_doctor relies on. Constraints that call functions outside these tables are dropped."""
import os, re, sys
ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..'))
s = open(os.path.join(ROOT, 'db', 'schema.sql'), encoding='utf-8').read()
out = ['CREATE SCHEMA IF NOT EXISTS auth;', 'CREATE TABLE auth.users (id uuid PRIMARY KEY, email text, raw_user_meta_data jsonb);',
       # roles are cluster-wide: each mutant run rebuilds the database on the same cluster, so they are created once (#868)
       "DO $$ BEGIN IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'authenticated') THEN CREATE ROLE authenticated NOLOGIN; END IF; "
       "IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'anon') THEN CREATE ROLE anon NOLOGIN; END IF; END $$;"]
for t in ('doctors', 'treatments', 'ledger_sessions'):
    m = re.search(r'CREATE TABLE IF NOT EXISTS "public"\."%s" \((.*?)\n\);' % t, s, re.S)
    if not m: sys.exit('table not in snapshot: ' + t)
    b = m.group(1)
    if t == 'ledger_sessions':
        old = """"bridge_teeth" ~ '^[1-4][1-8](,[1-4][1-8]){0,15}$'::"text\""""
        if b.count(old) != 1: sys.exit('bridge_teeth check not in the snapshot shape')
        b = b.replace(old, old.replace('{0,15}', '{1,15}'))
    lines = [l for l in b.split('\n') if 'face_meta_ok' not in l and 'face_points_ok' not in l]
    out.append('CREATE TABLE public.%s (%s\n);' % (t, '\n'.join(lines).rstrip().rstrip(',')))
out.append('ALTER TABLE public.doctors ADD PRIMARY KEY (id);')
out.append('ALTER TABLE public.treatments ADD CONSTRAINT treatments_doctor_key UNIQUE (doctor_id, treatment_key);')
out.append("ALTER TABLE public.treatments ALTER COLUMN currency SET DEFAULT 'SYP';")
out.append('GRANT ALL ON ALL TABLES IN SCHEMA public TO authenticated;')
print('\n'.join(out))
