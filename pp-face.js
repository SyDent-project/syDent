/* ═══════════════════════════════════════════════════════════════════════════
   SyDent — pp-face.js (M243 · ج1): خريطةُ الوجه ببطاقة المريض — تبويب «خريطة الوجه»
   ───────────────────────────────────────────────────────────────────────────
   القسمُ النقيّ (المناطق · الشكل · الوصف · التكلفة المقترحة) بـface-core.js. هذا الملف: التبويب، اللوحة، والحفظ.

   • التبويبُ يظهر حين تُفعَّل الميزة بالإعدادات (clinic_settings.facial_enabled) أو للمريض جلسةُ وجهٍ سابقة
     (إطفاءُ الميزة لا يُخفي ما سُجّل). العمودُ الغائب قبل الهجرة = مطفأ ⇒ لا شيء يظهر.
   • التسجيل: يُختار المنتج (علاجُ وجه من كتالوج العيادة)، تُنقر المنطقةُ الجاهزة أو — بوضع «نقطة حرة» — أيُّ موضع،
     وتُكتب الكمية. لكل منتجٍ مجموعُه. «حفظ الجلسة» = جلسةٌ عادية لكل منتج (التاريخ · الطبيب · التكلفة · الملاحظة) تحمل نقاطَه.
   • المال: صفُّ ledger_sessions بالمسار نفسه لأي جلسةٍ بلا سن (إدراجٌ ثم reallocatePatientFunds) — لا مسارَ مالياً جديداً.
   • لا تعديلَ لخريطةٍ محفوظة (كسائر الجلسات: تُحذف وتُسجَّل من جديد)؛ «عرض» يعيد رسمها للقراءة.
   ج2: الحالة (منجز · مخطّط — المخطّطُ يدخل الخطةَ ويُكمَل من «إكمال» بجدول الجلسات كأي علاجٍ مخطّط) · خصمُ المواد بعد الحفظ
   (مادةٌ بوحدة الحقن نفسها = مجموعُ النقاط) · «تكرار» جلسةٍ سابقة مسودةً · طباعةُ خريطة جلسة.
   المعرّفات والأصناف ببادئة face-.
   ═══════════════════════════════════════════════════════════════════════════ */

var FACE = {
  booted: false,   /* قُرئ مفتاحُ العيادة */
  on: false,       /* الميزةُ مفعّلة */
  open: false,     /* فُتح التبويب مرةً (الرسمُ كسول) */
  active: null,    /* مفتاحُ المنتج النشط */
  pts: [],         /* نقاطُ المسودة: {id, k: مفتاحُ المنتج, z, s, x, y, a} */
  sel: null,       /* معرّفُ النقطة المحدَّدة */
  free: false,     /* وضعُ «نقطة حرة» */
  view: null,      /* معرّفُ جلسةٍ معروضة للقراءة */
  seq: 0,
  saving: null,    /* صفوفُ نافذة الحفظ: [{key, costId, touched}] */
  status: 'completed',  /* ج2: حالةُ ما يُحفظ — completed | planned */
  m246: false,     /* ج3: أعمدةُ M246 موجودة (صورةُ الرسم · قبل/بعد) */
  photo: null,     /* ج3: معرّفُ الصورة التي تُرسم عليها المسودة (null = المخطط) */
  filesAsked: false,
  up: null,        /* ج3: سياقُ الرفع الجاري {phase, sid} */
  m252: false,     /* M252: عمودُ بيانات المنتج (face_meta) موجود */
  mov: {},         /* M252: ما خُصم من المخزون لكل جلسةٍ معروضة { sid: [{name, qty, unit, lot, exp}] | 'x' } */
  metaEdit: null,  /* M252: الجلسةُ التي تُعدَّل بياناتُ منتجها */
  metaSeq: 0       /* M252: رقمُ آخر فتحٍ لنافذتَي الحفظ والتعديل — تعبئةٌ متأخرة من فتحٍ سابق لا تُكتب في نافذةٍ جديدة */
};
var FACE_VB_W = 300, FACE_VB_H = 400;   /* لوحةُ الرسم؛ x,y المخزَّنة نِسَبٌ مئوية منها */

