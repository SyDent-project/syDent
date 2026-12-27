/* ════════════════════════════════════════════════════════════════════════
   SyDent — lab-ready.js · إبلاغُ المريض أن عمله من المخبر جاهز (Migration 299)
   ────────────────────────────────────────────────────────────────────────
   طلبُ المالك 27/12/2026: «إذا المريض عنده تاج أو جسر عند المخبر وصار جاهز، أبعتله واتساب أنه جاهز مع رابط يحجز موعد» — رابطُ بوابته.
   (مراجعة: Dentrix Ascend و Open Dental يتتبّعان الاستلام على الموعد ولا يبلّغان المريض من طلب المخبر — والتبليغُ عندنا بيد الطبيب.)
   مصدرٌ واحد للسطحين (صفحة المخابر + تبويب المخابر ببطاقة المريض — #676):
     • line(lo)  سطرٌ تحت الطلب الجاهز (استُلم/فُحص): «أبلغ المريض» أو «أُبلغ المريض ‹التاريخ›» — لا زرَّ خامساً بخانات الصف.
     • ask(id)   بعد «تم الاستلام»: سؤالٌ واحد — ولا يُسأل ما دام من الدفعة نفسها سنٌّ عند المخبر (ثلاثةُ تيجان = سؤالٌ واحد).
     • open(id)  نافذةُ الرسالة بطقم المحرّر الموحّد (v442): نصٌّ يُراجَع ويُعدَّل ثم يُفتح واتساب.
   الرسالة: قالبٌ من الإعدادات (whatsapp_lab_ready_template · NULL = الافتراضي). سطرُ {portal_link} يبقى لمن لا موعدَ قادماً له،
   وسطرُ الموعد ({day_of_week} {date} {time}) لمن له موعد — البوابةُ لا تعرض «حجز موعد» لمن له موعدٌ قادم.
   رسالةٌ واحدة تذكر كلَّ أعمال المريض الجاهزة بالخطوة نفسها التي لم يُبلَّغ بها، وتختمها كلَّها.
   رابطُ البوابة: النشطُ كما هو (صلاحيتُه لا تُمسّ)، وإلا رابطٌ بثلاثين يوماً — ولا يُنشأ إلا عند فتح النافذة وحين يلزم.
   الختمُ (lab_orders.ready_notified_at) والمراسلاتُ والسجلُّ بعد أن يُفتح واتساب فعلاً. لا مالَ هنا.
   مراجعة 27/12/2026: موعدُ اليوم الذي فات وقتُه أو حضر مريضُه ليس «موعداً قادماً» (الرسالةُ كانت تقول «بانتظارك» لموعدٍ مضى) ·
   ما يمنع المريضَ من الحجز يُقال للطبيب قبل الإرسال (لا رقمَ للعيادة والحجزُ مطفأ · رابطٌ يوشك أن ينتهي · موعدُ اليوم لم يُنهَ).
   المعرّفات والأصناف ببادئة lry-.
   ════════════════════════════════════════════════════════════════════════ */
