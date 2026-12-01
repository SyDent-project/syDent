-- ═════════════════════════════════════════════════════════════════════════════════════════════
-- Migration 237 — مجموعاتُ بدائل خطة العلاج (ج1)
-- Date: 1 December 2026 | Idempotent: yes | Applied via Supabase MCP (rollback-tested first)
--
-- WHY: the owner approved (1/12, «ابدا») making every problem — a tooth, a bridge unit, a denture — its own
-- group of alternatives with its own adoption (Dentrix «alternate cases» are linked per problem; accepting one
-- rejects only the cases linked to it). Until now the letters أ/ب/ج (plan_option, M145) were patient-wide:
-- adopting «أ» on tooth 36 also adopted «أ» on tooth 46.
--
-- WHAT: two presentation-only columns on ledger_sessions —
--   plan_group uuid      the group (problem) the letter belongs to. NULL with a letter = the legacy patient-wide
--                        group, so every existing plan keeps working exactly as before — no data is rewritten.
--   plan_also  smallint  extra letters as a bitmask (1=أ · 2=ب · 4=ج) for an item shared by some options of its
--                        group but not all (an extraction needed by both the implant and the bridge, not by
--                        «keep the tooth»). plan_option stays the first letter, so every reader that treats
--                        «plan_option 1..3» as «not adopted yet» (appointments, huddle, gaps, portal, consents)
--                        stays correct unchanged.
--   Both require plan_option (a group or extra letters without a letter mean nothing).
--
-- EFFECT: no RPC / policy change · no financial path (FIFO · payment_splits · realloc untouched) — like
-- plan_option and phase, both columns never enter any balance.
--
-- ROLLBACK: ALTER TABLE public.ledger_sessions DROP CONSTRAINT IF EXISTS ledger_sessions_plan_group_needs_option,
--           DROP CONSTRAINT IF EXISTS ledger_sessions_plan_also_check, DROP COLUMN IF EXISTS plan_also,
--           DROP COLUMN IF EXISTS plan_group;  (clients before ج1 never read or write them)
-- ═════════════════════════════════════════════════════════════════════════════════════════════

BEGIN;

ALTER TABLE public.ledger_sessions ADD COLUMN IF NOT EXISTS plan_group uuid;
ALTER TABLE public.ledger_sessions ADD COLUMN IF NOT EXISTS plan_also smallint;

ALTER TABLE public.ledger_sessions DROP CONSTRAINT IF EXISTS ledger_sessions_plan_also_check;
ALTER TABLE public.ledger_sessions ADD CONSTRAINT ledger_sessions_plan_also_check
  CHECK (plan_also IS NULL OR (plan_also BETWEEN 1 AND 7));

ALTER TABLE public.ledger_sessions DROP CONSTRAINT IF EXISTS ledger_sessions_plan_group_needs_option;
ALTER TABLE public.ledger_sessions ADD CONSTRAINT ledger_sessions_plan_group_needs_option
  CHECK ((plan_group IS NULL AND plan_also IS NULL) OR plan_option IS NOT NULL);

COMMENT ON COLUMN public.ledger_sessions.plan_group IS 'Alternatives group (one problem: a tooth, a bridge unit or a denture) that plan_option belongs to; adopting a letter drops only the other letters of the same group. NULL with a letter = the legacy patient-wide group (M145 behaviour). Presentation-only, excluded from all financial logic.';
COMMENT ON COLUMN public.ledger_sessions.plan_also IS 'Extra plan letters as a bitmask (1=أ, 2=ب, 4=ج) for an item shared by some options of its group (e.g. an extraction needed by both the implant and the bridge). plan_option holds the first letter. Presentation-only, excluded from all financial logic.';

COMMIT;
