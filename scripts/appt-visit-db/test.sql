\set ON_ERROR_STOP 1
\set U '''11111111-1111-1111-1111-111111111111'''
\set V '''22222222-2222-2222-2222-222222222222'''
create temp table r(n int generated always as identity, ok boolean, m text); grant all on r to authenticated;
create function pg_temp.seed() returns void language plpgsql security definer as $$
declare d date := (now() at time zone 'Asia/Damascus')::date; u uuid := '11111111-1111-1111-1111-111111111111'; v uuid := '22222222-2222-2222-2222-222222222222'; i int;
begin
  delete from public.ledger_sessions; delete from public.appointments;
  insert into public.appointments(id, doctor_id, date, provider_id, is_planned, status, dismissed_at) values
    ('a0000000-0000-0000-0000-000000000001', u, d, 'd0000000-0000-0000-0000-000000000001', false, 'confirmed', null),
    ('a0000000-0000-0000-0000-000000000002', u, d + 5, null, false, 'confirmed', null),
    ('a0000000-0000-0000-0000-000000000003', u, null, null, true, 'confirmed', null),
    ('a0000000-0000-0000-0000-000000000004', u, d, null, false, 'confirmed', '2026-01-01 10:00+00'),
    ('a0000000-0000-0000-0000-000000000005', u, d - 3, null, false, 'confirmed', null),
    ('a0000000-0000-0000-0000-000000000009', v, d, null, false, 'confirmed', null);
  insert into public.ledger_sessions(id, doctor_id, appointment_id, parent_id, date, status, provider_id) values
    ('50000000-0000-0000-0000-000000000001', u, 'a0000000-0000-0000-0000-000000000001', null, d - 9, 'planned', 'd0000000-0000-0000-0000-000000000009'),
    ('50000000-0000-0000-0000-000000000002', u, 'a0000000-0000-0000-0000-000000000001', 'b0000000-0000-0000-0000-000000000001', d - 9, 'planned', null),
    ('50000000-0000-0000-0000-000000000003', u, 'a0000000-0000-0000-0000-000000000001', null, d, 'completed', 'd0000000-0000-0000-0000-000000000009'),
    ('50000000-0000-0000-0000-000000000004', u, 'a0000000-0000-0000-0000-000000000002', 'b0000000-0000-0000-0000-000000000001', d + 5, 'planned', null),
    ('50000000-0000-0000-0000-000000000005', u, 'a0000000-0000-0000-0000-000000000005', 'b0000000-0000-0000-0000-000000000001', d, 'planned', null),
    ('50000000-0000-0000-0000-000000000009', v, 'a0000000-0000-0000-0000-000000000009', null, d, 'planned', null);
