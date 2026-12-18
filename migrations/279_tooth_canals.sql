-- ═════════════════════════════════════════════════════════════════════════════════════════════
-- Migration 279 — أطوال الأقنية: بطاقةُ «أقنية السن» للمعالجة اللبية
-- Date: 18 December 2026 | Idempotent: yes | Applied via Supabase MCP (rollback-tested first)
--
-- WHY: the owner's request (17–18/12/2026): «بدي ضيف ميزة لعلاجات العصب بحيث اقدر حدد اطوال الاقنية»,
--   then «ازا في اقنية اضافية كمان نضيفة وباي جهة (وحشي انسي حنكي لساني…)». Reviewed first: the general
--   systems (Open Dental · Dentrix · CareStack) keep endodontic detail in note templates only; the endodontic
--   systems (TDO · DSN · wioclinic) record working length, final file, taper and obturation PER CANAL; an Arabic
--   competitor (Sijili Care) now records each canal's length in mm with extra canals.
--
-- WHAT:
--   tooth_canals   one CARD per tooth — not per session: the canals of the tooth, each with its root, its side
--                  (M · D · B · L · MB · ML · DB · DL · MM · DM, or C for the single canal) and an index for a
--                  second canal on the same side (MB2), its working length in mm, coronal reference point, final
--                  file/taper, master cone, state (calcified · separated instrument · not treated), a note,
--                  and flags for an extra root (radix) and an X-ray estimate. Per tooth: the method (apex locator ·
--                  radiograph · both), a C-shaped flag, the session/doctor/date it was measured at, a note.
--                  state 'active' = the current card (one per tooth); 'previous' = the card of a treatment that
--                  was retreated, kept as a reference (tooth_canals_save p_new).
--   tooth_canals_save   one atomic write of the whole card, with an optimistic check (p_expect = the updated_at
--                  the page read) so a second device's edit is never silently overwritten.
--   Cleanup:       deleting the last root-canal session of a tooth deletes that tooth's cards (AFTER DELETE
--                  trigger on ledger_sessions — clinical rows only; it reads and writes nothing financial).
--   Clinical documentation only — no financial reader touches it.
--
-- SECURITY: RLS owner-only (doctor_id = auth.uid(), the clinical-table convention) with an ownership check on the
--   patient; the guard checks the session (same owner · patient · tooth) and the doctor (of this clinic);
--   subscription gate (M141); no anon grant; the RPC is SECURITY INVOKER (RLS applies). Realtime publication.
--
-- ROLLBACK: DROP TRIGGER IF EXISTS trg_ledger_sessions_canals_cleanup ON public.ledger_sessions;
--           DROP FUNCTION IF EXISTS public._canals_session_cleanup();
--           DROP FUNCTION IF EXISTS public.tooth_canals_save(uuid, text, uuid, timestamptz, jsonb, text, boolean, uuid, uuid, date, text, boolean);
--           ALTER PUBLICATION supabase_realtime DROP TABLE public.tooth_canals;
--           DROP TABLE IF EXISTS public.tooth_canals;
--           DROP FUNCTION IF EXISTS public._canals_guard();
--           DROP FUNCTION IF EXISTS public._canals_ok(jsonb);
--   (clients before this release never read or write it; pp-canals.js treats a missing table as «not available yet».)
-- ═════════════════════════════════════════════════════════════════════════════════════════════

BEGIN;

