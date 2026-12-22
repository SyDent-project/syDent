/* ═══════════════════════════════════════════════════════════════════════
   SyDent — pp-bridge-svc.js (M266): خدماتُ الجسر القائم
   ───────────────────────────────────────────────────────────────────────
   طلبُ المالك (12/12/2026، الخيار «د»): «الصاق جسر» وما يشبهه (إعادة إلصاق · فك · إصلاح) خدمةٌ على
   جسرٍ موجود — ليست جسراً جديداً ولا علاجَ «سن كامل». الخيارُ «ب» كان يكتب صفَّ WHOLE فوق دعامة الجسر
   فيمحو رسمَه؛ هنا **صفرُ كتابةٍ على المخطط**:

   • العلاجُ: علاجُ فكٍّ موسوم (treatments.target_part='arch' + bridge_svc=true) — بلاطةُ «خدمة على جسر».
   • الجلسةُ: جلسةُ فكٍّ (tooth_num NULL · arch) تحمل أسنانَ الجسر بـledger_sessions.bridge_teeth.
     كلُّ مسار إنجازٍ (ملفُّ المريض · المواعيد · الخطة) يعامل جلسةَ الفك بلا رسم، وحذفُها لا يمسّ صفاً.
   • المدخل: نافذةُ سنٍّ من جسرٍ مركّب (دعامة أو وهمي) — زرُّ «🔧 خدمة على الجسر» + خدماتُ الجسر بقائمة
     علاجات السن (بفاصلٍ باسمها)؛ ولا تظهر على غير أسنان الجسر ولا بالفحص الأولي. (22/12/2026: ومن «تحديد متعدد»
     لعدّة تعويضاتٍ معاً — batchUnitSave بـpp-modules.js.)
   • السجلّ: سطرٌ بتلميح أسنان الجسر + عددٌ على الزرّ + القائمةُ بنافذة الاختيار.
   • M291 (طلب المالك 22/12/2026 «اعادة الصاق … علاج واحد لكل شي»): «خدمة على تعويض ثابت» — الخدمةُ نفسها على سنٍّ واحد عليه
     تعويضٌ ثابت مركّب (تاج · فينير · Inlay/Onlay · تاجُ زرعة): الأسنانُ = الجسرُ كلُّه إن كان السنُّ منه، وإلا السنُّ وحده
     (bridge_teeth بسنٍّ واحد). التعويضُ المخطّط وحده يُرفض باسمه، وكذلك السنُّ بلا تعويض. «الصاق جسر» صار «إعادة إلصاق».
   ═══════════════════════════════════════════════════════════════════════ */

var pendingBridgeSvc = null;

function bsvIsTreatment(t) { return !!t && t.bridge_svc === true && (t.target_part || '') === 'arch'; }
function bsvTreatments() {
  return (typeof TREATMENTS !== 'undefined' && Array.isArray(TREATMENTS) ? TREATMENTS : [])
    .filter(function (t) { return bsvIsTreatment(t) && t.is_active !== false; });
}
function bsvIsSession(s) { return !!s && !s.tooth_num && !!s.bridge_teeth; }
function bsvTeethOfSession(s) {
  return String((s && s.bridge_teeth) || '').split(',').map(function (x) { return parseInt(x, 10); }).filter(function (x) { return x > 0; });
}
/* موضعُ جلسة الخدمة نصاً («جسر الأسنان 14، 15، 16») — لكل عرضٍ يقرأ SyDenture.sessWhere (المواعيد · الخطة · السجل الزمني ·
   المتابعة) ولشارة صفّ الجلسة؛ غيرُ جلسة خدمة جسر ⇒ '' */
function bsvWhere(s) {
  if (!bsvIsSession(s)) return '';
  var t = bsvTeethOfSession(s);
  return t.length >= 2 ? 'جسر الأسنان ' + bsvTeethText(t) : (t.length === 1 ? 'السن ' + bsvRef(t[0]) : '');   /* M291: سنٌّ واحد */
}
function bsvRef(n) { return (typeof toothRef === 'function') ? toothRef(n) : String(n); }
function bsvTeethText(list) { return list.map(bsvRef).join('، '); }

