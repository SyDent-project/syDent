/* ════════════════════════════════════════════════════════════════════════════
   SyDent — pp-implant-file.js (ج2 · 20/12/2026): ملفُّ الزرع ببطاقة المريض
   ────────────────────────────────────────────────────────────────────────────
   الطلب (المالك، 19–20/12/2026): تبويبٌ/سجلٌّ للزرع على نموذج «ملف التقويم» — «ابدا ج٢ على توصياتك».
   المراجعة (مرتان): CareStack Implant Tracker (سجلٌّ لكل زرعة بتواريخ محطّاتها: القلع · الطعم · الزرع · الكشف · الاكتمال · الإزالة،
   وخطٌّ زمني «ماذا · متى · مَن») · DSN (بطاقةُ الزرعة: الحالة «Osseointegrated» · الموعدُ التالي «Stage 2 due») · Sensei Cloud و WinOMS
   (بياناتُ الزرعة: الشركة · المرجع · اللوت · المقاس · تاريخا الوضع والإزالة) · OsstellConnect (الزرعةُ على مخطط الأسنان) ·
   Straumann Implant Registry (المتابعاتُ المتأخرة).

   النموذج — بلا هجرة ولا جدولٍ جديد: الملفُّ **قراءةٌ** لما هو مسجَّل أصلاً، فلا شيءَ يُدخَل مرتين:
   • المخطط (teeth_status): أيُّ سنٍّ مزروع وحالتُه (مخطّط · منجز · موجود مسبقاً).
   • الجلسات (ledger_sessions): القلع · «طعم عظمي (حفاظ سنخ)» · الزراعة على السن، وخدماتُ الموقع (طعم · غشاء · رفع جيب · طعم لثوي ·
     تاج على زرعة — M281) وزياراتُ المتابعة تحت كلٍّ منها (فك القطب · كشف الزرعة · مشكّل لثة · طبعة · تركيب الدعامة · تركيب التاج).
   • سجلُّ الزرعة (implant_log — M91): الشركة · المقاس · Ref · Lot، بنافذته القائمة.
   • طلباتُ المخبر المربوطة بجلسات الموقع.
   المرحلةُ والخطوةُ التالية تُحسبان من ذلك (لا حقلَ حالةٍ يُكتب): مخطّطة ← اندماج عظمي ← مشكّل لثة ← مكتملة بتاجها؛ والزرعةُ
   «الموجودة مسبقاً» (أو «المحوّلة») بلا جلسةٍ عندنا تبقى كذلك، والتي فوقها جهازٌ متحرك «تحمل جهازاً متحركاً» (لا تاجَ يُنتظر). لا عتباتِ أسابيعَ سريرية: يُعرض كم مضى على الوضع والقرارُ للطبيب.
   مواقعُ عليها خدماتٌ ولم تُزرع بعد تظهر بقسم «مواقع قيد التحضير».
   التبويبُ يظهر لمريضٍ له زرعةٌ على المخطط أو موقعٌ قيد التحضير وحده (قرار المالك 19/12). صفرُ كتابةٍ من هذا الملف: الأزرارُ
   تفتح النوافذَ القائمة (زيارةُ متابعة · خدمةٌ على الموقع · سجلُّ الزرعة).
   العرضُ التاريخي: الجلساتُ حتى تاريخ العرض وحدها (قاعدةُ crownOf).
   القسمُ الأول دوالٌّ نقيّة (بلا DOM) يُبرهَن بـnode (scripts/prove-implant-file.js)؛ المعرّفات والأصناف ببادئة imf.
   ج3 (الدعامة · الفشل/الإزالة) و ج4 (بطاقةُ الزرعة للمريض · Lot↔المخزون · التقرير) جولتان لاحقتان.
   ════════════════════════════════════════════════════════════════════════════ */

