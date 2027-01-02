/* SyDent — appt-booking.js: موديول طلبات الحجز الإلكتروني (P5) — استخراج appointments ١.
 * نُقل بايت-بايت من appointments.html (كان الأسطر ~7309–7754). تعريفات + 3 متغيرات حالة
 * فقط — صفر كود تنفيذي وقت التحليل. يعتمد على globals وقت التشغيل حصراً:
 * currentUser · window.sb · escapeHtml · showToast · normalizePhone · appointments ·
 * openModal · closeModal · submitAppt · view — كلها معرَّفة بالكتلة الرئيسية inline.
 * نقاط الاستدعاء الخارجية بقيت بالـHTML: setView/render/editAppt/closeModal/submitAppt/init. */

// ═══════════════════════════════════════════════════════════════
// P5 — Online Booking Requests (بوابة الحجز الإلكتروني) — reception side.
// Patients submit via the public book.html portal (anon RPCs, Migration 59).
// Pending requests land here; ✅ opens the normal appointment modal
// prefilled, the save goes through submitAppt (the one battle-tested path),
// and the post-insert hook links the request via bookingMarkConfirmed.
// Table may not exist yet (Migration 59 not applied) → graceful notice.
// ═══════════════════════════════════════════════════════════════
var bookingRequests = [];
var _bookingTableMissing = false;
window._bookingConfirmCtx = null;

async function loadBookingRequests() {
  if (!currentUser) return;
  try {
    const { data, error } = await window.sb
      .from('booking_requests')
      .select('*')
      .eq('clinic_id', currentUser.id)
      .order('created_at', { ascending: false })
      .limit(200);
    if (error) {
      const em = (error.message || '') + ' ' + (error.code || '');
      _bookingTableMissing = /relation .* does not exist|42P01|PGRST205/i.test(em);
      if (!_bookingTableMissing) console.warn('P5 booking load:', error);
      bookingRequests = [];
    } else {
      _bookingTableMissing = false;
      bookingRequests = data || [];
    }
  } catch (e) {
    console.warn('P5 booking load:', e);
    bookingRequests = [];
  }
  updateBookingBadge();
  if (view === 'booking') renderBookingRequests();
  /* v808: رسالةُ الطلب المؤكَّد تُبنى من موعده المربوط — قد يكون أقدم من نافذة المواعيد ⇒ يُجلب بمعرّفه */
  if (typeof apptEnsureIds === 'function') {
    var _bIds = bookingRequests.filter(function (r) { return r.status === 'confirmed' && r.appointment_id; }).map(function (r) { return r.appointment_id; });
    apptEnsureIds(_bIds, true).then(function (n) { if (n && view === 'booking') renderBookingRequests(); }, function () {});
  }
}

function updateBookingBadge() {
  var b = document.getElementById('bookingBadge');
  if (!b) return;
  var n = 0;
  for (var i = 0; i < bookingRequests.length; i++) {
    if (bookingRequests[i].status === 'pending') n++;
  }
  n += (typeof portalReqNewCount === 'function') ? portalReqNewCount() : 0;   /* M187: + طلباتُ بوابة المريض */
  b.textContent = n;
  b.style.display = n > 0 ? 'inline-flex' : 'none';   // .sd-count centres its number with flex — inline-block left it off-centre
  b.title = (typeof portalReqNamesTitle === 'function') ? portalReqNamesTitle() : '';
}

function bookingFmtDate(ds) {
  if (!ds) return '—';
  var d = new Date(ds + 'T00:00:00');
  if (isNaN(d.getTime())) return ds;
  return DAYS_AR[d.getDay()] + ' ' + (SyDT.numDate(String(ds).slice(0, 10)) || ds);   // v487: طلبُ الحجز «الأحد 21/9/2026»
}

function bookingIsPast(req) {
  var t = (req.requested_time && /^\d{2}:\d{2}/.test(req.requested_time)) ? req.requested_time.slice(0,5) : '23:59';
  var d = new Date(req.requested_date + 'T' + t + ':00');
  return !isNaN(d.getTime()) && d.getTime() < Date.now();
}

function bookingAgo(iso) {
  if (!iso) return '';
  var diff = Date.now() - new Date(iso).getTime();
  if (isNaN(diff) || diff < 0) return '';
  var m = Math.floor(diff / 60000);
  if (m < 60) return 'قبل ' + (m <= 1 ? 'دقيقة' : m + ' دقيقة');
  var h = Math.floor(m / 60);
  if (h < 24) return 'قبل ' + (h === 1 ? 'ساعة' : h + ' ساعات');
  var dd = Math.floor(h / 24);
  return 'قبل ' + (dd === 1 ? 'يوم' : dd + ' أيام');
}

/* M272: طلبٌ لخدمة — اسمُها (لقطةٌ بالطلب) والطبيبُ الذي اختاره المريض أو اختاره الخادم لـ«أي طبيب» */
function bookingDocName(id) {
  if (!id) return '';
  var l = (typeof CLINIC_DOCTORS !== 'undefined' && Array.isArray(CLINIC_DOCTORS)) ? CLINIC_DOCTORS : [];
  for (var i = 0; i < l.length; i++) if (l[i].id === id) return l[i].name || '';
  return '';
}
function bookingOpName(id) {   /* M274: الكرسي الذي حجزه النظام للطلب */
  if (!id) return '';
  var l = (typeof OPERATORIES_ALL !== 'undefined' && Array.isArray(OPERATORIES_ALL)) ? OPERATORIES_ALL : [];
  for (var i = 0; i < l.length; i++) if (l[i].id === id) return l[i].name || '';
  return '';
}
function bookingSvcLine(req) {
  if (!req || !req.service_name) return '';
  var dn = bookingDocName(req.provider_id), on = bookingOpName(req.operatory_id);
  return '<div class="list-type">🩺 ' + escapeHtml(req.service_name) + ' · ⏱ ' + (+req.duration || 30) + ' د'
    + (dn ? ' · 👨‍⚕️ ' + escapeHtml(dn) + (req.any_provider ? ' <span style="opacity:0.7;" title="اختار المريض «أي طبيب متاح» — اختير الطبيب الأقل مواعيد بذلك اليوم">(أي طبيب)</span>' : '') : '')
    + (on ? ' <span title="الغرفة التي حجزها النظام للطلب">· 🪑 ' + escapeHtml(on) + '</span>' : '')
    + '</div>';
}

