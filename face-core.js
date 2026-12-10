/* ═══════════════════════════════════════════════════════════════════════════
   SyDent — face-core.js (M243 · ج1): خريطةُ الوجه لحقن التجميل — القسمُ النقيّ
   ───────────────────────────────────────────────────────────────────────────
   طلبُ المالك (9/12/2026، من إعلان منافس): أماكنُ حقن البوتوكس والفيلر على بطاقة المريض مع الجلسات.
   المراجعة: Pabau (النقاط على مخطط وجه مع المنتج والوحدات ورقم التشغيلة) · Zenoti (وحداتٌ لكل موقع والخرائط السابقة
   بنقرة) · Jane (قالب مخطط الوجه) — والقاعدةُ عندهم واحدة: الخريطةُ جزءٌ من سجل العلاج لا رسمٌ منفصل.

   النموذج (migrations/243_facial_injection_map.sql):
   • علاجُ الوجه = علاجُ «فم كامل» موسومٌ بـtreatments.face_unit ('u' وحدة · 'ml' مل) — سابقةُ denture_svc/root_post:
     لا نوعَ تطبيقٍ جديد، فكلُّ قارئٍ قديم يراه علاجاً بلا سن. face_per_unit = السعرُ للوحدة (وإلا سعرٌ ثابت للجلسة).
   • الجلسةُ = صفُّ ledger_sessions عادي (بلا سن) يحمل نقاطَه بـface_points (jsonb) — كتابةٌ واحدة ذرّية، تُحذف
     بحذف جلستها، وتدخل النسخةَ الاحتياطية معها. المالُ: الجلسةُ نفسُها (التكلفة · الدفعات · إعادة التوزيع) بلا أي مسارٍ جديد.
   • النقطة: { z: المنطقة · s: الجهة (R يمين المريض · L يساره · M الخط الناصف) · x,y: الموضع % · a: الكمية · u: الوحدة }
     — والشكلُ نفسُه تفرضه القاعدة (face_points_ok) فلا يصلها ما يخالفه من أي عميل.

   هذا الملف بلا DOM: يُحمَّل ببطاقة المريض والعلاجات والإعدادات، ويُبرهَن بـnode (scripts/prove-face.js).
   ═══════════════════════════════════════════════════════════════════════════ */
