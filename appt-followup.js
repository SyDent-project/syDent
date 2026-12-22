/* appt-followup.js — ج2-ب-2 (طلب المالك، خطة ج1–ج3 المعتمدة 17/11/2026)
   زيارةٌ انتهت («خرج» أو «مكتمل») بلا أي علاجٍ مربوطٍ بموعدها، ومريضُها له علاجٌ «قيد الإنجاز» ⇒ سؤالٌ واحد:
   هل كانت هذه الزيارة متابعةً له؟ «نعم» = جلسةُ متابعة منجزة بيوم الموعد وطبيبه (session_followup_add — M210، بلا مال)،
   مربوطةٌ بالموعد نفسه (فلا يُسأل عنه مرةً ثانية). «لا» = لا شيء.
   مستقلٌّ عن الصفحة: يأخذ معرّفَ الموعد ويقرأ ما يحتاجه بنفسه، فالخطّافُ بكل صفحة سطرٌ واحد بعد نجاح الختم/الحفظ:
     صفحةُ المواعيد («خرج» · حفظُ «مكتمل») · لوحةُ التحكم («خرج») · بطاقةُ المريض («خرج» · حفظُ «مكتمل»).
   لا يسأل أبداً: قراءةٌ فقط (اشتراك) · حسابٌ غير نشط · موعدٌ مخطّط بلا تاريخ أو بيومٍ لم يأتِ · موعدٌ له أيُّ جلسةٍ مربوطة ·
   علاجٌ بدأ بيوم الموعد نفسه (20/12/2026 — بدأ بهذه الزيارة، ما لم يكن موعدُها مرحلةَ مخبره) ·
   علاجٌ سُجّلت له متابعةٌ بيوم الموعد نفسه · سؤالٌ طُرح لهذا الموعد بهذه الصفحة. فشلُ أي قراءةٍ ⇒ صمت (لا يعيق الختم).
   ج2-ج (مراحل المخبر M206): عملُ مخبرٍ مربوطٌ بجلسة وموعدُ إحدى مراحله (أو موعدُ طلبٍ برحلةٍ واحدة) هو هذا الموعد ⇒ تلك الجلسةُ
   تُقترح أولاً — ولو لم تكن «قيد الإنجاز» بعد (ما لم يكتمل علاجها) — وخطوةُ المتابعة اسمُ المرحلة («تجربة الأسنان» · «تسليم»).
   طلبٌ ملغى أو مسودّة لا يُحتسب. زيارةُ آخر مرحلة ⇒ سؤالٌ ثانٍ «اكتمل العلاج؟» (قرارُ المالك 18/11/2026).
   ينشر 'sy:followup-added' ({ session, baseId, apptId }) لتحدّث بطاقةُ المريض جدولها.
   M241: علاجٌ «توقّف» لا يُقترح (ولا لمرحلة مخبره) · «اكتمل العلاج» يقول إن الزيارةَ المخطّطة تُلغى (القاعدةُ تلغيها بالنداء نفسه) ·
   offerStop: قلعٌ أُنجز بإكمال موعدٍ لسنٍّ عليه علاجٌ قيد الإنجاز ⇒ سؤالُ «توقّف العلاج» بسبب «قُلع السن». */
/* ═══ SyFuSteps (M292 · 22/12/2026 · طلبُ المالك: «يجب ان يستطيع الطبيب يضيف او يعدل او يحذف») — قوائمُ خطوات المتابعة المعدَّلة ═══
   clinic_settings.followup_steps = { t: {مفتاحُ علاج: [خطوة]}, c: {تصنيف: [خطوة]}, a: {اسمٌ معدَّل: الاسمُ الأصلي} } · NULL = القوائمُ الجاهزة.
   خطوة = { n: الاسم، f: نهائية؟، k: الاسمُ الأصلي (للجاهزة المعدَّلة الاسم وحدها) }.
   الأولوية: قائمةُ العلاج ← قائمةُ تصنيفه ← الجاهزة (FU_STEPS بـpp-followup.js). هويّةُ الخطوة الجاهزة = اسمُها الأصلي: ما يقرأ النصَّ
   (ملفُّ الزرع · اقتراحُ التاج · «اكتمل العلاج») يمرّ بـcanon فيبقى الربطُ بعد تغيير الاسم، وللزيارات القديمة المسجّلة بأي اسمٍ سابق.
   هنا لأن الصفحات الثلاث (البطاقة · المواعيد · اللوحة) تحمّل هذا الملف. */
