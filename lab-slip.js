/* ════════════════════════════════════════════════════════════════════════
   SyDent — lab-slip.js · ورقةُ طلب المخبر المطبوعة (v528 · جولة المخابر، البند 4)
   ────────────────────────────────────────────────────────────────────────
   Open Dental «Lab Slip» (تُولَّد من نافذة طلب المخبر وتُطبع مع الطبعة) · Dentrix «Lab Rx».
   مصدرٌ واحد للسطحين (صفحة المخابر + مودال البطاقة — #676؛ المعرّفاتُ الحقلية نفسها،
   ومعرّفاتُ الوحدة ببادئة lsl-). تُبنى من **حقول المودال الحالية** فتُطبع قبل الحفظ وبعده،
   ومن طلبٍ محفوظ تُضاف أسنانُ دفعته ودوراتُ إعادته (M160).
   المحتوى: ترويسةُ العيادة (الاسم · الطبيب المعالج · رقم الترخيص إن سُمح بالروشتة · الهاتف) ·
   رقمُ الطلب · المريض (الاسم فقط — لا هاتف ولا تاريخ طبي: خصوصية) · المخبر · نوعُ العمل ·
   الأسنانُ على مخطط FDI · اللون · تاريخ الإرسال · «مطلوب قبل» · التعليمات · الإعادة وسببها ·
   توقيعا الطبيب واستلام المخبر. **بلا تكلفة** (ورقةٌ تُسلَّم مع العمل).
   الطباعة: جذرٌ مخصّص + body.lsl-printing و window.print() **متزامنةً داخل النقرة** (iOS Safari
   يحجب print() بعد await) — لذا بياناتُ العيادة تُجلب مسبقاً عند فتح المودال.
   ════════════════════════════════════════════════════════════════════════ */
