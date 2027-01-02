/* ═══════════════════════════════════════════════════════════════════════
   SyDent — pp-modules.js: الوحدات المستخرَجة من patient-profile.html
   (مشروع تفكيك الملفات الوحشية — بدأ 26 تموز 2026)
   ─────────────────────────────────────────────────────────────────────
   عقد الملف (ملزم لكل استخراج — راجع وثيقة التسليم):
   • سكربت كلاسيكي بالنطاق العام: نفس دلالات الكتلة المضمّنة حرفياً
     (غير strict — دوال ومتغيرات top-level تصير globals كما كانت).
   • تعريفات صِرفة فقط: صفر تنفيذ top-level (لا نداءات ولا لمس DOM ولا
     مستمعات خارج أجسام الدوال). يُحمَّل بالـhead قبل الكتلة الرئيسية،
     فتكون كل التعريفات المستخرَجة قائمة قبل أي init أو onclick.
   • كل نقل يُبرهَن بإعادة تركيب بايتية: (الملف بعد القص + الكتلة
     المنقولة) = الملف قبل القص حرفياً، ويُثبَت أن الكتلة تعريفات صرفة
     وأن كل معرّف فيها كان مُعلَناً مرة واحدة بالضبط قبل النقل.
   • الطبقة المالية (توزيع الدفعات وإعادة توزيعها ودوالها الكانونية
     ومراياها) لا تُنقل إلى هنا إطلاقاً — تبقى بمواضعها التي يقرؤها
     حارسا critical-logic وmirrors بالاسم.
   • التسجيل: قائمة أصول cache-bust.sh (3 مواضع) · حارس الترتيب في
     check-cdn-order.sh · الكاش SWR وقت التشغيل بالمفتاح الكامل شامل
     ?v= — تكافؤ حرفي مع supabase-init.js، ولا مكان له بقوائم تسخين
     sw.js (تلك للأصول ذات الأسماء المرقّمة الثابتة حصراً).
   ═══════════════════════════════════════════════════════════════════════ */
/* ═══ v284 — قفلُ الأزرار الكاتبة (ppBusy) ══════════════════════════════════
   بطاقةُ المريض: من 71 دالةً تكتب بالقاعدة كانت واحدةٌ فقط (savePayment) تقفل
   زرَّها؛ نقرةٌ مزدوجة على «حفظ الجلسة» = جلستان = ذمّةٌ مكرَّرة. الغلافُ يُطبَّق
   على المعالجات المربوطة بأزرار: قفلٌ بالمفتاح (الاسم + أول وسيط) + تعطيلُ الزر
   الذي أطلق الحدث + نصُّ انشغال، والاستعادةُ بـfinally مهما كانت النتيجة. */
var _ppInFlight = {};
function ppBusyStart(key, label) {
  if (_ppInFlight[key]) return null;
  var btn = null;
  try {
    var ev = window.event;
    var t = ev && (ev.currentTarget || ev.target);
    if (t && t.closest) btn = t.closest('button');
  } catch (_) {}
  if (!btn && document.activeElement && document.activeElement.tagName === 'BUTTON') btn = document.activeElement;
  _ppInFlight[key] = true;
  var old = btn ? btn.textContent : '';
  if (btn) {
    btn.disabled = true;
    if (label) btn.textContent = (old.trim().length <= 3 || /^[^\w\u0600-\u06FF]*$/.test(old.trim())) ? '⏳' : label;
  }
  return function () { delete _ppInFlight[key]; if (btn) { btn.disabled = false; btn.textContent = old; } };
}
function ppGuarded(name, inner, label) {
  return async function () {
    var k = name + ((arguments.length && (typeof arguments[0] === 'string' || typeof arguments[0] === 'number')) ? ':' + arguments[0] : '');
    var done = ppBusyStart(k, label);
    if (!done) return;
    var cl = (typeof chartLogBegin === 'function') ? chartLogBegin(name) : null, res;   /* سجلُّ المخطط (pp-dental.js) — للأفعال المذكورة بـCHART_LOG وحدها */
    try { res = await inner.apply(this, arguments); return res; }
    finally { done(); if (cl) chartLogEnd(cl, res === 'partial'); }
  };
}


/* ─────────────────────────────────────────────────────────────────────
   [استخراج ١ — 26 تموز 2026] وحدة ربط العائلة، منقولة حرفياً (بايت-بايت)
   من patient-profile.html — البرهان بإعادة التركيب داخل كومِت النقل.
   ───────────────────────────────────────────────────────────────────── */
/* ═══ Backlog #6 (M94): family/household linking — navigation only ═══
   patients.family_id = free-grouping uuid (nullable). Finances stay 100%
   individual; the financial guarantor concept is deliberately deferred
   (it touches FIFO). Link algorithm is merge-safe across 5 cases. */
var familyCache = null;    // members of the current family — null = not fetched
var famCandidates = [];    // link-modal candidate list

function _famIsMissingColErr(e){
  return !!(e && (e.code === '42703' || e.code === 'PGRST204') &&
    String(e.message || '').indexOf('family_id') !== -1);
}
function _famSeqOf(id){
  var i = (patients || []).findIndex(function(p){ return p.id === id; });
  return i === -1 ? '' : '#' + (i + 1);
}
function _famNorm(s){
  return String(s || '').replace(/[أإآ]/g,'ا').replace(/ة/g,'ه').replace(/ى/g,'ي')
    .replace(/ـ/g,'').replace(/\s+/g,' ').trim().toLowerCase();
}
function _famUnlinkedHint(bar, unBtn, cnt){
  bar.innerHTML = '<span style="font-size:12.5px;color:var(--text2);">غير مرتبط بعائلة — اربط الأخوة/الأهل للتنقّل السريع بينهم.</span>';
  if (unBtn) unBtn.style.display = 'none';
  if (cnt) cnt.textContent = '';
}
async function renderFamily(){
  var card = document.getElementById('familyCard');
  var bar  = document.getElementById('familyBar');
  var unBtn = document.getElementById('famUnlinkBtn');
  var cnt  = document.getElementById('familyCount');
  if (!card || !bar) return;
  var fid = patient && patient.family_id;
  if (!fid) { familyCache = []; _famUnlinkedHint(bar, unBtn, cnt); return; }
  var r = await window.sb.from('patients').select('id,name,family_id')
    .eq('doctor_id', currentUser.id).eq('family_id', fid).order('created_at', { ascending: true });
  if (r.error) { _famUnlinkedHint(bar, unBtn, cnt); return; }
  var members = r.data || [];
  familyCache = members;
  if (members.length <= 1) { _famUnlinkedHint(bar, unBtn, cnt); return; }   /* defensive: orphan family of one */
  if (cnt) cnt.textContent = '(' + members.length + ')';
  if (unBtn) unBtn.style.display = '';
  var html = '';
  members.forEach(function(m){
    if (m.id === patientId) {
      html += '<span class="fam-chip me"><span class="fam-seq">' + escapeHtml(_famSeqOf(m.id)) + '</span>' + escapeHtml(m.name || '—') + '</span>';
    } else {
      html += '<a class="fam-chip" href="patient-profile.html?id=' + encodeURIComponent(m.id) + '" title="فتح ملف ' + escapeHtml(m.name || '') + '">'
            + '<span class="fam-seq">' + escapeHtml(_famSeqOf(m.id)) + '</span>' + escapeHtml(m.name || '—') + '</a>';
    }
  });
  bar.innerHTML = html;
}
async function openFamilyLinkModal(){
  var r = await window.SyDentFetchAll(function(){ return window.sb.from('patients').select('id,name,phone,family_id')
    .eq('doctor_id', currentUser.id).order('name', { ascending: true }); });
  if (r.error) {
    if (_famIsMissingColErr(r.error)) showToast('⚠️ يلزم تطبيق Migration 94 لتفعيل ربط العائلة');
    else showToast('⚠️ ' + r.error.message);
    return;
  }
  var myFid = patient && patient.family_id;
  famCandidates = (r.data || []).filter(function(p){
    if (p.id === patientId) return false;                    /* never self */
    if (myFid && p.family_id === myFid) return false;        /* already family */
    return true;
  });
  document.getElementById('famSearch').value = '';
  famRenderCands(famCandidates);
  document.getElementById('famLinkModal').style.display = 'flex';
}
function famRenderCands(list){
  var box = document.getElementById('famCandList');
  if (!list.length) { box.innerHTML = '<div style="text-align:center;color:var(--text2);font-size:12.5px;padding:18px 0;">لا نتائج</div>'; return; }
  var html = '';
  list.slice(0, 60).forEach(function(p){
    html += '<div onclick="linkToFamily(\'' + escapeHtml(p.id) + '\')" style="display:flex;align-items:center;gap:8px;padding:8px 10px;border:1px solid var(--border);border-radius:8px;margin-bottom:6px;cursor:pointer;background:var(--bg3);">'
          + '<span class="fam-seq">' + escapeHtml(_famSeqOf(p.id)) + '</span>'
          + '<span style="font-weight:700;font-size:13px;color:var(--text);">' + escapeHtml(p.name || '—') + '</span>'
          + (p.phone ? '<span style="font-size:11.5px;color:var(--text2);margin-inline-start:auto;">' + escapeHtml(p.phone) + '</span>' : '')
          + (p.family_id ? '<span style="font-size:10.5px;color:var(--purple);font-weight:800;">ضمن عائلة</span>' : '')
          + '</div>';
  });
  if (list.length > 60) html += '<div style="text-align:center;color:var(--text2);font-size:11.5px;">أُظهرت أول 60 نتيجة — ضيّق البحث</div>';
  box.innerHTML = html;
}
function famFilter(){
  var q = _famNorm(document.getElementById('famSearch').value);
  if (!q) { famRenderCands(famCandidates); return; }
  famRenderCands(famCandidates.filter(function(p){
    return _famNorm(p.name).indexOf(q) !== -1 || String(p.phone || '').indexOf(q) !== -1;
  }));
}
var linkToFamily = ppGuarded('linkToFamily', _linkToFamily_inner, 'جارٍ الحفظ…');   /* v284: قفل + انشغال */
async function _linkToFamily_inner(otherId) {
  var other = famCandidates.find(function(p){ return p.id === otherId; });
  if (!other) return;
  var myFid = (patient && patient.family_id) || null;
  var otherFid = other.family_id || null;
  var err = null;
  if (myFid && otherFid && myFid === otherFid) { /* already linked (filtered, but defensive) */ }
  else if (myFid && otherFid) {
    /* merge: adopt the other's ENTIRE family into mine — families never split */
    var rA = await window.sb.from('patients').update({ family_id: myFid })
      .eq('doctor_id', currentUser.id).eq('family_id', otherFid);
    err = rA.error;
  } else if (myFid && !otherFid) {
    var rB = await window.sb.from('patients').update({ family_id: myFid })
      .eq('doctor_id', currentUser.id).eq('id', otherId);
    err = rB.error;
  } else if (!myFid && otherFid) {
    var rC = await window.sb.from('patients').update({ family_id: otherFid })
      .eq('doctor_id', currentUser.id).eq('id', patientId);
    if (!rC.error) patient.family_id = otherFid;
    err = rC.error;
  } else {
    var newFid = (window.crypto && crypto.randomUUID) ? crypto.randomUUID()
      : 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, function(c){
          var rr = Math.random()*16|0; return (c === 'x' ? rr : (rr&0x3|0x8)).toString(16);
        });
    var rD = await window.sb.from('patients').update({ family_id: newFid })
      .eq('doctor_id', currentUser.id).in('id', [patientId, otherId]);
    if (!rD.error) patient.family_id = newFid;
    err = rD.error;
  }
  if (err) {
    if (_famIsMissingColErr(err)) showToast('⚠️ يلزم تطبيق Migration 94 لتفعيل ربط العائلة');
    else showToast('⚠️ ' + err.message);
    return;
  }
  if (window.logAudit) window.logAudit('family.link', {
    patientId: patientId, patientName: (patient && patient.name) || '',
    description: 'ربط بعائلة مع: ' + (other.name || '')
  });
  document.getElementById('famLinkModal').style.display = 'none';
  showToast('✅ تم الربط بالعائلة');
  renderFamily();
}
var unlinkFromFamily = ppGuarded('unlinkFromFamily', _unlinkFromFamily_inner, '⏳');   /* v284: قفل + انشغال */
async function _unlinkFromFamily_inner() {
  var fid = patient && patient.family_id;
  if (!fid) return;
  if (!await SyDialog.confirm({ message: 'فكّ ربط هذا المريض عن العائلة؟ (لا يؤثر على أي بيانات مالية أو سريرية)', danger: false })) return;
  var r = await window.sb.from('patients').update({ family_id: null })
    .eq('doctor_id', currentUser.id).eq('id', patientId);
  if (r.error) { showToast('⚠️ ' + r.error.message); return; }
  patient.family_id = null;
  /* orphan collapse: a family of one is meaningless — clear the last remaining member too */
  var rest = await window.sb.from('patients').select('id')
    .eq('doctor_id', currentUser.id).eq('family_id', fid);
  if (!rest.error && rest.data && rest.data.length === 1) {
    await window.sb.from('patients').update({ family_id: null })
      .eq('doctor_id', currentUser.id).eq('id', rest.data[0].id);
  }
  if (window.logAudit) window.logAudit('family.unlink', {
    patientId: patientId, patientName: (patient && patient.name) || '',
    description: 'فك ربط المريض عن العائلة: ' + ((patient && patient.name) || ''), oldValue: { family_id: fid }
  });
  showToast('↩️ فُكّ الربط عن العائلة');
  renderFamily();
}
/* ═══ end family linking ═══ */

/* ─────────────────────────────────────────────────────────────────────
   [استخراج ٢ — 26 تموز 2026] قوالب سجل الزرعات (M99) + القوالب السريرية
   (Backlog #9 / M95) — وحدتان متجاورتان نُقلتا كقصّة واحدة حرفياً
   (بايت-بايت) من patient-profile.html — البرهان بإعادة التركيب.
   ───────────────────────────────────────────────────────────────────── */
/* ═══ قوالب سجل الزرعات (Migration 99) — نظير post_op_templates حرفياً ═══
   قوالب المالك المشتركة عبر كل المرضى. طبقة توثيق فقط: صفر كتابة مالية.
   الحمولة = المواصفة القابلة لإعادة الاستخدام (ماركة/Ref/قطر/طول/ملاحظات)؛
   Lot # والتواريخ مستثناة (خاصة بكل سجل). CRUD غير مُدقّق (نظير postop). */
async function loadImplantTemplates() {
  if (!currentUser) return;
  try {
    var res = await window.sb.from('implant_templates')
      .select('id, name, brand, ref_no, diameter, length, notes, created_at')
      .eq('owner_id', currentUser.id)
      .order('created_at', { ascending: false });
    if (!res.error && res.data) IMPLANT_TEMPLATES = res.data;
  } catch (e) { /* graceful (pre-M99) */ IMPLANT_TEMPLATES = []; }
}

function implantPopulateTemplatePicker() {
  var sel = document.getElementById('implantTemplatePick');
  if (!sel) return;
  var opts = '<option value="">— بلا قالب —</option>';
  IMPLANT_TEMPLATES.forEach(function(t){
    opts += '<option value="' + t.id + '">' + escapeHtml(t.name) + '</option>';
  });
  sel.innerHTML = opts;
  sel.value = '';
}

function implantApplyTemplate(tid) {
  if (!tid) return;
  var tpl = null;
  for (var i=0;i<IMPLANT_TEMPLATES.length;i++) if (IMPLANT_TEMPLATES[i].id === tid) { tpl = IMPLANT_TEMPLATES[i]; break; }
  if (!tpl) return;
  // نملأ المواصفة فقط — Lot # والتواريخ تبقى فارغة (خاصة بكل زرعة فيزيائية).
  var _sb = document.getElementById('ilBrand');    if (_sb) _sb.value = tpl.brand || '';
  var _sr = document.getElementById('ilRef');      if (_sr) _sr.value = tpl.ref_no || '';
  var _sd = document.getElementById('ilDiameter'); if (_sd) _sd.value = (tpl.diameter !== null && tpl.diameter !== undefined) ? tpl.diameter : '';
  var _sl = document.getElementById('ilLength');   if (_sl) _sl.value = (tpl.length !== null && tpl.length !== undefined) ? tpl.length : '';
  var _sn = document.getElementById('ilNotes');    if (_sn && tpl.notes) _sn.value = tpl.notes;
}

async function openImplantTemplatesModal() {
  if (!IMPLANT_TEMPLATES.length) { try { await loadImplantTemplates(); } catch(e){} }
  renderImplantTemplatesList();
  openModal('implantTemplatesModal');
}

function renderImplantTemplatesList() {
  var el = document.getElementById('implantTemplatesList');
  if (!el) return;
  if (!IMPLANT_TEMPLATES.length) {
    el.innerHTML = '<div style="text-align:center;padding:24px;color:var(--text2);">'
      + '<div style="font-size:30px;">🦴</div>'
      + '<div style="margin-top:8px;font-size:13px;">لا قوالب بعد. أنشئ قالباً لإعادة استخدامه مع أي مريض.</div></div>';
    return;
  }
  el.innerHTML = IMPLANT_TEMPLATES.map(function(t){
    var spec = [];
    if (t.brand) spec.push(escapeHtml(t.brand));
    var dim = '';
    if (t.diameter !== null && t.diameter !== undefined && t.diameter !== '') dim += '⌀' + escapeHtml(String(t.diameter));
    if (t.length !== null && t.length !== undefined && t.length !== '') dim += (dim ? '×' : '') + escapeHtml(String(t.length));
    if (dim) spec.push(dim + ' مم');
    if (t.ref_no) spec.push('Ref: ' + escapeHtml(t.ref_no));
    var specLine = spec.length ? '<span dir="ltr" style="unicode-bidi:isolate;">' + spec.join(' — ') + '</span>' : '';
    return '<div style="border:1px solid var(--border);border-radius:10px;padding:12px 14px;margin-bottom:10px;background:var(--bg2);display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap;">'
      + '<div style="flex:1;min-width:0;">'
        + '<div style="font-weight:700;color:var(--text);">' + escapeHtml(t.name) + '</div>'
        + '<div style="font-size:12px;color:var(--text2);margin-top:3px;">' + (specLine ? specLine : '<span style="opacity:.6;">— بلا مواصفة —</span>') + '</div>'
      + '</div>'
      + '<div class="sy-acts">'
        + '<button class="sy-act" onclick="openImplantTemplateEdit(\'' + t.id + '\')">✏️ تعديل</button>'
        + '<button class="sy-act sy-act-danger" onclick="deleteImplantTemplate(\'' + t.id + '\')">🗑️ حذف</button>'
      + '</div>'
    + '</div>';
  }).join('');
}

function openImplantTemplateEdit(id) {
  _implantEditingTemplateId = id || null;
  var tpl = null;
  if (id) { for (var i=0;i<IMPLANT_TEMPLATES.length;i++) if (IMPLANT_TEMPLATES[i].id === id) { tpl = IMPLANT_TEMPLATES[i]; break; } }
  document.getElementById('implantTplTitle').textContent = tpl ? '✏️ تعديل قالب' : '🦴 قالب زرعة جديد';
  document.getElementById('implantTplName').value     = tpl ? (tpl.name || '') : '';
  document.getElementById('implantTplBrand').value    = tpl ? (tpl.brand || '') : '';
  document.getElementById('implantTplRef').value      = tpl ? (tpl.ref_no || '') : '';
  document.getElementById('implantTplDiameter').value = (tpl && tpl.diameter !== null && tpl.diameter !== undefined) ? tpl.diameter : '';
  document.getElementById('implantTplLength').value   = (tpl && tpl.length !== null && tpl.length !== undefined) ? tpl.length : '';
  document.getElementById('implantTplNotes').value    = tpl ? (tpl.notes || '') : '';
  var btn = document.getElementById('implantTplSaveBtn');
  if (btn) { btn.disabled = false; btn.textContent = 'حفظ القالب'; }
  openModal('implantTemplateEditModal');
}

async function saveImplantTemplate() {
  if (_saveImplantTplInFlight) return;
  var name  = (document.getElementById('implantTplName').value || '').trim();
  if (!name) { showToast('⚠️ اكتب اسم القالب'); return; }
  var brand  = (document.getElementById('implantTplBrand').value || '').trim();
  var refNo  = (document.getElementById('implantTplRef').value || '').trim();
  var diaRaw = parseFloat(document.getElementById('implantTplDiameter').value);
  var lenRaw = parseFloat(document.getElementById('implantTplLength').value);
  var notes  = (document.getElementById('implantTplNotes').value || '').trim();
  var payload = {
    name: name,
    brand: brand || null, ref_no: refNo || null,
    diameter: (diaRaw > 0) ? diaRaw : null, length: (lenRaw > 0) ? lenRaw : null,
    notes: notes || null
  };

  _saveImplantTplInFlight = true;
  var btn = document.getElementById('implantTplSaveBtn');
  if (btn) { btn.disabled = true; btn.textContent = 'جارٍ الحفظ…'; }
  try {
    if (_implantEditingTemplateId) {
      var upd = await window.sb.from('implant_templates')
        .update(payload)
        .eq('id', _implantEditingTemplateId).eq('owner_id', currentUser.id);
      if (upd.error) throw upd.error;
    } else {
      payload.owner_id = currentUser.id;
      var insr = await window.sb.from('implant_templates').insert(payload);
      if (insr.error) throw insr.error;
    }
    if (window.SyAudit) window.SyAudit.logTemplate(_implantEditingTemplateId ? 'template.edit' : 'template.create', 'قالب زرعة', name, _implantEditingTemplateId);
    _implantEditingTemplateId = null;
    closeModal('implantTemplateEditModal');
    await loadImplantTemplates();
    renderImplantTemplatesList();      // حدّث قائمة المودال إن كان مفتوحاً
    implantPopulateTemplatePicker();   // حدّث الـ dropdown بمودال الزرعة
    showToast('تم حفظ القالب ✓');
  } catch (e) {
    if (_isImplantTplTableMissing(e)) showToast('⚠️ يلزم Migration 99 لتفعيل قوالب الزرعات');
    else { console.error('saveImplantTemplate:', e); showToast('⚠️ تعذّر حفظ القالب'); }
  } finally {
    _saveImplantTplInFlight = false;
    if (btn) { btn.disabled = false; btn.textContent = 'حفظ القالب'; }
  }
}

var deleteImplantTemplate = ppGuarded('deleteImplantTemplate', _deleteImplantTemplate_inner, 'جارٍ الحذف…');   /* v285: قفل + انشغال */
async function _deleteImplantTemplate_inner(id) {
  var tpl = null;
  for (var i=0;i<IMPLANT_TEMPLATES.length;i++) if (IMPLANT_TEMPLATES[i].id === id) { tpl = IMPLANT_TEMPLATES[i]; break; }
  var nm = tpl ? tpl.name : 'هذا القالب';
  if (!await SyDialog.confirm({ message: 'حذف القالب «' + nm + '» نهائياً؟', danger: true })) return;
  try {
    var del = await window.sb.from('implant_templates').delete().eq('id', id).eq('owner_id', currentUser.id);
    if (del.error) throw del.error;
    if (window.SyAudit) window.SyAudit.logTemplate('template.delete', 'قالب زرعة', tpl && tpl.name, id);
    await loadImplantTemplates();
    renderImplantTemplatesList();
    implantPopulateTemplatePicker();
    showToast('تم حذف القالب');
  } catch (e) {
    if (_isImplantTplTableMissing(e)) showToast('⚠️ يلزم Migration 99 لتفعيل قوالب الزرعات');
    else { console.error('deleteImplantTemplate:', e); showToast('⚠️ تعذّر حذف القالب'); }
  }
}

/* ═══ Backlog #9 (M95): clinical note templates — OpenDental Quick Notes parity ═══
   Reusable templates for the session notes field. Literal clone of the proven
   post_op_templates layer, minus treatment_key. CRUD not audited (parity with
   post-op templates); the note itself stays covered by session.create. */
var SN_TEMPLATES = null;   // null = not fetched yet; [] = fetched (possibly empty)

function _snTplIsMissingTableErr(e){
  return !!(e && (e.code === '42P01' || e.code === 'PGRST205' ||
    String(e.message || '').indexOf('clinical_note_templates') !== -1));
}
async function snTplRefresh(){
  try {
    if (SN_TEMPLATES === null) {
      var res = await window.sb.from('clinical_note_templates')
        .select('id, name, body, created_at')
        .eq('owner_id', currentUser.id)
        .order('created_at', { ascending: false });
      if (res.error) return;            /* pre-M95: row stays hidden silently (#264) */
      SN_TEMPLATES = res.data || [];
    }
    ['snTplRow','snTplRow2'].forEach(function(id){
      var row = document.getElementById(id);
      if (row) row.style.display = '';  /* table reachable → show even with 0 templates (discoverability of 💾) */
    });
    snTplPopulate();
    snTplGlowSync();   /* covers programmatic default notes set before modal open */
  } catch (e) { /* graceful */ }
}
function snTplGlowSync(){
  /* UX (owner feedback): the save button lights up the moment the notes box
     has text, making the button↔textarea relationship obvious. */
  [['sNotes','snTplSaveBtn'],['toothNotes','snTplSaveBtn2']].forEach(function(pair){
    var ta = document.getElementById(pair[0]);
    var btn = document.getElementById(pair[1]);
    if (ta && btn) btn.classList.toggle('lit', ta.value.trim() !== '');
  });
}
function snTplPopulate(){
  var opts = '<option value="">— بلا قالب —</option>';
  (SN_TEMPLATES || []).forEach(function(t){
    opts += '<option value="' + t.id + '">' + escapeHtml(t.name) + '</option>';
  });
  ['snTplPick','snTplPick2'].forEach(function(id){
    var sel = document.getElementById(id);
    if (sel) { sel.innerHTML = opts; sel.value = ''; }
  });
}
function snTplApply(tid, taId){
  if (!tid) return;
  var tpl = (SN_TEMPLATES || []).find(function(t){ return t.id === tid; });
  if (!tpl) return;
  var ta = document.getElementById(taId || 'sNotes');
  var cur = ta.value.trim();
  /* append-safe (OpenDental Quick Notes): never overwrite what the doctor typed */
  ta.value = cur ? (cur + '\n' + (tpl.body || '')) : (tpl.body || '');
  snTplGlowSync();   /* .value assignment doesn't fire oninput */
}
var snTplSaveCurrent = ppGuarded('snTplSaveCurrent', _snTplSaveCurrent_inner, 'جارٍ الحفظ…');   /* v284: قفل + انشغال */
async function _snTplSaveCurrent_inner(taId, selId) {
  var body = document.getElementById(taId || 'sNotes').value.trim();
  if (!body) { showToast('⚠️ اكتب نص الملاحظة أولاً ثم احفظه كقالب'); return; }
  var name = await SyDialog.prompt({ title: 'اسم القالب', message: 'اكتب اسماً للقالب' });
  if (name === null) return;
  name = name.trim();
  if (!name) { showToast('⚠️ الاسم مطلوب'); return; }
  var res = await window.sb.from('clinical_note_templates')
    .insert({ owner_id: currentUser.id, name: name, body: body })
    .select().single();
  if (res.error) {
    if (_snTplIsMissingTableErr(res.error)) showToast('⚠️ يلزم تطبيق Migration 95 لتفعيل قوالب الملاحظات');
    else showToast('⚠️ ' + res.error.message);
    return;
  }
  if (window.SyAudit) window.SyAudit.logTemplate('template.create', 'قالب ملاحظة سريرية', name, res.data.id);
  SN_TEMPLATES = [res.data].concat(SN_TEMPLATES || []);   /* newest first — matches order() */
  snTplPopulate();
  var _sel = document.getElementById(selId || 'snTplPick');
  if (_sel) _sel.value = res.data.id;
  showToast('✅ حُفظ القالب «' + name + '»');
}
var snTplDeleteSelected = ppGuarded('snTplDeleteSelected', _snTplDeleteSelected_inner, 'جارٍ الحذف…');   /* v284: قفل + انشغال */
async function _snTplDeleteSelected_inner(selId) {
  var sel = document.getElementById(selId || 'snTplPick');
  var tid = sel && sel.value;
  if (!tid) { showToast('⚠️ اختر قالباً من القائمة أولاً'); return; }
  var tpl = (SN_TEMPLATES || []).find(function(t){ return t.id === tid; });
  if (!await SyDialog.confirm({ message: 'حذف القالب «' + ((tpl && tpl.name) || '') + '»؟ (لا يؤثر على أي ملاحظات محفوظة سابقاً)', danger: true })) return;
  var res = await window.sb.from('clinical_note_templates')
    .delete().eq('id', tid).eq('owner_id', currentUser.id);
  if (res.error) { showToast('⚠️ ' + res.error.message); return; }
  if (window.SyAudit) window.SyAudit.logTemplate('template.delete', 'قالب ملاحظة سريرية', tpl && tpl.name, tid);
  SN_TEMPLATES = (SN_TEMPLATES || []).filter(function(t){ return t.id !== tid; });
  snTplPopulate();
  showToast('🗑 حُذف القالب');
}
/* ═══ end clinical note templates ═══ */

/* ─────────────────────────────────────────────────────────────────────
   [استخراج ٣ — 26 تموز 2026] وضع التحديد المتعدد (M86) — نمط الجذع
   المُستبقى: التعريفات هنا، والتنفيذان top-level (علم الوضع + مستمع ESC)
   بقيا بالكتلة الرئيسية حرفياً بموضعيهما — العلامتان أدناه تحددان مكانيهما
   الأصليين، والبرهان بإعادة التركيب العكوس داخل كومِت النقل.
   ───────────────────────────────────────────────────────────────────── */
/* ═══════════════ M86: multi-select batch mode ═══════════════
   OpenDental parity: "select multiple teeth before clicking a procedure button —
   the program loops through each tooth and repeats the logic". One ledger session
   per tooth in a single save (M85.2 loop pattern). Financial statuses only
   (completed/planned) — non-billable multi-stamping already lives in exam mode.
   Palette restricted to whole-tooth treatments (whole/extraction/implant/
   crown_full); surface/root/bridge/spacer/socket/regional keep their dedicated
   flows. 22/12/2026: bridges and fixed-restoration services joined as UNITS — one session per
   unit, not per tooth (batchUnitKind). */
