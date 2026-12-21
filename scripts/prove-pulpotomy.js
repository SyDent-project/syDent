#!/usr/bin/env node
/* v837 (M235) — مثبتُ «بتر لب يُرسم حجرةَ اللب» (قرار المالك 30 ت٢ 2026 «ابدا» بعد مراجعة Open Dental · Dentrix Ascend والبروتوتايب):
   • علاجُ «السن كاملاً» الموسوم treatments.pulpotomy يُرسم حجرةَ اللب وحدها (بلا قنوات) بدل الحلقة حول السن · الحالةُ بالشكل (v595)
     من txPathAttrs نفسِها · فوق أسطح التاج تحت غسلة التاج · لا يلتقط النقر · لا شيء إطباقياً (كالمعالجة اللبية)
   • معالجةٌ جذرية على كل الجذور تغلب رسمَه (حجرتُها وقنواتُها) ويبقى بالتلميح؛ جذرٌ واحد ⇒ الحجرةُ للبتر والقناةُ للاستئصال
   • التلميح «حجرة اللب: …» · بلا الوسم (قبل الهجرة) وعلاجاتُ «السن كاملاً» الأخرى = الحلقةُ حرفياً
   • صفحةُ العلاجات: «بتر لب» المرجعي محمي و«يطبَّق على» مقفول · النسخُ حرّة · البلاطةُ ذهاباً وإياباً · الحفظُ والاستعادة
   • الهجرة 235: عمودٌ + قيد · وسمُ الكتالوج · الدالةُ M233 حرفياً + العمود · التسجيلُ والمطابقة · الإنجليزية
   يحمّل عُدّةَ dom-smoke الحقيقية بـjsdom ويشغّل buildTooth الحيّة، ثم --self-test: كلُّ طفرةٍ يجب أن تُحمرّ توكيداً (#342). */
const fs = require('fs'), path = require('path'), cp = require('child_process'), vm = require('vm');
const ROOT = path.resolve(__dirname, '..');
let jsdomOk = true; try { require.resolve('jsdom'); } catch (e) { jsdomOk = false; }
if (!jsdomOk) { console.warn('⚠️  jsdom غائبة — تخطّي مثبت بتر اللب (npm install jsdom --no-save)'); process.exit(0); }
const { JSDOM, VirtualConsole } = require('jsdom');
cp.execFileSync('node', [path.join(__dirname, 'dom-smoke', 'build-harness.js')], { stdio: 'ignore' });
const HARNESS = fs.readFileSync(path.join(__dirname, 'dom-smoke', '.out', 'harness.html'), 'utf8');
const FILES = ['pp-dental.js', 'pp-core.js', 'treatments.html', 'i18n-en.js', 'theme.js', 'migrations/235_pulpotomy_chamber.sql', 'migrations/233_root_posts.sql',
  'scripts/db-bootstrap.py', 'scripts/check-catalog-parity.js', 'scripts/validate.sh'];
const LIVE = {}; FILES.forEach(f => { LIVE[f] = fs.readFileSync(path.join(ROOT, f), 'utf8'); });
const PTM = 'pedo-pulpotomy', PCT = 'pct_t', XR = 'xray_t', C_PTM = '#f472b6', S_PTM = '#be185d';

function boot(src, label) {
  const tmp = path.join(__dirname, 'dom-smoke', '.out', 'pp-dental.pulpotomy-' + label + '.js');
  fs.writeFileSync(tmp, src);
  const html = HARNESS.split('file://' + ROOT + '/pp-dental.js').join('file://' + tmp).replace(/<link rel="stylesheet"[^>]*>/g, '')
    .replace(/<script src="file:\/\/([^"]+)"><\/script>/g, (m, f) => '<script>' + fs.readFileSync(f, 'utf8').replace(/<\/script/gi, '<\\/script') + '</script>');
  const vc = new VirtualConsole(); vc.on('jsdomError', () => {});
  const dom = new JSDOM(html, { runScripts: 'dangerously', pretendToBeVisual: true, virtualConsole: vc, url: 'http://localhost/' });
  return new Promise(res => dom.window.addEventListener('load', () => setTimeout(() => res(dom.window), 50)));
}
const T = (key, name, fill, stroke, tp, extra) => Object.assign({ treatment_key: key, id: key, name, label: name, fill, stroke, price: 0, target_part: tp, category: 'pediatric', is_active: true, is_favorite: true,
  needs_lab: false, post_extraction: false, dentition_scope: 'all', accepts_units: false, currency: 'SYP', price_overrides: {}, default_note: '', completion_note: '', layman_name: '' }, extra || {});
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

