/* v913 — مثبتُ بوابة تسجيل الدخول (M255 + Edge Function auth-login + auth.html) — مستقل، على الملفات الحيّة.
   قرار المالك (11 كانون الأول 2026): مربعُ Cloudflare كان يرفض دخولَه هو (سجلُّ M242)، فالدخول يمرّ بدالة الخادم
   بقفل المحاولات الخاطئة، والمربعُ يبقى احتياطاً فقط. حمايةُ الكابتشا العامة بـSupabase تبقى مفعّلة.
   (١) القاعدة: الدالةُ لمفتاح الخدمة وحده · الجدولُ بلا صلاحيةٍ ولا سياسة ومحروس · القفلُ قبل كلمة المرور · الحسابُ
       المجهول يكلّف bcrypt مثل المعروف · محاولةٌ واحدة للحساب بالمرة (busy) · الحدود (10 · 15د→24س · 30 · 100) ·
       اختبارُ السلوك (scripts/login-gate-db.sql) بعدّه الكامل ويحمّر على النتيجة الفارغة · مسجَّلة بالـbootstrap.
   (٢) الدالةُ الطرفية تُشغَّل فعلاً (أنواعُ TS مُجرَّدة بـNode): عنوانُ الطالب من ترويسة المنصة لا مما يكتبه العميل ·
       IPv6 بالبادئة /64 · مدخلٌ تالف لا يلمس القاعدة · كلُّ نتيجةٍ غير «ok» بلا رابط دخول · «ok» ⇒ رابطٌ لبريد الصف
       المطابِق (لا بريد الجسم) ويُعاد hashed_token وحده · حسابٌ اختفى بين الخطوتين ⇒ لا رمز، والبديلُ غير المؤكَّد
       يُزال · عطلُ القاعدة أو الرابط ⇒ 5xx (الصفحة تعود للمربع) · المفتاحُ من البيئة · لا تسجيلَ لشيء · verify_jwt
       مصرَّحٌ false والنشرُ مضاف.
   (٣) الصفحة تُشغَّل فعلاً (jsdom): نجاحٌ بلا مربع وبلا مسار كلمة المرور المباشر · خطأ/قفل/انشغال/موقوف/غير مؤكَّد
       برسائلها وبلا مسارٍ احتياطي · دالةٌ لا تُجيب (خطأ · مهلة · unsupported · رمزٌ رُفض) ⇒ المربعُ ثم المسار
       القديم بتوكنه، وتبقى الصفحةُ عليه · بلا توكن لا يُرسل شيء · لكل رسالةٍ ترجمتها.
   v971 — صفحةُ الدخول لا تنتظر جلسةً قديمة مخزّنة (بلاغ المالك 12 كانون الأول 2026: ضغطةُ «دخول» بلا أثرٍ حتى ينتهي
       تجديدُ جلسةٍ منتهية، ثم دخولٌ «لحاله»): الزرُّ يُقفل فورَ الضغط وضغطةٌ ثانية لا تبدأ دخولاً ثانياً · نداءا
       الدخول مباشران بمفتاح النشر لا عبر العميل · مهلةُ الدالة تُلغي الطلبَ فعلاً · إن نجح الدخول والعميلُ لم يُنهِ
       تجهيزَ جلسته يُفتح التطبيق فوراً بلا فحوص هذه الصفحة (بوّاباتُ الصفحة التالية تفحص).
   --self-test: طفراتٌ لا بدّ أن تحمّر. */
'use strict';
const fs = require('fs'), vm = require('vm'), path = require('path');
const { stripTypeScriptTypes } = require('node:module');
let JSDOM, VirtualConsole;
try { ({ JSDOM, VirtualConsole } = require('jsdom')); } catch (e) { console.log('⏭ prove-login-gate: jsdom غير متاح — تخطٍّ'); process.exit(0); }
const ROOT = path.join(__dirname, '..');
const read = f => fs.readFileSync(path.join(ROOT, f), 'utf8');
let pass = 0, fail = 0;
const ok = (c, m) => { if (c) pass++; else { fail++; console.log('FAIL', m); } };
const tick = ms => new Promise(r => setTimeout(r, ms || 0));
const AR = /[؀-ۿ]/;
const MIG = 'migrations/255_login_gate.sql', FN = 'supabase/functions/auth-login/index.ts', DBT = 'scripts/login-gate-db.sql';
const FILES = [MIG, FN, DBT, 'auth.html', 'i18n-en.js', 'supabase/config.toml', '.github/workflows/edge-deploy.yml', 'scripts/db-bootstrap.py'];
const base = {}; FILES.forEach(f => { base[f] = read(f); });

/* جسمُ دالّةٍ من موضع بدايتها حتى قوسها المطابق (يتخطّى النصوص والتعليقات). */
function block(src, head) {
  const s = src.indexOf(head); if (s < 0) return null;
  let i = src.indexOf('{', s + head.length - 1), d = 0;
  for (; i < src.length; i++) {
    const c = src[i], n = src[i + 1];
    if (c === '/' && n === '/') { i = src.indexOf('\n', i); continue; }
    if (c === '/' && n === '*') { i = src.indexOf('*/', i) + 1; continue; }
    if (c === "'" || c === '"' || c === '`') { for (i++; src[i] !== c; i++) if (src[i] === '\\') i++; continue; }
    if (c === '{') d++;
    if (c === '}' && --d === 0) return src.slice(s, i + 1);
  }
  return null;
}

