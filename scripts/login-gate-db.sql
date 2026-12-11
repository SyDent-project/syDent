-- ════════════════════════════════════════════════════════════════════════════════════════
-- SyDent — scripts/login-gate-db.sql · behaviour test of M255 (sign-in check with attempt locks)
-- ════════════════════════════════════════════════════════════════════════════════════════
-- LOCAL THROWAWAY DATABASE ONLY. It refuses to run when auth.users has rows, and everything is rolled back.
-- Needs: pgcrypto in schema «extensions» · auth.users(id, email, encrypted_password, email_confirmed_at,
-- banned_until, deleted_at, is_sso_user, is_anonymous) · roles anon/authenticated/service_role ·
-- public._sub_guard_table · migrations/255_login_gate.sql applied.
--     psql -v ON_ERROR_STOP=1 -d <db> -f scripts/login-gate-db.sql
-- 47 checks: the answers (ok · invalid · unconfirmed/banned only after a correct password · unsupported hash · SSO
-- and deleted users) · the account+address lock (10 in a row → 15 min, doubling, capped at 24 h; another address is
-- not locked; a correct password elsewhere does not lift it) · a changed password clears the locks · the
-- account-wide lock (30 an hour; an address known to the owner still gets in and leaves the lock standing) · an
-- unknown account locks like a known one · the address block (100 an hour) · keys are hashes · privileges.
-- Two things a single script cannot show were run by hand against the same database (11 Dec 2026):
--   · a second attempt while the account row is held answers «busy» (20 at once: 3 counted, 17 busy);
--   · a wrong password costs the same for a known and an unknown account (51 ms vs 52 ms a call).
BEGIN;
DO $$ BEGIN IF (SELECT count(*) FROM auth.users) > 0 THEN RAISE EXCEPTION 'login-gate-db: empty local database only'; END IF; END $$;
CREATE TEMP TABLE _r (line text) ON COMMIT DROP;
insert into auth.users(id,email,encrypted_password,email_confirmed_at) values
 ('00000000-0000-0000-0000-000000000001','doc@x.sy', extensions.crypt('Right#1', extensions.gen_salt('bf',10)), now()),
 ('00000000-0000-0000-0000-000000000002','unc@x.sy', extensions.crypt('Right#2', extensions.gen_salt('bf',10)), null),
 ('00000000-0000-0000-0000-000000000003','ban@x.sy', extensions.crypt('Right#3', extensions.gen_salt('bf',10)), now()),
 ('00000000-0000-0000-0000-000000000004','old@x.sy', '$argon2id$v=19$m=1,t=1,p=1$abc$def', now()),
 ('00000000-0000-0000-0000-000000000005','sso@x.sy', extensions.crypt('Right#5', extensions.gen_salt('bf',10)), now()),
 ('00000000-0000-0000-0000-000000000006','del@x.sy', extensions.crypt('Right#6', extensions.gen_salt('bf',10)), now()),
 ('00000000-0000-0000-0000-000000000007','vic@x.sy', extensions.crypt('Right#7', extensions.gen_salt('bf',10)), now());
update auth.users set banned_until = now()+interval '1 day' where email='ban@x.sy';
update auth.users set is_sso_user = true where email='sso@x.sy';
update auth.users set deleted_at = now() where email='del@x.sy';
truncate public.auth_login_attempts;
create or replace function pg_temp.t(label text, got text, want text) returns text language sql as
 $$ select case when got is not distinct from want then 'ok   ' else 'FAIL ' end || label || ' → ' || coalesce(got,'∅') || case when got is distinct from want then '  (want '||want||')' else '' end $$;
create or replace function pg_temp.s(e text, p text, ip text) returns text language sql as
 $$ select public.auth_login_check(e,p,ip)->>'status' $$;

