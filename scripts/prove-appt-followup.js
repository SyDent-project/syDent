/* prove-appt-followup.js — ج2-ب-2: زيارةٌ انتهت بلا علاجٍ مربوط ومريضُها له علاجٌ «قيد الإنجاز» ⇒ سؤالٌ واحد
   «هل كانت متابعةً له؟» على appt-followup.js وsy-modal.js الحيّين (jsdom) فوق قاعدةٍ وهمية بدلالة RLS/M210:
   (١) متى يُسأل ومتى يصمت · (٢) «نعم» = session_followup_add بيوم الموعد وطبيبه ثم ربطُها بالموعد · (٣) «لا» = صفرُ كتابة ·
   (٤) أكثر من علاج ⇒ SyDialog.choose الحقيقي · (٥) الخطّافات الخمسة بالصفحات الثلاث · (٦) الإنجليزية بالمحرّك الحقيقي.
   --self-test: كلُّ طفرةٍ يجب أن تحمّر (mutant-pool). */
'use strict';
const fs = require('fs'), path = require('path'), vm = require('vm');
const ROOT = path.join(__dirname, '..');
let jsdomOk = true; try { require.resolve('jsdom'); } catch (e) { jsdomOk = false; }
if (!jsdomOk) { console.warn('⚠️  jsdom غائبة — تخطّي مثبت متابعة الموعد (npm install jsdom --no-save)'); process.exit(0); }
const { JSDOM, VirtualConsole } = require('jsdom');
const { runMutants } = require('./mutant-pool');

const FILES = ['appt-followup.js', 'sy-modal.js', 'theme.css', 'theme.js', 'i18n-en.js', 'appt-time.js', 'appointments.css', 'index.html', 'appointments.html', 'pp-appt.js', 'patient-profile.html',
  'pp-followup.js', 'scripts/cache-bust.sh', 'scripts/validate.sh'];
const LIVE = {}; FILES.forEach(f => { LIVE[f] = fs.readFileSync(path.join(ROOT, f), 'utf8'); });
const AR = /[؀-ۿ]/;
const TODAY = '2026-11-18';

/* القاعدةُ الوهمية: from(t).select().eq().is().in().limit().maybeSingle() · update().eq().eq() · rpc */
const STUBS = `
  window.__TOASTS = []; window.__RPC = []; window.__UPD = []; window.__Q = []; window.__AUDIT = []; window.__EV = []; window.__ro = false; window.__inactive = false; window.__rpcFail = null; window.__provBad = false;
  window.toDay = function () { return '${TODAY}'; };
  window.showToast = function (m) { window.__TOASTS.push(String(m)); };
  window.logAudit = function (a, o) { window.__AUDIT.push({ a: a, o: o }); };
  window.SyDentSub = { isReadOnly: function () { return window.__ro; } };
  window.SyDentLock = { isDoctorAccountInactive: function () { return window.__inactive; } };
  window.addEventListener('sy:followup-added', function (e) { window.__EV.push(e.detail); });
  window.__DB = { appointments: [], ledger_sessions: [], lab_orders: [], labs: [] }; var __n = 0;
  function Q(t) {
    var q = { t: t, f: [], op: 'select', patch: null, lim: null, one: false };
    var api = {
      select: function () { return api; },
      eq: function (c, v) { q.f.push(function (r) { return String(r[c]) === String(v); }); q.f[q.f.length - 1].k = c + '=' + v; return api; },
      is: function (c, v) { q.f.push(function (r) { return (r[c] == null) === (v === null); }); q.f[q.f.length - 1].k = c + ' is ' + v; return api; },
      in: function (c, vs) { q.f.push(function (r) { return vs.map(String).indexOf(String(r[c])) > -1; }); q.f[q.f.length - 1].k = c + ' in'; return api; },
      not: function (c, op, v) { q.f.push(function (r) { return op === 'is' && v === null ? r[c] != null : true; }); q.f[q.f.length - 1].k = c + ' not ' + op + ' ' + v; return api; },
      limit: function (n) { q.lim = n; return api; },
      order: function (c, o) { q.ord = { c: c, asc: !(o && o.ascending === false) }; return api; },
      maybeSingle: function () { q.one = true; return api; },
      update: function (p) { q.op = 'update'; q.patch = p; return api; },
      then: function (res, rej) {
        window.__Q.push({ t: t, op: q.op, k: q.f.map(function (f) { return f.k; }) });
        var rows = (window.__DB[t] || []).filter(function (r) { return q.f.every(function (f) { return f(r); }); });
        if (q.op === 'update') { window.__UPD.push({ t: t, p: q.patch, k: q.f.map(function (f) { return f.k; }) }); rows.forEach(function (r) { Object.assign(r, q.patch); }); return Promise.resolve({ data: null, error: null }).then(res, rej); }
        if (q.ord) rows = rows.slice().sort(function (x, y) { var a = String(x[q.ord.c] || ''), b = String(y[q.ord.c] || ''); return q.ord.asc ? a.localeCompare(b) : b.localeCompare(a); });
        if (q.lim != null) rows = rows.slice(0, q.lim);
        var data = q.one ? (rows[0] ? JSON.parse(JSON.stringify(rows[0])) : null) : JSON.parse(JSON.stringify(rows));
        return Promise.resolve({ data: data, error: null }).then(res, rej);
      }
    };
    return api;
  }
  window.sb = { from: Q, rpc: function (fn, a) {
    window.__RPC.push({ fn: fn, a: a });
    if (window.__rpcFail) return Promise.resolve({ data: null, error: { message: window.__rpcFail } });
    if (window.__provBad && a.p_provider) return Promise.resolve({ data: null, error: { message: 'followup_provider_invalid' } });
    var dropPlanned = function (id) { var n0 = window.__DB.ledger_sessions.length;
      window.__DB.ledger_sessions = window.__DB.ledger_sessions.filter(function (x) { return !(x.parent_id === id && x.status === 'planned'); }); return n0 - window.__DB.ledger_sessions.length; };
    if (fn === 'lab_order_set_status') {   /* M207: الانتقالُ داخل السلّم وحده */
      var lo = window.__DB.lab_orders.filter(function (x) { return x.id === a.p_order; })[0];
      if (!lo || window.__labFail) return Promise.resolve({ data: null, error: { message: 'lab_status_not_allowed' } });
      lo.status = a.p_status; return Promise.resolve({ data: JSON.parse(JSON.stringify(lo)), error: null });
    }
    if (fn === 'session_followup_set_state') {   /* M241: stopped بسببه · الإنهاءُ يلغي الزيارةَ المخطّطة */
      var sb0 = window.__DB.ledger_sessions.filter(function (x) { return x.id === a.p_session; })[0];
      if (!sb0 || sb0.parent_id || sb0.status !== 'completed') return Promise.resolve({ data: null, error: { message: 'followup_base_invalid' } });
      var dr = (a.p_state === 'closed' || a.p_state === 'stopped') ? dropPlanned(sb0.id) : 0;
      sb0.followup_state = a.p_state; sb0.followup_reason = a.p_state === 'stopped' ? (a.p_reason || null) : null;
      return Promise.resolve({ data: { id: sb0.id, state: sb0.followup_state, reason: sb0.followup_reason, dropped: dr }, error: null });
    }
    var b = window.__DB.ledger_sessions.filter(function (x) { return x.id === a.p_parent; })[0];
    if (fn !== 'session_followup_add' || !b || b.parent_id || b.status !== 'completed') return Promise.resolve({ data: null, error: { message: 'followup_base_invalid' } });
    if (a.p_close) dropPlanned(b.id);
    var c = { id: 'k' + (++__n), doctor_id: b.doctor_id, patient_id: b.patient_id, type: 'متابعة — ' + b.type, description: a.p_step, notes: a.p_notes, cost: 0, date: a.p_date,
      status: 'completed', provider_id: a.p_provider || b.provider_id, parent_id: b.id, appointment_id: null, followup_state: null };
    window.__DB.ledger_sessions.push(c); b.followup_state = a.p_close ? 'closed' : 'open';
    return Promise.resolve({ data: { session: JSON.parse(JSON.stringify(c)), state: b.followup_state }, error: null });
  } };
`;
const A = (id, o) => Object.assign({ id, doctor_id: 'doc', patient_id: 'p1', date: TODAY, provider_id: 'd2', is_planned: false, status: 'confirmed' }, o || {});
const S = (id, o) => Object.assign({ id, doctor_id: 'doc', patient_id: 'p1', type: 'RCT', tooth_num: '36', quadrant: null, arch: null, date: '2026-11-08', cost: 7000, status: 'completed',
  provider_id: 'd1', parent_id: null, followup_state: 'open', appointment_id: null }, o || {});

function boot(F) {
  const errors = [], vc = new VirtualConsole(); vc.on('jsdomError', e => errors.push(String(e && (e.detail || e.message || e))));
  const html = '<!doctype html><html dir="rtl" lang="ar"><body><script>' + STUBS + '</script><script>' + F['sy-modal.js'] + '</script><script>' + F['appt-followup.js'] + '</script></body></html>';
  const dom = new JSDOM(html, { runScripts: 'dangerously', pretendToBeVisual: true, virtualConsole: vc, url: 'http://localhost/' });
  dom.window.__errors = errors;
  return new Promise(res => dom.window.addEventListener('load', () => setTimeout(() => res(dom.window), 10)));
}
const tick = (w, ms) => new Promise(r => w.setTimeout(r, ms || 20));
const dlg = w => w.document.querySelector('.sy-dialog');
const txt = el => (el ? el.textContent : '').replace(/\s+/g, ' ').trim();
async function answer(w, act) {   /* ينتظر الحوار ثم يضغط: 'ok' · 'cancel' · رقمُ خيار */
  for (let i = 0; i < 50 && !dlg(w); i++) await tick(w, 5);
  const d = dlg(w); if (!d) return null;
  const info = { kind: d.getAttribute('data-sy-kind'), title: txt(d.querySelector('.modal-head h3')), msg: txt(d.querySelector('.sy-dialog-msg')),
    msgLines: Array.from(d.querySelector('.sy-dialog-msg') ? d.querySelector('.sy-dialog-msg').childNodes : []).filter(n => n.nodeType === 3).map(n => n.nodeValue.trim()).filter(Boolean),
    ok: txt(d.querySelector('.btn-sy-ok')), cancel: txt(d.querySelector('.btn-sy-cancel')),
    choices: Array.from(d.querySelectorAll('.sy-dialog-choice')).map(b => ({ l: txt(b.querySelector('.sy-dialog-choice-l')), s: txt(b.querySelector('.sy-dialog-choice-s')) })),
    html: d.innerHTML };
  if (act === 'ok') d.querySelector('.btn-sy-ok').click();
  else if (act === 'cancel') d.querySelector('.btn-sy-cancel').click();
  else if (act === 'esc') d.querySelector('[data-sy-close]').click();
  else d.querySelectorAll('.sy-dialog-choice')[act].click();
  return info;
}
function engine(F) {
  const store = { 'sydent.lang': 'en' };
  const el = () => ({ getAttribute: () => null, setAttribute() {}, closest: () => null, nodeName: 'DIV' });
  const ctx = { console, setTimeout: () => 0, localStorage: { getItem: k => store[k] || null, setItem: (k, v) => { store[k] = v; } },
    location: { search: '', pathname: '/appointments.html', reload() {} },
    document: { readyState: 'complete', title: '', documentElement: { classList: { add() {} } }, body: el(), write() {}, querySelector: () => null, getElementById: () => null,
      addEventListener() {}, createTreeWalker: () => ({ nextNode: () => null }), createElement: () => Object.assign(el(), { addEventListener() {} }) },
    MutationObserver: function () { this.observe = () => {}; } };
  ctx.window = ctx; ctx.window.addEventListener = () => {};
  vm.createContext(ctx);
  const theme = F['theme.js'], start = theme.indexOf('/* ── SyI18n'), end = theme.indexOf('})();', start) + 5;
  vm.runInContext(F['i18n-en.js'], ctx); vm.runInContext(theme.slice(start, end), ctx);
  return s => ctx.window.SyI18n.t(s);
}
function extractFunction(src, name) {
  const i = src.indexOf('function ' + name + '('); if (i < 0) return '';
  let j = src.indexOf('{', i), d = 0;
  for (let k = j; k < src.length; k++) { if (src[k] === '{') d++; else if (src[k] === '}') { d--; if (d === 0) return src.slice(i, k + 1); } }
  return '';
}