-- ── 1) the canal list shape (IMMUTABLE, used by a CHECK constraint) — pp-canals.js cnCanalsOk mirrors it ─────
-- An array of 1–8 objects. Keys: r s i (required) · wl ref f tp cone st n rx e nm (optional, null allowed).
--   r   'R1' | 'R2' | 'R3'                       the root
--   s   C M D B L MB ML DB DL MM DM               the side (L = palatal on the upper jaw, lingual on the lower)
--   i   1–3                                       second/third canal on the same root and side (MB2)
--   wl  5–40 mm, one decimal                      working length
--   ref IE CT BC LC MBC DBC MLC DLC AC RS         coronal reference point
--   f   ISO size 6–140 · tp taper 0.02–0.12 · cone ISO size 6–140
--   st  'calc' | 'sep' | 'untreated'              calcified · separated instrument · not treated
--   n   note ≤ 120 · nm custom name ≤ 24 · rx extra root (true) · e X-ray estimate (true)
-- (r, s, i) is unique within the card.
CREATE OR REPLACE FUNCTION public._canals_ok(p JSONB)
RETURNS BOOLEAN
LANGUAGE plpgsql IMMUTABLE SET search_path = public
AS $$
DECLARE e JSONB; k TEXT; seen TEXT[] := ARRAY[]::text[]; id TEXT; v NUMERIC;
BEGIN
  IF p IS NULL OR jsonb_typeof(p) <> 'array' THEN RETURN false; END IF;
  IF jsonb_array_length(p) < 1 OR jsonb_array_length(p) > 8 THEN RETURN false; END IF;
  FOR e IN SELECT x.v FROM jsonb_array_elements(p) AS x(v) LOOP
    IF jsonb_typeof(e) <> 'object' THEN RETURN false; END IF;
    FOR k IN SELECT jsonb_object_keys(e) LOOP
      IF k NOT IN ('r', 's', 'i', 'wl', 'ref', 'f', 'tp', 'cone', 'st', 'n', 'rx', 'e', 'nm') THEN RETURN false; END IF;
    END LOOP;
    IF jsonb_typeof(e -> 'r') IS DISTINCT FROM 'string' OR (e ->> 'r') NOT IN ('R1', 'R2', 'R3') THEN RETURN false; END IF;
    IF jsonb_typeof(e -> 's') IS DISTINCT FROM 'string'
       OR (e ->> 's') NOT IN ('C', 'M', 'D', 'B', 'L', 'MB', 'ML', 'DB', 'DL', 'MM', 'DM') THEN RETURN false; END IF;
    IF jsonb_typeof(e -> 'i') IS DISTINCT FROM 'number' OR (e ->> 'i')::numeric NOT IN (1, 2, 3) THEN RETURN false; END IF;
    id := (e ->> 'r') || ':' || (e ->> 's') || ':' || (e ->> 'i');
    IF id = ANY (seen) THEN RETURN false; END IF;
    seen := seen || id;
    IF e ? 'wl' AND jsonb_typeof(e -> 'wl') <> 'null' THEN
      IF jsonb_typeof(e -> 'wl') <> 'number' THEN RETURN false; END IF;
      v := (e ->> 'wl')::numeric;
      IF v < 5 OR v > 40 OR v * 10 <> trunc(v * 10) THEN RETURN false; END IF;
    END IF;
    IF e ? 'ref' AND jsonb_typeof(e -> 'ref') <> 'null'
       AND (jsonb_typeof(e -> 'ref') <> 'string'
            OR (e ->> 'ref') NOT IN ('IE', 'CT', 'BC', 'LC', 'MBC', 'DBC', 'MLC', 'DLC', 'AC', 'RS')) THEN RETURN false; END IF;
    FOREACH k IN ARRAY ARRAY['f', 'cone'] LOOP
      IF e ? k AND jsonb_typeof(e -> k) <> 'null' THEN
        IF jsonb_typeof(e -> k) <> 'number' THEN RETURN false; END IF;
        v := (e ->> k)::numeric;
        IF v <> trunc(v) OR v < 6 OR v > 140 THEN RETURN false; END IF;
      END IF;
    END LOOP;
    IF e ? 'tp' AND jsonb_typeof(e -> 'tp') <> 'null' THEN
      IF jsonb_typeof(e -> 'tp') <> 'number' THEN RETURN false; END IF;
      v := (e ->> 'tp')::numeric;
      IF v < 0.02 OR v > 0.12 OR v * 100 <> trunc(v * 100) THEN RETURN false; END IF;
    END IF;
    IF e ? 'st' AND jsonb_typeof(e -> 'st') <> 'null'
       AND (jsonb_typeof(e -> 'st') <> 'string' OR (e ->> 'st') NOT IN ('calc', 'sep', 'untreated')) THEN RETURN false; END IF;
    IF e ? 'n' AND jsonb_typeof(e -> 'n') <> 'null'
       AND (jsonb_typeof(e -> 'n') <> 'string' OR char_length(e ->> 'n') > 120) THEN RETURN false; END IF;
    IF e ? 'nm' AND jsonb_typeof(e -> 'nm') <> 'null'
       AND (jsonb_typeof(e -> 'nm') <> 'string' OR char_length(btrim(e ->> 'nm')) NOT BETWEEN 1 AND 24) THEN RETURN false; END IF;
    FOREACH k IN ARRAY ARRAY['rx', 'e'] LOOP
      IF e ? k AND jsonb_typeof(e -> k) <> 'null' AND jsonb_typeof(e -> k) <> 'boolean' THEN RETURN false; END IF;
    END LOOP;
  END LOOP;
  RETURN true;
