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
   ج3 (M248 · migrations/248_ortho_brackets.sql): ortho_cases.brackets — حالةُ كل سن (حاصرة · طوق · ساقطة · بلا حاصرة) يُكتب منها ما
     خالف الافتراض وحده (الأرحاءُ الثالثة بلا حاصرة). تبويبُ «الجهاز»: مخطّطُ الفكين بحاصراته وسلكه والمطاطِ الحالي مرسوماً
     بين سنَّيه، والمخططُ الرئيسي يرسم كلَّ سنٍّ بحالته ما دام الملفُّ مفتوحاً (بلا ملفٍّ كما كان حرفياً).
   ج4 (M249 · migrations/249_ortho_photos.sql): صورُ التقويم بالمراحل — ثلاثةُ أعمدةٍ على patient_documents (الملفُّ · المرحلة · اللقطة)،
     فالصورةُ صورةٌ سريرية عادية بتبويب الملفات موسومةٌ بمرحلتها. الرفعُ والحذفُ بـSyDentFiles (الحصّة · الضغط · وضعُ القراءة كما هي)،
     والمقارنةُ قبل/بعد بعارض الأشعة (SyXrayViewer.compare) لكل لقطةٍ موجودةٍ بالمرحلتين.
   ج5 (M250 · migrations/250_ortho_plan.sql): الخطةُ التقويمية (النوع · القلع · الدعم · الأهداف · المراحل · التثبيت) والخطةُ الجراحية
     (الإجراءات · الحركات · الجرّاح · التاريخ · المرحلة) أعمدةٌ على ortho_cases، وطباعةُ الملف كاملاً (نمطُ printRoot المتزامن).
   ج6 (بلا هجرة): كلُّ شيءٍ على المخطط الرئيسي — الملفُّ الفعّال يحكم الجهازَ المرسوم (يُرسم وإن لم تُسجَّل جلسةُ التقويم،
     وبنوع جهازه)، والسلكُ يقف عند آخر سنٍّ عليه حاصرة، والمطاطُ الحالي خطوطٌ بين سنَّيه فوق المخطط (طبقةُ #jawWrap)،
     وشريحةُ الملف تذكر سلكَ كل فكٍّ ومطاطَه. بلا ملفٍّ فعّال: الرسمُ من الجلسات كما كان حرفياً.
   ج7 (M253 · migrations/253_ortho_visit_elastics_set.sql): الزيارةُ الجديدة تُفتح فارغة — السلكُ الفارغ «بلا تغيير»، والمطاطُ بثلاث
     حالات (بلا تغيير · تغيير · إيقاف) تُحفظ بـelastics_set، والمطاطُ الحالي = آخرُ زيارةٍ غيّرته أو أوقفته.
   ج8 (M254 · migrations/254_ortho_visit_session.sql): رسمُ الزيارة — خانةُ مبلغٍ اختيارية بنافذة الزيارة، وبعد الحفظ يُسأل: جلسةٌ
     مستقلة أم إضافةٌ لخطة الأقساط. المالُ يُكتب بنافذة الجلسة القائمة وحدها (لا كتابةَ ماليةً من هذا الملف)، والزيارةُ تحفظ
     session_id فقط. وصندوقُ «الحساب» بالحالة يقرأ جلساتِ التقويم ورسومَ الزيارات والأقساطَ النشطة للعرض.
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
/* ── ج4 (1/1/2027 · M310): جهازٌ مختلف لكل فك ─────────────────────────────────────
   `appliance` جهازُ الملف (للفكّين، أو للعلوي حين يختلف السفلي) · `appliance_l` جهازُ الفك السفلي حين يختلف وإلا null · `components_l` مكوّناتُه.
   القاعدةُ تقبل المفردات فقط؛ «الملفُّ بجهازين» يقرّره القارئ هنا (orthSplit): الفكّان معاً + جهازٌ للملف + جهازٌ سفليٌّ معروف يختلف عنه —
   فنسخةٌ قديمة من البرنامج تعدّل الملفَّ لا تُرفض كتابتُها ولا تترك حالةً متناقضة.
   orthArchCase(c, arch) «نظرةُ الفك»: نسخةٌ من الملف بجهاز ذلك الفك وفكِّه ومكوّناته — تقرؤها الدوالُّ القائمة كما هي (orthHasBrackets · orthPartKind · orthPartState …).
   ملفٌّ بجهازٍ واحد ⇒ النظرةُ هي الملفُّ نفسه (لا تغييرَ بأيّ مسار). */
function orthSplit(c) {
  return !!(c && c.arches === 'both' && c.appliance && c.appliance_l && Object.prototype.hasOwnProperty.call(ORTH_APPLIANCE, String(c.appliance_l)) && c.appliance_l !== c.appliance);
}
function orthArchCase(c, arch) {
  if (!orthSplit(c)) return c;
  var v = {}, k; for (k in c) if (Object.prototype.hasOwnProperty.call(c, k)) v[k] = c[k];
  if (arch === 'L') { v.appliance = c.appliance_l; v.components = c.components_l; v.appliance_note = c.appliance_note_l || null; v.arches = 'lower'; v.__col = 'components_l'; }
  else { v.arches = 'upper'; v.__col = 'components'; }
  v.appliance_l = null; v.components_l = null; v.appliance_note_l = null;
  return v;
}
function orthArchCases(c) { return orthSplit(c) ? [orthArchCase(c, 'U'), orthArchCase(c, 'L')] : (c ? [c] : []); }
/* اسمُ جهاز الملف للعرض: واحدٌ، أو «علوي: … · سفلي: …» حين يختلفان — [{ arch: ''|'U'|'L', key }] */
function orthApplianceParts(c) {
  if (!c || !c.appliance) return [];
  return orthSplit(c) ? [{ arch: 'U', key: c.appliance, note: c.appliance_note || '' }, { arch: 'L', key: c.appliance_l, note: c.appliance_note_l || '' }] : [{ arch: '', key: c.appliance, note: c.appliance_note || '' }];   /* M311: تفاصيلُ كل جهازٍ معه */
}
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
  band: 'تطويق', ipr: 'سحل بين الأسنان', elastics: 'تعليمات المطاط', debond: 'فك الجهاز', retainer: 'تسليم المثبّت', retainer_check: 'مراجعة المثبّت', records: 'صور وسجلات', emergency: 'زيارة إسعافية',
  screw: 'تفعيل البرغي', spring: 'تفعيل النابض', trim: 'سحل الأكريل', clasp_adjust: 'شدّ الضمّات' };   /* ج1 (M308): الأربعةُ الأخيرة للجهاز المتحرك */
var ORTH_DONE_KEYS = ['wire_change', 'activation', 'ligature', 'power_chain', 'bend', 'rebond', 'band', 'ipr', 'elastics', 'debond', 'retainer', 'retainer_check', 'records', 'emergency', 'screw', 'spring', 'trim', 'clasp_adjust'];
/* ج1: ما يخصّ الجهازَ ذا السلك والحاصرات، وما يخصّ الجهازَ ذا الصفيحة — نافذةُ الزيارة تعرض ما يناسب جهازَ الملف (والمؤشَّرُ يبقى ظاهراً دائماً) */
var ORTH_DONE_WIRED = ['wire_change', 'ligature', 'power_chain', 'bend', 'rebond', 'band', 'debond'];
var ORTH_DONE_PLATE = ['screw', 'spring', 'trim', 'clasp_adjust'];
var ORTH_DONE_EXPANDER = ['band', 'screw', 'debond'];
function orthHasPlate(c) { return !!(c && (c.appliance === 'removable' || c.appliance === 'functional')); }
function orthDoneKeyOn(c, k) {
  if (c && c.appliance === 'expander' && ORTH_DONE_EXPANDER.indexOf(k) > -1) return true;   /* ج2: تطويق · تفعيل البرغي · فكّ الجهاز */
  if (ORTH_DONE_WIRED.indexOf(k) > -1) return orthHasBrackets(c);
  if (ORTH_DONE_PLATE.indexOf(k) > -1) return orthHasPlate(c);
  return true;
}
function orthDoneKeysFor(c, done) {
  var vs = orthArchCases(c); if (!vs.length) vs = [c];   /* ج4: ملفٌّ بجهازين يعرض ما يخصّ أيًّا منهما */
  return ORTH_DONE_KEYS.filter(function (k) {
    if ((done || []).indexOf(k) > -1) return true;
    return vs.some(function (v) { return orthDoneKeyOn(v, k); });
  });
}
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
/* المطاطُ الحالي: آخرُ زيارةٍ غيّرته أو أوقفته (elastics_set) — زيارةُ «بلا تغيير» لا تمسّه. صفوفُ ما قبل M253 كلُّها «غيّرت» */
function orthCurrentElastics(visits) {
  var L = orthVisitsSorted(visits);
  for (var i = 0; i < L.length; i++) if (L[i].elastics_set !== false) return Array.isArray(L[i].elastics) ? L[i].elastics : [];
  return [];
}
/* حالةُ المطاط بزيارة: 'keep' (بلا تغيير) · 'set' (غيّرت) · 'stop' (أوقفت) */
function orthVisitElMode(v) { return (!v || v.elastics_set === false) ? 'keep' : ((Array.isArray(v.elastics) && v.elastics.length) ? 'set' : 'stop'); }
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
  if ((out.from == null) !== (out.to == null) || (out.from != null && out.from === out.to)) return undefined;   /* ج3: سنّان مختلفان معاً أو لا شيء */
  return out;
}
/* قراءةُ نموذج الزيارة (كائنٌ خام) ⇒ { row } أو { error } — القواعدُ مرآةُ قيود الهجرة 247 */
function orthVisitClean(f, today) {
  var date = orthYmd(f && f.visit_date);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) return { error: 'date_required' };
  if (today && date > orthYmd(today)) return { error: 'future' };
  var row = { visit_date: date, provider_id: f.provider_id || null }, bad = null;
  ['wire_u', 'wire_l'].forEach(function (k) { var w = orthCleanText(f[k]); if (w.length > ORTH_WIRE_MAX) bad = bad || 'wire_long'; row[k] = w || null; });
  /* ج7 (M253): حالةُ المطاط من النافذة — بلا ذكرٍ لها: قائمةٌ ⇒ تغيير، ولا قائمة ⇒ بلا تغيير */
  var mode = (f.elastics_mode === 'keep' || f.elastics_mode === 'stop' || f.elastics_mode === 'set') ? f.elastics_mode : ((f.elastics || []).length ? 'set' : 'keep'), els = [];
  if (mode === 'set') (f.elastics || []).forEach(function (e) { var c = orthCleanElastic(e); if (c === undefined) bad = bad || 'elastic'; else if (c) els.push(c); });
  if (els.length > ORTH_EL_MAX) bad = bad || 'elastic_many';
  if (mode === 'set' && !els.length && !bad) bad = 'elastic_none';
  row.elastics = els;
  row.elastics_set = mode !== 'keep';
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
  if (!row.wire_u && !row.wire_l && mode === 'keep' && !row.done.length && !row.notes && !row.next_plan) return { error: 'empty' };
  return { row: row };
}
/* متابعاتُ جلسات التقويم المسجّلة بسجل الجلسات (M210) — تُعرض مع الزيارات للقراءة فقط */
function orthFollowups(list, names) {
  var L = list || ((typeof sessions !== 'undefined' && sessions) ? sessions : []);
  var bases = {}; orthSessions(L, names).forEach(function (s) { bases[s.id] = s; });
  return L.filter(function (s) { return s && s.parent_id && bases[s.parent_id] && (s.status || 'completed') === 'completed'; });
}

/* ── ج3 (31/12/2026 · بلا هجرة): الزيارةُ السريعة من تبويب الجهاز — النقيّ ─────────
   مسودةٌ بالذاكرة { caseId, wire:{U,L}, base, els, done, weeks, pick } تُكتب صفَّ زيارةٍ عادياً بمسار الحفظ نفسه (orthVisitCheck → orthVisitWrite).
   تبدأ ممّا بالفم: المطاطُ الحالي (base) يُنقَل للمسودة، والسلكُ «بلا تغيير». لا رسمَ هنا (الرسمُ بالنافذة الكاملة — المحاسبةُ لا تُمسّ). */
var ORTH_QV_WEEKS = [3, 4, 6, 8];
/* السلكُ التالي بمسار الأسلاك القياسي داخل المادة نفسها (الانتقالُ بين المواد قرارُ الطبيب): بلا سلكٍ مسجّل ⇒ أوّلُ المسار · آخرُ مادته أو من خارج المسار ⇒ لا اقتراح */
function orthWireNext(cur) {
  if (!cur) return ORTH_WIRES[0];
  var i = ORTH_WIRES.indexOf(String(cur)), nx = i > -1 ? (ORTH_WIRES[i + 1] || '') : '';
  return (nx && nx.split(' ')[0] === String(cur).split(' ')[0]) ? nx : '';
}
function orthQvSide(n) { var q = Math.floor(+n / 10); return (q === 1 || q === 4) ? 'right' : 'left'; }
/* نوعُ المطاط وموضعُه من سنَّيه: علويٌّ أنسيّ ← سفليٌّ وحشيّ = صنف II · عكسُه = صنف III · متقابلان = عمودي (أرحاء = متصالب) · عبرَ الخط المتوسط بين الفكّين = خط متوسط · بالفك نفسه = آخر */
function orthQvElGuess(from, to) {
  var a = orthArchOfTooth(from), b = orthArchOfTooth(to);
  if (!a || !b || !orthToothOk(from) || !orthToothOk(to) || +from === +to) return null;
  var sa = orthQvSide(from), sb = orthQvSide(to), side = sa === sb ? sa : 'anterior', kind = 'other';
  if (a !== b) {
    var u = (a === 'U' ? +from : +to) % 10, l = (a === 'U' ? +to : +from) % 10;
    if (sa !== sb) kind = 'midline';
    else if (l - u >= 2) kind = 'class2';
    else if (u - l >= 2) kind = 'class3';
    else kind = (u >= 6 && l >= 6) ? 'cross' : 'vertical';
  }
  return { kind: kind, side: side };
}
/* مدُّ مطاطٍ بين سنَّين: الزوجُ نفسه ثانيةً يزيله · الحدُّ ستة ⇒ error */
function orthQvElToggle(els, from, to) {
  var g = orthQvElGuess(from, to), out = (els || []).slice(), at = -1;
  if (!g) return { els: out };
  out.forEach(function (e, i) { if (e && e.from != null && e.to != null && Math.min(+e.from, +e.to) === Math.min(+from, +to) && Math.max(+e.from, +e.to) === Math.max(+from, +to)) at = i; });
  if (at > -1) { out.splice(at, 1); return { els: out }; }
  if (out.length >= ORTH_EL_MAX) return { els: out, error: 'elastic_many' };
  out.push({ kind: g.kind, side: g.side, from: +from, to: +to });
  return { els: out };
}
function orthQvElCopy(e) { var o = { kind: e.kind, side: e.side }; if (e.size) o.size = e.size; if (e.hours != null && e.hours !== '') o.hours = e.hours; if (e.from != null && e.to != null) { o.from = +e.from; o.to = +e.to; } return o; }
/* حالةُ المطاط للزيارة: كما كان ⇒ keep (لا تمسّه) · تغيّر وفيه شيء ⇒ set · أُزيل كلُّه ⇒ stop */
function orthQvElMode(base, els) {
  var norm = function (L) { return JSON.stringify((L || []).map(function (e) { return [e.kind, e.side, e.size || '', e.hours == null ? '' : String(e.hours), e.from == null ? '' : +e.from, e.to == null ? '' : +e.to]; })); };
  if (norm(base) === norm(els)) return 'keep';
  return (els || []).length ? 'set' : 'stop';
}
/* «تبديل السلك» يتبع الفرقَ عن السلك الحالي (مرآةُ orthWireSync بالنافذة) */
function orthQvDoneSync(d, cur) {
  var changed = ['U', 'L'].some(function (a) { return !!d.wire[a] && d.wire[a] !== ((cur && cur[a]) || ''); }), i = d.done.indexOf('wire_change');
  if (changed && i < 0) d.done.push('wire_change'); else if (!changed && i > -1) d.done.splice(i, 1);
  return d;
}
/* المسودةُ ⇒ نموذجُ الزيارة الخام الذي يقرؤه orthVisitClean */
function orthQvForm(d, today, providerId) {
  var mode = orthQvElMode(d.base, d.els);
  return { visit_date: today, provider_id: providerId || null, wire_u: d.wire.U || '', wire_l: d.wire.L || '', elastics_mode: mode, elastics: mode === 'set' ? d.els : [],
    done: d.done.slice(), hygiene: '', cooperation: '', next_weeks: d.weeks == null ? '' : d.weeks, next_plan: '', notes: '' };
}

/* ── ج8 (M254): رسمُ الزيارة — دوالٌّ نقيّة ───────────────────────────────── */
var ORTH_PRICE_MAX = 1e9;
/* المبلغُ من الخانة: فارغٌ ⇒ بلا رسم · موجبٌ بحدٍّ أعلى · الليرةُ عددٌ صحيح والدولارُ بسنتين على الأكثر */
function orthPriceClean(v, cur) {
  var t = String(v == null ? '' : v).trim();
  if (t === '') return { price: null };
  if (!/^\d+(\.\d+)?$/.test(t)) return { error: 'price' };
  var n = +t;
  if (!(n > 0) || n > ORTH_PRICE_MAX) return { error: 'price' };
  if (cur === 'USD' ? !/^\d+(\.\d{1,2})?$/.test(t) : !/^\d+$/.test(t)) return { error: 'price' };
  return { price: n };
}
function orthCur(c) { return c === 'USD' ? 'USD' : 'SYP'; }
/* خططُ الأقساط التي يُضاف إليها رسمٌ بعملته: النشطةُ بالعملة نفسها (الخطةُ كتلةٌ بعملةٍ واحدة — M125) */
function orthChargePlans(plans, cur) {
  return (plans || []).filter(function (pl) { return pl && pl.status === 'active' && (cur == null || orthCur(pl.currency) === orthCur(cur)); });
}
/* إجماليُّ الخطة بعد إضافة الرسم — بسنتين للدولار */
function orthPlanTotalPlus(total, add) { return Math.round((Number(total || 0) + Number(add || 0)) * 100) / 100; }
/* الجلسةُ التي سجّلت رسمَ الزيارة (إن بقيت بالسجل) */
function orthVisitSession(v, list) {
  if (!v || !v.session_id) return null;
  var L = list || ((typeof sessions !== 'undefined' && sessions) ? sessions : []);
  for (var i = 0; i < L.length; i++) if (L[i] && L[i].id === v.session_id) return L[i];
  return null;
}
/* مجموعُ تكاليف جلساتٍ بكل عملة: { SYP: n, USD: n } — بلا عملةٍ فارغة */
function orthCostTotals(rows) {
  var out = {};
  (rows || []).forEach(function (s) { if (!s || !(Number(s.cost) > 0)) return; var c = orthCur(s.currency); out[c] = Math.round(((out[c] || 0) + Number(s.cost)) * 100) / 100; });
  return out;
}

/* ── ج3 (M248): الحاصراتُ لكل سن · نهايتا كل مطاط ─────────────────────────── */
var ORTH_BR = { bracket: 'حاصرة', band: 'طوق', off: 'حاصرة ساقطة', none: 'بلا حاصرة' };
var ORTH_BR_ORDER = ['bracket', 'band', 'off', 'none'];
var ORTH_ROW_U = [18, 17, 16, 15, 14, 13, 12, 11, 21, 22, 23, 24, 25, 26, 27, 28];
var ORTH_ROW_L = [48, 47, 46, 45, 44, 43, 42, 41, 31, 32, 33, 34, 35, 36, 37, 38];
/* أسنانُ المطاط: من فكّ الجهاز وحده (طلبُ الطبيب 10/12/2026 — جهازٌ سفليٌّ ⇒ أسنانٌ سفلية فقط). arches: ['U'] · ['L'] · ['U','L'] */
function orthArchOfTooth(n) { n = +n; return (n >= 11 && n <= 28) ? 'U' : ((n >= 31 && n <= 48) ? 'L' : null); }
/* سنٌّ يُقبل: من فكّ الجهاز، أو كان بالزيارة المعدَّلة نفسها (لا يُسقَط ما سُجّل قبل تغيير الفكّين) */
function orthElTeethOk(els, arches, keep) {
  var k = {}; (keep || []).forEach(function (e) { if (e) { if (e.from != null) k[+e.from] = 1; if (e.to != null) k[+e.to] = 1; } });
  return (els || []).every(function (e) {
    return [e.from, e.to].every(function (n) { return n == null || arches.indexOf(orthArchOfTooth(n)) > -1 || k[+n] === 1; });
  });
}
/* أجهزةٌ بلا حاصرات: المتحرك · الوظيفي · الشفاف — غيرُها (وغيرُ المحدَّد) ثابتٌ بحاصراته */
/* ج4: الفكوكُ المعالجة التي تحمل حاصراتٍ وسلكاً (ملفٌّ بجهازٍ واحد: كلُّ فكوكه أو لا شيء) */
function orthBrArches(c) { return orthArchKeys(c).filter(function (a) { return orthHasBrackets(orthArchCase(c, a)); }); }
/* مراجعة ج4 (2/1/2027): «السلك الحالي» لفكٍّ يحمل سلكاً وحده (orthBrArches) · «مسار الأسلاك» له أو لفكٍّ سُجّل له سلكٌ من قبل —
   ملفٌّ تبدّل جهازُه يبقى تاريخُ أسلاكه ظاهراً، وفكٌّ بجهازٍ بلا سلك لم يُسجَّل له شيء لا يُعرَض له مسارٌ فارغ. */
function orthTrackArches(c, vs) {
  var br = orthBrArches(c);
  return orthArchKeys(c).filter(function (a) { return br.indexOf(a) > -1 || !!orthCurrentWire(vs, a); });
}
function orthHasBrackets(c) { return !(c && (c.appliance === 'removable' || c.appliance === 'functional' || c.appliance === 'aligners' || c.appliance === 'expander')); }   /* ج2: الموسّعُ أطواقٌ وبرغي بلا حاصرات ولا سلك */
function orthToothOk(n) { return /^[1-4][1-8]$/.test(String(n)); }
/* الفكُّ من الربع: 1–2 علوي و3–4 سفلي للدائم · 5–6 علوي و7–8 سفلي للّبني (FDI) */
function orthToothArch(n) { var q = +String(n).charAt(0); return (q <= 2 || q === 5 || q === 6) ? 'U' : 'L'; }
/* ── ج5 (2/1/2027 · M312): مكوّناتُ الجهاز على سنٍّ لبني ──────────────────────────────
   الضمّةُ والنابض والطوق والأتاشمنت تُسجَّل على السن الظاهر بالمخطط: دائمٌ (11–48) أو لبني (51–85).
   ج6 (2/1/2027 · M315): والحاصراتُ كذلك — السنُّ اللبني «بلا حاصرة» تلقائياً (قرارُ المالك: جهاز 2×4 حاصراتٌ على القواطع الدائمة
   وأطواقٌ على الأرحاء الأولى) ويضيفها الطبيب بضغطة. المطاطُ بين الأسنان الدائمة وحدها.
   slots.rows = { U: [...], L: [...] } صفُّ أسنان كل فكٍّ كما يعرضه المخطط الرئيسي (تسنينٌ مختلط أو لبني) بترتيب صفّ الدائم —
   يُضاف فقط حين يخالف الصفَّ الدائم؛ بلا rows ⇒ الصفُّ الدائم كما كان. السنُّ اللبني بموضع نظيره الدائم (55 مكان 15). */
function orthPartToothOk(n) { return /^([1-4][1-8]|[5-8][1-5])$/.test(String(n)); }
function orthPerm(n) { n = +n; return n >= 51 ? n - 40 : n; }
function orthRowOf(slots, arch) {
  var r = slots && slots.rows ? slots.rows[arch] : null;
  return (r && r.length) ? r : (arch === 'L' ? ORTH_ROW_L : ORTH_ROW_U);
}
/* سنٌّ يظهر بالمخطط ويحمل مكوّناً أو حاصرة (ج6): من صفّ فكّه وغيرُ مفقود */
function orthPartStands(slots, n) { return orthPartToothOk(n) && orthRowOf(slots, orthToothArch(n)).indexOf(+n) > -1 && orthSlot(slots, n) !== 'gone'; }
/* الافتراض (طلبُ الطبيب 29/12/2026): حاصرةٌ من الثنية إلى الضاحك الثاني · طوقٌ على الرحى الأولى · الرحى الثانية والثالثة بلا شيء
   (الثانية لا يُركَّب عليها شيء بأغلب الحالات — يضيفها الطبيب بضغطةٍ حين يلزم). السلكُ يقف عند طوق الرحى الأولى. */
