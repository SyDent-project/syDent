#!/usr/bin/env node
/* M314 — تشخيص «إصابة مفترق الجذور» بدرجاته الثلاث (طلب المالك 2/1/2027).
   يشغّل نافذةَ السن الحقيقية (pp-dental.js · pp-modules.js الحيّان) بعُدّة dom-smoke وjsdom على stub قاعدةٍ يلتقط كل كتابة، ويُثبت:
   ① المكتبة: ثلاثةُ تشخيصات (I · II · III) بمجموعة furc ومفاتيح cond- · ② للأسنان متعدّدة الجذور وحدها (نافذة السن والفحص الأولي)
   ③ الاختيارُ يُرسى على الخانة المحجوزة FURC أيّاً كان الموضعُ المنقور · ④ الحفظ: صفٌّ واحد «condition» بلا أي سطرٍ مالي
   ⑤ يتعايش مع التشخيص اللبّي (COND) والحول ذروي (R1) · ⑥ تغييرُ الدرجة يستبدل الصفَّ نفسه · ⑦ الرسم: رمزٌ عند المفترق دهليزياً
   (∧ · △ · ▲ · رأسُه نحو التاج بالفكّين · ينزل تحت رمز اللب) ولا شيء إطباقياً · ⑧ التلميح والبطاقة وزرُّ الإزالة · ⑨ الإزالة تحذف صفَّه وحده
   ⑩ المقترحات: لثويةُ العيادة السنّية، والقلعُ مع الدرجة III وحدها، والربطُ بالقلع المخطّط · ⑪ الهجرة موصولة · ⑫ الإنجليزية.
   --self-test: كلُّ طفرةٍ يجب أن تعضّ. بلا jsdom ⇒ يتخطّى بـ0. */
'use strict';
const fs = require('fs'), path = require('path'), cp = require('child_process'), vm = require('vm');
const ROOT = path.resolve(__dirname, '..');
let jsdomOk = true; try { require.resolve('jsdom'); } catch (e) { jsdomOk = false; }
if (!jsdomOk) { console.warn('⚠️  jsdom غائبة — تخطّي مثبت إصابة المفترق (npm install jsdom --no-save)'); process.exit(0); }
const { JSDOM, VirtualConsole } = require('jsdom');
cp.execFileSync('node', [path.join(__dirname, 'dom-smoke', 'build-harness.js')], { stdio: 'ignore' });
const HARNESS = fs.readFileSync(path.join(__dirname, 'dom-smoke', '.out', 'harness.html'), 'utf8');
const FILES = ['pp-dental.js', 'pp-modules.js', 'i18n-en.js', 'theme.js', 'patients.html', 'migrations/314_furcation_surface.sql', 'scripts/db-bootstrap.py', 'scripts/validate.sh', 'db/schema.sql',
  'scripts/dom-smoke/chart-modes-boot.js'];
const LIVE = {}; FILES.forEach(f => { LIVE[f] = fs.readFileSync(path.join(ROOT, f), 'utf8'); });
const G1 = 'cond-furcation-1', G2 = 'cond-furcation-2', G3 = 'cond-furcation-3';

