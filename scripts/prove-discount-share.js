/* prove-discount-share — M286 ج2 «مَن يتحمّل الخصم؟»: الحساب (21/12/2026).
   قرارُ المالك: التوزيعُ (FIFO) يرى سعرَ الجلسة بعد خصوماتها المربوطة، ثم «مَن يتحمّل» يُطبَّق على الأسس الأربعة.
   (١) SyDentDiscounts (supabase-init.js بين ماركرَيه): bySession · netSessions · cut · shareDelta — بأرقامٍ يدوية.
   (٢) التوزيعُ الحيّ بصفحاته الثلاث (buildFifoSplits · _apptBuildFifoSplits · _backfillBuildFifo) فوق netSessions:
       خصمٌ على جلسة طبيبٍ أقدم لا يُسقط نقصَه على جلسة طبيبٍ أحدث.
   (٣) computePayout الحيّ (provider-reports.html) بالأسس الأربعة × «مَن يتحمّل» × نسبة تاريخ الجلسة، والمالكُ والراتبُ خارجها.
   (٤) computeSuggestion الحيّ (payouts.html): الحصّةُ تنقص بخصوماتها بتاريخها (بالفترة · قبلها · بعدها · عملةٌ أخرى · فشلُ التحميل).
   (٥) الأسلاك: إعادةُ التوزيع بعد خصمٍ مربوط حُفظ/حُذف · لا توزيعَ بلا تسوياتٍ مقروءة · الشارات ومحرّرُ التوزيع بسعرٍ بعد الخصم ·
       التحميلُ والسياقات وطبقةُ العملة بالتقارير · سطرُ كشف الحساب · التحميلُ واللحظيّ والتحذيرُ بالرواتب.
   --self-test: كلُّ طفرةٍ يجب أن تُسقط توكيداً. */
'use strict';
const fs = require('fs'), path = require('path'), vm = require('vm');
const ROOT = path.join(__dirname, '..');
const FILES = ['doctor-share.js', 'supabase-init.js', 'patient-profile.html', 'appointments.html', 'settings.html', 'provider-reports.html', 'payouts.html', 'scripts/validate.sh', 'i18n-en.js', 'scripts/db-bootstrap.py', 'db/schema.sql'];
const load = () => Object.fromEntries(FILES.map(f => [f, fs.readFileSync(path.join(ROOT, f), 'utf8')]));

