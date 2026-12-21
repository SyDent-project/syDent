#!/usr/bin/env node
/* M289 — مثبتُ «Inlay و Onlay» (طلب المالك 20/12/2026 «اضافات جديدة على العلاجات Inlay Onlay» ⇒ مراجعة Open Dental · CDT ⇒
   البروتوتايب المرسوم بمحرك المخطط نفسه ⇒ «ابدا» 21/12/2026 بعد الجولة الأولى/الفينير):
   • علاجا سطح تاج عاديان (MO · MOD · MODL…) موسومان بـtreatments.resto_kind = 'inlay' | 'onlay'
   • للضواحك والأرحاء الدائمة وحدها — مسندٌ واحد للنافذة والفحص الأولي والتحديد المتعدد
   • الـOnlay يغطي حدبةً دائماً: تُضاف الوظيفيةُ (الحنكية للعلوي · الدهليزية للسفلي) إن غابت، وآخرُ حدبةٍ لا تُنزع؛ ويُرسم الحدبةَ بعرض السن
   • إطارُ المخبر: حدٌّ داكن حول كل ترميم سطحٍ مخبري منجز/قائم (لا المخطّط)، والمنجزُ صلب
   • صفحة العلاجات: البلاطتان · الوسم بالحفظ · الافتراضيان محميّان · الاقتراحُ من الاسم · المادة
   يحمّل عُدّةَ dom-smoke الحقيقية بـjsdom ويشغّل الدوال الحيّة، ثم --self-test: كلُّ طفرةٍ يجب أن تُحمرّ توكيداً (#342). */
const fs = require('fs'), path = require('path'), cp = require('child_process'), vm = require('vm');
const ROOT = path.resolve(__dirname, '..');
let jsdomOk = true; try { require.resolve('jsdom'); } catch (e) { jsdomOk = false; }
if (!jsdomOk) { console.warn('⚠️  jsdom غائبة — تخطّي مثبت Inlay/Onlay (npm install jsdom --no-save)'); process.exit(0); }
const { JSDOM, VirtualConsole } = require('jsdom');
cp.execFileSync('node', [path.join(__dirname, 'dom-smoke', 'build-harness.js')], { stdio: 'ignore' });
const HARNESS = fs.readFileSync(path.join(__dirname, 'dom-smoke', '.out', 'harness.html'), 'utf8');
const FILES = ['pp-dental.js', 'pp-modules.js', 'pp-clinical.js', 'pp-core.js', 'treatments.html', 'i18n-en.js', 'theme.js',
  'migrations/289_inlay_onlay.sql', 'scripts/db-bootstrap.py', 'scripts/validate.sh', 'db/schema.sql'];
const LIVE = {}; FILES.forEach(f => { LIVE[f] = fs.readFileSync(path.join(ROOT, f), 'utf8'); });
const IN = 'inlay', ON = 'onlay', COMP = 'comp_t', LABC = 'lab_comp', VI = 'veneer';

