-- M277 checks. Every line prints PASS/FAIL; the last line is "<passed>/<total>".
create temp table r(n serial, ok boolean, what text);
grant all on r to authenticated; grant usage, select on sequence r_n_seq to authenticated;
create or replace function pg_temp.chk(b boolean, w text) returns void language sql as $$ insert into r(ok, what) values (coalesce(b,false), w) $$;
\set td '(now() at time zone ''Asia/Damascus'')::date'

-- 1 · today's appointment flips to completed (as the client role) ⇒ stamped
insert into appointments(id, date, status, arrived_at, seated_at) values ('00000000-0000-0000-0000-000000000001', :td, 'confirmed', now(), now());
set role authenticated;
update appointments set status = 'completed' where id = '00000000-0000-0000-0000-000000000001';
reset role;
select pg_temp.chk(dismissed_at is not null and dismissed_at > now() - interval '1 minute', 'completed today ⇒ dismissed_at stamped') from appointments where id = '00000000-0000-0000-0000-000000000001';

-- 2 · an existing stamp is kept
insert into appointments(id, date, status, dismissed_at) values ('00000000-0000-0000-0000-000000000002', :td, 'confirmed', '2026-01-01 10:00+00');
update appointments set status = 'completed' where id = '00000000-0000-0000-0000-000000000002';
select pg_temp.chk(dismissed_at = '2026-01-01 10:00+00', 'existing stamp untouched') from appointments where id = '00000000-0000-0000-0000-000000000002';

-- 3 · a stamp written in the same update is kept
insert into appointments(id, date, status) values ('00000000-0000-0000-0000-000000000003', :td, 'confirmed');
update appointments set status = 'completed', dismissed_at = '2026-01-02 10:00+00' where id = '00000000-0000-0000-0000-000000000003';
select pg_temp.chk(dismissed_at = '2026-01-02 10:00+00', 'client stamp in the same write kept') from appointments where id = '00000000-0000-0000-0000-000000000003';

-- 4 · a past day completed later ⇒ no invented time
insert into appointments(id, date, status) values ('00000000-0000-0000-0000-000000000004', :td - 3, 'confirmed');
update appointments set status = 'completed' where id = '00000000-0000-0000-0000-000000000004';
select pg_temp.chk(dismissed_at is null, 'past day ⇒ not stamped') from appointments where id = '00000000-0000-0000-0000-000000000004';

-- 5 · a future day ⇒ not stamped
insert into appointments(id, date, status) values ('00000000-0000-0000-0000-000000000005', :td + 2, 'confirmed');
update appointments set status = 'completed' where id = '00000000-0000-0000-0000-000000000005';
select pg_temp.chk(dismissed_at is null, 'future day ⇒ not stamped') from appointments where id = '00000000-0000-0000-0000-000000000005';

-- 6 · planned appointment ⇒ not stamped
insert into appointments(id, date, status, is_planned) values ('00000000-0000-0000-0000-000000000006', :td, 'confirmed', true);
update appointments set status = 'completed' where id = '00000000-0000-0000-0000-000000000006';
select pg_temp.chk(dismissed_at is null, 'planned ⇒ not stamped') from appointments where id = '00000000-0000-0000-0000-000000000006';

-- 7 · other statuses ⇒ not stamped
insert into appointments(id, date, status) values ('00000000-0000-0000-0000-000000000007', :td, 'confirmed');
update appointments set status = 'no_show' where id = '00000000-0000-0000-0000-000000000007';
select pg_temp.chk(dismissed_at is null, 'no_show ⇒ not stamped') from appointments where id = '00000000-0000-0000-0000-000000000007';
update appointments set status = 'cancelled' where id = '00000000-0000-0000-0000-000000000007';
select pg_temp.chk(dismissed_at is null, 'cancelled ⇒ not stamped') from appointments where id = '00000000-0000-0000-0000-000000000007';

-- 8 · already completed, stamp cleared by hand ⇒ stays cleared on a later save (status rewritten unchanged)
insert into appointments(id, date, status) values ('00000000-0000-0000-0000-000000000008', :td, 'completed');
update appointments set dismissed_at = null where id = '00000000-0000-0000-0000-000000000008';
update appointments set status = 'completed', notes = 'x' where id = '00000000-0000-0000-0000-000000000008';
select pg_temp.chk(dismissed_at is null, 'already completed + cleared stamp ⇒ not re-stamped') from appointments where id = '00000000-0000-0000-0000-000000000008';

-- 9 · new appointment inserted as completed today ⇒ stamped
insert into appointments(id, date, status) values ('00000000-0000-0000-0000-000000000009', :td, 'completed');
select pg_temp.chk(dismissed_at is not null, 'insert completed today ⇒ stamped') from appointments where id = '00000000-0000-0000-0000-000000000009';

-- 10 · an update that does not touch status leaves things alone
insert into appointments(id, date, status) values ('00000000-0000-0000-0000-000000000010', :td, 'confirmed');
update appointments set notes = 'y' where id = '00000000-0000-0000-0000-000000000010';
select pg_temp.chk(dismissed_at is null, 'non-status update ⇒ not stamped') from appointments where id = '00000000-0000-0000-0000-000000000010';

-- 11 · the client role cannot call the function directly
select pg_temp.chk(not has_function_privilege('authenticated', 'public.appt_completed_stamp_dismissed()', 'execute'), 'function not callable by clients');

select case when ok then 'PASS ' else 'FAIL ' end || what from r order by n;
select count(*) filter (where ok) || '/' || count(*) from r;
