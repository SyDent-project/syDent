/* v702 — مثبتُ مربع التحقق (Cloudflare Turnstile) — مستقل، على الملفات الحيّة (jsdom + بديلٌ عن واجهة turnstile).
   البلاغ (صورة المالك، 10 تشرين الثاني 2026): المربع غامقٌ على صفحة الدخول الفاتحة وأضيق من الحقول،
   ونافذتا حذف الحساب على مساعدٍ قديم يرسل توكناً فارغاً عند الضغط السريع.
   (١) اللون من ثيم المنصة (data-theme) لا من وضع الجهاز: لا «auto» إطلاقاً.
   (٢) تبديلُ الثيم يعيد رسم المربع الظاهر باللون الجديد ويُسقط توكنه؛ المخفيّ يُزال فقط ويُرسم عند طلبه.
   (٣) العرضُ «flexible» + قاعدةُ CSS تمدّه بعرض الحقول؛ وحيث الحقولُ أضيق من أرضية Cloudflare (300px —
       أغلبُ الهواتف) يُصغَّر المربع إلى عرضها بدل أن يبرز عنها.
   (٤) المساعدُ واحدٌ حرفياً بالصفحات الثلاث.
   (٥) حذفُ الحساب (الإعدادات · الاشتراك) ينتظر التوكن، ولا يرسل شيئاً للخادم بلا توكن.
   (٦) v855 — بلاغ المالك (8 كانون الأول 2026): «فشل التحقق» ولا شيء أمام الطبيب إلا رابط Cloudflare.
       إخفاقان متتاليان، أو لا نتيجة بعد مهلة المراقبة، ⇒ إرشادُ SyDent تحت المربع (VPN · انتظار · «إعادة المحاولة»
       · رمز الخطأ · واتساب الدعم) ويُبلَّغ الرمزُ للخادم (log_turnstile_failure — M242) مرتين على الأكثر لكل مربع.
       تعثّرٌ واحد لا يُظهر شيئاً، وانتظارُ نقرة الشخص ليس إخفاقاً، والنجاحُ يزيل الإرشاد، ولكل نصٍّ ترجمته.
       v856 — تجربة المالك الحية (VPN): الإرشادُ ظهر بـ«slow» والصندوق يطلب نقرة «التحقق من أنك إنسان». فحين
       يطلب Cloudflare نقرةَ الشخص يُزال أيُّ إرشادٍ ظاهر، وصيغةُ «لا نتيجة بعد» (slow · no_load) تبدأ بـ«إن ظهر
       مربع اختيار فاضغط عليه» بعنوانٍ لا يدّعي فشلاً.
   v913 (M255) — الدخولُ صار عبر دالة الخادم auth-login بلا مربع: لا مربعَ بتبويب الدخول عند التحميل ولا بذرَ له،
       ويُرسم فقط حين يقع الدخولُ على المسار الاحتياطي (loginBoxOn) — ومن عندها يسلك كلَّ ما سبق. مسارُ الدخول نفسه
       يثبته prove-login-gate.js.
   --self-test: كلُّ طفرةٍ لا بدّ أن تحمّر. */
'use strict';
const fs = require('fs'), path = require('path');
let JSDOM, VirtualConsole;
try { ({ JSDOM, VirtualConsole } = require('jsdom')); } catch (e) { console.log('⏭ prove-turnstile: jsdom غير متاح — تخطٍّ'); process.exit(0); }
const ROOT = path.join(__dirname, '..');
const read = f => fs.readFileSync(path.join(ROOT, f), 'utf8');
let pass = 0, fail = 0;
const ok = (c, m) => { if (c) pass++; else { fail++; console.log('FAIL', m); } };
const PAGES = ['auth.html', 'settings.html', 'subscription.html'];
const base = {}; PAGES.forEach(f => { base[f] = read(f); });
base['i18n-en.js'] = read('i18n-en.js');
const tick = ms => new Promise(r => setTimeout(r, ms || 0));

