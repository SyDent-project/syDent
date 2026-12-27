/* M295 (23/12/2026) — مثبتُ رصيد راتب الموظف: staff-ledger.js و rpt-staff.js (النموذج) بـvm على الملفات الحيّة.
   (١) حالةُ المالك حرفياً: 15,000 من 12/12 ودفعةُ 3,400 ⇒ اليوم 23/12 عليك 2,406 · آخرَ الشهر 6,277 · خصمُ يوم 556 ⇒ 1,850 / 5,721.
   (٢) الأخطاءُ الستة التي كشفتها المراجعة: المقدَّمُ لا يضيع · الباقي القديم لا يضيع · البداية · رفعُ الراتب · الغياب · عملةٌ أخرى.
   (٣) خلطةٌ عشوائية (400 حساب ببذرةٍ ثابتة) تُقارَن بمحاسبةٍ ساذجة يوماً بيوم مكتوبةٍ هنا مستقلة، والصفوفُ تقفل مع الرصيد حرفياً.
   --self-test: كلُّ طفرةٍ تحمّر. */
'use strict';
const fs = require('fs'), path = require('path'), vm = require('vm');
const ROOT = path.join(__dirname, '..'), SELF = process.argv.includes('--self-test');
const FILES = ['staff-ledger.js', 'rpt-staff.js', 'staff-leaves.js', 'supabase-init.js', 'provider-reports.html', 'employees.html', 'scripts/cache-bust.sh', 'audit-log.html', 'payouts.html', 'migrations/297_staff_pay_cycle.sql'];
const F0 = {}; FILES.forEach(f => F0[f] = fs.readFileSync(path.join(ROOT, f), 'utf8'));