/* [الجذع المُستبقى بالكتلة الرئيسية: تهيئة علم الوضع window.__batchMode] */
/* شريط الخطوات المشترك بين الفحص الأولي والتحديد المتعدد: ما قبل `now` منجز، و`now` الحالية. */
function renderModeSteps(elId, labels, now) {
  var el = document.getElementById(elId);
  if (!el) return;
  el.innerHTML = labels.map(function(l, i){
    return '<li class="' + (i < now ? 'done' : (i === now ? 'now' : '')) + '">' + l + '</li>';
  }).join('');
}
var batchSel = [];                      // مواضع محددة {n, s} — السطح محلول لحظة النقر عبر examRouteSurface
var _batchGrp = 0;                     // نقرةٌ حدّدت أكثر من موضع (كلُّ الجذور) ⇒ معرّفٌ واحد فيتراجع عنها «تراجع» دفعةً
var batchSelectedKey = null;            // العلاج المختار من اللوحة (العلاج أولاً — تكافؤ الفحص الأولي)
var batchDefaultStatus = 'completed';   // chips الشريط (منجز/مخطط) — المودال يبقى الكلمة الأخيرة
var batchFu = false;                    // بند ٢ (21/12/2026): «🔁 متابعة» — النقرُ يحدّد أسناناً عليها علاجٌ بحاجة متابعة (لا علاجاً جديداً)

/* ── v712: فلترُ التصنيفات المشترك لشريطَي الفحص الأولي والتحديد المتعدد ──
   نفسُ شرائح مودال السن (⭐ المفضلة · 🔥 شائعة · ثم التصنيفات بترتيب TX_CAT_ORDER) فوق «علاجات العيادة»،
   فيُعرض تصنيفٌ واحد بدل كل العلاجات فوق بعضها (طلب المالك). الفلترُ عرضٌ صرف: لا يمسّ ما يُختار ولا ما يُحفظ،
   والعلاجُ المختار يبقى مختاراً إن بُدّلت الشريحة (السطرُ الرفيع يذكره دائماً). */
var modeTxTab = { exam: null, batch: null };
function _modeTxCat(t) {
  var c = t && t.category;
  return (c && c !== 'condition' && typeof TX_CAT_META !== 'undefined' && TX_CAT_META[c]) ? c : 'other';
}
function modeTxCommon(list) {
  var u = {}; try { if (typeof txUsage === 'function') u = txUsage() || {}; } catch (e) { u = {}; }
  var scored = list.filter(function(t){ return (u[t.id] || 0) > 0; });
  if (!scored.length) return list.slice();   // بلا استعمالٍ بعد ⇒ الكل (مرآةُ txFavorites بالمودال)
  scored.sort(function(a, b){ return (u[b.id] || 0) - (u[a.id] || 0); });
  return scored.slice(0, 8);
}
/* الشرائحُ الصالحة لهذه القائمة بترتيب عرضها: [[مفتاح, تسمية], …] */
function modeTxTabsOf(list) {
  var tabs = [], present = {};
  for (var i = 0; i < list.length; i++) present[_modeTxCat(list[i])] = 1;
  if (list.some(function(t){ return t.is_favorite; })) tabs.push(['starred', '⭐ المفضلة']);
  if (list.length) tabs.push(['fav', '🔥 شائعة']);
  var order = (typeof TX_CAT_ORDER !== 'undefined') ? TX_CAT_ORDER : [];
  for (var c = 0; c < order.length; c++) {
    if (order[c] === 'condition' || !present[order[c]]) continue;
    tabs.push([order[c], (typeof TX_CAT_META !== 'undefined' && TX_CAT_META[order[c]]) || order[c]]);
  }
  return tabs;
}
function modeTxResolve(mode, list) {
  var tabs = modeTxTabsOf(list), cur = modeTxTab[mode];
  if (!tabs.some(function(x){ return x[0] === cur; })) modeTxTab[mode] = tabs.length ? tabs[0][0] : null;
  return tabs;
}
function modeTxFilter(mode, list) {
  var tab = modeTxTab[mode];
  if (tab === 'starred') return list.filter(function(t){ return t.is_favorite; });
  if (tab === 'fav' || !tab) return modeTxCommon(list);
  return list.filter(function(t){ return _modeTxCat(t) === tab; });
}
/* يرسم الشرائح ويعيد القائمة المفلترة. مفاتيحُ الشرائح من قائمةٍ مغلقة (starred/fav/TX_CAT_ORDER) فلا نصَّ حرّاً بالسمات. */
function modeTxRender(mode, list) {
  var tabs = modeTxResolve(mode, list);
  var el = document.getElementById(mode === 'exam' ? 'examTxTabs' : 'batchTxTabs');
  if (el) {
    el.innerHTML = tabs.map(function(x){
      return '<button type="button" class="tx-tab' + (modeTxTab[mode] === x[0] ? ' tx-tab-active' : '') + '" data-modetab="' + x[0] + '" '
           + 'onclick="modeTxSetTab(\'' + mode + '\',\'' + x[0] + '\')">' + x[1] + '</button>';
    }).join('');
  }
  return modeTxFilter(mode, list);
}
function modeTxSetTab(mode, cat) {
  modeTxTab[mode] = cat;
  if (mode === 'exam') renderExamBar(); else renderBatchPalette();
}

/* ── v712: السطرُ الرفيع المرافق للتمرير (#modeMini) ──
   الشريطان يبقيان مكانهما فوق المخطط (كانا sticky فغطّياه)، وهذا السطرُ وحده يلتصق بأعلى الشاشة:
   الوضع · الحالة · العلاج المختار · العدّاد + تغيير/تراجع/تطبيق/إنهاء. textContent حصراً. */
function modeMiniSync() {
  var sel = document.getElementById('modeMiniSel');
  if (!sel) return;
  var exam = window.__examMode === true, batch = window.__batchMode === true;
  if (!exam && !batch) return;
  var key = exam ? examSelectedKey : batchSelectedKey;
  var t = (key && typeof getTreatment === 'function') ? getTreatment(key) : null;
  var isCond = exam && key && (typeof isConditionKey === 'function') && isConditionKey(key);
  var stLbl = '';
  if (exam && !isCond) { for (var i = 0; i < EXAM_STATUSES.length; i++) if (EXAM_STATUSES[i].v === examStatus) stLbl = EXAM_STATUSES[i].l; }
  if (batch) { for (var j = 0; j < BATCH_STATUSES.length; j++) if (BATCH_STATUSES[j][0] === batchDefaultStatus) stLbl = BATCH_STATUSES[j][1]; }
  var parts = [exam ? '🩺 فحص أولي' : '☑️ تحديد متعدد'];
  if (batch && batchFu) { parts.push('🔁 متابعة'); t = null; }   /* بند ٢ */
  else {
    if (stLbl) parts.push(stLbl);
    parts.push(t ? t.name : 'اختر علاجاً من الشريط');
  }
  /* v715: كلُّ قطعةٍ عقدةُ نصٍّ مستقلة (والفاصلُ عقدةٌ بلا عربية) — محرّكُ الترجمة يطابق العقدةَ كاملةً، فالسطرُ الموصول
     كان يبقى عربياً كلَّه بالواجهة الإنجليزية لأن اسم العلاج بيانات. textContent للحاوية يبقى النصَّ الموصول نفسه. */
  if (document.createElement && document.createTextNode && sel.appendChild) {
    sel.textContent = '';
    for (var pi = 0; pi < parts.length; pi++) {
      if (pi) sel.appendChild(document.createTextNode(' · '));
      var ps = document.createElement('span'); ps.textContent = parts[pi]; sel.appendChild(ps);
    }
  } else sel.textContent = parts.join(' · ');
  var sw = document.getElementById('modeMiniSw');
  if (sw && sw.style) {
    sw.style.display = t ? 'inline-block' : 'none';
    sw.style.background = t ? (t.fill || '') : '';
  }
  var cnt = document.getElementById('modeMiniCount');
  if (cnt) cnt.textContent = exam ? ('وُسم: ' + examCount) : (batchFu ? ('علاجات: ' + batchFuBases().bases.length) : ('جلسات: ' + _batchMergedUnits().length));
}
function modeMiniJump() {
  var bar = document.getElementById(window.__examMode ? 'examBar' : 'batchBar');
  if (bar && bar.scrollIntoView) { try { bar.scrollIntoView({ behavior: 'smooth', block: 'start' }); } catch (e) { bar.scrollIntoView(); } }
}
function modeMiniUndo() { if (window.__examMode) examUndo(); else if (window.__batchMode) batchUndo(); }
function modeMiniExit() { if (window.__examMode) toggleExamMode(); else if (window.__batchMode) toggleBatchMode(); }

/* v712 (طلب المالك): «موجود مسبقاً — عيادتنا / عيادة أخرى» بجانب منجز/مخطط. الحالتان توثيقٌ على المخطط
   بلا جلسةٍ ولا تكلفة — نفسُ عقد المسار الفردي والفحص الأولي (البوابةُ المالية بحلقة الحفظ: completed/planned وحدهما). */
var BATCH_STATUSES = [
  ['completed', 'منجز'], ['planned', 'مخطط'],
  ['existing_current', 'موجود — من عيادتنا'], ['existing_other', 'موجود — من عيادة أخرى']
];
function batchIsDocStatus(s) { return s === 'existing_current' || s === 'existing_other'; }
function renderBatchStatusChips() {
  var sc = document.getElementById('batchStatusChips');
  if (!sc) return;
  sc.innerHTML = BATCH_STATUSES.map(function(o){
    return '<button type="button" class="exam-chip' + (batchDefaultStatus === o[0] ? ' selected' : '') + '" '
         + 'onclick="batchSetStatus(\'' + o[0] + '\')">' + o[1] + '</button>';
  }).join('');
  var dn = document.getElementById('batchDocNote');
  if (dn && dn.style) dn.style.display = batchIsDocStatus(batchDefaultStatus) ? '' : 'none';
  batchUnitSyncUI();
  modeMiniSync();
}
function batchSetStatus(s) {
  if (!BATCH_STATUSES.some(function(o){ return o[0] === s; })) return;
  if (batchIsDocStatus(s) && batchCurKind() === 'svc') return;
  batchDefaultStatus = s; renderBatchStatusChips();
}
/* مظهرُ مودال «تطبيق» حسب الحالة: «موجود مسبقاً» ⇒ توثيقٌ (زرُّ «حفظ» · تكلفةٌ صفرية مقفلة · بلا مخبر · حقولُ الجلسة مخفيّة بـCSS)،
   وغيرُها ⇒ يعود كما كان. يُنادى عند فتح المودال وعند كل تبديل حالةٍ فيه (pickStatus) وعند الخروج من الوضع. */
var _batchDocPrevCost = null, _batchApplyInfo = null;
function batchDocUi() {
  var step = document.getElementById('toothStep2');
  if (!step || !step.setAttribute) return;
  var on = window.__batchMode === true && batchIsDocStatus(pendingTreatStatus);
  var was = step.getAttribute('data-batch-doc') === '1';
  if (on) step.setAttribute('data-batch-doc', '1'); else step.removeAttribute('data-batch-doc');
  if (on === was && !_batchApplyInfo) { batchCostSync(); return; }
  var btn = document.querySelector ? document.querySelector('#toothFoot .btn-save-m') : null;
  if (btn && (on || was || _batchApplyInfo)) btn.textContent = on ? 'حفظ' : 'حفظ كجلسة';   /* كلُّ فتحةِ «تطبيق» تثبّت نصَّ الزر — لا يرث «حفظ» من توثيقٍ سابق */
  var costEl = document.getElementById('toothCost');
  if (costEl) {
    if (on && !was) { _batchDocPrevCost = costEl.value; costEl.value = '0'; }
    else if (!on && was && _batchDocPrevCost !== null) { costEl.value = _batchDocPrevCost; _batchDocPrevCost = null; }
  }
  if (window.__batchMode === true && _batchApplyInfo) {
    var info = _batchApplyInfo;
    var lab = document.getElementById('batchLabBtn');
    if (lab) lab.style.display = (!on && info.lab) ? 'inline-block' : 'none';
    var ttl = document.getElementById('toothStep2Title');
    if (ttl) ttl.textContent = on
      ? '📌 ' + info.name + ' — موجود مسبقاً على ' + info.n + ' ' + (info.n === 1 ? 'موضع' : 'مواضع') + ' · توثيق بلا تكلفة (' + info.list + ')'
      : '🦷 ' + info.name + ' — ' + info.n + ' ' + (info.n === 1 ? 'جلسة' : 'جلسات') + ' (' + info.list + ')';
  }
  batchCostSync();
}

/* 22/12/2026: المبلغُ المكتوب بنافذة «تطبيق» يُسجَّل لكل جلسة — سطرٌ تحت الحقل يقولها ويجمع (كان الطبيبُ يظنّه المجموع).
   عُقدٌ نصّيةٌ مستقلة ⇒ تُترجم كلٌّ وحدها. يُنادى عند الفتح وكتابةِ المبلغ وتبديلِ العملة أو الطبيب أو الحالة. */
function batchCostSync() {
  var el = document.getElementById('batchCostHint');
  if (!el) return;
  var n = (window.__batchMode === true && _batchApplyInfo && !batchIsDocStatus(pendingTreatStatus)) ? _batchApplyInfo.n : 0;
  el.textContent = '';
  if (n < 2) { el.style.display = 'none'; return; }
  var ce = document.getElementById('toothCost'), v = ce ? parseFloat(ce.value) : 0;
  var cur = (typeof curLblOf === 'function' && window.SyDentCurPick) ? curLblOf(window.SyDentCurPick.read('toothCost')) : '';
  var put = function (tag, x) { var e = document.createElement(tag); e.textContent = x; el.appendChild(e); };
  put('span', 'لكل جلسة');
  if (v > 0) {
    el.appendChild(document.createTextNode(' · '));
    put('span', 'المجموع');
    el.appendChild(document.createTextNode(': '));
    put('b', n + ' × ' + fmt(v) + ' = ' + fmt(n * v) + ' ' + cur);
  }
  el.style.display = '';
}

/* ═══ الجسورُ وخدماتُ التعويض الثابت بالتحديد المتعدد (طلب المالك 22/12/2026: «ليش ما عم يطلع الجسور» · «نسيت كمان إعادة إلصاق») ═══
   كلاهما وحدةٌ لا سنّ: التحديدُ = وحداتٌ {n: السن المنقور, s: 'WHOLE', unit: [أسنانها]} وجلسةٌ واحدة لكل وحدة.
   • الجسر: نقرةُ السن المفقود تحدّد الفجوةَ كلَّها ودعامتيها (findBridgeAbutments/resolveBridgeUnit نفسُهما)؛ نقرةُ السن القائم الملاصق
     لطرف جسرٍ محدّد تضيفه دعامةً (وثانيةً تزيله)؛ وجسران يتقاسمان دعامةً يصيران جسراً واحداً بدعامةٍ وسطية (تاجٌ واحد لا يحمل جسرين).
   • الخدمة (إعادة إلصاق · فك · إصلاح): نقرةُ سنٍّ عليه تعويضٌ قائم؛ وأيُّ سنٍّ من الجسر = الجسرُ كلُّه (SyBridgeSvc). جلسةٌ بلا رسم. */
function batchUnitKind(t) {
  if (!t) return '';
  if ((t.target_part || '') === 'bridge' || t.id === 'bridge') return 'bridge';
  return (window.SyBridgeSvc && window.SyBridgeSvc.isTreatment(t)) ? 'svc' : '';
}
function batchCurKind() { return (window.__batchMode === true && !batchFu && batchSelectedKey) ? batchUnitKind(getTreatment(batchSelectedKey)) : ''; }
function _batchRef(n) { return (typeof toothRef === 'function') ? toothRef(n) : String(n); }
function _batchTeeth(unit) { return unit.map(_batchRef).join('-'); }
/* «جسر 35-36-37» · «11 تاج» */
function batchUnitLabel(e) {
  if (e.unit.length > 1) return 'جسر ' + _batchTeeth(e.unit);
  return _batchRef(e.unit[0]) + ' ' + ((window.SyBridgeSvc && window.SyBridgeSvc.singleKind(e.unit[0])) || 'تعويض');
}
function _batchEntryLbl(e) { return e.unit ? batchUnitLabel(e) : _batchRef(e.n) + ' ' + _batchPosLbl(e.n, e.s); }
var _batchHist = [];   /* لقطةٌ قبل كل نقرةٍ على وحدة — «تراجع» يعيد آخرَها (إضافةُ دعامةٍ أو ضمُّ جسرين خطوةٌ واحدة) */
function _batchUnitSet(list) { _batchHist.push(batchSel.slice()); batchSel = list; batchSyncUI(); }
function _batchArch(n) { return UPPER_T.indexOf(n) >= 0 ? UPPER_T : (LOWER_T.indexOf(n) >= 0 ? LOWER_T : null); }
/* سببُ رفض وحدة جسر ('' = صالحة): يُفحص عند النقر وقبل فتح النافذة ولحظةَ الحفظ */
function batchBridgeWhy(unit, t) {
  var arch = unit.length ? _batchArch(unit[0]) : null;
  if (!arch) return 'الجسر التقليدي لا يُطبَّق على الأسنان اللبنية — البديل السريري: «حافظ مسافة»';
  var lo = arch.indexOf(unit[0]), gap = 0;
  for (var i = 0; i < unit.length; i++) {
    var n = unit[i];
    if (arch[lo + i] !== n) return 'أسنان الجسر غير متتابعة';
    var _imp = isImplant(n), _impW = _imp ? implantRetainerWhy(n) : '';   /* ج2 (27/12/2026): الزرعةُ الصالحة دعامةُ جسر */
    if (_impW) return _impW;
    if (isBridgeTooth(n)) return 'السن ' + _batchRef(n) + ' من جسرٍ مسجَّل — عدّله من نافذة السن';
    if (isExtracted(n)) gap++;
    else if (!_imp && !isEligibleAbutment(n)) return 'يحتاج الجسر سن سليم على كلا الجانبين';
  }
  if (!gap) return 'الجسر يُطبَّق على السن المفقود';
  if (isExtracted(unit[0]) || isExtracted(unit[unit.length - 1])) return 'يحتاج الجسر سن سليم على كلا الجانبين';
  return (typeof txDentitionOk === 'function' && t && !txDentitionOk(t, unit[0])) ? txDentitionMsg(t) : '';
}
/* الوحدةُ الأساسية لجسرٍ على هذه الفجوة (بلا دعاماتٍ مضافة): {unit} أو {why} — للتحديد المتعدد والفحص الأولي */
function bridgeUnitForGap(n, t) {
  pendingBridgeExtra = { mesial: 0, distal: 0 }; pendingBridgeCant = { mesial: 0, distal: 0 };
  var r = resolveBridgeUnit(n);
  if (!r) return { why: bridgeImplantRefusal(n) || 'يحتاج الجسر سن سليم على كلا الجانبين' };
  var why = batchBridgeWhy(r.unit, t);
  return why ? { why: why } : { unit: r.unit };
}
function batchUnitWhy(kind, e, t) {
  if (kind === 'bridge') return batchBridgeWhy(e.unit, t);
  var S = window.SyBridgeSvc, w = S.why(e.n);
  return w || (S.members(e.n).join(',') !== e.unit.join(',') ? 'تغيّرت أسنانُ التعويض — أعد تحديده' : '');
}
function _batchStanding(unit, atEnd) {   /* عددُ الدعامات المتتابعة عند طرف الوحدة */
  var c = 0;
  for (var i = 0; i < unit.length; i++) { if (isExtracted(unit[atEnd ? unit.length - 1 - i : i])) break; c++; }
  return c;
}
function batchBridgeClick(n, t) {
  var warn = function (m) { showToast('🌉 السن ' + _batchRef(n) + ': ' + m); };
  n = parseInt(n, 10);
  var hit = -1, i;
  for (i = 0; i < batchSel.length; i++) if (batchSel[i].unit.indexOf(n) !== -1) hit = i;
  if (hit >= 0) {
    var u = batchSel[hit].unit;
    if (isExtracted(n)) { _batchUnitSet(batchSel.filter(function (x, k) { return k !== hit; })); return; }
    var first = u[0] === n, last = u[u.length - 1] === n;
    if ((first && _batchStanding(u, false) > 1) || (last && _batchStanding(u, true) > 1)) {   /* دعامةٌ مضافة بالطرف ⇒ تُزال */
      _batchUnitSet(batchSel.map(function (x, k) { return k === hit ? { n: x.n, s: 'WHOLE', unit: first ? u.slice(1) : u.slice(0, -1) } : x; })); return;
    }
    showToast('🌉 السن ' + _batchRef(n) + ' دعامةٌ أساسية — انقر السن المفقود لإلغاء الجسر'); return;
  }
  var arch = _batchArch(n);
  if (!isExtracted(n)) {
    for (i = batchSel.length - 1; i >= 0 && arch; i--) {
      var v = batchSel[i].unit, at = arch.indexOf(n), a0 = arch.indexOf(v[0]);
      if (a0 < 0 || (at !== a0 - 1 && at !== a0 + v.length)) continue;
      var end = at > a0;
      var w = batchBridgeWhy(end ? v.concat([n]) : [n].concat(v), t);
      if (w) { warn(w); return; }
      _batchBridgePut(batchSel[i].n, end ? v.concat([n]) : [n].concat(v), i); return;
    }
    warn(isBridgeTooth(n) ? 'من جسرٍ مسجَّل — عدّله من نافذة السن' : 'الجسر يُحدَّد بالنقر على السن المفقود — ثم انقر السن الملاصق لطرفه لإضافة دعامة'); return;
  }
  var sup = (typeof supTxRefusal === 'function') ? supTxRefusal(n, t) : null; if (sup) { warn(sup); return; }
  if (isBridgeTooth(n)) { warn('من جسرٍ مسجَّل — عدّله من نافذة السن'); return; }
  if (!arch || isPrimaryTooth(n)) { warn('الجسر التقليدي لا يُطبَّق على الأسنان اللبنية — البديل السريري: «حافظ مسافة»'); return; }
  var r = bridgeUnitForGap(n, t);
  if (r.why) { warn(r.why); return; }
  _batchBridgePut(n, r.unit, -1);
}
/* يضع الوحدة (بدل at إن وُجد) ويضمّ ما يتقاسم معها سناً */
function _batchBridgePut(n, unit, at) {
  var arch = _batchArch(unit[0]), rest = batchSel.filter(function (x, k) { return k !== at; }), joined = false, again = true;
  while (again) {
    again = false;
    for (var i = 0; i < rest.length; i++) {
      if (!rest[i].unit.some(function (x) { return unit.indexOf(x) !== -1; })) continue;
      var ix = unit.concat(rest[i].unit).map(function (x) { return arch.indexOf(x); });
      unit = arch.slice(Math.min.apply(null, ix), Math.max.apply(null, ix) + 1);
      rest.splice(i, 1); joined = again = true; break;
    }
  }
  _batchUnitSet(rest.concat([{ n: n, s: 'WHOLE', unit: unit }]));
  if (joined) showToast('🌉 دعامة مشتركة — صارا جسراً واحداً ' + _batchTeeth(unit));
}
function batchSvcClick(n) {
  n = parseInt(n, 10);
  for (var i = 0; i < batchSel.length; i++) if (batchSel[i].unit.indexOf(n) !== -1) { _batchUnitSet(batchSel.filter(function (x, k) { return k !== i; })); return; }
  var why = window.SyBridgeSvc.why(n);
  if (why) { showToast('🔧 السن ' + _batchRef(n) + ': ' + why); return; }
  _batchUnitSet(batchSel.concat([{ n: n, s: 'WHOLE', unit: window.SyBridgeSvc.members(n) }]));
}
/* الأسنانُ التي تقبل النقرَ لهذا العلاج — تُبرَز بإطارٍ متقطّع */
function batchUnitCands(kind) {
  var out = [];
  if (!kind) return out;
  UPPER_T.concat(LOWER_T).forEach(function (n) {
    if (kind === 'svc') { if (!window.SyBridgeSvc.why(n)) out.push(n); return; }
    if (!isExtracted(n) || isBridgeTooth(n) || isImplant(n)) return;
    var ab = findBridgeAbutments(n, true);
    if (ab.mesial && ab.distal && !isBridgeTooth(ab.mesial) && !isBridgeTooth(ab.distal)) out.push(n);
  });
  return out;
}
function batchUnitSyncUI() {
  var kind = batchCurKind(), i, c = document.querySelectorAll('.tooth-cell.batch-unit-cand');
  for (i = 0; i < c.length; i++) c[i].classList.remove('batch-unit-cand');
  batchUnitCands(kind).forEach(function (n) {
    var cell = document.querySelector('.tooth-cell[data-tooth-cell="' + n + '"]');
    if (cell) cell.classList.add('batch-unit-cand');
  });
  var note = document.getElementById('batchUnitNote');
  if (note) {
    note.style.display = kind ? '' : 'none';
    note.textContent = kind === 'bridge' ? '🌉 انقر السن المفقود فتتحدد الدعامتان، وانقر السن الملاصق لطرف الجسر لإضافة دعامة، أو سناً مفقوداً ملاصقاً لدعامته ليمتد الجسر فوقه — كل جسر جلسة واحدة.'
      : (kind === 'svc' ? '🔧 انقر سناً عليه تعويض ثابت مركّب (تاج · فينير · Inlay/Onlay · تاج زرعة)، وأي سن من الجسر يحدد الجسر كله — كل تعويض جلسة واحدة بلا رسم.' : '');
  }
  var ex = document.querySelectorAll('#batchStatusChips .exam-chip');
  for (i = 0; i < ex.length; i++) if (i > 1) ex[i].style.display = kind === 'svc' ? 'none' : '';   /* «موجود مسبقاً» لا معنى له لخدمة */
}
/* حفظُ وحدةٍ واحدة: {ok, row|null, msg}. الجسر: الرسمُ بمسار نافذة السن نفسه (persistSpecialTreatment) ثم جلستُه؛ وأيُّ فشلٍ يعيد
   صفوفَ أسنان الوحدة كما كانت (لا جسرَ مرسوماً بلا جلسة ولا نصفَ جسر). */
async function batchUnitSave(kind, e, d) {
  var t = getTreatment(pendingToothStatus), why = batchUnitWhy(kind, e, t), lbl = batchUnitLabel(e);
  var fail = function (m) { return { ok: false, msg: '⚠️ ' + lbl + ': ' + m + ' — توقفت الدفعة' }; };
  if (why) return fail(why);
  var fin = pendingTreatStatus === 'completed' || pendingTreatStatus === 'planned';
  if (kind === 'svc') {
    if (!fin) return fail('خدمةُ التعويض تُسجَّل «منجز» أو «مخطّط» فقط');
    var S = window.SyBridgeSvc, arch = S.arch(e.unit);
    if (!arch) return fail('تعذّر تحديد فكّ السن');
    var rs = await window.sb.from('ledger_sessions').insert(S.payload({ key: pendingToothStatus, label: pendingToothLabel, teeth: e.unit, arch: arch, tooth: e.n, area: S.areaText(e.n, e.unit) }, pendingTreatStatus, d.cost, 1, d.date, d.notes)).select().single();
    return (rs.error || !rs.data) ? fail('تعذّر تسجيل الجلسة') : { ok: true, row: rs.data };
  }
  var teeth = e.unit.map(String), gap = e.unit.filter(function (n) { return isExtracted(n); })[0];
  var snap = await window.sb.from('teeth_status').select('*').eq('doctor_id', currentUser.id).eq('patient_id', patientId).in('tooth_num', teeth);
  if (snap.error || !chartRowsMatch(teeth, snap.data || [])) return fail('تعذّرت قراءة المخطط');
  var mem = {}, dx = {};
  teeth.forEach(function (k) { mem[k] = teethMap[k] ? JSON.parse(JSON.stringify(teethMap[k])) : null; dx[k] = teethDx[k] ? JSON.parse(JSON.stringify(teethDx[k])) : null; });
  var undo = async function () {
    var del = await window.sb.from('teeth_status').delete().eq('doctor_id', currentUser.id).eq('patient_id', patientId).in('tooth_num', teeth).eq('treatment_key', pendingToothStatus).neq('surface', 'DENTURE');   /* M202 */
    if (del.error) console.error('bridge batch rollback delete:', del.error);
    if ((snap.data || []).length) {
      var up = await window.sb.from('teeth_status').upsert(snap.data, { onConflict: 'doctor_id,patient_id,tooth_num,surface' });
      if (up.error) console.error('bridge batch rollback restore:', up.error);
    }
    teeth.forEach(function (k) { if (mem[k]) teethMap[k] = mem[k]; else delete teethMap[k]; if (dx[k]) teethDx[k] = dx[k]; else delete teethDx[k]; });
  };
  currentTooth = gap; currentSurface = 'WHOLE';
  pendingBridgeExtra = { mesial: 0, distal: 0 }; pendingBridgeCant = { mesial: 0, distal: 0 };
  _altBridge = null; _implantAlt = null;
  window.__batchUnit = e.unit.slice();
  var sp;
  try { sp = await persistSpecialTreatment(); }
  catch (err) { console.error('batch bridge:', err); sp = null; }
  finally { window.__batchUnit = null; bridgeUnitForLedger = null; spacerUnitForLedger = null; }
  if (sp && sp.blocked) return fail('لم يعد الموقع يقبل الجسر');
  if (!sp || !sp.bridgeUnit || sp.unitError) { await undo(); return fail('تعذّر رسم الجسر'); }
  if (!fin) return { ok: true, row: null };   /* «موجود مسبقاً» ⇒ رسمٌ بلا جلسة */
  var rl = await window.sb.from('ledger_sessions').insert({
    doctor_id: currentUser.id, patient_id: patientId,
    type: pendingToothLabel, description: 'جسر يشمل الأسنان ' + e.unit.join('، '),
    cost: d.cost, date: d.date, notes: d.notes, tooth_num: e.unit.join(','), surface: 'WHOLE',
    status: pendingTreatStatus, provider_id: pendingProviderId,
    treatment_key: t ? pendingToothStatus : null,
    currency: window.SyDentCurPick.read('toothCost')
  }).select().single();
  if (rl.error || !rl.data) { console.error('batch bridge ledger:', rl.error); await undo(); return fail('تعذّر تسجيل الجلسة'); }
  return { ok: true, row: rl.data };
}
/* بعد التسجيل: جسرٌ فوق زرعةٍ مخطّطة أو تحت جهازٍ متحرك مخطّط ⇒ خياران بالخطة — مرآةُ مسار نافذة السن */
async function batchBridgeTags(list) {
  for (var i = 0; i < list.length; i++) {
    try { await tagBridgeOverPendingImplants(list[i].row, list[i].unit); } catch (e) { console.warn('tagBridgeOverPendingImplants (batch):', e); }
    if (window.SyDenture) { try { await window.SyDenture.onFixedSessionSaved(list[i].row); } catch (e2) { console.warn('denture option tagging skipped (batch):', e2); } }
  }
}

