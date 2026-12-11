/* clinic-hours.js — دوامُ العيادة (M257): منطقٌ نقيٌّ مشترك — الإعدادات · المواعيد (التظليل) · اللوحة (الفجوات).
   ─────────────────────────────────────────────────────────────
   (Dentally «Opening hours» لكل يوم · Dentrix «Practice Schedule» · Open Dental أكثرُ من فترةٍ باليوم)
   النموذج: clinic_settings.work_hours JSONB — NULL = النموذجُ القديم (booking_work_days/start/end: ساعةٌ واحدة لكل الأيام).
     وإلا خريطة يوم الأسبوع '0'..'6' (0 = الأحد · JS getDay) ⇒ فترةٌ أو فترتان [["HH:MM","HH:MM"], …] متصاعدتان بلا تداخل.
     اليومُ الغائب عطلة. الخادمُ يشتقّ الأعمدة القديمة من الخريطة (المغلّف: أولُ بداية ← آخرُ نهاية · الأيامُ المفتوحة)
     فكلُّ قارئٍ قديمٍ لأيام الدوام يبقى صحيحاً بلا تعديل.
   M259: clinic_settings.hours_rules — دوامٌ مؤقت بمدى تاريخ أو ليومٍ واحد يحلّ محلَّ الأساسي بتلك الأيام.
   كلُّ الدوالّ محضة: لا DOM، لا شبكة، لا كتابة. الدقائقُ من منتصف الليل.
   ───────────────────────────────────────────────────────────── */