function run(F, bite) {   // bite: الطفرةُ يكفيها أولُ إخفاق
  const R = [], ok = (c, n) => { R.push([!!c, n]); if (bite && !c) throw new Error('bitten'); };
  const si = F['supabase-init.js'];
  const ctx = { window: {}, console: { warn() {}, error() {} } }; vm.createContext(ctx);
  vm.runInContext(si.slice(si.indexOf('/* ═══ SYDENT_PAYROLL_MODULE_START'), si.indexOf('/* ═══ SYDENT_PAYROLL_MODULE_END')), ctx);
  ['staff-leaves.js', 'staff-ledger.js'].forEach(f => vm.runInContext(F[f], ctx));
  const G = ctx.window.SyStaffLedger, V = ctx.window.SyStaffLeaves, WD = [0, 1, 2, 3, 4, 6];
  const E = o => Object.assign({ id: 'e', role: 'secretary', compensation_model: 'salary', monthly_salary: 15000, salary_currency: 'SYP', salary_start: '2026-12-12', salary_history: [], is_active: true }, o);
  let n = 0; const P = (s, t, amt, at, o) => Object.assign({ id: 'p' + (++n), employee_id: 'e', period_start: s, period_end: t, amount: amt, currency: 'SYP', paid_at: at + 'T10:00:00Z' }, o);
  const A = (e, o) => G.account(E(e), Object.assign({ workDays: WD }, o));
  const bal = (acc, d, o) => G.build(acc, d, o).main;
  const first = P('2026-12-12', '2026-12-18', 3400, '2026-12-17');

  /* (١) */
  let acc = A({}, { payouts: [first] }), b = G.build(acc, '2026-12-23');
  ok(b.main.earned === 5806 && b.main.paid === 3400 && b.main.balance === 2406, 'the owner\'s case: earned 5,806 · paid 3,400 · owes 2,406 on 23/12');
  ok(bal(acc, '2026-12-31').balance === 6277, '… and 6,277 to the end of the month');
  ok(b.rows.map(r => r.kind + r.bal).join() === 'salary2903,pay-497,salary2406', 'the running balance is true at every line (ahead by 497 the day he paid)');
  acc = A({}, { payouts: [first], deductions: [{ id: 'x', date: '2026-12-23', amount: 556, currency: 'SYP', reason: 'late' }] });
  ok(bal(acc, '2026-12-23').balance === 1850 && bal(acc, '2026-12-31').balance === 5721, 'a day deducted: 1,850 now, 5,721 to the end of the month');
  ok(bal(acc, '2026-12-23').paid === 3400, 'a deduction is never counted as a payment');
  const dr = G.dayRate(acc, '2026-12-23'); ok(Math.round(dr.amount) === 538 && dr.base === 18 && Math.round(dr.share) === 9677 && dr.partial, 'her first month began on 12/12: a day = 9,677 ÷ 18 = 538');
  const df = G.dayRate(A({ salary_start: '2026-12-01' }), '2026-12-23'); ok(Math.round(df.amount) === 556 && df.base === 27 && df.share === 15000 && !df.partial && Math.round(G.dayRate(acc, '2027-01-10').amount) === Math.round(15000 / 26), 'a whole month: a day = 15,000 ÷ 27 = 556, and January by its own 26');

  /* (٢) */
  acc = A({ salary_start: '2026-12-01' }, { payouts: [P('2026-12-01', '2026-12-31', 20000, '2026-12-05')] });
  ok(bal(acc, '2026-12-31').balance === -5000 && bal(acc, '2027-01-31').balance === 10000, 'paid 20,000 in December: 5,000 ahead, January leaves 10,000');
  acc = A({ salary_start: '2026-11-01' }, { payouts: [P('2026-11-01', '2026-11-30', 7500, '2026-11-30')] });
  ok(bal(acc, '2026-12-31').balance === 22500, 'half of November unpaid is still there in December');
  ok(G.build(A({ salary_start: null }, { payouts: [first] }), '2026-12-23') === null, 'no start ⇒ no figure is invented');
  acc = A({ salary_start: '2026-11-01', monthly_salary: 18000, salary_history: [{ from: '2026-11-01', amount: 15000, cur: 'SYP' }, { from: '2026-12-01', amount: 18000, cur: 'SYP' }] }, { payouts: [P('2026-11-01', '2026-11-30', 15000, '2026-11-30')] });
  ok(bal(acc, '2026-11-30').balance === 0 && bal(acc, '2026-12-31').balance === 18000, 'a raise from December leaves a paid November settled');
  acc = A({ salary_start: '2026-12-01', monthly_salary: 31000, salary_history: [{ from: '2026-12-01', amount: 15500, cur: 'SYP' }, { from: '2026-12-11', amount: 31000, cur: 'SYP' }] });
  ok(bal(acc, '2026-12-31').earned === 5000 + 21000, 'a raise inside the month: each day at its own salary');
  acc = A({ salary_start: '2026-12-01' }, { leaves: [{ kind: 'absence', date_from: '2026-12-07', date_to: '2026-12-08' }], payouts: [P('2026-12-01', '2026-12-31', 13889, '2026-12-31')] });
  ok(bal(acc, '2026-12-31').absence === 1111 && bal(acc, '2026-12-31').balance === 0, 'absence taken off once: paying the rest settles the month (it used to leave 1,111)');
  ok(Math.round(V.deduction(15000, acc.leaves, '2026-12-01', '2026-12-31', WD).amount) === 1111, '… and it is the same figure the payouts page suggests');
  ok(bal(A({ salary_start: '2026-12-01' }, { leaves: [{ kind: 'paid', date_from: '2026-12-07', date_to: '2026-12-08' }, { kind: 'sick', date_from: '2026-12-09', date_to: '2026-12-09' }] }), '2026-12-31').absence === 0, 'paid and sick leave take nothing off');
  ok(bal(A({ salary_start: '2026-12-01' }, { leaves: [{ kind: 'absence', date_from: '2026-12-25', date_to: '2026-12-25' }] }), '2026-12-31').absence === 0, 'a day off is not an absence (Friday)');
  ok(bal(A({ salary_start: '2026-12-01' }, { leaves: [{ kind: 'unpaid', date_from: '2026-12-30', date_to: '2027-01-02' }] }), '2027-01-31').absence === Math.round(15000 * 2 / 27 + 15000 * 1 / 26), 'an unpaid leave across two months: each month on its own working days');
  ok(bal(A({ salary_start: '2026-12-12' }, { leaves: [{ kind: 'absence', date_from: '2026-12-07', date_to: '2026-12-13' }] }), '2026-12-31').absence === 1075, 'absence before the start is not taken off');
  { const one = bal(A({}, { leaves: [{ kind: 'absence', date_from: '2026-12-20', date_to: '2026-12-23' }] }), '2026-12-31').absence;
    ok(one > 0 && bal(A({}, { leaves: [{ kind: 'absence', date_from: '2026-12-20', date_to: '2026-12-22' }, { kind: 'unpaid', date_from: '2026-12-21', date_to: '2026-12-23' }] }), '2026-12-31').absence === one
      && bal(A({}, { leaves: [{ kind: 'absence', date_from: '2026-12-21', date_to: '2026-12-21' }, { kind: 'absence', date_from: '2026-12-21', date_to: '2026-12-21' }] }), '2026-12-31').absence === bal(A({}, { leaves: [{ kind: 'absence', date_from: '2026-12-21', date_to: '2026-12-21' }] }), '2026-12-31').absence,
      'a day entered in two overlapping leave rows is taken off once'); }
  acc = A({ salary_start: '2026-12-28' }, { leaves: [{ kind: 'absence', date_from: '2026-12-28', date_to: '2026-12-31' }] });
  ok(bal(acc, '2026-12-31').earned === 1935 && bal(acc, '2026-12-31').balance === 0, 'began on 28/12 and never came: nothing owed either way (it used to say he owes 287)');
  ok(bal(A({ salary_start: '2026-12-28' }, { leaves: [{ kind: 'absence', date_from: '2026-12-28', date_to: '2026-12-30' }] }), '2026-12-31').balance === 483, '… and one day of four worked is one day paid (1,935 − 1,452)');
  acc = A({ salary_start: '2026-11-01', is_active: false, salary_history: [{ from: '2026-11-01', amount: 15000, cur: 'SYP' }, { from: '2026-12-08', amount: 0, cur: 'SYP' }] }, { leaves: [{ kind: 'unpaid', date_from: '2026-12-01', date_to: '2026-12-10' }] });
  ok(bal(acc, '2026-12-31').balance === 15000, 'left on 7/12 after a week away: the last month is zero, November stays whole');
  const dl = G.dayRate(acc, '2026-12-02'); ok(dl.base === 6 && dl.partial && Math.round(dl.share) === 3387, '… and that month is counted on its six working days');
  { let s3 = 11, off = 0; const r3 = n => (s3 = (s3 * 48271) % 2147483647) % n;
    for (let i = 0; i < 300; i++) {
      const st = G.addDays('2026-01-01', r3(300)), h = [{ from: st, amount: 100 + r3(20000), cur: 'SYP' }]; if (r3(2)) h.push({ from: G.addDays(st, 1 + r3(40)), amount: 100 + r3(20000), cur: 'SYP' }); if (r3(3) === 0) h.push({ from: G.addDays(h[h.length - 1].from, 1 + r3(40)), amount: 0, cur: 'SYP' });
      const wd = [WD, null, [1, 3], [0, 1, 2, 3, 4]][r3(4)], to = G.monthEnd(G.addDays(st, r3(100))), a3 = G.account(E({ salary_start: st, salary_history: h }), { leaves: [{ kind: 'absence', date_from: '2025-12-01', date_to: '2027-12-31' }], workDays: wd });
      // شهرٌ لا يومَ دوامٍ فيه أصلاً (بدأ جمعةً آخرَ الشهر) لا غيابَ يُحسب له — يُستثنى
      let idle = false; for (let m = st; m <= to; m = G.addDays(G.monthEnd(m), 1)) { let w = 0, e = 0; for (let d = m; d <= G.monthEnd(m); d = G.addDays(d, 1)) if (G.salaryAt(a3, d).amount > 0) { e++; if (!wd || wd.includes(new Date(d + 'T00:00:00Z').getUTCDay())) w++; } if (e && !w) idle = true; }
      if (!idle && Math.abs(bal(a3, to).balance) > 1) off++;
    }
    ok(off === 0, '300 random starts, raises, leavings and work weeks: absent all along ⇒ zero at every month end — off: ' + off); }
  acc = A({ monthly_salary: 150, salary_currency: 'USD', salary_start: '2026-12-01' }, { payouts: [P('2026-12-01', '2026-12-31', 80000, '2026-12-15')] });
  b = G.build(acc, '2026-12-31');
  ok(b.cur === 'USD' && b.main.balance === 150 && b.foreign.length === 1 && b.foreign[0].cur === 'SYP' && b.foreign[0].balance === -80000, 'a pound payment against a dollar salary: its own balance, announced, never merged');

  /* حوافُّ */
  acc = A({ salary_start: '2026-12-12' }, { payouts: [P('2026-11-01', '2026-11-30', 9000, '2026-12-14'), P('2026-12-01', '2026-12-31', 1000, '2026-12-10')], deductions: [{ date: '2026-12-01', amount: 5, currency: 'SYP' }] });
  b = G.build(acc, '2026-12-31'); ok(b.main.paid === 1000 && b.main.deduct === 0 && b.before === 2, 'an earlier period and an earlier deduction stay out (and are counted as left out); an early payment for this period is in');
  acc = A({ salary_start: '2026-12-01' }, { payouts: [P('2027-01-01', '2027-01-31', 700, '2026-12-05')] });
  ok(bal(acc, '2026-12-05').paid === 700, 'money handed over today for next month counts today');
  acc = A({ salary_start: '2026-12-01' }, { payouts: [P('2026-12-01', '2026-12-31', 700, '2026-12-25')] });
  ok(bal(acc, '2026-12-23').paid === 0 && bal(acc, '2026-12-23', { byPeriod: true }).paid === 700, 'a payment dated later is not in yet — by period it is (its period has begun)');
  acc = A({ salary_start: '2026-12-01' }, { payouts: [P('2027-01-01', '2027-01-31', 700, '2026-12-05')] });
  ok(bal(acc, '2026-12-31', { byPeriod: true }).paid === 0 && bal(acc, '2027-01-31', { byPeriod: true }).paid === 700, 'by period: next month\'s advance leaves this month alone and comes off the next');
  acc = A({ salary_start: '2026-12-01' }, { payouts: [P('2026-12-01', '2026-12-31', 700, '2026-12-25')] });
  ok(bal(acc, '2026-12-31', { exclude: acc.payouts[0].id }).paid === 0, 'the payment being edited can be left out');
  acc = A({ salary_start: '2026-12-01' }, { payouts: [P('2026-12-01', '2026-12-31', 1000, '2026-12-05', { breakdown_salary: 600, breakdown_bonus: 400 })] });
  b = G.build(acc, '2026-12-31'); ok(b.main.paid === 600 && b.bonus.SYP === 400, 'a bonus is not taken off the salary');
  acc = A({ compensation_model: 'hybrid', salary_start: '2026-12-01' }, { payouts: [P('2026-12-01', '2026-12-31', 20000, '2026-12-31')] });
  ok(bal(acc, '2026-12-31').paid === 15000 && bal(acc, '2026-12-31').balance === 0, 'salary + percentage with no split: salary first, the rest is the share');
  acc = A({ is_active: false, monthly_salary: 9000, salary_start: '2026-11-01', salary_history: [{ from: '2026-11-01', amount: 9000, cur: 'SYP' }, { from: '2026-12-01', amount: 0, cur: 'SYP' }] }, { payouts: [P('2026-11-01', '2026-11-30', 5000, '2026-11-30')] });
  ok(bal(acc, '2026-12-31').balance === 4000, 'someone who left: earning stops, what is owed stays');
  ok(bal(A({ is_active: false }), '2026-12-31').earned === 0, '… and with no history at all an inactive employee earns nothing');
  acc = A({ compensation_model: 'percentage', monthly_salary: null, salary_start: '2026-11-01', salary_history: [{ from: '2026-11-01', amount: 9000, cur: 'SYP' }, { from: '2026-12-01', amount: 0, cur: 'SYP' }] }, { payouts: [P('2026-11-01', '2026-11-30', 9000, '2026-11-30'), P('2026-12-01', '2026-12-31', 4000, '2026-12-31')] });
  ok(bal(acc, '2026-12-31').balance === 0, 'moved to a percentage: the old month stays paid, new payments are his share');
  ok(G.redateLast([{ from: '2026-11-01', amount: 1, cur: 'SYP' }, { from: '2026-12-01', amount: 2, cur: 'SYP' }, { from: '2026-12-23', amount: 3, cur: 'SYP' }], '2026-11-15').map(x => x.from + x.amount).join() === '2026-11-011,2026-11-153', 're-dating the last raise replaces what comes after its new date');
  ok(G.redateLast([{ from: '2026-11-01', amount: 1, cur: 'SYP' }, { from: '2026-12-23', amount: 3, cur: 'SYP' }], '2026-11-01').length === 1, 're-dating to the start corrects the salary for the whole time');
  ok(G.cleanHistory('[{"from":"2026-02-31","amount":5},{"from":"2026-02-01","amount":-1},{"from":"2026-01-01","amount":7,"cur":"USD"}]').length === 1, 'broken history entries are dropped, not bent');

  /* (٣) الساذجة: يوماً بيوم */
  let seed = 20261223; const rnd = k => { seed = (seed * 1103515245 + 12345) & 0x7fffffff; return seed % k; };
  let bad = 0, locked = 0;
  for (let i = 0; i < 400; i++) {
    const start = G.addDays('2026-01-01', rnd(200)), upto = G.addDays(start, rnd(300)), cur = rnd(4) ? 'SYP' : 'USD', hist = [];
    if (rnd(2)) { let d = start; const k = 1 + rnd(4); for (let j = 0; j < k; j++) { hist.push({ from: d, amount: rnd(5) ? 100 + rnd(20000) : 0, cur: rnd(6) ? cur : 'USD' }); d = G.addDays(d, 1 + rnd(70)); } }
    const wd = rnd(3) ? WD : null, base = 100 + rnd(20000);
    const pays = [], leaves = [], deds = [];
    for (let j = rnd(9); j > 0; j--) { const s = G.addDays(start, rnd(300) - 20); pays.push(P(s, G.addDays(s, rnd(40)), 1 + rnd(9000), G.addDays(s, rnd(30) - 10), { currency: rnd(7) ? cur : 'USD' })); }
    let ld = start; for (let j = rnd(4); j > 0; j--) { ld = G.addDays(ld, 1 + rnd(50)); const e = G.addDays(ld, rnd(40)); leaves.push({ kind: ['absence', 'unpaid', 'paid', 'sick'][rnd(4)], date_from: ld, date_to: e }); ld = e; }
    for (let j = rnd(3); j > 0; j--) deds.push({ date: G.addDays(start, rnd(300) - 10), amount: 1 + rnd(500), currency: cur });
    const a = G.account(E({ salary_start: start, salary_history: hist, monthly_salary: base, salary_currency: cur }), { payouts: pays, leaves, deductions: deds, workDays: wd });
    const B = G.build(a, upto), want = { SYP: 0, USD: 0 };
    const at = d => { let e = hist[0]; if (!e) return { amount: base, cur }; hist.forEach(h => { if (h.from <= d) e = h; }); return e; };
    const dow = d => new Date(d + 'T00:00:00Z').getUTCDay(), works = d => !wd || wd.includes(dow(d));
    for (let d = start; d <= upto; d = G.addDays(d, 1)) {
      const s = at(d), y = +d.slice(0, 4), m = +d.slice(5, 7), dim = new Date(Date.UTC(y, m, 0)).getUTCDate();
      want[s.cur] += s.amount / dim;
      if (works(d) && leaves.some(l => (l.kind === 'absence' || l.kind === 'unpaid') && l.date_from <= d && d <= l.date_to)) {
        let w = 0, e = 0; for (let k = 1; k <= dim; k++) { const q = d.slice(0, 8) + String(k).padStart(2, '0'), t = at(q); if (q < start || t.cur !== s.cur) continue; e += t.amount / dim; if (works(q)) w += t.amount; }
        if (w > 0) want[s.cur] -= s.amount * e / w;
      }
    }
    pays.forEach(p => { if (p.paid_at.slice(0, 10) <= upto && p.period_end >= start) want[p.currency] -= p.amount; });
    deds.forEach(x => { if (x.date <= upto && x.date >= start) want[x.currency] -= x.amount; });
    ['SYP', 'USD'].forEach(c => {
      const got = B.books[c] ? B.books[c].balance : 0, tol = c === 'USD' ? 0.011 : 1.01;
      if (Math.abs(got - want[c]) > tol) bad++;
      const sum = B.rows.filter(r => r.cur === c).reduce((t, r) => t + r.amt, 0), last = B.rows.filter(r => r.cur === c).pop();
      if (Math.abs(sum - got) > 0.001 || (last && last.bal !== got)) locked++;
    });
  }
  ok(bad === 0, '400 random accounts match an independent day-by-day count — off: ' + bad);
  ok(locked === 0, '… and the statement lines add up to the balance exactly — off: ' + locked);

  /* النموذجُ بالتبويب */
  ctx.window.SyDentCurBag = { lblOf: c => c === 'USD' ? '$' : 'ل.س' };
  vm.runInContext(F['rpt-staff.js'], ctx);
  const M = ctx.window.SyRptStaff, D = { docs: { D2: 'د. ريم' }, leaves: { byEmp: {}, sched: {}, clinicDays: WD }, deds: [], payouts: [first, P('2026-12-01', '2026-12-31', 500, '2026-12-10', { employee_id: null, provider_id: 'D2' })],
    emps: [E({ id: 'o', role: 'owner' }), E({ name: 'علا<b>' }), E({ id: 'h', name: 'هبة', salary_start: null, created_at: '2026-12-10T10:00:00Z' }), E({ id: 'd', name: 'x', doctor_id: 'D2', role: 'doctor', provider_type: 'doctor', compensation_model: 'hybrid', salary_start: '2026-12-01' }),
      E({ id: 'q', name: 'نسبة', compensation_model: 'percentage', salary_start: null }), E({ id: 'z', name: 'غادر مسدَّد', is_active: false, salary_start: '2026-12-01', salary_history: [{ from: '2026-12-01', amount: 0, cur: 'SYP' }] })] };
  let m = M.model(D, '2026-12-23');
  ok(m.list.map(r => r.id).sort().join() === 'd,e,h', 'the list: salaried staff only — no owner, no percentage dentist, no one who left settled');
  const by = id => m.list.find(r => r.id === id);
  ok(by('h').now === null && by('h').suggest === '2026-12-10', 'no start yet: the card proposes the day she was added');
  ok(by('d').now.main.paid === 500 && by('d').name === 'د. ريم' && by('d').payTo === 'D2', 'a dentist on salary: his payments come by his dentist card');
  ok(m.sum.owe.SYP === 2406 + by('d').now.main.balance && m.sum.month.SYP === 3900, 'the totals are the sum of the cards');
  const html = M.render(m); ok(html.includes('علا&lt;b&gt;') && !html.includes('علا<b>'), 'names are escaped');
  const X = M.rows(m); ok(X.some(r => r[2] === 'الرصيد حتى اليوم — عليك للموظف' && r[5] === 2406), 'Excel carries the balance');

  /* التوصيل */
  const H = F['provider-reports.html'], iL = H.indexOf('staff-leaves.js?v='), iG = H.indexOf('staff-ledger.js?v='), iR = H.indexOf('rpt-staff.js?v=');
  ok(iL > 0 && iG > iL && iR > iG && H.split('rpt-staff.js?v=').length === 2, 'the page loads leaves → ledger → tab, once');
  ok(/if \(t === 'staff' && window\.SyDentLock && window\.SyDentLock\.isDoctor\(\)\) t = 'prov';/.test(H) && /isDoctor\(\)\) \{ var _stb = document\.getElementById\('rptTabStaff'\); if \(_stb\) _stb\.remove\(\); \}/.test(H), 'a dentist never gets the tab');
  ok(/if \(!allowed\(\)\) throw/.test(F['rpt-staff.js']) && /if \(rptTab === 'staff'\) return window\.SyRptStaff\.exportXlsx\(\);/.test(H), 'nothing is read for anyone but the owner and the accountant; Excel follows the tab');
  ok((F['scripts/cache-bust.sh'].match(/staff-ledger/g) || []).length === 3 && (F['scripts/cache-bust.sh'].match(/rpt-staff/g) || []).length === 3, 'both modules are in the three cache-bust lists');
  ok(!/\b(insert|update|delete|upsert)\(/.test(F['staff-ledger.js']), 'the ledger writes nothing');
  ok(/staff-ledger\.js\?v=/.test(F['employees.html']) && /redateLast\(r\.data\.salary_history, plan\.from\)/.test(F['employees.html']), 'the employee form re-dates from the stored history');
  ok(require('./audit-visible.js')(F, ...['salary_start', 'salary_from', 'pay_cycle', 'deduction_add', 'deduction_edit', 'deduction_delete'].map(k => 'employee.' + k)), 'the activity log knows the six new actions');

  /* (٤) ج2 — اقتراحُ الدفعة بصفحة المستحقات من الرصيد نفسه: الدالّتان الحيّتان من payouts.html */
  const PO = F['payouts.html'];
  const fn = name => { const i = PO.indexOf('\nfunction ' + name + '('); if (i < 0) throw new Error('missing ' + name); return PO.slice(i + 1, PO.indexOf('\n}\n', i) + 3); };
  const code = ['_rowCur', 'resolveSharePct', '_providerSalaryCur', '_salaryDueForPayout', '_payoutMatches', '_payoutPartsFor', '_salaryLedger', '_ledgerSplit', '_salaryOverpay', 'periodPreset', 'computeSuggestion', '_suggestionDetail'].map(fn).join('\n');
  const sug = (e, o, from, to, ex) => {
    o = o || {}; const em = E(e), b2 = { payouts: o.payouts || [], sessions: o.sessions || [], provAdjs: [], staffDeds: o.deds === undefined ? [] : o.deds, staffLeaves: o.leaves === undefined ? { ok: true, byEmp: {}, sched: {}, clinicDays: WD } : o.leaves,
      window: ctx.window, console, SyDentCurBag: { lblOf: c => c === 'USD' ? '$' : 'ل.س' }, _fmtAmt: v => String(v), todayISO: () => o.today || '2026-12-23',
      prov: { id: em.doctor_id || 'emp-e', employeeId: 'e', doctorId: em.doctor_id || null, _hasDoctorLink: !!em.doctor_id, _emp: em, compensation_model: em.compensation_model, monthly_salary: em.monthly_salary, salary_currency: em.salary_currency, share_percent: em.share_percent || 0 }, a: [from, to, ex || null] };
    vm.createContext(b2); vm.runInContext(code + '\nthis.r = computeSuggestion(prov, a[0], a[1], a[2]); this.t = r ? _suggestionDetail(r, "ل.س") : "";' + (o.draft ? '\nthis.over = _salaryOverpay(prov, a[0], a[1], draft, a[2]);' : ''), Object.assign(b2, { draft: o.draft || null }));
    return Object.assign({ text: String(b2.t), codes: b2.r.warnings.map(w => w.code).join() }, { salary: b2.r.salary, share: b2.r.share, total: b2.r.total, cur: b2.r.cur, arrears: b2.r.arrears, aSal: b2.r.arrearsSalary, aShr: b2.r.arrearsShare, m: b2.r.meta, over: b2.over, led: b2.r.meta.ledger });
  };
  const DE = (d, a) => ({ id: 'x' + d, employee_id: 'e', date: d, amount: a, currency: 'SYP', reason: 'late' });
  let q = sug({}, { payouts: [first] }, '2026-12-19', '2026-12-25');
  ok(q.total === 3374 && q.total === bal(A({}, { payouts: [first] }), '2026-12-25').balance, 'suggestion · the owner\'s second week: 3,374 (3,387 + 0 − the 13 paid over)');
  ok(sug({}, { payouts: [first] }, '2026-12-01', '2026-12-31').total === 6277, 'suggestion · December from 12/12: 6,277, not 11,600');
  ok(sug({}, { payouts: [first], deds: [DE('2026-12-23', 556)] }, '2026-12-01', '2026-12-31').total === 5721, 'suggestion · a deduction comes off: 5,721');
  ok(sug({}, { payouts: [first], deds: [Object.assign(DE('2026-12-23', 556), { employee_id: 'zz' })] }, '2026-12-01', '2026-12-31').total === 6277, 'suggestion · another employee\'s deduction does not');
  const adv = [P('2026-12-01', '2026-12-31', 20000, '2026-12-05')];
  ok(sug({ salary_start: '2026-12-01' }, { payouts: adv }, '2027-01-01', '2027-01-31').total === 10000 && sug({ salary_start: '2026-12-01' }, { payouts: adv }, '2026-12-01', '2026-12-31').total === 0, 'suggestion · 20,000 paid in December leaves 10,000 for January');
  const half = [P('2026-11-01', '2026-11-30', 7500, '2026-11-30')];
  q = sug({ salary_start: '2026-11-01' }, { payouts: half }, '2026-12-01', '2026-12-31');
  ok(q.total === 15000 && q.arrears === 7500, 'suggestion · December is December: the unpaid half of November is offered apart (15,000 + 7,500), never merged');
  const jan = [P('2027-01-01', '2027-01-31', 5000, '2026-12-22')];
  ok(sug({ salary_start: '2026-12-01' }, { payouts: jan }, '2026-12-01', '2026-12-31').total === 15000 && sug({ salary_start: '2026-12-01' }, { payouts: jan }, '2027-01-01', '2027-01-31').total === 10000 && sug({ salary_start: '2026-12-01' }, { payouts: jan }, '2027-01-01', '2027-01-31').arrears === 15000, 'suggestion · an advance written for January leaves December whole, and comes off January alone');
  const set = [P('2026-12-01', '2026-12-31', 15000, '2026-12-31')], raised = { salary_start: '2026-12-01', monthly_salary: 18000, salary_history: [{ from: '2026-12-01', amount: 15000, cur: 'SYP' }, { from: '2027-01-01', amount: 18000, cur: 'SYP' }] };
  ok(sug(raised, { payouts: set }, '2026-12-01', '2026-12-31').total === 0 && sug(raised, { payouts: set }, '2027-01-01', '2027-01-31').total === 18000, 'suggestion · a raise never reopens a settled month');
  const lv = { ok: true, byEmp: { e: [{ id: 'l', employee_id: 'e', kind: 'absence', date_from: '2026-12-21', date_to: '2026-12-22' }] }, sched: {}, clinicDays: WD };
  ok(sug({}, { payouts: [first], leaves: lv }, '2026-12-01', '2026-12-31').total === 5202, 'suggestion · two absent days are already off: 5,202');
  ok(sug({}, { payouts: [first] }, '2026-12-01', '2026-12-31', first.id).total === 9677, 'suggestion · the payment being edited is left out');
  q = sug({}, { payouts: [Object.assign({}, first, { currency: 'USD', amount: 50 })] }, '2026-12-01', '2026-12-31');
  ok(q.total === 9677 && q.codes === 'foreign_salary' && q.text.includes('50'), 'suggestion · dollars paid on a pound salary are announced, never swallowed');
  ok(sug({}, { deds: null }, '2026-12-01', '2026-12-31').codes === 'staff_extras_unavailable' && sug({}, { leaves: null }, '2026-12-01', '2026-12-31').codes === 'staff_extras_unavailable', 'suggestion · deductions or leaves that failed to load are announced');
  ok(sug({ salary_start: null }, { payouts: [first] }, '2026-12-01', '2026-12-31').total === 11600, 'suggestion · no salary start ⇒ exactly the old figure');
  q = sug({ doctor_id: 'D', compensation_model: 'hybrid', share_percent: 20, salary_start: '2026-12-01' }, { sessions: [{ provider_id: 'D', date: '2026-12-10', cost: 100000, currency: null }] }, '2026-12-01', '2026-12-31');
  ok(q.salary === 15000 && q.share === 20000 && q.total === 35000, 'suggestion · salary + share: the share is untouched');
  const hy = { doctor_id: 'D', compensation_model: 'hybrid', share_percent: 20, salary_start: '2026-12-12' }, hs = [{ provider_id: 'D', date: '2026-12-15', cost: 100000, currency: null }];
  const mix = [P('2026-12-01', '2026-12-31', 29677, '2026-12-31', { employee_id: null, provider_id: 'D' })];
  q = sug(hy, { sessions: hs, payouts: mix }, '2026-12-01', '2026-12-31'); ok(q.total === 0 && sug(hy, { sessions: hs }, '2026-12-01', '2026-12-31').total === 29677, 'suggestion · salary + share in one plain payment: split once, nothing owed twice');
  const old = [P('2026-11-01', '2026-11-30', 25000, '2026-11-30', { employee_id: null, provider_id: 'D' })];
  ok(sug(hy, { sessions: [{ provider_id: 'D', date: '2026-11-15', cost: 50000, currency: null }].concat(hs), payouts: old }, '2026-12-01', '2026-12-31').total === 29677, 'suggestion · a mixed payment from before the start keeps its old split');
  q = sug({ salary_start: '2026-12-01' }, { payouts: adv, deds: [DE('2026-12-23', 556)] }, '2026-12-01', '2026-12-31').text;
  ok(['راتب الفترة من 01/12/2026: 15000', 'دفعت عنها: 20000', 'خصومات: 556', 'مدفوع مقدّماً بعد نهاية هذه الفترة: 5556'].every(t => q.includes(t)), 'suggestion · every part is spelled out');
  /* مراجعةُ 23/12/2026: من ترك العمل · من تغيّرت عملتُه أو نموذجُه · المدفوع عن فترةٍ لاحقة · حتى اليوم */
  q = sug({}, { payouts: [first] }, '2026-12-01', '2026-12-31').text; ok(q.includes('المستحقّ حتى اليوم: 2406'), 'suggestion · to the end of the month also says what is due today, as the report does');
  ok(!sug({}, { payouts: [first], today: '2026-12-31' }, '2026-12-01', '2026-12-31').text.includes('حتى اليوم') && !sug({}, { payouts: [P('2026-12-12', '2026-12-31', 9000, '2026-12-12')] }, '2026-12-01', '2026-12-31').text.includes('حتى اليوم'), 'suggestion · … only while the period is still running and something is due');
  q = sug({ salary_start: '2026-12-01' }, { payouts: jan }, '2026-12-01', '2026-12-31').text; ok(q.includes('مدفوع عن فترة لاحقة ولم يُحسم هنا: 5000'), 'suggestion · an advance written for January is announced in December');
  const cc = { salary_start: '2026-12-01', monthly_salary: 150, salary_currency: 'USD', salary_history: [{ from: '2026-12-01', amount: 15000, cur: 'SYP' }, { from: '2027-01-01', amount: 150, cur: 'USD' }] };
  q = sug(cc, {}, '2026-12-01', '2026-12-31'); ok(q.total === 15000 && q.cur === 'SYP', 'suggestion · December before a move to dollars is still 15,000 pounds');
  q = sug(cc, {}, '2027-01-01', '2027-01-31'); ok(q.total === 150 && q.cur === 'USD' && q.codes === 'old_salary' && q.text.includes('15000'), 'suggestion · … and January says December is still owed in pounds');
  const pc = { doctor_id: 'D', compensation_model: 'percentage', share_percent: 20, salary_start: '2026-12-01', salary_history: [{ from: '2026-12-01', amount: 15000, cur: 'SYP' }, { from: '2026-12-16', amount: 0, cur: 'SYP' }] };
  q = sug(pc, {}, '2026-12-01', '2026-12-31'); ok(q.total === 0 && q.codes === 'old_salary' && q.text.includes('7258'), 'suggestion · moved to a percentage: what is left of the salary is announced');
  q = sug(pc, { sessions: hs, payouts: [P('2026-12-01', '2026-12-31', 27258, '2026-12-31', { employee_id: null, provider_id: 'D' })] }, '2026-12-01', '2026-12-31'); ok(q.total === 0 && q.codes === '', 'suggestion · … and one payment for both settles both, counted once');
  ok(/checked = !!\(_preP && _preP\.is_active === false\)/.test(fn('openModal')), 'the payment window opens on someone who left');
  /* (٥) 25/12/2026 — بلاغُ المالك: «عم حط الفترة الشهر القادم فقط، ليش الاقتراح عم يطلع كبير» ثم «هذا الأسبوع او هذا الشهر ويزبط التاريخ لحالو · الاسبوع من السبت للجمعة» */
  q = sug({}, { payouts: [first], today: '2026-12-24' }, '2027-01-01', '2027-01-31');
  ok(q.total === 15000 && q.arrears === 6277, 'the owner\'s report: January alone is 15,000 — the 6,277 left of December is a separate line (it used to say 21,277)');
  ok(q.text.includes('راتب الفترة من 01/01/2027: 15000') && !q.text.includes('24677') && !q.text.includes('دفعت عنها'), '… and the lines speak of January only');
  const janAll = P('2027-01-01', '2027-01-31', 21277, '2026-12-24'), janOnly = P('2027-01-01', '2027-01-31', 15000, '2026-12-24');
  q = sug({}, { payouts: [first, janAll] }, '2026-12-01', '2026-12-31');
  ok(q.total === 0 && q.arrears === 0 && q.led.laterCut === 6277 && q.text.includes('دُفع زيادةً عن فترة لاحقة: 6277') && !q.text.includes('ولم يُحسم هنا'), 'December paid inside January\'s payment is never suggested again (it used to offer 6,277 a second time)');
  q = sug({}, { payouts: [first, janOnly] }, '2026-12-01', '2026-12-31'); ok(q.total === 6277 && q.led.laterCut === 0, '… while a January paid exactly leaves December owed in full');
  q = sug({}, { payouts: [first, janOnly] }, '2027-01-01', '2027-01-31'); ok(q.total === 0 && q.arrears === 6277, '… and January, once paid, offers only what is left of December');
  q = sug({}, { payouts: [first, janAll] }, '2027-01-01', '2027-01-31'); ok(q.total === 0 && q.arrears === 0, 'paid with the old remainder: nothing more');
  ok(sug({}, { payouts: [first] }, '2026-12-01', '2026-12-31').text.includes('راتب الفترة من 12/12/2026: 9677') && sug({}, { payouts: [first] }, '2026-12-01', '2026-12-31').text.includes('دفعت عنها: 3400'), 'a period typed from 1/12 is named from the day the salary began');
  q = sug({}, { payouts: [first] }, '2026-12-12', '2026-12-18'); ok(q.total === 0 && q.led.balance === -13 && q.text.includes('مدفوع مقدّماً بعد نهاية هذه الفترة: 13'), 'her first week, paid 3,400 for 3,387: settled, 13 ahead');
  q = sug({}, { payouts: [first] }, '2026-12-19', '2026-12-25'); ok(q.total === 3374 && q.arrears === 0 && q.text.includes('راتب الفترة من 19/12/2026: 3387') && q.text.includes('− مدفوع مقدّماً من قبل: 13'), '… and the second week takes the 13 off: 3,387 − 13 = 3,374');
  q = sug({ salary_start: '2026-12-01' }, { payouts: adv }, '2027-01-01', '2027-01-31'); ok(q.total === 10000 && q.arrears === 0 && q.text.includes('− مدفوع مقدّماً من قبل: 5000'), 'an advance from before comes off the period, named');
  q = sug({ salary_start: '2026-11-01' }, { payouts: half, deds: [DE('2026-12-10', 1000), DE('2026-11-20', 300)] }, '2026-12-01', '2026-12-31');
  ok(q.total === 14000 && q.arrears === 7200 && q.text.includes('خصومات: 1000') && !q.text.includes('1300'), 'a deduction belongs to the period it is dated in');
  q = sug({ salary_start: '2026-11-01' }, { payouts: half, leaves: { ok: true, byEmp: { e: [{ id: 'l', employee_id: 'e', kind: 'absence', date_from: '2026-11-10', date_to: '2026-11-10' }, { id: 'm', employee_id: 'e', kind: 'absence', date_from: '2026-12-07', date_to: '2026-12-08' }] }, sched: {}, clinicDays: WD } }, '2026-12-01', '2026-12-31');
  ok(q.total === 15000 - 1111 && q.arrears === 7500 - Math.round(15000 / 26) && q.text.includes('غياب وإجازة غير مدفوعة: 1111'), '… and so does an absence');
  const dCase = { salary_start: '2026-12-01', monthly_salary: 150, salary_currency: 'USD', salary_history: [{ from: '2026-12-01', amount: 15000, cur: 'SYP' }, { from: '2027-01-01', amount: 150, cur: 'USD' }] };
  q = sug(dCase, {}, '2027-01-01', '2027-01-31'); ok(q.total === 150 && q.arrears === 0 && q.codes === 'old_salary', 'what is left in the old currency is a warning, never an amount to add in the new one');
  q = sug(raised, { payouts: half.map(x => Object.assign({}, x, { period_start: '2026-12-01', period_end: '2026-12-31' })) }, '2027-01-01', '2027-01-31'); ok(q.total === 18000 && q.arrears === 7500, 'a raise from January: January at the new salary, December\'s remainder at the old');
  q = sug(hy, { sessions: hs }, '2027-01-01', '2027-01-31'); ok(q.salary === 15000 && q.share === 0 && q.total === 15000 && q.aSal === 9677 && q.aShr === 20000 && q.arrears === 29677, 'salary + share: each is the period\'s own, and each old remainder is apart');
  { const wk = P('2027-01-01', '2027-01-07', 3387, '2027-01-07'), rest = P('2027-01-01', '2027-01-31', 11613, '2027-01-31');
    q = sug({}, { payouts: [first, wk, rest] }, '2026-12-01', '2026-12-31'); ok(q.total === 6277 && q.led.laterCut === 0, 'January paid as a week and then the rest of the month: December is still owed in full (the month was read as overpaying its first week)');
    q = sug({}, { payouts: [first, wk, Object.assign({}, rest, { amount: 11613 + 6277 })] }, '2026-12-01', '2026-12-31'); ok(q.total === 0 && q.led.laterCut === 6277, '… and settled once the rest of the month carried it');
    const D1 = { doctor_id: 'D', compensation_model: 'percentage', share_percent: 50, salary_start: null }, S1 = (d, c) => ({ provider_id: 'D', date: d, cost: c, currency: null }), Q1 = (f, t, a) => P(f, t, a, t, { employee_id: null, provider_id: 'D' });
    const ses = [S1('2026-11-10', 2000), S1('2026-12-05', 1000), S1('2026-12-20', 3000)];
    q = sug(D1, { sessions: ses }, '2026-12-01', '2026-12-31'); ok(q.total === 2000 && q.arrears === 1000 && q.aSal === 0 && !q.text.includes('سابق'), 'share · December is 2,000 and November\'s unpaid 1,000 is its own line (it used to say 3,000)');
    q = sug(D1, { sessions: ses, payouts: [Q1('2026-12-01', '2026-12-07', 500), Q1('2026-12-01', '2026-12-31', 1500)] }, '2026-11-01', '2026-11-30'); ok(q.total === 1000 && q.m.laterCut === 0, 'share · December paid in two overlapping payments leaves November owed');
    q = sug(D1, { sessions: ses.concat(S1('2027-01-10', 9000)), payouts: [Q1('2026-12-01', '2026-12-31', 3000)] }, '2026-11-01', '2026-11-30'); ok(q.total === 0 && q.arrears === 0 && q.m.laterCut === 1000, 'share · November paid with December is never offered again, whatever was earned since (new unpaid work used to bring it back)');
    q = sug(D1, { sessions: ses, payouts: [Q1('2026-12-01', '2026-12-07', 500)] }, '2026-12-01', '2026-12-31'); ok(q.total === 1500 && q.arrears === 1000 && q.text.includes('نسبة الفترة 2000 ل.س − مدفوع سابقاً 500'), 'share · what was paid for the period comes off the period, not off the old remainder');
    /* محاسبةٌ ساذجة مستقلة: من يتبع الاقتراح (مع الباقي أو بلاه) بأي ترتيب لا يدفع فوق ما كُسب، والأجزاءُ تقفل */
    let s6 = 11, over = 0, open = 0, sum = 0; const r6 = n => (s6 = (s6 * 48271) % 2147483647) % n;
    for (let i = 0; i < 150; i++) {
      const ss = [], pays = []; for (let k = 3 + r6(25); k > 0; k--) ss.push(S1(G.addDays('2026-11-28', r6(120)), 100 + r6(9000))); let mx = '';
      for (let k = 0; k < 7; k++) { let f, t; if (r6(5) < 3) { f = G.addDays('2026-11-28', 7 * r6(17)); t = G.addDays(f, 6); } else { const mth = ['2026-12', '2027-01', '2027-02', '2027-03'][r6(4)]; f = mth + '-01'; t = G.monthEnd(f); }
        const g = sug(D1, { sessions: ss, payouts: pays }, f, t), e = ss.filter(x => x.date <= t).reduce((a, x) => a + x.cost / 2, 0) - pays.filter(x => x.period_start <= t).reduce((a, x) => a + x.amount, 0);
        if (Math.abs(g.share + g.arrears + g.m.laterCut - Math.max(0, e)) > 1) sum++;
        const a = g.share + (r6(5) < 2 ? g.arrears : 0); if (a > 0) pays.push(Q1(f, t, a)); if (t > mx) mx = t; }
      const left = ss.filter(x => x.date <= mx).reduce((a, x) => a + x.cost / 2, 0) - pays.reduce((a, x) => a + x.amount, 0); if (left < -1) over++;
      const g2 = sug(D1, { sessions: ss, payouts: pays }, '2026-11-01', mx); if (Math.abs(g2.share + g2.arrears - Math.max(0, left)) > 1) open++; }
    ok(over === 0, 'share · 150 random runs of weeks and months in any order never pay past what was earned');
    ok(sum === 0 && open === 0, '… the period, the old remainder and the later cut always add up, and one last payment settles exactly what is left'); }
  q = sug({ salary_start: null }, { payouts: [first] }, '2027-01-01', '2027-01-31'); ok(q.total === 15000 && q.arrears === 0 && q.led === null, 'no salary start: no remainder is invented');
  q = sug({}, { payouts: [first] }, '2026-11-01', '2026-11-30'); ok(q.total === 0 && q.arrears === 0, 'a period before the salary began owes nothing');
  q = sug({}, { payouts: [first, janAll] }, '2026-12-01', '2026-12-31', janAll.id); ok(q.total === 6277, 'the payment being edited does not cap the suggestion');
  /* من يتبع الاقتراح (مع الباقي أو بلاه) بأي ترتيبٍ للفترات لا يدفع فوق المستحق — والقديمُ (الرصيدُ كلُّه) يفعل */
  { let s5 = 5, over = 0, short = 0; const r5 = n => (s5 = (s5 * 48271) % 2147483647) % n;
    for (let i = 0; i < 60; i++) {
      const em = { salary_start: '2026-12-12' }, pays = [], deds = r5(3) ? [] : [DE(G.addDays('2026-12-20', r5(60)), 100 + r5(2000))]; let mx = '';
      for (let k = 0; k < 6; k++) {
        let f, t; if (r5(5) < 3) { f = G.addDays('2026-12-12', 7 * r5(14)); t = G.addDays(f, 6); } else { const mth = ['2026-12', '2027-01', '2027-02', '2027-03'][r5(4)]; f = mth === '2026-12' ? '2026-12-12' : mth + '-01'; t = G.monthEnd(mth + '-01'); }
        const g = sug(em, { payouts: pays, deds }, f, t), a = g.salary + (r5(5) < 2 ? g.arrears : 0);
        if (a > 0) pays.push(P(f, t, a, f, { id: 'r' + i + '-' + k }));
        if (t > mx) mx = t;
      }
      const end = bal(A(em, { payouts: pays, deductions: deds }), mx, { byPeriod: true }).balance;
      if (end < 0) over++;
      const g2 = sug(em, { payouts: pays, deds }, '2026-12-12', mx); if (g2.salary + g2.arrears !== Math.max(0, end)) short++;
    }
    ok(over === 0, '60 random runs of weeks and months in any order: following the suggestion never pays past what was earned');
    ok(short === 0, '… and one last payment over the whole span settles exactly what is left'); }
  { let cur = '2026-12-19'; const pays = [first];   // دفعٌ أسبوعي متواصل يقفل على صفر
    while (cur < '2027-03-31') { const e2 = G.addDays(cur, 6), g = sug({}, { payouts: pays }, cur, e2); if (g.total > 0) pays.push(P(cur, e2, g.total, cur, { id: 'w' + cur })); cur = G.addDays(cur, 7); }
    ok(bal(A({}, { payouts: pays }), '2027-04-02', { byPeriod: true }).balance === 0 && pays.length === 16, 'paid week by week to 2/4/2027: the balance closes on zero'); }
  /* الأزرار: الأسبوعُ من السبت إلى الجمعة */
  const pp = (k, t, pr) => { const c = { r: null, k, t, pr }; vm.createContext(c); vm.runInContext(fn('periodPreset') + '\nr = periodPreset(k, t, pr); r = r ? r.from + ' + "'~'" + ' + r.to : null;', c); return c.r; };
  const SAL = { compensation_model: 'salary', _emp: { salary_start: '2026-12-12' } }, PCT = { compensation_model: 'percentage' }, HYB = { compensation_model: 'hybrid', _emp: { salary_start: '2026-11-03' } };
  ok(pp('week', '2026-12-24', SAL) === '2026-12-19~2026-12-25' && pp('lastweek', '2026-12-24', SAL) === '2026-12-12~2026-12-18', 'this week on Thursday 24/12 is Saturday 19 → Friday 25; last week 12 → 18');
  ok(pp('week', '2026-12-19', SAL) === '2026-12-19~2026-12-25' && pp('week', '2026-12-25', SAL) === '2026-12-19~2026-12-25' && pp('week', '2026-12-26', SAL) === '2026-12-26~2027-01-01', 'Saturday opens the week and Friday closes it — also across the year');
  ok(pp('month', '2026-12-24', SAL) === '2026-12-12~2026-12-31' && pp('week', '2026-12-13', SAL) === '2026-12-12~2026-12-18' && pp('lastmonth', '2026-12-24', SAL) === '2026-11-01~2026-11-30', 'a salaried period never begins before the salary did — unless it lies wholly before it');
  ok(pp('month', '2027-02-10', SAL) === '2027-02-01~2027-02-28' && pp('month', '2028-02-10', SAL) === '2028-02-01~2028-02-29' && pp('lastmonth', '2027-01-05', SAL) === '2026-12-12~2026-12-31' && pp('lastmonth', '2027-03-31', SAL) === '2027-02-01~2027-02-28', 'months end on their own last day; last month from 31 March is February');
  ok(pp('week', '2026-12-24', PCT) === '2026-12-19~2026-12-24' && pp('month', '2026-12-24', PCT) === '2026-12-01~2026-12-24' && pp('lastweek', '2026-12-24', PCT) === '2026-12-12~2026-12-18' && pp('lastmonth', '2026-12-24', PCT) === '2026-11-01~2026-11-30' && pp('week', '2026-12-24', null) === '2026-12-19~2026-12-24', 'a share is paid on work done: the running week and month stop at today');
  ok(pp('month', '2026-12-24', HYB) === '2026-12-01~2026-12-31' && pp('month', '2026-11-20', HYB) === '2026-11-03~2026-11-30' && pp('x', '2026-12-24', SAL) === null && pp('week', '', SAL) === null, 'salary + share follows the salary; an unknown button or day gives nothing');
  for (const k of ['week', 'lastweek']) for (let i = 0; i < 400; i += 7) { const t = G.addDays('2026-06-01', i + (k === 'week' ? 3 : 0)), r = pp(k, t, { compensation_model: 'salary' }).split('~'); if (new Date(r[0] + 'T12:00:00Z').getUTCDay() !== 6 || G.addDays(r[0], 6) !== r[1] || (k === 'week' ? (t < r[0] || t > r[1]) : G.addDays(r[1], 7) < t || r[1] >= t)) ok(false, 'week shape ' + k + ' ' + t); }
  ok(sug({}, { payouts: [first] }, ...pp('week', '2026-12-24', SAL).split('~')).total === 3374 && sug({}, { payouts: [first] }, ...pp('month', '2026-12-24', SAL).split('~')).total === 6277, 'the two buttons on the owner\'s case: 3,374 this week, 6,277 this month');
  /* الزيادة تُسأل قبل الحفظ */
  const dr2 = (f, t, amt, o) => Object.assign({ id: '__draft', employee_id: 'e', provider_id: null, period_start: f, period_end: t, amount: amt, currency: 'SYP', breakdown_salary: 0, breakdown_share: 0, breakdown_bonus: 0 }, o);
  ok(sug({}, { payouts: [first], draft: dr2('2026-12-19', '2026-12-25', 3374) }, '2026-12-19', '2026-12-25').over === 0 && sug({}, { payouts: [first], draft: dr2('2026-12-19', '2026-12-25', 3400) }, '2026-12-19', '2026-12-25').over === 26, 'saving the suggestion asks nothing; 3,400 for a week that owes 3,374 is 26 over');
  ok(sug({}, { payouts: [first], draft: dr2('2027-01-01', '2027-01-31', 21277) }, '2027-01-01', '2027-01-31').over === 0 && sug({}, { payouts: [first], draft: dr2('2027-01-01', '2027-01-31', 21278) }, '2027-01-01', '2027-01-31').over === 1, 'the period with its old remainder is not «over»; one pound more is');
  ok(sug({}, { payouts: [first], draft: dr2('2026-12-19', '2026-12-25', 5374, { breakdown_salary: 3374, breakdown_bonus: 2000 }) }, '2026-12-19', '2026-12-25').over === 0, 'a bonus is not salary paid over');
  ok(sug({}, { payouts: [first], draft: dr2('2026-12-12', '2026-12-18', 3400) }, '2026-12-12', '2026-12-18', first.id).over === 13 && sug({}, { payouts: [first, janAll], draft: dr2('2026-12-19', '2026-12-31', 6277) }, '2026-12-19', '2026-12-31').over === 6277, 'editing a payment is measured without itself; paying December again after it went with January is all over');
  ok(sug({}, { payouts: [first], draft: dr2('2026-12-19', '2026-12-25', 90, { currency: 'USD' }) }, '2026-12-19', '2026-12-25').over === 0 && sug({ salary_start: null }, { payouts: [first], draft: dr2('2026-12-19', '2026-12-25', 99999) }, '2026-12-19', '2026-12-25').over === 0, 'another currency or no salary account: nothing to measure against, nothing asked');
  ok(/if \(_over > 0\) \{\s+_savePayoutAsking = true;[\s\S]{0,400}await SyDialog\.confirm\([\s\S]{0,400}if \(!_go\) return;\s+\}\s+\/\/ Critical section guard\s+if \(_savePayoutInFlight\) return;/.test(PO), 'the save asks before it writes, and a refusal writes nothing');
  ok(/id="hintArrears" onclick="applyArrears\(\)"/.test(PO) && /el\.dataset\.amount = String\(sug\.arrears\);/.test(fn('_renderArrears')) && /if \(addShr > 0\) \$\('fldShare'\)\.value  = R\(\(Number\(\$\('fldShare'\)\.value\) \|\| 0\) \+ addShr\);/.test(fn('applyArrears')) && /if \(el\.dataset\.applied === '1'\)/.test(fn('applyArrears')) && /if \(addSal > 0\) \$\('fldSalary'\)\.value = R\(\(Number\(\$\('fldSalary'\)\.value\) \|\| 0\) \+ addSal\);/.test(fn('applyArrears')), 'the old remainder is its own line, added once, each part under its own item');
  ok(['week', 'lastweek', 'month', 'lastmonth'].every(k => PO.includes('data-preset="' + k + '" onclick="setPeriodPreset(\'' + k + '\')"')) && /_periodPreset = ''; _syncPeriodChips\(\);\s+updateSuggestion\(\);/.test(fn('onPeriodChange')) && /if \(_periodPreset && !\$\('editingId'\)\.value\) \{\s+if \(!_presetPicked\) \{ _periodPreset = _cyclePreset\(_p\); _syncPeriodChips\(\); \}\s+_applyPeriodPreset\(_p\);/.test(fn('onProviderChange')), 'four buttons; a date typed by hand lets go of the button, another employee recomputes it');

  /* قسمةٌ واحدة بالصفحتين: حصّةُ الدفعة بتبويب الأطباء = حصّتُها بصفحة المستحقات، وراتبُها + حصّتُها = مبلغُها */
  const HP = F['provider-reports.html'], hf = n => { const i = HP.indexOf('\nfunction ' + n + '('); return HP.slice(i + 1, HP.indexOf('\n}\n', i) + 3); };
  const shareOf = (em, po) => { const c = { window: ctx.window, doctors: [Object.assign({}, em, { id: 'D' })], _rowCur: x => x.currency === 'USD' ? 'USD' : 'SYP', staffAccs: em.salary_start ? { D: G.account(em) } : {}, po }; vm.createContext(c); return vm.runInContext(hf('_payoutShareOf') + '\n_payoutShareOf(po)', c); };
  ok(shareOf(E(hy), mix[0]) === 20000 && shareOf(E(hy), old[0]) === 10000 && shareOf(E(Object.assign({}, hy, { salary_start: null })), mix[0]) === 14677, 'the dentists tab splits a mixed payment exactly as the payouts page');
  let sd2 = 7; const rn2 = n => (sd2 = (sd2 * 48271) % 2147483647) % n, dy2 = n => G.addDays('2026-10-01', n);
  let okA = true, okB = true;
  for (let i = 0; i < 300; i++) {
    const hyb = i % 2 === 1, em = { salary_start: dy2(rn2(60)), monthly_salary: 1000 + rn2(30000), compensation_model: hyb ? 'hybrid' : 'salary', share_percent: 0, doctor_id: hyb ? 'D' : null };
    const pays = [], deds = [];
    for (let j = rn2(6); j > 0; j--) { const s = rn2(88), z = Math.min(91, s + rn2(20)); pays.push(P(dy2(s), dy2(z), 1 + rn2(12000), dy2(Math.min(91, s + rn2(6))), { id: 'q' + i + '-' + j, employee_id: hyb ? null : 'e', provider_id: hyb ? 'D' : null })); }
    for (let j = rn2(3); j > 0; j--) deds.push(DE(dy2(rn2(91)), 1 + rn2(3000)));
    const lvs = { ok: true, byEmp: { e: rn2(2) ? [{ id: 'l', employee_id: 'e', kind: 'absence', date_from: dy2(40), date_to: dy2(40 + rn2(9)) }] : [] }, sched: {}, clinicDays: WD };
    const acc = G.account(E(em), { payouts: pays, deductions: deds, leaves: lvs.byEmp.e, workDays: WD });
    const sA = sug(em, { payouts: pays, deds, leaves: lvs }, '2026-12-01', '2026-12-31'), owedA = Math.max(0, bal(acc, '2026-12-31', { byPeriod: true }).balance);
    if (sA.salary + sA.arrears > owedA || (sA.salary + sA.arrears !== owedA && !(sA.led.laterCut > 0)) || sA.salary + sA.arrears + sA.led.laterCut !== owedA) okA = false;
    if (hyb) pays.forEach(po => { if (po.period_end >= acc.start && Math.abs(G.parts(acc, po).salary + shareOf(E(em), po) - po.amount) > 0.001) okB = false; });
  }
  ok(okA, '300 random accounts: the period and what was left before it add up to the balance at the end of the period — less only what a later period was overpaid');
  ok(okB, '… and no part of a payment is lost or counted twice between the two tabs');
  ok(/if \(_payoutIsHybrid\(provId\)\) payload\.breakdown_share = amount;/.test(HP) && /await _sa;/.test(HP), 'the dentists tab records its payment as production share, and reads the salary accounts first');
  ok(/\.select\('id'\);\s*if \(q\.error\) throw q\.error;\s*if \(!q\.data \|\| !q\.data\.length\) throw/.test(F['rpt-staff.js']) && /'pageshow'/.test(F['rpt-staff.js']), 'a delete that removed nothing is not «deleted», and the back button shows no old balance');
  const gone = M.render(M.model(Object.assign({}, D, { emps: [E({ is_active: false, salary_history: [{ from: '2026-12-12', amount: 15000, cur: 'SYP' }, { from: '2026-12-21', amount: 0, cur: 'SYP' }] })] , payouts: [] }), '2026-12-23'));
  const goneAdv = M.render(M.model(Object.assign({}, D, { emps: [E({ is_active: false, salary_history: [{ from: '2026-12-12', amount: 15000, cur: 'SYP' }, { from: '2026-12-21', amount: 0, cur: 'SYP' }] })] , payouts: [P('2026-12-12', '2026-12-31', 9000, '2026-12-12')] }), '2026-12-23'));
  ok(/staffPay\(/.test(gone) && !/staffPay\(/.test(goneAdv), 'someone who left and is still owed can be paid; one who was overpaid has no pay button');
  ok(/if \(inLedger\) \{/.test(fn('updateLeaveHint')) && /_salaryLedger\(provider/.test(fn('updateLeaveHint')), 'the one-tap absence deduction is off when the ledger already took it');
  ok(/loadLeaves\(\),\s*loadStaffDeds\(\)/.test(PO) && /salary_start, salary_history, pay_cycle/.test(fn('_salaryLedger') + PO.slice(PO.indexOf('async function loadDoctors('), PO.indexOf('async function loadDoctors(') + 3000)) && PO.indexOf('staff-ledger.js?v=') > PO.indexOf('staff-leaves.js?v='), 'the payouts page loads the start, the history, the deductions and the module');

  /* (٦) 26/12/2026 — «عم قسم راتب السكرتيرة على اسابيع … بدي اقدر اعطي شهري او اسبوعي من غير مشاكل»: الفترات */
  const second = P('2026-12-19', '2026-12-25', 3400, '2026-12-25'), own = A({}, { payouts: [first, second] }), T6 = '2026-12-26';
  const line = p => [p.from, p.to, p.state, p.main.open, p.main.earned, p.main.paid, p.main.close, p.main.due].join(' ');
  let wk6 = G.periods(own, 'week', T6), mo6 = G.periods(own, 'month', T6);
  ok(wk6.map(line).join('|') === '2026-12-12 2026-12-18 past 0 3387 3400 -13 0|2026-12-19 2026-12-25 past -13 3387 3400 -26 0|2026-12-26 2027-01-01 now -26 3387 0 3361 3361', 'periods · the owner by weeks: two settled weeks, and 3,361 to the end of the third');
  ok(mo6.map(line).join('|') === '2026-12-12 2026-12-31 now 0 9677 6800 2877 2877', 'periods · … and by month: 9,677 for the twenty days, 6,800 paid, 2,877 left — the same account');
  ok(wk6[2].rows.map(r => r.from + r.to + r.amt).join() === '2026-12-262026-12-312903,2027-01-012027-01-01484', 'periods · a week across two months: each day at its own month');
  ok(G.periods(A({ salary_start: '2027-02-01', salary_history: [] }), 'week', '2027-02-10')[1].main.earned === 3750 && G.periods(A({ salary_start: '2027-04-01' }), 'week', '2027-04-12')[1].main.earned === 3500, 'periods · a February week is 3,750 and an April week 3,500');
  ok(G.account(E({})).cycle === 'month' && G.account(E({ pay_cycle: 'week' })).cycle === 'week' && G.account(E({ pay_cycle: 'x' })).cycle === 'month', 'periods · nobody becomes weekly by himself');
  ok(G.periods(A({ salary_start: null }), 'week', T6) === null && G.periods(A({ salary_start: '2027-01-10' }), 'week', T6).length === 1, 'periods · no start, no periods; a start in the future shows its first one');
  { let off = 0; for (let i = 0; i < 800; i++) { const d = G.addDays('2026-06-01', i); for (const c of ['week', 'month']) { const q6 = G.periodOf(c, d), z = pp(c, d, { compensation_model: 'salary' }); if (q6.from + '~' + q6.to !== z) off++; } } ok(off === 0, 'periods · the report\'s week and month are the payment window\'s, on 800 days — off: ' + off); }
  { // تبديلٌ بمنتصف الطريق: أسبوعان ثم باقي الشهر دفعةً واحدة، ثم أسابيع
    const rest6 = P('2026-12-12', '2026-12-31', 2877, '2026-12-28'), j1 = P('2027-01-02', '2027-01-08', 3387, '2027-01-08');
    const a6 = A({}, { payouts: [first, second, rest6, j1] });
    ok(G.periods(a6, 'week', '2027-01-08').map(p => p.main.due).join() === '0,0,484,0' && G.periods(a6, 'month', '2027-01-08').map(p => p.main.due).join() === '0,11613', 'periods · two weeks, then the rest of the month at once, then weeks again: only 1/1 is unpaid (484), and no month is paid twice'); }
  { const early = A({}, { payouts: [first, P('2027-01-01', '2027-01-31', 21277, '2026-12-24')] }), pm = G.periods(early, 'month', T6);
    ok(pm.length === 2 && pm[0].main.close === 6277 && pm[0].main.due === 0 && pm[1].state === 'next' && pm[1].main.close === 0, 'periods · December paid inside January\'s payment is not «unpaid»'); }
  { const jan6 = A({}, { payouts: [first, P('2027-01-01', '2027-01-31', 15000, '2026-12-24')] }), pm = G.periods(jan6, 'month', T6); ok(pm[0].main.due === 6277 && pm[1].main.due === 0, 'periods · … while an exact January leaves December\'s 6,277 unpaid'); }
  { let s7 = 26, open = 0, clo = 0, due = 0, rowsOff = 0, sg = 0, tot = 0, cnt = 0; const r7 = n => (s7 = (s7 * 48271) % 2147483647) % n;
    for (let i = 0; i < 160; i++) {
      const st = G.addDays('2026-09-01', r7(90)), td = G.addDays(st, r7(160)), usd = r7(5) === 0, cur = usd ? 'USD' : 'SYP', hist = [], pays = [], lvs = [], dd = [];
      if (r7(2)) { let d = st; for (let k = 1 + r7(3); k > 0; k--) { hist.push({ from: d, amount: r7(6) ? 200 + r7(20000) : 0, cur: r7(8) ? cur : 'USD' }); d = G.addDays(d, 5 + r7(50)); } }
      for (let k = r7(12); k > 0; k--) { const a = G.addDays(st, r7(170) - 10), wkly = r7(2); pays.push(P(a, G.addDays(a, wkly ? 6 : r7(31)), 1 + r7(6000), G.addDays(a, r7(12) - 3), { id: 'z' + i + '-' + k, currency: r7(9) ? cur : 'USD' })); }
      let ld = st; for (let k = r7(4); k > 0; k--) { ld = G.addDays(ld, 1 + r7(40)); const e = G.addDays(ld, r7(20)); lvs.push({ id: 'l' + k, employee_id: 'e', kind: ['absence', 'unpaid', 'sick'][r7(3)], date_from: ld, date_to: e }); ld = e; }
      for (let k = r7(4); k > 0; k--) dd.push(Object.assign(DE(G.addDays(st, r7(160)), 1 + r7(4000)), { currency: cur }));
      const em = { salary_start: st, salary_history: hist, monthly_salary: 200 + r7(20000), salary_currency: cur }, a7 = G.account(E(em), { payouts: pays, leaves: lvs, deductions: dd, workDays: r7(3) ? WD : null }), paid = {};
      for (const cy of ['week', 'month']) {
        const L7 = G.periods(a7, cy, td), last7 = {}; cnt += L7.length;
        L7.forEach(p => { const B7 = G.build(a7, p.to, { byPeriod: true });
          Object.keys(p.books).forEach(c => { const b7 = p.books[c], tol = c === 'USD' ? 0.0101 : 1.001;
            if (Math.abs(b7.open - (last7[c] || 0)) > 1e-6) open++;
            if (Math.abs(b7.open + b7.earned - b7.absence - b7.deduct - b7.paid - b7.close) > 1e-6 || Math.abs((B7.books[c] ? B7.books[c].balance : 0) - b7.close) > tol) clo++;
            const rs = p.rows.filter(r => r.cur === c), sm = rs.reduce((t, r) => t + r.amt, 0); if (Math.abs(b7.open + sm - b7.close) > 1e-6 || (rs.length && Math.abs(rs[rs.length - 1].bal - b7.close) > 1e-6)) rowsOff++;
            last7[c] = b7.close; }); });
        Object.keys(last7).forEach(c => { const sm = L7.reduce((t, p) => t + (p.books[c] ? p.books[c].due : 0), 0); if (Math.abs(sm - Math.max(0, last7[c])) > 0.02) due++; paid[cy + c] = L7.reduce((t, p) => t + (p.books[c] ? p.books[c].paid : 0), 0); });
        /* الفترةُ المعروضة = بنودُ اقتراح الدفعة عنها */
        const n7 = L7.filter(p => p.state === 'now')[0]; if (n7 && a7.workDays) { const q7 = sug(em, { payouts: pays, deds: dd, leaves: { ok: true, byEmp: { e: lvs }, sched: {}, clinicDays: WD }, today: td }, n7.from, n7.to), l7 = q7.led, b7 = n7.main;
          if (l7 && q7.cur === n7.cur && [[l7.prior, b7.open], [l7.earned, b7.earned], [l7.absence, b7.absence], [l7.deduct, b7.deduct], [l7.paid, b7.paid]].some(x => Math.abs(x[0] - x[1]) > (n7.cur === 'USD' ? 0.0101 : 1.001))) sg++; }
      }
      ['SYP', 'USD'].forEach(c => { if (Math.abs((paid['week' + c] || 0) - (paid['month' + c] || 0)) > 0.001) tot++; });
    }
    ok(cnt > 1500 && open === 0 && rowsOff === 0, 'periods · 160 random accounts both ways: each period opens where the last one closed, and its lines add up exactly — off: ' + [open, rowsOff]);
    ok(clo === 0, 'periods · … closing on the ledger\'s own balance at every period end — off: ' + clo);
    ok(due === 0, 'periods · … what is unpaid across all periods is the balance, never more — off: ' + due);
    ok(tot === 0, 'periods · … and no payment is lost or counted twice by weeks or by months — off: ' + tot);
    ok(sg === 0, 'periods · … and the card\'s lines are the payment window\'s lines — off: ' + sg); }
  /* البطاقة */
  const D6 = o => Object.assign({}, D, { emps: [E(Object.assign({ name: 'علا', pay_cycle: 'week' }, o))], payouts: [first, second] }), txt = h => h.replace(/<svg[\s\S]*?<\/svg>/g, '').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ');
  let m6 = M.model(D6(), T6), h6 = txt(M.render(m6));
  ok(['عليك حتى اليوم 458', 'راتب الأسبوع (7 أيام) 3,387', 'مدفوع مقدّماً من قبل −26', 'الباقي لآخر الأسبوع جارية 3,361', 'منه مستحقّ حتى اليوم: 458', 'راتب الشهر (20 يوم من 31) 9,677', 'الباقي لآخر الشهر 2,877', 'استحقّ 7,258'].every(t => h6.includes(t)), 'card · weekly: the week\'s own equation, what is due today inside it, and the month still in sight');
  const mm6 = M.model(D6({ pay_cycle: 'month' }), T6), hm6 = txt(M.render(mm6));
  ok(['عليك حتى اليوم 458', 'راتب الشهر (20 يوم من 31) 9,677', 'دفعت عن هذا الشهر −6,800', 'الباقي لآخر الشهر جارية 2,877'].every(t => hm6.includes(t)) && JSON.stringify(mm6.sum) === JSON.stringify(m6.sum), 'card · monthly: the same balance and totals, by the month');
  const hd = txt(M.render(M.model(Object.assign(D6({ pay_cycle: 'month' }), { payouts: [], deds: [DE('2026-12-20', 9000)] }), T6))); ok(hd.includes('لك عند الموظف حتى اليوم') && !hd.includes('لك (مقدّم)') && hd.includes('خصومات −9,000'), 'card · a deduction bigger than what was earned is owed, not «paid ahead»');
  /* مراجعةُ 26/12: ستُّ صياغاتٍ كانت مضلِّلة والأرقامُ صحيحة */
  const V6 = (o, pays, day, from, x) => { M._s.view = from ? { e: from } : {}; const h = txt(M.render(M.model(Object.assign(D6(o), { payouts: pays }, x), day))); M._s.view = {}; return h.slice(h.indexOf('علا')); };
  const whole = [P('2026-12-12', '2026-12-31', 9677, '2026-12-31'), P('2027-01-01', '2027-01-31', 15000, '2027-01-05')];
  { const h = V6({}, whole, '2027-01-20', '2026-12-26'); ok(h.includes('دفعت عن 01/01 ← 31/01 −15,000') && !h.includes('دفعت عن هذا الأسبوع') && h.includes('مدفوع عن الأيام التي بعده مسدَّدة 14,516'), 'wording · a whole month shown by weeks says which dates it was paid for'); }
  { const h = V6({}, whole, '2027-01-20'); ok(h.includes('مدفوع عن الأيام التي بعده مسدَّدة 4,355') && !h.includes('زيادة') && !h.includes('تُحسم من الرواتب'), 'wording · … and a week inside it is not «extra»'); }
  { const h = V6({ pay_cycle: 'month' }, [first, second, P('2026-12-26', '2027-01-01', 3361, '2026-12-28')], '2026-12-28'); ok(h.includes('دفعت (منها دفعة تمتد لما بعده) −10,161') && h.includes('مدفوع عن أيام من الشهر التالي مسدَّدة 484'), 'wording · a week across the month end: 484 is 1/1, not an overpayment'); }
  { const h = V6({ pay_cycle: 'month' }, [P('2026-12-12', '2026-12-31', 12000, '2026-12-20')], T6); ok(h.includes('زيادة تُحسم مما بعده') && h.includes('تُحسم من الرواتب القادمة وحدها') && !h.includes('أيام من الشهر'), 'wording · a real overpayment still reads as extra'); }
  { const h = V6({ salary_start: '2027-01-10' }, [], T6); ok(h.includes('يبدأ الحساب في 10/01/2027') && h.includes('لم تبدأ بعد') && !/مقدّماً|مسدَّد|عودة للفترة|منذ البداية/.test(h), 'wording · a salary that starts later is neither settled nor paid ahead'); }
  { const far = [first, second, P('2027-02-01', '2027-02-28', 5000, '2026-12-26')], a = V6({}, far, T6, '2027-01-02'), c = V6({}, far, T6, '2027-01-30'), d = V6({}, far, T6, '2027-02-06');
    ok(a.includes('لم تبدأ بعد') && !a.includes('مدفوعة مقدّماً') && c.includes('مدفوعة مقدّماً') && d.includes('مدفوعة جزئياً مقدّماً'), 'wording · with an advance for February, only the weeks it covers are «paid in advance»'); }
  { const h = V6({ monthly_salary: 150, salary_currency: 'USD', salary_history: [{ from: '2026-12-12', amount: 15000, cur: 'SYP' }, { from: '2027-01-01', amount: 150, cur: 'USD' }] }, [], T6);
    ok(/وبعملة أخرى \(\s*ل\.س\s*\): راتب 2,903 باقٍ من قبل 6,774 الباقي 9,677/.test(h) && h.includes('4.84'), 'wording · the week the salary moved to dollars shows both currencies'); }
  /* 27/12/2026: «شلون باقي لاخر الاسبوع 3361 وتحت لاخر الشهر 2877» — أسبوعٌ بين شهرين يفصل راتبَه */
  { const two = [first, second], SPL = 'راتب الأسبوع بين شهرين:', h = V6({}, two, '2026-12-27');
    ok(h.includes(SPL + ' شهر 12/2026 (6 أيام) 2,903 شهر 01/2027 (يوم 01/01) 484') && /جارية 3,361 ل\.س منه مستحقّ حتى اليوم: 942/.test(h) && h.includes('جارية 3,361') && h.includes('الباقي لآخر الشهر 2,877') && 3361 - 2877 === 484, 'split · the owner\'s question: 3,361 − 2,877 = 484, the salary of 1 January, said on the card');
    ok(!V6({}, two, '2026-12-27', '2026-12-19').includes(SPL) && !V6({ pay_cycle: 'month' }, two, '2026-12-27').includes(SPL), 'split · a week inside one month, or a monthly cycle, says nothing');
    ok(V6({}, two, '2027-02-01').includes(SPL + ' شهر 01/2027 (يومان) 967 شهر 02/2027 (5 أيام) 2,679'), 'split · each side at its own month\'s length (31 and 28 days)');
    ok(!V6({ salary_start: '2027-01-01' }, [], '2027-01-01').includes(SPL), 'split · a salary that starts on the 1st has one month in that week');
    ok(!V6({ monthly_salary: 150, salary_currency: 'USD', salary_history: [{ from: '2026-12-12', amount: 15000, cur: 'SYP' }, { from: '2027-01-01', amount: 150, cur: 'USD' }] }, [], T6).includes(SPL), 'split · two currencies are never set side by side as one salary');
    ok(V6({ salary_history: [{ from: '2026-12-12', amount: 15000, cur: 'SYP' }, { from: '2026-12-29', amount: 31000, cur: 'SYP' }], monthly_salary: 31000 }, [], '2026-12-27').includes(SPL + ' شهر 12/2026 (6 أيام) 4,452 شهر 01/2027 (يوم 01/01) 1,000'), 'split · a raise inside the week stays under its month');
    const raw = M.render(M.model(D6(), '2026-12-27')); ok(/data-en="The week’s salary spans two months: "/.test(raw) && /data-en="01\/2027 \(day 01\/01\)"/.test(raw) && /data-en="12\/2026 \(6 days\)"/.test(raw), 'split · in English too');
    let s7 = 13, bad7 = 0, n7 = 0; const r7 = n => (s7 = (s7 * 48271) % 2147483647) % n;
    for (let i = 0; i < 120; i++) { const st = G.addDays('2026-08-01', r7(60)), usd = r7(3) === 0, ac = A({ pay_cycle: 'week', salary_start: st, monthly_salary: usd ? 100 + r7(900) : 1000 + r7(90000), salary_currency: usd ? 'USD' : 'SYP' }, { payouts: [], leaves: r7(2) ? [{ kind: 'absence', date_from: '2026-10-29', date_to: '2026-11-02' }] : [] });
      const wk = G.periods(ac, 'week', '2026-12-27'), mo = G.periods(ac, 'month', '2026-12-27');
      wk.forEach(w => { const L7 = M._split(w), cross = w.from.slice(0, 7) !== w.to.slice(0, 7); if (!L7.length) { if (cross) bad7++; return; } n7++;
        if (!cross || L7.length !== 2 || Math.abs(L7[0].amt + L7[1].amt - w.main.earned) > 0.001 || L7[0].days + L7[1].days !== w.days) bad7++;
        const m7 = mo.find(x => x.to.slice(0, 7) === L7[0].key), abs = w.rows.filter(r => r.kind === 'absence' && r.date > m7.to).reduce((t, r) => t + r.amt, 0);
        if (Math.abs(w.main.close - m7.main.close - L7[1].amt - abs) > (usd ? 0.021 : 1.01)) bad7++; }); }
    ok(n7 > 300 && bad7 === 0, 'split · 120 random accounts: the two parts are the week\'s salary, and the second is the gap between «end of week» and «end of month» — off: ' + bad7 + '/' + n7); }
  ok(/dataset\.picked = ''/.test(F['employees.html']) && /if \(!\$\('ePayCycle'\)\.dataset\.picked\) \$\('ePayCycle'\)\.value/.test(F['employees.html']), 'a cycle picked before the account loads is kept');
  const S6 = M.sheets(m6); ok(S6.length === 3 && S6[0].rows[0].slice(4).join() === 'أسبوعي,12/12/2026,7258,0,0,6800,458,عليك' && S6[1].rows.length === 3 && S6[1].rows[2].slice(1, 9).join() === '26/12/2026,01/01/2027,-26,3387,0,0,0,3361' && S6.every(s => s.rows.every(r => !r.length || r.length === s.headers.length)), 'Excel · a summary per employee, his periods, his entries; dates as day/month/year');
  ok(/'staff_deductions', 'staff_leaves'\] \}\);/.test(H) && M.knows('zz') === false, 'an absence recorded on another device refreshes the tab');
  { const M7 = F['migrations/297_staff_pay_cycle.sql']; ok(/pay_cycle text NOT NULL DEFAULT 'month'/.test(M7) && /ADD TABLE public\.staff_leaves/.test(M7) && !/_staff_salary_track\(\)\s*RETURNS/.test(M7), 'the migration adds the column and the live leaves, and touches no calculation'); }
  const cp = p => { const c = { p, r: 0 }; vm.createContext(c); vm.runInContext(fn('_cyclePreset') + '\nr = _cyclePreset(p);', c); return c.r; };
  ok(cp({ compensation_model: 'salary', _emp: { pay_cycle: 'week' } }) === 'week' && cp({ compensation_model: 'salary', _emp: {} }) === 'month' && cp({ compensation_model: 'percentage', _emp: { pay_cycle: 'week' } }) === 'month' && cp(null) === 'month', 'the payment window opens on the employee\'s own cycle; a percentage has none');
  ok(!/pay_cycle|\.cycle/.test(F['staff-ledger.js'].slice(F['staff-ledger.js'].indexOf('function salaryAt('), F['staff-ledger.js'].indexOf('  /* الدفترُ نفسُه مقسوماً'))), 'no calculation reads the cycle');
  return R;
}
const R = run(F0), bad = R.filter(r => !r[0]);
bad.forEach(r => console.log('FAIL ' + r[1]));
if (!SELF) { console.log((bad.length ? '❌' : '✅') + ' prove-staff-ledger: ' + (R.length - bad.length) + '/' + R.length); process.exit(bad.length ? 1 : 0); }
const L = 'staff-ledger.js', T = 'rpt-staff.js', H = 'provider-reports.html';
const MUT = [
  ['months of 30 days', L, "sum += s.amount * dayCount(a, b) / dim(a)", "sum += s.amount * dayCount(a, b) / 30"],
  ['accrual of 30 days', L, "'earned', s.amount * dayCount(a, b) / dim(a)", "'earned', s.amount * dayCount(a, b) / 30"],
  ['each line rounded alone', L, "raw[c][field] += amount; var t = R(raw[c][field], c); amount = R(t - b[field], c); b[field] = t;", "amount = R(amount, c); b[field] = R(b[field] + amount, c);"],
  ['the last day is lost', L, "/ 86400000) + 1;", "/ 86400000);"],
  ['today\'s salary for the past', L, "if (!h.length) return", "if (true) return"],
  ['raises ignore their date', L, "if (e.from > a && e.from <= b) b = addDays(e.from, -1);", ""],
  ['someone who left keeps earning', L, "(active && salaried(emp))", "(salaried(emp))"],
  ['a figure with no start', L, "if (!acc || !acc.start || !ok(upto)) return null;", "if (!acc || !ok(upto)) return null; if (!acc.start) acc.start = upto;"],
  ['old periods counted', L, "if (po.period_end ? po.period_end < acc.start : day < acc.start) { before++; return; }", ""],
  ['period instead of the day it was paid', L, "if (o.byPeriod && po.period_start ? po.period_start > upto : day > upto) return;", "if (po.period_start > upto) return;"],
  ['the suggestion by payment day', L, "if (o.byPeriod && po.period_start ?", "if (false ?"],
  ['the edited payment counted', L, "if (o.exclude && po.id === o.exclude) return;", ""],
  ['currencies merged', L, "ev.push({ date: day > upto ? upto : day, kind: 'pay', cur: c,", "ev.push({ date: day > upto ? upto : day, kind: 'pay', cur: acc.cur,"],
  ['foreign money kept quiet', L, "return c !== cur && (books[c].balance !== 0);", "return false;"],
  ['the bonus taken off the salary', L, "function salaryPart(acc, po) { return parts(acc, po).salary; }", "function salaryPart(acc, po) { return Number(po.amount) || 0; }"],
  ['former salary forgotten', L, "model = due(po) > 0 ? 'hybrid' : 'none';", "model = 'none';"],
  ['a deduction shown as a payment', L, "e.kind === 'pay' ? 'paid' : 'deduct'", "'paid'"],
  ['deductions before the start', L, "if (x.date < acc.start) { before++; return; }", ""],
  ['paid leave taken off', L, "if (!LV().DEDUCT[l.kind] || !ok(l.date_from)", "if (!ok(l.date_from)"],
  ['absence on a day off', L, "if (seen[d] || !LV().countDays(d, d, acc.workDays)) continue;", "if (seen[d]) continue;"],
  ['a partial month by the whole month', L, "if (acc.start && lo < acc.start) lo = acc.start;", ""],
  ['days after the salary ended counted', L, "if (s.cur !== cur || !(s.amount > 0)) return;", "if (s.cur !== cur) return;"],
  ['calendar share forgotten', L, "s.amount * m.earned / m.weight", "s.amount / m.work"],
  ['one absent day taken off twice', L, "if (seen[d] || !LV().countDays(d, d, acc.workDays)) continue;", "if (!LV().countDays(d, d, acc.workDays)) continue;"],
  ['absence before the start', L, "l.date_from < acc.start ? acc.start : l.date_from", "l.date_from"],
  ['absence never taken off', L, "ev = ev.concat(absences(acc, upto));", ""],
  ['re-dating keeps later raises', L, "return c.filter(function (e) { return e.from < from; })", "return c.filter(function (e) { return e.from !== from; })"],
  ['the owner in the list', T, "if (e.role === 'owner') return;", ""],
  ['percentage dentists in the list', T, "if (!active || !LG().salaried(e)) return;", "if (!active) return;"],
  ['someone who left settled is shown', T, "if (!(active && (LG().salaried(e) || acc.history.length)) && !open) return;", ""],
  ['dentist payments missed', T, "(!!e.doctor_id && p.provider_id === e.doctor_id)", "false"],
  ['names not escaped', T, "<b>' + esc(r.name) + '</b><small>'", "<b>' + r.name + '</b><small>'"],
  ['read for anyone', T, "if (!allowed()) throw new Error('not allowed');", ""],
  ['suggestion ignores the balance', 'payouts.html', "salaryPart = ledger.split.per;", ""],
  ['suggestion below zero', 'payouts.html', "var owed = Math.max(0, L.main.balance), cap", "var owed = L.main.balance, cap"],
  ['the whole balance again (the owner\'s report)', 'payouts.html', "var per = Math.min(Math.max(0, R(L.main.balance - Math.max(0, pb.balance))), total);", "var per = total;"],
  ['an advance from before left in', 'payouts.html', "R(L.main.balance - Math.max(0, pb.balance))", "R(L.main.balance - Math.abs(pb.balance))"],
  ['a later overpayment suggested again', 'payouts.html', "var total = cap === null ? owed : Math.min(owed, Math.max(0, cap));", "var total = owed;"],
  ['the cap takes earlier payments too', 'payouts.html', "!(po.period_start > periodEnd) || _rowCur(po) !== L.cur) return;", "_rowCur(po) !== L.cur) return;"],
  ['the remainder merged away', 'payouts.html', "var salaryArrears = (ledger && isSal) ? ledger.split.arrears : 0;", "var salaryArrears = 0;"],
  ['nested later payments read as an overpayment (salary)', 'payouts.html', "return !(x.period_start > periodEnd) || (x.period_end || x.period_start) <= end; })", "return true; })"],
  ['nested later payments read as an overpayment (share)', 'payouts.html', "return x.from <= periodEnd || x.to <= p.to; }), sugCur)));", "return x.from <= p.to; }), sugCur)));"],
  ['the old share merged back in', 'payouts.html', "PR.roundCur(balance - Math.max(0, priorShare), sugCur)", "balance"],
  ['the old share lost', 'payouts.html', "    shareArrears = PR.roundCur(left - sharePart, sugCur);", "    shareArrears = 0;"],
  ['new work brings back a paid share', 'payouts.html', "return d <= p.to; }) - _paid", "return true; }) - _paid"],
  ['an old currency counted as this one', 'payouts.html', "var pb = (P && P.books[L.cur]) ||", "var pb = (P && P.main) ||"],
  ['the whole account\'s deductions on one period', 'payouts.html', "deduct: R(L.main.deduct - pb.deduct)", "deduct: L.main.deduct"],
  ['the whole account\'s payments on one period', 'payouts.html', "paid: R(L.main.paid - pb.paid)", "paid: L.main.paid"],
  ['the period named before the salary began', 'payouts.html', "var from = periodStart < acc.start ? acc.start : periodStart;", "var from = periodStart;"],
  ['the later cut left unsaid', 'payouts.html', "if (m.ledger.laterCut > 0) lines.push", "if (false) lines.push"],
  ['the advance from before left unsaid', 'payouts.html', "if (m.ledger.prior < 0) lines.push", "if (false) lines.push"],
  ['the week from Sunday', 'payouts.html', "var sat = d - (new Date(y, m, d).getDay() + 1) % 7;", "var sat = d - new Date(y, m, d).getDay();"],
  ['a five-day week', 'payouts.html', "b = new Date(y, m, sat + 6); }", "b = new Date(y, m, sat + 4); }"],
  ['a share period past today', 'payouts.html', "} else if (to > today) to = today;", "}"],
  ['a salaried period before the start', 'payouts.html', "if (st && st > from && st <= to) from = st;", ""],
  ['a salaried week cut at today', 'payouts.html', "  if (cm === 'salary' || cm === 'hybrid') {\n    var st = provider._emp", "  if (false) {\n    var st = provider._emp"],
  ['paying over asks nothing', 'payouts.html', "return over > (L.cur === 'USD' ? 0.005 : 0.5) ? over : 0;", "return 0;"],
  ['the old remainder counted as over', 'payouts.html', "- (L.split.per + L.split.arrears), L.cur);", "- L.split.per, L.cur);"],
  ['a bonus counted as salary over', 'payouts.html', "roundCur(LG.salaryPart(L.acc, draft) - (", "roundCur(draft.amount - ("],
  ['the save writes before asking', 'payouts.html', "    if (!_go) return;\n", ""],
  ['the remainder added twice', 'payouts.html', "  if (el.dataset.applied === '1') { showToast('الباقي مضاف إلى هذه الدفعة'); return; }\n", ""],
  ['a typed date keeps the button lit', 'payouts.html', "  _periodPreset = ''; _syncPeriodChips();\n  updateSuggestion();", "  updateSuggestion();"],
  ['suggestion by the day paid', 'payouts.html', "{ byPeriod: true, exclude: excludeId || null }", "{ exclude: excludeId || null }"],
  ['suggestion counts the edited payment', 'payouts.html', "{ byPeriod: true, exclude: excludeId || null }", "{ byPeriod: true }"],
  ['suggestion takes everyone\'s deductions', 'payouts.html', "return x.employee_id === e.id; })", "return true; })"],
  ['suggestion forgets absence', 'payouts.html', "leaves: (lv && lv.byEmp[e.id]) || []", "leaves: []"],
  ['suggestion quiet about failed reads', 'payouts.html', "if (ledger.partial) warnings.push({ code: 'staff_extras_unavailable' });", ""],
  ['suggestion quiet about foreign money', 'payouts.html', "ledger.foreign.forEach(function(f){", "[].forEach(function(f){"],
  ['suggestion invents a start', 'payouts.html', "if (!LG || !e || !e.salary_start) return null;", "if (!LG || !e) return null; e = Object.assign({}, e, { salary_start: e.salary_start || '2026-12-12' });"],
  ['the start is not read by the payouts page', 'payouts.html', "color, salary_start, salary_history, pay_cycle')", "color')"],
  ['salary before the start inside a mixed payment', L, "p.period_start < acc.start ? acc.start : p.period_start, p.period_end, c), c); };", "p.period_start, p.period_end, c), c); };"],
  ['a mixed payment split two ways', 'payouts.html', "return ledger && !(po.period_end && po.period_end < ledger.start) ?", "return false ?"],
  ['payments before the start all share', 'payouts.html', "return ledger && !(po.period_end && po.period_end < ledger.start) ?", "return ledger ?"],
  ['today\'s currency for an old month', 'payouts.html', "if (ledger && isSal) salCur = ledger.cur;", ""],
  ['an old salary left unsaid (currency)', 'payouts.html', "code: f.balance < 0 ? 'foreign_salary' : 'old_salary'", "code: 'foreign_salary'"],
  ['an old salary left unsaid (percentage)', 'payouts.html', "if (ledger.books[c].balance > 0) warnings.push", "if (false) warnings.push"],
  ['a later advance left unsaid', 'payouts.html', "if (m.ledger.later > 0 && !(m.ledger.laterCut > 0)) lines.push", "if (false) lines.push"],
  ['due today by period, not as the report', 'payouts.html', "LG.build(acc, td, { exclude: excludeId || null })", "LG.build(acc, periodEnd, { exclude: excludeId || null })"],
  ['two splits between the tabs', H, "if (_acc && !(po.period_end && po.period_end < _acc.start)) return", "if (false) return"],
  ['old payments split by the account', H, "if (_acc && !(po.period_end && po.period_end < _acc.start)) return", "if (_acc) return"],
  ['the share recorded as salary', H, "if (_payoutIsHybrid(provId)) payload.breakdown_share = amount;", ""],
  ['someone who left cannot be paid', T, "r.active || Object.keys(r.now.books).some(function (c) { return r.now.books[c].balance > 0; }) ?", "r.active ?"],
  ['an empty delete reads as done', T, "if (!q.data || !q.data.length) throw new Error('not deleted');", ""],
  ['absence taken twice', 'payouts.html', "  if (inLedger) {\n", "  if (false) {\n"],
  ['the week from Sunday in the report', L, "-((utc(d).getUTCDay() + 1) % 7)", "-utc(d).getUTCDay()"],
  ['a period forgets what came before', L, "{ cur: c, open: cum[c], earned: 0", "{ cur: c, open: 0, earned: 0"],
  ['a period by the day it was paid', L, "at = po.period_start || day;", "at = day;"],
  ['a week swallows a long absence', L, "if (wk < me) me = wk;", ""],
  ['each period rounded alone', L, "r[field] += v; var t = R(r[field], c); v = R(t - r[k], c); r[k] = t;", "v = R(v, c);"],
  ['a later payment leaves the old period unpaid', L, "      fill(R(left, c), function () { return true; });\n", ""],
  ['a payment fills the oldest period before its own', L, "return p.to >= y.at && p.from <= y.end; }", "return true; }"],
  ['a deduction bigger than the salary is lost', L, "if (b.due < 0) { left -= b.due; b.due = 0; }", "if (b.due < 0) b.due = 0;"],
  ['payments before the start in the periods', L, "|| (po.period_end ? po.period_end < acc.start : day < acc.start)) return;", ") return;"],
  ['an advance hides its own period', L, "      if (upto > last) last = upto;", ""],
  ['an advance covers only its first week', L, "if (upto > last) last = upto;", "if (at > last) last = at;"],
  ['everyone weekly', L, "return c === 'week' ? 'week' : 'month'; }", "return c === 'month' ? 'month' : 'week'; }"],
  ['the month out of sight when paid weekly', T, "      if (M && x) h +=", "      if (false) h +="],
  ['the crossing week unexplained', T, "    h += splitHtml(p);   //", "    //"],
  ['two currencies in one split', T, "if (r.kind !== 'salary' || r.cur !== p.cur) return;\n      var k", "if (r.kind !== 'salary') return;\n      var k"],
  ['a raise splits its month', T, "if (!o || o.key !== k) out.push", "if (true) out.push"],
  ['one month called two', T, "return out.length > 1 ? out : [];", "return out;"],
  ['the partial month unsaid', T, "part = days && days < total;", "part = false;"],
  ['a deduction called an advance', T, "(net < 0 ? ['adv', 'لك عند الموظف', 'Owed to you'] : ['adv',", "(false ? ['adv', 'لك عند الموظف', 'Owed to you'] : ['adv',"],
  ['the window always opens on the month', 'payouts.html', "&& p._emp.pay_cycle === 'week' ? 'week' : 'month';", "&& false ? 'week' : 'month';"],
  ['a share paid by the week cycle', 'payouts.html', "return (cm === 'salary' || cm === 'hybrid') && p._emp", "return p && p._emp"],
  ['absences not live', H, "'staff_deductions', 'staff_leaves'] });", "'staff_deductions'] });"],
  ['a longer payment pinned on the week', T, "return r.past; })", "return false; })"],
  ['the days paid for called extra', T, "return b.close < 0 && -b.close <= b.ahead", "return false && -b.close <= b.ahead"],
  ['a real overpayment explained away', T, "return b.close < 0 && -b.close <= b.ahead + (p.cur === 'USD' ? 0.02 : 1);", "return b.close < 0;"],
  ['an unpaid future week called paid', T, "return !(b.due < net) ? ['now', 'لم تبدأ بعد', 'Not started yet'] :", "return"],
  ['an account not started called settled', T, "soon = r.now.start > m.day && !b.balance;", "soon = false;"],
  ['the other currency hidden in its week', T, "    others(p).forEach(function (o) {   //", "    [].forEach(function (o) {   //"],
  ['the slow net drops the picked cycle', 'employees.html', "if (!$('ePayCycle').dataset.picked) $('ePayCycle').value", "$('ePayCycle').value"],
  ['the tab open to a dentist', H, "if (t === 'staff' && window.SyDentLock && window.SyDentLock.isDoctor()) t = 'prov';", ""],
];
let bit = 0, total = 0;
MUT.forEach(([name, f, a, b2]) => {
  total++;
  if (F0[f].split(a).length !== 2) { console.log('مرساةٌ مفقودة: ' + name); return; }
  const F = Object.assign({}, F0, { [f]: F0[f].replace(a, () => b2) });
  let red; try { red = run(F, true).some(r => !r[0]); } catch (e) { red = true; }
  if (red) bit++; else console.log('MUTANT SURVIVED: ' + name);
});
console.log((bit === total && !bad.length ? '✅' : '❌') + ' prove-staff-ledger: ' + (R.length - bad.length) + '/' + R.length + ' · mutants ' + bit + '/' + total);
process.exit(bit === total && !bad.length ? 0 : 1);
