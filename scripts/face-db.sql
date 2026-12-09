-- ════════════════════════════════════════════════════════════════════════════
-- SyDent — scripts/face-db.sql · behaviour test of M243 (face map: injection points on the session)
-- ════════════════════════════════════════════════════════════════════════════
-- LOCAL THROWAWAY DATABASE ONLY (see scripts/lab-stages-db.sql for how to build it). It refuses to run when
-- `patients` has rows, and everything is rolled back.
--     psql -v ON_ERROR_STOP=1 -d <db> -f scripts/face-db.sql
-- 44 checks: the shape function (valid · every way a point can be wrong) · the session constraint (no tooth / surface /
-- quadrant / arch / unit, completed or planned only) · the treatment tag (unit only on a «mouth» treatment, per-unit
-- price only with a unit) · the clinic switch default · money untouched · delete · RLS (owner · other tenant · anon).
BEGIN;
DO $$ BEGIN IF (SELECT count(*) FROM public.patients) > 0 THEN RAISE EXCEPTION 'face-db: empty local database only'; END IF; END $$;
INSERT INTO auth.users(id,email) VALUES ('00000000-0000-0000-0000-0000000000d1','d1@x'),('00000000-0000-0000-0000-0000000000d2','d2@x') ON CONFLICT DO NOTHING;
INSERT INTO public.platform_admins(user_id) VALUES ('00000000-0000-0000-0000-0000000000d1'),('00000000-0000-0000-0000-0000000000d2');
SELECT set_config('request.jwt.claim.sub','00000000-0000-0000-0000-0000000000d1',true);

DO $t$
DECLARE d uuid := '00000000-0000-0000-0000-0000000000d1'; d2 uuid := '00000000-0000-0000-0000-0000000000d2';
  p uuid := '00000000-0000-0000-0000-00000000fa01'; px uuid := '00000000-0000-0000-0000-00000000fa02';
  ok jsonb := '[{"z":"forehead","s":"M","x":50,"y":20,"a":12,"u":"u"},{"z":"crow","s":"R","x":22.5,"y":44.5,"a":4.5,"u":"u"}]'::jsonb;
  s1 uuid := '00000000-0000-0000-0000-0000000fa511'; r text := ''; big jsonb; t0 numeric;
  -- runs a statement and says whether the database refused it with a CHECK violation
  f text;
