#!/usr/bin/env node
/* 22/12/2026 — مثبتُ حفظ «التحديد المتعدد» مقابل نافذة السن، على الكود الحيّ (pp-dental.js · pp-modules.js · pp-clinical.js) وقاعدةٍ وهمية.
   بلاغُ المالك («راجع الموضوع بشكل موسع»):
   ① الأشعةُ (وكلُّ تشخيصٍ «سن كامل») جلسةٌ بلا رسم — لا تمحو دعامةَ جسرٍ ولا قلعاً مخطّطاً ولا بترَ لب؛ وعلاجُ «سن كامل» آخر على دعامةٍ جلسةٌ والرسمُ باقٍ.
   ② مخطّطٌ آخر على السطح نفسه يُسأل عنه مرةً واحدة قبل أي كتابة، والرفضُ لا يكتب شيئاً.
   ③ المركّبُ يمحو مفرداتِه بالمسارات الثلاثة (نافذة السن · التحديد المتعدد · «حفظ + إرسال لمخبر»)، والتاجُ المنجز يمحو الحشوات بالمخبر كذلك.
   ④ معالجةُ جذرٍ بنقرةٍ على التاج ⇒ كلُّ الجذور جلسةً واحدة؛ نقرةٌ ثانية/«تراجع» تلغيها دفعةً؛ ونقرةُ جذرٍ له وحده.
   ⑤ سطرُ «لكل جلسة · المجموع».
   --self-test: كلُّ طفرةٍ يجب أن تعضّ. */
let jsdomOk = true; try { require.resolve('jsdom'); } catch (e) { jsdomOk = false; }
if (!jsdomOk) { console.warn('⚠️  jsdom غائبة — تخطّي مثبت حفظ التحديد المتعدد (npm install jsdom --no-save)'); process.exit(0); }
const { LIVE, boot, T } = require('./dom-smoke/chart-modes-boot.js');
const fs = require('fs'), path = require('path');
const APPT = fs.readFileSync(path.join(__dirname, '..', 'appointments.html'), 'utf8');

const BR = 'bx', XR = 'xray', PU = 'pulp', WH = 'whole-x', RC = 'rct', CR = 'cr', F1 = 'fill1', F2 = 'fill2', EX = 'ext', PO = 'post';
const TX = [T(BR, 'جسر', 'bridge', 'prosthodontics'), T(XR, 'أشعة', 'whole', 'diagnostic'), Object.assign(T(PU, 'بتر لب', 'whole', 'pediatric'), { pulpotomy: true }),
  T(WH, 'علاج سن كامل', 'whole', 'surgical'), T(RC, 'لبية', 'root', 'endodontics'), Object.assign(T(CR, 'تاج زركون', 'crown_full', 'prosthodontics'), { needs_lab: true }),
  T(F1, 'حشوة أ', 'crown', 'restorative'), T(F2, 'حشوة ب', 'crown', 'restorative'), T(EX, 'قلع تجريبي', 'extraction', 'surgical'), Object.assign(T(PO, 'وتد', 'root', 'endodontics'), { root_post: 'fiber' })];
const BRIDGE = st => ({ 35: { WHOLE: [BR, st] }, 36: { WHOLE: [EX, 'completed'], PONTIC: [BR, st] }, 37: { WHOLE: [BR, st] } });

