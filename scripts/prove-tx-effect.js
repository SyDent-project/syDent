#!/usr/bin/env node
/* ج1 (11/12/2026) — «الأثر على المخطط»: اقتراحُ «يطبَّق على» من اسم العلاج (treatments.html).
   يقرأ الكود الحيّ من الصفحة نفسها (لا نسخة) ويُثبت:
   1) الكتالوجُ الافتراضي كله (CLINIC_CATALOG) بلا اقتراحٍ مخالف — لا شريطَ على حسابٍ جديد.
   2) أسماءٌ حقيقية تُقترح صحيحة (ومنها أسماءُ ميدينوس) — الأخصُّ قبل الأعم.
   3) كلماتُ التشخيص لا تقترح شيئاً، والوجهُ لا يُقترح.
   4) البلاطةُ الموسومة لا تُقترح قبل عمودها (عقد «انشر قبل الهجرة»).
   5) الاسمُ يغلب التصنيف بنافذة «علاج جديد»، واختيارُ الطبيب بيده لا يُمسّ.
   6) ج2 (M256): المادةُ من الاسم، ومرآتُها بالقاعدة (treatment_material_guess) حرفاً وترتيباً، وقائمةُ الرموز واحدة
      (قيدُ القاعدة · SyMaterial · خيارات النافذة)، والمادةُ تصل لورقة طلب المخبر.
   --self-test: كلُّ طفرةٍ يجب أن تُسقط توكيداً. */
'use strict';
const fs = require('fs'), path = require('path'), vm = require('vm');
const ROOT = path.join(__dirname, '..');
const SRC0 = fs.readFileSync(path.join(ROOT, 'treatments.html'), 'utf8');
const MIG0 = fs.readFileSync(path.join(ROOT, 'migrations/256_treatment_material.sql'), 'utf8');
const INIT0 = fs.readFileSync(path.join(ROOT, 'supabase-init.js'), 'utf8');
const SLIP0 = fs.readFileSync(path.join(ROOT, 'lab-slip.js'), 'utf8');
const LABS0 = fs.readFileSync(path.join(ROOT, 'labs.html'), 'utf8');
const PPC0 = fs.readFileSync(path.join(ROOT, 'pp-core.js'), 'utf8');

function grabFn(src, name) {
  const i = src.indexOf('function ' + name + '(');
  if (i < 0) throw new Error('missing function ' + name);
  let d = 0, j = src.indexOf('{', i);
  for (let k = j; k < src.length; k++) {
    if (src[k] === '{') d++;
    else if (src[k] === '}') { d--; if (!d) return src.slice(i, k + 1); }
  }
  throw new Error('unbalanced ' + name);
}
function grabVar(src, name) {
  const i = src.indexOf('var ' + name + ' = ');
  if (i < 0) throw new Error('missing var ' + name);
  const open = src[i + ('var ' + name + ' = ').length];
  const close = open === '[' ? ']' : '}';
  let d = 0;
  for (let k = i + ('var ' + name + ' = ').length; k < src.length; k++) {
    if (src[k] === open) d++;
    else if (src[k] === close) { d--; if (!d) return src.slice(i, k + 1) + ';'; }
  }
  throw new Error('unbalanced ' + name);
}
function grabConst(src, name) {
  const i = src.indexOf('const ' + name + ' = [');
  const j = src.indexOf('\n];', i);
  if (i < 0 || j < 0) throw new Error('missing const ' + name);
  return src.slice(i, j + 3).replace('const ', 'var ');
}

function build(src, flags) {
  const code = [
    grabFn(src, '_arNorm'), grabVar(src, 'TX_NAME_RULES'), grabVar(src, 'EFF_TARGETS'),
    grabFn(src, 'effTileOk'), grabFn(src, 'suggestTargetFromName'),
    grabFn(src, '_normDentSvc'), grabFn(src, 'uiTargetOf'), grabConst(src, 'CLINIC_CATALOG'),
    grabVar(src, 'TARGET_DEFAULTS_BY_CATEGORY'), grabFn(src, 'applyCategoryTargetDefault'),
    grabVar(src, 'MATERIAL_RULES'), grabFn(src, 'suggestMaterialFromName')
  ].join('\n');
  const els = { tCategory: { value: 'prosthodontics' }, tName: { value: '' } };
  const ctx = {
    window: Object.assign({}, flags), document: { getElementById: id => els[id] || null },
    TARGET_TOAST_NAMES: {}, userTouchedTarget: false, editingId: null, pickedTarget: 'crown',
    toasts: [], showToast: m => ctx.toasts.push(m)
  };
  ctx.pickTarget = t => { ctx.pickedTarget = t; };
  vm.createContext(ctx);
  vm.runInContext(code + '\nthis.API={sug:suggestTargetFromName, ui:uiTargetOf, cat:CLINIC_CATALOG, auto:applyCategoryTargetDefault, mat:suggestMaterialFromName, MR:MATERIAL_RULES};', ctx);
  ctx.els = els;
  return ctx;
}

