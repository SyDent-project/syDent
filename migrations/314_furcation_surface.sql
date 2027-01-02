-- ════════════════════════════════════════════════════════════════════
-- Migration 314 — خانةُ تشخيص «إصابة مفترق الجذور» (the FURC chart surface)
-- Date: 2 January 2027 | Idempotent: yes | Applied via Supabase MCP (rollback-tested first)
--
-- WHY: the owner's request (2/1/2027 «بدنا نضيف عالتشخيص حالة اصابة مفترق جذور» → «راجع الموضوع مرا تانية ازا كل
--      شي تمام ابدا»). Furcation involvement is a tooth-level periodontal diagnosis (grades I · II · III) that
--      must live beside the pulpal diagnosis (surface 'COND') and the periapical ones (R1…R3): the primary
--      key is one row per surface, so sharing 'COND' would make each diagnosis erase the other.
--
-- WHAT: teeth_status: the reserved surface 'FURC' — one row per tooth, the grade is in treatment_key
--       ('cond-furcation-1' · '-2' · '-3', built into the chart library like every other diagnosis).
--       Chart-only, exactly like 'COND': a diagnosis row has status = 'condition' and never a session, so
--       ledger_sessions_surface_check is NOT widened.
--
-- EFFECT: additive · one CHECK widened (every value accepted before is still accepted) · no column, no RPC,
--         no policy, no trigger change, no financial path (FIFO · payment_splits · realloc untouched).
--
-- ROLLBACK: DELETE FROM public.teeth_status WHERE surface = 'FURC';
--           then re-apply teeth_status_surface_check from migrations/287_veneer.sql.
-- ════════════════════════════════════════════════════════════════════

BEGIN;

ALTER TABLE public.teeth_status DROP CONSTRAINT IF EXISTS teeth_status_surface_check;
ALTER TABLE public.teeth_status ADD CONSTRAINT teeth_status_surface_check
  CHECK (
    ((surface ~ '^M?[OI]?D?B?L?V?$'::text) AND (surface <> ''::text))
    OR (surface = ANY (ARRAY[
      'WHOLE'::text, 'PONTIC'::text, 'CROWN_FULL'::text, 'BRIDGE'::text,
      'SPACER'::text, 'SOCKET'::text, 'COND'::text, 'SN'::text, 'DENTURE'::text,
      'R1'::text, 'R2'::text, 'R3'::text,
      'R1R2'::text, 'R1R3'::text, 'R2R3'::text, 'R1R2R3'::text,
      'P1'::text, 'P2'::text, 'P3'::text,
      'P1P2'::text, 'P1P3'::text, 'P2P3'::text, 'P1P2P3'::text,
      'VENEER'::text, 'FURC'::text
    ]))
  );

COMMIT;

-- VERIFY:
-- SELECT pg_get_constraintdef(oid) LIKE '%''FURC''%' AS has_furc FROM pg_constraint WHERE conname = 'teeth_status_surface_check';   -- true
-- SELECT pg_get_constraintdef(oid) LIKE '%''FURC''%' AS on_sessions FROM pg_constraint WHERE conname = 'ledger_sessions_surface_check';   -- false
-- SELECT count(*) FROM public.teeth_status WHERE surface = 'FURC';   -- 0 right after the migration
