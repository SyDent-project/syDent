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
-- runs one single-value query as a role: the value as text, or the SQLSTATE
CREATE FUNCTION pg_temp.val(p_role text, p_uid text, q text) RETURNS text LANGUAGE plpgsql AS $$
DECLARE res text;
BEGIN
  PERFORM set_config('t.uid', p_uid, true);
  EXECUTE format('SET LOCAL ROLE %I', p_role);
  BEGIN EXECUTE q INTO res; EXCEPTION WHEN OTHERS THEN res := SQLSTATE; END;
  RESET ROLE; RETURN res;
END $$;
\set A '\'00000000-0000-0000-0000-00000000000a\''
\set B '\'00000000-0000-0000-0000-00000000000b\''
\set Z '\'00000000-0000-0000-0000-00000000000f\''
\set D '\'00000000-0000-0000-0000-00000000000d\''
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
-- (5) M302: the fifth WhatsApp template (sign-up request refused)
INSERT INTO r(ok, m) SELECT count(*) = 6 AND count(*) FILTER (WHERE code = 'wa_rejected' AND is_active AND sort_order = 50 AND channel = 'whatsapp') = 1, 'wa_rejected seeded once (applied twice) — six templates with M305' FROM notification_templates;
INSERT INTO r(ok, m) SELECT body = 'نصٌّ عدّله المشرف بعد أول تطبيق', 're-applying M302 keeps a body the admin edited' FROM notification_templates WHERE code = 'wa_rejected';
INSERT INTO r(ok, m) SELECT body = 'نصُّ الترحيب كما عدّله المشرف', 'the four existing templates are untouched' FROM notification_templates WHERE code = 'wa_welcome';
INSERT INTO r(ok, m) SELECT jsonb_array_length(variables) = 4 AND variables @> '[{"key":"name"},{"key":"reason"},{"key":"support_phone"},{"key":"support_email"}]'::jsonb, 'its variables: name, reason, support phone and email' FROM notification_templates WHERE code = 'wa_rejected';
INSERT INTO r(ok, m) SELECT pg_temp.go('service_role', '', format($q$UPDATE notification_templates SET title_ar = title_ar WHERE code = %L RETURNING code$q$, c)) = 'ok 1', 'the code check still accepts ' || c FROM unnest(ARRAY['wa_reminder','wa_welcome','wa_suspended','wa_renewed','wa_rejected','wa_incomplete']) c;
INSERT INTO r(ok, m) SELECT pg_temp.go('service_role', '', $q$INSERT INTO notification_templates (code, title_ar, body) VALUES ('wa_other', 'x', 'y')$q$) = '23514', 'and still refuses an unknown code';
-- (6) M303: the owner of a «new» request attaches the card photo from the pending page
INSERT INTO r(ok, m) SELECT prosecdef AND proconfig @> ARRAY['search_path=public'], 'signup_attach_card: definer rights, fixed search_path' FROM pg_proc WHERE proname = 'signup_attach_card';
INSERT INTO r(ok, m) SELECT pg_temp.val('anon', '', $q$SELECT public.signup_attach_card('00000000-0000-0000-0000-00000000000b/card-9.jpg')$q$) = '42501', 'a visitor cannot call it';
INSERT INTO r(ok, m) SELECT pg_temp.val('authenticated', '', $q$SELECT public.signup_attach_card('00000000-0000-0000-0000-00000000000b/card-9.jpg') ->> 'error'$q$) = 'not_signed_in', 'no account behind the call: refused';
INSERT INTO r(ok, m) SELECT pg_temp.val('authenticated', :B, $q$SELECT public.signup_attach_card('00000000-0000-0000-0000-00000000000b/card-9.jpg') ->> 'error'$q$) = 'no_file', 'a path with no photo behind it is refused';
INSERT INTO r(ok, m) SELECT pg_temp.go('authenticated', :B, $q$INSERT INTO storage.objects (bucket_id, name) VALUES ('syndicate-cards', '00000000-0000-0000-0000-00000000000b/card-9.jpg')$q$) = 'ok 1', 'B uploads the photo that was missing';
INSERT INTO r(ok, m) SELECT pg_temp.val('authenticated', :B, $q$SELECT public.signup_attach_card('00000000-0000-0000-0000-00000000000a/card-1.jpg') ->> 'error'$q$) = 'bad_path', 'another account''s photo cannot be attached';
INSERT INTO r(ok, m) SELECT pg_temp.val('authenticated', :B, format($q$SELECT public.signup_attach_card(%L) ->> 'error'$q$, v)) = 'bad_path', 'bad path refused: ' || coalesce(left(v, 40), 'NULL') FROM unnest(ARRAY[NULL, '', 'card-9.jpg', '00000000-0000-0000-0000-00000000000b', '00000000-0000-0000-0000-00000000000b/', '00000000-0000-0000-0000-00000000000b/' || repeat('x', 170)]) v;
INSERT INTO r(ok, m) SELECT pg_temp.go('authenticated', :B, $q$INSERT INTO storage.objects (bucket_id, name) VALUES ('payment-receipts', '00000000-0000-0000-0000-00000000000b/card-8.jpg')$q$) = 'ok 1', 'B has a file in the receipts bucket';
INSERT INTO r(ok, m) SELECT pg_temp.val('authenticated', :B, $q$SELECT public.signup_attach_card('00000000-0000-0000-0000-00000000000b/card-8.jpg') ->> 'error'$q$) = 'no_file', 'a file in another bucket does not count';
INSERT INTO r(ok, m) SELECT syndicate_card_path IS NULL, 'nothing was written by the refused calls' FROM trial_requests WHERE user_id = '00000000-0000-0000-0000-00000000000b';
INSERT INTO r(ok, m) SELECT pg_temp.val('authenticated', :B, $q$SELECT public.signup_attach_card('00000000-0000-0000-0000-00000000000b/card-9.jpg')::text$q$)::jsonb = '{"ok": true, "previous": null}'::jsonb, 'B attaches its photo: ok, nothing before it';
INSERT INTO r(ok, m) SELECT syndicate_card_path = '00000000-0000-0000-0000-00000000000b/card-9.jpg' AND status = 'new' AND name = 'ب', 'the request now carries the path, and nothing else changed' FROM trial_requests WHERE user_id = '00000000-0000-0000-0000-00000000000b';
INSERT INTO r(ok, m) SELECT pg_temp.val('authenticated', :A, $q$SELECT public.signup_attach_card('00000000-0000-0000-0000-00000000000a/card-7.jpg')::text$q$)::jsonb = '{"ok": true, "previous": "00000000-0000-0000-0000-00000000000a/card-1.jpg"}'::jsonb, 'A replaces its photo and is told which one to remove';
INSERT INTO r(ok, m) SELECT count(*) = 1 AND bool_and(syndicate_card_path = '00000000-0000-0000-0000-00000000000b/card-9.jpg'), 'A''s call touched A''s request only' FROM trial_requests WHERE user_id = '00000000-0000-0000-0000-00000000000b';
INSERT INTO storage.objects (bucket_id, name) VALUES ('syndicate-cards', '00000000-0000-0000-0000-00000000000d/card-1.jpg');   -- a photo that somehow sits in an accepted account's folder
INSERT INTO r(ok, m) SELECT pg_temp.val('authenticated', :D, $q$SELECT public.signup_attach_card('00000000-0000-0000-0000-00000000000d/card-1.jpg') ->> 'error'$q$) = 'not_pending', 'an accepted request is no longer the owner''s to change';
INSERT INTO r(ok, m) SELECT syndicate_card_path IS NULL, 'the accepted request is untouched' FROM trial_requests WHERE user_id = '00000000-0000-0000-0000-00000000000d';
INSERT INTO r(ok, m) SELECT pg_temp.val('authenticated', :Z, $q$SELECT public.signup_attach_card('00000000-0000-0000-0000-00000000000f/card-1.jpg') ->> 'error'$q$) = 'no_request', 'an account with no request: refused';
UPDATE trial_requests SET status = v.s FROM (VALUES ('rejected')) v(s) WHERE user_id = '00000000-0000-0000-0000-00000000000b';
INSERT INTO r(ok, m) SELECT pg_temp.val('authenticated', :B, $q$SELECT public.signup_attach_card('00000000-0000-0000-0000-00000000000b/card-9.jpg') ->> 'error'$q$) = 'not_pending', 'a rejected request: refused';
UPDATE trial_requests SET status = 'suspended' WHERE user_id = '00000000-0000-0000-0000-00000000000b';
INSERT INTO r(ok, m) SELECT pg_temp.val('authenticated', :B, $q$SELECT public.signup_attach_card('00000000-0000-0000-0000-00000000000b/card-9.jpg') ->> 'error'$q$) = 'not_pending', 'a suspended one too';
INSERT INTO r(ok, m) SELECT pg_temp.go('authenticated', :A, $q$UPDATE trial_requests SET syndicate_card_path = NULL, status = 'accepted' WHERE user_id = '00000000-0000-0000-0000-00000000000a' RETURNING id$q$) = 'ok 0', 'the account still cannot edit its request directly';
INSERT INTO r(ok, m) SELECT count(*) = 3, 'trial_requests keeps its three policies (no UPDATE policy for the owner)' FROM pg_policies WHERE schemaname = 'public' AND tablename = 'trial_requests';
-- (7) M304: the attached photo cannot be deleted by its owner; uploading is for accounts not reviewed yet
\set E '\'00000000-0000-0000-0000-00000000000e\''
INSERT INTO r(ok, m) SELECT count(*) = 2 AND bool_and(prosecdef AND proconfig @> ARRAY['search_path=public']), 'syncard_attached and syncard_room_ok: definer rights, fixed search_path' FROM pg_proc WHERE proname IN ('syncard_attached', 'syncard_room_ok');
INSERT INTO r(ok, m) SELECT count(*) = 5, 'still five storage policies for the bucket' FROM pg_policies WHERE schemaname = 'storage' AND policyname LIKE 'p_syncards_%';
INSERT INTO r(ok, m) SELECT pg_temp.val('anon', '', $q$SELECT public.syncard_attached('00000000-0000-0000-0000-00000000000a/card-7.jpg')$q$) = '42501', 'a visitor cannot call syncard_attached';
INSERT INTO r(ok, m) SELECT pg_temp.val('authenticated', :A, $q$SELECT public.syncard_attached('00000000-0000-0000-0000-00000000000a/card-7.jpg')$q$) = 'true', 'A: the attached photo is known as attached';
INSERT INTO r(ok, m) SELECT pg_temp.val('authenticated', :A, $q$SELECT public.syncard_attached('00000000-0000-0000-0000-00000000000a/card-1.jpg')$q$) = 'false', 'A: the previous photo is not';
INSERT INTO r(ok, m) SELECT pg_temp.val('authenticated', :A, $q$SELECT public.syncard_attached('00000000-0000-0000-0000-00000000000b/card-9.jpg')$q$) = 'false', 'A learns nothing about B''s attached photo';
INSERT INTO r(ok, m) SELECT pg_temp.go('authenticated', :A, $q$DELETE FROM storage.objects WHERE bucket_id = 'syndicate-cards' AND name = '00000000-0000-0000-0000-00000000000a/card-7.jpg'$q$) = 'ok 0', 'A cannot delete the photo attached to its request';
INSERT INTO r(ok, m) SELECT pg_temp.go('authenticated', :A, $q$DELETE FROM storage.objects WHERE bucket_id = 'syndicate-cards' AND name = '00000000-0000-0000-0000-00000000000a/card-1.jpg'$q$) = 'ok 1', 'A deletes the previous photo (replacement cleanup)';
INSERT INTO r(ok, m) SELECT pg_temp.go('authenticated', :A, $q$DELETE FROM storage.objects WHERE bucket_id = 'syndicate-cards' AND name LIKE '00000000-0000-0000-0000-00000000000a/%'$q$) = 'ok 3', 'a sweep of the whole folder removes the strays and leaves the attached one';
INSERT INTO r(ok, m) SELECT count(*) = 1 AND bool_and(name = '00000000-0000-0000-0000-00000000000a/card-7.jpg'), 'the attached photo is still there' FROM storage.objects WHERE bucket_id = 'syndicate-cards' AND name LIKE '00000000-0000-0000-0000-00000000000a/%';
INSERT INTO r(ok, m) SELECT pg_temp.go('authenticated', :A, $q$INSERT INTO storage.objects (bucket_id, name) VALUES ('syndicate-cards', '00000000-0000-0000-0000-00000000000a/card-8.jpg')$q$) = 'ok 1', 'A (still new) uploads a clearer photo';
INSERT INTO r(ok, m) SELECT pg_temp.val('authenticated', :A, $q$SELECT public.signup_attach_card('00000000-0000-0000-0000-00000000000a/card-8.jpg') ->> 'previous'$q$) = '00000000-0000-0000-0000-00000000000a/card-7.jpg', 'and attaches it';
INSERT INTO r(ok, m) SELECT pg_temp.go('authenticated', :A, $q$DELETE FROM storage.objects WHERE bucket_id = 'syndicate-cards' AND name = '00000000-0000-0000-0000-00000000000a/card-8.jpg'$q$) = 'ok 0', 'now the new one is protected';
INSERT INTO r(ok, m) SELECT pg_temp.go('authenticated', :A, $q$DELETE FROM storage.objects WHERE bucket_id = 'syndicate-cards' AND name = '00000000-0000-0000-0000-00000000000a/card-7.jpg'$q$) = 'ok 1', 'and the one it replaced can go';
INSERT INTO r(ok, m) SELECT pg_temp.go('authenticated', :B, $q$INSERT INTO storage.objects (bucket_id, name) VALUES ('syndicate-cards', '00000000-0000-0000-0000-00000000000b/card-10.jpg')$q$) = '42501', 'a suspended account uploads nothing';
UPDATE trial_requests SET status = 'rejected', syndicate_card_path = NULL WHERE user_id = '00000000-0000-0000-0000-00000000000b';   -- as the admin''s reject does
INSERT INTO r(ok, m) SELECT pg_temp.go('authenticated', :B, $q$INSERT INTO storage.objects (bucket_id, name) VALUES ('syndicate-cards', '00000000-0000-0000-0000-00000000000b/card-10.jpg')$q$) = '42501', 'a rejected account uploads nothing (its photos were removed — owner decision 3)';
INSERT INTO r(ok, m) SELECT pg_temp.go('authenticated', :B, $q$DELETE FROM storage.objects WHERE bucket_id = 'syndicate-cards' AND name = '00000000-0000-0000-0000-00000000000b/card-9.jpg'$q$) = 'ok 1', 'a rejected account can still remove what is left in its folder';
INSERT INTO r(ok, m) SELECT pg_temp.go('authenticated', :D, $q$INSERT INTO storage.objects (bucket_id, name) VALUES ('syndicate-cards', '00000000-0000-0000-0000-00000000000d/card-2.jpg')$q$) = '42501', 'an accepted account uploads nothing';
INSERT INTO r(ok, m) SELECT pg_temp.go('authenticated', :Z, $q$INSERT INTO storage.objects (bucket_id, name) VALUES ('syndicate-cards', '00000000-0000-0000-0000-00000000000f/card-1.jpg')$q$) = 'ok 1', 'an account with no request yet uploads (the moment of sign-up, before the request row)';
INSERT INTO r(ok, m) SELECT pg_temp.go('authenticated', :E, $q$INSERT INTO storage.objects (bucket_id, name) VALUES ('syndicate-cards', '00000000-0000-0000-0000-00000000000e/card-1.jpg')$q$) = '42501', 'a token whose account no longer exists uploads nothing';
INSERT INTO r(ok, m) SELECT pg_temp.go('authenticated', :Z, $q$DELETE FROM storage.objects WHERE bucket_id = 'syndicate-cards' AND name = '00000000-0000-0000-0000-00000000000a/card-8.jpg'$q$) = 'ok 1', 'the platform admin still deletes an attached photo (reject · delete account)';
INSERT INTO r(ok, m) SELECT pg_temp.go('authenticated', :A, $q$INSERT INTO storage.objects (bucket_id, name) VALUES ('payment-receipts', '00000000-0000-0000-0000-00000000000a/r2.jpg')$q$) = 'ok 1', 'receipts: untouched by M304';
-- (8) M305: the sixth WhatsApp template (ask the owner of an incomplete request to complete it)
INSERT INTO r(ok, m) SELECT count(*) = 1 AND bool_and(is_active AND sort_order = 45 AND channel = 'whatsapp' AND title_ar = 'طلب استكمال بيانات التسجيل'), 'wa_incomplete seeded once (applied twice), before wa_rejected' FROM notification_templates WHERE code = 'wa_incomplete';
INSERT INTO r(ok, m) SELECT body = 'نصُّ الاستكمال كما عدّله المشرف', 're-applying M305 keeps a body the admin edited' FROM notification_templates WHERE code = 'wa_incomplete';
INSERT INTO r(ok, m) SELECT jsonb_array_length(variables) = 6 AND variables @> '[{"key":"name"},{"key":"missing"},{"key":"login_url"},{"key":"other_missing"},{"key":"support_phone"},{"key":"support_email"}]'::jsonb, 'M306: six variables, with other_missing' FROM _m306;
INSERT INTO r(ok, m) SELECT body LIKE '%✍️ {other_missing}: أرسلها بالرد%' AND body NOT LIKE '%أي بيانات أخرى%' AND body LIKE '%{login_url}%' AND body LIKE '%{missing}%', 'M306: the untouched M305 seed became the two-conditional-lines body' FROM _m306;
INSERT INTO r(ok, m) SELECT body = 'نصٌّ عدّله المشرف بعد أول تطبيق', 'M306 touches no other template' FROM notification_templates WHERE code = 'wa_rejected';
INSERT INTO r(ok, m) SELECT body = 'نصٌّ عدّله المشرف بعد أول تطبيق', 'M305 leaves the reject template as the admin edited it' FROM notification_templates WHERE code = 'wa_rejected';
INSERT INTO r(ok, m) SELECT pg_temp.go('service_role', '', $q$INSERT INTO notification_templates (code, title_ar, body) VALUES ('wa_other2', 'x', 'y')$q$) = '23514', 'an unknown code is still refused after M305';
SELECT 'FAIL ' || m FROM r WHERE ok IS NOT TRUE ORDER BY n;
SELECT count(*) FILTER (WHERE ok) || '/' || count(*) FROM r;
