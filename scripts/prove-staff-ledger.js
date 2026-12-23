/* M295 (23/12/2026) — مثبتُ رصيد راتب الموظف: staff-ledger.js و rpt-staff.js (النموذج) بـvm على الملفات الحيّة.
   (١) حالةُ المالك حرفياً: 15,000 من 12/12 ودفعةُ 3,400 ⇒ اليوم 23/12 عليك 2,406 · آخرَ الشهر 6,277 · خصمُ يوم 556 ⇒ 1,850 / 5,721.
   (٢) الأخطاءُ الستة التي كشفتها المراجعة: المقدَّمُ لا يضيع · الباقي القديم لا يضيع · البداية · رفعُ الراتب · الغياب · عملةٌ أخرى.
   (٣) خلطةٌ عشوائية (400 حساب ببذرةٍ ثابتة) تُقارَن بمحاسبةٍ ساذجة يوماً بيوم مكتوبةٍ هنا مستقلة، والصفوفُ تقفل مع الرصيد حرفياً.
   --self-test: كلُّ طفرةٍ تحمّر. */
'use strict';
const fs = require('fs'), path = require('path'), vm = require('vm');
const ROOT = path.join(__dirname, '..'), SELF = process.argv.includes('--self-test');
const FILES = ['staff-ledger.js', 'rpt-staff.js', 'staff-leaves.js', 'supabase-init.js', 'provider-reports.html', 'employees.html', 'scripts/cache-bust.sh', 'audit-log.html', 'payouts.html'];
const F0 = {}; FILES.forEach(f => F0[f] = fs.readFileSync(path.join(ROOT, f), 'utf8'));

