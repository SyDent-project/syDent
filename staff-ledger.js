/* SYDENT_STAFF_LEDGER_START — رصيدُ راتب الموظف (M295 · 23/12/2026)
   ─────────────────────────────────────────────────────────────
   يجيب: «أديش استحقّ · أديش دفعت · أديش عليّ وأديش إلي» لموظفٍ براتبٍ شهري يُدفع له أسبوعياً أو مقدّماً.
   دفترٌ جارٍ واحد (#570) تقرؤه صفحةُ التقارير (تبويب «رواتب الموظفين») وصفحةُ الرواتب — لا معادلةَ ثانية.

   العقد (لا يُخالَف):
   • الراتبُ يُستحق يوماً بيوم من «بداية الراتب» (`salary_start`) بأيام كل شهرٍ الفعلية (قاعدةُ SyDentPayroll: الشهرُ الكامل = الراتب).
     الراتبُ الساري بكل يوم من `salary_history`؛ سجلٌّ فارغ ⇒ الراتبُ الحالي. بلا بدايةٍ ⇒ لا حساب (null) — لا رقمَ يُخترع.
   • المدفوع = جزءُ الراتب من كل دفعة (SyDentPayroll.payoutParts) بيوم تسديدها — المكافأةُ وحصّةُ الإنتاج خارجه.
     دفعةٌ عن فترةٍ انتهت قبل البداية لا تدخل (وتُعدّ بـ`before`).
   • الغيابُ والإجازةُ غيرُ المدفوعة يُنقصان المستحق: راتبُ الشهر ÷ أيامُ دوام الشهر لكل يومِ دوام (معادلةُ SyStaffLeaves.deduction).
     شهرٌ ناقص (بدأ أو انتهى الراتبُ ضمنه): ما استحقّه منه ÷ أيامُ دوامه فيه — من غاب أيامَه كلَّها رصيدُه صفرٌ لا دين (24/12/2026).
   • الخصم (`staff_deductions`) يُنقص المستحق بتاريخه. ليس دفعةً ولا مصروفاً.
   • الرصيد = المستحق − الغياب − الخصومات − المدفوع: موجبٌ ⇒ على العيادة («عليك») · سالبٌ ⇒ مقدَّم («لك»).
   • العملةُ بُعدُ قسمة: دفترٌ لكل عملة، ودفعةٌ بغير عملة الراتب تُعلَن ولا تُدمج.
   • الفترات (`periods` · M297 · 26/12/2026): الدفترُ نفسُه مقسوماً أسابيعَ (سبت ← جمعة) أو أشهراً. «دورةُ الدفع» عرضٌ: تبديلُها لا يغيّر رصيداً.
     الدفعةُ بفترتها هنا (كاقتراح الدفعة #627) لا بيوم تسديدها. مرحّلٌ + راتب − غياب − خصومات − مدفوع = الباقي، وهو مرحّلُ التالية.
   • نقيّ: لا قاعدة ولا DOM. المجاميعُ والصفوفُ تقفل حرفياً (تقريبٌ تراكمي لا تقريبُ كل صف).
   ───────────────────────────────────────────────────────────── */