/* أسنانُ الجسر الذي يضمّ السن — وحدةُ M85 بمعرّفها، والقديمُ (بلا معرّف) بقاعدة legacyBridgeUnitOf.
   جسرٌ = سنّان على الأقل بترتيب القوس؛ وإلا [] */
function bsvBridgeOf(n) {
  n = parseInt(n, 10);
  if (!(n > 0) || typeof isBridgeTooth !== 'function' || !isBridgeTooth(n)) return [];
  var m = (typeof toothUnitId === 'function' && toothUnitId(n)) ? bridgeRunOf(n) : legacyBridgeUnitOf(n);
  m = (m || []).filter(function (t) { return isBridgeTooth(t); });
  return m.length >= 2 && m.indexOf(n) !== -1 ? m.slice() : [];
}
/* M291: تعويضاتُ السنّ الثابتة خارج الجسر — صفوفُ مخططه (تاجٌ كامل · فينير · Inlay · Onlay) بحالتها، وتاجُ الزرعة من جلساته */
function bsvFixedKind(t) {
  if (!t) return '';
  if (t.resto_kind === 'veneer') return 'فينير';
  if (t.resto_kind === 'inlay') return 'Inlay';
  if (t.resto_kind === 'onlay') return 'Onlay';
  return (t.target_part || '') === 'crown_full' ? 'تاج' : '';
}
function bsvFixedOn(n) {
  n = parseInt(n, 10);
  if (!/^[1-4][1-8]$/.test(String(n))) return [];   /* الأسنانُ الدائمة وحدها (قيدُ bridge_teeth) */
  var sm = (typeof teethMap !== 'undefined' && teethMap && teethMap[String(n)]) || {}, st = sm.__status || {}, out = [];
  for (var sf in sm) {
    if (sf.charAt(0) === '_' || typeof sm[sf] !== 'string') continue;
    if (typeof isBridgeKey === 'function' && isBridgeKey(sm[sf])) continue;
    var t = (typeof getTreatment === 'function') ? getTreatment(sm[sf]) : null, k = bsvFixedKind(t);
    if (k) out.push({ kind: k, done: (st[sf] || 'completed') !== 'planned' });
  }
  var ic = (window.SyImplantSvc && window.SyImplantSvc.crownOf) ? window.SyImplantSvc.crownOf(n) : null;
  if (ic) out.push({ kind: 'تاج الزرعة', done: ic.st === 'completed' });
  return out;
}
function bsvSingleKind(n) {
  var f = bsvFixedOn(n);
  for (var i = 0; i < f.length; i++) if (f[i].done) return f[i].kind;
  return '';
}
/* أسنانُ الخدمة: الجسرُ كلُّه إن كان السنُّ منه، وإلا السنُّ وحده إن كان عليه تعويضٌ ثابت مركّب، وإلا [] */
function bsvMembers(n) {
  var m = bsvBridgeOf(n);
  if (m.length) return m;
  return bsvSingleKind(n) ? [parseInt(n, 10)] : [];
}
/* موضعُ الخدمة نصاً قبل الحفظ: «جسر الأسنان …» أو «تاج السن 16» */
function bsvAreaText(n, m) {
  if (m.length >= 2) return 'جسر الأسنان ' + bsvTeethText(m);
  return (bsvSingleKind(n) || 'تعويض') + ' السن ' + bsvRef(m[0]);
}
/* حالةُ رسم الجسر: كلُّ صفوفه «مخطّط» ⇒ جسرٌ لم يُركَّب بعد */
function bsvPlanned(members) {
  return members.every(function (t) {
    var sm = teethMap[String(t)] || {}, st = sm.__status || {};
    for (var sf in sm) {
      if (sf.charAt(0) === '_' || !isBridgeKey(sm[sf])) continue;
      if ((st[sf] || 'completed') !== 'planned') return false;
    }
    return true;
  });
}
function bsvWhy(n) {
  var m = bsvBridgeOf(n);
  if (m.length) return bsvPlanned(m) ? 'الجسر مخطّط ولم يُركَّب بعد — الخدمةُ لجسرٍ قائم' : '';
  if (bsvSingleKind(n)) return '';
  if (bsvFixedOn(n).length) return 'التعويض على السن مخطّط ولم يُركَّب بعد — الخدمةُ لتعويضٍ قائم';
  return 'السن ما عليه تعويضٌ ثابت (تاج · فينير · Inlay/Onlay · تاج زرعة · جسر)';
}
function bsvIsBridge(n) { return bsvBridgeOf(n).length > 0; }
function bsvAllowedOnTooth(n) { return !bsvWhy(n); }
function bsvArch(members) { return (typeof archForTooth === 'function') ? archForTooth(members[0]) : null; }

