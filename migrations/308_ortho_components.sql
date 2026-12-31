-- ═══════════════════════════════════════════════════════════════════════════════
-- Migration 308 — ملفُّ التقويم: مكوّناتُ الجهاز غير الثابت (ج1: الجهاز المتحرك)
-- Date: 31 December 2026 | Idempotent: yes | Rollback-tested first (local Postgres 16) | Needs M245 · M247 · M248
--
-- WHY: the chart drew a removable appliance as one straight wire across every tooth, and the «الجهاز» tab showed
--   empty teeth. A removable (Hawley-type) appliance is a labial bow canine to canine, clasps on the molars, an acrylic
--   plate, and — per case — springs, an expansion screw or a bite plane. The owner asked (29–30/12/2026) that the
--   doctor places each clasp and spring on its tooth.
--
-- WHAT:
--   ortho_cases.components  JSONB. '{}' = the default appliance for the file's type (drawn by the client).
--                           Once the doctor edits it the WHOLE state is stored (never «what differs from the default»,
--                           so a later change of the default cannot alter a saved appliance):
--                             { "kind": "removable", "teeth": { "16": "adams", "11": "spring" }, "extras": ["bow_u", "screw_u"] }
--                           kind  = the appliance type the state was drawn for; another type on the file ⇒ the client
--                                   ignores the state and draws that type's default.
--                           teeth = permanent FDI tooth → adams | ball | cclasp | spring   (band · att reserved for ج2:
--                                   the expander's bands and the aligner's attachments).
--                           extras = bow_u · bow_l · screw_u · screw_l · bite_ant · bite_post   (blocks reserved for ج2).
--   _ortho_components_ok    IMMUTABLE validator used by the CHECK.
--   _ortho_done_ok          four more «what was done» keys for removable appliances: screw · spring · trim · clasp_adjust
--                           (same body as the live function, the list and its ceiling extended; grants unchanged).
--   Clinical documentation only — no financial reader touches it.
--
-- SECURITY: no new table and no new grant on tables: the column inherits ortho_cases' RLS and subscription gate.
--
-- ROLLBACK: ALTER TABLE public.ortho_cases DROP CONSTRAINT IF EXISTS ortho_cases_components_ok;
--           ALTER TABLE public.ortho_cases DROP COLUMN IF EXISTS components;
--           DROP FUNCTION IF EXISTS public._ortho_components_ok(jsonb);
--           (and _ortho_done_ok back to its 14-key body from M247 — only after no visit carries one of the four keys)
-- ═══════════════════════════════════════════════════════════════════════════════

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
    IF k !~ '^[1-4][1-8]$' THEN RETURN false; END IF;
    IF jsonb_typeof(v) <> 'string' OR (v #>> '{}') NOT IN ('adams', 'ball', 'cclasp', 'spring', 'band', 'att') THEN RETURN false; END IF;
  END LOOP;
  IF jsonb_array_length(x) > 8 THEN RETURN false; END IF;
  FOR v IN SELECT * FROM jsonb_array_elements(x) LOOP
    IF jsonb_typeof(v) <> 'string' OR (v #>> '{}') NOT IN ('bow_u', 'bow_l', 'screw_u', 'screw_l', 'bite_ant', 'bite_post', 'blocks') THEN RETURN false; END IF;
  END LOOP;
  IF (SELECT count(DISTINCT e) FROM jsonb_array_elements_text(x) e) <> jsonb_array_length(x) THEN RETURN false; END IF;
  RETURN true;
END; $$;

-- The CHECK runs it as the writing role: the clinic's own session needs EXECUTE, nobody else does.
REVOKE ALL ON FUNCTION public._ortho_components_ok(jsonb) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public._ortho_components_ok(jsonb) TO authenticated, service_role;

ALTER TABLE public.ortho_cases ADD COLUMN IF NOT EXISTS components JSONB NOT NULL DEFAULT '{}'::jsonb;

DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'ortho_cases_components_ok' AND conrelid = 'public.ortho_cases'::regclass) THEN
    ALTER TABLE public.ortho_cases ADD CONSTRAINT ortho_cases_components_ok CHECK (public._ortho_components_ok(components));
  END IF;
END $$;

COMMENT ON COLUMN public.ortho_cases.components IS
  'مكوّناتُ الجهاز غير الثابت (M308): {} = الجهازُ التلقائي لنوع الملف · بعد تعديل الطبيب تُحفظ الحالةُ كاملة { "kind": "removable", "teeth": { "16": "adams" }, "extras": ["bow_u"] } — kind غيرُ نوع الملف ⇒ تُهمَل.';

-- «ما تمّ» بالزيارة: أربعةُ مفاتيح للجهاز المتحرك. الجسمُ جسمُ الدالة الحيّة نفسه (M247) مع القائمة والسقف موسَّعَين.
CREATE OR REPLACE FUNCTION public._ortho_done_ok(p text[])
 RETURNS boolean
 LANGUAGE sql
 IMMUTABLE
 SET search_path TO 'public'
AS $function$
  SELECT p IS NULL OR (cardinality(p) <= 18 AND p <@ ARRAY['wire_change', 'activation', 'ligature', 'power_chain', 'bend', 'rebond', 'band', 'ipr',
    'elastics', 'debond', 'retainer', 'retainer_check', 'records', 'emergency', 'screw', 'spring', 'trim', 'clasp_adjust']::text[]);
$function$;

COMMIT;

-- Verification (Rule #238):
-- SELECT public._ortho_components_ok('{}'), public._ortho_components_ok('{"kind":"removable","teeth":{"16":"adams","11":"spring"},"extras":["bow_u","screw_u"]}'),
--        public._ortho_components_ok('{"kind":"removable","teeth":{"55":"adams"},"extras":[]}'), public._ortho_components_ok('{"kind":"removable","teeth":{},"extras":["bow_u","bow_u"]}'),
--        public._ortho_components_ok('{"kind":"fixed","teeth":{},"extras":[]}'), public._ortho_components_ok('{"teeth":{},"extras":[]}'), public._ortho_components_ok('[]');   -- t t f f f f f
-- SELECT public._ortho_done_ok(ARRAY['screw','trim']), public._ortho_done_ok(ARRAY['nope']);   -- t f
-- SELECT column_name, column_default FROM information_schema.columns WHERE table_name = 'ortho_cases' AND column_name = 'components';
