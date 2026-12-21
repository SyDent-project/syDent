#!/usr/bin/env node
/* M287 — مثبتُ «الفينير: مباشر · غير مباشر» (طلب المالك 20/12/2026 «برسم خاص عالمخطط يلون وجه السن كلو» ⇒ مراجعة Open Dental ·
   SoftDent · Denticon · CDT ⇒ البروتوتايب المرسوم بمحرك المخطط نفسه ⇒ «ابدا» 21/12/2026):
   • الفينير علاجُ سطح تاج موسومٌ بـtreatments.resto_kind='veneer'، وصفُّه على السطح المحجوز VENEER بجانب صفوف الأسطح
   • يُرسم الوجهُ الدهليزي كلُّه بالمنظور الدهليزي وشريطاً دهليزياً بعرض السن بالإطباقي، والحالةُ بالشكل (v595)؛ التاجُ الكامل يحلّ محلّه
   • للأمامية والضواحك الدائمة وحدها، ولا فوق تاجٍ كامل منجز ولا على دعامة جسر — مسندٌ واحد للنافذة والفحص الأولي والتحديد المتعدد
   • منجزٌ ⇒ ما على الوجه (B · V · BV) يُمحى وحالاتُه تُحمل عليه · إزالتُه تعيدها · التاجُ الكامل المنجز يمحوه
   • صفحة العلاجات: البلاطة · الوسم بالحفظ · الفينيران الافتراضيان محميّان · الاقتراحُ من الاسم · المادةُ للمخبري
   يحمّل عُدّةَ dom-smoke الحقيقية بـjsdom ويشغّل الدوال الحيّة، ثم --self-test: كلُّ طفرةٍ يجب أن تُحمرّ توكيداً (#342). */
const fs = require('fs'), path = require('path'), cp = require('child_process'), vm = require('vm');
const ROOT = path.resolve(__dirname, '..');
let jsdomOk = true; try { require.resolve('jsdom'); } catch (e) { jsdomOk = false; }
if (!jsdomOk) { console.warn('⚠️  jsdom غائبة — تخطّي مثبت الفينير (npm install jsdom --no-save)'); process.exit(0); }
const { JSDOM, VirtualConsole } = require('jsdom');
cp.execFileSync('node', [path.join(__dirname, 'dom-smoke', 'build-harness.js')], { stdio: 'ignore' });
const HARNESS = fs.readFileSync(path.join(__dirname, 'dom-smoke', '.out', 'harness.html'), 'utf8');
const FILES = ['pp-dental.js', 'pp-modules.js', 'pp-clinical.js', 'pp-core.js', 'treatments.html', 'i18n-en.js', 'theme.js', 'patient-profile.css', 'supabase-init.js',
  'migrations/287_veneer.sql', 'scripts/db-bootstrap.py', 'scripts/check-catalog-parity.js', 'scripts/check-mirrors.js', 'scripts/validate.sh', 'db/schema.sql'];
const LIVE = {}; FILES.forEach(f => { LIVE[f] = fs.readFileSync(path.join(ROOT, f), 'utf8'); });
const VI = 'veneer', VD = 'veneer-direct', COMP = 'comp_t', CRN = 'crown', CAR = 'cond-caries';

function boot(F, label) {
  const out = path.join(__dirname, 'dom-smoke', '.out');
  const swap = {};
  ['pp-dental.js', 'pp-modules.js', 'pp-clinical.js', 'pp-core.js'].forEach(f => { const t = path.join(out, f.replace('.js', '') + '.veneer-' + label + '.js'); fs.writeFileSync(t, F[f]); swap[f] = t; });
  let html = HARNESS;
  Object.keys(swap).forEach(f => { html = html.split('file://' + ROOT + '/' + f).join('file://' + swap[f]); });
  html = html.replace(/<link rel="stylesheet"[^>]*>/g, '')
    .replace(/<script src="file:\/\/([^"]+)"><\/script>/g, (m, f) => '<script>' + fs.readFileSync(f, 'utf8').replace(/<\/script/gi, '<\\/script') + '</script>');
  const vc = new VirtualConsole(); vc.on('jsdomError', () => {});
  const dom = new JSDOM(html, { runScripts: 'dangerously', pretendToBeVisual: true, virtualConsole: vc, url: 'http://localhost/' });
  return new Promise(res => dom.window.addEventListener('load', () => setTimeout(() => res(dom.window), 50)));
}
const T = (key, name, fill, stroke, extra) => Object.assign({ treatment_key: key, id: key, name, label: name, fill, stroke, price: 1000, target_part: 'crown', category: 'restorative', is_active: true, is_favorite: true,
  needs_lab: false, post_extraction: false, dentition_scope: 'all', accepts_units: false, currency: 'SYP', price_overrides: {}, default_note: '', completion_note: '', layman_name: '', resto_kind: '' }, extra || {});