let N = 0, F = [];
function ok(tag, c, info) { N++; if (!c) F.push(tag + (info !== undefined ? ' — ' + JSON.stringify(info) : '')); }

function run(src) {
  N = 0; F = [];
  const ON = { __m233T: true, __m235T: true, __m208T: true, __m281T: true };
  const c = build(src, ON), A = c.API;
  /* 1) الكتالوج الافتراضي */
  const bad = A.cat.filter(t => { const s = A.sug(t.name); return s && s !== A.ui(t); }).map(t => [t.name, A.sug(t.name), A.ui(t)]);
  ok('الكتالوج الافتراضي بلا اقتراحٍ مخالف (' + A.cat.length + ' علاجاً)', A.cat.length >= 40 && bad.length === 0, bad);
  const hit = A.cat.filter(t => A.sug(t.name)).length;
  ok('القاموس يعرف معظم الكتالوج (' + hit + '/' + A.cat.length + ')', hit >= 34, hit);
  /* 2) أسماءٌ حقيقية */
  const CASES = [
    ['تاج زيركون', 'crown_full'], ['تاج خزفي', 'crown_full'], ['تلبيسة زركون', 'crown_full'], ['جسر زركون', 'bridge'],
    ['جسر (زركون)', 'bridge'], ['حشوة عصب', 'root'], ['إعادة علاج قناة', 'root'], ['Re-RCT', 'root'],
    ['حشوة كومبوزيت', 'crown'], ['حشوة أملغم', 'crown'], ['سادّ شقوق', 'crown'], ['وتد فايبر', 'post_fiber'],
    ['وتد برغي', 'post_screw'], ['بتر لب', 'pulpotomy'], ['استئصال لب لبني', 'root'], ['قلع جراحي', 'extraction'],
    ['خلع سن عقل', 'extraction'], ['زراعة', 'implant'], ['تاج على زرعة', 'implant_service'] /* M281: التاجُ على الزرعة خدمةُ موقع زرعٍ مستقلة (قرار المالك 19/12/2026) */, ['طعم عظمي (موقع زرعة)', 'implant_service'],
    ['رفع جيب مفتوح', 'implant_service'], ['غشاء كولاجين', 'implant_service'], ['تلبيسة على زرعة', 'implant_service'], ['غرس سني مع تاج مؤقت', 'implant'], ['طعم عظمي (حفاظ سنخ)', 'whole'], ['تقويم ثابت', 'arch'],
    ['جهاز تقويم متحرك', 'arch'], ['جهاز متحرك كامل', 'denture_full'], ['طقم جزئي', 'denture_partial'],
    ['إضافة سن لجهاز جزئي', 'denture_add'], ['تبطين جهاز', 'denture_service'], ['إصلاح كسر جهاز', 'denture_service'],
    ['تبييض الأسنان', 'arch'], ['تنظيف', 'mouth'], ['تقليح وتلميع', 'mouth'], ['أشعة ذروية', 'whole'],
    ['استشارة', 'mouth'], ['ضماد سنخ', 'whole'], ['تنظيف وتشكيل قنوات', 'root'], ['حشوة تسوس عميق', 'crown'], ['قلع بسبب خراج', 'extraction']
  ];
  CASES.forEach(([n, want]) => ok('«' + n + '» ⇒ ' + want, A.sug(n) === want, A.sug(n)));
  /* 3) التشخيصُ والوجه وما لا يُفهم */
  ['تسوس', 'نخر سطحي', 'خراج', 'إسعاف', 'أخرى', 'فينير', '', '   ', 'بوتوكس', 'فيلر شفاه'].forEach(n =>
    ok('«' + n + '» ⇒ بلا اقتراح', A.sug(n) === null, A.sug(n)));
  /* 4) البلاطةُ الموسومة قبل عمودها */
  const off = build(src, {}).API;
  ok('قبل M233: «وتد برغي» بلا اقتراح', off.sug('وتد برغي') === null, off.sug('وتد برغي'));
  ok('قبل M235: «بتر لب» بلا اقتراح', off.sug('بتر لب') === null, off.sug('بتر لب'));
  ok('قبل M208: «تبطين جهاز» بلا اقتراح', off.sug('تبطين جهاز') === null, off.sug('تبطين جهاز'));
  ok('قبل M281: «تاج على زرعة» و«رفع جيب مفتوح» بلا اقتراح', off.sug('تاج على زرعة') === null && off.sug('رفع جيب مفتوح') === null, [off.sug('تاج على زرعة'), off.sug('رفع جيب مفتوح')]);
  ok('قبل M281: «زراعة» تبقى مقترحة', off.sug('زراعة') === 'implant', off.sug('زراعة'));
  ok('قبل الأعمدة: «تاج زيركون» يبقى مقترحاً', off.sug('تاج زيركون') === 'crown_full');
  /* 5) نافذة «علاج جديد»: الاسمُ يغلب التصنيف */
  const m = build(src, ON);
  m.els.tCategory.value = 'prosthodontics'; m.els.tName.value = 'جسر زركون'; m.API.auto();
  ok('الاسم يغلب التصنيف (جسر تحت تعويضات ثابتة)', m.pickedTarget === 'bridge', m.pickedTarget);
  ok('رسالةٌ تقول «حسب اسم العلاج»', m.toasts.length === 1 && /حسب اسم العلاج/.test(m.toasts[0]), m.toasts);
  m.els.tName.value = 'خدمة خاصة'; m.API.auto();
  ok('بلا اسمٍ مفهوم يعود افتراضُ التصنيف', m.pickedTarget === 'crown_full' && /حسب التصنيف/.test(m.toasts[1] || ''), [m.pickedTarget, m.toasts]);
  m.els.tCategory.value = 'restorative'; m.els.tName.value = 'حشوة عصب'; m.API.auto();
  ok('«حشوة عصب» تحت ترميمي ⇒ جذر', m.pickedTarget === 'root', m.pickedTarget);
  m.els.tCategory.value = 'facial'; m.els.tName.value = 'تنظيف'; m.pickedTarget = 'mouth'; m.API.auto();
  ok('تصنيف الوجه يلزم بلاطته ولا يغلبه الاسم', m.pickedTarget === 'face', m.pickedTarget);
  const u = build(src, ON); u.userTouchedTarget = true; u.els.tName.value = 'جسر'; u.API.auto();
  ok('اختيارُ الطبيب بيده لا يُمسّ', u.pickedTarget === 'crown' && !u.toasts.length, u.pickedTarget);
  const e = build(src, ON); e.editingId = 'x'; e.els.tName.value = 'جسر'; e.API.auto();
  ok('التعديلُ لا يُغيَّر', e.pickedTarget === 'crown', e.pickedTarget);
  /* 6) ج2 (M256): المادة من الاسم — والقاعدةُ مرآةٌ حرفية */
  [['تاج زيركون', 'zirconia'], ['تاج زركون', 'zirconia'], ['جسر (زركون)', 'zirconia'], ['Zirconia crown', 'zirconia'],
   ['تاج إيماكس', 'emax'], ['E.max', 'emax'], ['تاج ليثيوم ديسيليكات', 'emax'], ['تاج خزف على معدن', 'pfm'], ['تاج خزفي', 'pfm'],
   ['معدني خزفي', 'pfm'], ['تاج ستانلس ستيل', 'metal'], ['تاج معدني', 'metal'], ['تاج ذهب', 'gold'], ['تاجٌ مؤقّت', 'temp'],
   ['ترميم غراديا', 'composite'], ['جسر', ''], ['زراعة', ''], ['تاج', ''], ['', '']].forEach(([n, w]) =>
    ok('المادة: «' + n + '» ⇒ ' + (w || 'بلا'), A.mat(n) === w, A.mat(n)));
  const mm = mirrorCheck(src, MIG0);
  ok('مرآة المادة: القواعدُ بالجافاسكربت = CASE بالقاعدة حرفاً وترتيباً', !mm.length, mm);
  return F.slice();
}

