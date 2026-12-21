#!/usr/bin/env node
/* v831 (M233) — مثبتُ «وتد الجذر: فايبر · برغي» (قرار المالك 29 ت٢ 2026 بعد مراجعة Open Dental · CareStack · Denticon · SoftDent
   والبروتوتايب الذي جرّبه):
   • الوتدُ علاجُ جذرٍ موسومٌ بـtreatments.root_post، وصفُّه على المخطط مستقل عن صفّ القناة (P1/P2/P3 ومركّباتها) — لا يدوس
     المعالجة اللبية، وإزالتُه لا تمسّها · يُرسم داخل الجذر بشكله (فايبر أملس أعمق · برغي مسنَّن أقصر برأس) والحالةُ بالشكل (v595)
   • النافذةُ تتكلّم بالجذور والتحويلُ إلى P عند الكتابة بكل مسار (الحفظ · حفظ+مخبر · الدفعة · الفحص الأولي)
   • وتدا الكتالوج محميّان و«يطبَّق على» مقفول؛ النسخُ حرّة · بلا الوسم (قبل الهجرة) السلوكُ القديم حرفياً
   • الهجرة: عمودٌ + قيد · سطوحُ P بالقيدين · الدالةُ M208 حرفياً + صفٌّ واحد
   يحمّل عُدّةَ dom-smoke الحقيقية بـjsdom ويشغّل الدوال الحيّة، ثم --self-test: كلُّ طفرةٍ يجب أن تُحمرّ توكيداً (#342). */
const fs = require('fs'), path = require('path'), cp = require('child_process'), vm = require('vm');
const ROOT = path.resolve(__dirname, '..');
let jsdomOk = true; try { require.resolve('jsdom'); } catch (e) { jsdomOk = false; }
if (!jsdomOk) { console.warn('⚠️  jsdom غائبة — تخطّي مثبت وتد الجذر (npm install jsdom --no-save)'); process.exit(0); }
const { JSDOM, VirtualConsole } = require('jsdom');
cp.execFileSync('node', [path.join(__dirname, 'dom-smoke', 'build-harness.js')], { stdio: 'ignore' });
const HARNESS = fs.readFileSync(path.join(__dirname, 'dom-smoke', '.out', 'harness.html'), 'utf8');
const FILES = ['pp-dental.js', 'pp-modules.js', 'pp-clinical.js', 'pp-core.js', 'treatments.html', 'i18n-en.js', 'theme.js', 'patient-profile.css',
  'migrations/233_root_posts.sql', 'migrations/234_legacy_posts_to_post_surfaces.sql', 'migrations/208_denture_services.sql', 'migrations/226_supernumerary_tooth.sql', 'scripts/db-bootstrap.py', 'scripts/check-catalog-parity.js', 'scripts/check-mirrors.js', 'scripts/validate.sh'];
const LIVE = {}; FILES.forEach(f => { LIVE[f] = fs.readFileSync(path.join(ROOT, f), 'utf8'); });
const FIB = 'custom_1783255139568', SCR = 'post-screw', RCT = 'rct_t';

function boot(F, label) {
  const out = path.join(__dirname, 'dom-smoke', '.out');
  const swap = {};
  ['pp-dental.js', 'pp-modules.js', 'pp-clinical.js', 'pp-core.js'].forEach(f => { const t = path.join(out, f.replace('.js', '') + '.posts-' + label + '.js'); fs.writeFileSync(t, F[f]); swap[f] = t; });
  let html = HARNESS;
  Object.keys(swap).forEach(f => { html = html.split('file://' + ROOT + '/' + f).join('file://' + swap[f]); });
  html = html.replace(/<link rel="stylesheet"[^>]*>/g, '')
    .replace(/<script src="file:\/\/([^"]+)"><\/script>/g, (m, f) => '<script>' + fs.readFileSync(f, 'utf8').replace(/<\/script/gi, '<\\/script') + '</script>');
  const vc = new VirtualConsole(); vc.on('jsdomError', () => {});
  const dom = new JSDOM(html, { runScripts: 'dangerously', pretendToBeVisual: true, virtualConsole: vc, url: 'http://localhost/' });
  return new Promise(res => dom.window.addEventListener('load', () => setTimeout(() => res(dom.window), 50)));
}
const T = (key, name, fill, stroke, extra) => Object.assign({ treatment_key: key, id: key, name, label: name, fill, stroke, price: 1000, target_part: 'root', category: 'endodontics', is_active: true, is_favorite: true,
  needs_lab: false, post_extraction: false, dentition_scope: 'all', accepts_units: false, currency: 'SYP', price_overrides: {}, default_note: '', completion_note: '', layman_name: '' }, extra || {});

