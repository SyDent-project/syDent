-- ═════════════════════════════════════════════════════════════════════════════════════════════
-- Migration 240 — ج3: الموافقاتُ تقرأ البدائلَ مجموعةً مجموعة
-- Date: 3 December 2026 | Idempotent: yes (CREATE OR REPLACE) | Needs M239 (_plan_open_groups) | rollback-tested first
--
-- WHY: _consent_sync (M225) still used the pre-ج1 patient-wide rule: every alternative of the patient was skipped
--   while «>1 distinct plan_option» existed anywhere — so an item whose own group is closed (a lone letter) waited
--   for an unrelated tooth, and pending consents of a closed group were dropped when another tooth opened.
-- WHAT: the live M225 function literally, with «v_opts <= 1 OR s.plan_option IS NULL OR s.plan_option NOT BETWEEN
--   1 AND 3» replaced (both places) by «not an alternative of a still-open group» (M239 _plan_open_groups — the
--   patient-card rule). Fixed (adopted) items behave exactly as before. Legacy rows (no plan_group) form the
--   patient-wide group 'P', which is the old rule for them.
-- SAFETY: same signature, SECURITY DEFINER, search_path, advisory lock and grants; reads ledger_sessions only.
-- ROLLBACK: re-run 225_consent_planned_only.sql.
-- ═════════════════════════════════════════════════════════════════════════════════════════════

BEGIN;

CREATE OR REPLACE FUNCTION public._consent_sync(p_owner UUID, p_patient UUID)
RETURNS INT
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public
AS $$
DECLARE
  v_open   TEXT[];   -- M239: open alternatives groups (replaces v_opts)
  v_n      INT := 0;
  t        RECORD;
  c        RECORD;
  v_ids    UUID[];
  v_new    UUID[];
  v_keep   UUID[];
  v_teeth  TEXT;
  v_name   TEXT;
  v_cid    UUID;