function measure(w, F) {
  const r = {};
  const P = (h) => new w.DOMParser().parseFromString(h.slice(h.indexOf('<svg'), h.lastIndexOf('</svg>') + 6), 'image/svg+xml');
  const ptm = T(PTM, 'بتر لب', C_PTM, S_PTM, 'whole', { pulpotomy: true, dentition_scope: 'primary' });
  w.TREATMENTS.push(ptm, T(PCT, 'استئصال لب لبني', '#be185d', '#831843', 'root'), T(XR, 'أشعة', '#a3a3a3', '#6b6b6b', 'whole'));
  const set = (m) => { w.teethMap = m; const t = w.rebuildToothMaps(); w.T_FILL = t.fill; w.T_STROKE = t.stroke; w.T_LABEL = t.label; };
  const up = n => { const q = Math.floor(n / 10); return q === 1 || q === 2 || q === 5 || q === 6; };
  const html = (n) => w.buildTooth(n, w.chartFilterSM(w.teethMap[String(n)] || {}), up(n));
  const tooth = (n) => P(html(n));
  const pt = d => Array.from(d.querySelectorAll('path.tx-pulpotomy'));
  const ptLine = d => Array.from(d.querySelectorAll('path.tx-pulpotomy-line'));
  const ring = (d, col) => Array.from(d.querySelectorAll('path')).filter(p => p.getAttribute('fill') === 'none' && p.getAttribute('stroke') === col && !p.getAttribute('class'));
  const parts = p => p ? (p.getAttribute('d').match(/Z/g) || []).length : 0;
  const box = s => { const v = (s.match(/-?\d+(?:\.\d+)?/g) || []).map(Number), xs = v.filter((x, i) => !(i % 2)), ys = v.filter((x, i) => i % 2); return { x0: Math.min.apply(null, xs), x1: Math.max.apply(null, xs), y0: Math.min.apply(null, ys), y1: Math.max.apply(null, ys) }; };
  const W = (st) => ({ WHOLE: PTM, __status: { WHOLE: st || 'completed' } });
  const TEETH = [55, 54, 64, 74, 75, 85, 52, 53, 51, 11, 36, 16];

  /* ① الرسم: حجرةٌ وحدها بدل الحلقة، داخل التاج فوق فوهات القنوات */
  const m = {}; TEETH.forEach(n => { m[String(n)] = W('completed'); }); set(m);
  const D = {}; TEETH.forEach(n => { D[n] = tooth(n); });
  r.chamberInsteadOfRing = TEETH.every(n => pt(D[n]).length === 1 && parts(pt(D[n])[0]) === 1 && ring(D[n], C_PTM).length === 0 && !D[n].querySelector('.tx-pulp')
    && pt(D[n])[0].getAttribute('fill') === C_PTM && pt(D[n])[0].getAttribute('fill-opacity') === '0.85' && pt(D[n])[0].getAttribute('pointer-events') === 'none' && ptLine(D[n]).length === 0);
  r.sameChamberAsRootTreatment = TEETH.every(n => pt(D[n])[0].getAttribute('d') === w.pulpChamberD(w.toothAnatomy(n), n));
  r.chamberInsideCrown = TEETH.every(n => { const a = w.toothAnatomy(n), b = box(pt(D[n])[0].getAttribute('d')), cy = a.crownTop + a.crownH;
    return b.x0 >= a.cejL && b.x1 <= a.cejR && b.y0 >= a.crownTop + a.crownH * 0.3 && b.y1 <= cy + 4 && b.y1 >= cy - 2 && a.roots.every(rt => rt.canalTopCx >= b.x0 && rt.canalTopCx <= b.x1); });
  /* ② الحالةُ بالشكل — القاعدةُ نفسُها */
  const stCase = (st) => { set({ '75': W(st) }); const d = tooth(75); return { d, p: pt(d)[0], l: ptLine(d)[0] }; };
  const pl = stCase('planned'), eo = stCase('existing_other'), ec = stCase('existing_current'), rf = stCase('referred');
  const masked = c => { const id = (c.l.getAttribute('mask') || '').slice(5, -1), mk = c.d.querySelector('mask#' + id); return id === 'ptg75m' && !!mk && mk.querySelector('path').getAttribute('d') === c.p.getAttribute('d') && c.l.getAttribute('fill') === 'none' && c.l.getAttribute('pointer-events') === 'none'; };
  r.plannedHatched = !!pl.p && pl.p.getAttribute('fill') === 'url(#ptg75)' && !!pl.d.querySelector('pattern#ptg75') && !pl.p.getAttribute('stroke') && !!pl.l && pl.l.getAttribute('stroke') === S_PTM && !pl.l.getAttribute('stroke-dasharray') && masked(pl);
  r.otherClinicDashed = !!eo.p && eo.p.getAttribute('fill-opacity') === '0.38' && !!eo.l && eo.l.getAttribute('stroke-dasharray') === '2.2 2' && masked(eo);
  r.referredDotted = !!rf.p && rf.p.getAttribute('fill-opacity') === '0.12' && !!rf.l && rf.l.getAttribute('stroke-dasharray') === '1.6 2.4' && masked(rf);
  r.existingCurrentLighter = !!ec.p && ec.p.getAttribute('fill-opacity') === '0.55' && !ec.l;
  r.sameStatusRule = ['completed', 'planned', 'existing_current', 'existing_other', 'existing', 'referred'].every(st => { set({ '75': W(st) }); const p = pt(tooth(75))[0], a = w.txPathAttrs(st, C_PTM, S_PTM, 'ptg75', 0.85).attrs;
    return ['fill', 'fill-opacity'].every(k => { const mm = new RegExp('(?:^| )' + k + '="([^"]*)"').exec(a); return (p.getAttribute(k) || null) === (mm ? mm[1] : null); }); });
  /* ③ بلا الوسم، وعلاجاتُ «السن كاملاً» الأخرى = الحلقة حرفياً */
  set({ '75': { WHOLE: XR, __status: { WHOLE: 'planned' } } }); const xr = tooth(75);
  ptm.pulpotomy = false; set({ '74': W('completed') }); const un = tooth(74); const unHtml = html(74); ptm.pulpotomy = true;
  r.otherWholeKeepsRing = pt(xr).length === 0 && ring(xr, '#a3a3a3').length >= 2 && ring(xr, '#a3a3a3').every(p => p.getAttribute('stroke-dasharray') === '5 3')
    && pt(un).length === 0 && ring(un, C_PTM).length >= 2 && unHtml.indexOf('<b>السن كاملاً:</b> بتر لب') > -1;
  /* ④ مع الاستئصال: كلُّ الجذور يغلب · جذرٌ واحد يتعايش */
  set({ '65': { WHOLE: PTM, R1R2R3: PCT, __status: { WHOLE: 'completed', R1R2R3: 'planned' } }, '85': { WHOLE: PTM, R1: PCT, __status: { WHOLE: 'completed', R1: 'completed' } } });
  const a65 = tooth(65), a85 = tooth(85), h65 = html(65);
  r.fullPulpectomyWins = pt(a65).length === 0 && a65.querySelectorAll('path.tx-pulp').length === 1 && ring(a65, C_PTM).length === 0 && h65.indexOf('<b>حجرة اللب:</b> بتر لب') > -1;
  r.partialPulpectomyCoexists = pt(a85).length === 1 && !a85.querySelector('.tx-pulp') && Array.from(a85.querySelectorAll('path')).some(p => p.getAttribute('fill') === '#be185d' && !p.getAttribute('class'));
  /* ⑤ الطبقات · التلميح · الإطباقي · المعرّفات */
  set({ '55': { WHOLE: PTM, CROWN_FULL: 'crown', O: 'custom_1781292854422', __status: { WHOLE: 'completed', CROWN_FULL: 'completed', O: 'completed' } } });
  const h55 = html(55), iP = h55.indexOf('class="tx-pulpotomy"');
  r.layering = iP > -1 && iP > h55.lastIndexOf('class="crown-surface"') && iP > h55.lastIndexOf('class="gum-line"') && iP < h55.lastIndexOf('fill="#fb923c"');
  r.tooltipLabel = h55.indexOf('<b>حجرة اللب:</b> بتر لب') > -1 && h55.indexOf('<b>السن كاملاً:</b>') === -1;
  set({ '75': W('completed'), '74': { WHOLE: XR, __status: { WHOLE: 'completed' } } });
  const o75 = w.buildOcclusalTooth(75, w.teethMap['75'], false), o74 = w.buildOcclusalTooth(74, w.teethMap['74'], false);
  r.occlusalNothing = o75.indexOf('stroke="' + C_PTM + '"') === -1 && o75.indexOf('tx-pulpotomy') === -1 && o74.indexOf('stroke="#a3a3a3"') > -1;
  set({ '75': W('planned'), '85': W('planned') });
  const i75 = Array.from(tooth(75).querySelectorAll('[id]')).map(e => e.id), i85 = Array.from(tooth(85).querySelectorAll('[id]')).map(e => e.id);
  r.idsPerTooth = i75.indexOf('ptg75') > -1 && i75.indexOf('ptg75m') > -1 && !i75.some(x => i85.indexOf(x) > -1);
  r.noJsErrors = (w.__ERRORS || []).length === 0;

  /* ⑥ التحميل وصفحة العلاجات */
  const CO = F['pp-core.js'], TH = F['treatments.html'];
  r.loaderKeepsTag = / pulpotomy: t\.pulpotomy === true,/.test(CO);
  let fx = null;
  try { const c = {}; vm.createContext(c);
    vm.runInContext("var ROOT_POST_KEYS = " + (TH.match(/var ROOT_POST_KEYS = (\{[^}]*\});/) || [0, '{}'])[1] + ";\n" + (TH.match(/function _normRootPost\(v\) \{[^\n]*\}/) || [''])[0] + '\n' + (TH.match(/function _normDentSvc\(v\) \{[^\n]*\}/) || [''])[0] + '\n'
      + cutFn(TH, 'isRootPostDefault') + '\n' + cutFn(TH, 'isSpacerTreatment') + '\n' + cutFn(TH, 'isProtectedTreatment') + '\n' + cutFn(TH, 'uiTargetOf') + '\n' + cutFn(TH, 'dbTargetOf')
      + '\nthis.fx = { prot: isProtectedTreatment, ui: uiTargetOf, db: dbTargetOf };', c); fx = c.fx; } catch (e) { fx = null; }
  const J = x => JSON.stringify(x);
  r.catalogPulpotomyProtected = !!fx && fx.prot({ treatment_key: PTM, target_part: 'whole', pulpotomy: true, category: 'pediatric', name: 'بتر لب' }) === true;
  r.othersStayFree = !!fx && fx.prot({ treatment_key: 'custom_9', target_part: 'whole', pulpotomy: true, category: 'pediatric', name: 'بتر لب MTA' }) === false
    && fx.prot({ treatment_key: PTM, target_part: 'whole', pulpotomy: false, category: 'pediatric', name: 'بتر لب' }) === false
    && fx.prot({ treatment_key: PTM, target_part: 'crown', pulpotomy: true, category: 'pediatric', name: 'x' }) === false
    && fx.prot({ treatment_key: 'xray', target_part: 'whole', category: 'diagnostic', name: 'أشعة' }) === false;
  r.tileRoundTrip = !!fx && fx.ui({ target_part: 'whole', pulpotomy: true }) === 'pulpotomy' && fx.ui({ target_part: 'whole', pulpotomy: false }) === 'whole' && fx.ui({ target_part: 'whole' }) === 'whole'
    && fx.ui({ target_part: 'crown', pulpotomy: true }) === 'crown' && J(fx.db('pulpotomy')) === J({ target_part: 'whole', denture_svc: null, pulpotomy: true })
    && J(fx.db('whole')) === J({ target_part: 'whole', denture_svc: null }) && ['pulpotomy', 'whole', 'post_fiber', 'root', 'crown'].every(t => fx.ui(fx.db(t)) === t);
  r.tileMarkup = /<div class="target-opt" data-target="pulpotomy" data-m235 style="display:none;">/.test(TH) && TH.indexOf('data-target="pulpotomy"') > TH.indexOf('data-target="whole"')
    && /<div class="target-sub">أشعة، استشارة<\/div>/.test(TH) && !/أشعة، بتر لب/.test(TH)
    && /window\.__m235T = !!\(data && data\.length && Object\.prototype\.hasOwnProperty\.call\(data\[0\], 'pulpotomy'\)\);\n  syncPulpotomyTile\(\);/.test(TH)
    && /for \(var i = 0; i < ts\.length; i\+\+\) ts\[i\]\.style\.display = window\.__m235T \? '' : 'none';/.test(TH) && /      pulpotomy: t\.pulpotomy === true,   \/\* M235 \*\//.test(TH);
  r.savePersistsTag = /if \(window\.__m235T\) updatePayload\.pulpotomy = _savedDb\.pulpotomy === true \? true : null;/.test(TH)
    && /if \(window\.__m235T\) insertPayload\.pulpotomy = dbTargetOf\(pickedTarget\)\.pulpotomy === true \? true : null;/.test(TH);
  r.restoreWithoutColumn = /if \(res\.error && \/pulpotomy\/i\.test\(res\.error\.message \|\| ''\)\) \{\n    rows\.forEach\(function\(r\)\{ delete r\.pulpotomy; \}\);\n    res = await window\.sb\.from\('treatments'\)\.insert\(rows\);/.test(TH);
  let cat = null; try { const c2 = {}; vm.createContext(c2); const i = TH.indexOf('const CLINIC_CATALOG = ['), j = TH.indexOf('];', i); vm.runInContext(TH.slice(i, j + 2) + '; this.c = CLINIC_CATALOG;', c2); cat = c2.c; } catch (e) { cat = null; }
  /* M236 (30/11): «تحضير» left the default catalog · M262 (12/12): 41 rows (amalgam out, two rows in before it) ⇒ pulpotomy at index 24 */
  r.catalogTag = !!cat && cat.length === 52 /* M281: +6 خدمات موقع الزرع · M283: +«دعامة على زرعة» · M287: +الفينيران · M289: +Inlay وOnlay */ && cat.filter(x => x.pulpotomy === true).length === 1 && cat[24].treatment_key === PTM && cat[24].pulpotomy === true && cat[24].target_part === 'whole' && cat[24].dentition_scope === 'primary';

  /* ⑦ الهجرة 235 */
  const G = F['migrations/235_pulpotomy_chamber.sql'], G3 = F['migrations/233_root_posts.sql'], Gc = G.split('\n').filter(l => !/^\s*--/.test(l)).join('\n');
  r.migColumn = /ALTER TABLE public\.treatments ADD COLUMN IF NOT EXISTS pulpotomy boolean;/.test(G) && /CHECK \(pulpotomy IS NOT TRUE OR target_part = 'whole'\);/.test(G)
    && /UPDATE public\.treatments\s+SET pulpotomy = true\s+WHERE treatment_key = 'pedo-pulpotomy' AND target_part = 'whole' AND pulpotomy IS NULL;/.test(G) && (Gc.match(/UPDATE public\./g) || []).length === 1;
  const fnOf = t => { const a = t.indexOf('CREATE OR REPLACE FUNCTION public.handle_new_doctor()'), b = t.indexOf('$function$;', a); return (a > -1 && b > a) ? t.slice(a, b + 11) : ''; };
  const f5 = fnOf(G), f3 = fnOf(G3);
  const back = f5.replace('dentition_scope, denture_svc, root_post, pulpotomy)', 'dentition_scope, denture_svc, root_post)').replace(/, (NULL|true)\)(,?)\n/g, ')$2\n');
  r.migFunctionIsM233PlusColumn = !!f5 && back === f3 && (f5.match(/\n    \(NEW\.id, '/g) || []).length === 41 && (f5.match(/, true\)/g) || []).length === 1
    && /\(NEW\.id, 'pedo-pulpotomy',[^\n]*, true\),\n/.test(f5) && (f5.match(/, NULL\)[,\n]/g) || []).length === 40;
  r.migSafe = /^\s*BEGIN;[\s\S]*COMMIT;\s*$/.test(Gc.replace(/\$function\$[\s\S]*?\$function\$/, '')) && !/GRANT |DROP (TABLE|COLUMN|FUNCTION)|ledger_|payment/i.test(Gc.replace(/\$function\$[\s\S]*?\$function\$/, ''))
    && /EXCEPTION WHEN OTHERS THEN/.test(G) && /SECURITY DEFINER\s+SET search_path TO 'public'/.test(G);
  r.migWired = /'migrations\/234_legacy_posts_to_post_surfaces\.sql',[^\n]*\n\s*'migrations\/235_pulpotomy_chamber\.sql',/.test(F['scripts/db-bootstrap.py'])
    && /FIELDS\.push\('pulpotomy'\);/.test(F['scripts/check-catalog-parity.js']) && /f === 'pulpotomy'/.test(F['scripts/check-catalog-parity.js'])
    && /prove-pulpotomy\.js" --self-test/.test(F['scripts/validate.sh']);

  /* ⑧ الإنجليزية */
  const t = engine(F);
  r.english = t('حجرة اللب') === 'Pulp chamber' && t('حجرة اللب (بتر لب)') === 'Pulp chamber (pulpotomy)' && t('حجرة اللب وحدها بلا قنوات') === 'The pulp chamber alone, no canals'
    && t('أشعة، استشارة') === 'X-ray, consultation' && t('بتر لب') === 'بتر لب';
  return r;
}

(async () => {
  const res = measure(await boot(LIVE['pp-dental.js'], 'live'), LIVE);
  const keys = Object.keys(res), bad = keys.filter(k => !res[k]);
  if (bad.length || process.argv.indexOf('--verbose') > -1) keys.forEach(k => console.log((res[k] ? '  ✓ ' : '  ✗ ') + k));
  if (bad.length) { console.log(`prove-pulpotomy ❌ ${keys.length - bad.length}/${keys.length}`); process.exit(1); }
  if (process.argv.indexOf('--self-test') < 0) { console.log(`prove-pulpotomy ✅ ${keys.length} توكيداً`); return; }
  const MUT = [
    ['tag-ignored', 'pp-dental.js', "wholeTreatObj.pulpotomy === true && !!anat.roots.length", "wholeTreatObj.pulpotomy === 'x' && !!anat.roots.length"],
    ['ring-still-drawn', 'pp-dental.js', "  if (hasWhole && !wholePulp) {   /* v837: بتر اللب حجرةٌ لا حلقة */", "  if (hasWhole) {   /* v837: بتر اللب حجرةٌ لا حلقة */"],
    ['behind-ring-still-drawn', 'pp-dental.js', "    if (hasWhole && !wholePulp && r.behind) {", "    if (hasWhole && r.behind) {"],
    ['chamber-not-drawn', 'pp-dental.js', "  if (!_pulpOwn && wholePulp) svg += txUnionSvg(", "  if (false) svg += txUnionSvg("],
    ['drawn-over-pulpectomy', 'pp-dental.js', "  if (!_pulpOwn && wholePulp) svg += txUnionSvg(", "  if (wholePulp) svg += txUnionSvg("],
    ['status-ignored', 'pp-dental.js', "svg += txUnionSvg(txStatusOf(sm, 'WHOLE'), wholeColor, T_STROKE[wholeT] || wholeColor, 'pt' + gid,", "svg += txUnionSvg('completed', wholeColor, T_STROKE[wholeT] || wholeColor, 'pt' + gid,"],
    ['shared-ids', 'pp-dental.js', "T_STROKE[wholeT] || wholeColor, 'pt' + gid, 0.85,", "T_STROKE[wholeT] || wholeColor, 'pt', 0.85,"],
    ['wrong-colour', 'pp-dental.js', "svg += txUnionSvg(txStatusOf(sm, 'WHOLE'), wholeColor, T_STROKE[wholeT] || wholeColor,", "svg += txUnionSvg(txStatusOf(sm, 'WHOLE'), T_STROKE[wholeT] || wholeColor, wholeColor,"],
    ['under-crown-surfaces', 'pp-dental.js', "  if (!_pulpOwn && wholePulp) svg += txUnionSvg(txStatusOf(sm, 'WHOLE'), wholeColor, T_STROKE[wholeT] || wholeColor, 'pt' + gid, 0.85, pulpChamberD(anat, num), 'tx-pulpotomy');   /* v837 */\n", ""],
    ['tooltip-old-label', 'pp-dental.js', "(wholePulp ? 'حجرة اللب' : 'السن كاملاً')", "('السن كاملاً')"],
    ['occlusal-ring', 'pp-dental.js', " && !((getTreatment(whole)||{}).pulpotomy === true);", ";"],
    ['loader-drops-tag', 'pp-core.js', " pulpotomy: t.pulpotomy === true,", " pulpotomy: false,"],
    ['catalog-deletable', 'treatments.html', "  if (t && t.treatment_key === 'pedo-pulpotomy' && t.pulpotomy === true && (t.target_part || '') === 'whole') return true;", ""],
    ['copies-protected', 'treatments.html', "  if (t && t.treatment_key === 'pedo-pulpotomy' && t.pulpotomy === true &&", "  if (t && t.pulpotomy === true &&"],
    ['tile-not-selected', 'treatments.html', "  if (tp === 'whole' && t && t.pulpotomy === true) return 'pulpotomy';", ""],
    ['tile-saves-plain-whole', 'treatments.html', "  if (ui === 'pulpotomy') return { target_part: 'whole', denture_svc: null, pulpotomy: true };", ""],
    ['tile-always-visible', 'treatments.html', "ts[i].style.display = window.__m235T ? '' : 'none';", "ts[i].style.display = '';"],
    ['update-drops-tag', 'treatments.html', "      if (window.__m235T) updatePayload.pulpotomy = _savedDb.pulpotomy === true ? true : null;", ""],
    ['insert-drops-tag', 'treatments.html', "      if (window.__m235T) insertPayload.pulpotomy = dbTargetOf(pickedTarget).pulpotomy === true ? true : null;", ""],
    ['restore-fails-without-column', 'treatments.html', "    rows.forEach(function(r){ delete r.pulpotomy; });", ""],
    ['catalog-untagged', 'treatments.html', ", pulpotomy:true },", " },"],
    ['mig-tag-on-any-target', 'migrations/235_pulpotomy_chamber.sql', "CHECK (pulpotomy IS NOT TRUE OR target_part = 'whole');", "CHECK (true);"],
    ['mig-tags-everything', 'migrations/235_pulpotomy_chamber.sql', " WHERE treatment_key = 'pedo-pulpotomy' AND target_part = 'whole' AND pulpotomy IS NULL;", " WHERE target_part = 'whole';"],
    ['mig-signup-untagged', 'migrations/235_pulpotomy_chamber.sql', "'علاج عصب السن اللبني', 'primary', NULL, NULL, true)", "'علاج عصب السن اللبني', 'primary', NULL, NULL, NULL)"],
    ['mig-function-drift', 'migrations/235_pulpotomy_chamber.sql', "EXCEPTION WHEN OTHERS THEN", "-- EXCEPTION WHEN OTHERS THEN"],
    ['mig-not-registered', 'scripts/db-bootstrap.py', "    'migrations/235_pulpotomy_chamber.sql',", "    #'migrations/235_pulpotomy_chamber.sql',"],
    ['en-missing', 'i18n-en.js', "    'حجرة اللب': 'Pulp chamber',\n", ""],
    ['en-tile-missing', 'i18n-en.js', "    'حجرة اللب (بتر لب)': 'Pulp chamber (pulpotomy)',\n", ""]
  ];
  let bites = 0;
  for (const [name, file, a, b] of MUT) {
    if (LIVE[file].split(a).length !== 2) { console.error('✗ طفرة ' + name + ': المرساةُ ' + (LIVE[file].indexOf(a) < 0 ? 'غائبة' : 'غير فريدة')); process.exit(1); }
    const F = Object.assign({}, LIVE); F[file] = LIVE[file].replace(a, () => b);
    let fails;
    try { const mr = measure(await boot(F['pp-dental.js'], 'mut'), F); fails = Object.keys(mr).filter(k => !mr[k]); } catch (e) { fails = ['threw: ' + String(e && e.message).slice(0, 60)]; }
    if (fails.length) { bites++; if (process.argv.indexOf('--verbose') > -1) console.log('  🦷 ' + name + ' → ' + fails.slice(0, 4).join(', ')); }
    else console.error('  ✗ طفرة ' + name + ' مرّت بلا أثر');
  }
  console.log(`prove-pulpotomy ${bites === MUT.length ? '✅' : '❌'} ${keys.length} توكيداً · ${bites}/${MUT.length} طفرات تعضّ`);
  if (bites !== MUT.length) process.exit(1);
})().catch(e => { console.error('prove-pulpotomy ❌', e); process.exit(1); });