function extractFunction(src, name) {
  const start = src.indexOf('function ' + name + '(');
  if (start < 0) throw new Error('no function ' + name);
  let i = src.indexOf('{', start), depth = 0, inS = null, inLC = false, inBC = false, inRe = false, prev = '';
  for (; i < src.length; i++) {
    const c = src[i], n = src[i + 1];
    if (inLC) { if (c === '\n') inLC = false; continue; }
    if (inBC) { if (c === '*' && n === '/') { inBC = false; i++; } continue; }
    if (inS) { if (c === '\\') { i++; continue; } if (c === inS) inS = null; continue; }
    if (inRe) { if (c === '\\') { i++; continue; } if (c === '/') inRe = false; continue; }
    if (c === '/' && n === '/') { inLC = true; i++; continue; }
    if (c === '/' && n === '*') { inBC = true; i++; continue; }
    if (c === '"' || c === "'" || c === '`') { inS = c; continue; }
    if (c === '/' && /[=(,:[!&|?;{}\n]/.test(prev)) { inRe = true; continue; }
    if (c === '{') depth++;
    else if (c === '}') { depth--; if (depth === 0) return src.slice(start, i + 1); }
    if (!/\s/.test(c)) prev = c;
  }
  throw new Error('unbalanced ' + name);
}
function mod(src, a, b) {
  const i = src.indexOf(a), j = src.indexOf(b);
  if (i < 0 || j < i) throw new Error('markers ' + a);
  return src.slice(i, j);
}

function run(F) {
  let pass = 0, fail = 0; const bad = [];
  const ok = (c, name) => { if (c) pass++; else { fail++; bad.push(name); } };
  const near = (a, b) => Math.abs(a - b) < 0.0051;
  const S = F['supabase-init.js'];
  let PAY, DIS;
  try {
    PAY = mod(S, '/* ═══ SYDENT_PAYROLL_MODULE_START ═══ */', '/* ═══ SYDENT_PAYROLL_MODULE_END ═══ */');
    DIS = mod(S, '/* ═══ SYDENT_DISCOUNTS_MODULE_START ═══ */', '/* ═══ SYDENT_DISCOUNTS_MODULE_END ═══ */');
  } catch (e) { ok(false, 'modules marked: ' + e.message); return { pass, fail, bad }; }
  const box = {}; vm.createContext(box);
  try { vm.runInContext('var window = this;\n' + PAY + '\n' + DIS, box); } catch (e) { ok(false, 'modules run: ' + e.message); return { pass, fail, bad }; }
  const D = box.SyDentDiscounts;
  // (١) الموديول
  const A = [
    { session_id: 's1', kind: 'discount', amount: '30' }, { session_id: 's1', kind: 'write_off', amount: 20 },
    { session_id: 's1', kind: 'refund', amount: 999 }, { session_id: null, kind: 'discount', amount: 5 },
    { session_id: 's2', kind: 'discount', amount: 0 }, { session_id: 's3', kind: 'discount', amount: 12.345 }
  ];
  const m = D.bySession(A);
  ok(m.s1 === 50 && m.s2 === undefined && m.s3 === 12.35 && Object.keys(m).length === 2, 'bySession: discounts + write-offs per session (a refund, an unlinked or a zero row is none), to the cent');
  const ns = D.netSessions([{ id: 's1', cost: 100 }, { id: 's3', cost: 10 }, { id: 's4', cost: 40 }], A);
  ok(ns[0].cost === 50 && ns[1].cost === 0 && ns[2].cost === 40, 'netSessions: price after its discounts, never below zero, untouched without one');
  const orig = [{ id: 's1', cost: 100 }]; const ns2 = D.netSessions(orig, A);
  ok(orig[0].cost === 100 && ns2[0] !== orig[0], 'netSessions copies — the loaded session keeps its price');
  ok(D.netSessions(null, null).length === 0 && D.netSessions([{ id: 'x', cost: 7 }], null)[0].cost === 7, 'netSessions: nothing loaded ⇒ no crash');
  ok(D.cut(10000, 'clinic', 30) === 0 && D.cut(10000, null, 30) === 0 && D.cut(10000, 'shared', 30) === 3000 && D.cut(10000, 'provider', 30) === 10000, 'cut: clinic 0 · shared × % · doctor in full');
  ok(D.cut(333, 'shared', 33) === 109.89 && D.cut(100, 'shared', 150) === 100 && D.cut(100, 'shared', -1) === 0, 'cut: to the cent, the % clamped 0–100');
  const sd = (b, basis) => D.shareDelta(10000, b, 30, basis);
  ok(sd('clinic', 'production') === 0 && sd('shared', 'production') === -3000 && sd('provider', 'production') === -10000, 'production basis: − cut');
  ok(sd('clinic', 'net') === 0 && sd('shared', 'net') === -3000 && sd('provider', 'net') === -10000, 'net basis: − cut');
  ok(sd('clinic', 'collection') === 3000 && sd('shared', 'collection') === 0 && sd('provider', 'collection') === -7000, 'collection basis: the clinic makes up his %, shared is already out, on the doctor takes the rest');
  ok(sd('clinic', 'collection_net') === 3000 && sd('shared', 'collection_net') === 0 && sd('provider', 'collection_net') === -7000, 'collection after lab: the same');
  ok(D.shareDelta(0, 'provider', 30, 'production') === 0 && D.shareDelta(-5, 'clinic', 30, 'collection') === 0, 'no amount ⇒ no change');
  ok(D.bearerOf('x') === 'clinic' && D.bearerOf('provider') === 'provider', 'anything but shared/provider is the clinic');
  // (٢) التوزيعُ الحيّ بصفحاته الثلاث — المثال الذي عرض على المالك: جلستان بـ100 لطبيبين، خصم 10 على الأقدم، دفع 190
  const sess = [
    { id: 'S', provider_id: 'P', cost: 100, status: 'completed', date: '2026-12-01', created_at: '1', currency: 'SYP' },
    { id: 'T', provider_id: 'Q', cost: 100, status: 'completed', date: '2026-12-05', created_at: '2', currency: 'SYP' }
  ];
  const adj = [{ session_id: 'S', kind: 'discount', amount: 10 }];
  const pay = { id: 'pay1', doctor_id: 'u', patient_id: 'p', amount: 190, date: '2026-12-10', currency: 'SYP' };
  const fifo = (file, fn) => {
    const src = F[file];
    const code = ['_rowCur', '_minorFactor', 'toMinor', 'fromMinor', fn].map(n => extractFunction(src, n)).join('\n');
    const b = { sess: D.netSessions(sess, adj), pay }; vm.createContext(b);
    vm.runInContext(code + '\nthis.r = ' + fn + '(pay, sess, []);', b);
    const by = {}; b.r.forEach(x => { by[x.session_id || 'unearned'] = (by[x.session_id || 'unearned'] || 0) + x.amount; });
    return by;
  };
  [['patient-profile.html', 'buildFifoSplits'], ['appointments.html', '_apptBuildFifoSplits'], ['settings.html', '_backfillBuildFifo']].forEach(([f, fn]) => {
    let by = {}; try { by = fifo(f, fn); } catch (e) { by = { err: e.message }; }
    ok(by.S === 90 && by.T === 100 && !by.unearned, f + ': 190 paid ⇒ 90 to the discounted session, 100 to the other doctor (got ' + JSON.stringify(by) + ')');
  });
  const P = F['patient-profile.html'], AP = F['appointments.html'], ST = F['settings.html'];
  ok(/var _fifoSessions = window\.SyDentDiscounts\.netSessions\(sessions, adjustments\);/.test(P) && /buildFifoSplits\(payForFifo, _fifoSessions, accumulated\)/.test(P), 'patient card: FIFO over the price after discounts');
  ok(/if \(!_adjLoadOk \|\| !window\.SyDentDiscounts\) \{[\s\S]{0,200}return false;/.test(P), 'patient card: no reallocation when the adjustments could not be read');
  ok(/_adjLoadOk = true;[\s\S]{0,700}_adjLoadOk = false;\n      \}[\s\S]{0,200}catch\(e\) \{ console\.warn\('account_adjustments fetch:', e\); _adjLoadOk = false; \}/.test(P), 'patient card: a failed read (not a missing table) blocks it');
  ok(/if \(res\.data\.session_id\) await reallocatePatientFunds\(\);\n    await syncPaymentStatus\(\);/.test(P), 'patient card: saving a linked discount reallocates');
  ok(/if \(orig && orig\.session_id\) await reallocatePatientFunds\(\);/.test(P), 'patient card: deleting one reallocates');
  ok((P.match(/var sessCost = _sessDue\(s\);/g) || []).length === 2, 'patient card: both paid badges compare with the price after discounts');
  ok(/return s && s\.id && _sessDue\(s\) > 0 && _rowCur\(s\) === _splitEditing\.cur;/.test(P) && /sessionCost: toMinor\(_sessDue\(sess\), _splitEditing\.cur\),/.test(P), 'patient card: the manual split editor caps at the price after discounts');
  ok(/window\.sb\.from\('account_adjustments'\)\.select\('id, kind, amount, session_id'\)\s*\.eq\('doctor_id', currentUser\.id\)\.eq\('patient_id', patientId\)\.not\('session_id', 'is', null\)/.test(AP)
     && /adjRes2\.error \|\| !window\.SyDentDiscounts\) \{/.test(AP) && /var allSessions  = window\.SyDentDiscounts\.netSessions\(sessRes2\.data \|\| \[\], adjRes2\.data \|\| \[\]\);/.test(AP), 'appointments: reads the linked discounts, refuses without them, FIFO over net prices');
  ok(/var adjP = window\.sb\.from\('account_adjustments'\)/.test(ST) && /adjRes\.error \|\| !window\.SyDentDiscounts\) \{/.test(ST) && /var sessions = window\.SyDentDiscounts\.netSessions\(sessRes\.data \|\| \[\], adjRes\.data \|\| \[\]\);/.test(ST), 'settings backfill: the same');
  // (٣) computePayout الحيّ
  const PR = F['provider-reports.html'];
  const prCode = ['resolveSharePercent', 'getShareBase', 'computePayout', '_shareRows', '_legacyShare', '_shareWeighted', 'splitIsEarned', '_discountItems', '_discountDelta'].map(n => extractFunction(PR, n)).join('\n');
  const pay4 = (basis, doc, stats, adjs, sessions) => {
    const b = { basis, provAdjs: adjs, sessions: sessions || [], payments: [], paymentSplits: [], labOrders: [], provRefunds: [], collNetSess: null, splitSessionStatus: {}, splitSessDate: {} }; vm.createContext(b);
    vm.runInContext('var window = this;\n' + PAY + '\n' + DIS + '\n' + F['doctor-share.js'] + '\n' + prCode + '\nthis.r = computePayout(' + JSON.stringify(doc) + ', ' + JSON.stringify(stats) + ');', b);
    return b.r;
  };
  const doc = { id: 'P', share_percent: 30, compensation_model: 'percentage' };
  const st = { production: 100000, net: 80000, collection: 90000, collectionNet: 70000, labCost: 20000 };
  const ad = b => [{ session_id: 'S', kind: 'discount', provider_id: 'P', amount: 10000, bearer: b, sdate: '2026-12-01', date: '2026-12-02' }];
  ok(near(pay4('production', doc, st, ad('clinic')), 30000) && near(pay4('production', doc, st, ad('shared')), 27000) && near(pay4('production', doc, st, ad('provider')), 20000), 'reports · production: 30,000 · 27,000 · 20,000');
  ok(near(pay4('net', doc, st, ad('clinic')), 24000) && near(pay4('net', doc, st, ad('shared')), 21000) && near(pay4('net', doc, st, ad('provider')), 14000), 'reports · net: 24,000 · 21,000 · 14,000');
  ok(near(pay4('collection', doc, st, ad('clinic')), 30000) && near(pay4('collection', doc, st, ad('shared')), 27000) && near(pay4('collection', doc, st, ad('provider')), 20000), 'reports · collection (90,000 collected after a 10,000 discount): 30,000 · 27,000 · 20,000 — as on production');
  ok(near(pay4('collection_net', doc, st, ad('clinic')), 24000) && near(pay4('collection_net', doc, st, ad('provider')), 14000), 'reports · collection after lab: 24,000 · 14,000');
  ok(near(pay4('production', doc, st, [{ session_id: 'S', kind: 'discount', provider_id: 'Q', amount: 10000, bearer: 'provider', sdate: '2026-12-01' }]), 30000), 'another doctor\'s discount does not touch him');
  ok(near(pay4('production', Object.assign({}, doc, { is_owner: true }), st, ad('provider')), 30000), 'the owner is never cut');
  ok(near(pay4('production', Object.assign({}, doc, { compensation_model: 'salary' }), st, ad('provider')), 30000), 'a salary-only doctor is never cut');
  ok(near(pay4('production', Object.assign({}, doc, { compensation_model: 'hybrid' }), st, ad('provider')), 20000), 'salary + share is cut');
  ok(near(pay4('production', doc, { production: 5000 }, ad('provider')), -8500), 'a cut bigger than the period\'s share stays negative and comes off his balance (24/12/2026 — it used to be lost at zero)');
  const hdoc = { id: 'P', share_percent: 40, compensation_model: 'percentage', share_history: [{ from: '2000-01-01', pct: 30 }, { from: '2026-12-10', pct: 40 }] };
  const hs = [{ provider_id: 'P', cost: 100000, date: '2026-12-01' }];
  ok(near(pay4('production', hdoc, { production: 100000 }, [{ session_id: 'S', kind: 'discount', provider_id: 'P', amount: 10000, bearer: 'shared', sdate: '2026-12-01', date: '2026-12-15' }], hs), 27000), 'shared at the rate of the session\'s date (30%), not of the discount\'s (40%)');
  // (٤) computeSuggestion الحيّ
  const PO = F['payouts.html'];
  const sgCode = ['_rowCur', 'resolveSharePct', '_providerSalaryCur', '_salaryDueForPayout', '_payoutMatches', '_payoutPartsFor', 'computeSuggestion'].map(n => extractFunction(PO, n)).join('\n');
  const sug = (adjs, start, end, extra) => {
    const b = Object.assign({ sessions: [{ provider_id: 'P', date: '2026-12-01', cost: 100000, currency: null }], payouts: [], provAdjs: adjs }, extra || {}); vm.createContext(b);
    vm.runInContext('var window = this;\n' + PAY + '\n' + DIS + '\n' + sgCode + '\nthis.r = computeSuggestion({ id: "P", compensation_model: "percentage", share_percent: 30, _hasDoctorLink: true, doctorId: "P" }, "' + start + '", "' + end + '", null);', b);
    return b.r;
  };
  const sa = (b, date, cur) => ({ session_id: 'S', kind: 'discount', provider_id: 'P', amount: 10000, bearer: b, date, sdate: '2026-12-01', currency: cur || null });
  let r = sug([sa('shared', '2026-12-05')], '2026-12-01', '2026-12-31');
  ok(r && near(r.share, 27000) && near(r.meta.periodShare, 27000) && near(r.meta.discCut, 3000), 'payouts: shared in the period ⇒ 27,000, the 3,000 shown');
  r = sug([sa('provider', '2026-12-05')], '2026-12-01', '2026-12-31');
  ok(r && near(r.share, 20000) && near(r.meta.discCut, 10000), 'payouts: on the doctor ⇒ 20,000');
  r = sug([sa('provider', '2027-01-05')], '2026-12-01', '2026-12-31');
  ok(r && near(r.share, 30000) && !r.meta.discCut, 'payouts: a discount after the period is not in it');
  r = sug([sa('provider', '2026-12-05')], '2027-01-01', '2027-01-31', { payouts: [{ provider_id: 'P', period_start: '2026-12-01', period_end: '2026-12-31', amount: 30000, currency: null }] });
  ok(r && near(r.share, 0) && near(r.meta.priorShare, -10000), 'payouts: December paid in full before the discount ⇒ January shows it as already paid ahead (−10,000)');
  r = sug([sa('provider', '2026-12-05', 'USD')], '2026-12-01', '2026-12-31');
  ok(r && near(r.share, 30000), 'payouts: a dollar discount does not cut a pound share');
  r = sug(null, '2026-12-01', '2026-12-31');
  ok(r && near(r.share, 30000) && r.warnings.some(w => w.code === 'discounts_unavailable'), 'payouts: discounts that failed to load are announced, not silent');
  // (٥) الأسلاك بالتقارير والرواتب
  ok(/\.select\('id,patient_id,kind,amount,currency,date,session_id,provider_id,bearer,ledger_sessions\(date\)'\)\s*\.eq\('doctor_id', currentUser\.id\)\.not\('provider_id', 'is', null\)\.not\('session_id', 'is', null\)\.in\('kind', \['discount', 'write_off'\]\)\s*\.lte\('date', hi\);/.test(PR), 'reports: reads the linked discounts and write-offs of the window by their date');
  ok(/sdate: \(r\.ledger_sessions && r\.ledger_sessions\.date\) \|\| r\.date/.test(PR), 'reports: the session\'s date rides with each');
  ok(/try \{ L\.provAdjs = await _fetchProvAdjs\(from, to\); \}/.test(PR) && /_grpPayouts, _grpAdjs, _grpCtx, _grpRefunds\]\);/.test(PR), 'reports: loaded with the window');
  ok(/provAdjs: pAdjs, from: lo, to: hi \};/.test(PR) && /splitSessionStatus: \{\}, splitSessDate: \{\}, provAdjs: \[\], from: null/.test(PR), 'reports: the prior and previous windows carry them (opening balance)');
  ok(/provAdjs      = cur \? _filterCur\(ctx\.provAdjs, cur\)      : \(ctx\.provAdjs \|\| \[\]\);/.test(PR) && /provAdjs = full\.provAdjs; provRefunds = full\.provRefunds;/.test(PR), 'reports: withCtx swaps and restores them');
  ok(/provAdjs      = _filterCur\(full\.provAdjs, cur\);/.test(PR) && /payouts = full\.payouts; provAdjs = full\.provAdjs;/.test(PR), 'reports: each currency layer sees its own');
  ok(/var disc = _discountDelta\(provider\);/.test(PR) && /getShareBase\(stats\) \* sharePct \/ 100 \+ disc\n/.test(PR) && /_shareWeighted\(provider\.id, hist, sharePct, stats\) \+ disc;/.test(PR), 'reports: both share paths add it');
  ok(/_discountItems\(d\)\.forEach\(function\(it\)\{/.test(PR) && /kind: 'disc',/.test(PR), 'reports: the doctor\'s ledger lists each discount line (so it matches the card)');
  ok(/'ledger_sessions', 'account_adjustments', 'staff_deductions', 'ledger_payments', 'lab_orders'\], refresh: payLiveRefresh/.test(PO), 'payouts: a new discount updates it live');
  ok(!/\.in\('bearer'/.test(PO) && /loadProvAdjs\(\),/.test(PO), 'payouts: loads every linked discount (the clinic\'s ones make up his % on the collection bases)');
  ok(/w\.code === 'discounts_unavailable'/.test(PO) && /m\.discCut \|\| 0\) > 0\.004/.test(PO), 'payouts: the suggestion line says it');
  ok(F['scripts/validate.sh'].includes("sy 'node \"$S/prove-discount-share.js\" --self-test | tail -1'"), 'the prover is in the gate');
  ok(/\.not\('provider_id', 'is', null\)\n\s*\.not\('session_id', 'is', null\)/.test(PO) && /_rowCur\(a\) !== sugCur \|\| !window\.SyDentDiscounts \|\| !window\.SyDentDiscounts\.isLinked\(a\)\) return;/.test(PO)
     && /_rowCur\(a\) !== otherCur \|\| !window\.SyDentDiscounts \|\| !window\.SyDentDiscounts\.isLinked\(a\)\) return;/.test(PO), 'payouts: a discount whose session was deleted touches no share (read and both currencies)');
  // (٥ب) M288 — تعديلُ سعر جلسةٍ عليها خصمٌ مربوط: رسالةٌ واضحة بالمبلغ (عربي + إنجليزي) · الهجرةُ بالخطة
  const PPm = F['patient-profile.html'], EN = F['i18n-en.js'];
  ok(/var mDisc = \/session_cost_below_discount:\(\[\\d\.\]\+\)\/\.exec\(m\);/.test(PPm) && /var msg = mDisc \? '⚠️ على الجلسة خصم مربوط ' \+ fmt\(parseFloat\(mDisc\[1\]\)\) \+ ' ' \+ _rowLbl\(s\) \+ ' — اختر سعراً لا يقلّ عنه أو احذف الخصم أولاً'/.test(PPm), 'session edit: a price below linked discounts says so, with the amount');
  ok(EN.indexOf('على الجلسة خصم مربوط ([\\d.,]+) (ل\\.س|\\$) — اختر سعراً لا يقلّ عنه أو احذف الخصم أولاً$/') !== -1 && /This session has a linked discount of /.test(EN), 'session edit: … in English too');
  ok(F['scripts/db-bootstrap.py'].indexOf("'migrations/288_session_linked_discount_guard.sql'") !== -1 && F['db/schema.sql'].indexOf('"trg_session_linked_adjustments_guard" BEFORE UPDATE OF "cost", "status", "currency", "patient_id", "doctor_id"') !== -1, 'M288: in the bootstrap plan and the schema snapshot');
  // (٦) ج3 — العرض بالتقارير (البطاقة · التفاصيل · القسيمة · CSV)
  ok(/var discS = _discountSummary\(d\), discSum = discS \? discS\.sum : 0, discHtml = '';/.test(PR) && /\+ discHtml\n\s*\+ '<div class="prov-row"><span class="k">مستحق الفترة/.test(PR), 'card: a discount row right above the amount due');
  ok(/data-test="pr-disc-row"/.test(PR) && /discSum < 0 \? 'ينقص بخصومات المرضى' : 'يُضاف تعويضاً عن خصومات المرضى'/.test(PR), 'card: the row says whether it takes off or makes up');
  ok((PR.match(/\+ _discountTableHtml\(d, false\);\n  openModal\('detailsModal'\);/g) || []).length === 2 && /'<div class="ttl">لا توجد جلسات في هذه الفترة<\/div><\/div>' \+ _discountTableHtml\(d, false\);/.test(PR), 'details: the discounts table, also when the window has no session');
  ok(/\+ _discountTableHtml\(d, true\)   \/\* M286 ج3 \*\//.test(PR), 'pay slip: the discounts table');
  ok(/'أساس الحساب','أثر خصومات المرضى','مستحق الفترة'/.test(PR) && /_csvNum\(getShareBase\(st\)\), _csvNum\(_discountDelta\(d\)\), _csvNum\(due\)/.test(PR), 'CSV: a column for it, in order');
  try {
    const sc = ['_discountItems', '_discountSummary', '_discountBearerLabel', '_discountTableHtml'].map(n => extractFunction(PR, n)).join('\n');
    const b = { basis: 'production', provAdjs: [{ id: 'x1', session_id: 's-x1', kind: 'discount', provider_id: 'P', patient_id: 'p1', amount: 10000, bearer: 'shared', sdate: '2026-12-01', date: '2026-12-02' },
                                                 { id: 'x2', session_id: 's-x2', kind: 'discount', provider_id: 'P', patient_id: 'p1', amount: 5000, bearer: 'provider', sdate: '2026-12-01', date: '2026-12-03' },
                                                 { id: 'x4', session_id: null, kind: 'discount', provider_id: 'P', patient_id: 'p1', amount: 7000, bearer: 'provider', sdate: '2026-12-01', date: '2026-12-05' },
                                                 { id: 'x3', session_id: 's-x3', kind: 'discount', provider_id: 'P', patient_id: 'p1', amount: 4000, bearer: 'clinic', sdate: '2026-12-01', date: '2026-12-04' }],
      patientNames: { p1: '<b>سمير</b>' }, escapeHtml: x => String(x).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c])),
      fmtSY: n => Number(n).toLocaleString('en-US') + ' ل.س', SyDT: { numDate: d => d }, resolveSharePercent: d => d.share_percent };
    vm.createContext(b); vm.runInContext('var window = this;\n' + PAY + '\n' + DIS + '\n' + sc + '\nthis.S = _discountSummary({ id: "P", share_percent: 30, compensation_model: "percentage" }); this.H = _discountTableHtml({ id: "P", share_percent: 30, compensation_model: "percentage" }, false);', b);
    ok(b.S && b.S.sum === -8000 && b.S.txt === 'مشترك ×1 · على الطبيب كاملاً ×1', 'summary: production — 3,000 + 5,000 off; the clinic\'s one changes nothing so is not listed; one that lost its session counts for nothing (got ' + JSON.stringify(b.S && [b.S.sum, b.S.txt]) + ')');
    ok(b.H.indexOf('&lt;b&gt;سمير&lt;/b&gt;') !== -1 && b.H.indexOf('<b>سمير') === -1, 'details: the patient name is escaped');
    ok(((b.H.split('<tbody>')[1] || '').match(/<tr>/g) || []).length === 2 && b.H.indexOf('2026-12-02') < b.H.indexOf('2026-12-03'), 'details: one row each, by date');
    ok(/<span>مشترك ×1<\/span> · <span>على الطبيب كاملاً ×1<\/span>/.test(b.H), 'details: each part is its own text node (translatable)');
  } catch (e) { ok(false, 'display helpers run: ' + e.message); }
  return { pass, fail, bad };
}

