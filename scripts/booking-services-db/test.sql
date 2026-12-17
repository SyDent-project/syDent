-- M272 behaviour test — the engine, the two anonymous doors and the request on a throwaway database (run.sh).
\set ON_ERROR_STOP 1
\set QUIET 1
-- fixtures
insert into auth.users values ('11111111-1111-1111-1111-111111111111');
insert into clinic_settings(owner_id, clinic_name, clinic_phone, booking_enabled, booking_slot_minutes, booking_work_days, booking_work_start, booking_work_end, booking_max_days_ahead)
 values ('11111111-1111-1111-1111-111111111111','عيادة','0933123456',true,30,'0,1,2,3,4,5,6','10:00','18:00',30);
insert into clinic_doctors(id, owner_id, name, provider_type, is_owner) values
 ('d1000000-0000-0000-0000-000000000001','11111111-1111-1111-1111-111111111111','د. أول','doctor',true),
 ('d2000000-0000-0000-0000-000000000002','11111111-1111-1111-1111-111111111111','د. ثاني','doctor',false),
 ('a3000000-0000-0000-0000-000000000003','11111111-1111-1111-1111-111111111111','مساعدة','assistant',false),
 ('d4000000-0000-0000-0000-000000000004','11111111-1111-1111-1111-111111111111','د. غير نشط','doctor',false);
update clinic_doctors set is_active=false where id='d4000000-0000-0000-0000-000000000004';
insert into appointment_types(id, doctor_id, name, default_duration_min, online_bookable, online_provider_ids, sort_order) values
 ('70000000-0000-0000-0000-000000000001','11111111-1111-1111-1111-111111111111','فيلر',45,true,null,1),
 ('70000000-0000-0000-0000-000000000002','11111111-1111-1111-1111-111111111111','بوتوكس',30,true,'{d2000000-0000-0000-0000-000000000002}',2),
 ('70000000-0000-0000-0000-000000000003','11111111-1111-1111-1111-111111111111','داخلي',30,false,null,3),
 ('70000000-0000-0000-0000-000000000004','11111111-1111-1111-1111-111111111111','طويل',300,true,null,4),
 ('70000000-0000-0000-0000-000000000005','11111111-1111-1111-1111-111111111111','لغير النشط',30,true,'{d4000000-0000-0000-0000-000000000004}',5);
select (now() at time zone 'Asia/Damascus')::date + 2 as x \gset
\set C '''11111111-1111-1111-1111-111111111111'''
\set D1 '''d1000000-0000-0000-0000-000000000001'''
\set D2 '''d2000000-0000-0000-0000-000000000002'''
\set T1 '''70000000-0000-0000-0000-000000000001'''
\set T2 '''70000000-0000-0000-0000-000000000002'''
\set T3 '''70000000-0000-0000-0000-000000000003'''
create temp table r(n text, ok bool);
create function update_ok() returns bool language plpgsql as $$ declare ok bool; begin update appointment_types set resource_ids = null where id = '70000000-0000-0000-0000-000000000001'; ok := (select coalesce(string_agg(to_char(s.t,'HH24:MI'),' '),'') ~ '15:00' from booking_service_slots('11111111-1111-1111-1111-111111111111','70000000-0000-0000-0000-000000000001','d1000000-0000-0000-0000-000000000001',(now() at time zone 'Asia/Damascus')::date+3,(now() at time zone 'Asia/Damascus')::date+3) s); update appointment_types set resource_ids = '{0d000000-0000-0000-0000-000000000001}' where id = '70000000-0000-0000-0000-000000000001'; return ok; end $$;
create function slots(t uuid, p uuid, d date) returns text language sql as $$ select coalesce(string_agg(to_char(s.t,'HH24:MI'),' ' order by s.t),'') from booking_service_slots('11111111-1111-1111-1111-111111111111', t, p, d, d) s where s.d=d $$;
-- 1 services
insert into r select '1 services: T1 (2 docs) + T2 (D2) only', (select jsonb_path_query_array(booking_services(:C)->'services','$[*].name')::text = '["فيلر", "بوتوكس"]'
  and jsonb_array_length(booking_services(:C)->'services'->0->'doctors')=2 and (booking_services(:C)->'services'->1->'doctors'->0->>'id')=:D2 and (booking_services(:C)->>'choose_doctor')='true');