async function behave(w) {
  const r = {}, $ = id => w.document.getElementById(id), tick = ms => new Promise(f => setTimeout(f, ms || 0));
  w.eval('loadTreatmentsFromSupabase = function(){ return Promise.resolve(); }; syncPaymentStatus = function(){ return Promise.resolve(); }; labsPlanOk = function(){ return true; };');
  TX.forEach(t => w.TREATMENTS.push(JSON.parse(JSON.stringify(t))));
  let asked = [], answer = true;
  w.SyDialog = { confirm: o => { asked.push(o.message || o); return Promise.resolve(answer); }, choose: () => Promise.resolve(null) };
  const reset = tm => {
    if (w.eval('window.__batchMode')) w.toggleBatchMode();
    w.closeModal('toothModal');
    w.__DB.teeth_status = []; w.__DB.ledger_sessions = []; w.__OPS = []; w.__TOASTS.length = 0; asked = []; answer = true;
    w.__FAIL_LEDGER = null; w.__LEDGER_SINGLES = 0;
    w.eval('teethMap = {}; sessions = []; window.teethDx = {}; teethDx = window.teethDx;');
    for (const n in tm || {}) for (const s in tm[n]) {
      const [k, st] = tm[n][s];
      w.__DB.teeth_status.push({ doctor_id: w.eval('currentUser.id'), patient_id: w.eval('patientId'), tooth_num: n, surface: s, treatment_key: k, status: st });
      w.eval(`(function(){ var m = teethMap['${n}'] = teethMap['${n}'] || {}; m['${s}'] = '${k}'; (m.__status = m.__status || {})['${s}'] = '${st}'; })()`);
    }
  };
  const rows = () => w.__DB.teeth_status.map(x => `${x.tooth_num}/${x.surface}=${x.treatment_key}:${x.status}`).sort().join(' ');
  const sess = () => w.__DB.ledger_sessions.map(x => `${x.tooth_num}/${x.surface}=${x.treatment_key}:${x.status}`).sort().join(' ');
  const mem = n => w.eval(`JSON.stringify(Object.keys(teethMap['${n}'] || {}).filter(function(k){ return k.charAt(0) !== '_'; }).sort())`);
  const toasts = () => w.__TOASTS.join(' | ');
  const pick = async (key, clicks, st) => { w.toggleBatchMode(); await tick(3); w.batchSetStatus(st || 'completed'); w.batchPickTx(key); clicks.forEach(c => w.batchToggleAt(c[0], c[1])); };
  const batch = async (key, clicks, st) => { await pick(key, clicks, st); w.batchApply(); $('toothDate').value = '2026-12-22'; await w.saveToothTreatment(); await tick(8); };
  const single = async (key, n, s, st, lab) => {
    await w.openToothModal(n, s); w.pickToothTreatment(key, w.getTreatment(key).name); if (st) w.eval(`pendingTreatStatus = '${st}'`);
    $('toothDate').value = '2026-12-22'; await (lab ? w.saveToothAndOpenLab() : w.saveToothTreatment()); await tick(8);
  };
  const B0 = '35/WHOLE=bx:completed 36/PONTIC=bx:completed 36/WHOLE=ext:completed 37/WHOLE=bx:completed';

  /* ① */
  reset(BRIDGE('completed')); await batch(XR, [[35, 'O'], [34, 'O'], [33, 'I']]);
  r.xrayBatchKeepsBridge = rows() === B0 && sess() === '33/WHOLE=xray:completed 34/WHOLE=xray:completed 35/WHOLE=xray:completed' && mem(34) === '[]';
  r.xrayBatchTwoRequests = w.__OPS.filter(o => o.table === 'teeth_status').length === 0 && w.__OPS.filter(o => o.table === 'ledger_sessions' && o.op === 'insert').length === 2;
  reset(BRIDGE('completed')); await single(XR, 35, 'O');
  r.xraySingleKeepsBridge = rows() === B0 && sess() === '35/WHOLE=xray:completed' && /بالجلسات — رسمُ السن بقي كما هو \(دعامة جسر\)/.test(toasts());
  reset({ 36: { WHOLE: [EX, 'planned'] }, 75: { WHOLE: [PU, 'completed'] } }); await batch(XR, [[36, 'O'], [75, 'O']]);
  r.xrayKeepsPlannedExtractionAndPulp = rows() === '36/WHOLE=ext:planned 75/WHOLE=pulp:completed' && asked.length === 0 && w.__DB.ledger_sessions.length === 2;
  reset({ 36: { WHOLE: [EX, 'planned'] } }); await single(XR, 36, 'O', 'planned');
  r.xraySinglePlannedNoQuestion = rows() === '36/WHOLE=ext:planned' && sess() === '36/WHOLE=xray:planned' && asked.length === 0;
  reset(BRIDGE('completed')); await batch(WH, [[35, 'O'], [34, 'O']]);
  r.otherWholeKeepsBridgeDrawsElsewhere = rows() === '34/WHOLE=whole-x:completed ' + B0 && w.__DB.ledger_sessions.length === 2;
  reset(BRIDGE('completed')); await batch(WH, [[35, 'O'], [34, 'O']], 'existing_other');
  r.docOverBridgeRefusedWhole = rows() === B0 && w.__DB.ledger_sessions.length === 0 && /لا يُرسم فوقها علاجُ «السن كاملاً»: 35 \(دعامة جسر\)/.test(toasts());
  reset(BRIDGE('completed')); await single(WH, 35, 'O', 'existing_other');
  r.docSingleRefused = rows() === B0 && /السن 35 دعامة جسر/.test(toasts());
  reset(BRIDGE('existing_other')); await w.toggleExamMode(); w.examPick(XR); await w.examStamp(35, 'O'); await tick(5);
  r.examKeepsBridge = rows() === B0.replace(/bx:completed/g, 'bx:existing_other') && /دعامة جسر — لا يُرسم فوقه/.test(toasts()); await w.toggleExamMode();
  /* فشلُ الجلسات الجماعية لا يمحو رسماً ليس لها */
  reset(BRIDGE('completed')); w.__FAIL_LEDGER = { array: true, singleFrom: 1 }; await batch(XR, [[35, 'O'], [37, 'O']]);
  r.failedSessionOnlyKeepsRows = rows() === B0 && w.__DB.ledger_sessions.length === 1 && /توقفت الدفعة/.test(toasts());

  /* ② */
  reset({ 36: { R1: [F1, 'planned'] }, 46: { WHOLE: [EX, 'planned'] } });
  await pick(EX, [[46, 'O']]); r.secondPlannedExtractionRefused = w.eval('batchSel.length') === 0;
  reset({ 14: { O: [F1, 'planned'] }, 15: { O: [F1, 'planned'] }, 24: { O: [F1, 'completed'] } }); answer = false;
  await batch(F2, [[14, 'O'], [15, 'O'], [24, 'O'], [25, 'O']], 'planned');
  r.replaceAsksOnceRefusalWritesNothing = asked.length === 1 && /السن 14 — مخطّط عليه: حشوة أ/.test(asked[0]) && /السن 15 — مخطّط عليه: حشوة أ/.test(asked[0]) && !/السن 24/.test(asked[0]) && w.__OPS.filter(o => o.op !== 'select').length === 0
    && $('toothModal').classList.contains('open') && w.eval('window.__batchApplySel.length') === 4;
  answer = true; await w.saveToothTreatment(); await tick(8);
  r.replaceAcceptedSavesAll = asked.length === 2 && w.__DB.ledger_sessions.length === 4 && rows() === '14/O=fill2:planned 15/O=fill2:planned 24/O=fill2:planned 25/O=fill2:planned';
  reset({ 14: { O: [F2, 'planned'] } }); await batch(F2, [[14, 'O']], 'completed');
  r.sameTreatmentNoQuestion = asked.length === 0 && rows() === '14/O=fill2:completed';
  reset({ 14: { O: [F1, 'planned'] } }); answer = false; await single(F2, 14, 'O', 'planned');
  r.singleStillAsks = asked.length === 1 && /هذا السطح عليه علاجٌ مخطّط آخر: حشوة أ/.test(asked[0]) && rows() === '14/O=fill1:planned' && w.__DB.ledger_sessions.length === 0;
  reset({ 14: { CROWN_FULL: ['crown', 'planned'] } }); answer = false; await single(CR, 14, 'O', 'planned', true);
  r.labAsksToo = asked.length === 1 && rows() === '14/CROWN_FULL=crown:planned' && w.__DB.ledger_sessions.length === 0;

  /* ③ */
  reset({ 36: { O: [F1, 'completed'], B: [F1, 'completed'] }, 46: {} }); await batch(F2, [[36, 'M'], [36, 'O'], [36, 'D'], [46, 'O']]);
  r.compositeClearsParts = rows() === '36/B=fill1:completed 36/MOD=fill2:completed 46/O=fill2:completed' && mem(36) === '["B","MOD"]' && w.__DB.ledger_sessions.length === 2;
  reset({ 36: { R1: [F1, 'completed'], P1: [PO, 'completed'] } }); await batch(RC, [[36, 'O']]);
  r.rootsClearSingleKeepPost = rows() === '36/P1=post:completed 36/R1R2=rct:completed';
  reset({ 36: { O: ['cond-caries', 'condition'] } }); await batch(F2, [[36, 'M'], [36, 'O']]);
  r.compositeCarriesDiagnosis = w.__DB.teeth_status.length === 1 && /cond-caries/.test(w.__DB.teeth_status[0].dx_key || '') && /سبب العلاج/.test(w.__DB.ledger_sessions[0].notes || '');
  for (const lab of [false, true]) {
    reset({ 36: { O: [F1, 'completed'], R1: [RC, 'completed'] } }); await single(CR, 36, 'O', 'completed', lab);
    r['crownClearsFilling' + (lab ? 'Lab' : '')] = rows() === '36/CROWN_FULL=cr:completed 36/R1=rct:completed' && w.__DB.ledger_sessions.length === 1;
  }
  reset({ 36: { O: [F1, 'completed'] } }); await single(CR, 36, 'O', 'planned', true);
  r.plannedCrownLabKeepsFilling = rows() === '36/CROWN_FULL=cr:planned 36/O=fill1:completed';

  /* ④ */
  reset(); await pick(RC, [[36, 'O']]);
  r.crownClickAllRoots = JSON.stringify(w._batchMergedUnits()) === '[{"n":36,"s":"R1R2"}]';
  w.batchToggleAt(16, 'O'); w.batchToggleAt(11, 'I');
  r.threeRootsAndOne = JSON.stringify(w._batchMergedUnits().map(u => u.n + u.s)) === '["11R1","16R1R2R3","36R1R2"]';
  w.batchUndo(); w.batchUndo();
  r.undoWholeClick = JSON.stringify(w._batchMergedUnits()) === '[{"n":36,"s":"R1R2"}]';
  w.batchToggleAt(36, 'O'); r.secondClickClears = w.eval('batchSel.length') === 0;
  w.batchToggleAt(36, 'R2'); r.rootClickOwnRoot = JSON.stringify(w._batchMergedUnits()) === '[{"n":36,"s":"R2"}]';
  w.batchToggleAt(36, 'O'); r.crownClickCompletes = JSON.stringify(w._batchMergedUnits()) === '[{"n":36,"s":"R1R2"}]';
  w.batchToggleAt(36, 'R1'); r.oneRootOff = JSON.stringify(w._batchMergedUnits()) === '[{"n":36,"s":"R2"}]';

  /* ⑤ */
  const hint = () => $('batchCostHint').style.display === 'none' ? '' : $('batchCostHint').textContent;
  reset(); await pick(CR, [[36, 'O'], [37, 'O']]); w.batchApply(); $('toothCost').value = '100'; w.batchCostSync();
  r.costTotal = /^لكل جلسة · المجموع: 2 × 100 = 200 /.test(hint());
  w.pickStatus('existing_other'); r.costHiddenForDoc = hint() === ''; w.pickStatus('completed'); r.costBack = /^لكل جلسة/.test(hint());
  w.toggleBatchMode(); r.costGoneOnExit = hint() === '';
  reset(); await pick(CR, [[36, 'O']]); w.batchApply(); r.costHiddenForOne = hint() === '';
  reset(); r.noJsErrors = (w.__ERRORS || []).length === 0; if (!r.noJsErrors) console.error(w.__ERRORS.slice(0, 3));
  return r;
}
/* إنجازُ المخطّط: ملفُ المريض وصفحةُ المواعيد (دالّتاهما الحقيقيتان معزولتين) */
function fnOf(src, name) { const i = src.indexOf('function ' + name + '('), a = src.slice(i - 6, i) === 'async ' ? i - 6 : i; let d = 0, j = src.indexOf('{', i); for (; j < src.length; j++) { if (src[j] === '{') d++; else if (src[j] === '}' && --d === 0) break; } return src.slice(a, j + 1); }
async function completion(w, PH, AP) {
  const r = {};
  w.eval(fnOf(PH, 'syncToothStatusOnComplete').replace('async function syncToothStatusOnComplete', 'window.__sync = async function'));
  const seed = m => { w.__DB.teeth_status = []; w.eval('teethMap = ' + JSON.stringify(m)); for (const n in m) for (const s in m[n]) if (s[0] !== '_') w.__DB.teeth_status.push({ doctor_id: w.eval('currentUser.id'), patient_id: w.eval('patientId'), tooth_num: n, surface: s, treatment_key: m[n][s], status: m[n].__status[s] }); };
  const rows = () => w.__DB.teeth_status.map(x => x.surface + '=' + x.treatment_key + ':' + x.status).sort().join(' ');
  const S = (k, n) => ({ id: 's', tooth_num: String(n), surface: 'WHOLE', treatment_key: k, type: 'x', patient_id: w.eval('patientId'), status: 'completed' });
  const brX = { 35: { WHOLE: BR, __status: { WHOLE: 'existing_other' } } };
  const RUN = [['Card', s => w.__sync(s)]];
  w.eval('_apptSessionTreatmentKey = function(s){ return s.treatment_key; }; ' + ['_apptKeyPart', '_apptWholeNoChart', '_apptSyncToothStatusOnComplete'].map(f => fnOf(AP, f)).join('\n') + '; window.__async = _apptSyncToothStatusOnComplete;');
  RUN.push(['Appt', s => w.__async(s)]);
  for (const [k, run] of RUN) {
    seed(brX); await run(S(XR, 35)); r['completeXrayKeepsBridge' + k] = rows() === 'WHOLE=bx:existing_other';
    seed(brX); await run(S(WH, 35)); r['completeWholeKeepsBridge' + k] = rows() === 'WHOLE=bx:existing_other';
    seed({}); await run(S(XR, 35)); r['completeXrayDrawsNothing' + k] = rows() === '';
    seed({}); await run(S(WH, 35)); r['completeWholeDraws' + k] = rows() === 'WHOLE=whole-x:completed';
    seed({ 35: { WHOLE: XR, __status: { WHOLE: 'planned' } } }); await run(S(XR, 35)); r['oldDrawnXrayStillFlips' + k] = rows() === 'WHOLE=xray:completed';
  }
  return r;
}
async function runAll(over) {
  over = over || {};
  const w = await boot(over); let r = {};
  try { r = await behave(w); Object.assign(r, await completion(w, over['patient-profile.html'] || LIVE['patient-profile.html'], over['appointments.html'] || APPT)); }
  catch (e) { r.crashed = false; if (process.argv.includes('--verbose')) console.error(e); }
  const PH = over['patient-profile.html'] || LIVE['patient-profile.html'];
  r.costFieldWired = /id="toothCost"[^>]*oninput="batchCostSync\(\)"/.test(PH) && /id="batchCostHint"/.test(PH);
  r.deletedSessionNeverHandsSurfaceToXray = PH.includes("_survivors = _survivors.filter(function(x){ return !txNoChart(getTreatment(sessionTreatmentKey(x))); });");
  w.close(); return r;
}
(async () => {
  const res = await runAll(), keys = Object.keys(res), bad = keys.filter(k => !res[k]);
  if (process.argv.includes('--verbose') || bad.length) keys.forEach(k => console.log((res[k] ? '  ✓ ' : '  ✗ ') + k));
  if (bad.length) { console.log(`⛔ prove-batch-save: ${keys.length - bad.length}/${keys.length}`); process.exit(1); }
  if (!process.argv.includes('--self-test')) { console.log(`✅ prove-batch-save: ${keys.length}/${keys.length} توكيداً`); process.exit(0); }
  const PD = 'pp-dental.js', PM = 'pp-modules.js', PC = 'pp-clinical.js', PH = 'patient-profile.html', AP = 'appointments.html';
  const MUT = [
    ['xray draws again', PD, "return (t.category || '') === 'diagnostic' || t.id === 'xray' || /أشعة/.test(t.name || '');", 'return false;'],
    ['whole replaces a bridge', PD, "return isBridgeKey(k) ? 'دعامة جسر' :", "return isBridgeKey(k) ? '' :"],
    ['single path ignores session-only', PD, "  if (pendingTp === 'whole' && window.__examMode !== true) {", '  if (false) {'],
    ['batch loop ignores session-only', PD, "      if (_bNoRow(_bn)) _bSessOnly = true;", ''],
    ['batch bulk ignores session-only', PD, "        if (_bNoRow(_bpn) && !_bKeys[_bpk]", '        if (false && !_bKeys[_bpk]'],
    ['rollback wipes rows it never wrote', PD, 'return !_bGot[i] && !x.noRow; });', 'return !_bGot[i]; });'],
    ['documentation over a bridge', PD, '      if (_bHeld.length) {', '      if (false) {'],
    ['exam overwrites a bridge', PM, "if (typeof wholeRowHolder === 'function' && wholeRowHolder(n, t.id)) return", 'if (false) return'],
    ['batch never asks', PD, "      if (!await confirmReplacePlanned(_bSel.filter(", "      if (false && !await confirmReplacePlanned(_bSel.filter("],
    ['asks after consuming the selection', PD, '    var _bAsked = window.__batchApplySel;', '    var _bAsked = window.__batchApplySel; window.__batchApplySel = null;'],
    ['asks about completed rows too', PD, "|| 'completed') === 'planned') hits.push", "|| 'completed')) hits.push"],
    ['lab never asks', PC, "      && !await confirmReplacePlanned([{", "      && false && !await confirmReplacePlanned([{"],
    ['composite leaves its parts', PD, '  carry = carry.concat(await subsumeCoveredRows(num, sf, key));', ''],
    ['bulk write over parts', PD, "            || coversExistingRows(_bpn, _bps, pendingToothStatus)", ''],
    ['batch drops the carried diagnosis', PD, '          if (_bDx) _bRow.dx_key = _bDx;', ''],
    ['lab skips the clearing', PC, "  var _labDx = await writeRowDx(", "  var _labDx = false && await writeRowDx("],
    ['planned crown clears fillings', PD, 'x = await subsumeCrownSurfaces(num, landed, patientId);', 'x = await subsumeCrownSurfaces(num, true, patientId);'],
    ['first root only', PM, "{ batchToggleAllRoots(n, t); return; }", '{ }'],
    ['undo one root at a time', PM, '  if (last.g) {', '  if (false) {'],
    ['second click keeps roots', PM, 'if (!add.length) { batchSel = batchSel.filter(', 'if (!add.length) { batchSel.filter('],
    ['no total', PM, "    put('b', n + ' × ' + fmt(v)", "    if (false) put('b', n + ' × ' + fmt(v)"],
    ['total shown for documentation', PM, '&& _batchApplyInfo && !batchIsDocStatus(pendingTreatStatus))', '&& _batchApplyInfo)'],
    ['total leaks after exit', PM, 'if (on === was && !_batchApplyInfo) { batchCostSync(); return; }', 'if (on === was && !_batchApplyInfo) return;'],
    ['completion draws an x-ray (card)', PH, "  if (sf === 'WHOLE' && wholeSessionOnly(tn, key, 'completed')) return '';", ''],
    ['completion draws an x-ray (appointments)', AP, "  if (sf === 'WHOLE' && _apptWholeNoChart(key, rowKey)) return;", ''],
    ['cost field not wired', PH, ' oninput="batchCostSync()"', '']
  ];
  let bit = 0; const alive = [];
  for (const [name, f, a, b] of MUT) {
    const src = f === AP ? APPT : LIVE[f];
    if (src.split(a).length !== 2) { alive.push(name + ' (المرساة ليست فريدة/غائبة)'); continue; }
    const m = await runAll({ [f]: src.replace(a, () => b) });
    const f2 = keys.filter(k => !m[k]); if (f2.length) { bit++; if (process.argv.includes('--verbose')) console.log('  🦷 ' + name + ' → ' + f2.slice(0, 4).join(', ')); } else alive.push(name);
  }
  console.log(alive.length ? `  طفراتٌ نجت: ${alive.join(' · ')}\n⛔ prove-batch-save: ${bit}/${MUT.length}` : `✅ prove-batch-save: ${keys.length}/${keys.length} توكيداً · ${bit}/${MUT.length} طفرة تعضّ`);
  process.exit(alive.length ? 1 : 0);
})();
