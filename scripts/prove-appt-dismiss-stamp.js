#!/usr/bin/env node
/* M277 — «خرج» ← نافذة الإكمال ← «تأكيد» لا يترك موعداً «مكتملاً» بلا ختم خروج (بلاغ المالك 17/12/2026، رمال بالحاج).
   كان الختمُ آخرَ خطوةٍ بعد إرجاع completeApptWithProcedures — أي بعد الرسالة «تم» وإعادة التحميل وفحص المواد — فتركُ
   الصفحة بعد «تم» أضاعه (السجلّ: PATCH status=completed ثم صفحةٌ جديدة بعد ثانية، بلا PATCH dismissed_at).
   يشغّل الدوالَّ الحيّة (completeApptWithProcedures من appointments.html · dismissedConfirmComplete · recordApptTime ·
   apptStampDone من appt-time.js) بسياق vm مع قاعدةٍ وهمية تسجّل ترتيبَ كلِّ كتابةٍ ورسالة:
     • الكامل اليوم: الختمُ في طلب «مكتمل» نفسه · قبل الرسالة وإعادة التحميل · بلا ختمٍ ثانٍ بعدها · سؤالُ المتابعة بعده.
     • الجزئي اليوم: فكُّ غير المحدد قبل الجلسات · الختمُ وحده قبل الرسالة · الحالةُ لا تُمسّ.
     • إلغاءُ سؤال الطبيب: لا كتابةَ إطلاقاً (لا فكّ ولا ختم).
     • زرُّ «إكمال الموعد» بنافذة الموعد: اليوم يُختم · يومٌ مضى أو ختمٌ قائم لا يُمسّ.
     • فشلُ كتابة الإكمال ⇒ المسارُ المعتاد (recordApptTime) يحاول الختم برسالته.
   --self-test: كلُّ طفرةٍ يجب أن تُحمرّ توكيداً. */
'use strict';
const fs = require('fs'), path = require('path'), vm = require('vm');
const ROOT = path.resolve(__dirname, '..');
const FILES = ['appointments.html', 'appt-time.js', 'scripts/validate.sh'];
const LIVE = {}; FILES.forEach(f => { LIVE[f] = fs.readFileSync(path.join(ROOT, f), 'utf8'); });

function extractFunction(src, name) {
  const i = src.indexOf('function ' + name + '('); if (i < 0) return '';
  let j = src.indexOf('{', i), d = 0;
  for (let k = j; k < src.length; k++) { if (src[k] === '{') d++; else if (src[k] === '}') { d--; if (d === 0) return src.slice(i, k + 1); } }
  return '';
}
function ymd(d) { return d.getFullYear() + '-' + ('0' + (d.getMonth() + 1)).slice(-2) + '-' + ('0' + d.getDate()).slice(-2); }
const TODAY = ymd(new Date()), PAST = ymd(new Date(Date.now() - 3 * 864e5));