/* M294: قالبا الحجز — من الإعدادات، وNULL/فارغ = الافتراضي. مرآةٌ بايت-بايت: settings.html DEFAULT_BOOKING_CONFIRM_TEMPLATE
   · DEFAULT_BOOKING_REPLY_TEMPLATE · DEFAULT_BOOKING_REMINDER_TEMPLATE (M313) (check-mirrors). */
var BK_DEFAULT_CONFIRM_TPL =
'مرحباً {patient_name}،\n' +
'معكم {clinic_name} 🦷\n' +
'تم تأكيد حجزكم يوم {day_of_week} {date} الساعة {time}.\n' +
'نتطلع لرؤيتكم.';
var BK_DEFAULT_REPLY_TPL =
'مرحباً {patient_name}،\n' +
'معكم {clinic_name} 🦷\n' +
'بخصوص طلب حجزكم يوم {day_of_week} {date} الساعة {time}:';
var BK_DEFAULT_REMINDER_TPL =
'مرحباً {patient_name}،\n' +
'معكم {clinic_name} 🦷\n' +
'تذكير: موعدكم المؤكّد يوم {day_of_week} {date} الساعة {time}. نتطلع لرؤيتكم.';
/* اسمُ الطبيب برسالة المريض: طبيبُ الأسنان بلقبه «د.» دائماً (قرارُ المالك 20/12/2026)؛ اختصاصيُّ التجميل كما كتب اسمَه. */
function bookingMsgDoctor(id) {
  var l = (typeof CLINIC_DOCTORS !== 'undefined' && Array.isArray(CLINIC_DOCTORS)) ? CLINIC_DOCTORS : [];
  var d = id ? l.find(function (x) { return x.id === id; }) : null;
  if (!d || !d.name) return '';
  var p = window.SyDentName.split(d.name);
  return window.SyDentName.compose(p.title || (d.provider_type === 'aesthetic' ? '' : 'د.'), p.name);
}
function bookingTplData(name, date, time, providerId) {
  var data = buildWaPlaceholderData({ patient_name: name, date: date, time: time, provider_id: providerId });
  data.doctor_name = bookingMsgDoctor(providerId) || data.doctor_name;
  return data;
}
function bookingFillTpl(col, def, name, date, time, providerId) {
  var saved = CLINIC_SETTINGS_WA && CLINIC_SETTINGS_WA[col];
  return applyWaPlaceholders((saved && String(saved).trim()) ? String(saved) : def, bookingTplData(name, date, time, providerId));
}
/* زرّ 📱 على طلبٍ لم يُؤكَّد أو لم يبقَ موعدُه قائماً (bookingWaMsg): القالبُ ثم سطرٌ جديد يكتب الموظفُ ردَّه فيه. */
function bookingReplyMsg(name, date, time) {
  return bookingFillTpl('whatsapp_booking_reply_template', BK_DEFAULT_REPLY_TPL, name, date, time) + '\n';
}
/* زرّ 📱 على طلبٍ صار موعداً: تذكيرٌ بالوقت النهائي وطبيبِ الموعد. جملةُ {clinic_phone} تُحذف بلا رقمٍ محفوظ. */
function bookingReminderMsg(name, date, time, providerId) {
  var d = bookingTplData(name, date, time, providerId), C = window.SyClinicMsg;
  var tpl = String((CLINIC_SETTINGS_WA && CLINIC_SETTINGS_WA.whatsapp_booking_reminder_template) || '').trim() || BK_DEFAULT_REMINDER_TPL;
  return applyWaPlaceholders(C.drop(tpl, d) || C.drop(BK_DEFAULT_REMINDER_TPL, d), d);
}

/* نصُّ زرِّ 📱 على بطاقة الطلب. المؤكَّد: وقتُ الموعد المربوط (قد يكون الطبيبُ غيّره) لا الوقتُ المطلوب، وإن لم يُعثر عليه فالمطلوب.
   «تذكير» لموعدٍ قائمٍ لم يمضِ يومُه ولم يُختم بالخروج فقط — الملغى والمنتهي والماضي بدايةُ ردٍّ بتاريخه (طلبُ المالك 2/1/2027). */
function bookingWaMsg(req) {
  var ap = (req.status === 'confirmed' && req.appointment_id) ? appointments.find(function (x) { return x.id === req.appointment_id; }) : null;
  if (!ap || !ap.date || !ap.time) return bookingReplyMsg(req.patient_name, req.requested_date, req.requested_time);
  return (!isFinishedStatus(ap.status) && !ap.dismissed_at && ap.date >= dateStr(new Date())) ? bookingReminderMsg(req.patient_name, ap.date, ap.time, ap.provider_id)
                                                              : bookingReplyMsg(req.patient_name, ap.date, ap.time);
}

