/* prove-discount-bearer — M286 «مَن يتحمّل الخصم؟» (ج1: الربطُ بالجلسة والاختيار، 20/12/2026).
   (١) الدوالُّ الصرفة بين SYDENT_ADJ_BEARER_START/END بـpatient-profile.html تُشغَّل بـvm:
       الجلساتُ المؤهّلة (منجزة · بسعر · ليست متابعة · بقي منها شيء بعد خصوماتها وإعداماتها — مرآةُ trg_session_link)،
       مَن يُسأل عنه (غيرُ المالك بنسبة/راتب+نسبة)، وما ينقص من حصته (عيادة 0 · مشترك × نسبته · طبيب كاملاً).
   (٢) الأسلاك: المودال يرسل session_id وbearer (والاسترداد بلا جلسة) ويمنع ما يتجاوز المتبقي، والقائمةُ تُبنى
       عند الفتح، والعملةُ تُقفل بعملة الجلسة؛ البطاقةُ تقرأ أعمدةَ الطبيب الثلاثة وتعود للسابقة إن غابت الهجرة؛
       صفحةُ الموظفين تقرأ الاختيار الافتراضي وتحفظه بطلبٍ منفصل بعد حفظ البطاقة.
   (٣) النصوصُ التي يبنيها الكود تمرّ بمحرّك SyI18n الحقيقي (theme.js + i18n-en.js): لا يبقى حرفٌ عربي إلا اسمُ الطبيب.
   --self-test يشغّل طفرات يجب أن تُكشف كلها. */
'use strict';
const fs = require('fs'), path = require('path'), vm = require('vm');
const ROOT = path.join(__dirname, '..');
const FILES = ['patient-profile.html', 'pp-core.js', 'employees.html', 'i18n-en.js', 'theme.js', 'migrations/286_discount_bearer.sql', 'scripts/validate.sh'];
const load = () => Object.fromEntries(FILES.map(f => [f, fs.readFileSync(path.join(ROOT, f), 'utf8')]));
const AR = /[\u0600-\u06FF]/;

