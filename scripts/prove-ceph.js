/* M251 — prover for the cephalometric analysis: ceph-core.js · ceph.js · its button in xray-viewer.js · the wiring in
   patient-profile.html, index.html (backup), audit-log.html, scripts/cache-bust.sh, scripts/db-bootstrap.py and the
   migration. Standalone, on the live files.
   (1) core: the landmark codes are exactly the database's list (same codes, same count) · every analysis needs known
       points only · the points needed follow the drawing order without repeats · the sanitiser keeps exactly what
       _ceph_points_ok accepts (codes · two numbers · ±100000) · the next point skips placed ones and wraps · the nearest
       point within a radius · a size mismatch is caught · undo keeps 50 states · a missing table is recognised;
   (2) ceph.js (static): every write goes to ceph_analyses (or the image's calibration through SyDentFiles) — no
       financial table, no session · each write is gated (canEdit + locked) · the read-only reasons · text by
       textContent · approval is withdrawn locally when a point moves (mirror of the trigger) · an insert race falls back
       to the other device's row · closing flushes first;
   (3) wiring: scripts load core → workspace after the viewer · the viewer shows the button on cephalometric images
       only, yields its keys while the workspace is open, forwards the file list, exports srcFor · cache-bust numbers
       both files · backup after patient_documents and ortho_cases · audit action · fresh-database bootstrap ·
       migration: RLS owner + patient ownership, the guard trigger, unique image, no anon, subscription gate, realtime;
   (4) English: every landmark name and definition, group, analysis and stage has an entry.
   --self-test: every mutant must turn red. */
'use strict';
const fs = require('fs'), vm = require('vm'), path = require('path');
const ROOT = path.join(__dirname, '..');
const read = f => fs.readFileSync(path.join(ROOT, f), 'utf8');
const FILES = ['ceph-core.js', 'ceph.js', 'xray-viewer.js', 'pp-extras.js', 'pp-ortho.js', 'scripts/check-mirrors.js', 'patient-profile.html', 'index.html', 'audit-log.html', 'scripts/cache-bust.sh',
  'scripts/db-bootstrap.py', 'migrations/251_ceph_analyses.sql', 'i18n-en.js', 'patient-profile.css'];