function bookingCard(req, isPending) {
  var phoneIntl = (typeof normalizePhone === 'function') ? normalizePhone(req.phone) : null;
  var waMsg = bookingWaMsg(req);
  var waBtn = phoneIntl
    ? '<a class="sy-act sy-act-ico" title="مراسلة واتساب" aria-label="مراسلة واتساب" href="https://wa.me/' + phoneIntl
      + '?text=' + encodeURIComponent(waMsg) + '" target="_blank" rel="noopener" onclick="event.stopPropagation()">📱</a>'
    : '';
  var pastChip = (isPending && bookingIsPast(req))
    ? ' <span class="list-badge" style="background:rgba(var(--red-rgb),0.14);color:var(--red);">⏰ فات وقته</span>' : '';
  var statusChip = '';
  /* M229: طلبٌ من بوابة المريض — مربوطٌ ببطاقته (patient_id) */
  if (req.source === 'portal') statusChip += ' <span class="list-badge" title="طلب من بوابة المريض — مربوط ببطاقته">🔐 من البوابة</span>';
  if (req.status === 'confirmed') statusChip = ' <span class="list-badge status-confirmed">✅ مؤكّد</span>';
  if (req.status === 'rejected')  statusChip = ' <span class="list-badge" style="opacity:0.7;">✖ مرفوض</span>';
  var actions = isPending
    ? '<button class="sy-act sy-act-primary" title="تأكيد كموعد" onclick="event.stopPropagation(); confirmBookingRequest(\'' + req.id + '\')">✅ تأكيد</button>'
      + '<button class="sy-act" title="تعديل الوقت ثم التأكيد" onclick="event.stopPropagation(); confirmBookingRequest(\'' + req.id + '\', true)">✏️ تعديل</button>'
      + '<button class="sy-act sy-act-danger" title="رفض الطلب" onclick="event.stopPropagation(); rejectBookingRequest(\'' + req.id + '\')">✖ رفض</button>'
      + waBtn
    : waBtn;
  return '<div class="list-item booking-item show-acts" style="border-right:3px solid var(--green);' + (isPending ? '' : 'opacity:0.62;') + '">'
    + '<div class="list-time">' + fmtTime12(req.requested_time) + '</div>'
    + '<div class="list-avatar" style="background:' + avatarColor(req.patient_name || '؟') + '22;color:' + avatarColor(req.patient_name || '؟') + '">' + escapeHtml(initials(req.patient_name || '؟')) + '</div>'
    + '<div class="list-info">'
    +   '<div class="list-name">' + (escapeHtml(req.patient_name) || '—') + pastChip + statusChip + '</div>'
    +   '<div class="list-type">📅 ' + bookingFmtDate(req.requested_date)
    +     ' · 📞 ' + (escapeHtml(req.phone) || '—')
    +     (req.note ? ' · 📝 ' + escapeHtml(req.note) : '')
    +     ' <span style="opacity:0.6;">· ' + bookingAgo(req.created_at) + '</span></div>'
    +   bookingSvcLine(req)
    + '</div>'
    + (actions ? '<div class="list-actions sy-acts" data-sub-write onclick="event.stopPropagation()">' + actions + '</div>' : '')
    + '</div>';
}

function renderBookingRequests() {
  var el = document.getElementById('bookingContent');
  if (!el) return;
  if (_bookingTableMissing) {
    el.innerHTML = '<div style="text-align:center;padding:60px 20px;color:var(--text2)">'
      + '<div style="font-size:48px;margin-bottom:12px">🌐</div>'
      + '<div style="font-size:16px;color:var(--text)">ميزة الحجز الإلكتروني تتطلب تطبيق Migration 59 على قاعدة البيانات</div>'
      + '</div>';
    return;
  }
  var pending = [], archive = [];
  bookingRequests.forEach(function(r){
    if (r.status === 'pending') pending.push(r); else archive.push(r);
  });
  // soonest requested slot first for pending; newest first for archive (load order)
  pending.sort(function(a,b){
    return (a.requested_date + (a.requested_time||'')).localeCompare(b.requested_date + (b.requested_time||''));
  });

  var html = ((typeof portalReqBlock === 'function') ? portalReqBlock() : '') +   /* M187: طلباتُ بوابة المريض أولاً */
    '<div style="padding:10px 14px;margin-bottom:10px;background:var(--bg4,rgba(255,255,255,0.04));border-radius:10px;font-size:13px;color:var(--text2);">'
    + '🌐 طلبات الحجز الإلكتروني — ' + (pending.length > 0
        ? ('<b style="color:var(--text)">' + pending.length + '</b> طلب بانتظار التأكيد')
        : 'لا طلبات بانتظار التأكيد ✅')
    + '</div>';

  if (pending.length === 0 && archive.length === 0) {
    html += '<div style="text-align:center;padding:50px 20px;color:var(--text2)">'
      + '<div style="font-size:48px;margin-bottom:12px">🌐</div>'
      + '<div style="font-size:16px;color:var(--text)">لا طلبات حجز بعد — شارك رابط البوابة من الإعدادات</div>'
      + '</div>';
  } else {
    if (pending.length > 0) {
      html += '<div class="list-group"><div class="list-date-header">قيد الانتظار <span class="date-badge">' + pending.length + '</span></div>';
      pending.forEach(function(r){ html += bookingCard(r, true); });
      html += '</div>';
    }
    if (archive.length > 0) {
      html += '<div class="list-group"><div class="list-date-header" style="opacity:0.75;">السجلّ الأخير</div>';
      archive.slice(0, 20).forEach(function(r){ html += bookingCard(r, false); });
      html += '</div>';
    }
  }
  el.innerHTML = html;
}

