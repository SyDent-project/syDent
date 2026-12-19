-- ════════════════════════════════════════════════════════════════════════════
-- M280 — ختمُ النسخة الاحتياطية من الخادم + حدودُ الخطة عند «استرجاع الناقص» (19/12/2026)
-- ════════════════════════════════════════════════════════════════════════════
-- مراجعةُ M278 بطلب المالك كشفت ثغرتين:
--   ١) الختم كان يسجّله المتصفح (INSERT مباشر على backup_seals): صاحبُ جلسةٍ يستطيع أن يكتب ملفاً بيده،
--      يسجّل بصمته، ثم «يسترجعه» بمشغّلاتٍ مطفأة — صفوفٌ لم توجد قط (دفعاتٌ مثلاً).
--   ٢) الاسترجاع يطفئ كل مشغّلات الجدول، ومنها حدّا الخطة (enforce_patient_limit · enforce_employee_limit).
--
-- العلاج:
--   • backup_seal_chunk(p_text) — الخادم هو من يختم: يقبل القطعة فقط إن كانت أعمدتها هي أعمدة الجدول كلها
--     (عدا أعمدة الأسرار التي لا تُصدَّر) وكان كل صفٍّ فيها موجوداً الآن بالقاعدة لهذا الحساب بالقيم نفسها.
--     فالختم شهادةٌ من الخادم أن هذه القطعة حالةٌ حقيقية مرّت بها القاعدة — لا ما يقوله المتصفح.
--     متاحةٌ بوضع القراءة أيضاً (تنزيل النسخة قراءة)، وترفض 'none'.
--   • backup_seals: لا INSERT للعميل ولا سياسة إدراج — الكتابة من الدالة وحدها. وأي ختمٍ سجّله متصفحٌ
--     قبل هذه الهجرة يُحذف (غير موثوق).
--   • backup_restore_chunk: مشغّلاتُ حدود الخطة (enforce_*_limit) تبقى مفعّلة أثناء الإدخال؛ الصف الذي
--     يتجاوز الحد يُتخطّى ويُعدّ بـ'limited' بدل 'skipped'.
--   • _backup_tables() — قائمةُ الجداول (الجدول → عمود العيادة) بمكانٍ واحد للدالتين (مرآة DASH_BACKUP_TABLES).
--   • _backup_cols(t) + _backup_fix(r, cols) — أنواعُ الأعمدة تُقرأ مرةً للقطعة لا مرةً لكل صف، ونصٌّ بعمود
--     jsonb لا يُحوَّل إلا إن كان كائناً/مصفوفةً صالحة (قيمة jsonb نصية تبقى نصاً بدل أن تُسقط الصف).
--
-- scripts/prove-backup-self-restore.js يقرأ آخر تعريفٍ لكل دالة من migrations/ ويقارن القوائم حرفياً.
-- الرجوع: إعادة تطبيق migrations/278_backup_self_restore.sql ثم
--   DROP FUNCTION IF EXISTS public.backup_seal_chunk(text), public._backup_tables(), public._backup_cols(text), public._backup_fix(jsonb, jsonb);
-- ════════════════════════════════════════════════════════════════════════════

BEGIN;

-- ── 1) backup_seals: الكتابة للخادم وحده ─────────────────────────────────────
DROP POLICY IF EXISTS backup_seals_owner_insert ON public.backup_seals;
DROP POLICY IF EXISTS sub_gate_insert ON public.backup_seals;
DROP POLICY IF EXISTS sub_gate_update ON public.backup_seals;
DROP POLICY IF EXISTS sub_gate_delete ON public.backup_seals;
REVOKE INSERT, UPDATE, DELETE, TRUNCATE, REFERENCES, TRIGGER ON TABLE public.backup_seals FROM authenticated;
DELETE FROM public.backup_seals;   -- أختامٌ سجّلها المتصفح قبل M280 غير موثوقة

