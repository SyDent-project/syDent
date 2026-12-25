#!/usr/bin/env node
/* prove-msg-balance — رصيدُ المريض بالرسائل ولا رمزَ بأقواسه يصله (بلاغ المالك 24/12/2026: «{amount_due_date}» بتذكير المستحقات).
   يشغّل الكود الحيّ: SyClinicMsg (supabase-init.js) · دوالُّ بطاقة المريض وصفحة المرضى · كتلة PLACEHOLDER-GUARD بدالة ai-assist.
   --self-test: طفراتٌ على المصدر الحيّ، كلٌّ منها يجب أن يُسقط الفحص. */
'use strict';
process.emitWarning = () => {};
const fs = require('fs'), path = require('path'), vm = require('vm');
const strip = require('node:module').stripTypeScriptTypes;
const ROOT = path.join(__dirname, '..'), FN = 'supabase/functions/ai-assist/index.ts';
const FILES = ['supabase-init.js', 'pp-wa.js', 'patients.html', 'patient-profile.html', FN];
function slice(src, name) {
  const m = new RegExp('function ' + name + '\\s*\\(').exec(src); if (!m) throw new Error('missing ' + name);
  let d = 0;
  for (let k = src.indexOf('{', src.indexOf(')', m.index)); k < src.length; k++) { if (src[k] === '{') d++; else if (src[k] === '}' && --d === 0) return src.slice(m.index, k + 1); }
}
function run(S) {
  let pass = 0; const fails = [];
  const eq = (a, b, n) => { a = JSON.stringify(a); b = JSON.stringify(b); if (a === b) pass++; else fails.push(n + '\n      got: ' + a + '\n      exp: ' + b); };
  const init = S['supabase-init.js'];
  const cut = n => { const i = init.indexOf('window.' + n + ' = (function () {'); return init.slice(i, init.indexOf('\n', init.indexOf('})();', i)) + 1); };
  const mk = extra => { const c = Object.assign({ window: {}, currentUser: { id: 'u' }, console: { warn() {} } }, extra); vm.createContext(c); vm.runInContext(cut('SyDentName') + cut('SyClinicMsg'), c); return c; };
  const M = mk().window.SyClinicMsg, B = (s, u, cs, cu) => ({ SYP: { trueBalance: s, unearnedCredit: cs || 0 }, USD: { trueBalance: u, unearnedCredit: cu || 0 } });
  /* المبلغ */
  eq(M.due(B(350000, 0)).text, '350,000 ل.س', 'Syrian pounds with their unit');
  eq(M.due(B(0, 20.5)).text, '20.5 $', 'dollars with their unit');
  eq(M.due(B(350, 20)).text, '350 ل.س و 20 $', 'two currencies are listed, never added');
  eq(M.due(B(-500, 20)).text, '20 $', 'a credit in one currency does not hide a debt in the other');
  eq([M.due(B(0, 0)).text, M.due(B(-10, 0)).text, M.due(B(0.4, 0.004)).text, M.due(null).text], ['', '', '', ''], 'nothing owed ⇒ no amount');
  eq(M.due(B(500, 0, 200)).credit, '200 ل.س', 'an unapplied advance credit is reported'); eq(M.due(B(0, 0, 200)).credit, '', 'credit without a debt is not a debt');
  eq(M.due({ SYP: { trueBalance: 500, unearned: 200 } }).credit, '200 ل.س', 'the patients-page bag names');
  /* الرموز الباقية */
  eq(M.left('حتى {amount_due_date} و{amount_due_date} {اسم المريض} {{x1}}'), ['{amount_due_date}', '{اسم المريض}', '{{x1}}'], 'every leftover, once');
  eq(M.left('رسالة عادية (بأقواس) 1:30'), [], 'an ordinary message is clean');
  eq(M.left('قبل [المبلغ] و ____ {x}', true), ['[المبلغ]', '____', '{x}'], 'a blank left by the assistant in any shape'); eq(M.left('عيادة [النور] ____'), [], 'the doctor\'s own brackets are his');
  /* مبلغٌ مخترَع */
  { const D = { text: '350 ل.س', credit: '' }, V = { balance_due: '350 ل.س' }, n = (asked, text, v) => M.draftNotes(D, asked, text, v || V).map(x => /ليس من كلامك/.test(x) ? 'strange' : x);
    eq([n('تذكير', 'عليكم 350 ل.س'), n('ذكره بـ٥٠٠ ألف ليرة', 'عليكم 500,000 ليرة'), n('ادفع 20 $', 'المبلغ $20'), n('x', 'موعدكم 5 لسحب الخيط، خصم 20%، هاتف 0999')], [[], [], [], []], 'known amounts and plain numbers pass');
    eq([n('تذكير', 'عليكم 700 ل.س'), n('تذكير', 'عليكم ٧٠٠ ليرة'), n('تذكير', 'المبلغ 40 دولار')], [['strange'], ['strange'], ['strange']], 'a made-up amount is said');
    eq(n('تذكير بالقسط', 'القسط 100 $ والمتبقي 900 $', { remaining_total: '900', installment_amount: '100', balance_due: '1,000 $' }), [], 'instalment figures are the plan\'s'); eq(M.draftNotes({ text: '' }, 'تذكير بالمستحقات', 'عليكم 700 ل.س', {}).length, 2, 'both notes together'); }
  /* القالب */
  eq(M.unDue('المتبقي 350 ل.س. وسابقاً 1,350 ل.س و2350 ل.س', '350 ل.س'), 'المتبقي {balance_due}. وسابقاً 1,350 ل.س و2350 ل.س', 'only the whole number goes back to the placeholder');
  eq(M.unDue('x', ''), 'x', 'no balance ⇒ body unchanged'); eq(M.unDue('عليك 20 $', '20 $'), 'عليك {balance_due}', 'a dollar sign is literal');
  /* التنبيه */
  const none = M.moneyNote({ text: '' }, 'تذكير بالمستحقات'), unk = M.moneyNote(null, 'ذكّره بالمبلغ المتبقّي'), cr = M.moneyNote({ text: '5 $', credit: '1 $' }, 'تذكير بمستحقات مالية');
  eq([/لا يوجد مبلغ مستحق/.test(none), /تعذّرت قراءة/.test(unk), /رصيد مقدّم/.test(cr), M.moneyNote({ text: '5 $', credit: '' }, 'تذكير بالرصيد')], [true, true, true, ''], 'the three notes and the normal case');
  eq(['اعتذار عن تأجيل موعد', 'مواعيد جديدين', 'لدينا عرض تبييض', 'بدينا دوام جديد', 'معايدة دينية', 'تهنئة بالعيد', 'ضرسي عم يوجعني'].map(t => M.moneyNote({ text: '' }, t)), ['', '', '', '', '', '', ''], 'not about money ⇒ silent');
  eq(['ذكره بالدفعة', 'عليه مصاري', 'الدين يلي عليه', 'والمبلغ الباقي', 'تذكير بذمته', 'ذكره بالقسط', 'عليه فاتورة', '(دينه)'].map(t => !!M.moneyNote({ text: '' }, t)), [true, true, true, true, true, true, true, true], 'Syrian wording is understood');
  /* الزرّ */
  { const D = mk({ document: { createTextNode: x => ({ textContent: x }), createElement: t => ({ tag: t, textContent: '', setAttribute() {}, appendChild() {} }) } }).window.SyClinicMsg;
    const g = (v, w, dis, made) => { const kids = [], n = { style: {}, set textContent(x) { kids.length = 0; if (x) kids.push(x); }, appendChild: e => kids.push(e.textContent) }, b = { disabled: false }; const r = D.guard({ value: v, disabled: !!dis }, b, n, w, made); return [r, b.disabled, n.style.display, n.className, kids.join('|')]; };
    eq(g('حتى {x_y}', ''), [false, true, '', 'wa-note wa-note-stop', 'رمز بلا قيمة:|{x_y}|— |اكتب القيمة مكانه أو احذفه ليعمل الإرسال.'], 'a leftover stops the button and is named');
    eq(g('تمام', 'انتبه'), [true, false, '', 'wa-note wa-note-warn', 'انتبه'], 'a warning does not stop it'); eq(g('تمام', '').slice(0, 3), [true, false, 'none'], 'clean ⇒ nothing shown');
    eq(g('{x_y}', '', true)[1], false, 'while writing the button state is not touched'); }
  eq(/if \(seq !== _ppWaSeq \|\| !ppWaIsOpen\(\)\) return;/.test(S['pp-wa.js']) && (S['patients.html'].match(/if \(_prmAiCur !== cur\) return;/g) || []).length, 3, 'a late reply never enters another message');
  /* بطاقة المريض */
  { const base = { patient: { name: 'أحمد الحسين' }, CLINIC_SETTINGS_WA: { clinic_name: 'عيادة النور', clinic_phone: '0933' }, ppBookingLink: () => '', _sessLoadedOk: true, _payLoadedOk: true, _splitsLoadedOk: true, _adjLoadOk: true };
    const P = (bags, o) => { const c = mk(Object.assign({}, base, { computeFinancials: () => ({ bags }) }, o)); vm.runInContext(['ppWaDue', 'ppWaVarData', 'ppWaAllowList'].map(n => slice(S['pp-wa.js'], n)).join('\n'), c); return c; };
    eq(P(B(350, 0)).ppWaVarData().balance_due, '350 ل.س', 'the free message knows the balance'); eq('balance_due' in P(B(0, 0)).ppWaVarData(), false, 'no debt ⇒ the placeholder does not exist');
    eq([P(B(350, 0), { _splitsLoadedOk: false }).ppWaDue(), P(B(350, 0), { _adjLoadOk: false }).ppWaDue(), P(B(350, 0), { _sessLoadedOk: false }).ppWaDue(), P(B(350, 0), { _payLoadedOk: false }).ppWaDue()], [null, null, null, null], 'an incomplete read ⇒ no amount');
    const c = P(B(350, 0)); eq(c.ppWaAllowList(c.ppWaVarData()), ['{clinic_name}', '{clinic_phone}', '{balance_due}'], 'names only go to the model, no values'); }
  /* صفحة المرضى */
  { const src = S['patients.html'];
    const P = (bags, okRead) => { const c = mk({ finMapOk: okRead !== false, finMap: { a: { bags } }, PRM_CLINIC_NAME: 'عيادة النور', PRM_CLINIC_PHONE: '0933', prmBookingLink: () => '', prmStripBookingIfDisabled: t => t });
      vm.runInContext(['prmMsgData', 'prmApplyPlaceholders', 'prmWaAllowList', 'prmAiDue', 'prmAiVars', 'prmAiAllowList', 'prmAiResolve', 'prmAiLeftovers'].map(n => slice(src, n)).join('\n'), c); return c; };
    const p = { id: 'a', name: 'أحمد' }, U = (t, u) => ({ SYP: { trueBalance: t, unearned: u || 0 }, USD: { trueBalance: 0, unearned: 0 } });
    eq(P(U(350)).prmAiResolve('مرحباً {الاسم}، عليكم {balance_due} {bad_one}', p), 'مرحباً أحمد، عليكم 350 ل.س {bad_one}', 'filled; an unknown one stays visible');
    eq(P(U(350)).prmAiAllowList(p).includes('{balance_due}'), true, 'offered to the model'); eq(P(U(350)).prmAiAllowList(p, { remaining_total: '900' }).includes('{balance_due}'), false, 'instalment message keeps to its plan');
    eq([P(U(0)).prmAiAllowList(p).includes('{balance_due}'), P(U(350), false).prmAiDue(p)], [false, null], 'no debt or an incomplete read ⇒ not offered');
    eq(/finMapOk = \[sRes, pRes, spRes, aRes\]\.every\(r => r && !r\.error\);/.test(src), true, 'all four ledgers must be read');
    eq([/if \(!prmAiGuard\(\)\) return;/.test(slice(src, 'prmAiSend')), /if \(!ppWaGuard\(\)\) return;/.test(slice(S['pp-wa.js'], 'ppWaComposeSend'))], [true, true], 'both send functions stop'); }
  /* الخادم */
  { const s = S[FN], a = s.indexOf('// ═══ PLACEHOLDER-GUARD BEGIN ═══'), b = s.indexOf('// ═══ PLACEHOLDER-GUARD END ═══');
    const { t, i } = vm.runInNewContext(strip(s.slice(a, b)) + ';({ t: tidyPlaceholders, i: inventedPlaceholders })', {}), A = ['{clinic_phone}', '{balance_due}'];
    eq(i('مرحباً {الاسم} حتى {amount_due_date} [المبلغ] ____ {balance_due}', A), ['{amount_due_date}', '[المبلغ]', '____'], 'the owner\'s case is caught, allowed ones pass');
    eq(t('{{balance_due}} { clinic_phone } { الاسم }', A), '{balance_due} {clinic_phone} {الاسم}', 'shape fixed when the name is allowed'); eq(t('{{zzz}}', A), '{{zzz}}', 'an invented one is not disguised');
    eq(t('عليكم {balance_due} ل.س. و{balance_due} ليرة سورية و{balance_due} ليرات', A), 'عليكم {balance_due}. و{balance_due} و{balance_due}', 'the unit is not doubled');
    eq((s.match(/msgPlaceholders = sanitizePlaceholders/g) || []).length, 3, 'all three patient-message features are checked');
    eq(/if \(bad\.length\) \{[\s\S]{0,120}const redo = await runModel\(userContent \+/.test(s), true, 'one rewrite naming the invented one'); eq(/"\{balance_due\}": "كامل المبلغ/.test(s) && /placeholderLine\(/.test(s), true, 'the model is told what it means');
    eq(/\^\\\{\[a-z\]\[a-z_\]\{1,39\}\\\}\$/.test(s), true, 'only field names are accepted from the browser'); }
  return { pass, fails };
}
const S = {}; FILES.forEach(f => { S[f] = fs.readFileSync(path.join(ROOT, f), 'utf8'); });
const r = run(S);
if (r.fails.length) { r.fails.forEach(f => console.log('  ✗ ' + f)); console.log('❌ prove-msg-balance: ' + r.fails.length + ' فشل'); process.exit(1); }
if (!process.argv.includes('--self-test')) { console.log('✅ prove-msg-balance: ' + r.pass + '/' + r.pass); process.exit(0); }
const I = 'supabase-init.js', MUT = [
  ['zero shown as a debt', I, 'if (!(t > c[2])) return;', ''], ['credit ignored', I, "if (u > c[2]) credit.push(", 'if (false) credit.push('],
  ['one currency label', I, "['USD', '$', 0.005]", "['USD', 'ل.س', 0.005]"], ['leftovers narrow again', I, ': /\\{+[^{}\\n]{1,60}\\}+/g) || [])', ': /\\{+[a-z]{1,60}\\}+/g) || [])'],
  ['template cuts inside a bigger number', I, "'(^|[^\\\\d,.])'", "'()'"], ['button not stopped', I, 'btn.disabled = L.length > 0;', 'btn.disabled = false;'],
  ['silent about nothing owed', I, '(!d.text ? NOTE.none', "(!d.text ? ''"], ['a failed read is silent', I, 'return !d ? NOTE.unknown', "return !d ? ''"], ['warns on everything', I, "if (!aboutMoney(text)) return '';", ''],
  ['made-up amounts pass', I, 'if (!any && !m[1] && !m[4]) continue;', 'if (!any) continue;'], ['«لدينا» is money again', I, '(?:ه|ها|هم|ك|كم)?(?![\\u0621-\\u064A])|ديون', '|ديون'], ['assistant blanks pass', I, 'match(made ?', 'match(false ?'], ['late reply overwrites (card)', 'pp-wa.js', 'if (seq !== _ppWaSeq || !ppWaIsOpen()) return;', ''],
  ['card trusts an incomplete read', 'pp-wa.js', '|| !_sessLoadedOk || !_payLoadedOk || !_splitsLoadedOk || !_adjLoadOk) return null;', ') return null;'], ['card has no balance', 'pp-wa.js', 'if (due && due.text) d.balance_due = due.text;', ''],
  ['card sends anyway', 'pp-wa.js', 'if (!ppWaGuard()) return;', ''], ['page has no balance', 'patients.html', 'if (due && due.text) d.balance_due = due.text;', ''],
  ['page trusts an incomplete read', 'patients.html', '(finMapOk && p)', '(p)'], ['instalment shows the whole account', 'patients.html', 'if (d.remaining_total) delete d.balance_due;', ''], ['page sends anyway', 'patients.html', 'if (!prmAiGuard()) return;', ''],
  ['server lets it through', FN, 'return found.filter((t, i) => !ok.includes(t)', 'return found.filter((t, i) => false && !ok.includes(t)'], ['doubled unit', FN, '"{balance_due}");\n}', '"{balance_due} ل.س");\n}'],
  ['no rewrite', FN, 'const redo = await runModel(userContent +', 'const redo = ({ text: "", error: "x" }) || (userContent +'], ['one feature unchecked', FN, 'const placeholders = msgPlaceholders = sanitizePlaceholders(input?.placeholders);\n    /*', 'const placeholders = sanitizePlaceholders(input?.placeholders);\n    /*']
];
let bit = 0;
for (const [n, f, a, b] of MUT) {
  if (S[f].split(a).length !== 2) { console.log('  ✗ mutation anchor: ' + n); process.exit(1); }
  let dead; try { dead = run(Object.assign({}, S, { [f]: S[f].split(a).join(b) })).fails.length > 0; } catch (e) { dead = true; }
  if (dead) bit++; else console.log('  ✗ طفرة لم تعضّ: ' + n);
}
console.log((bit === MUT.length ? '✅' : '❌') + ' prove-msg-balance: ' + r.pass + '/' + r.pass + ' · ' + bit + '/' + MUT.length + ' طفرات عضّت'); process.exit(bit === MUT.length ? 0 : 1);