/* sc: { appt, sessions, checked, confirms: [bool...], failApptWrite, editing } */
async function boot(F, sc) {
  const log = [];
  const DIALOGS = (sc.confirms || []).slice();
  function q(table) {
    const st = { table, op: null, patch: null, filters: [] };
    const api = {
      update(p) { st.op = 'update'; st.patch = JSON.parse(JSON.stringify(p)); return api; },
      select() { return api; }, single() { return api; },
      eq(c, v) { st.filters.push([c, v]); return api; }, in(c, v) { st.filters.push([c, v]); return api; },
      then(res, rej) {
        log.push({ k: 'db', table: st.table, op: st.op, patch: st.patch, filters: st.filters });
        let error = null;
        if (st.table === 'appointments' && sc.failApptWrite && st.patch && st.patch.status) error = { message: 'network', code: 'X' };
        return Promise.resolve({ error, data: [] }).then(res, rej);
      }
    };
    return api;
  }
  const appt = Object.assign({ id: 'A1', patient_id: 'P1', provider_id: 'D1', status: 'confirmed', date: TODAY, dismissed_at: null }, sc.appt || {});
  const sessions = sc.sessions || [{ id: 'S1', status: 'planned', provider_id: 'D1', patient_id: 'P1' }];
  const rows = sessions.map(s => ({ getAttribute: a => a === 'data-session-id' ? s.id : (a === 'data-checked' ? ((sc.checked || sessions.map(x => x.id)).indexOf(s.id) > -1 ? '1' : '0') : null) }));
  const ctx = {
    console: { log() {}, warn() {}, error() {} }, Promise, Date, JSON, Math, String, Array, Object, setTimeout,
    appointments: [appt], sessionsByAppt: { A1: sessions }, labOrdersByAppt: {}, CLINIC_DOCTORS: [{ id: 'D1', name: 'د' }],
    currentUser: { id: 'U1' }, editingId: sc.editing ? 'A1' : null, patientsCache: {}, _apptDentFail: false,
    TIME_STAGES: [{ key: 'dismissed_at', label: '✅ خرج' }],
    _phase8cState: { apptId: 'A1', btnEl: null }, _phase8cInFlight: false,
    SyDialog: { confirm: async () => { log.push({ k: 'dialog' }); return DIALOGS.length ? DIALOGS.shift() : true; } },
    isPlannedAppt: a => a.is_planned === true, labStageOpen: () => false, apptFuMultiVisit: () => false, apptFuDoneDate: d => d,
    apptFuIsExtraction: () => false, apptFuMarkNeed: async () => {}, reallocateAfterNoShowFee: async () => ({ ok: true }),
    _apptSyncToothStatusOnComplete: async () => {}, autoDeliverLinkedLabs: async () => ({ updated: 0, failed: 0 }),
    apptPromptMaterialDeductionBulk: async () => { log.push({ k: 'materials' }); },
    loadAppointments: async () => { log.push({ k: 'reload' }); }, render: () => { log.push({ k: 'render' }); },
    renderApptProcedures() {}, renderApptLabOrders() {}, dateStr: d => ymd(d),
    showToast: m => log.push({ k: 'toast', m: String(m) }), getPatientName: () => 'رمال', fmtTime12: t => t,
    isConfirmationConstraintError: () => false, isMissingTimeColumnError: () => false, warnTimeTrackingMigrationOnce() {},
    closeDismissedCompleteModal() {},
    document: {
      getElementById: id => id === 'dismissedCompleteModal' ? { classList: { remove() {} } } : null,
      querySelectorAll: () => rows
    }
  };
  ctx.window = { sb: { from: q }, logAudit: () => log.push({ k: 'audit' }), SyApptFu: { offer: () => log.push({ k: 'offer' }) } };
  vm.createContext(ctx);
  const AP = F['appointments.html'], AT = F['appt-time.js'];
  /* M281: حارسُ «تاج على زرعة مخطّطة» يُستدعى من الإكمال — دوالُّه الحيّة تُحمَّل معه (جلساتُ هذا المثبت ليست خدمات موقع فيعيد '' بلا قراءة) */
  const code = ['async ' + extractFunction(AP, 'completeApptWithProcedures'), extractFunction(AP, 'apptImplantSite'), extractFunction(AP, 'apptIsImplantKey'),
    'async ' + extractFunction(AP, 'apptImplantCrownBlock'), 'async ' + extractFunction(AP, 'apptBridgeImplantBlock'), 'var _apptDentSkipped = [], TREATMENTS = [];', 'async ' + extractFunction(AP, 'apptDentureFixedBlock'), extractFunction(AP, '_apptTeethPhrase'), extractFunction(AP, '_apptSessionTreatmentKey'), extractFunction(AP, '_apptKeyPart'), 'async ' + extractFunction(AP, 'apptOpenExtBlock'), extractFunction(AP, 'apptSiteTxKind'), extractFunction(AP, 'apptExtFirst'), 'async ' + extractFunction(AT, 'recordApptTime'),
    extractFunction(AT, 'apptStampDone'), 'async ' + extractFunction(AT, 'dismissedConfirmComplete')].join('\n');
  vm.runInContext(code + '\nthis.__f = { completeApptWithProcedures, dismissedConfirmComplete, recordApptTime };', ctx);
  return { ctx, log, appt, f: ctx.__f };
}
const apptWrites = L => L.filter(x => x.k === 'db' && x.table === 'appointments');
const idx = (L, pred) => L.findIndex(pred);