-- ── 2) القوائم والمساعدات ────────────────────────────────────────────────────
CREATE OR REPLACE FUNCTION public._backup_tables()
RETURNS jsonb
LANGUAGE sql IMMUTABLE
SET search_path = public
AS $$
  SELECT '{"clinic_settings":"owner_id","clinic_logos":"owner_id","clinic_doctors":"owner_id","clinic_employees":"owner_id","operatories":"doctor_id","clinic_resources":"owner_id","appointment_types":"doctor_id","treatments":"doctor_id","treatment_bundles":"owner_id","treatment_price_history":"owner_id","patient_seq":"owner_id","patients":"doctor_id","patient_intakes":"owner_id","patient_portals":"owner_id","consent_templates":"owner_id","patient_consents":"owner_id","appointments":"doctor_id","schedule_blocks":"doctor_id","staff_leaves":"owner_id","booking_requests":"clinic_id","portal_requests":"owner_id","ledger_sessions":"doctor_id","plan_rejected_items":"doctor_id","ledger_payments":"doctor_id","payment_splits":"doctor_id","payment_plans":"doctor_id","account_adjustments":"doctor_id","teeth_status":"doctor_id","teeth_status_history":"doctor_id","tooth_canals":"doctor_id","perio_exams":"doctor_id","perio_measurements":"doctor_id","ortho_cases":"doctor_id","ortho_visits":"doctor_id","clinical_note_templates":"owner_id","prescription_templates":"owner_id","prescriptions":"owner_id","prescription_items":"owner_id","post_op_templates":"owner_id","post_op_notes":"owner_id","implant_templates":"owner_id","implant_log":"owner_id","patient_recalls":"owner_id","patient_messages":"owner_id","patient_documents":"owner_id","ceph_analyses":"doctor_id","wa_message_templates":"owner_id","staff_messages":"owner_id","labs":"doctor_id","lab_order_templates":"owner_id","lab_orders":"doctor_id","lab_order_redos":"doctor_id","lab_payments":"doctor_id","expense_categories":"owner_id","expenses":"owner_id","provider_payouts":"owner_id","day_closings":"owner_id","inventory_suppliers":"owner_id","inventory_items":"owner_id","inventory_batches":"owner_id","inventory_movements":"owner_id","inventory_orders":"owner_id","inventory_order_lines":"owner_id","inventory_receipts":"owner_id","inventory_receipt_lines":"owner_id","inventory_counts":"owner_id","inventory_count_lines":"owner_id","treatment_materials":"owner_id"}'::jsonb
$$;
REVOKE ALL ON FUNCTION public._backup_tables() FROM PUBLIC, anon, authenticated;

-- أعمدة الجدول القابلة للإدخال (غير المولَّدة): العمود → نوعه
CREATE OR REPLACE FUNCTION public._backup_cols(t text)
RETURNS jsonb
LANGUAGE sql STABLE
SET search_path = public
AS $$
  SELECT coalesce(jsonb_object_agg(c.column_name, c.data_type), '{}'::jsonb)
    FROM information_schema.columns c
   WHERE c.table_schema = 'public' AND c.table_name = t AND c.is_generated <> 'ALWAYS'
$$;
REVOKE ALL ON FUNCTION public._backup_cols(text) FROM PUBLIC, anon, authenticated;

-- صفٌّ من الملف بشكل الجدول: مفاتيحُ ليست أعمدةً قابلة للإدخال تسقط، ونصُّ JSON (كائن/مصفوفة) بأعمدة
-- json/jsonb/المصفوفات يعود قيمة. نصٌّ لا يُقرأ كائناً أو مصفوفة يبقى نصاً.
DROP FUNCTION IF EXISTS public._backup_fix(text, jsonb);
CREATE OR REPLACE FUNCTION public._backup_fix(r jsonb, cols jsonb)
RETURNS jsonb
LANGUAGE plpgsql IMMUTABLE
SET search_path = public
AS $$
DECLARE o jsonb := '{}'::jsonb; k text; v jsonb; s text; p jsonb;
BEGIN
  FOR k, v IN SELECT e.key, e.value FROM jsonb_each(r) e LOOP
    IF NOT (cols ? k) THEN CONTINUE; END IF;
    IF cols ->> k IN ('json', 'jsonb', 'ARRAY') AND jsonb_typeof(v) = 'string' THEN
      s := v #>> '{}';
      IF left(ltrim(s), 1) IN ('{', '[') AND pg_input_is_valid(s, 'jsonb') THEN
        p := s::jsonb;
        IF jsonb_typeof(p) IN ('object', 'array') THEN v := p; END IF;
      END IF;
    END IF;
    o := o || jsonb_build_object(k, v);
  END LOOP;
  RETURN o;
END;
$$;
REVOKE ALL ON FUNCTION public._backup_fix(jsonb, jsonb) FROM PUBLIC, anon, authenticated;

