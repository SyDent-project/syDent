#!/usr/bin/env node
/* M277 ثم M309 — «خرج» من نافذة «إنهاء الموعد» لا يترك نصفَ إنهاء.
   رمال (17/12/2026): الختمُ كان آخرَ خطوة فضاع بترك الصفحة. ربا (31/12/2026): الجلسةُ كُتبت «منجزة» وتُركت الصفحةُ قبل كتابة الموعد
   فبقي «على الكرسي» وزرُّ «خرج» ظاهر. M309: complete_appt_visit تكتب العلاجاتِ وفكَّ الباقي و«مكتمل» والختمَ بمعاملةٍ واحدة.
   يشغّل الدوالَّ الحيّة (completeApptWithProcedures · dismissedConfirmComplete · dismissedSkipComplete · apptCheckoutOnly · dcm* ·
   recordApptTime · apptStampDone · SyApptVisit · SyLeave) بسياق vm مع قاعدةٍ وهمية تسجّل ترتيبَ كلِّ كتابةٍ ورسالة:
     • لا كتابةَ مباشرة على الجلسات/الموعد: نداءٌ واحد بكل شيء، أولُ كتابةٍ بالسلسلة.
     • النافذةُ مفتوحةٌ «جارٍ الحفظ…» بأزرارٍ معطّلة ولا ✕/Escape حتى تتمّ الكتابات (ومنها السجلّ و«اكتمل العلاج» المختار).
     • المتصفحُ يسأل قبل ترك الصفحة أثناء الحفظ فقط.
     • الفشل: لا شيءَ بعده يُكتب، والنافذةُ تبقى لإعادة المحاولة (أو تُغلق إن تغيّر الموعد من مكانٍ آخر).
   --self-test: كلُّ طفرةٍ يجب أن تُحمرّ توكيداً. */
'use strict';
const fs = require('fs'), path = require('path'), vm = require('vm');
const ROOT = path.resolve(__dirname, '..');
const FILES = ['appointments.html', 'appt-time.js', 'index.html', 'supabase-init.js', 'scripts/validate.sh'];
const LIVE = {}; FILES.forEach(f => { LIVE[f] = fs.readFileSync(path.join(ROOT, f), 'utf8'); });

function extractFunction(src, name) {
  const i = src.indexOf('function ' + name + '('); if (i < 0) return '';
  let j = src.indexOf('{', i), d = 0;
  for (let k = j; k < src.length; k++) { if (src[k] === '{') d++; else if (src[k] === '}') { d--; if (d === 0) return src.slice(i, k + 1); } }
  return '';
}
function ymd(d) { return d.getFullYear() + '-' + ('0' + (d.getMonth() + 1)).slice(-2) + '-' + ('0' + d.getDate()).slice(-2); }
const TODAY = ymd(new Date()), PAST = ymd(new Date(Date.now() - 3 * 864e5));

const tick = () => new Promise(r => setTimeout(r, 15));
function block(src, start, end) { const i = src.indexOf(start), j = src.indexOf(end, i); return i < 0 || j < 0 ? '' : src.slice(i, j + end.length); }