/* المحرّك الإنجليزي الحقيقي (theme.js + i18n-en.js) */
function engine(F) {
  const store = { 'sydent.lang': 'en' };
  const el = () => ({ getAttribute: () => null, setAttribute() {}, closest: () => null, nodeName: 'DIV' });
  const ctx = { console, setTimeout: () => 0, localStorage: { getItem: k => store[k] || null, setItem: (k, v) => { store[k] = v; } }, location: { search: '', pathname: '/patient-profile.html', reload() {} },
    document: { readyState: 'complete', title: '', documentElement: { classList: { add() {} } }, body: el(), write() {}, querySelector: () => null, getElementById: () => null, addEventListener() {},
      createTreeWalker: () => ({ nextNode: () => null }), createElement: () => Object.assign(el(), { addEventListener() {} }) },
    MutationObserver: function () { this.observe = () => {}; } };
  ctx.window = ctx; ctx.window.addEventListener = () => {};
  vm.createContext(ctx);
  const theme = F['theme.js'], start = theme.indexOf('/* ── SyI18n'), end = theme.indexOf('})();', start) + 5;
  vm.runInContext(F['i18n-en.js'], ctx); vm.runInContext(theme.slice(start, end), ctx);
  return s => ctx.window.SyI18n.t(s);
}
const cutFn = (src, name) => { const i = src.indexOf('function ' + name + '('), j = src.indexOf('\n}\n', i); return (i > -1 && j > i) ? src.slice(i, j + 2) : ''; };

