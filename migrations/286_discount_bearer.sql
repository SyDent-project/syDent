-- ═══════════════════════════════════════════════════════════════════════
-- M286 (20/12/2026) — مين بيتحمّل الخصم؟ (ج1)
--
-- طلبُ المالك (20/12/2026): «مو المفروض عند وضع الخصم يسأل هل يشمل نسبة أو أجر الطبيب أم عالعيادة فقط؟» ثم «موافق ابدا»
-- على الخطة (ج1 القاعدة والمودال · ج2 الحساب · ج3 العرض) وعلى التوصيتين: يشمل «إعدام الدين» أيضاً، والافتراضيُّ
-- لكل طبيب «على العيادة فقط» (الحسابُ الحالي حرفياً).
--
-- (1) clinic_doctors.discount_bearer — اختيارُ البطاقة الافتراضي: clinic · shared · provider (افتراضياً clinic).
-- (2) account_adjustments.bearer — لكل خصم/إعدام: clinic (على العيادة فقط) · shared (مشترك بنسبة الطبيب) ·
--     provider (على الطبيب كاملاً). NULL = صفٌّ قديم أو بلا جلسة ⇒ يُقرأ «على العيادة» (لا يتغيّر أيُّ رقمٍ قائم).
--     الاسترداد لا يحمله (نقدٌ خارج لا تخفيضُ شحنة).
-- (3) trg_session_link_account_adjustments (BEFORE INSERT/UPDATE) — حين يُربط الخصم بجلسة:
--     الجلسةُ للعيادة نفسها وللمريض نفسه · منجزة · بعملة الخصم · مجموعُ خصوماتها/إعداماتها ≤ سعرها ·
--     provider_id يُؤخذ من الجلسة لا من العميل · bearer افتراضياً clinic، و«مشترك/على الطبيب» تحتاج طبيباً على الجلسة.
--     صفٌّ بلا جلسة: shared/provider مرفوضان عند الإدراج، وبالتعديل ما لم يبقَ طبيبُه كما هو. الكتابةُ الداخلية
--     (pg_trigger_depth > 1: مزامنةُ (4) · فكُّ الجلسة بحذفها ON DELETE SET NULL) لا تُفحص — الخصمُ يبقى سجلاً بطبيبه.
-- (4) trg_session_provider_adjustments (AFTER UPDATE OF provider_id ON ledger_sessions) — تغييرُ طبيب الجلسة
--     (session_edit M271 أو غيره) ينقل خصوماتها معه، كما تنتقل payment_splits.
--
-- لا تغييرَ على صفٍّ قائم (الخصمان والإعدام الحيّان بلا جلسة). Rollback:
--   DROP TRIGGER IF EXISTS trg_session_provider_adjustments ON public.ledger_sessions;
--   DROP TRIGGER IF EXISTS trg_session_link_account_adjustments ON public.account_adjustments;
--   DROP FUNCTION IF EXISTS public.ledger_sessions_adjustments_provider_sync();
--   DROP FUNCTION IF EXISTS public.account_adjustments_session_link();
--   ALTER TABLE public.account_adjustments DROP CONSTRAINT IF EXISTS account_adjustments_bearer_valid, DROP COLUMN IF EXISTS bearer;
--   ALTER TABLE public.clinic_doctors DROP CONSTRAINT IF EXISTS clinic_doctors_discount_bearer_valid, DROP COLUMN IF EXISTS discount_bearer;
-- ═══════════════════════════════════════════════════════════════════════

BEGIN;

ALTER TABLE public.clinic_doctors ADD COLUMN IF NOT EXISTS discount_bearer text NOT NULL DEFAULT 'clinic';
ALTER TABLE public.clinic_doctors DROP CONSTRAINT IF EXISTS clinic_doctors_discount_bearer_valid;
ALTER TABLE public.clinic_doctors ADD CONSTRAINT clinic_doctors_discount_bearer_valid
  CHECK (discount_bearer = ANY (ARRAY['clinic', 'shared', 'provider']));

ALTER TABLE public.account_adjustments ADD COLUMN IF NOT EXISTS bearer text;
ALTER TABLE public.account_adjustments DROP CONSTRAINT IF EXISTS account_adjustments_bearer_valid;
ALTER TABLE public.account_adjustments ADD CONSTRAINT account_adjustments_bearer_valid
  CHECK (bearer IS NULL
         OR (bearer = ANY (ARRAY['clinic', 'shared', 'provider'])
             AND kind = ANY (ARRAY['discount', 'write_off'])));

