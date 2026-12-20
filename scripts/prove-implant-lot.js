#!/usr/bin/env node
/* ج4-ج (20/12/2026) — مثبتُ «Lot الزرعة من المخزون» (implant-lot.js): القرارُ النقي plan() بـvm على الملف الحي + شواهدُ التوصيل.
   ١) جلسةُ خدمة موقع أو «حفاظ سنخ» بلا لوت ⇒ لوتُ دفعتها · بلوتٍ ⇒ لا مساس.
   ٢) جلسةُ زرعةٍ منجزة ⇒ سجلُّ السن المفتوح الوحيد بلا لوت يأخذه (والماركةَ إن فرغت) · بلا سجلٍّ ⇒ سجلٌّ جديد بتاريخ الجلسة ·
      سجلّان مفتوحان أو لوتان مختلفان ⇒ لا تخمين · زرعةٌ مخطّطة أو سجلٌّ مُزال أو علاجٌ آخر ⇒ لا شيء.
   ٣) التنفيذ: كلُّ كتابةٍ مقيّدةٌ بالمالك (والمريض)، والجلسةُ بلوتها الفارغ وحده.
   ٤) التوصيل: الملفُّ بالصفحتين بعد inv-consume.js · النداءُ بعد نجاح الخصم وحده بنافذتي الخصم · المنتقيان · التوكن · الإنجليزية.
   --self-test: كلُّ طفرةٍ تعضّ. */
'use strict';
const fs = require('fs'), path = require('path'), vm = require('vm');
const ROOT = path.join(__dirname, '..');
const SELF = process.argv.includes('--self-test');
const FILES = ['implant-lot.js', 'patient-profile.html', 'appointments.html', 'pp-dental.js', 'pp-implant-svc.js', 'scripts/cache-bust.sh', 'i18n-en.js', 'scripts/check-mirrors.js', 'patient-profile.css'];
const LIVE = {}; FILES.forEach(f => { LIVE[f] = fs.readFileSync(path.join(ROOT, f), 'utf8'); });

function load(F) { const ctx = { window: {}, console: { warn() {} } }; vm.createContext(ctx); vm.runInContext(F['implant-lot.js'], ctx); return ctx.window.SyImplantLot; }
const S = (o) => Object.assign({ id: 's1', patient_id: 'P1', tooth_num: null, treatment_key: null, implant_site: null, implant_lot: null, date: '2026-12-01', status: 'completed', parent_id: null }, o);
const K = { implant: true, 'custom_imp': true };

