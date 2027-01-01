/* ═══════════════════════════════════════════════════════════════════════════
   SyDent — wa-sent.js · «هل أرسلت الرسالة؟» (طلبُ المالك 01/01/2027)
   ───────────────────────────────────────────────────────────────────────────
   «عم تطلع المراسلات حتى يلي ما تم إرسالها — المفروض فقط يلي انرسلت».
   واتساب (click-to-chat) لا يخبر الصفحةَ إن ضُغط «إرسال» داخله. فكان السجلُّ يُكتب لحظةَ فتحه.
   الآن: يُفتح واتساب ⇒ تُحفظ الرسالةُ «بانتظار الجواب» على الجهاز ⇒ عند العودة يُسأل المستخدم:
     «نعم، أُرسلت» ⇒ تُكتب (المراسلات أو سجلُّ التذكيرات · ختمُ طلب المخبر · سجلُّ النشاطات)
     «لا»          ⇒ لا يُكتب شيء
     أُغلقت الصفحةُ قبل الجواب (الهاتفُ يُنهي التطبيقَ وهو بواتساب) ⇒ يُسأل عند فتح بطاقة المريض أو الصفحةِ التي أُرسل منها.
   واتساب لم يُفتح أصلاً (حاسوبٌ بلا تطبيق وأُلغيت النافذة) ⇒ لا سؤالَ ولا سجل (onOpen بـSyDentWA).

   SyWaSent.open(url, rec, onOpen?)   rec:
     { uid, pid, name, body, phone, type: 'msg'|'reminder',
       kind, label                 ← رسالة: نوعُها بـpatient_messages واسمُه بسجل النشاطات
       appt, when                  ← تذكير: الموعدُ ونصُّ وقته
       orders: [ids] }             ← جاهزيةُ المخبر: الطلباتُ التي تُختم ready_notified_at
   بعد الكتابة: حدثُ document «sywa:sent» بـdetail { rec, row, orders } — كلُّ صفحةٍ تحدّث عرضَها منه.
   التخزين: localStorage «sydent.wa_pending.<uid>» (نصُّ رسالةٍ لمريض) — أسبوعٌ على الأكثر، ويُمسح مع كاش القراءة عند الخروج
   (SyDentOffline.wipeCache). معرّفُ الصف يولَد مع الرسالة ⇒ إعادةُ المحاولة بعد ردٍّ ضائع لا تكرّر الصف (23505 = سُجّلت). صفرُ مال.
   المثبت: scripts/dom-smoke/wa-sent. */