/* المحرّك الإنجليزي الحقيقي (theme.js + i18n-en.js) على بطاقة المريض */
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
  w.TREATMENTS.push(T(RCT, 'لبية', '#a78bfa', '#6d28d9'));
  w.TREATMENTS.push(T(FIB, 'وتد فايبر', '#999999', '#6b6b6b', { root_post: 'fiber' }));
  w.TREATMENTS.push(T(SCR, 'وتد برغي', '#e0b23a', '#8a6914', { root_post: 'screw' }));
  w.TREATMENTS.push(T('post_bad', 'وتد بوسمٍ مجهول', '#123456', '#654321', { root_post: 'gold' }));
  const set = (m) => { w.teethMap = m; const t = w.rebuildToothMaps(); w.T_FILL = t.fill; w.T_STROKE = t.stroke; w.T_LABEL = t.label; };
  const tooth = (n, up) => P(w.buildTooth(n, w.chartFilterSM(w.teethMap[String(n)] || {}), up));
  const posts = (d, k) => Array.from(d.querySelectorAll('path.tx-post' + (k ? '-' + k : '')));
  const canals = (d) => Array.from(d.querySelectorAll('path')).filter(p => p.getAttribute('fill') === '#a78bfa' || /^url\(#p[cu]/.test(p.getAttribute('fill') || ''));
  /* v833: علاجٌ يشمل كل الجذور شكلٌ واحد (الحجرة + قنواتها) — عددُ القنوات = أجزاءُ المسار عدا الحجرة */
  const canalN = (d) => canals(d).reduce((n, p) => n + (p.classList.contains('tx-pulp') ? (p.getAttribute('d').match(/Z/g) || []).length - 1 : 1), 0);
  const ys = (p) => (p.getAttribute('d').match(/-?\d+(?:\.\d+)? (-?\d+(?:\.\d+)?)/g) || []).map(x => parseFloat(x.split(' ')[1]));
  const xs = (p) => (p.getAttribute('d').match(/(-?\d+(?:\.\d+)?) -?\d+(?:\.\d+)?/g) || []).map(x => parseFloat(x.split(' ')[0]));

  /* ① الرموز والمساعدات */
  r.codes = w.isPostCode('P1') && w.isPostCode('P1P3') && w.isPostCode('P1P2P3') && !w.isPostCode('P4') && !w.isPostCode('R1') && !w.isPostCode('') && !w.isPostCode(null)
    && w.isCompositePostCode('P2P3') && !w.isCompositePostCode('P2') && w.postCodeParts('P1P3').join() === 'P1,P3'
    && w.rootToPost('R1R2R3') === 'P1P2P3' && w.postToRoot('P1P3') === 'R1R3' && !w.isRootCode('P1') && !w.isCompositeSurfaceCode('P1P2');
  r.kinds = w.postKindOf(FIB) === 'fiber' && w.postKindOf(SCR) === 'screw' && w.postKindOf(RCT) === null && w.postKindOf('post_bad') === null && w.postKindOf('nope') === null && !w.isPostTreatmentKey(null);
  r.storeSurface = w.postStoreSurface(FIB, 'R1R2') === 'P1P2' && w.postStoreSurface(SCR, 'R3') === 'P3' && w.postStoreSurface(RCT, 'R1') === 'R1' && w.postStoreSurface(FIB, 'O') === 'O'
    && w.postStoreSurface(FIB, 'WHOLE') === 'WHOLE' && w.postStoreSurface('post_bad', 'R1') === 'R1';
  r.defaultRoot = w.postDefaultRoot(16) === 'R3' && w.postDefaultRoot(27) === 'R3' && w.postDefaultRoot(36) === 'R2' && w.postDefaultRoot(46) === 'R2' && w.postDefaultRoot(14) === 'R2'
    && w.postDefaultRoot(11) === 'R1' && w.postDefaultRoot(15) === 'R1' && w.postDefaultRoot(44) === 'R1';
  r.labels = w.surfLabelFor('P2', 36) === w.surfLabelFor('R2', 36) && w.rootAreaLabelFor('P1P2', 36) === 'كل الجذور' && w.rootLabelFor('P3', 16) === w.rootLabelFor('R3', 16)
    && w.rootAreaLabelFor('P1P3', 16) === w.rootAreaLabelFor('R1R3', 16) && w.surfLabelFor('R1', 11) === 'الجذر';

  /* ② الرسم: وتدٌ فوق القناة، بشكله */
  set({ '11': { R1: RCT, P1: FIB, __status: { R1: 'completed', P1: 'completed' } }, '21': { R1: RCT, P1: SCR, __status: { R1: 'completed', P1: 'completed' } } });
  const f11 = tooth(11, true), f21 = tooth(21, true), a11 = w.toothAnatomy(11).roots[0];
  const pf = posts(f11, 'fiber')[0], ps = posts(f21, 'screw')[0];
  r.fiberDrawnOverCanal = posts(f11).length === 1 && !!pf && canals(f11).length === 1 && pf.getAttribute('fill') === '#999999' && pf.getAttribute('pointer-events') === 'none';
  r.screwDrawnOverCanal = posts(f21).length === 1 && !!ps && canals(f21).length === 1 && ps.getAttribute('fill') === '#e0b23a';
  r.fiberDeeperThanScrew = !!pf && !!ps && Math.max.apply(null, ys(pf)) > Math.max.apply(null, ys(ps)) + 8;
  r.leavesApicalThird = !!pf && Math.max.apply(null, ys(pf)) < a11.canalTop + (a11.canalBot - a11.canalTop) * 0.72 && Math.max.apply(null, ys(pf)) > a11.canalTop + (a11.canalBot - a11.canalTop) * 0.5;
  r.entersCrown = !!pf && !!ps && Math.min.apply(null, ys(pf)) < a11.canalTop - 6 && Math.min.apply(null, ys(ps)) < a11.canalTop - 6;
  r.screwHasHeadAndThreads = !!ps && (Math.max.apply(null, xs(ps)) - Math.min.apply(null, xs(ps))) > (Math.max.apply(null, xs(pf)) - Math.min.apply(null, xs(pf))) * 1.5 && ys(ps).length > ys(pf).length + 8;
  r.drawnBeforeCrownWash = (function () { const h = w.buildTooth(11, { R1: RCT, P1: FIB, CROWN_FULL: 'crown', __status: { R1: 'completed', P1: 'completed', CROWN_FULL: 'completed' } }, true);
    return h.indexOf('tx-post-fiber') > -1 && h.indexOf('tx-post-fiber') < h.lastIndexOf('fill="#fb923c"') && h.indexOf('tx-post-fiber') > h.indexOf('class="root-part"'); })();
  /* الحالةُ بالشكل */
  const stOf = (st) => { set({ '11': { R1: RCT, P1: FIB, __status: { R1: 'completed', P1: st } } }); const d = tooth(11, true); return { d, p: posts(d, 'fiber')[0] }; };
  const pl = stOf('planned'), eo = stOf('existing_other'), ec = stOf('existing_current'), rf = stOf('referred'), cm = stOf('completed');
  r.plannedHatched = !!pl.p && /^url\(#pp/.test(pl.p.getAttribute('fill')) && !!pl.d.querySelector('pattern#' + pl.p.getAttribute('fill').slice(5, -1)) && pl.p.getAttribute('stroke') === '#6b6b6b' && !pl.p.getAttribute('stroke-dasharray');
  r.existingOtherDashed = !!eo.p && eo.p.getAttribute('stroke-dasharray') === '2.2 2' && +eo.p.getAttribute('fill-opacity') < 0.5;
  r.existingCurrentLighter = !!ec.p && +ec.p.getAttribute('fill-opacity') > 0.5 && +ec.p.getAttribute('fill-opacity') < 0.8 && !ec.p.getAttribute('stroke-dasharray') && !!ec.p.getAttribute('stroke');
  r.referredDotted = !!rf.p && rf.p.getAttribute('stroke-dasharray') === '1.6 2.4' && +rf.p.getAttribute('fill-opacity') < 0.2;
  r.completedSolid = !!cm.p && cm.p.getAttribute('fill-opacity') === '0.96' && !cm.p.getAttribute('stroke-dasharray') && !/^url/.test(cm.p.getAttribute('fill'));
  /* لكل جذرٍ وتدُه · المفردُ يفوز على المركّب */
  set({ '16': { R1R2R3: RCT, P3: FIB, __status: { R1R2R3: 'completed', P3: 'completed' } }, '26': { R1R2R3: RCT, P1P3: FIB, __status: { R1R2R3: 'completed', P1P3: 'planned' } },
        '36': { R1R2: RCT, P1P2: FIB, P1: SCR, __status: { R1R2: 'completed', P1P2: 'completed', P1: 'planned' } } });
  const f16 = tooth(16, true), f26 = tooth(26, true), f36 = tooth(36, false), r16 = w.toothAnatomy(16).roots;
  const near = (p, root) => Math.abs((Math.min.apply(null, xs(p)) + Math.max.apply(null, xs(p))) / 2 - (root.canalTopCx + root.canalApexCx) / 2) < 9;
  r.onePostOnItsRoot = posts(f16).length === 1 && canalN(f16) === 3 && near(posts(f16)[0], r16.filter(x => x.key === 'R3')[0]);
  r.compositeDrawsEachRoot = posts(f26, 'fiber').length === 2 && posts(f26).every(p => /^url\(#pp/.test(p.getAttribute('fill')));
  r.singleRowWins = posts(f36, 'screw').length === 1 && posts(f36, 'fiber').length === 1 && /^url\(#pp/.test(posts(f36, 'screw')[0].getAttribute('fill')) && !/^url/.test(posts(f36, 'fiber')[0].getAttribute('fill'));
  /* صفُّ ما قبل الهجرة (وتدٌ على R): يُرسم وتداً، لا قناةً ولا طلاءَ جذر */
  set({ '46': { R1R2: FIB, __status: { R1R2: 'completed' } }, '45': { R1: SCR, __status: { R1: 'planned' } } });
  const f46 = tooth(46, false), f45 = tooth(45, false);
  r.legacyRowDrawnAsPost = posts(f46, 'fiber').length === 2 && canals(f46).length === 0 && Array.from(f46.querySelectorAll('path.root-part')).every(p => p.getAttribute('fill') === 'url(#rgS)')
    && posts(f45, 'screw').length === 1 && !Array.from(f45.querySelectorAll('path')).some(p => /^url\(#p[cu]/.test(p.getAttribute('fill') || ''))
    && f46.querySelectorAll('.tx-pulp').length === 0 && f45.querySelectorAll('.tx-pulp').length === 0;   /* v833: ولا حجرةَ لبٍّ — الوتدُ ليس علاجَ قناة */
  /* v834: وتدٌ قديم على جذرين + معالجةٌ على كل الجذور — بأي ترتيبٍ للصفوف: القنواتُ كلُّها والحجرة تحت الوتدين، وحالتُها حالةُ صفّها */
  const pulpParts = d => { const p = d.querySelector('path.tx-pulp'); return p ? (p.getAttribute('d').match(/Z/g) || []).length : 0; };
  const lgA = P(w.buildTooth(27, { R1R2: FIB, R1R2R3: RCT, __status: { R1R2: 'completed', R1R2R3: 'planned' } }, true));
  const lgB = P(w.buildTooth(27, { R1R2R3: RCT, R1R2: FIB, __status: { R1R2R3: 'planned', R1R2: 'completed' } }, true));
  const lgC = P(w.buildTooth(28, { R1R2: FIB, R2: FIB, R2R3: RCT, __status: { R1R2: 'completed', R2: 'completed', R2R3: 'existing_other' } }, true));
  r.legacyPostKeepsCanalsUnder = [lgA, lgB].every(d => pulpParts(d) === 4 && /^url\(#pug27\)$/.test(d.querySelector('path.tx-pulp').getAttribute('fill')) && posts(d, 'fiber').length === 2)
    && !lgC.querySelector('.tx-pulp') && canals(lgC).length === 2 && canals(lgC).every(p => p.getAttribute('stroke-dasharray') === '2.2 2') && posts(lgC, 'fiber').length === 2;
  /* وسمٌ مجهول = علاجُ جذرٍ عادي (قناة) */
  set({ '11': { R1: 'post_bad', __status: { R1: 'completed' } } });
  r.unknownTagIsPlainRoot = posts(tooth(11, true)).length === 0 && Array.from(tooth(11, true).querySelectorAll('path')).some(p => p.getAttribute('fill') === '#123456');
  /* التلميح · الدليل · المنظر الإطباقي بلا وتد (الجذور لا تُرى من الأعلى) */
  set({ '36': { R1R2: RCT, P2: FIB, __status: { R1R2: 'completed', P2: 'planned' } } });
  const h36 = w.buildTooth(36, w.teethMap['36'], false), tip = h36.slice(h36.indexOf('class="tooth-tip"'));
  r.tipRow = tip.indexOf('<b>' + w.rootLabelFor('R2', 36) + ':</b> وتد فايبر') > -1 && tip.indexOf('مخطط') > -1 && (tip.match(/وتد فايبر/g) || []).length === 1 && (tip.match(/لبية/g) || []).length === 2;
  r.occlusalHasNoPost = w.buildOcclusalTooth(36, w.teethMap['36'], false).indexOf('tx-post') === -1;
  w.renderLegend();
  r.legendIcons = doc.querySelectorAll('#chartLegend svg.tx-post-ico').length === 2 && doc.querySelectorAll('#chartLegend svg.tx-post-ico path.tx-post-screw').length === 1;

  /* ③ مسارُ الحفظ الحقيقي بنافذة السن: يُكتب على P والقناةُ تبقى */
  w.eval("function sortByDateDesc(a){return a;} function reallocatePatientFunds(){return Promise.resolve();} function fmt(n){return String(n);} function _rowLbl(){return '';} function _rowCur(){return 'SYP';}"
    + "function computeSessionPaid(){return 0;} function fuChildren(){return [];} function fuDeleteNote(){return '';} function numDate(v){return String(v||'');} function sortSessions(){} function curLblOf(){return '';}"
    + "window.SyDentCurBag={lblOf:function(){return '';}}; window.__confirms=[]; window.SyDialog={confirm:function(o){window.__confirms.push(String(o&&o.message||''));return Promise.resolve(true);},alert:function(){return Promise.resolve();},choose:function(){return Promise.resolve(0);}};"
    + "function delSession(id){sessions=sessions.filter(function(x){return x.id!==id;});return Promise.resolve();}");
  /* قاعدةٌ وهمية تلتقط شروطَ الحذف والتحديث أيضاً (عُدّةُ dom-smoke تنسخ السجلَّ لحظةَ النداء، قبل أن تُضاف .eq) */
  w.eval("(function(){ function q(table){ var st={table:table,op:null,payload:null,eq:{}};"
    + "var api={ upsert:function(row){ st.op='upsert'; st.payload=JSON.parse(JSON.stringify(row)); window.__WRITES.push(st); return Promise.resolve({data:[row],error:null}); },"
    + "insert:function(row){ st.op='insert'; st.payload=JSON.parse(JSON.stringify(row)); window.__WRITES.push(st); return { select:function(){ return { single:function(){ return Promise.resolve({data:Object.assign({id:'sess-'+window.__WRITES.length},row),error:null}); } }; } }; },"
    + "delete:function(){ st.op='delete'; window.__WRITES.push(st); return api; }, update:function(p){ st.op='update'; st.payload=p; window.__WRITES.push(st); return api; },"
    + "select:function(){ return api; }, eq:function(k,v){ st.eq[k]=v; return api; }, neq:function(){ return api; }, in:function(){ return api; }, is:function(){ return api; }, order:function(){ return api; }, limit:function(){ return api; },"
    + "single:function(){ return Promise.resolve({data:null,error:null}); }, maybeSingle:function(){ return Promise.resolve({data:null,error:null}); }, not:function(){ return api; }, or:function(){ return api; },"
    + "then:function(res){ return Promise.resolve({data:[],error:null}).then(res); } }; return api; } window.sb={ from:q, rpc:function(){ return Promise.resolve({data:null,error:null}); } }; })();");
  const wr = (tbl) => w.__WRITES.filter(x => x.table === tbl);
  set({ '26': { R1R2R3: RCT, __status: { R1R2R3: 'completed' } } }); w.sessions.length = 0; w.__WRITES.length = 0;
  await w.openToothModal(26, 'R1');
  const offered = Array.from(doc.querySelectorAll('#toothOptsContainer .topt')).map(b => b.textContent);
  w.pickToothTreatment(FIB, 'وتد فايبر');
  r.pickStartsOnClickedRoot = w.eval('currentSurface') === 'R1' && w.eval('currentRootParts.join()') === 'R1' && w.__postPick === true
    && !!doc.querySelector('#toothStep2AreaSlot #toothSurfaceChips') && /الجذر الذي يحمل الوتد/.test(doc.getElementById('toothSurfaceChipsLabel').textContent)
    && doc.querySelectorAll('#toothSurfaceChipsRow button').length === 4 && offered.some(x => /وتد فايبر/.test(x)) && offered.some(x => /وتد برغي/.test(x));
  w.toggleRootChip('R3');
  r.chipsAddRootAndRetitle = w.eval('currentSurface') === 'R1R3' && /الحنكي/.test(doc.getElementById('toothStep2Title').textContent) && /الحنكي/.test(doc.getElementById('toothModalTitle').textContent);
  w.pickStatus('planned');
  doc.getElementById('toothDate').value = '2026-11-29'; doc.getElementById('toothCost').value = '1000';
  await w.saveToothTreatment();
  const up = wr('teeth_status').filter(x => x.op === 'upsert'), ins = wr('ledger_sessions').filter(x => x.op === 'insert');
  r.saveWritesPostSurface = up.length === 1 && up[0].payload.surface === 'P1P3' && up[0].payload.treatment_key === FIB && up[0].payload.status === 'planned'
    && wr('teeth_status').filter(x => x.op === 'delete').length === 0 && w.teethMap['26'].R1R2R3 === RCT && w.teethMap['26'].P1P3 === FIB && w.teethMap['26'].__status.P1P3 === 'planned' && !w.teethMap['26'].R1R3;
  r.sessionCarriesPostSurface = ins.length === 1 && ins[0].payload.surface === 'P1P3' && ins[0].payload.treatment_key === FIB && /الجذر الدهليزي الإنسي \+ الجذر الحنكي/.test(ins[0].payload.description || '');
  /* مركّبٌ جديد يضمّ أوتادَ جذوره — ولا يمسّ صفوفَ القنوات */
  w.__WRITES.length = 0; w.teethMap['26'].P1 = SCR; w.teethMap['26'].__status.P1 = 'completed'; delete w.teethMap['26'].P1P3; delete w.teethMap['26'].__status.P1P3; w.teethMap['26'].R1 = RCT;
  await w.openToothModal(26, 'R1'); w.pickToothTreatment(FIB, 'وتد فايبر'); w.selectAllRootChips(); w.pickStatus('existing_other'); await w.saveToothTreatment();
  const dels = wr('teeth_status').filter(x => x.op === 'delete').map(x => x.eq.surface);
  r.compositeSubsumesOwnFamily = dels.join() === 'P1' && wr('teeth_status').filter(x => x.op === 'upsert')[0].payload.surface === 'P1P2P3' && w.teethMap['26'].R1 === RCT && w.teethMap['26'].R1R2R3 === RCT && !w.teethMap['26'].P1
    && wr('ledger_sessions').length === 0;
  /* وتدٌ جديد فوق صفِّ وتدٍ قديم (على R) يغطّي جذورَه ⇒ القديمُ يُستبدل؛ قناةٌ على R وقديمٌ خارج الجذور يبقيان */
  set({ '46': { R1R2: FIB, __status: { R1R2: 'completed' } }, '36': { R1: FIB, R2: RCT, __status: { R1: 'completed', R2: 'completed' } } });
  await w.openToothModal(46, 'R1'); w.pickToothTreatment(SCR, 'وتد برغي'); w.selectAllRootChips(); w.pickStatus('existing_other'); w.__WRITES.length = 0; await w.saveToothTreatment();
  const lg1 = wr('teeth_status').filter(x => x.op === 'delete');
  await w.openToothModal(36, 'R2'); w.pickToothTreatment(SCR, 'وتد برغي'); w.pickStatus('existing_other'); w.__WRITES.length = 0; await w.saveToothTreatment();
  r.newPostReplacesLegacyRow = lg1.length === 1 && lg1[0].eq.surface === 'R1R2' && lg1[0].eq.treatment_key === FIB && !w.teethMap['46'].R1R2 && w.teethMap['46'].P1P2 === SCR
    && wr('teeth_status').filter(x => x.op === 'delete').length === 0 && w.teethMap['36'].R1 === FIB && w.teethMap['36'].R2 === RCT && w.teethMap['36'].P2 === SCR;
  /* v834: نقرُ جذرٍ لا يُوجَّه إلى صفّ وتدٍ قديم (بل إلى المعالجة تحته) · ورقمُ السن لا يبذر منه · والمركّبُ الجذري لا يمحوه */
  set({ '27': { R1R2: FIB, R1R2R3: RCT, __status: { R1R2: 'completed', R1R2R3: 'completed' } }, '37': { R1R2: FIB, __status: { R1R2: 'completed' } }, '17': { R1R2: FIB, __status: { R1R2: 'completed' } } });
  await w.openToothModal(27, 'R1'); const rt27 = w.eval('currentSurface'); w.closeModal('toothModal');
  w.eval('currentTooth = 17; currentSurface = "WHOLE";'); w.toothEntryArea('root'); const en17 = w.eval('currentSurface');
  await w.openToothModal(17, 'R3'); w.pickToothTreatment(RCT, 'لبية'); w.selectAllRootChips(); w.pickStatus('existing_other'); w.__WRITES.length = 0; await w.saveToothTreatment();
  const sb17 = wr('teeth_status');
  r.legacyPostNeverAsRoot = rt27 === 'R1R2R3' && en17 === 'R1R2R3'
    && sb17.filter(x => x.op === 'delete').length === 0 && sb17.filter(x => x.op === 'upsert').length === 1 && sb17.filter(x => x.op === 'upsert')[0].payload.surface === 'R1R2R3'
    && w.teethMap['17'].R1R2 === FIB && w.teethMap['17'].R1R2R3 === RCT;
  /* علاجُ جذرٍ بعد وتد: لا يرث جذرَه ولا تسميةَ شرائحه */
  set({ '16': {} }); await w.openToothModal(16, 'R2'); w.pickToothTreatment(FIB, 'وتد فايبر'); w.backToStep1();
  r.backResetsPostPick = w.__postPick === false && w.eval('currentRootParts.length') === 0 && !!doc.querySelector('#toothChipsHome #toothSurfaceChips');
  w.pickToothTreatment(RCT, 'لبية'); w.pickStatus('existing_other'); w.__WRITES.length = 0; await w.saveToothTreatment();
  r.rootCanalStaysOnRoot = wr('teeth_status').filter(x => x.op === 'upsert')[0].payload.surface === 'R2' && w.__postPick === false;
  /* مدخلٌ بلا جذرٍ منقور ⇒ الجذرُ المعتاد للوتد */
  set({ '36': { R1R2: RCT, __status: { R1R2: 'completed' } } }); await w.openToothModal(36, 'R1'); w.__ppClickedSf = null; w.pickToothTreatment(SCR, 'وتد برغي');
  r.defaultRootWhenNoneClicked = w.eval('currentSurface') === 'R2' && w.eval('currentRootParts.join()') === 'R2';
  w.closeModal('toothModal');

  /* ④ الإزالة: زرٌّ لكل وتد · صفُّه وحده · «سليم» على جذرٍ لا يحمل إلا وتداً = ذلك الوتد */
  set({ '36': { R1R2: RCT, P2: FIB, CROWN_FULL: 'crown', __status: { R1R2: 'completed', P2: 'planned', CROWN_FULL: 'completed' } }, '46': { R1R2: FIB, __status: { R1R2: 'completed' } } });
  w.sessions.length = 0; w.sessions.push({ id: 's1', tooth_num: '36', surface: 'P2', treatment_key: FIB, status: 'planned', type: 'وتد فايبر', cost: 1, date: '2026-11-29' },
    { id: 's2', tooth_num: '36', surface: 'R1R2', treatment_key: RCT, status: 'completed', type: 'لبية', cost: 1, date: '2026-11-28' });
  await w.openToothModal(36, 'O');
  const btns = Array.from(doc.querySelectorAll('#toothOptsContainer .tx-post-remove'));
  r.removeButtonPerPost = btns.length === 1 && btns[0].textContent === '🔩 إزالة «وتد فايبر» — ' + w.rootLabelFor('R2', 36) && /removePost\(36,'P2'\)/.test(btns[0].getAttribute('onclick')) && /المعالجة اللبية/.test(btns[0].getAttribute('title'));
  w.__WRITES.length = 0; w.__confirms.length = 0;
  await w.removePost(36, 'P2');
  const d1 = wr('teeth_status').filter(x => x.op === 'delete');
  r.removePostOnlyItsRow = d1.length === 1 && d1[0].eq.surface === 'P2' && d1[0].eq.treatment_key === FIB && d1[0].eq.tooth_num === '36' && w.teethMap['36'].R1R2 === RCT && w.teethMap['36'].CROWN_FULL === 'crown' && !w.teethMap['36'].P2
    && /وتد فايبر/.test(w.__confirms[0]) && /المعالجة اللبية/.test(w.__confirms[0]) && w.sessions.length === 1 && w.sessions[0].id === 's2';
  w.__WRITES.length = 0; await w.removePost(36, 'R1R2');
  r.removePostRefusesNonPost = wr('teeth_status').length === 0 && w.teethMap['36'].R1R2 === RCT;
  await w.openToothModal(46, 'O');
  const lb = Array.from(doc.querySelectorAll('#toothOptsContainer .tx-post-remove'));
  r.legacyRowHasItsButton = lb.length === 1 && /removePost\(46,'R1R2'\)/.test(lb[0].getAttribute('onclick')) && /كل الجذور/.test(lb[0].textContent);
  set({ '14': { P2: FIB, CROWN_FULL: 'crown', O: 'custom_1781292854422', __status: { P2: 'existing_other', CROWN_FULL: 'completed', O: 'completed' } } }); w.sessions.length = 0;
  await w.openToothModal(14, 'R2'); w.__WRITES.length = 0; w.__confirms.length = 0;
  await w.clearToothStatus();
  const d2 = wr('teeth_status').filter(x => x.op === 'delete');
  r.clearOnPostOnlyRootRemovesThePost = d2.length === 1 && d2[0].eq.surface === 'P2' && w.teethMap['14'].CROWN_FULL === 'crown' && w.teethMap['14'].O === 'custom_1781292854422' && !/جميع علاجات السن/.test(w.__confirms.join('|'));
  r.noJsErrors = (w.__ERRORS || []).length === 0;

  /* ⑤ بقيةُ مسارات الكتابة والتحميل (نصُّ الملفات الحيّة) */
  const D = F['pp-dental.js'], M = F['pp-modules.js'], C = F['pp-clinical.js'], CO = F['pp-core.js'];
  r.loaderKeepsTag = /root_post: \(t\.root_post === 'fiber' \|\| t\.root_post === 'screw'\) \? t\.root_post : '',/.test(CO);
  r.batchWritesPostSurface = /if \(isPostTreatmentKey\(pendingToothStatus\)\) _bSel = _bSel\.map\(function\(u\)\{ return isRootCode\(u\.s\) \? \{ n: u\.n, s: rootToPost\(u\.s\) \} : u; \}\);/.test(D)
    && D.indexOf('_bSel = _bSel.map(') < D.indexOf('var _bRows = [], _bKeys = {}, _bPlain = true;') && D.indexOf('_bSel = _bSel.map(') > D.indexOf('window.__batchApplySel = null;\n    /* v831');
  r.examStampsPostSurface = /isPostTreatmentKey\(examSelectedKey\)\) \{\n    var _epR = \(\/\^R\[123\]\$\/\.test\(clickedSurface \|\| ''\) && parseInt\(clickedSurface\.charAt\(1\), 10\) <= rootsCount\(n\)\) \? clickedSurface : postDefaultRoot\(n\);\n    s = rootToPost\(_epR\);/.test(M)
    && M.indexOf('s = rootToPost(_epR);') < M.indexOf('if (sm[s] === examSelectedKey && !isBridgeKey(examSelectedKey)');
  r.batchPickUsesUsualRoot = /isPostTreatmentKey\(batchSelectedKey\) && !\/\^R\[123\]\$\/\.test\(clickedSurface \|\| ''\)\) s = postDefaultRoot\(n\);/.test(M);
  r.labPathParity = /var _stSf = \(typeof postStoreSurface === 'function'\) \? postStoreSurface\(pendingToothStatus, currentSurface\) : currentSurface;/.test(C)
    && /tooth_num: String\(currentTooth\), surface: _stSf,\n    treatment_key: pendingToothStatus,/.test(C) && /tooth_num: String\(currentTooth\), surface: _stSf,\n      status: pendingTreatStatus,/.test(C)
    && /teethMap\[String\(currentTooth\)\]\[_stSf\] = pendingToothStatus;/.test(C) && !/surface: currentSurface,/.test(C.slice(C.indexOf('async function _saveToothAndOpenLab_inner'), C.indexOf('async function _saveToothAndOpenLab_inner') + 6000));
  r.dxCoversPostRoot = /var _rsS = isPostCode\(row\.surface\) \? postToRoot\(row\.surface\) : String\(row\.surface\);/.test(D);
  r.readOnlyRegistry = /'removeSocket', 'removePost' \/\* v831[^*]*\*\/, (?:'removeVeneer' \/\* M287[^*]*\*\/, )?'removeCondition'/.test(F['scripts/check-mirrors.js']) && /\[onclick\*="removeSocket\("\],\[onclick\*="removePost\("\],(?:\[onclick\*="removeVeneer\("\],)?\[onclick\*="removeCondition\("\]/.test(F['patient-profile.css']);   /* M287: إزالةُ الفينير بينهما */

  /* ⑥ صفحةُ العلاجات: الحماية · البلاطتان · الحفظ · الاستعادة */
  const TH = F['treatments.html'];
  let fx = null;
  try { const c = {}; vm.createContext(c);
    vm.runInContext("var ROOT_POST_KEYS = " + (TH.match(/var ROOT_POST_KEYS = (\{[^}]*\});/) || [0, '{}'])[1] + ";\n" + (TH.match(/function _normRootPost\(v\) \{[^\n]*\}/) || [''])[0] + '\n' + (TH.match(/function _normDentSvc\(v\) \{[^\n]*\}/) || [''])[0] + '\n'
      + cutFn(TH, 'isRootPostDefault') + '\n' + cutFn(TH, 'isSpacerTreatment') + '\n' + cutFn(TH, 'isProtectedTreatment') + '\n' + cutFn(TH, 'uiTargetOf') + '\n' + cutFn(TH, 'dbTargetOf')
      + '\nthis.fx = { prot: isProtectedTreatment, ui: uiTargetOf, db: dbTargetOf };', c); fx = c.fx; } catch (e) { fx = null; }
  const J = x => JSON.stringify(x);
  r.catalogPostsProtected = !!fx && fx.prot({ treatment_key: FIB, target_part: 'root', root_post: 'fiber', category: 'endodontics', name: 'وتد فايبر' }) === true
    && fx.prot({ treatment_key: SCR, target_part: 'root', root_post: 'screw', category: 'endodontics', name: 'وتد برغي' }) === true;
  r.copiesAndPlainStayFree = !!fx && fx.prot({ treatment_key: 'custom_999', target_part: 'root', root_post: 'screw', category: 'endodontics', name: 'وتد مصبوب' }) === false
    && fx.prot({ treatment_key: FIB, target_part: 'root', root_post: '', category: 'endodontics', name: 'وتد فايبر' }) === false   /* قبل الهجرة: السلوكُ القديم */
    && fx.prot({ treatment_key: FIB, target_part: 'crown', root_post: 'fiber', category: 'endodontics', name: 'x' }) === false
    && fx.prot({ treatment_key: 'root-canal', target_part: 'root', root_post: '', category: 'endodontics', name: 'معالجة لبية' }) === false
    && fx.prot({ treatment_key: 'implant', target_part: 'implant', category: 'implantology', name: 'زراعة' }) === true;
  r.tilesRoundTrip = !!fx && fx.ui({ target_part: 'root', root_post: 'fiber' }) === 'post_fiber' && fx.ui({ target_part: 'root', root_post: 'screw' }) === 'post_screw' && fx.ui({ target_part: 'root', root_post: '' }) === 'root'
    && fx.ui({ target_part: 'root', root_post: 'gold' }) === 'root' && fx.ui({ target_part: 'crown', root_post: 'fiber' }) === 'crown' && fx.ui({ target_part: 'root' }) === 'root'
    && J(fx.db('post_fiber')) === J({ target_part: 'root', denture_svc: null, root_post: 'fiber' }) && J(fx.db('post_screw')) === J({ target_part: 'root', denture_svc: null, root_post: 'screw' })
    && J(fx.db('root')) === J({ target_part: 'root', denture_svc: null }) && ['post_fiber', 'post_screw', 'root', 'crown', 'arch', 'denture_service'].every(t => fx.ui(fx.db(t)) === t);
  r.tilesMarkup = /<div class="target-opt" data-target="post_fiber" data-m233 style="display:none;">/.test(TH) && /<div class="target-opt" data-target="post_screw" data-m233 style="display:none;">/.test(TH)
    && TH.indexOf('data-target="post_fiber"') > TH.indexOf('data-target="root"') && TH.indexOf('data-target="post_screw"') < TH.indexOf('data-target="whole"')
    && /window\.__m233T = !!\(data && data\.length && Object\.prototype\.hasOwnProperty\.call\(data\[0\], 'root_post'\)\);\n  syncRootPostTiles\(\);/.test(TH)
    && /for \(var i = 0; i < ts\.length; i\+\+\) ts\[i\]\.style\.display = window\.__m233T \? '' : 'none';/.test(TH) && /root_post: _normRootPost\(t\.root_post\),/.test(TH);
  r.savePersistsTag = /if \(window\.__m233T\) updatePayload\.root_post = _savedDb\.root_post \|\| null;/.test(TH) && /if \(window\.__m233T\) insertPayload\.root_post = dbTargetOf\(pickedTarget\)\.root_post \|\| null;/.test(TH)
    && /var _savedUi = \(existing && \(isProtectedTreatment\(existing\) \|\| _tgtUseLock\)\)/.test(TH);
  r.restoreDefersWithoutColumn = /if \(res\.error && \/root_post\/i\.test\(res\.error\.message \|\| ''\)\) \{\n    rows = rows\.filter\(function\(r\)\{ return !r\.root_post; \}\);/.test(TH);
  let cat = null; try { const c2 = {}; vm.createContext(c2); const i = TH.indexOf('const CLINIC_CATALOG = ['), j = TH.indexOf('];', i); vm.runInContext(TH.slice(i, j + 2) + '; this.c = CLINIC_CATALOG;', c2); cat = c2.c; } catch (e) { cat = null; }
  /* M236 (30/11): «تحضير» left the default catalog · M262 (12/12): the owner's account is the reference — 41 rows
     (amalgam out, «معالجة لبية ارحاء» and «الصاق جسر» in), the fiber post stays row 6 and the screw post is the last row (41) */
  r.catalog = !!cat && cat.length === 52 /* M281: +6 implant-site services after the screw post (still row 41) · M283: + the abutment on an implant · M287: + the two veneers · M289: + inlay and onlay */ && cat.filter(x => x.root_post).length === 2 && cat[5].treatment_key === FIB && cat[5].root_post === 'fiber' && cat[5].target_part === 'root'
    && cat[40].treatment_key === SCR && cat[40].root_post === 'screw' && cat[40].target_part === 'root' && cat[40].sort_order === 41 && cat[40].name === 'وتد برغي' && cat[40].price === 0
    && !cat.some(x => x.treatment_key === 'custom_1784742823602')
    && Object.keys(JSON.parse((TH.match(/var ROOT_POST_KEYS = (\{[^}]*\});/) || [0, '{}'])[1].replace(/'/g, '"'))).sort().join() === [FIB, SCR].sort().join();

  /* ⑦ الهجرة 233 */
  const G = F['migrations/233_root_posts.sql'], G8 = F['migrations/208_denture_services.sql'], G6 = F['migrations/226_supernumerary_tooth.sql'];
  const Gc = G.split('\n').filter(l => !/^\s*--/.test(l)).join('\n');
  r.migColumn = /ALTER TABLE public\.treatments ADD COLUMN IF NOT EXISTS root_post text;/.test(G)
    && /CHECK \(root_post IS NULL OR \(root_post = ANY \(ARRAY\['fiber'::text, 'screw'::text\]\) AND target_part = 'root'\)\);/.test(G)
    && /UPDATE public\.treatments\s+SET root_post = 'fiber'\s+WHERE treatment_key = 'custom_1783255139568' AND target_part = 'root' AND root_post IS NULL;/.test(G) && (Gc.match(/UPDATE public\./g) || []).length === 1;
  const arr = (sql, name) => { const m = new RegExp('ADD CONSTRAINT ' + name + '\\s+CHECK \\(([\\s\\S]*?)\\n  \\);').exec(sql); return m ? (m[1].match(/'[A-Z0-9_]+'::text/g) || []).map(x => x.slice(1, x.indexOf("'", 1))) : null; };
  const POSTS = ['P1', 'P2', 'P3', 'P1P2', 'P1P3', 'P2P3', 'P1P2P3'];
  const t3 = arr(G, 'teeth_status_surface_check'), t6 = arr(G6, 'teeth_status_surface_check'), l3 = arr(G, 'ledger_sessions_surface_check'), l6 = arr(G6, 'ledger_sessions_surface_check');
  r.migSurfacesOnlyWiden = !!t3 && !!t6 && !!l3 && !!l6 && J(t3) === J(t6.concat(POSTS)) && J(l3) === J(l6.concat(POSTS)) && t6.indexOf('SN') > -1 && t6.indexOf('DENTURE') > -1
    && (G.match(/\(surface ~ '\^M\?\[OI\]\?D\?B\?L\?V\?\$'::text\) AND \(surface <> ''::text\)/g) || []).length === 2 && /surface IS NULL\n    OR/.test(G);
  const seg = t => { const a = t.indexOf('-- CATALOG-PARITY-START'), b = t.indexOf('-- CATALOG-PARITY-END'); return (a > -1 && b > a) ? t.slice(a, b) : null; };
  const rows = s => (s.match(/\n    \(NEW\.id, '[^\n]*\)[,\n]/g) || []).map(x => x.trim().replace(/,$/, ''));
  const r3 = rows(seg(G) || ''), r8 = rows(seg(G8) || '');
  r.migCatalog = r3.length === 41 && r8.length === 40 && r8.every((x, i) => r3[i] === x.replace(/\)$/, x.indexOf("'" + FIB + "'") > -1 ? ", 'fiber')" : ', NULL)'))
    && r3[40] === "(NEW.id, 'post-screw', 'وتد برغي', 'ب', '#e0b23a', '#8a6914', 0, false, false, 'root', 'endodontics', 41, false, true, true, 'وتد معدني', 'all', NULL, 'screw')"
    && /layman_name, dentition_scope, denture_svc, root_post\)/.test(seg(G) || '');
  const strip = t => t.replace(/-- زرع الكتالوج المرجعي \(\d+ علاجاً · كل الأسعار 0\)/, '').replace(seg(t), '').replace(/[\s\S]*?(CREATE OR REPLACE FUNCTION public\.handle_new_doctor)/, '$1').replace(/\$function\$;[\s\S]*$/, '$function$;');
  r.migFunctionVerbatim = strip(G) === strip(G8) && /SECURITY DEFINER\s+SET search_path TO 'public'/.test(G) && /EXCEPTION WHEN OTHERS THEN/.test(G) && !/GRANT /i.test(Gc) && !/DROP (TABLE|COLUMN|FUNCTION)/i.test(Gc);
  r.migOneTransactionNoMoney = /^\s*BEGIN;[\s\S]*COMMIT;\s*$/.test(Gc.replace(/\$function\$[\s\S]*?\$function\$/, '')) && !/payment_splits|ledger_payments|reallocate|amount/i.test(Gc.replace(/'[^']*'/g, "''"));
  const G4 = F['migrations/234_legacy_posts_to_post_surfaces.sql'], G4c = G4.split('\n').filter(l => !/^\s*--/.test(l)).join('\n');
  r.mig234 = /UPDATE public\.teeth_status ts\s+SET surface = replace\(ts\.surface, 'R', 'P'\)\s+FROM public\.treatments t\s+WHERE t\.doctor_id = ts\.doctor_id\s+AND t\.treatment_key = ts\.treatment_key\s+AND t\.root_post IS NOT NULL\s+AND ts\.surface ~ '\^\(R\[123\]\)\{1,3\}\$'\s+AND NOT EXISTS \(/.test(G4c)
    && /p\.surface = replace\(ts\.surface, 'R', 'P'\)/.test(G4c) && (G4c.match(/\b(UPDATE|INSERT|DELETE|ALTER|CREATE|DROP|GRANT)\b/g) || []).join() === 'UPDATE'
    && !/ledger_sessions|payment|amount|cost/i.test(G4c) && /^\s*BEGIN;[\s\S]*COMMIT;\s*$/.test(G4c)
    && /'migrations\/233_root_posts\.sql',[^\n]*\n\s*'migrations\/234_legacy_posts_to_post_surfaces\.sql',/.test(F['scripts/db-bootstrap.py']);
  r.migRegistered = /'migrations\/232_perm_dash_income\.sql',[^\n]*\n\s*'migrations\/233_root_posts\.sql',/.test(F['scripts/db-bootstrap.py'])
    && /FIELDS\.push\('root_post'\);/.test(F['scripts/check-catalog-parity.js']) && /prove-root-posts\.js" --self-test/.test(F['scripts/validate.sh']);

  /* ⑧ الإنجليزية: الجملةُ تُترجَم كاملةً، واسمُ العلاج (بياناتُ العيادة) وحده يبقى */
  const t = engine(F), AR = /[؀-ۿ]/, noAr = (s, keep) => !AR.test(t(s).split(keep || '\u0000').join(''));
  r.enStatic = t('الجذر الذي يحمل الوتد') === 'Root that carries the post' && noAr('(اضغط لإضافة/إزالة جذر)') && noAr('يزيل الوتد وحده — المعالجة اللبية وباقي ما على السن لا يتغيّر')
    && noAr('الوتد وحده يُزال — المعالجة اللبية وباقي ما على السن لا يتغيّر.') && noAr('⚠️ لا وتد على هذا الجذر') && t('وتد جذر (فايبر)') === 'Root post (fibre)' && t('وتد جذر (برغي)') === 'Root post (screw)'
    && noAr('قضيب أملس داخل القناة') && noAr('معدني مسنَّن برأس') && noAr('أُزيل الوتد. هل تريد حذف جلسته المخطّطة من السجل أيضاً؟') && /\(3\)/.test(t('أُزيل الوتد. هل تريد حذف جلساته المخطّطة (3) من السجل أيضاً؟')) && noAr('أُزيل الوتد. هل تريد حذف جلساته المخطّطة (3) من السجل أيضاً؟');
  r.enAroundClinicName = t('🔩 إزالة «وتد فايبر» — الجذر الحنكي') === '🔩 Remove «وتد فايبر» — Palatal root' && t('🔩 إزالة «وتد مصبوب» — الجذر الإنسي + الجذر الوحشي') === '🔩 Remove «وتد مصبوب» — Mesial root + Distal root'
    && t('🔩 إزالة «وتد فايبر» — كل الجذور') === '🔩 Remove «وتد فايبر» — All roots' && t('إزالة «وتد فايبر» عن الجذر الحنكي للسن 26؟') === 'Remove «وتد فايبر» from palatal root of tooth 26?'
    && t('✅ تمت إزالة وتد فايبر عن الجذر الحنكي للسن 26') === '✅ وتد فايبر removed from palatal root of tooth 26'
    && noAr('⚠️ تمت إزالة وتد برغي عن الجذر الإنسي + الجذر الوحشي للسن 36 — تحقّق من الاتصال وأعد المحاولة', 'وتد برغي');
  r.enLeavesOthersAlone = t('✅ تمت إزالة علاج موقع القلع') === '✅ Extraction-site treatment removed' && t('✅ تمت إزالة تاج زركون') === '✅ تاج زركون removed' && t('وتد فايبر') === 'وتد فايبر' && t('وتد برغي') === 'وتد برغي';
  return r;
}

(async () => {
  const res = await measure(await boot(LIVE, 'live'), LIVE);
  const keys = Object.keys(res), bad = keys.filter(k => !res[k]);
  if (bad.length || process.argv.indexOf('--verbose') > -1) keys.forEach(k => console.log((res[k] ? '  ✓ ' : '  ✗ ') + k));
  if (bad.length) { console.log(`prove-root-posts ❌ ${keys.length - bad.length}/${keys.length}`); process.exit(1); }
  if (process.argv.indexOf('--self-test') < 0) { console.log(`prove-root-posts ✅ ${keys.length} توكيداً`); return; }
  /* الطفرات: كلٌّ يجب أن تُحمرّ توكيداً واحداً على الأقل */
  const MUT = [
    ['post-overwrites-canal', 'pp-dental.js', "function postStoreSurface(key, surface){ return (isPostTreatmentKey(key) && isRootCode(surface)) ? rootToPost(surface) : surface; }", "function postStoreSurface(key, surface){ return surface; }"],
    ['session-on-root-surface', 'pp-dental.js', "  var dbSurface = _stSf;", "  var dbSurface = currentSurface;"],
    ['memory-on-root-surface', 'pp-dental.js', "      teethMap[String(currentTooth)][_stSf] = pendingToothStatus;", "      teethMap[String(currentTooth)][currentSurface] = pendingToothStatus;"],
    ['post-not-drawn', 'pp-dental.js', "    var _pRow = postRowForRoot(sm, anat.roots[_pi].key);\n    if (!_pRow) continue;", "    var _pRow = null;\n    if (!_pRow) continue;"],
    ['legacy-row-painted-as-canal', 'pp-dental.js', "    if (sm[r.key] && !isPostTreatmentKey(sm[r.key])) { rTreatKey = sm[r.key]; rRow = r.key; }", "    if (sm[r.key]) { rTreatKey = sm[r.key]; rRow = r.key; }"],
    ['legacy-post-hides-canal-under', 'pp-dental.js', "if (isCompositeRootCode(rck) && sm[rck] && rck.indexOf(r.key) !== -1 && !isPostTreatmentKey(sm[rck])) {", "if (isCompositeRootCode(rck) && sm[rck] && rck.indexOf(r.key) !== -1) {"],
    ['canal-status-from-other-row', 'pp-dental.js', "    var rSt = rRow ? ((sm.__status || {})[rRow] || 'completed') : 'completed';", "    var rSt = txStatusOf(sm, r.key);"],
    ['click-routes-to-legacy-post', 'pp-dental.js', " && _rk.indexOf(currentSurface) !== -1 && !isPostTreatmentKey(sm[_rk])) {", " && _rk.indexOf(currentSurface) !== -1) {"],
    ['entry-seeds-from-legacy-post', 'pp-dental.js', "      if (isCompositeRootCode(rk) && sm2[rk] && !isPostTreatmentKey(sm2[rk])) {", "      if (isCompositeRootCode(rk) && sm2[rk]) {"],
    ['root-composite-deletes-legacy-post', 'pp-dental.js', "        if (!_pFam && isPostTreatmentKey(_smR[_rkc])) continue;", ""],
    ['mig234-over-existing-post', 'migrations/234_legacy_posts_to_post_surfaces.sql', "   AND NOT EXISTS (", "   AND true OR NOT EXISTS ("],
    ['mig234-moves-everything', 'migrations/234_legacy_posts_to_post_surfaces.sql', "   AND t.root_post IS NOT NULL\n   AND ts.surface", "   AND ts.surface"],
    ['legacy-row-ignored', 'pp-dental.js', "  var fams = [rootToPost(rk), rk];", "  var fams = [rootToPost(rk)];"],
    ['status-ignored', 'pp-dental.js', "postDrawSvg(anat.roots[_pi], postKindOf(_pKey), postStatusOf(sm, _pRow),", "postDrawSvg(anat.roots[_pi], postKindOf(_pKey), 'completed',"],
    ['screw-drawn-as-fiber', 'pp-dental.js', "  if (kind === 'screw') {\n    var pitch = 4.4,", "  if (kind === 'screw!') {\n    var pitch = 4.4,"],
    ['same-depth', 'pp-dental.js', "var L = (kind === 'screw') ? 0.46 : 0.62;", "var L = 0.62;"],
    ['post-to-apex', 'pp-dental.js', "var L = (kind === 'screw') ? 0.46 : 0.62;", "var L = (kind === 'screw') ? 0.46 : 0.95;"],
    ['post-stays-in-root', 'pp-dental.js', "var hh = (kind === 'screw') ? 10.5 : 11;", "var hh = 0;"],
    ['unknown-tag-is-a-post', 'pp-dental.js', "return (k === 'fiber' || k === 'screw') ? k : null; }", "return k || null; }"],
    ['default-root-first', 'pp-dental.js', "  return c === 3 ? 'R3' : (c === 2 ? 'R2' : 'R1');", "  return 'R1';"],
    ['pick-keeps-all-roots', 'pp-dental.js', "    currentSurface = _prS; currentRootParts = []; window.__postPick = true;", "    currentRootParts = []; window.__postPick = true;"],
    ['chips-not-shown', 'pp-dental.js', "{ currentRootParts = [_prS]; toothChipsPlace(true); renderRootChips(); }", "{ currentRootParts = [_prS]; }"],
    ['post-pick-leaks', 'pp-dental.js', "  if (window.__postPick === true) { window.__postPick = false; toothChipsPlace(false);", "  if (false) { window.__postPick = false; toothChipsPlace(false);"],
    ['composite-eats-canals', 'pp-dental.js', "        if (_pFam ? !isPostCode(_rkc) : !isRootCode(_rkc)) continue;", "        if (!isPostCode(_rkc) && !isRootCode(_rkc)) continue;"],
    ['legacy-row-left-behind', 'pp-dental.js', "        if (rootCodeParts(_lk).every(function(rp){ return _lgSet.indexOf(rp) !== -1; })) _lgDel.push(_lk);", ""],
    ['legacy-clear-eats-canal', 'pp-dental.js', "if (_lk.charAt(0) === '_' || !_smL[_lk] || !isRootCode(_lk) || !isPostTreatmentKey(_smL[_lk])) continue;", "if (_lk.charAt(0) === '_' || !_smL[_lk] || !isRootCode(_lk)) continue;"],
    ['composite-keeps-singles', 'pp-dental.js', "    if (isCompositeRootCode(_stSf) || isCompositePostCode(_stSf)) {", "    if (isCompositeRootCode(_stSf)) {"],
    ['no-remove-button', 'pp-dental.js', "    _special = _pBtns + _special;", "    _special = _special;"],
    ['remove-any-row', 'pp-dental.js', "  if (!key || !isPostTreatmentKey(key) || !(isPostCode(surface) || isRootCode(surface))) { showToast('⚠️ لا وتد على هذا الجذر'); return; }", "  if (!key) { showToast('⚠️ لا وتد على هذا الجذر'); return; }"],
    ['remove-without-key-guard', 'pp-dental.js', "    .eq('tooth_num', tn).eq('surface', surface)\n    .eq('treatment_key', key);   /* قيدٌ ثانٍ: لا يُحذف إلا صفُّ هذا الوتد بعينه */", "    .eq('tooth_num', tn).eq('surface', surface);"],
    ['remove-eats-other-sessions', 'pp-dental.js', "  var _pl = plannedToothSessions(num, [surface], function(k){ return k !== key; });", "  var _pl = plannedToothSessions(num, null);\n  _pl = (typeof sessions !== 'undefined' ? sessions.slice() : _pl);"],
    ['clear-wipes-whole-tooth', 'pp-dental.js', "  if (_clkPost) { await _removePost_inner(currentTooth, _clkPost); return; }", "  if (false) { await _removePost_inner(currentTooth, _clkPost); return; }"],
    ['tip-row-missing', 'pp-dental.js', "    if (_tpk.charAt(0) === '_' || !isPostCode(_tpk) || !sm[_tpk]) continue;", "    if (true) continue;"],
    ['legend-dot', 'pp-dental.js', "    html += (t.root_post === 'fiber' || t.root_post === 'screw')   /* v831: الوتدُ بشكله لا بنقطة */", "    html += (false)   /* v831: الوتدُ بشكله لا بنقطة */"],
    ['label-leaks-code', 'pp-dental.js', "  if (typeof isPostCode === 'function' && isPostCode(key)) key = postToRoot(key);   /* v831: سطحُ الوتد يُسمّى بجذره بكل قائمة */", ""],
    ['dx-ignores-post-root', 'pp-dental.js', "      var _rsS = isPostCode(row.surface) ? postToRoot(row.surface) : String(row.surface);", "      var _rsS = String(row.surface);"],
    ['batch-on-root-surface', 'pp-dental.js', "    if (isPostTreatmentKey(pendingToothStatus)) _bSel = _bSel.map(", "    if (false) _bSel = _bSel.map("],
    ['exam-on-root-surface', 'pp-modules.js', "    s = rootToPost(_epR);", "    s = _epR;"],
    ['batch-first-root', 'pp-modules.js', "&& !/^R[123]$/.test(clickedSurface || '')) s = postDefaultRoot(n);", "&& false) s = postDefaultRoot(n);"],
    ['lab-path-on-root-surface', 'pp-clinical.js', "postStoreSurface(pendingToothStatus, currentSurface) : currentSurface;", "currentSurface : currentSurface;"],
    ['loader-drops-tag', 'pp-core.js', "root_post: (t.root_post === 'fiber' || t.root_post === 'screw') ? t.root_post : '',", "root_post: '',"],
    ['read-only-shows-remove', 'patient-profile.css', '[onclick*="removePost("],', ''],
    ['catalog-post-deletable', 'treatments.html', "  if (isRootPostDefault(t)) return true;", "  if (false) return true;"],
    ['copy-protected', 'treatments.html', "return !!t && Object.prototype.hasOwnProperty.call(ROOT_POST_KEYS, t.treatment_key || '') &&", "return !!t &&"],
    ['protected-without-tag', 'treatments.html', "&& !!_normRootPost(t.root_post) && (t.target_part || '') === 'root';", "&& true;"],
    ['tile-not-shown', 'treatments.html', "  if (tp === 'root' && (rp === 'fiber' || rp === 'screw')) return rp === 'screw' ? 'post_screw' : 'post_fiber';", ""],
    ['tile-saves-plain-root', 'treatments.html', "  if (ui === 'post_screw') return { target_part: 'root', denture_svc: null, root_post: 'screw' };", "  if (ui === 'post_screw') return { target_part: 'root', denture_svc: null };"],
    ['update-drops-tag', 'treatments.html', "      if (window.__m233T) updatePayload.root_post = _savedDb.root_post || null;", ""],
    ['insert-drops-tag', 'treatments.html', "      if (window.__m233T) insertPayload.root_post = dbTargetOf(pickedTarget).root_post || null;", ""],
    ['restore-fails-without-column', 'treatments.html', "    rows = rows.filter(function(r){ return !r.root_post; });", "    rows = rows;"],
    ['catalog-screw-untagged', 'treatments.html', "layman_name:'وتد معدني', root_post:'screw' }", "layman_name:'وتد معدني' }"],
    ['catalog-fiber-untagged', 'treatments.html', "is_favorite:true, is_active:true, layman_name:'', root_post:'fiber' },", "is_favorite:true, is_active:true, layman_name:'' },"],
    ['mig-tag-on-any-target', 'migrations/233_root_posts.sql', "AND target_part = 'root'));", "));"],
    ['mig-open-value', 'migrations/233_root_posts.sql', "root_post = ANY (ARRAY['fiber'::text, 'screw'::text])", "root_post IS NOT NULL"],
    ['mig-tags-everything', 'migrations/233_root_posts.sql', " WHERE treatment_key = 'custom_1783255139568' AND target_part = 'root' AND root_post IS NULL;", " WHERE target_part = 'root';"],
    ['mig-drops-a-surface', 'migrations/233_root_posts.sql', "'SPACER'::text, 'SOCKET'::text, 'COND'::text, 'SN'::text, 'DENTURE'::text,", "'SPACER'::text, 'SOCKET'::text, 'COND'::text, 'DENTURE'::text,"],
    ['mig-session-without-composite', 'migrations/233_root_posts.sql', "      'P1P2'::text, 'P1P3'::text, 'P2P3'::text, 'P1P2P3'::text\n    ]))\n  );\n\n-- [4]", "      'P1P2'::text, 'P1P3'::text, 'P2P3'::text\n    ]))\n  );\n\n-- [4]"],
    ['mig-catalog-row-changed', 'migrations/233_root_posts.sql', "(NEW.id, 'root-canal', 'معالجة لبية', 'ق', '#a78bfa', '#7c5cbf', 0, true, false, 'root',", "(NEW.id, 'root-canal', 'معالجة لبية', 'ق', '#a78bfa', '#7c5cbf', 0, true, false, 'crown',"],
    ['mig-signup-can-fail', 'migrations/233_root_posts.sql', "EXCEPTION WHEN OTHERS THEN", "-- EXCEPTION WHEN OTHERS THEN"],
    ['mig-not-registered', 'scripts/db-bootstrap.py', "    'migrations/233_root_posts.sql',", "    #'migrations/233_root_posts.sql',"],
    ['en-button-stays-arabic', 'i18n-en.js', "    [/^🔩 إزالة «(.+)» — (.+)$/, function (m, n, a) { return '🔩 Remove «' + n + '» — ' + roots(a); }],", ""],
    ['en-toast-mixed', 'i18n-en.js', "    [R('^(✅|⚠️) تمت إزالة (.+) عن ((?:الجذر[^·—]*?|كل الجذور)) للسن (\\\\S+)' + TAIL),", "    [R('^(✅|⚠️) تمت إزالة NEVER (.+) عن ((?:الجذر[^·—]*?|كل الجذور)) للسن (\\\\S+)' + TAIL),"],
    ['en-label-missing', 'i18n-en.js', "    'الجذر الذي يحمل الوتد': 'Root that carries the post',", ""],
    ['en-translates-clinic-name', 'i18n-en.js', "    'وتد جذر (فايبر)': 'Root post (fibre)',", "    'وتد جذر (فايبر)': 'Root post (fibre)', 'وتد فايبر': 'Fibre post',"]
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
  console.log(`prove-root-posts ${bites === MUT.length ? '✅' : '❌'} ${keys.length} توكيداً · ${bites}/${MUT.length} طفرات تعضّ`);
  if (bites !== MUT.length) process.exit(1);
})().catch(e => { console.error('prove-root-posts ❌', e); process.exit(1); });