function run(F) {
  let pass = 0, fail = 0;
  const ok = (c, m) => { if (c) pass++; else { fail++; if (!run.quiet) console.log('FAIL', m); } };
  const eq = (a, b, m) => ok(JSON.stringify(a) === JSON.stringify(b), m + ' — got ' + JSON.stringify(a));
  const mod = { exports: {} };
  try { vm.runInNewContext(F['ceph-core.js'], { module: mod, window: null }); } catch (e) { ok(false, 'core loads: ' + e.message); return { pass, fail }; }
  const K = mod.exports, M = F['migrations/251_ceph_analyses.sql'], W = F['ceph.js'], V = F['xray-viewer.js'], PP = F['patient-profile.html'];

  /* ── (1) core ── */
  const inList = (M.match(/IF k NOT IN \(([^)]*)\)/) || [])[1] || '';
  const dbCodes = [...inList.matchAll(/'([A-Za-z0-9]+)'/g)].map(m => m[1]);
  const codes = K.LANDMARKS.map(l => l.k);
  eq(codes, dbCodes, 'landmark codes = the migration\'s _ceph_points_ok list, in the same order');
  ok(new Set(codes).size === codes.length && codes.length === 21, '21 unique codes');
  ok(K.LANDMARKS.every(l => l.n && l.d && K.GROUPS[l.g]), 'every landmark has a name, a definition and a known group');
  ok(K.ANALYSIS_KEYS.every(a => K.ANALYSES[a].need.every(p => K.BY_KEY[p])), 'every analysis needs known landmarks only');
  ok(new RegExp("ARRAY\\['steiner', 'downs', 'mcnamara'\\]::text\\[\\] AND cardinality\\(analyses\\) BETWEEN 1 AND 3").test(M) && K.ANALYSIS_KEYS.join() === 'steiner,downs,mcnamara',
     'analysis keys mirror the migration constraint');
  ok(/stage IN \('pre', 'mid', 'post'\)/.test(M) && Object.keys(K.STAGES).join() === 'pre,mid,post', 'stages mirror the migration');
  const all = K.neededPoints(['steiner', 'downs', 'mcnamara']);
  ok(all.length === 21 && all.every((k, i) => i === 0 || K.BY_KEY[all[i - 1]].i < K.BY_KEY[k].i), 'all three analyses need every landmark, in drawing order');
  eq(K.neededPoints(['steiner']), ['S', 'N', 'A', 'U1A', 'U1', 'U1F', 'L1', 'L1A', 'L1F', 'B', 'Pog', 'Gn', 'Go', 'Mo'], 'Steiner alone');
  eq(K.cleanAnalyses(['mcnamara', 'x', 'steiner', 'steiner']), ['steiner', 'mcnamara'], 'analyses: known, unique, fixed order');
  eq(K.cleanAnalyses([]), ['steiner', 'downs', 'mcnamara'], 'analyses: none ⇒ all three (the constraint needs at least one)');
  eq(K.sanitizePoints({ S: { x: 10.04, y: 20.06 }, Q: { x: 1, y: 1 }, N: { x: '5', y: 1 }, A: { x: 100001, y: 1 }, B: { x: -100000, y: 100000 }, Go: { x: NaN, y: 1 }, Me: null, Pog: [1, 2] }),
     { S: { x: 10, y: 20.1 }, B: { x: -100000, y: 100000 } }, 'sanitiser keeps exactly what the database accepts');
  eq(K.sanitizePoints('x'), {}, 'sanitiser: a non-object ⇒ empty');
  eq(K.sanitizePoints([1]), {}, 'sanitiser: an array ⇒ empty');
  ok(K.pointsKey({ N: { x: 1, y: 2 }, S: { x: 3, y: 4 } }) === K.pointsKey({ S: { x: 3, y: 4 }, N: { x: 1, y: 2 } }), 'pointsKey ignores insertion order');
  const P = { S: { x: 1, y: 1 }, N: { x: 2, y: 2 } };
  ok(K.nextPoint(['steiner'], P) === 'A', 'next point skips placed ones');
  ok(K.nextPoint(['steiner'], { S: 1, N: 1, A: 1, U1A: 1, U1: 1, U1F: 1, L1: 1, L1A: 1, L1F: 1, B: 1, Pog: 1, Gn: 1, Go: 1 }, 'Gn') === 'Mo', 'next point after the one just placed');
  ok(K.nextPoint(['steiner'], { A: 1 }, 'Mo') === 'S', 'next point wraps to the start');
  ok(K.nextPoint(['steiner'], { S: 1, N: 1, A: 1, U1A: 1, U1: 1, U1F: 1, L1: 1, L1A: 1, L1F: 1, B: 1, Pog: 1, Gn: 1, Go: 1, Mo: 1 }) === null, 'all placed ⇒ none');
  eq(K.progress(['steiner'], P), { done: 2, total: 14, complete: false }, 'progress counts the needed points only');
  ok(K.hitPoint({ S: { x: 0, y: 0 }, N: { x: 5, y: 0 } }, 4, 0, 6) === 'N' && K.hitPoint({ S: { x: 0, y: 0 } }, 10, 0, 6) === null, 'nearest point within the radius, none beyond');
  ok(K.sizeMatches({ img_w: 2000, img_h: 1600 }, 2001, 1600) && !K.sizeMatches({ img_w: 2000, img_h: 1600 }, 1000, 800) && K.sizeMatches({}, 5, 5), 'size mismatch caught (±1 px)');
  const st = []; for (let i = 0; i < 60; i++) K.pushUndo(st, { S: { x: i, y: 0 } });
  ok(st.length === 50 && K.popUndo(st).S.x === 59 && K.popUndo([]) === null, 'undo keeps the last 50 states');
  ok(K.isMissingTable({ code: 'PGRST205' }) && K.isMissingTable({ code: '42P01' }) && !K.isMissingTable({ code: '23505', message: 'ceph_analyses' }), 'missing table recognised');

  /* ── (1b) ج2: المحرّك على هندسةٍ معروفة الجواب ── */
  const near = (x, y, e) => x != null && y != null && Math.abs(x - y) <= (e == null ? 0.05 : e);
  const R = d => d * Math.PI / 180, at = (o, d, L, a) => ({ x: o.x + L * Math.cos(R(a)) * d[0], y: o.y + L * Math.sin(R(a)) * d[1] });
  const val = (key, P, c, k) => (K.compute(key, P, c).find(r => r.k === k) || {}).value;
  const row = (key, P, c, k) => K.compute(key, P, c).find(r => r.k === k);
  let G = { S: { x: 0, y: 0 }, N: { x: 100, y: 0 } };
  G.A = { x: 100 - 60 * Math.cos(R(82)), y: 60 * Math.sin(R(82)) }; G.B = { x: 100 - 120 * Math.cos(R(80)), y: 120 * Math.sin(R(80)) };
  ok(near(val('steiner', G, null, 'SNA'), 82) && near(val('steiner', G, null, 'SNB'), 80) && near(val('steiner', G, null, 'ANB'), 2), 'SNA 82 · SNB 80 · ANB 2 on constructed points');
  G.Go = { x: 0, y: 200 }; G.Gn = { x: 100, y: 200 + 100 * Math.tan(R(32)) };
  ok(near(val('steiner', G, null, 'SNGoGn'), 32), 'SN–GoGn 32 on constructed points');
  G.U1 = { x: 150, y: 150 }; G.U1A = { x: 150 - 100 * Math.cos(R(70)), y: 150 - 100 * Math.sin(R(70)) };
  G.L1 = { x: 145, y: 150 }; G.L1A = { x: 145 - 100 * Math.cos(R(60)), y: 150 + 100 * Math.sin(R(60)) };
  ok(near(val('steiner', G, null, 'II'), 130), 'interincisal 130 (70° up-back + 60° down-back)');
  let H = { S: { x: 0, y: 0 }, N: { x: 100, y: 0 }, A: { x: 100, y: 100 }, U1F: { x: 140, y: 150 }, Po: { x: -50, y: 50 }, Or: { x: 80, y: 50 } };
  ok(near(val('steiner', H, 0.1, 'U1NAm'), 4), 'U1–NA mm: 40 px ahead × 0.1 mm/px = +4');
  const Hs = { S: H.S, N: H.N, A: H.A, U1F: H.U1F };
  ok(near(val('steiner', Hs, 0.1, 'U1NAm'), 4) && row('steiner', Hs, 0.1, 'U1NAm').missing.length === 0, 'without Po/Or the sign comes from S→N (no missing point)');
  ok(row('steiner', H, null, 'U1NAm').needsCalib && row('steiner', H, null, 'U1NAm').value == null, 'a millimetre measure without calibration ⇒ «needs calibration», no number');
  ok(JSON.stringify(row('steiner', { S: H.S }, 0.1, 'SNA').missing) === '["N","A"]', 'missing points listed');
  const MC = { Po: { x: -50, y: 50 }, Or: { x: 80, y: 50 }, N: { x: 100, y: 0 }, A: { x: 110, y: 90 }, Pog: { x: 92, y: 250 } };
  ok(near(val('mcnamara', MC, 0.1, 'ANp'), 1) && near(val('mcnamara', MC, 0.1, 'PogNp'), -0.8), 'A–Nperp +1 · Pog–Nperp −0.8 (behind)');
  const FX = { Ba: { x: 0, y: 100 }, N: { x: 200, y: 0 }, Ptm: { x: 100, y: 0 } }; FX.Gn = { x: 100 + 100, y: 200 };   // Ba→N slope −1/2 ⇒ perpendicular slope 2
  ok(near(val('mcnamara', FX, null, 'FAX'), 90), 'facial axis 90 when Pt–Gn ⟂ Ba–N');
  const FX2 = Object.assign({}, FX, { Gn: { x: 150, y: 200 } });
  ok(val('mcnamara', FX2, null, 'FAX') < 90, 'facial axis < 90 when the chin swings back (vertical grower)');
  const DW = { Po: { x: -50, y: 50 }, Or: { x: 80, y: 50 }, N: { x: 100, y: 0 }, Pog: { x: 100, y: 200 } };
  ok(near(val('downs', DW, null, 'FA'), 90) && val('downs', Object.assign({}, DW, { Pog: { x: 110, y: 200 } }), null, 'FA') > 90, 'facial angle 90, larger with a forward chin');
  const D2 = Object.assign({}, DW, { A: { x: 108, y: 100 }, B: { x: 96, y: 170 }, S: { x: 0, y: 0 } });
  ok(val('downs', D2, null, 'CX') > 0 && val('downs', Object.assign({}, D2, { A: { x: 92, y: 100 } }), null, 'CX') < 0, 'convexity + when A is ahead of N-Pog, − when behind');
  ok(val('downs', D2, null, 'AB') < 0 && val('downs', Object.assign({}, D2, { B: { x: 120, y: 170 } }), null, 'AB') > 0, 'A-B plane − with B behind A, + with B ahead');
  const L = { Go: { x: 0, y: 300 }, Me: { x: 200, y: 300 }, L1A: { x: 150, y: 250 }, L1: { x: 150, y: 150 }, Po: { x: 0, y: 0 }, Or: { x: 100, y: 0 }, U1: { x: 150, y: 150 }, Mo: { x: 50, y: 150 } };
  ok(near(val('downs', L, null, 'L1MP'), 0) && near(val('downs', L, null, 'L1OP'), 0), 'L1–MP and L1–OP 0 for an incisor perpendicular to both planes');
  const Lp = Object.assign({}, L, { L1: { x: 170, y: 150 } });
  ok(val('downs', Lp, null, 'L1MP') > 0 && val('downs', Lp, null, 'L1OP') > 0, 'both positive when the incisor proclines');
  ok(JSON.stringify(K.mcnExpected(90)) === '{"mand":[113,116],"lafh":[63,64]}' && JSON.stringify(K.mcnExpected(92.5)) === '{"mand":[117.5,120.5],"lafh":[65,66.5]}'
     && K.mcnExpected(79) === null && K.mcnExpected(101) === null, 'McNamara composite table (Table V), interpolated, none outside 80–100');
  const cl = (v, n) => (K.classify(v, n) || {}).st;
  const n82 = { m: 82, lo: 80, hi: 84, sd: 2 };
  ok(cl(82, n82) === 'ok' && cl(85, n82) === 'mild' && cl(86, n82) === 'mild' && cl(86.5, n82) === 'marked' && K.classify(79, n82).dir === 'low' && K.classify(null, n82) === null,
     'status: inside · mild within half the band · marked beyond');
  ok(K.skeletalClass(2) === 1 && K.skeletalClass(4.5) === 2 && K.skeletalClass(-0.5) === 3 && K.skeletalClass(null) === null, 'skeletal class from ANB');
  ok(K.normText(n82) === '82 ± 2' && K.normText({ m: 87.8, lo: 82, hi: 95 }) === '87.8 (82 – 95)' && K.fmt(-4.6) === '−4.6', 'norm text');
  // a full tracing: every measure computed, and identical on the mirrored and on a rotated image
  const F0 = { S: [300, 300], N: [900, 260], Po: [180, 420], Or: [780, 430], Ba: [250, 640], Ptm: [520, 520], Co: [260, 520], ANS: [960, 560], A: [930, 610], U1A: [880, 600],
    U1: [960, 760], U1F: [985, 700], L1: [945, 750], L1A: [860, 900], L1F: [960, 800], B: [910, 880], Pog: [925, 980], Gn: [905, 1020], Me: [870, 1040], Go: [430, 880], Mo: [700, 760] };
  const PF = {}; Object.keys(F0).forEach(k => { PF[k] = { x: F0[k][0], y: F0[k][1] }; });
  const tf = f => { const o = {}; Object.keys(PF).forEach(k => { o[k] = f(PF[k]); }); return o; };
  const PM = tf(p => ({ x: 2000 - p.x, y: p.y })), th = R(12), PR = tf(p => ({ x: p.x * Math.cos(th) - p.y * Math.sin(th) + 300, y: p.x * Math.sin(th) + p.y * Math.cos(th) }));
  let allOk = true, invOk = true, bad = [];
  K.ANALYSIS_KEYS.forEach(key => {
    const a = K.compute(key, PF, 0.1), b = K.compute(key, PM, 0.1), c = K.compute(key, PR, 0.1);
    a.forEach((r, i) => { if (r.value == null || r.missing.length) { allOk = false; bad.push(key + ':' + r.k); }
      if (!near(r.value, b[i].value, 0.11) || !near(r.value, c[i].value, 0.11)) { invOk = false; bad.push(key + ':' + r.k + ' ' + r.value + '/' + b[i].value + '/' + c[i].value); } });
  });
  ok(allOk, 'a full tracing computes every measure of all three analyses — ' + bad.join(' '));
  ok(invOk, 'every measure is the same on the mirrored image and on a 12° rotated image — ' + bad.join(' '));
  const vals = {}; K.compute('steiner', PF, 0.1).forEach(r => { vals[r.k] = r.value; });
  ok(vals.SNA > 70 && vals.SNA < 95 && vals.SNGoGn > 15 && vals.SNGoGn < 50 && vals.II > 100 && vals.II < 160, 'a realistic tracing gives values in a clinical range');
  let needOk = true;
  K.ANALYSIS_KEYS.forEach(key => K.MEASURES[key].forEach(m => m.need.forEach(p => {
    if (K.ANALYSES[key].need.indexOf(p) < 0 && !(m.alt && (p === 'Po' || p === 'Or'))) { needOk = false; console.log('  need', key, m.k, p); } })));
  ok(needOk, 'every point a measure needs is prompted by its analysis (Po/Or only where S→N stands in)');
  // القيمُ الطبيعية مثبّتةٌ حرفياً (docs/CEPH.md يذكر مصدر كلٍّ منها) — تغييرُ أيٍّ منها قرارٌ سريري يمرّ بهنا
  const normsNow = []; K.ANALYSIS_KEYS.forEach(k => K.MEASURES[k].forEach(m => normsNow.push(k + ':' + m.k + '=' + (m.norm == null ? '-' : typeof m.norm === 'string' ? m.norm : (m.norm.sd != null ? m.norm.m + '±' + m.norm.sd : m.norm.m + '[' + m.norm.lo + ',' + m.norm.hi + ']')))));
  ok(normsNow.join(' ') === 'steiner:SNA=82±2 steiner:SNB=80±2 steiner:ANB=2±2 steiner:SNGoGn=32±5 steiner:OPSN=14±3 steiner:U1NAd=22±6 steiner:U1NAm=4±3 steiner:L1NBd=25±6 steiner:L1NBm=4±2 steiner:PogNB=- steiner:II=130±5 downs:FA=87.8[82,95] downs:CX=0[-8.5,10] downs:AB=-4.6[-9,0] downs:MPA=21.9[17,28] downs:Y=59.4[53,66] downs:OPFH=9.3[1.5,14] downs:II=135.4[130,150.5] downs:L1OP=14.5[3.5,20] downs:L1MP=1.4[-8.5,7] downs:U1APog=2.7[-1,5] mcnamara:ANp=1±2 mcnamara:PogNp=-1±4 mcnamara:CoA=- mcnamara:CoGn=mand mcnamara:DIF=- mcnamara:LAFH=lafh mcnamara:MPA=22±4 mcnamara:FAX=90±3.5 mcnamara:U1Av=5[4,6] mcnamara:L1APog=2[1,3]', 'the adult norm table is exactly the documented one');
  const ln = K.lines('mcnamara', PF), np = ln.find(l => l.a === PF.N && l.t === 'ref');
  ok(ln.length === 10 && np && Math.abs((np.b.x - np.a.x) * (PF.Or.x - PF.Po.x) + (np.b.y - np.a.y) * (PF.Or.y - PF.Po.y)) < 1e-6 && K.lines('steiner', PF).length === 7 && K.lines('downs', PF).length === 9,
     'overlay lines: the nasion perpendicular is ⟂ to FH; segment counts per analysis');

  /* ── (2) ceph.js ── */
  const froms = [...W.matchAll(/\.from\('([a-z_]+)'\)/g)].map(m => m[1]);
  ok(froms.length > 0 && froms.every(t => t === 'ceph_analyses' || t === 'ortho_cases' || t === 'patient_documents'), 'ceph.js touches ceph_analyses, and reads ortho_cases and patient_documents');
  ok(!/\.from\('(ortho_cases|patient_documents)'\)\.(insert|update|delete|upsert)/.test(W) && !/ledger_|payment|realloc|buildFifo/.test(W), 'no write to the orthodontic file, no financial name');
  const upd = (W.match(/\.from\('ceph_analyses'\)\.(update|delete)\(/g) || []).length;
  const scoped = (W.match(/\.from\('ceph_analyses'\)\.(update|delete)\((?:[a-z]+|\{[^}]*\})?\)\.eq\('id', [^)]*\)\.eq\('doctor_id', (me|uid\(\))\)/g) || []).length;
  ok(upd >= 6 && scoped === upd, 'every update/delete is scoped to the owner as well as the row (' + scoped + '/' + upd + ')');
  ok(/function save\(\) \{\n    if \(!C\.open \|\| !C\.dirty \|\| !canEdit\(\)\) return;/.test(W), 'save: nothing without an editable, loaded tracing');
  ok(/async function removeAnalysis\(\) \{\n    if \(!canDelete\(\) \|\| locked\(\)\) return;/.test(W) && /function canDelete\(\) \{ return !!C\.row && C\.loaded && !C\.missing && !C\.loadErr && !C\.ro; \}/.test(W), 'removeAnalysis is gated by canDelete + locked (a wrong-size tracing can still be deleted)');
  ['approve', 'unapprove', 'removeCurrent', 'undo', 'toggleAnalysis'].forEach(f => ok(new RegExp('function ' + f + '\\([^)]*\\) \\{\\n    if \\(!canEdit\\(\\) \\|\\| locked\\(\\)').test(W), f + ' is gated by canEdit + locked'));
  ok(/function placeAt\(sp\) \{\n    if \(C\.tab !== 'pts' \|\| !C\.cur \|\| C\.tool !== 'pts' \|\| C\.P\[C\.cur\]\) return;[^\n]*\n    if \(!canEdit\(\) \|\| locked\(\)\) return;/.test(W), 'placing a point is gated, and a placed point is never moved by a tap');
  ok(/return C\.loaded && !C\.missing && !C\.loadErr && !C\.sizeBad && !C\.ro && !!C\.iw;/.test(W), 'editable only when loaded, present, read, the right size, not read-only and drawn');
  ok(/function locked\(\) \{\n    if \(C\.ro\) return true;\n    if \(window\.SyDentSub && window\.SyDentSub\.blockReadOnly && window\.SyDentSub\.blockReadOnly\(\)\) return true;\n    if \(window\.__historyMode\)/.test(W)
     && /isDoctorAccountInactive\(\)\) \{ toast\(/.test(W), 'locked mirrors orthLocked: read-only subscription · historical view · inactive doctor');
  ok(!/\.innerHTML\s*=\s*(?!\s|'')/.test(W), 'no innerHTML other than clearing');
  ok(/if \(C\.row && C\.row\.status === 'approved'\) C\.row = Object\.assign\(\{\}, C\.row, \{ status: 'draft', approved_at: null, approved_by: null \}\);/.test(W)
     && /OLD\.status = 'approved' AND NEW\.status = 'approved'\s+AND \(NEW\.points IS DISTINCT FROM OLD\.points[^;]*THEN\n    NEW\.status := 'draft';/.test(M), 'a moved point withdraws approval — page and database');
  ok(/String\(res\.error\.code\) === '23505'/.test(W) && /\.select\('\*'\)\.eq\('document_id', doc\.id\)\.maybeSingle\(\)/.test(W), 'an insert race falls back to the existing row of the image');
  ok(/async function close\(force\) \{\n    if \(!C\.open\) return;\n    if \(!force && !\(await settle\(\)\)\) return;/.test(W), 'closing flushes the pending save first');
  ok(/var keepLocal = JSON\.stringify\(payload\(\)\) !== snap;/.test(W), 'an edit during a save is kept and saved after it');
  ok(/if \(C\.row && !K\.sizeMatches\(C\.row, C\.iw, C\.ih\)\) \{\n      C\.sizeBad = true;/.test(W), 'points from another image size are view-only');
  ok(/if \(K\.isMissingTable\(res\.error\)\) \{ C\.missing = true; C\.loaded = true; C\.ro = true; \}\n      else \{ C\.loadErr = true; \}/.test(W), 'a missing table is read-only; a failed read blocks writes');
  ok(/window\.SyDentFiles\.updateMeta\(C\.doc\.id, \{ calib_mm_per_px: c \}\)/.test(W) && /window\.SyXrayViewer\._pure\.calibFrom/.test(W), 'calibration is the image\'s own, validated like the viewer\'s');
  ok(/if \(!opts \|\| !opts\.doc \|\| opts\.doc\.xray_type !== 'cephalometric'\) return false;/.test(W), 'opens on a cephalometric image only');

  /* ── (3) wiring ── */
  const iv = PP.indexOf('<script src="xray-viewer.js?v='), ic = PP.indexOf('<script src="ceph-core.js?v='), iw = PP.indexOf('<script src="ceph.js?v='), ix = PP.indexOf('<script src="pp-xray.js?v=');
  ok(iv > -1 && ic > iv && iw > ic && ix > iw, 'scripts: viewer → core → workspace → files tab');
  ok(/E\.ceph\.hidden = !\(d\.xray_type === 'cephalometric' && window\.SyCeph\);/.test(V), 'viewer: the button only on cephalometric images');
  ok(/function onKey\(e\) \{\n    if \(!S\.open\) return;\n    if \(window\.SyCeph && window\.SyCeph\.isOpen\(\)\) return;/.test(V), 'viewer: yields its keys while the workspace is open');
  ok(/function sync\(rows\) \{\n    if \(window\.SyCeph && window\.SyCeph\.isOpen\(\)\) window\.SyCeph\.sync\(rows\);/.test(V), 'viewer: forwards the file list (a deleted image closes the workspace)');
  ok(/srcFor: srcFor,/.test(V), 'viewer: exports srcFor');
  ok((F['scripts/cache-bust.sh'].match(/ceph-core\\\.js\|ceph\\\.js\|xray-viewer\\\.js/g) || []).length === 2, 'cache-bust numbers both files');
  const IX = F['index.html'];
  ok(/\['ceph_analyses', 'doctor_id', 'تحاليل السيفالومتريك'\]/.test(IX) && IX.indexOf("['ceph_analyses'") > IX.indexOf("['patient_documents'") && IX.indexOf("['ceph_analyses'") > IX.indexOf("['ortho_cases'"),
     'backup: after its images and the orthodontic files');
  ok(require('./audit-visible.js')(F, 'patient.ceph') && /logAudit\('patient\.ceph'/.test(W), 'audit action registered and used');
  ok(/'migrations\/251_ceph_analyses\.sql',/.test(F['scripts/db-bootstrap.py']) && F['scripts/db-bootstrap.py'].indexOf('251_ceph') > F['scripts/db-bootstrap.py'].indexOf('247_ortho_visits'), 'bootstrap after the earlier migrations');
  ok(/USING \(doctor_id = \(SELECT auth\.uid\(\)\)\)\s+WITH CHECK \(doctor_id = \(SELECT auth\.uid\(\)\)\s+AND EXISTS \(SELECT 1 FROM public\.patients p WHERE p\.id = patient_id AND p\.doctor_id = \(SELECT auth\.uid\(\)\)\)\);/.test(M),
     'migration: RLS owner + patient ownership');
  ok(/d\.owner_id = NEW\.doctor_id AND d\.patient_id = NEW\.patient_id\s+AND d\.category = 'xray' AND d\.xray_type = 'cephalometric'/.test(M), 'migration: only this patient\'s cephalometric X-ray');
  ok(/c\.id = NEW\.case_id AND c\.doctor_id = NEW\.doctor_id AND c\.patient_id = NEW\.patient_id/.test(M), 'migration: the orthodontic file is the same patient\'s');
  ok(/RAISE EXCEPTION 'ceph_analyses: doctor, patient and image are fixed'/.test(M), 'migration: doctor, patient and image fixed');
  ok(/CREATE UNIQUE INDEX IF NOT EXISTS uq_ceph_analyses_document ON public\.ceph_analyses \(document_id\);/.test(M), 'migration: one tracing per image');
  ok(/REVOKE ALL ON public\.ceph_analyses FROM anon;/.test(M) && /SELECT public\._sub_guard_table\('public\.ceph_analyses'\);/.test(M) && /ALTER PUBLICATION supabase_realtime ADD TABLE public\.ceph_analyses;/.test(M),
     'migration: no anon · subscription gate · realtime');
  ok(/document_id\s+UUID NOT NULL REFERENCES public\.patient_documents\(id\) ON DELETE CASCADE/.test(M) && /case_id\s+UUID\s+REFERENCES public\.ortho_cases\(id\)\s+ON DELETE SET NULL/.test(M),
     'migration: the tracing goes with its image, survives its file');
  ok(/IF NEW\.status = 'approved' THEN\n    IF TG_OP = 'INSERT' OR OLD\.status <> 'approved' THEN NEW\.approved_at := now\(\); ELSE NEW\.approved_at := OLD\.approved_at; END IF;/.test(M), 'migration: the database stamps approval');
  ok(/\.cph\{position:fixed;inset:0;z-index:996;/.test(F['patient-profile.css']), 'the workspace sits above the viewer (995) and below dialogs (1000)');

  /* ── (3b) ج3: الربط · التقرير · اللحظي · المداخل ── */
  ok(/var patch = what === 'case' \? \{ case_id: v \} : \{ stage: v \};/.test(W), 'the file/stage link writes that column alone (never points or status)');
  ok(/if \(what === 'case' && v && !\(C\.cases \|\| \[\]\)\.some\(function \(c\) \{ return c\.id === v; \}\)\) \{ paint\(\); return; \}/.test(W) && /if \(what === 'stage' && v && !K\.STAGES\[v\]\)/.test(W),
     'only this patient\'s files and the known stages can be chosen');
  ok(/async function setLink\(what, v\) \{\n    if \(!canEdit\(\) \|\| locked\(\)\) \{ paint\(\); return; \}/.test(W), 'the link is gated');
  ok(/case_id: C\.caseId, stage: C\.stage, created_by:/.test(W) && /else \{ C\.caseId = openCaseId\(\); \}/.test(W), 'a new tracing carries the chosen file (default: the open one) and stage');
  ok(/root\.appendChild\(reportNode\(\)\);\n    document\.body\.classList\.add\('printing'\);/.test(W) && /window\.print\(\);   \/\/ داخل نقرة المستخدم/.test(W), 'the report prints through #printRoot, synchronously inside the click');
  ok(/if \(!appr\) w\.appendChild\(el\('div', 'cph-pr-draft', 'مسودة — غير معتمد'\)\);/.test(W), 'an unapproved report says so');
  ok((W.match(/line\('[^']+', [^;]*, false, true\)/g) || []).length === 3, 'patient, clinic and approver names are data — never sent through the dictionary');
  ok(/function liveBlocked\(\) \{ return !C\.open \|\| !C\.doc \|\| !C\.loaded \|\| C\.missing \|\| C\.dirty \|\| !!C\.saving \|\| !!C\.drag; \}/.test(W) && /if \(liveBlocked\(\)\) return;\n/.test(W) && /if \(liveBlocked\(\) \|\| C\.doc !== doc \|\| r\.error\) return;/.test(W),
     'live refresh never overwrites a local edit');
  ok(/\{ t: 'ceph_analyses', filter: _pf \}\]/.test(PP) && /try \{ if \(window\.SyCeph\) window\.SyCeph\.live\(\); \} catch \(e\) \{\}/.test(PP), 'SyLive watches ceph_analyses for this patient and refreshes the workspace');
  ok(/\.eq\('category', 'xray'\)\.eq\('xray_type', 'cephalometric'\)/.test(W), 'the ortho tab lists cephalometric X-rays only');
  ok(/window\.SyCeph\.renderSlot\(document\.getElementById\('orthCephSlot'\), c\)/.test(F['pp-ortho.js']), 'the orthodontic file hands its ceph place to ceph.js');
  ok(/\(xr && f\.xray_type === 'cephalometric' && window\.SyCeph \? '<button class="sy-act" onclick="pfOpenCeph\(/.test(F['pp-extras.js']) && /window\.SyCeph\.open\(\{ doc: f, urlFor: pfUrlFor, onDocSaved: pfOnViewerSaved \}\);/.test(F['pp-extras.js']),
     'the files tab opens it on cephalometric images, and a calibration returns to the list');
  ok(/'pfOpenCeph' \/\* M251/.test(F['scripts/check-mirrors.js']), 'the read-only registry classifies the new handler');

  /* ── (4) English ── */
  const win = { SyI18nDict: {}, SyI18nPatterns: [] };
  vm.runInNewContext(F['i18n-en.js'], { window: win });
  const D = win.SyI18nDict;
  const strs = [].concat(K.LANDMARKS.map(l => l.n), K.LANDMARKS.map(l => l.d), Object.values(K.GROUPS), K.ANALYSIS_KEYS.map(a => K.ANALYSES[a].n), Object.values(K.STAGES));
  const missing = strs.filter(s => D[s] == null);
  ok(!missing.length, 'English for every landmark, group, analysis and stage — missing: ' + missing.join(' | '));
  ok(D['📐 تحليل'] && D['تحليل السيفالومتريك'], 'English for the viewer button');
  ok(['تقرير تحليل السيفالومتريك', 'مسودة — غير معتمد', 'بلا ربط', 'مرتبط بهذا الملف', 'فتح التحليل', 'بدء التحليل', 'تحريك', 'تنزيل الأصل'].every(k => D[k]) && D['المرحلة'] == null && /l2t\.setAttribute\('data-en', 'Stage'\)/.test(W),
     'English for the report, the ortho tab and the viewer; the ambiguous «المرحلة» carries its own data-en');

  /* ── مراجعة 11/12: معقوليةُ المعايرة + أسماءٌ بلا تراكب ── */
  const SN = { S: { x: 500, y: 900 }, N: { x: 1220, y: 880 } };   // ≈ 720 بكسل
  const c1 = K.calibCheck(0.1, SN, 1935, 2400), c2 = K.calibCheck(0.0194, SN, 1935, 2400), c3 = K.calibCheck(0.0194, {}, 1935, 2400), c4 = K.calibCheck(0.1, {}, 1935, 2400);
  ok(c1 && c1.ok && c1.by === 'sn' && Math.round(c1.mm) === 72, 'calibration 0.1 mm/px: S-N 72 mm — plausible');
  ok(c2 && !c2.ok && c2.by === 'sn' && Math.round(c2.mm) === 14, 'calibration 10 mm on a 515 px line: S-N 14 mm — implausible');
  ok(c3 && !c3.ok && c3.by === 'img' && c4 && c4.ok, 'without S/N the image size decides (4.7 cm ✗ · 24 cm ✓)');
  ok(K.calibCheck(0.05, SN).ok === false && K.calibCheck(0.16, SN).ok === false && K.calibCheck(0.075, SN).ok && K.calibCheck(0.15, SN).ok, 'S-N bounds 50–110 mm');
  ok(K.calibIssue(c2) === 'بهذه المعايرة يصير طول S-N = 14 مم، والطبيعي نحو 65–80 مم' && K.calibIssue(c1) === '', 'the warning names the S-N length in mm');
  ok(/function calibUse\(cal\) \{ return cal && !cal\.bad \? cal\.v : null; \}/.test(W) && (W.match(/K\.compute\([^)]*calibUse\(cal\)\)/g) || []).length === 2 && !/cal \? cal\.v : null/.test(W),
     'an implausible calibration counts as none in every computation (screen + report)');
  ok(/var chk = K\.calibCheck\(c, C\.P, C\.iw, C\.ih\);\n    if \(chk && !chk\.ok\) \{ status\('⚠️ لم تُحفظ: '/.test(W) && /placeholder: 'المسافة بالمليمتر'/.test(W) && !/مثلاً 10/.test(W), 'an implausible calibration is refused before saving; no "e.g. 10" bait');
  const crowd = [{ id: 'ANS', x: 960, y: 560, text: 'ANS' }, { id: 'A', x: 955, y: 575, text: 'A' }, { id: 'L1', x: 948, y: 695, text: 'L1' }, { id: 'U1', x: 962, y: 705, text: 'U1' },
                 { id: 'Pog', x: 930, y: 885, text: 'Pog' }, { id: 'Gn', x: 905, y: 925, text: 'Gn' }, { id: 'Me', x: 870, y: 990, text: 'Me' }];
  [1, 1.6, 2.5].forEach(kk => {
    const L = K.placeLabels(crowd, kk), bx = crowd.map(it => { const p = L[it.id], w = it.text.length * 9.6 * kk, x0 = p.anchor === 'start' ? p.x : (p.anchor === 'end' ? p.x - w : p.x - w / 2); return [x0 - 2 * kk, p.y - 13 * kk * 1.3, x0 + w + 2 * kk, p.y + 13 * kk * 0.6]; });
    let hits = 0; for (let i = 0; i < bx.length; i++) for (let j = i + 1; j < bx.length; j++) if (Math.min(bx[i][2], bx[j][2]) > Math.max(bx[i][0], bx[j][0]) && Math.min(bx[i][3], bx[j][3]) > Math.max(bx[i][1], bx[j][1])) hits++;
    ok(hits === 0, 'crowded labels (ANS/A · L1/U1 · Pog/Gn/Me) do not overlap at zoom ' + kk + ' — overlaps ' + hits);
  });
  /* نقطتان متطابقتان: لا ANB «0» كاذبة، ولا صنف · والنقرةُ المزدوجة لا تضع نقطتين */
  const SAME = { S: { x: 100, y: 100 }, N: { x: 100, y: 100 }, A: { x: 300, y: 400 }, B: { x: 290, y: 500 } };
  ok(val('steiner', SAME, null, 'SNA') == null && val('steiner', SAME, null, 'ANB') == null && K.skeletalClass(val('steiner', SAME, null, 'ANB')) === null,
     'S on top of N: SNA and ANB are empty, never a false «0» and class I');
  ok(/var now = Date\.now\(\), lp = C\.lastPlace;\n    if \(lp && now - lp\.t < DBL_MS && Math\.hypot\(sp\.x - lp\.x, sp\.y - lp\.y\) < DBL_PX\) return;\n    C\.lastPlace = \{ t: now, x: sp\.x, y: sp\.y \};\n    K\.pushUndo/.test(W) && /DBL_MS = 450, DBL_PX = 12/.test(W),
     'a second tap on the same spot within the double-tap window places nothing');

  /* دليلُ النقاط */
  const GD = K.GUIDE, gb = GD && GD.box;
  ok(!!gb && codes.every(c => { const q = GD.pts[c]; return q && q[0] > gb[0] && q[1] > gb[1] && q[0] < gb[0] + gb[2] && q[1] < gb[1] + gb[3]; }) && Object.keys(GD.pts).length === codes.length,
     'the guide drawing has every landmark (and only them) inside its box');
  ok(GD && GD.pts.S[0] < GD.pts.N[0] && GD.pts.Po[0] < GD.pts.S[0] && GD.pts.N[1] < GD.pts.ANS[1] && GD.pts.ANS[1] < GD.pts.A[1] && GD.pts.A[1] < GD.pts.B[1] && GD.pts.B[1] < GD.pts.Pog[1] && GD.pts.Pog[1] < GD.pts.Me[1] && GD.pts.Ba[1] > GD.pts.Co[1],
     'the guide faces right like the film: Po < S < N, and N above ANS above A above B above Pog above Me');
  ok(/paintGuide\(l && C\.tab === 'pts' && C\.tool !== 'calib' \? l\.k : null\);/.test(W) && /E\.guide\.style\.display = q \? '' : 'none';/.test(W) && /E\.guideCur\.setAttribute\('cx', q\[0\]\)/.test(W),
     'the guide shows only while placing points (not in measurements or calibration) and rings the current point');
  ok(/svg\.setAttribute\('aria-hidden', 'true'\)/.test(W) && /\.cph-guide \.g-cur\{[^}]*var\(--red/.test(F['patient-profile.css']) && !/\.cph-guide[^{]*\{[^}]*purple/.test(F['patient-profile.css']), 'the guide is decorative, the current point red, no purple (AI only)');
  ok((W.match(/      label\(t, (l\.k|code), p\);/g) || []).length === 2 && /var lab = K\.placeLabels\(labItems, k\);/.test(W), 'placed points and suggestions share one label layout');
  return { pass, fail };
}

const F = {}; FILES.forEach(f => { F[f] = read(f); });
const rep = (f, a, b) => ({ f, a, b });
const MUTANTS = [
  ['code dropped from the DB list', rep('migrations/251_ceph_analyses.sql', "'L1F',\n", '\n')],
  ['core code renamed', rep('ceph-core.js', "{ k: 'Mo',", "{ k: 'MO',")],
  ['sanitiser accepts strings', rep('ceph-core.js', "if (!p || typeof p !== 'object' || !num(p.x) || !num(p.y)) return;", "if (!p || typeof p !== 'object') return;")],
  ['sanitiser unbounded', rep('ceph-core.js', 'if (Math.abs(p.x) > MAX_COORD || Math.abs(p.y) > MAX_COORD) return;', '')],
  ['next point ignores placed', rep('ceph-core.js', 'if (!P || !P[k]) return k;', 'return k;')],
  ['undo unbounded', rep('ceph-core.js', 'while (stack.length > 50) stack.shift();', '')],
  ['size check off', rep('ceph-core.js', 'return Math.abs(row.img_w - iw) <= 1 && Math.abs(row.img_h - ih) <= 1;', 'return true;')],
  ['analyses empty kept', rep('ceph-core.js', 'return out.length ? out : ANALYSIS_KEYS.slice();', 'return out;')],
  ['save ungated', rep('ceph.js', "    if (!C.open || !C.dirty || !canEdit()) return;", "    if (!C.open || !C.dirty) return;")],
  ['delete ungated', rep('ceph.js', "  async function removeAnalysis() {\n    if (!canDelete() || locked()) return;", "  async function removeAnalysis() {\n    if (!C.row) return;")],
  ['tap moves a placed point', rep('ceph.js', "if (C.tab !== 'pts' || !C.cur || C.tool !== 'pts' || C.P[C.cur]) return;", "if (C.tab !== 'pts' || !C.cur || C.tool !== 'pts') return;")],
  ['place ungated', rep('ceph.js', "    if (!canEdit() || locked()) return;\n    var ip = toImage(sp.x, sp.y);", "    var ip = toImage(sp.x, sp.y);")],
  ['history view writes', rep('ceph.js', "    if (window.__historyMode) { toast(", "    if (false) { toast(")],
  ['approval kept on move', rep('ceph.js', "if (C.row && C.row.status === 'approved') C.row = Object.assign({}, C.row, { status: 'draft', approved_at: null, approved_by: null });", '')],
  ['trigger keeps approval', rep('migrations/251_ceph_analyses.sql', "    NEW.status := 'draft';\n", '\n')],
  ['update not owner-scoped', rep('ceph.js', "res = await window.sb.from('ceph_analyses').update(body).eq('id', C.row.id).eq('doctor_id', me)", "res = await window.sb.from('ceph_analyses').update(body).eq('id', C.row.id)")],
  ['race not handled', rep('ceph.js', "String(res.error.code) === '23505'", "false")],
  ['close without flush', rep('ceph.js', "    if (!force && !(await settle())) return;\n    C.open = false;", "    C.open = false;")],
  ['failed read writable', rep('ceph.js', "      else { C.loadErr = true; }", "      else { C.loaded = true; }")],
  ['wrong image accepted', rep('migrations/251_ceph_analyses.sql', " AND d.xray_type = 'cephalometric'", '')],
  ['anon granted', rep('migrations/251_ceph_analyses.sql', 'REVOKE ALL ON public.ceph_analyses FROM anon;', '')],
  ['button on every image', rep('xray-viewer.js', "E.ceph.hidden = !(d.xray_type === 'cephalometric' && window.SyCeph);", 'E.ceph.hidden = !window.SyCeph;')],
  ['viewer steals keys', rep('xray-viewer.js', "    if (window.SyCeph && window.SyCeph.isOpen()) return;   // M251", "    // M251")],
  ['workspace before core', rep('patient-profile.html', '<script src="ceph-core.js?v=', '<script src="ceph-core-x.js?v=')],
  ['backup before images', rep('index.html', "  ['ceph_analyses', 'doctor_id', 'تحاليل السيفالومتريك'],   // M251 — بعد صورها وملفات التقويم\n", '')],
  ['English missing', rep('i18n-en.js', "    'تراكب الأرحاء الأولى': 'First molar overlap',\n", '')],
  ['ledger touched', rep('ceph.js', "var caseP = window.sb.from('ortho_cases')", "var caseP = window.sb.from('ledger_sessions')")],
  ['SNA vertex wrong', rep('ceph-core.js', "f: function (P) { return angleAt(P.N, P.S, P.A); }, norm: N(82, 2) }", "f: function (P) { return angleAt(P.S, P.N, P.A); }, norm: N(82, 2) }")],
  ['sign from the screen', rep('ceph-core.js', "var n = { x: -d.y, y: d.x }; if (dot(n, a) < 0) n = { x: -n.x, y: -n.y };", "var n = { x: -d.y, y: d.x };")],
  ['mm ignore calibration', rep('ceph-core.js', "if (m.u === 'mm') { if (cal) v = v * cal; else { row.needsCalib = true; v = null; } }", "")],
  ['A-B sign lost', rep('ceph-core.js', "return dB < dA ? -t : t; }", "return t; }")],
  ['convexity unsigned', rep('ceph-core.js', "return (180 - t) * (sd < 0 ? -1 : 1); }", "return 180 - t; }")],
  ['L1-MP not from 90', rep('ceph-core.js', "var t = angleV(sub(P.L1, P.L1A), sub(P.Go, P.Me)); return t == null ? null : t - 90; }", "var t = angleV(sub(P.L1, P.L1A), sub(P.Go, P.Me)); return t; }")],
  ['facial axis wrong rays', rep('ceph-core.js', "f: function (P) { return angleV(sub(P.Ba, P.N), sub(P.Gn, P.Ptm)); }", "f: function (P) { return angleV(sub(P.N, P.Ba), sub(P.Gn, P.Ptm)); }")],
  ['McNamara table shifted', rep('ceph-core.js', "[90, 113, 116, 63, 64]", "[90, 115, 118, 63, 64]")],
  ['status band wrong', rep('ceph-core.js', "(v < nm.lo - w || v > nm.hi + w) ? 'marked' : 'mild'", "(v < nm.lo || v > nm.hi) ? 'marked' : 'mild'")],
  ['Steiner norm changed', rep('ceph-core.js', "norm: N(80, 2) }", "norm: N(82, 2) }")],
  ['Nperp not perpendicular', rep('ceph-core.js', "var dn = { x: -a.y, y: a.x };", "var dn = { x: a.x, y: a.y };")],
  ['link rewrites status', rep('ceph.js', "var patch = what === 'case' ? { case_id: v } : { stage: v };", "var patch = what === 'case' ? { case_id: v, status: 'draft' } : { stage: v };")],
  ['foreign file linked', rep('ceph.js', "if (what === 'case' && v && !(C.cases || []).some(function (c) { return c.id === v; })) { paint(); return; }", "")],
  ['names translated', rep('ceph.js', "    if (pt && pt.name) line('المريض:', pt.name, false, true);", "    if (pt && pt.name) line('المريض:', pt.name);")],
  ['live overwrites', rep('ceph.js', "|| C.missing || C.dirty || !!C.saving || !!C.drag; }", "|| C.missing; }")],
  ['not watched live', rep('patient-profile.html', ", { t: 'ceph_analyses', filter: _pf }]", "]")],
  ['ortho slot unhooked', rep('pp-ortho.js', "window.SyCeph.renderSlot(document.getElementById('orthCephSlot'), c)", "void 0")],
  ['innerHTML text', rep('ceph.js', "E.hintName.textContent = l.n;", "E.hintName.innerHTML = l.n;")],
  ['implausible calibration used', rep('ceph.js', "function calibUse(cal) { return cal && !cal.bad ? cal.v : null; }", "function calibUse(cal) { return cal ? cal.v : null; }")],
  ['implausible calibration saved', rep('ceph.js', "if (chk && !chk.ok) { status('⚠️ لم تُحفظ: '", "if (false) { status('⚠️ لم تُحفظ: '")],
  ['S-N bound off', rep('ceph-core.js', "var CALIB_SN = [50, 110]", "var CALIB_SN = [10, 110]")],
  ['ANB false zero', rep('ceph-core.js', "return a == null || b == null ? null : a - b; }, norm: N(2, 2) }", "return a - b; }, norm: N(2, 2) }")],
  ['double tap places two points', rep('ceph.js', "if (lp && now - lp.t < DBL_MS && Math.hypot(sp.x - lp.x, sp.y - lp.y) < DBL_PX) return;", "")],
  ['guide point missing', rep('ceph-core.js', "Pog: [168, 168]", "PoG: [168, 168]")],
  ['guide upside down', rep('ceph-core.js', "N: [172, 76]", "N: [172, 200]")],
  ['guide in measurements', rep('ceph.js', "paintGuide(l && C.tab === 'pts' && C.tool !== 'calib' ? l.k : null);", "paintGuide(l ? l.k : null);")],
  ['guide never hides', rep('ceph.js', "E.guide.style.display = q ? '' : 'none';", "E.guide.hidden = !q;")],
  ['guide current not moved', rep('ceph.js', "E.guideCur.setAttribute('cx', q[0]);", "")],
  ['labels fixed offset', rep('ceph-core.js', "if (!best || sc < best.sc - 1e-9)", "if (!best)")]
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
  console.log((base.fail === 0 && all ? '✅' : '❌') + ' prove-ceph: ' + base.pass + '/' + (base.pass + base.fail) + ' · mutants ' + bit + '/' + MUTANTS.length);
  process.exit(base.fail === 0 && all ? 0 : 1);
}
const r = run(F);
console.log((r.fail === 0 ? '✅' : '❌') + ' prove-ceph: ' + r.pass + '/' + (r.pass + r.fail));
process.exit(r.fail === 0 ? 0 : 1);