END $$;
REVOKE ALL ON FUNCTION public._canals_ok(JSONB) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public._canals_ok(JSONB) TO authenticated, service_role;

-- ── 2) the table ───────────────────────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS public.tooth_canals (
  id           UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  doctor_id    UUID NOT NULL REFERENCES auth.users(id)             ON DELETE CASCADE,
  patient_id   UUID NOT NULL REFERENCES public.patients(id)        ON DELETE CASCADE,
  tooth_num    TEXT NOT NULL CHECK (tooth_num ~ '^[1-8][1-8][1-4]?$'),     -- FDI (permanent · primary) or a supernumerary code
  state        TEXT NOT NULL DEFAULT 'active' CHECK (state IN ('active', 'previous')),
  canals       JSONB NOT NULL,
  method       TEXT CHECK (method IS NULL OR method IN ('eal', 'xray', 'both')),
  c_shaped     BOOLEAN NOT NULL DEFAULT false,
  session_id   UUID REFERENCES public.ledger_sessions(id)          ON DELETE SET NULL,   -- the session it was measured at
  provider_id  UUID,                                                -- clinic_doctors.id (checked by the guard)
  measured_on  DATE,
  note         TEXT CHECK (note IS NULL OR char_length(note) <= 300),
  archived_at  TIMESTAMPTZ,
  created_by   TEXT CHECK (created_by IS NULL OR char_length(created_by) <= 80),
  created_at   TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at   TIMESTAMPTZ NOT NULL DEFAULT now(),
  CONSTRAINT tooth_canals_canals_chk   CHECK (public._canals_ok(canals)),
  CONSTRAINT tooth_canals_archived_chk CHECK ((state = 'previous') = (archived_at IS NOT NULL))
);
-- one current card per tooth
CREATE UNIQUE INDEX IF NOT EXISTS uq_tooth_canals_active ON public.tooth_canals (doctor_id, patient_id, tooth_num) WHERE state = 'active';
CREATE INDEX IF NOT EXISTS idx_tooth_canals_patient    ON public.tooth_canals (patient_id, tooth_num);
CREATE INDEX IF NOT EXISTS idx_tooth_canals_session    ON public.tooth_canals (session_id) WHERE session_id IS NOT NULL;