/* sc: { appt, sessions, checked, confirms, rpcError, rpcThrow, offline, labs, editing, choices } */
async function boot(F, sc) {
  const log = [], DIALOGS = (sc.confirms || []).slice(), listeners = {};
  const held = () => (listeners.beforeunload || []).length > 0;
  function q(table) {
    const st = { table, op: null, patch: null, filters: [] };
    const api = {
      update(p) { st.op = 'update'; st.patch = JSON.parse(JSON.stringify(p)); return api; }, select() { return api; }, single() { return api; },
      eq(c, v) { st.filters.push([c, v]); return api; }, in(c, v) { st.filters.push([c, v]); return api; },
      then(res, rej) { log.push({ k: 'db', table: st.table, op: st.op, patch: st.patch, filters: st.filters, held: held() }); return Promise.resolve({ error: null, data: [] }).then(res, rej); }
    };
    return api;
  }
  const appt = Object.assign({ id: 'A1', patient_id: 'P1', provider_id: 'D1', status: 'confirmed', date: TODAY, dismissed_at: null }, sc.appt || {});
  const sessions = sc.sessions || [{ id: 'S1', status: 'planned', provider_id: 'D1', patient_id: 'P1' }];
  const rows = sessions.map(s => ({ getAttribute: a => a === 'data-session-id' ? s.id : (a === 'data-checked' ? ((sc.checked || sessions.map(x => x.id)).indexOf(s.id) > -1 ? '1' : '0') : null) }));
  const mkEl = (id, text) => { const at = {}; return { id, textContent: text, disabled: false, getAttribute: k => (k in at ? at[k] : null), setAttribute: (k, v) => { at[k] = String(v); }, removeAttribute: k => { delete at[k]; } }; };
  const btns = [mkEl('', '✕'), mkEl('', 'إلغاء'), mkEl('dcmSkipBtn', 'خروج فقط'), mkEl('dcmConfirmBtn', 'خرج + إكمال')], cls = new Set(['open']), ov = mkEl('dismissedCompleteModal', '');
  ov.classList = { add: c => cls.add(c), remove: c => cls.delete(c), toggle: (c, on) => on ? cls.add(c) : cls.delete(c), contains: c => cls.has(c) };
  ov.querySelectorAll = () => btns;
  const ui = () => ({ open: cls.has('open'), busy: cls.has('dcm-busy'), off: btns.every(b => b.disabled), labels: btns.map(b => b.textContent).join('|'), noEsc: ov.getAttribute('data-sy-no-esc') !== null, held: held() });
  const note = (k, x) => log.push(Object.assign({ k, ui: ui() }, x));
  const ctx = {
    console: { log() {}, warn() {}, error() {} }, Promise, Date, JSON, Math, String, Array, Object, setTimeout: (f, ms) => setTimeout(f, Math.min(ms, sc.fast ? 20 : ms)), clearTimeout,
    appointments: [appt], sessionsByAppt: { A1: sessions }, labOrdersByAppt: {}, CLINIC_DOCTORS: [{ id: 'D1', name: 'د' }],
    currentUser: { id: 'U1' }, editingId: sc.editing ? 'A1' : null, patientsCache: {}, _apptDentFail: false,
    TIME_STAGES: [{ key: 'dismissed_at', label: '✅ خرج' }],
    _phase8cState: { apptId: 'A1', btnEl: null }, _phase8cInFlight: false,
    SyDialog: { confirm: async () => { note('dialog'); return DIALOGS.length ? DIALOGS.shift() : true; } },
    isPlannedAppt: a => a.is_planned === true, labStageOpen: () => false, apptFuMultiVisit: () => false,
    apptFuIsExtraction: () => false, apptFuMarkNeed: async () => {}, reallocateAfterNoShowFee: async () => { note('realloc'); return { ok: true }; },
    _apptSyncToothStatusOnComplete: async () => { note('chart'); }, autoDeliverLinkedLabs: async () => { note('labs'); return { updated: sc.labs || 0, failed: 0 }; },
    apptPromptMaterialDeductionBulk: async () => { note('materials'); }, apptAuditDetached: (id, n) => note('auditDetach', { n }),
    loadAppointments: async () => { note('reload'); }, render: () => { note('render'); },
    renderApptProcedures() {}, renderApptLabOrders() {}, dateStr: d => ymd(d), dcmFuChoices: () => sc.choices || {},
    showToast: (m, bad) => note('toast', { m: String(m), bad: !!bad }), getPatientName: () => 'رمال', fmtTime12: t => t,
    isConfirmationConstraintError: () => false, isMissingTimeColumnError: () => false, warnTimeTrackingMigrationOnce() {},
    document: { getElementById: id => id === 'dismissedCompleteModal' ? ov : null, querySelectorAll: () => rows }
  };
  const rpc = async (name, args) => {
    log.push({ k: 'rpc', name, args: JSON.parse(JSON.stringify(args)), ui: ui() });
    if (sc.hang) return new Promise(() => {});
    if (sc.rpcThrow) throw new TypeError('Failed to fetch');
    if (sc.rpcError) return { data: null, error: sc.rpcError };
    return { error: null, data: { status: args.p_complete ? 'completed' : appt.status, dismissed_at: appt.dismissed_at || sc.serverStamp || args.p_stamp, completed: args.p_sessions.length, detached: args.p_detach.length } };
  };
  ctx.window = { sb: { from: q, rpc }, navigator: { onLine: !sc.offline }, logAudit: async t => { note('audit', { t }); await tick(); note('auditDone'); }, SyAudit: { stamp: async () => { note('stampAudit'); await tick(); note('auditDone'); } },
    SyApptFu: { offer: () => note('offer'), closeAfter: async (id, o) => { note('fuClose', { id, ask: o.ask }); return true; }, closeAfterMany: async ids => { note('fuAsk', { ids: ids.join() }); return 0; } },
    addEventListener: (e, f) => { (listeners[e] = listeners[e] || []).push(f); }, removeEventListener: (e, f) => { listeners[e] = (listeners[e] || []).filter(x => x !== f); } };
  vm.createContext(ctx);
  const AP = F['appointments.html'], AT = F['appt-time.js'], SI = F['supabase-init.js'];
  const shared = block(SI, '  window.SyLeave = (function () {', '\n  })();') + '\n' + block(SI, '  window.SyApptVisit = {', '\n  };');
  const code = [shared, 'async ' + extractFunction(AP, 'completeApptWithProcedures'), extractFunction(AP, 'apptImplantSite'), extractFunction(AP, 'apptIsImplantKey'),
    'async ' + extractFunction(AP, 'apptImplantCrownBlock'), 'async ' + extractFunction(AP, 'apptBridgeImplantBlock'), 'var _apptDentSkipped = [], TREATMENTS = [];', 'async ' + extractFunction(AP, 'apptDentureFixedBlock'), extractFunction(AP, '_apptTeethPhrase'), extractFunction(AP, '_apptSessionTreatmentKey'), extractFunction(AP, '_apptKeyPart'), 'async ' + extractFunction(AP, 'apptOpenExtBlock'), extractFunction(AP, 'apptSiteTxKind'), extractFunction(AP, 'apptExtFirst'), 'async ' + extractFunction(AT, 'recordApptTime'),
    extractFunction(AT, 'apptStampDone'), extractFunction(AT, 'dcmBusy'), extractFunction(AT, 'dcmClose'), extractFunction(AT, 'dcmDone'), extractFunction(AT, 'closeDismissedCompleteModal'), 'async ' + extractFunction(AT, 'apptCheckoutOnly'),
    'async ' + extractFunction(AT, 'dismissedSkipComplete'), 'async ' + extractFunction(AT, 'dismissedConfirmComplete')].join('\n');
  vm.runInContext(code + '\nthis.__f = { completeApptWithProcedures, dismissedConfirmComplete, dismissedSkipComplete, closeDismissedCompleteModal, recordApptTime };', ctx);
  return { ctx, log, appt, ui, held, f: ctx.__f };
}
const S2 = () => [{ id: 'S1', status: 'planned', provider_id: 'D1', patient_id: 'P1' }, { id: 'S2', status: 'planned', provider_id: 'D1', patient_id: 'P1' }];
const direct = L => L.filter(x => x.k === 'db' && (x.table === 'appointments' || x.table === 'ledger_sessions'));
const rpcs = L => L.filter(x => x.k === 'rpc');
const at = (L, k, t) => L.findIndex(x => x.k === k && (!t || t.test(x.m || x.t || '')));

