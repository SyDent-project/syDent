/* م2 (ج4) — prover for «✨ اقتراح النقاط»: ceph-ai.js (pure part) · its use in ceph.js · the wiring (page, cache-bust,
   CSP, vendor runtime, model files) · English. Standalone, on the live files.
   (1) geometry = scripts/ceph-ai/data.py, value for value: input sizes, stride, REF_H, patch; letterbox and the patch
       frame round-trip to the pixel for portrait, landscape and odd sizes; the ISBI→SyDent map has 13 known codes;
   (2) numbers: percentiles follow numpy's linear rule · the normaliser clips and inverts · decode finds a sub-cell
       peak and its confidence (sharp ⇒ high, flat ⇒ low) · suggestions never cover a placed point, drop low
       confidence and points off the image;
   (3) ceph.js: the gate is the AI assistant's own (aiAssistAvailable) · a suggestion lives in C.ai, never in the saved
       payload · accepting is the only way in (button, drag, accept-all) and is gated like any edit · accept-all is
       audited · the purple is the AI colour;
   (4) wiring: page loads ceph-ai.js after ceph.js · cache-bust numbers it · the CSP allows WebAssembly and nothing
       wider · the runtime is vendored (pinned name + SHA-256 in vendor/README.md) · the model files exist with their
       licence note and the held-out report;
   (5) English for every new string.
   --self-test: every mutant must turn red. */
'use strict';
const fs = require('fs'), vm = require('vm'), path = require('path'), crypto = require('crypto');
const ROOT = path.join(__dirname, '..');
const read = f => fs.readFileSync(path.join(ROOT, f), 'utf8');
const FILES = ['ceph-ai.js', 'ceph.js', 'ceph-core.js', 'patient-profile.html', 'patient-profile.css', 'scripts/cache-bust.sh', 'vercel.json', 'vendor/README.md',
  'scripts/ceph-ai/model.py', 'scripts/ceph-ai/data.py', 'i18n-en.js', 'settings.html', 'models/ceph-v1/README.md', 'models/ceph-v1/report.json', 'models/ceph-v1/CREDITS.txt', 'vendor/ort-1.31.1/LICENSE.txt'];
const F = {};
FILES.forEach(f => { try { F[f] = read(f); } catch (e) { F[f] = ''; } });

