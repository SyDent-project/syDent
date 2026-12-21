#!/usr/bin/env python3
"""base schema for the M286 prover: the live shapes of clinic_doctors · ledger_sessions · account_adjustments from db/schema.sql
(the snapshot), with M286's own columns and constraints stripped so the base is the shape the migration meets, plus an auth.users
stub and the session FK (ON DELETE SET NULL) the trigger's internal-write path relies on. Constraints that call functions outside
these tables (face_meta_ok · face_points_ok) are dropped — M286 never touches them."""
import os, re, sys
ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..'))
s = open(os.path.join(ROOT, 'db', 'schema.sql'), encoding='utf-8').read()
# roles are cluster-wide: each mutant run rebuilds the database on the same cluster, so they are created once
out = ['CREATE SCHEMA IF NOT EXISTS auth;', 'CREATE TABLE auth.users (id uuid PRIMARY KEY);',
       "DO $$ BEGIN IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'authenticated') THEN CREATE ROLE authenticated NOLOGIN; END IF; "
       "IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'anon') THEN CREATE ROLE anon NOLOGIN; END IF; END $$;"]
for t in ('clinic_doctors', 'ledger_sessions', 'account_adjustments'):
    m = re.search(r'CREATE TABLE IF NOT EXISTS "public"\."%s" \((.*?)\n\);' % t, s, re.S)
    if not m: sys.exit('table not in snapshot: ' + t)
    b = m.group(1)
    b = re.sub(r'\n    CONSTRAINT "(?:clinic_doctors_discount_bearer_valid|account_adjustments_bearer_valid)" CHECK .*?(?=\n    CONSTRAINT |\Z)', '', b, flags=re.S)
    b = re.sub(r'\n    "(?:discount_bearer|bearer)" "text"[^\n]*', '', b)
    lines = [l for l in b.split('\n') if 'face_meta_ok' not in l and 'face_points_ok' not in l]
    out.append('CREATE TABLE public.%s (%s\n);' % (t, '\n'.join(lines).rstrip().rstrip(',')))
out += ['ALTER TABLE public.clinic_doctors ADD PRIMARY KEY (id);',
        'ALTER TABLE public.ledger_sessions ADD PRIMARY KEY (id);',
        'ALTER TABLE public.account_adjustments ADD PRIMARY KEY (id);',
        'ALTER TABLE public.account_adjustments ADD FOREIGN KEY (session_id) REFERENCES public.ledger_sessions(id) ON DELETE SET NULL;',
        'ALTER TABLE public.account_adjustments ADD FOREIGN KEY (provider_id) REFERENCES public.clinic_doctors(id) ON DELETE SET NULL;',
        'GRANT ALL ON ALL TABLES IN SCHEMA public TO authenticated;']
print('\n'.join(out))