async function run(F) {
  const out = [], ok = (c, m) => out.push([!!c, m]);
  /* مشهدٌ لا ينتهي = سقوط (لا خروجٌ صامت بحلقة أحداثٍ فارغة) */
  const guard = async (name, fn) => { let t; try { await Promise.race([fn(), new Promise((_, no) => { t = setTimeout(() => no(new Error('never finished')), 6000); })]); } catch (e) { ok(false, name + ' — threw: ' + (e && e.message)); } clearTimeout(t); };

  /* (١) الكامل اليوم — حالةُ ربا ورمال */
  await guard('full', async () => {
    const B = await boot(F, {}); await B.f.dismissedConfirmComplete();
    const L = B.log, R = rpcs(L), a = (R[0] || {}).args || {};
    ok(R.length === 1 && R[0].name === 'complete_appt_visit' && direct(L).length === 0, 'full today: one call, no separate write on the sessions or the appointment');
    ok(a.p_appt === 'A1' && a.p_sessions.join() === 'S1' && a.p_detach.length === 0 && a.p_complete === true && !!a.p_stamp && a.p_unify === false, 'full today: the call carries the treatment, «completed» and the checkout time together');
    ok(at(L, 'rpc') === 0 && ['chart', 'realloc', 'labs', 'audit', 'toast', 'reload'].every(k => at(L, k) > 0), 'full today: it is the first thing written — the chart, the accounts, the lab and the log follow');
    const before = L.slice(0, at(L, 'toast', /تم إكمال/)).filter(x => x.ui);
    ok(before.length >= 5 && before.filter(x => x.k === 'auditDone').length === 2 && before.every(x => x.ui.open && x.ui.busy && x.ui.off && x.ui.noEsc && /جارٍ الحفظ/.test(x.ui.labels)), 'while saving: the window stays open, says «جارٍ الحفظ…», every button is off and Escape does nothing');
    ok(before.every(x => x.ui.held) && !B.held() && !L[at(L, 'reload')].ui.held, 'while saving the browser asks before leaving — and not once everything is written');
    ok(at(L, 'stampAudit') > -1 && at(L, 'audit', /bulk_complete/) < at(L, 'toast') && at(L, 'stampAudit') < at(L, 'toast') && L.filter(x => x.k === 'stampAudit').length === 1, 'the completion line and the «checked out» line are logged before the window closes, once');
    const u = B.ui(), e = at(L, 'toast', /^✅ خرج — رمال/);
    ok(!L[at(L, 'toast')].ui.open && !u.open && !u.busy && !u.off && !u.noEsc && !/جارٍ/.test(u.labels), 'done: the window is closed and its buttons are back to normal');
    ok(e > at(L, 'toast', /تم إكمال/) && at(L, 'offer') > e && B.appt.dismissed_at === a.p_stamp && B.ctx._phase8cInFlight === false && B.ctx._phase8cState === null, 'done: «✅ خرج — patient», then the follow-up question, the same time shown locally');
  });
  await guard('other device', async () => {
    const B = await boot(F, { serverStamp: '2026-01-01T09:00:00Z' }); await B.f.dismissedConfirmComplete();
    ok(B.appt.dismissed_at === '2026-01-01T09:00:00Z', 'the time shown is the one the database kept');
  });
  /* (٢) الجزئي */
  await guard('subset', async () => {
    const B = await boot(F, { sessions: S2(), checked: ['S1'] }); await B.f.dismissedConfirmComplete();
    const L = B.log, R = rpcs(L), a = R[0].args;
    ok(R.length === 1 && direct(L).length === 0 && a.p_sessions.join() === 'S1' && a.p_detach.join() === 'S2' && a.p_complete === false && !!a.p_stamp, 'some of them: the done one, the detached one and the stamp in one call — the status is left alone');
    ok(at(L, 'auditDetach') > -1 && L[at(L, 'auditDetach')].n === 1 && at(L, 'labs') === -1, 'some of them: the detach is logged, the lab is not delivered');
  });
  /* (٣) إلغاءُ سؤال اختلاف الطبيب */
  await guard('cancel', async () => {
    const B = await boot(F, { sessions: [{ id: 'S1', status: 'planned', provider_id: 'D9', patient_id: 'P1' }], confirms: [false, false] }); await B.f.dismissedConfirmComplete();
    ok(rpcs(B.log).length === 0 && direct(B.log).length === 0 && !B.appt.dismissed_at && !B.held() && !B.ui().busy, 'cancelled at the doctor question: nothing written, nothing left locked');
    const C = await boot(F, { sessions: [{ id: 'S1', status: 'planned', provider_id: 'D9', patient_id: 'P1' }], confirms: [true] }); await C.f.dismissedConfirmComplete();
    ok(rpcs(C.log)[0].args.p_unify === true, 'one doctor for all: asked from the database in the same call');
  });
  /* (٤) زرُّ «إكمال الموعد» بنافذة الموعد */
  await guard('button', async () => {
    for (const [sc, want, m] of [[{}, a => !!a.p_stamp, 'today: «completed» with the checkout time'], [{ appt: { date: PAST } }, a => a.p_stamp === null, 'a past day: no invented checkout time'],
      [{ appt: { dismissed_at: '2026-01-01T10:00:00Z' } }, a => a.p_stamp === null, 'an existing stamp is not sent again']]) {
      const B = await boot(F, Object.assign({ editing: true }, sc)); await B.f.completeApptWithProcedures();
      const R = rpcs(B.log);
      ok(R.length === 1 && direct(B.log).length === 0 && R[0].args.p_complete === true && want(R[0].args) && !B.held(), 'appointment window — ' + m);
    }
  });
  /* (٥) الفشل: لا شيءَ بعده */
  await guard('failure', async () => {
    const after = L => L.filter(x => ['chart', 'realloc', 'labs', 'audit', 'stampAudit', 'fuClose', 'materials', 'offer', 'db'].includes(x.k)).length;
    for (const [sc, re, m] of [[{ rpcThrow: true }, /لم يتأكد الحفظ/, 'the connection broke'], [{ hang: true, fast: true }, /لم يتأكد الحفظ/, 'no answer at all'], [{ rpcThrow: true, offline: true }, /لا يوجد اتصال — لم يُحفظ شيء/, 'offline'],
      [{ rpcError: { code: '23514', message: 'x' } }, /تعذّر إنهاء الموعد — لم يُحفظ شيء/, 'the database refused']]) {
      const B = await boot(F, Object.assign({ sessions: S2(), checked: ['S1'] }, sc)); await B.f.dismissedConfirmComplete();
      const u = B.ui(), t = B.log[at(B.log, 'toast')] || {};
      ok(after(B.log) === 0 && re.test(t.m || '') && t.bad && !B.appt.dismissed_at, m + ': nothing is written after it, and the message says so');
      ok(u.open && !u.busy && !u.off && !u.held && !/جارٍ/.test(u.labels) && B.ctx._phase8cInFlight === false && B.ctx._phase8cState !== null, m + ': the window stays with its choices, ready to press again');
    }
    const B = await boot(F, { rpcError: { code: 'P0001', message: 'visit_session_missing' } }); await B.f.dismissedConfirmComplete();
    ok(after(B.log) === 0 && /تغيّرت علاجات هذا الموعد/.test(B.log[at(B.log, 'toast')].m) && at(B.log, 'reload') > -1 && !B.ui().open && !B.held(), 'changed elsewhere: nothing written, the list is reloaded and the stale window closes');
  });
  /* (٦) «فقط تسجيل الخروج» وبلا تحديد */
  await guard('checkout only', async () => {
    for (const [fn, sc, m] of [['dismissedSkipComplete', { sessions: S2(), labs: 1 }, 'checkout only'], ['dismissedConfirmComplete', { sessions: S2(), checked: [], labs: 1 }, 'nothing ticked']]) {
      const B = await boot(F, sc); await B.f[fn]();
      const L = B.log, R = rpcs(L), a = (R[0] || { args: {} }).args;
      ok(R.length === 1 && direct(L).length === 0 && a.p_sessions.length === 0 && a.p_detach.join() === 'S1,S2' && a.p_complete === false && !!a.p_stamp, m + ': the detach and the stamp in one call');
      ok(at(L, 'labs') > 0 && L[at(L, 'labs')].ui.busy && L[at(L, 'labs')].ui.held && at(L, 'toast', /^✅ خرج/) > at(L, 'labs') && at(L, 'toast', /تم تسليم 1/) > -1 && !B.ui().open && !B.held(), m + ': the lab follows while the window is still saving, then it closes');
    }
    const B = await boot(F, { sessions: S2(), rpcThrow: true }); await B.f.dismissedSkipComplete();
    ok(at(B.log, 'labs') === -1 && !B.appt.dismissed_at && B.ui().open && !B.ui().busy && !B.held(), 'checkout only, save failed: no lab write, the window stays');
    const O = await boot(F, { sessions: S2(), offline: true }); await O.f.dismissedSkipComplete();
    const D = direct(O.log);
    ok(rpcs(O.log).length === 0 && D.length === 1 && D[0].table === 'appointments' && Object.keys(D[0].patch).join() === 'dismissed_at' && !O.ui().open, 'checkout only, offline: the stamp alone goes to the queue as before');
  });
  /* (٧) «اكتمل العلاج» المختار كتابةٌ كغيرها */
  await guard('follow-up choice', async () => {
    const kid = () => [{ id: 'S1', status: 'planned', provider_id: 'D1', patient_id: 'P1', parent_id: 'B1' }];
    let B = await boot(F, { sessions: kid(), choices: { S1: 'close' } }); await B.f.dismissedConfirmComplete();
    let i = at(B.log, 'fuClose');
    ok(i > -1 && B.log[i].id === 'B1' && B.log[i].ask === false && B.log[i].ui.busy && B.log[i].ui.held && i < at(B.log, 'toast', /تم إكمال/) && at(B.log, 'fuAsk') === -1, '«اكتمل العلاج» picked: written before the window closes');
    B = await boot(F, { sessions: kid(), choices: { S1: 'open' } }); await B.f.dismissedConfirmComplete();
    ok(at(B.log, 'fuClose') === -1 && at(B.log, 'fuAsk') === -1, '«مستمر» picked: nothing');
    B = await boot(F, { sessions: kid(), editing: true }); await B.f.completeApptWithProcedures();
    ok(at(B.log, 'fuClose') === -1 && B.log[at(B.log, 'fuAsk')].ids === 'B1' && at(B.log, 'fuAsk') > at(B.log, 'reload'), 'no choice (appointment window): asked after the reload, as before');
  });
  /* (٨) الإغلاقُ أثناء الحفظ · لوحةُ التحكم · البوابة */
  await guard('wires', async () => {
    const B = await boot(F, {}); B.ctx._phase8cInFlight = true; B.f.closeDismissedCompleteModal();
    ok(B.ui().open && B.ctx._phase8cState !== null, 'closing is ignored while the save is running');
    const rd = extractFunction(F['index.html'], 'recordDashApptTime');
    ok(/_dashDetach = plannedList\.map\(/.test(rd) && !/appointment_id: null \}\)/.test(rd) && /await window\.SyApptVisit\.save\(apptId, \{ detach: _dashDetach, stamp: nowIso \}\)/.test(rd)
      && /_asVisit = _dashDetach\.length > 0 && !\(window\.navigator && window\.navigator\.onLine === false\)/.test(rd), 'dashboard «not done»: the detach and the stamp in one call (offline: the stamp alone)');
    ok((rd.match(/_leave = window\.SyLeave\.hold\(\)/g) || []).length === 2 && /\} finally \{ _leave\(\); \}/.test(rd) && rd.indexOf('_leave = window.SyLeave.hold()') < rd.indexOf("update({ status: 'delivered'"), 'dashboard: the browser asks before leaving during the lab and checkout writes, and lets go at the end');
    const V = F['scripts/validate.sh'];
    ok(/node "\$S\/prove-appt-dismiss-stamp\.js" --self-test/.test(V) && /bash "\$S\/appt-dismiss-db\/run\.sh" --self-test/.test(V) && /bash "\$S\/appt-visit-db\/run\.sh" \| tail -1/.test(V) && /bash "\$S\/appt-visit-db\/run\.sh" --self-test/.test(V), 'the prover and the M277/M309 database tests are in the gate with their mutations');
  });
  return out;
}