-- ── 3) the guard: fixed identity · the session and the doctor belong here · no future date ────
CREATE OR REPLACE FUNCTION public._canals_guard()
RETURNS TRIGGER
LANGUAGE plpgsql SET search_path = public
AS $$
BEGIN
  IF TG_OP = 'UPDATE' AND (NEW.doctor_id IS DISTINCT FROM OLD.doctor_id OR NEW.patient_id IS DISTINCT FROM OLD.patient_id
                           OR NEW.tooth_num IS DISTINCT FROM OLD.tooth_num) THEN
    RAISE EXCEPTION 'canals_fixed' USING ERRCODE = '23514';
  END IF;
  IF NEW.session_id IS NOT NULL AND (TG_OP = 'INSERT' OR NEW.session_id IS DISTINCT FROM OLD.session_id)
     AND NOT EXISTS (SELECT 1 FROM public.ledger_sessions s
                      WHERE s.id = NEW.session_id AND s.doctor_id = NEW.doctor_id AND s.patient_id = NEW.patient_id
                        AND s.tooth_num = NEW.tooth_num) THEN
    RAISE EXCEPTION 'canals_session_invalid' USING ERRCODE = '23514';
  END IF;
  IF NEW.provider_id IS NOT NULL AND (TG_OP = 'INSERT' OR NEW.provider_id IS DISTINCT FROM OLD.provider_id)
     AND NOT EXISTS (SELECT 1 FROM public.clinic_doctors d WHERE d.id = NEW.provider_id AND d.owner_id = NEW.doctor_id) THEN
    RAISE EXCEPTION 'canals_provider_invalid' USING ERRCODE = '23514';
  END IF;
  IF NEW.measured_on IS NOT NULL AND (TG_OP = 'INSERT' OR NEW.measured_on IS DISTINCT FROM OLD.measured_on)
     AND NEW.measured_on > (now() AT TIME ZONE 'Asia/Damascus')::date THEN
    RAISE EXCEPTION 'canals_date_future' USING ERRCODE = '23514';
  END IF;
  IF NEW.note IS NOT NULL AND btrim(NEW.note) = '' THEN NEW.note := NULL; END IF;
  RETURN NEW;
END $$;
REVOKE ALL ON FUNCTION public._canals_guard() FROM PUBLIC, anon;

DROP TRIGGER IF EXISTS trg_tooth_canals_guard ON public.tooth_canals;
CREATE TRIGGER trg_tooth_canals_guard BEFORE INSERT OR UPDATE ON public.tooth_canals
  FOR EACH ROW EXECUTE FUNCTION public._canals_guard();
DROP TRIGGER IF EXISTS trg_tooth_canals_updated_at ON public.tooth_canals;
CREATE TRIGGER trg_tooth_canals_updated_at BEFORE UPDATE ON public.tooth_canals
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

-- ── 4) RLS · grants · subscription gate ───────────────────────────────────────────────────────
ALTER TABLE public.tooth_canals ENABLE ROW LEVEL SECURITY;
DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE schemaname = 'public' AND tablename = 'tooth_canals' AND policyname = 'tooth_canals_owner_all') THEN
    CREATE POLICY tooth_canals_owner_all ON public.tooth_canals
      USING (doctor_id = (SELECT auth.uid()))
      WITH CHECK (doctor_id = (SELECT auth.uid())
                  AND EXISTS (SELECT 1 FROM public.patients p WHERE p.id = patient_id AND p.doctor_id = (SELECT auth.uid())));
  END IF;
END $$;
REVOKE ALL ON public.tooth_canals FROM anon;
SELECT public._sub_guard_table('public.tooth_canals');

COMMENT ON TABLE public.tooth_canals IS
  'أطوالُ الأقنية (M279): بطاقةٌ لكل سن — أقنيتُه بجذرها وجهتها وطولِ العمل والمرجع والمبرد والقمع؛ active = الحالية (واحدةٌ لكل سن) · previous = معالجةٌ سابقة أُعيدت. توثيقٌ سريري فقط، لا يُحسب منه مال.';