/* ج0 (30/12/2026) — موضعُ السن كما يرسمه المخطط الرئيسي: 'gone' مقلوعٌ (قلعٌ منجز) أو غيرُ بازغ ⇒ لا يحمل شيئاً ولا يُضغط ·
   'site' زرعةٌ أو دميةُ جسر ⇒ بلا حاصرةٍ افتراضاً ويضيفها الطبيب بضغطة · '' سنٌّ قائم. الخريطةُ {رقم: حال} تمرَّر للدوالّ النقيّة (بلا خريطة ⇒ كل الأسنان قائمة). */
function orthSlot(slots, n) { var v = slots ? slots[String(n)] : null; return (v === 'gone' || v === 'site') ? v : ''; }
/* الرحى الثانية تأخذ الطوق حين لا تحمله الأولى (مقلوعة · غير بازغة · زرعة · دمية) */
function orthBrDefault(n, slots) {
  var p = +n % 10;
  if (+n >= 51) return 'none';   /* ج6: السنُّ اللبني بلا حاصرة تلقائياً */
  if (orthSlot(slots, n) || p >= 8) return 'none';
  if (p === 7) return orthSlot(slots, +n - 1) ? 'band' : 'none';
  return p === 6 ? 'band' : 'bracket';
}
function orthBrState(map, n, slots) {
  if (!orthPartStands(slots, n)) return 'none';   /* مفقودٌ (ج0) أو سنٌّ لا يعرضه المخطط (ج6: الدائمُ الذي لم يبزغ مكان اللبني، واللبنيُّ بتسنينٍ دائم) */
  var v = map && typeof map === 'object' ? map[String(n)] : null; return (v && ORTH_BR[v]) ? v : orthBrDefault(n, slots);
}
function orthBrNext(state) { var i = ORTH_BR_ORDER.indexOf(state); return ORTH_BR_ORDER[(i + 1) % ORTH_BR_ORDER.length]; }
/* ما يُكتب بالقاعدة: السنُّ الصحيح بحالةٍ معروفة تخالف افتراضَه — لا غير (مرآةُ _ortho_brackets_ok) */
function orthBrClean(map, slots) {
  var out = {};
  if (!map || typeof map !== 'object') return out;
  orthRowOf(slots, 'U').concat(orthRowOf(slots, 'L')).forEach(function (n) {   /* ج6: أسنانُ المخطط الظاهرة — دائمةً ولبنية */
    var v = map[String(n)];
    if (!orthPartStands(slots, n)) return;   /* ج0: السنُّ المفقود لا يُكتب له شيء */
    if (v && ORTH_BR[v] && v !== orthBrDefault(n, slots)) out[String(n)] = v;
  });
  return out;
}
/* عدُّ الحالات بالفكوك المعالجة ('U' · 'L') + أرقامُ الأسنان الساقطة حاصرتُها · ج0: السنُّ المفقود يُعدّ وحده (gone) لا مع «بلا حاصرة» */
function orthBrCount(map, arches, slots) {
  var out = { bracket: 0, band: 0, off: 0, none: 0, gone: 0, offTeeth: [] };
  orthRowOf(slots, 'U').concat(orthRowOf(slots, 'L')).forEach(function (n) {   /* ج6: أسنانُ المخطط الظاهرة */
    if ((arches || ['U', 'L']).indexOf(orthToothArch(n)) < 0) return;
    if (orthSlot(slots, n) === 'gone') { out.gone += 1; return; }
    var st = orthBrState(map, n, slots); out[st] += 1; if (st === 'off') out.offTeeth.push(n);
  });
  return out;
}
/* نهايتا المطاط للرسم: السنّان المكتوبان إن وُجدا، وإلا المعتادُ لنوعه وجانبه. نوعٌ بلا مسارٍ معتاد ⇒ لا يُرسم (يبقى بالقائمة) */
var ORTH_EL_PATH = {
  class2:   { right: [[13, 46]], left: [[23, 36]] },
  class3:   { right: [[43, 16]], left: [[33, 26]] },
  cross:    { right: [[16, 46]], left: [[26, 36]] },
  vertical: { right: [[13, 43]], left: [[23, 33]], anterior: [[12, 42], [22, 32]] },
  triangle: { right: [[13, 43], [13, 44]], left: [[23, 33], [23, 34]] },
  box:      { right: [[13, 43], [14, 44]], left: [[23, 33], [24, 34]], anterior: [[12, 42], [22, 32]] },
  midline:  { right: [[13, 33]], left: [[23, 43]], anterior: [[13, 33]] }
};
/* ج0: نهايةٌ على سنٍّ مفقود تنتقل وحشياً إلى أقرب سنٍّ موجود بالربع نفسه (حتى الرحى الثانية) — لا سنَّ ⇒ null */
function orthElasticShift(n, slots) {
  for (var t = +n; (t % 10) <= 7; t++) if (orthSlot(slots, t) !== 'gone') return t;
  return null;
}
function orthElasticEnds(e, slots) {
  if (!e) return [];
  /* سنّان كتبهما الطبيب: يُرسمان كما هما — ومفقودٌ منهما ⇒ لا يُرسم (يبقى بالقائمة) */
  if (orthToothOk(e.from) && orthToothOk(e.to) && +e.from !== +e.to) return (orthSlot(slots, e.from) === 'gone' || orthSlot(slots, e.to) === 'gone') ? [] : [[+e.from, +e.to]];
  var p = ORTH_EL_PATH[e.kind]; if (!p) return [];
  var raw = e.side === 'both' ? (p.right || []).concat(p.left || []) : (p[e.side] || []), seen = {}, out = [];
  raw.forEach(function (q) {
    var a = orthElasticShift(q[0], slots), b = orthElasticShift(q[1], slots);
    if (a == null || b == null || seen[a + '-' + b]) return;
    seen[a + '-' + b] = 1; out.push([a, b]);
  });
  return out;
}

/* ── ج4 (M249): صورُ التقويم بالمراحل ─────────────────────────────────────── */
var ORTH_PH_STAGE = { before: 'قبل العلاج', during: 'أثناء العلاج', end: 'نهاية العلاج', retention: 'مرحلة التثبيت' };
var ORTH_PH_STAGES = ['before', 'during', 'end', 'retention'];
var ORTH_PH_VIEW = { face_front: 'وجه أمامي', face_smile: 'وجه مع ابتسامة', face_profile: 'وجه جانبي', intra_front: 'داخل الفم — أمامي', intra_right: 'داخل الفم — يمين',
  intra_left: 'داخل الفم — يسار', occlusal_u: 'إطباقي علوي', occlusal_l: 'إطباقي سفلي', other: 'لقطة أخرى' };
var ORTH_PH_VIEWS = ['face_front', 'face_smile', 'face_profile', 'intra_front', 'intra_right', 'intra_left', 'occlusal_u', 'occlusal_l', 'other'];
var ORTH_PH_BATCH = 12;
/* المرحلةُ المقترحة لصورةٍ جديدة من حالة الملف */
function orthPhStageFor(c) {
  var st = c && c.status;
  return st === 'assessment' ? 'before' : (st === 'retention' ? 'retention' : (st === 'finished' ? 'end' : 'during'));
}
/* صورُ ملفٍّ بعينه (موسومةٌ بمرحلةٍ معروفة) — الأقدمُ أولاً */
function orthPhotosOf(caseId, list) {
  return (list || []).filter(function (f) { return f && f.ortho_case_id === caseId && ORTH_PH_STAGE[f.ortho_stage]; }).sort(function (a, b) {
    var x = String(a.created_at || ''), y = String(b.created_at || ''); return x < y ? -1 : (x > y ? 1 : 0);
  });
}
function orthPhotosByStage(list) {
  var out = {}; ORTH_PH_STAGES.forEach(function (k) { out[k] = []; });
  (list || []).forEach(function (f) { if (out[f.ortho_stage]) out[f.ortho_stage].push(f); });
  return out;
}
function orthPhView(f) { return (f && ORTH_PH_VIEW[f.ortho_view]) ? f.ortho_view : 'other'; }
/* أزواجُ المقارنة بين مرحلتين: لكل لقطةٍ (عدا «أخرى») أحدثُ صورةٍ لها بكلٍّ منهما، حين توجد بالاثنتين */
function orthPhotoPairs(list, a, b) {
  if (!ORTH_PH_STAGE[a] || !ORTH_PH_STAGE[b] || a === b) return [];
  var by = orthPhotosByStage(list), out = [];
  var last = function (stage, view) { var hit = null; by[stage].forEach(function (f) { if (orthPhView(f) === view) hit = f; }); return hit; };
  ORTH_PH_VIEWS.forEach(function (v) {
    if (v === 'other') return;
    var x = last(a, v), y = last(b, v);
    if (x && y) out.push({ view: v, a: x, b: y });
  });
  return out;
}
/* المرحلتان الافتراضيتان للمقارنة: أولُ مرحلةٍ فيها صور وآخرُ مرحلةٍ فيها صور (null إن لم توجد مرحلتان) */
function orthCmpDefault(list) {
  var by = orthPhotosByStage(list), have = ORTH_PH_STAGES.filter(function (k) { return by[k].length > 0; });
  return have.length >= 2 ? [have[0], have[have.length - 1]] : null;
}

/* ── ج5 (M250): الخطةُ التقويمية والجراحية ─────────────────────────────────── */
var ORTH_PLAN_TYPE = { nonextraction: 'علاج بلا قلع', extraction: 'علاج مع قلع', camouflage: 'تمويه تقويمي', growth: 'تعديل نمو', surgical: 'تقويم جراحي' };
var ORTH_ANCH = { min: 'دعم أصغري', mod: 'دعم متوسط', max: 'دعم أعظمي' };
var ORTH_SURG_PROC = { lefort1: 'لوفور I للفك العلوي', bsso: 'شطر سهمي للفك السفلي (BSSO)', genioplasty: 'تجميل الذقن', sarpe: 'توسيع جراحي للفك العلوي (SARPE)', segmental: 'قطع عظمي قطعي', other: 'إجراء جراحي آخر' };
var ORTH_SURG_KEYS = ['lefort1', 'bsso', 'genioplasty', 'sarpe', 'segmental', 'other'];
var ORTH_SURG_STAGE = { pre: 'تحضير تقويمي قبل الجراحة', ready: 'جاهز للجراحة', done: 'أُجريت الجراحة', post: 'تقويم بعد الجراحة' };
var ORTH_PLAN_TEXT = { plan_goals: 1000, plan_mechanics: 1500, plan_retention: 300, plan_notes: 1000 };
var ORTH_SURG_TEXT = { surg_moves: 600, surg_surgeon: 120, surg_notes: 1000 };
var ORTH_EXTRACT_MAX = 12;
/* «14, 24 ٣٤ 44» ⇒ { teeth: [14, 24, 34, 44] } — دائمٌ (11–48) أو لبني (51–85)، بلا تكرار، مرتّبة */
function orthTeethParse(raw) {
  var ar = '٠١٢٣٤٥٦٧٨٩', txt = String(raw == null ? '' : raw).replace(/[٠-٩]/g, function (d) { return String(ar.indexOf(d)); }).trim();
  if (!txt) return { teeth: [] };
  var parts = txt.split(/[\s,،;·\-\/]+/).filter(Boolean), out = [], bad = false;
  parts.forEach(function (x) {
    if (!/^([1-4][1-8]|[5-8][1-5])$/.test(x)) { bad = true; return; }
    if (out.indexOf(+x) < 0) out.push(+x);
  });
  if (bad) return { error: 'tooth' };
  if (out.length > ORTH_EXTRACT_MAX) return { error: 'tooth_many' };
  out.sort(function (a, b) { return a - b; });
  return { teeth: out };
}
/* نموذجُ الخطة (كائنٌ خام) ⇒ { row } أو { error } — مرآةُ قيود الهجرة 250 */
function orthPlanClean(f) {
  f = f || {};
  var row = { plan_type: ORTH_PLAN_TYPE[f.plan_type] ? f.plan_type : null, plan_anchorage: ORTH_ANCH[f.plan_anchorage] ? f.plan_anchorage : null }, bad = null;
  var t = orthTeethParse(f.plan_extract);
  if (t.error) return { error: t.error };
  row.plan_extract = t.teeth;
  Object.keys(ORTH_PLAN_TEXT).forEach(function (k) {
    var v = String(f[k] == null ? '' : f[k]).trim();
    if (v.length > ORTH_PLAN_TEXT[k]) bad = bad || 'long';
    row[k] = v || null;
  });
  if (bad) return { error: bad };
  return { row: row };
}
/* نموذجُ الخطة الجراحية ⇒ { row } أو { error }. بلا جراحةٍ تُمسح حقولُها كلُّها. جراحةٌ «أُجريت» تحتاج تاريخَها، وليس في المستقبل */
function orthSurgClean(f, today) {
  f = f || {};
  var empty = { surg_needed: false, surg_procedures: [], surg_moves: null, surg_surgeon: null, surg_date: null, surg_stage: null, surg_notes: null };
  if (!f.surg_needed) return { row: empty };
  var row = { surg_needed: true, surg_procedures: ORTH_SURG_KEYS.filter(function (k) { return (f.surg_procedures || []).indexOf(k) > -1; }) }, bad = null;
  Object.keys(ORTH_SURG_TEXT).forEach(function (k) {
    var v = String(f[k] == null ? '' : f[k]).trim();
    if (v.length > ORTH_SURG_TEXT[k]) bad = bad || 'long';
    row[k] = v || null;
  });
  if (bad) return { error: bad };
  var d = orthYmd(f.surg_date);
  if (d && !/^\d{4}-\d{2}-\d{2}$/.test(d)) return { error: 'date' };
  row.surg_date = d || null;
  row.surg_stage = ORTH_SURG_STAGE[f.surg_stage] ? f.surg_stage : null;
  if (row.surg_stage === 'done' || row.surg_stage === 'post') {
    if (!row.surg_date) return { error: 'date_required' };
    if (today && row.surg_date > orthYmd(today)) return { error: 'future' };
  }
  return { row: row };
}
function orthPlanHas(c) {
  return !!(c && (c.plan_type || c.plan_anchorage || (Array.isArray(c.plan_extract) && c.plan_extract.length) || c.plan_goals || c.plan_mechanics || c.plan_retention || c.plan_notes));
}

/* ── ج6: الجهازُ على المخطط الرئيسي — النقيّ ─────────────────────────────── */
/* الجهازُ الذي يرسمه الملفُّ لفكّ: 'fixed' (حاصرات وسلك — من الوجه أو لسانياً) · 'removable' (عائلةُ «بلا سلك»: متحرك · وظيفي · موسّع · شفاف — تُرسم بمكوّناتها) · null (الفكُّ غيرُ معالج) */
function orthFileAppliance(c, arch) {
  if (!c || c.status !== 'active') return undefined;
  if (orthArchKeys(c).indexOf(arch) < 0) return null;
  c = orthArchCase(c, arch);   /* ج4: جهازُ هذا الفك */
  /* ج2: الشفافُ والموسّع يُرسمان بمكوّناتهما (أتاشمنت · أطواقٌ وبرغي) — عائلةُ «بلا سلك ولا حاصرات» مع المتحرك والوظيفي */
  return orthHasBrackets(c) ? 'fixed' : 'removable';
}
/* ── ج1 (31/12/2026 · M308): مكوّناتُ الجهاز المتحرك ──────────────────────────────
   على السن: ضمّةٌ أو نابض (واحدٌ لكل سن) · على الجهاز: قوسٌ شفوي لكل فك · برغي توسيع · مستوى عضّ.
   المخزَّن (ortho_cases.components): {} = الجهازُ التلقائي · بعد التعديل الحالةُ كاملةً { kind, teeth, extras } — لا «ما خالف الافتراض»،
   فتغييرُ الافتراض لاحقاً لا يبدّل جهازاً محفوظاً. kind غيرُ نوع الملف ⇒ تُهمَل الحالة. */
var ORTH_PART = { adams: 'ضمّة آدمز', ball: 'ضمّة كروية', cclasp: 'ضمّة C', spring: 'نابض', band: 'طوق', att: 'أتاشمنت' };
var ORTH_PART_ORDER = ['adams', 'ball', 'cclasp', 'spring', 'band', 'att'];
var ORTH_PART_X = { bow_u: 'قوس شفوي علوي', bow_l: 'قوس شفوي سفلي', screw_u: 'برغي توسيع علوي', screw_l: 'برغي توسيع سفلي', bite_ant: 'مستوى عضّ أمامي', bite_post: 'رفع عضّة خلفي', blocks: 'بلوكات العضّ' };
var ORTH_PART_X_ORDER = ['bow_u', 'bow_l', 'screw_u', 'screw_l', 'bite_ant', 'bite_post', 'blocks'];
var ORTH_PART_X_ARCH = { bow_u: 'U', bow_l: 'L', screw_u: 'U', screw_l: 'L' };   /* ما بلا فكٍّ (مستوى العضّ · البلوكات) يتبع الجهاز */
/* ج2 (31/12/2026): لكل نوع جهازٍ مكوّناتُ سنّه وإضافاتُه — ما ليس بقائمته لا يُعرض ولا يُحفظ له */
var ORTH_PART_KIND = {
  removable:  { tools: ['adams', 'ball', 'cclasp', 'spring'], extras: ['bow_u', 'bow_l', 'screw_u', 'screw_l', 'bite_ant', 'bite_post'] },
  functional: { tools: ['adams', 'ball', 'cclasp', 'spring'], extras: ['bow_u', 'bow_l', 'screw_u', 'screw_l', 'bite_ant', 'bite_post', 'blocks'] },
  expander:   { tools: ['band'], extras: ['screw_u', 'screw_l'] },
  aligners:   { tools: ['att'], extras: [] }
};
/* نوعُ الجهاز الذي تُرسم له مكوّنات: المتحرك (ج1) · الوظيفي · الموسّع · الشفاف (ج2) — الثابتُ بأنواعه بخريطة الحاصرات */
function orthPartSpec(kind) { return Object.prototype.hasOwnProperty.call(ORTH_PART_KIND, String(kind)) ? ORTH_PART_KIND[kind] : null; }   /* مفتاحٌ من القائمة نفسها لا من سلسلة الكائن */
function orthPartKind(c) { return (c && orthPartSpec(c.appliance)) ? c.appliance : ''; }
function orthPartTools(kind) { var sp = orthPartSpec(kind); return sp ? sp.tools : []; }
function orthPartExtras(kind, arches) {
  var ar = arches || ['U', 'L'], sp = orthPartSpec(kind);
  return sp ? sp.extras.filter(function (k) { return !ORTH_PART_X_ARCH[k] || ar.indexOf(ORTH_PART_X_ARCH[k]) > -1; }) : [];
}
/* التلقائي — المتحرك: قوسٌ شفوي لكل فكٍّ معالج + ضمّةُ آدمز على الرحى الأولى (مفقودة ⇒ الثانية إن وُجدت)
   · الوظيفي: كالمتحرك بقوسٍ علوي وحده + بلوكات العضّ · الموسّع: طوقٌ على الرحى الأولى (لا تحمله ⇒ الثانية) + برغي لكل فكٍّ معالج · الشفاف: بلا أتاشمنت */
function orthPartDefault(kind, arches, slots) {
  var out = { kind: kind || '', teeth: {}, extras: [] }, ar = arches || ['U', 'L'];
  if (!orthPartSpec(kind) || kind === 'aligners') return out;
  ar.forEach(function (a) {
    (a === 'L' ? [46, 36] : [16, 26]).forEach(function (n) {
      /* الرحى الأولى، وإلا الثانية، وإلا — ج5 — الرحى اللبنية الثانية (تسنينٌ لبني أو رحى دائمة لم تبزغ). الطوقُ لا يُلبَّس زرعةً ولا دمية */
      var t = null;
      [n, n + 1, n + 39].forEach(function (k) {
        if (t || !orthPartStands(slots, k) || (kind === 'expander' && orthSlot(slots, k))) return;
        t = k;
      });
      if (t) out.teeth[String(t)] = kind === 'expander' ? 'band' : 'adams';
    });
  });
  var want = kind === 'expander' ? ['screw_u', 'screw_l'] : (kind === 'functional' ? ['bow_u', 'blocks'] : ['bow_u', 'bow_l']);
  out.extras = orthPartExtras(kind, ar).filter(function (k) { return want.indexOf(k) > -1; });
  return out;
}
/* تنظيف: أسنانٌ ظاهرة بالمخطط (دائمة، ولبنية بالتسنين المختلط/اللبني — ج5) بالفكوك المعالجة غيرُ مفقودة بمكوّنٍ من مكوّنات نوع الجهاز · إضافاتُ النوع لفكٍّ معالج بترتيبٍ ثابت بلا تكرار */
function orthPartClean(raw, kind, arches, slots) {
  var out = { kind: kind || '', teeth: {}, extras: [] }, ar = arches || ['U', 'L'], tools = orthPartTools(kind);   /* ج2: مكوّناتُ نوع الجهاز وحدها */
  var t = (raw && typeof raw === 'object' && raw.teeth && typeof raw.teeth === 'object') ? raw.teeth : {}, x = (raw && typeof raw === 'object' && Array.isArray(raw.extras)) ? raw.extras : [];
  orthRowOf(slots, 'U').concat(orthRowOf(slots, 'L')).forEach(function (n) {
    var v = t[String(n)];
    if (v && tools.indexOf(v) > -1 && ar.indexOf(orthToothArch(n)) > -1 && orthPartStands(slots, n)) out.teeth[String(n)] = v;
  });
  out.extras = orthPartExtras(kind, ar).filter(function (k) { return x.indexOf(k) > -1; });
  return out;
}
function orthPartSame(a, b) {
  var ka = Object.keys((a && a.teeth) || {}).sort(), kb = Object.keys((b && b.teeth) || {}).sort();
  if (ka.join(',') !== kb.join(',') || ((a && a.extras) || []).join(',') !== ((b && b.extras) || []).join(',')) return false;
  return ka.every(function (k) { return a.teeth[k] === b.teeth[k]; });
}
/* الحالةُ المعروضة لملف: المحفوظُ إن كان لنوع الجهاز نفسه (custom) وإلا التلقائي */
function orthPartState(c, slots) {
  var kind = orthPartKind(c), arches = orthArchKeys(c), st = c ? c.components : null, out;
  if (kind && st && typeof st === 'object' && st.kind === kind) { out = orthPartClean(st, kind, arches, slots); out.custom = true; return out; }
  out = orthPartDefault(kind, arches, slots); out.custom = false; return out;
}
/* ج4: مجموعاتُ المكوّنات بالملف — واحدةٌ لجهازٍ بلا سلك على الملف كلِّه، أو واحدةٌ لكل فكٍّ يحمل جهازاً بلا سلك حين يختلف الجهازان.
   { col: عمودُها ('components' | 'components_l') · kind · arches · view: نظرةُ فكّها } */
function orthPartGroups(c) {
  return orthArchCases(c).filter(function (v) { return !!orthPartKind(v); }).map(function (v) { return { col: v.__col || 'components', kind: orthPartKind(v), arches: orthArchKeys(v), view: v }; });
}
function orthPartGroup(c, col) { var g = orthPartGroups(c), i; for (i = 0; i < g.length; i++) if (g[i].col === col) return g[i]; return null; }
/* مراجعة ج5 (2/1/2027): المسودةُ كما ستُحفظ — ما يُرسم ويُذكر بالمفتاح أثناء التعديل هو المنظَّف نفسه الذي يكتبه الحفظ.
   سنٌّ قُلع أو بدّل المخططُ موضعَه (لبنيٌّ صار دائماً) والتعديلُ مفتوح لا يبقى عليه مكوّنٌ مرسوم ثم يختفي عند الحفظ. */
