#!/usr/bin/env node
/* 22/12/2026 — مثبتُ «الفحص الأولي» على الكود الحيّ (pp-modules.js · pp-dental.js) وقاعدةٍ وهمية.
   طلبُ المالك: «راجع الفحص الأولي وشوف إذا في مشاكل أو أخطاء مو منتبهين لها، بعد مراجعة المنطق والسيناريوهات».
   ① علاجٌ منجز/مخطّط (له جلسة) لا يُزال ولا يُستبدل من الفحص — سطحاً وتاجاً وقلعاً وزرعةً ودعاماتِ جسر.
   ② «تراجع» يعيد الأسنانَ صفّاً صفّاً (طبيبٌ وتشخيص) — جسرٌ وزرعةٌ وقلعٌ وتاج؛ ولا يدوس تغييراً جرى بعد الخطوة.
   ③ النقراتُ السريعة (ونتٌ بطيء) تُحفظ كلُّها بترتيبها وبما كان مختاراً لحظتَها، والإنهاءُ والتراجعُ ينتظرانها.
   ④ جذورُ الرحى بنقرة التاج · المركّباتُ تُجزّأ ولا تتكرّر · Onlay واحد · التاجُ/القلعُ القائم يمحو ما تحته ويحمل تشخيصه.
   ⑤ الأشعةُ خارج الشريط · «مراقبة» لا مع قلع/زراعة/جسر · علاجُ السنخ على المقلوع وحده · المخطّطُ قلعُه ما زال قائماً.
   ⑥ تتالياتٌ عشوائية: «تراجع» حتى النهاية = المخططُ الأصلي حرفياً، والذاكرةُ = القاعدة، والعلاجاتُ المسجَّلة لم تُمسّ.
   --self-test: كلُّ طفرةٍ يجب أن تعضّ. */
let jsdomOk = true; try { require.resolve('jsdom'); } catch (e) { jsdomOk = false; }
if (!jsdomOk) { console.warn('⚠️  jsdom غائبة — تخطّي مثبت الفحص الأولي (npm install jsdom --no-save)'); process.exit(0); }
const { LIVE, boot, T } = require('./dom-smoke/chart-modes-boot.js');

const X = (id, n, tp, c, o) => Object.assign(T(id, n, tp, c, true), o || {});
const TX = [X('bx', 'جسر', 'bridge', 'prosthodontics'), X('imp', 'زراعة', 'implant', 'implantology'), X('ext', 'قلع٢', 'extraction', 'surgical'), X('cr', 'تاج٢', 'crown_full', 'prosthodontics'),
  X('f1', 'حشوة١', 'crown', 'restorative'), X('f2', 'حشوة٢', 'crown', 'restorative'), X('rct', 'لبية', 'root', 'endodontics'), X('xray', 'أشعة', 'whole', 'diagnostic'), X('pulp', 'بتر لب', 'whole', 'pediatric', { pulpotomy: true }),
  X('sock', 'ضماد سنخ', 'whole', 'surgical', { post_extraction: true }), X('ven', 'فينير', 'crown', 'prosth_cosmetic', { resto_kind: 'veneer' }), X('onl', 'Onlay', 'crown', 'prosth_cosmetic', { resto_kind: 'onlay' }),
  X('inl', 'Inlay', 'crown', 'prosth_cosmetic', { resto_kind: 'inlay' }), X('po', 'وتد', 'root', 'endodontics', { root_post: 'fiber' })];
const E = 'existing_other', C = 'completed', P = 'planned', W = 'condition';

