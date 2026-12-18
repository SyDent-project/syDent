/* ═══════════════════════════════════════════════════════════════════════
   SyDent — pp-canals.js (M279): أطوالُ الأقنية — بطاقةُ «أقنية السن»
   ───────────────────────────────────────────────────────────────────────
   طلبُ المالك (17–18/12/2026): «بدي ضيف ميزة لعلاجات العصب بحيث اقدر حدد اطوال الاقنية» ثم «ازا في اقنية
   اضافية كمان نضيفة وباي جهة (وحشي انسي حنكي لساني…)». المراجعة: البرامجُ العامة (Open Dental · Dentrix ·
   CareStack) تكتفي بقوالب الملاحظات؛ برامجُ اللبية (TDO · DSN · wioclinic) تسجّل لكل قناةٍ طولَ العمل وآخرَ مبرد
   والحشو؛ و«سجلّي كير» يسجّل طولَ كل قناة بالمم مع قنواتٍ إضافية.

   النموذج (migrations/279_tooth_canals.sql):
   • بطاقةٌ لكل سن (لا لكل جلسة) — tooth_canals — تبقى ظاهرةً بجلسة الحشو والمتابعة لأنها للسن.
   • القناةُ = جذرٌ (R1–R3) + جهة (C · M · D · B · L · MB · ML · DB · DL · MM · DM) + رقم (MB2)؛ L حنكيةٌ بالفك العلوي
     ولسانيةٌ بالسفلي، فاسمُها يتبع الفك ولا يُخزَّن مرتين. الأقنيةُ الافتراضية حسب نوع السن (دائم ولبني)،
     والإضافيةُ اقتراحٌ بكبسة (MB2 · DL · MM · قناةٌ لسانية) أو «＋ قناة» بجذرها وجهتها.
   • الحفظُ ذرّي بدالة tooth_canals_save مع فحصِ «لم يتغيّر منذ قرأته» (جهازٌ ثانٍ لا يُكتب فوقه بصمت).
   • حذفُ آخر جلسةٍ لبية على السن يحذف بطاقته (بالقاعدة).
   المداخل: سطرٌ تحت جلسة المعالجة اللبية بجدول الجلسات · زرٌّ بنافذة السن · سطرٌ بتلميح السن على المخطط.
   القسمُ الأول دوالٌّ نقيّة (بلا DOM) يُبرهَن بـnode؛ المعرّفات والأصناف ببادئة cn-.
   ═══════════════════════════════════════════════════════════════════════ */

/* ── (١) النقيّ ─────────────────────────────────────────────────────────── */
var CN_SIDES = ['C', 'M', 'D', 'B', 'L', 'MB', 'ML', 'DB', 'DL', 'MM', 'DM'];
var CN_REFS = ['IE', 'CT', 'BC', 'LC', 'MBC', 'DBC', 'MLC', 'DLC', 'AC', 'RS'];
var CN_STATES = ['calc', 'sep', 'untreated'];
var CN_METHODS = ['eal', 'xray', 'both'];
var CN_ISO = [6, 8, 10, 15, 20, 25, 30, 35, 40, 45, 50, 55, 60, 70, 80, 90, 100, 110, 120, 130, 140];
var CN_TAPERS = [0.02, 0.03, 0.04, 0.05, 0.06, 0.07, 0.08, 0.09, 0.1, 0.12];
var CN_MAX = 8, CN_WL_MIN = 5, CN_WL_MAX = 40, CN_WL_WARN = 30;

/* شكلُ السن — رقمُ FDI أو رمزُ سنٍّ زائد (مضيف×10+موضع ⇒ شكلُ المضيف) */
function cnMorph(num) {
  var s = String(num == null ? '' : num);
  var n = parseInt(/^\d{3}$/.test(s) ? Math.floor(parseInt(s, 10) / 10) : s, 10);
  var q = Math.floor(n / 10), pos = n % 10;
  var primary = q >= 5 && q <= 8, qn = primary ? q - 4 : q;
  var upper = qn === 1 || qn === 2;
  var roots = primary ? (pos <= 3 ? 1 : (upper ? 3 : 2))
            : (pos <= 3 ? 1 : pos === 4 ? (upper ? 2 : 1) : pos === 5 ? 1 : (upper ? 3 : 2));
  var kind = primary ? (pos <= 2 ? 'incisor' : pos === 3 ? 'canine' : 'molar')
           : (pos <= 2 ? 'incisor' : pos === 3 ? 'canine' : pos <= 5 ? 'premolar' : 'molar');
  return { n: n, pos: pos, upper: upper, primary: primary, roots: roots, kind: kind, valid: q >= 1 && q <= 8 && pos >= 1 && pos <= (primary ? 5 : 8) };
}
/* الأقنيةُ الافتراضية لنوع السن */
function cnTemplate(num) {
  var m = cnMorph(num), c = function (r, s) { return { r: r, s: s, i: 1 }; };
  if (m.roots === 1) return [c('R1', 'C')];
  if (m.roots === 2 && m.upper) return [c('R1', 'B'), c('R2', 'L')];        // الضاحك الأول العلوي: دهليزي + حنكي
  if (m.roots === 2) return [c('R1', 'MB'), c('R1', 'ML'), c('R2', 'D')];  // الرحى السفلية: إنسيتان + وحشية
  return [c('R1', 'MB'), c('R2', 'DB'), c('R3', 'L')];                      // الرحى العلوية: MB · DB · P
}
/* الجذرُ الذي تقع فيه جهةٌ ما على هذا السن (لاقتراح الجذر) */
function cnRootForSide(num, s) {
  var m = cnMorph(num);
  if (m.roots === 1) return 'R1';
  if (m.roots === 2 && m.upper) return /L/.test(s) && !/B/.test(s) ? 'R2' : 'R1';
  if (m.roots === 2) return /^D/.test(s) ? 'R2' : 'R1';
  return /^D/.test(s) ? 'R2' : (s === 'L' || s === 'ML' || s === 'DL') ? 'R3' : 'R1';
}
function cnKey(c) { return c.r + ':' + c.s + ':' + (c.i || 1); }
function cnHas(list, r, s) { return (list || []).some(function (c) { return c.r === r && c.s === s; }); }
function cnNextIndex(list, r, s) {
  var mx = 0;
  (list || []).forEach(function (c) { if (c.r === r && c.s === s) mx = Math.max(mx, c.i || 1); });
  return mx + 1;
}
/* الترتيبُ: بالجذر ثم بترتيب الجهات ثم بالرقم */
function cnSort(list) {
  return (list || []).slice().sort(function (a, b) {
    return (a.r < b.r ? -1 : a.r > b.r ? 1 : 0) || (CN_SIDES.indexOf(a.s) - CN_SIDES.indexOf(b.s)) || ((a.i || 1) - (b.i || 1));
  });
}
/* القناةُ الوحيدة بجذرٍ تنقسم: «C» تصير الجهةَ المقابلة للمضافة (L ⇒ B · M ⇒ D…)، والجهةُ المفردة (D) تصير
   دهليزيتَها حين يُضاف لسانيُّها (DL ⇒ D صارت DB). وإلا تبقى كما هي. يُعيد القائمةَ الجديدة (لا يغيّر المُمرَّرة). */