/* العلاجاتُ التي لا تُحدَّد على المخطط سناً سناً — تُذكر بأسمائها ومكانِ تسجيلها بدل أن تختفي بصمت */
function batchHiddenGroups() {
  var g = [['من «علاج جماعي»', []], ['من نافذة السن المقلوع', []], ['من نافذة السن المزروع أو المفقود', []]];
  for (var i = 0; i < TREATMENTS.length; i++) {
    var t = TREATMENTS[i], tp = t.target_part || 'crown';
    if (t.is_active === false || batchTxShown(t)) continue;
    var k = (window.SyImplantSvc && window.SyImplantSvc.isTreatment(t)) ? 2
      : (t.post_extraction === true || (typeof isSpacerTreatment === 'function' && isSpacerTreatment(t))) ? 1 : 0;
    g[k][1].push(t.name);
  }
  return g.filter(function (x) { return x[1].length; });
}
function renderBatchHidden() {
  var el = document.getElementById('batchHidden');
  if (!el) return;
  var g = batchHiddenGroups(), n = g.reduce(function (a, x) { return a + x[1].length; }, 0);
  el.style.display = n ? '' : 'none';
  el.innerHTML = n ? '<summary><span>علاجات تُسجَّل من مكان آخر</span> <b>' + n + '</b></summary>' + g.map(function (x) {
    return '<div class="bh-row"><b>' + x[0] + '</b> ' + x[1].map(function (y) { return '<span>' + escapeHtml(y) + '</span>'; }).join(' · ') + '</div>';
  }).join('') : '';
}

/* دمج مواضع السن الواحد بوحدات مركّبة — حشوة متعددة الأسطح = جلسة واحدة
   بكود مركّب (MOD…)، وجذور السن الواحد = جلسة واحدة (R1R2…) — بنفس أكواد
   المسار الفردي حرفياً (buildCompositeCode / buildRootComposite) فيبقى
   المخطط والدفتر متطابقين مع الإدخال الفردي. WHOLE/CROWN_FULL تمرّ كما هي. */
function _batchMergedUnits() {
  if (batchCurKind()) return batchSel.slice().sort(function (a, b) { return a.unit[0] - b.unit[0]; });   /* جسر/خدمة: الوحدةُ كما حُدّدت */
  var byTooth = {}, order = [];
  for (var i = 0; i < batchSel.length; i++) {
    var e = batchSel[i];
    if (!byTooth[e.n]) { byTooth[e.n] = { letters: [], roots: [], specials: [] }; order.push(e.n); }
    var g = byTooth[e.n];
    if (e.s === 'WHOLE' || e.s === 'CROWN_FULL') g.specials.push(e.s);
    else if (isRootCode(e.s)) g.roots.push(e.s);
    else g.letters.push(e.s);
  }
  order.sort(function(a, b){ return a - b; });
  var units = [];
  for (var j = 0; j < order.length; j++) {
    var n = order[j], g2 = byTooth[n];
    var _vnB = typeof isVeneerKey === 'function' && isVeneerKey(batchSelectedKey);   /* M287: الفينير = الوجه كاملاً، صفٌّ واحد للسن */
    var _onB = typeof isOnlayKey === 'function' && isOnlayKey(batchSelectedKey);   /* M289: الـOnlay يغطي حدبةً (الوظيفيةُ إن غابت) */
    if (g2.letters.length) units.push({ n: n, s: _vnB ? 'VENEER' : (_onB ? onlaySurfaceCode(n, buildCompositeCode(g2.letters)) : buildCompositeCode(g2.letters)) });
    if (g2.roots.length)   units.push({ n: n, s: buildRootComposite(g2.roots) });
    for (var k = 0; k < g2.specials.length; k++) units.push({ n: n, s: g2.specials[k] });
  }
  return units;
}
/* التسميات تُشتق من كود السطح الفعلي (لا من target_part) — صادقة دائماً،
   بما فيها علاجات «تاج وجذر» (both) التي لا يغطيها تفريع target_part. */
function _batchPosLbl(n, surface) {
  if (surface === 'CROWN_FULL') return 'تاج';
  if (surface === 'VENEER') return 'فينير';   /* M287 */
  if (surface === 'WHOLE') return 'كامل';
  if (isRootCode(surface) || (typeof isPostCode === 'function' && isPostCode(surface))) return rootAreaLabelFor(surface, n);
  return surfLabelFor(surface, n);
}
function _batchAreaLbl(n, surface) {
  if (surface === 'CROWN_FULL') return 'التاج كامل';
  if (surface === 'VENEER') return 'الوجه الدهليزي كاملاً';   /* M287 */
  if (surface === 'WHOLE') return 'السن كاملاً';
  if (isRootCode(surface) || (typeof isPostCode === 'function' && isPostCode(surface))) return rootAreaLabelFor(surface, n);
  return 'السطح ' + surfLabelFor(surface, n);
}

function toggleBatchMode() {
  if (window.__draftMode) { showToast('✏️ أغلق المسودة أولاً'); return; }
  if (window.__historyMode) { showToast('🕰️ أنهِ العرض التاريخي أولاً'); return; }
  if (window.__examMode) { showToast('🩺 أنهِ وضع الفحص الأولي أولاً'); return; }
  if (!window.__batchMode) {
    if (window.SyDentLock && window.SyDentLock.isDoctorAccountInactive && window.SyDentLock.isDoctorAccountInactive()) {
      showToast('🔒 حسابك غير نشط — لا يمكن تسجيل علاجات'); return;
    }
    loadTreatmentsFromSupabase().then(function(){ renderBatchPalette(); });
    window.__batchMode = true;
    batchSel = [];
    batchSelectedKey = null;
    batchFu = false;
    batchDefaultStatus = 'completed';
    modeTxTab.batch = null;   /* v712: كلُّ دخولٍ يبدأ من المفضلة/الشائعة */
    renderBatchStatusChips();
    // Provider: same OpenDental-style default resolver as the modal (silent).
    var _pool = (CLINIC_DOCTORS || []).filter(function(d){ return d.is_active !== false; });
    if (!_pool.length) _pool = CLINIC_DOCTORS || [];
    pendingProviderId = _pool.length ? getDefaultProviderId(_pool) : null;
    document.body.classList.add('batch-on');
    var tb = document.getElementById('batchToggleBtn'); if (tb) tb.style.display = 'none';
    batchSyncUI();
    showToast('☑️ وضع التحديد المتعدد — اختر علاجاً ثم انقر المواضع على المخطط');
  } else {
    batchFu = false;
    batchClearSelection();
    batchSelectedKey = null;
    window.__batchApplySel = null;
    window.__batchMode = false;
    _batchApplyInfo = null; batchDocUi();   /* v712: مظهرُ التوثيق لا يتسرّب للمودال العادي */
    document.body.classList.remove('batch-on');
    var tb2 = document.getElementById('batchToggleBtn'); if (tb2) tb2.style.display = 'block';
  }
}

/* ── بند ٢ (طلب المالك 21/12/2026: «التحديد المتعدد لازم يكون ذكي حسب الحالة»): «🔁 متابعة» بشريط التحديد المتعدد ──
   النقرُ يحدّد سنّاً كاملاً عليه علاجٌ بحاجة متابعة (قيد الإنجاز، أو متعدّدُ الجلسات لم يبدأ — fuToothBases)؛ سنٌّ بلا شيءٍ مفتوح يُرفض
   باسمه، والأسنانُ المؤهَّلة مُبرَزة. «تطبيق» يفتح نافذةَ متابعةٍ واحدة بعلاجات الأسنان المحدّدة كلّها (زيارةٌ واحدة — M290). */
function batchFuBases() { return (typeof fuTeethBases === 'function') ? fuTeethBases(batchSel.map(function (e) { return e.n; })) : { bases: [], skipped: [], over: false }; }
function batchFuTeethAvail() {
  if (typeof fuToothBases !== 'function' || typeof fuList !== 'function') return [];
  var seen = {}, out = [];
  fuList().forEach(function (s) {
    ((typeof fuTeethOf === 'function') ? fuTeethOf(s) : []).forEach(function (k) {   /* الجسرُ على أسنانه كلّها */
      if (k && !seen[k] && fuToothBases(k).length) { seen[k] = 1; out.push(k); }
    });
  });
  return out;
}
function batchFuToggle() {
  if (!window.__batchMode) return;
  if (batchFu) { batchFu = false; batchSel = []; batchSyncUI(); return; }
  if (typeof fuLocked === 'function' && fuLocked()) return;
  if (!batchFuTeethAvail().length) { showToast('⚠️ لا علاج على المخطط بحاجة متابعة'); return; }
  var hadSel = batchSel.length > 0;
  batchFu = true; batchSel = []; batchSelectedKey = null;
  renderBatchPalette();
  batchSyncUI();
  showToast(hadSel ? '🔁 أُلغي التحديد السابق — انقر الأسنان التي تمّت لها الزيارة ثم «تطبيق»' : '🔁 انقر الأسنان التي تمّت لها الزيارة ثم «تطبيق»');
}
function batchFuToggleTooth(n) {
  for (var i = 0; i < batchSel.length; i++) {
    if (String(batchSel[i].n) === String(n)) { batchSel.splice(i, 1); batchSyncUI(); return; }
  }
  if (typeof fuToothBases !== 'function' || !fuToothBases(n).length) {
    showToast('⚠️ السن ' + (typeof toothRef === 'function' ? toothRef(n) : n) + ' ما عليه علاج بحاجة متابعة'); return;
  }
  var cur = batchFuBases().bases.length;
  if (cur + fuToothBases(n).length > FU_GROUP_MAX) { showToast('⚠️ حتى ' + FU_GROUP_MAX + ' علاجاً بزيارة واحدة'); return; }
  batchSel.push({ n: n, s: 'WHOLE' });
  batchSyncUI();
}
function batchFuApply() {
  if (!batchSel.length) { showToast('👆 انقر سناً عليه علاج بحاجة متابعة'); return; }
  var r = batchFuBases();
  if (!r.bases.length) { showToast('⚠️ الأسنان المحدّدة ما عليها علاج بحاجة متابعة'); return; }
  var ids = r.bases.map(function (s) { return s.id; });
  toggleBatchMode();   /* النافذةُ تحمل التحديدَ كلَّه — الشريطُ يُغلق (الإلغاءُ يعيد المخطط كما كان) */
  fuOpen(ids[0], 'done', ids.slice(1));
}
/* مظهرُ وضع المتابعة: الزرُّ والشريط وإبرازُ الأسنان المؤهَّلة والعدّاد والخطوات والملخّص — true = رسمَها */
function batchFuSyncUI() {
  var bar = document.getElementById('batchBar'), btn = document.getElementById('batchFuBtn');
  var avail = batchFu ? batchFuTeethAvail() : [];
  if (bar && bar.classList) bar.classList[batchFu ? 'add' : 'remove']('fu-on');
  if (btn) {
    if (btn.classList) btn.classList[batchFu ? 'add' : 'remove']('on');
    if (btn.setAttribute) btn.setAttribute('aria-pressed', batchFu ? 'true' : 'false');
  }
  var c = document.querySelectorAll('.tooth-cell.batch-fu-cand');
  for (var i = 0; i < c.length; i++) c[i].classList.remove('batch-fu-cand');
  if (!batchFu) return false;
  for (var j = 0; j < avail.length; j++) {
    var cell = document.querySelector('.tooth-cell[data-tooth-cell="' + avail[j] + '"]');
    if (cell && cell.classList) cell.classList.add('batch-fu-cand');
  }
  var r = batchFuBases();
  var ce = document.getElementById('batchCountEl'); if (ce) ce.textContent = r.bases.length;
  var cte = document.getElementById('batchTeethEl'); if (cte) cte.textContent = batchSel.length;
  renderModeSteps('batchSteps', ['🔁 متابعة', 'انقر الأسنان المُبرَزة', 'اضغط «تطبيق»'], batchSel.length ? 2 : 1);
  var sm = document.getElementById('batchSelSummary');
  if (sm) {
    if (!r.bases.length) { sm.style.display = 'none'; sm.textContent = ''; }
    else {
      sm.textContent = 'المتابعة ' + fuCountTx(r.bases.length) + ': ' + r.bases.map(function (s) { return fuBaseLabel(s); }).join(' · ');
      sm.style.display = 'block';
    }
  }
  return true;
}

function batchClearSelection() {
  batchSel = []; _batchHist = [];
  batchSyncUI();
}

/* تراجع بوضع التحديد المتعدد: يُلغي آخر موضع حُدِّد (لا شيء محفوظ بعد — التحديد بالذاكرة حتى «تطبيق»). */
function batchUndo() {
  if (batchCurKind()) {
    if (!_batchHist.length) { showToast('لا شيء للتراجع عنه'); return; }
    batchSel = _batchHist.pop(); batchSyncUI(); showToast('↩️ أُلغيت آخر خطوة تحديد'); return;
  }
  if (!batchSel.length) { showToast('لا شيء للتراجع عنه'); return; }
  var last = batchSel.pop(), sf = last.s;
  if (last.g) {
    var grp = [last.s];
    while (batchSel.length && batchSel[batchSel.length - 1].g === last.g) grp.push(batchSel.pop().s);
    sf = buildRootComposite(grp);
  }
  batchSyncUI();
  showToast('↩️ أُلغي تحديد السن ' + (typeof toothRef === 'function' ? toothRef(last.n) : last.n) + ' (' + _batchPosLbl(last.n, sf) + ')');
}

/* مزامنة الواجهة من batchSel: إبراز خلايا الأسنان + العدّاد + سطر الملخّص */
function batchSyncUI() {
  var sel = document.querySelectorAll('.tooth-cell.batch-sel');
  for (var i = 0; i < sel.length; i++) sel[i].classList.remove('batch-sel');
  var pos = document.querySelectorAll('.batch-pos-sel');
  for (var i2 = 0; i2 < pos.length; i2++) pos[i2].classList.remove('batch-pos-sel');
  var seen = {};
  var _marks = [];
  for (var j0 = 0; j0 < batchSel.length; j0++) (batchSel[j0].unit || [batchSel[j0].n]).forEach(function (x) { _marks.push({ n: x, s: batchSel[j0].s }); });   /* جسر ⇒ كلُّ أسنانه */
  for (var j = 0; j < _marks.length; j++) {
    var nn = _marks[j].n, ss = _marks[j].s;
    if (ss === 'WHOLE' || ss === 'CROWN_FULL') {
      // موضع «سن كامل / تاج كامل» → إبراز الخلية كاملة (المعنى مطابق للبصر)
      if (!seen[nn]) {
        seen[nn] = true;
        var cell = document.querySelector('.tooth-cell[data-tooth-cell="' + nn + '"]');
        if (cell) cell.classList.add('batch-sel');
      }
    } else {
      // موضع سطحي/جذري → تلوين العنصر المنقور نفسه (بالمنظرين الوجهي والإطباقي)
      var els = document.querySelectorAll(
        '.crown-surface[data-tooth="' + nn + '"][data-surface="' + ss + '"], ' +
        '.root-part[data-tooth="' + nn + '"][data-surface="' + ss + '"]');
      for (var k = 0; k < els.length; k++) els[k].classList.add('batch-pos-sel');
    }
  }
  var units = _batchMergedUnits(), _kind = batchCurKind();
  batchUnitSyncUI();
  if (batchFuSyncUI()) { modeMiniSync(); return; }   /* بند ٢: وضعُ المتابعة يرسم عدّاده وخطواته وملخّصه */
  var ce = document.getElementById('batchCountEl'); if (ce) ce.textContent = units.length;
  var _bTeeth = {};
  for (var t2 = 0; t2 < _marks.length; t2++) _bTeeth[_marks[t2].n] = true;
  var cte = document.getElementById('batchTeethEl'); if (cte) cte.textContent = Object.keys(_bTeeth).length;
  renderModeSteps('batchSteps', ['اختر العلاج', _kind === 'bridge' ? 'انقر السن المفقود' : (_kind === 'svc' ? 'انقر سناً عليه تعويض' : 'انقر المواضع على المخطط'), 'اضغط «تطبيق»'],
    !batchSelectedKey ? 0 : (batchSel.length ? 2 : 1));
  var sm = document.getElementById('batchSelSummary');
  if (sm) {
    if (!units.length) { sm.style.display = 'none'; sm.textContent = ''; }
    else {
      var parts = units.map(_batchEntryLbl);
      sm.textContent = 'الجلسات: ' + parts.join(' · ');
      sm.style.display = 'block';
    }
  }
  modeMiniSync();
}

/* نقرة المخطط بوضع الدفعة — العلاج أولاً، والسطح يُوجَّه بنفس مسار الفحص الأولي
   حرفياً (examRouteSurface): حشوة = السطح المنقور · جذري = الجذر المنقور ·
   كامل/قلع/زراعة/تاج = السن كاملاً. نقرة ثانية على الموضع نفسه = إلغاء. */
function batchToggleAt(n, clickedSurface) {
  if (batchFu) { batchFuToggleTooth(n); return; }
  if (!batchSelectedKey) { showToast('👆 اختر علاجاً من شريط التحديد أولاً'); return; }
  var t = getTreatment(batchSelectedKey);
  if (!t) { showToast('⚠️ العلاج المختار غير موجود'); return; }
  var _uk = batchUnitKind(t);
  if (_uk === 'bridge') { batchBridgeClick(n, t); return; }
  if (_uk === 'svc') { batchSvcClick(n); return; }
  var tp = t.target_part || 'crown';
  var s = examRouteSurface(n, clickedSurface, tp);
  /* v831: وتد الجذر — نقرةٌ خارج الجذور تختار الجذرَ المعتاد للوتد (لا الجذر الأول)؛ الموضعُ يبقى R… والحفظُ يكتبه على P… */
  if (typeof isPostTreatmentKey === 'function' && isPostTreatmentKey(batchSelectedKey) && !/^R[123]$/.test(clickedSurface || '')) s = postDefaultRoot(n);
  /* 22/12/2026: معالجةٌ لبية والنقرةُ على التاج ⇒ كلُّ جذور السن (كمدخل «جلسة جديدة») — كانت تختار الجذرَ الأول وحده فتُرسم الرحى
     بجذرٍ واحد. نقرةُ جذرٍ بعينه تبقى له وحده، ونقرةٌ ثانية على التاج وكلُّ الجذور محدّدة تلغيها معاً. */
  else if (tp === 'root' && !/^R[123]$/.test(clickedSurface || '') && rootsCount(n) > 1) { batchToggleAllRoots(n, t); return; }
  var idx = -1;
  for (var i = 0; i < batchSel.length; i++) {
    if (batchSel[i].n === n && batchSel[i].s === s) { idx = i; break; }
  }
  if (idx >= 0) {
    batchSel.splice(idx, 1);
  } else {
    var v = batchAllowed(n, t, s);
    if (!v.ok) { showToast('⚠️ السن ' + (typeof toothRef === 'function' ? toothRef(n) : n) + ': ' + v.msg); return; }
    batchSel.push({ n: n, s: s });
  }
  batchSyncUI();
}

function batchToggleAllRoots(n, t) {
  var have = {}, add = [], g = 'r' + n + '-' + (++_batchGrp);
  batchSel.forEach(function (e) { if (e.n === n) have[e.s] = 1; });
  for (var i = 1; i <= rootsCount(n); i++) if (!have['R' + i]) add.push('R' + i);
  if (!add.length) { batchSel = batchSel.filter(function (e) { return !(e.n === n && isRootCode(e.s)); }); batchSyncUI(); return; }
  var v = batchAllowed(n, t, add[0]);
  if (!v.ok) { showToast('⚠️ السن ' + (typeof toothRef === 'function' ? toothRef(n) : n) + ': ' + v.msg); return; }
  add.forEach(function (r) { batchSel.push({ n: n, s: r, g: g }); });
  batchSyncUI();
}

/* ما يظهر بشريط التحديد المتعدد — وما سواه يُذكر بـ«علاجات تُسجَّل من مكان آخر» (batchHiddenGroups) */
function batchTxShown(t) {
  if (batchUnitKind(t)) return true;                                             // جسر · خدمةُ تعويضٍ ثابت ⇒ وحدةٌ لكل جلسة
  var tp = t.target_part || 'crown';
  if (tp === 'quadrant' || tp === 'arch' || tp === 'mouth') return false;        // regional → مساره الخاص
  if (window.SyDenture && window.SyDenture.isTp(tp)) return false;               // M202: جهاز متحرك → منتقيه الخاص («علاج جماعي»)
  if (t.post_extraction === true) return false;                                  // socket flow → normal
  return !(typeof isSpacerTreatment === 'function' && isSpacerTreatment(t));     // gap-unit flow → normal
}
function renderBatchPalette() {
  var pal = document.getElementById('batchPalette');
  if (!pal) return;
  var list = [];
  for (var i = 0; i < TREATMENTS.length; i++) {
    var t = TREATMENTS[i];
    if (t.is_active === false || !batchTxShown(t)) continue;
    list.push(t);
  }
  list.sort(function(a, b){ return (b.is_favorite ? 1 : 0) - (a.is_favorite ? 1 : 0); });
  var _all = list.length;
  list = modeTxRender('batch', list);   /* v712: فلترُ التصنيفات */
  renderBatchHidden();
  pal.innerHTML = _all ? list.map(function(t){
    // NB: in-memory TREATMENTS use .id (= treatment_key string) — same as examPick.
    return '<button type="button" class="exam-tx' + (batchSelectedKey === t.id ? ' selected' : '') + '" '
         + 'style="border-color:' + t.fill + ';" '
         + 'onclick="batchPickTx(\'' + t.id + '\')">'
         + '<span class="lbl" style="background:' + t.fill + ';border:1px solid ' + t.stroke + ';"></span>'
         + '<span>' + escapeHtml(t.name) + '</span></button>';
  }).join('') : '<div style="font-size:12px;color:var(--text2);padding:6px;">لا توجد علاجات سنّية مفعّلة</div>';
}

/* Per-tooth eligibility — mirror of the modal isAllowed + the save-time clinical
   guards, restricted to the four batch target_parts. */
function batchAllowed(n, t, s) {
  var tp = t.target_part || 'crown';
  var _sup = (typeof supTxRefusal === 'function') ? supTxRefusal(n, t) : null; if (_sup) return { ok: false, msg: _sup };   /* ج2: السنُّ الزائد — مسندُ نافذة السن نفسه */
  if (typeof txDentitionOk === 'function' && !txDentitionOk(t, n)) return { ok: false, msg: txDentitionMsg(t) };   /* M146 */
  var _vRf = (typeof veneerRefusal === 'function') ? veneerRefusal(n, t) : ''; if (_vRf) return { ok: false, msg: _vRf };   /* M287: الفينير */
  var _ioRf = (typeof inlayOnlayRefusal === 'function') ? inlayOnlayRefusal(n, t) : ''; if (_ioRf) return { ok: false, msg: _ioRf };   /* M289: Inlay/Onlay */
  if (isImplant(n)) return { ok: false, msg: 'مزروع' };
  var smN = teethMap[String(n)] || {};
  if (isExtracted(n) && isBridgeKey(smN.PONTIC)) return { ok: false, msg: 'فجوة جسر' };
  if (isBridgeAbut(n)) {
    if (tp === 'implant' || tp === 'extraction') return { ok: false, msg: 'دعامة جسر' };
    // حشوة سطحية تحت تاج دعامة — غير منطقي؛ العمل الجذري عبر التاج مسموح.
    // مع «تاج وجذر» (both) يُحكم بالموضع الفعلي: سطح تاجي = رفض، جذر = سماح.
    var _sTaj = (s !== undefined && s !== null && s !== '') ? !isRootCode(s) && s !== 'WHOLE' && s !== 'CROWN_FULL' : (tp === 'crown');
    if (tp === 'crown' || (tp === 'both' && _sTaj)) return { ok: false, msg: 'دعامة جسر' };
    return { ok: true };
  }
  /* ج2-أ (v717): سنٌّ يعوّضه جهازٌ متحرك يقبل الزرعة (مرآةُ isAllowed بالمودال) — حارسُ ج1 رُفع */
  /* v600: قلعٌ مخطّط = سنٌّ قائم (مرآةُ isAllowed بالمودال): علاجاتُه كلُّها + الزرعة كخطة؛ لا قلعَ ثانياً */
  var _xPl = (typeof isExtractionPlanned === 'function') && isExtractionPlanned(n);
  if (isExtracted(n) && !_xPl) {
    if (tp !== 'implant') return { ok: false, msg: 'مقلوع' };
    if (isPrimaryTooth(n)) return { ok: false, msg: 'لبني مقلوع' };
    return { ok: true };
  }
  if (_xPl) {
    if (tp === 'extraction') return { ok: false, msg: 'قلعه مخطّط أصلاً' };
    if (tp === 'implant') return isPrimaryTooth(n) ? { ok: false, msg: 'لبني' } : { ok: true };
    if (tp === 'bridge' || t.post_extraction === true || (typeof isSpacerTreatment === 'function' && isSpacerTreatment(t))) return { ok: false, msg: 'من نافذة السن' };
  }
  if (tp === 'implant') return { ok: false, msg: 'سن قائم — الزراعة تُخطَّط على موقع مقلوع (سجّل القلع أولاً ولو مخططاً)' };
  if (tp === 'extraction' && typeof toothHasSpacer === 'function' && toothHasSpacer(n)) return { ok: false, msg: 'عليه حافظ مسافة' };
  return { ok: true };
}

/* اختيار العلاج من اللوحة — تغيير العلاج مع وجود مواضع محددة يصفّرها
   (توجيه السطح يتبع العلاج، فخلط توجيهين = مواضع مبهمة). */
function batchPickTx(key) {
  if (batchFu) { batchFu = false; batchSel = []; }   /* بند ٢: اختيارُ علاجٍ يُنهي وضعَ المتابعة (المواضعُ تتبع العلاج) */
  if (batchSelectedKey === key) { batchSyncUI(); return; }
  if (batchSel.length) {
    batchSel = [];
    showToast('☑️ تغيّر العلاج — أُلغي التحديد السابق');
  }
  batchSelectedKey = key; _batchHist = [];
  if (batchCurKind() === 'svc' && batchIsDocStatus(batchDefaultStatus)) { batchSetStatus('completed'); showToast('🔧 خدمةُ التعويض تُسجَّل «منجز» أو «مخطّط» فقط'); }
  renderBatchPalette();
  batchSyncUI();
}

/* زر «تطبيق» بالشريط — إعادة تحقق شاملة ثم فتح مودال التكلفة. */
function batchApply() {
  if (batchFu) { batchFuApply(); return; }
  if (!batchSelectedKey) { showToast('👆 اختر علاجاً من الشريط أولاً'); return; }
  if (!batchSel.length) { showToast(batchCurKind() === 'bridge' ? '👆 انقر السن المفقود على المخطط' : '👆 انقر موضعاً واحداً على الأقل من المخطط'); return; }
  var t = getTreatment(batchSelectedKey);
  if (!t) { showToast('⚠️ العلاج المختار غير موجود'); return; }
  // Validate EVERY selected position up front — abort listing the bad ones
  // (deterministic: no partial-surprise sessions).
  var units = _batchMergedUnits();
  var bad = [], _uk = batchUnitKind(t);
  if (_uk) {
    for (var u = 0; u < units.length; u++) { var w = batchUnitWhy(_uk, units[u], t); if (w) { showToast('⚠️ ' + batchUnitLabel(units[u]) + ': ' + w); return; } }
    batchOpenApplyModal(t, units); return;
  }
  for (var i = 0; i < units.length; i++) {
    var v = batchAllowed(units[i].n, t, units[i].s);
    if (!v.ok) bad.push((typeof toothRef === 'function' ? toothRef(units[i].n) : units[i].n) + ' (' + v.msg + ')');
  }
  if (bad.length) { showToast('⚠️ أسنان غير مؤهلة لهذا العلاج: ' + bad.join('، ')); return; }
  batchOpenApplyModal(t, units);
}

/* Open the existing toothModal Step-2 in batch context: same cost/date/notes/
   provider fields. Statuses are scoped to completed/planned by the body.batch-on
   CSS rule (zero cleanup needed on cancel). Lab button hidden — a lab order
   links to ONE session. */