COMMENT ON COLUMN public.tooth_canals.canals IS
  'M279: [{r,s,i,wl,ref,f,tp,cone,st,n,rx,e,nm}] — الجذر R1–R3 · الجهة C/M/D/B/L/MB/ML/DB/DL/MM/DM (L حنكي بالعلوي لساني بالسفلي) · i رقمُ القناة الثانية بالجهة (MB2) · wl طولُ العمل بالمم · ref المرجع التاجي · f/tp آخرُ مبرد واستدقاقه · cone القمع · st calc/sep/untreated · rx جذرٌ إضافي · e تقديرٌ من الأشعة · nm اسمٌ حرّ. يتحقق منه _canals_ok.';

-- ── 5) the atomic save ────────────────────────────────────────────────────────────────────────
--   p_id NULL  ⇒ the first card of the tooth (refused if a current card appeared meanwhile: canals_exists)
--   p_id SET   ⇒ update that current card, only if its updated_at is still p_expect (canals_stale)
--   p_new TRUE ⇒ retreatment: the current card (p_id, checked the same way) becomes 'previous' and a new
--                current card is written — in one transaction.
CREATE OR REPLACE FUNCTION public.tooth_canals_save(
  p_patient   UUID,
  p_tooth     TEXT,
  p_id        UUID,
  p_expect    TIMESTAMPTZ,
  p_canals    JSONB,
  p_method    TEXT,
  p_c_shaped  BOOLEAN,
  p_session   UUID,
  p_provider  UUID,
  p_on        DATE,
  p_note      TEXT,
  p_new       BOOLEAN DEFAULT false
)
RETURNS JSONB
LANGUAGE plpgsql SECURITY INVOKER SET search_path = public
AS $$
DECLARE
  v_uid  UUID := auth.uid();
  cur    public.tooth_canals%ROWTYPE;
  r      public.tooth_canals%ROWTYPE;
  v_by   TEXT;
BEGIN
  IF v_uid IS NULL THEN RAISE EXCEPTION 'canals_auth' USING ERRCODE = '42501'; END IF;
  IF NOT EXISTS (SELECT 1 FROM public.patients p WHERE p.id = p_patient AND p.doctor_id = v_uid) THEN
    RAISE EXCEPTION 'canals_patient' USING ERRCODE = 'P0002';
  END IF;
  SELECT * INTO cur FROM public.tooth_canals
   WHERE doctor_id = v_uid AND patient_id = p_patient AND tooth_num = p_tooth AND state = 'active' FOR UPDATE;
  IF FOUND THEN
    IF p_id IS NULL THEN RAISE EXCEPTION 'canals_exists' USING ERRCODE = 'P0001'; END IF;
    IF cur.id <> p_id OR p_expect IS NULL OR cur.updated_at <> p_expect THEN
      RAISE EXCEPTION 'canals_stale' USING ERRCODE = 'P0001';
    END IF;
  ELSIF p_id IS NOT NULL THEN
    RAISE EXCEPTION 'canals_stale' USING ERRCODE = 'P0001';
  END IF;
  v_by := NULLIF(btrim(COALESCE(current_setting('request.jwt.claims', true)::jsonb ->> 'email', '')), '');

  IF cur.id IS NOT NULL AND NOT COALESCE(p_new, false) THEN
    UPDATE public.tooth_canals
       SET canals = p_canals, method = p_method, c_shaped = COALESCE(p_c_shaped, false), session_id = p_session,
           provider_id = p_provider, measured_on = p_on, note = NULLIF(btrim(COALESCE(p_note, '')), '')
     WHERE id = cur.id
    RETURNING * INTO r;
  ELSE
    IF cur.id IS NOT NULL THEN
      UPDATE public.tooth_canals SET state = 'previous', archived_at = now() WHERE id = cur.id;
    END IF;
    INSERT INTO public.tooth_canals (doctor_id, patient_id, tooth_num, canals, method, c_shaped, session_id, provider_id,
                                     measured_on, note, created_by)
    VALUES (v_uid, p_patient, p_tooth, p_canals, p_method, COALESCE(p_c_shaped, false), p_session, p_provider,
            p_on, NULLIF(btrim(COALESCE(p_note, '')), ''), left(v_by, 80))
    RETURNING * INTO r;
  END IF;
  RETURN to_jsonb(r) || jsonb_build_object('archived', CASE WHEN COALESCE(p_new, false) AND cur.id IS NOT NULL THEN cur.id END);