/* ── (١) النقيّ ─────────────────────────────────────────────────────────── */
var IMF_STAGE = {
  planned:   { label: 'مخطّطة',        tone: 'red',    en: 'Planned' },
  healing:   { label: 'اندماج عظمي',   tone: 'orange', en: 'Osseointegration' },
  uncovered: { label: 'مشكّل لثة',     tone: 'blue',   en: 'Healing abutment' },
  restored:  { label: 'مكتملة بتاجها', tone: 'green',  en: 'Restored' },
  overdenture: { label: 'تحمل جهازاً متحركاً', tone: 'green', en: 'Carries a denture' },   /* «جهاز فوق الزرعات» (pp-denture.js) — لا تاجَ يُنتظر */
  existing:  { label: 'موجودة مسبقاً', tone: 'gray',   en: 'Pre-existing' },
  referred:  { label: 'محوّلة',        tone: 'yellow', en: 'Referred' }                    /* حالةُ المخطط «محوّل» بلا جلسة زراعة عندنا */
};
/* محطّاتُ الزرعة بالترتيب (نموذج CareStack: تواريخُ القلع · الطعم · الزرع · الكشف · الاكتمال) */
var IMF_MILESTONES = [['extraction', 'قلع', 'Extraction'], ['graft', 'طعم', 'Graft'], ['placed', 'زرع', 'Placed'], ['uncover', 'كشف', 'Uncovered'], ['crown', 'تاج', 'Crown']];
/* زيارةُ متابعةٍ تعني أن الزرعة كُشفت ووُضع مشكّلُ اللثة (خطواتُ FU_STEPS.implantology — pp-followup.js) */
var IMF_UNCOVER = /كشف الزرعة|مشكّل لثة/;
var IMF_VISIT = 'زيارة متابعة';   /* زيارةٌ بلا خطوةٍ مكتوبة */
var IMF_KIND_ICON = { extraction: '🦷', socket: '🧱', graft: '🧱', membrane: '🩹', sinus: '🧱', soft: '🩹', implant: '🦴', crown: '👑', other: '🦴', visit: '🔁' };
var IMF_GRAFT_KINDS = { socket: 1, graft: 1, sinus: 1 };
var IMF_HINT = {
  planned: 'وضع الزرعة',
  healing: 'كشف الزرعة ووضع مشكّل اللثة بعد اكتمال الاندماج',
  uncovered: 'الطبعة ثم «تاج على زرعة»',
  restored: 'مراجعة دورية',
  overdenture: 'مراجعة دورية',
  existing: '',
  referred: ''
};

function imfYmd(d) { var s = String(d == null ? '' : d).slice(0, 10); return /^\d{4}-\d{2}-\d{2}$/.test(s) ? s : ''; }
function imfMs(s) { return Date.parse((s && s.created_at) || '') || 0; }
function imfTooth(v) { var n = parseInt(v, 10); return (n >= 11 && n <= 48 && n % 10 >= 1 && n % 10 <= 8) ? n : 0; }
/* موقعُ جلسةِ خدمةٍ (فكٌّ بلا سن + implant_site) — مرآةُ isvSite */
function imfSite(s) { return (s && !s.tooth_num) ? imfTooth(s.implant_site) : 0; }
function imfDays(from, to) {
  var a = Date.parse(imfYmd(from) + 'T12:00:00Z'), b = Date.parse(imfYmd(to) + 'T12:00:00Z');
  return (a && b) ? Math.round((b - a) / 86400000) : null;
}
/* «منذ 3 أيام» · «منذ أسبوعين» · «منذ 14 أسبوعاً» — كم مضى على وضع الزرعة (الاندماجُ يُقاس بالأسابيع) */
function imfAgo(days) {
  if (days == null || days < 0) return '';
  if (days === 0) return 'اليوم';
  if (days === 1) return 'منذ يوم';
  if (days === 2) return 'منذ يومين';
  if (days < 7) return 'منذ ' + days + ' أيام';
  var w = Math.floor(days / 7);
  if (w === 1) return 'منذ أسبوع';
  if (w === 2) return 'منذ أسبوعين';
  return 'منذ ' + w + (w <= 10 ? ' أسابيع' : ' أسبوعاً');
}
/* النصُّ الإنجليزي نفسُه (data-en): كلماتُ المدّة مفردةً خارج القاموس المشترك */
function imfAgoEn(days) {
  if (days == null || days < 0) return '';
  if (days === 0) return 'today';
  if (days < 7) return days === 1 ? '1 day ago' : days + ' days ago';
  var w = Math.floor(days / 7);
  return w === 1 ? '1 week ago' : w + ' weeks ago';
}
/* العرضُ التاريخي: المنجزةُ حتى تاريخ العرض، والمخطّطةُ المُنشأةُ حتى ذلك اليوم (قاعدةُ isvCrownOf) */
function imfSeen(s, hist) {
  if (!s) return false;
  if (!hist) return true;
  var st = s.status || 'completed';
  var d = imfYmd(st === 'planned' ? (s.created_at || s.date) : s.date);
  return !d || d <= hist;
}
/* ترتيبُ الخط الزمني: بالتاريخ ثم بلحظة الإنشاء؛ زيارةُ المتابعة بعد أساسيتها بيومها */
function imfSortEvents(list) {
  return list.slice().sort(function (a, b) {
    if (a.date !== b.date) return a.date < b.date ? -1 : 1;
    if (a.kid !== b.kid) return a.kid ? 1 : -1;
    return a.ms - b.ms;
  });
}
/* ملفُّ موقعٍ واحد n. env: { sessions, kind(s) ⇒ 'implant'|'extraction'|'socket'|'graft'|'membrane'|'sinus'|'soft'|'crown'|'other'|'',
   log, labs, today, hist }. chart = { status, planned } للسن المزروع، أو null لموقعٍ قيد التحضير. */
