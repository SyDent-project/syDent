-- M309 behaviour test — the columns the function reads/writes, with the clinic-isolation and read-only policies as on dental-prod (01/01/2027).
do $$ begin create role anon; exception when others then null; end $$; do $$ begin create role authenticated; exception when others then null; end $$;
do $$ begin create role service_role; exception when others then null; end $$;
create schema auth; grant usage on schema auth to authenticated, anon;
create function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('test.uid', true), '')::uuid $$;
create function public.my_access_level() returns text language sql stable as $$ select coalesce(nullif(current_setting('test.level', true), ''), 'full') $$;
create table public.appointments(id uuid primary key, doctor_id uuid, patient_id uuid, date date, time time, status text default 'confirmed'
  check (status in ('scheduled','confirmed','pending','completed','cancelled','broken','no_show')),
  is_planned boolean not null default false, provider_id uuid, dismissed_at timestamptz);
create table public.ledger_sessions(id uuid primary key, doctor_id uuid, patient_id uuid, appointment_id uuid, parent_id uuid, date date,
  status text not null default 'planned', provider_id uuid, cost numeric default 0);
alter table public.appointments enable row level security; alter table public.ledger_sessions enable row level security;
do $$ declare t text; begin foreach t in array array['appointments','ledger_sessions'] loop
  execute format('create policy own on public.%I for all using (auth.uid() = doctor_id) with check (auth.uid() = doctor_id)', t);
  execute format('create policy gate_u on public.%I as restrictive for update using (public.my_access_level() = ''full'') with check (public.my_access_level() = ''full'')', t);
end loop; end $$;
grant select, insert, update on public.appointments, public.ledger_sessions to authenticated;
