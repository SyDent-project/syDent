-- M292 on a real Postgres: the clinic's own follow-up steps — one list per call, closed shape, own clinic only.
\set ON_ERROR_STOP 1
CREATE TEMP TABLE r (n serial, ok boolean, name text);
GRANT ALL ON r TO authenticated, anon; GRANT ALL ON SEQUENCE r_n_seq TO authenticated, anon;
CREATE FUNCTION pg_temp.err(q text) RETURNS text LANGUAGE plpgsql AS $$
BEGIN EXECUTE q; RETURN ''; EXCEPTION WHEN OTHERS THEN RETURN SQLERRM; END $$;
CREATE FUNCTION pg_temp.cur() RETURNS jsonb LANGUAGE sql AS $$ SELECT followup_steps FROM public.clinic_settings WHERE owner_id = auth.uid() $$;
SELECT set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-0000000000a1', false);
SET ROLE authenticated;
INSERT INTO r (ok, name) SELECT pg_temp.cur() IS NULL, 'untouched clinic: NULL (the ready-made lists)';
INSERT INTO r (ok, name) SELECT public.followup_steps_save('treatment', 'veneer', '[{"n":"طبعة","f":false},{"n":"لصق نهائي","f":true,"k":"إلصاق نهائي"}]', NULL, '{"لصق نهائي":"إلصاق نهائي"}')
  = '{"t":{"veneer":[{"n":"طبعة","f":false},{"n":"لصق نهائي","f":true,"k":"إلصاق نهائي"}]},"c":{},"a":{"لصق نهائي":"إلصاق نهائي"}}'::jsonb, 'a treatment list is saved in order and the whole document comes back';
INSERT INTO r (ok, name) SELECT public.followup_steps_save('category', 'prosthodontics', '[{"n":"تجربة","f":false}]', 'crown', '{"x":"y"}') -> 't' ? 'veneer', 'a category list leaves another treatment''s own list alone';
INSERT INTO r (ok, name) SELECT pg_temp.cur() -> 'a' = '{"لصق نهائي":"إلصاق نهائي","x":"y"}'::jsonb, 'new names are added, the older ones stay (old visits keep their meaning)';
INSERT INTO r (ok, name) SELECT NOT (public.followup_steps_save('category', 'prosth_cosmetic', '[]', 'veneer') -> 't' ? 'veneer') AND pg_temp.cur() -> 'c' -> 'prosth_cosmetic' = '[]'::jsonb,
  'saving for the whole category drops the own list of the treatment it was opened from; an empty list is a valid choice';
INSERT INTO r (ok, name) SELECT NOT (public.followup_steps_save('category', 'prosth_cosmetic', NULL) -> 'c' ? 'prosth_cosmetic') AND pg_temp.cur() -> 'c' ? 'prosthodontics', 'restore removes that list only';
INSERT INTO r (ok, name) SELECT bool_and(pg_temp.err(format('SELECT public.followup_steps_save(%L, %L, %L)', s, k, l)) LIKE '%followup_steps_invalid%'), 'refused: ' || why FROM (VALUES
  ('nope', 'x', '[]', 'an unknown scope'), ('treatment', '  ', '[]', 'no key'), ('treatment', 'x', '{}', 'not a list'), ('treatment', 'x', '[{"n":"","f":false}]', 'a blank name'),
  ('treatment', 'x', '[{"n":" a","f":false}]', 'an untrimmed name'), ('treatment', 'x', '[{"n":"a"}]', 'no final flag'), ('treatment', 'x', '[{"n":"a","f":"yes"}]', 'a flag that is not a boolean'),
  ('treatment', 'x', '[{"n":"a","f":true},{"n":"a","f":false}]', 'a repeated name'), ('treatment', 'x', '[{"n":"a · b","f":true}]', 'the joining separator'), ('treatment', 'x', '[{"n":"a، b","f":true}]', 'a comma'),
  ('treatment', 'x', '[{"n":"a","f":true,"z":1}]', 'an unknown field'), ('treatment', 'x', '[{"n":"a","f":true,"k":""}]', 'an empty original name'),
  ('treatment', 'x', '[{"n":"' || repeat('a', 41) || '","f":true}]', 'a name over 40'),
  ('treatment', 'x', (SELECT jsonb_agg(jsonb_build_object('n', 's' || g, 'f', false))::text FROM generate_series(1, 25) g), 'more than 24 steps')) v(s, k, l, why) GROUP BY why;
INSERT INTO r (ok, name) SELECT pg_temp.err($$SELECT public.followup_steps_save('treatment', 'x', '[]', NULL, '["a"]')$$) LIKE '%followup_steps_invalid%'
  AND pg_temp.err($$SELECT public.followup_steps_save('treatment', 'x', '[]', NULL, '{"a":5}')$$) LIKE '%followup_steps_invalid%', 'refused: names that are not a text map';
INSERT INTO r (ok, name) SELECT jsonb_array_length(public.followup_steps_save('treatment', 'full', (SELECT jsonb_agg(jsonb_build_object('n', 's' || g, 'f', false)) FROM generate_series(1, 24) g)) -> 't' -> 'full') = 24, '24 steps are accepted';
INSERT INTO r (ok, name) SELECT pg_temp.err($$UPDATE public.clinic_settings SET followup_steps = '{"t":{"x":5}}'$$) LIKE '%clinic_settings_followup_steps_ok%'
  AND pg_temp.err($$UPDATE public.clinic_settings SET followup_steps = '{"q":{}}'$$) LIKE '%clinic_settings_followup_steps_ok%', 'a direct write of another shape is refused by the table itself';
SELECT set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-0000000000a2', false);
INSERT INTO r (ok, name) SELECT pg_temp.cur() IS NULL, 'the other clinic saw nothing of it';
INSERT INTO r (ok, name) SELECT public.followup_steps_save('treatment', 'veneer', NULL) = '{"t":{},"c":{},"a":{}}'::jsonb AND pg_temp.cur() IS NULL, 'restoring an untouched clinic keeps NULL';
SELECT set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-0000000000a3', false);
INSERT INTO r (ok, name) SELECT public.followup_steps_save('treatment', 'veneer', '[{"n":"a","f":false}]') -> 't' ? 'veneer' AND pg_temp.cur() IS NOT NULL, 'a clinic without a settings row gets one';
SELECT set_config('request.jwt.claim.sub', '', false);
INSERT INTO r (ok, name) SELECT pg_temp.err($$SELECT public.followup_steps_save('treatment', 'x', '[]')$$) LIKE '%followup_steps_auth%', 'no signed-in clinic: refused';
RESET ROLE; SET ROLE anon;
INSERT INTO r (ok, name) SELECT pg_temp.err($$SELECT public.followup_steps_save('treatment', 'x', '[]')$$) LIKE '%permission denied%', 'anon may not call it';
RESET ROLE;
INSERT INTO r (ok, name) SELECT NOT prosecdef, 'it runs as the caller (RLS applies)' FROM pg_proc WHERE proname = 'followup_steps_save';
INSERT INTO r (ok, name) SELECT clinic_name = 'A' AND followup_steps -> 't' ? 'full', 'the first clinic''s other settings are untouched' FROM public.clinic_settings WHERE owner_id = '00000000-0000-0000-0000-0000000000a1';
SELECT 'FAIL ' || name FROM r WHERE ok IS NOT TRUE;
SELECT count(*) FILTER (WHERE ok) || '/' || count(*) FROM r;