function run(F) {
  const R = []; const ok = (c, m) => R.push([!!c, m]);
  const L = load(F), IL = F['implant-lot.js'], PP = F['patient-profile.html'], AP = F['appointments.html'];
  const plan = (s, lots, logs) => JSON.parse(JSON.stringify(L.plan(s, lots, K, logs || [])));
  /* ١) خدمةُ الموقع */
  let p = plan([S({ id: 'g', implant_site: '36', treatment_key: 'implant-bone-graft' })], [{ session_id: 'g', lot: ' BG-1 ', item_name: 'Bio-Oss' }]);
  ok(p.length === 1 && p[0].op === 'session' && p[0].session_id === 'g' && p[0].lot === 'BG-1' && p[0].tooth === 36, 'a site service with no lot takes its batch\'s lot (trimmed)');
  ok(plan([S({ id: 'g', implant_site: '36', implant_lot: 'OLD' })], [{ session_id: 'g', lot: 'BG-1' }]).length === 0, 'a site service that has a lot is not touched');
  p = plan([S({ id: 'sg', tooth_num: '46', treatment_key: 'socket-graft' })], [{ session_id: 'sg', lot: 'SG-7' }]);
  ok(p.length === 1 && p[0].op === 'session' && p[0].tooth === 46, 'the socket-graft tooth session takes it too');
  ok(plan([S({ id: 'f', tooth_num: '46', treatment_key: 'composite' })], [{ session_id: 'f', lot: 'X' }]).length === 0, 'another tooth treatment is never touched');
  p = plan([S({ id: 'g', implant_site: '36' })], [{ session_id: 'g', lot: 'A' }, { session_id: 'g', lot: 'B' }]);
  ok(p.length === 1 && p[0].op === 'ambiguous', 'two different lots for one session: no guess');
  ok(plan([S({ id: 'g', implant_site: '36' })], [{ session_id: 'g', lot: 'A' }, { session_id: 'g', lot: 'A ' }])[0].op === 'session', 'the same lot twice (two slices) is one lot');
  ok(plan([S({ id: 'g', implant_site: '36' })], [{ session_id: 'g', lot: '' }, { session_id: 'g', lot: null }]).length === 0 && plan([S({ id: 'g', implant_site: '36' })], [{ session_id: 'x', lot: 'A' }]).length === 0,
    'no lot, or a lot of another session: nothing');
  ok(plan([S({ id: 'v', implant_site: '36', parent_id: 'g' })], [{ session_id: 'v', lot: 'A' }]).length === 0, 'a follow-up visit is never filled');
  ok(L.plan([S({ id: 'g', implant_site: '36' })], [{ session_id: 'g', lot: 'x'.repeat(80) }], K, [])[0].lot.length === 60, 'a lot is cut to the 60 characters the database takes');
  /* ٢) جلسةُ الزرعة */
  const im = S({ id: 'i', tooth_num: '36', treatment_key: 'implant', date: '2026-12-05T10:00:00' });
  p = plan([im], [{ session_id: 'i', lot: 'KX9', item_name: 'Straumann BLT 4.1×10' }], []);
  ok(p.length === 1 && p[0].op === 'logInsert' && p[0].tooth === 36 && p[0].lot === 'KX9' && p[0].brand === 'Straumann BLT 4.1×10' && p[0].placed_at === '2026-12-05' && p[0].patient_id === 'P1',
    'an implant with no record: a new record with the lot, the item as brand and the session date');
  p = plan([im], [{ session_id: 'i', lot: 'KX9', item_name: 'X' }], [{ id: 'r', patient_id: 'P1', tooth_num: '36', lot_no: null, brand: 'Nobel' }]);
  ok(p.length === 1 && p[0].op === 'logUpdate' && p[0].id === 'r' && p[0].lot === 'KX9' && p[0].brand === null, 'its open record with no lot takes it — the brand it has is kept');
  p = plan([im], [{ session_id: 'i', lot: 'KX9', item_name: 'X' }], [{ id: 'r', patient_id: 'P1', tooth_num: '36', lot_no: '', brand: '' }]);
  ok(p[0].op === 'logUpdate' && p[0].brand === 'X', '… and an empty brand takes the item name');
  ok(plan([im], [{ session_id: 'i', lot: 'KX9' }], [{ id: 'r', patient_id: 'P1', tooth_num: '36', lot_no: 'OLD' }]).length === 0, 'a record that has a lot is not touched');
  p = plan([im], [{ session_id: 'i', lot: 'KX9' }], [{ id: 'r', patient_id: 'P1', tooth_num: '36' }, { id: 'r2', patient_id: 'P1', tooth_num: '36' }]);
  ok(p.length === 1 && p[0].op === 'ambiguous', 'two open records for the tooth: no guess');
  p = plan([im], [{ session_id: 'i', lot: 'KX9' }], [{ id: 'old', patient_id: 'P1', tooth_num: '36', removed_at: '2026-09-01' }, { id: 'o2', patient_id: 'P2', tooth_num: '36' }, { id: 'o3', patient_id: 'P1', tooth_num: '46' }]);
  ok(p.length === 1 && p[0].op === 'logInsert', 'a removed record, another patient\'s or another tooth\'s does not count — a new record');
  ok(plan([S({ id: 'i', tooth_num: '36', treatment_key: 'implant', status: 'planned' })], [{ session_id: 'i', lot: 'K' }]).length === 0, 'a planned implant session is not filled');
  ok(plan([S({ id: 'i', tooth_num: '36', treatment_key: 'custom_imp' })], [{ session_id: 'i', lot: 'K' }])[0].op === 'logInsert' && plan([S({ id: 'i', tooth_num: '36', treatment_key: 'crown' })], [{ session_id: 'i', lot: 'K' }]).length === 0,
    'a clinic implant treatment counts; another treatment does not');
  ok(plan([S({ id: 'i', tooth_num: '36,37', treatment_key: 'implant' })], [{ session_id: 'i', lot: 'K' }]).length === 0 && plan([S({ id: 'i', tooth_num: '99', treatment_key: 'implant' })], [{ session_id: 'i', lot: 'K' }]).length === 0,
    'a unit session or a tooth number outside 11–48 is not filled');
  p = plan([im, S({ id: 'i2', tooth_num: '36', treatment_key: 'implant' })], [{ session_id: 'i', lot: 'K' }, { session_id: 'i2', lot: 'K' }], []);
  ok(p.length === 1, 'two implant sessions of one tooth in one deduction: one record, not two');
  ok(L.note({ filled: [{ tooth: 36, lot: 'KX9' }, { tooth: 36, lot: 'KX9' }, { tooth: 46, lot: 'B' }] }) === '📦 Lot من المخزون: السن 36 (KX9)، السن 46 (B)' && L.note({ filled: [] }) === '' && L.note(null) === '',
    'the toast line names each tooth and lot once; nothing when nothing was filled');
  /* ٣) التنفيذ */
  ok(/\.update\(\{ implant_lot: p\.lot \}\)\.eq\('id', p\.session_id\)\.eq\('doctor_id', ownerId\)\.is\('implant_lot', null\)\.select\('id'\);/.test(IL)
    && /\.from\('implant_log'\)\.update\(body\)\.eq\('id', p\.id\)\.eq\('owner_id', ownerId\)\.eq\('patient_id', p\.patient_id\)\.select\('id'\);/.test(IL)
    && /\.insert\(\{ owner_id: ownerId, patient_id: p\.patient_id, tooth_num: String\(p\.tooth\), lot_no: p\.lot, brand: p\.brand, placed_at: p\.placed_at \}\)/.test(IL),
    'every write is scoped to the owner (and the patient); a session is written only while its lot is empty');
  ok(/if \(p\.op !== 'logInsert' && r && !r\.error && !\(r\.data && r\.data\.length\)\) continue;/.test(IL), 'an update that changed no row is not reported as a fill');
  ok(/\.eq\('owner_id', ownerId\)\.eq\('reason', 'consume'\)\.in\('session_id', ids\)\.not\('batch_id', 'is', null\)/.test(IL) && /\.slice\(0, 200\)/.test(IL) && /catch \(e\) \{ console\.warn\('implant lot from stock:', e\); \}/.test(IL),
    'it reads only this owner\'s consume movements of these sessions, at most 200, and never throws into the deduction');
  ok(/\.eq\('is_finished', false\)\.not\('lot', 'is', null\)/.test(IL) && /num\(x\.quantity\) > 0/.test(IL) && /x\.is_active !== false/.test(IL) && /esc\(x\.item\) \+ ' — Lot ' \+ esc\(x\.lot\)/.test(IL),
    'the stock picker lists open batches with a lot and stock left, of active items, escaped');
  /* ٤) التوصيل */
  [['patient-profile.html', PP], ['appointments.html', AP]].forEach(([f, H]) => {
    const iC = H.indexOf('<script src="inv-consume.js?v='), iL = H.indexOf('<script src="implant-lot.js?v=');
    ok(iL > iC && iC > 0 && (H.match(/implant-lot\.js\?v=/g) || []).length === 1, f + ': implant-lot.js loaded once, after inv-consume.js');
    ok(/if \(res\.ok && window\.SyImplantLot\) \{/.test(H) && /window\.SyImplantLot\.fillFromStock\(window\.sb, currentUser\.id, _lotIds\)/.test(H), f + ': the lot is filled after a successful deduction only');
  });
  ok(/if \(f\.op !== 'session'\) return;\s*\(sessions \|\| \[\]\)\.forEach\(function \(s\) \{ if \(s\.id === f\.session_id && !s\.implant_lot\) s\.implant_lot = f\.lot; \}\);/.test(PP)
    && /implantLogCache = null; try \{ await _fetchImplantLog\(\); \} catch \(e\) \{\} renderImplantCard\(\);/.test(PP), 'the patient card refreshes its sessions and implant records after a fill');
  ok(/onchange="implantLotFromStock\(this\)"/.test(PP) && /implantLotStockLoad\(\);/.test(F['pp-dental.js']) && /if \(br && !String\(br\.value \|\| ''\)\.trim\(\)\) br\.value = x\.item;/.test(F['pp-dental.js'])
    && /isvLotStockLoad\(box\);/.test(F['pp-implant-svc.js']) && !/inventory_consume|\.rpc\(/.test(F['pp-dental.js'].slice(F['pp-dental.js'].indexOf('async function implantLotStockLoad'), F['pp-dental.js'].indexOf('function implantLogCancelEdit'))),
    'the record window and the site-service Lot have the stock picker; picking fills the fields (the brand only when empty) and deducts nothing');
  ok((F['scripts/cache-bust.sh'].match(/implant-lot/g) || []).length === 3 && /'implantLotFromStock'/.test(F['scripts/check-mirrors.js']) && /\.il-lot-stock\[hidden\]\{display:none;\}/.test(F['patient-profile.css']),
    'registered with cache-bust and the mirrors guard; the picker stays hidden until it has batches');
  const ctx = { window: {} }; vm.createContext(ctx); vm.runInContext(F['i18n-en.js'], ctx);
  const P = ctx.window.SyI18nPatterns, D = ctx.window.SyI18nDict, tr = (s) => { for (const [re, f] of P) if (re.test(s)) return s.replace(re, f); return null; };
  ok(D['📦 من المخزون…'] === '📦 From stock…' && tr('Bio-Oss — Lot BG-1 · المتبقّي 2.5 · 01/05/2027') === 'Bio-Oss — Lot BG-1 · Remaining 2.5 · 01/05/2027'
    && tr('📦 Lot من المخزون: السن 36 (KX9)، السن 46 (B)') === '📦 Lot from stock: tooth 36 (KX9), tooth 46 (B)', 'English: the picker, its options and the toast line');
  ctx.window.SyI18n = { t: (x) => tr(x) || x };
  ok(tr('تم خصم 1 مادة من المخزون ✓ · 📦 Lot من المخزون: السن 46 (KX9)') === '1 material deducted from stock ✓ · 📦 Lot from stock: tooth 46 (KX9)'
    && tr('⚠️ تم خصم 2 مادة · «A»: انخصم 1 من 2 (لا يوجد أكثر في المخزون) · «B» محذوف من المخزون') === '⚠️ 2 materials deducted · «A»: 1 of 2 deducted (no more in stock) · «B» was removed from stock'
    && tr('⚠️ شيءٌ آخر') === null, 'English: the deduction toast itself, before the lot line too — and no other warning is caught');
  return R;
}

const R = run(LIVE), bad = R.filter(r => !r[0]);
bad.forEach(r => console.log('FAIL ' + r[1]));
if (!SELF) { console.log((bad.length ? '❌' : '✅') + ' prove-implant-lot: ' + (R.length - bad.length) + '/' + R.length); process.exit(bad.length ? 1 : 0); }
const rep = (f, a, b) => (F) => { if (!F[f].includes(a)) throw new Error('anchor missing in ' + f + ': ' + a.slice(0, 60)); const o = Object.assign({}, F); o[f] = F[f].replace(a, b); return o; };
const I = 'implant-lot.js';
const MUT = [
  ['a lot overwrites a site lot', rep(I, "if (!str(s.implant_lot)) out.push({ op: 'session'", "out.push({ op: 'session'")],
  ['two lots: the first wins', rep(I, "if (keys.length !== 1) {", "if (keys.length < 1) {")],
  ['any tooth treatment takes a lot', rep(I, "if (site || (own && s.treatment_key === 'socket-graft')) {", "if (site || own) {")],
  ['a follow-up visit is filled', rep(I, "if (!e || s.parent_id) return;", "if (!e) return;")],
  ['the lot is not cut', rep(I, "var lot = str(l && l.lot).slice(0, MAXLOT);", "var lot = str(l && l.lot);")],
  ['the lot is not trimmed', rep(I, "function str(v) { return v == null ? '' : String(v).trim(); }", "function str(v) { return v == null ? '' : String(v); }")],
  ['a planned implant is filled', rep(I, " || (s.status || 'completed') !== 'completed') return;", ") return;")],
  ['any treatment is an implant', rep(I, "if (!own || !implantKeys[s.treatment_key] ||", "if (!own ||")],
  ['a removed record counts', rep(I, "String(r.tooth_num) === String(own) && !r.removed_at; });", "String(r.tooth_num) === String(own); });")],
  ['another patient\'s record counts', rep(I, "return r && r.patient_id === s.patient_id && String(r.tooth_num)", "return r && String(r.tooth_num)")],
  ['two open records: the first is filled', rep(I, "if (open.length > 1) { out.push({ op: 'ambiguous', session_id: s.id }); return; }", "")],
  ['a record\'s lot is overwritten', rep(I, "        if (str(open[0].lot_no)) return;\n", "")],
  ['the brand is overwritten', rep(I, "brand: str(open[0].brand) ? null : (item || null)", "brand: item || null")],
  ['no record ⇒ nothing', rep(I, "      out.push({ op: 'logInsert',", "      if (false) out.push({ op: 'logInsert',")],
  ['one tooth gets two records', rep(I, "      if (seenTooth[k]) return;", "")],
  ['the placement date keeps its time', rep(I, "placed_at: str(s.date).slice(0, 10) || null", "placed_at: str(s.date) || null")],
  ['the session write is not owner-scoped', rep(I, ".eq('id', p.session_id).eq('doctor_id', ownerId)", ".eq('id', p.session_id)")],
  ['the session write races a typed lot', rep(I, ".eq('doctor_id', ownerId).is('implant_lot', null).select('id');", ".eq('doctor_id', ownerId).select('id');")],
  ['an update that changed no row is reported as filled', rep(I, "if (p.op !== 'logInsert' && r && !r.error && !(r.data && r.data.length)) continue;", "")],
  ['the record write is not patient-scoped', rep(I, ".eq('owner_id', ownerId).eq('patient_id', p.patient_id).select('id');", ".eq('owner_id', ownerId).select('id');")],
  ['any movement is read', rep(I, ".eq('reason', 'consume').in('session_id', ids)", ".in('session_id', ids)")],
  ['the stock picker lists empty batches', rep(I, "return str(x.lot) && num(x.quantity) > 0;", "return str(x.lot);")],
  ['the stock picker lists inactive items', rep(I, "if (x.is_active !== false) nm[x.id] = str(x.name);", "nm[x.id] = str(x.name);")],
  ['an item name is not escaped', rep(I, "esc(x.item) + ' — Lot ' + esc(x.lot)", "x.item + ' — Lot ' + esc(x.lot)")],
  ['the toast repeats a tooth', rep(I, "if (!seen[t]) { seen[t] = 1; parts.push(t); }", "parts.push(t);")],
  ['the card fills after a failed deduction', rep('patient-profile.html', "  if (res.ok && window.SyImplantLot) {\n    var _lotIds = [];\n    rows.forEach(function (r) { (r.contribs || []).forEach(function (c) { if (c && c.session_id) _lotIds.push(c.session_id); }); });\n    var _lotRes", "  if (window.SyImplantLot) {\n    var _lotIds = [];\n    rows.forEach(function (r) { (r.contribs || []).forEach(function (c) { if (c && c.session_id) _lotIds.push(c.session_id); }); });\n    var _lotRes")],
  ['appointments never fill', rep('appointments.html', "_lotNote = window.SyImplantLot.note(await window.SyImplantLot.fillFromStock(window.sb, currentUser.id, _lotIds));", "_lotNote = '';")],
  ['the card keeps the stale records', rep('patient-profile.html', "implantLogCache = null; try { await _fetchImplantLog(); } catch (e) {} renderImplantCard();", "renderImplantCard();")],
  ['the picker overwrites the brand', rep('pp-dental.js', "if (br && !String(br.value || '').trim()) br.value = x.item;", "if (br) br.value = x.item;")],
  ['the site Lot has no picker', rep('pp-implant-svc.js', "  isvLotStockLoad(box);\n", "")],
  ['loaded before inv-consume', (F) => { const H = F['appointments.html'], m = H.match(/<script src="inv-consume\.js\?v=[^"]*"><\/script>\n(<script src="implant-lot\.js\?v=[^"]*"><\/script>)/); if (!m) throw new Error('anchor missing in appointments.html: inv-consume + implant-lot'); const o = Object.assign({}, F); o['appointments.html'] = H.replace(m[1] + '\n', '').replace('<script src="inv-consume.js', m[1] + '\n<script src="inv-consume.js'); return o; }],
  ['the lot line leaves the deduction part in Arabic', rep('i18n-en.js', "if (pre && window.SyI18n && window.SyI18n.t) pre = window.SyI18n.t(pre); ", "")],
  ['the deduction toast has no English', rep('i18n-en.js', "[/^تم خصم (\\d+) مادة من المخزون ✓$/", "[/^تم خصمٍ (\\d+) مادة من المخزون ✓$/")],
  ['no English for the toast line', rep('i18n-en.js', "return (pre ? pre + ' · ' : '') + '📦 Lot from stock: '", "return (pre ? pre + ' · ' : '') + '📦 Lot من المخزون: '")]
];
let bit = 0;
for (const [t, m] of MUT) { let r; try { r = run(m(LIVE)); } catch (e) { if (/anchor missing/.test(e.message)) { console.log('  ✗ ' + t + ': ' + e.message); continue; } r = [[false, 'threw']]; } if (r.some(x => !x[0])) bit++; else console.log('MUTANT SURVIVED: ' + t); }
console.log((bit === MUT.length && !bad.length ? '✅' : '❌') + ' prove-implant-lot: ' + (R.length - bad.length) + '/' + R.length + ' · mutants ' + bit + '/' + MUT.length);
process.exit(bad.length || bit !== MUT.length ? 1 : 0);