function faceC() { return window.SyFaceCore; }
function faceTx(key) {
  var l = (typeof FACE_TREATMENTS !== 'undefined' && FACE_TREATMENTS) || [];
  for (var i = 0; i < l.length; i++) if (l[i].id === key) return l[i];
  return null;
}
function faceProducts() {
  return ((typeof FACE_TREATMENTS !== 'undefined' && FACE_TREATMENTS) || []).filter(function (t) { return t.is_active !== false; });
}
function faceSessions() {
  var C = faceC(); if (!C || typeof sessions === 'undefined') return [];
  return sessions.filter(function (s) { return C.isFaceSession(s); });
}
function faceHasUi() { return FACE.on || faceSessions().length > 0; }
function faceWritable() {
  if (window.SyDentSub && typeof window.SyDentSub.isReadOnly === 'function' && window.SyDentSub.isReadOnly()) return false;
  return true;
}
function faceEsc(s) { return (typeof escapeHtml === 'function') ? escapeHtml(s) : String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
function faceHex(h) { return (typeof _sanHex === 'function') ? _sanHex(h) : '#0284c7'; }
function faceUnitHtml(u) { var U = faceC().UNITS[u] || faceC().UNITS.u; return '<span data-en="' + U.en + '">' + U.ar + '</span>'; }
function faceZoneHtml(z, s) { var C = faceC(); return '<span data-en="' + faceEsc(C.zoneLabel(z, s, true)) + '">' + faceEsc(C.zoneLabel(z, s, false)) + '</span>'; }

/* ── الإقلاع وظهورُ التبويب ─────────────────────────────────────────────── */
async function faceBoot() {
  if (FACE.booted) return;
  FACE.booted = true;
  try {
    if (window.sb && typeof currentUser !== 'undefined' && currentUser && currentUser.id) {
      var r = await window.sb.from('clinic_settings').select('facial_enabled').eq('owner_id', currentUser.id).maybeSingle();
      FACE.on = !!(r && !r.error && r.data && r.data.facial_enabled === true);
    }
  } catch (e) { FACE.on = false; }
  /* ج3 (M246): وجودُ الأعمدة يُكشف بقراءةٍ مستقلة — غيابُها لا يمسّ مفتاحَ الميزة أعلاه */
  try {
    if (window.sb && typeof currentUser !== 'undefined' && currentUser && currentUser.id) {
      var r2 = await window.sb.from('clinic_settings').select('portal_show_face').eq('owner_id', currentUser.id).maybeSingle();
      FACE.m246 = !!(r2 && !r2.error);
    }
  } catch (e2) { FACE.m246 = false; }
  /* M252: عمودُ بيانات المنتج — قراءةٌ مستقلة أيضاً */
  try {
    if (window.sb && typeof currentUser !== 'undefined' && currentUser && currentUser.id) {
      var r3 = await window.sb.from('ledger_sessions').select('face_meta').eq('doctor_id', currentUser.id).limit(1);
      FACE.m252 = !!(r3 && !r3.error);
    }
  } catch (e3) { FACE.m252 = false; }
  faceRefresh();
}
/* يُنادى بعد كل رسمٍ لجدول الجلسات وبعد تحميل الكتالوج: ظهورُ التبويب، وإعادةُ رسمه إن كان مفتوحاً */
function faceRefresh() {
  if (!faceC()) return;
  if (!FACE.booted) { faceBoot(); return; }
  var btn = document.getElementById('tabBtnFace');
  if (btn) btn.style.display = faceHasUi() ? '' : 'none';
  if (FACE.view && !faceSessions().some(function (s) { return s.id === FACE.view; })) FACE.view = null;   /* الجلسةُ المعروضة حُذفت */
  if (FACE.view && FACE.sig && faceSig() !== FACE.sig) delete FACE.mov[FACE.view];   /* M252: تغيّرت الجلسة (أُكملت، عُدّلت) ⇒ ما خُصم لها يُقرأ من جديد */
  var panel = document.getElementById('tab-face');
  /* إعادةُ الرسم فقط حين يتغيّر ما يعرضه التبويب (جلساتُ الوجه · المنتجات · التفعيل) — تحديثٌ لحظي لجدول الجلسات
     لا يُعيد بناء اللوحة تحت إصبع الطبيب ولا يسحب التركيز من حقل الكمية */
  var sig = faceSig();
  if (FACE.open && panel && panel.classList.contains('active') && sig !== FACE.sig) faceRender();
}
function faceSig() {
  return (FACE.on ? '1' : '0') + '|' + faceSessions().map(function (s) { return s.id + ':' + (s.status || '') + ':' + (s.face_meta ? JSON.stringify(s.face_meta) : ''); }).join(',')
    + '|' + faceProducts().map(function (t) { return t.id + ':' + t.name + ':' + t.fill + ':' + t.face_unit + ':' + (t.face_per_unit ? 1 : 0) + ':' + t.price; }).join(',')
    + '|' + (faceWritable() ? 'w' : 'r')
    + '|' + (FACE.m246 ? faceFiles().map(function (d) { return d.id + ':' + (d.face_phase || '') + ':' + (faceDocUrl(d) ? 1 : 0); }).join(',') : '');
}

/* ═══ ج3 (M246): الرسمُ على صورة المريض · صورُ «قبل/بعد» ═══════════════════ */
function faceFiles() { return (FACE.m246 && typeof _pfFiles !== 'undefined' && Array.isArray(_pfFiles)) ? _pfFiles : []; }
function faceIsPhoto(d) { return !!(d && d.category === 'clinical_photo' && window.SyDentFiles && window.SyDentFiles.isImage(d.mime_type)); }
function faceDocById(id) { var l = faceFiles(); for (var i = 0; i < l.length; i++) if (l[i].id === id) return l[i]; return null; }
function faceDocUrl(d) { return (d && typeof _pfUrls !== 'undefined' && _pfUrls && _pfUrls[d.storage_path]) || ''; }
/* صورةُ جلسةٍ أو المسودة — موجودةٌ ولها رابط؛ وإلا المخطط (صورةٌ حُذفت لا تكسر العرض) */
function facePhotoOf(id) { var d = id ? faceDocById(id) : null; return (faceIsPhoto(d) && faceDocUrl(d)) ? d : null; }
function faceBgDoc() {
  if (FACE.view) { var s = faceSessions().filter(function (x) { return x.id === FACE.view; })[0]; return s ? facePhotoOf(s.face_photo_id) : null; }
  return facePhotoOf(FACE.photo);
}
/* ملفاتُ المريض تُحمَّل مرةً عند أول فتحٍ للتبويب إن لم تكن حُمّلت (التبويبُ نفسه لا ينتظرها) */
function faceFilesEnsure() {
  if (!FACE.m246 || FACE.filesAsked) return;
  FACE.filesAsked = true;
  if (typeof _pfLoaded !== 'undefined' && _pfLoaded) return;
  if (typeof loadPatientFiles === 'function') { try { Promise.resolve(loadPatientFiles()).then(function () { faceRefresh(); }, function () {}); } catch (e) {} }
}
function faceBgStripHtml() {
  if (!FACE.m246) return '';
  var docs = faceFiles().filter(function (d) { return faceIsPhoto(d) && faceDocUrl(d); }).slice(0, 12);
  var cur = faceBgDoc(), h = '<div class="face-bg" data-sub-write><span class="face-bg-lbl">الرسم على:</span>'
    + '<button type="button" class="face-bg-opt' + (!cur ? ' on' : '') + '" data-face-bg="" aria-pressed="' + (!cur ? 'true' : 'false') + '">المخطط</button>';
  docs.forEach(function (d) {
    var on = !!(cur && cur.id === d.id);
    h += '<button type="button" class="face-bg-opt face-bg-img' + (on ? ' on' : '') + '" data-face-bg="' + faceEsc(d.id) + '" aria-pressed="' + (on ? 'true' : 'false') + '" title="الرسم على هذه الصورة">'
      + '<img src="' + faceEsc(faceDocUrl(d)) + '" alt="صورة المريض" loading="lazy"></button>';
  });
  return h + '<button type="button" class="face-bg-opt" data-face-bg-add="1" title="رفع صورة للمريض والرسم عليها">＋ صورة</button></div>';
}
/* تغييرُ الخلفية يُبطل مواضعَ النقاط المرسومة على سابقتها ⇒ سؤالٌ ثم مسح */
async function faceBgConfirm() {
  if (!FACE.pts.some(function (p) { return p.a > 0; })) { FACE.pts = []; FACE.sel = null; return true; }
  if (!await SyDialog.confirm({ message: 'تغيير الخلفية يمسح نقاط المسودة الحالية — المتابعة؟', confirmText: 'تغيير ومسح', danger: true })) return false;
  FACE.pts = []; FACE.sel = null; return true;
}
async function faceBgPick(id) {
  if (!faceWritable() || FACE.view) return;
  var want = facePhotoOf(id) ? id : null;
  if ((want || null) === ((faceBgDoc() || {}).id || null)) return;
  if (!await faceBgConfirm()) return;
  FACE.photo = want; faceRender();
}
function faceUploadAsk(phase, sid) {
  if (window.SyDentSub && window.SyDentSub.blockReadOnly()) return;
  var inp = document.getElementById('faceFileIn'); if (!inp) return;
  FACE.up = { phase: (phase === 'before' || phase === 'after') ? phase : null, sid: sid || null };
  inp.value = ''; inp.click();
}
async function _faceFilePicked_inner(inp) {
  var files = [].slice.call((inp && inp.files) || []), ctx = FACE.up || { phase: null, sid: null };
  FACE.up = null; if (inp) inp.value = '';
  if (!files.length) return;
  if (window.SyDentSub && window.SyDentSub.blockReadOnly()) return;
  if (!window.SyDentFiles || !FACE.m246) { showToast('⚠️ رفع الصور غير متاح الآن'); return; }
  if (ctx.sid && !faceSessions().some(function (s) { return s.id === ctx.sid; })) return;   /* الجلسةُ حُذفت أثناء الاختيار */
  var usage = null; try { usage = await window.SyDentFiles.usage(); } catch (eU) {}
  var done = 0, last = null, fail = null;
  for (var i = 0; i < files.length; i++) {
    var r;
    try { r = await window.SyDentFiles.upload(patientId, files[i], { category: 'clinical_photo', usage: usage, sessionId: ctx.sid || null, facePhase: ctx.phase || null }); }
    catch (eUp) { r = { ok: false, reason: 'storage', error: eUp }; }
    if (r && r.ok) {
      done++; last = r.row || null;
      if (window.logAudit) { try { window.logAudit('patient.file_upload', { patientId: patientId, patientName: (patient && patient.name) || null,
        description: 'رفع صورة (تجميل الوجه' + (ctx.phase === 'before' ? ' — قبل' : ctx.phase === 'after' ? ' — بعد' : '') + '): ' + (files[i].name || '') }); } catch (eA) {} }
    } else { fail = r || { ok: false, reason: 'storage' }; if (fail.reason === 'quota' || fail.reason === 'offline' || fail.reason === 'read') break; }
  }
  if (done && typeof loadPatientFiles === 'function') { try { await loadPatientFiles(); } catch (eL) {} }
  if (done && !ctx.sid && last && facePhotoOf(last.id)) { FACE.pts = []; FACE.sel = null; FACE.photo = last.id; }   /* صورةُ خلفيةٍ جديدة تُختار فوراً (سُئل عن المسح قبل فتح المنتقي) */
  faceRender();
  if (fail) showToast((done ? '✓ رُفعت ' + done + ' — ' : '') + '⚠️ تعذّر رفع الصورة: ' + window.SyDentFiles.message(fail));
  else showToast(done === 1 ? '✓ رُفعت الصورة' : ('✓ رُفعت ' + done + ' صور'));
}
var faceFilePicked = (typeof ppGuarded === 'function') ? ppGuarded('faceFilePicked', _faceFilePicked_inner, 'جارٍ الرفع…') : _faceFilePicked_inner;
/* صورُ «قبل/بعد» لجلسةٍ معروضة */
function faceBaDocs(sid) {
  return faceFiles().filter(function (d) { return d.session_id === sid && (d.face_phase === 'before' || d.face_phase === 'after') && faceIsPhoto(d); });
}
function faceBaHtml(s) {
  if (!FACE.m246) return '';
  var docs = faceBaDocs(s.id), can = faceWritable(), n = { before: 0, after: 0 };
  var h = '<div class="face-ba"><div class="face-sec-title">صور الجلسة</div><div class="face-ba-grid">';
  ['before', 'after'].forEach(function (ph) {
    var list = docs.filter(function (d) { return d.face_phase === ph; }); n[ph] = list.length;
    h += '<div class="face-ba-col"><div class="face-ba-h">' + (ph === 'before' ? 'قبل' : 'بعد') + '</div><div class="face-ba-list">';
    list.forEach(function (d) {
      var u = faceDocUrl(d);
      h += '<button type="button" class="face-ba-th" data-face-doc="' + faceEsc(d.id) + '" title="عرض الصورة">' + (u ? '<img src="' + faceEsc(u) + '" alt="' + (ph === 'before' ? 'قبل' : 'بعد') + '" loading="lazy">' : '🖼') + '</button>';
    });
    if (can) h += '<button type="button" class="face-ba-add" data-sub-write data-face-ba="' + ph + '" title="إضافة صورة" aria-label="إضافة صورة">＋</button>';
    else if (!list.length) h += '<span class="face-ba-none">—</span>';
    h += '</div></div>';
  });
  h += '</div>';
  if (n.before && n.after && window.SyXrayViewer) h += '<button type="button" class="hist-btn face-ba-cmp" data-face-act="compare">↔ مقارنة قبل / بعد</button>';
  return h + '</div>';
}
function faceBaOpen(docId) {
  if (!FACE.view || !window.SyXrayViewer) return;
  var docs = faceBaDocs(FACE.view), idx = -1;
  docs.forEach(function (d, i) { if (d.id === docId) idx = i; });
  if (idx < 0) return;
  window.SyXrayViewer.open({ docs: docs, index: idx, urlFor: pfUrlFor, onSaved: (typeof pfOnViewerSaved === 'function') ? pfOnViewerSaved : undefined });
}
function faceBaCompare() {
  if (!FACE.view || !window.SyXrayViewer) return;
  var docs = faceBaDocs(FACE.view), b = docs.filter(function (d) { return d.face_phase === 'before'; })[0], a = docs.filter(function (d) { return d.face_phase === 'after'; })[0];
  if (b && a) window.SyXrayViewer.compare({ docs: [b, a], urlFor: pfUrlFor });
}
/* منطقةُ نقطةٍ حرة وجهتُها — على الصورة لا مواضعَ جاهزة، فالتسميةُ بيد الطبيب */
function faceSetZone(k) {
  var p = faceSelPoint(), C = faceC(); if (!p || p.preset || FACE.view) return;
  var Z = null; C.ZONES.forEach(function (z) { if (z.k === k) Z = z; });
  if (!Z) { p.z = C.FREE.k; p.s = C.sideOfX(p.x); }
  else { p.z = Z.k; p.s = Z.mid ? 'M' : ((p.s === 'R' || p.s === 'L') ? p.s : (C.sideOfX(p.x) === 'L' ? 'L' : 'R')); }
  faceRender();
}
function faceSetSide(s) {
  var p = faceSelPoint(), C = faceC(); if (!p || p.preset || FACE.view || (s !== 'R' && s !== 'L')) return;
  var Z = null; C.ZONES.forEach(function (z) { if (z.k === p.z) Z = z; });
  if (!Z || Z.mid) return;
  p.s = s; faceRender();
}
function faceZoneEdHtml(p) {
  if (p.preset) return '';
  var C = faceC(), Z = null, h = '<div class="face-ed-zone"><label for="faceZoneSel">المنطقة</label><select id="faceZoneSel" data-face-zone="1">'
    + '<option value="' + C.FREE.k + '" data-en="' + faceEsc(C.FREE.en) + '"' + (p.z === C.FREE.k ? ' selected' : '') + '>' + faceEsc(C.FREE.ar) + '</option>';
  C.ZONES.forEach(function (z) { if (z.k === p.z) Z = z; h += '<option value="' + z.k + '" data-en="' + faceEsc(z.en) + '"' + (p.z === z.k ? ' selected' : '') + '>' + faceEsc(z.ar) + '</option>'; });
  h += '</select>';
  if (Z && !Z.mid) {
    h += '<span class="face-st-grp face-side-grp" role="group" aria-label="الجهة">'
      + '<button type="button" class="face-st' + (p.s === 'R' ? ' on' : '') + '" data-face-side="R" aria-pressed="' + (p.s === 'R' ? 'true' : 'false') + '">يمين</button>'
      + '<button type="button" class="face-st' + (p.s === 'L' ? ' on' : '') + '" data-face-side="L" aria-pressed="' + (p.s === 'L' ? 'true' : 'false') + '">يسار</button></span>';
  }
  return h + '</div>';
}
function faceOpenTab() { FACE.open = true; faceFilesEnsure(); faceRender(); }
/* من جدول الجلسات: «💉 الوجه» يفتح التبويب على خريطة تلك الجلسة */
function faceShowSession(id) {
  FACE.view = id; FACE.sel = null; FACE.free = false;
  if (typeof switchTabByName === 'function') switchTabByName('face'); else faceOpenTab();
  faceRender();
  var b = document.getElementById('faceBody');
  if (b && b.scrollIntoView) { try { b.scrollIntoView({ behavior: 'smooth', block: 'start' }); } catch (e) {} }
}

/* ── المسودة ─────────────────────────────────────────────────────────────── */
function facePtsOf(key) { return FACE.pts.filter(function (p) { return p.k === key; }); }
function faceCorePts(list, unit) {
  var C = faceC();
  return list.filter(function (p) { return p.a > 0; }).map(function (p) { return C.makePoint(p.z, p.s, p.x, p.y, p.a, unit); });
}
function faceActiveTx() {
  var prods = faceProducts();
  if (!prods.length) { FACE.active = null; return null; }
  var t = faceTx(FACE.active);
  if (!t || t.is_active === false) { FACE.active = prods[0].id; t = prods[0]; }
  return t;
}
function faceDefaultAmount(key, unit) {
  var mine = facePtsOf(key);
  if (mine.length) return mine[mine.length - 1].a;   /* آخرُ كميةٍ كُتبت لهذا المنتج */
  return unit === 'ml' ? 0.5 : 4;
}
function faceAddPoint(z, s, x, y, preset) {
  var C = faceC(), t = faceActiveTx();
  if (!t) return;
  if (FACE.pts.length >= C.MAX_POINTS) { showToast('⚠️ بلغت النقاط الحدّ الأقصى (' + C.MAX_POINTS + ')'); return; }
  var p = { id: 'p' + (++FACE.seq), k: t.id, z: z, s: s, x: x, y: y, a: faceDefaultAmount(t.id, t.face_unit), preset: !!preset };
  FACE.pts.push(p); FACE.sel = p.id;
}
function facePresetPoint(key, z, s) {
  for (var i = 0; i < FACE.pts.length; i++) { var p = FACE.pts[i]; if (p.preset && p.k === key && p.z === z && p.s === s) return p; }
  return null;
}
function faceSelPoint() {
  for (var i = 0; i < FACE.pts.length; i++) if (FACE.pts[i].id === FACE.sel) return FACE.pts[i];
  return null;
}

/* ── الرسم ───────────────────────────────────────────────────────────────── */
function faceSvgFace() {
  /* وجهٌ أماميّ بأسلوب المجسَّم (طلبُ المالك، ديسمبر 2026): رأسٌ أبيض أملس بلا شعر، ظلالٌ رماديةٌ مموَّهة تنحته وخطوطٌ ذهبيةٌ رفيعة.
     مستقلٌّ بنفسه: ألوانُه متغيراتُ --fa-* بقيمها داخله — والوجهُ نفسُه بالفاتح والداكن (لا تُغيِّر الصفحةُ إلا --fa-drop، ظلَّه على اللوحة)؛
     الطباعةُ والبوابةُ تعملان بلا CSS البطاقة. النقاطُ بنِسَب اللوحة 300×400 كما هي — لا يتغيّر بها موضعُ أي نقطةٍ محفوظة.
     البوابةُ تنسخه حرفاً بحرف (prove-face). */
  return '<g class="face-lines">'
    + '<style>.syf-s{fill:url(#syfSkin)}.syf-d{fill:none;stroke:var(--fa-guide,#c9b28a);stroke-width:.6;opacity:.42}.syf-k{fill:none;stroke:var(--fa-ink,#8f7c64);stroke-width:.95;stroke-linecap:round;stroke-linejoin:round}.syf-k .syf-1{stroke:var(--fa-soft,#bda98b);stroke-width:.85;opacity:.9}.syf-k .syf-2{stroke:var(--fa-soft,#bda98b);stroke-width:.7;opacity:.5}.syf-k .syf-l{stroke-width:1.7}.syf-u{fill:var(--fa-pupil,#a38865)}.syf-g{fill:#fff;opacity:.9}'
    + '</style><defs><radialGradient id="syfSkin" cx="50%" cy="40%" r="66%"><stop offset="0" style="stop-color:var(--fa-skin1,#ffffff)"/><stop offset=".68" style="stop-color:var(--fa-skin2,#f6f3ef)"/><stop offset="1" style="stop-color:var(--fa-skin3,#e3ddd5)"/></radialGradient><linearGradient id="syfLipU" x1="0" y1="0" x2="0" y2="1">'
    + '<stop offset="0" stop-opacity=".1" style="stop-color:var(--fa-shade,#a79d92)"/><stop offset="1" stop-opacity=".55" style="stop-color:var(--fa-shade,#a79d92)"/></linearGradient><linearGradient id="syfLipL" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-opacity=".34" style="stop-color:var(--fa-shade,#a79d92)"/>'
    + '<stop offset=".4" stop-opacity=".04" style="stop-color:var(--fa-shade,#a79d92)"/><stop offset="1" stop-opacity=".26" style="stop-color:var(--fa-shade,#a79d92)"/></linearGradient><radialGradient id="syfIris" cx="50%" cy="50%" r="50%"><stop offset="0" style="stop-color:var(--fa-iris2,#c3b299)"/><stop offset=".3" style="stop-color:var(--fa-iris1,#efe8de)"/>'
    + '<stop offset=".8" style="stop-color:var(--fa-iris1,#efe8de)"/><stop offset="1" style="stop-color:var(--fa-iris2,#c3b299)"/></radialGradient><filter id="syfB05" filterUnits="userSpaceOnUse" x="-30" y="-30" width="360" height="480"><feGaussianBlur stdDeviation="0.5"/></filter><filter id="syfB1" filterUnits="userSpaceOnUse" x="-30" y="-30" width="360" height="480">'
    + '<feGaussianBlur stdDeviation="1"/></filter><filter id="syfB2" filterUnits="userSpaceOnUse" x="-30" y="-30" width="360" height="480"><feGaussianBlur stdDeviation="2.2"/></filter><filter id="syfB4" filterUnits="userSpaceOnUse" x="-30" y="-30" width="360" height="480"><feGaussianBlur stdDeviation="4"/></filter>'
    + '<filter id="syfB7" filterUnits="userSpaceOnUse" x="-30" y="-30" width="360" height="480"><feGaussianBlur stdDeviation="7"/></filter><filter id="syfB11" filterUnits="userSpaceOnUse" x="-30" y="-30" width="360" height="480"><feGaussianBlur stdDeviation="12"/></filter><clipPath id="syfHeadC">'
    + '<path d="M150 341C141 341 133 339 126 336C106 325 79 307 64 284C58 274 55 258 53 240C50 214 46 196 45.5 178C45 158 45 138 47 120C51 62 90 26 150 26C210 26 249 62 253 120C255 138 255 158 254.5 178C254 196 250 214 247 240C245 258 242 274 236 284C221 307 194 325 174 336C167 339 159 341 150 341Z"/></clipPath><clipPath id="syfNeckC">'
    + '<path d="M104 296C106 326 106 352 102 372C98 390 76 402 40 414L260 414C224 402 202 390 198 372C194 352 194 326 196 296Z"/></clipPath><clipPath id="syfEyeR"><path d="M86 171.2C94.5 160 119 158.4 129.5 165.4C132.3 167.4 134.2 170.2 135.6 173.4C127 180.6 103 182.4 86 171.2Z"/></clipPath><clipPath id="syfEyeL">'
    + '<path d="M214 171.2C205.5 160 181 158.4 170.5 165.4C167.7 167.4 165.8 170.2 164.4 173.4C173 180.6 197 182.4 214 171.2Z"/></clipPath></defs>'
    + '<path d="M150 341C141 341 133 339 126 336C106 325 79 307 64 284C58 274 55 258 53 240C50 214 46 196 45.5 178C45 158 45 138 47 120C51 62 90 26 150 26C210 26 249 62 253 120C255 138 255 158 254.5 178C254 196 250 214 247 240C245 258 242 274 236 284C221 307 194 325 174 336C167 339 159 341 150 341Z" transform="translate(0 5)" opacity=".28" filter="url(#syfB7)" style="fill:var(--fa-drop,#a79d92)"/>'
    + '<path class="syf-s" d="M104 296C106 326 106 352 102 372C98 390 76 402 40 414L260 414C224 402 202 390 198 372C194 352 194 326 196 296Z"/><g clip-path="url(#syfNeckC)">'
    + '<path d="M150 341C141 341 133 339 126 336C106 325 79 307 64 284C58 274 55 258 53 240C50 214 46 196 45.5 178C45 158 45 138 47 120C51 62 90 26 150 26C210 26 249 62 253 120C255 138 255 158 254.5 178C254 196 250 214 247 240C245 258 242 274 236 284C221 307 194 325 174 336C167 339 159 341 150 341Z" transform="translate(0 14)" opacity=".6" filter="url(#syfB7)" style="fill:var(--fa-shade,#a79d92)"/>'
    + '<path d="M104 296C106 326 106 352 102 372C98 390 76 402 40 414L260 414C224 402 202 390 198 372C194 352 194 326 196 296Z" fill="none" stroke-width="22" opacity=".45" filter="url(#syfB7)" style="stroke:var(--fa-shade,#a79d92)"/><path d="M120 348C130 366 139 384 144 408" fill="none" stroke-width="5" opacity=".25" filter="url(#syfB4)" style="stroke:var(--fa-shade,#a79d92)"/>'
    + '<path d="M180 348C170 366 161 384 156 408" fill="none" stroke-width="5" opacity=".25" filter="url(#syfB4)" style="stroke:var(--fa-shade,#a79d92)"/></g><path class="syf-s" d="M48 157C38 147 28.5 158 29.5 176C30.5 196 36 216 44 230C47 235 51 238 55 237Z"/>'
    + '<path d="M48 168C40 165 37 178 39 191C41 204 45 213 51 218" fill="none" stroke-width="8" opacity=".45" filter="url(#syfB2)" style="stroke:var(--fa-shade,#a79d92)"/><path class="syf-s" d="M252 157C262 147 271.5 158 270.5 176C269.5 196 264 216 256 230C253 235 249 238 245 237Z"/>'
    + '<path d="M252 168C260 165 263 178 261 191C259 204 255 213 249 218" fill="none" stroke-width="8" opacity=".45" filter="url(#syfB2)" style="stroke:var(--fa-shade,#a79d92)"/>'
    + '<path class="syf-s" d="M150 341C141 341 133 339 126 336C106 325 79 307 64 284C58 274 55 258 53 240C50 214 46 196 45.5 178C45 158 45 138 47 120C51 62 90 26 150 26C210 26 249 62 253 120C255 138 255 158 254.5 178C254 196 250 214 247 240C245 258 242 274 236 284C221 307 194 325 174 336C167 339 159 341 150 341Z"/><g clip-path="url(#syfHeadC)">'
    + '<path d="M150 341C141 341 133 339 126 336C106 325 79 307 64 284C58 274 55 258 53 240C50 214 46 196 45.5 178C45 158 45 138 47 120C51 62 90 26 150 26C210 26 249 62 253 120C255 138 255 158 254.5 178C254 196 250 214 247 240C245 258 242 274 236 284C221 307 194 325 174 336C167 339 159 341 150 341Z" fill="none" stroke-width="38" opacity=".55" filter="url(#syfB11)" style="stroke:var(--fa-shade,#a79d92)"/>'
    + '<ellipse cx="56" cy="150" rx="12" ry="34" opacity=".28" filter="url(#syfB7)" style="fill:var(--fa-shade,#a79d92)"/><ellipse cx="82" cy="256" rx="14" ry="34" transform="rotate(20 82 256)" opacity=".34" filter="url(#syfB11)" style="fill:var(--fa-shade,#a79d92)"/><ellipse cx="124" cy="160" rx="16" ry="10" opacity=".55" filter="url(#syfB4)" style="fill:var(--fa-shade,#a79d92)"/>'
    + '<ellipse cx="109" cy="161" rx="27" ry="9" opacity=".3" filter="url(#syfB4)" style="fill:var(--fa-shade,#a79d92)"/><ellipse cx="110" cy="186" rx="22" ry="5" opacity=".16" filter="url(#syfB4)" style="fill:var(--fa-shade,#a79d92)"/>'
    + '<path d="M138.5 154C139.5 178 137.5 202 132 222C129.5 230 129.5 236 132 240" fill="none" stroke-width="8" opacity=".5" filter="url(#syfB4)" style="stroke:var(--fa-shade,#a79d92)"/><ellipse cx="128.5" cy="236" rx="5" ry="8" opacity=".45" filter="url(#syfB2)" style="fill:var(--fa-shade,#a79d92)"/>'
    + '<path d="M128.5 238C120 251 115.5 266 117 281" fill="none" stroke-width="5" opacity=".22" filter="url(#syfB4)" style="stroke:var(--fa-shade,#a79d92)"/><ellipse cx="115" cy="280.5" rx="4" ry="3" opacity=".4" filter="url(#syfB2)" style="fill:var(--fa-shade,#a79d92)"/>'
    + '<ellipse cx="244" cy="150" rx="12" ry="34" opacity=".28" filter="url(#syfB7)" style="fill:var(--fa-shade,#a79d92)"/><ellipse cx="218" cy="256" rx="14" ry="34" transform="rotate(-20 218 256)" opacity=".34" filter="url(#syfB11)" style="fill:var(--fa-shade,#a79d92)"/>'
    + '<ellipse cx="176" cy="160" rx="16" ry="10" opacity=".55" filter="url(#syfB4)" style="fill:var(--fa-shade,#a79d92)"/><ellipse cx="191" cy="161" rx="27" ry="9" opacity=".3" filter="url(#syfB4)" style="fill:var(--fa-shade,#a79d92)"/><ellipse cx="190" cy="186" rx="22" ry="5" opacity=".16" filter="url(#syfB4)" style="fill:var(--fa-shade,#a79d92)"/>'
    + '<path d="M161.5 154C160.5 178 162.5 202 168 222C170.5 230 170.5 236 168 240" fill="none" stroke-width="8" opacity=".5" filter="url(#syfB4)" style="stroke:var(--fa-shade,#a79d92)"/><ellipse cx="171.5" cy="236" rx="5" ry="8" opacity=".45" filter="url(#syfB2)" style="fill:var(--fa-shade,#a79d92)"/>'
    + '<path d="M171.5 238C180 251 184.5 266 183 281" fill="none" stroke-width="5" opacity=".22" filter="url(#syfB4)" style="stroke:var(--fa-shade,#a79d92)"/><ellipse cx="185" cy="280.5" rx="4" ry="3" opacity=".4" filter="url(#syfB2)" style="fill:var(--fa-shade,#a79d92)"/>'
    + '<path d="M56 224C74 238 96 245 118 240" fill="none" stroke-width="11" opacity=".16" filter="url(#syfB7)" style="stroke:var(--fa-shade,#a79d92)"/><path d="M88.5 164.6C98 152.6 121 151.6 132.5 160.6" fill="none" stroke-width="3.5" opacity=".45" filter="url(#syfB1)" style="stroke:var(--fa-shade,#a79d92)"/>'
    + '<path d="M92 175.5C102 184 124 183.5 134 176" fill="none" stroke-width="3" opacity=".3" filter="url(#syfB1)" style="stroke:var(--fa-shade,#a79d92)"/><path d="M244 224C226 238 204 245 182 240" fill="none" stroke-width="11" opacity=".16" filter="url(#syfB7)" style="stroke:var(--fa-shade,#a79d92)"/>'
    + '<path d="M211.5 164.6C202 152.6 179 151.6 167.5 160.6" fill="none" stroke-width="3.5" opacity=".45" filter="url(#syfB1)" style="stroke:var(--fa-shade,#a79d92)"/><path d="M208 175.5C198 184 176 183.5 166 176" fill="none" stroke-width="3" opacity=".3" filter="url(#syfB1)" style="stroke:var(--fa-shade,#a79d92)"/>'
    + '<ellipse cx="150" cy="250.5" rx="15" ry="4.5" opacity=".55" filter="url(#syfB2)" style="fill:var(--fa-shade,#a79d92)"/><path d="M146 252C145.5 257 145 262 145 266L155 266C155 262 154.5 257 154 252Z" opacity=".25" filter="url(#syfB2)" style="fill:var(--fa-shade,#a79d92)"/>'
    + '<ellipse cx="150" cy="303.5" rx="19" ry="6" opacity=".55" filter="url(#syfB4)" style="fill:var(--fa-shade,#a79d92)"/><ellipse cx="150" cy="345" rx="34" ry="9" opacity=".3" filter="url(#syfB4)" style="fill:var(--fa-shade,#a79d92)"/><g style="fill:var(--fa-hi,#ffffff);opacity:var(--fa-hi-a,.9)"><ellipse cx="150" cy="90" rx="52" ry="30" filter="url(#syfB11)"/>'
    + '<ellipse cx="150" cy="196" rx="4.5" ry="32" filter="url(#syfB2)"/><ellipse cx="150" cy="231" rx="7.5" ry="5.5" filter="url(#syfB2)"/><ellipse cx="86" cy="206" rx="24" ry="11" transform="rotate(-12 86 206)" opacity=".7" filter="url(#syfB7)"/><ellipse cx="214" cy="206" rx="24" ry="11" transform="rotate(12 214 206)" opacity=".7" filter="url(#syfB7)"/>'
    + '<ellipse cx="104" cy="127" rx="26" ry="6" transform="rotate(-6 104 127)" opacity=".6" filter="url(#syfB4)"/><path d="M93 165C102 157 120 156.6 129 162.6" fill="none" stroke-width="3.2" opacity=".85" filter="url(#syfB1)" style="stroke:var(--fa-hi,#ffffff)"/><ellipse cx="196" cy="127" rx="26" ry="6" transform="rotate(6 196 127)" opacity=".6" filter="url(#syfB4)"/>'
    + '<path d="M207 165C198 157 180 156.6 171 162.6" fill="none" stroke-width="3.2" opacity=".85" filter="url(#syfB1)" style="stroke:var(--fa-hi,#ffffff)"/><ellipse cx="150" cy="325" rx="17" ry="10" opacity=".8" filter="url(#syfB7)"/><ellipse cx="150" cy="263.5" rx="8" ry="2.2" opacity=".8" filter="url(#syfB1)"/></g></g><g class="syf-d"><path d="M72 80C100 21 200 21 228 80"/>'
    + '<path d="M150 27L150 132"/><path d="M150 343L150 412"/><ellipse cx="150" cy="323" rx="23" ry="16"/><path d="M50 206C66 220 88 226 110 220"/><path d="M129 238C120 251 116 266 117.5 280"/><path d="M70 262C84 292 108 316 136 331"/><path d="M250 206C234 220 212 226 190 220"/><path d="M171 238C180 251 184 266 182.5 280"/><path d="M230 262C216 292 192 316 164 331"/></g>'
    + '<g class="syf-k"><path d="M150 341C141 341 133 339 126 336C106 325 79 307 64 284C58 274 55 258 53 240C50 214 46 196 45.5 178C45 158 45 138 47 120C51 62 90 26 150 26C210 26 249 62 253 120C255 138 255 158 254.5 178C254 196 250 214 247 240C245 258 242 274 236 284C221 307 194 325 174 336C167 339 159 341 150 341Z"/>'
    + '<path d="M48 157C38 147 28.5 158 29.5 176C30.5 196 36 216 44 230C47 235 51 238 55 237"/><path class="syf-1" d="M46 167C39 165 36.5 178 38.5 191C40.5 203 44 211 49.5 215.5"/><path class="syf-2" d="M45.5 178C42 185 43 197 48 204"/><path class="syf-2" d="M110 322C120 352 135 388 146 411"/><path d="M104 310C106 332 106 354 102 372C98 390 76 402 40 414"/>'
    + '<path d="M252 157C262 147 271.5 158 270.5 176C269.5 196 264 216 256 230C253 235 249 238 245 237"/><path class="syf-1" d="M254 167C261 165 263.5 178 261.5 191C259.5 203 256 211 250.5 215.5"/><path class="syf-2" d="M254.5 178C258 185 257 197 252 204"/><path class="syf-2" d="M190 322C180 352 165 388 154 411"/><path d="M196 310C194 332 194 354 198 372C202 390 224 402 260 414"/></g>'
    + '<path d="M136.5 147.5C128 141 112 135 98 134C90 133.6 82.5 137 76 143.2C84 139.8 92 138.8 99 139.4C112 140.8 126 146.2 135.6 152.2C137.4 151 137.8 149 136.5 147.5Z" opacity=".4" filter="url(#syfB05)" style="fill:var(--fa-shade,#a79d92)"/><g class="syf-k">'
    + '<path class="syf-1" d="M136.5 147.5C128 141 112 135 98 134C90 133.6 82.5 137 76 143.2C84 139.8 92 138.8 99 139.4C112 140.8 126 146.2 135.6 152.2C137.4 151 137.8 149 136.5 147.5Z"/></g>'
    + '<path d="M163.5 147.5C172 141 188 135 202 134C210 133.6 217.5 137 224 143.2C216 139.8 208 138.8 201 139.4C188 140.8 174 146.2 164.4 152.2C162.6 151 162.2 149 163.5 147.5Z" opacity=".4" filter="url(#syfB05)" style="fill:var(--fa-shade,#a79d92)"/><g class="syf-k">'
    + '<path class="syf-1" d="M163.5 147.5C172 141 188 135 202 134C210 133.6 217.5 137 224 143.2C216 139.8 208 138.8 201 139.4C188 140.8 174 146.2 164.4 152.2C162.6 151 162.2 149 163.5 147.5Z"/></g><path d="M86 171.2C94.5 160 119 158.4 129.5 165.4C132.3 167.4 134.2 170.2 135.6 173.4C127 180.6 103 182.4 86 171.2Z" style="fill:var(--fa-eye-w,#ffffff)"/><g clip-path="url(#syfEyeR)">'
    + '<circle cx="111" cy="170.3" r="10" fill="url(#syfIris)" stroke-width=".9" style="stroke:var(--fa-iris2,#c3b299)"/><circle cx="111" cy="170.3" r="6.2" fill="none" stroke-width=".6" opacity=".8" style="stroke:var(--fa-iris2,#c3b299)"/><circle class="syf-u" cx="111" cy="170.3" r="3.3"/>'
    + '<path d="M86 171.2C94.5 160 119 158.4 129.5 165.4C132.3 167.4 134.2 170.2 135.6 173.4" fill="none" stroke-width="7" opacity=".7" filter="url(#syfB1)" style="stroke:var(--fa-shade,#a79d92)"/><circle class="syf-g" cx="113.8" cy="167.2" r="1.6"/><circle class="syf-g" cx="108" cy="173.6" r=".8" opacity=".7"/></g><g class="syf-k">'
    + '<path class="syf-l" d="M84 169.8C84.8 170.6 85.4 171 86 171.2C94.5 160 119 158.4 129.5 165.4C132.3 167.4 134.2 170.2 135.6 173.4"/><path class="syf-1" d="M88 173.2C100 181.6 125 181 135.6 173.4"/><path class="syf-1" d="M88.5 164.6C98 152.6 121 151.6 132.5 160.6"/></g>'
    + '<path d="M214 171.2C205.5 160 181 158.4 170.5 165.4C167.7 167.4 165.8 170.2 164.4 173.4C173 180.6 197 182.4 214 171.2Z" style="fill:var(--fa-eye-w,#ffffff)"/><g clip-path="url(#syfEyeL)"><circle cx="189" cy="170.3" r="10" fill="url(#syfIris)" stroke-width=".9" style="stroke:var(--fa-iris2,#c3b299)"/>'
    + '<circle cx="189" cy="170.3" r="6.2" fill="none" stroke-width=".6" opacity=".8" style="stroke:var(--fa-iris2,#c3b299)"/><circle class="syf-u" cx="189" cy="170.3" r="3.3"/><path d="M214 171.2C205.5 160 181 158.4 170.5 165.4C167.7 167.4 165.8 170.2 164.4 173.4" fill="none" stroke-width="7" opacity=".7" filter="url(#syfB1)" style="stroke:var(--fa-shade,#a79d92)"/>'
    + '<circle class="syf-g" cx="191.8" cy="167.2" r="1.6"/><circle class="syf-g" cx="186" cy="173.6" r=".8" opacity=".7"/></g><g class="syf-k"><path class="syf-l" d="M216 169.8C215.2 170.6 214.6 171 214 171.2C205.5 160 181 158.4 170.5 165.4C167.7 167.4 165.8 170.2 164.4 173.4"/><path class="syf-1" d="M212 173.2C200 181.6 175 181 164.4 173.4"/>'
    + '<path class="syf-1" d="M211.5 164.6C202 152.6 179 151.6 167.5 160.6"/></g><g class="syf-k"><path class="syf-1" d="M132.6 226.5C126 230 126 241.6 134.6 243.4"/><path class="syf-2" d="M141.5 160C141.5 182 139 204 134 220"/><path class="syf-1" d="M167.4 226.5C174 230 174 241.6 165.4 243.4"/><path class="syf-2" d="M158.5 160C158.5 182 161 204 166 220"/>'
    + '<path d="M134.6 243.4C138 247.2 143.2 248.4 146.6 246.6C148.6 248.4 151.4 248.4 153.4 246.6C156.8 248.4 162 247.2 165.4 243.4"/><path class="syf-2" d="M143 231C146.5 235.2 153.5 235.2 157 231"/></g><path d="M137.2 242.6C140 238.6 146 239.6 146.4 243.6C143.4 245.8 139.6 245.6 137.2 242.6Z" opacity=".85" style="fill:var(--fa-shade,#a79d92)"/>'
    + '<path d="M162.8 242.6C160 238.6 154 239.6 153.6 243.6C156.6 245.8 160.4 245.6 162.8 242.6Z" opacity=".85" style="fill:var(--fa-shade,#a79d92)"/><path d="M118 279.6C126.5 272.6 136.5 264.8 144.2 265.6C147 265.9 149 267.8 150 269C151 267.8 153 265.9 155.8 265.6C163.5 264.8 173.5 272.6 182 279.6C171 280 160 277.2 150 278.6C140 277.2 129 280 118 279.6Z" fill="url(#syfLipU)"/>'
    + '<path d="M118 279.6C129 280 140 277.2 150 278.6C160 277.2 171 280 182 279.6C176 290.5 164.5 295.6 150 295.6C135.5 295.6 124 290.5 118 279.6Z" fill="url(#syfLipL)"/><g style="opacity:var(--fa-hi-a,.9)"><ellipse cx="150" cy="286.5" rx="13" ry="3.4" opacity=".9" filter="url(#syfB2)" style="fill:var(--fa-hi,#ffffff)"/></g><g class="syf-k">'
    + '<path class="syf-1" d="M118 279.6C126.5 272.6 136.5 264.8 144.2 265.6C147 265.9 149 267.8 150 269C151 267.8 153 265.9 155.8 265.6C163.5 264.8 173.5 272.6 182 279.6"/><path d="M116.5 280C129 280.2 140 277.2 150 278.6C160 277.2 171 280.2 183.5 280"/><path class="syf-1" d="M124 286.5C131 293.6 140 295.6 150 295.6C160 295.6 169 293.6 176 286.5"/></g>'
    + '</g>';
}
function faceVx(x) { return Math.round(x * FACE_VB_W) / 100; }
function faceVy(y) { return Math.round(y * FACE_VB_H) / 100; }
/* النقاطُ المعروضة: المسودةُ أو نقاطُ الجلسة المعروضة — كلٌّ بلون منتجه */
function faceShownPoints() {
  if (FACE.view) {
    var s = faceSessions().filter(function (x) { return x.id === FACE.view; })[0];
    if (!s) return [];
    var t = getTreatment(s.treatment_key) || null, fill = t ? faceHex(t.fill) : 'var(--blue)', stroke = t ? faceHex(t.stroke) : 'var(--blue)';
    var pl = (s.status === 'planned');
    return s.face_points.map(function (p, i) { return { id: 'v' + i, z: p.z, s: p.s, x: p.x, y: p.y, a: p.a, u: p.u, fill: fill, stroke: stroke, planned: pl }; });
  }
  return FACE.pts.map(function (p) {
    var t = faceTx(p.k);
    return { id: p.id, z: p.z, s: p.s, x: p.x, y: p.y, a: p.a, u: t ? t.face_unit : '', fill: t ? faceHex(t.fill) : 'var(--blue)', stroke: t ? faceHex(t.stroke) : 'var(--blue)', k: p.k };
  });
}
function faceSvg() {
  var C = faceC(), viewing = !!FACE.view, canEdit = !viewing && faceWritable() && !!faceActiveTx();
  var shown = faceShownPoints(), h = '', bg = faceBgDoc();
  h += '<svg class="face-svg' + ((FACE.free || bg) && canEdit ? ' face-free' : '') + (bg ? ' face-on-photo' : '') + '" id="faceSvg" viewBox="0 0 ' + FACE_VB_W + ' ' + FACE_VB_H + '" role="img" aria-label="خريطة الوجه" style="direction:ltr;">';
  h += '<rect class="face-plate" x="0" y="0" width="' + FACE_VB_W + '" height="' + FACE_VB_H + '" fill="transparent"/>';
  /* ج3: على صورة المريض لا مخططَ ولا مواضعَ جاهزة — الصورةُ تملأ اللوحة بنسبتها، والنقاطُ بنِسَب اللوحة نفسها */
  if (bg) facePreload(faceDocUrl(bg));
  if (bg) h += '<image class="face-photo" href="' + faceEsc(faceDocUrl(bg)) + '" x="0" y="0" width="' + FACE_VB_W + '" height="' + FACE_VB_H + '" preserveAspectRatio="xMidYMid meet"/>';
  h += '<text class="face-side" x="8" y="14" text-anchor="start" data-en="Patient\'s right">يمين المريض</text>';
  h += '<text class="face-side" x="' + (FACE_VB_W - 8) + '" y="14" text-anchor="end" data-en="Patient\'s left">يسار المريض</text>';
  if (!bg) h += faceSvgFace();
  /* المواضعُ الجاهزة — حلقةٌ ذهبية بمركز، ومنطقةُ لمسٍ أوسع منها. لا أسماءَ على الرسم: الاسمُ فقاعةٌ عند المرور أو اللمس
     (faceBub) — نصُّها بالسمات data-face-name/data-face-name-en، ويقرؤه قارئُ الشاشة من aria-label */
  if (canEdit && !bg) {
    C.presets().forEach(function (p) {
      var la = C.zoneLabel(p.z, p.s, false), le = C.zoneLabel(p.z, p.s, true);
      h += '<g class="face-preset" data-face-preset="' + p.z + '|' + p.s + '" data-zs="' + p.z + '|' + p.s + '" data-face-name="' + faceEsc(la) + '" data-face-name-en="' + faceEsc(le) + '" aria-label="' + faceEsc(FACE_EN() ? le : la) + '" tabindex="0" role="button">'
        + '<circle class="face-hit" cx="' + faceVx(p.x) + '" cy="' + faceVy(p.y) + '" r="12" fill="transparent"/>'
        + '<circle class="face-ring" cx="' + faceVx(p.x) + '" cy="' + faceVy(p.y) + '" r="5.5"/>'
        + '<circle class="face-ring-c" cx="' + faceVx(p.x) + '" cy="' + faceVy(p.y) + '" r="2"/></g>';
    });
  }
  /* النقاط — المتراكبةُ على الموضع نفسه تُزاح أفقياً لتُرى كلُّها؛ كميتُها في فقاعة الاسم وفي المجاميع لا فوقها */
  var stack = {};
  shown.forEach(function (p) {
    var key = p.x + '|' + p.y, n = stack[key] || 0; stack[key] = n + 1;
    var cx = faceVx(p.x) + n * 11, cy = faceVy(p.y), U = C.UNITS[p.u];
    var amt = C.fmtAmount(p.a) + (U ? ' ' + U.ar : ''), amtEn = C.fmtAmount(p.a) + (U ? ' ' + U.en : '');
    var la = C.zoneLabel(p.z, p.s, false) + (p.a > 0 ? ' · ' + amt : ''), le = C.zoneLabel(p.z, p.s, true) + (p.a > 0 ? ' · ' + amtEn : '');
    h += '<g class="face-pt' + (p.id === FACE.sel ? ' face-pt-sel' : '') + (p.planned ? ' face-pt-planned' : '') + '" data-face-pt="' + p.id + '" data-zs="' + faceEsc(p.z + '|' + p.s) + '" data-face-name="' + faceEsc(la) + '" data-face-name-en="' + faceEsc(le) + '" aria-label="' + faceEsc(FACE_EN() ? le : la) + '"' + (viewing ? '' : ' tabindex="0" role="button"') + '>'
      + '<circle class="face-hit" cx="' + cx + '" cy="' + cy + '" r="12" fill="transparent"/>'
      + '<circle class="face-halo" cx="' + cx + '" cy="' + cy + '" r="11" style="fill:' + p.fill + ';"/>'
      + '<circle class="face-dot-c" cx="' + cx + '" cy="' + cy + '" r="6.5" style="fill:' + p.fill + ';stroke:' + p.stroke + ';"/></g>';
  });
  h += '</svg>';
  return h;
}
function FACE_EN() { return !!(window.SyI18n && window.SyI18n.lang === 'en'); }
/* فقاعةُ الاسم: فوق النقطة داخل اللوحة. بالفأرة تتبع المرور، وباللمس تظهر لحظةً بعد النقرة ثم تختفي.
   نصٌّ عاديّ (textContent) — لا HTML من الأسماء أبداً */
var FACE_BUB = { t: 0, touch: false, zs: null };
function faceBubEl() {
  var cv = document.getElementById('faceCanvas'); if (!cv) return null;
  var b = document.getElementById('faceBub');
  if (!b || b.parentNode !== cv) {
    b = document.createElement('div'); b.id = 'faceBub'; b.className = 'face-bub'; b.setAttribute('role', 'tooltip');
    b.setAttribute('data-i18n-skip', ''); b.hidden = true; cv.appendChild(b);
  }
  return b;
}
function faceBubShow(g, auto) {
  var b = faceBubEl(), cv = document.getElementById('faceCanvas'); if (!b || !g || !cv) return;
  var en = FACE_EN(), txt = g.getAttribute(en ? 'data-face-name-en' : 'data-face-name') || g.getAttribute('data-face-name') || '';
  if (!txt) { faceBubHide(); return; }
  b.textContent = txt; b.hidden = false;
  var dot = g.querySelector('.face-dot-c, .face-ring') || g, r = dot.getBoundingClientRect(), box = cv.getBoundingClientRect();
  var x = r.left + r.width / 2 - box.left, y = r.top - box.top;
  b.style.left = Math.max(4, Math.min(box.width - b.offsetWidth - 4, x - b.offsetWidth / 2)) + 'px';
  b.style.top = (y - b.offsetHeight - 6 >= 2 ? y - b.offsetHeight - 6 : r.bottom - box.top + 6) + 'px';
  clearTimeout(FACE_BUB.t); if (auto) FACE_BUB.t = setTimeout(faceBubHide, 1600);
}
function faceBubHide() { clearTimeout(FACE_BUB.t); var b = document.getElementById('faceBub'); if (b) b.hidden = true; }
function faceBubTarget(t) { var g = t && t.closest ? t.closest('[data-face-name]') : null; return (g && g.closest('#faceSvg')) ? g : null; }
function faceBubOver(ev) { if (ev.pointerType === 'touch') return; var g = faceBubTarget(ev.target); if (g) faceBubShow(g, false); }
function faceBubOut(ev) { if (ev.pointerType === 'touch') return; var g = faceBubTarget(ev.target); if (g && !g.contains(ev.relatedTarget)) faceBubHide(); }
function faceBubDown(ev) { var g = faceBubTarget(ev.target); FACE_BUB.touch = ev.pointerType !== 'mouse'; FACE_BUB.zs = g ? g.getAttribute('data-zs') : null; }
/* بعد نقرة اللوحة (أُعيد الرسم): الفقاعةُ على ما صار في الموضع نفسه — النقطةُ التي أُضيفت أو اختيرت */
function faceBubAfterClick() {
  var zs = FACE_BUB.zs; FACE_BUB.zs = null;
  if (!zs) return;
  var svg = document.getElementById('faceSvg'); if (!svg) return;
  var g = null;
  [].slice.call(svg.querySelectorAll('[data-zs]')).forEach(function (x) { if (!g && x.getAttribute('data-zs') === zs && x.classList.contains('face-pt-sel')) g = x; });
  if (!g) [].slice.call(svg.querySelectorAll('[data-zs]')).forEach(function (x) { if (!g && x.getAttribute('data-zs') === zs) g = x; });
  if (g) faceBubShow(g, FACE_BUB.touch);
}
function faceBubFocus(ev) { var g = faceBubTarget(ev.target); if (g) faceBubShow(g, false); }
function faceBubBlur(ev) { if (faceBubTarget(ev.target)) faceBubHide(); }
function faceTotalsHtml(groups) {
  /* groups: [{name, fill, unit, pts}] */
  var C = faceC(), h = '';
  groups.forEach(function (g) {
    if (!g.pts.length) return;
    h += '<div class="face-tot"><div class="face-tot-head"><span class="face-dot" style="background:' + g.fill + ';"></span>'
      + '<b data-i18n-skip>' + faceEsc(g.name) + '</b><span class="face-tot-sum"><bdi dir="ltr">' + C.fmtAmount(C.total(g.pts)) + '</bdi> ' + faceUnitHtml(g.unit) + '</span></div>';
    C.byZone(g.pts).forEach(function (z) {
      h += '<div class="face-tot-row"><span>' + faceZoneHtml(z.z, z.s) + (z.n > 1 ? ' <span class="face-tot-n" dir="ltr">×' + z.n + '</span>' : '') + '</span>'
        + '<bdi dir="ltr">' + C.fmtAmount(z.a) + '</bdi></div>';
    });
    h += '</div>';
  });
  return h;
}
function faceDraftGroups() {
  return faceProducts().map(function (t) {
    return { name: t.name, fill: faceHex(t.fill), unit: t.face_unit, pts: faceCorePts(facePtsOf(t.id), t.face_unit) };
  });
}
function faceChipsHtml() {
  var C = faceC(), act = faceActiveTx(), h = '<div class="face-prods" role="group" aria-label="المنتج">';
  faceProducts().forEach(function (t) {
    var tot = C.total(facePtsOf(t.id)), on = !!act && act.id === t.id;
    h += '<button type="button" class="face-prod' + (on ? ' on' : '') + '" data-face-prod="' + faceEsc(t.id) + '" aria-pressed="' + (on ? 'true' : 'false') + '">'
      + '<span class="face-dot" style="background:' + faceHex(t.fill) + ';"></span><span data-i18n-skip>' + faceEsc(t.name) + '</span>'
      + (tot > 0 ? ' <span class="face-prod-tot"><bdi dir="ltr">' + C.fmtAmount(tot) + '</bdi> ' + faceUnitHtml(t.face_unit) + '</span>' : '')
      + '</button>';
  });
  return h + '</div>';
}
function faceEditorHtml() {
  var p = faceSelPoint(); if (!p || FACE.view) return '';
  var C = faceC(), t = faceTx(p.k); if (!t) return '';
  var U = C.UNITS[t.face_unit], h = '<div class="face-ed" id="faceEd">';
  h += '<div class="face-ed-title"><span class="face-dot" style="background:' + faceHex(t.fill) + ';"></span><b>' + faceZoneHtml(p.z, p.s) + '</b>'
    + '<span class="face-ed-prod" data-i18n-skip>' + faceEsc(t.name) + '</span></div>';
  h += faceZoneEdHtml(p);
  h += '<div class="face-ed-row"><button type="button" class="face-step" data-face-step="-1" aria-label="إنقاص الكمية">−</button>'
    + '<input type="number" id="faceAmt" class="face-amt-in" inputmode="decimal" min="0" max="' + U.max + '" step="' + U.step + '" value="' + C.fmtAmount(p.a) + '" aria-label="الكمية">'
    + '<span class="face-unit">' + faceUnitHtml(t.face_unit) + '</span>'
    + '<button type="button" class="face-step" data-face-step="1" aria-label="زيادة الكمية">＋</button></div>';
  h += '<div class="face-quick">';
  U.quick.forEach(function (q) { h += '<button type="button" class="face-q" data-face-q="' + q + '"><bdi dir="ltr">' + q + '</bdi></button>'; });
  h += '</div>';
  h += '<div class="face-ed-acts"><button type="button" class="hist-btn exit" data-face-act="del">حذف النقطة</button>'
    + '<button type="button" class="hist-btn face-done" data-face-act="done">تم</button></div></div>';
  return h;
}
function faceHistoryHtml() {
  var C = faceC(), list = faceSessions(), h = '';
  if (!list.length) return '';
  h += '<div class="face-hist"><div class="face-sec-title">الجلسات السابقة</div>';
  var canRep = FACE.on && faceWritable();   /* «تكرار» يفتح مسودة — لا معنى له والميزةُ مطفأة أو الحسابُ للقراءة */
  list.forEach(function (s) {
    var t = getTreatment(s.treatment_key), unit = (s.face_points[0] && s.face_points[0].u) || 'u';
    var planned = (s.status === 'planned');
    h += '<div class="face-hist-row' + (FACE.view === s.id ? ' on' : '') + '">'
      + '<div class="face-hist-main"><span class="sess-type cbadge" style="--bc:' + (t ? faceHex(t.fill) : 'var(--blue)') + ';" data-i18n-skip>' + faceEsc(s.type || '—') + '</span>'
      + '<span class="face-hist-date">' + ((window.SyDT && SyDT.cellRec) ? SyDT.cellRec(s.date, s.created_at) : faceEsc(typeof fmtD === 'function' ? fmtD(s.date) : s.date)) + '</span>'
      + '<span class="face-hist-sum"><bdi dir="ltr">' + C.fmtAmount(C.total(s.face_points)) + '</bdi> ' + faceUnitHtml(unit) + '</span>'
      + (planned ? '<span class="sess-chip cbadge tone tone-yellow">مخطّط</span>' : '')
      + '</div>'
      + '<div class="sy-acts"><button type="button" class="sy-act" data-face-view="' + s.id + '">👁<span class="sy-act-lbl"> عرض</span></button>'
      + (canRep ? '<button type="button" class="sy-act" data-sub-write data-face-rep="' + s.id + '" title="نسخ نقاط هذه الجلسة إلى جلسة جديدة">🔁<span class="sy-act-lbl"> تكرار</span></button>' : '')
      + '<button type="button" class="sy-act sy-act-danger" data-sub-write data-face-del="' + s.id + '" title="حذف الجلسة">🗑️<span class="sy-act-lbl"> حذف</span></button></div>'
      + '</div>';
  });
  return h + '</div>';
}
function faceRender() {
  var body = document.getElementById('faceBody'), C = faceC();
  if (!body || !C) return;
  if (FACE.view && !faceSessions().some(function (x) { return x.id === FACE.view; })) FACE.view = null;   /* الجلسةُ المعروضة لم تعد موجودة */
  var prods = faceProducts(), viewing = !!FACE.view, writable = faceWritable(), h = '';
  FACE.pts = FACE.pts.filter(function (p) { return prods.some(function (t) { return t.id === p.k; }); });   /* منتجٌ عُطّل أو حُذف أثناء التسجيل: نقاطُه لا تبقى معلّقةً بلا صاحب */
  if (FACE.sel && !faceSelPoint()) FACE.sel = null;
  faceActiveTx();
  if (viewing) {
    var s = faceSessions().filter(function (x) { return x.id === FACE.view; })[0];
    var unit = (s.face_points[0] && s.face_points[0].u) || 'u';
    h += '<div class="face-banner"><span>👁 <span>عرض جلسة</span> <b data-i18n-skip>' + faceEsc(s.type || '') + '</b> — <bdi dir="ltr">' + faceEsc(typeof fmtDNum === 'function' ? fmtDNum(s.date) : s.date) + '</bdi> · '
      + '<bdi dir="ltr">' + C.fmtAmount(C.total(s.face_points)) + '</bdi> ' + faceUnitHtml(unit) + '</span>'
      + (s.status === 'planned' ? ' <span class="sess-chip cbadge tone tone-yellow">مخطّط</span>' : '')
      + '<span class="face-banner-acts"><button type="button" class="hist-btn" data-face-act="print">🖨 طباعة</button>'
      + '<button type="button" class="hist-btn" data-face-act="unview">رجوع للتسجيل</button></span></div>';
  } else if (!FACE.on) {
    h += '<div class="face-note">تجميل الوجه غير مفعّل لهذه العيادة — تُعرض الجلسات السابقة للقراءة.</div>';
  } else if (!prods.length) {
    h += '<div class="face-note">لا توجد علاجات لتجميل الوجه بعد. <a href="treatments.html" data-sub-write>أضفها من صفحة العلاجات</a></div>';
  } else if (writable) {
    h += '<div class="face-hint" data-sub-write>' + (FACE.free && !faceBgDoc() ? '📍 وضع النقطة الحرة: اضغط أي موضع على الوجه لإضافة نقطة.' : (FACE.photo && faceBgDoc() ? 'اختر المنتج، ثم اضغط موضع الحقن على الصورة واكتب الكمية.' : 'اختر المنتج، ثم اضغط المنطقة على الوجه واكتب الكمية.')) + '</div>' + faceChipsHtml() + faceBgStripHtml();
  }
  if (!viewing && FACE.on && writable && prods.length) h += faceBrandTipHtml(prods);
  var showCanvas = viewing || (FACE.on && prods.length > 0 && writable);
  if (showCanvas) {
    var groups = viewing ? (function () {
      var s2 = faceSessions().filter(function (x) { return x.id === FACE.view; })[0], t2 = getTreatment(s2.treatment_key);
      return [{ name: s2.type || '', fill: t2 ? faceHex(t2.fill) : 'var(--blue)', unit: (s2.face_points[0] && s2.face_points[0].u) || 'u', pts: s2.face_points }];
    })() : faceDraftGroups();
    var tots = faceTotalsHtml(groups);
    h += '<div class="face-grid"><div class="face-canvas" id="faceCanvas">' + faceSvg() + '</div>'
      + '<div class="face-side-panel"><div class="face-sec-title">' + (viewing ? 'نقاط الجلسة' : 'نقاط هذه الجلسة') + '</div>'
      + (tots || '<div class="face-empty">لم تُسجَّل نقاط بعد.</div>') + '</div>'
      /* محرّرُ النقطة بجانب الوجه تحت قائمة النقاط (لابتوب)، وتحت الوجه مباشرةً لاصقاً بأسفل الشاشة (هاتف) — لا بعيداً عنها */
      + '<div id="faceEdSlot" class="face-ed-slot">' + faceEditorHtml() + '</div></div>';
    if (viewing) h += faceMetaViewHtml(faceSessions().filter(function (x) { return x.id === FACE.view; })[0]);
    if (viewing) h += faceBaHtml(faceSessions().filter(function (x) { return x.id === FACE.view; })[0]);
  }
  h += faceHistoryHtml();
  if (!h) h = '<div class="face-note">لا توجد جلسات تجميل لهذا المريض.</div>';
  body.innerHTML = h;
  FACE.sig = faceSig();
  faceSyncHead();
}
/* أزرارُ رأس التبويب تتبع الحالة (تظهر للتسجيل وحده) */
function faceSyncHead() {
  var drafting = !FACE.view && FACE.on && faceProducts().length > 0 && faceWritable();
  var free = document.getElementById('faceFreeBtn'), clr = document.getElementById('faceClearBtn'), sv = document.getElementById('faceSaveBtn');
  if (free) { free.style.display = (drafting && !faceBgDoc()) ? '' : 'none'; free.setAttribute('aria-pressed', FACE.free ? 'true' : 'false'); free.classList.toggle('on', !!FACE.free); }
  if (clr) { clr.style.display = (drafting && FACE.pts.length) ? '' : 'none'; }
  if (sv) { sv.style.display = drafting ? '' : 'none'; sv.disabled = !FACE.pts.some(function (p) { return p.a > 0; }); }
  var rp = document.getElementById('faceRepeatBtn');
  if (rp) rp.style.display = (drafting && !FACE.pts.length && faceLastIds().length) ? '' : 'none';   /* ج2: «تكرار آخر جلسة» حين المسودةُ فارغة وللمريض جلسةٌ سابقة */
}

/* ── ج2: تكرارُ جلسةٍ سابقة ──────────────────────────────────────────────── */
/* جلساتُ آخر تاريخٍ سُجّلت فيه جلسةُ وجه (المنجزةُ أولاً؛ وإلا المخطّطة) */
function faceLastIds() {
  var list = faceSessions(), done = list.filter(function (s) { return (s.status || 'completed') === 'completed'; });
  var pool = done.length ? done : list, d = '';
  pool.forEach(function (s) { if (String(s.date || '') > d) d = String(s.date || ''); });
  return pool.filter(function (s) { return String(s.date || '') === d; }).map(function (s) { return s.id; });
}
function faceRepeatLast() { faceRepeat(faceLastIds()); }
/* نقاطُ الجلسات المختارة تعود مسودةً لمنتجها (إن كان ما زال معروضاً). منتجٌ له نقاطٌ بالمسودة يُسأل عن استبدالها. */
async function faceRepeat(ids) {
  if (FACE.view) FACE.view = null;
  if (!faceWritable() || !FACE.on) return;
  var C = faceC(), src = faceSessions().filter(function (s) { return ids.indexOf(s.id) > -1; }), skipped = 0, added = 0, clash = [];
  var plan = [];
  src.forEach(function (s) {
    var t = faceTx(s.treatment_key);
    if (!t || t.is_active === false) { skipped++; return; }
    plan.push({ t: t, pts: C.draftFrom(s.face_points) });
    if (facePtsOf(t.id).length && clash.indexOf(t.name) < 0) clash.push(t.name);
  });
  if (!plan.length) { showToast('⚠️ علاج هذه الجلسة لم يعد ضمن علاجات الوجه المعروضة'); faceRender(); return; }
  /* ج3: الجلسةُ مرسومة على صورة (أو على المخطط) غير خلفية المسودة ⇒ النقاطُ القائمة لا تصلح معها */
  var ph = null; src.forEach(function (s) { if (!ph && facePhotoOf(s.face_photo_id)) ph = s.face_photo_id; });
  if ((ph || null) !== ((facePhotoOf(FACE.photo) || {}).id || null)) {
    if (!await faceBgConfirm()) return;
    FACE.photo = ph; clash = [];
  }
  if (clash.length && !await SyDialog.confirm({ message: 'في المسودة نقاط لـ«' + clash.join('» و«') + '» — استبدالها بنقاط الجلسة السابقة؟', confirmText: 'استبدال', danger: true })) return;
  plan.forEach(function (x) {
    FACE.pts = FACE.pts.filter(function (q) { return q.k !== x.t.id; });
    x.pts.forEach(function (q) {
      if (FACE.pts.length >= C.MAX_POINTS) return;
      var a = C.cleanAmount(q.a, x.t.face_unit); if (!(a > 0)) return;
      var pre = !ph && C.presets().some(function (z) { return z.z === q.z && z.s === q.s && Math.abs(z.x - q.x) < 0.01 && Math.abs(z.y - q.y) < 0.01; });
      FACE.pts.push({ id: 'p' + (++FACE.seq), k: x.t.id, z: q.z, s: q.s, x: q.x, y: q.y, a: a, preset: pre }); added++;
    });
    FACE.active = x.t.id;
  });
  FACE.sel = null;
  faceRender();
  var b = document.getElementById('faceBody'); if (b && b.scrollIntoView) { try { b.scrollIntoView({ behavior: 'smooth', block: 'start' }); } catch (e) {} }
  showToast(skipped ? ('🔁 نُسخت ' + added + ' نقطة — وتُرك ' + skipped + ' علاج لم يعد معروضاً') : ('🔁 نُسخت ' + added + ' نقطة — راجع الكميات ثم احفظ'));
}

/* ── ج2: طباعةُ خريطة جلسة ───────────────────────────────────────────────── */
function facePrintHtml(s) {
  var EN = !!(window.SyI18n && window.SyI18n.lang === 'en'), T = function (a) { return (window.SyI18n && typeof window.SyI18n.t === 'function') ? window.SyI18n.t(a) : a; };   /* الطباعةُ متزامنة داخل النقرة — تُترجم هنا لا بمراقب الصفحة */
  var C = faceC(), c = (typeof rxClinicInfo === 'function') ? rxClinicInfo() : { clinic_name: T('العيادة'), clinic_phone: '', license_no: '' };
  var t = getTreatment(s.treatment_key), fill = t ? faceHex(t.fill) : '#0284c7', unit = (s.face_points[0] && s.face_points[0].u) || 'u', U = C.UNITS[unit] || C.UNITS.u;
  var pName = (patient && patient.name) ? patient.name : '', planned = (s.status === 'planned');
  var prov = ''; (typeof CLINIC_DOCTORS_ALL !== 'undefined' && window.CLINIC_DOCTORS_ALL || (typeof CLINIC_DOCTORS !== 'undefined' ? CLINIC_DOCTORS : []) || []).forEach(function (d) { if (d.id === s.provider_id) prov = d.name; });
  var dateStr = (window.SyDT && SyDT.numDate) ? SyDT.numDate(new Date(String(s.date) + 'T00:00:00')) : String(s.date || '');
  var ink = 'var(--print-ink, #111111)', soft = 'var(--print-soft, #555555)', pbg = facePhotoOf(s.face_photo_id);
  var svg = '<svg viewBox="0 0 ' + FACE_VB_W + ' ' + FACE_VB_H + '" width="300" height="400" style="direction:ltr;color:' + soft + ';">'
    + '<text x="8" y="14" text-anchor="start" style="font-size:9px;font-weight:700;fill:' + soft + ';">' + T('يمين المريض') + '</text>'
    + '<text x="' + (FACE_VB_W - 8) + '" y="14" text-anchor="end" style="font-size:9px;font-weight:700;fill:' + soft + ';">' + T('يسار المريض') + '</text>'
    + (pbg ? '<image href="' + faceEsc(faceDocUrl(pbg)) + '" x="0" y="0" width="' + FACE_VB_W + '" height="' + FACE_VB_H + '" preserveAspectRatio="xMidYMid meet"/>' : faceSvgFace().split('syf').join('syfp'));   /* معرّفاتٌ خاصة بالطباعة: رسمُ التبويب مخفيٌّ وقتها، وتدرّجٌ داخل svg مخفيّ لا يُرسم */
  var stack = {};
  s.face_points.forEach(function (p) {
    var key = p.x + '|' + p.y, n = stack[key] || 0; stack[key] = n + 1;
    var cx = faceVx(p.x) + n * 11, cy = faceVy(p.y);
    svg += '<circle cx="' + cx + '" cy="' + cy + '" r="7" style="fill:' + (planned ? 'none' : fill) + ';stroke:' + fill + ';stroke-width:2;"/>'
      + '<text x="' + cx + '" y="' + (cy - 10) + '" text-anchor="middle" style="font-size:10px;font-weight:800;fill:' + ink + ';">' + C.fmtAmount(p.a) + '</text>';
  });
  svg += '</svg>';
  var rows = '';
  C.byZone(s.face_points).forEach(function (z) {
    rows += '<tr><td style="padding:5px 8px;border-bottom:1px solid var(--print-line, #dddddd);">' + faceEsc(C.zoneLabel(z.z, z.s, EN)) + (z.n > 1 ? ' ×' + z.n : '') + '</td>'
      + '<td style="padding:5px 8px;border-bottom:1px solid var(--print-line, #dddddd);text-align:end;font-weight:700;"><bdi dir="ltr">' + C.fmtAmount(z.a) + '</bdi></td></tr>';
  });
  var h = '<div style="direction:' + (EN ? 'ltr' : 'rtl') + ';font-family:Cairo,Tahoma,sans-serif;color:' + ink + ';max-width:780px;margin:0 auto;padding:24px;">';
  h += '<div style="display:flex;justify-content:space-between;align-items:flex-start;border-bottom:3px solid var(--rx-accent, var(--green));padding-bottom:14px;margin-bottom:6px;">';
  h += '<div>' + (typeof rxClinicLogoHtml === 'function' ? rxClinicLogoHtml(c) : '') + '<div style="font-size:24px;font-weight:800;">' + faceEsc(c.clinic_name) + '</div>' + (c.license_no ? '<div style="font-size:12px;color:' + soft + ';margin-top:2px;">' + T('رقم النقابة') + ': ' + faceEsc(c.license_no) + '</div>' : '') + '</div>';
  h += '<div style="text-align:end;font-size:13px;color:' + soft + ';">' + (c.clinic_phone ? '<div>📞 ' + faceEsc(c.clinic_phone) + '</div>' : '') + (typeof rxClinicAddrHtml === 'function' ? rxClinicAddrHtml(c) : '') + '<div style="margin-top:4px;"><bdi dir="ltr">' + faceEsc(dateStr) + '</bdi></div></div></div>';
  h += '<div style="font-size:20px;font-weight:800;margin:12px 0 4px;">💉 ' + T('خريطة الحقن') + ' — ' + faceEsc(s.type || '') + (planned ? ' (' + T('مخطّط') + ')' : '') + '</div>';
  h += '<div style="background:var(--print-box, #f6f6f6);border-radius:10px;padding:10px 16px;margin-bottom:14px;font-size:14px;"><strong>' + T('المريض') + ':</strong> ' + faceEsc(pName)
    + (prov ? ' &nbsp;•&nbsp; <strong>' + T('الطبيب') + ':</strong> ' + faceEsc(prov) : '') + '</div>';
  h += '<div style="display:flex;gap:24px;align-items:flex-start;flex-wrap:wrap;"><div style="border:1px solid var(--print-line, #dddddd);border-radius:12px;padding:6px;">' + svg + '</div>';
  h += '<div style="flex:1;min-width:220px;"><table style="width:100%;border-collapse:collapse;font-size:14px;"><thead><tr><th style="text-align:start;padding:5px 8px;border-bottom:2px solid ' + soft + ';">' + T('المنطقة') + '</th>'
    + '<th style="text-align:end;padding:5px 8px;border-bottom:2px solid ' + soft + ';">' + T('الكمية') + ' (' + (EN ? U.en : U.ar) + ')</th></tr></thead><tbody>' + rows + '</tbody>'
    + '<tfoot><tr><td style="padding:7px 8px;font-weight:800;">' + T('الإجمالي') + '</td><td style="padding:7px 8px;text-align:end;font-weight:800;"><bdi dir="ltr">' + C.fmtAmount(C.total(s.face_points)) + '</bdi></td></tr></tfoot></table>';
  var pml = C.metaLines(s.face_meta || null, EN);
  if (pml.length) h += '<div style="margin-top:12px;font-size:13px;line-height:1.9;">' + pml.map(function (l) { return '<div><strong>' + faceEsc(l.label) + ':</strong> ' + faceMetaValHtml(l) + '</div>'; }).join('') + '</div>';
  var pmv = FACE.mov[s.id];
  if (Array.isArray(pmv) && pmv.length) h += '<div style="margin-top:8px;font-size:13px;line-height:1.9;"><strong>' + T('خُصم من المخزون') + ':</strong> ' + pmv.map(function (m) { return faceEsc(m.name) + (m.lot ? ' — LOT <bdi dir="ltr">' + faceEsc(m.lot) + '</bdi>' : '') + (m.exp ? ' — <bdi dir="ltr">' + faceEsc(m.exp) + '</bdi>' : ''); }).join(' · ') + '</div>';
  if (s.notes) h += '<div style="margin-top:12px;font-size:13px;line-height:1.9;"><strong>' + T('ملاحظات') + ':</strong> ' + faceEsc(s.notes).replace(/\n/g, '<br>') + '</div>';
  h += '</div></div>';
  h += '<div style="margin-top:46px;display:flex;justify-content:space-between;font-size:13px;color:' + soft + ';"><div>' + T('توقيع الطبيب') + ': ____________________</div><div>' + faceEsc(c.clinic_name) + '</div></div></div>';
  return h;
}
function facePrint(id) {
  var s = faceSessions().filter(function (x) { return x.id === id; })[0], root = document.getElementById('printRoot');
  if (!s || !root) return;
  root.innerHTML = facePrintHtml(s);
  document.body.classList.add('printing');
  var cleanup = function () { document.body.classList.remove('printing'); window.removeEventListener('afterprint', cleanup); };
  window.addEventListener('afterprint', cleanup);
  /* ج3: صورةُ الرسم حمّلها التبويبُ حين عرضها (facePreload) ⇒ الطباعةُ فوراً داخل النقرة (iOS يمنعها من مؤقّت — نمطُ
     printPostOp). لم يكتمل تحميلُها بعد (شبكةٌ بطيئة) ⇒ تُنتظر مرةً حتى تكتمل أو تفشل (8 ث حدّاً) كي لا تُطبع الخريطةُ بلا
     صورتها. «img.complete» لا يُعتمد عليه هنا: بعضُ نسخ كروم تُرجعه false لصورةٍ محمّلة. */
  var bg = facePhotoOf(s.face_photo_id), url = bg ? faceDocUrl(bg) : '';
  if (!url || FACE_IMG_OK[url] === true) { window.print(); setTimeout(cleanup, 60000); return; }
  var done = false, go = function () { if (done) return; done = true; window.print(); setTimeout(cleanup, 60000); };
  try { var im = new Image(); im.onload = function () { FACE_IMG_OK[url] = true; go(); }; im.onerror = go; im.src = url; } catch (eI) { go(); return; }
  setTimeout(go, 8000);
}
/* ج3: صورُ الخلفية التي اكتمل تحميلُها في هذه الصفحة { url: true } — يملؤها العرضُ نفسه */
var FACE_IMG_OK = {};
function facePreload(url) {
  if (!url || FACE_IMG_OK[url] !== undefined) return;
  FACE_IMG_OK[url] = false;
  try { var im = new Image(); im.onload = function () { FACE_IMG_OK[url] = true; }; im.onerror = function () { delete FACE_IMG_OK[url]; }; im.src = url; }
  catch (e) { delete FACE_IMG_OK[url]; }
}

/* ── ج2: حالةُ ما يُحفظ ──────────────────────────────────────────────────── */
function faceSetStatus(st) {
  FACE.status = (st === 'planned') ? 'planned' : 'completed';
  var g = document.getElementById('faceStatusGrp');
  if (g) [].forEach.call(g.querySelectorAll('[data-face-status]'), function (b) {
    var on = b.getAttribute('data-face-status') === FACE.status;
    b.classList.toggle('on', on); b.setAttribute('aria-pressed', on ? 'true' : 'false');
  });
  var hint = document.getElementById('faceStatusHint');
  if (hint) hint.textContent = (FACE.status === 'planned') ? 'تُضاف إلى خطة العلاج دون إنجاز، وتُكمَل لاحقاً من زر «إكمال» في جدول الجلسات.' : '';
  var go = document.getElementById('faceSaveGo');
  if (go) go.textContent = (FACE.status === 'planned') ? 'إضافة إلى الخطة' : 'حفظ الجلسة';
}
/* ── ج2: خصمُ مواد الجلسات المنجزة — نافذةُ الخصم القائمة، منتجاً بعد منتج ── */
function faceWaitClosed(id) {
  return new Promise(function (res) {
    var el = document.getElementById(id), n = 0;
    if (!el || !el.classList.contains('open')) return res();
    var tm = setInterval(function () { if (!el.classList.contains('open') || ++n > 4000) { clearInterval(tm); res(); } }, 150);
  });
}
async function faceMatRun(queue) {
  if (typeof maybePromptMaterialDeduction !== 'function') return;
  for (var i = 0; i < queue.length; i++) {
    var q = queue[i];
    try { await maybePromptMaterialDeduction(q.key, q.name, 1, [q.sid], { unit: q.unit, total: q.total }); }
    catch (e) { console.warn('face materials prompt skipped:', e); continue; }
    await faceWaitClosed('matDeductModal');
    delete FACE.mov[q.sid];   /* M252: ما خُصم يُقرأ من جديد عند عرض الجلسة */
    if (FACE.view === q.sid) faceRender();
  }
}
/* تحديثٌ خفيف بعد تغيير كميةٍ بالكتابة: اللوحةُ والمجاميعُ والشرائح — المحرّرُ نفسه لا يُعاد بناؤه (الحقلُ يحتفظ بتركيزه) */
function facePaint() {
  var cv = document.getElementById('faceCanvas'); if (cv) cv.innerHTML = faceSvg();
  var sp = document.querySelector('#faceBody .face-side-panel');
  if (sp) sp.innerHTML = '<div class="face-sec-title">نقاط هذه الجلسة</div>' + (faceTotalsHtml(faceDraftGroups()) || '<div class="face-empty">لم تُسجَّل نقاط بعد.</div>');
  var pr = document.querySelector('#faceBody .face-prods');
  if (pr) pr.outerHTML = faceChipsHtml();
  faceSyncHead();
}

/* ── التفاعل (تفويضٌ على جسم التبويب) ───────────────────────────────────── */
function faceSetAmount(v, repaintEditor) {
  var p = faceSelPoint(); if (!p) return;
  var t = faceTx(p.k); if (!t) return;
  p.a = faceC().cleanAmount(v, t.face_unit);
  if (repaintEditor) { var inp = document.getElementById('faceAmt'); if (inp) inp.value = p.a ? faceC().fmtAmount(p.a) : ''; }
  facePaint();
}
function faceCloseEditor() {
  /* نقطةٌ بلا كمية لا تبقى على الخريطة */
  FACE.pts = FACE.pts.filter(function (p) { return p.a > 0; });
  FACE.sel = null;
  faceRender();
}
function faceOnClick(ev) {
  var t = ev.target, el;
  if (!t || !t.closest) return;
  if ((el = t.closest('[data-face-prod]'))) {
    FACE.active = el.getAttribute('data-face-prod');
    FACE.pts = FACE.pts.filter(function (p) { return p.a > 0; }); FACE.sel = null;
    faceRender(); return;
  }
  if ((el = t.closest('[data-face-step]'))) {
    var p = faceSelPoint(), tx = p && faceTx(p.k); if (!p || !tx) return;
    var U = faceC().UNITS[tx.face_unit], nv = Math.max(0, Math.round((p.a + Number(el.getAttribute('data-face-step')) * U.step) * 100) / 100);
    faceSetAmount(nv, true); return;
  }
  if ((el = t.closest('[data-face-q]'))) { faceSetAmount(Number(el.getAttribute('data-face-q')), true); return; }
  if ((el = t.closest('[data-face-act]'))) {
    var act = el.getAttribute('data-face-act');
    if (act === 'del') { FACE.pts = FACE.pts.filter(function (x) { return x.id !== FACE.sel; }); FACE.sel = null; faceRender(); }
    else if (act === 'done') faceCloseEditor();
    else if (act === 'unview') { FACE.view = null; faceRender(); }
    else if (act === 'print') facePrint(FACE.view);
    else if (act === 'compare') faceBaCompare();
    else if (act === 'meta') faceMetaOpen(FACE.view);
    return;
  }
  if ((el = t.closest('[data-face-bg-add]'))) {
    if (!faceWritable() || FACE.view) return;
    /* بلا نقاطٍ مرسومة يُفتح منتقي الملفات داخل النقرة نفسها (سفاري يمنعه بعد انتظار)؛ ومعها يُسأل أولاً، ونقرةُ التأكيد هي الإيماءة */
    if (!FACE.pts.some(function (q) { return q.a > 0; })) { FACE.pts = []; FACE.sel = null; faceUploadAsk(null, null); }
    else faceBgConfirm().then(function (go) { if (go) { faceRender(); faceUploadAsk(null, null); } });
    return;
  }
  if ((el = t.closest('[data-face-bg]'))) { faceBgPick(el.getAttribute('data-face-bg') || null); return; }
  if ((el = t.closest('[data-face-ba]'))) { if (FACE.view) faceUploadAsk(el.getAttribute('data-face-ba'), FACE.view); return; }
  if ((el = t.closest('[data-face-doc]'))) { faceBaOpen(el.getAttribute('data-face-doc')); return; }
  if ((el = t.closest('[data-face-side]'))) { faceSetSide(el.getAttribute('data-face-side')); return; }
  if ((el = t.closest('[data-face-rep]'))) { faceRepeat([el.getAttribute('data-face-rep')]); return; }
  if ((el = t.closest('[data-face-view]'))) { FACE.view = el.getAttribute('data-face-view'); FACE.sel = null; faceRender();
    var b = document.getElementById('faceBody'); if (b && b.scrollIntoView) { try { b.scrollIntoView({ behavior: 'smooth', block: 'start' }); } catch (e) {} }
    return; }
  if ((el = t.closest('[data-face-del]'))) { if (typeof delSession === 'function') delSession(el.getAttribute('data-face-del')); return; }
  /* اللوحة */
  if (FACE.view || !faceWritable()) return;
  if ((el = t.closest('[data-face-pt]'))) {
    FACE.pts = FACE.pts.filter(function (x) { return x.a > 0 || x.id === el.getAttribute('data-face-pt'); });
    FACE.sel = el.getAttribute('data-face-pt');
    var sp = faceSelPoint(); if (sp) FACE.active = sp.k;
    faceRender(); faceFocusAmount(); return;
  }
  if ((el = t.closest('[data-face-preset]'))) {
    var act2 = faceActiveTx(); if (!act2) return;
    var zs = el.getAttribute('data-face-preset').split('|'), ex = facePresetPoint(act2.id, zs[0], zs[1]);
    FACE.pts = FACE.pts.filter(function (x) { return x.a > 0 || (ex && x.id === ex.id); });
    if (ex) FACE.sel = ex.id;
    else {
      var Z = null; faceC().ZONES.forEach(function (z) { if (z.k === zs[0]) Z = z; });
      if (!Z) return;
      var pos = faceC().zonePos(Z, zs[1]);
      faceAddPoint(zs[0], zs[1], pos.x, pos.y, true);
    }
    faceRender(); faceFocusAmount(); return;
  }
  var onPhoto = !!faceBgDoc();
  if ((FACE.free || onPhoto) && t.closest('#faceSvg')) {
    var svg = document.getElementById('faceSvg'), r = svg.getBoundingClientRect();
    if (!r.width || !r.height) return;
    var x = Math.round(((ev.clientX - r.left) / r.width) * 10000) / 100, y = Math.round(((ev.clientY - r.top) / r.height) * 10000) / 100;
    if (x < 0 || x > 100 || y < 0 || y > 100) return;
    var nz = onPhoto ? { z: faceC().FREE.k, s: faceC().sideOfX(x) } : faceC().nearest(x, y);   /* على الصورة: نقطةٌ حرة يسمّيها الطبيبُ من المحرّر */
    FACE.pts = FACE.pts.filter(function (q) { return q.a > 0; });
    faceAddPoint(nz.z, nz.s, x, y, false);
    faceRender(); faceFocusAmount();
  }
}
function faceFocusAmount() {
  /* المحرّرُ بجانب الوجه أو لاصقٌ بأسفل الشاشة فيُرى دون تمرير — الصفحةُ لا تتحرّك عند وضع نقطة. تمريرٌ أدنى فقط إن خرج كلُّه عن الشاشة */
  var ed = document.getElementById('faceEd'); if (!ed || !ed.getBoundingClientRect) return;
  var r = ed.getBoundingClientRect(), vh = window.innerHeight || document.documentElement.clientHeight;
  if (r.bottom > 0 && r.top < vh) return;
  if (ed.scrollIntoView) { try { ed.scrollIntoView({ block: 'nearest' }); } catch (e) {} }
}
function faceOnInput(ev) {
  if (ev.target && ev.target.id === 'faceAmt') faceSetAmount(ev.target.value, false);
}
/* عند مغادرة الحقل يُعرض ما خُزّن فعلاً (المقرَّبُ لخطوة الوحدة والمحدودُ بسقفها) — لا رقمَ بالحقل يخالف الخريطة */
function faceOnChange(ev) {
  if (ev.target && ev.target.id === 'faceAmt') faceSetAmount(ev.target.value, true);
  else if (ev.target && ev.target.id === 'faceZoneSel') faceSetZone(ev.target.value);
}
function faceOnKey(ev) {
  if (ev.key !== 'Enter' && ev.key !== ' ') return;
  var t = ev.target;
  if (t && t.id === 'faceAmt' && ev.key === 'Enter') { ev.preventDefault(); faceCloseEditor(); return; }
  if (t && t.closest && (t.closest('[data-face-preset]') || t.closest('[data-face-pt]')) && t.tagName !== 'INPUT') { ev.preventDefault(); faceOnClick(ev); }
}
function faceToggleFree() { FACE.free = !FACE.free; faceRender(); }   /* الشرحُ بسطر الإرشاد نفسه — إشعارٌ عائم كان يغطّي اللوحة لحظةَ النقر */
async function faceClearDraft() {
  if (!FACE.pts.length) return;
  if (!await SyDialog.confirm({ message: 'مسح كل النقاط غير المحفوظة؟', confirmText: 'مسح', danger: true })) return;
  FACE.pts = []; FACE.sel = null; faceRender();
}

/* ── الحفظ ───────────────────────────────────────────────────────────────── */
function faceSaveRowsBuild() {
  /* صفٌّ لكل منتجٍ له نقاط */
  var C = faceC(), rows = [];
  faceProducts().forEach(function (t) {
    var pts = faceCorePts(facePtsOf(t.id), t.face_unit);
    if (pts.length) rows.push({ key: t.id, pts: pts, total: C.total(pts), costId: 'faceCost_' + rows.length, touched: false });
  });
  return rows;
}
function faceSuggest(row, providerId, currency) {
  var t = faceTx(row.key);
  return faceC().suggestCost(t, getPriceForDoctor(t, providerId), row.total, currency);
}
function faceOpenSave() {
  if (window.SyDentSub && window.SyDentSub.blockReadOnly()) return;
  if (window.SyDentLock && window.SyDentLock.isDoctorAccountInactive && window.SyDentLock.isDoctorAccountInactive()) {
    showToast('🔒 حسابك غير نشط — لا يمكن تسجيل جلسات جديدة'); return;
  }
  FACE.pts = FACE.pts.filter(function (p) { return p.a > 0; }); FACE.sel = null;
  var rows = faceSaveRowsBuild(), C = faceC();
  if (!rows.length) { showToast('⚠️ أضف نقطة واحدة على الأقل'); faceRender(); return; }
  for (var i = 0; i < rows.length; i++) if (!C.pointsOk(rows[i].pts)) { showToast('⚠️ نقاط غير صالحة — راجع الكميات'); return; }
  FACE.saving = rows;
  document.getElementById('faceDate').value = toDay();
  /* الطبيب: نفسُ قاعدة نافذة السن (المشغّل النشط ← المرتبط بالحساب ← المالك ← أول فعّال) */
  var grp = document.getElementById('faceProvGroup'), sel = document.getElementById('faceProv'), provId = null;
  var docs = (typeof CLINIC_DOCTORS !== 'undefined' && CLINIC_DOCTORS) ? CLINIC_DOCTORS : [];
  if (!docs.length) { grp.style.display = 'none'; sel.innerHTML = ''; }
  else {
    var act = docs.filter(function (d) { return d.is_active !== false; }), list = act.length ? act : docs, oh = '';
    list.forEach(function (d) { oh += '<option value="' + d.id + '">' + faceEsc(d.name) + (d.is_owner ? ' ⭐' : '') + '</option>'; });
    sel.innerHTML = oh; grp.style.display = '';
    provId = getDefaultProviderId(list); sel.value = provId;
  }
  var h = '';
  rows.forEach(function (r) {
    var t = faceTx(r.key);
    h += '<div class="face-save-row"><div class="face-save-head"><span class="face-dot" style="background:' + faceHex(t.fill) + ';"></span><b data-i18n-skip>' + faceEsc(t.name) + '</b>'
      + '<span class="face-tot-sum"><bdi dir="ltr">' + C.fmtAmount(r.total) + '</bdi> ' + faceUnitHtml(t.face_unit) + '</span></div>'
      + '<div class="face-save-desc" data-i18n-skip>' + faceEsc(C.describe(r.pts, t.face_unit)) + '</div>'
      + '<div class="form-group"><label for="' + r.costId + '"><span>التكلفة</span> (<span data-cur>ل.س</span>)</label>'
      + '<input type="number" id="' + r.costId + '" class="face-cost" min="0" inputmode="numeric" data-face-cost="' + faceEsc(r.key) + '">'
      + '<div class="face-cost-hint" id="' + r.costId + '_h"></div></div>'
      + (FACE.m252 ? faceMetaFieldsHtml(r.costId, t.face_unit, null) : '') + '</div>';
  });
  document.getElementById('faceSaveRows').innerHTML = h;
  document.getElementById('faceNotes').value = '';
  faceSetStatus('completed');   /* كلُّ فتحٍ يبدأ منجزاً */
  rows.forEach(function (r) {
    var t = faceTx(r.key), cur = (t.currency === 'USD') ? 'USD' : 'SYP';
    try { window.SyDentCurPick.mount(r.costId); window.SyDentCurPick.set(r.costId, cur); } catch (e) {}
  });
  faceFillCosts(true);
  FACE.metaEdit = null;
  var seq = ++FACE.metaSeq;
  openModal('faceSaveModal');
  if (FACE.m252) faceMetaPrefill(rows, seq);
}
/* التكلفةُ المقترحة لكل منتج (ما لم يكتبها الطبيبُ بيده) + سطرُ شرحها */
function faceFillCosts(force) {
  var C = faceC(), sel = document.getElementById('faceProv'), provId = (sel && sel.value) || null;
  (FACE.saving || []).forEach(function (r) {
    var t = faceTx(r.key), inp = document.getElementById(r.costId), hint = document.getElementById(r.costId + '_h');
    if (!t || !inp) return;
    var cur = 'SYP'; try { cur = window.SyDentCurPick.read(r.costId); } catch (e) { cur = (t.currency === 'USD') ? 'USD' : 'SYP'; }
    var price = Number(getPriceForDoctor(t, provId)) || 0;
    if (force || !r.touched) inp.value = String(faceSuggest(r, provId, cur));
    if (hint) {
      /* الحسابُ مقروءاً بوحدته: «سعر المل × الكمية: 100 × 2 مل» — لا «سعر الوحدة 100 × 2» يُلتبس فيه أيُّهما السعر */
      var U = C.UNITS[t.face_unit] || C.UNITS.u, ml = t.face_unit === 'ml';
      hint.innerHTML = t.face_per_unit
        ? '<span data-en="' + (ml ? 'Price per ml × amount' : 'Price per unit × units') + '">' + (ml ? 'سعر المل × الكمية' : 'سعر الوحدة × عدد الوحدات') + '</span> '
          + '<bdi dir="ltr">' + fmt(price) + ' × ' + C.fmtAmount(r.total) + ' <span data-en="' + U.en + '">' + U.ar + '</span></bdi>'
        : '<span>سعر ثابت للجلسة</span>';
    }
  });
}
function faceProvChanged() { faceFillCosts(false); }
function faceSaveInput(ev) {
  var k = ev.target && ev.target.getAttribute && ev.target.getAttribute('data-face-cost');
  if (!k) {
    var mk = ev.target && ev.target.getAttribute && ev.target.getAttribute('data-face-meta');   /* M252: حقلُ بيانات منتج */
    if (mk) { (FACE.saving || []).forEach(function (r) { if (r.costId === mk) r.metaTouched = true; }); faceMetaHint(mk); }
    return;
  }
  (FACE.saving || []).forEach(function (r) { if (r.key === k) r.touched = true; });
}
async function _faceSave_inner() {
  if (window.SyDentSub && window.SyDentSub.blockReadOnly()) return;
  var C = faceC(), rows = FACE.saving || [];
  if (!rows.length) { closeModal('faceSaveModal'); return; }
  var date = document.getElementById('faceDate').value;
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date || '')) { showToast('⚠️ اختر تاريخ الجلسة'); return; }
  var status = (FACE.status === 'planned') ? 'planned' : 'completed';
  if (date > toDay()) { showToast(status === 'planned' ? '⚠️ تاريخ إضافة الخطة لا يكون في المستقبل — الموعد يُحدَّد من المواعيد' : '⚠️ تاريخ الجلسة المنجزة لا يكون في المستقبل'); return; }
  var selP = document.getElementById('faceProv'), provId = (selP && selP.value) || null;
  var notes = String(document.getElementById('faceNotes').value || '').trim();
  /* تحقّقٌ كامل قبل أول كتابة: لا حفظَ نصفي بسبب حقلٍ خاطئ */
  var plan = [];
  for (var i = 0; i < rows.length; i++) {
    var r = rows[i], t = faceTx(r.key), inp = document.getElementById(r.costId);
    if (!t || !inp) { showToast('⚠️ تغيّرت العلاجات — أعد فتح نافذة الحفظ'); return; }
    var raw = String(inp.value || '').trim(), cost = raw === '' ? 0 : Number(raw);
    if (!isFinite(cost) || cost < 0) { showToast('⚠️ تكلفة «' + t.name + '» غير صحيحة'); inp.focus(); return; }
    if (!C.pointsOk(r.pts)) { showToast('⚠️ نقاط «' + t.name + '» غير صالحة'); return; }
    var mc = FACE.m252 ? C.metaClean(faceMetaRead(r.costId), t.face_unit) : { ok: true, meta: null };
    if (!mc.ok) { showToast('⚠️ «' + t.name + '» — ' + mc.msg); var mf = document.getElementById(r.costId + '_' + mc.field); if (mf && mf.focus) mf.focus(); return; }
    plan.push({ row: r, t: t, cost: cost, currency: window.SyDentCurPick.read(r.costId), meta: mc.meta });
  }
  /* M252: منتجٌ منتهي الصلاحية يومَ جلسةٍ منجزة — تأكيدٌ صريح قبل أي كتابة */
  if (status === 'completed') {
    var exp = plan.filter(function (q) { return C.metaExpired(q.meta, date); });
    if (exp.length && !await SyDialog.confirm({ message: '⚠️ صلاحية ' + exp.map(function (q) { return '«' + q.t.name + '» (' + q.meta.exp + ')'; }).join(' و') + ' منتهية قبل تاريخ الجلسة. المتابعة بالحفظ؟', confirmText: 'حفظ رغم ذلك', danger: true })) return;
  }
  var made = [], failMsg = '', bgSave = facePhotoOf(FACE.photo);
  for (var j = 0; j < plan.length; j++) {
    var p = plan[j];
    var payload = {
      doctor_id: currentUser.id, patient_id: patientId,
      type: p.t.name, description: C.describe(p.row.pts, p.t.face_unit),
      cost: p.cost, date: date, notes: notes || null,
      tooth_num: null, surface: null, status: status,
      provider_id: provId, treatment_key: p.t.id, currency: p.currency,
      face_points: p.row.pts
    };
    if (FACE.m246 && bgSave) payload.face_photo_id = bgSave.id;   /* ج3: الصورةُ التي رُسمت عليها النقاط */
    if (FACE.m252 && p.meta) payload.face_meta = p.meta;          /* M252: الدفعة · الصلاحية · التمديد · طريقة الحقن */
    var res;
    try { res = await window.sb.from('ledger_sessions').insert(payload).select().single(); }
    catch (eIns) { res = { error: { message: (eIns && eIns.message) || 'تعذّر الاتصال' }, data: null }; }
    if (res.error || !res.data) {
      console.error('face session insert error:', res.error);
      failMsg = /face_points/.test((res.error && res.error.message) || '') ? 'الميزة بانتظار تحديث قاعدة البيانات' : ((res.error && res.error.message) || 'خطأ غير معروف');
      break;
    }
    var sess = res.data;
    made.push({ sess: sess, plan: p });
    sessions.unshift(sess); sortByDateDesc(sessions);
    if (window.logAudit) {
      window.logAudit('session.create', {
        entityId: sess.id, patientId: patientId, patientName: (patient && patient.name) || '',
        description: 'إضافة جلسة (الوجه): ' + p.t.name + ' — ' + C.fmtAmount(p.row.total) + ' ' + C.UNITS[p.t.face_unit].ar + ' — ' + p.cost + ' ' + _rowLbl(sess),
        newValue: { type: p.t.name, cost: p.cost, date: date, status: status, provider_id: provId, scope: 'face', points: p.row.pts.length, total: p.row.total, meta: p.meta || null }
      });
    }
    /* ما حُفظ يخرج من المسودة فوراً — فشلُ منتجٍ لاحق لا يكرّر السابق عند إعادة المحاولة */
    FACE.pts = FACE.pts.filter(function (q) { return q.k !== p.t.id; });
  }
  /* لم يُحفظ شيء ⇒ النافذةُ وحقولُها تبقى لإعادة المحاولة (المسودةُ لم تُمسّ) */
  if (!made.length) { showToast('⚠️ لم تُحفظ الجلسة — ' + failMsg); return; }
  try {
    await reallocatePatientFunds();
    var upd = {};
    if (status === 'completed' && (!patient.last_visit || date > patient.last_visit)) upd.last_visit = date;   /* المخطّطُ ليس زيارة */
    if (patient.status === 'جديد') upd.status = 'تحت العلاج';
    if (Object.keys(upd).length) {
      var uP = await window.sb.from('patients').update(upd).eq('id', patientId).eq('doctor_id', currentUser.id);
      if (!uP || !uP.error) Object.assign(patient, upd);
    }
  } catch (eAfter) { console.warn('face save: post-save sync failed:', eAfter); }
  FACE.saving = null; FACE.sel = null;
  if (!FACE.pts.length) FACE.photo = null;   /* ج3: المسودةُ فرغت ⇒ الجلسةُ التالية تبدأ على المخطط */
  closeModal('faceSaveModal');
  renderStats(); renderInfo(); renderSessions(); renderRecentSessions(); renderPayments(); renderTimeline();
  faceRender();
  var names = made.map(function (m) { return m.plan.t.name; }).join(' · ');
  if (failMsg) showToast('⚠️ حُفظ ' + names + ' فقط — ' + failMsg);
  else showToast(status === 'planned' ? ('✅ أُضيفت إلى الخطة: ' + names) : ('✅ سُجّلت جلسة الوجه: ' + names));
  /* ج2: المنجزُ يستهلك موادَّه — نافذةُ الخصم (بدفعتها LOT) لكل منتجٍ عُرّفت له مواد؛ فشلُها لا يمسّ الجلسة */
  if (status === 'completed') {
    faceMatRun(made.map(function (m) { return { key: m.plan.t.id, name: m.plan.t.name, sid: m.sess.id, unit: m.plan.t.face_unit, total: m.plan.row.total }; }));
  }
}
var faceSave = (typeof ppGuarded === 'function') ? ppGuarded('faceSave', _faceSave_inner, 'جارٍ الحفظ…') : _faceSave_inner;

