#!/usr/bin/env node
/* ج4-د (20/12/2026) — مثبتُ تبويب «🔩 الزرعات» بالتقارير (rpt-implants.js + provider-reports.html) بـvm على الملفات الحية.
   ١) compute: زرعاتُ الفترة بتاريخ زرعها · الإزالةُ بالفترة مبكرةً/متأخرة (تاريخُ التحميل أو تاجٌ منجز بين الوضع والإزالة) ·
      النسبةُ من 5 · النظامُ بلا فرق حالة/فراغ · الطبيبُ من أقرب جلسة زرعةٍ منجزة غيرِ متابعة · النطاق · السجلُّ بلا تاريخ.
   ٢) lotMatches: جزءٌ من النص بلا فرق حالة · السجلّ والجلساتُ المنجزة · حرفان فأكثر.
   ٣) render/lotHtml مهرَّبان · rows لـExcel.
   ٤) التوصيل: التبويب · المضيف · الجلب (المالك · المنجز) · إعادةُ الجلب مع التحميل · التصدير · cache-bust · المرايا · الدليل · الإنجليزية.
   --self-test: كلُّ طفرةٍ تعضّ. */
'use strict';
const fs = require('fs'), path = require('path'), vm = require('vm');
const ROOT = path.join(__dirname, '..');
const SELF = process.argv.includes('--self-test');
const FILES = ['rpt-implants.js', 'provider-reports.html', 'scripts/cache-bust.sh', 'scripts/check-mirrors.js', 'guides.js', 'i18n-en.js'];
const LIVE = {}; FILES.forEach(f => { LIVE[f] = fs.readFileSync(path.join(ROOT, f), 'utf8'); });

const S = (o) => Object.assign({ id: 's', patient_id: 'P1', tooth_num: null, treatment_key: 'implant', implant_site: null, implant_lot: null, date: '2026-12-01', status: 'completed', parent_id: null, provider_id: 'D1', type: 'زراعة' }, o);
const Lg = (o) => Object.assign({ id: 'l', patient_id: 'P1', tooth_num: '36', brand: 'Straumann BLT', ref_no: null, lot_no: null, diameter: null, length: null, placed_at: '2026-12-01', loaded_at: null, removed_at: null, removal_reason: null }, o);

