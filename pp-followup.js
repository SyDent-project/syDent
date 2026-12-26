/* ═══════════════════════════════════════════════════════════════════════════
   SyDent — pp-followup.js (M210 · ج1): جلساتُ المتابعة
   ───────────────────────────────────────────────────────────────────────────
   علاجٌ يمتدّ على زيارات (غسلُ أقنيةٍ لخرّاج · تحضيرٌ ثم تركيب · تجاربُ جهاز) تُسجَّل زياراتُه اللاحقة مربوطةً بجلسته
   الأساسية، بلا فاتورةٍ جديدة. المراجعة: Open Dental («Group for Multiple Visits» — Complete (In Process)) · axiUm
   (In Process وكلُّ زيارةٍ تُوثَّق) · Dentolize · CareStack Clinical Cases · البرنامجُ الذي عرضه المالك.

   النموذج (migrations/210_followup_sessions.sql):
   • المتابعةُ صفٌّ بـledger_sessions يحمل parent_id (أساسيتَه) — مستوى واحد، cost = 0 دائماً، وبلا سنّ ولا سطح ولا مفتاح
     علاج: موضعُها يُقرأ من أساسيتها هنا. محرّكُ المخطط يطابق الجلسات بالسن والسطح والمفتاح فلا يرى المتابعةَ أبداً،
     ومسارُ المواد لا يراها (لا مفتاح)، والتوزيعُ المالي لا يراها (cost = 0 — محرّرُ التوزيع يشترط cost > 0).
   • الأساسيةُ تحمل followup_state: 'open' («قيد الإنجاز») · 'closed' («اكتمل») · 'stopped' («توقّف» — بدأ ولم يكتمل، بسببه followup_reason · M241) ·
     NULL (جلسةٌ عادية). الإغلاقُ والإيقافُ قرارُ الطبيب، وكلاهما يلغي الزيارةَ المخطّطة بالنداء نفسه (القاعدة).
   • الكتابةُ بدالّتين ذرّيتين (session_followup_add · session_followup_set_state)؛ الحذفُ بـdelSession القائم
     (القاعدةُ تحذف متابعاتِ الأساسية معها، وتعيد الأساسية عاديةً بعد آخر متابعة).
   المداخل: زرُّ «متابعة» بصفّ الجلسة المنجزة · «جلسة متابعة» بنافذة «جلسة جديدة» · شارةُ الحالة بالأساسية.
   القسمُ الأول دوالٌّ نقيّة (بلا DOM) يُبرهَن بـnode؛ المعرّفات والأصناف ببادئة fu-.
   ═══════════════════════════════════════════════════════════════════════════ */

/* ── (١) النقيّ ─────────────────────────────────────────────────────────── */
var FU_OB_TYPE = 'رصيد سابق (قبل SyDent)';        /* patient-profile.html OB_SESSION_TYPE */
var FU_NOSHOW_TYPE = 'رسم موعد لم يحضر';          /* appointments.html NO_SHOW_FEE_TYPE_LABEL */
var FU_NOSHOW_DESC = 'رسم عدم الحضور';
/* العلاجُ متعدّدُ الجلسات افتراضياً حسب تصنيفه (قرار المالك 17/11/2026: لبية · تيجان وجسور · زرع · أجهزة · تقويم) —
   treatments.multi_visit (true/false) قرارُ العيادة ويغلب؛ NULL = هذا الافتراضي. خدماتُ الجهاز (denture_svc) زيارةٌ واحدة. */
var FU_MULTI_CATS = { endodontics: 1, prosthodontics: 1, prosth_cosmetic: 1, prosth_removable: 1, implantology: 1, orthodontics: 1 };
var FU_STEPS = {
  endodontics: ['غسل أقنية', 'ضماد دوائي', 'تحضير أقنية', 'حشو أقنية', 'ترميم نهائي'],
  prosthodontics: ['طبعة', 'تجربة', 'تعديل الإطباق', 'إلصاق نهائي', 'إعادة إلصاق'],   /* بند ٣ (22/12/2026): «إعادة إلصاق» — تاجٌ أو جسرٌ أو فينيرٌ أو Inlay/Onlay سقط بعد اكتماله */
  prosth_cosmetic: ['طبعة', 'تجربة', 'تعديل الإطباق', 'إلصاق نهائي', 'إعادة إلصاق'],
  prosth_removable: ['طبعة نهائية', 'تسجيل العضة', 'تجربة الأسنان', 'تسليم', 'تعديل بعد التسليم'],
  implantology: ['فك القطب', 'إزالة غشاء', 'كشف الزرعة', 'مشكّل لثة', 'طبعة', 'تجربة', 'تركيب الدعامة', 'تركيب التاج', 'إعادة إلصاق'],   /* بند ٣: تاجُ الزرعة */   /* 19/12/2026 (طلب المالك): مشكّل اللثة · إزالة الغشاء · الدعامة */
  orthodontics: ['تبديل السلك', 'تفعيل الجهاز', 'إعادة إلصاق حاصرة', 'مراجعة دورية'],
  surgical: ['فك القطب', 'إزالة غشاء', 'مراجعة الشفاء', 'ضماد'],
  periodontics: ['جلسة تالية', 'إعادة تقييم'],
  /* M292 (22/12/2026): تصنيفاتٌ كانت تأخذ «مراجعة · استكمال العلاج · فك القطب» · و«تاج على زرعة» بخطواته لا بخطوات الجراحة */
  restorative: ['ترميم مؤقت', 'حشوة نهائية', 'تعديل الإطباق', 'تلميع الحشوة', 'مراجعة'],
  pediatric: ['ضماد دوائي', 'حشو أقنية', 'ترميم نهائي', 'تركيب التاج', 'تركيب حافظ المسافة', 'مراجعة'],
  cosmetic: ['جلسة تبييض', 'تسليم قوالب التبييض', 'تقييم اللون', 'مراجعة'],
  facial: ['جلسة تالية', 'جلسة رتوش', 'مراجعة النتيجة'],
  implant_crown: ['طبعة', 'تجربة', 'تعديل الإطباق', 'تركيب التاج', 'إعادة إلصاق'],
  _default: ['مراجعة', 'استكمال العلاج', 'فك القطب']
};
/* كلماتٌ مفردة ملتبسة خارج القاموس الإنجليزي المشترك («تجربة» اسمُ خطة اشتراكٍ أيضاً) — شريحتُها تحمل نصَّها الإنجليزي صريحاً (data-en) */
var FU_STEP_EN = { 'طبعة': 'Impression', 'تجربة': 'Try-in', 'تسليم': 'Fit', 'ضماد': 'Dressing', 'مراجعة': 'Review', 'تجربة الهيكل': 'Framework try-in' };   /* ج2-ج: «تجربة الهيكل» اسمُ مرحلة مخبر */
/* خطوةُ متابعةٍ مخزّنة تطابق كلمةً ملتبسة (أو اسمَ مرحلة مخبر) ⇒ إنجليزيتُها على العنصر نفسه (data-en) — القاموسُ المشترك لا يحملها */
function fuStepEnAttr(step) { var e = FU_STEP_EN[String(step == null ? '' : step).trim()]; return e ? ' data-en="' + fuEsc(e) + '"' : ''; }
var FU_STEP_MAX = 80, FU_NOTES_MAX = 2000;
/* M241: «توقّف العلاج» — علاجٌ بدأ ولم يكتمل (قُلع السن · لم يعد المريض · تغيّرت الخطة): حالةٌ ثالثة غيرُ «اكتمل»، بسببٍ يختاره الطبيب أو يكتبه.
   المراجعة: CDT يفرد «incomplete endodontic therapy» (D3332) · استمارةُ NHS تسجّل العلاجَ غير المكتمل بتاريخ آخر زيارة · Dentally «incomplete treatment». */
var FU_STOP_REASONS = ['قُلع السن', 'لم يعد المريض لإكمال العلاج', 'تغيّرت خطة العلاج'];
var FU_REASON_MAX = 120;

function fuList(list) { return list || ((typeof sessions !== 'undefined' && sessions) ? sessions : []); }
function fuIsChild(s) { return !!(s && s.parent_id); }
function fuBaseOf(s, list) {
  if (!fuIsChild(s)) return null;
  var L = fuList(list);
  for (var i = 0; i < L.length; i++) { if (L[i] && L[i].id === s.parent_id) return L[i]; }
  return null;
}
function fuSortKids(arr) {
  return arr.slice().sort(function (a, b) {
    var x = String(a.date || '') + '|' + String(a.created_at || ''), y = String(b.date || '') + '|' + String(b.created_at || '');
    return x < y ? -1 : (x > y ? 1 : 0);
  });
}
/* متابعاتُ الأساسية — الأقدمُ أولاً (متابعة 1 ثم 2…) */
function fuChildren(baseId, list) {
  if (!baseId) return [];
  return fuSortKids(fuList(list).filter(function (s) { return s && s.parent_id === baseId; }));
}
function fuIndex(s, list) {
  if (!fuIsChild(s)) return 0;
  var k = fuChildren(s.parent_id, list);
  for (var i = 0; i < k.length; i++) { if (k[i].id === s.id) return i + 1; }
  return 0;
}
function fuState(s) {
  return (s && !s.parent_id && (s.followup_state === 'open' || s.followup_state === 'closed' || s.followup_state === 'stopped')) ? s.followup_state : '';
}
/* M241: سببُ التوقّف (مع «توقّف» وحدها) · الزياراتُ المخطّطة لعلاج */
function fuReason(s) { return (fuState(s) === 'stopped' && s.followup_reason) ? String(s.followup_reason) : ''; }
function fuPlannedKids(baseId, list) {
  return fuChildren(baseId, list).filter(function (k) { return (k.status || 'completed') === 'planned'; });
}
/* سطرُ التنبيه قبل إنهاء علاجٍ (اكتمل أو توقّف) له زيارةٌ مخطّطة: القاعدةُ تلغيها بالنداء نفسه (M241) وموعدُها يبقى بالمواعيد */
function fuDropNote(kids) {
  if (!kids || !kids.length) return '';
  return kids.length === 1
    ? 'زيارته المخطّطة (' + fuDate(kids[0].date) + ') تُلغى، وموعدها يبقى في المواعيد.'
    : 'زياراته المخطّطة (' + kids.length + ') تُلغى، ومواعيدها تبقى في المواعيد.';
}
/* صفُّ رسمٍ أو رصيدٍ مُرحَّل — ليس علاجاً يُتابَع */
function fuIsFee(s) {
  if (!s) return false;
  var t = String(s.type || '').trim();
  return t === FU_OB_TYPE || t === FU_NOSHOW_TYPE || s.description === FU_NOSHOW_DESC;
}
/* هل تقبل هذه الجلسةُ متابعة: منجزة، ليست متابعة، وليست رسماً */
function fuCanFollow(s) {
  return !!s && !!s.id && !s.parent_id && (s.status || 'completed') === 'completed' && !fuIsFee(s);
}
/* ترتيبُ الجدول: كلُّ متابعةٍ تحت أساسيتها مباشرةً بترتيبها الزمني؛ ترتيبُ الأساسيات كما وصل. متابعةٌ أساسيتُها خارج القائمة تبقى بمكانها. */
function fuOrder(rows) {
  var arr = rows || [], ids = {}, kids = {}, out = [];
  arr.forEach(function (r) { if (r && r.id) ids[r.id] = true; });
  arr.forEach(function (r) { if (r && fuIsChild(r) && ids[r.parent_id]) (kids[r.parent_id] = kids[r.parent_id] || []).push(r); });
  arr.forEach(function (r) {
    if (!r) return;
    if (fuIsChild(r) && ids[r.parent_id]) return;
    out.push(r);
    if (kids[r.id]) fuSortKids(kids[r.id]).forEach(function (k) { out.push(k); });
  });
  return out;
}
/* ما لا يُعدّ إجراءً: المتابعةُ زيارةٌ توثّق علاجاً قائماً — تُستثنى من عدّ الإجراءات ومتوسّطها، وتبقى زيارة. */
function fuProcedures(list) { return (list || []).filter(function (s) { return !fuIsChild(s); }); }
function fuMultiVisitDefault(t) {
  if (t && t.implant_svc) return t.implant_svc === 'crown';   /* M281 (قرار المالك 19/12/2026): خدمةُ موقع زرع — التاجُ وحده متعددُ الزيارات افتراضاً؛ الطعمُ والغشاءُ ورفعُ الجيب جلسةٌ منتهية */
  if (t && (t.resto_kind === 'inlay' || t.resto_kind === 'onlay')) return true;   /* بند ٣ (طلب المالك 22/12/2026): الـ Inlay والـ Onlay مخبريّان — تحضيرٌ وطبعة ثم إلصاق */
  if (t && t.resto_kind === 'veneer' && t.needs_lab === false) return false;   /* قرار المالك 22/12/2026: الفينيرُ المباشر (كومبوزيت بلا مخبر) جلسةٌ واحدة — المخبريُّ يبقى متعدّد الجلسات */
  return !!t && !t.denture_svc && !t.bridge_svc && FU_MULTI_CATS[String(t.category || '')] === 1;
}
function fuMultiVisit(t) {
  if (!t) return false;
  if (t.multi_visit === true || t.multi_visit === false) return t.multi_visit;
  return fuMultiVisitDefault(t);
}
/* سطرُ التنبيه قبل حذف أساسيةٍ لها متابعات — صيغةٌ واحدة بنافذتَي الحذف (الجدول · إزالةُ العلاج من المخطط) */
function fuDeleteNote(n) { return n > 0 ? 'جلسات المتابعة المرتبطة بها (' + n + ') تُحذف معها' : ''; }
function fuStepsFor(category) { return (FU_STEPS[String(category || '')] || FU_STEPS._default).slice(); }
/* بند ٣: صنفُ خطوات العلاج — الـ Inlay/Onlay ترميمان (restorative) بخطوات التعويضات الثابتة (طبعة · تجربة · إلصاق) */
function fuStepCat(t) { return !t ? '' : ((t.resto_kind === 'inlay' || t.resto_kind === 'onlay') ? 'prosthodontics' : t.implant_svc === 'crown' ? 'implant_crown' : String(t.category || '')); }
var FU_RECEMENT = 'إعادة إلصاق';
function fuCleanStep(v) { return String(v == null ? '' : v).replace(/\s+/g, ' ').trim(); }
/* ── (١-ب) المتابعةُ الجماعية (M290 · طلب المالك 21/12/2026: «يكون في تحديد عالجلسات لاعملن متابعة واحدة» — «لكل العلاجات يلي
   بتحتاج متابعة»): زيارةٌ واحدة تُسجَّل/تُخطَّط لعدّة علاجات بنقرة. كلُّ علاجٍ يأخذ متابعتَه الخاصة بالقواعد نفسها
   (session_followup_add_many · session_followup_plan_many — كلُّها أو لا شيء). نافذةُ المتابعة نفسُها: العلاجُ الذي فُتحت منه +
   «رفقتُه» محدّدةٌ تلقائياً (نفسُ العلاج بنفس اليوم وكلاهما بحاجة متابعة — الفينيراتُ الستّة) + علاجاتٌ أخرى بحاجة متابعة غيرُ محدّدة. */
var FU_GROUP_MAX = 32;
/* «لعلاجين» · «لـ 3 علاجات» · «لـ 12 علاجاً» — العددُ بصيغته العربية */
function fuCountTx(n) { return n === 2 ? 'لعلاجين' : (n <= 10 ? 'لـ ' + n + ' علاجات' : 'لـ ' + n + ' علاجاً'); }
function fuKeyOf(s) {
  var k = (s && typeof sessionTreatmentKey === 'function') ? sessionTreatmentKey(s) : (s && s.treatment_key);
  return k ? 'k:' + k : 'n:' + String((s && s.type) || '').trim();
}
/* علاجٌ بحاجة متابعة: «قيد الإنجاز»، أو متعدّدُ الجلسات لم تبدأ متابعتُه (لا حالة) — المكتملُ والمتوقّفُ لا يُقترحان */
function fuGroupable(s) {
  var st = fuState(s);
  return st === 'open' || (!st && fuMultiVisit(fuTreatmentOf(s)));
}
function fuIsSibling(a, b) {
  return !!a && !!b && a.id !== b.id && fuGroupable(a) && fuGroupable(b) && fuKeyOf(a) === fuKeyOf(b)
    && String(a.date || '').slice(0, 10) === String(b.date || '').slice(0, 10);
}
/* مرشّحو المتابعة الجماعية لعلاجٍ فُتحت منه النافذة: الرفقةُ أولاً بترتيبها، ثم بقيةُ ما يحتاج متابعة الأحدثُ أولاً.
   «الزيارة التالية» (plan) تستثني علاجاً له زيارةٌ مخطّطة أصلاً (لا زيارتان قادمتان للعلاج نفسه). */
