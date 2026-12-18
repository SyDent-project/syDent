-- ════════════════════════════════════════════════════════════════════════════
-- M278 — «استرجاع الناقص» من ملف النسخة الاحتياطية بيد المالك (18/12/2026)
-- ════════════════════════════════════════════════════════════════════════════
-- طلبُ المالك: زرّ استرجاعٍ بالمنصة بدل الدعم وحده. الخيارُ الذي وافق عليه («ابدا»): استرجاعُ
-- الصفوف الناقصة فقط — لا يمسح ولا يغيّر صفاً موجوداً — من ملفٍّ مختومٍ لم يُعدَّل، للمالك وحده،
-- وبعد نسخةٍ تلقائية من الوضع الحالي. الاسترجاع الكامل يبقى عن طريق الدعم (scripts/backup-restore.js).
--
--   • backup_seals — ختمُ كل ملفٍّ ينزل من «💾 نسخة احتياطية»: الملفُّ يُقسم بالمتصفح إلى قطعٍ
--     (جدولٌ واحد · ≤300 صف · نصّ JSON ثابت الشكل «sydent-seal/1») وبصمةُ SHA-256 لكل قطعة
--     تُسجَّل هنا لحظةَ التنزيل. ملفٌّ عُدِّلت فيه خليةٌ واحدة لا تطابق قطعتُه أي بصمة ⇒ يُرفض.
--   • backup_restore_chunk(p_text, p_late) — SECURITY DEFINER: تستقبل نصَّ القطعة كما بُني من الملف،
--     وتحسب بصمتها بنفسها وتطلبها مسجّلةً لهذا الحساب، وتطلب كلَّ صفٍّ بعمود العيادة = الحساب،
--     وتطلب اشتراكاً كاملاً (tenant_access_level = 'full' — الدالة تتجاوز RLS وحارسَها).
--     الإدخال نفسه مسارُ الدعم المجرَّب: ON CONFLICT DO NOTHING · مشغّلاتُ الجدول تُطفأ وتعود بالمعاملة
--     نفسها · المفاتيح الخارجية مفعّلة. الفرق: كل صفٍّ بمعاملةٍ فرعية — صفٌّ يشير إلى شيءٍ غير موجود
--     (لم يختره المالك) يُتخطّى ويُعدّ بدل أن يُسقط القطعة كلها. الأعمدة المتقدّمة (LATE — مرآة
--     LATE_REFS بـscripts/backup-restore.js) تدخل فارغةً وتملؤها دعوةُ p_late = true بعد بقية الجداول.
--     lock_timeout 3s: إطفاءُ المشغّلات يقفل الجدول لحظةً — لا انتظارَ طويل يوقف المنصة.
--
-- القائمتان بالدالة مرآةٌ لـDASH_BACKUP_TABLES (index.html) ولـLATE_REFS — scripts/prove-backup-self-restore.js
-- يقارنهما حرفياً.
-- إضافية وقابلة للإعادة.
-- الرجوع:
--   DROP FUNCTION IF EXISTS public.backup_restore_chunk(text, boolean);
--   DROP FUNCTION IF EXISTS public._backup_fix(text, jsonb);
--   DROP TABLE IF EXISTS public.backup_seals;
-- ════════════════════════════════════════════════════════════════════════════

BEGIN;

CREATE TABLE IF NOT EXISTS public.backup_seals (
  owner_id     UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  chunk_hash   TEXT NOT NULL CHECK (chunk_hash ~ '^[0-9a-f]{64}$'),
  backup_stamp TEXT CHECK (backup_stamp IS NULL OR char_length(backup_stamp) <= 40),
  created_at   TIMESTAMPTZ NOT NULL DEFAULT now(),
  PRIMARY KEY (owner_id, chunk_hash)
);
COMMENT ON TABLE public.backup_seals IS 'M278: SHA-256 of every sealed chunk of a downloaded backup file — backup_restore_chunk restores only chunks whose text matches one of these.';

ALTER TABLE public.backup_seals ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS backup_seals_owner_select ON public.backup_seals;
CREATE POLICY backup_seals_owner_select ON public.backup_seals FOR SELECT TO authenticated
  USING (owner_id = (SELECT auth.uid()));
DROP POLICY IF EXISTS backup_seals_owner_insert ON public.backup_seals;
CREATE POLICY backup_seals_owner_insert ON public.backup_seals FOR INSERT TO authenticated
  WITH CHECK (owner_id = (SELECT auth.uid()));
SELECT public._sub_guard_table('public.backup_seals');

REVOKE ALL ON TABLE public.backup_seals FROM PUBLIC;
REVOKE ALL ON TABLE public.backup_seals FROM anon;
GRANT SELECT, INSERT ON TABLE public.backup_seals TO authenticated;
GRANT ALL ON TABLE public.backup_seals TO service_role;