const rep = (f, a, b) => ({ f, a, b });
const MUT = [
  ['refund counted', rep('supabase-init.js', "return !!(a && a.session_id && (a.kind === 'discount' || a.kind === 'write_off') && (Number(a.amount) || 0) > 0);", "return !!(a && a.session_id && (Number(a.amount) || 0) > 0);")],
  ['below zero', rep('supabase-init.js', "cost: Math.max(0, _r2((Number(s.cost) || 0) - d))", "cost: _r2((Number(s.cost) || 0) - d)")],
  ['mutates the session', rep('supabase-init.js', "return Object.assign({}, s, { cost: Math.max(0, _r2((Number(s.cost) || 0) - d)) });", "s.cost = Math.max(0, _r2((Number(s.cost) || 0) - d)); return s;")],
  ['shared = full', rep('supabase-init.js', "      if (b === 'provider') return _r2(a);\n", "      if (b !== 'clinic') return _r2(a);\n")],
  ['no clamp', rep('supabase-init.js', "      var p = Number(pct); if (!isFinite(p) || p < 0) p = 0; if (p > 100) p = 100;\n      return Math.round(a * p) / 100;", "      var p = Number(pct) || 0;\n      return Math.round(a * p) / 100;")],
  ['collection like production', rep('supabase-init.js', "if (basis === 'collection' || basis === 'collection_net') {", "if (false) {")],
  ['collection_net forgotten', rep('supabase-init.js', "if (basis === 'collection' || basis === 'collection_net') {", "if (basis === 'collection') {")],
  ['card FIFO on gross', rep('patient-profile.html', "buildFifoSplits(payForFifo, _fifoSessions, accumulated)", "buildFifoSplits(payForFifo, sessions, accumulated)")],
  ['card allocates without discounts', rep('patient-profile.html', "if (!_adjLoadOk || !window.SyDentDiscounts) {", "if (!window.SyDentDiscounts) {")],
  ['no realloc on save', rep('patient-profile.html', "    if (res.data.session_id) await reallocatePatientFunds();\n", "")],
  ['no realloc on delete', rep('patient-profile.html', "  if (orig && orig.session_id) await reallocatePatientFunds();", "")],
  ['badge on gross', rep('patient-profile.html', "    var sessCost = _sessDue(s);   // M286 ج2: بعد خصوماتها المربوطة\n    var fullyPaid", "    var sessCost = parseFloat(s.cost) || 0;\n    var fullyPaid")],
  ['editor on gross', rep('patient-profile.html', "sessionCost: toMinor(_sessDue(sess), _splitEditing.cur),", "sessionCost: toMinor(sess.cost, _splitEditing.cur),")],
  ['appointments on gross', rep('appointments.html', "var allSessions  = window.SyDentDiscounts.netSessions(sessRes2.data || [], adjRes2.data || []);", "var allSessions  = sessRes2.data || [];")],
  ['settings on gross', rep('settings.html', "var sessions = window.SyDentDiscounts.netSessions(sessRes.data || [], adjRes.data || []);", "var sessions = sessRes.data || [];")],
  ['reports ignore it', rep('provider-reports.html', "getShareBase(stats) * sharePct / 100 + disc\n", "getShareBase(stats) * sharePct / 100\n")],
  ['reports history path ignores it', rep('provider-reports.html', "_shareWeighted(provider.id, hist, sharePct, stats) + disc;", "_shareWeighted(provider.id, hist, sharePct, stats);")],
  ['owner cut', rep('provider-reports.html', "if (!provider || provider.is_owner || !window.SyDentDiscounts) return [];", "if (!provider || !window.SyDentDiscounts) return [];")],
  ['salary cut', rep('provider-reports.html', "  if (cm !== 'percentage' && cm !== 'hybrid') return [];\n  var D = window.SyDentDiscounts, PRm", "  var D = window.SyDentDiscounts, PRm")],
  ['rate of the discount date', rep('provider-reports.html', "var r = PRm ? PRm.rateAt(hist, pct, a.sdate) : pct;", "var r = PRm ? PRm.rateAt(hist, pct, a.date) : pct;")],
  ['other doctor counted', rep('provider-reports.html', "if (a.provider_id !== provider.id || !D.isLinked(a)) return;", "if (!D.isLinked(a)) return;")],
  ['opening balance without them', rep('provider-reports.html', "provAdjs: pAdjs, from: lo, to: hi };", "provAdjs: [], from: lo, to: hi };")],
  ['layer not split', rep('provider-reports.html', "  provAdjs      = _filterCur(full.provAdjs, cur);   // M286 ج2\n", "")],
  ['ledger without lines', rep('provider-reports.html', "  _discountItems(d).forEach(function(it){", "  [].forEach(function(it){")],
  ['payouts ignore it', rep('payouts.html', "      earnedRaw -= c;\n      if (a.date >= periodStart) { periodRaw -= c; discCut += c; }", "      if (a.date >= periodStart) { discCut += c; }")],
  ['payouts take later discounts', rep('payouts.html', "      if (a.date > periodEnd) { laterEarned -= c; return; }\n", "")],
  ['payouts mix currencies', rep('payouts.html', "      if (_rowCur(a) !== sugCur || !window.SyDentDiscounts || !window.SyDentDiscounts.isLinked(a)) return;", "      if (!window.SyDentDiscounts || !window.SyDentDiscounts.isLinked(a)) return;")],
  ['payouts silent on failure', rep('payouts.html', "    if (provAdjs === null) warnings.push({ code: 'discounts_unavailable' });\n", "")],
  ['card row dropped', rep('provider-reports.html', "          + discHtml\n", "")],
  ['details table dropped', rep('provider-reports.html', "    + '</table>'\n    + _discountTableHtml(d, false);\n  openModal('detailsModal');", "    ;\n  openModal('detailsModal');")],
  ['slip table dropped', rep('provider-reports.html', "    + _discountTableHtml(d, true)   /* M286 ج3 */\n", "")],
  ['CSV column dropped', rep('provider-reports.html', "_csvNum(getShareBase(st)), _csvNum(_discountDelta(d)), _csvNum(due)", "_csvNum(getShareBase(st)), _csvNum(due)")],
  ['name unescaped', rep('provider-reports.html', "      + '<td style=\"' + cell + '\">' + escapeHtml(nm || '—') + '</td>'", "      + '<td style=\"' + cell + '\">' + (nm || '—') + '</td>'")],
  ['parts joined in one node', rep('provider-reports.html', "var html = parts.map(function(x){ return '<span>' + escapeHtml(x) + '</span>'; }).join(' · ');", "var html = escapeHtml(parts.join(' · '));")],
  ['reports count an orphan', rep('provider-reports.html', "if (a.provider_id !== provider.id || !D.isLinked(a)) return;", "if (a.provider_id !== provider.id) return;")],
  ['payouts count an orphan', rep('payouts.html', "_rowCur(a) !== sugCur || !window.SyDentDiscounts || !window.SyDentDiscounts.isLinked(a)) return;", "_rowCur(a) !== sugCur || !window.SyDentDiscounts) return;")],
  ['payouts read orphans', rep('payouts.html', "      .not('session_id', 'is', null)   //", "      //")],
  ['M288 message lost', rep('patient-profile.html', "    var msg = mDisc ? '⚠️ على الجلسة خصم مربوط ' + fmt(parseFloat(mDisc[1])) + ' ' + _rowLbl(s) + ' — اختر سعراً لا يقلّ عنه أو احذف الخصم أولاً'\n      : mMan ? ", "    var msg = mMan ? ")],
  ['M288 English lost', rep('i18n-en.js', "This session has a linked discount of ", "Linked discount ")],
  ['gate line missing', rep('scripts/validate.sh', "sy 'node \"$S/prove-discount-share.js\" --self-test | tail -1'", "true")]
];
if (process.argv.includes('--self-test')) {
  const base = run(load());
  if (base.fail) { console.log('❌ prove-discount-share: baseline ' + base.pass + '/' + (base.pass + base.fail) + '\n  ' + base.bad.join('\n  ')); process.exit(1); }
  let red = 0; const surv = [];
  MUT.forEach(([name, m]) => {
    const F = load();
    if (F[m.f].split(m.a).length !== 2) { surv.push(name + ' (anchor)'); return; }
    F[m.f] = F[m.f].replace(m.a, m.b);
    let r; try { r = run(F); } catch (e) { r = { fail: 1 }; }
    if (r.fail) red++; else surv.push(name);
  });
  if (surv.length) { console.log('❌ prove-discount-share: mutants ' + red + '/' + MUT.length + ' — survived: ' + surv.join(' · ')); process.exit(1); }
  console.log('✅ prove-discount-share: ' + base.pass + '/' + base.pass + ' · mutants ' + red + '/' + MUT.length);
} else {
  const r = run(load());
  if (r.fail) { console.log('❌ prove-discount-share: ' + r.pass + '/' + (r.pass + r.fail) + '\n  ' + r.bad.join('\n  ')); process.exit(1); }
  console.log('✅ prove-discount-share: ' + r.pass + '/' + r.pass);
}
