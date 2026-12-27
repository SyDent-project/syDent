-- what the live audit_log stands on, before M298 (table, alert trigger and grants as in db/schema.sql)
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname='anon') THEN CREATE ROLE anon; END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname='authenticated') THEN CREATE ROLE authenticated; END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname='service_role') THEN CREATE ROLE service_role BYPASSRLS; END IF;
END $$;
CREATE SCHEMA auth;
CREATE TABLE auth.users (id uuid PRIMARY KEY);
CREATE FUNCTION auth.uid() RETURNS uuid LANGUAGE sql STABLE AS $$ SELECT nullif(current_setting('t.uid', true), '')::uuid $$;
CREATE TABLE public.clinic_employees (id uuid PRIMARY KEY, owner_id uuid REFERENCES auth.users(id) ON DELETE CASCADE);
CREATE TABLE public.patients (id uuid PRIMARY KEY, doctor_id uuid REFERENCES auth.users(id) ON DELETE CASCADE);
CREATE TABLE IF NOT EXISTS "public"."audit_log" (
    "id" "uuid" DEFAULT "gen_random_uuid"() NOT NULL,
    "owner_id" "uuid" NOT NULL,
    "employee_id" "uuid",
    "employee_name_snapshot" "text",
    "employee_role_snapshot" "text",
    "action_type" "text" NOT NULL,
    "entity_type" "text",
    "entity_id" "uuid",
    "patient_id" "uuid",
    "patient_name_snapshot" "text",
    "description" "text",
    "old_value" "jsonb",
    "new_value" "jsonb",
    "is_alert" boolean DEFAULT false NOT NULL,
    "alert_reason" "text",
    "is_archived" boolean DEFAULT false NOT NULL,
    "archived_at" timestamp with time zone,
    "created_at" timestamp with time zone DEFAULT "now"() NOT NULL
);
CREATE OR REPLACE FUNCTION "public"."detect_audit_alerts"() RETURNS "trigger"
    LANGUAGE "plpgsql" SECURITY DEFINER
    SET "search_path" TO 'public'
    AS $$
DECLARE
  v_old_price NUMERIC;
  v_new_price NUMERIC;
  v_pct_change NUMERIC;
  v_recent_count INT;
  v_payment_age_minutes NUMERIC;
  v_original_creation TIMESTAMPTZ;
  v_is_owner BOOLEAN := COALESCE(NEW.employee_role_snapshot, 'owner') = 'owner';   -- M166
