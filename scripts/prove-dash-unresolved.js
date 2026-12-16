/* prove-dash-unresolved — (هـ) 16/12/2026: تنبيهُ اللوحة «موعد مضى بلا نتيجة» (renderDashAlerts بـindex.html) على الملفات الحيّة.
   (١) التعريف: مرشّحاتُ الاستعلام تُطبَّق فعلاً على قاعدةٍ مزيّفة، والناتجُ = ppApptBucket(a) === 'unresolved' (pp-appt.js الحيّ)
       على كل تركيبةٍ (حالة × أختام × مخطّط × ماضٍ/اليوم/قادم × عيادةٌ أخرى) — التعريفُ نفسُه بتبويب «المواعيد» بملف المريض.
   (٢) الرسم: الأحدثُ أولاً، 5 صفوف ثم «و N غيرها أقدم» يفتح التالي، كلُّ صفٍّ يفتح موعده (?editAppt=)، الاسمُ والنوعُ مُهرَّبان،
       التاريخُ والوقتُ معزولان LTR، والعدّادُ يعدّ الكلّ.
   (٣) فشلُ القراءة ⇒ لا صفّ · رسمٌ قديم متأخر لا يكتب فوق رسمٍ أحدث (التحديث اللحظي).
   (٤) الإنجليزية بالمحرّك الحقيقي · الأسلاك: SyLive يعيد رسم التنبيهات · البوابة.
   --self-test: طفراتٌ لا بدّ أن تحمّر كلُّها. */
'use strict';
const fs = require('fs'), vm = require('vm'), path = require('path');
const ROOT = path.join(__dirname, '..');
const NAMES = ['index.html', 'pp-appt.js', 'supabase-init.js', 'i18n-en.js', 'theme.js', 'scripts/validate.sh'];
const LIVE = {}; NAMES.forEach(f => { LIVE[f] = fs.readFileSync(path.join(ROOT, f), 'utf8'); });
const AR = /[؀-ۿ]/;
const tick = () => new Promise(r => setImmediate(r));

