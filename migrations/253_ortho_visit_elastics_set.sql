-- ═════════════════════════════════════════════════════════════════════════════════════════════
-- Migration 253 — ملفُّ التقويم (ج7): زيارةٌ لا تغيّر المطاط
-- Date: 10 December 2026 | Idempotent: yes | Rollback-tested first | Needs M247
--
-- WHY: the owner (10/12/2026): «a new visit must open empty — I record a bracket rebond and the visit window opens
--   with the old crossbite elastics and saves them again». A visit window that starts empty needs a way to say
--   «the elastics did not change» that differs from «the elastics were stopped»; until now an empty list meant stop.
--
-- WHAT: ortho_visits.elastics_set BOOLEAN NOT NULL DEFAULT true
--   true  — this visit set the elastics (its list, possibly empty = stopped). Every row before M253 is true, so its
--           meaning is unchanged, and so is any insert from a cached client that does not send the column.
--   false — the elastics were left as they were; the list is empty (CHECK).
--   The current elastics = the latest visit with elastics_set = true (orthCurrentElastics).
--
-- SECURITY: a column on an owner-only table; no grant.
--
-- ROLLBACK: ALTER TABLE public.ortho_visits DROP CONSTRAINT IF EXISTS ortho_visits_elastics_set_chk;
--           ALTER TABLE public.ortho_visits DROP COLUMN IF EXISTS elastics_set;
-- ═════════════════════════════════════════════════════════════════════════════════════════════

BEGIN;

ALTER TABLE public.ortho_visits ADD COLUMN IF NOT EXISTS elastics_set BOOLEAN NOT NULL DEFAULT true;

DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'ortho_visits_elastics_set_chk' AND conrelid = 'public.ortho_visits'::regclass) THEN
    ALTER TABLE public.ortho_visits ADD CONSTRAINT ortho_visits_elastics_set_chk CHECK (elastics_set OR elastics = '[]'::jsonb);
  END IF;
END $$;

COMMENT ON COLUMN public.ortho_visits.elastics_set IS
  'هل غيّرت هذه الزيارةُ المطاط (M253)؟ false = بلا تغيير (والقائمةُ فارغة) · true = قائمتُها هي المطاطُ من الآن (فارغةٌ = إيقاف).';

COMMIT;

-- Verification (Rule #238):
-- SELECT column_default, is_nullable FROM information_schema.columns WHERE table_name = 'ortho_visits' AND column_name = 'elastics_set';   -- true · NO
