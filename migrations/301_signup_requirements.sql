-- ════════════════════════════════════════════════════════════════════
-- Migration 301 — متطلباتُ التسجيل يحدّدها المشرف + صورةُ البطاقة النقابية
-- Date: 29 December 2026 | Idempotent: yes | Applied via Supabase MCP (rollback-tested first)
--
-- WHY: طلبُ المالك 29/12/2026: يسجّل بالمنصة أشخاصٌ ليسوا أطباء أسنان، ولا شيء بالطلب يُتحقَّق منه عند القبول
--      (الرقم النقابي اختياري ولم يملأه أحد). المطلوب: إثباتٌ مهني (صورة البطاقة النقابية)، وأن يختار المشرف
--      من الإعدادات ما الإلزامي وما الاختياري عند التسجيل.
-- WHAT: ١) platform_settings: ثلاثةُ مفاتيح signup_req_branch · signup_req_syndicate_no · signup_req_card،
--          قيمةُ كلٍّ منها required | optional | hidden (قيدٌ بالقاعدة). الافتراضي required للثلاثة (قرار المالك).
--       ٢) صفحةُ التسجيل تقرؤها قبل الدخول ⇒ تُضاف لسياسة قراءة الزائر (anon) ولسياسة قراءة المستأجر.
--       ٣) trial_requests.syndicate_card_path — مسارُ الصورة بحاوية التخزين الخاصة syndicate-cards (لا رابطٌ عام).
--          المسارُ لا يكون إلا بمجلد صاحب الطلب نفسه (قيدٌ بالقاعدة: طلبٌ لا يستطيع الإشارة إلى بطاقة غيره).
--       ٤) الحاوية syndicate-cards خاصة (5MB · صور فقط): صاحبُ الحساب يرفع ويقرأ ويحذف مجلدَه {uid}/ وحده،
--          ومشرفُ المنصة يقرأ ويحذف الكل. لا وصول للزائر.
--       ٥) سقفُ خمس صور للحساب (syncard_room_ok): حسابٌ لم يُقبَل بعدُ يملك جلسةً صالحة، وبلا سقفٍ يملأ التخزين
--          بصورٍ من 5MB بلا حدّ. الخمس تكفي لإعادة الرفع، والحذفُ يفسح المجال.
-- EFFECT: additive · one nullable column · three settings rows · policies on platform_settings stay 4
--         (the two read policies are re-created with a longer key list — rule #238).
-- ROLLBACK:
--   DROP POLICY IF EXISTS p_syncards_owner_insert ON storage.objects;
--   DROP POLICY IF EXISTS p_syncards_owner_select ON storage.objects;
--   DROP POLICY IF EXISTS p_syncards_owner_delete ON storage.objects;
--   DROP POLICY IF EXISTS p_syncards_admin_select ON storage.objects;
--   DROP POLICY IF EXISTS p_syncards_admin_delete ON storage.objects;
--   DROP FUNCTION IF EXISTS public.syncard_room_ok();
--   (empty the bucket from the dashboard, then) DELETE FROM storage.buckets WHERE id = 'syndicate-cards';
--   ALTER TABLE public.trial_requests DROP COLUMN IF EXISTS syndicate_card_path;
--   ALTER TABLE public.platform_settings DROP CONSTRAINT IF EXISTS platform_settings_signup_req_values;
--   DELETE FROM public.platform_settings WHERE key LIKE 'signup\_req\_%';
--   re-create p_platform_settings_anon_public_read from migrations/84 and p_platform_settings_tenant_read from migrations/168.
-- ════════════════════════════════════════════════════════════════════

BEGIN;

-- ١) مفاتيحُ متطلبات التسجيل
INSERT INTO public.platform_settings (key, value) VALUES
  ('signup_req_branch',       'required'),
  ('signup_req_syndicate_no', 'required'),
  ('signup_req_card',         'required')
ON CONFLICT (key) DO NOTHING;

ALTER TABLE public.platform_settings DROP CONSTRAINT IF EXISTS platform_settings_signup_req_values;
ALTER TABLE public.platform_settings ADD CONSTRAINT platform_settings_signup_req_values
  CHECK (left(key, 11) <> 'signup_req_' OR value IN ('required', 'optional', 'hidden'));

-- ٢) القراءة: الزائر (صفحة التسجيل) والمستأجر (صفحة الانتظار بعد الدخول). عددُ السياسات يبقى 4.
DROP POLICY IF EXISTS p_platform_settings_anon_public_read ON public.platform_settings;
CREATE POLICY p_platform_settings_anon_public_read
  ON public.platform_settings
  FOR SELECT TO anon
  USING (key IN ('support_phone', 'support_email',
                 'signup_req_branch', 'signup_req_syndicate_no', 'signup_req_card'));

DROP POLICY IF EXISTS p_platform_settings_tenant_read ON public.platform_settings;
CREATE POLICY p_platform_settings_tenant_read
  ON public.platform_settings
  FOR SELECT TO authenticated
  USING (key IN ('support_phone', 'support_email', 'payment_instructions_ar', 'shamcash_account',
                 'signup_req_branch', 'signup_req_syndicate_no', 'signup_req_card'));

