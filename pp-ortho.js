/* ═══════════════════════════════════════════════════════════════════════════
   SyDent — pp-ortho.js (M245 · ج1): ملفُّ التقويم ببطاقة المريض
   ───────────────────────────────────────────────────────────────────────────
   الطلب (المالك، 9 كانون الأول 2026): «ملف التقويم» على نموذج إعلان Dentlac. التقويمُ كان جلسةَ فكٍّ بمدّتها وسلكاً
   واحداً مرسوماً على المخطط إلى الأبد: بلا تشخيصٍ تقويمي، بلا حالةٍ للعلاج، وبلا نهايةٍ له.
   المراجعة: Dentrix Ascend (تبويب Ortho: ملخّص · شريط تقدّم من تاريخَي البداية والنهاية · تشخيصٌ بقوالب) ·
   OrthoTrac (بطاقة العلاج) · Ortho2 Edge Cloud (Treatment Hub) · Cloud 9 · Dentally (تقييمٌ بتبويبٍ مستقل: Overjet/Overbite).

   النموذج (migrations/245_ortho_cases.sql):
   • ortho_cases: صفٌّ لكل مسارٍ تقويمي للمريض — حالتُه (قيد الدراسة ← علاج فعّال ← تثبيت ← منتهٍ، أو متوقف) وتواريخُه
     وجهازُه وتشخيصُه. ملفٌّ مفتوح واحد لكل مريض (فهرسٌ فريد بالقاعدة)؛ المنتهي والمتوقف يبقيان تاريخاً.
   • توثيقٌ سريري بحت: لا يكتب بـledger_sessions ولا يقرؤه أيُّ حسابٍ مالي — جلسةُ التقويم ودفعاتُها كما هي (قيدُ المالك).
   • المخطط: بلا ملفٍّ السلكُ كما كان حرفياً. بملفٍّ: السلكُ يُرسم ما دام الملفُّ «قيد الدراسة» أو «فعّالاً»، ويختفي بعد
     فكّ الجهاز (تثبيت · منتهٍ · متوقف) — إلا لجلسة تقويمٍ سُجّلت بعد ذلك التاريخ (مسارٌ جديد لم يُفتح ملفُّه بعد).
   ج2 (M247 · migrations/247_ortho_visits.sql): سجلُّ زيارات التقويم — ortho_visits صفٌّ لكل زيارة (سلكُ كل فكٍّ بعدها · المطاط ·
     ما تمّ · التعاون · الزيارة القادمة)، ومنه مسارُ الأسلاك والسلكُ الحالي وعدّادُ الزيارات. ليست جلسةَ متابعة: حذفُ جلسة
     التقويم كان سيمحو زياراتِها معها، والملفُّ قد يسبق أيَّ جلسةٍ منجزة. متابعاتُ جلسات التقويم بسجل الجلسات تُعرض هنا للقراءة.
   القسمُ الأول دوالٌّ نقيّة (بلا DOM) يُبرهَن بـnode (scripts/prove-ortho.js)؛ المعرّفات والأصناف ببادئة orth.
   السيفالومتريك جولةٌ مستقلة — له هنا مكانُ التبويب وحده (#orthCephSlot).
   ═══════════════════════════════════════════════════════════════════════════ */

/* ── (١) النقيّ ─────────────────────────────────────────────────────────── */
var ORTH_STATUS = {
  assessment: { label: 'قيد الدراسة', tone: 'gray' },
  active:     { label: 'علاج فعّال', tone: 'blue' },
  retention:  { label: 'مرحلة التثبيت', tone: 'cyan' },
  finished:   { label: 'منتهٍ', tone: 'green' },
  stopped:    { label: 'متوقف', tone: 'orange' }
};
var ORTH_STATUS_ORDER = ['assessment', 'active', 'retention', 'finished', 'stopped'];
var ORTH_APPLIANCE = {
  fixed_metal: 'تقويم ثابت معدني', fixed_ceramic: 'تقويم ثابت خزفي', self_ligating: 'تقويم ذاتي الربط', lingual: 'تقويم لساني',
  removable: 'جهاز متحرك', functional: 'جهاز وظيفي', expander: 'موسّع فك', aligners: 'تقويم شفاف', other: 'جهاز آخر'
};
var ORTH_ARCHES = { both: 'الفكان', upper: 'الفك العلوي', lower: 'الفك السفلي' };
var ORTH_ANGLE = { I: 'صنف I', II1: 'صنف II قسم 1', II2: 'صنف II قسم 2', III: 'صنف III' };
var ORTH_REL = { I: 'صنف I', II: 'صنف II', III: 'صنف III', E: 'حدبة لحدبة' };
var ORTH_SKELETAL = { 1: 'صنف I هيكلي', 2: 'صنف II هيكلي', 3: 'صنف III هيكلي' };
var ORTH_VERTICAL = { low: 'زاوية منخفضة', normal: 'نمط طبيعي', high: 'زاوية مرتفعة' };
var ORTH_PROFILE = { convex: 'محدّب', straight: 'مستقيم', concave: 'مقعّر' };
var ORTH_XB_POST = { none: 'لا يوجد', right: 'الجانب الأيمن', left: 'الجانب الأيسر', bilateral: 'ثنائية الجانب' };
var ORTH_OPENBITE = { none: 'لا يوجد', anterior: 'أمامية', posterior: 'خلفية', both: 'أمامية وخلفية' };
var ORTH_HYGIENE = { good: 'جيدة', fair: 'متوسطة', poor: 'ضعيفة' };
var ORTH_HABITS = { thumb: 'مص الإصبع', tongue: 'دفع اللسان', mouth_breathing: 'التنفس الفموي', bruxism: 'صرير الأسنان', nail: 'قضم الأظافر', lip: 'عادات الشفة' };
var ORTH_HABIT_KEYS = ['thumb', 'tongue', 'mouth_breathing', 'bruxism', 'nail', 'lip'];
var ORTH_STOP_MAX = 200, ORTH_NOTE_MAX = 120, ORTH_MONTHS_MAX = 120;
/* حقولُ التشخيص — قائمةٌ واحدة يقرؤها النموذجُ والحفظُ وعدّادُ «المسجَّل» */
var ORTH_DX_FIELDS = ['dx_date', 'chief_complaint', 'skeletal_class', 'vertical', 'profile', 'angle_class', 'molar_r', 'molar_l', 'canine_r', 'canine_l',
  'overjet_mm', 'overbite_mm', 'crowd_u_mm', 'crowd_l_mm', 'space_u_mm', 'space_l_mm', 'crossbite_ant', 'crossbite_post', 'openbite',
  'midline_u_mm', 'midline_l_mm', 'habits', 'hygiene', 'tmj', 'dx_summary', 'notes'];
/* حدودُ القياسات (ملم) — مرآةُ قيود الهجرة 245 */
var ORTH_MM = { overjet_mm: [-15, 25], overbite_mm: [-15, 15], crowd_u_mm: [0, 30], crowd_l_mm: [0, 30], space_u_mm: [0, 30], space_l_mm: [0, 30], midline_u_mm: [-10, 10], midline_l_mm: [-10, 10] };

function orthIsOpen(c) { return !!(c && (c.status === 'assessment' || c.status === 'active' || c.status === 'retention')); }
function orthYmd(v) { return v ? String(v).slice(0, 10) : ''; }
/* الأحدثُ أولاً: المفتوحُ قبل المغلق، ثم الأحدثُ إنشاءً */
function orthSorted(list) {
  return (list || []).filter(function (c) { return c && c.id; }).slice().sort(function (a, b) {
    var oa = orthIsOpen(a) ? 1 : 0, ob = orthIsOpen(b) ? 1 : 0;
    if (oa !== ob) return ob - oa;
    var x = String(a.created_at || ''), y = String(b.created_at || '');
    return x < y ? 1 : (x > y ? -1 : 0);
  });
}
function orthOpenCase(list) { var s = orthSorted(list); return (s.length && orthIsOpen(s[0])) ? s[0] : null; }
function orthLatest(list) { var s = orthSorted(list); return s.length ? s[0] : null; }
/* تاريخُ فكّ الجهاز للملف غير الفعّال: بدءُ التثبيت إن سُجّل، وإلا نهايةُ الملف */
function orthOffDate(c) {
  if (!c || c.status === 'assessment' || c.status === 'active') return '';
  return orthYmd(c.retention_on) || orthYmd(c.ended_on);
}
/* هل تُرسم جلسةُ التقويم هذه على المخطط؟ بلا ملفٍّ: نعم (السلوكُ السابق حرفياً). */
function orthSessionDrawn(s, list) {
  var c = orthLatest(list === undefined ? orthCasesList() : list);
  if (!c) return true;
  if (c.status === 'assessment' || c.status === 'active') return true;
  var off = orthOffDate(c), d = orthYmd(s && s.date);
  return !!(off && d && d > off);
}
/* أشهرٌ كاملة بين تاريخين (yyyy-mm-dd) — لا Date ولا مناطق زمنية */
function orthMonthsBetween(a, b) {
  a = orthYmd(a); b = orthYmd(b);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(a) || !/^\d{4}-\d{2}-\d{2}$/.test(b) || b < a) return null;
  var m = (+b.slice(0, 4) - +a.slice(0, 4)) * 12 + (+b.slice(5, 7) - +a.slice(5, 7));
  if (+b.slice(8, 10) < +a.slice(8, 10)) m -= 1;
  return m < 0 ? 0 : m;
}
/* التقدّم: المنقضي من بدء العلاج حتى فكّ الجهاز/نهايته (أو اليوم) مقابل المدّة المتوقعة */
function orthProgress(c, today) {
  if (!c || !c.started_on) return null;
  var end = orthYmd(c.retention_on) || orthYmd(c.ended_on) || orthYmd(today);
  var el = orthMonthsBetween(c.started_on, end);
  if (el == null) return null;
  var est = +c.est_months > 0 ? +c.est_months : null;
  return { elapsed: el, est: est, pct: est ? Math.max(0, Math.min(100, Math.round(el * 100 / est))) : null, over: est ? el > est : false };
}
function orthCrowdGrade(mm) {
  if (mm == null || mm === '' || isNaN(+mm)) return '';
  mm = +mm;
  if (mm <= 0) return 'لا يوجد';
  return mm < 4 ? 'خفيف' : (mm <= 8 ? 'متوسط' : 'شديد');
}
function orthNum(v) { return (v == null || v === '' || isNaN(+v)) ? null : +v; }
/* قراءةُ خانة قياس: فارغةٌ ⇒ null · خارج المدى أو ليست رقماً ⇒ undefined (يُرفض الحفظ) · تُقرَّب لأقرب 0.5 */
function orthReadMm(key, raw) {
  var s = String(raw == null ? '' : raw).replace(/[٠-٩]/g, function (d) { return String('٠١٢٣٤٥٦٧٨٩'.indexOf(d)); }).replace(',', '.').trim();
  if (s === '') return null;
  if (!/^-?\d+(\.\d+)?$/.test(s)) return undefined;
  var n = Math.round(+s * 2) / 2, lim = ORTH_MM[key];
  if (!lim || n < lim[0] || n > lim[1]) return undefined;
  return n;
}
/* الخطُّ المتوسط: مقدارٌ + اتجاه ⇒ قيمةٌ موقّعة (+ يمين المريض · − يساره) */
function orthMidline(mag, side) {
  if (mag == null || mag === undefined) return mag;
  if (mag === 0) return 0;
  return side === 'left' ? -Math.abs(mag) : Math.abs(mag);
}
function orthDxCount(c) {
  if (!c) return 0;
  var n = 0;
  ORTH_DX_FIELDS.forEach(function (k) {
    var v = c[k];
    if (k === 'habits') { if (Array.isArray(v) && v.length) n++; return; }
    if (v != null && v !== '') n++;
  });
  return n;
}
/* جلساتُ التقويم بالسجل: صفٌّ جماعي (بلا سن) علاجُه من فئة التقويم — تعريفُ المخطط نفسه (orthoTreatmentNames) */
function orthSessions(list, names) {
  var L = list || ((typeof sessions !== 'undefined' && sessions) ? sessions : []);
  var N = names || ((typeof orthoTreatmentNames === 'function') ? orthoTreatmentNames() : {});
  return L.filter(function (s) { return s && !s.tooth_num && !s.parent_id && N[s.type] && (!s.status || s.status === 'completed' || s.status === 'planned'); });
}
/* ما يُملأ به ملفٌّ جديد من جلسة التقويم المسجّلة (إن وُجدت) — اقتراحٌ يراه الطبيب قبل الحفظ */
function orthPrefill(list, names) {
  var rows = orthSessions(list, names), out = { status: 'assessment', started_on: '', est_months: null, arches: 'both', appliance: null };
  if (!rows.length) return out;
  var N = names || ((typeof orthoTreatmentNames === 'function') ? orthoTreatmentNames() : {});
  var done = rows.filter(function (s) { return (s.status || 'completed') === 'completed'; });
  var up = false, low = false, months = null, start = '', rem = false;
  (done.length ? done : rows).forEach(function (s) {
    var whole = !s.arch && !s.quadrant, side = s.arch || (s.quadrant ? String(s.quadrant).charAt(0) : '');
    if (whole || side === 'U') up = true;
    if (whole || side === 'L') low = true;
    if (+s.ortho_months > 0 && (months == null || +s.ortho_months > months)) months = +s.ortho_months;
    var d = orthYmd(s.ortho_start) || orthYmd(s.date);
    if (d && (!start || d < start)) start = d;
    var t = N[s.type];
    if (t && /متحرك|removable|removeable/i.test((t.id || '') + ' ' + (t.name || ''))) rem = true;
  });
  out.arches = (up && low) || (!up && !low) ? 'both' : (up ? 'upper' : 'lower');
  out.est_months = months && months <= ORTH_MONTHS_MAX ? months : null;
  if (done.length) { out.status = 'active'; out.started_on = start; }
  if (rem) out.appliance = 'removable';
  return out;
}
/* رقعةُ تغيير الحالة — قاعدةٌ واحدة تطابق قيود الهجرة (النهايةُ مع المنتهي/المتوقف وحدهما · السببُ مع المتوقف وحده) */
function orthStatusPatch(c, target, date, reason) {
  date = orthYmd(date);
  if (!ORTH_STATUS[target]) return { error: 'bad_status' };
  if (target !== 'assessment' && !/^\d{4}-\d{2}-\d{2}$/.test(date)) return { error: 'date_required' };
  var start = orthYmd(c && c.started_on), ret = orthYmd(c && c.retention_on);
  if (target === 'assessment') return { patch: { status: 'assessment', started_on: null, retention_on: null, ended_on: null, stop_reason: null } };
  if (target === 'active') return { patch: { status: 'active', started_on: date, retention_on: null, ended_on: null, stop_reason: null } };
  if (target === 'retention') {
    if (!start) return { error: 'start_missing' };
    if (date < start) return { error: 'before_start' };
    return { patch: { status: 'retention', retention_on: date, ended_on: null, stop_reason: null } };
  }
  if (start && date < start) return { error: 'before_start' };
  if (ret && date < ret) return { error: 'before_retention' };
  if (target === 'finished') return { patch: { status: 'finished', ended_on: date, stop_reason: null } };
  var r = String(reason == null ? '' : reason).replace(/\s+/g, ' ').trim();
  if (r.length > ORTH_STOP_MAX) return { error: 'reason_long' };
  return { patch: { status: 'stopped', ended_on: date, stop_reason: r || null } };
}