function orthPartDraftView(draft, g, slots) { return orthPartClean(draft, g.kind, g.arches, slots); }
/* ما يُكتب: الحالةُ المنظَّفة — وإن طابقت التلقائي فـ{} (يبقى الملفُّ تابعاً للتلقائي) */
function orthPartPayload(draft, kind, arches, slots) {
  var st = orthPartClean(draft, kind, arches, slots);
  return orthPartSame(st, orthPartDefault(kind, arches, slots)) ? {} : st;
}
function orthPartToggle(draft, n, tool) {
  if (!draft || orthPartTools(draft.kind).indexOf(tool) < 0 || !orthPartToothOk(n)) return draft;
  if (draft.teeth[String(n)] === tool) delete draft.teeth[String(n)]; else draft.teeth[String(n)] = tool;
  return draft;
}
function orthPartToggleX(draft, k) {
  if (!draft || !orthPartSpec(draft.kind) || orthPartSpec(draft.kind).extras.indexOf(k) < 0) return draft;
  var i = draft.extras.indexOf(k);
  if (i > -1) draft.extras.splice(i, 1); else draft.extras = ORTH_PART_X_ORDER.filter(function (q) { return q === k || draft.extras.indexOf(q) > -1; });
  return draft;
}
/* أسنانُ كل مكوّن بترتيب صفّ الفك: { adams: [16, 26], … } */
function orthPartTeeth(st) {
  var out = {};
  ORTH_PART_ORDER.forEach(function (k) { out[k] = []; });
  /* بترتيب صفّ الفك: السنُّ اللبني بموضع نظيره الدائم (ج5) */
  var pos = function (n) { var p = orthPerm(n), i = ORTH_ROW_U.indexOf(p); return i > -1 ? i : 16 + ORTH_ROW_L.indexOf(p); };
  Object.keys((st && st.teeth) || {}).filter(orthPartToothOk).map(Number).sort(function (a, b) { return pos(a) - pos(b); }).forEach(function (n) { var v = st.teeth[String(n)]; if (v && out[v]) out[v].push(n); });
  return out;
}
/* فكُّ مستوى العضّ: العلوي إن عولج وإلا السفلي */
function orthPartBiteArch(arches) { return (arches || ['U', 'L']).indexOf('U') > -1 ? 'U' : 'L'; }
/* حدّا السلك على فكٍّ: أولُ وآخرُ سنٍّ ظاهرٍ عليه حاصرة/طوق/حاصرةٌ ساقطة — null إن لم يبقَ سنٌّ.
   الحدّان موضعان بصفّ الدائم (0–15): السنُّ اللبني بموضع نظيره (ج6)، فيُقارَن بهما أيُّ سنٍّ دائماً كان أو لبنياً. */
function orthWireSpan(map, arch, slots) {
  var perm = arch === 'L' ? ORTH_ROW_L : ORTH_ROW_U, lo = -1, hi = -1;
  orthRowOf(slots, arch).forEach(function (n) {
    var i = perm.indexOf(orthPerm(n));
    if (i > -1 && orthBrState(map, n, slots) !== 'none') { if (lo < 0 || i < lo) lo = i; if (i > hi) hi = i; }
  });
  return lo < 0 ? null : [lo, hi];
}
/* أزواجُ نهايات المطاط الحالي المرسومة (بلا تكرار) */
function orthElasticPairs(els, slots) {
  var seen = {}, out = [];
  (els || []).forEach(function (e) {
    orthElasticEnds(e, slots).forEach(function (p) {
      var k = Math.min(p[0], p[1]) + '-' + Math.max(p[0], p[1]);
      if (!seen[k]) { seen[k] = 1; out.push([p[0], p[1]]); }
    });
  });
  return out;
}

/* ── (٢) الحالة والتحميل ─────────────────────────────────────────────────── */
var _orthVisits = [], _orthVisitsMissing = false, _orthVisitEditId = null, _orthElRows = [], _orthElMode = 'keep';
var _orthPlanMode = 'plan';   /* ج5: ما تعرضه نافذةُ الخطة ('plan' · 'surg') */
var _orthPhotos = [], _orthPhotosMissing = false, _orthPhUrls = {}, _orthPhAsked = {}, _orthCmp = null, _orthPhBusy = false;   /* ج4 */
var _orthBrDraft = null, _orthBrDraftId = null;   /* ج3: مسودةُ تعديل الحاصرات (لا تُكتب قبل «حفظ») وملفُّها */
var _orthQv = null;   /* ج3 (31/12/2026): مسودةُ الزيارة السريعة (لا تُكتب قبل «حفظ الزيارة») — لملفِّها وحده */
var _orthPartDraft = null, _orthPartDraftId = null, _orthPartTool = 'adams';   /* ج1 (M308): مسودةُ مكوّنات الجهاز المتحرك وملفُّها والمكوّنُ المختار */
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
      window.sb.from('ortho_visits').select('*').eq('patient_id', patientId).order('visit_date', { ascending: false }).order('created_at', { ascending: false }),
      window.sb.from('patient_documents').select('*,ortho_case_id,ortho_stage,ortho_view').eq('patient_id', patientId).eq('category', 'clinical_photo').order('created_at', { ascending: true })
    ]);
    var r = both[0], rv = both[1], rp = both[2];
    /* الصور (ج4): أعمدتُها غائبة ⇒ التبويبُ يقول ذلك · قراءتُها فشلت ⇒ تبقى القائمةُ السابقة (الملفُّ وزياراتُه لا يسقطان بسببها) */
    if (rp && !rp.error && Array.isArray(rp.data)) { _orthPhotos = rp.data.filter(function (f) { return f && f.ortho_case_id; }); _orthPhotosMissing = false; }
    else { _orthPhotosMissing = !!(rp && rp.error && orthIsMissingTable(rp.error)); if (!_orthPhotosMissing) console.warn('ortho photos load failed:', rp && rp.error); }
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
  orthChartRefresh();
}
function orthChartRefresh() { if (typeof renderTeeth === 'function') { try { renderTeeth(); } catch (e) { console.warn('ortho chart refresh failed:', e); } } }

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
  _orthSub = (name === 'dx' || name === 'ceph' || name === 'visits' || name === 'appliance' || name === 'photos' || name === 'plan' || name === 'surg') ? name : 'summary';
  orthRender();
}
function orthPick(id) { _orthViewId = id || null; _orthSub = 'summary'; _orthBrDraft = null; _orthBrDraftId = null; _orthPartDraft = null; _orthPartDraftId = null; _orthQv = null; _orthCmp = null; orthRender(); }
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
    + orthKv('الجهاز', c.appliance ? orthApplianceParts(c).map(function (p, i, all) { return '<span class="orth-app-part">' + (p.arch ? '<span class="orth-sub">' + (p.arch === 'L' ? 'سفلي' : 'علوي') + '</span> ' : '') + '<span>' + orthEsc(ORTH_APPLIANCE[p.key] || p.key) + '</span>'
        + (p.note ? ' <span class="orth-sub orth-app-note" data-i18n-skip>' + orthEsc(p.note) + '</span>' : '') + (i < all.length - 1 ? ' <span class="orth-sub" aria-hidden="true" data-i18n-skip>·</span>' : '') + '</span>'; }).join(' ') : orthTxt(c.appliance_note))
      /* M311: تفاصيلُ كل جهازٍ بجانبه — وكلُّ جهازٍ قطعةٌ واحدة (والفاصلةُ بآخر الأولى) فينكسر السطرُ بين الجهازين لا وسطَ التفاصيل ولا تبقى نقطةٌ وحدها بسطر */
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
    + '</div>' + orthFollowBoxHtml(c) + orthCostBoxHtml(c) + '</div>';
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
  if (_orthBrDraft && (!c || c.id !== _orthBrDraftId)) { _orthBrDraft = null; _orthBrDraftId = null; }   /* المسودةُ لملفِّها وحده */
  if (_orthPartDraft && (!c || c.id !== _orthPartDraftId || !orthPartGroup(c, _orthPartDraft.col) || orthPartGroup(c, _orthPartDraft.col).kind !== _orthPartDraft.kind)) { _orthPartDraft = null; _orthPartDraftId = null; }   /* ج1: ولنوع جهازه وحده · ج4: ولمجموعة فكّه */
  if (_orthQv && (!c || c.id !== _orthQv.caseId || !orthIsOpen(c) || _orthVisitsMissing)) _orthQv = null;   /* ج3: الزيارةُ السريعة لملفِّها المفتوح وحده */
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
      + '<button type="button" class="hist-btn" onclick="orthPrint()">🖨 طباعة الملف</button>'
      + (orthOpenCase(_orthCases) ? '' : '<button type="button" class="hist-btn orth-new" onclick="orthCaseOpen(\'new\')">＋ ملف جديد</button>')
      + '<button type="button" class="hist-btn exit" title="حذف الملف" aria-label="حذف الملف" onclick="orthCaseDelete()">🗑</button>';
  }
  if (_orthSub === 'ceph') {
    body.innerHTML = '<div id="orthCephSlot" class="empty"><div class="empty-icon">📐</div><div>تحليل السيفالومتريك</div></div>';
    if (window.SyCeph && window.SyCeph.renderSlot) window.SyCeph.renderSlot(document.getElementById('orthCephSlot'), c);   /* M251 (ج3): صورُ السيفالومتريك وتحليلاتُها — ceph.js */
    return;
  }
  if (_orthSub === 'photos') orthPhEnsureUrls(c);
  /* ج3: إعادةُ رسم تبويب الجهاز لا تعيد مخطّطه لأوّله — على الجوال يبقى السنُّ المضغوط تحت الإصبع (تعديلُ الحاصرات · مكوّناتُ الجهاز · الزيارةُ السريعة) */
  var sc0 = _orthSub === 'appliance' ? body.querySelector('.orth-app-scroll') : null, keepX = sc0 ? sc0.scrollLeft : null;
  body.innerHTML = (_orthSub === 'dx' ? orthDxHtml(c) : (_orthSub === 'visits' ? orthVisitsHtml(c) : (_orthSub === 'appliance' ? orthApplianceHtml(c) : (_orthSub === 'photos' ? orthPhotosHtml(c) : (_orthSub === 'plan' ? orthPlanHtml(c) : (_orthSub === 'surg' ? orthSurgHtml(c) : orthSummaryHtml(c))))))) + orthHistoryHtml(c);
  if (keepX != null) { var sc1 = body.querySelector('.orth-app-scroll'); if (sc1) sc1.scrollLeft = keepX; }
}
/* شريحةُ الملف فوق المخطط (مع شرائح السلك) — اختصارٌ إلى التبويب، ولا تظهر بالعرض التاريخي */
function orthBannerChip() {
  if (window.__historyMode) return '';
  var c = orthOpenCase(_orthCases);
  if (!c) return '';
  return orthBannerFileChip(c) + orthBannerApplianceChips(c);
}
/* ج6: سلكُ كل فكٍّ والمطاطُ الحاليّان بجانب شريحة الملف (الملفُّ الفعّال وحده) */
function orthBannerApplianceChips(c) {
  if (!c || c.status !== 'active' || _orthVisitsMissing) return '';
  var vs = orthVisitsOf(c.id, _orthVisits), h = '';
  orthArchKeys(c).forEach(function (a) {
    var w = orthCurrentWire(vs, a);
    if (w && orthFileAppliance(c, a) === 'fixed') h += '<span class="ortho-chip orth-chip-wire"><span>' + (a === 'L' ? 'السلك السفلي' : 'السلك العلوي') + '</span> ' + orthWireHtml(w) + '</span>';
  });
  var els = orthCurrentElastics(vs);
  if (els.length) h += '<span class="ortho-chip orth-chip-el">' + els.map(function (e) {
    return '<span>' + orthEsc(ORTH_EL_KIND[e.kind] || ORTH_EL_KIND.other) + '</span>' + (e.from && e.to ? ' <bdi dir="ltr">' + orthEsc(String(e.from)) + '–' + orthEsc(String(e.to)) + '</bdi>' : ' <span>' + orthEsc(ORTH_EL_SIDE[e.side] || '') + '</span>');
  }).join('<span class="orth-chip-sep">·</span>') + '</span>';
  return h;
}
function orthBannerFileChip(c) {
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
  /* ج4 (M310): جهازُ الفك السفلي حين يختلف — الخيارُ الأول «كالفك العلوي» */
  var lEl = document.getElementById('orthCaseApplianceL');
  if (lEl) {
    lEl.innerHTML = '<option value="">كالفك العلوي</option>' + Object.keys(ORTH_APPLIANCE).map(function (k) { return '<option value="' + orthEsc(k) + '">' + orthEsc(ORTH_APPLIANCE[k]) + '</option>'; }).join('');
    lEl.value = (c && orthSplit(c)) ? c.appliance_l : '';
  }
  document.getElementById('orthCaseApplianceNote').value = (c && c.appliance_note) || '';
  var nl = document.getElementById('orthCaseApplianceNoteL');
  if (nl) nl.value = (c && orthSplit(c) && c.appliance_note_l) || '';
  orthCaseSync();
  openModal('orthCaseModal');
}
function orthCaseSync() {
  var st = document.getElementById('orthCaseStatus'), g = document.getElementById('orthCaseStartGroup');
  if (g) g.style.display = (st && st.value === 'active') ? '' : 'none';
  /* ج4: «جهاز الفك السفلي» للفكّين معاً وبعد اختيار جهاز — وإلا يُخفى ويعود «كالفك العلوي» */
  var ar = document.getElementById('orthCaseArches'), ap = document.getElementById('orthCaseAppliance'), lg = document.getElementById('orthCaseApplianceLGroup'), l = document.getElementById('orthCaseApplianceL');
  if (lg && l) {
    var show = !!(ar && ar.value === 'both' && ap && ap.value);
    lg.style.display = show ? '' : 'none';
    if (!show || l.value === ap.value) l.value = '';
    var ng = document.getElementById('orthCaseApplianceNoteLGroup');   /* M311: تفاصيلُ الجهاز السفلي تظهر بعد اختياره */
    if (ng) ng.style.display = l.value ? '' : 'none';
  }
}
/* ج4: جهازُ الفك السفلي كما يُكتب — null إلا للفكّين معاً بجهازٍ معروف يختلف عن جهاز الملف */
function orthApplianceLClean(arches, appliance, lower) {
  lower = lower ? String(lower) : '';
  return (arches === 'both' && appliance && lower && Object.prototype.hasOwnProperty.call(ORTH_APPLIANCE, lower) && lower !== appliance) ? lower : null;
}
/* M311: تفاصيلُ جهاز الفك السفلي كما تُكتب — null إلا مع جهازٍ سفليٍّ مختلف (ملفٌّ بجهازين) */
function orthNoteLClean(applianceL, note) {
  note = String(note == null ? '' : note).replace(/\s+/g, ' ').trim();
  return (applianceL && note) ? note : null;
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
  var lSel = document.getElementById('orthCaseApplianceL'), nlEl = document.getElementById('orthCaseApplianceNoteL');
  var lower = orthApplianceLClean(arches, appliance, lSel ? lSel.value : ''), noteL = orthNoteLClean(lower, nlEl ? nlEl.value : '');
  if (noteL && noteL.length > ORTH_NOTE_MAX) { showToast('⚠️ النص طويل — اختصره'); return; }
  var row = { est_months: months, arches: arches, appliance: appliance, appliance_l: lower, appliance_note: note || null, appliance_note_l: noteL };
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
    { op: isNew ? 'create' : 'edit', arches: res.data.arches, appliance: res.data.appliance, appliance_l: res.data.appliance_l || null, est_months: res.data.est_months });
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
  if (e.from && e.to) h += ' <bdi class="orth-el-teeth" dir="ltr">' + orthEsc(String(e.from)) + '–' + orthEsc(String(e.to)) + '</bdi>';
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
  orthBrArches(c).forEach(function (a) {   /* فكٌّ بجهازٍ بلا سلك (متحرك · شفاف · موسّع · وظيفي) لا بلاطةَ سلكٍ له */
    var w = orthCurrentWire(vs, a);
    h += '<div class="orth-brief-cell"><div class="orth-brief-k">' + (a === 'L' ? 'السلك السفلي الحالي' : 'السلك العلوي الحالي') + '</div><div class="orth-brief-v">' + (w ? orthWireHtml(w) : '<span class="orth-nil">—</span>') + '</div></div>';
  });
  h += '</div>' + (els.length ? '<div class="orth-els"><span class="orth-k">المطاط الحالي</span> ' + els.map(orthElasticHtml).join(' ') + '</div>' : '') + orthBrAlertHtml(c) + '</div>';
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
  var em = orthVisitElMode(v);
  var els = em === 'stop' ? '<span class="sess-chip tone tone-gray orth-el-stop">إيقاف المطاط</span>' : (em === 'set' ? v.elastics.map(orthElasticHtml).join(' ') : '');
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
    + '<span class="orth-visit-acts">' + orthVisitChargeHtml(v) + '<button type="button" class="hist-btn" title="تعديل الزيارة" aria-label="تعديل الزيارة" onclick="orthVisitOpen(\'' + orthEsc(v.id) + '\')">✏️</button>'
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
  var ta = orthTrackArches(c, vs);
  if (ta.length) h += '<div class="orth-box orth-tracks"><div class="orth-box-title">مسار الأسلاك</div>' + ta.map(function (a) { return orthTrackHtml(vs, a); }).join('') + '</div>';
  /* قائمةٌ واحدة بالتاريخ: زياراتُ الملف + متابعاتُ سجل الجلسات */
  var rows = vs.map(function (v) { return { d: orthYmd(v.visit_date), t: String(v.created_at || ''), html: orthVisitRowHtml(v, vs, c) }; })
    .concat(fus.map(function (s) { return { d: orthYmd(s.date), t: String(s.created_at || ''), html: orthFollowupRowHtml(s) }; }));
  rows.sort(function (a, b) { var x = a.d + '|' + a.t, y = b.d + '|' + b.t; return x < y ? 1 : (x > y ? -1 : 0); });
  if (!rows.length) h += '<div class="empty"><div class="empty-icon">🗓️</div><div>لا زيارات مسجّلة بعد</div><div class="orth-hint">' + (orthBrArches(c).length ? 'سجّل في كل زيارة السلك والمطاط وما تمّ — يظهر مسار الأسلاك تلقائياً.' : 'سجّل في كل زيارة ما تمّ وموعد الزيارة القادمة.') + '</div></div>';   /* جهازٌ بلا سلك: لا وعدَ بمسار أسلاك */
  else h += '<div class="orth-visits">' + rows.map(function (r) { return r.html; }).join('') + '</div>';
  return h;
}