async function run(F) {
  const out = [], ok = (c, m) => out.push([!!c, m]);
  const guard = async (name, fn) => { try { await fn(); } catch (e) { ok(false, name + ' — threw: ' + (e && e.message)); } };

  /* (١) الكامل اليوم عبر «خرج + إكمال المحدد» — حالةُ رمال */
  await guard('full', async () => {
    const B = await boot(F, {});
    await B.f.dismissedConfirmComplete();
    const L = B.log, W = apptWrites(L);
    const iStamp = idx(L, x => x.k === 'db' && x.table === 'appointments' && x.patch.status === 'completed' && x.patch.dismissed_at);
    const iSess = idx(L, x => x.k === 'db' && x.table === 'ledger_sessions' && x.patch.status === 'completed');
    const iToast = idx(L, x => x.k === 'toast' && /تم إكمال/.test(x.m)), iReload = idx(L, x => x.k === 'reload'), iMat = idx(L, x => x.k === 'materials');
    ok(iStamp > -1 && W.length === 1, 'full set today: one appointments write — status «completed» and dismissed_at together');
    ok(iSess > -1 && iSess < iStamp && iStamp < iToast && iStamp < iReload && iStamp < iMat, 'full set today: the stamp is written after the sessions and before the «تم» toast, the reload and the materials step');
    ok(W[0] && W[0].filters.some(f => f[0] === 'doctor_id' && f[1] === 'U1'), 'full set today: the stamp write is scoped to the clinic');
    const iEcho = idx(L, x => x.k === 'toast' && /^✅ خرج — رمال/.test(x.m)), iOffer = idx(L, x => x.k === 'offer');
    ok(iEcho > iToast && iOffer > iEcho && B.appt.dismissed_at === W[0].patch.dismissed_at, 'full set today: «✅ خرج — patient» toast and the follow-up question come after, with the same time reflected locally');
  });

  /* (٢) الجزئي اليوم */
  await guard('subset', async () => {
    const B = await boot(F, { sessions: [{ id: 'S1', status: 'planned', provider_id: 'D1', patient_id: 'P1' }, { id: 'S2', status: 'planned', provider_id: 'D1', patient_id: 'P1' }], checked: ['S1'] });
    await B.f.dismissedConfirmComplete();
    const L = B.log, W = apptWrites(L);
    const iDetach = idx(L, x => x.k === 'db' && x.table === 'ledger_sessions' && x.patch.appointment_id === null);
    const iSess = idx(L, x => x.k === 'db' && x.table === 'ledger_sessions' && x.patch.status === 'completed');
    const iStamp = idx(L, x => x.k === 'db' && x.table === 'appointments' && x.patch.dismissed_at);
    const iToast = idx(L, x => x.k === 'toast' && /تم إكمال/.test(x.m)), iReload = idx(L, x => x.k === 'reload');
    ok(iDetach > -1 && iDetach < iSess && L[iDetach].filters.some(f => f[0] === 'id' && f[1].join() === 'S2'), 'subset today: the unchecked session is detached first (only it)');
    ok(W.length === 1 && iStamp > iSess && iStamp < iToast && iStamp < iReload && !('status' in W[0].patch) && W[0].filters.some(f => f[0] === 'doctor_id' && f[1] === 'U1'), 'subset today: the stamp alone, clinic-scoped, before the toast and the reload — status untouched');
    ok(L.filter(x => x.k === 'db' && x.table === 'ledger_sessions' && x.patch.appointment_id === null).length === 1, 'subset today: detached once (not again after the return)');
  });

  /* (٣) إلغاءُ سؤال اختلاف الطبيب */
  await guard('cancel', async () => {
    const B = await boot(F, { sessions: [{ id: 'S1', status: 'planned', provider_id: 'D9', patient_id: 'P1' }, { id: 'S2', status: 'planned', provider_id: 'D1', patient_id: 'P1' }], checked: ['S1'], confirms: [false, false] });
    await B.f.dismissedConfirmComplete();
    ok(B.log.filter(x => x.k === 'db').length === 0 && !B.appt.dismissed_at, 'cancelled at the doctor prompt: nothing written — no detach, no stamp');
  });

  /* (٤) زرُّ «إكمال الموعد» بنافذة الموعد */
  await guard('button', async () => {
    let B = await boot(F, { editing: true });
    await B.f.completeApptWithProcedures();
    let W = apptWrites(B.log);
    ok(W.length === 1 && W[0].patch.status === 'completed' && W[0].patch.dismissed_at, 'modal button today: «completed» carries the stamp');
    B = await boot(F, { editing: true, appt: { date: PAST } });
    await B.f.completeApptWithProcedures();
    W = apptWrites(B.log);
    ok(W.length === 1 && W[0].patch.status === 'completed' && !('dismissed_at' in W[0].patch), 'modal button on a past day: no invented checkout time');
    B = await boot(F, { editing: true, appt: { dismissed_at: '2026-01-01T10:00:00Z' } });
    await B.f.completeApptWithProcedures();
    W = apptWrites(B.log);
    ok(W.length === 1 && !('dismissed_at' in W[0].patch) && B.appt.dismissed_at === '2026-01-01T10:00:00Z', 'modal button: an existing stamp is never overwritten');
  });

  /* (٥) فشلُ كتابة الإكمال ⇒ المسارُ المعتاد يختم */
  await guard('fallback', async () => {
    const B = await boot(F, { failApptWrite: true });
    await B.f.dismissedConfirmComplete();
    const W = apptWrites(B.log);
    ok(W.length === 2 && W[0].patch.status === 'completed' && Object.keys(W[1].patch).join() === 'dismissed_at', 'completion write failed: recordApptTime still tries the stamp on its own');
  });

  /* (٦) البوابة */
  ok(/node "\$S\/prove-appt-dismiss-stamp\.js" --self-test/.test(F['scripts/validate.sh']) && /bash "\$S\/appt-dismiss-db\/run\.sh" --self-test/.test(F['scripts/validate.sh']), 'the prover and the M277 database test are in the gate with their mutations');
  return out;
}