function braces(src, at, what) {   /* مرآةُ prove-fu-unbooked: تعليقاتٌ ونصوصٌ وتعابيرُ نمطية لا تعدّ أقواساً */
  if (at < 0) throw new Error('لم أجد ' + what);
  let i = src.indexOf('{', at), depth = 0, inS = null, inLC = false, inBC = false, inRe = false, prev = '';
  for (; i < src.length; i++) {
    const c = src[i], n = src[i + 1];
    if (inLC) { if (c === '\n') inLC = false; continue; }
    if (inBC) { if (c === '*' && n === '/') { inBC = false; i++; } continue; }
    if (inS) { if (c === '\\') { i++; continue; } if (c === inS) inS = null; continue; }
    if (inRe) { if (c === '\\') { i++; continue; } if (c === '/') inRe = false; continue; }
    if (c === '/' && n === '/') { inLC = true; i++; continue; }
    if (c === '/' && n === '*') { inBC = true; i++; continue; }
    if (c === '"' || c === "'" || c === '`') { inS = c; continue; }
    if (c === '/' && /[=(,:[!&|?;{}\n]/.test(prev)) { inRe = true; continue; }
    if (c === '{') depth++;
    else if (c === '}') { depth--; if (depth === 0) return src.slice(at, i + 1); }
    if (!/\s/.test(c)) prev = c;
  }
  throw new Error('أقواس غير متوازنة: ' + what);
}
const piece = (src, a, what) => braces(src, src.indexOf(a), what);
const unesc = s => s.replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&');
const texts = html => html.split(/<[^>]+>/).map(x => unesc(x).replace(/[⁦-⁩]/g, '').replace(/\s+/g, ' ').trim()).filter(Boolean);

const DAY = '2026-12-16';

/* قاعدةٌ مزيّفة تطبّق المرشّحات فعلاً (eq · lt · is · or بصيغة PostgREST المستعملة · in) والترتيبَ والحدَّ والعدّ — ما لا يُرشَّح يتسرّب فيحمّر */
function orMatch(r, expr) {
  return expr.split(/,(?![^()]*\))/).some(part => {
    let m;
    if ((m = /^(\w+)\.is\.null$/.exec(part))) return r[m[1]] == null;
    if ((m = /^(\w+)\.not\.in\.\(([^)]*)\)$/.exec(part))) return r[m[1]] != null && m[2].split(',').indexOf(String(r[m[1]])) < 0;
    if ((m = /^(\w+)\.in\.\(([^)]*)\)$/.exec(part))) return r[m[1]] != null && m[2].split(',').indexOf(String(r[m[1]])) > -1;
    if ((m = /^(\w+)\.eq\.(.*)$/.exec(part))) return String(r[m[1]]) === m[2];
    throw new Error('or: صيغة غير مفهومة ' + part);
  });
}
function fakeSb(db, log, opts) {
  opts = opts || {};
  return { from(t) {
    const st = { t, f: [], ord: [], lim: null, count: false };
    const q = {
      select(s, o) { st.count = !!(o && o.count); return q; },
      eq(k, v) { st.f.push(r => r[k] === v); return q; }, lt(k, v) { st.f.push(r => r[k] != null && String(r[k]) < v); return q; },
      is(k, v) { st.f.push(r => (r[k] == null) === (v === null)); return q; }, in(k, v) { st.f.push(r => v.indexOf(r[k]) > -1); return q; },
      or(expr) { st.f.push(r => orMatch(r, expr)); return q; },
      not(k, op, v) { if (op !== 'in') throw new Error('not: ' + op); const set = String(v).replace(/[()]/g, '').split(','); st.f.push(r => r[k] != null && set.indexOf(String(r[k])) < 0); return q; },
      order(k, o) { st.ord.push([k, !o || o.ascending !== false]); return q; }, limit(n) { st.lim = n; return q; },
      then(res, rej) { return run().then(res, rej); }
    };
    function run() {
      log.push(t);
      if (opts.fail && opts.fail(t)) return Promise.resolve({ data: null, error: { message: 'boom' } });
      let rows = (db[t] || []).filter(r => st.f.every(f => f(r)));
      const total = rows.length;
      rows = rows.slice().sort((a, b) => { for (const [k, asc] of st.ord) { const x = String(a[k] || ''), y = String(b[k] || ''); if (x !== y) return (x < y ? -1 : 1) * (asc ? 1 : -1); } return 0; });
      if (st.lim != null) rows = rows.slice(0, st.lim);
      const out = { data: rows.map(r => Object.assign({}, r)), error: null, count: st.count ? total : null };
      const wait = opts.delay ? opts.delay(t) : null;
      return wait ? wait.then(() => out) : Promise.resolve(out);
    }
    return q;
  }, auth: { getUser: () => Promise.resolve({ data: { user: { id: 'D' } } }) } };
}