(function () {
  'use strict';
  if (window.SyLabReady) return;

  var PORTAL_DAYS = 30;
  /* MIRROR (check-mirrors): settings.html DEFAULT_LAB_READY_TEMPLATE */
  var LRY_DEFAULT_TPL =
'مرحباً {patient_first_name}،\n' +
'معكم {clinic_name} 🦷\n' +
'وصلنا عملك من المخبر وصار جاهزاً {lab_step}: {lab_work} ✅\n' +
'📅 احجز موعدك من هنا: {portal_link}\n' +
'📅 موعدك يوم {day_of_week} {date} الساعة {time} — بانتظارك';
  var DAYS = ['الأحد', 'الاثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة', 'السبت'];
  var cfg = null, busy = false;

  function esc(t) {
    return String(t == null ? '' : t).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function toast(m) { if (typeof window.showToast === 'function') window.showToast(m); }
  function numDate(v) { return (v && window.SyDT && window.SyDT.numDate) ? (window.SyDT.numDate(v) || '') : ''; }
  function orders() { return (cfg && cfg.orders()) || []; }
  function byId(id) { return orders().find(function (o) { return o.id === id; }) || null; }
  function isReady(lo) { return !!(lo && lo.patient_id && (lo.status === 'received' || lo.status === 'checked')); }

  /* «جاهزاً ‹ماذا›»: المرحلةُ الأخيرة أو طلبٌ بلا مراحل ⇒ للتركيب (والجهازُ المتحرك للتسليم) · تجربة ⇒ للتجربة · غيرُها زيارةٌ قادمة */
  function stepText(lo) {
    var S = window.SyLabStages;
    if (S && !S.isFinal(lo)) {
      var c = S.cur(lo) || {};
      return (c.k === 'frame' || c.k === 'tryin' || c.k === 'trial' || /تجرب/.test(String(c.n || ''))) ? 'للتجربة' : 'للزيارة القادمة';
    }
    return (window.SyLabSlip && window.SyLabSlip.areaOf && window.SyLabSlip.areaOf(lo)) ? 'للتسليم' : 'للتركيب';
  }
  /* الطلبُ نفسه أولاً، ثم ما جهز للمريض بالخطوة نفسها ولم يُبلَّغ به */
  function groupOf(list, lo) {
    var st = stepText(lo);
    return [lo].concat((list || []).filter(function (o) {
      return o.id !== lo.id && o.patient_id === lo.patient_id && isReady(o) && !o.ready_notified_at && stepText(o) === st;
    }));
  }
  /* «تاج زركون ×3، جسر» — «أخرى» ليست اسماً يُقال للمريض */
  function workText(group) {
    var names = [], n = {};
    group.forEach(function (o) {
      var w = String(o.work_type || '').replace(/\s+/g, ' ').trim();
      if (!w || w === 'أخرى') return;
      if (!Object.prototype.hasOwnProperty.call(n, w)) { n[w] = 0; names.push(w); }
      n[w]++;
    });
    return names.map(function (w) { return n[w] > 1 ? w + ' ×' + n[w] : w; }).join('، ');
  }
  /* MIRROR (check-mirrors): settings.html labReadyPick — أيُّ أسطر القالب يبقى */
  function labReadyPick(tpl, hasAppt, hasLink) {
    return String(tpl || '').split('\n').filter(function (l) {
      if (!hasLink && l.indexOf('{portal_link}') !== -1) return false;
      if (!hasAppt && /\{(?:day_of_week|date|time)\}/.test(l)) return false;
      return true;
    }).join('\n').replace(/\n{3,}/g, '\n\n').replace(/\s+$/, '');
  }
  function time12(t) {
    var m = /^(\d{1,2}):(\d{2})/.exec(String(t || '')); if (!m) return '';
    var h = +m[1], h12 = h % 12 || 12;
    return '\u200E' + (h12 < 10 ? '0' : '') + h12 + ':' + m[2] + ' ' + (h < 12 ? 'AM' : 'PM') + '\u200E';
  }
  /* الموعدُ الذي يُذكر للمريض: الأولُ الذي لم يفت. موعدُ اليوم يفوت بمرور وقته أو بحضور المريض وإن لم يُنهِه الطبيب بعد ⇒ stale:
     البوابةُ تعدّه قائماً حتى يُنهى، فلا تعرض «حجز موعد» اليوم */
  function pickAppt(list, now) {
    var p2 = function (n) { return (n < 10 ? '0' : '') + n; };
    var today = now.getFullYear() + '-' + p2(now.getMonth() + 1) + '-' + p2(now.getDate()), hm = p2(now.getHours()) + ':' + p2(now.getMinutes());
    var stale = false, appt = (list || []).find(function (a) {
      var d = String(a.date).slice(0, 10);
      if (d > today) return true;
      if (d < today) return false;
      if (a.arrived_at || a.seated_at || (a.time && String(a.time).slice(0, 5) <= hm)) { stale = true; return false; }
      return true;
    }) || null;
    return { appt: appt, stale: stale };
  }
  function buildText(tpl, d) {
    var a = d.appt, t = labReadyPick(tpl, !!a, !!d.link);
    if (!d.work) t = t.replace(/[ \t]*[:：]?[ \t]*\{lab_work\}/g, '');
    if (a && !a.time) t = t.replace(/[ \t]*(?:الساعة[ \t]*)?\{time\}/g, '');
    var name = String(d.name || '').trim(), day = a ? String(a.date).slice(0, 10) : '';
    return window.SyClinicMsg.fill(t, {
      patient_name: name, patient_first_name: name.split(' ')[0], clinic_name: window.SyClinicMsg.name(d.clinicName), clinic_phone: d.clinicPhone || '',
      lab_work: d.work, lab_step: d.step, portal_link: d.link || '',
      day_of_week: day ? DAYS[new Date(day + 'T12:00:00').getDay()] : '', date: day ? numDate(day) : '', time: a ? time12(a.time) : ''
    });
  }

  /* ── السطر ── */
  function line(lo) {
    if (!isReady(lo)) return '';
    var b = function (t) { return '<button type="button" class="lry-btn" data-sub-write data-lry="' + esc(lo.id) + '" title="رسالة واتساب للمريض أن عمله جاهز">' + t + '</button>'; };
    if (lo.ready_notified_at) {
      return '<div class="lry-line lry-done"><span>✅ أُبلغ المريض</span> <bdi>' + esc(numDate(lo.ready_notified_at)) + '</bdi> ' + b('إعادة الإرسال') + '</div>';
    }
    return '<div class="lry-line">' + b('📱 أبلغ المريض') + '</div>';
  }

  /* ── القراءة ── */
  async function employee() {
    try {
      var e = (window.SyDentLock && window.SyDentLock.getCurrentEmployee) ? await window.SyDentLock.getCurrentEmployee() : null;
      return e && e.name ? String(e.name).slice(0, 80) : null;
    } catch (x) { return null; }
  }
  function audit(type, o) { if (typeof window.logAudit === 'function') { try { window.logAudit(type, o); } catch (e) {} } }
  function live(r) { return /^infinity$/i.test(String(r.expires_at || '')) || new Date(r.expires_at).getTime() > Date.now(); }
  /* رابطُ البوابة: النشطُ كما هو · منتهٍ ⇒ يُجدَّد على توكنه · لا رابط ⇒ جديد. الصفُّ الحيّ (revoked_at IS NULL) واحدٌ لكل مريض (M180) */
  async function portalRow(uid, pid, name) {
    var T = function () { return window.sb.from('patient_portals'); }, COLS = 'id, token, expires_at';
    var read = async function () {
      var r = await T().select(COLS).eq('owner_id', uid).eq('patient_id', pid).is('revoked_at', null).order('created_at', { ascending: false }).limit(1);
      if (r.error) throw r.error;
      return (r.data && r.data[0]) || null;
    };
    var row = await read();
    if (row && live(row)) return row;
    var exp = new Date(Date.now() + PORTAL_DAYS * 86400000).toISOString(), by = await employee();
    var w = row
      ? await T().update({ expires_at: exp, renewed_at: new Date().toISOString() }).eq('id', row.id).eq('owner_id', uid).is('revoked_at', null).select(COLS).single()
      : await T().insert({ owner_id: uid, patient_id: pid, created_by: by, expires_at: exp }).select(COLS).single();
    if (w.error && !row && String(w.error.code) === '23505') { row = await read(); if (row) return row; }   /* أنشأه جهازٌ آخر باللحظة نفسها (uq_patient_portals_live) */
    if (w.error) throw w.error;
    audit('patient.portal_link', { entityType: 'patient', entityId: pid, patientId: pid, patientName: name,
      description: (row ? 'تجديد' : 'إنشاء') + ' رابط بوابة المريض', newValue: { expires_at: exp } });
    if (cfg.onPortal) { try { cfg.onPortal(); } catch (e) {} }
    return w.data;
  }
  function portalUrl(token) {
    var base = (location.origin && /^https?:/.test(location.origin)) ? location.origin : 'https://sydent.app';
    return base + '/portal.html?t=' + token;
  }

  /* ── الفتح ── */
  async function open(id) {
    if (busy || !cfg || document.querySelector('.lry-dialog')) return;
    if (window.SyDentSub && window.SyDentSub.blockReadOnly && window.SyDentSub.blockReadOnly()) return;
    if (window.SyDentLock && window.SyDentLock.isDoctorAccountInactive && window.SyDentLock.isDoctorAccountInactive()) { toast('🔒 حسابك غير نشط — لا يمكن إرسال الرسائل'); return; }
    var lo = byId(id);
    if (!isReady(lo)) { toast('⚠️ حالة الطلب تغيّرت — حدّث الصفحة وأعد المحاولة'); return; }
    busy = true;
    try {
      var uid = cfg.uid(), pid = lo.patient_id, warns = [], hint = '', link = '';
      var got = await Promise.all([
        window.sb.from('patients').select('id, name, phone').eq('id', pid).eq('doctor_id', uid).maybeSingle(),
        window.sb.from('clinic_settings').select('*').eq('owner_id', uid).maybeSingle(),
        window.SyDentPlan ? Promise.resolve(window.SyDentPlan.load()).catch(function () {}) : null
      ]);
      if (got[0].error || !got[0].data) { toast('⚠️ تعذّرت قراءة بيانات المريض — حاول مجدداً'); return; }
      var pt = got[0].data, cs = got[1].data || {};
      var tpl = String(cs.whatsapp_lab_ready_template || '').trim() || LRY_DEFAULT_TPL;
      var pk = pickAppt(cfg.appts(lo), new Date()), appt = pk.appt;
      if (!window.labAiNormPhone(pt.phone)) warns.push('رقم المريض غير موجود أو غير صالح — صحّحه من بطاقته، أو انسخ النص وأرسله بنفسك.');
      if (appt) hint = 'للمريض موعد قادم، فالرسالة تذكّره به بدل رابط الحجز.';
      else if (tpl.indexOf('{portal_link}') !== -1) {
        if (window.SyDentPlan && window.SyDentPlan.can('booking') === false) warns.push('بوابة المريض غير متاحة بخطتك — الرسالة بلا رابط حجز.');
        else if (cs.portal_show_appts === false) warns.push('قسم المواعيد مطفأ ببوابة المريض، فالرسالة بلا رابط حجز — فعّله من الإعدادات.');
        else if (!cs.booking_enabled && !String(cs.clinic_phone || '').replace(/\D/g, '')) warns.push('الحجز الإلكتروني مطفأ ولا رقم للعيادة بالإعدادات، فلا طريقة للحجز من البوابة — الرسالة بلا رابط.');
        else {
          try {
            var row = await portalRow(uid, pid, pt.name);
            link = portalUrl(row.token);
            if (!/^infinity$/i.test(String(row.expires_at || '')) && new Date(row.expires_at).getTime() - Date.now() < 3 * 86400000) warns.push('رابط بوابة المريض ينتهي خلال أقل من 3 أيام — جدّده من بطاقته.');
            if (pk.stale) warns.push('للمريض موعد اليوم لم يُنهَ بعد — زر حجز موعد يظهر في بوابته بعد إنهائه.');
            hint = cs.booking_enabled ? 'الرابط يفتح بوابة المريض وفيها زر حجز موعد، ويصلك طلبه لتؤكّده.' : 'الحجز الإلكتروني مطفأ عندك، فالمريض يطلب الموعد من بوابته عبر واتساب.';
          } catch (e) { console.warn('lab ready portal:', e); warns.push('تعذّر تجهيز رابط البوابة — الرسالة بلا رابط حجز.'); }
        }
      }
      var group = groupOf(orders(), lo);
      show({ uid: uid, pt: pt, ids: group.map(function (o) { return o.id; }), hint: hint, warns: warns,
        text: buildText(tpl, { name: pt.name, clinicName: cs.clinic_name, clinicPhone: cs.clinic_phone, work: workText(group), step: stepText(lo), appt: appt, link: link }) });
    } catch (e) { console.warn('lab ready open:', e); toast('⚠️ تعذّر تجهيز الرسالة — حاول مجدداً'); }
    finally { busy = false; }
  }

  function show(d) {
    var ov = document.createElement('div');
    ov.className = 'modal-overlay sy-m open lry-dialog';
    ov.innerHTML =
      '<div class="modal-box">' +
        '<div class="modal-head"><h3>📦 إبلاغ المريض أن عمله جاهز</h3><button type="button" class="modal-close" data-lry-act="close" data-sy-close aria-label="إغلاق">✕</button></div>' +
        '<div class="modal-body">' +
          '<div class="wa-info-row"><span class="wa-info-label">المريض:</span> <strong data-i18n-skip>' + esc(d.pt.name || '—') + '</strong>' +
            '<span style="margin-inline-start:auto;"></span><span class="wa-info-label">الهاتف:</span> <strong><bdi>' + esc(d.pt.phone || '⚠️ غير متوفر') + '</bdi></strong></div>' +
          '<div class="wa-msg-sec"><div class="wa-msg-head"><label class="wa-sec-label" for="lryMsg">نص الرسالة</label><span id="lryCount" class="wa-count"></span></div>' +
            '<textarea id="lryMsg" class="wa-modal-message" dir="rtl"></textarea>' +
            '<div id="lryNote" class="wa-note" role="status" style="display:none;"></div>' +
            (d.hint ? '<div class="wa-hint">' + esc(d.hint) + '</div>' : '') +
            '<div class="wa-hint">راجع النص وعدّله قبل الإرسال — يُفتح في WhatsApp ولا يُرسل تلقائياً.</div>' +
          '</div>' +
        '</div>' +
        '<div class="modal-foot">' +
          '<button type="button" class="btn-cancel-m btn-sy-cancel" data-lry-act="close">إلغاء</button>' +
          '<button type="button" class="btn-cancel-m btn-sy-cancel" data-lry-act="copy">نسخ النص</button>' +
          '<button type="button" class="wa-send-btn" data-lry-act="send"><span>📱</span> <span>فتح WhatsApp</span></button>' +
        '</div>' +
      '</div>';
    document.body.appendChild(ov);
    if (window.SyModal) window.SyModal.scan();
    var ta = ov.querySelector('#lryMsg'), send = ov.querySelector('[data-lry-act="send"]'), note = ov.querySelector('#lryNote'), cnt = ov.querySelector('#lryCount');
    ta.value = d.text;
    var check = function () { cnt.textContent = ta.value.length + ' حرف'; return window.SyClinicMsg.guard(ta, send, note, d.warns, false); };
    ta.addEventListener('input', check); check();
    function close() {
      ov.remove();
      if (!document.querySelector('.modal-overlay.sy-m.open')) document.body.classList.remove('sy-modal-lock');
    }
    ov.addEventListener('click', function (e) {
      var b = e.target.closest ? e.target.closest('[data-lry-act]') : null; if (!b) return;
      if (b.getAttribute('data-lry-act') === 'close') { close(); return; }
      if (b.getAttribute('data-lry-act') === 'copy') { copy(ta); return; }
      var phone = window.labAiNormPhone(d.pt.phone);
      if (!phone) { toast('⚠️ رقم غير صالح — للأرقام غير السورية أضف رمز الدولة (مثال +90…)'); return; }
      var msg = String(ta.value || '').trim();
      if (!msg) { toast('⚠️ الرسالة فارغة'); return; }
      if (!check()) return;
      var once = false;
      window.SyDentWA.open('https://wa.me/' + phone + '?text=' + encodeURIComponent(msg), null, function () { if (once) return; once = true; toast('✅ تم فتح WhatsApp'); sent(d, msg, phone); });
      close();
    });
  }

  /* النسخُ لا يختم الطلب: لا نعلم أن النصَّ أُرسل */
  async function copy(ta) {
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) await navigator.clipboard.writeText(ta.value);
      else { ta.focus(); ta.select(); if (!document.execCommand('copy')) throw new Error('copy'); }
      toast('تم نسخ النص ✓');
    } catch (e) { toast('⚠️ تعذّر النسخ'); }
  }

  /* بعد أن فُتح واتساب: ختمُ الطلبات · المراسلات · السجل — فشلُ أيٍّ منها لا يعطّل غيرَه */
  function sent(d, msg, phone) { return Promise.all([stamp(d), log(d, msg, phone)]); }   /* معاً: الهاتفُ ينتقل لواتساب فلا ينتظر أحدُهما الآخر */
  async function stamp(d) {
    try {
      var u = await window.sb.from('lab_orders').update({ ready_notified_at: new Date().toISOString() })
        .in('id', d.ids).eq('doctor_id', d.uid).in('status', ['received', 'checked']).select('id, ready_notified_at');
      if (u.error) { console.warn('lab ready stamp:', u.error); toast('⚠️ فُتح واتساب، لكن لم يُسجَّل تبليغ المريض على الطلب'); }
      else {
        (u.data || []).forEach(function (r) { var o = byId(r.id); if (o) o.ready_notified_at = r.ready_notified_at; });
        cfg.render();
      }
    } catch (e) { console.warn('lab ready stamp:', e); }
  }
  async function log(d, msg, phone) {
    try {
      var ins = await window.sb.from('patient_messages').insert({ owner_id: d.uid, patient_id: d.pt.id, kind: 'lab_ready', channel: 'whatsapp_link',
        body: msg.slice(0, 6000), recipient_phone: String(phone).slice(0, 32), sent_by: await employee() })
        .select('id, kind, channel, body, recipient_phone, sent_by, created_at').single();
      if (ins.error) { console.warn('lab ready log:', ins.error); return; }
      audit('message.send', { entityType: 'patient_message', entityId: ins.data.id, patientId: d.pt.id, patientName: d.pt.name || '',
        description: 'رسالة واتساب للمريض — عمل المخبر جاهز: ' + (d.pt.name || ''), newValue: { kind: 'lab_ready' } });
      if (cfg.onMessage) cfg.onMessage(ins.data);
    } catch (e) { console.warn('lab ready log:', e); }
  }

  /* بعد «تم الاستلام من المخبر» */
  async function ask(id) {
    var lo = byId(id);
    if (!isReady(lo) || lo.ready_notified_at || !window.SyDialog) return;
    var batch = (window.SyLabFiles && window.SyLabFiles.siblings) ? window.SyLabFiles.siblings(orders(), id) : [id];
    if (batch.some(function (x) { var o = byId(x); return o && (o.status === 'sent' || o.status === 'redo' || o.status === 'draft'); })) return;
    var yes = await window.SyDialog.confirm({ title: 'العمل وصل من المخبر', message: 'هل تريد إبلاغ المريض عبر واتساب أن عمله جاهز؟', confirmText: 'تجهيز الرسالة', cancelText: 'لاحقاً' });
    if (yes) await open(id);
  }

  /* c: { uid(), orders(), appts(lo) [القادمةُ الحيّة بالترتيب، والمربوطُ بالطلب أولاً], render(), onPortal?(), onMessage?(row) } */
  function init(c) { cfg = c; }
  document.addEventListener('click', function (e) {
    var b = e.target && e.target.closest ? e.target.closest('[data-lry]') : null; if (!b) return;
    e.preventDefault(); open(b.getAttribute('data-lry'));
  });

  window.SyLabReady = { init: init, line: line, ask: ask, open: open, isReady: isReady, stepText: stepText, groupOf: groupOf, workText: workText,
    labReadyPick: labReadyPick, pickAppt: pickAppt, buildText: buildText, DEFAULT_TPL: LRY_DEFAULT_TPL };
})();