const rep = (file, a, b) => F => { const s = F[file]; if (s.split(a).length !== 2) throw new Error('anchor ' + JSON.stringify(a.slice(0, 60))); const G = Object.assign({}, F); G[file] = s.split(a).join(b); return G; };
const AP_ = 'appointments.html', AT_ = 'appt-time.js', SI_ = 'supabase-init.js', IX_ = 'index.html';
const MUT = [
  ['window closes on press (old behaviour)', rep(AT_, "  dcmBusy(true, 'dcmConfirmBtn');", "  dcmClose();")],
  ['skip button without the busy state', rep(AT_, "  dcmBusy(true, 'dcmSkipBtn');", "")],
  ['buttons stay live while saving', rep(AT_, "    b.disabled = !!on;\n", "")],
  ['Escape works while saving', rep(AT_, "  if (on) ov.setAttribute('data-sy-no-esc', '1'); else", "  if (!on)")],
  ['✕ works while saving', rep(AT_, "  if (_phase8cInFlight) return;   /* M309: الحفظُ جارٍ — لا تُغلق بنصف الطريق */\n", "")],
  ['no leave guard', rep(AP_, "  var _leave = window.SyLeave ? window.SyLeave.hold() : function(){};", "  var _leave = function(){};")],
  ['leave guard never released', rep(AP_, "(ما بعدها قراءةٌ وأسئلة) */\n  _leave();\n", "(ما بعدها قراءةٌ وأسئلة) */\n")],
  ['leave guard kept after a failure', rep(AP_, "  if (_vis.error) {\n    _leave();\n", "  if (_vis.error) {\n")],
  ['leave guard ignores release', rep(SI_, "if (--n === 0) window.removeEventListener", "if (false) window.removeEventListener")],
  ['checkout only without the guard', rep(AT_, "  var leave = window.SyLeave ? window.SyLeave.hold() : function(){};", "  var leave = function(){};")],
  ['failure goes on', rep(AP_, "    if (!_vis.retry) await loadAppointments();\n    return false;\n", "    if (!_vis.retry) await loadAppointments();\n")],
  ['failure closes the window', rep(AP_, "    if (dismissOpts) dismissOpts.retry = _vis.retry;\n", "")],
  ['stale window stays', rep(SI_, "if (/visit_session_missing/.test(m)) return { error: err, retry: false,", "if (/visit_session_missing/.test(m)) return { error: err, retry: true,")],
  ['broken answer reported as «nothing saved»', rep(SI_, "      if (!err.code) return", "      if (false) return")],
  ['no time limit', rep(SI_, "res({ error: { message: 'timeout' } });", "")],
  ['status never completed', rep(AP_, "    complete: _isFullSet,", "    complete: false,")],
  ['subset completes the appointment', rep(AP_, "    complete: _isFullSet,", "    complete: true,")],
  ['stamp not sent', rep(AP_, "stamp: _stampAt, unify", "stamp: null, unify")],
  ['past day stamped', rep(AP_, " && String(_curAppt.date || '').slice(0, 10) === dateStr(new Date()))\n    ? new Date", ")\n    ? new Date")],
  ['existing stamp resent', rep(AP_, "&& _curAppt && !_curAppt.dismissed_at && String", "&& _curAppt && String")],
  ['detach dropped', rep(AP_, "detach: (dismissOpts && dismissOpts.detachIds) || [],", "detach: [],")],
  ['detach not logged', rep(AP_, "apptAuditDetached(apptId, _vis.data.detached);", "void 0;")],
  ['one doctor ignored', rep(AP_, "unify: !!(unifyProviders && apptProviderId)", "unify: false")],
  ['local time kept over the database', rep(AP_, "    _stampAt = _vis.data.dismissed_at || _stampAt;", "    _stampAt = _stampAt;")],
  ['window closes before the log', rep(AP_, "    try { await Promise.race([Promise.all([_audP, _audS])", "    if (dismissOpts) dismissOpts.onSaved();\n    try { await Promise.race([Promise.all([_audP, _audS])")],
  ['«checked out» logged twice', rep(AP_, " dismissOpts.stampAudited = true;", "")],
  ['«complete» written after the window closes', F => { const s = F[AP_], a = s.indexOf("    for (var fk = 0; fk < _fuOrder.length; fk++) {"), b = s.indexOf("  } catch (e) { console.warn('follow-up close skipped:', e); }", a), L = s.slice(a, b), G = Object.assign({}, F);
    if (a < 0 || b < 0) throw new Error('anchor'); let t = s.slice(0, a) + s.slice(b); const k = "  showToast(icon + ' ' + parts.join(' • '));\n"; if (t.split(k).length !== 2) throw new Error('anchor2'); G[AP_] = t.split(k).join(k + L); return G; }],
  ['checkout only: lab before the save', rep(AT_, "    var v = await window.SyApptVisit.save(", "    await autoDeliverLinkedLabs(apptId); var v = await window.SyApptVisit.save(")],
  ['checkout only offline calls the server', rep(AT_, "  if (window.navigator && window.navigator.onLine === false) return (await recordApptTime", "  if (false) return (await recordApptTime")],
  ['dashboard detach apart', rep(IX_, "window.SyApptVisit.save(apptId, { detach: _dashDetach, stamp: nowIso })", "window.sb.from('appointments').update(patch).eq('id', apptId)")],
  ['dashboard guard never released', rep(IX_, "  } finally { _leave(); }", "  }")]
];

(async () => {
  const res = await run(LIVE);
  res.filter(r => !r[0]).forEach(r => console.error('  ✗ ' + r[1]));
  if (res.some(r => !r[0])) { console.error('prove-appt-dismiss-stamp ❌ ' + res.filter(r => !r[0]).length + '/' + res.length); process.exit(1); }
  if (process.argv.indexOf('--self-test') < 0) { console.log('prove-appt-dismiss-stamp ✅ ' + res.length + ' توكيداً'); return; }
  const dull = [];
  for (const [name, mut] of MUT) {
    let F2; try { F2 = mut(LIVE); } catch (e) { dull.push(name + ' (' + e.message + ')'); continue; }
    const r = await run(F2); if (!r.some(x => !x[0])) dull.push(name);
  }
  if (dull.length) { dull.forEach(n => console.error('  ✗ طفرةٌ لم تعضّ: ' + n)); console.error('prove-appt-dismiss-stamp ❌ ' + (MUT.length - dull.length) + '/' + MUT.length); process.exit(1); }
  console.log('prove-appt-dismiss-stamp ✅ ' + res.length + ' توكيداً · ' + MUT.length + '/' + MUT.length + ' طفرات تعضّ');
})();