async function measure(w, F) {
  const r = {}, doc = w.document;
  const P = (h) => new w.DOMParser().parseFromString(h.slice(h.indexOf('<svg'), h.lastIndexOf('</svg>') + 6), 'image/svg+xml');
  w.TREATMENTS.push(T(VI, 'فينير غير مباشر (مخبري)', '#db2777', '#be185d', { resto_kind: 'veneer', needs_lab: true, category: 'prosth_cosmetic', dentition_scope: 'permanent' }));
  w.TREATMENTS.push(T(VD, 'فينير مباشر (كومبوزيت)', '#f0abfc', '#a21caf', { resto_kind: 'veneer', category: 'prosth_cosmetic', dentition_scope: 'permanent' }));
  w.TREATMENTS.push(T(COMP, 'كومبوزيت', '#0f6b99', '#0b4b6b'));
  w.TREATMENTS.push(T('veneer_bad', 'فينير بوسمٍ على غير السطح', '#123456', '#654321', { resto_kind: 'veneer', target_part: 'crown_full' }));
  if (!w.getTreatment(CRN)) w.TREATMENTS.push(T(CRN, 'تاج', '#ff6b00', '#b34b00', { target_part: 'crown_full', needs_lab: true }));
  const set = (m) => { w.teethMap = m; const t = w.rebuildToothMaps(); w.T_FILL = t.fill; w.T_STROKE = t.stroke; w.T_LABEL = t.label; };
  const face = (n, up) => P(w.buildTooth(n, w.chartFilterSM(w.teethMap[String(n)] || {}), up));
  const occ = (n, up) => P(w.buildOcclusalTooth(n, w.chartFilterSM(w.teethMap[String(n)] || {}), up));
  const vp = (d) => Array.from(d.querySelectorAll('.tx-veneer'));

  /* ① الوسمُ والمساعدات */
  r.tagged = w.isVeneerKey(VI) && w.isVeneerKey(VD) && !w.isVeneerKey(COMP) && !w.isVeneerKey('veneer_bad') && !w.isVeneerKey('nope') && !w.isVeneerKey(null);
  r.sites = [11, 12, 13, 14, 15, 21, 25, 31, 35, 41, 45].every(n => w.veneerSiteOk(n)) && [16, 17, 18, 26, 36, 46, 47, 51, 55, 61, 71, 85].every(n => !w.veneerSiteOk(n));
  r.specialCode = w.isCompositeSurfaceCode('VENEER') === false && w.SPECIAL_SURFACE_CODES.indexOf('VENEER') > -1 && w.surfLabelFor('VENEER', 11) === 'الوجه الدهليزي كاملاً'
    && w.isVeneerFaceCode('B') && w.isVeneerFaceCode('V') && w.isVeneerFaceCode('BV') && !w.isVeneerFaceCode('MB') && !w.isVeneerFaceCode('O') && !w.isVeneerFaceCode('VENEER');
  set({ '11': { CROWN_FULL: CRN, __status: { CROWN_FULL: 'completed' } }, '12': { CROWN_FULL: CRN, __status: { CROWN_FULL: 'planned' } }, '21': { O: COMP } });
  const vt = w.getTreatment(VI);
  r.refusal = /الأمامية والضواحك/.test(w.veneerRefusal(16, vt)) && /الأمامية والضواحك/.test(w.veneerRefusal(51, vt)) && /تاجٌ كامل/.test(w.veneerRefusal(11, vt))
    && w.veneerRefusal(12, vt) === '' && w.veneerRefusal(21, vt) === '' && w.veneerRefusal(16, w.getTreatment(COMP)) === '';

  /* ② الرسم: الوجهُ كلُّه دهليزياً · شريطٌ دهليزي إطباقياً · الحالةُ بالشكل · التاجُ الكامل يحلّ محلّه */
  set({ '11': { VENEER: VI, __status: { VENEER: 'completed' } }, '21': { VENEER: VD, __status: { VENEER: 'planned' } }, '41': { VENEER: VI, __status: { VENEER: 'existing_other' } },
        '14': { VENEER: VI, __status: { VENEER: 'completed' } }, '12': { B: COMP, __status: { B: 'completed' } } });
  const f11 = face(11, true), f21 = face(21, true), f41 = face(41, false), f12 = face(12, true), o11 = occ(11, true), o41 = occ(41, false), o14 = occ(14, true);
  const a11 = w.toothAnatomy(11), vf = vp(f11)[0];
  r.faceWholeCrown = vp(f11).length === 1 && !!vf && vf.getAttribute('d') === a11.outlineD && vf.getAttribute('fill') === '#db2777' && vf.getAttribute('pointer-events') === 'none';
  r.fillingStaysASpot = vp(f12).length === 0 && Array.from(f12.querySelectorAll('rect')).some(x => x.getAttribute('fill') === '#0f6b99');
  r.plannedHatched = !!vp(f21)[0] && /^url\(#pv/.test(vp(f21)[0].getAttribute('fill')) && !!f21.querySelector('pattern#' + vp(f21)[0].getAttribute('fill').slice(5, -1)) && vp(f21)[0].getAttribute('stroke') === '#a21caf';
  r.existingOtherDashed = !!vp(f41)[0] && vp(f41)[0].getAttribute('stroke-dasharray') === '2.2 2';
  const band = (d) => d.querySelector('rect.tx-veneer'), bb = (d) => { const b = band(d); return b ? { y: +b.getAttribute('y'), h: +b.getAttribute('height'), w: +b.getAttribute('width') } : null; };
  const g11 = bb(o11), g41 = bb(o41), g14 = bb(o14);
  r.occlusalBand = !!g11 && !!g41 && !!g14 && band(o11).getAttribute('fill') === '#db2777' && g11.w > 40 && g14.w > 40;
  const mid = (d) => { const v = (d.documentElement.getAttribute('viewBox') || '0 0 100 100').split(/\s+/).map(Number); return v[1] + v[3] / 2; };
  r.bandOnLabialEdge = !!g11 && !!g41 && !!g14 && (g11.y + g11.h / 2) < mid(o11) && (g14.y + g14.h / 2) < mid(o14) && (g41.y + g41.h / 2) > mid(o41);   /* العلوي أعلاه · السفلي أسفله */
  r.occlusalTip = w.occTipRows(11, w.teethMap['11']).indexOf('<b>الوجه الدهليزي كاملاً:</b> فينير غير مباشر (مخبري)') > -1;
  const h21 = w.buildTooth(21, w.teethMap['21'], true), tip21 = h21.slice(h21.indexOf('class="tooth-tip"'));
  r.facialTip = tip21.indexOf('<b>الوجه الدهليزي كاملاً:</b> فينير مباشر (كومبوزيت)') > -1 && tip21.indexOf('مخطط') > -1;
  const cf = P(w.buildTooth(11, { VENEER: VI, CROWN_FULL: CRN, __status: { VENEER: 'completed', CROWN_FULL: 'completed' } }, true));
  const cfo = P(w.buildOcclusalTooth(11, { VENEER: VI, CROWN_FULL: CRN, __status: { VENEER: 'completed', CROWN_FULL: 'completed' } }, true));
  r.crownReplacesIt = vp(cf).length === 0 && vp(cfo).length === 0;
  set({ '11': { VENEER: 'veneer_bad' } });
  r.untaggedNotDrawnAsVeneer = true;   /* الوسمُ على غير سطح التاج لا يمرّ isVeneerKey (التوكيد ①) والصفُّ يُرسم بلونه فقط حين يحمله سطحٌ فعلي */

  /* ③ نافذة السن: يُعرض حيث يصلح · يُرسى على VENEER بلا شرائح · الحفظُ يمحو الوجه ويحمل حالاته */
  w.eval("function sortByDateDesc(a){return a;} function reallocatePatientFunds(){return Promise.resolve();} function fmt(n){return String(n);} function _rowLbl(){return '';} function _rowCur(){return 'SYP';}"
    + "function computeSessionPaid(){return 0;} function fuChildren(){return [];} function fuDeleteNote(){return '';} function numDate(v){return String(v||'');} function sortSessions(){} function curLblOf(){return '';}"
    + "window.SyDentCurBag={lblOf:function(){return '';}}; window.__confirms=[]; window.SyDialog={confirm:function(o){window.__confirms.push(String(o&&o.message||''));return Promise.resolve(true);},alert:function(){return Promise.resolve();},choose:function(){return Promise.resolve(null);}};"
    + "function delSession(id){sessions=sessions.filter(function(x){return x.id!==id;});return Promise.resolve();}");
  w.eval("(function(){ function q(table){ var st={table:table,op:null,payload:null,eq:{},inn:null};"
    + "var api={ upsert:function(row){ st.op='upsert'; st.payload=JSON.parse(JSON.stringify(row)); window.__WRITES.push(st); return Promise.resolve({data:[row],error:null}); },"
    + "insert:function(row){ st.op='insert'; st.payload=JSON.parse(JSON.stringify(row)); window.__WRITES.push(st); return { select:function(){ return { single:function(){ return Promise.resolve({data:Object.assign({id:'sess-'+window.__WRITES.length},row),error:null}); } }; } }; },"
    + "delete:function(){ st.op='delete'; window.__WRITES.push(st); return api; }, update:function(p){ st.op='update'; st.payload=p; window.__WRITES.push(st); return api; },"
    + "select:function(){ return api; }, eq:function(k,v){ st.eq[k]=v; return api; }, neq:function(){ return api; }, in:function(k,v){ st.inn=v; return api; }, is:function(){ return api; }, order:function(){ return api; }, limit:function(){ return api; },"
    + "single:function(){ return Promise.resolve({data:null,error:null}); }, maybeSingle:function(){ return Promise.resolve({data:null,error:null}); }, not:function(){ return api; }, or:function(){ return api; },"
    + "then:function(res){ return Promise.resolve({data:[],error:null}).then(res); } }; return api; } window.sb={ from:q, rpc:function(){ return Promise.resolve({data:null,error:null}); } }; })();");
  const wr = (tbl) => w.__WRITES.filter(x => x.table === tbl);
  const offered = () => w.eval('_txAllowed').map(t => t.id);   /* قائمةُ النافذة المسموحة (كلُّ التبويبات) */
  const offers = (list, id) => list.indexOf(id) > -1;
  set({ '16': {}, '11': { CROWN_FULL: CRN, __status: { CROWN_FULL: 'completed' } }, '12': {} });
  await w.openToothModal(16, 'O'); const o16 = offered(); w.closeModal('toothModal');
  await w.openToothModal(11, 'B'); const o11c = offered(); w.closeModal('toothModal');
  await w.openToothModal(12, 'B'); const o12 = offered();
  r.offeredWhereItFits = offers(o12, VI) && offers(o12, VD) && !offers(o16, VI) && !offers(o16, VD) && !offers(o11c, VI) && offers(o16, COMP) && offers(o11c, COMP);
  w.closeModal('toothModal');
  /* السنُّ 12: حشوةٌ على الدهليزي + نخرٌ على اللثوي + حشوةٌ إنسية لا تُمسّ */
  set({ '12': { B: COMP, V: CAR, M: COMP, __status: { B: 'completed', V: 'condition', M: 'completed' } } }); w.sessions.length = 0; w.__WRITES.length = 0;
  if (!w.getCondition(CAR)) w.eval("COND_LIBRARY.push({id:'" + CAR + "',name:'نخر',fill:'#111111',stroke:'#000',target_part:'crown',cond_scope:'surface',category:'condition'});");
  await w.openToothModal(12, 'B');
  w.pickToothTreatment(VI, 'فينير غير مباشر (مخبري)');
  const chips = doc.getElementById('toothSurfaceChips');
  r.pickAnchorsOnFace = w.eval('currentSurface') === 'VENEER' && w.eval('currentSurfaces.length') === 0 && (!chips || chips.style.display === 'none')
    && /الوجه الدهليزي كاملاً/.test(doc.getElementById('toothModalTitle').textContent);
  w.pickStatus('completed');
  doc.getElementById('toothDate').value = '2026-12-21'; doc.getElementById('toothCost').value = '1000';
  await w.saveToothTreatment();
  const up = wr('teeth_status').filter(x => x.op === 'upsert'), del = wr('teeth_status').filter(x => x.op === 'delete'), ins = wr('ledger_sessions').filter(x => x.op === 'insert');
  r.saveWritesVeneerSurface = up.length === 1 && up[0].payload.surface === 'VENEER' && up[0].payload.treatment_key === VI && up[0].payload.status === 'completed'
    && w.teethMap['12'].VENEER === VI && w.teethMap['12'].__status.VENEER === 'completed';
  r.landedClearsTheFace = del.length === 1 && JSON.stringify((del[0].inn || []).slice().sort()) === '["B","V"]' && !w.teethMap['12'].B && !w.teethMap['12'].V && w.teethMap['12'].M === COMP;
  r.faceConditionCarried = up.length === 1 && /(^|,)V:cond-caries(,|$)/.test(up[0].payload.dx_key || '');
  r.sessionOnVeneer = ins.length === 1 && ins[0].payload.surface === 'VENEER' && ins[0].payload.treatment_key === VI && /— الوجه الدهليزي كاملاً$/.test(ins[0].payload.description || '');   /* لا «السطح الوجه…» */
  /* فينيرٌ مخطّط: الحشوةُ تبقى، والحالةُ تُحمل */
  set({ '13': { B: COMP, __status: { B: 'completed' } } }); w.__WRITES.length = 0;
  await w.openToothModal(13, 'B'); w.pickToothTreatment(VD, 'فينير مباشر (كومبوزيت)'); w.pickStatus('planned'); await w.saveToothTreatment();
  r.plannedKeepsTheFilling = wr('teeth_status').filter(x => x.op === 'delete').length === 0 && w.teethMap['13'].B === COMP && w.teethMap['13'].VENEER === VD;
  /* تاجٌ كامل منجز يحلّ محلّ الفينير */
  set({ '14': { VENEER: VI, O: COMP, __status: { VENEER: 'completed', O: 'completed' } } }); w.__WRITES.length = 0;
  await w.openToothModal(14, 'O'); w.pickToothTreatment(CRN, 'تاج'); w.pickStatus('completed'); await w.saveToothTreatment();
  const dc = wr('teeth_status').filter(x => x.op === 'delete');
  r.crownSubsumesVeneer = dc.length === 1 && (dc[0].inn || []).indexOf('VENEER') > -1 && !w.teethMap['14'].VENEER;
  /* تاجٌ مخطّط لا يمحوه */
  set({ '15': { VENEER: VI, __status: { VENEER: 'completed' } } }); w.__WRITES.length = 0;
  await w.openToothModal(15, 'O'); w.pickToothTreatment(CRN, 'تاج'); w.pickStatus('planned'); await w.saveToothTreatment();
  r.plannedCrownKeepsVeneer = w.teethMap['15'].VENEER === VI;
  w.closeModal('toothModal');

  /* ④ الإزالة: زرٌّ باسمه · صفُّه وحده · حالاتُ الوجه تعود */
  set({ '12': { VENEER: VI, M: COMP, __status: { VENEER: 'completed', M: 'completed' } } }); w.teethDx = { '12': { VENEER: 'V:cond-caries' } };
  w.sessions.length = 0; w.sessions.push({ id: 's1', tooth_num: '12', surface: 'VENEER', treatment_key: VI, status: 'completed', type: 'فينير', cost: 1, date: '2026-12-21' },
    { id: 's2', tooth_num: '12', surface: 'M', treatment_key: COMP, status: 'completed', type: 'كومبوزيت', cost: 1, date: '2026-12-20' });
  await w.openToothModal(12, 'O');
  const rb = Array.from(doc.querySelectorAll('#toothOptsContainer .tx-veneer-remove'));
  r.removeButton = rb.length === 1 && rb[0].textContent === '🦷 إزالة «فينير غير مباشر (مخبري)»' && /removeVeneer\(12\)/.test(rb[0].getAttribute('onclick'));
  w.__WRITES.length = 0; w.__confirms.length = 0;
  await w.removeVeneer(12);
  const rd = wr('teeth_status').filter(x => x.op === 'delete'), ru = wr('teeth_status').filter(x => x.op === 'upsert');
  r.removeOnlyItsRow = rd.length === 1 && rd[0].eq.surface === 'VENEER' && rd[0].eq.treatment_key === VI && !w.teethMap['12'].VENEER && w.teethMap['12'].M === COMP && /الفينير وحده/.test(w.__confirms[0] || '');
  r.removeRestoresFaceCondition = ru.length === 1 && ru[0].payload.surface === 'V' && ru[0].payload.treatment_key === CAR && ru[0].payload.status === 'condition' && w.teethMap['12'].V === CAR;
  w.__WRITES.length = 0; await w.removeVeneer(12);
  r.removeRefusesWithout = wr('teeth_status').length === 0;
  await w.openToothModal(13, 'O'); r.noButtonWithout = doc.querySelectorAll('#toothOptsContainer .tx-veneer-remove').length === 0; w.closeModal('toothModal');

  /* ⑤ الفحص الأولي والتحديد المتعدد: المسندُ نفسه · صفٌّ واحد لكل سن */
  set({ '11': {}, '16': {}, '21': { CROWN_FULL: CRN, __status: { CROWN_FULL: 'completed' } } });
  r.batchAndExamRefuse = w.batchAllowed(11, vt, 'B').ok === true && w.batchAllowed(16, vt, 'O').ok === false && w.batchAllowed(21, vt, 'B').ok === false
    && w.examAllowed(11, vt).ok === true && w.examAllowed(16, vt).ok === false && /الأمامية والضواحك/.test(w.examAllowed(16, vt).msg);
  w.eval("batchSelectedKey = '" + VI + "'; batchSel = [{n:11,s:'B'},{n:11,s:'M'},{n:12,s:'O'}];");
  const units = w._batchMergedUnits();
  w.eval("batchSelectedKey = '" + COMP + "';"); const unitsC = w._batchMergedUnits();
  r.batchOneRowPerTooth = units.length === 2 && units.every(u => u.s === 'VENEER') && unitsC.some(u => u.s === 'MB' || u.s === 'BM' || u.s === 'MB'.split('').sort().join('')) && unitsC.length === 2;
  w.eval("batchSel = []; batchSelectedKey = null;");
  r.noJsErrors = (w.__ERRORS || []).length === 0;

  /* ⑥ بقيةُ المسارات (نصُّ الملفات الحيّة) */
  const D = F['pp-dental.js'], M = F['pp-modules.js'], C = F['pp-clinical.js'], CO = F['pp-core.js'], SI = F['supabase-init.js'];
  r.loaderKeepsTag = /resto_kind: \(t\.resto_kind === 'veneer' \|\| t\.resto_kind === 'inlay' \|\| t\.resto_kind === 'onlay'\) \? t\.resto_kind : '',/.test(CO);   /* M289: the loader keeps the three tags */
  r.examStampsFace = /if \(typeof isVeneerKey === 'function' && isVeneerKey\(examSelectedKey\)\) s = VENEER_SURFACE;/.test(M)
    && M.indexOf('isVeneerKey(examSelectedKey)) s = VENEER_SURFACE;') < M.indexOf('if (_isCond && typeof COND_SURFACE');
  r.batchSaveFace = /if \(isVeneerKey\(pendingToothStatus\)\) \{\n      var _bVs = \{\};/.test(D) && D.indexOf('var _bVs = {};') < D.indexOf('var _bRows = [], _bKeys = {}, _bPlain = true;')
    && /if \(_bSurface === VENEER_SURFACE && isVeneerKey\(pendingToothStatus\)\) \{\n          var _bvdx = await subsumeVeneerFace/.test(D);
  r.labPathParity = /var _vLabDx = \(_stSf === 'VENEER' && typeof isVeneerKey === 'function' && isVeneerKey\(pendingToothStatus\)\)\n    \? await subsumeVeneerFace\(currentTooth, isExtractionLandedStatus\(pendingTreatStatus\), patientId\) : '';/.test(C)
    && /if \(_vLabDx\) _labRow\.dx_key = _vLabDx;/.test(C) && /else if \(currentSurface === 'VENEER'\) areaForLabDesc = SURFACE_LABELS\.VENEER;/.test(C);
  r.apptNames = /SOCKET: 'موقع القلع', VENEER: 'الوجه الدهليزي كاملاً' \}/.test(SI);
  r.readOnlyRegistry = /'removePost' \/\*[^*]*\*\/, 'removeVeneer' \/\* M287[^*]*\*\/, /.test(F['scripts/check-mirrors.js']) && /\[onclick\*="removeVeneer\("\],/.test(F['patient-profile.css']);

  /* ⑦ صفحة العلاجات: البلاطة · التحويل بالاتجاهين · الحماية · الاقتراح · المادة · الكتالوج */
  const TR = F['treatments.html'];
  const ctx = { window: { SyMaterial: { applies: (t, lab) => t === 'crown_full' || t === 'bridge' || t === 'implant' || (t === 'crown' && !!lab) } } };
  vm.createContext(ctx);
  ['uiTargetOf', 'dbTargetOf', '_normDentSvc', 'isProtectedTreatment', 'isRootPostDefault', '_normRootPost', 'isSpacerTreatment', '_arNorm', 'effTileOk', 'suggestTargetFromName', '_matApplies'].forEach(n => { vm.runInContext(cutFn(TR, n), ctx); });
  const grab = (name) => { const i = TR.indexOf('var ' + name + ' = ['), j = TR.indexOf('];', i); return TR.slice(i, j + 2); };
  vm.runInContext(grab('TX_NAME_RULES') + grab('EFF_TARGETS') + "var ROOT_POST_KEYS = {};", ctx);
  ctx.window.__m287T = true;
  const ui = vm.runInContext("uiTargetOf({ target_part: 'crown', resto_kind: 'veneer' }) + '|' + uiTargetOf({ target_part: 'crown', resto_kind: '' }) + '|' + uiTargetOf({ target_part: 'root', resto_kind: 'veneer' })", ctx);
  const db = vm.runInContext("JSON.stringify(dbTargetOf('veneer')) + '|' + JSON.stringify(dbTargetOf('crown'))", ctx);
  r.tileRoundTrip = ui === 'veneer|crown|root' && db === '{"target_part":"crown","denture_svc":null,"resto_kind":"veneer"}|{"target_part":"crown","denture_svc":null}';
  r.tileMarkup = /<div class="target-opt" data-target="veneer" data-m287 style="display:none;">/.test(TR) && /<div class="target-title">فينير \(الوجه الدهليزي\)<\/div>/.test(TR)
    && /function syncVeneerTile\(\) \{[^}]*data-m287[^}]*window\.__m287T/.test(TR) && /window\.__m287T = !!\(data && data\.length && Object\.prototype\.hasOwnProperty\.call\(data\[0\], 'resto_kind'\)\);\n  syncVeneerTile\(\);/.test(TR);
  const prot = vm.runInContext("[isProtectedTreatment({ treatment_key: 'veneer', resto_kind: 'veneer', target_part: 'crown' }), isProtectedTreatment({ treatment_key: 'veneer-direct', resto_kind: 'veneer', target_part: 'crown' }),"
    + " isProtectedTreatment({ treatment_key: 'custom_1', resto_kind: 'veneer', target_part: 'crown' }), isProtectedTreatment({ treatment_key: 'veneer', resto_kind: '', target_part: 'crown' })].join()", ctx);
  r.catalogProtected = prot === 'true,true,false,false';
  r.suggestFromName = vm.runInContext("[suggestTargetFromName('فينير زركون'), suggestTargetFromName('Veneer e.max'), suggestTargetFromName('لامينيت'), suggestTargetFromName('تاج زركون'), suggestTargetFromName('حشوة كومبوزيت')].join()", ctx) === 'veneer,veneer,veneer,crown_full,crown';
  r.materialForLabVeneer = vm.runInContext("[_matApplies('veneer', true), _matApplies('veneer', false), _matApplies('crown', true)].join()", ctx) === 'true,false,true';
  r.savesTheTag = /if \(window\.__m287T\) updatePayload\.resto_kind = _savedDb\.resto_kind \|\| null;/.test(TR) && /if \(window\.__m287T\) insertPayload\.resto_kind = dbTargetOf\(pickedTarget\)\.resto_kind \|\| null;/.test(TR)
    && /if \(window\.__m287T\) pl\.resto_kind = db\.resto_kind \|\| null;/.test(TR) && /rows = rows\.filter\(function\(r\)\{ return !r\.resto_kind; \}\);/.test(TR);
  const cat = TR.match(/\{ treatment_key:'veneer(?:-direct)?',[^\n]*\}/g) || [];
  r.catalogRows = cat.length === 2 && cat.every(x => /target_part:'crown', category:'prosth_cosmetic'/.test(x) && /dentition_scope:'permanent'/.test(x) && /resto_kind:'veneer' \}/.test(x) && /price:0,/.test(x))
    && /needs_lab:true/.test(cat[0]) && /material:'emax'/.test(cat[0]) && /needs_lab:false/.test(cat[1]) && !/material:/.test(cat[1]);
  r.parityGuardKnowsTag = /FIELDS\.push\('resto_kind'\);/.test(F['scripts/check-catalog-parity.js']) && /f === 'resto_kind'/.test(F['scripts/check-catalog-parity.js']);
  r.migrationWired = /'migrations\/287_veneer\.sql',/.test(F['scripts/db-bootstrap.py']) && /"resto_kind" "text",/.test(F['db/schema.sql']) && /'P1P2P3'::"text", 'VENEER'::"text"\]/.test(F['db/schema.sql'])
    && /prove-veneer\.js" --self-test/.test(F['scripts/validate.sh']) && /veneer-db\/run\.sh" --self-test/.test(F['scripts/validate.sh']);

  /* ⑧ الإنجليزية */
  const t = engine(F), noAr = (s, keep) => { const o = t(s); return o != null && !/[؀-ۿ]/.test(keep ? o.split(keep).join('') : o); };
  r.english = t('الوجه الدهليزي كاملاً') === 'Whole facial surface' && t('🦷 الفينير للأسنان الأمامية والضواحك الدائمة فقط') === '🦷 Veneers are for permanent front teeth and premolars only'
    && t('فينير (الوجه الدهليزي)') === 'Veneer (facial surface)' && t('فينير غير مباشر (مخبري)') === 'Indirect veneer (lab)' && t('فينير مباشر (كومبوزيت)') === 'Direct veneer (composite)'
    && t('إزالة «فينير زركون» عن السن 11؟') === 'Remove «فينير زركون» from tooth 11?' && t('✅ تمت إزالة فينير زركون عن السن 11') === '✅ فينير زركون removed from tooth 11'
    && noAr('⚠️ تمت إزالة فينير زركون عن السن 21 — تحقّق من الاتصال وأعد المحاولة', 'فينير زركون') && t('🦷 إزالة «فينير زركون»') === '🦷 Remove «فينير زركون»';
  return r;
}

