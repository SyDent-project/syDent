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
const FILES = ['ceph-core.js', 'ceph.js', 'xray-viewer.js', 'patient-profile.html', 'index.html', 'audit-log.html', 'scripts/cache-bust.sh',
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

  /* ── (2) ceph.js ── */
  const froms = [...W.matchAll(/\.from\('([a-z_]+)'\)/g)].map(m => m[1]);
  ok(froms.length > 0 && froms.every(t => t === 'ceph_analyses' || t === 'ortho_cases'), 'ceph.js reads/writes ceph_analyses (and reads ortho_cases) only');
  ok(!/\.from\('ortho_cases'\)\.(insert|update|delete|upsert)/.test(W) && !/ledger_|payment|realloc|buildFifo/.test(W), 'no write to the orthodontic file, no financial name');
  ok((W.match(/\.from\('ceph_analyses'\)\.(insert|update|delete)\(/g) || []).length >= 5 && (W.match(/\.eq\('doctor_id', (me|uid\(\))\)/g) || []).length >= 5,
     'every update/delete is scoped to the owner as well as the row');
  ok(/function save\(\) \{\n    if \(!C\.open \|\| !C\.dirty \|\| !canEdit\(\)\) return;/.test(W), 'save: nothing without an editable, loaded tracing');
  ok(/async function removeAnalysis\(\) \{\n    if \(!canDelete\(\) \|\| locked\(\)\) return;/.test(W) && /function canDelete\(\) \{ return !!C\.row && C\.loaded && !C\.missing && !C\.loadErr && !C\.ro; \}/.test(W), 'removeAnalysis is gated by canDelete + locked (a wrong-size tracing can still be deleted)');
  ['approve', 'unapprove', 'removeCurrent', 'undo', 'toggleAnalysis'].forEach(f => ok(new RegExp('function ' + f + '\\([^)]*\\) \\{\\n    if \\(!canEdit\\(\\) \\|\\| locked\\(\\)').test(W), f + ' is gated by canEdit + locked'));
  ok(/function placeAt\(sp\) \{\n    if \(!C\.cur \|\| C\.tool !== 'pts' \|\| C\.P\[C\.cur\]\) return;[^\n]*\n    if \(!canEdit\(\) \|\| locked\(\)\) return;/.test(W), 'placing a point is gated, and a placed point is never moved by a tap');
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
  ok(/'patient\.ceph'/.test(F['audit-log.html']) && /logAudit\('patient\.ceph'/.test(W), 'audit action registered and used');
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

  /* ── (4) English ── */
  const win = { SyI18nDict: {}, SyI18nPatterns: [] };
  vm.runInNewContext(F['i18n-en.js'], { window: win });
  const D = win.SyI18nDict;
  const strs = [].concat(K.LANDMARKS.map(l => l.n), K.LANDMARKS.map(l => l.d), Object.values(K.GROUPS), K.ANALYSIS_KEYS.map(a => K.ANALYSES[a].n), Object.values(K.STAGES));
  const missing = strs.filter(s => D[s] == null);
  ok(!missing.length, 'English for every landmark, group, analysis and stage — missing: ' + missing.join(' | '));
  ok(D['📐 تحليل'] && D['تحليل السيفالومتريك'], 'English for the viewer button');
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
  ['tap moves a placed point', rep('ceph.js', "if (!C.cur || C.tool !== 'pts' || C.P[C.cur]) return;", "if (!C.cur || C.tool !== 'pts') return;")],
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
  ['innerHTML text', rep('ceph.js', "E.hintName.textContent = l.n;", "E.hintName.innerHTML = l.n;")]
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