-- 3 grid
insert into r select '3 T1 any: 10:00..17:00 step 30', slots(:T1,null,:'x') = '10:00 10:30 11:00 11:30 12:00 12:30 13:00 13:30 14:00 14:30 15:00 15:30 16:00 16:30 17:00';
-- 4 appointment D1 10:00-11:00
insert into appointments(doctor_id, date, time, duration, provider_id) values (:C, :'x', '10:00', 60, :D1);
insert into r select '4a D1 busy 10:00,10:30', slots(:T1,:D1,:'x') like '11:00 %';
insert into r select '4b D2 free 10:00', slots(:T1,:D2,:'x') like '10:00 10:30 11:00%';
insert into r select '4c any free 10:00 (no chairs)', slots(:T1,null,:'x') like '10:00 %';
-- 5 chairs
insert into operatories(id, doctor_id, name) values ('0c000000-0000-0000-0000-000000000001', :C, 'كرسي 1');
insert into r select '5a one chair: 10:00,10:30 full for everyone', slots(:T1,:D2,:'x') like '11:00 %' and slots(:T1,null,:'x') like '11:00 %';
insert into operatories(id, doctor_id, name) values ('0c000000-0000-0000-0000-000000000002', :C, 'كرسي 2');
insert into r select '5b two chairs: D2 free at 10:00 again', slots(:T1,:D2,:'x') like '10:00 %';
insert into schedule_blocks(doctor_id, date_from, date_to, start_time, end_time, operatory_id) values (:C, :'x', :'x', '10:00', '10:30', '0c000000-0000-0000-0000-000000000002');
insert into r select '5c chair-2 blocked 10:00-10:30 ⇒ D2 10:00 full, 10:30 starts too (10:30+45 overlaps D1 until 11:00 on chair1 only — chair2 free after 10:30)', slots(:T1,:D2,:'x') like '10:30 11:00%';
delete from schedule_blocks;
-- 6 doctor hours D2 12:00-14:00 on x
insert into clinic_employees(owner_id, role, doctor_id, work_schedule) values (:C, 'doctor', :D2, jsonb_build_object(extract(dow from :'x'::date)::int::text, jsonb_build_array('12:00','14:00')));
insert into r select '6 D2 only 12:00 12:30 13:00', slots(:T1,:D2,:'x') = '12:00 12:30 13:00';
-- 7 create any doctor 11:00 ⇒ D1 (D2 off)
select booking_create_request(:C,'مريض','0933000001',:'x','11:00',null,:T1,null) as rid \gset
insert into r select '7 any ⇒ D1, 45 min, snapshot, any flag', (select provider_id=:D1 and duration=45 and service_name='فيلر' and any_provider and appointment_type_id=:T1 from booking_requests where id=:'rid');
insert into r select '8 D1 11:00/11:30 gone, 12:00 next', slots(:T1,:D1,:'x') like '12:00 %';
insert into r select '9 idempotent re-send', booking_create_request(:C,'مريض','0933000001',:'x','11:00',null,:T1,null) = :'rid';
-- 10-12 errors
do $$ begin perform booking_create_request('11111111-1111-1111-1111-111111111111','مريض','0933000012',(now() at time zone 'Asia/Damascus')::date+2,'12:00',null,'70000000-0000-0000-0000-000000000002','d1000000-0000-0000-0000-000000000001'); raise exception 'no error'; exception when others then if sqlerrm<>'bad_provider' then raise; end if; end $$;
insert into r values ('10 bad_provider', true);
do $$ begin perform booking_create_request('11111111-1111-1111-1111-111111111111','مريض','0933000002',(now() at time zone 'Asia/Damascus')::date+2,'12:00',null,'70000000-0000-0000-0000-000000000003',null); raise exception 'no error'; exception when others then if sqlerrm<>'bad_service' then raise; end if; end $$;
insert into r values ('11 bad_service', true);
do $$ begin perform booking_create_request('11111111-1111-1111-1111-111111111111','مريض','0933000003',(now() at time zone 'Asia/Damascus')::date+2,'11:00',null,'70000000-0000-0000-0000-000000000001','d1000000-0000-0000-0000-000000000001'); raise exception 'no error'; exception when others then if sqlerrm<>'slot_taken' then raise; end if; end $$;
insert into r values ('12 slot_taken same doctor', true);
-- 13 explicit D2 at 12:00 and D1 at 12:00 same time (two pending, unique per doctor)
select booking_create_request(:C,'مريض','0933000004',:'x','12:00',null,:T1,:D2) as r2 \gset
select booking_create_request(:C,'مريض','0933000005',:'x','12:00',null,:T1,:D1) as r3 \gset
insert into r select '13 two pending at 12:00 for D1 and D2', (select count(*)=2 from booking_requests where requested_time='12:00' and status='pending');
-- chairs now: 12:00 has D1 req + D2 req = 2 chairs full ⇒ any at 12:00 none
insert into r select '14 chairs full at 12:00 ⇒ nobody', slots(:T1,null,:'x') !~ '12:00';
-- 15 legacy path
select booking_create_request(:C,'قديم','0933000006',:'x','16:00','ملاحظة') as r4 \gset
insert into r select '15 legacy request: slot duration, no doctor', (select duration=30 and provider_id is null and appointment_type_id is null and not any_provider from booking_requests where id=:'r4');
insert into r select '16 legacy (no doctor) request blocks every doctor at 16:00', slots(:T1,:D1,:'x') !~ '1[56]:[03]0 16:00' and slots(:T1,:D1,:'x') !~ '16:00' and slots(:T1,:D1,:'x') !~ '15:30';
-- 17 clinic-wide block
insert into schedule_blocks(doctor_id, date_from, date_to, start_time, end_time) values (:C, :'x', :'x', '14:00', '15:00');
insert into r select '17 clinic block 14-15 ⇒ 13:30 14:00 14:30 gone for D1', slots(:T1,:D1,:'x') !~ '13:30|14:00|14:30' and slots(:T1,:D1,:'x') ~ '15:00';
delete from schedule_blocks;
-- 18 past today
do $$ begin perform booking_create_request('11111111-1111-1111-1111-111111111111','مريض','0933000007',(now() at time zone 'Asia/Damascus')::date,'00:00',null,'70000000-0000-0000-0000-000000000001',null); raise exception 'no error'; exception when others then if sqlerrm<>'past_time' then raise; end if; end $$;
insert into r values ('18 past_time', true);
-- 19 off-grid time rejected
do $$ begin perform booking_create_request('11111111-1111-1111-1111-111111111111','مريض','0933000008',(now() at time zone 'Asia/Damascus')::date+2,'13:10',null,'70000000-0000-0000-0000-000000000001',null); raise exception 'no error'; exception when others then if sqlerrm<>'slot_taken' then raise; end if; end $$;
insert into r values ('19 off-grid start rejected', true);
-- 20 choose_doctor off
update clinic_settings set booking_choose_doctor=false;
insert into r select '20 choose off: no doctor lists; provider ignored', jsonb_array_length(booking_services(:C)->'services'->0->'doctors')=0 and slots(:T1,:D2,:'x') = slots(:T1,null,:'x');
update clinic_settings set booking_choose_doctor=true;
-- 21 disabled clinic
update clinic_settings set booking_enabled=false;
insert into r select '21 disabled ⇒ services null, no slots', booking_services(:C) is null and slots(:T1,null,:'x')='';
do $$ begin perform booking_create_request('11111111-1111-1111-1111-111111111111','مريض','0933000009',(now() at time zone 'Asia/Damascus')::date+2,'17:00',null,'70000000-0000-0000-0000-000000000001',null); raise exception 'no error'; exception when others then if sqlerrm<>'booking_disabled' then raise; end if; end $$;
insert into r values ('22 disabled ⇒ booking_disabled', true);
update clinic_settings set booking_enabled=true;
-- 23 grants
insert into r select '23 grants: public fns anon, internals not', has_function_privilege('anon','public.booking_services(uuid)','execute') and has_function_privilege('anon','public.booking_service_slots(uuid,uuid,uuid,date,date,uuid[])','execute')
  and has_function_privilege('anon','public.booking_create_request(uuid,text,text,date,time,text,uuid,uuid,uuid[])','execute')
  and not has_function_privilege('anon','public._booking_svc_slots(uuid,uuid[],uuid,date,date)','execute') and not has_function_privilege('anon','public._booking_create_svc(uuid,text,text,date,time,text,uuid[],uuid,integer)','execute')
  and not has_function_privilege('authenticated','public._booking_svc_slots(uuid,uuid[],uuid,date,date)','execute');