END $$;
REVOKE ALL ON FUNCTION public.tooth_canals_save(uuid, text, uuid, timestamptz, jsonb, text, boolean, uuid, uuid, date, text, boolean) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.tooth_canals_save(uuid, text, uuid, timestamptz, jsonb, text, boolean, uuid, uuid, date, text, boolean) TO authenticated, service_role;

-- ── 6) cleanup: the last root-canal session of a tooth goes ⇒ its cards go ───────────────────
-- A root-canal session = a tooth session (not a follow-up, not a clinical condition) on a root code (R…) or of a
-- root treatment, and not a root post (M233). pp-canals.js cnIsEndoSession mirrors this.
CREATE OR REPLACE FUNCTION public._canals_session_cleanup()
RETURNS TRIGGER
LANGUAGE plpgsql SET search_path = public
AS $$
BEGIN
  IF OLD.tooth_num IS NULL OR OLD.patient_id IS NULL OR OLD.parent_id IS NOT NULL THEN RETURN NULL; END IF;
  IF NOT EXISTS (SELECT 1 FROM public.tooth_canals c
                  WHERE c.doctor_id = OLD.doctor_id AND c.patient_id = OLD.patient_id AND c.tooth_num = OLD.tooth_num) THEN
    RETURN NULL;
  END IF;
  IF EXISTS (SELECT 1 FROM public.ledger_sessions s
              WHERE s.doctor_id = OLD.doctor_id AND s.patient_id = OLD.patient_id AND s.tooth_num = OLD.tooth_num
                AND s.id <> OLD.id AND s.parent_id IS NULL AND COALESCE(s.status, 'completed') <> 'condition'
                AND (COALESCE(s.surface, '') ~ '^(R[123]){1,3}$'
                     OR EXISTS (SELECT 1 FROM public.treatments t
                                 WHERE t.doctor_id = s.doctor_id AND t.treatment_key = s.treatment_key AND t.target_part = 'root'))
                AND NOT EXISTS (SELECT 1 FROM public.treatments t
                                 WHERE t.doctor_id = s.doctor_id AND t.treatment_key = s.treatment_key AND t.root_post IS NOT NULL)) THEN
    RETURN NULL;
  END IF;
  DELETE FROM public.tooth_canals c
   WHERE c.doctor_id = OLD.doctor_id AND c.patient_id = OLD.patient_id AND c.tooth_num = OLD.tooth_num;
  RETURN NULL;
END $$;
REVOKE ALL ON FUNCTION public._canals_session_cleanup() FROM PUBLIC, anon;

DROP TRIGGER IF EXISTS trg_ledger_sessions_canals_cleanup ON public.ledger_sessions;
CREATE TRIGGER trg_ledger_sessions_canals_cleanup AFTER DELETE ON public.ledger_sessions
  FOR EACH ROW EXECUTE FUNCTION public._canals_session_cleanup();

-- Realtime — a second device sees the card change (SyLive, patient card)
DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_publication_tables
                  WHERE pubname = 'supabase_realtime' AND schemaname = 'public' AND tablename = 'tooth_canals') THEN
    ALTER PUBLICATION supabase_realtime ADD TABLE public.tooth_canals;
  END IF;
END $$;

COMMIT;

-- Verification (Rule #238):
-- SELECT policyname, cmd, permissive FROM pg_policies WHERE tablename = 'tooth_canals';   -- owner_all + 4 sub_gate_* (RESTRICTIVE)
-- SELECT has_table_privilege('anon', 'public.tooth_canals', 'select');                     -- false
-- SELECT 1 FROM pg_publication_tables WHERE pubname = 'supabase_realtime' AND tablename = 'tooth_canals';