/* ── نافذةُ الزيارة ── */
function orthWireOptions(sel, noOther) {
  var h = '<option value="">— بلا تغيير —</option>';
  ORTH_WIRE_GROUPS.forEach(function (g) {
    h += '<optgroup label="' + orthEsc(g[1]) + '">' + ORTH_WIRES.filter(function (w) { return w.indexOf(g[0] + ' ') === 0; }).map(function (w) {
      return '<option value="' + orthEsc(w) + '"' + (w === sel ? ' selected' : '') + ' data-i18n-skip>' + orthEsc(w) + '</option>';
    }).join('') + '</optgroup>';
  });
  return h + (noOther ? '' : '<option value="__other"' + (sel && ORTH_WIRES.indexOf(sel) < 0 ? ' selected' : '') + '>سلك آخر…</option>');   /* ج3: الزيارةُ السريعة بالمسار القياسي وحده — «سلك آخر» بالنافذة الكاملة */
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
function orthToothOptions(sel, blank, arches) {
  arches = arches && arches.length ? arches : ['U', 'L'];
  var o = function (n) { return '<option value="' + n + '"' + (+sel === n ? ' selected' : '') + ' data-i18n-skip>' + n + '</option>'; };
  var h = '<option value="">' + orthEsc(blank) + '</option>', both = arches.length > 1;
  arches.forEach(function (a) {
    var row = (a === 'L' ? ORTH_ROW_L : ORTH_ROW_U).map(o).join('');
    h += both ? '<optgroup label="' + orthEsc(orthArchLabel(a)) + '">' + row + '</optgroup>' : row;
  });
  /* سنٌّ محفوظٌ من فكٍّ آخر (زيارةٌ قبل تغيير الفكّين) يبقى ظاهراً مختاراً كي لا يُمحى بصمت */
  if (sel != null && sel !== '' && arches.indexOf(orthArchOfTooth(sel)) < 0 && orthArchOfTooth(sel)) h += o(+sel);
  return h;
}
function orthElRowsRender() {
  var box = document.getElementById('orthVisitEls'), arches = orthArchKeys(orthViewed());
  var opts = function (map, v) { return Object.keys(map).map(function (k) { return '<option value="' + k + '"' + (k === v ? ' selected' : '') + '>' + orthEsc(map[k]) + '</option>'; }).join(''); };
  box.innerHTML = _orthElRows.map(function (e, i) {
    return '<div class="orth-el-row" data-el="' + i + '"><select class="orth-el-kind" aria-label="نوع المطاط">' + opts(ORTH_EL_KIND, e.kind) + '</select>'
      + '<select class="orth-el-sidesel" aria-label="موضع المطاط">' + opts(ORTH_EL_SIDE, e.side) + '</select>'
      + '<input type="text" class="orth-el-size" maxlength="30" dir="ltr" placeholder="3/16 4.5oz" aria-label="قياس المطاط" value="' + orthEsc(e.size || '') + '">'
      + '<input type="number" class="orth-el-hours" min="1" max="24" inputmode="numeric" placeholder="ساعة/يوم" aria-label="ساعات الارتداء يومياً" value="' + orthEsc(e.hours == null ? '' : String(e.hours)) + '">'
      + '<select class="orth-el-from" aria-label="المطاط من سن">' + orthToothOptions(e.from, 'من سن', arches) + '</select>'
      + '<select class="orth-el-to" aria-label="المطاط إلى سن">' + orthToothOptions(e.to, 'إلى سن', arches) + '</select>'
      + '<button type="button" class="hist-btn exit orth-el-x" title="إزالة المطاط" aria-label="إزالة المطاط" onclick="orthElRemove(' + i + ')">✕</button></div>';
  }).join('');
  var add = document.getElementById('orthVisitElAdd'); if (add) add.style.display = _orthElRows.length >= ORTH_EL_MAX ? 'none' : '';
}
function orthElRowsRead() {
  return Array.prototype.map.call(document.querySelectorAll('#orthVisitEls .orth-el-row'), function (r, i) {
    return { kind: r.querySelector('.orth-el-kind').value, side: r.querySelector('.orth-el-sidesel').value, size: r.querySelector('.orth-el-size').value, hours: r.querySelector('.orth-el-hours').value,
      from: r.querySelector('.orth-el-from').value || null, to: r.querySelector('.orth-el-to').value || null };
  });
}
function orthElAdd() { _orthElRows = orthElRowsRead(); if (_orthElRows.length >= ORTH_EL_MAX) return; _orthElRows.push({ kind: 'class2', side: 'both', size: '', hours: '' }); orthElRowsRender(); }
function orthElRemove(i) { _orthElRows = orthElRowsRead(); _orthElRows.splice(i, 1); orthElRowsRender(); }
function orthDoneToggle(btn) { if (btn && btn.classList) btn.classList.toggle('on'); }
function orthNextPick(w) { var el = document.getElementById('orthVisitWeeks'); if (el) el.value = String(w); }
/* أطباءُ الزيارة والمختارُ منهم (النافذةُ والزيارةُ السريعة — ج3): طبيبُ الزيارة عند التعديل، وإلا طبيبُ آخر زيارة، وإلا طبيبُ التقويم إن عُرف اختصاصُه
   (قائمةُ الاختصاص في صفحة الأطباء)، وإلا الافتراضيُّ القائم. بلا أطباء ⇒ { show: [], value: null } */
function orthVisitProviders(v, last) {
  var docs = (typeof CLINIC_DOCTORS !== 'undefined' && CLINIC_DOCTORS) ? CLINIC_DOCTORS : [];
  if (!docs.length) return { show: [], value: null };
  var want = v ? v.provider_id : (last ? last.provider_id : null);
  var show = docs.filter(function (d) { return d.is_active !== false || d.id === want; });
  if (!show.length) show = docs;
  if (!want && window.SySpecialty) { var od = window.SySpecialty.orthodontist(show); if (od) want = od.id; }
  return { show: show, value: show.some(function (d) { return d.id === want; }) ? want : ((typeof getDefaultProviderId === 'function') ? getDefaultProviderId(show) : show[0].id) };
}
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
  var pv = orthVisitProviders(v, last);
  if (!pv.show.length) { group.style.display = 'none'; select.innerHTML = ''; }
  else {
    select.innerHTML = pv.show.map(function (d) { return '<option value="' + orthEsc(d.id) + '" data-i18n-skip>' + orthEsc(d.name) + (d.is_owner ? ' ⭐' : '') + '</option>'; }).join('');
    select.value = pv.value;
    group.style.display = '';
  }
  /* السلكُ والمطاط: زيارةٌ جديدة تبدأ بما كان بالفم (السلكُ الحالي ومطاطُ آخر زيارة) — الطبيبُ يغيّر ما تبدّل فقط */
  var arches = orthArchKeys(c);
  /* ج7: الزيارةُ الجديدة فارغة — السلكُ «بلا تغيير» والحاليُّ تلميح · التعديلُ ببيانات زيارته وحدها */
  var prev = vs.filter(function (x) { return !v || x.id !== v.id; });
  ['U', 'L'].forEach(function (a) {
    var has = orthBrArches(c).indexOf(a) > -1 || (v && v[orthWireKey(a)]);   /* ج1: المتحرك والشفاف بلا سلك · ج4: لكل فكٍّ جهازُه */
    document.getElementById('orthVisitWire' + a + 'Group').style.display = has ? '' : 'none';
    orthWireSet(a, v ? (v[orthWireKey(a)] || '') : '');
    var now = orthCurrentWire(prev, a), hint = document.getElementById('orthVisitWire' + a + 'Now');
    if (hint) hint.innerHTML = now ? '<span>الحالي:</span> ' + orthWireHtml(now) : '';
  });
  /* مراجعة ج1: بلا حقلَي السلك (المتحرك · الشفاف) يختفي عنوانُ القسم وصفُّه معهما — لا عنوانَ فوق فراغ */
  var wireRow = document.getElementById('orthVisitWireUGroup').parentElement, wireTitle = wireRow ? wireRow.previousElementSibling : null;
  var anyWire = ['U', 'L'].some(function (a) { return document.getElementById('orthVisitWire' + a + 'Group').style.display !== 'none'; });
  if (wireRow) wireRow.style.display = anyWire ? '' : 'none';
  if (wireTitle && wireTitle.classList.contains('orth-form-title')) wireTitle.style.display = anyWire ? '' : 'none';
  orthPriceReset(v);   /* ج8 */
  _orthElMode = orthVisitElMode(v);
  _orthElRows = (_orthElMode === 'set' ? v.elastics : []).map(function (e) { return { kind: e.kind, side: e.side, size: e.size || '', hours: e.hours == null ? '' : e.hours, from: e.from, to: e.to }; });
  var curEls = orthCurrentElastics(prev), cur = document.getElementById('orthVisitElNow');
  if (cur) cur.innerHTML = curEls.length ? '<span>الحالي:</span> ' + curEls.map(orthElasticHtml).join(' ') : '<span>لا مطاط حالياً</span>';
  orthElModeSync();
  var done = v ? (v.done || []) : [];
  document.getElementById('orthVisitDone').innerHTML = orthDoneKeysFor(c, done).map(function (k) {   /* ج1: ما يناسب جهازَ الملف */
    return '<button type="button" class="fu-step orth-done' + (done.indexOf(k) > -1 ? ' on' : '') + '" data-done="' + k + '" onclick="orthDoneToggle(this)">' + orthEsc(ORTH_DONE[k]) + '</button>';
  }).join('');
  orthFill('orthVisitHygiene', ORTH_VHYG, v ? v.hygiene : '', true);
  orthFill('orthVisitCoop', ORTH_COOP, v ? v.cooperation : '', true);
  document.getElementById('orthVisitWeeks').value = v && v.next_weeks ? String(v.next_weeks) : '';
  document.getElementById('orthVisitPlan').value = v ? (v.next_plan || '') : '';
  document.getElementById('orthVisitNotes').value = v ? (v.notes || '') : '';
  openModal('orthVisitModal');
}
var orthVisitSave = (typeof ppGuarded === 'function') ? ppGuarded('orthVisitSave', _orthVisitSave_inner, 'جارٍ الحفظ…') : _orthVisitSave_inner;
/* فحصُ نموذج الزيارة قبل الكتابة (النافذةُ والزيارةُ السريعة — ج3): ينظّف ويتحقّق ويعرض سببَ الرفض ⇒ الصفُّ أو null */
function orthVisitCheck(c, editing, f) {
  var out = orthVisitClean(f, orthToday());
  if (!out.error && !orthElTeethOk(out.row.elastics, orthArchKeys(c), editing && Array.isArray(editing.elastics) ? editing.elastics : (f.elastics_keep || []))) out = { error: 'elastic_arch' };
  if (out.error) {
    showToast({ date_required: '⚠️ اختر تاريخ الزيارة', future: '⚠️ تاريخ الزيارة في المستقبل — سجّلها يوم إجرائها', wire_long: '⚠️ اسم السلك طويل — اختصره', elastic: '⚠️ سطر مطاط غير مكتمل — راجع القياس وساعات الارتداء (1–24)',
      elastic_many: '⚠️ ستة أسطر مطاط على الأكثر', elastic_none: '⚠️ أضف سطر مطاط أو اختر «إيقاف المطاط»', elastic_arch: '⚠️ سنّا المطاط من فكّ الجهاز فقط', weeks: '⚠️ الزيارة القادمة بين أسبوع و52 أسبوعاً', long: '⚠️ النص طويل — اختصره', empty: '⚠️ سجّل ما تمّ في الزيارة: السلك أو المطاط أو الإجراء أو ملاحظة' }[out.error] || '⚠️ قيمة غير مقبولة');
    return null;
  }
  if (c.started_on && out.row.visit_date < orthYmd(c.started_on) && c.status !== 'assessment') { showToast('⚠️ تاريخ الزيارة قبل بدء العلاج'); return null; }
  return out.row;
}
/* كتابةُ الزيارة: المسارُ الواحد للنافذة وللزيارة السريعة (ج3) — الصفُّ نفسه، «آخر زيارة»، سجلُّ النشاطات ⇒ الصفُّ المحفوظ أو null */
async function orthVisitWrite(c, editing, rowIn, quick) {
  var out = { row: rowIn };
  var res;
  if (editing) res = await window.sb.from('ortho_visits').update(out.row).eq('id', editing.id).eq('doctor_id', currentUser.id).select('*').single();
  else {
    out.row.doctor_id = currentUser.id; out.row.patient_id = patientId; out.row.case_id = c.id; out.row.created_by = await orthActor();
    res = await window.sb.from('ortho_visits').insert(out.row).select('*').single();
  }
  if (res.error || !res.data) { showToast(orthSaveError(res.error, '⚠️ فشل حفظ الزيارة')); return null; }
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
    newValue: { op: editing ? 'edit' : 'create', visit_id: row.id, case_id: row.case_id, visit_date: row.visit_date, wire_u: row.wire_u, wire_l: row.wire_l, elastics: (row.elastics || []).length, elastics_set: row.elastics_set, done: row.done, quick: !!quick } });
  return row;
}
async function _orthVisitSave_inner() {
  if (orthLocked()) return;
  var c = orthViewed(); if (!c) return;
  var editing = _orthVisitEditId ? orthVisitById(_orthVisitEditId) : null;
  if (_orthVisitEditId && !editing) { showToast('⚠️ الزيارة لم تعد متاحة — أغلق النافذة وأعد المحاولة'); return; }
  if (!editing && !orthIsOpen(c)) { showToast('⚠️ الملف مغلق — لا تُضاف إليه زيارات'); return; }
  var pEl = document.getElementById('orthVisitProvider');
  var checked = orthVisitCheck(c, editing, {
    visit_date: document.getElementById('orthVisitDate').value, provider_id: (pEl && pEl.value) ? pEl.value : null,
    wire_u: orthWireGet('U'), wire_l: orthWireGet('L'), elastics_mode: _orthElMode, elastics: _orthElMode === 'set' ? orthElRowsRead() : [],
    done: Array.prototype.map.call(document.querySelectorAll('#orthVisitDone .orth-done.on'), function (b) { return b.getAttribute('data-done'); }),
    hygiene: document.getElementById('orthVisitHygiene').value, cooperation: document.getElementById('orthVisitCoop').value,
    next_weeks: document.getElementById('orthVisitWeeks').value, next_plan: document.getElementById('orthVisitPlan').value, notes: document.getElementById('orthVisitNotes').value
  });
  if (!checked) return;
  /* ج8: رسمُ الزيارة يُقرأ ويُفحص قبل الكتابة — يُسجَّل بعد حفظها بنافذة الجلسة لا هنا */
  var priceOn = orthPriceOn(editing), priceCur = priceOn ? orthPriceCur() : null, pr = priceOn ? orthPriceClean(document.getElementById('orthVisitPrice').value, priceCur) : { price: null };
  if (pr.error) { showToast('⚠️ رسم الزيارة غير صحيح — مبلغٌ موجب (الليرة بلا كسور، والدولار بسنتين على الأكثر)'); return; }
  var row = await orthVisitWrite(c, editing, checked, false);
  if (!row) return;
  closeModal('orthVisitModal');
  _orthVisitEditId = null; _orthSub = 'visits';
  orthRender();
  orthChartRefresh();   /* ج6: السلكُ والمطاطُ على المخطط الرئيسي */
  showToast(editing ? '✅ حُفظت الزيارة' : '✅ سُجّلت زيارة التقويم');
  if (pr.price) setTimeout(function () { orthCharge(row.id, pr.price, priceCur); }, 0);   /* ج8: بعد انتهاء حفظ الزيارة وقفله */
}
var orthVisitDelete = (typeof ppGuarded === 'function') ? ppGuarded('orthVisitDelete', _orthVisitDelete_inner, '⏳') : _orthVisitDelete_inner;
async function _orthVisitDelete_inner(id) {
  if (orthLocked()) return;
  var v = orthVisitById(id); if (!v) return;
  var ok = await SyDialog.confirm({ title: 'حذف زيارة التقويم', message: 'تُحذف الزيارة المسجّلة بتاريخ ' + orthDate(v.visit_date) + ' نهائياً.' + (orthVisitCharged(v) ? '\nجلسةُ رسمها تبقى بسجل الجلسات وحسابِ المريض كما هي.' : ''), confirmText: 'حذف الزيارة', danger: true });
  if (!ok) return;
  var res = await window.sb.from('ortho_visits').delete().eq('id', v.id).eq('doctor_id', currentUser.id).select('id');
  if (res.error || !res.data || !res.data.length) { showToast(orthSaveError(res.error, '⚠️ فشل حذف الزيارة')); return; }
  _orthVisits = _orthVisits.filter(function (x) { return x.id !== v.id; });
  if (window.logAudit) window.logAudit('patient.ortho_visit', { entityType: 'patient', entityId: patientId, patientId: patientId, patientName: (typeof patient !== 'undefined' && patient && patient.name) || '',
    description: 'حذف زيارة تقويم', newValue: { op: 'delete', visit_id: v.id, case_id: v.case_id, visit_date: v.visit_date } });
  orthRender();
  orthChartRefresh();
  showToast('🗑 حُذفت الزيارة');
}

/* ── (٩) الجهاز (ج3 · M248): الحاصراتُ لكل سن والمطاطُ مرسوماً ─────────────── */
function orthBrMap(c) { return (_orthBrDraft && c && c.id === _orthBrDraftId) ? _orthBrDraft : ((c && c.brackets) || {}); }
/* ج0: مواضعُ الأسنان من المخطط الرئيسي نفسه (pp-dental.js) — الترتيبُ ترتيبُ renderTeeth: زرعة · دمية · قلعٌ منجز؛ وغيرُ البازغ سنٌّ لا يحمل شيئاً */
function orthSlots() {
  var out = {};
  if (typeof teethMap === 'undefined' || !teethMap) return out;
  var rows = orthChartRows(), all = ORTH_ROW_U.concat(ORTH_ROW_L);
  if (rows) { out.rows = rows; rows.U.concat(rows.L).forEach(function (n) { if (all.indexOf(n) < 0) all.push(n); }); }   /* ج5: الأسنانُ اللبنية الظاهرة تُفحص كالدائمة */
  all.forEach(function (n) {
    if ((typeof isImplant === 'function' && isImplant(n)) || (typeof chartPonticSet !== 'undefined' && chartPonticSet && chartPonticSet[n])) { out[n] = 'site'; return; }
    if ((typeof isExtractionDone === 'function' && isExtractionDone(n)) || (typeof condDrawFlag === 'function' && condDrawFlag(teethMap[String(n)], 'unerupted'))) out[n] = 'gone';
  });
  return out;
}
/* ج5: صفّا الأسنان كما يعرضهما المخطط الرئيسي (activeUpper/activeLower بـpp-dental.js) بترتيب صفّ الدائم — null للتسنين الدائم (أو بلا مخطط) فيبقى كل شيء كما كان */
function orthChartRows() {
  if (typeof dentitionMode === 'undefined' || dentitionMode === 'permanent' || typeof activeUpper !== 'function' || typeof activeLower !== 'function') return null;
  var pick = function (shown, perm) {
    var has = {}; (shown || []).forEach(function (n) { if (orthPartToothOk(n)) has[+n] = true; });
    var out = []; perm.forEach(function (n) { if (has[n]) out.push(n); else if (n % 10 <= 5 && has[n + 40]) out.push(n + 40); });
    return out;
  };
  return { U: pick(activeUpper(), ORTH_ROW_U), L: pick(activeLower(), ORTH_ROW_L) };   /* صفٌّ فارغ (لا يحدث) ⇒ orthRowOf يعود للدائم */
}
/* حالةُ حاصرة السن للمخطط الرئيسي: الملفُّ المفتوح وحده يحكم — سنّاً دائماً أو لبنياً (ج6: اللبنيُّ بلا حاصرة تلقائياً)؛ بلا ملفٍّ ⇒ null (الرسمُ كما كان) */
function orthChartBracket(num) {
  if (window.__historyMode) return null;
  var c = orthOpenCase(_orthCases);
  if (!c || !orthPartToothOk(num) || !orthHasBrackets(orthArchCase(c, orthToothArch(num)))) return null;   /* ج4: جهازُ فكّ السن · ج6: والسنُّ اللبني يحكمه الملف */
  return orthBrState(c.brackets, num, orthSlots());
}
/* ج1: مكوّناتُ الجهاز المتحرك لخلية سنٍّ بالمخطط الرئيسي — { bow: القوسُ يمرّ بالسن (المواضع 1–3 دائماً ولبنياً) · part: مكوّنُ السن · plate: الصفيحةُ خلفه }.
   ملفٌّ مفتوح بجهازٍ بلا سلك (متحرك · وظيفي · موسّع · شفاف) يحكم فكَّه؛ بلا ملفٍّ يحكم (تقويمٌ متحرك من جلسة) يُرسم المتحركُ التلقائي؛ العرضُ التاريخي ⇒ null (الرسمُ القديم). */