async function confirmBookingRequest(id, editMode) {
  var req = null;
  for (var i = 0; i < bookingRequests.length; i++) {
    if (bookingRequests[i].id === id) { req = bookingRequests[i]; break; }
  }
  if (!req) return;
  // requestedDate/Time snapshot: consumed post-save to detect a doctor-side
  // time change → the WhatsApp confirmation message calls it out explicitly.
  window._bookingConfirmCtx = {
    id: req.id, phone: req.phone || '', name: req.patient_name || '', patientId: null,
    requestedDate: req.requested_date || '', requestedTime: (req.requested_time || '').slice(0,5)
  };
  await openModal(req.requested_date);
  document.getElementById('fPatient').value = req.patient_name || '';
  document.getElementById('fTime').value = req.requested_time || '';
  // M272: طلبُ خدمة ⇒ قالبُها (العلاج · الغرفة · الملاحظات) ثم طبيبُ الطلب — والمدةُ أدناه تبقى مدةَ الطلب
  if (req.appointment_type_id) {
    var _tp = document.getElementById('fApptTypePicker');
    if (_tp && [].some.call(_tp.options, function (o) { return o.value === req.appointment_type_id; })) {
      var _chip = document.querySelector('#fApptTypeChips [data-tid="' + req.appointment_type_id + '"]');
      if (_chip && typeof onApptTypeChipClick === 'function' && document.getElementById('fApptTypeChips').style.display !== 'none') onApptTypeChipClick(_chip, req.appointment_type_id);
      else { _tp.value = req.appointment_type_id; if (typeof onApptTypePicked === 'function') onApptTypePicked(); }
    }
  }
  // M274: الكرسيُّ الذي حجزه النظام للطلب يغلب كرسيَّ القالب والطبيب
  if (req.operatory_id) {
    var _opSel = document.getElementById('fOperatory'), _opGrp = document.getElementById('fOperatoryGroup');
    if (_opSel && [].some.call(_opSel.options, function (o) { return o.value === req.operatory_id; })) {
      _opSel.value = req.operatory_id;
      if (_opGrp) _opGrp.style.display = 'block';
    }
  }
  if (req.provider_id) {
    var _pv = document.getElementById('fProvider');
    if (_pv && [].some.call(_pv.options, function (o) { return o.value === req.provider_id; })) {
      _pv.value = req.provider_id;
      // كرسيُّ القالب يغلب (مورد الخدمة)؛ بلا كرسيٍّ من القالب ⇒ كرسيُّ الطبيب إن كان له كرسيٌّ واحد
      var _op = document.getElementById('fOperatory');
      if ((!_op || !_op.value) && typeof onApptProviderChange === 'function') onApptProviderChange();
    }
  }
  // fDuration is a <select>: if the request's duration has no matching
  // <option>, assignment silently fails → inject one (Δ2 defensive).
  var durSel = document.getElementById('fDuration');
  var durVal = String(req.duration || 30);
  durSel.value = durVal;
  if (durSel.value !== durVal) {
    var opt = document.createElement('option');
    opt.value = durVal; opt.textContent = durVal + ' دقيقة';
    durSel.appendChild(opt);
    durSel.value = durVal;
  }
  var noteParts = [req.source === 'portal'
    ? '🔐 حجز من بوابة المريض' + (req.phone ? ' · 📞 ' + req.phone : '')
    : '📞 ' + (req.phone || '') + ' — حجز إلكتروني' + (req.service_name ? ' · 🩺 ' + req.service_name : '')];
  if (req.note) noteParts.push(req.note);
  var _tplNotes = req.appointment_type_id ? (document.getElementById('fNotes').value || '').trim() : '';   // M272: ملاحظاتُ القالب تبقى
  if (_tplNotes && noteParts.indexOf(_tplNotes) === -1) noteParts.push(_tplNotes);
  document.getElementById('fNotes').value = noteParts.join('\n');
  if (editMode) {
    showToast('✏️ عدّل الوقت أو التاريخ ثم احفظ — سيصل المريض التوقيت الجديد برسالة التأكيد');
    var tEl = document.getElementById('fTime');
    if (tEl) { try { tEl.focus(); } catch (e) {} }
  } else {
    showToast('أكمل تفاصيل الموعد ثم احفظ لتأكيد الطلب');
  }
  // M229: a portal request already names its patient card — link it directly («تغيير» still reopens the search)
  if (req.patient_id) {
    window._bookingConfirmCtx.patientId = req.patient_id;
    var _brBox = document.getElementById('bookingResolveBox');
    if (_brBox) { _brBox.style.display = ''; bookingResolveConfirmedUI('🔐 من بوابة المريض — سيُربط الموعد ببطاقته: ' + (req.patient_name || '')); }
    return;
  }
  // P5+: show the patient-resolution box (match existing OR create new) so the
  // confirmed appointment ends up linked to a real patient card (phone → reminders).
  bookingResolvePatient(req);
}

// ─── P5+: Booking-confirm patient resolution (match-or-create) ──────────────
// When confirming an online booking request, let the user link the appointment
// to an existing patient card (duplicate detection by phone, then exact name)
// or create a new card from the request's name+phone. The resolved patient id
// is stored on window._bookingConfirmCtx.patientId and consumed by submitAppt
// (preferred over name lookup → robust against duplicate names). Falls back to
// the legacy "no card" behaviour via "متابعة بدون بطاقة".
function brBtnStyle()   { return 'display:block;width:100%;text-align:right;padding:8px 10px;margin-top:6px;border:1px solid var(--border);border-radius:8px;background:var(--bg);color:var(--text);cursor:pointer;font-family:inherit;font-size:13px;'; }
function brBtnPrimary() { return 'display:block;width:100%;text-align:center;padding:9px 10px;margin-top:6px;border:none;border-radius:8px;background:var(--green);color:#fff;cursor:pointer;font-family:inherit;font-weight:600;font-size:13px;'; }