async function run(F) {
  const out = [], ok = (c, m) => out.push([!!c, m]), bag = [];
  /* كلُّ قسمٍ بمهلة: وعدٌ معلّق (حوارٌ لم يُجب) كان يُفرغ حلقةَ الأحداث فيخرج Node بصمتٍ وبرمز 0 — والصمتُ هنا نجاحٌ كاذب */
  const guard = async (name, fn) => {
    let timer;
    try { await Promise.race([fn(), new Promise((_, rej) => { timer = setTimeout(() => rej(new Error('hung — a dialog or a call never settled')), 10000); })]); }
    catch (e) { ok(false, name + ' — threw: ' + (e && e.message)); }
    finally { clearTimeout(timer); }
  };

  /* (١) سؤالٌ واحد · «نعم» */
  await guard('yes', async () => {
    const w = await boot(F); w.__DB.appointments.push(A('a1')); w.__DB.ledger_sessions.push(S('b1'), S('pl', { status: 'planned', followup_state: null, type: 'Filling' }), S('plain', { followup_state: null, type: 'Consult' }));
    const p = w.SyApptFu.offer('a1'); const q = await answer(w, 'ok'); const qc = await answer(w, 'cancel'); const r = await p; await tick(w);
    /* 18/12/2026: بعد «سجّلها متابعة» — «اكتمل العلاج؟»، و«لا» يُبقيه قيد الإنجاز بلا كتابة */
    ok(qc && qc.kind === 'choose' && qc.title === 'اكتمل العلاج؟' && qc.msgLines[0] === 'هل اكتمل علاج «RCT — سن 36»؟' && qc.choices.length === 1 && qc.choices[0].l === '✅ اكتمل العلاج'
      && qc.cancel === 'لا، يبقى قيد الإنجاز' && !w.__RPC.some(x => x.fn === 'session_followup_set_state') && w.__DB.ledger_sessions.find(x => x.id === 'b1').followup_state === 'open',
      'a recorded follow-up (no lab stage) is followed by «اكتمل العلاج؟»; «لا» keeps the treatment in progress and writes nothing');
    bag.push({ t: qc.title }, { t: qc.cancel }, { t: qc.choices[0].l }); qc.msgLines.forEach(t => bag.push({ t }));
    ok(w.__errors.length === 0, 'boots clean' + (w.__errors.length ? ' — ' + w.__errors[0].slice(0, 120) : ''));
    ok(q && q.kind === 'confirm' && q.title === 'زيارة متابعة؟' && q.msgLines[0] === 'للمريض علاجٌ قيد الإنجاز: «RCT — سن 36».' && q.ok === '🔁 سجّلها متابعة' && q.cancel === 'لا',
      'one treatment in progress ⇒ one plain question naming it (name and place)');
    const c = w.__RPC[0] || { a: {} };
    ok(w.__RPC.length === 1 && c.fn === 'session_followup_add' && JSON.stringify(c.a) === JSON.stringify({ p_parent: 'b1', p_date: TODAY, p_provider: 'd2', p_step: null, p_notes: null, p_close: false }),
      '«نعم» ⇒ one atomic add on the appointment day with the appointment doctor — no money, no place, not closing the treatment');
    const kid = w.__DB.ledger_sessions.find(x => x.parent_id === 'b1');
    ok(kid && kid.appointment_id === 'a1' && w.__UPD.length === 1 && w.__UPD[0].t === 'ledger_sessions' && JSON.stringify(w.__UPD[0].p) === '{"appointment_id":"a1"}' && w.__UPD[0].k.join() === 'id=' + kid.id + ',doctor_id=doc',
      'the follow-up is linked to the appointment (scoped to its clinic) — so it is never asked again');
    ok(r && r.session && r.session.id === kid.id && r.base.id === 'b1' && w.__EV.length === 1 && w.__EV[0].baseId === 'b1' && w.__EV[0].apptId === 'a1' && w.__EV[0].session.appointment_id === 'a1',
      'the result and the «sy:followup-added» event carry the session for the patient card');
    ok(w.__AUDIT.length === 1 && w.__AUDIT[0].a === 'session.create' && /^جلسة متابعة من موعد: RCT — سن 36 \(/.test(w.__AUDIT[0].o.description) && /سُجّلت جلسة متابعة لـ «RCT — سن 36»/.test(w.__TOASTS.slice(-1)[0]),
      'audit trail and toast name the treatment');
    w.__RPC.length = 0; const nQ = w.__Q.length;
    ok(await w.SyApptFu.offer('a1') === null && w.__Q.length === nQ && !dlg(w), 'asked once per appointment on a page (a second trigger does not even read)');
    bag.push({ t: q.title }, { t: q.ok }, { t: q.cancel }); q.msgLines.forEach(t => bag.push({ t })); w.__TOASTS.forEach(t => bag.push({ t }));
    w.close();
  });

  /* (٢) «لا» · الصمت */
  await guard('no', async () => {
    const w = await boot(F); w.__DB.appointments.push(A('a1')); w.__DB.ledger_sessions.push(S('b1'));
    const p = w.SyApptFu.offer('a1'); await answer(w, 'cancel'); const r = await p;
    ok(r === null && w.__RPC.length === 0 && w.__UPD.length === 0 && w.__EV.length === 0 && w.__TOASTS.length === 0, '«لا» writes nothing and says nothing');
    w.close();
    const silent = async (label, appt, sess, pre) => {
      const v = await boot(F); v.__DB.appointments.push(appt); sess.forEach(s => v.__DB.ledger_sessions.push(s)); if (pre) pre(v);
      const r2 = await v.SyApptFu.offer(appt.id); await tick(v, 30);
      ok(r2 === null && !dlg(v) && v.__RPC.length === 0 && v.__UPD.length === 0, 'silent: ' + label);
      v.close();
    };
    await silent('an appointment with any linked session (its treatments were the visit)', A('a2'), [S('b1'), S('x', { followup_state: null, appointment_id: 'a2', status: 'planned' })]);
    await silent('a linked session even if completed', A('a2'), [S('b1'), S('x', { followup_state: null, appointment_id: 'a2' })]);
    await silent('no treatment in progress', A('a3'), [S('b1', { followup_state: null }), S('b2', { followup_state: 'closed' })]);
    await silent('another patient\'s treatment', A('a3'), [S('b1', { patient_id: 'p2' })]);
    await silent('a follow-up already recorded that day for it', A('a4'), [S('b1'), S('k0', { parent_id: 'b1', followup_state: null, date: TODAY, cost: 0 })]);
    await silent('an appointment in the future', A('a5', { date: '2026-11-19' }), [S('b1')]);
    const y = await boot(F); y.__DB.appointments.push(A('ay', { date: '2026-11-17' })); y.__DB.ledger_sessions.push(S('b1'));
    const py = y.SyApptFu.offer('ay'); await answer(y, 'ok'); await answer(y, 'cancel'); await py;
    ok(y.__RPC.length === 1 && y.__RPC[0].a.p_date === '2026-11-17', 'a visit closed the next day is recorded on its appointment day, not today');
    y.close();
    await silent('a planned appointment without a date', A('a6', { date: null, is_planned: true }), [S('b1')]);
    await silent('a treatment that started after the visit', A('a7', { date: '2026-11-05' }), [S('b1')]);
    /* 20/12/2026 (بلاغ المالك): تاجٌ سُجّل من المخطّط (بلا ربطٍ بالموعد) ثم «خرج» ⇒ لا سؤال عنه — بدأ بهذه الزيارة */
    await silent('a treatment started on the visit day itself (charted, not linked to the appointment)', A('a10'), [S('bt', { type: 'Crown PFM', tooth_num: '32', date: TODAY })]);
    const sd = await boot(F); sd.__DB.appointments.push(A('a11')); sd.__DB.ledger_sessions.push(S('bt', { type: 'Crown PFM', tooth_num: '32', date: TODAY }), S('b1'));
    const psd = sd.SyApptFu.offer('a11'); const qsd = await answer(sd, 'cancel'); await psd;
    ok(qsd && qsd.kind === 'confirm' && qsd.msgLines[0] === 'للمريض علاجٌ قيد الإنجاز: «RCT — سن 36».', 'a treatment started that day is left out, an older one in progress is still asked about');
    sd.close();
    await silent('read-only subscription', A('a8'), [S('b1')], v => { v.__ro = true; });
    await silent('inactive doctor account', A('a9'), [S('b1')], v => { v.__inactive = true; });
    await silent('an unknown appointment', A('zz'), [S('b1')], v => { v.__DB.appointments.length = 0; });
  });

  /* (٣) أكثر من علاج ⇒ SyDialog.choose الحقيقي */
  await guard('choose', async () => {
    const w = await boot(F); w.__DB.appointments.push(A('a1'));
    w.__DB.ledger_sessions.push(S('b1'), S('b2', { type: 'Crown PFM', tooth_num: '16', date: '2026-11-10' }), S('b3', { type: 'Denture', tooth_num: null, arch: 'U', date: '2026-11-01' }), S('bx', { type: '<img src=x onerror="window.__xss=1">', tooth_num: null, date: '2026-10-01' }));
    const p = w.SyApptFu.offer('a1'); const q = await answer(w, 1); await answer(w, 'cancel'); const r = await p; await tick(w);
    ok(q && q.kind === 'choose' && q.choices.length === 4 && q.choices[0].l === 'Crown PFM' && q.choices[0].s === 'سن 16 · منذ 10/11/2026' && q.choices[1].l === 'RCT' && q.choices[2].s === 'الفك العلوي · منذ 01/11/2026'
      && q.cancel === 'ليست متابعة' && !/btn-sy-ok/.test(q.html), 'several treatments in progress ⇒ a pick list, newest first, each with its place and start day; no generic «OK»');
    ok(r && r.base.id === 'b1' && w.__RPC.length === 1 && w.__RPC[0].a.p_parent === 'b1', 'picking records the follow-up for the picked treatment only');
    ok(!w.document.querySelector('img[src="x"]') && !w.__xss && /&lt;img/.test(q.html), 'treatment names are escaped in the list');
    bag.push({ t: q.title }, { t: q.msg }, { t: q.cancel }); q.choices.forEach(c => { if (c.s) bag.push({ t: c.s }); });
    w.close();
    const v = await boot(F); v.__DB.appointments.push(A('a1')); v.__DB.ledger_sessions.push(S('b1'), S('b2', { type: 'Crown PFM' }));
    let pv = v.SyApptFu.offer('a1'); await answer(v, 'cancel'); ok(await pv === null && v.__RPC.length === 0, '«ليست متابعة» writes nothing');
    v.__DB.appointments.push(A('a2'));
    pv = v.SyApptFu.offer('a2'); await answer(v, 'esc'); ok(await pv === null && v.__RPC.length === 0 && !dlg(v), 'Escape (the close path) resolves as «no» and removes the dialog');
    let pc = v.SyDialog.choose({ title: 'T', choices: [{ label: 'x' }, { label: 'y', sub: 's' }] }); await answer(v, 'cancel'); const rc1 = await pc;
    pc = v.SyDialog.choose({ title: 'T', choices: [{ label: 'x' }, { label: 'y' }] }); await answer(v, 1); const rc2 = await pc;
    ok(rc1 === null && rc2 === 1 && !dlg(v), 'SyDialog.choose resolves the picked index, and exactly null when cancelled');
    v.close();
  });

  /* (٣-ب) ج2-ج: مراحلُ المخبر (M206) — موعدُ المرحلة يقترح علاجَها أولاً واسمُها خطوةُ المتابعة */
  await guard('lab', async () => {
    const L = (id, o) => Object.assign({ id, doctor_id: 'doc', patient_id: 'p1', session_id: 'bd', appointment_id: null, stages: null, stage_idx: null, status: 'sent', work_type: 'Full denture' }, o || {});
    const ST = [{ k: 'bite', n: 'تسجيل العضة', appt: 'a0', received: '2026-11-10' }, { k: 'tryin', n: 'تجربة الأسنان', appt: 'a1' }, { k: 'fit', n: 'تسليم' }];
    const DEN = () => S('bd', { type: 'Denture', tooth_num: null, arch: 'U', followup_state: null, date: '2026-11-01' });
    let w = await boot(F); w.__DB.appointments.push(A('a1')); w.__DB.ledger_sessions.push(DEN()); w.__DB.lab_orders.push(L('o1', { stages: ST, stage_idx: 1, appointment_id: 'a1' }));
    let p = w.SyApptFu.offer('a1'); let q = await answer(w, 'ok'); await p;
    ok(q && q.kind === 'confirm' && q.msgLines[0] === 'مرحلة المخبر «تجربة الأسنان» لعلاج «Denture — الفك العلوي».' && w.__RPC.length === 1 && w.__RPC[0].a.p_parent === 'bd' && w.__RPC[0].a.p_step === 'تجربة الأسنان',
      'the current stage\'s appointment: its treatment is asked about by stage name (even before it is «قيد الإنجاز»), and the stage becomes the follow-up step');
    ok(/جلسة متابعة من موعد: Denture — الفك العلوي — تجربة الأسنان/.test((w.__AUDIT[0] || { o: {} }).o.description) && w.__AUDIT[0].o.newValue.step === 'تجربة الأسنان', 'audit carries the stage');
    ok(w.__RPC[0].a.p_close === false && !dlg(w) && w.__EV[0].state === 'open', 'a middle stage asks nothing more and keeps the treatment in progress');
    q.msgLines.forEach(t => bag.push({ t }));
    w.close();
    /* 20/12/2026: قاعدةُ «بدأ بهذه الزيارة» لا تمسّ مرحلةَ المخبر — موعدُ المرحلة يحكم ولو بدأ العلاجُ يومَه */
    w = await boot(F); w.__DB.appointments.push(A('a12')); w.__DB.ledger_sessions.push(S('bs', { type: 'Crown PFM', tooth_num: '32', date: TODAY })); w.__DB.lab_orders.push(L('o9', { session_id: 'bs', appointment_id: 'a12', work_type: 'Crown' }));
    p = w.SyApptFu.offer('a12'); q = await answer(w, 'cancel'); await p;
    ok(q && q.kind === 'confirm' && /^مرحلة المخبر «تسليم»/.test(q.msgLines[0]), 'a lab stage booked on this appointment is still asked about even if its treatment started the same day');
    w.close();
    w = await boot(F); w.__DB.appointments.push(A('a0', { date: '2026-11-12' })); w.__DB.ledger_sessions.push(DEN()); w.__DB.lab_orders.push(L('o1', { stages: ST, stage_idx: 1, appointment_id: 'a1' }));
    p = w.SyApptFu.offer('a0'); await answer(w, 'ok'); await p;
    ok(w.__RPC.length === 1 && w.__RPC[0].a.p_step === 'تسجيل العضة' && w.__RPC[0].a.p_date === '2026-11-12', 'an earlier stage\'s appointment is found through the stage list (closed later) — its own name and day');
    w.close();
    w = await boot(F); w.__DB.appointments.push(A('a2')); w.__DB.ledger_sessions.push(S('b2', { type: 'Crown PFM', tooth_num: '16', followup_state: 'open' })); w.__DB.lab_orders.push(L('o2', { session_id: 'b2', appointment_id: 'a2', work_type: 'Crown' }));
    p = w.SyApptFu.offer('a2'); await answer(w, 'ok'); let q2 = await answer(w, 'cancel'); let r2 = await p;
    ok(w.__RPC.length === 1 && w.__RPC[0].a.p_parent === 'b2' && w.__RPC[0].a.p_step === 'تسليم' && q2 && q2.title === 'اكتمل العلاج؟' && w.__RPC[0].a.p_close === false && r2 && w.__EV[0].state === 'open',
      'a one-trip lab order: its appointment is the fitting visit (the last stage) — «اكتمل العلاج؟» asked; «لا» keeps it in progress');
    w.close();
    /* قرارُ المالك (18/11/2026): آخرُ مرحلة ⇒ «اكتمل العلاج؟» */
    w = await boot(F); w.__DB.appointments.push(A('a3')); w.__DB.ledger_sessions.push(DEN());
    w.__DB.lab_orders.push(L('o1', { stages: [ST[0], Object.assign({}, ST[1], { appt: 'a1' }), ST[2]], stage_idx: 2, appointment_id: 'a3', status: 'received' }));
    p = w.SyApptFu.offer('a3'); const q1 = await answer(w, 'ok'); q2 = await answer(w, 'ok'); r2 = await p; await tick(w);
    ok(q1 && /«تسليم»/.test(q1.msgLines[0]) && q2 && q2.kind === 'confirm' && q2.title === 'اكتمل العلاج؟' && q2.msgLines[0] === 'هذه آخر مرحلة مخبر («تسليم») لعلاج «Denture — الفك العلوي».'
      && q2.msgLines[1] === 'هل اكتمل العلاج؟' && q2.ok === '✅ اكتمل العلاج' && q2.cancel === 'لا، ما زال قيد الإنجاز',
      'the last stage\'s visit: after «سجّلها متابعة» comes «اكتمل العلاج؟» naming the stage and the treatment');
    ok(w.__RPC.length === 1 && w.__RPC[0].a.p_close === true && w.__RPC[0].a.p_step === 'تسليم' && r2 && w.__EV[0].state === 'closed'
      && /\(اكتمل العلاج\)$/.test(w.__AUDIT[0].o.description) && w.__AUDIT[0].o.newValue.closed === true && /واكتمل العلاج$/.test(w.__TOASTS.slice(-1)[0] || ''),
      '«اكتمل» records the visit and closes the treatment in the same atomic call (event, audit and toast say so)');
    [q2.title, q2.ok, q2.cancel].concat(q2.msgLines).forEach(t => bag.push({ t })); bag.push({ t: w.__TOASTS.slice(-1)[0] });
    w.close();
    w = await boot(F); w.__DB.appointments.push(A('a3')); w.__DB.ledger_sessions.push(DEN());
    w.__DB.lab_orders.push(L('o1', { stages: ST, stage_idx: 2, appointment_id: 'a3', status: 'received' }));
    p = w.SyApptFu.offer('a3'); await answer(w, 'cancel'); r2 = await p; await tick(w, 30);
    ok(r2 === null && !dlg(w) && w.__RPC.length === 0, 'not a follow-up ⇒ no completion question either');
    w.close();
    w = await boot(F); w.__DB.appointments.push(A('a3')); w.__DB.ledger_sessions.push(DEN());
    w.__DB.lab_orders.push(L('o1', { stages: [ST[0], ST[1], Object.assign({}, ST[2], { appt: 'a3' })], stage_idx: 2, appointment_id: null, status: 'delivered' }));
    p = w.SyApptFu.offer('a3'); await answer(w, 'ok'); q2 = await answer(w, 'ok'); await p;
    ok(q2 && q2.title === 'اكتمل العلاج؟' && w.__RPC.length === 1 && w.__RPC[0].a.p_close === true, 'the last stage found through the stage list (no current appointment) is also final');
    w.close();
    const silentLab = async (label, base, order) => {
      const v = await boot(F); v.__DB.appointments.push(A('a1')); v.__DB.ledger_sessions.push(base); v.__DB.lab_orders.push(order);
      const r = await v.SyApptFu.offer('a1'); await tick(v, 30);
      ok(r === null && !dlg(v) && v.__RPC.length === 0, 'lab, silent: ' + label); v.close();
    };
    await silentLab('a treatment already complete («اكتمل»)', Object.assign(DEN(), { followup_state: 'closed' }), L('o1', { stages: ST, stage_idx: 1, appointment_id: 'a1' }));
    await silentLab('a treatment still planned (no follow-up of a planned row)', Object.assign(DEN(), { status: 'planned' }), L('o1', { stages: ST, stage_idx: 1, appointment_id: 'a1' }));
    await silentLab('a cancelled order', DEN(), L('o1', { stages: ST, stage_idx: 1, appointment_id: 'a1', status: 'cancelled' }));
    await silentLab('a draft order', DEN(), L('o1', { stages: ST, stage_idx: 1, appointment_id: 'a1', status: 'draft' }));
    await silentLab('another patient\'s order', DEN(), L('o1', { stages: ST, stage_idx: 1, appointment_id: 'a1', patient_id: 'p2' }));
    await silentLab('an order without a session', DEN(), L('o1', { stages: ST, stage_idx: 1, appointment_id: 'a1', session_id: null }));
    await silentLab('an order for another appointment', DEN(), L('o1', { stages: [ST[0], Object.assign({}, ST[1], { appt: 'zz' }), ST[2]], stage_idx: 1, appointment_id: 'zz' }));
    w = await boot(F); w.__DB.appointments.push(A('a1')); w.__DB.ledger_sessions.push(S('b1', { date: '2026-11-15' }), DEN()); w.__DB.lab_orders.push(L('o1', { stages: ST, stage_idx: 1, appointment_id: 'a1' }));
    p = w.SyApptFu.offer('a1'); q = await answer(w, 0); await p;
    ok(q && q.kind === 'choose' && q.choices.length === 2 && q.choices[0].l === 'Denture' && q.choices[0].s === 'مرحلة المخبر: تجربة الأسنان · الفك العلوي · منذ 01/11/2026' && q.choices[1].l === 'RCT'
      && w.__RPC[0].a.p_parent === 'bd' && w.__RPC[0].a.p_step === 'تجربة الأسنان', 'with another treatment in progress: the stage\'s treatment comes first, named by its stage');
    q.choices.forEach(c => { if (c.s) bag.push({ t: c.s }); });
    w.close();
    w = await boot(F); w.__DB.appointments.push(A('a1')); w.__DB.ledger_sessions.push(S('b1'));
    w.sb.from = (orig => t => t === 'lab_orders' ? { select() { return this; }, eq() { return this; }, not() { return this; }, then: r => Promise.resolve({ data: null, error: { message: 'boom' } }).then(r) } : orig(t))(w.sb.from);
    p = w.SyApptFu.offer('a1'); q = await answer(w, 'cancel'); await p;
    ok(q && q.kind === 'confirm' && /للمريض علاجٌ قيد الإنجاز/.test(q.msg), 'a failed lab read only drops the lab hint — the plain question still comes');
    w.close();
  });

  /* (٤) الإخفاق */
  await guard('fail', async () => {
    const w = await boot(F); w.__DB.appointments.push(A('a1')); w.__DB.ledger_sessions.push(S('b1'));
    w.__provBad = true; let p = w.SyApptFu.offer('a1'); await answer(w, 'ok'); await answer(w, 'cancel'); let r = await p;
    ok(r && w.__RPC.length === 2 && w.__RPC[0].a.p_provider === 'd2' && w.__RPC[1].a.p_provider === null, 'an appointment doctor no longer in the clinic ⇒ retried with the treatment doctor');
    w.close();
    const v = await boot(F); v.__DB.appointments.push(A('a1')); v.__DB.ledger_sessions.push(S('b1'));
    v.__rpcFail = 'followup_base_invalid'; p = v.SyApptFu.offer('a1'); await answer(v, 'ok'); r = await p;
    ok(r === null && v.__UPD.length === 0 && v.__EV.length === 0 && /تعذّر تسجيل جلسة المتابعة/.test(v.__TOASTS.slice(-1)[0] || ''), 'a refused add links nothing, announces nothing and says where to record it');
    bag.push({ t: v.__TOASTS.slice(-1)[0] });
    v.__DB.appointments.push(A('a2')); v.sb.from = () => { throw new Error('offline'); };
    ok(await v.SyApptFu.offer('a2') === null, 'a read that throws is swallowed — the visit stamp is never blocked');
    v.close();
  });

  /* (٥) الخطّافات والأسلاك */
  await guard('hooks', async () => {
    const AT = F['appt-time.js'], IX = F['index.html'], AP = F['appointments.html'], PA = F['pp-appt.js'], PP = F['patient-profile.html'];
    const rat = extractFunction(AT, 'recordApptTime'), sdn = extractFunction(AT, 'apptStampDone'), dcc = extractFunction(AT, 'dismissedConfirmComplete');
    /* M277: ما بعد نجاح الختم صار apptStampDone — يناديه recordApptTime بعد الكتابة، و«خرج + إكمال المحدد» حين كتب الإكمالُ الختمَ فعلاً */
    ok(/if \(fieldKey === 'dismissed_at' && window\.SyApptFu\) window\.SyApptFu\.offer\(apptId\);\s+\/\*[^*]*\*\/\s*\}$/.test(sdn) && sdn.indexOf('SyApptFu.offer') > sdn.indexOf('render();')
      && /apptStampDone\(apptId, fieldKey, patch\[fieldKey\]\);\s+return true;/.test(rat) && rat.indexOf('apptStampDone(') > rat.lastIndexOf("update(patch)")
      && /else if \(dismissOpts\.stampedAt\) apptStampDone\(apptId, 'dismissed_at', dismissOpts\.stampedAt, dismissOpts\.stampAudited\);/.test(dcc) && (dcc.match(/apptStampDone\(/g) || []).length === 1,
      'appointments page «خرج»: asked after the stamp succeeded (recordApptTime after its write · the completion flow only when it wrote the stamp)');
    const rd = extractFunction(IX, 'recordDashApptTime');
    ok(/if \(fieldKey === 'dismissed_at' && window\.SyApptFu\) window\.SyApptFu\.offer\(apptId\);/.test(rd) && rd.indexOf('SyApptFu.offer') > rd.indexOf('renderTodayApptsCard();'), 'dashboard «خرج»: asked after the stamp succeeded');
    const ps = extractFunction(PA, '_ppApptStamp_inner');
    ok(/if \(fieldKey === 'dismissed_at' && !offline && window\.SyApptFu\) window\.SyApptFu\.offer\(apptId\);/.test(ps) && ps.indexOf('SyApptFu.offer') > ps.indexOf("res.data.length !== 1"), 'patient card «خرج»: asked after the stamp succeeded (online only)');
    const sa = extractFunction(PA, 'saveAppt') || extractFunction(PA, '_saveAppt_inner');
    ok(/var _fuPrevSt = editingApptId \?/.test(PA) && /if \(savedRow && savedRow\.id && savedRow\.status === 'completed' && _fuPrevSt !== 'completed' && window\.SyApptFu\) window\.SyApptFu\.offer\(savedRow\.id\);/.test(PA)
      && PA.indexOf('SyApptFu.offer(savedRow.id)') > PA.indexOf('commitPendingAttachmentsPP(savedRow.id'), 'patient card save: asked when the appointment just became «مكتمل», after its treatments were linked');
    ok(/var _fuOfferId = \(apptData\.status === 'completed' && _wlOrig && _wlOrig\.status !== 'completed'\) \? editingId : null;/.test(AP) && AP.indexOf('var _fuOfferId') < AP.indexOf('portalApproveSaved(window._portalApproveCtx, apptData);')
      && /await loadAppointments\(\);\s+if \(_fuOfferId && window\.SyApptFu\) window\.SyApptFu\.offer\(_fuOfferId\);/.test(AP), 'appointments page save: asked when the appointment just became «مكتمل» (id kept before the window clears it)');
    ['appointments.html', 'index.html', 'patient-profile.html'].forEach(f => {
      const s = F[f], i = s.indexOf('<script src="sy-modal.js?v='), j = s.indexOf('<script src="appt-followup.js?v=');
      ok(i > -1 && j > i && (s.match(/appt-followup\.js\?v=/g) || []).length === 1, f + ': loads appt-followup.js once, after sy-modal.js');
    });
    ok(F['scripts/cache-bust.sh'].split('appt-followup\\.js|').length === 3 && /appt-followup\.js · /.test(F['scripts/cache-bust.sh']), 'appt-followup.js is a cache-busted asset');
    ok(/prove-appt-followup\.js" --self-test/.test(F['scripts/validate.sh']), 'the prover is in the gate with its mutations');
    const fl = extractFunction(F['pp-followup.js'], 'fuOnAdded');
    ok(/k\.patient_id !== patientId\) return;/.test(fl) && /sessions\.unshift\(k\)/.test(fl) && /base\.followup_state = d\.state \|\| 'open';/.test(fl) && /fuRerender\(\);/.test(fl)
      && /window\.addEventListener\('sy:followup-added', fuOnAdded\);/.test(F['pp-followup.js']), 'the patient card shows the new follow-up at once (its own patient only)');
    const SM = F['sy-modal.js'];
    ok(/choose:  function \(o\) \{ return open\('choose', o \|\| \{\}\); \}/.test(SM) && /if \(b\.getAttribute\('data-sy-act'\) === 'pick'\) \{ finish\(parseInt\(b\.getAttribute\('data-sy-i'\), 10\)\); return; \}/.test(SM)
      && /\.sy-dialog \.sy-dialog-choice \{/.test(F['theme.css']), 'SyDialog.choose is part of the shared dialog kit, styled in theme.css');
  });

  /* (٥-ب) M241 (مراجعة 4/12/2026): «توقّف» لا يُقترح · «اكتمل العلاج؟» يسمّي الزيارةَ المخطّطة · offerStop بعد قلعٍ أُنجز */
  await guard('m241', async () => {
    const ST = [{ k: 'bite', n: 'تسجيل العضة' }, { k: 'tryin', n: 'تجربة الأسنان' }, { k: 'fit', n: 'تسليم' }];
    const L = (id, o) => Object.assign({ id, doctor_id: 'doc', patient_id: 'p1', session_id: 'bd', appointment_id: null, stages: null, stage_idx: 0, status: 'sent', work_type: 'Denture' }, o || {});
    const DEN = o => S('bd', Object.assign({ type: 'Denture', tooth_num: null, arch: 'U', followup_state: 'open', date: '2026-11-01' }, o || {}));
    /* علاجٌ توقّف لا يُسأل عنه — لا كعلاجٍ قيد الإنجاز ولا لمرحلة مخبره */
    let w = await boot(F); w.__DB.appointments.push(A('a1')); w.__DB.ledger_sessions.push(S('b1', { followup_state: 'stopped', followup_reason: 'X' }), DEN({ followup_state: 'stopped' }));
    w.__DB.lab_orders.push(L('o1', { stages: ST, stage_idx: 1, appointment_id: 'a1' }));
    let r = await w.SyApptFu.offer('a1'); await tick(w, 30);
    ok(r === null && !dlg(w) && w.__RPC.length === 0, 'a stopped treatment is never offered — neither as a treatment in progress nor for its lab stage');
    w.close();
    /* «اكتمل العلاج؟» بآخر مرحلة وللعلاج زيارةٌ مخطّطة: تُقال، و«نعم» يلغيها بالنداء نفسه */
    w = await boot(F); w.__DB.appointments.push(A('a1'));
    w.__DB.ledger_sessions.push(DEN(), S('kp', { parent_id: 'bd', status: 'planned', date: '2026-12-01', followup_state: null, cost: 0, tooth_num: null }), S('kd', { parent_id: 'bd', date: '2026-11-05', followup_state: null, cost: 0, tooth_num: null }),
      S('ko', { parent_id: 'other', status: 'planned', date: '2026-12-09', followup_state: null, cost: 0, tooth_num: null }));
    w.__DB.lab_orders.push(L('o1', { stages: ST, stage_idx: 2, appointment_id: 'a1' }));
    let p = w.SyApptFu.offer('a1'); await answer(w, 'ok'); let q = await answer(w, 'ok'); await p;
    ok(q && q.title === 'اكتمل العلاج؟' && q.msgLines.some(x => x === 'زيارته المخطّطة (01/12/2026) تُلغى، وموعدها يبقى في المواعيد.') && w.__RPC[0].a.p_close === true
      && !w.__DB.ledger_sessions.some(x => x.id === 'kp') && w.__EV[0].state === 'closed', '«اكتمل العلاج؟» names the one planned visit of this treatment that closing cancels (not a done visit, not another treatment\'s)');
    q.msgLines.forEach(x => bag.push({ t: x }));
    w.close();
    w = await boot(F); w.__DB.appointments.push(A('a1')); w.__DB.ledger_sessions.push(DEN()); w.__DB.lab_orders.push(L('o1', { stages: ST, stage_idx: 2, appointment_id: 'a1' }));
    p = w.SyApptFu.offer('a1'); await answer(w, 'ok'); q = await answer(w, 'cancel'); await p;
    ok(q && !q.msgLines.some(x => /تُلغى/.test(x)), 'no planned visit: the question says nothing about cancelling');
    w.close();

    /* offerStop: قلعٌ أُنجز لسنٍّ عليه علاجٌ قيد الإنجاز */
    const seed = v => { v.__DB.ledger_sessions.push(S('b1'), S('b2', { tooth_num: '16', type: 'Crown' }), S('b3', { tooth_num: '46', followup_state: 'closed' }), S('bo', { patient_id: 'p2' }),
      S('x1', { type: 'Extraction', tooth_num: '36', followup_state: null, cost: 100 }), S('kp', { parent_id: 'b1', status: 'planned', date: '2026-12-02', followup_state: null, cost: 0, tooth_num: null })); };
    w = await boot(F); seed(w);
    p = w.SyApptFu.offerStop('doc', 'p1', ['36', '46'], ['x1']); q = await answer(w, 'ok'); r = await p; await tick(w, 30);
    const b1 = () => w.__DB.ledger_sessions.find(x => x.id === 'b1');
    ok(q && q.kind === 'confirm' && q.title === 'علاج قيد الإنجاز على السن المقلوع' && q.msgLines[0] === 'للسن المقلوع علاجٌ قيد الإنجاز: «RCT — سن 36».' && q.msgLines[1] === 'هل يُسجَّل «توقّف العلاج» بسبب «قُلع السن»؟'
      && /تُلغى/.test(q.msgLines[2] || '') && q.ok === '⏹ توقّف العلاج' && q.cancel === 'يبقى قيد الإنجاز',
      'offerStop: one question naming the treatment on the extracted tooth, the reason and the planned visit it cancels');
    ok(r === 1 && w.__RPC.length === 1 && w.__RPC[0].fn === 'session_followup_set_state' && w.__RPC[0].a.p_session === 'b1' && w.__RPC[0].a.p_state === 'stopped' && w.__RPC[0].a.p_reason === 'قُلع السن'
      && b1().followup_state === 'stopped' && !w.__DB.ledger_sessions.some(x => x.id === 'kp') && w.__DB.ledger_sessions.find(x => x.id === 'b2').followup_state === 'open'
      && w.__DB.ledger_sessions.find(x => x.id === 'b3').followup_state === 'closed' && w.__DB.ledger_sessions.find(x => x.id === 'bo').followup_state === 'open',
      'yes: that treatment alone is recorded «توقّف» with «قُلع السن» (another tooth, a complete treatment and another patient are untouched)');
    ok(w.__AUDIT.length === 1 && w.__AUDIT[0].a === 'session.edit' && /توقّف العلاج: RCT — سن 36 — السبب: قُلع السن/.test(w.__AUDIT[0].o.description) && /سُجّل توقّف العلاج/.test(w.__TOASTS.slice(-1)[0]), 'logged and confirmed');
    const qs = w.__Q.filter(x => x.t === 'ledger_sessions' && x.op === 'select')[0];
    ok(qs && ['doctor_id=doc', 'patient_id=p1', 'followup_state=open', 'parent_id is null', 'status=completed', 'tooth_num in'].every(k => qs.k.indexOf(k) > -1), 'the read is scoped: clinic, patient, in progress, base rows, those teeth');
    q.msgLines.forEach(x => bag.push({ t: x })); bag.push({ t: q.title }, { t: q.ok }, { t: q.cancel }, { t: w.__TOASTS.slice(-1)[0] });
    w.close();
    w = await boot(F); seed(w); p = w.SyApptFu.offerStop('doc', 'p1', ['36'], ['x1']); await answer(w, 'cancel'); r = await p;
    ok(r === 0 && w.__RPC.length === 0 && w.__DB.ledger_sessions.find(x => x.id === 'b1').followup_state === 'open', '«يبقى قيد الإنجاز»: nothing is written');
    w.close();
    const quiet = async (label, prep, args) => {
      const v = await boot(F); seed(v); if (prep) prep(v);
      const out = await v.SyApptFu.offerStop.apply(null, args || ['doc', 'p1', ['36'], ['x1']]); await tick(v, 30);
      ok(out === 0 && !dlg(v) && v.__RPC.length === 0, 'offerStop, silent: ' + label); v.close();
    };
    await quiet('read-only subscription', v => { v.__ro = true; });
    await quiet('inactive account', v => { v.__inactive = true; });
    await quiet('no extracted tooth', null, ['doc', 'p1', [], []]);
    await quiet('a tooth with nothing in progress', null, ['doc', 'p1', ['11'], []]);
    await quiet('a tooth whose treatment is complete', null, ['doc', 'p1', ['46'], []]);
    await quiet('the treatment is the excepted row itself', null, ['doc', 'p1', ['36'], ['b1']]);
    await quiet('another patient', null, ['doc', 'p9', ['36'], []]);
    w = await boot(F); seed(w); w.__rpcFail = 'boom'; p = w.SyApptFu.offerStop('doc', 'p1', ['36'], ['x1']); await answer(w, 'ok'); r = await p;
    ok(r === 0 && w.__AUDIT.length === 0 && /تعذّر تسجيل توقّف العلاج/.test(w.__TOASTS.slice(-1)[0]), 'a failed write: nothing is claimed, and the doctor is pointed to the patient file');
    bag.push({ t: w.__TOASTS.slice(-1)[0] });
    w.close();
    ok(F['appt-followup.js'].indexOf("'زيارته المخطّطة (' + dmy(kids[0].date) + ') تُلغى، وموعدها يبقى في المواعيد.'") > -1
      && F['pp-followup.js'].indexOf("'زيارته المخطّطة (' + fuDate(kids[0].date) + ') تُلغى، وموعدها يبقى في المواعيد.'") > -1, 'the cancel note is the patient card\'s sentence, word for word');
  });

  /* (٥-ج) 18/12/2026 (طلب المالك): اسمُ الزيارة بخطوتها · closeAfter («اكتمل العلاج؟» — يسأل قبل إلغاء الزيارات ومع طلب المخبر) */
  await guard('close', async () => {
    let w = await boot(F);
    const N = w.SyApptFu.name;
    ok(N({ parent_id: 'b', type: 'متابعة — بتر لب', description: 'غسل أقنية' }) === 'متابعة: غسل أقنية — بتر لب'
      && N({ parent_id: 'b', type: 'متابعة — بتر لب', description: '  ' }) === 'زيارة متابعة — بتر لب'
      && N({ parent_id: 'b', type: 'متابعة — بتر لب', description: null }) === 'زيارة متابعة — بتر لب'
      && N({ parent_id: 'b', type: 'Crown', description: 'تجربة' }) === 'متابعة: تجربة — Crown'
      && N({ parent_id: null, type: 'Filling', description: 'x' }) === 'Filling' && N({ type: '', description: 'وصف' }) === 'وصف' && N(null) === 'علاج',
      'name(): a follow-up reads «متابعة: <step> — <treatment>» (no step ⇒ «زيارة متابعة — <treatment>»); any other session keeps its own name');
    ['متابعة: غسل أقنية — RCT', 'زيارة متابعة — RCT', 'متابعة: تجربة — Crown'].forEach(t => bag.push({ t }));
    /* قرارُ المالك (18/12): «اكتمل» افتراضاً لخطوةٍ نهائية لنوع العلاج وحده */
    w.TREATMENTS = [{ name: 'RCT', category: 'endodontics' }, { name: 'Crown', category: 'prosthodontics' }, { name: 'Pulpo', category: 'pediatric' }, { name: 'Ortho', category: 'orthodontics' }, { name: 'Impl', category: 'implantology' }];
    const FS = w.SyApptFu.finalStep;
    ok(FS({ type: 'RCT' }, 'حشو أقنية') && FS({ type: 'RCT' }, 'ترميم نهائي') && FS({ type: 'RCT' }, 'تحضير أقنية · حشو أقنية') && FS({ type: 'Crown' }, 'إلصاق نهائي') && FS({ type: 'Impl' }, 'تركيب التاج')
      && !FS({ type: 'RCT' }, 'غسل أقنية') && !FS({ type: 'RCT' }, '') && !FS({ type: 'RCT' }, null) && !FS({ type: 'Impl' }, 'فك القطب') && !FS({ type: 'Pulpo' }, 'مراجعة')
      && !FS({ type: 'Ortho' }, 'مراجعة دورية') && !FS({ type: 'Unknown' }, 'حشو أقنية') && !FS(null, 'حشو أقنية'),
      'finalStep(): a final step of the treatment\'s own category only (combined steps read one by one); middle steps, no step, unknown or step-less categories ⇒ not final');
    w.getTreatment = k => k === 'rc' ? { category: 'endodontics' } : null;
    ok(FS({ type: 'اسم آخر', treatment_key: 'rc' }, 'حشو أقنية'), 'finalStep(): the treatment key wins over the name');
    /* بند ٣ (22/12/2026): «إعادة إلصاق» تُنهي زيارةَ التاج والجسر والفينير وتاجِ الزرعة · الـ Inlay/Onlay بخطوات التعويضات الثابتة */
    w.TREATMENTS = w.TREATMENTS.concat([{ name: 'Veneer', category: 'prosth_cosmetic', resto_kind: 'veneer' }, { name: 'Inlay', category: 'restorative', resto_kind: 'inlay' }, { name: 'Onlay', category: 'restorative', resto_kind: 'onlay' }, { name: 'Fill', category: 'restorative' }]);
    ok(FS({ type: 'Crown' }, 'إعادة إلصاق') && FS({ type: 'Veneer' }, 'إعادة إلصاق') && FS({ type: 'Impl' }, 'إعادة إلصاق') && FS({ type: 'Inlay' }, 'إلصاق نهائي') && FS({ type: 'Onlay' }, 'إعادة إلصاق')
      && !FS({ type: 'Inlay' }, 'طبعة') && !FS({ type: 'Fill' }, 'إلصاق نهائي') && !FS({ type: 'RCT' }, 'إعادة إلصاق'),
      'finalStep(): «إعادة إلصاق» ends a crown, veneer or implant-crown visit; an inlay/onlay ends with the fixed-prosthesis steps (a filling does not)');
    /* المرآة: كلُّ خطوةٍ نهائية موجودةٌ بقائمة خطوات نوعها ببطاقة المريض (FU_STEPS) — لا تنجرف */
    const fsrc = F['appt-followup.js'], fi = fsrc.indexOf('var FU_FINAL = {'), FIN = vm.runInNewContext('(' + fsrc.slice(fi + 'var FU_FINAL = '.length, fsrc.indexOf('};', fi) + 1) + ')');
    const psrc = F['pp-followup.js'], pi = psrc.indexOf('var FU_STEPS = {'), STEPS = vm.runInNewContext('(' + psrc.slice(pi + 'var FU_STEPS = '.length, psrc.indexOf('};', pi) + 1) + ')');
    ok(Object.keys(FIN).length >= 6 && Object.keys(FIN).every(c => Array.isArray(STEPS[c]) && FIN[c].every(x => STEPS[c].indexOf(x) > -1)),
      'every final step is one of its category\'s step chips (pp-followup FU_STEPS) — the two lists cannot drift');   /* اسمُ العلاج بيانُ العيادة — يبقى كما كُتب */
    w.close();
    const KP = (id, d, o) => S(id, Object.assign({ parent_id: 'b1', status: 'planned', date: d, followup_state: null, cost: 0, tooth_num: null }, o || {}));
    const KD = (id) => S(id, { parent_id: 'b1', status: 'completed', date: '2026-11-15', followup_state: null, cost: 0, tooth_num: null });
    const LO = (id, o) => Object.assign({ id, doctor_id: 'doc', patient_id: 'p1', session_id: 'b1', appointment_id: null, stages: null, stage_idx: null, status: 'received', work_type: 'Zirconia crown', lab_id: 'L1' }, o || {});
    const st = v => v.__DB.ledger_sessions.find(x => x.id === 'b1').followup_state;
    /* (أ) قرارُ «اكتمل» من النافذة · لا زيارةَ باقية ولا مخبر ⇒ يُغلق بلا سؤال */
    w = await boot(F); w.__DB.ledger_sessions.push(S('b1'), KD('k1'));
    let r = await w.SyApptFu.closeAfter('b1', { doctorId: 'doc', patientId: 'p1', ask: false }); await tick(w, 30);
    ok(r === true && !dlg(w) && w.__RPC.length === 1 && w.__RPC[0].fn === 'session_followup_set_state' && JSON.stringify(w.__RPC[0].a) === '{"p_session":"b1","p_state":"closed"}' && st(w) === 'closed'
      && w.__AUDIT.length === 1 && w.__AUDIT[0].a === 'session.edit' && w.__AUDIT[0].o.description === 'اكتمال العلاج: RCT — سن 36' && w.__TOASTS.slice(-1)[0] === '✅ اكتمل علاج «RCT — سن 36»',
      'chosen «اكتمل» with nothing left: closed at once (one atomic call, audit and toast name it)');
    bag.push({ t: w.__TOASTS.slice(-1)[0] });
    const qr = w.__Q.filter(x => x.t === 'ledger_sessions' && x.op === 'select');
    ok(qr.length === 2 && ['doctor_id=doc', 'id=b1'].every(k => qr[0].k.indexOf(k) > -1) && ['doctor_id=doc', 'parent_id=b1', 'status=planned'].every(k => qr[1].k.indexOf(k) > -1)
      && w.__Q.some(x => x.t === 'lab_orders' && ['doctor_id=doc', 'session_id=b1', 'status in'].every(k => x.k.indexOf(k) > -1)), 'the reads are scoped: clinic, this treatment, its planned visits, its lab orders');
    w.close();
    /* (ب) «تسألني قبل»: زيارةٌ مخطّطة باقية ⇒ سؤال · «لا» = يبقى قيد الإنجاز بلا كتابة */
    w = await boot(F); w.__DB.ledger_sessions.push(S('b1'), KD('k1'), KP('k2', '2026-12-01'), KP('k3', '2026-12-08'), KP('kx', '2026-12-03', { parent_id: 'other' }));
    let p = w.SyApptFu.closeAfter('b1', { doctorId: 'doc', patientId: 'p1', ask: false }); let q = await answer(w, 'cancel'); r = await p;
    ok(q && q.kind === 'choose' && q.title === 'اكتمل العلاج؟' && q.msgLines[0] === 'هل اكتمل علاج «RCT — سن 36»؟' && q.msgLines[1] === 'زياراته المخطّطة (2) تُلغى، ومواعيدها تبقى في المواعيد.'
      && q.choices.length === 1 && q.cancel === 'لا، يبقى قيد الإنجاز', 'planned visits left: asked first, naming how many closing cancels (this treatment\'s only)');
    ok(r === false && w.__RPC.length === 0 && st(w) === 'open' && w.__DB.ledger_sessions.filter(x => x.status === 'planned').length === 3 && w.__AUDIT.length === 0, '«لا»: the treatment stays in progress and its visits stay');
    q.msgLines.forEach(t => bag.push({ t }));
    w.close();
    w = await boot(F); w.__DB.ledger_sessions.push(S('b1'), KD('k1'), KP('k2', '2026-12-01'));
    p = w.SyApptFu.closeAfter('b1', { doctorId: 'doc', ask: false }); q = await answer(w, 0); r = await p;
    ok(q && q.msgLines[1] === 'زيارته المخطّطة (01/12/2026) تُلغى، وموعدها يبقى في المواعيد.' && r === true && st(w) === 'closed' && !w.__DB.ledger_sessions.some(x => x.id === 'k2')
      && /\(أُلغيت 1 زيارة مخطّطة\)$/.test(w.__AUDIT[0].o.description), '«اكتمل»: closed, its planned visit cancelled by the same call, and the audit says so');
    w.close();
    /* (ج) طلبُ مخبرٍ لم يُسلَّم: تنبيه + «اكتمل + تم التركيب» من السؤال نفسه */
    w = await boot(F); w.__DB.ledger_sessions.push(S('b1'), KD('k1')); w.__DB.labs.push({ id: 'L1', name: 'مخبر النور' });
    w.__DB.lab_orders.push(LO('o1'), LO('o9', { status: 'delivered' }), LO('o8', { status: 'rejected' }), LO('o7', { session_id: 'b2' }));
    p = w.SyApptFu.closeAfter('b1', { doctorId: 'doc', ask: false }); q = await answer(w, 1); r = await p;
    ok(q && q.msgLines[1] === '⚠️ طلب المخبر لم يُسجَّل «تم التركيب»: «Zirconia crown» — مخبر النور — تم الاستلام من المخبر' && q.choices.length === 2
      && q.choices[1].l === '✅ اكتمل العلاج + طلب المخبر «تم التركيب»' && q.choices[1].s === 'Zirconia crown',
      'an undelivered lab order of this treatment: warned (name, lab, status) and offered «اكتمل + تم التركيب» (delivered, cancelled and other treatments\' orders ignored)');
    ok(r === true && w.__RPC.length === 2 && w.__RPC[0].fn === 'lab_order_set_status' && JSON.stringify(w.__RPC[0].a) === '{"p_order":"o1","p_status":"delivered","p_reason":null}'
      && w.__RPC[1].fn === 'session_followup_set_state' && st(w) === 'closed' && w.__DB.lab_orders.find(x => x.id === 'o1').status === 'delivered'
      && w.__AUDIT[0].a === 'lab.status' && /← تم التركيب \(عند اكتمال العلاج\)$/.test(w.__AUDIT[0].o.description) && !/طلب مخبر لم يُسلَّم/.test(w.__AUDIT[1].o.description),
      'that choice: the order becomes «تم التركيب» (M207, logged) first, then the treatment closes');
    q.msgLines.forEach(t => bag.push({ t })); q.choices.forEach(c => bag.push({ t: c.l }));
    w.close();
    w = await boot(F); w.__DB.ledger_sessions.push(S('b1'), KD('k1')); w.__DB.lab_orders.push(LO('o1'));
    p = w.SyApptFu.closeAfter('b1', { doctorId: 'doc', ask: false }); q = await answer(w, 0); r = await p;
    ok(r === true && w.__RPC.length === 1 && w.__RPC[0].fn === 'session_followup_set_state' && w.__DB.lab_orders[0].status === 'received' && /— طلب مخبر لم يُسلَّم$/.test(w.__AUDIT[0].o.description),
      '«اكتمل» alone: the order is left as it is, and the audit records that it was still open');
    w.close();
    const ST3 = [{ n: 'تسجيل العضة' }, { n: 'تجربة الأسنان' }, { n: 'تسليم' }];
    w = await boot(F); w.__DB.ledger_sessions.push(S('b1'), KD('k1')); w.__DB.lab_orders.push(LO('o1', { stages: ST3, stage_idx: 1, status: 'sent' }), LO('o2', { status: 'redo', work_type: 'Bridge' }));
    p = w.SyApptFu.closeAfter('b1', { doctorId: 'doc', ask: false }); q = await answer(w, 'cancel'); r = await p;
    ok(q && q.msgLines[1] === '⚠️ طلبات المخبر لم تُسجَّل «تم التركيب»: «Zirconia crown» — مرحلة «تجربة الأسنان» — تم التسليم للمخبر · «Bridge» — إعادة' && q.choices.length === 1 && r === false && w.__RPC.length === 0,
      'an order mid-stage or in redo is warned about but cannot be marked «تم التركيب» from here');
    q.msgLines.forEach(t => bag.push({ t }));
    w.close();
    /* (د) بلا قرارٍ سابق (ask) ⇒ يسأل ولو لا شيء باقٍ */
    w = await boot(F); w.__DB.ledger_sessions.push(S('b1'), KD('k1'));
    p = w.SyApptFu.closeAfter('b1', { doctorId: 'doc', ask: true }); q = await answer(w, 0); r = await p;
    ok(q && q.msgLines.length === 1 && r === true && st(w) === 'closed', 'no prior choice: asked even with nothing left; «اكتمل» closes');
    w.close();
    /* (هـ) الصمت والإخفاق */
    const quiet = async (label, prep, opts) => {
      const v = await boot(F); v.__DB.ledger_sessions.push(S('b1'), KD('k1')); if (prep) prep(v);
      const out = await v.SyApptFu.closeAfter('b1', Object.assign({ doctorId: 'doc', ask: true }, opts || {})); await tick(v, 30);
      ok(out === false && !dlg(v) && v.__RPC.length === 0, 'closeAfter, silent: ' + label); v.close();
    };
    await quiet('a treatment already complete', v => { v.__DB.ledger_sessions[0].followup_state = 'closed'; });
    await quiet('a stopped treatment', v => { v.__DB.ledger_sessions[0].followup_state = 'stopped'; });
    await quiet('another clinic\'s treatment', v => { v.__DB.ledger_sessions[0].doctor_id = 'x'; });
    await quiet('a follow-up row given as the treatment', v => { v.__DB.ledger_sessions[0].parent_id = 'zz'; });
    await quiet('read-only subscription', v => { v.__ro = true; });
    await quiet('inactive account', v => { v.__inactive = true; });
    await quiet('no clinic id', null, { doctorId: null });
    w = await boot(F); w.__DB.ledger_sessions.push(S('b1'), KD('k1')); w.__rpcFail = 'boom';
    r = await w.SyApptFu.closeAfter('b1', { doctorId: 'doc', ask: false });
    ok(r === false && w.__AUDIT.length === 0 && w.__TOASTS.slice(-1)[0] === '⚠️ تعذّر تسجيل اكتمال العلاج — سجّله من ملف المريض', 'a refused close claims nothing and points to the patient file');
    bag.push({ t: w.__TOASTS.slice(-1)[0] });
    w.close();
    w = await boot(F); w.__DB.ledger_sessions.push(S('b1'), KD('k1')); w.__DB.lab_orders.push(LO('o1')); w.__labFail = true;
    p = w.SyApptFu.closeAfter('b1', { doctorId: 'doc', ask: false }); await answer(w, 1); r = await p;
    ok(r === true && st(w) === 'closed' && w.__TOASTS.indexOf('⚠️ تعذّر تسجيل طلب المخبر «تم التركيب» — غيّره من صفحة المخابر') > -1 && !w.__AUDIT.some(x => x.a === 'lab.status'),
      'a refused lab status: said plainly and not logged — the treatment still closes as chosen');
    ok(/— طلب مخبر لم يُسلَّم$/.test(w.__AUDIT.filter(x => x.a === 'session.edit')[0].o.description) && w.__AUDIT.filter(x => x.a === 'session.edit')[0].o.newValue.open_labs === 1,
      'review (18/12): an order whose «تم التركيب» failed is still counted open in the audit');
    bag.push({ t: '⚠️ تعذّر تسجيل طلب المخبر «تم التركيب» — غيّره من صفحة المخابر' });
    w.close();
    /* مراجعة 18/12: فشلُ قراءة طلبات المخبر ليس «لا طلبات» ⇒ يُسأل ولو اختير «اكتمل» ولا شيء باقٍ، وينبَّه */
    w = await boot(F); w.__DB.ledger_sessions.push(S('b1'), KD('k1'));
    w.sb.from = (orig => t => t === 'lab_orders' ? { select() { return this; }, eq() { return this; }, in() { return this; }, then: r => Promise.resolve({ data: null, error: { message: 'boom' } }).then(r) } : orig(t))(w.sb.from);
    p = w.SyApptFu.closeAfter('b1', { doctorId: 'doc', ask: false }); q = await answer(w, 'cancel'); r = await p;
    ok(q && q.msgLines[1] === '⚠️ تعذّرت قراءة طلبات المخبر لهذا العلاج — تحقّق منها من صفحة المخابر.' && q.choices.length === 1 && r === false && w.__RPC.length === 0,
      'review (18/12): a failed lab read is not «no orders» — the doctor is asked and warned, «لا» writes nothing');
    bag.push({ t: q.msgLines[1] });
    w.close();
    w = await boot(F); w.__DB.ledger_sessions.push(S('b1'), KD('k1')); w.sb.from = () => { throw new Error('offline'); };
    ok(await w.SyApptFu.closeAfter('b1', { doctorId: 'doc', ask: true }) === false && !dlg(w), 'a read that throws is swallowed — never blocks the completion');
    w.close();
    /* (و) الأسلاك: نافذةُ الإنهاء ← completeApptWithProcedures ← closeAfter */
    const AT = F['appt-time.js'], AP = F['appointments.html'], cw = extractFunction(AP, 'completeApptWithProcedures'), dc = extractFunction(AT, 'dismissedConfirmComplete');
    ok(/var _fuChoices = window\._apptFuChoices \|\| null;/.test(cw) && /window\._apptFuChoices = null;/.test(cw) && cw.indexOf('_apptFuChoices') < cw.indexOf('var attached = sessionsByAppt')
      && /window\.SyApptFu\.closeAfter\(_fuOrder\[fk\], \{ doctorId: currentUser\.id, patientId: _fb\.pid, ask: false \}\)/.test(cw) && /if \(_fb\.v === 'open'/.test(cw)
      && cw.indexOf('SyApptFu.closeAfter') > cw.indexOf('apptFuMarkNeed(completedForDeduct)'), 'completion reads the modal\'s choices once, then asks/closes per treatment after the visits are completed («مستمر» = nothing)');
    ok(/window\._apptFuChoices = \(typeof dcmFuChoices === 'function'\) \? dcmFuChoices\(\) : null;/.test(dc) && dc.indexOf('dcmFuChoices()') < dc.indexOf('completeApptWithProcedures(apptId, selectedIds') && /window\._apptFuChoices = null;/.test(dc),
      'the end-visit modal hands its choices to the completion and clears them after');
    const om = extractFunction(AT, 'openDismissedCompleteModal');
    ok(/data-fu-base="' \+ escapeHtml\(s0\.parent_id\)/.test(om) && /\(isFu \? dcmFuBlockHtml\(\) : ''\)/.test(om) && /dcmFuLoad\(apptId, planned\);/.test(om)
      && /window\.SyApptFu\.name\(s0\)/.test(om) && /isFu \? '<span>ضمن العلاج<\/span>'/.test(om), 'the end-visit modal names each follow-up by its step, shows «ضمن العلاج» and offers «مستمر / اكتمل العلاج» under it');
    ok(/\.dcm-row\[data-checked="0"\] \.dcm-fu \{ display: none !important; \}/.test(F['appointments.css']), 'the choice hides with its unticked row');
    const cp = extractFunction(F['patient-profile.html'], '_completeSessionFromProfile_inner');
    ok(/if \(sess\.parent_id && window\.SyApptFu && window\.SyApptFu\.closeAfter && !window\.__historyMode\)/.test(cp)
      && /await window\.SyApptFu\.closeAfter\(sess\.parent_id, \{ doctorId: currentUser\.id, patientId: patientId, ask: true \}\)/.test(cp)
      && /fuDropLocal\(_fuDropK\)/.test(cp) && cp.indexOf('SyApptFu.closeAfter') > cp.indexOf("sess.status = 'completed'"),
      'review (18/12): completing a planned follow-up from the patient card asks «اكتمل العلاج؟» too, after the visit is completed, and mirrors the result locally');
  });

  /* (٥-د) M290 (21/12/2026 · طلب المالك): موعدٌ أُكملت به زياراتُ متابعةٍ لعدّة علاجات ⇒ سؤالٌ واحد بقائمتها */
  await guard('closeMany', async () => {
    const KD2 = (id, pid) => S(id, { parent_id: pid, status: 'completed', date: '2026-11-15', followup_state: null, cost: 0, tooth_num: null });
    const three = v => { v.__DB.ledger_sessions.push(S('b1'), S('b2', { tooth_num: '21', type: 'Veneer' }), S('b3', { tooth_num: '22', type: 'Veneer' }), KD2('k1', 'b1'), KD2('k2', 'b2'), KD2('k3', 'b3')); };
    const st = (v, id) => v.__DB.ledger_sessions.find(x => x.id === id).followup_state;
    let w = await boot(F); three(w);
    let p = w.SyApptFu.closeAfterMany(['b1', 'b2', 'b3', 'b2'], { doctorId: 'doc', patientId: 'p1', ask: true }); let q = await answer(w, 0); let r = await p; await tick(w, 30);
    ok(q && q.kind === 'choose' && q.title === 'اكتمل العلاج؟' && q.msgLines[0] === 'هل اكتملت علاجات هذه الزيارة؟' && q.msgLines.slice(1).join('|') === '• RCT — سن 36|• Veneer — سن 21|• Veneer — سن 22'
      && q.choices.map(c => c.l).join('|') === '✅ اكتملت كلها|🔀 كل علاج لحاله' && q.cancel === 'لا، تبقى قيد الإنجاز', 'three treatments in one visit: ONE question listing them (a repeated id once)');
    ok(r === 3 && ['b1', 'b2', 'b3'].every(id => st(w, id) === 'closed') && !dlg(w) && w.__RPC.filter(x => x.fn === 'session_followup_set_state').length === 3, '«اكتملت كلها»: all three close with no further question');
    bag.push({ t: q.title }, { t: q.cancel }); q.choices.forEach(c => bag.push({ t: c.l })); bag.push({ t: q.msgLines[0] });
    ok(w.__Q.some(x => x.t === 'ledger_sessions' && ['doctor_id=doc', 'id in'].every(k => x.k.indexOf(k) > -1)), 'the list is read once, scoped to the clinic');
    w.close();
    w = await boot(F); three(w);
    p = w.SyApptFu.closeAfterMany(['b1', 'b2', 'b3'], { doctorId: 'doc', patientId: 'p1', ask: true }); q = await answer(w, 'cancel'); r = await p;
    ok(r === 0 && w.__RPC.length === 0 && ['b1', 'b2', 'b3'].every(id => st(w, id) === 'open'), '«لا»: all stay in progress, nothing written');
    w.close();
    w = await boot(F); three(w);
    p = w.SyApptFu.closeAfterMany(['b1', 'b2', 'b3'], { doctorId: 'doc', patientId: 'p1', ask: true }); await answer(w, 1);
    const q1 = await answer(w, 0), q2 = await answer(w, 'cancel'), q3 = await answer(w, 0); r = await p;
    ok(q1 && q1.msgLines[0] === 'هل اكتمل علاج «RCT — سن 36»؟' && q2 && q2.msgLines[0] === 'هل اكتمل علاج «Veneer — سن 21»؟' && q3 && r === 2 && st(w, 'b1') === 'closed' && st(w, 'b2') === 'open' && st(w, 'b3') === 'closed',
      '«كل علاج لحاله»: the existing question for each, in order');
    w.close();
    /* علاجٌ واحدٌ ما زال قيد الإنجاز من القائمة ⇒ السؤالُ القائم له وحده · المكتملُ لا يُسأل عنه */
    w = await boot(F); three(w); w.__DB.ledger_sessions.find(x => x.id === 'b2').followup_state = 'closed'; w.__DB.ledger_sessions.find(x => x.id === 'b3').followup_state = 'stopped';
    p = w.SyApptFu.closeAfterMany(['b1', 'b2', 'b3'], { doctorId: 'doc', patientId: 'p1', ask: true }); q = await answer(w, 0); r = await p;
    ok(q && q.msgLines[0] === 'هل اكتمل علاج «RCT — سن 36»؟' && r === 1 && st(w, 'b3') === 'stopped', 'only one still in progress ⇒ its own question; finished/stopped ones are left alone');
    w.close();
    /* زيارةٌ مخطّطة باقية لأحدها ⇒ «اكتملت كلها» يسأل عنه وحده بعدها (قرارُ المالك 18/12 «تسألني قبل») */
    w = await boot(F); three(w); w.__DB.ledger_sessions.push(S('kp', { parent_id: 'b2', status: 'planned', date: '2026-12-01', followup_state: null, cost: 0, tooth_num: null }));
    p = w.SyApptFu.closeAfterMany(['b1', 'b2', 'b3'], { doctorId: 'doc', patientId: 'p1', ask: true }); await answer(w, 0); q = await answer(w, 'cancel'); r = await p;
    ok(q && q.msgLines[0] === 'هل اكتمل علاج «Veneer — سن 21»؟' && r === 2 && st(w, 'b2') === 'open' && w.__DB.ledger_sessions.some(x => x.id === 'kp'), '«اكتملت كلها» still asks first for a treatment whose planned visit would be cancelled');
    w.close();
    /* اختيارُ النافذة «اكتمل» (ask:false) ⇒ بلا سؤالٍ جماعي */
    w = await boot(F); three(w);
    r = await w.SyApptFu.closeAfterMany(['b1', 'b2'], { doctorId: 'doc', patientId: 'p1', ask: false }); await tick(w, 30);
    ok(r === 2 && !dlg(w) && st(w, 'b3') === 'open', 'chosen in the end-visit modal: closed without a question');
    w.close();
    w = await boot(F); three(w); w.SyDentSub = { blockReadOnly: () => true, isReadOnly: () => true };
    ok(await w.SyApptFu.closeAfterMany(['b1', 'b2'], { doctorId: 'doc', ask: true }) === 0 && !dlg(w) && w.__RPC.length === 0, 'read-only: nothing asked, nothing written');
    w.close();
    const cw = extractFunction(F['appointments.html'], 'completeApptWithProcedures');
    ok(/if \(_fb\.v !== 'close'\) \{ _fuAsk\.push\(_fuOrder\[fk\]\); continue; \}/.test(cw)
      && /if \(_fuAsk\.length && window\.SyApptFu && window\.SyApptFu\.closeAfterMany\) await window\.SyApptFu\.closeAfterMany\(_fuAsk, \{ doctorId: currentUser\.id, patientId: _fuBy\[_fuAsk\[0\]\]\.pid, ask: true \}\);/.test(cw),
      'completing an appointment gathers the unanswered treatments into one question');
  });

  /* (٦) الإنجليزية */
  await guard('english', async () => {
    const t = engine(F), left = [], seen = {};
    bag.forEach(x => { const s = String(x.t || '').replace(/\s+/g, ' ').trim(); if (!s || seen[s]) return; seen[s] = 1; const o = t(s); if (o == null || AR.test(o)) left.push(s + ' ⇒ ' + o); });
    ok(Object.keys(seen).length >= 12 && left.length === 0, 'English: every piece of the question, the list and the toasts is translated (' + Object.keys(seen).length + ')' + (left.length ? ' — ' + left.slice(0, 4).join(' | ') : ''));
    ok(t('مرحلة المخبر «تجربة الأسنان» لعلاج «Denture — الفك العلوي».') === 'Lab stage «Teeth try-in» of the treatment «Denture — Upper jaw».'
      && t('مرحلة المخبر «تجربة الهيكل» لعلاج «Partial».') === 'Lab stage «Framework try-in» of the treatment «Partial».'
      && t('مرحلة المخبر: تسليم · سن 16 · منذ 10/11/2026') === 'Lab stage: Fit · tooth 16 · since 10/11/2026' && t('مرحلة المخبر: تجربة') === 'Lab stage: Try-in'
      && t('تسليم') === 'تسليم' && t('تجربة') !== 'Try-in', 'English: lab stage names are translated inside the sentences only — the ambiguous single words stay out of the shared dictionary');
    ok(t('للمريض علاجٌ قيد الإنجاز: «RCT — سن 36».') === 'The patient has a treatment in progress: «RCT — tooth 36».' && t('الفك العلوي · منذ 01/11/2026') === 'Upper jaw · since 01/11/2026'
      && t('منذ 10/11/2026') === 'since 10/11/2026', 'English: the place inside a sentence is translated, the clinic\'s treatment name is kept, dates survive');
    ok(t('متابعة: تجربة — Crown') === 'Follow-up: Try-in — Crown' && t('متابعة: غسل أقنية — RCT') === 'Follow-up: Canal irrigation — RCT' && t('متابعة: خطوة خاصة — RCT') === 'Follow-up: خطوة خاصة — RCT'
      && t('زيارة متابعة — RCT') === 'Follow-up visit — RCT' && t('هل اكتمل علاج «RCT — سن 36»؟') === 'Is the treatment «RCT — tooth 36» complete?'
      && t('⚠️ طلب المخبر لم يُسجَّل «تم التركيب»: «Zirconia crown» — مرحلة «تجربة الأسنان» — تم التسليم للمخبر') === '⚠️ The lab order is not recorded as «Fitted»: «Zirconia crown» — stage «Teeth try-in» — Sent to the lab',
      'English (18/12): the step is translated (ambiguous ones by their own map), a clinic-written step and the treatment name are kept, the lab warning reads in English');
  });
  return out;
}

const rep = (f, a, b) => F => { if (F[f].indexOf(a) < 0) throw new Error('طفرةٌ بلا مرساة: ' + a.slice(0, 50)); return Object.assign({}, F, { [f]: F[f].split(a).join(b) }); };
const MUT = [
  /* بند ٣ (22/12/2026) */
  ["item 3: inlay steps are a filling's", rep("appt-followup.js", "    if (t && (t.resto_kind === 'inlay' || t.resto_kind === 'onlay')) return 'prosthodontics';", "")],
  ["item 3: re-cementation not final for a crown", rep("appt-followup.js", "prosthodontics: ['إلصاق نهائي', 'إعادة إلصاق'],", "prosthodontics: ['إلصاق نهائي'],")],
  ["item 3: re-cementation not final for a veneer", rep("appt-followup.js", "prosth_cosmetic: ['إلصاق نهائي', 'إعادة إلصاق'],", "prosth_cosmetic: ['إلصاق نهائي'],")],
  ["item 3: re-cementation not final for an implant crown", rep("appt-followup.js", "implantology: ['تركيب التاج', 'إعادة إلصاق'],", "implantology: ['تركيب التاج'],")],
  /* 18/12/2026 */
  ["18/12: name drops the step", rep("appt-followup.js", "return st ? 'متابعة: ' + st + ' — ' + b : 'زيارة متابعة — ' + b;", "return 'متابعة — ' + b;")],
  ["18/12: closes without asking despite planned visits", rep("appt-followup.js", "if (opts.ask || planned.length || labs.length || !info.labsOk) {", "if (opts.ask || labs.length || !info.labsOk) {")],
  ["18/12: closes without asking despite an open lab", rep("appt-followup.js", "if (opts.ask || planned.length || labs.length || !info.labsOk) {", "if (opts.ask || planned.length || !info.labsOk) {")],
  ["18/12: never asks", rep("appt-followup.js", "if (opts.ask || planned.length || labs.length || !info.labsOk) {", "if (false) {")],
  ["18/12: closes a finished/stopped treatment", rep("appt-followup.js", "if (!info || info.base.parent_id || info.base.followup_state !== 'open') return false;", "if (!info || info.base.parent_id) return false;")],
  ["18/12: planned read not scoped to the treatment", rep("appt-followup.js", ".eq('doctor_id', doctorId).eq('parent_id', baseId).eq('status', 'planned').order('date', { ascending: true })", ".eq('doctor_id', doctorId).eq('status', 'planned').order('date', { ascending: true })")],
  ["18/12: labs of every treatment", rep("appt-followup.js", ".eq('doctor_id', doctorId).eq('session_id', baseId).in('status', LAB_OPEN);", ".eq('doctor_id', doctorId).in('status', LAB_OPEN);")],
  ["18/12: delivered/cancelled labs count as open", rep("appt-followup.js", ".eq('session_id', baseId).in('status', LAB_OPEN);", ".eq('session_id', baseId);")],
  ["18/12: mid-stage lab offered «تم التركيب»", rep("appt-followup.js", "return o.status !== 'redo' && !labStageOpenOf(o); });", "return o.status !== 'redo'; });")],
  ["18/12: lab not delivered on that choice", rep("appt-followup.js", "      if (pick === 1) {\n", "      if (false) {\n")],
  ["18/12: cancel closes anyway", rep("appt-followup.js", "        if (typeof i !== 'number' || !choices[i]) return false;", "        if (typeof i !== 'number' || !choices[i]) i = 0;")],
  ["18/12: a refused close claims success", rep("appt-followup.js", "        toast('⚠️ تعذّر تسجيل اكتمال العلاج — سجّله من ملف المريض');\n        return false;", "        return true;")],
  ["18/12: close not logged", rep("appt-followup.js", "description: 'اكتمال العلاج: ' + label(b)", "description: '' + ''")],
  ["18/12: closeAfter while read-only", rep("appt-followup.js", "if (!sb || !doctorId || !baseId || blocked() || !window.SyDialog) return false;", "if (!sb || !doctorId || !baseId || !window.SyDialog) return false;")],
  ["18/12: offer never asks to close", rep("appt-followup.js", "      if (out && !base._fuStep) await closeAfter(", "      if (false) await closeAfter(")],
  ["18/12: completion ignores the «مستمر» choice", rep("appointments.html", "      if (_fb.v === 'open') continue;\n", "")],
  ["18/12: modal choices not handed over", rep("appt-time.js", "  window._apptFuChoices = (typeof dcmFuChoices === 'function') ? dcmFuChoices() : null;", "  window._apptFuChoices = null;")],
  ["18/12: a failed lab read closes silently", rep("appt-followup.js", "if (opts.ask || planned.length || labs.length || !info.labsOk) {", "if (opts.ask || planned.length || labs.length) {")],
  ["18/12: a failed delivery counted as delivered", rep("appt-followup.js", "          delivered++;\n", "")],
  ["18/12: the card never asks", rep("patient-profile.html", "  if (sess.parent_id && window.SyApptFu && window.SyApptFu.closeAfter && !window.__historyMode) {", "  if (false) {")],
  ["18/12: final step ignores the category", rep("appt-followup.js", "fin = FU_FINAL[cat] || [], S =", "fin = [].concat.apply([], Object.keys(FU_FINAL).map(function (k) { return FU_FINAL[k]; })), S =")],
  ["18/12: implant «فك القطب» final", rep("appt-followup.js", "    implantology: ['تركيب التاج', 'إعادة إلصاق'],", "    implantology: ['تركيب التاج', 'إعادة إلصاق', 'فك القطب'],")],
  ["18/12: step untranslated", rep("i18n-en.js", "    [/^متابعة: (.+?) — (.+)$/, function (m, s, b) { return 'Follow-up: ' + step(s) + ' — ' + tx(b); }],\n", "")],

  /* M290 (21/12/2026): سؤالٌ واحد لعدّة علاجات */
  ["M290: one question per treatment again", rep("appointments.html", "      if (_fb.v !== 'close') { _fuAsk.push(_fuOrder[fk]); continue; }\n", "")],
  ["M290: the gathered list never asked", rep("appointments.html", "    if (_fuAsk.length && window.SyApptFu && window.SyApptFu.closeAfterMany) await window.SyApptFu.closeAfterMany(", "    if (false) await window.SyApptFu.closeAfterMany(")],
  ["M290: «اكتملت كلها» asks each again", rep("appt-followup.js", "      var one = Object.assign({}, opts, { ask: i === 1 });", "      var one = Object.assign({}, opts, { ask: true });")],
  ["M290: «كل علاج لحاله» closes all silently", rep("appt-followup.js", "      var one = Object.assign({}, opts, { ask: i === 1 });", "      var one = Object.assign({}, opts, { ask: false });")],
  ["M290: cancel closes all", rep("appt-followup.js", "      if (i !== 0 && i !== 1) return 0;", "      if (i !== 0 && i !== 1) i = 0;")],
  ["M290: finished treatments listed", rep("appt-followup.js", ".filter(function (b) { return b && !b.parent_id && b.followup_state === 'open'; });", ".filter(function (b) { return b && !b.parent_id; });")],
  ["M290: list read across clinics", rep("appt-followup.js", "        .eq('doctor_id', doctorId).in('id', ids);", "        .in('id', ids);")],
  ["M290: a repeated id asked twice", rep("appt-followup.js", "    (baseIds || []).forEach(function (id) { if (id && ids.indexOf(id) < 0) ids.push(id); });", "    (baseIds || []).forEach(function (id) { if (id) ids.push(id); });")],
  ["M290: read-only asks", rep("appt-followup.js", "      if (!sb || !doctorId || blocked() || !window.SyDialog) return 0;", "      if (!sb || !doctorId || !window.SyDialog) return 0;")],
  ["M290: a lone treatment gets the group question", rep("appt-followup.js", "      if (open.length < 2) return (open.length && await closeAfter(open[0].id, opts)) ? 1 : 0;", "      if (!open.length) return 0;")],
  ["M290: group question untranslated", rep("i18n-en.js", "    'هل اكتملت علاجات هذه الزيارة؟': 'Are the treatments of this visit complete?',\n", "")],

  /* M241 (4/12/2026) */
  ["M241: a stopped treatment is offered", rep("appt-followup.js", "      if (b.followup_state === 'stopped') return;   /* M241: علاجٌ توقّف لا يُسأل عنه — يُعاد فتحُه من ملف المريض */\n", "")],
  ["M241: «اكتمل العلاج؟» silent about the planned visit", rep("appt-followup.js", "».\\nهل اكتمل العلاج؟' + (note ? '\\n' + note : ''),", "».\\nهل اكتمل العلاج؟',")],
  ["M241: the planned read is not scoped to the base", rep("appt-followup.js", ".eq('doctor_id', doctorId).eq('parent_id', baseId).eq('status', 'planned')", ".eq('doctor_id', doctorId).eq('status', 'planned')")],
  ["M241: done visits named as planned", rep("appt-followup.js", ".eq('parent_id', baseId).eq('status', 'planned')", ".eq('parent_id', baseId)")],
  ["M241: offerStop ignores the tooth", rep("appt-followup.js", ".is('parent_id', null).eq('status', 'completed').in('tooth_num', list);", ".is('parent_id', null).eq('status', 'completed');")],
  ["M241: offerStop reads another patient", rep("appt-followup.js", ".eq('doctor_id', doctorId).eq('patient_id', patientId).eq('followup_state', 'open').is('parent_id', null).eq('status', 'completed').in('tooth_num', list);", ".eq('doctor_id', doctorId).eq('followup_state', 'open').is('parent_id', null).eq('status', 'completed').in('tooth_num', list);")],
  ["M241: offerStop asks about finished treatments", rep("appt-followup.js", ".eq('patient_id', patientId).eq('followup_state', 'open').is('parent_id', null).eq('status', 'completed').in('tooth_num', list);\n      if (!rb || rb.error) return 0;\n      var skip = {}; (exceptIds || []).forEach(function (i) { skip[i] = 1; });\n      var bases = (rb.data || []).filter(function (b) { return b && b.id && !skip[b.id] && !b.parent_id && b.followup_state === 'open'; }), n = 0;", ".eq('patient_id', patientId).is('parent_id', null).eq('status', 'completed').in('tooth_num', list);\n      if (!rb || rb.error) return 0;\n      var skip = {}; (exceptIds || []).forEach(function (i) { skip[i] = 1; });\n      var bases = (rb.data || []).filter(function (b) { return b && b.id && !skip[b.id] && !b.parent_id; }), n = 0;")],
  ["M241: offerStop writes without the doctor", rep("appt-followup.js", "          confirmText: '⏹ توقّف العلاج', cancelText: 'يبقى قيد الإنجاز', danger: false\n        })) continue;", "          confirmText: '⏹ توقّف العلاج', cancelText: 'يبقى قيد الإنجاز', danger: false\n        }) && false) continue;")],
  ["M241: offerStop sends no reason", rep("appt-followup.js", "{ p_session: b.id, p_state: 'stopped', p_reason: STOP_EXTRACTED }", "{ p_session: b.id, p_state: 'stopped', p_reason: null }")],
  ["M241: offerStop closes instead of stopping", rep("appt-followup.js", "{ p_session: b.id, p_state: 'stopped', p_reason: STOP_EXTRACTED }", "{ p_session: b.id, p_state: 'closed', p_reason: STOP_EXTRACTED }")],
  ["M241: offerStop runs while read-only", rep("appt-followup.js", "if (!sb || !doctorId || !patientId || !list.length || blocked() || !window.SyDialog) return 0;", "if (!sb || !doctorId || !patientId || !list.length || !window.SyDialog) return 0;")],
  ["M241: the excepted row is asked about", rep("appt-followup.js", "return b && b.id && !skip[b.id] && !b.parent_id && b.followup_state === 'open'; }), n = 0;", "return b && b.id && !b.parent_id && b.followup_state === 'open'; }), n = 0;")],
  ["M241: a failed stop claims success", rep("appt-followup.js", "        if (!res || res.error || !res.data) {\n          console.warn('appt follow-up stop failed:', res && res.error);", "        if (false) {\n          console.warn('appt follow-up stop failed:', res && res.error);")],
  ["M241: the stop is not logged", rep("appt-followup.js", "              description: 'توقّف العلاج: ' + label(b) + ' — السبب: ' + STOP_EXTRACTED,", "              description: '',")],
  ["M241: the question names no treatment", rep("appt-followup.js", "message: 'للسن المقلوع علاجٌ قيد الإنجاز: «' + label(b) + '».\\nهل يُسجَّل", "message: 'للسن المقلوع علاجٌ قيد الإنجاز.\\nهل يُسجَّل")],
  ["M241: the cancel note drifts from the patient card", rep("appt-followup.js", "') تُلغى، وموعدها يبقى في المواعيد.'\n      : 'زياراته المخطّطة (' + kids.length", "') تُلغى.'\n      : 'زياراته المخطّطة (' + kids.length")],
  ["M241: the extraction question untranslated", rep("i18n-en.js", "    [/^للسن المقلوع علاجٌ قيد الإنجاز: «(.+)»\\.$/, function (m, x) { return 'The extracted tooth has a treatment in progress: «' + fuW(x) + '».'; }],\n", "")],
  ["M241: «يبقى قيد الإنجاز» untranslated", rep("i18n-en.js", "    'يبقى قيد الإنجاز': 'Keep it in progress',\n", "")],
  ['asks despite linked sessions', rep('appt-followup.js', "if (!rl || rl.error || (rl.data || []).length) return null;", "if (!rl || rl.error) return null;")],
  ['asks for a future appointment', rep('appt-followup.js', "    if (day > today()) return null;\n", '')],
  ['asks for closed treatments', F => rep('appt-followup.js', "if (L ? b.followup_state === 'closed' : b.followup_state !== 'open') return;", "if (L ? b.followup_state === 'closed' : false) return;")(rep('appt-followup.js', ".eq('followup_state', 'open').is('parent_id', null)", ".is('parent_id', null)")(F))],
  ['asks about another patient', rep('appt-followup.js', ".eq('patient_id', a.patient_id).eq('followup_state', 'open')", ".eq('followup_state', 'open')")],
  ['asks twice the same day', rep('appt-followup.js', "    bases = bases.filter(function (b) { return !done[b.id]; });\n", '')],
  ['asks for a treatment started later', rep('appt-followup.js', " || (b.date && String(b.date).slice(0, 10) > day)) return;", ") return;")],
  ['asks about a treatment started at this visit', rep('appt-followup.js', "      if (!L && b.date && String(b.date).slice(0, 10) === day) return;\n", '')],
  ['same-day rule also hides lab stages', rep('appt-followup.js', "      if (!L && b.date && String(b.date).slice(0, 10) === day) return;", "      if (b.date && String(b.date).slice(0, 10) === day) return;")],
  ['asks in read-only', rep('appt-followup.js', "    if (window.SyDentSub && typeof window.SyDentSub.isReadOnly === 'function' && window.SyDentSub.isReadOnly()) return true;\n", '')],
  ['asks on an inactive account', rep('appt-followup.js', "    if (window.SyDentLock && window.SyDentLock.isDoctorAccountInactive && window.SyDentLock.isDoctorAccountInactive()) return true;\n", '')],
  ['asks twice per appointment', rep('appt-followup.js', "if (!apptId || asked[apptId] || blocked()", "if (!apptId || blocked()")],
  ['records today instead of the visit day', rep('appt-followup.js', "{ p_parent: base.id, p_date: c.day, p_provider: c.appt.provider_id || null,", "{ p_parent: base.id, p_date: today(), p_provider: c.appt.provider_id || null,")],
  ['records with the treatment doctor', rep('appt-followup.js', "p_provider: c.appt.provider_id || null, p_step: step, p_notes: null, p_close: close });\n    if (res", "p_provider: null, p_step: step, p_notes: null, p_close: close });\n    if (res")],
  ['closes the treatment', rep('appt-followup.js', "p_provider: c.appt.provider_id || null, p_step: step, p_notes: null, p_close: close });\n    if (res", "p_provider: c.appt.provider_id || null, p_step: step, p_notes: null, p_close: true });\n    if (res")],
  ['no retry on an old doctor', rep('appt-followup.js', "    if (res && res.error && /followup_provider_invalid/.test(res.error.message || '')) {", "    if (false) {")],
  ['not linked to the appointment', rep('appt-followup.js', "var rl = await sb.from('ledger_sessions').update({ appointment_id: c.appt.id }).eq('id', kid.id).eq('doctor_id', c.appt.doctor_id);", "var rl = { error: null };")],
  ['link not scoped to the clinic', rep('appt-followup.js', ".update({ appointment_id: c.appt.id }).eq('id', kid.id).eq('doctor_id', c.appt.doctor_id)", ".update({ appointment_id: c.appt.id }).eq('id', kid.id)")],
  ['no event for the card', rep('appt-followup.js', "    try { window.dispatchEvent(new CustomEvent('sy:followup-added',", "    try { if (0) window.dispatchEvent(new CustomEvent('sy:followup-added',")],
  ['records without asking', rep('appt-followup.js', "      return ok ? c.bases[0] : null;", "      return c.bases[0];")],
  ['several treatments: always the first', rep('appt-followup.js', "    return (typeof i === 'number' && c.bases[i]) ? c.bases[i] : null;", "    return c.bases[0];")],
  ['failure not reported', rep('appt-followup.js', "    if (!res || res.error || !res.data || !res.data.session) {", "    if (!res) {")],
  ['unescaped choice', rep('sy-modal.js', "'<span class=\"sy-dialog-choice-l\">' + esc(c && c.label) + '</span>'", "'<span class=\"sy-dialog-choice-l\">' + (c && c.label) + '</span>'")],
  ['choose keeps an OK button', rep('sy-modal.js', "(isChoose ? '' : '<button type=\"button\" class=\"btn-sy-ok'", "('' + '<button type=\"button\" class=\"btn-sy-ok'")],
  ['choose cancel resolves true', rep('sy-modal.js', "        if (kind === 'choose') { finish(null); return; }\n", '')],
  ['appointments «خرج» not hooked', rep('appt-time.js', "  if (fieldKey === 'dismissed_at' && window.SyApptFu) window.SyApptFu.offer(apptId);", '')],
  ['completion flow echoes an unwritten stamp', rep('appt-time.js', "      else if (dismissOpts.stampedAt) apptStampDone(", "      else if (dismissOpts) apptStampDone(")],
  ['dashboard «خرج» not hooked', rep('index.html', "    if (fieldKey === 'dismissed_at' && window.SyApptFu) window.SyApptFu.offer(apptId);", '')],
  ['card «خرج» not hooked', rep('pp-appt.js', "  if (fieldKey === 'dismissed_at' && !offline && window.SyApptFu) window.SyApptFu.offer(apptId);", '')],
  ['card save asks on every save', rep('pp-appt.js', "savedRow.status === 'completed' && _fuPrevSt !== 'completed' && window.SyApptFu", "savedRow.status === 'completed' && window.SyApptFu")],
  ['appointments save not hooked', rep('appointments.html', "      if (_fuOfferId && window.SyApptFu) window.SyApptFu.offer(_fuOfferId);\n", '')],
  ['card ignores the new follow-up', rep('pp-followup.js', "if (typeof window !== 'undefined' && window.addEventListener) window.addEventListener('sy:followup-added', fuOnAdded);", '')],
  ['card shows another patient\'s follow-up', rep('pp-followup.js', "  if (typeof patientId !== 'undefined' && k.patient_id !== patientId) return;\n", '')],
  ['module not loaded on the dashboard', rep('index.html', '<script src="appt-followup.js?v=', '<script data-x="appt-followup.js?v=')],
  ['lab: stage treatment not first', rep('appt-followup.js', "(x._fuStep ? 0 : 1) - (y._fuStep ? 0 : 1) || ", '')],
  ['lab: stage name not recorded', rep('appt-followup.js', "    var step = base._fuStep || null;", "    var step = null;")],
  ['lab: earlier stages not matched', rep('appt-followup.js', "        for (var i = 0; i < st.length; i++) if (st[i] && st[i].appt === apptId) { step = st[i].n; last = i === st.length - 1; break; }\n", '')],
  ['lab: one-trip orders ignored', rep('appt-followup.js', "      } else if (o.appointment_id === apptId) { step = 'تسليم'; last = true; }", "      }")],
  ['lab: cancelled orders count', rep('appt-followup.js', "o.status === 'cancelled' || ", '')],
  ['lab: drafts count', rep('appt-followup.js', " || o.status === 'draft'", '')],
  ['lab: a complete treatment is offered', rep('appt-followup.js', "if (L ? b.followup_state === 'closed' : b.followup_state !== 'open') return;", "if (!L && b.followup_state !== 'open') return;")],
  ['lab: a planned treatment is offered', rep('appt-followup.js', "seen[b.id] || b.parent_id || b.status !== 'completed' ||", "seen[b.id] || b.parent_id ||")],
  ['lab: other patients\' orders', rep('appt-followup.js', ".eq('doctor_id', a.doctor_id).eq('patient_id', a.patient_id).not('session_id', 'is', null)", ".eq('doctor_id', a.doctor_id).not('session_id', 'is', null)")],
  ['lab: message without the stage', rep('appt-followup.js', "message: (b0._fuStep ? 'مرحلة المخبر «'", "message: (false ? 'مرحلة المخبر «'")],
  ['lab: stage untranslated', rep('i18n-en.js', "return 'Lab stage «' + fuStage(n) + '» of the treatment «' + fuW(x) + '».';", "return 'Lab stage «' + n + '» of the treatment «' + fuW(x) + '».';")],
  ['last stage: no completion question', rep('appt-followup.js', "    if (!base._fuLast) return false;\n", "    return false;\n")],
  ['every stage asks «اكتمل؟»', rep('appt-followup.js', "    if (!base._fuLast) return false;\n", '')],
  ['last stage of a staged order not detected', rep('appt-followup.js', "step = st[i].n; last = i === st.length - 1; break;", "step = st[i].n; break;")],
  ['current last stage not detected', rep('appt-followup.js', "last = (o.stage_idx || 0) === st.length - 1; }", "}")],
  ['one-trip fitting not final', rep('appt-followup.js', "{ step = 'تسليم'; last = true; }", "{ step = 'تسليم'; }")],
  ['«اكتمل» does not close', rep('appt-followup.js', "p_notes: null, p_close: close });\n    if (res && res.error", "p_notes: null, p_close: false });\n    if (res && res.error")],
  ['completion question untranslated', rep('i18n-en.js', "    'اكتمل العلاج؟': 'Treatment complete?', 'هل اكتمل العلاج؟': 'Is the treatment complete?', 'لا، ما زال قيد الإنجاز': 'No, still in progress',   /* آخر مرحلة مخبر */\n", '')],
  ['question untranslated', rep('i18n-en.js', "    'زيارة متابعة؟': 'A follow-up visit?',\n", '')],
  ['place untranslated in the sentence', rep('i18n-en.js', "return 'The patient has a treatment in progress: «' + fuW(x) + '».';", "return 'The patient has a treatment in progress: «' + x + '».';")]
];

(async () => {
  let settled = false;
  process.on('exit', code => { if (!settled && code === 0) { console.error('prove-appt-followup ❌ exited before finishing'); process.exitCode = 1; } });
  const res = await run(LIVE), bad = res.filter(x => !x[0]);
  if (bad.length) { bad.forEach(x => console.error('  ✗ ' + x[1])); console.error('prove-appt-followup ❌ ' + bad.length + '/' + res.length); process.exit(1); }
  if (process.argv.indexOf('--self-test') < 0) { settled = true; console.log('prove-appt-followup ✅ ' + res.length + ' توكيداً'); return; }
  settled = true;   /* من هنا: عمّالُ mutant-pool يخرجون بأنفسهم، وكلُّ قسمٍ له مهلته */
  const anchorless = [];
  MUT.forEach(([name, mut]) => { try { mut(LIVE); } catch (e) { anchorless.push(name + ' (' + e.message + ')'); } });
  const pool = await runMutants(MUT, async ([, mut]) => { let F2; try { F2 = mut(LIVE); } catch (e) { return false; } const r = await run(F2); return r.some(x => !x[0]); });
  const dull = pool.dull.map(i => MUT[i][0]).filter(n => !anchorless.some(a => a.indexOf(n + ' (') === 0)).concat(anchorless);
  if (dull.length || pool.failed.length) { dull.forEach(n => console.error('  ✗ طفرةٌ لم تعضّ: ' + n)); if (pool.failed.length) console.error('  ✗ عاملٌ مات: ' + pool.failed.join()); console.error('prove-appt-followup ❌ ' + pool.bit + '/' + MUT.length); process.exit(1); }
  settled = true;
  console.log('prove-appt-followup ✅ ' + res.length + ' توكيداً · ' + pool.bit + '/' + MUT.length + ' طفرات تعضّ');
})();
