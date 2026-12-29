/* ═══════════════════════════════════════════════════════════════════════
   SyDent — pp-implant-svc.js (M281): خدماتُ موقع الزرع
   ───────────────────────────────────────────────────────────────────────
   طلبُ المالك (19/12/2026): الطعمُ العظمي والغشاء «مع الزرعة أو فوقها» بنوعهما، ورفعُ الجيب والطعمُ اللثوي، و«التاج على
   الزرعة علاجٌ مستقل». السنُّ المزروع كان مقفلاً (لا علاجَ يُضاف عليه)، وحفظُ الزرعة يمسح صفوفَ السن — فلا صفَّ مخططٍ
   ثانياً هناك. النمطُ نمطُ خدمات الجسر (M266): **صفرُ كتابةٍ على المخطط**:

   • العلاجُ: علاجُ فكٍّ موسوم (treatments.target_part='arch' + implant_svc = graft · membrane · sinus · soft · crown · other)
     — بلاطةُ «خدمة على موقع زرعة».
   • الجلسةُ: جلسةُ فكٍّ (tooth_num NULL · arch = فكُّ السن) تحمل السنَّ بـledger_sessions.implant_site، ونوعَ الطعم أو
     الغشاء بـimplant_mat (اختياري). كلُّ مسار إنجازٍ يعامل جلسةَ الفك بلا رسم، وحذفُها لا يمسّ صفَّ الزرعة.
   • المدخل: نافذةُ سنٍّ مزروع (مخطّطاً أو منجزاً) أو مفقودٍ بلا وهميٍّ فوقه — (زرُّ «🦴 خدمة على موقع الزرعة» بالنافذة أُزيل 21/12: تكرار) + الخدماتُ
     بقائمة علاجات السن (بفاصلٍ باسمها). «تاج على زرعة» على السن المزروع وحده، ومنجزاً على زرعةٍ منجزة وحدها.
     لا تظهر على سنٍّ قائم ولا لبني ولا زائد، ولا بمنتقي الفك/الفم ولا بالتحديد المتعدد أو الفحص الأولي.
   • السجلّ: سطرٌ بتلميح السن المزروع + تبويبُ «الزرع» بملف المريض (وزرُّه «➕ خدمة على الموقع» ⇒ isvFromTooth بقائمة الخدمات السابقة).
   • تاجُ الزرعة على المخطط (M282 — قرار المالك 19/12/2026): الزرعةُ تُرسم **بلا تاج** حتى تُسجَّل «تاج على زرعة» على
     موقعها — مخطّطةً ⇒ تاجٌ مهشَّر، منجزةً ⇒ تاجٌ بلون علاجها. يُقرأ من الجلسات (crownOf) بلا أي كتابةٍ على المخطط.
     زرعةٌ «موجودة مسبقاً» بلا جلسة تاج تبقى بتاجها (وُضع خارج العيادة ولا مدخلَ لتسجيله بلا جلسة).
   • «طعم عظمي (حفاظ سنخ)» (المفتاح socket-graft — جلسةُ سنٍّ لا جلسةُ موقع) يحمل نوعَ الطعم بالعمود نفسه implant_mat
     (M282 وسّعت القيد): الحقلُ نفسه بخطوة التكلفة (socketBox) والقيمةُ بحمولة جلسة السن (socketMat).
   ═══════════════════════════════════════════════════════════════════════ */

var pendingImplantSvc = null;

var ISV_KINDS = ['graft', 'membrane', 'sinus', 'soft', 'crown', 'abutment', 'other'];   /* ج3 (M283): abutment — «دعامة على زرعة» */
/* نوعُ الطعم أو الغشاء (قيدُ ledger_sessions_implant_mat_valid بالقاعدة — القائمتان حرفياً) */
var ISV_MATS = {
  graft: [['autograft', 'طعم ذاتي'], ['allograft', 'طعم بشري (Allograft)'], ['xenograft', 'طعم حيواني (Xenograft)'], ['alloplast', 'طعم صنعي (Alloplast)']],
  membrane: [['resorbable', 'غشاء ممتص'], ['nonresorbable', 'غشاء غير ممتص']],
  /* ج3 (M283): نوعُ الدعامة — لجلسة «دعامة على زرعة» */
  abutment: [['abut_stock', 'دعامة جاهزة'], ['abut_custom', 'دعامة مخصّصة (مخبرية)'], ['abut_tibase', 'دعامة Ti-Base'], ['abut_multiunit', 'دعامة Multi-Unit'], ['abut_temp', 'دعامة مؤقتة']]
};
/* خدمةٌ تعويضية فوق الزرعة نفسها (تاج · دعامة): على سنٍّ مزروع وحده، ومنجزةً على زرعةٍ منجزة وحدها */
function isvOnImplantOnly(kind) { return kind === 'crown' || kind === 'abutment'; }
ISV_MATS.sinus = ISV_MATS.graft;   /* رفعُ الجيب يحمل طعماً غالباً */