BEGIN
  IF p_owner IS NULL OR p_patient IS NULL THEN RETURN 0; END IF;
  PERFORM 1 FROM public.patients p WHERE p.id = p_patient AND p.doctor_id = p_owner;
  IF NOT FOUND THEN RETURN 0; END IF;

  -- serialise per patient: two tabs / the portal and the clinic never double-insert
  PERFORM pg_advisory_xact_lock(hashtextextended('consent_sync:' || p_patient::text, 0));

  -- M239: an alternative is skipped only while ITS group is still open (≥2 letters) — not while any group anywhere is
  v_open := public._plan_open_groups(p_owner, p_patient);

  -- (a) drop from auto pending consents the treatments that left the plan (deleted, or an unadopted alternative)
  FOR c IN
    SELECT pc.id, pc.session_ids, pc.treatment_key FROM public.patient_consents pc
     WHERE pc.owner_id = p_owner AND pc.patient_id = p_patient AND pc.status = 'pending' AND pc.auto
     FOR UPDATE
  LOOP
    SELECT COALESCE(array_agg(s.id ORDER BY s.created_at, s.id), '{}') INTO v_keep
      FROM public.ledger_sessions s
     WHERE s.id = ANY (c.session_ids) AND s.doctor_id = p_owner AND s.patient_id = p_patient
       AND s.parent_id IS NULL
       AND s.treatment_key = c.treatment_key
       -- M221: a treatment done before its consent was signed keeps the consent pending (the clinic sees
       -- it is missing); only a planned row of an unadopted alternative, or a deleted row, drops out.
       AND (COALESCE(s.status, 'completed') = 'completed'
            OR (COALESCE(s.status, 'completed') = 'planned'
                AND NOT (COALESCE(s.plan_option, 0) BETWEEN 1 AND 3 AND COALESCE(s.plan_group::text, 'P') = ANY (v_open))))
       AND EXISTS (SELECT 1 FROM public.consent_templates ct
                    WHERE ct.owner_id = p_owner AND ct.treatment_key = s.treatment_key);
    IF cardinality(v_keep) = 0 THEN
      DELETE FROM public.patient_consents WHERE id = c.id;
      v_n := v_n + 1;
    ELSIF cardinality(v_keep) <> cardinality(c.session_ids) THEN
      SELECT string_agg(x.tn, '، ' ORDER BY x.tn) INTO v_teeth
        FROM (SELECT DISTINCT NULLIF(btrim(s.tooth_num), '') tn FROM public.ledger_sessions s WHERE s.id = ANY (v_keep)) x
       WHERE x.tn IS NOT NULL;
      UPDATE public.patient_consents SET session_ids = v_keep, teeth = left(v_teeth, 300) WHERE id = c.id;
      v_n := v_n + 1;
    END IF;
  END LOOP;

  -- (b) add what is planned, has a template, and is not covered by a consent of any status —
  --     a consent the clinic cancelled is never generated again for the same sessions (kept from M224)
  FOR t IN
    SELECT ct.treatment_key, ct.title, ct.body FROM public.consent_templates ct WHERE ct.owner_id = p_owner
  LOOP
    SELECT COALESCE(array_agg(s.id ORDER BY s.created_at, s.id), '{}') INTO v_ids
      FROM public.ledger_sessions s
     WHERE s.doctor_id = p_owner AND s.patient_id = p_patient
       AND COALESCE(s.status, 'completed') = 'planned' AND s.parent_id IS NULL
       AND s.treatment_key = t.treatment_key
       AND NOT (COALESCE(s.plan_option, 0) BETWEEN 1 AND 3 AND COALESCE(s.plan_group::text, 'P') = ANY (v_open));
    IF cardinality(v_ids) = 0 THEN CONTINUE; END IF;

    SELECT COALESCE(array_agg(x), '{}') INTO v_new
      FROM unnest(v_ids) x
     WHERE NOT EXISTS (SELECT 1 FROM public.patient_consents pc
                        WHERE pc.owner_id = p_owner AND pc.patient_id = p_patient
                          AND pc.status IN ('pending','signed','void') AND x = ANY (pc.session_ids));   -- void covers too (M224)
    IF cardinality(v_new) = 0 THEN CONTINUE; END IF;

    v_cid := NULL;
    SELECT pc.id, pc.session_ids || v_new INTO v_cid, v_keep FROM public.patient_consents pc
     WHERE pc.owner_id = p_owner AND pc.patient_id = p_patient AND pc.treatment_key = t.treatment_key
       AND pc.status = 'pending' AND pc.auto LIMIT 1;
    IF v_cid IS NULL THEN v_keep := v_new; END IF;

    SELECT string_agg(x.tn, '، ' ORDER BY x.tn) INTO v_teeth
      FROM (SELECT DISTINCT NULLIF(btrim(s.tooth_num), '') tn FROM public.ledger_sessions s WHERE s.id = ANY (v_keep)) x
     WHERE x.tn IS NOT NULL;
    SELECT tr.name INTO v_name FROM public.treatments tr
     WHERE tr.doctor_id = p_owner AND tr.treatment_key = t.treatment_key LIMIT 1;

    IF v_cid IS NOT NULL THEN
      UPDATE public.patient_consents SET session_ids = v_keep, teeth = left(v_teeth, 300) WHERE id = v_cid;
    ELSE
      INSERT INTO public.patient_consents (owner_id, patient_id, treatment_key, treatment_name, title, body, teeth, session_ids, auto)
      VALUES (p_owner, p_patient, t.treatment_key, left(v_name, 120), t.title, t.body, left(v_teeth, 300), v_keep, true);
    END IF;
    v_n := v_n + 1;
  END LOOP;

  RETURN v_n;
END; $$;
REVOKE ALL ON FUNCTION public._consent_sync(uuid, uuid) FROM PUBLIC, anon, authenticated;

COMMIT;
