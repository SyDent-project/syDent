/* SYDENT_RPT_STAFF_START — تبويبُ «💵 رواتب الموظفين» بصفحة التقارير (M295 · 23/12/2026)
   ─────────────────────────────────────────────────────────────
   لكل موظفٍ براتبٍ شهري: ما استحقّه حتى اليوم · الخصومُ والغياب · ما دُفع له · والباقي: «عليك» أو «لك (مقدّم)» · والباقي لآخر الشهر.
   ومنه: كشفُ الحساب (طباعة) · خصمٌ على الموظف (مبلغٌ أو أيام) بتعديله وحذفه · بدايةُ الراتب.

   العقد (لا يُخالَف):
   • كلُّ رقمٍ من staff-ledger.js — لا معادلةَ هنا. «حتى اليوم» دائماً (فلاترُ الصفحة لا تخصّ هذا التبويب).
   • موظفٌ بلا «بداية راتب» لا رقمَ له: بطاقتُه تطلب التاريخ وتقترحه (أولُ يومٍ بأول دفعةٍ له، وإلا يومُ إضافته) ولا تحفظه وحدها.
   • للمالك والمحاسب وحدهما؛ الطبيبُ لا يرى التبويب ولا تُحمَّل بياناتُه.
   • الخصمُ يُكتب بـstaff_deductions وحده: ليس دفعةً ولا مصروفاً. الغيابُ مكانُه الإجازات، وخصمُ أيامٍ بيومِ غيابٍ مسجَّل يُنبَّه عليه.
   • فشلُ القراءة يُعلَن (لا صفرٌ كاذب) · كلُّ نصٍّ من البيانات مهرَّب · الوسومُ بـdata-en.
   ───────────────────────────────────────────────────────────── */