function isvKind(t) {
  var k = t && t.implant_svc;
  return (k && ISV_KINDS.indexOf(k) !== -1 && (t.target_part || '') === 'arch') ? k : '';
}
function isvIsTreatment(t) { return !!isvKind(t); }
function isvTreatments() {
  return (typeof TREATMENTS !== 'undefined' && Array.isArray(TREATMENTS) ? TREATMENTS : [])
    .filter(function (t) { return isvIsTreatment(t) && t.is_active !== false; });
}
function isvSite(s) {
  var n = parseInt(s && s.implant_site, 10);
  return (s && !s.tooth_num && n >= 11 && n <= 48) ? n : 0;
}
function isvIsSession(s) { return isvSite(s) > 0; }
function isvRef(n) { return (typeof toothRef === 'function') ? toothRef(n) : String(n); }
function isvMatLabel(v) {
  var all = ISV_MATS.graft.concat(ISV_MATS.membrane, ISV_MATS.abutment);
  for (var i = 0; i < all.length; i++) if (all[i][0] === v) return all[i][1];
  return '';
}
/* موضعُ جلسة الخدمة نصاً («موقع الزرعة 36») — لكل عرضٍ يقرأ SyDenture.sessWhere (المواعيد · الخطة · السجل الزمني ·
   المتابعة) ولشارة صفّ الجلسة؛ غيرُ جلسة موقع ⇒ '' */
function isvWhere(s) {
  var n = isvSite(s);
  return n ? 'موقع الزرعة ' + isvRef(n) : '';
}

function isvIsImplantSite(n) { return typeof isImplant === 'function' && isImplant(n); }
function isvImplantPlanned(n) { return isvIsImplantSite(n) && typeof implantRowsAllPlanned === 'function' && implantRowsAllPlanned(n); }
/* لماذا لا تُسجَّل الخدمةُ على هذا السن ('' = تُسجَّل). kind فارغ = أيُّ خدمة (زرُّ السن) */
function isvWhy(n, kind) {
  n = parseInt(n, 10);
  if (!(n >= 11 && n <= 48)) return 'خدمةُ موقع الزرع لسنٍّ دائم';
  if (typeof isSupTooth === 'function' && isSupTooth(n)) return 'خدمةُ موقع الزرع لسنٍّ دائم';
  var imp = isvIsImplantSite(n);
  /* ج2 (27/12/2026): زرعةٌ تحمل جسراً — تاجُها مثبِّتُ الجسر؛ تاجٌ مفرد فوقه لا يُسجَّل */
  if (kind === 'crown' && imp && typeof isImplantRetainer === 'function' && isImplantRetainer(n)) return 'زرعة السن ' + isvRef(n) + ' دعامة جسر — تاجها هو الجسر نفسه';
  if (kind === 'crown') return imp ? '' : 'التاجُ على زرعة يُسجَّل على سنٍّ مزروع';
  if (kind === 'abutment') return imp ? '' : 'الدعامةُ على زرعة تُسجَّل على سنٍّ مزروع';
  if (imp) return '';
  if (typeof isExtracted !== 'function' || !isExtracted(n)) return 'السن قائم — خدمةُ موقع الزرع لسنٍّ مزروع أو مفقود';
  if (typeof isPonticTooth === 'function' && isPonticTooth(n)) return 'فوق الموقع جسر — خدمةُ موقع الزرع لموقعٍ مكشوف';
  if (window.SyDenture && window.SyDenture.has && window.SyDenture.has(n)) return 'فوق الموقع جهازٌ متحرك — خدمةُ موقع الزرع لموقعٍ مكشوف';
  return '';
}
function isvAllowedOnTooth(t, n) { return !isvWhy(n, isvKind(t)); }
/* إنجازُ جلسةٍ مخطّطة: تاجٌ على زرعة لا يُنجز وزرعتُه مخطّطة لم توضع (نفسُ قاعدة التسجيل — قرار المالك 19/12/2026). '' = يُنجز */
function isvCompleteWhy(s) {
  var n = isvSite(s), t = (s && s.treatment_key && typeof getTreatment === 'function') ? getTreatment(s.treatment_key) : null;
  var kd = isvKind(t);
  if (!n || !isvOnImplantOnly(kd)) return '';
  /* مراجعة ج1 (20/12/2026): الزرعةُ أُزيلت والتاجُ المخطّط بقي بالخطة ⇒ لا يُنجز تاجٌ على موقعٍ بلا زرعة (ج3: والدعامةُ مثله) */
  if (!isvIsImplantSite(n)) return kd === 'crown'
    ? '🦴 السن ' + isvRef(n) + ' ليس مزروعاً — «تاج على زرعة» يُنجز على سنٍّ مزروع (احذف البند المخطّط إن أُزيلت الزرعة)'
    : '🦴 السن ' + isvRef(n) + ' ليس مزروعاً — الدعامة تُنجز على سنٍّ مزروع (احذف البند المخطّط إن أُزيلت الزرعة)';
  if (kd === 'crown' && typeof isImplantRetainer === 'function' && isImplantRetainer(n)) return '🔗 زرعة السن ' + isvRef(n) + ' دعامة جسر — تاجها هو الجسر نفسه (احذف بند التاج المخطّط)';   /* ج2 */
  if (!isvImplantPlanned(n)) return '';
  return '🦴 زرعة السن ' + isvRef(n) + ' مخطّطة ولم توضع بعد — أنجز الزرعة أولاً ثم ' + (kd === 'crown' ? 'التاج' : 'الدعامة');
}