async function bookingResolvePatient(req) {
  var box = document.getElementById('bookingResolveBox');
  if (!box) return;
  // Load patient list once (used for both match-detection and the search field).
  var pats = [];
  try {
    const { data } = await window.SyDentFetchAll(function(){ return window.sb.from('patients')
      .select('id, name, phone, local_id').eq('doctor_id', currentUser.id); });
    pats = data || [];
  } catch (e) { console.warn('[booking] patients load for resolve:', e); }
  window._brPatients = pats;

  // Duplicate detection: phone first (strongest), then exact name.
  var reqPhoneNorm = (typeof normalizePhone === 'function') ? normalizePhone(req.phone) : null;
  var matches = [];
  if (reqPhoneNorm) {
    matches = pats.filter(function (p) { return p.phone && normalizePhone(p.phone) === reqPhoneNorm; });
  }
  if (matches.length === 0 && req.patient_name) {
    var nm = String(req.patient_name).trim();
    matches = pats.filter(function (p) { return (p.name || '').trim() === nm; });
  }
  bookingRenderResolveBox(matches);
  box.style.display = '';
}

function bookingRenderResolveBox(matches) {
  var box = document.getElementById('bookingResolveBox');
  if (!box) return;
  var html = '<div style="border:1px solid var(--border);border-radius:var(--radius);padding:10px;">';
  html += '<div style="font-weight:600;margin-bottom:4px;">🔗 ربط المريض ببطاقة</div>';
  if (matches && matches.length > 0) {
    html += '<div style="font-size:12px;color:var(--green-dim);margin-bottom:2px;">وجدنا بطاقة مطابقة (نفس الرقم/الاسم):</div>';
    matches.slice(0, 5).forEach(function (p) {
      html += '<button type="button" style="' + brBtnStyle() + '" onclick="bookingLinkExisting(\'' + p.id + '\')">🔗 اربط بـ ' + escapeHtml(p.name || '') + (p.local_id ? ' (' + escapeHtml(p.local_id) + ')' : '') + '</button>';
    });
  }
  html += '<button type="button" style="' + brBtnPrimary() + '" onclick="bookingCreatePatientFromReq()">➕ إنشاء بطاقة مريض جديدة</button>';
  html += '<div style="font-size:12px;color:var(--green-dim);margin-top:8px;">أو ابحث عن بطاقة موجودة:</div>';
  html += '<input type="text" id="brSearchInput" placeholder="ابحث بالاسم أو الهاتف…" oninput="bookingSearchExisting()" onkeydown="if(event.key===\'Enter\'){event.preventDefault();}" style="width:100%;padding:8px 10px;margin-top:6px;border:1px solid var(--border);border-radius:8px;background:var(--bg);color:var(--text);font-family:inherit;font-size:13px;">';
  html += '<div id="brSearchResults"></div>';
  html += '<button type="button" style="' + brBtnStyle() + 'opacity:0.85;" onclick="bookingResolveSkip()">↪️ متابعة بدون بطاقة (يمكن الربط لاحقاً)</button>';
  html += '</div>';
  box.innerHTML = html;
}

function bookingSearchExisting() {
  var inp = document.getElementById('brSearchInput');
  var out = document.getElementById('brSearchResults');
  if (!inp || !out) return;
  var q = (inp.value || '').trim().toLowerCase();
  if (!q) { out.innerHTML = ''; return; }
  var pats = window._brPatients || [];
  var res = pats.filter(function (p) {
    return (p.name || '').toLowerCase().indexOf(q) >= 0 || (p.phone || '').indexOf(q) >= 0;
  }).slice(0, 8);
  if (res.length === 0) { out.innerHTML = '<div style="font-size:12px;color:var(--green-dim);margin-top:6px;">لا نتائج مطابقة</div>'; return; }
  out.innerHTML = res.map(function (p) {
    return '<button type="button" style="' + brBtnStyle() + '" onclick="bookingLinkExisting(\'' + p.id + '\')">' + escapeHtml(p.name || '') + ' · ' + escapeHtml(p.phone || '—') + '</button>';
  }).join('');
}

function bookingLinkExisting(id) {
  var pats = window._brPatients || [];
  var p = null;
  for (var i = 0; i < pats.length; i++) { if (pats[i].id === id) { p = pats[i]; break; } }
  if (!p) { showToast('⚠️ تعذّر الربط — أعد المحاولة'); return; }
  if (window._bookingConfirmCtx) window._bookingConfirmCtx.patientId = p.id;
  var pf = document.getElementById('fPatient'); if (pf) pf.value = p.name || '';
  bookingResolveConfirmedUI('🔗 سيُربط الموعد بالبطاقة: ' + (p.name || '') + (p.local_id ? ' (' + p.local_id + ')' : ''));
}

