/* ═════════════════════════════════════════════════════════════════════════════════════════
   SyDent — ceph-core.js (M251 · ج1 · ج2): تحليلُ السيفالومتريك — القسمُ النقيّ
   ─────────────────────────────────────────────────────────────────────────────────────────
   جولةُ المالك (9/12/2026، من إعلان Dentlac): صورةُ السيفالومتريك الجانبية تُرسم نقاطاً مسمّاة، وتُحسب منها
   التحاليلُ الجاهزة، والطبيبُ يحرّك أي نقطة ويعتمد. المراجعة: WebCeph · CephX · Dolphin Imaging · OnyxCeph ·
   AudaxCeph — النقاطُ المسمّاة على الصورة نفسها وقائمتُها بجانبها عند الجميع.

   النموذج (migrations/251_ceph_analyses.sql):
   • ceph_analyses: تحليلٌ واحد لكل صورة سيفالومتريك — النقاطُ بكسلاتُ الصورة الأصلية { "<الرمز>": {x, y} }
     ومقاسُ الصورة التي وُضعت عليها، والتحاليلُ المختارة، وحالةُ الاعتماد. تحريكُ نقطةٍ من تحليلٍ معتمد يعيده مسودة
     (القاعدةُ تفرض ذلك، والصفحةُ تعكسه).
   • المعايرةُ تبقى حيث هي (patient_documents.calib_mm_per_px — M192): صورةٌ واحدة، مقياسٌ واحد.

   الاتجاه: الصورةُ قد تنظر يميناً أو يساراً — كلُّ قياسٍ بإشارة (أمام/خلف) يُبنى على اتجاهٍ تشريحي (بوريون ← أوربيتال،
   وإلا سرج ← ناسيون) لا على اتجاه الشاشة.

   هذا الملف بلا DOM: يُحمَّل ببطاقة المريض، ويُبرهَن بـnode (scripts/prove-ceph.js).
   ═════════════════════════════════════════════════════════════════════════════════════════ */
