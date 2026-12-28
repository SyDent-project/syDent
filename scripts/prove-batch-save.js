#!/usr/bin/env node
/* 22/12/2026 — مثبتُ حفظ «التحديد المتعدد» مقابل نافذة السن، على الكود الحيّ (pp-dental.js · pp-modules.js · pp-clinical.js) وقاعدةٍ وهمية.
   بلاغُ المالك («راجع الموضوع بشكل موسع»):
   ① الأشعةُ (وكلُّ تشخيصٍ «سن كامل») جلسةٌ بلا رسم — لا تمحو دعامةَ جسرٍ ولا قلعاً مخطّطاً ولا بترَ لب؛ وعلاجُ «سن كامل» آخر على دعامةٍ جلسةٌ والرسمُ باقٍ.
   ② مخطّطٌ آخر على السطح نفسه يُسأل عنه مرةً واحدة قبل أي كتابة، والرفضُ لا يكتب شيئاً.
   ③ المركّبُ يمحو مفرداتِه بالمسارات الثلاثة (نافذة السن · التحديد المتعدد · «حفظ + إرسال لمخبر»)، والتاجُ المنجز يمحو الحشوات بالمخبر كذلك.
   ④ معالجةُ جذرٍ بنقرةٍ على التاج ⇒ كلُّ الجذور جلسةً واحدة؛ نقرةٌ ثانية/«تراجع» تلغيها دفعةً؛ ونقرةُ جذرٍ له وحده.
   ⑤ سطرُ «لكل جلسة · المجموع».
   ⑥ الجسورُ وحداتٌ: نقرةُ السن المفقود تحدّد الفجوةَ ودعامتيها · دعامةٌ مضافة/مُزالة بالنقر · دعامةٌ مشتركة ⇒ جسرٌ واحد · جلسةٌ لكل جسر برسمه ·
      رفضُ الزرعة/الطرف/الجسر المسجَّل · فشلُ الكتابة يعيد الأسنانَ كما كانت.
   ⑨ وحدةُ الجسر بنافذة السن (ولا دعامةَ لجسرين): دعاماتٌ بلا سقفٍ ثابت · عبورُ فجوةٍ أخرى · وقوفٌ عند زرعة/لبني/جسرٍ آخر/طرف القوس · إعادةُ فتح جسرٍ مسجَّل بمداه وقصُّه.
   ⑦ «إعادة إلصاق»: جلسةٌ لكل تعويضٍ بلا رسم، والجسرُ كلُّه بنقرة سنٍّ منه، والمخطّطُ مرفوض. ⑧ ما لا يُحدَّد هنا يُذكر بمكانه.
   --self-test: كلُّ طفرةٍ يجب أن تعضّ. */
let jsdomOk = true; try { require.resolve('jsdom'); } catch (e) { jsdomOk = false; }
if (!jsdomOk) { console.warn('⚠️  jsdom غائبة — تخطّي مثبت حفظ التحديد المتعدد (npm install jsdom --no-save)'); process.exit(0); }
const { LIVE, boot, T } = require('./dom-smoke/chart-modes-boot.js');   /* + pp-bridge-svc.js (خدمةُ التعويض) يُحمَّل بعد الإقلاع */
const fs = require('fs'), path = require('path');
const BSVC = fs.readFileSync(path.join(__dirname, '..', 'pp-bridge-svc.js'), 'utf8');
const APPT = fs.readFileSync(path.join(__dirname, '..', 'appointments.html'), 'utf8');

const BR = 'bx', XR = 'xray', PU = 'pulp', WH = 'whole-x', RC = 'rct', CR = 'cr', F1 = 'fill1', F2 = 'fill2', EX = 'ext', PO = 'post';
const TX = [T(BR, 'جسر', 'bridge', 'prosthodontics'), T(XR, 'أشعة', 'whole', 'diagnostic'), Object.assign(T(PU, 'بتر لب', 'whole', 'pediatric'), { pulpotomy: true }),
  T(WH, 'علاج سن كامل', 'whole', 'surgical'), T(RC, 'لبية', 'root', 'endodontics'), Object.assign(T(CR, 'تاج زركون', 'crown_full', 'prosthodontics'), { needs_lab: true }),
  T(F1, 'حشوة أ', 'crown', 'restorative'), T(F2, 'حشوة ب', 'crown', 'restorative'), T(EX, 'قلع تجريبي', 'extraction', 'surgical'), Object.assign(T(PO, 'وتد', 'root', 'endodontics'), { root_post: 'fiber' })];