function run(F) {
  const R = []; const ok = (c, m) => R.push([!!c, m]);
  const ctx = { window: {} }; vm.createContext(ctx); vm.runInContext(F['rpt-implants.js'], ctx);
  const I = ctx.window.SyRptImp;
  if (!I) { ok(false, 'SyRptImp missing'); return R; }
  const J = (x) => JSON.parse(JSON.stringify(x));
  const base = { implantKeys: { implant: true, imp2: true }, crownKeys: { 'implant-crown': true }, patients: { P1: 'سامر', P2: 'ليلى' }, from: '2026-12-01', to: '2026-12-31' };
  const C = (o) => J(I.compute(Object.assign({}, base, o)));
  /* ١) العدّ */
  let m = C({ logs: [Lg({ id: 'a', placed_at: '2026-12-01' }), Lg({ id: 'b', tooth_num: '46', placed_at: '2026-12-31T08:00:00Z' }), Lg({ id: 'c', tooth_num: '47', placed_at: '2026-11-30' }), Lg({ id: 'd', tooth_num: '14', placed_at: null })], sessions: [] });
  ok(m.placed === 2 && m.undated === 1 && m.list.map(x => x.id).join() === 'b,a', 'placed in the period by placement date, both ends included; an undated record is counted aside, not listed');
  m = C({ logs: [Lg({ id: 'a', placed_at: '2026-10-01', removed_at: '2026-12-05', removal_reason: 'no_osseo' }), Lg({ id: 'b', tooth_num: '46', placed_at: '2026-12-02', removed_at: '2027-01-02' })], sessions: [] });
  ok(m.removed === 1 && m.early === 1 && m.late === 0 && m.list.map(x => x.id).join() === 'b,a' && m.lostOfPlaced === 1,
    'removed in the period by removal date (an older implant is listed too); a later removal of the period\'s implant counts as lost');
  m = C({ logs: [Lg({ id: 'a', placed_at: '2026-06-01', loaded_at: '2026-09-01', removed_at: '2026-12-05' }), Lg({ id: 'b', tooth_num: '46', placed_at: '2026-06-01', loaded_at: '2026-12-20', removed_at: '2026-12-10' }),
    Lg({ id: 'c', tooth_num: '47', placed_at: '2026-06-01', removed_at: '2026-12-10' }), Lg({ id: 'd', tooth_num: '45', placed_at: '2026-06-01', removed_at: '2026-12-10' }), Lg({ id: 'e', tooth_num: '44', placed_at: '2026-09-01', removed_at: '2026-12-10' })],
    sessions: [S({ id: 'c1', treatment_key: 'implant-crown', implant_site: '47', date: '2026-10-01' }), S({ id: 'c2', treatment_key: 'implant-crown', implant_site: '45', date: '2026-12-11' }),
      S({ id: 'c3', treatment_key: 'implant-crown', implant_site: '44', date: '2026-08-01' }), S({ id: 'c4', treatment_key: 'implant-crown', implant_site: '46', date: '2026-10-01', status: 'planned' })] });
  ok(m.late === 2 && m.early === 3 && m.list.filter(x => x.loaded).map(x => x.id).sort().join() === 'a,c',
    'late = loaded before removal (a loading date, or a completed implant crown between placement and removal); a later loading date, a crown after the removal, before the placement or only planned = early');
  /* ج3 (28/12/2026): الزرعةُ دعامةُ جسر تُحمَّل بجسرها */
  m = C({ bridgeKeys: { bridge: true }, logs: [Lg({ id: 'a', tooth_num: '34', placed_at: '2026-06-01', removed_at: '2026-12-05' }), Lg({ id: 'b', tooth_num: '36', placed_at: '2026-06-01', removed_at: '2026-12-05' }),
      Lg({ id: 'c', tooth_num: '46', placed_at: '2026-06-01', removed_at: '2026-12-05' }), Lg({ id: 'd', tooth_num: '44', placed_at: '2026-06-01', removed_at: '2026-12-05' }), Lg({ id: 'e', tooth_num: '24', placed_at: '2026-06-01', removed_at: '2026-12-05' })],
    sessions: [S({ id: 'b1', treatment_key: 'bridge', tooth_num: '34,35,36', date: '2026-10-01' }), S({ id: 'b2', treatment_key: 'bridge', tooth_num: '44,45,46', date: '2026-12-06' }),
      S({ id: 'b3', treatment_key: 'bridge', tooth_num: '23,24,25', date: '2026-10-01', status: 'planned' }), S({ id: 'b4', treatment_key: 'bridge', tooth_num: '14,15,16', date: '2026-10-01', patient_id: 'P2' })] });
  ok(m.late === 2 && m.early === 3 && m.list.filter(x => x.loaded).map(x => x.id).sort().join() === 'a,b', 'a completed bridge over the implant between placement and removal loads it; a bridge after the removal, a planned one or another patient\'s does not');
  ok(C({ logs: [Lg({ id: 'a', tooth_num: '34', placed_at: '2026-06-01', removed_at: '2026-12-05' })], sessions: [S({ id: 'b1', treatment_key: 'bridge', tooth_num: '34,35,36', date: '2026-10-01' })] }).late === 0, 'without bridge keys a bridge session is not read as a crown');
  ok(C({ logs: [1, 2, 3, 4].map(i => Lg({ id: 'x' + i, tooth_num: String(30 + i) })), sessions: [] }).rate === null && C({ logs: [1, 2, 3, 4, 5].map(i => Lg({ id: 'x' + i, tooth_num: String(30 + i), removed_at: i === 1 ? '2026-12-20' : null })), sessions: [] }).rate === 0.2,
    'the rate shows from 5 implants of the period');
  m = C({ logs: [Lg({ id: 'a', brand: 'Straumann BLT' }), Lg({ id: 'b', tooth_num: '46', brand: ' straumann   blt ' }), Lg({ id: 'c', tooth_num: '47', brand: null }), Lg({ id: 'e', tooth_num: '44', brand: 'Nobel', removed_at: '2026-12-20' })], sessions: [] });
  ok(m.brands.length === 3 && m.brands[0].placed === 2 && m.brands[0].label === 'Straumann BLT' && m.brands.some(g => g.key === '_none' && g.placed === 1) && m.brands.some(g => g.label === 'Nobel' && g.failed === 1),
    'by system: one brand whatever its case and spacing, most placed first; no brand is its own group; removals per system');
  m = C({ logs: [Lg({ id: 'a', placed_at: '2026-12-10' }), Lg({ id: 'b', patient_id: 'P2', placed_at: '2026-12-10' }), Lg({ id: 'c', tooth_num: '46' })],
    sessions: [S({ id: 's2', tooth_num: '36', date: '2026-12-09', provider_id: 'D2' }), S({ id: 's1', tooth_num: '36', date: '2026-12-01', provider_id: 'D1' }), S({ id: 's3', tooth_num: '36', date: '2026-12-10', provider_id: 'D3', parent_id: 's2' }),
      S({ id: 's4', tooth_num: '36', date: '2026-12-10', provider_id: 'D4', status: 'planned' }), S({ id: 's5', tooth_num: '36', date: '2026-12-10', provider_id: 'D5', treatment_key: 'crown' }),
      S({ id: 's6', patient_id: 'P2', tooth_num: '36', date: '2026-12-10', provider_id: 'D6', treatment_key: 'imp2' })] });
  const pv = {}; m.list.forEach(x => { pv[x.id] = x.provider; });
  ok(pv.a === 'D2' && pv.b === 'D6' && pv.c === null, 'the dentist: the completed implant session of that patient and tooth nearest the placement date — not a follow-up, a planned one or another treatment; a clinic implant treatment counts');
  const sc = C({ logs: m.list.map(x => Lg({ id: x.id, patient_id: x.patient_id, tooth_num: x.tooth })), sessions: [S({ id: 's2', tooth_num: '36', provider_id: 'D2' }), S({ id: 's6', patient_id: 'P2', tooth_num: '36', provider_id: 'D6' })], inScope: (p) => p === 'D2' });
  ok(sc.placed === 1 && sc.list[0].id === 'a', 'the page scope keeps only its dentists\' implants');
  m = C({ logs: [Lg({ id: 'a', diameter: 4.1, length: 10 }), Lg({ id: 'b', tooth_num: '46', diameter: 3.5 }), Lg({ id: 'c', tooth_num: '47', length: 8 })], sessions: [] });
  const sz = {}; m.list.forEach(x => { sz[x.id] = x.size; });
  ok(sz.a === '⌀4.1×10' && sz.b === '⌀3.5' && sz.c === '8 mm', 'the size reads as the implant card writes it');
  m = C({ logs: [Lg({ id: 'a', removed_at: '2026-12-05', removal_reason: 'fracture' }), Lg({ id: 'b', tooth_num: '46', removed_at: '2026-12-06', removal_reason: null }), Lg({ id: 'c', tooth_num: '47', removed_at: '2026-12-07', removal_reason: 'fracture' })], sessions: [] });
  ok(m.reasons.length === 2 && m.reasons[0].key === 'fracture' && m.reasons[0].n === 2 && m.reasons[1].key === 'other' && m.reasons[1].n === 1, 'reasons in the fixed order; a removal with no reason is «another reason»');
  /* ٢) Lot */
  const logs = [Lg({ id: 'a', lot_no: 'KX9-11' }), Lg({ id: 'b', tooth_num: '46', lot_no: 'kx9' }), Lg({ id: 'c', tooth_num: '47', lot_no: null })];
  const ss = [S({ id: 'g', implant_site: '36', implant_lot: 'BG-KX9', treatment_key: 'implant-bone-graft', type: 'طعم' }), S({ id: 'p', implant_site: '36', implant_lot: 'KX9', status: 'planned' })];
  let l = J(I.lotMatches(' Kx9 ', logs, ss, base.patients));
  ok(l.length === 3 && l.filter(x => x.kind === 'implant').length === 2 && l.some(x => x.kind === 'session' && x.tooth === '36' && x.what === 'طعم'), 'Lot: part of the text in any case — records and completed site sessions, not a planned one');
  ok(J(I.lotMatches('k', logs, ss, {})).length === 0 && J(I.lotMatches('', logs, ss, {})).length === 0, 'one character searches nothing');
  /* ٣) الرسم */
  m = I.compute(Object.assign({}, base, { logs: [Lg({ id: 'a<x>', brand: '<b>B</b>', lot_no: '<i>', patient_id: 'P3' })], sessions: [], patients: { P3: '<s>N</s>' } }));
  let h = I.render(m, { doctorName: () => '<u>D</u>' });
  ok(h.indexOf('<b>B</b>') < 0 && h.indexOf('&lt;b&gt;B&lt;/b&gt;') >= 0 && h.indexOf('<s>N</s>') < 0 && h.indexOf('<i>') < 0 && h.indexOf('data-imp-row="a&lt;x&gt;"') >= 0,
    'the report escapes system, lot, patient name and row id');
  h = I.lotHtml('<i>', J(I.lotMatches('<i>', [Lg({ lot_no: '<i>', brand: '<b>' })], [], { P1: '<s>' })));
  ok(h.indexOf('<i>') < 0 && h.indexOf('<b>') < 0 && h.indexOf('<s>') < 0 && h.indexOf('&lt;i&gt;') >= 0, 'the Lot results are escaped');
  ok(I.render(C({ logs: [], sessions: [] }), {}).indexOf('لا زرعة وُضعت أو أُزيلت بهذه الفترة') >= 0, 'an empty period says so');
  const rw = J(I.rows(C({ logs: [Lg({ id: 'a', removed_at: '2026-12-05', removal_reason: 'pain', lot_no: 'L1' })], sessions: [S({ tooth_num: '36' })] }), (id) => 'د.' + id));
  ok(rw.length === 2 && rw[0].length === 12 && rw[1].join('|') === 'سامر|36|Straumann BLT||L1||2026-12-01|د.D1|أُزيلت|2026-12-05|مبكر (قبل التحميل)|ألم أو خدر مستمر', 'Excel rows carry every column');
  /* ٤) التوصيل */
  const P = F['provider-reports.html'];
  ok(/data-rpt-tab="imp" onclick="setRptTab\('imp'\)">🔩 الزرعات<\/button>/.test(P) && /\n  imp:   '/.test(P) && /<div id="impHost" class="rt-host" hidden><\/div>/.test(P)
    && /if \(iHost\) iHost\.hidden = \(t !== 'imp'\);/.test(P) && /  renderMat\(\);\n  renderImp\(\);\n  if \(!noSync\) syncUrl\(\);/.test(P), 'the page: tab, subtitle, host, switch and render');
  ok(/\.from\('implant_log'\)[\s\S]{0,200}\.eq\('owner_id', currentUser\.id\)/.test(P) && /implant_site, implant_lot, date, status, parent_id, provider_id'\)\s*\.eq\('doctor_id', currentUser\.id\)\.eq\('status', 'completed'\)/.test(P)
    && /_impData = null; renderImp\(\);/.test(P) && /if \(seq !== _impSeq\) return;/.test(P), 'reads this owner\'s records and completed sessions; refetched with the page; a late answer is dropped');
  ok(/patients: _impData\.patients, from: [^}]*inScope: _newInScope\(\) \}\);/.test(P) && /lotMatches\(_impLotQ, _impData\.logs, _impData\.sessions, _impData\.patients\)/.test(P), 'the list follows the page scope; the Lot search does not');
  ok(/if \(rptTab === 'imp'\) return exportImpExcel\(\);/.test(P) && /window\.SyRptImp\.rows\(_impLast, _trtDoctorName\)/.test(P), 'Excel from the tab');
  const iS = P.indexOf('<script src="rpt-implants.js?v='), iR = P.indexOf('<script src="rpt-ret.js?v=');
  ok(iS > iR && (P.match(/rpt-implants\.js\?v=/g) || []).length === 1 && (F['scripts/cache-bust.sh'].match(/rpt-implants/g) || []).length === 3, 'loaded once; in the cache-bust allow-list');
  ok(/"setRptTab", "setMatMode", "impLotSearch"\]/.test(F['scripts/check-mirrors.js']) && /<b>🔩 الزرعات<\/b>: /.test(F['guides.js']), 'the search is a read handler; the reports guide names the tab');
  const c2 = { window: {} }; vm.createContext(c2); vm.runInContext(F['i18n-en.js'], c2);
  const D = c2.window.SyI18nDict;
  ok(D['🔩 الزرعات'] === '🔩 Implants' && D['🔎 بحث برقم التشغيلة (Lot)'] && D['تعذّر تحميل سجلّات الزرع — أعد المحاولة'], 'English for the page strings');
  return R;
}

