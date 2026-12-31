/* prove-doctor-share — حصّةُ الطبيب على الأسس الأربعة من مصدرٍ واحد (24/12/2026).
   قرارُ المالك: «الإنتاج يعطيني الإنتاج والمقبوض يعطيني المقبوض» — بتقارير الأطباء وبصفحة الرواتب الرقمُ نفسه، ومن يدفع أسبوعياً
   لا يدفع زيادةً ولا يضيع فرق. الدوالُّ حيّةٌ من doctor-share.js · supabase-init.js · provider-reports.html · payouts.html:
   (١) أرقامٌ يدوية: دفترُ شهرٍ كامل (إنتاج · تحصيل) · نسبةٌ تغيّرت · استرداد · مخبرٌ أكبر من الحصّة · سلفة · مخططة.
   (٢) حالاتٌ عشوائية (مخابر · خصومات بمن يتحمّلها · استردادات · نسبةٌ تتغيّر) × ستّة أسابيع × الأسس الأربعة:
       ختاميُّ كل أسبوعٍ = افتتاحيُّ الذي يليه · مجموعُ الأسابيع = الشهر · كشفُ الحساب = البطاقة بلا سطر «تسوية» ·
       من دفع المقترحَ كلَّ أسبوعٍ لا يدفع أكثر من أعلى رصيدٍ مستحق · اقتراحُ صفحة الرواتب = رصيدُ البطاقة.
   (٣) الأسلاك. --self-test: كلُّ طفرةٍ يجب أن تُسقط توكيداً. */
'use strict';
const fs = require('fs'), path = require('path'), vm = require('vm');
const ROOT = path.join(__dirname, '..');
const FILES = ['doctor-share.js', 'supabase-init.js', 'provider-reports.html', 'payouts.html', 'audit-log.html', 'expenses.html', 'scripts/validate.sh', 'scripts/cache-bust.sh', 'i18n-en.js'];
const load = () => Object.fromEntries(FILES.map(f => [f, fs.readFileSync(path.join(ROOT, f), 'utf8')]));
const fnSrc = (src, name) => {
  const m = new RegExp('\\n(?:async )?function ' + name.replace('$', '\\$') + '\\(').exec(src);
  if (!m) throw new Error('missing ' + name);
  const line = src.slice(m.index + 1, src.indexOf('\n', m.index + 1));
  if (/\}\s*(\/\/.*|\/\*.*)?$/.test(line)) return line + '\n';
  return src.slice(m.index + 1, src.indexOf('\n}\n', m.index) + 3);
};
const cut = (s, a, b) => s.slice(s.indexOf(a), s.indexOf(b));
const PRF = ['toDay', '_rowCur', '_filterCur', 'withCtx', 'withCurrencyLayer', '_payoutDay', '_payoutShareOf', 'payoutsPaidInWindow', 'computeOpeningDue', 'computeOpeningBalance', 'providerLabCost', 'splitIsEarned',
  '_cnLabFollowsPay', 'providerCollLabDeduct', 'computeProviderStats', 'getShareBase', 'computePayout', '_discountItems', '_discountDelta', '_shareRows', '_legacyShare', '_shareWeighted', '_ratesTxt', 'resolveSharePercent',
  'buildProviderLedger', '_ctxUpTo', '_payoutSuggest', '_refundsIn'];
const POF = ['_rowCur', '_providerSalaryCur', '_salaryDueForPayout', '_payoutMatches', '_payoutPartsFor', 'resolveSharePct', '_basisRows', '_basisNote', 'computeSuggestion'];
const BASES = ['production', 'net', 'collection', 'collection_net'];

