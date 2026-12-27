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
  abutment:  { label: 'الدعامة مركّبة', tone: 'purple', en: 'Abutment placed' },   /* ج3: جلسةُ «دعامة على زرعة» منجزة أو زيارةُ «تركيب الدعامة» */
  restored:  { label: 'مكتملة بتاجها', tone: 'green',  en: 'Restored' },
  overdenture: { label: 'تحمل جهازاً متحركاً', tone: 'green', en: 'Carries a denture' },   /* «جهاز فوق الزرعات» (pp-denture.js) — لا تاجَ يُنتظر */
  existing:  { label: 'موجودة مسبقاً', tone: 'gray',   en: 'Pre-existing' },
  referred:  { label: 'محوّلة',        tone: 'yellow', en: 'Referred' }                    /* حالةُ المخطط «محوّل» بلا جلسة زراعة عندنا */
};
/* محطّاتُ الزرعة بالترتيب (نموذج CareStack: تواريخُ القلع · الطعم · الزرع · الكشف · الاكتمال) */
var IMF_MILESTONES = [['extraction', 'قلع', 'Extraction'], ['graft', 'طعم', 'Graft'], ['placed', 'زرع', 'Placed'], ['uncover', 'كشف', 'Uncovered'], ['abut', 'دعامة', 'Abutment'], ['crown', 'تاج', 'Crown']];
/* زيارةُ متابعةٍ تعني أن الزرعة كُشفت ووُضع مشكّلُ اللثة (خطواتُ FU_STEPS.implantology — pp-followup.js) */
var IMF_UNCOVER = /كشف الزرعة|مشكّل لثة/;
var IMF_ABUT = /تركيب الدعامة/;   /* ج3: زيارةُ متابعةٍ تعني أن الدعامة رُكّبت (لعيادةٍ لا تسجّلها علاجاً مستقلاً) */
var IMF_VISIT = 'زيارة متابعة';   /* زيارةٌ بلا خطوةٍ مكتوبة */
/* ج3 (M283): أسبابُ الإزالة — المفاتيحُ قيدُ القاعدة (implant_log_removal_valid) والتسمياتُ مرآةُ IMPLANT_REMOVAL_REASONS بـpp-dental.js */
var IMF_REASON = { no_osseo: 'لم تندمج بالعظم', periimplantitis: 'التهاب حول الزرعة', fracture: 'كسر الزرعة أو أحد مكوّناتها',
  position: 'وضعية لا تصلح للتعويض', pain: 'ألم أو خدر مستمر', patient: 'طلب المريض', other: 'سبب آخر' };
var IMF_KIND_ICON = { extraction: '🦷', socket: '🧱', graft: '🧱', membrane: '🩹', sinus: '🧱', soft: '🩹', implant: '🦴', crown: '👑', abutment: '🔩', other: '🦴', visit: '🔁', removed: '❌' };
var IMF_GRAFT_KINDS = { socket: 1, graft: 1, sinus: 1 };
var IMF_HINT = {
  planned: 'وضع الزرعة',
  healing: 'كشف الزرعة ووضع مشكّل اللثة بعد اكتمال الاندماج',
  uncovered: 'الطبعة ثم «تاج على زرعة»',
  abutment: 'تركيب «تاج على زرعة»',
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
   log, labs, today, hist }. chart = { status, planned } للسن المزروع، أو null لموقعٍ بلا زرعةٍ على المخطط (قيد التحضير، أو أُزيلت زرعتُه).
   ج3 (M283): صفُّ implant_log يحمل removed_at = زرعةٌ أُزيلت — يخرج من «بيانات الزرعة» الحالية إلى removed[] ويدخل الخطَّ الزمني حدثاً. */
