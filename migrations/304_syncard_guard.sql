-- ════════════════════════════════════════════════════════════════════
-- Migration 304 — صورةُ البطاقة النقابية: المربوطةُ بالطلب لا يحذفها صاحبُها، والرفعُ لمن طلبُه لم يُراجَع بعد
-- Date: 30 December 2026 | Idempotent: yes | Applied via Supabase MCP (rollback-tested first)
--
-- WHY: مراجعةُ الجولات الثلاث (طلبُ المالك 30/12/2026 — docs/SIGNUP_VERIFICATION.md «مراجعة ما بعد النشر»). ثغرتان:
--   ١) سياسةُ حذف صاحب المجلد (M301) تسمح بحذف **أي** صورة بمجلده — ومنها المربوطةُ بطلبه. فيبقى مسارُها بالطلب
--      والملفُّ غير موجود: المشرفُ يرى الطلبَ «كاملاً» وزرُّ «عرض البطاقة» يفشل. يحدث بلا قصد (تبويبان مفتوحان ·
--      جوابُ الربط ضاع فحُذفت الصورةُ التي رُبطت فعلاً) وبقصد (رفعٌ ثم حذفٌ ليبدو الطلبُ كاملاً).
--   ٢) سياسةُ الرفع لا تنظر إلى حال الحساب: حسابٌ رُفض (وحُذفت صورُه — قرارُ المالك ٣) يستطيع بجلسةٍ لم تنتهِ بعد
--      (حتى ساعة) أن يرفع من جديد، وكذلك حسابٌ حُذف. الرفعُ معناه «أثبتُ أني طبيب قبل المراجعة» فقط.
-- WHAT:
--   ١) public.syncard_attached(p_name): هل هذا المسارُ هو المربوطُ بطلب المستدعي؟ وسياسةُ p_syncards_owner_delete
--      تستثنيه. الاستبدالُ يبقى كما هو: signup_attach_card (M303) تربط الجديدة فتصير القديمةُ قابلةً للحذف.
--      حذفُ المشرف (p_syncards_admin_delete — رفضُ الطلب وحذفُ الحساب) لا يتغيّر.
--   ٢) public.syncard_room_ok() تضيف شرطين قبل سقف الخمس: الحسابُ قائم (auth.users)، وطلبُه غيرُ مراجَع
--      (لا طلبَ بعدُ = لحظةُ التسجيل قبل إدراج الطلب، أو طلبٌ بحالة new).
-- EFFECT: one policy replaced (count stays 5) · one function replaced · one function added. No table or column change.
-- ROLLBACK: re-run section ٥ of migrations/301_signup_requirements.sql (function + owner policies), then
--   DROP FUNCTION IF EXISTS public.syncard_attached(text);
-- ════════════════════════════════════════════════════════════════════

BEGIN;

-- ١) الصورةُ المربوطة بطلب صاحبها لا يحذفها هو
CREATE OR REPLACE FUNCTION public.syncard_attached(p_name text)
RETURNS boolean
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public
AS $$
  SELECT EXISTS (SELECT 1 FROM public.trial_requests t
                  WHERE t.user_id = auth.uid() AND t.syndicate_card_path = p_name);
$$;
REVOKE ALL ON FUNCTION public.syncard_attached(text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.syncard_attached(text) TO authenticated, service_role;
COMMENT ON FUNCTION public.syncard_attached(text) IS 'M304 — هل هذا المسارُ بالحاوية syndicate-cards هو المربوطُ بطلب المستدعي؟ تستعملها سياسةُ حذف صاحب المجلد.';

DROP POLICY IF EXISTS p_syncards_owner_delete ON storage.objects;
CREATE POLICY p_syncards_owner_delete ON storage.objects FOR DELETE TO authenticated
  USING (bucket_id = 'syndicate-cards' AND (storage.foldername(name))[1] = (SELECT auth.uid())::text
         AND NOT public.syncard_attached(name));

-- ٢) الرفعُ: حسابٌ قائم لم يُراجَع طلبُه بعد، وبمجلده أقلّ من خمس صور
CREATE OR REPLACE FUNCTION public.syncard_room_ok()
RETURNS boolean
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public
AS $$
  SELECT CASE WHEN auth.uid() IS NULL THEN false
              WHEN NOT EXISTS (SELECT 1 FROM auth.users u WHERE u.id = auth.uid()) THEN false
              WHEN EXISTS (SELECT 1 FROM public.trial_requests t
                            WHERE t.user_id = auth.uid() AND t.status IS DISTINCT FROM 'new') THEN false
              ELSE (SELECT count(*) FROM storage.objects o
                     WHERE o.bucket_id = 'syndicate-cards'
                       AND o.name LIKE (auth.uid()::text || '/%')) < 5 END;
$$;
REVOKE ALL ON FUNCTION public.syncard_room_ok() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.syncard_room_ok() TO authenticated, service_role;
COMMENT ON FUNCTION public.syncard_room_ok() IS 'M301 · M304 — هل يحقّ للحساب رفعُ صورةٍ إلى مجلده بالحاوية syndicate-cards؟ حسابٌ قائم، طلبُه لم يُراجَع بعد (أو لم يُسجَّل بعد)، وبمجلده أقلّ من خمس صور.';

COMMIT;
