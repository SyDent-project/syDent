/* v972 — مثبتُ «الجلسة لا تسقط على شبكةٍ ضعيفة» — مستقل، على الكود المستخرَج حيّاً من supabase-init.js.
   البلاغ (المالك، 12 كانون الأول 2026): «وقت يكون النت ضعيف عم يعمل تسجيل خروج لحاله وما عم يفوت بسهولة».
   المشخَّص بمتصفحٍ حقيقي: توكنُ وصولٍ منتهٍ + فشلُ نداء التجديد (شبكة) ⇒ getSession «لا جلسة» ⇒ لوحةُ التحكم ترمي
   لصفحة الهبوط، وطلباتُ البيانات تخرج بمفتاح النشر فتعود فارغةً بنجاح ⇒ بوابةُ الحساب تقرأ «لا صفّ» وتُخرج صاحبَه.
   (١) لفّة getSession: فشلُ شبكةٍ + جلسةٌ محفوظة ⇒ الجلسةُ المحفوظة · خطأُ مصادقةٍ حقيقي يبقى «لا جلسة» · الصفحاتُ
       العامة خارجها · جلسةٌ سارية جدّدها تبويبٌ آخر تُعاد كما هي ولا تُحجب.
   (٢) SyDentSessionGrace.blocks: توكنٌ خُدِم بالسماحية لا يُرسَل لمسارات البيانات · مفتاحُ النشر مع جلسةٍ محفوظة
       لا يُرسَل من صفحات التطبيق · نداءاتُ المصادقة وأصولٌ أخرى لا تُحجب أبداً.
   (٣) عودةُ التجديد تنبّه الصفحةَ بحدث online مرةً واحدة.
   (٤) netFetch بموديول الأوفلاين: المحجوبُ لا يصل الشبكة ويُعامَل كفشلها · نقاطُ الإرسال الأربع تمرّ منه.
   (٥) tenantGateStatus: «لا صفّ» لا يُصدَّق إلا بجلسةٍ حيّة وعدٍّ من الخادم · عطلُ شبكةٍ عند الإدراج ليس «يتيماً» ·
       اليتيمُ الحقيقي (جلسةٌ حيّة · صفرُ صفوف · رفضُ الخادم برمز) كما كان.
   (٦) v976 — الفتحُ لا ينتظر: نداءُ جلسةٍ/مستخدمٍ لم يُجب بعد المهلة ⇒ المحفوظُ يُخدَم (المنتهي يُعلَّم فلا يُرسَل)،
       والنداءاتُ التالية فورية ما دام الحقيقي متأخراً، وتعود للانتظار العادي حين يجيب · الصفحاتُ العامة ومن لا جلسةَ
       محفوظة له خارجها · getUser(jwt) لا يُمَسّ.
   (٧) v1006 — مهلةُ إنقاذ القراءة تتكيّف: ثانيتان على شبكةٍ ضعيفة (المتصفح · وسيط آخر القراءات · إنقاذٌ حديث)
       وستٌّ غير ذلك · ردٌّ حقيقي بعد إنقاذ يوقظ الصفحة مرةً مجمَّعة ومحدودة · مهلةُ الجلسة تتبع الإشارة نفسها ·
       فحصُ الأدمن يُشارَك ويُحفظ نظيفاً 15 ثانية والخطأ لا يُحفظ.
   --self-test: طفراتٌ لا بدّ أن تحمّر. */
'use strict';
const fs = require('fs'), path = require('path'), vm = require('vm');
const ROOT = path.join(__dirname, '..');
const LIVE = fs.readFileSync(path.join(ROOT, 'supabase-init.js'), 'utf8');
const SELF = process.argv.indexOf('--self-test') > -1;

const U = '11111111-2222-4333-8444-555555555555', U2 = '99999999-2222-4333-8444-555555555555';
const SB = 'https://proj.supabase.co', ANON = 'sb_publishable_TEST';
const nowS = () => Math.floor(Date.now() / 1000);
const sess = (o) => Object.assign({ access_token: 'tok-' + Math.random().toString(36).slice(2), refresh_token: 'r', expires_at: nowS() - 600, user: { id: U } }, o || {});
const netErr = () => { const e = new Error('Failed to fetch'); e.name = 'AuthRetryableFetchError'; e.status = 0; return e; };
const authErr = () => { const e = new Error('Invalid Refresh Token: Already Used'); e.name = 'AuthApiError'; e.status = 400; return e; };

function cut(src, head, tail, label) {
  const i = src.indexOf(head);
  if (i < 0) throw new Error('marker missing: ' + label);
  const j = src.indexOf(tail, i + head.length);
  if (j < 0) throw new Error('end marker missing: ' + label);
  return src.slice(i, j + tail.length);
}