async function behave(w, mutant, PH) {
  const r = {}, tick = ms => new Promise(f => setTimeout(f, ms || 0));
  w.eval('loadTreatmentsFromSupabase = function(){ return Promise.resolve(); };');
  TX.forEach(t => w.TREATMENTS.push(JSON.parse(JSON.stringify(t))));
  w.__LAT = 0; w.__FAIL = null;   /* تأخيرُ الشبكة وفشلُها */
  w.eval(`(function(){ var f0 = window.sb.from; window.sb.from = function(t){ var a = f0(t), t0 = a.then, op = 'select', pay = null;
    ['upsert','delete','update','insert'].forEach(function(k){ var g = a[k]; a[k] = function(p){ op = k; pay = p; return g(p); }; });
    a.then = function(ok, no){ return new Promise(function(z){ window.__LAT ? setTimeout(z, window.__LAT) : z(); }).then(function(){
      if (t === 'teeth_status' && window.__FAIL && window.__FAIL(op, pay)) return { data: null, error: { message: 'refused (test)' } };
      return new Promise(function(z, x){ t0(z, x); }); }).then(ok, no); }; return a; }; })();`);
  const bitten = () => mutant && Object.keys(r).some(k => !r[k]);   /* الطفرةُ عضّت ⇒ لا حاجة لبقية التوكيدات */
  if (mutant) w.eval('renderTeeth(); renderTeeth = function(){}; renderStats = function(){};');
  if (!w.document.getElementById('watchDueBanner')) { const b = w.document.createElement('div'); b.id = 'watchDueBanner'; w.document.body.appendChild(b); }
  const did = w.eval('currentUser.id'), pid = w.eval('patientId');
  const start = async (seed, st) => {
    if (w.eval('window.__examMode')) await w.toggleExamMode();
    w.__LAT = 0; w.__FAIL = null; w.__DB.teeth_status = []; w.__DB.ledger_sessions = [];
    w.eval('teethMap = {}; sessions = []; window.teethDx = {}; teethDx = window.teethDx;');
    for (const n in seed) for (const s in seed[n]) {
      const [k, q, dx] = seed[n][s];
      w.__DB.teeth_status.push({ doctor_id: did, patient_id: pid, tooth_num: n, surface: s, treatment_key: k, status: q, provider_id: 'dX', review_at: null, dx_key: dx || null });
      w.eval(`(function(){ var m = teethMap['${n}'] = teethMap['${n}'] || {}; m['${s}'] = '${k}'; (m.__status = m.__status || {})['${s}'] = '${q}'; ${dx ? `dxSet('${n}', '${s}', '${dx}');` : ''} })()`);
    }
    await w.toggleExamMode(); w.examSetStatus(st || E); w.__TOASTS.length = 0;
  };
  const rows = f => w.__DB.teeth_status.filter(x => !f || String(x.tooth_num) === String(f)).map(x => `${x.tooth_num}/${x.surface}=${x.treatment_key}:${x.status}${x.dx_key ? '{' + x.dx_key + '}' : ''}`).sort().join(' ');
  const full = () => w.__DB.teeth_status.map(x => [x.tooth_num, x.surface, x.treatment_key, x.status, x.provider_id, x.dx_key || '', x.review_at || ''].join('/')).sort().join(' ');
  const mem = () => w.eval(`Object.keys(teethMap).map(function(n){ return Object.keys(teethMap[n]).filter(function(k){ return k.charAt(0) !== '_'; }).map(function(k){ return n + '/' + k + '=' + teethMap[n][k] + ':' + ((teethMap[n].__status || {})[k] || 'completed'); }).join(' '); }).filter(Boolean).join(' ').split(' ').sort().join(' ')`);
  const db = () => w.__DB.teeth_status.map(x => `${x.tooth_num}/${x.surface}=${x.treatment_key}:${x.status}`).sort().join(' ');
  const cnt = () => w.eval('examCount'), toasts = () => w.__TOASTS.join(' | ');
  const go = async (key, ...clicks) => { w.examPick(key); for (const c of clicks) await w.examStamp(c[0], c[1]); };
  const kept = async (seed, key, n, s, st) => { await start(seed, st); const b = full(); await go(key, [n, s]); return full() === b && cnt() === 0 && w.eval('examUndoStack.length') === 0; };
  const undoes = async (seed, key, n, s, after) => { await start(seed); const b = full(), dx = w.eval('JSON.stringify(teethDx)'); await go(key, [n, s]); const a = rows(); await w.examUndo(); return (after instanceof RegExp ? after.test(a) : a === after) && full() === b && w.eval('JSON.stringify(teethDx)') === dx && mem() === db() && cnt() === 0; };
  const GAP = { 36: { WHOLE: ['ext', C] } }, BR = st => ({ 35: { WHOLE: ['bx', st] }, 36: { WHOLE: ['ext', C], PONTIC: ['bx', st] }, 37: { WHOLE: ['bx', st] } });

  /* ① ما له جلسة لا يُمسّ */
  r.recordedToggleKept = await kept({ 36: { O: ['f1', C] } }, 'f1', 36, 'O') && /عليه «حشوة١» مسجَّل/.test(toasts()) && await kept({ 36: { O: ['f1', P] } }, 'f1', 36, 'O') && await kept({ 36: { CROWN_FULL: ['cr', C] } }, 'cr', 36, 'O');
  r.recordedReplaceKept = await kept({ 36: { O: ['f2', C] } }, 'f1', 36, 'O') && await kept({ 36: { O: ['f2', P] } }, 'f1', 36, 'O') && await kept({ 36: { MOD: ['f2', C] } }, 'f1', 36, 'O') && await kept({ 36: { R1R2: ['rct', C] } }, 'rct', 36, 'R1');
  r.recordedUnderCrownKept = await kept({ 36: { O: ['f1', C] } }, 'cr', 36, 'O') && await kept({ 11: { B: ['f1', C] } }, 'ven', 11, 'M');
  r.recordedUnderExtractionKept = await kept({ 36: { R1: ['rct', C] } }, 'ext', 36, 'O');
  r.implantNeedsFreeTooth = await kept({ 36: { O: ['f1', C], R1: ['rct', C] } }, 'imp', 36, 'O');
  r.bridgeNeedsFreeAbutments = await kept(Object.assign({ 37: { MOD: ['f1', C] } }, GAP), 'bx', 36, 'WHOLE') && /السن 37 عليه/.test(toasts());
  r.bridgeOverExistingFilling = await undoes(Object.assign({ 37: { MOD: ['f1', E] } }, GAP), 'bx', 36, 'WHOLE', `35/WHOLE=bx:${E} 36/PONTIC=bx:${E} 36/WHOLE=ext:completed 37/WHOLE=bx:${E}`);
  r.recordedBridgeKept = await kept(BR(C), 'ext', 36, 'WHOLE') && /من جسر — أزل الجسر أولاً/.test(toasts()) && await kept(BR(E), 'ext', 36, 'WHOLE') && await kept(BR(C), 'cr', 36, 'O');
  r.extractionUnderSocketKept = await kept({ 36: { WHOLE: ['ext', E], SOCKET: ['sock', E] } }, 'ext', 36, 'WHOLE');

  if (bitten()) return r;
  /* ② التراجع */
  r.undoBridge = await undoes(GAP, 'bx', 36, 'WHOLE', `35/WHOLE=bx:${E} 36/PONTIC=bx:${E} 36/WHOLE=ext:completed 37/WHOLE=bx:${E}`);
  r.undoImplantOnMissing = await undoes(GAP, 'imp', 36, 'O', `36/WHOLE=imp:${E}`);
  r.undoImplantOnStanding = await undoes({ 36: { O: ['f1', E], M: ['cond-caries', W] } }, 'imp', 36, 'O', /^36\/WHOLE=imp:existing_other\{M:cond-caries\}$/);
  r.undoCrown = await undoes({ 36: { O: ['f1', E, 'O:cond-caries'], M: ['cond-wear', W] } }, 'cr', 36, 'O', /^36\/CROWN_FULL=cr:existing_other\{.*O:cond-caries.*\}$/);
  r.undoExtraction = await undoes({ 36: { O: ['f1', E], R1R2: ['rct', E], P2: ['po', E] } }, 'ext', 36, 'O', `36/WHOLE=ext:${E}`);
  r.undoVeneer = await undoes({ 11: { B: ['f1', E] } }, 'ven', 11, 'I', `11/VENEER=ven:${E}`);
  r.undoReplace = await undoes({ 36: { O: ['f2', E] } }, 'f1', 36, 'O', `36/O=f1:${E}`) && await undoes({ 36: { MOD: ['f1', E, 'O:cond-caries'] } }, 'f1', 36, 'O', `36/MD=f1:${E} 36/O=cond-caries:condition`);
  await start({}); await go('f1', [16, 'O']); await go('imp', [36, 'O']); await w.examUndo(); r.undoIsLastStep = rows() === `16/O=f1:${E}` && cnt() === 1;
  /* الدعاماتُ/السنُّ تغيّر بعد الخطوة (إنجازُ جلسة من الجدول) ⇒ لا يُستعاد فوقه */
  await start({}); await go('f1', [36, 'O']); w.eval("teethMap['36'].M = 'f2'; teethMap['36'].__status.M = 'completed';"); w.__DB.teeth_status.push({ doctor_id: did, patient_id: pid, tooth_num: '36', surface: 'M', treatment_key: 'f2', status: C });
  await w.examUndo(); r.undoNeverOverwritesLaterChange = rows() === `36/M=f2:completed 36/O=f1:${E}` && /تغيّر بعد هذه الخطوة/.test(toasts());
  /* نقرةٌ ثانية على زرعة: موقعُها مفقودٌ أصلاً ⇒ يعود مقلوعاً؛ وسنٌّ كان قائماً بهذه الجلسة ⇒ يعود بعلاجاته */
  await start({ 36: { WHOLE: ['imp', E] } }); await go('imp', [36, 'O']); r.unstampImplantLeavesMissing = rows() === '36/WHOLE=extracted:completed' && w.eval('isExtracted(36)') === true && mem() === db();
  await start({ 36: { O: ['f1', E] } }); await go('imp', [36, 'O'], [36, 'O']); r.unstampOwnImplantRestoresTooth = rows() === `36/O=f1:${E}` && cnt() === 0;
  await start(GAP); await go('imp', [36, 'O'], [36, 'O']); r.unstampImplantRestoresExtraction = rows() === '36/WHOLE=ext:completed';
  await start({ 36: { O: ['f1', E, 'O:cond-caries'] } }); await go('cr', [36, 'O'], [36, 'O']); r.unstampCrownRestoresFilling = rows() === `36/O=f1:${E}{O:cond-caries}`;
  await start({ 36: { O: ['cond-caries', W] } }); await go('f1', [36, 'O'], [36, 'O']); r.unstampRestoresCondition = rows() === '36/O=cond-caries:condition';

  if (bitten()) return r;
  /* فشلُ الكتابة ⇒ لا شيء يتغيّر */
  await start({ 36: { O: ['f1', E], M: ['cond-caries', W] } }); let b0 = full(); w.__FAIL = (op, p) => op === 'upsert' && !Array.isArray(p) && p.treatment_key === 'cr';
  await go('cr', [36, 'O']); r.failedStampRestores = full() === b0 && mem() === db() && cnt() === 0 && /لم يتغيّر شيء/.test(toasts());
  await start(GAP); b0 = full(); w.__FAIL = (op, p) => op === 'upsert' && (Array.isArray(p) ? p : [p]).some(x => x.surface === 'PONTIC');
  await go('bx', [36, 'WHOLE']); r.failedBridgeRestores = full() === b0 && mem() === db() && cnt() === 0;

  if (bitten()) return r;
  /* ③ النقراتُ السريعة بنتٍ بطيء */
  const quick = async (steps) => { w.__LAT = 25; const ps = steps.map(x => x === 'undo' ? w.examUndo() : (Array.isArray(x) ? w.examStamp(x[0], x[1]) : w.examPick(x))); await Promise.all(ps); w.__LAT = 0; };
  await start({}); await quick(['f1', [36, 'M'], [36, 'O'], [36, 'D']]); r.quickClicksSameTooth = rows() === `36/D=f1:${E} 36/M=f1:${E} 36/O=f1:${E}` && cnt() === 3 && mem() === db();
  await start({}); await quick(['f1', [36, 'M'], 'cond-caries', [36, 'O'], 'cr', [46, 'O']]); r.quickClicksKeepTheirPick = rows() === `36/M=f1:${E} 36/O=cond-caries:condition 46/CROWN_FULL=cr:${E}`;
  await start({}); w.__LAT = 25; w.examPick('f1'); const q1 = w.examStamp(36, 'M'); w.examSetStatus('existing_current'); const q2 = w.examStamp(36, 'O'); await q1; await q2; w.__LAT = 0; r.quickClicksKeepTheirStatus = rows() === `36/M=f1:${E} 36/O=f1:existing_current`;
  await start(Object.assign({ 46: { WHOLE: ['ext', C] } }, GAP)); await quick(['imp', [36, 'O'], [46, 'O']]); r.quickImplantsBothTeeth = rows() === `36/WHOLE=imp:${E} 46/WHOLE=imp:${E}` && mem() === db();
  await start({}); await quick(['f1', [36, 'M'], [36, 'O'], 'undo']); r.quickUndoInOrder = rows() === `36/M=f1:${E}` && cnt() === 1;
  await start({}); await quick(['f1', [36, 'O'], [36, 'O']]); r.doubleClickIsToggle = rows() === '' && cnt() === 0;
  await start({}); w.__LAT = 25; w.examPick('f1'); w.examStamp(36, 'M'); w.examStamp(36, 'O'); const wait = w.document.querySelectorAll('.tooth-cell.exam-wait').length; await w.toggleExamMode(); w.__LAT = 0;
  r.exitWaitsForQueue = rows() === `36/M=f1:${E} 36/O=f1:${E}` && /وُسم 2 موضعاً/.test(toasts()) && w.eval('window.__examMode') === false && wait === 1 && !w.document.querySelector('.tooth-cell.exam-wait');
  await start({}); w.__FAIL = op => { if (op === 'upsert') throw new Error('net'); return false; }; await go('f1', [36, 'M']); w.__FAIL = null; await go('f1', [36, 'O']); r.queueSurvivesCrash = rows() === `36/O=f1:${E}` && /تعذّر الحفظ/.test(toasts());

  /* 23/12/2026: قراءةٌ قديمة (كاش/جهازٌ آخر) لا يُبنى عليها · وتحديثٌ لحظي وسط النقرات لا يخفي نقرة */
  await start({ 36: { O: ['f1', E] } }); w.__DB.teeth_status[0].treatment_key = 'f2'; const bz = full(); await go('f1', [36, 'M']); r.staleScreenRefused = full() === bz && cnt() === 0 && /ليس آخر نسخة/.test(toasts());
  await start(GAP); w.__DB.teeth_status.push({ doctor_id: did, patient_id: pid, tooth_num: '37', surface: 'O', treatment_key: 'f2', status: C, provider_id: null, dx_key: null }); const by = full(); await go('bx', [36, 'WHOLE']); r.staleBridgeRefused = full() === by;
  const l0 = PH.indexOf('  var td = null;\n  for (var _tl'), l1 = PH.indexOf('  teethMap = {};', l0);
  await start({}); w.__LAT = 25; w.examPick('f1'); w.examStamp(36, 'M'); const ld = w.eval('(async function(){' + PH.slice(l0, l1) + 'return td; })()'); w.examStamp(36, 'O'); const got = await ld; w.__LAT = 0; await w.eval('_examQ');
  const l2 = w.eval('(async function(){' + PH.slice(l0, l1) + 'return td; })()'); w.__LAT = 25; w.examStamp(36, 'D'); const got2 = await l2; w.__LAT = 0;
  r.reloadNeverHidesAClick = got.length === 2 && got2.length === 3;
  if (bitten()) return r;
  /* ④ قواعدُ الرسم */
  await start({}); await go('rct', [36, 'O']); const a4 = rows(); await go('rct', [36, 'M']); r.molarRootsTogether = a4 === `36/R1R2=rct:${E}` && rows() === '';
  await start({}); await go('rct', [16, 'O']); const a5 = rows(); await go('rct', [16, 'R2']); const a6 = rows(); await go('rct', [16, 'R2']); r.rootClickSplitsAndJoins = a5 === `16/R1R2R3=rct:${E}` && a6 === `16/R1R3=rct:${E}` && rows() === a5;
  await start({}); await go('rct', [11, 'O']); r.singleRoot = rows() === `11/R1=rct:${E}`;
  await start({ 36: { MOD: ['f1', E] } }); await go('f1', [36, 'O']); r.compositeShrinks = rows() === `36/MD=f1:${E}`;
  await start({ 36: { MOD: ['f2', E] } }); await go('f1', [36, 'O']); r.compositeCarved = rows() === `36/MD=f2:${E} 36/O=f1:${E}`;
  await start({ 36: { MOD: ['f2', E, 'O:cond-caries,M:cond-wear'] } }); await go('f1', [36, 'O']); r.carvedPartTakesItsDiagnosis = rows() === `36/MD=f2:${E}{M:cond-wear} 36/O=f1:${E}{O:cond-caries}`;
  await start({}); await go('onl', [36, 'M'], [36, 'D']); const a7 = rows(); await go('onl', [36, 'D']); r.oneOnlayPerTooth = /^36\/\w+=onl:existing_other$/.test(a7) && /M/.test(a7) && /D/.test(a7) && rows() === '';
  await start({}); await go('inl', [36, 'M'], [36, 'O']); const a8 = rows(); await go('inl', [36, 'M']); r.oneInlayPerTooth = a8 === `36/MO=inl:${E}` && rows() === `36/O=inl:${E}`;
  await start({ 36: { O: ['f1', E], M: ['cond-caries', W], R1: ['rct', E] } }); await go('cr', [36, 'O']); r.crownClearsWhatItCovers = rows() === `36/CROWN_FULL=cr:${E}{M:cond-caries} 36/R1=rct:${E}`;
  await start({ 36: { O: ['f1', E], M: ['cond-caries', W] } }, W); await go('cr', [36, 'O']); r.watchedCrownWipesNothing = rows() === '36/CROWN_FULL=cr:condition 36/M=cond-caries:condition 36/O=f1:existing_other';
  await start({ 36: { MOD: ['f1', E] } }); await go('f2', [46, 'O']); await go('f1', [36, 'O']); const c9 = cnt(); await w.examUndo(); r.countIsThisSessionOnly = c9 === 1 && cnt() === 1;
  await start({}, W); await go('f1', [36, 'O']); r.watchHasReviewDate = !!w.__DB.teeth_status[0].review_at && rows() === '36/O=f1:condition';

  if (bitten()) return r;
  /* ⑤ مَن يقبل ماذا */
  await start({ 75: { WHOLE: ['pulp', E] } }); const pal = w.document.getElementById('examPalette').textContent + w.eval("modeTxTab.exam = 'fav'; renderExamBar(); document.getElementById('examPalette').textContent");
  r.xrayNotOffered = !/أشعة/.test(pal) && await kept({ 75: { WHOLE: ['pulp', E] } }, 'xray', 75, 'O');
  r.watchNeverExtraction = await kept({}, 'ext', 16, 'O', W) && /«مراقبة» لا تُسجَّل مع القلع/.test(toasts());
  /* قرارُ المالك 22/12/2026: «بس عالقلع» — الزرعةُ والجسرُ يُراقَبان */
  const revs = () => w.__DB.teeth_status.filter(x => x.status === W).map(x => x.review_at), day = m => { const d = new Date(); d.setMonth(d.getMonth() + m); return w.ppYmdLocal(d); };
  await start(GAP, W); w.eval('examReviewMonths = 6;'); await go('imp', [36, 'O']); r.watchNewImplant = rows() === '36/WHOLE=imp:condition' && revs().join() === day(6);
  await start(GAP, W); w.eval('examReviewMonths = 12; pendingReviewMonths = 3;'); await go('bx', [36, 'WHOLE']);
  r.watchNewBridge = rows() === '35/WHOLE=bx:condition 36/PONTIC=bx:condition 36/WHOLE=ext:completed 37/WHOLE=bx:condition' && revs().length === 3 && revs().every(x => x === day(12)) && w.eval("teethMap['35'].__review.WHOLE") === day(12) && cnt() === 1;
  const ban = w.document.getElementById('watchDueBanner').textContent; r.bannerShowsWholeBridge = mutant ? true : ['35', '36', '37'].every(x => ban.indexOf(x) !== -1);
  await go('bx', [36, 'WHOLE']); r.watchedBridgeSecondClickKept = (rows().match(/condition/g) || []).length === 3 && /تحت المراقبة أصلاً/.test(toasts());
  await w.toggleExamMode(); await w.endToothWatch(35); r.endWatchWholeBridge = !/condition/.test(rows()) && (rows().match(/bx:existing_other/g) || []).length === 3 && /أُنهيت مراقبة الجسر/.test(toasts());
  await start({ 36: { WHOLE: ['imp', E] } }, W); let bw = full(); await go('imp', [36, 'O']); const w1 = rows(); await w.examUndo(); const w2 = full() === bw; await go('imp', [36, 'O'], [36, 'O']); r.watchExistingImplant = w1 === '36/WHOLE=imp:condition' && w2 && full() === bw && cnt() === 0;
  await start(GAP); await go('bx', [36, 'WHOLE']); bw = full(); w.examSetStatus(W); await go('bx', [36, 'WHOLE']); const w3 = (rows().match(/bx:condition/g) || []).length; await w.examUndo(); r.watchExistingBridge = w3 === 3 && full() === bw && cnt() === 1;
  await start({ 36: { MOD: ['f1', E], O: ['f2', E] } }, W); bw = full(); await go('f2', [36, 'O']); const w4 = rows(); await go('f2', [36, 'O']); r.watchExistingFilling = w4 === `36/MOD=f1:${E} 36/O=f2:condition` && full() === bw;
  r.watchRecordedImplantKept = await kept({ 36: { WHOLE: ['imp', C] } }, 'imp', 36, 'O', W) && await kept(BR(C), 'bx', 36, 'WHOLE', W);
  /* نافذةُ السن: الخيارُ مخفيٌّ مع القلع ومرفوضٌ بالاختيار وبالحفظ، ومتاحٌ للزرعة */
  if (w.eval('window.__examMode')) await w.toggleExamMode();
  w.__DB.teeth_status = []; w.eval('teethMap = {}; sessions = [];'); w.__TOASTS.length = 0;
  const chip = () => w.document.querySelector('#toothStatusPicker [data-status="condition"]').style.display;
  await w.openToothModal(16, 'O'); w.pickToothTreatment('ext', 'قلع٢'); const h1 = chip(); w.pickStatus('condition'); const st1 = w.eval('pendingTreatStatus'); w.eval("pendingTreatStatus = 'condition';");
  w.document.getElementById('toothDate').value = '2026-12-22'; await w.saveToothTreatment(); await tick(5); r.windowRefusesExtraction = h1 === 'none' && st1 !== W && rows() === '' && w.__DB.ledger_sessions.length === 0 && /لا تُسجَّل مع القلع/.test(toasts());
  w.backToStep1(); w.pickToothTreatment('imp', 'زراعة'); const h2 = chip(); w.pickStatus('condition'); w.document.getElementById('toothDate').value = '2026-12-22'; await w.saveToothTreatment(); await tick(5);
  r.windowWatchesImplant = h2 === '' && rows() === '16/WHOLE=imp:condition' && !!w.__DB.teeth_status[0].review_at; w.closeModal('toothModal');
  /* حذفُ جلسة القلع وفوق الموقع جسرٌ/حافظ/علاجُ سنخ ⇒ السنُّ يبقى مفقوداً (كان يُرسم قائماً تحت دمية الجسر) */
  const a0 = PH.indexOf('async function _delSession_inner('), a1 = PH.indexOf('\n}\n', a0) + 3;
  w.eval('window._delX = ' + PH.slice(a0, a1).replace('async function _delSession_inner', 'async function') + ';');
  w.eval("renderSessions = renderRecentSessions = renderTimeline = renderInfo = syncPaymentStatus = function(){}; window._rowLbl = window._rowLbl || function(){ return ''; };");
  const delExt = async (extra) => { w.__DB.teeth_status = []; w.eval("teethMap = {}; sessions = [{ id: 'sx', tooth_num: '36', surface: 'WHOLE', treatment_key: 'ext', type: 'قلع٢', status: 'completed', cost: 0 }];");
    const sd = Object.assign({ WHOLE: 'ext' }, extra); for (const k in sd) { w.__DB.teeth_status.push({ doctor_id: did, patient_id: pid, tooth_num: '36', surface: k, treatment_key: sd[k], status: C }); w.eval(`(function(){ var m = teethMap['36'] = teethMap['36'] || {}; m['${k}'] = '${sd[k]}'; (m.__status = m.__status || {})['${k}'] = 'completed'; })()`); }
    try { await w._delX('sx', { skipConfirm: true }); } catch (e) { if (process.argv.includes('--verbose')) console.error(e.message); } await tick(5); return [rows(), w.eval('sessions.length')].join('|'); };
  r.deleteExtractionUnderBridgeKeepsGap = await delExt({ PONTIC: 'bx' }) === '36/PONTIC=bx:completed 36/WHOLE=ext:completed|0' && await delExt({ SOCKET: 'sock' }) === '36/SOCKET=sock:completed 36/WHOLE=ext:completed|0';
  r.deleteLoneExtractionClearsTooth = await delExt({}) === '|0';
  r.socketOnStandingRefused = await kept({}, 'sock', 36, 'O');
  r.socketOnExtracted = await undoes(GAP, 'sock', 36, 'WHOLE', `36/SOCKET=sock:${E} 36/WHOLE=ext:completed`);
  await start({ 36: { WHOLE: ['ext', P], O: ['f1', C] } }); await go('f1', [36, 'M']); await go('cond-caries', [36, 'D']); r.plannedExtractionIsStanding = rows() === `36/D=cond-caries:condition 36/M=f1:${E} 36/O=f1:completed 36/WHOLE=ext:planned`;
  r.plannedExtractionNotReplaced = await kept({ 36: { WHOLE: ['ext', P] } }, 'imp', 36, 'O') && await kept({ 36: { WHOLE: ['ext', P] } }, 'bx', 36, 'O') && await kept({ 36: { WHOLE: ['ext', P] } }, 'ext', 36, 'O') && await kept({ 36: { WHOLE: ['ext', P] } }, 'pulp', 36, 'O') && await kept({ 36: { WHOLE: ['ext', P] } }, 'sock', 36, 'O');
  r.bridgeWhy = await kept({ 36: { WHOLE: ['ext', C] }, 37: { WHOLE: ['ext', C] }, 38: { WHOLE: ['ext', C] } }, 'bx', 36, 'WHOLE') && /🌉 السن 36: يحتاج الجسر سن سليم على كلا الجانبين/.test(toasts());
  /* ج2 (27/12/2026): الزرعةُ الملاصقة دعامةٌ للجسر — مثبِّتُه صفٌّ بسطح BRIDGE وصفُّ الزرعة كما هو؛ «تراجع» يعيد الكلَّ */
  r.implantRetainerStamped = await undoes({ 36: { WHOLE: ['ext', C] }, 37: { WHOLE: ['imp', C] } }, 'bx', 36, 'WHOLE', `35/WHOLE=bx:${E} 36/PONTIC=bx:${E} 36/WHOLE=ext:completed 37/BRIDGE=bx:${E} 37/WHOLE=imp:completed`);

  if (bitten()) return r;
  /* ⑥ تتالياتٌ عشوائية — بلا رسم (الرسمُ مُغطّى أعلاه) */
  w.eval('renderTeeth = function(){}; renderStats = function(){}; renderExamBar = function(){}; examTouch = function(){};');
  let seed = 7; const rnd = n => { seed = (seed * 1103515245 + 12345) & 0x7fffffff; return (seed >> 8) % n; };
  const KEYS = ['f1', 'f2', 'rct', 'cr', 'ven', 'onl', 'inl', 'po', 'ext', 'imp', 'bx', 'sock', 'pulp', 'cond-caries', 'cond-calculus', 'cond-fracture', 'cond-open-contact'], SF = ['M', 'O', 'D', 'B', 'L', 'R1', 'R2', 'WHOLE'], ST = [E, 'existing_current', W], TT = [34, 35, 36, 37, 11, 21];
  const why = []; let steps = 0;
  for (let k = 0; k < 60; k++) {
    const sd = { 36: rnd(2) ? { WHOLE: ['ext', [C, E, P][rnd(3)]] } : { MOD: ['f1', [C, E, P][rnd(3)], rnd(2) ? 'O:cond-caries' : ''], R1: ['rct', [C, E][rnd(2)]] }, 35: { O: [['f1', 'f2', 'cond-caries'][rnd(3)], E] }, 11: { B: ['f1', [C, E][rnd(2)]] } };
    if (sd[35].O[0] === 'cond-caries') sd[35].O[1] = W;
    await start(sd); const b = full(), locked = w.__DB.teeth_status.filter(x => x.status === C || x.status === P).map(x => x.tooth_num + '/' + x.surface + '/' + x.treatment_key + '/' + x.provider_id); let trace = [];
    for (let i = 0; i < 9; i++) {
      const st = ST[rnd(3)], key = KEYS[rnd(KEYS.length)], n = TT[rnd(TT.length)], s = SF[rnd(SF.length)]; w.examSetStatus(st); trace.push([st, key, n, s].join('/'));
      await go(key, [n, s === 'O' && n < 30 ? 'I' : s]); steps++;
      if (mem() !== db()) { why.push('mem≠db ' + trace.join(' ')); break; }
      const now = w.__DB.teeth_status.map(x => x.tooth_num + '/' + x.surface + '/' + x.treatment_key + '/' + x.provider_id);
      const lost = locked.filter(x => now.indexOf(x) === -1 && !(/^36\/WHOLE\/ext/.test(x) && w.eval('isImplant(36)'))); if (lost.length) { why.push('lost ' + lost + ' ' + trace.join(' ')); break; }
      if (w.eval('examCount') !== w.eval("examUndoStack.reduce(function(a, x){ return a + (x.d || (x.type === 'note' ? 1 : 0)); }, 0)")) { why.push('count ' + trace.join(' ')); break; }
    }
    for (let g = 0; w.eval('examUndoStack.length') && g < 30; g++) await w.examUndo();
    if (full() !== b || cnt() !== 0 || mem() !== db()) why.push('undo ' + trace.join(' ') + '\n      قبل ' + b + '\n      بعد ' + full());
  }
  if (why.length && process.argv.includes('--verbose')) console.log(why.slice(0, 6).join('\n'));
  r.randomWalksUndoExactly = steps > 400 && why.length === 0;
  r.noJsErrors = (w.__ERRORS || []).length === 0;
  return r;
}
async function runAll(over, mutant) {
  const w = await boot(over || {}); let r = {};
  try { r = await behave(w, mutant, (over || {})['patient-profile.html'] || LIVE['patient-profile.html']); } catch (e) { r.crashed = false; if (process.argv.includes('--verbose')) console.error(e); }
  w.close(); return r;
}
(async () => {
  const res = await runAll(), keys = Object.keys(res), bad = keys.filter(k => !res[k]);
  if (process.argv.includes('--verbose') || bad.length) keys.forEach(k => console.log((res[k] ? '  ✓ ' : '  ✗ ') + k));
  if (bad.length) { console.log(`⛔ prove-exam-mode: ${keys.length - bad.length}/${keys.length}`); process.exit(1); }
  if (!process.argv.includes('--self-test')) { console.log(`✅ prove-exam-mode: ${keys.length}/${keys.length} توكيداً`); process.exit(0); }
  const PM = 'pp-modules.js', PD = 'pp-dental.js';
  const MUT = [
    ['recorded rows unprotected', PM, "if (!k || isConditionKey(k) || EXAM_FREE[_examSt(n, sfs[i])]) continue;", 'continue;'],
    ['toggle ignores the lock', PM, "    var lock = _examLocked(n, hit); if (lock) { showToast(lock); return; }\n", ''],
    ['abutments unprotected', PM, "      if (bl) { showToast(bl); return; }\n", ''],
    ['extraction leaves from under a bridge', PM, "      if (sm.PONTIC) {", '      if (false) {'],
    ['extraction leaves from under a socket', PM, "      if (sm.SOCKET) {", '      if (false) {'],
    ['clicks dropped', PM, "  _examQ = _examQ.then(job)", "  if (_examPend.length > 1) { _examPend.pop(); return _examQ; }\n  _examQ = _examQ.then(job)"],
    ['clicks in parallel', PM, "  _examQ = _examQ.then(job)", "  _examQ = Promise.resolve().then(job)"],
    ['pick read late', PM, "function () { return _examStamp_inner(n, clickedSurface, q); }", "function () { return _examStamp_inner(n, clickedSurface); }"],
    ['exit does not wait', PM, "    if (_examPend.length) { await _examQ;", "    if (false) { await _examQ;"],
    ['queue dies on error', PM, ".catch(function (e) { console.error('exam step failed:', e); showToast('⚠️ تعذّر الحفظ — تحقّق من الاتصال وأعد النقر'); })", ''],
    ['waiting mark never clears', PM, "  for (var i = 0; i < old.length; i++) old[i].classList.remove('exam-wait');", ''],
    ['bridge undo missing', PM, "    _examPush(n, 1, sn, key + '|WHOLE');\n", ''],
    ['snapshot not restored to db', PM, "  if (sn.rows.length) {\n    var u", "  if (false) {\n    var u"],
    ['undo keeps the new rows', PM, "    if (!extra.length) continue;", '    continue;'],
    ['undo leaves memory', PM, "    if (sn.mem[k]) teethMap[k] = JSON.parse(sn.mem[k]); else delete teethMap[k];", ''],
    ['undo leaves diagnosis memory', PM, "    if (sn.dx[k]) teethDx[k] = JSON.parse(sn.dx[k]); else delete teethDx[k];", ''],
    ['undo over a later change', PM, "  if (a.sig !== _examSig(a.sn.teeth)) {", '  if (false) {'],
    ['unstamped implant leaves it standing', PM, "err = await _examPut(n, 'WHOLE', 'extracted', extractionStatusUnderImplant(n)) ||", "err = await _examDel(n, ['WHOLE']) ||"],
    ['unstamp forgets the tooth', PM, "    if (last && last.type === 'snap' &&", "    if (false && last.type === 'snap' &&"],
    ['condition lost on unstamp', PM, "        if (_dxT.length && typeof dxRestoreAfterRemoval === 'function')", "        if (false)"],
    ['failed stamp half written', PM, "  if (err) { await _examFail(sn, 'خطأ الحفظ: ' + err); return; }", "  if (err) return;"],
    ['failed bridge half written', PM, "    if (sp.unitError) { await _examFail(sn, 'تعذّر رسم الجسر'); return; }", "    if (sp.unitError) return;"],
    ['first root only', PM, "  } else if (tp === 'root' && !/^R[123]$/.test(_clk)) s = _examCode(condRootList(n));", "  }"],
    ['root rows pile up', PM, "    var join = (one || (tp === 'root' && !isPost)) ?", "    var join = one ?"],
    ['onlay per surface', PM, "    var join = (one || (tp === 'root' && !isPost)) ?", "    var join = (tp === 'root' && !isPost) ?"],
    ['overlap left', PM, "    cut = _examOverlap(n, newS).filter(", "    cut = [].filter("],
    ['composite removed whole', PM, "split = rest.length && !isOnlayKey(key);", 'split = false;'],
    ['crown covers nothing', PM, "    var dx = await writeRowDx(n, newS, key, _stW, dxPairs(carried || '').concat(dxPromote(off)));", "    var dx = '';"],
    ['implant drops the diagnosis', PM, "    carried = dxCollectWholeTooth(n);", ''],
    ['carved part loses its diagnosis', PM, ".concat(dxPromote(off))", ''],
    ['split row keeps a foreign diagnosis', PM, "(split && !(pp.length &&", "(split || !(pp.length &&"],
    ['old rows lower the count', PM, "if (d < 0 && !examTeeth[String(n)]) d = 0;", ''],
    ['implant leaves tooth rows', PM, "    err = await _examDel(n, _examRows(n).filter(function (k) { return k !== 'WHOLE'; }));", ''],
    ['watched crown wipes', PD, "&& tp === 'crown_full' && status !== 'condition') {", "&& tp === 'crown_full') {"],
    ['x-ray offered', PM, "      if (typeof txNoChart === 'function' && txNoChart(t)) continue;", ''],
    ['x-ray stamped', PM, "  if (typeof txNoChart === 'function' && txNoChart(t)) return { ok: false", "  if (false) return { ok: false"],
    ['deleted extraction leaves a standing pontic', 'patient-profile.html', ' || _siteKeepsExtraction)) {', ')) {'],
    ['stale screen accepted', PM, "if (!chartRowsMatch(teeth, r.data || [])) {", 'if (false) {'],
    ['reload keeps a read older than a click', 'patient-profile.html', "    if (_ts0 === window._examDone && !(window._examPend && window._examPend.length)) break;", '    break;'],
    ['watch with extraction', PM, "  if (_wr) { showToast(_wr + ' — اختر «موجود»'); return; }".trim(), ''],
    ['window lets watch through', PD, "if (_wrS) { showToast(_wrS); return; }", ''],
    ['window offers watch for extraction', PD, "(isCond && !!watchRefusal(pendingToothStatus, 'condition'))", 'false'],
    ['window picks watch for extraction', PD, "if (_wr) { showToast(_wr); return; }\n  pendingTreatStatus = s;", "\n  pendingTreatStatus = s;"],
    ['bridge watch without a date', PD, "        _syncReviewCache(un, 'WHOLE');\n", ''],
    ['exam period ignored for bridges', PM, " pendingReviewMonths = q.months;", ''],
    ['watch removes the existing implant', PM, "else if (tp === 'implant') { if (isImplantKey(sm.WHOLE)) wr = [[tn, 'WHOLE']]; }", "else if (tp === 'implant') { }"],
    ['watch on one bridge tooth', PM, "if (um[x] === u && isBridgeKey(m[x])) out.push([t, x]);", "if (t === tn && um[x] === u && isBridgeKey(m[x])) out.push([t, x]);"],
    ['ending the watch on one tooth', PD, "if (ids[m.__unit[s]] && isBridgeKey(m[s])", "if (false && isBridgeKey(m[s])"],
    ['second click after watch removes', PM, "(structural || last.watch || ", "(structural || "],
    ['socket on a standing tooth', PM, "  }\n  if (t.post_extraction === true) return { ok: false, msg: '🦷 علاج موقع القلع", "  }\n  if (false) return { ok: false, msg: '🦷 علاج موقع القلع"],
    ['socket on WHOLE', PM, "tp !== 'bridge' && tp !== 'implant') s = 'SOCKET';", "tp !== 'bridge' && tp !== 'implant') s = 'WHOLE';"],
    ['planned extraction counts as gone', PM, "  if (typeof isExtractionPlanned === 'function' && isExtractionPlanned(n)) {\n    if (tp === 'extraction') return", "  if (false) {\n    if (tp === 'extraction') return"],
    ['bridge reason silent', PM, "    if (br.why) { showToast('🌉 السن '", "    if (br.why) { (function(){})('🌉 السن '"]
  ];
  let bit = 0; const alive = [];
  const only = (process.argv.find(a => a.startsWith('--only=')) || '').slice(7);
  for (const [name, f, a, b] of MUT.filter(m => !only || only.split(',').some(o => m[0].includes(o)))) {
    if (LIVE[f].split(a).length !== 2) { alive.push(name + ' (المرساة ليست فريدة/غائبة)'); continue; }
    const m = await runAll({ [f]: LIVE[f].replace(a, () => b) }, true), f2 = Object.keys(m).filter(k => m[k] === false);
    if (f2.length) { bit++; if (process.argv.includes('--verbose')) console.log('  🦷 ' + name + ' → ' + f2.slice(0, 4).join(', ')); } else alive.push(name);
  }
  console.log(alive.length ? `  طفراتٌ نجت: ${alive.join(' · ')}\n⛔ prove-exam-mode: ${bit}/${MUT.length}` : `✅ prove-exam-mode: ${keys.length}/${keys.length} توكيداً · ${bit}/${MUT.length} طفرة تعضّ`);
  process.exit(alive.length ? 1 : 0);
})();