/* ── (٢) تشغيل الدالة الطرفية ── */
async function runEdge(src, o) {
  o = o || {};
  const calls = { rpc: [], link: [], del: [], keys: [], logs: 0 };
  let handler = null;
  const js = stripTypeScriptTypes(src.replace(/^import \{ createClient \} from "[^"]+";$/m, ''));
  const env = o.env || { SUPABASE_URL: 'https://x.supabase.co', SUPABASE_SERVICE_ROLE_KEY: 'svc' };
  const quiet = () => { calls.logs++; };
  const ctx = {
    console: { log: quiet, warn: quiet, error: quiet, info: quiet, debug: quiet }, JSON, Array, String, Object, Number, Math, Promise, Response, Headers, RegExp,
    Deno: { serve: h => { handler = h; }, env: { get: k => env[k] } },
    createClient: (u, k) => { calls.keys.push(k); return {
      rpc: async (n, a) => { calls.rpc.push([n, a]); return o.rpc ? o.rpc(n, a) : { data: { status: 'invalid' }, error: null }; },
      auth: { admin: {
        generateLink: async p => { calls.link.push(p); return o.link ? o.link(p) : { data: { user: { id: 'U1', email_confirmed_at: 'x' }, properties: { hashed_token: 'HASH', verification_type: 'magiclink', action_link: 'https://x/verify?token=SECRET' } }, error: null }; },
        deleteUser: async id => { calls.del.push(id); return { data: {}, error: null }; }
      } }
    }; }
  };
  vm.createContext(ctx);
  vm.runInContext(js, ctx);
  const method = o.method || 'POST';
  const headers = Object.assign({ 'content-type': 'application/json' }, o.headers || {});
  const req = new Request('https://x/functions/v1/auth-login', { method, headers, body: method === 'POST' ? (o.raw != null ? o.raw : JSON.stringify(o.body || {})) : undefined });
  const res = await handler(req);
  let out = null; try { out = await res.json(); } catch (e) { out = null; }
  return { res, out, calls };
}

/* ── (٣) تشغيل صفحة الدخول ── */
function mkPage(F, o) {
  o = o || {};
  const A = F['auth.html'];
  const S = { invoke: [], verify: [], pw: [], msgs: [], ts: [], resets: 0, rpc: [], heads: [], nav: [], admin: 0, gate: 0, viaClient: 0, aborted: 0 };
  const vc = new VirtualConsole();
  vc.on('jsdomError', e => { if (/navigation/i.test(String(e && e.message))) S.nav.push(1); });
  const dom = new JSDOM('<!doctype html><html><body><form id="loginForm"><input id="loginEmail" value="' + (o.input || 'Doc@X.sy') + '"><input id="loginPass" value="pw-1"><div id="ts-login"></div><button id="loginBtn">دخول</button></form><div id="msg"></div></body></html>',
    { url: 'https://www.sydent.app/auth.html', runScripts: 'outside-only', pretendToBeVisual: true, virtualConsole: vc });
  const w = dom.window, d = w.document;
  const answers = (o.answers || []).slice(), verifySeq = (o.verifySeq || []).slice();
  const reply = (status, body) => Promise.resolve({ ok: status >= 200 && status < 300, status, json: () => (body === undefined ? Promise.reject(new Error('not json')) : Promise.resolve(body)) });
  const hang = init => new Promise((res, rej) => { if (init && init.signal) init.signal.addEventListener('abort', () => { S.aborted++; rej(new Error('aborted')); }); });
  // الشبكة: النداءان المباشران (resolve_login_email · auth-login) — بلا عميل Supabase
  w.fetch = (url, init) => {
    init = init || {};
    S.heads.push([String(url), init.method, init.headers || {}]);
    if (String(url) === 'https://x.supabase.co/rest/v1/rpc/resolve_login_email') {
      S.rpc.push(['resolve_login_email', JSON.parse(init.body)]);
      if (o.resolve === 'throw') return Promise.reject(new Error('net'));
      if (o.resolve === 'hang') return hang(init);
      return reply(200, o.resolve === undefined ? 'doc@x.sy' : o.resolve);
    }
    if (String(url) === 'https://x.supabase.co/functions/v1/auth-login') {
      S.invoke.push(['auth-login', { body: JSON.parse(init.body) }]);
      const a = answers.length ? answers.shift() : { data: { status: 'invalid' }, error: null };
      if (a === 'hang') return hang(init);
      if (a === 'throw') return Promise.reject(new Error('net'));
      if (a === 'html') return reply(502, undefined);
      if (a === 'fault-invalid') return reply(500, { status: 'invalid' });
      return a.error ? reply(500, { status: 'error', reason: 'server' }) : reply(200, a.data);
    }
    return Promise.reject(new Error('unexpected url ' + url));
  };
  w.sb = {
    supabaseUrl: 'https://x.supabase.co', supabaseKey: 'sb_publishable_TEST',
    rpc: () => { S.viaClient++; return new Promise(() => {}); },
    functions: { invoke: () => { S.viaClient++; return new Promise(() => {}); } },
    auth: {
      getSession: () => (o.settled === false ? new Promise(() => {}) : Promise.resolve({ data: { session: null }, error: null })),
      verifyOtp: p => { S.verify.push(p); const vs = verifySeq.length ? verifySeq.shift() : o.verify; if (vs === 'throw') return Promise.reject(new TypeError('Failed to fetch')); return Promise.resolve(vs || { data: { user: { id: 'U1' }, session: { access_token: 'a' } }, error: null }); },
      signInWithPassword: p => { S.pw.push(p); return Promise.resolve(o.direct || { data: { user: { id: 'U1' } }, error: null }); },
      signOut: () => Promise.resolve({})
    },
    from: () => ({ select: () => ({ eq: () => ({ maybeSingle: () => Promise.resolve({ data: { status: 'accepted' } }) }) }) })
  };
  w.SyDentAuth = { isPlatformAdmin: () => { S.admin++; return o.adminHang ? new Promise(() => {}) : o.adminDelay ? new Promise(r => setTimeout(() => r({ isAdmin: false }), o.adminDelay)) : Promise.resolve({ isAdmin: false }); }, tenantGateStatus: () => { S.gate++; return o.gateHang ? new Promise(() => {}) : Promise.resolve({ status: o.status || 'accepted' }); } };
  w.showMsg = (t, type) => { S.msgs.push([t, type]); };
  w.hideMsg = () => {};
  w.requestTurnstile = (n, id) => { S.ts.push(n + ':' + id); };
  w.waitTurnstileToken = () => Promise.resolve(o.token === undefined ? 'TOK' : o.token);
  w.resetTurnstile = () => { S.resets++; };
  w.TS_PENDING_MSG = 'PENDING';
  w.tsPendingMsg = () => 'PENDING';
  const i = A.indexOf('var loginBoxOn = false;'), j = A.indexOf('async function doLogin(e) {');
  const pre = i > -1 && j > i ? A.slice(i, j) : '';
  const fn = block(A, 'async function doLogin(e) {') || '';
  w.eval((o.gateMs ? pre.split('var GATE_MS = 15000;').join('var GATE_MS = ' + o.gateMs + ';') : pre).split('var GATE_RETRY_MS = 800;').join('var GATE_RETRY_MS = 5;').split('var POST_MS = 6000;').join('var POST_MS = ' + (o.postMs || 6000) + ';').split(', 8000);').join(', ' + (o.resolveMs || 8000) + ');') + '\n' + fn.split('setTimeout(res, 1200)').join('setTimeout(res, 5)').split(', 8000);').join(', ' + (o.resolveMs || 8000) + ');'));
  // وعدٌ لا ينتهي (نداءٌ عالق) لا يُترك يُنهي العملية بصمت: كلُّ ضغطةٍ محدودةٌ بمهلة
  const submit = () => Promise.race([w.doLogin({ preventDefault() {} }), tick(o.limit || 2500)]);
  return { w, d, S, submit, found: !!pre && !!fn };
}
function engine(F) {
  const ctx = { window: { SyI18nPatterns: [] } }; vm.runInNewContext(F['i18n-en.js'], ctx);
  const D = ctx.window.SyI18nDict || {}, P = ctx.window.SyI18nPatterns || [];
  return raw => {   // مرآةُ ترتيب tr() بـtheme.js: القاموس · الأنماط · ثم اللبُّ العربي بعد بادئةٍ غير عربية
    const norm = raw.replace(/\s+/g, ' ').trim();
    if (D[norm] != null) return D[norm];
    for (const p of P) if (p[0].test(norm)) return norm.replace(p[0], p[1]);
    const m = norm.match(/^([^؀-ۿ]*?)([؀-ۿ][\s\S]*[؀-ۿ.)»؟:،]|[؀-ۿ])([^؀-ۿ]*)$/);
    if (m && D[m[2]] != null) return m[1] + D[m[2]] + m[3];
    for (const p of P) if (m && p[0].test(m[2])) return m[1] + m[2].replace(p[0], p[1]) + m[3];
    return null;
  };
}