function orthChartPart(num) {
  if (window.__historyMode) return null;
  var p = +num % 10, q = Math.floor(+num / 10), arch = (q === 1 || q === 2 || q === 5 || q === 6) ? 'U' : 'L';
  var c = orthOpenCase(_orthCases), slots = orthSlots(), st, kind = 'removable';
  if (c && orthFileAppliance(c, arch) === 'removable') { var av = orthArchCase(c, arch); kind = orthPartKind(av); if (!kind) return null; st = orthPartState(av, slots); }   /* ج4: مكوّناتُ جهاز هذا الفك */
  else st = orthPartDefault('removable', [arch], slots);
  /* ج2: الصفيحةُ للمتحرك والوظيفي · هيكلُ الموسّع المعدني حتى أبعد طوقٍ بجهة السن · البرغي عند الخط المتوسط (نصفٌ بكل ثنية) */
  var far = 0, pq = q > 4 ? q - 4 : q;   /* ربعُ السن (اللبنيُّ بربع الدائم الذي يقابله): لكل جهةٍ طوقُها */
  if (kind === 'expander') Object.keys(st.teeth).forEach(function (k) { var pn = orthPerm(k); if (Math.floor(pn / 10) === pq && st.teeth[k] === 'band') far = Math.max(far, pn % 10); });   /* ج5: طوقٌ على رحى لبنية يمدّ الهيكل حتى موضعها */
  return { kind: kind, bow: p <= 3 && st.extras.indexOf(arch === 'U' ? 'bow_u' : 'bow_l') > -1, part: orthPartToothOk(num) ? (st.teeth[String(+num)] || '') : '',
    plate: (kind === 'removable' || kind === 'functional') && p <= 6, frame: kind === 'expander' && far > 0 && p <= far, screw: p === 1 && st.extras.indexOf(arch === 'U' ? 'screw_u' : 'screw_l') > -1,
    block: st.extras.indexOf('blocks') > -1 && (arch === 'U' ? (p === 5 || p === 6) : (p === 4 || p === 5)) };   /* بلوكاتُ الوظيفي: العلوي فوق 5–6 والسفلي فوق 4–5 (كما بالتبويب) */
}
function orthBrAlertHtml(c) {
  var bra = orthBrArches(c);
  if (!orthIsOpen(c) || !bra.length) return '';
  var n = orthBrCount(c.brackets, bra, orthSlots());
  if (!n.off) return '';
  return '<div class="orth-br-alert"><span>⚠️ حاصرات ساقطة تحتاج إعادة لصق:</span> <bdi dir="ltr">' + orthEsc(n.offTeeth.join(' · ')) + '</bdi></div>';
}
var ORTH_APP_X0 = 20, ORTH_APP_CELL = 40, ORTH_APP_W = 680, ORTH_APP_H = 262;
function orthAppX(n) { n = orthPerm(n); var r = ORTH_ROW_U.indexOf(n) > -1 ? ORTH_ROW_U : ORTH_ROW_L; return ORTH_APP_X0 + r.indexOf(n) * ORTH_APP_CELL + ORTH_APP_CELL / 2; }   /* ج5: اللبنيُّ بموضع نظيره الدائم */
function orthAppY(n) { return orthToothArch(n) === 'U' ? 82 : 180; }
function orthApplianceSvg(c) {
  var map = orthBrMap(c), arches = orthArchKeys(c), editing = !!(_orthBrDraft && c.id === _orthBrDraftId), slots = orthSlots();
  var wired = orthIsOpen(c) && c.status !== 'retention', brA = orthBrArches(c);   /* ج4: الحاصراتُ والسلك لفكوكها وحدها */
  var groups = orthPartGroups(c), pEdit = !!(groups.length && _orthPartDraft && c.id === _orthPartDraftId), pArches = pEdit && orthPartGroup(c, _orthPartDraft.col) ? orthPartGroup(c, _orthPartDraft.col).arches : [];   /* ج1 · ج4 */
  var lingA = brA.filter(function (a) { return orthArchCase(c, a).appliance === 'lingual'; });
  var vs = orthVisitsOf(c.id, _orthVisits), els = (_orthVisitsMissing || !wired) ? [] : orthCurrentElastics(vs);
  var qv = (_orthQv && c.id === _orthQv.caseId) ? _orthQv : null, qTap = !!(qv && wired);   /* ج3: الزيارةُ السريعة — مطاطُ المسودة يُمدّ بضغط سنَّين ويُزال بضغط خطّه */
  if (qv) els = wired ? qv.els : [];
  var h = '<svg class="orth-app-svg' + (editing || pEdit || qTap ? ' editing' : '') + (qTap ? ' quick' : '') + (lingA.length ? ' lingual' : '') + '" viewBox="0 0 ' + ORTH_APP_W + ' ' + ORTH_APP_H + '" role="img" aria-label="مخطط الجهاز التقويمي" style="direction:ltr;">'
    + '<line class="orth-app-mid" x1="340" y1="22" x2="340" y2="240"/>'
    + '<text class="orth-app-side" x="24" y="14" text-anchor="start">يمين المريض</text><text class="orth-app-side" x="656" y="14" text-anchor="end">يسار المريض</text>';
  [['U', ORTH_ROW_U], ['L', ORTH_ROW_L]].forEach(function (pair) {
    var arch = pair[0], row = pair[1], on = arches.indexOf(arch) > -1, y = arch === 'U' ? 82 : 180;
    var fixed = brA.indexOf(arch) > -1, lg = lingA.indexOf(arch) > -1 ? ' lg' : '';
    row = orthRowOf(slots, arch);   /* ج5 · ج6: كلُّ فكٍّ يُعرض بأسنانه الظاهرة بالمخطط (لبنيةٌ بالتسنين المختلط/اللبني) — بحاصراتٍ كان أو بلا */
    var xs = [];
    row.forEach(function (n) { if (on && fixed && orthBrState(map, n, slots) !== 'none') xs.push(orthAppX(n)); });
    row.forEach(function (n) {
      var x = orthAppX(n), st = (on && fixed) ? orthBrState(map, n, slots) : 'none', gone = orthSlot(slots, n) === 'gone';   /* ج0: المفقود متقطّعٌ لا يُضغط */
      var prim = n >= 51;   /* ج5: السنُّ اللبني أصغر */
      h += '<g class="orth-t st-' + st + (on ? '' : ' dim') + (gone ? ' gone' : '') + (prim ? ' prim' : '') + (qTap && qv.pick === n ? ' pick' : '') + '" data-tooth="' + n + '"' + (editing && on && fixed && !gone ? ' onclick="orthBrTap(' + n + ')"' : '') + (pEdit && pArches.indexOf(arch) > -1 && !gone ? ' onclick="orthPartTap(' + n + ')"' : '')
        + (qTap && on && !gone ? ' onclick="orthQvTap(' + n + ')"' : '') + '>'
        + (prim ? '<rect class="orth-t-body" x="' + (x - 14) + '" y="' + (y - 22) + '" width="28" height="44" rx="9"/>' : '<rect class="orth-t-body" x="' + (x - 17) + '" y="' + (y - 28) + '" width="34" height="56" rx="10"/>')
        + '<text class="orth-t-num" x="' + x + '" y="' + (arch === 'U' ? 44 : 228) + '" text-anchor="middle">' + n + '</text></g>';
    });
    if (wired && xs.length > 1) h += '<line class="orth-app-wire' + lg + '" x1="' + (Math.min.apply(null, xs) - 12) + '" y1="' + y + '" x2="' + (Math.max.apply(null, xs) + 12) + '" y2="' + y + '"/>';
    row.forEach(function (n) {
      if (!on || !fixed) return;
      var x = orthAppX(n), st = orthBrState(map, n, slots);
      if (st === 'bracket') h += '<rect class="orth-b' + lg + '" x="' + (x - 9) + '" y="' + (y - 7) + '" width="18" height="14" rx="3"/><line class="orth-b-slot" x1="' + (x - 6) + '" y1="' + y + '" x2="' + (x + 6) + '" y2="' + y + '"/>';
      else if (st === 'band') h += (n >= 51 ? '<rect class="orth-b band' + lg + '" x="' + (x - 14) + '" y="' + (y - 7) + '" width="28" height="14" rx="4"/>' : '<rect class="orth-b band' + lg + '" x="' + (x - 17) + '" y="' + (y - 8) + '" width="34" height="16" rx="4"/>')
        + '<rect class="orth-b-tube" x="' + (x - 6) + '" y="' + (y - 3) + '" width="12" height="6" rx="2"/>';   /* ج6: طوقُ الرحى اللبنية بعرض سنّها */
      else if (st === 'off') h += '<rect class="orth-b off" x="' + (x - 9) + '" y="' + (y - 7) + '" width="18" height="14" rx="3"/><text class="orth-b-bang" x="' + x + '" y="' + (y + 4.5) + '" text-anchor="middle">!</text>';
    });
  });
  groups.forEach(function (g) {   /* ج1: مكوّناتُ الجهاز فوق الأسنان · ج4: لكل مجموعةٍ فكُّها */
    h += orthPartSvg((pEdit && _orthPartDraft.col === g.col) ? orthPartDraftView(_orthPartDraft, g, slots) : orthPartState(g.view, slots), g.arches, slots);
  });
  els.forEach(function (e, i) {
    orthElasticEnds(e, slots).forEach(function (p) {
      h += '<g class="orth-app-el" data-el="' + i + '"' + (qTap ? ' onclick="orthQvElDel(' + i + ')"' : '') + '><line x1="' + orthAppX(p[0]) + '" y1="' + orthAppY(p[0]) + '" x2="' + orthAppX(p[1]) + '" y2="' + orthAppY(p[1]) + '"/>'
        + '<circle cx="' + orthAppX(p[0]) + '" cy="' + orthAppY(p[0]) + '" r="4"/><circle cx="' + orthAppX(p[1]) + '" cy="' + orthAppY(p[1]) + '" r="4"/></g>';
    });
  });
  return h + '</svg>';
}
/* ج1: رسمُ مكوّنات الجهاز المتحرك على مخطط التبويب — g اتجاهُ اللثة (العلوي للأعلى) */
function orthPartSvg(st, arches, slots) {
  var h = '', bite = orthPartBiteArch(arches);
  [['U', ORTH_ROW_U], ['L', ORTH_ROW_L]].forEach(function (pair) {
    var arch = pair[0], row = pair[1]; if (arches.indexOf(arch) < 0) return;
    var y = arch === 'U' ? 82 : 180, g = arch === 'U' ? -1 : 1, X = function (i) { return orthAppX(row[i]); };
    var plateKind = st.kind === 'removable' || st.kind === 'functional';
    /* ج5: مواضعُ الأسنان الظاهرة بهذا الفك (اللبنيُّ بموضع نظيره الدائم) — مدى كل قطعةٍ ينكمش إلى ما يظهر من أسنانه (تسنينٌ لبني بلا أرحاء دائمة) */
    var shown = orthRowOf(slots, arch).map(function (n) { return row.indexOf(orthPerm(n)); });
    var span = function (a, b) { var xs = shown.filter(function (i) { return i >= a && i <= b; }); return xs.length ? [Math.min.apply(null, xs), Math.max.apply(null, xs)] : [a, b]; };
    var mine = Object.keys(st.teeth).filter(function (k) { return orthPartToothOk(k) && orthToothArch(k) === arch; }).map(Number);   /* أسنانُ هذا الفك الحاملةُ مكوّناً — دائمةً ولبنية */
    /* الصفيحةُ الأكريلية (المتحرك · الوظيفي): شريطٌ عند الثلث اللثوي من الرحى الأولى إلى الأولى */
    var pl = span(2, 13);
    if (plateKind) h += '<rect class="orth-p-plate" data-arch="' + arch + '" x="' + (X(pl[0]) - 19) + '" y="' + (g < 0 ? y - 27 : y + 13) + '" width="' + (X(pl[1]) - X(pl[0]) + 38) + '" height="14" rx="7"/>';
    /* ج2 — الموسّع: ذراعان معدنيتان من أبعد طوقٍ بكل جهة إلى الخط المتوسط */
    if (st.kind === 'expander') {
      var bi = []; mine.forEach(function (n) { if (st.teeth[String(n)] === 'band') bi.push(row.indexOf(orthPerm(n))); });
      if (bi.length) h += '<line class="orth-p-frame" data-arch="' + arch + '" x1="' + X(Math.min.apply(null, bi)) + '" y1="' + (y + g * 20) + '" x2="' + X(Math.max.apply(null, bi)) + '" y2="' + (y + g * 20) + '"/>';
    }
    /* ج2 — الشفاف: إطارُ القالب حول أسنان الفك */
    var ty = span(1, 14);
    if (st.kind === 'aligners') h += '<rect class="orth-p-tray" data-arch="' + arch + '" x="' + (X(ty[0]) - 20) + '" y="' + (y - 31) + '" width="' + (X(ty[1]) - X(ty[0]) + 40) + '" height="62" rx="16"/>';
    /* ج2 — الوظيفي: بلوكاتُ العضّ على الحافة الإطباقية (العلوي فوق 5–6 والسفلي فوق 4–5) */
    if (st.extras.indexOf('blocks') > -1) {
      var bl = (arch === 'U' ? [[2, 3], [12, 13]] : [[3, 4], [11, 12]]).map(function (q) { return span(q[0], q[1]); });
      bl.forEach(function (q) { h += '<rect class="orth-p-block" data-x="blocks" x="' + (X(q[0]) - 17) + '" y="' + (g < 0 ? y + 24 : y - 34) + '" width="' + (X(q[1]) - X(q[0]) + 34) + '" height="10" rx="3"/>'; });
    }
    if (st.extras.indexOf(arch === 'U' ? 'screw_u' : 'screw_l') > -1) {
      var sy = y + g * 20;
      h += '<g class="orth-p-screw" data-x="' + (arch === 'U' ? 'screw_u' : 'screw_l') + '"><rect x="327" y="' + (sy - 6) + '" width="26" height="12" rx="2"/><line x1="334" y1="' + (sy - 6) + '" x2="334" y2="' + (sy + 6) + '"/><line x1="340" y1="' + (sy - 6) + '" x2="340" y2="' + (sy + 6) + '"/><line x1="346" y1="' + (sy - 6) + '" x2="346" y2="' + (sy + 6) + '"/></g>';
    }
    if (arch === bite && st.extras.indexOf('bite_ant') > -1) h += '<rect class="orth-p-bite" data-x="bite_ant" x="' + (X(5) - 17) + '" y="' + (g < 0 ? y + 25 : y - 32) + '" width="' + (X(10) - X(5) + 34) + '" height="7" rx="3"/>';
    if (arch === bite && st.extras.indexOf('bite_post') > -1) {
      var pr = span(1, 4), pl2 = span(11, 14);
      h += '<rect class="orth-p-bite" data-x="bite_post" x="' + (X(pr[0]) - 17) + '" y="' + (g < 0 ? y + 25 : y - 32) + '" width="' + (X(pr[1]) - X(pr[0]) + 34) + '" height="7" rx="3"/>'
        + '<rect class="orth-p-bite" data-x="bite_post" x="' + (X(pl2[0]) - 17) + '" y="' + (g < 0 ? y + 25 : y - 32) + '" width="' + (X(pl2[1]) - X(pl2[0]) + 34) + '" height="7" rx="3"/>';
    }
    /* القوسُ الشفوي: من الناب إلى الناب بعروتين لثويتين تدخلان الصفيحة وحشيَّ الناب */
    if (st.extras.indexOf(arch === 'U' ? 'bow_u' : 'bow_l') > -1) {
      var a = X(5), b = X(10), t1 = y + g * 20, t2 = y + g * 27, e = y + g * 6;
      h += '<path class="orth-p-bow" data-x="' + (arch === 'U' ? 'bow_u' : 'bow_l') + '" d="M' + (a - 16) + ' ' + e + ' L' + (a - 16) + ' ' + t1 + ' Q' + (a - 16) + ' ' + t2 + ' ' + (a - 10) + ' ' + t2 + ' Q' + (a - 4) + ' ' + t2 + ' ' + (a - 4) + ' ' + t1 + ' L' + (a - 4) + ' ' + y
        + ' L' + (b + 4) + ' ' + y + ' L' + (b + 4) + ' ' + t1 + ' Q' + (b + 4) + ' ' + t2 + ' ' + (b + 10) + ' ' + t2 + ' Q' + (b + 16) + ' ' + t2 + ' ' + (b + 16) + ' ' + t1 + ' L' + (b + 16) + ' ' + e + '"/>';
    }
    mine.forEach(function (n) {
      var k = st.teeth[String(n)], x = orthAppX(n); if (!k) return;
      var d = k === 'adams' ? '<path d="M' + (x - 15) + ' ' + (y + g * 16) + ' L' + (x - 12) + ' ' + (y + g * 2) + ' L' + (x - 8) + ' ' + (y + g * 9) + ' L' + (x - 4) + ' ' + (y + g * 2) + ' L' + (x + 4) + ' ' + (y + g * 2) + ' L' + (x + 8) + ' ' + (y + g * 9) + ' L' + (x + 12) + ' ' + (y + g * 2) + ' L' + (x + 15) + ' ' + (y + g * 16) + '"/>'
        : k === 'ball' ? '<line x1="' + x + '" y1="' + (y + g * 16) + '" x2="' + x + '" y2="' + (y - g * 1) + '"/><circle class="fill" cx="' + x + '" cy="' + (y - g * 5) + '" r="4"/>'
        : k === 'band' ? (n >= 51 ? '<rect class="orth-b band" x="' + (x - 14) + '" y="' + (y - 7) + '" width="28" height="14" rx="4"/>' : '<rect class="orth-b band" x="' + (x - 17) + '" y="' + (y - 8) + '" width="34" height="16" rx="4"/>')   /* ج5: طوقُ الرحى اللبنية بعرض سنّها */
        : k === 'att' ? '<rect class="fill" x="' + (x - 7) + '" y="' + (y - 5) + '" width="14" height="10" rx="3"/>'
        : k === 'cclasp' ? '<path d="M' + (x - 15) + ' ' + (y + g * 14) + ' Q' + (x - 17) + ' ' + (y - g * 9) + ' ' + x + ' ' + (y - g * 9) + ' Q' + (x + 15) + ' ' + (y - g * 9) + ' ' + (x + 14) + ' ' + (y + g * 4) + '"/>'
        : '<circle cx="' + (x - 5) + '" cy="' + (y + g * 9) + '" r="4.5"/><line x1="' + (x - 1) + '" y1="' + (y + g * 7) + '" x2="' + (x + 10) + '" y2="' + (y - g * 10) + '"/>';
      h += '<g class="orth-p orth-p-' + k + '" data-part="' + k + '" data-tooth-part="' + n + '">' + d + '</g>';
    });
  });
  return h;
}
function orthPartLegendHtml(st) {
  var by = orthPartTeeth(st), h = '';
  ORTH_PART_ORDER.forEach(function (k) {
    if (by[k].length) h += '<span class="orth-app-key part-' + k + '"><span>' + orthEsc(ORTH_PART[k]) + '</span> <bdi dir="ltr">' + orthEsc(by[k].join(' · ')) + '</bdi></span>';
  });
  st.extras.forEach(function (k) { h += '<span class="orth-app-key part-x"><span>' + orthEsc(ORTH_PART_X[k]) + '</span></span>'; });
  var none = (st.kind === 'removable' || st.kind === 'functional') ? 'صفيحة أكريلية بلا مكوّنات' : (st.kind === 'aligners' ? 'لا أتاشمنت مسجّلة' : 'لا مكوّنات مسجّلة');
  return '<div class="orth-app-legend orth-part-legend">' + (h || '<span class="orth-app-key part-x"><span>' + none + '</span></span>') + '</div>';
}
/* شريطُ التعديل: مكوّنُ السن (واحدٌ مختار) + إضافاتُ الجهاز (تُبدَّل بضغطة) */
function orthPartBarHtml(c) {
  var d = _orthPartDraft, g = orthPartGroup(c, d.col), arches = g ? g.arches : [];
  var tools = orthPartTools(d.kind).map(function (k) {
    return '<button type="button" class="fu-step orth-part-tool' + (_orthPartTool === k ? ' on' : '') + '" data-tool="' + k + '" aria-pressed="' + (_orthPartTool === k ? 'true' : 'false') + '" onclick="orthPartPick(\'' + k + '\')">' + orthEsc(ORTH_PART[k]) + '</button>';
  }).join('');
  var xs = orthPartExtras(d.kind, arches).map(function (k) {
    var on = d.extras.indexOf(k) > -1;
    return '<button type="button" class="fu-step orth-part-x' + (on ? ' on' : '') + '" data-x="' + k + '" aria-pressed="' + (on ? 'true' : 'false') + '" onclick="orthPartX(\'' + k + '\')">' + orthEsc(ORTH_PART_X[k]) + '</button>';
  }).join('');
  return '<div class="orth-part-bar"><div class="orth-part-row"><span class="orth-k">على السن</span>' + tools + '</div>' + (xs ? '<div class="orth-part-row"><span class="orth-k">على الجهاز</span>' + xs + '</div>' : '') + '</div>';
}
/* ── ج3 (31/12/2026): الزيارةُ السريعة — الشريطُ والأفعال ─────────────────────── */
function orthQvCurWires(c) { var vs = orthVisitsOf(c.id, _orthVisits); return { U: orthCurrentWire(vs, 'U'), L: orthCurrentWire(vs, 'L') }; }
function orthQvBarHtml(c) {
  var d = _orthQv, arches = orthArchKeys(c), cur = orthQvCurWires(c), wired = orthIsOpen(c) && c.status !== 'retention', h = '<div class="orth-part-bar orth-qv">';
  var opts = function (map, v) { return Object.keys(map).map(function (k) { return '<option value="' + k + '"' + (k === v ? ' selected' : '') + '>' + orthEsc(map[k]) + '</option>'; }).join(''); };
  orthBrArches(c).forEach(function (a) {
    var nx = orthWireNext(cur[a]), sel = d.wire[a] || '';
    h += '<div class="orth-part-row orth-qv-wire" data-arch="' + a + '"><span class="orth-k">' + (a === 'L' ? 'السلك السفلي' : 'السلك العلوي') + '</span>'
      + (cur[a] ? '<span class="orth-qv-now"><span>الحالي:</span> ' + orthWireHtml(cur[a]) + '</span>' : '')
      + (nx ? '<button type="button" class="fu-step orth-qv-next' + (sel === nx ? ' on' : '') + '" aria-pressed="' + (sel === nx ? 'true' : 'false') + '" data-w="' + orthEsc(sel === nx ? '' : nx) + '" onclick="orthQvWire(\'' + a + '\', this.getAttribute(\'data-w\'))"><span>تبديل إلى</span> ' + orthWireHtml(nx) + '</button>' : '')
      + '<select class="orth-qv-wsel" aria-label="' + (a === 'L' ? 'السلك السفلي بعد الزيارة' : 'السلك العلوي بعد الزيارة') + '" onchange="orthQvWire(\'' + a + '\', this.value)">' + orthWireOptions(sel, true) + '</select></div>';
  });
  if (wired) {
    h += '<div class="orth-part-row orth-qv-els"><span class="orth-k">المطاط</span>' + (d.els.length ? d.els.map(function (e, i) {
      return '<span class="orth-qv-el" data-el="' + i + '"><select class="orth-qv-kind" aria-label="نوع المطاط" onchange="orthQvElKind(' + i + ', this.value)">' + opts(ORTH_EL_KIND, e.kind) + '</select>'
        + ((e.from && e.to) ? '<bdi class="orth-el-teeth" dir="ltr">' + orthEsc(String(e.from)) + '–' + orthEsc(String(e.to)) + '</bdi>' : '<span class="orth-el-side">' + orthEsc(ORTH_EL_SIDE[e.side] || '') + '</span>')
        + '<button type="button" class="hist-btn exit orth-el-x" title="إزالة المطاط" aria-label="إزالة المطاط" onclick="orthQvElDel(' + i + ')">✕</button></span>';
    }).join('') : '<span class="orth-qv-none">لا مطاط</span>') + '</div>'
      + '<div class="orth-hint orth-app-help orth-qv-hint">' + (d.pick ? '<span>اضغط السن الثاني لمدّ المطاط من السن</span> <bdi dir="ltr">' + d.pick + '</bdi>' : '<span>لمدّ مطاط: اضغط سنّاً ثم السن الآخر. لإزالته: اضغط ✕ أو خطَّه على المخطط.</span>') + '</div>';
  }
  return h + '</div>';
}
/* تحت المخطط: ما تمّ · الزيارة القادمة · زرُّ الحفظ (الجوال: لا عودةَ لأعلى الصفحة للحفظ) */
function orthQvFootHtml(c) {
  var d = _orthQv, h = '<div class="orth-part-bar orth-qv orth-qv-foot">';
  h += '<div class="orth-part-row orth-qv-done"><span class="orth-k">ما تمّ</span>' + orthDoneKeysFor(c, d.done).map(function (k) {
    var on = d.done.indexOf(k) > -1;
    return '<button type="button" class="fu-step orth-qv-d' + (on ? ' on' : '') + '" data-done="' + k + '" aria-pressed="' + (on ? 'true' : 'false') + '" onclick="orthQvDone(\'' + k + '\')">' + orthEsc(ORTH_DONE[k]) + '</button>';
  }).join('') + '</div>';
  h += '<div class="orth-part-row orth-qv-weeks"><span class="orth-k">الزيارة القادمة بعد</span>' + ORTH_QV_WEEKS.map(function (w) {
    return '<button type="button" class="fu-step orth-qv-w' + (d.weeks === w ? ' on' : '') + '" data-w="' + w + '" aria-pressed="' + (d.weeks === w ? 'true' : 'false') + '" onclick="orthQvWeeks(' + w + ')"><bdi dir="ltr">' + w + '</bdi></button>';
  }).join('') + '<span class="orth-qv-unit">أسابيع</span></div>';
  return h + '<div class="orth-hint">تُسجَّل بتاريخ اليوم. لا يُحفظ شيء قبل «حفظ الزيارة» — الرسمُ والملاحظات من «تفاصيل أكثر».</div>'
    + '<div class="orth-part-row orth-qv-save"><button type="button" class="hist-btn orth-new" onclick="orthQvSave()">💾 حفظ الزيارة</button></div></div>';
}
/* المسودةُ الحيّة لملفِّها المعروض وحده — وإلا null (القراءة · التاريخي · ملفٌّ آخر) */
function orthQvLive() { var c = orthViewed(); return (_orthQv && c && c.id === _orthQv.caseId) ? c : null; }
function orthQvOpen() {
  if (orthLocked()) return;
  var c = orthViewed(); if (!c) return;
  if (_orthVisitsMissing) { showToast('⚠️ سجل الزيارات يحتاج تحديث قاعدة البيانات — حدّث الصفحة وأعد المحاولة'); return; }
  if (!orthIsOpen(c)) { showToast('⚠️ الملف مغلق — لا تُضاف إليه زيارات'); return; }
  if (_orthBrDraft || _orthPartDraft) return;   /* تعديلُ الجهاز قائم — يُحفظ أو يُلغى أولاً */
  var wired = c.status !== 'retention', base = wired ? orthCurrentElastics(orthVisitsOf(c.id, _orthVisits)).map(orthQvElCopy) : [];
  _orthQv = { caseId: c.id, wire: { U: '', L: '' }, base: base, els: base.map(orthQvElCopy), done: [], weeks: null, pick: null };
  _orthSub = 'appliance';
  orthRender();
}
function orthQvCancel() { _orthQv = null; orthRender(); }
function orthQvWire(arch, value) {
  var c = orthQvLive(); if (!c || (arch !== 'U' && arch !== 'L')) return;
  if (orthBrArches(c).indexOf(arch) < 0) return;   /* فكٌّ معالجٌ يحمل سلكاً */
  value = String(value || '');
  if (value && ORTH_WIRES.indexOf(value) < 0) return;
  _orthQv.wire[arch] = value;
  orthQvDoneSync(_orthQv, orthQvCurWires(c));
  orthRender();
}
function orthQvTap(n) {
  var c = orthQvLive(); if (!c || c.status === 'retention') return;
  n = +n;
  if (n >= 51 && orthPartToothOk(n)) { showToast('⚠️ المطاط يُمدّ بين الأسنان الدائمة'); return; }   /* ج6: السنُّ اللبني ظاهرٌ بالتبويب لكنه لا يحمل مطاطاً */
  if (!orthToothOk(n) || orthArchKeys(c).indexOf(orthToothArch(n)) < 0 || orthSlot(orthSlots(), n) === 'gone') return;
  var d = _orthQv;
  if (d.pick == null) d.pick = n;
  else if (d.pick === n) d.pick = null;
  else {
    var r = orthQvElToggle(d.els, d.pick, n);
    if (r.error) showToast('⚠️ ستة أسطر مطاط على الأكثر'); else d.els = r.els;
    d.pick = null;
  }
  orthRender();
}
function orthQvElDel(i) { var c = orthQvLive(); if (!c || !(+i >= 0) || +i >= _orthQv.els.length) return; _orthQv.els.splice(+i, 1); _orthQv.pick = null; orthRender(); }
function orthQvElKind(i, kind) { var c = orthQvLive(); if (!c || !_orthQv.els[+i] || !ORTH_EL_KIND[kind]) return; _orthQv.els[+i].kind = kind; orthRender(); }
function orthQvDone(k) {
  var c = orthQvLive(); if (!c || orthDoneKeysFor(c, _orthQv.done).indexOf(k) < 0) return;
  var i = _orthQv.done.indexOf(k);
  if (i > -1) _orthQv.done.splice(i, 1); else _orthQv.done.push(k);
  orthRender();
}
function orthQvWeeks(w) { var c = orthQvLive(); if (!c || ORTH_QV_WEEKS.indexOf(+w) < 0) return; _orthQv.weeks = (_orthQv.weeks === +w) ? null : +w; orthRender(); }
/* «تفاصيل أكثر»: النافذةُ الكاملة معبّأةً بالمسودة (سلكٌ · مطاط · ما تمّ · الأسابيع) — الحفظُ من هناك */
function orthQvMore() {
  var c = orthQvLive(); if (!c) return;
  var d = _orthQv, mode = orthQvElMode(d.base, d.els);
  _orthQv = null;
  orthVisitOpen();
  if (!document.getElementById('orthVisitModal').classList.contains('open')) { orthRender(); return; }
  ['U', 'L'].forEach(function (a) { if (d.wire[a]) orthWireSet(a, d.wire[a]); });
  _orthElMode = mode;
  _orthElRows = (mode === 'set' ? d.els : []).map(function (e) { return { kind: e.kind, side: e.side, size: e.size || '', hours: e.hours == null ? '' : e.hours, from: e.from, to: e.to }; });
  orthElModeSync();
  Array.prototype.forEach.call(document.querySelectorAll('#orthVisitDone .orth-done'), function (b) { b.classList.toggle('on', d.done.indexOf(b.getAttribute('data-done')) > -1); });
  document.getElementById('orthVisitWeeks').value = d.weeks ? String(d.weeks) : '';
  orthRender();
}
var orthQvSave = (typeof ppGuarded === 'function') ? ppGuarded('orthQvSave', _orthQvSave_inner, 'جارٍ الحفظ…') : _orthQvSave_inner;
async function _orthQvSave_inner() {
  if (orthLocked()) return;
  var c = orthQvLive(); if (!c) return;
  if (!orthIsOpen(c)) { showToast('⚠️ الملف مغلق — لا تُضاف إليه زيارات'); return; }
  var d = _orthQv, vs = orthVisitsOf(c.id, _orthVisits), f = orthQvForm(d, orthToday(), orthVisitProviders(null, vs.length ? vs[0] : null).value);
  f.elastics_keep = d.base;   /* مطاطٌ منقولٌ كما كان لا يُرفض لسنٍّ خارج فكّ الجهاز الحالي */
  var checked = orthVisitCheck(c, null, f);
  if (!checked) return;
  var row = await orthVisitWrite(c, null, checked, true);
  if (!row) return;
  _orthQv = null; _orthSub = 'appliance';
  orthRender();
  orthChartRefresh();
  showToast('✅ سُجّلت زيارة التقويم');
}
function orthApplianceHtml(c) {
  var brA = orthBrArches(c), fixed = brA.length > 0, editing = !!(_orthBrDraft && c.id === _orthBrDraftId);   /* ج4: الحاصراتُ لفكوكها */
  var groups = orthPartGroups(c), pEdit = !!(groups.length && _orthPartDraft && c.id === _orthPartDraftId);   /* ج1 · ج4: مجموعةٌ لكل جهازٍ بلا سلك */
  var arches = orthArchKeys(c), slots = orthSlots(), n = orthBrCount(orthBrMap(c), brA, slots), vs = orthVisitsOf(c.id, _orthVisits);
  var wired = orthIsOpen(c) && c.status !== 'retention', els = (_orthVisitsMissing || !wired) ? [] : orthCurrentElastics(vs);
  var qv = (_orthQv && c.id === _orthQv.caseId) ? _orthQv : null;   /* ج3 */
  var h = '<div class="orth-box"><div class="orth-vbar"><div class="orth-box-title">' + (qv ? 'زيارة سريعة' : 'الجهاز على الأسنان') + '</div>', btns = '';
  if (qv) btns = '<button type="button" class="hist-btn" onclick="orthQvCancel()">إلغاء</button><button type="button" class="hist-btn" onclick="orthQvMore()">تفاصيل أكثر</button><button type="button" class="hist-btn orth-new" onclick="orthQvSave()">💾 حفظ الزيارة</button>';
  else {
    /* ج3: «زيارة سريعة» لملفٍّ مفتوح خارج وضعَي تعديل الجهاز — وضعٌ واحد بكل مرة */
    if (orthIsOpen(c) && !_orthVisitsMissing && !editing && !pEdit) btns += '<button type="button" class="hist-btn orth-new" onclick="orthQvOpen()">⚡ زيارة سريعة</button>';
    if (fixed && orthIsOpen(c) && !pEdit) {
      btns += editing
        ? '<button type="button" class="hist-btn" onclick="orthBrCancel()">إلغاء</button><button type="button" class="hist-btn orth-new" onclick="orthBrSave()">💾 حفظ الحاصرات</button>'
        : '<button type="button" class="hist-btn" onclick="orthBrEdit()">✏️ تعديل الحاصرات</button>';
    }
    if (groups.length && orthIsOpen(c) && !editing) {
      if (pEdit) btns += '<button type="button" class="hist-btn" onclick="orthPartCancel()">إلغاء</button><button type="button" class="hist-btn" onclick="orthPartReset()">↺ الجهاز التلقائي</button><button type="button" class="hist-btn orth-new" onclick="orthPartSave()">💾 حفظ الجهاز</button>';
      else if (groups.length === 1) btns += '<button type="button" class="hist-btn" onclick="orthPartEdit()">✏️ تعديل الجهاز</button>';
      else groups.forEach(function (g) {   /* ج4: جهازان بلا سلك ⇒ زرٌّ لكل فك */
        btns += '<button type="button" class="hist-btn" data-col="' + g.col + '" onclick="orthPartEdit(\'' + g.col + '\')">' + (g.col === 'components_l' ? '✏️ تعديل الجهاز السفلي' : '✏️ تعديل الجهاز العلوي') + '</button>';
      });
    }
  }
  h += (btns ? '<span class="orth-app-btns">' + btns + '</span>' : '') + '</div>';
  if (qv) h += orthQvBarHtml(c);
  else if (pEdit) h += orthPartBarHtml(c) + '<div class="orth-hint orth-app-help">اختر المكوّن ثم اضغط السن لوضعه، واضغطه ثانيةً لإزالته. لا يُحفظ شيء قبل «حفظ الجهاز».</div>';
  else if (editing) h += '<div class="orth-hint orth-app-help">اضغط السن لتبديل حالته: حاصرة ← طوق ← حاصرة ساقطة ← بلا حاصرة. لا يُحفظ شيء قبل «حفظ الحاصرات».</div>';
  else {
    var hints = [];
    if (orthIsOpen(c)) groups.forEach(function (g) {
      if (orthPartState(g.view, slots).custom) return;
      var t = g.kind === 'aligners' ? 'لا أتاشمنت مسجّلة بعد — «تعديل الجهاز» لوضعها على أسنانها.' : 'الجهاز المرسوم هو التلقائي — عدّله ليطابق جهاز المريض.';
      if (hints.indexOf(t) < 0) hints.push(t);
    });
    if (!fixed && !groups.length) hints.push('الجهاز المسجّل للملف ليس ثابتاً — لا حاصرات على الأسنان.');
    if (orthIsOpen(c) && brA.some(function (a) { return orthRowOf(slots, a).some(function (t) { return t >= 51; }); })) hints.push('الأسنان اللبنية بلا حاصرة تلقائياً — أضفها من «تعديل الحاصرات».');   /* ج6 */
    if (brA.some(function (a) { return orthArchCase(c, a).appliance === 'lingual'; })) hints.push('تقويم لساني — الحاصرات والسلك على الوجه اللساني (تظهر بالمنظر الإطباقي على المخطط).');   /* ج2 */
    hints.forEach(function (t) { h += '<div class="orth-hint">' + t + '</div>'; });
  }
  h += '<div class="orth-app-scroll">' + orthApplianceSvg(c) + '</div>';
  if (fixed) {
    h += '<div class="orth-app-legend">' + ORTH_BR_ORDER.map(function (k) {
      return '<span class="orth-app-key st-' + k + '"><i aria-hidden="true"></i><span>' + orthEsc(ORTH_BR[k]) + '</span> <bdi dir="ltr">' + n[k] + '</bdi></span>';
    }).join('') + (n.gone ? '<span class="orth-app-key st-gone"><i aria-hidden="true"></i><span>سن مفقود</span> <bdi dir="ltr">' + n.gone + '</bdi></span>' : '') + '</div>';
  }
  groups.forEach(function (g) { h += orthPartLegendHtml((pEdit && _orthPartDraft.col === g.col) ? orthPartDraftView(_orthPartDraft, g, slots) : orthPartState(g.view, slots)); });   /* ج1 · ج4 */
  if (qv) return h + orthQvFootHtml(c) + '</div>';   /* ج3: السلكُ والمطاط بشريط الزيارة فوق المخطط، وما تمّ والحفظ تحته */
  brA.forEach(function (a) {
    var w = _orthVisitsMissing ? '' : orthCurrentWire(vs, a);
    if (w && wired) h += '<div class="orth-els"><span class="orth-k">' + (a === 'L' ? 'السلك السفلي الحالي' : 'السلك العلوي الحالي') + '</span> ' + orthWireHtml(w) + '</div>';
  });
  if (els.length) {
    var drawn = els.filter(function (e) { return orthElasticEnds(e, slots).length; }).length;
    h += '<div class="orth-els"><span class="orth-k">المطاط الحالي</span> ' + els.map(orthElasticHtml).join(' ') + '</div>'
      + (drawn < els.length ? '<div class="orth-hint">مطاط بلا مسار معتاد لا يُرسم — حدّد سنَّيه في نافذة الزيارة ليظهر على المخطط.</div>' : '');
  }
  if (!wired) h += '<div class="orth-hint">' + (c.status === 'retention' ? (!fixed ? 'الملف في مرحلة التثبيت.' : 'الملف في مرحلة التثبيت — فُكّ الجهاز الثابت.') : (!fixed ? 'الملف مغلق — المخطط يعرض آخر جهاز مسجّل.' : 'الملف مغلق — المخطط يعرض آخر حالة مسجّلة للحاصرات.')) + '</div>';
  return h + '</div>';
}
function orthBrEdit() {
  if (orthLocked()) return;
  var c = orthViewed(); if (!c || !orthIsOpen(c)) return;
  if (_orthQv) return;   /* ج3: زيارةٌ سريعة قائمة — تُحفظ أو تُلغى أولاً (وضعٌ واحد بكل مرة) */
  if (_orthPartDraft || !orthBrArches(c).length) return;   /* ج4: تعديلُ مكوّناتٍ قائم، أو لا فكَّ يحمل حاصرات */
  _orthBrDraft = orthBrClean(c.brackets, orthSlots()); _orthBrDraftId = c.id;
  orthRender();
}
/* داخل وضع التعديل وحده: بلا مسودةٍ (القراءة · التاريخي · ملفٌّ مغلق) لا يفعل شيئاً */
function orthBrTap(n) {
  if (!_orthBrDraft || !orthPartToothOk(n)) return;
  var c = orthViewed(); if (!c || c.id !== _orthBrDraftId || orthBrArches(c).indexOf(orthToothArch(n)) < 0) return;   /* ج4: فكٌّ يحمل حاصرات */
  var slots = orthSlots();
  if (!orthPartStands(slots, n)) return;   /* ج0: سنٌّ مفقود · ج6: أو لا يعرضه المخطط */
  var next = orthBrNext(orthBrState(_orthBrDraft, n, slots));
  if (next === orthBrDefault(n, slots)) delete _orthBrDraft[String(n)]; else _orthBrDraft[String(n)] = next;
  orthRender();
}
function orthBrCancel() { _orthBrDraft = null; _orthBrDraftId = null; orthRender(); }
var orthBrSave = (typeof ppGuarded === 'function') ? ppGuarded('orthBrSave', _orthBrSave_inner, 'جارٍ الحفظ…') : _orthBrSave_inner;
async function _orthBrSave_inner() {
  if (orthLocked()) return;
  var c = orthViewed();
  if (!_orthBrDraft || !c || c.id !== _orthBrDraftId || !orthIsOpen(c)) return;
  var map = orthBrClean(_orthBrDraft, orthSlots());
  var res = await window.sb.from('ortho_cases').update({ brackets: map }).eq('id', c.id).eq('doctor_id', currentUser.id).select('*').single();
  if (res.error || !res.data) { showToast(orthSaveError(res.error, '⚠️ فشل حفظ الحاصرات')); return; }
  var n = orthBrCount(res.data.brackets, orthBrArches(res.data), orthSlots());
  orthAudit('patient.ortho_case', res.data, 'حاصرات ملف التقويم', { op: 'brackets', band: n.band, off: n.off, none: n.none });
  _orthBrDraft = null; _orthBrDraftId = null; _orthSub = 'appliance';
  orthAfterWrite(res.data);
  showToast('✅ حُفظت الحاصرات');
}

