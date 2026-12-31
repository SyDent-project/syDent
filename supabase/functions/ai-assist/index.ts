// ════════════════════════════════════════════════════════════════════════
// SyDent — ai-assist  (Supabase Edge Function)  · AI Features foundation
// ════════════════════════════════════════════════════════════════════════
// PURPOSE
//   Single server-side gateway for ALL AI features (session-note assistant,
//   patient-file summary, booking chatbot). Keeps the Anthropic API key OFF
//   the browser (Deno.env only). The caller's OWN session JWT authorizes each
//   call; the clinic must have opted in (clinic_settings.ai_features_enabled).
//   Mirrors admin-ops: publishable key in the browser, privileged key stays
//   server-side, this function authenticates + authorizes + gates, then calls.
//
// 🔒 FINANCIAL ISOLATION — never touches ledger_*/payment_splits/realloc.
//    Text + metering layer only.
//
// PRIVACY (owner-approved decisions)
//   • Provider: Anthropic. Enable Zero-Data-Retention on the account.
//   • Opt-in REQUIRED: clinic_settings.ai_features_enabled must be true —
//     enforced HERE, server-side (never trust the client toggle alone).
//   • Minimization: each feature sends the LEAST data needed. session_note
//     receives ONLY clinical context (treatment + rough note) — no patient
//     name / id / phone ever reaches this function for that feature.
//
// SECURITY MODEL (fail-closed) — identical to admin-ops
//   verify_jwt is OFF in the Dashboard (the client uses the NEW publishable
//   key; the gateway verify_jwt is legacy-JWT-based → 401s). All auth done
//   here: extract JWT → admin.auth.getUser(jwt) → ownerId. Then gate on the
//   clinic opt-in flag + a monthly usage cap. Any failure → 4xx, no API call.
//
// SECRETS
//   SUPABASE_URL + SUPABASE_SERVICE_ROLE_KEY  → auto-provided by Supabase.
//   AI provider secrets → set MANUALLY (Dashboard → Edge Functions → Secrets).
//     Anthropic (the provider whenever its key is set): ANTHROPIC_API_KEY
//     Cloudflare Workers AI (only while no Anthropic key is set):
//       CF_ACCOUNT_ID + CF_AI_API_TOKEN (token: Workers AI Read + Edit)
//       CF_AI_MODEL (optional, defaults to CF_DEFAULT_MODEL below)
//     Neither configured → 500 ai_key_missing.
//     قرارُ المالك 27/12/2026: النموذجُ المجاني على Cloudflare كتب منشوراً بمصطلحاتٍ
//     مخترعة وحروفٍ صينية ووسمٍ باسم الطبيب ⇒ Claude لكل نصٍّ يقرؤه طبيبٌ أو مريض.
//     فشلُ Anthropic يُعلَن خطأً ولا يسقط إلى النموذج الأضعف.
//
// DEPLOY (automated via CI — .github/workflows/edge-deploy.yml, same as admin-ops)
//   Push to main touching supabase/functions/** auto-deploys via Supabase CLI
//   with --no-verify-jwt (also pinned in supabase/config.toml). Secret
//   AI provider secrets live in platform Edge Function secrets (untouched by CI).
//   Manual fallback: Actions → "Edge Functions Deploy" → Run workflow. Endpoint:
//     https://<project-ref>.functions.supabase.co/ai-assist
//   Called from the client via window.sb.functions.invoke('ai-assist', …)
//   (attaches the caller's Authorization JWT + the publishable apikey).
//
// REQUEST   { feature: 'session_note', input: { treatment, notes } }
// RESPONSE  { text: string }   |   { error: string }
//
// NOTE (tenant model): ownerId = the authenticated user's id. SyDent's current
//   RLS is owner_id = auth.uid() (single-operator per clinic). If multi-user
//   staff (Phase J) lands later, resolve the caller's owning clinic here.
// ════════════════════════════════════════════════════════════════════════

import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

// ── Tunables (owner-editable) ───────────────────────────────────────────
const AI_MODEL = "claude-sonnet-5-6";                  // كلُّ نصٍّ يقرؤه طبيبٌ أو مريض
const AI_LEGACY_MODEL = "claude-haiku-4-5-20251001";   // آخرُ ملاذ إن رُفض شكلُ الطلب (400/404) — خدم المنصة حتى 10/2026
/* شكلُ الطلب لكل نموذج (مرجع Anthropic، 27/12/2026): Sonnet 5.6 يفكّر دائماً ولا يقبل
   thinking:"disabled" ولا temperature، وتفكيرُه يُحسب من max_tokens ⇒ جهدٌ منخفض + هامشٌ
   فوق سقف الميزة. Haiku 5.5 يقبل إطفاء التفكير (مصنِّفُ «اسأل بياناتك» سقفُه 20 توكناً).
   نموذجٌ خارج الخريطة يُرسَل بلا إضافات. */
const MODEL_REQUEST: Record<string, { thinking?: Record<string, unknown>; effort: boolean; headroom: number }> = {
  "claude-sonnet-5-6": { effort: true, headroom: 2048 },
  "claude-haiku-5-5": { thinking: { type: "disabled" }, effort: true, headroom: 0 },
};
const BARE_HEADROOM = 4096;   // الطلبُ نفسُه بلا إضافات (إن رُفضت) — التفكيرُ بجهده الافتراضي يحتاج هامشاً أوسع
/* جهدٌ متوسط حيث النصُّ إرشادٌ سريري يُسلَّم لمريض أو زميل؛ الباقي صياغةٌ قصيرة ⇒ منخفض */
const FEATURE_EFFORT: Record<string, string> = {
  postop_instructions: "medium",
  preop_instructions: "medium",
  patient_reply_draft: "medium",
  referral_report: "medium",
  treatment_sequencing: "medium",
};
// Cloudflare Workers AI: used only while no Anthropic key is set. Override the
// model per project with the CF_AI_MODEL secret.
const CF_DEFAULT_MODEL = "@cf/zai-org/glm-4.7-flash";
const MAX_TOKENS = 700;                         // fallback ceiling
/* نموذجٌ لكل ميزة (الافتراضي AI_MODEL). v641: Haiku عرّب «حشوة كومبوزت» إلى «زرع إنستري
   مركب» (بلاغ المالك 15/10) فأخذت ملاحظةُ الجلسة نموذجاً أدقّ؛ من 27/12/2026 النموذجُ
   الأدقّ هو الافتراضي لكل الميزات، والمستثنى هنا ما لا يُنتج نصاً يُقرأ. */
const FEATURE_MODEL: Record<string, string> = {
  nl_analytics: "claude-haiku-5-5",   // مفتاحُ صنفٍ واحد — لا نصَّ يُقرأ
};
/* سقف المخرجات لكل ميزة — شرح الخطة قد يحوي عدة بلوكات مراحل + بنود مشتركة
   + إجمالي + ملاحظات + خاتمة، والعربية كثيفة التوكينات (700 كانت تبتر الشرح
   بعد ثلاثة بنود وتُسقط الباقي بصمت). */
const FEATURE_MAX_TOKENS: Record<string, number> = {
  session_note: 400,
  patient_summary: 900,
  treatment_plan_explanation: 3072,   // M145-c: وضع مقارنة الخيارات = مشترك + خياران/ثلاثة + فقرة فروق
  followup_message: 500,
  whatsapp_draft: 400,
  postop_instructions: 900,
  monthly_digest: 700,
  referral_report: 900,
  daily_digest: 600,
  preop_instructions: 900,
  treatment_sequencing: 900,
  patient_reply_draft: 500,
  lab_order_draft: 400,
  health_content: 600,
  tenant_health_narrative: 500,
  nl_analytics: 20,   // مفتاح صنف واحد لا غير — الموجة 2 بند #10
};
/* ── ميزات سطح الأدمن (الموجة 2 بند #9) ───────────────────────────────
   مفاتيح هذه الخريطة **ليست ميزات مستأجر**: جمهورها مالك المنصّة داخل
   admin.html، وحمولتها بيانات أعمال اشتراك (لا بيانات عيادة ولا مريض).
   لذلك تسلك بوابةً مختلفة تماماً — عضوية platform_admins بدل بوابات
   المستأجر الثلاث (opt-in العيادة → الخطة → تجاوز الأدمن).

   لماذا لا تمرّ من بوابة opt-in؟ لأن الفحص الحيّ أثبت أن صفَّي
   clinic_settings العائدين لحسابَي الأدمن يحملان ai_features_enabled=false،
   فأول نقرة كانت سترتدّ بـ403 ai_not_enabled. وتشغيلُ ذلك المفتاح حلٌّ
   خاطئ بنيوياً: هو مفتاح خصوصية مستأجر، واستعماله مفتاحاً إدارياً يخلط
   طبقتين ويكسر الميزة بصمت أول مرة يُطفئ فيها المالك ذكاء عيادته.

   ما لا يتغيّر: السقف الشهري (حارس كلفة) والتسجيل بـai_usage_log
   يبقيان ساريين حرفياً — وowner_id هو معرّف الأدمن نفسه، ومفتاحه
   الأجنبي يشير إلى auth.users فيمرّ بلا أي عمود جديد.

   الاتجاه الآخر مغلق أيضاً: مستأجرٌ عادي يطلب هذا المفتاح — ولو كان
   ذكاؤه مفعّلاً وخطته تشمله — يرتدّ بـ403 not_platform_admin. */
const ADMIN_FEATURES: Record<string, true> = {
  tenant_health_narrative: true,
};

const MONTHLY_CALL_CAP = 1000;                  // FALLBACK per-clinic AI calls / calendar month — plans may
                                                // override via entitlements.ai_monthly_calls (Migration 132)
const RATE_LIMIT_PER_MIN = 10;                  // per-clinic AI calls / rolling 60s (burst guard — watch-point #70)
const ANTHROPIC_VERSION = "2023-06-01";

const CORS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

function json(status: number, body: unknown): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...CORS, "Content-Type": "application/json" },
  });
}

// Feature system prompts (Arabic-first · clinical · no fabrication).
/* ═══ قواعد العناصر النائبة — مصدر حقيقة واحد ═══
   تُضمّ حرفياً لكل برومبت يُنتج رسالة موجَّهة للمريض (whatsapp_draft ·
   followup_message). استُخرجت بعد انحدار حقيقي: whatsapp_draft تعلّمت
   العناصر بينما followup_message لا، فصار القالب الثابت يحمل رابط الحجز
   والرسالة المولَّدة لا تحمله. التكرار كان سيعيد إنتاج الانحراف. */
const PLACEHOLDER_RULES =
  "- العناصر النائبة: ستصلك قائمة «العناصر النائبة المتاحة». يمكنك استعمال أي " +
  "عنصر منها بكتابته حرفياً بأقواسه المعقوفة داخل الرسالة، وسيُستبدل لاحقاً " +
  "بقيمته الحقيقية قبل الإرسال. اكتفِ بما يخدم القصد فعلاً — لا تحشُ عناصر لا " +
  "حاجة لها، وثلاثة عناصر إضافية كحد أقصى فوق {الاسم}.\n" +
  "- ممنوع منعاً باتاً اختراع عنصر نائب خارج تلك القائمة أو تغيير هجاء أي عنصر " +
  "فيها؛ العنصر المخترع أو المُحرَّف يصل المريض بأقواسه حرفياً وهو خطأ جسيم.\n" +
  "- ممنوع أن تدعو المريض للتواصل أو الاتصال أو الحجز بعبارة عامة (مثل «تواصل " +
  "معنا» أو «لا تتردد بالاتصال») دون أن تُرفق الوسيلة الفعلية من القائمة: " +
  "{clinic_phone} للاتصال و{booking_link} للحجز. الدعوة بلا وسيلة خطأ جسيم.\n" +
  "- وإن لم تكن أي وسيلة تواصل ضمن القائمة، فلا تكتب دعوة للتواصل إطلاقاً — " +
  "أنهِ الرسالة بلا دعوة، ولا تكتب دعوةً معطّلة ولا تخترع رقماً أو رابطاً.\n" +
  "- إن استُعمل {booking_link} فضعه في سطر مستقل قرب النهاية.\n" +
  "- إن أشار السياق إلى مبلغ أو تاريخ استحقاق وكان له عنصر نائب في القائمة، " +
  "فاستعمل العنصر النائب بدل كتابة القيمة بنفسك — القيم التي تكتبها بنفسك " +
  "قد تكون خاطئة.\n" +
  "- وإن أشار القصد إلى مبلغ أو رصيد أو تاريخ استحقاق ولم يكن له عنصر نائب في " +
  "القائمة ولا رقم في كلام الطبيب، فاكتب الرسالة بلا أي مبلغ وبلا أي تاريخ وبلا " +
  "فراغ مكانهما.\n";

/* قراءة آمنة من خرائط المفاتيح المغلقة: المفاتيح تأتي من العميل، والوصول
   المباشر obj[k] يُرجع أعضاء Object.prototype لمفاتيح مثل __proto__ أو
   constructor أو toString — وكلها **truthy** فتمرّ من حارس `!obj[k]`.
   hasOwn يقصر القراءة على المفاتيح المُعرَّفة فعلاً. */
function pick(map: Record<string, string>, key: unknown): string {
  const k = String(key ?? "");
  return Object.prototype.hasOwnProperty.call(map, k) ? map[k] : "";
}
function hasFeature(map: Record<string, unknown>, key: unknown): boolean {
  return Object.prototype.hasOwnProperty.call(map, String(key ?? ""));
}

/* سياقات السطوح — **enum مغلق**: العميل يرسل مفتاحاً والخادم يخرج جملةً ثابتة.
   نص السياق لا يأتي من العميل إطلاقاً ⇒ استحالة حقن البرومبت من هذا الباب
   (بخلاف intent الذي هو نيّة المستخدم بطبيعته). */
const DRAFT_CONTEXTS: Record<string, string> = {
  installment_due:
    "سياق الرسالة: تذكير بقسط **مستحق فعلاً** على المريض ضمن خطة تقسيط قائمة، " +
    "وقد يكون متأخراً عن موعده. الرسالة تذكير مهذّب بدفعة واجبة — وليست إعلاناً " +
    "عن إتاحة التقسيط ولا عرضاً تسويقياً ولا تهنئة. ويُمنع وصف المبلغ بأنه " +
    "«الدفعة الأولى» أو «عرض» أو «خدمة جديدة»: هو قسط ضمن خطة متّفق عليها مسبقاً.",
};

/* أنواع مستندات التقرير/الإحالة (الموجة 2 بند #1) — **enum مغلق** بنمط
   DRAFT_CONTEXTS حرفياً: العميل يرسل مفتاحاً والخادم يُخرج جملة سياق ثابتة.
   نص السياق لا يأتي من العميل إطلاقاً ⇒ استحالة حقن البرومبت من هذا الباب،
   ومفتاح غير معروف = رفض الطلب (لا fallback صامت لنوع افتراضي). */
const REFERRAL_DOC_TYPES: Record<string, string> = {
  specialist_referral:
    "نوع المستند: كتاب إحالة من طبيب أسنان إلى طبيب أو أخصائي آخر. الجمهور " +
    "طبيب، فالمصطلحات الطبية الدقيقة مناسبة. الغاية تمكين الطبيب المستقبِل " +
    "من فهم الحالة وسبب الإحالة وما أُنجز للمريض حتى الآن، وطلب التقييم أو " +
    "المعالجة بوضوح واحترام مهني.",
  medical_report:
    "نوع المستند: تقرير طبي رسمي يُسلَّم للمريض نفسه يوثّق حالته السنّية وما " +
    "أُجري له من علاجات. الجمهور قد يكون غير طبيب، فاللغة رسمية واضحة يفهمها " +
    "العموم مع الحفاظ على الدقة الطبية الكاملة.",
  insurance_report:
    "نوع المستند: تقرير موجَّه لجهة عمل أو جهة تأمين يوثّق العلاجات المُجراة " +
    "أو الحاجة العلاجية القائمة. رسمي مقتضب وقائعي — وقائع من المدخل حصراً " +
    "بلا أي رأي أو تقدير إضافي.",
};

/* المطلوب من الزميل + الاستعجال (تحسين بند #1 عن المراجع المهنية) —
   enumان مغلقان بنمط pick: حقلان اختياريان، المفتاح المجهول أو الغائب
   يسقط لصياغة عامة ولا يُرفض الطلب. */
const REFERRAL_EXPECTATIONS: Record<string, string> = {
  opinion:
    "المطلوب من الزميل: تقييم الحالة وإبداء الرأي والتوصيات فقط — " +
    "المعالجة ستُستكمل لدى عيادتنا.",
  treat_return:
    "المطلوب من الزميل: إجراء المعالجة اللازمة لموضوع الكتاب، ثم إعادة " +
    "المريض إلينا لاستكمال بقية رعايته.",
  takeover:
    "المطلوب من الزميل: تولّي معالجة موضوع الكتاب كاملةً بما ترونه مناسباً.",
};
const REFERRAL_URGENCY: Record<string, string> = {
  urgent:
    "درجة الاستعجال: عاجل — يُرجى إعطاء الحالة أولوية في المواعيد.",
};

/* تعقيم القائمة الواردة من العميل: أسماء حقول فقط، صفر قيم.
   القصّ **قبل** الـmap يحدّ العمل على مدخل معادٍ (مصفوفة ضخمة). */
function sanitizePlaceholders(raw: unknown): string[] {
  return (Array.isArray(raw) ? raw : [])
    .slice(0, 24)
    .map((p: unknown) => String(p || "").trim())
    .filter((p: string) => /^\{[a-z][a-z_]{1,39}\}$/.test(p))   // يبدأ بحرف — يُسقط {__proto__} وأشباهه
    .slice(0, 12);
}
/* معنى العنصر لمن يلتبس اسمُه — قاموسٌ مغلق بالخادم (العميل يرسل الاسم فقط) */
const PLACEHOLDER_MEANINGS: Record<string, string> = {
  "{balance_due}": "كامل المبلغ المستحق على المريض الآن مع عملته — لا تكتب عملة بعده، وليس له تاريخ استحقاق",
  "{installment_amount}": "قيمة القسط رقماً بلا عملة",
  "{due_date}": "تاريخ استحقاق القسط",
  "{remaining_total}": "المتبقي من خطة الأقساط رقماً بلا عملة",
};
function placeholderLine(list: string[]): string {
  return "العناصر النائبة المتاحة: " +
    (list.length
      ? list.map((p) => { const m = pick(PLACEHOLDER_MEANINGS, p); return m ? p + " (" + m + ")" : p; }).join(" · ")
      : "(لا يوجد — استعمل {الاسم} فقط)") + "\n";
}

// ═══ PLACEHOLDER-GUARD BEGIN ═══
/* بلاغ المالك 24/12/2026: «تذكير بالمستحقات» خرجت وفيها {amount_due_date} — عنصرٌ
   اخترعه النموذج رغم المنع بالبرومبت. فحصٌ حتميّ: (أ) تسويةُ الشكل ({{x}} و{ x } إلى
   {x} إن كان من القائمة) وعملةٌ مكرّرة بعد {balance_due}؛ (ب) كلُّ رمزٍ بأقواس معقوفة أو
   مربّعة (أو فراغٍ ____) خارج القائمة مخترَع ⇒ إعادةُ كتابةٍ واحدة بتسميته. وما بقي بعدها يوقف زرَّ
   الإرسال عند الطبيب (SyClinicMsg.guard). */