const R = run(LIVE), bad = R.filter(r => !r[0]);
bad.forEach(r => console.log('FAIL ' + r[1]));
if (!SELF) { console.log((bad.length ? '❌' : '✅') + ' prove-rpt-implants: ' + (R.length - bad.length) + '/' + R.length); process.exit(bad.length ? 1 : 0); }
const rep = (f, a, b) => (F) => { if (!F[f].includes(a)) throw new Error('anchor missing in ' + f + ': ' + a.slice(0, 60)); const o = Object.assign({}, F); o[f] = F[f].replace(a, b); return o; };
const I = 'rpt-implants.js', P = 'provider-reports.html';
const MUT = [
  ['the period excludes its last day', rep(I, "return !!d && (!from || d >= from) && (!to || d <= to);", "return !!d && (!from || d >= from) && (!to || d < to);")],
  ['an undated record is listed as placed', rep(I, "  function inRange(d, from, to) { return !!d &&", "  function inRange(d, from, to) { return true ||")],
  ['the time of a placement breaks the date', rep(I, "function ymd(v) { var s = str(v).slice(0, 10);", "function ymd(v) { var s = str(v);")],
  ['a loading after the removal is late', rep(I, "loaded = (!!loadedAt && loadedAt <= removed)", "loaded = (!!loadedAt)")],
  ['a crown after the removal is late', rep(I, "some(function (d) { return d <= removed && (!placed || d >= placed); });", "some(function (d) { return (!placed || d >= placed); });")],
  ['a crown before the placement is late', rep(I, "some(function (d) { return d <= removed && (!placed || d >= placed); });", "some(function (d) { return d <= removed; });")],
  ['a planned crown loads', rep(I, "if (!s || s.status !== 'completed' || !crownKeys[s.treatment_key]) return;", "if (!s || !crownKeys[s.treatment_key]) return;")],
  ['no crown counts', rep(I, "if (removed) loaded = (!!loadedAt && loadedAt <= removed) || (crowns[k] || [])", "if (removed) loaded = (!!loadedAt && loadedAt <= removed) || []")],
  ['a bridge does not load its implant', rep(I, "var crowns = crownDates(o.sessions, o.crownKeys || {}, o.bridgeKeys || {});", "var crowns = crownDates(o.sessions, o.crownKeys || {}, {});")],
  ['a planned bridge loads', rep(I, "if (s && s.status === 'completed' && bridgeKeys && bridgeKeys[s.treatment_key]", "if (s && bridgeKeys && bridgeKeys[s.treatment_key]")],
  ['a rate under 5', rep(I, "rate: placedIn.length >= MIN_RATE ?", "rate: placedIn.length >= 1 ?")],
  ['brands split by case', rep(I, "function brandKey(b) { return str(b).toLowerCase(); }", "function brandKey(b) { return String(b || ''); }")],
  ['a follow-up names the dentist', rep(I, "if (!s || s.parent_id || s.status !== 'completed' || !implantKeys[s.treatment_key]) return;", "if (!s || s.status !== 'completed' || !implantKeys[s.treatment_key]) return;")],
  ['a planned session names the dentist', rep(I, "if (!s || s.parent_id || s.status !== 'completed' || !implantKeys[s.treatment_key]) return;", "if (!s || s.parent_id || !implantKeys[s.treatment_key]) return;")],
  ['any treatment names the dentist', rep(I, "if (!s || s.parent_id || s.status !== 'completed' || !implantKeys[s.treatment_key]) return;", "if (!s || s.parent_id || s.status !== 'completed') return;")],
  ['the latest session, not the nearest', rep(I, "      if (diff < bd) { bd = diff; best = s; }", "      best = s;")],
  ['no scope', rep(I, "      if (!inScope(provider)) return;", "")],
  ['the size has no length', rep(I, "(dia > 0 && len > 0) ? '⌀' + fmtN(dia) + '×' + fmtN(len)", "(dia > 0 && len > 0) ? '⌀' + fmtN(dia)")],
  ['no reason drops the removal', rep(I, "reason: removed ? str(r.removal_reason) || 'other' : ''", "reason: removed ? str(r.removal_reason) : ''")],
  ['the Lot search is case-sensitive', rep(I, "    var needle = str(q).toLowerCase();", "    var needle = str(q);")],
  ['a planned session matches a Lot', rep(I, "if (s && s.status === 'completed' && str(s.implant_lot)", "if (s && str(s.implant_lot)")],
  ['one character searches', rep(I, "    if (needle.length < 2) return [];", "")],
  ['a system is HTML', rep(I, "'</td><td>' + (x.brand ? esc(x.brand) : '—')", "'</td><td>' + (x.brand ? x.brand : '—')")],
  ['a Lot is HTML in the results', rep(I, "'</td><td dir=\"ltr\">' + esc(x.lot) + '</td><td>' + dmy(x.date)", "'</td><td dir=\"ltr\">' + x.lot + '</td><td>' + dmy(x.date)")],
  ['Excel without the failure type', rep(I, "x.removed ? (x.loaded ? 'متأخر (بعد التحميل)' : 'مبكر (قبل التحميل)') : '', ", "")],
  ['the tab is never drawn', rep(P, "  renderMat();\n  renderImp();\n  if (!noSync) syncUrl();", "  renderMat();\n  if (!noSync) syncUrl();")],
  ['the host stays hidden', rep(P, "if (iHost) iHost.hidden = (t !== 'imp');", "if (iHost) iHost.hidden = true;")],
  ['the records of every owner', rep(P, ".eq('owner_id', currentUser.id); });\n    if (lg.error) throw lg.error;", "; });\n    if (lg.error) throw lg.error;")],
  ['planned sessions are read', rep(P, ".eq('doctor_id', currentUser.id).eq('status', 'completed')\n", ".eq('doctor_id', currentUser.id)\n")],
  ['the list ignores the scope', rep(P, "inScope: _newInScope() });", "inScope: null });")],
  ['stale after a reload', rep(P, "{ _impData = null; renderImp(); }", "{ renderImp(); }")],
  ['a late answer overwrites', rep(P, "  if (seq !== _impSeq) return;\n  _impData = d;", "  _impData = d;")],
  ['Excel exports the doctors tab', rep(P, "  if (rptTab === 'imp') return exportImpExcel();", "")],
  ['the tab has no English', rep('i18n-en.js', "    '🔩 الزرعات': '🔩 Implants',\n", "")]
];
let bit = 0;
for (const [t, m] of MUT) { let r; try { r = run(m(LIVE)); } catch (e) { if (/anchor missing/.test(e.message)) { console.log('  ✗ ' + t + ': ' + e.message); continue; } r = [[false, 'threw']]; } if (r.some(x => !x[0])) bit++; else console.log('MUTANT SURVIVED: ' + t); }
console.log((bit === MUT.length && !bad.length ? '✅' : '❌') + ' prove-rpt-implants: ' + (R.length - bad.length) + '/' + R.length + ' · mutants ' + bit + '/' + MUT.length);
process.exit(bad.length || bit !== MUT.length ? 1 : 0);