var CN_OPP = { L: 'B', B: 'L', M: 'D', D: 'M' };
function cnAdd(list, r, s, extra) {
  var out = (list || []).map(function (c) { return Object.assign({}, c); });
  if (out.length >= CN_MAX || CN_SIDES.indexOf(s) < 0 || !/^R[123]$/.test(r)) return null;
  var onRoot = out.filter(function (c) { return c.r === r; });
  if (s === 'C' && onRoot.length) return null;                                      // «القناة» وحدها لا تجاور غيرَها
  if (onRoot.length === 1 && onRoot[0].s === 'C' && (onRoot[0].i || 1) === 1) {
    var op = CN_OPP[s] || (s.length === 2 && CN_OPP[s.charAt(1)] ? s.charAt(0) + CN_OPP[s.charAt(1)] : null);
    if (op && op !== s) onRoot[0].s = op;
  } else if (onRoot.length === 1 && s.length === 2 && onRoot[0].s === s.charAt(0) && (s.charAt(1) === 'L' || s.charAt(1) === 'B')) {
    onRoot[0].s = s.charAt(0) + CN_OPP[s.charAt(1)];
  }
  var c = Object.assign({ r: r, s: s, i: cnNextIndex(out, r, s) }, extra || {});
  if (c.i > 3) return null;
  out.push(c);
  return cnSort(out);
}
/* اقتراحاتٌ بكبسة: أقنيةُ النوع الغائبة + الإضافيةُ الشائعة تشريحياً */
function cnSuggest(num, list) {
  var m = cnMorph(num), out = [], seen = {};
  function push(r, s) {
    var k = r + ':' + s;
    if (seen[k]) return; seen[k] = 1;
    var next = cnAdd(list, r, s);
    if (next) out.push({ r: r, s: s, i: cnNextIndex(list, r, s) });
  }
  cnTemplate(num).forEach(function (c) { if (!cnHas(list, c.r, c.s) && !(c.s === 'C' && (list || []).some(function (x) { return x.r === c.r; }))) push(c.r, c.s); });
  if (m.kind === 'molar' && m.upper && m.roots === 3) push('R1', 'MB');             // MB2
  if (m.kind === 'molar' && !m.upper && m.roots === 2) { push('R2', 'DL'); if (!m.primary) push('R1', 'MM'); }
  if (!m.primary && m.roots === 1 && !m.upper && (m.kind === 'incisor' || m.kind === 'canine' || m.kind === 'premolar')) push('R1', 'L');
  if (!m.primary && m.roots === 1 && m.upper && m.kind === 'premolar') push('R1', 'L');
  return out;
}
/* الاسمُ: رمزٌ دولي يتبع الفك (L ⇒ P بالعلوي) واسمٌ عربي/إنجليزي */
var CN_AR = { C: 'القناة', M: 'الإنسية', D: 'الوحشية', B: 'الدهليزية', MB: 'الإنسية الدهليزية', DB: 'الوحشية الدهليزية', MM: 'الإنسية الوسطى', DM: 'الوحشية الوسطى' };
var CN_EN = { C: 'Canal', M: 'Mesial', D: 'Distal', B: 'Buccal', MB: 'Mesiobuccal', DB: 'Distobuccal', MM: 'Middle mesial', DM: 'Middle distal' };
var CN_ORD_AR = { 2: 'الثانية', 3: 'الثالثة' };
function cnAbbr(c, num) {
  if (c.nm) return String(c.nm);
  var up = cnMorph(num).upper, s = c.s;
  if (s === 'C') return (c.i || 1) > 1 ? 'C' + c.i : 'C';
  var a = up ? s.replace('L', 'P') : s;
  return a + ((c.i || 1) > 1 ? String(c.i) : '');
}
function cnName(c, num, en) {
  var up = cnMorph(num).upper, s = c.s, base;
  if (en) {
    base = s === 'L' ? (up ? 'Palatal' : 'Lingual') : s === 'ML' ? (up ? 'Mesiopalatal' : 'Mesiolingual') : s === 'DL' ? (up ? 'Distopalatal' : 'Distolingual') : CN_EN[s];
    return base + ((c.i || 1) > 1 ? ' ' + c.i : '');
  }
  base = s === 'L' ? (up ? 'الحنكية' : 'اللسانية') : s === 'ML' ? (up ? 'الإنسية الحنكية' : 'الإنسية اللسانية') : s === 'DL' ? (up ? 'الوحشية الحنكية' : 'الوحشية اللسانية') : CN_AR[s];
  return base + ((c.i || 1) > 1 ? ' ' + (CN_ORD_AR[c.i] || c.i) : '');
}
/* الاسمُ المعروض بالقوائم: بلا «القناة» للسن ذي القناة الواحدة */
function cnLabel(c, num) { return c.s === 'C' && !c.nm ? '' : cnAbbr(c, num); }
/* المرجعُ التاجي الافتراضي */
function cnDefaultRef(c, num) {
  var m = cnMorph(num), s = c.s;
  if (m.kind === 'incisor') return 'IE';
  if (m.kind === 'canine') return 'CT';
  if (m.kind === 'premolar') return /L/.test(s) && !/B/.test(s) ? 'LC' : 'BC';
  if (s === 'DL') return 'DLC';
  if (s === 'ML') return 'MLC';
  if (s === 'L') return m.upper ? 'MLC' : 'DLC';
  if (s === 'D' || s === 'DB' || s === 'DM') return 'DBC';
  return 'MBC';
}
var CN_REF_AR = { IE: 'الحافة القاطعة', CT: 'ذروة الناب', BC: 'الحدبة الدهليزية', LC: 'الحدبة الحنكية/اللسانية', MBC: 'الحدبة الإنسية الدهليزية',
  DBC: 'الحدبة الوحشية الدهليزية', MLC: 'الحدبة الإنسية الحنكية/اللسانية', DLC: 'الحدبة الوحشية الحنكية/اللسانية', AC: 'حافة الحفرة', RS: 'حافة الترميم' };
var CN_REF_EN = { IE: 'Incisal edge', CT: 'Cusp tip', BC: 'Buccal cusp', LC: 'Palatal/lingual cusp', MBC: 'Mesiobuccal cusp', DBC: 'Distobuccal cusp',
  MLC: 'Mesiopalatal/lingual cusp', DLC: 'Distopalatal/lingual cusp', AC: 'Access cavity edge', RS: 'Restoration edge' };
function cnRefLabel(code, num, en) {
  var up = cnMorph(num).upper, t = (en ? CN_REF_EN : CN_REF_AR)[code] || '';
  if (!t) return '';
  return en ? t.replace('Palatal/lingual', up ? 'Palatal' : 'Lingual').replace('palatal/lingual', up ? 'palatal' : 'lingual')
            : t.replace('الحنكية/اللسانية', up ? 'الحنكية' : 'اللسانية');
}
/* الطولُ من نصّ المستخدم: أرقامٌ عربية · فاصلةٌ عشرية عربية/إنجليزية ⇒ رقمٌ بمنزلةٍ واحدة، أو null (فارغ)، أو NaN (خطأ) */
function cnParseLen(v) {
  var s = String(v == null ? '' : v).trim()
    .replace(/[٠-٩]/g, function (d) { return String('٠١٢٣٤٥٦٧٨٩'.indexOf(d)); })
    .replace(/[۰-۹]/g, function (d) { return String('۰۱۲۳۴۵۶۷۸۹'.indexOf(d)); })
    .replace(/[٫,،]/g, '.').replace(/\s*(مم|mm)$/i, '');
  if (s === '') return null;
  if (!/^\d{1,2}(\.\d)?$/.test(s)) return NaN;
  var n = Math.round(parseFloat(s) * 10) / 10;
  return (n >= CN_WL_MIN && n <= CN_WL_MAX) ? n : NaN;
}
function cnFmtLen(n) { return (n == null || n === '') ? '' : String(Math.round(Number(n) * 10) / 10); }
/* شكلُ البطاقة — مرآةُ _canals_ok بالقاعدة */
function cnCanalsOk(p) {
  if (!Array.isArray(p) || p.length < 1 || p.length > CN_MAX) return false;
  var seen = {}, KEYS = { r: 1, s: 1, i: 1, wl: 1, ref: 1, f: 1, tp: 1, cone: 1, st: 1, n: 1, rx: 1, e: 1, nm: 1 };
  for (var j = 0; j < p.length; j++) {
    var e = p[j];
    if (!e || typeof e !== 'object' || Array.isArray(e)) return false;
    for (var k in e) if (!KEYS[k]) return false;
    if (['R1', 'R2', 'R3'].indexOf(e.r) < 0 || CN_SIDES.indexOf(e.s) < 0 || [1, 2, 3].indexOf(e.i) < 0) return false;
    var id = e.r + ':' + e.s + ':' + e.i;
    if (seen[id]) return false; seen[id] = 1;
    if (e.wl != null && (typeof e.wl !== 'number' || e.wl < CN_WL_MIN || e.wl > CN_WL_MAX || Math.round(e.wl * 10) !== e.wl * 10)) return false;
    if (e.ref != null && CN_REFS.indexOf(e.ref) < 0) return false;
    if (e.f != null && (typeof e.f !== 'number' || e.f % 1 || e.f < 6 || e.f > 140)) return false;
    if (e.cone != null && (typeof e.cone !== 'number' || e.cone % 1 || e.cone < 6 || e.cone > 140)) return false;
    if (e.tp != null && (typeof e.tp !== 'number' || e.tp < 0.02 || e.tp > 0.12 || Math.abs(Math.round(e.tp * 100) - e.tp * 100) > 1e-9)) return false;
    if (e.st != null && CN_STATES.indexOf(e.st) < 0) return false;
    if (e.n != null && (typeof e.n !== 'string' || e.n.length > 120)) return false;
    if (e.nm != null && (typeof e.nm !== 'string' || !e.nm.trim() || e.nm.trim().length > 24)) return false;
    if (e.rx != null && typeof e.rx !== 'boolean') return false;
    if (e.e != null && typeof e.e !== 'boolean') return false;
  }
  return true;
}
/* ملخّصُ البطاقة سطراً: «MB 21 · DB 20.5 · P 22 مم» — الأقنيةُ ذات الطول وحدها؛ القناةُ الواحدة «21 مم» */
function cnSummary(canals, num, en) {
  var withLen = cnSort(canals).filter(function (c) { return c.wl != null; });
  if (!withLen.length) return '';
  var parts = withLen.map(function (c) { var a = cnLabel(c, num); return (a ? a + ' ' : '') + cnFmtLen(c.wl) + (c.e ? '~' : ''); });
  return parts.join(' · ') + (en ? ' mm' : ' مم');
}
/* جلسةُ معالجةٍ لبية على سن — مرآةُ _canals_session_cleanup بالقاعدة: جلسةُ سنٍّ (لا متابعة ولا حالة) على رمز جذر
   أو لعلاجٍ جذري، وليست وتداً (M233). tx = علاجُها من الكتالوج (أو null). */