BEGIN
  -- ── Rule 1: حذف دفعة بسرعة (M166: لغير المالك) ─────────────────────
  IF NOT v_is_owner AND NEW.action_type = 'payment.delete' AND NEW.old_value IS NOT NULL THEN
    BEGIN
      v_original_creation := (NEW.old_value->>'created_at')::TIMESTAMPTZ;
      IF v_original_creation IS NOT NULL THEN
        v_payment_age_minutes := EXTRACT(EPOCH FROM (now() - v_original_creation)) / 60;
        IF v_payment_age_minutes < 60 THEN
          NEW.is_alert := TRUE;
          NEW.alert_reason := 'حذف دفعة بعد ' || ROUND(v_payment_age_minutes)::TEXT
                              || ' دقيقة فقط من إنشائها';
        END IF;
      END IF;
    EXCEPTION WHEN OTHERS THEN
      NULL;
    END;
  END IF;

  -- ── Rule 2: تعديل سعر جلسة بأكثر من 50% (M166: لغير المالك) ──────
  IF NOT v_is_owner AND NEW.action_type = 'session.edit_price'
     AND NEW.old_value IS NOT NULL AND NEW.new_value IS NOT NULL THEN
    BEGIN
      v_old_price := (NEW.old_value->>'cost')::NUMERIC;
      v_new_price := (NEW.new_value->>'cost')::NUMERIC;
      IF v_old_price IS NOT NULL AND v_old_price > 0 AND v_new_price IS NOT NULL THEN
        v_pct_change := ABS(v_new_price - v_old_price) / v_old_price * 100;
        IF v_pct_change >= 50 THEN
          NEW.is_alert := TRUE;
          NEW.alert_reason := COALESCE(NEW.alert_reason || ' · ', '')
                              || 'تعديل سعر بنسبة ' || ROUND(v_pct_change)::TEXT || '%';
        END IF;
      END IF;
    EXCEPTION WHEN OTHERS THEN
      NULL;
    END;
  END IF;

  -- ── Rule 3: 5 تعديلات من نفس الموظف على نفس المريض اليوم (M166: لغير المالك · مرةً واحدة عند الخامس) ──
  IF NOT v_is_owner AND NEW.patient_id IS NOT NULL AND NEW.employee_id IS NOT NULL
     AND (NEW.action_type LIKE '%.delete' OR NEW.action_type LIKE '%.edit%') THEN
    SELECT COUNT(*) INTO v_recent_count
    FROM public.audit_log
    WHERE owner_id = NEW.owner_id
      AND employee_id = NEW.employee_id
      AND patient_id = NEW.patient_id
      AND (action_type LIKE '%.delete' OR action_type LIKE '%.edit%')
      AND created_at >= date_trunc('day', now())
      AND created_at < NEW.created_at;
    -- مرةً واحدة: عند بلوغ الخامس، وما لم يُطلَق تنبيهُ هذه المجموعة اليوم (يصمد أمام الإدراج الجماعي بالطابع نفسه)
    IF v_recent_count >= 4 AND NOT EXISTS (
         SELECT 1 FROM public.audit_log
          WHERE owner_id = NEW.owner_id AND employee_id = NEW.employee_id AND patient_id = NEW.patient_id
            AND is_alert AND alert_reason LIKE '%تعديلات أو أكثر من نفس الموظف%'
            AND created_at >= date_trunc('day', now())) THEN
      NEW.is_alert := TRUE;
      NEW.alert_reason := COALESCE(NEW.alert_reason || ' · ', '')
                          || '5 تعديلات أو أكثر من نفس الموظف على نفس المريض اليوم';
    END IF;
  END IF;

  -- ── Rule 4: حذف دفعة/جلسة من غير المالك (طبيب موظف أو سكرتيرة) — كما هو ──
  IF NEW.action_type IN ('payment.delete', 'session.delete')
     AND NEW.employee_role_snapshot IN ('doctor', 'secretary') THEN
    NEW.is_alert := TRUE;
    IF NEW.alert_reason IS NULL THEN
      NEW.alert_reason :=
        (CASE WHEN NEW.action_type = 'payment.delete' THEN 'حذف دفعة' ELSE 'حذف جلسة' END)
        || ' بواسطة '
        || (CASE NEW.employee_role_snapshot
              WHEN 'doctor'    THEN 'الطبيب'
              WHEN 'secretary' THEN 'السكرتيرة'
              ELSE 'موظف'
            END);
    END IF;
  END IF;

  RETURN NEW;
END;
$$;
CREATE OR REPLACE TRIGGER "trg_detect_audit_alerts" BEFORE INSERT ON "public"."audit_log" FOR EACH ROW EXECUTE FUNCTION "public"."detect_audit_alerts"();
ALTER TABLE public.audit_log ADD PRIMARY KEY (id),
  ADD CONSTRAINT audit_log_employee_id_fkey FOREIGN KEY (employee_id) REFERENCES public.clinic_employees(id) ON DELETE SET NULL,
  ADD CONSTRAINT audit_log_owner_id_fkey FOREIGN KEY (owner_id) REFERENCES auth.users(id) ON DELETE CASCADE,
  ADD CONSTRAINT audit_log_patient_id_fkey FOREIGN KEY (patient_id) REFERENCES public.patients(id) ON DELETE SET NULL;
ALTER TABLE public.audit_log ENABLE ROW LEVEL SECURITY;
CREATE POLICY audit_log_owner_all ON public.audit_log USING (owner_id = (SELECT auth.uid())) WITH CHECK (owner_id = (SELECT auth.uid()));
GRANT USAGE ON SCHEMA public, auth TO anon, authenticated, service_role;
GRANT ALL ON public.audit_log, public.clinic_employees, public.patients TO anon, authenticated, service_role;
CREATE FUNCTION public.delete_my_account() RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$ BEGIN DELETE FROM auth.users WHERE id = auth.uid(); END $$;
CREATE FUNCTION public.portal_like(p uuid) RETURNS void LANGUAGE sql SECURITY DEFINER SET search_path = public AS $$ INSERT INTO public.audit_log(owner_id, action_type, description) VALUES (p, 'patient.consent_sign', 'portal') $$;
INSERT INTO auth.users VALUES ('00000000-0000-0000-0000-00000000000a'), ('00000000-0000-0000-0000-00000000000b');
INSERT INTO public.clinic_employees VALUES ('00000000-0000-0000-0000-0000000000e1', '00000000-0000-0000-0000-00000000000a');
INSERT INTO public.patients VALUES ('00000000-0000-0000-0000-0000000000f1', '00000000-0000-0000-0000-00000000000a');