-- 24 window cap
insert into r select '24 window > 366 days ⇒ nothing', (select count(*) from booking_service_slots(:C,:T1,null,current_date,current_date+400))=0;
-- 25 rejected request frees slot
update booking_requests set status='rejected' where id=:'rid';
insert into r select '25 rejected frees D1 11:00', slots(:T1,:D1,:'x') ~ '^11:00';
-- ═══ M274 (ج2): chairs and devices — day y = x + 1, D2 works there 10:00–18:00 ═══
select (:'x'::date + 1) as y \gset
\set C1 '''0c000000-0000-0000-0000-000000000001'''
\set C2 '''0c000000-0000-0000-0000-000000000002'''
\set T2 '''70000000-0000-0000-0000-000000000002'''
update clinic_employees set work_schedule = work_schedule || jsonb_build_object(extract(dow from :'y'::date)::int::text, jsonb_build_array('10:00','18:00'));
update operatories set default_provider_id = :D1, sort_order = 1 where id = :C1;
update operatories set sort_order = 2 where id = :C2;
create function chair(t uuid, p uuid, d date, tm time) returns uuid language sql as $$ select s.operatory_id from _booking_svc_slots('11111111-1111-1111-1111-111111111111', ARRAY[t], p, d, d) s where s.d = d and s.t = tm limit 1 $$;
insert into appointments(doctor_id, date, time, duration, provider_id, operatory_id) values (:C, :'y', '10:00', 60, :D2, :C2);
update appointment_types set online_operatory_ids = array[:C2::uuid] where id = :T1;
insert into r select 'c1 the service is only in chair 2 and chair 2 is busy ⇒ 10:00 · 10:30 not offered to D1', slots(:T1,:D1,:'y') like '11:00 %';
update appointment_types set online_operatory_ids = null where id = :T1;
insert into r select 'c2 any chair ⇒ D1 at 10:00 in chair 1 (his own)', slots(:T1,:D1,:'y') like '10:00 %' and chair(:T1,:D1,:'y','10:00') = :C1;
select booking_create_request(:C,'كرسي','0933100001',:'y','10:00',null,:T1,:D1) as rc \gset
insert into r select 'c3 the request keeps the chair the engine picked', (select operatory_id = :C1 from booking_requests where id = :'rc');
insert into r select 'c4 both chairs held at 10:00 ⇒ nothing for anybody', slots(:T1,null,:'y') !~ '^10:00';
update appointment_types set default_operatory_id = :C2 where id = :T1;
insert into r select 'c5 the template''s own chair comes before the doctor''s chair', chair(:T1,:D1,:'y','13:00') = :C2;
update appointment_types set default_operatory_id = null where id = :T1;
insert into schedule_blocks(doctor_id, date_from, date_to, start_time, end_time, operatory_id) values (:C, :'y', :'y', '13:00', '14:00', :C1);
insert into r select 'c6 a blocked chair is skipped ⇒ chair 2', chair(:T1,:D1,:'y','13:00') = :C2;
delete from schedule_blocks;
-- devices
insert into clinic_resources(id, owner_id, name, quantity) values ('0d000000-0000-0000-0000-000000000001', :C, 'ليزر', 1);
update appointment_types set resource_ids = '{0d000000-0000-0000-0000-000000000001}' where id in (:T1, :T2);
insert into appointments(doctor_id, date, time, duration, provider_id, operatory_id, appointment_type_id) values (:C, :'y', '15:00', 30, :D2, :C2, :T2);
insert into r select 'd1 the laser is busy 15:00–15:30 ⇒ 14:30 · 15:00 gone, 15:30 offered', slots(:T1,:D1,:'y') !~ '14:30|15:00' and slots(:T1,:D1,:'y') ~ '15:30';
update clinic_resources set quantity = 2;
insert into r select 'd2 two lasers ⇒ 15:00 offered again', slots(:T1,:D1,:'y') ~ '15:00';
update clinic_resources set quantity = 1, is_active = false;
insert into r select 'd3 a switched-off device is not needed', slots(:T1,:D1,:'y') ~ '15:00';
update clinic_resources set is_active = true;
select booking_create_request(:C,'ليزر','0933100002',:'y','16:30',null,:T1,:D1) as rd \gset
insert into r select 'd4 a pending request holds the laser too ⇒ botox (D2) not at 16:30', slots(:T2,:D2,:'y') !~ '16:30' and slots(:T2,:D2,:'y') ~ '17:30';
insert into r select 'd5 a template without the device ignores it', (update_ok());
select booking_create_request(:C,'بوتوكس','0933100003',:'y','12:00',null,:T2,null) as rb \gset
insert into r select 'd6 a one-doctor service is not stored as «any doctor»', (select provider_id = :D2 and not any_provider from booking_requests where id = :'rb');
insert into r select 'd7 the internal engine stays closed; clinic_resources has RLS', not has_function_privilege('anon','public._booking_svc_slots(uuid,uuid[],uuid,date,date)','execute') and (select relrowsecurity from pg_class where oid = 'public.clinic_resources'::regclass);
-- ═══ M275 (ج3): categories and several services in one visit — day z = x + 2 ═══
select (:'x'::date + 2) as z \gset
update clinic_employees set work_schedule = work_schedule || jsonb_build_object(extract(dow from :'z'::date)::int::text, jsonb_build_array('10:00','18:00'));
update appointment_types set online_category = 'تجميل' where id in (:T1, :T2);
insert into r select 'm1 each service carries its category', (select bool_and(x->>'category' = 'تجميل') from jsonb_array_elements(booking_services(:C)->'services') x where x->>'name' in ('فيلر','بوتوكس'));
create function mslots(ts uuid[], p uuid, d date) returns text language sql as $$ select coalesce(string_agg(to_char(s.t,'HH24:MI'),' ' order by s.t),'') from booking_service_slots('11111111-1111-1111-1111-111111111111', ts[1], p, d, d, ts) s where s.d=d $$;
insert into r select 'm2 filler + botox: only the doctor who does both (D2); D1 is not offered', mslots(array[:T1::uuid, :T2::uuid], :D1, :'z') = '' and mslots(array[:T1::uuid, :T2::uuid], :D2, :'z') <> '';
insert into r select 'm3 the visit is 75 min: the last start leaves 75 min before 18:00', mslots(array[:T1::uuid, :T2::uuid], :D2, :'z') ~ '16:30$';
select booking_create_request(:C,'زيارة','0933200001',:'z','10:00',null,null,null,array[:T1::uuid, :T2::uuid]) as rm \gset
insert into r select 'm4 one request: first service + the extra one, joined name, summed length, the only doctor', (select appointment_type_id = :T1 and extra_type_ids = array[:T2::uuid] and service_name = 'فيلر + بوتوكس' and duration = 75 and provider_id = :D2 and not any_provider from booking_requests where id = :'rm');
do $$ begin perform booking_create_request('11111111-1111-1111-1111-111111111111','مريض','0933200002',(now() at time zone 'Asia/Damascus')::date+4,'12:00',null,null,null,array['70000000-0000-0000-0000-000000000001','70000000-0000-0000-0000-000000000001']::uuid[]); raise exception 'no error'; exception when others then if sqlerrm<>'bad_service' then raise; end if; end $$;
insert into r values ('m5 the same service twice is refused', true);
insert into appointment_types(id, doctor_id, name, default_duration_min, online_bookable, sort_order) values ('70000000-0000-0000-0000-000000000006', :C, 'جلسة طويلة', 200, true, 6), ('70000000-0000-0000-0000-000000000007', :C, 'استشارة', 30, true, 7);
do $$ begin perform booking_create_request('11111111-1111-1111-1111-111111111111','مريض','0933200003',(now() at time zone 'Asia/Damascus')::date+4,'10:00',null,null,null,array['70000000-0000-0000-0000-000000000006','70000000-0000-0000-0000-000000000001']::uuid[]); raise exception 'no error'; exception when others then if sqlerrm<>'too_long' then raise; end if; end $$;
insert into r values ('m6 a visit longer than 240 min is refused', true);
insert into r select 'm7 an off-page service cannot ride along', mslots(array[:T1::uuid, :T3::uuid], null, :'z') = '';
select booking_create_request(:C,'زيارة2','0933200004',:'z','14:00',null,null,:D1,array['70000000-0000-0000-0000-000000000007', :T1::uuid]) as rn \gset
insert into r select 'm8 a visit whose second service needs the laser holds it for the whole visit ⇒ botox (laser) not at 14:00–15:00', mslots(array[:T2::uuid], :D2, :'z') !~ '14:00|14:30';
insert into r select 'm9 the old single-service call still works', slots(:T1,:D1,:'z') <> '';
insert into r select 'm10 grants: new public signatures for anon, internals closed', has_function_privilege('anon','public.booking_service_slots(uuid,uuid,uuid,date,date,uuid[])','execute') and has_function_privilege('anon','public.booking_create_request(uuid,text,text,date,time,text,uuid,uuid,uuid[])','execute')
  and not has_function_privilege('anon','public._booking_svc_slots(uuid,uuid[],uuid,date,date)','execute') and not has_function_privilege('anon','public._booking_create_svc(uuid,text,text,date,time,text,uuid[],uuid,integer)','execute')
  and (select count(*) from pg_proc where proname in ('booking_service_slots','booking_create_request','_booking_svc_slots','_booking_create_svc')) = 4;