(function () {
  'use strict';
  if (window.SyRptStaff) return;

  var TYPES = { doctor: ['طبيب أسنان', 'Dentist'], aesthetic: ['اختصاصي تجميل', 'Aesthetic specialist'], hygienist: ['متدرب/مساعد', 'Trainee/assistant'], assistant: ['مساعدة كرسي', 'Chairside assistant'],
    secretary: ['سكرتيرة', 'Secretary'], accountant: ['محاسب', 'Accountant'], other: ['موظف', 'Staff member'] };
  var S = { data: null, seq: 0, list: [], busy: false, ded: null, startId: null, openId: null };

  function LG() { return window.SyStaffLedger; }
  function byId(id) { return document.getElementById(id); }
  function esc(t) { return String(t == null ? '' : t).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;'); }
  function toast(m, err) { if (typeof window.showToast === 'function') window.showToast(m, !!err); }
  function uid() { return (typeof currentUser !== 'undefined' && currentUser && currentUser.id) || null; }
  function readOnly() { return !!(window.SyDentSub && window.SyDentSub.blockReadOnly && window.SyDentSub.blockReadOnly()); }
  function allowed() { var L = window.SyDentLock; return !L || L.isOwner() || (typeof L.isAccountant === 'function' && L.isAccountant()); }
  function today() { return LG().localDay(new Date().toISOString()); }
  function dmy(d) { return d ? d.slice(8, 10) + '/' + d.slice(5, 7) + '/' + d.slice(0, 4) : '—'; }
  function dm(d) { return d.slice(8, 10) + '/' + d.slice(5, 7); }
  function num(v) { return (Math.round((Number(v) || 0) * 100) / 100).toLocaleString('en-US', { maximumFractionDigits: 2 }); }
  function lbl(c) { return window.SyDentCurBag.lblOf(c); }
  function money(v, c) { return '<span class="sl-n" dir="ltr">' + num(v) + '</span> <span>' + esc(lbl(c)) + '</span>'; }
  function daysAr(n) { n = Number(n) || 0; return n === 1 ? 'يوم واحد' : n === 2 ? 'يومان' : num(n) + (n >= 3 && n <= 10 && n % 1 === 0 ? ' أيام' : ' يوم'); }
  function daysEn(n) { n = Number(n) || 0; return num(n) + (n === 1 ? ' day' : ' days'); }
  function en(ar, e) { return '<span data-en="' + esc(e) + '">' + esc(ar) + '</span>'; }

  /* ── القراءة ── */
  async function load(quiet) {   /* quiet: التحديثُ اللحظي — المعروضُ يبقى حتى يصل الجديدُ كاملاً، وفشلُه لا يمسّه */
    var seq = ++S.seq, u = uid(), d = { loading: true };
    if (!quiet) S.data = d;
    var out = { loading: false, failed: false, emps: [], docs: {}, payouts: [], deds: [], leaves: null };
    try {
      if (window.SyDentLock && typeof window.SyDentLock.loadEmployees === 'function') { try { await window.SyDentLock.loadEmployees(); } catch (e0) {} }
      if (!allowed()) throw new Error('not allowed');
      var rs = await Promise.all([
        window.sb.from('clinic_employees').select('id, name, role, doctor_id, is_active, created_at, provider_type, compensation_model, monthly_salary, salary_currency, salary_start, salary_history, sort_order').eq('owner_id', u).limit(500),
        window.sb.from('clinic_doctors').select('id, name').eq('owner_id', u).limit(500),
        window.SyDentFetchAll(function () { return window.sb.from('provider_payouts').select('id, provider_id, employee_id, period_start, period_end, paid_at, amount, currency, notes, payment_method, cash_source, breakdown_salary, breakdown_share, breakdown_bonus, created_at').eq('owner_id', u); }),
        window.SyDentFetchAll(function () { return window.sb.from('staff_deductions').select('id, employee_id, date, amount, currency, days, reason, note, created_by, created_at').eq('owner_id', u); }),
        window.SyStaffLeaves.load(u, true)
      ]);
      for (var i = 0; i < 4; i++) if (rs[i].error) throw rs[i].error;
      if (!rs[4] || !rs[4].ok) throw new Error('staff_leaves');
      out.emps = rs[0].data || []; (rs[1].data || []).forEach(function (x) { out.docs[x.id] = x.name; });
      out.payouts = rs[2].data || []; out.deds = rs[3].data || []; out.leaves = rs[4];
    } catch (e) { console.warn('staff salaries:', e); out.failed = true; }
    if (seq !== S.seq) return;
    if (quiet && out.failed) return;
    S.data = out;
    draw();
  }

  /* نموذجُ التبويب: صفٌّ لكل موظف — صافٍ من البيانات (يُختبر وحده) */
  function model(d, day) {
    var eom = LG().monthEnd(day), list = [];
    d.emps.forEach(function (e) {
      if (e.role === 'owner') return;
      var mine = d.payouts.filter(function (p) { return p.employee_id ? p.employee_id === e.id : (!!e.doctor_id && p.provider_id === e.doctor_id); });
      var acc = LG().account(e, { payouts: mine, leaves: d.leaves.byEmp[e.id] || [], deductions: d.deds.filter(function (x) { return x.employee_id === e.id; }),
        workDays: window.SyStaffLeaves.workDaysOf(d.leaves.sched[e.id], d.leaves.clinicDays) });
      var active = e.is_active !== false, name = (e.doctor_id && d.docs[e.doctor_id]) || e.name || '';
      var row = { id: e.id, emp: e, name: name, type: TYPES[e.provider_type] || TYPES[e.role === 'doctor' ? 'doctor' : 'secretary'], active: active, acc: acc, payTo: e.doctor_id && d.docs[e.doctor_id] !== undefined ? e.doctor_id : e.id,
        hybrid: e.compensation_model === 'hybrid', now: null, eom: null, suggest: null, paidMonth: { SYP: 0, USD: 0 } };
      if (acc.start) {
        row.now = LG().build(acc, day); row.eom = LG().build(acc, eom);
        row.now.rows.forEach(function (r) { if (r.kind === 'pay' && r.date >= day.slice(0, 8) + '01') row.paidMonth[r.cur] += -r.amt; });
        var open = Object.keys(row.now.books).some(function (c) { return row.now.books[c].balance !== 0; });
        if (!(active && (LG().salaried(e) || acc.history.length)) && !open) return;
        if (active && !LG().salaried(e) && !open) return;
      } else {
        if (!active || !LG().salaried(e)) return;
        var firsts = mine.map(function (p) { return p.period_start; }).filter(function (x) { return x && LG().okDate(x); }).sort();
        row.suggest = firsts[0] || LG().localDay(e.created_at) || day;
      }
      list.push(row);
    });
    list.sort(function (a, b) { return (a.active === b.active ? 0 : a.active ? -1 : 1) || ((a.emp.sort_order || 0) - (b.emp.sort_order || 0)) || a.name.localeCompare(b.name); });
    var sum = { owe: { SYP: 0, USD: 0 }, adv: { SYP: 0, USD: 0 }, month: { SYP: 0, USD: 0 } };
    list.forEach(function (r) {
      if (!r.now) return;
      Object.keys(r.now.books).forEach(function (c) { var b = r.now.books[c].balance; if (b > 0) sum.owe[c] += b; else sum.adv[c] += -b; });
      sum.month.SYP += r.paidMonth.SYP; sum.month.USD += r.paidMonth.USD;
    });
    return { day: day, eom: eom, list: list, sum: sum };
  }

  /* ── الرسم ── */
  function bag(b) { var a = ['SYP', 'USD'].filter(function (c) { return Math.abs(b[c]) >= 0.005; }); return a.length ? a.map(function (c) { return money(b[c], c); }).join(' · ') : '<span class="sl-n">0</span>'; }
  function state(bal) { return bal > 0 ? ['owe', 'عليك', 'You owe'] : bal < 0 ? ['adv', 'لك (مقدّم)', 'Paid ahead'] : ['ok', 'مسدَّد', 'Settled']; }
  function stat(cls, ar, e, val, subAr, subEn) {
    return '<div class="stat-card' + (cls ? ' ' + cls : '') + '"><div class="lbl" data-en="' + esc(e) + '">' + ar + '</div><div class="val rt-val-sm">' + val + '</div><div class="sub" data-en="' + esc(subEn) + '">' + subAr + '</div></div>';
  }
  function cell(ar, e, v) { return '<div class="sl-cell"><div class="l" data-en="' + esc(e) + '">' + ar + '</div><div class="v">' + v + '</div></div>'; }
  function cardHtml(r, m) {
    var e = r.emp, head = '<div class="sl-head"><div class="sl-who"><b>' + esc(r.name) + '</b><small>' + en(r.type[0], r.type[1])
      + (r.active ? '' : ' · <span class="sl-off" data-en="Inactive">معطّل</span>') + '</small></div>';
    var id = esc(r.id);
    if (!r.now) {
      return '<div class="rt-card sl-card" data-staff="' + id + '">' + head + '<div class="sl-sal">' + salaryTxt(e.monthly_salary, e.salary_currency) + '</div></div>'
        + '<div class="sl-setup"><div data-en="Set the first day the salary counts from, and the balance is worked out from it. Payments for earlier periods stay out.">حدّد أول يوم يُحسب منه الراتب ليظهر الرصيد. الدفعات عن فتراتٍ قبله لا تدخل.</div>'
        + '<button type="button" class="btn btn-primary btn-sm" onclick="staffStartOpen(\'' + id + '\')">📅 ' + en('تحديد بداية الراتب', 'Set the salary start') + '</button></div></div>';
    }
    var b = r.now.main, st = state(b.balance), x = r.eom.main, sal = LG().salaryAt(r.acc, m.day);
    var h = '<div class="rt-card sl-card" data-staff="' + id + '">' + head + '<div class="sl-sal">' + (sal.amount > 0 ? salaryTxt(sal.amount, sal.cur) : en('الراتب متوقّف', 'Salary stopped'))
      + '<button type="button" class="sl-start" onclick="staffStartOpen(\'' + id + '\')">' + en('من ' + dmy(r.now.start), 'from ' + dmy(r.now.start)) + ' ✎</button></div></div>'
      + '<div class="sl-bal ' + st[0] + '"><span data-en="' + st[2] + (b.balance ? ' as of today' : '') + '">' + st[1] + (b.balance ? ' حتى اليوم' : '') + '</span><b>' + money(Math.abs(b.balance), b.cur) + '</b></div>'
      + '<div class="sl-grid">' + cell('استحقّ حتى اليوم', 'Earned so far', money(b.earned, b.cur))
      + cell('خصومات وغياب', 'Deductions and absence', (b.deduct + b.absence) > 0 ? '<span class="sl-neg">' + minus(b.deduct + b.absence) + '</span> <span>' + esc(lbl(b.cur)) + '</span>' : '—')
      + cell('دفعت', 'You paid', money(b.paid, b.cur))
      + cell(x.balance < 0 ? 'مقدّم بعد راتب هذا الشهر' : 'الباقي لآخر الشهر', x.balance < 0 ? 'Ahead after this month’s salary' : 'Left to the end of the month', money(Math.abs(x.balance), x.cur)) + '</div>';
    if (x.balance < 0) h += '<div class="rt-note" data-en="It comes off next month’s salary by itself.">يُحسم من راتب الشهر القادم وحده.</div>';
    r.now.foreign.forEach(function (f) {
      h += '<div class="rt-note sl-warn">⚠️ ' + (f.balance < 0 ? en('دُفع بعملةٍ غير عملة الراتب ولم يُحسم منه:', 'Paid in a currency other than the salary’s, not taken off it:') : en('باقٍ من راتبٍ سابق بعملةٍ أخرى:', 'Left from an earlier salary in another currency:')) + ' <b>' + money(Math.abs(f.balance), f.cur) + '</b></div>';
    });
    if (r.hybrid) h += '<div class="rt-note" data-en="Salary part only — the production share is on the «Dentists» tab.">جزء الراتب فقط — نسبة الإنتاج في تبويب «الأطباء والمستحقات».</div>';
    return h + '<div class="sy-acts sl-acts">'
      + (r.active || Object.keys(r.now.books).some(function (c) { return r.now.books[c].balance > 0; }) ? '<button type="button" class="sy-act sy-act-primary" onclick="staffPay(\'' + id + '\')">💸 ' + en('تسجيل دفعة', 'Record a payment') + '</button>' : '')
      + '<button type="button" class="sy-act" onclick="staffDedOpen(\'' + id + '\')">➖ ' + en('خصم', 'Deduct') + '</button>'
      + '<button type="button" class="sy-act" onclick="staffStatement(\'' + id + '\')">📒 ' + en('الكشف', 'Statement') + '</button></div></div>';
  }
  function minus(v) { return '<span class="sl-n" dir="ltr">−' + num(v) + '</span>'; }
  function salaryTxt(a, c) { return Number(a) > 0 ? en('راتب', 'Salary') + ' ' + money(a, c === 'USD' ? 'USD' : 'SYP') : en('لا راتب محدَّد', 'No salary set'); }
  function render(m) {
    var h = '<div class="summary-row rt-summary">'
      + stat(m.sum.owe.SYP || m.sum.owe.USD ? 'orange' : 'green', 'عليك للموظفين', 'You owe staff', bag(m.sum.owe), 'رواتب مستحقّة حتى اليوم', 'salaries due as of today')
      + stat('blue', 'لك عند الموظفين', 'Paid ahead', bag(m.sum.adv), 'مدفوع مقدّماً ولم يُستحقّ بعد', 'paid but not earned yet')
      + stat('', 'دفعت هذا الشهر', 'Paid this month', bag(m.sum.month), 'من الرواتب', 'towards salaries') + '</div>';
    if (!m.list.length) return h + '<div class="empty-state"><div class="ic">💵</div><div class="ttl" data-en="No employee has a monthly salary">لا موظف براتب شهري</div><div style="margin-top:8px;font-size:13px;"><a href="employees.html" style="color:var(--green);font-weight:700;" data-en="Set a salary on the Staff page">حدّد الراتب من صفحة الموظفين</a></div></div>';
    return h + '<div class="sl-list">' + m.list.map(function (r) { return cardHtml(r, m); }).join('') + '</div>';
  }
  function draw() {
    var host = byId('staffHost');
    if (!host || typeof rptTab === 'undefined' || rptTab !== 'staff') return;
    var msg = function (ic, t) { return '<div class="empty-state"><div class="ic">' + ic + '</div><div class="ttl">' + t + '</div></div>'; };
    if (!uid()) { host.innerHTML = msg('⏳', 'جارٍ التحميل…'); return; }
    if (!S.data) { host.innerHTML = msg('⏳', 'جارٍ التحميل…'); load(); return; }
    if (S.data.loading) { host.innerHTML = msg('⏳', 'جارٍ التحميل…'); return; }
    if (S.data.failed) { host.innerHTML = msg('⚠️', 'تعذّر تحميل رواتب الموظفين — تحقّق من الاتصال واضغط «تحديث»'); return; }
    S.model = model(S.data, today());
    host.innerHTML = render(S.model);
    if (S.openId && byId('staffStmtModal') && byId('staffStmtModal').classList.contains('show')) fillStatement(S.openId);
  }
  function find(id) { return ((S.model && S.model.list) || []).filter(function (r) { return r.id === id; })[0] || null; }

  /* ── كشفُ الحساب ── */
  function rowText(r) {
    if (r.kind === 'salary') return ['راتب ' + dm(r.from) + ' ← ' + dm(r.to) + ' (' + daysAr(r.days) + ')', 'Salary ' + dm(r.from) + ' → ' + dm(r.to) + ' (' + daysEn(r.days) + ')', ''];
    if (r.kind === 'absence') { var k = r.leave.kind === 'unpaid'; return [(k ? 'إجازة غير مدفوعة' : 'غياب') + ' (' + daysAr(r.days) + ')', (k ? 'Unpaid leave' : 'Absence') + ' (' + daysEn(r.days) + ')', '']; }
    if (r.kind === 'deduct') { var x = r.deduction, R = LG().reasonOf(x.reason); return ['خصم: ' + R[1] + (x.days ? ' (' + daysAr(x.days) + ')' : ''), 'Deduction: ' + R[2].toLowerCase() + (x.days ? ' (' + daysEn(x.days) + ')' : ''), x.note || '']; }
    return ['دفعة', 'Payment', r.payout.notes || ''];
  }
  function balTxt(v, c) { var s = state(v); return v === 0 ? en(s[1], s[2]) : en(v > 0 ? 'عليك' : 'لك', v > 0 ? 'you owe' : 'ahead') + ' <span class="sl-n" dir="ltr">' + num(Math.abs(v)) + '</span>'; }
  function stmtRows(r, forPrint) {
    var multi = Object.keys(r.now.books).length > 1;
    return r.now.rows.map(function (x) {
      var t = rowText(x), acts = '';
      if (!forPrint && x.kind === 'deduct') acts = '<div class="sl-rowacts"><div class="sy-acts"><button type="button" class="sy-act" onclick="staffDedEdit(\'' + esc(x.deduction.id) + '\')">✏️ ' + en('تعديل', 'Edit') + '</button><button type="button" class="sy-act sy-act-danger" onclick="staffDedDelete(\'' + esc(x.deduction.id) + '\')">🗑️ ' + en('حذف', 'Delete') + '</button></div></div>';
      return '<tr class="sl-' + x.kind + '"><td>' + dmy(x.date) + '</td><td>' + en(t[0], t[1]) + (x.kind === 'pay' && window.SyDentPayMethods && x.payout.payment_method ? ' · <span>' + esc(window.SyDentPayMethods.label(x.payout.payment_method)) + '</span>' : '')
        + (t[2] ? '<div class="sub">' + esc(t[2]) + '</div>' : '') + acts + '</td><td class="num ' + (x.amt < 0 ? 'neg' : 'pos') + '"><span class="sl-n" dir="ltr">' + (x.amt < 0 ? '−' : '+') + num(Math.abs(x.amt)) + '</span>' + (multi ? ' ' + esc(lbl(x.cur)) : '') + '</td>'
        + '<td class="num">' + balTxt(x.bal, x.cur) + '</td></tr>';
    }).join('');
  }
  function chips(r) {
    var b = r.now.main, st = state(b.balance);
    var c = function (ar, e, v, k) { return '<div class="ledger-chip' + (k ? ' ' + k : '') + '"><div class="v">' + v + '</div><div class="l" data-en="' + esc(e) + '">' + ar + '</div></div>'; };
    return c('استحقّ', 'Earned', money(b.earned, b.cur)) + c('خصومات وغياب', 'Deductions and absence', money(b.deduct + b.absence, b.cur)) + c('دفعت', 'You paid', money(b.paid, b.cur)) + c(st[1], st[2], money(Math.abs(b.balance), b.cur), 'sl-' + st[0]);
  }
  var THEAD = '<thead><tr><th data-en="Date">التاريخ</th><th data-en="Details">البيان</th><th class="num" data-en="Amount">المبلغ</th><th class="num" data-en="Balance">الرصيد</th></tr></thead>';
  function fillStatement(id) {
    var r = find(id); if (!r || !r.now) return false;
    byId('staffStmtTitle').innerHTML = '📒 ' + en('كشف حساب', 'Statement') + ' — ' + esc(r.name);
    var bonus = r.now.bonus.SYP || r.now.bonus.USD;
    byId('staffStmtBody').innerHTML = '<div class="ledger-chips">' + chips(r) + '</div>'
      + '<div class="sl-stmt-sub">' + en('من ' + dmy(r.now.start) + ' حتى اليوم', 'From ' + dmy(r.now.start) + ' to today') + '</div>'
      + (r.now.rows.length ? '<table class="data-table ledger-tbl sl-tbl">' + THEAD + '<tbody>' + stmtRows(r) + '</tbody></table>' : '<div class="rt-note" data-en="Nothing recorded yet.">لا حركات بعد.</div>')
      + (bonus ? '<div class="rt-note">' + en('مكافآت دُفعت ولا تُحسم من الراتب:', 'Bonuses paid, not taken off the salary:') + ' ' + bag(r.now.bonus) + '</div>' : '')
      + (r.now.before ? '<div class="rt-note">' + en('حركات عن فتراتٍ قبل بداية الراتب لا تدخل: ' + r.now.before, 'Entries for periods before the salary start, left out: ' + r.now.before) + '</div>' : '');
    return true;
  }
  function statement(id) { if (!fillStatement(id)) return; S.openId = id; byId('staffStmtModal').classList.add('show'); }
  function closeStatement() { S.openId = null; byId('staffStmtModal').classList.remove('show'); }
  function printStatement() {
    var r = find(S.openId); if (!r || !r.now) return;
    var td = 'padding:6px;border:1px solid #ccc;', cells = chips(r).replace(/class="ledger-chip[^"]*"/g, 'style="border:1px solid #ccc;border-radius:6px;padding:8px;text-align:center;"').replace(/class="v"/g, 'style="font-size:15px;font-weight:800;"').replace(/class="l"/g, 'style="font-size:10px;color:#666;margin-top:2px;"');
    var html = '<div style="font-family:Cairo,sans-serif;color:#000;direction:rtl;padding:20px;"><div style="text-align:center;margin-bottom:18px;border-bottom:2px solid #0284c7;padding-bottom:12px;">'
      + '<div style="font-size:22px;font-weight:800;color:#0a1628;">كشف راتب موظف</div><div style="font-size:13px;color:#666;margin-top:4px;">' + esc(r.name) + ' — ' + esc(r.type[0]) + '</div>'
      + '<div style="font-size:11px;color:#888;margin-top:6px;">من ' + dmy(r.now.start) + ' حتى ' + dmy(r.now.upto) + '</div></div>'
      + '<div style="display:grid;grid-template-columns:repeat(4,1fr);gap:10px;margin-bottom:16px;">' + cells.replace('>عليك<', '>الباقي للموظف<').replace('>لك (مقدّم)<', '>مدفوع مقدّماً<').replace('>دفعت<', '>المدفوع<') + '</div>'
      + '<table style="width:100%;border-collapse:collapse;font-size:11px;"><thead><tr style="background:#f3f4f6;"><th style="' + td + '">التاريخ</th><th style="' + td + '">البيان</th><th style="' + td + '">المبلغ</th><th style="' + td + '">الباقي للموظف</th></tr></thead><tbody>'
      + r.now.rows.map(function (x) {
        var t = rowText(x);
        return '<tr><td style="' + td + '">' + dmy(x.date) + '</td><td style="' + td + '">' + esc(t[0]) + (t[2] ? '<div style="font-size:9.5px;color:#666;">' + esc(t[2]) + '</div>' : '') + '</td><td style="' + td + 'text-align:left;"><span dir="ltr">' + (x.amt < 0 ? '−' : '+') + num(Math.abs(x.amt)) + '</span> ' + esc(lbl(x.cur)) + '</td><td style="' + td + 'text-align:left;"><span dir="ltr">' + (x.bal < 0 ? '−' : '') + num(Math.abs(x.bal)) + '</span></td></tr>';
      }).join('') + '</tbody></table>'
      + '<div style="display:grid;grid-template-columns:1fr 1fr;gap:40px;margin-top:40px;font-size:12px;"><div style="border-top:1px solid #999;padding-top:6px;">توقيع الموظف</div><div style="border-top:1px solid #999;padding-top:6px;">توقيع الإدارة</div></div>'
      + '<div style="margin-top:26px;font-size:11px;color:#888;text-align:center;">SyDent — تم الإنشاء في ' + window.SyDT.numDate(new Date()) + ' ' + window.SyDT.time12(new Date()) + '</div></div>';
    var w = window.open('', '_blank', 'width=900,height=700');
    if (!w) { toast('⚠️ اسمح بالنوافذ المنبثقة في المتصفح', true); return; }
    w.document.write('<!DOCTYPE html><html lang="ar" dir="rtl"><head><meta charset="UTF-8"><title>كشف راتب ' + esc(r.name) + '</title><link href="/fonts/noto-kufi-arabic.css" rel="stylesheet"><style>body{margin:0;font-family:Cairo,sans-serif;}</style></head><body>' + html + '</body></html>');
    w.document.close(); setTimeout(function () { w.print(); }, 600);
  }
  function pay(id) { var r = find(id); if (!r || readOnly()) return; window.location.href = 'payouts.html?action=new&provider=' + encodeURIComponent(r.payTo); }

  /* ── الخصم ── */
  function dedErr(m) { var e = byId('sdErr'); e.textContent = m || ''; e.style.display = m ? 'block' : 'none'; }
  function dedOpen(id, x) {
    var r = find(id); if (!r || !r.now || readOnly()) return;
    S.ded = { r: r, x: x || null };
    byId('sdTitle').innerHTML = (x ? en('تعديل خصم', 'Edit deduction') + ' — ' : en('خصم على', 'Deduct from') + ' ') + esc(r.name);
    byId('sdReason').innerHTML = LG().REASONS.map(function (q) { return '<option value="' + q[0] + '" data-en="' + q[2] + '">' + q[1] + '</option>'; }).join('');
    byId('sdDate').value = x ? x.date : today(); byId('sdDate').max = today(); byId('sdDate').min = r.now.start;
    byId('sdAmount').value = x && !x.days ? x.amount : ''; byId('sdDays').value = x && x.days ? x.days : '';
    byId('sdReason').value = x ? x.reason : 'late'; byId('sdNote').value = (x && x.note) || '';
    dedErr(''); dedMode(x && x.days ? 'days' : 'amount');
    byId('staffDedModal').classList.add('show');
  }
  function dedMode(m) {
    if (!S.ded) return;
    S.ded.mode = m;
    ['amount', 'days'].forEach(function (k) { var b = byId('sdMode_' + k); b.classList.toggle('on', k === m); b.setAttribute('aria-pressed', k === m ? 'true' : 'false'); byId('sdBox_' + k).hidden = k !== m; });
    dedCalc();
  }
  /* ⇒ {amount, cur, days, rate} أو null */
  function dedValue() {
    var acc = S.ded.r.acc, d = byId('sdDate').value;
    if (!LG().okDate(d)) return null;
    var rate = LG().dayRate(acc, d);
    if (S.ded.mode === 'days') {
      var n = Number(byId('sdDays').value);
      if (!(n > 0) || n > 31 || Math.round(n * 2) !== n * 2) return { rate: rate, cur: rate.cur, amount: 0, days: null };
      return { rate: rate, cur: rate.cur, days: n, amount: window.SyDentPayroll.roundCur(rate.amount * n, rate.cur) };
    }
    return { rate: rate, cur: rate.cur, days: null, amount: window.SyDentPayroll.roundCur(byId('sdAmount').value, rate.cur) };
  }
  function dedCalc() {
    if (!S.ded) return;
    var v = dedValue(), h = '';
    byId('sdCur').textContent = lbl(v ? v.cur : S.ded.r.acc.cur);
    if (v && S.ded.mode === 'days') {
      if (v.rate.amount > 0) h = en('اليوم', 'A day') + ' = ' + money(window.SyDentPayroll.roundCur(v.rate.amount, v.cur), v.cur) + ' <span dir="ltr">(' + num(window.SyDentPayroll.roundCur(v.rate.share, v.cur)) + ' ÷ ' + v.rate.base + ')</span>' + (v.rate.partial ? ' · ' + en('شهر ناقص، محسوب على أيامه فقط', 'partial month, counted on its own days only') : '') + (v.amount > 0 ? ' — ' + en('الخصم', 'Deduction') + ' <b>' + money(v.amount, v.cur) + '</b>' : '');
      else h = en('لا راتب بهذا التاريخ — اختر «مبلغ»', 'No salary on this date — choose “Amount”');
    }
    byId('sdHint').innerHTML = h;
  }
  async function by() { try { var e = (window.SyDentLock && window.SyDentLock.getCurrentEmployee) ? await window.SyDentLock.getCurrentEmployee() : null; return e && e.name ? String(e.name).slice(0, 80) : null; } catch (x) { return null; } }
  function audit(type, r, desc, nv, ov) { if (typeof window.logAudit === 'function') { try { window.logAudit(type, { entityType: 'employee', entityId: r.id, description: desc, newValue: nv || null, oldValue: ov || null }); } catch (e) {} } }
  function plainAmt(a, c) { return num(a) + ' ' + lbl(c); }
  async function dedSave() {
    if (S.busy || !S.ded || readOnly()) return;
    var u = uid(), r = S.ded.r, x = S.ded.x, d = byId('sdDate').value, reason = byId('sdReason').value, note = String(byId('sdNote').value || '').trim().slice(0, 200) || null;
    dedErr('');
    if (!u) return;
    if (!LG().okDate(d)) return dedErr('أدخل تاريخاً صحيحاً.');
    if (d > today()) return dedErr('تاريخ الخصم لا يكون بعد اليوم.');
    if (d < r.now.start) return dedErr('تاريخ الخصم قبل بداية الراتب.');
    var v = dedValue();
    if (S.ded.mode === 'days' && !v.days) return dedErr('عدد الأيام من نصف يوم إلى 31.');
    if (!(v.amount > 0)) return dedErr(S.ded.mode === 'days' ? 'لا راتب بهذا التاريخ — اختر «مبلغ».' : 'أدخل مبلغاً أكبر من صفر.');
    if (reason === 'other' && !note) return dedErr('اكتب سبب الخصم بالملاحظات.');
    if (S.ded.mode === 'days' && LG().overlapsAbsence(r.acc, d)
      && !await window.SyDialog.confirm({ title: 'غياب مسجَّل بهذا اليوم', message: 'لهذا الموظف غياب أو إجازة غير مدفوعة بتاريخ ' + dmy(d) + ' وخصمُها محسوب وحده. هل تريد تسجيل خصمٍ إضافي؟', confirmText: 'سجّل خصماً إضافياً', cancelText: 'إلغاء' })) return;
    var row = { date: d, amount: v.amount, currency: v.cur, days: v.days, reason: reason, note: note };
    S.busy = true;
    var btn = byId('sdSave'), old = btn.innerHTML; btn.disabled = true; btn.textContent = 'جارٍ الحفظ…';
    try {
      var q;
      if (x) q = await window.sb.from('staff_deductions').update(row).eq('id', x.id).eq('owner_id', u).select('id').single();
      else q = await window.sb.from('staff_deductions').insert(Object.assign({ owner_id: u, employee_id: r.id, created_by: await by() }, row)).select('id').single();
      if (q.error) throw q.error;
      var R = LG().reasonOf(reason)[1];
      audit(x ? 'employee.deduction_edit' : 'employee.deduction_add', r, (x ? 'تعديل خصم على ' : 'خصم على ') + r.name + ': ' + plainAmt(v.amount, v.cur) + ' (' + R + ') ' + dmy(d), row, x ? { date: x.date, amount: x.amount, currency: x.currency, days: x.days, reason: x.reason, note: x.note } : null);
      byId('staffDedModal').classList.remove('show'); S.ded = null;
      toast(x ? '✅ تم تعديل الخصم' : '✅ تم تسجيل الخصم');
      await load();
    } catch (e) { console.warn('staff deduction save:', e); dedErr('تعذّر الحفظ — تحقّق من الاتصال وحاول ثانيةً.'); }
    S.busy = false; btn.disabled = false; btn.innerHTML = old;
  }
  function dedById(id) { return ((S.data && S.data.deds) || []).filter(function (x) { return x.id === id; })[0] || null; }
  function dedEdit(id) { var x = dedById(id); if (x) dedOpen(x.employee_id, x); }
  async function dedDelete(id) {
    var x = dedById(id), u = uid(), r = x && find(x.employee_id);
    if (S.busy || !r || !u || readOnly()) return;
    if (!await window.SyDialog.confirm({ title: 'حذف الخصم', message: 'سيُحذف خصم ' + plainAmt(x.amount, x.currency) + ' بتاريخ ' + dmy(x.date) + ' ويعود إلى مستحقّ الموظف.', confirmText: 'حذف', cancelText: 'إلغاء', danger: true })) return;
    S.busy = true;
    try {
      var q = await window.sb.from('staff_deductions').delete().eq('id', id).eq('owner_id', u).select('id');
      if (q.error) throw q.error;
      if (!q.data || !q.data.length) throw new Error('not deleted');   // صفرُ صفوف ليس حذفاً
      audit('employee.deduction_delete', r, 'حذف خصم على ' + r.name + ': ' + plainAmt(x.amount, x.currency) + ' (' + LG().reasonOf(x.reason)[1] + ') ' + dmy(x.date), null, { date: x.date, amount: x.amount, currency: x.currency, days: x.days, reason: x.reason, note: x.note });
      toast('تم حذف الخصم'); await load();
    } catch (e) { console.warn('staff deduction delete:', e); toast('⚠️ تعذّر الحذف — تحقّق من الاتصال وحاول ثانيةً', true); }
    S.busy = false;
  }
  function dedClose() { byId('staffDedModal').classList.remove('show'); S.ded = null; }

  /* ── بدايةُ الراتب ── */
  function startOpen(id) {
    var r = find(id); if (!r || readOnly()) return;
    S.startId = id;
    byId('ssTitle').innerHTML = en('بداية الراتب', 'Salary start') + ' — ' + esc(r.name);
    byId('ssDate').value = r.acc.start || r.suggest || today();
    byId('ssErr').style.display = 'none';
    byId('staffStartModal').classList.add('show');
  }
  function startClose() { byId('staffStartModal').classList.remove('show'); S.startId = null; }
  async function startSave() {
    var r = find(S.startId), u = uid(), d = byId('ssDate').value, er = byId('ssErr');
    if (S.busy || !r || !u || readOnly()) return;
    er.style.display = 'none';
    if (!LG().okDate(d) || d < '2000-01-01' || d > LG().addDays(today(), 366)) { er.textContent = 'أدخل تاريخاً صحيحاً.'; er.style.display = 'block'; return; }
    S.busy = true;
    var btn = byId('ssSave'), old = btn.innerHTML; btn.disabled = true; btn.textContent = 'جارٍ الحفظ…';
    try {
      var q = await window.sb.from('clinic_employees').update({ salary_start: d }).eq('id', r.id).eq('owner_id', u).select('id, salary_start').single();
      if (q.error) throw q.error;
      audit('employee.salary_start', r, 'بداية راتب ' + r.name + ': ' + dmy(d), { salary_start: d }, { salary_start: r.acc.start });
      startClose(); toast('✅ تم حفظ بداية الراتب'); await load();
    } catch (e) { console.warn('staff salary start:', e); er.textContent = 'تعذّر الحفظ — تحقّق من الاتصال وحاول ثانيةً.'; er.style.display = 'block'; }
    S.busy = false; btn.disabled = false; btn.innerHTML = old;
  }

  /* ── Excel: ملخّصٌ لكل موظف ثم حركاتُه ── */
  function rows(m) {
    var out = [['الموظف', 'التاريخ', 'البيان', 'المبلغ', 'العملة', 'الرصيد', 'ملاحظات']];
    m.list.forEach(function (r) {
      if (!r.now) { out.push([r.name, '', 'لم تُحدَّد بداية الراتب', '', '', '', '']); return; }
      r.now.rows.forEach(function (x) { var t = rowText(x); out.push([r.name, x.date, t[0], x.amt, lbl(x.cur), x.bal, t[2]]); });
      Object.keys(r.now.books).forEach(function (c) { var b = r.now.books[c]; out.push([r.name, m.day, 'الرصيد حتى اليوم — ' + (b.balance > 0 ? 'عليك للموظف' : b.balance < 0 ? 'لك (مقدّم)' : 'مسدَّد'), '', lbl(c), b.balance, '']); });
      out.push([]);
    });
    return out;
  }
  async function exportXlsx() {
    if (!S.model || !S.model.list.length) { toast('لا بيانات للتصدير بعد'); return; }
    var all = rows(S.model);
    try {
      var k = await window.SyDentXlsx.save({ headers: all[0], rows: all.slice(1), filename: 'رواتب-الموظفين-' + S.model.day, sheetName: 'رواتب الموظفين', cols: [{ wch: 20 }, { wch: 12 }, { wch: 36 }, { wch: 14 }, { wch: 8 }, { wch: 14 }, { wch: 30 }] });
      toast(k === 'xlsx' ? '⬇️ تم تصدير ملف Excel' : '⬇️ تعذّر Excel — صُدّر ملف TSV بديل');
    } catch (e) { console.error('staff export:', e); toast('⚠️ تعذّر التصدير', true); }
  }

  /* الرجوعُ بزرّ المتصفح بعد تسجيل دفعة: الصفحةُ المحفوظة تعرض رصيداً قديماً */
  if (window.addEventListener) window.addEventListener('pageshow', function (e) { if (e.persisted && S.data) { S.data = null; draw(); } });

  /* التبويبُ المفتوح يتحدّث بهدوء، والمغلقُ يُجلب من جديد عند فتحه */
  async function live() {
    if (typeof rptTab === 'undefined' || rptTab !== 'staff') { S.data = null; return; }
    if (S.data && !S.data.loading && !S.data.failed) await load(true); else if (!S.data || S.data.failed) { S.data = null; draw(); }
  }
  function knows(id) { var d = S.data || {}; return [d.emps, d.payouts, d.deds].some(function (l) { return (l || []).some(function (x) { return x.id === id; }); }); }

  window.SyRptStaff = { draw: draw, reload: function () { S.data = null; draw(); }, live: live, knows: knows, allowed: allowed, model: model, render: render, rows: rows, exportXlsx: exportXlsx, _s: S };
  window.staffPay = pay; window.staffStatement = statement; window.staffStatementClose = closeStatement; window.staffStatementPrint = printStatement;
  window.staffDedOpen = function (id) { dedOpen(id); }; window.staffDedMode = dedMode; window.staffDedCalc = dedCalc; window.staffDedSave = dedSave; window.staffDedEdit = dedEdit; window.staffDedDelete = dedDelete; window.staffDedClose = dedClose;
  window.staffStartOpen = startOpen; window.staffStartSave = startSave; window.staffStartClose = startClose;
})();
/* SYDENT_RPT_STAFF_END */