/* ج1 (M308): تعديلُ مكوّنات الجهاز المتحرك — مسودةٌ لا تُكتب قبل «حفظ الجهاز» */
function orthPartEdit(col) {
  if (orthLocked()) return;
  var c = orthViewed(); if (!c || !orthIsOpen(c)) return;
  var gs = orthPartGroups(c), g = col ? orthPartGroup(c, col) : (gs[0] || null);   /* ج4: مجموعةُ الفكّ المطلوب (بلا تحديد: الأولى) */
  if (!g) return;
  if (_orthQv) return;   /* ج3: زيارةٌ سريعة قائمة — تُحفظ أو تُلغى أولاً */
  if (_orthBrDraft) return;   /* ج4: تعديلُ حاصراتٍ قائم */
  var st = orthPartState(g.view, orthSlots());
  _orthPartDraft = { kind: st.kind, teeth: JSON.parse(JSON.stringify(st.teeth)), extras: st.extras.slice(), col: g.col }; _orthPartDraftId = c.id;
  if (orthPartTools(st.kind).indexOf(_orthPartTool) < 0) _orthPartTool = orthPartTools(st.kind)[0];   /* ج2: المكوّنُ المختار من مكوّنات هذا الجهاز */
  orthRender();
}
function orthPartPick(k) { if (!_orthPartDraft || orthPartTools(_orthPartDraft.kind).indexOf(k) < 0) return; _orthPartTool = k; orthRender(); }
/* المجموعةُ التي تعدّلها المسودةُ الحيّة لملفِّها المعروض — وإلا null */
function orthPartLive() { var c = orthViewed(); return (_orthPartDraft && c && c.id === _orthPartDraftId) ? orthPartGroup(c, _orthPartDraft.col) : null; }
/* داخل وضع التعديل وحده: بلا مسودةٍ (القراءة · التاريخي · ملفٌّ مغلق) لا يفعل شيئاً */
function orthPartTap(n) {
  if (!_orthPartDraft || !orthPartToothOk(n)) return;
  var g = orthPartLive(); if (!g || g.arches.indexOf(orthToothArch(n)) < 0) return;   /* ج4: سنٌّ من فكّ هذا الجهاز */
  if (!orthPartStands(orthSlots(), n)) return;   /* ج5: سنٌّ ظاهرٌ بالمخطط (دائمٌ أو لبني) غيرُ مفقود */
  orthPartToggle(_orthPartDraft, n, _orthPartTool);
  orthRender();
}
function orthPartX(k) {
  if (!_orthPartDraft || !ORTH_PART_X[k]) return;
  var g = orthPartLive(); if (!g) return;
  if (orthPartExtras(_orthPartDraft.kind, g.arches).indexOf(k) < 0) return;   /* إضافاتُ نوع الجهاز لفكٍّ معالج وحدها */
  orthPartToggleX(_orthPartDraft, k);
  orthRender();
}
function orthPartReset() {
  if (!_orthPartDraft) return;
  var g = orthPartLive(); if (!g) return;
  var d = orthPartDefault(g.kind, g.arches, orthSlots());
  _orthPartDraft = { kind: d.kind, teeth: d.teeth, extras: d.extras, col: g.col };
  orthRender();
}
function orthPartCancel() { _orthPartDraft = null; _orthPartDraftId = null; orthRender(); }
var orthPartSave = (typeof ppGuarded === 'function') ? ppGuarded('orthPartSave', _orthPartSave_inner, 'جارٍ الحفظ…') : _orthPartSave_inner;
async function _orthPartSave_inner() {
  if (orthLocked()) return;
  var c = orthViewed(), g = orthPartLive();
  if (!_orthPartDraft || !c || c.id !== _orthPartDraftId || !orthIsOpen(c) || !g) return;
  var patch = {}; patch[g.col === 'components_l' ? 'components_l' : 'components'] = orthPartPayload(_orthPartDraft, g.kind, g.arches, orthSlots());   /* ج4: عمودُ مجموعة الفك */
  var res = await window.sb.from('ortho_cases').update(patch).eq('id', c.id).eq('doctor_id', currentUser.id).select('*').single();
  if (res.error || !res.data) { showToast(orthSaveError(res.error, '⚠️ فشل حفظ الجهاز')); return; }
  var g2 = orthPartGroup(res.data, g.col), st = orthPartState(g2 ? g2.view : res.data, orthSlots()), by = orthPartTeeth(st);
  orthAudit('patient.ortho_case', res.data, 'مكوّنات جهاز التقويم', { op: 'components', kind: st.kind, arch: orthSplit(res.data) ? (g.col === 'components_l' ? 'lower' : 'upper') : res.data.arches, auto: !st.custom, adams: by.adams.length, ball: by.ball.length, cclasp: by.cclasp.length, spring: by.spring.length, band: by.band.length, att: by.att.length, extras: st.extras.join(',') });
  _orthPartDraft = null; _orthPartDraftId = null; _orthSub = 'appliance';
  orthAfterWrite(res.data);
  showToast('✅ حُفظ الجهاز');
}

/* ── (١٠) الصور (ج4 · M249): صورُ التقويم بالمراحل والمقارنة ───────────────── */
function orthPhById(id) { for (var i = 0; i < _orthPhotos.length; i++) if (_orthPhotos[i].id === id) return _orthPhotos[i]; return null; }
async function orthPhUrlFor(row) {
  if (_orthPhUrls[row.storage_path]) return _orthPhUrls[row.storage_path];
  var u = await window.SyDentFiles.signedUrl(row.storage_path, 3600);
  if (u) _orthPhUrls[row.storage_path] = u;
  return u;
}
/* روابطُ العرض الموقّعة لصور الملف — تُطلب مرةً لكل مسار ثم يُعاد الرسم */
function orthPhEnsureUrls(c) {
  if (!window.SyDentFiles || !c) return;
  var need = orthPhotosOf(c.id, _orthPhotos).map(function (f) { return f.storage_path; }).filter(function (p) { return p && !_orthPhUrls[p] && !_orthPhAsked[p]; });
  if (!need.length) return;
  need.forEach(function (p) { _orthPhAsked[p] = true; });
  window.SyDentFiles.signedUrls(need, 3600).then(function (map) {
    var got = false;
    Object.keys(map || {}).forEach(function (p) { _orthPhUrls[p] = map[p]; got = true; });
    var tabEl = document.getElementById('tab-ortho');
    if (got && _orthSub === 'photos' && tabEl && tabEl.classList.contains('active')) orthRender();
  }).catch(function (e) { console.warn('ortho photo urls failed:', e); });
}
function orthPhThumbHtml(f) {
  var url = _orthPhUrls[f.storage_path], v = orthPhView(f);
  return (url ? '<img src="' + orthEsc(url) + '" alt="" loading="lazy">' : '<span class="orth-ph-wait" aria-hidden="true">🖼️</span>')
    + '<span class="orth-ph-cap"><span>' + orthEsc(ORTH_PH_VIEW[v]) + '</span> <bdi dir="ltr">' + orthEsc(orthDate(f.created_at)) + '</bdi></span>';
}
function orthPhOptions(map, keys, sel) { return keys.map(function (k) { return '<option value="' + k + '"' + (k === sel ? ' selected' : '') + '>' + orthEsc(map[k]) + '</option>'; }).join(''); }
function orthPhotosHtml(c) {
  if (_orthPhotosMissing) return '<div class="empty"><div class="empty-icon">⚠️</div><div>صور التقويم تحتاج تحديث قاعدة البيانات — حدّث الصفحة وأعد المحاولة</div></div>';
  var list = orthPhotosOf(c.id, _orthPhotos), by = orthPhotosByStage(list);
  var h = '<div class="orth-box"><div class="orth-box-title">إضافة صور</div><div class="orth-ph-add">'
    + '<select id="orthPhStage" aria-label="مرحلة الصورة">' + orthPhOptions(ORTH_PH_STAGE, ORTH_PH_STAGES, orthPhStageFor(c)) + '</select>'
    + '<select id="orthPhView" aria-label="لقطة الصورة">' + orthPhOptions(ORTH_PH_VIEW, ORTH_PH_VIEWS, 'intra_front') + '</select>'
    + '<button type="button" class="hist-btn orth-new" onclick="orthPhotoPick()">📷 اختيار الصور</button>'
    + '<input type="file" id="orthPhInput" accept="image/jpeg,image/png,image/webp" multiple hidden onchange="orthPhotoPicked(this)"></div>'
    + '<div class="orth-hint" id="orthPhStatus">اختر المرحلة واللقطة ثم الصور. تُحفظ صوراً سريرية للمريض وتظهر أيضاً في تبويب «الملفات».</div></div>';
  ORTH_PH_STAGES.forEach(function (k) {
    h += '<div class="orth-box orth-wide"><div class="orth-box-title">' + orthEsc(ORTH_PH_STAGE[k]) + ' <bdi class="orth-ph-n" dir="ltr">' + by[k].length + '</bdi></div>';
    h += by[k].length ? '<div class="orth-ph-grid">' + by[k].map(function (f) {
      return '<div class="orth-ph" data-photo="' + orthEsc(f.id) + '"><button type="button" class="orth-ph-open" aria-label="فتح الصورة" onclick="orthPhotoView(\'' + orthEsc(f.id) + '\')">' + orthPhThumbHtml(f) + '</button>'
        + '<button type="button" class="hist-btn exit orth-ph-x" title="حذف الصورة" aria-label="حذف الصورة" onclick="orthPhotoDelete(\'' + orthEsc(f.id) + '\')">🗑</button></div>';
    }).join('') + '</div>' : '<div class="orth-hint">لا صور لهذه المرحلة بعد.</div>';
    h += '</div>';
  });
  var def = orthCmpDefault(list);
  if (def) {
    var cmp = (_orthCmp && by[_orthCmp[0]] && by[_orthCmp[1]]) ? _orthCmp : def, pairs = orthPhotoPairs(list, cmp[0], cmp[1]);
    h += '<div class="orth-box orth-wide"><div class="orth-box-title">مقارنة مرحلتين</div><div class="orth-ph-add">'
      + '<select id="orthCmpA" aria-label="مرحلة المقارنة الأولى" onchange="orthCmpPick()">' + orthPhOptions(ORTH_PH_STAGE, ORTH_PH_STAGES, cmp[0]) + '</select>'
      + '<select id="orthCmpB" aria-label="مرحلة المقارنة الثانية" onchange="orthCmpPick()">' + orthPhOptions(ORTH_PH_STAGE, ORTH_PH_STAGES, cmp[1]) + '</select></div>';
    h += pairs.length ? '<div class="orth-cmp-list">' + pairs.map(function (p) {
      return '<div class="orth-cmp"><div class="orth-cmp-title">' + orthEsc(ORTH_PH_VIEW[p.view]) + '</div><div class="orth-cmp-pair">'
        + '<button type="button" class="orth-ph-open" aria-label="فتح المقارنة" onclick="orthPhotoCompare(\'' + orthEsc(p.a.id) + '\',\'' + orthEsc(p.b.id) + '\')">' + orthPhThumbHtml(p.a) + '</button>'
        + '<button type="button" class="orth-ph-open" aria-label="فتح المقارنة" onclick="orthPhotoCompare(\'' + orthEsc(p.a.id) + '\',\'' + orthEsc(p.b.id) + '\')">' + orthPhThumbHtml(p.b) + '</button></div></div>';
    }).join('') + '</div>' : '<div class="orth-hint">لا لقطة مشتركة بين المرحلتين — صوّر اللقطة نفسها في كل مرحلة لتظهر المقارنة.</div>';
    h += '</div>';
  }
  return h;
}
function orthCmpPick() {
  var a = document.getElementById('orthCmpA'), b = document.getElementById('orthCmpB');
  if (a && b) { _orthCmp = [a.value, b.value]; orthRender(); }
}
function orthPhotoView(id) {
  var f = orthPhById(id); if (!f) return;
  var docs = orthPhotosOf(f.ortho_case_id, _orthPhotos).filter(function (x) { return x.ortho_stage === f.ortho_stage; }), idx = docs.indexOf(f);
  if (window.SyXrayViewer) { window.SyXrayViewer.open({ docs: docs, index: idx < 0 ? 0 : idx, urlFor: orthPhUrlFor, onSaved: function () {} }); return; }
  orthPhUrlFor(f).then(function (u) { if (u) window.open(u, '_blank', 'noopener'); else showToast('تعذّر فتح الصورة'); });
}
function orthPhotoCompare(aId, bId) {
  var a = orthPhById(aId), b = orthPhById(bId); if (!a || !b) return;
  if (window.SyXrayViewer && window.SyXrayViewer.compare) window.SyXrayViewer.compare({ docs: [a, b], urlFor: orthPhUrlFor, onClose: function () {} });
  else orthPhotoView(bId);
}
function orthPhotoPick() {
  if (orthLocked()) return;
  if (_orthPhBusy || !orthViewed()) return;
  var inp = document.getElementById('orthPhInput'); if (inp) inp.click();
}
var orthPhotoPicked = (typeof ppGuarded === 'function') ? ppGuarded('orthPhotoPicked', _orthPhotoPicked_inner, 'جارٍ الرفع…') : _orthPhotoPicked_inner;
async function _orthPhotoPicked_inner(inp) {
  if (orthLocked()) return;
  var c = orthViewed(), files = Array.prototype.slice.call((inp && inp.files) || []);
  var stage = (document.getElementById('orthPhStage') || {}).value, view = (document.getElementById('orthPhView') || {}).value;
  if (inp) inp.value = '';
  if (!c || !files.length || _orthPhBusy) return;
  if (!ORTH_PH_STAGE[stage] || !ORTH_PH_VIEW[view]) { showToast('⚠️ اختر المرحلة واللقطة'); return; }
  if (!window.SyDentFiles) { showToast('⚠️ تعذّر الرفع — حدّث الصفحة وأعد المحاولة'); return; }
  if (files.length > ORTH_PH_BATCH) { showToast('⚠️ اختر 12 صورة على الأكثر في المرة الواحدة'); return; }
  if (files.some(function (f) { return !/^image\/(jpeg|png|webp)$/.test(f.type || ''); })) { showToast('⚠️ صور JPG أو PNG أو WebP فقط'); return; }
  _orthPhBusy = true;
  var done = 0, firstFail = null, status = document.getElementById('orthPhStatus'), usage = null;
  try {
    usage = await window.SyDentFiles.usage();
    for (var i = 0; i < files.length; i++) {
      if (status) status.textContent = 'جارٍ الرفع… ' + (i + 1) + ' / ' + files.length;
      var r = await window.SyDentFiles.upload(patientId, files[i], { category: 'clinical_photo', usage: usage });
      if (!r.ok) { firstFail = firstFail || window.SyDentFiles.message(r); continue; }
      /* الوسمُ بالملف والمرحلة واللقطة؛ فشلُه يُرجع الرفعَ (لا صورةَ بلا مرحلتها) */
      var tag = await window.sb.from('patient_documents').update({ ortho_case_id: c.id, ortho_stage: stage, ortho_view: view }).eq('id', r.row.id).eq('owner_id', r.row.owner_id).select('*').single();
      if (tag.error || !tag.data) {
        try { await window.SyDentFiles.remove(r.row); } catch (e) { console.warn('ortho photo rollback failed:', e); }
        firstFail = firstFail || (orthIsMissingTable(tag.error) ? 'صور التقويم تحتاج تحديث قاعدة البيانات' : 'تعذّر حفظ مرحلة الصورة');
        if (orthIsMissingTable(tag.error)) { _orthPhotosMissing = true; break; }
        continue;
      }
      _orthPhotos.push(tag.data); done += 1;
    }
  } catch (e) { console.warn('ortho photo upload failed:', e); firstFail = firstFail || 'تعذّر الرفع'; }
  _orthPhBusy = false;
  if (done) orthAudit('patient.ortho_case', c, 'صور ملف التقويم: ' + ORTH_PH_STAGE[stage], { op: 'photos', stage: stage, view: view, count: done });
  orthRender();
  if (done && typeof loadPatientFiles === 'function') { try { loadPatientFiles(); } catch (e) { console.warn('files refresh failed:', e); } }
  if (firstFail) showToast('⚠️ ' + firstFail + (done ? ' — رُفع ' + done : ''));
  else showToast('✅ رُفعت الصور');
}
var orthPhotoDelete = (typeof ppGuarded === 'function') ? ppGuarded('orthPhotoDelete', _orthPhotoDelete_inner, '⏳') : _orthPhotoDelete_inner;
async function _orthPhotoDelete_inner(id) {
  if (orthLocked()) return;
  var f = orthPhById(id), c = orthViewed(); if (!f || !c) return;
  var ok = await SyDialog.confirm({ title: 'حذف الصورة', message: 'تُحذف الصورة نهائياً من ملف التقويم ومن ملفات المريض.', confirmText: 'حذف الصورة', danger: true });
  if (!ok) return;
  var r = await window.SyDentFiles.remove(f);
  if (!r.ok) { showToast(r.reason === 'read' || r.reason === 'offline' ? ('🔒 ' + window.SyDentFiles.message(r)) : '⚠️ تعذّر الحذف — لم يُحذف شيء'); return; }
  _orthPhotos = _orthPhotos.filter(function (x) { return x.id !== id; });
  orthAudit('patient.ortho_case', c, 'حذف صورة من ملف التقويم', { op: 'photo_delete', stage: f.ortho_stage, view: f.ortho_view });
  orthRender();
  if (typeof loadPatientFiles === 'function') { try { loadPatientFiles(); } catch (e) { console.warn('files refresh failed:', e); } }
  showToast('🗑 حُذفت الصورة');
}

