/* ═════════════════════════════════════════════════════════════════════════════════════════
   SyDent — ceph-ai.js (م2 · ج4): «✨ اقتراح النقاط» لتحليل السيفالومتريك
   ─────────────────────────────────────────────────────────────────────────────────────────
   نموذجٌ صغير مدرَّب عندنا (scripts/ceph-ai) على صور ISBI 2015 المفتوحة (CC BY 4.0 — models/ceph-v1/README.md).
   يعمل داخل المتصفح (onnxruntime-web · WASM) — الصورةُ لا تغادر جهاز الطبيب، ولا يُرسل شيءٌ لأي خادم.
   يُحمَّل عند أول طلب فقط (≈ 22 م.ب، ثم من الكاش).

   الناتج اقتراحٌ لا نقطة: 13 من الـ21 (ما تعلّمه النموذج)، تُرسم بنفسجيةً ولا تدخل أي حساب حتى يثبّتها الطبيب
   (ceph.js). النقاطُ التي وضعها الطبيب لا يُقترح فوقها.

   الهندسةُ هنا مرآةٌ حرفية لـ scripts/ceph-ai/data.py (المرحلتان، التطبيع، فكُّ الخرائط) — يثبتها
   scripts/prove-ceph-ai.js (القسمُ النقي) و scripts/dom-smoke/ceph/run.py (المتصفح مقابل بايثون).
   ═════════════════════════════════════════════════════════════════════════════════════════ */
