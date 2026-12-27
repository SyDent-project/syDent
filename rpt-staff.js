/* SYDENT_RPT_STAFF_START — تبويبُ «💵 رواتب الموظفين» بصفحة التقارير (M295 · 23/12/2026)
   ─────────────────────────────────────────────────────────────
   لكل موظفٍ براتبٍ شهري: ما استحقّه حتى اليوم · الخصومُ والغياب · ما دُفع له · والباقي: «عليك» أو «لك (مقدّم)» · والباقي لآخر الشهر.
   ومنه: كشفُ الحساب (طباعة) · خصمٌ على الموظف (مبلغٌ أو أيام) بتعديله وحذفه · بدايةُ الراتب.

   العقد (لا يُخالَف):
   • كلُّ رقمٍ من staff-ledger.js — لا معادلةَ هنا. فلاترُ الصفحة لا تخصّ هذا التبويب: السطرُ الأعلى «حتى اليوم» دائماً، وتحته فترةٌ بأسهمها.
   • «دورةُ الدفع» (M297 · 26/12/2026) أسبوعي/شهري لكل موظف: تختار الفترةَ المعروضة وفترةَ «تسجيل دفعة» وحدهما. الراتبُ شهري بالحالتين
     والرصيدُ واحد، فالتبديلُ بأي يومٍ لا يغيّر رقماً. وبالأسبوعي سطرُ الشهر يبقى ظاهراً.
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
  var S = { data: null, seq: 0, list: [], busy: false, ded: null, startId: null, openId: null, view: {}, stmtAll: false };
  var STMT_MAX = 12;   // الكشفُ يفتح على آخر 12 فترة، والأقدمُ بضغطة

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
    var out = { loading: false, failed: false, emps: [], docs: {}, payouts: [], deds: [], leaves: null, clinic: '' };
    try {
      if (window.SyDentLock && typeof window.SyDentLock.loadEmployees === 'function') { try { await window.SyDentLock.loadEmployees(); } catch (e0) {} }
      if (!allowed()) throw new Error('not allowed');
      var rs = await Promise.all([
        window.sb.from('clinic_employees').select('id, name, role, doctor_id, is_active, created_at, provider_type, compensation_model, monthly_salary, salary_currency, salary_start, salary_history, pay_cycle, sort_order').eq('owner_id', u).limit(500),
        window.sb.from('clinic_doctors').select('id, name').eq('owner_id', u).limit(500),
        window.SyDentFetchAll(function () { return window.sb.from('provider_payouts').select('id, provider_id, employee_id, period_start, period_end, paid_at, amount, currency, notes, payment_method, cash_source, breakdown_salary, breakdown_share, breakdown_bonus, created_at').eq('owner_id', u); }),
        window.SyDentFetchAll(function () { return window.sb.from('staff_deductions').select('id, employee_id, date, amount, currency, days, reason, note, created_by, created_at').eq('owner_id', u); }),
        window.SyStaffLeaves.load(u, true),
        window.sb.from('clinic_settings').select('clinic_name').eq('owner_id', u).maybeSingle()   // لرأس المطبوع وحده: فشلُه لا يمنع الأرقام
      ]);
      for (var i = 0; i < 4; i++) if (rs[i].error) throw rs[i].error;
      if (!rs[4] || !rs[4].ok) throw new Error('staff_leaves');
      out.emps = rs[0].data || []; (rs[1].data || []).forEach(function (x) { out.docs[x.id] = x.name; });
      out.payouts = rs[2].data || []; out.deds = rs[3].data || []; out.leaves = rs[4]; out.clinic = (rs[5] && rs[5].data && rs[5].data.clinic_name) || '';
    } catch (e) { console.warn('staff salaries:', e); out.failed = true; }
    if (seq !== S.seq) return;
    if (quiet && out.failed) return;
    S.data = out;
    draw();
  }

  /* نموذجُ التبويب: صفٌّ لكل موظف — صافٍ من البيانات (يُختبر وحده) */
  function model(d, day) {
    var list = [];
    d.emps.forEach(function (e) {
      if (e.role === 'owner') return;
      var mine = d.payouts.filter(function (p) { return p.employee_id ? p.employee_id === e.id : (!!e.doctor_id && p.provider_id === e.doctor_id); });
      var acc = LG().account(e, { payouts: mine, leaves: d.leaves.byEmp[e.id] || [], deductions: d.deds.filter(function (x) { return x.employee_id === e.id; }),
        workDays: window.SyStaffLeaves.workDaysOf(d.leaves.sched[e.id], d.leaves.clinicDays) });
      var active = e.is_active !== false, name = (e.doctor_id && d.docs[e.doctor_id]) || e.name || '';
      var row = { id: e.id, emp: e, name: name, type: TYPES[e.provider_type] || TYPES[e.role === 'doctor' ? 'doctor' : 'secretary'], active: active, acc: acc, payTo: e.doctor_id && d.docs[e.doctor_id] !== undefined ? e.doctor_id : e.id,
        hybrid: e.compensation_model === 'hybrid', now: null, periods: null, months: null, suggest: null, paidMonth: { SYP: 0, USD: 0 } };
      if (acc.start) {
        row.now = LG().build(acc, day);
        row.now.rows.forEach(function (r) { if (r.kind === 'pay' && r.date >= day.slice(0, 8) + '01') row.paidMonth[r.cur] += -r.amt; });
        var open = Object.keys(row.now.books).some(function (c) { return row.now.books[c].balance !== 0; });
        if (!(active && (LG().salaried(e) || acc.history.length)) && !open) return;
        if (active && !LG().salaried(e) && !open) return;
        row.periods = LG().periods(acc, acc.cycle, day); row.months = acc.cycle === 'month' ? row.periods : LG().periods(acc, 'month', day);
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
    return { day: day, list: list, sum: sum };
  }

  /* ── الرسم ── */
  function bag(b) { var a = ['SYP', 'USD'].filter(function (c) { return Math.abs(b[c]) >= 0.005; }); return a.length ? a.map(function (c) { return money(b[c], c); }).join(' · ') : '<span class="sl-n">0</span>'; }
  /* net = ما استحقّه بعد الغياب والخصم. سالبٌ ⇒ الخصمُ نفسُه زاد عن المستحقّ، فهو دينٌ عنده لا دفعةٌ مقدَّمة */
  function state(bal, net) { return bal > 0 ? ['owe', 'عليك', 'You owe'] : bal < 0 ? (net < 0 ? ['adv', 'لك عند الموظف', 'Owed to you'] : ['adv', 'لك (مقدّم)', 'Paid ahead']) : ['ok', 'مسدَّد', 'Settled']; }
  function stateOf(b) { return state(b.balance, b.earned - b.absence - b.deduct); }

  /* ── الفترات (أسبوع/شهر) ── */
  function isWeek(p) { return p.cycle === 'week'; }
  function rng(p) { return dm(p.from) + ' ← ' + dm(p.to); }   // ملتصقٌ بكلمةٍ عربية دائماً: مبدّلُ اللغة لا يستبدل نصّاً بلا حرفٍ عربي
  function pName(p) {
    if (p.state === 'now') return isWeek(p) ? ['هذا الأسبوع', 'This week'] : ['هذا الشهر', 'This month'];
    return isWeek(p) ? ['أسبوع', 'Week'] : ['شهر ' + p.to.slice(5, 7) + '/' + p.to.slice(0, 4), 'Month ' + p.to.slice(5, 7) + '/' + p.to.slice(0, 4)];
  }
  function pTitle(p) { var n = pName(p); return isWeek(p) || p.state === 'now' ? [n[0] + ' ' + rng(p), n[1] + ' ' + dm(p.from) + ' → ' + dm(p.to)] : n; }
  /* أسطرُ الفترة بعملتها الأصلية، بترتيب المعادلة: راتب − غياب − خصومات ± مرحّل − مدفوع = الباقي. [وسم، إنجليزي، قيمةٌ بإشارتها، صنف] */
  function pLines(p) {
    var b = p.main, W = isWeek(p), out = [], days = p.rows.reduce(function (t, r) { return r.kind === 'salary' && r.cur === p.cur ? t + r.days : t; }, 0);
    var total = W ? 7 : +LG().monthEnd(p.to).slice(8), part = days && days < total;
    out.push([(W ? 'راتب الأسبوع' : 'راتب الشهر') + (part ? ' (' + daysAr(days) + ' من ' + total + ')' : W && days ? ' (' + daysAr(days) + ')' : ''),
      (W ? 'Week’s salary' : 'Month’s salary') + (part ? ' (' + num(days) + ' of ' + total + ' days)' : W && days ? ' (' + daysEn(days) + ')' : ''), b.earned, 'salary']);
    if (b.absence) out.push(['غياب وإجازة غير مدفوعة', 'Absence and unpaid leave', -b.absence, 'absence']);
    if (b.deduct) out.push(['خصومات', 'Deductions', -b.deduct, 'deduct']);
    if (b.open) out.push(b.open > 0 ? ['باقٍ من قبل', 'Left from before', b.open, 'open'] : ['مدفوع مقدّماً من قبل', 'Paid ahead before', b.open, 'open']);
    /* دفعةٌ تمتدّ لما بعد الفترة (شهرٌ دُفع كلُّه يُعرض بالأسابيع · أسبوعٌ يعبر الشهر) لا تُنسب إلى الفترة وحدها */
    var ps = p.rows.filter(function (r) { return r.kind === 'pay' && r.cur === p.cur; }), long = ps.filter(function (r) { return r.past; }), o = long.length === 1 && ps.length === 1 ? long[0].payout : null;
    out.push((o ? ['دفعت عن ' + dm(o.period_start || p.from) + ' ← ' + dm(o.period_end), 'Paid for ' + dm(o.period_start || p.from) + ' → ' + dm(o.period_end)]
      : long.length ? ['دفعت (منها دفعة تمتد لما بعده)', 'Paid (one payment runs past it)']
      : [W ? 'دفعت عن هذا الأسبوع' : 'دفعت عن هذا الشهر', W ? 'Paid for this week' : 'Paid for this month']).concat([b.paid ? -b.paid : 0, 'pay']));
    return out;
  }
  /* 27/12/2026 — أسبوعٌ بين شهرين: راتبُه مفصولٌ بينهما، فيُفهم لماذا «الباقي لآخر الأسبوع» غيرُ «الباقي لآخر الشهر» (سؤالُ المالك:
     3,361 و2,877 ⇒ الفرقُ 484 راتبُ يوم 01/01). من أسطر الدفتر نفسها فالمجموعُ = راتبُ الأسبوع حرفياً. أقلُّ من شهرين براتب ⇒ [] */
  function monthSplit(p) {
    var out = [];
    if (!isWeek(p) || p.from.slice(0, 7) === p.to.slice(0, 7)) return out;
    p.rows.forEach(function (r) {
      if (r.kind !== 'salary' || r.cur !== p.cur) return;
      var k = r.from.slice(0, 7), o = out[out.length - 1];
      if (!o || o.key !== k) out.push(o = { key: k, name: k.slice(5) + '/' + k.slice(0, 4), first: r.from, days: 0, amt: 0 });
      o.days += r.days; o.amt += r.amt;
    });
    return out.length > 1 ? out : [];
  }
  function splitHtml(p) {
    var L = monthSplit(p);
    return !L.length ? '' : '<div class="sl-sub split">' + en('راتب الأسبوع بين شهرين: ', 'The week’s salary spans two months: ') + L.map(function (o) {
      var one = o.days === 1;
      return '<span class="sl-bit">' + en('شهر ' + o.name + ' (' + (one ? 'يوم ' + dm(o.first) : daysAr(o.days)) + ')', o.name + ' (' + (one ? 'day ' + dm(o.first) : daysEn(o.days)) + ')') + ' <b>' + num2(o.amt) + '</b></span>';
    }).join('') + '</div>';
  }
  /* الزيادةُ كلُّها أيامٌ تالية دُفع عنها أصلاً، لا مبلغٌ زائد */
  function isAhead(p) { var b = p.main; return b.close < 0 && -b.close <= b.ahead + (p.cur === 'USD' ? 0.02 : 1); }
  function pClose(p) {
    var v = p.main.close, W = isWeek(p);
    if (isAhead(p)) return W ? ['مدفوع عن الأيام التي بعده', 'Paid for the days after it'] : ['مدفوع عن أيام من الشهر التالي', 'Paid for days of the next month'];
    if (v < 0) return ['زيادة تُحسم مما بعده', 'Extra, comes off what follows'];
    if (!v) return ['الباقي', 'Left'];
    return p.state === 'past' ? [W ? 'الباقي بنهاية الأسبوع' : 'الباقي بنهاية الشهر', W ? 'Left at the end of the week' : 'Left at the end of the month']
      : [W ? 'الباقي لآخر الأسبوع' : 'الباقي لآخر الشهر', W ? 'Left to the end of the week' : 'Left to the end of the month'];
  }
  /* حالُ الفترة من `due` (ما لم تسدّه أيُّ دفعة) لا من رصيدها: شهرٌ دُفع باقيه لاحقاً ليس «غير مدفوع» */
  function pTag(p) {
    var b = p.main, net = b.earned - b.absence - b.deduct;
    if (p.state === 'next') return !(b.due < net) ? ['now', 'لم تبدأ بعد', 'Not started yet'] : b.due > 0 ? ['adv', 'مدفوعة جزئياً مقدّماً', 'Partly paid in advance'] : ['adv', 'مدفوعة مقدّماً', 'Paid in advance'];
    if (b.due > 0) return p.state === 'now' ? ['now', 'جارية', 'Running'] : b.due < net ? ['owe', 'مسدَّدة جزئياً', 'Partly settled'] : ['owe', 'غير مدفوعة', 'Not paid'];
    if (!(net > 0)) return p.state === 'now' ? null : ['ok', 'لا مستحقّ', 'Nothing due'];   // راتبٌ متوقّف: الباقي القديم بسطره ولا وسم
    return p.state === 'past' && b.close > 0 ? ['ok', 'سُدِّدت لاحقاً', 'Paid later'] : ['ok', 'مسدَّدة', 'Settled'];
  }
  function others(p) { return Object.keys(p.books).filter(function (c) { return c !== p.cur; }).map(function (c) { return p.books[c]; }); }
  function otherBits(o) {
    return [['راتب', 'Salary', o.earned], ['غياب', 'Absence', o.absence], ['خصومات', 'Deductions', o.deduct], [o.open > 0 ? 'باقٍ من قبل' : 'مدفوع مقدّماً من قبل', o.open > 0 ? 'Left from before' : 'Paid ahead before', Math.abs(o.open)], ['دفعت', 'Paid', o.paid]].filter(function (q) { return q[2]; })
      .concat([o.close < 0 ? ['زيادة', 'Extra', -o.close] : ['الباقي', 'Left', o.close]]);
  }
  function tag(p) { var t = pTag(p); return !t ? '' : '<span class="sl-tag ' + t[0] + '" data-en="' + esc(t[2]) + '">' + t[1] + '</span>'; }
  function signed(v, c) { return '<span class="sl-n" dir="ltr">' + (v < 0 ? '−' : '') + num(Math.abs(v)) + '</span> <span>' + esc(lbl(c)) + '</span>'; }
  function viewIdx(r) {
    var L = r.periods, i, want = S.view[r.id];
    if (want) for (i = 0; i < L.length; i++) if (L[i].from === want) return i;
    return homeIdx(L);
  }
  function homeIdx(L) {   // الحالية، وإلا آخرُ ماضية، وإلا الأولى (راتبٌ يبدأ لاحقاً)
    var i;
    for (i = 0; i < L.length; i++) if (L[i].state === 'now') return i;
    for (i = L.length - 1; i > 0 && L[i].state === 'next'; i--);
    return i;
  }
  function monthOf(r, day) { return r.months.filter(function (m) { return m.from <= day && day <= m.to; })[0] || null; }
  var CHEV = '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M15 5l-7 7 7 7"/></svg>';
  function periodHtml(r, m) {
    var i = viewIdx(r), L = r.periods, p = L[i], b = p.main, id = esc(r.id), W = isWeek(p), n = pName(p), c = pClose(p), h;
    var seg = function (k, ar, e) { var on = r.acc.cycle === k; return '<button type="button" class="' + (on ? 'on' : '') + '" aria-pressed="' + on + '" onclick="staffCycle(\'' + id + '\',\'' + k + '\')">' + en(ar, e) + '</button>'; };
    h = '<div class="sl-cycle"><span data-en="Pay cycle">دورة الدفع</span><div class="sl-cyc">' + seg('week', 'أسبوعي', 'Weekly') + seg('month', 'شهري', 'Monthly') + '</div></div>'
      + '<div class="sl-nav"><button type="button" class="sl-prev" data-nav="-1" aria-label="الفترة السابقة"' + (i ? '' : ' disabled') + ' onclick="staffNav(\'' + id + '\',-1)">' + CHEV + '</button>'
      + '<div class="sl-pname"><b>' + en(n[0], n[1]) + '</b><small>' + en('من ' + dmy(p.from) + ' إلى ' + dmy(p.to), dmy(p.from) + ' → ' + dmy(p.to)) + '</small></div>'
      + '<button type="button" class="sl-next" data-nav="1" aria-label="الفترة التالية"' + (i < L.length - 1 ? '' : ' disabled') + ' onclick="staffNav(\'' + id + '\',1)">' + CHEV + '</button></div>';
    h += '<div class="sl-lines">' + pLines(p).map(function (x) { return '<div class="sl-line ' + x[3] + '"><span data-en="' + esc(x[1]) + '">' + esc(x[0]) + '</span><span class="v">' + signed(x[2], p.cur) + '</span></div>'; }).join('')
      + '<div class="sl-line close"><span><span data-en="' + esc(c[1]) + '">' + c[0] + '</span> ' + tag(p) + '</span><span class="v">' + money(Math.abs(b.close), p.cur) + '</span></div></div>';
    others(p).forEach(function (o) {   // فترةٌ تبدّلت فيها عملةُ الراتب: حركةُ العملة الأخرى بسطرها
      h += '<div class="sl-sub other">' + en('وبعملة أخرى', 'And in another currency') + ' (<span>' + esc(lbl(o.cur)) + '</span>): ' + otherBits(o).map(function (q) { return '<span class="sl-bit">' + en(q[0], q[1]) + ' <b>' + num2(q[2]) + '</b></span>'; }).join('') + '</div>';
    });
    var T = r.now.main, later = L.reduce(function (t, q) { return q.from > p.to && q.books[p.cur] ? t + q.books[p.cur].paid : t; }, 0);
    if (p.state === 'now') {
      if (b.close > 0 && T.cur === p.cur && T.balance > 0 && T.balance < b.close) h += '<div class="sl-sub">' + en('منه مستحقّ حتى اليوم: ', 'Of it, due as of today: ') + money(T.balance, T.cur) + '</div>';
      if (later > 0) h += '<div class="sl-sub">' + en('ودفعت عن فترة لاحقة: ', 'And you paid for a later period: ') + money(later, p.cur) + '</div>';
      if (b.close < 0 && !isAhead(p)) h += '<div class="rt-note">' + en('تُحسم من الرواتب القادمة وحدها.', 'It comes off the coming salaries by itself.') + '</div>';
    } else if (i !== homeIdx(L)) h += '<button type="button" class="sl-back" onclick="staffNav(\'' + id + '\',0)">' + en('عودة للفترة الحالية', 'Back to the current period') + '</button>';
    h += splitHtml(p);   // بعد «منه مستحقّ» (يخصّ الباقي) وفوق سطر الشهر الذي يُقارَن به
    if (W) {   // الاتفاقُ شهري: رقمُ الشهر يبقى أمام العين بالأسبوعي أيضاً
      var M = monthOf(r, p.state === 'now' ? m.day : p.to), x = M && M.main;
      if (M && x) h += '<div class="sl-sub month">' + en('شهر ' + M.to.slice(5, 7) + '/' + M.to.slice(0, 4) + ': ', 'Month ' + M.to.slice(5, 7) + '/' + M.to.slice(0, 4) + ': ') + pLines(M).map(function (q) { return q[2] || q[3] === 'salary' ? '<span class="sl-bit">' + en(q[3] === 'pay' ? 'دفعت' : q[0], q[3] === 'pay' ? 'Paid' : q[1]) + ' <b>' + num2(Math.abs(q[2])) + '</b></span>' : ''; }).join('')
        + '<span class="sl-bit">' + en(pClose(M)[0], pClose(M)[1]) + ' <b>' + num2(Math.abs(x.close)) + '</b></span></div>';
    }
    return h;
  }
  function num2(v) { return '<span class="sl-n" dir="ltr">' + num(v) + '</span>'; }
  function stat(cls, ar, e, val, subAr, subEn) {
    return '<div class="stat-card' + (cls ? ' ' + cls : '') + '"><div class="lbl" data-en="' + esc(e) + '">' + ar + '</div><div class="val rt-val-sm">' + val + '</div><div class="sub" data-en="' + esc(subEn) + '">' + subAr + '</div></div>';
  }
  function cardHtml(r, m) {
    var e = r.emp, head = '<div class="sl-head"><div class="sl-who"><b>' + esc(r.name) + '</b><small>' + en(r.type[0], r.type[1])
      + (r.active ? '' : ' · <span class="sl-off" data-en="Inactive">معطّل</span>') + '</small></div>';
    var id = esc(r.id);
    if (!r.now) {
      return '<div class="rt-card sl-card" data-staff="' + id + '">' + head + '<div class="sl-sal">' + salaryTxt(e.monthly_salary, e.salary_currency) + '</div></div>'
        + '<div class="sl-setup"><div data-en="Set the first day the salary counts from, and the balance is worked out from it. Payments for earlier periods stay out.">حدّد أول يوم يُحسب منه الراتب ليظهر الرصيد. الدفعات عن فتراتٍ قبله لا تدخل.</div>'
        + '<button type="button" class="btn btn-primary btn-sm" onclick="staffStartOpen(\'' + id + '\')">📅 ' + en('تحديد بداية الراتب', 'Set the salary start') + '</button></div></div>';
    }
    var b = r.now.main, st = stateOf(b), sal = LG().salaryAt(r.acc, m.day), soon = r.now.start > m.day && !b.balance;   // soon: حسابٌ لم يبدأ — لا «مسدَّد»
    var h = '<div class="rt-card sl-card" data-staff="' + id + '">' + head + '<div class="sl-sal">' + (sal.amount > 0 ? salaryTxt(sal.amount, sal.cur) + ' ' + en('بالشهر', 'a month') : en('الراتب متوقّف', 'Salary stopped'))
      + '<button type="button" class="sl-start" onclick="staffStartOpen(\'' + id + '\')">' + en('من ' + dmy(r.now.start), 'from ' + dmy(r.now.start)) + ' ✎</button></div></div>'
      + (soon ? '<div class="sl-bal ok"><span>' + en('يبدأ الحساب في ' + dmy(r.now.start), 'The account starts on ' + dmy(r.now.start)) + '</span></div>' : '<div class="sl-bal ' + st[0] + '"><span data-en="' + st[2] + (b.balance ? ' as of today' : '') + '">' + st[1] + (b.balance ? ' حتى اليوم' : '') + '</span><b>' + money(Math.abs(b.balance), b.cur) + '</b></div>')
      + periodHtml(r, m)
      + (soon ? '' : '<div class="sl-sub total">' + en('منذ البداية حتى اليوم: ', 'From the start to today: ') + '<span class="sl-bit">' + en('استحقّ', 'Earned') + ' <b>' + num2(b.earned) + '</b></span>'
      + (b.absence ? '<span class="sl-bit">' + en('غياب', 'Absence') + ' <b>' + num2(b.absence) + '</b></span>' : '') + (b.deduct ? '<span class="sl-bit">' + en('خصومات', 'Deductions') + ' <b>' + num2(b.deduct) + '</b></span>' : '')
      + '<span class="sl-bit">' + en('دفعت', 'Paid') + ' <b>' + num2(b.paid) + '</b></span></div>');
    r.now.foreign.forEach(function (f) {
      h += '<div class="rt-note sl-warn">⚠️ ' + (f.balance < 0 ? en('دُفع بعملةٍ غير عملة الراتب ولم يُحسم منه:', 'Paid in a currency other than the salary’s, not taken off it:') : en('باقٍ من راتبٍ سابق بعملةٍ أخرى:', 'Left from an earlier salary in another currency:')) + ' <b>' + money(Math.abs(f.balance), f.cur) + '</b></div>';
    });
    if (r.hybrid) h += '<div class="rt-note" data-en="Salary part only — the production share is on the «Dentists» tab.">جزء الراتب فقط — نسبة الإنتاج في تبويب «الأطباء والمستحقات».</div>';
    return h + '<div class="sy-acts sl-acts">'
      + (r.active || Object.keys(r.now.books).some(function (c) { return r.now.books[c].balance > 0; }) ? '<button type="button" class="sy-act sy-act-primary" onclick="staffPay(\'' + id + '\')">💸 ' + en('تسجيل دفعة', 'Record a payment') + '</button>' : '')
      + '<button type="button" class="sy-act" onclick="staffDedOpen(\'' + id + '\')">➖ ' + en('خصم', 'Deduct') + '</button>'
      + '<button type="button" class="sy-act" onclick="staffStatement(\'' + id + '\')">📒 ' + en('الكشف', 'Statement') + '</button></div></div>';
  }
  function salaryTxt(a, c) { return Number(a) > 0 ? en('راتب', 'Salary') + ' ' + money(a, c === 'USD' ? 'USD' : 'SYP') : en('لا راتب محدَّد', 'No salary set'); }
  function render(m) {
    var h = '<div class="summary-row rt-summary">'
      + stat(m.sum.owe.SYP || m.sum.owe.USD ? 'orange' : 'green', 'عليك للموظفين', 'You owe staff', bag(m.sum.owe), 'رواتب مستحقّة حتى اليوم', 'salaries due as of today')
      + stat('blue', 'لك عند الموظفين', 'Owed to you', bag(m.sum.adv), 'دُفع مقدّماً أو خصمٌ زاد عن المستحقّ', 'paid ahead, or deducted beyond what was earned')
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
    var o = r.payout, sp = o.period_start && o.period_end;
    return ['دفعة' + (sp ? ' عن ' + dm(o.period_start) + ' ← ' + dm(o.period_end) : ''), 'Payment' + (sp ? ' for ' + dm(o.period_start) + ' → ' + dm(o.period_end) : ''), o.notes || ''];
  }
  function balTxt(v, c) { var s = state(v); return v === 0 ? en(s[1], s[2]) : en(v > 0 ? 'عليك' : 'لك', v > 0 ? 'you owe' : 'ahead') + ' <span class="sl-n" dir="ltr">' + num(Math.abs(v)) + '</span>'; }
  function stmtRows(p) {
    var multi = Object.keys(p.books).length > 1, b = p.main;
    var open = b.open ? '<tr class="sl-open"><td>' + dmy(p.from) + '</td><td>' + (b.open > 0 ? en('باقٍ من قبل', 'Left from before') : en('مدفوع مقدّماً من قبل', 'Paid ahead before')) + '</td><td class="num"></td><td class="num">' + balTxt(b.open, b.cur) + '</td></tr>' : '';
    return open + p.rows.map(function (x) {
      var t = rowText(x), acts = '';
      if (x.kind === 'deduct') acts = '<div class="sl-rowacts"><div class="sy-acts"><button type="button" class="sy-act" onclick="staffDedEdit(\'' + esc(x.deduction.id) + '\')">✏️ ' + en('تعديل', 'Edit') + '</button><button type="button" class="sy-act sy-act-danger" onclick="staffDedDelete(\'' + esc(x.deduction.id) + '\')">🗑️ ' + en('حذف', 'Delete') + '</button></div></div>';
      return '<tr class="sl-' + x.kind + '"><td>' + dmy(x.date) + '</td><td>' + en(t[0], t[1]) + (x.kind === 'pay' && window.SyDentPayMethods && x.payout.payment_method ? ' · <span>' + esc(window.SyDentPayMethods.label(x.payout.payment_method)) + '</span>' : '')
        + (t[2] ? '<div class="sub">' + esc(t[2]) + '</div>' : '') + acts + '</td><td class="num ' + (x.amt < 0 ? 'neg' : 'pos') + '"><span class="sl-n" dir="ltr">' + (x.amt < 0 ? '−' : '+') + num(Math.abs(x.amt)) + '</span>' + (multi ? ' ' + esc(lbl(x.cur)) : '') + '</td>'
        + '<td class="num">' + balTxt(x.bal, x.cur) + '</td></tr>';
    }).join('');
  }
  function chips(r) {
    var b = r.now.main, st = stateOf(b);
    var c = function (ar, e, v, k) { return '<div class="ledger-chip' + (k ? ' ' + k : '') + '"><div class="v">' + v + '</div><div class="l" data-en="' + esc(e) + '">' + ar + '</div></div>'; };
    return c('استحقّ', 'Earned', money(b.earned, b.cur)) + (b.absence ? c('غياب', 'Absence', money(b.absence, b.cur)) : '') + (b.deduct ? c('خصومات', 'Deductions', money(b.deduct, b.cur)) : '') + c('دفعت', 'You paid', money(b.paid, b.cur)) + c(st[1], st[2], money(Math.abs(b.balance), b.cur), 'sl-' + st[0]);
  }
  var THEAD = '<thead><tr><th data-en="Date">التاريخ</th><th data-en="Details">البيان</th><th class="num" data-en="Amount">المبلغ</th><th class="num" data-en="Balance">الرصيد</th></tr></thead>';
  /* المعروضُ من الفترات: الأحدثُ أولاً، وآخر 12 (عدا المقدَّمة) حتى يُطلب الأقدم */
  function stmtPeriods(r) { var L = r.periods.slice().reverse(), next = L.filter(function (p) { return p.state === 'next'; }).length; return S.stmtAll ? L : L.slice(0, next + STMT_MAX); }
  function fillStatement(id, first) {
    var r = find(id); if (!r || !r.now) return false;
    var body = byId('staffStmtBody'), open = {};
    if (first) open[r.periods[viewIdx(r)].from] = 1;
    else Array.prototype.forEach.call(body.querySelectorAll('details.sl-per[open]'), function (d) { open[d.getAttribute('data-per')] = 1; });
    byId('staffStmtTitle').innerHTML = '📒 ' + en('كشف حساب', 'Statement') + ' — ' + esc(r.name);
    var bonus = r.now.bonus.SYP || r.now.bonus.USD, L = stmtPeriods(r), more = r.periods.length - L.length;
    body.innerHTML = '<div class="ledger-chips sl-chips">' + chips(r) + '</div>'
      + '<div class="sl-stmt-sub">' + en('من ' + dmy(r.now.start) + ' حتى اليوم. اضغط أي فترة لترى حركاتها.', 'From ' + dmy(r.now.start) + ' to today. Tap a period to see its entries.') + '</div>'
      + L.map(function (p) {
        var t = pTitle(p), c = pClose(p), k = esc(p.from);
        return '<details class="sl-per" data-per="' + k + '"' + (open[p.from] ? ' open' : '') + '><summary><span class="sl-per-n">' + en(t[0], t[1]) + '</span>' + tag(p)
          + '<span class="sl-per-v">' + en('دفعت', 'Paid') + ' <b>' + num2(p.main.paid) + '</b> ' + en('من', 'of') + ' <b>' + num2(p.main.earned - p.main.absence - p.main.deduct) + '</b> <span>' + esc(lbl(p.cur)) + '</span></span></summary>'
          + '<table class="data-table ledger-tbl sl-tbl">' + THEAD + '<tbody>' + stmtRows(p) + '</tbody><tfoot><tr><td colspan="3">' + en(c[0], c[1]) + '</td><td class="num"><b>' + num2(Math.abs(p.main.close)) + '</b></td></tr></tfoot></table>'
          + '<button type="button" class="btn btn-outline btn-sm sl-slip" onclick="staffSlip(\'' + esc(r.id) + '\',\'' + k + '\')">🖨️ ' + en('قسيمة الراتب', 'Payslip') + '</button></details>';
      }).join('')
      + (more > 0 ? '<button type="button" class="btn btn-outline btn-sm sl-more" onclick="staffStmtAll()">' + en('عرض الفترات الأقدم (' + more + ')', 'Show earlier periods (' + more + ')') + '</button>' : '')
      + (bonus ? '<div class="rt-note">' + en('مكافآت دُفعت ولا تُحسم من الراتب:', 'Bonuses paid, not taken off the salary:') + ' ' + bag(r.now.bonus) + '</div>' : '')
      + (r.now.before ? '<div class="rt-note">' + en('حركات عن فتراتٍ قبل بداية الراتب لا تدخل: ' + r.now.before, 'Entries for periods before the salary start, left out: ' + r.now.before) + '</div>' : '');
    return true;
  }
  function stmtAll() { S.stmtAll = true; if (S.openId) fillStatement(S.openId); }
  function statement(id) { var r0 = find(id); S.stmtAll = false; if (r0 && r0.periods) S.stmtAll = stmtPeriods(r0).indexOf(r0.periods[viewIdx(r0)]) < 0;   // المعروضةُ بالبطاقة تظهر بالكشف ولو قديمة
    if (!fillStatement(id, true)) return; S.openId = id; byId('staffStmtModal').classList.add('show'); }
  function closeStatement() { S.openId = null; byId('staffStmtModal').classList.remove('show'); }
  /* ── الطباعة: كشفٌ كامل أو قسيمةُ فترةٍ واحدة. بصيغةٍ يقرؤها الموظف («المدفوع» لا «دفعت») ── */
  var TD = 'padding:7px 8px;border:1px solid #ccc;';
  function printDoc(r, title, sub, inner) {
    var html = '<div style="font-family:\'Noto Kufi Arabic\',Cairo,Tahoma,sans-serif;color:#000;direction:rtl;padding:20px;max-width:760px;margin:0 auto;"><div style="text-align:center;margin-bottom:18px;border-bottom:2px solid #0284c7;padding-bottom:12px;">'
      + ((S.data && S.data.clinic) ? '<div style="font-size:15px;font-weight:700;color:#333;margin-bottom:6px;">' + esc(S.data.clinic) + '</div>' : '')
      + '<div style="font-size:22px;font-weight:800;color:#0a1628;">' + title + '</div><div style="font-size:13px;color:#444;margin-top:4px;">' + esc(r.name) + ' — ' + esc(r.type[0]) + '</div>'
      + '<div style="font-size:12px;color:#666;margin-top:6px;">' + sub + '</div></div>' + inner
      + '<div style="display:grid;grid-template-columns:1fr 1fr;gap:40px;margin-top:44px;font-size:12px;break-inside:avoid;"><div style="border-top:1px solid #999;padding-top:6px;">توقيع الموظف</div><div style="border-top:1px solid #999;padding-top:6px;">توقيع الإدارة</div></div>'
      + '<div style="margin-top:26px;font-size:11px;color:#888;text-align:center;">SyDent — تم الإنشاء في ' + window.SyDT.numDate(new Date()) + ' ' + window.SyDT.time12(new Date()) + '</div></div>';
    var w = window.open('', '_blank', 'width=900,height=700');
    if (!w) { toast('⚠️ اسمح بالنوافذ المنبثقة في المتصفح', true); return; }
    w.document.write('<!DOCTYPE html><html lang="ar" dir="rtl"><head><meta charset="UTF-8"><title>' + title + ' ' + esc(r.name) + '</title><link href="/fonts/noto-kufi-arabic.css" rel="stylesheet"><style>body{margin:0;}tr{break-inside:avoid;}</style></head><body>' + html + '</body></html>');
    w.document.close(); setTimeout(function () { w.print(); }, 600);
  }
  function pv(v, c) { return '<span dir="ltr">' + (v < 0 ? '−' : '') + num(Math.abs(v)) + '</span> ' + esc(lbl(c)); }
  function salLine(r) { var s = LG().salaryAt(r.acc, r.now.upto); return s.amount > 0 ? 'الراتب الشهري: ' + pv(s.amount, s.cur) + ' · ' : ''; }
  function printStatement() {
    var r = find(S.openId); if (!r || !r.now) return;
    var b = r.now.main, L = stmtPeriods(r).reverse(), box = function (l, v) { return '<div style="border:1px solid #ccc;border-radius:6px;padding:8px;text-align:center;"><div style="font-size:15px;font-weight:800;">' + v + '</div><div style="font-size:10px;color:#666;margin-top:2px;">' + l + '</div></div>'; };
    var cards = [box('استحقّ', pv(b.earned, b.cur))]; if (b.absence) cards.push(box('غياب', pv(b.absence, b.cur))); if (b.deduct) cards.push(box('خصومات', pv(b.deduct, b.cur)));
    cards.push(box('المدفوع', pv(b.paid, b.cur)), box(b.balance < 0 ? 'مدفوع زيادة' : 'الباقي للموظف حتى اليوم', pv(Math.abs(b.balance), b.cur)));
    printDoc(r, 'كشف راتب موظف', salLine(r) + 'من ' + dmy(L[0].from) + ' حتى ' + dmy(r.now.upto),
      '<div style="display:grid;grid-template-columns:repeat(' + cards.length + ',1fr);gap:10px;margin-bottom:16px;">' + cards.join('') + '</div>'
      + '<table style="width:100%;border-collapse:collapse;font-size:11px;"><thead><tr style="background:#f3f4f6;"><th style="' + TD + '">التاريخ</th><th style="' + TD + '">البيان</th><th style="' + TD + '">المبلغ</th><th style="' + TD + '">الباقي للموظف</th></tr></thead><tbody>'
      + L.map(function (p) {
        return '<tr style="background:#eef6fb;font-weight:700;"><td colspan="3" style="' + TD + '">' + pTitle(p)[0] + (pTag(p) ? ' — ' + pTag(p)[1] : '') + (p.state === 'now' ? ' (محسوبة حتى نهايتها)' : '') + '</td><td style="' + TD + 'text-align:left;">' + (p.main.open ? 'من قبل ' + pv(p.main.open, p.cur) : '') + '</td></tr>'
          + p.rows.map(function (x) {
            var t = rowText(x);
            return '<tr><td style="' + TD + '">' + dmy(x.date) + '</td><td style="' + TD + '">' + esc(t[0]) + (t[2] ? '<div style="font-size:9.5px;color:#666;">' + esc(t[2]) + '</div>' : '') + '</td><td style="' + TD + 'text-align:left;"><span dir="ltr">' + (x.amt < 0 ? '−' : '+') + num(Math.abs(x.amt)) + '</span> ' + esc(lbl(x.cur)) + '</td><td style="' + TD + 'text-align:left;">' + pv(x.bal, x.cur) + '</td></tr>';
          }).join('');
      }).join('') + '</tbody></table>');
  }
  function slip(id, from) {
    var r = find(id), p = r && r.periods && r.periods.filter(function (x) { return x.from === from; })[0]; if (!p) return;
    var W = isWeek(p), b = p.main, T = r.now.main;
    var line = function (l, v, strong) { return '<tr' + (strong ? ' style="background:#f3f4f6;font-weight:800;font-size:14px;"' : '') + '><td style="' + TD + '">' + l + '</td><td style="' + TD + 'text-align:left;white-space:nowrap;">' + v + '</td></tr>'; };
    var det = p.rows.filter(function (x) { return x.kind !== 'salary' || x.cur !== p.cur; });
    printDoc(r, W ? 'قسيمة راتب أسبوعية' : 'قسيمة راتب شهرية', salLine(r) + 'الفترة: من ' + dmy(p.from) + ' إلى ' + dmy(p.to),
      '<table style="width:100%;border-collapse:collapse;font-size:13px;">' + pLines(p).map(function (x) { return line(x[3] === 'pay' ? 'المدفوع' : esc(x[0]), pv(x[2], p.cur)); }).join('')
      + line(b.close < 0 ? 'مدفوع زيادة، يُحسم من الفترة التالية' : 'الباقي للموظف', pv(Math.abs(b.close), p.cur), true)
      + others(p).map(function (o) { return line((o.close < 0 ? 'مدفوع زيادة' : 'الباقي للموظف') + ' بعملة أخرى', pv(Math.abs(o.close), o.cur), true); }).join('') + '</table>'
      + (p.state === 'past' ? '' : '<div style="font-size:11px;color:#666;margin-top:6px;">الفترة لم تنتهِ بعد، والراتب محسوب حتى نهايتها.</div>')
      + (det.length ? '<div style="font-size:13px;font-weight:700;margin:18px 0 6px;">تفاصيل الفترة</div><table style="width:100%;border-collapse:collapse;font-size:11.5px;">' + det.map(function (x) {
        var t = rowText(x); return '<tr><td style="' + TD + 'white-space:nowrap;">' + dmy(x.date) + '</td><td style="' + TD + '">' + esc(t[0]) + (t[2] ? '<div style="font-size:10px;color:#666;">' + esc(t[2]) + '</div>' : '') + '</td><td style="' + TD + 'text-align:left;white-space:nowrap;">' + pv(x.amt, x.cur) + '</td></tr>'; }).join('') + '</table>' : '')
      + '<div style="font-size:12px;color:#444;margin-top:16px;">منذ ' + dmy(r.now.start) + ' حتى ' + dmy(r.now.upto) + ': استحقّ ' + pv(T.earned - T.absence - T.deduct, T.cur) + ' · المدفوع ' + pv(T.paid, T.cur) + ' · ' + (T.balance < 0 ? 'مدفوع زيادة ' : 'الباقي ') + pv(Math.abs(T.balance), T.cur) + '</div>');
  }

  /* ── الفترةُ المعروضة ودورةُ الدفع ── */
  function nav(id, step) {
    var r = find(id); if (!r || !r.periods) return;
    if (!step) delete S.view[id];
    else { var q = r.periods[viewIdx(r) + step]; if (!q) return; S.view[id] = q.from; }
    var el = document.querySelector('[data-staff="' + id + '"]'); if (!el) return;
    el.outerHTML = cardHtml(r, S.model);   // بطاقتُه وحدها، والتركيزُ يبقى على سهمه
    var b = document.querySelector('[data-staff="' + id + '"] [data-nav="' + (step || 1) + '"]'); if (b && !b.disabled) b.focus();
  }
  async function cycle(id, c) {
    var r = find(id), u = uid(); if (!r || !r.periods || S.busy || !u || readOnly() || r.acc.cycle === c) return;
    S.busy = true;
    try {
      var q = await window.sb.from('clinic_employees').update({ pay_cycle: c }).eq('id', id).eq('owner_id', u).select('id, pay_cycle').single();
      if (q.error) throw q.error;
      audit('employee.pay_cycle', r, 'دورة دفع راتب ' + r.name + ': ' + (c === 'week' ? 'أسبوعي' : 'شهري'), { pay_cycle: c }, { pay_cycle: r.acc.cycle });
      ((S.data && S.data.emps) || []).forEach(function (e) { if (e.id === id) e.pay_cycle = c; });
      delete S.view[id]; draw();
      toast(c === 'week' ? '✅ صار الدفع أسبوعياً — الرصيد كما هو' : '✅ صار الدفع شهرياً — الرصيد كما هو');
    } catch (e) { console.warn('staff pay cycle:', e); toast('⚠️ تعذّر الحفظ — تحقّق من الاتصال وحاول ثانيةً', true); }
    S.busy = false;
  }
  /* الفترةُ الحالية: النافذةُ تختارها بدورة الموظف وزرُّها مضاء. فترةٌ أخرى معروضة: تُمرَّر بتاريخيها */
  function payUrl(r) {
    var p = r.periods && r.periods[viewIdx(r)];
    return 'payouts.html?action=new&provider=' + encodeURIComponent(r.payTo) + (p && p.state !== 'now' ? '&from=' + p.from + '&to=' + p.to : '');
  }
  function pay(id) { var r = find(id); if (!r || readOnly()) return; window.location.href = payUrl(r); }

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

  /* ── Excel: ملخّصٌ لكل موظف · فتراتُه · حركاتُه ── */
  function rows(m) {
    var out = [['الموظف', 'التاريخ', 'البيان', 'المبلغ', 'العملة', 'الرصيد', 'ملاحظات']];
    m.list.forEach(function (r) {
      if (!r.now) { out.push([r.name, '', 'لم تُحدَّد بداية الراتب', '', '', '', '']); return; }
      r.now.rows.forEach(function (x) { var t = rowText(x); out.push([r.name, dmy(x.date), t[0], x.amt, lbl(x.cur), x.bal, t[2]]); });
      Object.keys(r.now.books).forEach(function (c) { var b = r.now.books[c]; out.push([r.name, dmy(m.day), 'الرصيد حتى اليوم — ' + (b.balance > 0 ? 'عليك للموظف' : stateOf(b)[1]), '', lbl(c), b.balance, '']); });
      out.push([]);
    });
    return out;
  }
  function sheets(m) {
    var sum = [], per = [], mv = rows(m);
    m.list.forEach(function (r) {
      if (!r.now) { sum.push([r.name, r.type[0], Number(r.emp.monthly_salary) || 0, lbl(r.emp.salary_currency === 'USD' ? 'USD' : 'SYP'), '', '', '', '', '', '', '', 'لم تُحدَّد بداية الراتب']); return; }
      var sal = LG().salaryAt(r.acc, m.day);
      Object.keys(r.now.books).forEach(function (c) { var b = r.now.books[c]; sum.push([r.name, r.type[0], c === sal.cur ? sal.amount : '', lbl(c), r.acc.cycle === 'week' ? 'أسبوعي' : 'شهري', dmy(r.now.start), b.earned, b.absence, b.deduct, b.paid, b.balance, stateOf(b)[1]]); });
      r.periods.forEach(function (p) { Object.keys(p.books).forEach(function (c) { var b = p.books[c]; per.push([r.name, dmy(p.from), dmy(p.to), b.open, b.earned, b.absence, b.deduct, b.paid, b.close, lbl(c), c === p.cur && pTag(p) ? pTag(p)[1] : '']); }); });
    });
    var w = function (a) { return a.map(function (n) { return { wch: n }; }); };
    return [{ name: 'ملخص', headers: ['الموظف', 'العمل', 'الراتب الشهري', 'العملة', 'دورة الدفع', 'بداية الراتب', 'استحقّ حتى اليوم', 'غياب', 'خصومات', 'دفعت', 'الرصيد', 'الحالة'], rows: sum, cols: w([20, 16, 14, 8, 11, 13, 16, 10, 10, 12, 12, 18]) },
      { name: 'الفترات', headers: ['الموظف', 'من', 'إلى', 'مرحّل من قبل', 'الراتب', 'غياب', 'خصومات', 'دفعت', 'الباقي', 'العملة', 'الحالة'], rows: per, cols: w([20, 12, 12, 14, 12, 10, 10, 12, 12, 8, 16]) },
      { name: 'الحركات', headers: mv[0], rows: mv.slice(1), cols: w([20, 12, 36, 14, 8, 14, 30]) }];
  }
  async function exportXlsx() {
    if (!S.model || !S.model.list.length) { toast('لا بيانات للتصدير بعد'); return; }
    try {
      var k = await window.SyDentXlsx.save({ sheets: sheets(S.model), filename: 'رواتب-الموظفين-' + S.model.day });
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
  /* «حتى اليوم» يتبع اليوم: صفحةٌ بقيت مفتوحةً لبعد منتصف الليل تُحسب من جديد ببياناتها نفسها */
  function tick() { if (S.model && S.data && !S.data.loading && !S.data.failed && typeof rptTab !== 'undefined' && rptTab === 'staff' && S.model.day !== today()) draw(); }
  if (window.setInterval) window.setInterval(tick, 60000);
  if (window.addEventListener) window.addEventListener('focus', tick);
  function knows(id) { var d = S.data || {}, lv = (d.leaves && d.leaves.byEmp) || {}; return [d.emps, d.payouts, d.deds].concat(Object.keys(lv).map(function (k) { return lv[k]; })).some(function (l) { return (l || []).some(function (x) { return x.id === id; }); }); }

  window.SyRptStaff = { draw: draw, reload: function () { S.data = null; draw(); }, live: live, knows: knows, allowed: allowed, model: model, render: render, rows: rows, sheets: sheets, tick: tick, exportXlsx: exportXlsx, _s: S, _split: monthSplit };
  window.staffPay = pay; window.staffStatement = statement; window.staffStatementClose = closeStatement; window.staffStatementPrint = printStatement;
  window.staffDedOpen = function (id) { dedOpen(id); }; window.staffDedMode = dedMode; window.staffDedCalc = dedCalc; window.staffDedSave = dedSave; window.staffDedEdit = dedEdit; window.staffDedDelete = dedDelete; window.staffDedClose = dedClose;
  window.staffNav = nav; window.staffCycle = cycle; window.staffSlip = slip; window.staffStmtAll = stmtAll;
  window.staffStartOpen = startOpen; window.staffStartSave = startSave; window.staffStartClose = startClose;
})();
/* SYDENT_RPT_STAFF_END */