(function () {
  'use strict';
  if (window.SyFuSteps) return;
  var MAX = 24, MAX_NAME = 40, SEP = /\s*·\s*/, BAD = /[·،,+]/;
  var doc = null, owner = null, inflight = null;
  function has(o, k) { return !!o && Object.prototype.hasOwnProperty.call(o, k); }
  function clean(v) { return String(v == null ? '' : v).replace(/\s+/g, ' ').trim(); }
  /* قائمةٌ من القاعدة ⇒ شكلٌ آمن (null = ليست قائمة) — [] قائمةٌ فارغة اختارها الطبيب */
  function list(a) {
    if (!Array.isArray(a)) return null;
    var out = [], seen = Object.create(null);
    a.forEach(function (x) {
      var n = (x && typeof x.n === 'string') ? clean(x.n) : '';
      if (!n || n.length > MAX_NAME || BAD.test(n) || seen[n] || out.length >= MAX) return;
      seen[n] = 1;
      var it = { n: n, f: x.f === true }; if (typeof x.k === 'string' && clean(x.k) && clean(x.k) !== n) it.k = clean(x.k);
      out.push(it);
    });
    return out;
  }
  function custom(key, cat) {
    if (!doc) return null;
    if (key && has(doc.t, key)) return list(doc.t[key]);
    if (cat && has(doc.c, cat)) return list(doc.c[cat]);
    return null;
  }
  /* 't' قائمةُ العلاج · 'c' قائمةُ التصنيف · '' الجاهزة */
  function scopeOf(key, cat) { return !doc ? '' : (key && has(doc.t, key)) ? 't' : (cat && has(doc.c, cat)) ? 'c' : ''; }
  function canon(step) {
    return clean(step).split(SEP).map(function (p) { return (doc && has(doc.a, p) && typeof doc.a[p] === 'string') ? doc.a[p] : p; }).join(' · ');
  }
  function set(uid, raw) {
    var before = JSON.stringify(doc);
    doc = (raw && typeof raw === 'object' && !Array.isArray(raw)) ? { t: raw.t || {}, c: raw.c || {}, a: raw.a || {} } : null;
    owner = uid || owner;
    if (JSON.stringify(doc) !== before) { try { window.dispatchEvent(new CustomEvent('sy:fu-steps')); } catch (e) {} }
    return doc;
  }
  /* القراءةُ لا تُفشل شيئاً: خطأٌ (أو قاعدةٌ قبل M292) ⇒ يبقى آخرُ معروف وإلا الجاهزة. force: قراءةٌ جديدة (جهازٌ آخر عدّل القائمة) */
  function load(uid, force) {
    if (!uid || !window.sb) return Promise.resolve(doc);
    if (owner === uid && !force) return Promise.resolve(doc);
    if (inflight) return inflight;
    inflight = (async function () {
      try {
        var r = await window.sb.from('clinic_settings').select('followup_steps').eq('owner_id', uid).maybeSingle();
        if (r && !r.error) set(uid, r.data ? r.data.followup_steps : null);
      } catch (e) { console.warn('SyFuSteps.load:', e); }
      inflight = null;
      return doc;
    })();
    return inflight;
  }
  window.SyFuSteps = { MAX: MAX, MAX_NAME: MAX_NAME, BAD: BAD, clean: clean, custom: custom, scopeOf: scopeOf, canon: canon, load: load, set: set, get: function () { return doc; } };
})();

