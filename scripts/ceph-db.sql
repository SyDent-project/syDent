-- ════════════════════════════════════════════════════════════════════════════════════════════
-- SyDent — scripts/ceph-db.sql · behaviour test of M249 (cephalometric tracing: ceph_analyses)
-- ════════════════════════════════════════════════════════════════════════════════════════════
-- LOCAL THROWAWAY DATABASE ONLY (built as in scripts/lab-stages-db.sql / docs/LAB_STAGES.md). It refuses to run when
-- `patients` has rows, and everything is rolled back.
--     psql -v ON_ERROR_STOP=1 -d <db> -f scripts/ceph-db.sql
-- Checks: the landmark shape function (valid · every way a point can be wrong) · a tracing only on this patient's
-- cephalometric X-ray · one tracing per image · the orthodontic file must be the same patient's · doctor/patient/image
-- fixed · approval stamped by the database, cleared with its approver when the points move · deleting the image or the
-- file · RLS (owner · other tenant) · no anon grant.
BEGIN;
DO $$ BEGIN IF (SELECT count(*) FROM public.patients) > 0 THEN RAISE EXCEPTION 'ceph-db: empty local database only'; END IF; END $$;
INSERT INTO auth.users(id,email) VALUES ('00000000-0000-0000-0000-0000000000d1','d1@x'),('00000000-0000-0000-0000-0000000000d2','d2@x') ON CONFLICT DO NOTHING;
INSERT INTO public.platform_admins(user_id) VALUES ('00000000-0000-0000-0000-0000000000d1'),('00000000-0000-0000-0000-0000000000d2');
SELECT set_config('request.jwt.claim.sub','00000000-0000-0000-0000-0000000000d1',true);

DO $t$
DECLARE d uuid := '00000000-0000-0000-0000-0000000000d1'; d2 uuid := '00000000-0000-0000-0000-0000000000d2';
  p uuid := '00000000-0000-0000-0000-00000000ce01'; p2 uuid := '00000000-0000-0000-0000-00000000ce02'; px uuid := '00000000-0000-0000-0000-00000000ce03';
  ceph uuid := '00000000-0000-0000-0000-0000000ce0d1'; pano uuid := '00000000-0000-0000-0000-0000000ce0d2'; photo uuid := '00000000-0000-0000-0000-0000000ce0d3';
  ceph2 uuid := '00000000-0000-0000-0000-0000000ce0d4'; cephx uuid := '00000000-0000-0000-0000-0000000ce0d5';
  c1 uuid := '00000000-0000-0000-0000-0000000ce0c1'; c2 uuid := '00000000-0000-0000-0000-0000000ce0c2';
  a1 uuid; pts jsonb := '{"S":{"x":412.5,"y":380},"N":{"x":1210,"y":402.2}}'::jsonb; r text := ''; f text; row public.ceph_analyses;