(function () {
  'use strict';
  if (window.SyStaffLedger) return;

  var REASONS = [['late', 'تأخير', 'Late arrival'], ['violation', 'مخالفة', 'Rule violation'], ['damage', 'ضرر أو نقص', 'Damage or shortage'], ['other', 'سبب آخر', 'Other reason']];
  function reasonOf(k) { for (var i = 0; i < REASONS.length; i++) if (REASONS[i][0] === k) return REASONS[i]; return REASONS[REASONS.length - 1]; }

  function PR() { return window.SyDentPayroll; }
  function LV() { return window.SyStaffLeaves; }
  function ok(s) { return PR().salaryFraction(s, s) > 0; }          // تاريخٌ موجود فعلاً بصيغة YYYY-MM-DD
  function iso(d) { return d.toISOString().slice(0, 10); }           // d مبنيّ بـUTC دائماً هنا
  function utc(s) { return new Date(Date.UTC(+s.slice(0, 4), +s.slice(5, 7) - 1, +s.slice(8, 10))); }
  function addDays(s, n) { var d = utc(s); d.setUTCDate(d.getUTCDate() + n); return iso(d); }
  function dayCount(a, b) { return Math.round((utc(b) - utc(a)) / 86400000) + 1; }
  function dim(s) { return PR().daysInMonth(+s.slice(0, 4), +s.slice(5, 7) - 1); }
  function monthEnd(s) { return s.slice(0, 8) + String(dim(s)).padStart(2, '0'); }
  function curOf(c) { return c === 'USD' ? 'USD' : 'SYP'; }
  function cycleOf(c) { return c === 'week' ? 'week' : 'month'; }
  /* الفترةُ التي فيها اليوم d: الأسبوعُ من السبت إلى الجمعة (عُرفُ المنصّة — periodPreset بصفحة المستحقات) أو الشهر */
  function periodOf(cycle, d) {
    if (cycle !== 'week') return { from: d.slice(0, 8) + '01', to: monthEnd(d) };
    var sat = addDays(d, -((utc(d).getUTCDay() + 1) % 7));
    return { from: sat, to: addDays(sat, 6) };
  }
  /* اليومُ المحلي لطابعٍ زمني (#629) */
  function localDay(ts) {
    if (!ts) return '';
    var d = new Date(ts); if (isNaN(d.getTime())) return '';
    return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
  }

  function cleanHistory(h) {
    if (typeof h === 'string') { try { h = JSON.parse(h); } catch (e) { h = []; } }
    if (!Array.isArray(h)) return [];
    var out = h.filter(function (e) { return e && ok(String(e.from || '')) && isFinite(Number(e.amount)) && Number(e.amount) >= 0; })
      .map(function (e) { return { from: String(e.from), amount: Number(e.amount), cur: curOf(e.cur) }; });
    out.sort(function (a, b) { return a.from < b.from ? -1 : a.from > b.from ? 1 : 0; });
    return out;
  }
  /* إعادةُ تأريخ آخر تغييرٍ للراتب: يسري من `from` ويحلّ محلّ ما بعده */
  function redateLast(h, from) {
    var c = cleanHistory(h);
    if (!c.length || !ok(from)) return c;
    var last = c.pop();
    return c.filter(function (e) { return e.from < from; }).concat([{ from: from, amount: last.amount, cur: last.cur }]);
  }

  /* emp = صفُّ clinic_employees. الراتبُ الحالي 0 لمعطَّلٍ أو نموذجٍ بلا راتب (مرآةُ _staff_salary_track). */
  function salaried(e) { return !!e && (e.compensation_model === 'salary' || e.compensation_model === 'hybrid'); }
  function account(emp, o) {
    o = o || {};
    var active = emp.is_active !== false;
    return { id: emp.id, model: emp.compensation_model || 'none', start: ok(String(emp.salary_start || '')) ? String(emp.salary_start) : null,
      cur: curOf(emp.salary_currency), current: (active && salaried(emp)) ? (Number(emp.monthly_salary) || 0) : 0, history: cleanHistory(emp.salary_history),
      cycle: cycleOf(emp.pay_cycle), payouts: o.payouts || [], leaves: o.leaves || [], deductions: o.deductions || [], workDays: o.workDays || null };
  }
  function salaryAt(acc, d) {
    var h = acc.history;
    if (!h.length) return { amount: acc.current, cur: acc.cur };
    var e = h[0];
    for (var i = 0; i < h.length && h[i].from <= d; i++) e = h[i];
    return e;
  }
  /* مقاطعُ [from, to] بلا تغيّرِ شهرٍ ولا راتب ⇒ fn(a, b, راتب) */
  function eachSpan(acc, from, to, fn) {
    var a = from;
    for (var guard = 0; a <= to && guard < 5000; guard++) {
      var b = monthEnd(a); if (b > to) b = to;
      acc.history.forEach(function (e) { if (e.from > a && e.from <= b) b = addDays(e.from, -1); });
      fn(a, b, salaryAt(acc, a)); a = addDays(b, 1);
    }
  }
  function accrued(acc, from, to, cur) {
    var sum = 0;
    if (!ok(from) || !ok(to)) return 0;
    eachSpan(acc, from, to, function (a, b, s) { if (s.cur === cur) sum += s.amount * dayCount(a, b) / dim(a); });   // cur-ok: عملةٌ واحدة بالشرط نفسه (s.cur === cur)
    return sum;
  }
  /* جزءُ الراتب من دفعة. بلا تفصيلٍ لموظفٍ لم يعد براتب ⇒ الراتبُ أولاً حتى مستحقّ فترتها يومَها */
  function parts(acc, po) {
    var c = curOf(po.currency), due = function (p) { return PR().roundCur(accrued(acc, p.period_start < acc.start ? acc.start : p.period_start, p.period_end, c), c); };   // ما قبل البداية ليس راتباً مستحقاً
    var model = acc.model;
    if (model !== 'salary' && model !== 'hybrid') model = due(po) > 0 ? 'hybrid' : 'none';
    return PR().payoutParts(po, model, due);
  }
  function salaryPart(acc, po) { return parts(acc, po).salary; }
  /* نصيبُ الشهر من الراتب بعملةٍ واحدة: ما يُستحق عن أيامه المدفوعة منذ البداية، وأيامُ الدوام ضمنها موزونةً براتبها */
  function monthPart(acc, d, cur) {
    var lo = d.slice(0, 8) + '01', out = { earned: 0, weight: 0, work: 0, days: 0 };
    if (acc.start && lo < acc.start) lo = acc.start;
    eachSpan(acc, lo, monthEnd(d), function (a, b, s) {
      if (s.cur !== cur || !(s.amount > 0)) return;
      var n = LV().countDays(a, b, acc.workDays), k = dayCount(a, b);
      out.earned += s.amount * k / dim(a); out.weight += s.amount * n; out.work += n; out.days += k;   // cur-ok: عملةٌ واحدة بالشرط فوقه (s.cur !== cur ⇒ خروج)
    });
    return out;
  }
  /* راتبُ يومِ دوامٍ واحد بذلك التاريخ (خصمُ الأيام والغياب). شهرٌ كامل = الراتب ÷ أيام دوامه؛ شهرٌ ناقص = ما استحقّه منه ÷
     أيامُ دوامه فيه ⇒ مجموعُ أيام الدوام = المستحقُّ حرفياً، فالغيابُ الكامل صفر. `share` = المقسومُ على `base` كما يُعرض */
  function dayRate(acc, d) {
    var s = salaryAt(acc, d), m = monthPart(acc, d, s.cur), amt = m.weight > 0 ? s.amount * m.earned / m.weight : 0;
    return { amount: amt, cur: s.cur, base: m.work, share: amt * m.work, partial: m.days > 0 && m.days < dim(d) };
  }
  function absences(acc, upto, cycle) {   // cycle='week' ⇒ السطرُ لا يعبر أسبوعاً (بعد الشهر) فيقع كلُّه بفترةٍ واحدة
    var out = [], seen = {};   // اليومُ يُخصم مرّةً واحدة ولو سُجّل بسطرين متداخلين (الواجهةُ تمنع التداخل، والقاعدةُ لا تمنعه)
    (acc.leaves || []).forEach(function (l) {
      if (!LV().DEDUCT[l.kind] || !ok(l.date_from) || !ok(l.date_to)) return;
      var a = l.date_from < acc.start ? acc.start : l.date_from, end = l.date_to > upto ? upto : l.date_to;
      while (a <= end) {
        var me = monthEnd(a), wk = cycle === 'week' ? periodOf('week', a).to : me; if (wk < me) me = wk; if (me > end) me = end;
        var first = '', last = '', n = 0, sum = {};
        for (var d = a; d <= me; d = addDays(d, 1)) {
          if (seen[d] || !LV().countDays(d, d, acc.workDays)) continue;
          seen[d] = 1;
          var r = dayRate(acc, d);
          if (r.amount <= 0) continue;
          if (!first) first = d;
          last = d; n++; sum[r.cur] = (sum[r.cur] || 0) + r.amount;
        }
        Object.keys(sum).forEach(function (c) { out.push({ date: last, kind: 'absence', from: first, to: last, days: n, cur: c, raw: sum[c], leave: l }); });
        a = addDays(me, 1);
      }
    });
    return out;
  }
  function overlapsAbsence(acc, d) {
    return (acc.leaves || []).some(function (l) { return LV().DEDUCT[l.kind] && l.date_from <= d && d <= l.date_to; });
  }

  /* الدفترُ حتى `upto` ضمناً ⇒ null بلا بداية. o.exclude = دفعةٌ تُعدَّل الآن · o.byPeriod = الدفعاتُ بفترتها لا بيوم
     تسديدها (كلُّ دفعةٍ بدأت فترتُها حتى `upto`) — لاقتراح دفعةٍ عن فترة: مقدَّمُ الشهر القادم لا يُنقص هذا الشهر (#627) */
  function build(acc, upto, o) {
    o = o || {};
    if (!acc || !acc.start || !ok(upto)) return null;
    var ev = [], before = 0, bonus = { SYP: 0, USD: 0 };
    (acc.payouts || []).forEach(function (po) {
      if (o.exclude && po.id === o.exclude) return;
      var day = localDay(po.paid_at) || po.period_start || '';
      if (!day) return;
      if (o.byPeriod && po.period_start ? po.period_start > upto : day > upto) return;
      if (po.period_end ? po.period_end < acc.start : day < acc.start) { before++; return; }
      var c = curOf(po.currency);
      bonus[c] += PR().hasBreakdown(po) ? (Number(po.breakdown_bonus) || 0) : 0;
      var amt = salaryPart(acc, po);
      if (amt > 0) ev.push({ date: day > upto ? upto : day, kind: 'pay', cur: c, amt: -amt, payout: po, day: day });
    });
    (acc.deductions || []).forEach(function (x) {
      if (!ok(String(x.date || '')) || x.date > upto) return;
      if (x.date < acc.start) { before++; return; }
      ev.push({ date: x.date, kind: 'deduct', cur: curOf(x.currency), amt: -(Number(x.amount) || 0), deduction: x });
    });
    ev = ev.concat(absences(acc, upto));
    var ORD = { absence: 1, deduct: 2, pay: 3 };
    ev.sort(function (a, b) {
      if (a.date !== b.date) return a.date < b.date ? -1 : 1;
      if (ORD[a.kind] !== ORD[b.kind]) return ORD[a.kind] - ORD[b.kind];
      var x = String((a.payout || a.deduction || {}).paid_at || (a.payout || a.deduction || {}).created_at || ''), y = String((b.payout || b.deduction || {}).paid_at || (b.payout || b.deduction || {}).created_at || '');
      return x < y ? -1 : x > y ? 1 : 0;
    });
    var books = {}, rows = [], raw = {};
    function book(c) { if (!books[c]) { books[c] = { cur: c, earned: 0, absence: 0, deduct: 0, paid: 0, balance: 0 }; raw[c] = { earned: 0, absence: 0 }; } return books[c]; }
    function push(row, field, amount) {   // amount موجبٌ يزيد خانتَه؛ الرصيدُ يُعاد من الخانات فلا ينجرف
      var c = row.cur, b = book(c), R = PR().roundCur;
      if (field === 'earned' || field === 'absence') { raw[c][field] += amount; var t = R(raw[c][field], c); amount = R(t - b[field], c); b[field] = t; }
      else b[field] = R(b[field] + amount, c);
      b.balance = R(b.earned - b.absence - b.deduct - b.paid, c);
      row.amt = field === 'earned' ? amount : -amount; row.bal = b.balance;
      rows.push(row);
    }
    var cursor = acc.start;
    function accrueTo(d) {
      if (d > upto) d = upto;
      if (cursor > d) return;
      eachSpan(acc, cursor, d, function (a, b, s) {
        if (s.amount > 0) push({ date: b, kind: 'salary', from: a, to: b, days: dayCount(a, b), cur: s.cur, monthly: s.amount }, 'earned', s.amount * dayCount(a, b) / dim(a));
      });
      cursor = addDays(d, 1);
    }
    ev.forEach(function (e) {
      accrueTo(e.date);
      if (e.kind === 'absence') push(e, 'absence', e.raw);
      else push(e, e.kind === 'pay' ? 'paid' : 'deduct', -e.amt);
    });
    accrueTo(upto);
    var cur = salaryAt(acc, upto).cur;
    book(cur);
    return { upto: upto, start: acc.start, cur: cur, main: books[cur], books: books, rows: rows, before: before, bonus: bonus,
      foreign: Object.keys(books).filter(function (c) { return c !== cur && (books[c].balance !== 0); }).map(function (c) { return books[c]; }) };
  }

  /* الدفترُ نفسُه مقسوماً فتراتٍ (أسابيع أو أشهر) من البداية حتى اليوم، وبعده فتراتُ كل دفعةٍ مقدَّمة حتى نهايتها. كلُّ فترةٍ بعملتها:
     { from, to, full, days, state: 'past'|'now'|'next', cur, main, books: { عملة: { open, earned, absence, deduct, paid, close, due } }, rows }.
     • open + earned − absence − deduct − paid = close حرفياً، وclose = build(…, to, byPeriod) نفسُه.
     • ahead = راتبُ الأيام التي بعد الفترة وتغطّيها دفعةٌ بدأت فيها أو قبلها (أسبوعٌ يعبر الشهر · شهرٌ يُعرض أسابيع): للشرح وحده.
     • due = غيرُ المسدَّد من مستحقّ الفترة: الدفعةُ تسدّ فترتَها أولاً، وما زاد يسدّ أقدمَ باقٍ ثم ما بعده ⇒ مجموعُ due = الباقي
       الأخير (أو صفرٌ لمن دُفع له مقدّماً). فلا تُعرض فترةٌ «غير مدفوعة» سدّها مبلغٌ لاحق، ولا يفرق أسبوعيٌّ عن شهري.
     فترةٌ بلا حركةٍ ليست الحالية لا تُدرج. بلا بداية ⇒ null. */
  function periods(acc, cycle, today) {
    if (!acc || !acc.start || !ok(today)) return null;
    cycle = cycleOf(cycle);
    var R = PR().roundCur, pays = [], last = today > acc.start ? today : acc.start;
    (acc.payouts || []).forEach(function (po) {
      var day = localDay(po.paid_at) || po.period_start || '', at = po.period_start || day;
      if (!ok(at) || (po.period_end ? po.period_end < acc.start : day < acc.start)) return;
      var amt = salaryPart(acc, po);
      if (!(amt > 0)) return;
      if (at < acc.start) at = acc.start;
      var till = ok(String(po.period_end || '')) && po.period_end >= at ? po.period_end : at, cap = addDays(at, 366), upto = till > cap ? cap : till;
      if (upto > last) last = upto;   // كلُّ فترات الدفعة تُدرج، فتسدّها هي ولا يفيض باقيها على أسبوعٍ قديم
      pays.push({ at: at, end: till, day: day || at, cur: curOf(po.currency), amt: amt, payout: po });
    });
    pays.sort(function (a, b) { return a.at < b.at ? -1 : a.at > b.at ? 1 : a.day < b.day ? -1 : a.day > b.day ? 1 : String(a.payout.created_at || '') < String(b.payout.created_at || '') ? -1 : 1; });
    var end = periodOf(cycle, last).to, off = absences(acc, end, cycle), all = [], cum = {}, raw = {};
    var deds = (acc.deductions || []).filter(function (x) { return ok(String(x.date || '')) && x.date >= acc.start && x.date <= end; });
    deds.sort(function (a, b) { return a.date < b.date ? -1 : a.date > b.date ? 1 : 0; });
    function within(p, d) { return d >= p.from && d <= p.to; }
    for (var a = acc.start, guard = 0; a <= end && guard < 6000; guard++) {
      var f = periodOf(cycle, a), p = { from: a, to: f.to, full: f.from, days: dayCount(a, f.to), cycle: cycle, state: today > f.to ? 'past' : today < a ? 'next' : 'now', cur: salaryAt(acc, f.to).cur, books: {}, rows: [] };
      var book = function (c) {
        if (!cum[c]) { cum[c] = 0; raw[c] = { earned: 0, absence: 0, eT: 0, aT: 0 }; }
        return p.books[c] || (p.books[c] = { cur: c, open: cum[c], earned: 0, absence: 0, deduct: 0, paid: 0, close: cum[c], due: 0, ahead: 0 });
      };
      var add = function (row, field, v) {   // التقريبُ تراكمي كما بـbuild، فالسطورُ تقفل حرفياً
        var c = row.cur, b = book(c), r = raw[c], k = field === 'earned' ? 'eT' : 'aT';
        if (field === 'earned' || field === 'absence') { r[field] += v; var t = R(r[field], c); v = R(t - r[k], c); r[k] = t; }
        b[field] = R(b[field] + v, c);
        b.close = cum[c] = R(cum[c] + (field === 'earned' ? v : -v), c);
        row.amt = field === 'earned' ? v : -v; row.bal = b.close; p.rows.push(row);
      };
      eachSpan(acc, a, p.to, function (x, y, s) { if (s.amount > 0) add({ date: y, kind: 'salary', from: x, to: y, days: dayCount(x, y), cur: s.cur, monthly: s.amount }, 'earned', s.amount * dayCount(x, y) / dim(x)); });
      off.forEach(function (x) { if (within(p, x.date)) add({ date: x.date, kind: 'absence', from: x.from, to: x.to, days: x.days, cur: x.cur, leave: x.leave }, 'absence', x.raw); });
      deds.forEach(function (x) { if (within(p, x.date)) add({ date: x.date, kind: 'deduct', cur: curOf(x.currency), deduction: x }, 'deduct', Number(x.amount) || 0); });
      pays.forEach(function (x) {
        if (within(p, x.at)) add({ date: x.day, kind: 'pay', cur: x.cur, payout: x.payout, past: x.end > p.to }, 'paid', x.amt);
        if (x.at <= p.to && x.end > p.to && (x.cur === p.cur || p.books[x.cur])) { var w = 0; eachSpan(acc, addDays(p.to, 1), x.end, function (i, j, s) { if (s.cur === x.cur) w += s.amount * dayCount(i, j) / dim(i); /* cur-ok: عملةُ الدفعة وحدها */ }); var bk = book(x.cur); bk.ahead = Math.max(bk.ahead, R(w, x.cur)); }
      });
      p.main = book(p.cur);
      all.push(p); a = addDays(p.to, 1);
    }
    Object.keys(cum).forEach(function (c) {
      var left = 0, bs = all.filter(function (p) { return p.books[c]; }).map(function (p) { var b = p.books[c]; b.due = R(b.earned - b.absence - b.deduct, c); if (b.due < 0) { left -= b.due; b.due = 0; } return { p: p, b: b }; });
      function fill(v, own) { bs.forEach(function (x) { if (!(v > 0) || !own(x.p)) return; var t = Math.min(v, x.b.due); x.b.due = R(x.b.due - t, c); v = R(v - t, c); }); return v; }
      pays.forEach(function (y) { if (y.cur === c) left += fill(y.amt, function (p) { return p.to >= y.at && p.from <= y.end; }); });
      fill(R(left, c), function () { return true; });
    });
    return all.filter(function (p) { return p.rows.length || p.state === 'now' || all.length === 1; });
  }

  window.SyStaffLedger = { periods: periods, periodOf: periodOf, cycleOf: cycleOf, REASONS: REASONS, reasonOf: reasonOf, account: account, salaried: salaried, build: build, salaryAt: salaryAt, dayRate: dayRate, accrued: accrued,
    salaryPart: salaryPart, parts: parts, overlapsAbsence: overlapsAbsence, cleanHistory: cleanHistory, redateLast: redateLast, monthEnd: monthEnd, addDays: addDays, localDay: localDay, okDate: ok };
})();
/* SYDENT_STAFF_LEDGER_END */
