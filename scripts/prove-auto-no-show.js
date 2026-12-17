/* prove-auto-no-show — M273 (17/12/2026) «عدم حضور» تلقائي: جانبُ العميل على الملفات الحيّة.
   (١) لوحة التحكم (و): «غاب — رسم عدم الحضور؟» فقط حين الرسمُ مفعّل بمبلغ > 0، لموعدٍ حوّله النظامُ تلقائياً (auto_no_show_at)،
       بمريضٍ مسجّل، لم يُقرَّر رسمُه (لا صفَّ رسمٍ بالموعد ولا no_show_fee_waived_at) — الأحدثُ أولاً، 5 ثم «و N»، فشلُ قراءة ⇒ لا تنبيه كاذب.
   (٢) مودال الموعد: «بدون رسم» يظهر لعدم الحضور التلقائي غير المقرَّر فقط، ويكتب no_show_fee_waived_at على الموعد نفسه وبعيادته،
       ويخفي نفسه ويسجّل بالسجل؛ فشلُ الكتابة لا يخفي ولا يغيّر شيئاً. «حفظ بدون رسم» بحوار الحفظ يسجّل القرار لموعدٍ كان تلقائياً.
   (٣) الإنجليزية بالمحرّك الحقيقي · الأسلاك: الهجرة مسجّلة، الدالةُ مغلقةٌ عن العميل، الجدولةُ كلَّ ساعة، البوابةُ تشغّل المثبتين.
   --self-test: طفراتٌ لا بدّ أن تحمّر كلُّها. */
'use strict';
const fs = require('fs'), vm = require('vm'), path = require('path');
const ROOT = path.join(__dirname, '..');
const NAMES = ['index.html', 'appointments.html', 'supabase-init.js', 'i18n-en.js', 'theme.js', 'scripts/validate.sh', 'scripts/db-bootstrap.py', 'migrations/273_auto_no_show.sql'];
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
      not(k, op, v) { if (op === 'is' && v === null) { st.f.push(r => r[k] != null); return q; } if (op !== 'in') throw new Error('not: ' + op); const set = String(v).replace(/[()]/g, '').split(','); st.f.push(r => r[k] != null && set.indexOf(String(r[k])) < 0); return q; },
      maybeSingle() { st.single = true; return q; }, update(v) { st.upd = v; return q; },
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
      if (st.upd) { log.push({ upd: t, v: st.upd, n: rows.length }); rows.forEach(r => Object.assign(r, st.upd)); return Promise.resolve({ data: null, error: null }); }
      const out = st.single ? { data: rows[0] ? Object.assign({}, rows[0]) : null, error: null } : { data: rows.map(r => Object.assign({}, r)), error: null, count: st.count ? total : null };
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

const D = 'D';
const A = (id, extra) => Object.assign({ id, doctor_id: D, patient_id: 'p-' + id, patient_name: 'Pt ' + id, date: '2026-12-16', time: '10:00:00', type: 'Filling',
  status: 'no_show', is_planned: false, auto_no_show_at: '2026-12-16T21:01:00Z', no_show_fee_waived_at: null }, extra || {});
const FEE = { owner_id: D, no_show_fee_enabled: true, no_show_fee_amount: 50000 };
const FEE_TYPE = 'رسم موعد لم يحضر';

