/* ══════════════════════════════════════════════════════════════════
   SyDent — signup-card.js · صورة البطاقة النقابية: تجهيزُها ورفعُها (M301 · M303)
   ──────────────────────────────────────────────────────────────────
   مصدرٌ واحد تستعمله صفحتان: التسجيل (auth.html — الصورة ترافق الطلب) والانتظار
   (pending.html — صاحبُ طلبٍ ناقص يرفعها أو يبدّلها). الحدودُ مرآةُ الحاوية الخاصة
   syndicate-cards: 5MB · JPEG/PNG/WebP/HEIC/HEIF · مجلدُ الحساب {uid}/ وحده.
   الاستعمال:
     SyCard.type(file)            → نوعُ الصورة المدعوم أو '' (ليست صورة)
     SyCard.shrink(file)          → Promise<{ blob, type, ext }> — دائماً JPEG بأطول ضلع 1800؛
                                    يرفض بـError('heic') (صيغةٌ لا يفكّها هذا المتصفح) أو Error('type') أو Error('big')
     SyCard.upload(sb, uid, card) → Promise<المسار | null> — محاولتان
   ══════════════════════════════════════════════════════════════════ */
(function () {
  'use strict';
  var MAX = 5 * 1024 * 1024;          // حدُّ الحاوية syndicate-cards (M301)
  var SRC_MAX = 25 * 1024 * 1024;     // صورةُ الكاميرا الخام قبل التصغير
  var SIDE = 1800;                    // أطول ضلعٍ بعد التصغير — يكفي لقراءة الاسم والرقم
  var BUCKET = 'syndicate-cards';
  var TYPES = /^image\/(jpeg|png|webp|heic|heif)$/;

  function type(file) {
    var t = String((file && file.type) || '').toLowerCase();
    if (t === 'image/jpg') t = 'image/jpeg';
    if (TYPES.test(t)) return t;
    if (t) return '';                         // نوعٌ معلَن وليس صورةً مدعومة
    var m = /\.(jpe?g|png|webp|heic|heif)$/i.exec(String((file && file.name) || ''));   // بعض منتقيات أندرويد لا تعلن النوع
    if (!m) return '';
    var e = m[1].toLowerCase();
    return (e === 'jpg' || e === 'jpeg') ? 'image/jpeg' : 'image/' + e;
  }

  // ⇒ { blob, type: 'image/jpeg', ext: 'jpg' } دائماً: ما يُرفع هو ما رسمه المتصفح نفسه — فيفتحه المشرف بأي متصفح.
  // صورةٌ لا يفكّها هذا المتصفح لا تُرفع كما هي (M305): HEIC خارج Safari كانت تصل المشرفَ ملفاً لا يُعرض بـChrome،
  // وملفٌّ تالف بامتداد صورة لا قيمةَ له. Safari يفكّ HEIC فتصير JPEG كغيرها.
  function shrink(file) {
    return new Promise(function (resolve, reject) {
      var url = URL.createObjectURL(file), img = new Image(), settled = false;
      var end = function (fn, v) { if (settled) return; settled = true; try { URL.revokeObjectURL(url); } catch (e) {} fn(v); };
      var unreadable = function () {
        var t = type(file);
        end(reject, new Error((t === 'image/heic' || t === 'image/heif') ? 'heic' : 'type'));
      };
      img.onload = function () {
        try {
          var w = img.naturalWidth, h = img.naturalHeight;
          if (!w || !h) return unreadable();
          var k = Math.min(1, SIDE / Math.max(w, h));
          var cv = document.createElement('canvas');
          cv.width = Math.max(1, Math.round(w * k)); cv.height = Math.max(1, Math.round(h * k));
          var cx = cv.getContext('2d');
          cx.fillStyle = 'white';              // PNG شفاف ⇒ خلفيةٌ بيضاء لا سوداء
          cx.fillRect(0, 0, cv.width, cv.height);
          cx.drawImage(img, 0, 0, cv.width, cv.height);
          cv.toBlob(function (b) {
            if (!b || !b.size) return unreadable();
            if (b.size > MAX) return end(reject, new Error('big'));
            end(resolve, { blob: b, type: 'image/jpeg', ext: 'jpg' });
          }, 'image/jpeg', 0.85);
        } catch (e) { unreadable(); }
      };
      img.onerror = unreadable;
      img.src = url;
    });
  }

  // يرفع الصورة إلى {uid}/card-<وقت>.<امتداد> بجلسة صاحب الحساب. محاولتان؛ «موجودٌ مسبقاً» بالثانية = الأولى وصلت وجوابُها ضاع.
  async function upload(sb, uid, card) {
    if (!sb || !uid || !card || !card.blob) return null;
    var path = uid + '/card-' + Date.now() + '.' + card.ext;
    for (var i = 0; i < 2; i++) {
      try {
        var up = await sb.storage.from(BUCKET).upload(path, card.blob, { contentType: card.type, upsert: false });
        if (!up.error) return path;
        if (i > 0 && /exist|duplicate/i.test(String(up.error.message || ''))) return path;
      } catch (e) {}
    }
    return null;
  }

  window.SyCard = { MAX: MAX, SRC_MAX: SRC_MAX, SIDE: SIDE, BUCKET: BUCKET, type: type, shrink: shrink, upload: upload };
})();