function imfSiteFile(n, chart, env) {
  var tn = String(n), hist = env.hist || '', all = env.sessions || [], kindOf = env.kind;
  var bases = [], byId = {};
  all.forEach(function (s) {
    if (!s || s.parent_id || !imfSeen(s, hist)) return;
    var k = '';
    if (imfSite(s) === n) k = kindOf(s) || 'other';
    else if (String(s.tooth_num || '') === tn) { k = kindOf(s); if (k !== 'implant' && k !== 'extraction' && k !== 'socket') k = ''; }
    if (!k) return;
    var e = { id: s.id, kid: false, kind: k, date: imfYmd(s.date), ms: imfMs(s), status: (s.status || 'completed') === 'planned' ? 'planned' : 'completed',
      label: String(s.type || ''), mat: s.implant_mat || '', provider_id: s.provider_id || null, fu: s.followup_state || '', base: null, step: '' };
    bases.push(e); byId[s.id] = e;
  });
  var kids = [];
  all.forEach(function (s) {
    if (!s || !s.parent_id || !byId[s.parent_id] || !imfSeen(s, hist)) return;
    var b = byId[s.parent_id];
    kids.push({ id: s.id, kid: true, kind: 'visit', date: imfYmd(s.date), ms: imfMs(s), status: (s.status || 'completed') === 'planned' ? 'planned' : 'completed',
      label: b.label, mat: '', provider_id: s.provider_id || null, fu: '', base: b.id, baseKind: b.kind, step: String(s.description || '').replace(/\s+/g, ' ').trim() });
  });
  /* الزرعةُ الحالية: أحدثُ جلسةِ زراعةٍ على السن (مرآةُ isvImplantSince) — ما سُجّل من تيجانٍ قبلها لزرعةٍ سابقة */
  var cur = null;
  bases.forEach(function (e) { if (e.kind === 'implant' && (!cur || e.ms > cur.ms)) cur = e; });
  var since = cur ? cur.ms : 0;
  var placed = (cur && cur.status === 'completed') ? cur.date : '';
  var logRows = (env.log || []).filter(function (r) { return r && String(r.tooth_num) === tn; });
  if (!placed && !cur) { for (var i = 0; i < logRows.length; i++) { if (imfYmd(logRows[i].placed_at)) { placed = imfYmd(logRows[i].placed_at); break; } } }
  if (hist && placed && placed > hist) placed = '';
  var crown = null;
  bases.forEach(function (e) {
    if (e.kind !== 'crown' || (since && e.ms && e.ms < since)) return;
    if (e.status === 'completed') { if (!crown || crown.status !== 'completed' || e.ms > crown.ms) crown = e; }
    else if (!crown) crown = e;
  });
  var uncover = '';
  kids.forEach(function (k) {
    if (k.status !== 'completed' || !IMF_UNCOVER.test(k.step) || !k.date) return;
    if (placed && k.date < placed) return;
    if (!uncover || k.date < uncover) uncover = k.date;
  });
  var ext = '', graft = '', grafts = 0;
  bases.forEach(function (e) {
    if (e.status !== 'completed' || !e.date) return;
    if (e.kind === 'extraction' && (!placed || e.date <= placed) && e.date > ext) ext = e.date;
    if (IMF_GRAFT_KINDS[e.kind]) { grafts++; if (!graft || e.date < graft) graft = e.date; }
  });
  var stage = '';
  if (chart) {
    if (chart.planned) stage = 'planned';
    else if (crown && crown.status === 'completed') stage = 'restored';
    else if (chart.denture) stage = 'overdenture';
    else if (!cur && (chart.status === 'existing_current' || chart.status === 'existing_other')) stage = 'existing';
    else if (!cur && chart.status === 'referred') stage = 'referred';
    else if (uncover) stage = 'uncovered';
    else stage = 'healing';
  }
  /* التالي: ما هو مخطّطٌ فعلاً على الموقع (زيارةٌ بتاريخها أولاً، ثم بندٌ مخطّط)، وإلا تلميحُ المرحلة */
  var pk = kids.filter(function (k) { return k.status === 'planned'; }).sort(function (a, b) { return a.date < b.date ? -1 : (a.date > b.date ? 1 : a.ms - b.ms); });
  var pb = bases.filter(function (e) { return e.status === 'planned'; }).sort(function (a, b) {
    var ai = a.kind === 'implant' ? 0 : 1, bi = b.kind === 'implant' ? 0 : 1;
    return ai !== bi ? ai - bi : a.ms - b.ms;
  });
  var next = null;
  if (pk.length) next = { planned: true, kid: true, text: pk[0].step || IMF_VISIT, of: pk[0].label, date: pk[0].date, id: pk[0].id };
  else if (pb.length) next = { planned: true, kid: false, text: pb[0].label, of: '', date: '', id: pb[0].id };
  else if (stage && IMF_HINT[stage]) next = { planned: false, kid: false, text: IMF_HINT[stage], of: '', date: '', id: null };
  var labsBy = {};
  (env.labs || []).forEach(function (lo) { if (lo && lo.session_id && byId[lo.session_id] && lo.status !== 'rejected') (labsBy[lo.session_id] = labsBy[lo.session_id] || []).push(lo); });
  var days = (placed && stage !== 'planned') ? imfDays(placed, env.today) : null;
  return {
    n: n, chart: chart || null, stage: stage, placed: placed, days: (days != null && days >= 0) ? days : null,
    cur: cur, crown: crown, since: since,
    miles: { extraction: ext, graft: graft, grafts: grafts, placed: placed, uncover: uncover,
      crown: (crown && crown.status === 'completed') ? crown.date : '', crownPlanned: !!(crown && crown.status === 'planned') },
    events: imfSortEvents(bases.concat(kids)), next: next, log: logRows, labs: labsBy,
    /* زيارةُ المتابعة تُفتح على جلسة الزرعة المنجزة (fuCanFollow)؛ قبلها على آخر خدمةِ موقعٍ منجزة */
    fuBase: (cur && cur.status === 'completed') ? cur.id : ((bases.filter(function (e) { return e.status === 'completed' && e.kind !== 'extraction'; }).sort(function (a, b) { return b.ms - a.ms; })[0] || {}).id || null)
  };
}
/* الملفُّ كله. env.teeth = [{ n, status, planned }] للأسنان المزروعة على المخطط.
   ⇒ { implants: [ملف…] بترتيب رقم السن, sites: [ملف…] مواقعُ عليها خدماتٌ ولا زرعةَ على المخطط } */