/* ── التوصيل ─────────────────────────────────────────────────────────────── */
/* ═══ M252: بيانات المنتج لكل جلسة — الدفعة · الصلاحية · التمديد · طريقة الحقن ═══════════════ */
/* حقولُ منتجٍ واحد (نافذةُ الحفظ ونافذةُ التعديل) — المعرّفات: <p>_lot · _exp · _dil · _vial · _tech · _stk · _mh */
function faceMetaFieldsHtml(p, unit, m) {
  m = m || {};
  var v = function (x) { return x == null ? '' : faceEsc(String(x)); };
  var h = '<div class="face-meta" data-face-meta-box="' + p + '"><div class="face-meta-t">بيانات المنتج <span class="face-meta-opt">(اختياري — للتتبّع)</span></div>'
    + '<div class="form-group face-meta-stk" id="' + p + '_stkG" style="display:none;"><label for="' + p + '_stk">من دفعات المخزون</label>'
    + '<select id="' + p + '_stk" data-face-meta="' + p + '" onchange="faceMetaStock(\'' + p + '\')"></select></div>'
    + '<div class="form-row"><div class="form-group"><label for="' + p + '_lot">رقم الدفعة (LOT)</label>'
    + '<input type="text" id="' + p + '_lot" data-face-meta="' + p + '" maxlength="60" dir="ltr" autocomplete="off" autocapitalize="characters" value="' + v(m.lot) + '"></div>'
    + '<div class="form-group"><label for="' + p + '_exp">تاريخ الصلاحية</label>'
    + '<input type="date" id="' + p + '_exp" data-face-meta="' + p + '" value="' + v(m.exp) + '"></div></div>';
  if (unit === 'u') {
    h += '<div class="form-row"><div class="form-group"><label for="' + p + '_dil">التمديد: المحلول (مل)</label>'
      + '<input type="number" id="' + p + '_dil" data-face-meta="' + p + '" min="0.1" max="20" step="0.1" inputmode="decimal" value="' + v(m.dil) + '"></div>'
      + '<div class="form-group"><label for="' + p + '_vial">على عبوة من (وحدة)</label>'
      + '<input type="number" id="' + p + '_vial" data-face-meta="' + p + '" min="1" max="1000" step="1" inputmode="numeric" value="' + v(m.vial) + '"></div></div>';
  }
  h += '<div class="form-group"><label for="' + p + '_tech">طريقة الحقن</label><select id="' + p + '_tech" data-face-meta="' + p + '" onchange="faceMetaHint(\'' + p + '\')">'
    + '<option value="">—</option>';
  var C = faceC();
  Object.keys(C.TECH).forEach(function (k) { h += '<option value="' + k + '" data-en="' + faceEsc(C.TECH[k].en) + '"' + (m.tech === k ? ' selected' : '') + '>' + faceEsc(C.TECH[k].ar) + '</option>'; });
  return h + '</select></div><div class="face-cost-hint" id="' + p + '_mh"></div></div>';
}
function faceMetaRead(p) {
  var g = function (s) { var e = document.getElementById(p + '_' + s); return e ? e.value : ''; };
  return { lot: g('lot'), exp: g('exp'), dil: g('dil'), vial: g('vial'), tech: g('tech') };
}
function faceMetaFill(p, m, keepTyped) {
  if (!m) return;
  ['lot', 'exp', 'dil', 'vial', 'tech'].forEach(function (k) {
    var e = document.getElementById(p + '_' + k);
    if (e && m[k] != null && (!keepTyped || !String(e.value || '').trim())) e.value = String(m[k]);
  });
}
/* سطرُ الشرح تحت الحقول: وحداتُ كل 0.1 مل، وتحذيرُ الصلاحية بالنسبة لتاريخ الجلسة */
function faceMetaHint(p) {
  var hint = document.getElementById(p + '_mh'); if (!hint) return;
  var raw = faceMetaRead(p), C = faceC(), parts = [];
  var mc = C.metaClean(raw, document.getElementById(p + '_dil') ? 'u' : 'ml');
  if (mc.ok && mc.meta && C.perTenth(mc.meta)) parts.push('<span>كل 0.1 مل</span> = <bdi dir="ltr">' + C.fmtAmount(C.perTenth(mc.meta)) + '</bdi> <span data-en="units">' + C.arUnits(C.perTenth(mc.meta)) + '</span>');
  var dEl = document.getElementById('faceDate'), day = ((p === 'faceMe' && FACE.metaEdit) ? (FACE.metaEdit.date || '') : (dEl && dEl.value)) || toDay();
  if (mc.ok && C.metaExpired(mc.meta, day)) parts.push('<b class="face-meta-bad">⚠️ <span>الصلاحية منتهية قبل تاريخ الجلسة</span></b>');
  hint.innerHTML = parts.join(' · ');
}
/* تعبئةٌ تلقائية: آخرُ جلسةٍ للمنتج نفسه بالعيادة (الدفعةُ نفسها تُستعمل لعدة مرضى) — لا تمسّ ما كتبه الطبيب،
   والدفعةُ المنتهية لا تُقترح · ودفعاتُ المخزون المفتوحة للمواد المربوطة بالعلاج (وحدتُها وحدةُ الحقن) */
