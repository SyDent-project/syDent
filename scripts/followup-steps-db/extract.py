#!/usr/bin/env python3
"""base schema for the M292 prover: the live shape of clinic_settings from db/schema.sql (minus followup_steps and every CHECK that calls
a function outside this table), its unique owner, RLS policy, and an auth.uid() stub reading the request claim, as Supabase does."""
import os, re, sys
ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..'))
s = open(os.path.join(ROOT, 'db', 'schema.sql'), encoding='utf-8').read()
m = re.search(r'CREATE TABLE IF NOT EXISTS "public"\."clinic_settings" \((.*?)\n\);', s, re.S)
if not m: sys.exit('clinic_settings not in snapshot')
lines = [l for l in m.group(1).split('\n') if '"followup_steps"' not in l and not re.search(r'CHECK \(+"public"\."_', l)]
print('\n'.join([
    'CREATE SCHEMA IF NOT EXISTS auth;',
    "CREATE FUNCTION auth.uid() RETURNS uuid LANGUAGE sql STABLE AS $$ SELECT NULLIF(current_setting('request.jwt.claim.sub', true), '')::uuid $$;",
    "DO $$ BEGIN IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'authenticated') THEN CREATE ROLE authenticated NOLOGIN; END IF; "
    "IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'anon') THEN CREATE ROLE anon NOLOGIN; END IF; "
    "IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'service_role') THEN CREATE ROLE service_role NOLOGIN; END IF; END $$;",
    'GRANT USAGE ON SCHEMA auth TO authenticated, anon;',
    'CREATE TABLE public.clinic_settings (%s\n);' % '\n'.join(lines).rstrip().rstrip(','),
    'ALTER TABLE public.clinic_settings ADD PRIMARY KEY (id);',
    'ALTER TABLE public.clinic_settings ADD CONSTRAINT clinic_settings_owner_id_key UNIQUE (owner_id);',
    'ALTER TABLE public.clinic_settings ENABLE ROW LEVEL SECURITY;',
    'CREATE POLICY own ON public.clinic_settings USING (owner_id = (SELECT auth.uid())) WITH CHECK (owner_id = (SELECT auth.uid()));',
    'GRANT ALL ON public.clinic_settings TO authenticated;',
    "INSERT INTO public.clinic_settings (owner_id, clinic_name) VALUES ('00000000-0000-0000-0000-0000000000a1', 'A'), ('00000000-0000-0000-0000-0000000000a2', 'B');"]))