(function (root) {
  'use strict';

  /* النقاط — مرآةُ قائمة _ceph_points_ok بالهجرة (الرموزُ نفسُها حرفياً). الترتيبُ = ترتيبُ الرسم المقترح.
     g: المجموعة (base القاعدة القحفية · jaw الفكان · teeth الأسنان) · n: الاسم · d: التعريف */
  var LANDMARKS = [
    { k: 'S',   g: 'base',  n: 'السرج',                     d: 'مركزُ السرج التركي' },
    { k: 'N',   g: 'base',  n: 'الناسيون',                  d: 'أقصى نقطةٍ أمامية على الدرز الجبهي الأنفي' },
    { k: 'Po',  g: 'base',  n: 'البوريون',                  d: 'أعلى نقطةٍ على مجرى السمع الظاهر' },
    { k: 'Or',  g: 'base',  n: 'الأوربيتال',                d: 'أخفضُ نقطةٍ على الحافة السفلية للحجاج' },
    { k: 'Ba',  g: 'base',  n: 'الباسيون',                  d: 'أخفضُ نقطةٍ على الحافة الأمامية للثقبة العظمى' },
    { k: 'Ptm', g: 'base',  n: 'الشق الجناحي الفكي',         d: 'أعلى وأخلفُ نقطةٍ على الشق الجناحي الفكي' },
    { k: 'Co',  g: 'base',  n: 'الكونديليون',               d: 'أعلى وأخلفُ نقطةٍ على لقمة الفك السفلي' },
    { k: 'ANS', g: 'jaw',   n: 'الشوكة الأنفية الأمامية',     d: 'ذروةُ الشوكة الأنفية الأمامية' },
    { k: 'A',   g: 'jaw',   n: 'النقطة A',                  d: 'أعمقُ نقطةٍ على التقعّر الأمامي للفك العلوي' },
    { k: 'U1A', g: 'teeth', n: 'ذروة جذر الثنية العلوية',     d: 'ذروةُ جذر الثنية العلوية الأبرز' },
    { k: 'U1',  g: 'teeth', n: 'حدّ الثنية العلوية',          d: 'الحدُّ القاطع للثنية العلوية الأبرز' },
    { k: 'U1F', g: 'teeth', n: 'الوجه الشفوي للثنية العلوية',  d: 'أبرزُ نقطةٍ على الوجه الشفوي لتاج الثنية العلوية' },
    { k: 'L1',  g: 'teeth', n: 'حدّ الثنية السفلية',          d: 'الحدُّ القاطع للثنية السفلية الأبرز' },
    { k: 'L1A', g: 'teeth', n: 'ذروة جذر الثنية السفلية',     d: 'ذروةُ جذر الثنية السفلية الأبرز' },
    { k: 'L1F', g: 'teeth', n: 'الوجه الشفوي للثنية السفلية',  d: 'أبرزُ نقطةٍ على الوجه الشفوي لتاج الثنية السفلية' },
    { k: 'B',   g: 'jaw',   n: 'النقطة B',                  d: 'أعمقُ نقطةٍ على التقعّر الأمامي للفك السفلي' },
    { k: 'Pog', g: 'jaw',   n: 'البوغونيون',                d: 'أبرزُ نقطةٍ أمامية على الذقن العظمي' },
    { k: 'Gn',  g: 'jaw',   n: 'الغناثيون',                 d: 'منتصفُ محيط الذقن بين البوغونيون والمنتون' },
    { k: 'Me',  g: 'jaw',   n: 'المنتون',                   d: 'أخفضُ نقطةٍ على ارتفاق الفك السفلي' },
    { k: 'Go',  g: 'jaw',   n: 'الغونيون',                  d: 'أبرزُ نقطةٍ على زاوية الفك السفلي' },
    { k: 'Mo',  g: 'teeth', n: 'تراكب الأرحاء الأولى',        d: 'نقطةُ تراكب حدبات الرحى الأولى العلوية والسفلية' }
  ];
  var BY_KEY = {};
  LANDMARKS.forEach(function (l, i) { l.i = i; BY_KEY[l.k] = l; });
  var GROUPS = { base: 'القاعدة القحفية', jaw: 'الفكّان', teeth: 'الأسنان' };
  var MAX_COORD = 100000;   /* مرآةُ _ceph_points_ok */

  /* التحاليل الثلاثة وما يحتاجه كلٌّ منها من نقاط (ج2 يضيف القياسات نفسها) */
  var ANALYSES = {
    steiner:  { n: 'ستاينر',   need: ['S', 'N', 'A', 'B', 'Pog', 'Go', 'Gn', 'U1', 'U1A', 'U1F', 'L1', 'L1A', 'L1F', 'Mo'] },
    downs:    { n: 'داونز',    need: ['S', 'N', 'Po', 'Or', 'A', 'B', 'Pog', 'Gn', 'Me', 'Go', 'U1', 'U1A', 'L1', 'L1A', 'Mo'] },
    mcnamara: { n: 'ماكنمارا', need: ['N', 'Po', 'Or', 'Ba', 'Ptm', 'Co', 'ANS', 'A', 'Pog', 'Gn', 'Me', 'Go', 'U1F', 'L1F'] }
  };
  var ANALYSIS_KEYS = ['steiner', 'downs', 'mcnamara'];
  var STAGES = { pre: 'قبل العلاج', mid: 'أثناء العلاج', post: 'بعد العلاج' };
  /* حالاتُ ملف التقويم (مرآةُ ORTH_STATUS بـpp-ortho.js — احتياطٌ إن لم يُحمَّل) */
  var CASE_STATUS = { assessment: 'قيد الدراسة', active: 'علاج فعّال', retention: 'مرحلة التثبيت', finished: 'منتهٍ', stopped: 'متوقف' };

  function num(v) { return typeof v === 'number' && isFinite(v); }
  function round1(v) { return Math.round(v * 10) / 10; }

  /* التحاليلُ المختارة: المعروفةُ وحدها، بلا تكرار، بترتيبها الثابت — وإن فرغت فالثلاثة (مرآةُ قيد الهجرة: 1..3) */
  function cleanAnalyses(list) {
    var out = ANALYSIS_KEYS.filter(function (k) { return Array.isArray(list) && list.indexOf(k) > -1; });
    return out.length ? out : ANALYSIS_KEYS.slice();
  }
  /* النقاطُ اللازمة للتحاليل المختارة — بترتيب الرسم */
  function neededPoints(sel) {
    var a = cleanAnalyses(sel), want = {};
    a.forEach(function (k) { ANALYSES[k].need.forEach(function (p) { want[p] = true; }); });
    return LANDMARKS.filter(function (l) { return want[l.k]; }).map(function (l) { return l.k; });
  }
  /* تنقيةُ ما يأتي من القاعدة أو الذاكرة: رموزٌ معروفة · رقمان محدودان · منزلةٌ عشرية واحدة */
  function sanitizePoints(obj) {
    var out = {};
    if (!obj || typeof obj !== 'object' || Array.isArray(obj)) return out;
    LANDMARKS.forEach(function (l) {
      var p = Object.prototype.hasOwnProperty.call(obj, l.k) ? obj[l.k] : null;
      if (!p || typeof p !== 'object' || !num(p.x) || !num(p.y)) return;
      if (Math.abs(p.x) > MAX_COORD || Math.abs(p.y) > MAX_COORD) return;
      out[l.k] = { x: round1(p.x), y: round1(p.y) };
    });
    return out;
  }
  /* الحفظُ يكتب الشكلَ الذي تقبله القاعدة وحده: نسخةٌ نظيفة بترتيبٍ ثابت (فالمقارنةُ النصية تصلح لكشف التغيّر) */
  function pointsKey(P) { return JSON.stringify(sanitizePoints(P)); }
  /* النقطةُ التالية بلا موضع (بترتيب الرسم)، بدءاً بعد «from» ثم من البداية — null إن اكتملت */
  function nextPoint(sel, P, from) {
    var need = neededPoints(sel), start = from ? need.indexOf(from) + 1 : 0, i, k;
    for (i = 0; i < need.length; i++) {
      k = need[(start + i) % need.length];
      if (!P || !P[k]) return k;
    }
    return null;
  }
  function missingPoints(sel, P) { return neededPoints(sel).filter(function (k) { return !P || !P[k]; }); }
  function progress(sel, P) {
    var need = neededPoints(sel), done = need.filter(function (k) { return P && P[k]; }).length;
    return { done: done, total: need.length, complete: done === need.length };
  }
  /* أقربُ نقطةٍ موضوعة إلى موضعٍ على الصورة ضمن نصف قطرٍ (بكسلات الصورة) — للالتقاط والسحب */
  function hitPoint(P, x, y, r) {
    var best = null, bd = r * r;
    LANDMARKS.forEach(function (l) {
      var p = P && P[l.k]; if (!p) return;
      var dx = p.x - x, dy = p.y - y, dd = dx * dx + dy * dy;
      if (dd <= bd) { bd = dd; best = l.k; }
    });
    return best;
  }
  /* نقاطٌ وُضعت على صورةٍ بمقاسٍ آخر (أُعيد رفعها أو فُكّت بغير دقّتها) لا تُعرض كأنها صحيحة */
  function sizeMatches(row, iw, ih) {
    if (!row || !num(row.img_w) || !num(row.img_h)) return true;
    return Math.abs(row.img_w - iw) <= 1 && Math.abs(row.img_h - ih) <= 1;
  }
  /* سجلُّ التراجع: آخر 50 حالةً للنقاط */
  function pushUndo(stack, P) {
    stack.push(pointsKey(P));
    while (stack.length > 50) stack.shift();
    return stack;
  }
  function popUndo(stack) { return stack.length ? sanitizePoints(JSON.parse(stack.pop())) : null; }
  function isMissingTable(e) {
    var m = String((e && e.message) || ''), c = String((e && e.code) || '');
    return c === 'PGRST205' || c === '42P01' || /ceph_analyses/.test(m) && /schema cache|does not exist/.test(m);
  }


  /* ══ ج2 — المحرّك: الهندسة · القياسات · القيمُ الطبيعية (للبالغين، بلا تمييز جنس — قرارُ المالك) ══
     كلُّ زاويةٍ بالدرجات؛ كلُّ طولٍ يُحسب بالبكسل ثم يُضرب بالمعايرة (مم/بكسل) — بلا معايرة يبقى «—».
     الإشارةُ (أمام +) من الاتجاه التشريحي ant() لا من الشاشة. المصادر بـdocs/CEPH.md. */
  function sub(a, b) { return { x: a.x - b.x, y: a.y - b.y }; }
  function dot(a, b) { return a.x * b.x + a.y * b.y; }
  function len(a) { return Math.sqrt(a.x * a.x + a.y * a.y); }
  function unit(a) { var l = len(a); return l > 1e-9 ? { x: a.x / l, y: a.y / l } : null; }
  function mid(a, b) { return { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 }; }
  function deg(r) { return r * 180 / Math.PI; }
  /* الزاويةُ بين اتجاهين (0..180) */
  function angleV(u, v) {
    var a = unit(u), b = unit(v); if (!a || !b) return null;
    return deg(Math.acos(Math.max(-1, Math.min(1, dot(a, b)))));
  }
  /* الزاويةُ عند رأس (∠ a–o–b) */
  function angleAt(o, a, b) { return angleV(sub(a, o), sub(b, o)); }
  /* الزاويةُ الحادّة بين خطّين */
  function lineAngle(p1, p2, q1, q2) { var a = angleV(sub(p2, p1), sub(q2, q1)); return a == null ? null : Math.min(a, 180 - a); }
  /* الاتجاهُ الأمامي: بوريون ← أوربيتال (أفقي فرانكفورت)، وإلا سرج ← ناسيون */
  function ant(P) {
    if (P.Po && P.Or) return unit(sub(P.Or, P.Po));
    if (P.S && P.N) return unit(sub(P.N, P.S));
    return null;
  }
  /* بُعدُ نقطةٍ عن خطٍّ — موجبٌ أمامَه */
  function signedDist(p, l1, l2, a) {
    var d = unit(sub(l2, l1)); if (!d || !a) return null;
    var n = { x: -d.y, y: d.x }; if (dot(n, a) < 0) n = { x: -n.x, y: -n.y };
    return dot(sub(p, l1), n);
  }
  /* مستوى الإطباق: منتصفُ حدّي الثنيتين ← تراكبُ الأرحاء */
  function occl(P) { return (P.U1 && P.L1 && P.Mo) ? { a: mid(P.U1, P.L1), b: P.Mo } : null; }
  /* اتجاهُ مستوى الإطباق نحو الأمام */
  function occlAnt(P, a) { var o = occl(P); if (!o || !a) return null; var d = unit(sub(o.a, o.b)); return d && dot(d, a) < 0 ? { x: -d.x, y: -d.y } : d; }
  function r1(v) { return v == null || !isFinite(v) ? null : Math.round(v * 10) / 10; }

  /* القيمُ الطبيعية: { m: المتوسط, sd } أو { m, lo, hi } (مدى) أو null (لا قيمة واحدة) */
  function N(m, sd) { return { m: m, lo: m - sd, hi: m + sd, sd: sd }; }
  function R(m, lo, hi) { return { m: m, lo: lo, hi: hi }; }
  /* جدول McNamara المركّب (Table V، 1984): طولُ الفك العلوي الفعّال Co-A ⇒ المتوقَّع لطول الفك السفلي وارتفاع الوجه السفلي */
  var MCN_TABLE = [[80, 97, 100, 57, 58], [85, 105, 108, 60, 62], [90, 113, 116, 63, 64], [95, 122, 125, 67, 69], [100, 130, 133, 70, 74]];
  function mcnExpected(coA) {
    if (coA == null || coA < MCN_TABLE[0][0] || coA > MCN_TABLE[MCN_TABLE.length - 1][0]) return null;
    for (var i = 0; i < MCN_TABLE.length - 1; i++) {
      var a = MCN_TABLE[i], b = MCN_TABLE[i + 1];
      if (coA >= a[0] && coA <= b[0]) {
        var t = (coA - a[0]) / (b[0] - a[0]), L = function (k) { return Math.round((a[k] + (b[k] - a[k]) * t) * 10) / 10; };
        return { mand: [L(1), L(2)], lafh: [L(3), L(4)] };
      }
    }
    return null;
  }

  /* القياسات: k المعرّف · c الرمز المعروض · n الوصف · u الوحدة (° أو mm) · need النقاط · f الحساب (درجات، أو بكسلات للمم) */
  var MEASURES = {
    steiner: [
      { k: 'SNA', c: 'SNA', n: 'موقع الفك العلوي من قاعدة القحف', u: '°', need: ['S', 'N', 'A'], f: function (P) { return angleAt(P.N, P.S, P.A); }, norm: N(82, 2) },
      { k: 'SNB', c: 'SNB', n: 'موقع الفك السفلي من قاعدة القحف', u: '°', need: ['S', 'N', 'B'], f: function (P) { return angleAt(P.N, P.S, P.B); }, norm: N(80, 2) },
      { k: 'ANB', c: 'ANB', n: 'العلاقة بين الفكّين', u: '°', need: ['S', 'N', 'A', 'B'], f: function (P) { var a = angleAt(P.N, P.S, P.A), b = angleAt(P.N, P.S, P.B); return a == null || b == null ? null : a - b; }, norm: N(2, 2) },   // نقطتان متطابقتان ⇒ لا قيمة (لا «0» طبيعية كاذبة)
      { k: 'SNGoGn', c: 'SN–GoGn', n: 'زاوية المستوى الفكي السفلي', u: '°', need: ['S', 'N', 'Go', 'Gn'], f: function (P) { return lineAngle(P.S, P.N, P.Go, P.Gn); }, norm: N(32, 5) },
      { k: 'OPSN', c: 'OP–SN', n: 'ميل مستوى الإطباق', u: '°', need: ['S', 'N', 'U1', 'L1', 'Mo'], f: function (P) { var o = occl(P); return lineAngle(o.a, o.b, P.S, P.N); }, norm: N(14, 3) },
      { k: 'U1NAd', c: 'U1–NA', n: 'ميل الثنية العلوية', u: '°', need: ['N', 'A', 'U1', 'U1A'], f: function (P) { return lineAngle(P.U1A, P.U1, P.N, P.A); }, norm: N(22, 6) },
      { k: 'U1NAm', c: 'U1–NA', n: 'بروز الثنية العلوية', u: 'mm', need: ['N', 'A', 'U1F', 'Po', 'Or'], alt: ['S'], f: function (P, a) { return signedDist(P.U1F, P.N, P.A, a); }, norm: N(4, 3) },
      { k: 'L1NBd', c: 'L1–NB', n: 'ميل الثنية السفلية', u: '°', need: ['N', 'B', 'L1', 'L1A'], f: function (P) { return lineAngle(P.L1A, P.L1, P.N, P.B); }, norm: N(25, 6) },
      { k: 'L1NBm', c: 'L1–NB', n: 'بروز الثنية السفلية', u: 'mm', need: ['N', 'B', 'L1F', 'Po', 'Or'], alt: ['S'], f: function (P, a) { return signedDist(P.L1F, P.N, P.B, a); }, norm: N(4, 2) },
      { k: 'PogNB', c: 'Pog–NB', n: 'بروز الذقن (يُقارن ببروز الثنية السفلية)', u: 'mm', need: ['N', 'B', 'Pog', 'Po', 'Or'], alt: ['S'], f: function (P, a) { return signedDist(P.Pog, P.N, P.B, a); }, norm: null },
      { k: 'II', c: 'U1–L1', n: 'الزاوية بين الثنيتين', u: '°', need: ['U1', 'U1A', 'L1', 'L1A'], f: function (P) { return angleV(sub(P.U1A, P.U1), sub(P.L1A, P.L1)); }, norm: N(130, 5) }
    ],
    downs: [
      { k: 'FA', c: 'FH–NPog', n: 'الزاوية الوجهية', u: '°', need: ['Po', 'Or', 'N', 'Pog'], f: function (P) { return angleV(sub(P.Po, P.Or), sub(P.Pog, P.N)); }, norm: R(87.8, 82, 95) },
      { k: 'CX', c: 'NA–APog', n: 'زاوية التحدّب', u: '°', need: ['N', 'A', 'Pog', 'Po', 'Or'], alt: ['S'], f: function (P, a) {
        var t = angleAt(P.A, P.N, P.Pog), sd = signedDist(P.A, P.N, P.Pog, a); if (t == null || sd == null) return null; return (180 - t) * (sd < 0 ? -1 : 1); }, norm: R(0, -8.5, 10) },
      { k: 'AB', c: 'AB–NPog', n: 'مستوى A-B', u: '°', need: ['A', 'B', 'N', 'Pog', 'Po', 'Or'], alt: ['S'], f: function (P, a) {
        var t = lineAngle(P.A, P.B, P.N, P.Pog), dA = signedDist(P.A, P.N, P.Pog, a), dB = signedDist(P.B, P.N, P.Pog, a);
        if (t == null || dA == null) return null; return dB < dA ? -t : t; }, norm: R(-4.6, -9, 0) },
      { k: 'MPA', c: 'FH–GoMe', n: 'زاوية المستوى الفكي السفلي', u: '°', need: ['Po', 'Or', 'Go', 'Me'], f: function (P) { return lineAngle(P.Po, P.Or, P.Go, P.Me); }, norm: R(21.9, 17, 28) },
      { k: 'Y', c: 'SGn–FH', n: 'محور النمو (Y)', u: '°', need: ['S', 'Gn', 'Po', 'Or'], f: function (P) { return lineAngle(P.S, P.Gn, P.Po, P.Or); }, norm: R(59.4, 53, 66) },
      { k: 'OPFH', c: 'OP–FH', n: 'ميل مستوى الإطباق', u: '°', need: ['U1', 'L1', 'Mo', 'Po', 'Or'], f: function (P) { var o = occl(P); return lineAngle(o.a, o.b, P.Po, P.Or); }, norm: R(9.3, 1.5, 14) },
      { k: 'II', c: 'U1–L1', n: 'الزاوية بين الثنيتين', u: '°', need: ['U1', 'U1A', 'L1', 'L1A'], f: function (P) { return angleV(sub(P.U1A, P.U1), sub(P.L1A, P.L1)); }, norm: R(135.4, 130, 150.5) },
      { k: 'L1OP', c: 'L1–OP', n: 'الثنية السفلية على مستوى الإطباق (± عن 90°)', u: '°', need: ['L1', 'L1A', 'U1', 'Mo', 'Po', 'Or'], alt: ['S'], f: function (P, a) {
        var oa = occlAnt(P, a); if (!oa) return null; var t = angleV(sub(P.L1A, P.L1), oa); return t == null ? null : t - 90; }, norm: R(14.5, 3.5, 20) },
      { k: 'L1MP', c: 'L1–MP', n: 'الثنية السفلية على المستوى الفكي (± عن 90°)', u: '°', need: ['L1', 'L1A', 'Go', 'Me'], f: function (P) {
        var t = angleV(sub(P.L1, P.L1A), sub(P.Go, P.Me)); return t == null ? null : t - 90; }, norm: R(1.4, -8.5, 7) },
      { k: 'U1APog', c: 'U1–APog', n: 'بروز الثنية العلوية عن خط A-Pog', u: 'mm', need: ['U1', 'A', 'Pog', 'Po', 'Or'], alt: ['S'], f: function (P, a) { return signedDist(P.U1, P.A, P.Pog, a); }, norm: R(2.7, -1, 5) }
    ],
    mcnamara: [
      { k: 'ANp', c: 'A–Nperp', n: 'الفك العلوي من عمود الناسيون', u: 'mm', need: ['A', 'N', 'Po', 'Or'], f: function (P, a) { return dot(sub(P.A, P.N), a); }, norm: N(1, 2) },
      { k: 'PogNp', c: 'Pog–Nperp', n: 'الفك السفلي من عمود الناسيون', u: 'mm', need: ['Pog', 'N', 'Po', 'Or'], f: function (P, a) { return dot(sub(P.Pog, P.N), a); }, norm: N(-1, 4) },
      { k: 'CoA', c: 'Co–A', n: 'الطول الفعّال للفك العلوي', u: 'mm', need: ['Co', 'A'], f: function (P) { return len(sub(P.A, P.Co)); }, norm: null },
      { k: 'CoGn', c: 'Co–Gn', n: 'الطول الفعّال للفك السفلي', u: 'mm', need: ['Co', 'Gn'], f: function (P) { return len(sub(P.Gn, P.Co)); }, norm: 'mand' },
      { k: 'DIF', c: 'Co–Gn − Co–A', n: 'الفرق بين الفكّين', u: 'mm', need: ['Co', 'A', 'Gn'], f: function (P) { return len(sub(P.Gn, P.Co)) - len(sub(P.A, P.Co)); }, norm: null },
      { k: 'LAFH', c: 'ANS–Me', n: 'ارتفاع الوجه السفلي الأمامي', u: 'mm', need: ['ANS', 'Me'], f: function (P) { return len(sub(P.Me, P.ANS)); }, norm: 'lafh' },
      { k: 'MPA', c: 'FH–GoMe', n: 'زاوية المستوى الفكي السفلي', u: '°', need: ['Po', 'Or', 'Go', 'Me'], f: function (P) { return lineAngle(P.Po, P.Or, P.Go, P.Me); }, norm: N(22, 4) },
      { k: 'FAX', c: 'BaN–PtmGn', n: 'زاوية المحور الوجهي', u: '°', need: ['Ba', 'N', 'Ptm', 'Gn'], f: function (P) { return angleV(sub(P.Ba, P.N), sub(P.Gn, P.Ptm)); }, norm: N(90, 3.5) },
      { k: 'U1Av', c: 'U1–Avert', n: 'الثنية العلوية من عمود النقطة A', u: 'mm', need: ['U1F', 'A', 'Po', 'Or'], f: function (P, a) { return dot(sub(P.U1F, P.A), a); }, norm: R(5, 4, 6) },
      { k: 'L1APog', c: 'L1–APog', n: 'الثنية السفلية من خط A-Pog', u: 'mm', need: ['L1F', 'A', 'Pog', 'Po', 'Or'], alt: ['S'], f: function (P, a) { return signedDist(P.L1F, P.A, P.Pog, a); }, norm: R(2, 1, 3) }
    ]
  };
  /* كلُّ نقطةٍ يحتاجها تحليلٌ يجب أن تكون بقائمة need تحليله (يتحقق منه المثبت) */

  /* حالةُ القيمة: ok داخل المدى · mild خارجه بأقل من نصف عرضه · marked أبعد · والاتجاه */
  function classify(v, nm) {
    if (v == null || !nm) return null;
    var w = (nm.hi - nm.lo) / 2, st = (v >= nm.lo && v <= nm.hi) ? 'ok' : ((v < nm.lo - w || v > nm.hi + w) ? 'marked' : 'mild');
    return { st: st, dir: v > nm.hi ? 'high' : (v < nm.lo ? 'low' : '') };
  }
  /* نصُّ القيمة الطبيعية: «82 ± 2» أو «82 (82–95)» أو «4–6» */
  function normText(nm) {
    if (!nm) return '';
    if (nm.sd != null) return fmt(nm.m) + ' ± ' + fmt(nm.sd);
    if (nm.m != null && (nm.m !== (nm.lo + nm.hi) / 2 || nm.hi - nm.lo > 4)) return fmt(nm.m) + ' (' + fmt(nm.lo) + ' – ' + fmt(nm.hi) + ')';
    return fmt(nm.lo) + ' – ' + fmt(nm.hi);
  }
  function fmt(v) { var x = Math.round(v * 10) / 10; return (x < 0 ? '−' : '') + String(Math.abs(x)); }

  /* حسابُ تحليلٍ واحد: صفوفٌ { k, c, n, u, value, missing[], needsCalib, norm, normTxt, st, dir } */
  function compute(key, P, calib) {
    var list = MEASURES[key] || [], a = ant(P || {}), out = [], cal = num(calib) && calib > 0 ? calib : null;
    var coA = (P && P.Co && P.A && cal) ? len(sub(P.A, P.Co)) * cal : null, exp = mcnExpected(coA);
    list.forEach(function (m) {
      var need = m.need.slice();
      if (m.alt && need.indexOf('Po') > -1 && !(P.Po && P.Or) && P.S && P.N) need = need.filter(function (x) { return x !== 'Po' && x !== 'Or'; }).concat(m.alt, ['N']);
      var miss = need.filter(function (x, i) { return need.indexOf(x) === i && !(P && P[x]); });
      var row = { k: m.k, c: m.c, n: m.n, u: m.u, value: null, missing: miss, needsCalib: false, norm: null, normTxt: '', st: null, dir: '' };
      var nm = m.norm === 'mand' ? (exp ? R(null, exp.mand[0], exp.mand[1]) : null) : (m.norm === 'lafh' ? (exp ? R(null, exp.lafh[0], exp.lafh[1]) : null) : m.norm);
      if (nm && nm.m == null) nm = { m: (nm.lo + nm.hi) / 2, lo: nm.lo, hi: nm.hi, range: true };
      row.norm = nm; row.normTxt = nm ? (nm.range ? fmt(nm.lo) + ' – ' + fmt(nm.hi) : normText(nm)) : '';
      if (!miss.length) {
        var v = null;
        try { v = m.f(P, a); } catch (e) { v = null; }
        if (v != null && isFinite(v)) {
          if (m.u === 'mm') { if (cal) v = v * cal; else { row.needsCalib = true; v = null; } }
          row.value = r1(v);
          var c = classify(row.value, nm); if (c) { row.st = c.st; row.dir = c.dir; }
        }
      }
      out.push(row);
    });
    return out;
  }
  /* الصنفُ الهيكلي من ANB: أقل من 0 ⇒ III · 0–4 ⇒ I · أكثر من 4 ⇒ II */
  function skeletalClass(anb) { if (anb == null) return null; return anb < 0 ? 3 : (anb > 4 ? 2 : 1); }

  /* خطوطُ التحليل فوق الصورة: أزواجُ نقاط (والمبنيّةُ: مستوى الإطباق · عمودُ الناسيون · عمودُ A) */
  function lines(key, P) {
    var out = [], a = ant(P || {});
    function seg(p, q, t) { if (p && q) out.push({ a: p, b: q, t: t || '' }); }
    function axis(tip, apex) { if (tip && apex) { var d = sub(tip, apex); seg(apex, { x: tip.x + d.x * 0.15, y: tip.y + d.y * 0.15 }, 'axis'); } }
    function perp(from, toward) {   // عموديٌّ على فرانكفورت من نقطة، طولُه إلى مستوى «toward»
      if (!from || !a || !toward) return; var dn = { x: -a.y, y: a.x }; if (dot(dn, sub(toward, from)) < 0) dn = { x: -dn.x, y: -dn.y };
      var L = Math.abs(dot(sub(toward, from), dn)) * 1.05; seg(from, { x: from.x + dn.x * L, y: from.y + dn.y * L }, 'ref');
    }
    var o = occl(P);
    if (key === 'steiner') {
      seg(P.S, P.N, 'ref'); seg(P.N, P.A); seg(P.N, P.B); seg(P.Go, P.Gn); if (o) seg(o.a, o.b, 'occ'); axis(P.U1, P.U1A); axis(P.L1, P.L1A);
    } else if (key === 'downs') {
      seg(P.Po, P.Or, 'ref'); seg(P.N, P.Pog); seg(P.A, P.B); seg(P.Go, P.Me); seg(P.S, P.Gn); seg(P.A, P.Pog); if (o) seg(o.a, o.b, 'occ'); axis(P.U1, P.U1A); axis(P.L1, P.L1A);
    } else if (key === 'mcnamara') {
      seg(P.Po, P.Or, 'ref'); perp(P.N, P.Me || P.Pog); perp(P.A, P.Me || P.Pog); seg(P.Ba, P.N); seg(P.Ptm, P.Gn); seg(P.Go, P.Me); seg(P.Co, P.A); seg(P.Co, P.Gn); seg(P.ANS, P.Me); seg(P.A, P.Pog);
    }
    return out;
  }

  /* ── معقوليةُ المعايرة: مقياسٌ يجعل الرأسَ بحجمٍ مستحيل خطأٌ لا قياس (مثلاً خطٌّ طولُه 50 مم كُتب 10).
     بـ S وN موضوعتين: طولُ S-N (البالغ ≈ 65–80 مم، الطفل ≥ 55؛ مع تكبير الجهاز ≤ ~90) ⇒ المقبول 50–110.
     بلا S/N: الضلعُ الأطول للصورة (صورة الرأس ≈ 20–30 سم) ⇒ المقبول 80–600 مم. */
  var CALIB_SN = [50, 110], CALIB_IMG = [80, 600];
  function calibCheck(c, P, iw, ih) {
    if (!(isFinite(c) && c > 0)) return null;
    if (P && P.S && P.N) { var sn = len(sub(P.N, P.S)) * c; return { ok: sn >= CALIB_SN[0] && sn <= CALIB_SN[1], by: 'sn', mm: sn }; }
    var big = Math.max(iw || 0, ih || 0) * c;
    if (!(big > 0)) return { ok: true, by: 'none', mm: 0 };
    return { ok: big >= CALIB_IMG[0] && big <= CALIB_IMG[1], by: 'img', mm: big };
  }
  function calibIssue(chk) {   // نصُّ التنبيه — رقمٌ مفهوم للطبيب، لا mm/px
    if (!chk || chk.ok) return '';
    return chk.by === 'sn' ? 'بهذه المعايرة يصير طول S-N = ' + Math.round(chk.mm) + ' مم، والطبيعي نحو 65–80 مم'
                           : 'بهذه المعايرة يصير طول الصورة ' + (Math.round(chk.mm / 10 * 10) / 10) + ' سم، وصورة الرأس نحو 20–30 سم';
  }

  /* ── أسماءُ النقاط بلا تراكب: لكل نقطةٍ أوّلُ موضعٍ (من 22) لا يغطّي اسماً سبقه ولا نقطةً أخرى؛ وإلا الأقلُّ تغطية.
     items: [{id, x, y, text}] بإحداثيات الصورة · k = بكسلُ صورة لكل بكسل شاشة ⇒ {id: {x, y, anchor}} */
  var LABEL_SPOTS = [[8, -7, 's'], [8, 16, 's'], [-8, -7, 'e'], [-8, 16, 'e'], [0, -14, 'm'], [0, 26, 'm'], [16, 5, 's'], [-16, 5, 'e'],
                     [12, -24, 's'], [-12, -24, 'e'], [12, 34, 's'], [-12, 34, 'e'], [30, 5, 's'], [-30, 5, 'e'],
                     [0, -32, 'm'], [0, 44, 'm'], [26, -32, 's'], [-26, -32, 'e'], [26, 44, 's'], [-26, 44, 'e'], [46, 5, 's'], [-46, 5, 'e']];   // الأقربُ أولاً، ثم الأبعد إن ازدحمت
  function placeLabels(items, k) {
    k = k > 0 ? k : 1;
    var FS = 13 * k, CW = 9.6 * k, R = 7 * k, boxes = [], out = {};
    function area(a, b) { var w = Math.min(a[2], b[2]) - Math.max(a[0], b[0]), h = Math.min(a[3], b[3]) - Math.max(a[1], b[1]); return w > 0 && h > 0 ? w * h : 0; }
    var dots = items.map(function (it) { return { id: it.id, b: [it.x - R, it.y - R, it.x + R, it.y + R] }; });
    items.forEach(function (it) {
      var w = String(it.text).length * CW, best = null;
      LABEL_SPOTS.forEach(function (c, i) {
        var tx = it.x + c[0] * k, ty = it.y + c[1] * k, x0 = c[2] === 's' ? tx : (c[2] === 'e' ? tx - w : tx - w / 2);
        var b = [x0 - 2 * k, ty - FS * 1.3, x0 + w + 2 * k, ty + FS * 0.6], sc = 0;   // مع حدِّ الخط (stroke) وارتفاعِ السطر الحقيقي
        boxes.forEach(function (o) { sc += area(b, o) * 3; });   // اسمٌ فوق اسم أسوأُ ما يكون
        dots.forEach(function (d) { if (d.id !== it.id) sc += area(b, d.b) * 2; });
        if (!best || sc < best.sc - 1e-9) best = { sc: sc, x: tx, y: ty, a: c[2], b: b, i: i };
      });
      boxes.push(best.b);
      out[it.id] = { x: best.x, y: best.y, anchor: best.a === 's' ? 'start' : (best.a === 'e' ? 'end' : 'middle') };
    });
    return out;
  }

  /* ── دليلُ النقاط: رسمٌ تخطيطي لجمجمةٍ جانبية (الوجه يميناً) ومواضعُ النقاط الـ21 عليه — من رسمنا، لا صورةَ أحد.
     يُعرض بجانب التلميح ونقطتُه الحالية مُبرزة، ليعرف من لا يحفظ النقاط أين يضعها. */
  var GUIDE = {
    box: [10, 8, 186, 184],
    paths: [
      'M172 76C170 58 160 40 140 28C118 14 82 12 56 26C32 40 18 64 20 92C22 108 30 118 42 124',   // القحف
      'M70 118L87 88M88 82C89 94 101 94 102 82L130 79L168 76',                                    // قاعدةُ القحف والسرج
      'M172 76C176 82 180 88 184 94',                                                              // عظمُ الأنف
      'M166 98C170 104 174 110 179 113L170 115C166 120 165 127 170 136',                           // مقدّمُ الفك العلوي
      'M179 113L116 116',                                                                          // قبوُ الحنك
      'M112 92C106 100 108 108 112 112C116 108 118 100 112 92Z',                                   // الشقُّ الجناحي الفكي
      'M70 100C73 95 80 96 80 103L82 120C82 135 84 150 88 160C110 172 135 178 154 180C162 180 168 176 168 168C168 162 164 158 164 154L166 147'   // الفك السفلي
    ],
    ellipses: [[148, 82, 12, 10], [55, 94, 6, 6]],   // الحجاج · قضيبُ الأذن
    teeth: [[160, 118, 174, 144], [156, 166, 171, 142]],   // قاطعان: ذروة → حدّ
    rects: [[126, 133, 14, 8], [125, 141, 15, 8]],          // رحى علوية وسفلية
    pts: { S: [95, 87], N: [172, 76], Po: [55, 88], Or: [148, 92], Ba: [70, 118], Ptm: [112, 112], Co: [76, 97], ANS: [179, 113], A: [166, 123],
           U1A: [160, 118], U1: [174, 144], U1F: [171, 134], L1: [171, 142], L1A: [156, 166], L1F: [168, 151], B: [164, 156], Pog: [168, 168],
           Gn: [163, 177], Me: [154, 180], Go: [88, 160], Mo: [133, 141] }
  };

  var api = {
    LANDMARKS: LANDMARKS, BY_KEY: BY_KEY, GROUPS: GROUPS, ANALYSES: ANALYSES, ANALYSIS_KEYS: ANALYSIS_KEYS, STAGES: STAGES, CASE_STATUS: CASE_STATUS, MAX_COORD: MAX_COORD,
    cleanAnalyses: cleanAnalyses, neededPoints: neededPoints, sanitizePoints: sanitizePoints, pointsKey: pointsKey,
    nextPoint: nextPoint, missingPoints: missingPoints, progress: progress, hitPoint: hitPoint, sizeMatches: sizeMatches,
    pushUndo: pushUndo, popUndo: popUndo, isMissingTable: isMissingTable,
    MEASURES: MEASURES, MCN_TABLE: MCN_TABLE, mcnExpected: mcnExpected, compute: compute, classify: classify, normText: normText, fmt: fmt,
    skeletalClass: skeletalClass, lines: lines, ant: ant, signedDist: signedDist, angleAt: angleAt, angleV: angleV, lineAngle: lineAngle,
    CALIB_SN: CALIB_SN, CALIB_IMG: CALIB_IMG, calibCheck: calibCheck, calibIssue: calibIssue, placeLabels: placeLabels, GUIDE: GUIDE
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  if (root) root.SyCephCore = api;
})(typeof window !== 'undefined' ? window : null);