end $$;
create function pg_temp.a(k text) returns uuid language sql as $$ select ('a0000000-0000-0000-0000-00000000000' || k)::uuid $$;
create function pg_temp.s(variadic k text[]) returns uuid[] language sql as $$ select array_agg(('50000000-0000-0000-0000-00000000000' || x)::uuid) from unnest(k) x $$;
-- runs a call as the clinic; returns the error text or null
create function pg_temp.err(q text) returns text language plpgsql as $$ begin execute q; return null; exception when others then return sqlerrm; end $$;
create function pg_temp.st(k text) returns text language sql security definer as $$ select status || '/' || coalesce(appointment_id::text <> '', false)::text from public.ledger_sessions where id = ('50000000-0000-0000-0000-00000000000' || k)::uuid $$;
create function pg_temp.ap(k text) returns text language sql security definer as $$ select status || '/' || (dismissed_at is not null)::text from public.appointments where id = ('a0000000-0000-0000-0000-00000000000' || k)::uuid $$;
select set_config('test.uid', :U, false), set_config('test.level', 'full', false) \gset x_
select pg_temp.seed() \gset x_
set role authenticated;
-- full
create temp table res as select public.complete_appt_visit(pg_temp.a('1'), pg_temp.s('1','2'), '{}', true, now(), false) j;
insert into r(ok, m) select j->>'status' = 'completed' and j->>'dismissed_at' is not null and (j->>'completed')::int = 2, 'full: answer' from res;
insert into r(ok, m) values (pg_temp.st('1') = 'completed/true' and pg_temp.st('2') = 'completed/true' and pg_temp.ap('1') = 'completed/true', 'full: sessions, status and stamp together');
insert into r(ok, m) select date = (now() at time zone 'Asia/Damascus')::date, 'full: follow-up dated its appointment day' from public.ledger_sessions where id = (pg_temp.s('2'))[1];
insert into r(ok, m) select date = (now() at time zone 'Asia/Damascus')::date - 9 and provider_id = 'd0000000-0000-0000-0000-000000000009', 'full: ordinary treatment keeps its date and doctor' from public.ledger_sessions where id = (pg_temp.s('1'))[1];
-- retry after a lost answer
insert into r(ok, m) values (pg_temp.err($$select public.complete_appt_visit(pg_temp.a('1'), pg_temp.s('1','2'), '{}', true, '2026-02-02', true)$$) is null, 'retry: same call again is accepted');
insert into r(ok, m) select dismissed_at > '2026-06-01', 'retry: the first stamp stays' from public.appointments where id = pg_temp.a('1');
insert into r(ok, m) select provider_id = 'd0000000-0000-0000-0000-000000000009', 'retry: a completed treatment is not rewritten' from public.ledger_sessions where id = (pg_temp.s('1'))[1];
-- subset + detach
reset role; select pg_temp.seed() \gset x_
set role authenticated;
insert into r(ok, m) select (public.complete_appt_visit(pg_temp.a('1'), pg_temp.s('1'), pg_temp.s('2','3'), false, now(), true)->>'detached')::int = 1, 'subset: only the planned one is detached';
insert into r(ok, m) values (pg_temp.st('1') = 'completed/true' and pg_temp.st('2') = 'planned/false' and pg_temp.st('3') = 'completed/true' and pg_temp.ap('1') = 'confirmed/true', 'subset: status untouched, stamped');
insert into r(ok, m) select provider_id = 'd0000000-0000-0000-0000-000000000001', 'unify: the appointment doctor' from public.ledger_sessions where id = (pg_temp.s('1'))[1];
-- checkout only
reset role; select pg_temp.seed() \gset x_
set role authenticated;
insert into r(ok, m) select public.complete_appt_visit(p_appt => pg_temp.a('1'), p_detach => pg_temp.s('1','2'), p_stamp => now())->>'detached' = '2', 'checkout only: detached with the stamp';
insert into r(ok, m) values (pg_temp.st('1') = 'planned/false' and pg_temp.ap('1') = 'confirmed/true', 'checkout only: nothing completed');
-- future / past / existing stamp
insert into r(ok, m) select public.complete_appt_visit(pg_temp.a('2'), pg_temp.s('4'), '{}', true, null, false)->>'dismissed_at' is null, 'another day: no invented checkout time';
insert into r(ok, m) select date = (now() at time zone 'Asia/Damascus')::date, 'early completion: a follow-up is never dated in the future' from public.ledger_sessions where id = (pg_temp.s('4'))[1];
select public.complete_appt_visit(pg_temp.a('5'), pg_temp.s('5'), '{}', true, null, false) \gset x_
insert into r(ok, m) select date = (now() at time zone 'Asia/Damascus')::date - 3, 'past day: the follow-up takes its appointment day' from public.ledger_sessions where id = (pg_temp.s('5'))[1];
select public.complete_appt_visit(pg_temp.a('4'), '{}', '{}', true, now(), false) \gset x_
insert into r(ok, m) select dismissed_at = '2026-01-01 10:00+00', 'an existing stamp is never overwritten' from public.appointments where id = pg_temp.a('4');
-- all or nothing
reset role; select pg_temp.seed() \gset x_
set role authenticated;
insert into r(ok, m) values (pg_temp.err($$select public.complete_appt_visit(pg_temp.a('1'), pg_temp.s('1','4'), pg_temp.s('2'), true, now(), false)$$) = 'visit_session_missing', 'a treatment of another appointment: refused');
insert into r(ok, m) values (pg_temp.st('1') = 'planned/true' and pg_temp.st('2') = 'planned/true' and pg_temp.ap('1') = 'confirmed/false', 'refused: nothing at all was written');
insert into r(ok, m) values (pg_temp.err($$select public.complete_appt_visit(pg_temp.a('1'), pg_temp.s('1'), pg_temp.s('1'), true, now(), false)$$) = 'visit_bad_request', 'same treatment done and detached: refused');
insert into r(ok, m) values (pg_temp.err($$select public.complete_appt_visit(pg_temp.a('3'), '{}', '{}', true, null, false)$$) = 'visit_appt_planned', 'unscheduled appointment: refused');
insert into r(ok, m) values (pg_temp.err($$select public.complete_appt_visit(pg_temp.a('9'), pg_temp.s('9'), '{}', true, now(), false)$$) = 'visit_appt_missing' and pg_temp.st('9') = 'planned/true' and pg_temp.ap('9') = 'confirmed/false', 'another clinic: refused and untouched');
-- read-only subscription
select set_config('test.level', 'read', false) \gset x_
insert into r(ok, m) values (pg_temp.err($$select public.complete_appt_visit(pg_temp.a('1'), pg_temp.s('1'), '{}', true, now(), false)$$) is not null and pg_temp.st('1') = 'planned/true' and pg_temp.ap('1') = 'confirmed/false', 'read-only subscription: an error, not a silent success');
select set_config('test.level', 'full', false), set_config('test.uid', '', false) \gset x_
insert into r(ok, m) values (pg_temp.err($$select public.complete_appt_visit(pg_temp.a('1'), '{}', '{}', true, now(), false)$$) = 'visit_not_allowed', 'signed out: refused');
reset role;
insert into r(ok, m) values (not has_function_privilege('anon', 'public.complete_appt_visit(uuid, uuid[], uuid[], boolean, timestamptz, boolean)', 'execute')
  and has_function_privilege('authenticated', 'public.complete_appt_visit(uuid, uuid[], uuid[], boolean, timestamptz, boolean)', 'execute')
  and not (select prosecdef from pg_proc where proname = 'complete_appt_visit'), 'grants: signed-in only, runs under the clinic''s own policies');
select 'FAIL ' || m from r where ok is not true;
select count(*) filter (where ok) || '/' || count(*) from r;
