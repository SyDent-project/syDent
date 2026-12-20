-- M284 on a real Postgres: _doc_title (the «د.» rule) and the portal function's shape.
\set ON_ERROR_STOP 1
CREATE TEMP TABLE r (n serial, ok boolean, name text);
CREATE TEMP TABLE c (nm text, tp text, want text);
INSERT INTO c VALUES
  ('براء محمد', 'doctor', 'د. براء محمد'),
  ('  براء   محمد ', 'doctor', 'د. براء محمد'),
  ('براء محمد', NULL, 'د. براء محمد'),
  ('د. ايهم غنيم', 'doctor', 'د. ايهم غنيم'),
  ('د.ايهم', 'doctor', 'د.ايهم'),
  ('د عمر', 'doctor', 'د عمر'),
  ('دكتور سامر', 'doctor', 'دكتور سامر'),
  ('الدكتورة سلمى', 'doctor', 'الدكتورة سلمى'),
  ('أ.د. سامر', 'doctor', 'أ.د. سامر'),
  ('أستاذ دكتور سامر', 'doctor', 'أستاذ دكتور سامر'),
  ('دانا علي', 'doctor', 'د. دانا علي'),
  ('ادهم', 'doctor', 'د. ادهم'),
  ('لينا', 'aesthetic', 'لينا'),
  ('ريم', 'hygienist', 'ريم'),
  ('سلمى', 'assistant', 'سلمى'),
  ('', 'doctor', ''),
  (NULL, 'doctor', '');
INSERT INTO r (ok, name) SELECT public._doc_title(nm, tp) IS NOT DISTINCT FROM want, format('_doc_title(%L, %L) = %L (got %L)', nm, tp, want, public._doc_title(nm, tp)) FROM c;
INSERT INTO r (ok, name) SELECT count(*) = 1 AND bool_and(p.provolatile = 'i' AND NOT p.prosecdef AND p.proconfig = ARRAY['search_path=public']
         AND NOT has_function_privilege('anon', p.oid, 'EXECUTE') AND NOT has_function_privilege('authenticated', p.oid, 'EXECUTE')),
  '_doc_title: IMMUTABLE, not SECURITY DEFINER, search_path pinned, closed to anon/authenticated'
  FROM pg_proc p JOIN pg_namespace n ON n.oid = p.pronamespace WHERE n.nspname = 'public' AND p.proname = '_doc_title';
INSERT INTO r (ok, name) SELECT count(*) = 1 AND bool_and(p.prosecdef AND p.provolatile = 's' AND p.proconfig = ARRAY['search_path=public']
         AND has_function_privilege('anon', p.oid, 'EXECUTE') AND has_function_privilege('authenticated', p.oid, 'EXECUTE')
         AND NOT EXISTS (SELECT 1 FROM aclexplode(p.proacl) a WHERE a.grantee = 0)),
  'portal_info: one function, SECURITY DEFINER, STABLE, search_path pinned, anon + authenticated only'
  FROM pg_proc p JOIN pg_namespace n ON n.oid = p.pronamespace WHERE n.nspname = 'public' AND p.proname = 'portal_info';
INSERT INTO r (ok, name) SELECT count(*) = 4, 'portal_info titles the doctor in four places' FROM regexp_matches((SELECT prosrc FROM pg_proc WHERE proname = 'portal_info'), '''doctor'', public\._doc_title\(d\.name, d\.provider_type\)', 'g');
INSERT INTO r (ok, name) SELECT count(*) = 0, 'portal_info sends no bare name' FROM regexp_matches((SELECT prosrc FROM pg_proc WHERE proname = 'portal_info'), '''doctor'', d\.name', 'g');
SELECT 'FAIL ' || name FROM r WHERE NOT ok ORDER BY n;
SELECT count(*) FILTER (WHERE ok) || '/' || count(*) FROM r;
