#!/usr/bin/env node
/* 23/12/2026 — قرارُ المالك («كيف جسر مراقبة وتحتو لسا في سن؟ مو منطق»): فوق قلعٍ لم يُنجز (مخطّط · محوّل) الجسرُ وحافظُ المسافة وعلاجُ موقع القلع يُضافون «مخطّطاً» فقط —
   بنافذة السن والتحديد المتعدد والمخبر — ولا يُكمَّلون (بطاقة المريض · المواعيد) قبل القلع. على الكود الحيّ. --self-test: كلُّ طفرةٍ يجب أن تعضّ. */
'use strict';
let jsdomOk = true; try { require.resolve('jsdom'); } catch (e) { jsdomOk = false; }
if (!jsdomOk) { console.warn('⚠️  jsdom غائبة — تخطّي مثبت القلع غير المنجز (npm install jsdom --no-save)'); process.exit(0); }
const fs = require('fs'), path = require('path'), vm = require('vm'); process.chdir(path.join(__dirname, '..'));
const { boot, T, LIVE } = require('./dom-smoke/chart-modes-boot.js');
LIVE['appointments.html'] = fs.readFileSync('appointments.html', 'utf8'); LIVE['pp-clinical.js'] = LIVE['pp-clinical.js'] || fs.readFileSync('pp-clinical.js', 'utf8'); LIVE['i18n-en.js'] = LIVE['i18n-en.js'] || fs.readFileSync('i18n-en.js', 'utf8'); LIVE['theme.js'] = LIVE['theme.js'] || fs.readFileSync('theme.js', 'utf8');
const X = (id, n, tp, c, o) => Object.assign(T(id, n, tp, c, true), o || {});
const TX = [X('bx', 'جسر', 'bridge', 'prosthodontics'), X('ext', 'قلع٢', 'extraction', 'surgical'), X('sock', 'ضماد سنخ', 'whole', 'surgical', { post_extraction: true }), X('sp-spacer', 'حافظ مسافة', 'space_maintainer', 'pediatric'), X('f1', 'حشوة١', 'crown', 'restorative'), X('imp', 'زرعة', 'implant', 'surgical'), X('impx', 'زرعة فورية', 'implant', 'surgical', { post_extraction: true })];
const ALL = ['planned', 'completed', 'existing_other', 'existing_current', 'condition', 'referred'], FIN = /لم يُنجز بعد/;
const fn = (src, n) => { const a = src.search(new RegExp('(async )?function ' + n + '\\(')); if (a < 0) throw new Error('no ' + n); return src.slice(a, src.indexOf('\n}\n', a) + 3); };
function translator(F) {
  const store = { 'sydent.lang': 'en' }, el = () => ({ getAttribute: () => null, setAttribute() {}, closest: () => null, nodeName: 'DIV' });
  const c = { console, setTimeout: () => 0, localStorage: { getItem: k => store[k] || null, setItem() {} }, location: { search: '', pathname: '/patient-profile.html', reload() {} }, document: { readyState: 'complete', title: '', documentElement: { classList: { add() {} } }, body: el(), write() {}, querySelector: () => null, getElementById: () => null, addEventListener() {}, createTreeWalker: () => ({ nextNode: () => null }), createElement: () => Object.assign(el(), { addEventListener() {} }) }, MutationObserver: function () { this.observe = () => {}; } };
  c.window = c; c.addEventListener = () => {}; vm.createContext(c); const t = F['theme.js'], a = t.indexOf('/* ── SyI18n'); vm.runInContext(F['i18n-en.js'], c); vm.runInContext(t.slice(a, t.indexOf('})();', a) + 5), c); return s => c.SyI18n.t(s);
}
async function suite(over) {
  const F = Object.assign({}, LIVE, over), bad = [], ok = (n, c, i) => { suite.n++; if (!c) bad.push(n + (i ? ' — ' + i : '')); }, said = new Set(); suite.n = 0;
  const w = await boot(over || {}), $ = i => w.document.getElementById(i), tick = m => new Promise(r => setTimeout(r, m || 0));
  w.eval('loadTreatmentsFromSupabase=function(){return Promise.resolve();};syncPaymentStatus=function(){return Promise.resolve();};labsPlanOk=function(){return true;};renderTeeth=function(){};renderStats=function(){};renderSessions=renderRecentSessions=renderTimeline=renderInfo=function(){};window._rowLbl=function(){return "";};window.__m61=true;');
  TX.forEach(t => w.TREATMENTS.push(t)); w.SyDialog = { confirm: () => Promise.resolve(true), choose: () => Promise.resolve(null), alert: () => Promise.resolve() };
  const did = w.eval('currentUser.id'), pid = w.eval('patientId');
  const reset = (rows, ses) => { if (w.eval('window.__batchMode')) w.toggleBatchMode(); w.closeModal('toothModal'); w.__DB.teeth_status = []; w.__DB.ledger_sessions = []; w.__TOASTS.length = 0; w.eval('teethMap={};sessions=[];window.teethDx={};teethDx=window.teethDx;');
    rows.forEach(([n, sf, k, st, u]) => { w.__DB.teeth_status.push({ doctor_id: did, patient_id: pid, tooth_num: String(n), surface: sf, treatment_key: k, status: st, provider_id: null, review_at: null, dx_key: null, unit_id: u || null }); w.__f = [String(n), sf, k, st, u || '']; w.eval('(function(f){var m=teethMap[f[0]]=teethMap[f[0]]||{};m[f[1]]=f[2];(m.__status=m.__status||{})[f[1]]=f[3];if(f[4])(m.__unit=m.__unit||{})[f[1]]=f[4];})(window.__f)'); });
    (ses || []).forEach(x => { w.__pre = JSON.stringify(Object.assign({ id: 'f' + (++w.__SID), doctor_id: did, patient_id: pid, cost: 0, type: x.treatment_key, date: '2026-12-01' }, x)); w.__DB.ledger_sessions.push(JSON.parse(w.__pre)); w.eval('sessions.push(JSON.parse(window.__pre))'); }); };
  const db = () => w.__DB.teeth_status.map(x => `${x.tooth_num}/${x.surface}=${x.treatment_key}:${x.status}`).sort().join(' '), toast = () => { const t = w.__TOASTS.slice(-1)[0] || ''; w.__TOASTS.forEach(x => { if (FIN.test(x)) said.add(x); }); return t; };
  const EXTP = '36/WHOLE=ext:planned', shown = () => [...w.document.querySelectorAll('#toothStatusPicker .status-opt')].filter(b => b.style.display !== 'none').map(b => b.getAttribute('data-status')).sort().join();
  const pick = async (n, k) => { await w.openToothModal(n, 'WHOLE'); w.pickToothTreatment(k, w.getTreatment(k).name); };
  const save = async () => { $('toothDate').value = '2026-12-23'; $('toothCost').value = '1'; await w.saveToothTreatment(); await tick(3); };
  /* (١) نافذةُ السن */
  for (const k of ['bx', 'sock', 'sp-spacer']) for (const es of ['planned', 'referred']) {
    const e0 = '36/WHOLE=ext:' + es, seed = [[[36, 'WHOLE', 'ext', es]], [{ tooth_num: '36', surface: 'WHOLE', treatment_key: 'ext', status: 'planned' }]];
    reset(...seed); await pick(36, k);
    ok(`${k}/${es}: الاختيارُ يعود «مخطّطاً» ويُقال لماذا`, w.eval('pendingTreatStatus') === 'planned' && FIN.test(toast()), toast());
    ok(`${k}/${es}: لا يُعرض إلا «مخطّط»`, shown() === 'planned', shown());
    await save(); ok(`${k}/${es}: «مخطّط» يُحفظ`, new RegExp('=' + k + ':planned').test(db()) && db().includes(e0), db());
    for (const st of ALL.slice(1)) { reset(...seed); await pick(36, k); w.pickStatus(st); ok(`${k}/${es}/${st}: الزرُّ مرفوض`, w.eval('pendingTreatStatus') === 'planned');
      w.eval(`pendingTreatStatus='${st}'`); const n0 = w.__DB.ledger_sessions.length; await save(); ok(`${k}/${es}/${st}: الحفظُ مرفوضٌ بلا أثر`, db() === e0 && w.__DB.ledger_sessions.length === n0 && FIN.test(toast()), db());
      reset(...seed); await pick(36, k); w.eval(`pendingTreatStatus='${st}'`); const r = await w.persistSpecialTreatment(); toast(); ok(`${k}/${es}/${st}: حارسُ الكتابة وحده يكفي`, r && r.blocked === true && db() === e0, JSON.stringify(r)); }
  }
  /* (٢) قلعٌ منجز ⇒ كلُّ الحالات كما كانت، والإخفاءُ لا يتسرّب */
  for (const k of ['bx', 'sock', 'sp-spacer']) for (const st of ['completed', 'existing_other', 'condition']) { reset([[36, 'WHOLE', 'ext', 'completed']]); await pick(36, k); ok(`${k}: قلعٌ منجز ⇒ الحالاتُ كلُّها`, shown().split(',').length === ALL.length, shown()); w.pickStatus(st); await save(); ok(`${k}/${st}: فوق قلعٍ منجز يُحفظ`, new RegExp('=' + k + ':' + st).test(db()), db()); }
  reset([[36, 'WHOLE', 'ext', 'planned']]); await pick(36, 'bx'); await pick(11, 'f1'); ok('حشوةٌ بعدها بكل حالاتها', shown().split(',').length === ALL.length && w.eval('pendingTreatStatus') !== '', shown());
  /* (٣) فجوةُ سنّين أحدُهما لم يُقلع */
  reset([[35, 'WHOLE', 'ext', 'completed'], [36, 'WHOLE', 'ext', 'planned']]); await pick(35, 'bx'); ok('… والنافذةُ «مخطّط» وحده', shown() === 'planned', shown()); w.eval("pendingTreatStatus='completed'"); await save(); ok('جسرٌ على 35 المقلوع وجارُه 36 لم يُقلع ⇒ مرفوض ويُسمّى 36', !/bx/.test(db()) && /36/.test(toast()) && !/35/.test(toast()), toast());
  /* (٤) التحديد المتعدد */
  for (const st of ['completed', 'existing_other', 'planned']) { reset([[36, 'WHOLE', 'ext', 'planned']], [{ tooth_num: '36', surface: 'WHOLE', treatment_key: 'ext', status: 'planned' }]); w.toggleBatchMode(); await tick(); w.batchSetStatus(st); w.batchPickTx('bx'); w.batchToggleAt(36, 'O'); w.batchApply();
    ok(`متعدد/${st}: النافذةُ «مخطّط» وحده`, w.eval('pendingTreatStatus') === 'planned' && shown() === 'planned', shown()); if (st !== 'planned') { w.eval(`pendingTreatStatus='${st}'`); await save(); ok(`متعدد/${st}: مرفوضٌ بلا أثر`, db() === EXTP && w.__DB.ledger_sessions.length === 1, db()); w.eval("pendingTreatStatus='planned'"); }
    await save(); ok(`متعدد/${st}: يُحفظ مخطّطاً`, /36\/PONTIC=bx:planned/.test(db()), db()); w.toggleBatchMode(); }
  for (const [o, d] of [[36, 46], [46, 36]]) { const rows = [[o, 'WHOLE', 'ext', 'planned'], [d, 'WHOLE', 'ext', 'completed']]; reset(rows); const e0 = db(); w.toggleBatchMode(); await tick(); w.batchPickTx('bx'); w.batchToggleAt(46, 'O'); w.batchToggleAt(36, 'O'); w.batchApply(); w.eval("pendingTreatStatus='completed'"); await save();
    ok('جسران بدفعةٍ أحدُهما فوق قلعٍ لم يُنجز ⇒ لا يُكتب ولا واحد', db() === e0 && !w.__DB.ledger_sessions.length, db()); w.toggleBatchMode(); }
  reset([[36, 'WHOLE', 'ext', 'planned']]); await pick(36, 'bx'); w.closeModal('toothModal'); w.toggleBatchMode(); await tick(); w.batchSetStatus('completed'); w.batchPickTx('f1'); w.batchToggleAt(11, 'M'); w.batchApply(); ok('الإخفاءُ لا يتسرّب للدفعة', shown().split(',').length === ALL.length, shown()); w.toggleBatchMode();
  /* (٥) «إكمال»: بطاقة المريض */
  const BR = st => [[35, 'WHOLE', 'bx', 'planned', 'u'], [36, 'WHOLE', 'ext', st], [36, 'PONTIC', 'bx', 'planned', 'u'], [37, 'WHOLE', 'bx', 'planned', 'u']], bs = { tooth_num: '35,36,37', surface: 'WHOLE', treatment_key: 'bx', status: 'planned' };
  const why = s => { w.__s = JSON.stringify(s); const r = w.eval('plannedExtCompleteWhy(JSON.parse(window.__s))'); if (r) said.add(r); return r; };
  reset(BR('planned')); ok('إكمالُ جسرٍ وسنُّه لم يُقلع ⇒ سبب', FIN.test(why(bs)) && /36/.test(why(bs))); ok('… وعلاجُ الموقع', FIN.test(why({ tooth_num: '36', surface: 'SOCKET', treatment_key: 'sock' }))); ok('… والقلعُ نفسه والحشوةُ يُكمَّلان', why({ tooth_num: '36', treatment_key: 'ext' }) === '' && why({ tooth_num: '36', treatment_key: 'f1' }) === '');
  for (const k of ['imp', 'impx']) ok('… والزرعةُ باسمها: ' + k, /أنجز القلع أولاً ثم الزرعة$/.test(why({ tooth_num: '36', treatment_key: k })), why({ tooth_num: '36', treatment_key: k }));
  reset(BR('completed')); ok('بعد القلع ⇒ يُكمَّل', why(bs) === '' && why({ tooth_num: '36', treatment_key: 'imp' }) === '');
  const PP = F['patient-profile.html'], cs = fn(PP, '_completeSessionFromProfile_inner'), iW = cs.indexOf('plannedExtCompleteWhy(sess)'); ok('زرُّ «إكمال» يسأل قبل النافذة والكتابة', iW > 0 && iW < cs.indexOf('SyDialog.confirm') && iW < cs.indexOf(".update(") && /if \(_pxWhy\) \{ showToast\(_pxWhy\); return; \}/.test(cs));
  /* … والمواعيد */
  const AP = F['appointments.html'], tb = [];
  const c = { currentUser: { id: 'D' }, TREATMENTS: TX, getTreatment: k => TX.find(t => t.id === k), window: {}, console, sb: null }; c.window = c; c.sb = { from: () => { const f = []; const q = { select: () => q, eq: (k, v) => { f.push(r => String(r[k]) === String(v)); return q; }, in: (k, a) => { f.push(r => a.map(String).includes(String(r[k]))); return q; }, then: r => r({ data: tb.filter(x => f.every(g => g(x))), error: null }) }; return q; } };
  vm.createContext(c); vm.runInContext(['_apptSessionTreatmentKey', '_apptKeyPart', 'apptSiteTxKind', 'apptExtFirst', 'apptOpenExtBlock'].map(n => fn(AP, n)).join('\n'), c);
  const S = (tn, sf, k) => ({ patient_id: 'P', tooth_num: tn, surface: sf, treatment_key: k, status: 'planned' }), row = (tn, k, st, p) => ({ doctor_id: 'D', patient_id: p || 'P', tooth_num: tn, treatment_key: k, status: st }), ask = async l => { const r = await c.apptOpenExtBlock(l); if (r) said.add(r); return r; };
  tb.push(row('36', 'ext', 'planned')); const B = S('35,36,37', 'WHOLE', 'bx');
  ok('موعد: الجسرُ وحده ⇒ مرفوض', /36/.test(await ask([B]))); ok('موعد: ومعه قلعُه ⇒ يمرّ', (await ask([B, S('36', 'WHOLE', 'ext')])) === '' ); ok('موعد: قلعُ سنٍّ آخر لا يكفي', FIN.test(await ask([B, S('46', 'WHOLE', 'ext')]))); ok('موعد: علاجُ الموقع والحافظ', FIN.test(await ask([S('36', 'SOCKET', 'sock')])) && FIN.test(await ask([S('36,37', 'SPACER', 'sp-spacer')]))); ok('موعد: زرعةٌ وحدها ⇒ مرفوضة، ومع قلعها تمرّ', /ثم الزرعة$/.test(await ask([S('36', 'WHOLE', 'imp')])) && (await ask([S('36', 'WHOLE', 'imp'), S('36', 'WHOLE', 'ext')])) === ''); ok('موعد: القلعُ يُنجز قبل ما فوقه', c.apptExtFirst([S('36', 'WHOLE', 'imp'), S('11', 'O', 'f1'), S('36', 'WHOLE', 'ext'), B]).map(x => x.treatment_key).join() === 'ext,imp,f1,bx'); ok('موعد: حشوةٌ تمرّ', (await ask([S('36', 'O', 'f1')])) === '');
  tb.length = 0; tb.push(row('36', 'ext', 'completed')); ok('موعد: القلعُ منجز ⇒ يمرّ', (await ask([B])) === ''); tb.length = 0; tb.push(row('36', 'ext', 'planned', 'Q')); ok('موعد: مريضٌ آخر لا يؤثّر', (await ask([B])) === '');
  const ca = fn(AP, 'completeApptWithProcedures'); ok('المواعيد تسأل قبل أي كتابة', ca.indexOf('apptOpenExtBlock(plannedOnes)') > 0 && ca.indexOf('apptOpenExtBlock(plannedOnes)') < ca.indexOf('.update(') && /if \(_pxWhy\) \{ showToast\(_pxWhy\); return false; \}/.test(ca));
  /* M309: القلعُ وما فوقه بمعاملةٍ واحدة (كلُّها أو لا شيء) ⇒ لا «قلعٌ فشل وأُنجز ما فوقه»؛ والترتيبُ يبقى لرسم المخطط */
  ok('ترتيبُ الزيارة وفشلُ القلع موصولان', /plannedOnes = apptExtFirst\(plannedOnes\);/.test(ca) && ca.indexOf('apptExtFirst(plannedOnes)') < ca.indexOf('SyApptVisit.save(') && ca.indexOf('SyApptVisit.save(') < ca.indexOf('_apptSyncToothStatusOnComplete(') && !/status: 'completed' \}/.test(ca) && /if \(_vis\.error\) \{[\s\S]{0,500}?return false;/.test(ca));
  ok('مسارُ المخبر يفحص', /plannedExtRefusal\(pendingToothStatus, pendingTreatStatus\); if \(_wrL\)/.test(F['pp-clinical.js']));
  /* (٥ب) إنجازُ حافظ المسافة يقلب رسمَه — بالصفحتين، ولا يمسّ حافظاً آخر ولا مريضاً آخر */
  for (const [nm, src, f] of [['البطاقة', PP, 'syncUnitRowsOnComplete'], ['المواعيد', AP, '_apptSyncUnitRowsOnComplete']]) {
    const R = (tn, sf, st, k, p) => ({ doctor_id: 'D', patient_id: p || 'P', tooth_num: tn, surface: sf, treatment_key: k || 'sp-spacer', status: st, unit_id: null }), D0 = [R('74', 'SPACER', 'planned'), R('75', 'SPACER', 'planned'), R('75', 'WHOLE', 'completed', 'ext'), R('84', 'SPACER', 'planned'), R('74', 'SPACER', 'planned', null, 'Q')];
    const g = { currentUser: { id: 'D' }, patientId: 'P', console, teethMap: { 74: { SPACER: 'sp-spacer', __status: { SPACER: 'planned' } }, 75: { SPACER: 'sp-spacer', __status: { SPACER: 'planned' } } }, sessionTreatmentKey: s => s.treatment_key, _apptSessionTreatmentKey: s => s.treatment_key, _apptDentureFree: async () => {} /* 27/12: خارج موضوع هذا المثبت — تحرسه prove-denture */ }; g.window = g;
    g.sb = { from: () => { const fl = []; let p = null; const q = { select: () => q, update: x => { p = x; return q; }, not: () => q, eq: (k, v) => { fl.push(r => String(r[k]) === String(v)); return q; }, in: (k, a) => { fl.push(r => a.map(String).includes(String(r[k]))); return q; }, then: r => { const h = D0.filter(x => fl.every(z => z(x))); if (p) h.forEach(x => Object.assign(x, p)); r({ data: h, error: null }); } }; return q; } };
    vm.createContext(g); vm.runInContext(fn(src, f), g); await g[f]({ patient_id: 'P', tooth_num: '74,75', surface: 'SPACER', treatment_key: 'sp-spacer' }, null);
    ok(nm + ': الحافظُ يُقلب منجزاً وحده', D0.map(x => x.status[0]).join('') === 'cccpp', D0.map(x => x.status).join()); if (nm === 'البطاقة') ok(nm + ': والذاكرةُ معه', g.teethMap[74].__status.SPACER === 'completed' && g.teethMap[75].__status.SPACER === 'completed'); }
  /* (٦) الترجمة */
  const tr = translator(F); [...said, '🦷 قلع الأسنان 35، 36 لم يُنجز بعد — أنجز القلع أولاً ثم حافظ المسافة'].forEach(s => ok('ترجمة: ' + s, !/[\u0600-\u06FF]/.test(tr(s)), tr(s)));
  (w.__ERRORS || []).forEach(e => bad.push('js ' + e)); w.close(); return bad;
}
(async () => {
  const bad = await suite(); if (bad.length) { bad.slice(0, 25).forEach(x => console.log('  ✗ ' + x)); console.log(`⛔ prove-planned-ext: ${bad.length}/${suite.n}`); process.exit(1); } const n = suite.n;
  if (!process.argv.includes('--self-test')) { console.log(`✅ prove-planned-ext: ${n} توكيداً`); process.exit(0); }
  const D = 'pp-dental.js', MUT = [
    ['الحفظُ بلا فحص', D, "pendingTreatStatus) || plannedExtRefusal(pendingToothStatus, pendingTreatStatus); if (_wrS)", "pendingTreatStatus); if (_wrS)"],
    ['زرُّ الحالة بلا فحص', D, "watchRefusal(pendingToothStatus, s) || plannedExtRefusal(pendingToothStatus, s)", "watchRefusal(pendingToothStatus, s)"],
    ['حارسُ كتابة الجسر', D, "if (_pxB) { showToast(_pxB); return { blocked: true }; }", ""], ['حارسُ كتابة الموقع', D, "if (_pxS) { showToast(_pxS); return { blocked: true }; }", ""],
    ['«محوّل» يُعدّ قلعاً منجزاً', D, "return st === 'planned' || st === 'referred'; }", "return st === 'planned'; }"], ['الإخفاءُ يتسرّب', D, "else if (b.getAttribute('data-ext-open')) {", "else if (false) {"],
    ['المنجزُ يُرفض', D, "n != null && isExtractionPlanned(n)", "n != null && isExtracted(n)"], ['وحدةُ الجسر لا تُفحص', D, "return r ? r.unit : [currentTooth]; }", "return [currentTooth]; }"],
    ['نافذةُ المتعدد', 'pp-modules.js', "  plannedExtStatusUi();", "  "], ['إكمالُ البطاقة', 'patient-profile.html', "if (_pxWhy) { showToast(_pxWhy); return; }", ""], ['إكمالُ الموعد', 'appointments.html', "if (_pxWhy) { showToast(_pxWhy); return false; }", ""],
    ['قلعٌ بالدفعة نفسها لا يشفع', 'appointments.html', "=== t && _apptKeyPart(_apptSessionTreatmentKey(x)) === 'extraction'; });\n    });", "=== t && false; });\n    });"], ['أيُّ قلعٍ يشفع', 'appointments.html', "return String(x.tooth_num || '') === t && _apptKeyPart(_apptSessionTreatmentKey(x))", "return _apptKeyPart(_apptSessionTreatmentKey(x))"],
    ['إكمالُ الزرعة', D, "|| (key && isImplantKey(key) ? 'الزرعة' : '')", ''], ['زرعةُ الموعد', 'appointments.html', "(p === 'implant' ? 'الزرعة' : '')", "''"], ['ترتيبُ القلع', 'appointments.html', 'return list.filter(isX).concat(list.filter(function (s) { return !isX(s); }));', 'return list;'],
    ['حافظُ البطاقة يبقى مخطّطاً', 'patient-profile.html', "if (sess.surface === 'SPACER') {", 'if (false) {'], ['حافظُ الموعد يبقى مخطّطاً', 'appointments.html', "if (s.surface === 'SPACER') {   /*", 'if (false) {   /*'],
    ['المخبر', 'pp-clinical.js', " || plannedExtRefusal(pendingToothStatus, pendingTreatStatus)", ""], ['الترجمة', 'i18n-en.js', "' يُضاف «مخطّط» حتى يُنجز القلع$'", "'x$'"]];
  const alive = []; for (const [nm, f, a, b] of MUT) { if (LIVE[f].split(a).length !== 2) { alive.push(nm + ' (المرساة ' + (LIVE[f].split(a).length - 1) + ')'); continue; } if (!(await suite({ [f]: LIVE[f].replace(a, () => b) })).length) alive.push(nm); }
  if (alive.length) { console.log('⛔ طفراتٌ نجت: ' + alive.join(' · ')); process.exit(1); } console.log(`✅ prove-planned-ext: ${n} توكيداً · ${MUT.length}/${MUT.length} طفرة تعضّ`); process.exit(0);
})();