function batchOpenApplyModal(t, units) {
  units = units || _batchMergedUnits();
  pendingToothStatus = t.id;
  pendingToothLabel  = t.name;
  if (typeof bumpTxUsage === 'function') bumpTxUsage(t.id);
  // Defensive: clear any stale regional/bridge state (same as pickToothTreatment).
  pendingRegionalType = null; pendingRegionalQuadrant = null;
  pendingRegionalQuadrants = []; pendingRegionalArch = null;
  pendingBridgeExtra = { mesial: 0, distal: 0 }; pendingBridgeCant = { mesial: 0, distal: 0 };
  if (window.SyBridgeSvc) window.SyBridgeSvc.clearPending();
  var _stS = document.getElementById('toothStatusPicker'); if (_stS && _stS.setAttribute) _stS.setAttribute('data-batch-svc', batchUnitKind(t) === 'svc' ? '1' : '0');   /* خدمة ⇒ منجز/مخطّط وحدهما */
  if (window.SyImplantSvc) window.SyImplantSvc.clearPending();   /* M281: سياقُ خدمةِ موقع زرعٍ تُرك بإغلاق النافذة — حقلُ «النوع» وحصرُ الحالات لا يتسرّبان إلى التحديد المتعدد */
  window.__batchApplySel = units.slice();   // وحدات مدموجة: جلسة لكل وحدة
  var tp = t.target_part || 'crown';
  currentSurface = units.length ? units[0].s : 'WHOLE';
  currentTooth = units.length ? units[0].n : null;   // price/provider helpers expect a tooth; the save loop iterates per unit
  document.getElementById('toothStep1').style.display = 'none';
  document.getElementById('toothStep2').style.display = 'block';
  document.getElementById('toothFoot').style.display  = 'flex';
  syncOrthoField();          // batch treatments aren't ortho → keeps the field hidden
  renderBridgeUnitChips();   // hides itself in batch mode (the unit is edited on the chart)
  var posList = units.map(_batchEntryLbl);
  document.getElementById('toothStep2Title').textContent =
    '🦷 ' + t.name + ' — ' + units.length + ' ' + (units.length === 1 ? 'جلسة' : 'جلسات') + ' (' + posList.join('، ') + ')';
  _batchDocPrevCost = null;
  var _st2 = document.getElementById('toothStep2'); if (_st2 && _st2.removeAttribute) _st2.removeAttribute('data-batch-doc');   /* v712: كلُّ فتحةٍ تبدأ نظيفة */
  /* عنوان المودال بمسار الدفعة: كان لا يُكتب إطلاقاً فيبقى عالقاً على آخر
     فتحة مودال سن مفرد بسنّها وعلاجها — السطر الأخضر تحته صحيح دائماً
     والمحفوظ سليم (حلقة الحفظ تقرأ الوحدات المحدّدة لا العنوان، والعنوان
     لا يُقرأ من أي كود) — لكن قراءةً مضلّلة بمستوى «قلع على سن آخر»
     لا تُترك على مستند سريري. مرآة سلوك المسار الإقليمي حرفياً. */
  document.getElementById('toothModalTitle').textContent =
    '☑️ تحديد متعدد — ' + units.length + (units.length === 1 ? ' موضع' : ' مواضع');
  document.getElementById('toothNotes').value = '';
  document.getElementById('toothDate').value  = toDay();
  pendingTreatStatus = batchDefaultStatus || 'completed';
  document.querySelectorAll('#toothStatusPicker .status-opt').forEach(function(b){
    if (b.getAttribute('data-status') === pendingTreatStatus) b.classList.add('selected');
    else b.classList.remove('selected');
  });
  var _crbB = document.getElementById('condReviewBox');
  if (_crbB) _crbB.style.display = 'none';
  pendingReviewMonths = 3;
  plannedExtStatusUi();   /* 23/12/2026: جسرٌ فوق قلعٍ لم يُنجز ⇒ «مخطّط» وحده (ويمحو إخفاءً بقي من فتحةٍ سابقة) */
  var costElB = document.getElementById('toothCost');
  if (costElB) { costElB.readOnly = false; costElB.style.opacity = ''; costElB.style.cursor = ''; costElB.title = ''; }
  populateProviderPicker();
  document.getElementById('toothCost').value = getPriceForDoctor(t, pendingProviderId);
  if (typeof toothUnitsSetup === 'function') toothUnitsSetup(null, 0);   /* v425: الدفعة = وحدة لكل سن ⇒ الحقل مخفيّ */
  /* تركيب مبدّل العملة: مسار الدفعة يفتح المودال بنفسه ولا يمرّ من
     openToothModal، فكان المبدّل لا يُركّب له قطّ — وما كان يُرى أحياناً بقايا
     فتحة سن مفرد سابقة لا تهيئةً لهذا المسار. التركيب يسبق set عمداً بنفس
     ترتيب مسار السن المفرد المُجرّب: mount تردّ لعملة العيادة ثم set تطبّق
     عملة العلاج — والنداءان متجاوران هنا فلا يتوقّف الصواب على بُعدٍ بينهما. */
  if (typeof mountToothCostPicker === 'function') mountToothCostPicker();
  /* M125: المبدّل يتبع عملة العلاج المختار */
  try { if (t && t.currency) window.SyDentCurPick.set('toothCost', (t.currency === 'USD') ? 'USD' : 'SYP'); } catch (e) {}
  var defaultNoteB = (t.completion_note || t.default_note || '').trim();
  if (defaultNoteB) document.getElementById('toothNotes').value = defaultNoteB;
  document.getElementById('toothLabBtn').style.display = 'none';
  var _rlbB = document.getElementById('regionalLabBtn'); if (_rlbB) _rlbB.style.display = 'none';
  // M86-lab: the batch flow gets its OWN button (saveBatchAndOpenLab) — the two
  // buttons above are hard-wired to tooth/regional savers that write through
  // currentTooth/currentSurface, which the batch loop does not use. Shown only
  // for lab-flagged treatments; one lab order will be created per tooth.
  var _blbB = document.getElementById('batchLabBtn');
  // بوابة الخطة: زر الدفعة سطح إنشاء (طلب مخبر لكل سن).
  var _blbOk = (typeof labsPlanOk !== 'function') || labsPlanOk();
  if (_blbB) _blbB.style.display = ((typeof needsLab === 'function' && needsLab(t.id)) && _blbOk) ? 'inline-block' : 'none';
  /* v712: «موجود مسبقاً» ⇒ مظهرُ توثيق (يُعاد حسابُه عند كل تبديل حالةٍ بالمودال عبر pickStatus) */
  _batchApplyInfo = { name: t.name, n: units.length, list: posList.join('، '), lab: !!((typeof needsLab === 'function' && needsLab(t.id)) && _blbOk) };
  batchDocUi();
  snTplRefresh();   /* M95: quick-note picker in the tooth modal too — non-blocking */
  openModal('toothModal');
  if (!batchIsDocStatus(pendingTreatStatus)) setTimeout(function(){ var c = document.getElementById('toothCost'); if (c) { c.focus(); c.select(); } }, 100);
}

/* [الجذع المُستبقى بالكتلة الرئيسية: مستمع ESC للخروج من الوضع — حفاظاً على ترتيب التسجيل] */
/* ═══════════════ end batch mode ═══════════════ */

/* ─────────────────────────────────────────────────────────────────────
   [استخراج ٤ — 26 تموز 2026] وضع الفحص الأولي (B) — نمط الجذع المُستبقى:
   التعريفات هنا، والتنفيذان top-level (علم الوضع + مستمع ESC) بقيا
   بالكتلة الرئيسية حرفياً بموضعيهما — العلامتان أدناه بمكانيهما الأصليين.
   ───────────────────────────────────────────────────────────────────── */
/* ═══════════════ B: Initial-exam stamp mode ═══════════════
   One-tap charting for a new patient's pre-existing history. Statuses are
   restricted to the NON-BILLABLE set (existing_other / existing_current /
   condition) — completed/planned create ledger sessions and MUST go through
   the normal modal (financial red line). Writes go through
   upsertTeethStatusWithFallback (inherits the M74 review_at fallback).
   Bridge/implant stamps reuse persistSpecialTreatment (Rule #18 — one unit
   logic). No ledger rows are ever created from this mode. */
/* [الجذع المُستبقى بالكتلة الرئيسية: تهيئة علم الوضع window.__examMode] */
var examStatus = 'existing_other';
var examReviewMonths = 3;
var examSelectedKey = null;
var examCount = 0;
var examUndoStack = [];
var examTeeth = {};   // سن → صافي ما وُسم عليه بهذه الجلسة (لعدّاد «أسنان»)
/* عدّادا الشريط: المواضع الموسومة والأسنان التي بقي عليها وسمٌ من هذه الجلسة */
function examTouch(n, d) {
  var k = String(n);
  examTeeth[k] = (examTeeth[k] || 0) + d;
  if (examTeeth[k] <= 0) delete examTeeth[k];
}
function examSyncCount() {
  var ce = document.getElementById('examCountEl'); if (ce) ce.textContent = examCount;
  var te = document.getElementById('examTeethEl'); if (te) te.textContent = Object.keys(examTeeth).length;
  // تأطير الأسنان التي وُسمت بهذه الجلسة (يظهر فقط والوضع مفعّل — body.exam-on بالـCSS)
  var old = document.querySelectorAll('.tooth-cell.exam-touch');
  for (var i = 0; i < old.length; i++) old[i].classList.remove('exam-touch');
  Object.keys(examTeeth).forEach(function (k) {
    var c = document.querySelector('.tooth-cell[data-tooth-cell="' + k + '"]');
    if (c) c.classList.add('exam-touch');
  });
  _examWaitSync();
  modeMiniSync();
}
var EXAM_STATUSES = [
  { v: 'existing_other',   l: 'موجود — من عيادة أخرى' },
  { v: 'existing_current', l: 'موجود — من عيادتنا' },
  { v: 'condition',        l: 'مراقبة' }
];

async function toggleExamMode() {
  if (window.__draftMode) { showToast('✏️ أغلق المسودة أولاً'); return; }
  if (window.__historyMode) { showToast('🕰️ أنهِ العرض التاريخي أولاً'); return; }
  if (window.__batchMode) { showToast('☑️ أنهِ وضع التحديد المتعدد أولاً'); return; }
  if (!window.__examMode) {
    if (window.SyDentLock && window.SyDentLock.isDoctorAccountInactive && window.SyDentLock.isDoctorAccountInactive()) {
      showToast('🔒 حسابك غير نشط — لا يمكن تسجيل حالات'); return;
    }
    await loadTreatmentsFromSupabase();
    window.__examMode = true;
    examStatus = 'existing_other';
    examReviewMonths = 3;
    examSelectedKey = null;
    examCount = 0;
    examUndoStack = [];
    examTeeth = {};
    modeTxTab.exam = null;   /* v712: كلُّ دخولٍ يبدأ من المفضلة/الشائعة */
    // Provider: same OpenDental-style default resolver as the modal (silent).
    var _pool = (CLINIC_DOCTORS || []).filter(function(d){ return d.is_active !== false; });
    if (!_pool.length) _pool = CLINIC_DOCTORS || [];
    pendingProviderId = _pool.length ? getDefaultProviderId(_pool) : null;
    document.body.classList.add('exam-on');
    var tb = document.getElementById('examToggleBtn'); if (tb) tb.style.display = 'none';
    renderExamBar();
    showToast('🩺 وضع الفحص الأولي — اختر علاجاً ثم انقر الأسنان');
  } else {
    if (_examPend.length) { await _examQ; if (!window.__examMode) return; }   /* نقراتٌ ما زالت تُحفظ ⇒ العدّادُ والرسمُ كاملان قبل الخروج */
    window.__examMode = false;
    document.body.classList.remove('exam-on');
    var tb2 = document.getElementById('examToggleBtn'); if (tb2) tb2.style.display = 'block';
    showToast('✅ انتهى الفحص الأولي — وُسم ' + examCount + ' موضعاً');
  }
}

function renderExamBar() {
  /* v433: حالةٌ سريرية مختارة ⇒ لا معنى لشرائح «موجود/مراقبة» ولا لموعد المراجعة —
     الحالةُ تُكتب دائماً بـstatus='condition' (examStamp يفرضها). تُخفى الشرائحُ ويظهر سطرُ تعريف. */
  var _examCond = (typeof isConditionKey === 'function') && isConditionKey(examSelectedKey);
  /* 29/11: تشخيصٌ مختار ⇒ سطرُ التشخيص، لا سطرُ «حالة سريرية» */
  var _examDx = _examCond && typeof condIsDx === 'function' && condIsDx(examSelectedKey);
  var _ecn = document.getElementById('examCondNote'), _edn = document.getElementById('examDxNote');
  if (_ecn) _ecn.style.display = (_examCond && !_examDx) ? '' : 'none';
  if (_edn) _edn.style.display = _examDx ? '' : 'none';
  // Status chips
  var sc = document.getElementById('examStatusChips');
  var scRow = document.getElementById('examStatusRow');   // الصفّ مع عنوانه يختفي مع الشرائح
  if (scRow) scRow.style.display = _examCond ? 'none' : '';
  if (sc) {
    sc.innerHTML = EXAM_STATUSES.map(function(s){
      return '<button type="button" class="exam-chip' + (examStatus === s.v ? ' selected' : '') + '" '
           + 'onclick="examSetStatus(\'' + s.v + '\')">' + s.l + '</button>';
    }).join('');
  }
  // Review-months chips (condition only) — same semantics as Feature A
  var mr = document.getElementById('examMonthsRow');
  if (mr) {
    if (examStatus === 'condition' && !_examCond) {
      var opts = [[3, '3 أشهر'], [6, '6 أشهر'], [12, 'سنة'], [null, 'بلا']];
      mr.innerHTML = '<span style="font-size:12px;color:var(--text2);align-self:center;">⏰ المراجعة:</span>'
        + opts.map(function(o){
            var sel = (examReviewMonths === o[0]);
            return '<button type="button" class="exam-chip' + (sel ? ' selected' : '') + '" '
                 + 'onclick="examSetMonths(' + (o[0] === null ? 'null' : o[0]) + ')">' + o[1] + '</button>';
          }).join('');
      mr.style.display = 'flex';
    } else {
      mr.style.display = 'none'; mr.innerHTML = '';
    }
  }
  // Treatment palette: favorites first, then the rest; tooth-based only.
  var pal = document.getElementById('examPalette');
  if (pal) {
    var list = [];
    for (var i = 0; i < TREATMENTS.length; i++) {
      var t = TREATMENTS[i];
      if (t.is_active === false) continue;
      var tp = t.target_part || 'crown';
      if (tp === 'quadrant' || tp === 'arch' || tp === 'mouth') continue;   // regional → normal flow
      if (typeof isSpacerTreatment === 'function' && isSpacerTreatment(t)) continue; // gap-unit flow → normal
      if (typeof txNoChart === 'function' && txNoChart(t)) continue;   /* الأشعة بلا رسم ⇒ لا شيء يُختم */
      list.push(t);
    }
    list.sort(function(a, b){ return (b.is_favorite ? 1 : 0) - (a.is_favorite ? 1 : 0); });
    list = modeTxRender('exam', list);   /* v712: فلترُ التصنيفات */
    pal.innerHTML = list.map(function(t){
      // NB: in-memory TREATMENTS use .id (= treatment_key string) — same identifier
      // txButtonHtml passes to pickToothTreatment. There is NO .treatment_key prop here.
      return '<button type="button" class="exam-tx' + (examSelectedKey === t.id ? ' selected' : '') + '" '
           + 'style="border-color:' + t.fill + ';" '
           + 'onclick="examPick(\'' + t.id + '\')">'
           + '<span class="lbl" style="background:' + t.fill + ';border:1px solid ' + t.stroke + ';"></span>'
           + '<span>' + escapeHtml(t.name) + '</span></button>';
    }).join('');
  }
  /* v433: صفُّ المكتبة السريرية — مستقلٌّ عن علاجات العيادة بنفس منطق الاختيار (examPick) */
  var cpal = document.getElementById('examCondPalette');
  var crow = document.getElementById('examCondRow');
  var dpal = document.getElementById('examDxPalette');
  function _exBtn(t, cls){
    return '<button type="button" class="exam-tx exam-tx-cond ' + cls + (examSelectedKey === t.id ? ' selected' : '') + '" '
         + 'style="border-color:' + t.stroke + ';" onclick="examPick(\'' + t.id + '\')">'
         + '<span class="lbl" style="background:' + t.fill + ';border:1px solid ' + t.stroke + ';"></span>'
         + '<span>' + escapeHtml(t.name) + '</span></button>';
  }
  if (cpal && typeof COND_LIBRARY !== 'undefined') {
    cpal.innerHTML = COND_LIBRARY.filter(function(t){ return t.cond_kind !== 'dx'; }).map(function(t){ return _exBtn(t, ''); }).join('');
    if (dpal) dpal.innerHTML = COND_LIBRARY.filter(function(t){ return t.cond_kind === 'dx'; }).map(function(t){ return _exBtn(t, 'exam-tx-dx'); }).join('');
    if (crow) crow.style.display = '';
  } else if (crow) { crow.style.display = 'none'; }
  examSyncCount();
  renderModeSteps('examSteps', ['اختر الحالة (موجود / مراقبة)', 'اختر العلاج أو التشخيص أو الحالة السريرية', 'انقر الأسطح على المخطط'],
    examSelectedKey ? 2 : 1);
  modeMiniSync();
}
function examSetStatus(s) { examStatus = s; renderExamBar(); }
function examSetMonths(m) { examReviewMonths = m; renderExamBar(); }
function examPick(key) {
  if (_examPend.length && window.SyDenture && window.SyDenture.isKey(key)) { _examQ.then(function () { examPick(key); }); return; }   /* نافذةُ الجهاز تقرأ المخطط ⇒ بعد حفظ النقرات */
  /* M202: الجهازُ المتحرك لا يُختم سنّاً سنّاً — منتقيه يسجّل الجهازَ القائم بحالة الشريط (موجود/عيادتنا · عيادة أخرى) */
  if (window.SyDenture && window.SyDenture.isKey(key)) {
    if (examStatus === 'condition') { showToast('🩺 اختر «موجود» من شريط الفحص لتسجيل جهازٍ قائم'); return; }
    var _dt = getTreatment(key);
    window.SyDenture.openPicker(key, _dt ? _dt.name : '', { exam: true });
    return;
  }
  examSelectedKey = key; renderExamBar();
}
function examReviewAt() {
  if (examStatus !== 'condition' || !examReviewMonths) return null;
  var d = new Date(); d.setMonth(d.getMonth() + examReviewMonths);
  return ppYmdLocal(d);
}
/* Mirror of the modal's isAllowed state rules (minus M61 socket/spacer, which
   stay in the normal flow). */
function examAllowed(n, t) {
  var tp = t.target_part || 'crown';
  var _sup = (typeof supTxRefusal === 'function') ? supTxRefusal(n, t) : null; if (_sup) return { ok: false, msg: '🦷 ' + _sup };   /* ج2: السنُّ الزائد — مسندُ نافذة السن نفسه */
  if (typeof txDentitionOk === 'function' && !txDentitionOk(t, n)) return { ok: false, msg: '🦷 ' + txDentitionMsg(t) };   /* M146 */
  var _vRe = (typeof veneerRefusal === 'function') ? veneerRefusal(n, t) : ''; if (_vRe) return { ok: false, msg: '🦷 ' + _vRe };   /* M287: الفينير */
  var _ioRe = (typeof inlayOnlayRefusal === 'function') ? inlayOnlayRefusal(n, t) : ''; if (_ioRe) return { ok: false, msg: '🦷 ' + _ioRe };   /* M289: Inlay/Onlay */
  var _fuRe = (typeof furcRefusal === 'function') ? furcRefusal(n, t) : ''; if (_fuRe) return { ok: false, msg: '🔬 ' + _fuRe };   /* M314: إصابةُ المفترق */
  if (isImplant(n)) return { ok: false, msg: '🔩 سن مزروع — أزل الزراعة من الوضع العادي' };
  var smN = teethMap[String(n)] || {};
  if (isExtracted(n) && isBridgeKey(smN.PONTIC)) return { ok: false, msg: '🔗 دعامة جسر (فجوة) — أزل الجسر من الوضع العادي' };
  if (isBridgeAbut(n)) {
    if (tp === 'implant' || tp === 'extraction' || tp === 'bridge')
      return { ok: false, msg: '🔗 السن دعامة جسر — أزل الجسر أولاً من الوضع العادي' };
    if (t.post_extraction === true) return { ok: false, msg: '🦷 علاج موقع القلع يُسجَّل على سن مقلوع' };
    if (typeof wholeRowHolder === 'function' && wholeRowHolder(n, t.id)) return { ok: false, msg: '🔗 السن دعامة جسر — لا يُرسم فوقه علاجُ «السن كاملاً»' };   /* 22/12/2026: كان يمحو الدعامة */
    return { ok: true };
  }
  if (typeof txNoChart === 'function' && txNoChart(t)) return { ok: false, msg: '🩻 الأشعة بلا رسم على المخطط — تُسجَّل جلسةً من نافذة السن' };
  /* قلعٌ مخطّط = سنٌّ ما زال بالفم (مرآةُ batchAllowed/isAllowed): علاجاتُه وتشخيصاتُه تُختم؛ وما يعوّض سناً مفقوداً لا */
  if (typeof isExtractionPlanned === 'function' && isExtractionPlanned(n)) {
    if (tp === 'extraction') return { ok: false, msg: '🦷 قلع السن مخطّط أصلاً — أنجزه من نافذة السن' };
    if (tp === 'bridge' || tp === 'implant' || t.post_extraction === true) return { ok: false, msg: '🦷 قلع السن مخطّط ولم يُنجز — أنجزه أولاً من نافذة السن' };
    return { ok: true };
  }
  if (isExtracted(n)) {
    if (t.post_extraction === true) return { ok: true };   /* علاجُ موقع القلع ⇒ سطحُ SOCKET */
    if (isPrimaryTooth(n)) return { ok: false, msg: '🦷 سن لبني مقلوع — لا جسر/زراعة عليه' };
    /* ج2-أ (v717): سنٌّ يعوّضه جهازٌ متحرك يقبل الجسر والزرعة (زرعاتٌ قائمة تحت جهازٍ قائم تُختم هنا) — حارسُ ج1 رُفع */
    if (tp === 'bridge' || tp === 'implant') return { ok: true };
    return { ok: false, msg: '🕳️ سن مقلوع — يقبل جسراً أو زراعة أو علاج موقع القلع' };
  }
  if (t.post_extraction === true) return { ok: false, msg: '🦷 علاج موقع القلع يُسجَّل على سن مقلوع' };
  return { ok: true };
}
function examRouteSurface(n, clicked, tp) {
  if (tp === 'implant' || tp === 'extraction' || tp === 'whole' || tp === 'bridge') return 'WHOLE';
  if (tp === 'crown_full') return 'CROWN_FULL';
  if (tp === 'root') return /^R[123]$/.test(clicked) ? clicked : 'R1';
  // both (تاج وجذر): نقرة الجذر تبقى على الجذر المنقور — لا تُعاد لمركز التاج
  if (tp === 'both' && /^R[123]$/.test(clicked)) return clicked;
  // crown / both-على-التاج / default
  if (/^R[123]$/.test(clicked) || clicked === 'WHOLE' || clicked === 'CROWN_FULL' || !clicked)
    return centerSurface(n);
  return clicked;
}

/* ═══ مراجعةُ الفحص الأولي (22/12/2026 — طلبُ المالك: «راجع المنطق والسيناريوهات») ═══
   (١) النقراتُ طابور: كانت النقرةُ الثانية على السن نفسه تضيع بصمت ما دامت الأولى تُحفظ (M ثم O ثم D بنتٍ بطيء ⇒ M وحده).
       كلُّ نقرةٍ تحمل ما كان مختاراً لحظتَها، وتُحفظ بدورها.
   (٢) الفحصُ يوثّق ما كان موجوداً: علاجٌ «منجز» أو «مخطّط» (له جلسة) لا يُزال ولا يُستبدل من هنا — نافذةُ السن مكانُه.
   (٣) «تراجع» يعيد أسنانَ الخطوة الأخيرة صفّاً صفّاً كما كانت (بطبيبها وتشخيصها) — ومنها الجسرُ والزرعة.
   (٤) قواعدُ الرسم نفسُها لنافذة السن: writeRowDx (التاجُ/الفينير/القلع يمحو ما تحته ويحمل تشخيصه)، ومركّبٌ واحد للجذور والـInlay/Onlay. */
var _examQ = Promise.resolve(), _examPend = [], _examDone = 0;   /* _examDone: خطواتٌ اكتملت — محمّلُ الصفحة لا يعتمد قراءةً سبقت إحداها */
function _examQueue(n, job) {
  var tag = { n: n == null ? null : String(n) };
  var step = job;
  job = async function () {   /* سجلُّ المخطط: كلُّ نقرةٍ بما غيّرته (pp-dental.js) */
    var cl = (typeof chartLogBegin === 'function') ? chartLogBegin(tag.n === null ? 'examUndo' : 'examStamp') : null;
    try { return await step(); } finally { if (cl) chartLogEnd(cl); }
  };
  _examPend.push(tag); _examWaitSync();
  _examQ = _examQ.then(job).catch(function (e) { console.error('exam step failed:', e); showToast('⚠️ تعذّر الحفظ — تحقّق من الاتصال وأعد النقر'); })
    .then(function () { _examPend.splice(_examPend.indexOf(tag), 1); _examDone++; _examWaitSync(); });
  return _examQ;
}
function _examWaitSync() {   /* السنُّ الذي ما زالت نقرتُه تُحفظ */
  var old = document.querySelectorAll('.tooth-cell.exam-wait');
  for (var i = 0; i < old.length; i++) old[i].classList.remove('exam-wait');
  _examPend.forEach(function (x) { var c = x.n && document.querySelector('.tooth-cell[data-tooth-cell="' + x.n + '"]'); if (c && c.classList) c.classList.add('exam-wait'); });
}
function examStamp(n, clickedSurface) {
  var q = { key: examSelectedKey, status: examStatus, review: examReviewAt(), months: examReviewMonths };
  return _examQueue(n, function () { return _examStamp_inner(n, clickedSurface, q); });
}

/* ── صفوفُ السن: مسجَّلٌ بجلسة؟ · عائلةُ السطح وأجزاؤه ── */
var EXAM_FREE = { existing_other: 1, existing_current: 1, existing: 1, condition: 1 };
function _examSt(n, sf) { var m = teethMap[String(n)] || {}; return (m.__status && m.__status[sf]) || 'completed'; }
function _examRows(n) { var m = teethMap[String(n)] || {}; return Object.keys(m).filter(function (k) { return k.charAt(0) !== '_' && m[k]; }); }
function _examLocked(n, sfs) {   /* أولُ علاجٍ له جلسة بين هذه الأسطح ⇒ رسالةُ الرفض، وإلا '' */
  var m = teethMap[String(n)] || {};
  for (var i = 0; i < sfs.length; i++) {
    var k = m[sfs[i]];
    if (!k || isConditionKey(k) || EXAM_FREE[_examSt(n, sfs[i])]) continue;
    var t = getTreatment(k);
    return '🔒 السن ' + toothRef(n) + ' عليه «' + (t ? t.name : k) + '» مسجَّل — الفحص الأولي لا يغيّره، عدّله من نافذة السن';
  }
  return '';
}
function _examFam(sf) { return /^[MODBLIV]+$/.test(sf) ? 'c' : (/^(R[123])+$/.test(sf) ? 'r' : (/^(P[123])+$/.test(sf) ? 'p' : '')); }
function _examParts(sf) { return _examFam(sf) === 'c' ? sf.split('') : (sf.match(/[RP][123]/g) || []); }
function _examCode(parts) { return !parts.length ? '' : (_examFam(parts[0]) === 'c' ? buildCompositeCode(parts) : parts.slice().sort().filter(function (x, i, a) { return !i || a[i - 1] !== x; }).join('')); }
function _examOverlap(n, sf) {   /* صفوفٌ من العائلة نفسها تشترك مع sf بجزء (غيرُ sf نفسه) */
  var f = _examFam(sf), P = _examParts(sf);
  return !f ? [] : _examRows(n).filter(function (k) { return k !== sf && _examFam(k) === f && _examParts(k).some(function (x) { return P.indexOf(x) !== -1; }); });
}