/* جلساتُ الخدمة على موقع السن (الأحدثُ أولاً — sessions مرتّبة) */
function isvSessionsOf(n) {
  n = parseInt(n, 10);
  return (typeof sessions !== 'undefined' && sessions ? sessions : []).filter(function (s) { return isvSite(s) === n; });
}
/* متى وُضعت الزرعةُ الحالية على السن: أحدثُ جلسةِ زراعةٍ (غير متابعة) على السن نفسه (ms؛ 0 = لا جلسة — زرعةٌ «موجودة مسبقاً»).
   مراجعة ج1 (20/12/2026): تاجٌ سُجّل قبلها تاجُ زرعةٍ سابقة أُزيلت ثم زُرع الموقع من جديد — يبقى بالسجل والحساب ولا يُرسم على الجديدة. */
function isvImplantSince(n) {
  var tn = String(parseInt(n, 10)), best = 0;
  (typeof sessions !== 'undefined' && sessions ? sessions : []).forEach(function (s) {
    if (!s || s.parent_id || String(s.tooth_num || '') !== tn) return;
    var k = (typeof sessionTreatmentKey === 'function') ? sessionTreatmentKey(s) : s.treatment_key;
    if (typeof isImplantKey !== 'function' || !isImplantKey(k)) return;
    var ms = Date.parse(s.created_at || '') || 0;
    if (ms > best) best = ms;
  });
  /* ج3 (M283): إزالةٌ مسجَّلة بسجل الزرعة تفصل الزرعةَ عمّا قبلها — تاجُ/دعامةُ زرعةٍ أُزيلت لا يُرسم على زرعةٍ سُجّلت بعدها
     بلا جلسة («موجودة مسبقاً»). بدايةُ يوم الإزالة: ما يُسجَّل بعدها بيومها نفسِه للزرعة الجديدة. بالعرض التاريخي: حتى تاريخه. */
  var hist = window.__historyMode ? String((typeof historyDate !== 'undefined' && historyDate) || '').slice(0, 10) : '';
  (typeof implantLogCache !== 'undefined' && implantLogCache ? implantLogCache : []).forEach(function (r) {
    if (!r || String(r.tooth_num) !== tn || !r.removed_at) return;
    var d = String(r.removed_at).slice(0, 10);
    if (hist && d > hist) return;
    var ms = Date.parse(d + 'T00:00:00Z') || 0;
    if (ms > best) best = ms;
  });
  return best;
}
/* تيجانُ الموقع ودعاماتُه المخطّطة (غير المتابعات) — تُعرض للحذف مع إزالة الزرعة (لا تُنجز بعدها على موقعٍ بلا زرعة) */
function isvPlannedCrowns(n) {
  return isvSessionsOf(n).filter(function (s) {
    var t = (s.treatment_key && typeof getTreatment === 'function') ? getTreatment(s.treatment_key) : null;
    return !s.parent_id && (s.status || 'completed') === 'planned' && isvOnImplantOnly(isvKind(t));
  });
}
/* تاجُ الزرعة n كما تقوله جلساتُ «تاج على زرعة» على موقعها: { st: 'completed' | 'planned', key } أو null (بلا تاج).
   المنجزةُ تغلب المخطّطة، والأحدثُ يغلب (sessions مرتّبة). زياراتُ المتابعة (parent_id) ليست تاجاً.
   العرضُ التاريخي: المنجزةُ حتى تاريخ العرض وحدها، والمخطّطةُ المُنشأةُ حتى ذلك اليوم.
   ج3 (M283): الدعامةُ («دعامة على زرعة») بالقواعد نفسها — دالّةٌ واحدة بنوع الخدمة فلا تفترق القاعدتان؛ الدعامةُ تحمل نوعَها (mat). */
function isvOnImplantOf(n, kind) {
  var list = isvSessionsOf(n), plan = null, since = isvImplantSince(n);
  var hist = window.__historyMode ? String((typeof historyDate !== 'undefined' && historyDate) || '') : '';
  for (var i = 0; i < list.length; i++) {
    var s = list[i], t = (s.treatment_key && typeof getTreatment === 'function') ? getTreatment(s.treatment_key) : null;
    if (s.parent_id || isvKind(t) !== kind) continue;
    if (since) { var born = Date.parse(s.created_at || '') || 0; if (born && born < since) continue; }   /* تاجُ زرعةٍ سابقة */
    var st = s.status || 'completed';
    if (hist) {
      var d = String((st === 'planned' ? (s.created_at || s.date) : s.date) || '').slice(0, 10);
      if (d && d > hist) continue;
    }
    var o = { st: st === 'completed' ? 'completed' : 'planned', key: s.treatment_key, id: s.id };
    if (kind === 'abutment') o.mat = s.implant_mat || '';
    if (st === 'completed') return o;
    if (st === 'planned' && !plan) plan = o;
  }
  return plan;
}
function isvCrownOf(n) { return isvOnImplantOf(n, 'crown'); }
function isvAbutOf(n) { return isvOnImplantOf(n, 'abutment'); }
/* زيارةُ متابعةٍ «تركيب التاج» تمّت على زرعةٍ ليس عليها تاجٌ منجز (قرار المالك 19/12/2026): خطوةُ المتابعة وصفٌ للزيارة لا ترسم
   تاجاً، فيُقترح تسجيلُه. crownOfferFor (متزامنة) تقرّر: null = لا اقتراح · { tooth, plannedId } = تاجٌ مخطّط يُنجز ·
   { tooth, tr } = لا تاج ⇒ يُسجَّل بعلاج «تاج على زرعة» الأول بالقائمة. بلا علاجِ تاجٍ بقائمة العيادة لا اقتراح. */