BEGIN
  INSERT INTO public.patients (id, doctor_id, name) VALUES (p, d, 'P'), (px, d2, 'PX');

  -- the shape function
  r := r || ' f1=' || public.face_points_ok(ok);
  r := r || ' f2=' || (NOT public.face_points_ok(NULL));
  r := r || ' f3=' || (NOT public.face_points_ok('[]'::jsonb));
  r := r || ' f4=' || (NOT public.face_points_ok('{"z":"forehead"}'::jsonb));
  r := r || ' f5=' || (NOT public.face_points_ok('[{"z":"forehead","s":"M","x":50,"y":20,"a":0,"u":"u"}]'::jsonb));
  r := r || ' f6=' || (NOT public.face_points_ok('[{"z":"forehead","s":"M","x":50,"y":20,"a":1000,"u":"u"}]'::jsonb));
  r := r || ' f7=' || (NOT public.face_points_ok('[{"z":"forehead","s":"X","x":50,"y":20,"a":1,"u":"u"}]'::jsonb));
  r := r || ' f8=' || (NOT public.face_points_ok('[{"z":"Fore head","s":"M","x":50,"y":20,"a":1,"u":"u"}]'::jsonb));
  r := r || ' f9=' || (NOT public.face_points_ok('[{"z":"forehead","s":"M","x":101,"y":20,"a":1,"u":"u"}]'::jsonb));
  r := r || ' f10=' || (NOT public.face_points_ok('[{"z":"forehead","s":"M","x":50,"y":-1,"a":1,"u":"u"}]'::jsonb));
  r := r || ' f11=' || (NOT public.face_points_ok('[{"z":"forehead","s":"M","x":50,"y":20,"a":1,"u":"cc"}]'::jsonb));
  r := r || ' f12=' || (NOT public.face_points_ok('[{"z":"forehead","s":"M","x":"50","y":20,"a":1,"u":"u"}]'::jsonb));
  r := r || ' f13=' || (NOT public.face_points_ok('[{"z":"forehead","s":"M","x":50,"y":20,"a":"1","u":"u"}]'::jsonb));
  r := r || ' f14=' || (NOT public.face_points_ok('[{"z":"forehead","s":"M","x":50,"y":20,"a":1}]'::jsonb));
  r := r || ' f15=' || (NOT public.face_points_ok('[{"z":"forehead","s":"M","x":50,"y":20,"a":1,"u":"u","note":"x"}]'::jsonb));
  r := r || ' f16=' || (NOT public.face_points_ok('[{"z":"forehead","s":"M","x":50,"y":20,"a":1,"u":"u"},{"z":"chin","s":"M","x":50,"y":80,"a":1,"u":"ml"}]'::jsonb));
  r := r || ' f17=' || (NOT public.face_points_ok('[1]'::jsonb));
  r := r || ' f18=' || public.face_points_ok('[{"z":"free","s":"L","x":0,"y":100,"a":999.99,"u":"ml"}]'::jsonb);
  SELECT jsonb_agg(jsonb_build_object('z','free','s','L','x',10,'y',10,'a',1,'u','u')) INTO big FROM generate_series(1,120);
  r := r || ' f19=' || public.face_points_ok(big);
  r := r || ' f20=' || (NOT public.face_points_ok(big || '[{"z":"free","s":"L","x":10,"y":10,"a":1,"u":"u"}]'::jsonb));

  -- the session constraint
  INSERT INTO public.ledger_sessions (id, doctor_id, patient_id, type, treatment_key, cost, currency, status, date, face_points)
    VALUES (s1, d, p, 'بوتوكس', 'face-botox', 150, 'USD', 'completed', current_date, ok);
  r := r || ' s1=' || ((SELECT jsonb_array_length(face_points) FROM public.ledger_sessions WHERE id = s1) = 2);
  INSERT INTO public.ledger_sessions (doctor_id, patient_id, type, cost, currency, status, date, face_points) VALUES (d, p, 'فيلر', 0, 'USD', 'planned', current_date, ok);
  r := r || ' s2=true';
  FOREACH f IN ARRAY ARRAY[
    $q$INSERT INTO public.ledger_sessions (doctor_id, patient_id, type, cost, currency, status, date, tooth_num, face_points) VALUES ('%1$s','%2$s','x',0,'USD','completed',current_date,'16','%3$s')$q$,
    $q$INSERT INTO public.ledger_sessions (doctor_id, patient_id, type, cost, currency, status, date, arch, face_points) VALUES ('%1$s','%2$s','x',0,'USD','completed',current_date,'U','%3$s')$q$,
    $q$INSERT INTO public.ledger_sessions (doctor_id, patient_id, type, cost, currency, status, date, quadrant, face_points) VALUES ('%1$s','%2$s','x',0,'USD','completed',current_date,'UR','%3$s')$q$,
    $q$INSERT INTO public.ledger_sessions (doctor_id, patient_id, type, cost, currency, status, date, face_points) VALUES ('%1$s','%2$s','x',0,'USD','existing_other',current_date,'%3$s')$q$,
    $q$INSERT INTO public.ledger_sessions (doctor_id, patient_id, type, cost, currency, status, date, face_points) VALUES ('%1$s','%2$s','x',0,'USD','completed',current_date,'[]')$q$,
    $q$UPDATE public.ledger_sessions SET tooth_num = '16' WHERE id = '00000000-0000-0000-0000-0000000fa511'$q$,
    $q$UPDATE public.ledger_sessions SET face_points = '[{"z":"forehead","s":"M","x":50,"y":20,"a":0,"u":"u"}]' WHERE id = '00000000-0000-0000-0000-0000000fa511'$q$
  ] LOOP
    BEGIN
      EXECUTE format(f, d, p, ok);
      r := r || ' c=false';
    EXCEPTION WHEN check_violation THEN r := r || ' c=true';
    END;
  END LOOP;
  -- an ordinary session is untouched, and the points never enter the money
  INSERT INTO public.ledger_sessions (doctor_id, patient_id, type, cost, currency, status, date, tooth_num) VALUES (d, p, 'حشوة', 40, 'USD', 'completed', current_date, '16');
  SELECT COALESCE(sum(cost), 0) INTO t0 FROM public.ledger_sessions WHERE patient_id = p;
  r := r || ' m1=' || (t0 = 190);
  UPDATE public.ledger_sessions SET face_points = NULL WHERE id = s1;   -- clearing the points is always allowed
  r := r || ' m2=' || ((SELECT face_points IS NULL AND cost = 150 FROM public.ledger_sessions WHERE id = s1));
  UPDATE public.ledger_sessions SET face_points = ok WHERE id = s1;

  -- the treatment tag
  INSERT INTO public.treatments (doctor_id, treatment_key, name, target_part, category, currency, face_unit, face_per_unit) VALUES (d, 'face-botox', 'بوتوكس', 'mouth', 'facial', 'USD', 'u', true);
  r := r || ' t1=true';
  r := r || ' t2=' || ((SELECT face_unit IS NULL AND face_per_unit = false FROM public.treatments WHERE doctor_id = d AND treatment_key <> 'face-botox' LIMIT 1));
  FOREACH f IN ARRAY ARRAY[
    $q$INSERT INTO public.treatments (doctor_id, treatment_key, name, target_part, category, currency, face_unit) VALUES ('%1$s','bad1','x','crown','facial','USD','u')$q$,
    $q$INSERT INTO public.treatments (doctor_id, treatment_key, name, target_part, category, currency, face_unit) VALUES ('%1$s','bad2','x','mouth','facial','USD','cc')$q$,
    $q$INSERT INTO public.treatments (doctor_id, treatment_key, name, target_part, category, currency, face_per_unit) VALUES ('%1$s','bad3','x','mouth','facial','USD',true)$q$,
    $q$UPDATE public.treatments SET target_part = 'arch' WHERE doctor_id = '%1$s' AND treatment_key = 'face-botox'$q$
  ] LOOP
    BEGIN
      EXECUTE format(f, d);
      r := r || ' t=false';
    EXCEPTION WHEN check_violation THEN r := r || ' t=true';
    END;
  END LOOP;

  -- M244: the re-injection reminder — 1..36 months, off unless set
  r := r || ' m1=' || ((SELECT recall_months IS NULL FROM public.treatments WHERE doctor_id = d AND treatment_key = 'face-botox'));
  UPDATE public.treatments SET recall_months = 4 WHERE doctor_id = d AND treatment_key = 'face-botox';
  r := r || ' m2=' || ((SELECT recall_months = 4 FROM public.treatments WHERE doctor_id = d AND treatment_key = 'face-botox'));
  FOREACH f IN ARRAY ARRAY[
    $q$UPDATE public.treatments SET recall_months = 0 WHERE doctor_id = '%1$s' AND treatment_key = 'face-botox'$q$,
    $q$UPDATE public.treatments SET recall_months = 37 WHERE doctor_id = '%1$s' AND treatment_key = 'face-botox'$q$
  ] LOOP
    BEGIN
      EXECUTE format(f, d);
      r := r || ' m=false';
    EXCEPTION WHEN check_violation THEN r := r || ' m=true';
    END;
  END LOOP;

  -- the clinic switch: off unless the clinic turns it on
  INSERT INTO public.clinic_settings (owner_id) VALUES (d) ON CONFLICT DO NOTHING;
  r := r || ' k1=' || ((SELECT facial_enabled = false FROM public.clinic_settings WHERE owner_id = d));

  -- M246: the photo the points were plotted on · before/after photos · the portal read
  DECLARE doc uuid := '00000000-0000-0000-0000-0000000fa5d1'; doc2 uuid := '00000000-0000-0000-0000-0000000fa5d2'; tok text := repeat('a', 64); j jsonb; tooth uuid; opened boolean;
  BEGIN
    INSERT INTO public.patient_documents (id, owner_id, patient_id, storage_path, file_name, mime_type, category) VALUES (doc, d, p, d::text || '/' || p::text || '/a.jpg', 'a.jpg', 'image/jpeg', 'clinical_photo');
    INSERT INTO public.patient_documents (id, owner_id, patient_id, storage_path, file_name, mime_type, category) VALUES (doc2, d, p, d::text || '/' || p::text || '/x.jpg', 'x.jpg', 'image/jpeg', 'xray');
    UPDATE public.ledger_sessions SET face_photo_id = doc WHERE id = s1;
    r := r || ' p1=' || ((SELECT face_photo_id = doc FROM public.ledger_sessions WHERE id = s1));
    SELECT id INTO tooth FROM public.ledger_sessions WHERE patient_id = p AND tooth_num = '16' LIMIT 1;
    FOREACH f IN ARRAY ARRAY[
      format($q$UPDATE public.ledger_sessions SET face_photo_id = '%s' WHERE id = '%s'$q$, doc, tooth),
      format($q$UPDATE public.patient_documents SET face_phase = 'during' WHERE id = '%s'$q$, doc),
      format($q$UPDATE public.patient_documents SET face_phase = 'before' WHERE id = '%s'$q$, doc2)
    ] LOOP
      BEGIN EXECUTE f; r := r || ' p=false'; EXCEPTION WHEN check_violation THEN r := r || ' p=true'; END;
    END LOOP;
    UPDATE public.patient_documents SET face_phase = 'before', session_id = s1 WHERE id = doc;
    r := r || ' p2=' || ((SELECT face_phase = 'before' FROM public.patient_documents WHERE id = doc));
    -- the portal read: closed until the clinic turns it on; then this patient's completed sessions only — no money
    INSERT INTO public.patient_portals (owner_id, patient_id, token) VALUES (d, p, tok);
    INSERT INTO public.trial_requests (user_id, name, status) VALUES (d, 'face-db', 'accepted') ON CONFLICT DO NOTHING;   -- an accepted clinic: the portal is open
    opened := public._intake_clinic_open(d);
    r := r || ' g0=' || opened;
    j := public.portal_face_list(tok);
    r := r || ' g1=' || ((j ->> 'ok') = 'false' AND (j ->> 'reason') = (CASE WHEN opened THEN 'disabled' ELSE 'unavailable' END));
    UPDATE public.clinic_settings SET portal_show_face = true WHERE owner_id = d;
    INSERT INTO public.ledger_sessions (doctor_id, patient_id, type, cost, currency, status, date, face_points) VALUES (d, p, 'مخطّط', 99, 'USD', 'planned', current_date, ok);
    j := public.portal_face_list(tok);
    BEGIN
      r := r || ' g2=' || ((j ->> 'ok') = 'true' AND jsonb_array_length(j -> 'items') = 1 AND (j -> 'items' -> 0 ->> 'type') = 'بوتوكس' AND (j -> 'items' -> 0 ->> 'unit') = 'u'
                           AND jsonb_array_length(j -> 'items' -> 0 -> 'points') = jsonb_array_length(ok) AND (j -> 'items' -> 0 ->> 'total')::numeric = (SELECT sum((e ->> 'a')::numeric) FROM jsonb_array_elements(ok) e));
      r := r || ' g3=' || (j::text !~ 'cost|notes|150|99|provider|face_photo|"id"' AND NOT ((j -> 'items' -> 0 -> 'points' -> 0) ? 'z'));
    END;
    r := r || ' g4=' || ((public.portal_face_list('x') ->> 'reason') = 'unavailable' AND (public.portal_face_list(repeat('b', 64)) ->> 'reason') = 'unavailable' AND (public.portal_face_list(NULL) ->> 'reason') = 'unavailable');
    UPDATE public.patient_portals SET revoked_at = now() WHERE token = tok;
    r := r || ' g5=' || ((public.portal_face_list(tok) ->> 'reason') = 'unavailable');
    r := r || ' g6=' || (has_function_privilege('anon', 'public.portal_face_list(text)', 'EXECUTE') AND NOT has_function_privilege('public', 'public.portal_face_list(text)', 'EXECUTE'));
    -- deleting the photo keeps the session and its points
    DELETE FROM public.patient_documents WHERE id = doc;
    r := r || ' p3=' || ((SELECT face_photo_id IS NULL AND face_points IS NOT NULL FROM public.ledger_sessions WHERE id = s1));
  END;

  -- M252: the product details — on face sessions only, in the shape the page writes; dilution only on a toxin session
  UPDATE public.ledger_sessions SET face_meta = '{"lot":"C1234","exp":"2027-03-31","dil":2.5,"vial":100,"tech":"needle"}' WHERE id = s1;
  r := r || ' x1=' || ((SELECT face_meta ->> 'lot' = 'C1234' FROM public.ledger_sessions WHERE id = s1));
  FOREACH f IN ARRAY ARRAY[
    format($q$UPDATE public.ledger_sessions SET face_meta = '{}' WHERE id = '%s'$q$, s1),
    format($q$UPDATE public.ledger_sessions SET face_meta = '{"lot":" x"}' WHERE id = '%s'$q$, s1),
    format($q$UPDATE public.ledger_sessions SET face_meta = '{"exp":"2027-02-30"}' WHERE id = '%s'$q$, s1),
    format($q$UPDATE public.ledger_sessions SET face_meta = '{"dil":2.5}' WHERE id = '%s'$q$, s1),
    format($q$UPDATE public.ledger_sessions SET face_meta = '{"dil":30,"vial":100}' WHERE id = '%s'$q$, s1),
    format($q$UPDATE public.ledger_sessions SET face_meta = '{"tech":"laser"}' WHERE id = '%s'$q$, s1),
    format($q$UPDATE public.ledger_sessions SET face_meta = '{"lot":"a","cost":1}' WHERE id = '%s'$q$, s1),
    format($q$UPDATE public.ledger_sessions SET face_meta = '{"lot":"%s"}' WHERE id = '%s'$q$, repeat('x', 61), s1),
    format($q$UPDATE public.ledger_sessions SET face_meta = '{"lot":"a"}' WHERE patient_id = '%s' AND face_points IS NULL$q$, p)
  ] LOOP
    BEGIN EXECUTE f; r := r || CASE WHEN f LIKE '%face_points IS NULL%' THEN ' x=' || (NOT EXISTS (SELECT 1 FROM public.ledger_sessions WHERE patient_id = p AND face_points IS NULL AND face_meta IS NOT NULL)) ELSE ' x=false' END;
    EXCEPTION WHEN check_violation THEN r := r || ' x=true'; END;
  END LOOP;
  DECLARE fid uuid;
  BEGIN
    INSERT INTO public.ledger_sessions (doctor_id, patient_id, type, treatment_key, cost, currency, status, date, face_points)
      VALUES (d, p, 'فيلر', 'face-filler', 0, 'USD', 'completed', current_date, '[{"z":"cheek","s":"L","x":72,"y":56.5,"a":1,"u":"ml"}]') RETURNING id INTO fid;
    BEGIN UPDATE public.ledger_sessions SET face_meta = '{"dil":1,"vial":10}' WHERE id = fid; r := r || ' x=false';
    EXCEPTION WHEN check_violation THEN r := r || ' x=true'; END;
    UPDATE public.ledger_sessions SET face_meta = '{"lot":"F1","tech":"cannula"}' WHERE id = fid;
    r := r || ' x2=' || ((SELECT face_meta = '{"lot":"F1","tech":"cannula"}'::jsonb FROM public.ledger_sessions WHERE id = fid));
    DELETE FROM public.ledger_sessions WHERE id = fid;
  END;
  r := r || ' x3=' || (NOT has_function_privilege('anon', 'public.face_meta_ok(jsonb,text)', 'EXECUTE') AND has_function_privilege('authenticated', 'public.face_meta_ok(jsonb,text)', 'EXECUTE'));

  -- deleting the session takes its points with it (they live on the row)
  INSERT INTO public.ledger_sessions (id, doctor_id, patient_id, type, cost, currency, status, date, face_points)
    VALUES ('00000000-0000-0000-0000-0000000fa512', d2, px, 'Other clinic', 10, 'USD', 'completed', current_date, ok);
  DELETE FROM public.ledger_sessions WHERE id = s1;
  r := r || ' x1=' || (NOT EXISTS (SELECT 1 FROM public.ledger_sessions WHERE id = s1));

  IF r ~ '=false' OR r IS NULL THEN RAISE EXCEPTION 'face-db FAILED:%', r; END IF;
  RAISE NOTICE 'face-db: % checks passed', (length(r) - length(replace(r, '=true', ''))) / 5;
