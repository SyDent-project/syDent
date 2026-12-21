#!/usr/bin/env python3
"""base schema for the M290 prover: the live shapes of clinic_doctors · ledger_sessions from db/schema.sql (the snapshot) and the
two follow-up functions M290 wraps, verbatim from the snapshot (session_followup_add · M241, session_followup_plan · M213), plus an
auth.uid() stub reading the request claim, as Supabase does. Constraints that call functions outside these tables (face_meta_ok ·
face_points_ok) are dropped — M290 never touches them. No trigger is carried: M290 adds none and only calls the two functions."""
import os, re, sys
ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..'))
s = open(os.path.join(ROOT, 'db', 'schema.sql'), encoding='utf-8').read()
# roles are cluster-wide: each mutant run rebuilds the database on the same cluster, so they are created once (#868)
out = ['CREATE SCHEMA IF NOT EXISTS auth;', 'CREATE TABLE auth.users (id uuid PRIMARY KEY);',
       "CREATE FUNCTION auth.uid() RETURNS uuid LANGUAGE sql STABLE AS $$ SELECT NULLIF(current_setting('request.jwt.claim.sub', true), '')::uuid $$;",
       "DO $$ BEGIN IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'authenticated') THEN CREATE ROLE authenticated NOLOGIN; END IF; "
       "IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'anon') THEN CREATE ROLE anon NOLOGIN; END IF; END $$;",
       'GRANT USAGE ON SCHEMA auth TO authenticated;']
for t in ('clinic_doctors', 'ledger_sessions'):
    m = re.search(r'CREATE TABLE IF NOT EXISTS "public"\."%s" \((.*?)\n\);' % t, s, re.S)
    if not m: sys.exit('table not in snapshot: ' + t)
    lines = [l for l in m.group(1).split('\n') if 'face_meta_ok' not in l and 'face_points_ok' not in l]
    out.append('CREATE TABLE public.%s (%s\n);' % (t, '\n'.join(lines).rstrip().rstrip(',')))
for fn in ('session_followup_add', 'session_followup_plan'):
    m = re.search(r'CREATE OR REPLACE FUNCTION "public"\."%s"\(.*?\nEND \$\$;' % fn, s, re.S)
    if not m: sys.exit('function not in snapshot: ' + fn)
    out.append(m.group(0))
out += ['ALTER TABLE public.clinic_doctors ADD PRIMARY KEY (id);',
        'ALTER TABLE public.ledger_sessions ADD PRIMARY KEY (id);',
        'GRANT ALL ON ALL TABLES IN SCHEMA public TO authenticated;']
print('\n'.join(out))
