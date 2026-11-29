#!/usr/bin/env node
/* v833 — مثبتُ «حجرة اللب مع علاج الجذور» (قرار المالك 29 ت٢ 2026 «ابدا» بعد مراجعة Open Dental · Dentally · Dentrix Ascend
   والبروتوتايب الذي جرّبه): علاجٌ جذري يشمل **كلَّ** جذور السن يُرسم بحجرة اللب موصولةً بقنواته شكلاً واحداً؛ علاجُ جزءٍ من
   الجذور يبقى قناةً وحدها. رسمٌ فقط — لا بيانات ولا إدخال ولا نصوص.
   • القاعدة: كلُّ الجذور ⇒ حجرة · جزءٌ منها ⇒ لا · صاحبُ الحجرة (العلاجُ نفسُه على كل جذر بأقلّ حالاته إنجازاً، وإلا الصفُّ
     الكامل الظاهر على جذرٍ منه — معالجةٌ قديمة + إعادةُ جذر) · علاجاتٌ مختلفة ⇒ لا · الوتدُ والحالةُ على جذرٍ ليسا علاجَ قناة
   • الهندسة: داخل التاج، أرضيتُها عند عنق السن فوق فوهات القنوات كلِّها وموصولةٌ بها · القرنُ الإنسي أعلى · النابُ بقرنٍ واحد
   • الحالةُ بالشكل (v595) من txPathAttrs نفسِها: تعبئةٌ واحدة لا تغمق بالتراكب، وإطارٌ خارجي واحد مقنَّع
   • الطبقات: فوق أسطح التاج، تحت الوتد وغسلة التاج الكامل · لا تلتقط النقر · لا شيء بالمنظر الإطباقي
   يحمّل عُدّةَ dom-smoke الحقيقية بـjsdom ويشغّل buildTooth الحيّة، ثم --self-test: كلُّ طفرةٍ يجب أن تُحمرّ توكيداً (#342). */
const fs = require('fs'), path = require('path'), cp = require('child_process');
const ROOT = path.resolve(__dirname, '..');
let jsdomOk = true; try { require.resolve('jsdom'); } catch (e) { jsdomOk = false; }
if (!jsdomOk) { console.warn('⚠️  jsdom غائبة — تخطّي مثبت حجرة اللب (npm install jsdom --no-save)'); process.exit(0); }
const { JSDOM, VirtualConsole } = require('jsdom');
cp.execFileSync('node', [path.join(__dirname, 'dom-smoke', 'build-harness.js')], { stdio: 'ignore' });
const HARNESS = fs.readFileSync(path.join(__dirname, 'dom-smoke', '.out', 'harness.html'), 'utf8');
const LIVE = fs.readFileSync(path.join(ROOT, 'pp-dental.js'), 'utf8');
const VALIDATE = fs.readFileSync(path.join(__dirname, 'validate.sh'), 'utf8');

function boot(src, label) {
  const tmp = path.join(__dirname, 'dom-smoke', '.out', 'pp-dental.pulp-' + label + '.js');
  fs.writeFileSync(tmp, src);
  const html = HARNESS.split('file://' + ROOT + '/pp-dental.js').join('file://' + tmp).replace(/<link rel="stylesheet"[^>]*>/g, '')
    .replace(/<script src="file:\/\/([^"]+)"><\/script>/g, (m, f) => '<script>' + fs.readFileSync(f, 'utf8').replace(/<\/script/gi, '<\\/script') + '</script>');
  const vc = new VirtualConsole(); vc.on('jsdomError', () => {});
  const dom = new JSDOM(html, { runScripts: 'dangerously', pretendToBeVisual: true, virtualConsole: vc, url: 'http://localhost/' });
  return new Promise(res => dom.window.addEventListener('load', () => setTimeout(() => res(dom.window), 50)));
}
const T = (key, fill, stroke, tp, extra) => Object.assign({ treatment_key: key, id: key, name: key, label: key, fill, stroke, price: 0, target_part: tp, category: 'endodontics', is_active: true, is_favorite: true,
  needs_lab: false, post_extraction: false, dentition_scope: 'all', accepts_units: false, currency: 'SYP', price_overrides: {}, default_note: '', completion_note: '', layman_name: '' }, extra || {});