/* ── (١١) الخطة والخطة الجراحية (ج5 · M250) ───────────────────────────────── */
function orthTeethHtml(list) { return (list && list.length) ? '<bdi dir="ltr">' + orthEsc(list.join(' · ')) + '</bdi>' : '<span class="orth-nil">—</span>'; }
function orthParaHtml(v) { return (v == null || v === '') ? '<span class="orth-nil">—</span>' : '<span class="orth-para" data-i18n-skip>' + orthEsc(v).replace(/\n/g, '<br>') + '</span>'; }
function orthEnumHtml(map, v) { return (v == null || v === '') ? '<span class="orth-nil">—</span>' : '<span>' + orthEsc(map[v] || v) + '</span>'; }
function orthPlanHtml(c) {
  if (!orthPlanHas(c)) {
    return '<div class="empty"><div class="empty-icon">🧭</div><div>لم تُسجَّل الخطة التقويمية بعد</div>'
      + '<button type="button" class="hist-btn orth-cta" onclick="orthPlanOpen(\'plan\')">＋ تسجيل الخطة</button></div>';
  }
  return '<div class="orth-box"><div class="orth-vbar"><div class="orth-box-title">الخطة التقويمية</div><button type="button" class="hist-btn" onclick="orthPlanOpen(\'plan\')">✏️ تعديل الخطة</button></div>'
    + orthKv('نوع العلاج', orthEnumHtml(ORTH_PLAN_TYPE, c.plan_type))
    + orthKv('الأسنان المقرَّر قلعها', orthTeethHtml(c.plan_extract))
    + orthKv('الدعم التقويمي', orthEnumHtml(ORTH_ANCH, c.plan_anchorage))
    + orthKv('أهداف العلاج', orthParaHtml(c.plan_goals))
    + orthKv('مراحل العلاج', orthParaHtml(c.plan_mechanics))
    + orthKv('خطة التثبيت', orthParaHtml(c.plan_retention))
    + orthKv('ملاحظات الخطة', orthParaHtml(c.plan_notes)) + '</div>';
}
function orthSurgHtml(c) {
  if (!c.surg_needed) {
    return '<div class="empty"><div class="empty-icon">🏥</div><div>لا خطة جراحية لهذا الملف</div>'
      + '<div class="orth-hint">للحالات التي تحتاج جراحة فكّين مع التقويم.</div>'
      + '<button type="button" class="hist-btn orth-cta" onclick="orthPlanOpen(\'surg\')">＋ خطة جراحية</button></div>';
  }
  var procs = (c.surg_procedures || []).filter(function (k) { return ORTH_SURG_PROC[k]; }).map(function (k) { return '<span class="sess-chip tone tone-gray">' + orthEsc(ORTH_SURG_PROC[k]) + '</span>'; }).join(' ');
  return '<div class="orth-box"><div class="orth-vbar"><div class="orth-box-title">الخطة الجراحية التقويمية</div><button type="button" class="hist-btn" onclick="orthPlanOpen(\'surg\')">✏️ تعديل الخطة الجراحية</button></div>'
    + orthKv('مرحلة الجراحة', c.surg_stage ? '<span class="sess-chip tone tone-' + (c.surg_stage === 'done' || c.surg_stage === 'post' ? 'green' : 'orange') + '">' + orthEsc(ORTH_SURG_STAGE[c.surg_stage] || c.surg_stage) + '</span>' : '<span class="orth-nil">—</span>')
    + orthKv('الإجراءات', procs || '<span class="orth-nil">—</span>')
    + orthKv('الحركات المخطَّطة', orthParaHtml(c.surg_moves))
    + orthKv('الجرّاح', orthTxt(c.surg_surgeon))
    + orthKv('تاريخ الجراحة', c.surg_date ? '<bdi dir="ltr">' + orthEsc(orthDate(c.surg_date)) + '</bdi>' : '<span class="orth-nil">—</span>')
    + orthKv('ملاحظات الجراحة', orthParaHtml(c.surg_notes)) + '</div>';
}
function orthSurgSync() {
  var on = !!(document.getElementById('orthSurgNeeded') || {}).checked, box = document.getElementById('orthSurgFields');
  if (box) box.style.display = on ? '' : 'none';
}
function orthPlanOpen(mode) {
  if (orthLocked()) return;
  var c = orthViewed(); if (!c) return;
  _orthEditId = c.id; _orthPlanMode = (mode === 'surg') ? 'surg' : 'plan';
  var surg = _orthPlanMode === 'surg';
  document.getElementById('orthPlanTitle').textContent = surg ? 'الخطة الجراحية التقويمية' : 'الخطة التقويمية';
  document.getElementById('orthPlanSecPlan').style.display = surg ? 'none' : '';
  document.getElementById('orthPlanSecSurg').style.display = surg ? '' : 'none';
  if (!surg) {
    orthFill('orthPlanType', ORTH_PLAN_TYPE, c.plan_type, true);
    orthFill('orthPlanAnch', ORTH_ANCH, c.plan_anchorage, true);
    document.getElementById('orthPlanExtract').value = (c.plan_extract || []).join(', ');
    document.getElementById('orthPlanGoals').value = c.plan_goals || '';
    document.getElementById('orthPlanMech').value = c.plan_mechanics || '';
    document.getElementById('orthPlanRet').value = c.plan_retention || '';
    document.getElementById('orthPlanNotes').value = c.plan_notes || '';
  } else {
    document.getElementById('orthSurgNeeded').checked = true;   /* فتحُ النافذة يعني خطةً جراحية — إلغاءُ العلامة ثم الحفظ يمسحها */
    orthFill('orthSurgStage', ORTH_SURG_STAGE, c.surg_stage, true);
    document.getElementById('orthSurgProcs').innerHTML = ORTH_SURG_KEYS.map(function (k) {
      return '<button type="button" class="hist-btn orth-done' + ((c.surg_procedures || []).indexOf(k) > -1 ? ' on' : '') + '" data-proc="' + k + '" onclick="orthDoneToggle(this)">' + orthEsc(ORTH_SURG_PROC[k]) + '</button>'; }).join('');
    document.getElementById('orthSurgMoves').value = c.surg_moves || '';
    document.getElementById('orthSurgSurgeon').value = c.surg_surgeon || '';
    document.getElementById('orthSurgDate').value = orthYmd(c.surg_date);
    document.getElementById('orthSurgNotes').value = c.surg_notes || '';
    orthSurgSync();
  }
  openModal('orthPlanModal');
}
var orthPlanSave = (typeof ppGuarded === 'function') ? ppGuarded('orthPlanSave', _orthPlanSave_inner, 'جارٍ الحفظ…') : _orthPlanSave_inner;
async function _orthPlanSave_inner() {
  if (orthLocked()) return;
  if (!_orthEditId) return;
  var val = function (id) { return (document.getElementById(id) || {}).value; }, out, surg = _orthPlanMode === 'surg';
  if (!surg) {
    out = orthPlanClean({ plan_type: val('orthPlanType'), plan_anchorage: val('orthPlanAnch'), plan_extract: val('orthPlanExtract'), plan_goals: val('orthPlanGoals'), plan_mechanics: val('orthPlanMech'),
      plan_retention: val('orthPlanRet'), plan_notes: val('orthPlanNotes') });
  } else {
    out = orthSurgClean({ surg_needed: !!document.getElementById('orthSurgNeeded').checked, surg_stage: val('orthSurgStage'),
      surg_procedures: Array.prototype.map.call(document.querySelectorAll('#orthSurgProcs .orth-done.on'), function (b) { return b.getAttribute('data-proc'); }),
      surg_moves: val('orthSurgMoves'), surg_surgeon: val('orthSurgSurgeon'), surg_date: val('orthSurgDate'), surg_notes: val('orthSurgNotes') }, orthToday());
  }
  if (out.error) {
    showToast({ tooth: '⚠️ رقم سن غير صحيح — اكتب الأسنان بترقيم FDI مثل 14, 24', tooth_many: '⚠️ عدد الأسنان كبير — راجع الأرقام', long: '⚠️ النص طويل — اختصره', date: '⚠️ تاريخ الجراحة غير صحيح',
      date_required: '⚠️ أدخل تاريخ الجراحة', future: '⚠️ تاريخ جراحة أُجريت لا يكون في المستقبل' }[out.error] || '⚠️ راجع الخطة');
    return;
  }
  var res = await window.sb.from('ortho_cases').update(out.row).eq('id', _orthEditId).eq('doctor_id', currentUser.id).select('*').single();
  if (res.error || !res.data) { showToast(orthSaveError(res.error, '⚠️ فشل حفظ الخطة')); return; }
  orthAudit('patient.ortho_case', res.data, surg ? 'الخطة الجراحية لملف التقويم' : 'خطة ملف التقويم', surg ? { op: 'surgery', needed: res.data.surg_needed, stage: res.data.surg_stage } : { op: 'plan', plan_type: res.data.plan_type });
  closeModal('orthPlanModal');
  _orthEditId = null; _orthSub = surg ? 'surg' : 'plan';
  orthAfterWrite(res.data);
  showToast(surg ? '✅ حُفظت الخطة الجراحية' : '✅ حُفظت الخطة');
}

/* ── (١٢) طباعةُ الملف (ج5) — نمطُ printRoot المتزامن داخل النقرة (iOS) ──────── */
function orthPrintHtml(c) {
  var EN = !!(window.SyI18n && window.SyI18n.lang === 'en'), T = function (a) { return (window.SyI18n && typeof window.SyI18n.t === 'function') ? window.SyI18n.t(a) : a; };   /* الطباعةُ متزامنة — تُترجم هنا لا بمراقب الصفحة */
  var info = (typeof rxClinicInfo === 'function') ? rxClinicInfo() : { clinic_name: T('العيادة'), clinic_phone: '', license_no: '' };
  var ink = 'var(--print-ink, #111111)', soft = 'var(--print-soft, #555555)', line = 'var(--print-line, #dddddd)';
  var E = orthEsc, D = function (d) { return d ? '<bdi dir="ltr">' + E(orthDate(d)) + '</bdi>' : '—'; };
  var L = function (map, v) { return (v == null || v === '') ? '—' : E(T(map[v] || String(v))); };
  var mm = function (v) { return (v == null || v === '') ? '—' : '<bdi dir="ltr">' + E(String(v)) + ' mm</bdi>'; };
  var txt = function (v) { return (v == null || v === '') ? '—' : E(v).replace(/\n/g, '<br>'); };
  var row = function (k, v) { return '<tr><td style="padding:4px 8px;border-bottom:1px solid ' + line + ';color:' + soft + ';width:38%;vertical-align:top;">' + E(T(k)) + '</td><td style="padding:4px 8px;border-bottom:1px solid ' + line + ';font-weight:700;">' + v + '</td></tr>'; };
  var sec = function (title, rows) { return '<div style="break-inside:avoid;margin-top:14px;"><div style="font-size:15px;font-weight:800;margin-bottom:4px;">' + E(T(title)) + '</div><table style="width:100%;border-collapse:collapse;font-size:13px;">' + rows.join('') + '</table></div>'; };
  var pName = (typeof patient !== 'undefined' && patient && patient.name) ? patient.name : '';
  var h = '<div class="orth-print" style="direction:' + (EN ? 'ltr' : 'rtl') + ';font-family:Cairo,Tahoma,sans-serif;color:' + ink + ';max-width:780px;margin:0 auto;padding:24px;">';
  h += '<div style="display:flex;justify-content:space-between;align-items:flex-start;border-bottom:3px solid var(--rx-accent, var(--green));padding-bottom:14px;margin-bottom:6px;">'
    + '<div>' + (typeof rxClinicLogoHtml === 'function' ? rxClinicLogoHtml(info) : '') + '<div style="font-size:24px;font-weight:800;">' + E(info.clinic_name) + '</div>' + (info.license_no ? '<div style="font-size:12px;color:' + soft + ';margin-top:2px;">' + T('رقم النقابة') + ': ' + E(info.license_no) + '</div>' : '') + '</div>'
    + '<div style="text-align:end;font-size:13px;color:' + soft + ';">' + (info.clinic_phone ? '<div>📞 ' + E(info.clinic_phone) + '</div>' : '') + (typeof rxClinicAddrHtml === 'function' ? rxClinicAddrHtml(info) : '') + '<div style="margin-top:4px;">' + D(orthToday()) + '</div></div></div>';
  h += '<div style="font-size:20px;font-weight:800;margin:12px 0 4px;">' + E(T('ملف التقويم')) + ' — ' + E(T(ORTH_STATUS[c.status].label)) + '</div>';
  h += '<div style="background:var(--print-box, #f6f6f6);border-radius:10px;padding:10px 16px;font-size:14px;"><strong>' + T('المريض') + ':</strong> ' + E(pName) + '</div>';
  var arches = orthArchKeys(c), vs = _orthVisitsMissing ? [] : orthVisitsOf(c.id, _orthVisits);
  h += sec('بيانات الملف', [
    row('الجهاز', c.appliance ? orthApplianceParts(c).map(function (p) { return (p.arch ? E(T(p.arch === 'L' ? 'سفلي' : 'علوي')) + ': ' : '') + E(T(ORTH_APPLIANCE[p.key] || p.key)) + (p.note ? ' — ' + E(p.note) : ''); }).join(' · ') : '—'),
    row('الفك', E(T(ORTH_ARCHES[c.arches] || ORTH_ARCHES.both))),
    row('بدء العلاج', D(c.started_on)),
    c.est_months ? row('المدة المتوقعة', '<bdi dir="ltr">' + E(String(c.est_months)) + '</bdi> ' + E(EN ? 'months' : 'شهراً')) : '',
    c.retention_on ? row('فك الجهاز وبدء التثبيت', D(c.retention_on)) : '',
    c.ended_on ? row(c.status === 'stopped' ? 'تاريخ التوقف' : 'نهاية العلاج', D(c.ended_on)) : '',
    c.stop_reason ? row('سبب التوقف', txt(c.stop_reason)) : '']);
  if (orthDxCount(c)) {
    h += sec('التشخيص التقويمي', [
      c.chief_complaint ? row('الشكوى الرئيسية', txt(c.chief_complaint)) : '',
      row('الصنف الهيكلي', L(ORTH_SKELETAL, c.skeletal_class)),
      row('تصنيف Angle', L(ORTH_ANGLE, c.angle_class)),
      row('الأرحاء — يمين', L(ORTH_REL, c.molar_r)) , row('الأرحاء — يسار', L(ORTH_REL, c.molar_l)),
      row('الأنياب — يمين', L(ORTH_REL, c.canine_r)), row('الأنياب — يسار', L(ORTH_REL, c.canine_l)),
      row('البروز الأفقي (Overjet)', mm(c.overjet_mm)), row('التغطية العمودية (Overbite)', mm(c.overbite_mm)),
      row('الازدحام العلوي', mm(c.crowd_u_mm)), row('الازدحام السفلي', mm(c.crowd_l_mm)),
      c.dx_summary ? row('خلاصة التشخيص', txt(c.dx_summary)) : '']);
  }
  if (orthPlanHas(c)) {
    h += sec('الخطة التقويمية', [
      row('نوع العلاج', L(ORTH_PLAN_TYPE, c.plan_type)),
      row('الأسنان المقرَّر قلعها', (c.plan_extract && c.plan_extract.length) ? '<bdi dir="ltr">' + E(c.plan_extract.join(' · ')) + '</bdi>' : '—'),
      row('الدعم التقويمي', L(ORTH_ANCH, c.plan_anchorage)),
      c.plan_goals ? row('أهداف العلاج', txt(c.plan_goals)) : '', c.plan_mechanics ? row('مراحل العلاج', txt(c.plan_mechanics)) : '',
      c.plan_retention ? row('خطة التثبيت', txt(c.plan_retention)) : '', c.plan_notes ? row('ملاحظات الخطة', txt(c.plan_notes)) : '']);
  }
  if (c.surg_needed) {
    h += sec('الخطة الجراحية التقويمية', [
      row('مرحلة الجراحة', L(ORTH_SURG_STAGE, c.surg_stage)),
      row('الإجراءات', (c.surg_procedures || []).filter(function (k) { return ORTH_SURG_PROC[k]; }).map(function (k) { return E(T(ORTH_SURG_PROC[k])); }).join(' · ') || '—'),
      c.surg_moves ? row('الحركات المخطَّطة', txt(c.surg_moves)) : '', c.surg_surgeon ? row('الجرّاح', txt(c.surg_surgeon)) : '',
      row('تاريخ الجراحة', D(c.surg_date)), c.surg_notes ? row('ملاحظات الجراحة', txt(c.surg_notes)) : '']);
  }
  var cur = [];
  var pgs = orthPartGroups(c);
  if (pgs.length) {   /* ج1 (M308): مكوّناتُ الجهاز تُطبع ولو بلا زيارات · ج4: لكل مجموعة */
    pgs.forEach(function (g) {
      var pst = orthPartState(g.view, orthSlots()), pby = orthPartTeeth(pst);
      ORTH_PART_ORDER.forEach(function (k) { if (pby[k].length) cur.push(row(ORTH_PART[k], '<bdi dir="ltr">' + E(pby[k].join(' · ')) + '</bdi>')); });
      if (pst.extras.length) cur.push(row(pgs.length > 1 ? (g.col === 'components_l' ? 'على الجهاز السفلي' : 'على الجهاز العلوي') : 'على الجهاز', pst.extras.map(function (k) { return E(T(ORTH_PART_X[k])); }).join(' · ')));
    });
    if (!vs.length && cur.length) h += sec('الجهاز على الأسنان', cur);
  }
  if (vs.length) {
    orthBrArches(c).forEach(function (a) { var w = orthCurrentWire(vs, a); if (w) cur.push(row(a === 'L' ? 'السلك السفلي الحالي' : 'السلك العلوي الحالي', '<bdi dir="ltr">' + E(w) + '</bdi>')); });
    var els = orthCurrentElastics(vs);
    if (els.length) cur.push(row('المطاط الحالي', els.map(function (e) { return E(T(ORTH_EL_KIND[e.kind] || ORTH_EL_KIND.other)) + ' — ' + E(T(ORTH_EL_SIDE[e.side] || '')) + (e.size ? ' <bdi dir="ltr">' + E(e.size) + '</bdi>' : ''); }).join('<br>')));
    if (orthBrArches(c).length) { var n = orthBrCount(c.brackets, orthBrArches(c), orthSlots()); if (n.off) cur.push(row('حاصرة ساقطة', '<bdi dir="ltr">' + E(n.offTeeth.join(' · ')) + '</bdi>')); }
    if (cur.length) h += sec('الجهاز على الأسنان', cur);
    var th = function (t) { return '<th style="text-align:start;padding:4px 6px;border-bottom:2px solid ' + soft + ';">' + E(T(t)) + '</th>'; }, td = function (v) { return '<td style="padding:4px 6px;border-bottom:1px solid ' + line + ';vertical-align:top;">' + v + '</td>'; };
    h += '<div style="margin-top:14px;"><div style="font-size:15px;font-weight:800;margin-bottom:4px;">' + E(T('الزيارات')) + ' (<bdi dir="ltr">' + vs.length + '</bdi>)</div><table style="width:100%;border-collapse:collapse;font-size:12px;"><thead><tr>'
      + th('تاريخ الزيارة') + th('السلك العلوي') + th('السلك السفلي') + th('ما تمّ') + '</tr></thead><tbody>'
      + vs.slice().reverse().map(function (v) {
        return '<tr style="break-inside:avoid;">' + td(D(v.visit_date)) + td(v.wire_u ? '<bdi dir="ltr">' + E(v.wire_u) + '</bdi>' : '—') + td(v.wire_l ? '<bdi dir="ltr">' + E(v.wire_l) + '</bdi>' : '—')
          + td(((v.done || []).filter(function (k) { return ORTH_DONE[k]; }).map(function (k) { return E(T(ORTH_DONE[k])); }).join(' · ') || '—') + (v.notes ? '<div style="color:' + soft + ';">' + txt(v.notes) + '</div>' : '')) + '</tr>';
      }).join('') + '</tbody></table></div>';
  }
  h += '<div style="margin-top:40px;display:flex;justify-content:space-between;font-size:13px;color:' + soft + ';"><div>' + T('توقيع الطبيب') + ': ____________________</div><div>' + E(info.clinic_name) + '</div></div></div>';
  return h;
}
function orthPrint() {
  var c = orthViewed(), root = document.getElementById('printRoot');
  if (!c || !root) return;
  root.innerHTML = orthPrintHtml(c);
  document.body.classList.add('printing');
  var cleanup = function () { document.body.classList.remove('printing'); window.removeEventListener('afterprint', cleanup); };
  window.addEventListener('afterprint', cleanup);
  window.print();   /* متزامنٌ داخل النقرة — iOS يمنع الطباعة من مؤقّت */
  setTimeout(cleanup, 60000);
}

/* ── (١٣) الجهازُ على المخطط الرئيسي (ج6) ───────────────────────────────── */
/* حكمُ الملف لفكٍّ — undefined: لا ملفَّ فعّالاً (الجلساتُ ترسم كما كانت) · null: لا جهازَ يُرسم على هذا الفك ·
   كائنُ علاجٍ: لونُه واسمُه من جلسة التقويم المسجّلة إن وُجدت، وإلا من علاج القائمة المطابق للجهاز. */