function bridgeRowsWith(tn, sf) {   /* صفوفُ الجسر الذي منه هذا الصفّ [[سن، سطح]] — وبلا معرّف وحدةٍ (قديم) ⇒ لا شيء */
  var u = ((teethMap[tn] || {}).__unit || {})[sf], out = [];
  if (u) Object.keys(teethMap).forEach(function (t) { var m = teethMap[t], um = (m && m.__unit) || {}; Object.keys(um).forEach(function (x) { if (um[x] === u && isBridgeKey(m[x])) out.push([t, x]); }); });
  return out;
}
/* هل ما قُرئ من القاعدة هو ما على الشاشة؟ نسخةٌ قديمة من الكاش (نتٌ ضعيف) أو تعديلٌ من جهازٍ آخر ⇒ لا يُبنى عليها «تراجع» */
function chartRowsMatch(teeth, rows) {
  var sig = function (l) { return l.sort().join('|'); };
  return sig(rows.filter(function (x) { return x.surface !== 'DENTURE' && x.surface !== SUP_SURFACE; }).map(function (x) { return x.tooth_num + '/' + (x.surface || 'O') + '=' + x.treatment_key + ':' + (x.status || 'completed'); }))
    === sig([].concat.apply([], teeth.map(function (k) { return _examRows(k).map(function (sf) { return k + '/' + sf + '=' + teethMap[k][sf] + ':' + _examSt(k, sf); }); })));
}
/* ── لقطةُ الأسنان قبل الخطوة واستعادتُها ── الأسنانُ الفارغة لا تكلّف قراءة (أكثرُ نقرات المريض الجديد) */
async function _examSnap(teeth) {
  teeth = teeth.map(String);
  var sn = { teeth: teeth, rows: [], mem: {}, dx: {} };
  teeth.forEach(function (k) { sn.mem[k] = teethMap[k] ? JSON.stringify(teethMap[k]) : ''; sn.dx[k] = teethDx[k] ? JSON.stringify(teethDx[k]) : ''; });
  if (teeth.some(function (k) { return _examRows(k).length; })) {
    var r = await window.sb.from('teeth_status').select('*').eq('doctor_id', currentUser.id).eq('patient_id', patientId).in('tooth_num', teeth);
    if (r.error) { showToast('⚠️ ' + r.error.message); return null; }
    if (!chartRowsMatch(teeth, r.data || [])) { showToast('⚠️ المخطط على الشاشة ليس آخر نسخة — حدّث الصفحة ثم أعد النقر'); return null; }
    sn.rows = (r.data || []).filter(function (x) { return x.surface !== 'DENTURE' && x.surface !== SUP_SURFACE; });
  }
  return sn;
}
async function _examRestore(sn) {   /* '' = عادت، وإلا نصُّ الخطأ. الإعادةُ قبل الحذف: انقطاعٌ بينهما لا يضيّع صفاً */
  if (sn.rows.length) {
    var u = await window.sb.from('teeth_status').upsert(sn.rows, { onConflict: 'doctor_id,patient_id,tooth_num,surface' });
    if (u.error) return u.error.message || 'خطأ';
  }
  var c = await window.sb.from('teeth_status').select('tooth_num,surface').eq('doctor_id', currentUser.id).eq('patient_id', patientId).in('tooth_num', sn.teeth);
  if (c.error) return c.error.message || 'خطأ';
  var keep = {}; sn.rows.forEach(function (x) { keep[x.tooth_num + '|' + x.surface] = 1; });
  for (var i = 0; i < sn.teeth.length; i++) {
    var extra = (c.data || []).filter(function (x) { return String(x.tooth_num) === sn.teeth[i] && x.surface !== 'DENTURE' && x.surface !== SUP_SURFACE && !keep[x.tooth_num + '|' + x.surface]; }).map(function (x) { return x.surface; });
    _examRows(sn.teeth[i]).forEach(function (sf) { if (!keep[sn.teeth[i] + '|' + sf] && extra.indexOf(sf) === -1) extra.push(sf); });   /* وما على الشاشة كذلك — قراءةٌ من الكاش لا تترك صفّاً */
    if (!extra.length) continue;
    var d = await window.sb.from('teeth_status').delete().eq('doctor_id', currentUser.id).eq('patient_id', patientId).eq('tooth_num', sn.teeth[i]).in('surface', extra);
    if (d.error) return d.error.message || 'خطأ';
  }
  sn.teeth.forEach(function (k) {
    if (sn.mem[k]) teethMap[k] = JSON.parse(sn.mem[k]); else delete teethMap[k];
    if (sn.dx[k]) teethDx[k] = JSON.parse(sn.dx[k]); else delete teethDx[k];
  });
  return '';
}
/* حذفُ أسطحٍ من سنّ (قاعدةٌ وذاكرة) — '' أو نصُّ الخطأ */
async function _examDel(n, sfs) {
  if (!sfs.length) return '';
  var tn = String(n), d = await window.sb.from('teeth_status').delete().eq('doctor_id', currentUser.id).eq('patient_id', patientId).eq('tooth_num', tn).in('surface', sfs);
  if (d.error) return d.error.message || 'خطأ';
  var m = teethMap[tn];
  if (m) {
    sfs.forEach(function (sf) { delete m[sf]; ['__status', '__review', '__unit', '__prov'].forEach(function (b) { if (m[b]) delete m[b][sf]; }); dxSet(tn, sf, null); });
    if (!_examRows(tn).length) delete teethMap[tn];
  }
  return '';
}
/* كتابةُ صفّ (قاعدةٌ وذاكرة) — '' أو نصُّ الخطأ */
async function _examPut(n, sf, key, st, extra) {
  var tn = String(n), row = Object.assign({ doctor_id: currentUser.id, patient_id: patientId, tooth_num: tn, surface: sf, treatment_key: key, status: st, provider_id: pendingProviderId, review_at: null }, extra || {});
  var r = await upsertTeethStatusWithFallback(row, { onConflict: 'doctor_id,patient_id,tooth_num,surface' });
  if (r.error) return r.error.message || 'خطأ';
  var m = teethMap[tn] || (teethMap[tn] = {});
  m[sf] = key; (m.__status || (m.__status = {}))[sf] = st;
  if (row.review_at) (m.__review || (m.__review = {}))[sf] = row.review_at; else if (m.__review) delete m.__review[sf];
  return '';
}
/* صفٌّ مركّب يفقد بعضَ أجزائه (MOD ناقص O ⇒ MD) — يبقى بحالته وطبيبه، وتشخيصُ ما ذهب يخرج إلى lost (يعود حالةً أو يحمله العلاجُ الجديد) */
async function _examShrink(n, sf, parts, sn, lost) {
  var rest = _examParts(sf).filter(function (x) { return parts.indexOf(x) === -1; }), m = teethMap[String(n)] || {}, key = m[sf], st = _examSt(n, sf);
  var old = sn.rows.filter(function (x) { return String(x.tooth_num) === String(n) && x.surface === sf; })[0] || {};
  var keep = [], split = rest.length && !isOnlayKey(key);   /* الـOnlay ترميمٌ واحد بحدبته — لا يُجزّأ */
  dxOf(n, sf).forEach(function (p) { var pp = _examParts(p.sf); (split && !(pp.length && pp.every(function (x) { return parts.indexOf(x) !== -1; })) ? keep : lost).push(p); });
  if (split) {
    var e = await _examPut(n, _examCode(rest), key, st, Object.assign({ review_at: (m.__review || {})[sf] || null }, old.provider_id ? { provider_id: old.provider_id } : {}, keep.length ? { dx_key: dxJoin(keep) } : {}));
    if (e) return e;
  }
  return await _examDel(n, [sf]);
}
/* بصمةُ أسنان الخطوة — سنٌّ تغيّر بعدها من مكانٍ آخر (إنجازُ جلسةٍ من الجدول…) لا يُستعاد فوقه */
function _examSig(teeth) { return teeth.map(function (k) { return k + ':' + _examRows(k).sort().map(function (sf) { return sf + '=' + teethMap[k][sf] + ':' + _examSt(k, sf); }).join(','); }).join('|'); }
function _examPush(n, d, sn, mark, watch) { if (d < 0 && !examTeeth[String(n)]) d = 0;   /* إزالةُ ما وُجد قبل هذه الجلسة لا تُنقص عدّادَها، وتراجعُها لا يزيده */
  examUndoStack.push({ sig: _examSig(sn.teeth), type: 'snap', n: String(n), d: d, sn: sn, mark: mark || '', watch: !!watch }); examCount = Math.max(0, examCount + d); examTouch(n, d); renderTeeth(); renderStats(); examSyncCount(); }
async function _examFail(sn, msg) { var e = await _examRestore(sn); renderTeeth(); renderStats(); examSyncCount(); showToast('⚠️ ' + msg + (e ? ' — حدّث الصفحة وراجع المخطط' : ' — لم يتغيّر شيء')); }

async function _examStamp_inner(n, clickedSurface, q) {
  q = q || { key: examSelectedKey, status: examStatus, review: examReviewAt(), months: examReviewMonths };
  if (window.SyDentLock && window.SyDentLock.isDoctorAccountInactive && window.SyDentLock.isDoctorAccountInactive()) {
    showToast('🔒 حسابك غير نشط — لا يمكن تسجيل حالات'); return;
  }
  var key = q.key;
  if (!key) { showToast('👆 اختر علاجاً من شريط الفحص أولاً'); return; }
  var t = getTreatment(key);
  if (!t) { showToast('⚠️ العلاج المختار غير موجود'); return; }
  if (window.SyDenture && window.SyDenture.isTreatment(t)) { showToast('🦷 الجهاز المتحرك يُسجَّل من زرّه بشريط الفحص — لا بالنقر على سن'); return; }   /* M202 */
  var tp = t.target_part || 'crown', tn = String(n), _clk = clickedSurface || '';
  /* v433: الحالةُ السريرية بالفحص الأولي — نفس عقد الوضع العادي حرفياً:
     حالةُ السن تُرسى على السطح المحجوز COND، وحالةُ السطح على سطحها المنقور. */
  var _isCond = (typeof isConditionKey === 'function') && isConditionKey(key);
  var isPost = typeof isPostTreatmentKey === 'function' && isPostTreatmentKey(key);
  var s = examRouteSurface(n, clickedSurface, tp);
  /* v831: وتد الجذر بالفحص الأولي — الجذرُ المنقور وإلا الجذرُ المعتاد للوتد، ويُختم على سطح الوتد (P…) فلا يدوس القناة */
  if (isPost) {
    var _epR = (/^R[123]$/.test(_clk) && parseInt(_clk.charAt(1), 10) <= rootsCount(n)) ? _clk : postDefaultRoot(n);
    s = rootToPost(_epR);
  } else if (tp === 'root' && !/^R[123]$/.test(_clk)) s = _examCode(condRootList(n));   /* نقرةُ التاج ⇒ كلُّ الجذور (كالتحديد المتعدد) */
  if (typeof isVeneerKey === 'function' && isVeneerKey(key)) s = VENEER_SURFACE;   /* M287: الفينير على الوجه الدهليزي كاملاً أيّاً كان السطحُ المنقور */
  if (t.post_extraction === true && tp !== 'bridge' && tp !== 'implant') s = 'SOCKET';   /* علاجُ موقع القلع — سطحُه بنافذة السن (M63) */
  if (_isCond && typeof COND_SURFACE !== 'undefined') {
    /* v490 (تكافؤٌ مع الوضع العادي — مراجعةُ الحالات بعد v489): القرارُ يُبنى على **ما نُقر
       فعلاً** لا على ناتج examRouteSurface، لأنها تنقل نقرةَ الجذر و«السن كاملاً» إلى مركز
       التاج (O/I) — فكان قلحٌ يُنقر على الجذر يُسجَّل إطباقياً بصمت، ومنطقُ v434 لـWHOLE ميتاً.
       السنّيةُ ⇒ COND · نقرةُ السن كاملاً/التاج كامل/بلا سطح ⇒ COND (كالمودال) · نقرةُ جذر:
       الكسرُ على ذلك الجذر، والسطحيةُ **تُرفض** (المودالُ لا يعرضها على الجذر أصلاً) ·
       وإلا السطحُ المنقور حرفياً. */
    if (t.cond_scope === 'apical') {   /* 28/11: حول ذروي ⇒ على الجذر دائماً: الجذرُ المنقور، وإلا الجذرُ الأول (كالصفّ الأساسي بالمودال) — جذرٌ آخر بنقرةٍ عليه */
      var _rl = condRootList(n); s = _rl.indexOf(_clk) !== -1 ? _clk : 'R1';
    }
    else if (t.cond_scope === 'furc') s = FURC_SURFACE;   /* M314: خانةُ المفترق أيّاً كان الموضعُ المنقور */
    else if (t.cond_scope === 'tooth' || !_clk || _clk === 'WHOLE' || _clk === 'CROWN_FULL') s = COND_SURFACE;
    else if (/^R[123]$/.test(_clk)) {
      if (t.cond_scope === 'both') s = _clk;
      else { showToast('🩺 «' + t.name + '» حالةٌ سطحية — انقر السطحَ التاجيَّ المطلوب لا الجذر'); return; }
    } else s = _clk;
  }
  var structural = tp === 'extraction' || tp === 'implant' || tp === 'bridge';
  var sm = teethMap[tn] || {}, sn, err;
  var _wr = watchRefusal(key, q.status); if (_wr) { showToast(_wr + ' — اختر «موجود»'); return; }

  /* ── «مراقبة» على ما هو مرسومٌ أصلاً (زرعةٌ أو جسرٌ أو العلاجُ نفسه موجود) ⇒ يصير تحت المراقبة ولا يُزال؛ والجسرُ كلُّه معاً ── */
  if (q.status === 'condition' && !_isCond) {
    var wr = [];
    if (tp === 'bridge') { var bs = isBridgeKey(sm.PONTIC) ? 'PONTIC' : (isBridgeKey(sm.WHOLE) ? 'WHOLE' : ''); if (bs) wr = bridgeRowsWith(tn, bs); }
    else if (tp === 'implant') { if (isImplantKey(sm.WHOLE)) wr = [[tn, 'WHOLE']]; }
    else if (sm[s] === key) wr = [[tn, s]];
    if (wr.length && wr.some(function (x) { return _examSt(x[0], x[1]) !== 'condition'; })) {
      for (var wi = 0; wi < wr.length; wi++) { var wl = _examLocked(wr[wi][0], [wr[wi][1]]); if (wl) { showToast(wl); return; } }
      sn = await _examSnap(wr.map(function (x) { return x[0]; })); if (!sn) return;
      for (var wj = 0; wj < wr.length; wj++) {
        var ro = sn.rows.filter(function (x) { return String(x.tooth_num) === wr[wj][0] && x.surface === wr[wj][1]; })[0] || {};
        err = await _examPut(wr[wj][0], wr[wj][1], (teethMap[wr[wj][0]] || {})[wr[wj][1]], 'condition', Object.assign({ review_at: q.review }, ro.provider_id ? { provider_id: ro.provider_id } : {}));
        if (err) { await _examFail(sn, err); return; }
      }
      _examPush(n, 1, sn, key + '|' + s, true);
      return;
    }
    if (tp === 'bridge' && wr.length) { showToast('⏰ الجسر تحت المراقبة أصلاً — «تراجع» أو ✕ بشريط المراقبة ينهيها'); return; }
  }

  /* ── النقرةُ الثانية: العلاجُ نفسه على الموضع ⇒ يُزال ──
     الجسرُ مستثنى (وحدةٌ تُزال من نافذة السن أو بـ«تراجع»). الـInlay/Onlay ترميمٌ واحد للسن، والجذورُ المعالَجة معاً صفٌّ واحد. */
  var fam = _examFam(s), one = typeof isInlayOnlayTreatment === 'function' && isInlayOnlayTreatment(t);
  var mine = (tp === 'bridge') ? [] : _examRows(n).filter(function (k) { return sm[k] === key && (k === s || (fam && _examFam(k) === fam)); });
  var hold = [];   /* أجزاءُ صفوف هذا العلاج */
  mine.forEach(function (k) { hold = hold.concat(_examParts(k)); });
  var onIt = fam ? _examParts(s).every(function (x) { return hold.indexOf(x) !== -1; }) : mine.length > 0;
  if (onIt) {
    var hit = fam ? mine.filter(function (k) { return _examParts(k).some(function (x) { return _examParts(s).indexOf(x) !== -1; }); }) : mine;
    if (tp === 'extraction') {
      if (sm.PONTIC) { showToast('🔗 السن من جسر — أزل الجسر أولاً من نافذة السن'); return; }
      if (sm.SOCKET) { showToast('🦷 على موقع القلع علاجٌ مسجَّل — أزله أولاً'); return; }
      if (typeof toothHasSpacer === 'function' && toothHasSpacer(n)) { showToast('🧷 على السن حافظ مسافة — ألغِ القلع من الوضع العادي'); return; }
      /* v711: سنٌّ يعوّضه جهازٌ متحرك — النقرةُ الثانية كانت تزيل قلعَه فيبقى الجهازُ على سنٍّ قائم */
      if (window.SyDenture && window.SyDenture.has(n)) { showToast('🦷 السن ' + n + ' يعوّضه جهاز متحرك — أزل الجهاز أولاً'); return; }
    }
    var lock = _examLocked(n, hit); if (lock) { showToast(lock); return; }
    /* ما خُتم بهذه الجلسة على هذا السن وكان آخرَ ما عليه ⇒ يعود السنُّ كما كان قبله (القلعُ يعيد علاجاته، والزرعةُ تعيد الموقع) */
    var last = null;
    for (var li = examUndoStack.length - 1; li >= 0 && !last; li--) { var a0 = examUndoStack[li]; if (a0.type === 'snap' ? a0.sn.teeth.indexOf(tn) !== -1 : String(a0.n || '') === tn || (a0.marked || []).indexOf(tn) !== -1) last = a0; }
    var twins = _isCond && typeof condContactTwins === 'function' ? condContactTwins(n, s, key) : [];   /* v581: التماسُ المفتوح نفسُه على الجار */
    sn = await _examSnap([tn].concat(twins.map(function (x) { return x.num; }))); if (!sn) return;
    if (last && last.type === 'snap' && last.sig === _examSig(last.sn.teeth) && last.mark === key + '|' + s && last.d > 0 && (structural || last.watch || s === 'CROWN_FULL' || s === VENEER_SURFACE)) {
      err = await _examRestore(last.sn);
      if (err) { await _examFail(sn, err); return; }
    } else if (tp === 'implant') {   /* موقعُ الزرعة سنٌّ مفقود ⇒ يعود مقلوعاً (مرآةُ «إزالة الزراعة» بنافذة السن) */
      err = await _examPut(n, 'WHOLE', 'extracted', extractionStatusUnderImplant(n)) || await _examDel(n, _examRows(n).filter(function (k) { return k !== 'WHOLE' && isImplantKey((teethMap[tn] || {})[k]); }));
      if (err) { await _examFail(sn, err); return; }
    } else {
      for (var hi = 0; hi < hit.length; hi++) {
        var _dxT = fam ? [] : dxOf(n, hit[hi]);   /* v605: العلاجُ المختوم فوق حالة ⇒ تعود عند إلغائه */
        err = fam ? await _examShrink(n, hit[hi], _examParts(s), sn, _dxT) : await _examDel(n, [hit[hi]]);
        if (err) { await _examFail(sn, err); return; }
        if (_dxT.length && typeof dxRestoreAfterRemoval === 'function') await dxRestoreAfterRemoval(n, hit[hi], _dxT);
      }
      if (twins.length) await deleteContactTwinRows(twins);
    }
    _examPush(n, -1, sn);
    return;
  }

  /* ── مَن يقبل ماذا ── */
  var ok = examAllowed(n, t);
  if (!ok.ok) { showToast(ok.msg); return; }
  /* v434: حالةٌ محصورةٌ بأسطحٍ بعينها (تماسٌ مفتوح ⇒ إنسي/وحشي) */
  if (_isCond && typeof condSurfaceNotAllowed === 'function') {
    var _onlyM = condSurfaceNotAllowed(t, s);
    if (_onlyM) { showToast(_onlyM); return; }
  }
  /* v433: حالةُ سطحٍ لا تُكتب فوق علاجٍ مسجَّل — مرآةُ حارس الوضع العادي (v431) */
  if (_isCond && s !== COND_SURFACE && typeof condSurfaceConflict === 'function') {
    var _ecf = condSurfaceConflict(n, s);
    if (_ecf) {
      /* v610: مرآةُ الوضع العادي — الحالةُ تُسجَّل ملاحظةً/تشخيصاً على صفّ العلاج، والتراجعُ يعيد dx السابق */
      var _ecfT = getTreatment((teethMap[tn] || {})[_ecf]);
      var _ePrev = (typeof dxMapOf === 'function') ? (dxMapOf(tn)[_ecf] || null) : null;
      var _eRes = await dxAddNote(n, _ecf, s, key);
      if (_eRes === false) return;
      examUndoStack.push({ type: 'note', n: tn, s: _ecf, prevDx: _ePrev });
      examCount++;
      examTouch(tn, 1);
      renderTeeth(); renderStats();
      examSyncCount();
      showToast('🩺 «' + t.name + '» ' + (_eRes === true ? 'ملاحظةً على ' : 'تشخيصاً تحت ') + (_ecfT ? _ecfT.name : _ecf) + ' (' + surfLabelFor(s, n) + ')');
      return;
    }
  }

  /* ── الجسر: الوحدةُ بمسار نافذة السن (Rule #18)، و«تراجع» يعيد أسنانَها كلَّها ── */
  if (tp === 'bridge') {
    if (!isExtracted(n)) { showToast('🌉 الجسر يُطبَّق بالنقر على السن المفقود (المقلوع) — الدعامات تُحدَّد تلقائياً'); return; }
    var br = bridgeUnitForGap(parseInt(n, 10), t);
    if (br.why) { showToast('🌉 السن ' + toothRef(n) + ': ' + br.why); return; }
    /* 27/12/2026: الفحصُ يوثّق ما بالفم — جسرٌ وجهازٌ على السن نفسه لا يجتمعان؛ التبديلُ بسؤاله من نافذة السن */
    var _dnT = window.SyDenture ? br.unit.filter(function (x) { return isExtracted(x) && window.SyDenture.has(x); })[0] : null;
    if (_dnT) { showToast('🦷 السن ' + _dnT + ' ضمن جهاز متحرك — سجّل الجسر من نافذة السن ليخرج من الجهاز'); return; }
    for (var bi = 0; bi < br.unit.length; bi++) {
      var ab = br.unit[bi], bl = (isExtracted(ab) || isImplant(ab)) ? '' : _examLocked(ab, _examRows(ab).filter(function (k) { return k === 'WHOLE' || k === 'CROWN_FULL' || k === VENEER_SURFACE || _examFam(k) === 'c'; }));
      if (bl) { showToast(bl); return; }
    }
    sn = await _examSnap(br.unit); if (!sn) return;
    currentTooth = parseInt(n, 10); currentSurface = 'WHOLE';
    pendingToothStatus = key; pendingToothLabel = t.name; pendingTreatStatus = q.status; pendingReviewMonths = q.months;
    if (typeof _altBridge !== 'undefined') _altBridge = null;   /* M145-h: وضعُ «بديل الجسر» لا يُورَّث لختم الفحص */
    if (typeof _implantAlt !== 'undefined') _implantAlt = null;   /* v600 */
    var sp = await persistSpecialTreatment();
    bridgeUnitForLedger = null; spacerUnitForLedger = null;   // defensive: never leak into a later normal save
    if (sp.blocked) return;
    if (sp.unitError) { await _examFail(sn, 'تعذّر رسم الجسر'); return; }
    _examPush(n, 1, sn, key + '|WHOLE');
    showToast('✓ جسر ' + br.unit.map(toothRef).join('-') + ' — «تراجع» يلغيه');
    return;
  }

  /* ── ما سيُمحى أو يُستبدل: علاجٌ له جلسة ⇒ رفض ── */
  var newS = s, drop = [], cut = [], landedX = isExtracted(n);
  if (tp === 'implant') drop = _examRows(n).filter(function (k) { return !(landedX && isExtractionKey(sm[k])); });
  else if (tp === 'extraction') drop = _examRows(n);
  else if (q.status === 'condition') drop = [s];   /* «مراقبة» لا تمحو ما حولها (writeRowDx) */
  else if (tp === 'crown_full') drop = _examRows(n).filter(function (k) { return k === s || k === VENEER_SURFACE || _examFam(k) === 'c'; });
  else if (s === VENEER_SURFACE) drop = _examRows(n).filter(function (k) { return k === s || isVeneerFaceCode(k); });
  else drop = [s];
  if (fam && !_isCond) {
    /* الجذورُ المعالَجة بالعلاج والحالة أنفسهما، والـInlay/Onlay ⇒ صفٌّ واحد يكبر بالنقر */
    var join = (one || (tp === 'root' && !isPost)) ? mine.filter(function (k) { return EXAM_FREE[_examSt(n, k)] && (one || _examSt(n, k) === q.status); }) : [];
    if (one) { var jl = _examLocked(n, mine); if (jl) { showToast(jl); return; } }
    join.forEach(function (k) { newS = _examCode(_examParts(newS).concat(_examParts(k))); });
    if (typeof isOnlayKey === 'function' && isOnlayKey(key)) newS = onlaySurfaceCode(n, newS);   /* M289: الـOnlay يغطي حدبةً — المنقورُ + الحدبةُ الوظيفية إن غابت */
    cut = _examOverlap(n, newS).filter(function (k) { return join.indexOf(k) === -1; });
    drop = drop.concat(cut, join, [newS]);
  }
  var lk = _examLocked(n, drop); if (lk) { showToast(lk); return; }

  sn = await _examSnap([tn]); if (!sn) return;
  var off = [];
  for (var ci = 0; ci < cut.length; ci++) {   /* صفٌّ يشترك بجزء: ما خارج الموضع الجديد يبقى (MOD تحت O جديدة ⇒ MD) */
    if (_examParts(cut[ci]).every(function (x) { return _examParts(newS).indexOf(x) !== -1; })) continue;   /* مغطّىً كلُّه ⇒ writeRowDx تمحوه وتحمل تشخيصه */
    err = await _examShrink(n, cut[ci], _examParts(newS), sn, off);
    if (err) { await _examFail(sn, err); return; }
  }
  /* v433: مفتاحُ حالةٍ ⇒ status='condition' دائماً وبلا موعد مراجعة — مهما كانت شريحةُ الفحص */
  var _stW = _isCond ? 'condition' : q.status, extra = { review_at: _isCond ? null : q.review }, carried = '';
  if (tp === 'implant') {   /* الزرعةُ تأخذ الموقع: صفوفُ السن تُمحى وتُحمل حالاتُه (مرآةُ مسار نافذة السن) */
    carried = dxCollectWholeTooth(n);
    err = await _examDel(n, _examRows(n).filter(function (k) { return k !== 'WHOLE'; }));
    if (err) { await _examFail(sn, err); return; }
  }
  if (!_isCond) {
    var dx = await writeRowDx(n, newS, key, _stW, dxPairs(carried || '').concat(dxPromote(off)));
    if (dx) extra.dx_key = dx;
  }
  err = await _examPut(n, newS, key, _stW, extra);
  if (err) { await _examFail(sn, 'خطأ الحفظ: ' + err); return; }
  _examPush(n, 1, sn, key + '|' + s);
  if (tp === 'implant') showToast('✓ زراعة السن ' + toothRef(n) + ' — «تراجع» يلغيها');
}

function examUndo() { return _examQueue(null, _examUndo_inner); }   /* بدوره بعد النقرات التي سبقته */
async function _examUndo_inner() {
  var a = examUndoStack.pop();
  if (!a) { showToast('لا شيء للتراجع عنه'); return; }
  /* v711: «تراجع» يعيد تسجيلَ الجهاز المتحرك والدرد كاملَين (pp-denture.js): صفوفُ الجهاز تُحذف، والأسنانُ التي عُلّمت
     مفقودةً تعود بصفوفها كما كانت. قبله كان الزرُّ يتخطّاهما ويزيل الختمَ الذي سبقهما. */
  if (a.type === 'denture' || a.type === 'edent') {
    var eD = window.SyDenture ? await window.SyDenture.examUndo(a) : 'الوحدة غير محمّلة';
    if (eD) { showToast('⚠️ ' + eD); examUndoStack.push(a); return; }
    examCount = Math.max(0, examCount - (a.count || 1));
    renderTeeth(); renderStats();
    examSyncCount();
    showToast(a.type === 'edent' ? '↩️ أُلغي تسجيل الدرد — عادت الأسنان كما كانت' : '↩️ أُلغي تسجيل الجهاز');
    return;
  }
  if (a.type === 'note') {   /* v610: تراجعٌ عن ملاحظةٍ على علاج ⇒ dx السابق كما كان */
    var uN = await window.sb.from('teeth_status').update({ dx_key: a.prevDx || null })
      .eq('doctor_id', currentUser.id).eq('patient_id', patientId).eq('tooth_num', a.n).eq('surface', a.s);
    if (uN.error) { showToast('⚠️ ' + uN.error.message); examUndoStack.push(a); return; }
    dxSet(a.n, a.s, a.prevDx || null);
    examCount = Math.max(0, examCount - 1);
    examTouch(a.n, -1);
    renderTeeth(); renderStats();
    examSyncCount();
    showToast('↩️ أُلغيت الملاحظة');
    return;
  }
  /* v711: ختمُ قلعٍ صار تحته جهازٌ متحرك لا يُتراجع عنه قبل الجهاز (الترتيبُ الطبيعي يمنع ذلك؛ هذا للجهاز المسجَّل خارج الشريط) */
  var held = window.SyDenture ? a.sn.teeth.filter(function (k) { return window.SyDenture.has(k) && !_examWasMissing(a.sn, k); })[0] : null;
  if (held) { showToast('🦷 السن ' + held + ' يعوّضه جهاز متحرك — أزل الجهاز أولاً'); examUndoStack.push(a); return; }
  if (a.sig !== _examSig(a.sn.teeth)) { showToast('🦷 السن ' + toothRef(a.n) + ' تغيّر بعد هذه الخطوة — عدّله من نافذة السن'); return; }
  var e = await _examRestore(a.sn);
  if (e) { showToast('⚠️ ' + e); examUndoStack.push(a); renderTeeth(); return; }
  examCount = Math.max(0, examCount - a.d);
  examTouch(a.n, -a.d);
  renderTeeth(); renderStats();
  examSyncCount();
}
/* هل كان السنُّ مفقوداً (مقلوعاً أو مزروعاً) باللقطة؟ */
function _examWasMissing(sn, k) { return sn.rows.some(function (x) { return String(x.tooth_num) === k && (isExtractionKey(x.treatment_key) || isImplantKey(x.treatment_key)); }); }
/* [الجذع المُستبقى بالكتلة الرئيسية: مستمع ESC للخروج من الوضع — حفاظاً على ترتيب التسجيل] */
/* ═══════════════ end exam mode ═══════════════ */

/* ─────────────────────────────────────────────────────────────────────
   [استخراج ٥ — 26 تموز 2026] لوحة اللثة الكاملة (D: periodontal charting
   + Perio v2/M93) — منقولة حرفياً (بايت-بايت)، 47 معرّفاً (منها 8 بإعلانات
   مسلسلة بفواصل التقطها البرهان الدلالي vm). perioCalcCal/perioCalPaint
   يقرؤهما حارس المنطق الحرج (اختبارات CAL الـ14) من هذا الملف الآن —
   أعيد توجيه مسار القراءة بنفس كومِت النقل، والعضّ مُثبَت 0→1→0.
   ───────────────────────────────────────────────────────────────────── */
/* ═══════════════ D: periodontal charting ═══════════════
   Dated full-mouth snapshots (M77): 6-site probing depths, 6-site BOP,
   mobility. Presentation/clinical layer only — zero contact with the
   financial system. Extraction state is read from the LIVE chart even if
   the user happens to be inside the historical view. */
var perioInited = false, perioExams = [], perioCurrent = null;
var perioRows = {}, perioLoadedTeeth = {}, perioDirty = false;
var perioCompare = false, perioMaxSeq = 0, perioCmpLocked = [], perioCmpPrev = null;
/* v634: the exam compared against (any older one, not only the previous) + its rows — the print reads them */
var perioCmpExam = null, perioCmpRows = null;
var PERIO_B = ['mb','b','db'], PERIO_L = ['ml','l','dl'];

/* ═══ ج3 (M227): ملاحظةُ السنّ الزائد بفحص اللثة — قرارُ المالك 25/11 ════════════════════════════
   السنُّ الزائد لا عمودَ له بجدول القياسات (كـOpen Dental وDentrix): إن كان عند المريض سنٌّ زائد
   موجود (بمضيفٍ دائم، غير مقلوع) يظهر تحت الجدول صندوقُ «أسنان زائدة» — سطرٌ لكلٍّ منها باسمه وملاحظة.
   تُحفظ مع الفحص بـperio_exams.sup_notes { رمز: نص } (الفارغُ لا يُحفظ، ≤ 300 حرف). سنٌّ قُلع أو أُزيل
   بعد فحصٍ دُوّنت عليه ملاحظة يبقى سطرُه بذلك الفحص باسمه + «لم يعد موجوداً».
   المسودةُ (ما يكتبه الطبيب قبل الحفظ) مربوطةٌ بمعرّف الفحص — لا تنتقل لفحصٍ آخر عند التبديل. */