async function bookingCreatePatientFromReq() {
  var ctx = window._bookingConfirmCtx;
  if (!ctx) { showToast('⚠️ انتهت الجلسة — أعد فتح الطلب'); return; }
  var name  = (ctx.name  || '').trim();
  var phone = (ctx.phone || '').trim();
  if (!name) { showToast('⚠️ لا يوجد اسم في الطلب'); return; }
  // local_id generation — Migration 86: atomic per-tenant seq; fallback = legacy max-seq scan.
  var maxSeq = 0;
  try {
    const { data: seqEnd, error: seqErr } = await window.sb.rpc('next_patient_seq', { n: 1 });
    if (seqErr || !seqEnd) throw (seqErr || new Error('no seq'));
    maxSeq = seqEnd - 1;
  } catch (seqEx) {
    console.warn('[booking] next_patient_seq fallback:', seqEx);
    try {
      const { data } = await window.SyDentFetchAll(function(){ return window.sb.from('patients').select('local_id').eq('doctor_id', currentUser.id); });
      (data || []).forEach(function (p) {
        var n = parseInt((p.local_id || 'P000').slice(1));
        if (!isNaN(n) && n > maxSeq) maxSeq = n;
      });
    } catch (e) { console.warn('[booking] local_id seq:', e); }
  }
  var local_id = 'P' + String(maxSeq + 1).padStart(3, '0');
  // Local date (patients.html uses prmYmdLocal) — toISOString() is UTC and gave
  // yesterday between 00:00 and 03:00 Syria time (v79 bug class).
  var today = dateStr(new Date());
  // INSERT shape mirrors patients.html exactly (safe against NOT NULL columns).
  const { data: newPat, error } = await window.sb.from('patients').insert({
    doctor_id: currentUser.id,
    local_id: local_id, name: name, phone: phone,
    dob: null, gender: '', payment: 'متبقي', status: 'جديد',
    allergies: '', notes: '', last_visit: today
  }).select().single();
  if (error || !newPat) { showToast('❌ تعذّر إنشاء البطاقة'); console.warn('[booking] create patient:', error); return; }
  if (window.logAudit) {
    window.logAudit('patient.create', {
      entityId: newPat.id, patientId: newPat.id, patientName: name,
      description: 'إضافة مريض جديد من طلب حجز: ' + name + ' (' + local_id + ')',
      newValue: { name: name, local_id: local_id, phone: phone }
    });
  }
  // Keep the in-memory phone cache consistent so the WhatsApp reminder resolves
  // immediately after save (belt-and-suspenders with submitAppt's refresh flag).
  try {
    patientsCache[newPat.id] = { name: name, phone: phone };
    if (name) patientsCache['__name__' + name] = { id: newPat.id, name: name, phone: phone };
  } catch (e) { /* ignore */ }
  if (window._bookingConfirmCtx) window._bookingConfirmCtx.patientId = newPat.id;
  var pf = document.getElementById('fPatient'); if (pf) pf.value = name;
  bookingResolveConfirmedUI('✅ تم إنشاء البطاقة: ' + name + ' (' + local_id + ')');
}

function bookingResolveSkip() {
  if (window._bookingConfirmCtx) window._bookingConfirmCtx.patientId = null;
  bookingResolveConfirmedUI('↪️ سيُحفظ الموعد بدون بطاقة مريض (يمكنك الربط لاحقاً من بطاقة المريض).');
}

function bookingResolveConfirmedUI(msg) {
  var box = document.getElementById('bookingResolveBox');
  if (!box) return;
  box.innerHTML = '<div style="border:1px solid var(--green);border-radius:var(--radius);padding:10px;display:flex;align-items:center;gap:8px;flex-wrap:wrap;">'
    + '<span style="font-size:13px;flex:1;min-width:0;">' + escapeHtml(msg) + '</span>'
    + '<button type="button" style="padding:6px 10px;border:1px solid var(--border);border-radius:8px;background:var(--bg);color:var(--text);cursor:pointer;font-family:inherit;font-size:12px;" onclick="bookingResolveReopen()">تغيير</button>'
    + '</div>';
}

function bookingResolveReopen() {
  var ctx = window._bookingConfirmCtx;
  if (!ctx) return;
  ctx.patientId = null;
  bookingResolvePatient({ patient_name: ctx.name, phone: ctx.phone });
}

// Called synchronously from submitAppt's success path (before closeModal
// clears the ctx). Reads + clears the ctx, then links asynchronously so the
// save flow is never delayed; the appointment is already saved regardless.
function bookingMarkConfirmed(apptId, savedAppt) {
  var ctx = window._bookingConfirmCtx;
  window._bookingConfirmCtx = null;
  if (!ctx || !ctx.id || !apptId) return;
  (async function(){
    try {
      const { error } = await window.sb.from('booking_requests')
        .update({ status: 'confirmed', appointment_id: apptId, reviewed_at: new Date().toISOString() })
        .eq('id', ctx.id)
        .eq('clinic_id', currentUser.id);
      if (error) { console.warn('P5 confirm link:', error); showToast('⚠️ الموعد حُفظ لكن تعذّر ربط طلب الحجز'); return; }
      if (window.logAudit) window.logAudit('booking.confirm', { entityType: 'booking_request', entityId: ctx.id,
        patientId: (savedAppt && savedAppt.patient_id) || null, patientName: ctx.name || '',
        description: 'تأكيد طلب حجز إلكتروني: ' + (ctx.name || '') + (savedAppt && window.SyAudit ? ' — ' + window.SyAudit.when(savedAppt.date, savedAppt.time) : ''),
        newValue: { status: 'confirmed', appointment_id: apptId } });
      showToast('🌐 تم تأكيد طلب الحجز وربطه بالموعد');
      await showBookingWaConfirm(ctx, savedAppt);   /* M177: قد يُنشئ رابط الاستمارة قبل عرض البطاقة */
      await loadBookingRequests();
    } catch (e) { console.warn('P5 confirm link:', e); }
  })();
}