function cnIsEndoSession(s, tx) {
  if (!s || !s.tooth_num || s.parent_id || (s.status || 'completed') === 'condition') return false;
  if (!/^[1-8][1-8][1-4]?$/.test(String(s.tooth_num))) return false;
  if (tx && tx.root_post) return false;
  return /^(R[123]){1,3}$/.test(String(s.surface || '')) || !!(tx && tx.target_part === 'root');
}
/* الجذورُ التي تغطيها جلساتُ السن اللبية (للبطاقة الأولى): ['R1','R2'] — فارغةٌ إن لم تحمل رموز جذور */
function cnRootsOf(list) {
  var set = {};
  (list || []).forEach(function (s) { (String(s.surface || '').match(/R[123]/g) || []).forEach(function (r) { set[r] = 1; }); });
  return Object.keys(set).sort();
}
/* ج3: صورُ أشعة السن للقياس — المربوطةُ بالسن أولاً (ذروية ثم مجنّحة ثم غيرهما، الأحدثُ أولاً) ثم بقيةُ أشعة المريض */
var CN_XR_ORDER = { periapical: 0, bitewing: 1, panoramic: 2, cephalometric: 4, other: 3 };
function cnXrSort(list, n, hasTooth) {
  var day = function (f) { return f.taken_at || String(f.created_at || '').slice(0, 10); };
  return list.slice().sort(function (a, b) {
    var ta = hasTooth(a, n) ? 0 : 1, tb = hasTooth(b, n) ? 0 : 1;
    if (ta !== tb) return ta - tb;
    var oa = CN_XR_ORDER[a.xray_type] != null ? CN_XR_ORDER[a.xray_type] : 3, ob = CN_XR_ORDER[b.xray_type] != null ? CN_XR_ORDER[b.xray_type] : 3;
    if (oa !== ob) return oa - ob;
    var da = day(a), db = day(b);
    return da < db ? 1 : da > db ? -1 : String(b.created_at || '').localeCompare(String(a.created_at || ''));
  });
}
/* ج3: قياسٌ عاد من الأشعة ⇒ الطولُ تقدير (e) · الطريقةُ «الأشعة» (أو «الاثنان» إن كانت «محدد الذروة») */
function cnApplyMeasure(E, idx, mm) {
  var c = E && E.canals[idx];
  if (!c || !(mm >= CN_WL_MIN && mm <= CN_WL_MAX)) return false;
  c.wl = Math.round(mm * 10) / 10; c.e = true;
  E.method = !E.method ? 'xray' : E.method === 'eal' ? 'both' : E.method;
  E.dirty = true;
  return true;
}

/* ج2: إعادةُ المعالجة — اسمُ العلاج («إعادة معالجة» · «اعادة معالجة لبية»…) بلا همزةٍ أو تشكيل */
function cnIsRetreatName(name) {
  var t = String(name || '').replace(/[\u064B-\u0652\u0640]/g, '').replace(/[أإآ]/g, 'ا');
  return /اعادة\s*(ال)?معالجة|re-?treat/i.test(t);
}
/* ج2: بطاقةُ إعادة المعالجة تبدأ بتشريح القديمة (الجذر · الجهة · الاسم · الجذر الإضافي) بلا قياساتها */
function cnCarryAnatomy(list) {
  return cnSort(list || []).map(function (c) {
    var o = { r: c.r, s: c.s, i: c.i || 1 };
    if (c.nm) o.nm = c.nm;
    if (c.rx) o.rx = true;
    return o;
  });
}
/* ج2: نصُّ النسخ — سطرٌ للرأس ثم سطرٌ لكل قناة (الطول · المرجع · المبرد/الاستدقاق · القمع · الحالة · الملاحظة) */
var CN_METHOD_AR = { eal: 'محدد الذروة', xray: 'الأشعة', both: 'محدد الذروة + الأشعة' };
var CN_ST_AR = { calc: 'متكلسة', sep: 'أداة مكسورة', untreated: 'لم تُعالج' };
function cnIso(v) { return '#' + (v < 10 ? '0' + v : v); }
function cnTaper(v) { return '0.' + String(Math.round(v * 100)).padStart(2, '0'); }   /* «0.06» لا «.06»: النقطةُ الأولى تنقلب بالعربية */
function cnCopyText(card, num, toothLabel) {
  if (!card) return '';
  var head = 'السن ' + (toothLabel || num) + ' — أطوال الأقنية';
  var meta = [];
  if (card.method && CN_METHOD_AR[card.method]) meta.push(CN_METHOD_AR[card.method]);
  if (card.c_shaped) meta.push('أقنية بشكل C');
  var lines = [head + (meta.length ? ' (' + meta.join(' · ') + ')' : '')];
  cnSort(card.canals).forEach(function (c) {
    var bits = [];
    if (c.wl != null) bits.push(cnFmtLen(c.wl) + ' مم' + (c.e ? ' (تقدير من الأشعة)' : ''));
    var ref = c.ref || null;
    if (c.wl != null && ref) bits.push(cnRefLabel(ref, num));
    if (c.f) bits.push('مبرد ' + cnIso(c.f) + (c.tp ? ' ' + cnTaper(c.tp) : ''));
    else if (c.tp) bits.push('استدقاق ' + cnTaper(c.tp));
    if (c.cone) bits.push('قمع ' + cnIso(c.cone));
    if (c.st && CN_ST_AR[c.st]) bits.push(CN_ST_AR[c.st]);
    if (c.rx) bits.push('جذر إضافي');
    if (c.n) bits.push(c.n);
    var name = cnLabel(c, num) || 'القناة';
    lines.push('• ' + name + ': ' + (bits.length ? bits.join(' — ') : '—'));
  });
  if (card.note) lines.push('ملاحظة: ' + card.note);
  return lines.join('\n');
}

/* البطاقةُ الأولى: أقنيةُ النوع على الجذور المعالَجة (كلُّها إن لم تُعرف) */
function cnInitial(num, roots) {
  var t = cnTemplate(num), m = cnMorph(num);
  if (!roots || !roots.length || roots.length >= m.roots) return t;
  var f = t.filter(function (c) { return roots.indexOf(c.r) >= 0; });
  return f.length ? f : t;
}

/* ── (٢) الصفحة ─────────────────────────────────────────────────────────── */
var _cnCards = [], _cnMissing = false, _cnLoaded = false, _cnFailed = false;
var _cnEdit = null;   // { tooth, card, canals, sessionId, open, dirty }

function cnIsMissingTable(err) {
  var m = String((err && (err.message || err.code)) || '');
  return /tooth_canals|PGRST205|42P01/.test(m) && /does not exist|not find|schema cache|42P01|PGRST205/.test(m);
}
async function cnLoad() {
  if (!window.sb || typeof patientId === 'undefined' || !patientId) return;
  try {
    var r = await window.sb.from('tooth_canals').select('*').eq('patient_id', patientId).order('created_at', { ascending: false });
    if (r && !r.error && Array.isArray(r.data)) { _cnCards = r.data; _cnMissing = false; _cnFailed = false; }
    else if (r && r.error && cnIsMissingTable(r.error)) { _cnCards = []; _cnMissing = true; _cnFailed = false; }
    else { _cnFailed = true; console.warn('tooth_canals load failed:', r && r.error); }   /* القائمةُ السابقة تبقى */
  } catch (e) { _cnFailed = true; console.warn('tooth_canals load failed:', e); }
  _cnLoaded = true;
}
function cnCardOf(n) {
  n = String(n);
  for (var i = 0; i < _cnCards.length; i++) if (_cnCards[i] && String(_cnCards[i].tooth_num) === n && _cnCards[i].state === 'active') return _cnCards[i];
  return null;
}
function cnPrevOf(n) {
  n = String(n);
  return _cnCards.filter(function (c) { return c && String(c.tooth_num) === n && c.state === 'previous'; })
    .sort(function (a, b) { return String(b.archived_at || '').localeCompare(String(a.archived_at || '')); });
}
function cnTxOf(s) {
  var k = (typeof sessionTreatmentKey === 'function') ? sessionTreatmentKey(s) : (s && s.treatment_key);
  return (k && typeof getTreatment === 'function') ? getTreatment(k) : null;
}
function cnSessIsEndo(s) { return cnIsEndoSession(s, cnTxOf(s)); }
function cnEndoSessionsOf(n) {
  n = String(n);
  return ((typeof sessions !== 'undefined' && sessions) ? sessions : []).filter(function (s) { return String(s.tooth_num) === n && cnSessIsEndo(s); });
}
function cnEsc(s) { return (typeof escapeHtml === 'function') ? escapeHtml(String(s == null ? '' : s)) : String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return '&#' + c.charCodeAt(0) + ';'; }); }
function cnRef(n) { return (typeof toothRef === 'function') ? toothRef(n) : String(n); }
function cnRootLabel(r, n) { return (typeof rootLabelFor === 'function') ? rootLabelFor(r, n) : r; }
function cnDate(d) { return (window.SyDT && window.SyDT.numDate && window.SyDT.numDate(d)) || String(d || '').slice(0, 10); }
function cnToday() { return (typeof toDay === 'function') ? toDay() : new Date().toISOString().slice(0, 10); }
function cnAvailable() { return _cnLoaded && !_cnMissing; }