function run(F) {
  let pass = 0, fail = 0; const bad = [];
  const ok = (c, name) => { if (c) pass++; else { fail++; bad.push(name); } };
  const P = F['patient-profile.html'];
  // (١) الدوالُّ الصرفة
  const a = P.indexOf('/* SYDENT_ADJ_BEARER_START */'), b = P.indexOf('/* SYDENT_ADJ_BEARER_END */');
  ok(a > 0 && b > a, 'the pure block is marked');
  const ctx = { Number, Math, String, isFinite };
  vm.createContext(ctx);
  try { vm.runInContext(P.slice(a, b), ctx); } catch (e) { ok(false, 'the pure block runs: ' + e.message); return { pass, fail, bad }; }
  const { adjEligibleSessions: E, adjBearerAsk: ASK, adjBearerOf: OF, adjBearerShare: SH, adjLeftAfter: LA, adjNeedsSession: NS } = ctx;
  const S = [
    { id: 's1', status: 'completed', cost: 100, date: '2026-12-01' },
    { id: 's2', status: 'completed', cost: 200, date: '2026-12-10' },
    { id: 's3', status: 'planned', cost: 300, date: '2026-12-11' },
    { id: 's4', status: 'completed', cost: 0, date: '2026-12-12' },
    { id: 's5', status: 'completed', cost: 0, parent_id: 's2', date: '2026-12-13' },
    { id: 's6', cost: 50, date: '2026-11-01' },
    { id: 's7', status: 'completed', cost: 80, date: '2026-12-05' },
    { id: 's8', status: 'completed', cost: 40, parent_id: 's1', date: '2026-12-06' }
  ];
  const A = [
    { session_id: 's1', kind: 'discount', amount: 30 }, { session_id: 's1', kind: 'write_off', amount: 20 },
    { session_id: 's1', kind: 'refund', amount: 999 }, { session_id: 's7', kind: 'discount', amount: 80 },
    { session_id: null, kind: 'discount', amount: 10 }, { session_id: 's2', kind: 'discount', amount: '12.5' }
  ];
  const L = E(S, A), ids = L.map(x => x.s.id).join(',');
  ok(ids === 's2,s1,s6', 'eligible: completed (no status ⇒ completed), priced, not a follow-up, something left — newest first (got ' + ids + ')');
  const left = id => (L.find(x => x.s.id === id) || {}).left;
  ok(left('s1') === 50, 'left = price − its discounts and write-offs (a refund is not one)');
  ok(left('s2') === 187.5, 'amounts stored as text still count, to the cent');
  ok(!L.some(x => x.s.id === 's7'), 'a session already discounted to zero is not offered');
  ok(E(null, null).length === 0 && E(S, null).length === 4, 'no sessions or no adjustments: no crash');
  ok(E([{ id: 'x', status: 'completed', cost: 10, date: '2026-01-01' }], [{ session_id: 'x', kind: 'discount', amount: 9.996 }]).length === 0, 'a remainder under half a cent is nothing left');
  ok(ASK({ is_owner: false, compensation_model: 'percentage' }) && ASK({ is_owner: false, compensation_model: 'hybrid' }), 'asked for a doctor on a share (percentage · salary + share)');
  ok(!ASK({ is_owner: true, compensation_model: 'percentage' }), 'never asked for the owner');
  ok(!ASK({ is_owner: false, compensation_model: 'salary' }) && !ASK({ is_owner: false, compensation_model: 'none' }) && !ASK({ is_owner: false }), 'not asked for a fixed salary or no pay (nothing to take from)');
  ok(!ASK(null) && !ASK(undefined), 'no doctor ⇒ not asked');
  ok(OF('shared') === 'shared' && OF('provider') === 'provider' && OF('clinic') === 'clinic' && OF(null) === 'clinic' && OF('x') === 'clinic', 'anything but shared/provider reads as the clinic');
  ok(SH(10000, 'clinic', 30) === 0 && SH(10000, null, 30) === 0, 'on the clinic: nothing off the share');
  ok(SH(10000, 'shared', 30) === 3000 && SH(333, 'shared', 33) === 109.89, 'shared: the discount × the doctor\'s %, to the cent');
  ok(SH(10000, 'provider', 30) === 10000, 'on the doctor: the whole discount');
  // (١ب) المتبقي بعد المبلغ المكتوب الآن (21/12: «حاطط خصم ١٠٠٠ ليش كاتب ٥٠٠٠؟»)
  ok(typeof LA === 'function', 'adjLeftAfter exists');
  if (typeof LA === 'function') {
    const r1 = LA(5000, 1000), r2 = LA(5000, 5000), r3 = LA(5000, 6000), r4 = LA(187.5, 0.25);
    ok(r1 && r1.after === 4000 && !r1.over, 'left after: 5,000 − 1,000 = 4,000 (got ' + JSON.stringify(r1) + ')');
    ok(r2 && r2.after === 0 && !r2.over, 'the whole remainder is allowed (0 left)');
    ok(r3 && r3.over && r3.after === 0, 'more than left ⇒ over, never a negative remainder');
    ok(r4 && r4.after === 187.25 && !r4.over && LA(10, 10.004).over === false && LA(10, 10.01).over === true, 'to the cent, with the same half-cent tolerance as save');
    ok(LA(5000, NaN) === null && LA(5000, 0) === null && LA(5000, -3) === null, 'nothing typed ⇒ the plain remainder line');
  }
  // (١ج) بلا جلسة يُمنع حين للمريض جلسةٌ مؤهّلة لطبيبٍ بنسبة (21/12)
  ok(typeof NS === 'function', 'adjNeedsSession exists');
  if (typeof NS === 'function') {
    const D = { dS: { is_owner: false, compensation_model: 'percentage' }, dH: { is_owner: false, compensation_model: 'hybrid' }, dO: { is_owner: true, compensation_model: 'percentage' }, dF: { is_owner: false, compensation_model: 'salary' } };
    const of = id => D[id] || null, L1 = id => [{ s: { id: 'a', provider_id: id }, left: 10 }];
    ok(NS(L1('dS'), of) && NS(L1('dH'), of), 'a session of a doctor on a share (percentage · salary + share) ⇒ the session is required');
    ok(!NS(L1('dO'), of) && !NS(L1('dF'), of) && !NS(L1(null), of) && !NS(L1('zz'), of), 'only the owner\'s, a fixed salary\'s, no doctor or an unknown one ⇒ no session is fine');
    ok(!NS([], of) && !NS(null, of), 'no eligible session ⇒ no session is fine');
    ok(NS([L1('dO')[0], L1('dF')[0], L1('dS')[0]], of), 'one such session among others is enough');
    const U = [{ s: { id: 'u', provider_id: 'dS', currency: 'USD' }, left: 5 }];
    ok(!NS(L1('dS'), of, 'USD') && NS(L1('dS'), of, 'SYP') && NS(U, of, 'USD') && !NS(U, of, 'SYP') && !NS(U, of), 'only sessions in the discount\'s currency count (each currency is distributed on its own); no currency ⇒ SYP');
  }
  ok(/function _adjNeedsSession\(\) \{\n  var cur = 'SYP';\n  try \{ cur = window\.SyDentCurPick\.read\('adjAmount'\) \|\| 'SYP'; \} catch \(e\) \{\}\n  return adjNeedsSession\(adjEligibleSessions\(sessions, adjustments\), _adjDocById, cur\);/.test(P), 'the card asks about this patient\'s eligible sessions in the discount\'s currency');
  ok(/if \(_cr && !_cr\.__adjHook\) \{ _cr\.__adjHook = true; _cr\.addEventListener\('click', function \(\) \{ setTimeout\(onAdjAmountInput, 0\); \}\); \}/.test(P), 'switching the currency (even with no amount) redraws the line, once per modal');
  ok(/if \(!adjSess && kind !== 'refund' && _adjNeedsSession\(\)\) \{ showToast\('⚠️ عند المريض جلسات لأطباء بنسبة — اختر الجلسة ليُسأل مَن يتحمّل الخصم'\); return; \}/.test(P), 'save: no session is stopped then (a refund never)');
  ok(/if \(kind !== 'refund' && _adjNeedsSession\(\)\) \{ hint\.style\.color = 'var\(--orange\)'; hint\.textContent = '⚠️ عند المريض جلسات لأطباء بنسبة — اختر الجلسة ليُسأل مَن يتحمّل الخصم'; return; \}/.test(P), 'the line says so before saving');
  ok(/oninput="onAdjAmountInput\(\)"/.test(P) && /function onAdjAmountInput\(\) \{\n  var kindEl = document\.getElementById\('adjKind'\), kind = kindEl \? kindEl\.value : 'discount';\n  _adjSessionHint\(kind === 'refund' \? null : _adjPickedSession\(\), kind\);\n  onAdjBearerChange\(\);/.test(P), 'typing the amount updates the session line and the share hint');
  ok(/  _adjSessionHint\(x, kind\);\n/.test(P), 'picking a session or a kind redraws the line');
  ok(/if \(r\.over\) \{ hint\.style\.color = 'var\(--red\)'; hint\.textContent = '⚠️ المبلغ أكبر من المتبقي على الجلسة \('/.test(P) && /hint\.style\.color = 'var\(--text2\)';/.test(P), 'over the remainder ⇒ red, and back to normal after');
  ok(/escapeHtml\(_adjSessLabel\(x\.s\) \+ ' · ' \+ fmt\(x\.left\) \+ ' ' \+ _rowLbl\(x\.s\) \+ \(doc \? ' · ' \+ doc\.name : ''\)\)/.test(P), 'the option shows the remainder before the doctor (a narrow select cut it to «000»)');
  ok(SH(100, 'shared', 150) === 100 && SH(100, 'shared', -5) === 0 && SH(100, 'shared', 'x') === 0, 'a broken % is clamped to 0–100');
  ok(SH(0, 'provider', 30) === 0 && SH(-5, 'provider', 30) === 0, 'no amount ⇒ nothing');
  // (٢) الأسلاك
  ok(/<select id="adjSession" onchange="onAdjSessionChange\(\)"><\/select>/.test(P), 'the modal has the session picker');
  ok(['clinic', 'shared', 'provider'].every(v => P.includes('<input type="radio" name="adjBearer" value="' + v + '" onchange="onAdjBearerChange()">')), 'the three choices are in the modal');
  ok(/id="adjBearerGroup" style="display:none;"/.test(P), 'the question starts hidden');
  ok(/fillAdjSessions\(\);   \/\/ M286\n  onAdjKindChange\(\);\n  openModal\('adjModal'\);/.test(P), 'the list is built on every open, before the kind decides what shows');
  ok(/if \(sg\) sg\.style\.display = \(kind === 'refund'\) \? 'none' : '';\n  onAdjSessionChange\(\);/.test(P), 'a refund hides the session; switching kind re-reads it');
  ok(/var x = \(kind === 'refund'\) \? null : _adjPickedSession\(\);/.test(P), 'a refund never takes the session');
  ok(/var ask = !!\(x && adjBearerAsk\(doc\)\);\n  if \(bg\) bg\.style\.display = ask \? '' : 'none';/.test(P), 'the question shows only for a session whose doctor is asked about');
  ok(/var def = adjBearerOf\(doc\.discount_bearer\);/.test(P), 'the doctor\'s default is the first choice');
  ok(/window\.SyDentCurPick\.lock\('adjAmount', _rowCur\(x\.s\)\);/.test(P) && /\} else window\.SyDentCurPick\.unlock\('adjAmount'\);/.test(P), 'the currency follows the session (and unlocks with none)');
  ok(/var adjSess = \(kind === 'refund'\) \? null : _adjPickedSession\(\);/.test(P), 'save: a refund carries no session');
  ok(/var adjBearer = adjSess \? \(adjBearerAsk\(adjSessDoc\) \? _adjBearerPicked\(\) : 'clinic'\) : null;/.test(P), 'save: the choice only where asked; a linked session otherwise on the clinic; no session ⇒ NULL as before');
  ok(/if \(adjSess && amount > adjSess\.left \+ 0\.005\) \{ showToast\(/.test(P), 'save: more than what is left is stopped before the server');
  ok(/session_id: adjSess \? adjSess\.s\.id : null,\s+\/\/ M286\n\s+bearer: adjBearer,/.test(P), 'save: session_id and bearer are sent');
  ok(!/provider_id: adjSess/.test(P), 'save: the doctor is not sent (the server takes it from the session)');
  ok(/showToast\('⚠️ ' \+ _adjSaveErrText\(res\.error\)\);/.test(P) && /adjustment_exceeds_session:\(\[0-9\.\]\+\)/.test(P), 'the server\'s refusals read as words');
  ok(/\+ tagFor\(a\.kind, a\) \+ _adjLinkHtml\(a\) \+/.test(P), 'each discount row shows its session and who bears it');
  ok(/session_id: res\.data\.session_id \|\| null, provider_id: res\.data\.provider_id \|\| null, bearer: res\.data\.bearer \|\| null \}/.test(P), 'the audit log records the link');
  const C = F['pp-core.js'];
  ok(/\.select\('id, name, color, is_owner, is_active, user_id, role, compensation_model, share_percent, share_history, discount_bearer'\)/.test(C), 'the card reads the doctors\' pay model, share and default');
  ok(/if \(dRes\.error && \/discount_bearer\|compensation_model\|share_percent\|share_history\/i\.test[\s\S]{0,300}\.select\('id, name, color, is_owner, is_active, user_id, role'\)/.test(C), 'without the migration the card falls back to the previous columns');
  const EM = F['employees.html'];
  ok(/<select id="eDocDiscountBearer">\s*<option value="clinic">على العيادة فقط<\/option>\s*<option value="shared">مشترك حسب نسبته<\/option>\s*<option value="provider">على الطبيب كاملاً<\/option>/.test(EM), 'the employee card offers the default');
  ok(/monthly_salary, salary_currency, discount_bearer'\)/.test(EM), 'the employees page reads the default');
  ok(/_m286DocId = insDoc\.data\.id;/.test(EM) && /_m286DocId = origEmp\.doctor_id;/.test(EM), 'a new card and an edited card both save the default');
  ok(/try \{ await _saveDiscountBearer\(_m286DocId\); \}/.test(EM), 'the default is saved after the card');
  ok(/\$\('shareFieldRow'\)\.style\.display === 'none'\) return;/.test(EM), 'no default is written for a doctor with no share');
  ok(/if \(orig && _discountBearerOf\(orig\.discount_bearer\) === want\) return;/.test(EM), 'an unchanged default writes nothing');
  ok(/\.update\(\{ discount_bearer: want \}\)\s*\.eq\('id', docId\)\.eq\('owner_id', currentUser\.id\);/.test(EM), 'the default is written to this clinic\'s card only');
  ok(/if \(docRes\.error && \/discount_bearer\/i\.test/.test(EM), 'without the migration the page drops only that column');
  ok(F['scripts/validate.sh'].includes("sy 'bash \"$S/discount-bearer-db/run.sh\" --self-test | tail -1'"), 'the database prover is in the gate');
  // (٣) النصوصُ المبنية بالإنجليزية
  const store = { 'sydent.lang': 'en' };
  const el = () => ({ getAttribute: () => null, setAttribute() {}, closest: () => null, nodeName: 'DIV' });
  const ectx = { console, setTimeout: () => 0, localStorage: { getItem: k => store[k] || null, setItem() {} },
    location: { search: '', pathname: '/patient-profile.html', reload() {} },
    document: { readyState: 'complete', title: '', documentElement: { classList: { add() {} } }, body: el(), write() {}, querySelector: () => null,
      getElementById: () => null, addEventListener() {}, createTreeWalker: () => ({ nextNode: () => null }), createElement: () => Object.assign(el(), { addEventListener() {} }) },
    MutationObserver: function () { this.observe = () => {}; } };
  ectx.window = ectx; ectx.window.addEventListener = () => {};
  vm.createContext(ectx);
  const th = F['theme.js'], ts = th.indexOf('/* ── SyI18n'), te = th.indexOf('})();', ts) + 5;
  vm.runInContext(F['i18n-en.js'], ectx); vm.runInContext(th.slice(ts, te), ectx);
  const t = s => ectx.window.SyI18n.t(s);
  const DOC = 'Dr Sami';   // اسمُ الطبيب بياناتٌ تبقى كما كُتبت — باللاتينية هنا كي يُكشف أيُّ عربيٍّ باقٍ
  const built = [
    '— بلا جلسة (على العيادة) —', 'اربط الخصم بالجلسة ليُسأل عن حصة طبيبها. بلا جلسة يبقى على العيادة.',
    '⚠️ عند المريض جلسات لأطباء بنسبة — اختر الجلسة ليُسأل مَن يتحمّل الخصم',
    'المتبقي على الجلسة: 5,000 ل.س ← بعد هذا الخصم: 4,000 ل.س', 'المتبقي على الجلسة: 120.5 $ ← بعد هذا الإعدام: 20.5 $',
    'المتبقي على الجلسة بعد خصوماتها: 250,000 ل.س', 'المتبقي على الجلسة بعد خصوماتها: 120.5 $',
    'حصة ' + DOC + ' لا تتأثر — العيادة تتحمّل الخصم كاملاً.',
    'ينقص من حصة ' + DOC + ' نسبتُه (30%) من الخصم: 3,000 ل.س، والباقي على العيادة.',
    'ينقص من حصة ' + DOC + ' نسبتُه (30%) من الخصم، والباقي على العيادة.',
    'ينقص الخصم كاملاً من حصة ' + DOC + ': 10,000 ل.س.', 'ينقص الخصم كاملاً من حصة ' + DOC + '.',
    'على العيادة', 'مشترك مع ' + DOC, 'على ' + DOC + ' كاملاً',
    '💱 الجلسة بعملةٍ أخرى — أعد كتابة المبلغ بـ$', '⚠️ المبلغ أكبر من المتبقي على الجلسة (5,000 ل.س)', '⚠️ المبلغ أكبر من المتبقي على الجلسة (5,000)',
    '⚠️ الجلسة غير منجزة — الخصم على جلسةٍ منجزة فقط', '⚠️ عملة الخصم غير عملة الجلسة', '⚠️ الجلسة بلا طبيب — يبقى الخصم على العيادة',
    '⚠️ تعذّر ربط الخصم بالجلسة — حدّث الصفحة وأعد المحاولة', '⚠️ حُفظ الموظف، لكن تعذّر حفظ اختيار الخصم الافتراضي',
    'الجلسة', 'مَن يتحمّل الخصم؟', 'العيادة فقط', 'مشترك حسب نسبة الطبيب', 'الطبيب كاملاً',
    'الخصم على جلسات هذا الطبيب (افتراضياً)', 'على العيادة فقط', 'مشترك حسب نسبته', 'على الطبيب كاملاً'
  ];
  const nums = s => (s.match(/\d+(?:[.,]\d+)*/g) || []).join(' ');
  built.forEach(s => { const e = t(s); ok(!AR.test(e) && nums(e) === nums(s), 'English: «' + s + '» → «' + e + '»'); });
  ok(t('مشترك مع ' + DOC).includes(DOC) && t('على ' + DOC + ' كاملاً').includes(DOC), 'the doctor\'s name survives translation');
  // الكود يبني النصوصَ نفسها التي فُحصت (لا نسخةً منفصلة تنحرف)
  ["'المتبقي على الجلسة: '", "' ← بعد '", "'هذا الإعدام' : 'هذا الخصم'", 'المتبقي على الجلسة بعد خصوماتها: ', "' لا تتأثر — العيادة تتحمّل الخصم كاملاً.'", "' نسبتُه ('", "'%) من الخصم'", "'، والباقي على العيادة.'",
   "'ينقص الخصم كاملاً من حصة '", "'مشترك مع '", "' كاملاً'", "'<span>على العيادة</span>'", '>— بلا جلسة (على العيادة) —<'].forEach(x => ok(P.includes(x), 'the page builds «' + x + '»'));
  return { pass, fail, bad };
}

function report(r) { return r.pass + '/' + (r.pass + r.fail); }
if (process.argv.includes('--self-test')) {
  const base = run(load());
  if (base.fail) { console.log('❌ prove-discount-bearer: baseline ' + report(base) + '\n  ' + base.bad.join('\n  ')); process.exit(1); }
  const rep = (f, a, b) => ({ f, a, b });
  const M = [
    ['a planned session offered', rep('patient-profile.html', "return s && (s.status || 'completed') === 'completed' && !s.parent_id", "return s && !s.parent_id")],
    ['a follow-up session offered', rep('patient-profile.html', "=== 'completed' && !s.parent_id && (Number(s.cost) || 0) > 0", "=== 'completed' && (Number(s.cost) || 0) > 0")],
    ['a refund counted as used', rep('patient-profile.html', "if (!a || !a.session_id || (a.kind !== 'discount' && a.kind !== 'write_off')) return;", "if (!a || !a.session_id) return;")],
    ['a write-off not counted', rep('patient-profile.html', "if (!a || !a.session_id || (a.kind !== 'discount' && a.kind !== 'write_off')) return;", "if (!a || !a.session_id || a.kind !== 'discount') return;")],
    ['fully discounted still offered', rep('patient-profile.html', ".filter(function (x) { return x.left > 0.005; })", ".filter(function (x) { return x.left >= 0; })")],
    ['oldest first', rep('patient-profile.html', "return String(y.s.date || '').localeCompare(String(x.s.date || ''));", "return String(x.s.date || '').localeCompare(String(y.s.date || ''));")],
    ['the owner asked', rep('patient-profile.html', "return !!(doc && !doc.is_owner && (", "return !!(doc && (")],
    ['salary-only asked', rep('patient-profile.html', "(doc.compensation_model === 'percentage' || doc.compensation_model === 'hybrid')", "(doc.compensation_model !== 'none')")],
    ['shared = the whole discount', rep('patient-profile.html', "  return Math.round(a * p) / 100;\n}", "  return a;\n}")],
    ['on the doctor = his share only', rep('patient-profile.html', "  if (b === 'provider') return a;\n", "")],
    ['no clamp', rep('patient-profile.html', "if (!isFinite(p) || p < 0) p = 0; if (p > 100) p = 100;", "if (!isFinite(p)) p = 0;")],
    ['the question always shown', rep('patient-profile.html', "if (bg) bg.style.display = ask ? '' : 'none';", "if (bg) bg.style.display = '';")],
    ['no doctor default', rep('patient-profile.html', "var def = adjBearerOf(doc.discount_bearer);", "var def = 'clinic';")],
    ['the session not sent', rep('patient-profile.html', "session_id: adjSess ? adjSess.s.id : null,", "session_id: null,")],
    ['the choice not sent', rep('patient-profile.html', "      bearer: adjBearer,", "      bearer: null,")],
    ['a refund takes the session', rep('patient-profile.html', "var adjSess = (kind === 'refund') ? null : _adjPickedSession();", "var adjSess = _adjPickedSession();")],
    ['no over-the-price stop', rep('patient-profile.html', "if (adjSess && amount > adjSess.left + 0.005) {", "if (false) {")],
    ['the currency not locked', rep('patient-profile.html', "      window.SyDentCurPick.lock('adjAmount', _rowCur(x.s));", "      void 0;")],
    ['the list not rebuilt', rep('patient-profile.html', "  fillAdjSessions();   // M286\n", "")],
    ['the row shows no link', rep('patient-profile.html', " + _adjLinkHtml(a) + ", " + ")],
    ['the card does not read the default', rep('pp-core.js', ", compensation_model, share_percent, share_history, discount_bearer')", "')")],
    ['no fallback on the card', rep('pp-core.js', "if (dRes.error && /discount_bearer|compensation_model|share_percent|share_history/i.test", "if (false && /x/.test")],
    ['the default never saved', rep('employees.html', "try { await _saveDiscountBearer(_m286DocId); }", "try { }")],
    ['a new card loses the default', rep('employees.html', "          _m286DocId = insDoc.data.id;   // M286\n", "")],
    ['written for any clinic', rep('employees.html', ".eq('id', docId).eq('owner_id', currentUser.id);", ".eq('id', docId);")],
    ['an English pattern missing', rep('i18n-en.js', "    [/^مشترك مع (.+)$/, function (m, d) { return 'Shared with ' + nm(d); }],\n", "")],
    ['a dictionary entry missing', rep('i18n-en.js', '  "مَن يتحمّل الخصم؟": "Who bears the discount?",\n', '')],
    ['no session allowed again', rep('patient-profile.html', "  if (!adjSess && kind !== 'refund' && _adjNeedsSession()) {", "  if (false) {")],
    ['a refund needs a session', rep('patient-profile.html', "  if (!adjSess && kind !== 'refund' && _adjNeedsSession()) {", "  if (!adjSess && _adjNeedsSession()) {")],
    ['the owner forces a session', rep('patient-profile.html', "return !!(x && x.s && ((x.s.currency === 'USD') ? 'USD' : 'SYP') === ((cur === 'USD') ? 'USD' : 'SYP') && adjBearerAsk(docOf(x.s.provider_id)));", "return !!(x && x.s && ((x.s.currency === 'USD') ? 'USD' : 'SYP') === ((cur === 'USD') ? 'USD' : 'SYP') && docOf(x.s.provider_id));")],
    ['currency ignored', rep('patient-profile.html', "return !!(x && x.s && ((x.s.currency === 'USD') ? 'USD' : 'SYP') === ((cur === 'USD') ? 'USD' : 'SYP') && adjBearerAsk", "return !!(x && x.s && adjBearerAsk")],
    ['the picked currency not read', rep('patient-profile.html', "return adjNeedsSession(adjEligibleSessions(sessions, adjustments), _adjDocById, cur);", "return adjNeedsSession(adjEligibleSessions(sessions, adjustments), _adjDocById, 'SYP');")],
    ['any session forces it', rep('patient-profile.html', "return !!(x && x.s && ((x.s.currency === 'USD') ? 'USD' : 'SYP') === ((cur === 'USD') ? 'USD' : 'SYP') && adjBearerAsk(docOf(x.s.provider_id)));", "return !!(x && x.s);")],
    ['the line does not warn', rep('patient-profile.html', "    if (kind !== 'refund' && _adjNeedsSession()) { hint.style.color", "    if (false) { hint.style.color")],
    ['its English missing', rep('i18n-en.js', '  "عند المريض جلسات لأطباء بنسبة — اختر الجلسة ليُسأل مَن يتحمّل الخصم":', '  "x":')],
    ['the remainder not live', rep('patient-profile.html', 'oninput="onAdjAmountInput()"', 'oninput="onAdjBearerChange()"')],
    ['remainder ignores the amount', rep('patient-profile.html', "  var after = Math.round((l - a) * 100) / 100;", "  var after = l;")],
    ['over never flagged', rep('patient-profile.html', "return { after: after < 0 ? 0 : after, over: a > l + 0.005 };", "return { after: after < 0 ? 0 : after, over: false };")],
    ['negative remainder', rep('patient-profile.html', "return { after: after < 0 ? 0 : after, over: a > l + 0.005 };", "return { after: after, over: a > l + 0.005 };")],
    ['not red when over', rep('patient-profile.html', "if (r.over) { hint.style.color = 'var(--red)';", "if (r.over) { void 0;")],
    ['stays red', rep('patient-profile.html', "  hint.style.color = 'var(--text2)';\n  if (!x) {", "  if (!x) {")],
    ['amount cut again', rep('patient-profile.html', "' · ' + fmt(x.left) + ' ' + _rowLbl(x.s) + (doc ? ' · ' + doc.name : '')", "(doc ? ' · ' + doc.name : '') + ' · ' + fmt(x.left) + ' ' + _rowLbl(x.s)")],
    ['English of the live line missing', rep('i18n-en.js', " ← بعد هذا (الخصم|الإعدام)", " ← بعد هذا (الخصمx)")],
    ['the gate line missing', rep('scripts/validate.sh', "sy 'bash \"$S/discount-bearer-db/run.sh\" --self-test | tail -1'", "true")]
  ];
  let red = 0; const surv = [];
  M.forEach(([name, m]) => {
    const F = load();
    if (F[m.f].split(m.a).length !== 2) { surv.push(name + ' (anchor missing)'); return; }
    F[m.f] = F[m.f].replace(m.a, m.b);
    const r = run(F);
    if (r.fail) red++; else surv.push(name);
  });
  if (surv.length) { console.log('❌ prove-discount-bearer: mutants ' + red + '/' + M.length + ' — survived: ' + surv.join(' · ')); process.exit(1); }
  console.log('✅ prove-discount-bearer: ' + report(base) + ' · mutants ' + red + '/' + M.length);
} else {
  const r = run(load());
  if (r.fail) { console.log('❌ prove-discount-bearer: ' + report(r) + '\n  ' + r.bad.join('\n  ')); process.exit(1); }
  console.log('✅ prove-discount-bearer: ' + report(r));
}