// ─── P5++: post-confirm WhatsApp prompt ─────────────────────────────────────
// Floating card offering to send the patient a confirmation message built from
// the FINAL saved date/time (not the requested one). If the doctor changed the
// slot, the message explicitly says so. Opened via a user click → wa.me is
// never popup-blocked. Text = the clinic's own template (M294).
function bookingBuildConfirmMsg(ctx, finalDate, finalTime, providerId) {
  var changed = (ctx.requestedDate && ctx.requestedTime)
    && (ctx.requestedDate !== finalDate || ctx.requestedTime !== String(finalTime || '').slice(0,5));
  return bookingFillTpl('whatsapp_booking_confirm_template', BK_DEFAULT_CONFIRM_TPL, ctx.name, finalDate, finalTime, providerId)
    + (changed ? '\nنرجو ملاحظة التوقيت الجديد، فهو يختلف عن الوقت الذي طلبتموه 🙏' : '');   /* خارجَ القالب: يصل دائماً حين يتغيّر الوقت */
}

/* M177: سطرُ رابط الاستمارة يركب على رسالة التأكيد — للمريض المربوط ببطاقة وبلا استمارةٍ حديثة (سنة) فقط،
   وبإذن الإعداد intake_on_booking وبوابة الخطة booking (نفسُ عقد pp-intake.js: صفٌّ معلّقٌ واحد يُعاد استعماله).
   أي فشلٍ ⇒ سطرٌ فارغ — رسالةُ التأكيد لا تتعطّل أبداً. */
var INTAKE_FRESH_MS = 365 * 86400000, INTAKE_LINK_DAYS = 14;
var BK_DEFAULT_INTAKE_TPL =
'مرحباً {patient_first_name}\n' +
'قبل زيارتك إلى {clinic_name}، نرجو تعبئة استمارة المريض (تأخذ دقيقتين) عبر هذا الرابط:\n' +
'{intake_link}\n' +
'المعلومات تساعد الطبيب على علاجك بأمان. شكراً 🦷';
/* من القالب: نأخذ الأسطر التي تسبق {intake_link} مباشرةً (الدعوة) + الرابط — بلا التحية (رسالةُ التأكيد تحيّي أصلاً) */
function bookingIntakeLineOf(tpl, link) {
  var lines = String(tpl || '').split('\n').map(function (l) { return l.trim(); }).filter(Boolean);
  var i = -1;
  for (var k = 0; k < lines.length; k++) if (lines[k].indexOf('{intake_link}') > -1) { i = k; break; }
  if (i < 0) return '📝 استمارة المريض: ' + link;
  var invite = (i > 0 && !/^مرحباً|^أهلاً|^السلام/.test(lines[i - 1])) ? lines[i - 1] + ' ' : '📝 ';
  return invite + lines[i].replace(/\{intake_link\}/g, link);
}
async function bookingIntakeLine(patientId, patientName) {
  var note = function (what, id) {
    if (window.logAudit) window.logAudit('patient.intake_link', { entityType: 'patient', entityId: patientId, patientId: patientId, patientName: patientName || '',
      description: what + ' رابط استمارة المريض مع رسالة تأكيد الحجز: ' + (patientName || ''), newValue: { intake_id: id } });
  };
  try {
    if (!patientId || !currentUser) return '';
    if (window.SyDentPlan && typeof window.SyDentPlan.can === 'function' && !window.SyDentPlan.can('booking')) return '';
    if (CLINIC_SETTINGS_WA && CLINIC_SETTINGS_WA.intake_on_booking === false) return '';
    var r = await window.sb.from('patient_intakes').select('id, status, token, expires_at, submitted_at, created_at')
      .eq('owner_id', currentUser.id).eq('patient_id', patientId).order('created_at', { ascending: false }).limit(5);
    if (r.error) return '';
    var rows = r.data || [];
    var fresh = rows.find(function (x) { return (x.status === 'reviewed' || x.status === 'submitted') && (Date.now() - new Date(x.submitted_at || x.created_at).getTime()) < INTAKE_FRESH_MS; });
    if (fresh) return '';
    var pend = rows.find(function (x) { return x.status === 'pending'; });
    var exp = new Date(Date.now() + INTAKE_LINK_DAYS * 86400000).toISOString(), token = null;
    if (pend) {
      var u = await window.sb.from('patient_intakes').update({ expires_at: exp }).eq('id', pend.id).eq('owner_id', currentUser.id).eq('status', 'pending').select('token').single();
      if (u.error || !u.data) return '';
      token = u.data.token;
      note('تجديد', pend.id);
    } else {
      var ins = await window.sb.from('patient_intakes').insert({ owner_id: currentUser.id, patient_id: patientId, expires_at: exp }).select('token').single();
      if (ins.error || !ins.data) return '';
      token = ins.data.token;
      note('إنشاء', null);
    }
    var base = (location.origin && /^https?:/.test(location.origin)) ? location.origin : 'https://sydent.app';
    /* M178: سطرُ الرابط يُستخرج من قالب الإعدادات نفسه — السطرُ الذي يحمل {intake_link} (وإلا الافتراضي) */
    var tpl = (CLINIC_SETTINGS_WA && CLINIC_SETTINGS_WA.whatsapp_intake_template && String(CLINIC_SETTINGS_WA.whatsapp_intake_template).trim()) || BK_DEFAULT_INTAKE_TPL;
    /* السطرُ يحمل {clinic_name} (وقد يحمل غيرَه بقالبٍ مخصّص) — كان يصل المريضَ حرفياً */
    var full = String(patientName || '').trim();
    return '\n' + applyWaPlaceholders(bookingIntakeLineOf(tpl, base + '/intake.html?t=' + token), {
      clinic_name: window.SyClinicMsg.name(CLINIC_SETTINGS_WA && CLINIC_SETTINGS_WA.clinic_name),
      clinic_phone: (CLINIC_SETTINGS_WA && CLINIC_SETTINGS_WA.clinic_phone) || '',
      patient_name: full, patient_first_name: full.split(' ')[0]
    });
  } catch (e) { console.warn('bookingIntakeLine:', e); return ''; }
}