/* ═════════════════════ المداخل ═════════════════════ */
/* سطرُ جدول الجلسات تحت جلسة المعالجة اللبية */
function cnSessLine(s) {
  if (!cnAvailable() || window.__historyMode) return '';
  if (s && s.parent_id) return cnFuChildLine(s);   /* ج2: زيارةُ متابعةٍ لمعالجةٍ لبية — بطاقةُ سنّ أساسيتها */
  if (!cnSessIsEndo(s)) return '';
  var st = s.status || 'completed', card = cnCardOf(s.tooth_num);
  var sum = card ? cnSummary(card.canals, s.tooth_num) : '';
  if (sum) {
    var sumEn = cnSummary(card.canals, s.tooth_num, true);
    return '<button type="button" class="cn-line cn-has" onclick="cnOpen(\'' + cnEsc(s.tooth_num) + '\',\'' + s.id + '\')" title="أطوال الأقنية — اضغط للتفاصيل أو التعديل">'
      + '<span class="cn-ic">📏</span><span class="cn-sum" data-en="' + cnEsc(sumEn) + '">' + cnEsc(sum) + '</span></button>';
  }
  if (st === 'planned' || st === 'referred' || st === 'existing_other') return '';
  return '<button type="button" class="cn-line" data-sub-write onclick="cnOpen(\'' + cnEsc(s.tooth_num) + '\',\'' + s.id + '\')">📏 أطوال الأقنية</button>';
}
/* ج2: صفُّ المتابعة بجدول الجلسات — البطاقةُ إن وُجدت (لا زرَّ إضافة: الأساسيةُ تحمله) */
function cnBaseOf(s) {
  if (!s || !s.parent_id) return null;
  return ((typeof sessions !== 'undefined' && sessions) ? sessions : []).filter(function (x) { return x.id === s.parent_id; })[0] || null;
}
function cnFuChildLine(s) {
  var b = cnBaseOf(s);
  if (!b || !cnSessIsEndo(b)) return '';
  var card = cnCardOf(b.tooth_num), sum = card ? cnSummary(card.canals, b.tooth_num) : '';
  if (!sum) return '';
  return '<button type="button" class="cn-line cn-has" onclick="cnOpen(\'' + cnEsc(b.tooth_num) + '\',\'' + b.id + '\')" title="أطوال أقنية السن — اضغط للتفاصيل أو التعديل">'
    + '<span class="cn-ic">📏</span><span class="cn-sum" data-en="' + cnEsc(cnSummary(card.canals, b.tooth_num, true)) + '">' + cnEsc(sum) + '</span></button>';
}
/* ج2: نافذةُ جلسة المتابعة — سطرُ البطاقة تحت ملخّص الأساسية (طولُ الأقنية يُقاس غالباً بزيارةٍ لاحقة) */
function cnFuLine(base) {
  if (!cnAvailable() || window.__historyMode || !base || base.parent_id || !cnSessIsEndo(base)) return '';
  var card = cnCardOf(base.tooth_num), sum = card ? cnSummary(card.canals, base.tooth_num) : '';
  if (sum) return '<div class="cn-fu"><button type="button" class="cn-line cn-has" onclick="cnOpen(\'' + cnEsc(base.tooth_num) + '\',\'' + base.id + '\')" title="أطوال أقنية السن — اضغط للتفاصيل أو التعديل">'
    + '<span class="cn-ic">📏</span><span class="cn-sum" data-en="' + cnEsc(cnSummary(card.canals, base.tooth_num, true)) + '">' + cnEsc(sum) + '</span></button></div>';
  return '<div class="cn-fu"><button type="button" class="cn-line" data-sub-write onclick="cnOpen(\'' + cnEsc(base.tooth_num) + '\',\'' + base.id + '\')">📏 أطوال الأقنية</button></div>';
}
/* ج2: الملاحظةُ الذكية بنافذة السن — سطرُ الأطوال كما هي لعلاجٍ لبيٍّ على سنٍّ له بطاقة */
function cnAiLine() {
  if (!cnAvailable() || typeof currentTooth === 'undefined' || !currentTooth || typeof pendingToothStatus === 'undefined' || !pendingToothStatus) return '';
  var tx = (typeof getTreatment === 'function') ? getTreatment(pendingToothStatus) : null;
  if (!tx || tx.target_part !== 'root' || tx.root_post) return '';
  var card = cnCardOf(currentTooth), sum = card ? cnSummary(card.canals, currentTooth) : '';
  return sum ? 'أطوال الأقنية: ' + sum : '';
}
/* ج2: ما يعيده المساعد يحمل الأطوالَ حرفياً — وإلا يُلحق سطرُها كما هو (لا رقمَ يتغيّر أو يسقط) */
function cnAiEnsure(text, line) {
  text = String(text || '');
  if (!line) return text;
  var nums = (line.match(/\d+(?:\.\d)?~?/g) || []).map(function (x) { return x.replace('~', ''); });
  var have = nums.every(function (n) { return new RegExp('(^|[^\\d.])' + n.replace('.', '\\.') + '(?![\\d.]*\\d)').test(text); });
  return have ? text : (text.replace(/\s+$/, '') + '\n' + line);
}

/* زرُّ نافذة السن: سنٌّ عليه معالجةٌ لبية أو بطاقة */
function cnToothBtn(n) {
  if (!cnAvailable() || window.__historyMode || window.__examMode || window.__batchMode) return '';
  var card = cnCardOf(n);
  if (!card && (!cnEndoSessionsOf(n).length || cnLockedView())) return '';   /* بالقراءة: البطاقةُ القائمة وحدها تُعرض */
  var sum = card ? cnSummary(card.canals, n) : '';
  return '<button class="topt cn-open" title="طول كل قناة وجهتها ومرجعها — والأقنية الإضافية" onclick="cnOpen(\'' + cnEsc(n) + '\',null)">📏 أطوال الأقنية'
    + (sum ? ' <span class="cn-btn-sum" data-en="' + cnEsc(cnSummary(card.canals, n, true)) + '">' + cnEsc(sum) + '</span>' : '') + '</button>';
}
/* سطرُ تلميح السن على المخطط */
function cnTipRow(n) {
  if (!cnAvailable() || window.__historyMode) return '';
  var card = cnCardOf(n), sum = card ? cnSummary(card.canals, n) : '';
  if (!sum) return '';
  return '<div class="tip-row"><span class="tip-dot" style="background:var(--purple, #a78bfa)"></span><b>أطوال الأقنية:</b> <span data-en="'
    + cnEsc(cnSummary(card.canals, n, true)) + '">' + cnEsc(sum) + '</span>' + (card.c_shaped ? ' <span class="cn-tip-c">C</span>' : '') + '</div>';
}