var ISV_CROWN_STEP = /تركيب\s*التاج/;
function isvCrownOfferFor(base, step) {
  if (!base || !base.tooth_num || base.parent_id || window.__historyMode || !ISV_CROWN_STEP.test(window.SyFuSteps ? window.SyFuSteps.canon(step) : String(step || ''))) return null;
  var n = parseInt(base.tooth_num, 10);
  if (isvWhy(n, 'crown') || isvImplantPlanned(n)) return null;
  var c = isvCrownOf(n);
  if (c && c.st === 'completed') return null;
  if (c && c.st === 'planned') return { tooth: n, plannedId: c.id };
  var list = isvTreatments().filter(function (t) { return isvKind(t) === 'crown' && isvAllowedOnTooth(t, n); });
  return list.length ? { tooth: n, tr: list[0] } : null;
}
/* يعرض الاقتراح؛ القبولُ يفتح إنجازَ التاج المخطّط أو خطوةَ تكلفة «تاج على زرعة» على الموقع. الرفضُ يعيد سؤالَ الزيارة التالية
   إن كان العلاجُ لم يكتمل (nextBaseId) — حوارٌ واحد كل مرة. */
async function isvOfferCrown(offer, nextBaseId) {
  if (!offer || isvLocked()) return false;
  var t = document.getElementById('syToast'); if (t && t.classList) t.classList.remove('show');
  var ref = isvRef(offer.tooth);
  var yes = await SyDialog.confirm(offer.plannedId
    ? { title: '🦷 تاج الزرعة ' + ref, message: 'سُجّلت زيارة «تركيب التاج»، وعلى الزرعة ' + ref + ' تاجٌ مخطّط.\nتنجزه الآن ليظهر على المخطط؟', confirmText: '✅ أنجز التاج', cancelText: 'لاحقاً', danger: false }
    : { title: '🦷 تاج الزرعة ' + ref, message: 'سُجّلت زيارة «تركيب التاج»، والزرعة ' + ref + ' ما زالت بلا تاج على المخطط.\nتسجّل «' + offer.tr.name + '» الآن؟', confirmText: '🦷 سجّل التاج', cancelText: 'لاحقاً', danger: false });
  if (!yes) { if (nextBaseId && typeof fuAskNext === 'function') fuAskNext(nextBaseId); return false; }
  if (offer.plannedId) { if (typeof completeSessionFromProfile === 'function') completeSessionFromProfile(offer.plannedId); return true; }
  if (typeof openToothModal === 'function') await openToothModal(offer.tooth);
  isvStart(offer.tr.id, offer.tr.name, { tooth: offer.tooth });
  return true;
}
/* «طعم عظمي (حفاظ سنخ)» — علاجُ الكتالوج بمفتاحه الثابت (نسخُ العيادة بمفاتيح custom_ لا تحمل الحقل) */
var ISV_SOCKET_KEY = 'socket-graft';
/* حقلُ «نوع الطعم» بخطوة تكلفة جلسة السن: لعلاج حفاظ السنخ وحده، وخارج التحديد المتعدد (حمولتُه لا تحمل النوع) */
function isvSocketBox(key) {
  if (pendingImplantSvc) return;
  if (key === ISV_SOCKET_KEY && window.__batchMode !== true && !window.__historyMode) isvMatBoxRender('graft');
  else isvMatBoxRemove();
}
function isvSocketMat(key) {
  if (key !== ISV_SOCKET_KEY || pendingImplantSvc) return '';
  var el = document.getElementById('isvMat'), v = el ? el.value : '';
  for (var i = 0; i < ISV_MATS.graft.length; i++) if (ISV_MATS.graft[i][0] === v) return v;
  return '';
}
function isvDate(d) { return (window.SyDT && window.SyDT.numDate && window.SyDT.numDate(d)) || String(d || '').slice(0, 10); }
function isvSessLine(s) {
  var st = s.status || 'completed', m = isvMatLabel(s.implant_mat);
  return (s.type || 'خدمة موقع زرع') + (m ? ' (' + m + ')' : '') + ' — ' + isvDate(s.date) + (st === 'planned' ? ' (مخطّط)' : '');
}