TX.push(Object.assign(T('svc', 'إعادة إلصاق', 'arch', 'prosthodontics'), { bridge_svc: true }), T('clean', 'تنظيف', 'mouth', 'preventive'), Object.assign(T('sock', 'ضماد سنخ', 'whole', 'surgical'), { post_extraction: true }));
const GAP = (...n) => Object.assign({}, ...n.map(x => ({ [x]: { WHOLE: [EX, 'completed'] } })));
/* ج2: وحدةُ خدمات الزرع غائبة عن هذا المثبت — بديلٌ يحمل تاجاً مفرداً على زرعة السن n (لفحص «تاجٌ أو جسر لا الاثنين») */
const CROWNED = n => new Proxy({ crownOf: t => (parseInt(t, 10) === n ? { st: 'completed', key: 'implant-crown', id: 'c1' } : null), abutOf: () => null, plannedCrowns: () => [] }, { get: (o, k) => (k in o ? o[k] : () => '') });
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
  /* ⑥ */
  const marked = () => Array.from(w.document.querySelectorAll('.tooth-cell.batch-sel')).map(c => c.getAttribute('data-tooth-cell')).sort().join();
  const palette = tab => { w.modeTxSetTab('batch', tab); return Array.from($('batchPalette').querySelectorAll('.exam-tx')).map(b => b.textContent.trim()); };
  reset(); w.toggleBatchMode(); await tick(3); const pros = palette('prosthodontics');
  r.bridgeAndServiceListed = pros.includes('جسر') && pros.includes('إعادة إلصاق') && palette('fav').indexOf('تنظيف') === -1;
  r.hiddenNamed = /من «علاج جماعي»[\s\S]*تنظيف/.test($('batchHidden').textContent) && /من نافذة السن المقلوع[\s\S]*ضماد سنخ/.test($('batchHidden').textContent) && !/جسر|إلصاق/.test($('batchHidden').textContent);
  reset(GAP(36, 24, 25)); await pick(BR, [[36, 'WHOLE']]);
  r.gapPicksUnit = w.eval('batchSel.length') === 1 && marked() === '35,36,37' && $('batchTeethEl').textContent === '3' && $('batchCountEl').textContent === '1';
  r.candsShown = !!w.document.querySelector('[data-tooth-cell="24"].batch-unit-cand') && !w.document.querySelector('[data-tooth-cell="16"].batch-unit-cand') && $('batchUnitNote').style.display !== 'none';
  w.batchToggleAt(34, 'O'); r.addAbutment = marked() === '34,35,36,37'; w.batchToggleAt(38, 'O'); r.addOtherSide = marked() === '34,35,36,37,38';
  w.batchToggleAt(33, 'I'); r.thirdAbutment = marked() === '33,34,35,36,37,38';
  w.batchToggleAt(33, 'I'); r.removeAddedAbutment = marked() === '34,35,36,37,38'; w.batchToggleAt(35, 'O'); r.baseAbutmentStays = marked() === '34,35,36,37,38' && /دعامةٌ أساسية/.test(toasts());
  w.batchUndo(); r.undoOneStep = marked() === '33,34,35,36,37,38'; w.batchUndo(); w.batchUndo(); w.batchUndo(); r.undoBackToUnit = marked() === '35,36,37';
  w.batchToggleAt(25, 'WHOLE'); r.wholeGapOneClick = marked() === '23,24,25,26,35,36,37'; w.batchToggleAt(24, 'WHOLE'); r.secondClickRemoves = marked() === '35,36,37';
  w.batchToggleAt(16, 'O'); r.standingToothRefused = marked() === '35,36,37' && /السن 16: الجسر يُحدَّد بالنقر على السن المفقود/.test(toasts());
  w.batchToggleAt(24, 'WHOLE'); w.batchApply(); $('toothDate').value = '2026-12-22'; $('toothCost').value = '900';
  r.titleNamesUnits = /جسر — 2 جلسات \(جسر [\d-]+، جسر [\d-]+\)/.test($('toothStep2Title').textContent) && $('bridgeUnitRow').style.display === 'none';
  w.batchCostSync(); r.bridgeCostTotal = /2 × 900 = 1800/.test($('batchCostHint').textContent);
  await w.saveToothTreatment(); await tick(8);
  const L = w.__DB.ledger_sessions, uid = n => (w.__DB.teeth_status.find(x => x.tooth_num === String(n) && x.treatment_key === BR) || {}).unit_id;
  r.oneSessionPerBridge = L.length === 2 && L.every(x => x.surface === 'WHOLE' && x.cost === 900 && x.treatment_key === BR && x.description === 'جسر يشمل الأسنان ' + x.tooth_num.split(',').join('، ')) && L.map(x => x.tooth_num.split(',').sort().join()).sort().join('|') === '23,24,25,26|35,36,37';
  r.bridgesDrawnAsUnits = rows() === ['23/WHOLE=bx', '24/PONTIC=bx', '24/WHOLE=ext', '25/PONTIC=bx', '25/WHOLE=ext', '26/WHOLE=bx', '35/WHOLE=bx', '36/PONTIC=bx', '36/WHOLE=ext', '37/WHOLE=bx'].map(x => x + ':completed').join(' ')
    && !!uid(35) && uid(35) === uid(36) && uid(23) === uid(26) && uid(35) !== uid(23);
  r.bridgeToast = /✅ تم تسجيل جسر — جسر [\d-]+، جسر [\d-]+/.test(toasts()) && w.eval('batchSel.length') === 0 && w.eval('window.__batchUnit') === null;
  w.batchToggleAt(36, 'WHOLE'); w.batchToggleAt(37, 'O'); r.recordedBridgeRefused = w.eval('batchSel.length') === 0 && /من جسرٍ مسجَّل/.test(toasts());
  reset(Object.assign(BRIDGE('completed'), GAP(34))); await pick(BR, [[34, 'WHOLE']]);
  r.recordedAbutmentRefused = w.eval('batchSel.length') === 0 && /السن 34: السن 35 من جسرٍ مسجَّل/.test(toasts());
  /* نفسُ ما تكتبه نافذةُ السن */
  const strip = () => JSON.stringify([rows(), w.__DB.ledger_sessions.map(x => { const c = Object.assign({}, x); delete c.id; delete c.created_at; return JSON.stringify(c, Object.keys(c).sort()); })]);
  reset(GAP(36)); await batch(BR, [[36, 'WHOLE']], 'planned'); const viaBatch = strip(); reset(GAP(36)); await single(BR, 36, 'WHOLE', 'planned'); r.sameAsToothWindow = viaBatch === strip();
  reset(GAP(34, 36)); await pick(BR, [[34, 'WHOLE'], [36, 'WHOLE']]); r.sharedAbutmentOneBridge = marked() === '33,34,35,36,37' && w.eval('batchSel.length') === 1 && /دعامة مشتركة/.test(toasts());
  w.batchApply(); $('toothDate').value = '2026-12-22'; await w.saveToothTreatment(); await tick(8);
  r.pierSavedAsOne = w.__DB.ledger_sessions.length === 1 && w.__DB.ledger_sessions[0].tooth_num.split(',').length === 5 && uid(33) === uid(37) && uid(35) === uid(34) && /35\/WHOLE=bx/.test(rows());
  reset(Object.assign({ 37: { WHOLE: ['implant', 'completed'] } }, GAP(36, 18))); await pick(BR, [[36, 'WHOLE']]); const t1 = toasts(); w.batchToggleAt(18, 'WHOLE');
  /* ج2 (27/12/2026): الزرعةُ الملاصقة دعامةٌ للجسر؛ طرفُ القوس ما زال يُرفض */
  r.implantRetainsArchEndRefused = w.eval('batchSel.length') === 1 && w.eval('batchSel[0].unit.slice().sort().join()') === '35,36,37' && !/لا يعبر/.test(t1) && /السن 18: يحتاج الجسر سن سليم/.test(toasts());
  w.batchApply(); $('toothDate').value = '2026-12-22'; await w.saveToothTreatment(); await tick(8);
  r.implantRetainerSavedAside = /37\/BRIDGE=bx:completed/.test(rows()) && /37\/WHOLE=implant:completed/.test(rows()) && /36\/PONTIC=bx/.test(rows()) && uid(37) === uid(35) && w.__DB.ledger_sessions.length === 1
    && asked.filter(m => /يجمع الزرعة 37 مع السن الطبيعي 35/.test(m)).length === 1;
  reset(Object.assign({ 37: { WHOLE: ['implant', 'completed'] } }, GAP(36))); answer = false; await batch(BR, [[36, 'WHOLE']]);
  r.mixedRefusedWritesNothing = !/bx/.test(rows()) && w.__DB.ledger_sessions.length === 0; answer = true;
  reset(Object.assign({ 37: { WHOLE: ['implant', 'planned'] } }, GAP(36))); await batch(BR, [[36, 'WHOLE']]);
  r.plannedImplantNoDoneBridge = /37\/BRIDGE=bx:planned/.test(rows()) && !/bx:completed/.test(rows()) && w.__DB.ledger_sessions.length === 1 && w.__DB.ledger_sessions[0].status === 'planned'
    && /زرعة السن 37 مخطّطة ولم توضع بعد — الجسر يُضاف «مخطّط» حتى توضع الزرعة/.test(toasts());
  reset(Object.assign({ 35: { WHOLE: ['implant', 'completed'] } }, GAP(36))); await pick(BR, [[36, 'WHOLE']]);
  r.implantOnEitherSide = w.eval('batchSel.length') === 1 && w.eval('batchSel[0].unit.slice().sort().join()') === '35,36,37';
  w.SyImplantSvc = CROWNED(37); reset(Object.assign({ 37: { WHOLE: ['implant', 'completed'] } }, GAP(36))); await pick(BR, [[36, 'WHOLE']]);
  r.crownedImplantRefused = w.eval('batchSel.length') === 0 && /على زرعة السن 37 «تاج على زرعة» مسجَّل/.test(toasts()); delete w.SyImplantSvc;
  reset(Object.assign({ 35: { O: [F1, 'completed'] } }, GAP(36))); await batch(BR, [[36, 'WHOLE']], 'existing_other');
  r.existingBridgeNoSession = w.__DB.ledger_sessions.length === 0 && /35\/WHOLE=bx:existing_other/.test(rows()) && !/35\/O/.test(rows()) && /وُثّق جسر/.test(toasts());
  const seedF = Object.assign({ 24: { O: [F1, 'completed'] }, 35: { O: [F1, 'completed'] } }, GAP(36, 25)); reset(seedF); const was = rows(); w.__FAIL_LEDGER = { singleFrom: 0 }; await batch(BR, [[36, 'WHOLE'], [25, 'WHOLE']]);
  r.failedSessionRestoresTeeth = rows() === was && w.__DB.ledger_sessions.length === 0 && mem(24) === '["O"]' && mem(25) === '["WHOLE"]' && /تعذّر تسجيل الجلسة — توقفت الدفعة|توقفت الدفعة/.test(toasts());
  reset(seedF); await pick(BR, [[36, 'WHOLE']]); w.batchApply(); $('toothDate').value = '2026-12-22'; w.eval("teethMap['35'] = { WHOLE: 'ext', __status: { WHOLE: 'completed' } }"); w.__DB.teeth_status.push({ doctor_id: w.eval('currentUser.id'), patient_id: w.eval('patientId'), tooth_num: '35', surface: 'WHOLE', treatment_key: EX, status: 'completed' }); await w.saveToothTreatment(); await tick(8);
  r.recheckedAtSave = w.__DB.ledger_sessions.length === 0 && !/bx/.test(rows()) && !/تعذّرت قراءة/.test(toasts());
  /* 23/12/2026: القاعدةُ تغيّرت من جهازٍ آخر والشاشةُ لا ⇒ لا يُبنى الجسرُ على قراءةٍ لا تطابقها */
  reset(seedF); await pick(BR, [[36, 'WHOLE']]); w.batchApply(); $('toothDate').value = '2026-12-22'; w.__DB.teeth_status.push({ doctor_id: w.eval('currentUser.id'), patient_id: w.eval('patientId'), tooth_num: '35', surface: 'O', treatment_key: F1, status: 'completed' }); await w.saveToothTreatment(); await tick(8);
  r.staleReadRefused = w.__DB.ledger_sessions.length === 0 && !/bx/.test(rows()) && /تعذّرت قراءة المخطط/.test(toasts());
  reset(GAP(36)); await pick(BR, [[36, 'WHOLE']]); w.batchPickTx(F1); r.switchClears = w.eval('batchSel.length') === 0 && w.eval('_batchHist.length') === 0 && $('batchUnitNote').style.display === 'none' && !w.document.querySelector('.batch-unit-cand');
  w.batchToggleAt(35, 'O'); r.normalAfterBridge = JSON.stringify(w._batchMergedUnits()) === '[{"n":35,"s":"O"}]';

  /* ⑦ */
  const CROWNS = Object.assign({ 11: { CROWN_FULL: [CR, 'completed'] }, 12: { CROWN_FULL: [CR, 'planned'] } }, BRIDGE('completed'));
  reset(CROWNS); const b7 = rows(); await pick('svc', [[11, 'I'], [36, 'WHOLE'], [12, 'I'], [21, 'I']]);
  r.svcUnits = marked() === '11,35,36,37' && w.eval('batchSel.length') === 2 && /السن 12: التعويض على السن مخطّط/.test(toasts()) && /السن 21: السن ما عليه تعويضٌ ثابت/.test(toasts());
  r.svcNoDocStatus = Array.from($('batchStatusChips').children).slice(2).every(c => c.style.display === 'none'); w.batchSetStatus('existing_other'); r.svcDocRefused = w.eval('batchDefaultStatus') === 'completed';
  w.batchToggleAt(35, 'O'); r.svcAnyToothToggles = marked() === '11'; w.batchUndo(); r.svcUndo = marked() === '11,35,36,37';
  w.batchApply(); $('toothDate').value = '2026-12-22'; $('toothCost').value = '50'; await w.saveToothTreatment(); await tick(8);
  const S7 = w.__DB.ledger_sessions;
  r.svcSessionsNoDrawing = rows() === b7 && S7.length === 2 && S7.every(x => x.tooth_num === null && x.surface === null && x.cost === 50 && x.status === 'completed' && x.treatment_key === 'svc') && S7.map(x => x.bridge_teeth.split(',').sort().join()).sort().join('|') === '11|35,36,37' && S7.map(x => x.arch).sort().join() === 'L,U';
  r.svcToast = /✅ تم تسجيل إعادة إلصاق — /.test(toasts());
  reset(CROWNS); w.toggleBatchMode(); await tick(3); w.batchSetStatus('existing_other'); w.batchPickTx('svc'); r.svcResetsDocStatus = w.eval('batchDefaultStatus') === 'completed';

  /* ⑨ وحدةُ الجسر بنافذة السن */
  const row9 = () => $('bridgeUnitRow'), plus = side => Array.from(row9().querySelectorAll('button')).filter(b => b.getAttribute('onclick') === `bridgeExtraAdj('${side}',1)`)[0] || null;
  const minus = side => Array.from(row9().querySelectorAll('button')).filter(b => b.getAttribute('onclick') === `bridgeExtraAdj('${side}',-1)`)[0] || null;
  const all9 = side => { for (let i = 0; i < 16 && plus(side); i++) plus(side).click(); };
  const unit9 = () => Array.from(row9().querySelectorAll('span')).map(x => x.textContent).filter(x => /^\d\d$/.test(x)).join();
  const open9 = async (n, st) => { await w.openToothModal(n, 'WHOLE'); w.pickToothTreatment(BR, 'جسر'); w.eval(`pendingTreatStatus = '${st || 'completed'}'`); $('toothDate').value = '2026-12-23'; };
  const save9 = async () => { await w.saveToothTreatment(); await tick(8); };
  const brRows = () => w.__DB.teeth_status.filter(x => x.treatment_key === BR), uidOf = n => (brRows().find(x => x.tooth_num === String(n)) || {}).unit_id;
  const brTeeth = () => brRows().map(x => x.tooth_num + (x.surface === 'PONTIC' ? 'p' : '')).sort().join();
  reset(GAP(14)); await open9(14);
  r.baseUnitUnchanged = unit9() === '13,14,15' && plus('distal').textContent === '+ دعامة 16' && plus('mesial').textContent === '+ دعامة 12' && !minus('distal');
  for (let i = 0; i < 4; i++) plus('mesial').click();
  r.moreThanThree = unit9() === '22,21,11,12,13,14,15' && plus('mesial').textContent === '+ دعامة 23';
  all9('mesial'); all9('distal');
  r.toArchEnds = unit9() === '28,27,26,25,24,23,22,21,11,12,13,14,15,16,17,18'; w.bridgeExtraAdj('mesial', 1); r.noStepPastEnd = w.eval('pendingBridgeExtra.mesial') === 10;
  minus('mesial').click(); r.minusOneStep = unit9().slice(0, 5) === '27,26' && plus('mesial').textContent === '+ دعامة 28';
  await save9(); r.longBridgeSaved = brRows().length === 15 && new Set(brRows().map(x => x.unit_id)).size === 1 && w.__DB.ledger_sessions.length === 1 && w.__DB.ledger_sessions[0].tooth_num === '27,26,25,24,23,22,21,11,12,13,14,15,16,17,18';
  /* فجوةٌ ثانية (سنّان) بعد دعامةٍ وسطية */
  reset(GAP(14, 22, 23)); await open9(14); for (let i = 0; i < 3; i++) plus('mesial').click();
  r.secondGapOffered = unit9() === '21,11,12,13,14,15' && plus('mesial').textContent === '+ فجوة 23-22 ودعامة 24'; plus('mesial').click();
  r.secondGapCrossed = unit9() === '24,23,22,21,11,12,13,14,15'; minus('mesial').click(); r.minusDropsGapWithAbutment = unit9() === '21,11,12,13,14,15'; plus('mesial').click(); await save9();
  r.secondGapSaved = brTeeth() === '11,12,13,14p,15,21,22p,23p,24' && w.__DB.ledger_sessions.length === 1 && w.__DB.ledger_sessions[0].tooth_num === '24,23,22,21,11,12,13,14,15' && w.__DB.teeth_status.filter(x => x.treatment_key === EX).length === 3;
  r.gapLabelReadsAlongArch = await (async () => { reset(GAP(16, 15, 13)); await open9(13); plus('distal'); return plus('distal').textContent === '+ فجوة 15-16 ودعامة 17'; })();
  reset(GAP(13, 11)); await open9(13); r.pierAbutment = plus('mesial').textContent === '+ فجوة 11 ودعامة 21'; plus('mesial').click(); await save9();
  r.pierSaved = brTeeth() === '11p,12,13p,14,21' && !w.eval('chartPonticSet[12]') && w.eval('!!chartPonticSet[11] && !!chartPonticSet[13]');
  /* إعادةُ فتح الجسر المسجَّل بمداه · إعادةُ حفظه كما هو · قصُّه يأخذ فجوتَه الأخرى معه */
  await open9(13); r.reopensFullExtent = unit9() === '21,11,12,13,14' && !!minus('mesial'); await save9(); r.resaveKeepsAll = brTeeth() === '11p,12,13p,14,21' && uidOf(14) === uidOf(21);
  await open9(11); r.reopensFromOtherGap = unit9() === '21,11,12,13,14' && !!minus('distal'); minus('distal').click(); await save9();
  r.narrowedCleanly = brTeeth() === '11p,12,21' && w.__DB.teeth_status.filter(x => x.treatment_key === EX).map(x => x.tooth_num).sort().join() === '11,13';
  reset(GAP(36)); await open9(35); r.standingToothNoChips = row9().style.display === 'none';
  /* حدودُ التمديد */
  reset(Object.assign(GAP(14), { 11: { WHOLE: ['implant', 'completed'] } })); await open9(14); plus('mesial').click();
  /* ج2: الزرعةُ الصالحة دعامةٌ تالية — وما عليها تاجٌ مفرد يقف التمديدُ عندها */
  r.implantIsNextRetainer = unit9() === '12,13,14,15' && /11/.test((plus('mesial') || {}).textContent || ''); plus('mesial').click();
  r.implantTakenByStep = unit9() === '11,12,13,14,15' && !!row9().querySelector('.bridge-chip-implant') && /يجمع الزرعة 11/.test((row9().querySelector('.bridge-mixed') || {}).textContent || '');
  await save9(); r.implantStepSaved = /11\/BRIDGE=bx:completed/.test(rows()) && /11\/WHOLE=implant:completed/.test(rows()) && uidOf(11) === uidOf(15);
  w.SyImplantSvc = CROWNED(11); reset(Object.assign(GAP(14), { 11: { WHOLE: ['implant', 'completed'] } })); await open9(14); plus('mesial').click();
  r.stopsAtCrownedImplant = unit9() === '12,13,14,15' && !plus('mesial'); delete w.SyImplantSvc;
  /* ═══ ج3 (28/12/2026): الكابولي و«كل الزرعات» ═══ */
  const cbtn = (side, d) => Array.from(row9().querySelectorAll('button')).filter(b => b.getAttribute('onclick') === `bridgeCantAdj('${side}',${d})`)[0] || null;
  const cantSide = () => (cbtn('distal', 1) ? 'distal' : 'mesial');   // الطرفُ الذي بعده مفقود (ترتيبُ القوس يحدّده)
  reset(GAP(14)); await open9(14); r.noCantOnStanding = !cbtn('mesial', 1) && !cbtn('distal', 1);
  reset(GAP(14, 16, 17, 18)); await open9(14); const cs = cantSide();
  r.chipsKeepTheirStyle = Array.from(row9().querySelectorAll('span')).filter(x => /^\d\d$/.test(x.textContent)).every(x => /border:1\.5px (solid|dashed)/.test(x.getAttribute('style') || ''));
  r.cantOffered = unit9() === '13,14,15' && cbtn(cs, 1).textContent === '+ كابولي 16' && !cbtn(cs, -1) && !row9().querySelector('.bridge-cant-note');
  cbtn(cs, 1).click();
  r.cantOne = unit9().split(',').sort().join() === '13,14,15,16' && row9().querySelectorAll('.bridge-chip-cant').length === 1 && /السن 16 كابولي — معلّق بلا دعامة بعده/.test(row9().querySelector('.bridge-cant-note').textContent)
    && !/حملٌ زائد/.test(row9().querySelector('.bridge-cant-note').textContent) && cbtn(cs, 1).textContent === '+ كابولي 17';
  cbtn(cs, 1).click();
  r.cantTwoIsTheLimit = unit9().split(',').sort().join() === '13,14,15,16,17' && !cbtn(cs, 1) && /الأسنان (16، 17|17، 16) كابولية — معلّقة بلا دعامة بعدها/.test(row9().querySelector('.bridge-cant-note').textContent) && /سنّان معلّقان بطرفٍ واحد حملٌ زائد/.test(row9().querySelector('.bridge-cant-note').textContent);
  w.bridgeCantAdj(cs, 1); r.noThirdCant = w.eval('pendingBridgeCant.' + cs) === 2;
  cbtn(cs, -1).click(); r.cantMinus = unit9().split(',').sort().join() === '13,14,15,16';
  await save9();
  r.cantSaved = brTeeth() === '13,14p,15,16p' && new Set(brRows().map(x => x.unit_id)).size === 1 && w.__DB.ledger_sessions.length === 1 && w.__DB.ledger_sessions[0].tooth_num.split(',').sort().join() === '13,14,15,16'
    && /16\/WHOLE=[^ ]*:completed/.test(rows());
  await open9(14); r.reopenKeepsCant = unit9().split(',').sort().join() === '13,14,15,16' && w.eval('pendingBridgeCant.' + cs) === 1;
  await save9(); r.resaveKeepsCant = brTeeth() === '13,14p,15,16p' && new Set(brRows().map(x => x.unit_id)).size === 1;
  const before16 = rows(); await open9(16);
  r.ownCantSaid = /السن 16 كابولي من جسر مسجَّل/.test((row9().querySelector('.bridge-cant-own') || {}).textContent || '');
  await save9(); r.ownCantNotResaved = rows() === before16 && /🌉 السن 16 كابولي من جسر مسجَّل/.test(toasts());
  reset(GAP(24)); await open9(24); r.freshOpenNoCant = w.eval('pendingBridgeCant.mesial + pendingBridgeCant.distal') === 0 && unit9().split(',').sort().join() === '23,24,25';
  /* تمديدُ الدعامة يصفّر كابوليَّ طرفه */
  reset(GAP(14, 16, 17)); await open9(14); const cs2 = cantSide(); cbtn(cs2, 1).click(); plus(cs2).click();
  r.extensionResetsCant = unit9().split(',').sort().join() === '13,14,15,16,17,18' && w.eval('pendingBridgeCant.' + cs2) === 0 && !row9().querySelector('.bridge-chip-cant');
  /* «كل الزرعات»: يمدّ ما دامت الدعامةُ التالية زرعة، والسنُّ الطبيعي يوقفه */
  const IM = n => ({ [n]: { WHOLE: ['implant', 'completed'] } });
  reset(Object.assign(GAP(15, 13), IM(16), IM(14), IM(12))); await open9(15);
  const allB = () => row9().querySelector('.bridge-all-implants');
  r.allImplantsOffered = unit9().split(',').sort().join() === '14,15,16' && !!allB(); allB().click();
  r.allImplantsStopsAtNatural = unit9().split(',').sort().join() === '12,13,14,15,16' && !allB() && /11/.test((plus('mesial') || plus('distal')).textContent);
  reset(GAP(14)); await open9(14); r.noAllButtonWithoutImplants = !allB();
  reset(GAP(14, 28, 27)); await open9(14); all9('mesial'); r.gapAtArchEndNotCrossed = unit9().startsWith('26,25');
  reset(GAP(11)); w.eval("dentitionMode = 'mixed'; flipState = { 13: 'primary' };"); await open9(11); r.stopsAtPrimary = unit9() === '21,11,12' && !plus('distal') && !!plus('mesial'); w.eval("dentitionMode = 'permanent'; flipState = {};");
  reset(GAP(14, 23)); await open9(23); await save9(); const u23 = uidOf(23); await open9(14); all9('mesial');
  r.stopsAtNeighbourBridge = unit9() === '21,11,12,13,14,15'; await save9(); r.neighbourUntouched = uidOf(22) === u23 && uidOf(24) === u23 && uidOf(15) === uidOf(21) && uidOf(21) !== u23;
  /* قرارُ المالك 23/12: دعامةُ جسرٍ مسجَّل لا تحمل جسراً ثانياً — تنبيهٌ بالنافذة ورفضٌ بالحفظ بلا أي كتابة؛ وبعد إزالة القديم جسرٌ واحد يشمل الفجوتين */
  reset(GAP(14, 12)); await open9(12); await save9(); const b9 = rows(), l9 = w.__DB.ledger_sessions.length; w.__TOASTS.length = 0; await open9(14);
  r.sharedAbutmentTold = !!row9().querySelector('.bridge-shared') && /السن 13 دعامة لجسر مسجّل \(11-12-13\)/.test(row9().textContent) && !plus('mesial') && !plus('distal');
  await save9(); r.sharedAbutmentRefused = rows() === b9 && w.__DB.ledger_sessions.length === l9 && /🌉 السن 13 دعامة لجسر مسجّل/.test(toasts()) && $('toothModal').classList.contains('open');
  w.eval("for (var k in teethMap) delete teethMap[k].__unit;"); await open9(14); r.sharedOldRowsToo = /\(11-12-13\)/.test(row9().textContent);
  reset(GAP(14, 12)); await open9(14); plus('mesial').click(); r.oneBridgeInstead = unit9() === '11,12,13,14,15'; await save9(); r.oneBridgeSaved = brTeeth() === '11,12p,13,14p,15' && w.__DB.ledger_sessions.length === 1;
  /* معرّفُ الجهاز المتحرك على السن نفسه ليس معرّفَ الجسر */
  reset(GAP(14, 12)); await open9(14); plus('mesial').click(); await save9();
  w.eval("['13','11'].forEach(function(k, i){ var m = teethMap[k], u = { DENTURE: 'den-' + i }; for (var s in m.__unit) u[s] = m.__unit[s]; m.DENTURE = 'den'; m.__unit = u; });");
  await open9(14); r.dentureIdIgnored = unit9() === '11,12,13,14,15';

  /* مراجعةُ 23/12: «حفظ + إرسال لمخبر» يسجّل الجسرَ على أسنانه كلّها كزرّ «حفظ» · العرضُ التاريخي (سجلٌّ بلا معرّف وحدة) يرسم الدعاماتِ المتتالية بجذورها */
  const sig9 = async lab => { reset(GAP(14, 22)); await open9(14, 'planned'); for (let i = 0; i < 6; i++) plus('mesial').click(); await (lab ? w.saveToothAndOpenLab() : w.saveToothTreatment()); await tick(8);
    const x = w.__DB.ledger_sessions[0] || {}; return JSON.stringify([w.__DB.ledger_sessions.length, x.tooth_num, x.surface, x.description, x.status, x.treatment_key, brTeeth()]); };
  const viaSave = await sig9(false), viaLab = await sig9(true); r.labSessionCarriesUnit = viaSave === viaLab && /"25,24,23,22,21,11,12,13,14,15"/.test(viaLab);
  w.eval("for (var k in teethMap) delete teethMap[k].__unit; renderTeeth();");
  r.historyKeepsRoots = [22, 14].every(n => w.eval(`!!chartPonticSet[${n}]`)) && [25, 24, 23, 21, 11, 12, 13, 15].every(n => !w.eval(`!!chartPonticSet[${n}]`));
  reset({ 35: { WHOLE: [BR, 'completed'] }, 36: { WHOLE: [BR, 'completed'] }, 37: { WHOLE: [BR, 'completed'] } }); w.renderTeeth(); r.oldWholePonticStillDrawn = w.eval('!!chartPonticSet[36] && !chartPonticSet[35]');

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
  w.eval(BSVC);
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
    /* ⑥ ⑦ ⑧ */
    ['bridges hidden again', PM, "  if (batchUnitKind(t)) return true; ", "  if (batchUnitKind(t)) return false; "],
    ['hidden list silent', PM, '    g[k][1].push(t.name);', ''],
    ['bridge saved per tooth', PM, "  if (_uk === 'bridge') { batchBridgeClick(n, t); return; }", ''],
    ['unit override ignored', PD, "&& _bUnit.indexOf(parseInt(currentTooth, 10)) !== -1) ? _bUnit.slice()", '&& false) ? _bUnit.slice()'],
    ['shared abutment stays two bridges', PM, "      if (!rest[i].unit.some(function (x) { return unit.indexOf(x) !== -1; })) continue;", '      if (true) continue;'],
    /* ⑨ */
    ['a fixed limit is back', PD, 'c < want && (st = bridgeStep(', 'c < Math.min(want, 2) && (st = bridgeStep('],
    ['another gap stops the bridge', PD, '    if (!isExtracted(n)) return add;\n  }\n  return null;', '    return isExtracted(n) ? null : add;\n  }\n  return null;'],
    ['crowned implant crossed by a step', PD, 'if ((isImplant(n) && implantRetainerWhy(n)) || isPrimaryTooth(n) || isOther', 'if (isPrimaryTooth(n) || isOther'],
    ['sound implant refused by a step', PD, 'if ((isImplant(n) && implantRetainerWhy(n)) || isPrimaryTooth(n) || isOther', 'if (isImplant(n) || isPrimaryTooth(n) || isOther'],
    ['primary tooth taken', PD, 'if ((isImplant(n) && implantRetainerWhy(n)) || isPrimaryTooth(n) || isOther', 'if ((isImplant(n) && implantRetainerWhy(n)) || isOther'],
    ['a third cantilever tooth', PD, "next: (got.length < BRIDGE_CANT_MAX && free(i + dir)) ? arch[i + dir] : null", "next: free(i + dir) ? arch[i + dir] : null"],
    ['cantilever over a standing tooth', PD, "return k >= 0 && k < arch.length && isExtracted(n) && !isImplant(n)", "return k >= 0 && k < arch.length && !isImplant(n)"],
    ['recorded cantilever dropped on reopen', PD, "  pendingBridgeCant = bridgeCantOf(n, pendingBridgeExtra);", "  pendingBridgeCant = { mesial: 0, distal: 0 };"],
    ['cantilever leaks to the next tooth', PD, "  pendingBridgeCant = bridgeCantOf(n, pendingBridgeExtra);", ""],
    ['extension keeps the old cantilever', PD, "  pendingBridgeCant[side] = 0;   /* ج3", "  /* ج3"],
    ['all-implants crosses a natural tooth', PD, "var m = r.nextMesial && isImplant(r.nextMesial[r.nextMesial.length - 1]), d = r.nextDistal && isImplant(r.nextDistal[r.nextDistal.length - 1]);", "var m = !!r.nextMesial, d = !!r.nextDistal;"],
    ['own cantilever re-saved as a new bridge', PD, "if ((!abuts.mesial || !abuts.distal) && isPonticTooth(currentTooth) && isBridgeTooth(currentTooth)) { showToast(", "if (false) { showToast("],
    ['unit chips lose their style', PD, "' style=\"display:inline-block;padding:3px 9px;", "' style=\"\"display:inline-block;padding:3px 9px;"],
    ['cantilever chip not marked', PD, "res.mesialCant.concat(res.distalCant).forEach(function(t){ cantSet[t] = true; });", ""],
    ['implant row overwritten by the retainer', PD, '      if (isAbut && isImplant(unit[u])) {', '      if (false) {'],
    ['bridge next to an implant refused', PD, 'if (isImplant(arch[j])) { rightImplant = true; if (withImplants && !implantRetainerWhy(arch[j])) rightAbut = arch[j]; break; }', 'if (isImplant(arch[j])) { rightImplant = true; break; }'],
    ['bridge next to an implant refused (other side)', PD, 'if (isImplant(arch[i])) { leftImplant = true; if (withImplants && !implantRetainerWhy(arch[i])) leftAbut = arch[i]; break; }', 'if (isImplant(arch[i])) { leftImplant = true; break; }'],
    ['implant and tooth joined without asking', PD, "      var _bMix = _bSel.map(function (u) { return bridgeMixedNote(u.unit); }).filter(Boolean);", '      var _bMix = [];'],
    ['done bridge over a planned implant', PD, "  var _pi = (k === 'الجسر') ? plannedImplantsIn(_tt) : [];", '  var _pi = [];'],
    ['neighbour bridge robbed', PD, 'isPrimaryTooth(n) || isOtherBridgeTooth(n, gapTooth)) return null;', 'isPrimaryTooth(n)) return null;'],
    ['recorded bridge reopens short', PD, 'pendingBridgeExtra = bridgeExtraOf(n);', 'pendingBridgeExtra = { mesial: 0, distal: 0 };'],
    ['narrowed bridge leaves its other gap', PD, 'if (_leftPontic && !_sameBridge) continue;', 'if (_leftPontic) continue;'],
    ['narrowing eats a neighbour', PD, 'if (_leftPontic && !_sameBridge) continue;', '', 'defence'],   /* خلف رفض الدعامة المشتركة: لا وحدةَ جديدة تحمل صفّاً من جسرٍ آخر */
    ['shared abutment saved', PD, "    if (_shared) { showToast(", '    if (false) { showToast('],
    ['shared abutment not told', PD, '  if (_sh) {\n', '  if (false) {\n'],
    ['lab session on one tooth', PC, "_labUnit ? _labUnit.join(',') : String(currentTooth)", 'String(currentTooth)'],
    ['history draws retainers as pontics', PD, "          || legacyBridgeUnitOf(arch[i]).some(", "          || false && legacyBridgeUnitOf(arch[i]).some("],
    ['old pontics lost', PD, "return isBridgeKey((teethMap[String(t)] || {}).PONTIC); }))) continue;", 'return true; }))) continue;'],
    ['denture id read as a bridge', PD, "if (u[s] && isBridgeKey(sm[s])) return u[s]; }", 'if (u[s]) return u[s]; }'],
    ['recorded bridge overwritten', PM, "    if (isBridgeTooth(n)) return 'السن '", "    if (false) return 'السن '"],
    ['crowned implant taken', PM, "    if (_impW) return _impW;", "", 'defence'],
    ['sound implant refused in the batch', PM, "    else if (!_imp && !isEligibleAbutment(n)) return", "    else if (!isEligibleAbutment(n)) return"],
    ['no re-check at save', PM, '  if (why) return fail(why);\n  var fin', '  var fin'],
    ['stale read accepted', PM, "if (snap.error || !chartRowsMatch(teeth, snap.data || []))", 'if (snap.error)'],
    ['failed session leaves the bridge', PM, "console.error('batch bridge ledger:', rl.error); await undo();", "console.error('batch bridge ledger:', rl.error);"],
    ['rollback without restore', PM, '    if ((snap.data || []).length) {', '    if (false) {'],
    ['existing bridge billed', PM, "  if (!fin) return { ok: true, row: null };", ''],
    ['undo drops everything', PM, '    batchSel = _batchHist.pop(); batchSyncUI();', '    batchSel = []; batchSyncUI();'],
    ['only the clicked tooth marked', PM, '(batchSel[j0].unit || [batchSel[j0].n])', '([batchSel[j0].n])'],
    ['modal chips leak into batch', PD, '|| !isExtracted(currentTooth) || window.__batchMode === true) {', '|| !isExtracted(currentTooth)) {'],
    ['service allows existing status', PM, "  if (batchIsDocStatus(s) && batchCurKind() === 'svc') return;", ''],
    ['service keeps a stale status', PM, "{ batchSetStatus('completed'); showToast('🔧", "{ showToast('🔧"],
    ['service on a planned crown', PM, "  if (why) { showToast('🔧 السن '", "  if (false) { showToast('🔧 السن '"],
    ['service writes one tooth', PM, "unit: window.SyBridgeSvc.members(n) }", 'unit: [n] }'],
    ['cost field not wired', PH, ' oninput="batchCostSync()"', '']
  ];
  let bit = 0; const alive = [];
  for (const [name, f, a, b, why] of MUT) {
    if (why === 'defence') continue;   /* حارسٌ ثانٍ خلف حارسٍ أسبق — لا يُبلغ من النقر */
    const src = f === AP ? APPT : LIVE[f];
    if (src.split(a).length !== 2) { alive.push(name + ' (المرساة ليست فريدة/غائبة)'); continue; }
    const m = await runAll({ [f]: src.replace(a, () => b) });
    const f2 = keys.filter(k => !m[k]); if (f2.length) { bit++; if (process.argv.includes('--verbose')) console.log('  🦷 ' + name + ' → ' + f2.slice(0, 4).join(', ')); } else alive.push(name);
  }
  console.log(alive.length ? `  طفراتٌ نجت: ${alive.join(' · ')}\n⛔ prove-batch-save: ${bit}/${MUT.length}` : `✅ prove-batch-save: ${keys.length}/${keys.length} توكيداً · ${bit}/${MUT.filter(m => !m[4]).length} طفرة تعضّ`);
  process.exit(alive.length ? 1 : 0);
})();