/* ═════════════════════ النافذة ═════════════════════ */
function cnLockedView() {
  return !!((window.SyDentSub && window.SyDentSub.isReadOnly && window.SyDentSub.isReadOnly())
    || (document.documentElement && document.documentElement.getAttribute('data-sub-level') === 'read'));
}
async function cnOpen(n, sessId) {
  n = String(n);
  if (!cnAvailable()) { showToast(_cnMissing ? '📏 أطوال الأقنية غير مفعّلة بعد على قاعدة البيانات' : '📏 تعذّر تحميل أطوال الأقنية — حدّث الصفحة'); return; }
  if (window.__historyMode) { showToast('🕰️ عرض تاريخي للقراءة فقط — أنهِ العرض للتعديل'); return; }
  if (window.__examMode) { showToast('🩺 أنهِ وضع الفحص الأولي أولاً'); return; }
  if (window.__batchMode) { showToast('☑️ أنهِ وضع التحديد المتعدد أولاً'); return; }
  if (typeof closeModal === 'function' && document.getElementById('toothModal') && document.getElementById('toothModal').classList.contains('open')) closeModal('toothModal');
  var card = cnCardOf(n), endo = cnEndoSessionsOf(n);
  var sid = sessId || (card && card.session_id) || null;
  if (!sid || !endo.some(function (s) { return s.id === sid; })) {
    var done = endo.filter(function (s) { return (s.status || 'completed') !== 'planned'; });
    sid = (done[0] || endo[0] || {}).id || null;
  }
  var sess = endo.filter(function (s) { return s.id === sid; })[0] || null;
  var canals = card ? cnSort(card.canals || []) : cnInitial(n, cnRootsOf(endo));
  /* ج2: جلسةُ «إعادة معالجة» أحدثُ من البطاقة القائمة ⇒ عرضُ بطاقةٍ جديدة (القديمةُ تُحفظ معالجةً سابقة) */
  var cardSess = card && card.session_id ? (sessions || []).filter(function (x) { return x.id === card.session_id; })[0] : null;
  var cardDate = (cardSess && cardSess.date) || (card && card.measured_on) || '';
  var offerNew = !!(card && sess && card.session_id !== sess.id && cnIsRetreatName(sess.type || (cnTxOf(sess) || {}).name) && (!cardDate || (sess.date || '') >= cardDate));
  _cnEdit = {
    tooth: n, card: card, canals: canals.map(function (c) { return Object.assign({}, c); }), sessionId: sid,
    method: card ? card.method || '' : '', cshaped: card ? !!card.c_shaped : false,
    provider: card ? card.provider_id || '' : ((sess && sess.provider_id) || ''),
    on: card ? card.measured_on || '' : ((sess && sess.date && sess.date <= cnToday()) ? sess.date : cnToday()),
    note: card ? card.note || '' : '', openMore: {}, dirty: false, picker: false, newCard: false, offerNew: offerNew, showPrev: false
  };
  cnRender();
  openModal('canalModal');
}
function cnSessOpt(s) {
  var name = s.type || 'معالجة لبية';
  var where = (typeof rootAreaLabelFor === 'function' && /^(R[123])+$/.test(String(s.surface || ''))) ? ' — ' + rootAreaLabelFor(s.surface, s.tooth_num) : '';
  return name + where + ' · ' + cnDate(s.date) + ((s.status || 'completed') === 'planned' ? ' (مخطّط)' : '');
}
function cnRender() {
  var E = _cnEdit; if (!E) return;
  var n = E.tooth, m = cnMorph(n), ro = cnLockedView();
  var head = document.getElementById('cnHead'), body = document.getElementById('cnBody');
  var endo = cnEndoSessionsOf(n);
  document.getElementById('cnTitle').textContent = 'أطوال الأقنية — السن ' + cnRef(n);
  var h = '';
  /* ج2: نسخُ البطاقة المحفوظة نصاً (للتقرير · رسالة لزميل · الإحالة) — يعمل بالقراءة أيضاً */
  if (E.card && !E.newCard) h += '<div class="cn-tools"><button type="button" class="cn-link cn-copy" onclick="cnCopy()" title="نسخ أطوال الأقنية نصاً">📋 نسخ</button></div>';
  /* الجلسة */
  if (endo.length > 1) {
    h += '<div class="form-group"><label for="cnSess">الجلسة</label><select id="cnSess" onchange="cnMark()">'
      + endo.map(function (s) { return '<option value="' + s.id + '"' + (s.id === E.sessionId ? ' selected' : '') + '>' + cnEsc(cnSessOpt(s)) + '</option>'; }).join('') + '</select></div>';
  } else if (endo.length === 1) {
    h += '<div class="cn-sess">' + cnEsc(cnSessOpt(endo[0])) + '</div>';
  }
  /* ج2: بطاقةٌ جديدة لإعادة المعالجة — اقتراحٌ عند جلسة «إعادة معالجة»، وزرٌّ لبدئها يدوياً */
  if (!ro && E.card && E.newCard) {
    h += '<div class="cn-retreat cn-retreat-on"><span>🔁 بطاقة جديدة لإعادة المعالجة — البطاقة الحالية (' + cnEsc(cnDate(E.card.measured_on || E.card.created_at)) + ') تُحفظ معالجةً سابقة عند الحفظ.</span>'
      + '<button type="button" class="cn-link" onclick="cnNewCard(false)">↩️ تراجع</button></div>';
  } else if (!ro && E.card && E.offerNew) {
    h += '<div class="cn-retreat"><span>هذه الجلسة إعادة معالجة، وبطاقة السن الحالية من ' + cnEsc(cnDate(E.card.measured_on || E.card.created_at)) + '.</span>'
      + '<button type="button" class="cn-chip" onclick="cnNewCard(true)">🔁 بطاقة جديدة لإعادة المعالجة</button></div>';
  }
  var prev = cnPrevOf(n).slice();
  if (E.card && E.newCard) prev.unshift(E.card);
  if (prev.length) {
    h += '<div class="cn-prev"><button type="button" class="cn-link" aria-expanded="' + (E.showPrev ? 'true' : 'false') + '" onclick="cnTogglePrev()">🗂️ المعالجات السابقة (' + prev.length + ')</button>'
      + (E.showPrev ? '<div class="cn-prev-list">' + prev.map(function (c) {
        var sm = cnSummary(c.canals, n) || '—';
        return '<div class="cn-prev-row"><span class="cn-prev-d">' + cnEsc(cnDate(c.measured_on || c.created_at)) + '</span>'
          + (c.method && CN_METHOD_AR[c.method] ? '<span class="cn-prev-m">' + cnEsc(CN_METHOD_AR[c.method]) + '</span>' : '')
          + '<span class="cn-sum" data-en="' + cnEsc(cnSummary(c.canals, n, true) || '—') + '">' + cnEsc(sm) + '</span>'
          + '<button type="button" class="cn-link" onclick="cnCopy(\'' + c.id + '\')" title="نسخ هذه البطاقة نصاً">📋</button></div>';
      }).join('') + '</div>' : '') + '</div>';
  }
  head.innerHTML = h;
  /* الأقنية */
  var rows = E.canals.map(function (c, idx) { return cnRowHtml(c, idx, n, ro); }).join('');
  var sug = ro ? [] : cnSuggest(n, E.canals);
  var add = '';
  if (!ro && E.canals.length < CN_MAX) {
    add = '<div class="cn-add">' + sug.map(function (x) {
      var lbl = cnAbbr(x, n) === 'C' ? 'القناة' : cnAbbr(x, n);
      return '<button type="button" class="cn-chip" title="' + cnEsc(cnName(x, n)) + ' — ' + cnEsc(cnRootLabel(x.r, n)) + '" onclick="cnAddPick(\'' + x.r + '\',\'' + x.s + '\')"><span>＋ </span><span data-i18n-skip>' + cnEsc(lbl) + '</span></button>';
    }).join('') + '<button type="button" class="cn-chip cn-chip-any" onclick="cnPicker()">＋ قناة إضافية</button>'
      + (E.card && !E.newCard && !E.offerNew ? '<button type="button" class="cn-chip cn-chip-any cn-new" onclick="cnNewCard(true)" title="لإعادة معالجة السن: بطاقةٌ جديدة، والحاليةُ تُحفظ معالجةً سابقة">🔁 بطاقة جديدة (إعادة معالجة)</button>' : '')
      + '</div>'
      + (E.picker ? cnPickerHtml(n) : '');
  }
  var top = '<div class="cn-top">'
    + '<div class="form-group"><label for="cnMethod">طريقة تحديد الطول</label><select id="cnMethod" onchange="cnMark()"' + (ro ? ' disabled' : '') + '>'
    + '<option value="">—</option>' + CN_METHODS.map(function (k) { return '<option value="' + k + '"' + (E.method === k ? ' selected' : '') + '>' + ({ eal: 'محدد الذروة', xray: 'الأشعة', both: 'محدد الذروة + الأشعة' })[k] + '</option>'; }).join('') + '</select></div>'
    + (m.kind === 'molar' && !m.upper ? '<label class="cn-check"><input type="checkbox" id="cnCShape" onchange="cnMark()"' + (E.cshaped ? ' checked' : '') + (ro ? ' disabled' : '') + '> <span>أقنية بشكل C</span></label>' : '')
    + '</div>';
  var docs = (typeof CLINIC_DOCTORS !== 'undefined' && CLINIC_DOCTORS) ? CLINIC_DOCTORS.slice() : [];
  var all = window.CLINIC_DOCTORS_ALL || docs;
  if (E.provider && !docs.some(function (d) { return d.id === E.provider; })) { var cur = all.filter(function (d) { return d.id === E.provider; })[0]; if (cur) docs.push(cur); }
  var foot = '<div class="form-row">'
    + '<div class="form-group"><label for="cnOn">تاريخ القياس</label><input type="date" id="cnOn" max="' + cnToday() + '" value="' + cnEsc(E.on) + '" onchange="cnMark()"' + (ro ? ' disabled' : '') + '></div>'
    + (docs.length ? '<div class="form-group"><label for="cnProv">الطبيب</label><select id="cnProv" onchange="cnMark()"' + (ro ? ' disabled' : '') + '><option value="">—</option>'
      + docs.map(function (d) { return '<option value="' + d.id + '"' + (d.id === E.provider ? ' selected' : '') + '>' + cnEsc(d.name) + '</option>'; }).join('') + '</select></div>' : '')
    + '</div>'
    + '<div class="form-group"><label for="cnNote">ملاحظة</label><textarea id="cnNote" rows="2" maxlength="300" oninput="cnMark()" placeholder="مثل: انحناء القناة الإنسية"' + (ro ? ' disabled' : '') + '>' + cnEsc(E.note) + '</textarea></div>';
  body.innerHTML = top + '<div class="cn-list" role="list">' + rows + '</div>' + add + foot;
  var del = document.getElementById('cnDelBtn'), save = document.getElementById('cnSaveBtn');
  if (del) del.style.display = (E.card && !ro && !E.newCard) ? '' : 'none';
  if (save) { save.disabled = false; save.textContent = 'حفظ'; }
}
function cnOptions(list, cur, fmt) {
  return '<option value="">—</option>' + list.map(function (v) { return '<option value="' + v + '"' + (cur === v ? ' selected' : '') + '>' + cnEsc(fmt ? fmt(v) : v) + '</option>'; }).join('');
}
function cnRowHtml(c, idx, n, ro) {
  var E = _cnEdit, a = cnAbbr(c, n), more = !!E.openMore[cnKey(c)] || !!(c.f || c.tp || c.cone || c.n || c.rx || c.nm);
  var dis = ro ? ' disabled' : '';
  var ref = c.ref || cnDefaultRef(c, n);
  var stCls = c.st ? ' cn-st-' + c.st : '';
  var name = '<div class="cn-name"><b data-i18n-skip>' + cnEsc(a === 'C' ? '—' : a) + '</b><span><span data-en="' + cnEsc(c.nm ? c.nm : cnName(c, n, true)) + '">' + cnEsc(c.nm ? c.nm : cnName(c, n)) + '</span>'
    + ' · ' + cnEsc(cnRootLabel(c.r, n)) + (c.rx ? ' · <span class="cn-rx">جذر إضافي</span>' : '') + (c.e ? ' · <span class="cn-est">تقدير من الأشعة</span>' : '') + '</span></div>';
  var h = '<div class="cn-row' + stCls + '" role="listitem" data-k="' + cnKey(c) + '">'
    + name
    + '<label class="cn-wl"><span class="cn-lbl">الطول</span><span class="cn-wl-in"><input type="text" inputmode="decimal" class="cn-len" data-idx="' + idx + '" value="' + cnEsc(cnFmtLen(c.wl)) + '" placeholder="—" oninput="cnLenInput(this)"' + dis + ' aria-label="طول العمل بالمم"><span>مم</span></span></label>'
    + '<label class="cn-ref"><span class="cn-lbl">المرجع</span><select class="cn-refsel" data-idx="' + idx + '" onchange="cnMark()"' + dis + '>'
    + CN_REFS.map(function (k) { return '<option value="' + k + '"' + (ref === k ? ' selected' : '') + '>' + cnEsc(cnRefLabel(k, n)) + '</option>'; }).join('') + '</select></label>'
    + '<label class="cn-st"><span class="cn-lbl">الحالة</span><select class="cn-stsel" data-idx="' + idx + '" onchange="cnMark();cnStateCls(this)"' + dis + '>'
    + '<option value="">طبيعية</option><option value="calc"' + (c.st === 'calc' ? ' selected' : '') + '>متكلسة</option><option value="sep"' + (c.st === 'sep' ? ' selected' : '') + '>أداة مكسورة</option><option value="untreated"' + (c.st === 'untreated' ? ' selected' : '') + '>لم تُعالج</option></select></label>'
    + '<div class="cn-acts">' + (!ro && window.SyXrayViewer ? '<button type="button" class="cn-meas" title="قياس طول هذه القناة على صورة أشعة معايَرة" onclick="cnMeasure(' + idx + ')">📐 من الأشعة</button>' : '')
    + '<button type="button" class="cn-more" aria-expanded="' + (more ? 'true' : 'false') + '" onclick="cnToggleMore(\'' + cnKey(c) + '\')">تفاصيل</button>'
    + (ro ? '' : '<button type="button" class="cn-del" title="حذف هذه القناة من البطاقة" aria-label="حذف القناة" onclick="cnRemove(' + idx + ')">🗑️</button>') + '</div>'
    + '<div class="cn-extra"' + (more ? '' : ' hidden') + '>'
    + '<label><span class="cn-lbl">آخر مبرد</span><select class="cn-f" data-idx="' + idx + '" onchange="cnMark()"' + dis + '>' + cnOptions(CN_ISO, c.f, function (v) { return '#' + (v < 10 ? '0' + v : v); }) + '</select></label>'
    + '<label><span class="cn-lbl">الاستدقاق</span><select class="cn-tp" data-idx="' + idx + '" onchange="cnMark()"' + dis + '>' + cnOptions(CN_TAPERS, c.tp, cnTaper) + '</select></label>'
    + '<label><span class="cn-lbl">القمع</span><select class="cn-cone" data-idx="' + idx + '" onchange="cnMark()"' + dis + '>' + cnOptions(CN_ISO, c.cone, function (v) { return '#' + (v < 10 ? '0' + v : v); }) + '</select></label>'
    + '<label class="cn-nm"><span class="cn-lbl">اسم آخر للقناة</span><input type="text" class="cn-nmin" data-idx="' + idx + '" maxlength="24" value="' + cnEsc(c.nm || '') + '" placeholder="' + cnEsc(a === 'C' ? '' : a) + '" oninput="cnMark()"' + dis + '></label>'
    + '<label class="cn-check"><input type="checkbox" class="cn-rxin" data-idx="' + idx + '" onchange="cnMark()"' + (c.rx ? ' checked' : '') + dis + '> <span>بجذر إضافي</span></label>'
    + '<label class="cn-note"><span class="cn-lbl">ملاحظة القناة</span><input type="text" class="cn-nin" data-idx="' + idx + '" maxlength="120" value="' + cnEsc(c.n || '') + '" oninput="cnMark()"' + dis + '></label>'
    + '</div></div>';
  return h;
}
function cnPickerHtml(n) {
  var m = cnMorph(n), roots = ['R1', 'R2', 'R3'].slice(0, m.roots);
  var up = m.upper;
  var sides = ['M', 'D', 'B', 'L', 'MB', 'ML', 'DB', 'DL', 'MM', 'DM'];
  var sideLbl = function (s) { return cnName({ s: s, i: 1 }, n) + ' (' + cnAbbr({ s: s, i: 1 }, n) + ')'; };
  return '<div class="cn-picker">'
    + (roots.length > 1 ? '<label><span class="cn-lbl">الجذر</span><select id="cnPkRoot">' + roots.map(function (r) { return '<option value="' + r + '">' + cnEsc(cnRootLabel(r, n)) + '</option>'; }).join('') + '</select></label>' : '')
    + '<label><span class="cn-lbl">الجهة</span><select id="cnPkSide" onchange="cnPickSide()">' + sides.map(function (s) { return '<option value="' + s + '">' + cnEsc(sideLbl(s)) + '</option>'; }).join('') + '</select></label>'
    + '<label class="cn-check"><input type="checkbox" id="cnPkRx"> <span>بجذر إضافي</span></label>'
    + '<button type="button" class="btn-save-m cn-pk-add" onclick="cnPickAdd()">إضافة</button>'
    + '<button type="button" class="btn-cancel-m" onclick="cnPicker(false)">إلغاء</button>'
    + '<div class="cn-pk-hint">' + (up ? 'بالفك العلوي: الجهة اللسانية = حنكية.' : '') + '</div></div>';
}
/* قراءةُ الحقول إلى نسخة العمل (قبل إعادة الرسم وقبل الحفظ) */
function cnSync() {
  var E = _cnEdit, box = document.getElementById('cnBody'); if (!E || !box) return { bad: [] };
  var bad = [];
  E.canals.forEach(function (c, idx) {
    var q = function (cls) { return box.querySelector('.' + cls + '[data-idx="' + idx + '"]'); };
    var len = q('cn-len'); if (len) {
      var v = cnParseLen(len.value);
      if (v !== v) bad.push(idx);   // NaN
      else { if (v !== c.wl) delete c.e; c.wl = v; }
    }
    var ref = q('cn-refsel'); if (ref) c.ref = ref.value || null;
    var st = q('cn-stsel'); if (st) c.st = st.value || null;
    var f = q('cn-f'); if (f) c.f = f.value ? parseInt(f.value, 10) : null;
    var tp = q('cn-tp'); if (tp) c.tp = tp.value ? Math.round(parseFloat(tp.value) * 100) / 100 : null;
    var cone = q('cn-cone'); if (cone) c.cone = cone.value ? parseInt(cone.value, 10) : null;
    var nm = q('cn-nmin'); if (nm) c.nm = nm.value.trim() ? nm.value.trim().slice(0, 24) : null;
    var nt = q('cn-nin'); if (nt) c.n = nt.value.trim() ? nt.value.trim().slice(0, 120) : null;
    var rx = q('cn-rxin'); if (rx) c.rx = rx.checked || null;
  });
  var g = function (id) { return document.getElementById(id); };
  if (g('cnMethod')) E.method = g('cnMethod').value || '';
  if (g('cnCShape')) E.cshaped = !!g('cnCShape').checked;
  if (g('cnProv')) E.provider = g('cnProv').value || '';
  if (g('cnOn')) E.on = g('cnOn').value || '';
  if (g('cnNote')) E.note = g('cnNote').value || '';
  if (g('cnSess')) E.sessionId = g('cnSess').value || E.sessionId;
  return { bad: bad };
}
function cnMark() { if (_cnEdit) _cnEdit.dirty = true; }
function cnLenInput(el) {
  cnMark();
  var v = cnParseLen(el.value);
  el.classList.toggle('cn-bad', v !== v);
  el.classList.toggle('cn-warn', v === v && v != null && v > CN_WL_WARN);
}
function cnStateCls(sel) {
  var row = sel.closest('.cn-row'); if (!row) return;
  CN_STATES.forEach(function (s) { row.classList.toggle('cn-st-' + s, sel.value === s); });
}
function cnNewCard(on) {
  cnSync();
  var E = _cnEdit; if (!E || !E.card) return;
  if (on) {
    E._keep = E._keep || { canals: E.canals, method: E.method, cshaped: E.cshaped, note: E.note, on: E.on, provider: E.provider, offer: E.offerNew };
    E.newCard = true; E.offerNew = false;
    E.canals = cnCarryAnatomy(E.card.canals);
    E.method = ''; E.cshaped = !!E.card.c_shaped; E.note = '';
    var s = (sessions || []).filter(function (x) { return x.id === E.sessionId; })[0];
    E.on = (s && s.date && s.date <= cnToday()) ? s.date : cnToday();
    E.provider = (s && s.provider_id) || E.provider;
  } else if (E._keep) {
    E.newCard = false;
    E.canals = E._keep.canals; E.method = E._keep.method; E.cshaped = E._keep.cshaped; E.note = E._keep.note; E.on = E._keep.on; E.provider = E._keep.provider; E.offerNew = E._keep.offer;
    E._keep = null;
  }
  E.dirty = true; cnRender();
}
/* ج3: «📐 من الأشعة» — النافذةُ تُخفى (نسخةُ العمل تبقى) والعارضُ يفتح بصور السن بوضع القياس؛ عند الإغلاق تعود النافذة بالطول */
async function cnMeasure(idx) {
  cnSync();
  var E = _cnEdit; if (!E || cnLockedView() || !E.canals[idx]) return;
  if (!window.SyXrayViewer || typeof pfUrlFor !== 'function') { showToast('📐 عارض الأشعة غير متاح بهذه الصفحة'); return; }
  try { if (typeof _pfLoaded !== 'undefined' && !_pfLoaded && typeof loadPatientFiles === 'function') await loadPatientFiles(); } catch (e) {}
  var all = (typeof _pfFiles !== 'undefined' && _pfFiles) ? _pfFiles : [];
  var view = (typeof pfViewable === 'function') ? pfViewable : function () { return true; };
  var has = (typeof pfHasTooth === 'function') ? pfHasTooth : function () { return false; };
  var docs = cnXrSort(all.filter(function (f) { return f && f.category === 'xray' && f.xray_type !== 'cephalometric' && view(f); }), E.tooth, has);
  if (!docs.length) { showToast('📐 لا صورة أشعة لهذا المريض — ارفعها من «أرشيف الأشعة» مربوطةً بالسن ثم قِس'); return; }
  var c = E.canals[idx], label = cnLabel(c, E.tooth) || 'القناة', got = null;
  E.measuring = true;
  closeModal('canalModal');
  /* العارضُ تحت النوافذ (995 < 1000): نافذةٌ مفتوحة تحته (نافذةُ المتابعة) تُخفى طوال القياس وتعود كما كانت */
  var under = Array.prototype.slice.call(document.querySelectorAll('.modal-overlay.open')).filter(function (el) { return el.id !== 'canalModal'; });
  under.forEach(function (el) { el.classList.remove('open'); });
  window.SyXrayViewer.open({
    docs: docs, index: 0, urlFor: pfUrlFor, onSaved: (typeof pfOnViewerSaved === 'function') ? pfOnViewerSaved : null,
    measure: { label: label, onMeasure: function (mm) { if (cnApplyMeasure(E, idx, mm)) got = mm; } },
    onClose: function () {
      E.measuring = false;
      under.forEach(function (el) { el.classList.add('open'); });
      if (_cnEdit !== E) return;
      cnRender(); openModal('canalModal');
      if (got != null) showToast('📐 ' + label + ': ' + cnFmtLen(got) + ' مم — تقدير من الأشعة، راجعه قبل الحفظ');
    }
  });
}
function cnTogglePrev() { cnSync(); _cnEdit.showPrev = !_cnEdit.showPrev; cnRender(); }
async function cnCopy(id) {
  var E = _cnEdit; if (!E) return;
  var card = id ? _cnCards.filter(function (c) { return c.id === id; })[0] : E.card;
  if (!card) return;
  var text = cnCopyText(card, E.tooth, cnRef(E.tooth));
  try {
    if (navigator.clipboard && navigator.clipboard.writeText) await navigator.clipboard.writeText(text);
    else {
      var ta = document.createElement('textarea'); ta.value = text; ta.style.position = 'fixed'; ta.style.opacity = '0';
      document.body.appendChild(ta); ta.select(); document.execCommand('copy'); document.body.removeChild(ta);
    }
    showToast('📋 تم نسخ أطوال الأقنية');
  } catch (e) { showToast('⚠️ تعذّر النسخ — انسخ يدوياً'); }
}
function cnToggleMore(k) { cnSync(); _cnEdit.openMore[k] = !_cnEdit.openMore[k]; cnRender(); }
function cnRemove(idx) {
  cnSync();
  var E = _cnEdit, c = E.canals[idx]; if (!c) return;
  if (E.canals.length <= 1) { showToast('📏 البطاقة تحتاج قناة واحدة على الأقل — لحذف البطاقة كلها استعمل «🗑️ حذف» أسفل النافذة'); return; }
  E.canals.splice(idx, 1); E.dirty = true; cnRender();
}
function cnAddPick(r, s, extra) {
  cnSync();
  var E = _cnEdit, next = cnAdd(E.canals, r, s, extra);
  if (!next) { showToast(E.canals.length >= CN_MAX ? '📏 الحد الأقصى ' + CN_MAX + ' أقنية للسن' : '📏 لا يمكن إضافة هذه القناة هنا'); return; }
  E.canals = next; E.dirty = true; E.picker = false; cnRender();
}
function cnPicker(on) { cnSync(); _cnEdit.picker = on !== false; cnRender(); if (_cnEdit.picker) cnPickSide(); }
function cnPickSide() {
  var sel = document.getElementById('cnPkSide'), rs = document.getElementById('cnPkRoot');
  if (sel && rs) rs.value = cnRootForSide(_cnEdit.tooth, sel.value);
}
function cnPickAdd() {
  var s = (document.getElementById('cnPkSide') || {}).value, rs = document.getElementById('cnPkRoot');
  var r = rs ? rs.value : 'R1', rx = document.getElementById('cnPkRx');
  if (!s) return;
  cnAddPick(r, s, rx && rx.checked ? { rx: true } : null);
}
/* البطاقةُ كما تُحفظ: الحقولُ الفارغة لا تُكتب */
function cnPayload(list) {
  return cnSort(list).map(function (c) {
    var o = { r: c.r, s: c.s, i: c.i || 1 };
    ['wl', 'ref', 'f', 'tp', 'cone', 'st', 'n', 'nm'].forEach(function (k) { if (c[k] != null && c[k] !== '') o[k] = c[k]; });
    if (c.rx) o.rx = true;
    if (c.e && c.wl != null) o.e = true;
    return o;
  });
}
async function cnClose() {
  if (_cnEdit && _cnEdit.dirty && !cnLockedView()) {
    var ok = await SyDialog.confirm({ title: 'أطوال الأقنية', message: 'لم تُحفظ التعديلات. إغلاق النافذة دون حفظ؟', confirmText: 'إغلاق دون حفظ', cancelText: 'متابعة التعديل' });
    if (!ok) return;
  }
  _cnEdit = null;
  closeModal('canalModal');
}
var cnSave = (typeof ppGuarded === 'function') ? ppGuarded('cnSave', _cnSaveInner, 'جارٍ الحفظ…') : _cnSaveInner;
async function _cnSaveInner() {
  var E = _cnEdit; if (!E) return;
  if (window.SyDentSub && window.SyDentSub.blockReadOnly()) return;
  if (window.navigator && window.navigator.onLine === false) { showToast('📡 حفظ أطوال الأقنية يحتاج اتصالاً بالإنترنت'); return; }
  var chk = cnSync();
  if (chk.bad.length) {
    var b = E.canals[chk.bad[0]];
    var bl = cnLabel(b, E.tooth);
    showToast('⚠️ طول القناة' + (bl ? ' ' + bl : '') + ' غير صحيح — رقم بين ' + CN_WL_MIN + ' و' + CN_WL_MAX + ' مم (مثل 21 أو 21.5)');
    return;
  }
  if (E.on && E.on > cnToday()) { showToast('⚠️ تاريخ القياس لا يكون بالمستقبل'); return; }
  var canals = cnPayload(E.canals);
  if (!cnCanalsOk(canals)) { showToast('⚠️ بيانات الأقنية غير صحيحة — راجع الحقول'); return; }
  var big = canals.filter(function (c) { return c.wl != null && c.wl > CN_WL_WARN; });
  if (big.length) {
    var ok = await SyDialog.confirm({ title: 'طول كبير', confirmText: 'حفظ',
      message: 'الطول أكبر من ' + CN_WL_WARN + ' مم على: ' + big.map(function (c) { return (cnLabel(c, E.tooth) || 'القناة') + ' ' + cnFmtLen(c.wl); }).join(' · ') + '.\nهل الطول صحيح؟' });
    if (!ok) return;
  }
  var r = await window.sb.rpc('tooth_canals_save', {
    p_patient: patientId, p_tooth: E.tooth, p_id: E.card ? E.card.id : null, p_expect: E.card ? E.card.updated_at : null,
    p_canals: canals, p_method: E.method || null, p_c_shaped: !!E.cshaped, p_session: E.sessionId || null,
    p_provider: E.provider || null, p_on: E.on || null, p_note: E.note || null, p_new: !!E.newCard
  });
  if (r.error) {
    var m = String(r.error.message || '');
    console.warn('cnSave:', r.error);
    showToast(/canals_stale|canals_exists/.test(m) ? '⚠️ تغيّرت بطاقة هذا السن من جهاز آخر — أغلق النافذة وافتحها من جديد'
      : /canals_session_invalid/.test(m) ? '⚠️ الجلسة لم تعد موجودة على هذا السن — حدّث الصفحة'
      : /canals_provider_invalid/.test(m) ? '⚠️ الطبيب غير موجود بالعيادة'
      : /canals_date_future/.test(m) ? '⚠️ تاريخ القياس لا يكون بالمستقبل'
      : /function .*tooth_canals_save|PGRST202/.test(m) ? '⚠️ أطوال الأقنية غير مفعّلة بعد على قاعدة البيانات'
      : '⚠️ تعذّر حفظ أطوال الأقنية — تحقّق من الاتصال وأعد المحاولة');
    if (/canals_stale|canals_exists/.test(m)) { await cnLoad(); }
    return;
  }
  var row = r.data || {}, archived = row.archived; delete row.archived;
  _cnCards = _cnCards.filter(function (c) { return c.id !== row.id; });
  if (archived) _cnCards.forEach(function (c) { if (c.id === archived) { c.state = 'previous'; c.archived_at = new Date().toISOString(); } });
  _cnCards.unshift(row);
  var sum = cnSummary(row.canals, E.tooth);
  if (window.logAudit) {
    window.logAudit('patient.canals', {
      entityType: 'patient', entityId: patientId, patientId: patientId, patientName: (typeof patient !== 'undefined' && patient && patient.name) || '',
      description: (E.newCard ? 'بطاقة إعادة معالجة — تسجيل' : E.card ? 'تعديل' : 'تسجيل') + ' أطوال أقنية السن ' + cnRef(E.tooth) + (sum ? ': ' + sum : ''),
      oldValue: E.card ? { canals: E.card.canals, method: E.card.method, c_shaped: E.card.c_shaped, archived: !!archived } : null,
      newValue: { canals: row.canals, method: row.method, c_shaped: row.c_shaped, session_id: row.session_id }
    });
  }
  _cnEdit = null;
  closeModal('canalModal');
  cnRefreshViews();
  showToast(archived ? '✅ بطاقة جديدة لأقنية السن ' + cnRef(E.tooth) + ' — السابقة محفوظة' : '✅ تم حفظ أطوال أقنية السن ' + cnRef(E.tooth));
}
var cnDelete = (typeof ppGuarded === 'function') ? ppGuarded('cnDelete', _cnDeleteInner, 'جارٍ الحذف…') : _cnDeleteInner;
async function _cnDeleteInner() {
  var E = _cnEdit; if (!E || !E.card) return;
  if (window.SyDentSub && window.SyDentSub.blockReadOnly()) return;
  if (window.navigator && window.navigator.onLine === false) { showToast('📡 حذف البطاقة يحتاج اتصالاً بالإنترنت'); return; }
  var ok = await SyDialog.confirm({ title: 'حذف بطاقة الأقنية', danger: true, confirmText: 'حذف البطاقة',
    message: 'حذف أطوال أقنية السن ' + cnRef(E.tooth) + ' كلها؟ الجلسات لا تتأثر.' });
  if (!ok) return;
  var r = await window.sb.from('tooth_canals').delete().eq('id', E.card.id).eq('doctor_id', currentUser.id).select('id');
  if (r.error || !r.data || !r.data.length) { console.warn('cnDelete:', r.error); showToast('⚠️ تعذّر حذف البطاقة — حدّث الصفحة وأعد المحاولة'); return; }
  _cnCards = _cnCards.filter(function (c) { return c.id !== E.card.id; });
  if (window.logAudit) {
    window.logAudit('patient.canals', {
      entityType: 'patient', entityId: patientId, patientId: patientId, patientName: (typeof patient !== 'undefined' && patient && patient.name) || '',
      description: 'حذف أطوال أقنية السن ' + cnRef(E.tooth), oldValue: { canals: E.card.canals, method: E.card.method }, newValue: null
    });
  }
  _cnEdit = null;
  closeModal('canalModal');
  cnRefreshViews();
  showToast('🗑️ حُذفت بطاقة أقنية السن ' + cnRef(E.tooth));
}
function cnRefreshViews() {
  try { if (typeof renderSessions === 'function') renderSessions(); } catch (e) { console.warn(e); }
  try { if (typeof renderTeeth === 'function') renderTeeth(); } catch (e) { console.warn(e); }
}
/* بعد حذف جلسة: القاعدةُ تحذف البطاقة إن كانت آخرَ جلسةٍ لبية على السن — الذاكرةُ تتبعها بلا انتظار التحديث اللحظي */
function cnAfterSessionDelete(s) {
  if (!s || !s.tooth_num || !cnSessIsEndo(s)) return;
  if (!cnEndoSessionsOf(s.tooth_num).some(function (x) { return x.id !== s.id; }))
    _cnCards = _cnCards.filter(function (c) { return String(c.tooth_num) !== String(s.tooth_num); });
  else _cnCards.forEach(function (c) { if (c.session_id === s.id) c.session_id = null; });
}

window.SyCanals = {
  load: cnLoad, sessLine: cnSessLine, toothBtn: cnToothBtn, tipRow: cnTipRow, open: cnOpen,
  cardOf: cnCardOf, prevOf: cnPrevOf, afterSessionDelete: cnAfterSessionDelete, isEndo: cnSessIsEndo,
  fuLine: cnFuLine, aiLine: cnAiLine, aiEnsure: cnAiEnsure,   /* ج2 */
  measure: cnMeasure   /* ج3 */
};