(function () {
  'use strict';
  if (window.SyLabSlip) return;

  var clinic = null, loading = null;
  var UPPER = [18, 17, 16, 15, 14, 13, 12, 11, 21, 22, 23, 24, 25, 26, 27, 28];
  var LOWER = [48, 47, 46, 45, 44, 43, 42, 41, 31, 32, 33, 34, 35, 36, 37, 38];
  var UPPER_D = [55, 54, 53, 52, 51, 61, 62, 63, 64, 65];
  var LOWER_D = [85, 84, 83, 82, 81, 71, 72, 73, 74, 75];

  function esc(t) {
    return String(t == null ? '' : t).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function numDate(v) {
    if (!v) return '';
    if (window.SyDT && window.SyDT.numDate) return window.SyDT.numDate(v) || '';
    var m = /^(\d{4})-(\d{2})-(\d{2})/.exec(String(v)); return m ? (+m[3] + '/' + +m[2] + '/' + m[1]) : '';
  }
  /* «22، 23 24» ⇒ [22,23,24] — أرقامُ FDI الصالحة فقط، بلا تكرار، مرتّبة */
  function parseTeeth(v) {
    var out = [];
    String(v == null ? '' : v).split(/[^0-9]+/).forEach(function (x) {
      var n = parseInt(x, 10);
      var sup = (typeof window !== 'undefined' && window.SyTooth) && window.SyTooth.isSup(x);   /* ج2: السنُّ الزائد برمزه (يُسمّى بالورقة) */
      if (((n >= 11 && n <= 85 && n % 10 >= 1 && n % 10 <= 8) || sup) && out.indexOf(n) === -1) out.push(n);
    });
    return out.sort(function (a, b) { return a - b; });
  }
  /* أسنانُ دفعة الطلب المحفوظ: صفوفُ الإدراج الواحد تتشارك المريض والمخبر والعمل ولحظةَ الإنشاء */
  function batchTeeth(orders, id) {
    var lo = (orders || []).find(function (o) { return o.id === id; });
    if (!lo) return [];
    return parseTeeth((orders || []).filter(function (o) {
      return o.patient_id === lo.patient_id && o.lab_id === lo.lab_id && o.created_at === lo.created_at &&
             (o.treatment_key || o.work_type) === (lo.treatment_key || lo.work_type);
    }).map(function (o) { return o.tooth_num; }).join(','));
  }

  /* ج3-ب: موضعُ الجهاز المتحرك من جلسته (جلسةُ فكٍّ بلا رقم سن وأسنانُها بـunit_teeth — M204). مرآةُ dentAreaText بـpp-denture.js
     (يثبتها prove-denture): «الفك العلوي — كامل» · «الفك السفلي — الأسنان 34، 35». غيرُ جلسة الجهاز ⇒ null. */
  var FULL = { U: [11, 12, 13, 14, 15, 16, 17, 21, 22, 23, 24, 25, 26, 27], L: [31, 32, 33, 34, 35, 36, 37, 41, 42, 43, 44, 45, 46, 47] };
  function area(sess) {
    /* 23/12/2026 (طلب المالك): جلسةُ جسرٍ (أو حافظ مسافة) تحمل أسنانَ وحدتها «13,14,15» ⇒ الطلبُ وورقتُه بها كلِّها */
    if (sess && String(sess.tooth_num == null ? '' : sess.tooth_num).indexOf(',') !== -1) {
      var ut = String(sess.tooth_num).split(',').map(function (t) { return parseInt(t, 10); }).filter(function (t) { return t >= 11 && t <= 85; });
      return ut.length ? { text: (/^حافظ مسافة/.test(String(sess.description || '')) ? 'حافظ مسافة — الأسنان ' : 'جسر الأسنان ') + ut.join('، '), teeth: ut, unit: true } : null;
    }
    if (!sess || sess.tooth_num || (sess.arch !== 'U' && sess.arch !== 'L')) return null;
    /* M266: خدمةٌ على جسرٍ قائم (إلصاق · إصلاح…) — موضعُها أسنانُ الجسر (bridge_teeth)، لا «الفك» كله */
    if (sess.bridge_teeth) {
      var bt = String(sess.bridge_teeth).split(',').map(function (t) { return parseInt(t, 10); }).filter(function (t) { return t >= 11 && t <= 48; });
      if (bt.length >= 2) return { text: 'جسر الأسنان ' + bt.join('، '), teeth: bt };
      if (bt.length === 1) return { text: 'السن ' + bt[0], teeth: bt };   /* M291: خدمةٌ على تعويض سنٍّ واحد */
    }
    /* M281: خدمةٌ على موقع زرعة (تاج على زرعة…) — موضعُها سنُّها، من وصف جلستها بصيغته المغلقة «موقع الزرعة NN»
       (يكتبها pp-implant-svc.js وحده؛ الوصفُ محمَّل هنا أصلاً فلا عمودَ جديداً بالاستعلام) */
    var _is = /^موقع الزرعة ([1-4][1-8])$/.exec(String(sess.description || ''));
    if (_is && ((sess.arch === 'U') === (_is[1].charAt(0) === '1' || _is[1].charAt(0) === '2'))) return { text: 'موقع الزرعة ' + _is[1], teeth: [parseInt(_is[1], 10)] };
    /* ج4-أ (M208 · v733): خدمةُ جهازٍ قائم (تبطين · إصلاح…) — موضعُها فكُّ الجهاز، و«إضافة سن» أسنانُها المضافة (denture_add) بالصيغة نفسها.
       كانت الخدمةُ بلا موضع بجدول الطلبات وورقة المخبر (الفكُّ بالملاحظات فقط، ومن زرّ 🥽 بصفّ الجلسة لا شيء). */
    if (sess.denture_unit) {
      var jaw = sess.arch === 'U' ? 'الفك العلوي' : 'الفك السفلي';
      /* v745: خدمةُ الضمّة — سنُّها من وصف جلستها بالصيغة المغلقة نفسها التي يقرؤها dentSessClasp (اسمُ الفك + أسنانُه) */
      if (sess.treatment_key === 'denture-clasp') {
        var cm = String(sess.description || '').match(/^(الفك العلوي|الفك السفلي) — (?:ضمّة على السن (\d\d)|ضمّات على الأسنان (\d\d(?:، \d\d)+))$/);
        var ct = cm ? String(cm[2] || cm[3]).split('، ').map(function (t) { return parseInt(t, 10); }) : [];
        var qs = sess.arch === 'U' ? [1, 2] : [3, 4];
        if (cm && cm[1] === jaw && ct.every(function (t) { return qs.indexOf(Math.floor(t / 10)) !== -1 && t % 10 >= 1 && t % 10 <= 8; })) return { text: sess.description, teeth: ct };
      }
      var add = String(sess.denture_add || '').split(',').map(function (t) { return parseInt(t, 10); })
        .filter(function (t) { return t >= 11 && t <= 48; }).sort(function (a, b) { return a - b; });
      return add.length ? { text: jaw + ' — ' + (add.length === 1 ? 'السن ' : 'الأسنان ') + add.join('، '), teeth: add } : { text: jaw, teeth: [] };
    }
    if (!sess.unit_teeth) return null;
    var teeth = String(sess.unit_teeth).split(',').map(function (t) { return parseInt(t, 10); })
      .filter(function (t) { return t >= 11 && t <= 48; }).sort(function (a, b) { return a - b; });
    if (!teeth.length) return null;
    var arch = sess.arch === 'U' ? 'الفك العلوي' : 'الفك السفلي';
    var full = FULL[sess.arch].every(function (t) { return teeth.indexOf(t) !== -1; });
    return { text: arch + ' — ' + (full ? 'كامل' : (teeth.length === 1 ? 'السن ' : 'الأسنان ') + teeth.join('، ')), teeth: teeth };
  }
  /* جلساتُ الطلبات التي بلا رقم سن (صفحةُ المخابر لا تحمّل الجلسات) — ثانويٌّ لا يؤخّر الجدول؛ { session_id: {text, teeth} } */
  var areas = {}, areasAsked = {};
  function areaOf(lo) { return (lo && lo.session_id && !lo.tooth_num && areas[lo.session_id]) || null; }
  async function loadAreas(sb, uid, orders) {
    var ids = [];
    (orders || []).forEach(function (o) {
      if (o && o.session_id && !o.tooth_num && !areasAsked[o.session_id]) { areasAsked[o.session_id] = 1; ids.push(o.session_id); }
    });
    if (!ids.length || !sb || !uid) return false;
    var got = false;
    for (var i = 0; i < ids.length; i += 100) {
      try {
        var r = await sb.from('ledger_sessions').select('id, arch, unit_teeth, tooth_num, denture_unit, denture_add, treatment_key, description, bridge_teeth').eq('doctor_id', uid).in('id', ids.slice(i, i + 100));
        /* عمودُ M266 غائب ⇒ بدونه (مواضعُ الأجهزة باقية) */
        if (r.error && /bridge_teeth/.test(r.error.message || '')) r = await sb.from('ledger_sessions').select('id, arch, unit_teeth, tooth_num, denture_unit, denture_add, treatment_key, description').eq('doctor_id', uid).in('id', ids.slice(i, i + 100));
        /* عمودا M208 غائبان (قاعدةٌ قبل الترحيل) ⇒ يُعاد بالأعمدة القديمة: مواضعُ الأجهزة لا تضيع بذنب الخدمات */
        if (r.error && /denture_unit|denture_add/.test(r.error.message || '')) r = await sb.from('ledger_sessions').select('id, arch, unit_teeth, tooth_num').eq('doctor_id', uid).in('id', ids.slice(i, i + 100));
        if (r.error) { console.warn('lab slip areas:', r.error); continue; }   /* #240: لا بلعٌ صامت */
        (r.data || []).forEach(function (s) { var a = area(s); if (a) { areas[s.id] = a; got = true; } });
      } catch (e) { console.warn('lab slip areas:', e); }
    }
    return got;
  }

  /* حقلُ «رقم السن» بنافذة الطلب (بطاقة المريض · صفحة المخابر): طلبُ وحدةٍ (جسر) ⇒ مقفولٌ وتحته أسنانُها؛ وغيرُه كما كان */
  function fieldHint(ar) {
    var i = document.getElementById('labOrderTooth'), o = document.getElementById('labOrderToothName'), on = !!(ar && ar.unit);
    if (!i) return;
    if (i.getAttribute('data-ph0') === null) i.setAttribute('data-ph0', i.getAttribute('placeholder') || '');
    i.setAttribute('placeholder', on ? '—' : i.getAttribute('data-ph0'));
    if (on) { i.readOnly = true; i.setAttribute('data-unit', '1'); }
    else if (i.getAttribute('data-unit')) { i.readOnly = false; i.removeAttribute('data-unit'); }
    if (o && on) { o.textContent = ar.text; o.hidden = false; }
  }

  function chart(teeth) {
    var kids = teeth.some(function (t) { return t >= 51; });
    var rows = kids ? [UPPER_D, LOWER_D] : [UPPER, LOWER];
    var cell = function (n, i, len) {
      var on = teeth.indexOf(n) !== -1, mid = i === len / 2 - 1;
      return '<td class="lsl-t' + (on ? ' on' : '') + (mid ? ' mid' : '') + '">' + n + '</td>';
    };
    return '<table class="lsl-chart" aria-label="الأسنان"><tbody>' + rows.map(function (r) {
      return '<tr>' + r.map(function (n, i) { return cell(n, i, r.length); }).join('') + '</tr>';
    }).join('') + '</tbody></table>';
  }

  /* d: { clinic, providerName, orderNo, patientName, lab:{name,phone}, workType, material, teeth[], area, stage:{name,pos,total,all[]}, shade, sent, due, notes, redo:[] } */
  function build(d) {
    var c = d.clinic || {};
    var h = '<div class="lsl-page" dir="rtl">';
    h += '<div class="lsl-head"><div>';
    if (LOGO_RE.test(c.clinic_logo || '')) h += '<img class="lsl-logo" src="' + c.clinic_logo + '" alt="" style="display:block;max-height:56px;max-width:200px;margin-bottom:6px;">';
    h += '<div class="lsl-clinic">' + esc(c.clinic_name || 'العيادة') + '</div>';
    if (d.providerName) h += '<div class="lsl-dr">' + esc(d.providerName) + '</div>';
    if (c.license_no) h += '<div class="lsl-muted">رقم الترخيص: ' + esc(c.license_no) + '</div>';
    h += '</div><div class="lsl-headside">';
    if (c.clinic_phone) h += '<div>📞 <span dir="ltr">' + esc(c.clinic_phone) + '</span></div>';
    if (c.clinic_address) h += '<div>📍 ' + esc(c.clinic_address) + '</div>';   /* M261: المخبر يعرف أين يسلّم */
    h += '<div>' + esc(numDate(new Date())) + '</div></div></div>';
    h += '<div class="lsl-title">طلب مخبر' + (d.orderNo ? ' <span class="lsl-no">#' + esc(d.orderNo) + '</span>' : '') + '</div>';
    h += '<div class="lsl-boxes">';
    h += '<div class="lsl-box"><div class="lsl-k">المريض</div><div class="lsl-v">' + esc(d.patientName || '—') + '</div></div>';
    h += '<div class="lsl-box"><div class="lsl-k">المخبر</div><div class="lsl-v">' + esc((d.lab && d.lab.name) || '—') + '</div>'
      + ((d.lab && d.lab.phone) ? '<div class="lsl-muted" dir="ltr">' + esc(d.lab.phone) + '</div>' : '') + '</div>';
    h += '</div>';
    h += '<table class="lsl-grid"><tbody>';
    h += '<tr><th>نوع العمل</th><td colspan="3"><strong>' + esc(d.workType || '—') + '</strong></td></tr>';
    if (d.material) h += '<tr><th>المادة</th><td colspan="3"><strong>' + esc(d.material) + '</strong></td></tr>';   /* M256: من تعريف العلاج */
    h += '<tr><th>الأسنان</th><td colspan="3">' + (d.area ? esc(d.area) : (d.teeth && d.teeth.length ? esc(d.teeth.map(function (t) { return (typeof window !== 'undefined' && window.SyTooth) ? window.SyTooth.num(t) : t; }).join('، ')) : '—')) + '</td></tr>';
    /* ج3-ب: المرحلةُ المطلوبة من المخبر الآن + تسلسلُ المراحل (المخبر يعرف ما يُعيده لهذه الزيارة) */
    if (d.stage && d.stage.name) {
      h += '<tr><th>المرحلة المطلوبة</th><td colspan="3"><strong>' + esc(d.stage.name) + '</strong>'
        + (d.stage.total ? ' <span class="lsl-muted">(' + esc(d.stage.pos) + ' من ' + esc(d.stage.total) + ')</span>' : '')
        + ((d.stage.all && d.stage.all.length) ? '<div class="lsl-muted">' + d.stage.all.map(esc).join(' ← ') + '</div>' : '') + '</td></tr>';
    }
    h += '<tr><th>اللون</th><td>' + esc(d.shade || '—') + '</td><th>تاريخ الإرسال</th><td>' + esc(numDate(d.sent) || '—') + '</td></tr>';
    h += '<tr><th>مطلوب قبل</th><td colspan="3"' + (d.due ? ' class="lsl-due"' : '') + '>' + esc(numDate(d.due) || '—') + '</td></tr>';
    h += '</tbody></table>';
    var _fdi = (d.teeth || []).filter(function (t) { return t < 100; });   /* ج2: المخططُ لأسنان FDI؛ الزائدُ باسمه بالسطر أعلاه */
    if (_fdi.length) h += chart(_fdi);
    if (d.notes) h += '<div class="lsl-notes"><div class="lsl-k">تعليمات للمخبر</div><div class="lsl-pre">' + esc(d.notes) + '</div></div>';
    if (d.redo && d.redo.length) {
      var last = d.redo[d.redo.length - 1];
      h += '<div class="lsl-redo"><strong>إعادة' + (d.redo.length > 1 ? ' (المرة ' + d.redo.length + ')' : '') + '</strong>'
        + (last.reason ? ': ' + esc(last.reason) : '') + '</div>';
    }
    h += '<div class="lsl-sign"><div>توقيع الطبيب: ____________________</div><div>استلام المخبر: ____________________</div></div>';
    h += '</div>';
    return h;
  }

  /* شعار العيادة (M261) — مفتاحُ التخزين وشكلُه مفتاحُ بطاقة المريض نفسه (pp-clinical.js rxLogoKey): نسخةٌ واحدة بالمتصفح
     تخدم كل المطبوعات، ولا يُطلب الشعار إلا حين تتغيّر علامتُه. لا يمرّ إلى src إلا صورةٌ نقطية base64. */
  var LOGO_RE = /^data:image\/(png|jpeg|webp);base64,[A-Za-z0-9+\/]+=*$/;
  async function brandLogo(sb, uid, at) {
    if (!at) return '';
    var key = 'sydent.logo.' + uid;
    try { var j = JSON.parse(localStorage.getItem(key) || 'null'); if (j && j.at === at && LOGO_RE.test(j.data || '')) return j.data; } catch (e) {}
    try {
      var r = await sb.from('clinic_logos').select('data').eq('owner_id', uid).maybeSingle();
      var d = (r && !r.error && r.data) ? String(r.data.data || '') : '';
      if (!LOGO_RE.test(d)) return '';
      try { localStorage.setItem(key, JSON.stringify({ at: at, data: d })); } catch (e) {}
      return d;
    } catch (e) { return ''; }
  }

  function prefetch(sb, uid) {
    if (clinic || loading || !sb || !uid) return loading;
    loading = (async function () {
      try {
        var r = await sb.from('clinic_settings').select('clinic_name, clinic_phone, clinic_address, clinic_logo_at, license_no, license_no_on_rx').eq('owner_id', uid).maybeSingle();
        /* عمودُ M261 غائب (قاعدةٌ قبل الترحيل) ⇒ يُعاد بلا العنوان: الورقة لا تفقد اسم العيادة بذنبه */
        if (r && r.error && /clinic_address/.test(r.error.message || '')) r = await sb.from('clinic_settings').select('clinic_name, clinic_phone, license_no, license_no_on_rx').eq('owner_id', uid).maybeSingle();
        if (r && r.error) { console.warn('lab slip clinic:', r.error); return; }
        var s = (r && r.data) || {};
        /* رقمُ الترخيص يتبع إعداد الروشتة نفسه (M115): '=== false' وحدها تُخفيه */
        clinic = { clinic_name: s.clinic_name || '', clinic_phone: s.clinic_phone || '', clinic_address: s.clinic_address || '', license_no: (s.license_no_on_rx !== false) ? (s.license_no || '') : '',
                   clinic_logo: await brandLogo(sb, uid, s.clinic_logo_at ? String(s.clinic_logo_at) : '') };
      } catch (e) { console.warn('lab slip clinic:', e); }
      finally { loading = null; }
    })();
    return loading;
  }

  function val(id) { var el = document.getElementById(id); return el ? String(el.value || '').trim() : ''; }
  function selText(id) {
    var el = document.getElementById(id);
    if (!el || !el.value || !el.options || el.selectedIndex < 0) return '';
    return String(el.options[el.selectedIndex].text || '').replace(/\s*\((?:معطل|غير نشط)\)\s*$/, '').trim();
  }

  /* من حقول المودال. p: { patientName, providerName, lab, teeth, orderId, orders, redo, area:{text,teeth}, stage } */
  function fromForm(p) {
    p = p || {};
    var work = selText('labOrderWorkType');
    /* دفعةٌ محفوظة (أكثر من سن) ⇒ أسنانُها كلها؛ وإلا حقلُ السن الحالي (قد يكون عُدِّل قبل الطباعة) */
    var bt = (p.orderId && p.orders) ? batchTeeth(p.orders, p.orderId) : [];
    var teeth = bt.length > 1 ? bt : parseTeeth(p.teeth != null ? p.teeth : val('labOrderTooth'));
    /* ج3-ب: طلبُ الجهاز المتحرك بلا رقم سن ⇒ موضعُه وأسنانُه من جلسته (المخطّط يظلّلها) */
    var ar = (!teeth.length && p.area && p.area.text) ? p.area : null;
    if (ar) teeth = (ar.teeth || []).slice();
    return {
      clinic: clinic || {}, providerName: p.providerName || selText('labOrderProvider'),
      orderNo: p.orderId ? String(p.orderId).replace(/-/g, '').slice(0, 8).toUpperCase() : '',
      patientName: p.patientName || '', lab: p.lab || null, workType: work, material: materialOf(val('labOrderWorkType')),
      teeth: teeth, area: ar ? ar.text : '', stage: p.stage || null,
      shade: val('labOrderShade'), sent: val('labOrderDateSent'), due: val('labOrderDateDue'),
      notes: val('labOrderNotes'), redo: p.redo || []
    };
  }
  /* M256: مادةُ العلاج المختار من قائمة العلاجات المحمَّلة بالصفحة (TREATMENTS — مخابر وبطاقة المريض)؛ «أخرى» بلا مادة */
  function materialOf(key) {
    try {
      var L = (typeof window !== 'undefined' && window.TREATMENTS) || [];
      for (var i = 0; i < L.length; i++) if (L[i] && L[i].id === key) return (window.SyMaterial && window.SyMaterial.label(L[i].material)) || '';
    } catch (e) {}
    return '';
  }
  function check(d) {
    if (!d.patientName) return 'اختر المريض أولاً';
    if (!d.workType) return 'اختر نوع العمل أولاً';
    return '';
  }

  /* يُستدعى مباشرةً من النقرة — لا await قبل window.print() (iOS) */
  function print(d) {
    var err = check(d);
    if (err) { if (typeof showToast === 'function') showToast('⚠️ ' + err); return false; }
    var root = document.getElementById('lslPrintRoot');
    if (!root) { root = document.createElement('div'); root.id = 'lslPrintRoot'; document.body.appendChild(root); }
    root.innerHTML = build(d);
    document.body.classList.add('lsl-printing');
    var cleanup = function () { document.body.classList.remove('lsl-printing'); window.removeEventListener('afterprint', cleanup); };
    window.addEventListener('afterprint', cleanup);
    window.print();
    setTimeout(cleanup, 60000);
    return true;
  }

  window.SyLabSlip = { build: build, parseTeeth: parseTeeth, batchTeeth: batchTeeth, prefetch: prefetch, fromForm: fromForm, check: check, print: print,
    area: area, areaOf: areaOf, loadAreas: loadAreas, fieldHint: fieldHint,
    _setClinic: function (c) { clinic = c; } };
})();