/* ── (١-ب) الزيارات — النقيّ ───────────────────────────────────────────────── */
/* مسارُ الأسلاك القياسي بترتيب تدرّجه (المادة ثم القياس بالإنش) — يُخزَّن النصُّ كما هو، و«سلك آخر» نصٌّ حرّ */
var ORTH_WIRES = ['NiTi 0.012', 'NiTi 0.014', 'NiTi 0.016', 'NiTi 0.018', 'NiTi 0.016x0.022', 'NiTi 0.017x0.025', 'NiTi 0.019x0.025',
  'TMA 0.017x0.025', 'TMA 0.019x0.025', 'SS 0.016', 'SS 0.018', 'SS 0.016x0.022', 'SS 0.017x0.025', 'SS 0.019x0.025'];
var ORTH_WIRE_GROUPS = [['NiTi', 'نيكل تيتانيوم (NiTi)'], ['TMA', 'بيتا تيتانيوم (TMA)'], ['SS', 'ستانلس ستيل (SS)']];
var ORTH_WIRE_MAX = 40, ORTH_EL_MAX = 6, ORTH_PLAN_MAX = 300, ORTH_VNOTE_MAX = 2000, ORTH_SIZE_MAX = 30;
var ORTH_EL_KIND = { class2: 'مطاط صنف II', class3: 'مطاط صنف III', cross: 'مطاط متصالب', box: 'مطاط صندوقي', triangle: 'مطاط مثلثي', vertical: 'مطاط عمودي', midline: 'مطاط الخط المتوسط', other: 'مطاط آخر' };
var ORTH_EL_SIDE = { right: 'الجانب الأيمن', left: 'الجانب الأيسر', both: 'الجانبان', anterior: 'المنطقة الأمامية' };
var ORTH_DONE = { wire_change: 'تبديل السلك', activation: 'تفعيل الجهاز', ligature: 'تبديل الأربطة', power_chain: 'سلسلة مطاطية', bend: 'ثني السلك', rebond: 'إعادة إلصاق حاصرة',
  band: 'تطويق', ipr: 'سحل بين الأسنان', elastics: 'تعليمات المطاط', debond: 'فك الجهاز', retainer: 'تسليم المثبّت', retainer_check: 'مراجعة المثبّت', records: 'صور وسجلات', emergency: 'زيارة إسعافية' };
var ORTH_DONE_KEYS = ['wire_change', 'activation', 'ligature', 'power_chain', 'bend', 'rebond', 'band', 'ipr', 'elastics', 'debond', 'retainer', 'retainer_check', 'records', 'emergency'];
var ORTH_COOP = { good: 'تعاون جيد', fair: 'تعاون متوسط', poor: 'تعاون ضعيف' };
var ORTH_VHYG = { good: 'نظافة جيدة', fair: 'نظافة متوسطة', poor: 'نظافة ضعيفة' };

/* الأحدثُ أولاً: تاريخُ الزيارة ثم لحظةُ تسجيلها */
function orthVisitsSorted(list) {
  return (list || []).filter(function (v) { return v && v.id; }).slice().sort(function (a, b) {
    var x = orthYmd(a.visit_date) + '|' + String(a.created_at || ''), y = orthYmd(b.visit_date) + '|' + String(b.created_at || '');
    return x < y ? 1 : (x > y ? -1 : 0);
  });
}
function orthVisitsOf(caseId, list) { return orthVisitsSorted((list || []).filter(function (v) { return v && v.case_id === caseId; })); }
function orthWireKey(arch) { return arch === 'L' ? 'wire_l' : 'wire_u'; }
/* السلكُ الحالي لفكّ: سلكُ أحدث زيارةٍ سجّلته */
function orthCurrentWire(visits, arch) {
  var k = orthWireKey(arch), L = orthVisitsSorted(visits);
  for (var i = 0; i < L.length; i++) if (L[i][k]) return String(L[i][k]);
  return '';
}
/* هل تبدّل السلك بهذه الزيارة عمّا قبلها (بالفك نفسه)؟ أولُ سلكٍ يُسجَّل يُعدّ تبديلاً */
function orthWireChanged(v, visits, arch) {
  var k = orthWireKey(arch); if (!v || !v[k]) return false;
  var L = orthVisitsSorted(visits), i, at = -1;
  for (i = 0; i < L.length; i++) if (L[i].id === v.id) { at = i; break; }
  for (i = (at < 0 ? 0 : at + 1); i < L.length; i++) if (L[i][k]) return String(L[i][k]) !== String(v[k]);
  return true;
}
/* مسارُ الأسلاك لفكّ: القياسيُّ بترتيبه (كلٌّ بحالته: سابق · حالي · لم يُستعمل) ثم ما كتبته العيادة خارجه بترتيب أول استعمال */
function orthWireTrack(visits, arch) {
  var k = orthWireKey(arch), L = orthVisitsSorted(visits).slice().reverse(), first = {}, order = [];
  L.forEach(function (v) { var w = v[k] ? String(v[k]) : ''; if (w && !first[w]) { first[w] = orthYmd(v.visit_date); order.push(w); } });
  var cur = orthCurrentWire(visits, arch), out = [];
  ORTH_WIRES.forEach(function (w) { out.push({ wire: w, state: w === cur ? 'current' : (first[w] ? 'used' : 'none'), since: first[w] || '' }); });
  order.forEach(function (w) { if (ORTH_WIRES.indexOf(w) < 0) out.push({ wire: w, state: w === cur ? 'current' : 'used', since: first[w], custom: true }); });
  return out;
}
/* المطاطُ الحالي: ما وُصف بأحدث زيارة (قائمةٌ فارغة هناك = أُوقف) */
function orthCurrentElastics(visits) { var L = orthVisitsSorted(visits); return L.length && Array.isArray(L[0].elastics) ? L[0].elastics : []; }
/* yyyy-mm-dd + أيام — حسابٌ على UTC ظهراً (لا انزياحَ يومٍ بالمناطق الزمنية) */
function orthAddDays(ymd, n) {
  ymd = orthYmd(ymd); if (!/^\d{4}-\d{2}-\d{2}$/.test(ymd)) return '';
  var d = new Date(Date.UTC(+ymd.slice(0, 4), +ymd.slice(5, 7) - 1, +ymd.slice(8, 10), 12)); d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
}
/* موعدُ الزيارة القادمة المتوقَّع من آخر زيارة (إن حُدّدت مدّتها بالأسابيع) */
function orthNextDue(visits) { var L = orthVisitsSorted(visits); return (L.length && +L[0].next_weeks > 0) ? orthAddDays(L[0].visit_date, +L[0].next_weeks * 7) : ''; }
function orthCleanText(v) { return String(v == null ? '' : v).replace(/\s+/g, ' ').trim(); }
/* تنظيفُ سطر مطاط — يعيد الكائنَ أو null (سطرٌ فارغ يُهمل) أو undefined (مرفوض) */
function orthCleanElastic(e) {
  if (!e || !e.kind) return null;
  if (!ORTH_EL_KIND[e.kind] || !ORTH_EL_SIDE[e.side]) return undefined;
  var out = { kind: e.kind, side: e.side }, size = orthCleanText(e.size), h = String(e.hours == null ? '' : e.hours).trim();
  if (size.length > ORTH_SIZE_MAX) return undefined;
  if (size) out.size = size;
  if (h !== '') { if (!/^\d{1,2}$/.test(h) || +h < 1 || +h > 24) return undefined; out.hours = +h; }
  ['from', 'to'].forEach(function (k) { if (e[k] != null && /^[1-4][1-8]$/.test(String(e[k]))) out[k] = +e[k]; });
  return out;
}
/* قراءةُ نموذج الزيارة (كائنٌ خام) ⇒ { row } أو { error } — القواعدُ مرآةُ قيود الهجرة 247 */
function orthVisitClean(f, today) {
  var date = orthYmd(f && f.visit_date);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) return { error: 'date_required' };
  if (today && date > orthYmd(today)) return { error: 'future' };
  var row = { visit_date: date, provider_id: f.provider_id || null }, bad = null;
  ['wire_u', 'wire_l'].forEach(function (k) { var w = orthCleanText(f[k]); if (w.length > ORTH_WIRE_MAX) bad = bad || 'wire_long'; row[k] = w || null; });
  var els = [];
  (f.elastics || []).forEach(function (e) { var c = orthCleanElastic(e); if (c === undefined) bad = bad || 'elastic'; else if (c) els.push(c); });
  if (els.length > ORTH_EL_MAX) bad = bad || 'elastic_many';
  row.elastics = els;
  row.done = ORTH_DONE_KEYS.filter(function (k) { return (f.done || []).indexOf(k) > -1; });
  row.hygiene = ORTH_VHYG[f.hygiene] ? f.hygiene : null;
  row.cooperation = ORTH_COOP[f.cooperation] ? f.cooperation : null;
  var w = String(f.next_weeks == null ? '' : f.next_weeks).trim();
  if (w === '') row.next_weeks = null;
  else if (!/^\d{1,2}$/.test(w) || +w < 1 || +w > 52) bad = bad || 'weeks';
  else row.next_weeks = +w;
  var plan = orthCleanText(f.next_plan), notes = String(f.notes == null ? '' : f.notes).trim();
  if (plan.length > ORTH_PLAN_MAX || notes.length > ORTH_VNOTE_MAX) bad = bad || 'long';
  row.next_plan = plan || null; row.notes = notes || null;
  if (bad) return { error: bad };
  if (!row.wire_u && !row.wire_l && !els.length && !row.done.length && !row.notes && !row.next_plan) return { error: 'empty' };
  return { row: row };
}
/* متابعاتُ جلسات التقويم المسجّلة بسجل الجلسات (M210) — تُعرض مع الزيارات للقراءة فقط */
function orthFollowups(list, names) {
  var L = list || ((typeof sessions !== 'undefined' && sessions) ? sessions : []);
  var bases = {}; orthSessions(L, names).forEach(function (s) { bases[s.id] = s; });
  return L.filter(function (s) { return s && s.parent_id && bases[s.parent_id] && (s.status || 'completed') === 'completed'; });
}