function orthChartFileTr(isUpper) {
  if (window.__historyMode) return undefined;
  var c0 = orthOpenCase(_orthCases), app = orthFileAppliance(c0, isUpper ? 'U' : 'L');
  if (app === undefined || app === null) return app;
  var split = orthSplit(c0), c = orthArchCase(c0, isUpper ? 'U' : 'L');   /* ج4: جهازُ هذا الفك */
  var names = (typeof orthoTreatmentNames === 'function') ? orthoTreatmentNames() : {}, side = isUpper ? 'U' : 'L', base = null;
  var L = (typeof sessions !== 'undefined' && sessions) ? sessions : [];
  for (var i = 0; i < L.length && !base; i++) {
    var s = L[i], t = s && !s.tooth_num && !s.parent_id ? names[s.type] : null;
    if (!t || orthTrIsRetainer(t) || (s.status && s.status !== 'completed' && s.status !== 'planned')) continue;
    var covers = (!s.quadrant && !s.arch) ? true : (s.arch ? s.arch === side : String(s.quadrant || '').charAt(0) === side);
    /* ج4: بملفٍّ بجهازين جلسةٌ بلا فكٍّ محدَّد تعير اسمها للفكّ الذي جهازُه من نوع علاجها وحده (orthTrFits: «تقويم شفاف» للشفاف لا للثابت) */
    if (covers && split && !s.quadrant && !s.arch && !orthTrFits(t, c.appliance)) covers = false;
    if (covers) base = t;
  }
  if (!base) {
    /* بلا جلسة: أولُ علاجٍ بالقائمة من نوع الجهاز نفسه (orthTrFits) — الموسّعُ والشفاف واللساني لا يأخذون اسم «متحرك/ثابت» (ج2)،
       و«تقويم شفاف» أو «موسّع» بالقائمة لا يصير اسماً لجهازٍ ثابت (مراجعة ج4). لا علاجَ من نوعه ⇒ اسمُ الجهاز نفسه. */
    Object.keys(names).forEach(function (k) {
      var t = names[k];
      if (base || orthTrIsRetainer(t)) return;
      if (orthTrFits(t, c.appliance)) base = t;
    });
  }
  base = base || { name: ORTH_APPLIANCE[c.appliance] || 'تقويم', fill: '#0284c7' };
  var out = {}; for (var k in base) out[k] = base[k];
  out.__orthRemovable = (app === 'removable'); out.__orthFile = c.id; out.__orthLingual = (c.appliance === 'lingual');   /* ج2: اللساني يُرسم بالمنظر الإطباقي */
  return out;
}
/* مدّةُ العلاج بشريحة الفك — من الملف حين يحكم */
function orthChartFileMonths(isUpper) {
  var t = orthChartFileTr(isUpper);
  if (t === undefined) return undefined;
  var c = orthOpenCase(_orthCases);
  return t && c && +c.est_months > 0 ? +c.est_months : null;
}
/* مراجعة ج4 (2/1/2027): نوعُ علاج التقويم من اسمه، لإعارة اسمه ولونه لجهازٍ من نوعه وحده. الترتيبُ مقصود:
   «موسّع ثابت» موسّع و«جهاز وظيفي ثابت» وظيفي قبل كلمة «ثابت» · «تقويم ثابت شفاف/خزفي» ثابت قبل «شفاف».
   الاسمُ الذي يراه الطبيب أولاً (علاجٌ أصليٌّ أعاد تسميته «تقويم شفاف» صار شفافاً)، ثم مفتاحُه، وما لا يدلّ على شيء ثابت (كما كان). */
function orthTrKindOf(s) {
  s = String(s || '');
  if (/لساني|lingual/i.test(s)) return 'lingual';
  if (/موس[ّ]?ع|توسيع|expan/i.test(s)) return 'expander';
  if (/وظيفي|function|twin.?block|activator|bionator/i.test(s)) return 'functional';
  if (/متحرك|removable|removeable/i.test(s)) return 'removable';
  if (/ثابت|fixed|خزف|سيراميك|ceramic|معدن|metal|حاصر|brace/i.test(s)) return 'fixed';
  if (/شفاف|aligner|invisalign/i.test(s)) return 'aligners';
  return '';
}
function orthTrKind(t) { return orthTrKindOf(t && t.name) || orthTrKindOf(t && t.id) || 'fixed'; }
/* هل يصلح علاجٌ من هذا النوع اسماً لهذا الجهاز؟ الوظيفيُّ يقبل «متحرك» أيضاً (كما كان: جهازٌ يُنزَع) */
function orthTrFits(t, appliance) {
  var k = orthTrKind(t);
  if (appliance === 'lingual' || appliance === 'expander' || appliance === 'aligners' || appliance === 'removable') return k === appliance;
  if (appliance === 'functional') return k === 'functional' || k === 'removable';
  return k === 'fixed';
}
/* مثبّتُ التقويم (علاجٌ من فئة التقويم باسم «مثبّت/retainer»): يُرسم سلكاً بين الأنياب بلا حاصرات */
function orthTrIsRetainer(t) { return !!(t && !t.__orthFile && /مثب[ّ]?ت|retainer/i.test((t.id || '') + ' ' + (t.name || ''))); }
/* مراجعة ج0 (31/12/2026): بلا ملفٍّ يحكم، موضعٌ لا يحمل حاصرة (قلع · غير بازغ · زرعة · دمية) يمرّ به السلكُ فقط إن وقع بين سنَّين قائمَين —
   عند طرف القوس (رحى ثالثة مقلوعة مثلاً) لا سلك، كما كان قبل ج0. السنُّ القائم true كما كان. */
function orthWireLegacy(num, slots) {
  if (!orthSlot(slots, num)) return true;
  var row = orthToothArch(num) === 'L' ? ORTH_ROW_L : ORTH_ROW_U, i = row.indexOf(+num), before = false, after = false;
  row.forEach(function (n, j) { if (orthSlot(slots, n)) return; if (j < i) before = true; if (j > i) after = true; });
  return before && after;
}
/* هل يمرّ السلكُ بهذا السن؟ الملفُّ الثابت يقف بالسلك عند آخر سنٍّ عليه حاصرة — والسنُّ اللبني بين الحدّين يمرّ به السلك (ج6) ·
   بلا حكمٍ: السنُّ القائم true كما كان والموضعُ الفارغ بقاعدة orthWireLegacy والسنُّ اللبني true */
function orthChartWireOn(num) {
  var c = orthOpenCase(_orthCases);
  if (window.__historyMode || !orthPartToothOk(num)) return true;
  if (!c || c.status !== 'active') return orthToothOk(num) ? orthWireLegacy(num, orthSlots()) : true;   /* بلا ملفٍّ يحكم: السنُّ اللبني كما كان */
  var arch = orthToothArch(num), span = orthWireSpan(c.brackets, arch, orthSlots());
  if (!span) return false;
  var i = (arch === 'L' ? ORTH_ROW_L : ORTH_ROW_U).indexOf(orthPerm(num));   /* ج6: اللبنيُّ بموضع نظيره الدائم */
  return i >= span[0] && i <= span[1];
}
/* «إخفاء التقويم» على المخطط الرئيسي: تفضيلُ هذا الجهاز (المتصفح) — يُخفي الرسمَ وحده، والبياناتُ والشرائحُ باقية */
var ORTH_HIDE_KEY = 'sy.orthoChart.hidden';
function orthChartHidden() { try { return window.localStorage.getItem(ORTH_HIDE_KEY) === '1'; } catch (e) { return false; } }
function orthChartToggleHtml() {
  var h = orthChartHidden();
  return '<button type="button" class="ortho-chip orth-chart-toggle" aria-pressed="' + (h ? 'true' : 'false') + '" onclick="orthChartToggle()">'
    + (h ? '<span>👁 إظهار التقويم</span>' : '<span>🙈 إخفاء التقويم</span>') + '</button>';
}
function orthChartToggle() {
  var h = !orthChartHidden();
  try { if (h) window.localStorage.setItem(ORTH_HIDE_KEY, '1'); else window.localStorage.removeItem(ORTH_HIDE_KEY); } catch (e) { /* تخزينٌ ممنوع: يبقى الرسمُ ظاهراً */ }
  orthChartRefresh();
  if (typeof showToast === 'function') showToast(h ? '🙈 أُخفي التقويم عن المخطط — البيانات باقية' : '👁 ظهر التقويم على المخطط');
}
/* أزواجُ المطاط المرسومة على المخطط الرئيسي — الملفُّ الفعّال بجهازٍ ثابتٍ على الفكين المعنيَّين وحده */
function orthChartElasticPairs() {
  if (window.__historyMode || _orthVisitsMissing || orthChartHidden()) return [];
  var c = orthOpenCase(_orthCases);
  if (!c || c.status !== 'active') return [];
  return orthElasticPairs(orthCurrentElastics(orthVisitsOf(c.id, _orthVisits)), orthSlots());
}
/* نقطةُ تعليق المطاط على سن: مرساةُ الحاصرة إن رُسمت، وإلا منتصفُ تاج الخلية — بإحداثيات محتوى #jawWrap */
function orthChartAnchor(wrap, wr, num) {
  var cell = wrap.querySelector('.tooth-cell[data-tooth-cell="' + num + '"]');
  if (!cell) return null;
  var a = cell.querySelector('.ortho-anchor'), r = (a || cell).getBoundingClientRect();
  if (!r.width && !r.height && !a) return null;
  var x = r.left + r.width / 2, y;
  if (a) y = r.top + r.height / 2;
  else y = orthToothArch(num) === 'U' ? r.bottom - r.height * 0.3 : r.top + r.height * 0.3;
  return [x - wr.left + wrap.scrollLeft, y - wr.top + wrap.scrollTop];
}
/* طبقةُ المطاط فوق المخطط: تُعاد كاملةً بكل رسم · بلا مطاطٍ تُزال · المخططُ مخفيٌّ (عرضٌ صفري) ⇒ تنتظر مراقبَ المقاس */
function orthChartOverlay() {
  var wrap = document.getElementById('jawWrap');
  if (!wrap) return;
  var old = wrap.querySelector('svg.orth-el-layer');
  var pairs = orthChartElasticPairs();
  if (!pairs.length) { if (old) old.remove(); return; }
  orthChartWatch(wrap);
  var wr = wrap.getBoundingClientRect();
  if (!wr.width || !wr.height) { if (old) old.remove(); return; }   /* مخفي: لا طبقةَ قديمة تبقى — المراقبُ يرسم حين يظهر */
  var W = wrap.scrollWidth, H = wrap.scrollHeight, lines = '';
  pairs.forEach(function (p) {
    var a = orthChartAnchor(wrap, wr, p[0]), b = orthChartAnchor(wrap, wr, p[1]);
    if (!a || !b) return;
    lines += '<g class="orth-el-line" data-el="' + p[0] + '-' + p[1] + '"><line x1="' + a[0].toFixed(1) + '" y1="' + a[1].toFixed(1) + '" x2="' + b[0].toFixed(1) + '" y2="' + b[1].toFixed(1) + '"/>'
      + '<circle cx="' + a[0].toFixed(1) + '" cy="' + a[1].toFixed(1) + '" r="4"/><circle cx="' + b[0].toFixed(1) + '" cy="' + b[1].toFixed(1) + '" r="4"/></g>';
  });
  var html = '<svg class="orth-el-layer" aria-hidden="true" width="' + W + '" height="' + H + '" viewBox="0 0 ' + W + ' ' + H + '">' + lines + '</svg>';
  if (old) old.outerHTML = html; else wrap.insertAdjacentHTML('beforeend', html);
}
var _orthChartRO = null, _orthChartRaf = 0;
function orthChartSchedule() {
  if (_orthChartRaf) return;
  _orthChartRaf = (window.requestAnimationFrame || function (f) { return setTimeout(f, 16); })(function () { _orthChartRaf = 0; orthChartOverlay(); });
}
/* إعادةُ الرسم عند تغيّر مقاس المخطط (ظهورُ التبويب · تدويرُ الهاتف · تبديلُ المنظر) — مراقبٌ واحد */
function orthChartWatch(wrap) {
  if (_orthChartRO || !window.ResizeObserver) return;
  _orthChartRO = new ResizeObserver(function () { orthChartSchedule(); });
  _orthChartRO.observe(wrap);
}

/* ── (١٤) المطاطُ بالزيارة (ج7 · M253): بلا تغيير · تغيير · إيقاف ─────────── */
function orthElModePick(mode) {
  if (mode !== 'keep' && mode !== 'set' && mode !== 'stop') return;
  if (_orthElMode === 'set') _orthElRows = orthElRowsRead();
  _orthElMode = mode;
  if (mode === 'set' && !_orthElRows.length) _orthElRows = [{ kind: 'class2', side: 'both', size: '', hours: '' }];
  orthElModeSync();
}
function orthElModeSync() {
  document.querySelectorAll('#orthVisitElModes [data-elmode]').forEach(function (b) {
    var on = b.getAttribute('data-elmode') === _orthElMode;
    b.classList.toggle('on', on); b.setAttribute('aria-pressed', on ? 'true' : 'false');
  });
  var box = document.getElementById('orthVisitElSet');
  if (box) box.style.display = _orthElMode === 'set' ? '' : 'none';
  if (_orthElMode === 'set') orthElRowsRender();
}

/* ── (١٥) رسمُ الزيارة والحساب (ج8 · M254) ─────────────────────────────────
   لا كتابةَ ماليةً هنا: الجلسةُ تُكتب بنافذة الجلسة القائمة (_saveSession_inner بمسارها المالي كما هو)، وخطةُ الأقساط
   بنافذتها القائمة يحفظها الطبيب بنفسه. هذا القسم يملأ النافذتين ويربط الجلسةَ الناتجة بالزيارة (ortho_visits.session_id). */
/* الزيارةُ «برسمٍ مسجّل» ما دامت جلستُه بالسجل. حذفُ الجلسة يُفرغ الربط بالقاعدة (ON DELETE SET NULL)، وسجلُّ الجلسات
   بالبطاقة كاملٌ ومحدَّثٌ بعد الحذف — فجلسةٌ غائبة عنه = ربطٌ فُرِّغ، ويعود زرُّ 💰 وخانةُ الرسم بلا إعادة تحميل (مراجعة 11/12/2026) */
function orthVisitCharged(v) { return !!orthVisitSession(v); }
function orthPriceOn(v) { return !orthVisitCharged(v); }
function orthPriceCur() { try { return orthCur(window.SyDentCurPick.read('orthVisitPrice')); } catch (e) { return 'SYP'; } }
function orthMoneyHtml(n, cur) {
  var lbl = cur === 'USD' ? '$' : 'ل.س';
  try { lbl = window.SyDentCurrency.labelOf(orthCur(cur)); } catch (e) {}
  return '<bdi dir="ltr">' + orthEsc(typeof fmt === 'function' ? fmt(n) : String(n)) + '</bdi> <span>' + orthEsc(lbl) + '</span>';
}
function orthPriceReset(v) {
  var g = document.getElementById('orthVisitPriceGroup'), inp = document.getElementById('orthVisitPrice'), note = document.getElementById('orthVisitPriceLinked');
  if (inp) inp.value = '';
  var on = orthPriceOn(v);
  if (g) g.style.display = on ? '' : 'none';
  if (note) {
    var s = on ? null : orthVisitSession(v);
    note.style.display = on ? 'none' : '';
    note.innerHTML = on ? '' : (s ? '<span>رسم الزيارة مسجّل بجلسة:</span> ' + orthMoneyHtml(s.cost, s.currency) + ' <span>— يُعدَّل من سجل الجلسات.</span>' : '<span>رسم الزيارة مسجّل بجلسة — يُعدَّل من سجل الجلسات.</span>');
  }
  try { if (on) window.SyDentCurPick.mount('orthVisitPrice'); } catch (e) {}
}
function orthVisitChargeHtml(v) {
  var s = orthVisitSession(v);
  if (s) return '<span class="sess-chip tone tone-lime orth-vfee" title="رسم الزيارة">💰 ' + orthMoneyHtml(s.cost, s.currency) + '</span>';
  return '<button type="button" class="hist-btn orth-vfee-btn" title="تسجيل رسم الزيارة" aria-label="تسجيل رسم الزيارة" onclick="orthCharge(\'' + orthEsc(v.id) + '\')">💰</button>';
}
/* رسمُ زيارة: السؤال (جلسة مستقلة · خطة أقساط · لاحقاً) ثم نافذةُ الجلسة معبّأة، وبعد حفظها الربطُ (وتعديلُ الخطة إن اختيرت) */
async function orthCharge(visitId, price, cur) {
  if (orthLocked()) return;
  var v = orthVisitById(visitId);
  if (!v) { showToast('⚠️ الزيارة لم تعد متاحة'); return; }
  if (orthVisitCharged(v)) { showToast('ℹ️ رسم هذه الزيارة مسجّل بجلسة — يُعدَّل من سجل الجلسات'); return; }
  if (typeof openSessionModal !== 'function') { showToast('⚠️ نافذة الجلسة غير متاحة'); return; }
  var plans = orthChargePlans(typeof patientPlans !== 'undefined' ? patientPlans : [], price ? cur : null);
  var choices = [{ label: 'جلسة مستقلة', sub: 'تُسجَّل بسجل الجلسات وتدخل حسابَ المريض' }];
  plans.forEach(function (pl) {
    choices.push({ label: 'إضافة لخطة الأقساط', sub: (pl.title || '') + (pl.title ? ' — ' : '') + (typeof fmt === 'function' ? fmt(pl.total) : pl.total) + ' ' + (orthCur(pl.currency) === 'USD' ? '$' : 'ل.س') });
  });
  var pick = await SyDialog.choose({ title: 'رسم زيارة التقويم', message: price ? 'كيف يُسجَّل رسمُ الزيارة؟' : 'سجّل رسمَ الزيارة بجلسة — وإن كانت للمريض خطةُ أقساط تُزاد بالمبلغ.', choices: choices, cancelText: 'لاحقاً' });
  if (pick == null) { if (price) showToast('ℹ️ الزيارة محفوظة بلا رسم — سجّله لاحقاً من زر 💰 بالزيارة'); return; }
  var plan = pick > 0 ? plans[pick - 1] : null;
  await orthChargeOpenSession(v, price, plan ? orthCur(plan.currency) : cur, plan);
}
async function orthChargeOpenSession(v, price, cur, plan) {
  try { if (cur) window.SyDentCurPick.pin('sCost', orthCur(cur)); } catch (e) {}
  openSessionModal();
  try { if (typeof populateSessionTypes === 'function') await populateSessionTypes(); } catch (e) {}   /* التعبئةُ غير منتظَرة بالفتح — ننتظرها كي لا تمسح ما نضعه */
  var set = function (id, val) { var el = document.getElementById(id); if (el) el.value = val; };
  set('sType', '_other'); set('sDesc', 'زيارة تقويم'); set('sDate', orthYmd(v.visit_date) || orthToday());
  set('sCost', price ? String(price) : '');
  var vid = v.id, pid = plan ? plan.id : null;
  window.SyAfterSessionSaveOnce = function (sess) { orthChargeLink(vid, sess, pid); };
}
async function orthChargeLink(visitId, sess, planId) {
  if (!sess || !sess.id) return;
  var res = await window.sb.from('ortho_visits').update({ session_id: sess.id }).eq('id', visitId).eq('doctor_id', currentUser.id).select('*').single();
  if (res.error || !res.data) {
    console.warn('ortho visit link failed:', res.error);
    showToast(orthIsMissingTable(res.error) ? '⚠️ الجلسة محفوظة، وربطُها بالزيارة يحتاج تحديث قاعدة البيانات' : '⚠️ الجلسة محفوظة بسجل الجلسات، وتعذّر ربطُها بالزيارة');
  } else {
    _orthVisits = _orthVisits.map(function (x) { return x.id === res.data.id ? res.data : x; });
    if (window.logAudit) window.logAudit('patient.ortho_visit', { entityType: 'patient', entityId: patientId, patientId: patientId, patientName: (typeof patient !== 'undefined' && patient && patient.name) || '',
      description: 'ربط رسم زيارة تقويم بجلسة', newValue: { op: 'charge', visit_id: res.data.id, session_id: sess.id, plan_id: planId || null } });
    orthRender();
  }
  if (!planId) return;
  var pl = (typeof patientPlans !== 'undefined' ? patientPlans : []).filter(function (x) { return x.id === planId; })[0];
  if (!pl || pl.status !== 'active') { showToast('⚠️ خطة الأقساط لم تعد نشطة — الرسم بجلسته فقط'); return; }
  if (orthCur(pl.currency) !== orthCur(sess.currency)) { showToast('⚠️ عملة الجلسة غير عملة الخطة — لم تُعدَّل الخطة'); return; }
  if (typeof openPlanModal !== 'function') return;
  openPlanModal(pl.id);
  var t = document.getElementById('planTotal');
  if (t) { t.value = String(orthPlanTotalPlus(pl.total, sess.cost)); if (typeof planRecalc === 'function') planRecalc('inst'); }
  showToast('ℹ️ زِيد إجماليُّ الخطة برسم الزيارة — راجعها واحفظ');
}
/* صندوقُ «الحساب» بالحالة: جلساتُ التقويم · رسومُ الزيارات · الأقساطُ النشطة — قراءةٌ فقط */
function orthCostBoxHtml(c) {
  var base = orthSessions(), vs = orthVisitsOf(c.id, _orthVisits);
  var fees = vs.map(function (v) { return orthVisitSession(v); }).filter(Boolean);
  var plans = orthChargePlans(typeof patientPlans !== 'undefined' ? patientPlans : [], null);
  var sum = function (rows) { var t = orthCostTotals(rows), k = Object.keys(t); return k.length ? k.map(function (cur) { return orthMoneyHtml(t[cur], cur); }).join(' <span>+</span> ') : '<span class="orth-nil">—</span>'; };
  var h = '<div class="orth-box orth-cost"><div class="orth-box-title">الحساب</div>'
    + orthKv('جلسة التقويم', base.length ? sum(base) : '<span class="orth-nil">لم تُسجَّل</span>')
    + orthKv('رسوم الزيارات', fees.length ? sum(fees) : '<span class="orth-nil">—</span>')
    + (fees.length ? orthKv('زيارات برسم', '<bdi>' + fees.length + '</bdi>') : '');
  var today = (typeof ppYmdLocal === 'function') ? ppYmdLocal() : orthToday();
  plans.forEach(function (pl) {
    var k = (typeof ppPlanCalc === 'function') ? ppPlanCalc(pl, (typeof payments !== 'undefined' ? payments : []), today) : null;
    h += orthKv('خطة الأقساط', '<span data-i18n-skip>' + orthEsc(pl.title || '') + '</span>' + (pl.title ? ' · ' : '')
      + (k ? orthMoneyHtml(k.covered, pl.currency) + ' <span>/</span> ' : '') + orthMoneyHtml(pl.total, pl.currency)
      + (k ? ' <span class="orth-sub">(<bdi>' + k.k + '/' + k.count + '</bdi> <span>قسط</span>)</span>' : ''));
  });
  h +=   /* بوضع القراءة يُخفيه سطرُ CSS المولَّد، وبالعرض التاريخي يردّه orthLocked */
    '<div class="orth-vbar"><button type="button" class="hist-btn" onclick="orthPlanFromFile()">' + (plans.length ? '✏️ تعديل خطة الأقساط' : '💰 خطة أقساط للتقويم') + '</button></div>';
  return h + '<div class="orth-hint">المبالغُ من سجل الجلسات وخطة الأقساط — تُعدَّل من هناك.</div></div>';
}
/* خطةُ أقساط من الملف: النشطةُ تُفتح للتعديل، وإلا جديدةٌ معبّأة (العنوان · إجماليُّ جلسة التقويم · عددُ الأقساط = المدّةُ المتوقعة) */
function orthPlanFromFile() {
  if (orthLocked()) return;
  if (typeof openPlanModal !== 'function') return;
  var plans = orthChargePlans(typeof patientPlans !== 'undefined' ? patientPlans : [], null);
  if (plans.length) { openPlanModal(plans[0].id); return; }
  var c = orthViewed(), t = orthCostTotals(orthSessions()), cur = t.SYP ? 'SYP' : (t.USD ? 'USD' : null);
  try { if (cur) window.SyDentCurPick.pin('planTotal', cur); } catch (e) {}
  openPlanModal(null);
  var set = function (id, val) { var el = document.getElementById(id); if (el) el.value = val; };
  set('planTitle', 'تقويم الأسنان');
  if (cur) set('planTotal', String(t[cur]));
  if (cur && c && c.est_months) { set('planCount', String(c.est_months)); if (typeof planRecalc === 'function') planRecalc('count'); }
}