function boot(F, label) {
  const out = path.join(__dirname, 'dom-smoke', '.out');
  const swap = {};
  ['pp-dental.js', 'pp-modules.js', 'pp-clinical.js', 'pp-core.js'].forEach(f => { const t = path.join(out, f.replace('.js', '') + '.inlay-' + label + '.js'); fs.writeFileSync(t, F[f]); swap[f] = t; });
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
  w.TREATMENTS.push(T(IN, 'Inlay (حشوة مخبرية داخلية)', '#0d9488', '#115e59', { resto_kind: 'inlay', needs_lab: true, dentition_scope: 'permanent' }));
  w.TREATMENTS.push(T(ON, 'Onlay (حشوة مخبرية مغطية)', '#7c3aed', '#4c1d95', { resto_kind: 'onlay', needs_lab: true, dentition_scope: 'permanent' }));
  w.TREATMENTS.push(T(COMP, 'كومبوزيت', '#0f6b99', '#0b4b6b'));
  w.TREATMENTS.push(T(LABC, 'حشوة مخبرية للعيادة', '#336699', '#112233', { needs_lab: true }));
  w.TREATMENTS.push(T(VI, 'فينير غير مباشر (مخبري)', '#db2777', '#be185d', { resto_kind: 'veneer', needs_lab: true, category: 'prosth_cosmetic', dentition_scope: 'permanent' }));
  w.TREATMENTS.push(T('onlay_bad', 'Onlay على غير السطح', '#123456', '#654321', { resto_kind: 'onlay', target_part: 'crown_full', needs_lab: true }));
  const set = (m) => { w.teethMap = m; const t = w.rebuildToothMaps(); w.T_FILL = t.fill; w.T_STROKE = t.stroke; w.T_LABEL = t.label; };
  const face = (n, up) => P(w.buildTooth(n, w.chartFilterSM(w.teethMap[String(n)] || {}), up));
  const occ = (n, up) => P(w.buildOcclusalTooth(n, w.chartFilterSM(w.teethMap[String(n)] || {}), up));
  const frames = (d) => Array.from(d.querySelectorAll('.tx-lab-frame'));
  const surfRect = (d, k) => d.querySelector('rect.crown-surface[data-surface="' + k + '"]');
  const fillRects = (d, color) => Array.from(d.querySelectorAll('rect')).filter(x => x.getAttribute('fill') === color && !x.classList.contains('tx-lab-frame'));

  /* ① الوسمُ والمساعدات */
  r.tagged = w.restoKindOf(w.getTreatment(IN)) === 'inlay' && w.restoKindOf(w.getTreatment(ON)) === 'onlay' && w.restoKindOf(w.getTreatment(COMP)) === '' && w.restoKindOf(w.getTreatment(VI)) === ''
    && w.isOnlayKey(ON) && !w.isOnlayKey(IN) && !w.isOnlayKey('onlay_bad') && !w.isOnlayKey(COMP) && !w.isOnlayKey(null) && w.isInlayOnlayTreatment(w.getTreatment(IN)) && !w.isInlayOnlayTreatment(w.getTreatment('onlay_bad'));
  r.sites = [14, 15, 16, 17, 18, 24, 28, 34, 36, 44, 48].every(n => w.inlayOnlaySiteOk(n)) && [11, 12, 13, 21, 23, 31, 43, 51, 54, 55, 65, 75, 85].every(n => !w.inlayOnlaySiteOk(n));
  const it = w.getTreatment(IN), ot = w.getTreatment(ON);
  r.refusal = /للضواحك والأرحاء/.test(w.inlayOnlayRefusal(13, it)) && /للضواحك والأرحاء/.test(w.inlayOnlayRefusal(11, ot)) && /للضواحك والأرحاء/.test(w.inlayOnlayRefusal(55, ot))
    && w.inlayOnlayRefusal(16, it) === '' && w.inlayOnlayRefusal(46, ot) === '' && w.inlayOnlayRefusal(13, w.getTreatment(COMP)) === '';
  r.functionalCusp = w.onlayCuspOf(16) === 'L' && w.onlayCuspOf(26) === 'L' && w.onlayCuspOf(36) === 'B' && w.onlayCuspOf(46) === 'B';
  r.cuspAdded = w.onlaySurfaceCode(16, 'MOD') === 'MODL' && w.onlaySurfaceCode(46, 'MOD') === 'MODB' && w.onlaySurfaceCode(16, 'O') === 'OL' && w.onlaySurfaceCode(36, 'OD') === 'ODB'
    && w.onlaySurfaceCode(16, 'MODB') === 'MODB' && w.onlaySurfaceCode(46, 'L') === 'L' && w.onlaySurfaceCode(16, 'R1') === 'R1' && w.onlaySurfaceCode(16, 'VENEER') === 'VENEER' && w.onlaySurfaceCode(16, 'WHOLE') === 'WHOLE';
  r.labKeys = w.isLabSurfaceKey(IN) && w.isLabSurfaceKey(ON) && w.isLabSurfaceKey(LABC) && !w.isLabSurfaceKey(COMP) && !w.isLabSurfaceKey(VI) && !w.isLabSurfaceKey('onlay_bad') && !w.isLabSurfaceKey(null);

  /* ② الرسم: إطارُ المخبر (لا للمخطّط) · المنجزُ صلب · حدبةُ الـOnlay بعرض السن بالمنظرين */
  set({ '26': { MOD: IN, __status: { MOD: 'completed' } }, '45': { OD: IN, __status: { OD: 'planned' } }, '37': { MOD: COMP, __status: { MOD: 'completed' } },
        '46': { MODB: ON, __status: { MODB: 'completed' } }, '36': { MODB: COMP, __status: { MODB: 'completed' } }, '16': { MODL: ON, __status: { MODL: 'existing_other' } },
        '17': { MODL: COMP, __status: { MODL: 'completed' } }, '24': { MO: LABC, __status: { MO: 'completed' } } });
  const f26 = face(26, true), f45 = face(45, false), f37 = face(37, false), o26 = occ(26, true), o45 = occ(45, false), o37 = occ(37, false), f24 = face(24, true);
  r.labFrame = frames(f26).length > 0 && frames(f26).every(x => x.getAttribute('stroke') === '#115e59' && x.getAttribute('pointer-events') === 'none') && frames(o26).length > 0
    && frames(o26).every(x => x.getAttribute('stroke') === '#115e59');
  r.frameUnderFill = (() => { const h = w.buildTooth(26, w.teethMap['26'], true); return h.indexOf('tx-lab-frame') > -1 && h.indexOf('tx-lab-frame') < h.indexOf('data-surface="O" x'); })()
    && (() => { const h = w.buildOcclusalTooth(26, w.teethMap['26'], true), a = h.lastIndexOf('tx-lab-frame'), b = h.indexOf('fill="#0d9488" fill-opacity'); return a > -1 && b > a; })();
  r.labSolid = fillRects(f26, '#0d9488').length > 0 && fillRects(f26, '#0d9488').every(x => x.getAttribute('fill-opacity') === '1') && fillRects(o26, '#0d9488').every(x => x.getAttribute('fill-opacity') === '1')
    && fillRects(f37, '#0f6b99').length > 0 && fillRects(f37, '#0f6b99').every(x => x.getAttribute('fill-opacity') === '0.85');
  r.noFrameWhenPlanned = frames(f45).length === 0 && frames(o45).length === 0;
  r.noFrameChairside = frames(f37).length === 0 && frames(o37).length === 0;
  r.clinicLabFramed = frames(f24).length > 0;
  const f46 = face(46, false), f36 = face(36, false), o46 = occ(46, false), o36 = occ(36, false), o16 = occ(16, true), o17 = occ(17, true);
  const wd = (el) => el ? +el.getAttribute('width') : 0, a46 = w.toothAnatomy(46);
  r.onlayCuspFacial = wd(surfRect(f46, 'B')) > wd(surfRect(f36, 'B')) + 5 && wd(surfRect(f46, 'B')) >= (a46.crownR - a46.crownL)
    && +surfRect(f46, 'B').getAttribute('y') < +surfRect(f36, 'B').getAttribute('y');
  const band = (d, color) => fillRects(d, color).map(wd).sort((a, b) => b - a)[0] || 0;
  r.onlayCuspOcclusal = band(o46, '#7c3aed') > band(o36, '#0f6b99') + 10 && band(o16, '#7c3aed') > band(o17, '#0f6b99') + 10;
  r.onlayExistingDashed = fillRects(o16, '#7c3aed').some(x => x.getAttribute('stroke-dasharray') === '2.2 2');

  /* ③ نافذة السن: يُعرض حيث يصلح · حدبةُ الـOnlay تُضاف وتُحمى · الحفظُ على الأسطح المركّبة */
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
  const offered = () => w.eval('_txAllowed').map(t => t.id);
  const offers = (list, id) => list.indexOf(id) > -1;
  set({ '13': {}, '16': {}, '46': {} });
  await w.openToothModal(13, 'B'); const o13 = offered(); w.closeModal('toothModal');
  await w.openToothModal(16, 'O'); const o16m = offered();
  r.offeredWhereItFits = offers(o16m, IN) && offers(o16m, ON) && !offers(o13, IN) && !offers(o13, ON) && offers(o13, COMP);
  w.pickToothTreatment(ON, 'Onlay (حشوة مخبرية مغطية)');
  const chipsTxt = () => Array.from(doc.querySelectorAll('#toothSurfaceChipsRow button')).filter(b => /^✓/.test(b.textContent)).map(b => b.textContent.replace('✓ ', '')).sort().join('|');
  r.onlayPickAddsCusp = w.eval('currentSurface') === 'OL' && w.eval('currentSurfaces.slice().sort().join("")') === 'LO'
    && chipsTxt() === [w.surfLabelFor('O', 16), w.surfLabelFor('L', 16)].sort().join('|') && doc.getElementById('toothModalTitle').textContent.indexOf(w.surfLabelFor('OL', 16)) > -1;
  const slot = doc.getElementById('toothStep2AreaSlot');
  r.chipsInStep2 = !!slot && slot.contains(doc.getElementById('toothSurfaceChips')) && w.eval('window.__onlayPick') === true;
  w.__TOASTS.length = 0; w.toggleSurfaceChip('L');
  r.lastCuspKept = w.eval('currentSurface') === 'OL' && /حدبة واحدة على الأقل/.test(w.__TOASTS.join(' '));
  w.toggleSurfaceChip('B'); w.toggleSurfaceChip('L');
  r.cuspSwapAllowed = w.eval('currentSurface') === 'OB';
  w.toggleSurfaceChip('O');
  r.otherSurfacesFree = w.eval('currentSurface') === 'B';
  w.backToStep1();
  r.chipsBackHome = !slot.contains(doc.getElementById('toothSurfaceChips')) && w.eval('window.__onlayPick') === false;
  w.closeModal('toothModal');
  await w.openToothModal(46, 'O'); w.pickToothTreatment(ON, 'Onlay'); r.lowerBuccalCusp = w.eval('currentSurface') === 'OB'; w.closeModal('toothModal');
  await w.openToothModal(16, 'O'); w.pickToothTreatment(IN, 'Inlay'); r.inlayKeepsSurface = w.eval('currentSurface') === 'O';
  w.toggleSurfaceChip('M'); w.toggleSurfaceChip('L'); w.toggleSurfaceChip('L'); r.inlayChipsFree = w.eval('currentSurface') === 'MO'; w.closeModal('toothModal');
  /* مدخلُ «جلسة جديدة» (السن كاملاً): الـOnlay على المركز + الحدبة */
  await w.openToothModal(16, 'B'); w.pickToothTreatment(ON, 'Onlay'); r.clickedCuspKept = w.eval('currentSurface') === 'B'; w.closeModal('toothModal');
  /* الرفضُ على سنٍّ أمامي حتى لو وصل الاختيار */
  await w.openToothModal(13, 'B'); w.__TOASTS.length = 0; w.pickToothTreatment(IN, 'Inlay');
  r.anteriorRefused = /للضواحك والأرحاء/.test(w.__TOASTS.join(' ')) && doc.getElementById('toothStep2').style.display !== 'block';
  w.closeModal('toothModal');
  /* الحفظ: صفٌّ واحد على الكود المركّب مع الحدبة، وجلسةٌ عليه */
  set({ '16': { O: COMP, __status: { O: 'completed' } } }); w.sessions.length = 0; w.__WRITES.length = 0;
  await w.openToothModal(16, 'O'); w.pickToothTreatment(ON, 'Onlay (حشوة مخبرية مغطية)'); w.toggleSurfaceChip('M'); w.toggleSurfaceChip('D'); w.pickStatus('completed');
  doc.getElementById('toothDate').value = '2026-12-21'; doc.getElementById('toothCost').value = '1000';
  await w.saveToothTreatment();
  const up = wr('teeth_status').filter(x => x.op === 'upsert'), ins = wr('ledger_sessions').filter(x => x.op === 'insert');
  r.saveOnComposite = up.length === 1 && up[0].payload.surface === 'MODL' && up[0].payload.treatment_key === ON && w.teethMap['16'].MODL === ON && !w.teethMap['16'].O
    && ins.length === 1 && ins[0].payload.surface === 'MODL' && ins[0].payload.treatment_key === ON;
  w.closeModal('toothModal');

  /* ④ الفحص الأولي والتحديد المتعدد: المسندُ نفسه · حدبةُ الـOnlay */
  set({ '13': {}, '16': {}, '46': {} });
  r.batchAndExamRefuse = w.batchAllowed(16, it, 'O').ok === true && w.batchAllowed(13, it, 'B').ok === false && /للضواحك والأرحاء/.test(w.batchAllowed(13, ot, 'B').msg)
    && w.examAllowed(46, ot).ok === true && w.examAllowed(13, ot).ok === false && /للضواحك والأرحاء/.test(w.examAllowed(13, it).msg);
  w.eval("batchSelectedKey = '" + ON + "'; batchSel = [{n:16,s:'O'},{n:16,s:'M'},{n:46,s:'O'},{n:36,s:'L'}];");
  const uo = w._batchMergedUnits().map(u => u.n + ':' + u.s).join(' ');
  w.eval("batchSelectedKey = '" + IN + "';"); const ui = w._batchMergedUnits().map(u => u.n + ':' + u.s).join(' ');
  r.batchOnlayCusp = uo === '16:MOL 36:L 46:OB' && ui === '16:MO 36:L 46:O';
  w.eval("batchSel = []; batchSelectedKey = null;");
  r.noJsErrors = (w.__ERRORS || []).length === 0;

  /* ⑤ بقيةُ المسارات (نصُّ الملفات الحيّة) */
  const D = F['pp-dental.js'], M = F['pp-modules.js'], CO = F['pp-core.js'];
  r.loaderKeepsTags = /resto_kind: \(t\.resto_kind === 'veneer' \|\| t\.resto_kind === 'inlay' \|\| t\.resto_kind === 'onlay'\) \? t\.resto_kind : '',/.test(CO);
  r.examStampsCusp = /if \(typeof isOnlayKey === 'function' && isOnlayKey\(examSelectedKey\)\) s = onlaySurfaceCode\(n, s\);/.test(M)
    && M.indexOf('isOnlayKey(examSelectedKey)) s = onlaySurfaceCode(n, s);') < M.indexOf('if (_isCond && typeof COND_SURFACE');
  r.batchSaveCusp = /if \(isOnlayKey\(pendingToothStatus\)\) _bSel = _bSel\.map\(function\(u\)\{ return \{ n: u\.n, s: onlaySurfaceCode\(u\.n, u\.s\) \}; \}\);/.test(D)
    && D.indexOf('s: onlaySurfaceCode(u.n, u.s)') < D.indexOf('var _bRows = [], _bKeys = {}, _bPlain = true;');

  /* ⑥ صفحة العلاجات: البلاطتان · التحويل بالاتجاهين · الحماية · الاقتراح · المادة · الكتالوج */
  const TR = F['treatments.html'];
  const ctx = { window: { SyMaterial: { applies: (t, lab) => t === 'crown_full' || t === 'bridge' || t === 'implant' || (t === 'crown' && !!lab) } } };
  vm.createContext(ctx);
  ['uiTargetOf', 'dbTargetOf', '_normDentSvc', 'isProtectedTreatment', 'isRootPostDefault', '_normRootPost', 'isSpacerTreatment', '_arNorm', 'effTileOk', 'suggestTargetFromName', '_matApplies'].forEach(n => { vm.runInContext(cutFn(TR, n), ctx); });
  const grab = (name) => { const i = TR.indexOf('var ' + name + ' = ['), j = TR.indexOf('];', i); return TR.slice(i, j + 2); };
  vm.runInContext(grab('TX_NAME_RULES') + grab('EFF_TARGETS') + "var ROOT_POST_KEYS = {};", ctx);
  ctx.window.__m287T = true;
  const uiT = vm.runInContext("[uiTargetOf({ target_part: 'crown', resto_kind: 'inlay' }), uiTargetOf({ target_part: 'crown', resto_kind: 'onlay' }), uiTargetOf({ target_part: 'crown', resto_kind: '' }), uiTargetOf({ target_part: 'crown_full', resto_kind: 'onlay' })].join()", ctx);
  const dbT = vm.runInContext("JSON.stringify(dbTargetOf('inlay')) + '|' + JSON.stringify(dbTargetOf('onlay')) + '|' + JSON.stringify(dbTargetOf('crown'))", ctx);
  r.tileRoundTrip = uiT === 'inlay,onlay,crown,crown_full'
    && dbT === '{"target_part":"crown","denture_svc":null,"resto_kind":"inlay"}|{"target_part":"crown","denture_svc":null,"resto_kind":"onlay"}|{"target_part":"crown","denture_svc":null}';
  r.tileMarkup = /<div class="target-opt" data-target="inlay" data-m287 style="display:none;">/.test(TR) && /<div class="target-opt" data-target="onlay" data-m287 style="display:none;">/.test(TR)
    && /<div class="target-title">Inlay \(داخل التاج\)<\/div>/.test(TR) && /<div class="target-title">Onlay \(مع تغطية حدبة\)<\/div>/.test(TR)
    && vm.runInContext("[effTileOk('inlay'), effTileOk('onlay')].join()", ctx) === 'true,true' && (ctx.window.__m287T = false, vm.runInContext("[effTileOk('inlay'), effTileOk('onlay')].join()", ctx) === 'false,false');
  ctx.window.__m287T = true;
  const prot = vm.runInContext("[isProtectedTreatment({ treatment_key: 'inlay', resto_kind: 'inlay', target_part: 'crown' }), isProtectedTreatment({ treatment_key: 'onlay', resto_kind: 'onlay', target_part: 'crown' }),"
    + " isProtectedTreatment({ treatment_key: 'custom_1', resto_kind: 'onlay', target_part: 'crown' }), isProtectedTreatment({ treatment_key: 'onlay', resto_kind: 'inlay', target_part: 'crown' })].join()", ctx);
  r.catalogProtected = prot === 'true,true,false,false';
  r.suggestFromName = vm.runInContext("[suggestTargetFromName('Inlay سيراميك'), suggestTargetFromName('إنلاي زركون'), suggestTargetFromName('أونلاي e.max'), suggestTargetFromName('Onlay'), suggestTargetFromName('حشوة كومبوزيت'), suggestTargetFromName('تاج زركون'), suggestTargetFromName('فينير')].join()", ctx)
    === 'inlay,inlay,onlay,onlay,crown,crown_full,veneer';
  r.materialForLab = vm.runInContext("[_matApplies('inlay', true), _matApplies('onlay', true), _matApplies('onlay', false)].join()", ctx) === 'true,true,false';
  const cat = TR.match(/\{ treatment_key:'(?:in|on)lay',[^\n]*\}/g) || [];
  r.catalogRows = cat.length === 2 && cat.every(x => /needs_lab:true, target_part:'crown', category:'restorative'/.test(x) && /dentition_scope:'permanent'/.test(x) && /material:'emax'/.test(x) && /price:0,/.test(x))
    && /resto_kind:'inlay' \}/.test(cat[0]) && /resto_kind:'onlay' \}/.test(cat[1]) && /sort_order:51,/.test(cat[0]) && /sort_order:52,/.test(cat[1]);
  r.migrationWired = /'migrations\/289_inlay_onlay\.sql',/.test(F['scripts/db-bootstrap.py'])
    && /"resto_kind" = ANY \(ARRAY\['veneer'::"text", 'inlay'::"text", 'onlay'::"text"\]\)/.test(F['db/schema.sql'])
    && /ARRAY\['veneer'::text, 'inlay'::text, 'onlay'::text\]/.test(F['migrations/289_inlay_onlay.sql'])
    && /prove-inlay-onlay\.js" --self-test/.test(F['scripts/validate.sh']) && /inlay-onlay-db\/run\.sh" --self-test/.test(F['scripts/validate.sh']);

  /* ⑦ الإنجليزية */
  const t = engine(F);
  r.english = t('🦷 الـ Inlay والـ Onlay للضواحك والأرحاء الدائمة فقط') === '🦷 Inlays and onlays are for permanent premolars and molars only'
    && t('الـ Inlay والـ Onlay للضواحك والأرحاء الدائمة فقط') === 'Inlays and onlays are for permanent premolars and molars only'
    && t('🦷 الـ Onlay يغطي حدبة واحدة على الأقل (دهليزي أو لساني)') === '🦷 An onlay covers at least one cusp (buccal or lingual)'
    && t('Inlay (حشوة مخبرية داخلية)') === 'Inlay (lab filling within the tooth)' && t('Onlay (حشوة مخبرية مغطية)') === 'Onlay (lab filling over a cusp)'
    && t('Inlay (داخل التاج)') === 'Inlay (within the crown)' && t('Onlay (مع تغطية حدبة)') === 'Onlay (covers a cusp)';
  return r;
}