BEGIN
  INSERT INTO public.patients (id, doctor_id, name) VALUES (p, d, 'P'), (p2, d, 'P2'), (px, d2, 'PX');
  INSERT INTO public.patient_documents (id, owner_id, patient_id, storage_path, file_name, mime_type, category, xray_type) VALUES
    (ceph,  d,  p,  d::text || '/' || p::text  || '/c.png', 'c.png', 'image/png', 'xray', 'cephalometric'),
    (pano,  d,  p,  d::text || '/' || p::text  || '/o.png', 'o.png', 'image/png', 'xray', 'panoramic'),
    (photo, d,  p,  d::text || '/' || p::text  || '/f.jpg', 'f.jpg', 'image/jpeg', 'clinical_photo', NULL),
    (ceph2, d,  p2, d::text || '/' || p2::text || '/c.png', 'c.png', 'image/png', 'xray', 'cephalometric'),
    (cephx, d2, px, d2::text || '/' || px::text || '/c.png', 'c.png', 'image/png', 'xray', 'cephalometric');
  INSERT INTO public.ortho_cases (id, doctor_id, patient_id, status) VALUES (c1, d, p, 'assessment'), (c2, d, p2, 'assessment');

  -- the landmark shape
  r := r || ' f1=' || public._ceph_points_ok(pts);
  r := r || ' f2=' || public._ceph_points_ok('{}'::jsonb);
  r := r || ' f3=' || (NOT public._ceph_points_ok(NULL));
  r := r || ' f4=' || (NOT public._ceph_points_ok('[]'::jsonb));
  r := r || ' f5=' || (NOT public._ceph_points_ok('{"Q":{"x":1,"y":2}}'::jsonb));
  r := r || ' f6=' || (NOT public._ceph_points_ok('{"S":{"x":"1","y":2}}'::jsonb));
  r := r || ' f7=' || (NOT public._ceph_points_ok('{"S":{"x":1}}'::jsonb));
  r := r || ' f8=' || (NOT public._ceph_points_ok('{"S":{"x":1,"y":2,"z":3}}'::jsonb));
  r := r || ' f9=' || (NOT public._ceph_points_ok('{"S":{"x":100001,"y":2}}'::jsonb));
  r := r || ' f10=' || (NOT public._ceph_points_ok('{"S":[1,2]}'::jsonb));
  r := r || ' f11=' || (NOT public._ceph_points_ok('{"S":{"x":null,"y":2}}'::jsonb));
  r := r || ' f12=' || public._ceph_points_ok('{"S":{"x":-100000,"y":100000},"Mo":{"x":0,"y":0},"U1F":{"x":1.5,"y":2.25},"Ptm":{"x":3,"y":4}}'::jsonb);
  r := r || ' f13=' || (NOT public._ceph_points_ok('{"s":{"x":1,"y":2}}'::jsonb));

  -- a tracing only on this patient's cephalometric X-ray
  INSERT INTO public.ceph_analyses (doctor_id, patient_id, document_id, points, img_w, img_h, case_id) VALUES (d, p, ceph, pts, 2400, 1900, c1) RETURNING id INTO a1;
  SELECT * INTO row FROM public.ceph_analyses WHERE id = a1;
  r := r || ' i1=' || (row.status = 'draft' AND row.approved_at IS NULL AND row.analyses = ARRAY['steiner','downs','mcnamara']::text[]);
  FOREACH f IN ARRAY ARRAY[
    format($q$INSERT INTO public.ceph_analyses (doctor_id, patient_id, document_id) VALUES ('%s','%s','%s')$q$, d, p, pano),    -- a panoramic image
    format($q$INSERT INTO public.ceph_analyses (doctor_id, patient_id, document_id) VALUES ('%s','%s','%s')$q$, d, p, photo),   -- a photo
    format($q$INSERT INTO public.ceph_analyses (doctor_id, patient_id, document_id) VALUES ('%s','%s','%s')$q$, d, p, ceph2),   -- another patient's image
    format($q$INSERT INTO public.ceph_analyses (doctor_id, patient_id, document_id, case_id) VALUES ('%s','%s','%s','%s')$q$, d, p2, ceph2, c1),   -- another patient's file
    format($q$INSERT INTO public.ceph_analyses (doctor_id, patient_id, document_id, analyses) VALUES ('%s','%s','%s','{}')$q$, d, p2, ceph2),         -- no analysis
    format($q$INSERT INTO public.ceph_analyses (doctor_id, patient_id, document_id, analyses) VALUES ('%s','%s','%s','{ricketts}')$q$, d, p2, ceph2),
    format($q$INSERT INTO public.ceph_analyses (doctor_id, patient_id, document_id, stage) VALUES ('%s','%s','%s','later')$q$, d, p2, ceph2),
    format($q$INSERT INTO public.ceph_analyses (doctor_id, patient_id, document_id, points) VALUES ('%s','%s','%s','{"X":{"x":1,"y":1}}')$q$, d, p2, ceph2),
    format($q$INSERT INTO public.ceph_analyses (doctor_id, patient_id, document_id, img_w) VALUES ('%s','%s','%s',0)$q$, d, p2, ceph2),
    format($q$UPDATE public.ceph_analyses SET document_id = '%s' WHERE id = '%s'$q$, ceph2, a1),     -- image fixed
    format($q$UPDATE public.ceph_analyses SET patient_id = '%s' WHERE id = '%s'$q$, p2, a1),          -- patient fixed
    format($q$UPDATE public.ceph_analyses SET case_id = '%s' WHERE id = '%s'$q$, c2, a1),             -- another patient's file
    format($q$UPDATE public.ceph_analyses SET approved_by = 'x' WHERE id = '%s'$q$, a1)               -- an approver on a draft is cleared (not refused) — checked below
  ] LOOP
    BEGIN
      EXECUTE f;
      r := r || ' g=' || (f LIKE '%approved_by%');
    EXCEPTION WHEN check_violation OR raise_exception THEN r := r || ' g=' || (f NOT LIKE '%approved_by%');
    END;
  END LOOP;
  r := r || ' g14=' || ((SELECT approved_by IS NULL FROM public.ceph_analyses WHERE id = a1));
  BEGIN
    INSERT INTO public.ceph_analyses (doctor_id, patient_id, document_id) VALUES (d, p, ceph);
    r := r || ' u1=false';
  EXCEPTION WHEN unique_violation THEN r := r || ' u1=true';
  END;

  -- approval: the database stamps it; a moved point returns it to a draft and clears the approver
  UPDATE public.ceph_analyses SET status = 'approved', approved_by = 'د. أيهم' WHERE id = a1;
  SELECT * INTO row FROM public.ceph_analyses WHERE id = a1;
  r := r || ' a1=' || (row.status = 'approved' AND row.approved_at IS NOT NULL AND row.approved_by = 'د. أيهم');
  UPDATE public.ceph_analyses SET stage = 'pre', note = 'ok' WHERE id = a1;
  r := r || ' a2=' || ((SELECT status = 'approved' AND approved_at = row.approved_at FROM public.ceph_analyses WHERE id = a1));
  UPDATE public.ceph_analyses SET approved_at = now() - interval '9 days' WHERE id = a1;      -- the stamp cannot be rewritten
  r := r || ' a3=' || ((SELECT approved_at = row.approved_at FROM public.ceph_analyses WHERE id = a1));
  UPDATE public.ceph_analyses SET points = points || '{"A":{"x":1300,"y":900}}'::jsonb WHERE id = a1;
  SELECT * INTO row FROM public.ceph_analyses WHERE id = a1;
  r := r || ' a4=' || (row.status = 'draft' AND row.approved_at IS NULL AND row.approved_by IS NULL AND row.points ? 'A');
  UPDATE public.ceph_analyses SET status = 'approved' WHERE id = a1;
  UPDATE public.ceph_analyses SET analyses = '{steiner}' WHERE id = a1;
  r := r || ' a5=' || ((SELECT status = 'draft' FROM public.ceph_analyses WHERE id = a1));
  UPDATE public.ceph_analyses SET status = 'approved' WHERE id = a1;
  UPDATE public.ceph_analyses SET status = 'draft' WHERE id = a1;
  r := r || ' a6=' || ((SELECT approved_at IS NULL FROM public.ceph_analyses WHERE id = a1));
  r := r || ' a7=' || ((SELECT updated_at >= created_at FROM public.ceph_analyses WHERE id = a1));

  -- the file goes, the tracing stays; the image goes, the tracing goes
  DELETE FROM public.ortho_cases WHERE id = c1;
  r := r || ' c1=' || ((SELECT case_id IS NULL FROM public.ceph_analyses WHERE id = a1));
  DELETE FROM public.patient_documents WHERE id = ceph;
  r := r || ' c2=' || (NOT EXISTS (SELECT 1 FROM public.ceph_analyses WHERE id = a1));

  -- RLS: the other tenant neither sees nor writes this clinic's tracing
  INSERT INTO public.ceph_analyses (doctor_id, patient_id, document_id) VALUES (d, p2, ceph2) RETURNING id INTO a1;
  PERFORM set_config('request.jwt.claim.sub', d2::text, true);
  SET LOCAL ROLE authenticated;
  r := r || ' r1=' || ((SELECT count(*) FROM public.ceph_analyses) = 0);
  UPDATE public.ceph_analyses SET note = 'x' WHERE id = a1;
  BEGIN
    INSERT INTO public.ceph_analyses (doctor_id, patient_id, document_id) VALUES (d2, p2, ceph2);
    r := r || ' r2=false';
  EXCEPTION WHEN insufficient_privilege OR check_violation OR raise_exception THEN r := r || ' r2=true';
  END;
  PERFORM set_config('request.jwt.claim.sub', d::text, true);
  r := r || ' r3=' || ((SELECT count(*) FROM public.ceph_analyses) = 1 AND (SELECT note IS NULL FROM public.ceph_analyses WHERE id = a1));
  RESET ROLE;
  r := r || ' r4=' || (NOT has_table_privilege('anon', 'public.ceph_analyses', 'select') AND NOT has_table_privilege('anon', 'public.ceph_analyses', 'insert'));
  r := r || ' r5=' || (SELECT count(*) = 5 FROM pg_policies WHERE tablename = 'ceph_analyses');

  RAISE NOTICE 'ceph-db:%', r;
  IF r LIKE '%false%' THEN RAISE EXCEPTION '❌ ceph-db: %', r; END IF;
  RAISE NOTICE '✅ ceph-db: % checks', array_length(string_to_array(trim(r), ' '), 1);
END $t$;
ROLLBACK;