END $t$;

-- RLS: the owner writes and reads its own points; another tenant's row is invisible; anon reaches nothing
SET LOCAL ROLE authenticated;
DO $t$
DECLARE r text := ''; n int;
BEGIN
  INSERT INTO public.ledger_sessions (doctor_id, patient_id, type, cost, currency, status, date, face_points)
    VALUES ('00000000-0000-0000-0000-0000000000d1', '00000000-0000-0000-0000-00000000fa01', 'بوتوكس', 5, 'USD', 'completed', current_date,
            '[{"z":"chin","s":"M","x":50,"y":80.5,"a":6,"u":"u"}]'::jsonb);
  SELECT count(*) INTO n FROM public.ledger_sessions WHERE face_points IS NOT NULL AND doctor_id = '00000000-0000-0000-0000-0000000000d1';
  r := r || ' r1=' || (n >= 1);
  SELECT count(*) INTO n FROM public.ledger_sessions WHERE id = '00000000-0000-0000-0000-0000000fa512';
  r := r || ' r2=' || (n = 0);
  BEGIN
    INSERT INTO public.ledger_sessions (doctor_id, patient_id, type, cost, currency, status, date, face_points)
      VALUES ('00000000-0000-0000-0000-0000000000d2', '00000000-0000-0000-0000-00000000fa02', 'x', 5, 'USD', 'completed', current_date,
              '[{"z":"chin","s":"M","x":50,"y":80.5,"a":6,"u":"u"}]'::jsonb);
    r := r || ' r3=false';
  EXCEPTION WHEN insufficient_privilege OR check_violation THEN r := r || ' r3=true';
  END;
  IF r ~ '=false' THEN RAISE EXCEPTION 'face-db RLS FAILED:%', r; END IF;
  RAISE NOTICE 'face-db RLS (owner): 3 checks passed';
END $t$;
RESET ROLE; SELECT set_config('request.jwt.claim.sub','',true);   -- an anonymous visitor carries no user id
SET LOCAL ROLE anon;
DO $t$
DECLARE r text := ''; n int;
BEGIN
  BEGIN
    SELECT count(*) INTO n FROM public.ledger_sessions;
    r := r || ' a1=' || (n = 0);
  EXCEPTION WHEN insufficient_privilege THEN r := r || ' a1=true';
  END;
  BEGIN
    PERFORM public.face_points_ok('[]'::jsonb);
    r := r || ' a2=false';
  EXCEPTION WHEN insufficient_privilege THEN r := r || ' a2=true';
  END;
  IF r ~ '=false' THEN RAISE EXCEPTION 'face-db RLS (anon) FAILED:%', r; END IF;
  RAISE NOTICE 'face-db RLS (anon): 2 checks passed';
END $t$;
RESET ROLE;
ROLLBACK;
