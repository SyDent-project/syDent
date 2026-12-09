/* ═════════════════════════════════════════════════════════════════════════════════════════
   SyDent — ceph-core.js (M251 · ج1): تحليلُ السيفالومتريك — القسمُ النقيّ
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

  var api = {
    LANDMARKS: LANDMARKS, BY_KEY: BY_KEY, GROUPS: GROUPS, ANALYSES: ANALYSES, ANALYSIS_KEYS: ANALYSIS_KEYS, STAGES: STAGES, MAX_COORD: MAX_COORD,
    cleanAnalyses: cleanAnalyses, neededPoints: neededPoints, sanitizePoints: sanitizePoints, pointsKey: pointsKey,
    nextPoint: nextPoint, missingPoints: missingPoints, progress: progress, hitPoint: hitPoint, sizeMatches: sizeMatches,
    pushUndo: pushUndo, popUndo: popUndo, isMissingTable: isMissingTable
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  if (root) root.SyCephCore = api;
})(typeof window !== 'undefined' ? window : null);