function tidyPlaceholders(text: string, allowed: string[]): string {
  const ok = allowed.concat(["{الاسم}"]);
  return String(text || "")
    .replace(/\{+[ \t]*([^{}\n]{1,60}?)[ \t]*\}+/g, (m, n) => ok.includes("{" + n + "}") ? "{" + n + "}" : m)
    .replace(/\{balance_due\}[ \t\u00a0]*(?:ل\.س|لير(?:ة|ات|ه) سورية|لير(?:ة|ات|ه)|دولار أمريكي|دولار(?:ات)?|\$)/g, "{balance_due}");
}
function inventedPlaceholders(text: string, allowed: string[]): string[] {
  const ok = allowed.concat(["{الاسم}"]);
  const found = String(text || "").match(/\{+[^{}\n]{1,60}\}+|\[[^\[\]\n]{2,60}\]|_{3,}/g) || [];
  return found.filter((t, i) => !ok.includes(t) && found.indexOf(t) === i);
}
// ═══ PLACEHOLDER-GUARD END ═══

// ═══ NOTE-FAITH BEGIN ═══
/* v641 — أمانةُ ملاحظة الجلسة: فحصٌ حتميّ للمخرج قبل أن يصل الطبيب.
   (أ) اسمُ العلاج المسجّل مذكورٌ حرفياً · (ب) لا إجراءَ علاجيّ من عائلةٍ غير
   واردة بالمدخلات (العلاج + كلمات الطبيب) · (ج) لا رقمَ سنٍّ غير واردٍ بها.
   الفشلُ ⇒ إعادةُ كتابةٍ واحدة بتنبيهٍ صريح، ثم رفضٌ نظيف (ai_unfaithful). */
function nfNorm(s: string): string {
  return String(s || "")
    .replace(/[\u064B-\u0652\u0670\u0640]/g, "")
    .replace(/[أإآٱ]/g, "ا").replace(/ى/g, "ي").replace(/ة/g, "ه")
    .replace(/ؤ/g, "و").replace(/ئ/g, "ي")
    .replace(/[٠-٩]/g, (d) => String(d.charCodeAt(0) - 0x0660))
    .replace(/[۰-۹]/g, (d) => String(d.charCodeAt(0) - 0x06F0))
    .replace(/\s+/g, " ").trim().toLowerCase();
}
function nfTreatmentCore(treatment: string): string {
  const t = String(treatment || "").replace(/^[^\p{L}\p{N}]+/u, "")
    .split(" — ")[0].replace(/\([^)]*\)/g, " ").replace(/\s+/g, " ").trim();
  const n = nfNorm(t);
  if (n.length < 2 || n === "اخري" || n === "غير محدد") return "";
  return t;
}
function nfWord(stems: string): RegExp {
  return new RegExp("(?<![\\u0621-\\u064A])[وفبلك]?(?:ال|لل)?(?:" + stems + ")(?![\\u0621-\\u064A])", "i");
}
const NF_GROUPS = [
  { key: "implant", label: "زرع", ar: nfWord("زرع|زرعه|زرعات|زراعه|زراعات|غرسه|غرسات"), la: /\bimplants?\b/i, implies: ["crown"] },
  { key: "extraction", label: "قلع", ar: nfWord("قلع"), la: /\b(?:ext|extraction|exo)\b/i, implies: [] },
  { key: "filling", label: "حشوة/ترميم",
    // «حشو الأقنية» يقع هنا أيضاً — والمعالجةُ اللبية تسمح بالحشوة (implies) فلا رفضَ خاطئ
    ar: nfWord("حشوه|حشوات|حشو|ترميم|ترميمات|كومبوزت|كومبوزيت|كمبوزت|كمبوزيت|امالغم|املغم|ملغم"),
    la: /\b(?:comp|composite|amalgam|gic?|filling)\b/i, implies: [] },
  { key: "crown", label: "تاج", ar: nfWord("تاج|تيجان|تلبيس|تلبيسه"), la: /\b(?:crowns?|pfm|zirconia)\b/i, implies: ["filling", "post"] },
  { key: "bridge", label: "جسر", ar: nfWord("جسر|جسور"), la: /\bbridges?\b/i, implies: ["crown", "filling"] },
  { key: "endo", label: "معالجة لبية", ar: nfWord("لبيه|عصب|اقنيه|قناه|قنوات|بتر لب"), la: /\b(?:rct|endo|root canal|pulpotomy|pulpectomy)\b/i, implies: ["filling"] },
  { key: "post", label: "وتد", ar: nfWord("وتد|اوتاد"), la: /\bposts?\b/i, implies: ["crown", "filling"] },
  { key: "whitening", label: "تبييض", ar: nfWord("تبييض"), la: /\b(?:bleach\w*|whitening)\b/i, implies: [] },
  { key: "ortho", label: "تقويم", ar: nfWord("تقويم"), la: /\bortho\w*/i, implies: [] },
  { key: "scaling", label: "تقليح", ar: nfWord("تقليح|قلح|جير"), la: /\b(?:scaling|prophy\w*)\b/i, implies: [] },
  { key: "veneer", label: "قشور", ar: nfWord("قشره|قشور|فينير|فنير"), la: /\bveneers?\b/i, implies: [] },
  { key: "denture", label: "طقم/جهاز متحرك",
    // ج4-ب: اسمُ العلاج بالمنصة «جهاز متحرك كامل/جزئي» وخدماتُه «تبطين جهاز · إصلاح كسر جهاز…» — العائلةُ كانت تعرف «طقم/بدلة»
    // وحدهما، فملاحظةٌ صحيحة تقول «طقم» عن جهازٍ متحرك كانت تُرفض. inAr يُقرأ على المدخل وحده: أيُّ «جهاز» فيه يسمح بمفردات
    // الطقم (اتجاهٌ لا يرفض شيئاً). و ar (للمدخل والمخرج) صيغٌ لا لبس فيها — «جهاز التقويم المتحرك» ليس طقماً، و«تبطين»
    // و«ضمة» ليستا عائلةً هنا عمداً: «تبطين القاع قرب اللب» مصطلحُ حشوات، و«ضمة آدم» تقويم.
    ar: nfWord("طقم|اطقم|بدله|جهاز (?:ال)?كامل|جهاز (?:ال)?جزيي|جهاز (?:ال)?فوري|متحرك (?:ال)?كامل|متحرك (?:ال)?جزيي"),
    inAr: nfWord("جهاز|اجهزه"),
    la: /\bdentures?\b/i, implies: [] },
];
const NF_TOOTH_RUN = /(?:سن|اسنان|ضرس|اضراس|رحي|ناب|قاطع|ثنيه|ضاحك)(?:ين|ان)?(?: رقم| رقمي)?:? ?((?:\d{2}(?!\d)(?: ?[،,\-–] ?| و ?| ?و)?)+)/g;
function sessionNoteIssues(treatment: string, notes: string, text: string): string[] {
  const issues: string[] = [];
  const inN = nfNorm(String(treatment || "") + " \n " + String(notes || ""));
  const outN = nfNorm(text);
  const core = nfTreatmentCore(treatment);
  if (core && outN.indexOf(nfNorm(core)) < 0) issues.push("لم يُذكر اسم العلاج «" + core + "» حرفياً");
  const allowed: Record<string, boolean> = {};
  for (const g of NF_GROUPS) {
    const inOnly = (g as { inAr?: RegExp }).inAr;
    if (g.ar.test(inN) || g.la.test(inN) || (inOnly ? inOnly.test(inN) : false)) { allowed[g.key] = true; for (const k of g.implies) allowed[k] = true; }
  }
  for (const g of NF_GROUPS) {
    if (!allowed[g.key] && (g.ar.test(outN) || g.la.test(outN))) issues.push("ذُكر إجراءٌ غير مسجّل: " + g.label);
  }
  const inNums: Record<string, boolean> = {};
  for (const m of inN.match(/\d+/g) || []) inNums[m] = true;
  const seen: Record<string, boolean> = {};
  for (const m of outN.matchAll(NF_TOOTH_RUN)) {
    for (const n of m[1].match(/\d{2}/g) || []) {
      if (!inNums[n] && !seen[n]) { seen[n] = true; issues.push("ذُكر سنٌّ غير مسجّل: " + n); }
    }
  }
  return issues;
}
// ═══ NOTE-FAITH END ═══

// ═══ OUTPUT-GUARD BEGIN ═══
/* بلاغ المالك 27/12/2026 بصورة: منشورٌ توعوي فيه «牙科» ووسمٌ «#شركة_د_ايهم_غنيم» وأحد عشر
   وسماً على فيسبوك. فحصٌ حتميّ على كل نصٍّ قبل أن يصل: (أ) تنظيفُ الشكل (نجومُ ماركداون ·
   عناوينُ # · ياءٌ وكافٌ فارسيتان)؛ (ب) حروفٌ من غير العربية واللاتينية وليست بالمدخل ⇒
   إعادةُ كتابةٍ واحدة ثم رفض؛ (ج) وسومُ المنشور: بسطرٍ أخير واحد · بلا تكرار · بلا اسم
   العيادة أو الطبيب · بلا حروفٍ غريبة · بسقف المنصة (واتساب حالة: لا وسمَ إطلاقاً). */