-- ٣) مسارُ صورة البطاقة على طلب التسجيل
ALTER TABLE public.trial_requests ADD COLUMN IF NOT EXISTS syndicate_card_path text;
ALTER TABLE public.trial_requests DROP CONSTRAINT IF EXISTS trial_requests_syndicate_card_own_folder;
ALTER TABLE public.trial_requests ADD CONSTRAINT trial_requests_syndicate_card_own_folder
  CHECK (syndicate_card_path IS NULL
         OR (char_length(syndicate_card_path) <= 200
             AND user_id IS NOT NULL
             AND split_part(syndicate_card_path, '/', 1) = user_id::text));
COMMENT ON COLUMN public.trial_requests.syndicate_card_path IS 'مسارُ صورة البطاقة النقابية بالحاوية الخاصة syndicate-cards ({user_id}/…). NULL = لم تُرفع. M301.';

-- ٤) الحاويةُ الخاصة وسياساتُها
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES ('syndicate-cards', 'syndicate-cards', false, 5242880,
        ARRAY['image/jpeg','image/png','image/webp','image/heic','image/heif'])
ON CONFLICT (id) DO UPDATE SET public = false, file_size_limit = EXCLUDED.file_size_limit, allowed_mime_types = EXCLUDED.allowed_mime_types;

-- ٥) سقفُ الصور للحساب — SECURITY DEFINER كـpf_quota_ok: العدُّ لا يمرّ بسياسات storage.objects نفسها.
CREATE OR REPLACE FUNCTION public.syncard_room_ok()
RETURNS boolean
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public
AS $$
  SELECT CASE WHEN auth.uid() IS NULL THEN false
              ELSE (SELECT count(*) FROM storage.objects o
                     WHERE o.bucket_id = 'syndicate-cards'
                       AND o.name LIKE (auth.uid()::text || '/%')) < 5 END;
$$;
REVOKE ALL ON FUNCTION public.syncard_room_ok() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.syncard_room_ok() TO authenticated, service_role;
COMMENT ON FUNCTION public.syncard_room_ok() IS 'M301 — هل بمجلد الحساب بالحاوية syndicate-cards أقلّ من خمس صور؟ تستعملها سياسةُ الرفع.';

DROP POLICY IF EXISTS p_syncards_owner_insert ON storage.objects;
CREATE POLICY p_syncards_owner_insert ON storage.objects FOR INSERT TO authenticated
  WITH CHECK (bucket_id = 'syndicate-cards' AND (storage.foldername(name))[1] = (SELECT auth.uid())::text
              AND (SELECT public.syncard_room_ok()));
DROP POLICY IF EXISTS p_syncards_owner_select ON storage.objects;
CREATE POLICY p_syncards_owner_select ON storage.objects FOR SELECT TO authenticated
  USING (bucket_id = 'syndicate-cards' AND (storage.foldername(name))[1] = (SELECT auth.uid())::text);
DROP POLICY IF EXISTS p_syncards_owner_delete ON storage.objects;
CREATE POLICY p_syncards_owner_delete ON storage.objects FOR DELETE TO authenticated
  USING (bucket_id = 'syndicate-cards' AND (storage.foldername(name))[1] = (SELECT auth.uid())::text);
DROP POLICY IF EXISTS p_syncards_admin_select ON storage.objects;
CREATE POLICY p_syncards_admin_select ON storage.objects FOR SELECT TO authenticated
  USING (bucket_id = 'syndicate-cards' AND (SELECT public.is_platform_admin()));
DROP POLICY IF EXISTS p_syncards_admin_delete ON storage.objects;
CREATE POLICY p_syncards_admin_delete ON storage.objects FOR DELETE TO authenticated
  USING (bucket_id = 'syndicate-cards' AND (SELECT public.is_platform_admin()));

COMMIT;

-- ════════════════════════════════════════════════════════════════════
-- VERIFICATION (run AFTER apply)
-- ════════════════════════════════════════════════════════════════════
-- 1) SELECT key, value FROM public.platform_settings WHERE key LIKE 'signup\_req\_%' ORDER BY key;   -- 3 rows · required
-- 2) SELECT count(*) FROM pg_policies WHERE schemaname='public' AND tablename='platform_settings';     -- 4 (rule #238)
-- 3) SELECT public, file_size_limit, allowed_mime_types FROM storage.buckets WHERE id='syndicate-cards'; -- f · 5242880 · 5 image types
-- 4) SELECT count(*) FROM pg_policies WHERE schemaname='storage' AND policyname LIKE 'p_syncards_%';    -- 5
-- 5) UPDATE public.platform_settings SET value='maybe' WHERE key='signup_req_card';                     -- must fail (23514)
-- 6) SELECT has_function_privilege('anon', 'public.syncard_room_ok()', 'EXECUTE');                         -- f
