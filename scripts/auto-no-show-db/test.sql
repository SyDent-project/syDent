-- M273 checks. Dates relative to today in Damascus; the fixed cutoff is 2026-12-16 (owner: «from today on»).
\set D '11111111-1111-1111-1111-111111111111'
create temp table t(name text, ok boolean);
create temp table fx as select (now() at time zone 'Asia/Damascus')::date as today;
-- name → expected converted?
insert into public.appointments(id, doctor_id, patient_id, patient_name, date, time, status, is_planned, arrived_at, seated_at, dismissed_at)
select md5(n)::uuid, :'D'::uuid, gen_random_uuid(), n, d, '10:00', st, pl, ar, se, di from (values
 ('conf_16',      date '2026-12-16', 'confirmed', false, null::timestamptz, null::timestamptz, null::timestamptz),
 ('pend_16',      date '2026-12-16', 'pending',   false, null, null, null),
 ('sched_16',     date '2026-12-16', 'scheduled', false, null, null, null),
 ('null_16',      date '2026-12-16', null,        false, null, null, null),
 ('conf_yday',    (select today-1 from fx), 'confirmed', false, null, null, null),
 ('before_cut',   date '2026-12-15', 'confirmed', false, null, null, null),
 ('today',        (select today from fx), 'confirmed', false, null, null, null),
 ('future',       (select today+3 from fx), 'confirmed', false, null, null, null),
 ('completed',    date '2026-12-16', 'completed', false, null, null, null),
 ('cancelled',    date '2026-12-16', 'cancelled', false, null, null, null),
 ('noshow',       date '2026-12-16', 'no_show',   false, null, null, null),
 ('broken',       date '2026-12-16', 'broken',    false, null, null, null),
 ('arrived',      date '2026-12-16', 'confirmed', false, now(), null, null),
 ('seated',       date '2026-12-16', 'confirmed', false, null, now(), null),
 ('dismissed',    date '2026-12-16', 'confirmed', false, null, null, now()),
 ('planned',      date '2026-12-16', 'confirmed', true,  null, null, null),
 ('planned_null', null,              'confirmed', true,  null, null, null)
) v(n, d, st, pl, ar, se, di);
insert into public.appointments(id, doctor_id, patient_name, date, status) values (md5('nodoc')::uuid, null, 'nodoc', date '2026-12-16', 'confirmed');
create temp table r1 as select public.auto_mark_no_shows() as n;
insert into t select 'returns the number converted (5)', (select n from r1) = 5;
insert into t select 'converted exactly the five open past ones since 16/12',
  (select string_agg(patient_name, ',' order by patient_name) from public.appointments where auto_no_show_at is not null) = 'conf_16,conf_yday,null_16,pend_16,sched_16';
insert into t select 'converted ones are no_show', not exists (select 1 from public.appointments where auto_no_show_at is not null and status <> 'no_show');
insert into t select 'before the cutoff (15/12) untouched', (select status from public.appointments where patient_name='before_cut') = 'confirmed';
insert into t select 'today untouched (its day has not ended)', (select status from public.appointments where patient_name='today') = 'confirmed';
insert into t select 'future untouched', (select status from public.appointments where patient_name='future') = 'confirmed';
insert into t select 'arrived / seated / dismissed untouched', (select count(*) from public.appointments where patient_name in ('arrived','seated','dismissed') and status='confirmed' and auto_no_show_at is null) = 3;
insert into t select 'finished statuses untouched', (select string_agg(status, ',' order by status) from public.appointments where patient_name in ('completed','cancelled','noshow','broken')) = 'broken,cancelled,completed,no_show'
  and not exists (select 1 from public.appointments where patient_name in ('completed','cancelled','noshow','broken') and auto_no_show_at is not null);
insert into t select 'planned untouched', (select count(*) from public.appointments where patient_name like 'planned%' and status='confirmed') = 2;
insert into t select 'no clinic ⇒ untouched', (select status from public.appointments where patient_name='nodoc') = 'confirmed';
insert into t select 'one activity-log row per conversion', (select count(*) from public.audit_log) = 5
  and not exists (select 1 from public.appointments a where a.auto_no_show_at is not null and not exists (select 1 from public.audit_log l where l.entity_id = a.id));
insert into t select 'log row: owner · type · who · old/new status · readable text',
  (select owner_id = :'D'::uuid and action_type = 'appointment.status_change' and entity_type = 'appointment' and employee_name_snapshot = 'تلقائي'
          and old_value->>'status' = 'pending' and new_value->>'status' = 'no_show' and (new_value->>'auto')::boolean
          and description = 'تحويل تلقائي لعدم حضور: موعد pend_16 يوم 16/12/2026 — مضى يومه بلا تسجيل وصول'
     from public.audit_log where patient_name_snapshot = 'pend_16');
insert into t select 'empty status logged as null old status', (select old_value ? 'status' and old_value->'status' = 'null'::jsonb from public.audit_log where patient_name_snapshot='null_16');
create temp table r2 as select public.auto_mark_no_shows() as n;
insert into t select 'second run changes nothing', (select n from r2) = 0 and (select count(*) from public.audit_log) = 5;
insert into t select 'not callable by anon / authenticated', not has_function_privilege('anon', 'public.auto_mark_no_shows()', 'execute')
  and not has_function_privilege('authenticated', 'public.auto_mark_no_shows()', 'execute');
insert into t select 'new columns exist', (select count(*) from information_schema.columns where table_name='appointments' and column_name in ('auto_no_show_at','no_show_fee_waived_at')) = 2;
select 'FAIL ' || name from t where not ok;
select count(*) filter (where ok) || '/' || count(*) from t;
