/* SYDENT_RPT_IMP_START — تبويبُ «🔩 الزرعات» بصفحة التقارير (ج4-د · 20/12/2026)
   ─────────────────────────────────────────────────────────────
   يجيب: «كم زرعة وضعنا بالفترة، بأيّ نظام ومن أيّ طبيب؟ كم زرعة فشلت ولماذا — قبل التحميل أم بعده؟
   ومين المرضى يلي معهم زرعة من تشغيلة (Lot) معيّنة؟» (سجلّات الزرع بـ Dentrix/Curve · تتبّعُ التشغيلة عند سحبٍ من الشركة).

   العقد (لا يُخالَف):
   • المصدرُ **سجلُّ الزرعة** (`implant_log`): زرعةٌ بالفترة = تاريخُ زرعها (`placed_at`) داخلها؛ سجلٌّ بلا تاريخ زرع لا يُعدّ (ويُذكر عددُه).
   • **الطبيب** = طبيبُ جلسة الزرعة المنجزة لنفس المريض والسن (علاجٌ هدفُه `implant`، غيرُ متابعة) — الأقربُ إلى تاريخ الزرع.
   • **أُزيلت بالفترة** = `removed_at` داخلها. **فشلٌ متأخر** = حُمّلت قبل الإزالة (`loaded_at` ≤ الإزالة، أو تاجٌ على زرعة منجز
     على الموقع بين الوضع والإزالة) — القاعدةُ نفسُها بملف الزرع (pp-implant-file.js) · وإلا **فشلٌ مبكر**.
   • **النسبة** تُعرض من 5 زرعات فأكثر: ما أُزيل من زرعات الفترة حتى اليوم ÷ زرعاتُ الفترة.
   • **بحثُ Lot** على كل الزمن (لا الفترة): سجلُّ الزرعة (`lot_no`) وجلساتُ خدمات الموقع و«حفاظ السنخ» (`implant_lot`) — جزءٌ من النص.
   • النطاق: أطباءُ الصفحة الظاهرون (نفسُ قاعدة التبويبات الأخرى)؛ «كل العيادة» تشمل ما لا طبيبَ له. بحثُ Lot وحده بلا نطاق —
     سحبُ تشغيلةٍ يخصّ كلَّ مرضى العيادة.
   • صفرُ كتابة · لا رقمَ مالي · كلُّ نصٍّ من البيانات مهرَّب · الوسومُ بـ data-en.
   ───────────────────────────────────────────────────────────── */
