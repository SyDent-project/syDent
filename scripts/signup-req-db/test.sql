\set QUIET 1
CREATE TEMP TABLE r(n int GENERATED ALWAYS AS IDENTITY, ok boolean, m text);
GRANT ALL ON r TO PUBLIC;
-- runs one statement as a role: 'ok N' (rows touched or returned) or the SQLSTATE
CREATE FUNCTION pg_temp.go(p_role text, p_uid text, q text) RETURNS text LANGUAGE plpgsql AS $$
DECLARE c int; res text;
BEGIN
  PERFORM set_config('t.uid', p_uid, true);
  EXECUTE format('SET LOCAL ROLE %I', p_role);
  BEGIN EXECUTE q; GET DIAGNOSTICS c = ROW_COUNT; res := 'ok ' || c; EXCEPTION WHEN OTHERS THEN res := SQLSTATE; END;
  RESET ROLE; RETURN res;
END $$;
\set A '\'00000000-0000-0000-0000-00000000000a\''
\set B '\'00000000-0000-0000-0000-00000000000b\''
\set Z '\'00000000-0000-0000-0000-00000000000f\''
-- (1) the three settings
INSERT INTO r(ok, m) SELECT count(*) = 3 AND bool_and(value = 'required'), 'three keys, all required by default' FROM platform_settings WHERE left(key, 11) = 'signup_req_';
INSERT INTO r(ok, m) SELECT count(*) = 4, 'platform_settings still has four policies' FROM pg_policies WHERE schemaname = 'public' AND tablename = 'platform_settings';
INSERT INTO r(ok, m) SELECT pg_temp.go('anon', '', 'SELECT * FROM platform_settings') = 'ok 5', 'a visitor reads support contact + the three keys, nothing else';
INSERT INTO r(ok, m) SELECT pg_temp.go('anon', '', $q$SELECT * FROM platform_settings WHERE key IN ('payment_instructions_ar','shamcash_account','platform_name','usd_report_rate')$q$) = 'ok 0', 'a visitor still sees no payment or internal setting';
INSERT INTO r(ok, m) SELECT pg_temp.go('authenticated', :A, 'SELECT * FROM platform_settings') = 'ok 7', 'a signed-in account reads its four keys + the three';
INSERT INTO r(ok, m) SELECT pg_temp.go('authenticated', :A, $q$SELECT * FROM platform_settings WHERE key = 'shamcash_account'$q$) = 'ok 1', 'the clinic still reads the Sham Cash account (M168)';
INSERT INTO r(ok, m) SELECT pg_temp.go('authenticated', :A, $q$UPDATE platform_settings SET value = 'hidden' WHERE key = 'signup_req_card' RETURNING key$q$) = 'ok 0', 'an account cannot change the requirements';
INSERT INTO r(ok, m) SELECT pg_temp.go('anon', '', $q$UPDATE platform_settings SET value = 'hidden' WHERE key = 'signup_req_card' RETURNING key$q$) = 'ok 0', 'nor can a visitor';
INSERT INTO r(ok, m) SELECT pg_temp.go('authenticated', :Z, format($q$UPDATE platform_settings SET value = %L WHERE key = 'signup_req_card' RETURNING key$q$, v)) = 'ok 1', 'the admin sets: ' || v FROM unnest(ARRAY['optional', 'hidden', 'required']) v;
INSERT INTO r(ok, m) SELECT pg_temp.go('authenticated', :Z, format($q$UPDATE platform_settings SET value = %L WHERE key = 'signup_req_card'$q$, v)) = '23514', 'a value outside the three is refused: ' || quote_literal(v) FROM unnest(ARRAY['', 'yes', 'Required', 'off']) v;
INSERT INTO r(ok, m) SELECT pg_temp.go('authenticated', :Z, $q$UPDATE platform_settings SET value = 'anything at all' WHERE key = 'platform_name' RETURNING key$q$) = 'ok 1', 'other settings keep their free text';
-- (2) the card path on the sign-up request
INSERT INTO r(ok, m) SELECT pg_temp.go('authenticated', :A, $q$INSERT INTO trial_requests (name, status, user_id, syndicate_no, syndicate_card_path) VALUES ('أ', 'new', '00000000-0000-0000-0000-00000000000a', '12345', '00000000-0000-0000-0000-00000000000b/card-1.jpg')$q$) = '23514', 'a request cannot point at another account''s card';
INSERT INTO r(ok, m) SELECT pg_temp.go('authenticated', :A, $q$INSERT INTO trial_requests (name, status, user_id, syndicate_card_path) VALUES ('أ', 'new', '00000000-0000-0000-0000-00000000000a', 'card-1.jpg')$q$) = '23514', 'nor at a path outside any folder';
INSERT INTO r(ok, m) SELECT pg_temp.go('authenticated', :A, format($q$INSERT INTO trial_requests (name, status, user_id, syndicate_card_path) VALUES ('أ', 'new', '00000000-0000-0000-0000-00000000000a', %L)$q$, '00000000-0000-0000-0000-00000000000a/' || repeat('x', 170))) = '23514', 'nor carry a path longer than 200';
INSERT INTO r(ok, m) SELECT pg_temp.go('authenticated', :A, $q$INSERT INTO trial_requests (name, status, user_id, syndicate_no, syndicate_card_path) VALUES ('أ', 'new', '00000000-0000-0000-0000-00000000000a', '12345', '00000000-0000-0000-0000-00000000000a/card-1.jpg')$q$) = 'ok 1', 'its own folder is accepted';
INSERT INTO r(ok, m) SELECT pg_temp.go('authenticated', :B, $q$INSERT INTO trial_requests (name, status, user_id) VALUES ('ب', 'new', '00000000-0000-0000-0000-00000000000b')$q$) = 'ok 1', 'a request without a card is still accepted (optional or hidden)';
INSERT INTO r(ok, m) SELECT syndicate_card_path IS NULL, 'accounts from before M301 are untouched' FROM trial_requests WHERE user_id = '00000000-0000-0000-0000-00000000000d';
INSERT INTO r(ok, m) SELECT pg_temp.go('authenticated', :A, $q$UPDATE trial_requests SET syndicate_card_path = NULL WHERE user_id = '00000000-0000-0000-0000-00000000000a' RETURNING id$q$) = 'ok 0', 'the account cannot edit its request afterwards';
-- (3) the private bucket
INSERT INTO r(ok, m) SELECT public = false AND file_size_limit = 5242880 AND allowed_mime_types = ARRAY['image/jpeg','image/png','image/webp','image/heic','image/heif'], 'private bucket, 5MB, images only' FROM storage.buckets WHERE id = 'syndicate-cards';
INSERT INTO r(ok, m) SELECT pg_temp.go('authenticated', :A, format($q$INSERT INTO storage.objects (bucket_id, name) VALUES ('syndicate-cards', '00000000-0000-0000-0000-00000000000a/card-%s.jpg')$q$, i)) = 'ok 1', 'own folder: photo ' || i FROM generate_series(1, 5) i;
INSERT INTO r(ok, m) SELECT pg_temp.go('authenticated', :A, $q$INSERT INTO storage.objects (bucket_id, name) VALUES ('syndicate-cards', '00000000-0000-0000-0000-00000000000a/card-6.jpg')$q$) = '42501', 'a sixth photo is refused';
INSERT INTO r(ok, m) SELECT pg_temp.go('authenticated', :B, $q$INSERT INTO storage.objects (bucket_id, name) VALUES ('syndicate-cards', '00000000-0000-0000-0000-00000000000b/card-1.jpg')$q$) = 'ok 1', 'the cap is per account, not for the bucket';
INSERT INTO r(ok, m) SELECT pg_temp.go('authenticated', :B, $q$INSERT INTO storage.objects (bucket_id, name) VALUES ('syndicate-cards', '00000000-0000-0000-0000-00000000000a/x.jpg')$q$) = '42501', 'no upload into another account''s folder';
INSERT INTO r(ok, m) SELECT pg_temp.go('authenticated', :B, $q$INSERT INTO storage.objects (bucket_id, name) VALUES ('syndicate-cards', 'x.jpg')$q$) = '42501', 'no upload outside a folder';
INSERT INTO r(ok, m) SELECT pg_temp.go('authenticated', :A, $q$SELECT * FROM storage.objects WHERE bucket_id = 'syndicate-cards'$q$) = 'ok 5', 'the account sees its own photos';
INSERT INTO r(ok, m) SELECT pg_temp.go('authenticated', :B, $q$SELECT * FROM storage.objects WHERE bucket_id = 'syndicate-cards'$q$) = 'ok 1', 'and none of another account''s';
INSERT INTO r(ok, m) SELECT pg_temp.go('authenticated', :B, $q$DELETE FROM storage.objects WHERE bucket_id = 'syndicate-cards' AND name LIKE '00000000-0000-0000-0000-00000000000a/%'$q$) = 'ok 0', 'nor can it delete them';
INSERT INTO r(ok, m) SELECT pg_temp.go('anon', '', $q$SELECT * FROM storage.objects WHERE bucket_id = 'syndicate-cards'$q$) = 'ok 0', 'a visitor sees nothing';
INSERT INTO r(ok, m) SELECT pg_temp.go('anon', '', $q$INSERT INTO storage.objects (bucket_id, name) VALUES ('syndicate-cards', '00000000-0000-0000-0000-00000000000a/v.jpg')$q$) = '42501', 'a visitor uploads nothing';
INSERT INTO r(ok, m) SELECT pg_temp.go('anon', '', 'SELECT public.syncard_room_ok()') = '42501', 'a visitor cannot call the cap function';
INSERT INTO r(ok, m) SELECT pg_temp.go('authenticated', :A, $q$DELETE FROM storage.objects WHERE bucket_id = 'syndicate-cards' AND name = '00000000-0000-0000-0000-00000000000a/card-5.jpg'$q$) = 'ok 1', 'the account removes one of its photos (failed sign-up cleanup)';
INSERT INTO r(ok, m) SELECT pg_temp.go('authenticated', :A, $q$INSERT INTO storage.objects (bucket_id, name) VALUES ('syndicate-cards', '00000000-0000-0000-0000-00000000000a/card-7.jpg')$q$) = 'ok 1', 'which makes room for a new one';
INSERT INTO r(ok, m) SELECT pg_temp.go('authenticated', :Z, $q$SELECT * FROM storage.objects WHERE bucket_id = 'syndicate-cards'$q$) = 'ok 6', 'the platform admin sees every card';
INSERT INTO r(ok, m) SELECT pg_temp.go('authenticated', :Z, $q$DELETE FROM storage.objects WHERE bucket_id = 'syndicate-cards' AND name LIKE '00000000-0000-0000-0000-00000000000b/%'$q$) = 'ok 1', 'and can delete one (a rejected request)';
-- (4) the neighbour bucket is as it was
INSERT INTO r(ok, m) SELECT pg_temp.go('authenticated', :A, $q$INSERT INTO storage.objects (bucket_id, name) VALUES ('payment-receipts', '00000000-0000-0000-0000-00000000000a/r.jpg')$q$) = 'ok 1', 'receipts: own folder still works';
INSERT INTO r(ok, m) SELECT pg_temp.go('authenticated', :Z, $q$SELECT * FROM storage.objects WHERE bucket_id = 'payment-receipts'$q$) = 'ok 0', 'receipts: M301 opened nothing there for the admin';
INSERT INTO r(ok, m) SELECT pg_temp.go('authenticated', :Z, $q$DELETE FROM storage.objects WHERE bucket_id = 'payment-receipts'$q$) = 'ok 0', 'receipts: nor any deletion';
INSERT INTO r(ok, m) SELECT count(*) = 5, 'five storage policies for the bucket' FROM pg_policies WHERE schemaname = 'storage' AND policyname LIKE 'p_syncards_%';
SELECT 'FAIL ' || m FROM r WHERE ok IS NOT TRUE ORDER BY n;
SELECT count(*) FILTER (WHERE ok) || '/' || count(*) FROM r;