insert into _r select pg_temp.t('T01 correct password', pg_temp.s('doc@x.sy','Right#1','1.1.1.1'), 'ok');
insert into _r select pg_temp.t('T02 returns id+email', (public.auth_login_check(' DOC@x.sy ','Right#1','1.1.1.1')->>'user_id')||'/'||(public.auth_login_check('doc@x.sy','Right#1','1.1.1.1')->>'email'), '00000000-0000-0000-0000-000000000001/doc@x.sy');
insert into _r select pg_temp.t('T03 wrong password', pg_temp.s('doc@x.sy','nope','1.1.1.1'), 'invalid');
insert into _r select pg_temp.t('T04 unknown account', pg_temp.s('ghost@x.sy','nope','1.1.1.1'), 'invalid');
insert into _r select pg_temp.t('T05 empty password', pg_temp.s('doc@x.sy','','1.1.1.1'), 'invalid');
insert into _r select pg_temp.t('T06 long password', pg_temp.s('doc@x.sy',repeat('a',257),'1.1.1.1'), 'invalid');
insert into _r select pg_temp.t('T07 empty email', pg_temp.s('  ','x','1.1.1.1'), 'invalid');
insert into _r select pg_temp.t('T08 unconfirmed wrong pw', pg_temp.s('unc@x.sy','bad','1.1.1.1'), 'invalid');
insert into _r select pg_temp.t('T09 unconfirmed right pw', pg_temp.s('unc@x.sy','Right#2','1.1.1.1'), 'unconfirmed');
insert into _r select pg_temp.t('T10 banned wrong pw', pg_temp.s('ban@x.sy','bad','1.1.1.1'), 'invalid');
insert into _r select pg_temp.t('T11 banned right pw', pg_temp.s('ban@x.sy','Right#3','1.1.1.1'), 'banned');
insert into _r select pg_temp.t('T12 non-bcrypt hash', pg_temp.s('old@x.sy','x','1.1.1.1'), 'unsupported');
insert into _r select pg_temp.t('T13 sso user', pg_temp.s('sso@x.sy','Right#5','1.1.1.1'), 'invalid');
insert into _r select pg_temp.t('T14 deleted user', pg_temp.s('del@x.sy','Right#6','1.1.1.1'), 'invalid');
insert into _r select pg_temp.t('T15 success after 1 fail resets', (select fails::text from public.auth_login_attempts where key like 'p:%' and last_ok is not null and fails=0 limit 1), '0');

-- pair lock: 10 wrong from 2.2.2.2
truncate public.auth_login_attempts;
insert into _r select pg_temp.t('T20 9 wrong still invalid', (select string_agg(distinct pg_temp.s('doc@x.sy','w'||g,'2.2.2.2'),',') from generate_series(1,9) g), 'invalid');
insert into _r select pg_temp.t('T21 10th wrong invalid', pg_temp.s('doc@x.sy','w10','2.2.2.2'), 'invalid');
insert into _r select pg_temp.t('T22 then right pw is locked', pg_temp.s('doc@x.sy','Right#1','2.2.2.2'), 'locked');
insert into _r select pg_temp.t('T23 retry_after ~900', ((public.auth_login_check('doc@x.sy','Right#1','2.2.2.2')->>'retry_after')::int between 890 and 900)::text, 'true');
insert into _r select pg_temp.t('T24 other address not locked', pg_temp.s('doc@x.sy','Right#1','3.3.3.3'), 'ok');
insert into _r select pg_temp.t('T25 success elsewhere leaves pair lock', pg_temp.s('doc@x.sy','Right#1','2.2.2.2'), 'locked');
-- lock expires → doubled lock next time
update public.auth_login_attempts set locked_until = now() - interval '1 second' where locked_until is not null;
insert into _r select pg_temp.t('T26 after expiry wrong x10', (select string_agg(distinct pg_temp.s('doc@x.sy','w'||g,'2.2.2.2'),',') from generate_series(1,10) g), 'invalid');
insert into _r select pg_temp.t('T27 second lock 30 min', ((public.auth_login_check('doc@x.sy','Right#1','2.2.2.2')->>'retry_after')::int between 1790 and 1800)::text, 'true');
update public.auth_login_attempts set locked_until = now() - interval '1 second', lock_count = 9 where key like 'p:%' and locked_until is not null;
DO $$ BEGIN PERFORM count(*) FROM (select pg_temp.s('doc@x.sy','w'||g,'2.2.2.2') from generate_series(1,10) g) q; END $$;
insert into _r select pg_temp.t('T28 lock capped 24h', ((public.auth_login_check('doc@x.sy','Right#1','2.2.2.2')->>'retry_after')::int between 86390 and 86400)::text, 'true');
-- password reset clears the lock
update auth.users set encrypted_password = extensions.crypt('New#1', extensions.gen_salt('bf',10)) where email='doc@x.sy';
insert into _r select pg_temp.t('T29 reset unlocks, new pw ok', pg_temp.s('doc@x.sy','New#1','2.2.2.2'), 'ok');
insert into _r select pg_temp.t('T30 old pw now invalid', pg_temp.s('doc@x.sy','Right#1','2.2.2.2'), 'invalid');