-- ── 3) الختم من الخادم ───────────────────────────────────────────────────────
CREATE OR REPLACE FUNCTION public.backup_seal_chunk(p_text text)
RETURNS boolean
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  c_secret CONSTANT text := 'pin|hash|token|secret|password';   -- مرآة DASH_BACKUP_SECRET (index.html)
  v_uid  uuid := auth.uid();
  v_doc  jsonb; v_t text; v_h jsonb; v_rows jsonb; v_ten text; v_cols jsonb;
  v_want text[]; v_got text[]; v_drop text[]; v_objs jsonb[] := '{}'; v_obj jsonb; v_n int; i int;
BEGIN
  IF v_uid IS NULL THEN RAISE EXCEPTION 'not_authenticated' USING ERRCODE = '42501'; END IF;
  IF public.tenant_access_level(v_uid) = 'none' THEN RAISE EXCEPTION 'subscription_blocked' USING ERRCODE = '42501'; END IF;
  IF p_text IS NULL OR octet_length(p_text) > 8000000 THEN RETURN false; END IF;
  IF NOT pg_input_is_valid(p_text, 'jsonb') THEN RETURN false; END IF;
  v_doc := p_text::jsonb;
  IF jsonb_typeof(v_doc) <> 'object' OR v_doc ->> 'f' IS DISTINCT FROM 'sydent-seal/1' OR v_doc ->> 'u' IS DISTINCT FROM v_uid::text THEN RETURN false; END IF;
  v_t := v_doc ->> 't'; v_h := v_doc -> 'h'; v_rows := v_doc -> 'r';
  v_ten := public._backup_tables() ->> v_t;
  IF v_ten IS NULL OR jsonb_typeof(v_h) <> 'array' OR jsonb_typeof(v_rows) <> 'array' THEN RETURN false; END IF;
  IF jsonb_array_length(v_rows) = 0 OR jsonb_array_length(v_rows) > 300 THEN RETURN false; END IF;

  -- العناوين = كل أعمدة الجدول عدا الأسرار، بلا تكرار ولا زيادة ولا نقص
  SELECT array_agg(c.column_name::text ORDER BY c.column_name::text) INTO v_want
    FROM information_schema.columns c
   WHERE c.table_schema = 'public' AND c.table_name = v_t AND c.column_name !~* c_secret;
  SELECT array_agg(x ORDER BY x) INTO v_got FROM jsonb_array_elements_text(v_h) x;
  IF v_want IS NULL OR v_got IS DISTINCT FROM v_want THEN RETURN false; END IF;

  v_cols := public._backup_cols(v_t);
  SELECT coalesce(array_agg(c.column_name::text), '{}') INTO v_drop
    FROM information_schema.columns c
   WHERE c.table_schema = 'public' AND c.table_name = v_t
     AND (c.column_name ~* c_secret OR c.is_generated = 'ALWAYS');

  FOR i IN 0 .. jsonb_array_length(v_rows) - 1 LOOP
    IF jsonb_typeof(v_rows -> i) <> 'array' OR jsonb_array_length(v_rows -> i) <> jsonb_array_length(v_h) THEN RETURN false; END IF;
    SELECT jsonb_object_agg(h.v, v_rows -> i -> (h.n - 1)::int) INTO v_obj
      FROM jsonb_array_elements_text(v_h) WITH ORDINALITY h(v, n);
    IF v_obj ->> v_ten IS DISTINCT FROM v_uid::text THEN RETURN false; END IF;
    v_objs := v_objs || public._backup_fix(v_obj, v_cols);
  END LOOP;

  -- كل صفٍّ موجودٌ الآن لهذا الحساب بالقيم نفسها
  BEGIN
    EXECUTE format(
      'SELECT count(*)::int FROM unnest($1) o WHERE o IN (SELECT to_jsonb(t) - $3 FROM public.%I t WHERE t.%I = $2 %s)',
      v_t, v_ten,
      CASE WHEN v_cols ? 'id'
           THEN format('AND t.id = ANY (ARRAY(SELECT (jsonb_populate_record(null::public.%I, x)).id FROM unnest($1) x))', v_t)
           ELSE '' END)
      INTO v_n USING v_objs, v_uid, v_drop;
  EXCEPTION WHEN data_exception OR integrity_constraint_violation THEN
    RETURN false;
  END;
  IF v_n IS DISTINCT FROM jsonb_array_length(v_rows) THEN RETURN false; END IF;

  INSERT INTO public.backup_seals (owner_id, chunk_hash, backup_stamp)
  VALUES (v_uid, encode(sha256(convert_to(p_text, 'UTF8')), 'hex'), left(v_doc ->> 's', 40))
  ON CONFLICT DO NOTHING;
  RETURN true;