(function () {
  'use strict';
  if (window.SyClinicHours) return;

  /* ترتيبُ العرض: السبت أولاً (أسبوعُ العيادة السورية) — المفاتيحُ بترقيم getDay */
  var ORDER = [6, 0, 1, 2, 3, 4, 5];
  var NAMES = { 0: 'الأحد', 1: 'الاثنين', 2: 'الثلاثاء', 3: 'الأربعاء', 4: 'الخميس', 5: 'الجمعة', 6: 'السبت' };
  var MAX_PERIODS = 2;

  function minOf(t) { var m = /^(\d{1,2}):(\d{2})/.exec(String(t == null ? '' : t)); if (!m) return NaN; var h = +m[1], n = +m[2]; return (h <= 23 && n <= 59) ? h * 60 + n : NaN; }
  function hhmm(min) { return String(Math.floor(min / 60)).padStart(2, '0') + ':' + String(min % 60).padStart(2, '0'); }
  function dowOf(ymd) { var p = String(ymd).split('-'); return new Date(+p[0], +p[1] - 1, +p[2]).getDay(); }

  /* فتراتُ يومٍ واحد من قيمةٍ مخزَّنة ⇒ [[s,e],…] بالدقائق، أو null إن كانت معطوبة.
     تقبل الشكلين: فترةٌ واحدة مسطّحة ["HH:MM","HH:MM"] (دوامُ الأشخاص القديم) أو قائمةُ فترات. */
  function dayPeriods(v) {
    if (!Array.isArray(v) || !v.length) return null;
    var list = Array.isArray(v[0]) ? v : [v];
    if (list.length > MAX_PERIODS) return null;
    var out = [], prev = -1;
    for (var i = 0; i < list.length; i++) {
      var p = list[i];
      if (!Array.isArray(p) || p.length !== 2) return null;
      var s = minOf(p[0]), e = minOf(p[1]);
      if (!Number.isFinite(s) || !Number.isFinite(e) || e <= s || s < prev) return null;
      out.push([s, e]); prev = e;
    }
    return out;
  }

  /* خريطةٌ مخزَّنة ⇒ {dow: [[s,e],…]} بالدقائق؛ null إن لم تكن خريطةً صالحة (يومٌ معطوبٌ يُسقط الخريطة كلَّها:
     لا نعرض دواماً نصفُه مخمَّن). الخريطةُ الفارغة {} صالحة = لا يومَ مفتوح (تُستعمل للدوام المؤقت «مغلق»). */
  function mapOf(stored) {
    if (!stored || typeof stored !== 'object' || Array.isArray(stored)) return null;
    var out = {}, k;
    for (k in stored) {
      if (!Object.prototype.hasOwnProperty.call(stored, k)) continue;
      if (!/^[0-6]$/.test(k)) return null;
      var d = dayPeriods(stored[k]);
      if (!d) return null;
      out[k] = d;
    }
    return out;
  }

  /* النموذجُ القديم ⇒ الخريطةُ نفسُها لكل يوم دوام */
  function legacyMap(cs) {
    if (!cs) return null;
    var s = minOf(cs.booking_work_start), e = minOf(cs.booking_work_end);
    if (!Number.isFinite(s) || !Number.isFinite(e) || e <= s) return null;
    var out = {};
    String(cs.booking_work_days == null ? '' : cs.booking_work_days).split(',').forEach(function (x) {
      var d = parseInt(String(x).trim(), 10);
      if (d >= 0 && d <= 6) out[String(d)] = [[s, e]];
    });
    return out;
  }

  /* ── M259: دوامٌ مؤقت بتاريخ (رمضان) ودوامٌ استثنائي ليوم واحد ──────────────────
     clinic_settings.hours_rules = [{id, title, from, to, hours}] — hours خريطةٌ كالأساسية ({} = مغلق).
     لتاريخٍ بعينه يحكم الأقصرُ مدىً ممّا يغطّيه (اليومُ الواحد يغلب دوامَ رمضان)، وعند التساوي الأحدثُ إضافةً. */
  function okYmd(x) { if (!/^\d{4}-\d{2}-\d{2}$/.test(String(x || ''))) return false; var p = String(x).split('-'), d = new Date(+p[0], +p[1] - 1, +p[2]); return d.getFullYear() === +p[0] && d.getMonth() === +p[1] - 1 && d.getDate() === +p[2]; }
  function daysBetween(a, b) { var x = String(a).split('-'), y = String(b).split('-'); return Math.round((Date.UTC(+y[0], +y[1] - 1, +y[2]) - Date.UTC(+x[0], +x[1] - 1, +x[2])) / 86400000); }
  function rulesOf(cs) {
    var list = cs && cs.hours_rules;
    if (!Array.isArray(list)) return [];
    return list.filter(function (r) { return r && okYmd(r.from) && okYmd(r.to) && r.to >= r.from && !!mapOf(r.hours); });
  }
  function ruleFor(cs, ymd) {
    var best = null, bestLen = Infinity;
    rulesOf(cs).forEach(function (r) {
      if (ymd < r.from || ymd > r.to) return;
      var len = daysBetween(r.from, r.to);
      if (len <= bestLen) { best = r; bestLen = len; }
    });
    return best;
  }
  /* هل للعيادة دوامٌ خاص (خريطةٌ أو دوامٌ مؤقت) لا النموذجُ القديم وحده؟ */
  function hasMap(cs) { return !!(cs && ((mapOf(cs.work_hours) && Object.keys(cs.work_hours).length) || rulesOf(cs).length)); }
  /* الدوامُ الأساسي: الخريطةُ إن وُجدت وإلا القديم ⇒ {dow: [[s,e],…]} أو null (لا دوامَ معرَّف) */
  function baseMap(cs) {
    if (!cs) return null;
    var m = mapOf(cs.work_hours);
    if (m && Object.keys(m).length) return m;
    return legacyMap(cs);
  }

  /* فتراتُ العيادة بتاريخٍ بعينه ⇒ [[s,e],…] (فارغة = مغلق) أو null (لا دوامَ معرَّف) */
  function periodsOn(cs, ymd) {
    var r = ruleFor(cs, ymd);
    if (r) return mapOf(r.hours)[String(dowOf(ymd))] || [];   /* M259: الدوامُ المؤقت يحلّ محلَّ الأساسي بأيامه (اليومُ الغائب منه عطلة) */
    var m = baseMap(cs);
    if (!m) return null;
    return m[String(dowOf(ymd))] || [];
  }
  /* هل الدقيقةُ داخل الدوام؟ (بلا دوامٍ معرَّف ⇒ مفتوح) */
  function isOpen(cs, ymd, min) {
    var p = periodsOn(cs, ymd);
    if (p === null) return true;
    for (var i = 0; i < p.length; i++) if (min >= p[i][0] && min < p[i][1]) return true;
    return false;
  }
  /* المقاطعُ المغلقة داخل [a, b) بذلك التاريخ ⇒ [[s,e],…] (للفجوات: ما بين الفترتين ليس فراغاً يُملأ) */
  function closedWithin(cs, ymd, a, b) {
    var p = periodsOn(cs, ymd);
    if (p === null || !(b > a)) return [];
    var out = [], cur = a;
    p.forEach(function (x) {
      if (x[1] <= cur || x[0] >= b) return;
      if (x[0] > cur) out.push([cur, x[0]]);
      cur = Math.max(cur, x[1]);
    });
    if (cur < b) out.push([cur, b]);
    return out;
  }
  /* مدى اليوم: أولُ بداية ← آخرُ نهاية، أو null إن كان مغلقاً/غير معرَّف */
  function spanOn(cs, ymd) {
    var p = periodsOn(cs, ymd);
    return (p && p.length) ? { startMin: p[0][0], endMin: p[p.length - 1][1] } : null;
  }
  /* مغلّفُ خريطة: {days:[…], startMin, endMin} أو null للفارغة */
  function envelope(m) {
    if (!m) return null;
    var days = [], s = Infinity, e = -Infinity;
    Object.keys(m).forEach(function (k) {
      if (!m[k] || !m[k].length) return;
      days.push(+k); s = Math.min(s, m[k][0][0]); e = Math.max(e, m[k][m[k].length - 1][1]);
    });
    if (!days.length) return null;
    days.sort(function (x, y) { return x - y; });
    return { days: days, startMin: s, endMin: e };
  }

  /* خريطةُ دقائق ⇒ الشكلُ المخزَّن {"d": [["HH:MM","HH:MM"],…]} */
  function toStore(m) {
    var out = {};
    Object.keys(m || {}).sort().forEach(function (k) {
      if (m[k] && m[k].length) out[k] = m[k].map(function (p) { return [hhmm(p[0]), hhmm(p[1])]; });
    });
    return out;
  }

  /* تحقّقُ نموذج الإدخال. rows = [{dow, on, p1:[s,e] نصوص HH:MM, two, p2:[s,e]}] ⇒ {map} أو {error} (نصٌّ عربيٌّ للمستخدم).
     allowEmpty: الدوامُ المؤقت قد يكون «مغلقاً كلَّه». */
  function collect(rows, allowEmpty) {
    var m = {}, n = 0;
    for (var i = 0; i < (rows || []).length; i++) {
      var r = rows[i];
      if (!r || !r.on) continue;
      var nm = NAMES[r.dow];
      var s1 = minOf(r.p1 && r.p1[0]), e1 = minOf(r.p1 && r.p1[1]);
      if (!Number.isFinite(s1) || !Number.isFinite(e1)) return { error: 'أدخل بداية ونهاية دوام يوم ' + nm + '.' };
      if (e1 <= s1) return { error: 'يوم ' + nm + ': النهاية يجب أن تكون بعد البداية.' };
      var list = [[s1, e1]];
      if (r.two) {
        var s2 = minOf(r.p2 && r.p2[0]), e2 = minOf(r.p2 && r.p2[1]);
        if (!Number.isFinite(s2) || !Number.isFinite(e2)) return { error: 'أدخل بداية ونهاية الفترة الثانية ليوم ' + nm + '، أو احذفها.' };
        if (e2 <= s2) return { error: 'يوم ' + nm + ': نهاية الفترة الثانية يجب أن تكون بعد بدايتها.' };
        if (s2 < e1) return { error: 'يوم ' + nm + ': الفترة الثانية يجب أن تبدأ بعد نهاية الأولى.' };
        list.push([s2, e2]);
      }
      m[String(r.dow)] = list; n++;
    }
    if (!n && !allowEmpty) return { error: 'اختر يوم دوام واحداً على الأقل.' };
    return { map: m };
  }

  window.SyClinicHours = {
    ORDER: ORDER, NAMES: NAMES, MAX_PERIODS: MAX_PERIODS,
    minOf: minOf, hhmm: hhmm, dowOf: dowOf, dayPeriods: dayPeriods, mapOf: mapOf, legacyMap: legacyMap, hasMap: hasMap, baseMap: baseMap,
    okYmd: okYmd, daysBetween: daysBetween, rulesOf: rulesOf, ruleFor: ruleFor, MAX_RULES: 30,
    periodsOn: periodsOn, isOpen: isOpen, closedWithin: closedWithin, spanOn: spanOn, envelope: envelope, toStore: toStore, collect: collect
  };
})();