var PERIO_SUP_MAX = 300;
var perioSupDraft = null;   /* { exam: id, notes: { رمز: نص } } */
function perioSupLive(){ return (typeof supPerioCodes === 'function') ? supPerioCodes() : []; }
function perioSupNameOf(c){ return (typeof supName === 'function') ? supName(c) : String(c); }
function perioSupClean(o){
  var out = {}, n = 0;
  if (!o || typeof o !== 'object') return null;
  Object.keys(o).sort().forEach(function(k){
    if (!/^[1-4][1-8][1-4]$/.test(k)) return;
    var v = typeof o[k] === 'string' ? o[k].trim().slice(0, PERIO_SUP_MAX) : '';
    if (v && n < 40) { out[k] = v; n++; }
  });
  return n ? out : null;
}
function perioSupNotesNow(){
  if (!perioCurrent) return {};
  if (perioSupDraft && perioSupDraft.exam === perioCurrent.id) return perioSupDraft.notes;
  return perioCurrent.sup_notes || {};
}
function perioSupList(){
  var live = perioSupLive(), set = {}, cur = perioSupNotesNow(), prev = (perioCompare && perioCmpExam && perioCmpExam.sup_notes) || {};
  live.forEach(function(c){ set[c] = 1; });
  Object.keys(cur).concat(Object.keys(prev)).forEach(function(c){ if (/^[1-4][1-8][1-4]$/.test(c) && (cur[c] || prev[c])) set[c] = 1; });
  return Object.keys(set).sort().map(function(c){ return { code: c, live: live.indexOf(c) !== -1 }; });
}
function perioSupRender(){
  var box = document.getElementById('perioSupBox');
  if (!box) return;
  var list = perioCurrent ? perioSupList() : [];
  if (!list.length) { box.hidden = true; box.innerHTML = ''; return; }
  var cur = perioSupNotesNow(), prev = (perioCompare && perioCmpExam && perioCmpExam.sup_notes) || null;
  var ro = perioCompare || !!(window.SyDentSub && window.SyDentSub.isReadOnly());
  box.innerHTML = '<div class="perio-sup-title">🦷 أسنان زائدة</div>'
    + '<div class="perio-sup-hint">السن الزائد لا يدخل جدول القياسات — اكتب ملاحظتك عليه هنا (جيب، نزف، حركة…)</div>'
    + list.map(function(s){
        var nm = perioSupNameOf(s.code), v = cur[s.code] || '';
        return '<div class="perio-sup-row" data-sup-row="' + s.code + '">'
          + '<div class="perio-sup-name">' + escapeHtml(nm)
          + (s.live ? '' : ' <span class="perio-sup-gone">لم يعد موجوداً</span>') + '</div>'
          + '<input type="text" class="perio-sup-in" data-sup="' + s.code + '" maxlength="' + PERIO_SUP_MAX + '"'
          + ' aria-label="' + escapeHtml('ملاحظة ' + nm) + '" placeholder="ملاحظة…" value="' + escapeHtml(v) + '"'
          + (ro ? ' readonly' : '') + ' oninput="perioSupInput(this)">'
          + (prev ? '<div class="perio-sup-prev"><span>' + escapeHtml('كان (' + fmtD(perioCmpExam.exam_date) + '):') + '</span> '
              + (prev[s.code] ? '<span data-i18n-skip>' + escapeHtml(prev[s.code]) + '</span>' : '—') + '</div>' : '')
          + '</div>';
      }).join('');
  box.hidden = false;
}
function perioSupInput(el){
  if (!perioCurrent || perioCompare || el.readOnly) return;
  if (!perioSupDraft || perioSupDraft.exam !== perioCurrent.id) perioSupDraft = { exam: perioCurrent.id, notes: Object.assign({}, perioCurrent.sup_notes || {}) };
  var c = el.getAttribute('data-sup'), v = String(el.value || '').slice(0, PERIO_SUP_MAX);
  if (v.trim()) perioSupDraft.notes[c] = v; else delete perioSupDraft.notes[c];
  perioDirty = true;
}
/* ما يُحفظ: الملاحظاتُ غير الفارغة (null إن لم يبقَ شيء) */
function perioSupCollect(){ return perioSupClean(perioSupNotesNow()); }
function perioSupSame(a, b){ return JSON.stringify(perioSupClean(a)) === JSON.stringify(perioSupClean(b)); }
function perioSupPrintHtml(){
  var cur = perioSupCollect() || {}, prev = (perioCompare && perioCmpExam && perioCmpExam.sup_notes) || {};
  var codes = Object.keys(cur).concat(Object.keys(prev).filter(function(c){ return !cur[c]; })).sort();
  if (!codes.length) return '';
  return '<div style="font-weight:800;font-size:12.5px;margin-top:6px;">أسنان زائدة</div>'
    + '<ul style="margin:2px 0 0;padding-inline-start:18px;font-size:12px;">'
    + codes.map(function(c){
        /* نصُّ الطبيب بـdata-i18n-skip: لا يمرّ على مترجم الواجهة */
        return '<li><b>' + escapeHtml(perioSupNameOf(c)) + '</b>: ' + (cur[c] ? '<span data-i18n-skip>' + escapeHtml(cur[c]) + '</span>' : '—')
          + (perioCompare && perioCmpExam ? ' · <span style="color:#555;"><span>' + escapeHtml('كان (' + fmtD(perioCmpExam.exam_date) + '):') + '</span> '
              + (prev[c] ? '<span data-i18n-skip>' + escapeHtml(prev[c]) + '</span>' : '—') + '</span>' : '')
          + '</li>';
      }).join('')
    + '</ul>';
}

function perioIsExtracted(n){
  /* C3 (v489): «غير بازغ» لا مواقعَ سبرٍ له ⇒ يُعامَل بالبريو كغائب (خلاياه معطّلة،
     لا يُعدّ بالأسنان، «×» بالطباعة) — بالمسند نفسه الذي يقرؤه كلُّ البريو، ومن الخريطة
     **الحيّة** كالقلع تماماً. الاسمُ باقٍ كي لا تتغيّر ثمانيةُ مواضع نداء. */
  var _skip = function(){ return isExtracted(n) || (typeof condPerioSkip === 'function' && condPerioSkip(teethMap[String(n)])); };
  if (!window.__historyMode) return _skip();
  var saved = teethMap;                       // history mode swaps the global map;
  teethMap = liveTeethMapRef || teethMap;     // extraction must follow the LIVE chart
  var r = _skip();
  teethMap = saved;
  return r;
}
function perioDocName(id){
  var d = (window.CLINIC_DOCTORS_ALL || CLINIC_DOCTORS || []).find(function(x){ return x.id === id; });
  return d ? d.name : '';
}
function initPerioTab(){
  if (perioInited) { perioSupRender(); return; }   /* ج3: سنٌّ زائد أُضيف/قُلع منذ آخر فتح */
  perioInited = true;
  loadPerioExams(null);
}

async function loadPerioExams(selectId){
  var r = await window.sb.from('perio_exams')
    .select('id, provider_id, exam_date, notes, sup_notes, created_at')
    .eq('doctor_id', currentUser.id).eq('patient_id', patientId)
    .order('exam_date', { ascending: false }).order('created_at', { ascending: false });
  if (r.error) {
    if (r.error.code === '42P01' || String(r.error.message || '').indexOf('perio_exams') !== -1) {
      showToast('⚠️ يلزم تطبيق Migration 77 (مخطط اللثة)');
    } else showToast('⚠️ ' + r.error.message);
    return;
  }
  perioExams = r.data || [];
  var sel = document.getElementById('perioExamSel');
  sel.innerHTML = perioExams.map(function(e){
    var nm = perioDocName(e.provider_id);
    return '<option value="' + e.id + '">' + fmtD(e.exam_date) + (nm ? ' — ' + escapeHtml(nm) : '') + '</option>';
  }).join('');
  var has = perioExams.length > 0;
  document.getElementById('perioEmpty').style.display = has ? 'none' : 'block';
  document.getElementById('perioBody').style.display  = has ? 'block' : 'none';
  ['perioCompareBtn','perioPrintBtn','perioDelBtn','perioSaveBtn'].forEach(function(id){
    var b = document.getElementById(id); if (b) b.disabled = !has;
  });
  sel.style.display = has ? '' : 'none';
  if (!has) { perioCurrent = null; return; }
  var pick = selectId && perioExams.some(function(e){ return e.id === selectId; }) ? selectId : perioExams[0].id;
  sel.value = pick;
  await perioLoadExamData(pick);
}

async function perioLoadExamData(id){
  var r = await window.sb.from('perio_measurements').select('*')
    .eq('doctor_id', currentUser.id).eq('exam_id', id);
  if (r.error) { showToast('⚠️ ' + r.error.message); return; }
  perioRows = {}; perioLoadedTeeth = {};
  (r.data || []).forEach(function(row){ perioRows[row.tooth_num] = row; perioLoadedTeeth[row.tooth_num] = 1; });
  perioCurrent = perioExams.find(function(e){ return e.id === id; }) || null;
  perioSupDraft = null;   /* ج3: مسودةُ ملاحظات الزائد تخصّ الفحص الذي كُتبت فيه */
  perioExitCompareState();
  perioDirty = false;
  renderPerioGrid();
}

async function perioPickExam(id){   /* v461: async — مستدعاها onchange فقط */
  if (!id || (perioCurrent && id === perioCurrent.id)) return;
  if (perioDirty && !await SyDialog.confirm({ title: 'تعديلات غير محفوظة', danger: true,
        message: 'لديك تعديلات غير محفوظة — تجاهلها والانتقال؟', confirmText: 'تجاهل وانتقال' })) {
    document.getElementById('perioExamSel').value = perioCurrent ? perioCurrent.id : '';
    return;
  }
  perioLoadExamData(id);
}

/* ── grid ── */
function perioCellInputs(t, sites, dis){
  var out = '';
  for (var i = 0; i < sites.length; i++) {
    var f = 'pd_' + sites[i];
    var row = perioRows[t] || {};
    var v = (row[f] === 0 || row[f]) ? row[f] : '';
    out += '<input type="text" inputmode="numeric" maxlength="2" class="pd-in" data-t="' + t + '" data-f="' + f + '"'
        + (dis ? ' disabled' : '') + ' value="' + v + '"'
        + ' oninput="perioPdInput(this)" onkeydown="perioPdKey(event,this)">';
  }
  return out;
}
/* ── Perio v2 (M93): recession + derived CAL + molar furcation ── */
function perioIsMolar(t){ return (t % 10) >= 6; }   /* أسنانُ FDI الدائمة وحدها — السنُّ الزائد بلا عمود (ج3: ملاحظةٌ بصندوقه) */
function perioCellRec(t, sites, dis){
  var out = '';
  for (var i = 0; i < sites.length; i++) {
    var f = 'rec_' + sites[i];
    var row = perioRows[t] || {};
    var v = (row[f] === 0 || row[f]) ? row[f] : '';
    out += '<input type="text" inputmode="numeric" maxlength="2" class="pd-in rec" data-t="' + t + '" data-f="' + f + '"'
        + (dis ? ' disabled' : '') + ' value="' + v + '"'
        + ' oninput="perioRecInput(this)" onkeydown="perioPdKey(event,this)">';
  }
  return out;
}
function perioCellCal(t, sites){
  var out = '';
  for (var i = 0; i < sites.length; i++) {
    out += '<span class="cal-cell" data-t="' + t + '" data-s="' + sites[i] + '">–</span>';
  }
  return out;
}
function perioFurcCell(t, dis){
  if (!perioIsMolar(t)) return '<span class="furc-na">—</span>';
  var row = perioRows[t] || {};
  var v = (row.furcation === 0 || row.furcation) ? row.furcation : '';
  return '<input type="text" inputmode="numeric" maxlength="1" class="pd-in mob furc" data-t="' + t + '" data-f="furcation"'
      + (dis ? ' disabled' : '') + ' value="' + v + '" oninput="perioMobInput(this)" onkeydown="perioPdKey(event,this)">';
}
/* CAL = PD + Recession (empty recession counts as 0; no PD → no CAL). Derived only — never stored. */
function perioCalcCal(t, s){
  var panel = document.getElementById('tab-perio');
  var pe = panel && panel.querySelector('input[data-t="' + t + '"][data-f="pd_' + s + '"]');
  var re = panel && panel.querySelector('input[data-t="' + t + '"][data-f="rec_' + s + '"]');
  var pd = pe && pe.value !== '' ? parseInt(pe.value, 10) : null;
  var rec = re && re.value !== '' ? parseInt(re.value, 10) : 0;
  return pd === null ? null : pd + rec;
}
function perioCalPaint(t, s){
  var panel = document.getElementById('tab-perio');
  var c = panel && panel.querySelector('.cal-cell[data-t="' + t + '"][data-s="' + s + '"]');
  if (!c) return;
  var v = perioCalcCal(t, s);
  c.textContent = v === null ? '–' : v;
  c.classList.remove('cal-warn','cal-danger');
  if (v !== null) { if (v >= 5) c.classList.add('cal-danger'); else if (v >= 3) c.classList.add('cal-warn'); }
}
function perioCalPaintAll(){
  UPPER_T.concat(LOWER_T).forEach(function(t){
    PERIO_B.concat(PERIO_L).forEach(function(s){ perioCalPaint(t, s); });
  });
}
function perioRecInput(el){
  var v = el.value.replace(/\D/g, '').slice(0, 2);
  if (v !== '' && parseInt(v, 10) > 19) v = '19';
  el.value = v;
  perioCalPaint(el.dataset.t, el.dataset.f.slice(4));
  perioDirty = true;
  updatePerioStats();
  if (v.length === 2 || (v.length === 1 && v !== '1')) perioFocusSeq(parseInt(el.dataset.seq, 10) + 1, 1);
}
/* Pre-M93 detector (#250): 42703/PGRST204 naming a v2 column → strip and retry. */
function perioIsV2ColErr(e){
  return !!(e && (e.code === '42703' || e.code === 'PGRST204') &&
    (String(e.message || '').indexOf('rec_') !== -1 || String(e.message || '').indexOf('furcation') !== -1));
}
/* ── end perio v2 helpers ── */
function perioCellDots(t, sites, dis){
  var out = '';
  for (var i = 0; i < sites.length; i++) {
    var f = 'bop_' + sites[i];
    var on = perioRows[t] && perioRows[t][f];
    out += '<button type="button" class="bop-dot' + (on ? ' on' : '') + (dis ? ' dis' : '') + '" data-t="' + t + '" data-f="' + f + '" onclick="perioBop(this)"></button>';
  }
  return out;
}
function perioArchHtml(arr, lingLabel){
  var head = '<tr><th class="perio-lbl"></th>';
  var pdB = '<tr><td class="perio-lbl">عمق — دهليزي</td>';
  var boB = '<tr><td class="perio-lbl">نزف — دهليزي</td>';
  var pdL = '<tr class="pg-sep"><td class="perio-lbl">عمق — ' + lingLabel + '</td>';
  var boL = '<tr><td class="perio-lbl">نزف — ' + lingLabel + '</td>';
  var mob = '<tr class="pg-sep"><td class="perio-lbl">الحركة (0-3)</td>';
  var recB = '<tr><td class="perio-lbl lbl-rec">انحسار — دهليزي</td>';
  var calB = '<tr class="row-cal"><td class="perio-lbl lbl-cal">CAL — دهليزي</td>';
  var recL = '<tr><td class="perio-lbl lbl-rec">انحسار — ' + lingLabel + '</td>';
  var calL = '<tr class="row-cal"><td class="perio-lbl lbl-cal">CAL — ' + lingLabel + '</td>';
  var furc = '<tr><td class="perio-lbl">تشعب (1-3) — أرحاء</td>';
  for (var i = 0; i < arr.length; i++) {
    var t = arr[i], dis = perioIsExtracted(t);
    var cls = (dis ? 'pg-ex' : '') + (i === 8 ? (dis ? ' ' : '') + 'pg-mid' : '');
    var ex = cls ? ' class="' + cls + '"' : '';
    head += '<th' + ex + '>' + t + '</th>';
    pdB += '<td' + ex + '>' + perioCellInputs(t, PERIO_B, dis) + '</td>';
    boB += '<td' + ex + '>' + perioCellDots(t, PERIO_B, dis) + '</td>';
    pdL += '<td' + ex + '>' + perioCellInputs(t, PERIO_L, dis) + '</td>';
    boL += '<td' + ex + '>' + perioCellDots(t, PERIO_L, dis) + '</td>';
    recB += '<td' + ex + '>' + perioCellRec(t, PERIO_B, dis) + '</td>';
    calB += '<td' + ex + '>' + perioCellCal(t, PERIO_B) + '</td>';
    recL += '<td' + ex + '>' + perioCellRec(t, PERIO_L, dis) + '</td>';
    calL += '<td' + ex + '>' + perioCellCal(t, PERIO_L) + '</td>';
    furc += '<td' + ex + '>' + perioFurcCell(t, dis) + '</td>';
    var mrow = perioRows[t] || {};
    var mv = (mrow.mobility === 0 || mrow.mobility) ? mrow.mobility : '';
    mob += '<td' + ex + '><input type="text" inputmode="numeric" maxlength="1" class="pd-in mob" data-t="' + t + '" data-f="mobility"'
        + (dis ? ' disabled' : '') + ' value="' + mv + '" oninput="perioMobInput(this)" onkeydown="perioPdKey(event,this)"></td>';
  }
  return head + '</tr>' + pdB + '</tr>' + recB + '</tr>' + calB + '</tr>' + boB + '</tr>'
       + pdL + '</tr>' + recL + '</tr>' + calL + '</tr>' + boL + '</tr>'
       + mob + '</tr>' + furc + '</tr>';
}
function renderPerioGrid(){
  document.getElementById('perioUpper').innerHTML = perioArchHtml(UPPER_T, 'حنكي');
  document.getElementById('perioLower').innerHTML = perioArchHtml(LOWER_T, 'لساني');
  var panel = document.getElementById('tab-perio'), seq = 0;
  panel.querySelectorAll('input.pd-in:not(.mob)').forEach(function(el){ el.dataset.seq = ++seq; });
  panel.querySelectorAll('input.pd-in.mob').forEach(function(el){ el.dataset.seq = ++seq; });
  perioMaxSeq = seq;
  panel.querySelectorAll('input.pd-in:not(.mob):not(.rec)').forEach(perioPaint);
  perioCalPaintAll();
  updatePerioStats();
  perioSupRender();
  // M141-ب: وضعُ القراءة — القياساتُ تُعرض ولا تُكتب
  if (window.SyDentSub && window.SyDentSub.isReadOnly()) {
    panel.querySelectorAll('input.pd-in').forEach(function(el){ el.readOnly = true; });
  }
}

/* ── input behaviour ── */
function perioPaint(el){
  el.classList.remove('pd-warn','pd-danger');
  var n = parseInt(el.value, 10);
  if (!isNaN(n)) { if (n >= 6) el.classList.add('pd-danger'); else if (n >= 4) el.classList.add('pd-warn'); }
}
function perioFocusSeq(s, dir){
  var panel = document.getElementById('tab-perio');
  while (s >= 1 && s <= perioMaxSeq) {
    var el = panel.querySelector('.pd-in[data-seq="' + s + '"]');
    if (el && !el.disabled) { el.focus(); el.select(); return; }
    s += dir;
  }
}
function perioPdInput(el){
  var v = el.value.replace(/\D/g, '').slice(0, 2);
  if (v !== '' && parseInt(v, 10) > 19) v = '19';
  el.value = v;
  perioPaint(el);
  perioCalPaint(el.dataset.t, el.dataset.f.slice(3));
  perioDirty = true;
  updatePerioStats();
  if (v.length === 2 || (v.length === 1 && v !== '1')) perioFocusSeq(parseInt(el.dataset.seq, 10) + 1, 1);
}
function perioMobInput(el){
  var v = el.value.replace(/\D/g, '').slice(0, 1);
  if (v !== '' && parseInt(v, 10) > 3) v = '3';
  el.value = v;
  perioDirty = true;
  if (v !== '') perioFocusSeq(parseInt(el.dataset.seq, 10) + 1, 1);
}
function perioPdKey(e, el){
  if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); perioFocusSeq(parseInt(el.dataset.seq, 10) + 1, 1); }
  else if (e.key === 'Backspace' && el.value === '') { e.preventDefault(); perioFocusSeq(parseInt(el.dataset.seq, 10) - 1, -1); }
}
function perioBop(el){
  if (window.SyDentSub && window.SyDentSub.blockReadOnly()) return;   /* M141-ب */
  if (perioCompare) return;
  el.classList.toggle('on');
  perioDirty = true;
  updatePerioStats();
}

/* ── indicators ── */
function updatePerioStats(){
  var panel = document.getElementById('tab-perio');
  var w4 = 0, w6 = 0, bopOn = 0, bopAll = 0, teeth = 0;
  UPPER_T.concat(LOWER_T).forEach(function(t){ if (!perioIsExtracted(t)) teeth++; });
  panel.querySelectorAll('input.pd-in:not(.mob):not(.rec):not(:disabled)').forEach(function(el){
    var n = parseInt(el.value, 10);
    if (!isNaN(n)) { if (n >= 6) w6++; else if (n >= 4) w4++; }
  });
  panel.querySelectorAll('.bop-dot:not(.dis)').forEach(function(d){ bopAll++; if (d.classList.contains('on')) bopOn++; });
  var cal5 = 0;
  UPPER_T.concat(LOWER_T).forEach(function(t){
    if (perioIsExtracted(t)) return;
    PERIO_B.concat(PERIO_L).forEach(function(s){
      var cv = perioCalcCal(t, s);
      if (cv !== null && cv >= 5) cal5++;
    });
  });
  var pct = bopAll ? Math.round(bopOn * 100 / bopAll) : 0;
  var cp = (perioCompare && perioCmpPrev) ? perioCmpPrev : null;
  document.getElementById('perioStats').innerHTML =
    '<span>أسنان مفحوصة: ' + teeth + '</span>' +
    '<span style="border-color:var(--red);">نزف BOP: ' + pct + '٪' + (cp ? ' (كان ' + cp.pct + '٪)' : '') + '</span>' +
    '<span style="border-color:var(--yellow);">مواقع ≥4مم: ' + w4 + (cp ? ' (كان ' + cp.w4 + ')' : '') + '</span>' +
    '<span style="border-color:var(--red);">مواقع ≥6مم: ' + w6 + (cp ? ' (كان ' + cp.w6 + ')' : '') + '</span>' +
    '<span style="border-color:var(--purple);">CAL ≥5مم: ' + cal5 + (cp && cp.cal5 !== undefined ? ' (كان ' + cp.cal5 + ')' : '') + '</span>' +
    (cp && cp.better !== undefined ? '<span class="perio-cmp-sum">مقابل ' + fmtD(cp.date) + ': <b class="cmp-better-t">▼ تحسّن ' + cp.better + '</b> · <b class="cmp-worse-t">▲ تراجع ' + cp.worse + '</b> · ثبات ' + cp.same
      + (cp.bopStop || cp.bopNew ? ' · نزف: توقّف ' + cp.bopStop + ' / جديد ' + cp.bopNew : '') + '</span>' : '');
}

/* ── save ── */
var perioSave = ppGuarded('perioSave', _perioSave_inner, 'جارٍ الحفظ…');   /* v284: قفل + انشغال */
async function _perioSave_inner() {
  if (!perioCurrent || perioCompare) return;
  var panel = document.getElementById('tab-perio');
  var rows = [], cleared = [];
  UPPER_T.concat(LOWER_T).forEach(function(t){
    if (perioIsExtracted(t)) return;
    var row = { doctor_id: currentUser.id, exam_id: perioCurrent.id, tooth_num: t }, any = false;
    PERIO_B.concat(PERIO_L).forEach(function(s){
      var f = 'pd_' + s, el = panel.querySelector('input[data-t="' + t + '"][data-f="' + f + '"]');
      var v = el && el.value !== '' ? parseInt(el.value, 10) : null;
      row[f] = v; if (v !== null) any = true;
      var bf = 'bop_' + s, d = panel.querySelector('.bop-dot[data-t="' + t + '"][data-f="' + bf + '"]');
      var on = !!(d && d.classList.contains('on'));
      row[bf] = on; if (on) any = true;
    });
    var mEl = panel.querySelector('input[data-t="' + t + '"][data-f="mobility"]');
    row.mobility = mEl && mEl.value !== '' ? parseInt(mEl.value, 10) : null;
    if (row.mobility !== null) any = true;
    PERIO_B.concat(PERIO_L).forEach(function(s){
      var rf = 'rec_' + s, rEl = panel.querySelector('input[data-t="' + t + '"][data-f="' + rf + '"]');
      var rv = rEl && rEl.value !== '' ? parseInt(rEl.value, 10) : null;
      row[rf] = rv; if (rv !== null) any = true;
    });
    var fEl = panel.querySelector('input[data-t="' + t + '"][data-f="furcation"]');
    row.furcation = fEl && fEl.value !== '' ? parseInt(fEl.value, 10) : null;
    if (row.furcation !== null) any = true;
    if (any) rows.push(row);
    else if (perioLoadedTeeth[t]) cleared.push(t);
  });
  if (rows.length) {
    var r1 = await window.sb.from('perio_measurements').upsert(rows, { onConflict: 'exam_id,tooth_num' });
    if (r1.error && perioIsV2ColErr(r1.error)) {
      var slim = rows.map(function(r0){
        var c = Object.assign({}, r0);
        PERIO_B.concat(PERIO_L).forEach(function(s){ delete c['rec_' + s]; });
        delete c.furcation;
        return c;
      });
      r1 = await window.sb.from('perio_measurements').upsert(slim, { onConflict: 'exam_id,tooth_num' });
      if (!r1.error) showToast('⚠️ حُفظ الجسّ فقط — يلزم تطبيق Migration 93 لحفظ الانحسار والتشعب');
    }
    if (r1.error) { showToast('⚠️ ' + r1.error.message); return; }
  }
  if (cleared.length) {
    var r2 = await window.sb.from('perio_measurements').delete()
      .eq('doctor_id', currentUser.id).eq('exam_id', perioCurrent.id).in('tooth_num', cleared);
    if (r2.error) { showToast('⚠️ ' + r2.error.message); return; }
  }
  /* ج3: ملاحظاتُ الأسنان الزائدة — تُكتب فقط إن تغيّرت */
  var supNotes = perioSupCollect();
  if (!perioSupSame(supNotes, perioCurrent.sup_notes)) {
    var r3 = await window.sb.from('perio_exams').update({ sup_notes: supNotes })
      .eq('doctor_id', currentUser.id).eq('id', perioCurrent.id);
    if (r3.error) { showToast('⚠️ ' + r3.error.message); return; }
    perioCurrent.sup_notes = supNotes;
  }
  perioSupDraft = null;
  perioLoadedTeeth = {};
  rows.forEach(function(r){ perioLoadedTeeth[r.tooth_num] = 1; });
  perioDirty = false;
  if (window.logAudit) window.logAudit('perio.update', {
    entityId: perioCurrent.id, patientId: patientId, patientName: (patient && patient.name) || '',
    description: 'حفظ فحص اللثة ' + fmtD(perioCurrent.exam_date) + ' — ' + rows.length + ' سن',
    newValue: { exam_date: perioCurrent.exam_date, teeth: rows.length, sup_notes: supNotes ? Object.keys(supNotes).length : 0 }
  });
  showToast('💾 حُفظ فحص اللثة (' + rows.length + ' سناً)');
}

/* ── new / delete ── */
async function perioNewExam(){   /* v461: async — مستدعاها onclick فقط */
  if (perioDirty && !await SyDialog.confirm({ title: 'تعديلات غير محفوظة', danger: true,
        message: 'لديك تعديلات غير محفوظة — المتابعة بدونها؟', confirmText: 'متابعة بدونها' })) return;
  document.getElementById('perioNewDate').value = _fmtYmd(new Date());
  document.getElementById('perioNewNotes').value = '';
  var def = '';
  try { def = getDefaultProviderId() || ''; } catch(_e) {}
  if (!def && CLINIC_DOCTORS && CLINIC_DOCTORS.length) def = CLINIC_DOCTORS[0].id;
  document.getElementById('perioNewProv').innerHTML =
    '<option value="">—</option>' + (CLINIC_DOCTORS || []).map(function(d){
      return '<option value="' + d.id + '"' + (d.id === def ? ' selected' : '') + '>' + escapeHtml(d.name) + '</option>';
    }).join('');
  document.getElementById('perioCopyWrap').style.display = perioExams.length ? 'flex' : 'none';
  document.getElementById('perioNewCopy').checked = perioExams.length > 0;
  document.getElementById('perioNewModal').style.display = 'flex';
}
var perioCreateExam = ppGuarded('perioCreateExam', _perioCreateExam_inner, 'جارٍ الحفظ…');   /* v284: قفل + انشغال */
async function _perioCreateExam_inner() {
  var d = document.getElementById('perioNewDate').value;
  if (!d) { showToast('⚠️ حدّد تاريخ الفحص'); return; }
  var prov = document.getElementById('perioNewProv').value || null;
  var notes = document.getElementById('perioNewNotes').value.trim() || null;
  var newRow = { doctor_id: currentUser.id, patient_id: patientId, provider_id: prov, exam_date: d, notes: notes };
  /* ج3: «نسخ قيم آخر فحص» ينسخ ملاحظاتِ الأسنان الزائدة الموجودة الآن فقط (المقلوعُ لا يُنقل) */
  if (document.getElementById('perioNewCopy').checked && perioExams.length && perioExams[0].sup_notes) {
    var _live = perioSupLive(), _src = perioExams[0].sup_notes, _cp = {};
    Object.keys(_src).forEach(function(k){ if (_live.indexOf(k) !== -1) _cp[k] = _src[k]; });
    var _cl = perioSupClean(_cp); if (_cl) newRow.sup_notes = _cl;
  }
  var ins = await window.sb.from('perio_exams').insert(newRow).select().single();
  if (ins.error) { showToast('⚠️ ' + ins.error.message); return; }
  if (document.getElementById('perioNewCopy').checked && perioExams.length) {
    var prev = await window.sb.from('perio_measurements').select('*')
      .eq('doctor_id', currentUser.id).eq('exam_id', perioExams[0].id);
    if (!prev.error && prev.data && prev.data.length) {
      var copies = prev.data.map(function(m){
        var c = Object.assign({}, m);
        delete c.id; c.exam_id = ins.data.id;
        return c;
      });
      var cr = await window.sb.from('perio_measurements').insert(copies);
      if (cr.error) showToast('⚠️ تعذّر نسخ القيم: ' + cr.error.message);
    }
  }
  if (window.logAudit) window.logAudit('perio.create', {
    entityId: ins.data.id, patientId: patientId, patientName: (patient && patient.name) || '',
    description: 'فحص لثة جديد ' + fmtD(d), newValue: { exam_date: d }
  });
  document.getElementById('perioNewModal').style.display = 'none';
  perioDirty = false;
  showToast('✅ أُنشئ فحص اللثة');
  await loadPerioExams(ins.data.id);
}
var perioDeleteExam = ppGuarded('perioDeleteExam', _perioDeleteExam_inner, 'جارٍ الحذف…');   /* v284: قفل + انشغال */
async function _perioDeleteExam_inner() {
  if (!perioCurrent) return;
  if (!await SyDialog.confirm({ message: 'حذف فحص ' + fmtD(perioCurrent.exam_date) + ' نهائياً مع كل قياساته؟', danger: true })) return;
  var r = await window.sb.from('perio_exams').delete()
    .eq('doctor_id', currentUser.id).eq('id', perioCurrent.id);
  if (r.error) { showToast('⚠️ ' + r.error.message); return; }
  if (window.logAudit) window.logAudit('perio.delete', {
    entityId: perioCurrent.id, patientId: patientId, patientName: (patient && patient.name) || '',
    description: 'حذف فحص اللثة ' + fmtD(perioCurrent.exam_date) + ' مع قياساته', oldValue: { exam_date: perioCurrent.exam_date }
  });
  showToast('🗑 حُذف الفحص');
  perioDirty = false;
  await loadPerioExams(null);
}

