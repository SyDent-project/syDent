-- ════════════════════════════════════════════════════════════════════════════
-- M260 — صلاحياتُ دالتَي مادة التعويض (مراجعة ج2 · 12/12/2026)
-- ════════════════════════════════════════════════════════════════════════════
-- M256 أنشأ treatment_material_guess(text) وtreatments_material_default() بصلاحية EXECUTE الافتراضية
-- لـPUBLIC (ومنها anon عبر /rpc). نمطُ المشروع للدوال المساعدة (face_points_ok · M243): لا شيء لـPUBLIC وanon،
-- والتنفيذُ للمسجَّل وservice_role وحدهما. الدالةُ نقيّةٌ بلا بيانات، فهذا تصليبٌ لا سدُّ ثغرة.
-- التريغر يعمل كما هو: يُطلَق بإدراج المسجَّل (authenticated) أو handle_new_doctor (SECURITY DEFINER — المالك).
-- الرجوع: GRANT EXECUTE ON FUNCTION public.treatment_material_guess(text) TO PUBLIC;
--         GRANT EXECUTE ON FUNCTION public.treatments_material_default() TO PUBLIC;
-- ════════════════════════════════════════════════════════════════════════════

REVOKE ALL ON FUNCTION public.treatment_material_guess(text) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.treatment_material_guess(text) FROM anon;
GRANT EXECUTE ON FUNCTION public.treatment_material_guess(text) TO authenticated, service_role;

REVOKE ALL ON FUNCTION public.treatments_material_default() FROM PUBLIC;
REVOKE ALL ON FUNCTION public.treatments_material_default() FROM anon;
GRANT EXECUTE ON FUNCTION public.treatments_material_default() TO authenticated, service_role;