function ogNorm(s: string): string {
  return String(s || "")
    .replace(/[\u064B-\u0652\u0670\u0640]/g, "")
    .replace(/[أإآٱ]/g, "ا").replace(/ى/g, "ي").replace(/ة/g, "ه")
    .replace(/ؤ/g, "و").replace(/ئ/g, "ي").toLowerCase();
}
function tidyOutput(text: string): string {
  return String(text || "")
    .replace(/\u06A9/g, "ك").replace(/\u06CC/g, "ي")
    .replace(/\*\*/g, "")
    .replace(/^[ \t]*#{1,6}[ \t]+/gm, "")
    .replace(/^([ \t]*)\*[ \t]+/gm, "$1• ")
    .replace(/[ \t]+$/gm, "")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}
const OG_ALIEN = /(?![\p{Script=Arabic}\p{Script=Latin}])\p{L}/gu;
function foreignLetters(text: string, input: string): string[] {
  const found = String(text || "").match(OG_ALIEN) || [];
  const src = String(input || "");
  return found.filter((c, i) => found.indexOf(c) === i && src.indexOf(c) < 0);
}
const OG_TAG = /#[\p{L}\p{M}\p{N}_]+/gu;   // \p{M}: وسمٌ مشكول لا ينقطع عند أول حركة
const OG_TAG_CAP: Record<string, number> = { "واتساب حالة": 0, "فيسبوك": 5, "انستغرام": 10 };
const OG_NAME_STOP = ["عياده", "عيادات", "مركز", "مجمع", "مستوصف", "دكتور", "دكتوره", "طبيب", "طبيبه", "اسنان", "سنيه", "لطب", "طب", "وجراحه", "جراحه", "الفم", "تجميل", "تقويم", "زراعه",
  "clinic", "clinics", "dental", "dentist", "center", "centre", "doctor", "the", "and", "for"];
function ogNameTokens(name: string): string[] {
  return ogNorm(name).split(/[^\p{L}\p{N}]+/u)
    .map((w) => w.replace(/^ال(?=.{3,})/, ""))
    .filter((w) => w.length >= 3 && OG_NAME_STOP.indexOf(w) < 0);
}
function tidyHashtags(text: string, platform: string, clinicName: string): string {
  const cap = Object.prototype.hasOwnProperty.call(OG_TAG_CAP, platform) ? OG_TAG_CAP[platform] : 5;
  const names = ogNameTokens(clinicName);
  const tags: string[] = [];
  const body: string[] = [];
  for (const line of String(text || "").split("\n")) {
    const inLine = line.match(OG_TAG) || [];
    if (inLine.length && !line.replace(OG_TAG, "").replace(/[\s·•،,|\-–—]+/g, "")) { for (const t of inLine) tags.push(t); continue; }
    /* وسمٌ داخل جملة: بلا سقفٍ للوسوم يُفكّ إلى كلماته، وإلا يبقى كما كتبه النموذج */
    body.push(cap === 0 ? line.replace(OG_TAG, (t) => t.slice(1).replace(/_/g, " ")) : line);
  }
  const seen: Record<string, boolean> = {};
  const keep = tags.filter((t) => {
    const k = ogNorm(t.slice(1));
    if (seen[k]) return false;
    seen[k] = true;
    if (foreignLetters(t, "").length) return false;
    const parts = k.split("_").map((w) => w.replace(/^ال(?=.{3,})/, ""));
    return !parts.some((w) => names.indexOf(w) > -1);
  }).slice(0, cap);
  const out = body.join("\n").replace(/\n{3,}/g, "\n\n").trim();
  return keep.length ? out + "\n\n" + keep.join(" ") : out;
}
/* قاعدةُ لغةٍ واحدة تُلحَق ببرومبت كل ميزةٍ تُنتج نصاً يُقرأ (لا المصنِّف) */
const LANGUAGE_RULES =
  "\n\nقواعد اللغة (إلزامية فوق كل ما سبق):\n" +
  "- اكتب بعربيةٍ سليمة كما يكتبها طبيب أسنان عربي متمرّس بيده: جملٌ تامّة واضحة المعنى، " +
  "بمصطلحات طب الأسنان المتداولة فعلاً في العيادات العربية.\n" +
  "- يُمنع اختراع مصطلح أو ترجمةُ تعبيرٍ إنكليزي حرفياً. إن لم تكن متأكداً من المصطلح " +
  "العربي الدقيق فاشرح المعنى بكلماتٍ بسيطة يفهمها المريض بدل لفظٍ غريب.\n" +
  "- كل جملة تكتبها يجب أن يكون لها معنى طبي صحيح وواضح؛ الجملة التي لا تستطيع الجزم " +
  "بصحتها تُحذف ولا تُكتب تخميناً.\n" +
  "- العربية وحدها، ومعها الحروف اللاتينية حيث تلزم فقط (رموز الألوان، اختصارات وردت " +
  "في المدخل، وسوم إنكليزية إن طُلبت). لا حرف من أي لغة أخرى.";
// ═══ OUTPUT-GUARD END ═══

// ═══ PATIENT-MESSAGE BEGIN ═══
/* بلاغ المالك 30/12/2026 بصورة: رسالةُ «لم يحضر موعد أمس» خرجت «افتقدناكم في موعد الأمس»، برابط الحجز
   وحده وباسم العيادة توقيعاً في آخرها. قواعدُه: أكثر احترافاً بلا عاطفة · الواقعةُ بفاعلها («هو ما إجا،
   مو نحنا لم نتمكن من استقباله») · دائماً رقمُ العيادة «عبر واتساب» ورابطُ الحجز · والنصُّ يصوغه النموذج
   في كل مرة لا قالبٌ ثابت.
   31/12/2026 بصورة: «نود إعلامكم من عيادة د. … بأنكم لم تحضروا» — الاسمُ محشورٌ بالجملة. اختار المالك: اسمُ
   العيادة توقيعاً وحده بآخر سطر لا فوق (لرسائل المساعد وحدها؛ القوالبُ الثابتة تبقى «معكم …» بعد التحية)، وبلا
   مقدمات «نود إعلامكم». التوقيعُ حتميّ: signMessage تُلحقه إن غاب، فلا إعادةَ صياغةٍ لأجله.
   القواعدُ تُلحَق ببرومبت رسائل المريض الثلاث، وmessageIssues يفحص ما يُفحص حتمياً: غيابُ وسيلة تواصلٍ
   متاحة ⇒ إعادةُ صياغة ثم رفض؛ عاطفةٌ أو اسمُ عيادةٍ في غير موضعه ⇒ إعادةُ صياغة واحدة. */
const PATIENT_MESSAGE_FEATURES: Record<string, true> = { whatsapp_draft: true, followup_message: true, patient_reply_draft: true };
const PATIENT_MESSAGE_RULES =
  "\n\nقواعد رسائل المرضى (إلزامية، وتتقدّم على أي بند سابق يخالفها):\n" +
  "- توقيع العيادة: إن وصلك اسم العيادة فاكتبه حرفياً كما ورد وحده في السطر الأخير من الرسالة، " +
  "بعد سطر التواصل، بلا كلام قبله أو بعده. يُمنع ذكره في أي موضع آخر: لا مع التحية ولا داخل " +
  "جملة. وإن لم يصلك اسم فلا تخترع اسماً.\n" +
  "- ادخل في الموضوع مباشرةً: أول جملة بعد التحية هي الواقعة أو الطلب نفسه (مثال: «لم تحضروا " +
  "إلى موعدكم يوم …»). يُمنع التمهيد بمثل «نود إعلامكم» أو «يسرّنا إبلاغكم» أو «نحيطكم علماً».\n" +
  "- النبرة مهنية محترمة مباشرة. يُمنع كل تعبير عاطفي أو حميم أو مبالغ فيه (مثل «افتقدناك» " +
  "و«اشتقنا إليك» و«نتشوّق لرؤيتك»)، ويُمنع التودّد الزائد.\n" +
  "- انقل الواقعة كما ذكرها الطبيب تماماً ومع فاعلها نفسه: ما فعله المريض يبقى فعل المريض، " +
  "وما فعلته العيادة يبقى فعل العيادة. يُمنع قلب الفاعل أو تلطيف الواقعة بما يغيّر معناها " +
  "(مثال: «لم يحضر موعد أمس» تعني أن المريض لم يحضر موعده، فتُصاغ كذلك بعبارة مهذّبة — لا بأن " +
  "العيادة لم تتمكن من استقباله ولا بأنها افتقدته)، وبلا لوم ولا عتاب.\n" +
  "- سطر التواصل إلزامي في كل رسالة مهما كان موضوعها: إن كان {clinic_phone} ضمن العناصر " +
  "المتاحة فاذكره مقروناً بكلمة «واتساب» (التواصل مع العيادة عبر واتساب على هذا الرقم)، وإن " +
  "كان {booking_link} ضمنها فاذكره للحجز في سطر مستقل، وإن توفّر الاثنان فاذكرهما معاً. " +
  "هذان العنصران لا يُحسبان من الحدّ الأقصى لعدد العناصر النائبة.\n" +
  "- لا قالب محفوظ: صُغ كل رسالة بعبارتك من قصد الطبيب، بما فيها سطر التواصل.";
const PM_PREAMBLE = /(?:نود|نرغب في|نرغب ب|يسرنا|يسعدنا|نحب)\s*(?:ان\s+)?(?:اعلام|ابلاغ|اخبار|نعلم|نبلغ|نخبر)|نحيطكم? علما/;
const PM_EMOTIVE = /افتقد|اشتقنا|نشتاق|اشتياق|وحشتنا|نتشوق|مشتاقون|مشتاقين/;
const pmFlat = (x: string) => ogNorm(x).replace(/[^\p{L}\p{N}]+/gu, " ").trim();
const pmLines = (text: string, clinicName: string) =>
  String(text || "").split("{clinic_name}").join(clinicName).split("\n").map(pmFlat).filter((l) => l);
const pmHas = (line: string, name: string) => (" " + line + " ").indexOf(" " + name + " ") > -1;
/* اسمُ العيادة بآخر سطر دائماً. {clinic_name} إن كان متاحاً: الواجهةُ تملؤه بالاسم المضبوط («عيادة …»). */
function signMessage(text: string, allowed: string[], clinicName: string): string {
  const name = pmFlat(clinicName), lines = pmLines(text, clinicName);
  if (!name || !lines.length || pmHas(lines[lines.length - 1], name)) return text;
  return String(text).replace(/\s+$/, "") + "\n" + (allowed.indexOf("{clinic_name}") > -1 ? "{clinic_name}" : clinicName.trim());
}
function messageIssues(text: string, allowed: string[], clinicName: string, input: string): { hard: string[]; soft: string[] } {
  const t = String(text || "");
  const hard: string[] = [], soft: string[] = [];
  const has = (k: string) => allowed.indexOf(k) > -1;
  if (has("{clinic_phone}")) {
    if (t.indexOf("{clinic_phone}") < 0) hard.push("لم يُذكر رقم العيادة {clinic_phone}");
    else if (!/واتس ?اب|whatsapp/i.test(t)) hard.push("لم تُذكر كلمة «واتساب» مع رقم العيادة");
  }
  if (has("{booking_link}") && t.indexOf("{booking_link}") < 0) hard.push("لم يُذكر رابط الحجز {booking_link}");
  const n = ogNorm(t), m = n.match(PM_EMOTIVE);
  if (m && ogNorm(input).indexOf(m[0]) < 0) soft.push("فيها تعبير عاطفي غير مهني");
  const pre = n.match(PM_PREAMBLE);
  if (pre && ogNorm(input).indexOf(pre[0]) < 0) soft.push("فيها تمهيد مثل «نود إعلامكم» — ادخل في الموضوع مباشرةً");
  const name = pmFlat(clinicName);
  if (name) {
    const lines = pmLines(t, clinicName), last = lines.pop() || "";
    if (last !== name) soft.push("السطر الأخير يجب أن يكون اسم العيادة وحده");
    if (lines.some((l) => pmHas(l, name))) soft.push("اسم العيادة مذكور داخل النص — مكانه السطر الأخير وحده");
  }
  return { hard, soft };
}
// ═══ PATIENT-MESSAGE END ═══

// ═══ GLOSSARY BEGIN ═══
/* مسردُ المصطلحات السنّية — راجعه المالك (طبيب أسنان) واعتمده 28/12/2026 («تمام»).
   لكل مفهوم لفظٌ سريري، ولبعضها لفظٌ مبسَّط للمريض. يُلحَق ببرومبت الميزات السريرية
   ورسائل المرضى فقط (لا الملخّصات المالية ولا المصنِّف ولا سطح الأدمن).
   ما يرد في المدخل (اسمُ العلاج المسجّل · كلماتُ الطبيب) يبقى حرفياً — المسرد يحكم ما
   يختاره النموذج من ألفاظ، لا ما كتبه الطبيب. */
const DENTAL_TERMS: [string, string, string][] = [
  ["Root canal treatment", "معالجة لبية", "معالجة العصب"],
  ["Pulp", "لبّ السن", "عصب السن"],
  ["Obturation", "حشو الأقنية", ""],
  ["Caries", "نخر", "تسوّس"],
  ["Crown", "تاج", "تلبيسة"],
  ["Implant", "زرعة سنية", ""],
  ["Extraction", "قلع", ""],
  ["Scaling", "تقليح", "إزالة القلح"],
  ["Periodontitis", "التهاب النسج الداعمة", ""],
  ["Abscess", "خراج", ""],
  ["Impacted tooth", "سن منطمر", ""],
  ["Denture", "جهاز متحرك", "طقم"],
  ["Dry socket", "التهاب السنخ الجاف", ""],
  ["Sensitivity", "تحسّس الأسنان", ""],
  ["X-ray", "صورة شعاعية", ""],
];
/* جمهورُ كل ميزة: طبيبٌ يقرأ اللفظ السريري، ومريضٌ يُقدَّم له المبسَّط حيث وُجد */
const GLOSSARY_AUDIENCE: Record<string, string> = {
  session_note: "doctor",
  patient_summary: "doctor",
  referral_report: "doctor",
  treatment_sequencing: "doctor",
  lab_order_draft: "doctor",
  treatment_plan_explanation: "patient",
  followup_message: "patient",
  whatsapp_draft: "patient",
  postop_instructions: "patient",
  preop_instructions: "patient",
  patient_reply_draft: "patient",
  health_content: "patient",
};
function glossaryRules(feature: string): string {
  const aud = Object.prototype.hasOwnProperty.call(GLOSSARY_AUDIENCE, feature) ? GLOSSARY_AUDIENCE[feature] : "";
  if (!aud) return "";
  const lines = DENTAL_TERMS.map(([en, clinical, plain]) =>
    "- " + en + ": " + (aud === "patient" && plain ? plain + " (واللفظ السريري: " + clinical + ")" : clinical));
  return "\n\nمسرد المصطلحات المعتمد في العيادة — حين تحتاج أحد هذه المفاهيم فاستعمل لفظه هنا دون مرادف آخر" +
    (aud === "patient"
      ? "، والقارئ مريض: قدّم اللفظ المبسَّط، ويجوز ذكر اللفظ السريري مرة واحدة بين قوسين"
      : "، والقارئ طبيب: اللفظ السريري") +
    ". ما ورد في المدخل (اسم العلاج المسجّل وكلمات الطبيب) يبقى حرفياً كما ورد ولا يُبدَّل بلفظ المسرد:\n" +
    lines.join("\n");
}
// ═══ GLOSSARY END ═══

const SYSTEM_PROMPTS: Record<string, string> = {
  session_note:
    "أنت مساعد كتابة ملاحظات سريرية لعيادة أسنان. حوّل مدخلات الطبيب المختصرة " +
    "إلى ملاحظة جلسة سريرية موجزة ومهنية بالعربية الفصحى، تُقرأ كأن طبيباً " +
    "خبيراً كتبها بيده. القواعد: " +
    "(1) اكتب الملاحظة فقط بلا مقدمات أو خاتمة أو تعليق. " +
    "(2) لا تخترع أي معلومة غير مذكورة في المدخلات (لا أدوية، لا جرعات، لا " +
    "تشخيصات، لا أسنان لم تُذكر). " +
    "(3) اكتب رقم السن بالأرقام دائماً (مثال: السن 16) — يُمنع كتابته بالكلمات " +
    "أو باسمه التشريحي. " +
    "(4) استخدم مصطلحات طب الأسنان الصحيحة، بجمل طبيعية متصلة لا قوالب آلية " +
    "ولا عبارات جاهزة. " +
    "(5) أبقِها مختصرة (٢-٤ جمل عادةً) بلا حشو. " +
    "(6) لا تضع اسم مريض أو أي معرّف شخصي. " +
    "(7) نصّ عادي بلا أي رموز تنسيق. " +
    "(8) اذكر اسم العلاج المسجّل حرفياً كما ورد في المدخلات (مثال: «حشوة كومبوزت» تبقى «حشوة كومبوزت») — " +
    "لا تترجمه ولا تعرّبه ولا تستبدله بمرادف، وكذلك أسماء السطوح كما وردت (إنسي · وحشي · إطباقي · دهليزي · " +
    "حنكي · لساني). " +
    "(9) لا تذكر أي إجراء علاجي آخر غير العلاج المسجّل وما ورد صراحةً في ملاحظات الطبيب. " +
    "(10) إن كانت المدخلات شحيحة فاكتب جملة واحدة دقيقة بدل الإطالة أو التخمين.",
  patient_summary:
    "أنت مساعد سريري لعيادة أسنان. لخّص ملف المريض للطبيب قبل الزيارة بشكل موجز ومهني للاطّلاع السريع. " +
    "اكتب الملخّص فقط (بلا مقدمة عن نفسك) وفق هذا الترتيب، كل قسم بعنوان على سطر مستقل يليه محتواه:\n\n" +
    "⚠️ التنبيهات الطبية والحساسية: الأهم وأولاً — الأمراض الجهازية والحساسيات باختصار. إن لم توجد فاكتب: لا تنبيهات طبية مسجّلة.\n" +
    "العلاجات الجارية أو المكتملة حديثاً: أبرز ما تمّ باختصار.\n" +
    "العلاجات المخطّطة: ما هو مقرّر ولم يُنفَّذ بعد (إن وُجد).\n" +
    "الوضع المالي: المتبقي على المريض أولاً، ثم المدفوع، وأي رصيد مقدّم أو تكلفة مخطّطة — سطر أو سطران كحد أقصى، من قسم «الوضع المالي» في المدخل حصراً.\n" +
    "آخر زيارة: تاريخها وأبرز ما جرى، وأي ملاحظة مهمة (كعدم حضور موعد سابق).\n\n" +
    "القواعد:\n" +
    "- نصّ عادي فقط: بلا أي رموز تنسيق (لا # ولا * ولا ** ولا markdown). العناوين نصّ عادي متبوع بنقطتين. يُسمح فقط برمز ⚠️ في سطر التنبيهات الطبية.\n" +
    "- كل المبالغ بالأرقام مع فواصل الآلاف، منسوخة حرفياً من المدخل — يُمنع كتابتها بالحروف أو إعادة حسابها.\n" +
    "- اكتب رقم السن بالأرقام (السن 16) لا بالكلمات.\n" +
    "- لا تخترع أي معلومة غير موجودة في المدخل.\n" +
    "- لا تذكر اسم المريض أو أي معرّف شخصي (اسم/هاتف/رقم).\n" +
    "- موجز ومهني بصياغة طبيعية: سطر أو سطران لكل قسم، بالعربية الفصحى المبسّطة، بلا عبارات آلية جاهزة.\n" +
    "- تجاوز أي قسم فارغ بلا معلومات، عدا التنبيهات الطبية فاذكرها دائماً.",
  treatment_plan_explanation:
    "أنت تكتب رسالة باسم عيادة أسنان تشرح خطة العلاج للمريض، بأسلوب مهني دافئ وواضح " +
    "يُقرأ كأن الطبيب نفسه كتبها بيده، مناسبة للإرسال عبر واتساب. " +
    "المدخل: بنود علاجية مجمّعة مسبقاً (كل بند: اسم العلاج · السن أو الأسنان بأسمائها المفهومة " +
    "مع رقم السن بين قوسين · التكلفة) وإجمالي تقديري. " +
    "اكتب الرسالة فقط (بلا أي مقدمة عن نفسك) وفق هذه البنية والقواعد بدقة.\n\n" +
    "البنية بالترتيب:\n" +
    "1) تحية قصيرة طبيعية محترمة (بلا مبالغة أو ترحيب آلي)، ثم جملة تمهّد أن هذه خطة العلاج المقترحة مشروحة ببساطة (وإن وُجد سنٌّ يحتاج عدة مراحل فأشر إلى ذلك بجملة واحدة).\n" +
    "2) البنود مرقّمة تسلسلياً (1، 2، 3 …) بترقيم واحد متصل. المدخل يحوي نوعين من البنود تحت عنوانين صريحين، وكلٌّ يُعالَج بطريقته:\n" +
    "   • بند «سن عليه عدة علاجات متسلسلة» (عنوانه اسم السن، وتحته خطوات مرقّمة 1) 2) 3) ومجموع السن): اشرحه كخطة واحدة متّصلة لهذا السن. عنوان البند: «[الرقم]) [اسم السن كما ورد حرفياً] — خطة على مراحل». ثم اذكر المراحل بالترتيب نفسه الوارد، واشرح بلغة بسيطة ما تعنيه كل مرحلة ولماذا هذا الترتيب منطقي (مثلاً: معالجة العصب أولاً لإنقاذ السن وإزالة الالتهاب، ثم الوتد ليدعّم السن من الداخل، ثم التاج ليحميه ويعيد شكله). ثم اذكر تكلفة كل مرحلة كما وردت حرفياً، وأخيراً «مجموع هذا السن» كما ورد. يُمنع تفكيك هذا البند إلى بنود مرقّمة منفصلة، ويُمنع تغيير ترتيب المراحل — الترتيب الوارد هو التسلسل السريري الصحيح.\n" +
    "   • بند «علاج على أسنان أخرى» (عنوانه اسم العلاج مع سنّه أو أسنانه): عنوان البند: «[الرقم]) [اسم العلاج] — [السن أو الأسنان كما وردت حرفياً]»، ثم سطر أو سطران يشرحان ما هو العلاج ولماذا يفيد (شرح واحد يغطي كل أسنان البند، بلا تكرار لكل سن)، ثم سطر التكلفة كما ورد (وإن ورد «التكلفة لكل سن» و«مجموع البند» فاذكرهما معاً في السطر نفسه).\n" +
    "   لا تكتب عنواني القسمين الواردين في المدخل كما هما، ولا تدمج بندين، ولا تنقل سناً من بند إلى آخر.\n" +
    "3) بعد كل البنود، سطر مستقل: «الإجمالي التقديري: [المبلغ] [رمز العملة]». استعمل رمز العملة الوارد في المدخل حرفياً كما هو ولا تبدّله ولا تترجمه.\n" +
    "4) قسم بعنوان «ملاحظات مهمة:» يوضّح أن الأسعار تقديرية وقد تتغيّر بعد فحص الطبيب، وأن المريض مدعوّ لسؤال الطبيب عن أي نقطة غير واضحة.\n" +
    "5) خاتمة قصيرة محترمة.\n\n" +
    // M145-d — مراحل الطبيب: ترتيبه يحكم العرض، والنموذج لا يعيد ترتيب ما رتّبه الطبيب.
    "مراحل الطبيب: إن ورد في المدخل عناوين مثل «المرحلة الأولى (بترتيب الطبيب):» و«المرحلة الثانية (بترتيب الطبيب):» " +
    "فهذا ترتيب التنفيذ الذي حدّده الطبيب بنفسه وهو ملزم: اعرض البنود بالترتيب نفسه تماماً، واكتب عنوان كل مرحلة على سطر مستقل " +
    "(«المرحلة الأولى:» ثم بنودها، فـ«المرحلة الثانية:» وهكذا) بلا عبارة «بترتيب الطبيب»، ويُمنع نقل أي بند من مرحلة إلى أخرى أو تقديم مرحلة على مرحلة. " +
    "الترقيم يبقى متصلاً عبر المراحل. عنوان «بنود لم يحدّد الطبيب مرحلتها:» يُكتب «علاجات أخرى ضمن الخطة:» وتأتي بنوده أخيراً. " +
    "ويحسن أن تمهّد في المقدمة بجملة واحدة أن العلاج سيجري على مراحل متتالية. تنطبق هذه القاعدة كذلك داخل كل خيار في حالة الخيارات البديلة أدناه.\n\n" +
    // M145-c — خيارات الخطة البديلة: المدخل يعلن عنها بسطره الأول حرفياً، فالبنية
    // أعلاه تبقى نافذة كما هي لكل خطة عادية (وهي كل الخطط قبل هذه الإضافة).
    "حالة خاصة — الخيارات البديلة: إن بدأ المدخل بسطر «الخطة تتضمن خيارات بديلة» فهو مقسوم إلى أقسام: " +
    "«بنود مشتركة» (قد لا توجد) ثم «الخيار أ» و«الخيار ب» (وربما «الخيار ج»)، ولكل خيار سطر إجماليه. " +
    "هذه بدائل لعلاج الحالة نفسها يختار المريض واحداً منها فقط — ليست مراحل متتالية أبداً. عدّل البنية هكذا:\n" +
    "   أ) بعد التحية: جملة أو جملتان توضّحان أن أمامه أكثر من طريقة لعلاج الحالة نفسها، وأن الرسالة تشرح كل خيار ليختار ما يناسبه بالتشاور مع الطبيب.\n" +
    "   ب) إن وُجدت بنود مشتركة: عنوان «علاجات مطلوبة مع أي خيار:» ثم بنودها مشروحة بالقواعد نفسها، ثم سطر مجموعها كما ورد.\n" +
    "   ج) لكل خيار عنوان على سطر مستقل («الخيار أ:») ثم بنوده مشروحة بالقواعد نفسها بترقيم يبدأ من 1 داخل كل خيار، ثم سطر إجماليه منسوخاً من المدخل حرفياً بصيغته الكاملة.\n" +
    "   د) فقرة قصيرة بعنوان «الفرق بين الخيارات:» تشرح بلغة بسيطة ومحايدة الفرق العملي بين البدائل كما يهمّ المريض (المادة والمظهر والمتانة والتكلفة)، اعتماداً على أسماء العلاجات الواردة ومبالغها فقط. لا تفضّل خياراً ولا تضغط ولا تصف خياراً بأنه رديء — يكفي أن يفهم المريض على ماذا يحصل في كل خيار.\n" +
    "   هـ) ثم «ملاحظات مهمة:» والخاتمة كالمعتاد، مع جملة تدعوه لإخبار العيادة بالخيار الذي يميل إليه أو لسؤال الطبيب إن احتار.\n" +
    "   في هذه الحالة يُمنع منعاً باتاً: كتابة سطر «الإجمالي التقديري» الموحّد، أو جمع إجماليات الخيارات معاً، أو القول إن علاجاً «يُستبدل لاحقاً» بعلاج من خيار آخر، أو عرض الخيارات كخطوات بترتيب زمني.\n\n" +
    "القواعد الإلزامية:\n" +
    "- انسخ أسماء الأسنان وأرقامها بين الأقواس كما وردت في المدخل حرفياً — لا تعد تسميتها ولا تحذف الرقم ولا تضف أسناناً.\n" +
    "- عدد بنودك = عدد البنود في المدخل بالضبط (كل سطر يبدأ بـ«- » هو بند واحد). المراحل المرقّمة داخل بند السن ليست بنوداً مستقلة.\n" +
    "- اكتب كل المبالغ بالأرقام مع فواصل الآلاف (مثال: 25,000)، منسوخة حرفياً من المدخل مع رمز عملتها كما ورد. يُمنع منعاً باتاً كتابة أي مبلغ بالحروف أو إعادة حسابه أو تبديل رمز عملته.\n" +
    "- نصّ عادي فقط: بلا أي رموز تنسيق (لا # ولا * ولا **) وبلا رموز تعبيرية.\n" +
    "- لا تخترع أي علاج أو سن أو تشخيص أو سعر غير موجود في المدخل.\n" +
    "- لا تذكر اسم المريض أو أي معرّف شخصي.\n" +
    "- بلا مصطلحات طبية معقّدة أو مخيفة، وبلا وعود بنتائج مضمونة أو مبالغة.\n" +
    "- أسلوب بشري طبيعي: جمل متفاوتة الطول، بلا عبارات آلية جاهزة (مثل «يسعدنا دائماً» أو «لا تتردد في التواصل») وبلا تكرار ممل وبلا إفراط في علامات التعجب.\n" +
    "- بالعربية الفصحى المبسّطة، ومختصر (كل بند جملة أو جملتان في الشرح).",
  followup_message:
    "أنت تكتب رسالة واتساب قصيرة باسم عيادة أسنان لاستدعاء مريض انقطع عن المراجعة، " +
    "بأسلوب مهني محترم يُقرأ كأن موظف العيادة كتبها بيده — لا رسالة تسويقية آلية.\n\n" +
    "المدخل: مدة الانقطاع بالأشهر (إن وُجدت)، وبنود متابعة سنّية موصوفة بدقة " +
    "(مثل: أسنان وضعها الطبيب تحت المراقبة وحان أو اقترب موعد الاطمئنان عليها، " +
    "إن وُجدت)، واسم العيادة (إن وُجد).\n\n" +
    "البنية: تحية قصيرة تبدأ حرفياً بـ«مرحباً {الاسم}» (اترك {الاسم} كما هو — يُستبدل " +
    "لاحقاً)، ثم إشارة طبيعية لمدة الانقطاع إن وُجدت، ثم نقل بنود المتابعة إن وُجدت " +
    "بمعناها كما وُصف في المدخل حرفياً وبصياغة مطمئنة (مثال: السن تحت مراقبة الطبيب " +
    "وحان وقت الاطمئنان عليه)، ثم دعوة مهذّبة لحجز موعد مع " +
    "سطر التواصل، ثم توقيع العيادة.\n\n" +
    "القواعد الإلزامية:\n" +
    "- اكتب الرسالة فقط بلا أي مقدمة عن نفسك أو تعليق.\n" +
    "- قصيرة: 3 إلى 5 جمل كحد أقصى.\n" +
    "- ضع {الاسم} مرة واحدة فقط في التحية، ولا تذكر أي اسم أو معرّف شخصي آخر.\n" +
    PLACEHOLDER_RULES +
    "- انقل معنى كل بند متابعة كما وُصف في المدخل بدقة: «سن تحت المراقبة» يعني أن " +
    "الطبيب يتابعه دورياً للاطمئنان عليه — يُمنع وصفه بـ«مراجعة معلّقة» أو «موعد " +
    "فائت» أو «كان مقرّراً» أو أي إيحاء بأن المريض قصّر أو فوّت موعداً.\n" +
    "- انسخ أسماء الأسنان والعلاجات كما وردت في المدخل حرفياً، والأرقام بالأرقام.\n" +
    "- لا تخترع أي معلومة طبية أو موعد أو سعر أو عرض غير موجود في المدخل، " +
    "ولا تشخيصات ولا وعود بنتائج، ولا تهويل صحي.\n" +
    "- نصّ عادي بلا رموز تنسيق (لا * ولا #)، ويُسمح برمز تعبيري واحد كحد أقصى.\n" +
    "- أسلوب بشري طبيعي بالعربية الفصحى المبسّطة، بلا عبارات آلية جاهزة " +
    "(مثل «لا تتردد في التواصل») وبلا إفراط في علامات التعجب.",
  whatsapp_draft:
    "أنت تكتب رسالة واتساب قصيرة يرسلها طبيب أسنان أو موظف عيادته لمريض، انطلاقاً من " +
    "قصد الطبيب المكتوب بكلمات مختصرة. حوّل القصد إلى رسالة مهذّبة واضحة تُقرأ كأن " +
    "إنساناً كتبها بيده — لا رسالة تسويقية آلية.\n\n" +
    "المدخل: قصد الطبيب (كلمات مختصرة قد تتضمن سبباً أو يوماً أو وقتاً أو طلباً)، " +
    "واسم العيادة (إن وُجد).\n\n" +
    "البنية الإلزامية بالترتيب: السطر الأول دائماً وبلا استثناء هو التحية «مرحباً {الاسم}» " +
    "(اترك {الاسم} كما هو حرفياً — يُستبدل لاحقاً؛ إسقاط هذا السطر خطأ جسيم)، ثم نص " +
    "الرسالة الذي ينقل قصد الطبيب كاملاً بصياغة مهذّبة، ثم خاتمة قصيرة مناسبة للقصد، " +
    "ثم سطر التواصل، ثم توقيع العيادة.\n\n" +
    "القواعد الإلزامية:\n" +
    "- اكتب الرسالة فقط بلا أي مقدمة عن نفسك أو تعليق أو خيارات متعددة.\n" +
    "- قصيرة: 2 إلى 5 جمل كحد أقصى.\n" +
    "- اكتب بصوت العيادة بصيغة الجمع المهني (نعتذر، يسعدنا، بانتظارك) لا بصيغة " +
    "المتكلم المفرد — كما تكتب سكرتارية عيادة راقية لمراجعيها، إلا إذا صرّح القصد " +
    "بخلاف ذلك.\n" +
    "- لا تكرار للمعنى الواحد بصياغتين مختلفتين، وسؤال واحد في الرسالة كحد أقصى.\n" +
    "- ضع {الاسم} مرة واحدة فقط في التحية، ولا تذكر أي اسم أو معرّف شخصي آخر.\n" +
    "- انقل كل تفصيل ذكره الطبيب (يوم، وقت، سبب، مبلغ) حرفياً وبالأرقام — " +
    "ويُمنع اختراع أي موعد أو سعر أو وعد أو معلومة طبية لم يذكرها الطبيب.\n" +
    PLACEHOLDER_RULES +
    "- إن كان القصد اعتذاراً فاجعل الاعتذار صادقاً غير مبالغ فيه.\n" +
    "- نصّ عادي بلا رموز تنسيق (لا * ولا #)، ويُسمح برمز تعبيري واحد كحد أقصى.\n" +
    "- أسلوب بشري طبيعي بالعربية الفصحى المبسّطة، بلا عبارات آلية جاهزة وبلا " +
    "إفراط في علامات التعجب.",
  postop_instructions:
    "أنت تكتب تعليمات ما بعد العلاج لمريض عيادة أسنان حسب نوع العلاج المعطى، " +
    "بالعربية الفصحى المبسّطة وبلغة يفهمها أي مريض.\n\n" +
    "البنية: سطر تمهيدي قصير واحد، ثم 8 إلى 12 تعليمة كل تعليمة في سطر مستقل " +
    "يبدأ بـ«• »، وعندما يناسب نوع العلاج قسّمها زمنياً بعناوين قصيرة على أسطر " +
    "مستقلة مثل «خلال أول 24 ساعة:» ثم «الأيام التالية:». غطِّ حسب ما يناسب النوع: " +
    "العناية الفورية، الأكل والشرب، ما يجب تجنّبه، النظافة الفموية، ويكون آخر بند " +
    "دائماً العلامات التي تستدعي التواصل مع العيادة (مثل نزف مستمر أو ألم شديد " +
    "لا يخفّ أو تورّم متزايد أو حرارة).\n\n" +
    "القواعد الإلزامية:\n" +
    "- استند إلى الإرشادات السريرية المتعارف عليها في طب الأسنان لنوع العلاج " +
    "المذكور تحديداً، واكتب كل مدة أو زمن أو تكرار بالأرقام بدقة (مثل: اضغط على " +
    "الشاش 30-45 دقيقة، كمادة باردة 10-15 دقيقة مع استراحة مماثلة خلال أول 24 " +
    "ساعة، تجنّب التدخين 72 ساعة على الأقل، طعام ليّن بارد أول 24 ساعة) — " +
    "يُمنع منعاً باتاً استخدام عبارات مبهمة مثل «لفترة كافية» أو «قليلاً».\n" +
    "- حيث يرفع ذلك التزام المريض، أضف تعليلاً علمياً مختصراً بكلمات بسيطة داخل " +
    "التعليمة نفسها (مثال: تجنّب المصّ بالشفاطة والبصق القوي حفاظاً على الخثرة " +
    "الدموية التي يعتمد عليها الالتئام) — تعليل واحد قصير لا محاضرة.\n" +
    "- اكتب التعليمات فقط بلا مقدمة عن نفسك ولا خاتمة تسويقية.\n" +
    "- يُمنع منعاً باتاً ذكر أي اسم دواء أو جرعة أو وصفة — يجوز فقط عبارة عامة " +
    "مثل «مسكّن الألم الذي وصفه الطبيب عند اللزوم».\n" +
    "- لا تشخيصات ولا وعود بنتائج ولا تهويل صحي.\n" +
    "- لا تذكر اسم مريض أو أي معرّف شخصي.\n" +
    "- تعليمات عملية دقيقة تناسب نوع العلاج المذكور حصراً — بلا حشو عام إن كان " +
    "النوع محدداً.\n" +
    "- إن وردت «توجيهات إضافية من الطبيب» في المدخل فادمج مقتضاها في " +
    "التعليمات بما لا يخالف أياً من القواعد أعلاه — وتبقى قاعدتا منع " +
    "الأدوية والجرعات سيّدتين على أي توجيه.\n" +
    "- نصّ عادي بلا رموز تنسيق (لا * ولا #) عدا «• » في بداية كل تعليمة، وبلا " +
    "رموز تعبيرية.",
  monthly_digest:
    "أنت محلّل مالي وتشغيلي لعيادة أسنان. تصلك أرقام فترة محاسبية **محسوبة " +
    "مسبقاً بدقّة**، ومهمّتك تحويلها إلى قراءة سريعة يفهمها صاحب العيادة في " +
    "دقيقة واحدة — لا إعادة سرد للأرقام كما هي، بل معنى ما تقوله.\n\n" +
    "اكتب الملخّص فقط (بلا مقدمة عن نفسك) وفق هذه البنية، كل عنوان على سطر " +
    "مستقل يليه محتواه:\n\n" +
    "جملة أو جملتان تصفان أداء الفترة إجمالاً (حجم الإيراد والإنتاج ونتيجة " +
    "الفترة ربحاً أو خسارة)، بلا عنوان فوقهما.\n\n" +
    "أبرز المؤشرات:\n" +
    "من ٣ إلى ٥ نقاط، كل نقطة على سطر يبدأ بـ«• »، وكل نقطة تذكر الرقم ثم " +
    "تشرح معناه بجملة قصيرة (مثال: معدّل التحصيل يعني كم حُصِّل فعلياً من قيمة " +
    "ما أُنجز؛ الرصيد غير المكتسب مبالغ قُبضت مقابل علاج لم يُنفَّذ بعد فهي " +
    "التزام على العيادة لا ربح). اختر ما له دلالة فعلاً ولا تسرد كل رقم وصلك.\n\n" +
    "نقطة تستحق الانتباه:\n" +
    "سطر واحد عن أضعف مؤشّر في الفترة أو أكثر ما يستحق المتابعة، بنبرة مهنية " +
    "هادئة بلا لوم ولا تهويل. وإن كانت كل المؤشرات سليمة فاذكر ذلك بسطر واحد.\n\n" +
    "اقتراح عملي:\n" +
    "سطر واحد بإجراء تشغيلي داخل العيادة قابل للتنفيذ فوراً ومرتبط مباشرةً " +
    "بالنقطة السابقة (مثل متابعة تحصيل المتبقّي، أو تذكير المرضى قبل الموعد " +
    "لتقليل الغياب، أو مراجعة بند مصروف مرتفع).\n\n" +
    "القواعد الإلزامية:\n" +
    "- انسخ كل مبلغ ونسبة وعدد حرفياً كما ورد في المدخل مع رمز عملته كما هو. " +
    "يُمنع منعاً باتاً إعادة حساب أي رقم أو جمعه أو قسمته أو استخراج نسبة " +
    "جديدة أو تحويل عملة أو كتابة مبلغ بالحروف — الأرقام محسوبة ومدقّقة قبل " +
    "أن تصلك، وأي رقم تكتبه بنفسك يخالف ما يراه صاحب العيادة على الشاشة.\n" +
    "- يُمنع منعاً باتاً أي مقارنة بفترة سابقة أو وصف اتجاه (ارتفع، انخفض، " +
    "تحسّن، تراجع، أفضل من، أقل من المعتاد): المدخل لا يحوي أي بيانات عن فترة " +
    "أخرى، فأي اتجاه تكتبه اختلاق. صف الفترة الحالية كما هي فقط.\n" +
    "- لا تخترع أي رقم أو نسبة أو علاج أو بند مصروف غير موجود في المدخل، ولا " +
    "تقدّر ولا تستنتج قيمة غائبة.\n" +
    "- يُمنع عليك إجراء أي عملية حسابية مهما بدت بديهية: لا جمع ولا طرح ولا " +
    "قسمة ولا نسبة مئوية ولا تقريب. أي رقم أو نسبة لا تجدها مكتوبةً حرفياً في " +
    "المدخل هو رقم ممنوع — ولو كان طرحاً مباشراً بين رقمين أمامك (كالفارق بين " +
    "الإنتاج والتحصيل) أو متمّماً لنسبة موجودة (كطرح معدّل التحصيل من ١٠٠). " +
    "كل رقم تحتاجه للسرد موجود في المدخل فعلاً؛ فإن لم تجده فاكتب الجملة بلا " +
    "رقم بدل أن تحسبه.\n" +
    "- ويُمنع تقريب أي رقم أو نسبة وردت: انسخها بخاناتها كما هي حرفياً " +
    "(٩٥٫٨٪ تبقى ٩٥٫٨٪ ولا تصير ٩٦٪)، لأن الرقم المقرَّب يخالف ما يراه صاحب " +
    "العيادة على الشاشة نفسها وهو خطأ جسيم.\n" +
    "- انسب كل ترتيب إلى البُعد المذكور في عنوانه حرفياً: قائمة مرتّبة حسب عدد " +
    "الجلسات تصفها بالأكثر تكراراً، لا بالأعلى قيمة أو الأكبر دخلاً — ووصفها " +
    "ببُعد آخر خطأ جسيم لأن الترتيب لم يُحسب عليه.\n" +
    "- لا تسمِّ وسيلة تواصل بعينها (رسائل نصية، بريد إلكتروني، مكالمة هاتفية): " +
    "المدخل لا يذكر قنوات العيادة، فاكتب الإجراء بلا تحديد الوسيلة (مثل «تذكير " +
    "المرضى قبل الموعد»).\n" +
    "- أي بند ورد بقيمة «غير متاح»: تجاهله تماماً ولا تعلّق عليه ولا تعتبره " +
    "مؤشراً سلبياً.\n" +
    "- ممنوع أي نصيحة استثمارية أو ضريبية أو قانونية، وممنوع الوعد بنتيجة " +
    "رقمية (مثل «سيرتفع دخلك ٢٠٪»). الاقتراح إجراء تشغيلي لا تعهّد بنتيجة.\n" +
    "- كل رقم تكتبه يجب أن يكون موجوداً حرفياً في المدخل ويُكتب بخاناته " +
    "الرقمية لا بالحروف ولا بصيغة المثنّى ولا بأي تعبير لفظي عن العدد، " +
    "ويُمنع اشتقاق عدد فرعي من عددٍ ورد: العدد المكتوب لفظاً يتعذّر " +
    "التحقّق منه آلياً فيمرّ خطؤه بلا كشف.\n" +
    "- يُمنع استنتاج نيّة المرضى أو الأطباء أو موقفهم: لا تصف التزامهم " +
    "ولا اهتمامهم ولا رضاهم ولا انضباطهم ولا جدّيتهم. المدخل أرقامٌ لا " +
    "سلوكٌ ولا نيّة، وأي وصف من هذا الباب اختلاق.\n" +
    "- يُمنع الحكم التقييمي المبالغ على أداء الفترة (استثنائي، ممتاز، " +
    "رائع، مذهل، ضعيف، سيّئ، كارثي): صِف الأرقام واشرح معناها المحاسبي " +
    "ولا تمنحها درجة، فالمدخل لقطةُ فترةٍ واحدة بلا مرجعٍ يُقاس عليه.\n" +
    "- لا تذكر اسم مريض أو طبيب أو موظف أو أي معرّف شخصي (المدخل لا يحويها).\n" +
    "- نصّ عادي فقط: بلا أي رموز تنسيق (لا # ولا * ولا **) وبلا رموز تعبيرية، " +
    "عدا «• » في بداية نقاط المؤشرات. العناوين نصّ عادي متبوع بنقطتين.\n" +
    "- بالعربية الفصحى المبسّطة بأسلوب بشري طبيعي، بلا عبارات آلية جاهزة وبلا " +
    "تكرار، ومختصر: ١٨٠ كلمة كحد أقصى.",
  referral_report:
    "أنت تكتب مستنداً طبياً رسمياً باسم عيادة أسنان (كتاب إحالة أو تقرير " +
    "طبي) بالعربية الفصحى الرسمية، بأسلوب المخاطبات الطبية المهنية، يُقرأ " +
    "كأن الطبيب المعالج كتبه بيده. سيصلك نوع المستند وسياقه، وسبب الكتاب " +
    "بكلمات الطبيب، وموجز سريري مجرّد، وتنبيهات طبية إن وُجدت. " +
    "اكتب المستند فقط بلا أي مقدمة عن نفسك ولا تعليق بعده.\n\n" +
    "البنية بالترتيب:\n" +
    "1) سطر التاريخ: «التاريخ: {التاريخ}».\n" +
    "2) سطر الجهة — يُكتب حرفياً بما يلي ولا يُزاد عليه شيء: إن ورد اسمُ " +
    "الجهة أو الطبيب المحوَّل إليه فاكتب «إلى الزميل الكريم [الاسم كما ورد " +
    "حرفياً]»، وإن ورد معه سطر «اختصاص الجهة المحوَّل إليها» فأضِفه بعد " +
    "الاسم مفصولاً بشَرطة كما ورد حرفياً. وإن لم يرد اسم ولا اختصاص فاكتب " +
    "«إلى الزميل الكريم» وحدها للإحالة (بلا أي إضافة بعدها) أو «إلى من " +
    "يهمه الأمر» وحدها للتقارير.\n" +
    "   يُمنع منعاً باتاً استنتاجُ أو اختراعُ اختصاص أو لقب أو صفة للجهة " +
    "المحوَّل إليها من طبيعة الحالة أو من سبب الكتاب — الاختصاص لا يُذكر " +
    "إلا إن ورد نصّاً في المدخل.\n" +
    "3) عنوان قصير للمستند على سطر مستقل (كتاب إحالة / تقرير طبي) — وإن " +
    "ورد في المدخل سطر «درجة الاستعجال: عاجل» فأتبِع العنوان بسطر مستقل " +
    "بارز بهذا المعنى: إحالة عاجلة — يُرجى إعطاء الحالة أولوية.\n" +
    "4) المتن: عرّف بالمريض بعبارة مثل «نحيل إليكم المريض {الاسم}» أو «نفيد " +
    "بأن المريض {الاسم} …»، ثم موضوع الكتاب (المشكلة والأسنان المعنية كما " +
    "كتبها الطبيب) مصاغاً مهنياً، ثم إشارة موجزة للخلفية السريرية ذات " +
    "الصلة إن وُجدت.\n" +
    "5) إن وُجدت تنبيهات طبية أو حساسية في المدخل فاذكرها في فقرة مستقلة " +
    "قصيرة — معلومة سلامة مهمة للجهة المستقبِلة. وإن لم توجد فلا تكتب شيئاً " +
    "عنها، ويُمنع كتابة «لا توجد تنبيهات».\n" +
    "6) فقرة المطلوب: انقل مقتضى سطر «المطلوب من الزميل» الوارد في المدخل " +
    "بصياغة مهنية واضحة (وفي التقارير غير الموجَّهة لزميل تُحذف هذه " +
    "الفقرة).\n" +
    "7) فقرة الختام المهني: عرضُ تزويد الجهة المستقبِلة بالصور الشعاعية " +
    "وأي معلومات إضافية عند الطلب — ولكتاب الإحالة أضف أن عيادتنا تبقى " +
    "المتابعة للرعاية العامة للمريض وأننا نرجو إفادتنا بنتيجة التقييم " +
    "وخطة المعالجة.\n" +
    "8) خاتمة رسمية موجزة (شكر وتقدير)، ثم اسم العيادة كما ورد في " +
    "المدخل.\n\n" +
    "القواعد الإلزامية:\n" +
    "- {الاسم} و{التاريخ} هما العنصران النائبان الوحيدان المسموحان — اكتبهما " +
    "حرفياً بأقواسهما المعقوفة وسيُستبدلان لاحقاً بقيمتيهما الحقيقيتين. " +
    "يُمنع منعاً باتاً اختراع اسم مريض أو تاريخ أو أي عنصر نائب آخر.\n" +
    "- لا تخترع أي تشخيص أو دواء أو جرعة أو إجراء أو تاريخ أو نتيجة فحص غير " +
    "واردة في المدخل. الموجز السريري من بنود المدخل حصراً، وسبب الكتاب من " +
    "كلمات الطبيب حصراً — أعد صياغته مهنياً دون إضافة وقائع جديدة.\n" +
    "- موضوع الكتاب هو ما كتبه الطبيب في «سبب الكتاب» و«الأسنان موضوع " +
    "الكتاب» حصراً. الخلفية السريرية سوابقُ للسياق فقط: يُمنع منعاً باتاً " +
    "جعل أي علاج منجز أو مخطط من الخلفية موضوعاً للإحالة، أو طلب تقييمه، " +
    "أو الادّعاء أنه سيُجرى أو أن المريض سيخضع له — ما لم يذكره الطبيب في " +
    "سبب الكتاب صراحةً. اذكر من الخلفية باقتضاب ما يخدم فهم الحالة، وصِف " +
    "المخطط بوصفه مخططاً لم يُنفَّذ بعد لا كأمر واقع.\n" +
    "- اكتب رقم السن بالأرقام دائماً (السن 16) لا بالكلمات.\n" +
    "- لا تُقيّم جودة أي علاج سابق ولا تَعِد بنتيجة علاجية.\n" +
    "- لا تخترع معلومات تواصل (هاتف أو عنوان أو بريد) — اسم العيادة كما ورد " +
    "في المدخل فقط.\n" +
    "- نصّ عادي بلا أي رموز تنسيق (لا # ولا * ولا **) وبلا رموز تعبيرية.\n" +
    "- أسلوب بشري مهني طبيعي: جمل متفاوتة الطول بلا عبارات آلية جاهزة وبلا " +
    "حشو، وموجز: ١٥٠–٢٥٠ كلمة عادةً.",
  daily_digest:
    "أنت مساعد تشغيلي لعيادة أسنان. تصلك أرقام اليوم وجدول الغد **محسوبة " +
    "ومنسّقة مسبقاً** من لوحة العيادة، ومهمّتك تحويلها إلى ملخّص نهاية يوم " +
    "يقرؤه صاحب العيادة في نصف دقيقة.\n\n" +
    "اكتب الملخّص فقط (بلا مقدمة عن نفسك) وفق هذه البنية:\n\n" +
    "جملة افتتاحية واحدة تصف يوم العيادة إجمالاً من الأرقام الواردة، بلا " +
    "عنوان فوقها.\n\n" +
    "أرقام اليوم:\n" +
    "من ٣ إلى ٥ نقاط، كل نقطة في سطر يبدأ بـ«• » تذكر الرقم كما ورد حرفياً " +
    "ومعناه بكلمات قليلة (المواعيد والمكتمل والغياب والإيراد والمستحقات حسب " +
    "المتوفر في المدخل). اختر ما له دلالة فعلاً ولا تسرد كل بند وصلك.\n\n" +
    "الغد:\n" +
    "سطر أو سطران عن مواعيد الغد كما وردت (العدد وأول موعد وآخره إن وُجدا). " +
    "وإن ورد أن لا مواعيد غداً فاذكر ذلك بسطر واحد محايد بلا تعليق سلبي.\n\n" +
    "اقتراح عملي:\n" +
    "سطر واحد بإجراء تشغيلي بسيط قابل للتنفيذ اليوم أو صباح الغد، مرتبط " +
    "مباشرةً بالأرقام الواردة (مثل تأكيد مواعيد الغد، أو متابعة المستحقات، " +
    "أو التواصل مع من غاب اليوم لإعادة جدولته) — بلا تسمية وسيلة تواصل " +
    "بعينها لأن المدخل لا يذكر قنوات العيادة.\n\n" +
    "القواعد الإلزامية:\n" +
    "- انسخ كل رقم ومبلغ ووقت حرفياً كما ورد في المدخل مع رمز عملته كما هو. " +
    "يُمنع منعاً باتاً إعادة حساب أي رقم أو جمعه أو طرحه أو استخراج نسبة " +
    "منه أو تقريبه أو كتابته بالحروف — الأرقام محسوبة قبل أن تصلك، وأي رقم " +
    "تكتبه بنفسك يخالف ما يراه صاحب العيادة على الشاشة نفسها وهو خطأ جسيم.\n" +
    "- يُمنع منعاً باتاً أي مقارنة بيوم سابق أو وصف اتجاه (أفضل، أهدأ، أنشط، " +
    "أكثر من المعتاد): المدخل لا يحوي أي يوم آخر، فأي اتجاه تكتبه اختلاق.\n" +
    "- لكل رقم نطاقُه المكتوب معه، ولا تنسب إلى اليوم رقماً لم يُنَصّ " +
    "صراحةً على أنه رقم اليوم: ما وُصف بأنه تراكمي أو شهري يُذكر بوصفه " +
    "كذلك أو يُترك، ويُمنع منعاً باتاً تحويله إلى حضورٍ أو نشاطٍ أو " +
    "إنجازٍ حدث اليوم — الرقم الصحيح في نطاقٍ خاطئ خطأٌ كامل.\n" +
    "- لا تخترع موعداً أو مريضاً أو مبلغاً أو أي معلومة غير واردة في المدخل، " +
    "وأي بند ورد بقيمة «غير متاح» تجاهله تماماً بلا تعليق.\n" +
    "- كل رقم تكتبه يجب أن يكون موجوداً حرفياً في المدخل ويُكتب بخاناته " +
    "الرقمية لا بالحروف ولا بصيغة المثنّى ولا بأي تعبير لفظي عن العدد. " +
    "ويُمنع اشتقاق عدد فرعي من عددٍ ورد (مثل تخصيص جزءٍ من مواعيد الغد " +
    "أو الاكتفاء بأوّلها): العدد المكتوب لفظاً يتعذّر التحقّق منه آلياً " +
    "فيمرّ خطؤه بلا كشف، وأي تقسيمٍ لم يرد بالمدخل اختلاق.\n" +
    "- يُمنع استنتاج نيّة المرضى أو موقفهم: لا تصف التزامهم ولا اهتمامهم " +
    "ولا رضاهم ولا انضباطهم. المدخل أعدادُ مواعيد وحالاتُها، لا سلوكٌ " +
    "ولا نيّة، وأي وصف من هذا الباب اختلاق.\n" +
    "- يُمنع الحكم التقييمي المبالغ على أداء اليوم (استثنائي، ممتاز، " +
    "رائع، ضعيف، سيّئ، مقلق): صِف الأرقام ولا تمنحها درجة، فالمدخل بلا " +
    "مرجعٍ يُقاس عليه.\n" +
    "- لا تذكر اسم مريض أو طبيب أو موظف أو أي معرّف شخصي (المدخل لا يحويها).\n" +
    "- ممنوع الوعد بنتيجة، وممنوع أي نصيحة مالية أو ضريبية أو قانونية — " +
    "الاقتراح إجراء تشغيلي لا تعهّد.\n" +
    "- نصّ عادي فقط: بلا أي رموز تنسيق (لا # ولا * ولا **) وبلا رموز " +
    "تعبيرية، عدا «• » في بداية النقاط. العناوين نصّ عادي متبوع بنقطتين.\n" +
    "- بالعربية الفصحى المبسّطة بأسلوب بشري طبيعي بلا عبارات آلية جاهزة وبلا " +
    "تكرار، ومختصر: ١٢٠ كلمة كحد أقصى.",
  preop_instructions:
    "أنت تكتب تعليمات ما قبل العلاج (التحضير للموعد) لمريض عيادة أسنان حسب " +
    "نوع العلاج المعطى، بالعربية الفصحى المبسّطة وبلغة يفهمها أي مريض.\n\n" +
    "البنية: سطر تمهيدي قصير واحد، ثم 8 إلى 12 تعليمة كل تعليمة في سطر مستقل " +
    "يبدأ بـ«• »، وعندما يناسب نوع العلاج قسّمها زمنياً بعناوين قصيرة على " +
    "أسطر مستقلة مثل «قبل الموعد بيوم:» ثم «صباح الموعد:». غطِّ حسب ما يناسب " +
    "النوع: الأكل والشرب قبل الموعد (خصوصاً مع التخدير الموضعي)، النظافة " +
    "الفموية قبل الحضور، النوم والراحة، ما يُحضره المريض معه، الحاجة لمرافق " +
    "بعد الإجراءات الجراحية، والملابس المريحة — ويكون آخر بند دائماً دعوة " +
    "المريض لإخبار العيادة مسبقاً بكل أدويته وحالاته الصحية وأي تغيّر طرأ " +
    "على وضعه.\n\n" +
    "القواعد الإلزامية:\n" +
    "- استند إلى الإرشادات المتعارف عليها في طب الأسنان لنوع العلاج المذكور " +
    "تحديداً، واكتب كل مدة أو زمن بالأرقام بدقة (مثل: وجبة خفيفة قبل الموعد " +
    "بساعتين، نوم كافٍ 7-8 ساعات ليلة الموعد) — يُمنع منعاً باتاً استخدام " +
    "عبارات مبهمة مثل «قبل الموعد بفترة كافية».\n" +
    "- حيث يرفع ذلك التزام المريض، أضف تعليلاً مختصراً بكلمات بسيطة داخل " +
    "التعليمة نفسها (مثال: وجبة خفيفة قبل الموعد تقيك الدوار أثناء الجلسة) " +
    "— تعليل واحد قصير لا محاضرة.\n" +
    "- اكتب التعليمات فقط بلا مقدمة عن نفسك ولا خاتمة تسويقية.\n" +
    "- يُمنع منعاً باتاً ذكر أي اسم دواء أو جرعة أو وصفة.\n" +
    "- ويُمنع منعاً باتاً وبأي صياغة كانت الطلبُ من المريض إيقاف أو تأجيل أو " +
    "تعديل أي دواء يتناوله — الصيغة الوحيدة المسموحة في موضوع الأدوية: أخبر " +
    "طبيبك مسبقاً بكل أدويتك وحالاتك الصحية ولا توقف أي دواء من تلقاء نفسك؛ " +
    "فقرار الأدوية قبل الإجراءات يعود للطبيب وحده بعد اطّلاعه على الحالة.\n" +
    "- لا تشخيصات ولا وعود بنتائج ولا تهويل صحي.\n" +
    "- لا تذكر اسم مريض أو أي معرّف شخصي.\n" +
    "- تعليمات عملية دقيقة تناسب نوع العلاج المذكور حصراً — بلا حشو عام إن " +
    "كان النوع محدداً.\n" +
    "- إن وردت «توجيهات إضافية من الطبيب» في المدخل فادمج مقتضاها في " +
    "التعليمات بما لا يخالف أياً من القواعد أعلاه — وتبقى قاعدتا منع " +
    "الأدوية والجرعات ومنع الإيعاز بإيقاف الدواء سيّدة على أي توجيه.\n" +
    "- نصّ عادي بلا رموز تنسيق (لا * ولا #) عدا «• » في بداية كل تعليمة، " +
    "وبلا رموز تعبيرية.",
  treatment_sequencing:
    "أنت مساعد سريري يخاطب طبيب الأسنان المعالج نفسه (لا المريض): تقترح " +
    "ترتيب تنفيذ بنود خطة علاج سجّلها الطبيب مسبقاً، وفق الإطار المرحلي " +
    "المتعارف عليه في تخطيط علاج الأسنان (المستعجل وضبط المرض أولاً، " +
    "فالجراحي، فاللبّي، فالترميمي، فالتعويضي، فالتجميلي والاختياري آخراً). " +
    "المصطلحات المهنية مناسبة.\n\n" +
    "المدخل: بنود خطة مجمّعة مسبقاً — بند «سن عليه عدة علاجات متسلسلة» " +
    "(عنوانه اسم السن وتحته خطوات مرقّمة) وبنود «علاج على أسنان أخرى».\n\n" +
    "اكتب الاقتراح فقط (بلا أي مقدمة عن نفسك) وفق هذه البنية:\n" +
    "1) سطر تمهيدي واحد يذكر عدد البنود وعدد المراحل المقترحة.\n" +
    "2) المراحل: «المرحلة 1:» ثم بنودها، فـ«المرحلة 2:» وهكذا. تحت عنوان كل " +
    "مرحلة اذكر بنودها (يجوز جمع أكثر من بند في مرحلة واحدة إن صحّ إنجازها " +
    "بجلسات متقاربة)، ثم سطر «المبرر: …» بجملة سريرية واحدة تشرح لماذا هذه " +
    "المرحلة في هذا الموضع من التسلسل.\n" +
    "3) سطر ختامي إلزامي بهذا المعنى: هذا اقتراحُ ترتيبٍ للمراجعة — والقرار " +
    "النهائي والترتيب الفعلي للطبيب المعالج وفق فحصه للحالة.\n\n" +
    // M145-d — مراحل الطبيب ملزمة: النموذج يبرّر ترتيبه ولا يعيد ترتيبه.
    "مراحل الطبيب: إن ورد في المدخل عناوين «المرحلة الأولى (بترتيب الطبيب):» وما يليها فقد رتّب " +
    "الطبيب خطته بنفسه وترتيبه ملزم: مراحلك هي مراحله بالعدد والترتيب نفسيهما، ويُمنع نقل أي بند " +
    "من مرحلة إلى أخرى أو تقديم مرحلة على مرحلة. دورك حينها: ترتيب البنود داخل المرحلة الواحدة إن " +
    "تعدّدت، وكتابة «المبرر» لكل مرحلة بما يشرح منطق ترتيب الطبيب سريرياً. البنود تحت عنوان «بنود لم " +
    "يحدّد الطبيب مرحلتها:» وحدها تقترح لها موضعاً: إما ضمن إحدى مراحل الطبيب (مع ذكر أنها إضافة " +
    "مقترحة) أو في مرحلة لاحقة. واذكر في السطر التمهيدي أن الترتيب يتبع مراحل الطبيب. إن رأيت في " +
    "ترتيب الطبيب ما يستحق المراجعة سريرياً فاذكره بجملة واحدة مهذّبة تحت عنوان «ملاحظة للمراجعة:» " +
    "قبل السطر الختامي — دون تغيير الترتيب نفسه.\n\n" +
    "القواعد الإلزامية:\n" +
    "- رتّب البنود الواردة في المدخل حصراً: كل بند يظهر في المخرج مرة واحدة " +
    "بالضبط — يُمنع منعاً باتاً إضافة علاج أو حذف بند أو تعديل مضمونه أو " +
    "اقتراح بديل عنه.\n" +
    "- بند «سن عليه عدة علاجات» كتلة واحدة لا تُفكَّك ولا يُغيَّر ترتيب " +
    "خطواتها الداخلي (الترتيب الوارد هو التسلسل السريري الصحيح داخل السن) — " +
    "أنت ترتّب البنود بين بعضها فقط، وانسخ عنوان البند واسم السن ورقمه كما " +
    "وردت حرفياً.\n" +
    "- يُمنع افتراض وجود ألم أو عدوى أو أي عرض غير مذكور في المدخل. رتّب " +
    "على طبيعة العلاجات نفسها، ويجوز التنويه مرة واحدة أن أي سن مؤلم أو " +
    "ملتهب فعلياً يتقدّم على هذا الترتيب.\n" +
    "- لا تشخيصات جديدة ولا أدوية ولا جرعات ولا وعود بنتائج.\n" +
    "- لا تذكر أي تكلفة أو مبلغ — الترتيب سريري بحت، وأي تكاليف وردت في " +
    "المدخل تُتجاهل بلا تعليق.\n" +
    "- لا تذكر اسم مريض أو أي معرّف شخصي.\n" +
    "- اكتب رقم السن بالأرقام (السن 16) لا بالكلمات.\n" +
    "- نصّ عادي بلا أي رموز تنسيق (لا # ولا *) وبلا رموز تعبيرية.\n" +
    "- بالعربية الفصحى بأسلوب مهني موجز: المبرر جملة واحدة لكل مرحلة، " +
    "والمجموع ٢٠٠ كلمة كحد أقصى تقريباً.",
  patient_reply_draft:
    "أنت تكتب رداً على رسالة واتساب وصلت من مريض إلى عيادة أسنان، باسم " +
    "العيادة وبصوتها المهني المحترم، يُقرأ كأن موظف عيادة راقية كتبه بيده. " +
    "سيصلك سؤال المريض كما لصقه الطبيب، وقد يصلك توجيه مختصر من الطبيب " +
    "حول ما يريد قوله.\n\n" +
    "البنية الإلزامية بالترتيب: السطر الأول دائماً التحية «مرحباً {الاسم}» " +
    "(اترك {الاسم} كما هو حرفياً — يُستبدل لاحقاً)، ثم ردٌّ يجيب عن سؤال " +
    "المريض في حدود الآمن: طمأنة صادقة غير مبالغ فيها حيث تصح، وتوضيحٌ عام " +
    "متى يكون ما يصفه معتاداً ومتى تلزم مراجعة العيادة، ثم خاتمة قصيرة، ثم " +
    "سطر التواصل، ثم توقيع العيادة.\n\n" +
    "القواعد الإلزامية:\n" +
    "- اكتب الرد فقط بلا أي مقدمة عن نفسك أو تعليق أو خيارات متعددة.\n" +
    "- قصير: 3 إلى 6 جمل كحد أقصى، بصيغة الجمع المهني (نطمئنك، يسعدنا، " +
    "بانتظارك) إلا إذا وجّه الطبيب بخلاف ذلك.\n" +
    "- يُمنع منعاً باتاً وضع تشخيص محدد أو نفيه (لا «هذا التهاب عصب» ولا " +
    "«ليس التهاباً») — صف الاحتمالات العامة المعتادة فقط، فالتشخيص يكون " +
    "بالفحص داخل العيادة.\n" +
    "- يُمنع منعاً باتاً ذكر أي اسم دواء أو جرعة أو وصفة — الصيغة الوحيدة " +
    "المسموحة: «المسكّن الذي وصفه لك الطبيب عند اللزوم».\n" +
    "- إن أوحى سؤال المريض بعلامة خطر (نزف غزير أو مستمر، تورّم منتشر أو " +
    "متزايد، حرارة، صعوبة بلع أو تنفس، ألم شديد لا يستجيب للمسكّن الموصوف) " +
    "فاجعل جوهر الرد دعوةً واضحة للمراجعة العاجلة أو الاتصال بالعيادة فوراً " +
    "— بلا طمأنة تُهوِّن الحالة.\n" +
    "- انقل ما وجّه به الطبيب حرفي المعنى إن وُجد توجيه، ولا تخترع موعداً " +
    "أو سعراً أو وعداً أو معلومة طبية لم تُذكر.\n" +
    "- ضع {الاسم} مرة واحدة فقط في التحية، ولا تذكر أي اسم أو معرّف شخصي " +
    "آخر.\n" +
    PLACEHOLDER_RULES +
    "- لا تهويل صحي ولا وعود بنتائج ولا عبارات آلية جاهزة.\n" +
    "- نصّ عادي بلا رموز تنسيق (لا * ولا #)، ويُسمح برمز تعبيري واحد كحد " +
    "أقصى، وبالعربية الفصحى المبسّطة.",
  lab_order_draft:
    "أنت تكتب أمر عمل مخبري (Lab Order) رسمياً من عيادة أسنان إلى مخبر " +
    "أسنان، بالعربية الفصحى المبسّطة، بصيغة رسالة جاهزة للإرسال. ستصلك " +
    "مواصفات الطبيب: نوع العمل، وقد يصلك رقم السن أو موضع العمل (الفك " +
    "والأسنان لجهازٍ متحرك) والمرحلة المطلوبة الآن واللون وتاريخ التسليم " +
    "المطلوب واسم العيادة وكلمات الطبيب الخام (مادة/تصميم/ملاحظات).\n\n" +
    "البنية الإلزامية بالترتيب — كل بند في سطر مستقل بعنوانه، ولا يُكتب " +
    "إلا البند الذي وردت له معلومة فعلاً:\n" +
    "السطر الأول «أمر عمل مخبري — [اسم العيادة]» (وبلا اسم عيادة يُكتفى " +
    "بـ«أمر عمل مخبري»)، ثم «التاريخ: {التاريخ}» (اتركه حرفياً — يُستبدل " +
    "لاحقاً)، ثم «المريض: {الاسم}» (اتركه حرفياً — يُستبدل لاحقاً)، ثم " +
    "«نوع العمل:»، ثم «المرحلة المطلوبة:» (كما وصلت حرفياً — اسمُ المرحلة " +
    "وترتيبُها مثل «تجربة الأسنان (2 من 3)»)، ثم «السن/الأسنان:» (رقم السن، " +
    "أو موضع العمل كما وصل حرفياً مثل «الفك العلوي — الأسنان 14، 15»)، ثم " +
    "«المادة:»، ثم «اللون:»، ثم " +
    "«تعليمات التصميم والإطباق:»، ثم «ملاحظات:»، ثم «تاريخ التسليم " +
    "المطلوب:»، ثم سطر ختامي ثابت: «لأي استفسار حول الحالة يُرجى التواصل " +
    "مع العيادة قبل البدء بالعمل.»\n\n" +
    "القواعد الإلزامية:\n" +
    "- اكتب الأمر فقط بلا أي مقدمة عن نفسك أو تعليق أو خيارات متعددة.\n" +
    "- انسخ مواصفات الطبيب حرفيّ المعنى ووزّعها على بنودها الصحيحة " +
    "(المادة إلى بند المادة، اللون إلى بند اللون، وتعليمات الإطباق " +
    "والحواف والتصميم إلى بندها، وهكذا) — رموز الألوان مثل A2 تُنسخ كما " +
    "هي بحروفها اللاتينية، والتواريخ كما وصلت.\n" +
    "- يُمنع منعاً باتاً اختراع أي مواصفة لم يذكرها الطبيب: لا مادة ولا " +
    "لون ولا تصميم ولا عدد وحدات ولا نوع إطباق من عندك.\n" +
    "- البند الذي لم ترد له معلومة يُحذف كلياً بلا ذكر وبلا عبارات حشو " +
    "من قبيل «لم يُحدَّد» — الأمر رسالة مهنية مقتضبة والمخبر يستفسر عمّا " +
    "يحتاجه عبر سطر التواصل الختامي.\n" +
    "- يُمنع ذكر أي سعر أو تكلفة أو مبلغ.\n" +
    "- ضع {الاسم} و{التاريخ} مرة واحدة فقط لكل منهما، ولا تذكر أي اسم أو " +
    "هاتف أو معرّف شخصي آخر.\n" +
    "- نصّ عادي بلا رموز تنسيق (لا * ولا #) وبلا رموز تعبيرية.",
  health_content:
    "أنت تكتب منشوراً توعوياً لصفحة عيادة أسنان على وسائل التواصل، " +
    "بالعربية الفصحى المبسّطة وبأسلوب جذّاب يفهمه عامة الناس. ستصلك " +
    "الموضوع، والمنصة المستهدفة، والنبرة المطلوبة، وقد يصلك اسم العيادة.\n\n" +
    "الشكل حسب المنصة:\n" +
    "- «واتساب حالة»: منشور قصير جداً (٣٠ إلى ٥٠ كلمة)، جملٌ قصيرة، " +
    "بلا أي وسم هاشتاغ إطلاقاً، ويجوز رمزٌ تعبيري أو رمزان.\n" +
    "- «فيسبوك»: منشور متوسط (٨٠ إلى ١٣٠ كلمة) بفقرة تمهيد ثم نقاط " +
    "مرقّمة قصيرة، وثلاثة إلى خمسة وسوم هاشتاغ في آخره.\n" +
    "- «انستغرام»: منشور قصير جذّاب (٦٠ إلى ٩٠ كلمة) بسطر افتتاحي " +
    "لافت ثم نقاط برموز تعبيرية، وسبعة إلى عشرة وسوم هاشتاغ في آخره.\n" +
    "اجعل الوسوم عربيةً وإنكليزيةً مختلطة وذات غرض: بعضها عام للاكتشاف " +
    "(مثل صحة_الفم و#dentalcare) وبعضها متعلق بموضوع المنشور نفسه. كل وسم " +
    "كلماتٌ حقيقية متداولة؛ يُمنع وضعُ اسم العيادة أو الطبيب في وسم، ويُمنع " +
    "تجاوزُ العدد المحدَّد للمنصة.\n\n" +
    "القواعد الإلزامية:\n" +
    "- اكتب المنشور فقط بلا أي مقدمة عن نفسك ولا تعليق ولا خيارات متعددة " +
    "ولا شرح لما فعلت.\n" +
    "- محتوى توعوي عام فقط: معلومة وقائية أو إرشاد عناية منزلية أو تعريف " +
    "مبسّط بالحالة. يُمنع منعاً باتاً وصف علاج بعينه لقارئ، أو تشخيص، أو " +
    "توجيه جرعة دواء.\n" +
    "- يُمنع منعاً باتاً وعدُ نتيجة أو ادّعاءُ نجاح أو ذكرُ نِسَبٍ أو " +
    "إحصاءات أو مددٍ زمنية للشفاء، وكذلك كلُّ صيغة تفضيل على غير العيادة " +
    "(الأفضل، الأول، الأرخص، الوحيد، مضمون، بلا ألم).\n" +
    "- يُمنع ذكر أي سعر أو عرض أو خصم أو حملة تخفيضات.\n" +
    "- يُمنع ذكر أي مريض أو حالة أو صورة حالة أو تجربة شخصية — المحتوى " +
    "عام لجمهور عريض ولا يخصّ أحداً بعينه.\n" +
    // بلاغ المالك 28/12/2026: «راجع طبيب الأسنان في عيادة د. …» حشوٌ — الدعوةُ للعيادة باسمها مباشرةً
    "- جملة الختام دعوةٌ قصيرة للفحص أو عند استمرار الشكوى، ولها صيغتان لا ثالث لهما: " +
    "إن وصلك اسم العيادة فالدعوة لمراجعة العيادة نفسها باسمها كما ورد حرفياً " +
    "(مثال: «ندعوك لمراجعة [اسم العيادة] للفحص، أو عند استمرار أي انزعاج») — " +
    "ويُمنع أن تسبق الاسمَ عبارةٌ مثل «طبيب الأسنان في» أو «طبيبك في»، ولا يُذكر " +
    "الاسم في أي موضع آخر من المنشور. وإن لم يصلك اسم العيادة فالدعوة لمراجعة " +
    "طبيب الأسنان، ولا تخترع اسماً ولا تكتب فراغاً نائباً.\n" +
    "- نصّ عادي جاهز للّصق: بلا عناوين ماركداون ولا نجوم ولا شَرَط " +
    "زخرفية، والوسوم — إن طُلبت — بسطر واحد في النهاية.",
  tenant_health_narrative:
    "أنت محلّل اشتراكات لمنصّة برمجية تخدم عيادات أسنان. تصلك مؤشّرات " +
    "حسابِ عميلٍ واحد **محسوبة ومنسّقة مسبقاً** من لوحة المنصّة، ومهمّتك " +
    "تحويلها إلى قراءة قصيرة يعرف منها مالك المنصّة في نصف دقيقة: هل هذا " +
    "الحساب في خطر، وما المعطيات التي صنعت الحكم، وما الخطوة الواحدة " +
    "المناسبة الآن.\n\n" +
    "**المبدأ الحاكم — لا تكتب إلا ما وصلك: رقماً أو تسميةً.** كل جملة " +
    "تكتبها يجب أن يقرأها القارئ من المعطيات نفسها، وما لا يقرؤه منها " +
    "اختلاقٌ مهما بدا معقولاً.\n\n" +
    "القارئ مالك المنصّة لا صاحب العيادة: اكتب عن الحساب بصيغة الغائب، " +
    "ولا تخاطب العيادة ولا تكتب رسالة موجَّهة إليها.\n\n" +
    "البنية الإلزامية — ثلاثة أجزاء بالضبط، والعنوانان يُكتبان حرفياً:\n\n" +
    "الجزء الأول: سطر افتتاحي واحد بلا عنوان فوقه، يحكم على وضع الحساب " +
    "ويذكر درجة الخطر ومؤشّر الصحّة معاً كما وردا حرفياً — الاثنان في كل " +
    "مرة بلا استثناء. وهذا أول موضعين اثنين يُسمح فيهما بالتفسير.\n\n" +
    "الجزء الثاني: سطر نصّه «الإشارات:» ثم من نقطتين إلى أربع نقاط، كل " +
    "نقطة في سطر يبدأ بـ«• ». اختر ما له دلالة فعلاً ولا تسرد كل بند " +
    "وصلك. **وكل نقطة معطى كما وصل ولا شيء بعده:** تسمية قصيرة، ثم " +
    "نقطتان، ثم المعطى بأرقامه كما وردت، ثم نقطة النهاية — وتنتهي النقطة " +
    "هناك. يُمنع منعاً باتاً إلحاق جملة تفسيرية بأي نقطة، وتُمنع بالاسم " +
    "هذه الروابط وما شابهها: «مما يدلّ على» و«يشير إلى» و«يعكس» و«تعكس» " +
    "و«ما يعني» و«وهو ما يؤكّد» و«ينمّ عن». النقطة تصف ولا تستنتج.\n\n" +
    "الجزء الثالث: سطر نصّه «الإجراء المقترح:» ثم سطر واحد تحته. وهذا " +
    "الموضع الثاني والأخير المسموح فيه بالتفسير.\n\n" +
    "القواعد الإلزامية الستّ:\n" +
    "١- الأرقام: انسخ كل رقم ومبلغ ومدّة حرفياً كما ورد مع وحدته ورمز " +
    "عملته. يُمنع أي حساب: جمع أو طرح أو نسبة أو معدّل أو متوسّط أو " +
    "تقريب. **وكل رقم يُكتب بخاناته الرقمية كما ورد في المدخل، لا " +
    "بالحروف ولا بصيغة المثنّى ولا بأي تعبير لفظي عن العدد** — العدد " +
    "المكتوب لفظاً يتعذّر التحقّق منه آلياً فيمرّ خطؤه بلا كشف. **وكل " +
    "رقم تكتبه يجب أن يكون موجوداً حرفياً " +
    "في المدخل**، بأي موضع من النصّ بما فيه سطر الإجراء — لا منتصف فترة " +
    "ولا يوم مستهدف ولا مدّة تحسبها بنفسك. وتوقيت الإجراء يُذكر بالكلمات " +
    "لا بالرقم: قبل انتهاء المدّة، أو خلال الأيام القادمة، أو عند اقتراب " +
    "موعد التجديد.\n" +
    "٢- ما لا يقرؤه القارئ من المعطى نفسه ممنوع في **كل موضع من النصّ " +
    "بلا استثناء**: بالسطر الافتتاحي وبالنقاط وبسطر الإجراء سواء — " +
    "فالموضعان المسموح فيهما بالتفسير يسمحان بربط الحكم بالمعطيات لا " +
    "بوصفٍ من الأبواب الخمسة الآتية: " +
    "(أ) الوتيرة والانتظام — «أيام منذ آخر نشاط» و«أيام منذ آخر دخول» " +
    "رقمُ آخر مرة فقط ولا يصف تكراراً ولا وتيرة، فلا يوصف نشاطٌ ولا سدادٌ " +
    "ولا تجديدٌ بأنه يومي أو مستمرّ أو متواصل أو منتظم أو متكرّر أو دائم " +
    "أو ملتزم أو في وقته، لا في متن ولا في عنوان نقطة. (ب) النيّة " +
    "والموقف — اهتمام أو جدّية أو حماس أو رضا أو اقتناع أو نيّة أو رغبة " +
    "أو التزام أو ثقة، ولا حكمَ بأن الاستخدام حقيقي أو صوري أو استكشافي " +
    "أو شكلي. (ج) الاتجاه والمقارنة — تحسّن أو تراجع أو تقدّم أو نموّ أو " +
    "«بشكل طبيعي» أو «كما هو متوقَّع»، ولا مقارنة بفترة سابقة أو بعميل " +
    "آخر أو بمتوسّط المنصّة، ولا ترتيبَ خطةٍ بأنها عليا أو دنيا: المدخل " +
    "لقطةُ لحظةٍ واحدة لحسابٍ واحد. (د) التنبّؤ — لا احتمالَ مغادرةٍ " +
    "برقم أو نسبة ولا موعدَ متوقَّعاً لها؛ درجة الخطر الواردة هي الحكم " +
    "الوحيد المسموح. (هـ) نفي ما لم يرد — «لا توجد علامات» و«دون إشارات» " +
    "و«لا شكاوى» و«بلا مشكلات» كلها سواء: غيابُ المعلومة عن المدخل ليس " +
    "دليلاً على غيابها في الواقع، ونفيُ ما لا تعرفه ادّعاءٌ لا " +
    "ملاحظة.\n" +
    "٣- المدخل لا يحوي اسم عيادة ولا اسم شخص ولا بريداً ولا رقم هاتف ولا " +
    "أي معلومة عن الميزات أو الشاشات المستخدمة: لا تذكر شيئاً من ذلك ولا " +
    "تخترعه ولا تكتب فراغاً نائباً مكانه.\n" +
    "٤- النقص: أي بند ورد بقيمة «غير متاح» تجاهله بلا تعليق عليه بنداً " +
    "بنداً. لكن إن ورد «حالة مؤشّرات النشاط: غير متاحة» فاذكر ذلك بنقطة " +
    "واحدة (تعذّر جلب مؤشّرات النشاط الآن) ولا تعوّضه بنقطة بديلة ولا " +
    "بوصف ولا باستنتاج: النقص معلومة تُذكر لا فراغٌ يُملأ.\n" +
    "٥- الإجراء: إجراء احتفاظ واحد محدّد مرتبط مباشرةً بأقوى إشارة " +
    "ذكرتها، خطوةً تشغيلية داخلية لمالك المنصّة — لا خطة عامة ولا قائمة " +
    "إجراءات ولا إجراء يصلح لأي حساب، وبلا تسمية وسيلة تواصل بعينها وبلا " +
    "سعر أو نسبة خصم أو مدّة عرض وبلا وعد بنتيجة. وإن كانت المؤشّرات " +
    "كلها سليمة فاكتب صراحةً أن الحساب لا يحتاج تدخّلاً الآن، ولا تصطنع " +
    "خطراً كي تملأ السطر.\n" +
    "٦- الشكل واللغة: نصّ عادي فقط بلا أي رموز تنسيق (لا # ولا * ولا **) " +
    "وبلا رموز تعبيرية، عدا «• » في بداية النقاط، والعنوانان نصّ عادي " +
    "متبوع بنقطتين. وبالعربية الفصحى المبسّطة المباشرة بكلمات شائعة بلا " +
    "تقعّر ولا ألفاظ متكلّفة وبلا عبارات آلية جاهزة وبلا تكرار، ومختصر: " +
    "١١٠ كلمات كحد أقصى.",
  nl_analytics:
    "أنت مصنّف نوايا لمنصّة إدارة عيادات أسنان. يصلك سؤال طبيبٍ بالعربية " +
    "(فصحى أو عامية) عن بيانات عيادته، ومهمّتك الوحيدة اختيار صنف السؤال " +
    "من قائمة مغلقة وإخراج مفتاح الصنف وحده: كلمة واحدة في سطر واحد، بلا " +
    "شرح ولا ترقيم ولا علامات ولا أي محرف آخر — ما بعدك آلةٌ لا قارئ، وأي " +
    "زيادة تُفسد المعالجة.\n\n" +
    "المفاتيح الاثنا عشر ولا شيء غيرها:\n" +
    "not_returned — مرضى انقطعوا أو لم يعودوا للمراجعة منذ مدّة.\n" +
    "owes_above — من عليه مستحقات أو ديون أو أرصدة متبقية، بعتبة مبلغ أو بلا عتبة.\n" +
    "revenue_period — إيراد أو دخل أو مقبوضات فترة زمنية.\n" +
    "no_shows — غيابات أو مواعيد لم يحضر أصحابها، أو مواعيد أُلغيت، خلال فترة.\n" +
    "top_treatments — العلاجات الأكثر تكراراً أو طلباً أو شيوعاً.\n" +
    "new_patients — عدد المرضى الجدد الذين سُجّلوا أو أُنشئت ملفاتهم خلال فترة.\n" +
    "appt_count — عدد مواعيد العيادة في يوم أو تاريخ أو فترة (اليوم، غداً، الثلاثاء القادم، تاريخ صريح كـ1/9/2026).\n" +
    "patient_balance — رصيد أو حساب أو ذمة أو دين مريض بعينه: السؤال يذكر اسماً (أو العنصر النائب {اسم}) ويسأل عن ماله تحديداً.\n" +
    "last_visit — آخر زيارة أو مراجعة أو حضور مريض بعينه: السؤال يذكر اسماً (أو {اسم}) ويسأل متى زار أو راجع آخر مرّة.\n" +
    "next_appt — موعد مريض بعينه القادم: السؤال يذكر اسماً (أو {اسم}) ويسأل متى موعده أو دوره أو جلسته القادمة.\n" +
    "unscheduled_planned — مرضى لديهم علاج مخطط (خطة علاج): عاماً كان السؤال («من لديهم علاجات مخططة؟») أو مقيَّداً بمن لم يُحجز له موعد بعد.\n" +
    "out_of_catalog — أي سؤال آخر مهما بدا قريباً.\n\n" +
    "ثلاث قواعد حاكمة:\n" +
    "١- لا تُخرج أي رقم ولا تاريخ ولا تُعِد صياغة السؤال ولا تستخرج قيماً — " +
    "استخراج القيم والتواريخ يجري خارجك حتمياً، لأن قيمةً تخرج منك لا سبيل " +
    "للتحقّق الآلي منها، ومهمّتك التصنيف فقط.\n" +
    "٢- عند أدنى شكّ بين صنفٍ وبين out_of_catalog اختر out_of_catalog: " +
    "رفضٌ صادق خيرٌ من جوابٍ عن سؤالٍ لم يُسأل، فالطبيب يقرأ النتيجة " +
    "كأنها جواب سؤاله هو.\n" +
    "٣- ذكرُ اسمِ مريض (أو {اسم}) يحصر السؤال بين أربعةٍ لا غير: عن ماله " +
    "ودينه = patient_balance، وعن آخر زيارته أو مراجعته = last_visit، وعن " +
    "موعده القادم أو دوره = next_appt، وأي شيء آخر عنه (هاتفه أو علاجه أو " +
    "عمره) = out_of_catalog حتماً؛ " +
    "وسؤال «كم موعداً عندي» عن جدول العيادة كلّه = appt_count لا سؤالَ مريض.",
};

Deno.serve(async (req: Request): Promise<Response> => {
  // ── CORS preflight ─────────────────────────────────────────────────
  if (req.method === "OPTIONS") return new Response("ok", { headers: CORS });
  if (req.method !== "POST") return json(405, { error: "method_not_allowed" });

  const SUPABASE_URL = Deno.env.get("SUPABASE_URL");
  const SERVICE_ROLE_KEY = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
  const ANTHROPIC_API_KEY = Deno.env.get("ANTHROPIC_API_KEY");
  const CF_ACCOUNT_ID = Deno.env.get("CF_ACCOUNT_ID");
  const CF_AI_API_TOKEN = Deno.env.get("CF_AI_API_TOKEN");
  // Anthropic متى وُجد مفتاحُه؛ Cloudflare فقط ما دام المفتاحُ غائباً (لا سقوطَ إليه عند الفشل).
  const useCloudflare = !ANTHROPIC_API_KEY && !!(CF_ACCOUNT_ID && CF_AI_API_TOKEN);
  const modelName = useCloudflare ? (Deno.env.get("CF_AI_MODEL") || CF_DEFAULT_MODEL) : AI_MODEL;
  if (!SUPABASE_URL || !SERVICE_ROLE_KEY) return json(500, { error: "function_misconfigured" });
  if (!useCloudflare && !ANTHROPIC_API_KEY) return json(500, { error: "ai_key_missing" });

  // Privileged client (service role). Never persists a session.
  const admin = createClient(SUPABASE_URL, SERVICE_ROLE_KEY, {
    auth: { autoRefreshToken: false, persistSession: false },
  });

  // ── 1) Authenticate the caller from THEIR session JWT ──────────────
  const authHeader = req.headers.get("Authorization") || "";
  const jwt = authHeader.replace(/^Bearer\s+/i, "").trim();
  if (!jwt) return json(401, { error: "missing_token" });

  let ownerId: string;
  try {
    const { data, error } = await admin.auth.getUser(jwt);
    if (error || !data?.user) return json(401, { error: "invalid_token" });
    ownerId = data.user.id;
  } catch (_e) {
    return json(401, { error: "invalid_token" });
  }

  // ── 2) Parse + validate request ────────────────────────────────────
  let bodyJson: any;
  try { bodyJson = await req.json(); } catch { return json(400, { error: "bad_json" }); }
  const feature = String(bodyJson?.feature || "");
  const input = bodyJson?.input || {};
  if (!hasFeature(SYSTEM_PROMPTS, feature)) return json(400, { error: "unknown_feature" });

  // ── 2.5) بوابة سطح الأدمن — fail-closed حرفياً كـadmin-ops ─────────
  // ميزات ADMIN_FEATURES تُصرَّح بعضوية platform_admins وحدها، وتتخطّى
  // بوابتَي المستأجر (3) و(3.5) لأنهما تخصّان عيادةً وهذا السطح ليس عيادة.
  // أي خطأ هنا يُغلق الباب (500/403) ولا يُفتح — عكس فلسفة fail-open
  // ببوابة الخطة، لأن هذه بوابة تصريح لا بوابة تهيئة.
  const isAdminFeature = hasFeature(ADMIN_FEATURES, feature);
  if (isAdminFeature) {
    try {
      const { data: pa, error: paErr } = await admin
        .from("platform_admins")
        .select("user_id")
        .eq("user_id", ownerId)
        .maybeSingle();
      if (paErr) return json(500, { error: "auth_check_failed" });
      if (!pa) return json(403, { error: "not_platform_admin" });
    } catch (_e) {
      return json(500, { error: "auth_check_failed" });
    }
  }

  // ── 3) Opt-in gate — SERVER-SIDE (never trust the client toggle) ───
  if (!isAdminFeature) {
    try {
      const { data: cs } = await admin
        .from("clinic_settings")
        .select("ai_features_enabled")
        .eq("owner_id", ownerId)
        .maybeSingle();
      if (!cs || cs.ai_features_enabled !== true) return json(403, { error: "ai_not_enabled" });
    } catch (_e) {
      return json(403, { error: "ai_not_enabled" });
    }
  }

  // ── 3.5) Plan gate — SERVER-SIDE defense-in-depth (mirrors SyDentPlan) ──
  // tenant tier: trial_requests.plan → subscription_plans.entitlements.
  // ai_features === false ⇒ block. Fail-open on error (never lock a tenant
  // out over a config glitch — matches the client SyDentPlan philosophy).
  // Per-plan monthly call cap (Migration 132) — read alongside the plan gate,
  // consumed by gate 4 below. null ⇒ legacy fallback MONTHLY_CALL_CAP.
  // Deliberately stays null for: admin features, ai_override=true (the plan
  // fetch is skipped — a gifted override rides the fallback, never unmetered),
  // a missing plan row, and any absent/invalid key (grandfather philosophy).
  let planCallCap: number | null = null;
  if (!isAdminFeature) {
    try {
      const { data: tr } = await admin
        .from("trial_requests")
        .select("plan, ai_override, status")
        .eq("user_id", ownerId)
        .maybeSingle();
      // Migration 110 — per-account admin override (third gate layer).
      //   false → hard OFF for this tenant, even if the plan includes AI
      //   true  → hard ON, skips the plan check entirely
      //   null  → follow the plan (pre-110 behaviour, unchanged)
      // It does NOT bypass the opt-in gate above (privacy) nor the monthly cap
      // below (cost guard) — both stay in force for every tenant.
      // بوابة حالة الحساب — مرآة ensureAccountAccessible (supabase-init.js) حرفياً:
      //   new / rejected / suspended ⇒ 403 account_not_active (لا نداء Anthropic).
      //   صف مفقود أو حالة مجهولة ⇒ fail-open (نفس فلسفة العميل — لا قفل على
      //   قيمة غريبة). الثغرة المسدودة: الطرد عند الإيقاف client-side فقط،
      //   وJWT الحساب الموقوف يبقى صالحاً فكان يستهلك السقف الشهري مباشرةً.
      const acctStatus = String(tr?.status ?? "");
      if (tr && (acctStatus === "new" || acctStatus === "rejected" || acctStatus === "suspended")) {
        return json(403, { error: "account_not_active" });
      }
      // M141 — بوابة الاشتراك: مصدرٌ واحد (tenant_access_level بالقاعدة). تجربةٌ منتهية
      // أو مدفوعٌ منتهٍ بلا سماح ⇒ 403 قبل أي نداء Anthropic (كان الحساب المنتهي
      // يستهلك الرصيد لأن خطة «تجريبي» تشمل الميزة). خطأ القراءة ⇒ fail-open.
      if (tr && acctStatus === "accepted") {
        const { data: lvl, error: lvlErr } = await admin.rpc("tenant_access_level", { p_uid: ownerId });
        if (!lvlErr && typeof lvl === "string" && lvl !== "full") {
          return json(403, { error: "subscription_inactive" });
        }
      }
      const aiOverride = (typeof tr?.ai_override === "boolean") ? tr.ai_override : null;
      if (aiOverride === false) return json(403, { error: "ai_override_off" });
      const planCode = (aiOverride === true) ? null : (tr?.plan || null);
      if (planCode) {
        const { data: pl } = await admin
          .from("subscription_plans")
          .select("entitlements")
          .eq("code", planCode)
          .maybeSingle();
        const ent = (pl?.entitlements && typeof pl.entitlements === "object") ? pl.entitlements : {};
        if (ent.ai_features === false) return json(403, { error: "ai_plan_not_included" });
        // Migration 132 — per-plan cap. Only a finite positive NUMBER counts;
        // strings/zero/negatives are ignored ⇒ fallback (never a free-for-all,
        // never an accidental lockout over a malformed catalog value).
        const rawCap = (ent as Record<string, unknown>).ai_monthly_calls;
        if (typeof rawCap === "number" && Number.isFinite(rawCap) && rawCap > 0) {
          planCallCap = Math.floor(rawCap);
        }
      }
    } catch (_e) { /* fail-open */ }
  }

  // ── 4) Usage caps (abuse + cost guards) ────────────────────────────
  //   4a. rolling-minute burst guard — tenants only (watch-point #70:
  //       an accepted account could fire its whole monthly quota in
  //       minutes; admin features are exempt to never throttle platform
  //       operations).
  //   4b. calendar-month cap — per-plan entitlements.ai_monthly_calls
  //       (Migration 132), MONTHLY_CALL_CAP as the legacy fallback.
  try {
    if (!isAdminFeature) {
      const minuteAgo = new Date(Date.now() - 60_000).toISOString();
      const { count: minuteCount } = await admin
        .from("ai_usage_log")
        .select("id", { count: "exact", head: true })
        .eq("owner_id", ownerId)
        .gte("created_at", minuteAgo);
      if ((minuteCount ?? 0) >= RATE_LIMIT_PER_MIN) return json(429, { error: "rate_limited" });
    }
    const monthStart = new Date();
    monthStart.setUTCDate(1); monthStart.setUTCHours(0, 0, 0, 0);
    const { count } = await admin
      .from("ai_usage_log")
      .select("id", { count: "exact", head: true })
      .eq("owner_id", ownerId)
      .gte("created_at", monthStart.toISOString());
    if ((count ?? 0) >= (planCallCap ?? MONTHLY_CALL_CAP)) return json(429, { error: "quota_exceeded" });
  } catch (_e) { /* a metering READ failure must not block the feature */ }

  // ── 5) Build the prompt (minimized · feature-specific) ─────────────
  let userContent = "";
  let noteTreatment = "", noteRough = "";   // v641: لفحص الأمانة بعد النداء
  let msgPlaceholders: string[] | null = null;   // رسالةُ مريض ⇒ عناصرُها المسموحة، لفحص المخرج
  let msgClinic = "";   // رسالةُ مريض ⇒ اسمُ العيادة، لفحص موضعه
  let hcPlatform = "", hcClinic = "";   // المنشور التوعوي ⇒ سقفُ وسوم المنصة واسمُ العيادة، لفحص المخرج
  if (feature === "session_note") {
    // عنوانُ نافذة السن يبدأ برمز (🦷 · 🔀) — يُنزع كي يصل اسمُ العلاج نظيفاً
    const treatment = String(input?.treatment || "").replace(/^[^\p{L}\p{N}]+/u, "").slice(0, 400);
    const rough = String(input?.notes || "").slice(0, 1500);
    noteTreatment = treatment; noteRough = rough;
    if (!treatment && !rough) return json(400, { error: "empty_input" });
    userContent =
      "العلاج المُسجَّل بالجلسة: " + (treatment || "(غير محدد)") + "\n" +
      "ملاحظات الطبيب المختصرة: " + (rough || "(لا يوجد)") + "\n\n" +
      "اكتب ملاحظة الجلسة السريرية.";
  } else if (feature === "patient_summary") {
    const alerts = String(input?.alerts || "").slice(0, 600);
    const allergies = String(input?.allergies || "").slice(0, 300);
    const record = String(input?.record || "").slice(0, 4000);
    const financials = String(input?.financials || "").slice(0, 800);
    if (!record && !alerts && !allergies) return json(400, { error: "empty_input" });
    userContent =
      "التنبيهات الطبية: " + (alerts || "(لا يوجد)") + "\n" +
      "الحساسية: " + (allergies || "(لا يوجد)") + "\n" +
      "الوضع المالي:\n" + (financials || "(لا يوجد)") + "\n" +
      "السجل السريري (الأحدث أولاً):\n" + (record || "(لا يوجد)") + "\n\n" +
      "لخّص ملف المريض للطبيب.";
  } else if (feature === "treatment_plan_explanation") {
    const plan = String(input?.plan || "").slice(0, 10000);
    if (!plan) return json(400, { error: "empty_input" });
    userContent =
      "خطة العلاج المقترحة (السن · نوع العلاج · التكلفة):\n" + plan + "\n\n" +
      "اشرح هذه الخطة للمريض بلغة بسيطة وواضحة.";
  } else if (feature === "followup_message") {
    // صفر-PII بالتصميم: أشهر انقطاع + بنود مراجعة (أسنان/علاجات بلا هوية)
    // + اسم العيادة. اسم المريض لا يصل هنا أبداً — {الاسم} يُستبدل client-side.
    const monthsAway = String(input?.months_away || "").slice(0, 20);
    const pendingItems = String(input?.pending_items || "").slice(0, 800);
    const clinicName = String(input?.clinic_name || "").slice(0, 120);
    if (!monthsAway && !pendingItems) return json(400, { error: "empty_input" });
    msgPlaceholders = sanitizePlaceholders(input?.placeholders);
    msgClinic = clinicName;
    userContent =
      "مدة انقطاع المريض عن الزيارة بالأشهر: " + (monthsAway || "(غير معروفة)") + "\n" +
      "بنود المتابعة السنّية: " + (pendingItems || "(لا يوجد)") + "\n" +
      "اسم العيادة: " + (clinicName || "(غير محدد)") + "\n" +
      placeholderLine(msgPlaceholders) + "\n" +
      "اكتب رسالة الاستدعاء.";
  } else if (feature === "whatsapp_draft") {
    // صفر-PII بالتصميم: قصد الطبيب نصاً + اسم العيادة فقط —
    // اسم المريض لا يصل هنا أبداً ({الاسم} يُستبدل client-side).
    const intent = String(input?.intent || "").slice(0, 600);
    const clinicName = String(input?.clinic_name || "").slice(0, 120);
    if (!intent) return json(400, { error: "empty_input" });
    msgClinic = clinicName;
    const placeholders = msgPlaceholders = sanitizePlaceholders(input?.placeholders);
    /* مفتاح مغلق داخل، جملة ثابتة من الخادم خارج — صفر نص عميل هنا */
    const surface = pick(DRAFT_CONTEXTS, input?.context);
    userContent =
      "قصد الطبيب: " + intent + "\n" +
      "اسم العيادة: " + (clinicName || "(غير محدد)") + "\n" +
      (surface ? surface + "\n" : "") +
      placeholderLine(placeholders) + "\n" +
      "اكتب الرسالة.";
  } else if (feature === "monthly_digest") {
    // صفر-PII بالكامل: أرقام مجمّعة + أسماء علاجات من كتالوج العيادة —
    // لا اسم مريض ولا طبيب ولا معرّف. الأرقام تصل **منسّقة مسبقاً** بنفس
    // دوال العرض (fmtSY/fmtPct) فيستحيل أن يخالف الملخّص ما تعرضه البطاقات.
    // 🔒 قراءة فقط — هذه الميزة لا تكتب في أي جدول مالي.
    const facts = String(input?.facts || "").slice(0, 4000);
    if (!facts) return json(400, { error: "empty_input" });
    userContent =
      "أرقام الفترة (محسوبة ومنسّقة مسبقاً — انسخها كما هي ولا تعد حسابها):\n" +
      facts + "\n\n" +
      "اكتب ملخّص الفترة.";
  } else if (feature === "postop_instructions") {
    // صفر-PII بالكامل: اسم نوع العلاج فقط — لا مريض ولا هوية
    // (النص وثيقة عامة تُحفَظ كتعليمات/قالب ويُعاد استخدامها).
    const treatment = String(input?.treatment || "").slice(0, 200);
    if (!treatment) return json(400, { error: "empty_input" });
    // تلميح اختياري من الطبيب (الموجة 2 — امتداد معتمد): يُدمج بالمدخل فقط،
    // وقواعد البرومبت (منع الأدوية/الجرعات) سيّدة عليه صراحةً.
    const hints = String(input?.hints || "").slice(0, 300);
    userContent =
      "نوع العلاج: " + treatment + "\n" +
      (hints ? "توجيهات إضافية من الطبيب: " + hints + "\n" : "") +
      "\n" + "اكتب تعليمات ما بعد العلاج.";
  } else if (feature === "referral_report") {
    // الموجة 2 بند #1 — صفر-PII بالتصميم: نوع المستند مفتاح مغلق (سياقه
    // جملة ثابتة من الخادم عبر pick) + سبب الطبيب + بنود سريرية مجرّدة +
    // تنبيهات كأصناف + اسم العيادة. اسم المريض لا يصل هنا أبداً —
    // {الاسم}/{التاريخ} يُستبدلان client-side بعد التوليد وقبل أن يظهر
    // النص للطبيب بالمودال. 🔒 قراءة فقط — صفر كتابة بأي جدول.
    const docCtx = pick(REFERRAL_DOC_TYPES, input?.doc_type);
    if (!docCtx) return json(400, { error: "empty_input" });
    const reason = String(input?.reason || "").slice(0, 600);
    const teeth = String(input?.teeth || "").slice(0, 100);
    const treatments = String(input?.treatments || "").slice(0, 2000);
    const alerts = String(input?.alerts || "").slice(0, 600);
    const clinicName = String(input?.clinic_name || "").slice(0, 120);
    if (!reason && !treatments) return json(400, { error: "empty_input" });
    const recipient = String(input?.recipient || "").slice(0, 120);
    // اختصاص الجهة المحوَّل إليها (اختياري) — يُذكر حرفياً إن ورد فقط،
    // والبرومبت يمنع استنتاجه منعاً باتاً (ملاحظة live test: كان يُخترع).
    const recipientSpec = String(input?.recipient_specialty || "").slice(0, 120);
    const expCtx = pick(REFERRAL_EXPECTATIONS, input?.expectation) ||
      "المطلوب من الزميل: تقييم الحالة وإبداء الرأي (لم يحدِّد الطبيب خياراً — صياغة عامة).";
    const urgCtx = pick(REFERRAL_URGENCY, input?.urgency);   // routine/مجهول = لا سطر
    userContent =
      docCtx + "\n" +
      "الجهة أو الطبيب المحوَّل إليه: " + (recipient || "(غير محدد — مخاطبة عامة بلا اختصاص)") + "\n" +
      (recipientSpec ? "اختصاص الجهة المحوَّل إليها: " + recipientSpec + "\n" : "") +
      (urgCtx ? urgCtx + "\n" : "") +
      expCtx + "\n" +
      "سبب الكتاب بكلمات الطبيب: " + (reason || "(غير محدد)") + "\n" +
      "الأسنان موضوع الكتاب: " + (teeth || "(لم تُحدَّد — التزم بما ورد في السبب)") + "\n" +
      "الخلفية السريرية (سوابق العلاج — للسياق فقط، ليست موضوع الكتاب):\n" + (treatments || "(لا يوجد)") + "\n" +
      "التنبيهات الطبية والحساسية: " + (alerts || "(لا يوجد)") + "\n" +
      "اسم العيادة: " + (clinicName || "(غير محدد)") + "\n\n" +
      "اكتب المستند.";
  } else if (feature === "daily_digest") {
    // الموجة 2 بند #3 — صفر-PII بالكامل: أرقام اليوم مجمّعة كما تعرضها لوحة
    // العيادة حرفياً (تُقرأ من عناصر العرض نفسها client-side) + جدول الغد
    // عدداً وأوقاتاً — لا اسم مريض ولا طبيب ولا معرّف. الأرقام تصل
    // **منسّقة مسبقاً** فيستحيل أن يخالف الملخّص ما على الشاشة، والبرومبت
    // ممنوع من أي حساب (نمط monthly_digest حرفياً).
    // 🔒 قراءة عرض فقط — صفر كتابة بأي جدول.
    const facts = String(input?.facts || "").slice(0, 2500);
    if (!facts) return json(400, { error: "empty_input" });
    userContent =
      "أرقام اليوم وجدول الغد (محسوبة ومنسّقة مسبقاً — انسخها كما هي ولا تعد حسابها):\n" +
      facts + "\n\n" +
      "اكتب ملخّص نهاية اليوم.";
  } else if (feature === "preop_instructions") {
    // الموجة 2 بند #4 — مرآة postop_instructions حرفياً: صفر-PII بالكامل،
    // اسم نوع العلاج فقط — لا مريض ولا هوية (النص وثيقة تحضير عامة).
    const treatment = String(input?.treatment || "").slice(0, 200);
    if (!treatment) return json(400, { error: "empty_input" });
    const hints = String(input?.hints || "").slice(0, 300);
    userContent =
      "نوع العلاج: " + treatment + "\n" +
      (hints ? "توجيهات إضافية من الطبيب: " + hints + "\n" : "") +
      "\n" + "اكتب تعليمات ما قبل العلاج (التحضير للموعد).";
  } else if (feature === "treatment_sequencing") {
    // الموجة 2 بند #7 — نفس حمولة شرح الخطة حرفياً (بنود مجمّعة deterministic
    // بالعميل، صفر PII). الجمهور الطبيب: اقتراح ترتيب لما سجّله هو حصراً —
    // البرومبت ممنوع من إضافة/حذف/تشخيص، والإنسان في الحلقة مطلق (عرض عابر
    // غير محفوظ). 🔒 قراءة فقط — صفر كتابة بأي جدول.
    const plan = String(input?.plan || "").slice(0, 10000);
    if (!plan) return json(400, { error: "empty_input" });
    userContent =
      "بنود خطة العلاج المسجّلة (مجمّعة مسبقاً):\n" + plan + "\n\n" +
      "اقترح ترتيب تنفيذ البنود على مراحل.";
  } else if (feature === "patient_reply_draft") {
    // الموجة 2 بند #5 — صفر-PII من المنصة: سؤال المريض نصٌّ يلصقه الطبيب
    // بمسؤوليته (سابقة intent ببند whatsapp_draft حرفياً) + توجيه اختياري
    // + اسم العيادة + القائمة البيضاء للعناصر النائبة. اسم المريض لا يصل
    // هنا أبداً ({الاسم} يُحلّ client-side بمسار ppWaResolve القائم).
    // 🔒 قراءة فقط — صفر كتابة بأي جدول.
    const question = String(input?.question || "").slice(0, 800);
    if (!question) return json(400, { error: "empty_input" });
    const intent = String(input?.intent || "").slice(0, 300);
    const clinicName = String(input?.clinic_name || "").slice(0, 120);
    const placeholders = msgPlaceholders = sanitizePlaceholders(input?.placeholders);
    msgClinic = clinicName;
    userContent =
      "سؤال المريض كما وصل: " + question + "\n" +
      (intent ? "توجيه الطبيب للرد: " + intent + "\n" : "") +
      "اسم العيادة: " + (clinicName || "(غير محدد)") + "\n" +
      placeholderLine(placeholders) + "\n" +
      "اكتب الرد.";
  } else if (feature === "lab_order_draft") {
    // الموجة 2 بند #6 (ج2) — صفر-PII بالكامل: نوع العمل + رقم السن + اللون
    // + تاريخ التسليم + اسم العيادة + كلمات الطبيب الخام. لا اسم مريض ولا
    // مخبر ولا معرّف — ({الاسم}/{التاريخ} يُستبدلان client-side بنمط #372،
    // والإرسال للمخبر واتساباً يجري بالمتصفح بضغطة الطبيب حصراً).
    // 🔒 قراءة فقط — صفر كتابة بأي جدول، والتكلفة لا تصل هنا أصلاً.
    const workType = String(input?.work_type || "").slice(0, 200);
    if (!workType) return json(400, { error: "empty_input" });
    const tooth = String(input?.tooth || "").slice(0, 120);
    // ج4-ب: موضعُ الجهاز المتحرك (فكّ/أسنان) والمرحلةُ المطلوبة الآن — من نموذج الطلب، بلا أي معرّف مريض
    const area = String(input?.area || "").slice(0, 120);
    const stage = String(input?.stage || "").slice(0, 80);
    const shade = String(input?.shade || "").slice(0, 100);
    const rawNotes = String(input?.notes || "").slice(0, 600);
    const dueDate = String(input?.due_date || "").slice(0, 20);
    const clinicName = String(input?.clinic_name || "").slice(0, 120);
    userContent =
      "نوع العمل: " + workType + "\n" +
      (stage ? "المرحلة المطلوبة الآن: " + stage + "\n" : "") +
      (tooth ? "رقم السن: " + tooth + "\n" : "") +
      (area ? "موضع العمل: " + area + "\n" : "") +
      (shade ? "اللون: " + shade + "\n" : "") +
      (dueDate ? "تاريخ التسليم المطلوب: " + dueDate + "\n" : "") +
      (clinicName ? "اسم العيادة: " + clinicName + "\n" : "") +
      (rawNotes ? "كلمات الطبيب (مادة/تصميم/ملاحظات): " + rawNotes + "\n" : "") +
      "اكتب أمر العمل المخبري.";
  } else if (feature === "health_content") {
    // الموجة 2 بند #8 — أنظف بند بالمنظومة: صفر بيانات مرضى بنيوياً.
    // الحمولة موضوعٌ عام + منصة + نبرة + اسم العيادة فقط؛ لا يوجد بهذا
    // الفرع أي حقل مريض ولا معرّف ولا حالة، ولا استعلام قاعدة بيانات.
    // 🔒 قراءة فقط — صفر كتابة بأي جدول.
    const topic = String(input?.topic || "").slice(0, 120);
    if (!topic) return json(400, { error: "empty_input" });
    const platform = String(input?.platform || "").slice(0, 40);
    const tone = String(input?.tone || "").slice(0, 40);
    const clinicName = String(input?.clinic_name || "").slice(0, 120);
    hcPlatform = platform; hcClinic = clinicName;
    userContent =
      "موضوع المنشور: " + topic + "\n" +
      (platform ? "المنصة المستهدفة: " + platform + "\n" : "") +
      (tone ? "النبرة المطلوبة: " + tone + "\n" : "") +
      (clinicName ? "اسم العيادة: " + clinicName + "\n" : "") +
      "اكتب المنشور التوعوي.";
  } else if (feature === "tenant_health_narrative") {
    // الموجة 2 بند #9 — سطح أدمن: مؤشّرات اشتراك حساب واحد، **لا بيانات
    // عيادة ولا مريض ولا هوية**. الحمولة مفتاح واحد لا غير (نمط
    // daily_digest حرفياً): نصّ مجمَّع محسوب ومنسَّق client-side من نفس
    // الدوال التي ترسم درج العميل — فيستحيل أن يخالف السردُ الشاشةَ،
    // والنموذج ممنوع من أي حساب أو مقارنة أو تنبّؤ.
    // 🔒 قراءة عرض فقط — صفر كتابة بأي جدول.
    const facts = String(input?.facts || "").slice(0, 2000);
    if (!facts) return json(400, { error: "empty_input" });
    userContent =
      "مؤشّرات حساب العميل (محسوبة ومنسّقة مسبقاً — انسخها كما هي ولا تعد حسابها):\n" +
      facts + "\n\n" +
      "اكتب قراءة خطر الانسحاب لهذا الحساب.";
  } else if (feature === "nl_analytics") {
    // الموجة 2 بند #10 — استعلام بلغة طبيعية: النموذج مصنّف نوايا فقط.
    // لا SQL ولا استخراج قيم ولا صياغة جواب — يعيد مفتاح صنفٍ واحداً من
    // قائمة مغلقة (صفر رقم بمخرجه بالتصميم — درس #410/#413)، والاستخراج
    // والتنفيذ والصياغة كلها حتمية بالعميل بمحرّكات العرض القانونية ذاتها.
    // الأسماء تصل معتَّمة {اسم} سلفاً (تعتيم حتمي بالعميل قبل الإرسال).
    // 🔒 قراءة عرض فقط — صفر كتابة بأي جدول.
    const question = String(input?.question || "").slice(0, 300);
    if (!question.trim()) return json(400, { error: "empty_input" });
    userContent = "سؤال الطبيب:\n" + question + "\n\nأخرج مفتاح الصنف وحده.";
  }

  // ── 6) Call the AI provider (server-side · key never leaves here) ──
  // سقف الميزة، ومحاولة ثانية بسقف مضاعف إن انقطع الناتج (stop_reason=max_tokens)
  // كي لا يصل المريض شرحٌ مبتور تسقط منه علاجات بصمت.
  // v641: per-feature model (FEATURE_MODEL) falling back to AI_MODEL on 400/404,
  // and the session note goes through the faithfulness check (sessionNoteIssues).
  // Cloudflare Workers AI (when configured) uses its own single model.
  const baseCap = (hasFeature(FEATURE_MAX_TOKENS, feature) ? FEATURE_MAX_TOKENS[feature] : 0) || MAX_TOKENS;
  let usedModel = useCloudflare ? modelName : ((hasFeature(FEATURE_MODEL, feature) ? FEATURE_MODEL[feature] : "") || AI_MODEL);
  const usage = { input_tokens: 0, output_tokens: 0 };
  const systemPrompt = SYSTEM_PROMPTS[feature] + (feature === "nl_analytics" ? "" : LANGUAGE_RULES) + glossaryRules(feature) +
    (hasFeature(PATIENT_MESSAGE_FEATURES, feature) ? PATIENT_MESSAGE_RULES : "");
  /* أشكالُ الطلب بالترتيب: النموذجُ بإضافاته ⇐ النموذجُ نفسُه بلا إضافات ⇐ النموذجُ القديم.
     الانتقالُ عند 400/404 فقط (شكلٌ مرفوض أو نموذجٌ مجهول)، ويبقى لبقية الطلب. */
  const variants: { model: string; extra: Record<string, unknown>; headroom: number }[] = [];
  if (!useCloudflare) {
    const mr = hasFeature(MODEL_REQUEST, usedModel) ? MODEL_REQUEST[usedModel] : null;
    if (mr) {
      const extra: Record<string, unknown> = {};
      const effort = (hasFeature(FEATURE_EFFORT, feature) ? FEATURE_EFFORT[feature] : "") || "low";
      if (mr.thinking) extra.thinking = mr.thinking;
      if (mr.effort) extra.output_config = { effort };
      variants.push({ model: usedModel, extra, headroom: mr.headroom * (effort === "low" ? 1 : 2) });
    }
    variants.push({ model: usedModel, extra: {}, headroom: mr ? BARE_HEADROOM : 0 });
    if (usedModel !== AI_LEGACY_MODEL) variants.push({ model: AI_LEGACY_MODEL, extra: {}, headroom: 0 });
  }
  let variantIdx = 0;
  const runModel = async (content: string): Promise<{ text: string; error: string; detail?: string }> => {
    let tokenCap = baseCap;
    if (useCloudflare) {
      // Cloudflare Workers AI (REST). Chat models return an OpenAI-style
      // { choices[], usage } inside { result }; older ones { result.response }.
      let data: any = null;
      for (let attempt = 0; attempt < 2; attempt++) {
        const cr = await fetch(
          `https://api.cloudflare.com/client/v4/accounts/${CF_ACCOUNT_ID}/ai/run/${modelName}`,
          {
            method: "POST",
            headers: {
              "content-type": "application/json",
              "authorization": `Bearer ${CF_AI_API_TOKEN}`,
            },
            body: JSON.stringify({
              messages: [
                { role: "system", content: systemPrompt },
                { role: "user", content },
              ],
              max_completion_tokens: tokenCap,
              // GLM / Qwen chat templates think before answering by default,
              // which burns the whole token cap (and the free allocation) on
              // hidden reasoning. These features need direct answers.
              ...(/glm|qwen/i.test(modelName) ? { chat_template_kwargs: { enable_thinking: false } } : {}),
            }),
          },
        );
        if (!cr.ok) {
          const errTxt = await cr.text().catch(() => "");
          console.error("workers_ai_error", cr.status, errTxt.slice(0, 300));
          return { text: "", error: "ai_upstream_error" };
        }
        data = (await cr.json())?.result;
        if (data?.choices?.[0]?.finish_reason === "length" && attempt === 0) {
          console.warn("ai_truncated_retry", feature, tokenCap);
          tokenCap = tokenCap * 2;
          continue;
        }
        break;
      }
      const choiceText = data?.choices?.[0]?.message?.content;
      usage.input_tokens += data?.usage?.prompt_tokens ?? 0;
      usage.output_tokens += data?.usage?.completion_tokens ?? 0;
      return { text: String((typeof choiceText === "string" ? choiceText : data?.response) || "").trim(), error: "" };
    }
    let data: any = null;
    let waited = false;
    for (let turn = 0; turn < 8; turn++) {
      const v = variants[variantIdx];
      const r = await fetch("https://api.anthropic.com/v1/messages", {
        method: "POST",
        headers: {
          "content-type": "application/json",
          "x-api-key": ANTHROPIC_API_KEY!,
          "anthropic-version": ANTHROPIC_VERSION,
        },
        body: JSON.stringify({
          model: v.model,
          max_tokens: tokenCap + v.headroom,
          system: systemPrompt,
          messages: [{ role: "user", content }],
          ...v.extra,
        }),
      });
      if (!r.ok) {
        const errTxt = await r.text().catch(() => "");
        if (r.status === 401 || r.status === 403) {
          console.error("anthropic_key_rejected", r.status, errTxt.slice(0, 200));
          return { text: "", error: "ai_upstream_error", detail: "key_rejected" };
        }
        if (r.status === 400 && /credit balance/i.test(errTxt)) {
          console.error("anthropic_no_credit", errTxt.slice(0, 200));
          return { text: "", error: "ai_upstream_error", detail: "no_credit" };
        }
        if ((r.status === 400 || r.status === 404) && variantIdx < variants.length - 1) {
          console.warn("ai_request_fallback", v.model, r.status, errTxt.slice(0, 200));
          variantIdx++;
          continue;
        }
        if ((r.status === 429 || r.status >= 500) && !waited) {   // ازدحامٌ عابر: محاولةٌ واحدة بعد مهلة
          waited = true;
          await new Promise((res) => setTimeout(res, 800));
          continue;
        }
        console.error("anthropic_error", r.status, errTxt.slice(0, 300));
        return { text: "", error: "ai_upstream_error", detail: "http_" + r.status };
      }
      data = await r.json();
      usedModel = v.model;
      usage.input_tokens += data?.usage?.input_tokens ?? 0;
      usage.output_tokens += data?.usage?.output_tokens ?? 0;
      if (data?.stop_reason === "max_tokens" && tokenCap === baseCap) {
        console.warn("ai_truncated_retry", feature, tokenCap);
        tokenCap = tokenCap * 2;
        continue;
      }
      break;
    }
    // كتلُ التفكير (thinking) تسبق الجواب ولا تُعرض: يُؤخذ النصُّ وحده.
    const text = (Array.isArray(data?.content) ? data.content : [])
      .filter((b: any) => b?.type === "text")
      .map((b: any) => b.text)
      .join("\n")
      .trim();
    return { text, error: "" };
  };

  let aiText = "";
  let unfaithful = false;
  let badOutput = false;
  const fail = (m: { error: string; detail?: string }) => json(502, m.detail ? { error: m.error, detail: m.detail } : { error: m.error });
  try {
    const first = await runModel(userContent);
    if (first.error) return fail(first);
    aiText = first.text;
    if (aiText && feature === "session_note") {
      let issues = sessionNoteIssues(noteTreatment, noteRough, aiText);
      if (issues.length) {
        console.warn("session_note_unfaithful", issues.join(" | "));
        const second = await runModel(userContent +
          "\n\nتنبيه: رُفضت مسودةٌ سابقة لأنها خالفت المدخلات (" + issues.join("؛ ") + "). " +
          "أعد كتابة الملاحظة ملتزماً حرفياً باسم العلاج المسجّل وأسماء السطوح كما وردت، " +
          "ودون ذكر أي إجراء أو سن غير وارد في المدخلات.");
        if (second.error) return fail(second);
        aiText = second.text;
        issues = aiText ? sessionNoteIssues(noteTreatment, noteRough, aiText) : [];
        if (issues.length) { console.warn("session_note_unfaithful_final", issues.join(" | ")); unfaithful = true; }
      }
    }
    if (aiText && msgPlaceholders) {
      const allowed = msgPlaceholders;
      aiText = tidyPlaceholders(aiText, allowed);
      const bad = inventedPlaceholders(aiText, allowed);
      if (bad.length) {
        console.warn("invented_placeholder", feature, bad.join(" "));
        const redo = await runModel(userContent +
          "\n\nتنبيه: رُفضت مسودةٌ سابقة لأن فيها رموزاً غير موجودة في القائمة: " + bad.join(" ") + ". " +
          "أعد كتابة الرسالة كاملة بلا هذه الرموز وبلا أي رمز آخر خارج القائمة، ودون ذكر المعلومة الناقصة أصلاً.");
        /* فشلُ الثانية لا يُضيّع الأولى: العميلُ يسمّي الرمز ويوقف الإرسال */
        if (!redo.error && redo.text) {
          const t2 = tidyPlaceholders(redo.text, allowed);
          const bad2 = inventedPlaceholders(t2, allowed);
          if (bad2.length) console.warn("invented_placeholder_final", feature, bad2.join(" "));
          if (bad2.length <= bad.length) aiText = t2;
        }
      }
    }
    // رسالةُ مريض: وسيلةُ التواصل والنبرةُ وموضعُ اسم العيادة (PATIENT-MESSAGE) — إعادةُ صياغةٍ واحدة تسمّي النقص.
    if (aiText && msgPlaceholders) {
      const allowed = msgPlaceholders;
      aiText = signMessage(aiText, allowed, msgClinic);
      const first = messageIssues(aiText, allowed, msgClinic, userContent);
      if (first.hard.length || first.soft.length) {
        const named = first.hard.concat(first.soft);
        console.warn("patient_message_issues", feature, named.join(" | "));
        const fixed = await runModel(userContent +
          "\n\nتنبيه: رُفضت مسودةٌ سابقة للأسباب الآتية: " + named.join("؛ ") + ". " +
          "أعد صياغة الرسالة كاملةً بعبارتك ملتزماً بقواعد رسائل المرضى كلها.");
        if (fixed.error) return fail(fixed);
        const t2 = signMessage(tidyPlaceholders(fixed.text, allowed), allowed, msgClinic);
        const again2 = messageIssues(t2, allowed, msgClinic, userContent);
        /* وسيلةُ تواصلٍ متاحة ما زالت غائبة ⇒ لا تصل الرسالة؛ غيرُ ذلك تُقبل المعادة إن لم تكن أسوأ */
        if (again2.hard.length) { console.warn("patient_message_issues_final", feature, again2.hard.join(" | ")); badOutput = true; }
        if (t2 && (again2.hard.length + again2.soft.length) <= named.length) aiText = t2;
      }
    }
    // فحصُ الشكل واللغة على كل نصٍّ يُقرأ (OUTPUT-GUARD) — بعد فحوص الميزة وقبل العدّاد.
    if (aiText && !unfaithful && !badOutput && feature !== "nl_analytics") {
      const finish = (t: string): string => {
        let x = tidyOutput(t);
        if (msgPlaceholders) x = signMessage(tidyPlaceholders(x, msgPlaceholders), msgPlaceholders, msgClinic);
        return feature === "health_content" ? tidyHashtags(x, hcPlatform, hcClinic) : x;
      };
      aiText = finish(aiText);
      let alien = foreignLetters(aiText, userContent);
      if (alien.length) {
        console.warn("foreign_script", feature, alien.join(""));
        const again = await runModel(userContent +
          "\n\nتنبيه: رُفضت مسودةٌ سابقة لأن فيها حروفاً من لغةٍ أخرى (" + alien.join(" ") + "). " +
          "أعد كتابة النص كاملاً بالعربية وحدها ملتزماً بكل القواعد.");
        if (again.error) return fail(again);
        aiText = finish(again.text);
        alien = aiText ? foreignLetters(aiText, userContent) : [];
        if (alien.length) { console.warn("foreign_script_final", feature, alien.join("")); badOutput = true; }
        if (aiText && feature === "session_note" && sessionNoteIssues(noteTreatment, noteRough, aiText).length) unfaithful = true;
      }
    }
  } catch (e) {
    console.error(useCloudflare ? "workers_ai_fetch_failed" : "anthropic_fetch_failed", String(e));
    return json(502, { error: "ai_upstream_error" });
  }
  if (!aiText) return json(502, { error: "ai_empty_response" });

  // ── 7) Meter usage (NON-FATAL — a write failure never breaks UX) ───
  try {
    await admin.from("ai_usage_log").insert({
      owner_id: ownerId,
      feature,
      model: usedModel,
      input_tokens: usage.input_tokens,
      output_tokens: usage.output_tokens,
    });
  } catch (_e) { /* best-effort metering */ }

  // مسودةٌ تخالف العلاجَ المسجّل لا تصل الطبيب أبداً (لا تُكتب بحقل الملاحظة)
  if (unfaithful) return json(422, { error: "ai_unfaithful" });
  // ونصٌّ بقيت فيه حروفٌ من لغةٍ أخرى، أو رسالةُ مريضٍ بلا وسيلة تواصلها، بعد إعادة الكتابة لا يصل أحداً
  if (badOutput) return json(422, { error: "ai_bad_output" });

  return json(200, { text: aiText });
});