(function () {
  'use strict';
  if (window.SyWaSent) return;
  var KEY = 'sydent.wa_pending.', MAX = 20;
  var TTL_MS = 7 * 86400000;      /* بعدها السؤالُ بلا معنى ⇒ تُنسى ولا تُسجَّل */
  var PAGE_MS = 12 * 3600000;     /* غيرُ بطاقة المريض: يُسأل عمّا أُرسل من الصفحة نفسها قريباً */
  var LATE_MS = 10 * 60000;       /* جوابٌ متأخر ⇒ يُكتب وقتُ الإرسال لا وقتُ الجواب */
  var LEAVE_MS = 1500;
  var mem = {}, queue = [], asking = false, watching = false;

  function toast(m, bad) { try { if (typeof window.showToast === 'function') window.showToast(m, !!bad); } catch (e) {} }
  function page() { return (location.pathname.split('/').pop() || 'index').replace(/\.html$/, ''); }
  function age(e) { return Date.now() - new Date(e.at).getTime(); }

  /* ── المعلَّقة ── */
  function read(uid) {
    var a = mem[uid];
    if (!a) { try { a = JSON.parse(window.localStorage.getItem(KEY + uid) || '[]'); } catch (e) { a = []; } }
    return (Array.isArray(a) ? a : []).filter(function (e) { return e && e.id && e.pid && e.body && age(e) < TTL_MS; });
  }
  function write(uid, a) {
    a = a.slice(-MAX);
    try { if (a.length) window.localStorage.setItem(KEY + uid, JSON.stringify(a)); else window.localStorage.removeItem(KEY + uid); delete mem[uid]; }
    catch (e) { mem[uid] = a; }   /* التخزينُ ممنوع أو ممتلئ ⇒ تبقى ما دامت الصفحةُ مفتوحة */
  }
  function find(uid, id) { return read(uid).filter(function (e) { return e.id === id; })[0] || null; }
  function drop(uid, id) { write(uid, read(uid).filter(function (e) { return e.id !== id; })); }
  function uuid() {
    try { if (window.crypto && window.crypto.randomUUID) return window.crypto.randomUUID(); } catch (e) {}
    return 'xxxxxxxx-xxxx-4xxx-8xxx-xxxxxxxxxxxx'.replace(/x/g, function () { return Math.floor(Math.random() * 16).toString(16); });
  }
  function track(rec) {
    if (!rec || !rec.uid || !rec.pid || !rec.body) return false;
    var e = { id: uuid(), uid: rec.uid, at: new Date().toISOString(), page: page(), type: rec.type === 'reminder' ? 'reminder' : 'msg',
      pid: rec.pid, name: rec.name || '', kind: rec.kind || 'other', label: rec.label || 'رسالة', body: String(rec.body).slice(0, 6000),
      phone: rec.phone ? String(rec.phone).slice(0, 32) : null, appt: rec.appt || null, when: rec.when || '', orders: rec.orders || null, by: null };
    if (e.type === 'reminder' && !e.appt) return false;
    write(e.uid, read(e.uid).concat([e])); queue.push({ uid: e.uid, id: e.id });
    /* من أرسل: الموظفُ الحالي لحظةَ الإرسال (قد يتبدّل قبل الجواب) — غيرُ حاجب */
    try {
      var L = window.SyDentLock;
      Promise.resolve(L && L.getCurrentEmployee ? L.getCurrentEmployee() : null).then(function (emp) {
        if (!emp || !emp.name) return;
        write(e.uid, read(e.uid).map(function (x) { if (x.id === e.id) x.by = String(emp.name).slice(0, 80); return x; }));
      }).catch(function () {});
    } catch (x) {}
    return true;
  }

  /* ── متى يُسأل: عند العودة من واتساب، أو إن لم تُغادَر الصفحةُ أصلاً ── */
  function here() {
    if (document.visibilityState === 'hidden') return false;
    return !(window.SyDentWA && window.SyDentWA.isDesktop()) || document.hasFocus();   /* الحاسوب: التطبيقُ فوق صفحةٍ ما زالت «ظاهرة» */
  }
  function watch() {
    if (watching) return;
    watching = true;
    var t = setTimeout(back, LEAVE_MS);
    function back() {
      if (!here()) return;
      watching = false; clearTimeout(t);
      window.removeEventListener('focus', back); document.removeEventListener('visibilitychange', back);
      setTimeout(ask, 200);
    }
    window.addEventListener('focus', back); document.addEventListener('visibilitychange', back);
  }
  function unlocked() {   /* قفلُ التطبيق ظاهر ⇒ لا حوارَ يسرق التركيزَ من خانة الرمز */
    return new Promise(function (ok) {
      (function look() { if (!document.documentElement.classList.contains('sy-applocked')) ok(); else setTimeout(look, 500); })();
    });
  }
  async function ask() {
    if (asking || !window.SyDialog) return;
    asking = true;
    try {
      while (queue.length) {
        await unlocked();
        var q = queue.shift(), e = find(q.uid, q.id);
        if (!e) continue;   /* أُجيب عنها بتبويبٍ آخر */
        var tip = document.getElementById('syToast'); if (tip) tip.classList.remove('show');   /* رسالةُ «فُتح واتساب» تتجمّد مع الصفحة بالهاتف وتغطّي زرَّي الجواب عند العودة */
        var yes = await window.SyDialog.confirm({ title: 'هل أرسلت الرسالة؟',
          message: (e.name ? 'إلى: ' + e.name + '\n' : '') + 'تُسجَّل في المراسلات فقط إذا أُرسلت.', confirmText: 'نعم، أُرسلت', cancelText: 'لا' });
        if (!find(e.uid, e.id)) continue;
        if (!yes) { drop(e.uid, e.id); continue; }
        await save(find(e.uid, e.id));
      }
    } finally { asking = false; }
  }

  /* ── الكتابة ── */
  async function save(e) {
    var late = age(e) > LATE_MS, res;
    try { res = e.type === 'reminder' ? await saveReminder(e, late) : await saveMessage(e, late); }
    catch (x) { res = { error: x }; }
    var err = res && res.error, code = err ? String(err.code || '') : '';
    if (err && code !== '23505') {
      console.warn('wa-sent:', err);
      if (/^(42501|23503|23514)$/.test(code)) { drop(e.uid, e.id); toast('⚠️ لم تُسجَّل الرسالة'); return; }   /* قراءةٌ فقط · حُذف المريض أو الموعد */
      toast('⚠️ تعذّر تسجيل الرسالة — سيُعاد السؤال عند فتح بطاقة المريض', true); return;
    }
    drop(e.uid, e.id);
    var orders = e.orders && e.orders.length ? await stampOrders(e, late) : null;
    toast(e.type === 'reminder' ? '✅ سُجّل التذكير' : '✅ سُجّلت الرسالة');
    try { document.dispatchEvent(new CustomEvent('sywa:sent', { detail: { rec: e, row: (res && res.data) || null, orders: orders } })); } catch (x) {}
  }
  async function saveMessage(e, late) {
    var row = { id: e.id, owner_id: e.uid, patient_id: e.pid, kind: e.kind, channel: 'whatsapp_link', body: e.body, recipient_phone: e.phone, sent_by: e.by };
    if (late) row.created_at = e.at;
    var ins = await window.sb.from('patient_messages').insert(row).select('id, kind, channel, body, recipient_phone, sent_by, created_at').single();
    if (!ins.error && window.logAudit) window.logAudit('message.send', { entityType: 'patient_message', entityId: e.id, patientId: e.pid, patientName: e.name,
      description: 'رسالة واتساب للمريض — ' + e.label + ': ' + e.name, newValue: { kind: e.kind } });
    return ins;
  }
  async function saveReminder(e, late) {
    var row = { id: e.id, owner_id: e.uid, appointment_id: e.appt, patient_id: e.pid, channel: 'whatsapp_link', status: 'sent', message_text: e.body, recipient_phone: e.phone };
    if (late) row.sent_at = e.at;
    var ins = await window.sb.from('reminder_logs').insert(row).select().single();
    if (!ins.error && window.logAudit) window.logAudit('message.send', { entityType: 'reminder', entityId: e.appt, patientId: e.pid, patientName: e.name,
      description: 'تذكير بموعد عبر واتساب: ' + e.name + (e.when ? ' — ' + e.when : '') });
    return ins;
  }
  async function stampOrders(e, late) {
    try {
      var q = window.sb.from('lab_orders').update({ ready_notified_at: late ? e.at : new Date().toISOString() })
        .in('id', e.orders).eq('doctor_id', e.uid).in('status', ['received', 'checked']);
      if (late) q = q.lte('date_received', e.at);   /* أُعيد العملُ واستُلم من جديد بعد الرسالة ⇒ لم يُبلَّغ به المريض */
      var u = await q.select('id, ready_notified_at');
      if (!u.error) return u.data || [];
      console.warn('lab ready stamp:', u.error);
    } catch (x) { console.warn('lab ready stamp:', x); }
    toast('⚠️ سُجّلت الرسالة، لكن لم يُسجَّل تبليغ المريض على الطلب', true);
    return [];
  }

  /* ── الفتح ── */
  function open(url, rec, onOpen) {
    var once = false;
    return window.SyDentWA.open(url, null, function () {
      if (once) return;
      once = true;
      if (typeof onOpen === 'function') { try { onOpen(); } catch (e) {} }
      if (track(rec)) watch();
    });
  }

  /* ── ما بقي بلا جواب من زيارةٍ سابقة ── */
  async function resume() {
    var any = false;
    try { for (var i = 0; i < window.localStorage.length; i++) if (String(window.localStorage.key(i)).indexOf(KEY) === 0) any = true; } catch (e) {}
    if (!any || !window.sb) return;
    var s = await window.sb.auth.getSession(), uid = s && s.data && s.data.session && s.data.session.user && s.data.session.user.id;
    if (!uid) return;
    var pg = page(), card = pg === 'patient-profile', pid = card ? new URLSearchParams(location.search).get('id') : null;
    read(uid).forEach(function (e) {
      if (queue.some(function (q) { return q.id === e.id; })) return;
      if (card ? e.pid === pid : (e.page === pg && age(e) < PAGE_MS)) queue.push({ uid: uid, id: e.id });
    });
    if (queue.length) ask();
  }
  function boot() { setTimeout(function () { resume().catch(function (e) { console.warn('wa-sent resume:', e); }); }, 1200); }
  if (document.readyState === 'complete') boot(); else window.addEventListener('load', boot);

  window.SyWaSent = { open: open, _resume: resume, _consts: { KEY: KEY, TTL_MS: TTL_MS, PAGE_MS: PAGE_MS, LATE_MS: LATE_MS, LEAVE_MS: LEAVE_MS, MAX: MAX } };
})();