(function () {
  'use strict';
  if (window.SyRptImp) return;

  var MIN_RATE = 5, LIST_MAX = 200, LOT_MAX = 100;
  var REASONS = [
    ['no_osseo', 'لم تندمج بالعظم', 'Did not integrate with the bone'], ['periimplantitis', 'التهاب حول الزرعة', 'Peri-implantitis'],
    ['fracture', 'كسر الزرعة أو أحد مكوّناتها', 'The implant or a part of it broke'], ['position', 'وضعية لا تصلح للتعويض', 'A position that cannot be restored'],
    ['pain', 'ألم أو خدر مستمر', 'Lasting pain or numbness'], ['patient', 'طلب المريض', 'The patient asked'], ['other', 'سبب آخر', 'Another reason']
  ];

  function esc(t) {
    return String(t == null ? '' : t).replace(/&/g, '&amp;').replace(/</g, '&lt;')
      .replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');
  }
  function str(v) { return v == null ? '' : String(v).replace(/\s+/g, ' ').trim(); }
  function ymd(v) { var s = str(v).slice(0, 10); return /^\d{4}-\d{2}-\d{2}$/.test(s) ? s : ''; }
  function inRange(d, from, to) { return !!d && (!from || d >= from) && (!to || d <= to); }
  function reasonOf(k) { for (var i = 0; i < REASONS.length; i++) if (REASONS[i][0] === k) return REASONS[i]; return REASONS[REASONS.length - 1]; }
  /* النظام: الماركةُ كما كُتبت، وتُجمَع بلا فرق حالة الأحرف ولا الفراغات */
  function brandKey(b) { return str(b).toLowerCase(); }
  function dmy(d) { return d ? d.slice(8, 10) + '/' + d.slice(5, 7) + '/' + d.slice(0, 4) : '—'; }
  function fmtN(n) { return (Math.round(n * 10) / 10).toString(); }

  /* جلساتُ الزرعة المنجزة لكل (مريض|سن) — غيرُ متابعة */
  function implantSessions(sessions, implantKeys) {
    var m = {};
    (sessions || []).forEach(function (s) {
      if (!s || s.parent_id || s.status !== 'completed' || !implantKeys[s.treatment_key]) return;
      var t = str(s.tooth_num);
      if (!/^[1-4][1-8]$/.test(t)) return;
      var k = s.patient_id + '|' + t;
      (m[k] = m[k] || []).push(s);
    });
    return m;
  }
  /* التيجانُ المنجزة على كل موقع (مريض|سن) — لتمييز الفشل المبكر من المتأخر */
  function crownDates(sessions, crownKeys, bridgeKeys) {
    var m = {};
    (sessions || []).forEach(function (s) {
      /* ج3 (28/12/2026): الزرعةُ دعامةُ جسر (ج2) تُحمَّل بجسرها — جلسةُ جسرٍ منجزة تضمّ السنَّ تُعدّ تحميلاً له (زرعةٌ بوحدة جسرٍ
         لا تكون إلا دعامة؛ ونافذةُ placed..removed عند القارئ تستبعد جسراً سبق الزرعة أو تلا إزالتها) */
      if (s && s.status === 'completed' && bridgeKeys && bridgeKeys[s.treatment_key] && str(s.tooth_num).indexOf(',') !== -1 && ymd(s.date)) {
        str(s.tooth_num).split(',').forEach(function (tn) { var kb = s.patient_id + '|' + str(parseInt(tn, 10)); (m[kb] = m[kb] || []).push(ymd(s.date)); });
        return;
      }
      if (!s || s.status !== 'completed' || !crownKeys[s.treatment_key]) return;
      var t = str(s.implant_site), d = ymd(s.date);
      if (!t || !d) return;
      var k = s.patient_id + '|' + t;
      (m[k] = m[k] || []).push(d);
    });
    return m;
  }
  function nearest(list, placed) {
    if (!list || !list.length) return null;
    if (!placed) return list[list.length - 1];
    var best = null, bd = Infinity;
    list.forEach(function (s) {
      var d = ymd(s.date); if (!d) return;
      var diff = Math.abs(Date.parse(d) - Date.parse(placed));
      if (diff < bd) { bd = diff; best = s; }
    });
    return best;
  }

  /* opts: { logs, sessions, implantKeys, crownKeys, patients:{id:name}, from, to, inScope(providerId) — نطاقُ أطباء الصفحة } */
  function compute(o) {
    var from = o.from || '', to = o.to || '', inScope = o.inScope || function () { return true; };
    var imp = implantSessions(o.sessions, o.implantKeys || { implant: true });
    var crowns = crownDates(o.sessions, o.crownKeys || {}, o.bridgeKeys || {});
    var rows = [], undated = 0;
    (o.logs || []).forEach(function (r) {
      if (!r || !r.patient_id) return;
      var tooth = str(r.tooth_num), placed = ymd(r.placed_at), removed = ymd(r.removed_at), loadedAt = ymd(r.loaded_at);
      var k = r.patient_id + '|' + tooth, s = nearest(imp[k], placed);
      var provider = s ? (s.provider_id || null) : null;
      if (!inScope(provider)) return;
      var loaded = false;
      if (removed) loaded = (!!loadedAt && loadedAt <= removed) || (crowns[k] || []).some(function (d) { return d <= removed && (!placed || d >= placed); });
      var dia = Number(r.diameter), len = Number(r.length);
      rows.push({
        id: r.id, patient_id: r.patient_id, patient: (o.patients && o.patients[r.patient_id]) || '', tooth: tooth,
        brand: str(r.brand), size: (dia > 0 && len > 0) ? '⌀' + fmtN(dia) + '×' + fmtN(len) : (dia > 0 ? '⌀' + fmtN(dia) : (len > 0 ? fmtN(len) + ' mm' : '')),
        lot: str(r.lot_no), ref: str(r.ref_no), placed: placed, removed: removed, reason: removed ? str(r.removal_reason) || 'other' : '', loaded: loaded, provider: provider
      });
      if (!placed) undated++;
    });
    var placedIn = rows.filter(function (x) { return inRange(x.placed, from, to); });
    var removedIn = rows.filter(function (x) { return inRange(x.removed, from, to); });
    var early = removedIn.filter(function (x) { return !x.loaded; }).length;
    var byBrand = {}, byProv = {}, byReason = {};
    placedIn.forEach(function (x) {
      var bk = brandKey(x.brand) || '_none';
      if (!byBrand[bk]) byBrand[bk] = { key: bk, label: x.brand, placed: 0, failed: 0 };
      byBrand[bk].placed++; if (x.removed) byBrand[bk].failed++;
      var pk = x.provider || '_none';
      if (!byProv[pk]) byProv[pk] = { key: pk, placed: 0, failed: 0 };
      byProv[pk].placed++; if (x.removed) byProv[pk].failed++;
    });
    removedIn.forEach(function (x) { byReason[x.reason] = (byReason[x.reason] || 0) + 1; });
    var sortG = function (a, b) { return b.placed - a.placed || String(a.label || a.key).localeCompare(String(b.label || b.key)); };
    var lost = placedIn.filter(function (x) { return !!x.removed; }).length;
    return {
      placed: placedIn.length, removed: removedIn.length, early: early, late: removedIn.length - early, undated: undated,
      lostOfPlaced: lost, rate: placedIn.length >= MIN_RATE ? lost / placedIn.length : null,
      brands: Object.keys(byBrand).map(function (k) { return byBrand[k]; }).sort(sortG),
      providers: Object.keys(byProv).map(function (k) { return byProv[k]; }).sort(sortG),
      reasons: REASONS.map(function (r) { return { key: r[0], n: byReason[r[0]] || 0 }; }).filter(function (r) { return r.n; }),
      list: placedIn.concat(removedIn.filter(function (x) { return placedIn.indexOf(x) < 0; }))
        .sort(function (a, b) { return (b.placed || '').localeCompare(a.placed || '') || a.patient.localeCompare(b.patient) || a.tooth.localeCompare(b.tooth); })
    };
  }

  /* بحثُ Lot: جزءٌ من النص بلا فرق حالة · من سجلّ الزرعة وجلسات المواقع */
  function lotMatches(q, logs, sessions, patients) {
    var needle = str(q).toLowerCase();
    if (needle.length < 2) return [];
    var out = [];
    (logs || []).forEach(function (r) {
      if (r && str(r.lot_no).toLowerCase().indexOf(needle) >= 0)
        out.push({ kind: 'implant', patient_id: r.patient_id, patient: (patients && patients[r.patient_id]) || '', tooth: str(r.tooth_num), what: str(r.brand), lot: str(r.lot_no), date: ymd(r.placed_at), removed: ymd(r.removed_at) });
    });
    (sessions || []).forEach(function (s) {
      if (s && s.status === 'completed' && str(s.implant_lot).toLowerCase().indexOf(needle) >= 0)
        out.push({ kind: 'session', patient_id: s.patient_id, patient: (patients && patients[s.patient_id]) || '', tooth: str(s.implant_site || s.tooth_num), what: str(s.type), lot: str(s.implant_lot), date: ymd(s.date), removed: '' });
    });
    return out.sort(function (a, b) { return (b.date || '').localeCompare(a.date || '') || a.patient.localeCompare(b.patient); }).slice(0, LOT_MAX);
  }

  function pct(x) { return Math.round(x * 1000) / 10 + '%'; }
  function card(cls, label, en, val, sub, subEn) {
    return '<div class="stat-card' + (cls ? ' ' + cls : '') + '"><div class="lbl" data-en="' + en + '">' + label + '</div><div class="val">' + val + '</div>'
      + (sub ? '<div class="sub" data-en="' + esc(subEn) + '">' + esc(sub) + '</div>' : '') + '</div>';
  }
  function patLink(x) {
    return '<a href="patient-profile.html?id=' + encodeURIComponent(x.patient_id) + '">' + (x.patient ? esc(x.patient) : '<span data-en="Patient">مريض</span>') + '</a>';
  }
  function box(title, en, body) { return '<div class="rt-card"><div class="rt-head"><h3 class="rt-h" data-en="' + en + '">' + title + '</h3></div>' + body + '</div>'; }

  /* opts: { doctorName(id) } */
  function render(m, opts) {
    var dn = (opts && opts.doctorName) || function () { return ''; };
    var lostSub = m.rate == null ? (m.placed ? ['النسبة تظهر من ' + MIN_RATE + ' زرعات', 'The rate shows from ' + MIN_RATE + ' implants'] : null)
      : [m.lostOfPlaced + ' من ' + m.placed + ' أُزيلت حتى اليوم', m.lostOfPlaced + ' of ' + m.placed + ' removed so far'];
    var h = '<div class="summary-row rt-summary">'
      + card('green', 'زرعات وُضعت', 'Implants placed', m.placed, 'بتاريخ زرعها ضمن الفترة', 'placed within the period')
      + card(m.removed ? 'orange' : '', 'أُزيلت بالفترة', 'Removed in the period', m.removed,
          m.removed ? 'مبكر ' + m.early + ' · متأخر ' + m.late : '', m.removed ? 'early ' + m.early + ' · late ' + m.late : '')
      + card('', 'فُقد من زرعات الفترة', 'Lost of the period\'s implants', m.rate == null ? (m.placed ? m.lostOfPlaced : '—') : pct(m.rate),
          lostSub ? lostSub[0] : '', lostSub ? lostSub[1] : '')
      + '</div>';
    if (m.undated) h += '<div class="rt-note" data-en="' + (m.undated === 1 ? '1 implant record has no placement date — it is not counted. Add the date from «The implant record» on the patient card.'
        : m.undated + ' implant records have no placement date — they are not counted. Add the date from «The implant record» on the patient card.') + '">'
      + m.undated + ' سجلّ زرعة بلا تاريخ زرع — لا يُعدّ. أكمل تاريخه من «سجل الزرعة» ببطاقة المريض.</div>';
    if (!m.placed && !m.removed) return h + '<div class="empty-state"><div class="ic">🔩</div><div class="ttl" data-en="No implant was placed or removed in this period">لا زرعة وُضعت أو أُزيلت بهذه الفترة</div></div>';
    var grp = function (list, labelOf) {
      return '<table class="imp-tbl"><thead><tr><th></th><th data-en="Placed">وُضعت</th><th data-en="Removed since">أُزيل منها</th></tr></thead><tbody>'
        + list.map(function (g) { return '<tr><td>' + labelOf(g) + '</td><td>' + g.placed + '</td><td>' + (g.failed || '—') + '</td></tr>'; }).join('') + '</tbody></table>';
    };
    if (m.placed) h += '<div class="rt-mini rt-grid2">'
      + box('حسب النظام', 'By system', grp(m.brands, function (g) { return g.key === '_none' ? '<span data-en="No system recorded">بلا نظام مسجّل</span>' : esc(g.label); }))
      + box('حسب الطبيب', 'By dentist', grp(m.providers, function (g) { return g.key === '_none' ? '<span data-en="No dentist">بلا طبيب</span>' : esc(dn(g.key) || '—'); }))
      + '</div>';
    if (m.reasons.length) h += box('أسبابُ الإزالة', 'Reasons for removal', '<div class="rt-chips">'
      + m.reasons.map(function (r) { var R = reasonOf(r.key); return '<span class="rt-chip" data-imp-reason="' + r.key + '"><span data-en="' + R[2] + '">' + R[1] + '</span><small>' + r.n + '</small></span>'; }).join('') + '</div>');
    var list = m.list.slice(0, LIST_MAX);
    h += box('الزرعات', 'Implants', '<div class="imp-scroll"><table class="imp-tbl imp-list"><thead><tr>'
      + '<th data-en="Patient">المريض</th><th data-en="Tooth">السن</th><th data-en="System">النظام</th><th data-en="Size">المقاس</th><th>Lot</th>'
      + '<th data-en="Placed on">تاريخ الزرع</th><th data-en="Dentist">الطبيب</th><th data-en="Status">الحالة</th></tr></thead><tbody>'
      + list.map(function (x) {
        var R = reasonOf(x.reason);
        var st = x.removed
          ? '<span class="imp-bad"><span data-en="Removed">أُزيلت</span> ' + dmy(x.removed) + ' · ' + (x.loaded ? '<span data-en="late">متأخر</span>' : '<span data-en="early">مبكر</span>')
            + ' · <span data-en="' + R[2] + '">' + R[1] + '</span></span>'
          : '<span data-en="In place">قائمة</span>';
        return '<tr data-imp-row="' + esc(x.id) + '"><td>' + patLink(x) + '</td><td>' + esc(x.tooth) + '</td><td>' + (x.brand ? esc(x.brand) : '—') + '</td><td dir="ltr">' + (x.size ? esc(x.size) : '—') + '</td>'
          + '<td dir="ltr">' + (x.lot ? esc(x.lot) : '—') + '</td><td>' + dmy(x.placed) + '</td><td>' + (x.provider ? esc(dn(x.provider) || '—') : '—') + '</td><td>' + st + '</td></tr>';
      }).join('') + '</tbody></table></div>'
      + (m.list.length > LIST_MAX ? '<div class="rt-note" data-en="Showing the latest ' + LIST_MAX + ' — export to Excel to see them all">يُعرض أحدث ' + LIST_MAX + ' — صدّرها إلى Excel لتراها كلها</div>' : ''));
    return h;
  }

  function lotHtml(q, list) {
    if (str(q).length < 2) return '';
    if (!list.length) return '<div class="rt-note" data-en="No implant or graft with this Lot">لا زرعة ولا مادة بهذا الـ Lot</div>';
    return '<table class="imp-tbl imp-lot-list"><thead><tr><th data-en="Patient">المريض</th><th data-en="Tooth">السن</th><th data-en="What">ماذا</th><th>Lot</th><th data-en="Date">التاريخ</th></tr></thead><tbody>'
      + list.map(function (x) {
        return '<tr><td>' + patLink(x) + '</td><td>' + esc(x.tooth) + '</td><td>' + (x.kind === 'implant' ? '<span data-en="Implant">زرعة</span>' + (x.what ? ' · ' + esc(x.what) : '') : esc(x.what))
          + (x.removed ? ' · <span data-en="removed">أُزيلت</span>' : '') + '</td><td dir="ltr">' + esc(x.lot) + '</td><td>' + dmy(x.date) + '</td></tr>';
      }).join('') + '</tbody></table>';
  }

  /* صفوفُ Excel: كل الزرعات (لا حدّ العرض) */
  function rows(m, doctorName) {
    var dn = doctorName || function () { return ''; };
    var out = [['المريض', 'السن', 'النظام', 'المقاس', 'Lot', 'Ref', 'تاريخ الزرع', 'الطبيب', 'الحالة', 'تاريخ الإزالة', 'نوع الفشل', 'سبب الإزالة']];
    m.list.forEach(function (x) {
      out.push([x.patient, x.tooth, x.brand, x.size, x.lot, x.ref, x.placed, x.provider ? dn(x.provider) : '', x.removed ? 'أُزيلت' : 'قائمة', x.removed,
        x.removed ? (x.loaded ? 'متأخر (بعد التحميل)' : 'مبكر (قبل التحميل)') : '', x.removed ? reasonOf(x.reason)[1] : '']);
    });
    return out;
  }

  window.SyRptImp = { compute: compute, render: render, lotMatches: lotMatches, lotHtml: lotHtml, rows: rows, REASONS: REASONS, MIN_RATE: MIN_RATE, LIST_MAX: LIST_MAX };
})();
/* SYDENT_RPT_IMP_END */