-- ═══ M276 (ج4): «اختصاصي تجميل» is booked like a dentist; a trainee is not — day w = x + 5 ═══
select (:'x'::date + 5) as w \gset
\set E5 '''e5000000-0000-0000-0000-000000000005'''
\set H6 '''b6000000-0000-0000-0000-000000000006'''
insert into clinic_doctors(id, owner_id, name, provider_type, is_owner) values
 (:E5, :C, 'لينا', 'aesthetic', false), (:H6, :C, 'متدرب', 'hygienist', false);
insert into appointment_types(id, doctor_id, name, default_duration_min, online_bookable, online_provider_ids, sort_order) values
 ('70000000-0000-0000-0000-000000000008', :C, 'بوتوكس جبهة', 30, true, array[:E5::uuid], 8),
 ('70000000-0000-0000-0000-000000000009', :C, 'تنظيف بيد متدرب', 30, true, array[:H6::uuid], 9);
-- both dentists work 10:00–12:00 that day, the aesthetic practitioner 10:00–16:00 (the clinic 10:00–18:00)
insert into clinic_employees(owner_id, role, doctor_id, work_schedule) values
 (:C, 'doctor', :D1, jsonb_build_object(extract(dow from :'w'::date)::int::text, jsonb_build_array('10:00','12:00'))),
 (:C, 'doctor', :E5, jsonb_build_object(extract(dow from :'w'::date)::int::text, jsonb_build_array('10:00','16:00')));