(async () => {
  const res = await measure(await boot(LIVE, 'live'), LIVE);
  const keys = Object.keys(res), bad = keys.filter(k => !res[k]);
  if (bad.length || process.argv.indexOf('--verbose') > -1) keys.forEach(k => console.log((res[k] ? '  ✓ ' : '  ✗ ') + k));
  if (bad.length) { console.log(`prove-inlay-onlay ❌ ${keys.length - bad.length}/${keys.length}`); process.exit(1); }
  if (process.argv.indexOf('--self-test') < 0) { console.log(`prove-inlay-onlay ✅ ${keys.length} توكيداً`); return; }
  const MUT = [
    ['tag-on-any-target', 'pp-dental.js', "function restoKindOf(t){ var k = t && t.resto_kind; return ((k === 'inlay' || k === 'onlay') && (t.target_part || 'crown') === 'crown') ? k : ''; }", "function restoKindOf(t){ var k = t && t.resto_kind; return (k === 'inlay' || k === 'onlay') ? k : ''; }"],
    ['front-teeth-allowed', 'pp-dental.js', "  return q >= 1 && q <= 4 && p >= 4 && p <= 8;", "  return q >= 1 && q <= 4 && p >= 1 && p <= 8;"],
    ['modal-offers-everywhere', 'pp-dental.js', "    if (inlayOnlayRefusal(n, t)) return false;", "    if (false) return false;"],
    ['wrong-functional-cusp', 'pp-dental.js', "return (q === 1 || q === 2) ? 'L' : 'B'; }", "return (q === 1 || q === 2) ? 'B' : 'L'; }"],
    ['cusp-never-added', 'pp-dental.js', "  if (!/^[MODBLV]+$/.test(code) || /[BL]/.test(code)) return code;", "  return code;"],
    ['cusp-added-twice', 'pp-dental.js', "  if (!/^[MODBLV]+$/.test(code) || /[BL]/.test(code)) return code;", "  if (!/^[MODBLV]+$/.test(code)) return code;"],
    ['special-codes-touched', 'pp-dental.js', "  if (!/^[MODBLV]+$/.test(code) || /[BL]/.test(code)) return code;", "  if (/[BL]/.test(code)) return code;"],
    ['no-lab-frame', 'pp-dental.js', "      if (!useColor || !isLabSurfaceKey(tk) || txStatusOf(sm, fillKey) === 'planned') return '';", "      return '';"],
    ['frame-when-planned', 'pp-dental.js', "      if (!useColor || !isLabSurfaceKey(tk) || txStatusOf(sm, fillKey) === 'planned') return '';", "      if (!useColor || !isLabSurfaceKey(tk)) return '';"],
    ['frame-over-fill', 'pp-dental.js', "  svg += overlayRect(s.O, true, 'u') + overlayRect(s.B, false, 'u') + overlayRect(s.L, false, 'u') + overlayRect(s.left, false, 'u') + overlayRect(s.right, false, 'u');   /* M289 */\n", ""],
    ['chairside-framed', 'pp-dental.js', "  return isInlayOnlayTreatment(t) || t.needs_lab === true;", "  return true;"],
    ['veneer-framed', 'pp-dental.js', "  if (!t || (t.target_part || 'crown') !== 'crown' || isVeneerTreatment(t)) return false;", "  if (!t || (t.target_part || 'crown') !== 'crown') return false;"],
    ['lab-not-solid', 'pp-dental.js', "      if (isLabSurfaceKey(tk) && txStatusOf(sm, fillKey) === 'completed') _sp.fo = 1;   /* M289: المخبريُّ المنجز صلب */", ""],
    ['facial-cusp-patch', 'pp-dental.js', "        if (isOnlayKey(tk)) {   /* M289", "        if (false) {   /* M289"],
    ['occlusal-cusp-central', 'pp-dental.js', "    if(!ant&&(key==='B'||key==='L')&&isOnlayKey(tk)){rx=b.x0-OS;rw=(b.x1-b.x0)+2*OS;}", ""],
    ['occlusal-no-frame', 'pp-dental.js', "  _regMode='u'; bands(); _regMode='';", "  _regMode='';"],
    ['occlusal-not-solid', 'pp-dental.js', "if(_lab&&_st==='completed')_p.fo=1;", ""],
    ['pick-no-cusp', 'pp-dental.js', "      var _onC = onlaySurfaceCode(currentTooth, currentSurface);", "      var _onC = currentSurface;"],
    ['chips-not-synced', 'pp-dental.js', "        if (currentSurfaces.length) { currentSurfaces = _onC.split(''); renderSurfaceChips(); }", ""],
    ['pick-no-refusal', 'pp-dental.js', "    if (_ioRef) { showToast('🦷 ' + _ioRef); return; }", ""],
    ['last-cusp-removable', 'pp-dental.js', "    if ((surf === 'B' || surf === 'L') && isOnlayKey(pendingToothStatus)", "    if (false"],
    ['chips-stay-in-step1', 'pp-dental.js', "window.__onlayPick = true; _onPick = true; toothChipsPlace(true); renderSurfaceChips();", "_onPick = true;"],
    ['chips-never-home', 'pp-dental.js', "  if (window.__onlayPick === true) { window.__onlayPick = false; if (!toothEntryMode) toothChipsPlace(false); }", ""],
    ['title-stale', 'pp-dental.js', "|| currentSurface === VENEER_SURFACE || _onPick) updateToothModalAreaTitle();", "|| currentSurface === VENEER_SURFACE) updateToothModalAreaTitle();"],
    ['batch-no-cusp', 'pp-modules.js', "(_onB ? onlaySurfaceCode(n, buildCompositeCode(g2.letters)) : buildCompositeCode(g2.letters))", "buildCompositeCode(g2.letters)"],
    ['batch-allows-front', 'pp-modules.js', "  var _ioRf = (typeof inlayOnlayRefusal === 'function') ? inlayOnlayRefusal(n, t) : ''; if (_ioRf) return { ok: false, msg: _ioRf };", ""],
    ['exam-allows-front', 'pp-modules.js', "  var _ioRe = (typeof inlayOnlayRefusal === 'function') ? inlayOnlayRefusal(n, t) : ''; if (_ioRe) return { ok: false, msg: '🦷 ' + _ioRe };", ""],
    ['exam-no-cusp', 'pp-modules.js', "  if (typeof isOnlayKey === 'function' && isOnlayKey(examSelectedKey)) s = onlaySurfaceCode(n, s);", ""],
    ['batch-save-no-cusp', 'pp-dental.js', "    if (isOnlayKey(pendingToothStatus)) _bSel = _bSel.map(function(u){ return { n: u.n, s: onlaySurfaceCode(u.n, u.s) }; });\n", ""],
    ['loader-drops-tags', 'pp-core.js', "(t.resto_kind === 'veneer' || t.resto_kind === 'inlay' || t.resto_kind === 'onlay') ? t.resto_kind : '',", "t.resto_kind === 'veneer' ? 'veneer' : '',"],
    ['tile-saves-plain-crown', 'treatments.html', "  if (ui === 'inlay' || ui === 'onlay') return { target_part: 'crown', denture_svc: null, resto_kind: ui };", ""],
    ['tile-not-shown', 'treatments.html', "  if (tp === 'crown' && t && (t.resto_kind === 'inlay' || t.resto_kind === 'onlay')) return t.resto_kind;", ""],
    ['tiles-always-on', 'treatments.html', "  if (ui === 'veneer' || ui === 'inlay' || ui === 'onlay') return !!window.__m287T;", "  if (ui === 'veneer') return !!window.__m287T;"],
    ['catalog-deletable', 'treatments.html', "  if ((key === 'inlay' || key === 'onlay') && t.resto_kind === key && tp === 'crown') return true;", ""],
    ['suggest-as-filling', 'treatments.html', "  [/اونلاي|اوفرلاي|onlay|overlay/, 'onlay'],", ""],
    ['suggest-inlay-as-filling', 'treatments.html', "  [/انلاي|inlay/, 'inlay'],", ""],
    ['no-material', 'treatments.html', "window.SyMaterial.applies((ui === 'veneer' || ui === 'inlay' || ui === 'onlay') ? 'crown' : ui, needsLab)", "window.SyMaterial.applies(ui === 'veneer' ? 'crown' : ui, needsLab)"],
    ['catalog-untagged', 'treatments.html', "material:'emax', resto_kind:'onlay' }", "material:'emax' }"],
    ['catalog-chairside', 'treatments.html', "{ treatment_key:'inlay', name:'Inlay (حشوة مخبرية داخلية)', label:'د', fill:'#0d9488', stroke:'#115e59', price:0, builtin:false, needs_lab:true,", "{ treatment_key:'inlay', name:'Inlay (حشوة مخبرية داخلية)', label:'د', fill:'#0d9488', stroke:'#115e59', price:0, builtin:false, needs_lab:false,"],
    ['en-refusal-arabic', 'i18n-en.js', "    'الـ Inlay والـ Onlay للضواحك والأرحاء الدائمة فقط': 'Inlays and onlays are for permanent premolars and molars only',\n", ""],
    ['en-cusp-arabic', 'i18n-en.js', "    '🦷 الـ Onlay يغطي حدبة واحدة على الأقل (دهليزي أو لساني)': '🦷 An onlay covers at least one cusp (buccal or lingual)',\n", ""],
    ['not-in-the-gate', 'scripts/validate.sh', 'prove-inlay-onlay.js" --self-test', 'prove-inlay-onlay.js" --x']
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
  console.log(`prove-inlay-onlay ${bites === MUT.length ? '✅' : '❌'} ${keys.length} توكيداً · ${bites}/${MUT.length} طفرات تعضّ`);
  if (bites !== MUT.length) process.exit(1);
})().catch(e => { console.error('prove-inlay-onlay ❌', e); process.exit(1); });