function run(F, N) {
  let pass = 0, fail = 0; const bad = [];
  const ok = (c, name) => { if (c) pass++; else { fail++; bad.push(name); } };
  const near = (a, b, e) => Math.abs(a - b) < (e || 0.011);
  const S = F['supabase-init.js'], PR = F['provider-reports.html'], PO = F['payouts.html'], DS = F['doctor-share.js'];
  const mods = 'var window = this;\n' + cut(S, '/* ═══ SYDENT_PAYROLL_MODULE_START', '/* ═══ SYDENT_PAYROLL_MODULE_END') + cut(S, '/* ═══ SYDENT_DISCOUNTS_MODULE_START', '/* ═══ SYDENT_DISCOUNTS_MODULE_END') + '\n' + DS + '\n';
  const TODAY = '2026-12-24';
  class FixedDate extends Date { constructor(...a) { if (a.length) super(...a); else super(TODAY + 'T12:00:00'); } }
  const el = { fromDate: { value: '' }, toDate: { value: '' } };
  const c = { console, Date: FixedDate, document: { getElementById: i => el[i] || {} }, patientNames: {}, staffAccs: {}, _renderCur: 'SYP', payouts: [], fmtSY: v => String(Math.round(v * 100) / 100), fmtCurLabel: () => 'ل.س' };
  const p = { console, Date: FixedDate, staffLeaves: null, staffDeds: [], payBasis: 'production', _shareData: {} };
  try { vm.createContext(c); vm.runInContext(mods + PRF.map(n => fnSrc(PR, n)).join('\n'), c); vm.createContext(p); vm.runInContext(mods + POF.map(n => fnSrc(PO, n)).join('\n'), p); }
  catch (e) { ok(false, 'live functions load: ' + e.message); return { pass, fail, bad }; }
  const D = c.SyDoctorShare;

  // ── عيادةٌ مصغّرة: S جلسات · P دفعات · X توزيعات · L مخابر · A خصومات · R استردادات ──
  const setup = g => {
    const pay = {}; g.P.forEach(q => pay[q.id] = q); const sd = {}, st = {}; g.S.forEach(s => { sd[s.id] = s.date; st[s.id] = s.status; });
    const sess = {}; g.S.forEach(s => sess[s.id] = { cost: s.cost, cur: s.currency, lab: 0 });
    g.L.forEach(l => { const s = sess[l.session_id]; if (s && s.cur === l.currency) s.lab += l.cost; });
    const flat = g.X.filter(x => !x.is_unearned && x.session_id).map(x => ({ id: x.id, session_id: x.session_id, amount: x.amount, currency: x.currency, date: pay[x.payment_id].date, created_at: pay[x.payment_id].created_at || '' }));
    const link = { sess, spDed: D.splitDeductions(sess, flat) };
    const takes = D.refundTakes(g.R || [], g.X.map(x => ({ id: x.id, patient_id: x.patient_id, session_id: x.session_id, provider_id: x.provider_id, amount: x.amount, currency: x.currency,
      earned: !x.is_unearned && st[x.session_id] === 'completed', date: pay[x.payment_id].date, created_at: '', sdate: sd[x.session_id] || '' })));
    return { g, pay, sd, st, link, takes };
  };
  const slice = (z, q, planned) => ({ sessions: z.g.S.filter(s => q(s.date) && (planned || s.status === 'completed')), payments: z.g.P.filter(x => q(x.date)), paymentSplits: z.g.X.filter(x => q(z.pay[x.payment_id].date)),
    labOrders: z.g.L.filter(l => q(l.date_sent.slice(0, 10))), provAdjs: z.g.A.filter(a => q(a.date)), provRefunds: z.takes.filter(t => q(t.date)), splitSessionStatus: z.st, splitSessDate: z.sd });
  const win = (z, doc, basis, f, t, pays, planned) => {
    el.fromDate.value = f; el.toDate.value = t;
    const cn = basis === 'collection_net' ? z.link : null;
    Object.assign(c, slice(z, d => d >= f && d <= t, planned), { doctors: [doc], basis, collNetSess: cn, payouts: pays || [], priorCtx: Object.assign(slice(z, d => d < f, planned), { collNetSess: cn }) });
    const st = c.computeProviderStats(doc.id), due = c.computePayout(doc, st), op = c.computeOpeningBalance(doc, f), paid = c.payoutsPaidInWindow(doc.id, f, t), L = c.buildProviderLedger(doc);
    return { st, due, op, close: op + due - paid, L };
  };
  const quick = (z, doc, basis, f, t, pays, planned) => {
    win(z, doc, basis, f, t, pays, planned);
    let r = c._payoutSuggest(doc, t, null);
    if (r.pending) r = Object.assign(c._payoutSuggest(doc, t, Object.assign(slice(z, d => d > t && d <= TODAY), { collNetSess: c.collNetSess })), { wasPending: true });
    return r;
  };
  const sug = (z, doc, basis, f, t, pays) => {
    p.sessions = z.g.S.filter(s => s.status === 'completed'); p.payouts = pays || []; p.provAdjs = z.g.A; p.payBasis = basis;
    const mine = r => r.provider_id === doc.id, sdate = {};
    const X = z.g.X.filter(x => mine(x) && !x.is_unearned).map(x => { sdate[x.session_id] = z.sd[x.session_id]; return Object.assign({}, x, { ledger_payments: { date: z.pay[x.payment_id].date }, ledger_sessions: { status: z.st[x.session_id], date: z.sd[x.session_id] } }); });
    const L = z.g.L.filter(mine); L.forEach(l => { if (l.session_id) sdate[l.session_id] = z.sd[l.session_id]; });
    p._shareData = { [doc.id]: { splits: X, labs: L, refunds: z.takes.filter(mine), sdate, link: z.link } };
    return p.computeSuggestion(Object.assign({}, doc, { _hasDoctorLink: true, doctorId: doc.id }), f, t, null);
  };
  const sess = (id, date, cost, o) => Object.assign({ id, date, cost, provider_id: 'b', patient_id: 'p1', status: 'completed', currency: 'SYP' }, o);
  const mk = (S, X, o) => {   // X: [جلسة، مبلغ، تاريخ الدفع، حقولٌ إضافية]
    const g = { S, P: [], X: [], L: [], A: [], R: [] };
    X.forEach((x, i) => { g.P.push({ id: 'y' + i, date: x[2], amount: x[1], currency: 'SYP' }); g.X.push(Object.assign({ id: 'x' + i, payment_id: 'y' + i, session_id: x[0], provider_id: 'b', patient_id: 'p1', amount: x[1], currency: 'SYP', is_unearned: false }, x[3])); });
    return setup(Object.assign(g, o));
  };
  const doc = { id: 'b', name: 'ب', compensation_model: 'percentage', share_percent: 33, share_history: [{ from: '2000-01-01', pct: 33 }], is_owner: false };
  const pd = (id, amount, f, t, at) => ({ id, provider_id: 'b', amount, breakdown_share: amount, period_start: f, period_end: t, paid_at: (at || t) + 'T12:00:00', currency: 'SYP' });

  // ── (١) دفترُ شهرٍ كامل (مثال) ──
  const d = n => '2026-12-' + n;
  const own = mk([['0', 12, 3000], ['1', 12, 2750], ['2', 12, 2750], ['3', 13, 2500], ['4', 15, 3000], ['5', 15, 500], ['6', 15, 7000], ['7', 19, 3000], ['8', 20, 2000], ['9', 21, 1500], ['10', 21, 1000], ['11', 22, 500], ['12', 24, 3000]].map(a => sess(a[0], d(a[1]), a[2])),
    [['1', 1000, 12], ['0', 2000, 12], ['1', 1750, 14], ['2', 2250, 14], ['5', 500, 15], ['0', 1000, 15], ['4', 3000, 15], ['7', 2000, 19], ['8', 2000, 20], ['9', 1500, 21], ['7', 1000, 21], ['10', 1000, 21], ['11', 500, 22], ['12', 2000, 24]].map(a => [a[0], a[1], d(a[2])]));
  const pays = [pd('o1', 7100, d('01'), d(17))];
  let r = win(own, doc, 'production', d('01'), d(24), pays);
  ok(near(r.due, 10725) && near(r.close, 3625) && near(sug(own, doc, 'production', d('01'), d(24), pays).total, 3625), 'sample month · production: 32,500 × 33% − 7,100 = 3,625 on both pages');
  r = win(own, doc, 'collection', d('01'), d(24), pays);
  ok(near(r.st.collection, 21500) && near(r.due, 7095) && near(r.close, -5) && sug(own, doc, 'collection', d('01'), d(24), pays).total === 0, 'sample month · collected: 21,500 × 33% − 7,100 = −5 ⇒ nothing suggested on both pages');
  ok(near(quick(own, doc, 'production', d(19), d(24), pays).amount, 3625) && quick(own, doc, 'collection', d(19), d(24), pays).amount === 0, 'the quick payout on the report follows the chosen basis');

  // مخبرٌ أكبر من حصّة الأسبوع: 1000 ومخبرها 3000، ثم 5000 ⇒ 33٪ × 3000
  const big = mk([sess('a', d('05'), 1000), sess('b', d(14), 5000)], [], { L: [{ id: 'l', provider_id: 'b', session_id: 'a', cost: 3000, currency: 'SYP', date_sent: d('06') + 'T10:00:00' }] });
  const w1 = win(big, doc, 'net', d('05'), d(10)), w2 = win(big, doc, 'net', d(12), d(17));
  ok(near(w1.due, -660) && near(w1.close, -660) && near(w2.op, -660) && near(w2.close, 990), 'net: a week whose lab is bigger than its share carries −660 to the next (990 owed, not 1,650)');
  ok(near(sug(big, doc, 'net', d(12), d(17)).total, 990), '… and the payouts page suggests the same 990');
  ok(win(big, Object.assign({}, doc, { is_owner: true, share_percent: null, share_history: [] }), 'net', d('05'), d(10)).due === 0, 'the owner has no ledger: still cut at zero');

  // نسبةٌ تغيّرت: مقبوضُ جلسةٍ قبل الرفع بنسبتها وإن دُفع بعده
  const up = Object.assign({}, doc, { share_percent: 40, share_history: [{ from: '2000-01-01', pct: 30 }, { from: d(16), pct: 40 }] });
  const rt = mk([sess('a', d(10), 1000), sess('b', d(20), 1000)], [['a', 1000, d(21)], ['b', 500, d(22)]]);
  r = win(rt, up, 'collection', d(19), d(24));
  ok(near(r.due, 500) && r.L.entries.filter(e => e.kind === 'earn').map(e => e.sub).join('|') === '30% × 1000|40% × 500', 'rate change · collected: 1,000 at its session\'s 30% + 500 at 40% = 500, each line at its own rate');
  r = win(rt, up, 'production', d('01'), d(24));
  ok(near(r.due, 700) && !r.L.entries.some(e => e.kind === 'adj') && String(r.L.pct) === '30/40', 'rate change · statement: old sessions at the old rate, no adjustment line, both rates named');

  // استرداد
  const rf = (R, X, S) => mk(S || [sess('a', d(10), 1000), sess('b', d(12), 1000, { provider_id: 'z' })], X, { R });
  const RF = (amount, date, id) => ({ id: id || 'r', patient_id: 'p1', amount, currency: 'SYP', date });
  let z = rf([RF(400, d(20))], [['a', 1000, d(10)], ['b', 1000, d(12), { provider_id: 'z' }]]);
  ok(z.takes.length === 1 && z.takes[0].provider_id === 'z' && z.takes[0].amount === 400, 'refund: comes off the latest money collected from the patient');
  z = rf([RF(1300, d(20))], [['a', 1000, d(10)], ['b', 1000, d(12), { provider_id: 'z' }]]);
  r = win(z, doc, 'collection', d('01'), d(24));
  ok(near(z.takes.reduce((a, t) => a + t.amount, 0), 1300) && near(r.st.refund, 300) && near(r.due, 231), 'refund: what is over it reaches the earlier doctor (1,000 − 300) × 33% = 231');
  ok(r.L.entries.some(e => e.kind === 'refund' && near(e.amt, -99)) && near(sug(z, doc, 'collection', d('01'), d(24)).total, 231), '… is its own line on the statement, and the payouts page agrees');
  ok(near(win(z, doc, 'production', d('01'), d(24)).due, 330), '… and never touches the production basis');
  z = rf([RF(400, d(20))], [['a', 1000, d(10)], [null, 500, d(12), { provider_id: null, is_unearned: true }]]);
  ok(z.takes.length === 0, 'refund of money not yet earned touches no doctor');
  z = rf([RF(400, d(11))], [['a', 1000, d(10)], ['b', 1000, d(12), { provider_id: 'z' }]]);
  ok(z.takes.length === 1 && z.takes[0].provider_id === 'b', 'refund: only what was collected before it counts first');
  z = mk([sess('a', d(10), 1000)], [['a', 600, d(10)], ['a', 400, d(11)]], { R: [RF(300, d(20), 'r1'), RF(500, d(21), 'r2')], L: [{ id: 'l', provider_id: 'b', session_id: 'a', cost: 350, currency: 'SYP', date_sent: d(10) + 'T10:00:00' }] });
  r = win(z, doc, 'collection_net', d('01'), d(24));
  ok(near(r.st.collectionNet, 0) && near(win(z, doc, 'collection', d('01'), d(24)).due, 66), 'refund after lab: 1,000 − 800 back leaves 200 < the 350 lab ⇒ 0 share, never below; on collected 200 × 33%');

  z = mk([sess('a', d(10), 600)], [['a', 600, d(10)]], { R: [RF(200, d(20), 'r1'), RF(200, d(21), 'r2')], L: [{ id: 'l', provider_id: 'b', session_id: 'a', cost: 350, currency: 'SYP', date_sent: d(10) + 'T10:00:00' }] });
  ok(near(win(z, doc, 'collection_net', d('01'), d(24)).st.refundNet, 250), 'two refunds out of one payment: together they take the 250 above the lab, not 400');
  // مخبرٌ مربوط: يُخصم مرةً من المقبوض ولا يتجاوز قيمتَه · وبالصافي بنسبة جلسته وإن أُرسل بعد رفع النسبة
  z = mk([sess('a', d(10), 1000)], [['a', 600, d(20)], ['a', 400, d(21)]], { L: [{ id: 'l', provider_id: 'b', session_id: 'a', cost: 150, currency: 'SYP', date_sent: d(20) + 'T10:00:00' }] });
  ok(near(win(z, doc, 'collection_net', d('01'), d(24)).due, 280.5) && near(sug(z, doc, 'collection_net', d('01'), d(24)).total, 281), 'after lab: (1,000 − 150) × 33%, the linked lab taken once');
  ok(near(win(z, up, 'net', d(16), d(24)).due, -45) && near(win(z, up, 'collection_net', d(16), d(24)).due, 255), 'a lab sent after a raise for a session before it follows that session\'s 30%');

  // سلفة
  const ad = mk([sess('a', d(19), 11000)], []), adv = [pd('o', 3630, d(26), d(31), d(24))];
  ok(quick(ad, doc, 'production', d(19), d(24), adv).amount === 0 && near(quick(ad, doc, 'production', d(19), d(24), adv).cut, 3630), 'advance dated next week: the report suggests nothing and says why');
  let s2 = sug(ad, doc, 'production', d(19), d(24), adv);
  ok(s2.total === 0 && near(s2.meta.laterCut, 3630), '… so does the payouts page');
  const two = mk([sess('a', d('05'), 1000), sess('b', d(20), 1000)], []), later = [pd('o', 330, d(19), d(24))];
  const q2 = quick(two, doc, 'production', d('01'), d(10), later);
  ok(q2.wasPending && near(q2.amount, 330) && near(sug(two, doc, 'production', d('01'), d(10), later).total, 330), 'an older unpaid period is still suggested when the later one was paid for its own work');

  // 25/12/2026: القديمُ دُفع مع أسبوعٍ لاحق، ثم اشتغل شغلاً جديداً لم يُدفع ⇒ لا يعود
  const nw = mk([sess('a', d('02'), 1000), sess('b', d(10), 2000), sess('c', d(20), 9000)], [['a', 1000, d('02')], ['b', 2000, d(10)], ['c', 9000, d(20)]]), wOld = [pd('o', 990, d('08'), d(14))];
  BASES.forEach(b => { const q3 = quick(nw, doc, b, d('01'), d('07'), wOld), p3 = sug(nw, doc, b, d('01'), d('07'), wOld);
    ok(q3.amount === 0 && near(q3.cut, 330) && p3.total === 0 && near(p3.meta.laterCut, 330), b + ': an old week paid with the next one is never suggested again, whatever he earned since (the report used to offer 330)'); });
  const nw2 = mk([sess('a', d('02'), 1000), sess('b', d('09'), 1000), sess('b2', d(13), 1000), sess('c', d(20), 9000)], []);
  const nest = [pd('o1', 330, d('08'), d(10)), pd('o2', 330, d('08'), d(14))];
  ok(near(quick(nw2, doc, 'production', d('01'), d('07'), nest).amount, 330), 'the next week paid in two overlapping parts, no more than its own work: the old week is still owed');
  const wide = [pd('o1', 330, d('08'), d(10)), pd('o2', 660, d('08'), d(14))];
  ok(quick(nw2, doc, 'production', d('01'), d('07'), wide).amount === 0, '… and is settled once those parts carried it');

  const tail = o => mk([sess('a', d('02'), 1000), sess('b', d(10), 2000)], [['a', 1000, d('02')], ['b', 2000, d(10)]], o), own2 = [pd('o', 660, d('08'), d(14))];
  ok(near(quick(tail({ L: [{ id: 'l', provider_id: 'b', session_id: null, cost: 2000, currency: 'SYP', date_sent: d(22) + 'T10:00:00' }] }), doc, 'net', d('01'), d('07'), own2).amount, 330), 'a lab sent after the later payout\'s period does not read it as an overpayment');
  ok(near(quick(tail({ A: [{ id: 'q', amount: 2000, kind: 'discount', bearer: 'provider', session_id: 'b', provider_id: 'b', patient_id: 'p1', date: d(22), sdate: d(10), currency: 'SYP' }] }), doc, 'production', d('01'), d('07'), own2).amount, 330)
    && near(quick(tail({ R: [RF(2000, d(22))] }), doc, 'collection', d('01'), d('07'), own2).amount, 330), '… nor a discount or a refund dated after it');

  // مخططة
  const pl = mk([sess('a', d(20), 1000), sess('b', d(21), 9000, { status: 'planned' })], []);
  const qp = quick(pl, doc, 'production', d(19), d(24), [], true);
  ok(near(win(pl, doc, 'production', d(19), d(24), [], true).due, 3300) && near(qp.amount, 330) && qp.planned === true, '«done + planned» shows 3,300 but only done work is suggested for payment (330)');
  quick(pl, doc, 'production', d(19), d(24), [], true);
  ok(c.sessions.length === 2, '… and the filter\'s own list is put back');

  // لا بيانات بعد
  p._shareData = {}; p.payBasis = 'net'; p.sessions = []; p.payouts = []; p.provAdjs = [];
  let q = p.computeSuggestion(Object.assign({}, doc, { _hasDoctorLink: true, doctorId: 'b' }), d('01'), d(24), null);
  ok(q.pending === true && !q.failed && q.total === 0, 'payouts: no figure before the collected money and labs are in');
  p._shareData = { b: 'failed' }; q = p.computeSuggestion(Object.assign({}, doc, { _hasDoctorLink: true, doctorId: 'b' }), d('01'), d(24), null);
  ok(q.failed === true && !q.pending && q.total === 0, 'payouts: a failed read gives no figure');

  // ── (٢) عشوائيّ ──
  let seed = 7; const R = () => (seed = (seed * 1103515245 + 12345) % 2147483648) / 2147483648, ri = (a, b) => a + Math.floor(R() * (b - a + 1));
  const day = n => new Date(Date.UTC(2026, 10, 7 + n)).toISOString().slice(0, 10);   // 7/11 ← 18/12
  const gen = () => {
    const g = { S: [], P: [], X: [], L: [], A: [], R: [] }, n = ri(3, 11);
    for (let i = 0; i < n; i++) {
      const cost = ri(1, 14) * 500, dd = ri(0, 41), id = 's' + i, pt = 'p' + ri(1, 3), prov = R() < 0.8 ? 'b' : 'z', dis = R() < 0.3 ? Math.min(cost, ri(1, 6) * 250) : 0;
      g.S.push(sess(id, day(dd), cost, { patient_id: pt, provider_id: prov }));
      if (R() < 0.45) g.L.push({ id: 'l' + i, cost: ri(1, 8) * 400, provider_id: prov, session_id: R() < 0.75 ? id : null, date_sent: day(Math.min(41, dd + ri(0, 5))) + 'T09:00:00', currency: 'SYP' });
      if (dis) g.A.push({ id: 'a' + i, amount: dis, kind: 'discount', bearer: ['clinic', 'shared', 'provider'][ri(0, 2)], session_id: id, provider_id: prov, patient_id: pt, date: day(Math.min(41, dd + ri(0, 9))), sdate: day(dd), currency: 'SYP' });
      let left = cost - dis; const k = ri(0, 2);
      for (let j = 0; j < k && left > 0; j++) {
        const a = j === k - 1 && R() < 0.6 ? left : Math.min(left, ri(1, 6) * 250); left -= a; const pid = 'y' + i + '_' + j;
        g.P.push({ id: pid, amount: a, date: day(Math.min(41, dd + ri(0, 20))), currency: 'SYP' });
        g.X.push({ id: 'x' + i + '_' + j, payment_id: pid, session_id: id, provider_id: prov, patient_id: pt, amount: a, is_unearned: false, currency: 'SYP' });
      }
    }
    if (R() < 0.4) g.R.push(Object.assign(RF(ri(1, 10) * 200, day(ri(5, 41))), { patient_id: 'p' + ri(1, 3) }));
    return setup(g);
  };
  const flip = Object.assign({}, doc, { share_percent: 40, share_history: [{ from: '2000-01-01', pct: 33 }, { from: day(21), pct: 40 }] });
  const plain = Object.assign({}, doc, { share_history: [] });
  const E = { flat: 0, cont: 0, whole: 0, ledger: 0, over: 0, parity: 0, finite: 0 };
  for (let i = 0; i < N; i++) {
    const g = gen(), dc = i % 2 ? flip : doc;
    for (const b of BASES) {
      const all = win(g, dc, b, day(0), day(41)); let prev = 0, total = 0, peak = 0; const paid = [];
      if (!Number.isFinite(all.due)) E.finite++;
      if (!near(win(g, plain, b, day(0), day(41)).due, win(g, doc, b, day(0), day(41)).due, 0.05)) E.flat++;
      for (let w = 0; w < 6; w++) {
        const f = day(w * 7), t = day(w * 7 + 6), x = win(g, dc, b, f, t);
        if (!near(prev, x.op, 0.02)) E.cont++;
        prev = x.close; total += x.due; peak = Math.max(peak, x.close);
        const L = x.L.entries;
        if (L.some(e => e.kind === 'adj') || !near(x.L.closing, L.length ? L[L.length - 1].bal : x.op, 0.02)) E.ledger++;
        const y = win(g, dc, b, f, t, paid), a = Math.max(0, Math.round(y.close * 100) / 100);
        if (!near(quick(g, dc, b, f, t, paid).amount, a, 0.02)) E.parity++;
        if (Math.abs(sug(g, dc, b, f, t, paid).total - a) > 0.51) E.parity++;
        if (a > 0) paid.push(pd('o' + w, a, f, t));
      }
      if (!near(total, all.due, 0.05)) E.whole++;
      if (paid.reduce((s, o) => s + o.amount, 0) - peak > 0.05) E.over++;
    }
  }
  // بأي ترتيبٍ للفترات (أسابيع وشهران، متداخلة، ودفعاتٌ جزئية أو زائدة): التقريرُ = صفحةُ الرواتب (الفترة + القديم)، وما حُسم واحد
  let anyA = 0, anyC = 0, cutN = 0, exA = '';
  for (let i = 0; i < Math.max(40, N); i++) {
    const g = gen(), dc = i % 2 ? flip : doc, b = BASES[i % 4], paid = [];
    for (let k = 0; k < 8; k++) {
      const m = R(), w = ri(0, 5), f = m < 0.7 ? day(w * 7) : m < 0.85 ? day(0) : day(24), t = m < 0.7 ? day(w * 7 + 6) : m < 0.85 ? day(23) : day(41);
      const q4 = quick(g, dc, b, f, t, paid), p4 = sug(g, dc, b, f, t, paid);
      if (Math.abs(q4.amount - (p4.total + p4.arrears)) > 1.01) { anyA++; exA = exA || [b, f, t, q4.amount, p4.total, p4.arrears].join(' '); }
      if (Math.abs(q4.cut - p4.meta.laterCut) > 1.01) anyC++;
      if (q4.cut > 1) cutN++;
      const a = Math.round((q4.amount * [1, 1, 0.5][ri(0, 2)] + (R() < 0.15 ? 400 : 0)) * 100) / 100;
      if (a > 0) paid.push(pd('k' + k, a, f, t));
    }
  }
  ok(anyA === 0 && anyC === 0, 'random, periods in any order, part- and over-paid: the report suggests what the payouts page does (period + old remainder), with the same cut (broke ' + anyA + '/' + anyC + '× ' + exA + ')');
  ok(cutN > 10, '… and the cut was exercised (' + cutN + '×)');
  ok(E.finite === 0, 'random: every figure is a number');
  ok(E.flat === 0, 'random: the card\'s base × share = the sum of the movements, on every basis (broke ' + E.flat + '×)');
  ok(E.cont === 0, 'random: each week closes where the next one opens, on every basis (broke ' + E.cont + '×)');
  ok(E.whole === 0, 'random: six weeks add up to the whole, on every basis (broke ' + E.whole + '×)');
  ok(E.ledger === 0, 'random: the statement closes with the card and needs no adjustment line (broke ' + E.ledger + '×)');
  ok(E.over === 0, 'random: paying the suggestion every week never exceeds the most that was ever owed (broke ' + E.over + '×)');
  ok(E.parity === 0, 'random: quick payout = payouts page = the card\'s balance (broke ' + E.parity + '×)');

  // ── الأسبوع: السبت ← الجمعة ──
  const W = { Date }; vm.createContext(W);
  vm.runInContext(fnSrc(PR, 'toDay') + fnSrc(PR, '_mStart') + fnSrc(PR, '_mEnd') + fnSrc(PR, '_weekSat') + PR.slice(PR.indexOf('var PRESETS = ['), PR.indexOf('\n];', PR.indexOf('var PRESETS = [')) + 3) + fnSrc(PR, 'presetRange') + fnSrc(F['audit-log.html'], 'weekStart') + fnSrc(F['audit-log.html'], 'monthStart') + fnSrc(F['audit-log.html'], 'getDateRange')
    + 'function expWeek(d) { return ' + (/var weekStart = (new Date\([^\n]*?\));/.exec(F['expenses.html']) || [0, 'NaN'])[1] + '; }', W);
  /* 31/12/2026: «هذا الشهر» بسجل النشاط يُفحص بساعةٍ مضبوطة لكل يوم من السنتين — كان يُفحص بساعة الجهاز وحدها،
     فيوم 31 من أي شهر يساوي «قبل 30 يوماً» أولَ الشهر نفسه، وتنجو طفرةُ «آخر 30 يوماً» فتحمرّ البوابةُ لكل الفروع ذلك اليوم. */
  const clock = { t: 0 };
  class ClockDate extends Date { constructor(...a) { if (a.length) super(...a); else super(clock.t); } static now() { return clock.t; } }
  const WC = { Date: ClockDate }; vm.createContext(WC);
  vm.runInContext(fnSrc(F['audit-log.html'], 'weekStart') + fnSrc(F['audit-log.html'], 'monthStart') + fnSrc(F['audit-log.html'], 'getDateRange'), WC);
  const dayN = (iso, n) => { const x = new Date(iso + 'T12:00:00Z'); x.setUTCDate(x.getUTCDate() + n); return x.toISOString().slice(0, 10); };
  let wk = true, same = true, mon = true;
  for (let i = 0; i < 800; i++) {
    const t = dayN('2026-01-01', i), n = new Date(t + 'T23:30:00'), a = W.presetRange('this_week', n), b = W.presetRange('last_week', n);
    const sat = x => new Date(x + 'T12:00:00Z').getUTCDay() === 6;
    if (W.toDay(W.weekStart(n)) !== a.from || W.weekStart(n).getHours() !== 0 || W.toDay(W.expWeek(n)) !== a.from) same = false;
    clock.t = n.getTime();
    const m0 = new Date(WC.getDateRange('month').from), rm = W.monthStart(n);
    if (W.toDay(rm) !== t.slice(0, 8) + '01' || rm.getHours() !== 0 || W.toDay(m0) !== t.slice(0, 8) + '01' || m0.getHours() !== 0) mon = false;
    if (!(sat(a.from) && a.to === t && a.from <= t && dayN(a.from, 6) >= t && sat(b.from) && b.to === dayN(a.from, -1) && b.from === dayN(a.from, -7))) wk = false;
  }
  ok(wk, 'week buttons: Saturday to today, and the seven days before it — every day for two years');
  ok(mon && /if \(paidDate >= monthStart && paidDate <= monthEnd\)/.test(PO) && /if \(paidDate >= yearStart && paidDate <= yearEnd\)/.test(PO), '«this month» runs from its first day to its last (activity log · payouts card)');
  ok(same && /return \{ from: weekStart\(now\)\.toISOString\(\)/.test(F['audit-log.html']) && F['audit-log.html'].split('weekStart(new Date()).toISOString()').length === 2 && /var weekISO = toISO\(weekStart\);/.test(F['expenses.html']),
    '«this week» starts the same Saturday on the expenses card, the activity-log card and its filter');

  // ── (٣) الأسلاك ──
  ok(['production', 'net', 'collection', 'collection_net'].every(b => PO.includes('data-basis="' + b + '" onclick="setPayBasis(\'' + b + '\')"') && PR.includes('data-basis="' + b + '"')), 'the same four basis buttons on both pages');
  ok(/payBasis = window\.SyDoctorShare\.saved\(\);/.test(PO) && PO.split('payBasis = window.SyDoctorShare.saved();').length === 3 && /window\.SyDoctorShare\.save\(b\);/.test(PR) && /localStorage\.getItem\('sydent_pr_basis'\)/.test(PR) && /var KEY = 'sydent_pr_basis'/.test(DS), 'the basis chosen on the report opens on the payouts page (new and edit)');
  ok(/qs\.push\('basis=' \+ encodeURIComponent\(basis\)\);/.test(PR) && /if \(qs\.get\('basis'\)\) window\.SyDoctorShare\.save\(qs\.get\('basis'\)\);/.test(PO), '… and travels with the link');
  ok(/if \(sg\.pending\) _suggestWithLater\(d, to, _renderCur, true\);/.test(PR), 'after a save on an old period the new suggestion is fetched, not called «failed»');
  ok(D.norm('x<script>') === 'production' && D.norm(null) === 'production', 'an unknown basis from a link is production');
  ok([PR, PO].every(h => h.split('doctor-share.js?v=').length === 2 && h.indexOf('doctor-share.js?v=') > h.indexOf('supabase-init.js?v=')), 'both pages load the module once, after supabase-init');
  ok(!/\.(insert|update|delete|upsert)\(|\.rpc\(/.test(DS), 'the module only reads');
  ok(/L\.provRefunds = _refundsIn\(from, to, _refTakes\);/.test(PR) && /refundTakesAll = _refTakes; provRefunds = L\.provRefunds;/.test(PR) && /if \(x\) x\.provRefunds = _refundsIn\(x\.from, x\.to, _refTakes\);/.test(PR), 'refunds reach the window, the earlier balance and the comparison');
  ok(/tables: \[[^\]]*'ledger_payments', 'lab_orders'\]/.test(PO) && /_shareData = \{\};/.test(PO), 'payouts: a new payment or lab order refreshes the collected figures');
  ok(/if \(from > to\)|from > to/.test(PO), 'payouts: a reversed period is refused');
  ok((F['scripts/cache-bust.sh'].match(/doctor-share/g) || []).length === 3, 'the module is in the three cache-bust lists');
  ok(F['scripts/validate.sh'].includes("sy 'node \"$S/prove-doctor-share.js\" --self-test | tail -1'"), 'this prover is in the gate');
  ok(['أساس حساب النسبة', 'المقترح على أساس', 'حُسم منه ما دُفع له عن فترة لاحقة', 'الجلسات المخططة لا تدخل بالمقترح', 'مبالغ أُعيدت للمرضى', 'مبلغ أُعيد للمريض'].every(k => F['i18n-en.js'].includes(k)), 'the new texts are in the English dictionary');
  return { pass, fail, bad };
}

const rep = (f, a, b) => ({ f, a, b });
const DSF = 'doctor-share.js', PRH = 'provider-reports.html', POH = 'payouts.html';
const MUT = [
  ['activity-log month back to the last 30 days', rep('audit-log.html', 'from: monthStart(now).toISOString()', 'from: new Date(now.getTime() - 2592e6).toISOString()')],
  ['payouts month without an end', rep(POH, ' && paidDate <= monthEnd', '')],
  ['activity log back to the last 7 days', rep('audit-log.html', 'n.getDate() - (n.getDay() + 1) % 7)', 'n.getDate() - 7)')],
  ['activity-log card on its own week', rep('audit-log.html', "weekStart(new Date()).toISOString()", "new Date(Date.now() - 6048e5).toISOString()")],
  ['expenses back to the last 7 days', rep('expenses.html', 'd.getDate() - (d.getDay() + 1) % 7)', 'd.getDate() - 7)')],
  ['week from Sunday again', rep(PRH, '- (n.getDay() + 1) % 7 -', '- n.getDay() -')],
  ['last week swallows this Saturday', rep(PRH, 'to: _weekSat(n, 0, -1)', 'to: _weekSat(n, 0)')],
  ['negative week lost again', rep(PRH, 'return provider.is_owner ? Math.max(0, v) : v;', 'return Math.max(0, v);')],
  ['owner goes negative', rep(PRH, 'return provider.is_owner ? Math.max(0, v) : v;', 'return v;')],
  ['collected at the payment\'s date rate', rep(DSF, "c.sessDate(sp.session_id) || day, ded);", 'day, ded);')],
  ['lab at its sent-date rate only', rep(DSF, '(lo.session_id && c.sessDate(lo.session_id)) || day);', 'day);')],
  ['refund ignored by the rows', rep(DSF, "if (b > 0.004) push('refund', t, t.date, -b, t.sdate);", '')],
  ['refund ignored by the card base', rep(PRH, 'return stats.collection - (stats.refund || 0);', 'return stats.collection;')],
  ['refund ignored after lab', rep(PRH, ' - providerCollLabDeduct(provId) - refundNet,', ' - providerCollLabDeduct(provId),')],
  ['refund takes the lab part too', rep(DSF, 'return Math.min(_n(t.amount), Math.max(0, _n(t.split_amount) - ded - _n(t.before)));', 'return _n(t.amount);')],
  ['second refund forgets the first', rep(DSF, 'before: x.used, amount: take', 'before: 0, amount: take')],
  ['refund skips the unearned credit', rep(DSF, 'var left = _n(r.amount), free = Math.min(left, b.un);', 'var left = _n(r.amount), free = 0;')],
  ['refund from the oldest money', rep(DSF, 'b.sp.sort(function(x, y){ return _cmpPaid(y.s, x.s); });', 'b.sp.sort(function(x, y){ return _cmpPaid(x.s, y.s); });')],
  ['refund ignores its date', rep(DSF, "(String(x.s.date || '') <= String(r.date || '')) !== before", '!before')],
  ['another doctor\'s money counted', rep(DSF, 'if (!mine(sp) || !c.earned(sp)) return;', 'if (!c.earned(sp)) return;')],
  ['linked lab taken twice', rep(DSF, 'if (mine(lo) && !labFollowsPay(link && link.sess, lo)) lab(lo);', 'if (mine(lo)) lab(lo);')],
  ['payments take more than the lab', rep(DSF, 'var take = Math.min(amt, Math.max(0, left));', 'var take = amt;')],
  ['net without labs', rep(DSF, "if (basis === 'net') (c.labs || [])", "if (basis === 'x') (c.labs || [])")],
  ['payouts always on production', rep(POH, "var bs = typeof payBasis === 'string' ? payBasis : 'production';", "var bs = 'production';")],
  ['payouts drop the clinic\'s make-up on collected', rep(POH, 'return window.SyDentDiscounts.shareDelta(a.amount, a.bearer, _rate(a.sdate), bs); };', "return window.SyDentDiscounts.shareDelta(a.amount, a.bearer, _rate(a.sdate), 'production'); };")],
  ['payouts forget the advance', rep(POH, '      if (!(p.from > periodEnd)) return;\n', '      return;\n')],
  ['payouts cap an old period by a later one\'s payout', rep(POH, 'return d <= p.to; }) - _paid', 'return d <= periodEnd; }) - _paid')],
  ['payouts show a figure before the data', rep(POH, "&& !bRows) {", '&& false) {')],
  ['report forgets the advance', rep(PRH, '    if (r.later > 0.004) {', '    if (false) {')],
  ['report caps without what he earned since', rep(PRH, 'bal + laterDue - laterPaid', 'bal - laterPaid')],
  ['work done since covers a later overpayment', rep(PRH, 'withCtx(_ctxUpTo(laterCtx, p.end), _renderCur', 'withCtx(laterCtx, _renderCur')],
  ['overlapping later payouts read as an overpayment', rep(PRH, 'return x.end <= p.end ? t + x.amt : t; }, 0)', 'return t + x.amt; }, 0)')],
  ['the save says «failed» on an old period', rep(PRH, 'if (sg.pending) _suggestWithLater(d, to, _renderCur, true);', 'if (sg.pending) _fillSuggested({ failed: true });')],
  ['the cut keeps later labs', rep(PRH, 'ctx.labOrders.filter(function(lo){ return window.SyDoctorShare.localDay(lo.date_sent) <= day; })', 'ctx.labOrders')],
  ['the cut keeps later discounts and refunds', rep(PRH, 'provAdjs: (ctx.provAdjs || []).filter(upTo), provRefunds: (ctx.provRefunds || []).filter(upTo)', 'provAdjs: ctx.provAdjs, provRefunds: ctx.provRefunds')],
  ['the cut keeps later sessions', rep(PRH, 'sessions: ctx.sessions.filter(upTo), payments: pays', 'sessions: ctx.sessions, payments: pays')],
  ['the cut keeps later collected money', rep(PRH, 'ctx.paymentSplits.filter(function(sp){ return pay[sp.payment_id]; })', 'ctx.paymentSplits')],
  ['planned work suggested for payment', rep(PRH, '    sessions = sessions.filter(done);\n', '')],
  ['the page keeps the filtered list', rep(PRH, '  } finally { sessions = keep.s; priorCtx = keep.p; }', '  } finally { }')],
  ['statement lines at today\'s rate', rep(PRH, "var x = r.row, pctTxt = r.rate + '%'", "var x = r.row, pctTxt = resolveSharePercent(d) + '%'")],
  ['basis not carried in the link', rep(PRH, "  qs.push('basis=' + encodeURIComponent(basis));\n", '')],
  ['basis not opened on payouts', rep(POH, "  $('modalTitle').textContent = 'دفعة جديدة';\n  payBasis = window.SyDoctorShare.saved();", "  $('modalTitle').textContent = 'دفعة جديدة';")],
  ['earlier balance without refunds', rep(PRH, 'if (x) x.provRefunds = _refundsIn(x.from, x.to, _refTakes);', '')],
];
const F0 = load(), SELF = process.argv.includes('--self-test');
const base = run(F0, SELF ? 60 : 400);
base.bad.forEach(b => console.log('FAIL ' + b));
if (!SELF) { console.log((base.fail ? '❌' : '✅') + ' prove-doctor-share: ' + base.pass + '/' + (base.pass + base.fail)); process.exit(base.fail ? 1 : 0); }
let bit = 0;
for (const [name, m] of MUT) {
  if (F0[m.f].split(m.a).length !== 2) { console.log('FAIL mutant without an anchor: ' + name + ' (' + (F0[m.f].split(m.a).length - 1) + ')'); continue; }
  let r; try { r = run(Object.assign({}, F0, { [m.f]: F0[m.f].split(m.a).join(m.b) }), 40); } catch (e) { r = { fail: 1 }; }
  if (r.fail) bit++; else console.log('FAIL mutant survived: ' + name);
}
const all = !base.fail && bit === MUT.length;
console.log((all ? '✅' : '❌') + ' prove-doctor-share: ' + base.pass + '/' + (base.pass + base.fail) + ' · mutants ' + bit + '/' + MUT.length);
process.exit(all ? 0 : 1);