/* ── compare with previous exam ── */
function perioClearCompareMarks(){
  var panel = document.getElementById('tab-perio');
  /* v634: unwrap the «previous value» stacks (input stays where it was) */
  panel.querySelectorAll('.pd-stack').forEach(function(st){
    var inp = st.querySelector('input'); if (inp) st.parentNode.insertBefore(inp, st); st.remove();
  });
  panel.querySelectorAll('.pd-in').forEach(function(el){
    el.classList.remove('cmp-worse','cmp-better','cmp-same'); el.title = '';
  });
  panel.querySelectorAll('.bop-dot').forEach(function(d){
    d.classList.remove('cmp-worse','cmp-better'); d.title = '';
  });
  perioCmpLocked.forEach(function(d){ d.style.pointerEvents = ''; });
  perioCmpLocked = [];
}
function perioExitCompareState(){
  var panel = document.getElementById('tab-perio');
  perioClearCompareMarks();
  var cs = document.getElementById('perioCmpSel'); if (cs) { cs.style.display = 'none'; cs.innerHTML = ''; }
  perioCmpExam = null; perioCmpRows = null;
  panel.querySelectorAll('.pd-in').forEach(function(el){
    el.classList.remove('cmp-worse','cmp-better'); el.readOnly = false; el.title = '';
  });
  panel.querySelectorAll('.bop-dot').forEach(function(d){
    d.classList.remove('cmp-worse','cmp-better'); d.title = '';
  });
  perioCmpLocked.forEach(function(d){ d.style.pointerEvents = ''; });
  perioCmpLocked = [];
  perioCmpPrev = null;
  perioCompare = false;
  var b = document.getElementById('perioCompareBtn');
  if (b) b.textContent = '🔍 مقارنة بالسابق';
  var sv = document.getElementById('perioSaveBtn');
  if (sv && perioExams.length) sv.disabled = false;
  updatePerioStats();
  perioSupRender();
}
async function perioToggleCompare(){
  if (perioCompare) { perioExitCompareState(); return; }
  if (!perioCurrent) return;
  var idx = perioExams.findIndex(function(e){ return e.id === perioCurrent.id; });
  var older = idx >= 0 ? perioExams.slice(idx + 1) : [];
  if (!older.length) { showToast('لا يوجد فحص أسبق للمقارنة'); return; }
  /* v634: any older exam can be the baseline (default: the previous one) — e.g. the first exam vs today after treatment */
  var cs = document.getElementById('perioCmpSel');
  if (cs) {
    cs.innerHTML = older.map(function(e){ var nm = perioDocName(e.provider_id); return '<option value="' + e.id + '">مقابل ' + fmtD(e.exam_date) + (nm ? ' — ' + escapeHtml(nm) : '') + '</option>'; }).join('');
    cs.value = older[0].id;
    cs.style.display = older.length > 1 ? '' : 'none';
  }
  await perioRunCompare(older[0].id);
}
async function perioRunCompare(prevId){
  var prev = perioExams.find(function(e){ return e.id === prevId; });
  if (!prev || !perioCurrent) return;
  var r = await window.sb.from('perio_measurements').select('*')
    .eq('doctor_id', currentUser.id).eq('exam_id', prev.id);
  if (r.error) { showToast('⚠️ ' + r.error.message); return; }
  var pm = {}; (r.data || []).forEach(function(row){ pm[row.tooth_num] = row; });
  perioClearCompareMarks();
  var panel = document.getElementById('tab-perio');
  var nBetter = 0, nWorse = 0, nSame = 0, nBopNew = 0, nBopStop = 0;
  panel.querySelectorAll('input.pd-in:not(.mob):not(.rec):not(:disabled)').forEach(function(el){
    el.readOnly = true;
    var t = el.dataset.t, f = el.dataset.f;
    var cur = el.value === '' ? null : parseInt(el.value, 10);
    var pv = pm[t] && (pm[t][f] === 0 || pm[t][f]) ? pm[t][f] : null;
    if (cur === null && pv === null) return;
    var cls = '';
    if (cur !== null && pv !== null) {
      if (cur > pv) { cls = 'cmp-worse'; nWorse++; }
      else if (cur < pv) { cls = 'cmp-better'; nBetter++; }
      else { cls = 'cmp-same'; nSame++; }
      el.title = 'كان: ' + pv;
    } else if (pv !== null) { el.title = 'كان: ' + pv + ' — الآن فارغ'; }
    else { el.title = 'جديد (لم يُقَس سابقاً)'; }
    if (cls) el.classList.add(cls);
    /* v634: the previous value under the number — visible on phones/tablets too (a title needs a mouse) */
    var st = document.createElement('span');
    st.className = 'pd-stack';
    el.parentNode.insertBefore(st, el);
    st.appendChild(el);
    var pr = document.createElement('span');
    pr.className = 'pd-prev' + (cls ? ' ' + cls : '');
    pr.textContent = pv === null ? '–' : String(pv);
    pr.setAttribute('aria-label', pv === null ? 'لم يُقَس سابقاً' : 'كان ' + pv);
    st.appendChild(pr);
  });
  panel.querySelectorAll('input.pd-in.rec, input.pd-in.mob').forEach(function(el){ el.readOnly = true; });
  panel.querySelectorAll('.bop-dot:not(.dis)').forEach(function(d){
    d.style.pointerEvents = 'none'; perioCmpLocked.push(d);
    var now = d.classList.contains('on');
    var was = !!(pm[d.dataset.t] && pm[d.dataset.t][d.dataset.f]);
    if (now && !was) { d.classList.add('cmp-worse'); d.title = 'نزف جديد (لم يكن ينزف)'; nBopNew++; }
    else if (!now && was) { d.classList.add('cmp-better'); d.title = 'توقف النزف (كان ينزف)'; nBopStop++; }
  });
  /* previous-exam summary for the stats chips */
  var pOn = 0, pAll = 0, p4 = 0, p6 = 0, pCal5 = 0;
  UPPER_T.concat(LOWER_T).forEach(function(t){
    if (perioIsExtracted(t)) return;
    var row = pm[t] || {};
    PERIO_B.concat(PERIO_L).forEach(function(s){
      pAll++;
      if (row['bop_' + s]) pOn++;
      var v = row['pd_' + s];
      if (v === 0 || v) {
        if (v >= 6) p6++; else if (v >= 4) p4++;
        if (v + (row['rec_' + s] || 0) >= 5) pCal5++;
      }
    });
  });
  perioCmpPrev = { pct: pAll ? Math.round(pOn * 100 / pAll) : 0, w4: p4, w6: p6, cal5: pCal5,
                   better: nBetter, worse: nWorse, same: nSame, bopNew: nBopNew, bopStop: nBopStop, date: prev.exam_date };
  perioCmpExam = prev; perioCmpRows = pm;
  perioCompare = true;
  updatePerioStats();
  perioSupRender();
  document.getElementById('perioCompareBtn').textContent = '✕ إنهاء المقارنة';
  document.getElementById('perioSaveBtn').disabled = true;
  showToast('🔍 مقارنة بفحص ' + fmtD(prev.exam_date));
}

/* ── print ── */
/* Snapshot live perio values straight from the DOM inputs/dots so print matches
   exactly what's on screen — regardless of dirty/saved state. perioRows is only
   the load-time baseline and is never updated on type or save. */
function perioSnapshotFromDom(){
  var panel = document.getElementById('tab-perio');
  var snap = {};
  UPPER_T.concat(LOWER_T).forEach(function(t){
    var row = {};
    PERIO_B.concat(PERIO_L).forEach(function(s){
      var el = panel && panel.querySelector('input[data-t="' + t + '"][data-f="pd_' + s + '"]');
      row['pd_' + s] = (el && el.value !== '') ? parseInt(el.value, 10) : null;
      var d = panel && panel.querySelector('.bop-dot[data-t="' + t + '"][data-f="bop_' + s + '"]');
      row['bop_' + s] = !!(d && d.classList.contains('on'));
    });
    var mEl = panel && panel.querySelector('input[data-t="' + t + '"][data-f="mobility"]');
    row.mobility = (mEl && mEl.value !== '') ? parseInt(mEl.value, 10) : null;
    PERIO_B.concat(PERIO_L).forEach(function(s){
      var re = panel && panel.querySelector('input[data-t="' + t + '"][data-f="rec_' + s + '"]');
      row['rec_' + s] = (re && re.value !== '') ? parseInt(re.value, 10) : null;
    });
    var fe = panel && panel.querySelector('input[data-t="' + t + '"][data-f="furcation"]');
    row.furcation = (fe && fe.value !== '') ? parseInt(fe.value, 10) : null;
    snap[t] = row;
  });
  return snap;
}
function perioPrintArch(arr, lingLabel, src, cmp){
  src = src || perioRows;
  /* v634: in comparison mode each depth carries its change — ▼ green = improved (shallower), ▲ red = worse; works in grey print too */
  function mark(v, t, f){
    if (!(v === 0 || v)) return '–';
    if (!cmp) return v;
    var pv = cmp[t] && (cmp[t][f] === 0 || cmp[t][f]) ? cmp[t][f] : null;
    if (pv === null || pv === v) return v;
    return v < pv ? '<b style="color:#15803d;">' + v + '▼</b>' : '<b style="color:#b91c1c;">' + v + '▲</b>';
  }
  var td = 'border:1px solid #999;padding:3px 4px;text-align:center;font-size:11px;';
  var lb = td + 'font-weight:700;background:#f0f0f0;white-space:nowrap;';
  var MID = 'border-right:3px double #555;';
  function pdCells(sites){
    var s = '';
    arr.forEach(function(t, i){
      var row = src[t] || {}, parts = [];
      sites.forEach(function(x){ parts.push(mark(row['pd_' + x], t, 'pd_' + x)); });
      s += '<td style="' + td + (i === 8 ? MID : '') + '">' + (perioIsExtracted(t) ? '×' : parts.join(' · ')) + '</td>';
    });
    return s;
  }
  function bopCells(sites){
    var s = '';
    arr.forEach(function(t, i){
      var row = src[t] || {}, parts = [];
      sites.forEach(function(x){ parts.push(row['bop_' + x] ? '●' : '·'); });
      s += '<td style="' + td + (i === 8 ? MID : '') + '">' + (perioIsExtracted(t) ? '×' : parts.join(' ')) + '</td>';
    });
    return s;
  }
  function recCells(sites){
    var s = '';
    arr.forEach(function(t, i){
      var row = src[t] || {}, parts = [];
      sites.forEach(function(x){ var v = row['rec_' + x]; parts.push((v === 0 || v) ? v : '–'); });
      s += '<td style="' + td + (i === 8 ? MID : '') + '">' + (perioIsExtracted(t) ? '×' : parts.join(' · ')) + '</td>';
    });
    return s;
  }
  function calCells(sites){
    var s = '';
    arr.forEach(function(t, i){
      var row = src[t] || {}, parts = [], worst = 0;
      sites.forEach(function(x){
        var pd = row['pd_' + x];
        if (pd === 0 || pd) {
          var cv = pd + (row['rec_' + x] || 0);
          if (cv > worst) worst = cv;
          parts.push(cv);
        } else parts.push('–');
      });
      var bg = worst >= 5 ? 'background:#fbd5d5;' : (worst >= 3 ? 'background:#fdecc8;' : '');
      s += '<td style="' + td + 'font-weight:700;' + bg + (i === 8 ? MID : '') + '">' + (perioIsExtracted(t) ? '×' : parts.join(' · ')) + '</td>';
    });
    return s;
  }
  var head = '', mob = '', furc = '';
  arr.forEach(function(t, i){
    head += '<th style="' + lb + (i === 8 ? MID : '') + '">' + t + '</th>';
    var row = src[t] || {};
    var mv = (row.mobility === 0 || row.mobility) ? row.mobility : '–';
    mob += '<td style="' + td + (i === 8 ? MID : '') + '">' + (perioIsExtracted(t) ? '×' : mv) + '</td>';
    var fv = perioIsMolar(t) ? ((row.furcation === 0 || row.furcation) ? row.furcation : '–') : '—';
    furc += '<td style="' + td + (i === 8 ? MID : '') + '">' + (perioIsExtracted(t) ? '×' : fv) + '</td>';
  });
  return '<table style="border-collapse:collapse;width:100%;margin:8px 0;">'
    + '<tr><th style="' + lb + '"></th>' + head + '</tr>'
    + '<tr><td style="' + lb + '">عمق — دهليزي</td>' + pdCells(PERIO_B) + '</tr>'
    + '<tr><td style="' + lb + '">انحسار — دهليزي</td>' + recCells(PERIO_B) + '</tr>'
    + '<tr><td style="' + lb + '">CAL — دهليزي</td>' + calCells(PERIO_B) + '</tr>'
    + '<tr><td style="' + lb + '">نزف — دهليزي</td>' + bopCells(PERIO_B) + '</tr>'
    + '<tr><td style="' + lb + '">عمق — ' + lingLabel + '</td>' + pdCells(PERIO_L) + '</tr>'
    + '<tr><td style="' + lb + '">انحسار — ' + lingLabel + '</td>' + recCells(PERIO_L) + '</tr>'
    + '<tr><td style="' + lb + '">CAL — ' + lingLabel + '</td>' + calCells(PERIO_L) + '</tr>'
    + '<tr><td style="' + lb + '">نزف — ' + lingLabel + '</td>' + bopCells(PERIO_L) + '</tr>'
    + '<tr><td style="' + lb + '" data-en="Mobility">الحركة</td>' + mob + '</tr>'
    + '<tr><td style="' + lb + '">التشعب</td>' + furc + '</tr>'
    + '</table>';
}
/* v634: the patient's comparison page — which exams, before/after table, a plain sentence, the legend */
function perioPrintCompareBlock(){
  var cp = perioCmpPrev, now = perioNowStats();
  var td = 'border:1px solid #999;padding:4px 8px;text-align:center;font-size:12px;';
  var th = td + 'font-weight:700;background:#f0f0f0;';
  function row(lbl, a, b, lowerIsBetter){
    var d = b - a, col = d === 0 ? '#333' : ((d < 0) === lowerIsBetter ? '#15803d' : '#b91c1c');
    return '<tr><td style="' + th + '">' + lbl + '</td><td style="' + td + '">' + a + '</td><td style="' + td + '">' + b + '</td>'
      + '<td style="' + td + 'font-weight:700;color:' + col + ';">' + (d === 0 ? '—' : (d > 0 ? '+' : '') + d) + '</td></tr>';
  }
  var sentence = cp.better > cp.worse
    ? 'تحسّنت حالة اللثة: نقص عمق الجيب في ' + cp.better + ' موقعاً' + (cp.worse ? '، وزاد في ' + cp.worse : '') + '.'
    : (cp.worse > cp.better ? 'تحتاج اللثة متابعة: زاد عمق الجيب في ' + cp.worse + ' موقعاً' + (cp.better ? '، ونقص في ' + cp.better : '') + '.'
      : 'حالة اللثة مستقرة مقارنة بالفحص السابق.');
  return '<div style="font-size:13px;font-weight:800;margin:6px 0 4px;">مقارنة: ' + fmtD(cp.date) + ' ← ' + fmtD(perioCurrent.exam_date) + '</div>'
    + '<div style="font-size:12.5px;margin:0 0 6px;">' + sentence + '</div>'
    + '<table style="border-collapse:collapse;margin:0 0 8px;">'
    + '<tr><th style="' + th + '"></th><th style="' + th + '">' + fmtD(cp.date) + '</th><th style="' + th + '">' + fmtD(perioCurrent.exam_date) + '</th><th style="' + th + '">الفرق</th></tr>'
    + row('نزف عند السبر (٪)', cp.pct, now.pct, true)
    + row('مواقع 4–5 مم', cp.w4, now.w4, true)
    + row('مواقع ≥6 مم', cp.w6, now.w6, true)
    + row('CAL ≥5 مم', cp.cal5, now.cal5, true)
    + '</table>'
    + '<div style="font-size:11px;color:#333;margin:0 0 4px;">في الجداول: <b style="color:#15803d;">▼</b> تحسّن (عمقٌ أقل) · <b style="color:#b91c1c;">▲</b> تراجع (عمقٌ أكبر) — مقابل فحص ' + fmtD(cp.date) + '</div>';
}
/* the current numbers as plain values (the stats chips hold text) */
function perioNowStats(){
  var panel = document.getElementById('tab-perio');
  var w4 = 0, w6 = 0, bopOn = 0, bopAll = 0, cal5 = 0;
  panel.querySelectorAll('input.pd-in:not(.mob):not(.rec):not(:disabled)').forEach(function(el){
    var n = parseInt(el.value, 10); if (!isNaN(n)) { if (n >= 6) w6++; else if (n >= 4) w4++; }
  });
  panel.querySelectorAll('.bop-dot:not(.dis)').forEach(function(d){ bopAll++; if (d.classList.contains('on')) bopOn++; });
  UPPER_T.concat(LOWER_T).forEach(function(t){
    if (perioIsExtracted(t)) return;
    PERIO_B.concat(PERIO_L).forEach(function(s){ var cv = perioCalcCal(t, s); if (cv !== null && cv >= 5) cal5++; });
  });
  return { pct: bopAll ? Math.round(bopOn * 100 / bopAll) : 0, w4: w4, w6: w6, cal5: cal5 };
}
function perioPrint(){
  if (!perioCurrent) return;
  var perioSrc = perioSnapshotFromDom();
  var nm = perioDocName(perioCurrent.provider_id);
  var statsTxt = Array.prototype.map.call(
    document.querySelectorAll('#perioStats span'),
    function(s){ return s.textContent; }
  ).join(' · ');
  var html = '<div style="font-family:\'Cairo\',sans-serif;direction:rtl;color:#111;">'
    + '<h2 style="margin:0 0 4px;">🦷 مخطط اللثة</h2>'
    + '<div style="font-size:13px;margin-bottom:2px;"><b>' + escapeHtml((patient && patient.name) || '') + '</b>'
    + ' — ' + fmtD(perioCurrent.exam_date) + (nm ? ' — ' + escapeHtml(nm) : '') + '</div>'
    + (perioCurrent.notes ? '<div style="font-size:12px;color:#444;margin-bottom:4px;">' + escapeHtml(perioCurrent.notes) + '</div>' : '')
    + (perioCompare && perioCmpPrev && perioCmpRows ? perioPrintCompareBlock() : '<div style="font-size:12px;margin:4px 0 8px;">' + statsTxt + '</div>')
    + '<div style="font-weight:800;font-size:12.5px;">الفك العلوي</div>' + perioPrintArch(UPPER_T, 'حنكي', perioSrc, perioCompare ? perioCmpRows : null)
    + '<div style="font-weight:800;font-size:12.5px;">الفك السفلي</div>' + perioPrintArch(LOWER_T, 'لساني', perioSrc, perioCompare ? perioCmpRows : null)
    + perioSupPrintHtml()
    + '<div style="font-size:10.5px;color:#555;margin-top:6px;">● نزف عند السبر · × سن مقلوع · القيم بالملم (أنسي · وسط · وحشي) · CAL = العمق + الانحسار (الانحسار الفارغ = 0) · التشعب على الأرحاء: 1=I · 2=II · 3=III · — لا ينطبق</div>'
    + '</div>';
  var pr = document.getElementById('printRoot');
  pr.innerHTML = html;
  document.body.classList.add('printing');
  var cleanup = function(){
    document.body.classList.remove('printing');
    window.removeEventListener('afterprint', cleanup);
  };
  window.addEventListener('afterprint', cleanup);
  window.print();
}
/* ═══════════════ end periodontal charting ═══════════════ */

/* ═══════════════ ✏️ مسودة الشرح (v342) ═══════════════
   طبقة رسم مؤقتة فوق مخطط الأسنان يشرح بها الطبيب للمريض: ٧ ألوان · قلم
   رفيع/عريض · ممحاة بحجم متغيّر · تراجع · مسح الكل. الرسم يعيش بالذاكرة فقط
   (صفر DB · صفر localStorage — جهاز العيادة مشترك) ويُمسح عند الإغلاق بأي
   مسار (✕ · Escape · تبديل التبويب · مغادرة الصفحة). الاستثناء الوحيد طلبٌ
   صريح: «حفظ بملفات المريض» يرسم المخطط + الرسم صورةً JPEG ويرفعها عبر
   SyDentFiles.upload (نفس مسار تبويب الملفات حرفياً).
   الهندسة: المخطط يُصغَّر ليتّسع لعرض البطاقة (CSS zoom عبر --draft-z على
   body — لا على #jawWrap كي لا تحمله نسخة الطباعة) ويُقفل تمريره الأفقي،
   والنقاط تُخزَّن بـ«وحدات المخطط» (px غير مصغَّرة) نسبةً لخط المنتصف السنّي
   وأعلى #jawWrap ⇒ تبقى على الأسنان نفسها عند تدوير الجهاز أو تغيير العرض.
   متنافٍ مع الفحص الأولي/التحديد المتعدد/العرض التاريخي؛ ومداخل التعديل
   الأربعة (openToothModal · endToothWatch · openNewSessionEntry ·
   openRegionalTreatmentPicker) ترفض برسالة ما دامت المسودة مفتوحة. */
window.__draftMode = false;
var DRAFT_COLORS = [
  { k: 'ink',    l: 'حبر',     c: null },        // أسود بالفاتح · أبيض بالداكن (يُحسب لحظة الرسم)
  { k: 'red',    l: 'أحمر',    c: '#ef4444' },
  { k: 'blue',   l: 'أزرق',    c: '#3b82f6' },
  { k: 'green',  l: 'أخضر',    c: '#16a34a' },
  { k: 'orange', l: 'برتقالي', c: '#f97316' },
  { k: 'purple', l: 'بنفسجي',  c: '#a855f7' },
  { k: 'pink',   l: 'وردي',    c: '#ec4899' }
];
var DRAFT_WIDTHS = { thin: 3, thick: 8 };      // بوحدات المخطط
var DRAFT_ERASER_DEFAULT = 28;
var _draft = null;                              // null = المسودة مغلقة

function draftInk() {
  var dark = document.documentElement.getAttribute('data-theme') === 'dark';
  return dark ? '#f1f5f9' : '#111827';
}
function draftColorOf(k) {
  for (var i = 0; i < DRAFT_COLORS.length; i++) {
    if (DRAFT_COLORS[i].k === k) return DRAFT_COLORS[i].c || draftInk();
  }
  return draftInk();
}

function toggleDraftMode() {
  if (window.__draftMode) { draftClose(); return; }
  if (window.__historyMode) { showToast('🕰️ أنهِ العرض التاريخي أولاً'); return; }
  if (window.__examMode) { showToast('🩺 أنهِ وضع الفحص الأولي أولاً'); return; }
  if (window.__batchMode) { showToast('☑️ أنهِ وضع التحديد المتعدد أولاً'); return; }
  draftOpen();
}

function draftBuildTools() {
  var box = document.getElementById('draftSwatches');
  if (!box || box.childNodes.length) return;
  DRAFT_COLORS.forEach(function (dc) {
    var b = document.createElement('button');
    b.type = 'button';
    b.className = 'draft-sw';
    b.setAttribute('data-dk', dc.k);
    b.setAttribute('title', dc.l);
    b.setAttribute('aria-label', 'لون ' + dc.l);
    if (dc.c) b.style.background = dc.c;
    else b.classList.add('draft-sw-ink');
    b.addEventListener('click', function () { draftSetColor(dc.k); });
    box.appendChild(b);
  });
}

function draftOpen() {
  var cv = document.getElementById('draftCanvas');
  var jw = document.getElementById('jawWrap');
  if (!cv || !jw || !cv.getContext) { showToast('⚠️ المسودة غير مدعومة على هذا المتصفح', true); return; }
  draftBuildTools();
  _draft = {
    strokes: [], hist: [], cur: null, pid: null, sawPen: false,
    tool: 'pen', color: 'red', width: 'thin', eraser: DRAFT_ERASER_DEFAULT,
    cv: cv, ctx: cv.getContext('2d'), z: 1, ox: 0, oy: 0, dpr: 1, raf: 0, ro: null, mo: null, h: {}
  };
  window.__draftMode = true;
  document.body.classList.add('draft-on');
  var tb = document.getElementById('draftToggleBtn'); if (tb) tb.style.display = 'none';
  var tip = document.querySelector('.chart-tip'); if (tip) tip.style.display = 'none';
  var sz = document.getElementById('draftEraserSize'); if (sz) sz.value = String(DRAFT_ERASER_DEFAULT);
  var H = _draft.h;
  H.down = draftPointerDown; H.move = draftPointerMove; H.up = draftPointerUp;
  H.leave = function () { draftCursorHide(); };
  H.resize = function () { draftScheduleLayout(); };
  H.key = draftKeyDown;
  cv.addEventListener('pointerdown', H.down);
  cv.addEventListener('pointermove', H.move);
  cv.addEventListener('pointerup', H.up);
  cv.addEventListener('pointercancel', H.up);
  cv.addEventListener('pointerleave', H.leave);
  cv.addEventListener('contextmenu', draftPrevent);
  window.addEventListener('resize', H.resize);
  window.addEventListener('orientationchange', H.resize);
  document.addEventListener('keydown', H.key);
  if (window.ResizeObserver) {
    _draft.ro = new ResizeObserver(function () { draftScheduleLayout(); });
    var card = cv.parentElement; if (card) _draft.ro.observe(card);
    _draft.ro.observe(jw);
  }
  if (window.MutationObserver) {
    _draft.mo = new MutationObserver(function () { draftScheduleRedraw(); });
    _draft.mo.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
  }
  draftSyncUI();
  draftLayout();
  draftRevealChart();
  showToast('✏️ المسودة مفتوحة — ارسم للشرح، وكل شيء يُمسح عند الإغلاق');
}

function draftPrevent(e) { e.preventDefault(); }

function draftClose() {
  var d = _draft;
  _draft = null;
  window.__draftMode = false;
  document.body.classList.remove('draft-on');
  document.body.style.removeProperty('--draft-z');
  var tb = document.getElementById('draftToggleBtn'); if (tb) tb.style.display = '';
  draftCursorHide();
  if (!d) return;
  var cv = d.cv, H = d.h;
  cv.removeEventListener('pointerdown', H.down);
  cv.removeEventListener('pointermove', H.move);
  cv.removeEventListener('pointerup', H.up);
  cv.removeEventListener('pointercancel', H.up);
  cv.removeEventListener('pointerleave', H.leave);
  cv.removeEventListener('contextmenu', draftPrevent);
  window.removeEventListener('resize', H.resize);
  window.removeEventListener('orientationchange', H.resize);
  document.removeEventListener('keydown', H.key);
  if (d.ro) d.ro.disconnect();
  if (d.mo) d.mo.disconnect();
  if (d.raf) cancelAnimationFrame(d.raf);
  if (d.lraf) cancelAnimationFrame(d.lraf);
  try { if (d.pid !== null && cv.releasePointerCapture) cv.releasePointerCapture(d.pid); } catch (e) {}
  // مسحٌ فعلي للبكسلات والذاكرة — لا يبقى أثرٌ للرسم بعد الإغلاق
  try { d.ctx.setTransform(1, 0, 0, 1, 0, 0); d.ctx.clearRect(0, 0, cv.width, cv.height); } catch (e) {}
  cv.width = 0; cv.height = 0;
  d.strokes.length = 0; d.hist.length = 0;
}

/* ── التخطيط: تصغير المخطط ليتّسع + تموضع اللوحة فوقه ── */
function draftScheduleLayout() {
  if (!_draft || _draft.lraf) return;
  _draft.lraf = requestAnimationFrame(function () { if (_draft) { _draft.lraf = 0; draftLayout(); } });
}
/* التصغير = الأصغر بين «يتّسع بالعرض» و«يتّسع تحت الشريط الثابت بالارتفاع»
   (الأخير يهمّ الجوال بالوضع العرضي: الشريط اللاصق كان يغطّي الفك العلوي). */
function draftFitZoom(jw) {
  var css = window.CSS;
  if (!(css && css.supports && css.supports('zoom', '0.5'))) return 1;
  var W = jw.clientWidth, need = 0;
  var rows = jw.querySelectorAll('.jaw-row');
  for (var i = 0; i < rows.length; i++) {
    if (!rows[i].getClientRects().length) continue;
    need = Math.max(need, rows[i].scrollWidth);
  }
  var z = 1;
  if (W && need && need > W) z = (W - 2) / need;
  var bar = document.getElementById('draftBar');
  var barH = bar ? bar.getBoundingClientRect().height : 0;
  var natH = jw.getBoundingClientRect().height;
  var availH = (window.innerHeight || 0) - barH - 24;
  if (natH > 0 && availH > 0) {
    var zh = availH / natH;
    if (zh < z && zh >= 0.25) z = zh;
  }
  if (z >= 1) return 1;
  return Math.max(0.2, Math.floor(z * 1000) / 1000);
}
/* عند الفتح: إن لم يظهر المخطط كاملاً تحت الشريط، يُمرَّر الشريط لأعلى الشاشة
   فيستقرّ المخطط تحته مباشرة. */