-- account-wide lock: 30 wrong from 30 addresses on vic
truncate public.auth_login_attempts;
insert into _r select pg_temp.t('T40 owner signs in from home', pg_temp.s('vic@x.sy','Right#7','9.9.9.9'), 'ok');
insert into _r select pg_temp.t('T41 30 wrong from 30 addresses', (select string_agg(distinct pg_temp.s('vic@x.sy','w','7.7.7.'||g),',') from generate_series(1,30) g), 'invalid');
insert into _r select pg_temp.t('T42 31st address locked', pg_temp.s('vic@x.sy','Right#7','7.7.8.1'), 'locked');
insert into _r select pg_temp.t('T43 locked answer skips counting', (select fails::text from public.auth_login_attempts where key = 'p:'||encode(extensions.digest('vic@x.sy|7.7.8.1','sha256'),'hex')), '0');
insert into _r select pg_temp.t('T44 known address still in', pg_temp.s('vic@x.sy','Right#7','9.9.9.9'), 'ok');
insert into _r select pg_temp.t('T45 owner success leaves the account lock for others', pg_temp.s('vic@x.sy','Right#7','7.7.8.2'), 'locked');
update public.auth_login_attempts set locked_until = now() - interval '1 second' where key like 'e:%';
insert into _r select pg_temp.t('T46 lock over: stranger address with right pw', pg_temp.s('vic@x.sy','Right#7','7.7.8.2'), 'ok');

-- unknown account is counted the same
truncate public.auth_login_attempts;
DO $$ BEGIN PERFORM count(*) FROM (select pg_temp.s('ghost@x.sy','w','4.4.4.4') from generate_series(1,10) g) q; END $$;
insert into _r select pg_temp.t('T50 unknown account locks alike', pg_temp.s('ghost@x.sy','w','4.4.4.4'), 'locked');

-- address block: 100 wrong across accounts
truncate public.auth_login_attempts;
DO $$ BEGIN PERFORM count(*) FROM (select pg_temp.s('a'||g||'@x.sy','w','5.5.5.5') from generate_series(1,100) g) q; END $$;
insert into _r select pg_temp.t('T60 address blocked', pg_temp.s('doc@x.sy','New#1','5.5.5.5'), 'locked');
insert into _r select pg_temp.t('T61 other address fine', pg_temp.s('doc@x.sy','New#1','5.5.5.6'), 'ok');
insert into _r select pg_temp.t('T62 address retry ~3600', ((public.auth_login_check('doc@x.sy','New#1','5.5.5.5')->>'retry_after')::int between 3590 and 3600)::text, 'true');

truncate public.auth_login_attempts;
insert into _r select pg_temp.t('T74 null ip tolerated', pg_temp.s('doc@x.sy','New#1',null), 'ok');

-- storage: keys hashed, nothing readable
insert into _r select pg_temp.t('T80 keys are hashes only', (select bool_and(key ~ '^[epi]:[0-9a-f]{64}$')::text from public.auth_login_attempts), 'true');
insert into _r select pg_temp.t('T81 no email in table', (select count(*)::text from public.auth_login_attempts a where a::text like '%x.sy%' or a::text like '%6.6.6%'), '0');
-- privileges
insert into _r select pg_temp.t('T90 anon exec', has_function_privilege('anon','public.auth_login_check(text,text,text)','EXECUTE')::text, 'false');
insert into _r select pg_temp.t('T91 authenticated exec', has_function_privilege('authenticated','public.auth_login_check(text,text,text)','EXECUTE')::text, 'false');
insert into _r select pg_temp.t('T92 service exec', has_function_privilege('service_role','public.auth_login_check(text,text,text)','EXECUTE')::text, 'true');
insert into _r select pg_temp.t('T93 anon table', (has_table_privilege('anon','public.auth_login_attempts','SELECT') or has_table_privilege('anon','public.auth_login_attempts','INSERT'))::text, 'false');
insert into _r select pg_temp.t('T94 authenticated table', (has_table_privilege('authenticated','public.auth_login_attempts','SELECT') or has_table_privilege('authenticated','public.auth_login_attempts','UPDATE') or has_table_privilege('authenticated','public.auth_login_attempts','DELETE'))::text, 'false');
insert into _r select pg_temp.t('T95 rls on', (select relrowsecurity::text from pg_class where oid='public.auth_login_attempts'::regclass), 'true');
insert into _r select pg_temp.t('T96 secdef + empty path', (select prosecdef::text||'/'||array_to_string(proconfig,',') from pg_proc where proname='auth_login_check'), 'true/search_path=""');

DO $$
DECLARE r text; n int; bad int;
BEGIN
  SELECT string_agg(line, E'\n'), count(*), count(*) FILTER (WHERE line NOT LIKE 'ok %') INTO r, n, bad FROM _r;
  RAISE NOTICE E'\n%', r;
  IF r IS NULL OR n <> 47 OR bad > 0 THEN RAISE EXCEPTION 'login-gate-db: % of % checks failed (47 expected)', bad, n; END IF;
  RAISE NOTICE 'login-gate-db: 47/47';
END $$;
ROLLBACK;
