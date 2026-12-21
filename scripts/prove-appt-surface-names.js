#!/usr/bin/env node
/* v838 — مثبتُ «اسمُ موضع الجلسة لا رمزُه» بالمواعيد ولوحة التحكم وبطاقة المريض (طلب المالك 30 ت٢ 2026 «ابدا»).
   كانت قائمةُ العلاجات المربوطة بالموعد (نافذةُ الموعد · نافذةُ الإكمال · سؤالُ «خرج» بلوحة التحكم · نافذةُ الموعد ببطاقة المريض)
   تكتب الرمزَ الخام: «السن 36/R1R2» · «/MOD» · «/CROWN_FULL» · «/P3».
   • SyTooth.surf/area (supabase-init.js، محمَّلٌ بكل صفحة) = مرآةٌ حرفية لأسماء المخطط (surfLabelFor · rootAreaLabelFor · rootsCount
     بـpp-dental.js): يُقارَن الاثنان على كل سنٍّ دائمٍ ولبنيٍّ وزائد × كل رمزِ سطحٍ مركّب وجذرٍ ووتدٍ وخاص.
     الفرقُ المقصود الوحيد: «سن وهمي» بلا «(جسر)» (داخل قوسٍ أصلاً) · رمزٌ مجهول لا يُعرض.
   • المواضعُ الستة تمرّ بـSyTooth.area ولا يبقى «'/' + s.surface» · الموضعُ عقدةٌ وحده (span.sess-area) فيُترجم مستقلاً عن اسم العلاج ·
     التهريبُ بكل موضعٍ HTML (نافذةُ الموعد كانت بلا تهريب).
   • الإنجليزية: كلُّ اسمٍ ينتجه SyTooth.surf يُترجم كاملاً بمحرّك الترجمة الحيّ (لا خليط).
   --self-test: كلُّ طفرةٍ يجب أن تُحمرّ توكيداً (#342). */
const fs = require('fs'), path = require('path'), vm = require('vm');
const ROOT = path.resolve(__dirname, '..');
const FILES = ['supabase-init.js', 'pp-dental.js', 'appt-time.js', 'appt-modal.js', 'index.html', 'pp-appt.js', 'i18n-en.js', 'theme.js', 'scripts/validate.sh'];
const LIVE = {}; FILES.forEach(f => { LIVE[f] = fs.readFileSync(path.join(ROOT, f), 'utf8'); });

function syTooth(F) {
  const SI = F['supabase-init.js'], i0 = SI.indexOf('window.SyTooth = (function'), i1 = SI.indexOf('})();', i0) + 5;
  const sx = { window: {} }; vm.createContext(sx); vm.runInContext(SI.slice(i0, i1), sx); return sx.window.SyTooth;
}
/* أسماءُ المخطط الحيّة: الدوالُّ نفسُها مقصوصةً من pp-dental.js */
function chart(F) {
  const src = F['pp-dental.js'];
  const fn = name => {
    const i = src.indexOf('\nfunction ' + name + '(');
    if (i < 0) throw new Error('missing ' + name);
    const eol = src.indexOf('\n', i + 1), line = src.slice(i + 1, eol);
    if (/\}\s*(\/\*.*\*\/)?\s*$/.test(line) && (line.match(/\{/g) || []).length === (line.match(/\}/g) || []).length) return line;
    return src.slice(i + 1, src.indexOf('\n}\n', i) + 2);
  };
  const v = name => { const i = src.indexOf('\nvar ' + name + ' = '); return src.slice(i + 1, src.indexOf(';\n', i) + 1); };
  const code = [v('SURFACE_LABELS'), v('SPECIAL_SURFACE_CODES'),
    ...['supValidHost', 'isSupTooth', 'supHost', 'supMorph', 'isRootCode', 'rootCodeParts', 'isPostCode', 'postToRoot', 'rootsCount', 'rootLabelFor',
        'rootAreaLabelFor', 'isCompositeSurfaceCode', 'surfLabelFor'].map(fn)].join('\n');
  const sx = {}; vm.createContext(sx); vm.runInContext(code + '\nthis.C = { surfLabelFor, rootAreaLabelFor, isRootCode, isPostCode };', sx); return sx.C;
}
function engine(F) {
  const store = { 'sydent.lang': 'en' };
  const el = () => ({ getAttribute: () => null, setAttribute() {}, closest: () => null, nodeName: 'DIV' });
  const ctx = { console, setTimeout: () => 0, localStorage: { getItem: k => store[k] || null, setItem: (k, v) => { store[k] = v; } }, location: { search: '', pathname: '/appointments.html' },
    document: { readyState: 'complete', title: '', documentElement: { classList: { add() {} } }, body: el(), write() {}, querySelector: () => null, getElementById: () => null, addEventListener() {},
      createTreeWalker: () => ({ nextNode: () => null }), createElement: () => Object.assign(el(), { addEventListener() {} }) },
    MutationObserver: function () { this.observe = () => {}; } };
  ctx.window = ctx; ctx.window.addEventListener = () => {};
  vm.createContext(ctx);
  const theme = F['theme.js'], start = theme.indexOf('/* ── SyI18n'), end = theme.indexOf('})();', start) + 5;
  vm.runInContext(F['i18n-en.js'], ctx); vm.runInContext(theme.slice(start, end), ctx);
  return s => ctx.window.SyI18n.t(s);
}

