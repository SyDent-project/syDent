#!/usr/bin/env python3
"""base schema for the M289 prover: the live shapes of doctors · treatments · teeth_status · ledger_sessions from db/schema.sql
(the snapshot, M287 applied), with only the resto_kind check stripped (M289 re-creates it), plus an auth.users stub, the
(doctor_id, treatment_key) uniqueness handle_new_doctor relies on, and a clinic veneer that already exists before M289 (its
ADD CONSTRAINT must keep accepting it). Constraints that call functions outside these tables are dropped — M289 never touches them."""
import os, re, sys
ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..'))
s = open(os.path.join(ROOT, 'db', 'schema.sql'), encoding='utf-8').read()
out = ['CREATE SCHEMA IF NOT EXISTS auth;', 'CREATE TABLE auth.users (id uuid PRIMARY KEY, email text, raw_user_meta_data jsonb);',
       # roles are cluster-wide: each mutant run rebuilds the database on the same cluster, so they are created once (#868)
       "DO $$ BEGIN IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'authenticated') THEN CREATE ROLE authenticated NOLOGIN; END IF; "
       "IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'anon') THEN CREATE ROLE anon NOLOGIN; END IF; END $$;"]
for t in ('doctors', 'treatments', 'teeth_status', 'ledger_sessions'):
    m = re.search(r'CREATE TABLE IF NOT EXISTS "public"\."%s" \((.*?)\n\);' % t, s, re.S)
    if not m: sys.exit('table not in snapshot: ' + t)
    b = m.group(1)
    b, k = re.subn(r'\n    CONSTRAINT "treatments_resto_kind_check" CHECK .*?(?=\n    CONSTRAINT |\Z)', '', b, flags=re.S)
    if t == 'treatments' and k != 1: sys.exit('resto_kind check not found in the snapshot')
    lines = [l for l in b.split('\n') if 'face_meta_ok' not in l and 'face_points_ok' not in l]
    out.append('CREATE TABLE public.%s (%s\n);' % (t, '\n'.join(lines).rstrip().rstrip(',')))
out.append('ALTER TABLE public.doctors ADD PRIMARY KEY (id);')
out.append('ALTER TABLE public.treatments ADD CONSTRAINT treatments_doctor_key UNIQUE (doctor_id, treatment_key);')
out.append("ALTER TABLE public.treatments ALTER COLUMN currency SET DEFAULT 'SYP';")
out.append("INSERT INTO public.treatments (doctor_id, treatment_key, name, label, fill, stroke, target_part, resto_kind) VALUES "
           "('00000000-0000-0000-0000-0000000000c1', 'custom_old_veneer', 'فينير قديم', 'ف', '#db2777', '#be185d', 'crown', 'veneer');")
out.append('GRANT ALL ON ALL TABLES IN SCHEMA public TO authenticated;')
print('\n'.join(out))
