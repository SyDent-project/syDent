#!/usr/bin/env python3
"""base schema for the M281 prover: the live shapes of treatments · ledger_sessions · doctors from db/schema.sql (the snapshot),
plus an auth.users stub and the (doctor_id, treatment_key) uniqueness handle_new_doctor relies on. Constraints that call
functions outside these tables (face_meta_ok · face_points_ok) are dropped — M281 never touches them."""
import os, re, sys
ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..'))
s = open(os.path.join(ROOT, 'db', 'schema.sql'), encoding='utf-8').read()
out = ['CREATE SCHEMA IF NOT EXISTS auth;', 'CREATE TABLE auth.users (id uuid PRIMARY KEY, email text, raw_user_meta_data jsonb);',
       # roles are cluster-wide: each mutant run rebuilds the database on the same cluster, so they are created once
       "DO $$ BEGIN IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'authenticated') THEN CREATE ROLE authenticated NOLOGIN; END IF; "
       "IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'anon') THEN CREATE ROLE anon NOLOGIN; END IF; END $$;"]
for t in ('doctors', 'treatments', 'ledger_sessions'):
    m = re.search(r'CREATE TABLE IF NOT EXISTS "public"\."%s" \((.*?)\n\);' % t, s, re.S)
    if not m: sys.exit('table not in snapshot: ' + t)
    body0 = m.group(1)
    # the snapshot already carries M281 — strip its columns and constraints so the base is the shape the migration meets
    body0 = re.sub(r'\n    CONSTRAINT "[a-z_]*implant[a-z_]*" CHECK .*?(?=\n    CONSTRAINT |\Z)', '', body0, flags=re.S)
    body0 = re.sub(r'\n    "implant_(?:svc|site|mat|lot)" "text",', '', body0)   # implant_lot: M285
    lines = [l for l in body0.split('\n') if 'face_meta_ok' not in l and 'face_points_ok' not in l]
    body = '\n'.join(lines).rstrip().rstrip(',')
    out.append('CREATE TABLE public.%s (%s\n);' % (t, body))
if '--log' in sys.argv:   # M283: implant_log in the shape the migration meets (its removal columns and constraint stripped from the snapshot)
    m = re.search(r'CREATE TABLE IF NOT EXISTS "public"\."implant_log" \((.*?)\n\);', s, re.S)
    if not m: sys.exit('table not in snapshot: implant_log')
    b = re.sub(r'\n    CONSTRAINT "implant_log_(?:removal|details)_valid" CHECK .*?(?=\n    CONSTRAINT |\Z)', '', m.group(1), flags=re.S)
    b = re.sub(r'\n    "(?:removed_at|removal_reason|removal_note)" "[a-z]+",?', '', b)
    b = re.sub(r'\n    "(?:torque_ncm|isq_place|isq_uncover|bone_type|timing|stage_mode)" "?[a-z]+"?,?', '', b)   # M285
    out.append('CREATE TABLE public.implant_log (%s\n);' % b.rstrip().rstrip(','))
out.append('ALTER TABLE public.doctors ADD PRIMARY KEY (id);')
out.append('ALTER TABLE public.treatments ADD CONSTRAINT treatments_doctor_key UNIQUE (doctor_id, treatment_key);')
out.append("ALTER TABLE public.treatments ALTER COLUMN currency SET DEFAULT 'SYP';")   # live: a BEFORE INSERT trigger fills the clinic's currency
out.append('GRANT ALL ON ALL TABLES IN SCHEMA public TO authenticated;')
print('\n'.join(out))