function isvLocked() {
  if (window.SyDentSub && window.SyDentSub.blockReadOnly()) return true;   /* وضعُ القراءة: لا تسجيل */
  if (window.__draftMode) { showToast('✏️ أغلق المسودة أولاً'); return true; }
  if (window.__historyMode) { showToast('🕰️ عرض تاريخي للقراءة فقط — أنهِ العرض للتعديل'); return true; }
  if (window.__examMode) { showToast('🩺 أنهِ وضع الفحص الأولي أولاً'); return true; }
  if (window.__batchMode) { showToast('☑️ أنهِ وضع التحديد المتعدد أولاً'); return true; }
  if (window.SyDentLock && window.SyDentLock.isDoctorAccountInactive && window.SyDentLock.isDoctorAccountInactive()) {
    showToast('🔒 حسابك غير نشط — لا يمكن تسجيل جلسات جديدة'); return true;
  }
  return false;
}
/* حقلُ «النوع» بخطوة التكلفة: يُبنى لخدمة الطعم/الغشاء/رفع الجيب وحدها، ويُزال مع كل سياقٍ جديد */
function isvMatBoxRemove() {
  ['isvMatBox', 'isvLotBox'].forEach(function (id) { var b = document.getElementById(id); if (b && b.parentNode) b.parentNode.removeChild(b); });
}
/* ج4-أ (M285): «Lot #» لمادة الخدمة (طعم · غشاء · رفع جيب · لثة · دعامة · أخرى) — لا للتاج (عملٌ مخبري بلا تشغيلة).
   حقلٌ مستقل تحت «النوع»، اختياري، ≤ 60 حرفاً (قيدُ ledger_sessions_implant_lot_valid). */
var ISV_LOT_MAX = 60;
function isvLotKind(kind) { return ISV_KINDS.indexOf(kind) >= 0 && kind !== 'crown'; }
function isvLotBoxRender(kind) {
  var slot = document.getElementById('toothStep2AreaSlot');
  if (!isvLotKind(kind) || !slot || !slot.parentNode) return;
  var box = document.createElement('div');
  box.className = 'form-group'; box.id = 'isvLotBox';
  box.innerHTML = '<label for="isvLot">Lot # <span class="opt">اختياري</span></label><input type="text" id="isvLot" maxlength="' + ISV_LOT_MAX + '" autocomplete="off" dir="ltr" placeholder="رقم تشغيلة المادة">'
    + '<select id="isvLotStock" class="il-lot-stock" hidden></select>';
  var after = document.getElementById('isvMatBox') || slot;
  after.parentNode.insertBefore(box, after.nextSibling);
  isvLotStockLoad(box);
}
/* ج4-ج: «📦 من المخزون» تحت Lot الخدمة — يملأ الحقلَ وحده (الخصمُ نافذتُه بعد الحفظ كما كان) */
async function isvLotStockLoad(box) {
  if (!window.SyImplantLot || typeof currentUser === 'undefined' || !currentUser) return;
  var list = await window.SyImplantLot.stockLots(window.sb, currentUser.id);
  var sel = box.querySelector('#isvLotStock');
  if (!list.length || !sel || !box.isConnected) return;
  sel.innerHTML = window.SyImplantLot.optionsHtml(list);
  sel.hidden = false;
  sel.addEventListener('change', function () {
    var x = list[parseInt(sel.value, 10)], inp = box.querySelector('#isvLot');
    if (x && inp) inp.value = x.lot;
    sel.value = '';
  });
}
function isvLotRead() {
  var el = document.getElementById('isvLot');
  return el ? String(el.value || '').replace(/\s+/g, ' ').trim().slice(0, ISV_LOT_MAX) : '';
}
function isvSocketLot(key) { return (key === ISV_SOCKET_KEY && !pendingImplantSvc) ? isvLotRead() : ''; }
function isvLotLabel(s) { var v = s && s.implant_lot ? String(s.implant_lot).trim() : ''; return v ? 'Lot: ' + v : ''; }
function isvMatBoxRender(kind) {
  isvMatBoxRemove();
  var list = ISV_MATS[kind], slot = document.getElementById('toothStep2AreaSlot');
  if (!slot || !slot.parentNode) return;
  if (!list) { isvLotBoxRender(kind); return; }
  var box = document.createElement('div');
  box.className = 'form-group'; box.id = 'isvMatBox';
  var h = '<label for="isvMat">' + (kind === 'membrane' ? 'نوع الغشاء' : (kind === 'abutment' ? 'نوع الدعامة' : 'نوع الطعم')) + ' <span class="opt">اختياري</span></label><select id="isvMat"><option value="">— غير محدّد —</option>';
  for (var i = 0; i < list.length; i++) h += '<option value="' + list[i][0] + '">' + list[i][1] + '</option>';
  box.innerHTML = h + '</select>';
  slot.parentNode.insertBefore(box, slot.nextSibling);
  /* غشاءٌ غير ممتص يحتاج زيارةَ إزالته ⇒ «يحتاج جلسات متابعة» يُفعَّل معه؛ غيرُه يعود لافتراض العلاج (قرار المالك 19/12/2026) */
  box.querySelector('select').addEventListener('change', isvMatChanged);
  isvLotBoxRender(kind);
}
function isvMatChanged() {
  var p = pendingImplantSvc, sel = document.getElementById('isvMat'), cb = document.getElementById('fuNeed');
  if (!p || !sel || !cb) return;
  cb.checked = sel.value === 'nonresorbable' || (typeof fuMultiVisit === 'function' && fuMultiVisit(getTreatment(p.key)));
}
/* خدمةُ الموقع جلسةٌ «منجز» أو «مخطّط» فقط (الحفظُ يرفض غيرهما) ⇒ خطوةُ التكلفة تعرض هذين الزرّين وحدهما ما دام سياقُها قائماً */
function isvStatusOnly(on) {
  var pk = document.getElementById('toothStatusPicker');
  if (!pk) return;
  if (on) pk.setAttribute('data-isv', '1'); else pk.removeAttribute('data-isv');
}
function isvClearPending() { pendingImplantSvc = null; isvMatBoxRemove(); isvStatusOnly(false); }

