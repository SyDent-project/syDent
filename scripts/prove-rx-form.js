#!/usr/bin/env node
/* M296 (24/12/2026 — طلب المالك): أرقامُ الروشتة واضحةٌ بعنوانها ووحدتها + شكلُ الدواء. الدوالُّ الحيّة نفسُها بـvm.
   ١) كتلةُ RXFMT مرآةٌ بايت-بايت بين pp-clinical.js وportal.html؛ والواتساب والنسخُ نصٌّ واحد.
   ٢) الجديد: «الجرعة: كبسولة واحدة كل مرة». القديم (بلا شكل): «العيار: 457 · التكرار: 3» — لا تخمينَ وحدة.
   ٣) المدة: النصُّ يُكتب ويُقرأ ذهاباً وإياباً، والنصُّ الحرّ لا يُفهم رقماً. ٤) التنبيه: ما ينقص فقط.
   ٥) portal_info بـM296 = M284 حرفياً + 'form' و'qty'. الإنجليزية لكل تكرارٍ وشكل.
   --self-test: طفراتٌ تعضّ. */
'use strict';
const fs = require('fs'), path = require('path'), vm = require('vm');
const ROOT = path.join(__dirname, '..');
const CL = 'pp-clinical.js', WA = 'pp-wa.js', PO = 'portal.html', EN = 'i18n-en.js', M4 = 'migrations/284_portal_doctor_title.sql', M6 = 'migrations/296_prescription_form_qty.sql', BO = 'scripts/db-bootstrap.py', SC = 'db/schema.sql';
const FILES = [CL, WA, PO, EN, M4, M6, BO, SC];
const cut = (s, a, b) => { const i = s.indexOf(a), j = s.indexOf(b, i + 1); return i < 0 || j < 0 ? '' : s.slice(i, j); };
const block = s => cut(s, '/* RXFMT:begin', '/* RXFMT:end */');
const strip = t => t.replace(/[\u200F\u2068\u2069]/g, '');