CREATE OR REPLACE FUNCTION public.account_adjustments_session_link() RETURNS trigger
    LANGUAGE plpgsql
    SET search_path TO 'public'
    AS $$
DECLARE
  s      public.ledger_sessions%ROWTYPE;
  v_used NUMERIC;
BEGIN
  -- كتابةٌ داخلية (مزامنةُ طبيب الجلسة أدناه · فكُّ الجلسة بحذفها ON DELETE SET NULL) ⇒ لا فحص
  IF pg_trigger_depth() > 1 THEN RETURN NEW; END IF;
  IF NEW.session_id IS NULL THEN
    IF NEW.bearer IS NOT NULL AND NEW.bearer <> 'clinic'
       AND (TG_OP = 'INSERT' OR NEW.provider_id IS NULL OR NEW.provider_id IS DISTINCT FROM OLD.provider_id) THEN
      RAISE EXCEPTION 'adjustment_bearer_needs_session' USING ERRCODE = 'P0001';
    END IF;
    RETURN NEW;
  END IF;
  IF NEW.kind NOT IN ('discount', 'write_off') THEN
    RAISE EXCEPTION 'adjustment_session_kind' USING ERRCODE = 'P0001';
  END IF;
  SELECT * INTO s FROM public.ledger_sessions
   WHERE id = NEW.session_id AND doctor_id = NEW.doctor_id AND patient_id = NEW.patient_id;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'adjustment_session_invalid' USING ERRCODE = 'P0001';
  END IF;
  IF COALESCE(s.status, 'completed') <> 'completed' THEN
    RAISE EXCEPTION 'adjustment_session_not_completed' USING ERRCODE = 'P0001';
  END IF;
  IF NEW.currency IS DISTINCT FROM s.currency THEN
    RAISE EXCEPTION 'adjustment_session_currency' USING ERRCODE = 'P0001';
  END IF;
  SELECT COALESCE(sum(a.amount), 0) INTO v_used
    FROM public.account_adjustments a
   WHERE a.session_id = s.id AND a.doctor_id = NEW.doctor_id
     AND a.kind IN ('discount', 'write_off') AND a.id IS DISTINCT FROM NEW.id;
  IF v_used + NEW.amount > COALESCE(s.cost, 0) + 0.005 THEN
    RAISE EXCEPTION 'adjustment_exceeds_session:%', GREATEST(COALESCE(s.cost, 0) - v_used, 0) USING ERRCODE = 'P0001';
  END IF;
  NEW.provider_id := s.provider_id;
  NEW.bearer := COALESCE(NEW.bearer, 'clinic');
  IF NEW.bearer <> 'clinic' AND s.provider_id IS NULL THEN
    RAISE EXCEPTION 'adjustment_bearer_needs_provider' USING ERRCODE = 'P0001';
  END IF;
  RETURN NEW;
END $$;

ALTER FUNCTION public.account_adjustments_session_link() OWNER TO postgres;
REVOKE ALL ON FUNCTION public.account_adjustments_session_link() FROM PUBLIC, anon, authenticated;

DROP TRIGGER IF EXISTS trg_session_link_account_adjustments ON public.account_adjustments;
CREATE TRIGGER trg_session_link_account_adjustments
  BEFORE INSERT OR UPDATE ON public.account_adjustments
  FOR EACH ROW EXECUTE FUNCTION public.account_adjustments_session_link();

CREATE OR REPLACE FUNCTION public.ledger_sessions_adjustments_provider_sync() RETURNS trigger
    LANGUAGE plpgsql
    SET search_path TO 'public'
    AS $$
BEGIN
  IF NEW.provider_id IS DISTINCT FROM OLD.provider_id THEN
    UPDATE public.account_adjustments
       SET provider_id = NEW.provider_id,
           bearer = CASE WHEN NEW.provider_id IS NULL THEN 'clinic' ELSE bearer END
     WHERE session_id = NEW.id AND doctor_id = NEW.doctor_id;
  END IF;
  RETURN NULL;
END $$;

ALTER FUNCTION public.ledger_sessions_adjustments_provider_sync() OWNER TO postgres;
REVOKE ALL ON FUNCTION public.ledger_sessions_adjustments_provider_sync() FROM PUBLIC, anon, authenticated;

DROP TRIGGER IF EXISTS trg_session_provider_adjustments ON public.ledger_sessions;
CREATE TRIGGER trg_session_provider_adjustments
  AFTER UPDATE OF provider_id ON public.ledger_sessions
  FOR EACH ROW EXECUTE FUNCTION public.ledger_sessions_adjustments_provider_sync();

COMMIT;
