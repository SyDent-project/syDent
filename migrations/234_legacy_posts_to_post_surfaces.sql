-- ═════════════════════════════════════════════════════════════════════════════════════════════
-- Migration 234 — صفوفُ وتد الجذر المسجّلة قبل M233 تنتقل إلى سطوح الوتد (R… → P…)
-- Date: 29 November 2026 | Idempotent: yes | Applied via Supabase MCP (rollback-tested first)
--
-- WHY: the owner asked (29/11) for a full review of the root-post / pulp-chamber work. The live data
-- showed what M233 left behind: posts charted before M233 still sit on the ROOT surface (R1R2, R2),
-- the surface a root treatment is written on. One row per surface ⇒ saving a root canal treatment on
-- "all roots" of a two-rooted tooth (R1R2) replaces such a post row silently, and a save on that same
-- single root does too. M233 kept those rows in place and taught the client to draw them as posts;
-- moving them to the post surfaces — exactly where the current client writes every post — removes the
-- whole class instead of patching every write path.
--
-- WHAT: every teeth_status row whose treatment is tagged as a post (treatments.root_post) and that sits
-- on a root surface moves to the matching post surface (R1 → P1 · R1R2 → P1P2 …), unless a post row
-- already holds that surface (then it stays where it is; the client still draws and removes it).
-- Only the surface changes: treatment, status, provider, review date, diagnosis and unit stay on the
-- row (an UPDATE in place — the history trigger records it). ledger_sessions are NOT touched.
--
-- EFFECT: data only · 4 rows on the live database at writing time (one patient, no linked sessions,
--         no diagnosis/review/unit on them, no post row on any target surface) · no schema, RPC, policy
--         or trigger change · no financial path (FIFO · payment_splits · realloc untouched).
--
-- ROLLBACK: UPDATE public.teeth_status ts SET surface = replace(ts.surface, 'P', 'R')
--           FROM public.treatments t WHERE t.doctor_id = ts.doctor_id AND t.treatment_key = ts.treatment_key
--             AND t.root_post IS NOT NULL AND ts.surface ~ '^(P[123]){1,3}$' AND <the rows listed in the apply log>;
-- ═════════════════════════════════════════════════════════════════════════════════════════════

BEGIN;

UPDATE public.teeth_status ts
   SET surface = replace(ts.surface, 'R', 'P')
  FROM public.treatments t
 WHERE t.doctor_id = ts.doctor_id
   AND t.treatment_key = ts.treatment_key
   AND t.root_post IS NOT NULL
   AND ts.surface ~ '^(R[123]){1,3}$'
   AND NOT EXISTS (
     SELECT 1 FROM public.teeth_status p
      WHERE p.doctor_id = ts.doctor_id AND p.patient_id = ts.patient_id
        AND p.tooth_num = ts.tooth_num AND p.surface = replace(ts.surface, 'R', 'P')
   );

COMMIT;

-- Verify:
-- SELECT count(*) FROM public.teeth_status ts JOIN public.treatments t USING (doctor_id, treatment_key)
--  WHERE t.root_post IS NOT NULL AND ts.surface ~ '^(R[123]){1,3}$';   -- 0 (unless a post row already held the P surface)