-- صفٌّ من الملف بشكل الجدول الآن (نفس pg_temp.sydent_fix بسكربت الدعم): أعمدةٌ لم تعد موجودة
-- والأعمدة المولَّدة تسقط، ونصُّ JSON بأعمدة json/jsonb/المصفوفات يعود قيمة.
CREATE OR REPLACE FUNCTION public._backup_fix(t text, r jsonb)
RETURNS jsonb
LANGUAGE sql STABLE
SET search_path = public
AS $$
  SELECT coalesce(jsonb_object_agg(e.k, CASE WHEN c.data_type IN ('json','jsonb','ARRAY') AND jsonb_typeof(e.v) = 'string'
                                             THEN (e.v #>> '{}')::jsonb ELSE e.v END), '{}'::jsonb)
    FROM jsonb_each(r) e(k, v)
    JOIN information_schema.columns c
      ON c.table_schema = 'public' AND c.table_name = t AND c.column_name = e.k AND c.is_generated <> 'ALWAYS'
$$;
REVOKE ALL ON FUNCTION public._backup_fix(text, jsonb) FROM PUBLIC, anon, authenticated;

CREATE OR REPLACE FUNCTION public.backup_restore_chunk(p_text text, p_late boolean DEFAULT false)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  -- مرآة DASH_BACKUP_TABLES (index.html): الجدول → عمود العيادة
  c_tenant CONSTANT jsonb := '{"clinic_settings":"owner_id","clinic_logos":"owner_id","clinic_doctors":"owner_id","clinic_employees":"owner_id","operatories":"doctor_id","clinic_resources":"owner_id","appointment_types":"doctor_id","treatments":"doctor_id","treatment_bundles":"owner_id","treatment_price_history":"owner_id","patient_seq":"owner_id","patients":"doctor_id","patient_intakes":"owner_id","patient_portals":"owner_id","consent_templates":"owner_id","patient_consents":"owner_id","appointments":"doctor_id","schedule_blocks":"doctor_id","staff_leaves":"owner_id","booking_requests":"clinic_id","portal_requests":"owner_id","ledger_sessions":"doctor_id","plan_rejected_items":"doctor_id","ledger_payments":"doctor_id","payment_splits":"doctor_id","payment_plans":"doctor_id","account_adjustments":"doctor_id","teeth_status":"doctor_id","teeth_status_history":"doctor_id","tooth_canals":"doctor_id","perio_exams":"doctor_id","perio_measurements":"doctor_id","ortho_cases":"doctor_id","ortho_visits":"doctor_id","clinical_note_templates":"owner_id","prescription_templates":"owner_id","prescriptions":"owner_id","prescription_items":"owner_id","post_op_templates":"owner_id","post_op_notes":"owner_id","implant_templates":"owner_id","implant_log":"owner_id","patient_recalls":"owner_id","patient_messages":"owner_id","patient_documents":"owner_id","ceph_analyses":"doctor_id","wa_message_templates":"owner_id","staff_messages":"owner_id","labs":"doctor_id","lab_order_templates":"owner_id","lab_orders":"doctor_id","lab_order_redos":"doctor_id","lab_payments":"doctor_id","expense_categories":"owner_id","expenses":"owner_id","provider_payouts":"owner_id","day_closings":"owner_id","inventory_suppliers":"owner_id","inventory_items":"owner_id","inventory_batches":"owner_id","inventory_movements":"owner_id","inventory_orders":"owner_id","inventory_order_lines":"owner_id","inventory_receipts":"owner_id","inventory_receipt_lines":"owner_id","inventory_counts":"owner_id","inventory_count_lines":"owner_id","treatment_materials":"owner_id"}';
  -- مرآة LATE_REFS (scripts/backup-restore.js): عمودٌ يشير إلى جدولٍ يُسترجع بعده
  c_late CONSTANT jsonb := '{"appointment_types":{"default_lab_id":"labs","default_treatment_id":"treatments"},"expenses":{"supplier_id":"inventory_suppliers"},"ledger_sessions":{"face_photo_id":"patient_documents"},"patient_documents":{"lab_order_id":"lab_orders"},"inventory_movements":{"count_id":"inventory_counts","receipt_id":"inventory_receipts"}}';
  v_uid  uuid := auth.uid();
  v_doc  jsonb; v_t text; v_h jsonb; v_rows jsonb; v_ten text; v_late jsonb;
  v_cols text; v_obj jsonb; v_n int; i int; k text; v_ref text;
  v_ins int := 0; v_have int := 0; v_skip int := 0; v_link int := 0;
BEGIN
  IF v_uid IS NULL THEN RAISE EXCEPTION 'not_authenticated' USING ERRCODE = '42501'; END IF;
  IF public.tenant_access_level(v_uid) <> 'full' THEN RAISE EXCEPTION 'subscription_read_only' USING ERRCODE = '42501'; END IF;
  IF p_text IS NULL OR NOT EXISTS (
       SELECT 1 FROM public.backup_seals s
        WHERE s.owner_id = v_uid AND s.chunk_hash = encode(sha256(convert_to(p_text, 'UTF8')), 'hex')) THEN
    RAISE EXCEPTION 'backup_not_sealed' USING ERRCODE = '42501';
  END IF;
  v_doc := p_text::jsonb;
  IF v_doc ->> 'f' IS DISTINCT FROM 'sydent-seal/1' OR v_doc ->> 'u' IS DISTINCT FROM v_uid::text THEN
    RAISE EXCEPTION 'backup_other_account' USING ERRCODE = '42501';
  END IF;
  v_t := v_doc ->> 't'; v_h := v_doc -> 'h'; v_rows := v_doc -> 'r';
  v_ten := c_tenant ->> v_t;
  IF v_ten IS NULL OR jsonb_typeof(v_h) <> 'array' OR jsonb_typeof(v_rows) <> 'array' THEN
    RAISE EXCEPTION 'backup_table_not_allowed' USING ERRCODE = '42501';
  END IF;
  v_late := coalesce(c_late -> v_t, '{}'::jsonb);

  PERFORM set_config('lock_timeout', '3s', true);
  EXECUTE format('ALTER TABLE public.%I DISABLE TRIGGER USER', v_t);

  IF NOT p_late THEN
    SELECT string_agg(quote_ident(c.column_name), ', ' ORDER BY c.ordinal_position) INTO v_cols
      FROM information_schema.columns c
     WHERE c.table_schema = 'public' AND c.table_name = v_t AND c.is_generated <> 'ALWAYS'
       AND v_h ? c.column_name;
    IF v_cols IS NULL THEN RAISE EXCEPTION 'backup_no_columns' USING ERRCODE = '22023'; END IF;
    FOR i IN 0 .. jsonb_array_length(v_rows) - 1 LOOP
      SELECT jsonb_object_agg(h.v, coalesce(v_rows -> i -> (h.n - 1)::int, 'null'::jsonb)) INTO v_obj
        FROM jsonb_array_elements_text(v_h) WITH ORDINALITY h(v, n);
      IF v_obj ->> v_ten IS DISTINCT FROM v_uid::text THEN
        RAISE EXCEPTION 'backup_row_other_account' USING ERRCODE = '42501';
      END IF;
      FOR k IN SELECT jsonb_object_keys(v_late) LOOP
        IF v_obj ? k THEN v_obj := jsonb_set(v_obj, ARRAY[k], 'null'::jsonb); END IF;
      END LOOP;
      BEGIN
        EXECUTE format('INSERT INTO public.%I (%s) SELECT %s FROM jsonb_populate_record(null::public.%I, $1) ON CONFLICT DO NOTHING',
                       v_t, v_cols, v_cols, v_t)
          USING public._backup_fix(v_t, v_obj);
        GET DIAGNOSTICS v_n = ROW_COUNT;
        IF v_n > 0 THEN v_ins := v_ins + 1; ELSE v_have := v_have + 1; END IF;
      EXCEPTION WHEN integrity_constraint_violation OR data_exception THEN
        v_skip := v_skip + 1;   -- يشير إلى شيءٍ غير موجود الآن، أو لا يقبله الجدول بشكله الحالي
      END;
    END LOOP;
  ELSE
    IF NOT (v_h ? 'id') THEN RAISE EXCEPTION 'backup_no_columns' USING ERRCODE = '22023'; END IF;
    FOR k, v_ref IN SELECT e.key, e.value #>> '{}' FROM jsonb_each(v_late) e LOOP
      IF NOT (v_h ? k) THEN CONTINUE; END IF;
      EXECUTE format(
        'WITH v AS (SELECT x -> (SELECT (n - 1)::int FROM jsonb_array_elements_text($1) WITH ORDINALITY h(c, n) WHERE c = ''id'') #>> ''{}'' AS id, '
        || '               x -> (SELECT (n - 1)::int FROM jsonb_array_elements_text($1) WITH ORDINALITY h(c, n) WHERE c = %L) #>> ''{}'' AS ref '
        || '          FROM jsonb_array_elements($2) x), '
        || '     u AS (UPDATE public.%I t SET %I = r.id FROM v JOIN public.%I r ON r.id::text = v.ref '
        || '            WHERE t.id::text = v.id AND t.%I IS NULL AND t.%I = $3 RETURNING 1) '
        || 'SELECT count(*)::int FROM u', k, v_t, k, v_ref, k, v_ten)
        INTO v_n USING v_h, v_rows, v_uid;
      v_link := v_link + v_n;
    END LOOP;
  END IF;

  EXECUTE format('ALTER TABLE public.%I ENABLE TRIGGER USER', v_t);
  RETURN jsonb_build_object('table', v_t, 'rows', jsonb_array_length(v_rows),
                            'inserted', v_ins, 'existing', v_have, 'skipped', v_skip, 'linked', v_link);
END;
$$;
REVOKE ALL ON FUNCTION public.backup_restore_chunk(text, boolean) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.backup_restore_chunk(text, boolean) TO authenticated, service_role;

COMMIT;