function boot(F, label) {
  const out = path.join(__dirname, 'dom-smoke', '.out'), swap = {};
  ['pp-dental.js', 'pp-modules.js'].forEach(f => { const t = path.join(out, f.replace('.js', '') + '.furc-' + label + '.js'); fs.writeFileSync(t, F[f]); swap[f] = t; });
  let html = HARNESS;
  Object.keys(swap).forEach(f => { html = html.split('file://' + ROOT + '/' + f).join('file://' + swap[f]); });
  html = html.replace(/<link rel="stylesheet"[^>]*>/g, '')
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

async function measure(w, F) {
  const r = {}, doc = w.document, log = installDb(w), toasts = [];
  ['reallocatePatientFunds', 'logAudit', 'maybePromptMaterialDeduction', 'followUpRemovedSessions'].forEach(n => { w[n] = async () => {}; });
  w.renderAll = () => {}; w.renderPlanVisits = () => {}; w._rowLbl = () => 'ل.س'; w._rowCur = () => 'SYP'; w.fmt = n => String(n);
  w.showToast = m => { toasts.push(String(m)); };
  let asked = []; w.SyDialog = { confirm: (o) => { asked.push(String(o && o.message)); return Promise.resolve(true); }, alert: () => Promise.resolve(), prompt: () => Promise.resolve(null) };
  doc.getElementById('toothDate').value = '2027-01-02';
  const P = (h) => new w.DOMParser().parseFromString(h.slice(h.indexOf('<svg'), h.lastIndexOf('</svg>') + 6), 'image/svg+xml');
  const set = (m) => { w.teethMap = m; w.teethDx = {}; };
  const row = (g, more, st) => { const m = { FURC: g, __status: { FURC: 'condition' } }; if (more) { Object.assign(m, more); Object.assign(m.__status, st); } return m; };
  const syms = (h) => Array.from(P(h).querySelectorAll('.cond-sym'));
  const allowedIds = () => w.eval('_txAllowed.map(function(t){ return t.id; })');
  const wr = (t) => log.filter(x => x.table === t);
  const defs = w.COND_LIBRARY.filter(c => c.cond_grp === 'furc');

  /* ① المكتبة */
  r.library = defs.length === 3 && defs.map(d => d.id).join() === [G1, G2, G3].join() && defs.every(d => d.cond_kind === 'dx' && d.category === 'diagnosis' && d.is_condition && d.cond_scope === 'furc'
      && d.target_part === 'whole' && d.price === 0 && /^cond-/.test(d.id))
    && defs.map(d => d.name).join('|') === 'إصابة مفترق الجذور (درجة I)|إصابة مفترق الجذور (درجة II)|إصابة مفترق الجذور (درجة III)'
    && defs.map(d => d.symbol).join() === 'furc1,furc2,furc3' && w.condIsFurc(G2) && !w.condIsFurc('cond-abscess') && !w.condIsRootDx(G2) && w.condIsDx(G1) && w.FURC_SURFACE === 'FURC';
  r.namesHaveNoDash = defs.every(d => d.name.indexOf('—') < 0 && d.name.indexOf(' · ') < 0);   /* «—» و«·» فواصلُ البطاقة والقاموس */

  /* ② أين يُعرض */
  r.refusal = [11, 13, 15, 21, 25, 31, 34, 35, 44, 45, 51, 53, 63, 71, 83].every(n => /متعدّد الجذور/.test(w.furcRefusal(n, defs[0])))
    && [14, 24, 16, 17, 18, 26, 27, 28, 36, 37, 38, 46, 47, 48, 54, 55, 64, 65, 74, 75, 84, 85].every(n => w.furcRefusal(n, defs[1]) === '')
    && w.furcRefusal(11, w.getCondition('cond-abscess')) === '' && w.furcRefusal(11, null) === '';
  set({});
  await w.openToothModal(36, 'O'); const a36 = allowedIds().filter(x => /furcation/.test(x)).length;
  await w.openToothModal(36, 'R1'); const a36r = allowedIds().filter(x => /furcation/.test(x)).length;
  await w.openToothModal(11, 'I'); const a11 = allowedIds().filter(x => /furcation/.test(x)).length;
  await w.openToothModal(45, 'O'); const a45 = allowedIds().filter(x => /furcation/.test(x)).length;
  await w.openToothModal(14, 'O'); const a14 = allowedIds().filter(x => /furcation/.test(x)).length;
  r.modalOffers = a36 === 3 && a36r === 3 && a14 === 3 && a11 === 0 && a45 === 0;
  const M = F['pp-modules.js'];
  r.examGate = /var _fuRe = \(typeof furcRefusal === 'function'\) \? furcRefusal\(n, t\) : ''; if \(_fuRe\) return \{ ok: false, msg: '🔬 ' \+ _fuRe \};/.test(M)
    && w.examAllowed(11, defs[0]).ok === false && /متعدّد الجذور/.test(w.examAllowed(11, defs[0]).msg) && w.examAllowed(36, defs[0]).ok === true;
  r.examStampsSlot = /else if \(t\.cond_scope === 'furc'\) s = FURC_SURFACE;/.test(M)
    && M.indexOf("else if (t.cond_scope === 'furc') s = FURC_SURFACE;") < M.indexOf("else if (t.cond_scope === 'tooth' || !_clk || _clk === 'WHOLE' || _clk === 'CROWN_FULL') s = COND_SURFACE;")
    && M.indexOf("else if (t.cond_scope === 'furc') s = FURC_SURFACE;") > M.indexOf("if (t.cond_scope === 'apical') {   /* 28/11");

  /* ③ الاختيار يُرسى على الخانة */
  const landed = [];
  for (const sf of ['O', 'B', 'R1', 'WHOLE']) { await w.openToothModal(36, sf); w.pickToothTreatment(G2, defs[1].name); landed.push(w.eval('currentSurface')); }
  const title = doc.getElementById('toothStep2Title').textContent;
  r.pickAnchors = landed.join() === 'FURC,FURC,FURC,FURC' && title === '🔬 إصابة مفترق الجذور (درجة II) — السن 36 (بين الجذور)'
    && doc.querySelector('#toothFoot .btn-save-m').textContent === 'حفظ التشخيص' && !doc.getElementById('dxSiteBox');

  /* ④ الحفظ */
  await w.openToothModal(36, 'O'); w.pickToothTreatment(G2, defs[1].name); log.length = 0; toasts.length = 0; await w.saveToothTreatment();
  const up = wr('teeth_status').filter(x => x.op === 'upsert');
  r.saveOneRow = up.length === 1 && up[0].payload.surface === 'FURC' && up[0].payload.treatment_key === G2 && up[0].payload.status === 'condition' && String(up[0].payload.tooth_num) === '36'
    && w.teethMap['36'].FURC === G2 && w.teethMap['36'].__status.FURC === 'condition';
  r.noMoney = wr('ledger_sessions').length === 0 && wr('payments').length === 0 && wr('payment_splits').length === 0;
  r.toastClean = toasts.some(t => /إصابة مفترق الجذور \(درجة II\) للسن 36 \(تشخيص\)/.test(t)) && !toasts.some(t => /FURC|COND/.test(t));

  /* ⑤ يتعايش مع اللبّي والحول ذروي */
  await w.openToothModal(36, 'O'); w.pickToothTreatment('cond-pulp-necrosis', 'تموّت لب'); await w.saveToothTreatment();
  await w.openToothModal(36, 'R1'); w.pickToothTreatment('cond-abscess', 'خراج'); w.dxPickSite('R1'); await w.saveToothTreatment();
  const m36 = w.teethMap['36'];
  r.coexists = m36.FURC === G2 && m36.COND === 'cond-pulp-necrosis' && m36.R1 === 'cond-abscess';

  /* ⑥ تغييرُ الدرجة يستبدل صفَّه بتأكيد */
  asked = []; await w.openToothModal(36, 'O'); w.pickToothTreatment(G3, defs[2].name); log.length = 0; await w.saveToothTreatment();
  r.gradeReplaces = w.teethMap['36'].FURC === G3 && w.teethMap['36'].COND === 'cond-pulp-necrosis' && w.teethMap['36'].R1 === 'cond-abscess'
    && wr('teeth_status').filter(x => x.op === 'upsert').length === 1 && asked.some(q => /درجة II/.test(q) && /بين الجذور/.test(q) && /درجة III/.test(q));

  /* ⑦ الرسم */
  const A = (n) => w.toothAnatomy(n);
  const one = (n, g, up, more, st) => syms(w.buildTooth(n, row(g, more, st), up));
  const s1 = one(36, G1, false), s2 = one(36, G2, false), s3 = one(36, G3, false);
  const shape = (g) => { const p = g.querySelectorAll('path'); return p.length === 2 ? { d: p[1].getAttribute('d'), fill: p[1].getAttribute('fill'), stroke: p[1].getAttribute('stroke') } : null; };
  const f1 = s1[0] && shape(s1[0]), f2 = s2[0] && shape(s2[0]), f3 = s3[0] && shape(s3[0]);
  r.drawnOnceFacial = s1.length === 1 && s2.length === 1 && s3.length === 1 && !!f1 && !!f2 && !!f3;
  r.gradeShapes = !!f1 && !!f2 && !!f3 && !/Z$/.test(f1.d) && f1.fill === 'none' && / Z$/.test(f2.d) && f2.fill === '#ffffff' && / Z$/.test(f3.d) && f3.fill === f3.stroke && f3.stroke === defs[2].stroke;
  const apexY = (sh) => { const q = sh.d.match(/-?\d+(\.\d+)?/g).map(Number); return { tipX: q[2], tipY: q[3], baseY: q[1] }; };
  const at = (n, g, up, more, st) => { const s = one(n, g, up, more, st); return s.length ? apexY(shape(s[s.length - 1])) : null; };
  const inFork = (n) => { const a = A(n), p = at(n, G2, false); return !!p && Math.abs(p.tipX - 50) < 0.01 && p.tipY < p.baseY && p.tipY >= a.furcationY - 0.01 && p.tipY <= a.furcationY + 4 && p.baseY < a.rootBot; };
  r.atTheFurcation = [16, 17, 18, 26, 36, 37, 38, 46, 47, 48, 55, 65, 75, 85].every(inFork);
  const pm = at(14, G2, true), a14n = A(14);
  r.premolarAtItsFork = !!pm && pm.tipY > a14n.cervicalY + 30 && pm.baseY < a14n.rootBot && pm.tipY < pm.baseY;
  const upG = one(16, G2, true)[0], loG = one(36, G2, false)[0];
  r.apexTowardCrownBothJaws = !!upG && !!loG && !upG.getAttribute('transform') && !loG.getAttribute('transform');   /* لا قلبَ مضاداً بالعلوي: المجموعةُ نفسُها مقلوبة */
  const plain = at(36, G2, false), withPulp = syms(w.buildTooth(36, row(G2, { COND: 'cond-pulpitis-irrev' }, { COND: 'condition' }), false));
  const fp = withPulp.map(shape).filter(x => x && / L /.test(x.d))[0];
  r.clearsThePulpSymbol = withPulp.length === 2 && !!fp && apexY(fp).tipY - plain.tipY >= 10;
  r.notOcclusal = syms(w.buildOcclusalTooth(36, row(G3), false)).length === 0 && syms(w.buildOcclusalTooth(16, row(G3), true)).length === 0;
  set({ '36': row(G3), '46': row(G1, { O: 'cond-caries' }, { O: 'condition' }) });
  r.viewCarriesIt = w.dxCondView(36, w.teethMap['36']).FURC === G3 && w.condOnlyLibraryRows(36) === true && w.conditionRowsOf(46).length === 2;

  /* ⑧ التلميح · البطاقة · زرُّ الإزالة · الأسماء */
  const tip = w.buildTooth(36, row(G3, { COND: 'cond-pulp-necrosis' }, { COND: 'condition' }), false);
  r.tooltip = /<b>التشخيص:<\/b> إصابة مفترق الجذور \(درجة III\)/.test(tip) && /<b>التشخيص:<\/b> تموّت لب/.test(tip);
  r.siteNames = w.conditionSiteLabel(36, 'FURC') === 'بين الجذور' && w.conditionSiteLabel(36, 'FURC', true) === 'بين الجذور' && w.surfLabelFor('FURC', 16) === 'بين الجذور'
    && w.isCompositeSurfaceCode('FURC') === false && w.isRootCode('FURC') === false && w.dxSitesLabel(36, ['FURC'], G2) === 'بين الجذور';
  set({ '36': row(G3, { COND: 'cond-pulp-necrosis' }, { COND: 'condition' }) });
  await w.openToothModal(36, 'O');
  const card = (doc.getElementById('toothDxCard') || {}).textContent || '', btns = Array.from(doc.querySelectorAll('.tx-cond-remove')).map(b => b.textContent);
  r.cardAndButtons = /إصابة مفترق الجذور \(درجة III\) — بين الجذور/.test(card) && /تموّت لب — كل الجذور/.test(card)
    && btns.some(t => t === '🔬 إزالة تشخيص «إصابة مفترق الجذور (درجة III)» — بين الجذور') && btns.length === 2;

  /* ⑨ الإزالة */
  log.length = 0; toasts.length = 0; await w.removeCondition(36, 'FURC');
  const del = wr('teeth_status').filter(x => x.op === 'delete');
  r.removeOnlyItsRow = del.length === 1 && del[0].eq.surface === 'FURC' && del[0].eq.treatment_key === G3 && String(del[0].eq.tooth_num) === '36'
    && !w.teethMap['36'].FURC && w.teethMap['36'].COND === 'cond-pulp-necrosis' && toasts.some(t => /أُزيلت «إصابة مفترق الجذور \(درجة III\)» \(بين الجذور\) عن السن 36/.test(t));

  /* ⑩ المقترحات والربط */
  const box = async (n, g) => { await w.openToothModal(n, 'O'); w.pickToothTreatment(g, w.getCondition(g).name); return Array.from(doc.querySelectorAll('#dxSuggestBox .dx-sg')).map(b => b.getAttribute('data-tx')); };
  set({});
  const ext = (w.TREATMENTS.filter(t => t.target_part === 'extraction')[0] || {}).id;
  const b1 = await box(46, G1), b2 = await box(46, G2), b3 = await box(46, G3);
  r.suggestDefault = !!ext && b1.join() === '__other' && b2.join() === '__other' && b3.join() === ext + ',__other';
  const PT = (id, name, tp) => ({ treatment_key: id, id, name, label: name, fill: '#0d9488', stroke: '#115e59', price: 500, target_part: tp, category: 'periodontics', is_active: true, is_favorite: false, needs_lab: false,
    post_extraction: false, dentition_scope: 'all', accepts_units: false, currency: 'SYP', price_overrides: {}, default_note: '', completion_note: '', layman_name: '', resto_kind: '' });
  w.TREATMENTS.push(PT('perio_tooth', 'كحت جذور (سن)', 'whole')); w.TREATMENTS.push(PT('perio_mouth', 'تقليح الفم', 'mouth')); w.TREATMENTS.push(PT('perio_quad', 'كحت ربع', 'quadrant'));
  const c1 = await box(46, G1), c3 = await box(46, G3);
  r.suggestClinicPerio = c1.join() === 'perio_tooth,__other' && c3.indexOf('perio_tooth') > -1 && c3.indexOf(ext) > -1 && c3.indexOf('perio_mouth') < 0 && c3.indexOf('perio_quad') < 0;
  set({ '46': row(G3) });
  await w.openToothModal(46, 'O'); w.pickToothTreatment(ext, 'قلع'); w.pickStatus('planned'); log.length = 0; await w.saveToothTreatment();
  const xu = wr('teeth_status').filter(x => x.op === 'upsert' && x.payload && x.payload.treatment_key === ext);
  r.linksToPlannedExtraction = xu.length === 1 && /(^|,)FURC:cond-furcation-3(,|$)/.test(String(xu[0].payload.dx_key || ''));

  /* مرايا المراقبة: صفُّ المفترق ليس «مراقبةً بموعد» بأي صفحة (مفتاحُه cond-) */
  r.neverAWatch = /function prmIsLibraryCondKey\(key\) \{\n  return \/\^cond-\/\.test\(String\(key \|\| ''\)\);/.test(F['patients.html']) && defs.every(d => /^cond-/.test(d.id))
    && /if \(s === COND_SURFACE \|\| isConditionKey\(teethMap\[n\]\[s\]\)\) return;/.test(F['pp-dental.js']);

  /* ⑪ الهجرة */
  const MG = F['migrations/314_furcation_surface.sql'], chk = MG.split('ALTER TABLE public.teeth_status ADD CONSTRAINT teeth_status_surface_check')[1] || '';
  r.migration = /'VENEER'::text, 'FURC'::text\n/.test(chk) && /'COND'::text, 'SN'::text, 'DENTURE'::text/.test(chk) && /'P1P2'::text, 'P1P3'::text, 'P2P3'::text, 'P1P2P3'::text/.test(chk)
    && /\(surface ~ '\^M\?\[OI\]\?D\?B\?L\?V\?\$'::text\) AND \(surface <> ''::text\)/.test(chk) && !/ledger_sessions\s+(DROP|ADD)/.test(MG) && /^BEGIN;$/m.test(MG) && /^COMMIT;$/m.test(MG);
  r.migrationWired = /^    'migrations\/314_furcation_surface\.sql',/m.test(F['scripts/db-bootstrap.py']) && /'VENEER'::"text", 'FURC'::"text"\]/.test(F['db/schema.sql'])
    && (F['db/schema.sql'].match(/'FURC'::"text"/g) || []).length === 1 && /prove-furcation\.js" --self-test/.test(F['scripts/validate.sh']) && /\|VENEER\|FURC\|/.test(F['scripts/dom-smoke/chart-modes-boot.js']);

  /* ⑫ الإنجليزية */
  const t = engine(F), noAr = (s) => { const o = t(s); return o != null && !/[؀-ۿ]/.test(o); };
  r.english = t('إصابة مفترق الجذور (درجة I)') === 'Furcation involvement (grade I)' && t('إصابة مفترق الجذور (درجة II)') === 'Furcation involvement (grade II)'
    && t('إصابة مفترق الجذور (درجة III)') === 'Furcation involvement (grade III)' && t('بين الجذور') === 'Between the roots'
    && t('إصابة مفترق الجذور (درجة II) — السن 36 (بين الجذور)') === 'Furcation involvement (grade II) — Tooth 36 (Between the roots)'
    && t('إصابة مفترق الجذور (درجة III) — بين الجذور') === 'Furcation involvement (grade III) — Between the roots'
    && t('إصابة مفترق الجذور (درجة III) — بين الجذور · تموّت لب — كل الجذور') === 'Furcation involvement (grade III) — Between the roots · Pulp necrosis — All roots'
    && t('🔬 إزالة تشخيص «إصابة مفترق الجذور (درجة III)» — بين الجذور') === '🔬 Remove diagnosis «Furcation involvement (grade III)» — Between the roots'
    && noAr('🔬 إصابة مفترق الجذور تُسجَّل على سنٍّ متعدّد الجذور (الأرحاء والضاحك الأول العلوي)');
  return r;
}

/* ⑬ الفحص الأولي على قاعدةٍ وهمية (عُدّةُ chart-modes-boot — قيدُ السطح الحيّ مُحاكى فيها): الختمُ على خانة المفترق أيّاً كان المنقور،
   الدرجةُ تستبدل صفَّها، النقرةُ الثانية تزيله، «تراجع» يعيد ما كان، والسنُّ بجذرٍ واحد يُرفض بلا كتابة. */
async function exam(F) {
  const CM = require('./dom-smoke/chart-modes-boot.js');
  const w = await CM.boot({ 'pp-dental.js': F['pp-dental.js'], 'pp-modules.js': F['pp-modules.js'] }), r = {};
  w.eval('loadTreatmentsFromSupabase = function(){ return Promise.resolve(); };');
  if (!w.document.getElementById('watchDueBanner')) { const b = w.document.createElement('div'); b.id = 'watchDueBanner'; w.document.body.appendChild(b); }
  const did = w.eval('currentUser.id'), pid = w.eval('patientId');
  const start = async (seed) => {
    if (w.eval('window.__examMode')) await w.toggleExamMode();
    w.__DB.teeth_status = []; w.__DB.ledger_sessions = []; w.eval('teethMap = {}; sessions = []; window.teethDx = {}; teethDx = window.teethDx;');
    for (const n in seed) for (const sf in seed[n]) {
      w.__DB.teeth_status.push({ doctor_id: did, patient_id: pid, tooth_num: n, surface: sf, treatment_key: seed[n][sf], status: 'condition', provider_id: 'dX', review_at: null, dx_key: null });
      w.eval(`(function(){ var m = teethMap['${n}'] = teethMap['${n}'] || {}; m['${sf}'] = '${seed[n][sf]}'; (m.__status = m.__status || {})['${sf}'] = 'condition'; })()`);
    }
    await w.toggleExamMode(); w.__TOASTS.length = 0;
  };
  const rows = () => w.__DB.teeth_status.map(x => `${x.tooth_num}/${x.surface}=${x.treatment_key}:${x.status}`).sort().join(' ');
  const go = async (key, ...clicks) => { w.examPick(key); for (const c of clicks) await w.examStamp(c[0], c[1]); };
  await start({}); await go(G2, [36, 'O']); const a = rows();
  await go(G2, [46, 'R1']); await go(G2, [16, 'WHOLE']); const b = rows();
  r.examStampsTheSlot = a === '36/FURC=cond-furcation-2:condition' && b === '16/FURC=cond-furcation-2:condition 36/FURC=cond-furcation-2:condition 46/FURC=cond-furcation-2:condition'
    && w.__DB.ledger_sessions.length === 0;
  await start({ 36: { COND: 'cond-pulp-necrosis', R1: 'cond-abscess', FURC: G1 } }); await go(G3, [36, 'B']);
  r.examGradeReplacesOnlyItsRow = rows() === '36/COND=cond-pulp-necrosis:condition 36/FURC=cond-furcation-3:condition 36/R1=cond-abscess:condition';
  await w.examUndo();
  r.examUndoRestores = rows() === '36/COND=cond-pulp-necrosis:condition 36/FURC=cond-furcation-1:condition 36/R1=cond-abscess:condition';
  await start({ 36: { FURC: G2, COND: 'cond-pulp-necrosis' } }); await go(G2, [36, 'O']);
  r.examSecondClickRemoves = rows() === '36/COND=cond-pulp-necrosis:condition';
  await start({}); await go(G1, [11, 'I'], [45, 'O']);
  r.examRefusesSingleRoot = rows() === '' && w.__TOASTS.some(t => /متعدّد الجذور/.test(t)) && w.eval('examCount') === 0;
  if (w.eval('window.__examMode')) await w.toggleExamMode();
  return r;
}

(async () => {
  const res = Object.assign(await measure(await boot(LIVE, 'live'), LIVE), await exam(LIVE));
  const keys = Object.keys(res), bad = keys.filter(k => !res[k]);
  if (bad.length || process.argv.indexOf('--verbose') > -1) keys.forEach(k => console.log((res[k] ? '  ✓ ' : '  ✗ ') + k));
  if (bad.length) { console.log(`prove-furcation ❌ ${keys.length - bad.length}/${keys.length}`); process.exit(1); }
  if (process.argv.indexOf('--self-test') < 0) { console.log(`prove-furcation ✅ ${keys.length} توكيداً`); return; }
  const MUT = [
    ['shares-the-tooth-slot', 'pp-dental.js', "    else if (tr && tr.cond_scope === 'furc') currentSurface = FURC_SURFACE;", "    else if (tr && tr.cond_scope === 'furc') currentSurface = COND_SURFACE;"],
    ['stays-on-clicked-surface', 'pp-dental.js', "    else if (tr && tr.cond_scope === 'furc') currentSurface = FURC_SURFACE;   /* M314: خانةُ المفترق أيّاً كان الموضعُ المنقور */\n", ""],
    ['offered-on-single-root', 'pp-dental.js', "    if (furcRefusal(n, t)) return false;", "    if (false) return false;"],
    ['refusal-never', 'pp-dental.js', "  return condRootList(num).length > 1 ? '' :", "  return condRootList(num).length > 0 ? '' :"],
    ['exam-allows-single-root', 'pp-modules.js', "  var _fuRe = (typeof furcRefusal === 'function') ? furcRefusal(n, t) : ''; if (_fuRe) return { ok: false, msg: '🔬 ' + _fuRe };", ""],
    ['exam-on-clicked-surface', 'pp-modules.js', "    else if (t.cond_scope === 'furc') s = FURC_SURFACE;   /* M314: خانةُ المفترق أيّاً كان الموضعُ المنقور */\n", ""],
    ['drawn-mid-crown', 'pp-dental.js', "    return { x: 50, y: _fy + 9, size: 18 };\n  }\n", "    return { x: 50, y: anat.crownTop + anat.crownH * 0.5, size: 18 };\n  }\n"],
    ['grade-one-closed', 'pp-dental.js', "(k === 'furc1' ? '' : ' Z');", "' Z';"],
    ['grade-three-hollow', 'pp-dental.js', "(k === 'furc3' ? c : (k === 'furc2' ? '#ffffff' : 'none'))", "(k === 'furc2' ? '#ffffff' : 'none')"],
    ['flipped-on-upper', 'pp-dental.js', "  if (k === 'furc1' || k === 'furc2' || k === 'furc3') noFlip = true;", ""],
    ['covers-the-pulp-symbol', 'pp-dental.js', "cond_grp === 'pulp') _an.y += 11;", "cond_grp === 'pulp') _an.y += 0;"],
    ['no-tooltip-row', 'pp-dental.js', "  if (sm[FURC_SURFACE] && getCondition(sm[FURC_SURFACE])) {   /* M314: تشخيصُ المفترق بخانته */", "  if (false) {   /* M314: تشخيصُ المفترق بخانته */"],
    ['site-called-a-surface', 'pp-dental.js', "  if (surface === FURC_SURFACE) return SURFACE_LABELS.FURC;   /* M314 */\n", ""],
    ['raw-code-label', 'pp-dental.js', "  'FURC': 'بين الجذور',   /* M314: خانةُ تشخيص «إصابة مفترق الجذور» */\n", ""],
    ['toast-says-surface', 'pp-dental.js', "  else if (currentSurface === FURC_SURFACE) areaLabelToast = 'تشخيص';   /* M314 */\n", ""],
    ['extraction-for-every-grade', 'pp-dental.js', "'cond-furcation-1': 'perio', 'cond-furcation-2': 'perio', 'cond-furcation-3': 'perio-ext'", "'cond-furcation-1': 'perio-ext', 'cond-furcation-2': 'perio-ext', 'cond-furcation-3': 'perio-ext'"],
    ['regional-suggested', 'pp-dental.js', "(c === 'periodontics' && tp !== 'quadrant' && tp !== 'arch' && tp !== 'mouth')", "(c === 'periodontics')"],
    ['no-auto-link', 'pp-dental.js', "(r.surface === COND_SURFACE || r.surface === FURC_SURFACE || /^R[123]$/.test(r.surface))", "(r.surface === COND_SURFACE || /^R[123]$/.test(r.surface))"],
    ['key-not-library-prefixed', 'pp-dental.js', "id:'cond-furcation-1', name:'إصابة مفترق الجذور (درجة I)',", "id:'furcation-1', name:'إصابة مفترق الجذور (درجة I)',"],
    ['not-a-diagnosis', 'pp-dental.js', "  { kind:'dx', grp:'furc', id:'cond-furcation-2',", "  { grp:'furc', id:'cond-furcation-2',"],
    ['mig-drops-a-surface', 'migrations/314_furcation_surface.sql', "'SPACER'::text, 'SOCKET'::text, 'COND'::text, 'SN'::text, 'DENTURE'::text,", "'SPACER'::text, 'SOCKET'::text, 'COND'::text, 'DENTURE'::text,"],
    ['mig-without-the-slot', 'migrations/314_furcation_surface.sql', "'VENEER'::text, 'FURC'::text\n", "'VENEER'::text\n"],
    ['mig-not-in-bootstrap', 'scripts/db-bootstrap.py', "    'migrations/314_furcation_surface.sql',", "    # 'migrations/314_furcation_surface.sql',"],
    ['schema-snapshot-stale', 'db/schema.sql', `'VENEER'::"text", 'FURC'::"text"]`, `'VENEER'::"text"]`],
    ['en-name-arabic', 'i18n-en.js', '      "إصابة مفترق الجذور (درجة II)": "Furcation involvement (grade II)",\n', ''],
    ['en-site-arabic', 'i18n-en.js', '      "بين الجذور": "Between the roots",\n', ''],
    ['not-in-the-gate', 'scripts/validate.sh', 'prove-furcation.js" --self-test', 'prove-furcation.js" --x']
  ];
  let bites = 0;
  for (const [name, file, a, b] of MUT) {
    if (LIVE[file].split(a).length !== 2) { console.error('✗ طفرة ' + name + ': المرساةُ ' + (LIVE[file].indexOf(a) < 0 ? 'غائبة' : 'غير فريدة')); process.exit(1); }
    const F = Object.assign({}, LIVE); F[file] = LIVE[file].replace(a, () => b);
    let fails;
    try { const mr = Object.assign(await measure(await boot(F, 'mut'), F), (file === 'pp-dental.js' || file === 'pp-modules.js') ? await exam(F) : {}); fails = Object.keys(mr).filter(k => !mr[k]); } catch (e) { fails = ['threw: ' + String(e && e.message).slice(0, 60)]; }
    if (fails.length) { bites++; if (process.argv.indexOf('--verbose') > -1) console.log('  🦷 ' + name + ' → ' + fails.slice(0, 4).join(', ')); }
    else console.error('  ✗ طفرة ' + name + ' مرّت بلا أثر');
  }
  console.log(`prove-furcation ${bites === MUT.length ? '✅' : '❌'} ${keys.length} توكيداً · ${bites}/${MUT.length} طفرات تعضّ`);
  if (bites !== MUT.length) process.exit(1);
})().catch(e => { console.error('prove-furcation ❌', e); process.exit(1); });