function fuGroupCands(base, list, mode, keep) {
  if (!base) return [];
  var L = fuList(list).filter(function (s) {
    return fuCanFollow(s) && s.id !== base.id && fuGroupable(s) && !(mode === 'plan' && (fuNextPlanned(s.id, list) || fuSitePlanned(s.id)));
  });
  var sib = L.filter(function (s) { return fuIsSibling(base, s); });
  var rest = L.filter(function (s) { return !fuIsSibling(base, s); }).map(function (s, i) { return { s: s, i: i }; }).sort(function (a, b) {
    var x = String(a.s.date || ''), y = String(b.s.date || '');
    return x !== y ? (x < y ? 1 : -1) : a.i - b.i;
  }).map(function (x) { return x.s; });
  var all = sib.map(function (s) { return { s: s, sib: true }; }).concat(rest.map(function (s) { return { s: s, sib: false }; }));
  var out = all.slice(0, FU_GROUP_MAX - 1);
  /* بند ٢: ما حُدّد من المخطط (keep) يبقى ظاهراً ولو تجاوز الحدّ — يحلّ محلَّ آخر غير المحدّدين */
  var kept = all.slice(FU_GROUP_MAX - 1).filter(function (c) { return (keep || []).indexOf(c.s.id) > -1; });
  for (var j = out.length - 1; j >= 0 && kept.length; j--) { if ((keep || []).indexOf(out[j].s.id) < 0) out[j] = kept.shift(); }
  return out;
}
/* مراجعة 22/12: زيارةٌ قادمة مخطّطة على موقع الزرع نفسه تحت خدمةٍ أخرى (#428 · imfPlannedVisitFor) تُعامل كزيارةٍ مخطّطة للعلاج —
   لا يُسأل عن حجزها ولا يُقترح بـ«الزيارة التالية» الجماعية */
function fuSitePlanned(id) { return typeof imfPlannedVisitFor === 'function' && !!imfPlannedVisitFor(id); }
function fuGroupDefault(base, list, mode) { return fuGroupCands(base, list, mode).filter(function (c) { return c.sib; }).map(function (c) { return c.s.id; }); }
/* ── (١-ج) المتابعةُ من المخطط (طلب المالك 21/12/2026 — بند ٢: «سن عليه علاج … زر ياخدني على مودل المتابعة» + «التحديد المتعدد
   لازم يكون ذكي حسب الحالة»): علاجاتُ السنّ التي تحتاج متابعة (قيد الإنجاز، أو متعدّدةُ الجلسات لم تبدأ) — الأحدثُ أولاً.
   المخطّطُ والمكتملُ والمتوقّفُ لا تُحسب. */
function fuToothNum(s) { return (s && s.tooth_num != null && s.tooth_num !== '') ? String(s.tooth_num) : ''; }
/* مراجعة 22/12: جلسةُ الجسر تحمل أسنانَه كلَّها («44,45,46») — العلاجُ على السنّ إن كان أحدَها */
function fuTeethOf(s) {
  var t = fuToothNum(s);
  if (t) return t.split(/\s*,\s*/).filter(function (x) { return !!x; });
  /* مراجعة M291: خدمةُ موقع زرعة (تاجٌ على زرعة · دعامة…) جلسةُ فكٍّ بسنّها implant_site — على سنّها بشريط المتابعة والتحديد المتعدد */
  var site = parseInt(s && s.implant_site, 10);
  return (s && site >= 11 && site <= 48) ? [String(site)] : [];
}
function fuOnTooth(s, n) { return fuTeethOf(s).indexOf(String(n == null ? '' : n)) > -1; }
function fuToothBases(n, list) {
  var key = String(n == null ? '' : n);
  if (!key) return [];
  return fuList(list).filter(function (s) { return fuCanFollow(s) && fuGroupable(s) && fuOnTooth(s, key); })
    .map(function (s, i) { return { s: s, i: i }; }).sort(function (a, b) {
      var x = String(a.s.date || ''), y = String(b.s.date || '');
      if (x !== y) return x < y ? 1 : -1;
      return a.i - b.i;
    }).map(function (x) { return x.s; });
}
/* أسنانُ «تحديد متعدد»: علاجاتُها بترتيب الأسنان كما حُدّدت (بلا تكرار، حتى ٣٢) + الأسنانُ التي لا شيء عليها */
function fuTeethBases(nums, list) {
  var seenT = {}, seen = {}, bases = [], skipped = [];
  (nums || []).forEach(function (n) {
    var k = String(n == null ? '' : n);
    if (!k || seenT[k]) return;
    seenT[k] = 1;
    var b = fuToothBases(k, list);
    if (!b.length) skipped.push(k);
    b.forEach(function (s) { if (!seen[s.id]) { seen[s.id] = 1; bases.push(s); } });
  });
  return { bases: bases.slice(0, FU_GROUP_MAX), skipped: skipped, over: bases.length > FU_GROUP_MAX };
}
/* من نافذة السن: علاجاتُ السنّ كلُّها + رفقةُ أحدثها (نفسُ العلاج بنفس اليوم على أسنانٍ أخرى) */
function fuToothGroup(n, list) {
  var b = fuToothBases(n, list);
  if (!b.length) return null;
  var ids = b.map(function (s) { return s.id; });
  fuGroupDefault(b[0], list, 'done').forEach(function (id) { if (ids.indexOf(id) < 0) ids.push(id); });
  ids = ids.slice(0, FU_GROUP_MAX);
  return { first: ids[0], rest: ids.slice(1) };
}
/* سطرُ شريط المتابعة بنافذة السن: أسماءُ علاجاته التي تحتاج متابعة */
function fuToothInfoText(bases) {
  if (!bases || !bases.length) return '';
  return 'بحاجة متابعة: ' + bases.map(function (s) { return String(s.type || 'علاج'); }).join(' · ');
}
/* شرائحُ الخطوات لعلاجاتٍ مختلفة: اتحادُ خطواتها بترتيب ظهورها */
function fuStepsOfGroup(bases) {
  var out = [];
  (bases || []).forEach(function (b) { fuStepsNow(b).forEach(function (st) { if (out.indexOf(st) < 0) out.push(st); }); });
  return out;
}
/* أبكرُ تاريخٍ للزيارة: بعد أحدث علاجٍ في المجموعة */
function fuGroupMinDate(bases) {
  var m = '';
  (bases || []).forEach(function (b) { var d = b && b.date ? String(b.date).slice(0, 10) : ''; if (d > m) m = d; });
  return m;
}

