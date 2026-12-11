// ════════════════════════════════════════════════════════════════════════════════════════════
// auth-login — تسجيلُ الدخول بكلمة المرور بلا مربع Cloudflare، بقفل المحاولات (M255)
//
// لماذا: مربعُ «أنا إنسان» كان يرفض دخولَ صاحب العيادة نفسه (سجلُّ M242)، ولا شيء بالصفحة يُصلحه.
// حمايةُ الكابتشا بـSupabase «عامة» وتبقى مفعّلة: مسارُ كلمة المرور المباشر والتسجيلُ والاستعادة تطلب
// المربعَ كما هي. هذا المسارُ وحده يستبدل المربعَ بقفل المحاولات الخاطئة:
//   1) auth_login_check (قاعدة البيانات، لمفتاح الخدمة وحده) تعدّ المحاولةَ وتقفل وتطابق كلمةَ المرور.
//   2) عند «ok» فقط: رابطُ دخولٍ إداري (magiclink) لصاحب الصف الذي طابقت كلمتُه — نفسُ المسار المعفى من
//      الكابتشا الذي تدخل به اختباراتُ E2E يومياً — ويُعاد hashed_token للصفحة فتستهلكه بـverifyOtp.
//      الجلسةُ تصدرها Supabase نفسها؛ هذه الدالة لا تصنع توكناتٍ ولا تراها.
// الأمان: مفتاحُ الخدمة من البيئة ولا يغادر الخادم · الجسمُ لا يُسجَّل أبداً · عنوانُ الطالب من ترويسة
// المنصة لا مما يكتبه العميل · حسابٌ اختفى بين الخطوتين لا يولّد حساباً بديلاً ولا جلسة.
// verify_jwt=false (supabase/config.toml): الطالبُ مجهولٌ بطبيعته، وكلمةُ المرور + القفلُ هما البوابة.
// الردود: نتائجُ المصادقة كلُّها HTTP 200 بحقل status؛ ما عداه (4xx/5xx) عطلٌ ⇒ الصفحةُ تعود لمسار المربع.
// ════════════════════════════════════════════════════════════════════════════════════════════
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const CORS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
};
const PASS_THROUGH = ["invalid", "busy", "banned", "unconfirmed", "unsupported"];
function json(status: number, body: unknown): Response {
  return new Response(JSON.stringify(body), { status, headers: { ...CORS, "Content-Type": "application/json", "Cache-Control": "no-store" } });
}

// عنوانٌ واحد صالح الشكل من ترويسة (أولُ عنصر)، وإلا فارغ
function one(v: string | null): string {
  const s = String(v || "").split(",")[0].trim().toLowerCase();
  return /^[0-9a-f:.]{3,45}$/.test(s) ? s : "";
}
// IPv6 يُعدّ بالبادئة /64 (المشتركُ الواحد يملك البادئةَ كلها، فتدويرُ العناوين داخلها لا يفتح عدّاداً جديداً)
function bucket(ip: string): string {
  if (ip.indexOf(":") === -1) return ip;
  const m4 = /^::ffff:(\d{1,3}(?:\.\d{1,3}){3})$/.exec(ip);
  if (m4) return m4[1];
  const halves = ip.split("::");
  if (halves.length > 2) return ip;
  const head = halves[0] ? halves[0].split(":") : [];
  const tail = halves.length === 2 && halves[1] ? halves[1].split(":") : [];
  const fill = halves.length === 2 ? 8 - head.length - tail.length : 0;
  if (fill < 0) return ip;
  const all = head.concat(Array(fill).fill("0"), tail);
  if (all.length !== 8 || all.some((g) => !/^[0-9a-f]{1,4}$/.test(g))) return ip;
  return all.slice(0, 4).map((g) => g.replace(/^0+(?=.)/, "")).join(":") + "::/64";
}
// ترويسةُ المنصة أولاً (Cloudflare تكتبها فوق ما يرسله العميل)، ثم ما يليها
function caller(req: Request): { ip: string; via: string } {
  const cf = one(req.headers.get("cf-connecting-ip"));
  if (cf) return { ip: bucket(cf), via: "cf" };
  const real = one(req.headers.get("x-real-ip"));
  if (real) return { ip: bucket(real), via: "real" };
  const xff = one(req.headers.get("x-forwarded-for"));
  if (xff) return { ip: bucket(xff), via: "xff" };
  return { ip: "", via: "none" };
}

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: CORS });
  const who = caller(req);
  // فحصُ توصيل: يُعيد للطالب عنوانَه هو كما تراه الدالة (لا شيء عن غيره)
  if (req.method === "GET") return json(200, { ok: true, via: who.via, ip: who.ip });
  if (req.method !== "POST") return json(405, { status: "error", reason: "method" });

  let body: Record<string, unknown> = {};
  try {
    const b = await req.json();
    if (b && typeof b === "object") body = b as Record<string, unknown>;
  } catch (_e) { return json(400, { status: "error", reason: "bad_request" }); }
  const email = typeof body.email === "string" ? body.email.trim().toLowerCase() : "";
  const password = typeof body.password === "string" ? body.password : "";
  if (!password || password.length > 256) return json(200, { status: "invalid" });
  if (email.length < 3 || email.length > 320 || email.indexOf("@") < 1) return json(200, { status: "invalid" });

  const url = Deno.env.get("SUPABASE_URL"), key = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
  if (!url || !key) return json(500, { status: "error", reason: "config" });
  const admin = createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } });

  const r = await admin.rpc("auth_login_check", { p_email: email, p_password: password, p_ip: who.ip });
  if (r.error || !r.data || typeof r.data !== "object") return json(500, { status: "error", reason: "server" });
  const out = r.data as Record<string, unknown>;
  const st = String(out.status || "");
  if (st === "locked") return json(200, { status: "locked", retry_after: Math.max(1, Math.min(86400, Number(out.retry_after) || 60)) });
  if (st !== "ok") return PASS_THROUGH.indexOf(st) > -1 ? json(200, { status: st }) : json(500, { status: "error", reason: "server" });

  // كلمةُ المرور صحيحة ⇒ رابطُ دخولٍ لصاحب الصف المطابِق نفسه (البريدُ من القاعدة لا من الجسم)
  const okId = String(out.user_id || ""), okEmail = String(out.email || "");
  if (!okId || !okEmail) return json(500, { status: "error", reason: "server" });
  const g = await admin.auth.admin.generateLink({ type: "magiclink", email: okEmail });
  const gu = g.data && g.data.user, props = g.data && g.data.properties;
  if (g.error || !gu || !props || !props.hashed_token) return json(500, { status: "error", reason: "link" });
  if (gu.id !== okId || props.verification_type !== "magiclink") {
    // الحسابُ حُذف بين الخطوتين فأنشأت Supabase حساباً جديداً للبريد: يُزال ولا جلسة
    if (gu.id !== okId && !gu.email_confirmed_at && !gu.last_sign_in_at) {
      try { await admin.auth.admin.deleteUser(gu.id); } catch (_e) { /* يبقى غيرَ مؤكَّد بلا جلسة */ }
    }
    return json(200, { status: "invalid" });
  }
  return json(200, { status: "ok", token_hash: props.hashed_token, type: "magiclink" });
});