/* ═════════════════════ نافذةُ السن ═════════════════════ */
/* سطرُ التلميح على السن المزروع أو المفقود: آخرُ خدمةٍ وعددُها */
/* ج3: «طعم عظمي (حفاظ سنخ)» سُجّل على السن قبل زرعه — صفُّه بالمخطط يمسحه حفظُ الزرعة، فيبقى ظاهراً بتلميح السن المزروع
   (وبمحطّة «طعم» بملف الزرع). جلسةُ سنٍّ بمفتاح socket-graft، الأحدثُ أولاً. */
function isvSocketSessions(n) {
  var tn = String(parseInt(n, 10));
  return (typeof sessions !== 'undefined' && sessions ? sessions : []).filter(function (s) {
    return s && !s.parent_id && String(s.tooth_num || '') === tn
      && ((typeof sessionTreatmentKey === 'function') ? sessionTreatmentKey(s) : s.treatment_key) === ISV_SOCKET_KEY;
  });
}
function isvTipRow(n) {
  if (window.__historyMode) return '';
  var list = isvSessionsOf(n), h = '';
  var sock = isvIsImplantSite(n) ? isvSocketSessions(n) : [];
  if (sock.length) h += '<div class="tip-row" data-isv-tip="socket"><span class="tip-dot" style="background:#ea580c"></span><b>طعم السنخ:</b> '
    + escapeHtml(isvSessLine(sock[0])) + (sock.length > 1 ? ' <span style="opacity:.75">(+' + (sock.length - 1) + ')</span>' : '') + '</div>';
  if (list.length) h += '<div class="tip-row" data-isv-tip="services"><span class="tip-dot" style="background:#0d9488"></span><b>خدمات موقع الزرع:</b> '
    + escapeHtml(isvSessLine(list[0])) + (list.length > 1 ? ' <span style="opacity:.75">(+' + (list.length - 1) + ')</span>' : '') + '</div>';
  return h;
}

async function isvFromTooth(n) {
  if (isvLocked()) return;
  n = parseInt(n, 10);
  var why = isvWhy(n, '');
  if (why) { showToast('🦴 ' + why); return; }
  var list = isvTreatments().filter(function (t) { return isvAllowedOnTooth(t, n); }), hist = isvSessionsOf(n);
  var head = 'موقع الزرعة ' + isvRef(n) + '.';
  var past = hist.length ? '\n\nالخدمات السابقة:\n' + hist.slice(0, 6).map(function (s) { return '   – ' + isvSessLine(s); }).join('\n')
    + (hist.length > 6 ? '\n   – … و' + (hist.length - 6) + ' غيرها' : '') : '';
  if (!list.length) {
    await SyDialog.alert({ title: '🦴 خدمات موقع الزرع', message: head + past
      + '\n\nلا يوجد بقائمة علاجاتك علاجٌ من نوع «خدمة على موقع زرعة». أضفه من صفحة العلاجات بزر «استعادة الافتراضي» (طعم عظمي · غشاء · رفع جيب · تاج على زرعة) أو أنشئه واختر له «يطبق على: خدمة على موقع زرعة».' });
    return;
  }
  var i = await SyDialog.choose({ title: '🦴 خدمة على موقع الزرعة', message: head + past + '\n\nاختر الخدمة:', cancelText: 'إلغاء',
    choices: list.map(function (t) { return { label: t.name, sub: t.layman_name || '' }; }) });
  if (i === null || i === undefined || !list[i]) return;
  if (typeof bumpTxUsage === 'function') bumpTxUsage(list[i].id);
  isvStart(list[i].id, list[i].name, { tooth: n });
}

/* المدخلُ المشترك (زرُّ السن · قائمةُ علاجات السن): الخدمةُ معلومة والسنُّ يحدّد الموقع ⇒ خطوةُ التكلفة */
function isvStart(key, label, ctx) {
  var tr = getTreatment(key), kind = isvKind(tr);
  if (!kind) return false;
  if (isvLocked()) return true;
  var n = ctx && ctx.tooth ? parseInt(ctx.tooth, 10) : 0;
  if (!n) { showToast('🦴 خدمةُ موقع الزرع تُسجَّل من نافذة السن المزروع أو المفقود'); return true; }
  var why = isvWhy(n, kind);
  if (why) { showToast('🦴 ' + why); return true; }
  var arch = (typeof archForTooth === 'function') ? archForTooth(n) : null;
  if (arch !== 'U' && arch !== 'L') { showToast('🦴 تعذّر تحديد فكّ السن'); return true; }
  if (window.SyDenture) window.SyDenture.clearPending();
  if (window.SyDentSvc) window.SyDentSvc.clearPending();
  if (window.SyBridgeSvc) window.SyBridgeSvc.clearPending();
  pendingImplantSvc = { key: key, label: label || tr.name, tooth: n, arch: arch, kind: kind };
  pendingToothStatus = key; pendingToothLabel = pendingImplantSvc.label;
  pendingRegionalType = 'arch';
  pendingRegionalArches = [arch]; pendingRegionalArch = arch;
  pendingRegionalQuadrant = null; pendingRegionalQuadrants = [];
  window.__regionalPickerMode = false;
  proceedToRegionalStep2(key, pendingImplantSvc.label);
  var ti = document.getElementById('toothStep2Title');
  if (ti) ti.textContent = '🦴 ' + pendingImplantSvc.label + ' — موقع الزرعة ' + isvRef(n);
  isvMatBoxRender(kind);
  isvStatusOnly(true);
  if (pendingTreatStatus !== 'completed' && pendingTreatStatus !== 'planned' && typeof pickStatus === 'function') pickStatus('completed');
  return true;
}

