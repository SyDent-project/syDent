-- ════════════════════════════════════════════════════════════════════
-- Migration 303 — صاحبُ طلبٍ «جديد» يربط صورةَ بطاقته النقابية بطلبه من صفحة الانتظار
-- Date: 30 December 2026 | Idempotent: yes | Applied via Supabase MCP (rollback-tested first)
--
-- WHY: الجولة ٣ من التحقق من المسجِّلين (طلبُ المالك 29/12/2026 — docs/SIGNUP_VERIFICATION.md). طلبٌ سُجِّل بلا صورة
--      (رفعٌ فشل على شبكةٍ ضعيفة · طلبٌ أُعيد إنشاؤه عند الدخول · شرطٌ شُدِّد بعد التسجيل) كان طريقاً مسدوداً: الحسابُ
--      موجود فلا يُسجَّل من جديد، والطلبُ لا يعدّله صاحبُه (لا سياسةَ UPDATE للمستأجر على trial_requests — وهذا مقصود:
--      الصفُّ يحمل الحالةَ والخطة). الرفعُ نفسه مسموحٌ منذ M301 (مجلدُه {uid}/)، والناقصُ ربطُ المسار بالطلب.
-- WHAT: public.signup_attach_card(p_path) — SECURITY DEFINER، تكتب عموداً واحداً (syndicate_card_path) بصفِّ المستدعي وحده:
--         • الطلبُ بحالة 'new' فقط (المقبول والمرفوض والموقوف لا يُبدّلون ما راجعه المشرف)
--         • المسارُ بمجلد المستدعي {uid}/ وطولُه ≤ 200 (كقيد العمود بـM301)
--         • الملفُّ موجودٌ فعلاً بالحاوية syndicate-cards (لا مسارَ وهمياً يراه المشرف «مرفوعاً»)
--       تردّ { ok:true, previous:<المسار السابق أو null> } ليحذف المتصفحُ الصورةَ القديمة (سياسة الحذف بـM301)،
--       أو { ok:false, error: not_signed_in | bad_path | no_request | not_pending | no_file }.
-- EFFECT: additive · one function · no table, column or policy change.
-- ROLLBACK:
--   DROP FUNCTION IF EXISTS public.signup_attach_card(text);
-- ════════════════════════════════════════════════════════════════════

BEGIN;

CREATE OR REPLACE FUNCTION public.signup_attach_card(p_path text)
RETURNS jsonb
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public
AS $$
DECLARE
  v_uid    uuid := auth.uid();
  v_status text;
  v_old    text;
BEGIN
  IF v_uid IS NULL THEN
    RETURN jsonb_build_object('ok', false, 'error', 'not_signed_in');
  END IF;
  IF p_path IS NULL OR char_length(p_path) > 200
     OR split_part(p_path, '/', 1) <> v_uid::text OR split_part(p_path, '/', 2) = '' THEN
    RETURN jsonb_build_object('ok', false, 'error', 'bad_path');
  END IF;

  SELECT t.status, t.syndicate_card_path INTO v_status, v_old
    FROM public.trial_requests t WHERE t.user_id = v_uid FOR UPDATE;
  IF NOT FOUND THEN
    RETURN jsonb_build_object('ok', false, 'error', 'no_request');
  END IF;
  IF v_status IS DISTINCT FROM 'new' THEN
    RETURN jsonb_build_object('ok', false, 'error', 'not_pending');
  END IF;
  IF NOT EXISTS (SELECT 1 FROM storage.objects o
                  WHERE o.bucket_id = 'syndicate-cards' AND o.name = p_path) THEN
    RETURN jsonb_build_object('ok', false, 'error', 'no_file');
  END IF;

  UPDATE public.trial_requests SET syndicate_card_path = p_path WHERE user_id = v_uid;
  RETURN jsonb_build_object('ok', true, 'previous', v_old);
END;
$$;
REVOKE ALL ON FUNCTION public.signup_attach_card(text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.signup_attach_card(text) TO authenticated, service_role;
COMMENT ON FUNCTION public.signup_attach_card(text) IS 'M303 — صاحبُ طلبٍ بحالة new يربط صورةَ بطاقته النقابية (المرفوعة بمجلده بالحاوية syndicate-cards) بطلبه. عمودٌ واحد، صفُّه وحده.';

COMMIT;