(function () {
  'use strict';
  if (window.SyApptFu) return;

  var asked = {};
  var QUAD = { UR: 'الربع العلوي الأيمن', UL: 'الربع العلوي الأيسر', LL: 'الربع السفلي الأيسر', LR: 'الربع السفلي الأيمن' };
  var ARCH = { U: 'الفك العلوي', L: 'الفك السفلي' };

  function ymd(d) { return d.getFullYear() + '-' + ('0' + (d.getMonth() + 1)).slice(-2) + '-' + ('0' + d.getDate()).slice(-2); }
  function today() { return (typeof window.toDay === 'function') ? window.toDay() : ymd(new Date()); }
  function dmy(s) { var p = String(s || '').slice(0, 10).split('-'); return p.length === 3 ? p[2] + '/' + p[1] + '/' + p[0] : ''; }
  function where(s) {
    if (!s) return '';
    if (s.tooth_num) return ((typeof window !== 'undefined' && window.SyTooth) ? window.SyTooth.chip(s.tooth_num) : 'سن ' + s.tooth_num);
    var st = (typeof window !== 'undefined' && window.SyTooth && window.SyTooth.site) ? window.SyTooth.site(s) : '';   /* M281: خدمةُ موقع زرعة — موضعُها السنُّ لا الفك */
    if (st) return st;
    if (s.quadrant && QUAD[s.quadrant]) return QUAD[s.quadrant];
    if (s.arch && ARCH[s.arch]) return ARCH[s.arch];
    return '';
  }
  function label(s) { var w = where(s); return String(s.type || 'علاج') + (w ? ' — ' + w : ''); }
  function toast(m) { if (typeof window.showToast === 'function') window.showToast(m); }
  /* إشعارُ الختم/الإكمال ما زال ظاهراً أسفل الشاشة — على الهاتف يقع فوق زرَّي الحوار؛ يُطوى ليبقى الحوارُ مقروءاً كلَّه (نمطُ pp-consent.js) */
  function foldToast() { try { var t = document.getElementById('syToast'); if (t && t.classList) t.classList.remove('show'); } catch (e) {} }
  function blocked() {
    if (window.SyDentSub && typeof window.SyDentSub.isReadOnly === 'function' && window.SyDentSub.isReadOnly()) return true;
    if (window.SyDentLock && window.SyDentLock.isDoctorAccountInactive && window.SyDentLock.isDoctorAccountInactive()) return true;
    return false;
  }

  /* العلاجاتُ التي يمكن أن تكون هذه الزيارةُ متابعتَها — أو null إن لم يكن هناك ما يُسأل عنه */
  async function candidates(apptId) {
    var sb = window.sb;
    if (!sb || !apptId) return null;
    var ra = await sb.from('appointments').select('id, doctor_id, patient_id, date, provider_id, is_planned').eq('id', apptId).maybeSingle();
    var a = ra && !ra.error ? ra.data : null;
    if (!a || !a.patient_id || a.is_planned === true || !a.date) return null;
    var day = String(a.date).slice(0, 10);
    if (day > today()) return null;
    var rl = await sb.from('ledger_sessions').select('id').eq('doctor_id', a.doctor_id).eq('appointment_id', apptId).limit(1);
    if (!rl || rl.error || (rl.data || []).length) return null;
    /* ج2-ج: مرحلةُ مخبر هذا الموعد (M206) — عملُ مخبرٍ مربوطٌ بجلسة (session_id) وموعدُ إحدى مراحله هو هذا الموعد
       (أو موعدُ طلبٍ برحلةٍ واحدة) ⇒ الزيارةُ زيارةُ ذلك العلاج: يُقترح أولاً، وخطوتُه اسمُ المرحلة. فشلُ القراءة ⇒ بلا اقتراح (لا صمتٌ كلّي). */
    var lab = {};
    var rlo = await sb.from('lab_orders').select('id, session_id, appointment_id, stages, stage_idx, status, work_type')
      .eq('doctor_id', a.doctor_id).eq('patient_id', a.patient_id).not('session_id', 'is', null);
    ((rlo && !rlo.error && rlo.data) || []).forEach(function (o) {
      if (!o || !o.session_id || o.status === 'cancelled' || o.status === 'draft' || lab[o.session_id]) return;
      var st = Array.isArray(o.stages) ? o.stages : null, step = null, last = false;
      if (st && st.length) {
        for (var i = 0; i < st.length; i++) if (st[i] && st[i].appt === apptId) { step = st[i].n; last = i === st.length - 1; break; }
        if (!step && o.appointment_id === apptId && st[o.stage_idx || 0]) { step = st[o.stage_idx || 0].n; last = (o.stage_idx || 0) === st.length - 1; }
      } else if (o.appointment_id === apptId) { step = 'تسليم'; last = true; }
      if (step) lab[o.session_id] = { step: String(step).replace(/\s+/g, ' ').trim().slice(0, 40), work: String(o.work_type || ''), last: last };
    });
    var labIds = Object.keys(lab);
    var rb = await sb.from('ledger_sessions').select('id, type, tooth_num, quadrant, arch, implant_site, date, provider_id, status, parent_id, followup_state')
      .eq('doctor_id', a.doctor_id).eq('patient_id', a.patient_id).eq('followup_state', 'open').is('parent_id', null).eq('status', 'completed');
    if (!rb || rb.error) return null;
    var rows = rb.data || [];
    if (labIds.length) {
      var rlb = await sb.from('ledger_sessions').select('id, type, tooth_num, quadrant, arch, implant_site, date, provider_id, status, parent_id, followup_state')
        .eq('doctor_id', a.doctor_id).eq('patient_id', a.patient_id).in('id', labIds);
      if (rlb && !rlb.error) rows = (rlb.data || []).concat(rows);
    }
    var seen = {}, bases = [];
    rows.forEach(function (b) {
      if (!b || !b.id || seen[b.id] || b.parent_id || b.status !== 'completed' || (b.date && String(b.date).slice(0, 10) > day)) return;
      var L = lab[b.id];
      if (b.followup_state === 'stopped') return;   /* M241: علاجٌ توقّف لا يُسأل عنه — يُعاد فتحُه من ملف المريض */
      /* 20/12/2026 (بلاغ المالك): علاجٌ بدأ بيوم الموعد نفسه بدأ بهذه الزيارة — لا تكون متابعتَه. علاجُ المخطّط لا يُربط بالموعد
         (pp-dental يحفظ appointment_id = null) فلا يُسكت السؤالَ وحده: تاجٌ سُجّل ثم «خرج» كان يُسأل عنه. مرحلةُ المخبر يحكمها موعدُها. */
      if (!L && b.date && String(b.date).slice(0, 10) === day) return;
      if (L ? b.followup_state === 'closed' : b.followup_state !== 'open') return;   /* علاجُ المرحلة: ما لم يكتمل · غيرُه: قيد الإنجاز وحده */
      seen[b.id] = 1;
      bases.push(L ? Object.assign({}, b, { _fuStep: L.step, _fuWork: L.work, _fuLast: L.last }) : b);
    });
    if (!bases.length) return null;
    var rk = await sb.from('ledger_sessions').select('parent_id').eq('doctor_id', a.doctor_id).eq('patient_id', a.patient_id).eq('date', day)
      .in('parent_id', bases.map(function (b) { return b.id; }));
    if (!rk || rk.error) return null;
    var done = {}; (rk.data || []).forEach(function (k) { if (k && k.parent_id) done[k.parent_id] = 1; });
    bases = bases.filter(function (b) { return !done[b.id]; });
    if (!bases.length) return null;
    bases.sort(function (x, y) { return (x._fuStep ? 0 : 1) - (y._fuStep ? 0 : 1) || String(y.date || '').localeCompare(String(x.date || '')); });   /* علاجُ مرحلة المخبر أولاً */
    return { appt: a, day: day, bases: bases };
  }

  async function ask(c) {
    foldToast();
    if (c.bases.length === 1) {
      var b0 = c.bases[0];
      var ok = await window.SyDialog.confirm({
        title: 'زيارة متابعة؟',
        message: (b0._fuStep ? 'مرحلة المخبر «' + b0._fuStep + '» لعلاج «' + label(b0) + '».' : 'للمريض علاجٌ قيد الإنجاز: «' + label(b0) + '».')
          + '\nهل كانت هذه الزيارة متابعةً له؟ تُسجَّل جلسةَ متابعة بلا تكلفة.',
        confirmText: '🔁 سجّلها متابعة', cancelText: 'لا', danger: false
      });
      return ok ? c.bases[0] : null;
    }
    if (typeof window.SyDialog.choose !== 'function') return null;
    var i = await window.SyDialog.choose({
      title: 'زيارة متابعة؟',
      message: 'للمريض أكثر من علاجٍ قيد الإنجاز — هل كانت هذه الزيارة متابعةً لأحدها؟ تُسجَّل جلسةَ متابعة بلا تكلفة.',
      choices: c.bases.map(function (b) { return { label: String(b.type || 'علاج'), sub: [b._fuStep ? 'مرحلة المخبر: ' + b._fuStep : '', where(b), b.date ? 'منذ ' + dmy(b.date) : ''].filter(Boolean).join(' · ') }; }),
      cancelText: 'ليست متابعة'
    });
    return (typeof i === 'number' && c.bases[i]) ? c.bases[i] : null;
  }

  /* قرارُ المالك (18/11/2026): زيارةُ آخر مرحلة مخبر («تسليم» — أو طلبٌ برحلةٍ واحدة) ⇒ سؤالٌ ثانٍ «اكتمل العلاج؟»؛
     «لا» تُبقيه «قيد الإنجاز» (تعديلاتٌ بعد التسليم تبقى تُسأل عنها). */
  /* M241: سطرُ الزيارة المخطّطة التي يلغيها إنهاءُ العلاج — نصُّ fuDropNote بـpp-followup.js حرفياً */
  function dropNote(kids) {
    if (!kids || !kids.length) return '';
    return kids.length === 1
      ? 'زيارته المخطّطة (' + dmy(kids[0].date) + ') تُلغى، وموعدها يبقى في المواعيد.'
      : 'زياراته المخطّطة (' + kids.length + ') تُلغى، ومواعيدها تبقى في المواعيد.';
  }
  async function plannedOf(doctorId, baseId) {
    try {
      var r = await window.sb.from('ledger_sessions').select('id, date').eq('doctor_id', doctorId).eq('parent_id', baseId).eq('status', 'planned').limit(50);   /* زياراتُ علاجٍ واحد المخطّطة — حفنة */
      return (r && !r.error && r.data) ? r.data : [];
    } catch (e) { return []; }
  }
  async function askClose(base, c) {
    if (!base._fuLast) return false;
    var note = dropNote(c && c.appt ? await plannedOf(c.appt.doctor_id, base.id) : []);
    return !!(await window.SyDialog.confirm({
      title: 'اكتمل العلاج؟',
      message: 'هذه آخر مرحلة مخبر («' + base._fuStep + '») لعلاج «' + label(base) + '».\nهل اكتمل العلاج؟' + (note ? '\n' + note : ''),
      confirmText: '✅ اكتمل العلاج', cancelText: 'لا، ما زال قيد الإنجاز', danger: false
    }));
  }

  async function record(c, base, close) {
    var sb = window.sb;
    var step = base._fuStep || null;   /* ج2-ج: خطوةُ الزيارة = اسمُ مرحلة المخبر */
    close = !!close;
    var res = await sb.rpc('session_followup_add', { p_parent: base.id, p_date: c.day, p_provider: c.appt.provider_id || null, p_step: step, p_notes: null, p_close: close });
    if (res && res.error && /followup_provider_invalid/.test(res.error.message || '')) {   /* طبيبُ موعدٍ لم يعد من أطباء العيادة ⇒ طبيبُ العلاج */
      res = await sb.rpc('session_followup_add', { p_parent: base.id, p_date: c.day, p_provider: null, p_step: step, p_notes: null, p_close: close });
    }
    if (!res || res.error || !res.data || !res.data.session) {
      console.warn('appt follow-up failed:', res && res.error);
      toast('⚠️ تعذّر تسجيل جلسة المتابعة — سجّلها من ملف المريض («＋ متابعة»)');
      return null;
    }
    var kid = res.data.session;
    var rl = await sb.from('ledger_sessions').update({ appointment_id: c.appt.id }).eq('id', kid.id).eq('doctor_id', c.appt.doctor_id);
    if (rl && !rl.error) kid.appointment_id = c.appt.id; else console.warn('appt follow-up link failed:', rl && rl.error);
    if (window.logAudit) {
      try {
        window.logAudit('session.create', {
          entityId: kid.id, patientId: c.appt.patient_id, patientName: '',
          description: 'جلسة متابعة من موعد: ' + label(base) + (step ? ' — ' + step : '') + ' (' + c.day + ')' + (close ? ' (اكتمل العلاج)' : ''),
          newValue: { type: kid.type, date: kid.date, parent_id: base.id, appointment_id: c.appt.id, step: step, closed: close }
        });
      } catch (e) { console.warn('appt follow-up audit:', e); }
    }
    toast(close ? '✅ سُجّلت جلسة متابعة لـ «' + label(base) + '» واكتمل العلاج' : '✅ سُجّلت جلسة متابعة لـ «' + label(base) + '»');
    try { window.dispatchEvent(new CustomEvent('sy:followup-added', { detail: { session: kid, baseId: base.id, apptId: c.appt.id, state: res.data.state || (close ? 'closed' : 'open') } })); } catch (e) {}
    return { session: kid, base: base };
  }

  /* الواجهة: SyApptFu.offer(apptId) → Promise<{session, base} | null> — لا يرمي أبداً */
  async function offer(apptId) {
    try {
      if (!apptId || asked[apptId] || blocked() || !window.SyDialog) return null;
      asked[apptId] = 1;
      var c = await candidates(apptId);
      if (!c) return null;
      var base = await ask(c);
      if (!base) return null;
      var close = await askClose(base, c);
      var out = await record(c, base, close);
      /* 18/12/2026 (طلب المالك): زيارةُ متابعةٍ لعلاجٍ بلا مرحلة مخبر تُسأل «اكتمل العلاج؟» — مرحلةُ المخبر يحكمها موضعُها (آخرُها سُئلت أعلاه) */
      if (out && !base._fuStep) await closeAfter(base.id, { doctorId: c.appt.doctor_id, patientId: c.appt.patient_id, ask: true });
      return out;
    } catch (e) {
      console.warn('SyApptFu.offer:', e);
      return null;
    }
  }

  /* M241: قلعٌ أُنجز (إكمالُ الموعد) لسنٍّ عليه علاجٌ «قيد الإنجاز» ⇒ سؤالٌ واحد لكل علاج: يُسجَّل «توقّف العلاج» بسبب «قُلع السن»؟
     القرارُ للطبيب (لا إيقافَ صامت). teeth: أرقامُ الأسنان المقلوعة · exceptIds: جلساتُ القلع نفسها. يُعيد عددَ ما أُوقف — لا يرمي أبداً. */
  var STOP_EXTRACTED = 'قُلع السن';
  async function offerStop(doctorId, patientId, teeth, exceptIds) {
    try {
      var sb = window.sb, list = (teeth || []).map(function (t) { return String(t == null ? '' : t); }).filter(Boolean);
      if (!sb || !doctorId || !patientId || !list.length || blocked() || !window.SyDialog) return 0;
      var rb = await sb.from('ledger_sessions').select('id, type, tooth_num, quadrant, arch, implant_site, date, status, parent_id, followup_state')
        .eq('doctor_id', doctorId).eq('patient_id', patientId).eq('followup_state', 'open').is('parent_id', null).eq('status', 'completed').in('tooth_num', list);
      if (!rb || rb.error) return 0;
      var skip = {}; (exceptIds || []).forEach(function (i) { skip[i] = 1; });
      var bases = (rb.data || []).filter(function (b) { return b && b.id && !skip[b.id] && !b.parent_id && b.followup_state === 'open'; }), n = 0;
      for (var i = 0; i < bases.length; i++) {
        var b = bases[i], note = dropNote(await plannedOf(doctorId, b.id));
        foldToast();
        if (!await window.SyDialog.confirm({
          title: 'علاج قيد الإنجاز على السن المقلوع',
          message: 'للسن المقلوع علاجٌ قيد الإنجاز: «' + label(b) + '».\nهل يُسجَّل «توقّف العلاج» بسبب «' + STOP_EXTRACTED + '»؟' + (note ? '\n' + note : ''),
          confirmText: '⏹ توقّف العلاج', cancelText: 'يبقى قيد الإنجاز', danger: false
        })) continue;
        var res = await sb.rpc('session_followup_set_state', { p_session: b.id, p_state: 'stopped', p_reason: STOP_EXTRACTED });
        if (!res || res.error || !res.data) {
          console.warn('appt follow-up stop failed:', res && res.error);
          toast('⚠️ تعذّر تسجيل توقّف العلاج — سجّله من ملف المريض');
          continue;
        }
        n++;
        if (window.logAudit) {
          try {
            window.logAudit('session.edit', {
              entityId: b.id, patientId: patientId, patientName: '',
              description: 'توقّف العلاج: ' + label(b) + ' — السبب: ' + STOP_EXTRACTED,
              newValue: { followup_state: 'stopped', followup_reason: STOP_EXTRACTED }
            });
          } catch (e) { console.warn('appt follow-up stop audit:', e); }
        }
        toast('⏹ سُجّل توقّف العلاج');
      }
      return n;
    } catch (e) {
      console.warn('SyApptFu.offerStop:', e);
      return 0;
    }
  }

  /* ── 18/12/2026 (طلب المالك) — اسمُ زيارة المتابعة بخطوتها · «اكتمل العلاج؟» عند إكمال موعدها ─────────────
     (١) الاسم: زيارةُ المتابعة نوعُها بالقاعدة «متابعة — <العلاج>» (M213) وخطوتُها بوصفها — كلُّ سطحٍ كان يعرض النوعَ وحده
         فلا يُعرف ما الزيارة. name(s) = «متابعة: <الخطوة> — <العلاج>» · بلا خطوة «زيارة متابعة — <العلاج>» · غيرُها نوعُها.
     (٢) الإغلاق: closeAfter(baseId, opts) بعد إكمال زيارة متابعة. علاجٌ «قيد الإنجاز» وحده (المكتملُ/المتوقّف لا يُمسّ).
         يسأل قبل الإغلاق حين: opts.ask (مساراتٌ بلا اختيارٍ سابق) · أو زياراتٌ مخطّطة باقية (الإغلاقُ يلغيها — M241؛ قرارُ المالك
         «تسألني قبل») · أو طلبُ مخبرٍ للعلاج لم يُسلَّم (تنبيه + «اكتمل + تم التركيب» من السؤال نفسه — قرارُ المالك).
         «لا» = يبقى «قيد الإنجاز» بلا أي كتابة. الكتابة: lab_order_set_status (M207) ثم session_followup_set_state 'closed' (M241). */
  var FU_PREFIX = 'متابعة — ';
  var LAB_OPEN = ['sent', 'received', 'checked', 'redo'];
  var LAB_AR = { sent: 'تم التسليم للمخبر', received: 'تم الاستلام من المخبر', checked: 'تم الفحص', redo: 'إعادة' };   /* مرآةُ LAB_STATUSES (pp-core.js) */
  function isChild(s) { return !!(s && s.parent_id); }
  function baseTypeOf(s) { var t = String((s && s.type) || '').trim(); return t.indexOf(FU_PREFIX) === 0 ? t.slice(FU_PREFIX.length).trim() : t; }
  function name(s) {
    if (!s) return 'علاج';
    if (!isChild(s)) return String(s.type || s.description || 'علاج');
    var b = baseTypeOf(s) || 'علاج', st = String(s.description || '').replace(/\s+/g, ' ').trim();
    return st ? 'متابعة: ' + st + ' — ' + b : 'زيارة متابعة — ' + b;
  }
  function labStageOpenOf(o) { return Array.isArray(o.stages) && o.stages.length > 1 && o.stage_idx != null && o.stage_idx < o.stages.length - 1; }
  function labLine(o) {
    var st = Array.isArray(o.stages) && o.stages[o.stage_idx || 0] ? o.stages[o.stage_idx || 0].n : '';
    return '«' + String(o.work_type || 'طلب مخبر') + '»' + (o._lab ? ' — ' + o._lab : '') + (st && labStageOpenOf(o) ? ' — مرحلة «' + st + '»' : '') + ' — ' + (LAB_AR[o.status] || o.status);
  }
  /* قرارُ المالك (18/12/2026 «ابدا» على التوصية): الاختيارُ يبدأ «اكتمل» فقط حين تكون خطوةُ الزيارة خطوةً نهائية لنوع العلاج
     (ولا زيارةَ مخطّطة بعدها — يحكمه المستدعي)؛ وإلا «مستمر». الخطواتُ من قوائم FU_STEPS (pp-followup.js) — التقويمُ وغيرُ المصنَّف بلا نهائية.
     الإغلاقُ بالغلط يُخرج العلاجَ من «قيد الإنجاز» وتنبيهاته؛ إبقاؤه بالغلط يبقيه ظاهراً — فالشكُّ يميل لـ«مستمر». */
  var FU_FINAL = {
    endodontics: ['حشو أقنية', 'ترميم نهائي'],
    prosthodontics: ['إلصاق نهائي', 'إعادة إلصاق'], prosth_cosmetic: ['إلصاق نهائي', 'إعادة إلصاق'],   /* بند ٣ (22/12/2026): إعادةُ الإلصاق تُنهي الزيارة */
    prosth_removable: ['تسليم'],
    implantology: ['تركيب التاج', 'إعادة إلصاق'],
    implant_crown: ['تركيب التاج', 'إعادة إلصاق'],   /* M292: «تاج على زرعة» بقائمته (fuStepCat) */
    surgical: ['فك القطب'],
    restorative: ['حشوة نهائية'], pediatric: ['ترميم نهائي', 'تركيب التاج', 'تركيب حافظ المسافة'],   /* M292: قائمتان جديدتان بـFU_STEPS */
    periodontics: ['إعادة تقييم']
  };
  function treatmentOf(base) {
    if (!base) return null;
    var t = (base.treatment_key && typeof window.getTreatment === 'function') ? window.getTreatment(base.treatment_key) : null;
    if (!t) {
      var all = (typeof window.TREATMENTS !== 'undefined' && Array.isArray(window.TREATMENTS)) ? window.TREATMENTS : [];
      for (var i = 0; i < all.length; i++) { if (all[i] && all[i].name === base.type) { t = all[i]; break; } }
    }
    return t;
  }
  /* مرآةُ fuStepCat (pp-followup.js) */
  function categoryOf(base) {
    var t = treatmentOf(base);
    if (t && (t.resto_kind === 'inlay' || t.resto_kind === 'onlay')) return 'prosthodontics';   /* بند ٣: خطواتُ التعويضات الثابتة (pp-followup.js fuStepCat) */
    if (t && t.implant_svc === 'crown') return 'implant_crown';   /* M292 */
    return t ? String(t.category || '') : '';
  }
  /* الخطوةُ قد تجمع أكثر من شريحة («تحضير أقنية · حشو أقنية») — يكفي أن تكون إحداها نهائية */
  function finalStep(base, step) {
    var cat = categoryOf(base), fin = FU_FINAL[cat] || [], S = window.SyFuSteps, t = treatmentOf(base);
    /* M292: خطوةٌ بقائمة العيادة ⇒ علامتُها «نهائية» هي الحكم؛ وما ليس فيها (نصٌّ حرّ · خطوةٌ حُذفت) ⇒ الجاهزةُ باسمها الأصلي */
    var own = S ? S.custom((t && (t.id || t.treatment_key)) || (base && base.treatment_key) || '', cat || 'other') : null;
    return String(step == null ? '' : step).split(/\s*[·،,+]\s*/).some(function (x) {
      x = x.replace(/\s+/g, ' ').trim();
      if (!x) return false;
      var c = S ? S.canon(x) : x;
      var hit = own && (own.filter(function (o) { return o.n === x; })[0] || own.filter(function (o) { return (o.k || o.n) === c; })[0]);
      return hit ? hit.f : fin.indexOf(c) > -1;
    });
  }
  /* ما يحتاجه القرار لعلاجٍ واحد: الأساسية · زياراتُه المخطّطة الباقية · طلباتُ مخبره غيرُ المسلَّمة — null إن تعذّرت القراءة */
  async function closeInfo(doctorId, baseId) {
    var sb = window.sb;
    if (!sb || !doctorId || !baseId) return null;
    if (window.SyFuSteps) await window.SyFuSteps.load(doctorId, !window.IS_DEMO);   /* البطاقةُ التجريبية: تعديلُها بالذاكرة لا يُمحى بقراءة القاعدة */   /* M292: علامةُ «نهائية» من قائمة العيادة (finalStep بعدها متزامنة) */
    var rb = await sb.from('ledger_sessions').select('id, type, treatment_key, tooth_num, quadrant, arch, implant_site, patient_id, parent_id, status, followup_state')
      .eq('doctor_id', doctorId).eq('id', baseId).maybeSingle();
    if (!rb || rb.error || !rb.data) return null;
    var rk = await sb.from('ledger_sessions').select('id, date, appointment_id')
      .eq('doctor_id', doctorId).eq('parent_id', baseId).eq('status', 'planned').order('date', { ascending: true }).limit(50);
    if (!rk || rk.error) return null;
    var rl = await sb.from('lab_orders').select('id, status, work_type, lab_id, stages, stage_idx, patient_id')
      .eq('doctor_id', doctorId).eq('session_id', baseId).in('status', LAB_OPEN);
    var labsOk = !!(rl && !rl.error && rl.data);   /* فشلُ قراءة المخبر ليس «لا طلبات» — يُسأل الطبيبُ وينبَّه (#778) */
    var labs = labsOk ? rl.data : [];
    var ids = labs.map(function (o) { return o.lab_id; }).filter(Boolean);
    if (ids.length) {
      try {
        var rn = await sb.from('labs').select('id, name').in('id', ids);
        var nm = {}; ((rn && !rn.error && rn.data) || []).forEach(function (x) { nm[x.id] = x.name; });
        labs.forEach(function (o) { if (o.lab_id && nm[o.lab_id]) o._lab = String(nm[o.lab_id]); });
      } catch (e) {}
    }
    return { base: rb.data, planned: rk.data || [], labs: labs, labsOk: labsOk };
  }
  /* الإغلاقُ نفسه — يُرجع true إن اكتمل العلاج */
  async function closeAfter(baseId, opts) {
    opts = opts || {};
    try {
      var sb = window.sb, doctorId = opts.doctorId;
      if (!sb || !doctorId || !baseId || blocked() || !window.SyDialog) return false;
      var info = await closeInfo(doctorId, baseId);
      if (!info || info.base.parent_id || info.base.followup_state !== 'open') return false;
      var b = info.base, planned = info.planned, labs = info.labs;
      var deliverable = labs.filter(function (o) { return o.status !== 'redo' && !labStageOpenOf(o); });
      var pick = 0;   /* 0 = اكتمل · 1 = اكتمل + «تم التركيب» */
      if (opts.ask || planned.length || labs.length || !info.labsOk) {
        var lines = [];
        if (!info.labsOk) lines.push('⚠️ تعذّرت قراءة طلبات المخبر لهذا العلاج — تحقّق منها من صفحة المخابر.');
        if (labs.length) lines.push('⚠️ ' + (labs.length === 1 ? 'طلب المخبر لم يُسجَّل «تم التركيب»: ' : 'طلبات المخبر لم تُسجَّل «تم التركيب»: ') + labs.map(labLine).join(' · '));
        if (planned.length) lines.push(dropNote(planned));
        foldToast();
        var choices = [{ label: '✅ اكتمل العلاج' }];
        if (deliverable.length) choices.push({ label: '✅ اكتمل العلاج + طلب المخبر «تم التركيب»', sub: deliverable.map(function (o) { return String(o.work_type || 'طلب مخبر'); }).join(' · ') });
        var i = await window.SyDialog.choose({
          title: 'اكتمل العلاج؟',
          message: 'هل اكتمل علاج «' + label(b) + '»؟' + (lines.length ? '\n' + lines.join('\n') : ''),
          choices: choices,
          cancelText: 'لا، يبقى قيد الإنجاز'
        });
        if (typeof i !== 'number' || !choices[i]) return false;
        pick = i;
      }
      var delivered = 0;
      if (pick === 1) {
        for (var k = 0; k < deliverable.length; k++) {
          var o = deliverable[k];
          var rs = await sb.rpc('lab_order_set_status', { p_order: o.id, p_status: 'delivered', p_reason: null });
          if (!rs || rs.error || !rs.data) { console.warn('lab deliver on close failed:', rs && rs.error); toast('⚠️ تعذّر تسجيل طلب المخبر «تم التركيب» — غيّره من صفحة المخابر'); continue; }
          delivered++;
          if (window.logAudit) {
            try {
              window.logAudit('lab.status', {
                entityId: o.id, patientId: o.patient_id || b.patient_id, patientName: '',
                description: 'تصحيح حالة طلب مخبر: ' + String(o.work_type || '') + ' — ' + (LAB_AR[o.status] || o.status) + ' ← تم التركيب (عند اكتمال العلاج)',
                oldValue: { status: o.status }, newValue: { status: 'delivered' }
              });
            } catch (e) {}
          }
        }
      }
      var res = await sb.rpc('session_followup_set_state', { p_session: b.id, p_state: 'closed' });
      if (!res || res.error || !res.data) {
        console.warn('follow-up close failed:', res && res.error);
        toast('⚠️ تعذّر تسجيل اكتمال العلاج — سجّله من ملف المريض');
        return false;
      }
      var drop = Number(res.data.dropped) || 0;
      var stillOpen = labs.length - delivered;   /* ما فشل تسليمُه يبقى مفتوحاً بالسجل */
      if (window.logAudit) {
        try {
          window.logAudit('session.edit', {
            entityId: b.id, patientId: b.patient_id || opts.patientId, patientName: '',
            description: 'اكتمال العلاج: ' + label(b) + (drop ? ' (أُلغيت ' + drop + ' زيارة مخطّطة)' : '') + (stillOpen ? ' — طلب مخبر لم يُسلَّم' : ''),
            newValue: { followup_state: 'closed', dropped: drop, open_labs: stillOpen }
          });
        } catch (e) {}
      }
      toast('✅ اكتمل علاج «' + label(b) + '»');
      try { window.dispatchEvent(new CustomEvent('sy:followup-state', { detail: { baseId: b.id, state: 'closed', dropped: drop } })); } catch (e) {}
      return true;
    } catch (e) {
      console.warn('SyApptFu.closeAfter:', e);
      return false;
    }
  }

  /* M290 (21/12/2026 · طلب المالك): موعدٌ أُكملت به زياراتُ متابعةٍ لعدّة علاجات (زيارةٌ واحدة لستّة فينيرات) ⇒ سؤالٌ واحد
     «هل اكتملت علاجات هذه الزيارة؟» بقائمتها بدل سؤالٍ لكلّ علاج: «اكتملت كلها» · «كل علاج لحاله» (السؤالُ القائم لكلٍّ) · «لا».
     الإغلاقُ نفسُه closeAfter لكلّ علاج (يسأل بعدها فقط لزيارةٍ مخطّطة باقية أو طلب مخبر مفتوح — قرارُ المالك 18/12). يُرجع عددَ ما اكتمل. */
  async function closeAfterMany(baseIds, opts) {
    opts = opts || {};
    var ids = [];
    (baseIds || []).forEach(function (id) { if (id && ids.indexOf(id) < 0) ids.push(id); });
    var n = 0, k;
    try {
      if (ids.length < 2 || !opts.ask) {
        for (k = 0; k < ids.length; k++) { if (await closeAfter(ids[k], opts)) n++; }
        return n;
      }
      var sb = window.sb, doctorId = opts.doctorId;
      if (!sb || !doctorId || blocked() || !window.SyDialog) return 0;
      var r = await sb.from('ledger_sessions').select('id, type, tooth_num, quadrant, arch, implant_site, parent_id, followup_state')
        .eq('doctor_id', doctorId).in('id', ids);
      if (!r || r.error || !r.data) return 0;
      var open = ids.map(function (id) { return r.data.filter(function (x) { return x && x.id === id; })[0]; })
        .filter(function (b) { return b && !b.parent_id && b.followup_state === 'open'; });
      if (open.length < 2) return (open.length && await closeAfter(open[0].id, opts)) ? 1 : 0;
      foldToast();
      var i = await window.SyDialog.choose({
        title: 'اكتمل العلاج؟',
        message: 'هل اكتملت علاجات هذه الزيارة؟\n' + open.map(function (b) { return '• ' + label(b); }).join('\n'),
        choices: [{ label: '✅ اكتملت كلها' }, { label: '🔀 كل علاج لحاله' }],
        cancelText: 'لا، تبقى قيد الإنجاز'
      });
      if (i !== 0 && i !== 1) return 0;
      var one = Object.assign({}, opts, { ask: i === 1 });
      for (k = 0; k < open.length; k++) { if (await closeAfter(open[k].id, one)) n++; }
      return n;
    } catch (e) {
      console.warn('SyApptFu.closeAfterMany:', e);
      return n;
    }
  }

  window.SyApptFu = { offer: offer, offerStop: offerStop, name: name, closeInfo: closeInfo, closeAfter: closeAfter, closeAfterMany: closeAfterMany, finalStep: finalStep, finals: function (cat) { return (FU_FINAL[cat] || []).slice(); }, _label: label, _where: where };
})();
