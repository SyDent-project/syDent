#!/usr/bin/env node
/* v609 — تعارضُ الحالات السريرية والعلاجات (مراجعةٌ بطلب المالك، 11 تشرين الأول 2026).
   يشغّل مسارَ الحفظ الحقيقي (_saveToothTreatment_inner على pp-dental.js الحيّ) بعُدّة dom-smoke وjsdom،
   على stub قاعدةٍ يلتقط السلسلة كاملة، ويُثبت:
   A  تاجٌ كامل منجز ⇒ أسطحُ التاج (حالاتٌ وحشوات) تُمحى، الجذرُ يبقى، الحالاتُ تُحمل dx عليه، والتلميح «عولج: …».
   B  تاجٌ كامل مخطّط ⇒ الحشواتُ تبقى تحت تهشيره، الحالاتُ تُحمل تشخيصاً معلّقاً «التشخيص: …».
   C  زرعةٌ ⇒ محوُ السن (القائم) + حملُ حالاته dx + لا مرآةَ dx بائتة.
   D  إزالةُ التاج تعيد الحالةَ صفَّ «condition» على سطحها (v606).
   E  v610: حالةٌ على سطحٍ يحمل علاجاً منجزاً ⇒ «ملاحظة على العلاج» (dx «!»): لا محوَ، رمزٌ فوق الترميم، «ملاحظة: …»،
      تصير تشخيصَ البديل المخطّط، تحت المخطّط تشخيصٌ عادي، على MOD من سطحٍ واحد، إزالتُها، عودتُها حالةً عند إزالة الحشوة، والقلعُ يحملها «عولج».
   F  جسرٌ: مثبِّتُ الدعامة يمحو أسطحَ تاجها ويحمل حالاتِها، والدعامةُ الأخرى كذلك، والعضوُ الوهمي لا يُمسّ.
   --self-test: 9 طفرات يجب أن تعضّ. بلا jsdom ⇒ يتخطّى بـ0. */
'use strict';
const fs = require('fs'), path = require('path'), cp = require('child_process');
const ROOT = path.resolve(__dirname, '..');
let jsdomOk = true; try { require.resolve('jsdom'); } catch (e) { jsdomOk = false; }
if (!jsdomOk) { console.warn('⚠️  jsdom غائبة — تخطّي مثبت تعارض الحالات (npm install jsdom --no-save)'); process.exit(0); }
const { JSDOM, VirtualConsole } = require('jsdom');
cp.execFileSync('node', [path.join(__dirname, 'dom-smoke', 'build-harness.js')], { stdio: 'ignore' });
const HARNESS = fs.readFileSync(path.join(__dirname, 'dom-smoke', '.out', 'harness.html'), 'utf8');
const DENTAL = fs.readFileSync(path.join(ROOT, 'pp-dental.js'), 'utf8');

function boot(dentalSrc, label) {
  const tmp = path.join(__dirname, 'dom-smoke', '.out', 'pp-dental.' + label + '.js');
  fs.writeFileSync(tmp, dentalSrc);
  const html = HARNESS.split('file://' + ROOT + '/pp-dental.js').join('file://' + tmp)
    .replace(/<link rel="stylesheet"[^>]*>/g, '')
    .replace(/<script src="file:\/\/([^"]+)"><\/script>/g, (m, f) => '<script>' + fs.readFileSync(f, 'utf8').replace(/<\/script/gi, '<\\/script') + '</script>');
  const vc = new VirtualConsole(); vc.on('jsdomError', () => {});
  const dom = new JSDOM(html, { runScripts: 'dangerously', pretendToBeVisual: true, virtualConsole: vc, url: 'http://localhost/' });
  return new Promise(res => dom.window.addEventListener('load', () => setTimeout(() => res(dom.window), 50)));
}
function installDb(w) {
  const log = [];
  w.sb = { from: (table) => {
    const st = { table, op: null, payload: null, eq: {}, in: {} };
    const api = {
      delete() { st.op = 'delete'; return api; }, update(p) { st.op = 'update'; st.payload = p; return api; },
      upsert(p) { st.op = 'upsert'; st.payload = p; log.push(st); return Promise.resolve({ data: [p], error: null }); },
      insert(p) { st.op = 'insert'; st.payload = p; log.push(st); return { select: () => ({ single: () => Promise.resolve({ data: Object.assign({ id: 'sess-' + log.length }, p), error: null }) }) }; },
      select() { return api; }, eq(k, v) { st.eq[k] = v; return api; }, neq() { return api; }, in(k, v) { st.in[k] = v.slice(); return api; },
      order() { return api; }, limit() { return api; }, not() { return api; }, or() { return api; },
      single() { return Promise.resolve({ data: null, error: null }); },
      then(res) { log.push(st); return Promise.resolve({ data: [], error: null }).then(res); }
    };
    return api;
  }, rpc: () => Promise.resolve({ data: null, error: null }) };
  return log;
}
function prep(w) {
  ['reallocatePatientFunds', 'logAudit', 'maybePromptMaterialDeduction', 'followUpRemovedSessions'].forEach(n => { w[n] = async () => {}; });
  w.renderAll = () => {}; w.renderPlanVisits = () => {}; w._rowLbl = () => 'ل.س'; w._rowCur = () => 'SYP'; w.fmt = n => String(n);
  w.SyDialog = { confirm: () => Promise.resolve(true), alert: () => Promise.resolve(), prompt: () => Promise.resolve(null) };
  w.TREATMENTS.push({ id: 'implant', name: 'زراعة', target_part: 'implant', is_active: true, fill: '#999', stroke: '#666' });
  w.TREATMENTS.push({ id: 'bridge_x', name: 'جسر', target_part: 'bridge', is_active: true, fill: '#999', stroke: '#666' });
  w.document.getElementById('toothDate').value = '2026-10-11';
  const cat = w.TREATMENTS;
  const comp = cat.find(t => /كومبوزت/.test(t.name)) || cat.find(t => (t.target_part || 'crown') === 'crown');
  const crown = cat.find(t => t.target_part === 'crown_full');
  return { comp, crown };
}
async function save(w, tooth, surface, key, status) {
  w.currentTooth = tooth; w.currentSurface = surface; w.pendingToothStatus = key; w.pendingToothLabel = key; w.pendingTreatStatus = status;
  w.pendingRegionalType = null; w.toothEntryMode = false; w.pendingBridgeExtra = { mesial: 0, distal: 0 };
  w.document.getElementById('toothCost').value = '1000';
  const log = installDb(w); await w._saveToothTreatment_inner(); return log;
}
const strip = h => String(h).replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();