async function faceMetaPrefill(rows, seq) {
  var C = faceC(), today = toDay();
  if (seq === undefined) seq = FACE.metaSeq;
  for (var i = 0; i < rows.length; i++) {
    if (seq !== FACE.metaSeq) return;   /* أُغلقت النافذةُ وفُتحت غيرها */
    var r = rows[i], t = faceTx(r.key); if (!t) continue;
    try {
      var q = await window.sb.from('ledger_sessions').select('face_meta, date').eq('doctor_id', currentUser.id).eq('treatment_key', t.id)
        .not('face_meta', 'is', null).order('date', { ascending: false }).order('created_at', { ascending: false }).limit(1);
      var last = (q && !q.error && q.data && q.data[0] && q.data[0].face_meta) || null;
      if (seq !== FACE.metaSeq) return;
      if (last && FACE.saving && !r.metaTouched) {
        var m = {}; ['dil', 'vial', 'tech'].forEach(function (k) { if (last[k] != null) m[k] = last[k]; });
        if (last.lot && !C.metaExpired(last, today)) { m.lot = last.lot; if (last.exp) m.exp = last.exp; }
        faceMetaFill(r.costId, m, true); faceMetaHint(r.costId);
      }
    } catch (e1) {}
    try { await faceMetaStockLoad(r.costId, t, seq); } catch (e2) {}
  }
}
async function faceMetaStockLoad(p, t, seq) {
  if (seq === undefined) seq = FACE.metaSeq;
  var stale = function () { return seq !== FACE.metaSeq; };
  if (!t || !t.dbId || stale()) return;
  var tm = await window.sb.from('treatment_materials').select('item_id').eq('owner_id', currentUser.id).eq('treatment_id', t.dbId);
  var ids = ((tm && !tm.error && tm.data) || []).map(function (x) { return x.item_id; });
  if (!ids.length) return;
  var it = await window.sb.from('inventory_items').select('id, name, unit').eq('owner_id', currentUser.id).in('id', ids);
  var items = ((it && !it.error && it.data) || []).filter(function (x) { return faceC().unitMatches(x.unit, t.face_unit); });
  if (!items.length || stale()) return;
  var bt = await window.sb.from('inventory_batches').select('id, item_id, lot, expiry_date, quantity')
    .eq('owner_id', currentUser.id).in('item_id', items.map(function (x) { return x.id; })).eq('is_finished', false).gt('quantity', 0)
    .order('expiry_date', { ascending: true, nullsFirst: false });
  var bs = ((bt && !bt.error && bt.data) || []).filter(function (b) { return b.lot || b.expiry_date; });
  var sel = document.getElementById(p + '_stk'), grp = document.getElementById(p + '_stkG');
  if (!bs.length || !sel || !grp || stale()) return;
  var name = {}; items.forEach(function (x) { name[x.id] = x.name; });
  var h = '<option value="">—</option>';
  bs.forEach(function (b) {
    h += '<option value="' + faceEsc(b.id) + '" data-lot="' + faceEsc(b.lot || '') + '" data-exp="' + faceEsc(b.expiry_date || '') + '">'
      + faceEsc(name[b.item_id] || '') + (b.lot ? ' — LOT ' + faceEsc(b.lot) : '') + (b.expiry_date ? ' — ' + faceEsc(b.expiry_date) : '') + '</option>';
  });
  sel.innerHTML = h; grp.style.display = '';
}
function faceMetaStock(p) {
  var sel = document.getElementById(p + '_stk'); if (!sel) return;
  var o = sel.options[sel.selectedIndex]; if (!o || !o.value) return;
  var l = document.getElementById(p + '_lot'), e = document.getElementById(p + '_exp');
  if (l) l.value = o.getAttribute('data-lot') || ''; if (e) e.value = o.getAttribute('data-exp') || '';
  (FACE.saving || []).forEach(function (r) { if (r.costId === p) r.metaTouched = true; });
  faceMetaHint(p);
}
/* قيمةُ سطرٍ للعرض: الدفعةُ والتاريخ لاتينيّان (bdi ltr، والتاريخُ بصيغة الصفحة)، والتمديدُ والطريقةُ نصٌّ عربي باتجاهه */
function faceMetaValHtml(l) {
  if (l.k === 'exp') return '<bdi dir="ltr">' + faceEsc(typeof fmtDNum === 'function' ? fmtDNum(l.value) : l.value) + '</bdi>';
  if (l.k === 'lot') return '<bdi dir="ltr">' + faceEsc(l.value) + '</bdi>';
  return '<bdi>' + faceEsc(l.value) + '</bdi>';
}
/* عرضُ الجلسة: بياناتُ منتجها، وما خُصم لها من المخزون (بدفعته)، وزرُّ التعديل */
function faceMetaViewHtml(s) {
  if (!s || !FACE.m252) return '';
  var C = faceC(), lines = C.metaLines(s.face_meta || null, false), mov = FACE.mov[s.id];
  if (mov === undefined) { FACE.mov[s.id] = 'loading'; faceMovLoad(s.id); }
  var h = '<div class="face-metav"><div class="face-sec-title">بيانات المنتج</div><div class="face-metav-p" data-i18n-skip>' + faceEsc(s.type || '') + '</div>';
  if (lines.length) h += lines.map(function (l) { return '<div class="face-metav-l"><span class="face-metav-k" data-face-mk="' + l.k + '">' + faceEsc(l.label) + '</span> ' + faceMetaValHtml(l)
    + (l.k === 'exp' && C.metaExpired(s.face_meta, s.date) ? ' <b class="face-meta-bad">⚠️ <span>منتهية قبل تاريخ الجلسة</span></b>' : '') + '</div>'; }).join('');
  else h += '<div class="face-empty">لم تُسجَّل الدفعة ولا التمديد لهذه الجلسة.</div>';
  if (Array.isArray(mov) && mov.length) {
    h += '<div class="face-metav-l"><span class="face-metav-k">خُصم من المخزون</span> ' + mov.map(function (m) {
      return '<span data-i18n-skip>' + faceEsc(m.name) + ' <bdi dir="ltr">' + C.fmtAmount(m.qty) + (m.unit ? ' ' + faceEsc(m.unit) : '') + '</bdi>' + (m.lot ? ' — LOT <bdi dir="ltr">' + faceEsc(m.lot) + '</bdi>' : '') + (m.exp ? ' — <bdi dir="ltr">' + faceEsc(m.exp) + '</bdi>' : '') + '</span>';
    }).join(' · ') + '</div>';
  }
  if (faceWritable()) h += '<button type="button" class="hist-btn face-metav-ed" data-sub-write data-face-act="meta">✏️ تعديل بيانات المنتج</button>';
  return h + '</div>';
}
/* ما خُصم من المخزون للجلسة — حركاتُ الاستهلاك بدفعاتها (قراءةٌ فقط؛ مرّةً لكل جلسة) */
async function faceMovLoad(sid) {
  var out = [];
  try {
    var mv = await window.sb.from('inventory_movements').select('item_id, batch_id, change').eq('owner_id', currentUser.id).eq('session_id', sid).lt('change', 0);
    var rows = (mv && !mv.error && mv.data) || [];
    if (rows.length) {
      var iIds = rows.map(function (r) { return r.item_id; }), bIds = rows.map(function (r) { return r.batch_id; }).filter(Boolean);
      var it = await window.sb.from('inventory_items').select('id, name, unit').eq('owner_id', currentUser.id).in('id', iIds);
      var bt = bIds.length ? await window.sb.from('inventory_batches').select('id, lot, expiry_date').eq('owner_id', currentUser.id).in('id', bIds) : { data: [] };
      var I = {}, B = {}; ((it && it.data) || []).forEach(function (x) { I[x.id] = x; }); ((bt && bt.data) || []).forEach(function (x) { B[x.id] = x; });
      var acc = {};
      rows.forEach(function (r) {
        var k = r.item_id + '|' + (r.batch_id || ''), b = r.batch_id ? B[r.batch_id] : null, i = I[r.item_id] || {};
        if (!acc[k]) acc[k] = { name: i.name || '', unit: i.unit || '', qty: 0, lot: (b && b.lot) || '', exp: (b && b.expiry_date) || '' };
        acc[k].qty += -Number(r.change) || 0;
      });
      out = Object.keys(acc).map(function (k) { return acc[k]; });
    }
  } catch (e) { out = []; }
  FACE.mov[sid] = out;
  if (FACE.view === sid && out.length) faceRender();
}
/* تعديلُ بيانات منتج جلسةٍ محفوظة (تُكمَل الدفعةُ بعد الإنجاز، أو يُصحَّح خطأ) */
function faceMetaOpen(sid) {
  if (!FACE.m252 || !faceWritable()) return;
  if (window.SyDentSub && window.SyDentSub.blockReadOnly()) return;
  var s = faceSessions().filter(function (x) { return x.id === sid; })[0]; if (!s) return;
  var unit = (s.face_points[0] && s.face_points[0].u) || 'u';
  FACE.metaEdit = { id: s.id, unit: unit, date: s.date || '', key: s.treatment_key };
  var seq = ++FACE.metaSeq;
  document.getElementById('faceMetaTitle').textContent = s.type || '';
  document.getElementById('faceMetaRows').innerHTML = faceMetaFieldsHtml('faceMe', unit, s.face_meta || null);
  openModal('faceMetaModal');
  faceMetaHint('faceMe');
  var t = faceTx(s.treatment_key); if (t) faceMetaStockLoad('faceMe', t, seq).catch(function () {});
}
async function _faceMetaSave_inner() {
  if (window.SyDentSub && window.SyDentSub.blockReadOnly()) return;
  var E = FACE.metaEdit; if (!E) { closeModal('faceMetaModal'); return; }
  var s = faceSessions().filter(function (x) { return x.id === E.id; })[0];
  if (!s) { FACE.metaEdit = null; closeModal('faceMetaModal'); showToast('⚠️ الجلسة لم تعد موجودة'); return; }
  var C = faceC(), mc = C.metaClean(faceMetaRead('faceMe'), E.unit);
  if (!mc.ok) { showToast('⚠️ ' + mc.msg); var f = document.getElementById('faceMe_' + mc.field); if (f && f.focus) f.focus(); return; }
  if ((s.status || 'completed') === 'completed' && C.metaExpired(mc.meta, s.date)
      && !await SyDialog.confirm({ message: '⚠️ الصلاحية (' + mc.meta.exp + ') منتهية قبل تاريخ الجلسة. المتابعة بالحفظ؟', confirmText: 'حفظ رغم ذلك', danger: true })) return;
  var res;
  try { res = await window.sb.from('ledger_sessions').update({ face_meta: mc.meta }).eq('id', s.id).eq('doctor_id', currentUser.id).select('id, face_meta').maybeSingle(); }
  catch (eU) { res = { error: { message: (eU && eU.message) || 'تعذّر الاتصال' } }; }
  if (!res || res.error || !res.data) { showToast('⚠️ لم تُحفظ بيانات المنتج — ' + ((res && res.error && res.error.message) || 'الجلسة غير موجودة')); return; }
  var old = s.face_meta || null;
  s.face_meta = res.data.face_meta || null;
  if (window.logAudit) {
    window.logAudit('session.update', { entityId: s.id, patientId: patientId, patientName: (patient && patient.name) || '',
      description: 'تعديل بيانات منتج جلسة الوجه: ' + (s.type || ''), oldValue: { meta: old }, newValue: { meta: s.face_meta } });
  }
  FACE.metaEdit = null; closeModal('faceMetaModal'); faceRender();
  showToast('✅ حُفظت بيانات المنتج');
}
var faceMetaSave = (typeof ppGuarded === 'function') ? ppGuarded('faceMetaSave', _faceMetaSave_inner, 'جارٍ الحفظ…') : _faceMetaSave_inner;
/* تلميحُ تسمية المنتج: ما زال علاجٌ جاهز باسمه العام (بوتوكس · فيلر…) ⇒ سطرٌ يدلّ على صفحة العلاجات؛
   وحداتُ التوكسين لا تتساوى بين الماركات، فالاسمُ التجاري جزءٌ من السجل */
