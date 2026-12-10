-- ═════════════════════════════════════════════════════════════════════════════════════════════
-- Migration 254 — ملفُّ التقويم (ج8): رسمُ الزيارة جلسةٌ بسجل الجلسات
-- Date: 10 December 2026 | Idempotent: yes | Rollback-tested first | Needs M247
--
-- WHY: the owner (10/12/2026): «add a price to the visit window; if the doctor enters one, ask whether it goes on
--   the instalments (if there is a plan) or as a session of its own». The money stays where it lives today: a row
--   in ledger_sessions written by the existing session window (FIFO · payment_splits · realloc untouched). The
--   visit only remembers which session charged it.
--
-- WHAT: ortho_visits.session_id UUID → ledger_sessions(id) ON DELETE SET NULL
--   · one session charges at most one visit (partial unique index)
--   · the session must belong to the same owner and the same patient as the visit (trigger, 23514)
--   Deleting the session leaves the visit (its link empties); deleting the visit leaves the session.
--
-- SECURITY: SECURITY INVOKER trigger — it reads ledger_sessions under the caller's RLS, so a session the caller
--   cannot see is refused like a foreign one. No grant.
--
-- ROLLBACK: DROP TRIGGER IF EXISTS trg_ortho_visits_session_chk ON public.ortho_visits;
--           DROP FUNCTION IF EXISTS public._ortho_visit_session_chk();
--           DROP INDEX IF EXISTS public.uq_ortho_visits_session;
--           ALTER TABLE public.ortho_visits DROP COLUMN IF EXISTS session_id;
-- ═════════════════════════════════════════════════════════════════════════════════════════════

BEGIN;

ALTER TABLE public.ortho_visits ADD COLUMN IF NOT EXISTS session_id UUID REFERENCES public.ledger_sessions(id) ON DELETE SET NULL;

CREATE UNIQUE INDEX IF NOT EXISTS uq_ortho_visits_session ON public.ortho_visits (session_id) WHERE session_id IS NOT NULL;

CREATE OR REPLACE FUNCTION public._ortho_visit_session_chk()
RETURNS TRIGGER
LANGUAGE plpgsql SECURITY INVOKER SET search_path = public
AS $$
BEGIN
  IF NEW.session_id IS NOT NULL AND NOT EXISTS (
       SELECT 1 FROM public.ledger_sessions s
        WHERE s.id = NEW.session_id AND s.doctor_id = NEW.doctor_id AND s.patient_id = NEW.patient_id) THEN
    RAISE EXCEPTION 'ortho_visits.session_id must be a session of the same owner and patient' USING ERRCODE = '23514';
  END IF;
  RETURN NEW;
END $$;
REVOKE ALL ON FUNCTION public._ortho_visit_session_chk() FROM PUBLIC, anon;

DROP TRIGGER IF EXISTS trg_ortho_visits_session_chk ON public.ortho_visits;
CREATE TRIGGER trg_ortho_visits_session_chk BEFORE INSERT OR UPDATE OF session_id, patient_id, doctor_id ON public.ortho_visits
  FOR EACH ROW EXECUTE FUNCTION public._ortho_visit_session_chk();

COMMENT ON COLUMN public.ortho_visits.session_id IS
  'الجلسةُ التي سُجّل بها رسمُ هذه الزيارة (M254) — المالُ بسجل الجلسات وحده؛ حذفُ الجلسة يُفرغ الربط ولا يحذف الزيارة.';

COMMIT;

-- Verification (Rule #238):
-- SELECT pg_get_constraintdef(oid) FROM pg_constraint WHERE conrelid = 'public.ortho_visits'::regclass AND contype = 'f' AND pg_get_constraintdef(oid) LIKE '%ledger_sessions%';
--   → FOREIGN KEY (session_id) REFERENCES ledger_sessions(id) ON DELETE SET NULL