/* كلُّ الرموز الصالحة: سطوحُ التاج المركّبة (ترتيبُ القيد ^M?[OI]?D?B?L?V?$) · الجذورُ والأوتادُ ومركّباتُها · الخاصة */
const CROWN = []; (function gen(i, acc) {
  const slots = [['M'], ['O', 'I'], ['D'], ['B'], ['L'], ['V']];
  if (i === slots.length) { if (acc) CROWN.push(acc); return; }
  gen(i + 1, acc); slots[i].forEach(c => gen(i + 1, acc + c));
})(0, '');
const RC = ['R1', 'R2', 'R3', 'R1R2', 'R1R3', 'R2R3', 'R1R2R3'], PC = RC.map(c => c.replace(/R/g, 'P'));
const SPECIALS = ['CROWN_FULL', 'BRIDGE', 'PONTIC', 'SPACER', 'SOCKET', 'VENEER'];   /* M287: الفينير */

function run(F) {
  const r = {}, T = syTooth(F), C = chart(F);
  const TEETH = [];
  for (let q = 1; q <= 8; q++) for (let p = 1; p <= (q >= 5 ? 5 : 8); p++) TEETH.push(String(q * 10 + p));
  for (let n = 110; n <= 859; n++) if (T.isSup(String(n))) TEETH.push(String(n));
  const want = (code, n) => {
    if (!code || code === 'WHOLE') return '';
    if (code === 'PONTIC') return 'سن وهمي';
    if (C.isRootCode(code) || C.isPostCode(code)) return C.rootAreaLabelFor(code, n);
    return C.surfLabelFor(code, n);
  };
  const miss = [];
  TEETH.forEach(n => CROWN.concat(RC, PC, SPECIALS, ['WHOLE', '', null]).forEach(c => {
    const got = T.surf(c, n), w = want(c, n);
    if (got !== w && miss.length < 6) miss.push([n, c, got, w]);
  }));
  r.mirrorsChartNames = miss.length === 0 || miss;
  r.examples = T.area('36', 'R1R2') === 'السن 36 (كل الجذور)' && T.area('36', 'MOD') === 'السن 36 (إنسي·إطباقي·وحشي)' && T.area('46', 'CROWN_FULL') === 'السن 46 (التاج كامل)'
    && T.area('16', 'P3') === 'السن 16 (الجذر الحنكي)' && T.area('16', 'R1R3') === 'السن 16 (الجذر الدهليزي الإنسي + الجذر الحنكي)' && T.area('16', 'L') === 'السن 16 (حنكي)'
    && T.area('11', 'R1') === 'السن 11 (الجذر)' && T.area('131', 'MI') === 'السن الزائد بين 12 و13 (إنسي·قاطع)';
  r.wholeHasNoParens = T.area('11', 'WHOLE') === 'السن 11' && T.area('11', null) === 'السن 11' && T.area('11', '') === 'السن 11';
  r.neverRawCode = ['XYZ', 'COND', 'R4', 'P', 'mod'].every(c => T.surf(c, '36') === '') && TEETH.every(n => !/[A-Z]{1,}\d?/.test(T.area(n, 'R1R2R3') + T.area(n, 'MODBL') + T.area(n, 'CROWN_FULL')));
  r.areaIsTheName = TEETH.every(n => T.area(n, 'WHOLE') === T.the(n));

  /* المواضعُ الستة */
  const SITE = { 'appt-time.js': 1, 'appt-modal.js': 2, 'index.html': 1, 'pp-appt.js': 2 };
  r.sitesUseArea = Object.keys(SITE).every(f => (F[f].match(/window\.SyTooth\.area\(s\.tooth_num, s\.surface\)/g) || []).length === SITE[f]);
  r.noRawSurface = Object.keys(SITE).every(f => !/'\/' \+ (escapeHtml\()?s\.surface/.test(F[f]));
  r.areaOwnNode = (F['appt-modal.js'].match(/' • <span class="sess-area">' \+ escapeHtml\(/g) || []).length === 2
    && (F['pp-appt.js'].match(/' • <span class="sess-area">' \+ escapeHtml\(/g) || []).length === 2
    && /\(area \? '<span class="sess-area">' \+ escapeHtml\(area\) \+ '<\/span>' : ''\)/.test(F['appt-time.js']);

  /* الإنجليزية: كلُّ اسمٍ يُترجم كاملاً بموضعه (« • السن 36 (…)» عقدةٌ وحدها) */
  const tr = engine(F), seen = {}, mixed = [];
  TEETH.filter(n => !T.isSup(n)).forEach(n => CROWN.concat(RC, PC, SPECIALS).forEach(c => { const a = T.area(n, c); if (/جذر \d/.test(a)) return; /* «جذر 3» على سنٍّ بجذرين: دفاعُ المخطط عن رمزٍ لا يُكتب أصلاً — يبقى كما بالمخطط */ if (!seen[a]) { seen[a] = 1;
    const out = tr('• ' + a); if (out == null || /[؀-ۿ]/.test(out)) { if (mixed.length < 5) mixed.push([a, out]); } } }));
  r.englishWhole = mixed.length === 0 || mixed;
  r.englishSamples = tr('• السن 36 (كل الجذور)') === '• Tooth 36 (All roots)' && tr('• السن 36 (إنسي·إطباقي·وحشي)') === '• Tooth 36 (Mesial·Occlusal·Distal)'
    && tr('• السن 46 (التاج كامل)') === '• Tooth 46 (Whole crown)' && tr('• السن 74 (سن وهمي)') === '• Tooth 74 (Pontic)';
  r.wired = /prove-appt-surface-names\.js" --self-test/.test(F['scripts/validate.sh']) && /dom-smoke\/appt-surface\/run\.py" --self-test/.test(F['scripts/validate.sh']);
  return r;
}

function main() {
  const r = run(LIVE), keys = Object.keys(r), bad = keys.filter(k => r[k] !== true);
  if (bad.length) { bad.forEach(k => console.log('❌ ' + k + ' ' + JSON.stringify(r[k]).slice(0, 300))); process.exit(1); }
  if (process.argv.indexOf('--self-test') < 0) { console.log(`prove-appt-surface-names ✅ ${keys.length} توكيداً`); return; }
  const M = [
    ['supabase-init.js', "if (parts.length > 1 && h && parts.length === rootsOf(h)) return 'كل الجذور';", '', 'mirrorsChartNames', '«كل الجذور» يضيع'],
    ['supabase-init.js', "return (c === 'L' && (qq === 1 || qq === 2)) ? 'حنكي' : SURF[c];", 'return SURF[c];', 'mirrorsChartNames', 'الحنكي يصير لسانياً'],
    ['supabase-init.js', "if (/^(P[123]){1,3}$/.test(code)) code = code.replace(/P/g, 'R');", '', 'mirrorsChartNames', 'الوتدُ بلا اسم جذره'],
    ['supabase-init.js', "    if (p === 4) return up ? 2 : 1;\n    if (p === 5) return 1;\n    return up ? 3 : 2;\n  }\n  function rootName", "    if (p === 4) return up ? 2 : 1;\n    if (p === 5) return 1;\n    return 2;\n  }\n  function rootName", 'mirrorsChartNames', 'الرحى العلوية بجذرين'],
    ['supabase-init.js', "return code.split('').map(function (c) { return (c === 'L' && (qq === 1 || qq === 2)) ? 'حنكي' : SURF[c]; }).join('·');", "return code.split('').map(function (c) { return (c === 'L' && (qq === 1 || qq === 2)) ? 'حنكي' : SURF[c]; }).join('، ');", 'mirrorsChartNames', 'فاصلٌ غير فاصل المخطط'],
    ['supabase-init.js', "    return '';\n  }\n  return {", "    return code;\n  }\n  return {", 'neverRawCode', 'الرمزُ المجهول يُعرض خاماً'],
    ['supabase-init.js', "(x ? ' (' + x + ')' : '')", "(' (' + x + ')')", 'wholeHasNoParens', 'السن كاملاً بقوسٍ فارغ'],
    ['supabase-init.js', "PONTIC: 'سن وهمي'", "PONTIC: 'سن وهمي (جسر)'", 'mirrorsChartNames', 'قوسٌ داخل قوس'],
    ['appt-time.js', 'window.SyTooth.area(s.tooth_num, s.surface)', "window.SyTooth.the(s.tooth_num) + (s.surface && s.surface !== 'WHOLE' ? '/' + s.surface : '')", 'sitesUseArea', 'نافذةُ الإكمال ترجع للرمز'],
    ['appt-modal.js', "toothPart = ' • <span class=\"sess-area\">' + escapeHtml(((typeof window !== 'undefined' && window.SyTooth) ? window.SyTooth.area(s.tooth_num, s.surface) : 'السن ' + s.tooth_num)) + '</span>';", "toothPart = ' • ' + escapeHtml(((typeof window !== 'undefined' && window.SyTooth) ? window.SyTooth.the(s.tooth_num) : 'السن ' + s.tooth_num)) + (s.surface && s.surface !== 'WHOLE' ? '/' + escapeHtml(s.surface) : '');", 'noRawSurface', 'قائمةُ الإنشاء ترجع للرمز'],
    ['appt-modal.js', "var toothPart = s.tooth_num ? ' • <span class=\"sess-area\">' + escapeHtml(", "var toothPart = s.tooth_num ? ' • <span class=\"sess-area\">' + (", 'areaOwnNode', 'نافذةُ الموعد بلا تهريب'],
    ['index.html', 'window.SyTooth.area(s.tooth_num, s.surface)', 'window.SyTooth.the(s.tooth_num)', 'sitesUseArea', 'سؤالُ «خرج» بلا السطح'],
    ['pp-appt.js', "toothPart2 = ' • <span class=\"sess-area\">' + escapeHtml(", "toothPart2 = ' • ' + escapeHtml(", 'areaOwnNode', 'الموضعُ ملتصقٌ باسم العلاج'],
    ['appt-time.js', "(area ? '<span class=\"sess-area\">' + escapeHtml(area) + '</span>' : '')", 'escapeHtml(area)', 'areaOwnNode', 'نافذةُ الإكمال: الموضعُ ملتصقٌ باسم العلاج'],
    ['i18n-en.js', "'سن وهمي': 'Pontic', ", '', 'englishWhole', 'اسمٌ بلا ترجمة'],
    ['scripts/validate.sh', 'prove-appt-surface-names.js" --self-test', 'prove-appt-surface-names.js"', 'wired', 'غير مسجَّل'],
  ];
  let bit = 0;
  M.forEach(([f, a, b, k, why]) => {
    if (LIVE[f].indexOf(a) < 0) { console.log('❌ طفرةٌ بلا مرساة: ' + why); process.exit(1); }
    const F = Object.assign({}, LIVE, { [f]: LIVE[f].replace(a, b) });
    let rr; try { rr = run(F); } catch (e) { rr = { [k]: 'throw' }; }
    if (rr[k] !== true) bit++; else console.log('❌ الطفرة لم تُكشف: ' + why);
  });
  if (bit !== M.length) process.exit(1);
  console.log(`prove-appt-surface-names ✅ ${keys.length} توكيداً · ${M.length}/${M.length} طفرة`);
}
main();