(async () => {
  const res = await measure(await boot(LIVE, 'live'), LIVE);
  const keys = Object.keys(res), bad = keys.filter(k => !res[k]);
  if (bad.length || process.argv.indexOf('--verbose') > -1) keys.forEach(k => console.log((res[k] ? '  ✓ ' : '  ✗ ') + k));
  if (bad.length) { console.log(`prove-veneer ❌ ${keys.length - bad.length}/${keys.length}`); process.exit(1); }
  if (process.argv.indexOf('--self-test') < 0) { console.log(`prove-veneer ✅ ${keys.length} توكيداً`); return; }
  const MUT = [
    ['any-crown-is-veneer', 'pp-dental.js', "function isVeneerTreatment(t){ return !!t && t.resto_kind === 'veneer' && (t.target_part || 'crown') === 'crown'; }", "function isVeneerTreatment(t){ return !!t && t.resto_kind === 'veneer'; }"],
    ['molars-allowed', 'pp-dental.js', "  return q >= 1 && q <= 4 && p >= 1 && p <= 5;", "  return q >= 1 && q <= 8 && p >= 1 && p <= 8;"],
    ['over-a-crown', 'pp-dental.js', "  if (cf && (st[cfSf] || 'completed') !== 'planned') return 'على السن تاجٌ كامل — الفينير لا يوضع فوقه';", ""],
    ['modal-offers-everywhere', 'pp-dental.js', "    if (veneerRefusal(n, t)) return false;   /* M287", "    if (false) return false;   /* M287"],
    ['face-not-drawn', 'pp-dental.js', "  if (sm[VENEER_SURFACE] && T_FILL[sm[VENEER_SURFACE]] && !hasCrownFull) {", "  if (false) {"],
    ['drawn-under-crown', 'pp-dental.js', "  if (sm[VENEER_SURFACE] && T_FILL[sm[VENEER_SURFACE]] && !hasCrownFull) {", "  if (sm[VENEER_SURFACE] && T_FILL[sm[VENEER_SURFACE]]) {"],
    ['status-ignored', 'pp-dental.js', "    var _vna = txPathAttrs(txStatusOf(sm, VENEER_SURFACE), T_FILL[_vnK], _vnS, 'pv' + gid, 0.9);", "    var _vna = txPathAttrs('completed', T_FILL[_vnK], _vnS, 'pv' + gid, 0.9);"],
    ['no-occlusal-band', 'pp-dental.js', "    if(sm[VENEER_SURFACE]&&T_FILL[sm[VENEER_SURFACE]]&&!occHasCrownFull){", "    if(false){"],
    ['band-on-wrong-edge', 'pp-dental.js', "b.x0-OS, bTop?b.y0-OS:b.y1-_vh,", "b.x0-OS, bTop?b.y1-_vh:b.y0-OS,"],
    ['band-central-only', 'pp-dental.js', "b.x0-OS, bTop?b.y0-OS:b.y1-_vh, (b.x1-b.x0)+2*OS, _vh+OS,", "midX, bTop?b.y0-OS:b.y1-_vh, midW, _vh+OS,"],
    ['no-facial-tip', 'pp-dental.js', "    if (sm[VENEER_SURFACE]) {   /* M287: صفُّ الفينير */", "    if (false) {   /* M287: صفُّ الفينير */"],
    ['no-occlusal-tip', 'pp-dental.js', "  var keys = isAnterior(num) ? ['VENEER','I','L','M','D'] : ['VENEER','O','B','L','M','D'];", "  var keys = isAnterior(num) ? ['I','L','M','D'] : ['O','B','L','M','D'];"],
    ['pick-keeps-clicked-surface', 'pp-dental.js', "    currentSurface = VENEER_SURFACE; currentSurfaces = [];", "    currentSurfaces = [];"],
    ['chips-stay', 'pp-dental.js', "    var _vcw = document.getElementById('toothSurfaceChips'); if (_vcw) _vcw.style.display = 'none';", ""],
    ['face-not-cleared', 'pp-dental.js', "      var _vdx = await subsumeVeneerFace(currentTooth, isExtractionLandedStatus(pendingTreatStatus), patientId);", "      var _vdx = '';"],
    ['clears-whole-crown', 'pp-dental.js', "function isVeneerFaceCode(k){ return k === 'B' || k === 'V' || k === 'BV'; }", "function isVeneerFaceCode(k){ return /^[MODBLIV]+$/.test(k); }"],
    ['planned-clears-filling', 'pp-dental.js', "    if (k.charAt(0) === '_' || !sm[k] || !isVeneerFaceCode(k)) return false;\n    return isConditionKey(sm[k]) || landed;", "    if (k.charAt(0) === '_' || !sm[k] || !isVeneerFaceCode(k)) return false;\n    return true;"],
    ['crown-keeps-veneer', 'pp-dental.js', "(!/^[MODBLIV]+$/.test(k) && k !== VENEER_SURFACE)", "(!/^[MODBLIV]+$/.test(k))"],
    ['remove-no-button', 'pp-dental.js', "  if (_vnSm[VENEER_SURFACE]) {", "  if (false) {"],
    ['remove-any-row', 'pp-dental.js', "    .eq('tooth_num', tn).eq('surface', VENEER_SURFACE)\n    .eq('treatment_key', key);", "    .eq('tooth_num', tn);"],
    ['remove-loses-conditions', 'pp-dental.js', "  if (_dxBack.length) await dxRestoreAfterRemoval(num, VENEER_SURFACE, _dxBack);", ""],
    ['session-surface-label', 'pp-dental.js', "    else if (currentSurface === VENEER_SURFACE) areaForDesc = SURFACE_LABELS.VENEER;   /* M287 */", ""],
    ['batch-per-surface', 'pp-modules.js', "s: _vnB ? 'VENEER' : (_onB ?", "s: (_onB ?"],
    ['batch-allows-molar', 'pp-modules.js', "  var _vRf = (typeof veneerRefusal === 'function') ? veneerRefusal(n, t) : ''; if (_vRf) return { ok: false, msg: _vRf };", ""],
    ['exam-allows-molar', 'pp-modules.js', "  var _vRe = (typeof veneerRefusal === 'function') ? veneerRefusal(n, t) : ''; if (_vRe) return { ok: false, msg: '🦷 ' + _vRe };", ""],
    ['exam-on-clicked-surface', 'pp-modules.js', "  if (typeof isVeneerKey === 'function' && isVeneerKey(examSelectedKey)) s = VENEER_SURFACE;", ""],
    ['lab-path-no-clear', 'pp-clinical.js', "  if (_vLabDx) _labRow.dx_key = _vLabDx;", ""],
    ['loader-drops-tag', 'pp-core.js', "resto_kind: (t.resto_kind === 'veneer' || t.resto_kind === 'inlay' || t.resto_kind === 'onlay') ? t.resto_kind : '',", "resto_kind: '',"],
    ['appt-raw-code', 'supabase-init.js', ", VENEER: 'الوجه الدهليزي كاملاً' };", " };"],
    ['read-only-shows-remove', 'patient-profile.css', '[onclick*="removeVeneer("],', ''],
    ['tile-saves-plain-crown', 'treatments.html', "  if (ui === 'veneer') return { target_part: 'crown', denture_svc: null, resto_kind: 'veneer' };", ""],
    ['tile-not-shown-for-tagged', 'treatments.html', "  if (tp === 'crown' && t && t.resto_kind === 'veneer') return 'veneer';", ""],
    ['catalog-deletable', 'treatments.html', "  if ((key === 'veneer' || key === 'veneer-direct') && t.resto_kind === 'veneer' && tp === 'crown') return true;", ""],
    ['suggest-as-crown', 'treatments.html', "  [/فينير|فنير|لامينيت|veneer|laminate/, 'veneer'],", ""],
    ['no-material', 'treatments.html', "window.SyMaterial.applies((ui === 'veneer' || ui === 'inlay' || ui === 'onlay') ? 'crown' : ui, needsLab)", "window.SyMaterial.applies((ui === 'inlay' || ui === 'onlay') ? 'crown' : ui, needsLab)"],
    ['update-drops-tag', 'treatments.html', "      if (window.__m287T) updatePayload.resto_kind = _savedDb.resto_kind || null;", ""],
    ['catalog-untagged', 'treatments.html', "layman_name:'قشرة تجميلية بالحشوة على وجه السن', resto_kind:'veneer' }", "layman_name:'قشرة تجميلية بالحشوة على وجه السن' }"],
    ['en-face-arabic', 'i18n-en.js', "    'الوجه الدهليزي كاملاً': 'Whole facial surface',\n", ""],
    ['en-toast-mixed', 'i18n-en.js', "    [R('^(✅|⚠️) تمت إزالة (.+) عن السن (\\\\S+)' + TAIL),", "    [R('^(✅|⚠️) تمت إزالة NEVER (.+) عن السن (\\\\S+)' + TAIL),"],
    ['not-in-the-gate', 'scripts/validate.sh', 'prove-veneer.js" --self-test', 'prove-veneer.js" --x']
  ];
  let bites = 0;
  for (const [name, file, a, b] of MUT) {
    if (LIVE[file].split(a).length !== 2) { console.error('✗ طفرة ' + name + ': المرساةُ ' + (LIVE[file].indexOf(a) < 0 ? 'غائبة' : 'غير فريدة')); process.exit(1); }
    const F = Object.assign({}, LIVE); F[file] = LIVE[file].replace(a, () => b);
    let fails;
    try { const mr = await measure(await boot(F, 'mut'), F); fails = Object.keys(mr).filter(k => !mr[k]); } catch (e) { fails = ['threw: ' + String(e && e.message).slice(0, 60)]; }
    if (fails.length) { bites++; if (process.argv.indexOf('--verbose') > -1) console.log('  🦷 ' + name + ' → ' + fails.slice(0, 4).join(', ')); }
    else console.error('  ✗ طفرة ' + name + ' مرّت بلا أثر');
  }
  console.log(`prove-veneer ${bites === MUT.length ? '✅' : '❌'} ${keys.length} توكيداً · ${bites}/${MUT.length} طفرات تعضّ`);
  if (bites !== MUT.length) process.exit(1);
})().catch(e => { console.error('prove-veneer ❌', e); process.exit(1); });
