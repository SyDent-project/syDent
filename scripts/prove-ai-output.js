#!/usr/bin/env node
/* prove-ai-output.js — المساعد الذكي: من يكتب النصَّ وما يصل منه (بلاغ المالك 27/12/2026 بصورة:
   منشورٌ توعوي بمصطلحاتٍ مخترعة و«牙科» ووسم «#شركة_د_ايهم_غنيم» وأحد عشر وسماً على فيسبوك).
   (أ) بلوك OUTPUT-GUARD من الدالة الحيّة على حالاتٍ حقيقية؛
   (ب) الدالةُ كلُّها تُشغَّل كما هي (أنواعُ TS تُنزع، Deno/fetch/Supabase بكعوب) وتُرسَل لها طلباتٌ
       حقيقية: أيُّ مزوّدٍ يُنادى، بأي نموذجٍ وشكل طلب، وماذا يعود للعميل وماذا يُسجَّل.
   --self-test: طفراتٌ لا بدّ أن تحمّر. */
'use strict';
const fs = require('fs'), path = require('path'), vm = require('vm');
const ROOT = path.resolve(__dirname, '..');
const FN = 'supabase/functions/ai-assist/index.ts';
let strip; try { strip = require('node:module').stripTypeScriptTypes; } catch (_e) {}
process.emitWarning = () => {};
let pass = 0, fail = 0;
const ok = (c, msg) => { if (c) pass++; else { fail++; console.log('  ✗ ' + msg); } };

function guard(src) {
  const a = src.indexOf('// ═══ OUTPUT-GUARD BEGIN ═══'), b = src.indexOf('// ═══ OUTPUT-GUARD END ═══');
  if (a < 0 || b < a) throw new Error('OUTPUT-GUARD block missing');
  return vm.runInNewContext(strip(src.slice(a, b)) + '\n;({ tidyOutput, foreignLetters, tidyHashtags, ogNameTokens, LANGUAGE_RULES });', {});
}
/* الدالةُ كاملةً: env = أسرارُ المنصة · upstream(url, body, n) ⇒ {status, json|text} */
function boot(src, env, upstream) {
  const calls = [], logged = [];
  const q = (rows) => { const o = { select: () => o, eq: () => o, gte: () => o, maybeSingle: async () => ({ data: rows, error: null }), then: (f) => Promise.resolve({ count: 0, data: rows, error: null }).then(f) }; return o; };
  const admin = {
    auth: { getUser: async (jwt) => jwt === 'good' ? { data: { user: { id: 'U1' } }, error: null } : { data: null, error: { message: 'bad' } } },
    from: (t) => t === 'ai_usage_log' ? Object.assign(q(null), { insert: async (row) => { logged.push(row); return { error: null }; } })
      : q(t === 'clinic_settings' ? { ai_features_enabled: true } : t === 'trial_requests' ? { plan: 'pro', ai_override: null, status: 'accepted' } : t === 'subscription_plans' ? { entitlements: { ai_features: true } } : null),
    rpc: async () => ({ data: 'full', error: null }),
  };
  let handler = null;
  const ctx = {
    Deno: { env: { get: (k) => env[k] }, serve: (f) => { handler = f; } },
    createClient: () => admin, Response, Request, Headers, JSON, Promise, Object, Array, String, Number, Math, Date, RegExp, Error,
    setTimeout: (f) => setTimeout(f, 0), console: { warn() {}, error() {}, log() {} },
    fetch: async (url, init) => {
      const body = JSON.parse(init.body); calls.push({ url: String(url), body, headers: init.headers });
      const r = upstream(String(url), body, calls.length);
      return new Response(r.text != null ? r.text : JSON.stringify(r.json), { status: r.status || 200, headers: { 'content-type': 'application/json' } });
    },
  };
  const js = strip(src).replace(/^import \{ createClient \} from "[^"]+";$/m, '');
  if (/^import /m.test(js)) throw new Error('import line not neutralised');
  vm.runInNewContext(js, ctx);
  const ask = async (feature, input, jwt) => {
    const res = await handler(new Request('https://x/ai-assist', { method: 'POST', headers: { authorization: 'Bearer ' + (jwt || 'good'), 'content-type': 'application/json' }, body: JSON.stringify({ feature, input }) }));
    return { status: res.status, body: await res.json() };
  };
  return { ask, calls, logged };
}
const claude = (text, extra) => ({ json: Object.assign({ content: [{ type: 'thinking', thinking: '', signature: 's' }, { type: 'text', text }], stop_reason: 'end_turn', usage: { input_tokens: 900, output_tokens: 120 } }, extra || {}) });
const cfOut = (text) => ({ json: { result: { choices: [{ message: { content: text }, finish_reason: 'stop' }], usage: { prompt_tokens: 800, completion_tokens: 100 } } } });
const BOTH = { SUPABASE_URL: 'https://p.supabase.co', SUPABASE_SERVICE_ROLE_KEY: 'k', ANTHROPIC_API_KEY: 'a', CF_ACCOUNT_ID: 'c', CF_AI_API_TOKEN: 't' };
const CF_ONLY = Object.assign({}, BOTH, { ANTHROPIC_API_KEY: undefined });
const POST_IN = { topic: 'صعوبات وكلف المعالجات اللبية', platform: 'فيسبوك', tone: 'مهنية', clinic_name: 'عيادة د. أيهم غنيم' };
const GOOD = 'المعالجة اللبية تحفظ السن الطبيعي حين يلتهب لبّه.\nراجع طبيب الأسنان عند ألمٍ يستمر.';
/* سطرا الوسوم كما ظهرا بصورة المالك */
const OWNER_TAGS = '#شركة_د_ايهم_غنيم #عيادة_د_ايهم_غنيم #معالجة_لبية #صحة_الأسنان #طبيب_اسنان #arabicodontology #dental_health #rootcanal #Endodontist #牙科 #صحة_فموية\n#صحة_الأسنان #أسنان';