function imfBuild(env) {
  var hist = env.hist || '', seen = {}, implants = [], sites = [];
  (env.teeth || []).forEach(function (t) {
    var n = imfTooth(t && t.n);
    if (!n || seen[n]) return;
    seen[n] = 1;
    implants.push(imfSiteFile(n, { status: t.status || 'completed', planned: !!t.planned, denture: !!t.denture }, env));
  });
  var prep = {};
  (env.sessions || []).forEach(function (s) {
    var n = imfSite(s);
    if (n && !seen[n] && !s.parent_id && imfSeen(s, hist)) prep[n] = 1;
  });
  Object.keys(prep).forEach(function (k) { sites.push(imfSiteFile(parseInt(k, 10), null, env)); });
  var byN = function (a, b) { return a.n - b.n; };
  return { implants: implants.sort(byN), sites: sites.sort(byN) };
}
function imfHas(model) { return !!(model && (model.implants.length || model.sites.length)); }

/* ── (٢) القراءةُ من الصفحة ──────────────────────────────────────────────── */
function imfEsc(v) { return (typeof escapeHtml === 'function') ? escapeHtml(v) : String(v == null ? '' : v).replace(/[&<>"']/g, function (c) { return '&#' + c.charCodeAt(0) + ';'; }); }
function imfDate(d) { return d ? ((typeof fmtD === 'function') ? fmtD(d) : String(d)) : ''; }
function imfKind(s) {
  if (imfSite(s)) {
    var t = (s.treatment_key && typeof getTreatment === 'function') ? getTreatment(s.treatment_key) : null;
    return (window.SyImplantSvc && window.SyImplantSvc.kind && window.SyImplantSvc.kind(t)) || 'other';
  }
  var k = (typeof sessionTreatmentKey === 'function') ? sessionTreatmentKey(s) : s.treatment_key;
  if (typeof isImplantKey === 'function' && isImplantKey(k)) return 'implant';
  if (typeof isExtractionKey === 'function' && isExtractionKey(k)) return 'extraction';
  if (window.SyImplantSvc && k && k === window.SyImplantSvc.SOCKET_KEY) return 'socket';
  return '';
}
function imfChartTeeth() {
  var out = [];
  if (typeof teethMap === 'undefined' || !teethMap || typeof isImplant !== 'function') return out;
  Object.keys(teethMap).forEach(function (k) {
    var n = imfTooth(k);
    if (!n || String(n) !== String(k) || !isImplant(n)) return;
    var sm = teethMap[k] || {};
    out.push({ n: n, status: (sm.__status && sm.__status.WHOLE) || 'completed', planned: typeof implantRowsAllPlanned === 'function' && implantRowsAllPlanned(n),
      denture: !!(window.SyDenture && window.SyDenture.has && window.SyDenture.has(n)) });
  });
  return out;
}
function imfModel() {
  return imfBuild({
    teeth: imfChartTeeth(),
    sessions: (typeof sessions !== 'undefined' && sessions) ? sessions : [],
    kind: imfKind,
    log: (typeof implantLogCache !== 'undefined' && implantLogCache) ? implantLogCache : [],
    labs: (typeof labOrders !== 'undefined' && labOrders) ? labOrders : [],
    today: (typeof toDay === 'function') ? toDay() : new Date().toISOString().slice(0, 10),
    hist: window.__historyMode ? imfYmd((typeof historyDate !== 'undefined' && historyDate) || '') : ''
  });
}
function imfProvName(id) {
  if (!id || typeof CLINIC_DOCTORS === 'undefined' || !Array.isArray(CLINIC_DOCTORS)) return '';
  for (var i = 0; i < CLINIC_DOCTORS.length; i++) if (CLINIC_DOCTORS[i].id === id) return String(CLINIC_DOCTORS[i].name || '');
  return '';
}
function imfRef(n) { return (typeof toothRef === 'function') ? toothRef(n) : String(n); }

/* ── (٣) الرسم ───────────────────────────────────────────────────────────── */
function imfChip(text, tone, en) { return '<span class="imf-chip tone tone-' + tone + '"' + (en ? ' data-en="' + imfEsc(en) + '"' : '') + '>' + imfEsc(text) + '</span>'; }
function imfManyDoctors() { return typeof CLINIC_DOCTORS !== 'undefined' && Array.isArray(CLINIC_DOCTORS) && CLINIC_DOCTORS.length > 1; }
function imfMilesHtml(f) {
  var m = f.miles, h = '<div class="imf-miles" role="list">';
  IMF_MILESTONES.forEach(function (d) {
    var key = d[0], date = m[key], on = !!date, note = '';
    if (key === 'graft' && m.grafts > 1) note = '<span class="imf-mile-note"> ×' + m.grafts + '</span>';
    if (key === 'crown' && !on && m.crownPlanned) note = '<span class="imf-mile-note" data-en=" (planned)"> (مخطّط)</span>';
    h += '<div class="imf-mile' + (on ? ' on' : '') + '" data-imf-mile="' + key + '" role="listitem"><span class="imf-mile-dot" aria-hidden="true"></span>'
      + '<span class="imf-mile-name"><span data-en="' + d[2] + '">' + d[1] + '</span>' + note + '</span>'
      + '<span class="imf-mile-date">' + (on ? imfEsc(imfDate(date)) : '—') + '</span></div>';
  });
  return h + '</div>';
}
function imfSpecHtml(f) {
  if (!f.chart) return '';
  var r = f.log[0], spec = (r && typeof _implantSpecLine === 'function') ? _implantSpecLine(r) : '';
  return '<div class="imf-spec"><span class="imf-spec-lbl">بيانات الزرعة:</span> '
    + (spec || '<span class="imf-muted">غير مسجّلة بعد</span>')
    + (f.log.length > 1 ? ' <span class="imf-muted">(+' + (f.log.length - 1) + ')</span>' : '') + '</div>';
}
function imfEventHtml(e, f) {
  var icon = IMF_KIND_ICON[e.kind] || '🦴', title, sub = '';
  if (e.kid) { title = e.step || IMF_VISIT; sub = e.label; }
  else {
    title = e.label || 'جلسة';
    var ml = (e.mat && window.SyImplantSvc) ? window.SyImplantSvc.matLabel(e.mat) : '';
    if (ml) sub = ml;
  }
  /* «مَن»: اسمُ الطبيب بالسطر حين بالعيادة أكثرُ من طبيب (عيادةُ الطبيب الواحد: الاسمُ برأس البطاقة يكفي) */
  var prov = imfManyDoctors() ? imfProvName(e.provider_id) : '', labs = f.labs[e.id] || [], labHtml = '';
  /* بندٌ مخطّط (غيرُ زيارة): تاريخُه تاريخُ وضعه بالخطة لا موعدُه ⇒ لا يُعرض؛ الزيارةُ المخطّطة تاريخُها موعدُها */
  var when = (e.status === 'planned' && !e.kid) ? '' : e.date;
  labs.forEach(function (lo) {
    var st = (typeof LAB_STATUSES !== 'undefined' && LAB_STATUSES[lo.status]) ? LAB_STATUSES[lo.status] : null;
    labHtml += '<div class="imf-ev-lab"><span>🧪 طلب مخبر</span>' + (lo.work_type ? ': <span>' + imfEsc(lo.work_type) + '</span>' : '') + (st ? ' — <span>' + imfEsc(st.ar) + '</span>' : '') + '</div>';
  });
  return '<div class="imf-ev' + (e.status === 'planned' ? ' planned' : '') + (e.kid ? ' kid' : '') + '" data-imf-ev="' + imfEsc(e.id) + '">'
    + '<span class="imf-ev-date">' + (when ? imfEsc(imfDate(when)) : '—') + '</span>'
    + '<span class="imf-ev-main"><span class="imf-ev-title"><span aria-hidden="true">' + icon + '</span> <span' + (title === IMF_VISIT ? ' data-en="Follow-up visit"' : '') + '>' + imfEsc(title) + '</span></span>'
    + (sub ? '<span class="imf-ev-sub">' + (e.kid ? '<span data-en="Follow-up of">متابعة</span>: ' : '') + '<span>' + imfEsc(sub) + '</span></span>' : '')
    + (prov ? '<span class="imf-ev-prov">' + imfEsc(prov) + '</span>' : '')
    + labHtml + '</span>'
    + (e.status === 'planned' ? imfChip('مخطّط', 'red', 'Planned') : '')
    + '</div>';
}
function imfNextHtml(f) {
  var x = f.next;
  if (!x) return '';
  var t = x.planned
    ? '<b>التالي بالخطة:</b> <span class="imf-next-what"' + (x.text === IMF_VISIT ? ' data-en="Follow-up visit"' : '') + '>' + imfEsc(x.text) + '</span>' + (x.of && x.kid ? ' <span class="imf-muted">(<span>' + imfEsc(x.of) + '</span>)</span>' : '')
      + (x.date ? ' — <span class="imf-next-date">' + imfEsc(imfDate(x.date)) + '</span>' : '')
    : '<b>الخطوة التالية:</b> <span class="imf-next-what">' + imfEsc(x.text) + '</span>';
  return '<div class="imf-next' + (x.planned ? ' planned' : '') + '">' + t + '</div>';
}
function imfActionsHtml(f) {
  if (window.__historyMode) return '';
  var h = '<div class="sy-acts imf-acts">';
  /* المعالجاتُ القائمة نفسُها (مصنَّفةٌ بحارس وضع القراءة): fuOpen كتابةٌ تُخفى بالقراءة · البقيةُ محروسةٌ بأول سطرها وموسومةٌ data-sub-write */
  if (f.fuBase) h += '<button type="button" class="sy-act" data-imf-act="fu" onclick="fuOpen(\'' + imfEsc(f.fuBase) + '\')">🔁 زيارة متابعة</button>';
  h += '<button type="button" class="sy-act" data-imf-act="svc" data-sub-write onclick="isvFromTooth(' + f.n + ')">➕ خدمة على الموقع</button>';
  if (f.chart) h += '<button type="button" class="sy-act" data-imf-act="log" data-sub-write onclick="openImplantLog(\'' + f.n + '\')">🦴 سجل الزرعة</button>';
  else h += '<button type="button" class="sy-act" data-imf-act="tooth" onclick="openToothModal(' + f.n + ', \'WHOLE\')">🦷 فتح السن</button>';
  return h + '</div>';
}
function imfCardHtml(f) {
  var st = f.stage ? IMF_STAGE[f.stage] : null, prov = f.cur ? imfProvName(f.cur.provider_id) : '';
  var ago = (f.days != null && (f.stage === 'healing' || f.stage === 'uncovered')) ? imfAgo(f.days) : '';
  var h = '<div class="imf-card" data-imf-tooth="' + f.n + '"' + (f.stage ? ' data-imf-stage="' + f.stage + '"' : ' data-imf-prep="1"') + '>'
    + '<div class="imf-card-head">'
    + '<span class="imf-tooth"><span aria-hidden="true">' + (f.chart ? '🦴' : '📍') + '</span> <span data-en="' + (f.chart ? 'Tooth ' : 'Site ') + f.n + '">' + (f.chart ? 'السن ' : 'الموقع ') + imfEsc(imfRef(f.n)) + '</span></span>'
    + (st ? imfChip(st.label, st.tone, st.en) : imfChip('قيد التحضير', 'purple', 'In preparation'))
    + (ago ? '<span class="imf-ago" title="المدّة منذ وضع الزرعة" data-en="' + imfEsc(imfAgoEn(f.days)) + '">' + imfEsc(ago) + '</span>' : '')
    + (prov ? '<span class="imf-prov">' + imfEsc(prov) + '</span>' : '')
    + '</div>';
  if (f.chart) h += imfMilesHtml(f) + imfSpecHtml(f);
  h += imfNextHtml(f);
  h += '<div class="imf-events">';
  if (f.events.length) f.events.forEach(function (e) { h += imfEventHtml(e, f); });
  else h += '<div class="imf-empty-row">لا جلسات مسجّلة على هذا الموقع — الزرعة مسجّلة على المخطط وحده.</div>';
  h += '</div>' + imfActionsHtml(f) + '</div>';
  return h;
}
var _imfSig = null;
function imfSig(model) {
  var p = [window.__historyMode ? 'h' : 'n'];
  model.implants.concat(model.sites).forEach(function (f) {
    p.push(f.n + ':' + f.stage + ':' + (f.chart ? f.chart.status : '') + ':' + f.placed + ':' + f.days + ':' + (f.next ? f.next.text + '|' + f.next.date : '') + ':' + f.log.length + ':' + (f.log[0] ? f.log[0].id : '')
      + ':' + f.events.map(function (e) { return e.id + '.' + e.status + '.' + e.date + '.' + e.step + '.' + e.label + '.' + e.mat + '.' + (e.provider_id || '') + '.' + (f.labs[e.id] || []).map(function (l) { return l.id + l.status; }).join('+'); }).join(','));
  });
  return p.join('#');
}
function imfRender(force) {
  var body = document.getElementById('imfBody');
  if (!body) return;
  var model = imfModel(), sig = imfSig(model);
  if (!force && sig === _imfSig && body.getAttribute('data-imf-drawn') === '1') return;
  _imfSig = sig;
  var h = '';
  if (window.__historyMode) h += '<div class="imf-note">🕰️ عرض تاريخي — الملف يعرض ما سُجّل حتى تاريخ العرض، للقراءة فقط.</div>';
  if (!imfHas(model)) {
    h += '<div class="imf-empty">لا زرعات على مخطط هذا المريض ولا مواقع قيد التحضير.</div>';
  } else {
    if (model.implants.length) {
      h += '<div class="imf-sec-title" data-imf-sec="implants"><span>الزرعات</span> <span class="imf-muted">(' + model.implants.length + ')</span></div><div class="imf-grid">';
      model.implants.forEach(function (f) { h += imfCardHtml(f); });
      h += '</div>';
    }
    if (model.sites.length) {
      h += '<div class="imf-sec-title" data-imf-sec="sites"><span>مواقع قيد التحضير</span> <span class="imf-muted">(' + model.sites.length + ')</span></div>'
        + '<div class="imf-sec-hint">مواقع عليها خدمات (طعم · غشاء · رفع جيب) ولم تُسجَّل عليها زرعة بعد.</div><div class="imf-grid">';
      model.sites.forEach(function (f) { h += imfCardHtml(f); });
      h += '</div>';
    }
  }
  body.innerHTML = h;
  body.setAttribute('data-imf-drawn', '1');
}
/* يُنادى بعد كل رسمٍ للمخطط ولجدول الجلسات ولسجل الزرعة: ظهورُ التبويب، وإعادةُ رسمه إن كان مفتوحاً وتغيّر ما يعرضه */
function imfRefresh() {
  var btn = document.getElementById('tabBtnImplant'), panel = document.getElementById('tab-implfile');
  if (!btn || !panel) return;
  var model = imfModel(), has = imfHas(model);
  btn.style.display = has ? '' : 'none';
  var link = document.getElementById('implantsCardOpen');
  if (link) link.style.display = has ? '' : 'none';
  if (panel.classList.contains('active')) {
    if (!has && typeof switchTabByName === 'function') { switchTabByName('file'); return; }   /* آخرُ زرعةٍ أُزيلت والتبويبُ مفتوح */
    imfRender(false);
  }
}
function imfOpenTab() { imfRender(true); }
function imfOpen() { if (typeof switchTabByName === 'function') switchTabByName('implfile'); }

/* الأزرار تنادي المعالجاتِ القائمة مباشرةً (fuOpen · isvFromTooth · openImplantLog · openToothModal) — لا كتابةَ من هذا الملف */

window.SyImplantFile = { build: imfBuild, model: imfModel, refresh: imfRefresh, render: imfRender, open: imfOpen, has: imfHas, STAGE: IMF_STAGE };
