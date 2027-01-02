// ═══════════════════════════════════════════════════════
// SyDent — Supabase Init (يُحمَّل في كل صفحة)
// ═══════════════════════════════════════════════════════

/* ═══ SYDENT_OFFLINE_MODULE_START ═══
   SyDent Offline (PWA — Phase 1): قراءة offline عبر نقطة اختناق واحدة.
   ─────────────────────────────────────────────────────────────────────
   الفكرة: لفّة fetch تُمرَّر لعميل Supabase (global.fetch) —
   • قراءات الجداول (GET ‎/rest/v1/‎ بلا ‎/rpc/‎) الناجحة أونلاين تُخزَّن
     بـIndexedDB بمفتاح (uid | url | accept | range) — عزل كامل لكل مستخدم.
   • عند فشل الشبكة (أو offline معروف) تُخدَم آخر نسخة مخزّنة لنفس
     الاستعلام حرفياً → كل الصفحات تكسب القراءة offline بصفر تعديل عليها.
   • الكتابات (POST/PATCH/PUT/DELETE) لا تُكاش ولا تُخدَم من كاش أبداً —
     GET فقط بنيوياً. كتابة جدول أثناء انقطاع معروف → toast واضح فوراً
     ثم نفس فشل الشبكة الطبيعي (مسارات الأخطاء القائمة بلا أي تغيير).
   • نداءات RPC (كلها POST) تمرّ للشبكة بلا toast — منها قراءات
     (isPlatformAdmin) ومساراتها fail-open أصلاً.
   • auth/storage وكل ما هو خارج ‎/rest/v1/‎ يمرّ للشبكة بلا لمس.
   • الأرقام المالية المعروضة offline = «حتى آخر مزامنة» (عرض فقط)؛
     أي إعادة حساب تتم أونلاين حصراً — الجدار العازل محفوظ.
   • كل تسجيل خروج يمسح كاش القراءة: لفّة sb.auth.signOut (نقطة الاختناق
     الوحيدة لكل أزرار الخروج) + حدث SIGNED_OUT → SyDentOffline.wipeCache.
   أي فشل داخلي (IndexedDB محجوب/كوتا) = تدهور رشيق لسلوك اليوم تماماً. */
(function () {
  'use strict';
  var DB_NAME = 'sydent-offline', STORE = 'rest_cache', OUTBOX = 'outbox', DB_VER = 2;
  var MAX_ENTRIES = 1200;         /* سقف صفوف كاش القراءة — تقليم كسول للأقدم
                                     (رُفع 800→1200 مع prefetch مرضى اليوم) */
  var TRIM_EVERY = 25;            /* افحص السقف كل N كتابة */
  /* مهلة إنقاذ القراءة أونلاين: بعدها تُخدَم النسخة المكاشة إن وُجدت،
     والطلب **لا يُقطع أبداً** — يكمل بالخلفية فيحدّث الكاش للطلب التالي.
     الحالة المستهدفة «اتصال قائم وإنترنت ميت»: السوكيت معلَّق لا مرفوض،
     فالرفض لا يجيء ومسار fromCache القائم لا يُبلَغ إطلاقاً (مقيسٌ حيّاً:
     أكثر من 35 ثانية بلا نتيجة فوق نسخةٍ حاضرة بالكاش). بلا نسخة مكاشة =
     انتظار الشبكة لآخرها تماماً كالسلوك السابق ⇒ التغيير إضافيّ صرف. */
  var NET_RESCUE_MS = 6000;
  /* قراءةٌ علقت بلا ردّ (سوكيت معلَّق على شبكة موبايل: لا رفض ولا جواب) وليس لها نسخةٌ بالكاش كانت تنتظر
     أبداً — فتبقى الصفحةُ على هيكلها الفارغ حتى يعيد المستخدمُ تحميلها (بلاغ المالك 28/11: صفحةُ المواعيد تفتح
     «شهر» فارغاً). القراءةُ (GET) آمنةُ الإعادة: بعد كلٍّ من هاتين المهلتين، إن لم يصل ردٌّ بعد، يُطلق طلبٌ ثانٍ
     على اتصالٍ جديد بجانب الأول، وأولُ ردٍّ يفوز. الطلبُ الأول لا يُقطع، وفشلُ الإعادة لا يُسقط شيئاً ⇒ إضافيّ صرف. */
  var NET_RETRY_AT_MS = [10000, 25000];
  /* v1006 — مهلةُ الإنقاذ تتكيّف مع الشبكة (المالك 13 كانون الأول 2026: «فينا نحسن السرعة أكتر على النت البطيء؟»).
     ست ثوانٍ تناسب شبكةً جيدة تعثّرت لحظة؛ على شبكةٍ ضعيفة أصلاً كانت كلُّ صفحةٍ تنتظرها كاملةً قبل عرض نسختها
     المحفوظة. الشبكةُ «ضعيفة» إن قالها المتصفح (effectiveType ‏2g/3g أو rtt ≥ 800ms)، أو كان وسيطُ آخر ستّ قراءاتٍ
     ناجحة ≥ 1.5 ثانية، أو أُنقذت قراءةٌ خلال الدقيقتين الماضيتين ⇒ المهلة ثانيتان. والطلب الحقيقي يكمل كما كان؛
     فإن وصل بعد إنقاذٍ أيقظ الصفحةَ بحدث online (المسار نفسه الذي يحدّث الصفحات عند عودة الاتصال) مرةً كل 45 ثانية
     على الأكثر — فالبيانات المعروضة لا تبقى قديمة حتى إعادة التحميل. */
  var NET_RESCUE_SLOW_MS = 2000;
  var SLOW_SAMPLE_MS = 1500, SLOW_SAMPLES = 6, SLOW_RECENT_MS = 2 * 60 * 1000, WAKE_GAP_MS = 45 * 1000;
  var _netSamples = [], _lastRescueAt = 0, _lastWakeAt = 0, _wakeT = null;
  function netSample(ms) {
    _netSamples.push(ms);
    if (_netSamples.length > SLOW_SAMPLES) _netSamples.shift();
  }
  function slowNet() {
    try {
      var c = window.navigator && window.navigator.connection;
      if (c && (c.effectiveType === 'slow-2g' || c.effectiveType === '2g' || c.effectiveType === '3g' || (typeof c.rtt === 'number' && c.rtt >= 800))) return true;
    } catch (e) {}
    if (_lastRescueAt && Date.now() - _lastRescueAt < SLOW_RECENT_MS) return true;
    if (_netSamples.length >= 3) {
      var srt = _netSamples.slice().sort(function (a, b) { return a - b; });
      if (srt[Math.floor(srt.length / 2)] >= SLOW_SAMPLE_MS) return true;
    }
    return false;
  }
  function rescueMs() { return slowNet() ? NET_RESCUE_SLOW_MS : NET_RESCUE_MS; }
  // ردٌّ حقيقي وصل بعد أن عُرضت نسخةٌ محفوظة ⇒ تُوقَظ الصفحة لتعيد قراءتها (مجمَّعة، ومرةً كل WAKE_GAP_MS على الأكثر)
  function wakeAfterRescue() {
    if (_wakeT) return;
    var wait = Math.max(1500, WAKE_GAP_MS - (Date.now() - _lastWakeAt));
    _wakeT = setTimeout(function () {
      _wakeT = null;
      _lastWakeAt = Date.now();
      try { if (!(window.navigator && window.navigator.onLine === false)) window.dispatchEvent(new Event('online')); } catch (e) {}
    }, wait);
  }
  /* حدّان زمنيان للبيانات المخزّنة على الجهاز (كانت بلا أي مدة):
     • OFFLINE_MAX_MS — أقصى مدة عمل بلا اتصال: إن مضى أكثر منها على آخر قراءة
       ناجحة من الخادم (= آخر مرة قبِل فيها الخادم هذه الجلسة) لا يُخدَم شيء من الكاش
       ويُمسح، حتى يتصل الجهاز من جديد. جهازٌ ضاع أو حسابٌ أُوقف لا يبقى قارئاً
       لبيانات المرضى إلى الأبد.
     • CACHE_MAX_AGE_MS — مدخلةٌ لم تتجدد طوال هذه المدة لا تُخدَم وتُشذَّب.
     طابور الكتابة خارج الحدّين (لا يُمَسّ). تخزينٌ محجوب = السلوك السابق. */
  var OFFLINE_MAX_MS = 14 * 24 * 3600 * 1000;
  var CACHE_MAX_AGE_MS = 30 * 24 * 3600 * 1000;
  var SEEN_EVERY_MS = 5 * 60 * 1000, _seenAt = 0;
  function markSeen(uid) {
    var now = Date.now();
    if (!uid || now - _seenAt < SEEN_EVERY_MS) return;
    _seenAt = now;
    try { window.localStorage.setItem('sydent.seen.' + uid, String(now)); } catch (e) {}
  }
  function offlineExpired(uid) {
    try {
      var raw = window.localStorage.getItem('sydent.seen.' + uid);
      if (!raw) {                       /* جهازٌ سبق هذه الميزة: العدّاد يبدأ الآن */
        window.localStorage.setItem('sydent.seen.' + uid, String(Date.now()));
        return false;
      }
      return Date.now() - (parseInt(raw, 10) || 0) > OFFLINE_MAX_MS;
    } catch (e) { return false; }
  }
  /* Phase 2/2.1 (+ مريض جديد): الجداول المسموح لكتاباتها الدخول للطابور offline — حصراً،
     وبالأفعال المحددة لكل جدول فقط:
     • appointments (جدولة غير مالية): إنشاء/تعديل/حذف.
     • audit_log (append-only): إنشاء فقط.
     • ledger_payments (Phase 2.1 بقرار المالك): إنشاء فقط — واقعة append-only؛
       تعديل/حذف الدفعات online حصراً، والتوزيع (splits/FIFO) يبقى online
       حصراً عبر مسارات الصفحة القائمة — **صفر أرقام مشتقة تُكتب offline**.
     • ledger_sessions (بقرار المالك 25/11): تعديلُ نصِّ ملاحظة جلسةٍ موجودة فقط (SESSION_EDIT_COLS)
       لصفٍّ واحدٍ بمعرّفه رآه المستخدم — الكلفةُ والحالةُ والتاريخُ والخطةُ والموعدُ والإنشاءُ والحذف
       online حصراً (صفر أثرٍ مالي offline).
     أي توسيع = قرار معماري يمرّ بالحارس (check-offline-guard يكسر البناء). */
  var OUTBOX_TABLES_RE = /\/rest\/v1\/(appointments|audit_log|ledger_payments|ledger_sessions|patients)(\?|$)/;
  var OUTBOX_METHODS = {
    appointments:    { POST: 1, PATCH: 1, DELETE: 1 },
    audit_log:       { POST: 1 },
    ledger_payments: { POST: 1 },
    /* مريض جديد بلا اتصال (بقرار المالك): إنشاء فقط — غير مالي. الاستقبال يسجّل المريض
       ويحجز له موعداً والنت مقطوع. تعديل البطاقة: حقول محدّدة فقط (PATIENT_EDIT_COLS). رقم الملف
       (local_id) يُخصَّص من الخادم لحظة الرفع (انظر allocPatientSeq). */
    patients:        { POST: 1, PATCH: 1 },
    ledger_sessions: { PATCH: 1 }
  };
  /* تعديل بطاقة مريض بلا اتصال: حقول الهوية والملف الطبي حصراً. جدول المرضى يحمل أيضاً
     حقولاً مشتقة من المال (payment · payment_manual · last_visit) وبيانات المخطط والعائلة —
     أي تعديل يمسّ حقلاً خارج هذه القائمة يبقى online حصراً (صفر أرقام مشتقة تُكتب offline).
     الحذف online حصراً دائماً. */
  var PATIENT_EDIT_COLS = { name: 1, phone: 1, dob: 1, gender: 1, allergies: 1, notes: 1, status: 1, medical_flags: 1, medical_flags_other: 1, referral_source: 1, referred_by_patient_id: 1, referrer_name: 1 };
  /* ملاحظةُ الجلسة بلا اتصال: هذا الحقل وحده — أي حقلٍ آخر بالحمولة يُرفض كأي كتابةٍ تتطلب اتصالاً. */
  var SESSION_EDIT_COLS = { notes: 1 };
  var REFUSE_OFFLINE = { refuse: true };
  /* كلاهما عمود id من نوع uuid بقيمة افتراضية — الحقن العميلي آمن
     (Migration 64 يؤكد payment_id::uuid)؛ audit_log لا يُحقن (id تسلسلي). */
  var UUID_INJECT_TABLES = { appointments: 1, ledger_payments: 1, patients: 1 };
  var OVERLAY_TABLES = { appointments: 1, ledger_payments: 1, patients: 1, ledger_sessions: 1 };
  var _db = null, _putCount = 0, _lastWriteToast = 0, _lastQueueToast = 0;
  var _outboxListeners = [], _getAuthHeaders = null, _onSynced = null, _draining = false;

  /* بلاغ المالك (10 كانون الأول): على الآيفون قد لا يردّ IndexedDB أبداً (فتحٌ أو قراءةٌ معلّقة بلا
     success ولا error — علّة WebKit معروفة)، فتعلق الصفحة التي تنتظره: الإعدادات توقّفت عند قراءة
     الغرف (قائمة SWR) فلم يُحمَّل قسمُ العيادة (تجميل الوجه · تعدد العملات · القوالب). العطلُ الداخلي
     يجب أن يكون «تدهوراً رشيقاً» لا انتظاراً: كل فتحٍ وكل قراءة لها مهلة، وبعدها يُكمل كل شيء كأن
     الكاش فارغ (الشبكة). اتصالٌ أُغلق (الخلفية على iOS) يُنسى فيُفتح من جديد. */
  var IDB_OPEN_MS = 2000, IDB_READ_MS = 2000, _idbOpening = null;
  function idbSettle(p, ms, fb) {
    return new Promise(function (resolve) {
      var done = false;
      var t = setTimeout(function () { if (!done) { done = true; resolve(fb); } }, ms);
      p.then(function (v) { if (!done) { done = true; clearTimeout(t); resolve(v); } },
             function () { if (!done) { done = true; clearTimeout(t); resolve(fb); } });
    });
  }
  function idbOpen() {
    if (_db) return Promise.resolve(_db);
    if (!_idbOpening) {
      _idbOpening = idbOpenRaw().then(function (db) { _idbOpening = null; return db; },
                                      function (e) { _idbOpening = null; throw e; });
    }
    var pending = _idbOpening;
    return new Promise(function (resolve, reject) {
      var t = setTimeout(function () { reject(new Error('idb-timeout')); }, IDB_OPEN_MS);
      pending.then(function (db) { clearTimeout(t); resolve(db); }, function (e) { clearTimeout(t); reject(e); });
    });
  }
  function idbOpenRaw() {
    return new Promise(function (resolve, reject) {
      if (_db) return resolve(_db);
      if (!window.indexedDB) return reject(new Error('no-idb'));
      var req = window.indexedDB.open(DB_NAME, DB_VER);
      req.onupgradeneeded = function () {
        try {
          var db = req.result;
          if (!db.objectStoreNames.contains(STORE)) {
            var os = db.createObjectStore(STORE, { keyPath: 'k' });
            os.createIndex('savedAt', 'savedAt');
          }
          if (!db.objectStoreNames.contains(OUTBOX)) {
            var ob = db.createObjectStore(OUTBOX, { keyPath: 'id', autoIncrement: true });
            ob.createIndex('createdAt', 'createdAt');
          }
        } catch (e) {}
      };
      req.onsuccess = function () {
        _db = req.result;
        try { _db.onclose = function () { _db = null; }; _db.onversionchange = function () { try { _db.close(); } catch (e) {} _db = null; }; } catch (e) {}
        resolve(_db);
      };
      req.onerror = function () { reject(req.error || new Error('idb-open')); };
      req.onblocked = function () { reject(new Error('idb-blocked')); };
    });
  }

  function idbGet(k) {
    return idbSettle(idbOpen().then(function (db) {
      return new Promise(function (resolve) {
        try {
          var r = db.transaction(STORE, 'readonly').objectStore(STORE).get(k);
          r.onsuccess = function () { resolve(r.result || null); };
          r.onerror = function () { resolve(null); };
        } catch (e) { _db = null; resolve(null); }
      });
    }), IDB_READ_MS, null);
  }

  function idbPut(rec) {
    return idbOpen().then(function (db) {
      return new Promise(function (resolve) {
        try {
          var t = db.transaction(STORE, 'readwrite');
          t.objectStore(STORE).put(rec);
          t.oncomplete = function () { resolve(true); };
          t.onerror = function () { resolve(false); };
          t.onabort = function () { resolve(false); };
        } catch (e) { resolve(false); }
      });
    }).then(function (ok) {
      _putCount++;
      if (ok && (_putCount % TRIM_EVERY === 0)) trimOldest();
      return ok;
    }).catch(function () { return false; });
  }

  /* تقليم كسول: عند تجاوز السقف احذف الأقدم (index savedAt تصاعدي) */
  function trimOldest() {
    idbOpen().then(function (db) {
      try {
        var os = db.transaction(STORE, 'readwrite').objectStore(STORE);
        var cnt = os.count();
        cnt.onsuccess = function () {
          var extra = (cnt.result || 0) - MAX_ENTRIES;
          var cutoff = Date.now() - CACHE_MAX_AGE_MS;
          var cur = os.index('savedAt').openCursor();   /* تصاعدي: الأقدم أولاً */
          cur.onsuccess = function () {
            var c = cur.result;
            if (c && (extra > 0 || (c.value && (c.value.savedAt || 0) < cutoff))) { extra--; c.delete(); c.continue(); }
          };
        };
      } catch (e) {}
    }).catch(function () {});
  }

  function wipe() {
    try {
      if (_db) { try { _db.close(); } catch (e) {} _db = null; }
      if (window.indexedDB) window.indexedDB.deleteDatabase(DB_NAME);
    } catch (e) {}
  }

  /* مسح كاش القراءة وحده (بيانات المرضى المخزّنة) — يُنادى عند كل تسجيل خروج
     عبر لفّة sb.auth.signOut وعند SIGNED_OUT. طابور الكتابة المعلّق لا يُمَسّ:
     معزولٌ بـuid ولا يحمل توكناً، وحذفُه ضياعٌ صامت لما سُجّل بلا اتصال.
     أختام prefetch تُمسح معه كي يُعاد التسخين بعد الدخول التالي. */
  function wipeCache() {
    try {
      var ls = window.localStorage, dead = [];
      for (var i = 0; i < ls.length; i++) {
        var lk = ls.key(i);
        if (lk && (lk.indexOf('sydent.prefetch.') === 0 || lk.indexOf('sydent.wa_pending.') === 0)) dead.push(lk);   /* wa-sent.js: نصوصُ رسائل بانتظار «هل أُرسلت؟» */
      }
      dead.forEach(function (k) { ls.removeItem(k); });
    } catch (e) {}
    return idbOpen().then(function (db) {
      return new Promise(function (resolve) {
        try {
          var t = db.transaction(STORE, 'readwrite');
          t.objectStore(STORE).clear();
          t.oncomplete = function () { resolve(true); };
          t.onerror = function () { resolve(false); };
          t.onabort = function () { resolve(false); };
        } catch (e) { resolve(false); }
      });
    }).catch(function () { return false; });
  }

  /* uid الحالي من الجلسة المحفوظة — مفتاح العزل بين المستخدمين */
  function currentUid() {
    try {
      var raw = window.localStorage.getItem('sydent.auth');
      if (!raw) return null;
      var s = JSON.parse(raw);
      var sess = (s && s.user) ? s
               : (s && s.currentSession && s.currentSession.user) ? s.currentSession
               : (s && s.session && s.session.user) ? s.session
               : null;
      return (sess && sess.user && sess.user.id) || null;
    } catch (e) { return null; }
  }

  function urlOf(input) {
    try {
      if (typeof input === 'string') return input;
      if (input && typeof input.url === 'string') return input.url;
    } catch (e) {}
    return '';
  }
  function methodOf(input, init) {
    var m = (init && init.method) || (input && input.method) || 'GET';
    return String(m).toUpperCase();
  }
  /* v972 — طلبُ بياناتٍ يُعرَف سلفاً أن الخادم لن يقبله بهوية صاحبه (جلسةٌ محلية تعذّر تجديدها على شبكةٍ ضعيفة —
     SyDentSessionGrace أدناه) لا يُرسَل: يُعامَل كفشل شبكة، فتأخذ القراءةُ نسختَها المكاشة وتأخذ الكتابةُ رسالةَ
     الشبكة. بلا هذا كان الطلبُ يخرج بمفتاح النشر (زائرٌ مجهول) فيعود «فارغاً» بنجاح: قوائمُ فارغة تُكاش باسم
     صاحب الحساب، وبوابةُ الحساب تقرأ «لا صفّ» فتُخرجه من حسابه. */
  function netFetch(input, init) {
    try {
      var g = window.SyDentSessionGrace;
      if (g && typeof g.blocks === 'function' && g.blocks(input, init)) {
        var be = new TypeError('Failed to fetch');
        try { be.syBlocked = true; } catch (e0) {}
        return Promise.reject(be);
      }
    } catch (e) {}
    return window.fetch(input, init);
  }
  function headerOf(input, init, name) {
    try {
      var h = (init && init.headers) || (input && input.headers) || null;
      if (!h) return '';
      if (typeof h.get === 'function') return h.get(name) || '';
      var keys = Object.keys(h);
      for (var i = 0; i < keys.length; i++) {
        if (String(keys[i]).toLowerCase() === name) return h[keys[i]] || '';
      }
    } catch (e) {}
    return '';
  }

  function cachedResponse(rec) {
    try {
      var headers = { 'Content-Type': 'application/json', 'X-SyDent-Offline-Cache': '1' };
      if (rec.cr) headers['Content-Range'] = rec.cr;
      return new Response(rec.body, { status: 200, headers: headers });
    } catch (e) { return null; }
  }

  /* ── Phase 2: طابور الكتابة (outbox) — مواعيد + سجل تدقيق حصراً ────────── */
  function uuid() {
    try { if (window.crypto && window.crypto.randomUUID) return window.crypto.randomUUID(); } catch (e) {}
    /* fallback v4 */
    return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, function (c) {
      var r = Math.random() * 16 | 0, v = c === 'x' ? r : (r & 0x3 | 0x8);
      return v.toString(16);
    });
  }

  /* تغيّرُ الطابور يُبلَّغ للتبويبات الأخرى كي تحدّث شارتها (التصريف يجري بتبويب واحد) */
  var _bc = null;
  try {
    if (typeof window.BroadcastChannel === 'function') {
      _bc = new window.BroadcastChannel('sydent-outbox');
      _bc.onmessage = function (ev) {
        var d = ev && ev.data;
        if (d && typeof d === 'object' && d.swr) { _swrDirty[d.swr] = Date.now(); return; }
        outboxNotify(true);
      };
    }
  } catch (e) { _bc = null; }
  function outboxNotify(fromOtherTab) {
    if (!fromOtherTab && _bc) { try { _bc.postMessage(1); } catch (e) {} }
    outboxAll().then(function (rows) {
      var pending = 0, failed = 0;
      rows.forEach(function (r) {
        if (r.status === 'failed') { if (r.table !== 'audit_log') failed++; }   /* سجل تدقيق فاشل: لا قرار للمستخدم فيه */
        else if (r.table !== 'audit_log') pending++;
      });
      _outboxListeners.forEach(function (fn) { try { fn(pending, failed); } catch (e) {} });
    });
  }
  /* ── مزامنة بالخلفية (والتطبيق مغلق) ───────────────────────────────────────
     عند تسجيل عملية بلا اتصال يُطلب من المتصفح «sync» واحد (Background Sync —
     كروم/أندرويد؛ آيفون لا يدعمه)، فيوقظ الـService Worker حين يعود الاتصال ولو كان
     التطبيق مغلقاً. إن وجد تبويباً مفتوحاً أوكل له الرفع (كما اليوم)؛ وإلا رفع بنفسه
     «المواعيد الجديدة وسجل التدقيق فقط» بترتيبها حتى أول عملية لا تخصّه — انظر sw.js.
     ما يحتاجه لذلك يُحفَظ هنا: مفتاح API وتوكن الوصول الحالي وانتهاؤه (ساعة على الأكثر)
     — نسخةٌ مما بـlocalStorage أصلاً، بمخزن الكاش نفسه فيمسحها كل خروج (wipeCache)،
     ولا يُحفَظ توكن التجديد إطلاقاً (الـWorker لا يجدّد جلسة). */
  var BG_TAG = 'sydent-outbox';
  function bgArm(uid, apikey) {
    try {
      var raw = JSON.parse(window.localStorage.getItem('sydent.auth') || 'null');
      var sess = (raw && raw.user) ? raw : (raw && raw.currentSession) ? raw.currentSession : (raw && raw.session) ? raw.session : null;
      if (!sess || !sess.access_token || !sess.user || sess.user.id !== uid) return;
      idbPut({ k: '__bg|' + uid, savedAt: Date.now(), uid: uid, apikey: apikey || '',
               token: sess.access_token, exp: parseInt(sess.expires_at, 10) || 0 });
      var sw = window.navigator && window.navigator.serviceWorker;
      if (sw && sw.ready && typeof sw.ready.then === 'function') {
        sw.ready.then(function (reg) { if (reg && reg.sync && reg.sync.register) return reg.sync.register(BG_TAG); })
          .catch(function () {});
      }
    } catch (e) {}
  }
  /* سطرُ سجلٍّ لم يصل (انقطاعٌ بعد حفظ الفعل) — يُرفع مع الطابور. true = حُفظ على الجهاز */
  function queueLog(row) {
    var uid = currentUid(), base = window.sb && window.sb.supabaseUrl;
    if (!uid || !base || !row || row.owner_id !== uid) return Promise.resolve(false);
    return outboxAdd({ uid: uid, method: 'POST', table: 'audit_log', url: String(base).replace(/\/+$/, '') + '/rest/v1/audit_log', body: JSON.stringify(row),
      headers: { ct: 'application/json', prefer: 'return=minimal', accept: null }, createdAt: Date.now(), attempts: 0, status: 'pending' })
      .then(function () { return true; }, function () { return false; });
  }
  function outboxAdd(rec) {
    return idbOpen().then(function (db) {
      return new Promise(function (resolve, reject) {
        try {
          var t = db.transaction(OUTBOX, 'readwrite');
          t.objectStore(OUTBOX).add(rec);
          t.oncomplete = function () { resolve(true); };
          t.onerror = function () { reject(t.error); };
          t.onabort = function () { reject(t.error || new Error('abort')); };
        } catch (e) { reject(e); }
      });
    }).then(function (ok) { outboxNotify(); return ok; });
  }
  function outboxAll() {
    return idbSettle(idbOpen().then(function (db) {
      return new Promise(function (resolve) {
        try {
          var r = db.transaction(OUTBOX, 'readonly').objectStore(OUTBOX).getAll();
          r.onsuccess = function () {
            var rows = r.result || [];
            rows.sort(function (a, b) { return (a.createdAt || 0) - (b.createdAt || 0); });
            resolve(rows);
          };
          r.onerror = function () { resolve([]); };
        } catch (e) { resolve([]); }
      });
    }), IDB_READ_MS, []);
  }
  function outboxDelete(id) {
    return idbOpen().then(function (db) {
      return new Promise(function (resolve) {
        try {
          var t = db.transaction(OUTBOX, 'readwrite');
          t.objectStore(OUTBOX).delete(id);
          t.oncomplete = function () { resolve(true); };
          t.onerror = function () { resolve(false); };
        } catch (e) { resolve(false); }
      });
    }).catch(function () { return false; });
  }
  function outboxMark(rec) {
    return idbOpen().then(function (db) {
      return new Promise(function (resolve) {
        try {
          var t = db.transaction(OUTBOX, 'readwrite');
          t.objectStore(OUTBOX).put(rec);
          t.oncomplete = function () { resolve(true); };
          t.onerror = function () { resolve(false); };
        } catch (e) { resolve(false); }
      });
    }).catch(function () { return false; });
  }

  function idFromUrl(url) {
    try {
      var q = url.split('?')[1] || '';
      var m = /(^|&)id=eq\.([^&]+)/.exec(q);
      return m ? decodeURIComponent(m[2]) : null;
    } catch (e) { return null; }
  }
  function tableFromUrl(url) {
    var m = OUTBOX_TABLES_RE.exec(url);
    return m ? m[1] : null;
  }

  /* ردّ مخلَّق يطابق دلالة PostgREST كي تكمل مسارات الحفظ القائمة كما هي:
     POST→201 · PATCH→200/204 · DELETE→204؛ representation تُعاد صدىً للحمولة
     (+id المحقون) بشكل كائن أو مصفوفة حسب Accept (single مقابل قائمة). */
  function synthWriteResponse(method, prefer, accept, echoRows, patchedId) {
    var wantsRep = (prefer || '').indexOf('return=representation') !== -1;
    var wantsObj = (accept || '').indexOf('vnd.pgrst.object') !== -1;
    var status = method === 'POST' ? 201 : (wantsRep ? 200 : 204);
    if (!wantsRep) {
      return new Response(null, { status: status === 201 ? 201 : 204,
        headers: { 'X-SyDent-Offline-Queued': '1' } });
    }
    var rows = echoRows || [];
    if (method === 'PATCH' && patchedId && rows.length) rows[0].id = rows[0].id || patchedId;
    var body = JSON.stringify(wantsObj ? (rows[0] || {}) : rows);
    return new Response(body, { status: status,
      headers: { 'Content-Type': 'application/json', 'X-SyDent-Offline-Queued': '1' } });
  }

  /* تراكب عمليات الطابور فوق قراءات المواعيد المكاشة — كي تظهر الكتابات
     الأوفلاين فوراً بالقوائم/الروزنامة بعد إعادة التحميل من الكاش. */
  function rowPassesFilters(row, url, uid) {
    try {
      var q = url.split('?')[1] || '';
      var parts = q.split('&');
      for (var i = 0; i < parts.length; i++) {
        var kv = parts[i].split('=');
        var col = decodeURIComponent(kv[0] || '');
        var val = decodeURIComponent(kv.slice(1).join('=') || '');
        if (!col || col === 'select' || col === 'order' || col === 'limit' || col === 'offset' || col === 'on_conflict') continue;
        var m = /^(eq|neq|gt|gte|lt|lte)\.(.*)$/.exec(val);
        if (!m) continue; /* or=/in./بنى معقدة → أظهِر بدل أن تُخفي */
        var have = (col === 'doctor_id') ? (row.doctor_id || uid) : row[col];
        if (have === undefined || have === null) continue;
        var a = String(have), b = m[2];
        var ok = { eq: a === b, neq: a !== b, gt: a > b, gte: a >= b, lt: a < b, lte: a <= b }[m[1]];
        if (!ok) return false;
      }
      return true;
    } catch (e) { return true; }
  }
  function applyOutboxOverlay(bodyText, url, uid, ops, table) {
    try {
      var data = JSON.parse(bodyText);
      var single = !Array.isArray(data);
      var arr = single ? (data ? [data] : []) : data;
      ops.forEach(function (op) {
        if (op.table !== table) return;
        try {
          if (op.method === 'POST') {
            var rows = JSON.parse(op.body || 'null');
            if (!rows) return;
            if (!Array.isArray(rows)) rows = [rows];
            rows.forEach(function (r) {
              if (!r || !r.id) return;
              var exists = arr.some(function (x) { return x && x.id === r.id; });
              if (!exists && !single && rowPassesFilters(r, url, uid)) arr.push(r);
            });
          } else if (op.method === 'PATCH') {
            var pid = idFromUrl(op.url); if (!pid) return;
            var patch = JSON.parse(op.body || '{}');
            for (var i = 0; i < arr.length; i++) {
              if (arr[i] && arr[i].id === pid) {
                for (var k in patch) if (Object.prototype.hasOwnProperty.call(patch, k)) arr[i][k] = patch[k];
              }
            }
          } else if (op.method === 'DELETE') {
            var did = idFromUrl(op.url); if (!did) return;
            for (var j = arr.length - 1; j >= 0; j--) {
              if (arr[j] && arr[j].id === did) arr.splice(j, 1);
            }
          }
        } catch (e) {}
      });
      return JSON.stringify(single ? (arr[0] || null) : arr);
    } catch (e) { return bodyText; }
  }

  /* ── التصريف (drain): إعادة تشغيل الطابور بالترتيب عند عودة النت ──────────
     الترويسات تُعاد بناؤها بجلسة اللحظة (لا توكنات مخزّنة قديمة)؛
     idempotency: insert بـUUID عميلي → 409 تكرار المفتاح الأساسي = «تمّ»؛ كل 4xx
     أخرى (RLS/قيود/409 مفتاح أجنبي) → توسم failed وتبقى للمراجعة؛ فشل شبكة →
     إيقاف وإبقاء. */
  /* v363 — الاشتراك غير الكامل يوقف الطابور ولا يستهلكه: الكتابةُ سترفضها RLS (M141)،
     ومحاولتُها كانت تحرق المحاولات الخمس ثم يُكنَس ما كُتب أوفلاين بعد 7 أيام — حتى لو
     جدّد المالك. الآن ينتظر الطابور التجديد بلا محاولة ولا عدّاد ولا كنس، ويستأنف وحده
     حين يعود المستوى «full». fail-open: تعذّرُ قراءة المستوى ⇒ تصريفٌ عادي. */
  var _pausedSub = false;
  function subNotFull() {
    try {
      var s = window.SyDentSub;
      var lv = s && typeof s.level === 'function' ? s.level() : null;
      return !!lv && lv !== 'full';
    } catch (e) { return false; }
  }
  function drain() {
    var s = window.SyDentSub;
    if (!s || typeof s.load !== 'function') return drainOnce();
    return Promise.resolve(s.load()).then(function (st) {
      if (st && st.level && st.level !== 'full') {
        _pausedSub = true;
        outboxNotify();
        return { synced: 0, failed: 0, paused: 'subscription' };
      }
      _pausedSub = false;
      return drainOnce();
    }, function () { return drainOnce(); });
  }
  /* ── تصريف واحد عبر كل التبويبات ─────────────────────────────────────────
     _draining يحرس التبويب نفسه فقط: تبويبان مفتوحان كانا يعيدان تشغيل الطابور
     نفسه بالتوازي (حدث online يصل الاثنين) فتُرسَل كل عملية مرتين — المواعيد
     والدفعات يحميها المعرّف المحقون، وسجل التدقيق يتكرر. قفل Web Locks بنمط
     ifAvailable: من لم يأخذه يخرج فوراً (التبويب الآخر يصرّف)، ويتحرّر القفل
     تلقائياً بانتهاء التصريف أو إغلاق التبويب. متصفح بلا Web Locks = السلوك السابق. */
  var DRAIN_LOCK = 'sydent-outbox-drain';
  function drainOnce() {
    var L = null;
    try { L = window.navigator && window.navigator.locks; } catch (e) {}
    if (!L || typeof L.request !== 'function') return drainNow();
    try {
      return Promise.resolve(L.request(DRAIN_LOCK, { ifAvailable: true }, function (lock) {
        if (!lock) return { synced: 0, failed: 0, busy: true };
        return drainNow();
      })).catch(function () { return { synced: 0, failed: 0 }; });
    } catch (e) { return drainNow(); }
  }

  /* جسم خطأ PostgREST: {code, message, details} — يُقرأ دفاعياً ويُقصّ */
  function pgError(txt) {
    try {
      var j = JSON.parse(txt || 'null') || {};
      return {
        code: typeof j.code === 'string' ? j.code.slice(0, 12) : '',
        message: typeof j.message === 'string' ? j.message.slice(0, 180) : '',
        details: typeof j.details === 'string' ? j.details.slice(0, 180) : ''
      };
    } catch (e) { return { code: '', message: '', details: '' }; }
  }
  /* 409 يعيده PostgREST لتكرار المفتاح (23505) ولخرق المفتاح الأجنبي (23503) معاً.
     «تمّ» = حالة واحدة حصراً: إدراجٌ بمعرّف uuid حقنّاه نحن وجده السيرفر موجوداً على
     المفتاح الأساسي — أي أن محاولةً سابقة لهذه العملية نفسها وصلت. كل 409 آخر
     (مريض/علاج/كرسي حُذف من جهاز آخر · قيد فريد غير المفتاح) فشلٌ يبقى للمراجعة —
     كان يُحسب نجاحاً فتُحذف الدفعة أو الموعد من الطابور وتظهر «تمت المزامنة». */
  /* سطرُ السجل يحمل معرّفه من logAudit (بلا معرّف ⇒ لا يُعرف أنه نفسُه) */
  function logHasId(rec) { try { return rec.table === 'audit_log' && !!JSON.parse(rec.body || 'null').id; } catch (e) { return false; } }
  function isOwnDuplicate(rec, info) {
    if (!rec || rec.method !== 'POST' || !(UUID_INJECT_TABLES[rec.table] || logHasId(rec))) return false;
    if (!info || info.code !== '23505') return false;
    return info.message.indexOf('"' + rec.table + '_pkey"') !== -1 || /^Key \(id\)=/.test(info.details);
  }
  /* ── كشف التعارض: موعدٌ عُدّل أو حُذف بلا اتصال وقد غيّره جهازٌ آخر بالأثناء ────────
     كان آخرُ من يرفع يكتب فوق الآخر بصمت، وتعديلُ موعدٍ حذفه غيرُك يُحسب «تمّ» وهو لم
     يغيّر شيئاً. الآن:
     • عند الحفظ بلا اتصال تُحفَظ مع العملية قيمُ الأعمدة المعدَّلة «كما رآها المستخدم»
       (آخر نسخة مكاشة للصف + ما طُوبِر عليه قبلها) — seenRow.
     • قبل الرفع يُقرأ الصف من الخادم: غائب ⇒ تعديله تعارض «حُذف» (وحذفه = تمّ)؛ قيمةُ
       عمودٍ تغيّرت عمّا رآه المستخدم ولا تساوي ما يريده ⇒ تعارض «عُدّل». التعارض لا يُرفع
       ولا يُعاد تلقائياً: يظهر بنافذة «عمليات لم تُرفع» ليختار صاحبه (تطبيق تعديلي / ترك
       نسخة الخادم). اختياره «تطبيق» يرفع بلا فحص (force).
     فشل القراءة شبكياً يوقف التصريف؛ ردٌّ غير ناجح منها = الرفع كما كان (لا حبس). */
  function seenRow(uid, table, id) {
    return pfAllKeys().then(function (keys) {
      var mine = keys.filter(function (k) {
        return typeof k === 'string' && k.indexOf(uid + '|') === 0 && k.indexOf('/rest/v1/' + table) !== -1;
      }).slice(0, 80);
      var found = null, at = -1, chain = Promise.resolve();
      mine.forEach(function (k) {
        chain = chain.then(function () {
          return idbGet(k).then(function (rec) {
            if (!rec || (rec.savedAt || 0) <= at) return;
            try {
              var d = JSON.parse(rec.body);
              (Array.isArray(d) ? d : [d]).forEach(function (r) { if (r && r.id === id) { found = r; at = rec.savedAt || 0; } });
            } catch (e) {}
          });
        });
      });
      return chain.then(function () {
        if (!found) return null;
        return outboxAll().then(function (ops) {
          ops.forEach(function (o) {
            if (!o || o.uid !== uid || o.table !== table || o.method !== 'PATCH' || idFromUrl(o.url) !== id) return;
            try { var p = JSON.parse(o.body || '{}'); for (var c in p) if (Object.prototype.hasOwnProperty.call(p, c)) found[c] = p[c]; } catch (e) {}
          });
          return found;
        });
      });
    }).catch(function () { return null; });
  }
  function sameVal(a, b) {
    if (a == null || a === '') return b == null || b === '';
    if (b == null || b === '') return false;
    var x = String(a), y = String(b);
    if (/^\d\d:\d\d/.test(x) && /^\d\d:\d\d/.test(y)) return x.slice(0, 5) === y.slice(0, 5);   /* 10:00 = 10:00:00 */
    return x === y;
  }
  function sameDeep(a, b) {                 /* مصفوفة/كائن (medical_flags) يُقارَنان بنصّهما */
    if ((a && typeof a === 'object') || (b && typeof b === 'object')) {
      try { return JSON.stringify(a == null ? null : a) === JSON.stringify(b == null ? null : b); } catch (e) { return false; }
    }
    return sameVal(a, b);
  }
  function conflictCheck(rec, auth) {
    if (!rec || (rec.table !== 'appointments' && rec.table !== 'patients' && rec.table !== 'ledger_sessions') || rec.force) return Promise.resolve('ok');
    if (rec.method !== 'PATCH' && rec.method !== 'DELETE') return Promise.resolve('ok');
    var id = idFromUrl(rec.url);
    if (!id) return Promise.resolve('ok');
    var cols = rec.base ? Object.keys(rec.base) : [];
    if (rec.method === 'DELETE' && !cols.length) return Promise.resolve('ok');
    var h = { Accept: 'application/json' };
    for (var k in auth) h[k] = auth[k];
    return window.fetch(rec.url.split('?')[0] + '?id=eq.' + encodeURIComponent(id) + '&select=' + ['id'].concat(cols).join(','),
      { method: 'GET', headers: h }).then(function (res) {
      if (res.status === 401) throw new Error('auth-401');
      if (!res.ok) return 'ok';
      return res.json().then(function (rows) {
        if (!Array.isArray(rows)) return 'ok';
        if (!rows.length) return rec.method === 'DELETE' ? 'done' : 'gone';
        var srv = rows[0], patch = {};
        if (rec.method === 'PATCH') { try { patch = JSON.parse(rec.body || '{}') || {}; } catch (e) {} }
        for (var i = 0; i < cols.length; i++) {
          var c = cols[i];
          if (!sameDeep(srv[c], rec.base[c]) && !(rec.method === 'PATCH' && sameDeep(srv[c], patch[c]))) return 'changed';
        }
        return 'ok';
      }, function () { return 'ok'; });
    });
  }

  /* رقم ملف المريض المسجَّل بلا اتصال: الصفحة تعطيه رقماً مؤقتاً (أعلى رقم تعرفه + 1) قد
     يكون أخذه جهازٌ آخر، والقاعدة تمنع التكرار (فهرس فريد). فقبل الرفع يُطلب الرقم من
     عدّاد الخادم الذرّي نفسه الذي تستعمله الصفحة أونلاين (next_patient_seq) ويُكتب مكان
     المؤقت — مرةً واحدة للعملية. فشل شبكة = يُرمى فيتوقف التصريف ويبقى كل شيء؛ ردٌّ غير
     ناجح من العدّاد = الرفع بالرقم المؤقت كما تفعل الصفحة عند تعذّر العدّاد. */
  function allocPatientSeq(rec, auth) {
    if (!rec || rec.table !== 'patients' || rec.method !== 'POST' || rec.seqDone) return Promise.resolve();
    var parsed, rows;
    try { parsed = JSON.parse(rec.body || 'null'); rows = Array.isArray(parsed) ? parsed : [parsed]; } catch (e) { return Promise.resolve(); }
    if (!rows.length || !rows[0]) return Promise.resolve();
    var h = { 'Content-Type': 'application/json' };
    for (var k in auth) h[k] = auth[k];
    return window.fetch(rec.url.split('/rest/v1/')[0] + '/rest/v1/rpc/next_patient_seq', {
      method: 'POST', headers: h, body: JSON.stringify({ n: rows.length })
    }).then(function (res) {
      if (res.status === 401) throw new Error('auth-401');
      if (!res.ok) return;
      return res.json().then(function (end) {
        end = parseInt(end, 10);
        if (!(end >= rows.length)) return;
        rows.forEach(function (r, i) {
          var n = String(end - rows.length + 1 + i);
          while (n.length < 3) n = '0' + n;
          r.local_id = 'P' + n;
        });
        rec.body = JSON.stringify(Array.isArray(parsed) ? rows : rows[0]);
        rec.seqDone = true;
        return outboxMark(rec);
      });
    });
  }
  function drainNow() {
    if (_draining) return Promise.resolve({ synced: 0, failed: 0 });
    if (window.navigator && window.navigator.onLine === false) return Promise.resolve({ synced: 0, failed: 0 });
    if (typeof _getAuthHeaders !== 'function') return Promise.resolve({ synced: 0, failed: 0 });
    _draining = true;
    var uid = currentUid();
    var synced = 0, failed = 0, logs = { synced: 0, failed: 0 }, syncedRecs = [];
    return outboxAll().then(function (rows) {
      rows = rows.filter(function (r) { return r && r.uid === uid; }); /* عزل المستخدمين */
      var chain = Promise.resolve();
      rows.forEach(function (rec) {
        chain = chain.then(function () {
          if (rec.status === 'failed' && (rec.attempts || 0) >= 5) {
            /* كنّاس: سجل التدقيق وحده (تتبّعي) يُسقَط بعد 7 أيام. موعدٌ أو دفعةٌ فاشلة
               لا تُحذف آلياً أبداً — كانت تُكنَس بصمت بعد أسبوع؛ الآن تبقى ظاهرةً بنافذة
               «عمليات لم تُرفع» حتى يعيد صاحبها المحاولة أو يحذفها بنفسه. */
            if (rec.table === 'audit_log' && Date.now() - (rec.createdAt || 0) > 7 * 24 * 3600 * 1000) {
              console.warn('[SyDentOffline] dropping permanently-failed op (>7d):', rec.method, rec.table, rec.lastError);
              return outboxDelete(rec.id);
            }
            return;
          }
          return Promise.resolve(_getAuthHeaders()).then(function (auth) {
            return allocPatientSeq(rec, auth).then(function () { return conflictCheck(rec, auth); })
              .then(function (verdict) { return { auth: auth, verdict: verdict }; });
          }).then(function (pre) {
            if (pre.verdict === 'done') {            /* حذفُ موعدٍ سبق حذفه: لا شيء يُرفع */
              synced++;
              return outboxDelete(rec.id);
            }
            if (pre.verdict !== 'ok') return conflicted(rec, pre.verdict);
            var auth = pre.auth;
            var headers = {};
            for (var k in auth) headers[k] = auth[k];
            if (rec.headers) {
              if (rec.headers.ct) headers['Content-Type'] = rec.headers.ct;
              if (rec.headers.prefer) headers['Prefer'] = rec.headers.prefer;
              if (rec.headers.accept) headers['Accept'] = rec.headers.accept;
            }
            return window.fetch(rec.url, {
              method: rec.method, headers: headers,
              body: rec.method === 'DELETE' ? undefined : (rec.body || undefined)
            }).then(function (res) {
              var done = function () {
                synced++; if (rec.table === 'audit_log') logs.synced++;
                syncedRecs.push({ table: rec.table, method: rec.method, url: rec.url, body: rec.body });
                return outboxDelete(rec.id);
              };
              if (res.ok) return done();
              if (res.status === 401) { throw new Error('auth-401'); } /* جلسة — أوقف وأبقِ */
              /* v363: انتهى الاشتراك أثناء التصريف ⇒ أوقف وأبقِ (بلا عدّاد) */
              if ((res.status === 403 || res.status === 401) && subNotFull()) { _pausedSub = true; throw new Error('subscription-paused'); }
              return res.text().catch(function () { return ''; }).then(function (txt) {
                var info = pgError(txt);
                /* 409 = «تمّ» فقط حين يكون تكرارَ هذه العملية نفسها (انظر isOwnDuplicate) */
                if (res.status === 409 && isOwnDuplicate(rec, info)) return done();
                failed++; if (rec.table === 'audit_log') logs.failed++;
                rec.status = 'failed'; rec.attempts = (rec.attempts || 0) + 1;
                rec.lastError = 'HTTP ' + res.status + (info.code ? ' · ' + info.code : '') + (info.message ? ' · ' + info.message : '');
                console.warn('[SyDentOffline] drain op failed:', rec.method, rec.table, rec.lastError);
                return outboxMark(rec);
              });
            });
          });
        });
      });
      return chain;
    }).catch(function (e) {
      /* شبكة/جلسة — أبقِ الطابور كما هو، محاولة لاحقة */
      console.warn('[SyDentOffline] drain paused:', e && e.message);
    }).then(function () {
      _draining = false;
      if (syncedRecs.length && typeof _onSynced === 'function') {
        try { _onSynced(syncedRecs); } catch (e) {}
      }
      outboxNotify();
      return { synced: synced, failed: failed, logs: logs };   /* logs: ما كان منها أسطرَ سجل — لا يُحسب بالرسالة */
    });
      /* تعارض: لا يُرفع ولا يُعاد تلقائياً (attempts=5) — يبقى لقرار صاحبه بنافذة المراجعة */
    function conflicted(rec, verdict) {
      failed++;
      rec.status = 'failed'; rec.attempts = 5;
      rec.lastError = 'CONFLICT ' + verdict;
      console.warn('[SyDentOffline] drain conflict:', rec.method, rec.table, verdict);
      return outboxMark(rec);
    }
}

  /* ── مراجعة الطابور: عرض عمليات المستخدم الحالي + إعادة محاولة + حذف ──────
     تُعرَض نسخٌ مختصرة (لا ترويسات ولا رابط)؛ والتعديل محصور بعمليات صاحب الجلسة. */
  function outboxList() {
    var uid = currentUid();
    return outboxAll().then(function (rows) {
      return rows.filter(function (r) { return r && uid && r.uid === uid; }).map(function (r) {
        var row = null;
        try { var b = JSON.parse(r.body || 'null'); row = Array.isArray(b) ? (b[0] || null) : b; } catch (e) {}
        return { id: r.id, table: r.table, kind: r.table === 'ledger_sessions' ? 'session-note' : r.table, method: r.method, status: r.status || 'pending',
                 attempts: r.attempts || 0, createdAt: r.createdAt || 0, lastError: r.lastError || '', row: row, who: r.who || '' };
      });
    });
  }
  function outboxOwn(id) {
    var uid = currentUid();
    return outboxAll().then(function (rows) {
      for (var i = 0; i < rows.length; i++) if (rows[i] && rows[i].id === id && uid && rows[i].uid === uid) return rows[i];
      return null;
    });
  }
  function outboxRetry(id, force) {
    return outboxOwn(id).then(function (rec) {
      if (!rec) return { synced: 0, failed: 0 };
      rec.status = 'pending'; rec.attempts = 0; rec.lastError = '';
      if (force) rec.force = true;           /* «تطبيق تعديلي»: يُرفع بلا فحص تعارض */
      return outboxMark(rec).then(function () { return drain(); });
    });
  }
  function outboxDiscard(id) {
    return outboxOwn(id).then(function (rec) {
      if (!rec) return false;
      return outboxDelete(rec.id).then(function (ok) { outboxNotify(); return ok; });
    });
  }

  /* ── شريط «البيانات حتى آخر مزامنة» ──────────────────────────────────
     يظهر حين تُنقذ قراءةٌ بالكاش والمتصفّح يظنّ نفسه متصلاً (شريط الانقطاع
     الأحمر صامتٌ حينها لأنه معلَّق بـonLine===false)، فرقمٌ مالي قديم بلا
     إعلانٍ عن قدمه هو صنف «رقم صحيح بنطاق خاطئ». يشفى ذاتياً: أول قراءة
     شبكة ناجحة تُخفيه، وكذلك الانتقال لانقطاعٍ صريح كي لا يتراكب مع الأحمر. */
  var STALE_ID = 'sydent-stale-banner';
  var EXPIRED_TXT = '🔒 مضى أكثر من 14 يوماً بلا اتصال — اتصل بالإنترنت لعرض البيانات';
  function staleBarShow(expired) {
    try {
      var b = document.getElementById(STALE_ID);
      if (!b) {
        b = document.createElement('div');
        b.id = STALE_ID;
        b.setAttribute('role', 'status');
        b.setAttribute('aria-live', 'polite');
        b.style.cssText =
          'position:fixed;top:0;left:0;right:0;z-index:2147482999;' +
          'direction:rtl;font-family:inherit;font-size:13px;font-weight:700;' +
          'line-height:1.4;text-align:center;padding:7px 14px;color:#1f2937;' +
          'background:#fde68a;border-bottom:1px solid #d97706;';
        (document.body || document.documentElement).appendChild(b);
      }
      b.textContent = expired ? EXPIRED_TXT
        : '\u26A0\uFE0F \u0627\u0644\u0634\u0628\u0643\u0629 \u0628\u0637\u064A\u0626\u0629 \u2014 ' +
          '\u0627\u0644\u0628\u064A\u0627\u0646\u0627\u062A \u0627\u0644\u0645\u0639\u0631\u0648\u0636\u0629 \u062D\u062A\u0649 \u0622\u062E\u0631 \u0645\u0632\u0627\u0645\u0646\u0629';
      /* انتهاء المدة يقع والجهاز بلا اتصال، أي والشريط الأحمر ظاهر بنفس الموضع —
         رسالته أدقّ (السبب والحل) فتعلوه؛ شريط «الشبكة بطيئة» يبقى تحته كما كان. */
      b.style.zIndex = expired ? '2147483001' : '2147482999';
      b.style.display = 'block';
    } catch (e) {}
  }
  function staleBarHide() {
    try {
      var b = document.getElementById(STALE_ID);
      if (b) b.style.display = 'none';
    } catch (e) {}
  }
  try { window.addEventListener('offline', staleBarHide); } catch (e) {}

  /* ── كتابة والاتصال قائم: معرّف عميلي + مهلة + إعادة محاولة بلا تكرار ──────
     الحالة المستهدفة «اتصال قائم وإنترنت ميت»: طلب الحفظ يعلَق بلا رفض فيدور الزر
     بلا نهاية، وإن وصل الطلب وضاع ردّه ثم أعاد المستخدم المحاولة تكرّر الموعد أو الدفعة.
     • إدراجات المواعيد والدفعات (إدراج صِرف، بلا upsert) تحمل معرّفاً uuid من العميل —
       نفس ما يفعله مسار الأوفلاين منذ Phase 2. إن فشلت المحاولة شبكياً (النتيجة مجهولة)
       تُحفَظ معرّفاتها بالذاكرة 10 دقائق مفهرسةً ببصمة الحمولة؛ إعادةُ نفس الحمولة
       تُرسَل بالمعرّفات نفسها: وصلت الأولى؟ يردّ الخادم 409 على المفتاح الأساسي فنعيد
       للصفحة الصفّ المحفوظ فعلاً كنجاح. لم تصل؟ تُدرَج الآن. بعد أي نجاح تُمحى الذاكرة،
       فدفعتان متطابقتان مقصودتان تبقيان دفعتين.
     • كتابات جداول الطابور (مواعيد: إنشاء/تعديل/حذف · دفعات: إنشاء) تُقطع بعد
       WRITE_TIMEOUT_MS برسالة واضحة — آمنٌ لأن إعادتها لا تكرّر شيئاً.
     • أي كتابة جدول تتأخر SLOW_NOTICE_MS: تنبيه «الشبكة بطيئة» بلا قطع.
     لا يمسّ التوزيع المالي ولا RPC ولا القراءة؛ وأي خلل داخلي = الطلب الأصلي كما هو. */
  /* ── قوائم مرجعية ثابتة: عرض فوري من الكاش + تحديث بالخلفية ───────────────
     جداول إعداد غير مالية تُقرأ بكل صفحة تقريباً ولا تتغيّر إلا من الإعدادات: نسخةٌ
     عمرها أقل من SWR_MAX_AGE_MS تُعاد فوراً والشبكة تحدّثها بالخلفية للطلب التالي.
     • القائمة حصرية ومقصودة: لا جدول يدخل حساباً مالياً (الأسعار · حصص الأطباء ·
       إعدادات العملة · الجلسات · الدفعات) ولا جدول بوابة (الاشتراك · الصلاحيات) —
       هذه تبقى من الخادم أولاً دائماً.
     • أي كتابة على الجدول من هذا التبويب أو تبويب آخر تُبطل نسخه — عند انطلاقها
       وعند انتهائها (قراءةٌ بدأت أثناء الحفظ قد تسبق اعتماده) — فالصفحة حين تعيد
       القراءة بعد الحفظ تأخذ من الخادم. جهاز آخر: أقصى تأخّر = عمر النسخة. */
  var SWR_TABLES_RE = /\/rest\/v1\/(appointment_types|operatories|wa_message_templates|expense_categories)(\?|$)/;
  var SWR_MAX_AGE_MS = 5 * 60 * 1000;
  var _swrDirty = {};
  function swrTable(url) { var m = SWR_TABLES_RE.exec(url); return m ? m[1] : null; }
  function swrInvalidate(table, fromOtherTab) {
    _swrDirty[table] = Date.now();
    if (!fromOtherTab && _bc) { try { _bc.postMessage({ swr: table }); } catch (e) {} }
  }
  var WRITE_TIMEOUT_MS = 25000, SLOW_NOTICE_MS = 10000, RETRY_TTL_MS = 10 * 60 * 1000;
  var _retryIds = {}, _lastSlowToast = 0;
  function shallow(o) { var c = {}; for (var k in (o || {})) c[k] = o[k]; return c; }
  function fingerprint(table, rows) {
    return table + '|' + JSON.stringify(rows.map(function (r) {
      var o = {};
      Object.keys(r).sort().forEach(function (k) { if (k !== 'id' && k !== 'created_at' && k !== 'updated_at') o[k] = r[k]; });
      return o;
    }));
  }
  function isPlainInsert(url, prefer) {
    return url.indexOf('on_conflict=') === -1 && (prefer || '').indexOf('resolution=') === -1;
  }
  /* إدراج المصفوفة يحمل ?columns= بأسماء الأعمدة؛ عمودٌ خارج القائمة يتجاهله الخادم —
     فالمعرّف المحقون يُضاف إليها (وإلا وُلد معرّف آخر على الخادم وانكسرت اللاتكرارية) */
  function withIdColumn(url) {
    return url.replace(/([?&]columns=)([^&]*)/, function (m, a, v) {
      var d; try { d = decodeURIComponent(v); } catch (e) { return m; }
      return d.indexOf('"id"') !== -1 ? m : a + v + encodeURIComponent(',"id"');
    });
  }
  function alreadySaved(url, input, init, ids, rows) {
    var prefer = headerOf(input, init, 'prefer'), accept = headerOf(input, init, 'accept');
    if (prefer.indexOf('return=representation') === -1) {
      return Promise.resolve(new Response(null, { status: 201 }));
    }
    var sel = /[?&]select=([^&]*)/.exec(url);
    var getUrl = url.split('?')[0] + '?id=in.(' + ids.join(',') + ')' + (sel ? '&select=' + sel[1] : '');
    var h = {};
    ['apikey', 'authorization', 'accept-profile', 'accept'].forEach(function (n) {
      var v = headerOf(input, init, n); if (v) h[n] = v;
    });
    return netFetch(getUrl, { method: 'GET', headers: h }).then(function (g) {
      if (!g.ok) throw new Error('reread');
      return g.text().then(function (body) {
        /* عدة صفوف: تُعاد بترتيب الإدراج (in.() لا يضمن ترتيباً) */
        if (ids.length > 1) {
          try {
            var arr = JSON.parse(body);
            if (Array.isArray(arr) && arr.every(function (x) { return x && x.id; })) {
              arr.sort(function (a, b) { return ids.indexOf(a.id) - ids.indexOf(b.id); });
              body = JSON.stringify(arr);
            }
          } catch (e) {}
        }
        return new Response(body, { status: 201, headers: { 'Content-Type': 'application/json' } });
      });
    }).catch(function () { return synthWriteResponse('POST', prefer, accept, rows, null); });
  }
  /* كتابةٌ انقطعت أو ردّ الخادمُ بخطأه ⇒ إنهاءُ موعدٍ جارٍ لا يُعلَّم تامّاً (SyTail) — الردُّ نفسه يمرّ كما هو */
  function tailWatch(p) {
    return p.then(function (r) { if (r && r.status >= 500 && window.SyTail) window.SyTail.lost(); return r; },
      function (e) { if (window.SyTail) window.SyTail.lost(); throw e; });
  }
  function onlineWrite(input, init, url, method) {
    var st = swrTable(url);
    if (st) swrInvalidate(st);
    var table = tableFromUrl(url);
    /* تعديل صف مريض أونلاين خارج المهلة: كتاباته كثيرة ومتنوعة (المخطط · حالة الدفع · العائلة)
       ضمن تدفقات متعددة الخطوات — لا تُقطع. */
    var guarded = !!(table && table !== 'audit_log' && OUTBOX_METHODS[table] && OUTBOX_METHODS[table][method] &&
                     !((table === 'patients' || table === 'ledger_sessions') && method === 'PATCH'));   /* الجلساتُ كذلك: إكمالٌ · خطةٌ · ربطُ موعد */
    var sendInput = input, sendInit = init, fp = null, ids = null, reused = false, rows = null;
    if (guarded && method === 'POST' && UUID_INJECT_TABLES[table] && typeof input === 'string' &&
        init && typeof init.body === 'string' && isPlainInsert(url, headerOf(input, init, 'prefer'))) {
      try {
        var parsed = JSON.parse(init.body);
        var list = Array.isArray(parsed) ? parsed : [parsed];
        if (list.length && list.every(function (r) { return r && typeof r === 'object' && !Array.isArray(r) && !r.id; })) {
          fp = fingerprint(table, list);
          var mem = _retryIds[fp];
          if (mem && Date.now() - mem.at < RETRY_TTL_MS && mem.ids.length === list.length) { ids = mem.ids; reused = true; }
          else ids = list.map(function () { return uuid(); });
          list.forEach(function (r, i) { r.id = ids[i]; });
          rows = list;
          sendInit = shallow(init);
          sendInit.body = JSON.stringify(Array.isArray(parsed) ? list : list[0]);
          sendInput = withIdColumn(url);
        }
      } catch (e) { fp = null; ids = null; rows = null; reused = false; sendInput = input; sendInit = init; }
    }
    var timer = null, timedOut = false;
    /* حمولة كبيرة (استيراد مرضى · سلسلة طويلة) قد تحتاج أكثر من المهلة على نت بطيء — بلا قطع */
    var small = !(sendInit && typeof sendInit.body === 'string' && sendInit.body.length > 20000);
    if (guarded && small && !(sendInit && sendInit.signal) && typeof AbortController === 'function') {
      var ctrl = new AbortController();
      sendInit = shallow(sendInit); sendInit.signal = ctrl.signal;
      timer = setTimeout(function () { timedOut = true; try { ctrl.abort(); } catch (e) {} }, WRITE_TIMEOUT_MS);
    }
    var slow = setTimeout(function () {
      var now = Date.now();
      if (now - _lastSlowToast < 20000) return;
      _lastSlowToast = now;
      try {
        if (typeof window.showToast === 'function') window.showToast('⏳ الشبكة بطيئة — ما زال الحفظ جارياً', false, 5000);
      } catch (e) {}
    }, SLOW_NOTICE_MS);
    var settle = function () { clearTimeout(timer); clearTimeout(slow); if (st) swrInvalidate(st); };
    return netFetch(sendInput, sendInit).then(function (res) {
      settle();
      if (!fp) return res;
      delete _retryIds[fp];                  /* الخادم أجاب ⇒ لا محاولة مجهولة النتيجة */
      if (reused && res.status === 409) {
        return res.clone().text().catch(function () { return ''; }).then(function (txt) {
          if (!isOwnDuplicate({ method: 'POST', table: table }, pgError(txt))) return res;
          return alreadySaved(url, input, init, ids, rows);   /* المحاولة السابقة وصلت */
        });
      }
      return res;
    }, function (err) {
      settle();
      if (fp) {                              /* النتيجة مجهولة ⇒ الإعادة بنفس المعرّفات */
        var nowF = Date.now();
        for (var k in _retryIds) if (nowF - _retryIds[k].at > RETRY_TTL_MS) delete _retryIds[k];
        _retryIds[fp] = { ids: ids, at: nowF };
      }
      if (timedOut || (err && err.syBlocked)) {   /* v972: طلبٌ لم يُرسَل (جلسةٌ تنتظر التجديد) يأخذ رسالةَ الشبكة نفسها */
        var te = new TypeError('الشبكة لا تستجيب — لم يتأكد الحفظ، أعد المحاولة');
        try { te.name = ''; } catch (e) {}
        throw te;
      }
      throw err;
    });
  }

  function offlineFetch(input, init) {
    var url = urlOf(input);
    var method = methodOf(input, init);
    var isRest = url.indexOf('/rest/v1/') !== -1;
    var isRpc = url.indexOf('/rest/v1/rpc/') !== -1;

    /* Phase 2 — كتابة أثناء انقطاع معروف:
       • appointments/audit_log → طابور outbox + ردّ مخلّق ناجح (المواعيد
         تُحقن بـUUID عميلي فتحمل هويتها النهائية من لحظة الإنشاء).
       • أي جدول آخر → رسالة واضحة ثم نفس فشل الشبكة الطبيعي (الجدار المالي). */
    if (isRest && !isRpc &&
        (method === 'POST' || method === 'PATCH' || method === 'PUT' || method === 'DELETE') &&
        window.navigator && window.navigator.onLine === false) {

      var qTable = tableFromUrl(url);
      if (qTable && !(OUTBOX_METHODS[qTable] && OUTBOX_METHODS[qTable][method])) qTable = null;
      var qUid = qTable ? currentUid() : null;
      if (qTable && qUid) {
        var bodyText = (init && typeof init.body === 'string') ? init.body : null;
        var echoRows = null;
        try {
          if (method === 'POST' && bodyText) {
            var parsed = JSON.parse(bodyText);
            var rows = Array.isArray(parsed) ? parsed : [parsed];
            if (UUID_INJECT_TABLES[qTable]) {
              rows.forEach(function (r) { if (r && !r.id) r.id = uuid(); });
            }
            bodyText = JSON.stringify(Array.isArray(parsed) ? rows : rows[0]);
            echoRows = rows;
            /* created_at للصدى/الترتيب المؤقت فقط — بعد stringify عمداً،
               فلا يدخل الجسد المطابَر (السيرفر يضبط القيمة الحقيقية عند الرفع) */
            try {
              var nowIso = new Date().toISOString();
              rows.forEach(function (r) { if (r && !r.created_at) r.created_at = nowIso; });
            } catch (e) {}
          } else if (method === 'PATCH' && bodyText) {
            var p = JSON.parse(bodyText);
            echoRows = [p && typeof p === 'object' ? JSON.parse(JSON.stringify(p)) : {}];
          }
        } catch (e) { echoRows = null; }

        var rec = {
          uid: qUid, method: method, body: bodyText, table: qTable,
          url: (method === 'POST' && UUID_INJECT_TABLES[qTable]) ? withIdColumn(url) : url,
          headers: {
            ct: headerOf(input, init, 'content-type'),
            prefer: headerOf(input, init, 'prefer'),
            accept: headerOf(input, init, 'accept')
          },
          createdAt: Date.now(), attempts: 0, status: 'pending'
        };
        var withBase = Promise.resolve();
        if (qTable === 'appointments' && (method === 'PATCH' || method === 'DELETE') && idFromUrl(url)) {
          withBase = seenRow(qUid, qTable, idFromUrl(url)).then(function (row) {
            if (!row) return;
            var cols = method === 'PATCH' ? Object.keys((echoRows && echoRows[0]) || {}) : ['date', 'time', 'status'];
            var base = {}, n = 0;
            cols.forEach(function (c) { if (c !== 'id' && Object.prototype.hasOwnProperty.call(row, c)) { base[c] = row[c]; n++; } });
            if (n) rec.base = base;
          }).catch(function () {});
        }
        if (qTable === 'patients' && method === 'PATCH') {
          /* يُطابَر «ما تغيّر فعلاً» فقط (مقارنةً بالصف كما رآه المستخدم)، وبشرط أن يقع كله ضمن
             حقول الهوية والملف الطبي. نموذج البطاقة يرسل حالة الدفع مع كل حفظ: إن لم تتغيّر
             سقطت من الحمولة؛ وإن تغيّرت — أو تغيّر أي حقل خارج القائمة — يُرفض الحفظ كأي
             كتابة تتطلب اتصالاً. بلا صفٍّ مكاش للمقارنة: تُقبل فقط حمولةٌ كلها ضمن القائمة. */
          var pid = idFromUrl(url), patchAll = (echoRows && echoRows[0]) || null;
          withBase = (pid && patchAll ? seenRow(qUid, 'patients', pid) : Promise.reject(REFUSE_OFFLINE)).then(function (row) {
            var keep = {}, base = {}, n = 0;
            Object.keys(patchAll).forEach(function (c) {
              var seen = !!row && Object.prototype.hasOwnProperty.call(row, c);
              if (seen && sameDeep(row[c], patchAll[c])) return;
              keep[c] = patchAll[c]; n++;
              if (seen) base[c] = row[c];
            });
            for (var c in keep) if (!PATIENT_EDIT_COLS[c]) throw REFUSE_OFFLINE;
            if (!n) { rec.noop = true; return; }       /* لا شيء تغيّر: نجاح بلا مطابَرة */
            rec.body = JSON.stringify(keep);
            if (Object.keys(base).length) rec.base = base;
            rec.who = String((row && row.name) || patchAll.name || '');
          });
        }
        if (qTable === 'ledger_sessions' && method === 'PATCH') {
          /* ملاحظةُ جلسةٍ موجودة: notes وحدها، لصفٍّ واحدٍ بمعرّفه رآه المستخدم (أساسُ كشف التعارض عند الرفع).
             حمولةٌ فيها أي حقلٍ آخر، أو بلا معرّف، أو لصفٍّ لم يُقرأ ⇒ رفضٌ كأي كتابةٍ تتطلب اتصالاً. */
          var sid = idFromUrl(url), sPatch = (echoRows && echoRows[0]) || null;
          withBase = (sid && sPatch && Object.keys(sPatch).length ? seenRow(qUid, 'ledger_sessions', sid) : Promise.reject(REFUSE_OFFLINE)).then(function (row) {
            if (!row) throw REFUSE_OFFLINE;
            for (var c in sPatch) if (!SESSION_EDIT_COLS[c]) throw REFUSE_OFFLINE;
            if (sameDeep(row.notes, sPatch.notes)) { rec.noop = true; return; }
            rec.body = JSON.stringify({ notes: sPatch.notes == null ? null : String(sPatch.notes) });
            rec.base = { notes: row.notes == null ? null : row.notes };
            rec.who = String(row.type || row.description || '') + (row.date ? ' · ' + String(row.date).slice(0, 10) : '');
          });
        }
        return withBase.then(function () { return rec.noop ? null : outboxAdd(rec); }).then(function () {
          if (rec.noop) return synthWriteResponse(method, rec.headers.prefer, rec.headers.accept, echoRows, idFromUrl(url));
          bgArm(qUid, headerOf(input, init, 'apikey'));
          var now = Date.now();
          if ((qTable === 'appointments' || qTable === 'ledger_payments' || qTable === 'patients' || qTable === 'ledger_sessions') && now - _lastQueueToast > 2500) {
            _lastQueueToast = now;
            var qMsg = (qTable === 'ledger_payments')
              ? '📴 حُفظت الدفعة بلا اتصال — ستُرفع تلقائياً عند عودة الإنترنت'
              : '📴 حُفظ بلا اتصال — سيُرفع تلقائياً عند عودة الإنترنت';
            try {
              if (typeof window.showToast === 'function') window.showToast(qMsg, false);
            } catch (e) {}
          }
          return synthWriteResponse(method, rec.headers.prefer, rec.headers.accept, echoRows, idFromUrl(url));
        }).catch(function (e) {
          if (e === REFUSE_OFFLINE) return refuseOffline();
          /* فشل الطابور نفسه (IDB محجوب) → سلوك اليوم تماماً */
          return Promise.reject(new TypeError('Failed to fetch'));
        });
      }
      return refuseOffline();
    }

    function refuseOffline() {
      /* رسالة الرفض بالعربي — الصفحات تعرض error.message مباشرة
         (name يُفرَّغ كي لا يسبقها "TypeError:" عند stringify) */
      var fwErr = new TypeError('لا يوجد اتصال بالإنترنت — العملية تتطلب اتصالاً');
      try { fwErr.name = ''; } catch (e) {}
      var now2 = Date.now();
      /* كتابة عرضية داخل تدفقٍ نجح أساسه للتوّ (طابور خلال 1.5ث) —
         ارفضها بصمت كي لا يمحو توستُ الجدار الأحمر رسالةَ النجاح الخضراء
         (مثال: syncPaymentStatus بعد طبخ الدفعة). الرفض نفسه يبقى. */
      if (now2 - _lastWriteToast > 4000 && now2 - _lastQueueToast > 1500) {
        _lastWriteToast = now2;
        /* مؤخَّرة 350ms كي تربح السباق على توست الخطأ الخام من الصفحة
           (showToast عنصر واحد — الأخير يكتب فوق الأول) */
        setTimeout(function () {
          try {
            if (typeof window.showToast === 'function') {
              window.showToast('لا يمكن تنفيذ العملية بلا إنترنت — أعد المحاولة عند عودة الاتصال', true);
            }
          } catch (e) {}
        }, 350);
      }
      return Promise.reject(fwErr);
    }

    /* كتابة جدول والاتصال قائم (الانقطاع المعروف عولج أعلاه) */
    if (isRest && !isRpc && (method === 'POST' || method === 'PATCH' || method === 'PUT' || method === 'DELETE') &&
        !(window.navigator && window.navigator.onLine === false)) {
      var _ow = onlineWrite(input, init, url, method);
      return tableFromUrl(url) === 'audit_log' ? _ow : tailWatch(_ow);
    }

    /* يُكاش فقط: GET على جداول/فيوهات REST (لا rpc، لا auth، لا storage) */
    if (!isRest || isRpc || method !== 'GET') {
      /* انقطاع معروف: افشل فوراً حتى للممرَّر (RPC/HEAD/auth عبر العميل) —
         لا انتظار رفض نظام التشغيل. كان realloc داخل حفظ الدفعة offline
         ينتظر ثواني قبل أن يلتقطه الـcatch غير-القاتل الموجود أصلاً. */
      if (window.navigator && window.navigator.onLine === false &&
          url.indexOf('http') === 0) {
        return Promise.reject(new TypeError('Failed to fetch'));
      }
      if (isRpc) return tailWatch(netFetch(input, init));
      return netFetch(input, init);
    }

    var uid = currentUid();
    var key = uid
      ? [uid, url, headerOf(input, init, 'accept'), headerOf(input, init, 'range')].join('|')
      : null;

    var doNetwork = function () {
      var reqAt = Date.now();                /* لحظة انطلاق الطلب — انظر صلاحية القوائم المرجعية */
      return netFetch(input, init).then(function (res) {
        if (res && res.ok) netSample(Date.now() - reqAt);   /* v1006: زمنُ الردّ عيّنةٌ لقياس بطء الشبكة */
        if (res && res.ok) staleBarHide();   /* الشبكة عادت ⇒ لا ستالة معلنة */
        if (key && res && res.ok) {
          markSeen(uid);                     /* الخادم قبِل الجلسة الآن ⇒ عدّاد الأوفلاين يُصفَّر */
          try {
            var cr = res.headers.get('content-range') || '';
            res.clone().text().then(function (body) {
              idbPut({ k: key, body: body, cr: cr, savedAt: Date.now(), reqAt: reqAt });
            }).catch(function () {});
          } catch (e) {}
        }
        return res;
      });
    };
    var fromCache = function (quiet) {
      if (!key) return Promise.resolve(null);
      if (offlineExpired(uid)) {
        /* تجاوز مدة العمل بلا اتصال: لا شيء يُخدَم، وما على القرص يُمسح. بفرع الإنقاذ
           (الشبكة قائمة لكنها بطيئة) بلا شريط — الطلب نفسه سيصل ويصفّر العدّاد. */
        if (!quiet) staleBarShow(true);
        wipeCache();
        return Promise.resolve(null);
      }
      return idbGet(key).then(function (rec) {
        if (!rec) return synthFromQueue(url, uid, headerOf(input, init, 'accept'));
        if (Date.now() - (rec.savedAt || 0) > CACHE_MAX_AGE_MS) return null;
        /* Phase 2: قراءات المواعيد المكاشة تُراكَب بعمليات الطابور المعلّقة
           لهذا المستخدم — فالموعد المحفوظ/المعدَّل/المحذوف offline يظهر فوراً */
        var ovTable = tableFromUrl(url);
        if (ovTable && OVERLAY_TABLES[ovTable]) {
          return outboxAll().then(function (ops) {
            ops = ops.filter(function (o) { return o && o.uid === uid; });
            var body = ops.length ? applyOutboxOverlay(rec.body, url, uid, ops, ovTable) : rec.body;
            return cachedResponse({ body: body, cr: rec.cr });
          });
        }
        return cachedResponse(rec);
      });
    };

    /* offline معروف → الكاش أولاً؛ وعند الغياب افشل فوراً (لا انتظار رفض
       نظام التشغيل — كان يبطّئ الحفظ ثواني). أونلاين → شبكة أولاً والكاش
       فقط عند رفضها. فشل API حقيقي أونلاين (4xx/5xx) يمرّ كما هو. */
    if (window.navigator && window.navigator.onLine === false) {
      return fromCache().then(function (hit) {
        if (hit) return hit;
        return Promise.reject(new TypeError('Failed to fetch'));
      });
    }
    /* قائمة مرجعية ثابتة ولها نسخة حديثة غير مُبطَلة ⇒ فوراً، والشبكة بالخلفية */
    var swrT = key ? swrTable(url) : null;
    if (swrT) {
      return idbGet(key).then(function (rec) {
        var age = rec ? Date.now() - (rec.savedAt || 0) : Infinity;
        /* صالحة فقط إن «انطلق» طلبها بعد آخر كتابة على الجدول: طلبٌ انطلق قبل الحفظ
           ووصل بعده يحمل بيانات ما قبل الحفظ ولو كان ختم حفظه أحدث */
        if (rec && age >= 0 && age < SWR_MAX_AGE_MS && (rec.reqAt || 0) > (_swrDirty[swrT] || 0) && !offlineExpired(uid)) {
          doNetwork().catch(function () {});
          return cachedResponse(rec);
        }
        return networkFirst();
      });
    }
    return networkFirst();

    function networkFirst() {
    /* فرع الشبكة = السلوك السابق حرفياً (نجاح يمرّ · رفض يسقط للكاش ثم يرمي).
       وفرع الإنقاذ يضاف فوقه: بعد NET_RESCUE_MS تُخدَم النسخة المكاشة إن
       وُجدت، وبلا نسخة يبقى معلَّقاً أبداً فلا يفوز بالسباق ⇒ صفر انحدار. */
    var netDone = false, rescued = false, servedP = null;
    /* v1006: عُرضت نسخةٌ محفوظة ثم وصل الحقيقي ⇒ تُحدَّث الصفحة. مراجعة 15/12: فقط إن اختلف الحقيقي عمّا عُرض —
       وإلا فعلى شبكةٍ بطيئةٍ دائماً كان الإيقاظُ يُعيد القراءات، فتُنقَذ ثانيةً من نسخةٍ هي نفسُ الجواب، فإيقاظٌ جديد
       كلَّ 45 ثانية بلا نهاية (حلقةُ تحديثٍ تستهلك البيانات). وجوابُ إعادة المحاولة (10/25 ث) يُعامَل بالمثل. */
    function lateAnswer(res) {
      if (!rescued || !servedP || !res || !res.ok) return;
      try {
        Promise.all([servedP, res.clone().text()]).then(function (t) {
          if (t[0] !== t[1]) wakeAfterRescue();
        }, function () {});
      } catch (e) {}
    }
    var netBranch = doNetwork().then(function (res) {
      netDone = true;
      lateAnswer(res);
      return res;
    }, function (err) {
      netDone = true;
      return fromCache().then(function (hit) {
        if (hit && err && err.syBlocked) staleBarShow();   /* v972: نسخةٌ محفوظة لأن الجلسة تنتظر التجديد — يُعلَن كالشبكة البطيئة */
        if (hit) return hit;
        throw err;
      });
    });
    var rescueBranch = new Promise(function (r) { setTimeout(r, rescueMs()); })
      .then(function () {
        if (netDone) return new Promise(function () {});
        return fromCache(true).then(function (hit) {
          if (!hit || netDone) return new Promise(function () {});
          rescued = true; _lastRescueAt = Date.now();
          try { servedP = hit.clone().text(); } catch (eC) { servedP = null; }
          staleBarShow();
          return hit;
        });
      });
    var never = new Promise(function () {});
    var retryBranches = NET_RETRY_AT_MS.map(function (ms) {
      return new Promise(function (r) { setTimeout(r, ms); }).then(function () {
        if (netDone || (window.navigator && window.navigator.onLine === false)) return never;
        return doNetwork().then(function (res) { netDone = true; lateAnswer(res); return res; }, function () { return never; });
      });
    });
    return Promise.race([netBranch, rescueBranch].concat(retryBranches));
    }
  }

  /* ── قراءة بلا نسخة بالكاش تخصّ سجلاً ما زال بالطابور ───────────────────────
     مريضٌ سُجّل بلا اتصال لا يعرفه الخادم بعد، فلا كاش لبطاقته ولا لما يتبعها:
     (أ) طلبُ صفٍّ بمعرّفه (id=eq) من جدول له تراكب ⇒ الصفّ المطابَر نفسه.
     (ب) طلبُ توابع مريضٍ مطابَر (patient_id=eq.<معرّفه>) ⇒ قائمة فارغة — صحيحةٌ حرفياً،
         فلا شيء له على الخادم — مع تراكب ما طُوبِر له (موعده الجديد مثلاً).
     لا شيء غير ذلك: قائمةٌ غير مكاشة لسجلٍّ موجود تبقى فشلاً لا «فارغة». */
  function synthFromQueue(url, uid, accept) {
    return outboxAll().then(function (ops) {
      ops = ops.filter(function (o) { return o && o.uid === uid; });
      if (!ops.length) return null;
      var wantsObj = (accept || '').indexOf('vnd.pgrst.object') !== -1;
      var rowsOf = function (table) {
        var out = [];
        ops.forEach(function (o) {
          if (o.method !== 'POST' || o.table !== table) return;
          try { var b = JSON.parse(o.body || 'null'); (Array.isArray(b) ? b : [b]).forEach(function (r) { if (r && r.id) out.push(r); }); } catch (e) {}
        });
        return out;
      };
      var table = tableFromUrl(url), id = idFromUrl(url);
      if (table && OVERLAY_TABLES[table] && id) {
        var hit = rowsOf(table).filter(function (r) { return r.id === id && rowPassesFilters(r, url, uid); });
        if (!hit.length) return null;
        return cachedResponse({ body: JSON.stringify(wantsObj ? hit[0] : hit) });
      }
      var m = /[?&]patient_id=eq\.([0-9a-fA-F-]{36})(&|$)/.exec(url);
      if (m && !wantsObj && rowsOf('patients').some(function (r) { return r.id === m[1]; })) {
        var body = (table && OVERLAY_TABLES[table]) ? applyOutboxOverlay('[]', url, uid, ops, table) : '[]';
        return cachedResponse({ body: body });
      }
      return null;
    }).catch(function () { return null; });
  }

  /* ── Prefetch بطاقات مرضى اليوم (تحسين اختياري فوق Phase 1) ──────────────
     الفكرة: بدل نسخ استعلامات بطاقة المريض يدوياً (مرايا تصدأ)، نعيد تشغيل
     «قوالب» مستخرجة من مفاتيح كاش القراءة نفسها — كل URL سبق أن طلبته
     البطاقة وفيه patient_id يصبح قالباً، نستبدل فيه معرّف كل مريض من مرضى
     اليوم (+ تطبيع فلتر تاريخ اليوم) ونجلبه عبر offlineFetch فيُكاش بنفس
     المفتاح الذي ستطلبه الصفحة حرفياً. صفر مرايا: تغيّرت استعلامات الصفحة
     مستقبلاً؟ القوالب تتجدد تلقائياً من أول فتح بطاقة.
     حراسة: GET فقط بنيوياً (يمرّ من نفس بوابة offlineFetch) · مرة/يوم لكل
     uid (الختم يُكتب بعد الاكتمال؛ الانقطاع = إعادة محاولة رخيصة بفضل تخطي
     الطازج) · سقف عمليات + فاصل بين الجلبات · توقف فوري عند فقدان الاتصال.
     البذر الأول: يلزم فتح بطاقة مريض واحدة مرة واحدة بعد النشر. */
  var PF_MAX_OPS = 250, PF_GAP_MS = 120, PF_FRESH_MS = 4 * 60 * 60 * 1000;
  var PF_UUID = '[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}';

  function pfToday() {
    var d = new Date();
    var p = function (n) { return (n < 10 ? '0' : '') + n; };
    return d.getFullYear() + '-' + p(d.getMonth() + 1) + '-' + p(d.getDate());
  }

  function pfAllKeys() {
    return idbSettle(idbOpen().then(function (db) {
      return new Promise(function (resolve) {
        try {
          var r = db.transaction(STORE, 'readonly').objectStore(STORE).getAllKeys();
          r.onsuccess = function () { resolve(r.result || []); };
          r.onerror = function () { resolve([]); };
        } catch (e) { resolve([]); }
      });
    }), IDB_READ_MS, []);
  }

  /* استخراج القوالب: (تفكيك المفتاح uid|url|accept|range بحدَّي '|' الأخيرين
     — الـURL لا يحوي '|' خاماً لأن قيم PostgREST مرمَّزة، والتفكيك الدفاعي
     يصمد حتى لو حوى) ثم استبدال uuid المريض بـ{PID} وتاريخ gte بـ{TODAY}. */
  function pfTemplates(uid, keys) {
    var seen = {}, out = [];
    var rePid = new RegExp('([?&]patient_id=eq\\.)' + PF_UUID, 'g');
    var rePatOne = new RegExp('([?&]id=eq\\.)' + PF_UUID, 'g');
    keys.forEach(function (k) {
      if (typeof k !== 'string') return;
      var i1 = k.indexOf('|'), i3 = k.lastIndexOf('|'), i2 = k.lastIndexOf('|', i3 - 1);
      if (i1 < 0 || i2 <= i1 || i3 <= i2) return;
      if (k.slice(0, i1) !== uid) return;
      var url = k.slice(i1 + 1, i2), accept = k.slice(i2 + 1, i3), range = k.slice(i3 + 1);
      if (url.indexOf('/rest/v1/') === -1) return;
      var tpl = null;
      if (rePid.test(url)) {
        tpl = url.replace(rePid, '$1{PID}');
      } else if (url.indexOf('/rest/v1/patients?') !== -1 && rePatOne.test(url)) {
        /* صف المريض المفرد — قاعدة id=eq محصورة بجدول patients حصراً */
        tpl = url.replace(rePatOne, '$1{PID}');
      }
      rePid.lastIndex = 0; rePatOne.lastIndex = 0;
      if (!tpl) return;
      tpl = tpl.replace(/([?&]date=gte\.)\d{4}-\d{2}-\d{2}/g, '$1{TODAY}');
      var sig = tpl + '|' + accept + '|' + range;
      if (seen[sig]) return;
      seen[sig] = 1;
      out.push({ tpl: tpl, accept: accept, range: range });
    });
    return out;
  }

  function prefetchToday() {
    try {
      if (window.navigator && window.navigator.onLine === false) return Promise.resolve(0);
      var uid = currentUid();
      if (!uid || !_getAuthHeaders) return Promise.resolve(0);
      var day = pfToday();
      var stampKey = 'sydent.prefetch.' + uid;
      try { if (window.localStorage.getItem(stampKey) === day) return Promise.resolve(0); } catch (e) {}

      return pfAllKeys().then(function (keys) {
        var tpls = pfTemplates(uid, keys);
        if (!tpls.length) return 0;                 /* لا بذور بعد — فتح بطاقة واحدة يزرعها */
        var origin = tpls[0].tpl.split('/rest/v1/')[0];
        return Promise.resolve(_getAuthHeaders()).then(function (h) {
          h = h || {};
          var seedUrl = origin + '/rest/v1/appointments?select=patient_id&doctor_id=eq.' +
                        uid + '&date=eq.' + day;
          var sh = { apikey: h.apikey, Accept: 'application/json' };
          if (h.Authorization) sh.Authorization = h.Authorization;
          return offlineFetch(seedUrl, { method: 'GET', headers: sh })
            .then(function (res) { return (res && res.ok) ? res.json() : []; })
            .catch(function () { return []; })
            .then(function (rows) {
              var pids = [], pseen = {};
              (rows || []).forEach(function (r) {
                var id = r && r.patient_id;
                if (id && !pseen[id]) { pseen[id] = 1; pids.push(id); }
              });
              if (!pids.length) {
                try { window.localStorage.setItem(stampKey, day); } catch (e) {}
                return 0;
              }
              var ops = [];
              pids.forEach(function (pid) {
                tpls.forEach(function (t) {
                  if (ops.length >= PF_MAX_OPS) return;
                  ops.push({
                    url: t.tpl.split('{PID}').join(pid).split('{TODAY}').join(day),
                    accept: t.accept, range: t.range
                  });
                });
              });
              var done = 0, i = 0;
              function step() {
                if (i >= ops.length) {
                  try { window.localStorage.setItem(stampKey, day); } catch (e) {}
                  try { console.info('[SyDentOffline] prefetch اليوم: ' + done + '/' + ops.length + ' لـ' + pids.length + ' مريض'); } catch (e) {}
                  return Promise.resolve(done);
                }
                if (window.navigator && window.navigator.onLine === false) {
                  /* انقطاع بمنتصف الجولة — بلا ختم كي تُستأنف لاحقاً (الطازج يُتخطى) */
                  return Promise.resolve(done);
                }
                var op = ops[i++];
                var key = [uid, op.url, op.accept, op.range].join('|');
                return idbGet(key).then(function (rec) {
                  if (rec && (Date.now() - (rec.savedAt || 0)) < PF_FRESH_MS) return null;
                  /* Accept تُرسَل فقط إن حملها القالب — كي يتطابق مفتاح الكاش
                     حرفياً مع مفتاح طلب الصفحة (accept فارغ = فارغ) */
                  var oh = { apikey: h.apikey };
                  if (op.accept) oh.Accept = op.accept;
                  if (h.Authorization) oh.Authorization = h.Authorization;
                  if (op.range) oh.Range = op.range;
                  return offlineFetch(op.url, { method: 'GET', headers: oh })
                    .then(function (res) { if (res && res.ok) done++; })
                    .catch(function () {});
                }).then(function () {
                  return new Promise(function (r) { setTimeout(r, PF_GAP_MS); }).then(step);
                });
              }
              return step();
            });
        });
      });
    } catch (e) { return Promise.resolve(0); }
  }

  window.SyDentOffline = {
    slowNet: slowNet,
    fetch: offlineFetch,
    prefetchToday: prefetchToday,
    wipe: wipe,
    wipeCache: wipeCache,
    drain: drain,
    queueLog: queueLog,
    isPausedForSubscription: function () { return _pausedSub; },
    configureDrain: function (getAuthHeaders, onSynced) { _getAuthHeaders = getAuthHeaders; _onSynced = onSynced || null; },
    onOutboxChange: function (fn) { _outboxListeners.push(fn); outboxNotify(); },
    outboxList: outboxList, outboxRetry: outboxRetry, outboxDiscard: outboxDiscard,
    _get: idbGet, _put: idbPut, _uid: currentUid,
    _outboxAdd: outboxAdd, _outboxAll: outboxAll, _outboxPut: outboxMark, _overlay: applyOutboxOverlay   /* للاختبار */
  };
})();
/* ═══ SYDENT_OFFLINE_MODULE_END ═══ */

(function() {
  // إذا تحميل المكتبة لم يكتمل، انتظر
  if (typeof window.supabase === 'undefined') {
    console.error('Supabase library not loaded');
    return;
  }

  /* ═══ SyDentCs:begin ═══ v802 — صفُّ إعدادات العيادة يُقرأ مرةً واحدة لكل تحميل صفحة ═══════════════════════════
     القياس الحيّ: كلُّ صفحةٍ تقرأ صفَّ clinic_settings نفسَه 5–8 مرات عند فتحها — كلُّ قارئٍ (القائمة · القفل · الأعلام ·
     الرسائل · الصفحة) يطلب أعمدتَه بطلبٍ مستقل. القرّاءُ هنا لا يتغيّرون: الطلبُ البسيط
         GET /rest/v1/clinic_settings?select=<أعمدة أو *>&owner_id=eq.<uuid>
     يُخدَم من قراءةٍ واحدة مشتركة للصف كاملاً (select=*) بإسقاط أعمدته المطلوبة، وبالشكل نفسه الذي يعيده PostgREST
     (مصفوفةٌ بصفٍّ واحد، أو كائنٌ عند Accept: vnd.pgrst.object). الضمانات:
       • يُخدَم فقط ما يطابق الشكلَ حرفياً (GET · المعاملان select وowner_id وحدهما · بلا Prefer/Range/signal) وصفُّه
         موجود وكلُّ أعمدته المطلوبة فيه؛ أيُّ شيءٍ آخر — عمودٌ غائب (قاعدةٌ أقدم) · لا صف · فشلُ القراءة المشتركة ·
         أكثر من صف — يذهب للشبكة بطلبه الأصلي كما كان، فالأخطاءُ والبدائلُ القديمة بمواضعها.
       • المفتاح = المالك + رمز الجلسة (Authorization): لا يُخدَم مستخدمٌ من قراءة غيره.
       • العمر: أثناء الطيران ثم TTL_MS بعد الوصول (يغطي رشقةَ الفتح)؛ وكلُّ كتابةٍ من هذا التبويب على الجدول أو
         عبر RPC تُسقط المحفوظ عند بدئها وعند انتهائها — قراءةٌ بعد حفظٍ هي من القاعدة دائماً.
       • القراءةُ المشتركة تمرّ بـfetch نفسه (لفّةُ الأوفلاين) فتُحفَظ للعمل بلا اتصال كأي قراءة. */
  var sydentCs = (function () {
    var TTL_MS = 10000, PATH = '/rest/v1/clinic_settings';
    var COLS_RE = /^(\*|[a-z_][a-z0-9_]*(,[a-z_][a-z0-9_]*)*)$/;
    var OWNER_RE = /^eq\.[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
    /* نداءاتٌ تتكرر عند الفتح ولا تغيّر ما يقرؤه العميل من الصف: touch_presence يكتب last_seen_at وحده (لا يُقرأ) ·
       my_subscription_state قراءة · consent_sync يكتب patient_consents فقط (M219–M224). أيُّ RPC غيرها يُسقط المحفوظ. */
    var RPC_QUIET = { touch_presence: 1, my_subscription_state: 1, consent_sync: 1 };
    var EMPTY = {};                 /* القراءةُ نجحت ولا صفَّ للمالك — القرّاءُ يذهبون للشبكة بلا قراءةٍ مشتركة ثانية */
    var slots = {};
    function invalidate() { slots = {}; }
    function parse(input, init) {
      try {
        if (typeof input !== 'string' || input.indexOf(PATH + '?') < 0) return null;
        if (String((init && init.method) || 'GET').toUpperCase() !== 'GET') return null;
        if (init && init.signal) return null;
        var u = new URL(input);
        if (u.pathname !== PATH) return null;
        var keys = []; u.searchParams.forEach(function (v, k) { keys.push(k); });
        if (keys.length !== 2 || keys.indexOf('select') < 0 || keys.indexOf('owner_id') < 0) return null;
        var sel = u.searchParams.get('select'), owner = u.searchParams.get('owner_id');
        if (!COLS_RE.test(sel) || !OWNER_RE.test(owner)) return null;
        var h = new Headers((init && init.headers) || {});
        var auth = h.get('Authorization');
        if (!auth || h.get('Prefer') || h.get('Range')) return null;
        var acc = String(h.get('Accept') || '');
        var obj = acc.indexOf('vnd.pgrst.object') > -1;
        if (!obj && acc && acc.indexOf('application/json') < 0 && acc.indexOf('*/*') < 0) return null;
        return { origin: u.origin, sel: sel, owner: owner, auth: auth, obj: obj, headers: h };
      } catch (e) { return null; }
    }
    /* يعيد وعداً بالردّ إن كان الطلبُ قراءةً بسيطة للصف، وإلا null (الطلبُ يمضي بمساره). f = fetch المشترك (لفّة الأوفلاين). */
    function serve(input, init, f, args) {
      var q = parse(input, init);
      if (!q) return null;
      var key = q.owner.toLowerCase() + '|' + q.auth, slot = slots[key];
      if (!slot || (slot.at && Date.now() - slot.at > TTL_MS)) {
        slot = slots[key] = { at: 0, p: null };
        var bh = new Headers(q.headers); bh.set('Accept', 'application/json');
        var base = q.origin + PATH + '?select=*&owner_id=' + encodeURIComponent(q.owner);
        var mine = slot;
        slot.p = Promise.resolve().then(function () { return f.call(window, base, { method: 'GET', headers: bh }); })
          .then(function (res) { return (res && res.ok) ? res.json() : null; })
          .then(function (rows) {
            mine.at = Date.now();
            if (!Array.isArray(rows)) return null;
            if (rows.length === 0) return EMPTY;
            return (rows.length === 1 && rows[0] && typeof rows[0] === 'object') ? rows[0] : null;
          }, function () { return null; });
      }
      var used = slot;
      return used.p.then(function (row) {
        var direct = function () { return f.apply(window, args); };
        if (row === null) { if (slots[key] === used) delete slots[key]; return direct(); }   /* فشلٌ لا يُحفَظ */
        if (row === EMPTY) return direct();
        var out;
        if (q.sel === '*') out = row;
        else {
          out = {};
          var cols = q.sel.split(',');
          for (var i = 0; i < cols.length; i++) {
            if (!Object.prototype.hasOwnProperty.call(row, cols[i])) return direct();     /* عمودٌ لا تعرفه القاعدة ⇒ خطؤها هي */
            out[cols[i]] = row[cols[i]];
          }
        }
        var hd = { 'Content-Type': (q.obj ? 'application/vnd.pgrst.object+json' : 'application/json') + '; charset=utf-8' };
        if (!q.obj) hd['Content-Range'] = '0-0/*';
        return new Response(JSON.stringify(q.obj ? out : [out]), { status: 200, statusText: 'OK', headers: hd });
      });
    }
    /* كتابةٌ قد تغيّر الصف؟ (أيُّ كتابةٍ على الجدول · أيُّ RPC عدا النداءات الدورية التي لا تمسّ ما يُقرأ) */
    function writes(input, init) {
      try {
        var m = String((init && init.method) || (input && input.method) || 'GET').toUpperCase();
        if (m === 'GET' || m === 'HEAD' || m === 'OPTIONS') return false;
        var u = typeof input === 'string' ? input : String((input && input.url) || '');
        var i = u.indexOf('/rest/v1/'); if (i < 0) return false;
        var p = u.slice(i + 9).split('?')[0];
        if (p === 'clinic_settings') return true;
        return p.indexOf('rpc/') === 0 && !RPC_QUIET[p.slice(4)];
      } catch (e) { return false; }
    }
    return { serve: serve, writes: writes, invalidate: invalidate, _ttl: TTL_MS };
  })();
  window.SyDentCs = { invalidate: sydentCs.invalidate };
  /* ═══ SyDentCs:end ═══ */

  const SUPABASE_URL = 'https://nxkalpjrqvpglphmiuui.supabase.co';
  const SUPABASE_KEY = 'sb_publishable_UYcgZI4CE--gwIevdEPttg_ytxevCUN';

  // إنشاء client مشترك
  window.sb = window.supabase.createClient(SUPABASE_URL, SUPABASE_KEY, {
    auth: {
      persistSession: true,
      autoRefreshToken: true,
      storage: window.localStorage,
      storageKey: 'sydent.auth'
    },
    global: {
      /* PWA Phase 1: كل نداءات العميل تمرّ عبر لفّة الأوفلاين (قراءة من
         الكاش عند فشل الشبكة). لو الموديول فشل بالتحميل = fetch الأصلي. */
      fetch: function (input, init) {
        var f = (window.SyDentOffline && window.SyDentOffline.fetch) || window.fetch;
        var args = arguments;
        /* v802: قراءةٌ بسيطة لصفّ إعدادات العيادة تُخدَم من قراءةٍ واحدة مشتركة (SyDentCs أعلاه) — قراءاتٌ فقط (GET) */
        var csHit = sydentCs.serve(input, init, f, args);
        if (csHit) return csHit;
        /* M141: بوابة الاشتراك — كلُّ كتابةٍ لحسابٍ منتهٍ تُرفض هنا برسالةٍ واضحة
           قبل الشبكة وقبل طابور الأوفلاين (SyDentSub أدناه). القاعدة تحرس فعلياً. */
        var gate = (window.SyDentSub && window.SyDentSub.writeGate) ? window.SyDentSub.writeGate(input, init) : null;
        /* v801: كتابةُ هذا التبويب تُعلَّم لـSyLive (noteWrite) كي لا يُعامَل صداها بـRealtime كتغييرٍ من جهازٍ آخر
           فيعيدَ تحميل الصفحة كاملةً بعد كل حفظ. تعليمٌ فقط — الطلبُ نفسه يمرّ كما هو ويعود وعدُه الأصلي. */
        var run = function () {
          var done = null;
          try { done = (window.SyLive && window.SyLive.noteWrite) ? window.SyLive.noteWrite(input, init) : null; } catch (e) { done = null; }
          var csW = sydentCs.writes(input, init);   /* v802: كتابةٌ قد تغيّر صفَّ الإعدادات ⇒ المحفوظُ يسقط الآن وعند انتهائها */
          if (csW) sydentCs.invalidate();
          var p = f.apply(window, args);
          if (done) { try { p.then(done, done); } catch (e2) { done(); } }
          if (csW) { try { p.then(sydentCs.invalidate, sydentCs.invalidate); } catch (e3) {} }
          return p;
        };
        if (gate) return gate.then(function (denied) { return denied || run(); });
        return run();
      }
    }
  });

  /* ══ SyDentSub:begin ══════════════════════════════════════════════════
     M141 — بوابةُ الاشتراك بالواجهة.
     مصدرُ الحقيقة الوحيد: my_subscription_state() بالقاعدة (tenant_access_level):
       full = نشط/دائم/ضمن السماح · read = مدفوعٌ منتهٍ · none = تجربةٌ منتهية.
     الواجهةُ لا تعيد حساب المستوى — تقرؤه مرةً لكل صفحة، ثم:
       (1) writeGate: تُرفض كلُّ كتابةٍ لغير full من نقطةٍ واحدة (fetch المشترك
           بـcreateClient) قبل الشبكة وقبل طابور الأوفلاين، بردٍّ بصيغة PostgREST
           فتعرض الصفحاتُ رسالتَه كما هي. كتابةٌ خلفية بلا فعلٍ من المستخدم ⇒ صامتة.
       (2) applyPageGate: none ⇒ كلُّ صفحةٍ محجوبة عدا صفحة الاشتراك (بقائمةٍ
           مختصرة) · read ⇒ شريطٌ ثابت للمالك، وبقيةُ الأدوار محجوبة (نمط Cliniko).
     القاعدةُ هي الحارس الفعلي (RLS RESTRICTIVE) — هذه الطبقة للسلوك والرسالة،
     وfail-open عند تعذّر القراءة. OPEN_TABLES مرآةُ v_exempt بهجرة 141 (الحارس V10). */
  window.SyDentSub = (function () {
    var OPEN_TABLES = ['trial_requests', 'subscription_requests', 'subscription_plans',
      'subscription_events', 'subscription_payments', 'platform_settings', 'platform_settings_audit',
      'platform_admins', 'notification_templates', 'login_resolve_hits'];
    var SILENT_KEYS = ['audit_log'];   // فشلُه صامتٌ بالتصميم (logAudit)
    var FILES_BUCKET = 'patient-files';
    var NONE_PAGES = ['subscription.html'];
    var GESTURE_MS = 8000, TOAST_GAP_MS = 5000, WAIT_MS = 4000, RETRY_MS = 30000;
    var _state = null, _loading = null, _failedAt = 0, _gate = null;
    var _lastGesture = 0, _lastToast = 0, _wipe = false;

    try {
      ['pointerdown', 'keydown', 'submit'].forEach(function (ev) {
        window.addEventListener(ev, function () { _lastGesture = Date.now(); }, true);
      });
    } catch (e) {}

    function load(force) {
      if (_state && !force) return Promise.resolve(_state);
      if (_loading) return _loading;
      if (!force && _failedAt && Date.now() - _failedAt < RETRY_MS) return Promise.resolve(null);
      var p = (async function () {
        try {
          var s = await window.sb.auth.getSession();
          var u = s && s.data && s.data.session && s.data.session.user;
          if (!u) return null;
          var r = await window.sb.rpc('my_subscription_state');
          if (!r || r.error || !r.data || typeof r.data !== 'object' || !r.data.level) {
            _failedAt = Date.now();
            console.warn('[SyDentSub] state read failed (fail-open):', r && r.error && r.error.message);
            return null;
          }
          _state = r.data;
          _failedAt = 0;
          markLevel(_state.level, u.id);
          return _state;
        } catch (e) {
          _failedAt = Date.now();
          console.warn('[SyDentSub] state read exception (fail-open):', e && e.message);
          return null;
        }
      })();
      _loading = p;
      p.then(function () { if (_loading === p) _loading = null; });
      return p;
    }

    function level() { return _state ? _state.level : null; }

    // وضعُ القراءة لمداخل الكتابة الضمنية (سحبٌ وإفلات · نقرٌ مزدوج · روابط عميقة):
    // الحالة الحيّة أولاً، ثم وسمُ <html> المستبَق. blockReadOnly تُعلم المستخدم وتعيد
    // true كي يخرج المدخل فوراً: `if (window.SyDentSub && SyDentSub.blockReadOnly()) return;`
    function isReadOnly() {
      if (_state) return _state.level === 'read';
      try { return document.documentElement.getAttribute('data-sub-level') === 'read'; } catch (e) { return false; }
    }
    function blockReadOnly() {
      if (!isReadOnly()) return false;
      try { if (typeof window.showToast === 'function') window.showToast('🔒 ' + msgFor('read'), true); } catch (e) {}
      return true;
    }

    // data-sub-level على <html> يقود CSS وضع القراءة. آخرُ مستوى معروف يُحفظ للتبويب
    // (sessionStorage، مقيَّداً بالمعرّف) فيُطبَّق فوراً عند التحميل التالي بلا وميضٍ
    // لأزرار الكتابة — والقراءةُ الحيّة تصحّحه بعد لحظات إن تغيّر (تجديد مثلاً).
    var LEVEL_KEY = 'sydent.sub.level';
    function markLevel(lvl, uid) {
      try { document.documentElement.setAttribute('data-sub-level', lvl); } catch (e) {}
      try { sessionStorage.setItem(LEVEL_KEY, JSON.stringify({ uid: uid, level: lvl })); } catch (e) {}
    }
    function primeLevel() {
      try {
        var c = JSON.parse(sessionStorage.getItem(LEVEL_KEY) || 'null');
        var a = JSON.parse(localStorage.getItem('sydent.auth') || 'null');
        var uid = a && a.user && a.user.id;
        if (c && uid && c.uid === uid && c.level === 'read') {
          document.documentElement.setAttribute('data-sub-level', 'read');
        }
      } catch (e) {}
    }

    function page() {
      var p = String(window.location.pathname || '').split('/').pop() || 'index.html';
      if (p.indexOf('.') === -1) p += '.html';
      return p.toLowerCase();
    }

    function role() {
      try {
        return (window.SyDentLock && typeof window.SyDentLock.getRole === 'function')
          ? window.SyDentLock.getRole() : 'owner';
      } catch (e) { return 'owner'; }
    }

    function isTrial(st) { return !st || !st.plan || st.plan === 'trial'; }

    function daysUntil(iso) {
      if (!iso) return null;
      var t = new Date(iso).getTime();
      if (isNaN(t)) return null;
      return Math.ceil((t - Date.now()) / 86400000);
    }

    // ضمن السماح: الانتهاءُ مضى والسماحُ لم يمضِ (والقاعدةُ قالت full).
    function inGrace(st) {
      if (!st || st.level !== 'full' || !st.trial_end || !st.grace_until) return false;
      var now = Date.now();
      return new Date(st.trial_end).getTime() <= now && new Date(st.grace_until).getTime() > now;
    }

    function dayWord(d) {
      if (d === 1) return 'يوم واحد';
      if (d === 2) return 'يومين';
      return d + (d <= 10 ? ' أيام' : ' يوماً');
    }

    function msgFor(lvl) {
      return lvl === 'read'
        ? 'اشتراكك منتهٍ — الحساب للقراءة فقط. جدّد الاشتراك لتتمكّن من الإضافة والتعديل.'
        : 'انتهت فترة التجربة — جدّد الاشتراك للمتابعة.';
    }

    // ما يُحرس: كتابةُ REST على جداول العيادة · كتابةُ ملفات المرضى.
    // الـRPC لا تُحرس هنا: الكاتبةُ منها (SECURITY DEFINER) ترفض بالقاعدة نفسها
    // لغير full، ومساراتُ استدعائها بالصفحات تعالج الرفض بصمت (الجدار المالي:
    // لا رموزَ توزيعٍ بهذا الملف — الحارس السادس).
    function classify(url, method) {
      if (/\/rest\/v1\/rpc\//.test(url)) return null;
      if (method === 'GET' || method === 'HEAD' || method === 'OPTIONS') return null;
      m = /\/rest\/v1\/([A-Za-z0-9_]+)/.exec(url);
      if (m) return OPEN_TABLES.indexOf(m[1]) > -1 ? null : { key: m[1] };
      m = /\/storage\/v1\/object\/([^?#]*)/.exec(url);
      if (m) {
        var rest = m[1];
        if (/^(sign|list|info|public|authenticated)\//.test(rest)) return null;   // قراءاتٌ بـPOST
        var parts = rest.split('/');
        var bucket = (rest === 'move' || rest === 'copy') ? FILES_BUCKET
                   : (parts[0] === 'upload' && parts[1] === 'sign') ? parts[2]
                   : parts[0];
        if (bucket !== FILES_BUCKET) return null;
        return { key: 'storage', del: method === 'DELETE' };
      }
      return null;
    }

    function notify(msg, info) {
      if (info.silent) return;
      var now = Date.now();
      if (now - _lastGesture > GESTURE_MS) return;   // كتابةٌ خلفية ⇒ بلا توست
      if (now - _lastToast < TOAST_GAP_MS) return;
      _lastToast = now;
      // مؤخَّرة لتكتب فوق توست الخطأ الخام من الصفحة (نفس حيلة جدار الأوفلاين)
      setTimeout(function () {
        try { if (typeof window.showToast === 'function') window.showToast('🔒 ' + msg, true); } catch (e) {}
      }, 350);
    }

    function deny(lvl, info) {
      var msg = msgFor(lvl);
      notify(msg, info);
      var body = JSON.stringify({ code: '42501', message: msg, details: null, hint: null,
                                  statusCode: '403', error: 'subscription_inactive' });
      return new Response(body, { status: 403, headers: { 'Content-Type': 'application/json' } });
    }

    function writeGate(input, init) {
      var url = (typeof input === 'string') ? input : String((input && input.url) || '');
      var method = String((init && init.method) || (input && input.method) || 'GET').toUpperCase();
      var info = classify(url, method);
      if (!info) return null;
      info.silent = SILENT_KEYS.indexOf(info.key) > -1;
      var decide = function (st) {
        if (!st || st.level === 'full') return null;
        // حذف الحساب: محوُ الملفات حقٌّ باقٍ — للقراءة وللمحجوب أيضاً (M142: القاعدة تسمح به
        // للمحجوب داخل نافذة المحو وحدها، فالعميل لا يسبقها بالرفض)
        if (info.del && _wipe && (st.level === 'read' || st.level === 'none')) return null;
        return deny(st.level, info);
      };
      if (_state) return Promise.resolve(decide(_state));
      var timer = new Promise(function (res) { setTimeout(function () { res(null); }, WAIT_MS); });
      return Promise.race([load(), timer]).then(decide, function () { return null; });
    }

    function whenReady(fn) {
      if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', fn, { once: true });
      else fn();
    }

    function esc(s) {
      return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return '&#' + c.charCodeAt(0) + ';'; });
    }

    // الحجبُ طبقةٌ فوق الصفحة لا استبدالٌ لـbody: محمّلاتُ الصفحة الجارية تجد عناصرها
    // فلا تنهار (ضجيج Sentry)، والقاعدةُ لا تعطيها بيانات أصلاً. CSS بـtheme.css يخفي
    // كلَّ ما عدا الطبقة ونافذة تبديل المستخدم والتوست.
    function renderBlock(st, staff) {
      window.__sydentBlocked = true;   // in-flight page loaders bail out
      if (document.getElementById('sdSubBlock')) return;
      var trial = isTrial(st);
      var title = staff ? (trial ? 'انتهت فترة التجربة' : 'اشتراك العيادة منتهٍ')
                        : (trial ? 'انتهت فترة التجربة' : 'انتهى اشتراكك');
      var text = staff
        ? (trial ? 'تواصل مع مالك العيادة لتفعيل الاشتراك والمتابعة.'
                 : 'الحساب الآن للقراءة فقط ومتاحٌ لمالك العيادة وحده. تواصل مع المالك لتجديد الاشتراك.')
        : 'لتجديد اشتراكك والاستمرار باستخدام SyDent، اختر خطتك من صفحة الاشتراك.';
      var primary = staff
        ? '<button type="button" class="sd-sub-block-btn" onclick="window.SyDentLock && window.SyDentLock.openSwitchModal()">🔄 تبديل المستخدم</button>'
        : '<a class="sd-sub-block-btn" href="subscription.html">💎 تجديد الاشتراك</a>';
      var box = document.createElement('div');
      box.id = 'sdSubBlock';
      box.className = 'sd-sub-block';
      box.setAttribute('role', 'alert');
      box.innerHTML =
        '<div class="sd-sub-block-icon" aria-hidden="true">' + (staff ? '🔒' : '⏰') + '</div>' +
        '<div class="sd-sub-block-title">' + esc(title) + '</div>' +
        '<div class="sd-sub-block-text">' + esc(text) + '</div>' +
        primary +
        '<button type="button" class="sd-sub-block-out" onclick="window.sbSignOut()">تسجيل الخروج</button>';
      document.body.appendChild(box);
      document.body.classList.add('sd-sub-blocked');
      try { window.scrollTo(0, 0); } catch (e) {}
    }

    function injectBar(st) {
      var main = document.getElementById('sbMainContent');
      if (!main || document.getElementById('sdSubBar')) return;
      var grace = inGrace(st);
      var bar = document.createElement('div');
      bar.id = 'sdSubBar';
      bar.className = 'sd-ro-bar' + (grace ? ' grace' : '');
      bar.setAttribute('role', 'status');
      var txt = document.createElement('span');
      if (grace) {
        txt.textContent = '⏳ اشتراكك منتهٍ وأنت ضمن فترة سماح تنتهي خلال ' + dayWord(daysUntil(st.grace_until)) +
          ' — جدّد قبلها كي ' + (isTrial(st) ? 'لا يُحجب الحساب.' : 'لا يتحوّل الحساب للقراءة فقط.');
      } else {
        txt.textContent = '🔒 اشتراكك منتهٍ — الحساب للقراءة فقط: التصفّح والتصدير والطباعة متاحة، والإضافة والتعديل متوقفان.';
      }
      bar.appendChild(txt);
      if (page() !== 'subscription.html') {
        var a = document.createElement('a');
        a.href = 'subscription.html';
        a.textContent = 'تجديد الاشتراك';
        bar.appendChild(a);
      }
      // بعد رأس الصفحة: .header (اللوحة) · .topbar (أغلب الصفحات) · .page-header (المحاسبة).
      // صفحاتُ .topbar تحشو المحتوى بغلافٍ تالٍ (.content/.page) لا بـ.main ⇒ الشريط أوّلُ
      // أبنائه كي يحاذي البطاقات بدل أن يلتصق بحافتي الشاشة.
      var hdr = null;
      for (var i = 0; i < main.children.length; i++) {
        var cl = main.children[i].classList;
        if (cl.contains('header') || cl.contains('topbar') || cl.contains('page-header')) { hdr = main.children[i]; break; }
      }
      var wrap = hdr ? hdr.nextElementSibling : null;
      if (wrap && (wrap.classList.contains('content') || wrap.classList.contains('page'))) {
        wrap.insertBefore(bar, wrap.firstChild);
      } else {
        main.insertBefore(bar, hdr ? hdr.nextSibling : main.firstChild);
      }
    }

    // التجربة المنتهية على صفحة الاشتراك: القائمة = «الاشتراك» + «تسجيل خروج» فقط.
    function pruneNav() {
      var nav = document.querySelector('.sb-nav');
      if (!nav) return;
      Array.prototype.forEach.call(nav.querySelectorAll('.sb-item'), function (a) {
        var h = a.getAttribute('href') || '';
        if (h !== 'subscription.html' && h !== '#') a.remove();
      });
      // C1: الأقسام صارت كتل (.sb-group) — منشيل الكتلة يلي فضيت كلها.
      Array.prototype.forEach.call(nav.querySelectorAll('.sb-group'), function (g) {
        if (!g.querySelector('.sb-item')) g.remove();
      });
    }

    function applyPageGate() {
      if (_gate) return _gate;
      _gate = (async function () {
        var st = await load();
        if (!st) return true;                      // fail-open — القاعدة تحرس
        var lvl = st.level;
        try { document.documentElement.setAttribute('data-sub-level', lvl); } catch (e) {}
        if (lvl === 'full') {
          if (inGrace(st)) whenReady(function () { injectBar(st); });
          return true;
        }
        var staff = role() !== 'owner';
        if (lvl === 'none') {
          if (!staff && NONE_PAGES.indexOf(page()) > -1) {
            window.__sydentSubLimited = true;
            whenReady(pruneNav);
            return true;
          }
          window.__sydentBlocked = true;
          whenReady(function () { renderBlock(st, staff); });
          return false;
        }
        if (lvl === 'read') {
          if (staff) {
            window.__sydentBlocked = true;
            whenReady(function () { renderBlock(st, true); });
            return false;
          }
          window.__sydentReadOnly = true;
          whenReady(function () { injectBar(st); });
          return true;
        }
        return true;
      })();
      return _gate;
    }

    primeLevel();
    try { load(); } catch (e) {}   // مبكراً: الكتابةُ الأولى لا تنتظر إلا قليلاً

    return {
      OPEN_TABLES: OPEN_TABLES,
      load: load,
      level: level,
      getState: function () { return _state; },
      isReadOnly: isReadOnly,
      blockReadOnly: blockReadOnly,
      inGrace: inGrace,
      daysUntil: daysUntil,
      writeGate: writeGate,
      applyPageGate: applyPageGate,
      renderBlock: renderBlock,
      pruneNav: pruneNav,
      setWipe: function (v) { _wipe = !!v; }
    };
  })();
  /* ══ SyDentSub:end ══ */

  // ─────────────────────────────────────────────────────────
  // سماحية الأوفلاين للجلسة (PWA Phase 0.1)
  // ─────────────────────────────────────────────────────────
  // المشكلة: auth.getUser() نداء شبكة. عند انقطاع النت كان فشله يُفسَّر
  // «غير مسجّل دخول» فتُرمى الصفحة إلى auth.html رغم وجود جلسة صالحة
  // محفوظة محلياً (repro: لوحة التحكم → قطع النت → فتح المرضى → auth).
  // الحل: لفّ getUser عند نقطة الاختناق الوحيدة — كل الصفحات الـ14
  // والدوال المساعدة وautoGate تمر من هنا — فشلُ شبكةٍ + جلسة محلية =
  // أعِد مستخدم الجلسة المحلية بدل null. أخطاء المصادقة الحقيقية أونلاين
  // (توكن ملغى/جلسة مسحوبة) ليست أخطاء شبكة فتبقى تعيد null ويبقى
  // التحويل لصفحة الدخول يعمل كما هو.
  // أمان: هذا تحكّم عرضِ قشرةٍ فقط — حماية البيانات الفعلية عند RLS،
  // وأي نداء بيانات offline يفشل أصلاً (يظهر معه شريط انقطاع الاتصال).

  function sydentLocalSessionUser() {
    try {
      var raw = window.localStorage.getItem('sydent.auth');
      if (!raw) return null;
      var s = JSON.parse(raw);
      // v2 يخزّن الجلسة مباشرة؛ أشكال أقدم/متداخلة محروسة دفاعياً.
      var sess = (s && s.user) ? s
               : (s && s.currentSession && s.currentSession.user) ? s.currentSession
               : (s && s.session && s.session.user) ? s.session
               : null;
      return (sess && sess.user && sess.user.id) ? sess.user : null;
    } catch (e) { return null; }
  }

  function sydentIsNetworkError(err) {
    try {
      if (navigator && navigator.onLine === false) return true;
      if (!err) return false;
      if (err.name === 'AuthRetryableFetchError') return true;
      if (err.status === 0) return true;
      var m = String(err.message || err);
      return /failed to fetch|networkerror|load failed|fetch failed|network request failed|timed? ?out/i.test(m);
    } catch (e) { return false; }
  }

  /* ── تلميح الأدمن قبل الرسم (إلغاء وميض شيل لوحة التحكم) ────────
     الحارس المتزامن بـ<head> يعرف «في جلسة أم لا» من localStorage فوراً،
     لكنه لا يعرف «هل هذا أدمن» — ذلك يحتاج رحلة شبكة لـplatform_admins،
     فيُرسَم شيل لوحة التحكم كاملاً ثم يُحوَّل (بلاغ حيّ: «بفوت على لوحة
     التحكم أول، بعدين بيفتح صفحة الأدمن»). نفس صنف v146 حرفياً، وأسوأ
     منه لأن التحويل ينتظر الشبكة لا مجرد قراءة محلية — وv146 غطّت فرع
     «لا جلسة» حصراً لأنه وحده يُعرَف محلياً. هذه العلامة تُخزَّن بعد أول فحص
     نظيف فيقع التحويل قبل أن يوجد الجسم أصلاً.

     🔴 أمان: تلميحُ توجيهٍ لا قرارُ تصريح. التصريح الفعلي سيرفر-سايد (RLS +
     بوابة admin.html نفسها)، ومستأجرٌ يزوّر المفتاح يرتدّ من admin.html ولا
     يرى صفّاً واحداً من بيانات المنصّة.

     الاتجاه الآمن: تُكتب/تُمسح على نتيجة نظيفة حصراً — فرعا الخطأ والاستثناء لا
     يلمسانها إطلاقاً، لأن الخطأ ليس دليلاً على عدم-الأدمن، ومسحُها عند كل
     انقطاع يقتل الميزة عند من يفتح التطبيق على شبكة متقطّعة.

     🔴 حارس القفزة: مسحُ العلامة عند false يكسر الحلقة بنيوياً (admin.html
     تنادي هذه الدالة نفسها قبل أن ترتدّ لـindex.html) — لكن حالةً واحدة تنجو:
     علامة قديمة + انقطاع شبكة ⇒ الدالة ترمي فلا تمسح ⇒ ارتداد أبديّ بين
     الصفحتين وأنت أوفلاين. مفتاح القفزة بـsessionStorage يجعل التحويل المبكّر
     مرّةً واحدة بالتبويب؛ فلو ارتدّ قعد الحارس ورُسمت الصفحة طبيعيةً —
     مستقلّ عن الشبكة كلياً. ونجاحٌ نظيف بـtrue يُفرّغ المفتاح فتعود ميزانية
     القفزة للأدمن الشرعي بكل فتحة تطبيق.

     المفتاحان عقدٌ مكرّر مع الصفحات الخمس ⇐ محروسان بمجموعة المرايا Q. */
  var PADM_KEY = 'sydent.padm';
  var PADM_HOP = 'sydent.padm.hop';
  function _padmHint(userId) {
    try {
      if (userId) { localStorage.setItem(PADM_KEY, userId); sessionStorage.removeItem(PADM_HOP); }
      else { localStorage.removeItem(PADM_KEY); }
    } catch (e) { /* تخزين محجوب — تدهور رشيق للسلوك السابق حرفياً */ }
  }
  function _padmClear() {
    try { localStorage.removeItem(PADM_KEY); sessionStorage.removeItem(PADM_HOP); } catch (e) { }
  }

  (function wrapGetUserForOfflineGrace() {
    try {
      if (!window.sb || !window.sb.auth || typeof window.sb.auth.getUser !== 'function') return;
      var realGetUser = window.sb.auth.getUser.bind(window.sb.auth);

      /* ── v_perf: single-flight + ذاكرة TTL قصيرة لـ getUser ──────────────
         التشخيص: getUser نداء شبكة (round-trip كامل من سوريا ~300ms)، وكل
         فتح صفحة كان يطلقه 4-5 مرات (autoGate + bootstrap الصفحة + sidebar +
         قفل الجهاز). الحل عند نقطة الاختناق الوحيدة نفسها التي حلّت مشكلة
         الأوفلاين: النداءات المتزامنة تتشارك promise واحداً (single-flight)،
         والنتيجة الناجحة تُذكَر 30 ثانية فقط.
         أمان (نفس عقد سماحية الأوفلاين أعلاه): هذا تحكّم عرضِ قشرةٍ فقط —
         حماية البيانات الفعلية عند RLS وصلاحية الـJWT بكل نداء بيانات.
         تُذكَر النتائج الناجحة حصراً (فشل/null لا يُكاش أبداً)، النداء بـjwt
         صريح لا يمرّ بالذاكرة إطلاقاً، وsignOut يصفّرها فوراً. ─────────── */
      var _guCache = null;      // { at: ms, res }
      var _guInflight = null;   // Promise قيد الطيران للنداء الافتراضي
      var GU_TTL_MS = 30000;
      function _guClear() { _guCache = null; _guInflight = null; }
      try {
        var realSignOut = window.sb.auth.signOut.bind(window.sb.auth);
        /* كاش القراءة الأوفلاين (بيانات المرضى) يُمسح هنا — نقطة الاختناق الوحيدة التي
           يمرّ بها كل خروج (القائمة الجانبية · الصفحات · الحساب الموقوف · حذف الحساب).
           الخروج نفسه يبدأ فوراً وبالتوازي (منادٍ لا ينتظر ثم ينتقل لا يخسر شيئاً)،
           والوعد يُحَلّ بعد اكتمال الاثنين؛ المسح مسقوفٌ بـ1.5ث كي لا يعلّق الخروج. */
        var _wipeOfflineCache = function () {
          try {
            var o = window.SyDentOffline;
            if (!o || typeof o.wipeCache !== 'function') return Promise.resolve();
            return Promise.race([
              Promise.resolve(o.wipeCache()).catch(function () {}),
              new Promise(function (r) { setTimeout(r, 1500); })
            ]);
          } catch (eW) { return Promise.resolve(); }
        };
        window.sb.auth.signOut = function (opts) {
          _guClear(); _padmClear();
          try { if (window.SyDentAppLock) window.SyDentAppLock.clear(); } catch (eA) {}   /* الخروج يلغي قفل الجهاز: الدخول التالي بكلمة المرور */
          var w = _wipeOfflineCache();
          return realSignOut(opts).then(function (res) { return w.then(function () { return res; }); });
        };
        /* خروجٌ لم يمرّ بالزر (جلسة سُحبت من السيرفر · خروج من تبويب آخر) */
        try {
          window.sb.auth.onAuthStateChange(function (ev) {
            if (ev === 'SIGNED_OUT') _wipeOfflineCache();
          });
        } catch (eL) {}
      } catch (e0) { /* صامت — بدون تصفير تلقائي تبقى TTL الثلاثين ثانية الحارس */ }

      async function _guReal(jwt) {
        try {
          var res = await realGetUser(jwt);
          if (res && res.data && res.data.user) return res;
          // السماحية فقط للنداء الافتراضي (بلا jwt صريح) كي لا نغيّر
          // دلالة التحقق من توكن خارجي محدّد.
          if (jwt === undefined && res && res.error && sydentIsNetworkError(res.error)) {
            var u = sydentLocalSessionUser();
            if (u) return { data: { user: u }, error: null };
          }
          return res;
        } catch (e) {
          if (jwt === undefined && sydentIsNetworkError(e)) {
            var u2 = sydentLocalSessionUser();
            if (u2) return { data: { user: u2 }, error: null };
          }
          throw e;
        }
      }

      window.sb.auth.getUser = async function (jwt) {
        if (jwt !== undefined) return _guReal(jwt);   // توكن صريح: بلا ذاكرة أبداً
        if (_guCache && (Date.now() - _guCache.at) < GU_TTL_MS) return _guCache.res;
        if (_guInflight) return _guInflight;
        var p = _guReal(undefined);
        _guInflight = p;
        try {
          var out = await p;
          if (out && out.data && out.data.user) _guCache = { at: Date.now(), res: out };
          return out;
        } finally {
          _guInflight = null;
        }
      };
    } catch (e) { /* صامت — يبقى السلوك الأصلي بلا لفّ */ }
  })();

  /* ── v972: الجلسة لا تسقط على شبكةٍ ضعيفة ─────────────────────────────────────
     البلاغ (المالك، 12 كانون الأول 2026): «وقت يكون النت ضعيف عم يعمل تسجيل خروج لحاله وما عم يفوت بسهولة».
     المشخَّص بمتصفحٍ حقيقي: توكنُ الوصول عمرُه ساعة، وفتحُ التطبيق بعدها يجدّده بنداء شبكة. فشلُ ذلك النداء (شبكةٌ
     ضعيفة) كان يجعل getSession تعيد «لا جلسة» مع أن الجلسة محفوظة وصالحة للتجديد، فكان:
       (١) لوحةُ التحكم ولوحةُ الأدمن (تسألان getSession مباشرة) ترميان صاحبَهما لصفحة الهبوط/الدخول، وصفحةُ الدخول
           ترى الجلسةَ المحفوظة فتعيده للّوحة — دورانٌ بلا دخول.
       (٢) طلباتُ البيانات تخرج بمفتاح النشر (زائرٌ مجهول) فتعود فارغةً بنجاح: بوابةُ الحساب تقرأ «لا صفَّ طلبِ
           تجربة» ⇒ خروجٌ فعلي برسالة «حسابك غير مكتمل التسجيل»، وقوائمُ فارغة تُكاش باسم صاحب الحساب.
     الحل عند نقطة الاختناق نفسها التي حلّت getUser أعلاه، وبالعقد نفسه (تحكّمُ عرضِ قشرةٍ — البياناتُ تحميها RLS):
       • getSession: فشلُ شبكةٍ + جلسةٌ محفوظة ⇒ تُعاد الجلسةُ المحفوظة بدل «لا جلسة». خطأُ مصادقةٍ حقيقي (جلسةٌ
         سُحبت أو رُفض تجديدها) ليس خطأ شبكة: المكتبةُ تمسح الجلسةَ المحفوظة فيبقى الخروجُ خروجاً.
       • توكنُ تلك الجلسة منتهٍ، فطلبُ بياناتٍ يحمله (أو يحمل مفتاحَ النشر وجلسةٌ محفوظة قائمة) لا يُرسَل: netFetch
         بموديول الأوفلاين يعامله كفشل شبكة — القراءةُ من نسختها المكاشة بشريط «الشبكة بطيئة»، والكتابةُ برسالة الشبكة.
       • حين ينجح التجديد لاحقاً (المكتبةُ تعيد المحاولة وحدها) تُنبَّه الصفحةُ بحدث online نفسه الذي تستعمله عودةُ
         الاتصال (التحديثُ اللحظي · القائمة · طابورُ المزامنة) فتتحدّث بلا إعادة تحميل.
     الصفحاتُ العامة (الحجز · البوابة · الاستمارة · الدخول…) خارج هذا كلّه: زائرُها يتكلّم بمفتاح النشر أصلاً. */
  (function wrapGetSessionForWeakNet() {
    try {
      if (!window.sb || !window.sb.auth || typeof window.sb.auth.getSession !== 'function') return;
      var realGetSession = window.sb.auth.getSession.bind(window.sb.auth);
      var SESSION_FREE = /^\/(auth|landing|pending|reset-password|book|intake|portal|privacy|offline|ui-kit)(\.html)?$/;
      var appPage = true;
      try {
        var pth = (window.location.pathname || '').toLowerCase();
        if (pth.length > 1 && pth.charAt(pth.length - 1) === '/') pth = pth.slice(0, -1);
        appPage = !SESSION_FREE.test(pth);
      } catch (eP) { appPage = true; }
      var staleTokens = {};   // توكناتُ وصولٍ منتهية خُدِمت بالسماحية — لا تُرسَل للخادم أبداً
      var served = false;     // خُدِمت جلسةٌ منتهية بهذه الصفحة ولم يصل تجديدٌ بعد

      function storedSession() {
        try {
          var raw = window.localStorage.getItem('sydent.auth');
          if (!raw) return null;
          var s = JSON.parse(raw);
          var sess = (s && s.user) ? s
                   : (s && s.currentSession && s.currentSession.user) ? s.currentSession
                   : (s && s.session && s.session.user) ? s.session
                   : null;
          return (sess && sess.user && sess.user.id && typeof sess.access_token === 'string' && sess.access_token) ? sess : null;
        } catch (e) { return null; }
      }
      // الجلسةُ المحفوظة بدل «لا جلسة»: سارية (جدّدها تبويبٌ آخر للتوّ) كما هي؛ منتهية عند فشل الشبكة وحده
      function grace(err) {
        if (!appPage) return null;
        var s = storedSession();
        if (!s) return null;
        if (s.expires_at && s.expires_at * 1000 > Date.now()) return { data: { session: s }, error: null };
        if (!sydentIsNetworkError(err)) return null;
        staleTokens[s.access_token] = 1;
        served = true;
        return { data: { session: s }, error: null };
      }
      async function sessionCore() {
        var res;
        try { res = await realGetSession(); }
        catch (e) {
          var g0 = grace(e);
          if (g0) return g0;
          throw e;
        }
        if (res && res.data && res.data.session) return res;
        if (!res || !res.error) return res;
        return grace(res.error) || res;
      }

      /* v976 — الفتحُ لا ينتظر شبكةً ضعيفة. تجديدُ توكنٍ منتهٍ على شبكةٍ متعثّرة يحاول حتى ~25 ثانية (وأكثر إن علق
         الطلب)، وكلُّ صفحةٍ كانت تنتظره قبل أن ترسم شيئاً؛ وفحصُ المستخدم (نداءُ شبكةٍ كلَّ مرة) مثله. بعد RESCUE_MS بلا
         جواب تُخدَم الجلسةُ/المستخدمُ المحفوظان (العقدُ نفسه أعلاه: قشرةٌ فقط، وتوكنٌ منتهٍ لا يُرسَل) والنداءُ الحقيقي
         يكمل بالخلفية: نجاحُه يوقظ الصفحة (TOKEN_REFRESHED أدناه)، ورفضُه الحقيقي يمسح الجلسةَ المحفوظة فيتوقف كلُّ
         هذا من تلقاء نفسه. ما دام نداءٌ حقيقي متأخراً تُخدَم النداءاتُ التالية فوراً بلا مهلةٍ جديدة لكلٍّ منها. */
      var RESCUE_MS = 4000, RESCUE_SLOW_MS = 2000;   // v1006: ثانيتان حين تكون الشبكة ضعيفة (SyDentOffline.slowNet)
      function rescueWait() {
        try { if (window.SyDentOffline && typeof window.SyDentOffline.slowNet === 'function' && window.SyDentOffline.slowNet()) return RESCUE_SLOW_MS; } catch (e) {}
        return RESCUE_MS;
      }
      var lagging = false;   // نداءٌ حقيقي تجاوز المهلة ولمّا يُجب
      function staleOrFresh() {
        var s = storedSession();
        if (!s) return null;
        if (!(s.expires_at && s.expires_at * 1000 > Date.now())) { staleTokens[s.access_token] = 1; served = true; }
        return s;
      }
      function withRescue(realP, pick) {
        if (!appPage || !storedSession()) return realP;
        var settle = function () { lagging = false; };
        if (lagging) {
          var now = pick();
          if (now) { realP.then(settle, settle); return Promise.resolve(now); }
        }
        return new Promise(function (resolve, reject) {
          var done = false;
          var t = setTimeout(function () {
            if (done) return;
            var late = pick();
            if (!late) return;                 // لا شيء محفوظاً يُخدَم — يُنتظر الجواب الحقيقي
            done = true; lagging = true; resolve(late);
          }, rescueWait());
          realP.then(function (v) { settle(); if (done) return; done = true; clearTimeout(t); resolve(v); },
                     function (e) { settle(); if (done) return; done = true; clearTimeout(t); reject(e); });
        });
      }
      window.sb.auth.getSession = function () {
        return withRescue(sessionCore(), function () {
          var s = staleOrFresh();
          return s ? { data: { session: s }, error: null } : null;
        });
      };
      var innerGetUser = window.sb.auth.getUser.bind(window.sb.auth);   // لفّةُ سماحية الأوفلاين أعلاه
      window.sb.auth.getUser = function (jwt) {
        if (jwt) return innerGetUser(jwt);
        return withRescue(innerGetUser(), function () {
          var s = storedSession();
          return s ? { data: { user: s.user }, error: null } : null;
        });
      };

      function authHeader(input, init) {
        try {
          var h = (init && init.headers) || (input && typeof input === 'object' && input.headers) || null;
          if (!h) return '';
          if (typeof h.get === 'function') return h.get('authorization') || '';
          var keys = Object.keys(h);
          for (var i = 0; i < keys.length; i++) if (String(keys[i]).toLowerCase() === 'authorization') return h[keys[i]] || '';
        } catch (e) {}
        return '';
      }
      window.SyDentSessionGrace = {
        // طلبُ بياناتٍ (جداول · ملفات · دوال) لن يقبله الخادم بهوية صاحبه ⇒ true (لا يُرسَل). نداءاتُ المصادقة لا تُحجب أبداً.
        blocks: function (input, init) {
          try {
            var url = typeof input === 'string' ? input : ((input && input.url) || '');
            if (url.indexOf(SUPABASE_URL + '/') !== 0) return false;
            if (!/^\/(rest|storage|functions)\/v1\//.test(url.slice(SUPABASE_URL.length))) return false;
            var tok = String(authHeader(input, init)).replace(/^Bearer\s+/i, '');
            if (!tok) return false;
            if (staleTokens[tok]) return true;
            return appPage && tok === SUPABASE_KEY && !!storedSession();
          } catch (e) { return false; }
        },
        active: function () { return served; }
      };

      // عاد التجديد ⇒ نبّه الصفحة كما تنبّهها عودةُ الاتصال (خارج نداء المكتبة كي لا يُنادى العميلُ من داخل قفله)
      try {
        window.sb.auth.onAuthStateChange(function (ev, session) {
          if (!served || !session || (ev !== 'TOKEN_REFRESHED' && ev !== 'SIGNED_IN')) return;
          served = false;
          setTimeout(function () {
            try { window.dispatchEvent(new Event('online')); } catch (eD) {}
          }, 0);
        });
      } catch (eL) {}
    } catch (e) { /* صامت — يبقى السلوك الأصلي بلا لفّ */ }
  })();

  /* ── v801: الإقلاع لا ينتظر جولاتٍ متتالية ───────────────────────────────────
     القياس الحيّ (سوريا): كلُّ صفحةٍ كانت تنتظر getUser (جولةُ شبكة) بعد انتهاء تحميل سكربتاتها كلِّها، ثم تبدأ
     بياناتها؛ وبطاقةُ المريض تزيد جولةً لصفّ المريض قبل دفعتها. الجولتان تبدآن الآن هنا — لحظةَ جهوز العميل، أثناء
     تحميل بقية السكربتات — فتجدهما الصفحةُ جاهزتين:
       (١) getUser: نداءٌ واحد يتشاركه كلُّ من يطلبه (single-flight أعلاه) ويُذكَر 30 ث — لا تغيّرَ بالدلالة ولا بالبوابة.
       (٢) __syEarly(sb, uid): صفحةٌ تعلن قراءةً مبكرة بمعرّف الجلسة المحلية (بطاقةُ المريض: صفُّ المريض). قراءةٌ فقط،
           تمرّ بالعميل نفسه (RLS والتوكن كما هما)، وتُستهلك مرةً واحدة؛ فشلُها يعيد الصفحةَ لمسارها العادي.
     بلا جلسةٍ محلية (صفحةُ الدخول والصفحاتُ العامة) لا يُطلَق شيء. */
  try {
    var _bootU = sydentLocalSessionUser();
    if (_bootU) {
      try { var _bootG = window.sb.auth.getUser(); if (_bootG && _bootG.catch) _bootG.catch(function () {}); } catch (eG) {}
      try { if (typeof window.__syEarly === 'function') window.__syEarly(window.sb, _bootU.id); } catch (eE) {}
    }
  } catch (eB) {}

  // ── هوية المستأجر لـSentry (المُعرّف وحده — صفر بيانات شخصية) ────────────
  // بلا هذه الكتلة يصل كل خطأٍ مجهولَ المصدر: «شيءٌ وقع بمكانٍ ما». معها يصير
  // «هذا المستأجر، بهذه الصفحة، بهذا الإصدار» — وهو الفرق بين تقريرٍ قابلٍ
  // للتصرّف وضجيج، خصوصاً بمنصّةٍ متعدّدة المستأجرين.
  //
  // ⚠️ `id` فقط. لا بريد ولا اسم ولا هاتف ولا أيّ حقلٍ يخصّ مريضاً — المُعرّف
  // مبهمٌ (UUID) ولا يُفصح عن شيء وحده، ويُترجَم من لوحة الأدمن عند الحاجة.
  //
  // داخل onLoad لأن ستَب المُحمِّل لا يضمن وجود setUser قبل تحميل الحزمة؛
  // وonLoad تُنفّذ فوراً إن كانت محمّلة أصلاً. الوسوم الثابتة (الإصدار
  // والبيئة) تُضبَط من theme.js لأنه يغطّي صفحةً إضافية لا يغطّيها هذا الملف.
  try {
    window.sb.auth.getSession().then(function(r){
      var uid = r && r.data && r.data.session && r.data.session.user
              && r.data.session.user.id;
      if (!uid) return;
      if (typeof Sentry === 'undefined' || typeof Sentry.onLoad !== 'function') return;
      Sentry.onLoad(function(){
        try { Sentry.setUser({ id: uid }); } catch (e) {}
      });
    }).catch(function(){ /* لا جلسة أو تعذّرت القراءة — غير قاتل */ });
  } catch (e) { /* Sentry محجوب أو sb غير جاهز — لا يُكسَر شيء */ }

  // ── دوال مساعدة ──

  // الحصول على الدكتور المسجّل دخول حالياً
  window.sbGetUser = async function() {
    const { data, error } = await window.sb.auth.getUser();
    if (error || !data.user) return null;
    return data.user;
  };

  // التحقق من تسجيل الدخول — ينقل لـauth.html إذا لا
  window.sbRequireAuth = async function() {
    const user = await window.sbGetUser();
    if (!user) {
      window.location.href = 'auth.html';
      return null;
    }
    return user;
  };

  // ─────────────────────────────────────────────────────────
  // SyDentName — اللقب المهني للطبيب المالك: مكوّن لا جزء من النص
  // ─────────────────────────────────────────────────────────
  // العلّة المشخَّصة حيّاً: اللقب كان يُكتب **داخل** الاسم الشخصي، فبلا صيغة
  // قانونية — سبع صيَغ متعايشة بالقاعدة على أحد عشر حساباً («د . احمد غنيم» ·
  // «د وجيه حيبا» · «د. أيهم غنيم» · بلا لقب إطلاقاً) — والاسم يُطبع على
  // الروشتة وكشف الحساب وخطة العلاج ويُشتقّ منه اسم العيادة سيرفر-سايد.
  //
  // النموذج المعتمَد (Dentrix Ascend: حقل Title مستقل · Open Dental: Suffix
  // مستقل + Preferred Name للمريض): الإدخال مركَّب (لقب + اسم مجرّد) والتخزين
  // يبقى **سلسلة واحدة** — فصفر عمود جديد وصفر migration وصفر تعديل على أي
  // قارئ من القرّاء العشرة، ومرايا clinic_doctors/clinic_employees تبقى حرفية.
  //
  // ثابت حاكم: display لا **يخترع** لقباً غائباً — يقنّن الموجود فقط. اختراعه
  // كان سيسم مساعدةً أو موظفاً بـ«د.» وهو خطأ مهني؛ ومسارُ الاكتساب الوحيد هو
  // منتقي الإعدادات بيد المالك. والوحدة صفر-كتابة: لا تلمس أي جدول.
  window.SyDentName = (function () {
    // الأنماط منفصلة بحرفها الأول (همزة/ألف مقابل دال) فترتيبها لا أثر له —
    // الحامل الحقيقي هو **اشتراط الفاصل**: نقطة أو مسافة بعد الحرف المفرد.
    // بدونه يُقصّ الحرف الأول من اسمٍ يبدأ بدال («دانا» ⇒ «د. انا») أو من
    // اسمٍ يبدأ بألف تليها دال («ادهم» ⇒ «أ.د. هم») — ولهذا نقطةُ «أ.د»
    // إلزامية بالنمط لا اختيارية.
    var PATS = [
      { canon: 'أ.د.', re: /^[أاإٱ]\s*\.\s*د\s*\.?\s*/ },
      { canon: 'أ.د.', re: /^[أاإٱ]ستاذ\s+(?:ال)?دكتور(?:ة)?\s*\.?\s*/ },
      { canon: 'د.',   re: /^(?:ال)?دكتور(?:ة)?\s*\.?\s*/ },
      { canon: 'د.',   re: /^د\s*\.\s*/ },
      { canon: 'د.',   re: /^د\s+/ }
    ];

    function clean(s) {
      return String(s === null || s === undefined ? '' : s).replace(/\s+/g, ' ').trim();
    }
    // يفصل اللقب عن الاسم المجرّد. بلا لقب ⇒ title = ''.
    function split(s) {
      var v = clean(s);
      for (var i = 0; i < PATS.length; i++) {
        var m = PATS[i].re.exec(v);
        if (m && v.slice(m[0].length).trim()) {
          return { title: PATS[i].canon, name: v.slice(m[0].length).trim() };
        }
      }
      return { title: '', name: v };
    }
    function compose(title, name) {
      var t = clean(title), n = clean(name);
      if (!n) return '';
      return t ? (t + ' ' + n) : n;
    }
    // تقنين عرضٍ صرف: يوحّد صيغة اللقب الموجود ولا يضيف لقباً غائباً.
    // القيمة التي لا تُحلّ لاسم (لقبٌ وحده مثلاً) تُعاد كما هي — لا تُفرَّغ.
    function display(s) { return compose(split(s).title, split(s).name) || clean(s); }

    return { split: split, compose: compose, display: display, TITLES: ['د.', 'أ.د.'] };
  })();

  // ─────────────────────────────────────────────────────────
  // Migration 107 — عملة العيادة (رمز عرض فقط)
  // ─────────────────────────────────────────────────────────
  // تُختار مرّة واحدة عند التسجيل (auth.html) وتُخزَّن في
  // clinic_settings.currency. **لا تُغيَّر بعدها إطلاقاً** — لا واجهة تعديل
  // في settings.html، لأن التغيير يقلب رمز كل التاريخ المالي بلا تحويل.
  //
  // ما تفعله هذه الوحدة: توفير الرمز (ل.س / $) **متزامناً** لكل مواضع
  // العرض. لا تلمس أي رقم ولا أي جدول مالي — قاعدة العزل المالي محفوظة
  // بالبناء (صفر كتابة، والقراءة الوحيدة عمود نصّي في clinic_settings).
  //
  // لماذا localStorage: الصفحات ترسم المبالغ قبل أن ينتهي أي استعلام
  // async، فلو اعتمدنا على DB وحده لومض «ل.س» على شاشة عيادة دولار.
  // التسلسل: (1) تسجيل الدخول يبذر القيمة قبل التحويل، (2) كل صفحة تقرأ
  // القيمة الدافئة متزامناً عند التحميل، (3) sidebar.js يحدّثها من DB
  // على كل صفحة (ضمن استعلام clinic_settings القائم — صفر استعلام إضافي).
  // فرق المصدرين مستحيل عملياً لأن القيمة غير قابلة للتغيير أصلاً.
  //
  // fail-safe: أي خطأ في أي مرحلة ⇒ 'SYP' (ل.س) — سلوك ما قبل الميزة حرفياً.
  window.SyDentCurrency = (function () {
    var LS_KEY = 'sydent_currency';
    var LS_MC  = 'sydent_mc';        // M125: علم تعدد العملات (دافئ ومتزامن)
    var _code = null;
    var _mc   = null;

    function norm(c) { return (c === 'USD') ? 'USD' : 'SYP'; }
    function labelOf(c) { return norm(c) === 'USD' ? '$' : 'ل.س'; }

    // قراءة دافئة متزامنة عند تحميل الملف
    try {
      var w = localStorage.getItem(LS_KEY);
      if (w) _code = norm(w);
      var wm = localStorage.getItem(LS_MC);
      if (wm !== null) _mc = (wm === '1');
    } catch (e) { /* خصوصية/حصّة ممتلئة → يبقى null ⇒ SYP وتعدّد مطفأ */ }

    function code() { return _code || 'SYP'; }

    // M125: هل العيادة بوضع تعدد العملات؟ الغياب = مطفأ (الاتجاه الآمن —
    // عيادة أحادية لا ترى أي مبدّل ولا أي تغيير بصري إطلاقاً).
    function multi() { return _mc === true; }
    function setMulti(v) {
      var n = (v === true);
      _mc = n;
      try { localStorage.setItem(LS_MC, n ? '1' : '0'); } catch (e) {}
      return n;
    }

    function set(c) {
      var n = norm(c);
      var changed = (_code !== n);
      _code = n;
      try { localStorage.setItem(LS_KEY, n); } catch (e) {}
      if (changed) { try { paint(); } catch (e2) {} }
      return n;
    }

    function clear() {
      _code = null;
      _mc = null;
      try { localStorage.removeItem(LS_KEY); localStorage.removeItem(LS_MC); } catch (e) {}
    }

    // تحميل من DB لمالك معلوم. تتسامح مع غياب العمود (قبل Migration 107).
    async function load(ownerId) {
      try {
        if (!window.sb || !ownerId) return code();
        var res = await window.sb.from('clinic_settings')
          .select('currency, multi_currency_enabled').eq('owner_id', ownerId).maybeSingle();
        // عمود غائب (قبل M125) يُفشل الـselect كاملاً بـPostgREST ⇒ إعادة محاولة
        // بالعمود القديم وحده، فالعملة تصل والعلم يبقى مطفأً (الاتجاه الآمن).
        if (res && res.error) {
          res = await window.sb.from('clinic_settings')
            .select('currency').eq('owner_id', ownerId).maybeSingle();
        }
        if (res && res.error) return code();          // 42703 قبل M107 → الدافئ يصمد
        if (res && res.data) {
          if (res.data.currency) set(res.data.currency);
          if (Object.prototype.hasOwnProperty.call(res.data, 'multi_currency_enabled')) {
            setMulti(res.data.multi_currency_enabled === true);
          }
        }
      } catch (e) { /* شبكة/RLS → الدافئ يصمد */ }
      return code();
    }

    // تعبئة كل العناصر الثابتة في الـHTML الموسومة بـ[data-cur].
    // النص يُكتب عبر textContent (صفر XSS بالبناء).
    function paint(root) {
      var lbl = labelOf(_code);
      var nodes = (root || document).querySelectorAll('[data-cur]');
      for (var i = 0; i < nodes.length; i++) nodes[i].textContent = lbl;
      return lbl;
    }

    return { code: code, label: function () { return labelOf(_code); },
             set: set, clear: clear, load: load, paint: paint, norm: norm,
             multi: multi, setMulti: setMulti, labelOf: labelOf };
  })();

  // ═══════════════════════════════════════════════════════════════════════
  // قاعدة #481 — SyDentCurBag: كيسُ القراءة المقسوم بالعملة (مصدرٌ واحد)
  // ═══════════════════════════════════════════════════════════════════════
  // نظيرُ SyDentCurPick على طرف القراءة: هناك مبدّلٌ واحد يكتب العملة، وهنا
  // كيسٌ واحد يقرؤها. وُلد بعد أن تكاثرت نظائرُ الصياغة بأربعة ملفات خلال
  // جلسةٍ واحدة — وأربعُ نسخٍ تنحرف هو حرفياً الصنفُ الذي يحاربه المشروع
  // بكل مكانٍ آخر. المُنسِّق يُمرَّر لأن كل صفحة تملك منسِّقها (fmt · fmtCost
  // · fmtAmount)، والكيسُ لا يعرف كيف تُرسَم الأرقام ولا يجب أن يعرف.
  /* v548 (جولة قصّ 1000 صفّ): حدُّ PostgREST 1000 صفّ للطلب يقصّ كلَّ قراءةٍ جماعية بصمت (قائمةُ المرضى · كلُّ المواعيد ·
     الجلسات · الذمم…). هذا الجالبُ المشترك يصفّح بـorder('id').range بصفحات 1000 — يُبنى الاستعلامُ من جديد لكل صفحة
     (البنّاءُ قابلٌ للتغيير) — ويرجع الشكلَ نفسَه { data, error } فيبقى كلُّ فرعِ خطأٍ/هجرةٍ مفقودة عند المستدعي كما هو.
     الترتيبُ الأصلي للاستعلام يبقى أولاً و`id` كاسرُ تعادلٍ ثابت بين الصفحات. (#699) */
  window.SyDentFetchAll = async function (build, orderKeys) {
    /* v590: الجداولُ بلا عمود id (مفتاحٌ مركّب — teeth_status) تمرّر أعمدةَ ترتيبها؛ order('id') عليها
       كان خطأً صامتاً (42703) فاختفت مراقباتُ الأسنان من المتابعة كلياً منذ v548. */
    /* v804: الصفحاتُ كانت تُطلب واحدةً واحدة — كلُّ ألف صفٍّ جولةُ شبكة (0.5–1 ث من سوريا)، فعيادةٌ بسنةِ عملٍ تنتظر
       عشرات الجولات عند كل فتح. الصفحةُ الأولى وحدها كما كانت (معظمُ القراءات تنتهي عندها بلا أي طلبٍ زائد)، وما بعدها
       أمواجٌ متوازية تتضاعف (2 ثم 4 ثم WAVE_MAX): الطلباتُ نفسُها بالعناوين نفسِها (فكاشُ الأوفلاين كما هو)، تُجمَع
       بترتيب صفحاتها، ويقف الجمعُ عند أول صفحةٍ ناقصة — وما طُلب بعدها بالموجة نفسها يقع خلف نهاية البيانات فيُهمَل
       (نتيجتُه وخطؤه معاً). خطأُ صفحةٍ قبل النهاية يُرجَع بالشكل نفسه { data:null, error }، واستثناؤها يُرمى كما كان. */
    var PAGE = 1000, WAVE_MAX = 8, out = [], next = 0, wave = 1;
    var keys = Array.isArray(orderKeys) ? orderKeys : [orderKeys || 'id'];
    var fetchPage = function (i) {
      var q = build();
      for (var ki = 0; ki < keys.length; ki++) q = q.order(keys[ki]);
      return Promise.resolve(q.range(i * PAGE, i * PAGE + PAGE - 1))
        .then(function (r) { return { r: r }; }, function (e) { return { e: e, threw: true }; });
    };
    for (;;) {
      var batch = [];
      for (var w = 0; w < wave; w++) batch.push(fetchPage(next + w));
      var got = await Promise.all(batch);
      for (var g = 0; g < got.length; g++) {
        if (got[g].threw) throw got[g].e;
        var res = got[g].r;
        if (!res || res.error) return { data: null, error: (res && res.error) || { message: 'fetch_failed' } };
        var rows = res.data || [];
        out = out.concat(rows);
        if (rows.length < PAGE) return { data: out, error: null };
      }
      next += wave;
      wave = Math.min(wave * 2, WAVE_MAX);
    }
  };

  window.SyDentCurBag = (function () {
    function make() { return { SYP: 0, USD: 0 }; }
    function defCur() { try { return window.SyDentCurrency.code(); } catch (e) { return 'SYP'; } }
    function lblOf(c) { try { return window.SyDentCurrency.labelOf(c); } catch (e) { return (c === 'USD') ? '$' : 'ل.س'; } }
    // الطبقات ذات الحركة، بترتيب عملة العيادة أولاً (سابقة v200: الترتيب
    // يتبع عملة العيادة لا قائمةً مثبّتة).
    function active(bag) {
      var def = defCur();
      return (def === 'USD' ? ['USD', 'SYP'] : ['SYP', 'USD'])
        .filter(function (c) { return ((bag && bag[c]) || 0) !== 0; });
    }
    // bare = المواضع التي لم يكن فيها وسمٌ أصلاً: الطبقة الواحدة بعملة
    // العيادة تُخرج رقماً عارياً فيبقى مخرجُ العيادة الأحادية بايت-مطابقاً
    // للسابق، ولا تظهر القسمة إلا حين يكون للطبقة الثانية حركةٌ فعلية.
    function text(bag, f, bare) {
      var def = defCur(), act = active(bag);
      if (!act.length) return bare ? f(0) : (f(0) + ' ' + lblOf(def));
      if (bare && act.length === 1 && act[0] === def) return f(bag[act[0]]);
      return act.map(function (c) { return f(bag[c]) + ' ' + lblOf(c); }).join(' · ');
    }
    return { make: make, text: text, active: active, defCur: defCur, lblOf: lblOf };
  })();

  /* ═══ SYDENT_PAYROLL_MODULE_START ═══ */
  // ═══════════════════════════════════════════════════════════════════════
  // v382 — SyDentPayroll: تقسيمُ الراتب على الفترة وتصنيفُ دفعات الموظفين (مصدرٌ واحد)
  // ═══════════════════════════════════════════════════════════════════════
  // يستهلكه صفحتا الرواتب (payouts.html) وتقارير الأطباء (provider-reports.html).
  // نقيٌّ تماماً: لا DB ولا DOM — يُستخرَج بين الماركرَين ويُثبَت بالحارس.
  //
  //  • salaryFraction(start, end): نسبةُ الفترة من الشهور بأيام كل شهرٍ الفعلية
  //    (كانون الثاني 31 · شباط 28/29 …) — فالشهرُ الكامل = 1 بالضبط مهما كان
  //    طولُه، والتقسيمُ جمعيّ (1–15 + 16–31 = 1). كانت القسمةَ الثابتة على 30
  //    فأعطت الشهرَ 31 يوماً 103.3٪ من الراتب وشباط 93.3٪ (بلاغ المالك
  //    17 أيلول 2026؛ الأيامُ الفعلية هي الطريقة المعتمدة بأنظمة الرواتب:
  //    Personio · Xero · Gusto · وزارة القوى العاملة بسنغافورة).
  //  • prorateSalary(monthly, start, end, cur): راتبُ الفترة مقرَّباً لوحدة
  //    عملته (سنتُ الدولار · ليرةٌ صحيحة).
  //  • payoutParts(po, model, salaryDueFn): تفكيكُ دفعةٍ إلى راتب/حصّة/مكافأة/يدوي:
  //    التفصيلُ المخزَّن إن وُجد، وإلا حسب نموذج التعويض — راتب ⇒ راتبٌ كلّها ·
  //    نسبة ⇒ حصّةٌ كلّها · راتب+نسبة ⇒ الراتبُ أولاً حتى مستحقّ فترتها والباقي
  //    حصّة · بدون ⇒ يدويّ لا يُخصم من شيء. تُغذّي حارسَ منع الدفع المزدوج.
  window.SyDentPayroll = (function () {
    // 'YYYY-MM-DD' → تاريخ UTC (يرفض القيم المستحيلة كـ2026-02-31 بدل تدويرها)
    function _d(iso) {
      if (!iso || typeof iso !== 'string') return null;
      var m = /^(\d{4})-(\d{2})-(\d{2})/.exec(iso);
      if (!m) return null;
      var y = +m[1], mo = +m[2] - 1, dd = +m[3];
      var d = new Date(Date.UTC(y, mo, dd));
      if (isNaN(d.getTime())) return null;
      if (d.getUTCFullYear() !== y || d.getUTCMonth() !== mo || d.getUTCDate() !== dd) return null;
      return d;
    }
    function daysInMonth(y, m0) { return new Date(Date.UTC(y, m0 + 1, 0)).getUTCDate(); }
    function salaryFraction(start, end) {
      var s = _d(start), e = _d(end);
      if (!s || !e || s > e) return 0;
      var frac = 0;
      var y = s.getUTCFullYear(), m = s.getUTCMonth();
      var ey = e.getUTCFullYear(), em = e.getUTCMonth();
      while (y < ey || (y === ey && m <= em)) {
        var dim  = daysInMonth(y, m);
        var from = (y === s.getUTCFullYear() && m === s.getUTCMonth()) ? s.getUTCDate() : 1;
        var to   = (y === ey && m === em) ? e.getUTCDate() : dim;
        frac += (to - from + 1) / dim;
        m++; if (m > 11) { m = 0; y++; }
      }
      return frac;
    }
    function roundCur(v, cur) {
      var n = Number(v) || 0;
      return (cur === 'USD') ? Math.round(n * 100) / 100 : Math.round(n);
    }
    function prorateSalary(monthly, start, end, cur) {
      var m = Number(monthly) || 0;
      if (m <= 0) return 0;
      return roundCur(m * salaryFraction(start, end), cur);
    }
    function hasBreakdown(po) {
      return ((Number(po && po.breakdown_salary) || 0)
            + (Number(po && po.breakdown_share)  || 0)
            + (Number(po && po.breakdown_bonus)  || 0)) > 0;
    }
    function payoutParts(po, model, salaryDueFn) {
      var amt = Number(po && po.amount) || 0;
      if (hasBreakdown(po)) {
        return { salary: Number(po.breakdown_salary) || 0, share: Number(po.breakdown_share) || 0,
                 bonus: Number(po.breakdown_bonus) || 0, manual: 0, explicit: true };
      }
      if (model === 'salary') return { salary: amt, share: 0, bonus: 0, manual: 0, explicit: false };
      if (model === 'none')   return { salary: 0, share: 0, bonus: 0, manual: amt, explicit: false };
      if (model === 'hybrid') {
        var due = (typeof salaryDueFn === 'function') ? (Number(salaryDueFn(po)) || 0) : 0;
        var sal = Math.min(amt, Math.max(0, due));
        return { salary: sal, share: amt - sal, bonus: 0, manual: 0, explicit: false };
      }
      return { salary: 0, share: amt, bonus: 0, manual: 0, explicit: false };   // percentage / legacy
    }
    // تقاطعُ مدَيَين مغلقَين من أيام ISO → {start,end} أو null
    function overlap(aS, aE, bS, bE) {
      if (!aS || !aE || !bS || !bE) return null;
      var s = (aS > bS) ? aS : bS, e = (aE < bE) ? aE : bE;
      return (s <= e) ? { start: s, end: e } : null;
    }
    // ── v384: سجلُّ النسب بتاريخ سريان (Migration 144) ──
    // history = [{from:'YYYY-MM-DD', pct:0..100}] — يُنظَّف ويُرتَّب تصاعدياً؛ المدخلاتُ
    // المعطوبة (تاريخٌ غير صالح · نسبةٌ خارج 0..100) تُسقَط لا تُدوَّر.
    function normalizeHistory(h) {
      if (typeof h === 'string') { try { h = JSON.parse(h); } catch (e) { h = []; } }
      if (!Array.isArray(h)) return [];
      var out = [];
      h.forEach(function (e) {
        if (!e || !_d(e.from)) return;
        var p = Number(e.pct);
        if (!isFinite(p) || p < 0 || p > 100) return;
        out.push({ from: String(e.from).slice(0, 10), pct: p });
      });
      out.sort(function (a, b) { return a.from < b.from ? -1 : a.from > b.from ? 1 : 0; });
      // تاريخان متطابقان ⇒ الأخيرُ يحكم (استبدال)
      var dedup = [];
      out.forEach(function (e) {
        if (dedup.length && dedup[dedup.length - 1].from === e.from) dedup[dedup.length - 1] = e; else dedup.push(e);
      });
      return dedup;
    }
    // النسبةُ السارية على تاريخٍ: آخرُ مدخلٍ from ≤ date؛ قبل أول مدخل ⇒ أولُ مدخل
    // (تعبئةُ الترحيل «منذ البداية»)؛ سجلٌّ فارغ ⇒ النسبةُ الحالية (fallbackPct).
    function rateAt(history, fallbackPct, date) {
      var h = normalizeHistory(history);
      if (!h.length) return Number(fallbackPct) || 0;
      var d = (date || '').slice(0, 10);
      var pct = h[0].pct;
      for (var i = 0; i < h.length; i++) { if (h[i].from <= d) pct = h[i].pct; else break; }
      return pct;
    }
    // إضافةُ نسبةٍ تسري من تاريخ (تستبدل مدخلَ التاريخ نفسه إن وُجد) → سجلٌّ جديد مرتّب
    function appendRate(history, from, pct) {
      var h = normalizeHistory(history);
      var p = Number(pct);
      if (!_d(from) || !isFinite(p) || p < 0 || p > 100) return h;
      return normalizeHistory(h.concat([{ from: String(from).slice(0, 10), pct: p }]));
    }
    // النسبُ المختلفة السارية ضمن فترة (للعرض: «متغيّرة بالفترة»)
    function ratesInRange(history, fallbackPct, start, end) {
      var h = normalizeHistory(history);
      if (!h.length) return [Number(fallbackPct) || 0];
      var seen = [], first = rateAt(h, fallbackPct, start);
      seen.push(first);
      h.forEach(function (e) { if (e.from > start && e.from <= end && seen.indexOf(e.pct) < 0) seen.push(e.pct); });
      return seen;
    }
    return { salaryFraction: salaryFraction, prorateSalary: prorateSalary, roundCur: roundCur,
             payoutParts: payoutParts, hasBreakdown: hasBreakdown, overlap: overlap, daysInMonth: daysInMonth,
             normalizeHistory: normalizeHistory, rateAt: rateAt, appendRate: appendRate, ratesInRange: ratesInRange };
  })();
  /* ═══ SYDENT_PAYROLL_MODULE_END ═══ */

  /* ═══ SYDENT_DISCOUNTS_MODULE_START ═══ */
  // M286 ج2 — «مَن يتحمّل الخصم؟» مصدرٌ واحد (نقيٌّ بلا DB/DOM؛ scripts/prove-discount-share.js يشغّله بين الماركرين):
  //  • التوزيعُ (FIFO) بصفحاته الثلاث (بطاقةُ المريض · المواعيد · أداةُ الإعدادات) يرى سعرَ الجلسة بعد خصوماتها المربوطة،
  //    فالدفعاتُ تذهب لجلسات الطبيب الصحيح ولا يسقط نقصُ خصمٍ على جلسةِ طبيبٍ آخر (قرارُ المالك 21/12/2026).
  //  • حصةُ الطبيب بالتقارير والرواتب: ما ينقص منها بكل خصم حسب «مَن يتحمّل» وأساسِ الحساب.
  window.SyDentDiscounts = (function () {
    function isLinked(a) {
      return !!(a && a.session_id && (a.kind === 'discount' || a.kind === 'write_off') && (Number(a.amount) || 0) > 0);
    }
    function _r2(v) { return Math.round((Number(v) || 0) * 100) / 100; }
    // مجموعُ الخصومات والإعدامات المربوطة بكل جلسة
    function bySession(adjs) {
      var m = {};
      (adjs || []).forEach(function (a) { if (isLinked(a)) m[a.session_id] = _r2((m[a.session_id] || 0) + Number(a.amount)); });
      return m;
    }
    // الجلساتُ بسعرها بعد خصوماتها — نسخٌ لا تمسّ الأصل، والسعرُ لا ينزل عن الصفر؛ جلسةٌ بلا خصمٍ تعود كما هي
    function netSessions(sessions, adjs) {
      var m = bySession(adjs);
      return (sessions || []).map(function (s) {
        var d = s && m[s.id];
        if (!d) return s;
        return Object.assign({}, s, { cost: Math.max(0, _r2((Number(s.cost) || 0) - d)) });
      });
    }
    function bearerOf(v) { return (v === 'shared' || v === 'provider') ? v : 'clinic'; }
    // ما ينقص من حصة الطبيب لو حُسبت على السعر كاملاً: العيادة 0 · مشترك = الخصم × نسبته · الطبيب = الخصمُ كاملاً
    function cut(amount, bearer, pct) {
      var a = Number(amount) || 0, b = bearerOf(bearer);
      if (a <= 0 || b === 'clinic') return 0;
      if (b === 'provider') return _r2(a);
      var p = Number(pct); if (!isFinite(p) || p < 0) p = 0; if (p > 100) p = 100;
      return Math.round(a * p) / 100;
    }
    // فرقُ الحصة بخصمٍ واحد عن حسابها كما هو، حسب أساس الحساب:
    //  الإنتاج · الصافي: الإنتاجُ لا يرى الخصم ⇒ −cut
    //  التحصيل · التحصيل بعد المخبر: التوزيعُ يُسقط الخصمَ من تحصيل جلسته فتنقص الحصةُ نسبتَه وحدها ⇒ +الخصم×النسبة − cut
    //    (العيادة: يُعوَّض الطبيبُ نسبتَه · مشترك: صفر · الطبيب: ينقص الباقي فوق نسبته)
    function shareDelta(amount, bearer, pct, basis) {
      var a = Number(amount) || 0;
      if (a <= 0) return 0;
      var c = cut(a, bearer, pct);
      if (basis === 'collection' || basis === 'collection_net') {
        var p = Number(pct); if (!isFinite(p) || p < 0) p = 0; if (p > 100) p = 100;
        return _r2(Math.round(a * p) / 100 - c);
      }
      return -c;
    }
    return { isLinked: isLinked, bySession: bySession, netSessions: netSessions, bearerOf: bearerOf, cut: cut, shareDelta: shareDelta };
  })();
  /* ═══ SYDENT_DISCOUNTS_MODULE_END ═══ */

  // ═══════════════════════════════════════════════════════════════════════
  // M125 — SyDentCurPick: مبدّل عملة الإدخال (مكوّن مشترك وحيد)
  // ═══════════════════════════════════════════════════════════════════════
  // العقد: كل حقل مال بالمنظومة يحمل لصيقةً فيها <span data-cur>، فبدل اثني
  // عشر مبدّلاً يدوياً تنحرف عن بعضها، هذا المكوّن يُركَّب على الحقل نفسه:
  //   mount(inputId)  → يحقن حبّتين (ل.س | $) ويضبط الحقل والوسم لعملته
  //   read(inputId)   → عملة الحفظ ('SYP' | 'USD')
  //   reset(inputId)  → يعيد الافتراضي عند كل فتح (درس تصفير المودالات)
  // ثوابت حاكمة:
  //   • عيادة أحادية (العلم مطفأ) ⇒ لا يُحقن شيء إطلاقاً و read تُرجع عملة
  //     العيادة ⇒ صفر تغيير بصري وصفر تغيير سلوكي — الميزة صامتة تماماً.
  //   • بلا أي تحويل ولا سعر صرف ولا اقتراح مبلغ: تبديل العملة يغيّر وسم
  //     الرقم لا قيمته، والرقم المكتوب يبقى كما هو بعهدة كاتبه.
  //   • الوسم يُبدَّل داخل نطاق الحقل وحده (form-group) فلا يلوّث لصائق
  //     حقول أخرى بالمودال نفسه.
  window.SyDentCurPick = (function () {
    var CUR = ['SYP', 'USD'];

    function el(id) {
      return (typeof id === 'string') ? document.getElementById(id) : (id || null);
    }
    function scopeOf(input, opts) {
      if (opts && opts.scope) return el(opts.scope) || input.parentElement;
      var fg = input.closest ? input.closest('.form-group') : null;
      return fg || input.parentElement;
    }
    function defCur() {
      try { return window.SyDentCurrency.code(); } catch (e) { return 'SYP'; }
    }
    function enabled() {
      try { return window.SyDentCurrency.multi() === true; } catch (e) { return false; }
    }
    // تكييف الحقل + الوسم لعملة بعينها. يعمل بوجود المبدّل وبغيابه.
    function applyCur(input, cur, opts) {
      var c = (cur === 'USD') ? 'USD' : 'SYP';
      input.dataset.cur = c;
      if (input.tagName === 'INPUT' && input.type === 'number') {
        input.step = (c === 'USD') ? '0.01' : '1';
        input.setAttribute('inputmode', (c === 'USD') ? 'decimal' : 'numeric');
      }
      var sc = scopeOf(input, opts);
      if (sc) {
        var lbl = (c === 'USD') ? '$' : 'ل.س';
        var spans = sc.querySelectorAll('[data-cur]');
        for (var i = 0; i < spans.length; i++) spans[i].textContent = lbl;
      }
      var row = input.__curRow;
      if (row) {
        for (var j = 0; j < row.__pills.length; j++) {
          var on = (row.__pills[j].dataset.curval === c);
          row.__pills[j].setAttribute('aria-pressed', on ? 'true' : 'false');
          row.__pills[j].style.background = on ? 'var(--green,#0e7a8c)' : 'transparent';
          row.__pills[j].style.color = on ? 'var(--on-green,#062018)' : 'var(--text2,#8aa)';
          row.__pills[j].style.fontWeight = on ? '800' : '600';
        }
      }
      if (opts && typeof opts.onChange === 'function') {
        try { opts.onChange(c); } catch (e) {}
      }
      return c;
    }

    // ── تفريغ المبلغ عند التبديل اليدوي (مصدر واحد للأسطول) ──────────────
    // القاعدة: رقمٌ كُتب تحت وحدةٍ لا يصحّ تحت غيرها — ٤٠٠٬٠٠٠ ل.س ليست
    // ٤٠٠٬٠٠٠ $. فالتبديل اليدوي يُفرِّغ الحقل وتوابعه ويطلب إعادة الكتابة.
    // حصراً بنقرة الطبيب: set/pin/reset/mount لا تُفرّغ شيئاً إطلاقاً — فرقُ
    // «النظام ضبط» عن «الطبيب بدّل» جوهريّ (عقد v177)، والتعبئة التلقائية
    // من الكتالوج وفتحةُ التعديل تبقيان بسلوكهما الحرفيّ السابق.
    function clearOne(node) {
      if (!node || typeof node.value === 'undefined') return false;
      if (String(node.value) === '') return false;
      node.value = '';
      // إطلاق input حقيقي: نظائرُ الحقل المربوطة (إعادة حساب القسط · مجموع
      // تفاصيل الدفعة · وهج زر القالب) تُحدَّث كما لو مسحه الطبيب بيده.
      try { node.dispatchEvent(new Event('input', { bubbles: true })); } catch (e) {}
      return true;
    }
    // opts.clearAlso: قائمة معرّفات أو محدّدات CSS لحقول المبالغ التابعة —
    // تصفير الإجمالي وترك القسط معبّأً يصنع خطةً نصفها بعملةٍ ونصفها بأخرى.
    function clearAmounts(input, opts) {
      var n = clearOne(input) ? 1 : 0;
      var list = (opts && opts.clearAlso) || [];
      for (var i = 0; i < list.length; i++) {
        var byId = document.getElementById(list[i]);
        if (byId) { if (clearOne(byId)) n++; continue; }
        var nodes = document.querySelectorAll(list[i]);
        for (var j = 0; j < nodes.length; j++) if (clearOne(nodes[j])) n++;
      }
      return n;
    }

    function mount(inputId, opts) {
      var input = el(inputId);
      if (!input) return null;
      opts = opts || {};
      // مركّب سلفاً ⇒ إعادة ضبط لا حقن ثانٍ (المودال يُفتح مراراً).
      if (input.__curRow) { return reset(input, opts); }
      if (!enabled()) { applyCur(input, takePin(input) || defCur(), opts); return read(input); }

      var row = document.createElement('div');
      row.className = 'cur-pick';
      row.setAttribute('role', 'group');
      // align-self:flex-start ليس تجميلاً: الصفّ يُحقن بـinsertBefore فيصير
      // **عنصر flex** داخل حاويته، وحاويةٌ عمودية (settings.html تعرّف
      // .form-group كذلك) تمدّه على كامل العرض بافتراض align-items:stretch
      // — وinline-flex لا تحميه لأنها تحكم كيف يصفّ أولادَه لا كيف يضعه
      // أبوه. والخاصية بلا مفعولٍ إطلاقاً خارج حاويات flex/grid، فالأسطح
      // التسعة الأخرى مخرجها بايت-مطابق — والعلاج بالمكوّن لا برقعةٍ
      // بصفحةٍ واحدة كي لا يتكرّر بصمت (patients.html وappointments.css
      // تعرّفان .form-group عمودية كذلك: لغمان كامنان يُغلقان هنا).
      row.style.cssText = 'display:inline-flex;align-self:flex-start;gap:2px;'
        + 'padding:2px;margin-bottom:6px;'
        + 'border:1px solid var(--border,rgba(120,150,180,.35));border-radius:8px;';
      row.__pills = [];
      CUR.forEach(function (c) {
        var b = document.createElement('button');
        b.type = 'button';
        b.dataset.curval = c;
        b.textContent = (c === 'USD') ? '$' : 'ل.س';
        /* v450: حشوةٌ أضيق بعد نقل الحبّتين بجانب الحقل — تترك للمبلغ عرضاً
           كافياً بالأعمدة الضيّقة (عمودُ المبلغ ≈210px بنافذة المصروف). */
        b.style.cssText = 'border:none;border-radius:6px;padding:4px 9px;cursor:pointer;'
          + 'font-family:Cairo,sans-serif;font-size:12px;background:transparent;white-space:nowrap;';
        b.addEventListener('click', function () {
          // القفل حارسٌ بالكود لا بسمة disabled وحدها: العملة المقفولة
          // (سداد مخبر يتبع عملة أمره) يجب ألا تتبدّل بأي مسار.
          if (row.__locked) return;
          if (input.dataset.cur === c) return;   // نفس العملة ⇒ صفر فعل
          var _cleared = clearAmounts(input, opts);
          applyCur(input, c, opts);
          if (_cleared && typeof window.showToast === 'function') {
            window.showToast('💱 بدّلت العملة — أعد كتابة المبلغ بـ' + (c === 'USD' ? '$' : 'ل.س'));
          }
        });
        row.appendChild(b);
        row.__pills.push(b);
      });
      input.__curRow = row;
      /* v450: كان الصفُّ يُحقن **فوق** الحقل فيطول عمودُ المبلغ ٣٢px عن عمود
         التاريخ بجانبه فتختلّ محاذاةُ الصفّ (بلاغُ المالك بصورة «مصروف جديد»).
         الحبّتان صارتا **بجانب الحقل** داخل سطرٍ واحد (الحقل يتمدّد والحبّتان
         بعرضهما الطبيعي)، فارتفاعُ المجموعة = ارتفاعُ أي حقلٍ آخر بالصفّ،
         والمحاذاةُ سليمةٌ بكل الأسطح بلا رقعةٍ بصفحة. */
      var wrap = document.createElement('div');
      wrap.className = 'cur-field';
      wrap.style.cssText = 'display:flex;align-items:center;gap:8px;width:100%;';
      row.style.marginBottom = '0';
      row.style.alignSelf = 'center';
      row.style.flex = '0 0 auto';
      input.parentElement.insertBefore(wrap, input);
      wrap.appendChild(input);
      wrap.appendChild(row);
      input.style.flex = '1 1 auto';
      input.style.minWidth = '0';
      wrap.style.minWidth = '0';
      return applyCur(input, opts.lock || opts.initial || takePin(input) || defCur(), opts);
    }

    // قفل العملة (سداد المخبر يتبع عملة أمره): يخفي الاختيار ويثبّت القيمة.
    function lock(inputId, cur, opts) {
      var input = el(inputId);
      if (!input) return null;
      var c = applyCur(input, cur, opts || {});
      if (input.__curRow) {
        input.__curRow.__locked = true;
        for (var i = 0; i < input.__curRow.__pills.length; i++) {
          input.__curRow.__pills[i].disabled = true;
          input.__curRow.__pills[i].style.cursor = 'default';
        }
      }
      return c;
    }
    function unlock(inputId) {
      var input = el(inputId);
      if (input && input.__curRow) {
        input.__curRow.__locked = false;
        for (var i = 0; i < input.__curRow.__pills.length; i++) {
          input.__curRow.__pills[i].disabled = false;
          input.__curRow.__pills[i].style.cursor = 'pointer';
        }
      }
    }

    function reset(inputId, opts) {
      var input = el(inputId);
      if (!input) return defCur();
      unlock(input);
      return applyCur(input, (opts && opts.lock) || takePin(input) || defCur(), opts || {});
    }

    // ضبطٌ برمجي للعملة بلا قفل: تُستعمله التعبئة التلقائية من الكتالوج
    // لتقول «هذا سعرٌ بهذه العملة» مع إبقاء التبديل بيد الطبيب. لا يُطلق
    // onChange عمداً — الفرق بين «النظام ضبط» و«الطبيب بدّل» جوهريّ:
    // الأول يرافق سعراً صحيحاً، والثاني يُبطِل السعر المعبّأ.
    function set(inputId, cur) {
      var input = el(inputId);
      if (!input) return defCur();
      return applyCur(input, cur, null);
    }

    // pin: «هذا السجلّ عملته كذا» — يصمد أمام mount اللاحق ويُستهلك مرةً واحدة.
    // وُلد من عطلٍ حقيقي: مسارات التعديل تُعبّئ الحقول أولاً ثم تفتح المودال،
    // فكان set يضبط العملة ثم mount يعيدها لعملة العيادة فيُقرأ راتبُ الدولار
    // ليرةً. الحلّ ألّا يعتمد الصواب على ترتيب نداءين ببعد ثلاثين سطراً.
    function pin(inputId, cur) {
      var input = el(inputId);
      if (!input) return defCur();
      var c = (cur === 'USD') ? 'USD' : 'SYP';
      input.dataset.curPin = c;
      return applyCur(input, c, null);
    }
    function takePin(input) {
      if (!input || !input.dataset) return null;
      var p = input.dataset.curPin;
      if (!p) return null;
      delete input.dataset.curPin;          // يُستهلك مرةً — لا يعلَق للسجل التالي
      return (p === 'USD') ? 'USD' : 'SYP';
    }

    // عملة الحفظ. الغياب أو الإطفاء ⇒ عملة العيادة (صفر انحدار بالبناء).
    function read(inputId) {
      var input = el(inputId);
      if (!input || !input.dataset || !input.dataset.cur) return defCur();
      return (input.dataset.cur === 'USD') ? 'USD' : 'SYP';
    }

    return { mount: mount, read: read, reset: reset, lock: lock, unlock: unlock,
             set: set, pin: pin, enabled: enabled, applyCur: applyCur };
  })();

  // الاختصار المستعمل في كل مواضع الدمج النصّي: fmt(x) + ' ' + curLbl()
  window.curLbl = function () { return window.SyDentCurrency.label(); };
  window.paintCurrency = function (root) { return window.SyDentCurrency.paint(root); };

  // الرسم الأولي بالقيمة الدافئة فور جهوزية الـDOM (قبل أي استعلام).
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', function () {
      try { window.SyDentCurrency.paint(); } catch (e) {}
    });
  } else {
    try { window.SyDentCurrency.paint(); } catch (e) {}
  }

  // ─────────────────────────────────────────────────────────
  // Phase F — SyDentAuth namespace (platform admin checks)
  // ─────────────────────────────────────────────────────────
  // Single source of truth for "is this user a platform admin?".
  // Reads from the platform_admins table (Phase F Migration 30) instead
  // of the legacy doctors.role='admin' flag.
  //
  // Why a helper instead of inline queries:
  //   • 12 sites used to inline the same pattern — moved them all here
  //   • Easier to audit / change auth-source in future
  //   • Returns a consistent { isAdmin, error } shape for caller logic
  //
  // Fail-closed semantics: any DB error → isAdmin=false. The caller treats
  // this as "not an admin" rather than blocking — matches pre-Phase-F
  // behavior where errors fell through to non-admin code paths.
  window.SyDentAuth = window.SyDentAuth || {};

  window.SyDentAuth.isPlatformAdmin = async function(userId) {
    if (!userId || !window.sb) return { isAdmin: false, error: 'no_user_or_sb' };
    /* v1006 — الفحصُ نفسه كان يُرسَل 2–3 مرات بكل فتحة صفحة (بوابة الحساب · قفل التطبيق · اللوحة) — طلباتٌ زائدة
       على شبكةٍ ضعيفة. الطلبُ الجاري يُشارَك، والنتيجةُ النظيفة تُعاد 15 ثانية؛ الخطأ لا يُحفظ (المحاولة التالية تسأل
       الخادم من جديد). الذاكرةُ بالصفحة وحدها ولكل مستخدمٍ بمعرّفه. */
    var memo = window.SyDentAuth._ipaMemo || (window.SyDentAuth._ipaMemo = {});
    var hit = memo[userId];
    if (hit && (!hit.at || Date.now() - hit.at < 15000)) return hit.p;
    var mine = { at: 0, p: null };
    mine.p = (async function () {
    try {
      var res = await window.sb.from('platform_admins')
        .select('user_id').eq('user_id', userId).maybeSingle();
      if (res.error) {
        console.warn('[SyDentAuth] isPlatformAdmin error:', res.error.message);
        return { isAdmin: false, error: res.error.message };
      }
      var isAdm = !!res.data;
      /* نتيجة نظيفة حصراً: فرع res.error أعلاه وفرع catch أدناه لا يلمسان
         العلامة إطلاقاً — الخطأ ليس دليلاً على عدم-الأدمن. */
      _padmHint(isAdm ? userId : null);
      return { isAdmin: isAdm, error: null };
    } catch (e) {
      console.warn('[SyDentAuth] isPlatformAdmin exception:', e && e.message);
      return { isAdmin: false, error: (e && e.message) || 'exception' };
    }
    })();
    memo[userId] = mine;
    mine.p.then(function (r) {
      if (memo[userId] !== mine) return;
      if (r && !r.error) mine.at = Date.now(); else delete memo[userId];
    });
    return mine.p;
  };

  // Count rows in platform_admins. Used by last-admin guards in admin.html
  // (suspend/delete/demote workflows must ensure at least 1 admin remains
  // after the operation, otherwise the platform locks itself out).
  window.SyDentAuth.countPlatformAdmins = async function() {
    if (!window.sb) return { count: 0, error: 'no_sb' };
    try {
      var res = await window.sb.from('platform_admins')
        .select('user_id', { count: 'exact', head: true });
      if (res.error) {
        return { count: 0, error: res.error.message };
      }
      return { count: res.count || 0, error: null };
    } catch (e) {
      return { count: 0, error: (e && e.message) || 'exception' };
    }
  };

  // ─────────────────────────────────────────────────────────
  // M139 — tenantGateStatus: حالةُ طلب التجربة لمستأجرٍ مصادَق، بلا fail-open
  // على «لا صفّ».
  // ─────────────────────────────────────────────────────────
  // المشخَّص حيّاً (13 أيلول 2026): التسجيل خطوتان بلا معاملة (auth.signUp ثم
  // إدراج trial_requests). فشلُ الثانية (رقمٌ مكرَّر · انقطاع) يترك حساب auth
  // يتيماً؛ وكانت البوابتان (auth.html + ensureAccountAccessible) تقرآن «لا
  // صفّ» على أنه حسابٌ موروث ⇒ fail-open ⇒ دخولٌ كامل بلا موافقة الأدمن ولا
  // ظهورٍ بلوحته. القاعدةُ الحيّة حملت يتيمَين حقيقيَّين بهذا الصنف.
  //
  // العقد:
  //   • خطأُ قراءة (شبكة/RLS) ⇒ { status:null, error } — المستدعي يبقى fail-open
  //     كما كان (RLS تحمي البيانات؛ لا نُقفل على عطلٍ عابر).
  //   • صفٌّ موجود ⇒ { status }.
  //   • لا صفّ ⇒ شفاءٌ ذاتي: يُعاد إنشاء الطلب من user_metadata بحالة 'new'
  //     (سياسة trial_requests_self_insert تسمح بها) فيظهر للأدمن فوراً
  //     (Realtime M69) ⇒ { status:'new', healed:true }.
  //   • فشلُ الإدراج (فهرسُ هاتف/بريد فريد · أي رفض) ⇒ { status:'orphan' } —
  //     المستدعي يُسجّل الخروج ويعرض رسالةَ دعم. لا مسارَ يُدخل «لا صفّ».
  // الأدمن لا يمرّ من هنا (يُفحص قبله في كل مستدعٍ).
  window.SyDentAuth.tenantGateStatus = async function(user) {
    if (!user || !user.id || !window.sb) return { status: null, error: 'no_user_or_sb' };
    var res = await window.sb.from('trial_requests')
      .select('status').eq('user_id', user.id).maybeSingle();
    if (!res || res.error) return { status: null, error: (res && res.error && res.error.message) || 'read_failed' };
    if (res.data) return { status: res.data.status, error: null };

    /* v972 — «لا صفّ» حكمٌ قد يُخرج صاحبَه من حسابه (orphan)، فلا يُؤخذ إلا من الخادم نفسه وبجلسةٍ حيّة. قراءةٌ خرجت
       بلا هوية صاحبها (جلسةٌ تعذّر تجديدها على شبكةٍ ضعيفة) أو خُدِمت من نسخةٍ مكاشة تعود «فارغةً» بنجاح — وكانت
       تُخرج صاحبَ حسابٍ سليم برسالة «غير مكتمل التسجيل». العدُّ بـHEAD لا يُكاش ولا يُخدَم من نسخةٍ محفوظة؛ وكلُّ ما
       دون جوابٍ صريح من الخادم خطأُ قراءة (fail-open كما بالعقد أعلاه). اليتيمُ الحقيقي جلستُه حيّة فلا يتغيّر مسارُه. */
    var live = false;
    try {
      var sr = await window.sb.auth.getSession();
      var ss = sr && sr.data && sr.data.session;
      live = !!(ss && ss.user && ss.user.id === user.id && ss.expires_at && ss.expires_at * 1000 > Date.now());
    } catch (eS) { live = false; }
    if (!live) return { status: null, error: 'no_live_session' };
    var chk = await window.sb.from('trial_requests')
      .select('user_id', { count: 'exact', head: true }).eq('user_id', user.id);
    if (!chk || chk.error || typeof chk.count !== 'number') {
      return { status: null, error: (chk && chk.error && chk.error.message) || 'confirm_failed' };
    }
    if (chk.count > 0) return { status: null, error: 'stale_read' };

    var md = user.user_metadata || {};
    var name = String(md.full_name || md.name || '').trim();
    if (!name) name = String(user.email || '').split('@')[0] || 'حساب بلا اسم';
    var phone = String(md.phone || '').replace(/\D/g, '');
    var syn = String(md.syndicate_no || '').trim();
    var city = String(md.syndicate_branch || '').trim();
    var payload = {
      name: name,
      phone: phone || null,
      email: user.email || null,
      city: city || null,
      syndicate_no: syn || null,
      notes: 'أُعيد إنشاء الطلب تلقائياً عند الدخول — حساب auth بلا طلب تجربة',
      status: 'new',
      user_id: user.id
    };
    var ins = await window.sb.from('trial_requests').insert(payload);
    /* v972: إدراجٌ لم يصل الخادم (عطلُ شبكة — بلا رمز خطأ) ليس رفضاً: خطأُ قراءة كغيره، لا «يتيم» */
    if (!ins || (ins.error && !ins.error.code)) {
      return { status: null, error: (ins && ins.error && ins.error.message) || 'insert_unreachable' };
    }
    if (ins.error) {
      console.warn('[SyDentAuth] orphan auth user — trial_requests self-heal failed:', ins && ins.error && ins.error.message);
      return { status: 'orphan', error: (ins && ins.error && ins.error.message) || 'insert_failed',
               conflict: !!(ins && ins.error && ins.error.code === '23505') };
    }
    console.warn('[SyDentAuth] orphan auth user — trial_requests row re-created (status=new)');
    return { status: 'new', healed: true, error: null };
  };

  // ─────────────────────────────────────────────────────────
  // Phase 7.6F — ensureAccountAccessible
  // ─────────────────────────────────────────────────────────
  // Called by tenant pages AFTER authentication (sbGetUser / sbRequireAuth).
  // Blocks access when the trial_request is in a non-accessible state:
  //   • 'new'       → admin hasn't reviewed yet → redirect to pending.html
  //   • 'rejected'  → admin declined → sign-out + redirect to landing
  //   • 'suspended' → admin paused service → sign-out + redirect to landing
  // For 'accepted' (incl. trial/monthly/yearly/permanent) the gate is a pass-through.
  //
  // Skip rules:
  //   • Admin users (platform_admins) always bypass — they manage the platform
  //     and don't have a tenant trial_request.
  //   • M139: a tenant with NO trial_requests row is NOT grandfathered any more
  //     (live DB: zero legacy rows; the only such users were orphans from a
  //     failed signup step 2). tenantGateStatus re-creates the row as 'new'
  //     (→ pending.html, visible to the admin) or denies (→ auth.html?denied=orphan).
  //
  // Returns: true if the account is accessible, false if a redirect was issued.
  // Callers should `if (!await ensureAccountAccessible()) return;` to short-circuit.
  //
  // Resilience: a READ error (network/RLS) → fail-open (return true).
  // We prefer letting an authenticated user IN over a false-positive lockout,
  // because the per-page RLS rules already protect tenant data.
  window.ensureAccountAccessible = async function(user) {
    try {
      if (!user) user = await window.sbGetUser();
      if (!user) return false; // shouldn't get here — caller should auth-check first

      // Admin bypass: platform users have no tenant subscription.
      // Phase F: switched from doctors.role='admin' to platform_admins table.
      var adminCheck = await window.SyDentAuth.isPlatformAdmin(user.id);
      if (adminCheck.isAdmin) return true;

      // Read the trial_request for this user (M139: no row ⇒ self-heal or deny —
      // never fail-open; only a READ error stays fail-open).
      var gate = await window.SyDentAuth.tenantGateStatus(user);
      if (gate.error && gate.status === null) return true; // read failed → fail-open (RLS still gates data)

      var status = gate.status;

      // 'accepted' covers all paid/trial active states (plan field carries the tier).
      // M141: …والاشتراك داخله — التجربة المنتهية محجوبة عدا صفحة الاشتراك، والمدفوع
      // المنتهي للقراءة (للمالك). القرار كله بـSyDentSub.applyPageGate (fail-open).
      if (status === 'accepted') {
        if (window.SyDentSub) return await window.SyDentSub.applyPageGate();
        return true;
      }

      // Non-accessible states → redirect.
      if (status === 'new') {
        window.location.replace('pending.html');
        return false;
      }
      if (status === 'rejected' || status === 'suspended' || status === 'orphan') {
        try { await window.sb.auth.signOut({ scope: 'local' }); } catch(e){}
        window.location.replace('auth.html?denied=' + encodeURIComponent(status));
        return false;
      }
      // Unknown status → fail-open (don't lock out on a typo'd value).
      return true;
    } catch(err) {
      console.warn('[ensureAccountAccessible] gate error (fail-open):', err);
      return true;
    }
  };

  // تسجيل خروج
  window.sbSignOut = async function() {
    /* الطابور المعلّق لا يُحذف عند الخروج (كان wipe يمسحه بصمت) — كاش القراءة
       تمسحه لفّة signOut؛ وإن وُجد ما لم يُرفع يُسأل المستخدم أولاً. */
    try { if (window.SyDentSyncGuard && !(await window.SyDentSyncGuard.beforeLogout())) return; } catch (e) {}
    // Migration 107: امسح العملة الدافئة كي لا يرث حسابٌ آخر على نفس الجهاز
    // رمز العيادة السابقة قبل أن يصل استعلام sidebar.
    try { if (window.SyDentCurrency) window.SyDentCurrency.clear(); } catch (e) {}
    try { if (window.SyAudit) await window.SyAudit.noteLogout(); } catch (e) {}
    await window.sb.auth.signOut();
    window.location.href = 'auth.html';
  };

  // ─────────────────────────────────────────────────────────
  // Entitlements — per-plan feature gating + quota limits
  // ─────────────────────────────────────────────────────────
  // Single source of truth: subscription_plans.entitlements (JSONB boolean
  // map, keyed by the same module ids as sidebar.js nav) + max_employees /
  // max_patients numeric quotas. The tenant's tier comes from
  // trial_requests.plan. Pattern: Stripe Entitlements + the pricing_plans
  // model — the catalog DEFINES, the runtime ENFORCES.
  //
  // Fail-open by design (mirrors ensureAccountAccessible): a missing key, a
  // missing column (pre-migration), or any error → feature ALLOWED / limit
  // UNLIMITED. We never lock a paying tenant out of their own data over a
  // config glitch. Under-enforcement is the safe failure direction here; the
  // hard quota enforcement lives in the DB triggers (Migration 36).
  (function(){
    var _plan = null;     // cached resolved plan object
    var _loading = null;  // in-flight promise (dedupe concurrent callers)

    async function _resolve() {
      try {
        var user = await window.sbGetUser();
        if (!user) return null;
        /* DeepCode #1 (v555): الكتالوجُ صغيرٌ ومقروءٌ للجميع — يُجلب **مع** طلب التجربة لا بعده (جولةٌ لا جولتان)،
           ويُختار صفُّ الخطة بالرمز نفسه الذي كان يُمرَّر لـ.eq('code', …). */
        var _plansP = Promise.resolve(window.sb.from('subscription_plans')
          .select('code, display_name, entitlements, max_patients, max_employees'))
          .then(function (r) { return r; }, function (e) { return { data: null, error: e }; });
        var tr = await window.sb.from('trial_requests')
          .select('plan, ai_override').eq('user_id', user.id).maybeSingle();
        var code = (tr && tr.data && tr.data.plan) ? tr.data.plan : null;
        // Migration 110 — per-account AI override (third gate layer, admin-set).
        // Tri-state: true = force ON (beats the plan) · false = force OFF ·
        // null/missing column = follow the plan (identical to pre-110 behaviour).
        var _ovRaw = (tr && tr.data) ? tr.data.ai_override : null;
        var ovr = (_ovRaw === true) ? true : (_ovRaw === false ? false : null);
        if (!code) return { code:null, entitlements:{}, max_patients:null, max_employees:null, ai_override:ovr };
        var _pls = await _plansP;
        var row = {};
        if (_pls && !_pls.error && Array.isArray(_pls.data)) {
          for (var _pi = 0; _pi < _pls.data.length; _pi++) { if (_pls.data[_pi] && _pls.data[_pi].code === code) { row = _pls.data[_pi]; break; } }
        }
        return {
          code: code,
          display_name: row.display_name || code,
          entitlements: (row.entitlements && typeof row.entitlements === 'object') ? row.entitlements : {},
          max_patients:  (row.max_patients  == null ? null : Number(row.max_patients)),
          max_employees: (row.max_employees == null ? null : Number(row.max_employees)),
          ai_override:   ovr
        };
      } catch(e) {
        console.warn('[SyDentPlan] resolve failed (fail-open):', e);
        return { code:null, entitlements:{}, max_patients:null, max_employees:null, ai_override:null };
      }
    }

    window.SyDentPlan = {
      load: function() {
        if (_plan) return Promise.resolve(_plan);
        if (_loading) return _loading;
        _loading = _resolve().then(function(p){ _plan = p; _loading = null; return p; });
        return _loading;
      },
      getPlan: function() { return _plan; },
      // boolean feature — default ALLOW when key/plan unknown (grandfather)
      can: function(key) {
        // Migration 110 — per-account admin override wins over the plan for
        // 'ai_features' ONLY. Handled here (not at each call site) so all four
        // consumer surfaces — patients.html, pp-wa.js, settings.html and
        // patient-profile.html — inherit it with zero edits. The clinic opt-in
        // (clinic_settings.ai_features_enabled) is a SEPARATE gate and is never
        // bypassed: privacy is not overridable.
        if (key === 'ai_features' && _plan && _plan.ai_override === true)  return true;
        if (key === 'ai_features' && _plan && _plan.ai_override === false) return false;
        if (!_plan || !_plan.entitlements) return true;
        return (_plan.entitlements[key] === false) ? false : true;
      },
      // numeric quota — null = unlimited
      limit: function(kind) {
        if (!_plan) return null;
        if (kind === 'patients')  return _plan.max_patients;
        if (kind === 'employees') return _plan.max_employees;
        return null;
      }
    };
  })();

  // Phase C: full-screen "this module is not in your plan" gate. Mirrors the
  // suspension/pending screens in sidebar.js for visual consistency.
  window.__sydentRenderPlanBlock = function() {
    var planName = (window.SyDentPlan && window.SyDentPlan.getPlan() && window.SyDentPlan.getPlan().display_name) || '';
    var nameLine = planName ? ('خطتك الحالية: ' + planName) : 'هذه الميزة غير متاحة في خطتك الحالية.';
    window.__sydentBlocked = true;   // in-flight page loaders bail out (Sentry 31 Aug 2026)
    document.body.innerHTML =
      '<div style="min-height:100vh;display:flex;flex-direction:column;align-items:center;justify-content:center;background:var(--bg,#0a1628);padding:24px;font-family:\'Cairo\',sans-serif;text-align:center;">' +
        '<div style="font-size:60px;margin-bottom:16px;">🔒</div>' +
        '<div style="font-size:22px;font-weight:800;color:var(--text,#e1f4ee);margin-bottom:10px;">هذه الميزة غير متاحة في خطتك</div>' +
        '<div style="font-size:14px;color:var(--text2,#8a9ab5);margin-bottom:28px;max-width:340px;line-height:1.7;">' + nameLine + '<br>للترقية والوصول لكل الميزات، تواصل معنا.</div>' +
        '<a href="index.html" style="padding:14px 28px;background:var(--green,var(--green));border-radius:12px;color:var(--on-accent);font-size:15px;font-weight:800;text-decoration:none;">← العودة للوحة التحكم</a>' +
      '</div>';
  };

  // ─────────────────────────────────────────────────────────
  // Phase 7.6F — Auto-gate on page load
  // ─────────────────────────────────────────────────────────
  // Runs ensureAccountAccessible automatically on tenant pages, so we don't
  // need to modify 9+ tenant pages individually. The gate runs after the
  // first auth state event (we know whether a user is logged in by then).
  //
  // Skipped pages: auth.html, landing.html, pending.html, admin.html.
  // These are either pre-auth (landing/auth/pending) or admin-only (admin),
  // none of which should be gated against trial_request status.
  //
  // Why a small delay before running: tenant pages do their own auth check
  // shortly after load (await getUser → redirect-if-null). Running the gate
  // too eagerly races with that. We wait for either:
  //   • The first onAuthStateChange event (SIGNED_IN / TOKEN_REFRESHED), OR
  //   • A 1.2 second fallback timer (if no event fires, fall back to a
  //     direct getUser check — handles already-signed-in pages).
  (function autoGate() {
    try {
      var path = (window.location.pathname || '').toLowerCase();
      var page = path.split('/').pop() || 'index.html';
      // Phase Email Part 3b: Cloudflare Pages serves clean URLs (no .html).
      // Normalize so both '/reset-password' and '/reset-password.html' skip alike.
      // Rule #63 applied to autoGate skip (was already applied to isPublicPage).
      if (page && page.indexOf('.') === -1) page = page + '.html';
      var skip = { 'auth.html':1, 'landing.html':1, 'pending.html':1, 'admin.html':1, 'reset-password.html':1 };
      if (skip[page]) return;

      // Phase C: map gateable pages → entitlement module id (same ids as the
      // sidebar nav). Core pages (dashboard/patients/appointments/settings)
      // are intentionally absent — they are never plan-gated.
      var PAGE_MODULE = {
        'treatments.html':'treatments',
        'doctors.html':'doctors',
        'employees.html':'employees',
        'payouts.html':'payouts',
        'expenses.html':'expenses',
        'inventory.html':'inventory',
        'labs.html':'labs',
        'accounting.html':'accounting',
        'provider-reports.html':'provider-reports',
        'audit-log.html':'audit-log',
        'learn.html':'learn'
      };

      var gateRan = false;
      var runGate = async function(reason) {
        if (gateRan) return;
        gateRan = true;
        try {
          var user = await window.sbGetUser();
          if (!user) return; // tenant page's own auth check will redirect — let it
          var accessible = await window.ensureAccountAccessible(user);
          if (accessible === false) return; // a redirect was already issued

          // Phase C: per-plan module gate. If this page maps to a module that
          // the tenant's plan disables, block it. Fail-open: any error here
          // leaves the page accessible (SyDentPlan.can defaults to allow).
          var moduleId = PAGE_MODULE[page];
          if (moduleId && window.SyDentPlan) {
            try {
              await window.SyDentPlan.load();
              if (!window.SyDentPlan.can(moduleId)) {
                window.__sydentRenderPlanBlock();
              }
            } catch(mErr) { console.warn('[autoGate] module gate skipped:', mErr); }
          }
        } catch(e) {
          console.warn('[autoGate] failed (' + reason + '):', e);
        }
      };

      // Listen for the first auth event (preferred path).
      try {
        var sub = window.sb.auth.onAuthStateChange(function(event, session){
          if (session) runGate('authEvent:' + event);
        });
        // Best-effort unsubscribe after the first run to avoid leaks; supabase
        // returns { data: { subscription: { unsubscribe } } } shape.
        setTimeout(function(){
          try { if (sub && sub.data && sub.data.subscription) sub.data.subscription.unsubscribe(); } catch(e){}
        }, 5000);
      } catch(subErr) { /* listener unavailable — fall back to timer below */ }

      // Fallback: if no auth event fires within 1.2s, run the gate directly.
      // Covers the case where the user is already signed in (no fresh event).
      setTimeout(function(){ runGate('fallback'); }, 1200);
    } catch(outerErr) {
      console.warn('[autoGate] init error:', outerErr);
    }
  })();

  console.log('[SyDent] Supabase initialized');
})();

// ═══════════════════════════════════════════════════════════════════
// SyDent — Device Lock Mode (Phase 4)
// ═══════════════════════════════════════════════════════════════════
// نظام أدوار محلي على مستوى الجهاز (Owner / Doctor / Secretary).
// PIN واحد يُخزَّن hashed (SHA-256) في clinic_settings.lock_pin_hash.
// الـ role يُحفظ في localStorage. Hierarchy: Owner > Doctor = Secretary.
// Owner → أي شي بدون PIN (تخفيض). أي ترقية أو تبديل أفقي → PIN مطلوب.
// Rate-limit: 5 محاولات خاطئة → 60 ثانية cooldown.
// ═══════════════════════════════════════════════════════════════════

(function() {
  'use strict';

  // ── Constants ──────────────────────────────────────────────────
  const LS_ROLE        = 'sydent.lock.role';        // 'owner'|'doctor'|'secretary'
  const LS_DOCTOR_ID   = 'sydent.lock.doctorId';    // UUID (when role=doctor)
  const LS_EMPLOYEE_ID = 'sydent.lock.employeeId';  // ← Phase 5: per-employee identity
  const LS_PERMS       = 'sydent.lock.perms';       // M228: {e: employeeId, p: {key: bool}} — the locked employee's overrides
  const LS_FAIL_COUNT  = 'sydent.lock.failCount';
  const LS_COOLDOWN    = 'sydent.lock.cooldownUntil';
  const MAX_FAILS      = 5;
  const COOLDOWN_MS    = 60 * 1000; // 60 seconds

  const ROLE_LABELS = {
    owner:     'المالك',
    doctor:    'الطبيب',
    secretary: 'السكرتيرة'
  };
  const ROLE_ICONS = {
    owner:     '👑',
    doctor:    '👨‍⚕️',
    secretary: '👩‍💼'
  };
  const ROLE_COLORS = {
    // v377: unified tone tokens (theme.css) — same chips as the employees page
    owner:     { bg: 'var(--green-bg)',  border: 'var(--green-bd)',  text: 'var(--green-fg)' },
    doctor:    { bg: 'var(--blue-bg)',   border: 'var(--blue-bd)',   text: 'var(--blue-fg)' },
    secretary: { bg: 'var(--orange-bg)', border: 'var(--orange-bd)', text: 'var(--orange-ink)' }
  };

  // ── Public-page detection (Phase X10.1 fix) ─────────────────────────
  // Single source of truth for "is this a pre-auth page that should not
  // render tenant UI (role pill, inactive banner, sidebar)?". Used by
  // injectHeaderButton, injectInactiveBanner, and autoInit as a defense-
  // in-depth guard. Even if any of those is called directly (cached
  // service worker, manual API call, future entry point), the public
  // page check stops tenant UI from leaking onto auth/landing/index/
  // pending/admin (platform layer).
  //
  // Pages classified as "public":
  //   /                — apex (some browsers report "/" for root)
  //   /index           — dashboard router (redirects based on auth)
  //   /auth            — pre-auth login/signup
  //   /landing         — pure marketing (anon access)
  //   /pending         — post-signup waiting page (auth'd but no clinic yet)
  //   /admin           — SaaS platform admin (cross-tenant, not a tenant)
  //
  // Phase X10.2 fix: Cloudflare Pages serves clean URLs by default —
  // sydent.app/landing rewrites internally to landing.html but the
  // browser's window.location.pathname stays as "/landing" (no .html).
  // The first version of this helper required the ".html" suffix and
  // therefore failed on Brave/Chrome desktop where Cloudflare clean URLs
  // were the default rewrite mode. iPhone Safari still worked because
  // when typing the URL directly the pathname kept ".html".
  // The fix: treat ".html" as optional in the regex, so both
  // "/landing" and "/landing.html" classify as public.
  //
  // We also strip an optional trailing slash to handle "/auth.html/"
  // (rare but seen on some CDN edges) and use an explicit leading slash
  // boundary so partial matches like "myauth" don't false-positive.
  // Phase F4 — index.html is the post-auth dashboard, NOT a public page.
  // The pre-auth guard at the top of index.html redirects unauth users to
  // landing.html, so by the time any SyDentLock code runs on / or /index.html,
  // the user is guaranteed authenticated. Listing 'index' here caused the
  // header switch-employee button to disappear from the dashboard (the very
  // place users need it most). The public set is: apex `/` is intentionally
  // excluded too — apex resolves to index.html which is post-auth.
  // Truly public pages: auth, landing, pending, admin (platform), reset-password.
  function isPublicPage() {
    var path = (window.location.pathname || '').toLowerCase();
    if (path.length > 1 && path.charAt(path.length - 1) === '/') {
      path = path.slice(0, -1);
    }
    return /^\/(auth|landing|pending|admin|reset-password)(\.html)?$/.test(path);
  }



  // ── Cache (loaded once per page) ───────────────────────────────
  let _pinHashCache = null;       // SHA-256 hex من DB
  let _pinHashLoaded = false;
  let _doctorsListCache = null;    // active doctors only (for switch picker)
  let _allDoctorsListCache = null; // ALL doctors incl inactive (for name recovery)
  let _employeesListCache = null;  // Phase 5: active employees (for picker)
  let _allEmployeesListCache = null; // Phase 5: all employees incl inactive (recovery)

  // ── Low-level state ────────────────────────────────────────────
  function getRole() {
    try {
      var r = localStorage.getItem(LS_ROLE);
      if (r === 'owner' || r === 'doctor' || r === 'secretary') return r;
    } catch(e) {}
    return 'owner'; // default: جهاز جديد = Owner
  }

  function getDoctorId() {
    try {
      var d = localStorage.getItem(LS_DOCTOR_ID);
      return d && d !== 'null' && d !== 'undefined' ? d : null;
    } catch(e) { return null; }
  }

  // Phase 5: per-employee identity (which specific person is using this device)
  function getEmployeeId() {
    try {
      var e = localStorage.getItem(LS_EMPLOYEE_ID);
      return e && e !== 'null' && e !== 'undefined' ? e : null;
    } catch(err) { return null; }
  }

  // Phase 5: resolve the effective doctor_id for filter/lock purposes.
  // Priority order:
  //   1. LS_DOCTOR_ID  (legacy + Phase 5 with explicit doctor_id)
  //   2. Phase 5 employee.doctor_id from cache (if LS_DOCTOR_ID is missing
  //      but the locked employee has a doctor_id linkage in the DB)
  //   3. null
  //
  // This is critical for provider-reports.html in Phase 5 where a device
  // may have LS_EMPLOYEE_ID set but LS_DOCTOR_ID empty (e.g. employee was
  // created without doctor_id link, or LS_DOCTOR_ID got cleared by an
  // applyRole call that didn't propagate from the employee record).
  function getEffectiveDoctorId() {
    var did = getDoctorId();
    if (did) return did;
    // Fallback: look up the locked employee's doctor_id
    var empId = getEmployeeId();
    if (!empId || !_employeesListCache) return null;
    var emp = _employeesListCache.find(function(e){ return e.id === empId; });
    if (emp && emp.role === 'doctor' && emp.doctor_id) return emp.doctor_id;
    // Also check allEmployees cache (in case employee is deactivated but row exists)
    if (_allEmployeesListCache) {
      var empAny = _allEmployeesListCache.find(function(e){ return e.id === empId; });
      if (empAny && empAny.role === 'doctor' && empAny.doctor_id) return empAny.doctor_id;
    }
    return null;
  }

  function isOwner()     { return getRole() === 'owner'; }
  function isDoctor()    { return getRole() === 'doctor'; }
  function isSecretary() { return getRole() === 'secretary'; }

  // ── M228: per-employee permissions over the role defaults ─────────
  // The role defaults stay where they are (sidebar BLOCKED · each page's
  // guardPage · owner-only delete). clinic_employees.permissions holds only
  // the keys the owner flipped for that person; NULL = the role as today.
  // Owner-only for good, never a key: employees · settings · subscription
  // (they hold the lock PIN and the account). The owner is never overridden.
  // Closed list — mirrored by the DB validator _staff_permissions_ok (M228).
  var PERM_KEYS = ['patients', 'appointments', 'treatments', 'doctors', 'labs', 'radiology',
                   'accounting', 'expenses', 'payouts', 'provider-reports', 'inventory', 'audit-log',
                   'act.delete-patient',
                   'act.edit-session',   // M271: ✏️ edit a session's doctor/price/date — owner + doctors by default
                   'dash.income'];   // M232: «إيراد اليوم» on the dashboard — off for staff unless granted
  // page file (without .html) → its key; patient-profile follows the patients list
  var PERM_PAGES = { 'patients': 'patients', 'patient-profile': 'patients', 'appointments': 'appointments',
                     'treatments': 'treatments', 'doctors': 'doctors', 'labs': 'labs', 'radiology': 'radiology',
                     'accounting': 'accounting', 'expenses': 'expenses', 'payouts': 'payouts',
                     'provider-reports': 'provider-reports', 'inventory': 'inventory', 'audit-log': 'audit-log' };
  // nav ids of one key (the radiology page carries two sidebar items)
  var PERM_NAV = { 'radiology': ['radiology', 'radiology-photos'] };

  function cleanPerms(p) {
    var out = {};
    if (!p || typeof p !== 'object' || Array.isArray(p)) return out;
    PERM_KEYS.forEach(function(k){ if (typeof p[k] === 'boolean') out[k] = p[k]; });
    return out;
  }
  function permsEqual(a, b) {
    a = cleanPerms(a); b = cleanPerms(b);
    var ka = Object.keys(a).sort(), kb = Object.keys(b).sort();
    if (ka.join('|') !== kb.join('|')) return false;
    return ka.every(function(k){ return a[k] === b[k]; });
  }
  function readPermCache() {
    try {
      var c = JSON.parse(localStorage.getItem(LS_PERMS) || 'null');
      return (c && typeof c.e === 'string') ? c : null;
    } catch(e) { return null; }
  }
  function writePermCache(empId, perms, ptype) {
    try {
      if (!empId) localStorage.removeItem(LS_PERMS);
      else localStorage.setItem(LS_PERMS, JSON.stringify({ e: empId, p: cleanPerms(perms), t: (typeof ptype === 'string' ? ptype : null) }));
    } catch(e) {}
  }
  // M230 — the ACCOUNTANT (employee type, device role 'secretary'): the only employee who sees
  // the clinic's money as a whole. Owner's rule (27/11): everyone else sees only their own
  // payouts, and the accounting page is for the owner and the accountant alone.
  //   • ACCT_OPEN: pages open to the accountant by default (the owner may still close any).
  //   • 'accounting' is never grantable to anyone else; 'provider-reports' is for doctors
  //     (their own figures) and the accountant — never grantable to other staff.
  var ACCT_OPEN = ['accounting', 'expenses', 'payouts', 'provider-reports', 'dash.income'];
  function isAccountant() {
    if (getRole() !== 'secretary') return false;
    var eid = getEmployeeId();
    var c = readPermCache();
    return !!(eid && c && c.e === eid && c.t === 'accountant');
  }
  function permGrantable(key) {
    if (key === 'accounting') return isAccountant();
    if (key === 'provider-reports') return getRole() === 'doctor' || isAccountant();
    return true;
  }
  // What the role gives before any override: the caller's role default, plus the accountant's pages.
  function permDefault(key, roleDefault) {
    if (isAccountant() && ACCT_OPEN.indexOf(key) >= 0) return true;
    return !!roleDefault;
  }
  // The overrides that apply on this device right now ({} for the owner).
  // A key this person can never be granted is dropped here — one choke point for the
  // sidebar, guardPage, can() and the early block.
  function getPermOverrides() {
    if (getRole() === 'owner') return {};
    var eid = getEmployeeId();
    var c = readPermCache();
    var o = (eid && c && c.e === eid) ? cleanPerms(c.p) : {};
    Object.keys(o).forEach(function(k){ if (!permGrantable(k)) delete o[k]; });
    return o;
  }
  // true/false when the owner flipped this key for the locked employee, else null (= role default).
  function permOverride(key) {
    var o = getPermOverrides();
    return Object.prototype.hasOwnProperty.call(o, key) ? o[key] : null;
  }
  // An action the role grants or not (roleDefault), unless the owner flipped it.
  function can(key, roleDefault) {
    if (getRole() === 'owner') return true;
    var o = permOverride(key);
    return o !== null ? o : permDefault(key, roleDefault);
  }
  function currentPageKey() {
    var f = String((window.location && window.location.pathname) || '').split('/').pop().replace(/\.html$/i, '').toLowerCase();
    return Object.prototype.hasOwnProperty.call(PERM_PAGES, f) ? PERM_PAGES[f] : null;
  }
  // Sidebar: the role's hidden ids (sidebar.js BLOCKED), adjusted by the overrides.
  function applyPermsToNav(blocked) {
    var out = (blocked || []).slice();
    if (isAccountant()) out = out.filter(function(id){ return ACCT_OPEN.indexOf(id) < 0; });   // M230
    var o = getPermOverrides();
    Object.keys(o).forEach(function(k){
      if (k.indexOf('.') >= 0) return;   // act.* / dash.* are not pages
      (PERM_NAV[k] || [k]).forEach(function(id){
        var i = out.indexOf(id);
        if (o[k] && i >= 0) out.splice(i, 1);
        if (!o[k] && i < 0) out.push(id);
      });
    });
    return out;
  }
  // The current mode's name for the person on this device («المحاسب» is a secretary-role employee type).
  function roleLabelNow() {
    if (isAccountant()) return 'المحاسب';
    var r = getRole();
    return ROLE_LABELS[r] || r;
  }
  // Fresh overrides from the employees list → cache; a change re-applies the page.
  function syncPermsFromList() {
    if (getRole() === 'owner') return;
    var eid = getEmployeeId();
    if (!eid || !_allEmployeesListCache) return;
    var emp = _allEmployeesListCache.find(function(e){ return e.id === eid; });
    if (!emp || !Object.prototype.hasOwnProperty.call(emp, 'permissions')) return;   // column not there yet → keep the cache
    var c0 = readPermCache();
    var same = !!c0 && c0.e === eid && permsEqual(c0.p, emp.permissions) && (c0.t === 'accountant') === (emp.provider_type === 'accountant');
    if (!c0 || c0.e !== eid) same = permsEqual({}, emp.permissions) && emp.provider_type !== 'accountant';   // first sync: reload only if something applies
    writePermCache(eid, emp.permissions, emp.provider_type);
    if (!same) window.location.reload();
  }
  // Live: the owner saves on his device → this employee's device follows (SyLive holds while typing).
  function watchPerms() {
    if (getRole() === 'owner' || window._sydPermWatch || !window.SyLive || !window.sbGetUser) return;
    var eid = getEmployeeId();
    if (!eid) return;
    window._sydPermWatch = true;
    window.sbGetUser().then(function(u){
      if (!u) { window._sydPermWatch = false; return; }
      window.SyLive.watch({ name: 'sydent-perms', uid: u.id,
        tables: [{ t: 'clinic_employees', filter: 'id=eq.' + eid }],
        refresh: async function(){ invalidateEmployeesCache(); await loadEmployees(); syncPermsFromList(); } });
    }).catch(function(){ window._sydPermWatch = false; });
  }
  // Before any page script: a page the owner closed for this employee never starts.
  // (Capture on window runs ahead of every DOMContentLoaded listener on document.)
  function enforcePagePermEarly() {
    if (getRole() === 'owner') return;
    var key = currentPageKey();
    if (!key || permOverride(key) !== false) return;
    window.__sydentBlocked = true;   // in-flight page loaders bail out
    // The page's own scripts may still run (some start before DOMContentLoaded or
    // rewrite the body), so the page stays intact underneath — hidden — and the
    // blocked screen sits on top and comes back if anything removes it.
    try {
      var st = document.createElement('style');
      st.id = 'sdPermHold';
      st.textContent = 'html.sd-perm-blocked body > :not(#sdPermBlocked){display:none !important;}';
      (document.head || document.documentElement).appendChild(st);
      document.documentElement.classList.add('sd-perm-blocked');
    } catch(e) {}
    function cover() {
      if (!document.body || document.getElementById('sdPermBlocked')) return;
      var d = document.createElement('div');
      d.id = 'sdPermBlocked';
      d.innerHTML = blockedScreenHTML(getRole());
      document.body.appendChild(d);
    }
    function start() {
      cover();
      try { new MutationObserver(cover).observe(document.body, { childList: true }); } catch(e) {}
    }
    if (document.readyState !== 'loading') start();
    else document.addEventListener('DOMContentLoaded', start);
  }
  // ── M228 end ──

  // ── Owner's real person name (dynamic, no static "المالك") ─────
  // The owner identity must display the actual person's name, NOT the
  // literal role word "المالك". Resolution order (uses already-loaded
  // caches, no extra query):
  //   1. clinic_employees row with role='owner' (same name shown in the
  //      switch picker — keeps pill + modal in perfect agreement)
  //   2. clinic_doctors row with is_owner=true (fallback)
  //   3. null → callers fall back to ROLE_LABELS.owner
  // Name is used as-is (the stored name already carries the "د" title
  // when the owner is a doctor — avoids double-prefix like "د. د أيهم").
  /* اسمُ الموظف للعرض: طبيبُ الأسنان يُعرض بلقبه «د.» كما يُعرض الأطباء في كل المنصة
     (المالكُ يحفظ لقبه داخل اسمه؛ الأطباء الآخرون محفوظون بلا لقب). مساعدُ الطبيب ومساعدةُ
     الكرسي والسكرتاريا بلا لقب. لقبٌ مكتوبٌ داخل الاسم أصلاً يُقنَّن ولا يتكرّر. عرضٌ فقط. */
  function staffDisplayName(emp) {
    var n = String((emp && emp.name) || '').replace(/\s+/g, ' ').trim();
    if (!n) return n;
    var N = window.SyDentName;
    var parts = N ? N.split(n) : { title: /^د\s*\.?\s+|^د\./.test(n) ? 'د.' : '', name: n };
    var isDentist = emp.role === 'doctor' && emp.provider_type !== 'hygienist' && emp.provider_type !== 'assistant'
                    && emp.provider_type !== 'aesthetic';   /* M276: اختصاصيُّ التجميل بلا لقب تلقائي — يكتبه باسمه إن كان طبيباً */
    if (parts.title) return N ? N.display(n) : n;
    return isDentist ? ('د. ' + n) : n;
  }

  function getOwnerPersonName() {
    try {
      var eSrc = _employeesListCache || _allEmployeesListCache;
      if (eSrc) {
        var oe = eSrc.find(function(e){ return e.role === 'owner' && e.name; });
        if (oe) return oe.name;
      }
      var dSrc = _doctorsListCache || _allDoctorsListCache;
      if (dSrc) {
        var od = dSrc.find(function(d){ return d.is_owner === true && d.name; });
        if (od) return od.name;
      }
    } catch (e) { /* ignore */ }
    return null;
  }

  // Sync check: is a PIN configured in the DB?
  // Returns false if cache hasn't loaded yet OR if no PIN is set.
  // This is safe-by-default — if we can't confirm a PIN exists, we treat
  // the lock as unconfigured (which means no PIN-required transitions).
  // The cache is preloaded by autoInit() so this returns the correct value
  // by the time the user clicks the lock button.
  function isPinSet() {
    return !!(_pinHashLoaded && _pinHashCache);
  }

  // ── Hierarchy: Owner=3 > Doctor=2 = Secretary=2 ───────────────
  // الفلسفة: Owner → أي شي بدون PIN (تخفيض). أي ترقية → PIN.
  // التبديل الأفقي (Doctor → Secretary أو العكس) → PIN.
  // التبديل بين أطباء (Doctor:A → Doctor:B) → PIN.
  // ✱ Important: if NO PIN is configured in the DB, the lock is effectively
  //   disabled — any transition is free (otherwise Doctor/Secretary devices
  //   could lock themselves out before setup completes).
  function requirePin(targetRole, targetDoctorId) {
    // Lock not configured → no PIN required ever (prevents lockout if user
    // switches modes before setting up a PIN)
    if (!isPinSet()) return false;

    var curRole = getRole();
    var curDoctorId = getDoctorId();

    // Same exact state — no-op, no PIN
    if (curRole === targetRole) {
      if (targetRole === 'doctor') {
        if ((curDoctorId || null) === (targetDoctorId || null)) return false;
        // تبديل بين أطباء — PIN
        return true;
      }
      return false;
    }

    // Owner → أي شي = تخفيض = بدون PIN
    if (curRole === 'owner') return false;

    // Secretary/Doctor → Owner = ترقية = PIN
    if (targetRole === 'owner') return true;

    // أفقي (Secretary ↔ Doctor) = PIN
    return true;
  }

  // ── PIN hashing (SHA-256 hex) ──────────────────────────────────
  async function hashPin(pin) {
    if (typeof pin !== 'string') pin = String(pin || '');
    var enc = new TextEncoder();
    var buf = await crypto.subtle.digest('SHA-256', enc.encode(pin));
    var arr = Array.from(new Uint8Array(buf));
    return arr.map(function(b){ return b.toString(16).padStart(2,'0'); }).join('');
  }

  // ── DB: load/save PIN hash on clinic_settings ─────────────────
  async function loadPinHash() {
    if (_pinHashLoaded) return _pinHashCache;
    try {
      var user = await window.sbGetUser();
      if (!user) return null;
      var res = await window.sb.from('clinic_settings')
        .select('lock_pin_hash')
        .eq('owner_id', user.id)
        .maybeSingle();
      if (res.error) {
        // Migration not applied yet — fall back to "no PIN configured"
        var m = (res.error.message || '') + ' ' + (res.error.code || '');
        if (!/lock_pin_hash|42703|PGRST/i.test(m)) {
          console.warn('[SyDentLock] loadPinHash:', res.error);
        }
        _pinHashCache = null;
      } else {
        _pinHashCache = res.data && res.data.lock_pin_hash || null;
      }
    } catch(e) {
      console.warn('[SyDentLock] loadPinHash exception:', e);
      _pinHashCache = null;
    }
    _pinHashLoaded = true;
    return _pinHashCache;
  }

  // Force reload — used after PIN set/change
  function invalidatePinCache() {
    _pinHashLoaded = false;
    _pinHashCache = null;
  }

  async function savePinHash(newHash) {
    var user = await window.sbGetUser();
    if (!user) throw new Error('not authenticated');
    var res = await window.sb.from('clinic_settings')
      .upsert({ owner_id: user.id, lock_pin_hash: newHash }, { onConflict: 'owner_id' })
      .select('lock_pin_hash')
      .maybeSingle();
    if (res.error) throw res.error;
    _pinHashCache = newHash;
    _pinHashLoaded = true;
    if (window.logAudit) { try { window.logAudit('settings.change_pin', { entityType: 'settings', description: newHash ? 'تعيين رمز قفل العيادة' : 'إزالة رمز قفل العيادة' }); } catch (e) {} }
    return true;
  }

  // ── Rate limit ─────────────────────────────────────────────────
  function isInCooldown() {
    try {
      var until = parseInt(localStorage.getItem(LS_COOLDOWN) || '0', 10);
      return !!(until && Date.now() < until);
    } catch(e) { return false; }
  }

  function cooldownSecondsLeft() {
    try {
      var until = parseInt(localStorage.getItem(LS_COOLDOWN) || '0', 10);
      var ms = until - Date.now();
      return ms > 0 ? Math.ceil(ms / 1000) : 0;
    } catch(e) { return 0; }
  }

  function recordFail() {
    try {
      var n = parseInt(localStorage.getItem(LS_FAIL_COUNT) || '0', 10);
      n = (isNaN(n) ? 0 : n) + 1;
      localStorage.setItem(LS_FAIL_COUNT, String(n));
      if (n >= MAX_FAILS) {
        localStorage.setItem(LS_COOLDOWN, String(Date.now() + COOLDOWN_MS));
      }
      return n;
    } catch(e) { return 0; }
  }

  function resetFails() {
    try {
      localStorage.removeItem(LS_FAIL_COUNT);
      localStorage.removeItem(LS_COOLDOWN);
    } catch(e) {}
  }

  // ── Verify PIN ─────────────────────────────────────────────────
  async function verifyPin(pin) {
    if (isInCooldown()) {
      return { ok: false, reason: 'cooldown', secondsLeft: cooldownSecondsLeft() };
    }
    var pinStr = String(pin || '').trim();
    if (!/^\d{4,6}$/.test(pinStr)) {
      return { ok: false, reason: 'invalid_format' };
    }
    var dbHash = await loadPinHash();
    if (!dbHash) {
      return { ok: false, reason: 'no_pin_set' };
    }
    var inputHash = await hashPin(pinStr);
    if (inputHash === dbHash) {
      resetFails();
      return { ok: true };
    }
    var fails = recordFail();
    if (fails >= MAX_FAILS) {
      return { ok: false, reason: 'cooldown', secondsLeft: cooldownSecondsLeft() };
    }
    return { ok: false, reason: 'wrong', failsLeft: MAX_FAILS - fails };
  }

  // ── Phase 5: Verify a specific employee's PIN ────────────────
  // Used by the new per-employee lock modal. Each employee has their
  // own pin_hash in clinic_employees. This function verifies against
  // THAT employee's hash, not the clinic-wide one.
  // Returns same shape as verifyPin() for UI consistency.
  // Rate limiting is shared (same fail count regardless of which employee).
  async function verifyEmployeePin(employee, pin) {
    if (isInCooldown()) {
      return { ok: false, reason: 'cooldown', secondsLeft: cooldownSecondsLeft() };
    }
    if (!employee || !employee.pin_hash) {
      return { ok: false, reason: 'no_pin_set' };
    }
    var pinStr = String(pin || '').trim();
    if (!/^\d{4,6}$/.test(pinStr)) {
      return { ok: false, reason: 'invalid_format' };
    }
    var inputHash = await hashPin(pinStr);
    if (inputHash === employee.pin_hash) {
      resetFails();
      return { ok: true };
    }
    var fails = recordFail();
    if (fails >= MAX_FAILS) {
      return { ok: false, reason: 'cooldown', secondsLeft: cooldownSecondsLeft() };
    }
    return { ok: false, reason: 'wrong', failsLeft: MAX_FAILS - fails };
  }

  // ── Apply a role transition (after PIN check, if any) ─────────
  // Phase 5: now also accepts employeeId. If provided, stored in localStorage.
  // Backward compat: if employeeId is undefined, the old value is preserved
  // for backward compat (used by legacy callers like settings.html setup flow).
  // If null is explicitly passed, the employeeId is cleared.
  function applyRole(newRole, newDoctorId, newEmployeeId) {
    try {
      if (newRole === 'doctor') {
        localStorage.setItem(LS_ROLE, 'doctor');
        if (newDoctorId) localStorage.setItem(LS_DOCTOR_ID, newDoctorId);
        else             localStorage.removeItem(LS_DOCTOR_ID);
      } else if (newRole === 'secretary') {
        localStorage.setItem(LS_ROLE, 'secretary');
        localStorage.removeItem(LS_DOCTOR_ID);
      } else {
        // owner
        localStorage.setItem(LS_ROLE, 'owner');
        localStorage.removeItem(LS_DOCTOR_ID);
      }
      // Phase 5: employee identity (explicit: undefined=preserve, null=clear, value=set)
      if (newEmployeeId === null) {
        localStorage.removeItem(LS_EMPLOYEE_ID);
        writePermCache(null);   // M228
      } else if (typeof newEmployeeId === 'string' && newEmployeeId.length > 0) {
        localStorage.setItem(LS_EMPLOYEE_ID, newEmployeeId);
        // M228: the new person's overrides travel with the switch (the next page starts right)
        var _pe = (_allEmployeesListCache || []).find(function(e){ return e.id === newEmployeeId; });
        writePermCache(newEmployeeId, _pe ? _pe.permissions : null, _pe ? _pe.provider_type : null);
      }
    } catch(e) {
      console.error('[SyDentLock] applyRole failed:', e);
    }
  }

  // ── نسيان رقم سرّ المالك: كلمةُ مرور الحساب هي المفتاح الاحتياطي ──
  // الجهازُ المقفول على طبيبٍ/سكرتيرة لا يعود للمالك إلا برقم سرّه، والخروجُ ثم الدخول لا يغيّر دورَ
  // الجهاز (محفوظٌ محلّياً) — فمن نسي الرقم علِق. الحلّ: «نسيت رقم سرّ المالك؟» بنافذة التبديل يسجّل
  // طلباً على هذا الجهاز ثم يخرج؛ ودخولٌ جديد بكلمة مرور الحساب (صفحةُ الدخول بفحصها ونسيانُ كلمة
  // المرور فيها) يعيد هذا الجهازَ وحده للمالك ويفتح «تغيير رقم سرّي».
  // «دخولٌ جديد» = جلسةٌ غير الجلسة التي طُلب منها (session_id في رمز الجلسة، يصدره الخادم): تجديدُ
  // الجلسة نفسها لا يحقّق الطلب، ولا ساعةُ الجهاز. والطلبُ ينتهي بعد مهلة، فدخولٌ عاديٌّ لاحقٌ لا يرفع
  // أحداً لوضع المالك. بلا طلبٍ يبقى الدخولُ كما هو: الجهازُ يحتفظ بدوره.
  const LS_OWNER_RECOVERY = 'sydent.lock.ownerRecovery';
  const OWNER_RECOVERY_TTL_MS = 30 * 60 * 1000;

  function jwtSessionId(token) {
    try {
      var p = String(token || '').split('.')[1].replace(/-/g, '+').replace(/_/g, '/');
      while (p.length % 4) p += '=';
      var sid = JSON.parse(atob(p)).session_id;
      return (typeof sid === 'string' && sid) ? sid : null;
    } catch (e) { return null; }
  }
  async function currentSession() {
    try {
      var r = await window.sb.auth.getSession();
      return (r && r.data && r.data.session) || null;
    } catch (e) { return null; }
  }
  function readOwnerRecovery() {
    try {
      var raw = localStorage.getItem(LS_OWNER_RECOVERY);
      if (!raw) return null;
      var req = JSON.parse(raw);
      var age = Date.now() - Number(req && req.at);
      if (!req || !req.sid || !(age >= 0 && age < OWNER_RECOVERY_TTL_MS)) {
        localStorage.removeItem(LS_OWNER_RECOVERY);
        return null;
      }
      return req;
    } catch (e) {
      try { localStorage.removeItem(LS_OWNER_RECOVERY); } catch (e2) {}
      return null;
    }
  }

  // يُستدعى من النافذة: يسجّل الطلب ثم يخرج. { ok:false, reason } إن لم يتمّ الخروج (ولا يبقى طلب).
  async function requestOwnerRecovery() {
    var sess = await currentSession();
    var sid = sess && jwtSessionId(sess.access_token);
    if (!sid) return { ok: false, reason: 'no_session' };
    var prev = { role: getRole(), doctor_id: getDoctorId(), employee_id: getEmployeeId() };
    try {
      await logAudit('lock.owner_recovery', {
        description: 'طلب استعادة وضع المالك على هذا الجهاز (نسيان رقم سرّ المالك) — تسجيل خروج ثم دخول بكلمة مرور الحساب',
        oldValue: prev
      });
    } catch (e) { /* ignore */ }
    try { localStorage.setItem(LS_OWNER_RECOVERY, JSON.stringify({ sid: sid, at: Date.now() })); }
    catch (e) { return { ok: false, reason: 'storage' }; }
    try {
      if (typeof window.sbSignOut === 'function') await window.sbSignOut();
      else { await window.sb.auth.signOut(); window.location.href = 'auth.html'; }
    } catch (e) { /* checked below */ }
    // الخروجُ قد يُلغى (بياناتٌ غير مرفوعة اختار صاحبها إبقاءها) ⇒ لا طلبَ معلّق
    if (await currentSession()) {
      try { localStorage.removeItem(LS_OWNER_RECOVERY); } catch (e) {}
      return { ok: false, reason: 'signout_cancelled' };
    }
    return { ok: true };
  }

  // يُستدعى بأوّل صفحةٍ بعد الدخول (autoInit). true ⇒ حُوّل الجهاز للمالك وانتقلت الصفحة.
  async function completeOwnerRecovery() {
    var req = readOwnerRecovery();
    if (!req) return false;
    var sess = await currentSession();
    if (!sess) return false;                                  // ما زال خارجاً — الطلبُ ينتظر
    var sid = jwtSessionId(sess.access_token);
    if (!sid || sid === req.sid) return false;                // الجلسةُ نفسها: لم يحدث دخولٌ جديد
    try { localStorage.removeItem(LS_OWNER_RECOVERY); } catch (e) {}
    var prev = { role: getRole(), doctor_id: getDoctorId(), employee_id: getEmployeeId() };
    var emps = null;
    try { emps = await loadEmployees(); } catch (e) {}
    var owner = (emps || []).find(function (e) { return e.role === 'owner'; }) || null;
    applyRole('owner', null, owner ? owner.id : null);
    resetFails();
    try {
      await logAudit('lock.owner_recovered', {
        entityId: owner ? owner.id : null,
        description: 'عاد هذا الجهاز لوضع المالك بعد الدخول بكلمة مرور الحساب (نسيان رقم سرّ المالك)',
        oldValue: prev,
        newValue: { role: 'owner', doctor_id: null, employee_id: owner ? owner.id : null }
      });
    } catch (e) { /* ignore */ }
    window.location.replace('employees.html?action=owner-pin');
    return true;
  }

  // ── DOM guards: data-role-block / data-role-page / data-role-disable ──
  function applyRoleGuards() {
    var role = getRole();

    // Hide elements blocked for this role: data-role-block="secretary doctor"
    var hideEls = document.querySelectorAll('[data-role-block]');
    for (var i = 0; i < hideEls.length; i++) {
      var blocked = (hideEls[i].getAttribute('data-role-block') || '').split(/\s+/);
      // M228: data-perm="<key>" = the role list is the default, the owner may flip it per employee
      var permKey = hideEls[i].getAttribute('data-perm');
      var hideIt = permKey ? !can(permKey, blocked.indexOf(role) < 0) : blocked.indexOf(role) >= 0;
      if (hideIt) {
        hideEls[i].style.display = 'none';
        hideEls[i].setAttribute('data-role-hidden', '1');
      } else if (hideEls[i].getAttribute('data-role-hidden') === '1') {
        hideEls[i].style.display = '';
        hideEls[i].removeAttribute('data-role-hidden');
      }
    }

    // Disable interaction: data-role-disable="secretary"
    var disableEls = document.querySelectorAll('[data-role-disable]');
    for (var j = 0; j < disableEls.length; j++) {
      var disabled = (disableEls[j].getAttribute('data-role-disable') || '').split(/\s+/);
      var shouldDisable = disabled.indexOf(role) >= 0;
      if (shouldDisable) {
        disableEls[j].setAttribute('disabled', 'disabled');
        disableEls[j].style.opacity = '0.55';
        disableEls[j].style.cursor = 'not-allowed';
      } else if (disableEls[j].hasAttribute('disabled') && disableEls[j].getAttribute('data-role-disabled-by-lock') === '1') {
        disableEls[j].removeAttribute('disabled');
        disableEls[j].style.opacity = '';
        disableEls[j].style.cursor = '';
        disableEls[j].removeAttribute('data-role-disabled-by-lock');
      }
      if (shouldDisable) disableEls[j].setAttribute('data-role-disabled-by-lock', '1');
    }

    // Phase 4.1: also re-apply inactive-doctor guards (re-renders pick them up)
    if (isDoctorAccountInactive()) {
      applyInactiveActionGuards();
    }
  }

  // ── Page guard: redirect if role is not allowed on this page ─────
  // Allowed roles passed as array, e.g. ['owner']
  function guardPage(allowedRoles) {
    var role = getRole();
    // M228: the owner may open or close this page for the locked employee
    var key = currentPageKey();
    var ov = key ? permOverride(key) : null;
    var allowed = ov !== null ? ov : permDefault(key, allowedRoles.indexOf(role) >= 0);
    if (!allowed) {
      showBlockedScreen(role);
      return false;
    }
    return true;
  }

  function blockedScreenHTML(role) {
    return (
        '<div style="min-height:100vh;display:flex;flex-direction:column;align-items:center;justify-content:center;background:var(--bg,#0a1628);padding:24px;font-family:\'Cairo\',sans-serif;text-align:center;direction:rtl;">' +
          '<div style="font-size:72px;margin-bottom:16px;">🔒</div>' +
          '<div style="font-size:22px;font-weight:800;color:var(--text,#e1f4ee);margin-bottom:10px;">لا تملك صلاحية</div>' +
          '<div style="font-size:14px;color:var(--text2,#8a9ab5);margin-bottom:28px;max-width:360px;line-height:1.7;">' +
            'الوضع الحالي (' + roleLabelNow() + ') لا يسمح بالوصول إلى هذه الصفحة.' +
          '</div>' +
          '<a href="index.html" style="padding:12px 24px;background:var(--green,var(--green));border-radius:10px;color:var(--on-accent);font-size:14px;font-weight:800;text-decoration:none;margin-bottom:10px;">' +
            '↩ العودة للصفحة الرئيسية' +
          '</a>' +
          '<button onclick="window.SyDentLock.openSwitchModal()" style="padding:10px 22px;background:transparent;border:1px solid var(--border2,rgba(255,255,255,0.18));border-radius:10px;color:var(--text2,#8a9ab5);font-family:\'Cairo\',sans-serif;font-size:13px;cursor:pointer;margin-top:8px;">' +
            '🔓 تبديل الوضع' +
          '</button>' +
        '</div>'
    );
  }

  function showBlockedScreen(role) {
    try {
      window.__sydentBlocked = true;   // in-flight page loaders bail out
      document.body.innerHTML = blockedScreenHTML(role);
    } catch(e) {
      console.error('[SyDentLock] showBlockedScreen failed:', e);
    }
  }

  // ── Load doctors list (for Doctor role picker) ────────────────
  // Fetches ALL doctors (active + inactive). The active subset is used
  // for the role-switch picker; the full list is used for name recovery
  // when a device is locked to a doctor who was just deactivated.
  async function loadDoctors() {
    if (_doctorsListCache) return _doctorsListCache;
    try {
      var user = await window.sbGetUser();
      if (!user) return [];
      var res = await window.sb.from('clinic_doctors')
        .select('id, name, is_active, is_owner')
        .eq('owner_id', user.id)
        .order('name');
      if (res.error) {
        console.warn('[SyDentLock] loadDoctors:', res.error);
        return [];
      }
      _allDoctorsListCache = res.data || [];
      _doctorsListCache = _allDoctorsListCache.filter(function(d){ return d.is_active !== false; });
      return _doctorsListCache;
    } catch(e) {
      return [];
    }
  }

  // ── Phase 5: Load employees list (for per-employee picker) ────
  // Fetches ALL employees (active + inactive). The active subset is used
  // for the lock modal picker; the full list is used for name recovery
  // and audit-log historical display.
  // Returns [] silently if Migration 9.1 is not applied yet (graceful fallback).
  // ────────────────────────────────────────────────────────────────────
  // Phase 7.4: Lock-mode picker only shows employees with system access.
  // Employees marked has_system_access=false are HR-only (payroll/reports
  // tracking) and never appear in the lock-mode role switcher.
  //
  // Migration 21 added the has_system_access column. Graceful fallback:
  // if Migration 21 hasn't run yet, fall back to loading all employees
  // (pre-7.4 behavior — anyone with a pin_hash was effectively a user).
  // ────────────────────────────────────────────────────────────────────
  async function loadEmployees() {
    if (_employeesListCache) return _employeesListCache;
    try {
      var user = await window.sbGetUser();
      if (!user) return [];
      // Phase 7.4: filter on has_system_access=true so HR-only employees
      // don't pollute the role picker. Owners ALWAYS appear regardless of
      // the flag (defense-in-depth: prevents accidental lockout if an UPDATE
      // somehow flips an owner's access to false — Rule #16).
      var res = await window.sb.from('clinic_employees')
        .select('id, name, role, doctor_id, pin_hash, is_active, has_system_access, permissions, provider_type')
        .eq('owner_id', user.id)
        .or('has_system_access.eq.true,role.eq.owner')
        .order('role', { ascending: true })
        .order('name', { ascending: true });
      // M228 not applied yet: same list without the overrides column (= role defaults)
      if (res.error && /permissions/i.test(res.error.message || '')) {
        res = await window.sb.from('clinic_employees')
          .select('id, name, role, doctor_id, pin_hash, is_active, has_system_access')
          .eq('owner_id', user.id)
          .or('has_system_access.eq.true,role.eq.owner')
          .order('role', { ascending: true })
          .order('name', { ascending: true });
      }
      // Pre-Migration-21 fallback: if has_system_access column doesn't
      // exist, retry without the filter (old behavior). 42703 = column
      // not found; PGRST205 = schema cache miss.
      if (res.error && /42703|has_system_access|PGRST/i.test((res.error.message || '') + ' ' + (res.error.code || ''))) {
        console.warn('[SyDentLock] has_system_access column missing — falling back to all-employees mode');
        res = await window.sb.from('clinic_employees')
          .select('id, name, role, doctor_id, pin_hash, is_active')
          .eq('owner_id', user.id)
          .order('role', { ascending: true })
          .order('name', { ascending: true });
      }
      if (res.error) {
        // Migration not applied yet — silently fall back to empty list
        var m = (res.error.message || '') + ' ' + (res.error.code || '');
        if (!/clinic_employees|42P01|PGRST205/i.test(m)) {
          console.warn('[SyDentLock] loadEmployees:', res.error);
        }
        return [];
      }
      _allEmployeesListCache = res.data || [];
      _employeesListCache = _allEmployeesListCache.filter(function(e){ return e.is_active !== false; });
      return _employeesListCache;
    } catch(e) {
      console.warn('[SyDentLock] loadEmployees exception:', e);
      return [];
    }
  }

  // Force reload of employees cache (after add/edit/delete in employees.html)
  function invalidateEmployeesCache() {
    _employeesListCache = null;
    _allEmployeesListCache = null;
  }

  // ── Phase X14.2: self-heal the owner's clinic_employees row ───
  // The role-switch picker, the per-employee PIN model, and the owner PIN UI
  // in employees.html (saveOwnerPin) all assume the owner has a
  // clinic_employees row with role='owner'. Clinics onboarded before that row
  // existed — or where it was never inserted — break in subtle ways: the owner
  // disappears from the switch modal, "saveOwnerPin" reports "owner account
  // not found", and a device can get stuck read-only. This idempotent helper
  // creates the row exactly once. It is safe: RLS allows owner_id=auth.uid(),
  // and a UNIQUE partial index (uq_clinic_employees_one_owner) guarantees at
  // most one owner row — concurrent inserts collide on 23505 and are ignored.
  // Callers should `await loadDoctors()` first so getOwnerPersonName() can
  // resolve the owner's name from clinic_doctors.is_owner.
  var _ownerRowEnsured = false;
  async function ensureOwnerEmployee() {
    if (_ownerRowEnsured) return;
    try {
      var user = await window.sbGetUser();
      if (!user) return;

      // Already present? Query directly (caches may be empty this early).
      var existing = await window.sb.from('clinic_employees')
        .select('id')
        .eq('owner_id', user.id)
        .eq('role', 'owner')
        .limit(1);
      if (existing.error) {
        // Table missing (pre-Migration-9.1) → nothing to heal; bail quietly.
        return;
      }
      if (existing.data && existing.data.length > 0) {
        _ownerRowEnsured = true;
        return;
      }

      // Resolve the owner's display name: clinic_doctors.is_owner (warm cache
      // from the caller's loadDoctors()), then auth metadata, then a default.
      var ownerNm = getOwnerPersonName();
      if (!ownerNm) {
        var md = (user.user_metadata || {});
        ownerNm = md.full_name || md.name || md.clinic_name || ROLE_LABELS.owner;
      }

      // Preserve any existing clinic-level lock PIN as the owner's pin_hash so
      // an already-configured lock keeps working once the row exists.
      var existingPin = await loadPinHash();

      var row = {
        owner_id: user.id,
        name: ownerNm,
        role: 'owner',
        pin_hash: existingPin || null,
        is_active: true,
        has_system_access: true
      };
      var ins = await window.sb.from('clinic_employees').insert(row).select('id').single();
      if (ins.error) {
        var m = (ins.error.message || '') + ' ' + (ins.error.code || '');
        // has_system_access missing (pre-Migration-21) → retry without it.
        if (/42703/.test(m)) {
          delete row.has_system_access;
          ins = await window.sb.from('clinic_employees').insert(row).select('id').single();
        }
      }
      if (ins.error) {
        var m2 = (ins.error.message || '') + ' ' + (ins.error.code || '');
        // 23505 = unique violation: another tab/device created it first → fine.
        if (!/23505/.test(m2)) {
          console.warn('[SyDentLock] ensureOwnerEmployee insert:', ins.error);
          return;
        }
      }
      _ownerRowEnsured = true;
      invalidateEmployeesCache();
    } catch (e) {
      console.warn('[SyDentLock] ensureOwnerEmployee exception:', e);
    }
  }

  // Get current employee object (or null if not set / migration not applied)
  // This is the snapshot used for audit logging.
  async function getCurrentEmployee() {
    var eid = getEmployeeId();
    if (!eid) return null;
    var list = await loadEmployees();
    return (list || []).find(function(e){ return e.id === eid; })
        || (_allEmployeesListCache || []).find(function(e){ return e.id === eid; })
        || null;
  }

  // ── CSS injection (once per page) ─────────────────────────────
  function injectCSS() {
    if (document.getElementById('sydent-lock-css')) return;
    var style = document.createElement('style');
    style.id = 'sydent-lock-css';
    style.textContent =
      '.sd-lock-btn{display:inline-flex;align-items:center;gap:6px;padding:8px 12px;border-radius:10px;font-family:\'Cairo\',sans-serif;font-size:13px;font-weight:800;cursor:pointer;transition:transform .15s,filter .15s;border:1.5px solid transparent;background:transparent;white-space:nowrap;}' +
      '.sd-lock-btn:hover{transform:translateY(-1px);filter:brightness(1.1);}' +
      '.sd-lock-btn.sd-owner{background:rgba(var(--green-rgb),0.14);border-color:rgba(var(--green-rgb),0.40);color:var(--green,var(--green));}' +
      '.sd-lock-btn.sd-doctor{background:var(--blue-bg);border-color:var(--blue-bd);color:var(--blue-fg,#1d4ed8);}' +
      '.sd-lock-btn.sd-secretary{background:var(--orange-bg);border-color:var(--orange-bd);color:var(--orange-ink,#9a3412);}' +
      '.sd-lock-modal-overlay{position:fixed;inset:0;background:rgba(0,0,0,0.65);display:flex;align-items:center;justify-content:center;z-index:9999;padding:20px;direction:rtl;font-family:\'Cairo\',sans-serif;}' +
      '.sd-lock-modal{background:var(--bg2,#0f2038);border:1.5px solid var(--border2,rgba(var(--green-rgb),0.25));border-radius:14px;padding:24px;max-width:440px;width:100%;color:var(--text,#e1f4ee);max-height:90vh;overflow-y:auto;box-shadow:var(--shadow-modal,0 20px 60px rgba(0,0,0,0.4));}' +
      '.sd-lock-modal h3{margin:0 0 6px;font-size:18px;font-weight:800;color:var(--green,var(--green));}' +
      '.sd-lock-modal .sd-cur{font-size:13px;color:var(--text2,#8a9ab5);margin-bottom:16px;padding:10px 12px;background:var(--green-dim,rgba(var(--green-rgb),0.06));border-radius:8px;}' +
      '.sd-lock-modal .sd-opt{display:block;padding:12px 14px;margin-bottom:8px;background:var(--bg3,#132840);border:1.5px solid transparent;border-radius:10px;cursor:pointer;transition:all .15s;' +
        // Defense vs global label rules (patients.html: label{font-size:13px;
        // font-weight:600;color:var(--text2)}, appointments.html: label{
        // font-size:12px;font-weight:700;color:var(--text2)}). Since .sd-opt
        // IS a <label>, those global rules apply and dim the text + shrink it.
        // Force the modal's own typography explicitly.
        'color:var(--text,#e1f4ee);font-size:14px;font-weight:600;line-height:1.5;}' +
      /* الاسمُ وشارةُ الدور بلا فراغٍ نصّيٍّ بينهما: المتصفّح يشكّل العربية عبر حدود العناصر السطرية،
         فيصل آخرَ حرفٍ في الاسم بأوّل حرفٍ في الشارة («مرح»+«السكرتيرة» ⇒ «مرحـ» تُقرأ «مرد»).
         الشارةُ صندوقٌ مستقلّ (inline-block) فلا وصلَ بينهما، والمسافةُ هامشُها كما كانت. */
      '.sd-lock-modal .sd-opt .sd-opt-tag{display:inline-block;}' +
      '.sd-lock-modal .sd-opt:hover{border-color:rgba(var(--green-rgb),0.30);background:rgba(var(--green-rgb),0.05);}' +
      '.sd-lock-modal .sd-opt input[type=radio]{margin-left:8px;accent-color:var(--green,var(--green));' +
        // Defense vs global input resets (patients.html / appointments.html
        // define `input, select, textarea { width:100%; appearance:none }`
        // which would otherwise hide the radio circle AND stretch it to
        // 100% width, breaking the layout). Force native radio rendering.
        'width:auto !important;-webkit-appearance:radio !important;' +
        '-moz-appearance:radio !important;appearance:radio !important;' +
        'background:transparent !important;border:none !important;' +
        'padding:0 !important;height:auto !important;vertical-align:middle;' +
        'flex-shrink:0;}' +
      '.sd-lock-modal .sd-opt.sd-active{border-color:rgba(var(--green-rgb),0.55);background:rgba(var(--green-rgb),0.08);}' +
      '.sd-lock-modal .sd-sub{padding:8px 12px 8px 28px;margin-top:6px;display:none;}' +
      '.sd-lock-modal .sd-opt.sd-active .sd-sub{display:block;}' +
      '.sd-lock-modal select{width:100%;padding:9px 10px;background:var(--bg,#0a1628);border:1px solid rgba(var(--green-rgb),0.20);border-radius:8px;color:var(--text,#e1f4ee);font-family:\'Cairo\',sans-serif;font-size:13px;}' +
      '.sd-lock-modal .sd-pin-row{margin-top:14px;padding:12px;background:var(--blue-soft);border:1px solid var(--blue-bd);border-radius:10px;}' +
      '.sd-lock-modal .sd-pin-row label{display:block;font-size:12px;color:var(--text2,#8a9ab5);margin-bottom:6px;font-weight:700;}' +
      '.sd-lock-modal .sd-pin-row input{width:100%;padding:10px 12px;background:var(--bg,#0a1628);border:1.5px solid var(--blue-bd);border-radius:8px;color:var(--text,#e1f4ee);font-family:\'Cairo\',sans-serif;font-size:18px;font-weight:800;text-align:center;letter-spacing:8px;-webkit-appearance:none;appearance:none;}' +
      '.sd-lock-modal .sd-msg{font-size:12px;color:var(--red,#ef5350);margin-top:8px;min-height:18px;font-weight:700;}' +
      '.sd-lock-modal .sd-msg.sd-ok{color:var(--green,var(--green));}' +
      '.sd-lock-modal .sd-forgot{margin-top:8px;padding:2px 0;background:transparent;border:0;color:var(--blue-fg,#1d4ed8);font-family:inherit;font-size:12.5px;font-weight:700;text-decoration:underline;cursor:pointer;}' +
      '.sd-lock-modal .sd-recover{padding:14px;border-radius:10px;background:var(--bg3,#132840);border:1px solid var(--border2,rgba(255,255,255,0.18));font-size:13px;line-height:1.8;color:var(--text,#e1f4ee);}' +
      '.sd-lock-modal .sd-recover p{margin:0 0 8px;}' +
      '.sd-lock-modal .sd-recover-t{font-size:14px;font-weight:800;margin-bottom:8px;}' +
      '.sd-lock-modal .sd-recover-note{font-size:12px;font-weight:700;color:var(--orange-ink,#9a3412);}' +
      '.sd-lock-modal .sd-recover .sd-actions{margin-top:12px;}' +
      '.sd-lock-modal .sd-recover .sd-msg:empty{display:none;}' +
      '.sd-lock-modal .sd-actions{display:flex;gap:10px;margin-top:18px;}' +
      '.sd-lock-modal .sd-btn{flex:1;padding:11px 14px;border-radius:10px;font-family:\'Cairo\',sans-serif;font-size:13px;font-weight:800;cursor:pointer;border:1.5px solid transparent;}' +
      '.sd-lock-modal .sd-btn-cancel{background:transparent;border-color:var(--border2,rgba(255,255,255,0.18));color:var(--text2,#8a9ab5);}' +
      '.sd-lock-modal .sd-btn-cancel:hover{background:var(--bg3,rgba(255,255,255,0.06));}' +
      '.sd-lock-modal .sd-btn-primary{background:var(--green,var(--green));color:var(--on-accent);}' +
      '.sd-lock-modal .sd-btn-primary:hover{filter:brightness(1.08);}' +
      '.sd-lock-modal .sd-btn-primary:disabled{opacity:0.5;cursor:not-allowed;}';
    document.head.appendChild(style);
  }

  // ── Inject header lock button into topbar (or fallback container) ──
  function injectHeaderButton() {
    // Phase X10.1: defense-in-depth. The role pill ("المالك 👑"/"الطبيب"/
    // "السكرتيرة") must NEVER render on public pages. Even if a stale
    // cached supabase-init.js bypasses the autoInit() skip, or someone
    // calls window.SyDentLock.injectHeaderButton() directly, this guard
    // stops the leak at the source.
    if (isPublicPage()) return;
    if (document.getElementById('sdLockBtn')) return; // already injected
    injectCSS();
    var role = getRole();
    var btn = document.createElement('button');
    btn.id = 'sdLockBtn';
    btn.className = 'sd-lock-btn sd-' + role;
    btn.type = 'button';
    btn.title = 'تبديل الوضع';
    btn.onclick = function(){ openSwitchModal(); };
    refreshHeaderButton(btn);

    // Insertion strategy: topbar → header-actions → header → body
    var anchor = document.querySelector('.topbar') ||
                 document.querySelector('.header-actions') ||
                 document.querySelector('.header') ||
                 document.querySelector('header');
    if (anchor) {
      anchor.appendChild(btn);
    } else {
      // floating fallback
      btn.style.position = 'fixed';
      btn.style.top = '12px';
      btn.style.left = '12px';
      btn.style.zIndex = '300';
      document.body.appendChild(btn);
    }
  }

  function refreshHeaderButton(btn) {
    btn = btn || document.getElementById('sdLockBtn');
    /* DeepCode #5 (v556): الاسمُ يُحسب حتى بلا زرّ رأس — تذييلُ القائمة الجانبية يحتاجه (انظر آخر الدالة). */
    if (!btn && !document.getElementById('sbDoctorName')) return;
    var role = getRole();
    var inactive = false;
    if (btn) btn.className = 'sd-lock-btn sd-' + role;
    var label = ROLE_LABELS[role] || role;
    var icon  = ROLE_ICONS[role]  || '🔒';

    // Phase 5: if we have a specific employee identity locked in, prefer that name
    var empId = getEmployeeId();
    var ownerMode = isOwner();

    if (ownerMode) {
      // ── Phase 7.6 Fix: Owner pill never enters Phase 5 employee lookup ──
      // The owner's identity comes from doctors (is_owner=true), NOT from
      // clinic_employees. Even if LS_EMPLOYEE_ID is set on this device (from
      // a pre-Phase-5 setup or stale state), we must NEVER label the owner
      // as "(محذوف)" because the owner has no clinic_employees row by design.
      //
      // Resolution order for the owner's display name:
      //   1. getOwnerPersonName() → real person name (employees role=owner,
      //      else doctors is_owner=true). Works even when LS_DOCTOR_ID is
      //      unset on a default device — this is the primary path now.
      //   2. _doctorsListCache lookup by LS_DOCTOR_ID → "د. {name}" (legacy)
      //   3. _allDoctorsListCache fallback (inactive owner doctor row)
      //   4. Default ROLE_LABELS.owner ("المالك") — NEVER "(محذوف)"
      var ownerName = getOwnerPersonName();
      if (ownerName) {
        label = ownerName; // name used as-is (already carries "د" title if doctor)
      } else if (_doctorsListCache) {
        var ownerDid = getDoctorId();
        var ownerDoc = ownerDid
          ? _doctorsListCache.find(function(x){ return x.id === ownerDid; })
          : null;
        if (ownerDoc && ownerDoc.name) {
          label = 'د. ' + ownerDoc.name;
        } else if (ownerDid && _allDoctorsListCache) {
          var ownerAny = _allDoctorsListCache.find(function(x){ return x.id === ownerDid; });
          if (ownerAny && ownerAny.name) label = 'د. ' + ownerAny.name;
        }
      }
      // icon stays as ROLE_ICONS.owner (👑), inactive stays false
    } else if (empId && _employeesListCache) {
      var emp = (_employeesListCache || []).find(function(e){ return e.id === empId; });
      if (emp && emp.name) {
        // Active employee → show their name + role icon.
        // The pill only turns red when the EMPLOYEE row is deactivated
        // (toggled from employees.html).
        label = staffDisplayName(emp);
        icon = ROLE_ICONS[emp.role] || icon;
      } else if (_allEmployeesListCache) {
        // Employee might be deactivated OR fully deleted → name recovery
        var empAny = (_allEmployeesListCache || []).find(function(e){ return e.id === empId; });
        if (empAny && empAny.name) {
          // Deactivated but row still exists → show name with (معطّل)
          label = staffDisplayName(empAny) + ' (معطّل)';
          icon = ROLE_ICONS[empAny.role] || icon;
          inactive = true;
        } else {
          // Fully deleted by owner from another device → name unrecoverable
          label = (ROLE_LABELS[role] || 'موظف') + ' (محذوف)';
          inactive = true;
        }
      }
    } else if (role === 'doctor' && _doctorsListCache) {
      // Legacy fallback: device locked to a doctor but no employee_id yet
      var did = getDoctorId();
      var d = (_doctorsListCache || []).find(function(x){ return x.id === did; });
      if (d && d.name) {
        label = (d.provider_type === 'aesthetic' ? '' : 'د. ') + d.name;   /* M276 */
      } else if (did) {
        // Doctor account is inactive — try to recover the name from
        // _allDoctorsListCache (loaded by loadAllDoctors), else show generic.
        var dAny = (_allDoctorsListCache || []).find(function(x){ return x.id === did; });
        if (dAny && dAny.name) label = 'د. ' + dAny.name + ' (معطّل)';
        else label = ROLE_LABELS.doctor + ' (معطّل)';
        inactive = true;
      }
    }
    /* DeepCode #5 (v556): تذييلُ القائمة الجانبية كان يُبقي اسمَ المالك (حسابُ الدخول) بعد التبديل لطبيب/سكرتيرة —
       الآن يتبع الشخصَ الفعّال على الجهاز: الاسمُ نفسُه المحسوب للزرّ أعلاه + دوره. المالكُ يبقى كما ترسمه القائمة.
       عُقدٌ نصّية لا innerHTML — الاسمُ من بيانات المستخدم. */
    var foot = document.getElementById('sbDoctorName');
    if (foot && !ownerMode) {
      foot.textContent = '';
      foot.appendChild(document.createTextNode(label));
      foot.appendChild(document.createElement('br'));
      foot.appendChild(document.createTextNode(roleLabelNow()));
      foot.setAttribute('data-sy-person', role);
    }
    if (!btn) return;
    if (inactive) {
      // Red accent overlay for inactive doctor/employee
      btn.style.borderColor = 'var(--red-bd)';   // v377: unified tokens
      btn.style.background = 'var(--red-bg)';
      btn.style.color = 'var(--red-ink)';
    } else {
      btn.style.borderColor = '';
      btn.style.background = '';
      btn.style.color = '';
    }
    // Escape label to prevent XSS via doctor/employee names (defense per قاعدة #14)
    btn.innerHTML = '<span>' + escapeHtmlLock(icon) + '</span><span>' + escapeHtmlLock(label) + '</span>';
  }

  // ── A11y enhancer for the lock modal ──────────────────────────
  // Phase 6 M — Observation N: Focus trap + Escape + restore focus.
  // Applies the four missing a11y bits to the lock modal overlay:
  //   1. aria-modal="true" on the inner dialog
  //   2. Focus trap — Tab/Shift+Tab cycle within the modal only
  //   3. Restore focus to the element that opened the modal on close
  //   4. Auto-focus the first interactive element if no input is shown yet
  //
  // Returns a `cleanup` function the caller must invoke when removing the
  // modal so we clear the keydown listener and restore focus.
  //
  // The caller already wires Escape close + outside-click close — this
  // helper does NOT duplicate those; it only adds keyboard navigation.
  function _a11yEnhanceModal(ov) {
    var dialog = ov.querySelector('.sd-lock-modal');
    if (dialog) dialog.setAttribute('aria-modal', 'true');

    // Capture the element that had focus before the modal opened so we
    // can restore it on close (proper a11y pattern).
    var prevFocus = document.activeElement;

    // Build a fresh list of focusable elements on each Tab keydown.
    // (Building dynamically handles the case where #sdPinRow toggles
    //  visibility based on radio selection — its input enters/exits the
    //  tab cycle live.)
    function getFocusable() {
      var sel = 'a[href], button:not([disabled]), input:not([disabled]):not([type="hidden"]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';
      var nodes = ov.querySelectorAll(sel);
      var out = [];
      for (var i = 0; i < nodes.length; i++) {
        var el = nodes[i];
        // Skip hidden elements (display:none / parent hidden / radio in hidden row)
        if (el.offsetParent === null && el.tagName !== 'INPUT') continue;
        if (el.disabled) continue;
        out.push(el);
      }
      return out;
    }

    function trapHandler(e) {
      if (e.key !== 'Tab' && e.keyCode !== 9) return;
      var list = getFocusable();
      if (!list.length) { e.preventDefault(); return; }
      var first = list[0];
      var last = list[list.length - 1];
      var active = document.activeElement;
      // If focus is outside the modal entirely, pull it back in.
      if (!ov.contains(active)) {
        e.preventDefault();
        (e.shiftKey ? last : first).focus();
        return;
      }
      if (e.shiftKey) {
        if (active === first) { e.preventDefault(); last.focus(); }
      } else {
        if (active === last) { e.preventDefault(); first.focus(); }
      }
    }
    document.addEventListener('keydown', trapHandler);

    // Cleanup: remove listener + restore focus to opener.
    // Caller invokes this in their existing closeModal().
    return function cleanup() {
      document.removeEventListener('keydown', trapHandler);
      try {
        if (prevFocus && typeof prevFocus.focus === 'function' && document.body.contains(prevFocus)) {
          prevFocus.focus();
        }
      } catch (e) { /* ignore */ }
    };
  }

  // ── Switch modal ──────────────────────────────────────────────
  // Phase 5: employee-aware modal. Lists each employee by NAME (not role),
  // and verifies that employee's own pin_hash. Falls back to legacy
  // role-picker if no employees are present (Migration 9.1 not run).
  async function openSwitchModal() {
    injectCSS();
    var employees = await loadEmployees();

    // If no employees → legacy modal (backward compat for fresh installs
    // pre-Phase 5 migration). This path uses the old role-picker UI.
    if (!employees || employees.length === 0) {
      return openSwitchModalLegacy();
    }

    var curRole = getRole();
    var curDoctorId = getDoctorId();
    var curEmployeeId = getEmployeeId();
    var hasPinSet = !!(await loadPinHash());

    // Remove any existing modal
    var ex = document.getElementById('sdLockModal');
    if (ex) ex.remove();

    var ov = document.createElement('div');
    ov.id = 'sdLockModal';
    /* v454: النافذتان المشتركتان (قفلُ الموظف/الوضع) على عُدّة SyDent — الفئةُ
       القديمة تبقى لقواعد محتواها، و`sy-m open` تمنح الإطارَ والسلوك. */
    ov.className = 'sd-lock-modal-overlay modal-overlay sy-m open';

    // Sort: owner first, then doctors, then secretaries; alpha within group
    var sorted = employees.slice().sort(function(a, b){
      var rank = { owner: 1, doctor: 2, secretary: 3 };
      var ra = rank[a.role] || 99, rb = rank[b.role] || 99;
      if (ra !== rb) return ra - rb;
      return String(a.name).localeCompare(String(b.name), 'ar');
    });

    // Determine which one is currently active in the device.
    // Priority:
    //   1. exact employee_id match (Phase 5 mode)
    //   2. backward compat for legacy devices (no employee_id):
    //      - role=doctor → match by doctor_id
    //      - role=owner → match the one owner record (UNIQUE constraint guarantees)
    //      - role=secretary → ambiguous (multiple secretaries possible); resolve to
    //        FIRST secretary in alpha order to avoid double-selection in UI
    var _legacySecretaryClaimedId = null;
    function isCurrent(emp) {
      if (curEmployeeId && emp.id === curEmployeeId) return true;
      if (curEmployeeId) return false; // employee_id set but doesn't match
      // Backward compat: no employee_id yet
      if (emp.role !== curRole) return false;
      if (emp.role === 'doctor') return emp.doctor_id === curDoctorId;
      if (emp.role === 'owner') return true; // single owner per clinic (UNIQUE)
      // secretary: claim only the first one encountered (sorted alpha)
      if (emp.role === 'secretary') {
        if (_legacySecretaryClaimedId === null) {
          _legacySecretaryClaimedId = emp.id;
          return true;
        }
        return emp.id === _legacySecretaryClaimedId;
      }
      return false;
    }

    var optionsHtml = '';
    sorted.forEach(function(emp){
      var current = isCurrent(emp);
      var icon = ROLE_ICONS[emp.role] || '👤';
      var roleLabel = ROLE_LABELS[emp.role] || emp.role;
      var hasPinForThisEmployee = !!emp.pin_hash;
      var pinWarn = (!hasPinForThisEmployee)
        ? '<span class="sd-opt-tag" style="color:var(--yellow,#f5c842);font-size:11px;margin-right:6px;">⚠ بدون PIN</span>'
        : '';
      // Owner row: the 👑 crown already signals ownership — omit the
      // "المالك" word badge entirely. Doctors/secretaries keep their badge.
      var roleBadge = (emp.role === 'owner')
        ? ''
        : '<span class="sd-opt-tag" style="color:var(--text2,#8a9ab5);font-size:11px;margin-right:8px;">' + escapeHtmlLock(roleLabel) + '</span>';
      optionsHtml +=
        '<label class="sd-opt' + (current ? ' sd-active' : '') + '" data-employee-id="' + escapeHtmlLock(emp.id) + '">' +
          '<input type="radio" name="sdEmpSel" value="' + escapeHtmlLock(emp.id) + '"' + (current ? ' checked' : '') + '>' +
          '<span class="sd-opt-name" style="font-weight:800;">' + icon + ' ' + escapeHtmlLock(staffDisplayName(emp)) + '</span>' +
          roleBadge +
          pinWarn +
        '</label>';
    });

    // Current employee display.
    // Owner → show the real name WITHOUT the "(المالك)" suffix (crown only).
    // Other roles keep "name (role)". If no current employee row resolved,
    // fall back to the owner's real name (getOwnerPersonName) before the
    // static role word.
    var curEmp = sorted.find(isCurrent);
    var curDisplay;
    if (curEmp) {
      curDisplay = (curEmp.role === 'owner')
        ? ((ROLE_ICONS[curEmp.role] || '') + ' ' + curEmp.name)
        : ((ROLE_ICONS[curEmp.role] || '') + ' ' + staffDisplayName(curEmp) + ' (' + (ROLE_LABELS[curEmp.role] || curEmp.role) + ')');
    } else if (curRole === 'owner') {
      var curOwnerName = getOwnerPersonName();
      curDisplay = (ROLE_ICONS.owner || '') + ' ' + (curOwnerName || ROLE_LABELS.owner);
    } else {
      curDisplay = (ROLE_ICONS[curRole] || '') + ' ' + (ROLE_LABELS[curRole] || curRole);
    }

    ov.innerHTML =
      '<div class="sd-lock-modal modal-box">' +
        '<div class="modal-head"><h3 id="sdModalTitle">🔓 تبديل الموظف</h3>' +
          '<button type="button" class="modal-close" id="sdBtnX" aria-label="إغلاق">✕</button></div>' +
        '<div class="modal-body">' +
        '<div class="sd-cur">الموظف الحالي: ' + escapeHtmlLock(curDisplay) + '</div>' +
        optionsHtml +
        '<div class="sd-pin-row" id="sdPinRow" style="display:none;">' +
          '<label>أدخل رقم سرّ الموظف:</label>' +
          '<input type="password" inputmode="numeric" maxlength="6" id="sdPinInput" autocomplete="off">' +
          '<div class="sd-msg" id="sdPinMsg"></div>' +
          '<button type="button" class="sd-forgot" id="sdForgotOwner" style="display:none;">نسيت رقم سرّ المالك؟</button>' +
        '</div>' +
        '<div class="sd-recover" id="sdRecover" style="display:none;">' +
          '<div class="sd-recover-t">🔑 استعادة وضع المالك</div>' +
          '<p>سجّل الخروج، ثم ادخل من جديد بكلمة مرور الحساب. بعد الدخول يعود هذا الجهاز لوضع المالك، وتُفتح نافذة تعيين رقم سرّ جديد.</p>' +
          '<p>نسيت كلمة مرور الحساب أيضاً؟ استخدم «نسيت كلمة المرور» في صفحة الدخول.</p>' +
          '<p class="sd-recover-note">لا تُعطِ كلمة مرور الحساب لأحد من الموظفين: من يعرفها يستطيع العودة لوضع المالك.</p>' +
          '<div class="sd-actions">' +
            '<button type="button" class="sd-btn sd-btn-cancel" id="sdRecoverBack">رجوع</button>' +
            '<button type="button" class="sd-btn sd-btn-primary" id="sdRecoverGo">تسجيل الخروج والمتابعة</button>' +
          '</div>' +
          '<div class="sd-msg" id="sdRecoverMsg"></div>' +
        '</div>' +
        '<div class="sd-msg" id="sdMsg" style="margin-top:4px;"></div>' +
        '</div>' +
        '<div class="sd-actions modal-foot">' +
          '<button type="button" class="sd-btn sd-btn-cancel" id="sdBtnCancel">إلغاء</button>' +
          '<button type="button" class="sd-btn sd-btn-primary" id="sdBtnConfirm">تبديل</button>' +
        '</div>' +
      '</div>';

    document.body.appendChild(ov);

    // Phase 6 M — Observation N: a11y enhancement (focus trap + restore)
    var _a11yCleanup = _a11yEnhanceModal(ov);

    // ── Event wiring ──
    var radios = ov.querySelectorAll('input[name="sdEmpSel"]');

    function getSelectedEmployee() {
      var checked = ov.querySelector('input[name="sdEmpSel"]:checked');
      if (!checked) return null;
      return sorted.find(function(e){ return e.id === checked.value; }) || null;
    }

    function updateActive() {
      ov.querySelectorAll('.sd-opt').forEach(function(opt){
        var checked = opt.querySelector('input').checked;
        opt.classList.toggle('sd-active', checked);
      });

      var target = getSelectedEmployee();
      var pinRow = ov.querySelector('#sdPinRow');
      var msg = ov.querySelector('#sdMsg');
      var confirmBtn = ov.querySelector('#sdBtnConfirm');

      if (!target) {
        pinRow.style.display = 'none';
        return;
      }

      // Determine if PIN is needed using employee-level hierarchy:
      // - Selecting the SAME employee = no-op = no PIN
      // - Owner role (current) → ANY other = downgrade = no PIN (owner supreme)
      // - Switching INTO owner = needs the OWNER's own PIN, but only if the
      //   owner has set one. Owner mode with no PIN is unprotected; requiring a
      //   non-existent PIN would permanently lock every device out of owner
      //   mode (the stuck-device bug when staff have PINs but the owner doesn't).
      // - Any other target → PIN required (the TARGET employee's PIN)
      // - If lock not configured (no PINs anywhere) → free
      var sameEmp = isCurrent(target);
      var lockConfigured = hasPinSet || employees.some(function(e){ return !!e.pin_hash; });

      var needPin;
      if (sameEmp) {
        needPin = false;
      } else if (!lockConfigured) {
        needPin = false; // no PINs set anywhere yet
      } else if (curRole === 'owner') {
        needPin = false; // owner can switch freely (downgrade)
      } else if (target.role === 'owner') {
        needPin = !!target.pin_hash; // owner switch-in: only if owner set a PIN
      } else {
        needPin = true;
      }

      // Edge case: a NON-owner target with no pin_hash can't be verified.
      // (Owner targets never reach here with needPin=true unless they HAVE a
      // pin_hash, per the branch above — so the owner is never falsely blocked.)
      if (needPin && !target.pin_hash) {
        msg.textContent = '⚠ هذا الموظف لم يضبط رقم سر بعد. اطلب من المالك إعداده.';
        msg.className = 'sd-msg';
        pinRow.style.display = 'none';
        confirmBtn.disabled = true;
        return;
      }

      pinRow.style.display = needPin ? 'block' : 'none';
      // نسيان رقم سرّ المالك: الرابطُ للمالك وحده، حين يُطلب رقمُه
      var forgot = ov.querySelector('#sdForgotOwner');
      if (forgot) forgot.style.display = (needPin && target.role === 'owner') ? 'inline-block' : 'none';

      if (isInCooldown()) {
        msg.textContent = '⏳ تم تجاوز عدد المحاولات. أعد المحاولة بعد ' + cooldownSecondsLeft() + ' ثانية.';
        msg.className = 'sd-msg';
        confirmBtn.disabled = true;
      } else if (!lockConfigured) {
        msg.textContent = 'ℹ️ القفل غير مفعّل. يمكن التبديل بحرية. لتفعيل القفل، عيّن رقم سر من صفحة الموظفين.';
        msg.className = 'sd-msg sd-ok';
        confirmBtn.disabled = false;
      } else {
        msg.textContent = '';
        confirmBtn.disabled = false;
      }
    }

    radios.forEach(function(r){ r.addEventListener('change', updateActive); });

    // ── «نسيت رقم سرّ المالك؟» — شرحٌ ثم خروج؛ الدخولُ بكلمة مرور الحساب يكمل الاستعادة ──
    function showRecover(on) {
      ov.querySelector('#sdRecover').style.display = on ? 'block' : 'none';
      ov.querySelectorAll('.sd-opt, .sd-cur, #sdPinRow, #sdMsg, .modal-foot').forEach(function (el) {
        if (on) { el.setAttribute('data-sd-hid', el.style.display || ''); el.style.display = 'none'; }
        else if (el.hasAttribute('data-sd-hid')) { el.style.display = el.getAttribute('data-sd-hid'); el.removeAttribute('data-sd-hid'); }
      });
      var rm = ov.querySelector('#sdRecoverMsg'); if (rm) rm.textContent = '';
      setTimeout(function () {
        var f = on ? ov.querySelector('#sdRecoverGo') : ov.querySelector('#sdForgotOwner');
        if (f && f.offsetParent) try { f.focus(); } catch (e) {}
      }, 40);
    }
    ov.querySelector('#sdForgotOwner').addEventListener('click', function () { showRecover(true); });
    ov.querySelector('#sdRecoverBack').addEventListener('click', function () { showRecover(false); updateActive(); });
    var _recoverBusy = false;
    ov.querySelector('#sdRecoverGo').addEventListener('click', async function () {
      if (_recoverBusy) return;
      _recoverBusy = true;
      var go = this, rm = ov.querySelector('#sdRecoverMsg');
      go.disabled = true; rm.textContent = '';
      try {
        var r = await requestOwnerRecovery();
        if (!r.ok) {
          rm.textContent = r.reason === 'signout_cancelled'
            ? 'لم يتم تسجيل الخروج — لم يتغيّر شيء.'
            : 'تعذّر بدء الاستعادة — تحقّق من الاتصال وأعد المحاولة.';
        }
      } finally {
        _recoverBusy = false;
        if (document.body.contains(go)) go.disabled = false;
      }
    });

    // Click row → select radio
    ov.querySelectorAll('.sd-opt').forEach(function(opt){
      opt.addEventListener('click', function(e){
        if (e.target.tagName === 'INPUT') return;
        var input = opt.querySelector('input[type=radio]');
        input.checked = true;
        updateActive();
      });
    });

    /* v454: Escape صار من عُدّة النوافذ (تنقر ✕ نفسه فيمرّ بالتنظيف)، فحُذف
       المعالجُ المحليُّ كي لا تُغلق طبقتان بضغطةٍ واحدة. */
    function closeModal() {
      if (typeof _a11yCleanup === 'function') _a11yCleanup();
      ov.remove();
      if (!document.querySelector('.modal-overlay.sy-m.open')) document.body.classList.remove('sy-modal-lock');
    }

    ov.querySelector('#sdBtnCancel').addEventListener('click', closeModal);
    var _x = ov.querySelector('#sdBtnX'); if (_x) _x.addEventListener('click', closeModal);
    /* v454: النقرُ الخارجي كان يغلقها ورقمُ السرّ مكتوبٌ فيها — أُزيل. */
    if (window.SyModal) window.SyModal.scan();

    var _switchInFlight = false;
    ov.querySelector('#sdBtnConfirm').addEventListener('click', async function(){
      if (_switchInFlight) return;
      _switchInFlight = true;
      var confirmBtn = ov.querySelector('#sdBtnConfirm');
      confirmBtn.disabled = true;
      try {
        var target = getSelectedEmployee();
        if (!target) {
          ov.querySelector('#sdMsg').textContent = 'اختر موظفاً أولاً.';
          return;
        }

        // No-op? Just close.
        if (isCurrent(target)) {
          closeModal();
          return;
        }

        // PIN logic same as updateActive
        var lockConfigured = hasPinSet || employees.some(function(e){ return !!e.pin_hash; });
        var needPin = false;
        if (!lockConfigured) {
          needPin = false;
        } else if (curRole === 'owner') {
          needPin = false;
        } else if (target.role === 'owner') {
          needPin = !!target.pin_hash; // owner switch-in: only if owner set a PIN
        } else {
          needPin = true;
        }

        if (needPin) {
          if (!target.pin_hash) {
            ov.querySelector('#sdMsg').textContent = '⚠ هذا الموظف لم يضبط رقم سر بعد.';
            return;
          }
          var pin = (ov.querySelector('#sdPinInput').value || '').trim();
          var ver = await verifyEmployeePin(target, pin);
          if (!ver.ok) {
            var pm = ov.querySelector('#sdPinMsg');
            if (ver.reason === 'cooldown') {
              pm.textContent = '⏳ تم تجاوز عدد المحاولات. أعد المحاولة بعد ' + ver.secondsLeft + ' ثانية.';
            } else if (ver.reason === 'no_pin_set') {
              pm.textContent = '⚠ لم يتم تعيين رقم سر لهذا الموظف.';
            } else if (ver.reason === 'invalid_format') {
              pm.textContent = 'رقم السر يجب أن يكون 4-6 أرقام.';
            } else if (ver.reason === 'wrong') {
              pm.textContent = '❌ رقم سر خاطئ. متبقّي ' + (ver.failsLeft || 0) + ' محاولات.';
            }
            return;
          }
        }

        // Apply: role + doctor_id derived from the employee
        var newDoctorId = (target.role === 'doctor') ? (target.doctor_id || null) : null;
        applyRole(target.role, newDoctorId, target.id);

        // Log to audit before reload (best effort, fire-and-forget)
        try {
          await logAudit('lock.role_switch', {
            entityId: target.id,
            description: 'تبديل إلى الموظف: ' + target.name + ' (' + (ROLE_LABELS[target.role] || target.role) + ')',
            oldValue: { role: curRole, doctor_id: curDoctorId, employee_id: curEmployeeId },
            newValue: { role: target.role, doctor_id: newDoctorId, employee_id: target.id }
          });
        } catch (e) { /* ignore */ }

        closeModal();
        window.location.reload();
      } finally {
        _switchInFlight = false;
        if (confirmBtn && document.body.contains(confirmBtn)) confirmBtn.disabled = false;
      }
    });

    updateActive();
    setTimeout(function(){
      var pi = ov.querySelector('#sdPinInput');
      if (pi && pi.offsetParent) { pi.focus(); return; }
      // Phase 6 M (Obs N): if PIN row is hidden, focus the first interactive
      // element (the active radio, or the Confirm button) so keyboard users
      // have a clear entry point.
      var checked = ov.querySelector('input[name="sdEmpSel"]:checked');
      if (checked && checked.offsetParent !== null) { checked.focus(); return; }
      var confirm = ov.querySelector('#sdBtnConfirm');
      if (confirm) confirm.focus();
    }, 80);
  }

  // ── Legacy modal (pre-Phase 5 fallback) ──
  // Used only when clinic_employees is empty (Migration 9.1 not run).
  // Same behavior as the original Phase 4 modal: 3 role radios + PIN.
  async function openSwitchModalLegacy() {
    injectCSS();
    var doctors = await loadDoctors();
    var curRole = getRole();
    var curDoctorId = getDoctorId();
    var hasPinSet = !!(await loadPinHash());

    // Remove any existing modal
    var ex = document.getElementById('sdLockModal');
    if (ex) ex.remove();

    var ov = document.createElement('div');
    ov.id = 'sdLockModal';
    /* v454: النافذتان المشتركتان (قفلُ الموظف/الوضع) على عُدّة SyDent — الفئةُ
       القديمة تبقى لقواعد محتواها، و`sy-m open` تمنح الإطارَ والسلوك. */
    ov.className = 'sd-lock-modal-overlay modal-overlay sy-m open';

    var doctorOptions = '';
    doctors.forEach(function(d){
      var sel = (d.id === curDoctorId) ? ' selected' : '';
      doctorOptions += '<option value="'+d.id+'"'+sel+'>'+escapeHtmlLock(d.name)+'</option>';
    });

    var doctorBlock = doctors.length > 0
      ? '<select id="sdDoctorSel">' + doctorOptions + '</select>'
      : '<div style="color:var(--red,#ef5350);font-size:12px;">لا يوجد أطباء — أضف طبيباً من صفحة الأطباء أولاً.</div>';

    ov.innerHTML =
      '<div class="sd-lock-modal modal-box">' +
        '<div class="modal-head"><h3 id="sdLegacyTitle">🔓 تبديل الوضع</h3>' +
          '<button type="button" class="modal-close" id="sdBtnX" aria-label="إغلاق">✕</button></div>' +
        '<div class="modal-body">' +
        '<div class="sd-cur">الوضع الحالي: ' + (ROLE_ICONS[curRole]||'') + ' ' + (ROLE_LABELS[curRole]||curRole) + '</div>' +
        '<label class="sd-opt' + (curRole==='owner'?' sd-active':'') + '" data-role="owner">' +
          '<input type="radio" name="sdRoleSel" value="owner"' + (curRole==='owner'?' checked':'') + '> 👑 المالك' +
        '</label>' +
        '<label class="sd-opt' + (curRole==='doctor'?' sd-active':'') + '" data-role="doctor">' +
          '<input type="radio" name="sdRoleSel" value="doctor"' + (curRole==='doctor'?' checked':'') + '> 👨‍⚕️ طبيب' +
          '<div class="sd-sub">' + doctorBlock + '</div>' +
        '</label>' +
        '<label class="sd-opt' + (curRole==='secretary'?' sd-active':'') + '" data-role="secretary">' +
          '<input type="radio" name="sdRoleSel" value="secretary"' + (curRole==='secretary'?' checked':'') + '> 👩‍💼 السكرتيرة' +
        '</label>' +
        '<div class="sd-pin-row" id="sdPinRow" style="display:none;">' +
          '<label>أدخل PIN للتأكيد:</label>' +
          '<input type="password" inputmode="numeric" maxlength="6" id="sdPinInput" autocomplete="off">' +
          '<div class="sd-msg" id="sdPinMsg"></div>' +
        '</div>' +
        '<div class="sd-msg" id="sdMsg" style="margin-top:4px;"></div>' +
        '</div>' +
        '<div class="sd-actions modal-foot">' +
          '<button type="button" class="sd-btn sd-btn-cancel" id="sdBtnCancel">إلغاء</button>' +
          '<button type="button" class="sd-btn sd-btn-primary" id="sdBtnConfirm">تبديل</button>' +
        '</div>' +
      '</div>';

    document.body.appendChild(ov);

    // Phase 6 M — Observation N: a11y enhancement (focus trap + restore)
    var _a11yCleanup = _a11yEnhanceModal(ov);

    // ── Event wiring ──
    var radios = ov.querySelectorAll('input[name="sdRoleSel"]');
    function updateActive() {
      ov.querySelectorAll('.sd-opt').forEach(function(opt){
        var checked = opt.querySelector('input').checked;
        opt.classList.toggle('sd-active', checked);
      });
      var targetRole = ov.querySelector('input[name="sdRoleSel"]:checked').value;
      var targetDocId = (targetRole === 'doctor') ? ov.querySelector('#sdDoctorSel') && ov.querySelector('#sdDoctorSel').value : null;
      var need = requirePin(targetRole, targetDocId);
      var pinRow = ov.querySelector('#sdPinRow');
      pinRow.style.display = need ? 'block' : 'none';

      var msg = ov.querySelector('#sdMsg');
      var confirmBtn = ov.querySelector('#sdBtnConfirm');
      if (isInCooldown()) {
        msg.textContent = '⏳ تم تجاوز عدد المحاولات. أعد المحاولة بعد ' + cooldownSecondsLeft() + ' ثانية.';
        msg.className = 'sd-msg';
        confirmBtn.disabled = true;
      } else if (!hasPinSet) {
        msg.textContent = 'ℹ️ القفل غير مفعّل (لا يوجد PIN). يمكن التبديل بحرية. لتفعيل القفل، عيّن PIN من الإعدادات.';
        msg.className = 'sd-msg sd-ok';
        confirmBtn.disabled = false;
      } else {
        msg.textContent = '';
        confirmBtn.disabled = false;
      }
    }
    radios.forEach(function(r){ r.addEventListener('change', updateActive); });
    var docSel = ov.querySelector('#sdDoctorSel');
    if (docSel) docSel.addEventListener('change', updateActive);

    ov.querySelectorAll('.sd-opt').forEach(function(opt){
      opt.addEventListener('click', function(e){
        if (e.target.tagName === 'INPUT' || e.target.tagName === 'SELECT' || e.target.tagName === 'OPTION') return;
        var input = opt.querySelector('input[type=radio]');
        input.checked = true;
        updateActive();
      });
    });

    /* v454: Escape من عُدّة النوافذ (تنقر ✕ نفسه فيمرّ بالتنظيف). */
    function closeModal() {
      if (typeof _a11yCleanup === 'function') _a11yCleanup();
      ov.remove();
      if (!document.querySelector('.modal-overlay.sy-m.open')) document.body.classList.remove('sy-modal-lock');
    }

    ov.querySelector('#sdBtnCancel').addEventListener('click', closeModal);
    var _x = ov.querySelector('#sdBtnX'); if (_x) _x.addEventListener('click', closeModal);
    /* v454: النقرُ الخارجي كان يغلقها ورقمُ السرّ مكتوبٌ فيها — أُزيل. */
    if (window.SyModal) window.SyModal.scan();

    var _switchInFlight = false;
    ov.querySelector('#sdBtnConfirm').addEventListener('click', async function(){
      if (_switchInFlight) return;
      _switchInFlight = true;
      var confirmBtn = ov.querySelector('#sdBtnConfirm');
      confirmBtn.disabled = true;
      try {
        var targetRole = ov.querySelector('input[name="sdRoleSel"]:checked').value;
        var targetDocId = null;
        if (targetRole === 'doctor') {
          var sel = ov.querySelector('#sdDoctorSel');
          if (!sel || !sel.value) {
            ov.querySelector('#sdMsg').textContent = 'اختر طبيباً أولاً.';
            return;
          }
          targetDocId = sel.value;
        }
        if (targetRole === getRole() && (targetRole !== 'doctor' || targetDocId === getDoctorId())) {
          closeModal();
          return;
        }
        var need = requirePin(targetRole, targetDocId);
        if (need) {
          var pin = (ov.querySelector('#sdPinInput').value || '').trim();
          var ver = await verifyPin(pin);
          if (!ver.ok) {
            var pm = ov.querySelector('#sdPinMsg');
            if (ver.reason === 'cooldown') {
              pm.textContent = '⏳ تم تجاوز عدد المحاولات. أعد المحاولة بعد ' + ver.secondsLeft + ' ثانية.';
            } else if (ver.reason === 'no_pin_set') {
              pm.textContent = '⚠ لم يتم تعيين PIN بعد.';
            } else if (ver.reason === 'invalid_format') {
              pm.textContent = 'PIN يجب أن يكون 4-6 أرقام.';
            } else if (ver.reason === 'wrong') {
              pm.textContent = '❌ PIN خاطئ. متبقّي ' + (ver.failsLeft || 0) + ' محاولات.';
            }
            return;
          }
        }
        applyRole(targetRole, targetDocId);
        closeModal();
        window.location.reload();
      } finally {
        _switchInFlight = false;
        if (confirmBtn && document.body.contains(confirmBtn)) confirmBtn.disabled = false;
      }
    });

    updateActive();
    setTimeout(function(){
      var pi = ov.querySelector('#sdPinInput');
      if (pi && pi.offsetParent) { pi.focus(); return; }
      // Phase 6 M (Obs N): fallback focus if PIN row hidden
      var checked = ov.querySelector('input[name="sdRoleSel"]:checked');
      if (checked && checked.offsetParent !== null) { checked.focus(); return; }
      var confirm = ov.querySelector('#sdBtnConfirm');
      if (confirm) confirm.focus();
    }, 80);
  }

  // ── HTML escape (local helper) ────────────────────────────────
  function escapeHtmlLock(s) {
    return String(s == null ? '' : s)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
  }

  // ── Auto-init on every page that has supabase-init ────────────
  // ── Phase 4.1: Device lock detection ─────────────────────────
  // Returns TRUE only if the EMPLOYEE row is deactivated (or fully deleted),
  // triggering banner + action guards across the whole device.
  //
  // Reads from _employeesListCache (preloaded in autoInit).
  // Cache contains is_active=true rows only, so "not found" = deactivated.
  function isDoctorAccountInactive() {
    // ── Phase 7.6 Fix: Owner is never locked by employee logic ──
    // The clinic owner's identity comes from doctors.is_owner=true (Phase 1
    // canonical owner record), NOT from clinic_employees. A device with
    // role='owner' but a stale LS_EMPLOYEE_ID (e.g. from a pre-Phase-5 setup
    // attempt, a wiped clinic_employees row, or a re-onboarded tenant) must
    // never be flagged as inactive — that would lock the actual clinic owner
    // out of their own data.
    // Employees (secretary, doctor-as-employee) still go through Path 1 below.
    if (isOwner()) return false;

    // ── Path 1: Phase 5 employee-locked device ──
    // If a specific employee is locked in, check if that employee is still
    // active. This is the primary path for all post-Phase-5 devices.
    var empId = getEmployeeId();
    if (empId && _employeesListCache) {
      var emp = _employeesListCache.find(function(e){ return e.id === empId; });
      if (!emp) {
        // Employee deactivated (or fully deleted) → device read-only
        return true;
      }
      return false; // active employee → device unlocked
    }

    // ── Path 2: Phase 4.1 legacy doctor-only lock (pre-Phase-5 devices) ──
    // Device locked to role=doctor WITHOUT an employee_id (legacy installs).
    if (!isDoctor()) return false;
    if (!_doctorsListCache) return false; // not loaded yet — assume active
    var did = getDoctorId();
    if (!did) return false;
    return !_doctorsListCache.find(function(d){ return d.id === did; });
  }

  function injectInactiveBanner() {
    // Phase X10.1: defense-in-depth. The "حسابك معطّل" banner is for
    // clinic employees/doctors only — it has no meaning on public pages
    // and would confuse visitors who never logged in. Mirror the guard
    // in injectHeaderButton().
    if (isPublicPage()) return;
    if (document.getElementById('sdInactiveBanner')) return;
    var banner = document.createElement('div');
    banner.id = 'sdInactiveBanner';
    banner.setAttribute('role', 'alert');
    banner.style.cssText =
      'position:sticky;top:0;left:0;right:0;z-index:200;' +
      'background:var(--red-soft);' +   // v377: unified tokens
      'border-bottom:2px solid var(--red-solid,#dc2626);color:var(--red-ink,#991b1b);' +
      'padding:10px 16px;font-family:\'Cairo\',sans-serif;font-size:13px;font-weight:800;' +
      'text-align:center;direction:rtl;white-space:normal;line-height:1.5;';
    banner.innerHTML =
      '⚠ <strong>حسابك معطّل من قِبَل المالك.</strong> ' +
      'يمكنك تصفّح البيانات للقراءة فقط — تسجيل الجلسات والدفعات والمواعيد معطّل. ' +
      'الرجاء التواصل مع المالك لإعادة التفعيل.';

    // Placement: insert into .main (sidebar layout) or at body top (no sidebar).
    // Either way, it should be ABOVE the topbar so it spans the working area
    // without breaking the sidebar's vertical full-height layout.
    var main = document.querySelector('.main');
    if (main && main.firstChild) {
      main.insertBefore(banner, main.firstChild);
    } else if (main) {
      main.appendChild(banner);
    } else if (document.body.firstChild) {
      document.body.insertBefore(banner, document.body.firstChild);
    } else {
      document.body.appendChild(banner);
    }
  }

  function applyInactiveActionGuards() {
    // Disable any element opted-in to inactive-doctor blocking
    var els = document.querySelectorAll('[data-doctor-inactive-block]');
    for (var i = 0; i < els.length; i++) {
      var el = els[i];
      el.setAttribute('disabled', 'disabled');
      el.setAttribute('aria-disabled', 'true');
      el.style.opacity = '0.5';
      el.style.cursor = 'not-allowed';
      el.style.pointerEvents = 'none';
      el.title = 'معطّل — حسابك غير نشط حالياً';
      el.setAttribute('data-doctor-inactive-disabled-by-lock', '1');
    }
  }

  function applyInactiveDoctorUI() {
    if (!isDoctorAccountInactive()) return;
    injectInactiveBanner();
    applyInactiveActionGuards();
    // Re-run guards after dynamic re-renders by listening for the
    // applyRoleGuards call too (patients/labs/etc. call it after render)
    // We also patch refreshHeaderButton to keep the banner visible.
  }

  // ═══════════════════════════════════════════════════════════════
  // Presence heartbeat (Migration 82)
  // ═══════════════════════════════════════════════════════════════
  // Stamps clinic_settings.last_seen_at so the platform admin console
  // can show a truthful "online now / last seen" — last_sign_in_at is
  // frozen under long-lived refresh-token sessions and audit_log only
  // captures mutations (pure browsing leaves no trace).
  //
  // Deliberately minimal (Rule #20 — no websockets, no presence infra):
  //   • Throttled: at most ONE write per tenant per 10 minutes, enforced
  //     via a per-uid localStorage stamp. Parallel tabs may rarely race
  //     into two identical writes — harmless.
  //   • Online only: skipped entirely when navigator.onLine is false.
  //     NEVER queued in the offline outbox (not an outbox table; a stale
  //     replayed heartbeat would lie about presence anyway).
  //   • Fire-and-forget: nothing awaits it; failures only warn. On
  //     failure the stamp is cleared so the next page load retries
  //     (e.g. Migration 82 not applied yet, or a network blip).
  //   • Scope: tenant pages only — called from autoInit AFTER the
  //     isPublicPage() skip and the platform-admin redirect, so it can
  //     never fire for admin.html / auth / landing / book / privacy.
  //   • RLS: the owner ALL policy covers the UPDATE (single-login model
  //     → auth.uid() IS the owner_id for every staff member). A missing
  //     clinic_settings row simply matches 0 rows — silent no-op.
  var HB_THROTTLE_MS = 10 * 60 * 1000; // 10 minutes
  function presenceHeartbeat() {
    try {
      if (typeof navigator !== 'undefined' && navigator.onLine === false) return;
      window.sb.auth.getSession().then(function(res) {
        var u = res && res.data && res.data.session && res.data.session.user;
        if (!u || !u.id) return;
        var key = 'sydent_last_hb_' + u.id;
        var last = 0;
        try { last = parseInt(localStorage.getItem(key) || '0', 10) || 0; } catch(_) {}
        if (Date.now() - last < HB_THROTTLE_MS) return;
        try { localStorage.setItem(key, String(Date.now())); } catch(_) {}
        // M141: عبر touch_presence — تبقى تعمل للحساب المنتهي (القاعدة تمنع تحديث
        // clinic_settings لغير full) فتظل لوحةُ الأدمن تراه متصلاً.
        window.sb.rpc('touch_presence')
          .then(function(r) {
            if (r && r.error) {
              // Column missing (pre-Migration-82) or transient failure —
              // clear the stamp so the next page load retries.
              try { localStorage.removeItem(key); } catch(_) {}
              console.warn('[presenceHeartbeat] skipped:', r.error.message);
            } else if (r && r.data === false) {
              // M199: no clinic_settings row yet (brand-new account — the
              // onboarding seed runs a moment after autoInit). Clear the
              // stamp so the 5-min timer / next page load stamps presence
              // as soon as the row exists, instead of a 10-min blind spot.
              try { localStorage.removeItem(key); } catch(_) {}
            }
          });
      }).catch(function(e) {
        console.warn('[presenceHeartbeat] session read failed:', e && e.message);
      });
    } catch(e) {
      console.warn('[presenceHeartbeat] error:', e && e.message);
    }
  }

  async function autoInit() {
    // Skip on auth & landing pages (pre-auth) AND admin.html (platform page, not tenant).
    //
    // admin.html is the SyDent SaaS platform control panel — it manages
    // trial_requests for clinic owners across all tenants. It does NOT belong
    // to any single clinic (no clinic_doctors / clinic_employees row for the
    // admin user). Running autoInit() here would:
    //   1. Try to load clinic_employees / clinic_doctors for an admin who has
    //      no rows → empty caches → confusing "owner deleted" lock pill
    //   2. Risk injecting the "حسابك معطّل من قِبَل المالك" inactive banner
    //      (designed for clinic employees, not the platform admin)
    //   3. Inject sidebar header buttons / role guards that don't apply to
    //      the platform-level admin role
    // The admin page has its own auth guard (platform_admins check) and
    // runs entirely outside the per-tenant SyDentLock system. See Rule #28 and
    // the SaaS multi-tenant best practice: keep the global/platform layer
    // distinct from the tenant layer.
    // Phase X10.1: use the canonical isPublicPage() helper instead of
    // an inline regex. This guarantees consistency with the matching
    // guards inside injectHeaderButton() and injectInactiveBanner() so
    // all three skip the same set of pages. The helper also handles
    // trailing-slash edge cases and includes /index.html + /pending.html
    // which the old inline regex missed.
    if (isPublicPage()) return;

    // Wait briefly for DOM
    if (document.readyState === 'loading') {
      await new Promise(function(r){ document.addEventListener('DOMContentLoaded', r, { once: true }); });
    }

    // ── Defensive platform-admin redirect ─────────────────────────────
    // Belt-and-suspenders: index.html already redirects admins to admin.html,
    // but if the admin lands directly on any other tenant page (patients,
    // appointments, settings, etc.) via a bookmark, deep link, history, or
    // PWA shortcut, redirect them to admin.html before any tenant-level
    // logic (caches, banners, role guards) tries to render. Without this,
    // the admin would see the misleading "Owner deleted" pill + "account
    // deactivated" banner since they have no clinic_employees row.
    //
    // We use a deliberately-cheap check: only fire the query if there's a
    // session at all. Errors are non-fatal — if the platform_admins query
    // fails, we let the page proceed (graceful degradation; admins are rare).
    // Phase F: switched from doctors.role='admin' to platform_admins table.
    /* DeepCode #1 (v555): ذاكرةُ الأطباء (قراءةٌ بحتة، محفوظةٌ ومكرَّرةُ الاستدعاء بأمان) تُطلَق مع فحص الأدمن لا بعده.
       ensureOwnerEmployee — وقد يكتب — يبقى **بعد** فحص الأدمن كما كان (لا صفَّ مالكٍ لحساب أدمن). */
    var _lockDocsP = loadDoctors().catch(function (e) { console.warn('[SyDentLock] loadDoctors:', e); });
    try {
      var sessRes = await window.sb.auth.getSession();
      var sUser = sessRes && sessRes.data && sessRes.data.session && sessRes.data.session.user;
      if (sUser) {
        var adminCheck = await window.SyDentAuth.isPlatformAdmin(sUser.id);
        if (adminCheck.isAdmin) {
          window.location.replace('admin.html');
          return;
        }
      }
    } catch(_adminCheckErr) {
      // Best-effort. Non-admin users far outnumber admins, so failing
      // this check should never block a tenant user from their dashboard.
      console.warn('[SyDentLock] admin role check skipped:', _adminCheckErr && _adminCheckErr.message);
    }
    // ──────────────────────────────────────────────────────────────────

    // Phase X14.2: self-heal the owner's clinic_employees row before anything
    // reads the employee list. loadDoctors() first so getOwnerPersonName() can
    // resolve the owner's name from clinic_doctors.is_owner. Both are idempotent
    // and cached, so the parallel preload below reuses the doctor cache.
    await _lockDocsP;   /* v555: بدأ مع فحص الأدمن أعلاه */
    await ensureOwnerEmployee();

    // نسيان رقم سرّ المالك: أوّلُ صفحةٍ بعد دخولٍ جديد بكلمة مرور الحساب تعيد الجهاز للمالك (طلبٌ من هذا الجهاز فقط)
    try { if (await completeOwnerRecovery()) return; } catch (e) { console.warn('[SyDentLock] owner recovery:', e); }
    noteLogin().catch(function (e) { console.warn('[audit] login note:', e); });   /* بعد استعادة المالك: تنتقل الصفحةُ فتسجّله التالية */

    // Preload (don't await — fire and forget for speed)
    loadPinHash();
    // Phase 5: preload BOTH caches in parallel; refresh header & apply inactive
    // UI only once BOTH are loaded so isDoctorAccountInactive() has full data.
    // Header is also refreshed as each cache lands so user sees the name asap.
    var empPromise = loadEmployees().then(function(){ refreshHeaderButton(); syncPermsFromList(); watchPerms(); });   /* M228 */
    var docPromise = loadDoctors().then(function(){ refreshHeaderButton(); });
    Promise.all([empPromise, docPromise]).then(function(){
      // Phase 4.1 + 5: now both caches are ready — check inactive status
      // against employee AND doctor, render banner + apply guards if needed
      applyInactiveDoctorUI();
    });
    injectHeaderButton();
    applyRoleGuards();

    // Presence heartbeat — fire-and-forget, throttled (see definition above).
    // Placed AFTER the isPublicPage() skip and the platform-admin redirect,
    // so it only ever runs for a signed-in tenant on a tenant page.
    presenceHeartbeat();
    // Long-lived single-page sessions (e.g. the appointments board left
    // open all day) never re-run autoInit, so re-fire on a timer. The
    // 10-min localStorage throttle inside presenceHeartbeat() still caps
    // actual writes; hidden/background tabs are skipped so an abandoned
    // minimized tab doesn't fake presence. Guarded against double timers.
    if (!window._sydHbTimer) {
      window._sydHbTimer = setInterval(function() {
        try {
          if (document.visibilityState === 'hidden') return;
          presenceHeartbeat();
        } catch(_) {}
      }, 5 * 60 * 1000);
    }

    // Phase 6 M (Obs M): multi-tab sync.
    // The lock identity lives in localStorage. If another tab switches
    // the role (or the Owner disables/changes the clinic PIN) while
    // THIS tab has the lock modal open, the modal's local snapshot of
    // curRole/curDoctorId/curEmployeeId becomes stale — the next click
    // would apply a transition computed from outdated state. Listening
    // for the 'storage' event (fires in OTHER tabs only, never in the
    // tab that wrote) lets us react cleanly.
    //
    // Strategy:
    //   • Identity keys (LS_ROLE, LS_DOCTOR_ID, LS_EMPLOYEE_ID) changed
    //     → close any open lock modal in this tab AND reload, so the
    //       page re-applies guards/banners with the new identity. This
    //       matches the behavior of a fresh tab opening after the switch.
    //   • Failure/cooldown keys (LS_FAIL_COUNT, LS_COOLDOWN) changed
    //     → don't reload; just refresh any open modal's PIN message so
    //       the cooldown countdown reflects reality.
    //   • Anything else (settings, app preferences) → ignored here.
    if (typeof window.addEventListener === 'function' && !window._sydLockStorageWired) {
      window._sydLockStorageWired = true;
      window.addEventListener('storage', function(e){
        if (!e || !e.key) return;
        var identityChanged = (e.key === LS_ROLE || e.key === LS_DOCTOR_ID || e.key === LS_EMPLOYEE_ID);
        var rateLimitChanged = (e.key === LS_FAIL_COUNT || e.key === LS_COOLDOWN);
        if (!identityChanged && !rateLimitChanged) return;
        var openModal = document.getElementById('sdLockModal');
        if (identityChanged) {
          // Close the modal (if any) so a stale snapshot doesn't act.
          // Don't bother with a11y cleanup — the page is about to reload.
          if (openModal) openModal.remove();
          // Tiny defer so the storage write in the other tab has fully
          // landed in our localStorage (avoids racing the reload).
          setTimeout(function(){ window.location.reload(); }, 50);
          return;
        }
        // rateLimitChanged: just nudge the open modal's PIN message if any.
        if (openModal) {
          var pm = openModal.querySelector('#sdPinMsg');
          if (pm) {
            if (isInCooldown()) {
              pm.textContent = '⏳ تم تجاوز عدد المحاولات (من جهاز آخر). أعد المحاولة بعد ' + cooldownSecondsLeft() + ' ثانية.';
            }
          }
        }
      });
    }
  }

  // ═══════════════════════════════════════════════════════════════
  // Phase 5: Audit Logging API
  // ═══════════════════════════════════════════════════════════════
  // Fire-and-forget logger for every important operation in the system.
  // Records WHO (employee_id + snapshot), WHAT (action_type + entity),
  // WHEN (created_at auto), and ON WHOM (patient_id + snapshot).
  //
  // Usage:
  //   window.logAudit('payment.delete', {
  //     entityId: paymentId,
  //     patientId: patient.id,
  //     patientName: patient.name,
  //     description: 'حذف دفعة 5000 ل.س',
  //     oldValue: { amount: 5000, created_at: '...' }
  //   });
  //
  // Designed to be safe & non-blocking:
  //   - Never throws (errors go to console)
  //   - Fire-and-forget (returns immediately; logging happens async)
  //   - Falls back silently if Migration 9.1 not applied
  //   - employee_id may be NULL if device is on a legacy install (no per-employee setup)
  // ═══════════════════════════════════════════════════════════════

  // Valid action_type prefixes (used for validation, not enforcement)
  var VALID_ACTION_PREFIXES = [
    'patient.', 'appointment.', 'appointment_type.', 'session.', 'payment.',
    'lab.', 'lab_payment.', 'doctor.', 'employee.', 'operatory.',
    'expense.', 'expense_category.', 'payout.', 'payment_plan.',
    'settings.', 'lock.', 'report.',
    'prescription.', 'postop_note.', 'adjustment.',
    'implant_log.',
    'perio.',
    'family.',
    'day_closing.',   /* v702: إقفالُ الصندوق وتعديلُه (كشف اليوم) */
    'clinic_settings.',
    /* 26/12/2026 (طلب المالك: «المفروض يسجل اصغر التفاصيل»): الدخولُ والخروج · طلباتُ الحجز · الرسائل · الأوقاتُ المحجوزة */
    'account.', 'booking.', 'message.', 'schedule_block.', 'treatment.', 'inventory.', 'chart.', 'template.'
  ];

  async function logAudit(actionType, opts) {
    if (typeof opts === 'string') opts = { description: opts };   /* نداءٌ بالوصف وحده كان يُسجَّل بلا وصف (تعدد العملات · هدف الإنتاج) */
    opts = opts || {};
    var at = new Date().toISOString();   /* لحظةُ الفعل — تُكتب فقط حين يتأخر وصولُ السطر (بلا اتصال) */
    try {
      // Validate action_type quickly
      if (typeof actionType !== 'string' || !actionType.includes('.')) {
        console.warn('[logAudit] invalid action_type:', actionType);
        return;
      }
      // Soft validation — warn but don't block (in case new prefixes added later)
      var validPrefix = VALID_ACTION_PREFIXES.some(function(p){ return actionType.indexOf(p) === 0; });
      if (!validPrefix) {
        console.warn('[logAudit] unrecognized action prefix:', actionType);
      }

      var user = await window.sbGetUser();
      if (!user) return; // not authenticated — nothing to log

      // Resolve employee snapshot (may be null on legacy devices)
      var emp = await getCurrentEmployee();
      /* جهازٌ لم يُضبط عليه دورٌ هو جهازُ المالك (getRole) — كان السجلُّ يعرضه «—» بلا اسم */
      if (!emp && getRole() === 'owner') {
        emp = ((await loadEmployees()) || []).find(function (e) { return e && e.role === 'owner'; }) || null;
      }

      var row = {
        id: (window.crypto && window.crypto.randomUUID) ? window.crypto.randomUUID() : undefined,   /* إعادةُ الإرسال بالمعرّف نفسه لا تكرّر السطر */
        owner_id: user.id,
        employee_id: emp ? emp.id : null,
        employee_name_snapshot: emp ? emp.name : null,
        employee_role_snapshot: emp ? emp.role : getRole(), // fallback to device role
        action_type: actionType,
        entity_type: opts.entityType || actionType.split('.')[0],
        entity_id: opts.entityId || null,
        patient_id: opts.patientId || null,
        patient_name_snapshot: opts.patientName || null,
        description: opts.description || null,
        old_value: opts.oldValue || null,
        new_value: opts.newValue || null
      };

      if (window.navigator && window.navigator.onLine === false) row.created_at = at;   /* يُطابَر الآن ويُرفع لاحقاً: الوقتُ وقتُ الفعل لا وقتُ الرفع */
      var res = await window.sb.from('audit_log').insert(row);
      if (res.error) {
        /* حُفظ الفعلُ ثم انقطعت الشبكة قبل سطره ⇒ يُطابَر ويُرفع مع أول اتصال بدل أن يضيع */
        if (row.id && (res.status === 0 || /failed to fetch|load failed|networkerror/i.test(res.error.message || '')) && window.SyDentOffline && window.SyDentOffline.queueLog) {
          row.created_at = at;
          if (await window.SyDentOffline.queueLog(row)) return;
        }
        var m = (res.error.message || '') + ' ' + (res.error.code || '');
        // Silently swallow "table does not exist" — Migration 9.1 not run yet
        if (!/audit_log|42P01|PGRST205/i.test(m)) {
          console.warn('[logAudit] insert failed:', res.error);
        }
      }
    } catch (e) {
      console.warn('[logAudit] exception:', e);
    }
  }

  // Expose globally for convenience (every page can call window.logAudit directly)
  window.logAudit = logAudit;

  /* ═══ SyLeave (M309 · 01/01/2027) — حفظٌ متعدد الخطوات جارٍ ⇒ المتصفحُ يسأل قبل ترك الصفحة ═══
     بلاغُ ربا: تركُ الصفحة بعد 3 ثوانٍ من «خرج + إكمال المحدد» قطع السلسلة بنصفها. hold() تعيد دالةَ الإفلات؛ المستمعُ
     يُضاف أثناء الحجز فقط (لا يعطّل الرجوعَ السريع)، والحجزُ يسقط وحده بعد دقيقة فلا تعلق صفحةٌ بخطأ. */
  window.SyLeave = (function () {
    var n = 0;
    function ask(e) { e.preventDefault(); e.returnValue = ''; return ''; }
    return {
      hold: function (ms) {
        var done = false, t = setTimeout(rel, ms || 60000);
        function rel() { if (done) return; done = true; clearTimeout(t); if (--n === 0) window.removeEventListener('beforeunload', ask); }
        if (n++ === 0) window.addEventListener('beforeunload', ask);
        return rel;
      },
      held: function () { return n > 0; }
    };
  })();

  /* ═══ SyApptVisit (M309) — إنهاءُ الموعد بمعاملةٍ واحدة (complete_appt_visit) ═══
     العلاجاتُ المنجزة وفكُّ الباقي و«مكتمل» وختمُ الخروج معاً أو لا شيء. لصفحة المواعيد ولوحة التحكم.
     يعيد { data } أو { error, message, retry } — retry: إعادةُ الضغط آمنة (المنجزُ لا يُكتب ثانيةً والختمُ الأول يبقى).
     نداءُ RPC بلا مهلةٍ في طبقة الشبكة ⇒ مهلتُه هنا كمهلة كتابة الجداول (25 ث). */
  window.SyApptVisit = {
    save: async function (apptId, o) {
      var r = null, t = null;
      try {
        r = await Promise.race([
          window.sb.rpc('complete_appt_visit', { p_appt: apptId, p_sessions: o.sessions || [], p_detach: o.detach || [],
            p_complete: !!o.complete, p_stamp: o.stamp || null, p_unify: !!o.unify }),
          new Promise(function (res) { t = setTimeout(function () { res({ error: { message: 'timeout' } }); }, 25000); })
        ]);
      } catch (e) { r = { error: e }; }
      clearTimeout(t);
      if (r && !r.error && r.data) return { data: r.data };
      var err = (r && r.error) || { message: 'empty' }, m = String(err.message || '');
      console.error('complete_appt_visit:', err);
      if (/visit_session_missing/.test(m)) return { error: err, retry: false, message: '⚠️ تغيّرت علاجات هذا الموعد من مكان آخر — لم يُحفظ شيء، راجعها وأعد المحاولة' };
      if (/visit_appt_/.test(m)) return { error: err, retry: false, message: '⚠️ الموعد حُذف أو تغيّر من مكان آخر — لم يُحفظ شيء' };
      if (window.navigator && window.navigator.onLine === false) return { error: err, retry: true, message: '📴 لا يوجد اتصال — لم يُحفظ شيء، أعد المحاولة عند عودة الإنترنت' };
      if (!err.code) return { error: err, retry: true, message: '⚠️ لم يتأكد الحفظ — تحقّق من الاتصال واضغط مرة ثانية' };   /* انقطع الردّ: قد تكون كُتبت، والإعادةُ آمنة */
      return { error: err, retry: true, message: '⚠️ تعذّر إنهاء الموعد — لم يُحفظ شيء، أعد المحاولة' };
    }
  };

  /* ═══ SyTail (02/01/2027) — ما بعد إنهاء الموعد يُستكمل إن تُركت الصفحة ═══
     العلاجُ والموعدُ بمعاملةٍ واحدة (M309)، وبعدها خطواتٌ بثوانٍ: المخطط · توزيعُ الدفعات · طلبُ المخبر · السجل. SyLeave يسأل قبل الترك،
     لكن سفاري الآيفون لا يدعم السؤال (ولا شيءَ يسأل عند إغلاق التطبيق). فيُكتب سجلٌّ صغير على الجهاز قبل الحفظ (معرّفاتٌ وحدها — لا اسمَ ولا
     مبلغ) ويُمحى حين تتمّ كلُّها؛ وما بقي منه تُكمله صفحةُ المواعيد أو بطاقةُ المريض عند فتحها.
     start(rec) ⇒ { step(k), end() } · resume(uid, pick, fn): fn(rec, step) يقرأ الحالةَ من القاعدة ولا يفترض أن الحفظ تمّ؛ 'keep' ⇒ يبقى السجل.
     القفل (Web Locks): خطواتٌ ما زالت جاريةً بتبويبٍ آخر لا تُكرَّر، ويتحرّر بإغلاق الصفحة. بلا قفلٍ بالمتصفح ⇒ السجلُّ الأقدم من 70 ثانية وحده. */
  window.SyTail = (function () {
    var KEY = 'sydent.visit.tail', TTL = 7 * 864e5, FRESH = 70000, MAX_TRIES = 5, mine = {}, fails = 0;
    function all() {
      try { var a = JSON.parse(window.localStorage.getItem(KEY) || '[]'); return Array.isArray(a) ? a.filter(function (r) { return r && r.id && r.uid && Array.isArray(r.sessions) && Date.now() - r.at < TTL; }) : []; } catch (e) { return []; }
    }
    function put(a) { try { if (a.length) window.localStorage.setItem(KEY, JSON.stringify(a.slice(-20))); else window.localStorage.removeItem(KEY); } catch (e) {} }
    function get(id) { return all().filter(function (r) { return r.id === id; })[0] || null; }
    function drop(id) { put(all().filter(function (r) { return r.id !== id; })); }
    function store(rec) { put(all().filter(function (r) { return r.id !== rec.id; }).concat([rec])); }
    function step(id, k) { var r = get(id); if (r) { r.done = r.done || {}; r.done[k] = 1; store(r); } }
    function locks() { try { var L = window.navigator && window.navigator.locks; return L && typeof L.request === 'function' ? L : null; } catch (e) { return null; } }
    function withLock(id, fn) {
      var L = locks(); if (!L) return Promise.resolve(fn());
      return Promise.resolve(L.request('sydent-tail:' + id, { ifAvailable: true }, function (l) { return l ? fn() : null; }));
    }
    return {
      /* من طبقة الشبكة (onlineWrite): كتابةٌ انقطعت أو ردّ الخادمُ بخطأه ⇒ لا خطوةَ تُعلَّم بعدها ولا سجلَّ يُمحى. المتصفحُ يقطع النداءَ المعلّق
         قبل أن يُخبر الصفحةَ أنها تُغلق، فتكمل السلسلةُ لحظةً كأن شيئاً لم يكن — فالحكمُ للشبكة لا لحدث الإغلاق. */
      lost: function () { fails++; },
      start: function (o) {
        var id = o.sessions.slice().sort().join(','), free = null, over = false, f0 = fails;
        store({ id: id, uid: o.uid, at: Date.now(), kind: o.kind, appt: o.appt || null, patient: o.patient || null, sessions: o.sessions.slice(), prov: o.prov || null, late: !!o.late, labs: !!o.labs, close: o.close || [], done: {}, tries: 0 });
        mine[id] = (mine[id] || 0) + 1;
        try { withLock(id, function () { return over ? null : new Promise(function (r) { free = r; }); }).catch(function () {}); } catch (e) {}
        function rel() { if (over) return; over = true; mine[id]--; if (free) free(); }
        return { step: function (k) { if (fails === f0) step(id, k); }, end: function () { if (!over && fails === f0) drop(id); rel(); }, leave: rel };   /* leave: يبقى السجلُّ (لم يتأكد الحفظ) — الاستكمالُ يقرأ القاعدة */
      },
      resume: async function (uid, pick, fn) {
        var n = 0, list = all().filter(function (r) { return r.uid === uid && (!pick || pick(r)); });
        if (!uid || (window.navigator && window.navigator.onLine === false) || (window.SyDentSub && window.SyDentSub.isReadOnly && window.SyDentSub.isReadOnly())) return 0;
        for (var i = 0; i < list.length; i++) {
          var id = list[i].id;
          if (mine[id] > 0 || (!locks() && Date.now() - list[i].at < FRESH)) continue;
          try {
            await withLock(id, async function () {
              var r = get(id); if (!r) return;
              r.tries = (r.tries || 0) + 1; r.done = r.done || {}; store(r);
              var rel = window.SyLeave ? window.SyLeave.hold() : function () {};
              var f0 = fails;
              try {
                var out = await fn(r, function (k) { if (fails !== f0) throw new Error('write lost'); r.done[k] = 1; step(id, k); });
                if (out) n++;
                /* 'keep': بقيّةٌ لصفحةٍ أخرى · false: لا أثرَ للحفظ بالقاعدة — وقد يكون جوابُ نسخةٍ محفوظة على نتٍ سيّئ، فيُعاد النظرُ مرتين قبل الرمي */
                if (out === true ? fails === f0 : (out !== 'keep' && r.tries >= 3)) drop(id);
              } catch (e) { console.warn('visit tail:', e); if (r.tries >= MAX_TRIES) drop(id); }
              finally { rel(); }
            });
          } catch (e) { console.warn('visit tail lock:', e); }
        }
        return n;
      }
    };
  })();

  /* ═══ ما تغيّر بالضبط (26/12/2026) — «الهاتف: 0933… ← 0944… · الحساسية: لا يوجد ← بنسلين» ═══
     fields: [[المفتاح، الاسم المعروض، دالةُ عرضٍ اختيارية], …]. الفارغُ «—» · القيمةُ الطويلة تُختصر ·
     القائمةُ (أعلام) تُقارن بمحتواها لا بترتيبها. لا تغيير ⇒ ''. */
  function auditShow(v, fmt) {
    if (fmt) { try { v = fmt(v); } catch (e) {} }
    if (Array.isArray(v)) v = v.join('، ');
    v = (v === null || v === undefined || v === '') ? '—' : (v === true ? 'نعم' : v === false ? 'لا' : String(v));
    v = v.replace(/\s+/g, ' ').trim() || '—';
    if (v.length > 60) v = v.slice(0, 57) + '…';
    return '\u2068' + v + '\u2069';   /* عزلُ الاتجاه: رقمٌ أو تاريخٌ أو إنكليزي داخل جملةٍ عربية */
  }
  function auditSame(a, b) {
    var n = function (v) {
      if (Array.isArray(v)) return v.length ? JSON.stringify(v.slice().sort()) : '';
      if (v === null || v === undefined || v === false) return '';
      v = String(v).trim();
      return /^\d{2}:\d{2}:\d{2}$/.test(v) ? v.slice(0, 5) : v;   /* وقتُ القاعدة «10:30:00» = وقتُ الحقل «10:30» */
    };
    return n(a) === n(b);
  }
  function auditDiff(prev, next, fields) {
    if (!prev || !next) return '';
    var out = [];
    (fields || []).forEach(function (f) {
      if (next[f[0]] === undefined || prev[f[0]] === undefined) return;   /* حقلٌ لم يُكتب، أو قديمُه غيرُ محمَّل ⇒ لا يُدّعى أنه تغيّر */
      if (auditSame(prev[f[0]], next[f[0]])) return;
      var a = auditShow(prev[f[0]], f[2]), b = auditShow(next[f[0]], f[2]);
      out.push(f[1] + (a === b ? '' : ': ' + a + ' ← ' + b));
    });
    return out.join(' · ');
  }
  /* الحقولُ نفسها أينما عُدّل المريض (صفحةُ المرضى · بطاقته) */
  var AUDIT_PATIENT = [['name', 'الاسم'], ['phone', 'الهاتف'], ['dob', 'تاريخ الميلاد'], ['gender', 'الجنس'], ['allergies', 'الحساسية'],
    ['medical_flags', 'الأعلام الطبية', function (v) {
      var m = window.medFlagLabels, a = window.allergyFlagLabels;
      return (m && a) ? m(v).concat(a(v)) : (Array.isArray(v) && v.length ? 'محددة (' + v.length + ')' : '');
    }],
    ['medical_flags_other', 'تحذير طبي آخر'], ['status', 'الحالة'], ['payment', 'حالة الدفع'], ['referral_source', 'مصدر المعرفة'], ['notes', 'الملاحظات']];
  var AUDIT_APPT_STATUS = { scheduled: 'غير مؤكد', pending: 'غير مؤكد', confirmed: 'مؤكد', completed: 'مكتمل', cancelled: 'ملغى', no_show: 'عدم حضور', broken: 'عدم حضور' };
  function auditStatus(s) { return Object.prototype.hasOwnProperty.call(AUDIT_APPT_STATUS, s) ? AUDIT_APPT_STATUS[s] : (s || ''); }
  function auditDate(d) { return d ? ((window.SyDT && window.SyDT.numDate(d)) || String(d).slice(0, 10)) : ''; }
  function auditTime(t) {
    var m = /^(\d{1,2}):(\d{2})/.exec(String(t || '')); if (!m) return '';
    var h = parseInt(m[1], 10), p = h >= 12 ? 'PM' : 'AM', h12 = h % 12 || 12;
    return (h12 < 10 ? '0' : '') + h12 + ':' + m[2] + ' ' + p;
  }
  /* «27/12/2026 10:30 AM» معزولةَ الاتجاه — وبلا تاريخٍ «بلا تاريخ» (موعدٌ مخطّط) */
  function auditWhen(d, t) { return d ? '\u2068' + [auditDate(d), auditTime(t)].filter(Boolean).join(' ') + '\u2069' : 'بلا تاريخ'; }
  var AUDIT_APPT = [['date', 'التاريخ', auditDate], ['time', 'الوقت', auditTime], ['status', 'الحالة', auditStatus],
    ['duration', 'المدة (دقيقة)'], ['type', 'العلاج'], ['provider_id', 'الطبيب', function (id) {
      var L = (typeof CLINIC_DOCTORS !== 'undefined') ? CLINIC_DOCTORS : null, d = Array.isArray(L) ? L.find(function (x) { return x && x.id === id; }) : null; return d ? d.name : (id ? 'محدد' : '');
    }], ['operatory_id', 'الكرسي', function (id) {
      var L = (typeof OPERATORIES_ALL !== 'undefined') ? OPERATORIES_ALL : null, o = Array.isArray(L) ? L.find(function (x) { return x && x.id === id; }) : null; return o ? o.name : (id ? 'محدد' : '');
    }], ['asap', 'قائمة الانتظار'], ['notes', 'الملاحظات']];
  /* ختمُ حضورٍ واحد (تأكيد · وصل · دخل · خرج) — من صفحة المواعيد ولوحة التحكم وبطاقة المريض بالصيغة نفسها */
  var AUDIT_STAMP = { confirmed_at: 'تأكيد موعد', arrived_at: 'وصل المريض', seated_at: 'دخل المريض للكرسي', dismissed_at: 'خرج المريض' };
  function auditStamp(a, key, iso, name) {
    if (!a || !AUDIT_STAMP[key]) return;
    return logAudit('appointment.stamp', { entityId: a.id, patientId: a.patient_id || null, patientName: name || a.patient_name || null,
      description: AUDIT_STAMP[key] + (name || a.patient_name ? ': ' + (name || a.patient_name) : '') + ' — موعد ' + auditWhen(a.date, a.time),
      newValue: (function () { var o = {}; o[key] = iso; return o; })() });
  }
  /* طلبُ مخبرٍ تغيّرت حالتُه بخطوةٍ (زرّ الحالة · إنهاء الموعد) — كتصحيح الحالة من نافذته (lab-status.js) */
  function auditLabStatus(o, to, name, how) {
    if (!o || !o.id) return;
    var L = window.LAB_STATUSES || {}, W = { draft: 'مسودة', sent: 'تم التسليم للمخبر', received: 'تم الاستلام من المخبر', checked: 'تم الفحص', delivered: 'تم التركيب', redo: 'إعادة', rejected: 'ملغى' };
    var lbl = function (s) { return (L[s] && L[s].ar) || W[s] || s; };
    logAudit('lab.status', { entityId: o.id, patientId: o.patient_id || null, patientName: name || null,
      description: 'طلب مخبر' + (o.work_type ? ' (' + o.work_type + ')' : '') + (name ? ' للمريض: ' + name : '') + ' — ' + lbl(o.status) + ' ← ' + lbl(to) + (how ? ' — ' + how : ''),
      oldValue: { status: o.status }, newValue: { status: to } });
  }
  /* اسمُ كل نوع نشاط — مصدرٌ واحد لصفحة السجل وتبويب المريض (check-audit-coverage.js يمنع نوعاً بلا اسم) */
  var AUDIT_LABELS = {
    'patient.create': 'إضافة مريض',
    'patient.edit': 'تعديل مريض',
    'patient.delete': 'حذف مريض',
    'patient.import': 'استيراد مرضى',
    'patient.recall': 'استدعاء للمتابعة',
    'patient.recall_undo': 'تراجع عن تسجيل الاستدعاء',
    'patient.file_upload': 'رفع ملف',
    'patient.file_delete': 'حذف ملف',
    'patient.capture': 'طلب التقاط من الجهاز',
    'patient.intake_link': 'رابط استمارة',
    'patient.intake_review': 'مراجعة استمارة',
    'patient.portal_link': 'رابط البوابة',
    'patient.consent_sign': 'توقيع موافقة',
    'patient.consent_void': 'إبطال موافقة',
    'patient.ceph': 'تحليل سيفالومتري',
    'patient.canals': 'أطوال الأقنية',
    'patient.ortho_case': 'ملف التقويم',
    'patient.ortho_visit': 'زيارة تقويم',
    'family.link': 'ربط عائلة',
    'family.unlink': 'فك ربط عائلة',
    'perio.create': 'إضافة فحص لثة',
    'perio.update': 'تعديل فحص لثة',
    'perio.delete': 'حذف فحص لثة',
    'implant_log.create': 'إضافة سجل زرعة',
    'implant_log.update': 'تعديل سجل زرعة',
    'implant_log.delete': 'حذف سجل زرعة',
    'implant_log.remove': 'إزالة زرعة',
    'prescription.create': 'إضافة روشتة',
    'prescription.delete': 'حذف روشتة',
    'postop_note.create': 'إضافة تعليمات',
    'postop_note.delete': 'حذف تعليمات',
    'appointment.create': 'إضافة موعد',
    'appointment.edit': 'تعديل موعد',
    'appointment.delete': 'حذف موعد',
    'appointment.status_change': 'تغيير حالة موعد',
    'appointment.bulk_complete': 'إكمال موعد',
    'appointment.stamp': 'حضور المريض',
    'appointment.portal_request': 'طلب من البوابة',
    'appointment.portal_handled': 'معالجة طلب بوابة',
    'schedule_block.create': 'حجز وقت',
    'schedule_block.edit': 'تعديل وقت محجوز',
    'schedule_block.delete': 'حذف وقت محجوز',
    'booking.confirm': 'تأكيد طلب حجز',
    'booking.reject': 'رفض طلب حجز',
    'message.send': 'رسالة للمريض',
    'message.delete': 'حذف رسالة من المراسلات',
    'message.copy': 'نسخ رابط للمريض',
    'session.create': 'إضافة جلسة',
    'session.edit': 'تعديل جلسة',
    'session.update': 'تعديل جلسة',
    'session.edit_price': 'تعديل سعر جلسة',
    'session.complete': 'إكمال جلسة',
    'session.delete': 'حذف جلسة',
    'adjustment.create': 'إضافة خصم أو تسوية',
    'adjustment.delete': 'حذف خصم أو تسوية',
    'payment.create': 'إضافة دفعة',
    'payment.delete': 'حذف دفعة',
    'payment.edit_splits': 'تعديل توزيع دفعة',
    'payment_plan.create': 'إضافة خطة أقساط',
    'payment_plan.update': 'تعديل خطة أقساط',
    'payment_plan.completed': 'إكمال خطة أقساط',
    'payment_plan.cancelled': 'إلغاء خطة أقساط',
    'lab.create': 'إضافة طلب مخبر',
    'lab.edit': 'تعديل طلب مخبر',
    'lab.delete': 'حذف طلب مخبر',
    'lab.redo': 'إعادة عمل مخبر',
    'lab.stage': 'مرحلة طلب مخبر',
    'lab.status': 'حالة طلب مخبر',
    'lab.lab_create': 'إضافة مخبر',
    'lab.lab_edit': 'تعديل مخبر',
    'lab.lab_delete': 'حذف مخبر',
    'lab_payment.create': 'إضافة دفعة مخبر',
    'lab_payment.delete': 'حذف دفعة مخبر',
    'expense.create': 'إضافة مصروف',
    'expense.edit': 'تعديل مصروف',
    'expense.delete': 'حذف مصروف',
    'expense_category.create': 'إضافة تصنيف مصاريف',
    'expense_category.edit': 'تعديل تصنيف مصاريف',
    'expense_category.delete': 'حذف تصنيف مصاريف',
    'payout.create': 'إضافة دفعة موظف',
    'payout.edit': 'تعديل دفعة موظف',
    'payout.delete': 'حذف دفعة موظف',
    'day_closing.create': 'إقفال الصندوق',
    'day_closing.edit': 'تعديل إقفال الصندوق',
    'doctor.create': 'إضافة طبيب',
    'doctor.edit': 'تعديل طبيب',
    'doctor.update': 'تعديل طبيب',
    'doctor.delete': 'حذف طبيب',
    'employee.create': 'إضافة موظف',
    'employee.edit': 'تعديل موظف',
    'employee.delete': 'حذف موظف',
    'employee.toggle_active': 'تفعيل أو إيقاف موظف',
    'employee.permissions': 'تعديل صلاحيات موظف',
    'employee.work_schedule': 'دوام موظف',
    'employee.leave_add': 'إضافة إجازة',
    'employee.leave_delete': 'حذف إجازة',
    'employee.salary_start': 'بداية راتب موظف',
    'employee.salary_from': 'تاريخ سريان راتب',
    'employee.pay_cycle': 'دورة دفع راتب',
    'employee.deduction_add': 'إضافة خصم على موظف',
    'employee.deduction_edit': 'تعديل خصم على موظف',
    'employee.deduction_delete': 'حذف خصم على موظف',
    'operatory.create': 'إضافة غرفة',
    'operatory.edit': 'تعديل غرفة',
    'operatory.delete': 'حذف غرفة',
    'appointment_type.create': 'إضافة قالب موعد',
    'appointment_type.edit': 'تعديل قالب موعد',
    'appointment_type.delete': 'حذف قالب موعد',
    'settings.update': 'تعديل الإعدادات',
    'settings.change_pin': 'تغيير PIN',
    'settings.archive_audit': 'أرشفة السجل',
    'settings.consent_template': 'نص موافقة',
    'settings.device': 'أجهزة العيادة',
    'settings.backup_restore': 'استرجاع من نسخة احتياطية',
    'clinic_settings.multi_currency': 'تعدد العملات',
    'clinic_settings.facial': 'تجميل الوجه',
    'clinic_settings.production_goal': 'هدف الإنتاج',
    'account.login': 'تسجيل دخول',
    'account.logout': 'تسجيل خروج',
    'lock.role_switch': 'تبديل دور',
    'lock.pin_clear': 'حذف PIN',
    'lock.owner_recovery': 'طلب استعادة المالك',
    'lock.owner_recovered': 'استعادة المالك',
    'report.view_accounting': 'فتح المحاسبة',
    'treatment.create': 'إضافة علاج',
    'treatment.edit': 'تعديل علاج',
    'treatment.delete': 'حذف علاج',
    'treatment.toggle_active': 'تفعيل أو تعطيل علاج',
    'treatment.favorite': 'مفضلة العلاجات',
    'treatment.reorder': 'ترتيب العلاجات',
    'treatment.materials': 'مواد العلاج',
    'treatment.restore': 'استعادة علاجات جاهزة',
    'inventory.item_create': 'إضافة صنف',
    'inventory.item_edit': 'تعديل صنف',
    'inventory.item_delete': 'حذف صنف',
    'inventory.move': 'حركة مخزون',
    'inventory.consume': 'صرف مواد',
    'inventory.batch_finish': 'إنهاء دفعة صنف',
    'inventory.count': 'جرد المخزون',
    'inventory.order_create': 'إنشاء طلبية',
    'inventory.order_receive': 'استلام طلبية',
    'inventory.order_close': 'إغلاق طلبية',
    'inventory.order_expense': 'تسجيل استلام مصروفاً',
    'inventory.supplier_create': 'إضافة مورد',
    'inventory.supplier_edit': 'تعديل مورد',
    'inventory.supplier_delete': 'حذف مورد',
    'chart.mark': 'تسجيل على المخطط',
    'chart.remove': 'إزالة عن المخطط',
    'chart.exam': 'فحص أولي',
    'chart.edent': 'تسجيل درد',
    'chart.watch': 'مراقبة سن',
    'chart.clasps': 'ضمّات جهاز متحرك',
    'chart.dentition': 'نوع الأسنان بالمخطط',
    'template.create': 'إضافة قالب',
    'template.edit': 'تعديل قالب',
    'template.delete': 'حذف قالب',
    'account.password': 'تغيير كلمة المرور',
    'account.email': 'تغيير البريد'
  };
  /* قالبٌ (واتساب · روشتة · مخبر · زرعة…): النوعُ والاسم — سطرٌ واحد لكل عائلات القوالب */
  function auditTemplate(type, kind, name, id) {
    if (!window.logAudit) return;
    var verb = { 'template.create': 'إضافة ', 'template.edit': 'تعديل ', 'template.delete': 'حذف ' }[type] || '';
    try { window.logAudit(type, { entityType: 'template', entityId: id || null, description: verb + kind + ': «' + (name || 'بلا اسم') + '»' }); } catch (e) {}
  }
  window.SyAudit = { LABELS: AUDIT_LABELS, logTemplate: auditTemplate, diff: auditDiff, PATIENT: AUDIT_PATIENT, APPT: AUDIT_APPT, status: auditStatus, when: auditWhen, stamp: auditStamp, labStatus: auditLabStatus };

  /* ═══ الدخولُ والخروج ═══
     الدخول: صفحةُ الدخول تنتقل فور نجاحه فتُقطع أيُّ كتابةٍ منها ⇒ تترك علامةً (بمعرّف الحساب) وأوّلُ صفحةِ عملٍ تسجّلها مرةً واحدة.
     الخروج: يُسجَّل قبل إنهاء الجلسة (بعدها لا صلاحيةَ للكتابة) بمهلةٍ قصيرة لا تعلّقه. */
  var LS_LOGIN_MARK = 'sydent_login_mark', LOGIN_MARK_TTL = 10 * 60 * 1000;
  function auditDevice() {
    var ua = (typeof navigator !== 'undefined' && navigator.userAgent) || '';
    var os = /iPhone/.test(ua) ? 'iPhone' : (/iPad/.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1)) ? 'iPad'
      : /Android/.test(ua) ? 'Android' : /Windows/.test(ua) ? 'Windows' : /Macintosh/.test(ua) ? 'Mac' : /Linux/.test(ua) ? 'Linux' : '';
    var br = /Edg\//.test(ua) ? 'Edge' : /SamsungBrowser/.test(ua) ? 'Samsung Internet' : /Firefox|FxiOS/.test(ua) ? 'Firefox'
      : /Chrome|CriOS/.test(ua) ? 'Chrome' : /Safari/.test(ua) ? 'Safari' : '';
    return [br, os].filter(Boolean).join(' · ');
  }
  function markLogin(uid) {
    try { if (uid) localStorage.setItem(LS_LOGIN_MARK, JSON.stringify({ uid: uid, at: Date.now() })); } catch (e) {}
  }
  async function noteLogin() {
    var m = null;
    try { m = JSON.parse(localStorage.getItem(LS_LOGIN_MARK) || 'null'); } catch (e) {}
    if (!m) return;
    try { localStorage.removeItem(LS_LOGIN_MARK); } catch (e) { return; }   /* أولاً: تبويبان لا يسجّلان الدخولَ نفسه مرتين */
    var age = Date.now() - Number(m.at);
    if (!(age >= 0 && age < LOGIN_MARK_TTL)) return;
    var u = await window.sbGetUser();
    if (!u || u.id !== m.uid) return;
    var dev = auditDevice();
    await logAudit('account.login', { description: 'تسجيل دخول' + (dev ? ' — ' + dev : ''), newValue: { device: dev || null } });
  }
  async function noteLogout() {
    if (typeof navigator !== 'undefined' && navigator.onLine === false) return;   /* بلا اتصال تبقى بالطابور بعد أن سُئل عنه صاحبُه */
    var dev = auditDevice();
    try {
      await Promise.race([
        logAudit('account.logout', { description: 'تسجيل خروج' + (dev ? ' — ' + dev : ''), newValue: { device: dev || null } }),
        new Promise(function (r) { setTimeout(r, 1500); })
      ]);
    } catch (e) {}
  }
  window.SyAudit.markLogin = markLogin;
  window.SyAudit.noteLogin = noteLogin;
  window.SyAudit.noteLogout = noteLogout;

  // ═══════════════════════════════════════════════════════════════
  // Phase 6 M (Obs E): Shared appointment migration-detection helpers
  // ═══════════════════════════════════════════════════════════════
  // Both appointments.html (saveAppt) and patient-profile.html (saveAppt)
  // need to detect "Gap 7 migration not applied" errors and fall back
  // to a legacy-row insert. Pre-Phase-6, both files defined IDENTICAL
  // copies of isPlannedMigrationMissing() and buildLegacyRow(). This
  // helper hoists them to a single source of truth without changing
  // any retry orchestration (those remain page-specific because their
  // surrounding state — editingId, autofill fields, no-show fees —
  // differs).
  //
  // Usage in any page:
  //   if (SyDentAppt.isPlannedMigrationMissing(err)) {
  //     var legacy = SyDentAppt.buildLegacyRow(apptData);
  //     // retry with legacy ...
  //   }
  //
  // Behavior is byte-for-byte equivalent to the previous inline copies.
  function _apptIsPlannedMigrationMissing(err) {
    if (!err) return false;
    var emsg = (err.message || '').toLowerCase();
    var code = err.code || '';
    var isPlannedCol = emsg.indexOf('is_planned') !== -1;
    var notNullDate  = /violates not-null constraint.*"(date|time)"/i.test(err.message || '');
    var schedHasDate = emsg.indexOf('scheduled_has_date') !== -1;
    if (isPlannedCol && (code === '42703' || code === 'PGRST204' || emsg.indexOf('does not exist') !== -1 || emsg.indexOf('schema cache') !== -1)) return true;
    if (notNullDate || schedHasDate) return true;
    return false;
  }

  function _apptBuildLegacyRow(src) {
    var row = Object.assign({}, src);
    delete row.is_planned;
    // Today's date in YYYY-MM-DD — matches the existing toDay() format.
    // Inlined here because supabase-init.js doesn't import page helpers.
    var t = new Date();
    var yyyy = t.getFullYear();
    var mm = String(t.getMonth() + 1).padStart(2, '0');
    var dd = String(t.getDate()).padStart(2, '0');
    var today = yyyy + '-' + mm + '-' + dd;
    if (row.date === null) row.date = today;
    if (row.time === null) row.time = '12:00';
    return row;
  }

  window.SyDentAppt = {
    isPlannedMigrationMissing: _apptIsPlannedMigrationMissing,
    buildLegacyRow: _apptBuildLegacyRow
  };

  // ── Phase 7.6G: Tenant Onboarding State ──────────────────────────────
  // Returns a snapshot of the new owner's onboarding progress. Used by
  // index.html (welcome banner + checklist) and by individual tenant
  // pages (empty states deciding whether to show first-time CTAs).
  //
  // Returns an object:
  //   {
  //     loaded:               boolean,  // false if user not logged in or query failed
  //     dismissed:            boolean,  // banner was hidden by user
  //     clinicNameConfirmed:  boolean,
  //     clinicName:           string|null,
  //     patientsCount:        number,
  //     appointmentsCount:    number,
  //     sessionsCount:        number,
  //     // derived:
  //     itemsDone:            number,   // 0..4
  //     itemsTotal:           4,
  //     allDone:              boolean,
  //     shouldShowBanner:     boolean   // !dismissed && !allDone
  //   }
  //
  // The four checklist items are intentionally computed (not stored) so
  // they reflect reality without any sync bookkeeping. Adding a patient
  // anywhere instantly bumps the count on the next render.
  //
  // Fault-tolerant: returns sensible defaults if any query fails or if
  // Migration 29 hasn't been applied. Callers should check `loaded`.
  async function getOnboardingState() {
    var fallback = {
      loaded: false,
      dismissed: false,
      clinicNameConfirmed: false,
      clinicName: null,
      patientsCount: 0,
      appointmentsCount: 0,
      sessionsCount: 0,
      itemsDone: 0,
      itemsTotal: 4,
      allDone: false,
      shouldShowBanner: false
    };

    try {
      var sessRes = await window.sb.auth.getSession();
      var u = sessRes && sessRes.data && sessRes.data.session && sessRes.data.session.user;
      if (!u) return fallback;

      // Parallel queries — much faster than serial chains. The counts are
      // head:true (no row payload), so the wire cost is essentially zero.
      var ownerId = u.id;
      var p = window.sb.from('clinic_settings')
        .select('clinic_name, onboarding_dismissed_at, clinic_name_confirmed_at')
        .eq('owner_id', ownerId).maybeSingle();
      // Tenant tables (patients/appointments/ledger_sessions) use the legacy
      // column name `doctor_id` for the tenant identity (originally there was
      // only one doctor per tenant — Phase 1 naming). Only platform-aware
      // tables (clinic_settings, clinic_employees, clinic_doctors) use
      // `owner_id`. Phase 7.6G initially used `owner_id` here, which raised
      // 400 (Bad Request) on patients/appointments + 404 (Not Found) on
      // 'sessions' (the real table is `ledger_sessions`). Onboarding state
      // silently defaulted to 0/4 — banner stayed up forever for every tenant.
      var pp = window.sb.from('patients')
        .select('id', { count: 'exact', head: true })
        .eq('doctor_id', ownerId);
      var pa = window.sb.from('appointments')
        .select('id', { count: 'exact', head: true })
        .eq('doctor_id', ownerId);
      var ps = window.sb.from('ledger_sessions')
        .select('id', { count: 'exact', head: true })
        .eq('doctor_id', ownerId);

      var results = await Promise.all([p, pp, pa, ps]);
      var settingsRes = results[0];
      var patientsRes = results[1];
      var apptsRes    = results[2];
      var sessRes2    = results[3];

      // 28-May-2026 fix: if the tenant has no clinic_settings row yet, the
      // welcome prompt ("هل اسم عيادتك … صحيح؟") can't display because
      // st.clinic_name is null. Pre-Phase 7.6G the row was created lazily on
      // first visit to settings.html, but a freshly approved tenant typically
      // lands on index.html first → prompt was silently skipped.
      // Auto-create the row here with the same defaults settings.html uses on
      // first visit (clinic_name seeded from auth.users.user_metadata.full_name).
      // We deliberately do NOT set clinic_name_confirmed_at — the whole point
      // is for the user to confirm or edit the seeded name. The WhatsApp
      // template column has a Postgres DEFAULT so we omit it here.
      // Best-effort: on any failure (race, RLS, missing column) we fall
      // through with the original empty state. Idempotent via the existing
      // owner_id unique constraint on clinic_settings (PK).
      if (settingsRes && !settingsRes.error && !settingsRes.data) {
        try {
          var meta = u.user_metadata || {};
          var seedName = (meta.full_name || meta.name)
            ? ('عيادة ' + (meta.full_name || meta.name))
            : null;
          // Migration 107: العملة المختارة عند التسجيل تصل هنا عبر
          // user_metadata.currency (مررها auth.html في signUp). هذه هي اللحظة
          // الوحيدة التي تُكتب فيها — بعدها لا واجهة تغيير. أي قيمة غير 'USD'
          // (أو غياب المفتاح كلياً في الحسابات القديمة) → 'SYP'.
          var seedCur = (meta.currency === 'USD') ? 'USD' : 'SYP';
          // Migration 114: الفرع والرقم النقابي من نموذج التسجيل. القصّ يطابق
          // قيدَي CHECK بالـDB (40 / 30) فلا يفشل الإدراج ويبقى الصف بلا اسم
          // عيادة. الفراغ → null (لا سلسلة فارغة) كي يبقى «غير محدّد» صادقاً.
          var seedBranch = (typeof meta.syndicate_branch === 'string' && meta.syndicate_branch.trim())
            ? meta.syndicate_branch.trim().slice(0, 40) : null;
          var seedLicense = (typeof meta.syndicate_no === 'string' && meta.syndicate_no.trim())
            ? meta.syndicate_no.trim().slice(0, 30) : null;
          var seedRes = await window.sb.from('clinic_settings').insert({
            owner_id: ownerId,
            clinic_name: seedName,
            currency: seedCur,
            syndicate_branch: seedBranch,
            license_no: seedLicense,
            whatsapp_reminders_enabled: true,
            whatsapp_reminder_hours_before: 24
          }).select('clinic_name, onboarding_dismissed_at, clinic_name_confirmed_at').single();
          try { if (window.SyDentCurrency) window.SyDentCurrency.set(seedCur); } catch (e0) {}
          if (!seedRes.error && seedRes.data) {
            settingsRes = { data: seedRes.data };  // feed the rest of the function
          }
        } catch (seedErr) {
          console.warn('[onboarding] clinic_settings auto-create failed:', seedErr && seedErr.message);
        }
      }

      var st = (settingsRes && settingsRes.data) || {};
      var dismissed           = !!st.onboarding_dismissed_at;
      var clinicNameConfirmed = !!st.clinic_name_confirmed_at;
      var clinicName          = st.clinic_name || null;
      var patientsCount       = (patientsRes && typeof patientsRes.count === 'number') ? patientsRes.count : 0;
      var appointmentsCount   = (apptsRes    && typeof apptsRes.count    === 'number') ? apptsRes.count    : 0;
      var sessionsCount       = (sessRes2    && typeof sessRes2.count    === 'number') ? sessRes2.count    : 0;

      var itemsDone =
        (clinicNameConfirmed ? 1 : 0) +
        (patientsCount     > 0 ? 1 : 0) +
        (appointmentsCount > 0 ? 1 : 0) +
        (sessionsCount     > 0 ? 1 : 0);
      var allDone = itemsDone >= 4;

      return {
        loaded: true,
        dismissed: dismissed,
        clinicNameConfirmed: clinicNameConfirmed,
        clinicName: clinicName,
        patientsCount: patientsCount,
        appointmentsCount: appointmentsCount,
        sessionsCount: sessionsCount,
        itemsDone: itemsDone,
        itemsTotal: 4,
        allDone: allDone,
        shouldShowBanner: !dismissed && !allDone
      };
    } catch (e) {
      console.warn('[onboarding] getOnboardingState failed:', e && e.message);
      return fallback;
    }
  }

  // Mark the welcome banner as dismissed. Best-effort: silently no-ops
  // if Migration 29 isn't applied yet.
  async function dismissOnboardingBanner() {
    try {
      var sessRes = await window.sb.auth.getSession();
      var u = sessRes && sessRes.data && sessRes.data.session && sessRes.data.session.user;
      if (!u) return false;
      var res = await window.sb.from('clinic_settings')
        .update({ onboarding_dismissed_at: new Date().toISOString() })
        .eq('owner_id', u.id);
      return !res.error;
    } catch (e) {
      console.warn('[onboarding] dismiss failed:', e && e.message);
      return false;
    }
  }

  // Mark the clinic_name as confirmed by the user. Called either after
  // they tap "نعم احتفظ" on the inline prompt, or after they edit and
  // save the name in settings.html. Idempotent.
  async function confirmClinicName(newName) {
    try {
      var sessRes = await window.sb.auth.getSession();
      var u = sessRes && sessRes.data && sessRes.data.session && sessRes.data.session.user;
      if (!u) return false;
      var payload = { clinic_name_confirmed_at: new Date().toISOString() };
      if (typeof newName === 'string' && newName.trim()) {
        payload.clinic_name = newName.trim();
      }
      var res = await window.sb.from('clinic_settings')
        .update(payload)
        .eq('owner_id', u.id);
      if (!res.error && window.logAudit) window.logAudit('settings.update', { entityType: 'settings', description: payload.clinic_name ? 'اسم العيادة: ' + payload.clinic_name : 'تأكيد اسم العيادة كما هو', newValue: { clinic_name: payload.clinic_name || null } });
      return !res.error;
    } catch (e) {
      console.warn('[onboarding] confirmClinicName failed:', e && e.message);
      return false;
    }
  }

  window.SyDentOnboarding = {
    getState:            getOnboardingState,
    dismissBanner:       dismissOnboardingBanner,
    confirmClinicName:   confirmClinicName
  };


  // ───────────────────────────────────────────────────────────────
  // Password Visibility Toggle (👁 / 🙈)
  // ───────────────────────────────────────────────────────────────
  // Industry pattern: Microsoft Edge + Stripe + GitHub.
  //   • Auto-hide on blur (Edge pattern) — prevents accidental leak
  //   • aria-pressed + dynamic aria-label (WCAG 4.1.2)
  //   • Keyboard support (Enter / Space)
  //   • Caret + value preservation across type swap
  //   • RTL-safe positioning via inset-inline-end (logical property)
  //   • Idempotent: re-calling attach() on the same input is a no-op
  //
  // Used by: auth.html (loginPass, regPass),
  //          settings.html (fPassNew, fPassConfirm, fDeletePass),
  //          employees.html (ePin, ePinConfirm, oNewPin, oNewPinConfirm)
  function attachPwdToggle(inputId) {
    try {
      var input = document.getElementById(inputId);
      if (!input) return false;
      if (input.getAttribute('data-pwd-wired') === '1') return true; // idempotent
      if (input.type !== 'password') return false; // safety guard

      // Wrap the input in .pwd-wrap (if not already wrapped)
      var parent = input.parentNode;
      if (!parent) return false;
      var wrap;
      if (parent.classList && parent.classList.contains('pwd-wrap')) {
        wrap = parent;
      } else {
        wrap = document.createElement('span');
        wrap.className = 'pwd-wrap';
        parent.insertBefore(wrap, input);
        wrap.appendChild(input);
      }

      // Heroicons-style inline SVGs (outline, 20×20, currentColor).
      // Using SVG instead of 👁/🙈 emojis because the see-no-evil monkey
      // emoji renders at native (huge) size on some Windows font fallbacks,
      // breaking the button layout. SVGs scale perfectly across all OSes.
      var SVG_EYE      = '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="M2.036 12.322a1.012 1.012 0 010-.639C3.423 7.51 7.36 4.5 12 4.5c4.638 0 8.573 3.007 9.963 7.178.07.21.07.439 0 .639C20.577 16.49 16.64 19.5 12 19.5c-4.638 0-8.573-3.007-9.963-7.178z"/><circle cx="12" cy="12" r="3"/></svg>';
      var SVG_EYE_OFF  = '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="M3.98 8.223A10.477 10.477 0 001.934 12C3.226 16.338 7.244 19.5 12 19.5c.993 0 1.953-.138 2.863-.395M6.228 6.228A10.45 10.45 0 0112 4.5c4.756 0 8.773 3.162 10.065 7.498a10.523 10.523 0 01-4.293 5.774M6.228 6.228L3 3m3.228 3.228l3.65 3.65m7.894 7.894L21 21m-3.228-3.228l-3.65-3.65m0 0a3 3 0 10-4.243-4.243m4.243 4.243L9.88 9.88"/></svg>';

      // Build the toggle button
      var btn = document.createElement('button');
      btn.type = 'button';                       // never submits the form
      btn.className = 'pwd-toggle';
      btn.tabIndex = 0;
      btn.setAttribute('aria-pressed', 'false');
      btn.setAttribute('aria-label', 'إظهار كلمة السر');
      btn.setAttribute('aria-controls', inputId);
      btn.innerHTML = SVG_EYE;
      wrap.appendChild(btn);

      function setRevealed(reveal) {
        // Preserve caret position across the type swap
        var pos = null, end = null;
        try { pos = input.selectionStart; end = input.selectionEnd; } catch(_) {}
        input.type = reveal ? 'text' : 'password';
        btn.innerHTML = reveal ? SVG_EYE_OFF : SVG_EYE;
        btn.setAttribute('aria-pressed', reveal ? 'true' : 'false');
        btn.setAttribute('aria-label', reveal ? 'إخفاء كلمة السر' : 'إظهار كلمة السر');
        // Restore caret (some browsers reset it on type change)
        if (pos !== null) {
          try { input.setSelectionRange(pos, end); } catch(_) {}
        }
      }

      function toggle(e) {
        if (e) { e.preventDefault(); e.stopPropagation(); }
        setRevealed(input.type === 'password');
        // Keep focus on the input so typing continues naturally
        try { input.focus(); } catch(_) {}
      }

      btn.addEventListener('click', toggle);

      // Note: native <button> already handles Enter (keydown) and Space (keyup)
      // by firing a click event, so no extra keydown handler is needed.

      // Auto-hide on blur (Microsoft Edge security pattern).
      // Use focusout on the wrap so moving focus between input and button
      // does NOT count as leaving the field.
      wrap.addEventListener('focusout', function(e){
        var next = e.relatedTarget;
        if (next && (next === input || next === btn || wrap.contains(next))) return;
        if (input.type === 'text') setRevealed(false);
      });

      input.setAttribute('data-pwd-wired', '1');
      return true;
    } catch (err) {
      console.warn('[pwd] attach failed for', inputId, err && err.message);
      return false;
    }
  }

  function attachAllPwdToggles(ids) {
    if (!ids || !ids.length) return;
    for (var i = 0; i < ids.length; i++) {
      attachPwdToggle(ids[i]);
    }
  }

  /* ═══════════════════════════════════════════════════════════════════
     SyDentAiGuard — حارس أرقام حتميّ لمخرجات الذكاء الاصطناعي
     ═══════════════════════════════════════════════════════════════════
     الدرس الذي وُلد منه (سرد churn، اختبار حيّ 3 آب 2026): الحمولة قالت
     «15 موعداً» والسرد كتب «16» — انزياحٌ بخانة واحدة لا يُرى بالعين.
     كل ميزات الأرقام تُبنى حمولتها من دوال العرض نفسها فيستحيل أن تكذب،
     لكن **المخرج لم يكن يُفحص**، وقاعدة النسخ الحرفيّ بالبرومبت هي أشدّ
     ما يمكن كتابته وقد انزاحت رغمها. فالبرومبت ليس ضماناً؛ الضمان
     الوحيد فحصٌ حتميّ بلا AI بالحلقة.

     المبدأ: كل رقم يظهر بالمخرج يجب أن يكون موجوداً حرفياً بالحمولة —
     بلا قائمة بيضاء، لأن كل رقم مشتقّ ممنوع أصلاً بالبرومبتات.
     أي رقم لا يطابق ⇒ سطر تحذير يسمّيه. ولا يُحجب النصّ: قد يكون باقيه
     صحيحاً، والمقصود أن يصير الفشل مسموعاً بدل صامت.

     حدٌّ معروف ومقبول عمداً: العدد المكتوب لفظاً («يومين» · «ثلاثة»)
     يتجاوز هذا الحارس بنيوياً — البرومبتات تمنع الكتابة بالحروف، ولم
     يُبنَ كاشفٌ لفظيّ لأن هذه كلمات شائعة تُنتج إنذارات كاذبة، وتآكل
     مصداقية التحذير أخطر من عددٍ لفظيٍّ نادر: قيمة التحذير كلها في أن
     ظهوره يعني شيئاً.

     🔒 دوال نقيّة — صفر شبكة وصفر تخزين وصفر DOM.
     ═══════════════════════════════════════════════════════════════════ */
  (function () {
    'use strict';

    /* هندية ← لاتينية · فاصلة الآلاف (لاتينية وعربية) تُزال · الفاصلة
       العشرية العربية تصير نقطة. */
    function normDigits(s) {
      return String(s == null ? '' : s)
        .replace(/[\u0660-\u0669]/g, function (d) { return String(d.charCodeAt(0) - 0x0660); })
        .replace(/[\u06F0-\u06F9]/g, function (d) { return String(d.charCodeAt(0) - 0x06F0); })
        .replace(/(\d)[,\u066C](?=\d{3}\b)/g, '$1')
        .replace(/\u066B/g, '.');
    }

    /* مجموعة الأرقام الظاهرة بنصّ، مُقنَّنة (04 ⇒ 4 · 15.0 ⇒ 15). */
    function numSet(s) {
      var out = {}, m, re = /\d+(?:\.\d+)?/g, t = normDigits(s);
      while ((m = re.exec(t))) {
        var n = Number(m[0]);
        if (isFinite(n)) out[String(n)] = true;
      }
      return out;
    }

    /* أرقام المخرج غير الموجودة بالحمولة — بترتيب ظهورها وبلا تكرار.
       يُبلَّغ عن الرقم بصيغته كما ظهر بالمخرج لا مقنَّنة، وإلا بحث
       القارئ عن «999» في نصّ يكتب «٩٩٩». */
    function unknownNums(outText, factsText) {
      var allowed = numSet(factsText);
      var seen = {}, bad = [];
      var D = '0-9\\u0660-\\u0669\\u06F0-\\u06F9';
      var re = new RegExp('[' + D + '][' + D + ',\\u066C.\\u066B]*', 'g');
      var m, src = String(outText == null ? '' : outText);
      while ((m = re.exec(src))) {
        // نقطة نهاية الجملة أو فاصلتها ليست جزءاً من الرقم.
        var raw = String(m[0]).replace(/[.,\u066B\u066C]+$/, '');
        var n = Number(normDigits(raw));
        if (!isFinite(n)) continue;            // صيغة ملتبسة ⇒ لا تُبلَّغ زوراً
        var k = String(n);
        if (allowed[k] || seen[k]) continue;
        seen[k] = true;
        bad.push(raw);
      }
      return bad;
    }

    /* نصّ التحذير الموحَّد — صياغة واحدة لكل السطوح بلا مرايا. */
    function warnText(bad) {
      if (!bad || !bad.length) return '';
      return '⚠️ ' + (bad.length === 1 ? 'رقم لا يطابق المؤشّرات' : 'أرقام لا تطابق المؤشّرات') +
             ': ' + bad.join(' · ') + ' — تحقّق منها قبل الاعتماد على النصّ.';
    }

    /* الاستعمال المعتاد بسطر واحد: نصّ التحذير أو '' . */
    function check(outText, factsText) {
      if (!outText || !factsText) return '';
      return warnText(unknownNums(outText, factsText));
    }

    window.SyDentAiGuard = {
      normDigits:  normDigits,
      numSet:      numSet,
      unknownNums: unknownNums,
      warnText:    warnText,
      check:       check
    };
  })();

  /* ═══ SyDentXlsx — مصدر واحد لتصدير جداول إكسل عبر كل الأسطح ═══════════
     نشأ محلياً بـpatients.html ثم تكرّر بـaudit-log.html، وكان رح يتكرّر
     ثلاث مرات أخرى بطبقة الأدمن — فرُقّي هنا (سابقة SyDentAiGuard). مرآةٌ
     تُحذف خير من مرآة تُحرَس: انحراف مسار الـvendor أو رقم النسخة بملف دون
     آخر لا يرمي خطأً، بل يُسقط تلك الصفحة **بصمت** على الاحتياط النصّي.

     المكتبة مستضافة ذاتياً (لا CDN) وتُحمَّل كسولاً عند أول نقرة تصدير
     فقط — 881KB لا تُدفع أبداً بتحميل الصفحة.

     الاحتياط TSV لا CSV عمداً: درس هامبورغ الحيّ (ويندوز ألماني + WPS)
     أثبت أن اللغة تُقسّم على «؛» لا على الفاصلة، وأن التوجيه sep=, يُتجاهل
     بصمت. الجدولة بلا التباس لغوي بأي نظام. */
  (function () {

    var libP = null;
    function load() {
      if (window.XLSX) return Promise.resolve(window.XLSX);
      if (libP) return libP;
      libP = new Promise(function (res, rej) {
        var s = document.createElement('script');
        s.src = '/vendor/xlsx-0.18.5.full.min.js';
        s.onload  = function () { window.XLSX ? res(window.XLSX) : rej(new Error('XLSX missing after load')); };
        s.onerror = function () { libP = null; rej(new Error('xlsx load failed')); };
        document.head.appendChild(s);
      });
      return libP;
    }

    /* تاريخ حتمي لاتيني بالتوقيت المحلي: الفرز النصّي = الفرز الزمني.
       (toLocaleString('ar*') يُخرج أرقاماً هندية — نصٌّ بإكسل لا ينفرز
       ولا يُفلتر بعمود تاريخ، أي أن أهمّ ما يُفعل بجدول مُصدَّر يتعذّر.) */
    function pad2(n) { return (n < 10 ? '0' : '') + n; }
    function stamp(iso) {
      if (!iso) return '';
      var d = (iso instanceof Date) ? iso : new Date(iso);
      if (isNaN(d.getTime())) return '';
      return d.getFullYear() + '-' + pad2(d.getMonth() + 1) + '-' + pad2(d.getDate()) +
             ' ' + pad2(d.getHours()) + ':' + pad2(d.getMinutes());
    }
    function ymd(iso) {
      var s = stamp(iso || new Date());
      return s ? s.slice(0, 10) : '';
    }
    function today() { return ymd(new Date()); }

    function download(blob, filename) {
      var url = URL.createObjectURL(blob);
      var a = document.createElement('a');
      a.href = url;
      a.download = filename;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      setTimeout(function () { URL.revokeObjectURL(url); }, 1500);
    }

    /* خلية TSV: الجدولة والأسطر تُستبدل بفراغ — لا مهرب لها بصيغة
       مفصولة بالجدولة، وإتلاف عمود واحد أهون من إتلاف الصف كله. */
    function tsvCell(v) {
      if (v === null || v === undefined) return '';
      return String(v).replace(/[\t\r\n]+/g, ' ');
    }

    /* البناء المشترك: كل مستهلك يمرّر عناوين وصفوفاً فقط، فيستحيل أن
       ينحرف سطحٌ عن آخر بالاتجاه أو التسمية أو صيغة الاحتياط.
       يرجّع 'xlsx' أو 'tsv' ليعرف المستدعي أي مسار جرى فعلاً. */
    /* v546: opts.sheets = [{ name, headers, rows, cols }] ⇒ مصنّفٌ بعدّة أوراق (المحاسبة)؛ بدونها ورقةٌ واحدة كما كانت. */
    function sheetName(n, used) {
      /* حدّ إكسل لاسم الورقة 31 محرفاً، والمحارف \ / ? * [ ] : ممنوعة، والاسمُ لا يتكرّر */
      var b = String(n || 'البيانات').replace(/[\\\/?*\[\]:]/g, '-').slice(0, 31) || 'ورقة', nm = b, k = 2;
      while (used[nm]) { nm = b.slice(0, 26) + ' (' + k + ')'; k++; }
      used[nm] = 1;
      return nm;
    }
    async function save(opts) {
      opts = opts || {};
      var base = opts.filename || ('sydent-' + today());
      var list = (Array.isArray(opts.sheets) && opts.sheets.length) ? opts.sheets
               : [{ name: opts.sheetName || 'البيانات', headers: opts.headers || [], rows: opts.rows || [], cols: opts.cols }];
      var aoas = list.map(function (sh) { var h = sh.headers || [], r = sh.rows || []; return h.length ? [h].concat(r) : r.slice(); });
      try {
        var X  = await load();
        var wb = X.utils.book_new(), used = {};
        list.forEach(function (sh, i) {
          var ws = X.utils.aoa_to_sheet(aoas[i]);
          if (sh.cols) ws['!cols'] = sh.cols;
          X.utils.book_append_sheet(wb, ws, sheetName(sh.name, used));
        });
        wb.Workbook = { Views: [{ RTL: true }] };
        X.writeFile(wb, base + '.xlsx');
        return 'xlsx';
      } catch (e) {
        if (window.console) console.warn('[SyDentXlsx] سقوط على الاحتياط النصّي:', e);
      }
      /* الاحتياطُ النصّي لعدّة أوراق: متتاليةٌ بملفٍّ واحد، كلٌّ بسطر عنوانٍ وسطرٍ فارغ قبله */
      var aoa = list.length === 1 ? aoas[0]
              : [].concat.apply([], aoas.map(function (x, i) { return (i ? [[]] : []).concat([['— ' + (list[i].name || '') + ' —']], x); }));
      /* الامتداد .tsv لا .csv: إكسل يفكّ الـcsv بفاصل اللغة (فاصلة أو
         فاصلة منقوطة) ولا ينشقّ على الجدولة أبداً — فالصفّ كلّه ينزل
         بخانة واحدة، ودرسُ هامبورغ يُهدَم من طرف الاسم بعد أن
         صين من طرف المحتوى. */
      var text = aoa.map(function (r) { return (r || []).map(tsvCell).join('\t'); }).join('\r\n');
      download(new Blob(['\uFEFF' + text], { type: 'text/tab-separated-values;charset=utf-8;' }),
               base + '.tsv');
      return 'tsv';
    }

    window.SyDentXlsx = {
      load:  load,
      save:  save,
      stamp: stamp,
      ymd:   ymd,
      today: today
    };
  })();

  window.SyDentPwd = {
    attach:    attachPwdToggle,
    attachAll: attachAllPwdToggles
  };


  // ── Public API ────────────────────────────────────────────────
  window.SyDentLock = {
    // state
    getRole: getRole,
    getDoctorId: getDoctorId,
    getEffectiveDoctorId: getEffectiveDoctorId,
    isOwner: isOwner,
    isDoctor: isDoctor,
    isSecretary: isSecretary,
    isDoctorAccountInactive: isDoctorAccountInactive,
    // Phase 5: per-employee identity
    getEmployeeId: getEmployeeId,
    loadEmployees: loadEmployees,
    loadDoctors: loadDoctors,
    invalidateEmployeesCache: invalidateEmployeesCache,
    ensureOwnerEmployee: ensureOwnerEmployee,
    getCurrentEmployee: getCurrentEmployee,
    getOwnerPersonName: getOwnerPersonName,   /* اسمُ المالك من بطاقته (كاشٌ متزامن · null قبل التحميل) — SyClinicMsg */
    // pin
    hashPin: hashPin,
    verifyPin: verifyPin,
    verifyEmployeePin: verifyEmployeePin,
    loadPinHash: loadPinHash,
    savePinHash: savePinHash,
    invalidatePinCache: invalidatePinCache,
    isPinSet: isPinSet,
    // hierarchy
    requirePin: requirePin,
    // rate limit
    isInCooldown: isInCooldown,
    cooldownSecondsLeft: cooldownSecondsLeft,
    resetFails: resetFails,
    // role transition
    applyRole: applyRole,
    // UI
    injectHeaderButton: injectHeaderButton,
    refreshHeaderButton: refreshHeaderButton,
    openSwitchModal: openSwitchModal,
    applyRoleGuards: applyRoleGuards,
    applyInactiveDoctorUI: applyInactiveDoctorUI,
    applyInactiveActionGuards: applyInactiveActionGuards,
    guardPage: guardPage,
    showBlockedScreen: showBlockedScreen,
    // M228: per-employee permissions
    PERM_KEYS: PERM_KEYS.slice(),
    can: can,
    isAccountant: isAccountant,
    roleLabelNow: roleLabelNow,
    permOverride: permOverride,
    getPermOverrides: getPermOverrides,
    applyPermsToNav: applyPermsToNav,
    cleanPerms: cleanPerms,
    // Phase 5: audit log
    logAudit: logAudit,
    // constants (for UI consumers)
    ROLE_LABELS: ROLE_LABELS,
    ROLE_ICONS: ROLE_ICONS
  };

  // M228: a page closed for this employee stops before any page script starts
  enforcePagePermEarly();
  // Fire-and-forget init (safe even if some pages don't want the button — guardPage runs first)
  autoInit();
})();

// ═══════════════════════════════════════════════════════════════════════════
// Phase 6 K2.1 — SyDentColorPicker (shared color picker component)
// ═══════════════════════════════════════════════════════════════════════════
// A cross-platform color picker that replaces <input type="color">. The native
// HTML5 picker varies wildly by OS (tiny RGB-only on Windows Chrome/Brave vs.
// the gorgeous Grid/Spectrum/Sliders panel on iOS Safari). This component
// emulates the iOS panel everywhere — same tabs, same look, same behavior.
//
// Public API:
//   window.SyDentColorPicker.open(currentHex, callback)
//     • currentHex: '#RRGGBB' (sanitized; falls back to var(--green) on bad input)
//     • callback(newHex):    called with the confirmed color, or NOT called if
//                            the user cancels
//   window.SyDentColorPicker.injectDOM()  // idempotent; called automatically
//
// The picker DOM is injected once per page on first .open() call (lazy).
// Self-contained: CSS-in-JS, no external dependencies, no separate file.
// ═══════════════════════════════════════════════════════════════════════════
(function() {
  'use strict';

  // ── Sanitization helpers ────────────────────────────────────────────────
  function sanitizeHex(h) {
    // Only accept strings — numbers/objects/etc. fall back to default. This
    // protects against accidental sanitizeHex(123) returning '#112233' due to
    // the short-form expansion path.
    if (typeof h !== 'string') return '#0284c7';
    if (!h) return '#0284c7';
    var s = h.trim();
    if (s.charAt(0) !== '#') s = '#' + s;
    if (/^#[0-9A-Fa-f]{3}$/.test(s)) {
      // Expand short form #abc → #aabbcc
      s = '#' + s[1] + s[1] + s[2] + s[2] + s[3] + s[3];
    }
    return /^#[0-9A-Fa-f]{6}$/.test(s) ? s.toLowerCase() : '#0284c7';
  }
  function hexToRgb(hex) {
    var h = sanitizeHex(hex).slice(1);
    return {
      r: parseInt(h.substr(0, 2), 16),
      g: parseInt(h.substr(2, 2), 16),
      b: parseInt(h.substr(4, 2), 16)
    };
  }
  function rgbToHex(r, g, b) {
    function c(v) {
      v = Math.max(0, Math.min(255, Math.round(v)));
      var s = v.toString(16);
      return s.length === 1 ? '0' + s : s;
    }
    return '#' + c(r) + c(g) + c(b);
  }
  // HSV ↔ RGB (used by Spectrum tab)
  function hsvToRgb(h, s, v) {
    h = ((h % 360) + 360) % 360;
    s = Math.max(0, Math.min(1, s));
    v = Math.max(0, Math.min(1, v));
    var c = v * s;
    var hp = h / 60;
    var x = c * (1 - Math.abs(hp % 2 - 1));
    var r1 = 0, g1 = 0, b1 = 0;
    if (hp < 1) { r1 = c; g1 = x; }
    else if (hp < 2) { r1 = x; g1 = c; }
    else if (hp < 3) { g1 = c; b1 = x; }
    else if (hp < 4) { g1 = x; b1 = c; }
    else if (hp < 5) { r1 = x; b1 = c; }
    else { r1 = c; b1 = x; }
    var m = v - c;
    return { r: (r1 + m) * 255, g: (g1 + m) * 255, b: (b1 + m) * 255 };
  }
  function rgbToHsv(r, g, b) {
    r /= 255; g /= 255; b /= 255;
    var max = Math.max(r, g, b), min = Math.min(r, g, b);
    var d = max - min;
    var h = 0;
    if (d !== 0) {
      if (max === r) h = ((g - b) / d) % 6;
      else if (max === g) h = (b - r) / d + 2;
      else h = (r - g) / d + 4;
      h *= 60;
      if (h < 0) h += 360;
    }
    return { h: h, s: max === 0 ? 0 : d / max, v: max };
  }

  // ── State (per-open invocation) ─────────────────────────────────────────
  var _isInjected = false;
  var _currentHex = '#0284c7';
  var _onConfirm = null;
  var _activeTab = 'grid'; // 'grid' | 'spectrum' | 'sliders'
  var _spectrumState = { h: 150, s: 0.8, v: 0.9 }; // synced from hex on open

  // ── Grid palette: 11 rows × 11 cols = 121 swatches ──────────────────────
  // Row 0 = grayscale ramp. Rows 1-10 = (hue, saturation/lightness) ramp.
  function buildGridSwatches() {
    var out = [];
    // Grayscale row
    for (var i = 0; i < 11; i++) {
      var v = 255 - Math.round(i * 25.5);
      out.push(rgbToHex(v, v, v));
    }
    // Color rows: hue varies by column, saturation/lightness varies by row
    var hues = [0, 20, 40, 60, 100, 160, 200, 240, 280, 320, 350];
    var levels = [
      { s: 0.85, v: 0.30 },
      { s: 0.85, v: 0.45 },
      { s: 0.90, v: 0.60 },
      { s: 0.95, v: 0.75 },
      { s: 1.00, v: 0.95 }, // most saturated bright
      { s: 0.70, v: 1.00 },
      { s: 0.50, v: 1.00 },
      { s: 0.35, v: 1.00 },
      { s: 0.22, v: 1.00 },
      { s: 0.12, v: 1.00 }
    ];
    for (var r = 0; r < levels.length; r++) {
      for (var c = 0; c < hues.length; c++) {
        var rgb = hsvToRgb(hues[c], levels[r].s, levels[r].v);
        out.push(rgbToHex(rgb.r, rgb.g, rgb.b));
      }
    }
    return out;
  }
  var _gridSwatches = null; // lazy

  // ── DOM injection (once per page) ───────────────────────────────────────
  function injectDOM() {
    if (_isInjected) return;
    _isInjected = true;

    // Inject CSS
    var style = document.createElement('style');
    style.id = 'sydent-color-picker-styles';
    style.textContent = [
      '#sydentCpOverlay{position:fixed;inset:0;background:rgba(0,0,0,0.65);',
      '  display:none;align-items:flex-end;justify-content:center;z-index:10050;',
      '  -webkit-tap-highlight-color:transparent;}',
      '#sydentCpOverlay.open{display:flex;}',
      '#sydentCpOverlay .cp-sheet{background:var(--bg2,#0f1f35);',
      '  border:1px solid var(--border,#1e3556);border-radius:18px 18px 0 0;',
      '  width:100%;max-width:520px;max-height:88vh;overflow-y:auto;',
      '  padding:16px 18px 22px;direction:rtl;font-family:"Cairo",sans-serif;',
      '  color:var(--text,#e7eef9);box-shadow:0 -8px 32px rgba(0,0,0,0.5);}',
      '@media(min-width:640px){#sydentCpOverlay{align-items:center;}',
      '  #sydentCpOverlay .cp-sheet{border-radius:18px;margin:auto;}}',
      '#sydentCpOverlay .cp-header{display:flex;align-items:center;',
      '  justify-content:space-between;margin-bottom:14px;}',
      '#sydentCpOverlay .cp-title{font-weight:800;font-size:16px;}',
      '#sydentCpOverlay .cp-close{width:32px;height:32px;border-radius:50%;',
      '  background:rgba(255,255,255,0.08);border:none;color:var(--text);',
      '  font-size:18px;cursor:pointer;display:flex;align-items:center;',
      '  justify-content:center;line-height:1;}',
      '#sydentCpOverlay .cp-close:hover{background:rgba(255,255,255,0.14);}',
      '#sydentCpOverlay .cp-tabs{display:flex;background:rgba(255,255,255,0.04);',
      '  border-radius:10px;padding:3px;margin-bottom:14px;}',
      '#sydentCpOverlay .cp-tab{flex:1;padding:8px 12px;text-align:center;',
      '  font-size:13px;font-weight:700;cursor:pointer;border-radius:8px;',
      '  color:var(--text2,#8da0bd);transition:all .15s;border:none;',
      '  background:transparent;font-family:inherit;}',
      '#sydentCpOverlay .cp-tab.active{background:rgba(255,255,255,0.10);',
      '  color:var(--text);}',
      '#sydentCpOverlay .cp-panel{display:none;}',
      '#sydentCpOverlay .cp-panel.active{display:block;}',
      // Grid tab
      '#sydentCpOverlay .cp-grid{display:grid;grid-template-columns:repeat(11,1fr);',
      '  gap:4px;}',
      '#sydentCpOverlay .cp-swatch{aspect-ratio:1;border-radius:6px;cursor:pointer;',
      '  border:2px solid transparent;transition:transform .1s;}',
      '#sydentCpOverlay .cp-swatch:hover{transform:scale(1.12);}',
      '#sydentCpOverlay .cp-swatch.selected{border-color:#fff;',
      '  box-shadow:0 0 0 2px var(--bg2,#0f1f35),0 0 0 4px var(--green,var(--green));}',
      // Spectrum tab
      '#sydentCpOverlay .cp-spectrum{position:relative;width:100%;aspect-ratio:1.6;',
      '  border-radius:12px;overflow:hidden;cursor:crosshair;',
      '  touch-action:none;user-select:none;}',
      '#sydentCpOverlay .cp-spectrum-canvas{width:100%;height:100%;display:block;}',
      '#sydentCpOverlay .cp-spectrum-dot{position:absolute;width:18px;height:18px;',
      '  border-radius:50%;border:2px solid #fff;box-shadow:0 0 0 1px rgba(0,0,0,0.4),',
      '  0 2px 6px rgba(0,0,0,0.4);transform:translate(-50%,-50%);pointer-events:none;}',
      // Sliders tab
      '#sydentCpOverlay .cp-slider-row{margin-bottom:14px;}',
      '#sydentCpOverlay .cp-slider-label{display:flex;justify-content:space-between;',
      '  align-items:center;font-size:11px;font-weight:800;letter-spacing:0.5px;',
      '  color:var(--text2,#8da0bd);margin-bottom:6px;}',
      '#sydentCpOverlay .cp-slider-value{background:rgba(255,255,255,0.06);',
      '  padding:3px 10px;border-radius:6px;font-size:13px;color:var(--text);',
      '  min-width:42px;text-align:center;font-weight:700;}',
      '#sydentCpOverlay .cp-slider{width:100%;height:32px;border-radius:16px;',
      '  appearance:none;-webkit-appearance:none;outline:none;cursor:pointer;}',
      '#sydentCpOverlay .cp-slider::-webkit-slider-thumb{appearance:none;',
      '  -webkit-appearance:none;width:24px;height:24px;border-radius:50%;',
      '  background:#fff;border:3px solid rgba(0,0,0,0.15);cursor:pointer;',
      '  box-shadow:0 2px 6px rgba(0,0,0,0.3);}',
      '#sydentCpOverlay .cp-slider::-moz-range-thumb{width:24px;height:24px;',
      '  border-radius:50%;background:#fff;border:3px solid rgba(0,0,0,0.15);',
      '  cursor:pointer;box-shadow:0 2px 6px rgba(0,0,0,0.3);}',
      // Footer (preview + hex + buttons)
      '#sydentCpOverlay .cp-footer{margin-top:18px;padding-top:14px;',
      '  border-top:1px solid var(--border,#1e3556);}',
      '#sydentCpOverlay .cp-preview-row{display:flex;align-items:center;gap:12px;',
      '  margin-bottom:14px;}',
      '#sydentCpOverlay .cp-preview-swatch{width:54px;height:54px;border-radius:12px;',
      '  border:2px solid rgba(255,255,255,0.15);flex-shrink:0;}',
      '#sydentCpOverlay .cp-hex-wrap{flex:1;}',
      '#sydentCpOverlay .cp-hex-label{font-size:11px;font-weight:700;',
      '  color:var(--text2);margin-bottom:4px;letter-spacing:0.5px;}',
      '#sydentCpOverlay .cp-hex-input{width:100%;background:rgba(255,255,255,0.06);',
      '  border:1px solid var(--border);border-radius:8px;padding:8px 12px;',
      '  color:var(--text);font-family:"Courier New",monospace;font-size:14px;',
      '  font-weight:700;text-transform:uppercase;letter-spacing:1px;',
      '  direction:ltr;text-align:left;}',
      '#sydentCpOverlay .cp-hex-input:focus{outline:none;border-color:var(--green);}',
      '#sydentCpOverlay .cp-actions{display:flex;gap:10px;}',
      '#sydentCpOverlay .cp-btn{flex:1;padding:11px;border-radius:10px;border:none;',
      '  font-family:inherit;font-size:14px;font-weight:700;cursor:pointer;',
      '  transition:opacity .15s;}',
      '#sydentCpOverlay .cp-btn:hover{opacity:0.85;}',
      '#sydentCpOverlay .cp-btn-cancel{background:rgba(255,255,255,0.08);',
      '  color:var(--text2);}',
      '#sydentCpOverlay .cp-btn-confirm{background:var(--green,var(--green));',
      '  color:#0a1628;}'
    ].join('\n');
    document.head.appendChild(style);

    // Inject HTML
    var overlay = document.createElement('div');
    overlay.id = 'sydentCpOverlay';
    overlay.innerHTML = [
      '<div class="cp-sheet" role="dialog" aria-modal="true" aria-labelledby="sydentCpTitle">',
      '  <div class="cp-header">',
      '    <div class="cp-title" id="sydentCpTitle">اختيار اللون</div>',
      '    <button type="button" class="cp-close" aria-label="إغلاق" id="sydentCpClose">×</button>',
      '  </div>',
      '  <div class="cp-tabs">',
      '    <button type="button" class="cp-tab active" data-tab="grid">شبكة</button>',
      '    <button type="button" class="cp-tab" data-tab="spectrum">طيف</button>',
      '    <button type="button" class="cp-tab" data-tab="sliders">شرائح</button>',
      '  </div>',
      '  <div class="cp-panel active" data-panel="grid">',
      '    <div class="cp-grid" id="sydentCpGrid"></div>',
      '  </div>',
      '  <div class="cp-panel" data-panel="spectrum">',
      '    <div class="cp-spectrum" id="sydentCpSpectrum">',
      '      <canvas class="cp-spectrum-canvas" id="sydentCpSpectrumCanvas" width="320" height="200"></canvas>',
      '      <div class="cp-spectrum-dot" id="sydentCpSpectrumDot"></div>',
      '    </div>',
      '  </div>',
      '  <div class="cp-panel" data-panel="sliders">',
      '    <div class="cp-slider-row">',
      '      <div class="cp-slider-label"><span>RED</span><span class="cp-slider-value" id="sydentCpRedVal">0</span></div>',
      '      <input type="range" class="cp-slider" id="sydentCpRed" min="0" max="255" value="0" aria-label="Red">',
      '    </div>',
      '    <div class="cp-slider-row">',
      '      <div class="cp-slider-label"><span>GREEN</span><span class="cp-slider-value" id="sydentCpGreenVal">0</span></div>',
      '      <input type="range" class="cp-slider" id="sydentCpGreen" min="0" max="255" value="0" aria-label="Green">',
      '    </div>',
      '    <div class="cp-slider-row">',
      '      <div class="cp-slider-label"><span>BLUE</span><span class="cp-slider-value" id="sydentCpBlueVal">0</span></div>',
      '      <input type="range" class="cp-slider" id="sydentCpBlue" min="0" max="255" value="0" aria-label="Blue">',
      '    </div>',
      '  </div>',
      '  <div class="cp-footer">',
      '    <div class="cp-preview-row">',
      '      <div class="cp-preview-swatch" id="sydentCpPreview"></div>',
      '      <div class="cp-hex-wrap">',
      '        <div class="cp-hex-label">sRGB Hex Colour #</div>',
      '        <input type="text" class="cp-hex-input" id="sydentCpHex" maxlength="7" autocomplete="off" spellcheck="false">',
      '      </div>',
      '    </div>',
      '    <div class="cp-actions">',
      '      <button type="button" class="cp-btn cp-btn-cancel" id="sydentCpCancel">إلغاء</button>',
      '      <button type="button" class="cp-btn cp-btn-confirm" id="sydentCpConfirm">✓ اختيار</button>',
      '    </div>',
      '  </div>',
      '</div>'
    ].join('');
    document.body.appendChild(overlay);

    // Wire up events
    document.getElementById('sydentCpClose').addEventListener('click', close);
    document.getElementById('sydentCpCancel').addEventListener('click', close);
    overlay.addEventListener('click', function(e) {
      if (e.target === overlay) close();
    });
    document.getElementById('sydentCpConfirm').addEventListener('click', confirm);
    /* v454: منتقي الألوان ورقةٌ سفلية بتصميمها الخاص (تبويبات + عجلة)، فتبقى
       خارج إطار العُدّة — لكنها تكسب سلوكَها: Escape يغلقها وقفلُ تمرير الخلفية
       يمنع انزلاقَ الصفحة تحتها. (اختيارٌ بلا بياناتٍ مكتوبة ⇒ النقرُ الخارجي يغلق.) */
    document.addEventListener('keydown', function (e) {
      if ((e.key === 'Escape' || e.keyCode === 27) && overlay.classList.contains('open')) {
        if (e.defaultPrevented) return;
        e.preventDefault();
        close();
      }
    });

    // Tab switching
    var tabs = overlay.querySelectorAll('.cp-tab');
    for (var ti = 0; ti < tabs.length; ti++) {
      tabs[ti].addEventListener('click', function(e) {
        switchTab(e.currentTarget.getAttribute('data-tab'));
      });
    }

    // Sliders
    var rEl = document.getElementById('sydentCpRed');
    var gEl = document.getElementById('sydentCpGreen');
    var bEl = document.getElementById('sydentCpBlue');
    function onSliderInput() {
      var r = parseInt(rEl.value, 10);
      var g = parseInt(gEl.value, 10);
      var b = parseInt(bEl.value, 10);
      _currentHex = rgbToHex(r, g, b);
      _spectrumState = rgbToHsv(r, g, b);
      // Avoid recursive feedback: sync UI without triggering input events
      syncSlidersUI();
      syncHexInput();
      syncPreview();
      syncGridSelection();
      drawSpectrumDot(); // dot only; canvas doesn't need redraw on slider change
    }
    rEl.addEventListener('input', onSliderInput);
    gEl.addEventListener('input', onSliderInput);
    bEl.addEventListener('input', onSliderInput);

    // Hex input
    var hexEl = document.getElementById('sydentCpHex');
    hexEl.addEventListener('input', function() {
      var v = hexEl.value.trim();
      // Allow user to type without # — auto-add it
      if (v.length > 0 && v.charAt(0) !== '#') v = '#' + v;
      if (/^#[0-9A-Fa-f]{6}$/.test(v)) {
        _currentHex = v.toLowerCase();
        var rgb = hexToRgb(_currentHex);
        _spectrumState = rgbToHsv(rgb.r, rgb.g, rgb.b);
        syncSlidersUI();
        syncPreview();
        syncGridSelection();
        drawSpectrumDot();
      }
    });
    hexEl.addEventListener('blur', function() {
      // On blur, normalize the field to the current sanitized value
      hexEl.value = _currentHex.toUpperCase();
    });

    // Spectrum interaction (mouse + touch)
    var spectrumEl = document.getElementById('sydentCpSpectrum');
    function spectrumPick(clientX, clientY) {
      var rect = spectrumEl.getBoundingClientRect();
      var x = Math.max(0, Math.min(rect.width, clientX - rect.left));
      var y = Math.max(0, Math.min(rect.height, clientY - rect.top));
      var h = (x / rect.width) * 360;
      // y maps to (saturation, value) in a perceptually pleasant way:
      //   top → white-ish (s low, v high)
      //   middle → fully saturated
      //   bottom → dark
      var ny = y / rect.height; // 0..1
      var s, v;
      if (ny < 0.5) {
        // Top half: s goes 0 → 1, v stays 1
        s = ny * 2;
        v = 1;
      } else {
        // Bottom half: s stays 1, v goes 1 → 0
        s = 1;
        v = 1 - (ny - 0.5) * 2;
      }
      _spectrumState = { h: h, s: s, v: v };
      var rgb = hsvToRgb(h, s, v);
      _currentHex = rgbToHex(rgb.r, rgb.g, rgb.b);
      syncSlidersUI();
      syncHexInput();
      syncPreview();
      syncGridSelection();
      drawSpectrumDot();
    }
    var _dragging = false;
    spectrumEl.addEventListener('mousedown', function(e) {
      _dragging = true; spectrumPick(e.clientX, e.clientY);
    });
    window.addEventListener('mousemove', function(e) {
      if (_dragging) spectrumPick(e.clientX, e.clientY);
    });
    window.addEventListener('mouseup', function() { _dragging = false; });
    spectrumEl.addEventListener('touchstart', function(e) {
      if (e.touches.length) {
        e.preventDefault();
        spectrumPick(e.touches[0].clientX, e.touches[0].clientY);
      }
    }, { passive: false });
    spectrumEl.addEventListener('touchmove', function(e) {
      if (e.touches.length) {
        e.preventDefault();
        spectrumPick(e.touches[0].clientX, e.touches[0].clientY);
      }
    }, { passive: false });

    // Render grid swatches (lazy build once)
    if (!_gridSwatches) _gridSwatches = buildGridSwatches();
    var gridEl = document.getElementById('sydentCpGrid');
    var html = '';
    for (var i = 0; i < _gridSwatches.length; i++) {
      var c = _gridSwatches[i];
      html += '<div class="cp-swatch" data-color="' + c + '" style="background:' + c + ';" role="button" aria-label="' + c + '"></div>';
    }
    gridEl.innerHTML = html;
    // Delegated click handler
    gridEl.addEventListener('click', function(e) {
      var t = e.target;
      if (t && t.classList && t.classList.contains('cp-swatch')) {
        var col = t.getAttribute('data-color');
        if (col) {
          _currentHex = col;
          var rgb = hexToRgb(col);
          _spectrumState = rgbToHsv(rgb.r, rgb.g, rgb.b);
          syncSlidersUI();
          syncHexInput();
          syncPreview();
          syncGridSelection();
          drawSpectrumDot();
        }
      }
    });

    // Render spectrum canvas once (it's static — only the dot moves)
    drawSpectrumCanvas();
  }

  // ── Render helpers ──────────────────────────────────────────────────────
  function drawSpectrumCanvas() {
    var canvas = document.getElementById('sydentCpSpectrumCanvas');
    if (!canvas) return;
    var ctx = canvas.getContext('2d');
    var W = canvas.width, H = canvas.height;
    // Horizontal hue gradient (left → right: 0 → 360)
    var img = ctx.createImageData(W, H);
    for (var y = 0; y < H; y++) {
      var ny = y / H;
      var s, v;
      if (ny < 0.5) { s = ny * 2; v = 1; }
      else { s = 1; v = 1 - (ny - 0.5) * 2; }
      for (var x = 0; x < W; x++) {
        var h = (x / W) * 360;
        var rgb = hsvToRgb(h, s, v);
        var idx = (y * W + x) * 4;
        img.data[idx]     = rgb.r;
        img.data[idx + 1] = rgb.g;
        img.data[idx + 2] = rgb.b;
        img.data[idx + 3] = 255;
      }
    }
    ctx.putImageData(img, 0, 0);
  }
  function drawSpectrumDot() {
    var dot = document.getElementById('sydentCpSpectrumDot');
    if (!dot) return;
    // Convert HSV state to (x%, y%)
    var x = (_spectrumState.h / 360) * 100;
    var s = _spectrumState.s, v = _spectrumState.v;
    var ny;
    if (v >= 1 - 1e-6) {
      // On top half: s ∈ [0,1] → ny ∈ [0, 0.5]
      ny = s * 0.5;
    } else {
      // On bottom half: v ∈ [0,1] → ny ∈ [1, 0.5]
      ny = 0.5 + (1 - v) * 0.5;
    }
    dot.style.left = x + '%';
    dot.style.top = (ny * 100) + '%';
  }
  function syncSlidersUI() {
    var rgb = hexToRgb(_currentHex);
    document.getElementById('sydentCpRed').value = rgb.r;
    document.getElementById('sydentCpGreen').value = rgb.g;
    document.getElementById('sydentCpBlue').value = rgb.b;
    document.getElementById('sydentCpRedVal').textContent = rgb.r;
    document.getElementById('sydentCpGreenVal').textContent = rgb.g;
    document.getElementById('sydentCpBlueVal').textContent = rgb.b;
    // Color the slider tracks so they look like the iOS gradient sliders
    var rTrack = 'linear-gradient(to right, ' + rgbToHex(0, rgb.g, rgb.b) + ', ' + rgbToHex(255, rgb.g, rgb.b) + ')';
    var gTrack = 'linear-gradient(to right, ' + rgbToHex(rgb.r, 0, rgb.b) + ', ' + rgbToHex(rgb.r, 255, rgb.b) + ')';
    var bTrack = 'linear-gradient(to right, ' + rgbToHex(rgb.r, rgb.g, 0) + ', ' + rgbToHex(rgb.r, rgb.g, 255) + ')';
    document.getElementById('sydentCpRed').style.background = rTrack;
    document.getElementById('sydentCpGreen').style.background = gTrack;
    document.getElementById('sydentCpBlue').style.background = bTrack;
  }
  function syncHexInput() {
    var el = document.getElementById('sydentCpHex');
    // Only update if not focused (so user typing isn't disturbed)
    if (document.activeElement !== el) el.value = _currentHex.toUpperCase();
  }
  function syncPreview() {
    document.getElementById('sydentCpPreview').style.background = _currentHex;
  }
  function syncGridSelection() {
    var grid = document.getElementById('sydentCpGrid');
    if (!grid) return;
    var swatches = grid.querySelectorAll('.cp-swatch');
    for (var i = 0; i < swatches.length; i++) {
      var c = swatches[i].getAttribute('data-color');
      if (c && c.toLowerCase() === _currentHex.toLowerCase()) {
        swatches[i].classList.add('selected');
      } else {
        swatches[i].classList.remove('selected');
      }
    }
  }
  function switchTab(name) {
    _activeTab = name;
    var tabs = document.querySelectorAll('#sydentCpOverlay .cp-tab');
    for (var i = 0; i < tabs.length; i++) {
      if (tabs[i].getAttribute('data-tab') === name) tabs[i].classList.add('active');
      else tabs[i].classList.remove('active');
    }
    var panels = document.querySelectorAll('#sydentCpOverlay .cp-panel');
    for (var j = 0; j < panels.length; j++) {
      if (panels[j].getAttribute('data-panel') === name) panels[j].classList.add('active');
      else panels[j].classList.remove('active');
    }
    // Sync the active panel UI to current state
    if (name === 'spectrum') drawSpectrumDot();
    if (name === 'sliders') syncSlidersUI();
  }

  // ── Public API ──────────────────────────────────────────────────────────
  function open(currentHex, callback) {
    injectDOM();
    _currentHex = sanitizeHex(currentHex);
    _onConfirm = typeof callback === 'function' ? callback : null;
    var rgb = hexToRgb(_currentHex);
    _spectrumState = rgbToHsv(rgb.r, rgb.g, rgb.b);
    // Sync all panels to incoming hex
    syncSlidersUI();
    syncHexInput();
    syncPreview();
    syncGridSelection();
    drawSpectrumDot();
    switchTab('grid');
    document.getElementById('sydentCpOverlay').classList.add('open');
    document.body.classList.add('sy-modal-lock');   /* v454: قفلُ تمرير الخلفية */
    // Defer focus so the overlay finishes painting first
    setTimeout(function() {
      var hexInput = document.getElementById('sydentCpHex');
      if (hexInput) hexInput.value = _currentHex.toUpperCase();
    }, 30);
  }
  function close() {
    var overlay = document.getElementById('sydentCpOverlay');
    if (overlay) overlay.classList.remove('open');
    /* v454: لا يُرفع القفلُ إن كانت نافذةٌ أخرى ما تزال مفتوحةً تحته. */
    if (!document.querySelector('.modal-overlay.sy-m.open')) document.body.classList.remove('sy-modal-lock');
    _onConfirm = null; // user cancelled — drop the callback
  }
  function confirm() {
    var cb = _onConfirm;
    var hex = _currentHex;
    close();
    // Fire the callback AFTER closing so any UI updates the consumer triggers
    // (e.g. updating a swatch) don't compete with the overlay closing animation.
    if (cb) {
      try { cb(hex); } catch (e) { console.error('SyDentColorPicker callback error:', e); }
    }
  }

  window.SyDentColorPicker = {
    open: open,
    injectDOM: injectDOM,
    // Expose helpers in case consumers need them
    sanitizeHex: sanitizeHex
  };
})();

/* ============================================================
   Phase 9 — Patient Documents & Imaging  (shared helper)
   Single source of truth for Supabase Storage I/O used by
   patient-profile.html (files tab) + appointments.html (modal).
   Bucket: patient-files (private). Path: {owner_id}/{patient_id}/{uuid}-{name}
   so storage RLS (foldername[1] = auth.uid()) isolates each tenant.
   Rule #68: consolidate repeated query patterns into window.SyDent* namespace.
   ============================================================ */
(function(){
  'use strict';
  var BUCKET = 'patient-files';
  /* M192 (v635) — الأشعة: أنواعُها · الحدود · الأنواعُ المقبولة. الحدُّ يطابق الحاوية (30MB) للأشعة وDICOM — تُرفع
     كما هي بلا ضغط (القياسُ بالمليمتر يحتاج البكسلات الأصلية)؛ والباقي يُضغط كما كان وحدُّه 10MB بعد الضغط. */
  var XRAY_TYPES = { periapical: 'ذروية', bitewing: 'مجنّحة', panoramic: 'بانوراما', cephalometric: 'سيفالومترية', other: 'أخرى' };
  var LIMIT_XRAY = 30 * 1024 * 1024, LIMIT_STD = 10 * 1024 * 1024;
  var OK_MIME = ['image/jpeg', 'image/png', 'image/webp', 'application/pdf'];
  var CAT_LABELS = {
    xray:           '🦷 أشعة',
    clinical_photo: '📷 صورة سريرية',
    document:       '📄 مستند',
    receipt:        '🧾 إيصال',
    other:          '📎 أخرى'
  };

  function uuid(){
    if (window.crypto && crypto.randomUUID) return crypto.randomUUID();
    return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, function(c){
      var r = Math.random()*16|0, v = c==='x' ? r : (r&0x3|0x8); return v.toString(16);
    });
  }

  // مفتاح التخزين فقط (لا الاسم المعروض): Supabase Storage يرفض أي محرف خارج
  // ASCII بـ«Invalid key» (isValidKey بـstorage-api: \w بلا علم u) — فكان كل ملفٍ
  // اسمُه عربي يفشل رفعُه (تبويب الملفات · نافذة الموعد · مسودة المخطط؛ v343).
  // الاسم العربي يبقى كما هو بعمود file_name (العرض والتنزيل)، والمفتاح يحمل
  // uuid فريداً قبله فلا تصادم حتى لو صار الجزء المقروء 'file'.
  function sanitizeName(name){
    name = String(name || 'file');
    var dot  = name.lastIndexOf('.');
    var base = dot > 0 ? name.slice(0, dot) : name;
    var ext  = dot > 0 ? name.slice(dot)    : '';
    base = base.replace(/[^A-Za-z0-9_-]+/g, '_').replace(/_{2,}/g, '_')
               .replace(/^[_-]+|[_-]+$/g, '').slice(0, 60) || 'file';
    ext  = ext.replace(/[^.A-Za-z0-9]+/g, '').slice(0, 8);
    if (!/^\.[A-Za-z0-9]+$/.test(ext)) ext = '';
    return base + ext;
  }

  function isImage(m){ return /^image\//.test(m || ''); }

  // Client-side compression. Returns a Blob for large raster images, else the
  // original File untouched (PDFs always pass through). Never enlarges a file.
  async function compressImage(file){
    if (!/^image\/(jpeg|png|webp)$/.test(file.type)) return file;
    if (file.size < 400 * 1024) return file;
    try {
      var bmp   = await createImageBitmap(file);
      var maxD  = 1800;
      var scale = Math.min(1, maxD / Math.max(bmp.width, bmp.height));
      var w = Math.round(bmp.width * scale), h = Math.round(bmp.height * scale);
      var canvas = document.createElement('canvas');
      canvas.width = w; canvas.height = h;
      canvas.getContext('2d').drawImage(bmp, 0, 0, w, h);
      if (bmp.close) bmp.close();
      var blob = await new Promise(function(res){ canvas.toBlob(res, 'image/jpeg', 0.85); });
      return (blob && blob.size < file.size) ? blob : file;
    } catch (e){ console.warn('[SyDentFiles] compress failed, using original', e); return file; }
  }

  function isDicomName(n){ return /\.(dcm|dicom)$/i.test(String(n || '')); }
  // DICOM Part 10: 128 بايت تمهيد ثم «DICM» — الامتدادُ وحده لا يكفي (ملفٌّ أُعيدت تسميته).
  async function sniffDicom(file){
    try {
      var b = new Uint8Array(await file.slice(128, 132).arrayBuffer());
      return b.length === 4 && b[0] === 68 && b[1] === 73 && b[2] === 67 && b[3] === 77;
    } catch (e) { return false; }
  }
  // فحصُ الملف قبل أي رفع: { ok, mime, dicom } أو { ok:false, reason: 'type'|'size'|'empty', limit }
  async function check(file, category){
    if (!file) return { ok:false, reason:'type' };
    var t = String(file.type || '').toLowerCase();
    var dicom = (t === 'application/dicom' || isDicomName(file.name));
    var mime;
    if (dicom) {
      if (!(await sniffDicom(file))) return { ok:false, reason:'type' };
      mime = 'application/dicom';
    } else if (OK_MIME.indexOf(t) > -1) mime = t;
    else return { ok:false, reason:'type' };
    if (!file.size) return { ok:false, reason:'empty' };
    var lim = (dicom || category === 'xray') ? LIMIT_XRAY : null;   // غيرُ الأشعة يُقاس بعد الضغط
    if (lim && file.size > lim) return { ok:false, reason:'size', limit: lim };
    if (!lim && file.size > LIMIT_XRAY) return { ok:false, reason:'size', limit: LIMIT_STD };
    return { ok:true, mime: mime, dicom: dicom };
  }

  // M192: استهلاكُ العيادة وسقفُ خطتها (بايت). null عند الفشل ⇒ الخادمُ يبقى الحدّ (سياسة pf_quota_insert).
  async function usage(){
    if (!window.sb) return null;
    try {
      var r = await window.sb.rpc('my_storage_usage');
      if (r.error || !r.data) return null;
      var d = r.data;
      return { used: Number(d.used_bytes) || 0, cap: (d.cap_bytes == null ? null : Number(d.cap_bytes)),
               files: Number(d.files) || 0, orphans: Number(d.orphans) || 0, inbox: Number(d.inbox) || 0 };   /* M194: inbox */
    } catch (e) { return null; }
  }
  function fits(u, size){ return !u || u.cap == null || (u.used + size) <= u.cap; }
  // عدّادُ التخزين (أرقامٌ وثوابت فقط — صفرُ نصِّ مستخدم): تبويبُ الملفات وصفحةُ الاشتراك.
  function usageHtml(u){
    if (!u) return '';
    var capped = u.cap != null && u.cap > 0;
    var pct = capped ? Math.min(100, Math.round(u.used * 100 / u.cap)) : 0;
    var cls = !capped ? '' : (u.used >= u.cap ? ' full' : (pct >= 85 ? ' warn' : ''));
    return '<div class="sy-usage' + cls + '">' +
      '<span class="sy-usage-lbl">💾 التخزين: <bdi dir="ltr">' + humanBytes(u.used) + '</bdi>' +
        (capped ? ' من <bdi dir="ltr">' + humanBytes(u.cap) + '</bdi>' : ' (بلا سقف)') + '</span>' +
      (capped ? '<span class="sy-usage-bar" role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-valuenow="' + pct + '"><i style="width:' + pct + '%"></i></span>' : '') +
      (cls === ' full' ? '<span class="sy-usage-msg">امتلأت المساحة — احذف ملفات لا تحتاجها أو <a href="subscription.html">رقِّ الخطة</a></span>'
        : cls === ' warn' ? '<span class="sy-usage-msg">اقتربت من سقف خطتك</span>' : '') +
      '</div>';
  }

  function humanBytes(b){
    b = Number(b || 0);
    if (b >= 1073741824) return (b / 1073741824).toFixed(b >= 10737418240 ? 0 : 1).replace(/\.0$/, '') + ' GB';
    if (b >= 1048576) return (b / 1048576).toFixed(b >= 104857600 ? 0 : 1).replace(/\.0$/, '') + ' MB';
    if (b >= 1024) return Math.round(b / 1024) + ' KB';
    return b + ' B';
  }

  // رسالةٌ عربية واحدة لكل سبب رفض — كلُّ مسارات الرفع تعرضها (تبويب الملفات · نافذة الموعد · المخبر).
  function message(r){
    r = r || {};
    switch (r.reason) {
      case 'type':    return 'نوعُ الملف غير مدعوم — المسموح: صور JPG/PNG/WebP · PDF · ملف أشعة DICOM ‎(.dcm)';
      case 'size':    return 'الملف أكبر من الحدّ (' + Math.round((r.limit || LIMIT_STD) / 1048576) + ' ميغابايت)';
      case 'empty':   return 'الملف فارغ';
      case 'quota':   return 'امتلأت مساحة التخزين لخطتك' + (r.usage && r.usage.cap != null ? ' (' + humanBytes(r.usage.used) + ' من ' + humanBytes(r.usage.cap) + ')' : '')
                           + ' — احذف ملفات لا تحتاجها أو رقِّ الخطة من صفحة الاشتراك';
      case 'offline': return 'لا يوجد اتصال بالإنترنت — أعد الرفع حين يعود الاتصال';
      case 'read':    return 'اشتراكك منتهٍ — الحساب للقراءة فقط. جدّد الاشتراك لتتمكّن من الإضافة والتعديل';
      case 'future':  return 'تاريخ التقاط الصورة في المستقبل';
      default:        return 'تعذّر الرفع — حاول مجدداً';
    }
  }
  function readOnly(){ try { return !!(window.SyDentSub && window.SyDentSub.isReadOnly()); } catch (e) { return false; } }
  function offline(){ try { return navigator.onLine === false; } catch (e) { return false; } }

  async function ownerId(){
    try { var u = (await window.sb.auth.getUser()).data.user; return u ? u.id : null; }
    catch(e){ return null; }
  }

  // opts: { appointmentId, category, note, toothNum, sessionId, labOrderId (M162),
  //         M192: teeth[], xrayType, takenAt (YYYY-MM-DD), source ('clinic'|'center'), sourceName, cbctUrl,
  //         usage (كائنٌ مشترك لدفعة رفع — يُحدَّث هنا فلا يُسأل الخادمُ لكل ملف) }
  // الرفضُ: { ok:false, reason, limit?, usage? } — message(r) يحوّله لنصٍّ عربي واحد.
  async function upload(patientId, file, opts){
    opts = opts || {};
    if (!window.sb)   return { ok:false, reason:'no-sb' };
    if (!patientId)   return { ok:false, reason:'no-patient' };
    if (readOnly())   return { ok:false, reason:'read' };
    if (offline())    return { ok:false, reason:'offline' };
    var chk = await check(file, opts.category);
    if (!chk.ok)      return { ok:false, reason: chk.reason, limit: chk.limit };
    var category = chk.dicom ? 'xray' : (opts.category || 'other');
    var oid = await ownerId();
    if (!oid)         return { ok:false, reason:'no-owner' };

    // الأشعة وDICOM كما هي (القياسُ يحتاج البكسلات الأصلية)؛ الباقي يُضغط كما كان.
    var body = (category === 'xray') ? file : await compressImage(file);
    var size = (body && body.size) || file.size || 0;
    if (category !== 'xray' && size > LIMIT_STD) return { ok:false, reason:'size', limit: LIMIT_STD };
    var u = opts.usage || await usage();
    if (!fits(u, size)) return { ok:false, reason:'quota', usage: u };

    var mime = (body !== file) ? ((body && body.type) || chk.mime) : chk.mime;
    var displayName = file.name || ('ملف-' + Date.now());
    var storeName   = sanitizeName(displayName);
    // If compression transcoded to JPEG, keep the stored extension honest.
    if (body !== file && /image\/jpeg/.test(mime) && !/\.jpe?g$/i.test(storeName)) {
      storeName = storeName.replace(/\.[^.]+$/, '') + '.jpg';
    }
    var path = oid + '/' + patientId + '/' + uuid() + '-' + storeName;

    var up = await window.sb.storage.from(BUCKET).upload(path, body, { contentType: mime, upsert:false });
    if (up.error) {
      var em = String((up.error && (up.error.message || up.error.error)) || '') + ' ' + String((up.error && up.error.statusCode) || '');
      if (offline()) return { ok:false, reason:'offline', error: up.error };
      if (/mime|content.?type|not supported/i.test(em)) return { ok:false, reason:'type', error: up.error };
      if (/too large|exceeded the maximum|413|payload/i.test(em)) return { ok:false, reason:'size', limit: LIMIT_XRAY, error: up.error };
      if (/row-level security|42501|403|unauthori[sz]ed/i.test(em)) {
        if (readOnly()) return { ok:false, reason:'read', error: up.error };
        var u2 = await usage();                                   // السياسة pf_quota_insert رفضت؟ نسأل الاستهلاكَ الحقيقي
        if (u2 && u2.cap != null && u2.used >= u2.cap) return { ok:false, reason:'quota', usage: u2, error: up.error };
      }
      return { ok:false, reason:'storage', error: up.error };
    }
    if (u) u.used += size;

    var docRow = {
      owner_id:       oid,
      patient_id:     patientId,
      appointment_id: opts.appointmentId || null,
      storage_path:   path,
      file_name:      displayName,
      mime_type:      mime,
      size_bytes:     size || null,
      category:       category,
      note:           opts.note || null,
      uploaded_by:    oid,
      tooth_num:      opts.toothNum || null,   // P2 (Migration 55): link image/doc to a specific tooth
      session_id:     opts.sessionId || null   // P2 (Migration 55): optional link to a ledger session
    };
    if (opts.labOrderId) docRow.lab_order_id = opts.labOrderId;   // M162: مرفقُ طلب مخبر (يُكتب فقط حين يُطلب)
    // M192: وسمُ الأشعة — يُكتب فقط حين يُطلب (المساراتُ الأخرى كما هي؛ التريغر يملأ teeth من tooth_num)
    if (opts.teeth && opts.teeth.length) docRow.teeth = opts.teeth.slice();
    if (category === 'xray' && opts.xrayType) docRow.xray_type = opts.xrayType;
    if (opts.takenAt)    docRow.taken_at = opts.takenAt;
    if (opts.source)     docRow.source = opts.source;
    if (opts.source === 'center' && opts.sourceName) docRow.source_name = String(opts.sourceName).slice(0, 120);
    if (opts.cbctUrl)    docRow.cbct_url = opts.cbctUrl;
    if (category === 'clinical_photo' && (opts.facePhase === 'before' || opts.facePhase === 'after')) docRow.face_phase = opts.facePhase;   /* M246: صورةُ قبل/بعد لجلسة وجه — يُرسَل فقط حين يطلبه مسارُ خريطة الوجه (المحروسُ بوجود العمود) */

    var ins = await window.sb.from('patient_documents').insert(docRow).select().single();

    if (ins.error) {
      // Roll back the orphaned object so storage never drifts from the table.
      try { await window.sb.storage.from(BUCKET).remove([path]); } catch(e){}
      if (u) u.used -= size;
      var reason = /xray_taken_in_future/.test(ins.error.message || '') ? 'future' : (readOnly() ? 'read' : 'db');
      return { ok:false, reason: reason, error:ins.error };
    }
    return { ok:true, row: ins.data };
  }

  // M192: تعديلُ وسم ملفٍّ موجود (النوع · الأسنان · التاريخ · المصدر …) — الحقولُ المسموحة فقط.
  var META_KEYS = ['category', 'note', 'xray_type', 'teeth', 'taken_at', 'source', 'source_name', 'calib_mm_per_px', 'annotations', 'cbct_url', 'portal_shared'];   // M193: المشاركة ببوابة المريض
  async function updateMeta(id, fields){
    if (!window.sb || !id || !fields) return { ok:false, reason:'no-row' };
    if (readOnly()) return { ok:false, reason:'read' };
    if (offline())  return { ok:false, reason:'offline' };
    var patch = {};
    META_KEYS.forEach(function(k){ if (Object.prototype.hasOwnProperty.call(fields, k)) patch[k] = fields[k]; });
    if (!Object.keys(patch).length) return { ok:false, reason:'no-row' };
    var r = await window.sb.from('patient_documents').update(patch).eq('id', id).select().single();
    if (r.error) return { ok:false, reason: /xray_taken_in_future/.test(r.error.message || '') ? 'future' : 'db', error: r.error };
    return { ok:true, row: r.data };
  }

  // opts: { appointmentId }  → scope to one appointment's files
  async function list(patientId, opts){
    opts = opts || {};
    if (!window.sb || !patientId) return [];
    var q = window.sb.from('patient_documents').select('*')
              .eq('patient_id', patientId).order('created_at', { ascending:false });
    if (opts.appointmentId) q = q.eq('appointment_id', opts.appointmentId);
    var res = await q;
    return res.error ? [] : (res.data || []);
  }

  async function countFor(patientId){
    if (!window.sb || !patientId) return 0;
    var res = await window.sb.from('patient_documents')
                .select('id', { count:'exact', head:true }).eq('patient_id', patientId);
    return res.error ? 0 : (res.count || 0);
  }

  async function signedUrls(paths, expiry){
    if (!window.sb || !paths || !paths.length) return {};
    var res = await window.sb.storage.from(BUCKET).createSignedUrls(paths, expiry || 3600);
    var map = {};
    if (!res.error && res.data) res.data.forEach(function(d){ if (d.signedUrl) map[d.path] = d.signedUrl; });
    return map;
  }

  async function signedUrl(path, expiry){
    if (!window.sb || !path) return null;
    var res = await window.sb.storage.from(BUCKET).createSignedUrl(path, expiry || 3600);
    return res.error ? null : ((res.data && res.data.signedUrl) || null);
  }

  // Storage object removed first, then the row — a row never silently points
  // at a missing file. M192 (v635): a failed object delete ABORTS (it used to fall through to the row
  // and leave an orphan that silently eats the clinic's storage quota). A missing object is not a failure.
  async function remove(row){
    if (!window.sb || !row) return { ok:false, reason:'no-row' };
    if (readOnly()) return { ok:false, reason:'read' };
    if (offline())  return { ok:false, reason:'offline' };
    try {
      var st = await window.sb.storage.from(BUCKET).remove([row.storage_path]);
      if (st && st.error) return { ok:false, reason:'storage', error: st.error };
    } catch(e){ return { ok:false, reason:'storage', error: e }; }
    var del = await window.sb.from('patient_documents').delete().eq('id', row.id);
    return { ok: !del.error, error: del.error };
  }

  // M192: حذفُ مريض — مجلدُه بالتخزين يُمسح أولاً (الصفوفُ تُحذف بـCASCADE فلا تبقى ملفاتٌ يتيمة تستهلك الحصّة).
  // { ok, removed, failed } — أيُّ فشلٍ يُعلَن فيوقف حذفَ المريض (ما يعيش خارج القاعدة يُمسح أولاً وفشلُه يُجهض).
  async function purgePatient(patientId){
    if (!window.sb || !patientId) return { ok:false, removed:0, failed:0, reason:'no-patient' };
    var oid = await ownerId();
    if (!oid) return { ok:false, removed:0, failed:0, reason:'no-owner' };
    var st = window.sb.storage.from(BUCKET), dir = oid + '/' + patientId, paths = [];
    try {
      for (var off = 0; off < 100000; off += 1000) {
        var r = await st.list(dir, { limit: 1000, offset: off });
        if (r.error) return { ok:false, removed:0, failed:0, reason: r.error.message || 'list_failed' };
        var got = (r.data || []).filter(function(f){ return f && f.id; });
        got.forEach(function(f){ paths.push(dir + '/' + f.name); });
        if ((r.data || []).length < 1000) break;
      }
    } catch (e) { return { ok:false, removed:0, failed:0, reason: (e && e.message) || 'list_failed' }; }
    return removePaths(st, paths);
  }
  async function removePaths(st, paths){
    var removed = 0, failed = 0;
    for (var j = 0; j < paths.length; j += 100) {
      var batch = paths.slice(j, j + 100);
      try { var r = await st.remove(batch); if (r.error) failed += batch.length; else removed += batch.length; }
      catch (e) { failed += batch.length; }
    }
    return { ok: failed === 0, removed: removed, failed: failed };
  }
  // M192: الملفاتُ اليتيمة (كائنٌ بلا صفّ، أقدمُ من ساعة) — تُعرض بعدّاد التخزين ويمسحها المالك بزرّ.
  async function cleanOrphans(){
    if (!window.sb) return { ok:false, removed:0, failed:0 };
    if (readOnly()) return { ok:false, removed:0, failed:0, reason:'read' };
    var r = await window.sb.rpc('my_storage_orphans');
    if (r.error) return { ok:false, removed:0, failed:0, reason:'rpc' };
    var paths = (r.data || []).map(function(x){ return typeof x === 'string' ? x : (x && (x.my_storage_orphans || x.name)); }).filter(Boolean);
    return removePaths(window.sb.storage.from(BUCKET), paths);
  }

  function humanSize(bytes){
    bytes = Number(bytes || 0);
    if (bytes < 1024) return bytes + ' B';
    if (bytes < 1024*1024) return (bytes/1024).toFixed(0) + ' KB';
    return (bytes/1024/1024).toFixed(1) + ' MB';
  }

  // M140 — purgeOwner: يمسح كل ملفات المستأجر الحالي من التخزين قبل حذف
  // الحساب من الإعدادات. التخطيط <uid>/<patient_id>/<file> (مستويان)؛ RLS
  // pf_delete_own تسمح للمالك بحذف مجلده. الحذف على دفعات 100. يُرجع
  // { ok, removed, failed } — أي فشل جزئي يُعلَن لا يُبلع (لا يُحذف الحساب
  // فوق ملفات باقية بصمت). صفر ملفات = نجاح.
  async function purgeOwner(uid, expected){
    if (!window.sb || !uid) return { ok:false, removed:0, failed:0, reason:'no-uid' };
    var st = window.sb.storage.from(BUCKET);
    var paths = [];
    try {
      var top = await st.list(uid, { limit: 1000 });
      if (top.error) return { ok:false, removed:0, failed:0, reason: top.error.message };
      var dirs = (top.data || []);
      for (var i = 0; i < dirs.length; i++) {
        var d = dirs[i];
        if (d.id) { paths.push(uid + '/' + d.name); continue; }   // file at top level (legacy)
        var sub = await st.list(uid + '/' + d.name, { limit: 1000 });
        if (sub.error) return { ok:false, removed:0, failed:0, reason: sub.error.message };
        (sub.data || []).forEach(function(f){ if (f.id) paths.push(uid + '/' + d.name + '/' + f.name); });
      }
    } catch(e) { return { ok:false, removed:0, failed:0, reason: (e && e.message) || 'list_failed' }; }
    // M142: القائمة تحت RLS قد تعود ناقصة بلا خطأ — إن عرفنا العددَ الحقيقي من القاعدة
    // فقائمةٌ أقصر منه تُوقف المحوَ قبل حذف أي ملف.
    if (typeof expected === 'number' && paths.length < expected) {
      return { ok:false, removed:0, failed:0, reason:'list_incomplete', listed: paths.length, expected: expected };
    }
    var removed = 0, failed = 0;
    for (var j = 0; j < paths.length; j += 100) {
      var batch = paths.slice(j, j + 100);
      try {
        var r = await st.remove(batch);
        if (r.error) failed += batch.length; else removed += batch.length;
      } catch(e) { failed += batch.length; }
    }
    return { ok: failed === 0, removed: removed, failed: failed };
  }

  /* ── M194 (v643): واردُ الأجهزة (SyDent Bridge) — صورٌ وصلت بلا طلبٍ مفتوح تحت {owner}/_inbox/… ── */
  async function inboxList(){
    if (!window.sb) return [];
    var r = await window.sb.from('bridge_inbox').select('*').order('captured_at', { ascending: false }).limit(100);
    return (r.error || !r.data) ? [] : r.data;
  }
  // إسنادٌ لمريض: نقلُ الكائن إلى مجلد المريض ثم صفُّ patient_documents ثم حذفُ صفِّ الوارد (الكائنُ أولاً — فشلُه يُجهض)
  async function assignInbox(item, patientId, opts){
    opts = opts || {};
    if (!window.sb || !item || !patientId) return { ok:false, reason:'no-row' };
    if (readOnly()) return { ok:false, reason:'read' };
    if (offline())  return { ok:false, reason:'offline' };
    var oid = await ownerId(); if (!oid) return { ok:false, reason:'no-owner' };
    var base = String(item.storage_path || '').split('/').pop() || ('capture-' + Date.now());
    var dest = oid + '/' + patientId + '/' + base;
    var mv = await window.sb.storage.from(BUCKET).move(item.storage_path, dest);
    if (mv.error) return { ok:false, reason:'storage', error: mv.error };
    var row = { owner_id: oid, patient_id: patientId, storage_path: dest, file_name: item.file_name || base, mime_type: item.mime_type,
                size_bytes: item.size_bytes || null, category: opts.category || (item.mime_type === 'application/dicom' ? 'xray' : 'xray'), uploaded_by: oid,
                source: 'clinic', note: 'التقاطٌ من الجهاز (SyDent Bridge) — أُسند من الوارد',
                taken_at: String(item.captured_at || '').slice(0, 10) || null };
    if (opts.teeth && opts.teeth.length) row.teeth = opts.teeth.slice();
    if (row.category === 'xray' && opts.xrayType) row.xray_type = opts.xrayType;
    var ins = await window.sb.from('patient_documents').insert(row).select().single();
    if (ins.error) {
      try { await window.sb.storage.from(BUCKET).move(dest, item.storage_path); } catch(e){}   // نعيده للوارد
      return { ok:false, reason: readOnly() ? 'read' : 'db', error: ins.error };
    }
    var del = await window.sb.from('bridge_inbox').delete().eq('id', item.id);
    return { ok:true, row: ins.data, inboxDeleted: !del.error };
  }
  async function dismissInbox(item){
    if (!window.sb || !item) return { ok:false, reason:'no-row' };
    if (readOnly()) return { ok:false, reason:'read' };
    if (offline())  return { ok:false, reason:'offline' };
    try { var st = await window.sb.storage.from(BUCKET).remove([item.storage_path]); if (st && st.error) return { ok:false, reason:'storage', error: st.error }; }
    catch(e){ return { ok:false, reason:'storage', error: e }; }
    var del = await window.sb.from('bridge_inbox').delete().eq('id', item.id);
    if (!del.error && window.logAudit) window.logAudit('patient.file_delete', { entityType: 'document', description: 'حذف صورة واردة من الجهاز بلا إسناد لمريض: ' + (item.file_name || String(item.storage_path || '').split('/').pop() || '') });
    return { ok: !del.error, error: del.error };
  }

  window.SyDentFiles = {
    BUCKET: BUCKET, CAT_LABELS: CAT_LABELS, XRAY_TYPES: XRAY_TYPES, LIMIT_XRAY: LIMIT_XRAY, LIMIT_STD: LIMIT_STD,
    upload: upload, list: list, countFor: countFor,
    signedUrl: signedUrl, signedUrls: signedUrls,
    remove: remove, purgeOwner: purgeOwner, compressImage: compressImage,
    isImage: isImage, humanSize: humanSize,
    check: check, isDicomName: isDicomName, usage: usage, fits: fits, humanBytes: humanBytes, message: message, usageHtml: usageHtml,
    updateMeta: updateMeta, purgePatient: purgePatient, cleanOrphans: cleanOrphans,
    inboxList: inboxList, assignInbox: assignInbox, dismissInbox: dismissInbox
  };
})();

/* ─────────────────────────────────────────────────────────────────────────
   SyDent — Offline / connectivity banner (self-contained, additive).
   Lets a clinic user tell "no internet" apart from "no data" by showing a
   slim banner when the device goes offline, auto-hiding when it returns.
   Touches no load/financial logic; pure navigator.onLine + online/offline.
   Fully guarded + idempotent — cannot break page behaviour.
   ───────────────────────────────────────────────────────────────────────── */
(function () {
  if (window.__sydentNetBanner) return;            // idempotent guard
  window.__sydentNetBanner = true;

  var BAR_ID = 'sydent-net-banner';
  var STYLE_ID = 'sydent-net-banner-style';

  function ensureStyle() {
    if (document.getElementById(STYLE_ID)) return;
    var st = document.createElement('style');
    st.id = STYLE_ID;
    st.textContent =
      '#' + BAR_ID + '{position:fixed;top:0;left:0;right:0;z-index:2147483000;' +
      'display:none;direction:rtl;font-family:inherit;font-size:14px;font-weight:600;' +
      'line-height:1.4;text-align:center;padding:8px 14px;color:#fff;' +
      'background:#c0392b;box-shadow:0 2px 8px rgba(0,0,0,.25);}';
    (document.head || document.documentElement).appendChild(st);
  }

  function ensureBar() {
    var bar = document.getElementById(BAR_ID);
    if (bar) return bar;
    ensureStyle();
    bar = document.createElement('div');
    bar.id = BAR_ID;
    bar.setAttribute('role', 'status');
    bar.setAttribute('aria-live', 'polite');
    bar.textContent =
      '\u26A0\uFE0F \u0644\u0627 \u064A\u0648\u062C\u062F \u0627\u062A\u0635\u0627\u0644 \u0628\u0627\u0644\u0625\u0646\u062A\u0631\u0646\u062A \u2014 ' +
      '\u0628\u0639\u0636 \u0627\u0644\u0628\u064A\u0627\u0646\u0627\u062A \u0642\u062F \u0644\u0627 \u062A\u0638\u0647\u0631 \u062D\u062A\u0649 \u064A\u0639\u0648\u062F \u0627\u0644\u0627\u062A\u0635\u0627\u0644';
    (document.body || document.documentElement).appendChild(bar);
    return bar;
  }

  function show() { try { ensureBar().style.display = 'block'; } catch (e) {} }
  function hide() { try { var b = document.getElementById(BAR_ID); if (b) b.style.display = 'none'; } catch (e) {} }
  function sync() { try { if (navigator && navigator.onLine === false) show(); else hide(); } catch (e) {} }

  function init() {
    try {
      window.addEventListener('online', hide);
      window.addEventListener('offline', show);
      sync();                                       // initial state on load
    } catch (e) {}
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }

  window.SyDentNet = { show: show, hide: hide, sync: sync };
})();

/* ══ SyDentAccountDelete:begin ══ (M142)
   مسارُ حذف الحساب نهائياً — مصدرٌ واحد للإعدادات وصفحة الاشتراك.
   الترتيب (لا يُحذف شيءٌ قبل نجاح ما قبله):
     1) إعادةُ التحقق بكلمة المرور (+ Turnstile)
     2) begin_account_wipe — نافذة 15 دقيقة يرى فيها الحسابُ المحجوب ملفاتِه ويحذفها
     3) العددُ الحقيقي من القاعدة → محوُ الملفات بشرط قائمةٍ كاملة → العددُ بعدها = صفر
     4) حذفٌ صريح للجداول الرئيسية حين يكون الحساب كاملاً فقط (غيره لا يكتب — RLS)
     5) delete_my_account — يمسح الباقي بالتسلسل (M140)، ثم تسجيل الخروج
   أيُّ فشلٍ بالخطوات 1–3 يعيد { ok:false, stage } ولم يُحذف من البيانات شيء
   (عدا ملفاتٍ حُذفت فعلاً إن فشلت الخطوة 3 بعد المحو — تُذكر بالرسالة).
   الواجهة (نافذة التأكيد والتوست والتحويل) مسؤوليةُ الصفحة. */
window.SyDentAccountDelete = (function () {
  'use strict';
  async function tryDelete(table, key, value, failures) {
    try {
      var res = await window.sb.from(table).delete().eq(key, value);
      if (res.error) { console.warn('wipe: ' + table + ' delete failed:', res.error); failures.push(table); }
    } catch (e) { console.warn('wipe: ' + table + ' delete threw:', e); failures.push(table); }
  }
  async function storageCount() {
    var r = await window.sb.rpc('my_storage_object_count');
    if (r.error || typeof r.data !== 'number') throw new Error((r.error && r.error.message) || 'count_failed');
    return r.data;
  }
  async function run(opts) {
    opts = opts || {};
    var sb = window.sb;
    if (!sb) return { ok: false, stage: 'init', message: 'الجلسة غير جاهزة — أعد تحميل الصفحة' };
    var ures = await sb.auth.getUser();
    var user = ures && ures.data && ures.data.user;
    if (!user) return { ok: false, stage: 'init', message: 'انتهت الجلسة — سجّل الدخول من جديد' };
    // 1) كلمة المرور
    var au = await sb.auth.signInWithPassword({ email: user.email, password: opts.password || '', options: { captchaToken: opts.captchaToken || '' } });
    if (au.error) {
      var cap = /captcha/i.test(au.error.message || '');
      return { ok: false, stage: 'auth', captcha: cap, message: cap ? 'تعذّر التحقق من الحماية، أعد المحاولة' : 'كلمة المرور غير صحيحة' };
    }
    var uid = user.id;
    // 2) نافذة المحو
    var w = await sb.rpc('begin_account_wipe');
    if (w.error) return { ok: false, stage: 'window', message: 'تعذّر بدء الحذف (' + (w.error.message || 'خطأ') + ') — لم يُحذف شيء، أعد المحاولة' };
    // 3) الملفات: عددٌ حقيقي → محوٌ بقائمةٍ كاملة → صفر
    var sub = window.SyDentSub;
    if (sub) sub.setWipe(true);
    try {
      var before;
      try { before = await storageCount(); }
      catch (e) { return { ok: false, stage: 'files', message: 'تعذّر عدّ ملفات المرضى — لم يُحذف شيء، أعد المحاولة' }; }
      if (before > 0) {
        if (!window.SyDentFiles || typeof window.SyDentFiles.purgeOwner !== 'function') {
          return { ok: false, stage: 'files', message: 'وحدة الملفات غير محمّلة — لم يُحذف شيء، أعد تحميل الصفحة' };
        }
        var pr = await window.SyDentFiles.purgeOwner(uid, before);
        if (!pr.ok) {
          var why = pr.reason === 'list_incomplete' ? ('القائمة ناقصة ' + pr.listed + ' من ' + pr.expected) : (pr.reason || (pr.failed + ' ملف'));
          return { ok: false, stage: 'files', message: 'تعذّر حذف ملفات المرضى من التخزين (' + why + ') — لم يُحذف الحساب، أعد المحاولة' };
        }
      }
      var after;
      try { after = await storageCount(); }
      catch (e) { return { ok: false, stage: 'files', message: 'تعذّر التحقق من حذف الملفات — لم يُحذف الحساب، أعد المحاولة' }; }
      if (after !== 0) return { ok: false, stage: 'files', message: 'بقي ' + after + ' ملف بالتخزين — لم يُحذف الحساب، أعد المحاولة' };
    } finally {
      if (sub) sub.setWipe(false);
    }
    // 4) الجداول الرئيسية — للحساب الكامل وحده
    var failures = [];
    var lvl = sub ? sub.level() : null;
    if (!lvl || lvl === 'full') {
      await tryDelete('teeth_status',    'doctor_id', uid, failures);
      await tryDelete('ledger_payments', 'doctor_id', uid, failures);
      await tryDelete('ledger_sessions', 'doctor_id', uid, failures);
      await tryDelete('appointments',    'doctor_id', uid, failures);
      await tryDelete('patients',        'doctor_id', uid, failures);
    }
    // 5) الحساب نفسه
    var del = await sb.rpc('delete_my_account');
    /* حسابٌ حُذف: لا يبقى له شيء على الجهاز — الطابور أيضاً (لن يُرفع لأحد) */
    try { if (!del.error && window.SyDentOffline) window.SyDentOffline.wipe(); } catch (e) {}
    try { await sb.auth.signOut(); } catch (e) {}
    if (del.error) {
      console.error('RPC delete error:', del.error);
      return { ok: true, pendingAccount: true, failures: failures };
    }
    return { ok: true, pendingAccount: false, failures: failures };
  }
  return { run: run };
})();
/* ══ SyDentAccountDelete:end ══ */

/* ─────────────────────────────────────────────────────────────────────────
   SyDent Offline — توصيل التصريف + شارة المزامنة (PWA Phase 2)
   يصرّف طابور المواعيد المكتوبة offline عند عودة النت (حدث online + بعد
   التحميل + دورياً كل 60ث ما دام في معلّق) ويعرض شارة كهرمانية «⏳ بانتظار
   المزامنة: N»؛ نقرُها يفتح نافذة «عمليات لم تُرفع» إن وُجد ما رفضه الخادم. الترويسات تُبنى بجلسة اللحظة (getSession يجدّد التوكن).
   محروس بالكامل + idempotent — لا يمس أي سلوك قائم.
   ───────────────────────────────────────────────────────────────────────── */
(function () {
  if (window.__sydentSyncWire) return;            /* idempotent guard */
  window.__sydentSyncWire = true;
  if (!window.SyDentOffline) return;

  var BADGE_ID = 'sydent-sync-badge';

  function ensureBadge() {
    var el = document.getElementById(BADGE_ID);
    if (el) return el;
    el = document.createElement('div');
    el.id = BADGE_ID;
    el.setAttribute('role', 'status');
    el.style.cssText =
      'position:fixed;bottom:14px;inset-inline-start:14px;z-index:99990;' +
      'display:none;direction:rtl;font-family:inherit;font-size:13px;font-weight:700;' +
      'padding:8px 14px;border-radius:10px;cursor:pointer;color:#1f2937;' +
      'background:#fde68a;border:1px solid #d97706;box-shadow:0 4px 14px rgba(0,0,0,.25);';
    el.title = 'اضغط لمحاولة المزامنة الآن';
    el.onclick = function () { try { openSyncReview(); } catch (e) {} };
    (document.body || document.documentElement).appendChild(el);
    return el;
  }

  function syncNow() {
    try {
      window.SyDentOffline.drain().then(function (r) {
        if (r && r.paused === 'subscription' && typeof window.showToast === 'function') {
          window.showToast('⏸ المزامنة متوقفة حتى تجديد الاشتراك — لن يُحذف شيء مما سجّلته', true);
        }
      });
    } catch (e) {}
  }

  /* ── نافذة «عمليات لم تُرفع» ─────────────────────────────────────────────
     عملية رفضها الخادم كانت تظهر رقماً بالشارة بلا أي وسيلة لمعرفة ما هي. الآن
     نقرُ الشارة يعرضها (النوع · التاريخ · المبلغ · المريض · السبب) مع إعادة المحاولة
     أو الحذف — بعُدّة النوافذ الموحّدة (SyDialog). بلا عمليات فاشلة = مزامنة فورية
     كما كان. الأرقام والتواريخ معزولة الاتجاه؛ اسم المريض بسطرٍ مستقل (بيانات لا تُترجَم). */
  function iso(v) { return '\u2068' + v + '\u2069'; }
  function hhmm(t) { return String(t || '').slice(0, 5); }
  function stamp(ms) {
    try {
      var d = new Date(ms), p = function (n) { return (n < 10 ? '0' : '') + n; };
      return d.getFullYear() + '-' + p(d.getMonth() + 1) + '-' + p(d.getDate()) + ' ' + p(d.getHours()) + ':' + p(d.getMinutes());
    } catch (e) { return ''; }
  }
  function opLabel(op) {
    var r = op.row || {};
    if (op.table === 'ledger_payments') {
      return 'دفعة' + (r.amount != null ? ' · ' + iso(r.amount) + ' ' + (r.currency === 'USD' ? '$' : 'ل.س') : '') +
        (r.date ? ' · ' + iso(r.date) : '');
    }
    if (op.table === 'patients') return op.method === 'POST' ? 'مريض جديد' : 'تعديل بطاقة مريض';
    if (op.kind === 'session-note') return 'تعديل ملاحظة جلسة';   /* 25/11: ملاحظةُ جلسةٍ بلا اتصال (الوحدةُ تسمّي النوع) */
    var kind = op.method === 'POST' ? 'موعد جديد' : (op.method === 'DELETE' ? 'حذف موعد' : 'تعديل موعد');
    var when = r.date ? ' · ' + iso(r.date + (r.time ? ' ' + hhmm(r.time) : '')) : '';
    return kind + when;
  }
  function opReason(op) {
    var e = op.lastError || '', why;
    var pat = op.table === 'patients', note = op.kind === 'session-note';
    if (e === 'CONFLICT changed') return pat ? 'عُدّلت بطاقة المريض من جهاز آخر بعد تعديلك' : (note ? 'عُدّلت ملاحظة الجلسة من جهاز آخر بعد تعديلك' : 'عُدّل الموعد من جهاز آخر بعد تعديلك');
    if (e === 'CONFLICT gone') return pat ? 'حُذف المريض من جهاز آخر' : (note ? 'حُذفت الجلسة من جهاز آخر' : 'حُذف الموعد من جهاز آخر');
    if (e.indexOf('23503') !== -1) why = 'السجل المرتبط بها حُذف من جهاز آخر';
    else if (e.indexOf('23505') !== -1) why = 'تتعارض مع سجل موجود على الخادم';
    else if (e.indexOf('HTTP 403') !== -1 || e.indexOf('42501') !== -1) why = 'لا صلاحية لتنفيذها';
    else if (e.indexOf('HTTP 4') !== -1) why = 'رفض الخادم بياناتها';
    else why = 'تعذّر رفعها';
    var code = /HTTP \d+(?: · [0-9A-Z]{5})?/.exec(e);
    return why + (code ? ' ' + iso('(' + code[0] + ')') : '');
  }
  function opWho(op) {
    var r = op.row || {};
    return r.patient_name || op.who || (op.table === 'patients' ? r.name : '') || '';
  }
  function openSyncReview() {
    var O = window.SyDentOffline, D = window.SyDialog;
    if (!O.outboxList || !D || typeof D.choose !== 'function') { syncNow(); return Promise.resolve(); }
    /* النقر يرفع أولاً ما يمكن رفعه (كما كان)، ثم يعرض ما بقي: المرفوض «والمنتظر» معاً —
       كان المنتظر رقماً بالشارة فقط، فلا يُعرَف ما الذي سُجّل بلا اتصال ولا يمكن التراجع عنه. */
    var offline = !!(window.navigator && window.navigator.onLine === false);
    var pre = offline ? Promise.resolve(null) : O.drain().catch(function () { return null; });
    return pre.then(function (r) {
      try {
        if (r && typeof window.showToast === 'function') {
          if (r.paused === 'subscription') window.showToast('⏸ المزامنة متوقفة حتى تجديد الاشتراك — لن يُحذف شيء مما سجّلته', true);
          else if (r.synced > 0) window.showToast('✅ تمت مزامنة ' + r.synced + ' عملية بنجاح', false);
        }
      } catch (e) {}
      return O.outboxList();
    }).then(function (ops) {
      var isBad = function (o) { return o.status === 'failed'; };
      var all = ops.filter(function (o) { return o.table !== 'audit_log'; });
      var bad = all.filter(isBad).concat(all.filter(function (o) { return !isBad(o); }));   /* المرفوض أولاً */
      if (!bad.length) return;
      var anyBad = bad.some(isBad);
      return D.choose({
        title: 'عمليات لم تُرفع',
        message: anyBad
          ? 'سُجّلت بلا اتصال ورفضها الخادم عند الرفع. اختر عملية لإعادة المحاولة أو لحذفها.'
          : 'سُجّلت بلا اتصال وتُرفع تلقائياً عند عودة الإنترنت.',
        choices: bad.map(function (o) {
          var nm = opWho(o);
          return { label: (isBad(o) ? '⚠️ ' : '⏳ ') + opLabel(o), sub: nm ? String(nm) : (isBad(o) ? opReason(o) : 'بانتظار الرفع') };
        }),
        cancelText: 'إغلاق'
      }).then(function (i) {
        if (i == null || !bad[i]) return;
        var op = bad[i], nm = opWho(op);
        /* الخيارات حسب الحالة: منتظرة = حذف فقط (ترفع وحدها) · تعارض «عُدّل» = تطبيق تعديلي أو
           ترك نسخة الخادم · «حُذف» = لا شيء يُطبَّق عليه · غير ذلك = إعادة المحاولة أو الحذف */
        var acts = !isBad(op)
          ? [{ k: 'drop', label: 'حذف العملية', sub: 'تُحذف من هذا الجهاز ولا تُرفع' }]
          : op.lastError === 'CONFLICT changed'
          ? [{ k: 'force', label: 'تطبيق تعديلي', sub: 'يُكتب فوق ما عُدّل من الجهاز الآخر' },
             { k: 'drop', label: 'حذف العملية', sub: op.table === 'patients' ? 'تبقى البطاقة كما هي على الخادم' : (op.kind === 'session-note' ? 'تبقى ملاحظة الجلسة كما هي على الخادم' : 'يبقى الموعد كما هو على الخادم') }]
          : op.lastError === 'CONFLICT gone'
            ? [{ k: 'drop', label: 'حذف العملية', sub: 'تُحذف من هذا الجهاز ولا تُرفع' }]
            : [{ k: 'retry', label: 'إعادة المحاولة', sub: 'تُرفع الآن من جديد' },
               { k: 'drop', label: 'حذف العملية', sub: 'تُحذف من هذا الجهاز ولا تُرفع' }];
        return D.choose({
          title: opLabel(op),
          message: (nm ? String(nm) + '\n' : '') + (isBad(op) ? opReason(op) : 'بانتظار الرفع') + '\n' + 'سُجّلت' + ' ' + iso(stamp(op.createdAt)),
          choices: acts.map(function (x) { return { label: x.label, sub: x.sub }; }),
          cancelText: 'إغلاق'
        }).then(function (ai) {
          var a = (ai == null || !acts[ai]) ? null : acts[ai].k;
          if (a === 'retry' || a === 'force') {
            return O.outboxRetry(op.id, a === 'force').then(function (r) {
              if (typeof window.showToast !== 'function') return;
              if (r && r.synced > 0) window.showToast('✅ تم رفع العملية', false);
              else window.showToast('⚠️ لم تُرفع العملية — ما زال الخادم يرفضها', true);
            });
          }
          if (a === 'drop') {
            return D.confirm({ title: 'حذف العملية', message: 'حذف هذه العملية نهائياً؟ لن تُرفع إلى الخادم.', danger: true, confirmText: 'حذف' })
              .then(function (yes) {
                if (!yes) return;
                return O.outboxDiscard(op.id).then(function () {
                  if (typeof window.showToast === 'function') window.showToast('حُذفت العملية', false);
                });
              });
          }
        });
      });
    }).catch(function () { syncNow(); });
  }

  /* ── حارس الخروج: عمليات سُجّلت بلا اتصال ولم تُرفع ────────────────────────
     يحاول رفعها أولاً إن كان الاتصال قائماً (مسقوف بـ8ث)، وما بقي يُسأل عنه
     صاحبه: الخروج لا يحذفها — تبقى على الجهاز معزولةً بحسابه وتُرفع عند دخوله
     من جديد. يعيد true للمتابعة و false للبقاء؛ أي خلل داخلي = متابعة (لا حبس). */
  function pendingCount() {
    return window.SyDentOffline.outboxList().then(function (ops) {
      return ops.filter(function (o) { return o.table !== 'audit_log'; }).length;
    });
  }
  function beforeLogout() {
    try {
      var O = window.SyDentOffline;
      if (!O || !O.outboxList) return Promise.resolve(true);
      return pendingCount().then(function (n) {
        if (!n) return true;
        var tryDrain = (window.navigator && window.navigator.onLine === false) ? Promise.resolve()
          : Promise.race([O.drain().catch(function () {}), new Promise(function (r) { setTimeout(r, 8000); })]);
        return tryDrain.then(pendingCount).then(function (left) {
          if (!left) return true;
          var D = window.SyDialog;
          if (!D || typeof D.confirm !== 'function') return true;
          return D.confirm({
            title: 'عمليات لم تُرفع بعد',
            message: 'لديك عمليات سُجّلت بلا اتصال ولم تُرفع إلى الخادم بعد.\n' +
                     'الخروج لا يحذفها: تبقى محفوظة على هذا الجهاز وتُرفع تلقائياً عند دخولك بهذا الحساب من جديد.',
            confirmText: 'خروج', cancelText: 'البقاء', danger: true
          }).then(function (yes) { return !!yes; });
        });
      }).catch(function () { return true; });
    } catch (e) { return Promise.resolve(true); }
  }
  window.SyDentSyncGuard = { beforeLogout: beforeLogout };

  function renderBadge(pending, failed) {
    try {
      var el = ensureBadge();
      var n = (pending || 0) + (failed || 0);
      if (n <= 0) { el.style.display = 'none'; return; }
      var paused = !!(window.SyDentOffline.isPausedForSubscription && window.SyDentOffline.isPausedForSubscription());
      el.textContent = '⏳ بانتظار المزامنة: ' + n +
        (failed ? ' · ⚠️ ' + failed + ' تحتاج مراجعة' : '') +
        (paused ? ' · ⏸ بانتظار تجديد الاشتراك' : '');
      el.style.display = 'block';
    } catch (e) {}
  }

  async function getAuthHeaders() {
    var h = { apikey: (window.sb && window.sb.supabaseKey) || 'sb_publishable_UYcgZI4CE--gwIevdEPttg_ytxevCUN' };
    try {
      var s = await window.sb.auth.getSession();
      var t = s && s.data && s.data.session && s.data.session.access_token;
      if (t) h['Authorization'] = 'Bearer ' + t;
    } catch (e) {}
    return h;
  }

  function drainAndReport() {
    try {
      window.SyDentOffline.drain().then(function (r) {
        if (!r) return;
        if (r.logs) r = { synced: r.synced - r.logs.synced, failed: r.failed - r.logs.failed };
        try {
          if (r.synced > 0 && typeof window.showToast === 'function') {
            window.showToast('✅ تمت مزامنة ' + r.synced + ' عملية بنجاح', false);
          }
          if (r.failed > 0 && typeof window.showToast === 'function') {
            window.showToast('⚠️ ' + r.failed + ' عملية لم تُرفع — اضغط شارة المزامنة للمراجعة', true);
          }
        } catch (e) {}
      });
    } catch (e) {}
  }

  function init() {
    try {
      if (!window.sb) return;                     /* المكتبة غائبة (offline بلا كاش CDN) */
      window.SyDentOffline.configureDrain(getAuthHeaders, function (recs) {
        /* Phase 2.1: دفعات وصلت السيرفر — التوزيع (FIFO/splits) يبقى online
           حصراً بمسارات الصفحة القائمة: نبثّ حدثاً ليكمله بروفايل المريض
           المفتوح فوراً، وإلا فself-heal عند أول فتح. صفر منطق مالي هنا. */
        try {
          var pids = [];
          (recs || []).forEach(function (r) {
            if (!r || r.table !== 'ledger_payments' || r.method !== 'POST') return;
            try {
              var b = JSON.parse(r.body || 'null');
              var rows = Array.isArray(b) ? b : [b];
              rows.forEach(function (row) {
                if (row && row.patient_id && pids.indexOf(row.patient_id) === -1) pids.push(row.patient_id);
              });
            } catch (e) {}
          });
          if (!pids.length) return;
          try {
            if (typeof window.showToast === 'function') {
              window.showToast('💰 تمت مزامنة الدفعات — يكتمل التوزيع عند فتح ملف المريض', false);
            }
          } catch (e) {}
          try {
            document.dispatchEvent(new CustomEvent('sydent-payments-synced', { detail: { patientIds: pids } }));
          } catch (e) {}
        } catch (e) {}
      });
      window.SyDentOffline.onOutboxChange(renderBadge);
      /* الـWorker استيقظ بـsync ووجد هذا التبويب مفتوحاً ⇒ الرفع من هنا (كل القواعد هنا) */
      try {
        if (window.navigator.serviceWorker) {
          window.navigator.serviceWorker.addEventListener('message', function (ev) {
            if (ev && ev.data && ev.data.type === 'DRAIN_OUTBOX') drainAndReport();
          });
        }
      } catch (eSw) {}
      window.addEventListener('online', function () { setTimeout(drainAndReport, 1200); });
      setTimeout(drainAndReport, 3000);           /* بعد الإقلاع — يلتقط بقايا جلسة سابقة */
      /* prefetch بطاقات مرضى اليوم — خلفي هادئ، مرة/يوم، بعد استقرار الصفحة */
      setTimeout(function () {
        try { window.SyDentOffline.prefetchToday(); } catch (e) {}
      }, 8000);
      setInterval(function () {
        if (window.navigator && window.navigator.onLine !== false) drainAndReport();
      }, 60000);
    } catch (e) {}
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();

/* ═══════════════ SyDentFlags — أعلام المريض الملوّنة (M148 · v414) ═══════════════
   مصدرٌ واحد للتعريف الافتراضي والتعقيم والرسم — تستهلكه بطاقة المريض وقائمة المرضى
   والإعدادات (لا مرايا). إداريةٌ بحتة، منفصلة عن medical_flags (M87)، ولا تدخل أي حساب.
   التعريف: clinic_settings.patient_flag_defs = [{k,label,tone}] ≤ 8 · NULL ⇒ DEFAULTS.
   المريض:  patients.flags = [k,…] · مفتاحٌ حُذف تعريفُه يُهمَل عرضاً (صفر ترحيل).
   الألوان نغماتُ theme.css القائمة حصراً (حارس الألوان: لا لون محفور جديد).
   XSS: التسمية نصٌّ حرّ من صاحب العيادة ⇒ تُهرَّب دائماً هنا؛ النغمة من قائمةٍ مغلقة. */
(function () {
  var TONES = ['yellow', 'orange', 'red', 'purple', 'blue', 'cyan', 'green', 'lime', 'gray'];
  var TONE_LABELS = { yellow: 'أصفر', orange: 'برتقالي', red: 'أحمر', purple: 'بنفسجي', blue: 'أزرق', cyan: 'سماوي', green: 'أخضر', lime: 'ليموني', gray: 'رمادي' };
  var MAX = 8, MAX_LABEL = 24;
  var DEFAULTS = [
    { k: 'vip',  label: '⭐ VIP',               tone: 'yellow' },
    { k: 'late', label: '⏰ يتأخّر عن مواعيده', tone: 'orange' },
    { k: 'care', label: '🤝 عناية خاصة',        tone: 'blue' }
  ];
  function esc(s) {
    return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');
  }
  function has(o, k) { return Object.prototype.hasOwnProperty.call(o, k); }
  /* تعقيمٌ صارم: مفتاح [a-z][a-z0-9_]{0,15} فريد (يبدأ بحرف ⇒ لا __proto__) · تسمية مقصوصة غير فارغة · نغمة من القائمة. */
  function sanitizeDefs(arr) {
    if (!Array.isArray(arr)) return [];
    var out = [], seen = {};
    for (var i = 0; i < arr.length && out.length < MAX; i++) {
      var d = arr[i];
      if (!d || typeof d !== 'object') continue;
      var k = String(d.k == null ? '' : d.k);
      var label = String(d.label == null ? '' : d.label).replace(/\s+/g, ' ').trim().slice(0, MAX_LABEL);
      if (!/^[a-z][a-z0-9_]{0,15}$/.test(k) || has(seen, k) || !label) continue;
      seen[k] = true;
      out.push({ k: k, label: label, tone: TONES.indexOf(d.tone) >= 0 ? d.tone : 'gray' });
    }
    return out;
  }
  function effectiveDefs(raw) {
    var d = sanitizeDefs(raw);
    return d.length ? d : DEFAULTS.map(function (x) { return { k: x.k, label: x.label, tone: x.tone }; });
  }
  function sanitizeFlags(flags, defs) {
    if (!Array.isArray(flags)) return [];
    var ok = {}; (defs || []).forEach(function (d) { ok[d.k] = true; });
    var out = [], seen = {};
    flags.forEach(function (k) { k = String(k); if (has(ok, k) && !has(seen, k)) { seen[k] = true; out.push(k); } });
    return out;
  }
  /* بترتيب التعريف لا ترتيب التخزين — ثابتٌ بصرياً عبر المرضى. */
  function chipsHtml(flags, defs, cls) {
    var sel = sanitizeFlags(flags, defs);
    if (!sel.length) return '';
    return (defs || []).filter(function (d) { return sel.indexOf(d.k) >= 0; }).map(function (d) {
      return '<span class="pt-flag cbadge tone tone-' + d.tone + (cls ? ' ' + cls : '') + '">' + esc(d.label) + '</span>';
    }).join('');
  }
  function newKey(defs) {
    var used = {}; (defs || []).forEach(function (d) { used[d.k] = true; });
    for (var i = 1; i < 1000; i++) { var k = 'f' + i; if (!has(used, k)) return k; }
    return 'f' + Date.now().toString(36).slice(-6);
  }
  var _cache = null, _cacheUid = null;
  /* قبل M148 (42703/PGRST204) أو أي خطأ ⇒ الافتراضي بصمت — العرضُ لا يتعطّل لأجل وسم. */
  async function load(uid, force) {
    if (!force && _cache && _cacheUid === uid) return _cache;
    var defs = effectiveDefs(null);
    try {
      if (window.sb && uid) {
        var r = await window.sb.from('clinic_settings').select('patient_flag_defs').eq('owner_id', uid).maybeSingle();
        if (!r.error && r.data) defs = effectiveDefs(r.data.patient_flag_defs);
      }
    } catch (e) {}
    _cache = defs; _cacheUid = uid;
    return defs;
  }
  function setCache(uid, raw) { _cache = effectiveDefs(raw); _cacheUid = uid; return _cache; }
  window.SyDentFlags = { TONES: TONES, TONE_LABELS: TONE_LABELS, MAX: MAX, MAX_LABEL: MAX_LABEL, DEFAULTS: DEFAULTS,
    sanitizeDefs: sanitizeDefs, effectiveDefs: effectiveDefs, sanitizeFlags: sanitizeFlags, chipsHtml: chipsHtml,
    newKey: newKey, load: load, setCache: setCache, esc: esc };
})();

/* ═══════════════ SyDentApptDead — «الموعد لم يعد يحمل بنوده» (v415) ═══════════════
   مصدرٌ واحد لبطاقة المريض وصفحة المواعيد: بندٌ مخطّط مربوط بموعدٍ ملغى/فائت/مكتمل/
   خرج مريضه (أو ماضٍ سُجّل فيه حضور) لم يعد «مجدولاً» فعلاً — يعود «بلا زيارة» ويُعرض
   للجدولة من جديد. الموعد المخطّط بلا تاريخ والقادم والماضي غير المحسوم = حيّ.
   يطابق تصنيف ppApptBucket (cancelled · missed · attended) — يُبرهَن بالمثبت. */
/* DeepCode #13 (v559): صيغةُ تخزينٍ واحدة لأرقام الهواتف (نمط Dentally: يُوحَّد الرقمُ تلقائياً) —
   أرقامٌ عربية-هندية ⇒ لاتينية (كان «+٤٩…» يُعرض مقلوباً) · فواصل/مسافات تُحذف · +963/00963/963 ⇒ 0… محلي ·
   9 خانات تبدأ بـ9 ⇒ 0… · دوليٌّ آخر ⇒ +أرقام. لا يُرفض شيء: tidy لا يُتلف ما لا يفهمه (بلا أرقام ⇒ كما هو)، وisPlausible
   للتنبيه الخفيف فقط. التكرارُ لا يُمنع أبداً (العائلة على رقمٍ واحد — قرار المالك 30 أيلول). */
window.SyDentPhone = (function () {
  function tidy(raw) {
    var s = String(raw == null ? '' : raw).trim();
    if (!s) return '';
    s = s.replace(/[\u0660-\u0669]/g, function (c) { return String(c.charCodeAt(0) - 0x0660); })
         .replace(/[\u06F0-\u06F9]/g, function (c) { return String(c.charCodeAt(0) - 0x06F0); });
    var d = s.replace(/\D/g, '');
    if (!d) return s;
    var intl = s.charAt(0) === '+' || d.indexOf('00') === 0;
    if (intl) {
      var n = (s.charAt(0) === '+') ? d : d.slice(2);
      return n.indexOf('963') === 0 ? '0' + n.slice(3) : '+' + n;
    }
    if (d.indexOf('963') === 0 && d.length === 12) return '0' + d.slice(3);
    if (d.charAt(0) === '9' && d.length === 9) return '0' + d;
    return d;
  }
  function isPlausible(t) {
    t = String(t || '');
    return /^09\d{8}$/.test(t) || /^0[1-8]\d{7,8}$/.test(t) || /^\+\d{8,15}$/.test(t);
  }
  return { tidy: tidy, isPlausible: isPlausible };
})();
/* DeepCode #11 (v558): تعريفٌ واحد لـ«مواعيد اليوم» بكل الأسطح (شارةُ القائمة · بطاقةُ اللوحة · سطرُ «لديك … موعد»):
   الموعدُ يُعدّ ما لم يُلغَ أو يُكسر أو يُسجَّل «لم يحضر» — كان الشريطُ الجانبي واللوحة يعدّان كلَّ الصفوف فتختلف الأرقام
   عن بطاقة الغد وملخّص الأمس اللذين يستثنيانها. المنجَزُ اليوم يبقى معدوداً (حدث اليوم فعلاً). */
window.SyDentApptLive = function (a) {
  if (!a) return false;
  var st = a.status || '';
  return st !== 'cancelled' && st !== 'broken' && st !== 'no_show';
};
window.SyDentApptDead = function (a, today) {
  if (!a) return false;
  if (a.is_planned === true || !a.date) return false;
  var st = a.status || '';
  if (st === 'cancelled' || st === 'no_show' || st === 'broken' || st === 'completed') return true;
  if (a.dismissed_at) return true;
  var d = String(a.date).slice(0, 10);
  return d < today && !!(a.arrived_at || a.seated_at);
};

/* ═══ SyDT (v477) — مُنسّقُ التاريخ والوقت الموحّد للمنصة ═══════════════════════════
   طلب المالك (21 أيلول 2026): «وحّد التاريخ… خلّيه بس أرقام… ولازم نضيف وقت مو بس تاريخ».
   مصدرٌ واحد لكل الصفحات بدل مُنسّقاتٍ محلية بأسماء أشهرٍ مختلفة (ar-EG «يوليو» مقابل «تموز»…).
     SyDT.numDate(v)  'YYYY-MM-DD' ⇒ d/m/yyyy نصّياً بلا Date (لا انزياح توقيت) ·
                      طابعٌ زمني (timestamptz/Date) ⇒ يومُه المحلي d/m/yyyy
     SyDT.time12(v)   'HH:MM[:SS]' أو طابعٌ زمني ⇒ hh:mm AM|PM (صيغةُ المواعيد). طابعٌ عند منتصف
                      ليل UTC بالضبط = يومٌ حُفظ بلا وقت ⇒ فارغ (لا نخترع وقتاً)
     SyDT.hm(v)       طابعٌ زمني ⇒ 'HH:mm' محلي لحقول <input type="time">
     SyDT.nowHM()     الآن 'HH:mm'
     SyDT.cell(d, t)  HTML «التاريخ وتحته الوقتُ أصغر» (.dt-cell بـtheme.css)؛ t اختياري — إن غاب
                      وكان d طابعاً زمنياً أُخذ وقتُه منه. كلُّ نصٍّ مُهرَّب.
     SyDT.cellRec(ymd, ts) لسجلٍّ تاريخُه يومٌ (DATE) ووقتُه وقتُ تسجيله (created_at): يُعرض الوقت
                      فقط إن سُجّل بيومه نفسه — المُدخلُ بتاريخٍ سابق يُعرض تاريخُه وحده.          */
window.SyDT = (function () {
  function p2(n) { return (n < 10 ? '0' : '') + n; }
  function isYmd(v) { return typeof v === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(v); }
  function asDate(v) {
    if (v instanceof Date) return isNaN(v.getTime()) ? null : v;
    if (typeof v !== 'string' || !v || isYmd(v)) return null;
    var d = new Date(v); return isNaN(d.getTime()) ? null : d;
  }
  function numDate(v) {
    if (isYmd(v)) { var m = v.split('-'); return parseInt(m[2], 10) + '/' + parseInt(m[1], 10) + '/' + m[0]; }
    var d = asDate(v); return d ? (d.getDate() + '/' + (d.getMonth() + 1) + '/' + d.getFullYear()) : '';
  }
  // v485: الوقتُ معزولُ الاتجاه (LRI…PDI) — داخل نصٍّ عربي كان «02:32 PM» يُرسم «PM 02:32» (لقطة الأدمن)
  function fmt12(h, mi) { var ap = h < 12 ? 'AM' : 'PM', h12 = h % 12 || 12; return '\u2066' + p2(h12) + ':' + p2(mi) + ' ' + ap + '\u2069'; }
  function hasTime(d) { return !(d.getUTCHours() === 0 && d.getUTCMinutes() === 0 && d.getUTCSeconds() === 0 && d.getUTCMilliseconds() === 0); }
  function time12(v) {
    var m = typeof v === 'string' && /^(\d{1,2}):(\d{2})(?::\d{2})?$/.exec(v);
    if (m) return fmt12(parseInt(m[1], 10), parseInt(m[2], 10));
    var d = asDate(v); return (d && hasTime(d)) ? fmt12(d.getHours(), d.getMinutes()) : '';
  }
  function hm(v) { var d = asDate(v); return (d && hasTime(d)) ? p2(d.getHours()) + ':' + p2(d.getMinutes()) : ''; }
  function nowHM() { var d = new Date(); return p2(d.getHours()) + ':' + p2(d.getMinutes()); }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function cell(d, t) {
    var dd = numDate(d); if (!dd) return '—';
    var tt = time12(t === undefined ? d : t);
    return '<span class="dt-cell"><span class="ltr-val">' + esc(dd) + '</span>'
      + (tt ? '<span class="dt-time ltr-val">' + esc(tt) + '</span>' : '') + '</span>';
  }
  function localYmd(d) { return d.getFullYear() + '-' + p2(d.getMonth() + 1) + '-' + p2(d.getDate()); }
  function cellRec(day, ts) {
    // v481: اليومُ قد يكون طابعاً زمنياً (lab_orders.date_sent timestamptz): إن حمل وقتَه الحقيقي عُرض،
    //       وإلا (يومٌ حُفظ عند منتصف ليل UTC) عومل يوماً وأُخذ وقتُ التسجيل إن كان بيومه.
    var dd = asDate(day);
    if (dd && hasTime(dd)) return cell(day);
    var ymd = isYmd(day) ? day : (dd ? localYmd(dd) : '');
    var d = asDate(ts);
    var same = !!(d && ymd && localYmd(d) === ymd);
    return cell(ymd || day, same ? ts : null);
  }
  return { numDate: numDate, time12: time12, hm: hm, nowHM: nowHM, cell: cell, cellRec: cellRec };
})();

/* ═══ SySlots (v484) — طيُّ خاناتِ أزرار الصفوف غير المستعملة بالجدول كله ═══════════════
   طلب المالك (لقطتا الجلسات والمدفوعات: «راجع… وتأكّد إنو كل شي نظيف»): خاناتُ .sy-slots الثابتة
   تركت عموداً فارغاً حين لا يستعمل أيُّ صفٍّ خانته (جلساتٌ كلُّها منجزة ⇒ خانةُ «إكمال» فراغٌ عريض).
   العارضُ يكتب القالبَ '__SY_SLOTS__' في style الحاوية و data-span-if="N" على زرٍّ يمتدّ فوق خانة N
   إن غابت بصفّه؛ ثم SySlots.finalize(html, {1:'84px', 2:'78px', …}) على HTML الجدول كله:
     · القالب = الخاناتُ المستعملة فعلاً بأيّ صفّ (يُكشف من data-slot بالـHTML نفسه) بترتيبها
     · data-span-if="N" ⇒ data-span="2" إن كانت الخانة N بالقالب، وإلا يُحذف (لا امتدادَ فوق خانةٍ مطويّة). */
window.SySlots = {
  finalize: function (html, widths) {
    html = String(html || '');
    var used = {};
    Object.keys(widths).forEach(function (k) { used[k] = html.indexOf('data-slot="' + k + '"') >= 0; });
    var tpl = Object.keys(widths).sort().filter(function (k) { return used[k]; })
      .map(function (k) { return '[s' + k + '] ' + widths[k]; }).join(' ');
    html = html.split('__SY_SLOTS__').join(tpl);
    return html.replace(/ data-span-if="(\d)"/g, function (_, n) { return used[n] ? ' data-span="2"' : ''; });
  }
};

/* ═══════════════ SyLive — التحديثُ اللحظي لكل التطبيق (M185 · v623) ═══════════════
   طلبُ المالك: «أي شي بدو تحديث صلحه وخليه لحظي». مصدرٌ واحد: كلُّ صفحةٍ تعلن الجداولَ التي تهمّها ودالّةَ
   إعادة التحميل التي ترسم بنفسها؛ SyLive يفتح قناةَ Realtime واحدة مفلترةً بالعيادة (أو بالمريض) ويستدعيها.
   • التجميع: تغييراتٌ متتالية ⇒ إعادةُ تحميلٍ واحدة بعد هدوء DEBOUNCE_MS.
   • لا يُعاد الرسمُ أبداً والمستخدمُ يكتب أو نافذةٌ/حوارٌ مفتوح أو سحبٌ جارٍ — التحديثُ يُحفظ ويُطبَّق عند الإغلاق.
   • الحذف: Supabase لا يفلتر أحداثَ DELETE ولا تحمل إلا المعرّف ⇒ لا إعادةَ تحميل إلا إن كان المعرّفُ معروضاً.
   • الأرضية: انقطاعُ القناة ⇒ فحصٌ كل POLL_MS؛ العودةُ للتبويب بعد غياب ⇒ لحاق؛ عودةُ الشبكة ⇒ لحاق (نمطُ v585).
   • العزلُ بين العيادات: RLS لكل مشترك + فلترُ عمود المالك (tenantOf) — الجداولُ مضافةٌ للنشر بـMigration 185. */
(function () {
  /* عمودُ العزل: doctor_id افتراضياً؛ هنا الاستثناءاتُ وحدها. (لا تُسمّى الجداولُ المالية بهذا الملف — جدارُ الأوفلاين المالي،
     check-offline-guard؛ prove-live يتحقّق من عمود كل جدولٍ مُراقَب مقابل db/schema.sql.) */
  var TENANT_EXC = {
    booking_requests: 'clinic_id',
    patient_portals: 'owner_id', patient_intakes: 'owner_id', inventory_items: 'owner_id', inventory_movements: 'owner_id',
    expenses: 'owner_id', provider_payouts: 'owner_id',
    clinic_doctors: 'owner_id', clinic_employees: 'owner_id', audit_log: 'owner_id',   /* M186 · v626 */
    patient_documents: 'owner_id',   /* M192 · v635 */
    capture_requests: 'owner_id',    /* M194 · v643 */
    bridge_inbox: 'owner_id',        /* M194 · v643 */
    staff_deductions: 'owner_id',    /* M295 */
    staff_leaves: 'owner_id',        /* M297 */
    portal_requests: 'owner_id'   /* M187 · v628 */
  };
  function tenantOf(t) { return TENANT_EXC[t] || 'doctor_id'; }
  var DEBOUNCE_MS = 700, HOLD_RETRY_MS = 1000, POLL_MS = 60000, AWAY_MS = 20000;
  var watchers = [], globalsWired = false;

  /* v801 — صدى الكتابة المحلية. القياس الحيّ: كلُّ حفظٍ ببطاقة المريض كان يتبعه بعد 0.7 ث تحميلٌ كامل (~50 طلباً)
     لأن Realtime يعيد للتبويب كتابتَه هو، وبالمواعيد كانت البياناتُ تُحمَّل مرتين. الصفحةُ حدّثت نفسها عند الحفظ،
     فصدى كتابتها لا يستعجل شيئاً: يُؤجَّل إلى هدوءٍ (ECHO_QUIET_MS بعد آخر صدى وبلا كتابةٍ جارية) ولا يُسقَط أبداً —
     تغييرُ جهازٍ آخر وقع بالنافذة نفسها يُلحَق بذلك التحميل، وما يقع خارجها يبقى لحظياً كما كان.
     التعليم: كتابةُ REST على جدولٍ ⇒ نافذةٌ لذلك الجدول من بدء الطلب حتى ECHO_MS بعد ردّه؛ نداءُ RPC ⇒ نافذةٌ لكل
     الجداول (لا يُعرف ما كتب) عدا نداءاتٍ دورية لا تكتب ما يُراقَب (RPC_QUIET). الخطأ بالاتجاه الآمن: نافذةٌ أوسع
     تعني تأجيلاً لا فقداً. */
  var ECHO_MS = 3000, ECHO_QUIET_MS = 15000;
  var RPC_QUIET = { touch_presence: 1, my_subscription_state: 1 };
  var localW = {};
  function writeKey(input, init) {
    var m = String((init && init.method) || (input && input.method) || 'GET').toUpperCase();
    if (m === 'GET' || m === 'HEAD' || m === 'OPTIONS') return null;
    var u = typeof input === 'string' ? input : String((input && input.url) || '');
    var i = u.indexOf('/rest/v1/');
    if (i < 0) return null;
    var p = u.slice(i + 9).split('?')[0];
    if (!p) return null;
    if (p.indexOf('rpc/') === 0) return RPC_QUIET[p.slice(4)] ? null : '*';
    return p;
  }
  function noteWrite(input, init) {
    var k = writeKey(input, init);
    if (!k) return null;
    var e = localW[k] || (localW[k] = { open: 0, until: 0 });
    e.open++;
    var closed = false;
    return function () { if (closed) return; closed = true; e.open--; e.until = Date.now() + ECHO_MS; };
  }
  function echoOf(e, now) { return !!(e && (e.open > 0 || now < e.until)); }
  function isEcho(table) { var now = Date.now(); return echoOf(localW[table], now) || echoOf(localW['*'], now); }
  function writing() { var now = Date.now(); for (var k in localW) { if (echoOf(localW[k], now)) return true; } return false; }

  /* المستخدمُ مشغول ⇒ لا رسم: نافذةٌ/حوارٌ مفتوح · كتابةٌ بنصٍّ حرّ · حقلٌ داخل نافذةٍ أو نموذج · سحبٌ بالتقويم · قفلٌ صريح */
  function held() {
    var d = document;
    if (d.querySelector('.modal-overlay.open, .modal-overlay.show, .k3-dragging')) return true;
    /* v626: سحبُ الترتيب بـHTML5 (بطاقاتُ الموظفين — `.dragging` على عنصرٍ قابلٍ للسحب) */
    if (d.querySelector('[draggable="true"].dragging')) return true;
    /* v623 مراجعة: نوافذُ تُفتح بـstyle.display لا بالصنف (طبقتا ربط العائلة وفحص اللثة ببطاقة المريض — data-live-hold) */
    var ovs = d.querySelectorAll ? d.querySelectorAll('.modal-overlay, [data-live-hold]') : [];
    for (var i = 0; i < ovs.length; i++) {
      var st = ovs[i].style;
      if (st && st.display && st.display !== 'none') return true;
    }
    if (d.body && d.body.classList.contains('sy-live-hold')) return true;
    var a = d.activeElement;
    if (a && (a.tagName === 'TEXTAREA' || a.isContentEditable)) return true;
    if (a && (a.tagName === 'INPUT' || a.tagName === 'SELECT') && a.closest && a.closest('.modal-overlay, form')) return true;
    return false;
  }
  function knowsByDom(table, id) {
    try { return document.body.innerHTML.indexOf(String(id)) > -1; } catch (e) { return true; }
  }
  function schedule(w) {
    w.dirty = true; w.fast = true;
    clearTimeout(w.timer);
    w.timer = setTimeout(function () { flush(w); }, DEBOUNCE_MS);
  }
  /* v801: صدى كتابةِ هذا التبويب — تحميلٌ واحد مؤجَّل إلى الهدوء؛ تحميلٌ عاجل معلّق (تغييرٌ خارجي) لا يُؤخَّر به */
  function scheduleQuiet(w) {
    w.dirty = true;
    if (w.fast) return;
    clearTimeout(w.timer);
    w.timer = setTimeout(function () { flush(w); }, ECHO_QUIET_MS);
  }
  async function flush(w) {
    if (!w.dirty || w.stopped) return;
    if (document.hidden) return;                                   /* يُطبَّق عند العودة للتبويب */
    if (w.running || (w.hold !== false && held()) || (!w.fast && writing())) {   /* v801: تحميلُ الصدى لا يبدأ وسط حفظٍ جارٍ */
      clearTimeout(w.timer);
      w.timer = setTimeout(function () { flush(w); }, HOLD_RETRY_MS);
      return;
    }
    w.dirty = false; w.fast = false; w.running = true;
    try { await w.refresh(); } catch (e) { console.warn('SyLive refresh (' + w.name + '):', e); }
    w.running = false; w.lastRun = Date.now(); w.runs = (w.runs || 0) + 1;
    if (w.dirty && w.fast) schedule(w);                            /* صدىً وصل أثناء التحميل: مؤقّتُ هدوئه قائمٌ أصلاً */
  }
  function onEvent(w, table, payload) {
    if (!payload) return;
    if (payload.eventType === 'DELETE') {
      var id = payload.old && payload.old.id;
      if (!id) return;
      if (!(w.knows || knowsByDom)(table, id)) return;            /* حذفٌ لعيادةٍ أخرى أو لصفٍّ غيرِ معروض */
    }
    if (w.echoNow !== true && isEcho(table)) { scheduleQuiet(w); return; }   /* v801 */
    schedule(w);
  }
  function subscribe(w) {
    if (!window.sb || !w.uid) return;
    var ch = window.sb.channel('live-' + w.name + '-' + w.uid + '-' + Math.random().toString(36).slice(2, 8));
    w.tables.forEach(function (spec) {
      var t = typeof spec === 'string' ? spec : spec.t;
      var col = tenantOf(t);
      var filter = (typeof spec === 'object' && spec.filter) ? spec.filter : (col + '=eq.' + w.uid);
      var cb = function (p) { onEvent(w, t, p); };
      ch = ch.on('postgres_changes', { event: 'INSERT', schema: 'public', table: t, filter: filter }, cb)
             .on('postgres_changes', { event: 'UPDATE', schema: 'public', table: t, filter: filter }, cb)
             .on('postgres_changes', { event: 'DELETE', schema: 'public', table: t }, cb);
    });
    w.chan = ch.subscribe(function (status) {
      if (status === 'SUBSCRIBED') {
        if (w.wasDown) schedule(w);                                 /* لحاقُ ما فات أثناء الانقطاع */
        w.live = true; w.wasDown = false;
      } else if (status === 'CHANNEL_ERROR' || status === 'TIMED_OUT' || status === 'CLOSED') {
        w.live = false; w.wasDown = true;
      }
    });
  }
  function wireGlobals() {
    if (globalsWired) return; globalsWired = true;
    document.addEventListener('visibilitychange', function () {
      watchers.forEach(function (w) {
        if (document.hidden) { w.hiddenAt = Date.now(); return; }
        if (w.dirty || (w.hiddenAt && Date.now() - w.hiddenAt > AWAY_MS)) schedule(w);   /* الهاتفُ يقطع المقبس بالخلفية */
      });
    });
    window.addEventListener('online', function () { watchers.forEach(function (w) { schedule(w); }); });
    setInterval(function () {
      watchers.forEach(function (w) { if (!w.live && !w.stopped && !document.hidden) schedule(w); });   /* أرضيةٌ حين تسقط القناة */
    }, POLL_MS);
  }
  /* opts: { name, uid, tables: ['appointments', {t:'patients', filter:'id=eq.<pid>'}], refresh: async fn, knows?: fn(table,id), hold?: false,
             echoNow?: true (v801: تحميلٌ خفيف يبقى فورياً حتى لصدى كتابة التبويب نفسه — شاراتُ القائمة) } */
  function watch(opts) {
    if (!opts || !opts.uid || typeof opts.refresh !== 'function' || !Array.isArray(opts.tables)) return null;
    var prev = watchers.filter(function (x) { return x.name === opts.name; })[0];
    if (prev) stop(prev);
    var w = { name: opts.name || 'page', uid: opts.uid, tables: opts.tables, refresh: opts.refresh, knows: opts.knows || null,
              hold: opts.hold, echoNow: opts.echoNow === true, dirty: false, fast: false, live: false, wasDown: false, running: false, stopped: false, timer: null, runs: 0 };
    watchers.push(w);
    wireGlobals();
    subscribe(w);
    return w;
  }
  function stop(w) {
    w.stopped = true; clearTimeout(w.timer);
    try { if (w.chan && window.sb) window.sb.removeChannel(w.chan); } catch (e) {}
    watchers = watchers.filter(function (x) { return x !== w; });
  }
  window.SyLive = { watch: watch, stop: stop, held: held, tenantOf: tenantOf, noteWrite: noteWrite, _watchers: function () { return watchers; },
                    _consts: { DEBOUNCE_MS: DEBOUNCE_MS, POLL_MS: POLL_MS, AWAY_MS: AWAY_MS, ECHO_MS: ECHO_MS, ECHO_QUIET_MS: ECHO_QUIET_MS } };
})();

/* ═══ SYDENT_APPLOCK_START ═══
   SyDent — قفل التطبيق على هذا الجهاز (اختياري)
   ─────────────────────────────────────────────────────────────────────────
   على جهاز مشترك أو موبايل: يطلب رمزاً (4–6 أرقام) عند فتح التطبيق وبعد مدة خمول.
   • إعداد الجهاز وحده (localStorage): لا عمود ولا هجرة، ويعمل بلا اتصال. الرمز لا
     يُخزَّن — يُخزَّن مشتقّه (PBKDF2-SHA256 · 150 ألف دورة · ملح عشوائي للجهاز).
   • مستقلّ عن «وضع القفل» (أدوار المالك/الطبيب/السكرتيرة ورموزها): ذاك يحدّد مَن يعمل،
     وهذا يحجب الشاشة عمّن يمسك الجهاز.
   • خمس محاولات خاطئة ⇒ انتظار دقيقة. نسيان الرمز ⇒ «تسجيل الخروج» من شاشة القفل
     (يمسح بيانات الجهاز المخزّنة كأي خروج) ثم الدخول بكلمة المرور؛ والخروج يلغي القفل.
   • حدّه المعلن: حجبُ واجهةٍ لا تشفير — لا يحمي من شخصٍ يفتح أدوات المتصفح نفسها.
   لا يظهر على الصفحات العامة ولا بلا جلسة. أي خلل داخلي = لا قفل (لا حبس خارج التطبيق). */
(function () {
  'use strict';
  if (window.SyDentAppLock) return;
  var K = 'sydent.applock', K_LAST = 'sydent.applock.last', K_FAIL = 'sydent.applock.fails', K_COOL = 'sydent.applock.cool';
  var ITER = 150000, MAX_FAILS = 5, COOL_MS = 60000, IDLE_CHOICES = [1, 5, 15, 30];
  var PUBLIC = ['auth', 'landing', 'reset-password', 'pending', 'privacy', 'book', 'intake', 'portal', 'offline', 'ui-kit'];
  var OVERLAY_ID = 'syAppLock', _shown = false;

  function ls() { return window.localStorage; }
  function now() { return Date.now(); }
  function sessionUid() {
    try {
      var s = JSON.parse(ls().getItem('sydent.auth') || 'null');
      var sess = (s && s.user) ? s : (s && s.currentSession && s.currentSession.user) ? s.currentSession : (s && s.session && s.session.user) ? s.session : null;
      return (sess && sess.user && sess.user.id) || null;
    } catch (e) { return null; }
  }
  function isPublic() {
    try {
      var p = (window.location.pathname || '/').replace(/\.html$/, '').replace(/^\//, '');
      return PUBLIC.indexOf(p) !== -1;
    } catch (e) { return false; }
  }
  function cfg() {
    try { var c = JSON.parse(ls().getItem(K) || 'null'); return (c && c.salt && c.hash && c.uid) ? c : null; } catch (e) { return null; }
  }
  function isOn() { var c = cfg(), u = sessionUid(); return !!(c && u && c.uid === u); }
  function touch() { try { ls().setItem(K_LAST, String(now())); } catch (e) {} }
  function shouldLock() {
    try {
      if (isPublic() || !isOn()) return false;
      var c = cfg(), last = parseInt(ls().getItem(K_LAST) || '0', 10) || 0;
      return now() - last > (c.idle || 5) * 60000;
    } catch (e) { return false; }
  }
  function hex(buf) { return Array.prototype.map.call(new Uint8Array(buf), function (b) { return (b < 16 ? '0' : '') + b.toString(16); }).join(''); }
  function unhex(h) { var a = new Uint8Array(h.length / 2); for (var i = 0; i < a.length; i++) a[i] = parseInt(h.substr(i * 2, 2), 16); return a; }
  function derive(pin, saltHex) {
    var C = window.crypto && window.crypto.subtle;
    if (!C) return Promise.reject(new Error('no-crypto'));
    return C.importKey('raw', new TextEncoder().encode(String(pin)), 'PBKDF2', false, ['deriveBits']).then(function (key) {
      return C.deriveBits({ name: 'PBKDF2', salt: unhex(saltHex), iterations: ITER, hash: 'SHA-256' }, key, 256);
    }).then(hex);
  }
  function validPin(pin) { return /^\d{4,6}$/.test(String(pin == null ? '' : pin)); }
  function cooldownLeft() { try { var u = parseInt(ls().getItem(K_COOL) || '0', 10) || 0; return u > now() ? Math.ceil((u - now()) / 1000) : 0; } catch (e) { return 0; } }

  function enable(pin, idleMin) {
    var uid = sessionUid();
    if (!uid) return Promise.resolve({ ok: false, reason: 'no_session' });
    if (!validPin(pin)) return Promise.resolve({ ok: false, reason: 'invalid_format' });
    var salt = hex(window.crypto.getRandomValues(new Uint8Array(16)));
    return derive(pin, salt).then(function (h) {
      ls().setItem(K, JSON.stringify({ v: 1, uid: uid, salt: salt, hash: h, idle: IDLE_CHOICES.indexOf(idleMin) !== -1 ? idleMin : 5 }));
      ls().removeItem(K_FAIL); ls().removeItem(K_COOL);
      touch();
      return { ok: true };
    }).catch(function () { return { ok: false, reason: 'unsupported' }; });
  }
  function verify(pin) {
    var c = cfg();
    if (!c) return Promise.resolve({ ok: false, reason: 'off' });
    var left = cooldownLeft();
    if (left) return Promise.resolve({ ok: false, reason: 'cooldown', secondsLeft: left });
    if (!validPin(pin)) return Promise.resolve({ ok: false, reason: 'invalid_format' });
    return derive(pin, c.salt).then(function (h) {
      if (h === c.hash) { ls().removeItem(K_FAIL); ls().removeItem(K_COOL); return { ok: true }; }
      var n = (parseInt(ls().getItem(K_FAIL) || '0', 10) || 0) + 1;
      ls().setItem(K_FAIL, String(n));
      if (n >= MAX_FAILS) { ls().setItem(K_COOL, String(now() + COOL_MS)); ls().removeItem(K_FAIL); return { ok: false, reason: 'cooldown', secondsLeft: COOL_MS / 1000 }; }
      return { ok: false, reason: 'wrong', failsLeft: MAX_FAILS - n };
    }).catch(function () { return { ok: false, reason: 'unsupported' }; });
  }
  function clear() { try { ls().removeItem(K); ls().removeItem(K_LAST); ls().removeItem(K_FAIL); ls().removeItem(K_COOL); } catch (e) {} hide(); }
  function disable(pin) { return verify(pin).then(function (r) { if (r.ok) clear(); return r; }); }
  function setIdle(min) { var c = cfg(); if (!c || IDLE_CHOICES.indexOf(min) === -1) return false; c.idle = min; ls().setItem(K, JSON.stringify(c)); return true; }

  /* ── شاشة القفل ── */
  function ensureStyle() {
    if (document.getElementById('syAppLockStyle')) return;
    var st = document.createElement('style');
    st.id = 'syAppLockStyle';
    st.textContent =
      'html.sy-applocked body>*:not(#' + OVERLAY_ID + '){visibility:hidden!important}' +
      '#' + OVERLAY_ID + '{position:fixed;inset:0;z-index:2147483600;display:flex;flex-direction:column;align-items:center;justify-content:center;' +
      'gap:12px;padding:24px;background:var(--bg);color:var(--text);direction:rtl;text-align:center;font-family:inherit}' +
      '#' + OVERLAY_ID + ' .al-ic{font-size:56px;line-height:1}' +
      '#' + OVERLAY_ID + ' .al-t{font-size:20px;font-weight:800}' +
      '#' + OVERLAY_ID + ' .al-s{font-size:14px;color:var(--text2)}' +
      '#' + OVERLAY_ID + ' input{width:180px;max-width:70vw;padding:12px;border-radius:10px;border:1px solid var(--border2);background:var(--bg3);' +
      'color:var(--text);font-size:22px;text-align:center;letter-spacing:6px;direction:ltr;font-family:inherit}' +
      '#' + OVERLAY_ID + ' .al-ok{padding:11px 34px;border:0;border-radius:10px;background:var(--green);color:var(--on-accent);font-size:15px;font-weight:800;cursor:pointer;font-family:inherit}' +
      '#' + OVERLAY_ID + ' .al-err{min-height:20px;font-size:13px;font-weight:700;color:var(--red)}' +
      '#' + OVERLAY_ID + ' .al-out{margin-top:10px;background:transparent;border:0;color:var(--text2);font-size:13px;text-decoration:underline;cursor:pointer;font-family:inherit}';
    (document.head || document.documentElement).appendChild(st);
  }
  function show() {
    try {
      ensureStyle();
      document.documentElement.classList.add('sy-applocked');
      _shown = true;
      if (!document.body) { document.addEventListener('DOMContentLoaded', show); return; }
      if (document.getElementById(OVERLAY_ID)) return;
      var ov = document.createElement('div');
      ov.id = OVERLAY_ID;
      ov.setAttribute('role', 'dialog'); ov.setAttribute('aria-modal', 'true'); ov.setAttribute('aria-label', 'التطبيق مقفل');
      ov.innerHTML =
        '<div class="al-ic" aria-hidden="true">🔒</div>' +
        '<div class="al-t">التطبيق مقفل</div>' +
        '<div class="al-s">أدخل رمز القفل للمتابعة</div>' +
        '<input type="password" inputmode="numeric" autocomplete="off" maxlength="6" aria-label="رمز القفل">' +
        '<button type="button" class="al-ok">فتح</button>' +
        '<div class="al-err" role="alert"></div>' +
        '<button type="button" class="al-out">نسيت الرمز؟ تسجيل الخروج</button>';
      document.body.appendChild(ov);
      var inp = ov.querySelector('input'), err = ov.querySelector('.al-err'), busy = false;
      var submit = function () {
        if (busy) return;
        busy = true; err.textContent = '';
        verify(inp.value).then(function (r) {
          busy = false;
          if (r.ok) { touch(); hide(); return; }
          inp.value = '';
          err.textContent = r.reason === 'cooldown' ? 'محاولات كثيرة — انتظر دقيقة ثم أعد المحاولة'
            : r.reason === 'invalid_format' ? 'الرمز من 4 إلى 6 أرقام' : 'رمز غير صحيح';
          try { inp.focus(); } catch (e) {}
        });
      };
      ov.querySelector('.al-ok').addEventListener('click', submit);
      inp.addEventListener('keydown', function (e) { if (e.key === 'Enter') { e.preventDefault(); submit(); } });
      ov.querySelector('.al-out').addEventListener('click', function () {
        try {
          if (typeof window.sbSignOut === 'function') window.sbSignOut();
          else if (window.sb && window.sb.auth) window.sb.auth.signOut().then(function () { window.location.href = 'auth.html'; });
        } catch (e) {}
      });
      setTimeout(function () { try { inp.focus(); } catch (e) {} }, 60);
    } catch (e) { hide(); }
  }
  function hide() {
    _shown = false;
    try {
      document.documentElement.classList.remove('sy-applocked');
      var ov = document.getElementById(OVERLAY_ID);
      if (ov && ov.parentNode) ov.parentNode.removeChild(ov);
    } catch (e) {}
  }
  function check() { try { if (!_shown && shouldLock()) show(); else if (_shown && !shouldLock()) hide(); } catch (e) {} }

  /* ── الإعداد (من بطاقة الإعدادات) — بعُدّة النوافذ الموحّدة ── */
  function askPin(D, message) {
    var p = D.prompt({ title: 'قفل التطبيق', message: message, placeholder: '••••', confirmText: 'متابعة' });
    try {
      var all = document.querySelectorAll('.sy-dialog-input'), inp = all[all.length - 1];
      if (inp) { inp.type = 'password'; inp.setAttribute('inputmode', 'numeric'); inp.setAttribute('maxlength', '6'); inp.setAttribute('autocomplete', 'off'); }
    } catch (e) {}
    return p;
  }
  function toast(m, bad) { try { if (typeof window.showToast === 'function') window.showToast(m, !!bad); } catch (e) {} }
  function pickIdle(D) {                    /* D = عُدّة الحوار، مفحوصةٌ بـopenSettings (صفحة الإعدادات تحمّلها) */
    var labels = { 1: 'دقيقة واحدة', 5: '5 دقائق', 15: '15 دقيقة', 30: '30 دقيقة' };
    return D.choose({ title: 'قفل التطبيق', message: 'مدة الخمول قبل القفل',
      choices: IDLE_CHOICES.map(function (m) { return { label: labels[m] }; }) })
      .then(function (i) { return (i == null) ? null : IDLE_CHOICES[i]; });
  }
  function openSettings() {
    var D = window.SyDialog;
    if (!D || !D.prompt || !D.choose) return Promise.resolve();
    if (!isOn()) {
      return askPin(D, 'رمز قفل جديد من 4 إلى 6 أرقام').then(function (a) {
        if (a == null) return;
        if (!validPin(a)) { toast('⚠️ الرمز من 4 إلى 6 أرقام', true); return; }
        return askPin(D, 'أعد إدخال الرمز للتأكيد').then(function (b) {
          if (b == null) return;
          if (a !== b) { toast('⚠️ الرمزان غير متطابقين', true); return; }
          return pickIdle(D).then(function (m) {
            if (m == null) return;
            return enable(a, m).then(function (r) {
              if (r.ok) toast('🔒 تم تفعيل قفل التطبيق على هذا الجهاز');
              else toast('⚠️ تعذّر تفعيل القفل على هذا المتصفح', true);
              paintCard();
            });
          });
        });
      });
    }
    return D.choose({ title: 'قفل التطبيق', message: 'القفل مفعّل على هذا الجهاز',
      choices: [{ label: 'قفل الآن' }, { label: 'تغيير مدة الخمول' }, { label: 'إيقاف القفل', sub: 'يتطلب رمز القفل الحالي' }] })
      .then(function (i) {
        if (i === 0) { try { ls().setItem(K_LAST, '0'); } catch (e) {} check(); return; }
        if (i === 1) return pickIdle(D).then(function (m) { if (m != null && setIdle(m)) toast('تم حفظ مدة الخمول'); });
        if (i === 2) {
          return askPin(D, 'أدخل رمز القفل الحالي').then(function (p) {
            if (p == null) return;
            return disable(p).then(function (r) {
              if (r.ok) toast('تم إيقاف قفل التطبيق');
              else toast(r.reason === 'cooldown' ? '⚠️ محاولات كثيرة — انتظر دقيقة ثم أعد المحاولة' : '⚠️ رمز غير صحيح', true);
              paintCard();
            });
          });
        }
      });
  }
  function paintCard() {
    try {
      var d = document.getElementById('appLockCardDesc');
      if (d) d.textContent = isOn() ? 'مفعّل على هذا الجهاز' : 'يطلب رمزاً عند فتح التطبيق وبعد مدة خمول — على هذا الجهاز فقط';
    } catch (e) {}
  }

  window.SyDentAppLock = { isOn: isOn, enable: enable, disable: disable, verify: verify, setIdle: setIdle, clear: clear,
    shouldLock: shouldLock, check: check, openSettings: openSettings, paintCard: paintCard, _touch: touch };

  /* ── التشغيل: فحص فوري (قبل ظهور البيانات) ثم دوري، والنشاط يؤجّل القفل ── */
  try {
    check();
    var lastTouch = 0;
    ['pointerdown', 'keydown'].forEach(function (ev) {
      window.addEventListener(ev, function () {
        if (_shown || !isOn()) return;
        var t = now(); if (t - lastTouch < 5000) return;
        lastTouch = t; touch();
      }, true);
    });
    document.addEventListener('visibilitychange', function () { if (document.visibilityState === 'visible') check(); });
    window.addEventListener('storage', function (e) { if (e && (e.key === K_LAST || e.key === K)) check(); });   /* تبويب آخر فتح القفل أو ألغاه */
    setInterval(check, 20000);
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', paintCard); else paintCard();
  } catch (e) {}
})();
/* ═══ SYDENT_APPLOCK_END ═══ */

/* ═══════════════ SyDentWA — فتحُ واتساب من الحاسوب بالتطبيق مباشرة (v652 · v653: المغادرةُ تُراقَب على النافذة المسبقة · v1036: لا تطبيق ⇒ WhatsApp Web) ═══════════════
   طلبُ المالك 19/10/2026: على الكمبيوتر يفتح زرُّ الإرسال تطبيقَ WhatsApp Desktop مباشرةً — لا صفحةَ wa.me الوسيطة التي تسأل بعدها.
   - حاسوب: `whatsapp://send?phone=…&text=…` من التبويب الحالي (لا تبويبَ جديداً). المتصفحُ يسأل مرةً «فتح WhatsApp؟» وله «تذكّر اختياري».
   - v1036 (بلاغُ المالك 16/12/2026 — «ترحيب» بالأدمن ولا شيء يُفتح): حاسوبٌ بلا تطبيقٍ مسجَّل ⇒ كروم يكتب «Failed to launch 'whatsapp:'…»
     ويَعدّ نقرةَ المستخدم مستهلَكة، فالاحتياطُ القديم (wa.me بتبويبٍ بعد المهلة) كان يُحجب كنافذةٍ منبثقة ⇒ لا شيءَ يحدث إطلاقاً.
     الآن: لم يغادر التركيزُ خلال FALLBACK_MS ⇒ نافذةٌ «تطبيق WhatsApp لم يُفتح» بزرّ «فتح بـWhatsApp Web» — نقرتُه تفعيلٌ جديد فلا يُحجب
     التبويب — ويُحفظ الاختيارُ لهذا الجهاز (localStorage · MODE_KEY) فتذهب الرسائلُ التالية إلى WhatsApp Web مباشرةً. يُعاد للتطبيق من
     الإعدادات ← إعدادات واتساب (setMode). فُتح التطبيقُ متأخراً (بعد موافقة المستخدم على سؤال المتصفح) ⇒ تُغلق النافذةُ وحدها.
     WhatsApp Web بتبويبٍ جديد (_blank) ويُقطع opener فوراً. المراجعة: تبويبٌ مسمّى يُعاد استعماله لا يصلح — بعد قطع opener يرفض كروم
     توجيهَه («Unsafe attempt to initiate navigation») ويفتح تبويباً جديداً على أي حال؛ وإبقاءُ opener يعطي صفحةَ واتساب مقبضاً لصفحة العيادة.
     و'noopener' يجعل window.open يعيد null دائماً فيضيع كشفُ الحجب — لذا _blank ثم opener = null.
   - onOpen (المعامل الثالث، اختياري): يُستدعى حين يُفتح واتساب فعلاً (غادر التركيز · تبويبُ الويب فُتح · الجوال) — لرسائل «تم فتح WhatsApp».
   - جوال وآيباد: wa.me بتبويبٍ جديد كما كان (يفتح التطبيقَ مباشرةً أصلاً).
   - نافذةٌ فُتحت مسبقاً داخل النقرة (`pre` — نمطُ المخبر: فتحٌ قبل await ثم توجيه): على الحاسوب تُوجَّه هي للمخطّط،
     وتُغلق عند النجاح أو تُوجَّه لـWhatsApp Web احتياطاً (ليست منبثقةً جديدة فلا تُحجب)؛ فلا يُفتح تبويبٌ ثانٍ.
   - روابطُ `<a href="https://wa.me/…">` بكل الصفحات تُلتقط بمستمعٍ واحد على المستند (مرحلةُ الالتقاط — قبل stopPropagation الداخلي)؛
     Ctrl/⌘/Shift/Alt والزرُّ الأوسط تُترك للمتصفح (المستخدم يريد تبويباً).
   - الفتحُ الجماعي بالأدمن (حتى 5 تبويبات) خارجَه عمداً — مخطّطٌ واحد لا يحمل أكثرَ من محادثة.
   الصفحاتُ العامة (book · intake · portal · privacy) لا تحمّل هذا الملف (#735) وتبقى على wa.me؛ landing وreset-password تحمّله بلا
   sy-modal.js ⇒ hasDialog() كاذب ⇒ wa.me العادي أيضاً (المراجعة). المثبت: prove-wa-desktop. */
window.SyDentWA = (function () {
  'use strict';
  var FALLBACK_MS = 1600;
  var LATE_MS = 10000;   /* نافذةُ «فُتح التطبيقُ متأخراً» بعد ظهور الحوار */
  var MODE_KEY = 'sydent_wa_mode';   /* 'web' ⇒ هذا الحاسوب يرسل بـWhatsApp Web · غيابُه ⇒ التطبيق */
  var WA_RE = /^https:\/\/wa\.me\/(\d*)\/?(?:\?text=([^#&]*))?/;
  function isDesktop() {
    var ua = (typeof navigator !== 'undefined' && navigator.userAgent) || '';
    if (/Android|iPhone|iPad|iPod|IEMobile|Windows Phone|Mobile/i.test(ua)) return false;
    if (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1) return false;   /* iPadOS يتنكّر حاسوباً */
    return true;
  }
  function toScheme(url) {
    var m = WA_RE.exec(String(url || ''));
    if (!m) return '';
    var q = [];
    if (m[1]) q.push('phone=' + m[1]);
    if (m[2]) q.push('text=' + m[2]);
    return 'whatsapp://send' + (q.length ? '?' + q.join('&') : '');
  }
  /* wa.me/<رقم>?text= ⇒ web.whatsapp.com/send?phone=&text= (المحادثةُ مباشرةً). بلا رقم ⇒ '' (يبقى wa.me: منتقي المحادثة). */
  function toWeb(url) {
    var m = WA_RE.exec(String(url || ''));
    if (!m || !m[1]) return '';
    return 'https://web.whatsapp.com/send?phone=' + m[1] + (m[2] ? '&text=' + m[2] : '');
  }
  function getMode() { try { return window.localStorage.getItem(MODE_KEY) === 'web' ? 'web' : 'app'; } catch (e) { return 'app'; } }
  function setMode(v) { try { if (v === 'web') window.localStorage.setItem(MODE_KEY, 'web'); else window.localStorage.removeItem(MODE_KEY); } catch (e) {} }
  /* المراجعة: صفحاتٌ تحمّل هذا الملف بلا sy-modal.js (landing · reset-password) لا حوارَ فيها يُنقذ حاسوباً بلا تطبيق ⇒
     تبقى على wa.me العادي (صفحتُه تعرض التطبيق/الويب بنفسها) — لا مخطّطَ ولا التقاطَ للروابط. */
  function hasDialog() { var D = window.SyDialog; return !!(D && D.confirm); }
  function done(cb) { if (typeof cb === 'function') { try { cb(); } catch (e) {} } }
  function openWeb(url, pre, onOpen, retried) {
    var web = toWeb(url) || url;
    if (pre) { try { pre.location.href = web; } catch (e) {} done(onOpen); return pre; }
    var w = null;
    try { w = window.open(web, '_blank'); } catch (e) {}
    if (w) { try { w.opener = null; } catch (e) {} try { w.focus(); } catch (e) {} done(onOpen); return w; }
    /* المراجعة: حجبه المتصفح (انتهت مهلةُ النقرة — تجهيزُ رسالةٍ بطيء على نتٍّ ضعيف) ⇒ لا صمت: نافذةٌ بزرٍّ يفتحه بنقرةٍ جديدة */
    if (!retried && hasDialog() && !asking) {
      asking = true;
      var D = window.SyDialog;
      D.confirm({
        title: 'فتح WhatsApp Web',
        message: 'منع المتصفح فتح WhatsApp Web تلقائياً. اضغط الزر لفتح الرسالة.',
        confirmText: 'فتح في WhatsApp Web'
      }).then(function (yes) { asking = false; if (yes) openWeb(url, null, onOpen, true); });
    }
    return null;
  }
  /* لا تطبيق ⇒ نافذةٌ تسأل (نقرةٌ جديدة = تفعيلٌ جديد ⇒ التبويبُ لا يُحجب). واحدةٌ فقط في آنٍ واحد. */
  var asking = false;
  function askWeb(url, onOpen) {
    var D = window.SyDialog;
    if (!hasDialog()) { openWeb(url, null, onOpen); return; }
    if (asking) return;
    asking = true;
    var ov = null, t0 = Date.now();
    function late() {   /* التطبيقُ فُتح متأخراً (بعد سؤال المتصفح) ⇒ لا حاجةَ للنافذة */
      if (!asking || !ov) return;
      /* المراجعة: بعد LATE_MS المغادرةُ تبديلُ نافذةٍ عادي لا فتحُ التطبيق ⇒ لا إغلاقَ ولا «تم فتح» كاذب */
      if (Date.now() - t0 > LATE_MS) { unwatch(); return; }
      var c = ov.querySelector('[data-sy-act="cancel"]');
      if (c) c.click();
      done(onOpen);
    }
    function unwatch() { window.removeEventListener('blur', late); document.removeEventListener('visibilitychange', late); }
    D.confirm({
      title: 'تطبيق WhatsApp لم يُفتح',
      message: 'لم يُفتح تطبيق WhatsApp على هذا الكمبيوتر — غالباً ليس مثبّتاً عليه.\n' +
               'تُفتح الرسالة جاهزةً في WhatsApp Web، وتذهب الرسائل التالية من هذا الجهاز إليه مباشرةً.\n' +
               'للعودة إلى التطبيق بعد تثبيته: الإعدادات ← إعدادات واتساب.',
      confirmText: 'فتح في WhatsApp Web'
    }).then(function (yes) {
      unwatch(); asking = false;
      if (yes) { setMode('web'); openWeb(url, null, onOpen); }
    });
    var all = document.querySelectorAll('.sy-dialog');
    ov = all.length ? all[all.length - 1] : null;
    window.addEventListener('blur', late); document.addEventListener('visibilitychange', late);
  }
  /* open(url, pre?, onOpen?) — url رابطُ wa.me الجاهز؛ pre نافذةٌ فُتحت داخل النقرة (أو null إن حُجبت). يعيد النافذةَ إن وُجدت. */
  function open(url, pre, onOpen) {
    url = String(url || '');
    /* المراجعة: النافذةُ المسبقة (المخبر) فارغةٌ من نفس الأصل الآن ⇒ يُقطع opener قبل أن تصير صفحةَ واتساب */
    if (pre) { try { pre.opener = null; } catch (e) {} }
    var scheme = toScheme(url);
    if (!scheme || !isDesktop() || !hasDialog()) {
      if (pre) { try { pre.location.href = url; } catch (e) {} done(onOpen); return pre; }
      var w0 = window.open(url, '_blank', 'noopener');
      done(onOpen);
      return w0;
    }
    if (getMode() === 'web') return openWeb(url, pre, onOpen);
    var left = false;
    function onLeave() { left = true; }
    var tab = pre || null;
    /* v653: مع نافذةٍ مسبقة (المخبر) تكون هي الأماميةَ — فالصفحةُ الأصلية فقدت التركيزَ عند فتحها قبل هذا النداء، والتطبيقُ
       حين يُفتح يأخذ التركيزَ من النافذةِ المسبقة. فتُراقَب المغادرةُ عليها أيضاً، وإلا ذهب الاحتياطُ دائماً (فتحٌ مزدوج). */
    function track(m) {
      window[m]('blur', onLeave); document[m]('visibilitychange', onLeave);
      if (tab) { try { tab[m]('blur', onLeave); } catch (e) {} try { tab.document[m]('visibilitychange', onLeave); } catch (e) {} }
    }
    track('addEventListener');
    try { if (tab) tab.location.href = scheme; else window.location.href = scheme; } catch (e) {}
    setTimeout(function () {
      track('removeEventListener');
      if (tab && tab.closed) return;   /* أغلقها المستخدم بنفسه ⇒ لا شيء */
      if (left) { if (tab) { try { tab.close(); } catch (e) {} } done(onOpen); return; }
      if (tab) { try { tab.location.href = toWeb(url) || url; } catch (e) {} done(onOpen); return; }
      askWeb(url, onOpen);   /* v1036: لا window.open هنا — كروم يحجبه بعد فشل المخطّط */
    }, FALLBACK_MS);
    return tab;
  }
  if (typeof document !== 'undefined') {   /* الحُرّاس تحمّل الملفَ بـvm بلا مستند */
    document.addEventListener('click', function (e) {
      if (e.defaultPrevented || e.button !== 0 || e.ctrlKey || e.metaKey || e.shiftKey || e.altKey) return;
      var t = e.target, a = t && t.closest ? t.closest('a[href^="https://wa.me/"]') : null;
      if (!a || !isDesktop() || !hasDialog()) return;
      e.preventDefault();
      open(a.getAttribute('href'));
    }, true);
  }
  return { open: open, toScheme: toScheme, toWeb: toWeb, isDesktop: isDesktop, getMode: getMode, setMode: setMode,
           _consts: { FALLBACK_MS: FALLBACK_MS, LATE_MS: LATE_MS, MODE_KEY: MODE_KEY } };
})();

/* ═══════════════ SyClinicMsg — «مين باعت؟»: اسمُ العيادة برسائل المريض (طلبُ المالك 22/12/2026) ═══════════════
   كلُّ رسالةٍ تصل المريض تعرّف بالعيادة. المصدرُ الوحيد لثلاثة أشياء (لا كتابة، لا استعلام):
   - name(saved): الاسمُ المحفوظ بالإعدادات؛ وإن لم يُحفظ ⇒ «عيادة د. <المالك>» من بطاقته ثم من الحساب (اسمٌ يبدأ أصلاً بعيادة/مركز
     يبقى كما هو)؛ ولا هذا ولا ذاك ⇒ «عيادتنا».
   - intro(saved): سطرُ التعريف «معكم <العيادة> 🦷» — أو '' حين لا اسمَ يُعرِّف («معكم عيادتنا» لا تقول شيئاً).
   - fill(template, data): التعبئةُ نفسُها لكل الصفحات (تمرّ بـtpl أولاً).
   - drop(template, data): جملةٌ رمزُها بلا قيمة (رقمٌ غير محفوظ · حجزٌ مطفأ · موعدٌ بلا تاريخ) تُحذف قبل التعبئة؛ missed: لرسالة الغياب.
   - tpl(template, name): «عيادة {clinic_name}» + اسمٌ يبدأ بـ«عيادة» = «عيادة عيادة الدكتور…». تُحذف الكلمةُ من القالب وقتَ
     التركيب — القوالبُ المحفوظة عند العيادات لا تُلمس. المثبت: scripts/prove-clinic-msg.js. */
window.SyClinicMsg = (function () {
  var GENERIC = { 'عيادتنا': 1, 'العيادة': 1, 'عيادتي': 1 };
  var PLACE = /^(?:ال)?(?:عيادة|عيادات|عيادتنا|عيادتي|مركز|مجمع|مجمّع|مستوصف|مشفى|مستشفى)(?=\s|$)/;
  function clean(s) { return String(s === null || s === undefined ? '' : s).replace(/\s+/g, ' ').trim(); }
  function ownerClinic() {
    var u = (typeof currentUser !== 'undefined' && currentUser) ? currentUser : null, md = (u && u.user_metadata) || {};
    var L = window.SyDentLock, card = (L && typeof L.getOwnerPersonName === 'function') ? L.getOwnerPersonName() : '';
    var p = clean(card || md.full_name || md.name);
    if (!p) return '';
    if (PLACE.test(p)) return p;
    var parts = window.SyDentName.split(p);
    return 'عيادة ' + window.SyDentName.compose(parts.title || 'د.', parts.name);
  }
  function known(saved) { var s = clean(saved); return (s && !GENERIC[s]) ? s : ownerClinic(); }
  function name(saved) { return known(saved) || 'عيادتنا'; }
  function intro(saved) { var n = known(saved); return n ? 'معكم ' + n + ' 🦷' : ''; }
  function tpl(template, clinicName) {
    var t = String(template === null || template === undefined ? '' : template);
    /* لا اسمَ يُعرِّف ⇒ سطرُ «معكم {clinic_name} 🦷» يُحذف (نفسُ قرار intro) — سطرُ التعريف وحده، لا سطراً فيه كلامٌ آخر */
    if (GENERIC[clean(clinicName)]) t = t.replace(/^[ \t]*معكم[ \t]+\{clinic_name\}[ \t]*(?:🦷)?[ \t]*\n/gm, '');
    return PLACE.test(clean(clinicName)) ? t.replace(/(?:ال)?(?:عيادة|مركز)[ \u00a0]+(?=\{clinic_name\})/g, '') : t;
  }
  /* التعبئةُ لكل قوالب المريض: مرورٌ واحد وبدالّة — اسمٌ فيه «$&» أو «{clinic_phone}» (يأتي من صفحة الحجز العامة) يصل كما كُتب
     ولا يُفسَّر. رمزٌ خارج data يبقى كما هو؛ الإعداداتُ تنبّه إليه عند الحفظ (TPL_KEYS). */
  function fill(template, data) {
    var d = data || {};
    return tpl(template, d.clinic_name).replace(/\{(\w+)\}/g, function (m, k) {
      return Object.prototype.hasOwnProperty.call(d, k) ? (d[k] === null || d[k] === undefined ? '' : String(d[k])) : m;
    });
  }
  /* M307 · v1197: ما لا قيمةَ لرمزه لا يصل المريضَ معلّقاً. الجملةُ تصل كاملةً أو لا تصل:
     - جملةٌ فيها رمزٌ فارغ تُحذف كلُّها، ولو كان فيها اسمُ العيادة أو المريض («للتواصل مع {clinic_name} عبر واتساب: {clinic_phone}»).
     - إلا أن يكون فيها بديلٌ من مجموعته له قيمة (الرقم ↔ الرابط · التاريخ ↔ الوقت) ⇒ يبقى البديلُ بلا بقايا الرابط («أو» · «و» · «-» · «()»).
     - حُذف البديلُ الأول ⇒ ما بعده يفقد «أو». وسطرُ تقديمٍ ينتهي بنقطتين قبل رمزٍ وحده («احجز مباشرة:») يُحذف معه.
     - ask: لم تبقَ وسيلةُ تواصلٍ مما بالقالب ⇒ دعوةٌ للرد مكانَها، بلغة القالب.
     لا شيء فارغ ⇒ القالبُ كما كُتب. ضاعت الواقعةُ مع الجملة (core) أو لم يبقَ إلا التحية ⇒ '' والمُنادي يستعمل الافتراضي. */
  var MSG_GROUPS = [['clinic_phone', 'booking_link'], ['date', 'day_of_week', 'time']];
  function drop(template, data, ask, core) {
    var d = data || {}, src = String(template === null || template === undefined ? '' : template), out = [], cutAny = false, gap = false, at = -1, lostCore = false;
    var toks = function (t) { return (t.match(/\{\w+\}/g) || []).map(function (m) { return m.slice(1, -1); }); };
    var inGroup = function (k) { return MSG_GROUPS.some(function (g) { return g.indexOf(k) !== -1; }); };
    var dead = function (t) { return toks(t).filter(function (k) { return inGroup(k) && !clean(d[k]); }); };
    var alive = function (t, k) { return MSG_GROUPS.some(function (g) { return g.indexOf(k) !== -1 && toks(t).some(function (x) { return g.indexOf(x) !== -1 && clean(d[x]); }); }); };
    var words = function (t) { return /[A-Za-z\u0621-\u064A]/.test(t.replace(/\{\w+\}/g, '')); };
    var contact = function (t) { return toks(t).some(function (k) { return MSG_GROUPS[0].indexOf(k) !== -1; }); };
    var OR = /^(\s*)(?:أو|or)\s+/i;
    /* جملةٌ فيها رمزٌ فارغ وبديلٌ له قيمة: بدائلُها تُفصل برابطها، والفارغُ يذهب مع كلامه. «للحجز:» قبل البدائل تبقى إن كان البديلُ بلا كلام */
    function pick(t) {
      var end = (/[.!؟?،,؛;]+\s*$/.exec(t) || [''])[0];
      var parts = t.slice(0, t.length - end.length).split(/(\s+(?:أو|or|and)\s+|\s+و\s*(?=[\s{])|\s*[|•]\s*|\s+[-–\/]\s+|\}\s*\/\s*(?=\{))/i), kept = '', lead = '';
      for (var i = 0; i < parts.length; i += 2) {
        var p = parts[i], sep = i ? parts[i - 1] : '';
        if (/^\}/.test(sep)) sep = ' / ';
        if (/^\}/.test(parts[i + 1] || '')) p += '}';
        var ks = dead(p);
        if (ks.length && !ks.some(function (k) { return alive(p, k); })) {
          var m = /^([^{]*[:：])\s*[^{]*\{/.exec(p);
          if (!kept && m && !/واتس|هاتف|جوال|موبايل|رقم|تصل|راسل|راسِل|whats|phone|call|text|رابط|احجز|link|book online/i.test(m[1])) lead = m[1] + ' ';
          continue;
        }
        ks.forEach(function (k) { p = p.replace(new RegExp((k === 'time' ? '(?:\\s*(?:في\\s+)?(?:الساعة|at):?)?' : '') + '\\s*[(\\[]?\\{' + k + '\\}[)\\]]?', 'gi'), ''); });
        kept = kept ? kept + sep + p : (lead && !words(p) ? lead + p.replace(/^\s+/, '') : p.replace(/^\s+/, ''));
      }
      return kept + end;
    }
    src.split('\n').forEach(function (l) {
      if (!clean(l)) { out.push(l); return; }
      if (!dead(l).length) { out.push(gap ? l.replace(OR, '$1') : l); gap = false; return; }
      cutAny = true;
      var kept = [], lost = false;
      l.replace(/(\S+?)([.!؟?،,؛;])[ \t]+/g, function (m, w, q) { return /^(?:\S|أ\.د|dr|mr|mrs|ms|prof)$/i.test(w) ? m : w + q + '\n'; }).split('\n').forEach(function (s) {
        var ks = dead(s);
        if (ks.length && !ks.every(function (k) { return alive(s, k); })) {
          gap = gap || !OR.test(s); lost = lost || contact(s);
          if (!kept.length && !words(s) && out.length) {
            var intro = /^(?:(.*[.!؟?،,؛;])\s+)?[^.!؟?،,؛;{]*[:：]\s*$/.exec(out[out.length - 1]);
            if (intro) { out.pop(); if (intro[1]) out.push(intro[1].replace(/\s*[،,؛;]$/, '.')); }
          }
          lostCore = lostCore || toks(s).some(function (k) { return (core || []).indexOf(k) !== -1 && clean(d[k]); });
          return;
        }
        if (ks.length) s = pick(s);
        kept.push(gap ? s.replace(OR, '$1') : s); gap = false;
      });
      if (kept.length) out.push(kept.join(' ').replace(/\s*[،,؛;]\s*$/, '.'));
      if (lost && at < 0) at = out.length;
    });
    if (!cutAny) return src;
    var full = function (a) { return a.filter(function (l) { return clean(l); }).length; };
    if (lostCore || !full(out)) return '';
    if (ask && at >= 0 && !out.some(contact)) {
      out.splice(at, 0, /[\u0621-\u064A]/.test(src) || !words(src) ? 'لتحديد موعد جديد يرجى الرد على هذه الرسالة.' : 'To book a new appointment, please reply to this message.');
    } else if (full(out) === 1 && full(src.split('\n')) > 1) {
      var one = out.filter(function (l) { return clean(l); })[0];   /* تحيةٌ وحدها: كلمتان فأقل بلا وسيلة تواصل ولا واقعة */
      if (!contact(one) && !toks(one).some(function (k) { return (core || []).indexOf(k) !== -1; }) && (one.replace(/\{\w+\}/g, ' ').match(/[A-Za-z\u0621-\u0652]+/g) || []).length <= 2) return '';
    }
    return out.join('\n').replace(/\n{3,}/g, '\n\n').replace(/\s+$/, '');
  }
  /* رسالةُ الغياب عن الموعد: عيادةٌ بلا رقمٍ وبلا حجز ⇒ دعوةٌ للرد بدل أن تنتهي الرسالةُ عند «لم تحضروا». def = القالبُ الافتراضي */
  function missed(template, data, def) {
    var core = ['appt_outcome', 'last_date'];
    return drop(template, data, true, core) || drop(def, data, true, core);
  }
  /* آخرُ موعدٍ لمريضٍ واحد هو الحَكَم: غاب عنه (no_show أو broken القديمة)، أو أُلغي بلا موعدٍ آخر بنفس اليوم (إعادةُ جدولةٍ لا غياب)
     ⇒ {id, date, status}، وإلا null. مشتركةٌ بين «غابوا» (patients.html) وقائمة واتساب بالبطاقة (pp-wa.js). المخطّطُ وبلا تاريخ لا يُحسبان. */
  function lastMissed(rows) {
    var list = (rows || []).filter(function (a) { return a && a.date && !a.is_planned; })
      .sort(function (a, b) { return (b.date + (b.time || '')).localeCompare(a.date + (a.time || '')); });
    var last = list[0];
    if (!last) return null;
    if (last.status === 'no_show' || last.status === 'broken') return { id: last.id, date: last.date, status: last.status };
    if (last.status !== 'cancelled') return null;
    var rebooked = list.some(function (b) { return b !== last && b.date === last.date && b.status !== 'cancelled'; });
    return rebooked ? null : { id: last.id, date: last.date, status: 'cancelled' };
  }
  function outcome(status) { return status === 'cancelled' ? 'أُلغي موعدكم' : 'لم تحضروا إلى موعدكم'; }
  /* v1169 (طلبُ المالك 28/12/2026): «رابط البوابة بيوصل بلا شرح» — {portal_features} = ما يجده المريض ببوابته، سطرٌ لكل قسمٍ
     **مفعّلٍ عند العيادة** (مفاتيحُ صفحة «بوابة المريض» نفسها)، فلا تعِد الرسالةُ بما لن يجده. cs = صفُّ clinic_settings (أو
     ما يطابقه من حقول الصفحة للمعاينة). o.consents: للمريض موافقاتٌ تنتظر توقيعه. الأشعةُ وخرائطُ الوجه لا تُذكر: تظهر لمن
     شوركت معه صورةٌ أو له جلسات وحده. portalTpl: كلُّ الأقسام مطفأة ⇒ سطرُ الرمز وسطرُ تقديمه («تجد فيها:») يُحذفان. */
  function portalFeatures(cs, o) {
    cs = cs || {}; o = o || {};
    var L = [], ap = cs.portal_show_appts !== false;
    if (ap) L.push('📅 مواعيدك القادمة');
    if (ap && (cs.booking_enabled === true || String(cs.clinic_phone || '').replace(/\D/g, ''))) L.push('🗓️ طلب موعد جديد');
    if (ap && cs.portal_allow_changes === true) L.push('🔁 إلغاء موعدك أو طلب تغييره');
    if (cs.portal_show_plan !== false) L.push('🦷 خطة علاجك');
    if (cs.portal_show_history !== false) L.push('🗂️ علاجاتك السابقة');
    if (cs.portal_show_notes !== false) L.push('📋 تعليمات ما بعد العلاج والوصفات');
    if (cs.portal_show_balance === true) L.push('💰 رصيد حسابك');
    if (o.consents && cs.portal_show_consents !== false) L.push('✍️ موافقات العلاج التي تنتظر توقيعك');
    return L.join('\n');
  }
  function portalTpl(template, features) {
    var t = String(template === null || template === undefined ? '' : template);
    if (features || t.indexOf('{portal_features}') === -1) return t;
    var out = [];
    t.split('\n').forEach(function (l) {
      if (l.indexOf('{portal_features}') === -1) { out.push(l); return; }
      if (out.length && /[:：]\s*$/.test(out[out.length - 1])) out.pop();
    });
    return out.join('\n').replace(/\n{3,}/g, '\n\n').replace(/\s+$/, '');
  }
  /* 24/12/2026 — رصيدُ المريض كنصٍّ جاهز لـ{balance_due}: عملتُه معه، وكلُّ عملةٍ لحالها (لا جمعَ بين عملتين).
     bags = طبقاتُ computeFinancials (بطاقة المريض) أو finMap (صفحة المرضى) — نفسُ الرقم المعروض «على المريض».
     credit = رصيدٌ مقدَّم لم يُخصم بعد من عملةٍ عليه فيها مبلغ ⇒ يُنبَّه إليه قبل المطالبة. */
  function due(bags) {
    var out = [], credit = [];
    [['SYP', 'ل.س', 0.5], ['USD', '$', 0.005]].forEach(function (c) {
      var b = bags && bags[c[0]]; if (!b) return;
      var t = Number(b.trueBalance) || 0, u = Number(b.unearnedCredit !== undefined ? b.unearnedCredit : b.unearned) || 0;
      if (!(t > c[2])) return;
      out.push(t.toLocaleString('en-US') + ' ' + c[1]);
      if (u > c[2]) credit.push(u.toLocaleString('en-US') + ' ' + c[1]);
    });
    return { text: out.join(' و '), credit: credit.join(' و ') };
  }
  /* رموزٌ بقيت بأقواسها بعد التعبئة (اخترعها المساعد أو كُتبت خطأً) — تصل المريضَ حرفياً لو أُرسلت.
     made = النصُّ من المساعد ⇒ «[المبلغ]» و«____» أيضاً فراغٌ تركه؛ بنصٍّ كتبه الطبيب هي كتابتُه فلا تُمسّ */
  function left(text, made) {
    var seen = {};
    return (String(text === null || text === undefined ? '' : text).match(made ? /\{+[^{}\n]{1,60}\}+|\[[^\[\]\n]{2,60}\]|_{3,}/g : /\{+[^{}\n]{1,60}\}+/g) || [])
      .filter(function (t) { return seen[t] ? false : (seen[t] = true); });
  }
  /* القالبُ يُحفظ برمز الرصيد لا بمبلغ مريض الحالة. الرقمُ كاملاً فقط: «50 ل.س» لا تُمسّ داخل «350 ل.س» */
  function unDue(body, dueText) {
    var b = String(body === null || body === undefined ? '' : body);
    if (!dueText) return b;
    return b.replace(new RegExp('(^|[^\\d,.])' + dueText.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'g'), function (m, p) { return p + '{balance_due}'; });
  }
  function aboutMoney(text) {
    var t = String(text || '').replace(/[\u064B-\u0652\u0640]/g, '');
    /* «دين» كلمةً كاملة (بضميرها): «لدينا» و«بدينا» و«دينية» ليست عن المال */
    return /(?:^|[^\u0621-\u064A])[وبلف]?(?:ال|لل|ل)?(?:دين(?:ه|ها|هم|ك|كم)?(?![\u0621-\u064A])|ديون|ذم[ةتم]|رصيد|مستحق|متبق|متأخرات|باقي|حساب|مبلغ|مبالغ|دفع|سداد|تسديد|[يتن]?سدد|[يتنا]دفع|قسط|[أا]قساط|فاتور|فواتير|فلوس|مصاري|مالي[ةه])/.test(t);
  }
  /* الأرقامُ التي معها عملة (أو كلُّ الأرقام: any) بقيمتها: «٥٠٠ ألف» = 500 و500000 */
  function amounts(text, any) {
    var t = String(text || '').replace(/[\u0660-\u0669]/g, function (d) { return d.charCodeAt(0) - 0x660; }).replace(/[\u066C,](?=\d)/g, '').replace(/\u066B/g, '.');
    var re = /(\$\s*)?(\d+(?:\.\d+)?)(\s*(?:ألف|الف|آلاف|مليون))?(\s*(?:ل\.?\s?س(?![\u0621-\u064A])|لير[ةها]|دولار|\$))?/g, m, out = [];
    while ((m = re.exec(t))) {
      if (!any && !m[1] && !m[4]) continue;
      var n = parseFloat(m[2]), k = m[3] ? (/مليون/.test(m[3]) ? 1e6 : 1e3) : 1;
      out.push(k === 1 ? [n] : [n, n * k]);
    }
    return out;
  }
  /* مبلغٌ في رسالة المساعد ليس من كلام الطبيب ولا من أرقام المريض ⇒ اخترعه */
  function strange(text, known) {
    var ok = {}; (known || []).forEach(function (s) { amounts(s, true).forEach(function (a) { a.forEach(function (n) { ok[n] = true; }); }); });
    return amounts(text).some(function (a) { return !a.some(function (n) { return ok[n]; }); });
  }
  /* حارسُ الإرسال بنافذتَي الرسالة: رمزٌ باقٍ ⇒ الزرُّ يقف ويُسمّى الرمز؛ وإلا فالتنبيهُ (إن وُجد) بلا إيقاف. */
  function guard(ta, btn, note, warn, made) {
    if (!ta) return true;
    var L = ta.disabled ? [] : left(ta.value, made);
    if (btn && !ta.disabled) btn.disabled = L.length > 0;
    if (note) {
      note.textContent = '';
      note.className = 'wa-note ' + (L.length ? 'wa-note-stop' : 'wa-note-warn');
      var W = [].concat(warn || []).filter(Boolean);
      note.style.display = (L.length || W.length) ? '' : 'none';
      if (L.length) {
        var add = function (tag, txt) { var e = document.createElement(tag); e.textContent = txt; if (tag === 'bdi') e.setAttribute('data-i18n-skip', ''); note.appendChild(e); };
        add('span', 'رمز بلا قيمة:'); add('bdi', L.join(' ')); note.appendChild(document.createTextNode('— '));
        add('span', 'اكتب القيمة مكانه أو احذفه ليعمل الإرسال.');
      } else W.forEach(function (w) { var e = document.createElement('div'); e.textContent = w; note.appendChild(e); });
    }
    return !L.length;
  }
  var NOTE = {
    none: 'لا يوجد مبلغ مستحق على هذا المريض — راجع الرسالة قبل الإرسال.',
    unknown: 'تعذّرت قراءة رصيد المريض — تأكّد من المبلغ قبل الإرسال.',
    credit: 'للمريض رصيد مقدّم لم يُخصم بعد — تأكّد من المبلغ قبل الإرسال.',
    strange: 'في الرسالة مبلغ ليس من كلامك ولا من رصيد المريض — تأكّد منه قبل الإرسال.'
  };
  /* تنبيهُ المال للنافذتين: d = نتيجةُ due() أو null (القراءةُ لم تكتمل). النصُّ لا يخصّ المال ⇒ لا تنبيه */
  function moneyNote(d, text) {
    if (!aboutMoney(text)) return '';
    return !d ? NOTE.unknown : (!d.text ? NOTE.none : (d.credit ? NOTE.credit : ''));
  }
  /* تنبيهاتُ مسودةٍ من المساعد: رصيدُ المريض + مبلغٌ مخترَع. vars = خريطةُ الرسالة (أرقامُ المريض) */
  function draftNotes(d, asked, text, vars) {
    var v = vars || {}, inst = !!v.remaining_total;
    return [strange(text, [asked, v.balance_due, v.installment_amount, v.remaining_total]) ? NOTE.strange : '', inst ? '' : moneyNote(d, asked)].filter(Boolean);
  }
  return { name: name, intro: intro, tpl: tpl, drop: drop, missed: missed, lastMissed: lastMissed, outcome: outcome, fill: fill, portalFeatures: portalFeatures, portalTpl: portalTpl, due: due, left: left, unDue: unDue, guard: guard, moneyNote: moneyNote, draftNotes: draftNotes };
})();

/* ═══ SyTooth — اسمُ السن بكل المنصة (السن الزائد ج2 · docs/SUPERNUMERARY.md) ═══════════════════════
   السنُّ الزائد رمزُه مضيف×10+موضع (1 الفراغُ الإنسي · 2 وراء آخر سن · 3 دهليزي · 4 حنكي/لساني)؛ رقمُه
   لا يُعرض أبداً — اسمُه بمكانه: «سن زائد بين 12 و13» · «سن زائد حنكي 16». أسماءُ FDI بالمضيف (بلا
   سياق تسنين — المخططُ وحده يسمّي بالمضيف الظاهر، pp-dental.js supPlace). مرآتُه الدلالية:
   isSupTooth بـpp-dental.js و portal.html (صفحةٌ عامة بلا هذا الملف) — scripts/prove-supernumerary.js. */
window.SyTooth = (function () {
  function validHost(h) { var q = Math.floor(h / 10), p = h % 10; return (q >= 1 && q <= 4 && p >= 1 && p <= 8) || (q >= 5 && q <= 8 && p >= 1 && p <= 5); }
  function isSup(n) {
    if (n === null || n === undefined || !/^\d{3}$/.test(String(n).trim())) return false;
    n = parseInt(n, 10); var h = Math.floor(n / 10), p = n % 10, q = Math.floor(h / 10), hp = h % 10;
    if (p < 1 || p > 4 || !validHost(h)) return false;
    if (p === 1 && hp === 1 && (q === 2 || q === 3 || q === 6 || q === 7)) return false;
    if (p === 2 && hp !== (q >= 5 ? 5 : 8)) return false;
    return true;
  }
  function place(n) {
    n = parseInt(n, 10); var h = Math.floor(n / 10), p = n % 10, q = Math.floor(h / 10), up = (q === 1 || q === 2 || q === 5 || q === 6);
    if (p === 1) {
      if (h % 10 === 1) { var t = (q % 2 === 1 ? q + 1 : q - 1) * 10 + 1; return 'بين ' + Math.min(h, t) + ' و' + Math.max(h, t); }
      return 'بين ' + (h - 1) + ' و' + h;
    }
    if (p === 2) return 'وحشي ' + h;
    if (p === 3) return 'دهليزي ' + h;
    return (up ? 'حنكي ' : 'لساني ') + h;
  }
  function s(n) { return n === null || n === undefined ? '' : String(n).trim(); }
  /* v838: اسمُ موضع الجلسة على السن بكل المنصة (المواعيد · لوحة التحكم · بطاقة المريض) بدل الرمز الخام (R1R2 · MOD · CROWN_FULL).
     مرآةٌ حرفية لـsurfLabelFor + rootAreaLabelFor + rootsCount بـpp-dental.js (المخطط وحده يحمّلها) — scripts/prove-appt-surface-names.js
     يقارن الاثنين على كل سنٍّ وكل رمز. الوتد (P1…) يُسمّى بجذره · رمزٌ مجهول لا يُعرض (لا رمزَ خاماً أبداً). */
  var SURF = { O: 'إطباقي', I: 'قاطع', M: 'إنسي', D: 'وحشي', B: 'دهليزي', L: 'لساني', V: 'لثوي' };
  var SPECIAL = { CROWN_FULL: 'التاج كامل', BRIDGE: 'جسر', PONTIC: 'سن وهمي', SPACER: 'حافظ مسافة', SOCKET: 'موقع القلع', VENEER: 'الوجه الدهليزي كاملاً' };   /* M287: الفينير */
  function morph(n) { n = s(n); return parseInt(isSup(n) ? Math.floor(parseInt(n, 10) / 10) : n, 10); }
  function rootsOf(h) {
    var p = h % 10, q = Math.floor(h / 10), prim = q >= 5 && q <= 8, qn = prim ? q - 4 : q, up = qn === 1 || qn === 2;
    if (p <= 3) return 1;
    if (prim) return up ? 3 : 2;
    if (p === 4) return up ? 2 : 1;
    if (p === 5) return 1;
    return up ? 3 : 2;
  }
  function rootName(rk, h) {
    var generic = 'جذر ' + rk.charAt(1);
    if (!h) return generic;
    var c = rootsOf(h), q = Math.floor(h / 10), qn = (q >= 5 && q <= 8) ? q - 4 : q, up = qn === 1 || qn === 2;
    if (parseInt(rk.charAt(1), 10) > c) return generic;
    if (c === 1) return 'الجذر';
    if (c === 2) return up ? (rk === 'R1' ? 'الجذر الدهليزي' : 'الجذر الحنكي') : (rk === 'R1' ? 'الجذر الإنسي' : 'الجذر الوحشي');
    return rk === 'R1' ? 'الجذر الدهليزي الإنسي' : rk === 'R2' ? 'الجذر الدهليزي الوحشي' : 'الجذر الحنكي';
  }
  function surf(code, n) {
    code = s(code);
    if (!code || code === 'WHOLE') return '';
    var h = morph(n);
    if (/^(P[123]){1,3}$/.test(code)) code = code.replace(/P/g, 'R');
    if (/^(R[123]){1,3}$/.test(code)) {
      var parts = code.match(/R[123]/g);
      if (parts.length > 1 && h && parts.length === rootsOf(h)) return 'كل الجذور';
      return parts.map(function (r) { return rootName(r, h); }).join(' + ');
    }
    if (SPECIAL[code]) return SPECIAL[code];
    if (/^[MODBLIV]+$/.test(code)) {
      var qq = Math.floor(h / 10);
      return code.split('').map(function (c) { return (c === 'L' && (qq === 1 || qq === 2)) ? 'حنكي' : SURF[c]; }).join('·');
    }
    return '';
  }
  return {
    /* v838: «إنسي·إطباقي·وحشي» · «كل الجذور» · «الجذر الحنكي» · «التاج كامل» — '' للسن كاملاً */
    surf: surf,
    /* v838: «السن 36 (كل الجذور)» · «السن 36» للسن كاملاً — موضعُ جلسةٍ داخل سطر */
    area: function (n, code) { var x = surf(code, n); return (isSup(s(n)) ? 'السن الزائد ' + place(s(n)) : 'السن ' + s(n)) + (x ? ' (' + x + ')' : ''); },
    isSup: isSup, place: place,
    /* «سن 12» · «سن زائد بين 12 و13» — شارةٌ أو بين قوسين */
    chip: function (n) { n = s(n); return isSup(n) ? 'سن زائد ' + place(n) : 'سن ' + n; },
    /* «السن 12» · «السن الزائد بين 12 و13» — داخل جملة */
    the: function (n) { n = s(n); return isSup(n) ? 'السن الزائد ' + place(n) : 'السن ' + n; },
    /* «12» · «زائد بين 12 و13» — خانةُ جدولٍ عنوانُها «السن» */
    num: function (n) { n = s(n); return isSup(n) ? 'زائد ' + place(n) : n; },
    /* M281: جلسةُ خدمةٍ على موقع زرعة (فكٌّ بلا سن) ⇒ رقمُ موقعها «36»، وغيرُها ''. من implant_site، أو من الوصف المغلق
       «موقع الزرعة 36» حين لا يحمل الصفُّ العمود (قوائمُ تختار أعمدتها). للقوائم التي لا تحمّل وحدةَ الزرع: المواعيد · التقارير · التنبيهات */
    siteNum: function (x) {
      if (!x || x.tooth_num) return '';
      var n = (x.implant_site != null && x.implant_site !== '') ? String(x.implant_site) : ((/^موقع الزرعة ([1-4][1-8])$/.exec(String(x.description == null ? '' : x.description)) || [])[1] || '');
      return /^[1-4][1-8]$/.test(n) ? n : '';
    },
    /* «موقع الزرعة 36» أو '' — موضعُ الجلسة بدل «الفك السفلي» */
    site: function (x) { var n = this.siteNum(x); return n ? 'موقع الزرعة ' + n : ''; },
    /* قائمةُ أسنانٍ نصّية «131، 12» (موافقات · وحدات) ⇒ كلُّ رمزٍ زائد باسمه */
    list: function (str) { return String(str == null ? '' : str).replace(/\d{3}/g, function (m) { return isSup(m) ? 'زائد ' + place(m) : m; }); }
  };
})();
/* ج2: حقلُ «رقم السن» بنافذة طلب المخبر (بطاقة المريض · صفحة المخابر) يحمل الرمز كما يُحفظ — سطرٌ تحته يسمّي السنَّ الزائد */
window.labToothHint = function () {
  var i = document.getElementById('labOrderTooth'), o = document.getElementById('labOrderToothName');
  if (!i || !o) return;
  var v = String(i.value || '').trim(), sup = window.SyTooth && window.SyTooth.isSup(v);
  if (i.getAttribute('data-max0') === null) i.setAttribute('data-max0', i.getAttribute('max') || '');
  if (sup) i.removeAttribute('max'); else if (i.getAttribute('data-max0')) i.setAttribute('max', i.getAttribute('data-max0'));   /* سهما الحقل لا يقصّان الرمز إلى 48/85 */
  o.textContent = sup ? window.SyTooth.chip(v) : '';   /* النصُّ وحده (الأيقونةُ بـCSS) — تترجمه الإنكليزية كاملاً */
  o.hidden = !sup;
};

/* ج2 (M256 · 11/12/2026): مادةُ التعويض على العلاج — مصدرٌ واحد للأسماء (صفحة العلاجات · ورقة طلب المخبر).
   القائمةُ مغلقة كقيد القاعدة treatments_material_chk؛ والمادةُ لا تغيّر الرسمَ على المخطط.
   يحمل الموادَّ: تاجٌ كامل · جسر · زرعة دائماً، وسطحُ تاجٍ حين يُرسل للمخبر (ترصيعة/فينير). */
window.SyMaterial = (function () {
  var CODES = ['pfm', 'zirconia', 'emax', 'metal', 'gold', 'temp', 'composite'];
  var LABEL = { pfm: 'خزف على معدن', zirconia: 'زركون', emax: 'e.max', metal: 'معدن', gold: 'ذهب', temp: 'مؤقت', composite: 'كومبوزيت مخبري' };
  function norm(c) { return CODES.indexOf(c) >= 0 ? c : ''; }
  function label(c) { return LABEL[norm(c)] || ''; }
  function applies(target, needsLab) { return target === 'crown_full' || target === 'bridge' || target === 'implant' || (target === 'crown' && !!needsLab); }
  return { CODES: CODES, LABEL: LABEL, norm: norm, label: label, applies: applies };
})();