function run(F) {
  const R = [], ok = (c, n) => R.push([!!c, n]);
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
  ok(['salary_start', 'salary_from', 'deduction_add', 'deduction_edit', 'deduction_delete'].every(k => F['audit-log.html'].includes("'employee." + k + "'") && new RegExp('\\b' + k + ":'").test(F['audit-log.html'])), 'the activity log knows the five new actions');

  /* (٤) ج2 — اقتراحُ الدفعة بصفحة المستحقات من الرصيد نفسه: الدالّتان الحيّتان من payouts.html */
  const PO = F['payouts.html'];
  const fn = name => { const i = PO.indexOf('\nfunction ' + name + '('); if (i < 0) throw new Error('missing ' + name); return PO.slice(i + 1, PO.indexOf('\n}\n', i) + 3); };
  const code = ['_rowCur', 'resolveSharePct', '_providerSalaryCur', '_salaryDueForPayout', '_payoutMatches', '_payoutPartsFor', '_salaryLedger', 'computeSuggestion', '_suggestionDetail'].map(fn).join('\n');
  const sug = (e, o, from, to, ex) => {
    o = o || {}; const em = E(e), b2 = { payouts: o.payouts || [], sessions: o.sessions || [], provAdjs: [], staffDeds: o.deds === undefined ? [] : o.deds, staffLeaves: o.leaves === undefined ? { ok: true, byEmp: {}, sched: {}, clinicDays: WD } : o.leaves,
      window: ctx.window, console, SyDentCurBag: { lblOf: c => c === 'USD' ? '$' : 'ل.س' }, _fmtAmt: v => String(v), todayISO: () => o.today || '2026-12-23',
      prov: { id: em.doctor_id || 'emp-e', employeeId: 'e', doctorId: em.doctor_id || null, _hasDoctorLink: !!em.doctor_id, _emp: em, compensation_model: em.compensation_model, monthly_salary: em.monthly_salary, salary_currency: em.salary_currency, share_percent: em.share_percent || 0 }, a: [from, to, ex || null] };
    vm.createContext(b2); vm.runInContext(code + '\nthis.r = computeSuggestion(prov, a[0], a[1], a[2]); this.t = r ? _suggestionDetail(r, "ل.س") : "";', b2);
    return Object.assign({ text: String(b2.t), codes: b2.r.warnings.map(w => w.code).join() }, { salary: b2.r.salary, share: b2.r.share, total: b2.r.total, cur: b2.r.cur });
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
  ok(sug({ salary_start: '2026-11-01' }, { payouts: half }, '2026-12-01', '2026-12-31').total === 22500, 'suggestion · the unpaid half of November is added to December');
  const jan = [P('2027-01-01', '2027-01-31', 5000, '2026-12-22')];
  ok(sug({ salary_start: '2026-12-01' }, { payouts: jan }, '2026-12-01', '2026-12-31').total === 15000 && sug({ salary_start: '2026-12-01' }, { payouts: jan }, '2027-01-01', '2027-01-31').total === 25000, 'suggestion · an advance written for January leaves December whole');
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
  ok(['استحقّ من 01/12/2026: 15000', 'دفعت: 20000', 'خصومات: 556', 'مدفوع مقدّماً بعد نهاية هذه الفترة: 5556'].every(t => q.includes(t)), 'suggestion · every part is spelled out');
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
    if (sug(em, { payouts: pays, deds, leaves: lvs }, '2026-12-01', '2026-12-31').salary !== Math.max(0, bal(acc, '2026-12-31').balance)) okA = false;
    if (hyb) pays.forEach(po => { if (po.period_end >= acc.start && Math.abs(G.parts(acc, po).salary + shareOf(E(em), po) - po.amount) > 0.001) okB = false; });
  }
  ok(okA, '300 random accounts: the suggestion to the end of the month is the report\'s «left to the end of the month»');
  ok(okB, '… and no part of a payment is lost or counted twice between the two tabs');
  ok(/if \(_payoutIsHybrid\(provId\)\) payload\.breakdown_share = amount;/.test(HP) && /await _sa;/.test(HP), 'the dentists tab records its payment as production share, and reads the salary accounts first');
  ok(/\.select\('id'\);\s*if \(q\.error\) throw q\.error;\s*if \(!q\.data \|\| !q\.data\.length\) throw/.test(F['rpt-staff.js']) && /'pageshow'/.test(F['rpt-staff.js']), 'a delete that removed nothing is not «deleted», and the back button shows no old balance');
  const gone = M.render(M.model(Object.assign({}, D, { emps: [E({ is_active: false, salary_history: [{ from: '2026-12-12', amount: 15000, cur: 'SYP' }, { from: '2026-12-21', amount: 0, cur: 'SYP' }] })] , payouts: [] }), '2026-12-23'));
  const goneAdv = M.render(M.model(Object.assign({}, D, { emps: [E({ is_active: false, salary_history: [{ from: '2026-12-12', amount: 15000, cur: 'SYP' }, { from: '2026-12-21', amount: 0, cur: 'SYP' }] })] , payouts: [P('2026-12-12', '2026-12-31', 9000, '2026-12-12')] }), '2026-12-23'));
  ok(/staffPay\(/.test(gone) && !/staffPay\(/.test(goneAdv), 'someone who left and is still owed can be paid; one who was overpaid has no pay button');
  ok(/if \(inLedger\) \{/.test(fn('updateLeaveHint')) && /_salaryLedger\(provider/.test(fn('updateLeaveHint')), 'the one-tap absence deduction is off when the ledger already took it');
  ok(/loadLeaves\(\),\s*loadStaffDeds\(\)/.test(PO) && /salary_start, salary_history/.test(fn('_salaryLedger') + PO.slice(PO.indexOf('async function loadDoctors('), PO.indexOf('async function loadDoctors(') + 3000)) && PO.indexOf('staff-ledger.js?v=') > PO.indexOf('staff-leaves.js?v='), 'the payouts page loads the start, the history, the deductions and the module');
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
  ['absence on a day off', L, "if (!LV().countDays(d, d, acc.workDays)) continue;", ""],
  ['a partial month by the whole month', L, "if (acc.start && lo < acc.start) lo = acc.start;", ""],
  ['days after the salary ended counted', L, "if (s.cur !== cur || !(s.amount > 0)) return;", "if (s.cur !== cur) return;"],
  ['calendar share forgotten', L, "s.amount * m.earned / m.weight", "s.amount / m.work"],
  ['absence before the start', L, "l.date_from < acc.start ? acc.start : l.date_from", "l.date_from"],
  ['absence never taken off', L, "ev = ev.concat(absences(acc, upto));", ""],
  ['re-dating keeps later raises', L, "return c.filter(function (e) { return e.from < from; })", "return c.filter(function (e) { return e.from !== from; })"],
  ['the owner in the list', T, "if (e.role === 'owner') return;", ""],
  ['percentage dentists in the list', T, "if (!active || !LG().salaried(e)) return;", "if (!active) return;"],
  ['someone who left settled is shown', T, "if (!(active && (LG().salaried(e) || acc.history.length)) && !open) return;", ""],
  ['dentist payments missed', T, "(!!e.doctor_id && p.provider_id === e.doctor_id)", "false"],
  ['names not escaped', T, "<b>' + esc(r.name) + '</b><small>'", "<b>' + r.name + '</b><small>'"],
  ['read for anyone', T, "if (!allowed()) throw new Error('not allowed');", ""],
  ['suggestion ignores the balance', 'payouts.html', "salaryPart = Math.max(0, ledger.main.balance);", ""],
  ['suggestion below zero', 'payouts.html', "salaryPart = Math.max(0, ledger.main.balance);", "salaryPart = ledger.main.balance;"],
  ['suggestion by the day paid', 'payouts.html', "{ byPeriod: true, exclude: excludeId || null }", "{ exclude: excludeId || null }"],
  ['suggestion counts the edited payment', 'payouts.html', "{ byPeriod: true, exclude: excludeId || null }", "{ byPeriod: true }"],
  ['suggestion takes everyone\'s deductions', 'payouts.html', "return x.employee_id === e.id; })", "return true; })"],
  ['suggestion forgets absence', 'payouts.html', "leaves: (lv && lv.byEmp[e.id]) || []", "leaves: []"],
  ['suggestion quiet about failed reads', 'payouts.html', "if (ledger.partial) warnings.push({ code: 'staff_extras_unavailable' });", ""],
  ['suggestion quiet about foreign money', 'payouts.html', "ledger.foreign.forEach(function(f){", "[].forEach(function(f){"],
  ['suggestion invents a start', 'payouts.html', "if (!LG || !e || !e.salary_start) return null;", "if (!LG || !e) return null; e = Object.assign({}, e, { salary_start: e.salary_start || '2026-12-12' });"],
  ['the start is not read by the payouts page', 'payouts.html', "color, salary_start, salary_history')", "color')"],
  ['salary before the start inside a mixed payment', L, "p.period_start < acc.start ? acc.start : p.period_start, p.period_end, c), c); };", "p.period_start, p.period_end, c), c); };"],
  ['a mixed payment split two ways', 'payouts.html', "return ledger && !(po.period_end && po.period_end < ledger.start) ?", "return false ?"],
  ['payments before the start all share', 'payouts.html', "return ledger && !(po.period_end && po.period_end < ledger.start) ?", "return ledger ?"],
  ['today\'s currency for an old month', 'payouts.html', "if (ledger && isSal) salCur = ledger.cur;", ""],
  ['an old salary left unsaid (currency)', 'payouts.html', "code: f.balance < 0 ? 'foreign_salary' : 'old_salary'", "code: 'foreign_salary'"],
  ['an old salary left unsaid (percentage)', 'payouts.html', "if (ledger.books[c].balance > 0) warnings.push", "if (false) warnings.push"],
  ['a later advance left unsaid', 'payouts.html', "if (m.ledger.later > 0)", "if (false)"],
  ['due today by period, not as the report', 'payouts.html', "LG.build(acc, td, { exclude: excludeId || null })", "LG.build(acc, periodEnd, { exclude: excludeId || null })"],
  ['two splits between the tabs', H, "if (_acc && !(po.period_end && po.period_end < _acc.start)) return", "if (false) return"],
  ['old payments split by the account', H, "if (_acc && !(po.period_end && po.period_end < _acc.start)) return", "if (_acc) return"],
  ['the share recorded as salary', H, "if (_payoutIsHybrid(provId)) payload.breakdown_share = amount;", ""],
  ['someone who left cannot be paid', T, "r.active || Object.keys(r.now.books).some(function (c) { return r.now.books[c].balance > 0; }) ?", "r.active ?"],
  ['an empty delete reads as done', T, "if (!q.data || !q.data.length) throw new Error('not deleted');", ""],
  ['absence taken twice', 'payouts.html', "  if (inLedger) {\n", "  if (false) {\n"],
  ['the tab open to a dentist', H, "if (t === 'staff' && window.SyDentLock && window.SyDentLock.isDoctor()) t = 'prov';", ""],
];
let bit = 0, total = 0;
MUT.forEach(([name, f, a, b2]) => {
  total++;
  if (F0[f].split(a).length !== 2) { console.log('مرساةٌ مفقودة: ' + name); return; }
  const F = Object.assign({}, F0, { [f]: F0[f].replace(a, () => b2) });
  let red; try { red = run(F).some(r => !r[0]); } catch (e) { red = true; }
  if (red) bit++; else console.log('MUTANT SURVIVED: ' + name);
});
console.log((bit === total && !bad.length ? '✅' : '❌') + ' prove-staff-ledger: ' + (R.length - bad.length) + '/' + R.length + ' · mutants ' + bit + '/' + total);
process.exit(bit === total && !bad.length ? 0 : 1);
