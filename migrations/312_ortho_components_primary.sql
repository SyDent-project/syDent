-- ══════════════════════════════════════════════════════════════════════════════
-- Migration 312 — ملفُّ التقويم: مكوّناتُ الجهاز على سنٍّ لبني (ج5)
-- Date: 2 January 2027 | Idempotent: yes | Rollback-tested first (local Postgres 16) | Needs M308 · M310
--
-- WHY: a removable appliance for a child is clasped on primary molars, a palatal expander is banded on the second
--   primary molars, and aligners for children carry attachments on primary teeth. The parts validator accepted permanent
--   teeth only (11–48), so a clasp on 55 or a band on 65 could not be stored. Listed as a known limit since M308;
--   the owner asked (2/1/2027) to close it.
--
-- WHAT (one function replaced, nothing else):
--   _ortho_components_ok   the tooth key now accepts a permanent tooth (11–48) OR a primary tooth (51–85, FDI).
--                          The body is the function of M308 with that one line changed: same keys, same parts,
--                          same extras, same ceilings. It only WIDENS what is accepted, so every stored row stays
--                          valid and the CHECKs on `components` (M308) and `components_l` (M310) need no re-validation.
--                          CREATE OR REPLACE keeps the grants of M308 (authenticated · service_role; none to anon).
--   Brackets (`brackets`, _ortho_brackets_ok) stay permanent-only — untouched.
--   Clinical documentation only — no financial reader touches it.
--
-- SECURITY: no new table, no new column, no new grant.
--
-- ROLLBACK: re-run the CREATE OR REPLACE FUNCTION public._ortho_components_ok of migrations/308_ortho_components.sql
--           (key pattern '^[1-4][1-8]$') — only after no row carries a primary tooth:
--           SELECT count(*) FROM public.ortho_cases c WHERE EXISTS (SELECT 1 FROM jsonb_object_keys(coalesce(c.components -> 'teeth', '{}'::jsonb) || coalesce(c.components_l -> 'teeth', '{}'::jsonb)) k WHERE k ~ '^[5-8]');   -- must be 0
-- ══════════════════════════════════════════════════════════════════════════════

BEGIN;

CREATE OR REPLACE FUNCTION public._ortho_components_ok(p JSONB)
RETURNS BOOLEAN
LANGUAGE plpgsql IMMUTABLE SET search_path = public
AS $$
DECLARE k TEXT; v JSONB; n INT := 0; t JSONB; x JSONB;
BEGIN
  IF p IS NULL OR jsonb_typeof(p) <> 'object' THEN RETURN false; END IF;
  IF p = '{}'::jsonb THEN RETURN true; END IF;
  FOR k IN SELECT * FROM jsonb_object_keys(p) LOOP
    IF k NOT IN ('kind', 'teeth', 'extras') THEN RETURN false; END IF;
  END LOOP;
  IF jsonb_typeof(p -> 'kind') IS DISTINCT FROM 'string' OR (p ->> 'kind') NOT IN ('removable', 'functional', 'expander', 'aligners') THEN RETURN false; END IF;
  t := p -> 'teeth'; x := p -> 'extras';
  IF jsonb_typeof(t) IS DISTINCT FROM 'object' OR jsonb_typeof(x) IS DISTINCT FROM 'array' THEN RETURN false; END IF;
  FOR k, v IN SELECT * FROM jsonb_each(t) LOOP
    n := n + 1;
    IF n > 32 THEN RETURN false; END IF;
    IF k !~ '^([1-4][1-8]|[5-8][1-5])$' THEN RETURN false; END IF;   -- M312: permanent 11–48 or primary 51–85
    IF jsonb_typeof(v) <> 'string' OR (v #>> '{}') NOT IN ('adams', 'ball', 'cclasp', 'spring', 'band', 'att') THEN RETURN false; END IF;
  END LOOP;
  IF jsonb_array_length(x) > 8 THEN RETURN false; END IF;
  FOR v IN SELECT * FROM jsonb_array_elements(x) LOOP
    IF jsonb_typeof(v) <> 'string' OR (v #>> '{}') NOT IN ('bow_u', 'bow_l', 'screw_u', 'screw_l', 'bite_ant', 'bite_post', 'blocks') THEN RETURN false; END IF;
  END LOOP;
  IF (SELECT count(DISTINCT e) FROM jsonb_array_elements_text(x) e) <> jsonb_array_length(x) THEN RETURN false; END IF;
  RETURN true;
END; $$;

COMMIT;

-- Verification (Rule #238):
-- SELECT public._ortho_components_ok('{}'), public._ortho_components_ok('{"kind":"removable","teeth":{"16":"adams","55":"adams","85":"ball"},"extras":["bow_u"]}'),
--        public._ortho_components_ok('{"kind":"expander","teeth":{"55":"band","65":"band"},"extras":["screw_u"]}'),
--        public._ortho_components_ok('{"kind":"removable","teeth":{"56":"adams"},"extras":[]}'), public._ortho_components_ok('{"kind":"removable","teeth":{"91":"adams"},"extras":[]}'),
--        public._ortho_components_ok('{"kind":"removable","teeth":{"19":"adams"},"extras":[]}'), public._ortho_components_ok('{"kind":"removable","teeth":{"5":"adams"},"extras":[]}');   -- t t t f f f f
-- SELECT has_function_privilege('anon', 'public._ortho_components_ok(jsonb)', 'EXECUTE'), has_function_privilege('authenticated', 'public._ortho_components_ok(jsonb)', 'EXECUTE');   -- f t
-- SELECT count(*) FROM public.ortho_cases WHERE NOT public._ortho_components_ok(components) OR NOT public._ortho_components_ok(components_l);   -- 0