function draftRevealChart() {
  var bar = document.getElementById('draftBar'), jw = document.getElementById('jawWrap');
  if (!bar || !jw) return;
  var br = bar.getBoundingClientRect(), jr = jw.getBoundingClientRect();
  if (br.top < 0 || jr.bottom > window.innerHeight || jr.top < br.bottom) {
    try { bar.scrollIntoView({ block: 'start', behavior: 'smooth' }); } catch (e) { bar.scrollIntoView(true); }
  }
}
function draftLayout() {
  var d = _draft; if (!d) return;
  var jw = document.getElementById('jawWrap');
  var cv = d.cv, card = cv.parentElement;
  if (!jw || !card) return;
  document.body.style.setProperty('--draft-z', '1');
  var z = draftFitZoom(jw);
  document.body.style.setProperty('--draft-z', String(z));
  d.z = z;
  var jr = jw.getBoundingClientRect();
  var cr = card.getBoundingClientRect();
  var w = Math.max(1, Math.round(jr.width)), h = Math.max(1, Math.round(jr.height));
  cv.style.left = (jr.left - cr.left - card.clientLeft) + 'px';
  cv.style.top = (jr.top - cr.top - card.clientTop) + 'px';
  cv.style.width = w + 'px';
  cv.style.height = h + 'px';
  var dpr = Math.min(3, window.devicePixelRatio || 1);
  d.dpr = dpr;
  if (cv.width !== Math.round(w * dpr) || cv.height !== Math.round(h * dpr)) {
    cv.width = Math.round(w * dpr);
    cv.height = Math.round(h * dpr);
  }
  var mid = jw.querySelector('#upperJaw .midline') || jw.querySelector('.midline');
  var mr = mid ? mid.getBoundingClientRect() : null;
  d.ox = mr && mr.width + mr.height ? (mr.left + mr.width / 2 - jr.left) : (jr.width / 2);
  d.oy = 0;
  draftSyncSizeDot();
  draftRedraw();
}

/* ── الرسم ── */
function draftScheduleRedraw() {
  if (!_draft || _draft.raf) return;
  _draft.raf = requestAnimationFrame(function () { if (_draft) { _draft.raf = 0; draftRedraw(); } });
}
function draftPaintStroke(ctx, s, ink) {
  var p = s.p;
  if (!p || p.length < 2) return;
  ctx.save();
  if (s.t === 'e') {
    ctx.globalCompositeOperation = 'destination-out';
    ctx.strokeStyle = '#000'; ctx.fillStyle = '#000';
  } else {
    ctx.globalCompositeOperation = 'source-over';
    var col = s.c === 'ink' ? ink : draftColorOf(s.c);
    ctx.strokeStyle = col; ctx.fillStyle = col;
  }
  ctx.lineWidth = s.w;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.beginPath();
  if (p.length === 2) {
    ctx.arc(p[0], p[1], s.w / 2, 0, Math.PI * 2);
    ctx.fill();
  } else {
    ctx.moveTo(p[0], p[1]);
    for (var i = 2; i < p.length - 2; i += 2) {
      ctx.quadraticCurveTo(p[i], p[i + 1], (p[i] + p[i + 2]) / 2, (p[i + 1] + p[i + 3]) / 2);
    }
    ctx.lineTo(p[p.length - 2], p[p.length - 1]);
    ctx.stroke();
  }
  ctx.restore();
}
function draftRedraw() {
  var d = _draft; if (!d) return;
  var ctx = d.ctx, cv = d.cv;
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.clearRect(0, 0, cv.width, cv.height);
  ctx.setTransform(d.dpr * d.z, 0, 0, d.dpr * d.z, d.dpr * d.ox, d.dpr * d.oy);
  var ink = draftInk();
  for (var i = 0; i < d.strokes.length; i++) draftPaintStroke(ctx, d.strokes[i], ink);
}

/* ── المؤشّر: نقاط الحدث → وحدات المخطط ── */
function draftUnits(e) {
  var d = _draft, r = d.cv.getBoundingClientRect();
  return [(e.clientX - r.left - d.ox) / d.z, (e.clientY - r.top - d.oy) / d.z];
}
function draftPointerDown(e) {
  var d = _draft; if (!d) return;
  if (e.pointerType === 'pen') d.sawPen = true;
  if (e.pointerType === 'touch' && d.sawPen) return;       // رفض راحة الكف بعد ظهور القلم الإلكتروني
  if (d.cur) return;                                        // إصبعٌ ثانٍ أثناء خط — يُتجاهل
  if (e.pointerType === 'mouse' && e.button !== 0) return;
  e.preventDefault();
  try { d.cv.setPointerCapture(e.pointerId); } catch (err) {}
  var pt = draftUnits(e);
  // الطرف الماسح للقلم الإلكتروني (buttons & 32) يمسح لهذا الخط وحده
  var er = d.tool === 'eraser' || (e.pointerType === 'pen' && (e.buttons & 32) === 32);
  d.cur = { t: er ? 'e' : 'p', c: d.color, w: er ? d.eraser : DRAFT_WIDTHS[d.width], p: [pt[0], pt[1]] };
  d.pid = e.pointerId;
  d.strokes.push(d.cur);
  d.hist.push({ a: 'add' });
  draftCursorMove(e, true);
  draftSyncUI();
  draftScheduleRedraw();
}
function draftPointerMove(e) {
  var d = _draft; if (!d) return;
  draftCursorMove(e, !!d.cur);
  if (!d.cur || e.pointerId !== d.pid) return;
  e.preventDefault();
  var evs = (e.getCoalescedEvents && e.getCoalescedEvents()) || [];
  if (!evs.length) evs = [e];
  var p = d.cur.p;
  for (var i = 0; i < evs.length; i++) {
    var pt = draftUnits(evs[i]);
    var lx = p[p.length - 2], ly = p[p.length - 1];
    if (Math.abs(pt[0] - lx) + Math.abs(pt[1] - ly) < 0.8) continue;
    p.push(pt[0], pt[1]);
  }
  draftScheduleRedraw();
}
function draftPointerUp(e) {
  var d = _draft; if (!d || e.pointerId !== d.pid) return;
  try { d.cv.releasePointerCapture(e.pointerId); } catch (err) {}
  d.cur = null; d.pid = null;
  if (e.pointerType === 'touch') draftCursorHide();
  draftScheduleRedraw();
}
function draftCursorMove(e, pressing) {
  var d = _draft, cur = document.getElementById('draftCursor');
  if (!d || !cur) return;
  if (d.tool !== 'eraser' || (e.pointerType === 'touch' && !pressing)) { cur.style.display = 'none'; return; }
  var card = d.cv.parentElement, cr = card.getBoundingClientRect();
  var dia = Math.max(6, d.eraser * d.z);
  cur.style.width = dia + 'px';
  cur.style.height = dia + 'px';
  cur.style.left = (e.clientX - cr.left - card.clientLeft) + 'px';
  cur.style.top = (e.clientY - cr.top - card.clientTop) + 'px';
  cur.style.display = 'block';
}
function draftCursorHide() {
  var cur = document.getElementById('draftCursor');
  if (cur) cur.style.display = 'none';
}
function draftKeyDown(e) {
  if (!_draft) return;
  if (typeof ppAnyModalOpen === 'function' && ppAnyModalOpen()) return;   // ESC/تراجع يخصّان الطبقة العليا
  if (e.key === 'Escape') { draftClose(); return; }
  if (!(e.ctrlKey || e.metaKey) || e.shiftKey || String(e.key).toLowerCase() !== 'z') return;
  var t = e.target && e.target.tagName;
  if (t === 'INPUT' && e.target.type !== 'range') return;
  if (t === 'TEXTAREA' || t === 'SELECT') return;
  e.preventDefault();
  draftUndo();
}

/* ── الأدوات ── */
function draftSetColor(k) { if (!_draft) return; _draft.color = k; _draft.tool = 'pen'; draftSyncUI(); }
function draftSetWidth(w) { if (!_draft || !DRAFT_WIDTHS[w]) return; _draft.width = w; _draft.tool = 'pen'; draftSyncUI(); }
function draftSetEraser() { if (!_draft) return; _draft.tool = 'eraser'; draftSyncUI(); }
function draftSetEraserSize(v) {
  if (!_draft) return;
  var n = parseInt(v, 10);
  if (!(n > 0)) return;
  _draft.eraser = Math.max(10, Math.min(80, n));
  _draft.tool = 'eraser';
  draftSyncUI();
}
function draftUndo() {
  var d = _draft; if (!d || d.cur || !d.hist.length) return;
  var h = d.hist.pop();
  if (h.a === 'add') d.strokes.pop();
  else if (h.a === 'clear') d.strokes = h.prev;
  draftSyncUI();
  draftScheduleRedraw();
}
function draftClearAll() {
  var d = _draft; if (!d || d.cur || !d.strokes.length) return;
  d.hist.push({ a: 'clear', prev: d.strokes });
  d.strokes = [];
  draftSyncUI();
  draftScheduleRedraw();
}
function draftSyncSizeDot() {
  var d = _draft, dot = document.getElementById('draftSizeDot');
  if (!d || !dot) return;
  var dia = Math.max(6, Math.min(40, d.eraser * d.z));
  dot.style.width = dia + 'px';
  dot.style.height = dia + 'px';
}
function draftSyncUI() {
  var d = _draft; if (!d) return;
  var er = d.tool === 'eraser';
  var sws = document.querySelectorAll('#draftSwatches .draft-sw');
  for (var i = 0; i < sws.length; i++) {
    var on = !er && sws[i].getAttribute('data-dk') === d.color;
    sws[i].classList.toggle('selected', on);
    sws[i].setAttribute('aria-pressed', on ? 'true' : 'false');
  }
  var tools = document.querySelectorAll('#draftBar .draft-tool');
  for (var j = 0; j < tools.length; j++) {
    var k = tools[j].getAttribute('data-dtool');
    var sel = er ? (k === 'eraser') : (k === d.width);
    tools[j].classList.toggle('selected', sel);
    tools[j].setAttribute('aria-pressed', sel ? 'true' : 'false');
  }
  var bar = document.getElementById('draftBar'); if (bar) bar.classList.toggle('eraser-on', er);
  d.cv.classList.toggle('eraser', er);
  if (!er) draftCursorHide();
  var ub = document.getElementById('draftUndoBtn'); if (ub) ub.disabled = !d.hist.length;
  var cb = document.getElementById('draftClearBtn'); if (cb) cb.disabled = !d.strokes.length;
  draftSyncSizeDot();
}

/* ── الحفظ كصورة بملفات المريض ── */
function draftCssColorAlpha(c) {
  if (!c || c === 'transparent') return 0;
  var m = /rgba?\(([^)]+)\)/.exec(c);
  if (!m) return 1;
  var parts = m[1].split(/[\s,\/]+/).filter(Boolean);
  return parts.length >= 4 ? parseFloat(parts[3]) : 1;
}
function draftRadius(v, w, h) {
  var s = String(v || '0');
  var r = parseFloat(s) || 0;
  if (s.indexOf('%') !== -1) r = Math.min(w, h) * r / 100;
  return Math.max(0, Math.min(r, w / 2, h / 2));
}
function draftRoundRectPath(ctx, x, y, w, h, r) {
  ctx.beginPath();
  if (r <= 0) { ctx.rect(x, y, w, h); return; }
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}
/* تدرّجٌ خطّي بسيط (to bottom / to right) — يكفي خطّ المنتصف؛ غيره ⇒ أول لونٍ مرئي. */
function draftGradientFill(ctx, bgImg, x, y, w, h) {
  var m = /linear-gradient\((.*)\)\s*$/.exec(bgImg || '');
  if (!m) return false;
  var parts = [], depth = 0, cur = '';
  for (var i = 0; i < m[1].length; i++) {
    var ch = m[1][i];
    if (ch === '(') depth++;
    if (ch === ')') depth--;
    if (ch === ',' && depth === 0) { parts.push(cur.trim()); cur = ''; } else cur += ch;
  }
  if (cur.trim()) parts.push(cur.trim());
  var dir = 'bottom';
  if (/^to /.test(parts[0])) { dir = parts.shift().slice(3).trim(); }
  var g = (dir === 'right' || dir === 'left')
    ? ctx.createLinearGradient(dir === 'right' ? x : x + w, y, dir === 'right' ? x + w : x, y)
    : ctx.createLinearGradient(x, dir === 'top' ? y + h : y, x, dir === 'top' ? y : y + h);
  var n = parts.length;
  for (var k = 0; k < n; k++) {
    var pm = /^(.*?)(?:\s+([\d.]+)%)?$/.exec(parts[k]);
    var col = (pm[1] || '').trim();
    var pos = pm[2] !== undefined ? parseFloat(pm[2]) / 100 : (n > 1 ? k / (n - 1) : 0);
    try { g.addColorStop(Math.max(0, Math.min(1, pos)), col === 'transparent' ? 'rgba(0,0,0,0)' : col); } catch (e) { return false; }
  }
  ctx.fillStyle = g;
  return true;
}
var DRAFT_SVG_PROPS = ['fill', 'fill-opacity', 'fill-rule', 'stroke', 'stroke-width', 'stroke-opacity',
  'stroke-dasharray', 'stroke-dashoffset', 'stroke-linecap', 'stroke-linejoin', 'stroke-miterlimit',
  'opacity', 'visibility', 'clip-rule', 'paint-order', 'stop-color', 'stop-opacity'];
function draftSvgImage(svg, rect) {
  var vb = svg.viewBox && svg.viewBox.baseVal;
  var vx = 0, vy = 0, vw = rect.width, vh = rect.height;
  if (vb && vb.width && vb.height) { vx = vb.x; vy = vb.y; vw = vb.width; vh = vb.height; }
  var ux = vx, uy = vy, ux2 = vx + vw, uy2 = vy + vh;
  try {   // المحتوى الفائض عن viewBox (overflow:visible — سلك التقويم/حافظ المسافة) يُحفظ
    var bb = svg.getBBox();
    if (bb && (bb.width || bb.height)) {
      ux = Math.min(ux, bb.x - 6); uy = Math.min(uy, bb.y - 6);
      ux2 = Math.max(ux2, bb.x + bb.width + 6); uy2 = Math.max(uy2, bb.y + bb.height + 6);
    }
  } catch (e) {}
  var s = Math.min(rect.width / vw, rect.height / vh);
  var tx = rect.left + (rect.width - vw * s) / 2 - vx * s;
  var ty = rect.top + (rect.height - vh * s) / 2 - vy * s;
  var clone = svg.cloneNode(true);
  /* أسنان المخطط تشير لتدرّجات مشتركة بـ#toothSharedDefs خارجها — الصورة المستقلّة تحتاج نسختها */
  var _sd = svg.classList && svg.classList.contains('tooth-shape') && document.querySelector('#toothSharedDefs defs');
  var src = [svg].concat(Array.prototype.slice.call(svg.querySelectorAll('*')));
  var dst = [clone].concat(Array.prototype.slice.call(clone.querySelectorAll('*')));
  for (var i = 0; i < src.length && i < dst.length; i++) {
    var cs = getComputedStyle(src[i]);
    var st = '';
    for (var k = 0; k < DRAFT_SVG_PROPS.length; k++) {
      var pn = DRAFT_SVG_PROPS[k], v = cs.getPropertyValue(pn);
      if (!v) continue;
      if (v.indexOf('url(') !== -1) {
        var um = /url\(\s*["']?[^#"')]*(#[^"')]+)["']?\s*\)/.exec(v);
        if (!um) continue;
        v = 'url(' + um[1] + ')';
      }
      st += pn + ':' + v + ';';
    }
    if (cs.display === 'none') st += 'display:none;';
    dst[i].setAttribute('style', st);
  }
  clone.removeAttribute('class');
  if (_sd) clone.insertBefore(_sd.cloneNode(true), clone.firstChild);
  clone.setAttribute('viewBox', ux + ' ' + uy + ' ' + (ux2 - ux) + ' ' + (uy2 - uy));
  clone.setAttribute('width', String((ux2 - ux) * s));
  clone.setAttribute('height', String((uy2 - uy) * s));
  clone.setAttribute('preserveAspectRatio', 'none');
  if (!clone.getAttribute('xmlns')) clone.setAttribute('xmlns', 'http://www.w3.org/2000/svg');
  var xml = new window.XMLSerializer().serializeToString(clone);
  return {
    kind: 'svg', url: 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(xml),
    x: tx + ux * s, y: ty + uy * s, w: (ux2 - ux) * s, h: (uy2 - uy) * s
  };
}
function draftShadowOf(filter) {
  var m = /drop-shadow\(\s*(rgba?\([^)]*\)|#[0-9a-f]+|[a-z]+)?\s*([-\d.]+)px\s+([-\d.]+)px(?:\s+([-\d.]+)px)?\s*(rgba?\([^)]*\)|#[0-9a-f]+|[a-z]+)?/i.exec(filter || '');
  if (!m) return null;
  return { c: m[1] || m[5] || 'rgba(0,0,0,.2)', x: parseFloat(m[2]) || 0, y: parseFloat(m[3]) || 0, b: parseFloat(m[4]) || 0 };
}
function draftCollectChart(jw) {
  var items = [], opCache = new Map();
  function opacityOf(el) {
    if (opCache.has(el)) return opCache.get(el);
    var o = parseFloat(getComputedStyle(el).opacity);
    if (isNaN(o)) o = 1;
    var p = el.parentElement;
    if (p && p !== jw && jw.contains(p)) o *= opacityOf(p);
    opCache.set(el, o);
    return o;
  }
  var all = jw.querySelectorAll('*');
  for (var i = 0; i < all.length; i++) {
    var el = all[i];
    var tag = el.tagName.toLowerCase();
    if (el.closest('.tooth-tip')) continue;
    if (tag !== 'svg' && el.closest('svg')) continue;          // أبناء svg تُرسم مع جذرها
    if (!el.getClientRects().length) continue;                 // display:none (وذريّته)
    var cs = getComputedStyle(el);
    if (cs.visibility === 'hidden') continue;
    var r = el.getBoundingClientRect();
    if (!r.width || !r.height) continue;
    var alpha = opacityOf(el);
    if (alpha <= 0.01) continue;
    if (tag === 'svg') {
      var it = draftSvgImage(el, r);
      it.alpha = alpha;
      it.shadow = draftShadowOf(cs.filter);
      items.push(it);
      continue;
    }
    var box = { kind: 'box', x: r.left, y: r.top, w: r.width, h: r.height, alpha: alpha,
      bg: draftCssColorAlpha(cs.backgroundColor) > 0 ? cs.backgroundColor : null,
      bgImg: /gradient/.test(cs.backgroundImage) ? cs.backgroundImage : null,
      rad: draftRadius(cs.borderTopLeftRadius, r.width, r.height), borders: [] };
    ['top', 'right', 'bottom', 'left'].forEach(function (sd) {
      var bw = parseFloat(cs.getPropertyValue('border-' + sd + '-width')) || 0;
      var bs = cs.getPropertyValue('border-' + sd + '-style');
      var bc = cs.getPropertyValue('border-' + sd + '-color');
      if (bw > 0 && bs !== 'none' && bs !== 'hidden' && draftCssColorAlpha(bc) > 0) box.borders.push({ sd: sd, w: bw, s: bs, c: bc });
    });
    var txt = '';
    for (var c = el.firstChild; c; c = c.nextSibling) if (c.nodeType === 3) txt += c.nodeValue;
    txt = txt.replace(/\s+/g, ' ').trim();
    if (txt) {
      box.text = txt;
      box.font = cs.fontStyle + ' ' + cs.fontWeight + ' ' + cs.fontSize + ' ' + cs.fontFamily;
      box.color = cs.color;
    }
    if (box.bg || box.bgImg || box.borders.length || box.text) items.push(box);
  }
  return items;
}
function draftLoadImage(url) {
  return new Promise(function (res) {
    var img = new Image();
    var done = false;
    var t = setTimeout(function () { if (!done) { done = true; res(null); } }, 8000);
    img.onload = function () { if (!done) { done = true; clearTimeout(t); res(img); } };
    img.onerror = function () { if (!done) { done = true; clearTimeout(t); res(null); } };
    img.src = url;
  });
}
function draftPaintBox(ctx, b) {
  ctx.save();
  ctx.globalAlpha = b.alpha;
  if (b.bgImg && draftGradientFill(ctx, b.bgImg, b.x, b.y, b.w, b.h)) {
    draftRoundRectPath(ctx, b.x, b.y, b.w, b.h, b.rad); ctx.fill();
  } else if (b.bg) {
    ctx.fillStyle = b.bg;
    draftRoundRectPath(ctx, b.x, b.y, b.w, b.h, b.rad); ctx.fill();
  }
  var bs = b.borders;
  var uniform = bs.length === 4 && bs.every(function (q) { return q.w === bs[0].w && q.c === bs[0].c && q.s === bs[0].s; });
  function dash(sty, w) { ctx.setLineDash(sty === 'dashed' ? [w * 3, w * 2] : (sty === 'dotted' ? [w, w * 1.5] : [])); }
  if (uniform) {
    ctx.strokeStyle = bs[0].c; ctx.lineWidth = bs[0].w; dash(bs[0].s, bs[0].w);
    var hw = bs[0].w / 2;
    draftRoundRectPath(ctx, b.x + hw, b.y + hw, b.w - bs[0].w, b.h - bs[0].w, Math.max(0, b.rad - hw));
    ctx.stroke();
  } else {
    bs.forEach(function (q) {
      ctx.strokeStyle = q.c; ctx.lineWidth = q.w; dash(q.s, q.w);
      var o = q.w / 2;
      ctx.beginPath();
      if (q.sd === 'top') { ctx.moveTo(b.x, b.y + o); ctx.lineTo(b.x + b.w, b.y + o); }
      if (q.sd === 'bottom') { ctx.moveTo(b.x, b.y + b.h - o); ctx.lineTo(b.x + b.w, b.y + b.h - o); }
      if (q.sd === 'left') { ctx.moveTo(b.x + o, b.y); ctx.lineTo(b.x + o, b.y + b.h); }
      if (q.sd === 'right') { ctx.moveTo(b.x + b.w - o, b.y); ctx.lineTo(b.x + b.w - o, b.y + b.h); }
      ctx.stroke();
    });
  }
  ctx.setLineDash([]);
  if (b.text) {
    ctx.font = b.font;
    ctx.fillStyle = b.color;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(b.text, b.x + b.w / 2, b.y + b.h / 2);
  }
  ctx.restore();
}
function draftStrokeBounds(strokes) {
  var bx = { l: Infinity, t: Infinity, r: -Infinity, b: -Infinity };
  strokes.forEach(function (s) {
    if (s.t === 'e') return;
    for (var i = 0; i < s.p.length; i += 2) {
      var h = s.w / 2;
      bx.l = Math.min(bx.l, s.p[i] - h); bx.r = Math.max(bx.r, s.p[i] + h);
      bx.t = Math.min(bx.t, s.p[i + 1] - h); bx.b = Math.max(bx.b, s.p[i + 1] + h);
    }
  });
  return bx;
}
async function draftSnapshotBlob() {
  var d = _draft;
  var jw = document.getElementById('jawWrap');
  if (!d || !jw) return null;
  var root = document.documentElement, rs = getComputedStyle(root);
  var card = d.cv.parentElement;
  var bg = getComputedStyle(card).backgroundColor;
  if (!draftCssColorAlpha(bg)) bg = getComputedStyle(document.body).backgroundColor || '#ffffff';
  var textCol = rs.getPropertyValue('--text').trim() || '#111827';
  var text2Col = rs.getPropertyValue('--text2').trim() || '#6b7280';
  var borderCol = rs.getPropertyValue('--border').trim() || '#e5e7eb';
  var font = getComputedStyle(document.body).fontFamily;
  // القياس بالحجم الطبيعي (zoom=1) ثم الإرجاع فوراً — كله متزامن فلا يُرسم إطارٌ بينهما
  var prevZ = document.body.style.getPropertyValue('--draft-z');
  var items, jr, midX, L = Infinity, R = -Infinity;
  document.body.style.setProperty('--draft-z', '1');
  try {
    jr = jw.getBoundingClientRect();
    var mid = jw.querySelector('#upperJaw .midline') || jw.querySelector('.midline');
    var mr = mid ? mid.getBoundingClientRect() : null;
    midX = mr && mr.width + mr.height ? mr.left + mr.width / 2 : jr.left + jr.width / 2;
    var kids = jw.querySelectorAll('.jaw-row > *');
    for (var i = 0; i < kids.length; i++) {
      var kr = kids[i].getBoundingClientRect();
      if (!kr.width || !kr.height) continue;
      L = Math.min(L, kr.left); R = Math.max(R, kr.right);
    }
    items = draftCollectChart(jw);
  } finally {
    document.body.style.setProperty('--draft-z', prevZ || '1');
  }
  if (!(L < R)) { L = jr.left; R = jr.right; }
  var sb = draftStrokeBounds(d.strokes);
  var PAD = 20, HEAD = 58;
  var left = Math.min(L, isFinite(sb.l) ? midX + sb.l : L) - PAD;
  var right = Math.max(R, isFinite(sb.r) ? midX + sb.r : R) + PAD;
  var top = Math.min(jr.top, isFinite(sb.t) ? jr.top + sb.t : jr.top) - 4;
  var bottom = Math.max(jr.bottom, isFinite(sb.b) ? jr.top + sb.b : jr.bottom) + 8;
  var W = right - left, H = bottom - top;
  var S = Math.max(0.5, Math.min(2, 1800 / W));
  var out = document.createElement('canvas');
  out.width = Math.round(W * S);
  out.height = Math.round((H + HEAD) * S);
  var ctx = out.getContext('2d');
  ctx.scale(S, S);
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, W, H + HEAD);
  // الترويسة: المريض + التاريخ (يميناً) · العيادة (يساراً)
  var pName = (typeof patient !== 'undefined' && patient && patient.name) ? String(patient.name) : '';
  var clinic = '';
  try { if (typeof rxClinicInfo === 'function') clinic = String((rxClinicInfo() || {}).clinic_name || ''); } catch (e) {}
  var when = SyDT.numDate(new Date()) + ' — ' + SyDT.time12(new Date());   // v487: أرقاماً ووقتاً
  ctx.save();
  ctx.direction = 'rtl';
  ctx.textAlign = 'right';
  ctx.textBaseline = 'alphabetic';
  ctx.fillStyle = textCol;
  ctx.font = '700 16px ' + font;
  ctx.fillText('مسودة شرح على مخطط الأسنان' + (pName ? ' — ' + pName : ''), W - PAD, 26);
  ctx.fillStyle = text2Col;
  ctx.font = '500 12px ' + font;
  ctx.fillText(when, W - PAD, 46);
  if (clinic) { ctx.textAlign = 'left'; ctx.font = '600 13px ' + font; ctx.fillText(clinic, PAD, 26); }
  ctx.fillStyle = borderCol;
  ctx.fillRect(PAD, HEAD - 6, W - PAD * 2, 1);
  ctx.restore();
  // المخطط
  var imgs = await Promise.all(items.map(function (it) { return it.kind === 'svg' ? draftLoadImage(it.url) : null; }));
  ctx.save();
  ctx.translate(-left, HEAD - top);
  for (var n = 0; n < items.length; n++) {
    var it = items[n];
    if (it.kind === 'box') { draftPaintBox(ctx, it); continue; }
    if (!imgs[n]) continue;
    ctx.save();
    ctx.globalAlpha = it.alpha;
    if (it.shadow) {
      ctx.shadowColor = it.shadow.c;
      ctx.shadowOffsetX = it.shadow.x * S; ctx.shadowOffsetY = it.shadow.y * S;
      ctx.shadowBlur = it.shadow.b * S;
    }
    ctx.drawImage(imgs[n], it.x, it.y, it.w, it.h);
    ctx.restore();
  }
  ctx.restore();
  // طبقة الرسم منفصلة — الممحاة تمحو الرسم وحده لا المخطط
  var layer = document.createElement('canvas');
  layer.width = out.width; layer.height = out.height;
  var lc = layer.getContext('2d');
  lc.setTransform(S, 0, 0, S, S * (midX - left), S * (HEAD + jr.top - top));
  var ink = draftInk();
  d.strokes.forEach(function (s) { draftPaintStroke(lc, s, ink); });
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.drawImage(layer, 0, 0);
  return await new Promise(function (res) {
    try { out.toBlob(function (b) { res(b); }, 'image/jpeg', 0.9); } catch (e) { res(null); }
  });
}
function draftFileName() {
  var t = new Date();
  function p2(n) { return ('0' + n).slice(-2); }
  return 'مسودة-المخطط-' + t.getFullYear() + '-' + p2(t.getMonth() + 1) + '-' + p2(t.getDate()) + '_' + p2(t.getHours()) + '-' + p2(t.getMinutes()) + '.jpg';
}
var draftSave = ppGuarded('draftSave', _draftSave_inner, 'جارٍ الحفظ…');
async function _draftSave_inner() {
  var d = _draft; if (!d) return;
  if (!d.strokes.some(function (s) { return s.t === 'p'; })) { showToast('✏️ ارسم على المخطط أولاً ثم احفظ'); return; }
  if (navigator.onLine === false) { showToast('📴 حفظ الصورة يحتاج اتصالاً بالإنترنت', true); return; }
  if (!window.SyDentFiles || !patientId) { showToast('⚠️ ملفات المريض غير متاحة', true); return; }
  var blob = null;
  try { blob = await draftSnapshotBlob(); } catch (e) { console.warn('[draft] snapshot failed', e); }
  if (!blob) { showToast('⚠️ تعذّر تجهيز الصورة', true); return; }
  var name = draftFileName(), file;
  try { file = new File([blob], name, { type: 'image/jpeg' }); }
  catch (e) { file = blob; try { file.name = name; } catch (e2) {} }
  var r = await window.SyDentFiles.upload(patientId, file, { category: 'document', note: 'مسودة شرح على مخطط الأسنان' });
  if (!r || !r.ok) {
    console.warn('[draft] upload failed', r);
    var msg = (r && r.error && r.error.message) ? String(r.error.message) : '';
    showToast('⚠️ تعذّر حفظ الصورة' + (msg ? ' — ' + msg : ''), true);
    return;
  }
  if (window.logAudit) {
    try { window.logAudit('patient.file_upload', { patientId: patientId, patientName: (patient && patient.name) || null, description: 'حفظ مسودة المخطط كصورة: ' + name }); } catch (e) {}
  }
  showToast('✅ حُفظت المسودة كصورة بتبويب «الملفات»');
  try { if (typeof loadPatientFiles === 'function') await loadPatientFiles(); } catch (e) {}
}
/* ═══════════════ end ✏️ مسودة الشرح ═══════════════ */