function sliceDecl(src, start, endMark) { const i = src.indexOf(start), j = src.indexOf(endMark, i); if (i < 0 || j < 0) throw new Error('لم أجد ' + start); return src.slice(i, j + endMark.length); }
function boot(F, sb, els, uid) {
  const warn = { n: 0 };
  const win = { sb };
  const ctx = { window: win, console: { warn() { warn.n++; } }, Promise, setTimeout, String, Object, Array, Math, Number, JSON, Date, parseInt, isNaN, encodeURIComponent,
    document: { getElementById: id => els[id] || null }, todayStr: () => DAY, _dashUid: uid === undefined ? 'D' : uid };
  vm.createContext(ctx);
  vm.runInContext(sliceDecl(F['supabase-init.js'], 'window.SyDT = (function', '\n})();'), ctx);
  ctx.SyDT = ctx.window.SyDT;
  const IX = F['index.html'];
  vm.runInContext(piece(IX, 'function dpEsc(s){', 'dpEsc') + '\n' + piece(IX, 'function fmtTime12(t) {', 'fmtTime12') + '\n' + piece(IX, 'function renderDashAlerts(){', 'renderDashAlerts'), ctx);
  return { ctx, warn };
}
const mkEls = () => ({ alCard: { style: { display: 'none' } }, alList: { innerHTML: '' }, alTotal: { textContent: '' } });
function engine(F) {
  const store = { 'sydent.lang': 'en' };
  const el = () => ({ getAttribute: () => null, setAttribute() {}, closest: () => null, nodeName: 'DIV' });
  const ctx = { console, setTimeout: () => 0, localStorage: { getItem: k => store[k] || null, setItem() {} }, location: { search: '', pathname: '/index.html', reload() {} },
    document: { readyState: 'complete', title: '', documentElement: { classList: { add() {} } }, body: el(), write() {}, querySelector: () => null, getElementById: () => null,
      addEventListener() {}, createTreeWalker: () => ({ nextNode: () => null }), createElement: () => Object.assign(el(), { addEventListener() {} }) },
    MutationObserver: function () { this.observe = () => {}; } };
  ctx.window = ctx; ctx.window.addEventListener = () => {};
  vm.createContext(ctx);
  const t = F['theme.js'], a = t.indexOf('/* ── SyI18n'), b = t.indexOf('})();', a) + 5;
  vm.runInContext(F['i18n-en.js'], ctx); vm.runInContext(t.slice(a, b), ctx);
  return s => ctx.window.SyI18n.t(s);
}

const A = (id, extra) => Object.assign({ id, doctor_id: 'D', patient_id: 'p-' + id, patient_name: 'Pt ' + id, date: '2026-12-10', time: '10:00:00', type: 'Filling',
  status: 'confirmed', is_planned: false, arrived_at: null, seated_at: null, dismissed_at: null }, extra || {});