async function assertions(src) {
  const fails = [];
  const T = (n, ok, extra) => { if (!ok) fails.push(n + (extra ? ' :: ' + String(extra).slice(0, 260) : '')); };
  const w = await boot(src, 'cc');
  T('0 العُدّة أقلعت', w.__ERRORS.length === 0 && typeof w.subsumeCrownSurfaces === 'function', w.__ERRORS.join(' | '));
  if (fails.length) return fails;
  const { comp, crown } = prep(w);
  const m = n => w.teethMap[String(n)] || {}, dx = n => (w.teethDx || {})[String(n)] || {};
  const tip = n => strip(w.occTipRows(n, m(n)));
  /* A */
  w.teethMap = {}; w.teethDx = {}; w.sessions = [];
  await save(w, 26, 'O', 'cond-caries', 'condition'); await save(w, 26, 'B', 'cond-fracture', 'condition'); await save(w, 26, 'D', comp.id, 'completed');
  w.teethMap['26'].R1 = 'root_canal'; w.teethMap['26'].__status.R1 = 'completed';
  const lA = await save(w, 26, 'CROWN_FULL', crown.id, 'completed');
  const dA = lA.filter(x => x.op === 'delete');
  T('A1 حذفٌ واحد لأسطح التاج O·B·D فقط', dA.length === 1 && dA[0].in.surface.slice().sort().join() === 'B,D,O' && dA[0].eq.tooth_num === '26', JSON.stringify(dA));
  T('A2 الخريطة: الجذرُ باقٍ والأسطحُ ممحوّة والتاجُ منجز', m(26).R1 === 'root_canal' && !m(26).O && !m(26).B && !m(26).D && m(26).CROWN_FULL === crown.id && m(26).__status.CROWN_FULL === 'completed', JSON.stringify(m(26)));
  T('A3 الحالاتُ محمولة dx على التاج', dx(26).CROWN_FULL === 'O:cond-caries,B:cond-fracture' && !dx(26).O && !dx(26).B, JSON.stringify(dx(26)));
  T('A4 التلميح «عولج: تسوس — إطباقي · كسر — دهليزي» ولا «مراقبة»', /عولج: تسوس \(نخر\) — إطباقي · كسر — دهليزي/.test(tip(26)) && !/مراقبة/.test(tip(26)), tip(26));
  const upA = lA.find(x => x.op === 'upsert' && x.payload.surface === 'CROWN_FULL');
  T('A5 صفُّ التاج كُتب بـdx_key', upA && upA.payload.dx_key === 'O:cond-caries,B:cond-fracture', JSON.stringify(upA && upA.payload));
  /* B */
  w.teethMap = {}; w.teethDx = {}; w.sessions = [];
  await save(w, 27, 'O', 'cond-caries', 'condition'); await save(w, 27, 'D', comp.id, 'completed');
  const lB = await save(w, 27, 'CROWN_FULL', crown.id, 'planned');
  const dB = lB.filter(x => x.op === 'delete');
  T('B1 تاجٌ مخطّط: الحالةُ وحدها تُمحى والحشوةُ تبقى', dB.length === 1 && dB[0].in.surface.join() === 'O' && m(27).D === comp.id && !m(27).O, JSON.stringify([dB, m(27)]));
  T('B2 التشخيصُ معلّق على التاج المخطّط', dx(27).CROWN_FULL === 'O:cond-caries' && /التشخيص: تسوس \(نخر\) — إطباقي/.test(tip(27)), tip(27));
  /* C */
  w.teethMap = {}; w.teethDx = {}; w.sessions = [];
  await save(w, 16, 'B', 'cond-fracture', 'condition'); const lC = await save(w, 16, 'WHOLE', 'implant', 'completed');
  T('C1 الزرعة: السنُّ ممحوّ إلا صفَّها', Object.keys(m(16)).filter(k => k[0] !== '_').join() === 'WHOLE' && m(16).WHOLE === 'implant', JSON.stringify(m(16)));
  T('C2 الزرعة تحمل حالةَ السن ولا مرآةَ بائتة', dx(16).WHOLE === 'B:cond-fracture' && !dx(16).B, JSON.stringify(dx(16)));
  const upC = lC.find(x => x.op === 'upsert' && x.payload.surface === 'WHOLE');
  T('C3 صفُّ الزرعة كُتب بـdx_key', upC && upC.payload.dx_key === 'B:cond-fracture', JSON.stringify(upC && upC.payload));
  /* D */
  w.teethMap = {}; w.teethDx = {}; w.sessions = [];
  await save(w, 36, 'O', 'cond-caries', 'condition'); await save(w, 36, 'CROWN_FULL', crown.id, 'completed');
  w.currentTooth = 36; w.currentSurface = 'CROWN_FULL'; installDb(w); try { await w._clearToothStatus_inner(); } catch (e) {}
  T('D1 إزالةُ التاج تعيد النخرَ «condition» على O', m(36).O === 'cond-caries' && m(36).__status.O === 'condition' && !m(36).CROWN_FULL && !dx(36).CROWN_FULL, JSON.stringify([m(36), dx(36)]));
  /* E — v610: حالةٌ على سطحٍ يحمل علاجاً منجزاً ⇒ ملاحظةٌ على العلاج (لا محوَ ولا منع) */
  w.teethMap = {}; w.teethDx = {}; w.sessions = []; w.__TOASTS.length = 0;
  await save(w, 46, 'O', comp.id, 'completed'); const lE = await save(w, 46, 'O', 'cond-fracture', 'condition');
  const upE = lE.filter(x => x.op === 'update');
  T('E1 لا حذفَ ولا upsert — تحديثُ dx_key على صفّ الحشوة فقط', lE.every(x => x.op === 'update') && upE.length === 1 && upE[0].payload.dx_key === 'O:!cond-fracture' && upE[0].eq.surface === 'O' && upE[0].eq.tooth_num === '46', JSON.stringify(lE));
  T('E2 الحشوةُ باقية والملاحظةُ بالمرآة', m(46).O === comp.id && m(46).__status.O === 'completed' && dx(46).O === 'O:!cond-fracture', JSON.stringify([m(46), dx(46)]));
  T('E3 التلميح «ملاحظة: كسر» لا «عولج»', /ملاحظة: كسر/.test(tip(46)) && !/عولج/.test(tip(46)), tip(46));
  T('E4 الرمزُ يُرسم فوق الترميم', w.dxCondView(46, m(46)).O === 'cond-fracture', JSON.stringify(w.dxCondView(46, m(46))));
  T('E5 توستُ الملاحظة', w.__TOASTS.some(x => /ملاحظةً على/.test(x)), JSON.stringify(w.__TOASTS));
  T('E6 زرُّ إزالة الملاحظة بالنافذة', w.dxNoteRowsOf(46).length === 1 && w.dxNoteRowsOf(46)[0].row === 'O' && w.dxNoteRowsOf(46)[0].key === 'cond-fracture', JSON.stringify(w.dxNoteRowsOf(46)));
  /* E7 تخطيطُ بديلٍ على السطح ⇒ الملاحظةُ تصير تشخيصَه */
  const lE7 = await save(w, 46, 'O', comp.id, 'planned');
  const upE7 = lE7.find(x => x.op === 'upsert' && x.payload.surface === 'O'), insE7 = lE7.find(x => x.op === 'insert');
  T('E7 البديلُ المخطّط يحمل الكسرَ تشخيصاً وبجلسته «سبب العلاج»', upE7 && upE7.payload.dx_key === 'O:cond-fracture' && dx(46).O === 'O:cond-fracture' && /التشخيص: كسر/.test(tip(46)) && insE7 && /سبب العلاج: كسر/.test(insE7.payload.notes), JSON.stringify([upE7 && upE7.payload, insE7 && insE7.payload.notes, tip(46)]));
  /* E8 حالةٌ تحت علاجٍ مخطّط ⇒ تشخيصٌ عادي لا ملاحظة */
  const lE8 = await save(w, 46, 'O', 'cond-caries', 'condition');
  T('E8 تحت المخطّط: تشخيصٌ عادي يُضاف', lE8.length === 1 && lE8[0].op === 'update' && lE8[0].payload.dx_key === 'O:cond-fracture,O:cond-caries' && /التشخيص: كسر · تسوس/.test(tip(46)), JSON.stringify([lE8, tip(46)]));
  /* E9 ملاحظةٌ على مركّبٍ (MOD) من سطحٍ واحد + إزالتها */
  w.teethMap = {}; w.teethDx = {}; w.sessions = [];
  await save(w, 47, 'MOD', comp.id, 'completed'); const lE9 = await save(w, 47, 'O', 'cond-fracture', 'condition');
  T('E9 الملاحظةُ على صفّ MOD بسطح O', lE9.length === 1 && lE9[0].eq.surface === 'MOD' && lE9[0].payload.dx_key === 'O:!cond-fracture' && /ملاحظة: كسر — إطباقي/.test(tip(47)), JSON.stringify([lE9, tip(47)]));
  installDb(w); await w._removeDxNote_inner(47, 'MOD', 'O', 'cond-fracture');
  T('E10 إزالةُ الملاحظة تُبقي الحشوة وتصفّر dx', m(47).MOD === comp.id && !dx(47).MOD, JSON.stringify([m(47), dx(47)]));
  /* E11 إزالةُ الحشوة وعليها ملاحظة ⇒ الملاحظةُ تعود حالةً على سطحها */
  w.teethMap = {}; w.teethDx = {}; w.sessions = [];
  await save(w, 48, 'O', comp.id, 'completed'); await save(w, 48, 'O', 'cond-fracture', 'condition');
  w.currentTooth = 48; w.currentSurface = 'O'; installDb(w); try { await w._clearToothStatus_inner(); } catch (e) {}
  T('E11 بعد إزالة الحشوة: كسرٌ «condition» على O', m(48).O === 'cond-fracture' && m(48).__status.O === 'condition', JSON.stringify([m(48), dx(48)]));
  /* E12 قلعٌ بعد ملاحظة ⇒ تُحمل «عولج» */
  w.teethMap = {}; w.teethDx = {}; w.sessions = [];
  await save(w, 38, 'O', comp.id, 'completed'); await save(w, 38, 'O', 'cond-fracture', 'condition'); await save(w, 38, 'WHOLE', 'extracted', 'completed');
  T('E12 القلعُ يحمل الملاحظةَ معالَجة', dx(38).WHOLE === 'O:cond-fracture' && /عولج: كسر — إطباقي/.test(tip(38)), JSON.stringify([dx(38), tip(38)]));
  /* F */
  w.teethMap = { '45': { WHOLE: 'extracted', __status: { WHOLE: 'completed' } } }; w.teethDx = {}; w.sessions = [];
  await save(w, 44, 'O', 'cond-caries', 'condition'); await save(w, 46, 'D', comp.id, 'completed'); await save(w, 46, 'B', 'cond-fracture', 'condition');
  const lF = await save(w, 45, 'WHOLE', 'bridge_x', 'completed');
  const abut44 = lF.find(x => x.op === 'upsert' && x.payload.tooth_num === '44' && x.payload.surface === 'WHOLE');
  const abut46 = lF.find(x => x.op === 'upsert' && x.payload.tooth_num === '46' && x.payload.surface === 'WHOLE');
  const pont45 = lF.find(x => x.op === 'upsert' && x.payload.tooth_num === '45' && x.payload.surface === 'PONTIC');
  T('F1 الجسرُ كُتب: دعامتان وعضوٌ وهمي', abut44 && abut46 && pont45, JSON.stringify(lF.map(x => [x.op, x.payload && x.payload.tooth_num, x.payload && x.payload.surface])));
  T('F2 دعامة 44: النخرُ ممحوٌّ ومحمولٌ على المثبِّت', abut44 && abut44.payload.dx_key === 'O:cond-caries' && !m(44).O && dx(44).WHOLE === 'O:cond-caries', JSON.stringify([abut44 && abut44.payload, m(44), dx(44)]));
  T('F3 دعامة 46 (منجز): الحشوةُ والكسرُ ممحوّان والكسرُ محمول', abut46 && abut46.payload.dx_key === 'B:cond-fracture' && !m(46).D && !m(46).B, JSON.stringify([abut46 && abut46.payload, m(46)]));
  T('F4 العضوُ الوهمي 45 بلا dx وقلعُه باقٍ', pont45 && !pont45.payload.dx_key && m(45).WHOLE === 'extracted' && m(45).PONTIC === 'bridge_x', JSON.stringify([pont45 && pont45.payload, m(45)]));
  /* H — v610: الفحصُ الأولي مرآةُ الوضع العادي: ختمُ حالةٍ على سطحٍ معالج ⇒ ملاحظة + تراجعٌ يعيد dx السابق */
  w.teethMap = {}; w.teethDx = {}; w.sessions = []; w.__TOASTS.length = 0;
  await save(w, 17, 'O', comp.id, 'completed');
  w.__examMode = true; w.examSelectedKey = 'cond-fracture'; w.examStatus = 'condition'; w.examUndoStack = []; w.examCount = 0;
  const lH = installDb(w); await w._examStamp_inner(17, 'O');
  T('H1 ختمُ الفحص يسجّل الملاحظةَ على صفّ الحشوة بلا محو', lH.length === 1 && lH[0].op === 'update' && lH[0].payload.dx_key === 'O:!cond-fracture' && m(17).O === comp.id && dx(17).O === 'O:!cond-fracture', JSON.stringify([lH, m(17), dx(17)]));
  T('H2 التراجعُ بالفحص يعيد dx السابق (فارغاً)', (await (async () => { const l2 = installDb(w); await w._examUndo_inner(); return l2.length === 1 && l2[0].op === 'update' && l2[0].payload.dx_key === null && !dx(17).O && m(17).O === comp.id; })()), JSON.stringify([dx(17), m(17)]));
  w.__examMode = false;
  /* I — v612: اختيارُ حالةٍ سريرية بمودال السن ⇒ مظهرُ توثيقٍ لا جلسة: زرُّ «حفظ» وسمةُ data-cond-ui، وعلاجٌ ⇒ «حفظ كجلسة» بلا سمة */
  w.__examMode = false; await w.openToothModal(47, 'O'); w.pickToothTreatment('cond-caries', 'تسوس (نخر)');
  const btn = w.document.querySelector('#toothFoot .btn-save-m'), st2 = w.document.getElementById('toothStep2');
  T('I1 تشخيصٌ ⇒ «حفظ التشخيص» + data-cond-ui', btn.textContent === 'حفظ التشخيص' && st2.getAttribute('data-cond-ui') === '1', btn.textContent + '/' + st2.getAttribute('data-cond-ui'));
  w.backToStep1(); w.pickToothTreatment('cond-calculus', 'قلح');
  T('I1b حالةٌ سريرية ⇒ «حفظ» + data-cond-ui', btn.textContent === 'حفظ' && st2.getAttribute('data-cond-ui') === '1', btn.textContent + '/' + st2.getAttribute('data-cond-ui'));
  w.backToStep1(); w.pickToothTreatment(comp.id, comp.name);
  T('I2 علاجٌ ⇒ «حفظ كجلسة» بلا سمة', btn.textContent === 'حفظ كجلسة' && !st2.hasAttribute('data-cond-ui'), btn.textContent + '/' + st2.getAttribute('data-cond-ui'));
  /* J — 27/11: التشخيص ← العلاج. (١) تشخيصٌ قائم ← «اختر علاجه» ← العلاجُ المخطّط يحمله dx_key صريحاً ·
     (٢) تشخيصُ السن كاملاً يُربط بعلاجٍ على سطحٍ آخر: يُحمل ويُضمّ صفُّه (يُحذف) · (٣) لبّي + حول ذروي يتعايشان · (٤) نصُّ تشخيص الجلسة */
  w.closeModal('toothModal'); w.teethMap = {}; w.teethDx = {}; w.sessions = []; w.__TOASTS.length = 0;
  await save(w, 36, 'O', 'cond-caries', 'condition');
  await w.openToothModal(36, 'O');
  T('J1 بطاقةُ السن تعرض التشخيص «لم يُحدَّد بعد» وزرَّ اختيار علاجه', !!w.document.querySelector('#toothDxCard .dx-go') && /لم يُحدَّد بعد/.test(w.document.getElementById('toothDxCard').textContent), (w.document.getElementById('toothDxCard') || {}).textContent);
  w.dxChooseTx('36', 'O', 'cond-caries');
  const sgJ = Array.from(w.document.querySelectorAll('#dxSuggestBox .dx-sg')).map(b => b.getAttribute('data-tx'));
  T('J2 مقترحاتُ التسوّس من كتالوج العيادة وزرُّ «إغلاق» لتشخيصٍ قائم', sgJ.indexOf(comp.id) === 0 && btn.textContent === 'إغلاق', JSON.stringify(sgJ) + '/' + btn.textContent);
  w.dxPickNext(comp.id); installDb(w); await w.saveToothTreatment();
  T('J3 المتابعةُ تفتح نموذجَ العلاج مخطّطاً ولافتةُ التشخيص فوقه', w.pendingToothStatus === comp.id && w.pendingTreatStatus === 'planned' && /تسوس/.test((w.document.getElementById('dxBanner') || {}).textContent || ''), w.pendingToothStatus + '/' + w.pendingTreatStatus);
  const lJ = installDb(w); await w.saveToothTreatment();
  const upJ = lJ.filter(x => x.table === 'teeth_status' && x.op === 'upsert');
  T('J4 صفُّ العلاج المخطّط يحمل dx_key صريحاً', upJ.length === 1 && upJ[0].payload.treatment_key === comp.id && upJ[0].payload.status === 'planned' && upJ[0].payload.dx_key === 'O:cond-caries' && dx(36).O === 'O:cond-caries', JSON.stringify(upJ));
  w.closeModal('toothModal'); w.teethMap = {}; w.teethDx = {}; w.sessions = [];
  await w.openToothModal(15, 'O'); w.pickToothTreatment('cond-pulp-necrosis', 'تموّت لب');
  T('J5 التشخيصُ اللبّي يُرسى على خانة السن', w.currentSurface === 'COND', w.currentSurface);
  installDb(w); await w.saveToothTreatment();
  await w.openToothModal(15, 'O'); w.pickToothTreatment('cond-apical', 'التهاب حول ذروي');
  T('J6 حول ذروي مع لبّيٍّ قائم ⇒ على الجذر لا استبدال', w.currentSurface === 'R1', w.currentSurface);
  installDb(w); await w.saveToothTreatment();
  T('J7 التشخيصان يتعايشان', m(15).COND === 'cond-pulp-necrosis' && m(15).R1 === 'cond-apical', JSON.stringify(m(15)));
  await w.openToothModal(15, 'O'); w.pickToothTreatment(crown.id, crown.name); w.dxLink('COND', 'cond-pulp-necrosis'); w.pickStatus('planned');
  const lK = installDb(w); await w.saveToothTreatment();
  const upK = lK.filter(x => x.table === 'teeth_status' && x.op === 'upsert'), delK = lK.filter(x => x.table === 'teeth_status' && x.op === 'delete' && x.eq.surface === 'COND');
  T('J8 ربطٌ يدوي عبر الأسطح: العلاجُ يحمل تشخيصَ السن كاملاً وصفُّه يُضمّ', upK.length === 1 && /(^|,)COND:cond-pulp-necrosis(,|$)/.test(upK[0].payload.dx_key || '') && delK.length === 1 && !m(15).COND && m(15).R1 === 'cond-apical', JSON.stringify([upK, delK, m(15)]));
  T('J9 نصُّ تشخيص الجلسة من الملاحظة حين لا صفَّ قائماً', w.dxSessionText({ tooth_num: '99', surface: 'O', treatment_key: 'x', notes: 'ملاحظة — سبب العلاج: تسوس (نخر)' }) === 'تسوس (نخر)' && w.dxSessionText({ notes: 'بلا تشخيص' }) === '');
  /* K — 28/11 (طلب المالك): اللبّي والحول ذروي «على الجذر» مهما كان السطح المنقور · الحول ذروي صفٌّ لكل جذرٍ مختار ·
     معالجةُ جذرٍ واحد تحمل خراجَ ذلك الجذر فقط · علاجٌ مخطّط يُربط بموعد */
  w.closeModal('toothModal'); w.teethMap = {}; w.teethDx = {}; w.sessions = []; w.__TOASTS.length = 0;
  await w.openToothModal(11, 'M'); w.pickToothTreatment('cond-pulpitis-irrev', 'التهاب لب غير ردود');
  T('K1 لبّي من نقرة سطحٍ ⇒ خانةُ السن وعنوانٌ «(الجذر)»', w.currentSurface === 'COND' && /\(الجذر\)$/.test(w.document.getElementById('toothStep2Title').textContent), w.currentSurface + ' / ' + w.document.getElementById('toothStep2Title').textContent);
  installDb(w); await w.saveToothTreatment();
  T('K2 موضعُ اللبّي «الجذر» لا «السن كاملاً»', w.conditionSiteLabel(11, 'COND', true) === 'الجذر' && w.dxNames(11, 'R1', [{ sf: 'COND', key: 'cond-pulpitis-irrev' }]) === 'التهاب لب غير ردود — الجذر', w.conditionSiteLabel(11, 'COND', true));
  await w.openToothModal(26, 'O'); w.pickToothTreatment('cond-abscess', 'خراج');
  const chK = Array.from(w.document.querySelectorAll('#dxSiteBox .dx-sg')).map(b => b.getAttribute('data-site') + (b.classList.contains('selected') ? '*' : ''));
  T('K3 خراج من نقرة سطحٍ ⇒ منتقي الجذور والافتراضي «كل الجذور»', chK.join(',') === 'ALL*,R1*,R2*,R3*' && /\(كل الجذور\)$/.test(w.document.getElementById('toothStep2Title').textContent), chK.join(','));
  w.dxPickSite('R2'); w.dxPickSite('R3');
  T('K4 اختيارُ جذرين', JSON.stringify(w.__dxSites) === '["R2","R3"]' && w.currentSurface === 'R2', JSON.stringify(w.__dxSites));
  w.dxPickSite('ALL');
  const lK2 = installDb(w); await w.saveToothTreatment();
  const upK2 = lK2.filter(x => x.table === 'teeth_status' && x.op === 'upsert').map(x => x.payload.surface + ':' + x.payload.treatment_key + ':' + x.payload.status).sort();
  T('K5 صفٌّ لكل جذر', upK2.join(',') === 'R1:cond-abscess:condition,R2:cond-abscess:condition,R3:cond-abscess:condition' && m(26).R1 === 'cond-abscess' && m(26).R3 === 'cond-abscess', JSON.stringify(upK2));
  T('K6 العرضُ يدمج الجذور', w.dxNames(26, null, [{ sf: 'R1', key: 'cond-abscess' }, { sf: 'R2', key: 'cond-abscess' }, { sf: 'R3', key: 'cond-abscess' }]) === 'خراج — كل الجذور', w.dxNames(26, null, [{ sf: 'R1', key: 'cond-abscess' }, { sf: 'R2', key: 'cond-abscess' }]));
  /* معالجةٌ على R1 وحده وعلى السن خراجٌ بالجذور الثلاثة (مربوطةٌ كلها): يُحمل خراجُ R1 فقط */
  {   /* عُدّةُ الدخان بلا علاجٍ جذري بكتالوجها — القاعدةُ تُقرأ من سطح الصفّ، فيُكتب صفُّ علاجٍ على R1 مباشرة */
    const rct = comp;
    w.currentTooth = 26; w.currentSurface = 'R1'; w.pendingToothStatus = rct.id; w.pendingToothLabel = rct.name; w.pendingTreatStatus = 'planned';
    w.__dxFlow = { tooth: '26', pairs: [{ sf: 'R1', key: 'cond-abscess' }, { sf: 'R2', key: 'cond-abscess' }, { sf: 'R3', key: 'cond-abscess' }], src: 'go' };
    const lK3 = installDb(w); await w.upsertTeethStatusWithFallback({ doctor_id: 'd', patient_id: 'p', tooth_num: '26', surface: 'R1', treatment_key: rct.id, status: 'planned' }, {});
    const upK3 = lK3.filter(x => x.table === 'teeth_status' && x.op === 'upsert');
    T('K7 معالجةُ جذرٍ واحد تحمل خراجَه فقط', upK3.length === 1 && upK3[0].payload.dx_key === 'R1:cond-abscess', JSON.stringify(upK3.map(x => x.payload.dx_key)));
  }
  /* ربطٌ بموعد: خانةٌ للعلاج المخطّط فقط، والجلسةُ الجديدة تُحدَّث بـappointment_id */
  w.closeModal('toothModal'); w.teethMap = {}; w.teethDx = {}; w.sessions = []; w.__dxFlow = null;
  w.upcomingAppts = [{ id: 'A1', date: '2026-12-05', time: '10:30', type: 'x' }];
  await w.openToothModal(36, 'O'); w.pickToothTreatment(comp.id, comp.name); w.pickStatus('planned');
  const agK = w.document.getElementById('toothApptGroup'), opK = agK ? Array.from(agK.querySelectorAll('option')).map(o => o.value) : [];
  T('K8 مخطّط ⇒ خانة «ربط بموعد»: بلا موعد · القائم · جديد', !!agK && agK.style.display !== 'none' && opK.join(',') === ',A1,__new', opK.join(','));
  w.pickStatus('completed'); const hidK = agK && agK.style.display === 'none'; w.pickStatus('planned');
  T('K9 منجز ⇒ الخانة تختفي', hidK === true);
  w.document.getElementById('toothAppt').value = 'A1';
  const lK4 = installDb(w); await w.saveToothTreatment();
  const lnK = lK4.filter(x => x.table === 'ledger_sessions' && x.op === 'update' && x.payload && x.payload.appointment_id === 'A1');
  T('K10 الجلسةُ المخطّطة تُربط بالموعد', lnK.length === 1 && (w.sessions || []).some(x => x.appointment_id === 'A1' && x.status === 'planned'), JSON.stringify(lK4.map(x => x.table + ':' + x.op)));
  /* L — 28/11: «علاج آخر من القائمة» — الطبيبُ غيرُ مقيَّدٍ بالمقترحات: التشخيصُ يُحفظ، تُفتح القائمةُ كاملةً، وما يختاره يُفتح مخطّطاً مربوطاً */
  w.closeModal('toothModal'); w.teethMap = {}; w.teethDx = {}; w.sessions = []; w.__dxFlow = null; w.upcomingAppts = [];
  await w.openToothModal(36, 'O'); w.pickToothTreatment('cond-caries', 'تسوس (نخر)');
  const obL = w.document.querySelector('#dxSuggestBox .dx-sg-other');
  T('L1 شريحةُ «علاج آخر من القائمة» بصندوق المقترحات', !!obL && obL.getAttribute('data-tx') === '__other');
  w.dxPickNext('__other');
  T('L2 زرُّ الحفظ «حفظ التشخيص واختيار العلاج ←»', btn.textContent === 'حفظ التشخيص واختيار العلاج ←' && obL.classList.contains('selected'), btn.textContent);
  installDb(w); await w.saveToothTreatment();
  const hL = w.document.getElementById('dxListHint');
  T('L3 التشخيصُ حُفظ والقائمةُ مفتوحة بسطرٍ يسمّيه', m(36).O === 'cond-caries' && w.document.getElementById('toothStep1').style.display !== 'none' && !!hL && /تسوس/.test(hL.textContent) && !!w.__dxFlow && w.__dxFlow.list === true, (hL || {}).textContent);
  w.pickToothTreatment(crown.id, crown.name);
  T('L4 علاجٌ من خارج المقترحات يُفتح مخطّطاً ولافتتُه تحمل التشخيص', w.pendingToothStatus === crown.id && w.pendingTreatStatus === 'planned' && /تسوس/.test((w.document.getElementById('dxBanner') || {}).textContent || ''), w.pendingTreatStatus);
  const lL = installDb(w); await w.saveToothTreatment();
  const upL = lL.filter(x => x.table === 'teeth_status' && x.op === 'upsert' && x.payload.treatment_key === crown.id);
  T('L5 صفُّ العلاج يحمل التشخيص', upL.length === 1 && upL[0].payload.status === 'planned' && /(^|,)O:cond-caries(,|$)/.test(upL[0].payload.dx_key || ''), JSON.stringify(upL.map(x => x.payload)));
  w.closeModal('toothModal');
  T('I3 CSS يخفي حقولَ الجلسة للحالة', /#toothStep2\[data-cond-ui="1"\] \.form-group:has\(> #toothDate\)/.test(w.__CSS || fs.readFileSync(path.join(ROOT, 'patient-profile.css'), 'utf8')));
  w.closeModal('toothModal');
  T('Z لا أخطاءَ بالصفحة', w.__ERRORS.length === 0, w.__ERRORS.join(' | '));
  return fails;
}

const MUTANTS = [
  ['M10 الربطُ لا يُحمل على صفّ العلاج', "row.dx_key = dxJoin(dxPairs(row.dx_key || '').concat(_same, _fp)); carry = _fp.slice();", "carry = _fp.slice();"],
  ['M11 حول ذروي يستبدل اللبّي', "      window.__dxSites = _onR ? [currentSurface] : _rl.slice();\n      currentSurface = window.__dxSites[0];", "      currentSurface = COND_SURFACE;"],
  ['M13 الحول ذروي على جذرٍ واحد فقط', "extra = window.__dxSites.filter(function (x) { return x !== row.surface; }); window.__dxSites = null;", "extra = []; window.__dxSites = null;"],
  ['M14 معالجةُ جذرٍ تحمل خراجَ الجذر الآخر', "var _fp = _rs ? f.pairs.filter(function (p) { return !/^R[123]$/.test(p.sf) || _rs.indexOf(p.sf) !== -1; }) : f.pairs;", "var _fp = f.pairs;"],
  ['M15 اللبّي يُسمّى «السن كاملاً»', "return condIsRootDx(key || (teethMap[String(num)] || {})[COND_SURFACE]) ? condRootWord(num) : 'السن كاملاً';", "return 'السن كاملاً';"],
  ['M17 «علاج آخر» لا يفتح القائمة مربوطةً', "      if (other) { window.__dxFlow.list = true; listHint(); return; }", "      if (other) { window.__dxFlow = null; return; }"],
  ['M18 المختارُ من القائمة لا يُفتح مخطّطاً', "if (_lf && _lf.list && _lf.tooth === String(currentTooth) && !isConditionKey(status) && _s2 && _s2.style.display !== 'none') pickStatus('planned');", ""],
  ['M16 العلاج المخطّط لا يُربط بالموعد', "var q = await window.sb.from('ledger_sessions').update({ appointment_id: ap }).eq('id', fresh[i].id).eq('doctor_id', currentUser.id);", "var q = { error: null };"],
  ['M12 الصفُّ المضموم لا يُحذف', "if (p.sf === row.surface || sm[p.sf] !== p.key ||", "if (true || p.sf === row.surface || sm[p.sf] !== p.key ||"],
  ['M1 التاجُ يترك الحالات', "    return isConditionKey(sm[k]) || landed;\n  });\n  if (!del.length) return '';\n  var pairs = dxCollectSubsumed(tn, del);\n  var r = await window.sb.from('teeth_status').delete()\n    .eq('doctor_id', currentUser.id).eq('patient_id', pid || patientId).eq('tooth_num', tn).in('surface', del);\n  if (r.error) { console.warn('subsumeCrownSurfaces:'", "    return landed;\n  });\n  if (!del.length) return '';\n  var pairs = dxCollectSubsumed(tn, del);\n  var r = await window.sb.from('teeth_status').delete()\n    .eq('doctor_id', currentUser.id).eq('patient_id', pid || patientId).eq('tooth_num', tn).in('surface', del);\n  if (r.error) { console.warn('subsumeCrownSurfaces:'"],
  ['M2 التاجُ المخطّط يمحو الحشوات', "var _cdx = await subsumeCrownSurfaces(currentTooth, isExtractionLandedStatus(pendingTreatStatus), patientId);", "var _cdx = await subsumeCrownSurfaces(currentTooth, true, patientId);"],
  ['M3 الزرعةُ لا تحمل الحالات', "return { handled: false, implantWiped: true, implantDx: _iDx };", "return { handled: false, implantWiped: true, implantDx: '' };"],
  ['M4 فرعُ التاج معطَّل بالحفظ المفرد', "if ((currentSurface === 'CROWN_FULL' || currentSurface === 'WHOLE') && pendingTp === 'crown_full') {", "if (false) {"],
  ['M5 مثبِّتُ الدعامة بلا حمل', "        if (_aDx) _aRow.dx_key = _aDx;\n", "\n"],
  ['M6 الملاحظةُ لا تُميَّز عن «عولج»', "  pairs.push({ sf: atSurface, key: condKey, pending: pend });", "  pairs.push({ sf: atSurface, key: condKey, pending: false });"],
  ['M7 الملاحظةُ لا تصير تشخيصَ البديل', "    else out = out.concat(dxPromote(dxOf(num, sf)));", "    else out = out.concat(dxOf(num, sf));"],
  ['M8 الرمزُ لا يُرسم فوق المنجز', "if ((pend || p.pending) && !v[p.sf]) v[p.sf] = p.key;", "if (pend && !v[p.sf]) v[p.sf] = p.key;"],
  ['M9 مظهرُ الحالة لا يتبدّل', "  if (btn) btn.textContent = on ? 'حفظ' : 'حفظ كجلسة';", "  if (btn) btn.textContent = 'حفظ كجلسة';"]
];
(async () => {
  const fails = await assertions(DENTAL);
  if (fails.length) { console.log('prove-condition-conflicts: ' + fails.length + ' فشل'); fails.forEach(f => console.log(' ✗ ' + f)); process.exit(1); }
  const COUNT = (assertions.toString().match(/\bT\('/g) || []).length;
  if (process.argv.includes('--self-test')) {
    let bite = 0;
    for (const [name, a, b] of MUTANTS) {
      if (!DENTAL.includes(a)) { console.log('prove-condition-conflicts: الطفرةُ ' + name + ' لا تجد هدفها'); process.exit(1); }
      const f = await assertions(DENTAL.replace(a, b));
      if (f.length) bite++; else { console.log('prove-condition-conflicts: الطفرةُ لم تعضّ — ' + name); process.exit(1); }
    }
    console.log('prove-condition-conflicts ✅ ' + COUNT + ' توكيداً · ' + bite + '/' + MUTANTS.length + ' طفرات تعضّ');
  } else console.log('prove-condition-conflicts ✅ ' + COUNT + ' توكيداً');
  process.exit(0);
})().catch(e => { console.log('prove-condition-conflicts: خطأ — ' + (e && e.stack || e)); process.exit(1); });