function run(F) {
  const R = [], ok = (c, m) => R.push([!!c, m]);
  const eq = (a, b, m) => ok(JSON.stringify(a) === JSON.stringify(b), m + (JSON.stringify(a) === JSON.stringify(b) ? '' : ' — ' + JSON.stringify(a)));
  ok(block(F[CL]).length > 800 && block(F[CL]) === block(F[PO]), 'RXFMT: byte-identical in pp-clinical.js and portal.html');
  const C = { window: {}, patient: { name: 'سامر' }, warnParts: () => [], allergyParts: () => [], rxClinicInfo: () => ({ clinic_name: 'النور' }), rxProviderName: () => 'د. أيهم' };
  C.window.SyClinicMsg = { name: x => x }; vm.createContext(C);
  try {
    vm.runInContext(block(F[CL]) + cut(F[CL], '/* ---------- M296: خاناتُ', 'function rxItemRowHtml') + cut(F[CL], 'function rxMissing', '/* ---------- حفظ') + cut(F[WA], 'function rxShareText', '// Plain WhatsApp text for one post-op'), C);
  } catch (e) { ok(false, 'the live functions load — ' + e.message); return R; }
  const q = (f, n) => C.rxQtyText(f, n);
  eq([0.5, 1, 1.5, 2, 2.5, 3, 10, 11].map(n => q('tablet', n)), ['نصف حبة', 'حبة واحدة', 'حبة ونصف', 'حبتان', '2.5 حبة', '3 حبات', '10 حبات', '11 حبة'], 'tablets in words');
  eq([q('capsule', 1), q('capsule', 2), q('syrup', 5), q('syrup', '2.5'), q('mouthwash', 15), q('injection', 1)], ['كبسولة واحدة', 'كبسولتان', 'ملعقة صغيرة (5 مل)', 'نصف ملعقة صغيرة (2.5 مل)', '15 مل', 'إبرة واحدة'], 'each form with its own unit');
  eq([7.5, 10, 12.5, 15, 17.5, 20, 4, 1.25, 25].map(n => q('syrup', n)), ['ملعقة صغيرة ونصف (7.5 مل)', 'ملعقتان صغيرتان (10 مل)', 'ملعقتان صغيرتان ونصف (12.5 مل)', '3 ملاعق صغيرة (15 مل)', '3 ملاعق صغيرة ونصف (17.5 مل)', '4 ملاعق صغيرة (20 مل)', '4 مل', '1.25 مل', '25 مل'], 'syrup: teaspoons always with their ml; other amounts in ml alone');
  eq([5, 2.5, 10, 4].map(n => C.rxDoseEn({ drug_form: 'syrup', dose_qty: n })), ['1 teaspoon (5 ml) each time', '0.5 teaspoon (2.5 ml) each time', '2 teaspoons (10 ml) each time', '4 ml each time'], 'the same in English');
  eq([q('gel', 2), q('other', 2), q(null, 5), q('toString', 5), q('syrup', 0), q('syrup', null)], ['', '', '', '', '', ''], 'no unit, no form or no amount ⇒ nothing invented');
  const msg = items => strip(C.rxShareText({ head: { notes: 'راجعنا' }, items }));
  const N = { drug_name: 'Augmentin', drug_form: 'syrup', dosage: '457mg/5ml', dose_qty: 5, frequency: 'مرتين يومياً', duration: '5 أيام', instructions: 'بعد الأكل' };
  const O = { drug_name: 'augmantin', dosage: '457', frequency: '3', duration: '5' };
  ok(msg([N]).includes('\n1. Augmentin 457mg/5ml — شراب\nالجرعة: ملعقة صغيرة (5 مل) كل مرة\nالتكرار: مرتين يومياً\nالمدة: 5 أيام\n📌 بعد الأكل\n'), 'message: every number has its label and unit');
  ok(msg([O]).includes('\n1. augmantin\nالعيار: 457\nالتكرار: 3\nالمدة: 5\n') && !/الجرعة| مل|حبة|مرات/.test(msg([O])), 'an old prescription: labelled as saved, no unit guessed');
  ok(!/ • /.test(msg([N, O])) && msg([N, O]).includes('بعد الأكل\n\n2. augmantin'), 'no bare «457 • 3 • 5» line; a blank line between medicines');
  ok(msg([Object.assign({}, N, { drug_form: 'capsule', dose_qty: 4, frequency: C.RX_ONCE })]).includes('الجرعة: 4 كبسولات\nالتكرار: جرعة واحدة فقط'), 'a single dose does not say «each time»');
  const raw = C.rxShareText({ head: {}, items: [N] });
  ok(raw.includes('\u200F1. \u2068Augmentin \u2068457mg/5ml\u2069\u2069 — شراب') && (raw.match(/\u2068/g) || []).length === (raw.match(/\u2069/g) || []).length, 'the Latin name and strength are isolated, balanced');
  ok(/var text = rxShareText\(rx\);/.test(cut(F[CL], 'async function copyPrescription', '\n}\n')), 'copy = the WhatsApp text');
  // duration
  let rt = true; for (let n = 1; n <= 60; n++) for (const u of ['day', 'week']) { const p = C.rxDurParse(C.rxDurText(n, u)); if (!p || p.n !== n || p.unit !== u) rt = false; }
  ok(rt, 'duration text reads back to the same number and unit (1–60, days and weeks)');
  eq([C.rxDurText(1, 'day'), C.rxDurText(2, 'day'), C.rxDurText(5, 'day'), C.rxDurText(14, 'day'), C.rxDurText(2, 'week')], ['يوم واحد', 'يومان', '5 أيام', '14 يوماً', 'أسبوعان'], 'duration in words');
  eq([C.rxDurParse('5'), C.rxDurParse('٧ أيام'), C.rxDurParse('حتى انتهاء العلبة'), C.rxDurParse('0')], [{ n: 5, unit: 'day' }, { n: 7, unit: 'day' }, null, null], 'an old number, Arabic digits, free text');
  // what is missing
  const F0 = { drug_name: 'X', drug_form: 'tablet', dosage: '500mg', dose_qty: 1, frequency: 'كل 8 ساعات' };
  eq(C.rxMissing([F0, N]), [], 'complete ⇒ no warning');
  eq(C.rxMissing([Object.assign({}, N, { dose_qty: null })]), ['Augmentin: الكمية كل مرة'], 'syrup without an amount ⇒ warns');
  eq(C.rxMissing([Object.assign({}, F0, { frequency: '3', dosage: '500', dose_qty: null })]), ['X: الكمية كل مرة، وحدة العيار، التكرار'], 'bare numbers ⇒ warns');
  eq(C.rxMissing([Object.assign({}, F0, { drug_form: 'gel', dose_qty: null, dosage: '' })]), [], 'gel needs no amount');
  eq(C.rxMissing([Object.assign({}, F0, { drug_form: null })]), ['X: شكل الدواء'], 'no form ⇒ warns');
  eq(C.rxMissing([Object.assign({}, N, { dosage: '' }), Object.assign({}, F0, { dosage: '' })]), ['Augmentin: العيار'], 'syrup without its strength ⇒ warns, a tablet does not');
  const Z = { drug_name: 'Y', drug_form: 'other', dose_qty: null, dosage: '100mg', frequency: 'كل 8 ساعات' };
  eq(C.rxMissing([Z, Object.assign({}, Z, { instructions: 'تحميلة' })]), ['Y: الشكل بالتعليمات'], '«another form» must be named in the instructions');
  eq(C.rxDigits(' ٢٫٥ '), '2.5', 'Arabic digits and decimal mark');
  // templates and both writes carry the new fields
  ok(F[CL].split('drug_form: it.drug_form, dosage: it.dosage, dose_qty: it.dose_qty').length === 3, 'both template writes carry form and amount');
  ok(/drug_form: it\.drug_form,\s*dosage: it\.dosage \|\| null,\s*dose_qty: it\.dose_qty,/.test(F[CL]) && F[CL].split('drug_name, drug_form, dosage, dose_qty, frequency').length === 3, 'the prescription writes and reads them');
  // English
  const W = {}; W.window = W; vm.createContext(W); vm.runInContext(F[EN], W);
  eq(C.RX_FREQS.filter(f => !W.SyI18nDict[f]), [], 'English for every frequency');
  eq(Object.keys(C.RX_FORMS).filter(k => !C.RX_EN[k] || !!C.RX_EN[k][1] !== !!C.RX_FORMS[k].unit), [], 'English for every form and unit');
  const pat = t => { for (const [re, to] of W.SyI18nPatterns) if (re.test(t)) return t.replace(re, to); return null; };
  eq(['5 أيام', '14 يوماً', 'يومان', '3 أسابيع'].map(pat), ['5 days', '14 days', '2 days', '3 weeks'], 'English durations');
  // migration
  const fn = s => cut(s, 'CREATE OR REPLACE FUNCTION public.portal_info(', '\nCOMMIT;');
  const KEYS = "'form', i.drug_form, 'qty', i.dose_qty, ";
  ok(fn(F[M4]) && fn(F[M6]).split(KEYS).length === 2 && fn(F[M6]).replace(KEYS, '') === fn(F[M4]), 'portal_info = M284 literally + form and qty');
  const forms = (/ARRAY\[([^\]]+)\]/.exec(F[M6]) || [, ''])[1].replace(/'/g, '').split(', ');
  eq(forms, Object.keys(C.RX_FORMS), 'the database list = the page list');
  ok(F[SC].includes(KEYS) && /"drug_form" "text",\n    "dose_qty" numeric,/.test(F[SC]), 'schema snapshot follows');
  ok(F[BO].indexOf(M6) > F[BO].indexOf('migrations/295_') && F[BO].indexOf('migrations/295_') > 0, 'db-bootstrap applies M296 after M295');
  return R;
}
const read = () => Object.fromEntries(FILES.map(f => [f, fs.readFileSync(path.join(ROOT, f), 'utf8')]));
const R = run(read()), bad = R.filter(r => !r[0]);
bad.forEach(r => console.log('FAIL', r[1]));
if (!process.argv.includes('--self-test')) { console.log((bad.length ? '❌' : '✅') + ' prove-rx-form: ' + (R.length - bad.length) + '/' + R.length); process.exit(bad.length ? 1 : 0); }
const MUTS = [
  ['portal copy drifts', PO, "syrup:     { name: 'شراب', unit: 'مل' }", "syrup:     { name: 'شراب', unit: 'ملعقة' }"],
  ['a teaspoon without its ml', CL, "RX_SPOONS[n / 5] + ' (' + n + ' مل)'", 'RX_SPOONS[n / 5]'],
  ['message drops the amount', WA, 'v.lines.forEach(function(l){', "v.lines.filter(function(l){ return l[0] !== 'الجرعة'; }).forEach(function(l){"],
  ['message drops the labels', WA, "lines.push(l[0] + ': ' + ", 'lines.push('],
  ['old frequency guessed', WA, 'var v = rxItemView(it);', "var v = rxItemView(it); if (it.frequency === '3') v.lines.push(['', '3 مرات']);"],
  ['isolates gone', WA, "return '\\u2068' + t + '\\u2069';", 'return t;'],
  ['copy text forks again', CL, 'var text = rxShareText(rx);', "var text = '';"],
  ['days read back as weeks', CL, "unit: m[3] ? 'week' : 'day'", "unit: m[3] ? 'day' : 'week'"],
  ['syrup without an amount passes', CL, 'if (f && f.unit && it.dose_qty == null)', "if (f && f.unit === 'حبة' && it.dose_qty == null)"],
  ['bare frequency passes', CL, 'if (!it.frequency || RX_BARE.test(it.frequency))', 'if (!it.frequency)'],
  ['missing form passes', CL, "if (!f) miss.push('شكل الدواء');", ''],
  ['bare strength passes', CL, "if (it.dosage && RX_BARE.test(it.dosage)) miss.push('وحدة العيار');", ''],
  ['syrup without strength passes', CL, "if (it.drug_form === 'syrup' && !it.dosage) miss.push('العيار');", ''],
  ['another form left unnamed', CL, "if (it.drug_form === 'other' && !it.instructions) miss.push('الشكل بالتعليمات');", ''],
  ['prescription write loses the amount', CL, '        dose_qty: it.dose_qty,\n', ''],
  ['a frequency without English', EN, '"كل 8 ساعات": "Every 8 hours", ', ''],
  ['a second change in portal_info', M6, "'instructions', i.instructions) ORDER BY", "'instructions', i.instructions, 'x', 1) ORDER BY"],
  ['the database list misses a form', M6, "'gel', ", ''],
  ['bootstrap skips it', BO, "'" + M6 + "'", "'migrations/x.sql'"],
];
let red = 0;
for (const [name, f, a, b] of MUTS) {
  const F = read();
  if (F[f].split(a).length !== 2) { console.log('❌ مرساةٌ مفقودة: ' + name); process.exit(1); }
  F[f] = F[f].replace(a, () => b);
  if (run(F).some(r => !r[0])) red++; else console.log('MUTANT SURVIVED: ' + name);
}
const good = !bad.length && red === MUTS.length;
console.log((good ? '✅' : '❌') + ' prove-rx-form: ' + (R.length - bad.length) + '/' + R.length + ' · mutants ' + red + '/' + MUTS.length);
process.exit(good ? 0 : 1);
