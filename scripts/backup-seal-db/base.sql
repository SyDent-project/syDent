-- backup-seal-db/base.sql — the least a database needs for M278 + M280: roles, auth.uid(), the access level,
-- and four clinic tables (a secret column, a generated column, jsonb/array columns, a self link, a forward link,
-- a trigger that must stay off during restore and a plan-limit trigger that must stay on).
do $$ begin
  if not exists (select 1 from pg_roles where rolname = 'authenticated') then create role authenticated; end if;
  if not exists (select 1 from pg_roles where rolname = 'anon') then create role anon; end if;
  if not exists (select 1 from pg_roles where rolname = 'service_role') then create role service_role; end if;
end $$;
create schema auth;
create table auth.users(id uuid primary key);
create function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('test.uid', true),'')::uuid $$;
grant usage on schema auth to authenticated;
create function public.tenant_access_level(p uuid) returns text language sql stable as $$ select coalesce(nullif(current_setting('test.level', true),''),'full') $$;
create function public._sub_guard_table(p regclass, b boolean default false) returns void language plpgsql as $$ begin
 execute format('create policy sub_gate_insert on %s as restrictive for insert to authenticated with check (true)', p);
 execute format('create policy sub_gate_update on %s as restrictive for update to authenticated using (true)', p);
 execute format('create policy sub_gate_delete on %s as restrictive for delete to authenticated using (true)', p); end $$;
insert into auth.users values ('11111111-1111-4111-8111-111111111111'),('22222222-2222-4222-8222-222222222222');
create table public.patients(id uuid primary key, doctor_id uuid not null, name text not null, referred_by_patient_id uuid references public.patients(id), flags jsonb, tags text[], created_at timestamptz default now(), total numeric, portal_token text default 'tok', name_len int generated always as (length(name)) stored, jstr jsonb);
create function public.boom() returns trigger language plpgsql as $$ begin raise exception 'trigger fired'; end $$;
create trigger patients_boom before insert on public.patients for each row execute function public.boom();
create function public.enforce_patient_limit() returns trigger language plpgsql as $$ begin
  if (select count(*) from patients where doctor_id = new.doctor_id) >= 3 then raise exception 'PLAN_LIMIT_PATIENTS: reached plan limit of 3 patients' using errcode='check_violation'; end if; return new; end $$;
create trigger trg_enforce_patient_limit before insert on public.patients for each row execute function public.enforce_patient_limit();
create table public.patient_documents(id uuid primary key, owner_id uuid not null, patient_id uuid references public.patients(id), lab_order_id uuid);
create table public.ledger_sessions(id uuid primary key, doctor_id uuid not null, patient_id uuid not null references public.patients(id), parent_id uuid references public.ledger_sessions(id), face_photo_id uuid references public.patient_documents(id), cost numeric check (cost >= 0));
create table public.teeth_status(doctor_id uuid not null, patient_id uuid not null references public.patients(id), tooth_num text, surface text, treatment_key text, unique(patient_id,tooth_num,surface));
grant all on all tables in schema public to authenticated;
create table public.chk(n serial, name text, ok boolean);
grant all on public.chk, public.chk_n_seq to authenticated;
-- runs a statement as the caller: 'ok' or the error text
create function public.try(q text) returns text language plpgsql as $$ begin execute q; return 'ok'; exception when others then return sqlerrm; end $$;
