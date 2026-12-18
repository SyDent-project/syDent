-- M277 behaviour test — the smallest appointments table the trigger reads/writes (columns as on dental-prod, 18/12/2026).
do $$ begin create role anon; exception when others then null; end $$; do $$ begin create role authenticated; exception when others then null; end $$;
create table public.appointments(id uuid primary key default gen_random_uuid(), doctor_id uuid, patient_id uuid, patient_name text, date date, time time,
  status text default 'scheduled', is_planned boolean default false, confirmed_at timestamptz, arrived_at timestamptz, seated_at timestamptz,
  dismissed_at timestamptz, notes text);
grant select, insert, update on public.appointments to authenticated;