async function suite(src) {
  let G;
  try { G = guard(src); } catch (e) { ok(false, 'guard load: ' + e.message); return; }
  // ── (أ) الفحصُ الحتمي ──
  const fb = G.tidyHashtags(GOOD + '\n\n' + OWNER_TAGS, 'فيسبوك', POST_IN.clinic_name);
  const tags = (fb.match(/#[^\s#]+/g) || []);
  ok(tags.length === 5, 'facebook: five tags at most ⇒ ' + tags.join(' '));
  ok(!/ايهم|غنيم/.test(tags.join(' ')), 'no tag carries the doctor or clinic name');
  ok(!/牙/.test(fb), 'a tag in another script is dropped');
  ok(new Set(tags).size === tags.length && fb.split('\n').pop() === tags.join(' '), 'tags: unique, one last line');
  ok(fb.startsWith(GOOD), 'the post body is untouched');
  ok(!/#/.test(G.tidyHashtags(GOOD + '\n#صحة_الفم #dentalcare', 'واتساب حالة', '')), 'whatsapp status: no hashtag at all');
  ok(G.tidyHashtags('حافظ على #صحة_الفم يومياً.', 'واتساب حالة', '') === 'حافظ على صحة الفم يومياً.', 'whatsapp status: an inline tag becomes its words');
  ok((G.tidyHashtags(GOOD + '\n' + Array.from({ length: 14 }, (_, i) => '#وسم_' + i).join(' '), 'انستغرام', '').match(/#/g) || []).length === 10, 'instagram: ten at most');
  ok(/#عيادة_الأسنان/.test(G.tidyHashtags(GOOD + '\n#عيادة_الأسنان #نور_الابتسامة', 'فيسبوك', 'عيادة النور لطب الأسنان')) && !/#نور_الابتسامة/.test(G.tidyHashtags(GOOD + '\n#عيادة_الأسنان #نور_الابتسامة', 'فيسبوك', 'عيادة النور لطب الأسنان')), 'generic words are not the clinic name; its own word is');
  ok(G.tidyHashtags(GOOD + '\n#معالجة_لبية #牙科 #rootcanal', 'فيسبوك', '').split('\n').pop() === '#معالجة_لبية #rootcanal', 'a foreign-script tag is dropped even under the cap');
  ok(G.tidyHashtags(GOOD + '\n#صحة_الفم #صحّة_الفم #صحة_الفم #dentalcare', 'انستغرام', '').split('\n').pop() === '#صحة_الفم #dentalcare', 'a repeated tag is kept once');
  ok(G.foreignLetters('طب الأسنان 牙科 и стоматология', '').join('') === '牙科истомалгя'.split('').filter((c, i, a) => a.indexOf(c) === i).join(''), 'foreign letters are named once each');
  ok(G.foreignLetters('اللون A2 والسن 16 😊 — «تم».', '').length === 0, 'arabic, latin, digits, emoji and punctuation pass');
  ok(G.foreignLetters('كما كتب المريض: 牙', 'سؤال المريض: 牙').length === 0, 'a letter the input carried is not foreign');
  ok(G.tidyOutput('## العنوان\n**مهم**: نص\n* بند\n\n\n\nآخر  ') === 'العنوان\nمهم: نص\n• بند\n\nآخر', 'markdown marks never reach the reader');
  ok(G.tidyOutput('عیادة الأسنان کبيرة') === 'عيادة الأسنان كبيرة', 'persian yeh and kaf become arabic');
  ok(G.tidyOutput('#صحة_الفم #dentalcare') === '#صحة_الفم #dentalcare', 'a hashtag line is not a markdown heading');
  ok(/يُمنع اختراع مصطلح/.test(G.LANGUAGE_RULES) && /لا حرف من أي لغة أخرى/.test(G.LANGUAGE_RULES), 'language rules: no invented term, no other script');
  ok(/معنى" \+|المعنى، " \+/.test(src) && !/[\u0600-\u06FF]" \+\n  "[\u0600-\u06FF]/.test(src.slice(src.indexOf('const LANGUAGE_RULES'), src.indexOf('// ═══ OUTPUT-GUARD END'))), 'language rules: no two words glued across a line break');

  // ── (ب) الدالةُ كاملةً ──
  let B, r;
  try { B = boot(src, BOTH, () => claude(GOOD + '\n\n' + OWNER_TAGS)); r = await B.ask('health_content', POST_IN); }
  catch (e) { ok(false, 'handler boot: ' + e.message); return; }
  const c0 = B.calls[0] || { url: '', body: {} };
  ok(B.calls.length === 1 && /api\.anthropic\.com\/v1\/messages/.test(c0.url), 'both keys set ⇒ Anthropic is called, once');
  ok(c0.body.model === 'claude-sonnet-5-6', 'text is written by Sonnet 5.6 ⇒ ' + c0.body.model);
  ok(c0.body.output_config && c0.body.output_config.effort === 'low' && !('thinking' in c0.body) && !('temperature' in c0.body), 'Sonnet request: low effort, no thinking field, no temperature');
  ok(c0.body.max_tokens >= 600 + 2048, 'max_tokens leaves room for thinking ⇒ ' + c0.body.max_tokens);
  ok(/قواعد اللغة/.test(c0.body.system) && /يُمنع وضعُ اسم العيادة أو الطبيب في وسم/.test(c0.body.system), 'system prompt carries the language rules and the hashtag rule');
  ok(r.status === 200 && !/ايهم|牙/.test(r.body.text) && (r.body.text.match(/#/g) || []).length === 5 && r.body.text.startsWith(GOOD), 'the client gets the cleaned post');
  ok(B.logged.length === 1 && B.logged[0].model === 'claude-sonnet-5-6' && B.logged[0].feature === 'health_content' && B.logged[0].output_tokens === 120, 'usage logs the model that answered');

  ok(/فالدعوة لمراجعة العيادة نفسها باسمها كما ورد حرفياً/.test(c0.body.system) && /يُمنع أن تسبق الاسمَ عبارةٌ مثل «طبيب الأسنان في»/.test(c0.body.system) && /وإن لم يصلك اسم العيادة فالدعوة لمراجعة طبيب الأسنان/.test(c0.body.system) && !/تدعو لمراجعة طبيب الأسنان للفحص أو عند/.test(c0.body.system), 'post closing: invite to the clinic by its name, the dentist only when no name came');
  // المسرد المعتمد (28/12/2026): لفظٌ مبسَّط للمريض، سريريٌّ للطبيب، ولا شيء لغير السريري
  ok(/مسرد المصطلحات المعتمد/.test(c0.body.system) && /- Root canal treatment: معالجة العصب \(واللفظ السريري: معالجة لبية\)/.test(c0.body.system) && /- Extraction: قلع\n/.test(c0.body.system) && /القارئ مريض/.test(c0.body.system), 'awareness post: the glossary in patient wording');
  ok((c0.body.system.match(/\n- [A-Z][A-Za-z -]+: /g) || []).length === 15 && /- X-ray: صورة شعاعية$/.test(c0.body.system), 'all fifteen approved terms are sent');
  ok(/يبقى حرفياً كما ورد ولا يُبدَّل بلفظ المسرد/.test(c0.body.system), 'the glossary never overrides what the doctor recorded');
  B = boot(src, BOTH, () => claude('حشوة كومبوزت على السن 16.')); await B.ask('session_note', { treatment: 'حشوة كومبوزت', notes: 'سن 16' });
  ok(/- Root canal treatment: معالجة لبية\n/.test(B.calls[0].body.system) && /- Caries: نخر\n/.test(B.calls[0].body.system) && /القارئ طبيب/.test(B.calls[0].body.system) && !/تسوّس/.test(B.calls[0].body.system.split('مسرد المصطلحات')[1]), 'session note: the glossary in clinical wording');
  B = boot(src, BOTH, () => claude('الإيراد 100.')); await B.ask('monthly_digest', { facts: 'الإيراد: 100' });
  ok(!/مسرد المصطلحات/.test(B.calls[0].body.system) && /قواعد اللغة/.test(B.calls[0].body.system), 'financial digest: language rules, no dental glossary');
  B = boot(src, BOTH, () => claude('new_patients')); r = await B.ask('nl_analytics', { question: 'كم مريضاً جديداً هذا الشهر؟' });
  ok(B.calls[0].body.model === 'claude-haiku-5-5' && B.calls[0].body.thinking && B.calls[0].body.thinking.type === 'disabled' && B.calls[0].body.max_tokens === 20, 'classifier: Haiku 5.5, thinking off, its own cap');
  ok(!/قواعد اللغة/.test(B.calls[0].body.system) && !/مسرد/.test(B.calls[0].body.system) && r.body.text === 'new_patients', 'classifier prompt and key are untouched');

  B = boot(src, BOTH, () => claude('• تجنّب المضمضة 24 ساعة.')); await B.ask('postop_instructions', { treatment: 'قلع' });
  ok(B.calls[0].body.output_config.effort === 'medium' && B.calls[0].body.max_tokens >= 900 + 4096, 'patient instructions: medium effort with wider room');

  B = boot(src, CF_ONLY, () => cfOut(GOOD)); r = await B.ask('health_content', POST_IN);
  ok(B.calls.length === 1 && /api\.cloudflare\.com/.test(B.calls[0].url) && r.status === 200 && B.logged[0].model === '@cf/zai-org/glm-4.7-flash', 'no Anthropic key ⇒ Cloudflare still serves (nothing breaks before the key is added)');
  ok(/قواعد اللغة/.test(B.calls[0].body.messages[0].content), 'Cloudflare gets the language rules too');
  B = boot(src, Object.assign({}, CF_ONLY, { CF_ACCOUNT_ID: undefined }), () => claude(GOOD)); r = await B.ask('health_content', POST_IN);
  ok(r.status === 500 && r.body.error === 'ai_key_missing' && !B.calls.length, 'no key at all ⇒ ai_key_missing, no call');

  // شكلُ طلبٍ مرفوض ⇒ النموذجُ نفسُه بلا إضافات ⇒ النموذجُ القديم
  B = boot(src, BOTH, (u, b) => b.output_config ? { status: 400, json: { error: { message: 'output_config: Extra inputs are not permitted' } } } : claude(GOOD)); r = await B.ask('health_content', POST_IN);
  ok(r.status === 200 && B.calls.length === 2 && B.calls[1].body.model === 'claude-sonnet-5-6' && !B.calls[1].body.output_config && B.calls[1].body.max_tokens >= 600 + 4096 && B.logged[0].model === 'claude-sonnet-5-6', 'rejected extras ⇒ same model, bare request, wider room');
  B = boot(src, BOTH, (u, b) => b.model === 'claude-sonnet-5-6' ? { status: 404, json: { error: { message: 'model not found' } } } : claude(GOOD)); r = await B.ask('health_content', POST_IN);
  ok(r.status === 200 && B.calls.length === 3 && B.calls[2].body.model === 'claude-haiku-4-5-20251001' && B.calls[2].body.max_tokens === 600 && B.logged[0].model === 'claude-haiku-4-5-20251001', 'unknown model ⇒ legacy model answers and is the one logged');
  // فشلُ Anthropic يُعلَن ولا يسقط إلى Cloudflare
  B = boot(src, BOTH, () => ({ status: 401, json: { error: { message: 'invalid x-api-key' } } })); r = await B.ask('health_content', POST_IN);
  ok(r.status === 502 && r.body.error === 'ai_upstream_error' && r.body.detail === 'key_rejected' && B.calls.length === 1 && !B.logged.length, 'rejected key ⇒ said, one call, nothing logged');
  B = boot(src, BOTH, () => ({ status: 400, json: { error: { message: 'Your credit balance is too low to access the Anthropic API.' } } })); r = await B.ask('health_content', POST_IN);
  ok(r.status === 502 && r.body.detail === 'no_credit' && B.calls.length === 1, 'no credit ⇒ said, no walk down the fallbacks');
  ok(B.calls.every(c => !/cloudflare/.test(c.url)), 'an Anthropic failure never falls to the weaker model');
  B = boot(src, BOTH, (u, b, n) => n === 1 ? { status: 529, json: { error: { message: 'overloaded' } } } : claude(GOOD)); r = await B.ask('health_content', POST_IN);
  ok(r.status === 200 && B.calls.length === 2, 'a passing overload is retried once');
  B = boot(src, BOTH, () => ({ status: 529, json: {} })); r = await B.ask('health_content', POST_IN);
  ok(r.status === 502 && B.calls.length === 2 && r.body.detail === 'http_529', 'a lasting overload is said after one retry');
  // بترٌ بالتفكير ⇒ سقفٌ مضاعف مرةً واحدة
  B = boot(src, BOTH, (u, b, n) => n === 1 ? claude('', { stop_reason: 'max_tokens' }) : claude(GOOD)); r = await B.ask('health_content', POST_IN);
  ok(r.status === 200 && B.calls.length === 2 && B.calls[1].body.max_tokens === 1200 + 2048 && B.logged[0].output_tokens === 240, 'cut-off answer ⇒ one retry with a doubled cap; both attempts metered');
  // حروفٌ من لغةٍ أخرى بالمتن ⇒ إعادةُ كتابةٍ واحدة ثم رفض
  B = boot(src, BOTH, (u, b, n) => n === 1 ? claude('المعالجة اللبية 牙科 مهمة.') : claude(GOOD)); r = await B.ask('health_content', POST_IN);
  ok(r.status === 200 && B.calls.length === 2 && /حروفاً من لغةٍ أخرى \(牙 科\)/.test(B.calls[1].body.messages[0].content) && r.body.text === GOOD, 'foreign letters ⇒ one rewrite naming them');
  B = boot(src, BOTH, () => claude('المعالجة اللبية 牙科 مهمة.')); r = await B.ask('health_content', POST_IN);
  ok(r.status === 422 && r.body.error === 'ai_bad_output' && B.calls.length === 2, 'still foreign ⇒ refused, never shown');
  B = boot(src, BOTH, () => claude('**مرحباً {الاسم}**\nنعتذر عن تأجيل موعدك.')); r = await B.ask('whatsapp_draft', { intent: 'اعتذار عن تأجيل', placeholders: [] });
  ok(r.status === 200 && r.body.text === 'مرحباً {الاسم}\nنعتذر عن تأجيل موعدك.', 'patient message: stars removed, placeholder kept');
  B = boot(src, BOTH, (u, b, n) => n === 1 ? claude('مرحباً {الاسم}\nنعتذر 牙. واتساب: {clinic_phone}') : claude('مرحباً {الاسم}\nللاستفسار عبر واتساب: {{clinic_phone}}')); r = await B.ask('whatsapp_draft', { intent: 'اعتذار', placeholders: ['{clinic_phone}'] });
  ok(r.status === 200 && r.body.text === 'مرحباً {الاسم}\nللاستفسار عبر واتساب: {clinic_phone}', 'a rewritten message has its placeholders tidied again ⇒ ' + JSON.stringify(r.body));
  B = boot(src, BOTH, () => claude(GOOD + '\n#صحة_الفم #dentalcare')); r = await B.ask('health_content', Object.assign({}, POST_IN, { platform: 'واتساب حالة' }));
  ok(r.status === 200 && r.body.text === GOOD, 'whatsapp status through the function: the platform reaches the tag cap');
  // ── رسائل المريض (بلاغ المالك 30/12/2026): التواصل دائماً · بلا عاطفة · اسم العيادة توقيعاً بآخر سطر (31/12/2026) ──
  const MSG_IN = { intent: 'لم يحضر موعد امس', clinic_name: 'عيادة د. ايهم غنيم', placeholders: ['{clinic_phone}', '{booking_link}'] };
  const MSG_OK = 'مرحباً {الاسم}\nلم تحضروا إلى موعدكم يوم أمس.\nلتحديد موعد جديد يمكنكم مراسلتنا عبر واتساب على {clinic_phone} أو الحجز من الرابط:\n{booking_link}\nعيادة د. ايهم غنيم';
  const OWNER_MSG2 = 'مرحباً {الاسم}\nنود إعلامكم من عيادة د. ايهم غنيم بأنكم لم تحضروا موعدكم بتاريخ 29-12، ويسعدنا تحديد موعد جديد يناسبكم.\nللتواصل معنا عبر واتساب: {clinic_phone}\nولحجز موعد جديد:\n{booking_link}';
  const OWNER_MSG = 'مرحباً {الاسم}\nافتقدناكم في موعد الأمس، ونأمل أن تكونوا بخير. يسعدنا ترتيب موعد جديد يناسبكم، ويمكنكم حجزه عبر الرابط التالي:\n{booking_link}\nمع أطيب التمنيات،\nعيادة د. ايهم غنيم';
  B = boot(src, BOTH, () => claude(MSG_OK)); r = await B.ask('whatsapp_draft', MSG_IN);
  ok(r.status === 200 && r.body.text === MSG_OK && B.calls.length === 1, 'a message that follows the rules passes untouched, one call');
  const sys = B.calls[0].body.system;
  ok(/قواعد رسائل المرضى/.test(sys) && /ما فعله المريض يبقى فعل المريض/.test(sys) && /لا بأن العيادة لم تتمكن من استقباله ولا بأنها افتقدته/.test(sys), 'prompt: the fact keeps its doer');
  ok(/مقروناً بكلمة «واتساب»/.test(sys) && /وإن توفّر الاثنان فاذكرهما معاً/.test(sys) && /لا يُحسبان من الحدّ الأقصى/.test(sys), 'prompt: phone by WhatsApp and the booking link, both, every message');
  ok(/وحده في السطر الأخير من الرسالة/.test(sys) && /لا مع التحية ولا داخل جملة/.test(sys) && /يُمنع التمهيد بمثل «نود إعلامكم»/.test(sys) && /ثم سطر التواصل، ثم توقيع العيادة/.test(sys) && !/دافئ/.test(sys), 'prompt: the clinic signs on the last line, straight to the point, no «warm» tone');
  ok(/لا قالب محفوظ: صُغ كل رسالة بعبارتك/.test(sys), 'prompt: no stored template');
  B = boot(src, BOTH, (u, b, n) => n === 1 ? claude(OWNER_MSG) : claude(MSG_OK)); r = await B.ask('whatsapp_draft', MSG_IN);
  const note = (B.calls[1] || { body: { messages: [{ content: '' }] } }).body.messages[0].content;
  ok(r.status === 200 && B.calls.length === 2 && r.body.text === MSG_OK, "the owner's message is rewritten once");
  ok(/لم يُذكر رقم العيادة \{clinic_phone\}/.test(note) && /تعبير عاطفي/.test(note) && !/السطر الأخير|داخل النص/.test(note.split('تنبيه')[1]) && !/رابط الحجز/.test(note.split('تنبيه')[1]), 'the rewrite names exactly what was wrong (phone, emotion), not the link or the signature it had');
  B = boot(src, BOTH, () => claude(OWNER_MSG)); r = await B.ask('whatsapp_draft', MSG_IN);
  ok(r.status === 422 && r.body.error === 'ai_bad_output' && B.calls.length === 2, 'the clinic number still missing after the rewrite ⇒ never shown');
  B = boot(src, BOTH, () => claude(MSG_OK.replace('عبر واتساب على ', 'على الرقم '))); r = await B.ask('whatsapp_draft', MSG_IN);
  ok(r.status === 422 && /«واتساب»/.test(B.calls[1].body.messages[0].content), 'the number without the word WhatsApp is not enough');
  B = boot(src, BOTH, () => claude(MSG_OK.replace('\n{booking_link}\n', '\n'))); r = await B.ask('whatsapp_draft', MSG_IN);
  ok(r.status === 422 && /رابط الحجز \{booking_link\}/.test(B.calls[1].body.messages[0].content), 'a missing booking link is named and blocks too');
  const SIGN = '\nعيادة د. ايهم غنيم', BARE = MSG_OK.slice(0, -SIGN.length);
  B = boot(src, BOTH, () => claude(BARE + '\n')); r = await B.ask('whatsapp_draft', MSG_IN);
  ok(r.status === 200 && B.calls.length === 1 && r.body.text === MSG_OK, 'no signature ⇒ added on the last line, no second call');
  B = boot(src, BOTH, () => claude(BARE)); r = await B.ask('whatsapp_draft', Object.assign({}, MSG_IN, { placeholders: MSG_IN.placeholders.concat(['{clinic_name}']) }));
  ok(r.body.text === BARE + '\n{clinic_name}' && B.calls.length === 1, 'the signature uses the placeholder when the page offers it');
  B = boot(src, BOTH, () => claude(BARE + '\n{clinic_name}')); r = await B.ask('whatsapp_draft', Object.assign({}, MSG_IN, { placeholders: MSG_IN.placeholders.concat(['{clinic_name}']) }));
  ok(r.body.text === BARE + '\n{clinic_name}' && B.calls.length === 1, 'a signature written as the placeholder is not doubled');
  B = boot(src, BOTH, (u, b, n) => n === 1 ? claude(OWNER_MSG2) : claude(MSG_OK)); r = await B.ask('whatsapp_draft', MSG_IN);
  const note2 = ((B.calls[1] || { body: { messages: [{ content: '' }] } }).body.messages[0].content.split('تنبيه')[1]) || '';
  ok(r.status === 200 && B.calls.length === 2 && r.body.text === MSG_OK && /تمهيد مثل «نود إعلامكم»/.test(note2) && /اسم العيادة مذكور داخل النص/.test(note2) && !/لم يُذكر|السطر الأخير يجب/.test(note2), "the owner's second message (31/12) is rewritten, naming the preamble and the name inside the sentence");
  B = boot(src, BOTH, () => claude(OWNER_MSG2)); r = await B.ask('whatsapp_draft', MSG_IN);
  ok(r.status === 200 && B.calls.length === 2 && r.body.text === OWNER_MSG2 + SIGN, 'still so after the rewrite ⇒ it arrives, signed (a style point never blocks)');
  B = boot(src, BOTH, () => claude(MSG_OK.replace(SIGN, '\nمع تحيات عيادة د. ايهم غنيم'))); r = await B.ask('whatsapp_draft', MSG_IN);
  ok(B.calls.length === 2 && r.body.text.split('عيادة د. ايهم غنيم').length === 2, 'words around the signature: one rewrite asked, never signed twice');
  B = boot(src, BOTH, () => claude(MSG_OK.replace('لم تحضروا', 'نود إعلامكم أنكم لم تحضروا'))); r = await B.ask('whatsapp_draft', Object.assign({}, MSG_IN, { intent: 'نود إعلامكم أنكم لم تحضروا' }));
  ok(r.status === 200 && B.calls.length === 1, "a preamble the doctor himself wrote is the doctor's choice");
  B = boot(src, BOTH, () => claude(BARE)); r = await B.ask('whatsapp_draft', Object.assign({}, MSG_IN, { clinic_name: '' }));
  ok(r.status === 200 && B.calls.length === 1 && r.body.text === BARE, 'no clinic name on file ⇒ nothing signed');
  B = boot(src, BOTH, () => claude('مرحباً {الاسم}\nلم تحضروا إلى موعدكم يوم أمس.\nللحجز:\n{booking_link}\nعيادة د. ايهم غنيم')); r = await B.ask('whatsapp_draft', Object.assign({}, MSG_IN, { placeholders: ['{booking_link}'] }));
  ok(r.status === 200 && B.calls.length === 1, 'a clinic with no phone on file is not asked for one');
  B = boot(src, BOTH, () => claude('مرحباً {الاسم}\nلم تحضروا إلى موعدكم يوم أمس.\nعيادة د. ايهم غنيم')); r = await B.ask('whatsapp_draft', Object.assign({}, MSG_IN, { placeholders: [] }));
  ok(r.status === 200 && B.calls.length === 1, 'no contact means on file ⇒ nothing demanded');
  B = boot(src, BOTH, () => claude('مرحباً {الاسم}\nافتقدنا حضوركم.\nواتساب: {clinic_phone}\n{booking_link}\nعيادة د. ايهم غنيم')); r = await B.ask('whatsapp_draft', Object.assign({}, MSG_IN, { intent: 'قل له افتقدناك امس' }));
  ok(r.status === 200 && B.calls.length === 1, "a word the doctor himself wrote is the doctor's choice");
  B = boot(src, BOTH, () => claude(MSG_OK)); await B.ask('followup_message', { months_away: '8', clinic_name: MSG_IN.clinic_name, placeholders: MSG_IN.placeholders });
  ok(/قواعد رسائل المرضى/.test(B.calls[0].body.system) && /ثم توقيع العيادة/.test(B.calls[0].body.system) && !/دافئ/.test(B.calls[0].body.system), 'recall message: same rules');
  B = boot(src, BOTH, (u, b, n) => n === 1 ? claude(OWNER_MSG) : claude(MSG_OK)); r = await B.ask('patient_reply_draft', { question: 'هل الألم بعد القلع طبيعي؟', clinic_name: MSG_IN.clinic_name, placeholders: MSG_IN.placeholders });
  ok(/قواعد رسائل المرضى/.test(B.calls[0].body.system) && !/الدافئ/.test(B.calls[0].body.system) && B.calls.length === 2 && r.body.text === MSG_OK, 'reply to a patient: same rules, same check');
  ok(!/قواعد رسائل المرضى/.test(c0.body.system), 'the awareness post does not get the message rules');
  B = boot(src, BOTH, () => claude(GOOD)); r = await B.ask('health_content', POST_IN, 'bad');
  ok(r.status === 401 && !B.calls.length, 'no call before the caller is authenticated');
}

const base = fs.readFileSync(path.join(ROOT, FN), 'utf8');
const rep = (a, b) => s => s.split(a).join(b);
const MUTANTS = [
  ['Cloudflare first again', rep('const useCloudflare = !ANTHROPIC_API_KEY && !!(CF_ACCOUNT_ID && CF_AI_API_TOKEN);', 'const useCloudflare = !!(CF_ACCOUNT_ID && CF_AI_API_TOKEN);')],
  ['back to the old model', rep('const AI_MODEL = "claude-sonnet-5-6";', 'const AI_MODEL = "claude-haiku-4-5-20251001";')],
  ['no effort on Sonnet', rep('"claude-sonnet-5-6": { effort: true, headroom: 2048 },', '"claude-sonnet-5-6": { effort: false, headroom: 2048 },')],
  ['no room for thinking', rep('max_tokens: tokenCap + v.headroom,', 'max_tokens: tokenCap,')],
  ['thinking left on for the classifier', rep('"claude-haiku-5-5": { thinking: { type: "disabled" }, effort: true, headroom: 0 },', '"claude-haiku-5-5": { effort: true, headroom: 0 },')],
  ['classifier on the big model', rep('nl_analytics: "claude-haiku-5-5",', '')],
  ['all features at low effort', rep('postop_instructions: "medium",', '')],
  ['thinking block leaks into the text', rep('.filter((b: any) => b?.type === "text")\n      .map((b: any) => b.text)\n      .join("\\n")\n      .trim();\n    return { text, error: "" };\n  };\n\n  let aiText', '.map((b: any) => b.text || "x")\n      .join("\\n")\n      .trim();\n    return { text, error: "" };\n  };\n\n  let aiText')],
  ['no bare retry', rep('variants.push({ model: usedModel, extra: {}, headroom: mr ? BARE_HEADROOM : 0 });', '')],
  ['no legacy model', rep('if (usedModel !== AI_LEGACY_MODEL) variants.push({ model: AI_LEGACY_MODEL, extra: {}, headroom: 0 });', '')],
  ['logs the asked model, not the answering one', rep('      usedModel = v.model;\n', '')],
  ['credit error walks the fallbacks', rep('if (r.status === 400 && /credit balance/i.test(errTxt)) {', 'if (false) {')],
  ['rejected key retried', rep('if (r.status === 401 || r.status === 403) {', 'if (false) {')],
  ['overload not retried', rep('if ((r.status === 429 || r.status >= 500) && !waited) {', 'if (false) {')],
  ['overload retried forever', rep('          waited = true;\n', '')],
  ['truncated attempt not metered', rep('      usedModel = v.model;\n      usage.input_tokens += data?.usage?.input_tokens ?? 0;\n      usage.output_tokens += data?.usage?.output_tokens ?? 0;\n      if (data?.stop_reason === "max_tokens" && tokenCap === baseCap) {\n        console.warn("ai_truncated_retry", feature, tokenCap);\n        tokenCap = tokenCap * 2;\n        continue;\n      }', '      usedModel = v.model;\n      if (data?.stop_reason === "max_tokens" && tokenCap === baseCap) {\n        tokenCap = tokenCap * 2;\n        continue;\n      }\n      usage.input_tokens += data?.usage?.input_tokens ?? 0;\n      usage.output_tokens += data?.usage?.output_tokens ?? 0;')],
  ['hashtags not cleaned', rep('return feature === "health_content" ? tidyHashtags(x, hcPlatform, hcClinic) : x;', 'return x;')],
  ['platform cap lost', rep('hcPlatform = platform; hcClinic = clinicName;', 'hcClinic = clinicName;')],
  ['clinic name allowed in tags', rep('return !parts.some((w) => names.indexOf(w) > -1);', 'return true;')],
  ['foreign tag kept', rep('if (foreignLetters(t, "").length) return false;', '')],
  ['duplicate tags kept', rep('if (seen[k]) return false;', '')],
  ['a vowelled tag breaks at its first mark', rep('const OG_TAG = /#[\\p{L}\\p{M}\\p{N}_]+/gu;', 'const OG_TAG = /#[\\p{L}\\p{N}_]+/gu;')],
  ['no cap', rep('}).slice(0, cap);', '});')],
  ['generic words count as the name', rep('.filter((w) => w.length >= 3 && OG_NAME_STOP.indexOf(w) < 0);', '.filter((w) => w.length >= 3);')],
  ['foreign letters unchecked', rep('let alien = foreignLetters(aiText, userContent);', 'let alien: string[] = [];')],
  ['foreign text returned', rep('if (badOutput) return json(422, { error: "ai_bad_output" });', '')],
  ['input letters count as foreign', rep('return found.filter((c, i) => found.indexOf(c) === i && src.indexOf(c) < 0);', 'return found.filter((c, i) => found.indexOf(c) === i);')],
  ['markdown stars kept', rep('.replace(/\\*\\*/g, "")', '')],
  ['hashtag line eaten as a heading', rep('.replace(/^[ \\t]*#{1,6}[ \\t]+/gm, "")', '.replace(/^[ \\t]*#{1,6}[ \\t]*/gm, "")')],
  ['persian letters kept', rep('.replace(/\\u06A9/g, "ك").replace(/\\u06CC/g, "ي")', '')],
  ['language rules not sent', rep('(feature === "nl_analytics" ? "" : LANGUAGE_RULES)', '""')],
  ['language rules sent to the classifier', rep('(feature === "nl_analytics" ? "" : LANGUAGE_RULES)', 'LANGUAGE_RULES')],
  ['glossary not sent', rep(' + glossaryRules(feature) +\n', ' + "" +\n')],
  ['patients get the clinical word only', rep('aud === "patient" && plain ? plain', 'false ? plain')],
  ['doctors get the lay word', rep('aud === "patient" && plain ? plain', 'plain ? plain')],
  ['glossary sent to the financial digest', rep('if (!aud) return "";', '')],
  ['a term dropped', rep('  ["Dry socket", "التهاب السنخ الجاف", ""],\n', '')],
  ['an approved term reworded', rep('["Root canal treatment", "معالجة لبية", "معالجة العصب"]', '["Root canal treatment", "علاج الجذور", "علاج العصب"]')],
  ['glossary overrides the recorded name', rep('ولا يُبدَّل بلفظ المسرد', 'x')],
  ['closing names the dentist inside the clinic again', rep('ويُمنع أن تسبق الاسمَ عبارةٌ مثل «طبيب الأسنان في»', 'x')],
  ['no closing rule without a clinic name', rep('وإن لم يصلك اسم العيادة فالدعوة لمراجعة " +', 'x " +')],
  ['message rules not sent', rep('(hasFeature(PATIENT_MESSAGE_FEATURES, feature) ? PATIENT_MESSAGE_RULES : "")', '""')],
  ['message rules sent to every feature', rep('(hasFeature(PATIENT_MESSAGE_FEATURES, feature) ? PATIENT_MESSAGE_RULES : "")', 'PATIENT_MESSAGE_RULES')],
  ['recall message left out', rep('whatsapp_draft: true, followup_message: true, patient_reply_draft: true', 'whatsapp_draft: true, patient_reply_draft: true')],
  ['reply to a patient left out', rep('whatsapp_draft: true, followup_message: true, patient_reply_draft: true', 'whatsapp_draft: true, followup_message: true')],
  ['message check skipped', rep('if (first.hard.length || first.soft.length) {', 'if (false) {')],
  ['missing contact shown anyway', rep('if (again2.hard.length) { console.warn("patient_message_issues_final", feature, again2.hard.join(" | ")); badOutput = true; }', '')],
  ['phone not required', rep('if (t.indexOf("{clinic_phone}") < 0) hard.push', 'if (false) hard.push')],
  ['the word WhatsApp not required', rep('else if (!/واتس ?اب|whatsapp/i.test(t)) hard.push', 'else if (false) hard.push')],
  ['booking link not required', rep('if (has("{booking_link}") && t.indexOf("{booking_link}") < 0) hard.push', 'if (false) hard.push')],
  ['contact demanded when none is on file', rep('const has = (k: string) => allowed.indexOf(k) > -1;', 'const has = (k: string) => true;')],
  ['emotive wording passes', rep('if (m && ogNorm(input).indexOf(m[0]) < 0) soft.push', 'if (false) soft.push')],
  ["the doctor's own word is refused", rep('if (m && ogNorm(input).indexOf(m[0]) < 0) soft.push', 'if (m) soft.push')],
  ['a style point blocks the message', rep('if (again2.hard.length) { console.warn', 'if (again2.hard.length + again2.soft.length) { console.warn')],
  ['the rewrite hides what was wrong', rep('"\\n\\nتنبيه: رُفضت مسودةٌ سابقة للأسباب الآتية: " + named.join("؛ ") + ". " +', '"\\n\\nتنبيه: " +')],
  ['fact fidelity rule dropped', rep('ما فعله المريض يبقى فعل المريض', 'x')],
  ['both-together rule dropped', rep('وإن توفّر الاثنان فاذكرهما معاً', 'x')],
  ['not signed', rep('  if (!name || !lines.length || pmHas(lines[lines.length - 1], name)) return text;', '  return text;')],
  ['signed twice', rep('  if (!name || !lines.length || pmHas(lines[lines.length - 1], name)) return text;', '  if (!name) return text;')],
  ['the name inside a sentence passes', rep('if (lines.some((l) => pmHas(l, name))) soft.push', 'if (false) soft.push')],
  ['words around the signature pass', rep('if (last !== name) soft.push', 'if (false) soft.push')],
  ['the preamble passes', rep('if (pre && ogNorm(input).indexOf(pre[0]) < 0) soft.push', 'if (false) soft.push')],
  ["the doctor's own preamble is refused", rep('if (pre && ogNorm(input).indexOf(pre[0]) < 0) soft.push', 'if (pre) soft.push')],
  ['the placeholder not seen as the name', rep('.split("{clinic_name}").join(clinicName)', '')],
  ['signature rule dropped', rep('وحده في السطر الأخير من الرسالة', 'x')],
  ['straight-to-the-point rule dropped', rep('يُمنع التمهيد بمثل', 'x')],
  ['warm tone back', rep('بأسلوب مهني محترم يُقرأ', 'بأسلوب مهني دافئ يُقرأ')],
  ['template wording allowed', rep('لا قالب محفوظ: صُغ كل رسالة بعبارتك', 'x')],
  ['hashtag rule dropped from the prompt', rep('يُمنع وضعُ اسم العيادة أو الطبيب في وسم', 'x')],
  ['placeholder tidy skipped after the output guard', rep('if (msgPlaceholders) x = signMessage(tidyPlaceholders(x, msgPlaceholders), msgPlaceholders, msgClinic);', '')],
];
(async () => {
  if (typeof strip !== 'function') { console.log('❌ prove-ai-output: node lacks stripTypeScriptTypes (needs Node ≥ 22.13)'); process.exit(1); }
  await suite(base);
  const bp = pass, bf = fail;
  if (process.argv.includes('--self-test')) {
    let bit = 0;
    for (const [name, mut] of MUTANTS) {
      const src = mut(base);
      if (src === base) { console.log('MUTANT DID NOT APPLY: ' + name); continue; }
      pass = 0; fail = 0;
      const log = console.log; console.log = () => {};
      try { await suite(src); } catch (e) { fail++; }
      console.log = log;
      if (fail > 0) bit++; else console.log('MUTANT SURVIVED: ' + name);
    }
    const all = bit === MUTANTS.length;
    console.log((bf === 0 && all ? '✅' : '❌') + ' prove-ai-output: ' + bp + '/' + (bp + bf) + ' · mutants ' + bit + '/' + MUTANTS.length);
    process.exit(bf === 0 && all ? 0 : 1);
  }
  console.log((fail === 0 ? '✅' : '❌') + ' prove-ai-output: ' + pass + '/' + (pass + fail));
  process.exit(fail === 0 ? 0 : 1);
})();