function run(F) {
  let pass = 0, fail = 0;
  const ok = (c, m) => { if (c) pass++; else { fail++; if (!run.quiet) console.log('FAIL', m); } };
  const near = (a, b, t) => Math.abs(a - b) <= (t == null ? 1e-6 : t);
  const mod = { exports: {} }, cm = { exports: {} };
  try { vm.runInNewContext(F['ceph-ai.js'], { module: mod, window: undefined, Math, Date, Promise }); } catch (e) { ok(false, 'ceph-ai loads: ' + e.message); return { pass, fail }; }
  try { vm.runInNewContext(F['ceph-core.js'], { module: cm, window: null }); } catch (e) { ok(false, 'core loads'); return { pass, fail }; }
  const A = mod.exports, K = cm.exports, W = F['ceph.js'], PY = F['scripts/ceph-ai/model.py'] + F['scripts/ceph-ai/data.py'];

  /* ── (1) geometry = python ── */
  const pyNum = n => { const m = PY.match(new RegExp('\\b' + n + '\\s*=\\s*(\\d+)')); return m ? +m[1] : NaN; };
  const jsNum = n => { const m = F['ceph-ai.js'].match(new RegExp('\\b' + n + '\\s*=\\s*(\\d+)')); return m ? +m[1] : NaN; };
  ['IN_H', 'IN_W', 'REF_H', 'PATCH', 'NUM'].forEach(n => ok(pyNum(n) === jsNum(n) && pyNum(n) > 0, n + ' same in python and js (' + pyNum(n) + ' / ' + jsNum(n) + ')'));
  ok(pyNum('OUT_STRIDE') === jsNum('STRIDE'), 'heatmap stride same');
  const pyIsbi = (PY.match(/ISBI = \[([^\]]*)\]/) || [])[1] || '';
  const pyList = pyIsbi.split(',').map(s => s.trim()).filter(Boolean).map(s => s === 'None' ? null : s.replace(/'/g, ''));
  ok(JSON.stringify(pyList) === JSON.stringify(A.ISBI), 'ISBI→SyDent map same in python and js');
  ok(A.CODES.length === 13 && A.CODES.every(c => K.BY_KEY[c]) && new Set(A.CODES).size === 13, '13 distinct SyDent codes');
  ok(/x = clip\(\(v−p1\)\/\(p99−p1\), 0, 1\); input = \(x−0\.5\)\/0\.25/.test(F['scripts/ceph-ai/data.py']) && /return \(x - 0\.5\) \/ 0\.25;/.test(F['ceph-ai.js']), 'same normalisation in both');
  [[1935, 2400], [2880, 2304], [1000, 1000], [1201, 997], [640, 3000]].forEach(([w, h]) => {
    const g = A.geom1(w, h);
    ok(g.Lw <= 256 && g.Lh <= 320 && (g.Lw === 256 || g.Lh === 320) && g.ox >= 0 && g.oy >= 0, 'letterbox fits ' + w + 'x' + h);
    const pts = [{ x: 0, y: 0 }, { x: w - 1, y: h - 1 }, { x: w * 0.37, y: h * 0.81 }];
    ok(pts.every(p => { const q = A.from1(A.to1(p, w, h), w, h); return near(q.x, p.x, 1e-6) && near(q.y, p.y, 1e-6); }), 'stage-1 frame round-trips ' + w + 'x' + h);
    ok(pts.every(p => { const q = A.fromR(A.toR(p, w, h), w, h); return near(q.x, p.x, 1e-6) && near(q.y, p.y, 1e-6); }), 'stage-2 frame round-trips ' + w + 'x' + h);
    const c = A.to1({ x: (w - 1) / 2, y: (h - 1) / 2 }, w, h);
    ok(near(c.x, g.ox + (g.Lw - 1) / 2, 1e-6) && near(c.y, g.oy + (g.Lh - 1) / 2, 1e-6), 'image centre lands on the letterbox centre ' + w + 'x' + h);
  });
  ok(A.geomR(1935, 2400).Rh === 800 && A.geomR(1935, 2400).Rw === 645, 'stage-2 shrink: height 800, width by aspect');
  // قيمٌ مأخوذةٌ من data.py (geom1) لثلاثة مقاسات — اللوحةُ نفسُها بالبكسل
  ok(JSON.stringify(A.geom1(640, 3000)) === JSON.stringify({ Lw: 68, Lh: 320, ox: 94, oy: 0 }) && JSON.stringify(A.geom1(2880, 2304)) === JSON.stringify({ Lw: 256, Lh: 205, ox: 0, oy: 57 })
     && JSON.stringify(A.geom1(1935, 2400)) === JSON.stringify({ Lw: 256, Lh: 318, ox: 0, oy: 1 }), 'letterbox = python, pixel for pixel — got ' + JSON.stringify([A.geom1(640, 3000), A.geom1(2880, 2304), A.geom1(1935, 2400)]));

  /* ── (2) numbers ── */
  const hist = new Float64Array(256); for (let v = 0; v < 100; v++) hist[v] = 1;   // values 0..99, one each
  const pc = A.percentiles(hist, 100);
  ok(near(pc.p1, 0.99, 1e-9) && near(pc.p99, 98.01, 1e-9), 'percentiles = numpy linear (0.99 / 98.01) — got ' + pc.p1 + ' / ' + pc.p99);
  const flat = new Float64Array(256); flat[7] = 50;
  ok(A.percentiles(flat, 50).p99 === 8, 'a flat image still has a positive range');
  const nm = A.normalizer({ p1: 10, p99: 110 }, false), ni = A.normalizer({ p1: 10, p99: 110 }, true);
  ok(nm(10) === -2 && nm(110) === 2 && nm(0) === -2 && nm(255) === 2 && nm(60) === 0 && ni(10) === 2, 'normaliser clips to −2…2 and inverts on request');
  const H = 40, Wd = 30, map = new Float32Array(H * Wd);
  for (let y = 0; y < H; y++) for (let x = 0; x < Wd; x++) map[y * Wd + x] = -((x - 12.3) ** 2 + (y - 25.6) ** 2) / (2 * 1.5 * 1.5);
  const d = A.decode(map, 0, H, Wd, 3);
  ok(near(d.x, 12.3, 0.05) && near(d.y, 25.6, 0.05) && d.c > 0.95, 'decode: sub-cell peak and high confidence — got ' + JSON.stringify(d));
  const flatMap = new Float32Array(H * Wd);
  ok(A.decode(flatMap, 0, H, Wd, 3).c < 0.05, 'decode: a flat map has low confidence');
  const two = new Float32Array(2 * H * Wd); two.set(map, H * Wd);
  const d2 = A.decode(two, H * Wd, H, Wd, 3);
  ok(near(d2.x, 12.3, 0.05), 'decode reads the channel at its offset');
  const raw = { S: { x: 10, y: 10, c: 0.9 }, N: { x: 50.04, y: 60.06, c: 0.9 }, A: { x: 5, y: 5, c: 0.01 }, B: { x: -3, y: 5, c: 0.9 }, Pog: { x: 101, y: 5, c: 0.9 }, Ba: { x: 5, y: 5, c: 0.9 } };
  const sg = A.pickSuggestions(raw, { S: { x: 1, y: 1 } }, 100, 100);
  ok(!sg.S && sg.N && sg.N.x === 50 && sg.N.y === 60.1 && !sg.A && !sg.B && !sg.Pog && !sg.Ba, 'suggestions: never over a placed point, not below confidence, not off the image, only learned codes — got ' + JSON.stringify(sg));

  /* ── (3) ceph.js ── */
  ok(/function aiOn\(\) \{ return typeof window\.aiAssistAvailable === 'function' && !!window\.aiAssistAvailable\(\); \}/.test(W), 'the gate is the AI assistant gate');
  ok(/aiOk = aiOn\(\) && editable && !!window\.SyCephAI;/.test(W) && /if \(C\.aiBusy \|\| !aiOn\(\) \|\| !canEdit\(\) \|\| locked\(\)/.test(W) && /if \(!canEdit\(\) \|\| locked\(\) \|\| !aiOn\(\)\) return;\n    var list = /.test(W),
     'button, run and accept are all gated (assistant · editable · not locked)');
  ok(/if \(!aiOn\(\) \|\| !canEdit\(\)\) \{ C\.ai = \{\}; return; \}/.test(W), 'turning the assistant off clears what is shown');
  ok(/function payload\(\) \{ return \{ points: JSON\.parse\(K\.pointsKey\(C\.P\)\)/.test(W) && !/C\.ai[^\n]*pointsKey|pointsKey\(C\.ai/.test(W), 'the saved payload is the doctor\'s points only');
  ok((W.match(/C\.P\[k\] = \{ x: C\.ai\[k\]\.x, y: C\.ai\[k\]\.y \}/g) || []).length === 1, 'one place turns a suggestion into a point (acceptAi)');
  ok(/if \(dr\.moved\) acceptAi\(\[dr\.ai\]\);/.test(W) && /function \(\) \{ if \(C\.cur\) acceptAi\(\[C\.cur\]\); \}/.test(W) && /function \(\) \{ acceptAi\(null\); \}/.test(W), 'drag, «✓ تثبيت» and «✓ تثبيت الكل» go through acceptAi');
  ok(/if \(!codes\) audit\('تثبيت نقاط سيفالومتريك مقترحة آلياً: '/.test(W), 'accept-all is audited');
  ok(/invert: C\.srcInvert, placed: C\.P,/.test(W), 'the model gets the placed points and the source inversion');
  ok(/res = await window\.SyCephAI\.suggest\(await aiSource\(\), \{/.test(W) && /if \(C\.blobUrl && C\.src === C\.blobUrl\) return E\.img;/.test(W)
     && /await urlForDoc\(C\.doc\) : null; if \(u\) return u;/.test(W), 'image for the model: the loaded element for a DICOM blob (CSP forbids fetching blob:), a fresh signed URL otherwise');
  ok(/if \(!resp\.ok\) throw new Error\('http ' \+ resp\.status\);/.test(F['ceph-ai.js']) && /return createImageBitmap\(src\);   \/\/ Blob · HTMLImageElement · canvas/.test(F['ceph-ai.js']), 'ceph-ai: a failed download is an error, not an image; elements and blobs are read directly');
  ok(/E\.aiCredit = el\('div', 'cph-ai-c', 'النموذج مدرَّب على بيانات ISBI 2015 المفتوحة · Wang وآخرون · CC BY 4\.0'\);/.test(W) && /E\.aiNote, E\.aiCredit\]/.test(W), 'the data credit is shown with the suggestions (CC BY)');
  ok(/if \(seq !== C\.aiSeq \|\| !C\.open \|\| !C\.doc \|\| C\.doc\.id !== docId\) return;/.test(W) && /C\.ai = \{\}; C\.aiBusy = ''; C\.aiSeq\+\+; C\.srcInvert = false;/.test(W), 'a late answer for another image is dropped; a new image starts clean');
  ok(/\.cph-ai-b\{[^}]*border:1px solid var\(--purple-bd\);background:var\(--purple-soft\);color:var\(--purple-fg\);/.test(F['patient-profile.css']) && /\.cph-p\.ai circle\{[^}]*stroke:var\(--purple\);/.test(F['patient-profile.css']), 'purple = AI (button and marks)');

  // أسماءُ النقاط: عناقيدُ متقاربة (كما على الصورة الحقيقية) بلا تراكب، بكل تكبير
  const cluster = [{ k: 'Pog', x: 930, y: 885 }, { k: 'Gn', x: 925, y: 900 }, { k: 'Me', x: 915, y: 910 }, { k: 'ANS', x: 960, y: 560 }, { k: 'A', x: 955, y: 575 },
    { k: 'U1', x: 962, y: 705 }, { k: 'L1', x: 955, y: 700 }, { k: 'U1A', x: 930, y: 610 }, { k: 'B', x: 930, y: 800 }];
  [0.5, 1, 2, 4].forEach(u => {
    const L = K.layoutLabels(cluster, u);
    const bx = cluster.map(p => ({ x0: L[p.k].x, y0: L[p.k].y - 11 * u, x1: L[p.k].x + (p.k.length * 8.6 + 2) * u, y1: L[p.k].y + 2 * u }));
    let n = 0; for (let i = 0; i < bx.length; i++) for (let j = i + 1; j < bx.length; j++) { const a = bx[i], b = bx[j]; if (Math.min(a.x1, b.x1) > Math.max(a.x0, b.x0) && Math.min(a.y1, b.y1) > Math.max(a.y0, b.y0)) n++; }
    ok(n === 0 && cluster.every(p => Math.hypot(L[p.k].x - p.x, L[p.k].y - p.y) < 60 * u), 'labels of a crowded cluster do not overlap and stay near their point (zoom ' + u + ', overlaps ' + n + ')');
  });
  ok(/var lab = K\.layoutLabels\(shown, k\);/.test(W) && /t\.setAttribute\('x', lab\[l\.k\]\.x\)/.test(W) && /t\.setAttribute\('x', lp\.x\)/.test(W), 'placed and suggested points use the shared label layout');
  ok(/E\.ai\.hidden = \(!aiOk \|\| !aiLeft\) && !nAi;/.test(W), 'no suggest button once every learned point is placed');

  /* ── (4) wiring ── */
  const PP = F['patient-profile.html'];
  const iw = PP.indexOf('<script src="ceph.js?v='), ia = PP.indexOf('<script src="ceph-ai.js?v='), ix = PP.indexOf('<script src="pp-xray.js?v=');
  ok(iw > 0 && ia > iw && ix > ia, 'page loads ceph-ai.js after ceph.js');
  ok((F['scripts/cache-bust.sh'].match(/ceph-ai\\\.js\|ceph-core\\\.js/g) || []).length === 2, 'cache-bust numbers ceph-ai.js');
  const csp = (F['vercel.json'].match(/script-src ([^;]*);/) || [])[1] || '';
  ok(/'wasm-unsafe-eval'/.test(csp) && !/'unsafe-eval'/.test(csp.replace("'wasm-unsafe-eval'", '')), 'CSP allows WebAssembly and not eval');
  ok(/"source": "\/models\/\(\.\*\)"/.test(F['vercel.json']), 'model files cached immutably (versioned folder)');
  ok(/var ORT_DIR = '\/vendor\/ort-1\.31\.1\/';/.test(F['ceph-ai.js']) && /var BASE = '\/models\/' \+ MODEL \+ '\/';/.test(F['ceph-ai.js']), 'runtime and models are same-origin');
  ['ort.wasm.min.js', 'ort-wasm-simd-threaded.mjs', 'ort-wasm-simd-threaded.wasm'].forEach(f => {
    let sha = '';
    try { sha = crypto.createHash('sha256').update(fs.readFileSync(path.join(ROOT, 'vendor/ort-1.31.1', f))).digest('hex'); } catch (e) {}
    ok(sha && F['vendor/README.md'].indexOf(sha) > -1, 'vendor/ort-1.31.1/' + f + ' present and its SHA-256 recorded');
  });
  ['ceph1.onnx', 'ceph2.onnx'].forEach(f => {
    let sha = '';
    try { sha = crypto.createHash('sha256').update(fs.readFileSync(path.join(ROOT, 'models/ceph-v1', f))).digest('hex'); } catch (e) {}
    ok(sha && F['models/ceph-v1/README.md'].indexOf(sha) > -1, 'models/ceph-v1/' + f + ' present and its SHA-256 recorded');
  });
  ok(/CC BY 4\.0/.test(F['models/ceph-v1/CREDITS.txt']) && /33581/.test(F['models/ceph-v1/CREDITS.txt']) && /MIT License/.test(F['vendor/ort-1.31.1/LICENSE.txt']), 'served licence notices: model credits and the runtime MIT text (.md is not deployed)');
  ok(/def rnd\(v\):[\s\S]*return int\(math\.floor\(v \+ 0\.5\)\)/.test(F['scripts/ceph-ai/data.py']) && !/\bround\(W/.test(F['scripts/ceph-ai/data.py'].replace(/\x22\x22\x22[\s\S]*?\x22\x22\x22/g, '')), 'python rounds halves up like Math.round');
  ok(/CC BY 4\.0/.test(F['models/ceph-v1/README.md']) && /ISBI 2015/.test(F['models/ceph-v1/README.md']), 'model folder carries its data licence and attribution');
  let rep = null; try { rep = JSON.parse(F['models/ceph-v1/report.json']); } catch (e) {}
  ok(rep && rep.final && rep.final.mre > 0 && rep.test >= 100, 'held-out report present (' + (rep && rep.final ? rep.final.mre.toFixed(2) + ' mm' : '—') + ')');
  ok(/📐 اقتراحُ نقاط السيفالومتريك على صورة الأشعة يعمل داخل متصفحك/.test(F['settings.html']), 'AI settings say the ceph suggestion stays on the device');

  /* ── (5) English ── */
  const win = { SyI18nDict: {}, SyI18nPatterns: [] };
  vm.runInNewContext(F['i18n-en.js'], { window: win });
  const D = win.SyI18nDict;
  const strs = [...W.matchAll(/'((?:✨|✓|✕|⚠️|جارٍ|اقتراحٌ|يقترح|تثبيت|تجاهل|لم يجد)[^']*)'/g)].map(m => m[1]).filter(s => /[؀-ۿ]/.test(s) && !/: $/.test(s));
  const miss = strs.filter(s => D[s] == null && !win.SyI18nPatterns.some(p => p[0].test(s)));
  ok(strs.length >= 12 && !miss.length, 'English for the new strings (' + strs.length + ') — missing: ' + miss.join(' | '));
  ok(win.SyI18nPatterns.some(p => p[0].test('✨ 11 نقاط مقترحة')), 'English for the suggestion count');
  return { pass, fail };
}

const rep = (f, a, b) => ({ f, a, b });
const MUTANTS = [
  ['python stride drift', rep('scripts/ceph-ai/model.py', 'OUT_STRIDE = 2', 'OUT_STRIDE = 4')],
  ['patch size drift', rep('ceph-ai.js', 'PATCH = 64,', 'PATCH = 48,')],
  ['ISBI map shifted', rep('ceph-ai.js', "'Me', 'Gn', 'Go'", "'Gn', 'Me', 'Go'")],
  ['letterbox not centred', rep('ceph-ai.js', 'ox: Math.floor((IN_W - Lw) / 2)', 'ox: 0')],
  ['half-pixel lost', rep('ceph-ai.js', "return { x: (u.x - g.ox + 0.5) / (g.Lw / W) - 0.5,", "return { x: (u.x - g.ox) / (g.Lw / W),")],
  ['percentile nearest-rank', rep('ceph-ai.js', 'return valueAt(lo) * (1 - f) + valueAt(hi) * f;', 'return valueAt(lo);')],
  ['normaliser not clipped', rep('ceph-ai.js', 'x = x < 0 ? 0 : (x > 1 ? 1 : x);', '')],
  ['decode argmax only', rep('ceph-ai.js', 'return { x: sx / sw, y: sy / sw, c: sw };', 'return { x: x0, y: y0, c: sw };')],
  ['suggest over placed', rep('ceph-ai.js', 'if (!s || (placed && placed[k])) return;', 'if (!s) return;')],
  ['no confidence floor', rep('ceph-ai.js', 'if (!(s.c >= (minConf == null ? MIN_CONF : minConf))) return;', '')],
  ['gate ignored', rep('ceph.js', 'aiOk = aiOn() && editable && !!window.SyCephAI;', 'aiOk = editable && !!window.SyCephAI;')],
  ['accept ungated', rep('ceph.js', "    if (!canEdit() || locked() || !aiOn()) return;\n    var list = ", "    var list = ")],
  ['suggestions saved', rep('ceph.js', 'function payload() { return { points: JSON.parse(K.pointsKey(C.P))', 'function payload() { return { points: JSON.parse(K.pointsKey(Object.assign({}, C.ai, C.P)))')],
  ['stale answer kept', rep('ceph.js', 'if (seq !== C.aiSeq || !C.open || !C.doc || C.doc.id !== docId) return;', 'if (!C.open) return;')],
  ['not purple', rep('patient-profile.css', '.cph-p.ai circle{fill:var(--purple-soft);fill-opacity:.35;stroke:var(--purple);}', '.cph-p.ai circle{fill:var(--cyan);stroke:var(--cyan);}')],
  ['csp eval', rep('vercel.json', "'wasm-unsafe-eval'", "'unsafe-eval'")],
  ['script order', rep('patient-profile.html', '<script src="ceph-ai.js?v=', '<script data-x src="ceph-ai.js?v=')],
  ['english missing', rep('i18n-en.js', "    '✓ تثبيت الكل': '✓ Confirm all',\n", '')],
  ['stale url', rep('ceph.js', "await urlForDoc(C.doc) : null; if (u) return u;", "null : null; if (u) return u;")],
  ['blob fetched', rep('ceph.js', "if (C.blobUrl && C.src === C.blobUrl) return E.img;", "if (false) return E.img;")],
  ['error page read as image', rep('ceph-ai.js', "if (!resp.ok) throw new Error('http ' + resp.status);", "")],
  ['credit hidden', rep('ceph.js', "E.aiNote, E.aiCredit]", "E.aiNote]")],
  ['labels stacked', rep('ceph-core.js', "if (sc < bestS) { bestS = sc; best = b; }", "if (i === 0) { bestS = sc; best = b; }")],
  ['button with nothing to suggest', rep('ceph.js', "E.ai.hidden = (!aiOk || !aiLeft) && !nAi;", "E.ai.hidden = !aiOk && !nAi;")],
  ['python banker rounding', rep('scripts/ceph-ai/data.py', "Lw, Lh = max(1, rnd(W * s)), max(1, rnd(H * s))", "Lw, Lh = max(1, round(W * s)), max(1, round(H * s))")]
];

if (process.argv.includes('--self-test')) {
  const base = run(F);
  let bit = 0; run.quiet = true;
  MUTANTS.forEach(([name, m]) => {
    if (F[m.f].indexOf(m.a) < 0) { console.log('MUTANT ANCHOR MISSING:', name); return; }
    const G = Object.assign({}, F); G[m.f] = F[m.f].replace(m.a, m.b);
    let r; try { r = run(G); } catch (e) { r = { fail: 1 }; }
    if (r.fail > 0) bit++; else console.log('MUTANT SURVIVED:', name);
  });
  run.quiet = false;
  const all = bit === MUTANTS.length;
  console.log((base.fail === 0 && all ? '✅' : '❌') + ' prove-ceph-ai: ' + base.pass + '/' + (base.pass + base.fail) + ' · mutants ' + bit + '/' + MUTANTS.length);
  process.exit(base.fail === 0 && all ? 0 : 1);
}
const r = run(F);
console.log((r.fail === 0 ? '✅' : '❌') + ' prove-ceph-ai: ' + r.pass + '/' + (r.pass + r.fail));
process.exit(r.fail === 0 ? 0 : 1);