const HELPER_RE = /<script>\n(\(function\(\)\{\n  var SITEKEY = [\s\S]*?\n\}\)\(\);)\n<\/script>\n<script src="https:\/\/challenges\.cloudflare\.com\/turnstile\/v0\/api\.js\?render=explicit&onload=onSyDentTurnstileLoad" async defer><\/script>/;
const helperOf = src => { const m = src.match(HELPER_RE); return m ? m[1] : null; };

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

function mkWin(theme, body) {
  const dom = new JSDOM('<!doctype html><html data-theme="' + theme + '"><head></head><body>' + body + '</body></html>',
    { url: 'https://www.sydent.app/auth.html', runScripts: 'outside-only', pretendToBeVisual: true, virtualConsole: new VirtualConsole() });
  const w = dom.window, d = w.document;
  /* الظهور: jsdom بلا تخطيط ⇒ المخفيّ هو ما تحت [data-hidden] */
  w.Element.prototype.getClientRects = function () { return this.closest('[data-hidden]') ? [] : [{}]; };
  const live = {}, T = { renders: [], removed: [], resets: [], live };
  let n = 0;
  w.turnstile = {
    render(el, o) { const id = 'w' + (++n), box = d.createElement('div'); box.setAttribute('data-w', id); el.appendChild(box);
      live[id] = { o, el, box, token: '' }; T.renders.push({ id, el, o }); return id; },
    remove(id) { T.removed.push(id); if (live[id]) { live[id].box.remove(); delete live[id]; } },
    reset(id) { T.resets.push(id); if (live[id]) live[id].token = ''; },
    getResponse(id) { return live[id] ? live[id].token : ''; }
  };
  T.solve = (id, tok) => { live[id].token = tok; live[id].o.callback(tok); };
  return { w, d, T };
}
const last = T => T.renders[T.renders.length - 1];