function faceBrandTipHtml(prods) {
  var C = faceC(), gen = {};
  C.TEMPLATES.forEach(function (t) { gen[t.treatment_key] = t.name; });
  var left = prods.filter(function (t) { return gen[t.id] && t.name === gen[t.id]; });
  if (!left.length) return '';
  return '<div class="face-tip" data-sub-write>💡 <span>سمِّ كل منتج باسمه التجاري (مثل Botox أو Dysport أو Juvéderm Voluma) من</span> <a href="treatments.html">صفحة العلاجات</a><span>، أو أضف لكل ماركة علاجاً مستقلاً — وحدات التوكسين لا تتساوى بين الماركات.</span></div>';
}

(function () {
  function wire() {
    var body = document.getElementById('faceBody');
    if (body && !body.__faceWired) {
      body.__faceWired = true;
      body.addEventListener('click', faceOnClick);
      body.addEventListener('click', faceBubAfterClick);   /* بعد faceOnClick: الرسمُ الجديد قائم */
      body.addEventListener('pointerover', faceBubOver);
      body.addEventListener('pointerout', faceBubOut);
      body.addEventListener('pointerdown', faceBubDown);
      body.addEventListener('focusin', faceBubFocus);
      body.addEventListener('focusout', faceBubBlur);
      body.addEventListener('input', faceOnInput);
      body.addEventListener('change', faceOnChange);
      body.addEventListener('keydown', faceOnKey);
    }
    var rowsEl = document.getElementById('faceSaveRows');
    if (rowsEl && !rowsEl.__faceWired) { rowsEl.__faceWired = true; rowsEl.addEventListener('input', faceSaveInput); }
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', wire); else wire();
})();