async function run(F) {
  const out = [], ok = (c, m) => out.push([!!c, m]);
  const guard = async (name, fn) => { try { await fn(); } catch (e) { ok(false, name + ' — threw: ' + (e && e.message)); } };
  const render = async (db, opts) => {
    const els = mkEls(), log = [];
    const b = boot(F, fakeSb(db, log, opts), els);
    b.ctx.renderDashAlerts(); for (let i = 0; i < 20; i++) await tick();
    const html = els.alList.innerHTML;
    const items = html.split('<a class="al-item"').slice(1).filter(x => /🚫/.test(x));
    return { els, html, items, warn: b.warn, log };
  };

  /* ═══ (١) لوحة التحكم ═══ */
  await guard('dashboard', async () => {
    const base = () => ({ clinic_settings: [Object.assign({}, FEE)], ledger_sessions: [], appointments: [
      A('a1', { date: '2026-12-16', time: '15:00:00', patient_name: '<img src=x onerror=1>', type: 'حشوة <b>' }),
      A('a2', { date: '2026-12-16', time: '09:00:00' }),
      A('manual', { auto_no_show_at: null }), A('waived', { no_show_fee_waived_at: '2026-12-17T08:00:00Z' }),
      A('charged'), A('nopt', { patient_id: null }), A('other', { doctor_id: 'E' }), A('back', { status: 'completed' })] });
    const db = base(); db.ledger_sessions.push({ doctor_id: D, appointment_id: 'charged', type: FEE_TYPE }, { doctor_id: D, appointment_id: 'a2', type: 'حشوة' });
    const r = await render(db);
    const ids = r.items.map(x => (x.match(/editAppt=([^"]*)"/) || [])[1]);
    ok(ids.join() === 'a1,a2', 'dashboard: only automatic, undecided, patient-linked no-shows of this clinic — newest first (got ' + ids.join() + ')');
    ok(/var\(--red-bg\)/.test(r.items[0] || '') && /<div class="al-tt">غاب — رسم عدم الحضور؟<\/div>/.test(r.items[0] || '')
      && /title="حُوّل تلقائياً لعدم حضور — افتح الموعد: تطبيق الرسم أو بدون رسم"/.test(r.items[0] || ''), 'dashboard: red 🚫 row «غاب — رسم عدم الحضور؟» with a hint');
    ok((r.items[1] || '').indexOf('<bdi>Pt a2</bdi> · <span>\u206616/12/2026 09:00 AM\u2069</span> · <bdi>Filling</bdi>') > -1, 'dashboard: name · isolated date and time · type');
    ok(!/<img|<b>/.test(r.html) && /&lt;img src=x onerror=1&gt;/.test(r.items[0] || ''), 'dashboard: name and type escaped');
    const off = base(); off.clinic_settings[0].no_show_fee_enabled = false;
    const zero = base(); zero.clinic_settings[0].no_show_fee_amount = 0;
    const none = base(); none.clinic_settings = [];
    const r1 = await render(off), r2 = await render(zero), r3 = await render(none);
    ok(r1.items.length === 0 && r2.items.length === 0 && r3.items.length === 0, 'dashboard: fee off · zero amount · no settings ⇒ no alert');
    ok(!r1.log.includes('appointments') || r1.log.filter(x => x === 'appointments').length <= 1, 'dashboard: fee off ⇒ no-show appointments not even read');
    const big = base(); big.ledger_sessions.push({ doctor_id: D, appointment_id: 'charged', type: FEE_TYPE }); for (let i = 0; i < 6; i++) big.appointments.push(A('m' + i, { date: '2026-12-1' + i }));
    const rb = await render(big);
    ok(rb.items.length === 6 && /<div class="al-tt">و3 غيرهم غابوا بانتظار قرار الرسم<\/div>/.test(rb.items[5]) && /editAppt=m2"/.test(rb.items[5]),
      'dashboard: five rows then «و N غيرهم غابوا…» opening the next (8 undecided)');
    const rf = await render(base(), { fail: t => t === 'ledger_sessions' });
    ok(rf.items.length === 0 && rf.warn.n > 0, 'dashboard: fee rows unreadable ⇒ no alert (could be charged already)');
    const t = engine(F), all = texts(r.html + rb.items[5]).filter(x => !/^Pt |^<img|^حشوة|^Filling|^\d/.test(x)), left = all.filter(x => AR.test(t(x)));
    ok(left.length === 0 && t('غاب — رسم عدم الحضور؟') === 'No-show — charge the no-show fee?' && !AR.test(t('حُوّل تلقائياً لعدم حضور — افتح الموعد: تطبيق الرسم أو بدون رسم')), 'English: alert rows translated' + (left.length ? ' — ' + left.join(' | ') : ''));
  });

  /* ═══ (٢) مودال الموعد ═══ */
  await guard('modal', async () => {
    const AP = F['appointments.html'];
    const mk = async (appt, fee, applied) => {
      const btn = { style: { display: '' }, textContent: '' }, wbtn = { style: { display: '' }, disabled: false };
      const ctx = { document: { getElementById: id => id === 'noShowFeeBtn' ? btn : id === 'noShowWaiveBtn' ? wbtn : null }, editingId: appt.id, console: { warn() {} },
        getNoShowFeeConfig: async () => fee, noShowFeeAlreadyApplied: async () => applied, noShowFeeLbl: () => 'ل.س' };
      vm.createContext(ctx); vm.runInContext(piece(AP, 'async function updateNoShowFeeBtnVisibility(appt) {', 'visibility'), ctx);
      await ctx.updateNoShowFeeBtnVisibility(appt);
      return { fee: btn.style.display, waive: wbtn.style.display };
    };
    const on = { enabled: true, amount: 5, currency: 'SYP' };
    const s1 = await mk(A('x'), on, false), s2 = await mk(A('x', { auto_no_show_at: null }), on, false), s3 = await mk(A('x', { no_show_fee_waived_at: 'z' }), on, false);
    const s4 = await mk(A('x'), on, true), s5 = await mk(A('x'), { enabled: false, amount: 5 }, false), s6 = await mk(A('x', { status: 'completed' }), on, false);
    ok(s1.fee === 'block' && s1.waive === 'block', 'modal: automatic undecided no-show ⇒ «تطبيق الرسم» + «بدون رسم»');
    ok(s2.fee === 'block' && s2.waive === 'none', 'modal: manual no-show ⇒ fee button only (no waiver needed)');
    ok(s3.fee === 'block' && s3.waive === 'none', 'modal: already waived ⇒ fee still possible, no second waiver');
    ok(s4.waive === 'none' && s5.waive === 'none' && s6.waive === 'none', 'modal: fee applied · fee off · not a no-show ⇒ no «بدون رسم»');

    const waive = async (fail) => {
      const db = { appointments: [A('w1'), A('w1', { doctor_id: 'E' })] }, log = [], audits = [], toasts = [];
      const wbtn = { style: { display: 'block' }, disabled: false };
      const sb = fakeSb(db, log, fail ? { fail: () => true } : null);
      const ctx = { window: { sb, logAudit: (t, o) => audits.push([t, o]) }, document: { getElementById: id => id === 'noShowWaiveBtn' ? wbtn : null },
        editingId: 'w1', appointments: [Object.assign({}, db.appointments[0])], currentUser: { id: D }, showToast: m => toasts.push(m), console: { warn() {} }, Date };
      vm.createContext(ctx); vm.runInContext(piece(AP, 'async function waiveNoShowFeeFromModal() {', 'waive'), ctx);
      await ctx.waiveNoShowFeeFromModal();
      return { db, log, audits, toasts, wbtn, local: ctx.appointments[0] };
    };
    const w = await waive(false);
    const u = w.log.find(x => x && x.upd);
    ok(u && u.upd === 'appointments' && u.n === 1 && typeof u.v.no_show_fee_waived_at === 'string' && Object.keys(u.v).length === 1
      && w.db.appointments[0].no_show_fee_waived_at && !w.db.appointments[1].no_show_fee_waived_at, 'waive: writes only no_show_fee_waived_at, on this appointment of this clinic');
    ok(w.wbtn.style.display === 'none' && w.local.no_show_fee_waived_at && w.toasts[0] === '✓ بدون رسم عدم حضور', 'waive: hides itself, updates the open appointment, confirms');
    ok(w.audits.length === 1 && w.audits[0][0] === 'appointment.edit' && w.audits[0][1].entityId === 'w1', 'waive: logged in the activity log');
    const wf = await waive(true);
    ok(wf.wbtn.style.display === 'block' && !wf.local.no_show_fee_waived_at && wf.audits.length === 0 && /^⚠️ تعذّر الحفظ: /.test(wf.toasts[0] || ''), 'waive: a failed write changes nothing and says so');
    ok(/} else if \(editingId && prevAppt && prevAppt\.auto_no_show_at\) \{\s*\/\*[^*]*\*\/\s*apptData\.no_show_fee_waived_at = new Date\(\)\.toISOString\(\);/.test(AP),
      'save: «حفظ بدون رسم» on a once-automatic no-show records the decision');
    ok(/id="noShowWaiveBtn" data-sub-write onclick="waiveNoShowFeeFromModal\(\)"/.test(AP), 'modal: «بدون رسم» button wired (hidden on read-only plans)');
    /* مراجعة 17/12: «بدون رسم» لا يبقى وحده — يُخفى حيث يُخفى «تطبيق الرسم» */
    const apply = async (applied, okFee) => {
      const fee = { style: { display: 'block' }, disabled: false, textContent: 'x' }, wb = { style: { display: 'block' } };
      const ctx = { document: { getElementById: id => id === 'noShowFeeBtn' ? fee : id === 'noShowWaiveBtn' ? wb : null }, editingId: 'z',
        appointments: [A('z')], showToast() {}, console: { warn() {} }, getNoShowFeeConfig: async () => ({ enabled: true, amount: 5, currency: 'SYP' }),
        noShowFeeAlreadyApplied: async () => applied, noShowFeeLbl: () => 'ل.س', applyNoShowFee: async () => okFee,
        SyDialog: { confirm: async () => true, prompt: async () => '' } };
      vm.createContext(ctx);
      vm.runInContext(piece(AP, 'function hideNoShowWaiveBtn() {', 'hideNoShowWaiveBtn') + '\n' + piece(AP, 'async function applyNoShowFeeFromModal() {', 'applyFee'), ctx);
      await ctx.applyNoShowFeeFromModal();
      return { fee: fee.style.display, waive: wb.style.display };
    };
    const ap1 = await apply(false, true), ap2 = await apply(true, true), ap3 = await apply(false, false);
    ok(ap1.fee === 'none' && ap1.waive === 'none', 'modal: after the fee is applied «بدون رسم» goes too');
    ok(ap2.fee === 'none' && ap2.waive === 'none', 'modal: «already applied» hides «بدون رسم» too');
    ok(ap3.fee === 'block' && ap3.waive === 'block', 'modal: a failed fee keeps both choices');
    const om = piece(AP, 'async function openModal(', 'openModal');
    ok(/if \(noShowBtn\) noShowBtn\.style\.display = 'none';\n\s*hideNoShowWaiveBtn\(\);/.test(om), 'modal: a new appointment never shows a leftover «بدون رسم»');
    ok(/if \(nsb\) nsb\.style\.display = 'none';\n\s*hideNoShowWaiveBtn\(\);\n\s*\} else \{\n\s*updateNoShowFeeBtnVisibility\(a\);/.test(AP), 'modal: a planned appointment never shows a leftover «بدون رسم»');
    const t = engine(F);
    ok(!AR.test(t('بدون رسم')) && !AR.test(t('✓ بدون رسم عدم حضور')), 'English: «بدون رسم» and its toast translated');
  });

  /* ═══ (٣) الأسلاك ═══ */
  await guard('wiring', () => {
    const M = F['migrations/273_auto_no_show.sql'];
    ok(/'migrations\/273_auto_no_show\.sql',/.test(F['scripts/db-bootstrap.py']), 'wiring: migration registered in db-bootstrap');
    ok(/REVOKE ALL ON FUNCTION public\.auto_mark_no_shows\(\) FROM PUBLIC, anon, authenticated;/.test(M)
      && /cron\.schedule\('sydent-auto-no-show', '1 \* \* \* \*', 'SELECT public\.auto_mark_no_shows\(\)'\)/.test(M), 'wiring: function closed to clients, scheduled hourly');
    const V = F['scripts/validate.sh'];
    ok(/node "\$S\/prove-auto-no-show\.js" --self-test/.test(V) && /bash "\$S\/auto-no-show-db\/run\.sh" --self-test/.test(V), 'wiring: the gate runs both provers');
  });
  return out;
}

const rep = (f, a, b) => F0 => { if (F0[f].indexOf(a) < 0) throw new Error('anchor'); const F2 = Object.assign({}, F0); F2[f] = F0[f].split(a).join(b); return F2; };
const MUT = [
  ['fee setting ignored', rep('index.html', "if(cs.error || !cs.data || !cs.data.no_show_fee_enabled || !(parseFloat(cs.data.no_show_fee_amount)>0)) return;", "if(cs.error) return;")],
  ['zero amount alerts', rep('index.html', " || !(parseFloat(cs.data.no_show_fee_amount)>0)) return;", ") return;")],
  ['manual no-shows listed', rep('index.html', ".eq('status','no_show').not('auto_no_show_at','is',null)", ".eq('status','no_show')")],
  ['waived listed', rep('index.html', ".is('no_show_fee_waived_at',null).not('patient_id','is',null)", ".not('patient_id','is',null)")],
  ['patientless listed', rep('index.html', ".is('no_show_fee_waived_at',null).not('patient_id','is',null)", ".is('no_show_fee_waived_at',null)")],
  ['charged listed', rep('index.html', "ns=ns.filter(function(a){ return !feed[a.id]; });", "")],
  ['any session counts as the fee', rep('index.html', ".eq('doctor_id',uid).eq('type','رسم موعد لم يحضر').in('appointment_id',nsIds)", ".eq('doctor_id',uid).in('appointment_id',nsIds)")],
  ['other clinic listed', rep('index.html', ".eq('doctor_id',uid).eq('status','no_show')", ".eq('status','no_show')")],
  ['fee read failure alerts', rep('index.html', "if(fr.error){ console.warn('dash auto no-show fee:', fr.error); return; }", "if(fr.error){ console.warn('dash auto no-show fee:', fr.error); fr={data:[]}; }")],
  ['oldest first', rep('index.html', ".not('patient_id','is',null)\n            .order('date',{ascending:false})", ".not('patient_id','is',null)\n            .order('date',{ascending:true})")],
  ['no overflow row', rep('index.html', 'if(ns.length>NS_MAX){', 'if(false){')],
  ['name not escaped', rep('index.html', "tt:'غاب — رسم عدم الحضور؟',\n              sub:'<bdi>'+dpEsc(a.patient_name||'مريض')+'</bdi>", "tt:'غاب — رسم عدم الحضور؟',\n              sub:'<bdi>'+(a.patient_name||'مريض')+'</bdi>")],
  ['waiver shown for manual no-shows', rep('appointments.html', "if (wbtn && appt.auto_no_show_at && !appt.no_show_fee_waived_at) wbtn.style.display = 'block';", "if (wbtn && !appt.no_show_fee_waived_at) wbtn.style.display = 'block';")],
  ['waiver shown twice', rep('appointments.html', "if (wbtn && appt.auto_no_show_at && !appt.no_show_fee_waived_at) wbtn.style.display = 'block';", "if (wbtn && appt.auto_no_show_at) wbtn.style.display = 'block';")],
  ['waiver not reset', rep('appointments.html', "  var wbtn = document.getElementById('noShowWaiveBtn');\n  if (wbtn) wbtn.style.display = 'none';\n", "  var wbtn = document.getElementById('noShowWaiveBtn');\n")],
  ['waive any clinic', rep('appointments.html', "    .eq('id', appt.id).eq('doctor_id', currentUser.id);", "    .eq('id', appt.id);")],
  ['waive hides on failure', rep('appointments.html', "showToast('⚠️ تعذّر الحفظ: ' + (res.error.message || res.error.code || '')); return; }", "showToast('⚠️ تعذّر الحفظ: ' + (res.error.message || res.error.code || '')); }")],
  ['waive not logged', rep('appointments.html', "    window.logAudit('appointment.edit', {\n      entityId: appt.id, patientId: appt.patient_id || null,", "    (function(){})('appointment.edit', {\n      entityId: appt.id, patientId: appt.patient_id || null,")],
  ['save-without-fee not recorded', rep('appointments.html', "apptData.no_show_fee_waived_at = new Date().toISOString();", "void 0;")],
  ['waiver kept after fee applied', rep('appointments.html', "    hideNoShowWaiveBtn();   /* M273: الرسمُ طُبِّق ⇒ لا «بدون رسم» بعده */\n", '')],
  ['waiver kept when already applied', rep('appointments.html', "    if (bn) bn.style.display = 'none';\n    hideNoShowWaiveBtn();\n", "    if (bn) bn.style.display = 'none';\n")],
  ['waiver leaks into a new appointment', rep('appointments.html', "  if (noShowBtn) noShowBtn.style.display = 'none';\n  hideNoShowWaiveBtn();\n", "  if (noShowBtn) noShowBtn.style.display = 'none';\n")],
  ['waiver leaks into a planned appointment', rep('appointments.html', "    if (nsb) nsb.style.display = 'none';\n    hideNoShowWaiveBtn();\n", "    if (nsb) nsb.style.display = 'none';\n")],
  ['hide helper does nothing', rep('appointments.html', "  if (w) w.style.display = 'none';\n}", "  if (w) void 0;\n}")],
  ['English alert missing', rep('i18n-en.js', "    'غاب — رسم عدم الحضور؟': 'No-show — charge the no-show fee?',\n", '')],
  ['English waiver missing', rep('i18n-en.js', "    'بدون رسم': 'No fee',\n", '')],
  ['migration unregistered', rep('scripts/db-bootstrap.py', "    'migrations/273_auto_no_show.sql',", "    #")],
];

(async () => {
  const { runMutants } = require('./mutant-pool');
  const res = await run(LIVE), bad = res.filter(x => !x[0]);
  if (bad.length) { bad.forEach(x => console.error('  ✗ ' + x[1])); console.error('prove-auto-no-show ❌ ' + bad.length + '/' + res.length + ' توكيداً سقط'); process.exit(1); }
  if (process.argv.indexOf('--self-test') < 0) { console.log('prove-auto-no-show ✅ ' + res.length + ' توكيداً'); return; }
  const anchorless = [];
  MUT.forEach(([name, mut]) => { try { mut(LIVE); } catch (e) { anchorless.push(name + ' (' + e.message + ')'); } });
  const pool = await runMutants(MUT, async ([, mut]) => { let F2; try { F2 = mut(LIVE); } catch (e) { return false; } const r = await run(F2); return r.some(x => !x[0]); });
  const dull = pool.dull.map(i => MUT[i][0]).filter(n => !anchorless.some(a => a.indexOf(n + ' (') === 0)).concat(anchorless);
  if (pool.failed.length) console.error('  ✗ عاملٌ مات بلا تقرير: ' + pool.failed.join());
  if (dull.length || pool.failed.length) { dull.forEach(n => console.error('  ✗ طفرةٌ لم تعضّ: ' + n)); console.error('prove-auto-no-show ❌ ' + pool.bit + '/' + MUT.length + ' طفرات تعضّ'); process.exit(1); }
  console.log('prove-auto-no-show ✅ ' + res.length + ' توكيداً · ' + pool.bit + '/' + MUT.length + ' طفرات تعضّ');
})();