function imfSiteFile(n, chart, env) {
  var tn = String(n), hist = env.hist || '', all = env.sessions || [], kindOf = env.kind;
  var bases = [], byId = {};
  all.forEach(function (s) {
    if (!s || s.parent_id || !imfSeen(s, hist)) return;
    var k = '';
    if (imfSite(s) === n) k = kindOf(s) || 'other';
    else if (String(s.tooth_num || '') === tn) { k = kindOf(s); if (k !== 'implant' && k !== 'extraction' && k !== 'socket') k = ''; }
    /* ج2 (27/12/2026): الزرعةُ دعامةُ جسر ⇒ جلسةُ ذلك الجسر هي تعويضُها (محطةُ «تاج» بالملف) */
    else if (env.retainer && String(s.tooth_num || '').indexOf(',') !== -1 && env.retainer(s, n)) k = 'crown';
    if (!k) return;
    var e = { id: s.id, kid: false, kind: k, date: imfYmd(s.date), ms: imfMs(s), status: (s.status || 'completed') === 'planned' ? 'planned' : 'completed',
      label: String(s.type || ''), mat: s.implant_mat || '', lot: String(s.implant_lot || '').trim(), provider_id: s.provider_id || null, fu: s.followup_state || '', base: null, step: '' };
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
  var allLog = (env.log || []).filter(function (r) { return r && String(r.tooth_num) === tn; });
  /* سجلٌّ أُزيلت زرعتُه (بالعرض التاريخي: حتى تاريخ العرض وحده — بعده كانت ما زالت قائمة) */
  var isGone = function (r) { var d = imfYmd(r.removed_at); return !!d && (!hist || d <= hist); };
  var logRows = allLog.filter(function (r) { return !isGone(r); });
  /* جلسةُ زراعةٍ منجزة قبل آخر إزالةٍ مسجَّلة = جلسةُ الزرعة المُزالة لا الحالية (زرعةٌ سُجّلت بعدها بلا جلسة)؛ وما سُجّل قبل
     الإزالة من تيجانٍ ودعامات للزرعة السابقة (مرآةُ isvImplantSince: بدايةُ يوم الإزالة) */
  var lastGone = '';
  allLog.forEach(function (r) { if (isGone(r) && imfYmd(r.removed_at) > lastGone) lastGone = imfYmd(r.removed_at); });
  if (lastGone) {
    if (cur && cur.status === 'completed' && cur.date && cur.date < lastGone) { cur = null; placed = ''; }
    since = Math.max(cur ? cur.ms : 0, Date.parse(lastGone + 'T00:00:00Z') || 0);
  }
  if (!placed && !cur) { for (var i = 0; i < logRows.length; i++) { if (imfYmd(logRows[i].placed_at)) { placed = imfYmd(logRows[i].placed_at); break; } } }
  if (hist && placed && placed > hist) placed = '';
  var crown = null;
  bases.forEach(function (e) {
    if (e.kind !== 'crown' || (since && e.ms && e.ms < since)) return;
    if (e.status === 'completed') { if (!crown || crown.status !== 'completed' || e.ms > crown.ms) crown = e; }
    else if (!crown) crown = e;
  });
  var uncover = '', abut = '';
  kids.forEach(function (k) {
    if (k.status !== 'completed' || !k.date || (placed && k.date < placed) || (lastGone && k.date < lastGone)) return;
    var _st = window.SyFuSteps ? window.SyFuSteps.canon(k.step) : k.step;   /* M292: خطوةٌ غيّرت العيادةُ اسمَها تبقى مربوطة */
    if (IMF_UNCOVER.test(_st) && (!uncover || k.date < uncover)) uncover = k.date;
    if (IMF_ABUT.test(_st) && (!abut || k.date < abut)) abut = k.date;
  });
  /* الدعامة: جلسةُ «دعامة على زرعة» منجزة للزرعة الحالية (لا لزرعةٍ سابقة)، أو زيارةُ «تركيب الدعامة» — أيُّهما أسبق */
  bases.forEach(function (e) {
    if (e.kind !== 'abutment' || e.status !== 'completed' || !e.date || (since && e.ms && e.ms < since)) return;
    if (!abut || e.date < abut) abut = e.date;
  });
  /* زرعاتٌ أُزيلت من هذا الموقع (الأحدثُ إزالةً أولاً): التحميلُ = تاجٌ منجز بين الوضع والإزالة أو تاريخُ تحميلٍ بسجلّها */
  var removed = allLog.filter(isGone).map(function (r) {
    var rp = imfYmd(r.placed_at), rr = imfYmd(r.removed_at), rl = imfYmd(r.loaded_at);
    var loaded = (!!rl && rl <= rr) || bases.some(function (e) { return e.kind === 'crown' && e.status === 'completed' && !!e.date && e.date <= rr && (!rp || e.date >= rp); });
    var d = rp ? imfDays(rp, rr) : null;
    return { id: r.id, placed: rp, removed: rr, reason: String(r.removal_reason || ''), note: String(r.removal_note || ''), row: r, days: (d != null && d >= 0) ? d : null, loaded: loaded };
  }).sort(function (a, b) { return a.removed < b.removed ? 1 : (a.removed > b.removed ? -1 : 0); });
  /* إزالةٌ واحدة تختم كلَّ سجلّات السن المفتوحة ⇒ سجلّاتُ التاريخ نفسِه إزالةٌ واحدة (يبقى الأحدثُ إدخالاً — ترتيبُ env.log) */
  var _rmSeen = {};
  removed = removed.filter(function (x) { if (_rmSeen[x.removed]) return false; _rmSeen[x.removed] = 1; return true; });
  var rmEvents = removed.map(function (x) {
    return { id: 'rm-' + x.id, kid: false, kind: 'removed', date: x.removed, ms: Date.parse(x.removed + 'T23:59:59Z') || 0, status: 'completed', label: '', mat: '', provider_id: null, fu: '', base: null, step: '', reason: x.reason, note: x.note };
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
    else if (abut) stage = 'abutment';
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
  /* موقعٌ بلا زرعةٍ على المخطط: «أُزيلت» ما لم يُسجَّل عليه شيءٌ بعد آخر إزالة (خدمةٌ منجزة بتاريخٍ لاحق أو بندٌ خُطّط بعدها) ⇒ «قيد التحضير» */
  var state = '';
  if (!chart) {
    state = 'prep';
    if (removed.length) {
      var lastRm = removed[0].removed;
      var later = bases.some(function (e) {
        /* تاجٌ أو دعامة بقيا بالخطة للزرعة المُزالة لا يُنجزان بلا زرعة — لا يُعيدان الموقعَ «قيد التحضير» */
        if (e.kind === 'extraction' || e.kind === 'implant' || e.kind === 'crown' || e.kind === 'abutment') return false;
        return e.status === 'planned' ? (!!e.ms && new Date(e.ms).toISOString().slice(0, 10) > lastRm) : (!!e.date && e.date > lastRm);
      });
      if (!later) state = 'removed';
    }
  }
  return {
    n: n, chart: chart || null, stage: stage, state: state, placed: placed, days: (days != null && days >= 0) ? days : null,
    cur: cur, crown: crown, since: since, removed: removed,
    miles: { extraction: ext, graft: graft, grafts: grafts, placed: placed, uncover: uncover, abut: abut,
      crown: (crown && crown.status === 'completed') ? crown.date : '', crownPlanned: !!(crown && crown.status === 'planned') },
    events: imfSortEvents(bases.concat(kids, rmEvents)), next: next, log: logRows, labs: labsBy,
    /* زيارةُ المتابعة تُفتح على جلسة الزرعة المنجزة (fuCanFollow)؛ قبلها على آخر خدمةِ موقعٍ منجزة */
    fuBase: state === 'removed' ? null : (cur && cur.status === 'completed' && chart) ? cur.id : ((bases.filter(function (e) { return e.status === 'completed' && e.kind !== 'extraction' && e.kind !== 'implant' && !(lastGone && e.date && e.date < lastGone); }).sort(function (a, b) { return b.ms - a.ms; })[0] || {}).id || null)
  };
}
/* الملفُّ كله. env.teeth = [{ n, status, planned }] للأسنان المزروعة على المخطط.
   ⇒ { implants: [ملف…] بترتيب رقم السن, sites: [ملف…] مواقعُ عليها خدماتٌ ولا زرعةَ على المخطط, removed: [ملف…] مواقعُ أُزيلت زرعتُها } */
function imfBuild(env) {
  var hist = env.hist || '', seen = {}, implants = [], sites = [], gone = [];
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
  /* ج3: موقعٌ أُزيلت زرعتُه (سجلُّها يحمل removed_at) يبقى بالملف ولو بلا أي خدمة */
  (env.log || []).forEach(function (r) {
    var n = imfTooth(r && r.tooth_num), d = imfYmd(r && r.removed_at);
    if (n && String(n) === String(r.tooth_num) && !seen[n] && d && (!hist || d <= hist)) prep[n] = 1;
  });
  Object.keys(prep).forEach(function (k) { var f = imfSiteFile(parseInt(k, 10), null, env); (f.state === 'removed' ? gone : sites).push(f); });
  var byN = function (a, b) { return a.n - b.n; };
  return { implants: implants.sort(byN), sites: sites.sort(byN), removed: gone.sort(byN) };
}
/* ═══ ج4-ب (20/12/2026): بطاقةُ الزرعة للمريض (Implant passport) ═══
   قرارُ المالك 20/12: ج4 بترتيبها — بعد السجل الموسّع. المراجعة: بطاقاتُ الشركات (Straumann Patient Pass · Nobel Biocare Implant
   Passport · Osstem): المريضُ يحمل نظامَ الزرعة ومقاسَها ورقمَي Ref/Lot وتاريخَ الوضع وموضعَها والعيادة — ليعرف أيُّ طبيبٍ لاحق
   القطعَ المتوافقة. بياناتُ الجراحة السريرية (العزم · ISQ · نوع العظم) لا تدخلها: تخصّ العيادة.
   صفوفُ البطاقة مشتقّةٌ من ملف الزرع نفسه (لا إدخالَ ولا جدول): الزرعاتُ الموضوعة على المخطط (لا المخطّطة ولا المحوّلة ولا المُزالة)،
   ومع كلٍّ منها دعامتُها المنجزة وتاريخُ تاجها وموادُّ موقعها المنجزة (طعم · غشاء…) بنوعها ولوتها منذ آخر إزالةٍ بالموقع. */
var IMF_PASS_MATS = { socket: 1, graft: 1, membrane: 1, sinus: 1, soft: 1 };
var IMF_SIDE = { 1: ['علوي يمين', 'Upper right'], 2: ['علوي يسار', 'Upper left'], 3: ['سفلي يسار', 'Lower left'], 4: ['سفلي يمين', 'Lower right'] };
function imfPassport(model) {
  var rows = [];
  ((model && model.implants) || []).forEach(function (f) {
    if (!f.chart || !f.stage || f.stage === 'planned' || f.stage === 'referred') return;
    var r = f.log[0] || {}, dim = '';
    if (r.diameter !== null && r.diameter !== undefined && r.diameter !== '') dim += '⌀' + r.diameter;
    if (r.length !== null && r.length !== undefined && r.length !== '') dim += (dim ? '×' : '') + r.length;
    var lastRm = (f.removed && f.removed[0]) ? f.removed[0].removed : '';
    var mine = function (e) { return !e.kid && e.status === 'completed' && (!lastRm || (e.date && e.date >= lastRm)); };
    var abut = null;
    f.events.forEach(function (e) { if (e.kind === 'abutment' && mine(e) && (!f.since || !e.ms || e.ms >= f.since)) abut = { mat: e.mat || '', lot: e.lot || '', date: e.date }; });
    var mats = f.events.filter(function (e) { return IMF_PASS_MATS[e.kind] && mine(e); }).map(function (e) { return { label: e.label, mat: e.mat || '', lot: e.lot || '', date: e.date }; });
    rows.push({ n: f.n, side: Math.floor(f.n / 10), placed: f.placed || '', brand: String(r.brand || ''), dim: dim ? dim + ' mm' : '', ref: String(r.ref_no || ''), lot: String(r.lot_no || ''),
      loaded: imfYmd(r.loaded_at), prov: f.cur ? f.cur.provider_id : null, abut: abut, crown: f.miles.crown || '', mats: mats,
      bare: !(r.brand || dim || r.ref_no || r.lot_no) });
  });
  return rows;
}
function imfHas(model) { return !!(model && (model.implants.length || model.sites.length || (model.removed && model.removed.length))); }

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
/* ج2: هل الجلسةُ s جسرٌ مثبِّتُه على زرعة السن n؟ (صفُّ BRIDGE بمفتاح الجلسة، والسنُّ من أسنانها) */
function imfRetainerSession(s, n) {
  if (typeof isImplantRetainer !== 'function' || !isImplantRetainer(n)) return false;
  var k = (typeof sessionTreatmentKey === 'function') ? sessionTreatmentKey(s) : s.treatment_key;
  if (!k || (teethMap[String(n)] || {}).BRIDGE !== k) return false;
  return String(s.tooth_num || '').split(',').map(function (v) { return parseInt(v, 10); }).indexOf(parseInt(n, 10)) !== -1;
}
function imfChartTeeth() {
  var out = [];
  if (typeof teethMap === 'undefined' || !teethMap || typeof isImplant !== 'function') return out;
  Object.keys(teethMap).forEach(function (k) {
    var n = imfTooth(k);
    if (!n || String(n) !== String(k) || !isImplant(n)) return;
    var sm = teethMap[k] || {}, sf = 'WHOLE';
    /* مراجعة ج2: حالةُ الزرعة من سطحها الفعلي (زرعةٌ قديمة مسجَّلة على سطحٍ غير WHOLE — مرآةُ buildImplantTooth) */
    if (typeof isImplantKey === 'function' && !isImplantKey(sm.WHOLE)) { for (var q in sm) { if (q.charAt(0) !== '_' && isImplantKey(sm[q])) { sf = q; break; } } }
    out.push({ n: n, status: (sm.__status && sm.__status[sf]) || 'completed', planned: typeof implantRowsAllPlanned === 'function' && implantRowsAllPlanned(n),
      denture: !!(window.SyDenture && window.SyDenture.has && window.SyDenture.has(n)) });
  });
  return out;
}
/* ملفُّ الموقع الذي تخصّه جلسةٌ أساسية (نقيّ): أساسُ متابعته، أو زرعتُه الحالية، أو أيُّ خدمةٍ أساسيةٍ على الموقع — وإلا null */
function imfFileFor(m, baseId) {
  if (!m || !baseId) return null;
  var all = [].concat(m.implants || [], m.sites || []);
  for (var i = 0; i < all.length; i++) {
    var f = all[i];
    if (f && (f.fuBase === baseId || (f.cur && f.cur.id === baseId)
      || (f.events || []).some(function (e) { return e && !e.kid && e.id === baseId; }))) return f;
  }
  return null;
}
function imfModelSafe() { try { return imfModel(); } catch (e) { return null; } }
/* الخطوةُ التالية لموقع الزرع الذي تخصّه جلسةٌ أساسية (سؤالُ الزيارة القادمة بـpp-followup.js) — نصٌّ أو '' */
function imfNextFor(baseId) {
  var f = imfFileFor(imfModelSafe(), baseId);
  return (f && f.next) ? (f.next.text || '') : '';
}
/* 21/12 (مراجعة): زيارةٌ قادمة مخطّطة على الموقع — ولو تحت خدمةٍ أساسيةٍ أخرى (طعم · غشاء…) — ⇒ لا يُسأل عن حجز أخرى */
function imfPlannedVisitFor(baseId) {
  var f = imfFileFor(imfModelSafe(), baseId);
  return !!(f && f.next && f.next.planned && f.next.kid);
}
function imfModel() {
  return imfBuild({
    teeth: imfChartTeeth(),
    sessions: (typeof sessions !== 'undefined' && sessions) ? sessions : [],
    kind: imfKind,
    retainer: imfRetainerSession,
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
/* تاريخُ المحطّة: السنةُ بعنصرها لتنزل سطراً بالهاتف (ستُّ محطّات بعرض البطاقة — ج3) — النصُّ نفسُه «ي/ش/سنة» */
function imfMileDate(ds) {
  var cut = ds.lastIndexOf('/');
  if (cut <= 0) return imfEsc(ds);
  return imfEsc(ds.slice(0, cut)) + '<span class="imf-mile-sl">/</span><span class="imf-mile-y">' + imfEsc(ds.slice(cut + 1)) + '</span>';
}
function imfMilesHtml(f) {
  var m = f.miles, h = '<div class="imf-miles" role="list">';
  IMF_MILESTONES.forEach(function (d) {
    var key = d[0], date = m[key], on = !!date, note = '';
    if (key === 'graft' && m.grafts > 1) note = '<span class="imf-mile-note"> ×' + m.grafts + '</span>';
    if (key === 'crown' && !on && m.crownPlanned) note = '<span class="imf-mile-note" data-en=" (planned)"> (مخطّط)</span>';
    h += '<div class="imf-mile' + (on ? ' on' : '') + '" data-imf-mile="' + key + '" role="listitem"><span class="imf-mile-dot" aria-hidden="true"></span>'
      + '<span class="imf-mile-name"><span data-en="' + d[2] + '">' + d[1] + '</span>' + note + '</span>'
      + '<span class="imf-mile-date">' + (on ? imfMileDate(imfDate(date)) : '—') + '</span></div>';
  });
  return h + '</div>';
}
function imfSpecHtml(f) {
  if (!f.chart) return '';
  var r = f.log[0], spec = (r && typeof _implantSpecLine === 'function') ? _implantSpecLine(r) : '';
  return '<div class="imf-spec"><span class="imf-spec-lbl">بيانات الزرعة:</span> '
    + (spec || '<span class="imf-muted">غير مسجّلة بعد</span>')
    + (f.log.length > 1 ? ' <span class="imf-muted">(+' + (f.log.length - 1) + ')</span>' : '')
    + ((r && typeof _implantSurgLine === 'function') ? _implantSurgLine(r) : '') + '</div>';   /* ج4-أ (M285): العزم · ISQ · العظم · التوقيت · المراحل */
}
/* مدّةُ بقاء زرعةٍ أُزيلت: «بعد N يوماً/شهراً» */
function imfSpan(days) {
  if (days == null) return null;
  if (days < 60) {
    return { ar: days === 0 ? 'باليوم نفسه' : days === 1 ? 'بعد يوم' : days === 2 ? 'بعد يومين' : 'بعد ' + days + (days <= 10 ? ' أيام' : ' يوماً'),
      en: days === 0 ? 'the same day' : 'after ' + days + (days === 1 ? ' day' : ' days') };
  }
  var m = Math.round(days / 30.44);
  return { ar: m === 2 ? 'بعد شهرين' : 'بعد ' + m + (m <= 10 ? ' أشهر' : ' شهراً'), en: 'after ' + m + ' months' };
}
function imfRemovedHtml(f) {
  var h = '';
  (f.removed || []).forEach(function (x) {
    var why = IMF_REASON[x.reason] || '', sp = imfSpan(x.days), spec = (typeof _implantSpecLine === 'function') ? _implantSpecLine(x.row) : '';
    h += '<div class="imf-removed" data-imf-removed="' + imfEsc(x.reason) + '" data-imf-loaded="' + (x.loaded ? '1' : '0') + '">'
      + '<div><span aria-hidden="true">❌</span> <span class="imf-removed-head">زرعة أُزيلت</span> — <span>' + imfEsc(imfDate(x.removed)) + '</span>'
      + (why ? ' — <span>' + imfEsc(why) + '</span>' : '') + (x.note ? ' <span class="imf-muted">(' + imfEsc(x.note) + ')</span>' : '') + '</div>'
      + '<div class="imf-removed-sub">' + (x.placed ? '<span>وُضعت</span>: <span>' + imfEsc(imfDate(x.placed)) + '</span> · ' : '')
      + (sp ? '<span data-en="' + sp.en + '">' + imfEsc(sp.ar) + '</span> · ' : '')
      + (x.loaded ? '<span data-en="Late failure (after loading)">فشل متأخر (بعد التحميل)</span>' : '<span data-en="Early failure (before loading)">فشل مبكر (قبل التحميل)</span>')
      + (spec ? ' · ' + spec : '') + '</div></div>';
  });
  return h;
}
function imfEventHtml(e, f) {
  var icon = IMF_KIND_ICON[e.kind] || '🦴', title, sub = '';
  if (e.kind === 'removed') {
    return '<div class="imf-ev removed" data-imf-ev="' + imfEsc(e.id) + '"><span class="imf-ev-date">' + imfEsc(imfDate(e.date)) + '</span>'
      + '<span class="imf-ev-main"><span class="imf-ev-title"><span aria-hidden="true">' + icon + '</span> <span>إزالة الزرعة</span></span>'
      + ((IMF_REASON[e.reason] || e.note) ? '<span class="imf-ev-sub">' + (IMF_REASON[e.reason] ? '<span>' + imfEsc(IMF_REASON[e.reason]) + '</span>' : '') + (e.note ? ' <span>(' + imfEsc(e.note) + ')</span>' : '') + '</span>' : '')
      + '</span></div>';
  }
  if (e.kid) { title = e.step || IMF_VISIT; sub = e.label; }
  else {
    title = e.label || 'جلسة';
    var ml = (e.mat && window.SyImplantSvc) ? window.SyImplantSvc.matLabel(e.mat) : '';
    if (ml) sub = ml;
    if (e.lot) sub += (sub ? ' · ' : '') + 'Lot: ' + e.lot;   /* ج4-أ (M285): لوتُ مادة الخدمة (يُهرَّب عند الرسم) */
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
  var h = '<div class="imf-card" data-imf-tooth="' + f.n + '"' + (f.stage ? ' data-imf-stage="' + f.stage + '"' : (f.state === 'removed' ? ' data-imf-gone="1"' : ' data-imf-prep="1"')) + '>'
    + '<div class="imf-card-head">'
    + '<span class="imf-tooth"><span aria-hidden="true">' + (f.chart ? '🦴' : '📍') + '</span> <span data-en="' + (f.chart ? 'Tooth ' : 'Site ') + f.n + '">' + (f.chart ? 'السن ' : 'الموقع ') + imfEsc(imfRef(f.n)) + '</span></span>'
    + (st ? imfChip(st.label, st.tone, st.en) : (f.state === 'removed' ? imfChip('أُزيلت', 'red', 'Removed') : imfChip('قيد التحضير', 'purple', 'In preparation')))
    + (ago ? '<span class="imf-ago" title="المدّة منذ وضع الزرعة" data-en="' + imfEsc(imfAgoEn(f.days)) + '">' + imfEsc(ago) + '</span>' : '')
    + (prov ? '<span class="imf-prov">' + imfEsc(prov) + '</span>' : '')
    + '</div>';
  if (f.chart) h += imfMilesHtml(f) + imfSpecHtml(f);
  h += imfRemovedHtml(f);
  h += imfNextHtml(f);
  h += '<div class="imf-events">';
  if (f.events.length) f.events.forEach(function (e) { h += imfEventHtml(e, f); });
  else h += '<div class="imf-empty-row">لا جلسات مسجّلة على هذا الموقع — الزرعة مسجّلة على المخطط وحده.</div>';
  h += '</div>' + imfActionsHtml(f) + '</div>';
  return h;
}
/* ── بطاقةُ الزرعة: الرسمُ للطباعة والنصُّ للنسخ (قراءةٌ صرفة) ── */
function imfPassMat(m) { return (m && window.SyImplantSvc) ? (window.SyImplantSvc.matLabel(m) || '') : ''; }
function imfPassField(ar, en, val, ltr) {
  return '<div class="imfp-f"><span class="imfp-k" data-en="' + en + '">' + ar + '</span><span class="imfp-v"' + (ltr ? ' dir="ltr"' : '') + '>' + (val ? imfEsc(val) : '—') + '</span></div>';
}
function imfPassportHtml(rows) {
  var c = (typeof rxClinicInfo === 'function') ? rxClinicInfo() : { clinic_name: 'العيادة', clinic_phone: '', license_no: '' };
  var pName = (typeof patient !== 'undefined' && patient && patient.name) ? patient.name : '';
  var today = imfDate((typeof toDay === 'function') ? toDay() : new Date().toISOString().slice(0, 10));
  var h = '<div class="imfp" data-imf-pass="' + rows.length + '" style="direction:rtl;font-family:Cairo,Tahoma,sans-serif;color:#111;max-width:780px;margin:0 auto;padding:24px;">'
    + '<div style="display:flex;justify-content:space-between;align-items:flex-start;border-bottom:3px solid var(--rx-accent, var(--green));padding-bottom:14px;margin-bottom:6px;"><div>'
    + ((typeof rxClinicLogoHtml === 'function') ? rxClinicLogoHtml(c) : '')
    + '<div style="font-size:24px;font-weight:800;color:#111;">' + imfEsc(c.clinic_name) + '</div>'
    + (c.license_no ? '<div style="font-size:12px;color:#666;margin-top:2px;"><span>رقم النقابة</span>: ' + imfEsc(c.license_no) + '</div>' : '')
    + '</div><div style="text-align:left;font-size:13px;color:#444;">'
    + (c.clinic_phone ? '<div>📞 <span dir="ltr">' + imfEsc(c.clinic_phone) + '</span></div>' : '')
    + ((typeof rxClinicAddrHtml === 'function') ? rxClinicAddrHtml(c) : '')
    + '<div style="margin-top:4px;">' + imfEsc(today) + '</div></div></div>'
    + '<div style="font-size:20px;font-weight:800;color:#0a5f6d;margin:12px 0 4px;">🪪 <span data-en="Implant card">بطاقة الزرعات</span></div>'
    + '<div style="background:#f6f6f6;border-radius:10px;padding:10px 16px;margin-bottom:14px;font-size:14px;color:#222;"><strong data-en="Patient:">المريض:</strong> ' + imfEsc(pName) + '</div>';
  rows.forEach(function (x) {
    var side = IMF_SIDE[x.side] || ['', ''], prov = x.prov ? imfProvName(x.prov) : '';
    h += '<div class="imfp-card" data-imf-pass-tooth="' + x.n + '" style="border:1px solid #bbb;border-radius:10px;padding:12px 14px;margin-bottom:12px;break-inside:avoid;page-break-inside:avoid;">'
      + '<div style="font-size:16px;font-weight:800;margin-bottom:8px;">🦴 <span data-en="Tooth ' + x.n + '">السن ' + imfEsc(imfRef(x.n)) + '</span>'
      + (side[0] ? ' <span style="font-size:13px;font-weight:600;color:#555;">— <span data-en="' + side[1] + '">' + side[0] + '</span></span>' : '') + '</div>'
      + '<div class="imfp-grid" style="display:grid;grid-template-columns:repeat(3,1fr);gap:8px 14px;font-size:13px;">'
      + imfPassField('النظام', 'System', x.brand, true) + imfPassField('المقاس', 'Size', x.dim, true) + imfPassField('تاريخ الزرع', 'Placed on', x.placed ? imfDate(x.placed) : '')
      + imfPassField('Ref #', 'Ref #', x.ref, true) + imfPassField('Lot #', 'Lot #', x.lot, true) + imfPassField('تاريخ التاج', 'Crown on', x.crown ? imfDate(x.crown) : '')
      + '</div>';
    if (x.abut) h += '<div class="imfp-line" data-imf-pass-abut="1" style="font-size:13px;margin-top:8px;"><b data-en="Abutment:">الدعامة:</b> <span>' + imfEsc(imfPassMat(x.abut.mat) || 'دعامة على زرعة') + '</span>'
      + (x.abut.lot ? ' — <span dir="ltr">Lot: ' + imfEsc(x.abut.lot) + '</span>' : '') + (x.abut.date ? ' — <span>' + imfEsc(imfDate(x.abut.date)) + '</span>' : '') + '</div>';
    x.mats.forEach(function (m) {
      var ml = imfPassMat(m.mat);
      h += '<div class="imfp-line" data-imf-pass-mat="1" style="font-size:13px;margin-top:4px;"><b><span>' + imfEsc(m.label) + '</span>:</b> ' + (ml ? '<span>' + imfEsc(ml) + '</span>' : '')
        + (m.lot ? (ml ? ' — ' : '') + '<span dir="ltr">Lot: ' + imfEsc(m.lot) + '</span>' : '') + (m.date ? ((ml || m.lot) ? ' — ' : '') + '<span>' + imfEsc(imfDate(m.date)) + '</span>' : '') + '</div>';
    });
    if (prov) h += '<div class="imfp-line" style="font-size:13px;margin-top:8px;color:#444;"><b data-en="Dentist:">الطبيب:</b> <span>' + imfEsc(prov) + '</span></div>';
    h += '</div>';
  });
  h += '<div style="margin-top:16px;font-size:13px;color:#333;line-height:1.9;" data-en="Keep this card and show it to any dentist who treats you later — it tells them which implant system and parts you have.">احتفظ بهذه البطاقة وأبرزها لأي طبيب أسنان يعالجك لاحقاً — منها يعرف نظام الزرعة والقطع المتوافقة معها.</div>'
    + '<style>.imfp-f{display:flex;flex-direction:column;gap:1px;min-width:0;}.imfp-k{font-size:11.5px;color:#666;}.imfp-v{font-weight:700;overflow-wrap:anywhere;unicode-bidi:isolate;text-align:start;}</style></div>';
  return h;
}
function imfPassportText(rows) {
  var c = (typeof rxClinicInfo === 'function') ? rxClinicInfo() : { clinic_name: 'العيادة' };
  var pName = (typeof patient !== 'undefined' && patient && patient.name) ? patient.name : '';
  var L = ['🪪 بطاقة الزرعات — ' + c.clinic_name];
  if (pName) L.push('المريض: ' + pName);
  rows.forEach(function (x) {
    L.push('────────────');
    L.push('🦴 السن ' + imfRef(x.n) + (IMF_SIDE[x.side] ? ' (' + IMF_SIDE[x.side][0] + ')' : ''));
    if (x.brand) L.push('النظام: ' + x.brand);
    if (x.dim) L.push('المقاس: ' + x.dim);
    if (x.ref) L.push('Ref: ' + x.ref);
    if (x.lot) L.push('Lot: ' + x.lot);
    if (x.placed) L.push('تاريخ الزرع: ' + imfDate(x.placed));
    if (x.abut) L.push('الدعامة: ' + (imfPassMat(x.abut.mat) || 'دعامة على زرعة') + (x.abut.lot ? ' — Lot: ' + x.abut.lot : ''));
    if (x.crown) L.push('تاريخ التاج: ' + imfDate(x.crown));
    x.mats.forEach(function (m) { var ml = imfPassMat(m.mat); L.push(m.label + (ml ? ': ' + ml : '') + (m.lot ? ' — Lot: ' + m.lot : '')); });
  });
  L.push('────────────');
  L.push('احتفظ بهذه البطاقة وأبرزها لأي طبيب أسنان يعالجك لاحقاً.');
  return L.join('\n');
}
function imfPrintCard() {
  var rows = imfPassport(imfModel()), root = document.getElementById('printRoot');
  if (!rows.length || !root) { if (typeof showToast === 'function') showToast('🦴 لا زرعة موضوعة تُطبع لها بطاقة'); return; }
  root.innerHTML = imfPassportHtml(rows);
  if (typeof rxPrintApply === 'function') rxPrintApply();
  document.body.classList.add('printing');
  var cleanup = function () { document.body.classList.remove('printing'); window.removeEventListener('afterprint', cleanup); };
  window.addEventListener('afterprint', cleanup);
  window.print();   /* متزامنةٌ داخل النقرة (iOS يحجب print() من setTimeout — نمط printPostOp) */
  setTimeout(cleanup, 60000);
}
async function imfCopyCard() {
  var rows = imfPassport(imfModel());
  if (!rows.length) { if (typeof showToast === 'function') showToast('🦴 لا زرعة موضوعة تُطبع لها بطاقة'); return; }
  var text = imfPassportText(rows);
  try {
    if (navigator.clipboard && navigator.clipboard.writeText) await navigator.clipboard.writeText(text);
    else { var ta = document.createElement('textarea'); ta.value = text; ta.style.position = 'fixed'; ta.style.opacity = '0'; document.body.appendChild(ta); ta.select(); document.execCommand('copy'); document.body.removeChild(ta); }
    showToast('تم نسخ بطاقة الزرعات ✓');
  } catch (e) { console.warn('copy implant card:', e); showToast('⚠️ تعذّر النسخ'); }
}
var _imfSig = null;
function imfSig(model) {
  var p = [window.__historyMode ? 'h' : 'n'];
  model.implants.concat(model.sites, model.removed || []).forEach(function (f) {
    p.push(f.n + ':' + f.stage + ':' + (f.chart ? f.chart.status : '') + ':' + f.placed + ':' + f.days + ':' + (f.next ? f.next.text + '|' + f.next.date : '') + ':' + f.log.length + ':' + (f.log[0] ? f.log[0].id + [f.log[0].brand, f.log[0].ref_no, f.log[0].lot_no, f.log[0].diameter, f.log[0].length, f.log[0].torque_ncm, f.log[0].isq_place, f.log[0].isq_uncover, f.log[0].bone_type, f.log[0].timing, f.log[0].stage_mode].join('~') : '') + ':' + f.state + ':' + f.miles.abut + ':' + (f.removed || []).map(function (x) { return x.id + x.removed + x.reason + x.note + (x.loaded ? 1 : 0); }).join('+')
      + ':' + f.events.map(function (e) { return e.id + '.' + e.status + '.' + e.date + '.' + e.step + '.' + e.label + '.' + e.mat + '.' + (e.lot || '') + '.' + (e.provider_id || '') + '.' + (f.labs[e.id] || []).map(function (l) { return l.id + l.status; }).join('+'); }).join(','));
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
    h += '<div class="imf-empty">لا زرعات على مخطط هذا المريض ولا مواقع قيد التحضير.</div>';   /* (ولا زرعات أُزيلت) */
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
    if (model.removed && model.removed.length) {
      h += '<div class="imf-sec-title" data-imf-sec="removed"><span>زرعات أُزيلت</span> <span class="imf-muted">(' + model.removed.length + ')</span></div>'
        + '<div class="imf-sec-hint">مواقع أُزيلت زرعتُها بسببٍ مسجَّل — تبقى هنا بتاريخها، وتعود للأعلى إن زُرعت من جديد.</div><div class="imf-grid">';
      model.removed.forEach(function (f) { h += imfCardHtml(f); });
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
  if (window.SyFuSteps && typeof currentUser !== 'undefined' && currentUser) window.SyFuSteps.load(currentUser.id);   /* M292: مرةً واحدة — وصولُها يعيد هذا التحديث (sy:fu-steps) */
  var model = imfModel(), has = imfHas(model);
  btn.style.display = has ? '' : 'none';
  var link = document.getElementById('implantsCardOpen');
  if (link) link.style.display = has ? '' : 'none';
  /* ج4-ب: زرّا بطاقة المريض يظهران حين توجد زرعةٌ موضوعة (لا بالعرض التاريخي) */
  var acts = document.getElementById('imfCardActs');
  if (acts) acts.hidden = !!window.__historyMode || !imfPassport(model).length;
  if (panel.classList.contains('active')) {
    if (!has && typeof switchTabByName === 'function') { switchTabByName('file'); return; }   /* آخرُ زرعةٍ أُزيلت والتبويبُ مفتوح */
    imfRender(false);
  }
}
function imfOpenTab() { imfRender(true); }
function imfOpen() { if (typeof switchTabByName === 'function') switchTabByName('implfile'); }

/* الأزرار تنادي المعالجاتِ القائمة مباشرةً (fuOpen · isvFromTooth · openImplantLog · openToothModal) — لا كتابةَ من هذا الملف */

window.SyImplantFile = { passport: imfPassport, printCard: imfPrintCard, copyCard: imfCopyCard, build: imfBuild, model: imfModel, refresh: imfRefresh, render: imfRender, open: imfOpen, has: imfHas, STAGE: IMF_STAGE };