async function run(F) {
  const out = [], ok = (c, m) => out.push([!!c, m]);
  const guard = async (name, fn) => { try { await fn(); } catch (e) { ok(false, name + ' — threw: ' + (e && e.message)); } };
  const render = async (db, opts, uid) => {
    const els = mkEls(), log = [];
    const b = boot(F, fakeSb(db, log, opts), els, uid);
    b.ctx.renderDashAlerts(); for (let i = 0; i < 16; i++) await tick();
    const html = els.alList.innerHTML;
    return { els, html, items: html.split('<a class="al-item"').slice(1), warn: b.warn, log, ctx: b.ctx };
  };

  /* ═══ (١) التعريفُ = ppApptBucket 'unresolved' ═══ */
  await guard('definition', async () => {
    const PP = F['pp-appt.js'], bctx = {}; vm.createContext(bctx);
    vm.runInContext(piece(PP, 'function ppApptBucket(a, today) {', 'ppApptBucket'), bctx);
    const fixtures = [];
    let n = 0;
    ['confirmed', 'pending', 'scheduled', null, 'completed', 'cancelled', 'no_show', 'broken'].forEach(st => {
      [{}, { arrived_at: '2026-12-01T08:00:00Z' }, { seated_at: '2026-12-01T08:10:00Z' }, { dismissed_at: '2026-12-01T09:00:00Z' }].forEach(stamp => {
        [false, true].forEach(pl => {
          ['2026-12-01', '2026-12-15', DAY, '2026-12-20'].forEach(d => {
            fixtures.push(A('f' + (++n), Object.assign({ status: st, is_planned: pl, date: pl && n % 3 === 0 ? null : d, time: (pl && n % 3 === 0) ? null : '09:' + String(n % 60).padStart(2, '0') + ':00' }, stamp)));
          });
        });
      });
    });
    fixtures.push(A('other-clinic', { doctor_id: 'E' }));
    const want = fixtures.filter(a => a.doctor_id === 'D' && bctx.ppApptBucket(a, DAY) === 'unresolved').map(a => a.id).sort();
    const r = await render({ appointments: fixtures });
    const total = Number(r.els.alTotal.textContent);
    ok(want.length >= 6 && total === want.length, 'definition: the count equals ppApptBucket «unresolved» exactly (' + want.length + ' of ' + fixtures.length + ' fixtures; got ' + total + ')');
    /* كلُّ المعروضين منها، والقادمُ واليومُ والمختومُ والمنتهي والمخطّطُ وعيادةٌ أخرى خارجها */
    const ids = r.items.map(x => (x.match(/editAppt=([^"]*)"/) || [])[1]);
    ok(ids.length === 6 && ids.every(id => want.indexOf(id) > -1), 'definition: every listed appointment is one the patient file calls «بلا نتيجة»');
  });

  /* ═══ (٢) الرسم ═══ */
  await guard('render', async () => {
    const db = { appointments: [
      A('a2', { date: '2026-12-15', time: '09:30:00' }),
      A('a1', { date: '2026-12-15', time: '15:00:00', patient_name: '<img src=x onerror=1>', type: 'حشوة <b>' }), A('a3', { date: '2026-12-14' }), A('a4', { date: '2026-12-12' }),
      A('a5', { date: '2026-12-11' }), A('a6', { date: '2026-12-09' }), A('a7', { date: '2026-11-30' }),
      A('done', { date: '2026-12-15', dismissed_at: '2026-12-15T10:00:00Z' }), A('ns', { date: '2026-12-15', status: 'no_show' }),
      A('today', { date: DAY }), A('future', { date: '2026-12-20' }), A('plan', { is_planned: true, date: null, time: null })] };
    const r = await render(db);
    ok(r.els.alCard.style.display === '' && r.items.length === 6 && Number(r.els.alTotal.textContent) === 7, 'render: five rows then «و N غيرها أقدم» — the card counts all seven');
    const hrefs = r.items.map(x => (x.match(/href="([^"]*)"/) || [])[1]);
    ok(hrefs.join() === ['a1', 'a2', 'a3', 'a4', 'a5', 'a6'].map(id => 'appointments.html?editAppt=' + id).join(),
      'render: newest first (same day by time), each row opens its own appointment; the overflow row opens the next one');
    ok(/⏳/.test(r.items[0]) && /var\(--orange-bg\)/.test(r.items[0]) && /<div class="al-tt">موعد مضى بلا نتيجة<\/div>/.test(r.items[0])
      && /title="افتح الموعد وحدّد نتيجته: حضر أو عدم حضور"/.test(r.items[0]), 'render: orange ⏳ row titled «موعد مضى بلا نتيجة» with a hint');
    ok(r.items[1].indexOf('<bdi>Pt a2</bdi> · <span>⁦15/12/2026 09:30 AM⁩</span> · <bdi>Filling</bdi>') > -1, 'render: name · numeric date and 12-hour time isolated LTR · type');
    ok(!/<img|<b>/.test(r.html) && /&lt;img src=x onerror=1&gt;/.test(r.items[0]) && /حشوة &lt;b&gt;/.test(r.items[0]), 'render: patient name and type with markup are escaped');
    ok(/<div class="al-tt">و2 غيرها أقدم بلا نتيجة<\/div>/.test(r.items[5]) && /<span class="al-count">2<\/span>/.test(r.items[5]), 'render: the overflow row says how many older ones remain');
    const t = engine(F), all = texts(r.html).filter(x => !/^Pt |^<img|^حشوة|^Filling|^\d/.test(x)), left = all.filter(x => AR.test(t(x)));
    const ttl = unesc((r.items[0].match(/title="([^"]*)"/) || [])[1] || '');
    ok(all.length >= 4 && left.length === 0 && !AR.test(t(ttl)), 'English: the alert rows and hint are translated (' + all.length + ' pieces)' + (left.length ? ' — ' + left.slice(0, 4).join(' | ') : ''));
    const r0 = await render({ appointments: [A('x', { date: DAY }), A('y', { dismissed_at: '2026-12-10T10:00:00Z' })] });
    ok(r0.els.alCard.style.display === 'none' && r0.items.length === 0, 'render: nothing unresolved ⇒ no row (card stays hidden)');
    const ru = await render({ appointments: [A('z')] }, null, null);
    ok(ru.items.length === 1, 'render: before the dashboard knows the user it asks auth for him');
  });

  /* ═══ (٣) الفشل والتسابق ═══ */
  await guard('robust', async () => {
    const r = await render({ appointments: [A('a1')] }, { fail: t => t === 'appointments' });
    ok(r.els.alCard.style.display === 'none' && r.items.length === 0 && r.warn.n > 0, 'robust: a failed read shows nothing (no false alert) and is logged');
    /* رسمٌ أوّل بطيء (قبل تحديد النتيجة) ثم رسمٌ ثانٍ سريع بعده — الأوّل لا يعيد الصفَّ المحسوم */
    const els = mkEls(), log = [];
    let release; const gate = new Promise(res => { release = res; });
    const db = { appointments: [A('slow')] };
    let calls = 0;
    const sb = fakeSb(db, log, { delay: t => (t === 'appointments' && ++calls === 1) ? gate : null });
    const b = boot(F, sb, els);
    b.ctx.renderDashAlerts(); for (let i = 0; i < 6; i++) await tick();
    db.appointments = [A('slow', { status: 'no_show' })];
    b.ctx.renderDashAlerts(); for (let i = 0; i < 10; i++) await tick();
    release(); for (let i = 0; i < 10; i++) await tick();
    ok(els.alCard.style.display === 'none' && !/slow/.test(els.alList.innerHTML), 'robust: a slower earlier render never paints over a newer one (resolved appointment stays gone)');
  });

  /* ═══ (٤) الأسلاك ═══ */
  await guard('wiring', () => {
    const IX = F['index.html'];
    ok(/refresh: async function \(\) \{ await loadDashboard\(\); try \{ if \(window\._dashRenderAlerts\) window\._dashRenderAlerts\(\); \} catch \(_\) \{\} \} \}\);/.test(IX)
      && /renderDashPulse\(\); renderDashAlerts\(\);\n\s*window\._dashRenderAlerts = renderDashAlerts;/.test(IX), 'wiring: a live change (SyLive) re-renders the alerts too');
    ok(/node "\$S\/prove-dash-unresolved\.js" --self-test/.test(F['scripts/validate.sh']), 'wiring: the gate runs this prover');
  });
  return out;
}

const rep = (f, a, b) => F0 => { if (F0[f].indexOf(a) < 0) throw new Error('anchor'); const F2 = Object.assign({}, F0); F2[f] = F0[f].split(a).join(b); return F2; };
const MUT = [
  ['arrival stamp ignored', rep('index.html', ".is('arrived_at',null).is('seated_at',null)", ".is('seated_at',null)")],
  ['seated stamp ignored', rep('index.html', ".is('arrived_at',null).is('seated_at',null)", ".is('arrived_at',null)")],
  ['dismissed stamp ignored', rep('index.html', ".is('seated_at',null).is('dismissed_at',null)", ".is('seated_at',null)")],
  ['finished statuses counted', rep('index.html', ".or('status.is.null,status.not.in.(completed,cancelled,no_show,broken)')", '')],
  ['no-show counted', rep('index.html', 'status.not.in.(completed,cancelled,no_show,broken)', 'status.not.in.(completed,cancelled,broken)')],
  ['empty status dropped', rep('index.html', ".or('status.is.null,status.not.in.(completed,cancelled,no_show,broken)')", ".not('status','in','(completed,cancelled,no_show,broken)')")],
  ['today counted', rep('index.html', ".lt('date',todayStr())", ".lte('date',todayStr())".replace('lte', 'lt').replace("todayStr()", "'9999-12-31'"))],
  ['planned counted', rep('index.html', ".eq('doctor_id',uid).eq('is_planned',false)", ".eq('doctor_id',uid)")],
  ['other clinic read', rep('index.html', ".eq('doctor_id',uid).eq('is_planned',false)", ".eq('is_planned',false)")],
  ['oldest first', rep('index.html', ".order('date',{ascending:false}).order('time',{ascending:false})", ".order('date',{ascending:true}).order('time',{ascending:true})")],
  ['time order dropped', rep('index.html', ".order('date',{ascending:false}).order('time',{ascending:false})", ".order('date',{ascending:false})")],
  ['no overflow row', rep('index.html', 'if(urTotal>UR_MAX && ur[UR_MAX]){', 'if(false){')],
  ['all rows shown', rep('index.html', 'ur.slice(0,UR_MAX).forEach', 'ur.forEach')],
  ['name not escaped', rep('index.html', "'<bdi>'+dpEsc(a.patient_name||'مريض')+'</bdi>", "'<bdi>'+(a.patient_name||'مريض')+'</bdi>")],
  ['type not escaped', rep('index.html', "' · <bdi>'+dpEsc(a.type)+'</bdi>'", "' · <bdi>'+a.type+'</bdi>'")],
  ['date not isolated', rep('index.html', "var when='\\u2066'+SyDT", "var when=''+SyDT")],
  ['row opens the patient', rep('index.html', "rows.push({href:'appointments.html?editAppt='+encodeURIComponent(a.id)", "rows.push({href:'patients.html'")],
  ['stale render paints', rep('index.html', 'if(gen!==renderDashAlerts._gen) return;   /*', 'if(false) return;   /*')],
  ['failed read alerts', rep('index.html', "if(res.error){ console.warn('dash unresolved appts:', res.error); return; }", "if(res.error){ console.warn('dash unresolved appts:', res.error); res={data:[{id:'x',date:'2026-12-01',time:'10:00'}]}; }")],
  ['no auth fallback', rep('index.html', 'if(!uid){ var gu=await window.sb.auth.getUser(); uid=gu&&gu.data&&gu.data.user&&gu.data.user.id; }', '')],
  ['English title missing', rep('i18n-en.js', "    'موعد مضى بلا نتيجة': 'Past appointment with no outcome',\n", '')],
  ['English hint missing', rep('i18n-en.js', "    'افتح الموعد وحدّد نتيجته: حضر أو عدم حضور': 'Open the appointment and set its outcome: attended or no-show',\n", '')],
  ['English overflow missing', rep('i18n-en.js', "    [/^و(\\d+) غيرها أقدم بلا نتيجة$/", "    [/^XX(\\d+) غيرها أقدم بلا نتيجة$/")],
  ['live hook missing', rep('index.html', 'window._dashRenderAlerts = renderDashAlerts;', '')],
];

(async () => {
  const { runMutants } = require('./mutant-pool');
  const res = await run(LIVE), bad = res.filter(x => !x[0]);
  if (bad.length) { bad.forEach(x => console.error('  ✗ ' + x[1])); console.error('prove-dash-unresolved ❌ ' + bad.length + '/' + res.length + ' توكيداً سقط'); process.exit(1); }
  if (process.argv.indexOf('--self-test') < 0) { console.log('prove-dash-unresolved ✅ ' + res.length + ' توكيداً'); return; }
  const anchorless = [];
  MUT.forEach(([name, mut]) => { try { mut(LIVE); } catch (e) { anchorless.push(name + ' (' + e.message + ')'); } });
  const pool = await runMutants(MUT, async ([, mut]) => { let F2; try { F2 = mut(LIVE); } catch (e) { return false; } const r = await run(F2); return r.some(x => !x[0]); });
  const dull = pool.dull.map(i => MUT[i][0]).filter(n => !anchorless.some(a => a.indexOf(n + ' (') === 0)).concat(anchorless);
  if (pool.failed.length) console.error('  ✗ عاملٌ مات بلا تقرير: ' + pool.failed.join());
  if (dull.length || pool.failed.length) { dull.forEach(n => console.error('  ✗ طفرةٌ لم تعضّ: ' + n)); console.error('prove-dash-unresolved ❌ ' + pool.bit + '/' + MUT.length + ' طفرات تعضّ'); process.exit(1); }
  console.log('prove-dash-unresolved ✅ ' + res.length + ' توكيداً · ' + pool.bit + '/' + MUT.length + ' طفرات تعضّ');
})();