/* ── لفّة getSession الحيّة + sydentIsNetworkError الحيّة ── */
function mkWrap(SRC, o) {
  o = o || {};
  const ls = new Map();
  if (o.stored) ls.set('sydent.auth', JSON.stringify(o.stored));
  const events = [], cbs = [], timers = [], userCalls = [];
  const win = {
    location: { pathname: o.path === undefined ? '/patients.html' : o.path },
    navigator: { onLine: true },
    localStorage: { getItem: k => (ls.has(k) ? ls.get(k) : null), setItem: (k, v) => { ls.set(k, String(v)); }, removeItem: k => { ls.delete(k); } },
    dispatchEvent: e => { events.push(e.type); return true; },
    sb: { auth: {
      getSession: () => o.real(),
      getUser: jwt => { userCalls.push(jwt); return o.realUser ? o.realUser(jwt) : Promise.resolve({ data: { user: null }, error: null }); },
      onAuthStateChange: cb => { cbs.push(cb); return { data: { subscription: { unsubscribe() {} } } }; }
    } }
  };
  win.window = win;
  const ctx = vm.createContext({ window: win, navigator: win.navigator, Event: function (t) { this.type = t; },
    setTimeout: (fn, ms) => { if (!ms) { fn(); return 0; } timers.push(fn); return timers.length; }, clearTimeout: id => { if (id) timers[id - 1] = null; }, Date, JSON, String, Object, Promise, console: { warn() {}, log() {}, error() {} } });
  const code = '(function(){ const SUPABASE_URL = ' + JSON.stringify(SB) + ', SUPABASE_KEY = ' + JSON.stringify(ANON) + ';\n' +
    cut(SRC, '  function sydentIsNetworkError(err) {', '\n  }\n', 'sydentIsNetworkError') +
    cut(SRC, '  (function wrapGetSessionForWeakNet() {', '\n  })();\n', 'wrapGetSessionForWeakNet') + '})();';
  vm.runInContext(code, ctx);
  return { win, ls, events, userCalls, fire: (ev, s) => cbs.forEach(cb => cb(ev, s)), grace: win.SyDentSessionGrace,
    late: () => { const t = timers.splice(0); t.forEach(fn => fn && fn()); return t.filter(Boolean).length; } };
}
const hdr = tok => ({ headers: { get: n => (n === 'authorization' ? 'Bearer ' + tok : null) } });
const plain = tok => ({ headers: { Authorization: 'Bearer ' + tok } });

/* ── netFetch الحيّة (موديول الأوفلاين) ── */
function mkNet(SRC, blocks) {
  const sent = [];
  const win = { fetch: (i, n) => { sent.push(i); return Promise.resolve({ ok: true, status: 200 }); } };
  if (blocks !== undefined) win.SyDentSessionGrace = blocks === 'throw' ? { blocks() { throw new Error('x'); } } : { blocks: () => blocks };
  win.window = win;
  const ctx = vm.createContext({ window: win, Promise, TypeError });
  vm.runInContext(cut(SRC, '  function netFetch(input, init) {', '\n  }\n', 'netFetch') + '\nwindow.__net = netFetch;', ctx);
  return { net: win.__net, sent };
}

/* ── tenantGateStatus الحيّة ── */
function mkGate(SRC, o) {
  const calls = { read: 0, head: 0, ins: 0, session: 0 };
  const from = () => ({
    select: (cols, opts) => ({ eq: () => {
      if (opts && opts.head) { calls.head++; return Promise.resolve(o.head); }
      return { maybeSingle: () => { calls.read++; return Promise.resolve(o.read); } };
    } }),
    insert: p => { calls.ins++; calls.payload = p; return Promise.resolve(o.ins || { error: null }); }
  });
  const win = { SyDentAuth: {}, sb: { from, auth: { getSession: () => { calls.session++; if (o.sessionThrows) return Promise.reject(new Error('lock')); return Promise.resolve({ data: { session: o.session || null }, error: null }); } } } };
  win.window = win;
  const ctx = vm.createContext({ window: win, console: { warn() {}, log() {} }, String, Date, Promise });
  vm.runInContext(cut(SRC, '  window.SyDentAuth.tenantGateStatus = async function(user) {', '\n  };\n', 'tenantGateStatus'), ctx);
  return { gate: () => win.SyDentAuth.tenantGateStatus({ id: U, email: 'd@x.co', user_metadata: { full_name: 'د. تجربة', phone: '0999 000 111' } }), calls };
}