/* قالبٌ أو اسمُ عيادةٍ عُدّل من جهازٍ آخر والصفحةُ مفتوحة: يُقرأ عند فتح «طلبات الحجز» والعودة للصفحة ووصول طلبٍ جديد وقبل رسالة
   التأكيد. تُعاد البطاقات فقط إن تغيّر ما تُبنى منه الرسائل. فشلُ القراءة ⇒ يبقى المحمَّل. */
function bookingMsgSig() {
  var s = CLINIC_SETTINGS_WA || {};
  return JSON.stringify([s.clinic_name, s.clinic_phone, s.whatsapp_booking_confirm_template, s.whatsapp_booking_reply_template, s.whatsapp_booking_reminder_template, s.whatsapp_intake_template, s.intake_on_booking]);
}
async function bookingRefreshSettings() {
  if (!currentUser) return;
  var before = bookingMsgSig();
  try { await loadClinicSettingsWa(); } catch (e) { return; }
  if (bookingMsgSig() !== before && view === 'booking') renderBookingRequests();
}

async function showBookingWaConfirm(ctx, savedAppt) {
  if (!savedAppt || !savedAppt.date || !savedAppt.time) return;
  var phoneIntl = (typeof normalizePhone === 'function') ? normalizePhone(ctx.phone) : null;
  if (!phoneIntl) return;  // لا هاتف صالح → التوست الاعتيادي يكفي
  await Promise.race([bookingRefreshSettings(), new Promise(function (r) { setTimeout(r, 2500); })]);   /* آخرُ نصٍّ للقالب؛ شبكةٌ بطيئة ⇒ بالمحمَّل */
  var msg = bookingBuildConfirmMsg(ctx, savedAppt.date, savedAppt.time, savedAppt.provider_id) + await bookingIntakeLine(savedAppt.patient_id, ctx.name);
  var old = document.getElementById('bkWaConfirmCard');
  if (old) old.remove();
  var card = document.createElement('div');
  card.id = 'bkWaConfirmCard';
  card.style.cssText = 'position:fixed;bottom:22px;left:50%;transform:translateX(-50%);z-index:99987;'
    + 'background:var(--bg-card,#1c2733);border:1px solid var(--green);border-radius:14px;'
    + 'padding:14px 18px;box-shadow:0 8px 30px rgba(0,0,0,0.35);max-width:92vw;width:420px;'
    + 'font-family:inherit;text-align:center;';
  card.innerHTML =
    '<div style="font-size:13.5px;color:var(--text);font-weight:700;margin-bottom:4px;">✅ تم تأكيد حجز '
    + escapeHtml(ctx.name || '') + '</div>'
    + '<div style="font-size:12.5px;color:var(--text2);margin-bottom:10px;">'
    + escapeHtml('يوم ' + bookingFmtDate(savedAppt.date) + ' الساعة ' + fmtTime12(savedAppt.time)) + '</div>'
    + '<a href="https://wa.me/' + phoneIntl + '?text=' + encodeURIComponent(msg) + '" target="_blank" rel="noopener"'
    + ' style="display:inline-block;padding:9px 16px;background:var(--wa);color:#fff;border-radius:9px;'
    + 'text-decoration:none;font-weight:700;font-size:13px;"'
    + ' onclick="var c=document.getElementById(\'bkWaConfirmCard\');if(c)c.remove();">📱 إرسال تأكيد واتساب للمريض</a>'
    + '<button onclick="document.getElementById(\'bkWaConfirmCard\').remove()"'
    + ' style="display:inline-block;margin-inline-start:8px;padding:9px 14px;background:transparent;'
    + 'border:1px solid var(--border);border-radius:9px;color:var(--text2);cursor:pointer;'
    + 'font-family:inherit;font-size:13px;">إغلاق</button>';
  document.body.appendChild(card);
  setTimeout(function(){ var c = document.getElementById('bkWaConfirmCard'); if (c) c.remove(); }, 45000);
}

async function rejectBookingRequest(id) {
  if (!await SyDialog.confirm({ message: 'رفض طلب الحجز هذا؟ سيعود الوقت متاحاً على بوابة الحجز.', danger: true })) return;
  try {
    const { error } = await window.sb.from('booking_requests')
      .update({ status: 'rejected', reviewed_at: new Date().toISOString() })
      .eq('id', id)
      .eq('clinic_id', currentUser.id);
    if (error) { showToast('❌ تعذّر رفض الطلب'); return; }
    var _rq = bookingRequests.find(function (x) { return x.id === id; }) || {};
    if (window.logAudit) window.logAudit('booking.reject', { entityType: 'booking_request', entityId: id, patientName: _rq.patient_name || '',
      description: 'رفض طلب حجز إلكتروني: ' + (_rq.patient_name || '') + (_rq.requested_date && window.SyAudit ? ' — ' + window.SyAudit.when(_rq.requested_date, _rq.requested_time) : ''),
      newValue: { status: 'rejected' } });
    showToast('تم رفض الطلب');
    await loadBookingRequests();
  } catch (e) { showToast('❌ تعذّر رفض الطلب'); }
}