async function suite(F) {
  const H = {}; PAGES.forEach(f => { H[f] = helperOf(F[f]); });
  ok(H['auth.html'] && H['settings.html'] && H['subscription.html'], 'helper block found on the three pages');
  if (!H['auth.html'] || !H['settings.html'] || !H['subscription.html']) return;

  /* (٤) مساعدٌ واحد */
  ok(H['settings.html'] === H['subscription.html'], '(٤) subscription helper is a literal copy of settings');
  ok(H['auth.html'] === H['settings.html'], '(٤) auth helper is a literal copy of settings (no box is seeded at load)');

  /* (١) اللون من ثيم المنصة */
  const AUTH_BODY = '<div id="tabLogin"></div><div id="tabRegister"></div>' +
    '<form id="loginForm"><div id="ts-login" class="cf-turnstile-box"></div></form>' +
    '<form id="registerForm" class="hidden" data-hidden><div id="ts-register" class="cf-turnstile-box"></div></form>';
  for (const th of ['light', 'dark']) {
    const { w, T } = mkWin(th, AUTH_BODY);
    w.eval(H['auth.html']); w.onSyDentTurnstileLoad(); await tick(5);
    ok(T.renders.length === 0, 'v913: no box on the login tab at load (' + th + ')');
    w.requestTurnstile('login', 'ts-login');
    const r = last(T);
    ok(T.renders.length === 1 && r.el.id === 'ts-login', '(١) the login box is drawn once when sign-in falls back to it (' + th + ')');
    ok(r && r.o.theme === th, '(١) box theme = platform theme «' + th + '», got «' + (r && r.o.theme) + '»');
    ok(r && r.o.size === 'flexible', '(٣) size is flexible');
    ok(r && r.o.language === 'ar' && r.o.appearance === 'always' && r.o.action === 'login', 'language · appearance · action as before');
  }

  /* (٢) تبديل الثيم */
  {
    const { w, d, T } = mkWin('light', AUTH_BODY);
    w.eval(H['auth.html']); w.onSyDentTurnstileLoad();
    w.hideMsg = () => {};
    w.eval('var loginBoxOn = false;');
    w.eval(block(F['auth.html'], 'function switchTab(which) {') || 'function switchTab(){}');
    w.switchTab('login');
    ok(T.renders.length === 0, 'v913: opening the login tab draws no box while sign-in is on the server path');
    w.eval('loginBoxOn = true;'); w.requestTurnstile('login', 'ts-login');   // sign-in fell back to the box
    const first = last(T).id;
    T.solve(first, 'TOK-LIGHT');
    ok(await w.waitTurnstileToken('login', 30) === 'TOK-LIGHT', 'a solved box hands its token');
    d.documentElement.setAttribute('data-theme', 'light'); await tick(5);
    ok(T.removed.length === 0 && T.renders.length === 1, '(٢) same theme set again ⇒ nothing redrawn');
    d.documentElement.setAttribute('data-theme', 'dark'); await tick(5);
    ok(T.removed.join() === first, '(٢) theme switch removes the old box');
    ok(T.renders.length === 2 && last(T).o.theme === 'dark' && last(T).el.id === 'ts-login', '(٢) and draws it again in the new theme');
    ok(d.getElementById('ts-login').children.length === 1, '(٢) exactly one box in the container');
    ok(w.getTurnstileToken('login') === '' && await w.waitTurnstileToken('login', 30) === '', '(٢) the old token does not survive the redraw');
    T.solve(last(T).id, 'TOK-DARK');
    ok(await w.waitTurnstileToken('login', 30) === 'TOK-DARK', '(٢) the new box hands a fresh token');
    /* تبويب التسجيل: يُرسم عند إظهاره، ثم يُخفى ويُبدَّل الثيم */
    d.getElementById('registerForm').removeAttribute('data-hidden'); d.getElementById('loginForm').setAttribute('data-hidden', '');
    w.switchTab('register');
    ok(last(T).el.id === 'ts-register' && last(T).o.theme === 'dark', 'register box drawn when its tab opens, in the current theme');
    const before = T.renders.length;
    d.documentElement.setAttribute('data-theme', 'light'); await tick(5);
    const drawn = T.renders.slice(before);
    ok(drawn.length === 1 && drawn[0].el.id === 'ts-register' && drawn[0].o.theme === 'light', '(٢) the visible box is redrawn');
    ok(T.removed.length === 3 && d.getElementById('ts-login').children.length === 0, '(٢) the hidden box is removed and not redrawn while hidden');
    d.getElementById('loginForm').removeAttribute('data-hidden'); d.getElementById('registerForm').setAttribute('data-hidden', '');
    w.switchTab('login');
    ok(last(T).el.id === 'ts-login' && last(T).o.theme === 'light' && d.getElementById('ts-login').children.length === 1, '(٢) back on the login tab its box is drawn again');
    /* رمزُ الخطأ بالرسالة */
    last(T).o['error-callback']('600010');
    ok(/\(رمز: 600010\)$/.test(w.tsPendingMsg('login')) && w.tsPendingMsg('register') === w.TS_PENDING_MSG, 'pending message carries the last Cloudflare error code');
  }

  /* (٣) الحقولُ أضيق من 300px ⇒ المربع يُصغَّر إلى عرضها؛ أعرض ⇒ بلا تصغير */
  {
    const { w, d, T } = mkWin('light', AUTH_BODY);
    const box = d.getElementById('ts-login'); let width = 254;
    Object.defineProperty(box, 'clientWidth', { get: () => width, configurable: true });
    w.eval(H['auth.html']); w.onSyDentTurnstileLoad(); w.requestTurnstile('login', 'ts-login');
    const inner = box.firstElementChild;
    ok(inner.style.transform === 'scale(0.8467)' && /^(top center|center top)$/.test(inner.style.transformOrigin), '(٣) 254px fields ⇒ box scaled to 254/300 from its centre, got «' + inner.style.transform + ' · ' + inner.style.transformOrigin + '»');
    ok(box.style.height === '56px' && box.style.minHeight === '56px', '(٣) the row height follows the scaled box');
    width = 324; w.dispatchEvent(new w.Event('resize'));
    ok(inner.style.transform === '' && box.style.height === '' && box.style.minHeight === '', '(٣) wide fields ⇒ no scaling left behind');
    width = 214; w.dispatchEvent(new w.Event('resize'));
    ok(inner.style.transform === 'scale(0.7133)', '(٣) a rotation/resize refits the box');
    d.documentElement.setAttribute('data-theme', 'dark'); await tick(5);
    ok(box.children.length === 1 && box.firstElementChild !== inner && box.firstElementChild.style.transform === 'scale(0.7133)', '(٣) a redrawn box is fitted again');
    width = 0; w.dispatchEvent(new w.Event('resize'));
    ok(box.firstElementChild.style.transform === '', '(٣) a hidden container (width 0) is left unscaled');
  }

  /* (٦) إرشادُ الفشل تحت المربع + تبليغُ الرمز */
  {
    const mkSb = (S, phone) => ({
      rpc: (fn, args) => { S.rpc.push({ fn, args }); return Promise.resolve({ data: null, error: null }); },
      from: t => ({ select: () => ({ eq: (k, v) => ({ maybeSingle: () => { S.reads.push(t + ':' + v); return Promise.resolve({ data: phone ? { value: phone } : null, error: null }); } }) }) })
    });
    const start = (opts) => {
      opts = opts || {};
      const { w, d, T } = mkWin('light', AUTH_BODY);
      const S = { rpc: [], reads: [] };
      w.sb = mkSb(S, opts.phone);
      if (opts.noApi) delete w.turnstile;
      w.eval(opts.watch ? H['auth.html'].split('var WATCH_MS = 20000;').join('var WATCH_MS = ' + opts.watch + ';') : H['auth.html']);
      if (!opts.noApi) w.onSyDentTurnstileLoad();
      w.requestTurnstile('login', 'ts-login');   // the box under test: the login one once sign-in fell back to it
      return { w, d, T, S, help: () => d.getElementById('ts-login-help') };
    };
    const AR = /[؀-ۿ]/;
    {
      const { w, d, T, S, help } = start({ phone: '0933 123 456' });
      const o = last(T).o;
      o['error-callback']('600010');
      ok(!help() && S.rpc.length === 0, '(٦) one stumble: no help and nothing reported');
      o['error-callback']('600010'); await tick(5);
      const h = help();
      ok(h && d.getElementById('ts-login').nextElementSibling === h && h.getAttribute('role') === 'alert', '(٦) two errors in a row ⇒ the help shows right under the box');
      ok(h && h.querySelector('b').textContent === '600010', '(٦) the help carries the error code');
      ok(h && h.querySelector('button').getAttribute('type') === 'button', '(٦) the retry button never submits the form');
      ok(S.rpc.length === 1 && S.rpc[0].fn === 'log_turnstile_failure' && JSON.stringify(S.rpc[0].args) === JSON.stringify({ p_widget: 'login', p_code: '600010', p_standalone: false, p_lang: 'ar' }), '(٦) the code is reported once, got ' + JSON.stringify(S.rpc));
      const a = h && h.querySelector('a');
      ok(S.reads.join() === 'platform_settings:support_phone' && a && a.getAttribute('href') === 'https://wa.me/963933123456' && a.getAttribute('rel') === 'noopener', '(٦) the support number becomes a WhatsApp link (0 → 963)');
      /* لكل نصٍّ عربي بالإرشاد ترجمة بلا حرف عربي */
      const ctx = { window: { SyI18nPatterns: [] } }; require('vm').runInNewContext(F['i18n-en.js'], ctx);
      const texts = []; const walk = n => { n.childNodes.forEach(c => { if (c.nodeType === 3) { const t = c.textContent.replace(/\s+/g, ' ').trim(); if (AR.test(t)) texts.push(t); } else walk(c); }); };
      if (h) walk(h);
      const dict = ctx.window.SyI18nDict || {};
      const lost = texts.filter(t => !dict[t] || AR.test(dict[t]));
      ok(texts.length === 8 && lost.length === 0, '(٦) each of the 8 help texts has an English entry, missing: ' + JSON.stringify(lost) + ' of ' + texts.length);
      o['error-callback']('600010'); o['error-callback']('300030'); o['error-callback']('300030'); await tick(5);
      ok(S.rpc.length === 2 && help().querySelector('b').textContent === '300030' && d.querySelectorAll('.ts-help').length === 1, '(٦) at most two reports a box; one help, showing the latest code');
      const resets = T.resets.length;
      h.querySelector('button').click();
      ok(!help() && T.resets.length === resets + 1 && w.tsPendingMsg('login') === w.TS_PENDING_MSG, '(٦) «إعادة المحاولة» hides the help, clears the code and starts the box over');
      o['error-callback']('600010');
      ok(!help(), '(٦) after a retry the count starts again: one stumble shows nothing');
      o['error-callback']('600010'); ok(!!help(), '(٦) …and the second one brings the help back');
      T.solve(last(T).id, 'TOK'); ok(!help(), '(٦) a success removes the help');
      o['error-callback']('600010'); ok(!help(), '(٦) and resets the count');
    }
    {
      const { d, T, help } = start();
      last(T).o['error-callback']('600010'); last(T).o['error-callback']('600010');
      ok(!!help(), 'help shown before the theme switch');
      d.documentElement.setAttribute('data-theme', 'dark'); await tick(5);
      ok(!help() && T.renders.length === 2, '(٦) a theme redraw starts clean: the old help is gone');
    }
    {
      const { T, help } = start();
      last(T).o['timeout-callback'](); last(T).o['timeout-callback']();
      ok(!help(), '(٦) an unanswered click (timeout) is not a failure');
    }
    {
      const { d, T, S, help } = start({ watch: 30 });
      await tick(80);
      ok(help() && help().querySelector('b').textContent === 'slow' && S.rpc.length === 1 && S.rpc[0].args.p_code === 'slow', '(٦) no result after the watch time ⇒ help with «slow», reported');
      const soft = help().textContent;
      ok(/لم يكتمل فحص الحماية بعد/.test(soft) && /إن ظهر مربع اختيار في الصندوق أعلاه فاضغط عليه/.test(soft) && !/تعذّر إكمال/.test(soft) && !/رابط Cloudflare/.test(soft), '(٦) «slow» does not claim a failure and starts with «tick the box if it shows»');
      const ctx2 = { window: { SyI18nPatterns: [] } }; require('vm').runInNewContext(F['i18n-en.js'], ctx2);
      const t2 = []; (function walk(n){ n.childNodes.forEach(c => { if (c.nodeType === 3) { const t = c.textContent.replace(/\s+/g, ' ').trim(); if (AR.test(t)) t2.push(t); } else walk(c); }); })(help());
      const lost2 = t2.filter(t => !ctx2.window.SyI18nDict[t] || AR.test(ctx2.window.SyI18nDict[t]));
      ok(t2.length === 7 && lost2.length === 0, '(٦) the «slow» wording is translated too, missing: ' + JSON.stringify(lost2) + ' of ' + t2.length);
      last(T).o['before-interactive-callback']();
      ok(!help(), '(٦) when Cloudflare then asks for the person\'s click, the help goes away');
      last(T).o['error-callback']('600010');
      ok(!help(), '(٦) …and the count starts again');
      last(T).o['error-callback']('600010');
      ok(help() && /تعذّر إكمال فحص الحماية/.test(help().textContent) && /رابط Cloudflare/.test(help().textContent) && d.querySelectorAll('.ts-help').length === 1, '(٦) a real error after it shows the failure wording (one help)');
    }
    {
      const { w, T, help } = start({ watch: 30 });
      last(T).o['before-interactive-callback'](); await tick(80);
      ok(!help(), '(٦) a box waiting for the person\'s click is left alone');
      w.requestTurnstile('login', 'ts-login'); await tick(80);
      ok(!help(), '(٦) …also when the box is asked for again while it waits (tab switched back)');
      last(T).o['after-interactive-callback'](); T.solve(last(T).id, 'TOK'); await tick(80);
      ok(!help(), '(٦) solved after the click: no help');
    }
    {
      const { d, T, help } = start({ watch: 30 });
      await tick(80);
      ok(help() && /لم يكتمل فحص الحماية بعد/.test(help().textContent), 'soft help shown first');
      last(T).o['error-callback']('600010');
      ok(help() && help().querySelector('b').textContent === '600010' && /تعذّر إكمال فحص الحماية/.test(help().textContent) && !/لم يكتمل/.test(help().textContent) && d.querySelectorAll('.ts-help').length === 1, '(٦) a real error while the «slow» help is up switches it to the failure wording');
    }
    {
      const { w, T, help } = start({ watch: 30 });
      T.solve(last(T).id, 'TOK'); await tick(80);
      ok(!help(), '(٦) a solved box is never «slow»');
      w.requestTurnstile('login', 'ts-login'); await tick(80);
      ok(!help(), '(٦) …also when it is asked for again after it was solved');
    }
    {
      const { w, d, T, S, help } = start({ watch: 30, noApi: true });
      await tick(80);
      ok(help() && help().querySelector('b').textContent === 'no_load' && S.rpc[0] && S.rpc[0].args.p_code === 'no_load', '(٦) Cloudflare\'s script never arrived ⇒ help with «no_load»');
      const before = d.head.querySelectorAll('script[src*="challenges.cloudflare.com/turnstile/v0/api.js"]').length;
      help().querySelector('button').click();
      const sc = d.head.querySelectorAll('script[src*="challenges.cloudflare.com/turnstile/v0/api.js"]');
      ok(sc.length === before + 1 && /render=explicit&onload=onSyDentTurnstileLoad$/.test(sc[sc.length - 1].getAttribute('src')), '(٦) «إعادة المحاولة» asks for the script again');
    }
  }

  /* (٣) CSS: المربع بعرض الحقول */
  PAGES.forEach(f => ok(/\.cf-turnstile-box\s*>\s*div\s*\{\s*flex:\s*1 1 100%;\s*min-width:\s*300px;?\s*\}/.test(F[f]), '(٣) ' + f + ': the box stretches to the field width'));
  PAGES.forEach(f => ok(!/theme:\s*'auto'/.test(H[f]), '(١) ' + f + ': no «auto» theme'));

  /* (٥) حذف الحساب ينتظر التوكن */
  const DEL = [
    { f: 'settings.html', head: 'async function confirmDelete() {', call: 'confirmDelete()', phrase: 'fDeleteConfirm', pw: 'fDeletePass', btn: 'btnConfirmDelete', pre: '' },
    { f: 'subscription.html', head: 'window.subConfirmDelete = async function () {', call: 'window.subConfirmDelete()', phrase: 'subDelPhrase', pw: 'subDelPass', btn: 'subDelBtn', pre: '' }
  ];
  for (const D of DEL) {
    const code = block(F[D.f], D.head);
    ok(!!code, '(٥) ' + D.f + ': delete handler found');
    if (!code) continue;
    const mk = () => {
      const { w, d, T } = mkWin('light', '<input id="' + D.phrase + '" value="حذف حسابي"><input id="' + D.pw + '" value="pw"><button id="' + D.btn + '">حذف نهائياً</button><div id="ts-delete" class="cf-turnstile-box"></div>');
      w.eval(H[D.f]); w.onSyDentTurnstileLoad();
      const wait = w.waitTurnstileToken; w.waitTurnstileToken = n => wait(n, 60);
      const S = { runs: [], toasts: [] };
      w.showToast = w.toast = (m, e) => S.toasts.push(m);
      w.SyDentAccountDelete = { run: o => { S.runs.push(o); return Promise.resolve({ ok: false, message: 'كلمة المرور غير صحيحة' }); } };
      w.eval(code);
      return { w, d, T, S };
    };
    {
      const { w, d, T, S } = mk();
      ok(T.renders.length === 0, '(٥) ' + D.f + ': no box before the modal opens');
      w.requestTurnstile('delete', 'ts-delete');
      ok(last(T) && last(T).o.theme === 'light' && last(T).o.size === 'flexible' && last(T).o.language === 'ar', '(٥) ' + D.f + ': delete box uses the shared options');
      const p = w.eval(D.call); await tick(10);
      ok(S.runs.length === 0 && d.getElementById(D.btn).textContent === 'جارٍ التحقق…' && d.getElementById(D.btn).disabled, '(٥) ' + D.f + ': a fast press waits for the check');
      T.solve(last(T).id, 'TOK-DEL'); await p;
      ok(S.runs.length === 1 && S.runs[0].captchaToken === 'TOK-DEL' && S.runs[0].password === 'pw', '(٥) ' + D.f + ': then sends the real token once');
      ok(T.resets.length === 1 && !d.getElementById(D.btn).disabled && d.getElementById(D.btn).textContent === 'حذف نهائياً', '(٥) ' + D.f + ': a refused attempt refreshes the box and frees the button');
    }
    {
      const { w, d, T, S } = mk();
      w.requestTurnstile('delete', 'ts-delete');
      await w.eval(D.call);
      ok(S.runs.length === 0, '(٥) ' + D.f + ': nothing is sent without a token');
      ok(S.toasts.length === 1 && S.toasts[0] === '❌ ' + w.TS_PENDING_MSG, '(٥) ' + D.f + ': the person is told to finish the check');
      ok(!d.getElementById(D.btn).disabled && d.getElementById(D.btn).textContent === 'حذف نهائياً' && T.resets.length === 0, '(٥) ' + D.f + ': button is freed and the running check is left alone');
    }
  }
}