(function (root) {
  'use strict';

  /* وحدتا القياس: الخطوةُ والحدُّ الأقصى لنقطةٍ واحدة والأزرارُ السريعة */
  var UNITS = {
    u:  { ar: 'وحدة', en: 'u',  step: 1,   max: 200, quick: [2, 4, 5, 10, 20] },
    ml: { ar: 'مل',   en: 'ml', step: 0.1, max: 20,  quick: [0.1, 0.2, 0.5, 1] }
  };
  var MAX_POINTS = 120;     /* مرآةُ face_points_ok */
  var MAX_AMOUNT = 999.99;  /* مرآةُ face_points_ok */

  /* المناطقُ الجاهزة — x,y بالمئة من لوحة الوجه (يمينُ المريض يسارَ الشاشة، كما يراه الطبيب).
     الثنائيةُ تُعطى ليمين المريض (x < 50) ويسارُه مرآتُها (100 − x).
     كلُّ نقطةٍ محفوظة تحمل x,y الخاصةَ بها — تصحيحُ موضعٍ هنا (ك«أخدود الدمع» و«زاوية الفك») لا يحرّك نقطةً قديمة. */
  var ZONES = [
    { k: 'hairline',   mid: true,  x: 50,   y: 9,    ar: 'خط الشعر',                en: 'Hairline' },
    { k: 'forehead',   mid: true,  x: 50,   y: 20,   ar: 'الجبهة',                  en: 'Forehead' },
    { k: 'glabella',   mid: true,  x: 50,   y: 37.5, ar: 'ما بين الحاجبين',         en: 'Glabella' },
    { k: 'brow',       mid: false, x: 33,   y: 33.5, ar: 'الحاجب',                  en: 'Brow' },
    { k: 'temple',     mid: false, x: 20.5, y: 37,   ar: 'الصدغ',                   en: 'Temple' },
    { k: 'crow',       mid: false, x: 24,   y: 43.5, ar: 'قدم الغراب',              en: "Crow's feet" },
    { k: 'tear',       mid: false, x: 38,   y: 49.5, ar: 'أخدود الدمع',             en: 'Tear trough' },
    { k: 'bunny',      mid: false, x: 46,   y: 45.5, ar: 'خطوط الأنف',              en: 'Bunny lines' },
    { k: 'cheek',      mid: false, x: 28.5, y: 52,   ar: 'الخد',                    en: 'Cheek' },
    { k: 'nasolabial', mid: false, x: 39,   y: 63.5, ar: 'الطية الأنفية الشفوية',   en: 'Nasolabial fold' },
    { k: 'upper_lip',  mid: true,  x: 50,   y: 66.5, ar: 'الشفة العلوية',           en: 'Upper lip' },
    { k: 'lower_lip',  mid: true,  x: 50,   y: 72.5, ar: 'الشفة السفلية',           en: 'Lower lip' },
    { k: 'marionette', mid: false, x: 38.5, y: 74,   ar: 'خطوط الدمية',             en: 'Marionette lines' },
    { k: 'masseter',   mid: false, x: 21.5, y: 71,   ar: 'زاوية الفك',              en: 'Jaw angle' },
    { k: 'jawline',    mid: false, x: 30,   y: 79,   ar: 'خط الفك',                 en: 'Jawline' },
    { k: 'chin',       mid: true,  x: 50,   y: 82,   ar: 'الذقن',                   en: 'Chin' },
    { k: 'submental',  mid: true,  x: 50,   y: 89,   ar: 'تحت الذقن',               en: 'Submental' },
    { k: 'neck',       mid: true,  x: 50,   y: 96.5, ar: 'الرقبة الأمامية',         en: 'Anterior neck' }
  ];
  var FREE = { k: 'free', ar: 'نقطة حرة', en: 'Free point' };
  var SIDE = { R: { ar: 'يمين', en: 'right' }, L: { ar: 'يسار', en: 'left' }, M: { ar: '', en: '' } };
  var ZONE_BY_KEY = {};
  ZONES.forEach(function (z) { ZONE_BY_KEY[z.k] = z; });

  /* العلاجاتُ الجاهزة — تُضاف عند تفعيل الميزة (وبـ«استعادة الافتراضي» ما دامت مفعّلة). الأسعارُ صفر: العيادةُ تسعّر. */
  var TEMPLATES = [
    { treatment_key: 'face-botox',  name: 'بوتوكس',        label: 'ب', fill: '#7e57c2', stroke: '#4d2c91', face_unit: 'u',  face_per_unit: true,  layman_name: 'حقن بوتوكس لتخفيف التجاعيد', recall_months: 4 },
    { treatment_key: 'face-filler', name: 'فيلر',          label: 'ف', fill: '#d81b60', stroke: '#8e0038', face_unit: 'ml', face_per_unit: true,  layman_name: 'حقن فيلر لتعبئة الخطوط والحجم' },
    { treatment_key: 'face-meso',   name: 'ميزوثيرابي',    label: 'م', fill: '#00897b', stroke: '#005b4f', face_unit: 'ml', face_per_unit: false, layman_name: 'حقن مغذّية للبشرة' },
    { treatment_key: 'face-prp',    name: 'بلازما (PRP)',  label: 'ل', fill: '#c0ca33', stroke: '#7c8500', face_unit: 'ml', face_per_unit: false, layman_name: 'حقن البلازما الغنية بالصفائح' }
  ];

  function num(v) { var n = Number(v); return isFinite(n) ? n : 0; }
  function r2(n) { return Math.round(num(n) * 100) / 100; }
  function isUnit(u) { return u === 'u' || u === 'ml'; }
  function unitOf(t) { return (t && isUnit(t.face_unit)) ? t.face_unit : ''; }
  /* علاجُ وجه = موسومٌ بوحدته (العمودُ الغائب قبل الهجرة ⇒ لا علاجَ وجه، والميزةُ صامتة) */
  function isFaceTreatment(t) { return !!unitOf(t); }
  function isFaceSession(s) { return !!(s && Array.isArray(s.face_points) && s.face_points.length); }

  /* الجهةُ من الموضع: شريطٌ ناصف ضيّق، وما عداه يمينُ المريض (يسار الشاشة) أو يساره */
  function sideOfX(x) { x = num(x); return Math.abs(x - 50) <= 3 ? 'M' : (x < 50 ? 'R' : 'L'); }
  function zonePos(z, side) { return { x: (z.mid || side !== 'L') ? z.x : r2(100 - z.x), y: z.y }; }
  /* كلُّ المواضع الجاهزة: الناصفةُ مرة والثنائيةُ مرتين */
  function presets() {
    var out = [];
    ZONES.forEach(function (z) {
      if (z.mid) out.push({ z: z.k, s: 'M', x: z.x, y: z.y });
      else { out.push({ z: z.k, s: 'R', x: z.x, y: z.y }); out.push({ z: z.k, s: 'L', x: r2(100 - z.x), y: z.y }); }
    });
    return out;
  }
  /* نقرةٌ حرة تُسمّى بأقرب منطقةٍ جاهزة ضمن نصف قطر (اللوحةُ أطول من عرضها ⇒ y بوزن 4/3)، وإلا «نقطة حرة» */
  function nearest(x, y, radius) {
    var best = null, bd = Infinity, R = (radius == null) ? 8 : radius;
    presets().forEach(function (p) {
      var dx = p.x - x, dy = (p.y - y) * (4 / 3), d = Math.sqrt(dx * dx + dy * dy);
      if (d < bd) { bd = d; best = p; }
    });
    if (best && bd <= R) return { z: best.z, s: best.s };
    return { z: FREE.k, s: sideOfX(x) };
  }

  function clamp(v, lo, hi) { v = num(v); return v < lo ? lo : (v > hi ? hi : v); }
  /* كميةٌ صالحة لوحدتها: موجبة، ضمن حدّ النقطة، مقرّبةٌ لخطوة الوحدة (0.01 للمل، صحيحٌ أو نصفٌ للوحدة) */
  function cleanAmount(a, unit) {
    var U = UNITS[unit]; if (!U) return 0;
    var v = num(a); if (!(v > 0)) return 0;
    v = (unit === 'u') ? Math.round(v * 2) / 2 : r2(v);
    return v > U.max ? U.max : v;
  }
  function makePoint(z, s, x, y, a, unit) {
    return { z: String(z), s: s, x: r2(clamp(x, 0, 100)), y: r2(clamp(y, 0, 100)), a: cleanAmount(a, unit), u: unit };
  }
  /* مرآةُ face_points_ok بالقاعدة — الحفظُ يمرّ بها أولاً فيُعلَن الخطأ بلغة الطبيب لا برسالة القيد */
  function pointsOk(pts) {
    if (!Array.isArray(pts) || pts.length < 1 || pts.length > MAX_POINTS) return false;
    var unit = null;
    for (var i = 0; i < pts.length; i++) {
      var p = pts[i];
      if (!p || typeof p !== 'object' || Array.isArray(p)) return false;
      var keys = Object.keys(p);
      if (keys.length !== 6) return false;
      if (typeof p.z !== 'string' || !/^[a-z_]{1,24}$/.test(p.z)) return false;
      if (p.s !== 'R' && p.s !== 'L' && p.s !== 'M') return false;
      if (!isUnit(p.u)) return false;
      if (unit === null) unit = p.u; else if (p.u !== unit) return false;
      if (typeof p.x !== 'number' || typeof p.y !== 'number' || typeof p.a !== 'number') return false;
      if (!isFinite(p.x) || !isFinite(p.y) || !isFinite(p.a)) return false;
      if (p.x < 0 || p.x > 100 || p.y < 0 || p.y > 100) return false;
      if (!(p.a > 0) || p.a > MAX_AMOUNT) return false;
    }
    return true;
  }

  function total(pts) {
    var t = 0;
    (pts || []).forEach(function (p) { t += num(p && p.a); });
    return r2(t);
  }
  function fmtAmount(a) { return String(r2(a)); }
  function zoneName(k, en) { var z = ZONE_BY_KEY[k] || FREE; return en ? z.en : z.ar; }
  function sideName(s, en) { var d = SIDE[s] || SIDE.M; return en ? d.en : d.ar; }
  function zoneLabel(k, s, en) {
    var z = ZONE_BY_KEY[k], n = zoneName(k, en), sd = sideName(s, en);
    if (!sd || (z && z.mid)) return n;
    return n + ' (' + sd + ')';
  }
  /* مجموعُ كل منطقةٍ وجهة، بترتيب المناطق من أعلى الوجه لأسفله ثم يمينٌ فيسار، والحرّةُ آخراً */
  function byZone(pts) {
    var map = {}, order = [];
    (pts || []).forEach(function (p) {
      if (!p) return;
      var key = p.z + '|' + ((ZONE_BY_KEY[p.z] && ZONE_BY_KEY[p.z].mid) ? 'M' : p.s);
      if (!map[key]) { map[key] = { z: p.z, s: key.split('|')[1], a: 0, n: 0 }; order.push(key); }
      map[key].a = r2(map[key].a + num(p.a)); map[key].n++;
    });
    function rank(g) {
      var i = -1;
      for (var j = 0; j < ZONES.length; j++) if (ZONES[j].k === g.z) { i = j; break; }
      return (i < 0 ? 999 : i) * 3 + (g.s === 'R' ? 0 : g.s === 'M' ? 1 : 2);
    }
    return order.map(function (k) { return map[k]; }).sort(function (a, b) { return rank(a) - rank(b); });
  }
  /* وصفُ الجلسة المخزَّن (يقرؤه سجلُّ الجلسات والخط الزمني): «الوجه: الجبهة 12 · … — الإجمالي 44 وحدة» */
  function describe(pts, unit) {
    var groups = byZone(pts), U = UNITS[unit] || UNITS.u, MAXG = 8;
    var parts = groups.slice(0, MAXG).map(function (g) {
      return zoneLabel(g.z, g.s, false) + (g.z === FREE.k && g.n > 1 ? ' ×' + g.n : '') + ' ' + fmtAmount(g.a);
    });
    if (groups.length > MAXG) parts.push('+' + (groups.length - MAXG));
    return 'الوجه: ' + parts.join(' · ') + ' — الإجمالي ' + fmtAmount(total(pts)) + ' ' + U.ar;
  }
  /* التكلفةُ المقترحة: سعرُ الوحدة × الكمية، أو السعرُ الثابت — الليرةُ بلا كسور والدولارُ بسنتين. الطبيبُ يعدّلها قبل الحفظ. */
  function suggestCost(tr, price, totalAmount, currency) {
    var p = num(price); if (!(p > 0)) return 0;
    var c = (tr && tr.face_per_unit === true) ? p * num(totalAmount) : p;
    return (currency === 'USD') ? r2(c) : Math.round(c);
  }
  /* صفوفُ العلاجات الجاهزة الناقصة عن كتالوج العيادة (بالمفتاح أو الاسم — نمطُ «استعادة الافتراضي»: لا حذف ولا تعديل) */
  function missingTemplates(existing, doctorId) {
    var haveKey = {}, haveName = {}, base = 0;
    (existing || []).forEach(function (t) {
      if (!t) return;
      haveKey[t.treatment_key] = 1; haveName[t.name] = 1;
      base = Math.max(base, Number(t.sort_order) || 0);
    });
    var rows = [];
    TEMPLATES.forEach(function (t) {
      if (haveKey[t.treatment_key] || haveName[t.name]) return;
      rows.push({
        doctor_id: doctorId, treatment_key: t.treatment_key, name: t.name, label: t.label, fill: t.fill, stroke: t.stroke,
        price: 0, builtin: false, needs_lab: false, target_part: 'mouth', category: 'facial',
        sort_order: base + rows.length + 1, post_extraction: false, dentition_scope: 'all', layman_name: t.layman_name,
        face_unit: t.face_unit, face_per_unit: t.face_per_unit
      });
      if (t.recall_months) rows[rows.length - 1].recall_months = t.recall_months;   /* M244 — يُسقَط ويُعاد إن غاب العمود */
    });
    return rows;
  }

  /* ── ج2 ─────────────────────────────────────────────────────────────────────
     المخزون: مادةٌ وحدتُها بالمخزون هي وحدةُ الحقن نفسُها (وحدة / مل) = المنتجُ المحقون ⇒ كميتُها المقترحة مجموعُ النقاط؛
     وما عداها (إبر · شاش…) مستهلكاتٌ للجلسة بكميتها المعرّفة. الطبيبُ يراجع ويعدّل قبل الخصم دائماً. */
  var UNIT_WORDS = {
    u:  ['وحدة', 'وحده', 'وحدات', 'unit', 'units', 'u', 'iu'],
    ml: ['مل', 'ملل', 'مللتر', 'ميليلتر', 'ميلي', 'ml', 'cc']
  };
  function unitMatches(text, unit) {
    var t = String(text == null ? '' : text).trim().toLowerCase().replace(/\.$/, '');
    return !!t && (UNIT_WORDS[unit] || []).indexOf(t) > -1;
  }
  /* «كرر الجلسة»: نقاطُ جلسةٍ سابقة مسودةً جديدة — الصالحُ منها وحده، بلا وحدتها (المسودةُ تأخذ وحدةَ منتجها الحالية) */
  function draftFrom(points) {
    var out = [];
    (Array.isArray(points) ? points : []).forEach(function (p) {
      if (!p || typeof p !== 'object') return;
      var a = num(p.a); if (!(a > 0)) return;
      var z = (typeof p.z === 'string' && /^[a-z_]{1,24}$/.test(p.z)) ? p.z : FREE.k;
      var s = (p.s === 'R' || p.s === 'L' || p.s === 'M') ? p.s : sideOfX(p.x);
      out.push({ z: z, s: s, x: r2(clamp(p.x, 0, 100)), y: r2(clamp(p.y, 0, 100)), a: a });
    });
    return out;
  }
  /* تاريخٌ + n شهراً (YYYY-MM-DD) — اليومُ يُقصّ لآخر الشهر (31/01 + شهر = 28/02 أو 29) */
  function addMonths(ymd, n) {
    var m = /^(\d{4})-(\d{2})-(\d{2})/.exec(String(ymd || ''));
    if (!m) return '';
    var y = +m[1], mo = +m[2] - 1 + Math.round(num(n)), d = +m[3];
    y += Math.floor(mo / 12); mo = ((mo % 12) + 12) % 12;
    var last = new Date(Date.UTC(y, mo + 1, 0)).getUTCDate();
    if (d > last) d = last;
    function p2(v) { return (v < 10 ? '0' : '') + v; }
    return y + '-' + p2(mo + 1) + '-' + p2(d);
  }
  /* إعادةُ الحقن المستحقة: لكل مريضٍ وعلاج — آخرُ جلسةٍ منجزة + أشهرُ تذكير العلاج ≤ اليوم، ولا جلسةَ مخطّطة للعلاج نفسه
     (المخطّطُ ظاهرٌ بخطته). rows: [{patient_id, treatment_key, type, date, status}] · months: { treatment_key: n } */
  function recallDue(rows, months, todayYmd) {
    var last = {}, planned = {}, out = {};
    (rows || []).forEach(function (r) {
      if (!r || !r.patient_id || !r.treatment_key) return;
      var k = r.patient_id + '|' + r.treatment_key, st = r.status || 'completed';
      if (st === 'planned') { planned[k] = 1; return; }
      if (st !== 'completed' || !/^\d{4}-\d{2}-\d{2}/.test(String(r.date || ''))) return;
      var d = String(r.date).slice(0, 10);
      if (!last[k] || d > last[k].date) last[k] = { patient_id: r.patient_id, key: r.treatment_key, type: r.type || '', date: d };
    });
    Object.keys(last).forEach(function (k) {
      var L = last[k], n = Math.round(num((months || {})[L.key]));
      if (!(n >= 1) || planned[k]) return;
      var due = addMonths(L.date, n);
      if (!due || due > todayYmd) return;
      (out[L.patient_id] = out[L.patient_id] || []).push({ key: L.key, type: L.type, last: L.date, due: due });
    });
    Object.keys(out).forEach(function (pid) { out[pid].sort(function (a, b) { return a.due < b.due ? -1 : a.due > b.due ? 1 : 0; }); });
    return out;
  }

  /* ── M252: بيانات المنتج لجلسة الوجه (التتبّع) ─────────────────────────────────────────────
     face_meta = { lot, exp, dil, vial, tech } — كلُّها اختيارية، ولا تُحفظ إلا ما كُتب:
       lot  رقمُ الدفعة كما على العبوة (1..60 حرفاً، بلا محارف تحكّم) · exp تاريخُ الصلاحية YYYY-MM-DD
       dil + vial  التمديد للتوكسين (وحدة 'u' فقط): مل المحلول على عبوةٍ من vial وحدة — يأتيان معاً
       tech  إبرة / كانيولا / كلاهما
     مرآةُ face_meta_ok بالقاعدة (migrations/252). */
  var TECH = { needle: { ar: 'إبرة', en: 'Needle' }, cannula: { ar: 'كانيولا', en: 'Cannula' }, both: { ar: 'إبرة وكانيولا', en: 'Needle and cannula' } };
  var META_LIMITS = { lot: 60, dilMin: 0.1, dilMax: 20, vialMin: 1, vialMax: 1000 };
  function validYmd(s) {
    if (typeof s !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(s)) return false;
    var y = +s.slice(0, 4), m = +s.slice(5, 7), d = +s.slice(8, 10);
    if (y < 2000 || y > 2100 || m < 1 || m > 12 || d < 1) return false;
    return d <= new Date(Date.UTC(y, m, 0)).getUTCDate();
  }
  function cleanLot(v) {
    var s = String(v == null ? '' : v).replace(/\s+/g, ' ').trim();
    return s;
  }
  /* قراءةُ الحقول كما كتبها الطبيب ⇒ { ok, meta|null } أو { ok:false, field, msg } — الخطأُ بلغة الطبيب قبل أي كتابة */
  function metaClean(raw, unit) {
    raw = raw || {};
    var m = {}, lot = cleanLot(raw.lot), exp = String(raw.exp == null ? '' : raw.exp).trim();
    if (lot) {
      if (lot.length > META_LIMITS.lot || /[\u0000-\u001f\u007f]/.test(lot)) return { ok: false, field: 'lot', msg: 'رقم الدفعة: حتى 60 حرفاً' };
      m.lot = lot;
    }
    if (exp) {
      if (!validYmd(exp)) return { ok: false, field: 'exp', msg: 'تاريخ الصلاحية غير صحيح' };
      m.exp = exp;
    }
    var dRaw = String(raw.dil == null ? '' : raw.dil).trim(), vRaw = String(raw.vial == null ? '' : raw.vial).trim();
    if (unit === 'u' && (dRaw !== '' || vRaw !== '')) {
      var dil = Number(dRaw), vial = Number(vRaw);
      if (dRaw === '' || !isFinite(dil) || dil < META_LIMITS.dilMin || dil > META_LIMITS.dilMax) return { ok: false, field: 'dil', msg: 'التمديد: كمية المحلول من 0.1 إلى 20 مل' };
      if (vRaw === '' || !isFinite(vial) || Math.round(vial) !== vial || vial < META_LIMITS.vialMin || vial > META_LIMITS.vialMax) return { ok: false, field: 'vial', msg: 'التمديد: وحدات العبوة عدد صحيح من 1 إلى 1000' };
      m.dil = r2(dil); m.vial = vial;
    }
    var tech = String(raw.tech == null ? '' : raw.tech);
    if (tech) { if (!TECH[tech]) return { ok: false, field: 'tech', msg: 'طريقة الحقن غير معروفة' }; m.tech = tech; }
    return { ok: true, meta: Object.keys(m).length ? m : null };
  }
  /* مرآةُ face_meta_ok — شكلُ ما يُحفظ */
  function metaOk(m, unit) {
    if (!m || typeof m !== 'object' || Array.isArray(m)) return false;
    var keys = Object.keys(m), allowed = { lot: 1, exp: 1, dil: 1, vial: 1, tech: 1 };
    if (!keys.length) return false;
    for (var i = 0; i < keys.length; i++) if (!allowed[keys[i]]) return false;
    if ('lot' in m && !(typeof m.lot === 'string' && m.lot.length >= 1 && m.lot.length <= META_LIMITS.lot && m.lot === m.lot.trim() && !/[\u0000-\u001f\u007f]/.test(m.lot))) return false;
    if ('exp' in m && !validYmd(m.exp)) return false;
    if (('dil' in m) !== ('vial' in m)) return false;
    if ('dil' in m) {
      if (unit !== 'u') return false;
      if (typeof m.dil !== 'number' || !(m.dil >= META_LIMITS.dilMin && m.dil <= META_LIMITS.dilMax)) return false;
      if (typeof m.vial !== 'number' || Math.round(m.vial) !== m.vial || m.vial < META_LIMITS.vialMin || m.vial > META_LIMITS.vialMax) return false;
    }
    if ('tech' in m && !TECH[m.tech]) return false;
    return true;
  }
  /* العددُ مع «وحدة» بالفصحى: 3..10 ⇒ وحدات، وما سواها وحدة (2.5 وحدة · 100 وحدة) */
  function arUnits(n) { return (Math.round(n) === n && n >= 3 && n <= 10) ? 'وحدات' : 'وحدة'; }
  /* وحداتٌ في كل 0.1 مل — vial ÷ (dil × 10) */
  function perTenth(m) { return (m && m.dil > 0 && m.vial > 0) ? r2(m.vial / (m.dil * 10)) : 0; }
  /* المنتجُ منتهي الصلاحية يومَ الجلسة (الصلاحيةُ قبل التاريخ) */
  function metaExpired(m, dateYmd) { return !!(m && m.exp && dateYmd && m.exp < dateYmd); }
  /* سطورُ العرض والطباعة: [{ k, label, value }] بلا HTML */
  function metaLines(m, en) {
    var out = []; if (!m) return out;
    if (m.lot) out.push({ k: 'lot', label: en ? 'Batch (LOT)' : 'الدفعة (LOT)', value: m.lot });
    if (m.exp) out.push({ k: 'exp', label: en ? 'Expiry' : 'الصلاحية', value: m.exp });
    if (m.dil && m.vial) out.push({ k: 'dil', label: en ? 'Dilution' : 'التمديد',
      value: en ? (fmtAmount(m.dil) + ' ml / ' + m.vial + ' units — ' + fmtAmount(perTenth(m)) + ' units per 0.1 ml')
                : (fmtAmount(m.dil) + ' مل / ' + m.vial + ' ' + arUnits(m.vial) + ' — ' + fmtAmount(perTenth(m)) + ' ' + arUnits(perTenth(m)) + ' لكل 0.1 مل') });
    if (m.tech && TECH[m.tech]) out.push({ k: 'tech', label: en ? 'Technique' : 'طريقة الحقن', value: en ? TECH[m.tech].en : TECH[m.tech].ar });
    return out;
  }

  var api = {
    UNITS: UNITS, ZONES: ZONES, FREE: FREE, SIDE: SIDE, TEMPLATES: TEMPLATES, MAX_POINTS: MAX_POINTS, MAX_AMOUNT: MAX_AMOUNT,
    unitOf: unitOf, isFaceTreatment: isFaceTreatment, isFaceSession: isFaceSession,
    sideOfX: sideOfX, zonePos: zonePos, presets: presets, nearest: nearest,
    cleanAmount: cleanAmount, makePoint: makePoint, pointsOk: pointsOk,
    total: total, fmtAmount: fmtAmount, zoneName: zoneName, sideName: sideName, zoneLabel: zoneLabel, byZone: byZone,
    describe: describe, suggestCost: suggestCost, missingTemplates: missingTemplates,
    unitMatches: unitMatches, draftFrom: draftFrom, addMonths: addMonths, recallDue: recallDue,
    TECH: TECH, META_LIMITS: META_LIMITS, arUnits: arUnits, metaClean: metaClean, metaOk: metaOk, perTenth: perTenth, metaExpired: metaExpired, metaLines: metaLines
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  if (root) root.SyFaceCore = api;
})(typeof window !== 'undefined' ? window : null);