const RCT = 'rct_t', RET = 'ret_t', PCT = 'pct_t', FIB = 'fib_t', BOTH = 'both_t', C_RCT = '#a78bfa', S_RCT = '#6d28d9', C_RET = '#00f2a1';

function measure(w) {
  const r = {};
  const P = (h) => new w.DOMParser().parseFromString(h.slice(h.indexOf('<svg'), h.lastIndexOf('</svg>') + 6), 'image/svg+xml');
  w.TREATMENTS.push(T(RCT, C_RCT, S_RCT, 'root'), T(RET, C_RET, '#00a971', 'root'), T(PCT, '#be185d', '#831843', 'root'),
    T(FIB, '#999999', '#6b6b6b', 'root', { root_post: 'fiber' }), T(BOTH, '#123456', '#0a0a0a', 'both'));
  const set = (m) => { w.teethMap = m; const t = w.rebuildToothMaps(); w.T_FILL = t.fill; w.T_STROKE = t.stroke; w.T_LABEL = t.label; };
  const up = n => { const q = Math.floor(n / 10); return q === 1 || q === 2 || q === 5 || q === 6; };
  const html = (n) => w.buildTooth(n, w.chartFilterSM(w.teethMap[String(n)] || {}), up(n));
  const tooth = (n) => P(html(n));
  const pulp = d => Array.from(d.querySelectorAll('path.tx-pulp'));
  const line = d => Array.from(d.querySelectorAll('path.tx-pulp-line'));
  /* قناةٌ مرسومة وحدها (المسارُ القديم): مسارٌ بلا صنف، لونُه لونُ علاج جذرٍ أو تهشيرُه (pc…) */
  const lone = (d, col) => Array.from(d.querySelectorAll('path')).filter(p => !p.getAttribute('class') && !p.closest('clipPath') && !p.closest('mask')
    && (/^url\(#pc/.test(p.getAttribute('fill') || '') || (p.getAttribute('fill') === (col || C_RCT) && p.getAttribute('pointer-events') === 'none')));
  const parts = p => p ? (p.getAttribute('d').match(/Z/g) || []).length : 0;
  const sub = (p, i) => p.getAttribute('d').split('Z')[i] || '';
  const pts = s => (s.match(/-?\d+(?:\.\d+)?/g) || []).map(Number).reduce((a, v, i) => { if (i % 2) a[a.length - 1].y = v; else a.push({ x: v }); return a; }, []);
  const box = s => { const p = pts(s), xs = p.map(q => q.x), ys = p.map(q => q.y); return { x0: Math.min.apply(null, xs), x1: Math.max.apply(null, xs), y0: Math.min.apply(null, ys), y1: Math.max.apply(null, ys), p }; };
  const all = n => w.toothAnatomy(n).roots.map(x => x.key).sort().join('');
  const full = (n, st, k) => ({ [all(n)]: k || RCT, __status: { [all(n)]: st || 'completed' } });

  /* ① القاعدة: كلُّ الجذور ⇒ شكلٌ واحد (الحجرة + قناةٌ لكل جذر) */
  set({ '11': full(11), '13': full(13), '14': full(14), '15': full(15), '16': full(16), '36': full(36), '47': full(47), '75': full(75, 'completed', PCT), '26': full(26), '31': full(31) });
  const D = {}; [11, 13, 14, 15, 16, 36, 47, 75, 26, 31].forEach(n => { D[n] = tooth(n); });
  r.allRootsOneShape = [11, 13, 15, 31].every(n => pulp(D[n]).length === 1 && parts(pulp(D[n])[0]) === 2 && lone(D[n]).length === 0)
    && [14, 36, 47].every(n => pulp(D[n]).length === 1 && parts(pulp(D[n])[0]) === 3 && lone(D[n]).length === 0)
    && [16, 26].every(n => pulp(D[n]).length === 1 && parts(pulp(D[n])[0]) === 4 && lone(D[n]).length === 0)
    && pulp(D[75]).length === 1 && parts(pulp(D[75])[0]) === 3 && pulp(D[75])[0].getAttribute('fill') === '#be185d';
  const p16 = pulp(D[16])[0];
  r.completedSolidNoOutline = !!p16 && p16.getAttribute('fill') === C_RCT && p16.getAttribute('fill-opacity') === '0.85' && !p16.getAttribute('stroke') && line(D[16]).length === 0
    && p16.getAttribute('pointer-events') === 'none' && !D[16].querySelector('mask');
  /* جزءٌ من الجذور ⇒ قناةٌ وحدها كما كانت */
  set({ '16': { R1: RCT, __status: { R1: 'completed' } }, '26': { R1R2: RCT, __status: { R1R2: 'planned' } }, '14': { R1: RCT, __status: { R1: 'completed' } }, '36': { R2: RCT, __status: { R2: 'existing_other' } }, '12': {} });
  const q16 = tooth(16), q26 = tooth(26), q14 = tooth(14), q36 = tooth(36);
  r.partialRootsUnchanged = pulp(q16).length === 0 && lone(q16).length === 1 && pulp(q26).length === 0 && lone(q26).length === 2 && lone(q26).every(p => /^url\(#pc/.test(p.getAttribute('fill')) && p.getAttribute('stroke') === S_RCT)
    && pulp(q14).length === 0 && lone(q14).length === 1 && pulp(q36).length === 0 && lone(q36).length === 1 && lone(q36)[0].getAttribute('stroke-dasharray') === '2.2 2'
    && pulp(tooth(12)).length === 0 && html(12).indexOf('tx-pulp') === -1;

  /* ② الهندسة */
  const geo = (n) => { const a = w.toothAnatomy(n), b = box(sub(pulp(D[n])[0], 0)), cy = a.crownTop + a.crownH; return { a, b, cy }; };
  r.chamberInsideCrown = [11, 13, 14, 15, 16, 36, 47, 75, 26, 31].every(n => { const g = geo(n);
    return g.b.x0 >= g.a.cejL + 1 && g.b.x1 <= g.a.cejR - 1 && g.b.y0 >= g.a.crownTop + g.a.crownH * 0.30 && g.b.y0 <= g.cy - g.a.crownH * 0.22 && g.b.y1 <= g.cy + 4 && g.b.y1 >= g.cy - 2; });
  r.chamberSpansOrifices = [14, 16, 36, 47, 75, 26].every(n => { const g = geo(n); return g.a.roots.every(rt => { const cw = (rt.canalTopW || 8) * 0.22; return g.b.x0 <= rt.canalTopCx - cw / 2 - 1 && g.b.x1 >= rt.canalTopCx + cw / 2 + 1; }); });
  /* كلُّ قناةٍ تبدأ داخل الحجرة (تراكبٌ رأسي عند أرضيتها، وفوهتُها ضمن عرضها) ⇒ لا فجوةَ بينهما */
  r.chamberJoinsCanals = [11, 13, 14, 15, 16, 36, 47, 75, 26, 31].every(n => { const p = pulp(D[n])[0], cb = box(sub(p, 0));
    for (let i = 1; i < parts(p); i++) { const c = box(sub(p, i)), top = c.p.filter(q => q.y <= c.y0 + 0.01);
      if (!(c.y0 <= cb.y1 - 0.5 && c.y0 >= cb.y1 - 3.5 && top.length >= 2 && top.every(q => q.x >= cb.x0 - 0.01 && q.x <= cb.x1 + 0.01))) return false; }
    return true; });
  /* القرنُ الإنسي أعلى: الربعان 1 و4 إنسيُّهما يمينَ الرسم، و2 و3 يسارَه */
  const horn = (n) => { const g = geo(n), mid = (g.b.x0 + g.b.x1) / 2; const l = Math.min.apply(null, g.b.p.filter(q => q.x < mid - 2).map(q => q.y)), rr = Math.min.apply(null, g.b.p.filter(q => q.x > mid + 2).map(q => q.y)); return { l, r: rr }; };
  r.mesialHornHigher = horn(16).r < horn(16).l - 1 && horn(26).l < horn(26).r - 1 && horn(36).l < horn(36).r - 1 && horn(47).r < horn(47).l - 1 && horn(11).r < horn(11).l - 0.3 && horn(31).l < horn(31).r - 0.3;
  r.canineSingleHorn = (sub(pulp(D[13])[0], 0).match(/C/g) || []).length === 4 && (sub(pulp(D[11])[0], 0).match(/C/g) || []).length === 6
    && (function () { const g = geo(13), top = g.b.p.filter(q => q.y <= g.b.y0 + 0.01); return top.length === 1 && Math.abs(top[0].x - g.a.roots[0].canalTopCx) <= 1.5; })();
  r.primaryChamberLarger = (function () { const a = geo(75), b = geo(36); return (a.b.y1 - a.b.y0) / a.a.crownH > (b.b.y1 - b.b.y0) / b.a.crownH + 0.03; })();
  r.deterministic = html(16) === html(16) && w.pulpChamberD(w.toothAnatomy(16), 16) === sub(p16, 0).trim() + ' Z' && w.pulpChamberD({ roots: [] }, 16) === '' && w.pulpChamberD({ roots: [{ key: 'R1' }] }, 11) === '';

  /* ③ الحالةُ بالشكل — من txPathAttrs نفسِها، تعبئةٌ بلا إطار + إطارٌ خارجي مقنَّع */
  const stCase = (st) => { set({ '36': full(36, st) }); const d = tooth(36); return { d, p: pulp(d)[0], l: line(d)[0] }; };
  const pl = stCase('planned'), eo = stCase('existing_other'), ec = stCase('existing_current'), rf = stCase('referred'), lg = stCase('existing');
  const maskOk = (c) => { const id = (c.l.getAttribute('mask') || '').slice(5, -1), m = c.d.querySelector('mask#' + id); return /^pug36m$/.test(id) && !!m && m.querySelector('path').getAttribute('d') === c.p.getAttribute('d') && m.querySelector('path').getAttribute('fill') === '#000'
    && m.querySelector('rect').getAttribute('fill') === '#fff' && m.getAttribute('maskUnits') === 'userSpaceOnUse' && c.l.getAttribute('d') === c.p.getAttribute('d') && c.l.getAttribute('fill') === 'none' && c.l.getAttribute('pointer-events') === 'none'; };
  r.plannedHatchedOneOutline = !!pl.p && /^url\(#pug36\)$/.test(pl.p.getAttribute('fill')) && !!pl.d.querySelector('pattern#pug36') && !pl.p.getAttribute('stroke') && !pl.p.getAttribute('stroke-width')
    && !!pl.l && pl.l.getAttribute('stroke') === S_RCT && pl.l.getAttribute('stroke-width') === '2.24' && !pl.l.getAttribute('stroke-dasharray') && maskOk(pl) && line(pl.d).length === 1 && lone(pl.d).length === 0;
  r.existingOtherDashedOutline = !!eo.p && eo.p.getAttribute('fill') === C_RCT && eo.p.getAttribute('fill-opacity') === '0.38' && !eo.p.getAttribute('stroke-dasharray') && !eo.p.getAttribute('stroke')
    && !!eo.l && eo.l.getAttribute('stroke-dasharray') === '2.2 2' && eo.l.getAttribute('stroke-width') === '1.6' && maskOk(eo)
    && !!lg.l && lg.l.getAttribute('stroke-dasharray') === '2.2 2' && lg.p.getAttribute('fill-opacity') === '0.38';
  r.referredDottedOutline = !!rf.p && rf.p.getAttribute('fill-opacity') === '0.12' && !!rf.l && rf.l.getAttribute('stroke-dasharray') === '1.6 2.4' && rf.l.getAttribute('stroke-width') === '2.24' && maskOk(rf);
  r.existingCurrentLighterNoOutline = !!ec.p && ec.p.getAttribute('fill-opacity') === '0.55' && !ec.l && !ec.d.querySelector('mask');
  r.sameRuleAsEveryTreatment = ['completed', 'planned', 'existing_current', 'existing_other', 'existing', 'referred'].every(st => { set({ '36': full(36, st) }); const p = pulp(tooth(36))[0], a = w.txPathAttrs(st, C_RCT, S_RCT, 'pug36', 0.85).attrs;
    return ['fill', 'fill-opacity'].every(k => { const m = new RegExp('(?:^| )' + k + '="([^"]*)"').exec(a); return (p.getAttribute(k) || null) === (m ? m[1] : null); }); });

  /* ④ صاحبُ الحجرة */
  set({ '26': { R1R2R3: RCT, R1: RET, __status: { R1R2R3: 'existing_other', R1: 'planned' } }, '16': { R1R2R3: RCT, R2: RET, __status: { R1R2R3: 'completed', R2: 'completed' } } });
  const o26 = tooth(26), op = pulp(o26)[0], oret = lone(o26, C_RET);
  r.oldFullPlusRetreatedRoot = !!op && op.getAttribute('fill') === C_RCT && op.getAttribute('fill-opacity') === '0.38' && parts(op) === 3 && line(o26).length === 1 && line(o26)[0].getAttribute('stroke-dasharray') === '2.2 2'
    && oret.length === 1 && /^url\(#pcg26R1\)$/.test(oret[0].getAttribute('fill')) && oret[0].getAttribute('stroke') === '#00a971'
    /* والحالةُ نفسُها لا تضمّ قناةَ علاجٍ آخر إلى الشكل */
    && (function () { const d = tooth(16), p = pulp(d)[0]; return !!p && parts(p) === 3 && p.getAttribute('fill') === C_RCT && lone(d, C_RET).length === 1 && lone(d, C_RET)[0].getAttribute('fill-opacity') === '0.85'; })();
  set({ '36': { R1: RCT, R2: RCT, __status: { R1: 'completed', R2: 'planned' } }, '46': { R1: RCT, R2: RCT, __status: { R1: 'completed', R2: 'completed' } },
        '16': { R1: RCT, R2: RCT, R3: RCT, __status: { R1: 'existing_other', R2: 'referred', R3: 'completed' } }, '47': { R1: RCT, R2: RCT, __status: { R1: 'existing_current', R2: 'existing_other' } } });
  const m36 = tooth(36), m46 = tooth(46), m16 = tooth(16), m47 = tooth(47);
  r.separateRowsLeastDone = pulp(m36).length === 1 && /^url\(#pug36\)$/.test(pulp(m36)[0].getAttribute('fill')) && parts(pulp(m36)[0]) === 2 && lone(m36).length === 1 && lone(m36)[0].getAttribute('fill') === C_RCT && lone(m36)[0].getAttribute('fill-opacity') === '0.85'
    && pulp(m46).length === 1 && parts(pulp(m46)[0]) === 3 && lone(m46).length === 0 && pulp(m46)[0].getAttribute('fill-opacity') === '0.85'
    && pulp(m16).length === 1 && pulp(m16)[0].getAttribute('fill-opacity') === '0.12' && parts(pulp(m16)[0]) === 2 && lone(m16).length === 2
    && pulp(m47).length === 1 && pulp(m47)[0].getAttribute('fill-opacity') === '0.38' && parts(pulp(m47)[0]) === 2;
  set({ '36': { R1: RCT, R2: RET, __status: { R1: 'completed', R2: 'completed' } }, '46': { R1R2: RCT, R1: RET, R2: PCT, __status: { R1R2: 'completed', R1: 'completed', R2: 'completed' } },
        '47': { R1R2: RCT, R1: RET, R2: RET, __status: { R1R2: 'existing_other', R1: 'planned', R2: 'planned' } } });
  const x36 = tooth(36), x46 = tooth(46), x47 = tooth(47);
  r.differentTreatmentsNoChamber = pulp(x36).length === 0 && lone(x36).length === 1 && lone(x36, C_RET).length === 1 && pulp(x46).length === 0 && html(46).indexOf('tx-pulp') === -1;
  r.hiddenFullRowDoesNotOwn = pulp(x47).length === 1 && /^url\(#pug47\)$/.test(pulp(x47)[0].getAttribute('fill')) && line(x47)[0].getAttribute('stroke') === '#00a971' && parts(pulp(x47)[0]) === 3;
  /* الوتدُ والحالةُ وعلاجُ «تاج وجذر» على جذرٍ ليست علاجَ قناة ⇒ الجذرُ خارج العلاج */
  set({ '46': { R1R2: FIB, __status: { R1R2: 'completed' } }, '36': { R1: RCT, R2: 'cond-apical', __status: { R1: 'completed', R2: 'condition' } }, '16': { R1R2R3: BOTH, __status: { R1R2R3: 'completed' } },
        '26': { R1R2R3: RCT, P3: FIB, CROWN_FULL: 'crown', O: 'custom_1781292854422', __status: { R1R2R3: 'completed', P3: 'completed', CROWN_FULL: 'completed', O: 'completed' } } });
  r.nonCanalRootsExcluded = pulp(tooth(46)).length === 0 && pulp(tooth(36)).length === 0 && lone(tooth(36)).length === 1 && pulp(tooth(16)).length === 0;

  /* ⑤ الطبقات: فوق أسطح التاج وخطّ اللثة، تحت الوتد وغسلة التاج الكامل؛ لا تلتقط النقر؛ لا شيء إطباقياً */
  const h26 = html(26), iP = h26.indexOf('class="tx-pulp"');
  r.layering = iP > -1 && iP > h26.lastIndexOf('class="crown-surface"') && iP > h26.lastIndexOf('class="gum-line"') && iP < h26.indexOf('tx-post-fiber') && iP < h26.lastIndexOf('fill="#fb923c"') && iP > h26.lastIndexOf('class="root-part"')
    && Array.from(tooth(26).querySelectorAll('.tx-pulp, .tx-pulp-line')).every(p => p.getAttribute('pointer-events') === 'none')
    && tooth(26).querySelectorAll('.crown-surface').length >= 3 && tooth(26).querySelectorAll('path.root-part').length === 3;
  r.occlusalUntouched = w.buildOcclusalTooth(26, w.teethMap['26'], true).indexOf('tx-pulp') === -1;
  set({ '36': full(36, 'planned'), '46': full(46, 'planned') });
  const i36 = Array.from(tooth(36).querySelectorAll('[id]')).map(e => e.id), i46 = Array.from(tooth(46).querySelectorAll('[id]')).map(e => e.id);
  r.idsPerTooth = i36.indexOf('pug36') > -1 && i36.indexOf('pug36m') > -1 && i46.indexOf('pug46') > -1 && new Set(i36).size === i36.length && !i36.some(x => i46.indexOf(x) > -1);
  /* التلميحُ لا يتغيّر (رسمٌ فقط) */
  const tip = html(36); r.tooltipUnchanged = (tip.slice(tip.indexOf('class="tooth-tip"')).match(/class="tip-row"/g) || []).length === 2;
  /* سنٌّ بلا هندسة قناة ⇒ القنواتُ كما كانت (لا تختفي) */
  const keep = w.pulpChamberD; w.pulpChamberD = function () { return ''; }; w.eval('pulpChamberD = window.pulpChamberD');
  set({ '36': full(36) }); const ng = tooth(36);
  r.noGeometryKeepsCanals = pulp(ng).length === 0 && lone(ng).length === 2;
  w.pulpChamberD = keep; w.eval('pulpChamberD = window.pulpChamberD');
  r.noJsErrors = (w.__ERRORS || []).length === 0;
  r.wired = /prove-root-pulp\.js" --self-test/.test(VALIDATE);
  return r;
}

(async () => {
  const res = measure(await boot(LIVE, 'live'));
  const keys = Object.keys(res), bad = keys.filter(k => !res[k]);
  if (bad.length || process.argv.indexOf('--verbose') > -1) keys.forEach(k => console.log((res[k] ? '  ✓ ' : '  ✗ ') + k));
  if (bad.length) { console.log(`prove-root-pulp ❌ ${keys.length - bad.length}/${keys.length}`); process.exit(1); }
  if (process.argv.indexOf('--self-test') < 0) { console.log(`prove-root-pulp ✅ ${keys.length} توكيداً`); return; }
  const MUT = [
    ['partial-gets-chamber', "  for (i = 0; i < per.length; i++) if (!per[i] || !per[i].key) return null;\n  var same = true;", "  per = per.filter(function(x){ return x && x.key; }); if (!per.length) return null;\n  var same = true;"],
    ['different-treatments-get-chamber', "if (per[i].key !== per[0].key) { same = false; break; }", "if (false) { same = false; break; }"],
    ['mixed-status-takes-first-root', "if (oi !== -1 && oi < bi) { bi = oi; best = per[i].st; }", "if (oi !== -1 && bi === order.length) { bi = oi; best = per[i].st; }"],
    ['mixed-status-always-completed', "    return { key: per[0].key, st: best };", "    return { key: per[0].key, st: 'completed' };"],
    ['full-row-never-owns', "  if (!ak || rs.length < 2) return null;", "  if (true) return null;"],
    ['hidden-full-row-owns', "  for (i = 0; i < per.length; i++) if (per[i].key === ak && per[i].st === ast) return { key: ak, st: ast };\n  return null;", "  return { key: ak, st: ast };"],
    ['canals-drawn-twice', "{ _pulpD += ' ' + _pc.d; continue; }", "{ _pulpD += ' ' + _pc.d; }"],
    ['canals-not-joined', "{ _pulpD += ' ' + _pc.d; continue; }", "{ }"],
    ['canals-vanish', "{ _pulpD += ' ' + _pc.d; continue; }", "{ continue; }"],
    ['other-status-canal-joined', "if (_pulpOwn && _pc.key === _pulpOwn.key && _pc.st === _pulpOwn.st) { _pulpD", "if (_pulpOwn && _pc.key === _pulpOwn.key) { _pulpD"],
    ['other-treatment-canal-joined', "if (_pulpOwn && _pc.key === _pulpOwn.key && _pc.st === _pulpOwn.st) { _pulpD", "if (_pulpOwn && _pc.st === _pulpOwn.st) { _pulpD"],
    ['no-geometry-kills-canals', "  if (!_pcd) _pulpOwn = null;", "  if (false) _pulpOwn = null;"],
    ['chamber-never-drawn', "  if (!_pcd) _pulpOwn = null;", "  _pulpOwn = null;"],
    ['status-ignored', "    svg += txUnionSvg(_pulpOwn.st, _pulpOwn.color,", "    svg += txUnionSvg('completed', _pulpOwn.color,"],
    ['wrong-colour', "_pulpOwn.color = _pc.color; _pulpOwn.stroke = _pc.stroke;", "_pulpOwn.color = _pc.stroke; _pulpOwn.stroke = _pc.color;"],
    ['root-status-not-collected', "    _pulpPer.push((isCanal && r.canalTopCx !== undefined) ? { key: rTreatKey, st: txStatusOf(sm, r.key) } : null);", "    _pulpPer.push((isCanal && r.canalTopCx !== undefined) ? { key: rTreatKey, st: 'completed' } : null);"],
    ['non-canal-root-counted', "    _pulpPer.push((isCanal && r.canalTopCx !== undefined) ? { key: rTreatKey, st: txStatusOf(sm, r.key) } : null);", "    _pulpPer.push({ key: rTreatKey || '" + RCT + "', st: txStatusOf(sm, r.key) });"],
    ['chamber-under-the-crown', "  svg += canalSvg;\n", "  svg += canalSvg;\n  if (_pulpOwn) { svg += txUnionSvg(_pulpOwn.st, _pulpOwn.color, _pulpOwn.stroke, 'pu' + gid, 0.85, _pcd + _pulpD, 'tx-pulp'); _pulpOwn = null; }\n"],
    ['outline-not-masked', "' stroke-linejoin=\"round\" mask=\"url(#' + pid + 'm)\" pointer-events=\"none\"></path>';", "' stroke-linejoin=\"round\" pointer-events=\"none\"></path>';"],
    ['inner-lines-on-fill', "if (m[1].indexOf('stroke') === 0) sk[m[1]] = m[2]; else fillAt", "if (false) sk[m[1]] = m[2]; else fillAt"],
    ['no-outline', "  if (sk.stroke) out += '<defs><mask", "  if (false) out += '<defs><mask"],
    ['dash-lost', "(sk['stroke-dasharray'] ? ' stroke-dasharray=\"' + sk['stroke-dasharray'] + '\"' : '')", "''"],
    ['outline-too-heavy', "(Math.round(parseFloat(sk['stroke-width'] || 1) * 160) / 100)", "(Math.round(parseFloat(sk['stroke-width'] || 1) * 300) / 100)"],
    ['catches-clicks', "'\"' + fillAt + ' pointer-events=\"none\"></path>';", "'\"' + fillAt + '></path>';"],
    ['status-rule-forked', "  var a = txPathAttrs(st, fill, stroke, pid, baseFo), fillAt = '', sk = {}, m, re", "  var a = txPathAttrs(st === 'existing_current' ? 'completed' : st, fill, stroke, pid, baseFo), fillAt = '', sk = {}, m, re"],
    ['multi-chamber-not-joined', "  var w = xR - xL, yB = yF + 1.6,", "  var w = xR - xL, yB = yF - 5,"],
    ['single-chamber-not-joined', "x0 = r.canalTopCx, y0 = r.canalTop + 2.2;", "x0 = r.canalTopCx, y0 = r.canalTop - 5;"],
    ['multi-chamber-fills-crown', "km = (t === 'molar') ? 0.27 : 0.33; if (primary) km += 0.05;", "km = 0.85;"],
    ['single-chamber-fills-crown', "var k = (t === 'canine') ? 0.44 : (t === 'incisor' ? 0.40 : 0.34); if (primary) k += 0.05;", "var k = 0.9;"],
    ['chamber-flat', "km = (t === 'molar') ? 0.27 : 0.33; if (primary) km += 0.05;", "km = 0.04;"],
    ['chamber-misses-orifices', "  var pad = (t === 'molar') ? 1.4 : 1.8; xL -= pad; xR += pad;", "  var pad = 5; xL += pad; xR -= pad;"],
    ['chamber-wider-than-neck', "  var pad = (t === 'molar') ? 1.4 : 1.8; xL -= pad; xR += pad;", "  var pad = 22; xL -= pad; xR += pad;"],
    ['horns-swapped-molar', "  var hLm = mesialRight ? hd : hm, hRm = mesialRight ? hm : hd, Hm = yB - yT;", "  var hLm = mesialRight ? hm : hd, hRm = mesialRight ? hd : hm, Hm = yB - yT;"],
    ['horns-swapped-incisor', "    var hL = hh * (mesialRight ? 0.75 : 1.1), hR = hh * (mesialRight ? 1.1 : 0.75);", "    var hL = hh * (mesialRight ? 1.1 : 0.75), hR = hh * (mesialRight ? 0.75 : 1.1);"],
    ['canine-like-incisor', "    if (t === 'canine') {\n      var bc", "    if (t === 'canine!') {\n      var bc"],
    ['primary-not-larger', "if (primary) km += 0.05;", "if (primary) km += 0;"]
  ];
  let bites = 0;
  for (const [name, a, b] of MUT) {
    if (LIVE.split(a).length !== 2) { console.error('✗ طفرة ' + name + ': المرساةُ ' + (LIVE.indexOf(a) < 0 ? 'غائبة' : 'غير فريدة')); process.exit(1); }
    let fails;
    try { const mr = measure(await boot(LIVE.replace(a, () => b), 'mut')); fails = Object.keys(mr).filter(k => !mr[k]); } catch (e) { fails = ['threw: ' + String(e && e.message).slice(0, 60)]; }
    if (fails.length) { bites++; if (process.argv.indexOf('--verbose') > -1) console.log('  🦷 ' + name + ' → ' + fails.slice(0, 4).join(', ')); }
    else console.error('  ✗ طفرة ' + name + ' مرّت بلا أثر');
  }
  console.log(`prove-root-pulp ${bites === MUT.length ? '✅' : '❌'} ${keys.length} توكيداً · ${bites}/${MUT.length} طفرات تعضّ`);
  if (bites !== MUT.length) process.exit(1);
})().catch(e => { console.error('prove-root-pulp ❌', e); process.exit(1); });
