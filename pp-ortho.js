/* ═══════════════════════════════════════════════════════════════════════════
   SyDent — pp-ortho.js (M243 · ج1): ملفُّ التقويم ببطاقة المريض
   ───────────────────────────────────────────────────────────────────────────
   الطلب (المالك، 9 كانون الأول 2026): «ملف التقويم» على نموذج إعلان Dentlac. التقويمُ كان جلسةَ فكٍّ بمدّتها وسلكاً
   واحداً مرسوماً على المخطط إلى الأبد: بلا تشخيصٍ تقويمي، بلا حالةٍ للعلاج، وبلا نهايةٍ له.
   المراجعة: Dentrix Ascend (تبويب Ortho: ملخّص · شريط تقدّم من تاريخَي البداية والنهاية · تشخيصٌ بقوالب) ·
   OrthoTrac (بطاقة العلاج) · Ortho2 Edge Cloud (Treatment Hub) · Cloud 9 · Dentally (تقييمٌ بتبويبٍ مستقل: Overjet/Overbite).

   النموذج (migrations/243_ortho_cases.sql):
   • ortho_cases: صفٌّ لكل مسارٍ تقويمي للمريض — حالتُه (قيد الدراسة ← علاج فعّال ← تثبيت ← منتهٍ، أو متوقف) وتواريخُه
     وجهازُه وتشخيصُه. ملفٌّ مفتوح واحد لكل مريض (فهرسٌ فريد بالقاعدة)؛ المنتهي والمتوقف يبقيان تاريخاً.
   • توثيقٌ سريري بحت: لا يكتب بـledger_sessions ولا يقرؤه أيُّ حسابٍ مالي — جلسةُ التقويم ودفعاتُها كما هي (قيدُ المالك).
   • المخطط: بلا ملفٍّ السلكُ كما كان حرفياً. بملفٍّ: السلكُ يُرسم ما دام الملفُّ «قيد الدراسة» أو «فعّالاً»، ويختفي بعد
     فكّ الجهاز (تثبيت · منتهٍ · متوقف) — إلا لجلسة تقويمٍ سُجّلت بعد ذلك التاريخ (مسارٌ جديد لم يُفتح ملفُّه بعد).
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
/* حدودُ القياسات (ملم) — مرآةُ قيود الهجرة 243 */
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

/* ── (٢) الحالة والتحميل ─────────────────────────────────────────────────── */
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
    var r = await window.sb.from('ortho_cases').select('*').eq('patient_id', patientId).order('created_at', { ascending: false });
    if (r && !r.error && Array.isArray(r.data)) { _orthCases = r.data; _orthMissing = false; failed = false; }
    else { _orthMissing = !!(r && r.error && orthIsMissingTable(r.error)); if (_orthMissing) failed = false; else console.warn('ortho load failed:', r && r.error); }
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
function orthMonthsHtml(n) { return '<bdi class="orth-num" dir="ltr">' + orthEsc(String(n)) + '</bdi> <span data-en="months">شهر</span>'; }   /* «شهر» بالقاموس المشترك = Month */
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
  _orthSub = (name === 'dx' || name === 'ceph') ? name : 'summary';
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
    + '</div></div>';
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
    var span = (c.started_on ? orthDate(c.started_on) : '—') + ' ← ' + (c.ended_on ? orthDate(c.ended_on) : '…');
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
  if (!c) {
    if (acts) acts.innerHTML = '';
    if (_orthMissing) { body.innerHTML = '<div class="empty"><div class="empty-icon">⚠️</div><div>ملف التقويم يحتاج تحديث قاعدة البيانات — حدّث الصفحة وأعد المحاولة</div></div>'; return; }
    if (_orthFailed) { body.innerHTML = '<div class="empty"><div class="empty-icon">📶</div><div>تعذّر تحميل ملف التقويم — تحقق من الاتصال ثم حدّث الصفحة</div></div>'; return; }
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
  body.innerHTML = (_orthSub === 'dx' ? orthDxHtml(c) : orthSummaryHtml(c)) + orthHistoryHtml(c);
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
  var ok = await SyDialog.confirm({ title: 'حذف ملف التقويم', message: 'يُحذف الملف وتشخيصه نهائياً.\nجلسات التقويم ودفعاتها في سجل الجلسات لا تتأثر.', confirmText: 'حذف الملف', danger: true });
  if (!ok) return;
  var res = await window.sb.from('ortho_cases').delete().eq('id', c.id).eq('doctor_id', currentUser.id).select('id');
  if (res.error || !res.data || !res.data.length) { showToast(orthSaveError(res.error, '⚠️ فشل حذف ملف التقويم')); return; }
  orthAudit('patient.ortho_case', c, 'حذف ملف التقويم', { op: 'delete' });
  _orthSub = 'summary';
  orthAfterWrite(null, c.id);
  showToast('🗑 حُذف ملف التقويم');
}
