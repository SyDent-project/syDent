-- ═════════════════════════════════════════════════════════════════════════════════════════════
-- Migration 238 — الخيارُ الموصى به + سجلُّ البدائل المرفوضة (توصيتا مراجعة ج2)
-- Date: 2 December 2026 | Idempotent: yes | Applied via Supabase MCP (rollback-tested first)
--
-- WHY: the owner approved (2/12, «طبق توصياتك») the two recommendations of the ج2 competitor review:
--   1. Dentrix marks one case of each linked set «Recommended»; SyDent had no way to tell the patient which
--      alternative the doctor advises.
--   2. Dentrix keeps the alternatives a patient declined as «Rejected» cases; SyDent deleted them on adoption
--      (only a count in the audit log), so the chart lost what was offered and declined.
--
-- WHAT:
--   ledger_sessions.plan_rec smallint   the recommended letter (1=أ · 2=ب · 3=ج) of the row's alternatives group,
--                                       written on every planned row of the group; read only while the row still
--                                       carries a letter and only if that letter still exists in the group.
--                                       Presentation-only — never enters FIFO / payment_splits / realloc / balances.
--                                       No cross-column CHECK on purpose: clients cached before this release clear
--                                       plan_option without knowing plan_rec, and must keep working.
--   plan_rejected_items                 a snapshot of every planned item an adoption removed: the group, its letter,
--                                       what the patient chose instead, the treatment, tooth, cost and currency.
--                                       History only — no reader computes money from it. RLS owner-only (doctor_id =
--                                       auth.uid(), like ledger_sessions) + the subscription gate; no anon grant.
--
-- ROLLBACK: DROP TABLE IF EXISTS public.plan_rejected_items;
--           ALTER TABLE public.ledger_sessions DROP CONSTRAINT IF EXISTS ledger_sessions_plan_rec_check,
--             DROP COLUMN IF EXISTS plan_rec;   (clients before this release never read or write either)
-- ═════════════════════════════════════════════════════════════════════════════════════════════

BEGIN;

ALTER TABLE public.ledger_sessions ADD COLUMN IF NOT EXISTS plan_rec smallint;
ALTER TABLE public.ledger_sessions DROP CONSTRAINT IF EXISTS ledger_sessions_plan_rec_check;
ALTER TABLE public.ledger_sessions ADD CONSTRAINT ledger_sessions_plan_rec_check
  CHECK (plan_rec IS NULL OR (plan_rec BETWEEN 1 AND 3));
COMMENT ON COLUMN public.ledger_sessions.plan_rec IS 'Recommended letter (1=أ, 2=ب, 3=ج) of the alternatives group this planned row belongs to — shown as «⭐ موصى به». Read only while plan_option is set. Presentation-only, excluded from all financial logic.';

CREATE TABLE IF NOT EXISTS public.plan_rejected_items (
  id           UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  doctor_id    UUID NOT NULL REFERENCES auth.users(id)       ON DELETE CASCADE,
  patient_id   UUID NOT NULL REFERENCES public.patients(id)  ON DELETE CASCADE,
  session_id   UUID,                                                    -- the deleted planned row (no FK: it is gone)
  plan_group   TEXT NOT NULL CHECK (char_length(plan_group) <= 40),     -- uuid text, or 'P' (legacy patient-wide group)
  group_label  TEXT CHECK (group_label IS NULL OR char_length(group_label) <= 120),
  letters      SMALLINT NOT NULL CHECK (letters BETWEEN 1 AND 7),       -- bitmask of the item's letters (1=أ · 2=ب · 4=ج)
  adopted      SMALLINT NOT NULL CHECK (adopted BETWEEN 1 AND 7),       -- bitmask of the letters adopted instead
  recommended  SMALLINT CHECK (recommended IS NULL OR recommended BETWEEN 1 AND 3),
  type         TEXT CHECK (type IS NULL OR char_length(type) <= 200),
  treatment_key TEXT CHECK (treatment_key IS NULL OR char_length(treatment_key) <= 80),
  tooth_num    TEXT CHECK (tooth_num IS NULL OR char_length(tooth_num) <= 80),
  surface      TEXT CHECK (surface IS NULL OR char_length(surface) <= 40),
  where_label  TEXT CHECK (where_label IS NULL OR char_length(where_label) <= 120),
  cost         NUMERIC NOT NULL DEFAULT 0 CHECK (cost >= 0),
  currency     TEXT NOT NULL DEFAULT 'SYP' CHECK (currency IN ('SYP', 'USD')),
  created_by   TEXT CHECK (created_by IS NULL OR char_length(created_by) <= 80),
  rejected_at  TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_plan_rejected_patient ON public.plan_rejected_items (doctor_id, patient_id, rejected_at DESC);
CREATE INDEX IF NOT EXISTS idx_plan_rejected_patient_fk ON public.plan_rejected_items (patient_id);

ALTER TABLE public.plan_rejected_items ENABLE ROW LEVEL SECURITY;
DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE schemaname = 'public' AND tablename = 'plan_rejected_items' AND policyname = 'plan_rejected_owner_all') THEN
    CREATE POLICY plan_rejected_owner_all ON public.plan_rejected_items
      USING (doctor_id = (SELECT auth.uid()))
      WITH CHECK (doctor_id = (SELECT auth.uid())
                  AND EXISTS (SELECT 1 FROM public.patients p WHERE p.id = patient_id AND p.doctor_id = (SELECT auth.uid())));
  END IF;
END $$;
REVOKE ALL ON public.plan_rejected_items FROM anon;
SELECT public._sub_guard_table('public.plan_rejected_items');

COMMENT ON TABLE public.plan_rejected_items IS
  'البدائلُ المرفوضة (M238): لقطةٌ لكل بندٍ مخطّط حذفه اعتمادُ خيارٍ آخر بمجموعته — للتاريخ فقط، لا يُحسب منها مال.';

COMMIT;