/* ── (٢) القراءةُ من سياق الصفحة ───────────────────────────────────────── */
function fuTreatmentOf(base) {
  if (!base) return null;
  var key = (typeof sessionTreatmentKey === 'function') ? sessionTreatmentKey(base) : base.treatment_key;
  var t = (key && typeof getTreatment === 'function') ? getTreatment(key) : null;
  if (t) return t;
  var all = (typeof TREATMENTS !== 'undefined' && Array.isArray(TREATMENTS)) ? TREATMENTS : [];
  for (var i = 0; i < all.length; i++) { if (all[i] && all[i].name === base.type) return all[i]; }
  return null;
}
function fuSteps(base) { return fuStepsFor(fuStepCat(fuTreatmentOf(base))); }   /* الجاهزةُ لنوع العلاج — القائمةُ المعروضة fuStepsNow */
/* M292: مفتاحُ العلاج وتصنيفُ خطواته — نطاقا القائمة المعدَّلة (SyFuSteps بـappt-followup.js) */
function fuStepScope(base) {
  var t = fuTreatmentOf(base);
  return { key: t ? String(t.id || t.treatment_key || '') : '', cat: fuStepCat(t) || 'other', name: String((t && t.name) || (base && base.type) || 'علاج') };
}
/* الخطواتُ كما هي الآن { n, f, k }: قائمةُ العيادة إن عدّلتها، وإلا الجاهزة بعلاماتها «نهائية» */
function fuStepItems(base) {
  var sc = fuStepScope(base), own = window.SyFuSteps ? window.SyFuSteps.custom(sc.key, sc.cat) : null;
  if (own) return own;
  var fin = (window.SyApptFu && window.SyApptFu.finals) ? window.SyApptFu.finals(sc.cat) : [];
  return fuStepsFor(sc.cat).map(function (n) { return { n: n, f: fin.indexOf(n) > -1 }; });
}
function fuStepsNow(base) { return fuStepItems(base).map(function (x) { return x.n; }); }
/* اسمُ خطوةٍ جاهزة كما سمّتها العيادة لهذا العلاج (وإلا الأصلي) */
function fuStepName(base, orig) {
  var hit = fuStepItems(base).filter(function (x) { return (x.k || x.n) === orig; })[0];
  return hit ? hit.n : orig;
}
/* بند ٣: علاجٌ مكتمل خطواتُه فيها «إعادة إلصاق» (تاجٌ · جسرٌ · فينيرٌ · Inlay/Onlay · تاجُ زرعة) — زيارتُه تُسجَّل من نافذة السن أيضاً */
function fuRecementable(s) { return fuCanFollow(s) && fuState(s) === 'closed' && fuSteps(s).indexOf(FU_RECEMENT) > -1; }
function fuToothRecement(n, list) {
  var key = String(n == null ? '' : n);
  if (!key) return [];
  return fuList(list).filter(function (s) { return fuRecementable(s) && fuOnTooth(s, key); })
    .map(function (s, i) { return { s: s, i: i }; }).sort(function (a, b) {
      var x = String(a.s.date || ''), y = String(b.s.date || '');
      if (x !== y) return x < y ? 1 : -1;
      return a.i - b.i;
    }).map(function (x) { return x.s; });
}
/* M291: خدمةُ «إعادة إلصاق» المدفوعة لهذا السن (علاجُ «خدمة على تعويض ثابت» باسمٍ فيه «إلصاق») — null حيث لا خدمةَ أو لا يقبلها السن */
function fuRecementPaid(n) {
  var B = window.SyBridgeSvc;
  if (!B || !B.treatments || !B.allowedOnTooth || !B.allowedOnTooth(parseInt(n, 10))) return null;
  var l = B.treatments().filter(function (t) { return /إلصاق|الصاق/.test(String(t.name || '')); });
  return l.length ? l[0] : null;
}
function fuToothRecementText(bases) {
  if (!bases || !bases.length) return '';
  return 'مكتمل: ' + bases.map(function (s) { return String(s.type || 'علاج'); }).join(' · ');
}
/* موضعُ الأساسية كما يعرضه جدولُ الجلسات — نصٌّ خام (يُهرَّب عند الرسم) */
function fuWhereText(base) {
  if (!base) return '';
  if (base.tooth_num) return (typeof sessionToothChipText === 'function') ? sessionToothChipText(String(base.tooth_num), base.surface) : ('سن ' + base.tooth_num);
  if (base.quadrant && typeof QUADRANT_LABELS !== 'undefined' && QUADRANT_LABELS[base.quadrant]) return QUADRANT_LABELS[base.quadrant];
  if (base.arch) {
    var dw = (window.SyDenture && window.SyDenture.sessWhere) ? window.SyDenture.sessWhere(base) : '';
    return dw || ((typeof ARCH_LABELS !== 'undefined' && ARCH_LABELS[base.arch]) ? ARCH_LABELS[base.arch] : '');
  }
  return '';
}
function fuBaseLabel(base) {
  if (!base) return '';
  var w = fuWhereText(base);
  return String(base.type || 'علاج') + (w ? ' — ' + w : '');
}
/* سطرُ المتابعة للمساعد الذكي (ملخّص المريض · كتاب الإحالة): موضعُ أساسيتها وما تمّ فيها — نصٌّ خام يُضاف لأجزاء السطر */
function fuAiParts(s) {
  if (!fuIsChild(s)) return [];
  var out = [], w = fuWhereText(fuBaseOf(s));
  if (w) out.push(w);
  if (s.description) out.push(String(s.description).slice(0, 80));
  return out;
}
function fuEsc(v) { return (typeof escapeHtml === 'function') ? escapeHtml(v) : String(v == null ? '' : v).replace(/[&<>"']/g, function (c) { return '&#' + c.charCodeAt(0) + ';'; }); }
function fuDate(d) { return (typeof fmtD === 'function') ? fmtD(d) : String(d || '').slice(0, 10); }

/* ── (٣) ما يرسمه جدولُ الجلسات ─────────────────────────────────────────── */
/* خانتا «العلاج» و«السن» لصفّ المتابعة: الترقيمُ من ترتيبها بين أخواتها، والموضعُ من أساسيتها */
function fuChildView(s) {
  var base = fuBaseOf(s), n = fuIndex(s), w = base ? fuWhereText(base) : '';
  return {
    base: base,
    type: '<span class="fu-tag" title="' + fuEsc(base ? 'جلسة متابعة لـ ' + fuBaseLabel(base) : 'جلسة متابعة') + '"><span class="fu-arrow" aria-hidden="true"></span>متابعة' + (n ? ' ' + n : '') + '</span>',   /* الزاويةُ مرسومةٌ بالـCSS: تتبع اتجاه الصفحة ولا تتعلّق بخطّ الجهاز */
    where: w ? '<span class="sess-chip tone tone-gray">' + fuEsc(w) + '</span>' : ''
  };
}
/* شارةُ حالة العلاج على الأساسية — زرٌّ يُغلق العلاج أو يعيد فتحه */
/* M213: عددُ المتابعات بالشارة = الزياراتُ التي تمّت — المخطّطةُ لم تحدث بعد */
function fuDoneCount(baseId) {
  return fuChildren(baseId).filter(function (k) { return (k.status || 'completed') === 'completed'; }).length;
}
function fuStateBadge(s) {
  var st = fuState(s);
  if (!st) return '';
  var n = fuDoneCount(s.id);
  if (st === 'stopped')   /* M241: توقّف ولم يكتمل — السببُ بالتلميح وبرسالة إعادة الفتح */
    return '<button type="button" class="sess-chip cbadge tone tone-gray fu-state" onclick="fuSetState(\'' + s.id + '\',\'open\')" title="'
      + fuEsc('توقّف العلاج' + (fuReason(s) ? ' — السبب: ' + fuReason(s) : '') + ' — اضغط لإعادة فتحه') + '">توقّف' + (n ? ' · ' + n : '') + '</button>';
  if (st === 'open' && !n && fuChildren(s.id).length)   /* M213: زيارةٌ مخطّطة فقط ⇒ «قيد الإنجاز» بلا عدد — لا يُغلق علاجٌ قبل زيارةٍ تمّت؛ M241: يُوقَف إن توقّف */
    return '<button type="button" class="sess-chip cbadge tone tone-orange fu-state" onclick="fuSetState(\'' + s.id + '\',\'ask\')" title="العلاج قيد الإنجاز — زيارتُه التالية مخطّطة · اضغط إن توقّف العلاج">قيد الإنجاز</button>';
  if (st === 'open' && !fuChildren(s.id).length)   /* M211: «يحتاج جلسات متابعة» عند التسجيل — قيد الإنجاز قبل أول متابعة */
    return '<button type="button" class="sess-chip cbadge tone tone-orange fu-state" onclick="fuSetState(\'' + s.id + '\',\'ask\')" title="العلاج يحتاج جلسات متابعة — اضغط لتغيير حالته">قيد الإنجاز</button>';
  return st === 'open'
    ? '<button type="button" class="sess-chip cbadge tone tone-orange fu-state" onclick="fuSetState(\'' + s.id + '\',\'ask\')" title="العلاج قيد الإنجاز — اضغط عند اكتماله أو توقّفه">قيد الإنجاز · ' + n + '</button>'
    : '<button type="button" class="sess-chip cbadge tone tone-green fu-state" onclick="fuSetState(\'' + s.id + '\',\'open\')" title="اكتمل العلاج — اضغط لإعادة فتحه">اكتمل · ' + n + '</button>';
}
/* القائمةُ المنسدلة تحت الأساسية (طلب المالك 17/11/2026): المتابعاتُ مطويّةٌ افتراضياً، وزرُّ «المتابعات (N)» بخانة العلاج
   يفتحها ويطويها بلا إعادة رسم. الحالةُ بالذاكرة للصفحة المفتوحة؛ حفظُ متابعةٍ يفتح مجموعتَها. عرضٌ فقط — يعمل بالقراءة فقط. */
var _fuExpanded = {};
function fuIsExpanded(baseId) { return !!_fuExpanded[baseId]; }
function fuToggleChip(s) {
  if (!s || fuIsChild(s)) return '';
  var n = fuChildren(s.id).length;
  if (!n) return '';
  var open = fuIsExpanded(s.id);
  return '<button type="button" class="fu-toggle" data-test="pp-fu-toggle" data-fu-toggle="' + fuEsc(s.id) + '" aria-expanded="' + open + '" onclick="fuToggle(\'' + s.id + '\')"'
    + ' title="' + (open ? 'إخفاء جلسات المتابعة' : 'عرض جلسات المتابعة') + '"><span class="fu-chev" aria-hidden="true"></span>المتابعات (' + n + ')</button>';
}
/* صفُّ المتابعة: مطويٌّ ما لم تُفتح مجموعةُ أساسيته */
function fuRowAttrs(s) {
  return ' class="fu-row' + (fuIsExpanded(s.parent_id) ? '' : ' fu-hidden') + '" data-fu-parent="' + fuEsc(s.parent_id) + '"';
}
function fuToggle(baseId) {
  if (!baseId) return;
  var open = !fuIsExpanded(baseId);
  _fuExpanded[baseId] = open;
  var id = String(baseId);   /* مطابقةُ القيمة نفسها — لا محدِّدٌ مبنيٌّ من المعرّف فلا هروب */
  document.querySelectorAll('tr[data-fu-parent]').forEach(function (tr) { if (tr.getAttribute('data-fu-parent') === id) tr.classList.toggle('fu-hidden', !open); });
  document.querySelectorAll('[data-fu-toggle]').forEach(function (b) {
    if (b.getAttribute('data-fu-toggle') !== id) return;
    b.setAttribute('aria-expanded', String(open));
    b.title = open ? 'إخفاء جلسات المتابعة' : 'عرض جلسات المتابعة';
  });
  if (typeof sessFitCheck === 'function') sessFitCheck();   /* الصفوفُ المفتوحة قد تغيّر عرضَ الجدول */
}
/* «＋ متابعة» بخانة العلاج — بجانب «المتابعات (N)»، لا بعمود الأزرار: الخانةُ الإضافية هناك وسّعت الجدول حتى خرج من بطاقته
   بعيادةٍ لها عمود «الطبيب» (صورة المالك 17/11/2026). يظهر للعلاج متعدّد الجلسات (قرار المالك ٣: اللبية · التيجان · الجسور ·
   الزرع · الأجهزة · التقويم) أو لما بدأ متابعاتٍ فعلاً؛ غيرُه (قلع · حشوة · خدمة جهاز…) يُتابَع من «جلسة جديدة» ← «جلسة متابعة». */
function fuAddChip(s) {
  if (!fuCanFollow(s)) return '';
  if (!fuMultiVisit(fuTreatmentOf(s)) && !fuState(s) && !fuChildren(s.id).length) return '';
  return '<button type="button" class="fu-add" data-test="pp-session-followup" data-en="＋ Follow-up" onclick="fuOpen(\'' + s.id + '\')" title="تسجيل جلسة متابعة لهذا العلاج — بلا تكلفة">＋ متابعة</button>';   /* data-en: «متابعة» وحدها بالقاموس = Continue */
}
/* ما يُلحق بخانة العلاج للجلسة الأساسية: «＋ متابعة» و«المتابعات (N)» بسطرٍ واحدٍ يلتفّ */
function fuCellChips(s) {
  if (!s || fuIsChild(s)) return '';
  var h = fuAddChip(s) + fuToggleChip(s);
  return h ? '<div class="fu-chips">' + h + '</div>' : '';
}

/* ── (٤) النوافذ ─────────────────────────────────────────────────────────── */
var _fuBaseId = null;
/* M213 (ج2-ب): نافذةُ المتابعة بوضعين — «✅ زيارة تمّت» (تسجيلُ ما حصل، حتى اليوم) · «📅 الزيارة التالية» (متابعةٌ مخطّطة
   من اليوم حتى سنتين، ثم نافذةُ الموعد بها مربوطةً). وضعُ العرض وحده — بلا كتابة. */
var _fuMode = 'done';
var FU_PLAN_DAYS = 730;
function fuAddDays(ymd, n) { var d = new Date(String(ymd).slice(0, 10) + 'T12:00:00'); d.setDate(d.getDate() + n); return d.toISOString().slice(0, 10); }
function fuSetMode(mode) {
  _fuMode = mode === 'plan' ? 'plan' : (mode === 'link' ? 'link' : 'done');
  var plan = _fuMode === 'plan', link = _fuMode === 'link';
  var base = fuList().filter(function (s) { return s && s.id === _fuBaseId; })[0];
  var bDate = (_fuMode === 'link') ? (base && base.date ? String(base.date).slice(0, 10) : '') : '';   /* M290: يُحسب بعد رسم المجموعة */
  /* 15/12/2026: وضعُ «ربط زيارةٍ مخطّطة قائمة» — الموعدُ وحده؛ الحقولُ الأخرى تخصّ تسجيلَ زيارةٍ جديدة */
  ['fuTabs', 'fuDateRow', 'fuStepGroup', 'fuNotesGroup'].forEach(function (id) { var e = document.getElementById(id); if (e) e.style.display = link ? 'none' : ''; });
  fuGroupRender();   /* M290: الربطُ لزيارةٍ واحدة — بلا مرشّحين فيُفرَّغ التحديد */
  if (link) {
    var setL = function (id, txt) { var e = document.getElementById(id); if (e) e.textContent = txt; };
    setL('fuTitle', 'موعد الزيارة التالية');
    setL('fuHint', 'الزيارة التالية مخطّطة بلا موعد — اربطها بموعدٍ محجوز للمريض أو احجز لها موعداً جديداً.');
    var lastL = document.getElementById('fuLast');
    if (lastL) { lastL.checked = false; if (lastL.parentNode) lastL.parentNode.style.display = 'none'; }
    fuApptRender(base);
    return;
  }
  bDate = fuGroupMinDate(fuGroupBases());   /* M290: لا قبل أحدث علاجٍ بالمجموعة */
  if (document.getElementById('fuSteps') && _fuBaseId) fuStepsRender();
  document.querySelectorAll('#fuModal .fu-tab').forEach(function (b) {
    var on = b.getAttribute('data-mode') === _fuMode;
    b.classList.toggle('on', on); b.setAttribute('aria-selected', on ? 'true' : 'false');
  });
  var dEl = document.getElementById('fuDate'), today = toDay();
  if (plan) {
    var min = (bDate && bDate > today) ? bDate : today;
    dEl.min = min; dEl.max = fuAddDays(today, FU_PLAN_DAYS);
    dEl.value = (dEl.value && dEl.value > today && dEl.value <= dEl.max) ? dEl.value : fuAddDays(min, 7);
  } else {
    dEl.min = bDate; dEl.max = today;
    dEl.value = (dEl.value && dEl.value <= today && (!bDate || dEl.value >= bDate)) ? dEl.value : today;
  }
  var set = function (id, txt) { var e = document.getElementById(id); if (e) e.textContent = txt; };
  set('fuTitle', plan ? 'الزيارة التالية' : 'جلسة متابعة');
  set('fuDateLbl', plan ? 'تاريخ الزيارة' : 'التاريخ');
  set('fuStepLbl', plan ? 'ما سيتم في الزيارة التالية' : 'ما تمّ في هذه الجلسة');
  set('fuSaveBtn', plan ? '📅 حفظ واحجز الموعد' : 'حفظ جلسة المتابعة');
  set('fuHint', plan ? 'زيارةٌ مخطّطة بلا تكلفة، مربوطةٌ بالعلاج — تصير جلسةَ متابعة حين يُكمَل موعدُها.' : 'جلسة المتابعة بلا تكلفة — حساب العلاج على جلسته الأساسية.');
  var last = document.getElementById('fuLast');
  if (last) { last.checked = !plan && fuGroupBases().every(function (b) { return fuState(b) === 'closed'; }); if (last.parentNode) last.parentNode.style.display = plan ? 'none' : ''; }   /* M290: مكتملٌ كلُّها */   /* M241: متابعةٌ لعلاجٍ مكتمل (تعديلٌ بعد التسليم) تُبقيه مكتملاً ما لم تُزَل العلامة */
  if (plan) fuApptRender(base);
  else {   /* «زيارة تمّت»: لا موعدَ يُربط — التاريخُ والطبيبُ حرّان، والطبيبُ طبيبُ الأساسية كما فُتحت النافذة */
    var g = document.getElementById('fuApptGroup'); if (g) g.style.display = 'none';
    fuApptUnlock();
  }
}

/* ── (٤-ب) الربطُ بموعدٍ محجوز (طلب المالك 15/12/2026) ─────────────────────
   «الزيارة التالية» كانت تفتح موعداً جديداً دائماً: للمريض موعدٌ محجوز ⇒ موعدٌ مكرّر، أو زيارةٌ غيرُ مربوطة لا تنقلب
   متابعةً حين يُكمَل موعدُه. الآن: مواعيدُه القادمة (والمخطّطةُ بلا تاريخ) خياراتٌ مع «➕ موعد جديد»، والأقربُ المؤرَّخ
   محدّدٌ افتراضياً. الكتابةُ مسارُ «🔗 موعد قائم» نفسُه (pp-plan.js planLinkVisit): تحديثٌ واحد مقيَّد بـplanned وبالموعد
   السابق (فارغ أو ميت) — صفرُ هجرة، صفرُ مال؛ والتاريخُ يتبع يومَ الموعد (fuLinkDate · M216). */
var _fuAppt = '';          /* '' = موعد جديد · وإلا معرّفُ موعدٍ قائم */
var _fuLinkKid = null;     /* وضعُ الربط: معرّفُ الزيارة المخطّطة القائمة */
var _fuProvBase = null;    /* طبيبُ النافذة قبل أن يفرض الموعدُ طبيبَه */
function fuApptDay(a) { return (a && a.date && a.is_planned !== true) ? String(a.date).slice(0, 10) : ''; }
/* المواعيدُ المؤهَّلة (نقيّة): قادمٌ لم يمت أو مخطّطٌ بلا تاريخ (ppApptBucket) — المؤرَّخُ بحدود الزيارة التالية (لا قبل
   الأساسية ولا أبعد من سنتين، كقيد M213)؛ المؤرَّخةُ أولاً بيومها ووقتها، ثم غيرُ المجدولة بتاريخ إنشائها. */
function fuLinkableAppts(list, today, base, bucketOf) {
  var bk = bucketOf || ((typeof ppApptBucket === 'function') ? ppApptBucket : null);
  if (!bk || !today) return [];
  var max = fuAddDays(today, FU_PLAN_DAYS), bDate = (base && base.date) ? String(base.date).slice(0, 10) : '';
  return (list || []).filter(function (a) {
    if (!a || !a.id) return false;
    var b = bk(a, today);
    if (b === 'planned') return true;
    if (b !== 'upcoming') return false;
    var d = fuApptDay(a);
    return !!d && d >= today && d <= max && (!bDate || d >= bDate);
  }).sort(function (x, y) {
    var xd = fuApptDay(x), yd = fuApptDay(y);
    if (!!xd !== !!yd) return xd ? -1 : 1;
    var kx = xd ? xd + ' ' + String(x.time || '').slice(0, 5) : String(x.created_at || ''), ky = yd ? yd + ' ' + String(y.time || '').slice(0, 5) : String(y.created_at || '');
    return kx < ky ? -1 : (kx > ky ? 1 : 0);
  });
}
function fuApptsHere(base) {
  return fuLinkableAppts((typeof allAppointmentsForTl !== 'undefined' && Array.isArray(allAppointmentsForTl)) ? allAppointmentsForTl : [], toDay(), base);
}
/* الافتراضيّ: أقربُ موعدٍ مؤرَّخ — موعدٌ بلا تاريخ لا يُفترض (لا يومَ له)، وبلا مواعيد ⇒ «موعد جديد» */
function fuApptDefault(appts) { var d = (appts || []).filter(function (a) { return !!fuApptDay(a); })[0]; return d ? d.id : ''; }
function fuApptTime(t) {
  if (!t) return '';
  return (typeof fmtTime12 === 'function') ? fmtTime12(String(t)) : String(t).slice(0, 5);
}
function fuApptChip(a, on) {
  var day = fuApptDay(a), t = day ? fuApptTime(a.time) : '';
  var when = day ? '<span class="fu-ltr">' + fuEsc(fuDate(day)) + (t ? ' · ' + fuEsc(t) : '') + '</span>' : 'غير مجدول';
  return '<button type="button" class="fu-appt' + (on ? ' on' : '') + '" data-appt="' + fuEsc(a.id) + '" aria-pressed="' + (on ? 'true' : 'false') + '" onclick="fuApptPick(this)">'
    + '<span class="fu-appt-when">📅 ' + when + '</span>'
    + (a.type ? '<span class="fu-appt-type">' + fuEsc(a.type) + '</span>' : '') + '</button>';
}
/* يُرسم عند كلّ دخولٍ لوضع «الزيارة التالية» أو الربط — بلا مواعيد ⇒ القسمُ مخفيّ والسلوكُ القديم كما هو (موعدٌ جديد) */
function fuApptRender(base) {
  var g = document.getElementById('fuApptGroup'), box = document.getElementById('fuAppts');
  if (!g || !box) return;
  var appts = fuApptsHere(base);
  if (!appts.some(function (a) { return a.id === _fuAppt; })) _fuAppt = '';
  if (!appts.length) { g.style.display = 'none'; box.innerHTML = ''; fuApptApply(); return; }
  box.innerHTML = appts.map(function (a) { return fuApptChip(a, a.id === _fuAppt); }).join('')
    + '<button type="button" class="fu-appt fu-appt-new' + (_fuAppt ? '' : ' on') + '" data-appt="" aria-pressed="' + (_fuAppt ? 'false' : 'true') + '" onclick="fuApptPick(this)">'
    + '<span class="fu-appt-when">➕ موعد جديد</span></button>';
  g.style.display = '';
  fuApptApply();
}
function fuApptPick(btn) {
  var id = (btn && btn.getAttribute) ? (btn.getAttribute('data-appt') || '') : String(btn || '');
  _fuAppt = id;
  document.querySelectorAll('#fuAppts .fu-appt').forEach(function (b) {
    var on = (b.getAttribute('data-appt') || '') === id;
    b.classList.toggle('on', on); b.setAttribute('aria-pressed', on ? 'true' : 'false');
  });
  fuApptApply();
}
function fuApptSelected(base) {
  if (!_fuAppt) return null;
  return fuApptsHere(base).filter(function (a) { return a.id === _fuAppt; })[0] || null;
}
function fuApptUnlock() {
  var dEl = document.getElementById('fuDate'), pEl = document.getElementById('fuProvider');
  if (dEl) dEl.disabled = false;
  if (pEl) { pEl.disabled = false; if (_fuProvBase !== null) { pEl.value = _fuProvBase; _fuProvBase = null; } }
}
/* الموعدُ المختار يفرض يومَه وطبيبَه (لا تاريخان ولا طبيبان للزيارة نفسها)؛ «موعد جديد» يعيدهما حرّين */
function fuApptApply() {
  var base = fuList().filter(function (s) { return s && s.id === _fuBaseId; })[0];
  var a = fuApptSelected(base), link = _fuMode === 'link';
  var dEl = document.getElementById('fuDate'), pEl = document.getElementById('fuProvider');
  fuApptUnlock();
  if (a) {
    var day = fuApptDay(a);
    if (dEl && day) { dEl.value = day; dEl.disabled = true; }
    if (pEl && a.provider_id && Array.prototype.some.call(pEl.options || [], function (o) { return o.value === a.provider_id; })) {
      _fuProvBase = pEl.value; pEl.value = a.provider_id; pEl.disabled = true;
    }
  }
  var set = function (id, txt) { var e = document.getElementById(id); if (e) e.textContent = txt; };
  set('fuSaveBtn', link ? (a ? '🔗 ربط بالموعد' : '📅 احجز موعداً جديداً') : (a ? '🔗 حفظ واربط بالموعد' : '📅 حفظ واحجز الموعد'));
  if (!link) set('fuHint', a ? 'زيارةٌ مخطّطة بلا تكلفة تُربط بهذا الموعد — تصير جلسةَ متابعة حين يُكمَل.' : 'زيارةٌ مخطّطة بلا تكلفة، مربوطةٌ بالعلاج — تصير جلسةَ متابعة حين يُكمَل موعدُها.');
}
/* الكتابة: مرآةُ planLinkVisit — تحديثٌ واحد مقيَّد بـplanned وبالموعد السابق (فارغ، أو الميتُ نفسُه) فلا تُنتزَع زيارةٌ
   من موعدٍ حيّ بسباق؛ المرآةُ المحلية تتبع ما أعاده الخادم. يعيد true عند النجاح. */
async function fuLinkAppt(kid, appt, base) {
  var patch = { appointment_id: appt.id }, fd = fuLinkDate(kid, appt.date);
  if (fd) patch.date = fd;
  var prev = kid.appointment_id || null;
  if (prev && !/^[0-9a-f-]{36}$/i.test(String(prev))) prev = '__invalid__';
  var q = window.sb.from('ledger_sessions').update(patch).eq('id', kid.id).eq('doctor_id', currentUser.id).eq('status', 'planned');
  q = prev ? q.eq('appointment_id', prev) : q.is('appointment_id', null);
  var u = await q.select('id');
  if (u.error || !u.data || !u.data.length) {
    console.warn('followup link failed:', u.error);
    fuRerender();
    showToast('⚠️ الزيارة التالية محفوظة ولم تُربط بالموعد — اربطها من «غير محجوزة» بصفّها');
    return false;
  }
  var local = fuList().filter(function (s) { return s && s.id === kid.id; })[0] || kid;
  local.appointment_id = appt.id; if (fd) local.date = fd;
  if (window.logAudit) {
    try {
      window.logAudit('session.edit', {
        entityId: kid.id, patientId: patientId, patientName: (patient && patient.name) || '',
        description: 'ربط الزيارة التالية بموعدٍ محجوز: ' + fuBaseLabel(base),
        oldValue: { appointment_id: kid.appointment_id || null }, newValue: { appointment_id: appt.id }
      });
    } catch (e) { console.warn('followup link audit:', e); }
  }
  fuRerender();
  try { if (typeof renderApptsTab === 'function') renderApptsTab(); } catch (e) {}
  showToast('✅ الزيارة التالية مربوطة بالموعد');
  return true;
}
/* البند ٢: زيارةٌ مخطّطة بلا موعد (أو موعدُها أُلغي/فات) ⇒ شريحة «غير محجوزة» بصفّها تفتح الربط/الحجز */
function fuKidFree(s) {
  if (!fuIsChild(s) || (s.status || 'completed') !== 'planned') return false;
  if (typeof planSessIsFree === 'function') return planSessIsFree(s);
  return !s.appointment_id;
}
function fuUnbookedChip(s) {
  if (!fuKidFree(s)) return '';
  return '<button type="button" class="sess-chip cbadge tone tone-orange fu-unbooked" data-sub-write data-test="pp-fu-unbooked" onclick="fuLinkOpen(\'' + s.id + '\')"'
    + ' title="الزيارة التالية بلا موعد — اضغط لربطها بموعدٍ محجوز أو حجز موعدٍ جديد">📅 غير محجوزة</button>';
}
function fuLinkOpen(kidId) {
  if (fuLocked()) return;
  var kid = fuList().filter(function (s) { return s && s.id === kidId; })[0];
  var base = fuBaseOf(kid);
  if (!kid || !base || !fuKidFree(kid)) { showToast('⚠️ هذه الزيارة لم تعد بلا موعد — حدّث الصفحة'); fuRerender(); return; }
  var appts = fuApptsHere(base);
  if (!appts.length) { fuBookAppt(kid, base); return; }   /* لا موعدَ يُربط ⇒ نافذةُ الموعد الجديد مباشرةً */
  _fuBaseId = base.id; _fuLinkKid = kid.id; _fuAppt = fuApptDefault(appts); _fuProvBase = null;
  document.getElementById('fuBase').innerHTML = fuBaseSummaryHtml(base);
  fuSetMode('link');
  closeModal('fuPickModal');
  openModal('fuModal');
}
async function fuLinkSave(base) {
  var kid = fuList().filter(function (s) { return s && s.id === _fuLinkKid; })[0];
  if (!kid || !fuKidFree(kid)) { showToast('⚠️ هذه الزيارة لم تعد بلا موعد — حدّث الصفحة'); closeModal('fuModal'); fuFuReset(); fuRerender(); return; }
  if (!_fuAppt) { closeModal('fuModal'); fuFuReset(); fuBookAppt(kid, base); return; }
  var appt = fuApptSelected(base);
  if (!appt) { showToast('⚠️ الموعد لم يعد متاحاً للربط — اختر غيره'); fuApptRender(base); return; }
  if (await fuLinkAppt(kid, appt, base)) { closeModal('fuModal'); fuFuReset(); }
}
function fuFuReset() { _fuBaseId = null; _fuLinkKid = null; _fuAppt = ''; fuApptUnlock(); _fuMode = 'done'; }

function fuLocked() {
  if (window.SyDentSub && window.SyDentSub.blockReadOnly && window.SyDentSub.blockReadOnly()) return true;   /* M141-ب */
  if (window.__historyMode) { showToast('🕰️ عرض تاريخي للقراءة فقط — أنهِ العرض للتعديل'); return true; }
  if (window.SyDentLock && window.SyDentLock.isDoctorAccountInactive && window.SyDentLock.isDoctorAccountInactive()) {
    showToast('🔒 حسابك غير نشط — لا يمكن تسجيل جلسات جديدة');
    return true;
  }
  return false;
}

/* ── (٤-ج) المتابعةُ الجماعية بالنافذة (M290) ── */
var _fuGroupSel = [];   /* معرّفاتُ العلاجات الأخرى المحدّدة مع العلاج الذي فُتحت منه النافذة */
function fuPrimary() { return fuList().filter(function (s) { return s && s.id === _fuBaseId; })[0] || null; }
function fuGroupBases() {
  var b = fuPrimary();
  if (!b) return [];
  var L = fuList(), out = [b];
  _fuGroupSel.forEach(function (id) { var x = L.filter(function (s) { return s && s.id === id; })[0]; if (x && fuCanFollow(x) && out.indexOf(x) < 0) out.push(x); });
  return out;
}
function fuGroupChip(c, on) {
  var w = fuWhereText(c.s), lbl = c.sib ? (w || fuBaseLabel(c.s)) : fuBaseLabel(c.s);
  return '<button type="button" class="fu-gchip' + (on ? ' on' : '') + '" data-id="' + fuEsc(c.s.id) + '" aria-pressed="' + (on ? 'true' : 'false') + '" onclick="fuGroupPick(this)">'
    + (on ? '<span class="fu-gchk" aria-hidden="true">✓ </span>' : '') + '<span>' + fuEsc(lbl) + '</span></button>';   /* العلامةُ عقدةٌ مستقلة — النصُّ يُترجَم وحده */
}
/* قسمُ «نفس الزيارة لعلاجات أخرى» — مخفيٌّ بلا مرشّحين وبوضع الربط */
function fuGroupRender() {
  var box = document.getElementById('fuGroup'), base = fuPrimary();
  if (!box) return;
  var cands = (base && _fuMode !== 'link') ? fuGroupCands(base, null, _fuMode, _fuGroupSel) : [];
  var ok = {}; cands.forEach(function (c) { ok[c.s.id] = true; });
  _fuGroupSel = _fuGroupSel.filter(function (id) { return ok[id]; });
  if (!cands.length) { box.style.display = 'none'; box.innerHTML = ''; return; }
  var sib = cands.filter(function (c) { return c.sib; }), rest = cands.filter(function (c) { return !c.sib; });
  var on = function (c) { return _fuGroupSel.indexOf(c.s.id) > -1; };
  var n = _fuGroupSel.length + 1;
  var h = '<div class="fu-group-head">🔗 نفس الزيارة لعلاجات أخرى'
    + (n > 1 ? '<span class="sess-chip tone tone-green fu-group-n">' + fuEsc('المتابعة ' + fuCountTx(n)) + '</span>' : '') + '</div>';
  if (sib.length) h += '<div class="fu-group-sub">' + fuEsc('نفس العلاج بنفس اليوم') + '</div><div class="fu-gchips">' + sib.map(function (c) { return fuGroupChip(c, on(c)); }).join('') + '</div>';
  if (rest.length) h += '<div class="fu-group-sub">' + fuEsc('علاجات أخرى بحاجة متابعة') + '</div><div class="fu-gchips">' + rest.map(function (c) { return fuGroupChip(c, on(c)); }).join('') + '</div>';
  box.innerHTML = h;
  box.style.display = '';
}
function fuStepsRender() {
  var box = document.getElementById('fuSteps');
  if (!box) return;
  var edBtn = document.getElementById('fuStepEdit'); if (edBtn) edBtn.style.display = (_fsEd || !fsEdAllowed()) ? 'none' : '';
  if (_fsEd) return;   /* محرّرُ القائمة مفتوح — يُرسم عند إغلاقه */
  var ready = fuReadySteps();
  box.innerHTML = fuStepsOfGroup(fuGroupBases()).map(function (st) {
    return '<button type="button" class="fu-step" data-step="' + fuEsc(st) + '"' + (ready[st] ? '' : ' data-i18n-skip') + (FU_STEP_EN[st] ? ' data-en="' + fuEsc(FU_STEP_EN[st]) + '"' : '') + ' onclick="fuStepPick(this)">' + fuEsc(st) + '</button>';   /* data-step: النصُّ الأصلي — الظاهرُ قد يكون مترجَماً */
  }).join('');
  fsAddRender();
}
/* حدودُ التاريخ تتبع المجموعة: لا قبل أحدث علاجٍ فيها */
function fuGroupDates() {
  var dEl = document.getElementById('fuDate'), today = toDay(), m = fuGroupMinDate(fuGroupBases());
  if (!dEl || _fuMode === 'link') return;
  if (_fuMode === 'plan') { var min = (m && m > today) ? m : today; dEl.min = min; if (dEl.value && !dEl.disabled && dEl.value < min) dEl.value = fuAddDays(min, 7); }
  else { dEl.min = m; if (dEl.value && m && dEl.value < m) dEl.value = today; }
}
function fuGroupPick(btn) {
  var id = btn && btn.getAttribute ? btn.getAttribute('data-id') : '';
  if (!id) return;
  var i = _fuGroupSel.indexOf(id);
  if (i > -1) _fuGroupSel.splice(i, 1);
  else if (_fuGroupSel.length + 1 >= FU_GROUP_MAX) { showToast('⚠️ حتى ' + FU_GROUP_MAX + ' علاجاً بزيارة واحدة'); return; }
  else _fuGroupSel.push(id);
  fuGroupRender(); fuStepsRender(); fuGroupDates();
}

function fuBaseSummaryHtml(base) {
  var kids = fuChildren(base.id), w = fuWhereText(base);
  var h = '<div class="fu-base-head"><span class="fu-base-type">' + fuEsc(base.type || 'علاج') + '</span>'
    + (w ? '<span class="sess-chip tone tone-lime">' + fuEsc(w) + '</span>' : '')
    + '<span class="fu-base-date">' + fuEsc(fuDate(base.date)) + '</span></div>';
  var st = fuState(base);   /* M241: حالةُ العلاج المنتهي تُقال قبل تسجيل جلسةٍ عليه */
  if (st === 'closed') h += '<div class="fu-base-state">العلاج مكتمل — أزل علامة «آخر جلسة» إن عاد قيد الإنجاز.</div>';
  else if (st === 'stopped') h += '<div class="fu-base-state">العلاج متوقّف — تسجيل جلسةٍ يعيده قيد الإنجاز.</div>';
  if (kids.length) {
    h += '<div class="fu-prev">';
    kids.forEach(function (k, i) {
      h += '<div class="fu-prev-row"><span class="fu-prev-n">متابعة ' + (i + 1) + '</span><span class="fu-prev-d">' + fuEsc(fuDate(k.date)) + '</span>'
        + '<span class="fu-prev-t"' + fuStepEnAttr(k.description) + '>' + fuEsc(k.description || '—') + '</span>'
        + ((k.status || 'completed') === 'planned' ? '<span class="sess-chip tone tone-yellow">مخطّطة</span>' : '') + '</div>';   /* M213 */
    });
    h += '</div>';
  } else {
    h += '<div class="fu-prev fu-prev-none">أول جلسة متابعة لهذا العلاج</div>';
  }
  if (window.SyCanals) h += window.SyCanals.fuLine(base);   /* M279 · ج2: أطوالُ أقنية السن تحت ملخّص المعالجة اللبية */
  return h;
}

function fuOpen(baseId, mode, groupIds) {
  if (fuLocked()) return;
  var base = fuList().filter(function (s) { return s && s.id === baseId; })[0];
  if (!base || !fuCanFollow(base)) { showToast('⚠️ هذه الجلسة لا تقبل متابعة'); return; }
  _fuBaseId = base.id;
  fsEdReset();   /* M292: محرّرُ القائمة من فتحٍ سابق · وقراءةٌ جديدة لقائمة العيادة (جهازٌ آخر قد عدّلها) */
  if (window.SyFuSteps && currentUser) window.SyFuSteps.load(currentUser.id, !fsDemo());
  /* M290: المجموعةُ الممرَّرة (سؤالُ الزيارة القادمة بعد زيارةٍ جماعية) وإلا رفقةُ العلاج محدّدةً تلقائياً */
  _fuGroupSel = Array.isArray(groupIds) ? groupIds.filter(function (id) { return id && id !== base.id; }) : fuGroupDefault(base, null, mode === 'plan' ? 'plan' : 'done');
  _fuLinkKid = null; _fuProvBase = null;   /* 15/12: نافذةُ ربطٍ سابقة أُغلقت بـ✕ لا تترك أثرها (fuSetMode يعيد الحقول) */
  _fuAppt = fuApptDefault(fuApptsHere(base));
  document.getElementById('fuBase').innerHTML = fuBaseSummaryHtml(base);
  document.getElementById('fuDate').value = '';   /* كلُّ فتحٍ يبدأ بتاريخ وضعه الافتراضي (اليوم · بعد أسبوع) */
  document.getElementById('fuStep').value = '';
  document.getElementById('fuNotes').value = '';
  /* الطبيبُ المعالج: طبيبُ الأساسية إن كان نشطاً، وإلا الافتراضيُّ القائم */
  var group = document.getElementById('fuProviderGroup'), select = document.getElementById('fuProvider');
  var docs = (typeof CLINIC_DOCTORS !== 'undefined' && CLINIC_DOCTORS) ? CLINIC_DOCTORS : [];
  if (!docs.length) { group.style.display = 'none'; select.innerHTML = ''; }
  else {
    var active = docs.filter(function (d) { return d.is_active !== false; });
    var show = active.length ? active : docs;
    select.innerHTML = show.map(function (d) {
      return '<option value="' + fuEsc(d.id) + '">' + fuEsc(d.name) + (d.is_owner ? ' ⭐' : '') + (d.is_active === false ? ' (معطل)' : '') + '</option>';
    }).join('');
    var keep = show.some(function (d) { return d.id === base.provider_id; });
    select.value = keep ? base.provider_id : ((typeof getDefaultProviderId === 'function') ? getDefaultProviderId(show) : show[0].id);
    group.style.display = 'block';
  }
  select.disabled = false;
  fuSetMode(mode === 'plan' ? 'plan' : 'done');   /* بعد قائمة الأطباء: موعدٌ محدَّد يفرض طبيبَه منها (15/12) · يرسم المجموعة (M290) */
  fuStepsRender();   /* M290: خطواتُ العلاجات المحدّدة كلّها */
  closeModal('fuPickModal');
  openModal('fuModal');
}

/* شريحةُ الخطوة تُضاف للنص (بفاصلٍ إن كان فيه شيء) — الطبيبُ يعدّل النصَّ بحرّية */
function fuStepPick(btn) {
  var inp = document.getElementById('fuStep'), v = fuCleanStep(inp.value), add = fuCleanStep(btn && btn.getAttribute && btn.getAttribute('data-step'));
  if (!add) return;
  if (v.split(' · ').indexOf(add) >= 0) return;
  var next = v ? v + ' · ' + add : add;
  if (next.length > FU_STEP_MAX) { showToast('⚠️ وصف الجلسة طويل — اختصره'); return; }
  inp.value = next;
  fsAddRender();
}

/* ── (٤-د) قائمةُ الخطوات يعدّلها الطبيب (M292 · طلبُ المالك 22/12/2026) ─────────────────────────────────────────
   «✏️ تعديل القائمة» يفتح المحرّرَ مكانَ الشرائح: إضافة · تغييرُ اسم · «نهائية» · ترتيب · حذف · استعادةُ الافتراضي — لهذا العلاج وحده
   (الافتراضي — قرارُ المالك) أو لتصنيفه كلّه. القائمةُ اقتراحاتٌ فقط: الزياراتُ المسجَّلة لا تتغيّر بأي تعديل.
   يعدّلها المالكُ والأطباء؛ غيرُهم يختار منها. المراجعة: Dentrix Ascend (قوالبُ زياراتٍ تعدّلها العيادة) · Open Dental (نصوصٌ جاهزة لكل إجراء). */
var _fsEd = null;   /* { base, scope: 't'|'c', rows: [{ n, f, k }] } — k: الاسمُ الأصلي (هويّةُ الخطوة الجاهزة) */
var FS_LINKED = { 'كشف الزرعة': 'file', 'مشكّل لثة': 'file', 'تركيب الدعامة': 'file', 'تركيب التاج': 'crown', 'إعادة إلصاق': 'recement' };
var FS_LINK_TX = { file: 'مربوطة بملف الزرع', crown: 'مربوطة باقتراح تسجيل التاج', recement: 'مربوطة بزر «إعادة إلصاق»' };
function fsDemo() { return typeof IS_DEMO !== 'undefined' && !!IS_DEMO; }
var _fuReady = null;
function fuReadySteps() {
  if (!_fuReady) { _fuReady = Object.create(null); Object.keys(FU_STEPS).forEach(function (c) { FU_STEPS[c].forEach(function (n) { _fuReady[n] = 1; }); }); }
  return _fuReady;
}
function fsEdAllowed() {
  if (!window.SyFuSteps) return false;
  var L = window.SyDentLock, r = (L && typeof L.getRole === 'function') ? L.getRole() : 'owner';
  return r === 'owner' || r === 'doctor';
}
function fsCatLabel(cat) {
  if (cat === 'implant_crown') return 'تاج على زرعة';
  if (cat === 'facial') return 'حقن الوجه';
  var m = (typeof TX_CAT_META !== 'undefined' && TX_CAT_META[cat]) ? TX_CAT_META[cat] : '';
  return m ? m.replace(/^[^\u0600-\u06FF]+/, '') : 'أخرى';
}
/* علاجاتُ المجموعة بلا تكرار (زيارةٌ واحدة لتاجٍ وفينير ⇒ قائمتان) */
function fsTargets() {
  var seen = {}, out = [];
  fuGroupBases().forEach(function (b) { var s = fuStepScope(b), id = s.key || ('c:' + s.cat); if (!seen[id]) { seen[id] = 1; out.push({ b: b, s: s }); } });
  return out;
}
function fsRowsOf(base) { return fuStepItems(base).map(function (x) { return { n: x.n, f: x.f, k: x.k || (fuReadySteps()[x.n] ? x.n : '') }; }); }
function fsEdBase() { return _fsEd ? fuList().filter(function (s) { return s && s.id === _fsEd.base; })[0] || null : null; }
function fsEdReset() {
  _fsEd = null;
  var ed = document.getElementById('fuStepEditor'); if (ed) { ed.innerHTML = ''; ed.style.display = 'none'; }
  ['fuSteps', 'fuStep'].forEach(function (id) { var e = document.getElementById(id); if (e) e.style.display = ''; });
}
async function fsEdOpen() {
  if (fuLocked()) return;
  if (!fsEdAllowed()) { showToast('🔒 تعديل القائمة للمالك والأطباء'); return; }
  if (window.navigator && window.navigator.onLine === false) { showToast('📡 تعديل القائمة يحتاج اتصالاً بالإنترنت'); return; }
  var base = fuPrimary();
  if (!base) return;
  /* مراجعة ج1: المحرّرُ يبدأ من آخر قائمةٍ محفوظة — لا من نسخةٍ لم يصل تحديثُها بعد فيمحو الحفظُ تعديلَ جهازٍ آخر */
  await window.SyFuSteps.load(currentUser.id, !fsDemo());
  if (_fsEd || _fuBaseId !== base.id || !document.getElementById('fuModal').classList.contains('open')) return;
  fsEdStart(base);
  var g = document.getElementById('fuStepGroup'); if (g && g.scrollIntoView) g.scrollIntoView({ block: 'start' });   /* الهاتف: المحرّرُ أمام الطبيب لا تحت الزرّين */
}
function fsEdStart(base) {
  _fsEd = { base: base.id, scope: fuStepScope(base).key ? 't' : 'c', rows: fsRowsOf(base) };
  ['fuSteps', 'fuStep', 'fuStepAdd', 'fuStepEdit'].forEach(function (id) { var e = document.getElementById(id); if (e) e.style.display = 'none'; });
  fsEdRender();
}
function fsEdCancel() { fsEdReset(); fuStepsRender(); }
/* ما كُتب بالحقول إلى الحالة قبل أي إعادة رسم */
function fsEdSync() {
  if (!_fsEd) return;
  document.querySelectorAll('#fuStepEditor .fse-name').forEach(function (e) { var r = _fsEd.rows[Number(e.getAttribute('data-i'))]; if (r) r.n = e.value; });
}
function fsEdRender(focusI) {
  var ed = document.getElementById('fuStepEditor'), base = fsEdBase();
  if (!ed || !base) return;
  var sc = fuStepScope(base), F = window.SyFuSteps, targets = fsTargets(), n = _fsEd.rows.length;
  var EN = !!(window.SyI18n && window.SyI18n.lang === 'en');
  var h = '<div class="fse-title">تعديل قائمة الخطوات</div>';
  if (targets.length > 1) {
    h += '<select class="fse-target" aria-label="العلاج" data-i18n-skip onchange="fsEdTarget(this.value)">' + targets.map(function (t) {
      return '<option value="' + fuEsc(t.b.id) + '"' + (t.b.id === base.id ? ' selected' : '') + '>' + fuEsc(t.s.name) + '</option>';
    }).join('') + '</select>';
  }
  h += '<div class="fse-scope" role="group">';
  if (sc.key) h += '<button type="button" class="fse-sc' + (_fsEd.scope === 't' ? ' on' : '') + '" aria-pressed="' + (_fsEd.scope === 't') + '" onclick="fsEdScope(\'t\')"><span>لهذا العلاج فقط</span><b data-i18n-skip>' + fuEsc(sc.name) + '</b></button>';
  h += '<button type="button" class="fse-sc' + (_fsEd.scope === 'c' ? ' on' : '') + '" aria-pressed="' + (_fsEd.scope === 'c') + '" onclick="fsEdScope(\'c\')"><span>لكل التصنيف</span><b>' + fuEsc(fsCatLabel(sc.cat)) + '</b></button></div>';
  h += '<div class="fse-rows">';
  if (!n) h += '<div class="fse-empty">القائمة فارغة — أضف خطوة، أو احفظها فارغة لتكتب ما تمّ بنفسك.</div>';
  _fsEd.rows.forEach(function (r, i) {
    var link = r.k ? FS_LINKED[r.k] : '';
    if (link === 'crown' && sc.cat !== 'implantology') link = '';
    var en = (EN && r.k && r.n === r.k) ? '<div class="fse-note"' + fuStepEnAttr(r.k) + '>' + fuEsc(r.k) + '</div>' : '';
    h += '<div class="fse-row"><div class="fse-line">'
      + '<span class="fse-ord"><button type="button" class="fse-mv" aria-label="تقديم الخطوة" title="تقديم الخطوة"' + (i ? '' : ' disabled') + ' onclick="fsEdMove(' + i + ',-1)"><i class="fse-ar up"></i></button>'
      + '<button type="button" class="fse-mv" aria-label="تأخير الخطوة" title="تأخير الخطوة"' + (i < n - 1 ? '' : ' disabled') + ' onclick="fsEdMove(' + i + ',1)"><i class="fse-ar"></i></button></span>'
      + '<input type="text" class="fse-name" data-i="' + i + '" maxlength="' + F.MAX_NAME + '" aria-label="اسم الخطوة" placeholder="اسم الخطوة" value="' + fuEsc(r.n) + '">'
      + '<button type="button" class="fse-fin' + (r.f ? ' on' : '') + '" aria-pressed="' + (!!r.f) + '" title="خطوة نهائية: إكمال موعدها يقترح «اكتمل العلاج»" onclick="fsEdFinal(' + i + ')">نهائية</button>'
      + '<button type="button" class="fse-del" aria-label="حذف الخطوة" title="حذف الخطوة" onclick="fsEdDel(' + i + ')">🗑️</button></div>' + en
      + (link ? '<div class="fse-note"><span>🔗 </span><span>' + FS_LINK_TX[link] + '</span><span> — </span><span>تغيير الاسم يبقي الربط، ولخطوة مختلفة احذفها وأضف جديدة.</span></div>' : '') + '</div>';
  });
  h += '</div>';
  h += '<button type="button" class="fse-add"' + (n >= F.MAX ? ' disabled' : '') + ' onclick="fsEdAdd()">＋ خطوة جديدة</button>';
  h += '<div class="fu-hint">«نهائية»: عند إكمال موعد هذه الخطوة يُقترح «اكتمل العلاج». تعديل القائمة لا يغيّر الزيارات المسجّلة.</div>';
  var own = F.scopeOf(sc.key, sc.cat), canRestore = _fsEd.scope === 't' ? own === 't' : (own === 't' || own === 'c');
  h += '<div class="fse-foot">' + (canRestore ? '<button type="button" class="fse-btn fse-restore" onclick="fsEdRestore()">استعادة الافتراضي</button>' : '')
    + '<button type="button" class="fse-btn" onclick="fsEdCancel()">إلغاء التعديل</button>'
    + '<button type="button" class="fse-btn fse-save" id="fseSaveBtn" onclick="fsEdSave()">حفظ القائمة</button></div>';
  ed.innerHTML = h; ed.style.display = '';
  if (focusI != null) { var el = ed.querySelector('.fse-name[data-i="' + focusI + '"]'); if (el) { try { el.focus(); } catch (e) {} } }
}
function fsEdTarget(id) {
  var b = fuGroupBases().filter(function (s) { return s.id === id; })[0];
  if (b) fsEdStart(b);
}
function fsEdScope(s) { if (!_fsEd) return; fsEdSync(); _fsEd.scope = s === 'c' ? 'c' : 't'; fsEdRender(); }
function fsEdMove(i, d) {
  if (!_fsEd) return;
  fsEdSync();
  var R = _fsEd.rows, j = i + d;
  if (!R[i] || !R[j]) return;
  var x = R[i]; R[i] = R[j]; R[j] = x;
  fsEdRender();
}
function fsEdFinal(i) { if (!_fsEd) return; fsEdSync(); if (_fsEd.rows[i]) _fsEd.rows[i].f = !_fsEd.rows[i].f; fsEdRender(); }
function fsEdDel(i) { if (!_fsEd) return; fsEdSync(); _fsEd.rows.splice(i, 1); fsEdRender(); }
function fsEdAdd() {
  if (!_fsEd) return;
  fsEdSync();
  if (_fsEd.rows.length >= window.SyFuSteps.MAX) return;
  _fsEd.rows.push({ n: '', f: false, k: '' });
  fsEdRender(_fsEd.rows.length - 1);
}
/* الصفوفُ ⇒ { list, aliases } أو { err }: الفارغُ يُهمل · المكرَّرُ والفواصلُ يُرفضان باسمهما · الاسمُ المعدَّل يحمل أصلَه */
function fsBuild(rows) {
  var F = window.SyFuSteps, ready = fuReadySteps(), seen = Object.create(null), out = [], al = {};
  for (var i = 0; i < rows.length; i++) {
    var n = F.clean(rows[i].n);
    if (!n) continue;
    if (n.length > F.MAX_NAME) return { err: '⚠️ اسم الخطوة طويل — اختصره' };
    if (F.BAD.test(n)) return { err: '⚠️ اسم الخطوة بلا فواصل أو «+» — أضف كل خطوة وحدها' };
    if (seen[n]) return { err: '⚠️ «' + n + '» مكررة في القائمة' };
    seen[n] = 1;
    var it = { n: n, f: !!rows[i].f };
    if (!ready[n]) {
      var k = rows[i].k || (F.canon(n) !== n ? F.canon(n) : '');
      if (k) { it.k = k; al[n] = k; }
    }
    out.push(it);
  }
  if (out.length > F.MAX) return { err: '⚠️ القائمة حتى ' + F.MAX + ' خطوة' };
  return { list: out, aliases: al };
}
/* نداءٌ واحد ذرّي (followup_steps_save) — القاعدةُ تعيد الوثيقةَ كما صارت */
async function fsWrite(base, scope, built, okMsg) {
  var sc = fuStepScope(base), F = window.SyFuSteps, cat = sc.cat;
  var res = await window.sb.rpc('followup_steps_save', {
    p_scope: scope === 't' ? 'treatment' : 'category', p_key: scope === 't' ? sc.key : cat, p_list: built ? built.list : null,
    p_treatment: scope === 't' ? null : (sc.key || null), p_aliases: built && Object.keys(built.aliases).length ? built.aliases : null
  });
  if (!res || res.error || !res.data) {
    console.warn('followup_steps_save:', res && res.error);
    var m = String((res && res.error && (res.error.message || '')) || '');
    showToast(/PGRST202|could not find the function/i.test(m + ' ' + String((res && res.error && res.error.code) || '')) ? '⚠️ الميزة تحتاج تحديث قاعدة البيانات' : '⚠️ تعذّر حفظ القائمة — حاول مجدداً');
    return false;
  }
  fsEdReset();
  F.set(currentUser.id, res.data);
  fuStepsRender();
  showToast(okMsg);
  if (typeof window.logAudit === 'function') {
    try {
      window.logAudit('settings.update', { entityType: 'settings',
        description: (built ? 'تعديل خطوات المتابعة: ' : 'استعادة خطوات المتابعة الافتراضية: ') + (scope === 't' ? sc.name : 'تصنيف ' + fsCatLabel(sc.cat)),
        newValue: { steps: built ? built.list.map(function (x) { return x.n; }) : null } });
    } catch (e) {}
  }
  return true;
}
var fsEdSave = (typeof ppGuarded === 'function') ? ppGuarded('fsEdSave', _fsEdSave_inner, 'جارٍ الحفظ…') : _fsEdSave_inner;
async function _fsEdSave_inner() {
  var base = fsEdBase();
  if (!base || fuLocked() || !fsEdAllowed()) return;
  fsEdSync();
  var b = fsBuild(_fsEd.rows);
  if (b.err) { showToast(b.err); return; }
  await fsWrite(base, _fsEd.scope, b, '✅ حُفظت قائمة الخطوات');
}
var fsEdRestore = (typeof ppGuarded === 'function') ? ppGuarded('fsEdRestore', _fsEdRestore_inner, 'جارٍ الحفظ…') : _fsEdRestore_inner;
async function _fsEdRestore_inner() {
  var base = fsEdBase();
  if (!base || fuLocked() || !fsEdAllowed()) return;
  var scope = _fsEd.scope;
  var yes = await SyDialog.confirm({ title: 'استعادة الخطوات الافتراضية', message: scope === 't' ? 'تُلغى قائمة هذا العلاج الخاصة، ويعود لقائمة تصنيفه.\nالزيارات المسجّلة لا تتغيّر.' : 'تعود قائمة التصنيف كله كما كانت جاهزة.\nالزيارات المسجّلة لا تتغيّر.', confirmText: 'استعادة', cancelText: 'إلغاء' });
  if (!yes || !_fsEd || _fsEd.base !== base.id) return;
  await fsWrite(base, scope, null, '✅ عادت الخطوات الافتراضية');
}
/* «➕ أضف «…» للقائمة»: خطوةٌ كتبها الطبيبُ وليست بالقائمة — تدخل قائمةَ هذا العلاج (أو قائمةَ تصنيفه إن كانت هي المعدَّلة) */
function fsAddCandidate() {
  var inp = document.getElementById('fuStep'), F = window.SyFuSteps, base = fuPrimary();
  if (!inp || !base || _fsEd || !fsEdAllowed()) return '';
  var now = fuStepsOfGroup(fuGroupBases());
  return F.clean(inp.value).split(/\s*·\s*/).filter(function (p) { return p.length > 1 && p.length <= F.MAX_NAME && !F.BAD.test(p) && now.indexOf(p) < 0; })[0] || '';
}
function fsAddRender() {
  var b = document.getElementById('fuStepAdd');
  if (!b) return;
  var c = fsAddCandidate();
  b.style.display = c ? '' : 'none';
  b.innerHTML = c ? '<span>➕ أضف للقائمة:</span> <b data-i18n-skip>' + fuEsc(c) + '</b>' : '';
}
var fsAddTyped = (typeof ppGuarded === 'function') ? ppGuarded('fsAddTyped', _fsAddTyped_inner, 'جارٍ الحفظ…') : _fsAddTyped_inner;
async function _fsAddTyped_inner() {
  var base = fuPrimary();
  if (!fsAddCandidate() || !base || fuLocked()) return;
  if (window.navigator && window.navigator.onLine === false) { showToast('📡 تعديل القائمة يحتاج اتصالاً بالإنترنت'); return; }
  await window.SyFuSteps.load(currentUser.id, !fsDemo());   /* كالمحرّر: على آخر قائمةٍ محفوظة */
  var c = fsAddCandidate();
  if (!c || _fuBaseId !== base.id) { fuStepsRender(); return; }
  var sc = fuStepScope(base), rows = fsRowsOf(base).concat([{ n: c, f: false, k: '' }]), b = fsBuild(rows);
  if (b.err) { showToast(b.err); return; }
  await fsWrite(base, (!sc.key || window.SyFuSteps.scopeOf(sc.key, sc.cat) === 'c') ? 'c' : 't', b, '✅ أُضيفت للقائمة');
}
/* ── (٤-هـ) تعديلُ زيارة متابعةٍ مسجَّلة (M293 · ج2 · طلبُ المالك 22/12/2026) — داخل نافذة «تعديل الجلسة» (patient-profile.html sessEditOpen) ── */
/* صفوفُ الزيارة نفسها: زيارةٌ واحدة سُجّلت لعدّة علاجات (M290) كُتبت بمعاملةٍ واحدة ⇒ created_at واحد — مرآةُ شرط القاعدة */
function fuVisitMates(k, list) {
  if (!fuIsChild(k) || !k.created_at) return [];
  return fuList(list).filter(function (x) { return x && x.id !== k.id && fuIsChild(x) && x.patient_id === k.patient_id && x.created_at === k.created_at && (x.status || 'completed') === (k.status || 'completed'); });
}
function seFuFill(k) {
  var g = document.getElementById('seFuGroup');
  if (!g) return;
  g.style.display = k ? '' : 'none';
  if (!k) return;
  var mates = fuVisitMates(k), bases = [k].concat(mates).map(function (x) { return fuBaseOf(x); }).filter(Boolean), ready = fuReadySteps();
  document.getElementById('seStepLbl').textContent = (k.status || 'completed') === 'planned' ? 'ما سيتم في هذه الزيارة' : 'ما تمّ في هذه الجلسة';
  document.getElementById('seStep').value = k.description || '';
  document.getElementById('seNotes').value = k.notes || '';
  document.getElementById('seSteps').innerHTML = fuStepsOfGroup(bases.slice(0, 1)).map(function (st) {
    return '<button type="button" class="fu-step" data-step="' + fuEsc(st) + '"' + (ready[st] ? fuStepEnAttr(st) : ' data-i18n-skip') + ' onclick="seStepPick(this)">' + fuEsc(st) + '</button>';
  }).join('');
  var same = mates.every(function (m) { return (m.description || '') === (k.description || '') && (m.notes || '') === (k.notes || '') && m.date === k.date && (m.provider_id || '') === (k.provider_id || ''); });
  document.getElementById('seVisitWrap').style.display = mates.length ? '' : 'none';
  document.getElementById('seVisit').checked = !!mates.length && same;   /* زيارةٌ ما زالت واحدة ⇒ تُعدَّل كلُّها؛ عُدّل أحدُ صفوفها وحده ⇒ لا يُمحى تعديلُه افتراضاً */
  document.getElementById('seVisitTxt').textContent = 'التعديل لكل علاجات هذه الزيارة (' + (mates.length + 1) + ')';
}
function fuStepAppend(inp, btn) {
  var v = fuCleanStep(inp.value), add = fuCleanStep(btn && btn.getAttribute && btn.getAttribute('data-step'));
  if (!add || v.split(' · ').indexOf(add) >= 0) return;
  var next = v ? v + ' · ' + add : add;
  if (next.length > FU_STEP_MAX) { showToast('⚠️ وصف الجلسة طويل — اختصره'); return; }
  inp.value = next;
}
function seStepPick(btn) { fuStepAppend(document.getElementById('seStep'), btn); }
/* نداءٌ واحد (session_followup_edit): الزيارةُ أو كلُّ علاجاتها — لا يمرّ بالتوزيع المالي (المتابعةُ بلا تكلفة) */
async function seFuSave(k, ch) {
  var step = fuCleanStep(document.getElementById('seStep').value), notes = String(document.getElementById('seNotes').value || '').replace(/\r\n/g, '\n').trim();
  var mates = fuVisitMates(k), all = mates.length > 0 && document.getElementById('seVisit').checked, base = fuBaseOf(k);
  var stepCh = step !== fuCleanStep(k.description), notesCh = notes !== String(k.notes || '').trim();
  if (!stepCh && !notesCh && !ch.dateCh && !ch.provCh) { closeModal('sessEditModal'); return; }
  if ((stepCh || notesCh) && !step && !notes) { showToast('⚠️ اكتب ما تمّ في هذه الجلسة'); return; }
  if (step.length > FU_STEP_MAX || notes.length > FU_NOTES_MAX) { showToast('⚠️ النص طويل — اختصره'); return; }
  if (ch.dateCh) {
    var floor = fuGroupMinDate([k].concat(all ? mates : []).map(function (x) { return fuBaseOf(x); }).filter(Boolean));
    if (floor && ch.date < floor) { showToast('⚠️ تاريخ الزيارة قبل تاريخ العلاج (' + fuDate(floor) + ')'); return; }
    if ((k.status || 'completed') === 'planned' && ch.date < toDay()) { showToast('⚠️ الزيارة المخطّطة لا تكون بتاريخ مضى'); return; }
  }
  var r = await window.sb.rpc('session_followup_edit', { p_id: k.id, p_date: ch.dateCh ? ch.date : null, p_provider: ch.provCh ? ch.prov : null, p_set_provider: !!ch.provCh,
    p_step: stepCh ? (step || null) : null, p_set_step: stepCh, p_notes: notesCh ? (notes || null) : null, p_set_notes: notesCh, p_visit: all });
  if (!r || r.error || !r.data || !Array.isArray(r.data.sessions) || !r.data.sessions.length) {
    var m = String((r && r.error && r.error.message) || '');
    console.warn('session_followup_edit:', r && r.error);
    showToast(/followup_date_invalid/.test(m) ? '⚠️ تاريخ الزيارة لا يناسب علاجها' : /session_date_future/.test(m) ? '⚠️ الجلسة المنجزة لا تكون بتاريخ مستقبلي'
      : /session_date_appt/.test(m) ? '⚠️ تاريخ الجلسة المخطّطة يتبع موعدها' : /session_provider_invalid/.test(m) ? '⚠️ الطبيب غير موجود بالعيادة'
      : /followup_text_empty/.test(m) ? '⚠️ اكتب ما تمّ في هذه الجلسة' : /followup_edit_invalid/.test(m) ? '⚠️ الجلسة غير موجودة — حدّث الصفحة'
      : /PGRST202|could not find the function/i.test(m + ' ' + String((r && r.error && r.error.code) || '')) ? '⚠️ الميزة تحتاج تحديث قاعدة البيانات' : '⚠️ تعذّر حفظ التعديل');
    return;
  }
  var old = { description: k.description || null, notes: k.notes || null, date: k.date, provider_id: k.provider_id || null }, L = fuList(), n = r.data.sessions.length;
  r.data.sessions.forEach(function (x) {   /* الذاكرةُ تتبع القاعدة */
    var loc = L.filter(function (z) { return z && z.id === x.id; })[0];
    if (loc) { loc.date = x.date; loc.provider_id = x.provider_id; loc.description = x.description; loc.notes = x.notes; }
  });
  closeModal('sessEditModal');
  if (ch.dateCh) {
    if (typeof sortByDateDesc === 'function') sortByDateDesc(sessions);
    if ((k.status || 'completed') === 'completed' && typeof _seLastVisit === 'function') await _seLastVisit();
  }
  fuRerender();
  if (window.SyImplantFile && window.SyImplantFile.refresh) window.SyImplantFile.refresh();
  var parts = [];
  if (stepCh) parts.push('ما تمّ: ' + (old.description || '—') + ' ← ' + (step || '—'));
  if (notesCh) parts.push('الملاحظات');
  if (ch.dateCh) parts.push('التاريخ: ' + fuDate(old.date) + ' ← ' + fuDate(k.date));
  if (ch.provCh) parts.push('الطبيب: ' + _seProvName(old.provider_id) + ' ← ' + _seProvName(k.provider_id));
  if (typeof window.logAudit === 'function') window.logAudit('session.edit', { entityId: k.id, patientId: patientId, patientName: (patient && patient.name) || '',
    description: 'تعديل جلسة متابعة: ' + (base ? fuBaseLabel(base) : (k.type || '')) + ' — ' + parts.join(' · ') + (n > 1 ? ' (كل علاجات الزيارة: ' + n + ')' : ''),
    oldValue: old, newValue: { description: k.description || null, notes: k.notes || null, date: k.date, provider_id: k.provider_id || null, group: n > 1 ? n : undefined } });
  showToast(n > 1 ? '✅ حُفظ التعديل لكل علاجات الزيارة (' + n + ')' : '✅ حُفظ تعديل الجلسة');
}

/* وصلت قائمةُ العيادة (أو تغيّرت): الشرائحُ المفتوحة وملفُّ الزرع (أسماءٌ معدَّلة) */
window.addEventListener && window.addEventListener('sy:fu-steps', function () {
  var m = document.getElementById('fuModal');
  if (m && m.classList.contains('open') && !_fsEd && _fuMode !== 'link') fuStepsRender();
  if (window.SyImplantFile && window.SyImplantFile.refresh) window.SyImplantFile.refresh();
});

var fuSave = (typeof ppGuarded === 'function') ? ppGuarded('fuSave', _fuSave_inner, 'جارٍ الحفظ…') : _fuSave_inner;
async function _fuSave_inner() {
  if (fuLocked()) return;
  if (_fsEd) { showToast('⚠️ احفظ قائمة الخطوات أو ألغِ تعديلها أولاً'); return; }   /* M292 */
  var base = fuList().filter(function (s) { return s && s.id === _fuBaseId; })[0];
  if (!base || !fuCanFollow(base)) { showToast('⚠️ الجلسة الأساسية لم تعد متاحة — أغلق النافذة وأعد المحاولة'); return; }
  if (_fuMode === 'link') return fuLinkSave(base);   /* 15/12: ربطُ زيارةٍ مخطّطة قائمة */
  if (_fuMode === 'plan') return fuPlanSave(base);
  var bases = fuGroupBases(), many = bases.length > 1;   /* M290: زيارةٌ واحدة لعدّة علاجات */
  if (!bases.length) bases = [base];
  var date = document.getElementById('fuDate').value;
  var step = fuCleanStep(document.getElementById('fuStep').value);
  var notes = String(document.getElementById('fuNotes').value || '').trim();
  var last = !!document.getElementById('fuLast').checked;
  var pEl = document.getElementById('fuProvider');
  var provider = (pEl && pEl.value) ? pEl.value : null;
  if (!date) { showToast('⚠️ اختر التاريخ'); return; }
  if (bases.some(function (b) { return b.date && date < String(b.date).slice(0, 10); })) { showToast(many ? '⚠️ تاريخ المتابعة قبل تاريخ أحد العلاجات المحدّدة' : '⚠️ تاريخ المتابعة قبل تاريخ الجلسة الأساسية'); return; }
  if (date > toDay()) { showToast('⚠️ تاريخ المتابعة في المستقبل — سجّلها يوم إجرائها'); return; }
  if (!step && !notes) { showToast('⚠️ اكتب ما تمّ في هذه الجلسة'); return; }
  if (step.length > FU_STEP_MAX || notes.length > FU_NOTES_MAX) { showToast('⚠️ النص طويل — اختصره'); return; }
  /* M241: «آخر جلسة» وللعلاج زيارةٌ مخطّطة ⇒ تُقال قبل الحفظ (القاعدةُ تلغيها بالنداء نفسه) */
  var drop = [];
  if (last) bases.forEach(function (b) { drop = drop.concat(fuPlannedKids(b.id)); });
  if (drop.length && !await SyDialog.confirm({
    title: 'اكتمال العلاج', message: (many ? 'هذه آخر جلسة — تكتمل بها العلاجات المحدّدة.\n' : 'هذه آخر جلسة — يكتمل بها العلاج.\n') + fuDropNote(drop), confirmText: 'اكتمل العلاج', danger: false
  })) return;

  var res = many
    ? await window.sb.rpc('session_followup_add_many', {   /* M290: كلُّها أو لا شيء */
      p_parents: bases.map(function (b) { return b.id; }), p_date: date, p_provider: provider, p_step: step || null, p_notes: notes || null, p_close: last
    })
    : await window.sb.rpc('session_followup_add', {
      p_parent: base.id, p_date: date, p_provider: provider, p_step: step || null, p_notes: notes || null, p_close: last
    });
  var kids = res.data ? (many ? res.data.sessions : (res.data.session ? [res.data.session] : null)) : null;
  if (res.error || !Array.isArray(kids) || kids.length !== bases.length) {
    console.warn('followup save failed:', res.error);
    var msg = (res.error && res.error.message) || '';
    showToast(/followup_date_invalid/.test(msg) ? '⚠️ تاريخ المتابعة غير صالح'
      : /followup_base_invalid/.test(msg) ? (many ? '⚠️ أحد العلاجات المحدّدة لم يعد يقبل متابعة — لم يُحفظ شيء، حدّث الصفحة' : '⚠️ الجلسة الأساسية لم تعد تقبل متابعة — حدّث الصفحة')
      : /followup_group_invalid/.test(msg) ? '⚠️ العلاجات المحدّدة لا تصلح لزيارة واحدة — حدّث الصفحة'
      : /session_followup_add|schema cache|PGRST202/.test(msg) ? '⚠️ جلسات المتابعة تحتاج تحديث قاعدة البيانات — حدّث الصفحة وأعد المحاولة'
      : '⚠️ فشل حفظ جلسة المتابعة');
    return;
  }
  var child = kids[0];
  kids.forEach(function (k) { sessions.unshift(k); });
  if (typeof sortByDateDesc === 'function') sortByDateDesc(sessions);
  bases.forEach(function (b) {
    var st = many ? (res.data.states && res.data.states[b.id]) : res.data.state;
    b.followup_state = st || (last ? 'closed' : 'open');
    b.followup_reason = null;
    _fuExpanded[b.id] = true;   /* القائمةُ تنفتح على ما سُجّل للتو */
  });
  fuDropLocal(drop);   /* M241 */
  /* «آخر زيارة»: المتابعةُ زيارةٌ حصلت — كلُّ مسارات تسجيل الجلسة تحرّكها (saveSession · مودال السن · العلاج الجماعي · الجهاز).
     فشلُها لا يمسّ الجلسة المحفوظة: يُسجَّل بالكونسول والقيمةُ المحلية تبقى كما بالقاعدة. */
  if (typeof patient !== 'undefined' && patient && (!patient.last_visit || date > patient.last_visit)) {
    var lv = await window.sb.from('patients').update({ last_visit: date }).eq('id', patientId).eq('doctor_id', currentUser.id);
    if (lv && lv.error) console.warn('followup last_visit failed:', lv.error);
    else patient.last_visit = date;
  }
  if (window.logAudit) {
    kids.forEach(function (k) {
      var kb = bases.filter(function (b) { return b.id === k.parent_id; })[0] || base;
      window.logAudit('session.create', {
        entityId: k.id, patientId: patientId, patientName: (patient && patient.name) || '',
        description: 'جلسة متابعة: ' + fuBaseLabel(kb) + (step ? ' — ' + step : '') + (last ? ' (اكتمل العلاج)' : '') + (many ? ' — ضمن زيارة واحدة ' + fuCountTx(bases.length) : ''),
        newValue: { type: k.type, date: k.date, parent_id: kb.id, step: step || null, closed: last, group: many ? bases.length : undefined }
      });
    });
  }
  closeModal('fuModal');
  _fuBaseId = null; _fuGroupSel = [];
  fuRerender();
  if (many) {   /* M290 */
    showToast('✅ سُجّلت الزيارة ' + fuCountTx(bases.length) + (last ? ' واكتملت' : ''));
    /* «تركيب التاج» على زرعاتٍ بلا تاج: الاقتراحُ لأولاها (حوارٌ واحد كل مرة — القبولُ يفتح خطوةَ تاجها) */
    var _icG = null;
    if (window.SyImplantSvc && window.SyImplantSvc.crownOfferFor) bases.some(function (b) { _icG = window.SyImplantSvc.crownOfferFor(b, step); return !!_icG; });
    if (_icG) { setTimeout(function () { window.SyImplantSvc.offerCrown(_icG, null); }, 0); return; }
    if (!last) setTimeout(function () { fuAskNextGroup(bases.map(function (b) { return b.id; })); }, 0);
    return;
  }
  showToast(last ? '✅ سُجّلت جلسة المتابعة واكتمل العلاج' : '✅ سُجّلت جلسة المتابعة');
  /* M213: العلاجُ لم يكتمل ولا زيارةَ تاليةً مخطّطة ⇒ اقتراحُ حجزها — بعد أن يُفلت حارسُ الحفظ زرَّه
     (وإلا أعاد نصَّ «زيارة تمّت» على زرٍّ صار بوضع «الزيارة التالية») */
  /* زيارةُ «تركيب التاج» على زرعةٍ بلا تاج منجز ⇒ اقتراحُ تسجيل «تاج على زرعة» (pp-implant-svc.js) بدل سؤال الزيارة التالية؛
     رفضُه يعيد ذلك السؤال إن لم يكتمل العلاج. */
  var _icOffer = (window.SyImplantSvc && window.SyImplantSvc.crownOfferFor) ? window.SyImplantSvc.crownOfferFor(base, step) : null;
  if (_icOffer) { setTimeout(function () { window.SyImplantSvc.offerCrown(_icOffer, last ? null : base.id); }, 0); return; }
  if (!last) setTimeout(function () { fuAskNext(base.id); }, 0);
}
/* إشعارُ الحفظ ما زال ظاهراً أسفل الشاشة — على الهاتف يقع فوق زرَّي الحوار الذي يليه؛ يُطوى ليبقى الحوارُ مقروءاً كلَّه (نمطُ pp-consent.js) */
function fuFoldToast() { var t = document.getElementById('syToast'); if (t && t.classList) t.classList.remove('show'); }
/* نصُّ سؤال الزيارة القادمة: سطرٌ لكل جملة (\n ⇒ <br> بـSyDialog، فكلُّ سطرٍ نصٌّ مستقلّ للإنجليزية) */
function fuNextAskText(base) {
  var nxt = (typeof imfNextFor === 'function') ? String(imfNextFor(base && base.id) || '').trim() : '';
  return 'علاج «' + fuBaseLabel(base) + '» لم يكتمل بعد.'
    + (nxt ? '\nالخطوة التالية: ' + nxt + '.' : '')
    + '\nتحجز موعد الزيارة القادمة الآن؟';
}
async function fuAskNext(baseId) {
  var base = fuList().filter(function (s) { return s && s.id === baseId; })[0];
  if (!base || fuState(base) !== 'open' || fuNextPlanned(baseId)) return;
  /* 21/12 (مراجعة): زيارةٌ قادمة مخطّطة على موقع الزرع نفسه تحت خدمةٍ أخرى ⇒ لا سؤال (كان يدعو لحجزٍ مكرّر) */
  if (typeof imfPlannedVisitFor === 'function' && imfPlannedVisitFor(baseId)) return;
  fuFoldToast();
  /* 21/12 (المالك): «لهذا العلاج» قُرئت حجزاً للإجراء الذي تمّ للتو ⇒ النصُّ يقول إن زيارة اليوم حُفظت، ويسمّي العلاجَ وموضعَه،
     وخطوتَه التالية حين يعرفها ملفُّ الزرع، ثم يسأل عن «الزيارة القادمة» — السؤالُ نفسُه والمسارُ نفسُه (fuOpen … 'plan') */
  if (await SyDialog.confirm({
    title: '✅ حُفظت زيارة اليوم', message: fuNextAskText(base), confirmText: '📅 احجز الزيارة القادمة', cancelText: 'لاحقاً', danger: false
  })) fuOpen(baseId, 'plan');
}
/* M290: بعد زيارةٍ جماعية — العلاجاتُ التي ما زالت «قيد الإنجاز» بلا زيارةٍ قادمة ⇒ سؤالٌ واحد لحجز زيارتها القادمة معاً */
function fuNextAskTextGroup(n) {
  return 'لم يكتمل بعد ' + n + ' من العلاجات التي سُجّلت لها الزيارة.\nتحجز موعد الزيارة القادمة لها معاً الآن؟';
}
async function fuAskNextGroup(ids) {
  var L = fuList();
  var open = (ids || []).map(function (id) { return L.filter(function (s) { return s && s.id === id; })[0]; })
    .filter(function (b) { return b && fuState(b) === 'open' && !fuNextPlanned(b.id) && !fuSitePlanned(b.id); });
  if (!open.length) return;
  if (open.length === 1) return fuAskNext(open[0].id);
  fuFoldToast();
  if (await SyDialog.confirm({
    title: '✅ حُفظت زيارة اليوم', message: fuNextAskTextGroup(open.length), confirmText: '📅 احجز الزيارة القادمة', cancelText: 'لاحقاً', danger: false
  })) fuOpen(open[0].id, 'plan', open.slice(1).map(function (b) { return b.id; }));
}
/* زيارةُ متابعةٍ مخطّطة تُربط بموعد ⇒ تاريخُها يومُ موعدها (لا تاريخان للزيارة نفسها — مراجعة ج2-ب). يومٌ قادم فقط:
   موعدٌ مخطّط بلا تاريخ أو بيومٍ مضى لا يغيّره (الإكمالُ يضبطه). يُعيد التاريخ أو null. */
function fuLinkDate(row, apptDate) {
  if (!row || !row.parent_id || (row.status || 'completed') !== 'planned') return null;
  var d = apptDate ? String(apptDate).slice(0, 10) : '';
  return (/^\d{4}-\d{2}-\d{2}$/.test(d) && d >= toDay() && d !== String(row.date || '').slice(0, 10)) ? d : null;
}
/* ج2-ب-2: جلسةُ متابعة سُجّلت من موعدٍ انتهى (appt-followup.js) ⇒ جدولُ هذا المريض يعرضها فوراً */
function fuOnAdded(ev) {
  var d = ev && ev.detail, k = d && d.session;
  if (!k || !k.id || typeof sessions === 'undefined' || !Array.isArray(sessions)) return;
  if (typeof patientId !== 'undefined' && k.patient_id !== patientId) return;
  if (!sessions.some(function (s) { return s && s.id === k.id; })) sessions.unshift(k);
  if (typeof sortByDateDesc === 'function') sortByDateDesc(sessions);
  var base = sessions.filter(function (s) { return s && s.id === d.baseId; })[0];
  if (base) { base.followup_state = d.state || 'open'; base.followup_reason = null; if (d.state === 'closed') fuDropLocal(fuPlannedKids(base.id)); }   /* M241 */
  _fuExpanded[d.baseId] = true;
  fuRerender();
}
if (typeof window !== 'undefined' && window.addEventListener) window.addEventListener('sy:followup-added', fuOnAdded);
/* الزيارةُ التالية المخطّطة لهذا العلاج (إن وُجدت) */
function fuNextPlanned(baseId, list) {
  return fuChildren(baseId, list).filter(function (k) { return (k.status || 'completed') === 'planned'; })[0] || null;
}
/* M213: حفظُ «الزيارة التالية» — متابعةٌ مخطّطة بالقاعدة، ثم نافذةُ الموعد وهي فيها مربوطة */
async function fuPlanSave(base) {
  var date = document.getElementById('fuDate').value;
  var step = fuCleanStep(document.getElementById('fuStep').value);
  var notes = String(document.getElementById('fuNotes').value || '').trim();
  var pEl = document.getElementById('fuProvider');
  var provider = (pEl && pEl.value) ? pEl.value : null;
  var today = toDay();
  /* 15/12: موعدٌ محجوز مختار ⇒ ما زال مؤهَّلاً (لم يُلغَ ولم يُنقل بين فتح النافذة والحفظ)، والزيارةُ بيومه */
  var appt = null;
  if (_fuAppt) {
    appt = fuApptSelected(base);
    if (!appt) { showToast('⚠️ الموعد لم يعد متاحاً للربط — اختر غيره'); fuApptRender(base); return; }
    if (fuApptDay(appt)) date = fuApptDay(appt);
  }
  if (!date) { showToast('⚠️ اختر التاريخ'); return; }
  var bases = fuGroupBases(), many = bases.length > 1;   /* M290 */
  if (!bases.length) bases = [base];
  if (date < today || bases.some(function (b) { return b.date && date < String(b.date).slice(0, 10); })) { showToast('⚠️ تاريخ الزيارة التالية في الماضي'); return; }
  if (date > fuAddDays(today, FU_PLAN_DAYS)) { showToast('⚠️ تاريخ الزيارة التالية بعيد جداً — حتى سنتين'); return; }
  if (step.length > FU_STEP_MAX || notes.length > FU_NOTES_MAX) { showToast('⚠️ النص طويل — اختصره'); return; }
  var res = many
    ? await window.sb.rpc('session_followup_plan_many', { p_parents: bases.map(function (b) { return b.id; }), p_date: date, p_provider: provider, p_step: step || null, p_notes: notes || null })   /* M290 */
    : await window.sb.rpc('session_followup_plan', { p_parent: base.id, p_date: date, p_provider: provider, p_step: step || null, p_notes: notes || null });
  var kids = res.data ? (many ? res.data.sessions : (res.data.session ? [res.data.session] : null)) : null;
  if (res.error || !Array.isArray(kids) || kids.length !== bases.length) {
    console.warn('followup plan failed:', res.error);
    var msg = (res.error && res.error.message) || '';
    showToast(/followup_date_invalid/.test(msg) ? '⚠️ تاريخ الزيارة التالية غير صالح'
      : /followup_base_invalid/.test(msg) ? (many ? '⚠️ أحد العلاجات المحدّدة لم يعد يقبل متابعة — لم يُحفظ شيء، حدّث الصفحة' : '⚠️ الجلسة الأساسية لم تعد تقبل متابعة — حدّث الصفحة')
      : /followup_group_invalid/.test(msg) ? '⚠️ العلاجات المحدّدة لا تصلح لزيارة واحدة — حدّث الصفحة'
      : /session_followup_plan|schema cache|PGRST202/.test(msg) ? '⚠️ الزيارة التالية تحتاج تحديث قاعدة البيانات — حدّث الصفحة وأعد المحاولة'
      : '⚠️ فشل حفظ الزيارة التالية');
    return;
  }
  var child = kids[0];
  kids.forEach(function (k) { sessions.unshift(k); });
  if (typeof sortByDateDesc === 'function') sortByDateDesc(sessions);
  bases.forEach(function (b) { b.followup_state = 'open'; _fuExpanded[b.id] = true; });
  if (window.logAudit) {
    kids.forEach(function (k) {
      var kb = bases.filter(function (b) { return b.id === k.parent_id; })[0] || base;
      window.logAudit('session.create', {
        entityId: k.id, patientId: patientId, patientName: (patient && patient.name) || '',
        description: 'زيارة متابعة مخطّطة: ' + fuBaseLabel(kb) + (step ? ' — ' + step : '') + ' (' + date + ')' + (many ? ' — ضمن زيارة واحدة ' + fuCountTx(bases.length) : ''),
        newValue: { type: k.type, date: k.date, parent_id: kb.id, step: step || null, status: 'planned', group: many ? bases.length : undefined }
      });
    });
  }
  closeModal('fuModal');
  fuFuReset();
  if (appt) {   /* لا نافذةَ موعدٍ جديد — الموعدُ محجوزٌ أصلاً؛ كلُّ زيارات المجموعة على الموعد نفسه */
    for (var i = 0; i < kids.length; i++) {
      var kb2 = bases.filter(function (b) { return b.id === kids[i].parent_id; })[0] || base;
      if (!await fuLinkAppt(kids[i], appt, kb2)) return;
    }
    if (many) showToast('✅ الزيارة التالية ' + fuCountTx(kids.length) + ' مربوطة بالموعد');
    return;
  }
  fuRerender();
  fuBookAppt(many ? kids : child, base);
}
/* نافذةُ الموعد ببطاقة المريض والزيارةُ فيها مربوطة — مرآةُ planNewVisit (pp-plan.js): المسارُ القائم يربطها عند «حفظ الموعد»
   (commitPendingAttachmentsPP)، والإلغاءُ يتركها مخطّطةً بلا موعد تُربط لاحقاً من «العلاجات المخطّطة» بأي موعد. */
function fuBookAppt(child, base) {
  var kids = Array.isArray(child) ? child : [child];   /* M290: زيارةٌ واحدة لعدّة علاجات = موعدٌ واحد تُربط به كلُّها */
  child = kids[0];
  var later = '📅 الزيارة التالية مخطّطة — احجز موعدها من «موعد جديد»';
  if (typeof openApptModal !== 'function') { showToast(later); return; }
  var ready = openApptModal();
  var mo = document.getElementById('apptModal');
  if (!mo || !mo.classList.contains('open') || (typeof editingApptId !== 'undefined' && editingApptId !== null)) { showToast(later); return; }   /* حُجب (قراءة فقط/اشتراك) */
  var d = document.getElementById('aDate'), cd = String(child.date || '').slice(0, 10);
  if (d && cd >= toDay()) d.value = cd;   /* 15/12: زيارةٌ موعدُها السابق فات — يبقى يومُ النافذة الافتراضي */
  var pr = document.getElementById('aProvider');
  if (pr && child.provider_id && Array.prototype.some.call(pr.options || [], function (o) { return o.value === child.provider_id; })) pr.value = child.provider_id;
  _pendingAttachmentsPP = kids.slice();
  if (typeof renderApptProcedureListPP === 'function') renderApptProcedureListPP();
  /* نوعُ الموعد = علاجُ الأساسية (إن كان بالقائمة) بعد بناء الأنواع — لا «أول نوعٍ» عشوائي (مرآةُ planNewVisit) */
  var t = base ? fuTreatmentOf(base) : null;
  if (t && t.id) Promise.resolve(ready).then(function () {
    var sel = document.getElementById('aType');
    if (!sel || (typeof editingApptId !== 'undefined' && editingApptId !== null)) return;
    if (Array.prototype.some.call(sel.options || [], function (o) { return o.value === String(t.id); })) sel.value = String(t.id);
  }).catch(function () {});
  showToast('📅 الزيارة التالية مخطّطة — اختر الوقت واحفظ الموعد');
}

/* الشارةُ بيانٌ يبقى ظاهراً بوضع القراءة (حالةُ العلاج) — الحارسُ أولُ سطر، والكتابةُ خلف قفل الانشغال */
async function fuSetState(baseId, state) {
  if (window.SyDentSub && window.SyDentSub.blockReadOnly()) return;   /* M141-ب */
  if (fuLocked()) return;
  return _fuSetStateRun(baseId, state);
}
var _fuSetStateRun = (typeof ppGuarded === 'function') ? ppGuarded('fuSetState', _fuSetState_inner, 'جارٍ الحفظ…') : _fuSetState_inner;
async function _fuSetState_inner(baseId, state, sure) {
  var base = fuList().filter(function (s) { return s && s.id === baseId; })[0];
  if (!base || fuIsChild(base) || (state !== 'open' && state !== 'closed' && state !== 'none' && state !== 'ask' && state !== 'stopped')) return;
  if (state === 'ask') return fuStateAsk(base);
  if (state === 'none') return fuClearNeed(base);
  if (state === 'stopped') return fuStop(base);
  var closing = state === 'closed';
  var drop = closing ? fuPlannedKids(base.id) : [], why = fuReason(base);
  if (sure !== true && !await SyDialog.confirm({
    title: closing ? 'اكتمال العلاج' : 'إعادة فتح العلاج',
    message: closing ? 'تأكيد اكتمال هذا العلاج؟ يمكن إعادة فتحه لاحقاً وتسجيل متابعة جديدة.' + (drop.length ? '\n' + fuDropNote(drop) : '')
      : (fuState(base) === 'stopped' ? 'هذا العلاج متوقّف' + (why ? ' (السبب: ' + why + ')' : '') + '.\n' : '') + 'إعادة هذا العلاج إلى «قيد الإنجاز»؟',
    confirmText: closing ? 'اكتمل العلاج' : 'إعادة فتح', danger: false
  })) return;
  var res = await window.sb.rpc('session_followup_set_state', { p_session: base.id, p_state: state });
  if (res.error || !res.data) { console.warn('followup state failed:', res.error); showToast('⚠️ تعذّر تغيير حالة العلاج'); return; }
  base.followup_state = res.data.state || state;
  base.followup_reason = null; fuDropLocal(drop);   /* M241: القاعدةُ ألغت الزيارةَ المخطّطة بالنداء نفسه */
  if (window.logAudit) {
    window.logAudit('session.edit', {
      entityId: base.id, patientId: patientId, patientName: (patient && patient.name) || '',
      description: (closing ? 'اكتمال العلاج: ' : 'إعادة فتح العلاج: ') + fuBaseLabel(base) + (drop.length ? ' (أُلغيت ' + drop.length + ' زيارة مخطّطة)' : ''),
      newValue: { followup_state: base.followup_state }
    });
  }
  fuRerender();
  showToast(closing ? '✅ اكتمل العلاج' : '✅ أُعيد فتح العلاج');
}
/* M241: الشارةُ «قيد الإنجاز» تسأل عن حالة العلاج — اكتمل (له زيارةٌ تمّت) · لا يحتاج متابعة (بلا أي متابعة) · توقّف (دائماً) */
async function fuStateAsk(base) {
  var kids = fuChildren(base.id), done = fuDoneCount(base.id), note = fuDropNote(fuPlannedKids(base.id));
  var ch = [], act = [];
  if (done) { ch.push({ label: '✅ اكتمل العلاج', sub: note || 'انتهت زياراته — يمكن إعادة فتحه لاحقاً' }); act.push('closed'); }
  else if (!kids.length) { ch.push({ label: 'لا يحتاج متابعة', sub: 'يبقى جلسةً منجزة عادية' }); act.push('none'); }
  ch.push({ label: '⏹ توقّف العلاج', sub: 'بدأ ولم يكتمل — يُسجَّل سببه' }); act.push('stopped');
  var i = await SyDialog.choose({ title: 'حالة العلاج', message: 'العلاج: «' + fuBaseLabel(base) + '»', choices: ch, cancelText: 'إلغاء' });
  if (typeof i !== 'number' || !act[i]) return;
  if (act[i] === 'none') return fuClearNeed(base, true);
  if (act[i] === 'stopped') return fuStop(base);
  return _fuSetState_inner(base.id, 'closed', true);
}
/* M241: «توقّف العلاج» — السببُ من القائمة أو نصٌّ حر (preset: سببٌ جاهز بلا سؤال — القلع)؛ القاعدةُ تلغي الزيارةَ المخطّطة بالنداء نفسه */
async function fuStop(base, preset) {
  if (!base || fuIsChild(base) || (base.status || 'completed') !== 'completed') return false;
  var reason = preset || null;
  if (!preset) {
    var opts = FU_STOP_REASONS.map(function (r) { return { label: r }; }).concat([{ label: 'سبب آخر…' }]);
    var note = fuDropNote(fuPlannedKids(base.id));
    var i = await SyDialog.choose({ title: 'سبب توقّف العلاج', message: 'العلاج: «' + fuBaseLabel(base) + '»' + (note ? '\n' + note : ''), choices: opts, cancelText: 'إلغاء' });
    if (typeof i !== 'number' || !opts[i]) return false;
    if (i < FU_STOP_REASONS.length) reason = FU_STOP_REASONS[i];
    else {
      var v = await SyDialog.prompt({ title: 'سبب توقّف العلاج', message: 'العلاج: «' + fuBaseLabel(base) + '»', value: '', maxlength: FU_REASON_MAX, placeholder: 'اكتب السبب (اختياري)…', confirmText: 'حفظ' });
      if (v == null) return false;
      reason = fuCleanStep(v).slice(0, FU_REASON_MAX) || null;
    }
  }
  var drop = fuPlannedKids(base.id);
  var res = await window.sb.rpc('session_followup_set_state', { p_session: base.id, p_state: 'stopped', p_reason: reason });
  if (res.error || !res.data) {
    console.warn('followup stop failed:', res.error);
    var msg = (res.error && res.error.message) || '';
    showToast(/session_followup_set_state|followup_state_invalid|schema cache|PGRST20/.test(msg) ? '⚠️ «توقّف العلاج» يحتاج تحديث قاعدة البيانات — حدّث الصفحة وأعد المحاولة' : '⚠️ تعذّر تغيير حالة العلاج');
    return false;
  }
  base.followup_state = 'stopped';
  base.followup_reason = res.data.reason || reason || null;
  fuDropLocal(drop);
  if (window.logAudit) {
    window.logAudit('session.edit', {
      entityId: base.id, patientId: patientId, patientName: (patient && patient.name) || '',
      description: 'توقّف العلاج: ' + fuBaseLabel(base) + (base.followup_reason ? ' — السبب: ' + base.followup_reason : '') + (drop.length ? ' (أُلغيت ' + drop.length + ' زيارة مخطّطة)' : ''),
      newValue: { followup_state: 'stopped', followup_reason: base.followup_reason }
    });
  }
  fuRerender();
  showToast('⏹ سُجّل توقّف العلاج');
  return true;
}
/* الزياراتُ المخطّطة التي ألغتها القاعدة تخرج من قائمة الصفحة (بمكانها — المصفوفةُ نفسُها يقرؤها الجدولُ والخط الزمني) */
function fuDropLocal(kids) {
  if (!kids || !kids.length || typeof sessions === 'undefined' || !Array.isArray(sessions)) return;
  var gone = {};
  kids.forEach(function (k) { if (k && k.id) gone[k.id] = 1; });
  for (var i = sessions.length - 1; i >= 0; i--) { if (sessions[i] && gone[sessions[i].id]) sessions.splice(i, 1); }
}
/* M241: قلعٌ منجز لسنٍّ عليه علاجٌ «قيد الإنجاز» ⇒ سؤالٌ واحد لكل علاج: يُسجَّل «توقّف العلاج» بسبب «قُلع السن»؟ (لا إيقافَ صامت — القرارُ للطبيب) */
function fuIsExtractionRow(s) {
  if (!s || fuIsChild(s) || !s.tooth_num || (s.status || 'completed') !== 'completed') return false;
  var key = (typeof sessionTreatmentKey === 'function') ? sessionTreatmentKey(s) : s.treatment_key;
  return !!key && typeof isExtractionKey === 'function' && isExtractionKey(key);
}
function fuOpenOnTooth(tooth, exceptId, list) {
  return fuList(list).filter(function (b) { return !!b && b.id !== exceptId && fuState(b) === 'open' && fuOnTooth(b, tooth); });
}
async function fuOfferStopAfterExtraction(rows) {
  var seen = {}, hit = [];
  (rows || []).forEach(function (x) {
    if (!fuIsExtractionRow(x)) return;
    fuOpenOnTooth(x.tooth_num, x.id).forEach(function (b) { if (!seen[b.id]) { seen[b.id] = 1; hit.push(b); } });
  });
  if (!hit.length || fuLocked()) return;
  for (var i = 0; i < hit.length; i++) {
    var note = fuDropNote(fuPlannedKids(hit[i].id));
    fuFoldToast();
    if (await SyDialog.confirm({
      title: 'علاج قيد الإنجاز على السن المقلوع',
      message: 'للسن المقلوع علاجٌ قيد الإنجاز: «' + fuBaseLabel(hit[i]) + '».\nهل يُسجَّل «توقّف العلاج» بسبب «' + FU_STOP_REASONS[0] + '»؟' + (note ? '\n' + note : ''),
      confirmText: '⏹ توقّف العلاج', cancelText: 'يبقى قيد الإنجاز', danger: false
    })) await fuStop(hit[i], FU_STOP_REASONS[0]);
  }
}

/* M211: «لا يحتاج متابعة» — أساسيةٌ بلا متابعات تعود جلسةً عادية (القاعدةُ ترفضها إن صارت لها متابعات) */
async function fuClearNeed(base, sure) {
  if (fuChildren(base.id).length) return;
  if (sure !== true && !await SyDialog.confirm({
    title: 'لا يحتاج متابعة', message: 'إلغاء «قيد الإنجاز» عن هذا العلاج؟ يبقى مسجّلاً كجلسةٍ منجزة عادية، ويمكن إضافة متابعةٍ له لاحقاً.',
    confirmText: 'لا يحتاج متابعة', danger: false
  })) return;
  var res = await window.sb.rpc('session_followup_set_state', { p_session: base.id, p_state: null });
  if (res.error || !res.data) { console.warn('followup clear failed:', res.error); showToast('⚠️ تعذّر تغيير حالة العلاج'); return; }
  base.followup_state = null; base.followup_reason = null;
  if (window.logAudit) {
    window.logAudit('session.edit', {
      entityId: base.id, patientId: patientId, patientName: (patient && patient.name) || '',
      description: 'لا يحتاج متابعة: ' + fuBaseLabel(base), newValue: { followup_state: null }
    });
  }
  fuRerender();
  showToast('✅ العلاج لا يحتاج متابعة');
}

/* ── (٦) «يحتاج جلسات متابعة» بنافذة العلاج (ج2-أ · M211) ──────────────────
   المفتاحُ يظهر للعلاج المنجز بنافذة السن، وقيمتُه الأولى من العلاج نفسه (fuMultiVisit: قرارُ العيادة أو افتراضُ التصنيف).
   الحفظُ نفسُه لا يتغيّر (كلُّ فروعه كما هي): يُغلَّف من الخارج — لقطةٌ للجلسات قبله، وبعده تُعلَّم الجلساتُ المنجزةُ الجديدة
   «قيد الإنجاز». كلُّ جلسةٍ علاجٌ بذاته: الجسرُ جلسةٌ واحدة (unit_teeth)، والجهازُ جلسةٌ لكل فكّ، والدفعةُ جلسةٌ لكل سن.
   فشلُ التعليم لا يمسّ الجلسة المحفوظة. */
/* المفتاحُ بنافذتين: نافذةُ السن (افتراضي) · نافذةُ «جلسة جديدة» (scope 'S': العلاجُ من sType والحالةُ _sessStatus) */
function fuNeedEls(scope) {
  return scope === 'S'
    ? { box: document.getElementById('fuNeedSBox'), cb: document.getElementById('fuNeedS') }
    : { box: document.getElementById('fuNeedBox'), cb: document.getElementById('fuNeed') };
}
function fuNeedSync(reset, scope) {
  var e = fuNeedEls(scope), box = e.box, cb = e.cb;
  if (!box || !cb) return;
  var key, st, cond = false;
  if (scope === 'S') {
    var sel = document.getElementById('sType');
    key = sel && sel.value && sel.value !== '_other' ? sel.value : null;
    st = (typeof _sessStatus !== 'undefined') ? _sessStatus : 'completed';
  } else {
    key = (typeof pendingToothStatus !== 'undefined') ? pendingToothStatus : null;
    st = (typeof pendingTreatStatus !== 'undefined') ? pendingTreatStatus : '';
    cond = (typeof isConditionKey === 'function') && isConditionKey(key);
  }
  var t = (key && typeof getTreatment === 'function') ? getTreatment(key) : null;
  /* نافذةُ السن: علاجٌ من الكتالوج دائماً · «جلسة جديدة»: يظهر للمنجز ولو كان النوعُ «أخرى» (مطفأٌ افتراضياً) */
  box.style.display = ((scope === 'S' || t) && st === 'completed' && !cond) ? '' : 'none';
  if (reset || cb.getAttribute('data-key') !== String(key)) { cb.checked = fuMultiVisit(t); cb.setAttribute('data-key', String(key)); }
}
function fuNeedWanted(scope) {
  var e = fuNeedEls(scope);
  return !!(e.box && e.cb && e.box.style.display !== 'none' && e.cb.checked);
}
/* الجلساتُ المنجزةُ الجديدة منذ اللقطة (لا مخطّطة · لا متابعة · لا رسم · لا ما له حالةٌ أصلاً) */
function fuNewBases(before) {
  return fuList().filter(function (s) {
    return !!s && !!s.id && !before[s.id] && !fuIsChild(s) && !fuIsFee(s) && !fuState(s) && (s.status || 'completed') === 'completed';
  });
}
async function fuMarkNeed(before) {
  return fuMarkList(fuNewBases(before), true);
}
/* «إكمال» علاجٍ مخطّط (جدولُ الجلسات): المتعددُ الجلسات «قيد الإنجاز» بلا مفتاح — قرارُ العيادة/التصنيف (رسالةُ التأكيد تقوله) */
async function fuMarkCompleted(list) {
  return fuMarkList((list || []).filter(function (s) {
    return !!s && !fuIsChild(s) && !fuIsFee(s) && !fuState(s) && (s.status || 'completed') === 'completed' && fuMultiVisit(fuTreatmentOf(s));
  }), false);
}
async function fuMarkList(list, loud) {
  var ok = 0;
  for (var i = 0; i < list.length; i++) {
    var res = await window.sb.rpc('session_followup_set_state', { p_session: list[i].id, p_state: 'open' });
    if (res && !res.error && res.data) { list[i].followup_state = 'open'; ok++; }
    else console.warn('followup need failed:', res && res.error);
    if (list[i].followup_state === 'open' && window.logAudit) window.logAudit('session.update', { entityId: list[i].id, patientId: patientId, patientName: (patient && patient.name) || '', description: 'العلاج يحتاج جلسات متابعة: ' + (list[i].type || ''), newValue: { followup_state: 'open' } });
  }
  if (!list.length) return;
  fuRerender();
  if (loud || ok < list.length) showToast(ok === list.length ? '🔁 العلاج قيد الإنجاز — سجّل زياراته اللاحقة من «＋ متابعة»' : '⚠️ حُفظت الجلسة، وتعذّر تعليمها «قيد الإنجاز» — علّمها من «＋ متابعة»');
}
/* يُغلّف حفظ نافذة السن (saveToothTreatment · saveToothAndOpenLab) ونافذةِ «جلسة جديدة» (saveSession · scope 'S') */
async function fuNeedRun(inner, self, args, scope) {
  var want = fuNeedWanted(scope), before = {};
  fuList().forEach(function (s) { if (s && s.id) before[s.id] = 1; });
  var r = await inner.apply(self, args);
  if (want) { try { await fuMarkNeed(before); } catch (e) { console.warn('followup need failed:', e); } }
  /* M241: قلعٌ منجز سُجّل للتو لسنٍّ عليه علاجٌ قيد الإنجاز ⇒ سؤالُ «توقّف العلاج» */
  try { await fuOfferStopAfterExtraction(fuList().filter(function (s) { return !!s && !!s.id && !before[s.id]; })); } catch (e2) { console.warn('followup stop offer failed:', e2); }
  return r;
}

function fuRerender() {
  if (typeof renderInfo === 'function') renderInfo();   /* «آخر زيارة» ببطاقة المعلومات */
  if (typeof renderSessions === 'function') renderSessions();
  if (typeof renderRecentSessions === 'function') renderRecentSessions();
  if (typeof renderTimeline === 'function') renderTimeline();
}

/* ── (٥) المدخل من «جلسة جديدة»: أيُّ علاجٍ تكمله هذه الجلسة؟ ───────────── */
/* قيد الإنجاز أولاً، ثم متعدّدُ الجلسات، ثم الباقي — وكلٌّ منها الأحدثُ أولاً */
function fuPickRows(list) {
  var L = fuList(list).filter(fuCanFollow);
  var rank = function (s) { return fuState(s) === 'open' ? 0 : (fuMultiVisit(fuTreatmentOf(s)) && fuState(s) !== 'closed' && fuState(s) !== 'stopped' ? 1 : 2); };
  return L.map(function (s, i) { return { s: s, i: i, r: rank(s) }; }).sort(function (a, b) {
    if (a.r !== b.r) return a.r - b.r;
    var x = String(a.s.date || ''), y = String(b.s.date || '');
    if (x !== y) return x < y ? 1 : -1;
    return a.i - b.i;
  }).map(function (x) { return x.s; });
}
function fuOpenPicker() {
  if (fuLocked()) return;
  var rows = fuPickRows();
  if (!rows.length) { showToast('⚠️ لا علاج منجز لهذا المريض بعد — سجّل الجلسة الأساسية أولاً'); return; }
  var h = '';
  rows.forEach(function (s) {
    var st = fuState(s), n = fuDoneCount(s.id), w = fuWhereText(s);
    h += '<button type="button" class="fu-pick-row" onclick="fuPickBase(\'' + s.id + '\')">'
      + '<span class="fu-pick-main"><span class="fu-base-type">' + fuEsc(s.type || 'علاج') + '</span>'
      + (w ? '<span class="sess-chip tone tone-lime">' + fuEsc(w) + '</span>' : '') + '</span>'
      + '<span class="fu-pick-meta"><span>' + fuEsc(fuDate(s.date)) + '</span>'
      + (st === 'open' ? '<span class="sess-chip tone tone-orange">قيد الإنجاز' + (n ? ' · ' + n : '') + '</span>'
        : st === 'closed' ? '<span class="sess-chip tone tone-green">اكتمل · ' + n + '</span>'
        : st === 'stopped' ? '<span class="sess-chip tone tone-gray">توقّف' + (n ? ' · ' + n : '') + '</span>' : '')
      + '</span></button>';
  });
  document.getElementById('fuPickList').innerHTML = h;
  closeModal('newSessionEntryModal');
  openModal('fuPickModal');
}
function fuPickBase(id) { fuOpen(id); }
/* بند ٢: «🔁 متابعة» بنافذة السن — علاجاتُ السنّ ورفقتُها محدّدةٌ بنافذة المتابعة نفسها */
async function fuFromTooth(n, recement) {
  if (fuLocked()) return;
  if (recement === true || recement === 'recement') {   /* بند ٣: علاجٌ مكتمل سقط ⇒ زيارةُ «إعادة إلصاق» — «آخر جلسة» محدّدةٌ (يبقى مكتملاً) */
    var rb = fuToothRecement(n);
    if (!rb.length) { showToast('⚠️ لا علاج مكتمل على هذا السن يقبل إعادة إلصاق'); return; }
    /* M291 (قرار المالك 22/12/2026): مجانيةٌ أو بأجرة — حين توجد «إعادة إلصاق» خدمةً على التعويض لهذا السن يُسأل: متابعةٌ بلا تكلفة
       على العلاج نفسه، أو علاجٌ بسعره (خدمة على تعويض ثابت — نافذةُ السن نفسها تنتقل لخطوة التكلفة) */
    var paid = fuRecementPaid(n);
    if (paid) {
      var c = await SyDialog.choose({ title: '🔁 إعادة إلصاق', message: fuToothRecementText(rb), cancelText: 'إلغاء',
        choices: [{ label: '🔁 متابعة بدون تكلفة', sub: 'زيارة على العلاج نفسه — يبقى مكتملاً' },
                  { label: '💰 ' + paid.name + ' — علاج بسعر', sub: 'جلسة بكلفتها — لا تغيّر رسم السن' }] });
      if (c === 1) { window.SyBridgeSvc.start(paid.id, paid.name, { tooth: parseInt(n, 10) }); return; }
      if (c !== 0) return;
    }
    closeModal('toothModal');
    fuOpen(rb[0].id, 'done', []);
    var st = document.getElementById('fuStep'); if (st && !st.value) { st.value = fuStepName(rb[0], FU_RECEMENT); fsAddRender(); }
    return;
  }
  var g = fuToothGroup(n);
  if (!g) { showToast('⚠️ لا علاج على هذا السن بحاجة متابعة'); return; }
  closeModal('toothModal');
  fuOpen(g.first, 'done', g.rest);
}