/* جلساتُ الخدمة على سنٍّ من أسنان الجسر (الأحدثُ أولاً — sessions مرتّبة) */
function bsvSessionsOf(n) {
  n = parseInt(n, 10);
  return (typeof sessions !== 'undefined' && sessions ? sessions : []).filter(function (s) {
    return bsvIsSession(s) && bsvTeethOfSession(s).indexOf(n) !== -1;
  });
}
function bsvDate(d) { return (window.SyDT && window.SyDT.numDate && window.SyDT.numDate(d)) || String(d || '').slice(0, 10); }
function bsvSessLine(s) {
  var st = s.status || 'completed';
  return (s.type || 'خدمة') + ' — ' + bsvDate(s.date) + (st === 'planned' ? ' (مخطّط)' : '');
}

function bsvLocked() {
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
function bsvClearPending() { pendingBridgeSvc = null; }

/* ═════════════════════ نافذةُ السن ═════════════════════ */
function bsvBtnHtml(n) {
  if (window.__historyMode || bsvWhy(n)) return '';
  var c = bsvSessionsOf(n).length;
  var br = bsvIsBridge(n);
  return '<button class="topt bsv-open" style="font-weight:700;border-color:#0284c7;color:#0284c7;" title="' + (br ? 'إعادة إلصاق · فك · إصلاح — وسجلُّ خدمات هذا الجسر' : 'إعادة إلصاق · فك · إصلاح — وسجلُّ خدمات هذا التعويض') + '"'
    + ' onclick="bsvFromTooth(' + parseInt(n, 10) + ')">' + (br ? '🔧 خدمة على الجسر' : '🔧 خدمة على التعويض') + (c ? ' (' + c + ')' : '') + '</button>';
}
/* سطرُ التلميح على أسنان الجسر: آخرُ خدمةٍ وعددُها */
function bsvTipRow(n) {
  if (window.__historyMode) return '';
  var list = bsvSessionsOf(n);
  if (!list.length) return '';
  return '<div class="tip-row"><span class="tip-dot" style="background:#0284c7"></span><b>' + (bsvTeethOfSession(list[0]).length >= 2 ? 'خدمات الجسر:' : 'خدمات التعويض:') + '</b> '
    + escapeHtml(bsvSessLine(list[0])) + (list.length > 1 ? ' <span style="opacity:.75">(+' + (list.length - 1) + ')</span>' : '') + '</div>';
}

async function bsvFromTooth(n) {
  if (bsvLocked()) return;
  n = parseInt(n, 10);
  var why = bsvWhy(n);
  if (why) { showToast('🔧 ' + why); return; }
  var m = bsvMembers(n), list = bsvTreatments(), hist = bsvSessionsOf(n);
  var head = bsvAreaText(n, m) + '.', ttl = m.length >= 2 ? 'خدمة على الجسر' : 'خدمة على التعويض';
  var past = hist.length ? '\n\nالخدمات السابقة:\n' + hist.slice(0, 6).map(function (s) { return '   – ' + bsvSessLine(s); }).join('\n')
    + (hist.length > 6 ? '\n   – … و' + (hist.length - 6) + ' غيرها' : '') : '';
  if (!list.length) {
    await SyDialog.alert({ title: '🔧 ' + ttl, message: head + past
      + '\n\nلا يوجد بقائمة علاجاتك علاجٌ من نوع «خدمة على تعويض ثابت». أضفه من صفحة العلاجات (مثل «إعادة إلصاق») واختر له «يطبق على: خدمة على تعويض ثابت».' });
    return;
  }
  var i = await SyDialog.choose({ title: '🔧 ' + ttl, message: head + past + '\n\nاختر الخدمة:', cancelText: 'إلغاء',
    choices: list.map(function (t) { return { label: t.name, sub: t.layman_name || '' }; }) });
  if (i === null || i === undefined || !list[i]) return;
  if (typeof bumpTxUsage === 'function') bumpTxUsage(list[i].id);
  bsvStart(list[i].id, list[i].name, { tooth: n });
}

/* المدخلُ المشترك (زرُّ السن · قائمةُ علاجات السن): الخدمةُ معلومة والسنُّ يحدّد الجسر ⇒ خطوةُ التكلفة */
function bsvStart(key, label, ctx) {
  var tr = getTreatment(key);
  if (!bsvIsTreatment(tr)) return false;
  if (bsvLocked()) return true;
  var n = ctx && ctx.tooth ? parseInt(ctx.tooth, 10) : 0;
  if (!n) { showToast('🔧 خدمةُ التعويض تُسجَّل من نافذة السن'); return true; }
  var why = bsvWhy(n);
  if (why) { showToast('🔧 ' + why); return true; }
  var m = bsvMembers(n), arch = bsvArch(m);
  if (!arch) { showToast('🔧 تعذّر تحديد فكّ السن'); return true; }
  if (window.SyDenture) window.SyDenture.clearPending();
  if (window.SyDentSvc) window.SyDentSvc.clearPending();
  pendingBridgeSvc = { key: key, label: label || tr.name, teeth: m, arch: arch, tooth: n, area: bsvAreaText(n, m) };
  pendingToothStatus = key; pendingToothLabel = pendingBridgeSvc.label;
  pendingRegionalType = 'arch';
  pendingRegionalArches = [arch]; pendingRegionalArch = arch;
  pendingRegionalQuadrant = null; pendingRegionalQuadrants = [];
  window.__regionalPickerMode = false;
  proceedToRegionalStep2(key, pendingBridgeSvc.label);
  var ti = document.getElementById('toothStep2Title');
  if (ti) ti.textContent = '🔧 ' + pendingBridgeSvc.label + ' — ' + pendingBridgeSvc.area;
  return true;
}

/* ═════════════════════ الحفظ ═════════════════════ */
/* حارسُ المسار: الخطوةُ الثانية الحالية هي خطوةُ هذه الخدمة نفسها — سياقٌ متروك لا يُطلق حفظاً */
function bsvSaveReady() {
  var p = pendingBridgeSvc;
  return !!(p && p.teeth && p.teeth.length >= 1 && pendingRegionalType === 'arch' && pendingToothStatus === p.key
    && !currentTooth && !window.__batchMode && !window.__examMode);
}
/* حمولةُ جلسة الخدمة — مصدرٌ واحد لنافذة السن (bsvSave) والتحديد المتعدد (batchUnitSave بـpp-modules.js) */
function bsvPayload(p, status, cost, units, date, notes) {
  var payload = {
    doctor_id: currentUser.id, patient_id: patientId,
    type: p.label, description: p.area || bsvAreaText(p.tooth, p.teeth),
    cost: cost, date: date, notes: notes,
    tooth_num: null, surface: null, arch: p.arch,
    status: status, provider_id: pendingProviderId,
    treatment_key: getTreatment(p.key) ? p.key : null,
    currency: window.SyDentCurPick.read('toothCost'),
    bridge_teeth: p.teeth.join(',')                      /* M266 */
  };
  if (units > 1) payload.units = units;
  return payload;
}
async function bsvSave(cost, units, date, notes) {
  if (window.SyDentSub && window.SyDentSub.blockReadOnly()) return;
  var p = pendingBridgeSvc; if (!p) return;
  var status = pendingTreatStatus, key = p.key, label = p.label;
  if (status !== 'completed' && status !== 'planned') { showToast('🔧 خدمةُ التعويض تُسجَّل «منجز» أو «مخطّط» فقط'); return; }
  /* إعادةُ التحقّق لحظةَ الحفظ: المخططُ قد يتغيّر بين النافذة والحفظ */
  var why = bsvWhy(p.tooth), now = bsvMembers(p.tooth);
  if (!why && now.join(',') !== p.teeth.join(',')) why = 'تغيّرت أسنانُ التعويض — أعد فتح نافذة السن';
  if (why) { showToast('⚠️ تغيّر المخطط — ' + why); return; }
  var area = p.area || bsvAreaText(p.tooth, p.teeth);
  var payload = bsvPayload(p, status, cost, units, date, notes);
  var rS = await window.sb.from('ledger_sessions').insert(payload).select().single();
  if (rS.error || !rS.data) {
    console.error('bridge service ledger insert error:', rS.error);
    var em = (rS.error && (rS.error.message || '')) || '';
    showToast(/bridge_teeth/.test(em) ? '⚠️ خدمات التعويض تحتاج تحديث قاعدة البيانات — حدّث الصفحة وأعد المحاولة' : '⚠️ تسجيل الخدمة فشل — تحقّق من الاتصال وأعد المحاولة');
    return;   /* الخطوةُ وسياقُها يبقيان (إعادةُ المحاولة أو الإلغاء) */
  }
  var sess = rS.data;
  sessions.unshift(sess); sortByDateDesc(sessions);
  if (window.logAudit) {
    window.logAudit('session.create', {
      entityId: sess.id, patientId: patientId, patientName: (patient && patient.name) || '',
      description: 'إضافة جلسة (' + area + '): ' + label + ' — ' + cost + ' ' + _rowLbl(sess),
      newValue: { type: label, cost: cost, date: date, status: status, provider_id: pendingProviderId, scope: p.teeth.length >= 2 ? 'bridge_service' : 'fixed_service', teeth: p.teeth.join(',') }
    });
  }
  await reallocatePatientFunds();
  var upd = {};
  if (!patient.last_visit || date > patient.last_visit) upd.last_visit = date;
  if (patient.status === 'جديد') upd.status = 'تحت العلاج';
  if (Object.keys(upd).length) {
    await window.sb.from('patients').update(upd).eq('id', patientId).eq('doctor_id', currentUser.id);
    Object.assign(patient, upd);
  }
  renderTeeth(); renderStats(); renderInfo(); renderSessions(); renderRecentSessions(); renderPayments(); renderTimeline();
  var openLab = (typeof _regOpenLabAfterSave !== 'undefined') && _regOpenLabAfterSave === true;
  pendingBridgeSvc = null;
  pendingRegionalType = null; pendingRegionalQuadrant = null; pendingRegionalQuadrants = []; pendingRegionalArch = null; pendingRegionalArches = [];
  closeModal('toothModal');
  if (openLab) {
    openLabOrderModal({
      session_id: sess.id, treatment_key: key,
      notes: area + (notes ? ' — ' + notes : ''),
      provider_id: pendingProviderId || null,
      draft: status !== 'completed'
    });
    showToast('✅ تم تسجيل ' + label + ' — ' + area + ' — أكمل بيانات المخبر');
  } else {
    showToast('✅ تم تسجيل ' + label + (status === 'planned' ? ' مخطّطاً' : '') + ' — ' + area);
  }
  if (status === 'completed' && typeof maybePromptMaterialDeduction === 'function') {
    if (openLab) window._pendingMatDeduct = { k: key, l: label, m: 1, s: [sess.id] };
    else {
      try { await maybePromptMaterialDeduction(key, label, 1, [sess.id]); }
      catch (e) { console.warn('bridge service material deduction skipped:', e); }
    }
  }
}

window.SyBridgeSvc = {
  isTreatment: bsvIsTreatment, isSession: bsvIsSession, treatments: bsvTreatments, members: bsvMembers, isBridge: bsvIsBridge, fromTooth: bsvFromTooth,
  allowedOnTooth: bsvAllowedOnTooth, why: bsvWhy, sessionsOf: bsvSessionsOf,
  start: bsvStart, saveReady: bsvSaveReady, save: bsvSave, clearPending: bsvClearPending,
  btnHtml: bsvBtnHtml, tipRow: bsvTipRow, where: bsvWhere,
  payload: bsvPayload, areaText: bsvAreaText, arch: bsvArch, singleKind: bsvSingleKind   /* 22/12/2026: التحديدُ المتعدد */
};