/* المرآة: MATERIAL_RULES بالصفحة ↔ treatment_material_guess بالهجرة (النمطُ والرمزُ والترتيب + التطبيع) */
function mirrorCheck(src, mig) {
  const out = [];
  const a = mig.indexOf('-- MATERIAL-MIRROR-START'), b = mig.indexOf('-- MATERIAL-MIRROR-END');
  if (a < 0 || b < 0) return ['علامتا المرآة غائبتان من الهجرة'];
  const sql = mig.slice(a, b);
  const S = [...sql.matchAll(/WHEN n ~ '([^']+)' THEN '(\w+)'/g)].map(m => [m[1], m[2]]);
  const ctx = {}; vm.createContext(ctx); vm.runInContext(grabVar(src, 'MATERIAL_RULES') + 'this.R=MATERIAL_RULES;', ctx);
  const J = ctx.R.map(r => [r[0].source, r[1]]);
  if (JSON.stringify(S) !== JSON.stringify(J)) out.push({ sql: S, js: J });
  if (sql.indexOf("translate(lower(coalesce(p_name, '')), 'أإآٱةى', 'ااااهي')") < 0) out.push('تطبيعُ الهمزات بالقاعدة');
  if (sql.indexOf("'[\\u064B-\\u0652\\u0670\\u0640]'") < 0) out.push('حذفُ التشكيل بالقاعدة');
  const norm = grabFn(src, '_arNorm');
  if (norm.indexOf('[\\u064B-\\u0652\\u0670\\u0640]') < 0 || norm.indexOf(".replace(/[أإآٱ]/g, 'ا').replace(/ة/g, 'ه').replace(/ى/g, 'ي')") < 0) out.push('التطبيعُ بالجافاسكربت');
  const chk = (mig.match(/material IN \(([^)]+)\)/) || [])[1] || '';
  const codes = chk.split(',').map(x => x.trim().replace(/'/g, ''));
  const ic = {}; ic.window = ic; vm.createContext(ic);
  const i0 = INIT0.indexOf('window.SyMaterial = (function () {'), i1 = INIT0.indexOf('})();', i0);
  vm.runInContext(INIT0.slice(i0, i1 + 5), ic);
  if (JSON.stringify(codes) !== JSON.stringify(ic.SyMaterial.CODES)) out.push({ check: codes, codes: ic.SyMaterial.CODES });
  const opts = [...src.slice(src.indexOf('<select id="tMaterial">'), src.indexOf('</select>', src.indexOf('<select id="tMaterial">'))).matchAll(/<option value="(\w+)">([^<]+)<\/option>/g)].map(m => [m[1], m[2]]);
  if (JSON.stringify(opts) !== JSON.stringify(ic.SyMaterial.CODES.map(c => [c, ic.SyMaterial.LABEL[c]]))) out.push({ modal: opts });
  J.forEach(([, c]) => { if (ic.SyMaterial.CODES.indexOf(c) < 0) out.push('رمزٌ خارج القائمة: ' + c); });
  const ap = ic.SyMaterial.applies;
  if (!(ap('crown_full') && ap('bridge') && ap('implant') && ap('crown', true) && !ap('crown', false) && !ap('root', true) && !ap('extraction'))) out.push('applies');
  return out;
}

/* البناء الحيّ: أزرارُ الصفحة ونافذتها وأسلاكُها */
let SLIP = SLIP0;
function wiring(src) {
  const f = [];
  const need = [
    ['زرُّ «الأثر على المخطط» بالرأس', 'onclick="openEffectModal()" title='],
    ['النافذةُ على العُدّة', 'class="modal-overlay sy-m sy-m-lg" id="effectModal"'],
    ['الشريطُ يُحدَّث بعد كل تحميل', "if (ok) render(); });\n  refreshEffectBar();   /* ج1"],
    ['الاسمُ يقترح بنافذة العلاج', "getElementById('tName').addEventListener('input', applyCategoryTargetDefault)"],
    ['الحفظُ يفحص الاستعمال طازجاً', 'var u = await effUsage(r.t, true);'],
    ['الحفظُ يتخطّى المستعمَل', 'if (!u || u.n > 0) { used.push(r.t.name); r.sel = r.cur; }'],
    ['القراءةُ وحدها تُمنع', "async function _saveEffects_inner() {\n  if (window.SyDentSub && window.SyDentSub.blockReadOnly()) return;"],
    ['M256: التعديلُ يحفظ المادة بالبلاطة المحفوظة', 'if (window.__m256T) updatePayload.material = materialForSave(_savedUi, needsLab);'],
    ['M256: الإنشاءُ يحفظ المادة', 'if (window.__m256T) insertPayload.material = materialForSave(pickedTarget, needsLab);'],
    ['M256: الاسمُ يقترح المادة', "getElementById('tName').addEventListener('input', applyMaterialFromName)"],
    ['M256: نافذةُ الأثر تحفظ المادة', 'if (effMatChanged(r)) pl.material = effMatOf(r) || null;'],
    ['M256: بطاقةُ العلاج تحمل المادة', "' + targetTag + ' ' + matTag + ' '"]
  ];
  need.forEach(([t, a]) => { if (src.indexOf(a) < 0) f.push(t); });
  if (SLIP.indexOf("if (d.material) h += '<tr><th>المادة</th>") < 0 || SLIP.indexOf("material: materialOf(val('labOrderWorkType'))") < 0) f.push('M256: ورقةُ المخبر تحمل المادة');
  if (LABS0.indexOf("material: (window.SyMaterial ? window.SyMaterial.norm(t.material) : '') };") < 0) f.push('M256: صفحةُ المخابر تحمل المادة');
  if (PPC0.indexOf("material: (window.SyMaterial ? window.SyMaterial.norm(t.material) : ''),") < 0) f.push('M256: بطاقةُ المريض تحمل المادة');
  /* مراجعة 12/12 (M260): دالتا المادة بلا EXECUTE لـPUBLIC وanon، وبخطة البناء */
  const G = fs.readFileSync(path.join(ROOT, 'migrations/260_treatment_material_grants.sql'), 'utf8');
  ['treatment_material_guess(text)', 'treatments_material_default()'].forEach(fn => {
    if (G.indexOf('REVOKE ALL ON FUNCTION public.' + fn + ' FROM PUBLIC;') < 0 || G.indexOf('REVOKE ALL ON FUNCTION public.' + fn + ' FROM anon;') < 0
        || G.indexOf('GRANT EXECUTE ON FUNCTION public.' + fn + ' TO authenticated, service_role;') < 0) f.push('M260: صلاحياتُ ' + fn);
  });
  if (fs.readFileSync(path.join(ROOT, 'scripts/db-bootstrap.py'), 'utf8').indexOf("'migrations/260_treatment_material_grants.sql',") < 0) f.push('M260 بخطة البناء');
  if (src.indexOf("var tok = ++_effBarTok;") < 0 || src.indexOf("if (tok !== _effBarTok) return;") < 0) f.push('الشريطُ بعدّاده المستقل');
  return f;
}

const MUTANTS = [
  ['قاعدةُ خدمة موقع الزرع محذوفة (M281)', "  [/(?:طعم|غشاء|تاج|تلبيس|دعام).*زرع|زرع.*(?:طعم|غشاء|تاج|تلبيس|دعام)|رفع.*جيب|غشاء|طعم لثوي|sinus|membran|implant crown|bone graft|abutment/, 'implant_service'],   /* M281: قبل «زرع» و«تاج» و«طعم عظمي» */\n", ''],
  ['الأعمُّ قبل الأخص (التاج قبل الزرعة)', "  [/زراع|زرع|غرس|implant/, 'implant'],\n  [/قلع|خلع|extraction/, 'extraction'],\n  [/تاج|تلبيس|crown/, 'crown_full'],", "  [/تاج|تلبيس|crown/, 'crown_full'],\n  [/زراع|زرع|غرس|implant/, 'implant'],\n  [/قلع|خلع|extraction/, 'extraction'],"],
  ['التشكيلُ لا يُزال', "    .replace(/[\\u064B-\\u0652\\u0670\\u0640]/g, '')   /* التشكيل والتطويل */\n", ''],
  ['الهمزاتُ لا تُوحَّد', ".replace(/[أإآٱ]/g, 'ا')", ''],
  ['البلاطةُ الموسومة قبل عمودها', "  if (ui === 'post_fiber' || ui === 'post_screw') return !!window.__m233T;", "  if (ui === 'post_fiber' || ui === 'post_screw') return true;"],
  ['البلاطةُ غير المتاحة تُقترح', "      return (ui && effTileOk(ui)) ? ui : null;", "      return ui || null;"],
  ['التصنيفُ يغلب الاسم', "  var target = byName || TARGET_DEFAULTS_BY_CATEGORY[catEl.value];", "  var target = TARGET_DEFAULTS_BY_CATEGORY[catEl.value] || byName;"],
  ['الوجهُ لا يلزم بلاطته', "  var byName = (catEl.value === 'facial') ? null : suggestTargetFromName(nmEl ? nmEl.value : '');", "  var byName = suggestTargetFromName(nmEl ? nmEl.value : '');"],
  ['جذرُ الإضافة قبل الجزئي', "  [/اضافه سن.*جهاز/, 'denture_add'],\n", ''],
  ['الحفظُ لا يفحص الاستعمال', "      if (!u || u.n > 0) { used.push(r.t.name); r.sel = r.cur; }", "      if (false) { used.push(r.t.name); r.sel = r.cur; }"],
  ['الاسمُ لا يقترح بالنافذة', "document.getElementById('tName').addEventListener('input', applyCategoryTargetDefault);", ''],
  ['الوتدُ يُقرأ جذراً', "  [/وتد|fiber post/, 'post_fiber'],\n", ''],
  ['M256: الخزفُ قبل الزركون', "  [/(زرك|زيرك|zircon)/, 'zirconia'],\n", ''],
  ['M256: الصفحةُ تخالف القاعدة', "  [/(ذهب|gold)/, 'gold'],", "  [/(ذهب|gold|دهب)/, 'gold'],"],
  ['M256: الحفظُ بلا مادة', "      if (window.__m256T) insertPayload.material = materialForSave(pickedTarget, needsLab);  // M256-gated", ''],
  ['M256: نافذةُ الأثر لا تحفظ المادة', "    if (effMatChanged(r)) pl.material = effMatOf(r) || null;   /* M256 */", '']
];
MUTANTS.push(['الشريطُ يشارك النافذةَ عدّادها', "  var tok = ++_effBarTok;", "  var tok = ++_effTok;"]);
const MIG_MUTANTS = [
  ['M256: القاعدةُ تخالف الصفحة', "    WHEN n ~ '(ذهب|gold)' THEN 'gold'", "    WHEN n ~ '(ذهب)' THEN 'gold'"],
  ['M256: القاعدةُ بلا تطبيع الهمزات', "'أإآٱةى', 'ااااهي'", "'ةى', 'هي'"]
];

if (process.argv.includes('--self-test')) {
  let bit = 0;
  for (const [t, a, r] of MUTANTS) {
    if (SRC0.split(a).length !== 2) { console.log('  ✗ طفرةٌ بلا مرساةٍ فريدة:', t); continue; }
    const mut = SRC0.replace(a, r);
    let fails;
    try { fails = run(mut).concat(wiring(mut)); } catch (e) { fails = ['exception ' + e.message]; }
    if (fails.length) bit++; else console.log('  ✗ طفرةٌ لم تعضّ:', t);
  }
  for (const [t, a, r] of MIG_MUTANTS) {
    if (MIG0.split(a).length !== 2) { console.log('  ✗ طفرةٌ بلا مرساةٍ فريدة:', t); continue; }
    const mm = mirrorCheck(SRC0, MIG0.replace(a, r));
    if (mm.length) bit++; else console.log('  ✗ طفرةٌ لم تعضّ:', t);
  }
  SLIP = SLIP0.replace("    if (d.material) h += '<tr><th>المادة</th>", "    if (false) h += '<tr><th>المادة</th>");
  if (wiring(SRC0).length) bit++; else console.log('  ✗ طفرةٌ لم تعضّ: M256: الورقةُ بلا مادة');
  SLIP = SLIP0;
  const TOTAL = MUTANTS.length + MIG_MUTANTS.length + 1;
  const base = run(SRC0).concat(wiring(SRC0));
  if (base.length) { base.forEach(x => console.log('FAIL', x)); }
  const good = bit === TOTAL && !base.length;
  console.log((good ? '✅' : '❌') + ' مثبت «الأثر على المخطط»: ' + N + ' توكيداً · ' + bit + '/' + TOTAL + ' طفرات تعضّ');
  process.exit(good ? 0 : 1);
}
const fails = run(SRC0).concat(wiring(SRC0));
fails.forEach(x => console.log('FAIL', x));
console.log((fails.length ? '❌' : '✅') + ' مثبت «الأثر على المخطط»: ' + (N - fails.length) + '/' + N);
process.exit(fails.length ? 1 : 0);