async function suite(F) {
  const M = F[MIG], E = F[FN];

  /* ── (١) القاعدة ── */
  ok(/REVOKE ALL ON FUNCTION public\.auth_login_check\(text, text, text\) FROM PUBLIC, anon, authenticated;/.test(M), '(١) the check is revoked from PUBLIC, anon and authenticated');
  ok(/GRANT EXECUTE ON FUNCTION public\.auth_login_check\(text, text, text\) TO service_role;/.test(M) && (M.match(/GRANT /g) || []).length === 1, '(١) …and granted to service_role only');
  ok(/ALTER TABLE public\.auth_login_attempts ENABLE ROW LEVEL SECURITY;/.test(M) && /REVOKE ALL ON public\.auth_login_attempts FROM PUBLIC, anon, authenticated;/.test(M) && !/CREATE POLICY/i.test(M), '(١) the counters table: RLS on, no policy, no API privilege');
  ok(/SELECT public\._sub_guard_table\('public\.auth_login_attempts'\);/.test(M), '(١) the table is under the subscription guard (V10)');
  ok(/SECURITY DEFINER\s+SET search_path TO ''/.test(M), '(١) definer function with an empty search_path');
  const lockRe = /\n  IF v_until IS NOT NULL THEN\n(?:    [^\n]*\n)+?    RETURN jsonb_build_object\('status', 'locked', 'retry_after', ceil\(extract\(epoch FROM v_until - v_now\)\)::int\);\n  END IF;\n\n  -- 5\) the password/;
  const lockM = lockRe.exec(M), iLock = lockM ? lockM.index : -1;
  const iCrypt = M.indexOf('v_ok := (extensions.crypt(p_password, v_hash) = v_hash);');
  const iAddr = M.indexOf('-- 1) a blocked address stops here'), iRow = M.indexOf('FOR UPDATE NOWAIT');
  ok(iAddr > 0 && iRow > iAddr && iLock > iRow && iCrypt > iLock, '(١) order: blocked address → one attempt per account → locks → only then the password');
  ok(/WHERE a\.key = k_i;\n  IF v_until IS NOT NULL AND v_until > v_now THEN\n    RETURN jsonb_build_object\('status', 'locked'/.test(M), '(١) a blocked address is answered before any row lock or bcrypt');
  ok(/EXCEPTION WHEN lock_not_available THEN\s+RETURN jsonb_build_object\('status', 'busy'\);/.test(M), '(١) a second attempt on the same account at the same time answers «busy»');
  ok(/ELSE\s+PERFORM extensions\.crypt\(p_password, c_dummy\);\s+v_ok := false;/.test(M) && /c_dummy\s+constant text := '\$2a\$10\$[.\/A-Za-z0-9]{53}';/.test(M), '(١) an unknown account costs one bcrypt (cost 10) and is never «ok»');
  ok(/IF v_hash !~ '\^\\\$2\[aby\]\\\$' THEN\s+RETURN jsonb_build_object\('status', 'unsupported'\);/.test(M), '(١) a hash that is not bcrypt is handed back to the old path');
  ok(/c_pair_max\s+constant integer\s+:= 10;/.test(M) && /c_pair_lock\s+constant interval := interval '15 minutes';/.test(M) && /c_pair_cap\s+constant interval := interval '24 hours';/.test(M)
    && /c_acct_max\s+constant integer\s+:= 30;/.test(M) && /c_ip_max\s+constant integer\s+:= 100;/.test(M), '(١) limits: 10 in a row → 15 min (≤ 24 h) · 30 an hour per account · 100 an hour per address');
  const iBan = M.indexOf("RETURN jsonb_build_object('status', 'banned');"), iUnc = M.indexOf("RETURN jsonb_build_object('status', 'unconfirmed');"), iOk = M.indexOf("RETURN jsonb_build_object('status', 'ok', 'user_id', v_id, 'email', v_email);");
  ok(iCrypt > 0 && iBan > iCrypt && iUnc > iBan && iOk > iUnc, '(١) «banned» / «unconfirmed» are answered only after a correct password, before «ok»');
  ok(/u\.deleted_at IS NULL\s+AND NOT coalesce\(u\.is_sso_user, false\) AND NOT coalesce\(u\.is_anonymous, false\)/.test(M), '(١) deleted, SSO and anonymous users are never matched');
  ok(/'migrations\/254_[^']+',[^\n]*\n\s+'migrations\/255_login_gate\.sql',/.test(F['scripts/db-bootstrap.py']), '(١) registered in db-bootstrap right after 254');
  const T = F[DBT];
  ok((T.match(/^insert into _r select pg_temp\.t\(/gm) || []).length === 47 && /IF r IS NULL OR n <> 47 OR bad > 0 THEN RAISE EXCEPTION/.test(T) && /\nROLLBACK;\n$/.test(T) && /empty local database only/.test(T), '(١) the behaviour test: 47 checks, fails on an empty or short report, rolls back, empty database only');

  /* ── (٢) الدالة الطرفية ── */
  {
    const g = await runEdge(E, { method: 'GET', headers: { 'cf-connecting-ip': '203.0.113.7', 'x-real-ip': '10.0.0.1', 'x-forwarded-for': '1.2.3.4, 203.0.113.7' } });
    ok(g.res.status === 200 && g.out.via === 'cf' && g.out.ip === '203.0.113.7' && g.calls.rpc.length === 0, '(٢) the caller address is the platform header, not what the client wrote in x-forwarded-for');
    const g2 = await runEdge(E, { method: 'GET', headers: { 'x-real-ip': '198.51.100.9', 'x-forwarded-for': '1.2.3.4' } });
    ok(g2.out.via === 'real' && g2.out.ip === '198.51.100.9', '(٢) without it: x-real-ip before x-forwarded-for');
    const g3 = await runEdge(E, { method: 'GET', headers: { 'cf-connecting-ip': '2001:DB8:AB:CD:1:2:3:4' } });
    const g4 = await runEdge(E, { method: 'GET', headers: { 'cf-connecting-ip': '2001:db8:ab:cd::9' } });
    ok(g3.out.ip === '2001:db8:ab:cd::/64' && g4.out.ip === g3.out.ip, '(٢) IPv6 is counted by its /64, got ' + g3.out.ip + ' · ' + g4.out.ip);
    const g5 = await runEdge(E, { method: 'GET', headers: { 'cf-connecting-ip': '::ffff:192.0.2.5' } });
    const g6 = await runEdge(E, { method: 'GET', headers: { 'cf-connecting-ip': 'x"; drop', 'x-forwarded-for': '<script>' } });
    ok(g5.out.ip === '192.0.2.5' && g6.out.via === 'none' && g6.out.ip === '', '(٢) a mapped IPv4 is the IPv4; a header that is not an address is ignored');
  }
  {
    const a = await runEdge(E, { body: { email: 'doc@x.sy', password: '' } });
    const b = await runEdge(E, { body: { email: 'doc@x.sy', password: 'x'.repeat(257) } });
    const c = await runEdge(E, { body: { email: 'not-an-email', password: 'pw' } });
    const d = await runEdge(E, { body: { email: { $ne: 1 }, password: ['pw'] } });
    ok([a, b, c, d].every(r => r.res.status === 200 && r.out.status === 'invalid' && r.calls.rpc.length === 0 && r.calls.link.length === 0), '(٢) empty/oversized/ill-typed input is «invalid» without touching the database');
    const e = await runEdge(E, { raw: '{oops' });
    const f = await runEdge(E, { method: 'PUT' });
    ok(e.res.status === 400 && f.res.status === 405 && e.calls.rpc.length === 0, '(٢) a broken body is 400, another method 405');
  }
  {
    const r = await runEdge(E, { body: { email: '  Doc@X.sy ', password: 'pw' }, headers: { 'cf-connecting-ip': '203.0.113.7', 'x-forwarded-for': '9.9.9.9' } });
    ok(r.calls.rpc.length === 1 && r.calls.rpc[0][0] === 'auth_login_check' && JSON.stringify(r.calls.rpc[0][1]) === JSON.stringify({ p_email: 'doc@x.sy', p_password: 'pw', p_ip: '203.0.113.7' }), '(٢) one check, with the trimmed email and the platform address, got ' + JSON.stringify(r.calls.rpc));
    ok(r.out.status === 'invalid' && r.calls.link.length === 0 && r.calls.keys.join() === 'svc', '(٢) a wrong password: no sign-in link; the key comes from the environment');
    for (const st of ['busy', 'banned', 'unconfirmed', 'unsupported']) {
      const x = await runEdge(E, { body: { email: 'doc@x.sy', password: 'pw' }, rpc: () => ({ data: { status: st, user_id: 'U1', email: 'doc@x.sy' }, error: null }) });
      ok(x.res.status === 200 && JSON.stringify(x.out) === JSON.stringify({ status: st }) && x.calls.link.length === 0, '(٢) «' + st + '» is passed on bare, with no sign-in link');
    }
    const l = await runEdge(E, { body: { email: 'doc@x.sy', password: 'pw' }, rpc: () => ({ data: { status: 'locked', retry_after: 900 }, error: null }) });
    const l2 = await runEdge(E, { body: { email: 'doc@x.sy', password: 'pw' }, rpc: () => ({ data: { status: 'locked', retry_after: 9e9 }, error: null }) });
    ok(JSON.stringify(l.out) === JSON.stringify({ status: 'locked', retry_after: 900 }) && l2.out.retry_after === 86400 && l.calls.link.length === 0, '(٢) «locked» carries the wait (capped at a day) and no link');
  }
  {
    const okRpc = () => ({ data: { status: 'ok', user_id: 'U1', email: 'doc@x.sy' }, error: null });
    const r = await runEdge(E, { body: { email: 'typed@x.sy', password: 'pw' }, rpc: okRpc });
    ok(r.calls.link.length === 1 && JSON.stringify(r.calls.link[0]) === JSON.stringify({ type: 'magiclink', email: 'doc@x.sy' }), '(٢) a correct password: one admin link, for the email of the matched row (not the one typed)');
    ok(r.res.status === 200 && JSON.stringify(r.out) === JSON.stringify({ status: 'ok', token_hash: 'HASH', type: 'magiclink' }), '(٢) …and only its hashed token goes back (no link, no user row), got ' + JSON.stringify(r.out));
    ok(r.res.headers.get('cache-control') === 'no-store' && r.calls.logs === 0, '(٢) the answer is not cached and nothing is logged');
    const gone = await runEdge(E, { body: { email: 'doc@x.sy', password: 'pw' }, rpc: okRpc, link: () => ({ data: { user: { id: 'NEW', email_confirmed_at: null, last_sign_in_at: null }, properties: { hashed_token: 'H2', verification_type: 'signup' } }, error: null }) });
    ok(gone.out.status === 'invalid' && !('token_hash' in gone.out) && gone.calls.del.join() === 'NEW', '(٢) the account vanished between the two steps: no token, and the stand-in Supabase created is removed');
    const other = await runEdge(E, { body: { email: 'doc@x.sy', password: 'pw' }, rpc: okRpc, link: () => ({ data: { user: { id: 'OTHER', email_confirmed_at: 'x', last_sign_in_at: 'y' }, properties: { hashed_token: 'H3', verification_type: 'magiclink' } }, error: null }) });
    ok(other.out.status === 'invalid' && !('token_hash' in other.out) && other.calls.del.length === 0, '(٢) a link for any other user id is refused, and a confirmed account is never removed');
    const kind = await runEdge(E, { body: { email: 'doc@x.sy', password: 'pw' }, rpc: okRpc, link: () => ({ data: { user: { id: 'U1', email_confirmed_at: 'x' }, properties: { hashed_token: 'H4', verification_type: 'signup' } }, error: null }) });
    ok(kind.out.status === 'invalid' && !('token_hash' in kind.out) && kind.calls.del.length === 0, '(٢) a link that is not a sign-in link is refused (the matched account itself is left alone)');
    const le = await runEdge(E, { body: { email: 'doc@x.sy', password: 'pw' }, rpc: okRpc, link: () => ({ data: null, error: { message: 'x' } }) });
    const re = await runEdge(E, { body: { email: 'doc@x.sy', password: 'pw' }, rpc: () => ({ data: null, error: { message: 'x' } }) });
    const odd = await runEdge(E, { body: { email: 'doc@x.sy', password: 'pw' }, rpc: () => ({ data: { status: 'weird' }, error: null }) });
    const noid = await runEdge(E, { body: { email: 'doc@x.sy', password: 'pw' }, rpc: () => ({ data: { status: 'ok' }, error: null }) });
    ok([le, re, odd, noid].every(x => x.res.status === 500 && x.out.status === 'error' && !('token_hash' in x.out)) && noid.calls.link.length === 0, '(٢) a database/link fault or an unknown answer is a 5xx without a token (the page falls back)');
    const cfg = await runEdge(E, { body: { email: 'doc@x.sy', password: 'pw' }, env: {} });
    ok(cfg.res.status === 500 && cfg.calls.rpc.length === 0, '(٢) no key in the environment ⇒ nothing is attempted');
  }
  ok(!/console\.(log|warn|error|info|debug)/.test(E) && !/SUPABASE_SERVICE_ROLE_KEY\s*=|sb_secret_|eyJ[A-Za-z0-9_-]{10,}/.test(E), '(٢) the source logs nothing and holds no key');
  ok(/\[functions\.auth-login\]\nverify_jwt = false/.test(F['supabase/config.toml']), '(٢) verify_jwt is declared false for auth-login');
  ok(/supabase functions deploy auth-login --project-ref "\$PROJECT_REF" --no-verify-jwt --use-api --yes/.test(F['.github/workflows/edge-deploy.yml']), '(٢) the deploy workflow publishes auth-login');

  /* ── (٣) الصفحة ── */
  const tr = engine(F);
  const said = S => (S.msgs[S.msgs.length - 1] || [''])[0];
  {
    const p = mkPage(F, { answers: [{ data: { status: 'ok', token_hash: 'HASH', type: 'magiclink' }, error: null }] });
    ok(p.found, '(٣) the sign-in code is found on the page');
    await p.submit();
    ok(p.S.invoke.length === 1 && p.S.invoke[0][0] === 'auth-login' && JSON.stringify(p.S.invoke[0][1]) === JSON.stringify({ body: { email: 'doc@x.sy', password: 'pw-1' } }), '(٣) the resolved email and the password go to auth-login, got ' + JSON.stringify(p.S.invoke));
    ok(p.S.verify.length === 1 && JSON.stringify(p.S.verify[0]) === JSON.stringify({ token_hash: 'HASH', type: 'magiclink' }), '(٣) the session comes from Supabase with the returned token');
    ok(p.S.pw.length === 0 && p.S.ts.length === 0 && p.S.resets === 0 && p.w.loginBoxOn === false, '(٣) a normal sign-in never draws the Cloudflare box nor uses the direct password path');
    ok(p.S.viaClient === 0 && p.S.heads.length === 2 && p.S.heads.every(h => h[1] === 'POST' && h[2].apikey === 'sb_publishable_TEST' && h[2].Authorization === 'Bearer sb_publishable_TEST' && h[2]['Content-Type'] === 'application/json'), 'v971: both sign-in calls go straight to the server with the publishable key — never through the Supabase client (which waits for an old session)');
    ok(p.S.rpc.length === 1 && JSON.stringify(p.S.rpc[0][1]) === JSON.stringify({ p_input: 'Doc@X.sy' }) && p.S.admin === 1 && p.S.gate === 1 && p.S.nav.length === 0, 'v971: a settled client keeps this page\'s own checks (admin · account state) before opening the app');
    ok(said(p.S).indexOf('✅') === 0 && p.S.msgs[p.S.msgs.length - 1][1] === 'success', '(٣) …and succeeds');
  }
  {
    const p = mkPage(F, { answers: [{ data: { status: 'invalid' }, error: null }] });
    await p.submit();
    ok(said(p.S) === '❌ البريد أو كلمة المرور غير صحيحة' && p.S.verify.length === 0 && p.S.pw.length === 0 && p.S.ts.length === 0, '(٣) a wrong password: the usual message, no fallback (a second guess through the box is not offered)');
    ok(!p.d.getElementById('loginBtn').disabled && p.d.getElementById('loginBtn').textContent === 'دخول' && p.S.resets === 0, '(٣) the button is freed; no box to refresh');
    ok(tr(said(p.S)) === '❌ Incorrect email or password', '(٣) translated');
  }
  for (const [sec, words, en] of [[900, '15 دقيقة', '15 minutes'], [60, 'دقيقة واحدة', '1 minute'], [61, 'دقيقتين', '2 minutes'], [300, '5 دقائق', '5 minutes'], [3600, 'ساعة واحدة', '1 hour'], [3601, 'ساعتين', '2 hours'], [86400, '24 ساعة', '24 hours'], [18000, '5 ساعات', '5 hours']]) {
    const p = mkPage(F, { answers: [{ data: { status: 'locked', retry_after: sec }, error: null }] });
    await p.submit();
    ok(said(p.S) === '❌ محاولات خاطئة كثيرة. أعد المحاولة بعد ' + words && p.S.pw.length === 0 && p.S.ts.length === 0 && p.S.verify.length === 0, '(٣) locked ' + sec + 's ⇒ «' + words + '», no fallback, got «' + said(p.S) + '»');
    const t = tr(said(p.S));
    ok(t === '❌ Too many wrong attempts. Try again in ' + en && !AR.test(t), '(٣) …in English: ' + t);
  }
  {
    const p = mkPage(F, { answers: [{ data: { status: 'busy' }, error: null }, { data: { status: 'ok', token_hash: 'H', type: 'magiclink' }, error: null }] });
    await p.submit();
    ok(p.S.invoke.length === 2 && p.S.verify.length === 1 && p.S.ts.length === 0, '(٣) «busy» is tried once more after a moment');
    const q = mkPage(F, { answers: [{ data: { status: 'busy' }, error: null }, { data: { status: 'busy' }, error: null }] });
    await q.submit();
    const t = tr(said(q.S));
    ok(q.S.invoke.length === 2 && said(q.S) === '❌ يجري التحقق من محاولة دخول أخرى لهذا الحساب. أعد المحاولة بعد لحظات' && q.S.pw.length === 0 && q.S.ts.length === 0 && t && !AR.test(t), '(٣) still busy ⇒ its own message (translated), no fallback');
  }
  {
    const b = mkPage(F, { answers: [{ data: { status: 'banned' }, error: null }] }); await b.submit();
    const u = mkPage(F, { answers: [{ data: { status: 'unconfirmed' }, error: null }] }); await u.submit();
    ok(said(b.S) === '❌ هذا الحساب موقوف. تواصل مع الدعم لإعادة التفعيل' && said(u.S) === '❌ البريد غير مؤكَّد بعد. تحقّق من بريدك أو تواصل مع الدعم' && b.S.pw.length + u.S.pw.length + b.S.ts.length + u.S.ts.length === 0, '(٣) banned / unconfirmed keep their messages, no fallback');
  }
  for (const [name, o] of [
    ['an error answer', { answers: [{ data: null, error: { message: 'boom' } }] }],
    ['a request that fails twice', { answers: ['throw', 'throw'] }],
    ['no answer in time, twice', { answers: ['hang', 'hang'], gateMs: 30 }],
    ['«unsupported»', { answers: [{ data: { status: 'unsupported' }, error: null }] }],
    ['an answer without a status', { answers: [{ data: { hello: 1 }, error: null }] }],
    ['«ok» without a token', { answers: [{ data: { status: 'ok' }, error: null }] }],
    ['a token Supabase refuses', { answers: [{ data: { status: 'ok', token_hash: 'H', type: 'magiclink' }, error: null }], verify: { data: { user: null, session: null }, error: { message: 'expired' } } }]
  ]) {
    const p = mkPage(F, o);
    await Promise.race([p.submit(), tick(1500)]);
    ok(p.S.ts.join() === 'login:ts-login' && p.S.pw.length === 1 && p.S.pw[0].options.captchaToken === 'TOK' && p.S.pw[0].email === 'doc@x.sy' && p.w.loginBoxOn === true, '(٣) ' + name + ' ⇒ the box is drawn and sign-in goes the old way with its token');
    ok(said(p.S).indexOf('✅') === 0, '(٣) ' + name + ' ⇒ and still signs in');
  }
  {
    const p = mkPage(F, { answers: [{ data: null, error: { message: 'boom' } }], token: '' });
    await p.submit();
    ok(p.S.pw.length === 0 && said(p.S) === '❌ PENDING' && p.S.resets === 0 && !p.d.getElementById('loginBtn').disabled, '(٣) fallback without a finished check: nothing is sent, the person is told to finish the box');
    p.w.waitTurnstileToken = () => Promise.resolve('TOK2');
    await p.submit();
    ok(p.S.invoke.length === 1 && p.S.pw.length === 1 && p.S.pw[0].options.captchaToken === 'TOK2' && p.S.ts.length === 1, '(٣) once on the fallback the page stays on it (the function is not asked again, the box not requested twice)');
    const q = mkPage(F, { answers: [{ data: null, error: { message: 'boom' } }], direct: { data: null, error: { message: 'Invalid login credentials' } } });
    await q.submit();
    ok(said(q.S) === '❌ البريد أو كلمة المرور غير صحيحة' && q.S.resets === 1, '(٣) a refused fallback attempt refreshes the single-use box token');
  }
  {
    // v971: الضغطة تُرى فوراً، وضغطةٌ ثانية لا تبدأ دخولاً ثانياً
    const p = mkPage(F, { answers: ['hang', 'hang'], gateMs: 60 });
    const run1 = p.submit();
    const b = p.d.getElementById('loginBtn');
    ok(b.disabled === true && /جارٍ التحقق/.test(b.textContent) && p.S.heads.length === 1, 'v971: the button locks and spins the moment it is pressed (before any answer)');
    const run2 = p.submit(), run3 = p.submit();
    await Promise.race([Promise.all([run1, run2, run3]), tick(1500)]);
    ok(p.S.rpc.length === 1 && p.S.invoke.length === 2, 'v971: pressing again while a sign-in runs starts no second sign-in (one lookup; the function asked once + its v976 retry), got ' + p.S.rpc.length + '/' + p.S.invoke.length);
    ok(p.S.aborted === 2 && p.S.ts.join() === 'login:ts-login' && p.S.pw.length === 1, 'v971: a function that never answers is really aborted at its time limit (both tries), then the box path takes over');
  }
  {
    const p = mkPage(F, { answers: [{ data: { status: 'invalid' }, error: null }, { data: { status: 'ok', token_hash: 'H', type: 'magiclink' }, error: null }] });
    await p.submit();
    ok(said(p.S) === '❌ البريد أو كلمة المرور غير صحيحة' && !p.d.getElementById('loginBtn').disabled, 'v971: after a refused attempt the button is free again');
    await p.submit();
    ok(p.S.invoke.length === 2 && p.S.verify.length === 1 && said(p.S).indexOf('✅') === 0, 'v971: …and the next press signs in (the busy flag is cleared)');
  }
  {
    // v971: عميلٌ لم يُنهِ تجهيزَ جلسته القديمة — الدخولُ لا ينتظره
    const p = mkPage(F, { settled: false, answers: [{ data: { status: 'ok', token_hash: 'HASH', type: 'magiclink' }, error: null }] });
    await Promise.race([p.submit(), tick(1500)]);
    ok(p.S.invoke.length === 1 && p.S.verify.length === 1 && said(p.S).indexOf('✅') === 0 && p.S.viaClient === 0, 'v971: with an old session still being refreshed, sign-in goes through at once');
    ok(p.S.nav.length === 1 && p.S.admin === 0 && p.S.gate === 0 && p.d.getElementById('loginBtn').disabled, 'v971: …and the app opens immediately, without this page\'s checks that would wait for the client (nav ' + p.S.nav.length + ', checks ' + p.S.admin + '/' + p.S.gate + ')');
    const q = mkPage(F, { settled: false, answers: [{ data: null, error: { message: 'boom' } }] });
    await Promise.race([q.submit(), tick(1500)]);
    ok(q.S.pw.length === 1 && q.S.nav.length === 1 && q.S.admin === 0 && said(q.S).indexOf('✅') === 0, 'v971: the same holds when sign-in went the box way');
    const r = mkPage(F, { settled: false, answers: [{ data: { status: 'invalid' }, error: null }] });
    await Promise.race([r.submit(), tick(1500)]);
    ok(said(r.S) === '❌ البريد أو كلمة المرور غير صحيحة' && r.S.nav.length === 0 && !r.d.getElementById('loginBtn').disabled, 'v971: a wrong password is still refused in place while the client is busy');
  }
  {
    // v971: resolve_login_email المباشر — تعثّرُه لا يوقف الدخول
    const p = mkPage(F, { input: '0933 123 456', resolve: 'throw', answers: [{ data: { status: 'ok', token_hash: 'H', type: 'magiclink' }, error: null }] });
    await p.submit();
    ok(p.S.invoke.length === 1 && p.S.invoke[0][1].body.email === '0933123456@sydent.com' && said(p.S).indexOf('✅') === 0, 'v971: a failed lookup falls back to the phone → address rule, got ' + JSON.stringify(p.S.invoke[0] && p.S.invoke[0][1].body.email));
    const q = mkPage(F, { resolve: 'hang', resolveMs: 40, answers: [{ data: { status: 'ok', token_hash: 'H', type: 'magiclink' }, error: null }] });
    await Promise.race([q.submit(), tick(1500)]);
    ok(q.S.aborted === 1 && q.S.invoke.length === 1 && q.S.invoke[0][1].body.email === 'doc@x.sy' && said(q.S).indexOf('✅') === 0, 'v971: a lookup that never answers is aborted at its time limit and sign-in continues');
    const r = mkPage(F, { resolve: null, answers: [{ data: { status: 'ok', token_hash: 'H', type: 'magiclink' }, error: null }] });
    await r.submit();
    ok(r.S.invoke[0][1].body.email === 'doc@x.sy', 'v971: an empty lookup answer keeps the typed address (lower-cased)');
    const h = mkPage(F, { answers: ['html'] });
    await h.submit();
    ok(h.S.ts.join() === 'login:ts-login' && h.S.pw.length === 1, 'v971: an answer that is not JSON (a gateway error page) ⇒ the box path');
    const f = mkPage(F, { answers: ['fault-invalid'] });
    await f.submit();
    ok(f.S.ts.join() === 'login:ts-login' && f.S.pw.length === 1 && said(f.S).indexOf('✅') === 0, 'v971: a 5xx is a fault whatever its body says — never shown as a wrong password');
  }
  {
    // v976: الدخول على شبكةٍ ضعيفة
    const OK = { data: { status: 'ok', token_hash: 'H', type: 'magiclink' }, error: null }, OK2 = { data: { status: 'ok', token_hash: 'H2', type: 'magiclink' }, error: null };
    const NET = { data: { user: null, session: null }, error: { name: 'AuthRetryableFetchError', status: 0, message: 'Failed to fetch' } };
    const USED = { data: { user: null, session: null }, error: { name: 'AuthApiError', status: 403, message: 'Email link is invalid or has expired' } };
    let p = mkPage(F, { answers: ['throw', OK] });
    await p.submit();
    ok(p.S.invoke.length === 2 && p.S.verify.length === 1 && p.S.ts.length === 0 && p.S.pw.length === 0 && said(p.S).indexOf('✅') === 0, 'v976: a call that never reached the server is tried once more and signs in — no Cloudflare box');
    p = mkPage(F, { answers: ['hang', OK], gateMs: 30 });
    await p.submit();
    ok(p.S.aborted === 1 && p.S.invoke.length === 2 && p.S.ts.length === 0 && said(p.S).indexOf('✅') === 0, 'v976: the same after a call that timed out');
    p = mkPage(F, { answers: ['throw', { data: { status: 'invalid' }, error: null }] });
    await p.submit();
    ok(p.S.invoke.length === 2 && said(p.S) === '❌ البريد أو كلمة المرور غير صحيحة' && p.S.ts.length === 0, 'v976: the retry\'s own answer is honoured (a wrong password stays a wrong password)');
    for (const [name, a] of [['a 5xx answer', { data: null, error: { message: 'boom' } }], ['a gateway page', 'html'], ['«unsupported»', { data: { status: 'unsupported' }, error: null }]]) {
      p = mkPage(F, { answers: [a, OK] });
      await p.submit();
      ok(p.S.invoke.length === 1 && p.S.ts.join() === 'login:ts-login' && p.S.pw.length === 1, 'v976: ' + name + ' is a server answer, not a network failure — no second call, straight to the box');
    }
    p = mkPage(F, { resolve: 'throw', answers: [{ data: null, error: { message: 'boom' } }, OK] });
    await p.submit();
    ok(p.S.invoke.length === 1 && p.S.pw.length === 1, 'v976: a failed lookup before it does not make a server fault look like a network failure');
    p = mkPage(F, { answers: [{ data: null, error: { message: 'boom' } }], token: '' });
    await p.submit(); p.w.waitTurnstileToken = () => Promise.resolve('T'); await p.submit();
    ok(p.S.invoke.length === 1, 'v976: once on the box path the function is not retried');

    p = mkPage(F, { answers: [OK], verifySeq: [NET] });
    await p.submit();
    ok(p.S.verify.length === 2 && p.S.verify[1].token_hash === 'H' && p.S.invoke.length === 1 && p.S.ts.length === 0 && said(p.S).indexOf('✅') === 0, 'v976: a session call that failed on the network is repeated with the same token');
    p = mkPage(F, { answers: [OK], verifySeq: ['throw'] });
    await p.submit();
    ok(p.S.verify.length === 2 && p.S.ts.length === 0 && said(p.S).indexOf('✅') === 0, 'v976: …also when it threw');
    p = mkPage(F, { answers: [OK, OK2], verifySeq: [NET, USED] });
    await p.submit();
    ok(p.S.invoke.length === 2 && p.S.verify.length === 3 && p.S.verify[2].token_hash === 'H2' && p.S.ts.length === 0 && said(p.S).indexOf('✅') === 0, 'v976: a token used up by the attempt whose answer was lost ⇒ one fresh token, still no box');
    p = mkPage(F, { answers: [OK, { data: { status: 'locked', retry_after: 60 }, error: null }], verifySeq: [NET, USED] });
    await p.submit();
    ok(p.S.verify.length === 2 && p.S.ts.join() === 'login:ts-login' && p.S.pw.length === 1, 'v976: no fresh token ⇒ the box path, as before');
    p = mkPage(F, { answers: [OK, OK2], verifySeq: [NET, NET] });
    await p.submit();
    ok(p.S.invoke.length === 1 && p.S.verify.length === 2 && p.S.pw.length === 1, 'v976: the network still down on the second try ⇒ no new token is burned; the box path');
    p = mkPage(F, { answers: [OK, OK2], verify: USED });
    await p.submit();
    ok(p.S.invoke.length === 1 && p.S.verify.length === 1 && p.S.pw.length === 1, 'v976: a token refused outright (no network trouble) is not retried');

    p = mkPage(F, { answers: [OK], adminHang: true, postMs: 40 });
    await Promise.race([p.submit(), tick(1500)]);
    ok(p.S.nav.length === 1 && p.S.admin === 1 && p.S.gate === 0 && said(p.S).indexOf('✅') === 0 && p.d.getElementById('loginBtn').disabled, 'v976: an admin check that does not answer in time opens the app (its gates check for themselves)');
    p = mkPage(F, { answers: [OK], gateHang: true, postMs: 40 });
    await Promise.race([p.submit(), tick(1500)]);
    ok(p.S.nav.length === 1 && p.S.gate === 1 && said(p.S).indexOf('✅') === 0, 'v976: the same for the account-state check');
    p = mkPage(F, { answers: [OK], status: 'new', postMs: 400, adminDelay: 30 });
    await p.submit();
    /* M303: الحسابُ قيد المراجعة يُفتح له pending.html (يرفع منها صورةَ بطاقته) — لا التطبيق: الرسالةُ 🕐 لا ✅، والوجهةُ من نصّ الفرع نفسه */
    const newBr = F['auth.html'].slice(F['auth.html'].indexOf("if (status === 'new') {"), F['auth.html'].indexOf("if (status === 'rejected') {"));
    ok(p.S.nav.length === 1 && said(p.S).indexOf('🕐') === 0 && /window\.location\.replace\('pending\.html'\);/.test(newBr) && !/index\.html/.test(newBr), 'v976: a check that answers in time still decides here (an account under review is sent to the pending page, not let into the app)');
  }
  {
    const A = F['auth.html'];
    ok(!/wanted\['login'\]\s*=/.test(A), '(٣) no Cloudflare box is seeded on the login tab');
    ok(/captchaToken: regCaptcha/.test(A) && /captchaToken: forgotCaptcha/.test(A), '(٣) sign-up and password reset still send their Cloudflare token');
  }
}

const rep = (f, a, b) => F0 => { const F = Object.assign({}, F0); F[f] = F[f].split(a).join(b); return F; };
const MUTANTS = [
  ['anon may call the check', rep(MIG, 'REVOKE ALL ON FUNCTION public.auth_login_check(text, text, text) FROM PUBLIC, anon, authenticated;', 'REVOKE ALL ON FUNCTION public.auth_login_check(text, text, text) FROM PUBLIC;')],
  ['authenticated may call the check', rep(MIG, 'TO service_role;', 'TO service_role;\nGRANT EXECUTE ON FUNCTION public.auth_login_check(text, text, text) TO authenticated;')],
  ['counters readable', rep(MIG, 'REVOKE ALL ON public.auth_login_attempts FROM PUBLIC, anon, authenticated;', '')],
  ['counters table unguarded', rep(MIG, "SELECT public._sub_guard_table('public.auth_login_attempts');", '')],
  ['locks never stop an attempt', rep(MIG, '\n  IF v_until IS NOT NULL THEN\n    UPDATE', '\n  IF false THEN\n    UPDATE')],
  ['a blocked address still reaches the password', rep(MIG, "  IF v_until IS NOT NULL AND v_until > v_now THEN\n    RETURN jsonb_build_object('status', 'locked'", "  IF false THEN\n    RETURN jsonb_build_object('status', 'locked'")],
  ['parallel guessing waits instead of «busy»', rep(MIG, 'FOR UPDATE NOWAIT', 'FOR UPDATE')],
  ['unknown account skips bcrypt', rep(MIG, '    PERFORM extensions.crypt(p_password, c_dummy);\n', '')],
  ['pair limit loosened', rep(MIG, 'c_pair_max   constant integer  := 10;', 'c_pair_max   constant integer  := 1000;')],
  ['banned answered before the password', rep(MIG, "    RETURN jsonb_build_object('status', 'banned');", "    RETURN jsonb_build_object('status', 'invalid');")],
  ['behaviour test passes on an empty report', rep(DBT, 'IF r IS NULL OR n <> 47 OR bad > 0 THEN', 'IF bad > 0 THEN')],
  ['client-written address trusted first', rep(FN, '  const cf = one(req.headers.get("cf-connecting-ip"));\n  if (cf) return { ip: bucket(cf), via: "cf" };\n', '  const f0 = one(req.headers.get("x-forwarded-for"));\n  if (f0) return { ip: bucket(f0), via: "xff" };\n')],
  ['IPv6 counted per address', rep(FN, '  return all.slice(0, 4).map((g) => g.replace(/^0+(?=.)/, "")).join(":") + "::/64";', '  return ip;')],
  ['header taken as is', rep(FN, '  return /^[0-9a-f:.]{3,45}$/.test(s) ? s : "";', '  return s;')],
  ['oversized password reaches the database', rep(FN, '  if (!password || password.length > 256) return json(200, { status: "invalid" });\n', '')],
  ['link for the email in the body', rep(FN, 'generateLink({ type: "magiclink", email: okEmail })', 'generateLink({ type: "magiclink", email: email })')],
  ['link for a wrong password', rep(FN, '  if (st !== "ok") return PASS_THROUGH.indexOf(st) > -1 ? json(200, { status: st }) : json(500, { status: "error", reason: "server" });\n', '')],
  ['another user id accepted', rep(FN, '  if (gu.id !== okId || props.verification_type !== "magiclink") {', '  if (false) {')],
  ['a sign-up link accepted', rep(FN, 'gu.id !== okId || props.verification_type !== "magiclink"', 'gu.id !== okId')],
  ['stand-in account left behind', rep(FN, '      try { await admin.auth.admin.deleteUser(gu.id); } catch (_e) { /* يبقى غيرَ مؤكَّد بلا جلسة */ }\n', '')],
  ['a confirmed account removed', rep(FN, '    if (gu.id !== okId && !gu.email_confirmed_at && !gu.last_sign_in_at) {', '    if (gu.id !== okId) {')],
  ['the whole link goes back', rep(FN, 'return json(200, { status: "ok", token_hash: props.hashed_token, type: "magiclink" });', 'return json(200, { status: "ok", token_hash: props.hashed_token, type: "magiclink", link: props.action_link });')],
  ['the function logs', rep(FN, '  const out = r.data as Record<string, unknown>;', '  const out = r.data as Record<string, unknown>; console.log(body);')],
  ['a fault answers 200', rep(FN, '  if (r.error || !r.data || typeof r.data !== "object") return json(500, { status: "error", reason: "server" });', '  if (r.error || !r.data || typeof r.data !== "object") return json(200, { status: "invalid" });')],
  ['lock wait uncapped', rep(FN, 'Math.max(1, Math.min(86400, Number(out.retry_after) || 60))', 'Number(out.retry_after)')],
  ['verify_jwt left on', rep('supabase/config.toml', '[functions.auth-login]\nverify_jwt = false', '[functions.auth-login]\nverify_jwt = true')],
  ['function never deployed', rep('.github/workflows/edge-deploy.yml', 'supabase functions deploy auth-login', 'supabase functions deploy auth-login-x')],
  ['page: straight to the box', rep('auth.html', 'var lg = loginBoxOn ? null : await gateLogin(email, password);', 'var lg = null;')],
  ['page: wrong password falls back to the box', rep('auth.html', "var GATE_FINAL = { invalid: 'invalid login credentials', ", 'var GATE_FINAL = { ')],
  ['page: lock falls back to the box', rep('auth.html', "locked: 'locked', busy: 'busy' };", "busy: 'busy' };")],
  ['page: no fallback when the function is down', rep('auth.html', "      if (!loginBoxOn) { loginBoxOn = true; try { requestTurnstile('login', 'ts-login'); } catch (e2) {} }\n      const captchaToken = await waitTurnstileToken('login');\n      if (!captchaToken) { captchaPending = true; throw new Error(tsPendingMsg('login')); }\n      const r = await window.sb.auth.signInWithPassword({ email, password, options: { captchaToken } });\n      if (r.error) throw r.error;\n      data = r.data;\n", "      throw new Error('فشل تسجيل الدخول');\n")],
  ['page: fallback sends an empty token', rep('auth.html', "      if (!captchaToken) { captchaPending = true; throw new Error(tsPendingMsg('login')); }\n      const r = await", '      const r = await')],
  ['page: waits for the function forever', rep('auth.html', "  var timer = setTimeout(function () { try { if (ctrl) ctrl.abort(); } catch (e) {} }, ms);", '  var timer = 0;')],
  ['page: no sign of the press until the lookup answers', rep('auth.html', "  const btn = document.getElementById('loginBtn');\n  btn.disabled = true;\n  btn.innerHTML = 'جارٍ التحقق<span class=\"spinner\"></span>';\n  var rawInput", "  const btn = document.getElementById('loginBtn');\n  var rawInput")],
  ['page: a second press starts a second sign-in', rep('auth.html', '  if (loginBusy) return;\n', '')],
  ['page: stays busy after a refused attempt', rep('auth.html', '    if (!signedIn) loginBusy = false;', '')],
  ['page: the function is called through the client', rep('auth.html', "  return anonPost('/functions/v1/auth-login', { email: email, password: password }, GATE_MS).then(function (r) {\n    return (r.ok && r.data && typeof r.data.status === 'string') ? r.data : null;\n  }, function () { return null; });", "  return window.sb.functions.invoke('auth-login', { body: { email: email, password: password } }).then(function (r) { return (!r.error && r.data && typeof r.data.status === 'string') ? r.data : null; }, function () { return null; });")],
  ['page: the lookup goes through the client', rep('auth.html', "    const rr = await anonPost('/rest/v1/rpc/resolve_login_email', { p_input: rawInput }, 8000);\n    email = (rr.ok && typeof rr.data === 'string' && rr.data) ? rr.data : legacyTransform(rawInput);", "    const { data: resolved, error: rErr } = await window.sb.rpc('resolve_login_email', { p_input: rawInput });\n    email = (!rErr && resolved) ? resolved : legacyTransform(rawInput);")],
  ['page: waits for the busy client after a good sign-in', rep('auth.html', '    if (!authSettled) {', '    if (false) {')],
  ['page: skips its own checks even when the client is ready', rep('auth.html', '    if (!authSettled) {', '    if (true) {')],
  ['page: the client is never seen as ready', rep('auth.html', "try { window.sb.auth.getSession().then(function () { authSettled = true; }, function () { authSettled = true; }); } catch (e) { authSettled = true; }", '')],
  ['page: calls carry no publishable key', rep('auth.html', "headers: { 'Content-Type': 'application/json', apikey: key, Authorization: 'Bearer ' + key },", "headers: { 'Content-Type': 'application/json' },")],
  ['page: no second call after a network failure', rep('auth.html', "    if (!lg && anonNetFail) {", "    if (false) {")],
  ['page: a server fault is retried like a network failure', rep('auth.html', "    if (!lg && anonNetFail) {", "    if (!lg && !loginBoxOn) {")],
  ['page: an earlier lookup failure counts as the function failing', rep('auth.html', "    anonNetFail = false;\n    var lg = loginBoxOn", "    var lg = loginBoxOn")],
  ['page: network failures never noticed', rep('auth.html', "    }).catch(function (eN) { anonNetFail = true; throw eN; });", "    });")],
  ['page: session call not repeated', rep('auth.html', "      if (v.net) {", "      if (false) {")],
  ['page: a refused token is retried', rep('auth.html', "      if (v.net) {", "      if (v.error) {")],
  ['page: thrown session call not seen as network', rep('auth.html', "  } catch (eV) { return { data: null, error: eV, net: true }; }", "  } catch (eV) { return { data: null, error: eV, net: false }; }")],
  ['page: no fresh token after a used one', rep('auth.html', "        if (v.error && !v.net) {", "        if (false) {")],
  ['page: fresh token burned while the network is down', rep('auth.html', "        if (v.error && !v.net) {", "        if (v.error) {")],
  ['page: admin check waits forever', rep('auth.html', "await Promise.race([window.SyDentAuth.isPlatformAdmin(data.user.id), slowT]);", "await window.SyDentAuth.isPlatformAdmin(data.user.id);")],
  ['page: account check waits forever', rep('auth.html', "await Promise.race([window.SyDentAuth.tenantGateStatus(data.user), slowT]);", "await window.SyDentAuth.tenantGateStatus(data.user);")],
  ['page: checks never get their time', rep('auth.html', "setTimeout(function () { res(SLOW); }, POST_MS);", "setTimeout(function () { res(SLOW); }, 0);")],
  ['page: a 5xx answer is trusted', rep('auth.html', "    return (r.ok && r.data && typeof r.data.status === 'string') ? r.data : null;", "    return (r.data && typeof r.data.status === 'string') ? r.data : null;")],
  ['page: an empty lookup answer blanks the address', rep('auth.html', "email = (rr.ok && typeof rr.data === 'string' && rr.data) ? rr.data : legacyTransform(rawInput);", "email = rr.data;")],
  ['page: a refused token still signs in', rep('auth.html', 'if (!v.error && v.data && v.data.user && v.data.session) data = v.data;', 'data = v.data;')],
  ['page: busy never retried', rep('auth.html', "      lg = await gateLogin(email, password);\n    }\n    if (lg && lg.status === 'ok'", "    }\n    if (lg && lg.status === 'ok'")],
  ['page: stays off the fallback', rep('auth.html', "if (!loginBoxOn) { loginBoxOn = true; try { requestTurnstile('login', 'ts-login'); } catch (e2) {} }", "try { requestTurnstile('login', 'ts-login'); } catch (e2) {}")],
  ['page: failed fallback keeps a used token', rep('auth.html', "if (!signedIn && !captchaPending && loginBoxOn) { try { resetTurnstile('login'); } catch(e){} }", '')],
  ['page: lock message without its wait', rep('auth.html', "msg = 'محاولات خاطئة كثيرة. أعد المحاولة بعد ' + gateWait(lgErr.retry_after);", "msg = 'محاولات كثيرة. انتظر بضع دقائق ثم أعد المحاولة';")],
  ['page: minutes worded wrong', rep('auth.html', "m === 2 ? 'دقيقتين' : ", '')],
  ['lock message without a translation', rep('i18n-en.js', "return 'Too many wrong attempts. Try again in ' + t;", 'return m;')],
  ['busy message without a translation', rep('i18n-en.js', "  'يجري التحقق من محاولة دخول أخرى لهذا الحساب. أعد المحاولة بعد لحظات': 'Another sign-in attempt for this account is being checked. Try again in a moment'\n", '')],
  ['login box seeded again', rep('auth.html', 'var loginBoxOn = false;', "var loginBoxOn = false; wanted['login'] = 'ts-login';")],
  ['sign-up loses its Cloudflare token', rep('auth.html', 'captchaToken: regCaptcha', 'captchaToken: undefined')]
];

/* حارسُ الصمت: عمليةٌ تنتهي قبل سطر النتيجة (وعدٌ عالق أفرغ حلقة الأحداث) تخرج بـ1 لا بـ0. */
let finished = false;
process.on('exit', () => { if (!finished) { process.stdout.write('❌ prove-login-gate: ended before its result line\n'); process.exitCode = 1; } });
(async () => {
  await suite(base);
  const bp = pass, bf = fail;
  if (process.argv.includes('--self-test')) {
    let bit = 0;
    for (const [name, mut] of MUTANTS) {
      const F2 = mut(base);
      if (JSON.stringify(F2) === JSON.stringify(base)) { console.log('MUTANT DID NOT APPLY:', name); continue; }
      pass = 0; fail = 0; const lg = console.log; console.log = () => {};
      try { await suite(F2); } catch (e) { fail++; }
      console.log = lg;
      if (fail > 0) bit++; else console.log('MUTANT SURVIVED:', name);
    }
    pass = bp; fail = bf;
    const all = bit === MUTANTS.length;
    console.log((fail === 0 && all ? '✅' : '❌') + ' prove-login-gate: ' + pass + '/' + (pass + fail) + ' · mutants ' + bit + '/' + MUTANTS.length);
    finished = true; process.exit(fail === 0 && all ? 0 : 1);
  }
  console.log((fail === 0 ? '✅' : '❌') + ' prove-login-gate: ' + pass + '/' + (pass + fail));
  finished = true; process.exit(fail === 0 ? 0 : 1);
})();