const rep = (file, a, b) => F => { const s = F[file]; if (s.split(a).length !== 2) throw new Error('anchor ' + JSON.stringify(a.slice(0, 50))); const G = Object.assign({}, F); G[file] = s.split(a).join(b); return G; };
const MUT = [
  ['stamp not in the completion write', rep('appointments.html', "    if (_stampAt) _u3Patch.dismissed_at = _stampAt;\n", '')],
  ['stamp after the toast (old order)', F => {
    const G = rep('appointments.html', "  if (dismissOpts && _stampAt && !_stampWritten) {", "  if (false) {")(F);
    return rep('appt-time.js', "      if (dismissOpts && dismissOpts.stampedAt) {", "      if (false) {")(rep('appointments.html', "    if (_stampAt) _u3Patch.dismissed_at = _stampAt;\n", '')(G));
  }],
  ['subset never stamped early', rep('appointments.html', "  if (dismissOpts && _stampAt && !_stampWritten) {", "  if (false) {")],
  ['past day stamped', rep('appointments.html', " && String(_curAppt.date || '').slice(0, 10) === dateStr(new Date()))", ')')],
  ['existing stamp overwritten', rep('appointments.html', "(_curAppt && !_curAppt.dismissed_at && String", "(_curAppt && String")],
  ['no detach', rep('appointments.html', "  if (dismissOpts && Array.isArray(dismissOpts.detachIds) && dismissOpts.detachIds.length) {", "  if (false) {")],
  ['double stamp after return', rep('appt-time.js', "      if (dismissOpts && dismissOpts.stampedAt) {\n        apptStampDone(apptId, 'dismissed_at', dismissOpts.stampedAt);\n      } else {", "      {")],
  ['stampedAt not reported', rep('appointments.html', "    if (dismissOpts) dismissOpts.stampedAt = _stampAt;\n", '')],
  ['stamp write unscoped', rep('appointments.html', "        .update({ dismissed_at: _stampAt })\n        .eq('id', apptId).eq('doctor_id', currentUser.id);", "        .update({ dismissed_at: _stampAt })\n        .eq('id', apptId);")],
  ['no fallback on failure', rep('appointments.html', "    if (!u3.error && _stampAt) _stampWritten = true;", "    if (_stampAt) _stampWritten = true;")],
  ['detach before the prompts', F => {
    const s = F['appointments.html'], a = s.indexOf("  // M277: «خرج + إكمال المحدد» — الجلساتُ التي لم تُحدَّد"), b = s.indexOf("  var failed = 0;", a);
    const block = s.slice(a, b), G = Object.assign({}, F);
    let t = s.slice(0, a) + s.slice(b);
    const anchor = "  // ── Gap 2: provider-mismatch check";
    if (t.split(anchor).length !== 2) throw new Error('anchor');
    G['appointments.html'] = t.split(anchor).join(block + anchor); return G;
  }]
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