const rep = (f, a, b) => F0 => { const F = Object.assign({}, F0); F[f] = F[f].split(a).join(b); return F; };
const all3 = (a, b) => F0 => { const F = Object.assign({}, F0); PAGES.forEach(f => { F[f] = F[f].split(a).join(b); }); return F; };
const MUTANTS = [
  ['theme back to auto', all3("theme: th, size: 'flexible'", "theme: 'auto', size: 'flexible'")],
  ['fixed-width box', all3("theme: th, size: 'flexible', action", 'theme: th, action')],
  ['theme switch ignored', all3('new MutationObserver(redraw)', 'new MutationObserver(function(){})')],
  ['redraw keeps the stale token', all3("delete widgets[n]; tokens[n] = ''; errs[n] = ''; retries[n] = 0;", 'delete widgets[n];')],
  ['hidden box redrawn', all3('if (shown(el)) render(n, wanted[n]);', 'render(n, wanted[n]);')],
  ['same theme redraws', all3('if (id === undefined || themes[n] === th) return;', 'if (id === undefined) return;')],
  ['old box left in place', all3('try { window.turnstile.remove(id); } catch(e){}', '')],
  ['login tab never redrawn', rep('auth.html', "    else if (loginBoxOn) requestTurnstile('login', 'ts-login');\n", '')],
  ['login tab draws a box without a fallback', rep('auth.html', "    else if (loginBoxOn) requestTurnstile('login', 'ts-login');", "    else requestTurnstile('login', 'ts-login');")],
  ['login box seeded at load again', rep('auth.html', "  window.TS_PENDING_MSG = ", "  wanted['login'] = 'ts-login';\n  window.TS_PENDING_MSG = ")],
  ['subscription helper drifts', rep('subscription.html', "'retry-interval': 1500", "'retry-interval': 1600")],
  ['auth helper drifts', rep('auth.html', "'retry-interval': 1500", "'retry-interval': 1600")],
  ['narrow phones: box not fitted', all3("box.style.transform = k < 1 ? 'scale(' + k.toFixed(4) + ')' : '';", '')],
  ['row height ignores the scale', all3('el.style.height = h; el.style.minHeight = h;', '')],
  ['no refit on resize', all3("window.addEventListener('resize', function(){ Object.keys(widgets).forEach(fit); });", '')],
  ['redrawn box not fitted', all3("    fit(name);\n    setTimeout(function(){ fit(name); }, 400);", '    if (!fitted[el.id]) fit(name);')],
  ['auth box not stretched', rep('auth.html', '.cf-turnstile-box>div{flex:1 1 100%;min-width:300px}', '')],
  ['help on the first stumble', all3('    if (!now && fails[name] < 2) return;', '    if (false) return;')],
  ['no help under the box', all3('    showHelp(name, code); report(name, code);', '    report(name, code);')],
  ['failure code not reported', all3('    showHelp(name, code); report(name, code);', '    showHelp(name, code);')],
  ['reports uncapped', all3('(logged[name] || 0) >= 2 || ', '')],
  ['a success leaves the help', all3("retries[name] = 0; settle(name); (waiters", 'retries[name] = 0; (waiters')],
  ['a pending click keeps a stale help', all3("'before-interactive-callback': function(){ asked[name] = true; fails[name] = 0; clearTimeout(watch[name]); hideHelp(name); }", "'before-interactive-callback': function(){ asked[name] = true; clearTimeout(watch[name]); }")],
  ['«slow» worded as a failure', all3("    var soft = (code === 'slow' || code === 'no_load') ? '1' : '0';", "    var soft = '0';")],
  ['wording not switched when the kind changes', all3("    if (h && h.getAttribute('data-soft') !== soft) { h.remove(); h = null; }\n", '')],
  ['«slow» text without a translation', rep('i18n-en.js', "  'إن ظهر مربع اختيار في الصندوق أعلاه فاضغط عليه': 'If a checkbox shows in the box above, tick it',\n", '')],
  ['watch never fires', all3("      failed(name, widgets[name] === undefined ? 'no_load' : 'slow', true);", '')],
  ['watch ignores a pending click', all3(' || asked[name] || !shown(', ' || !shown(')],
  ['watch ignores a solved box', all3('      if (tokens[name] || window.getTurnstileToken(name) || asked[name]', '      if (asked[name]')],
  ['retry button dead', all3("      h.querySelector('.ts-help-b').addEventListener('click', function(){ again(name); });", '')],
  ['retry keeps the old code', all3("    fails[name] = 0; retries[name] = 0; errs[name] = ''; tokens[name] = ''; asked[name] = false; hideHelp(name);", '    hideHelp(name);')],
  ['retry button submits the form', all3('<button type="button" class="ts-help-b">', '<button class="ts-help-b">')],
  ['missing script not asked again', all3("    if (!window.turnstile) { var s = document.createElement('script'); s.src = API; s.async = true; document.head.appendChild(s); }", '    if (!window.turnstile) {}')],
  ['theme switch keeps the old help', all3('      fails[n] = 0; asked[n] = false; clearTimeout(watch[n]); hideHelp(n);', '')],
  ['timeout counted as a failure', all3("'timeout-callback': function(){ tokens[name] = ''; autoRetry(name); }", "'timeout-callback': function(){ tokens[name] = ''; failed(name, 'timeout'); autoRetry(name); }")],
  ['support link without the country code', all3("        if (d.charAt(0) === '0') d = '963' + d.slice(1);", '')],
  ['help text without a translation', rep('i18n-en.js', "  'رمز الخطأ:': 'Error code:',\n", '')],
  ['settings: no wait', rep('settings.html', "const delCaptcha = await waitTurnstileToken('delete');", "const delCaptcha = getTurnstileToken('delete');")],
  ['settings: empty token sent', rep('settings.html', "  if (!delCaptcha) {\n    btn.disabled = false; btn.textContent = 'حذف نهائياً';\n    showToast('❌ ' + tsPendingMsg('delete'), true);\n    return;\n  }\n", '')],
  ['subscription: no wait', rep('subscription.html', "var delCaptcha = await waitTurnstileToken('delete');", "var delCaptcha = getTurnstileToken('delete');")],
  ['subscription: empty token sent', rep('subscription.html', "    if (!delCaptcha) {\n      btn.disabled = false; btn.textContent = 'حذف نهائياً';\n      toast('❌ ' + tsPendingMsg('delete'), true);\n      return;\n    }\n", '')]
];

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
    console.log((fail === 0 && all ? '✅' : '❌') + ' prove-turnstile: ' + pass + '/' + (pass + fail) + ' · mutants ' + bit + '/' + MUTANTS.length);
    process.exit(fail === 0 && all ? 0 : 1);
  }
  console.log((fail === 0 ? '✅' : '❌') + ' prove-turnstile: ' + pass + '/' + (pass + fail));
  process.exit(fail === 0 ? 0 : 1);
})();