END;
$$;
REVOKE ALL ON FUNCTION public.backup_seal_chunk(text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.backup_seal_chunk(text) TO authenticated, service_role;

-- ── 4) الاسترجاع: حدودُ الخطة تبقى مفعّلة ─────────────────────────────────────
CREATE OR REPLACE FUNCTION public.backup_restore_chunk(p_text text, p_late boolean DEFAULT false)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  -- مرآة LATE_REFS (scripts/backup-restore.js): عمودٌ يشير إلى جدولٍ يُسترجع بعده
  c_late CONSTANT jsonb := '{"appointment_types":{"default_lab_id":"labs","default_treatment_id":"treatments"},"expenses":{"supplier_id":"inventory_suppliers"},"ledger_sessions":{"face_photo_id":"patient_documents"},"patient_documents":{"lab_order_id":"lab_orders"},"inventory_movements":{"count_id":"inventory_counts","receipt_id":"inventory_receipts"}}';
  v_uid  uuid := auth.uid();
  v_doc  jsonb; v_t text; v_h jsonb; v_rows jsonb; v_ten text; v_late jsonb; v_types jsonb;
  v_cols text; v_obj jsonb; v_n int; i int; k text; v_ref text; v_trg text;
  v_ins int := 0; v_have int := 0; v_skip int := 0; v_link int := 0; v_lim int := 0;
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
  v_ten := public._backup_tables() ->> v_t;
  IF v_ten IS NULL OR jsonb_typeof(v_h) <> 'array' OR jsonb_typeof(v_rows) <> 'array' THEN
    RAISE EXCEPTION 'backup_table_not_allowed' USING ERRCODE = '42501';
  END IF;
  v_late := coalesce(c_late -> v_t, '{}'::jsonb);
  v_types := public._backup_cols(v_t);

  PERFORM set_config('lock_timeout', '3s', true);
  EXECUTE format('ALTER TABLE public.%I DISABLE TRIGGER USER', v_t);
  -- حدود الخطة ليست مما يُطفأ: الاسترجاع لا يتجاوز عدد المرضى/الموظفين المسموح
  FOR v_trg IN
    SELECT tg.tgname FROM pg_trigger tg JOIN pg_proc p ON p.oid = tg.tgfoid
     WHERE tg.tgrelid = format('public.%I', v_t)::regclass AND NOT tg.tgisinternal AND p.proname ~ '^enforce_.*_limit$'
  LOOP
    EXECUTE format('ALTER TABLE public.%I ENABLE TRIGGER %I', v_t, v_trg);
  END LOOP;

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
          USING public._backup_fix(v_obj, v_types);
        GET DIAGNOSTICS v_n = ROW_COUNT;
        IF v_n > 0 THEN v_ins := v_ins + 1; ELSE v_have := v_have + 1; END IF;
      EXCEPTION
        WHEN check_violation THEN
          IF SQLERRM NOT LIKE 'PLAN\_LIMIT\_%' THEN v_skip := v_skip + 1;
          ELSE   -- مشغّل الحد يسبق فحص التعارض: صفٌّ موجودٌ أصلاً ليس «متجاوزاً للحد»
            v_n := 0;
            IF v_obj ? 'id' THEN
              EXECUTE format('SELECT count(*)::int FROM public.%I WHERE id::text = $1', v_t) INTO v_n USING v_obj ->> 'id';
            END IF;
            IF v_n > 0 THEN v_have := v_have + 1; ELSE v_lim := v_lim + 1; END IF;
          END IF;
        WHEN integrity_constraint_violation OR data_exception THEN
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
                            'inserted', v_ins, 'existing', v_have, 'skipped', v_skip, 'limited', v_lim, 'linked', v_link);
END;
$$;
REVOKE ALL ON FUNCTION public.backup_restore_chunk(text, boolean) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.backup_restore_chunk(text, boolean) TO authenticated, service_role;

COMMIT;