async function suite(SRC) {
  let pass = 0; const fails = [];
  const ok = (c, m) => { if (c) pass++; else fails.push(m); };
  const T = async (m, fn) => { if (process.env.DBG) console.log('…', m); try { await fn(); } catch (e) { fails.push(m + ' — threw: ' + e.message); } };

  /* (١) لفّة getSession */
  await T('wrap', async () => {
    const good = sess({ expires_at: nowS() + 3600 });
    let w = mkWrap(SRC, { stored: good, real: async () => ({ data: { session: good }, error: null }) });
    let r = await w.win.sb.auth.getSession();
    ok(r.data.session.access_token === good.access_token && !w.grace.active(), 'a healthy session passes through untouched');
    ok(!w.grace.blocks(SB + '/rest/v1/patients', hdr(good.access_token)), 'a healthy session token is never blocked');

    const old = sess();
    w = mkWrap(SRC, { stored: old, real: async () => ({ data: { session: null }, error: netErr() }) });
    r = await w.win.sb.auth.getSession();
    ok(r && r.data && r.data.session && r.data.session.user.id === U && r.error === null, 'refresh failed on the network + stored session ⇒ the stored session, not «no session»');
    ok(w.grace.active() === true, 'serving a stored expired session is recorded');
    ok(w.grace.blocks(SB + '/rest/v1/patients?select=*', hdr(old.access_token)) === true, 'the expired token is not sent to the tables API (Headers object)');
    ok(w.grace.blocks(SB + '/rest/v1/patients', plain(old.access_token)) === true, 'the expired token is not sent to the tables API (plain headers)');
    ok(w.grace.blocks({ url: SB + '/storage/v1/object/patient-files/a.png', headers: plain(old.access_token).headers }) === true, 'the expired token is not sent to storage (Request-like input)');
    ok(w.grace.blocks(SB + '/functions/v1/ai-assist', hdr(old.access_token)) === true, 'the expired token is not sent to functions');
    ok(w.grace.blocks(SB + '/auth/v1/token?grant_type=refresh_token', hdr(ANON)) === false && w.grace.blocks(SB + '/auth/v1/user', hdr(old.access_token)) === false, 'auth calls are never blocked — the refresh itself must go out');
    ok(w.grace.blocks('https://other.example.com/rest/v1/x', hdr(old.access_token)) === false, 'another origin is never blocked');
    ok(w.grace.blocks(SB + '.evil.com/rest/v1/x', hdr(old.access_token)) === false, 'a look-alike host is not treated as the project');
    ok(w.grace.blocks(SB + '/rest/v1/patients', {}) === false, 'a request with no authorization is left alone');

    w = mkWrap(SRC, { stored: old, real: async () => { throw netErr(); } });
    r = await w.win.sb.auth.getSession();
    ok(r && r.data.session && r.data.session.user.id === U, 'a thrown network failure gets the same grace');

    w = mkWrap(SRC, { stored: old, real: async () => ({ data: { session: null }, error: authErr() }) });
    r = await w.win.sb.auth.getSession();
    ok(r.data.session === null && r.error && r.error.status === 400 && !w.grace.active(), 'a real auth rejection stays «no session» (sign-out remains sign-out)');
    let threw = false;
    w = mkWrap(SRC, { stored: old, real: async () => { throw authErr(); } });
    try { await w.win.sb.auth.getSession(); } catch (e) { threw = e.status === 400; }
    ok(threw, 'a thrown non-network error is rethrown as is');

    w = mkWrap(SRC, { stored: null, real: async () => ({ data: { session: null }, error: netErr() }) });
    r = await w.win.sb.auth.getSession();
    ok(r.data.session === null, 'no stored session ⇒ nothing to serve');
    w = mkWrap(SRC, { stored: old, real: async () => ({ data: { session: null }, error: null }) });
    r = await w.win.sb.auth.getSession();
    ok(r.data.session === null, '«no session» with no error (signed out) is not overridden');

    for (const pg of ['/book.html', '/portal', '/intake.html', '/auth.html', '/landing', '/reset-password.html', '/pending.html']) {
      w = mkWrap(SRC, { path: pg, stored: old, real: async () => ({ data: { session: null }, error: netErr() }) });
      r = await w.win.sb.auth.getSession();
      ok(r.data.session === null && w.grace.blocks(SB + '/rest/v1/booking_requests', hdr(ANON)) === false, 'public page ' + pg + ': no grace, and its visitor requests go out');
    }
    for (const pg of ['/', '/index.html', '/patients', '/patient-profile.html', '/admin.html', '/settings.html/']) {
      w = mkWrap(SRC, { path: pg, stored: old, real: async () => ({ data: { session: null }, error: netErr() }) });
      r = await w.win.sb.auth.getSession();
      ok(!!r.data.session, 'app page ' + pg + ': grace applies');
    }

    const fresh = sess({ expires_at: nowS() + 1800 });
    w = mkWrap(SRC, { stored: fresh, real: async () => ({ data: { session: null }, error: authErr() }) });
    r = await w.win.sb.auth.getSession();
    ok(r.data.session && r.data.session.access_token === fresh.access_token && r.error === null, 'a still-valid stored session (another tab just refreshed) is returned as is');
    ok(!w.grace.active() && w.grace.blocks(SB + '/rest/v1/patients', hdr(fresh.access_token)) === false, '… and its token is sent normally');

    w = mkWrap(SRC, { stored: old, real: async () => ({ data: { session: old }, error: null }) });
    ok(w.grace.blocks(SB + '/rest/v1/patients', hdr(ANON)) === true, 'app page + stored session: a data request as the anonymous visitor is not sent');
    ok(w.grace.blocks(SB + '/auth/v1/token', hdr(ANON)) === false, '… while auth calls with the publishable key go out');
    w = mkWrap(SRC, { stored: null, real: async () => ({ data: { session: null }, error: null }) });
    ok(w.grace.blocks(SB + '/rest/v1/subscription_plans', hdr(ANON)) === false, 'no stored session: publishable-key requests are untouched');
  });

  /* (٣) عودة التجديد */
  await T('recover', async () => {
    const old = sess();
    const w = mkWrap(SRC, { stored: old, real: async () => ({ data: { session: null }, error: netErr() }) });
    w.fire('TOKEN_REFRESHED', sess({ expires_at: nowS() + 3600 }));
    ok(w.events.length === 0, 'a refresh with no grace served fires nothing');
    await w.win.sb.auth.getSession();
    w.fire('SIGNED_OUT', null);
    ok(w.events.length === 0 && w.grace.active(), 'sign-out is not treated as recovery');
    w.fire('TOKEN_REFRESHED', sess({ expires_at: nowS() + 3600 }));
    ok(w.events.join() === 'online' && !w.grace.active(), 'the refresh arriving after a grace wakes the page with the online event');
    w.fire('TOKEN_REFRESHED', sess({ expires_at: nowS() + 3600 }));
    ok(w.events.join() === 'online', '… once');
    ok(w.grace.blocks(SB + '/rest/v1/patients', hdr(old.access_token)) === true, 'the old expired token stays unsendable after recovery');
  });

  /* (٦) v976 — الفتحُ لا ينتظر */
  await T('rescue', async () => {
    const never = () => new Promise(() => {});
    const tick = () => new Promise(r => setImmediate(r));
    const got = pr => Promise.race([pr, new Promise((_, x) => setTimeout(() => x(new Error('never settled')), 250))]);
    const state = async p => { let st = 'pending', v; p.then(x => { st = 'done'; v = x; }, () => { st = 'rejected'; }); await tick(); await tick(); return { st, v }; };
    const old = sess(), fresh = sess({ expires_at: nowS() + 1800 });

    let w = mkWrap(SRC, { stored: old, real: never });
    let p = w.win.sb.auth.getSession(), s0 = await state(p);
    ok(s0.st === 'pending' && !w.grace.active(), 'before the time limit a slow session call is simply awaited');
    ok(w.late() === 1, 'one time limit is armed for it');
    let r = await got(p);
    ok(r.data.session && r.data.session.access_token === old.access_token && r.error === null, 'past the time limit the stored session is served');
    ok(w.grace.active() && w.grace.blocks(SB + '/rest/v1/patients', hdr(old.access_token)) === true, '… recorded, and its expired token is not sent');
    let s1 = await state(w.win.sb.auth.getSession());
    ok(s1.st === 'done' && s1.v.data.session.user.id === U && w.late() === 0, 'while the real call is still out, later calls are served at once (no new wait each)');

    w = mkWrap(SRC, { stored: fresh, real: never });
    p = w.win.sb.auth.getSession(); w.late(); r = await got(p);
    ok(r.data.session.access_token === fresh.access_token && !w.grace.active() && w.grace.blocks(SB + '/rest/v1/patients', hdr(fresh.access_token)) === false, 'a still-valid stored session is served as is and stays sendable');

    w = mkWrap(SRC, { stored: null, real: never });
    p = w.win.sb.auth.getSession(); w.late();
    ok((await state(p)).st === 'pending', 'nothing stored ⇒ nothing to serve; the real answer is awaited');
    w = mkWrap(SRC, { path: '/book.html', stored: old, real: never });
    p = w.win.sb.auth.getSession(); w.late();
    ok((await state(p)).st === 'pending', 'public pages are outside the rescue');

    let rel; const d1 = new Promise(res => { rel = res; });
    let n = 0;
    w = mkWrap(SRC, { stored: old, real: () => (n++ === 0 ? d1 : never()) });
    p = w.win.sb.auth.getSession(); w.late(); await got(p);
    const good = sess({ expires_at: nowS() + 3600 });
    rel({ data: { session: good }, error: null }); await tick(); await tick();
    const p2 = w.win.sb.auth.getSession();
    ok((await state(p2)).st === 'pending', 'once the real call answers, the next slow call gets its own time limit again');
    w.late(); ok((await got(p2)).data.session.user.id === U, '… and is rescued after it');

    w = mkWrap(SRC, { stored: old, real: () => Promise.resolve({ data: { session: good }, error: null }) });
    r = await w.win.sb.auth.getSession(); w.late();
    ok(r.data.session.access_token === good.access_token && !w.grace.active(), 'a prompt answer wins; the time limit firing later changes nothing');

    let rej; const dr = new Promise((_, x) => { rej = x; });
    let unhandled = 0; const onU = () => { unhandled++; }; process.on('unhandledRejection', onU);
    w = mkWrap(SRC, { stored: old, real: () => dr });
    p = w.win.sb.auth.getSession(); w.late(); await got(p);
    const p3 = w.win.sb.auth.getSession(); await got(p3);
    rej(authErr()); await tick(); await tick(); await new Promise(r2 => setTimeout(r2, 5));
    process.removeListener('unhandledRejection', onU);
    ok(unhandled === 0, 'the real call failing after a rescue leaves no unhandled rejection');

    w = mkWrap(SRC, { stored: old, real: never, realUser: never });
    p = w.win.sb.auth.getUser();
    ok((await state(p)).st === 'pending', 'a slow user check is awaited up to the time limit');
    w.late(); r = await got(p);
    ok(r.data.user && r.data.user.id === U && r.error === null, 'past it, the stored user is served');
    const pj = w.win.sb.auth.getUser('some.jwt'); w.late();
    ok((await state(pj)).st === 'pending' && w.userCalls[w.userCalls.length - 1] === 'some.jwt', 'getUser(jwt) — a check of a given token — is never rescued');
    w = mkWrap(SRC, { stored: null, real: never, realUser: never });
    p = w.win.sb.auth.getUser(); w.late();
    ok((await state(p)).st === 'pending', 'no stored session ⇒ the user check is awaited');
    w = mkWrap(SRC, { path: '/auth.html', stored: old, real: never, realUser: never });
    p = w.win.sb.auth.getUser(); w.late();
    ok((await state(p)).st === 'pending', 'the sign-in page is outside the user rescue');
    w = mkWrap(SRC, { stored: old, real: never, realUser: () => Promise.resolve({ data: { user: { id: 'SERVER' } }, error: null }) });
    r = await w.win.sb.auth.getUser();
    ok(r.data.user.id === 'SERVER', 'a prompt user answer is returned untouched');
  });

  /* (٧) v1006 — الشبكة البطيئة */
  await T('slow', async () => {
    const BLK = cut(SRC, '  var NET_RESCUE_SLOW_MS = 2000;', '\n    }, wait);\n  }\n', 'slow-net block');
    const mk = (conn, online) => {
      let now = 1e6; const timers = [], events = [];
      const win = { navigator: { connection: conn, onLine: online !== false }, dispatchEvent: e => { events.push(e.type); return true; } };
      win.window = win;
      const ctx = vm.createContext({ window: win, Event: function (t) { this.type = t; }, Math,
        Date: { now: () => now }, setTimeout: (fn, ms) => { timers.push({ fn, at: now + ms }); return timers.length; } });
      vm.runInContext('var NET_RESCUE_MS = 6000;\n' + BLK + '\nwindow.__t = { netSample: netSample, slowNet: slowNet, rescueMs: rescueMs, wake: wakeAfterRescue, setRescue: function (t) { _lastRescueAt = t; } };', ctx);
      return { t: win.__t, events, adv: ms => { now += ms; for (const x of timers) if (x && x.fn && x.at <= now) { const f = x.fn; x.fn = null; f(); } }, now: () => now, pending: () => timers.filter(x => x.fn).length };
    };
    let e = mk(undefined);
    ok(e.t.slowNet() === false && e.t.rescueMs() === 6000, 'no signal ⇒ normal network, 6 s');
    for (const et of ['slow-2g', '2g', '3g']) { e = mk({ effectiveType: et }); ok(e.t.rescueMs() === 2000, 'browser says ' + et + ' ⇒ 2 s'); }
    e = mk({ effectiveType: '4g', rtt: 900 }); ok(e.t.rescueMs() === 2000, 'browser round-trip ≥ 800 ms ⇒ 2 s');
    e = mk({ effectiveType: '4g', rtt: 300 }); ok(e.t.rescueMs() === 6000, 'a good 4g connection ⇒ 6 s');
    e = mk(undefined); e.t.netSample(2000); e.t.netSample(2500);
    ok(e.t.rescueMs() === 6000, 'two slow samples are not enough to judge');
    e.t.netSample(1800); ok(e.t.rescueMs() === 2000, 'median of recent reads ≥ 1.5 s ⇒ 2 s');
    e = mk(undefined); [2000, 2000, 2000, 2000, 2000, 200, 200, 200, 200].forEach(e.t.netSample);
    ok(e.t.rescueMs() === 6000, 'only the last six reads count, and fast ones win back');
    e = mk(undefined); e.t.setRescue(e.now() - 60000); ok(e.t.rescueMs() === 2000, 'a rescue in the last two minutes ⇒ 2 s');
    e = mk(undefined); e.t.setRescue(e.now() - 150000); ok(e.t.rescueMs() === 6000, '… but not an old one');
    e = mk({ get effectiveType() { throw new Error('x'); } }); ok(e.t.rescueMs() === 6000, 'a throwing connection object is ignored');

    e = mk(undefined);
    e.t.wake(); e.t.wake(); e.t.wake();
    ok(e.pending() === 1, 'several late answers are grouped into one wake-up');
    e.adv(1400); ok(e.events.length === 0, 'the wake-up waits a little');
    e.adv(100); ok(e.events.join() === 'online', 'then the page is woken with the online event');
    e.t.wake(); e.adv(20000); ok(e.events.length === 1, 'no second wake-up within 45 s');
    e.adv(30000); ok(e.events.length === 2, '… then it may wake again');
    e = mk(undefined, false); e.t.wake(); e.adv(2000); ok(e.events.length === 0, 'no wake-up while the device is offline');

    const MOD = cut(SRC, '/* ═══ SYDENT_OFFLINE_MODULE_START', '/* ═══ SYDENT_OFFLINE_MODULE_END ═══ */', 'offline module');
    ok(MOD.indexOf('var rescueBranch = new Promise(function (r) { setTimeout(r, rescueMs()); })') > -1, 'reads use the adaptive rescue time');
    ok(MOD.indexOf('rescued = true; _lastRescueAt = Date.now();') > -1, 'a served rescue is recorded');
    ok(MOD.indexOf('if (t[0] !== t[1]) wakeAfterRescue();') > -1 && MOD.indexOf('      lateAnswer(res);\n      return res;') > -1, 'a real answer after a rescue wakes the page when it differs (behaviour proven in prove-read-retry)');
    ok(MOD.indexOf('if (res && res.ok) netSample(Date.now() - reqAt);') > -1, 'successful reads are timed');
    ok(/window\.SyDentOffline = \{\n    slowNet: slowNet,/.test(MOD), 'the signal is exported');
    ok(SRC.indexOf('          }, rescueWait());') > -1 && /RESCUE_SLOW_MS = 2000/.test(SRC), 'the session rescue uses the same signal');
  });

  /* (٧ب) فحص الأدمن يُشارَك */
  await T('padm-memo', async () => {
    const IPA = cut(SRC, '  window.SyDentAuth.isPlatformAdmin = async function(userId) {', '\n  };\n', 'isPlatformAdmin');
    const mk = (answers) => {
      let now = 1e6, calls = 0;
      const win = { SyDentAuth: {}, sb: { from: () => ({ select: () => ({ eq: () => ({ maybeSingle: () => { const a = answers[Math.min(calls, answers.length - 1)]; calls++; return a === 'throw' ? Promise.reject(new Error('net')) : Promise.resolve(a); } }) }) }) } };
      win.window = win;
      const ctx = vm.createContext({ window: win, console: { warn() {} }, _padmHint() {}, Promise, Date: { now: () => now } });
      vm.runInContext(IPA, ctx);
      return { f: u => win.SyDentAuth.isPlatformAdmin(u), calls: () => calls, adv: ms => { now += ms; } };
    };
    const NO = { data: null, error: null }, YES = { data: { user_id: U }, error: null }, ERR = { data: null, error: { message: 'rls' } };
    let m = mk([NO, YES]);
    const [a, b] = await Promise.all([m.f(U), m.f(U)]);
    ok(m.calls() === 1 && a.isAdmin === false && b.isAdmin === false, 'two checks at once share one request');
    await m.f(U); ok(m.calls() === 1, 'a clean answer is reused within 15 s');
    m.adv(16000); const c = await m.f(U); ok(m.calls() === 2 && c.isAdmin === true, '… and asked again after');
    await m.f(U2); ok(m.calls() === 3, 'another user is asked separately');
    m = mk([ERR, YES]); let r1 = await m.f(U); let r2 = await m.f(U);
    ok(r1.error && r2.isAdmin === true && m.calls() === 2, 'an error answer is not kept');
    m = mk(['throw', YES]); r1 = await m.f(U); r2 = await m.f(U);
    ok(r1.error && r2.isAdmin === true && m.calls() === 2, 'a thrown failure is not kept');
    m = mk([NO]); r1 = await m.f(''); ok(r1.error === 'no_user_or_sb' && m.calls() === 0, 'no user ⇒ no request, nothing kept');
  });

  /* (٤) netFetch */
  await T('net', async () => {
    let n = mkNet(SRC, true), e = null;
    try { await n.net(SB + '/rest/v1/patients', {}); } catch (x) { e = x; }
    ok(e instanceof Error && /failed to fetch/i.test(e.message) && e.syBlocked === true && n.sent.length === 0, 'a blocked request never reaches the network and fails like the network');
    n = mkNet(SRC, false);
    await n.net(SB + '/rest/v1/patients', {});
    ok(n.sent.length === 1, 'an unblocked request is sent');
    n = mkNet(SRC, undefined);
    await n.net(SB + '/rest/v1/patients', {});
    ok(n.sent.length === 1, 'with no grace module the request is sent');
    n = mkNet(SRC, 'throw');
    await n.net(SB + '/rest/v1/patients', {});
    ok(n.sent.length === 1, 'a faulty grace check never blocks');
    const MOD = cut(SRC, '/* ═══ SYDENT_OFFLINE_MODULE_START', '/* ═══ SYDENT_OFFLINE_MODULE_END ═══ */', 'offline module');
    ok(MOD.indexOf('return netFetch(sendInput, sendInit).then(function (res) {') > -1, 'online writes go through netFetch');
    ok(MOD.indexOf("      return netFetch(input, init);\n    }\n") > -1, 'pass-through calls (RPC · HEAD · storage) go through netFetch');
    ok(MOD.indexOf('return netFetch(input, init).then(function (res) {') > -1, 'cached reads go through netFetch');
    ok(MOD.indexOf("return netFetch(getUrl, { method: 'GET', headers: h }).then(function (g) {") > -1, 'the re-read of an already-saved insert goes through netFetch');
    ok(MOD.indexOf('if (timedOut || (err && err.syBlocked)) {') > -1, 'a blocked write carries the network message');
    ok(MOD.indexOf('if (hit && err && err.syBlocked) staleBarShow();') > -1, 'a cached copy served for a blocked read shows the slow-network bar');
    ok(SRC.indexOf('(function wrapGetSessionForWeakNet() {') > SRC.indexOf('(function wrapGetUserForOfflineGrace() {') &&
       SRC.indexOf('(function wrapGetSessionForWeakNet() {') < SRC.indexOf('  window.sbGetUser = async function'), 'the session wrapper is installed before any page helper');
  });

  /* (٥) tenantGateStatus */
  await T('gate', async () => {
    const live = { user: { id: U }, expires_at: nowS() + 3000 };
    let g = mkGate(SRC, { read: { data: { status: 'accepted' }, error: null } }), r = await g.gate();
    ok(r.status === 'accepted' && g.calls.head === 0 && g.calls.ins === 0 && g.calls.session === 0, 'a row that exists answers at once (no extra calls)');
    g = mkGate(SRC, { read: { data: null, error: { message: 'Failed to fetch' } } }); r = await g.gate();
    ok(r.status === null && r.error && g.calls.ins === 0, 'a read error stays a read error (fail-open)');

    g = mkGate(SRC, { read: { data: null, error: null }, session: null }); r = await g.gate();
    ok(r.status === null && r.error === 'no_live_session' && g.calls.head === 0 && g.calls.ins === 0, '«no row» with no session is not believed: no insert, no orphan');
    const zero = { count: 0, error: null };
    g = mkGate(SRC, { read: { data: null, error: null }, session: { user: { id: U }, expires_at: nowS() - 5 }, head: zero }); r = await g.gate();
    ok(r.status === null && g.calls.head === 0 && g.calls.ins === 0, '«no row» with an expired session is not believed');
    g = mkGate(SRC, { read: { data: null, error: null }, session: { user: { id: U } }, head: zero }); r = await g.gate();
    ok(r.status === null && g.calls.head === 0 && g.calls.ins === 0, '«no row» with a session of unknown expiry is not believed');
    g = mkGate(SRC, { read: { data: null, error: null }, session: { user: { id: U2 }, expires_at: nowS() + 3000 }, head: zero }); r = await g.gate();
    ok(r.status === null && g.calls.head === 0 && g.calls.ins === 0, '«no row» under another user\'s session is not believed');
    g = mkGate(SRC, { read: { data: null, error: null }, sessionThrows: true, head: zero }); r = await g.gate();
    ok(r.status === null && g.calls.head === 0 && g.calls.ins === 0, 'a session check that throws is not believed');

    g = mkGate(SRC, { read: { data: null, error: null }, session: live, head: { count: 1, error: null } }); r = await g.gate();
    ok(r.status === null && r.error === 'stale_read' && g.calls.head === 1 && g.calls.ins === 0, 'the server counts a row ⇒ the empty read was stale: no insert, no orphan');
    g = mkGate(SRC, { read: { data: null, error: null }, session: live, head: { count: null, error: { message: 'Failed to fetch' } } }); r = await g.gate();
    ok(r.status === null && g.calls.ins === 0, 'the count failing ⇒ read error');
    g = mkGate(SRC, { read: { data: null, error: null }, session: live, head: { count: null, error: null } }); r = await g.gate();
    ok(r.status === null && g.calls.ins === 0, 'a count with no number ⇒ read error');

    g = mkGate(SRC, { read: { data: null, error: null }, session: live, head: { count: 0, error: null }, ins: { error: null } }); r = await g.gate();
    ok(r.status === 'new' && r.healed === true && g.calls.ins === 1 && g.calls.payload.user_id === U && g.calls.payload.status === 'new' && g.calls.payload.phone === '0999000111', 'a real orphan is still healed: live session + zero rows ⇒ request re-created');
    g = mkGate(SRC, { read: { data: null, error: null }, session: live, head: { count: 0, error: null }, ins: { error: { code: '23505', message: 'duplicate key' } } }); r = await g.gate();
    ok(r.status === 'orphan' && r.conflict === true, 'the server refusing the re-creation (unique phone/email) is still «orphan»');
    g = mkGate(SRC, { read: { data: null, error: null }, session: live, head: { count: 0, error: null }, ins: { error: { code: '42501', message: 'rls' } } }); r = await g.gate();
    ok(r.status === 'orphan' && r.conflict === false, 'any coded server refusal is still «orphan»');
    g = mkGate(SRC, { read: { data: null, error: null }, session: live, head: { count: 0, error: null }, ins: { error: { code: '', message: 'TypeError: Failed to fetch' } } }); r = await g.gate();
    ok(r.status === null && r.error, 'an insert that never reached the server is a read error, not «orphan»');
  });

  return { pass, fails };
}

const MUTS = [
  ['grace on any error', s => s.replace("        if (!sydentIsNetworkError(err)) return null;\n", '')],
  ['grace on public pages', s => s.replace("        if (!appPage) return null;\n", '')],
  ['book page counted as an app page', s => s.replace('|book|intake|portal|', '|intake|portal|')],
  ['valid stored session ignored', s => s.replace("        if (s.expires_at && s.expires_at * 1000 > Date.now()) return { data: { session: s }, error: null };\n", '')],
  ['expired token still sent', s => s.replace("            if (staleTokens[tok]) return true;\n", '')],
  ['auth calls blocked', s => s.replace("(rest|storage|functions)\\/v1", "(rest|storage|functions|auth)\\/v1")],
  ['anonymous data requests sent beside a stored session', s => s.replace("return appPage && tok === SUPABASE_KEY && !!storedSession();", 'return false;')],
  ['no wake-up after recovery', s => s.replace("try { window.dispatchEvent(new Event('online')); } catch (eD) {}", '')],
  ['sign-out treated as recovery', s => s.replace("(ev !== 'TOKEN_REFRESHED' && ev !== 'SIGNED_IN')", "(ev !== 'TOKEN_REFRESHED' && ev !== 'SIGNED_IN' && ev !== 'SIGNED_OUT')").replace('if (!served || !session || ', 'if (!served || ')],
  ['no rescue past the time limit', s => s.replace("            done = true; lagging = true; resolve(late);", "")],
  ['rescue on public pages / with nothing stored', s => s.replace("        if (!appPage || !storedSession()) return realP;", "        if (!storedSession()) return realP;")],
  ['rescued expired token still sendable', s => s.replace("        if (!(s.expires_at && s.expires_at * 1000 > Date.now())) { staleTokens[s.access_token] = 1; served = true; }\n", "")],
  ['valid stored token marked expired by the rescue', s => s.replace("        if (!(s.expires_at && s.expires_at * 1000 > Date.now())) { staleTokens[s.access_token] = 1; served = true; }", "        staleTokens[s.access_token] = 1; served = true;")],
  ['every later call waits again', s => s.replace("            done = true; lagging = true; resolve(late);", "            done = true; resolve(late);")],
  ['lagging never cleared', s => s.replace("        var settle = function () { lagging = false; };", "        var settle = function () {};")],
  ['given-token check rescued', s => s.replace("        if (jwt) return innerGetUser(jwt);\n", "")],
  ['user check never rescued', s => s.replace("        return withRescue(innerGetUser(), function () {", "        return (function (pp) { return pp; })(innerGetUser(), function () {")],
  ['late failure unhandled', s => s.replace("          if (now) { realP.then(settle, settle); return Promise.resolve(now); }", "          if (now) { realP.then(settle); return Promise.resolve(now); }")],
  ['rescue time fixed at 6 s', s => s.replace('setTimeout(r, rescueMs()); })', 'setTimeout(r, NET_RESCUE_MS); })')],
  ['slow browser signal ignored', s => s.replace("if (c && (c.effectiveType === 'slow-2g' || c.effectiveType === '2g' || c.effectiveType === '3g' || (typeof c.rtt === 'number' && c.rtt >= 800))) return true;", ';')],
  ['recent rescue ignored', s => s.replace('    if (_lastRescueAt && Date.now() - _lastRescueAt < SLOW_RECENT_MS) return true;\n', '')],
  ['samples ignored', s => s.replace('      if (srt[Math.floor(srt.length / 2)] >= SLOW_SAMPLE_MS) return true;', '      ;')],
  ['judged on too few samples', s => s.replace('if (_netSamples.length >= 3) {', 'if (_netSamples.length >= 1) {')],
  ['samples never trimmed', s => s.replace('    if (_netSamples.length > SLOW_SAMPLES) _netSamples.shift();\n', '')],
  ['no wake-up after a rescue', s => s.replace('if (t[0] !== t[1]) wakeAfterRescue();', ';')],
  ['wake-ups not grouped', s => s.replace('    if (_wakeT) return;\n', '')],
  ['wake-ups not rate-limited', s => s.replace('var wait = Math.max(1500, WAKE_GAP_MS - (Date.now() - _lastWakeAt));', 'var wait = 1500;')],
  ['wake-up while offline', s => s.replace("try { if (!(window.navigator && window.navigator.onLine === false)) window.dispatchEvent(new Event('online')); } catch (e) {}", "try { window.dispatchEvent(new Event('online')); } catch (e) {}")],
  ['session rescue ignores the signal', s => s.replace('          }, rescueWait());', '          }, RESCUE_MS);')],
  ['admin check not shared', s => s.replace('    if (hit && (!hit.at || Date.now() - hit.at < 15000)) return hit.p;\n', '')],
  ['admin answer kept forever', s => s.replace('    if (hit && (!hit.at || Date.now() - hit.at < 15000)) return hit.p;', '    if (hit) return hit.p;')],
  ['admin error kept', s => s.replace('if (r && !r.error) mine.at = Date.now(); else delete memo[userId];', 'mine.at = Date.now();')],
  ['blocked request sent anyway', s => s.replace("        return Promise.reject(be);\n", '')],
  ['write path bypasses netFetch', s => s.replace('return netFetch(sendInput, sendInit).then(function (res) {', 'return window.fetch(sendInput, sendInit).then(function (res) {')],
  ['read path bypasses netFetch', s => s.replace('return netFetch(input, init).then(function (res) {', 'return window.fetch(input, init).then(function (res) {')],
  ['pass-through bypasses netFetch', s => s.replace("      return netFetch(input, init);\n    }\n", "      return window.fetch(input, init);\n    }\n")],
  ['blocked write loses its message', s => s.replace('if (timedOut || (err && err.syBlocked)) {', 'if (timedOut) {')],
  ['no slow-network bar', s => s.replace('        if (hit && err && err.syBlocked) staleBarShow();', '        ;')],
  ['gate believes «no row» with no live session', s => s.replace("    if (!live) return { status: null, error: 'no_live_session' };\n", '')],
  ['gate ignores session expiry', s => s.replace(' && ss.expires_at && ss.expires_at * 1000 > Date.now());', ');')],
  ['gate accepts a session of unknown expiry', s => s.replace(' && ss.expires_at && ss.expires_at * 1000 > Date.now());', ' && (!ss.expires_at || ss.expires_at * 1000 > Date.now()));')],
  ['gate ignores whose session it is', s => s.replace('ss.user.id === user.id && ', '')],
  ['gate inserts over an existing row', s => s.replace("    if (chk.count > 0) return { status: null, error: 'stale_read' };\n", '')],
  ['gate trusts a failed count', s => s.replace("if (!chk || chk.error || typeof chk.count !== 'number') {", 'if (!chk) {')],
  ['network failure on insert is «orphan» again', s => s.replace('if (!ins || (ins.error && !ins.error.code)) {', 'if (!ins) {')]
];

// وعدٌ عالق داخل اختبارٍ يُفرغ حلقةَ الأحداث فتخرج العملية بصمتٍ وبرمز 0 — لا يُحسب ذلك نجاحاً
let reported = false;
process.on('exit', code => { if (!reported && code === 0) { console.log('⛔ prove-weak-net-session: انتهى قبل إعلان النتيجة (اختبارٌ عالق)'); process.exitCode = 1; } });
(async () => {
  const base = await suite(LIVE);
  base.fails.forEach(f => console.log('FAIL', f));
  let bad = base.fails.length, bites = 0;
  if (SELF) {
    for (const [name, fn] of MUTS) {
      const m = fn(LIVE);
      if (m === LIVE) { console.log('FAIL mutation did not apply: ' + name); bad++; continue; }
      let r; try { r = await suite(m); } catch (e) { r = { fails: ['threw'] }; }
      if (r.fails.length) bites++; else { console.log('FAIL mutation passed unnoticed: ' + name); bad++; }
    }
  }
  console.log((bad ? '⛔' : '✅') + ' prove-weak-net-session: ' + base.pass + ' توكيداً' + (SELF ? ' · طفرات تحمّر ' + bites + '/' + MUTS.length : '') + (bad ? ' · فشل ' + bad : ''));
  reported = true;
  process.exit(bad ? 1 : 0);
})();