(function (root) {
  'use strict';

  var MODEL = 'ceph-v1';
  var BASE = '/models/' + MODEL + '/';
  var ORT_DIR = '/vendor/ort-1.31.1/';
  var IN_H = 320, IN_W = 256, STRIDE = 2, REF_H = 800, PATCH = 64, NUM = 19;
  // ترتيبُ ISBI 2015 ← رمزُ SyDent (null: نقطةٌ يتعلّمها النموذج ولا نستعملها — الشفتان، تحت الأنف، الذقن الرخو، PNS، Articulare)
  var ISBI = ['S', 'N', 'Or', 'Po', 'A', 'B', 'Pog', 'Me', 'Gn', 'Go', 'L1', 'U1', null, null, null, null, null, 'ANS', null];
  var CODES = ISBI.filter(Boolean);
  // حدُّ الثقة لكل نقطة (كتلةُ الاحتمال في نافذة القمة) — يُضبط من نتائج الاختبار (report.json)؛ تحته لا يُقترح شيء
  var MIN_CONF = 0.15;

  /* ── القسمُ النقي (node) ── */
  function geom1(W, H) {
    var s = Math.min(IN_W / W, IN_H / H);
    var Lw = Math.max(1, Math.round(W * s)), Lh = Math.max(1, Math.round(H * s));
    return { Lw: Lw, Lh: Lh, ox: Math.floor((IN_W - Lw) / 2), oy: Math.floor((IN_H - Lh) / 2) };
  }
  function from1(u, W, H) {   // فهرسُ اللوحة ← فهرسُ الصورة الأصلية
    var g = geom1(W, H);
    return { x: (u.x - g.ox + 0.5) / (g.Lw / W) - 0.5, y: (u.y - g.oy + 0.5) / (g.Lh / H) - 0.5 };
  }
  function to1(p, W, H) {
    var g = geom1(W, H);
    return { x: (p.x + 0.5) * (g.Lw / W) - 0.5 + g.ox, y: (p.y + 0.5) * (g.Lh / H) - 0.5 + g.oy };
  }
  function geomR(W, H) { return { Rw: Math.max(1, Math.round(W * REF_H / H)), Rh: REF_H }; }
  function toR(p, W, H) { var g = geomR(W, H); return { x: (p.x + 0.5) * (g.Rw / W) - 0.5, y: (p.y + 0.5) * (g.Rh / H) - 0.5 }; }
  function fromR(q, W, H) { var g = geomR(W, H); return { x: (q.x + 0.5) / (g.Rw / W) - 0.5, y: (q.y + 0.5) / (g.Rh / H) - 0.5 }; }

  // المئينان 1 و99 بطريقة numpy (استيفاءٌ خطي بين القيم المرتّبة) من مدرّج 256
  function percentiles(hist, n) {
    function at(q) {
      var pos = (n - 1) * q, lo = Math.floor(pos), hi = Math.ceil(pos), f = pos - lo;
      return valueAt(lo) * (1 - f) + valueAt(hi) * f;
    }
    function valueAt(rank) { var acc = 0; for (var v = 0; v < 256; v++) { acc += hist[v]; if (acc > rank) return v; } return 255; }
    var p1 = at(0.01), p99 = at(0.99);
    return { p1: p1, p99: Math.max(p99, p1 + 1) };
  }
  // رمادي بوزن الإضاءة — صورُ الأشعة رماديةٌ أصلاً، فالأوزانُ لا تغيّر شيئاً إلا لصورةٍ ملوّنة
  function gray(r, g, b) { return Math.round(0.299 * r + 0.587 * g + 0.114 * b); }
  function normalizer(st, invert) {
    var d = st.p99 - st.p1;
    return function (v) { var x = (v - st.p1) / d; x = x < 0 ? 0 : (x > 1 ? 1 : x); if (invert) x = 1 - x; return (x - 0.5) / 0.25; };
  }

  // فكُّ خريطةٍ واحدة: softmax · القمة · متوسطٌ موزون في نافذة (2w+1)² · كتلةُ النافذة = الثقة (مرآةُ decode بـtrain.py)
  function decode(h, off, H, W, win) {
    var n = H * W, mx = -Infinity, i;
    for (i = 0; i < n; i++) if (h[off + i] > mx) mx = h[off + i];
    var sum = 0, best = 0, bi = 0, e;
    for (i = 0; i < n; i++) { e = Math.exp(h[off + i] - mx); sum += e; if (e > best) { best = e; bi = i; } }
    var y0 = Math.floor(bi / W), x0 = bi - y0 * W, sx = 0, sy = 0, sw = 0;
    for (var y = Math.max(0, y0 - win); y < Math.min(H, y0 + win + 1); y++) {
      for (var x = Math.max(0, x0 - win); x < Math.min(W, x0 + win + 1); x++) {
        e = Math.exp(h[off + y * W + x] - mx) / sum; sx += e * x; sy += e * y; sw += e;
      }
    }
    return { x: sx / sw, y: sy / sw, c: sw };
  }

  // نقاطُ الطبيب تغلب: لا اقتراح لرمزٍ موضوع، ولا لما دون الثقة، ولا لما خرج عن الصورة
  function pickSuggestions(raw, placed, W, H, minConf) {
    var out = {};
    CODES.forEach(function (k) {
      var s = raw[k];
      if (!s || (placed && placed[k])) return;
      if (!(s.c >= (minConf == null ? MIN_CONF : minConf))) return;
      if (!(s.x >= 0 && s.y >= 0 && s.x <= W && s.y <= H)) return;
      out[k] = { x: Math.round(s.x * 10) / 10, y: Math.round(s.y * 10) / 10, c: Math.round(s.c * 1000) / 1000 };
    });
    return out;
  }

  /* ── المتصفح ── */
  var ortP = null, sessP = null;
  function loadScript(src) {
    return new Promise(function (res, rej) {
      var s = document.createElement('script'); s.src = src; s.async = true;
      s.onload = function () { res(); }; s.onerror = function () { rej(new Error('script')); };
      document.head.appendChild(s);
    });
  }
  function ort() {
    if (!ortP) {
      ortP = (window.ort ? Promise.resolve() : loadScript(ORT_DIR + 'ort.wasm.min.js')).then(function () {
        var o = window.ort;
        if (!o) throw new Error('ort');
        o.env.wasm.wasmPaths = ORT_DIR;
        o.env.wasm.numThreads = 1;   // بلا SharedArrayBuffer (الصفحةُ ليست cross-origin isolated)
        o.env.wasm.proxy = false;
        return o;
      });
      ortP.catch(function () { ortP = null; });
    }
    return ortP;
  }
  function sessions() {
    if (!sessP) {
      sessP = ort().then(function (o) {
        var opt = { executionProviders: ['wasm'], graphOptimizationLevel: 'all' };
        return Promise.all([o.InferenceSession.create(BASE + 'ceph1.onnx', opt), o.InferenceSession.create(BASE + 'ceph2.onnx', opt)])
          .then(function (s) { return { ort: o, s1: s[0], s2: s[1] }; });
      });
      sessP.catch(function () { sessP = null; });
    }
    return sessP;
  }
  function canvas(w, h) {
    var c = document.createElement('canvas'); c.width = w; c.height = h;
    var x = c.getContext('2d', { willReadFrequently: true });
    x.imageSmoothingEnabled = true; x.imageSmoothingQuality = 'high';
    return { c: c, x: x };
  }
  // تصغيرٌ بالتنصيف المتتالي ثم خطوةٌ أخيرة — أقربُ ما يكون لمرشّح المساحة (INTER_AREA) بلا قراءة بكسلات يدوية
  function shrink(src, W, H, w, h) {
    var cur = src, cw = W, ch = H;
    while (cw / 2 >= w * 1.0001 && ch / 2 >= h * 1.0001) {
      var nw = Math.max(1, Math.round(cw / 2)), nh = Math.max(1, Math.round(ch / 2)), t = canvas(nw, nh);
      t.x.drawImage(cur, 0, 0, cw, ch, 0, 0, nw, nh); cur = t.c; cw = nw; ch = nh;
    }
    var f = canvas(w, h); f.x.drawImage(cur, 0, 0, cw, ch, 0, 0, w, h);
    return f;
  }
  function stats(bmp, W, H) {
    // المئينان من الصورة كاملة (بدقةٍ لا تتجاوز 1024 بكسلاً بالضلع — تكفي للمدرّج)
    var k = Math.min(1, 1024 / Math.max(W, H)), w = Math.max(1, Math.round(W * k)), h = Math.max(1, Math.round(H * k));
    var c = k < 1 ? shrink(bmp, W, H, w, h) : (function () { var t = canvas(W, H); t.x.drawImage(bmp, 0, 0); return t; })();
    var d = c.x.getImageData(0, 0, c.c.width, c.c.height).data, hist = new Array(256).fill(0), n = 0;
    for (var i = 0; i < d.length; i += 4) { hist[gray(d[i], d[i + 1], d[i + 2])]++; n++; }
    return percentiles(hist, n);
  }
  function toTensor(imgData, norm, out, off) {
    var d = imgData.data;
    for (var i = 0, j = 0; i < d.length; i += 4, j++) out[off + j] = d[i + 3] === 0 ? (0 - 0.5) / 0.25 : norm(gray(d[i], d[i + 1], d[i + 2]));
  }

  /* src: Blob · عنصرُ صورة محمّل (رابط blob: — الـCSP لا يسمح بـfetch له) · أو رابطُ https (رابطٌ موقَّع طازج).
     opts: { invert, placed, onStage(t) }. ⇒ { points: {code:{x,y,c}}, raw, ms, w, h } */
  async function bitmapOf(src) {
    if (typeof src === 'string') {
      var resp = await fetch(src, { credentials: 'omit' });
      if (!resp.ok) throw new Error('http ' + resp.status);
      return createImageBitmap(await resp.blob());
    }
    return createImageBitmap(src);   // Blob · HTMLImageElement · canvas
  }
  async function suggest(src, opts) {
    opts = opts || {};
    var t0 = Date.now(), stage = opts.onStage || function () {};
    stage('load');
    var S = await sessions();
    var bmp = await bitmapOf(src);
    var W = bmp.width, H = bmp.height;
    stage('run');
    var norm = normalizer(stats(bmp, W, H), !!opts.invert);
    // المرحلة 1
    var g = geom1(W, H), L = shrink(bmp, W, H, g.Lw, g.Lh), cv = canvas(IN_W, IN_H);
    cv.x.fillStyle = '#000'; cv.x.fillRect(0, 0, IN_W, IN_H); cv.x.drawImage(L.c, g.ox, g.oy);
    var x1 = new Float32Array(IN_W * IN_H), id1 = cv.x.getImageData(0, 0, IN_W, IN_H);
    toTensor(id1, norm, x1, 0);
    // خارجَ الصورة أسود بعد التطبيع (0 ⇒ −2) كما بالتدريب، لا قيمةَ p1 المطبّعة
    for (var yy = 0; yy < IN_H; yy++) for (var xx = 0; xx < IN_W; xx++) {
      if (xx < g.ox || yy < g.oy || xx >= g.ox + g.Lw || yy >= g.oy + g.Lh) x1[yy * IN_W + xx] = -2;
    }
    var r1 = await S.s1.run({ x: new S.ort.Tensor('float32', x1, [1, 1, IN_H, IN_W]) });
    var h1 = r1.h.data, HH = IN_H / STRIDE, WW = IN_W / STRIDE, est = [];
    for (var k = 0; k < NUM; k++) {
      var d1 = decode(h1, k * HH * WW, HH, WW, 3);
      est.push(from1({ x: d1.x * STRIDE + 0.5, y: d1.y * STRIDE + 0.5 }, W, H));
    }
    // المرحلة 2: رقعةٌ حول كل نقطةٍ مستعملة
    var gr = geomR(W, H), R = shrink(bmp, W, H, gr.Rw, gr.Rh), use = [];
    ISBI.forEach(function (c, i) { if (c && !(opts.placed && opts.placed[c])) use.push(i); });
    var raw = {};
    if (use.length) {
      var x2 = new Float32Array(use.length * PATCH * PATCH), pc = canvas(PATCH, PATCH), cs = [];
      use.forEach(function (i, n) {
        var c = toR(est[i], W, H); cs.push(c);
        pc.x.clearRect(0, 0, PATCH, PATCH);
        pc.x.drawImage(R.c, PATCH / 2 - 0.5 - c.x, PATCH / 2 - 0.5 - c.y);
        toTensor(pc.x.getImageData(0, 0, PATCH, PATCH), norm, x2, n * PATCH * PATCH);
      });
      var r2 = await S.s2.run({ x: new S.ort.Tensor('float32', x2, [use.length, 1, PATCH, PATCH]) });
      var h2 = r2.h.data, P2 = PATCH * PATCH;
      use.forEach(function (i, n) {
        var d2 = decode(h2, (n * NUM + i) * P2, PATCH, PATCH, 4), c = cs[n];
        var q = { x: d2.x + c.x - (PATCH / 2 - 0.5), y: d2.y + c.y - (PATCH / 2 - 0.5) };
        var p = fromR(q, W, H);
        raw[ISBI[i]] = { x: p.x, y: p.y, c: d2.c };
      });
    }
    try { bmp.close(); } catch (e) {}
    if (opts.debug) opts.debug.x1 = Array.from(x1);   // للمثبت: مدخلُ المرحلة الأولى
    return { points: pickSuggestions(raw, opts.placed, W, H), raw: raw, coarse: est, ms: Date.now() - t0, w: W, h: H };
  }

  var api = {
    MODEL: MODEL, CODES: CODES, ISBI: ISBI, MIN_CONF: MIN_CONF,
    geom1: geom1, from1: from1, to1: to1, geomR: geomR, toR: toR, fromR: fromR,
    percentiles: percentiles, normalizer: normalizer, decode: decode, pickSuggestions: pickSuggestions,
    suggest: suggest, warm: function () { return sessions().then(function () { return true; }); }
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.SyCephAI = api;
})(typeof window !== 'undefined' ? window : this);