/* ── (٢) الحالة والتحميل ─────────────────────────────────────────────────── */
var _orthVisits = [], _orthVisitsMissing = false, _orthVisitEditId = null, _orthElRows = [];
var _orthCases = [], _orthLoaded = false, _orthMissing = false, _orthFailed = false, _orthViewId = null, _orthSub = 'summary', _orthEditId = null, _orthStatusTarget = null;
function orthCasesList() { return _orthCases; }
function orthEsc(v) { return (typeof escapeHtml === 'function') ? escapeHtml(v) : String(v == null ? '' : v).replace(/[&<>"']/g, function (ch) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch]; }); }
function orthDate(d) { return (typeof fmtD === 'function') ? fmtD(d) : orthYmd(d); }
function orthToday() { return (typeof toDay === 'function') ? toDay() : new Date().toISOString().slice(0, 10); }
/* الجدولُ غائب (عميلٌ سبق الهجرة): رمزُ PostgREST أو Postgres، أو نصُّهما */
function orthIsMissingTable(e) {
  if (!e) return false;
  return /^(42P01|PGRST205)$/.test(String(e.code || '')) || /schema cache|does not exist|Could not find the table/i.test(String(e.message || ''));
}

/* يُنادى من loadAll (مع بقية قراءات البطاقة) كي يُعرف الملفُّ قبل أول رسمٍ للمخطط — جدولٌ غائب ⇒ «لا ملف» */
async function orthLoad() {
  if (!window.sb || !patientId) return;
  /* فشلُ القراءة ليس «لا ملف»: القائمةُ السابقة تبقى، والتبويبُ يقول إنّ التحميل تعذّر بدل أن يعرض زرَّ فتح ملفٍّ قد يكون موجوداً */
  var failed = true;
  try {
    var both = await Promise.all([
      window.sb.from('ortho_cases').select('*').eq('patient_id', patientId).order('created_at', { ascending: false }),
      window.sb.from('ortho_visits').select('*').eq('patient_id', patientId).order('visit_date', { ascending: false }).order('created_at', { ascending: false })
    ]);
    var r = both[0], rv = both[1];
    if (r && !r.error && Array.isArray(r.data)) { _orthCases = r.data; _orthMissing = false; failed = false; }
    else { _orthMissing = !!(r && r.error && orthIsMissingTable(r.error)); if (_orthMissing) failed = false; else console.warn('ortho load failed:', r && r.error); }
    /* الزيارات (ج2): جدولُها غائب ⇒ الملفُّ يعمل وتبويبُ الزيارات يقول ذلك · قراءتُها فشلت ⇒ التحميلُ كلُّه تعذّر (لا «صفر زيارات» كاذبة) */
    if (rv && !rv.error && Array.isArray(rv.data)) { _orthVisits = rv.data; _orthVisitsMissing = false; }
    else { _orthVisitsMissing = !!(rv && rv.error && orthIsMissingTable(rv.error)); if (!_orthVisitsMissing && !_orthMissing) { failed = true; console.warn('ortho visits load failed:', rv && rv.error); } }
  } catch (e) { console.warn('ortho load failed:', e); }
  _orthFailed = failed;
  _orthLoaded = true;
  if (_orthViewId && !_orthCases.some(function (c) { return c.id === _orthViewId; })) _orthViewId = null;
  var p = document.getElementById('tab-ortho');
  if (p && p.classList.contains('active')) orthRender();
}
function orthViewed() {
  var list = orthSorted(_orthCases);
  if (_orthViewId) { for (var i = 0; i < list.length; i++) if (list[i].id === _orthViewId) return list[i]; }
  return list.length ? list[0] : null;
}
function orthLocked() {
  if (window.SyDentSub && window.SyDentSub.blockReadOnly && window.SyDentSub.blockReadOnly()) return true;   /* M141-ب */
  if (window.__historyMode) { showToast('🕰️ عرض تاريخي للقراءة فقط — أنهِ العرض للتعديل'); return true; }
  if (window.SyDentLock && window.SyDentLock.isDoctorAccountInactive && window.SyDentLock.isDoctorAccountInactive()) {
    showToast('🔒 حسابك غير نشط — لا يمكن تعديل ملف التقويم');
    return true;
  }
  return false;
}
async function orthActor() {
  try {
    var emp = (window.SyDentLock && window.SyDentLock.getCurrentEmployee) ? await window.SyDentLock.getCurrentEmployee() : null;
    return emp && emp.name ? String(emp.name).slice(0, 80) : null;
  } catch (e) { return null; }
}
function orthSaveError(e, fallback) {
  console.warn('ortho save failed:', e);
  var m = String((e && e.message) || ''), code = String((e && e.code) || '');
  if (code === '23505' || /uq_ortho_cases_open/.test(m)) return '⚠️ للمريض ملف تقويم مفتوح — أغلقه قبل فتح ملف آخر';
  if (orthIsMissingTable(e)) return '⚠️ ملف التقويم يحتاج تحديث قاعدة البيانات — حدّث الصفحة وأعد المحاولة';
  if (code === '23514' || /ortho_cases_.*chk|check constraint/.test(m)) return '⚠️ قيمة غير مقبولة — راجع التواريخ والقياسات';
  return fallback;
}
function orthAudit(action, c, description, extra) {
  if (!window.logAudit) return;
  window.logAudit(action, { entityType: 'patient', entityId: patientId, patientId: patientId, patientName: (typeof patient !== 'undefined' && patient && patient.name) || '',
    description: description, newValue: Object.assign({ case_id: c && c.id, status: c && c.status }, extra || {}) });
}
/* بعد أي كتابة: القائمةُ المحلية ثم التبويب ثم المخطط (السلكُ يتبع حالةَ الملف) */
function orthAfterWrite(row, removedId) {
  if (removedId) _orthCases = _orthCases.filter(function (c) { return c.id !== removedId; });
  if (row) {
    var hit = false;
    _orthCases = _orthCases.map(function (c) { if (c.id === row.id) { hit = true; return row; } return c; });
    if (!hit) _orthCases.unshift(row);
    _orthViewId = row.id;
  } else if (removedId && _orthViewId === removedId) _orthViewId = null;
  orthRender();
  if (typeof renderTeeth === 'function') { try { renderTeeth(); } catch (e) { console.warn('ortho chart refresh failed:', e); } }
}

/* ── (٣) العرض ───────────────────────────────────────────────────────────── */
function orthBadge(status) {
  var s = ORTH_STATUS[status] || ORTH_STATUS.assessment;
  return '<span class="sess-chip tone tone-' + s.tone + ' orth-status">' + orthEsc(s.label) + '</span>';
}
function orthKv(label, valueHtml) {
  return '<div class="orth-kv"><span class="orth-k">' + orthEsc(label) + '</span><span class="orth-v">' + valueHtml + '</span></div>';
}
/* نصٌّ كتبته العيادة (ملاحظة · سبب · شكوى · اسمُ علاج): يُعرض كما كُتب — data-i18n-skip يُبقيه خارج القاموس الإنجليزي */
function orthTxt(v) { return (v == null || v === '') ? '<span class="orth-nil">—</span>' : '<span data-i18n-skip>' + orthEsc(v) + '</span>'; }
function orthMmHtml(v) {
  var n = orthNum(v);
  if (n == null) return '<span class="orth-nil">—</span>';
  return '<bdi class="orth-num" dir="ltr">' + orthEsc(String(n)) + '</bdi> <span>ملم</span>';
}
/* المعدودُ بعد العدد: 1 مفرد · 2 مثنّى · 3–10 جمع · 11 فأكثر مفردٌ منصوب — والإنجليزيةُ صريحةٌ بـdata-en (الكلماتُ عامة بالقاموس المشترك) */
function orthCountWord(n, one, two, few, many) { n = Math.abs(+n || 0); return n === 1 ? one : (n === 2 ? two : (n >= 3 && n <= 10 ? few : many)); }
function orthMonthsHtml(n) { return '<bdi class="orth-num" dir="ltr">' + orthEsc(String(n)) + '</bdi> <span data-en="' + (+n === 1 ? 'month' : 'months') + '">' + orthCountWord(n, 'شهر', 'شهران', 'أشهر', 'شهراً') + '</span>'; }
function orthWeeksHtml(n) { return '<bdi class="orth-num" dir="ltr">' + orthEsc(String(n)) + '</bdi> <span data-en="' + (+n === 1 ? 'week' : 'weeks') + '">' + orthCountWord(n, 'أسبوع', 'أسبوعان', 'أسابيع', 'أسبوعاً') + '</span>'; }
function orthMidlineHtml(v) {
  var n = orthNum(v);
  if (n == null) return '<span class="orth-nil">—</span>';
  if (n === 0) return '<span>منطبق</span>';
  return '<bdi class="orth-num" dir="ltr">' + orthEsc(String(Math.abs(n))) + '</bdi> <span>ملم</span> <span>' + (n > 0 ? 'نحو اليمين' : 'نحو اليسار') + '</span>';
}
function orthCrowdHtml(v) {
  var n = orthNum(v);
  if (n == null) return '<span class="orth-nil">—</span>';
  if (n === 0) return '<span>لا يوجد</span>';
  return orthMmHtml(n) + ' <span class="orth-grade">' + orthEsc(orthCrowdGrade(n)) + '</span>';
}
function orthSub(name) {
  _orthSub = (name === 'dx' || name === 'ceph' || name === 'visits') ? name : 'summary';
  orthRender();
}
function orthPick(id) { _orthViewId = id || null; _orthSub = 'summary'; orthRender(); }
function orthOpenTab() { orthRender(); }

function orthHeadlineHtml(c) {
  var cells = [
    ['تصنيف Angle', c.angle_class ? '<span>' + orthEsc(ORTH_ANGLE[c.angle_class] || c.angle_class) + '</span>' : '<span class="orth-nil">—</span>'],
    ['البروز الأفقي (Overjet)', orthMmHtml(c.overjet_mm)],
    ['التغطية العمودية (Overbite)', orthMmHtml(c.overbite_mm)],
    ['الازدحام العلوي', orthCrowdHtml(c.crowd_u_mm)],
    ['الازدحام السفلي', orthCrowdHtml(c.crowd_l_mm)]
  ];
  return '<div class="orth-brief">' + cells.map(function (x) {
    return '<div class="orth-brief-cell"><div class="orth-brief-k">' + orthEsc(x[0]) + '</div><div class="orth-brief-v">' + x[1] + '</div></div>';
  }).join('') + '</div>';
}
function orthProgressHtml(c) {
  var p = orthProgress(c, orthToday());
  if (!p) return '';
  var h = '<div class="orth-prog"><div class="orth-prog-line"><span class="orth-k">مدة العلاج</span><span class="orth-v">' + orthMonthsHtml(p.elapsed);
  if (p.est) h += ' <span class="orth-of" data-en="of">من</span> ' + orthMonthsHtml(p.est);
  h += '</span></div>';
  if (p.est) h += '<div class="orth-bar' + (p.over ? ' over' : '') + '" role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-valuenow="' + p.pct + '"><span style="width:' + p.pct + '%"></span></div>'
    + (p.over ? '<div class="orth-over">تجاوز العلاج المدة المتوقعة</div>' : '');
  return h + '</div>';
}
function orthSummaryHtml(c) {
  var h = '<div class="orth-grid">';
  h += '<div class="orth-box"><div class="orth-box-title">بيانات الملف</div>'
    + orthKv('حالة الملف', orthBadge(c.status))
    + orthKv('الجهاز', c.appliance ? '<span>' + orthEsc(ORTH_APPLIANCE[c.appliance] || c.appliance) + '</span>' + (c.appliance_note ? ' <span class="orth-sub" data-i18n-skip>' + orthEsc(c.appliance_note) + '</span>' : '') : orthTxt(c.appliance_note))
    + orthKv('الفك', '<span>' + orthEsc(ORTH_ARCHES[c.arches] || ORTH_ARCHES.both) + '</span>')
    + orthKv('بدء العلاج', c.started_on ? '<bdi dir="ltr">' + orthEsc(orthDate(c.started_on)) + '</bdi>' : '<span class="orth-nil">—</span>')
    + (c.retention_on ? orthKv('فك الجهاز وبدء التثبيت', '<bdi dir="ltr">' + orthEsc(orthDate(c.retention_on)) + '</bdi>') : '')
    + (c.ended_on ? orthKv(c.status === 'stopped' ? 'تاريخ التوقف' : 'نهاية العلاج', '<bdi dir="ltr">' + orthEsc(orthDate(c.ended_on)) + '</bdi>') : '')
    + (c.stop_reason ? orthKv('سبب التوقف', orthTxt(c.stop_reason)) : '')
    + (!c.started_on && c.est_months ? orthKv('المدة المتوقعة', orthMonthsHtml(c.est_months)) : '')
    + orthProgressHtml(c)
    + '</div>';
  h += '<div class="orth-box"><div class="orth-box-title">الحالة باختصار</div>' + orthHeadlineHtml(c)
    + (c.dx_summary ? '<div class="orth-dxsum" data-i18n-skip>' + orthEsc(c.dx_summary) + '</div>' : '')
    + (orthDxCount(c) ? '' : '<div class="orth-hint">لم يُسجَّل التشخيص بعد — سجّله من تبويب «التشخيص».</div>')
    + '</div>' + orthFollowBoxHtml(c) + '</div>';
  var os = orthSessions();
  if (os.length) {
    h += '<div class="orth-hint orth-sess-note">جلسة التقويم في سجل الجلسات: ' + os.map(function (s) {
      return '<span class="sess-chip tone tone-lime" data-i18n-skip>' + orthEsc(s.type || '') + '</span>';
    }).join(' ') + ' — الحساب والدفعات من سجل الجلسات كما هي.</div>';
  }
  return h;
}
function orthDxHtml(c) {
  if (!orthDxCount(c)) {
    return '<div class="empty"><div class="empty-icon">📋</div><div>لم يُسجَّل التشخيص التقويمي بعد</div>'
      + '<button type="button" class="hist-btn orth-cta" onclick="orthDxOpen()">＋ تسجيل التشخيص</button></div>';
  }
  var hab = (c.habits || []).filter(function (k) { return ORTH_HABITS[k]; }).map(function (k) { return '<span class="sess-chip tone tone-gray">' + orthEsc(ORTH_HABITS[k]) + '</span>'; }).join(' ');
  var yn = function (v) { return v == null ? '<span class="orth-nil">—</span>' : '<span>' + (v ? 'نعم' : 'لا') + '</span>'; };
  var en = function (map, v) { return v == null || v === '' ? '<span class="orth-nil">—</span>' : '<span>' + orthEsc(map[v] || v) + '</span>'; };
  var sec = function (title, rows) { return '<div class="orth-box"><div class="orth-box-title">' + orthEsc(title) + '</div>' + rows.join('') + '</div>'; };
  return '<div class="orth-grid">'
    + sec('عام', [
      orthKv('تاريخ التشخيص', c.dx_date ? '<bdi dir="ltr">' + orthEsc(orthDate(c.dx_date)) + '</bdi>' : '<span class="orth-nil">—</span>'),
      orthKv('الشكوى الرئيسية', orthTxt(c.chief_complaint)),
      orthKv('العادات الفموية', hab || '<span class="orth-nil">—</span>'),
      orthKv('صحة الفم', en(ORTH_HYGIENE, c.hygiene)),
      orthKv('المفصل الفكي الصدغي', orthTxt(c.tmj))])
    + sec('هيكلي ووجهي', [
      orthKv('الصنف الهيكلي', en(ORTH_SKELETAL, c.skeletal_class)),
      orthKv('النمط العمودي', en(ORTH_VERTICAL, c.vertical)),
      orthKv('الوجه الجانبي', en(ORTH_PROFILE, c.profile))])
    + sec('العلاقات الإطباقية', [
      orthKv('تصنيف Angle', en(ORTH_ANGLE, c.angle_class)),
      orthKv('الأرحاء — يمين', en(ORTH_REL, c.molar_r)),
      orthKv('الأرحاء — يسار', en(ORTH_REL, c.molar_l)),
      orthKv('الأنياب — يمين', en(ORTH_REL, c.canine_r)),
      orthKv('الأنياب — يسار', en(ORTH_REL, c.canine_l)),
      orthKv('البروز الأفقي (Overjet)', orthMmHtml(c.overjet_mm)),
      orthKv('التغطية العمودية (Overbite)', orthMmHtml(c.overbite_mm)),
      orthKv('عضة معكوسة أمامية', yn(c.crossbite_ant)),
      orthKv('عضة معكوسة خلفية', en(ORTH_XB_POST, c.crossbite_post)),
      orthKv('عضة مفتوحة', en(ORTH_OPENBITE, c.openbite))])
    + sec('الأقواس والخط المتوسط', [
      orthKv('الازدحام العلوي', orthCrowdHtml(c.crowd_u_mm)),
      orthKv('الازدحام السفلي', orthCrowdHtml(c.crowd_l_mm)),
      orthKv('الفراغات العلوية', orthMmHtml(c.space_u_mm)),
      orthKv('الفراغات السفلية', orthMmHtml(c.space_l_mm)),
      orthKv('الخط المتوسط العلوي', orthMidlineHtml(c.midline_u_mm)),
      orthKv('الخط المتوسط السفلي', orthMidlineHtml(c.midline_l_mm))])
    + '</div>'
    + (c.dx_summary ? '<div class="orth-box orth-wide"><div class="orth-box-title">خلاصة التشخيص</div><div class="orth-dxsum" data-i18n-skip>' + orthEsc(c.dx_summary) + '</div></div>' : '')
    + (c.notes ? '<div class="orth-box orth-wide"><div class="orth-box-title">ملاحظات</div><div class="orth-dxsum" data-i18n-skip>' + orthEsc(c.notes) + '</div></div>' : '');
}
function orthHistoryHtml(cur) {
  var list = orthSorted(_orthCases);
  if (list.length < 2) return '';
  return '<div class="orth-hist"><div class="orth-box-title">ملفات المريض التقويمية</div>' + list.map(function (c) {
    var on = cur && c.id === cur.id;
    var span = (c.started_on ? orthDate(c.started_on) : '—') + ' → ' + (c.ended_on ? orthDate(c.ended_on) : '…')   /* داخل bdi بالاتجاه اللاتيني: من البدء إلى النهاية */;
    return '<button type="button" class="orth-hist-row' + (on ? ' on' : '') + '" onclick="orthPick(\'' + orthEsc(c.id) + '\')">' + orthBadge(c.status)
      + '<bdi dir="ltr" class="orth-hist-span">' + orthEsc(span) + '</bdi></button>';
  }).join('') + '</div>';
}
function orthRender() {
  var body = document.getElementById('orthBody'), acts = document.getElementById('orthActions'), tabs = document.getElementById('orthSubtabs');
  if (!body) return;
  var c = orthViewed();
  if (tabs) {
    tabs.style.display = c ? '' : 'none';
    tabs.querySelectorAll('.orth-subtab').forEach(function (b) {
      var on = b.getAttribute('data-sub') === _orthSub;
      b.classList.toggle('on', on); b.setAttribute('aria-selected', on ? 'true' : 'false');
    });
  }
  if (!_orthLoaded) { body.innerHTML = '<div class="empty"><div>جارٍ التحميل…</div></div>'; if (acts) acts.innerHTML = ''; return; }
  /* قراءةٌ فاشلة: لا يُعرض ملفٌّ ولا زياراتٌ قد تكون ناقصة — الرسالةُ وحدها */
  if (_orthFailed) {
    if (acts) acts.innerHTML = ''; if (tabs) tabs.style.display = 'none';
    body.innerHTML = '<div class="empty"><div class="empty-icon">📶</div><div>تعذّر تحميل ملف التقويم — تحقق من الاتصال ثم حدّث الصفحة</div></div>'; return;
  }
  if (!c) {
    if (acts) acts.innerHTML = '';
    if (_orthMissing) { body.innerHTML = '<div class="empty"><div class="empty-icon">⚠️</div><div>ملف التقويم يحتاج تحديث قاعدة البيانات — حدّث الصفحة وأعد المحاولة</div></div>'; return; }
    var has = orthSessions().length > 0;
    body.innerHTML = '<div class="empty"><div class="empty-icon">⚓</div><div>لا يوجد ملف تقويم لهذا المريض</div>'
      + '<div class="orth-hint">' + (has ? 'للمريض جلسة تقويم مسجّلة — تُقترح بيانات الملف منها.' : 'افتح ملفاً لتسجيل التشخيص التقويمي ومتابعة مراحل العلاج.')
      + ' <span>لا يغيّر الملف شيئاً في الجلسات أو الحساب.</span></div>'
      + '<button type="button" class="hist-btn orth-cta" onclick="orthCaseOpen(\'new\')">＋ فتح ملف تقويم</button></div>';
    return;
  }
  if (acts) {
    acts.innerHTML = '<button type="button" class="hist-btn" onclick="orthStatusOpen()">🔄 تغيير الحالة</button>'
      + '<button type="button" class="hist-btn" onclick="orthCaseOpen(\'edit\')">✏️ بيانات الملف</button>'
      + '<button type="button" class="hist-btn" onclick="orthDxOpen()">📋 تعديل التشخيص</button>'
      + (orthOpenCase(_orthCases) ? '' : '<button type="button" class="hist-btn orth-new" onclick="orthCaseOpen(\'new\')">＋ ملف جديد</button>')
      + '<button type="button" class="hist-btn exit" title="حذف الملف" aria-label="حذف الملف" onclick="orthCaseDelete()">🗑</button>';
  }
  if (_orthSub === 'ceph') {
    body.innerHTML = '<div id="orthCephSlot" class="empty"><div class="empty-icon">📐</div><div>تحليل السيفالومتريك</div><div class="orth-hint">قريباً — يُضاف هنا تحليل صورة السيفالومتريك وربطه بملف التقويم.</div></div>';
    return;
  }
  body.innerHTML = (_orthSub === 'dx' ? orthDxHtml(c) : (_orthSub === 'visits' ? orthVisitsHtml(c) : orthSummaryHtml(c))) + orthHistoryHtml(c);
}
/* شريحةُ الملف فوق المخطط (مع شرائح السلك) — اختصارٌ إلى التبويب، ولا تظهر بالعرض التاريخي */
function orthBannerChip() {
  if (window.__historyMode) return '';
  var c = orthOpenCase(_orthCases);
  if (!c) return '';
  var s = ORTH_STATUS[c.status];
  return '<button type="button" class="ortho-chip orth-chip tone tone-' + s.tone + '" onclick="switchTabByName(\'ortho\')"><span>ملف التقويم</span><span class="orth-chip-sep">·</span><span>' + orthEsc(s.label) + '</span></button>';
}

/* ── (٤) بيانات الملف (فتحٌ جديد · تعديل) ─────────────────────────────────── */
function orthFill(id, map, value, withBlank) {
  var el = document.getElementById(id); if (!el) return;
  el.innerHTML = (withBlank ? '<option value="">—</option>' : '') + Object.keys(map).map(function (k) { return '<option value="' + orthEsc(k) + '">' + orthEsc(map[k]) + '</option>'; }).join('');
  el.value = value == null ? '' : String(value);
}
function orthCaseOpen(mode) {
  if (orthLocked()) return;
  var isNew = mode === 'new', c = isNew ? null : orthViewed();
  if (!isNew && !c) return;
  if (isNew && (_orthFailed || _orthMissing)) { showToast('⚠️ تعذّر تحميل ملف التقويم — حدّث الصفحة وأعد المحاولة'); return; }
  if (isNew && orthOpenCase(_orthCases)) { showToast('⚠️ للمريض ملف تقويم مفتوح — أغلقه قبل فتح ملف آخر'); return; }
  _orthEditId = isNew ? null : c.id;
  var pre = isNew ? orthPrefill() : c;
  document.getElementById('orthCaseTitle').textContent = isNew ? 'فتح ملف تقويم' : 'بيانات ملف التقويم';
  document.getElementById('orthCaseNewRow').style.display = isNew ? '' : 'none';
  orthFill('orthCaseStatus', { assessment: ORTH_STATUS.assessment.label, active: ORTH_STATUS.active.label }, isNew ? pre.status : 'assessment', false);
  document.getElementById('orthCaseStart').value = isNew ? (pre.started_on || '') : '';
  document.getElementById('orthCaseMonths').value = pre.est_months ? String(pre.est_months) : '';
  orthFill('orthCaseArches', ORTH_ARCHES, pre.arches || 'both', false);
  orthFill('orthCaseAppliance', ORTH_APPLIANCE, pre.appliance || '', true);
  document.getElementById('orthCaseApplianceNote').value = (c && c.appliance_note) || '';
  orthCaseSync();
  openModal('orthCaseModal');
}
function orthCaseSync() {
  var st = document.getElementById('orthCaseStatus'), g = document.getElementById('orthCaseStartGroup');
  if (g) g.style.display = (st && st.value === 'active') ? '' : 'none';
}
var orthCaseSave = (typeof ppGuarded === 'function') ? ppGuarded('orthCaseSave', _orthCaseSave_inner, 'جارٍ الحفظ…') : _orthCaseSave_inner;
async function _orthCaseSave_inner() {
  if (orthLocked()) return;
  var isNew = !_orthEditId;
  var monthsRaw = String(document.getElementById('orthCaseMonths').value || '').trim();
  var months = monthsRaw === '' ? null : parseInt(monthsRaw, 10);
  if (months != null && (!/^\d+$/.test(monthsRaw) || months < 1 || months > ORTH_MONTHS_MAX)) { showToast('⚠️ المدة المتوقعة بين 1 و120 شهراً'); return; }
  var note = String(document.getElementById('orthCaseApplianceNote').value || '').replace(/\s+/g, ' ').trim();
  if (note.length > ORTH_NOTE_MAX) { showToast('⚠️ النص طويل — اختصره'); return; }
  var arches = document.getElementById('orthCaseArches').value, appliance = document.getElementById('orthCaseAppliance').value || null;
  if (!ORTH_ARCHES[arches]) arches = 'both';
  if (appliance && !ORTH_APPLIANCE[appliance]) appliance = null;
  var row = { est_months: months, arches: arches, appliance: appliance, appliance_note: note || null };
  var res;
  if (isNew) {
    var status = document.getElementById('orthCaseStatus').value === 'active' ? 'active' : 'assessment';
    var start = orthYmd(document.getElementById('orthCaseStart').value);
    if (status === 'active') {
      if (!start) { showToast('⚠️ اختر تاريخ بدء العلاج'); return; }
      if (start > orthToday()) { showToast('⚠️ تاريخ بدء العلاج في المستقبل'); return; }
    }
    row.doctor_id = currentUser.id; row.patient_id = patientId; row.status = status; row.started_on = status === 'active' ? start : null;
    row.created_by = await orthActor();
    res = await window.sb.from('ortho_cases').insert(row).select('*').single();
  } else {
    res = await window.sb.from('ortho_cases').update(row).eq('id', _orthEditId).eq('doctor_id', currentUser.id).select('*').single();
  }
  if (res.error || !res.data) { showToast(orthSaveError(res.error, '⚠️ فشل حفظ ملف التقويم')); return; }
  orthAudit('patient.ortho_case', res.data, isNew ? 'فتح ملف تقويم' : 'تعديل بيانات ملف التقويم',
    { op: isNew ? 'create' : 'edit', arches: res.data.arches, appliance: res.data.appliance, est_months: res.data.est_months });
  closeModal('orthCaseModal');
  _orthEditId = null;
  if (isNew) _orthSub = 'summary';
  orthAfterWrite(res.data);
  showToast(isNew ? '✅ فُتح ملف التقويم' : '✅ حُفظت بيانات الملف');
}

/* ── (٥) حالة الملف ──────────────────────────────────────────────────────── */
var ORTH_STATUS_DATE_LBL = { active: 'تاريخ بدء العلاج', retention: 'تاريخ فك الجهاز', finished: 'تاريخ نهاية العلاج', stopped: 'تاريخ التوقف' };
function orthStatusOpen() {
  if (orthLocked()) return;
  var c = orthViewed(); if (!c) return;
  _orthEditId = c.id;
  document.getElementById('orthStatusChips').innerHTML = ORTH_STATUS_ORDER.map(function (k) {
    return '<button type="button" class="fu-step orth-st" data-status="' + k + '" onclick="orthStatusPick(\'' + k + '\')">' + orthEsc(ORTH_STATUS[k].label) + '</button>';
  }).join('');
  document.getElementById('orthStatusReason').value = c.stop_reason || '';
  orthStatusPick(c.status);
  openModal('orthStatusModal');
}
function orthStatusPick(k) {
  if (!ORTH_STATUS[k]) return;
  _orthStatusTarget = k;
  var c = null, i;
  for (i = 0; i < _orthCases.length; i++) if (_orthCases[i].id === _orthEditId) c = _orthCases[i];
  document.querySelectorAll('#orthStatusChips .orth-st').forEach(function (b) { b.classList.toggle('on', b.getAttribute('data-status') === k); });
  var dg = document.getElementById('orthStatusDateGroup'), rg = document.getElementById('orthStatusReasonGroup'), d = document.getElementById('orthStatusDate');
  dg.style.display = k === 'assessment' ? 'none' : '';
  rg.style.display = k === 'stopped' ? '' : 'none';
  document.getElementById('orthStatusDateLbl').textContent = ORTH_STATUS_DATE_LBL[k] || 'التاريخ';
  var cur = !c ? '' : (k === 'active' ? orthYmd(c.started_on) : (k === 'retention' ? orthYmd(c.retention_on) : ((c.status === k) ? orthYmd(c.ended_on) : '')));
  d.value = cur || orthToday();
  var hint = { assessment: 'الملف قيد الدراسة: يُسجَّل التشخيص والخطة قبل بدء العلاج.', active: 'الجهاز في الفم والعلاج جارٍ — يظهر السلك على المخطط.',
    retention: 'فُكّ الجهاز وبدأت مرحلة التثبيت — يختفي السلك عن المخطط.', finished: 'اكتمل العلاج والتثبيت — يُغلق الملف ويبقى في تاريخ المريض.',
    stopped: 'توقف العلاج قبل اكتماله — يُغلق الملف ويبقى في تاريخ المريض.' }[k];
  document.getElementById('orthStatusHint').textContent = hint;
}
var orthStatusSave = (typeof ppGuarded === 'function') ? ppGuarded('orthStatusSave', _orthStatusSave_inner, 'جارٍ الحفظ…') : _orthStatusSave_inner;
async function _orthStatusSave_inner() {
  if (orthLocked()) return;
  var c = null, i;
  for (i = 0; i < _orthCases.length; i++) if (_orthCases[i].id === _orthEditId) c = _orthCases[i];
  if (!c || !_orthStatusTarget) return;
  var date = orthYmd(document.getElementById('orthStatusDate').value);
  if (_orthStatusTarget !== 'assessment' && date && date > orthToday()) { showToast('⚠️ التاريخ في المستقبل'); return; }
  var out = orthStatusPatch(c, _orthStatusTarget, date, document.getElementById('orthStatusReason').value);
  if (out.error) {
    showToast({ date_required: '⚠️ اختر التاريخ', start_missing: '⚠️ سجّل بدء العلاج أولاً (علاج فعّال) قبل مرحلة التثبيت', before_start: '⚠️ التاريخ قبل بدء العلاج',
      before_retention: '⚠️ التاريخ قبل فك الجهاز', reason_long: '⚠️ النص طويل — اختصره' }[out.error] || '⚠️ قيمة غير مقبولة');
    return;
  }
  /* إعادةُ فتح ملفٍّ مغلق وللمريض ملفٌّ مفتوح آخر: تُرفض هنا برسالتها (والقاعدةُ ترفضها بفهرسها الفريد) */
  if (!orthIsOpen(c) && (out.patch.status === 'assessment' || out.patch.status === 'active' || out.patch.status === 'retention')) {
    var other = orthOpenCase(_orthCases);
    if (other && other.id !== c.id) { showToast('⚠️ للمريض ملف تقويم مفتوح — أغلقه قبل فتح ملف آخر'); return; }
  }
  var res = await window.sb.from('ortho_cases').update(out.patch).eq('id', c.id).eq('doctor_id', currentUser.id).select('*').single();
  if (res.error || !res.data) { showToast(orthSaveError(res.error, '⚠️ فشل حفظ حالة الملف')); return; }
  orthAudit('patient.ortho_case', res.data, 'حالة ملف التقويم: ' + ORTH_STATUS[res.data.status].label, { op: 'status', from: c.status, started_on: res.data.started_on, retention_on: res.data.retention_on, ended_on: res.data.ended_on });
  closeModal('orthStatusModal');
  _orthEditId = null; _orthStatusTarget = null;
  orthAfterWrite(res.data);
  showToast('✅ حُفظت حالة الملف');
}

/* ── (٦) التشخيص ─────────────────────────────────────────────────────────── */
var ORTH_DX_SELECTS = { orthDxSkeletal: ['skeletal_class', ORTH_SKELETAL], orthDxVertical: ['vertical', ORTH_VERTICAL], orthDxProfile: ['profile', ORTH_PROFILE],
  orthDxAngle: ['angle_class', ORTH_ANGLE], orthDxMolarR: ['molar_r', ORTH_REL], orthDxMolarL: ['molar_l', ORTH_REL], orthDxCanineR: ['canine_r', ORTH_REL], orthDxCanineL: ['canine_l', ORTH_REL],
  orthDxXbPost: ['crossbite_post', ORTH_XB_POST], orthDxOpenbite: ['openbite', ORTH_OPENBITE], orthDxHygiene: ['hygiene', ORTH_HYGIENE] };
var ORTH_DX_MM = { orthDxOverjet: 'overjet_mm', orthDxOverbite: 'overbite_mm', orthDxCrowdU: 'crowd_u_mm', orthDxCrowdL: 'crowd_l_mm', orthDxSpaceU: 'space_u_mm', orthDxSpaceL: 'space_l_mm' };
var ORTH_DX_TEXT = { orthDxComplaint: ['chief_complaint', 300], orthDxTmj: ['tmj', 200], orthDxSummary: ['dx_summary', 1000], orthDxNotes: ['notes', 2000] };
function orthDxOpen() {
  if (orthLocked()) return;
  var c = orthViewed(); if (!c) return;
  _orthEditId = c.id;
  Object.keys(ORTH_DX_SELECTS).forEach(function (id) { var d = ORTH_DX_SELECTS[id]; orthFill(id, d[1], c[d[0]], true); });
  Object.keys(ORTH_DX_MM).forEach(function (id) { var v = orthNum(c[ORTH_DX_MM[id]]); document.getElementById(id).value = v == null ? '' : String(v); });
  Object.keys(ORTH_DX_TEXT).forEach(function (id) { document.getElementById(id).value = c[ORTH_DX_TEXT[id][0]] || ''; });
  document.getElementById('orthDxDate').value = orthYmd(c.dx_date) || (orthDxCount(c) ? '' : orthToday());
  orthFill('orthDxXbAnt', { yes: 'نعم', no: 'لا' }, c.crossbite_ant == null ? '' : (c.crossbite_ant ? 'yes' : 'no'), true);
  ['U', 'L'].forEach(function (a) {
    var v = orthNum(c[a === 'U' ? 'midline_u_mm' : 'midline_l_mm']);
    document.getElementById('orthDxMid' + a).value = v == null ? '' : String(Math.abs(v));
    orthFill('orthDxMid' + a + 'Side', { right: 'نحو اليمين', left: 'نحو اليسار' }, v != null && v < 0 ? 'left' : 'right', false);
  });
  var have = c.habits || [];
  document.getElementById('orthDxHabits').innerHTML = ORTH_HABIT_KEYS.map(function (k) {
    return '<label class="orth-check"><input type="checkbox" value="' + k + '"' + (have.indexOf(k) > -1 ? ' checked' : '') + '><span>' + orthEsc(ORTH_HABITS[k]) + '</span></label>';
  }).join('');
  openModal('orthDxModal');
}
/* يقرأ النموذج — يعيد { row } أو { error } */
function orthDxRead() {
  var row = {}, bad = null;
  Object.keys(ORTH_DX_SELECTS).forEach(function (id) {
    var d = ORTH_DX_SELECTS[id], v = document.getElementById(id).value;
    row[d[0]] = (v !== '' && d[1][v] != null) ? (d[0] === 'skeletal_class' ? +v : v) : null;
  });
  Object.keys(ORTH_DX_MM).forEach(function (id) {
    var k = ORTH_DX_MM[id], v = orthReadMm(k, document.getElementById(id).value);
    if (v === undefined) bad = bad || 'mm'; else row[k] = v;
  });
  ['U', 'L'].forEach(function (a) {
    var k = a === 'U' ? 'midline_u_mm' : 'midline_l_mm', raw = document.getElementById('orthDxMid' + a).value;
    var mag = orthReadMm(k, raw);
    if (mag === undefined || (mag != null && mag < 0)) { bad = bad || 'mm'; return; }
    row[k] = orthMidline(mag, document.getElementById('orthDxMid' + a + 'Side').value);
  });
  Object.keys(ORTH_DX_TEXT).forEach(function (id) {
    var d = ORTH_DX_TEXT[id], v = String(document.getElementById(id).value || '').trim();
    if (v.length > d[1]) bad = bad || 'long';
    row[d[0]] = v || null;
  });
  var xa = document.getElementById('orthDxXbAnt').value;
  row.crossbite_ant = xa === 'yes' ? true : (xa === 'no' ? false : null);
  row.habits = Array.prototype.slice.call(document.querySelectorAll('#orthDxHabits input:checked')).map(function (i) { return i.value; }).filter(function (k) { return ORTH_HABITS[k]; });
  var dd = orthYmd(document.getElementById('orthDxDate').value);
  if (dd && dd > orthToday()) bad = bad || 'future';
  row.dx_date = dd || null;
  return bad ? { error: bad } : { row: row };
}
var orthDxSave = (typeof ppGuarded === 'function') ? ppGuarded('orthDxSave', _orthDxSave_inner, 'جارٍ الحفظ…') : _orthDxSave_inner;
async function _orthDxSave_inner() {
  if (orthLocked()) return;
  if (!_orthEditId) return;
  var out = orthDxRead();
  if (out.error) { showToast({ mm: '⚠️ قياس غير مقبول — أدخل رقماً بالمليمتر ضمن المدى', long: '⚠️ النص طويل — اختصره', future: '⚠️ تاريخ التشخيص في المستقبل' }[out.error]); return; }
  var res = await window.sb.from('ortho_cases').update(out.row).eq('id', _orthEditId).eq('doctor_id', currentUser.id).select('*').single();
  if (res.error || !res.data) { showToast(orthSaveError(res.error, '⚠️ فشل حفظ التشخيص')); return; }
  orthAudit('patient.ortho_case', res.data, 'تشخيص تقويمي: ' + (ORTH_ANGLE[res.data.angle_class] || 'بلا تصنيف'), { op: 'diagnosis', angle_class: res.data.angle_class, overjet_mm: res.data.overjet_mm, overbite_mm: res.data.overbite_mm });
  closeModal('orthDxModal');
  _orthEditId = null; _orthSub = 'dx';
  orthAfterWrite(res.data);
  showToast('✅ حُفظ التشخيص');
}

/* ── (٧) حذف الملف ───────────────────────────────────────────────────────── */
var orthCaseDelete = (typeof ppGuarded === 'function') ? ppGuarded('orthCaseDelete', _orthCaseDelete_inner, '⏳') : _orthCaseDelete_inner;
async function _orthCaseDelete_inner() {
  if (orthLocked()) return;
  var c = orthViewed(); if (!c) return;
  var ok = await SyDialog.confirm({ title: 'حذف ملف التقويم', message: (orthVisitsOf(c.id, _orthVisits).length ? 'يُحذف الملف وتشخيصه وزياراته المسجّلة نهائياً.' : 'يُحذف الملف وتشخيصه نهائياً.') + '\nجلسات التقويم ودفعاتها في سجل الجلسات لا تتأثر.', confirmText: 'حذف الملف', danger: true });
  if (!ok) return;
  var res = await window.sb.from('ortho_cases').delete().eq('id', c.id).eq('doctor_id', currentUser.id).select('id');
  if (res.error || !res.data || !res.data.length) { showToast(orthSaveError(res.error, '⚠️ فشل حذف ملف التقويم')); return; }
  orthAudit('patient.ortho_case', c, 'حذف ملف التقويم', { op: 'delete', visits: orthVisitsOf(c.id, _orthVisits).length });
  _orthVisits = _orthVisits.filter(function (v) { return v.case_id !== c.id; });   /* القاعدةُ تحذف زياراتِه معه (CASCADE) */
  _orthSub = 'summary';
  orthAfterWrite(null, c.id);
  showToast('🗑 حُذف ملف التقويم');
}

/* ── (٨) الزيارات (ج2 · M247) ─────────────────────────────────────────────── */
function orthVisitById(id) { for (var i = 0; i < _orthVisits.length; i++) if (_orthVisits[i].id === id) return _orthVisits[i]; return null; }
function orthProviderName(id) {
  var docs = (typeof CLINIC_DOCTORS !== 'undefined' && CLINIC_DOCTORS) ? CLINIC_DOCTORS : [];
  for (var i = 0; i < docs.length; i++) if (docs[i].id === id) return docs[i].name || '';
  return '';
}
/* أقربُ موعدٍ قادم للمريض (تعريفُ تبويب المواعيد نفسه: ppApptGroups) — وإلا null */
function orthNextAppt() {
  try {
    if (typeof ppApptGroups !== 'function' || typeof allAppointmentsForTl === 'undefined' || !Array.isArray(allAppointmentsForTl)) return null;
    var g = ppApptGroups(allAppointmentsForTl, orthToday());
    return (g.upcoming && g.upcoming.length) ? g.upcoming[0] : null;
  } catch (e) { return null; }
}
function orthArchKeys(c) { return c && c.arches === 'upper' ? ['U'] : (c && c.arches === 'lower' ? ['L'] : ['U', 'L']); }
function orthArchLabel(a) { return a === 'L' ? ORTH_ARCHES.lower : ORTH_ARCHES.upper; }
function orthWireHtml(w) { return '<bdi class="orth-wire" dir="ltr" data-i18n-skip>' + orthEsc(w) + '</bdi>'; }
function orthElasticHtml(e) {
  var h = '<span class="sess-chip tone tone-orange orth-el"><span>' + orthEsc(ORTH_EL_KIND[e.kind] || ORTH_EL_KIND.other) + '</span> <span class="orth-el-side">' + orthEsc(ORTH_EL_SIDE[e.side] || '') + '</span>';
  if (e.size) h += ' <bdi dir="ltr" data-i18n-skip>' + orthEsc(e.size) + '</bdi>';
  if (e.hours) h += ' <bdi dir="ltr">' + orthEsc(String(e.hours)) + '</bdi> <span>ساعة يومياً</span>';
  return h + '</span>';
}
function orthNextHtml(c) {
  var a = orthNextAppt(), vs = orthVisitsOf(c.id, _orthVisits);
  if (a && a.date) return '<bdi dir="ltr">' + orthEsc(orthDate(a.date)) + '</bdi> <span class="orth-sub">موعد محجوز</span>';
  var due = orthIsOpen(c) ? orthNextDue(vs) : '';
  if (due) return '<bdi dir="ltr">' + orthEsc(orthDate(due)) + '</bdi> <span class="orth-sub' + (due < orthToday() ? ' orth-late' : '') + '">' + (due < orthToday() ? 'فات موعدها — بلا موعد محجوز' : 'متوقعة — بلا موعد محجوز') + '</span>';
  return '<span class="orth-nil">—</span>';
}
/* صندوقُ «المتابعة» بتبويب الحالة: عدّادُ الزيارات · آخرُ زيارة · القادمة · السلكُ والمطاطُ الحاليان */
function orthFollowBoxHtml(c) {
  if (_orthVisitsMissing) return '';
  var vs = orthVisitsOf(c.id, _orthVisits), fu = orthFollowups().length, els = orthCurrentElastics(vs);
  var h = '<div class="orth-box orth-span"><div class="orth-box-title">المتابعة</div><div class="orth-brief">'
    + '<div class="orth-brief-cell"><div class="orth-brief-k">عدد الزيارات</div><div class="orth-brief-v"><bdi dir="ltr">' + (vs.length + fu) + '</bdi></div></div>'
    + '<div class="orth-brief-cell"><div class="orth-brief-k">آخر زيارة</div><div class="orth-brief-v">' + (vs.length ? '<bdi dir="ltr">' + orthEsc(orthDate(vs[0].visit_date)) + '</bdi>' : '<span class="orth-nil">—</span>') + '</div></div>'
    + '<div class="orth-brief-cell"><div class="orth-brief-k">الزيارة القادمة</div><div class="orth-brief-v">' + orthNextHtml(c) + '</div></div>';
  orthArchKeys(c).forEach(function (a) {
    var w = orthCurrentWire(vs, a);
    h += '<div class="orth-brief-cell"><div class="orth-brief-k">' + (a === 'L' ? 'السلك السفلي الحالي' : 'السلك العلوي الحالي') + '</div><div class="orth-brief-v">' + (w ? orthWireHtml(w) : '<span class="orth-nil">—</span>') + '</div></div>';
  });
  h += '</div>' + (els.length ? '<div class="orth-els"><span class="orth-k">المطاط الحالي</span> ' + els.map(orthElasticHtml).join(' ') + '</div>' : '') + '</div>';
  return h;
}
function orthTrackHtml(vs, arch) {
  var tr = orthWireTrack(vs, arch), any = tr.some(function (x) { return x.state !== 'none'; });
  return '<div class="orth-track"><div class="orth-track-title">' + orthEsc(orthArchLabel(arch)) + '</div><div class="orth-track-row">' + tr.map(function (x) {
    return '<span class="orth-step ' + x.state + (x.custom ? ' custom' : '') + '"' + (x.since ? ' title="' + orthEsc(orthDate(x.since)) + '"' : '') + '>' + orthWireHtml(x.wire)
      + (x.state === 'current' ? '<span class="orth-step-now" data-en="current">الحالي</span>' : '') + '</span>';
  }).join('<span class="orth-step-arrow" aria-hidden="true">←</span>') + '</div>' + (any ? '' : '<div class="orth-hint">لم يُسجَّل سلك لهذا الفك بعد.</div>') + '</div>';
}
function orthVisitRowHtml(v, vs, c) {
  var parts = [];
  ['U', 'L'].forEach(function (a) {
    var w = v[orthWireKey(a)]; if (!w) return;
    parts.push('<span class="orth-vw"><span class="orth-k">' + (a === 'L' ? 'سفلي' : 'علوي') + '</span> ' + orthWireHtml(w) + (orthWireChanged(v, vs, a) ? ' <span class="sess-chip tone tone-blue">سلك جديد</span>' : '') + '</span>');
  });
  var done = (v.done || []).filter(function (k) { return ORTH_DONE[k]; }).map(function (k) { return '<span class="sess-chip tone tone-gray">' + orthEsc(ORTH_DONE[k]) + '</span>'; }).join(' ');
  var els = (Array.isArray(v.elastics) ? v.elastics : []).map(orthElasticHtml).join(' ');
  var meta = [];
  if (v.hygiene && ORTH_VHYG[v.hygiene]) meta.push('<span>' + orthEsc(ORTH_VHYG[v.hygiene]) + '</span>');
  if (v.cooperation && ORTH_COOP[v.cooperation]) meta.push('<span>' + orthEsc(ORTH_COOP[v.cooperation]) + '</span>');
  var pn = orthProviderName(v.provider_id);
  var next = '';
  if (v.next_weeks || v.next_plan) next = '<div class="orth-vnext"><span class="orth-k">الزيارة القادمة</span> '
    + (v.next_weeks ? '<span data-en="in">بعد</span> ' + orthWeeksHtml(v.next_weeks) : '')
    + (v.next_plan ? ' <span class="orth-vplan" data-i18n-skip>' + orthEsc(v.next_plan) + '</span>' : '') + '</div>';
  return '<div class="orth-visit" data-visit="' + orthEsc(v.id) + '"><div class="orth-visit-head"><bdi dir="ltr" class="orth-visit-date">' + orthEsc(orthDate(v.visit_date)) + '</bdi>'
    + (pn ? '<span class="orth-sub" data-i18n-skip>' + orthEsc(pn) + '</span>' : '')
    + '<span class="orth-visit-acts"><button type="button" class="hist-btn" title="تعديل الزيارة" aria-label="تعديل الزيارة" onclick="orthVisitOpen(\'' + orthEsc(v.id) + '\')">✏️</button>'
    + '<button type="button" class="hist-btn exit" title="حذف الزيارة" aria-label="حذف الزيارة" onclick="orthVisitDelete(\'' + orthEsc(v.id) + '\')">🗑</button></span></div>'
    + (parts.length ? '<div class="orth-visit-line">' + parts.join(' ') + '</div>' : '')
    + (els ? '<div class="orth-visit-line">' + els + '</div>' : '')
    + (done ? '<div class="orth-visit-line">' + done + '</div>' : '')
    + (meta.length ? '<div class="orth-visit-line orth-sub">' + meta.join(' <span aria-hidden="true">·</span> ') + '</div>' : '')
    + next
    + (v.notes ? '<div class="orth-dxsum" data-i18n-skip>' + orthEsc(v.notes) + '</div>' : '') + '</div>';
}
/* متابعةٌ من سجل الجلسات (M210) — للقراءة؛ تعديلُها وحذفُها من تبويب الجلسات */
function orthFollowupRowHtml(s) {
  return '<div class="orth-visit orth-visit-fu"><div class="orth-visit-head"><bdi dir="ltr" class="orth-visit-date">' + orthEsc(orthDate(s.date)) + '</bdi>'
    + '<span class="sess-chip tone tone-lime">من سجل الجلسات</span></div>'
    + (s.type ? '<div class="orth-visit-line" data-i18n-skip>' + orthEsc(String(s.type).replace(/^↳\s*/, '')) + '</div>' : '')
    + (s.notes ? '<div class="orth-dxsum" data-i18n-skip>' + orthEsc(s.notes) + '</div>' : '') + '</div>';
}
function orthVisitsHtml(c) {
  if (_orthVisitsMissing) return '<div class="empty"><div class="empty-icon">⚠️</div><div>سجل الزيارات يحتاج تحديث قاعدة البيانات — حدّث الصفحة وأعد المحاولة</div></div>';
  var vs = orthVisitsOf(c.id, _orthVisits), fus = orthFollowups();
  var h = '<div class="orth-vbar"><div class="orth-box-title">زيارات التقويم</div>'
    + (orthIsOpen(c) ? '<button type="button" class="hist-btn orth-new" onclick="orthVisitOpen()">＋ زيارة جديدة</button>' : '<span class="orth-hint orth-closed-note">الملف مغلق — لا تُضاف إليه زيارات.</span>') + '</div>';
  h += '<div class="orth-box orth-tracks"><div class="orth-box-title">مسار الأسلاك</div>' + orthArchKeys(c).map(function (a) { return orthTrackHtml(vs, a); }).join('') + '</div>';
  /* قائمةٌ واحدة بالتاريخ: زياراتُ الملف + متابعاتُ سجل الجلسات */
  var rows = vs.map(function (v) { return { d: orthYmd(v.visit_date), t: String(v.created_at || ''), html: orthVisitRowHtml(v, vs, c) }; })
    .concat(fus.map(function (s) { return { d: orthYmd(s.date), t: String(s.created_at || ''), html: orthFollowupRowHtml(s) }; }));
  rows.sort(function (a, b) { var x = a.d + '|' + a.t, y = b.d + '|' + b.t; return x < y ? 1 : (x > y ? -1 : 0); });
  if (!rows.length) h += '<div class="empty"><div class="empty-icon">🗓️</div><div>لا زيارات مسجّلة بعد</div><div class="orth-hint">سجّل في كل زيارة السلك والمطاط وما تمّ — يظهر مسار الأسلاك تلقائياً.</div></div>';
  else h += '<div class="orth-visits">' + rows.map(function (r) { return r.html; }).join('') + '</div>';
  return h;
}

/* ── نافذةُ الزيارة ── */
function orthWireOptions(sel) {
  var h = '<option value="">— بلا سلك —</option>';
  ORTH_WIRE_GROUPS.forEach(function (g) {
    h += '<optgroup label="' + orthEsc(g[1]) + '">' + ORTH_WIRES.filter(function (w) { return w.indexOf(g[0] + ' ') === 0; }).map(function (w) {
      return '<option value="' + orthEsc(w) + '"' + (w === sel ? ' selected' : '') + ' data-i18n-skip>' + orthEsc(w) + '</option>';
    }).join('') + '</optgroup>';
  });
  return h + '<option value="__other"' + (sel && ORTH_WIRES.indexOf(sel) < 0 ? ' selected' : '') + '>سلك آخر…</option>';
}
function orthWireSet(arch, value) {
  var sel = document.getElementById('orthVisitWire' + arch), txt = document.getElementById('orthVisitWire' + arch + 'Other');
  sel.innerHTML = orthWireOptions(value || '');
  txt.value = (value && ORTH_WIRES.indexOf(value) < 0) ? value : '';
  txt.style.display = sel.value === '__other' ? '' : 'none';
}
function orthWireGet(arch) {
  var sel = document.getElementById('orthVisitWire' + arch);
  return sel.value === '__other' ? document.getElementById('orthVisitWire' + arch + 'Other').value : sel.value;
}
/* تغيُّرُ اختيار السلك: خانةُ «سلك آخر» تظهر عند طلبها، وشريحةُ «تبديل السلك» تتبع الفرقَ عن الزيارة السابقة */
function orthWireSync(arch) {
  var sel = document.getElementById('orthVisitWire' + arch), txt = document.getElementById('orthVisitWire' + arch + 'Other');
  txt.style.display = sel.value === '__other' ? '' : 'none';
  if (sel.value === '__other') txt.focus();
  var c = orthViewed(); if (!c) return;
  var prev = orthVisitsOf(c.id, _orthVisits).filter(function (v) { return v.id !== _orthVisitEditId; });
  var changed = ['U', 'L'].some(function (a) { var w = orthCleanText(orthWireGet(a)); return w && w !== orthCurrentWire(prev, a); });
  var chip = document.querySelector('#orthVisitDone [data-done="wire_change"]');
  if (chip) chip.classList.toggle('on', changed);
}
function orthElRowsRender() {
  var box = document.getElementById('orthVisitEls');
  var opts = function (map, v) { return Object.keys(map).map(function (k) { return '<option value="' + k + '"' + (k === v ? ' selected' : '') + '>' + orthEsc(map[k]) + '</option>'; }).join(''); };
  box.innerHTML = _orthElRows.map(function (e, i) {
    return '<div class="orth-el-row" data-el="' + i + '"><select class="orth-el-kind" aria-label="نوع المطاط">' + opts(ORTH_EL_KIND, e.kind) + '</select>'
      + '<select class="orth-el-sidesel" aria-label="موضع المطاط">' + opts(ORTH_EL_SIDE, e.side) + '</select>'
      + '<input type="text" class="orth-el-size" maxlength="30" dir="ltr" placeholder="3/16 4.5oz" aria-label="قياس المطاط" value="' + orthEsc(e.size || '') + '">'
      + '<input type="number" class="orth-el-hours" min="1" max="24" inputmode="numeric" placeholder="ساعة/يوم" aria-label="ساعات الارتداء يومياً" value="' + orthEsc(e.hours == null ? '' : String(e.hours)) + '">'
      + '<button type="button" class="hist-btn exit orth-el-x" title="إزالة المطاط" aria-label="إزالة المطاط" onclick="orthElRemove(' + i + ')">✕</button></div>';
  }).join('');
  var add = document.getElementById('orthVisitElAdd'); if (add) add.style.display = _orthElRows.length >= ORTH_EL_MAX ? 'none' : '';
}
function orthElRowsRead() {
  return Array.prototype.map.call(document.querySelectorAll('#orthVisitEls .orth-el-row'), function (r, i) {
    var keep = _orthElRows[i] || {};
    return { kind: r.querySelector('.orth-el-kind').value, side: r.querySelector('.orth-el-sidesel').value, size: r.querySelector('.orth-el-size').value, hours: r.querySelector('.orth-el-hours').value, from: keep.from, to: keep.to };
  });
}
function orthElAdd() { _orthElRows = orthElRowsRead(); if (_orthElRows.length >= ORTH_EL_MAX) return; _orthElRows.push({ kind: 'class2', side: 'both', size: '', hours: '' }); orthElRowsRender(); }
function orthElRemove(i) { _orthElRows = orthElRowsRead(); _orthElRows.splice(i, 1); orthElRowsRender(); }
function orthDoneToggle(btn) { if (btn && btn.classList) btn.classList.toggle('on'); }
function orthNextPick(w) { var el = document.getElementById('orthVisitWeeks'); if (el) el.value = String(w); }
function orthVisitOpen(id) {
  if (orthLocked()) return;
  var c = orthViewed(); if (!c) return;
  if (_orthVisitsMissing) { showToast('⚠️ سجل الزيارات يحتاج تحديث قاعدة البيانات — حدّث الصفحة وأعد المحاولة'); return; }
  var v = id ? orthVisitById(id) : null;
  if (id && (!v || v.case_id !== c.id)) return;
  if (!v && !orthIsOpen(c)) { showToast('⚠️ الملف مغلق — لا تُضاف إليه زيارات'); return; }
  _orthVisitEditId = v ? v.id : null;
  var vs = orthVisitsOf(c.id, _orthVisits), last = vs.length ? vs[0] : null;
  document.getElementById('orthVisitTitle').textContent = v ? 'تعديل زيارة التقويم' : 'زيارة تقويم جديدة';
  document.getElementById('orthVisitDate').value = v ? orthYmd(v.visit_date) : orthToday();
  /* الطبيب: طبيبُ الزيارة عند التعديل، وإلا طبيبُ آخر زيارةٍ إن كان نشطاً، وإلا الافتراضيُّ القائم */
  var group = document.getElementById('orthVisitProviderGroup'), select = document.getElementById('orthVisitProvider');
  var docs = (typeof CLINIC_DOCTORS !== 'undefined' && CLINIC_DOCTORS) ? CLINIC_DOCTORS : [];
  if (!docs.length) { group.style.display = 'none'; select.innerHTML = ''; }
  else {
    var want = v ? v.provider_id : (last ? last.provider_id : null);
    var show = docs.filter(function (d) { return d.is_active !== false || d.id === want; });
    if (!show.length) show = docs;
    select.innerHTML = show.map(function (d) { return '<option value="' + orthEsc(d.id) + '" data-i18n-skip>' + orthEsc(d.name) + (d.is_owner ? ' ⭐' : '') + '</option>'; }).join('');
    select.value = show.some(function (d) { return d.id === want; }) ? want : ((typeof getDefaultProviderId === 'function') ? getDefaultProviderId(show) : show[0].id);
    group.style.display = '';
  }
  /* السلكُ والمطاط: زيارةٌ جديدة تبدأ بما كان بالفم (السلكُ الحالي ومطاطُ آخر زيارة) — الطبيبُ يغيّر ما تبدّل فقط */
  var arches = orthArchKeys(c);
  ['U', 'L'].forEach(function (a) {
    var has = arches.indexOf(a) > -1 || (v && v[orthWireKey(a)]);
    document.getElementById('orthVisitWire' + a + 'Group').style.display = has ? '' : 'none';
    orthWireSet(a, v ? (v[orthWireKey(a)] || '') : (has ? orthCurrentWire(vs, a) : ''));
  });
  _orthElRows = ((v ? v.elastics : orthCurrentElastics(vs)) || []).map(function (e) { return { kind: e.kind, side: e.side, size: e.size || '', hours: e.hours == null ? '' : e.hours, from: e.from, to: e.to }; });
  orthElRowsRender();
  var done = v ? (v.done || []) : [];
  document.getElementById('orthVisitDone').innerHTML = ORTH_DONE_KEYS.map(function (k) {
    return '<button type="button" class="fu-step orth-done' + (done.indexOf(k) > -1 ? ' on' : '') + '" data-done="' + k + '" onclick="orthDoneToggle(this)">' + orthEsc(ORTH_DONE[k]) + '</button>';
  }).join('');
  orthFill('orthVisitHygiene', ORTH_VHYG, v ? v.hygiene : '', true);
  orthFill('orthVisitCoop', ORTH_COOP, v ? v.cooperation : '', true);
  document.getElementById('orthVisitWeeks').value = v ? (v.next_weeks ? String(v.next_weeks) : '') : (last && last.next_weeks ? String(last.next_weeks) : '');
  document.getElementById('orthVisitPlan').value = v ? (v.next_plan || '') : '';
  document.getElementById('orthVisitNotes').value = v ? (v.notes || '') : '';
  openModal('orthVisitModal');
}
var orthVisitSave = (typeof ppGuarded === 'function') ? ppGuarded('orthVisitSave', _orthVisitSave_inner, 'جارٍ الحفظ…') : _orthVisitSave_inner;
async function _orthVisitSave_inner() {
  if (orthLocked()) return;
  var c = orthViewed(); if (!c) return;
  var editing = _orthVisitEditId ? orthVisitById(_orthVisitEditId) : null;
  if (_orthVisitEditId && !editing) { showToast('⚠️ الزيارة لم تعد متاحة — أغلق النافذة وأعد المحاولة'); return; }
  if (!editing && !orthIsOpen(c)) { showToast('⚠️ الملف مغلق — لا تُضاف إليه زيارات'); return; }
  var pEl = document.getElementById('orthVisitProvider');
  var out = orthVisitClean({
    visit_date: document.getElementById('orthVisitDate').value, provider_id: (pEl && pEl.value) ? pEl.value : null,
    wire_u: orthWireGet('U'), wire_l: orthWireGet('L'), elastics: orthElRowsRead(),
    done: Array.prototype.map.call(document.querySelectorAll('#orthVisitDone .orth-done.on'), function (b) { return b.getAttribute('data-done'); }),
    hygiene: document.getElementById('orthVisitHygiene').value, cooperation: document.getElementById('orthVisitCoop').value,
    next_weeks: document.getElementById('orthVisitWeeks').value, next_plan: document.getElementById('orthVisitPlan').value, notes: document.getElementById('orthVisitNotes').value
  }, orthToday());
  if (out.error) {
    showToast({ date_required: '⚠️ اختر تاريخ الزيارة', future: '⚠️ تاريخ الزيارة في المستقبل — سجّلها يوم إجرائها', wire_long: '⚠️ اسم السلك طويل — اختصره', elastic: '⚠️ سطر مطاط غير مكتمل — راجع القياس وساعات الارتداء (1–24)',
      elastic_many: '⚠️ ستة أسطر مطاط على الأكثر', weeks: '⚠️ الزيارة القادمة بين أسبوع و52 أسبوعاً', long: '⚠️ النص طويل — اختصره', empty: '⚠️ سجّل ما تمّ في الزيارة: السلك أو المطاط أو الإجراء أو ملاحظة' }[out.error] || '⚠️ قيمة غير مقبولة');
    return;
  }
  if (c.started_on && out.row.visit_date < orthYmd(c.started_on) && c.status !== 'assessment') { showToast('⚠️ تاريخ الزيارة قبل بدء العلاج'); return; }
  var res;
  if (editing) res = await window.sb.from('ortho_visits').update(out.row).eq('id', editing.id).eq('doctor_id', currentUser.id).select('*').single();
  else {
    out.row.doctor_id = currentUser.id; out.row.patient_id = patientId; out.row.case_id = c.id; out.row.created_by = await orthActor();
    res = await window.sb.from('ortho_visits').insert(out.row).select('*').single();
  }
  if (res.error || !res.data) { showToast(orthSaveError(res.error, '⚠️ فشل حفظ الزيارة')); return; }
  var row = res.data, hit = false;
  _orthVisits = _orthVisits.map(function (x) { if (x.id === row.id) { hit = true; return row; } return x; });
  if (!hit) _orthVisits.unshift(row);
  /* «آخر زيارة» للمريض: زيارةُ التقويم زيارةٌ حصلت (كجلسة المتابعة) — فشلُها لا يمسّ الزيارةَ المحفوظة */
  if (!editing && typeof patient !== 'undefined' && patient && (!patient.last_visit || row.visit_date > patient.last_visit)) {
    var lv = await window.sb.from('patients').update({ last_visit: row.visit_date }).eq('id', patientId).eq('doctor_id', currentUser.id);
    if (lv && lv.error) console.warn('ortho last_visit failed:', lv.error); else patient.last_visit = row.visit_date;
  }
  if (window.logAudit) window.logAudit('patient.ortho_visit', { entityType: 'patient', entityId: patientId, patientId: patientId, patientName: (typeof patient !== 'undefined' && patient && patient.name) || '',
    description: (editing ? 'تعديل زيارة تقويم' : 'زيارة تقويم') + (row.wire_u ? ' — علوي ' + row.wire_u : '') + (row.wire_l ? ' — سفلي ' + row.wire_l : ''),
    newValue: { op: editing ? 'edit' : 'create', visit_id: row.id, case_id: row.case_id, visit_date: row.visit_date, wire_u: row.wire_u, wire_l: row.wire_l, elastics: (row.elastics || []).length, done: row.done } });
  closeModal('orthVisitModal');
  _orthVisitEditId = null; _orthSub = 'visits';
  orthRender();
  showToast(editing ? '✅ حُفظت الزيارة' : '✅ سُجّلت زيارة التقويم');
}
var orthVisitDelete = (typeof ppGuarded === 'function') ? ppGuarded('orthVisitDelete', _orthVisitDelete_inner, '⏳') : _orthVisitDelete_inner;
async function _orthVisitDelete_inner(id) {
  if (orthLocked()) return;
  var v = orthVisitById(id); if (!v) return;
  var ok = await SyDialog.confirm({ title: 'حذف زيارة التقويم', message: 'تُحذف الزيارة المسجّلة بتاريخ ' + orthDate(v.visit_date) + ' نهائياً.', confirmText: 'حذف الزيارة', danger: true });
  if (!ok) return;
  var res = await window.sb.from('ortho_visits').delete().eq('id', v.id).eq('doctor_id', currentUser.id).select('id');
  if (res.error || !res.data || !res.data.length) { showToast(orthSaveError(res.error, '⚠️ فشل حذف الزيارة')); return; }
  _orthVisits = _orthVisits.filter(function (x) { return x.id !== v.id; });
  if (window.logAudit) window.logAudit('patient.ortho_visit', { entityType: 'patient', entityId: patientId, patientId: patientId, patientName: (typeof patient !== 'undefined' && patient && patient.name) || '',
    description: 'حذف زيارة تقويم', newValue: { op: 'delete', visit_id: v.id, case_id: v.case_id, visit_date: v.visit_date } });
  orthRender();
  showToast('🗑 حُذفت الزيارة');
}