update clinic_employees set work_schedule = work_schedule || jsonb_build_object(extract(dow from :'w'::date)::int::text, jsonb_build_array('10:00','12:00')) where doctor_id = :D2;
insert into r select 'a1 a service with no doctor list offers the aesthetic practitioner, never the trainee or the assistant',
  (select bool_or(dd->>'id' = :E5) and not bool_or(dd->>'id' in (:H6, 'a3000000-0000-0000-0000-000000000003')) from jsonb_array_elements(booking_services(:C)->'services') x, jsonb_array_elements(x->'doctors') dd where x->>'name' = 'فيلر');
insert into r select 'a2 a service only the trainee does is not on the page', not exists (select 1 from jsonb_array_elements(booking_services(:C)->'services') x where x->>'name' = 'تنظيف بيد متدرب');
insert into r select 'a3 dentists off at 14:00 but the aesthetic practitioner works ⇒ her service is offered at 14:00', slots('70000000-0000-0000-0000-000000000008', null, :'w') ~ '14:00';
insert into r select 'a4 … and only within her own hours (16:00 end ⇒ last start 15:30)', slots('70000000-0000-0000-0000-000000000008', :E5, :'w') ~ '15:30$';
insert into r select 'a7 a service only the trainee does has no times either', slots('70000000-0000-0000-0000-000000000009', null, :'w') = '';
select booking_create_request(:C,'تجميل','0933300001',:'w','14:00',null,'70000000-0000-0000-0000-000000000008',:E5) as ra \gset
insert into r select 'a5 the request goes to her', (select provider_id = :E5 and not any_provider from booking_requests where id = :'ra');
do $$ begin perform booking_create_request('11111111-1111-1111-1111-111111111111','مريض','0933300002',(now() at time zone 'Asia/Damascus')::date+7,'15:00',null,'70000000-0000-0000-0000-000000000001','b6000000-0000-0000-0000-000000000006'); raise exception 'no error'; exception when others then if sqlerrm<>'bad_provider' then raise; end if; end $$;
insert into r values ('a6 a trainee picked by hand is refused', true);
insert into r select 'a8 each offered provider carries its kind (the page words «المختص» from it)', (select bool_and((dd->>'kind') = case when dd->>'id' = :E5 then 'aesthetic' else 'doctor' end) and count(*) filter (where dd->>'kind' = 'aesthetic') = 1 from jsonb_array_elements(booking_services(:C)->'services') x, jsonb_array_elements(x->'doctors') dd where x->>'name' = 'فيلر');
select (case when ok then 'PASS ' else 'FAIL ' end)||n from r;
select count(*) filter (where ok) || '/' || count(*) from r;