/* ═════════════════════ الحفظ ═════════════════════ */
/* حارسُ المسار: الخطوةُ الثانية الحالية هي خطوةُ هذه الخدمة نفسها — سياقٌ متروك لا يُطلق حفظاً */
function isvSaveReady() {
  var p = pendingImplantSvc;
  return !!(p && p.tooth && pendingRegionalType === 'arch' && pendingToothStatus === p.key
    && !currentTooth && !window.__batchMode && !window.__examMode);
}
async function isvSave(cost, units, date, notes) {
  if (window.SyDentSub && window.SyDentSub.blockReadOnly()) return;
  var p = pendingImplantSvc; if (!p) return;
  var status = pendingTreatStatus, key = p.key, label = p.label;
  if (status !== 'completed' && status !== 'planned') { showToast('🦴 خدمةُ موقع الزرع تُسجَّل «منجز» أو «مخطّط» فقط'); return; }
  /* إعادةُ التحقّق لحظةَ الحفظ: المخططُ قد يتغيّر بين النافذة والحفظ */
  var why = isvWhy(p.tooth, p.kind);
  if (why) { showToast('⚠️ تغيّر المخطط — ' + why); return; }
  if (isvOnImplantOnly(p.kind) && status === 'completed' && isvImplantPlanned(p.tooth)) {
    showToast(p.kind === 'crown' ? '🦴 الزرعة مخطّطة ولم توضع بعد — سجّل التاج «مخطّط» أو أنجز الزرعة أولاً'
      : '🦴 الزرعة مخطّطة ولم توضع بعد — سجّل الدعامة «مخطّط» أو أنجز الزرعة أولاً'); return;
  }
  /* مراجعة ج1 (20/12/2026): الخدمةُ نفسها مخطّطةٌ على الموقع نفسه ⇒ إنجازُ المخطّطة بدل جلسةٍ ثانية تُبقي البند بالخطة (يُحسب مرتين) */
  if (status === 'completed') {
    var dupe = isvSessionsOf(p.tooth).filter(function (s) { return !s.parent_id && (s.status || 'completed') === 'planned' && s.treatment_key === key; })[0];
    if (dupe) {
      var pick = await SyDialog.choose({ title: '🦴 ' + label, message: 'على موقع الزرعة ' + isvRef(p.tooth) + ' «' + label + '» مخطّطة بالخطة.\nتسجيلُ جلسةٍ جديدة يُبقي البند المخطّط كما هو.',
        choices: [{ label: '✅ أنجز المخطّطة', sub: 'تتحوّل الجلسة المخطّطة إلى منجزة' }, { label: '➕ سجّل جلسة جديدة', sub: 'يبقى البند المخطّط بالخطة' }], cancelText: 'إلغاء' });
      if (pick === null || pick === undefined) return;
      if (pick === 0) {
        isvClearPending(); if (typeof closeModal === 'function') closeModal('toothModal');
        if (typeof completeSessionFromProfile === 'function') setTimeout(function () { completeSessionFromProfile(dupe.id); }, 50);
        return;
      }
    }
  }
  /* ج7 (29/12/2026): تاجٌ منجز تحت جهازٍ كامل قائم — الجهازُ يُزال أولاً، كالجسر (المخطّطُ يُقبل) */
  var dnWhy = (p.kind === 'crown' && status === 'completed' && window.SyDenture && window.SyDenture.crownWhy) ? window.SyDenture.crownWhy(p.tooth) : '';
  if (dnWhy) { showToast(dnWhy); return; }
  /* 27/12/2026: تاجٌ ثابت على سنٍّ ضمن جهازٍ جزئي قائم ⇒ يحل محل سن الجهاز — سؤالٌ قبل أي كتابة */
  var dnFree = (p.kind === 'crown' && status === 'completed' && window.SyDenture && window.SyDenture.freeable) ? window.SyDenture.freeable([p.tooth]) : [];
  if (dnFree.length && !(await SyDialog.confirm({ title: 'التاج يحل محل سن الجهاز', message: 'السن ' + isvRef(p.tooth) + ' ضمن جهاز متحرك جزئي.\nالتاج الثابت يأخذ مكانه، فيخرج السن من رسم الجهاز.', confirmText: 'سجّل التاج وأخرجه من الجهاز', cancelText: 'رجوع', danger: true }))) return;
  var matEl = document.getElementById('isvMat'), mat = (matEl && ISV_MATS[p.kind]) ? String(matEl.value || '') : '';
  if (mat && !isvMatLabel(mat)) mat = '';
  var area = 'موقع الزرعة ' + isvRef(p.tooth);
  var payload = {
    doctor_id: currentUser.id, patient_id: patientId,
    type: label, description: area,
    cost: cost, date: date, notes: notes,
    tooth_num: null, surface: null, arch: p.arch,
    status: status, provider_id: pendingProviderId,
    treatment_key: getTreatment(key) ? key : null,
    currency: window.SyDentCurPick.read('toothCost'),
    implant_site: String(p.tooth)                        /* M281 */
  };
  if (mat) payload.implant_mat = mat;                    /* M281 */
  var lot = isvLotKind(p.kind) ? isvLotRead() : '';
  if (lot) payload.implant_lot = lot;                    /* ج4-أ (M285) */
  if (units > 1) payload.units = units;
  var rS = await window.sb.from('ledger_sessions').insert(payload).select().single();
  /* قبل M285: العمودُ غائب ⇒ يُعاد الحفظ بلا اللوت بدل أن تضيع الخدمة (نمط #250) */
  if (rS.error && payload.implant_lot && /implant_lot/.test((rS.error.message || '') + ' ' + (rS.error.details || ''))) {
    delete payload.implant_lot;
    rS = await window.sb.from('ledger_sessions').insert(payload).select().single();
  }
  if (rS.error || !rS.data) {
    console.error('implant site service ledger insert error:', rS.error);
    var em = (rS.error && (rS.error.message || '')) || '';
    showToast(/implant_site|implant_mat/.test(em) ? '⚠️ خدمات موقع الزرع تحتاج تحديث قاعدة البيانات — حدّث الصفحة وأعد المحاولة' : '⚠️ تسجيل الخدمة فشل — تحقّق من الاتصال وأعد المحاولة');
    return;   /* الخطوةُ وسياقُها يبقيان (إعادةُ المحاولة أو الإلغاء) */
  }
  var sess = rS.data;
  sessions.unshift(sess); sortByDateDesc(sessions);
  if (window.logAudit) {
    window.logAudit('session.create', {
      entityId: sess.id, patientId: patientId, patientName: (patient && patient.name) || '',
      description: 'إضافة جلسة (' + area + '): ' + label + ' — ' + cost + ' ' + _rowLbl(sess),
      newValue: { type: label, cost: cost, date: date, status: status, provider_id: pendingProviderId, scope: 'implant_site_service', site: String(p.tooth), material: mat || null }
    });
  }
  await reallocatePatientFunds();
  if (dnFree.length) await window.SyDenture.release(dnFree);
  var dnTxt = dnFree.length ? window.SyDenture.freeText(label) : '';
  var upd = {};
  if (!patient.last_visit || date > patient.last_visit) upd.last_visit = date;
  if (patient.status === 'جديد') upd.status = 'تحت العلاج';
  if (Object.keys(upd).length) {
    await window.sb.from('patients').update(upd).eq('id', patientId).eq('doctor_id', currentUser.id);
    Object.assign(patient, upd);
  }
  renderTeeth(); renderStats(); renderInfo(); renderSessions(); renderRecentSessions(); renderPayments(); renderTimeline();
  var openLab = (typeof _regOpenLabAfterSave !== 'undefined') && _regOpenLabAfterSave === true;
  isvClearPending();
  pendingRegionalType = null; pendingRegionalQuadrant = null; pendingRegionalQuadrants = []; pendingRegionalArch = null; pendingRegionalArches = [];
  closeModal('toothModal');
  if (openLab) {
    openLabOrderModal({
      session_id: sess.id, treatment_key: key,
      tooth_num: String(p.tooth),   /* رقمُ السن بطلب المخبر = سنُّ الموقع (مراجعة 19/12/2026: كان الحقلُ فارغاً والموقعُ بالملاحظة وحدها) */
      notes: area + (notes ? ' — ' + notes : ''),
      provider_id: pendingProviderId || null,
      draft: status !== 'completed'
    });
    showToast('✅ تم تسجيل ' + label + ' — ' + area + ' — أكمل بيانات المخبر');
  } else {
    showToast(dnTxt || ('✅ تم تسجيل ' + label + (status === 'planned' ? ' مخطّطاً' : '') + ' — ' + area));
  }
  if (status === 'completed' && typeof maybePromptMaterialDeduction === 'function') {
    if (openLab) window._pendingMatDeduct = { k: key, l: label, m: 1, s: [sess.id] };
    else {
      try { await maybePromptMaterialDeduction(key, label, 1, [sess.id]); }
      catch (e) { console.warn('implant site service material deduction skipped:', e); }
    }
  }
}

window.SyImplantSvc = {
  isTreatment: isvIsTreatment, kind: isvKind, isSession: isvIsSession, site: isvSite, treatments: isvTreatments,
  allowedOnTooth: isvAllowedOnTooth, why: isvWhy, completeWhy: isvCompleteWhy, sessionsOf: isvSessionsOf, matLabel: isvMatLabel,
  start: isvStart, saveReady: isvSaveReady, save: isvSave, clearPending: isvClearPending,
  tipRow: isvTipRow, where: isvWhere,
  crownOf: isvCrownOf, abutOf: isvAbutOf, onImplantOnly: isvOnImplantOnly, plannedCrowns: isvPlannedCrowns, crownOfferFor: isvCrownOfferFor, offerCrown: isvOfferCrown, socketBox: isvSocketBox, socketMat: isvSocketMat, socketLot: isvSocketLot, lotLabel: isvLotLabel, lotKind: isvLotKind, SOCKET_KEY: ISV_SOCKET_KEY
};
