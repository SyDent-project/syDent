-- M273 behaviour test — the smallest schema auto_mark_no_shows() reads/writes (columns as on dental-prod, 17/12/2026).
do $$ begin create role anon; exception when others then null; end $$; do $$ begin create role authenticated; exception when others then null; end $$;
create table public.appointments(id uuid primary key default gen_random_uuid(), doctor_id uuid, patient_id uuid, patient_name text, date date, time time,
  status text default 'scheduled', is_planned boolean default false, arrived_at timestamptz, seated_at timestamptz, dismissed_at timestamptz);
create table public.audit_log(id uuid primary key default gen_random_uuid(), owner_id uuid not null, employee_id uuid, employee_name_snapshot text,
  employee_role_snapshot text, action_type text not null, entity_type text, entity_id uuid, patient_id uuid, patient_name_snapshot text, description text,
  old_value jsonb, new_value jsonb, is_alert boolean default false not null, alert_reason text, is_archived boolean default false not null,
  archived_at timestamptz, created_at timestamptz default now() not null);
