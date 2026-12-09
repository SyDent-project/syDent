/* M243 — prover for the face map (aesthetic injections): face-core.js · pp-face.js · the wiring in pp-core.js,
   patient-profile.html, treatments.html, settings.html and the migration. Standalone, on the live files.
   (1) core: zones (unique keys the database accepts · mirrored presets · tap targets apart) · the point shape mirrors
       face_points_ok constant by constant · amounts per unit · totals by zone · the stored description · the suggested
       cost (per unit / fixed, SYP whole / USD cents) · free taps named by the nearest zone · missing templates only;
   (2) save path (pp-face.js run in a vm against stubs): one ordinary tooth-less session per product carrying its own
       points, date, doctor, cost and currency · everything validated before the first write · a failed product does
       not repeat the saved one · nothing saved ⇒ the window stays · read-only and inactive doctor write nothing ·
       funds are re-allocated once · the draft only loses what was saved;
   (3) wiring: face treatments never enter the tooth pickers (their own list, the shared cache filtered, getTreatment
       still resolves them) · the tab is hidden until the clinic switch or an earlier session · the settings switch and
       the treatments tile stay hidden until the column exists · tile ⇄ category ⇄ database tag · registries.
   --self-test: every mutant must turn red. */
'use strict';
const fs = require('fs'), vm = require('vm'), path = require('path');
const ROOT = path.join(__dirname, '..');
const read = f => fs.readFileSync(path.join(ROOT, f), 'utf8');
let pass = 0, fail = 0;
const ok = (c, m) => { if (c) pass++; else { fail++; console.log('FAIL', m); } };
const eq = (a, b, m) => ok(JSON.stringify(a) === JSON.stringify(b), m + ' — got ' + JSON.stringify(a));

function loadCore(src) {
  const mod = { exports: {} };
  vm.runInNewContext(src, { module: mod, window: null });
  return mod.exports;
}

/* ── pp-face.js in a vm: enough page to run the tab logic and the save path ── */
function harness(F, opt) {
  opt = opt || {};
  const C = loadCore(F['face-core.js']);
  const els = {};
  const el = id => els[id] || (els[id] = {
    id, value: '', style: {}, innerHTML: '', disabled: false, checked: false, _attrs: {},
    classList: { add() {}, remove() {}, toggle() {}, contains: () => !!opt.panelActive },
    setAttribute(k, v) { this._attrs[k] = v; }, getAttribute(k) { return this._attrs[k] == null ? null : this._attrs[k]; },
    addEventListener() {}, focus() {}, scrollIntoView() {}, querySelector: () => null, querySelectorAll: () => [], textContent: ''
  });
  const st = { inserts: [], updates: [], toasts: [], audits: [], realloc: 0, renders: 0, opened: [], closed: [], failAt: opt.failAt || null, throwAt: opt.throwAt || null };
  const sb = {
    from(table) {
      return {
        insert(payload) {
          return { select() { return { single: async () => {
            const n = st.inserts.length + 1;
            if (st.throwAt === n) { st.inserts.push({ table, payload, failed: true }); throw new Error('network down'); }
            if (st.failAt === n) { st.inserts.push({ table, payload, failed: true }); return { data: null, error: { message: opt.failMsg || 'boom' } }; }
            st.inserts.push({ table, payload });
            return { data: Object.assign({ id: 'S' + n, created_at: '2026-12-09T10:00:00Z' }, payload), error: null };
          } }; } };
        },
        update(v) { const q = { eq() { return q; }, then(r) { st.updates.push({ table, v }); r({ error: null }); } }; return q; },
        select() { const q = { eq() { return q; }, maybeSingle: async () => ({ data: { facial_enabled: opt.enabled !== false }, error: null }) }; return q; }
      };
    }
  };
  const TX = [
    { id: 'face-botox', dbId: 't1', name: 'بوتوكس', fill: '#7e57c2', stroke: '#4d2c91', price: 5, price_overrides: { D2: 7 }, currency: 'USD', is_active: true, face_unit: 'u', face_per_unit: true, category: 'facial' },
    { id: 'face-filler', dbId: 't2', name: 'فيلر', fill: '#d81b60', stroke: '#8e0038', price: 150, price_overrides: {}, currency: 'USD', is_active: true, face_unit: 'ml', face_per_unit: true, category: 'facial' },
    { id: 'face-prp', dbId: 't3', name: 'بلازما', fill: '#c0ca33', stroke: '#7c8500', price: 400000, price_overrides: {}, currency: 'SYP', is_active: true, face_unit: 'ml', face_per_unit: false, category: 'facial' },
    { id: 'face-old', dbId: 't4', name: 'قديم', fill: '#000000', stroke: '#000000', price: 1, price_overrides: {}, currency: 'USD', is_active: false, face_unit: 'u', face_per_unit: true, category: 'facial' }
  ];
  const win = {
    SyFaceCore: C, sb,
    SyDentSub: { isReadOnly: () => !!opt.readOnly, blockReadOnly: () => { if (opt.readOnly) { st.toasts.push('RO'); return true; } return false; } },
    SyDentLock: { isDoctorAccountInactive: () => !!opt.inactive },
    SyDentCurPick: { _cur: {}, mount(id) { }, set(id, c) { this._cur[id] = c; }, read(id) { return this._cur[id] || 'SYP'; } },
    logAudit(type, o) { st.audits.push({ type, o }); },
    SyDT: null, SyI18n: opt.en ? { lang: 'en', t: s => ({ 'المنطقة': 'Area', 'الإجمالي': 'Total' }[s] || s) } : null,
    print() { st.printed = (st.printed || 0) + 1; }, addEventListener() {}, removeEventListener() {}
  };
  const ctx = {
    window: win, console: { log() {}, warn() {}, error() {} },
    document: { getElementById: el, querySelector: () => null, readyState: 'complete', addEventListener() {}, documentElement: { lang: 'ar' }, body: { classList: { add(c) { st.bodyCls = c; }, remove() {} } } },
    sessions: opt.sessions || [], patient: { id: 'P1', name: 'مريض', status: 'جديد', last_visit: null }, patientId: 'P1', currentUser: { id: 'U1' },
    CLINIC_DOCTORS: opt.noDoctors ? [] : [{ id: 'D1', name: 'د. أ', is_owner: true, is_active: true }, { id: 'D2', name: 'د. ب', is_active: true }],
    FACE_TREATMENTS: TX,
    getTreatment: id => TX.filter(t => t.id === id)[0] || null,
    getPriceForDoctor: (t, d) => (t && d && t.price_overrides && t.price_overrides[d] != null) ? t.price_overrides[d] : (t ? t.price : 0),
    getDefaultProviderId: l => l[0].id,
    toDay: () => opt.today || '2026-12-09',
    sortByDateDesc() {}, _rowLbl: r => (r.currency === 'USD' ? '$' : 'ل.س'), fmt: n => String(n),
    escapeHtml: s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c])),
    _sanHex: h => (/^#[0-9a-f]{6}$/i.test(h || '') ? h : '#0284c7'),
    showToast: m => st.toasts.push(String(m)), openModal: id => st.opened.push(id), closeModal: id => st.closed.push(id),
    reallocatePatientFunds: async () => { st.realloc++; return true; },
    renderStats() { st.renders++; }, renderInfo() {}, renderSessions() {}, renderRecentSessions() {}, renderPayments() {}, renderTimeline() {},
    switchTabByName() {}, SyDialog: { confirm: async o => { st.confirms = (st.confirms || []).concat([o]); return opt.confirmNo ? false : true; } }, delSession() {}, fmtD: s => s, fmtDNum: s => s,
    maybePromptMaterialDeduction: async function (k, n, m, ids, scale) { st.mats = (st.mats || []).concat([{ k, n, m, ids, scale }]); },
    setTimeout: () => 0, setInterval: () => 0, clearInterval() {}
  };
  ctx.globalThis = ctx;
  vm.createContext(ctx);
  vm.runInContext(F['pp-face.js'], ctx);
  vm.runInContext('FACE.booted = true; FACE.on = ' + (opt.enabled !== false) + ';', ctx);
  const put = pts => vm.runInContext('FACE.pts = ' + JSON.stringify(pts) + '; FACE.seq = 99;', ctx);
  return { ctx, st, el, C, put, run: code => vm.runInContext(code, ctx) };
}

async function suite(F) {
  const C = loadCore(F['face-core.js']);
  const MIG = F['migrations/243_facial_injection_map.sql'];

  /* ── (1) core ── */
  {
    const keys = C.ZONES.map(z => z.k);
    ok(new Set(keys).size === keys.length && keys.every(k => /^[a-z_]{1,24}$/.test(k)) && /^[a-z_]{1,24}$/.test(C.FREE.k) && keys.indexOf(C.FREE.k) < 0,
      'zones: unique keys in the shape the database accepts; «free» is not a zone key');
    ok(C.ZONES.every(z => z.ar && z.en && !/[\u0600-\u06FF]/.test(z.en)), 'zones: every zone has an Arabic and an English name');
    const pre = C.presets(), mids = C.ZONES.filter(z => z.mid).length, bis = C.ZONES.length - mids;
    ok(pre.length === mids + 2 * bis, 'presets: midline zones once, bilateral zones twice');
    ok(C.ZONES.filter(z => z.mid).every(z => z.x === 50) && C.ZONES.filter(z => !z.mid).every(z => z.x < 47), 'presets: midline on x = 50; bilateral zones given for the patient\'s right (screen left)');
    ok(pre.filter(p => p.s === 'L').every(p => { const r = pre.filter(q => q.z === p.z && q.s === 'R')[0]; return r && Math.abs(p.x + r.x - 100) < 0.01 && p.y === r.y; }), 'presets: the left side mirrors the right');
    ok(pre.every(p => p.x >= 3 && p.x <= 97 && p.y >= 3 && p.y <= 98), 'presets: all inside the plate');
    let minD = Infinity;
    for (let i = 0; i < pre.length; i++) for (let j = i + 1; j < pre.length; j++) { const dx = (pre[i].x - pre[j].x) * 3, dy = (pre[i].y - pre[j].y) * 4; minD = Math.min(minD, Math.sqrt(dx * dx + dy * dy)); }
    ok(minD >= 24, 'presets: tap targets at least 24 plate units apart (got ' + minD.toFixed(1) + ')');
    eq(C.sideOfX(10), 'R', 'side: screen left is the patient\'s right'); eq(C.sideOfX(90), 'L', 'side: screen right is the patient\'s left'); eq(C.sideOfX(51.5), 'M', 'side: a narrow midline band');
    eq(C.nearest(50, 21), { z: 'forehead', s: 'M' }, 'free tap: named by the nearest zone'); eq(C.nearest(78, 45), { z: 'crow', s: 'L' }, 'free tap: side follows the zone');
    eq(C.nearest(6, 6), { z: 'free', s: 'R' }, 'free tap: far from every zone ⇒ a free point on its side');
    /* the shape — and its constants in the migration */
    const P = (o) => Object.assign({ z: 'forehead', s: 'M', x: 50, y: 20, a: 4, u: 'u' }, o);
    ok(C.pointsOk([P({})]) && C.pointsOk([P({ z: 'free', s: 'L', x: 0, y: 100, a: 999.99, u: 'ml' })]), 'shape: a valid point passes, limits included');
    const bad = [null, [], {}, [1], [P({ a: 0 })], [P({ a: -1 })], [P({ a: 1000 })], [P({ s: 'X' })], [P({ z: 'Fore head' })], [P({ z: '' })], [P({ x: 101 })], [P({ y: -1 })], [P({ u: 'cc' })], [P({ x: '50' })], [P({ a: '4' })],
      [P({ a: NaN })], [Object.assign(P({}), { note: 'x' })], [(() => { const o = P({}); delete o.u; return o; })()], [P({}), P({ u: 'ml' })]];
    ok(bad.every(b => C.pointsOk(b) === false), 'shape: every malformed list is refused');
    const many = n => Array.from({ length: n }, () => P({}));
    ok(C.pointsOk(many(120)) && !C.pointsOk(many(121)) && C.MAX_POINTS === 120 && C.MAX_AMOUNT === 999.99, 'shape: 1..120 points');
    ok(/n < 1 OR n > 120/.test(MIG) && /> 999\.99/.test(MIG) && /'\^\[a-z_\]\{1,24\}\$'/.test(MIG) && /ARRAY\['R', 'L', 'M'\]/.test(MIG) && /ARRAY\['u', 'ml'\]/.test(MIG) && /jsonb_object_keys\(e\)\) <> 6/.test(MIG) && /unit <> \(e ->> 'u'\)/.test(MIG),
      'shape: face_points_ok carries the same limits (120 · 999.99 · key pattern · sides · units · six keys · one unit)');
    /* amounts */
    eq([C.cleanAmount(4.3, 'u'), C.cleanAmount(2.5, 'u'), C.cleanAmount(0.256, 'ml'), C.cleanAmount(-3, 'u'), C.cleanAmount('x', 'ml'), C.cleanAmount(5000, 'u'), C.cleanAmount(99, 'ml'), C.cleanAmount(1, 'cc')], [4.5, 2.5, 0.26, 0, 0, 200, 20, 0],
      'amounts: units to a half, ml to two decimals, never negative, capped per point, unknown unit ⇒ 0');
    const mk = (z, s, a, u) => C.makePoint(z, s, C.zonePos(C.ZONES.filter(q => q.k === z)[0] || { x: 12, y: 12, mid: false }, s).x, 20, a, u || 'u');
    const pts = [mk('crow', 'L', 12), mk('forehead', 'M', 12), mk('crow', 'R', 10), mk('crow', 'R', 2), C.makePoint('free', 'R', 10, 10, 1.5, 'u')];
    ok(C.pointsOk(pts), 'makePoint: output is always in the stored shape');
    eq(C.total(pts), 37.5, 'total: the sum of the amounts'); eq(C.total([C.makePoint('chin', 'M', 50, 80, 0.1, 'ml'), C.makePoint('chin', 'M', 50, 80, 0.2, 'ml')]), 0.3, 'total: no floating dust');
    eq(C.byZone(pts).map(g => g.z + g.s + ':' + g.a + 'x' + g.n), ['foreheadM:12x1', 'crowR:12x2', 'crowL:12x1', 'freeR:1.5x1'], 'by zone: top of the face first, right before left, free points last, same zone summed');
    eq(C.describe(pts, 'u'), 'الوجه: الجبهة 12 · قدم الغراب (يمين) 12 · قدم الغراب (يسار) 12 · نقطة حرة (يمين) 1.5 — الإجمالي 37.5 وحدة', 'description: zones with their totals (a free point says its side), then the grand total with its unit');
    ok(/— الإجمالي 0\.5 مل$/.test(C.describe([C.makePoint('cheek', 'L', 72, 56, 0.5, 'ml')], 'ml')), 'description: ml totals say ml');
    const long = C.ZONES.map(z => C.makePoint(z.k, 'M', 50, 50, 1, 'u'));
    ok(/ · \+\d+ — الإجمالي/.test(C.describe(long, 'u')) && C.describe(long, 'u').length < 400, 'description: a long map is shortened, the total stays');
    eq([C.suggestCost({ face_per_unit: true }, 5, 44, 'USD'), C.suggestCost({ face_per_unit: true }, 33333, 1.5, 'SYP'), C.suggestCost({ face_per_unit: true }, 3.333, 1.5, 'USD'), C.suggestCost({ face_per_unit: false }, 150, 44, 'USD'), C.suggestCost({ face_per_unit: true }, 0, 44, 'USD'), C.suggestCost(null, 9, 2, 'SYP')],
      [220, 50000, 5, 150, 0, 9], 'suggested cost: price × amount per unit (SYP whole, USD cents) or the fixed price');
    ok(C.isFaceTreatment({ face_unit: 'ml' }) && !C.isFaceTreatment({ face_unit: '' }) && !C.isFaceTreatment({ category: 'facial' }) && !C.isFaceTreatment(null), 'face treatment = tagged with its unit (the category alone is not the tag)');
    ok(C.isFaceSession({ face_points: [P({})] }) && !C.isFaceSession({ face_points: [] }) && !C.isFaceSession({ face_points: null }) && !C.isFaceSession({}), 'face session = a session that carries points');
    const rows = C.missingTemplates([{ treatment_key: 'x', name: 'فيلر', sort_order: 40 }, { treatment_key: 'face-prp', name: 'PRP', sort_order: 7 }], 'DOC');
    eq(rows.map(r => r.treatment_key + ':' + r.sort_order), ['face-botox:41', 'face-meso:42'], 'templates: only the missing ones (by key or name), ordered after the clinic\'s last treatment');
    ok(rows.every(r => r.doctor_id === 'DOC' && r.target_part === 'mouth' && r.category === 'facial' && (r.face_unit === 'u' || r.face_unit === 'ml') && r.price === 0 && r.builtin === false && typeof r.face_per_unit === 'boolean'),
      'templates: a «mouth» treatment tagged with its unit, category facial, price 0');
    ok(new Set(C.TEMPLATES.map(t => t.treatment_key)).size === C.TEMPLATES.length && C.TEMPLATES.every(t => /^face-[a-z]+$/.test(t.treatment_key) && /^#[0-9a-f]{6}$/.test(t.fill) && /^#[0-9a-f]{6}$/.test(t.stroke)), 'templates: unique keys, plain hex colours');
  }

  /* ── (2) the save path ── */
  const DRAFT = [
    { id: 'a', k: 'face-botox', z: 'forehead', s: 'M', x: 50, y: 20, a: 12, preset: true },
    { id: 'b', k: 'face-botox', z: 'crow', s: 'R', x: 22.5, y: 44.5, a: 10, preset: true },
    { id: 'c', k: 'face-filler', z: 'cheek', s: 'L', x: 72, y: 56.5, a: 1.5, preset: true },
    { id: 'd', k: 'face-botox', z: 'chin', s: 'M', x: 50, y: 80.5, a: 0, preset: true }
  ];
  {
    const h = harness(F); h.put(DRAFT);
    h.run('faceOpenSave()');
    eq(h.st.opened, ['faceSaveModal'], 'open save: the window opens');
    eq([h.el('faceCost_0').value, h.el('faceCost_1').value], ['110', '225'], 'open save: suggested cost = price per unit × the product\'s total (the zero point is dropped)');
    eq(h.el('faceDate').value, '2026-12-09', 'open save: today by default');
    h.el('faceProv').value = 'D2'; h.run('faceProvChanged()');
    eq(h.el('faceCost_0').value, '154', 'doctor change: the doctor\'s own price is used');
    h.el('faceCost_0').value = '100'; h.run("faceSaveInput({ target: { getAttribute: function () { return 'face-botox'; } } })");
    h.el('faceProv').value = 'D1'; h.run('faceProvChanged()');
    eq([h.el('faceCost_0').value, h.el('faceCost_1').value], ['100', '225'], 'doctor change: a cost the doctor typed is never overwritten');
    h.el('faceNotes').value = '  ملاحظة  ';
    await h.run('_faceSave_inner()');
    const ins = h.st.inserts;
    ok(ins.length === 2 && ins.every(i => i.table === 'ledger_sessions'), 'save: one session per product');
    const b = ins[0].payload, f = ins[1].payload;
    ok(b.type === 'بوتوكس' && b.treatment_key === 'face-botox' && b.cost === 100 && b.currency === 'USD' && b.status === 'completed' && b.date === '2026-12-09' && b.provider_id === 'D1' && b.notes === 'ملاحظة'
      && b.doctor_id === 'U1' && b.patient_id === 'P1', 'save: an ordinary session row (type · key · cost · currency · date · doctor · note · tenant · patient)');
    ok(b.tooth_num === null && b.surface === null && !('quadrant' in b) && !('arch' in b) && !('units' in b), 'save: no tooth, surface, quadrant, arch or unit count');
    ok(h.C.pointsOk(b.face_points) && b.face_points.length === 2 && h.C.total(b.face_points) === 22 && b.face_points.every(p => p.u === 'u'), 'save: botox carries its own two points (22 u)');
    ok(h.C.pointsOk(f.face_points) && f.face_points.length === 1 && f.face_points[0].u === 'ml' && f.cost === 225, 'save: filler carries its own point in ml');
    eq(b.description, 'الوجه: الجبهة 12 · قدم الغراب (يمين) 10 — الإجمالي 22 وحدة', 'save: the stored description');
    ok(h.st.realloc === 1, 'save: funds re-allocated once for the batch');
    ok(h.st.updates.length === 1 && h.st.updates[0].table === 'patients' && h.st.updates[0].v.last_visit === '2026-12-09' && h.st.updates[0].v.status === 'تحت العلاج', 'save: the patient\'s last visit and status follow');
    ok(h.st.audits.length === 2 && h.st.audits[0].type === 'session.create' && h.st.audits[0].o.newValue.scope === 'face', 'save: each session is logged');
    ok(h.run('FACE.pts.length') === 0 && h.run('sessions.length') === 2 && h.st.closed.indexOf('faceSaveModal') > -1, 'save: the draft is empty, the sessions are in the list, the window closed');
    ok(h.st.toasts.some(t => /^✅ سُجّلت جلسة الوجه: بوتوكس · فيلر$/.test(t)), 'save: one confirmation naming what was recorded');
  }
  {
    const h = harness(F); h.put(DRAFT); h.run('faceOpenSave()');
    h.el('faceCost_1').value = '-5';
    await h.run('_faceSave_inner()');
    ok(h.st.inserts.length === 0 && h.st.toasts.some(t => /تكلفة «فيلر» غير صحيحة/.test(t)), 'validation: a bad cost on the second product ⇒ nothing is written at all');
    h.el('faceCost_1').value = '10'; h.el('faceDate').value = '2026-12-10';
    await h.run('_faceSave_inner()');
    ok(h.st.inserts.length === 0 && h.st.toasts.some(t => /لا يكون في المستقبل/.test(t)), 'validation: a completed session cannot be dated in the future');
    h.el('faceDate').value = '';
    await h.run('_faceSave_inner()');
    ok(h.st.inserts.length === 0, 'validation: a date is required');
    h.el('faceDate').value = '2026-12-01'; h.el('faceCost_0').value = '';
    await h.run('_faceSave_inner()');
    ok(h.st.inserts.length === 2 && h.st.inserts[0].payload.cost === 0 && h.st.inserts[0].payload.date === '2026-12-01', 'validation: an empty cost is zero; an earlier date is fine');
  }
  {
    const h = harness(F, { failAt: 2, failMsg: 'x' }); h.put(DRAFT); h.run('faceOpenSave()');
    await h.run('_faceSave_inner()');
    ok(h.st.inserts.filter(i => !i.failed).length === 1 && h.st.realloc === 1, 'partial failure: the first product is saved and settled');
    eq(h.run('FACE.pts.map(function (p) { return p.k; })'), ['face-filler'], 'partial failure: the draft keeps only what was not saved');
    ok(h.st.toasts.some(t => /^⚠️ حُفظ بوتوكس فقط — x$/.test(t)), 'partial failure: says what was saved and why the rest was not');
    h.st.failAt = null; h.run('faceOpenSave()');
    await h.run('_faceSave_inner()');
    const good = h.st.inserts.filter(i => !i.failed);
    ok(good.length === 2 && good[1].payload.treatment_key === 'face-filler', 'partial failure: trying again saves the rest without repeating the first');
  }
  {
    const h = harness(F, { failAt: 1, failMsg: 'column "face_points" does not exist' }); h.put(DRAFT); h.run('faceOpenSave()');
    await h.run('_faceSave_inner()');
    ok(h.st.realloc === 0 && h.st.closed.length === 0 && h.run('FACE.pts.length') === 3 && h.run('!!FACE.saving'), 'total failure: nothing settled, the window and the draft stay for another try');
    ok(h.st.toasts.some(t => /^⚠️ لم تُحفظ الجلسة — الميزة بانتظار تحديث قاعدة البيانات$/.test(t)), 'total failure: a missing column is said in plain words');
  }
  {
    const h = harness(F, { throwAt: 1 }); h.put(DRAFT); h.run('faceOpenSave()');
    let threw = false; try { await h.run('_faceSave_inner()'); } catch (e) { threw = true; }
    ok(!threw && h.st.toasts.some(t => /^⚠️ لم تُحفظ الجلسة — /.test(t)) && h.run('FACE.pts.length') === 3, 'a thrown write is a failure like any other: said, nothing lost');
  }
  {
    const h = harness(F, { readOnly: true }); h.put(DRAFT);
    h.run('faceOpenSave()');
    ok(h.st.opened.length === 0, 'read-only subscription: the save window does not open');
    h.run("FACE.saving = [{ key: 'face-botox', pts: [{ z: 'chin', s: 'M', x: 50, y: 80.5, a: 4, u: 'u' }], total: 4, costId: 'faceCost_0', touched: false }]");
    h.el('faceDate').value = '2026-12-09'; h.el('faceCost_0').value = '20';   /* a window left open from before the subscription lapsed */
    await h.run('_faceSave_inner()');
    ok(h.st.inserts.length === 0, 'read-only subscription: the save itself writes nothing');
    const h2 = harness(F, { inactive: true }); h2.put(DRAFT); h2.run('faceOpenSave()');
    ok(h2.st.opened.length === 0 && h2.st.toasts.some(t => /حسابك غير نشط/.test(t)), 'inactive doctor: no new sessions');
    const h3 = harness(F); h3.put([DRAFT[3]]); h3.run('faceOpenSave()');
    ok(h3.st.opened.length === 0 && h3.st.toasts.some(t => /أضف نقطة واحدة على الأقل/.test(t)), 'nothing to save: a point with no amount is not a point');
    const h4 = harness(F, { noDoctors: true }); h4.put(DRAFT); h4.run('faceOpenSave()'); await h4.run('_faceSave_inner()');
    ok(h4.st.inserts.length === 2 && h4.st.inserts[0].payload.provider_id === null, 'no doctors defined: saved without a provider (as any session)');
    const h5 = harness(F); h5.put([{ id: 'p', k: 'face-prp', z: 'cheek', s: 'R', x: 28, y: 56.5, a: 3, preset: true }]); h5.run('faceOpenSave()');
    eq(h5.el('faceCost_0').value, '400000', 'fixed price: the session price, whatever the amount');
    await h5.run('_faceSave_inner()');
    ok(h5.st.inserts[0].payload.currency === 'SYP', 'currency: the treatment\'s own currency is the default');
  }
  {
    /* drafting rules */
    const h = harness(F); h.run("FACE.active = 'face-botox'; faceAddPoint('forehead', 'M', 50, 20, true)");
    eq(h.run('[FACE.pts.length, FACE.pts[0].a, FACE.sel === FACE.pts[0].id]'), [1, 4, true], 'draft: a new point starts with a small default and is selected');
    h.run('FACE.pts[0].a = 12; faceAddPoint("crow", "R", 22.5, 44.5, true)');
    eq(h.run('FACE.pts[1].a'), 12, 'draft: the next point starts from the last amount typed for the product');
    eq(h.run('facePresetPoint("face-botox", "crow", "R").id === FACE.pts[1].id && facePresetPoint("face-filler", "crow", "R")'), null, 'draft: one preset point per product and zone');
    h.run("FACE.active = 'face-old'"); eq(h.run('faceActiveTx().id'), 'face-botox', 'draft: an inactive product cannot be the active one');
    eq(h.run('faceProducts().map(function (t) { return t.id; })'), ['face-botox', 'face-filler', 'face-prp'], 'products: active face treatments only');
    h.run("FACE.pts.push({ id: 'z', k: 'face-old', z: 'chin', s: 'M', x: 50, y: 80, a: 3 }); faceRender()");
    ok(h.run('FACE.pts.every(function (p) { return p.k !== "face-old"; })'), 'draft: points of a product that is no longer offered are dropped');
    const svg = h.run('faceSvg()');
    ok(/data-face-preset="forehead\|M"/.test(svg) && (svg.match(/data-face-preset=/g) || []).length === h.C.presets().length && /style="direction:ltr;"/.test(svg), 'canvas: every preset is tappable; the drawing keeps its own direction');
    ok(/Patient's right[\s\S]*Patient's left/.test(svg) && svg.indexOf("Patient's right") < svg.indexOf('x="292"'), 'canvas: the patient\'s right is labelled on the screen\'s left');
    const hv = harness(F, { sessions: [{ id: 'S9', type: '<b>x</b>', treatment_key: 'gone', date: '2026-12-01', status: 'completed', face_points: [{ z: '"><i>', s: 'R', x: 10, y: 10, a: 2, u: 'u' }] }] });
    hv.run("FACE.view = 'S9'");
    const vs = hv.run('faceSvg()') + hv.run('faceHistoryHtml()');
    ok(!/data-face-preset=/.test(vs) && !/<b>x<\/b>|<i>/.test(vs) && /&lt;b&gt;x/.test(vs), 'view: read-only (no presets) and every stored text is escaped');
    hv.run('sessions.length = 0; faceRender()'); ok(hv.run('FACE.view') === null, 'view: a deleted session is no longer shown');
    const ho = harness(F, { enabled: false }); ok(ho.run('faceHasUi()') === false, 'tab: hidden when the feature is off and the patient has no face session');
    const hs = harness(F, { enabled: false, sessions: [{ id: 'S1', face_points: [{ z: 'chin', s: 'M', x: 50, y: 80, a: 1, u: 'u' }] }] }); ok(hs.run('faceHasUi()') === true, 'tab: an earlier face session keeps it visible after the feature is turned off');
  }

  /* ── (3) wiring ── */
  {
    const CORE = F['pp-core.js'], PP = F['patient-profile.html'], TR = F['treatments.html'], ST = F['settings.html'], CB = F['scripts/cache-bust.sh'];
    ok(/FACE_TREATMENTS = _allTx\.filter\(function\(t\)\{ return !!t\.face_unit; \}\);\s*TREATMENTS = _allTx\.filter\(function\(t\)\{ return !_ppIsFaceTx\(t\); \}\);/.test(CORE), 'catalog: face treatments go to their own list; TREATMENTS holds the rest');
    ok(/\}\)\.filter\(function\(t\)\{ return !_ppIsFaceTx\(t\); \}\);/.test(CORE) && /localStorage\.setItem\('sydent_treatments', JSON\.stringify\(TREATMENTS\)\);/.test(CORE), 'catalog: the shared cache is filtered on warm start and written without them');
    ok(/for \(var f=0; f<FACE_TREATMENTS\.length; f\+\+\) if \(FACE_TREATMENTS\[f\]\.id === id\) return FACE_TREATMENTS\[f\];/.test(CORE), 'catalog: getTreatment still resolves a stored face key');
    {
      const a = CORE.indexOf('function _ppIsFaceTx'), src = CORE.slice(a, CORE.indexOf('\n', a));
      const fx = vm.runInNewContext('(' + src.replace('function _ppIsFaceTx', 'function') + ')');
      ok(fx({ face_unit: 'u' }) && fx({ face_unit: 'ml' }) && fx({ category: 'facial', face_unit: '' }) && !fx({ category: 'cosmetic', face_unit: '' }) && !fx(null), 'catalog: a row tagged with a unit or filed under «facial» never enters the tooth pickers');
    }
    const iCore = PP.indexOf('<script src="face-core.js?v='), iMod = PP.indexOf('<script src="pp-modules.js?v='), iFace = PP.indexOf('<script src="pp-face.js?v='), iPc = PP.indexOf('<script src="pp-core.js?v=');
    ok(iCore > 0 && iCore < iMod && iMod < iFace && (PP.match(/pp-face\.js\?v=/g) || []).length === 1 && (PP.match(/face-core\.js\?v=/g) || []).length === 1 && iPc > 0, 'page: face-core, then pp-modules (the busy lock), then pp-face — each once');
    ok(/<button class="tab" id="tabBtnFace" onclick="switchTab\('face',this\); faceOpenTab\(\);" style="display:none;"/.test(PP) && /<div class="panel" id="tab-face">/.test(PP), 'page: the tab is in the markup, hidden until the module says otherwise');
    ok(/<div class="modal-overlay sy-m" id="faceSaveModal">/.test(PP) && /id="faceSaveBtn" data-sub-write data-doctor-inactive-block onclick="faceOpenSave\(\)"/.test(PP) && /id="faceFreeBtn" data-sub-write/.test(PP) && /id="faceClearBtn" data-sub-write/.test(PP),
      'page: the save window is on the shared modal kit; every recording control is hidden in read-only mode');
    ok((PP.match(/if \(typeof faceRefresh === 'function'\) faceRefresh\(\);/g) || []).length === 2, 'page: the sessions table refreshes the tab on both paths (with sessions and with none)');
    ok(/window\.SyFaceCore\.isFaceSession\(s\)\) \{[\s\S]{0,260}onclick="faceShowSession\(\\'' \+ s\.id \+ '\\'\)"/.test(PP), 'page: a face session\'s chip opens its map');
    ok((CB.match(/face-core/g) || []).length === 3 && (CB.match(/pp-face/g) || []).length === 3, 'cache-bust: both files in the fleet allow-list');
    const FJS = F['pp-face.js'];
    ok(/var faceSave = \(typeof ppGuarded === 'function'\) \? ppGuarded\('faceSave', _faceSave_inner, 'جارٍ الحفظ…'\) : _faceSave_inner;/.test(FJS), 'save: behind the shared double-click lock');
    ok(!/\.from\('(payment_splits|payments)'\)|realloc_patient_splits|buildFifoSplits/.test(FJS) && (FJS.match(/\.from\('ledger_sessions'\)\.insert\(/g) || []).length === 1 && !/\.from\('ledger_sessions'\)\.(update|delete)\(/.test(FJS),
      'money: the module only inserts a session and calls the page\'s own re-allocation — no financial path of its own, no edit of a saved session');
    /* treatments.html */
    {
      const a = TR.indexOf('function uiTargetOf(t) {'), b = TR.indexOf('/* البلاطتان مخفيتان');
      const tc = {}; vm.runInNewContext('function _normDentSvc(v) { return (v === "service" || v === "add") ? v : ""; }\n' + TR.slice(a, b) + '\nthis.ui = uiTargetOf; this.db = dbTargetOf;', tc);
      eq([tc.ui({ target_part: 'mouth', face_unit: 'u' }), tc.ui({ target_part: 'mouth', face_unit: 'ml' }), tc.ui({ target_part: 'mouth', face_unit: '' }), tc.ui({ target_part: 'arch', face_unit: 'u' }), tc.ui({ target_part: 'crown' })], ['face', 'face', 'mouth', 'arch', 'crown'],
        'treatments: the «face» tile is a mouth treatment tagged with a unit');
      eq(tc.db('face'), { target_part: 'mouth', denture_svc: null }, 'treatments: the tile saves as target «mouth»');
      eq([tc.db('mouth').target_part, tc.db('denture_add').denture_svc, tc.db('post_screw').root_post, tc.ui({ target_part: 'whole', pulpotomy: true })], ['mouth', 'add', 'screw', 'pulpotomy'], 'treatments: the other tiles are untouched');
    }
    ok(/<div class="target-opt" data-target="face" data-m243 style="display:none;">/.test(TR) && /<div class="form-row fr-top" id="faceOptsWrap" style="display:none;">/.test(TR), 'treatments: the tile and its fields are hidden by default');
    ok(/function faceUiOn\(\) \{ return !!window\.__m243T && \(window\.__faceOn === true \|\| window\.__faceAny === true\); \}/.test(TR), 'treatments: shown only with the column and (the clinic switch or an existing face treatment)');
    ok(/if \(faceOn\) \{ category = 'facial'; postExt = false; dentScope = 'all'; acceptsUnits = false; \}\s*else if \(category === 'facial'\) \{ showToast\([^)]*\); return; \}/.test(TR), 'treatments: tile and category are saved together; tooth-only fields are cleared for a face treatment');
    ok((TR.match(/if \(window\.__m243T\) \{ (updatePayload|insertPayload)\.face_unit = faceUnit; \1\.face_per_unit = facePerUnit; \}/g) || []).length === 2, 'treatments: both writes carry the tag, gated on the column');
    ok(/var faceUnit = faceOn \? \(\(\(document\.getElementById\('tFaceUnit'\) \|\| \{\}\)\.value === 'ml'\) \? 'ml' : 'u'\) : null;/.test(TR) && /var facePerUnit = faceOn && /.test(TR), 'treatments: a non-face treatment saves no unit and no per-unit price (the database constraint)');
    ok(/'implantology','cosmetic','prosth_cosmetic','orthodontics','periodontics','pediatric','facial','other'\];/.test(TR) && /'facial':          '💉 تجميل الوجه'/.test(TR) && /facial:          'face'/.test(TR), 'treatments: the category exists and defaults to the face tile');
    ok(/var _faceRows = \(window\.__m243T && window\.__faceOn === true && window\.SyFaceCore\) \? window\.SyFaceCore\.missingTemplates\(treatments, currentDoctor\.id\) : \[\];/.test(TR), 'treatments: «restore defaults» restores the face templates only while the feature is on');
    /* settings.html */
    ok(/<div class="section" id="facialSection" style="display:none;">/.test(ST) && /var _fcHas = Object\.prototype\.hasOwnProperty\.call\(res\.data, 'facial_enabled'\);/.test(ST), 'settings: the section is hidden until the column exists');
    {
      const a = ST.indexOf('async function saveFacial(e) {'), body = ST.slice(a, ST.indexOf('\n}\n', a));
      ok(/\.update\(\{ facial_enabled: val, updated_at: [^}]+\}\)\s*\.eq\('owner_id', currentUser\.id\)/.test(body) && !/\.delete\(/.test(body), 'settings: one flag on the clinic\'s own row; turning it off deletes nothing');
      ok(/if \(val && window\.SyFaceCore\)/.test(body) && /window\.SyFaceCore\.missingTemplates\(ex\.data \|\| \[\], currentUser\.id\)/.test(body), 'settings: turning it on adds the missing ready-made treatments');
      ok(body.indexOf('box.checked = !val;') > -1 && body.indexOf('box.checked = !val;') < body.indexOf('missingTemplates'), 'settings: a failed save puts the switch back and adds nothing');
    }
    /* migration */
    ok(/ADD COLUMN IF NOT EXISTS facial_enabled boolean NOT NULL DEFAULT false/.test(MIG) && /ADD COLUMN IF NOT EXISTS face_points jsonb/.test(MIG) && /face_unit = ANY \(ARRAY\['u'::text, 'ml'::text\]\) AND target_part = 'mouth'::text/.test(MIG), 'migration: the switch is off by default; the tag requires a «mouth» treatment');
    ok(/tooth_num IS NULL AND surface IS NULL AND quadrant IS NULL AND arch IS NULL\s+AND unit_teeth IS NULL AND denture_unit IS NULL\s+AND status = ANY \(ARRAY\['completed'::text, 'planned'::text\]\)\s+AND public\.face_points_ok\(face_points\)/.test(MIG), 'migration: points only on a tooth-less completed or planned session, in the checked shape');
    ok(/REVOKE ALL ON FUNCTION public\.face_points_ok\(jsonb\) FROM anon;/.test(MIG) && /GRANT EXECUTE ON FUNCTION public\.face_points_ok\(jsonb\) TO authenticated, service_role;/.test(MIG) && !/SECURITY DEFINER/.test(MIG), 'migration: the validator is not callable by anon and runs with the caller\'s rights');
    ok(F['scripts/db-bootstrap.py'].indexOf("'migrations/243_facial_injection_map.sql'") > F['scripts/db-bootstrap.py'].indexOf("'migrations/242_turnstile_failure_log.sql'"), 'bootstrap: the migration is in the build plan, after 242');
    /* reports mirror + English */
    ok(/'pediatric','facial','other'\];/.test(F['rpt-treat.js']) && /'facial':          '💉 تجميل الوجه'/.test(F['rpt-treat.js']), 'reports: the category is known to the treatments tab');
    const EN = F['i18n-en.js'];
    ok(['خريطة الوجه', 'حفظ جلسة تجميل الوجه', 'نقاط هذه الجلسة', 'الجلسات السابقة', 'تفعيل تجميل الوجه', 'وحدة القياس'].every(k => EN.indexOf("'" + k + "': '") > -1), 'English: the tab, the window, the settings switch and the treatment fields are translated');
  }

  /* ── (4) ج2 (M244): الحالة · خصم المواد · التكرار · الطباعة · التذكير · المكتبتان ── */
  {
    /* core */
    ok(C.unitMatches('مل', 'ml') && C.unitMatches(' ML ', 'ml') && C.unitMatches('وحدة', 'u') && C.unitMatches('Units', 'u') && !C.unitMatches('علبة', 'u') && !C.unitMatches('مل', 'u') && !C.unitMatches('', 'ml') && !C.unitMatches(null, 'u'),
      'materials: an inventory unit matches the injection unit only by its own words');
    eq(C.draftFrom([{ z: 'forehead', s: 'M', x: 50, y: 20, a: 12, u: 'u' }, { z: 'crow', s: 'R', x: 22.5, y: 44.5, a: 0, u: 'u' }, null, { z: 'BAD KEY', s: 'Q', x: 180, y: -4, a: 2, u: 'u' }]),
      [{ z: 'forehead', s: 'M', x: 50, y: 20, a: 12 }, { z: 'free', s: 'L', x: 100, y: 0, a: 2 }], 'repeat: only usable points come back, clamped, without their unit');
    eq([C.addMonths('2026-01-31', 1), C.addMonths('2024-01-31', 1), C.addMonths('2026-10-15', 4), C.addMonths('2026-08-31', 6), C.addMonths('bad', 3)], ['2026-02-28', '2024-02-29', '2027-02-15', '2027-02-28', ''], 'reminder: months added with the day clipped to the month end');
    const R = (p, k, d, st) => ({ patient_id: p, treatment_key: k, type: k === 'face-botox' ? 'بوتوكس' : 'فيلر', date: d, status: st || 'completed' });
    const due = C.recallDue([R('A', 'face-botox', '2026-05-01'), R('A', 'face-botox', '2026-08-01'), R('B', 'face-botox', '2026-08-09'), R('C', 'face-botox', '2026-08-10'), R('D', 'face-botox', '2026-01-01'), R('D', 'face-botox', '2026-12-01', 'planned'),
      R('E', 'face-filler', '2025-01-01'), R('F', 'face-botox', '2026-01-01', 'cancelled'), R('G', 'face-botox', '2026-02-01'), R('G', 'face-filler', '2026-01-01')], { 'face-botox': 4, 'face-filler': 0 }, '2026-12-09');
    eq(due, { A: [{ key: 'face-botox', type: 'بوتوكس', last: '2026-08-01', due: '2026-12-01' }], B: [{ key: 'face-botox', type: 'بوتوكس', last: '2026-08-09', due: '2026-12-09' }], G: [{ key: 'face-botox', type: 'بوتوكس', last: '2026-02-01', due: '2026-06-01' }] },
      'reminder: counted from the LAST completed session; due on the day itself; a planned session, a treatment without a reminder and a cancelled session raise nothing');
    const seed = C.missingTemplates([], 'U1');
    ok(seed.filter(r => r.recall_months != null).length === 1 && seed.filter(r => r.treatment_key === 'face-botox')[0].recall_months === 4, 'templates: only botulinum toxin carries a reminder (4 months)');
    const M4 = F['migrations/244_facial_recall_months.sql'];
    ok(/ADD COLUMN IF NOT EXISTS recall_months smallint;/.test(M4) && /CHECK \(recall_months IS NULL OR \(recall_months >= 1 AND recall_months <= 36\)\);/.test(M4) && /^BEGIN;$/m.test(M4) && /^COMMIT;$/m.test(M4)
      && /WHERE treatment_key = 'face-botox' AND face_unit = 'u' AND recall_months IS NULL;/.test(M4), 'migration 244: nullable column, 1..36, the ready-made treatment back-filled only where untouched');
  }
  {
    /* planned vs completed */
    const DR = [{ id: 'a', k: 'face-botox', z: 'forehead', s: 'M', x: 50, y: 20, a: 12, preset: true }, { id: 'c', k: 'face-filler', z: 'cheek', s: 'L', x: 72, y: 56.5, a: 1.5, preset: true }];
    const h = harness(F); h.put(DR);
    h.run('faceOpenSave()'); h.run("faceSetStatus('planned')");
    eq(h.el('faceSaveGo').textContent, 'إضافة إلى الخطة', 'status: the save button says what it will do');
    await h.run('_faceSave_inner()'); await new Promise(r => setTimeout(r, 5));
    ok(h.st.inserts.length === 2 && h.st.inserts.every(i => i.payload.status === 'planned' && h.C.pointsOk(i.payload.face_points)), 'planned: saved as planned sessions carrying their points');
    ok(!h.st.updates.some(u => u.v && u.v.last_visit) && !(h.st.mats || []).length && h.st.toasts.some(t => /^✅ أُضيفت إلى الخطة: /.test(t)), 'planned: not a visit, consumes no materials, and says so');
    h.put(DR); h.run('faceOpenSave()');
    eq(h.run('FACE.status'), 'completed', 'status: every opening starts as completed');
    const h2 = harness(F); h2.put(DR); h2.run('faceOpenSave()'); await h2.run('_faceSave_inner()'); await new Promise(r => setTimeout(r, 5));
    eq((h2.st.mats || []).map(m => [m.k, m.m, m.ids, m.scale]), [['face-botox', 1, ['S1'], { unit: 'u', total: 12 }], ['face-filler', 1, ['S2'], { unit: 'ml', total: 1.5 }]],
      'completed: each product asks for its materials, tied to its session, with the session total for scaling');
    ok(h2.st.updates.some(u => u.v && u.v.last_visit === '2026-12-09'), 'completed: counts as the last visit');
    const h3 = harness(F, { failAt: 1 }); h3.put(DR); h3.run('faceOpenSave()'); await h3.run('_faceSave_inner()'); await new Promise(r => setTimeout(r, 5));
    ok(!(h3.st.mats || []).length, 'completed: nothing saved ⇒ no materials asked');
  }
  {
    /* repeat */
    const SS = [
      { id: 'S9', treatment_key: 'face-botox', type: 'بوتوكس', date: '2026-08-01', status: 'completed', face_points: [{ z: 'forehead', s: 'M', x: 50, y: 20, a: 12, u: 'u' }, { z: 'free', s: 'R', x: 11, y: 12, a: 3, u: 'u' }] },
      { id: 'S8', treatment_key: 'face-old', type: 'قديم', date: '2026-08-01', status: 'completed', face_points: [{ z: 'chin', s: 'M', x: 50, y: 80.5, a: 4, u: 'u' }] },
      { id: 'S7', treatment_key: 'face-filler', type: 'فيلر', date: '2026-03-01', status: 'completed', face_points: [{ z: 'cheek', s: 'L', x: 72, y: 56.5, a: 1, u: 'ml' }] },
      { id: 'S6', treatment_key: 'face-filler', type: 'فيلر', date: '2026-11-01', status: 'planned', face_points: [{ z: 'cheek', s: 'L', x: 72, y: 56.5, a: 2, u: 'ml' }] },
      { id: 'T1', treatment_key: 'crown', type: 'تاج', date: '2026-12-01', status: 'completed', tooth_num: 11 }
    ];
    const h = harness(F, { sessions: SS });
    eq(h.run('faceLastIds()'), ['S9', 'S8'], 'repeat: «the last session» is every face session of the latest COMPLETED date');
    await h.run('faceRepeatLast()');
    eq(h.run('FACE.pts.map(function (p) { return [p.k, p.z, p.s, p.x, p.y, p.a, p.preset]; })'), [['face-botox', 'forehead', 'M', 50, 20, 12, true], ['face-botox', 'free', 'R', 11, 12, 3, false]],
      'repeat: the points return as a draft of their product — a product no longer offered is left out');
    ok(h.st.inserts.length === 0 && h.st.toasts.some(t => /^🔁 نُسخت 2 نقطة — وتُرك 1 علاج لم يعد معروضاً$/.test(t)), 'repeat: nothing is saved by repeating, and the skipped product is said');
    await h.run("faceRepeat(['S9'])");
    ok((h.st.confirms || []).length === 1 && /بوتوكس/.test(h.st.confirms[0].message) && h.run('FACE.pts.length') === 2, 'repeat: points already in the draft for that product are replaced only after asking — never doubled');
    const hN = harness(F, { sessions: SS, confirmNo: true }); hN.put([{ id: 'a', k: 'face-botox', z: 'chin', s: 'M', x: 50, y: 80.5, a: 7, preset: true }]);
    await hN.run("faceRepeat(['S9'])");
    eq(hN.run('FACE.pts.map(function (p) { return p.a; })'), [7], 'repeat: declining keeps the draft as it was');
    const hR = harness(F, { sessions: SS, readOnly: true }); await hR.run('faceRepeatLast()');
    eq(hR.run('FACE.pts.length'), 0, 'repeat: nothing in read-only mode');
    const hO = harness(F, { sessions: SS, enabled: false }); await hO.run('faceRepeatLast()');
    eq(hO.run('FACE.pts.length'), 0, 'repeat: nothing while the feature is off');
    const hP = harness(F, { sessions: [SS[3]] });
    eq(hP.run('faceLastIds()'), ['S6'], 'repeat: with no completed session, the planned one is the source');
    /* print */
    const html = h.run("facePrintHtml(sessions[0])");
    ok(/بوتوكس/.test(html) && /الجبهة/.test(html) && />15</.test(html) && /المنطقة/.test(html) && /direction:rtl/.test(html) && !/\(مخطّط\)/.test(html), 'print: product, zones and the total, right-to-left');
    const hx = harness(F, { sessions: [Object.assign({}, SS[3], { notes: '<img src=x onerror=1>' })], en: true });
    const hp = hx.run("facePrintHtml(sessions[0])");
    ok(/&lt;img src=x/.test(hp) && !/<img/.test(hp) && /direction:ltr/.test(hp) && />Area</.test(hp) && />Total</.test(hp) && /Cheek/.test(hp) && /\(مخطّط\)/.test(hp) && /fill:none/.test(hp),
      'print: notes are escaped; in English the sheet is translated at once (printing is synchronous); a planned session is marked and its points hollow');
    hx.run("facePrint('S6')");
    ok(hx.st.printed === 1 && hx.st.bodyCls === 'printing' && /<svg/.test(hx.el('printRoot').innerHTML), 'print: straight to the page print target');
  }
  {
    /* wiring */
    const PP = F['patient-profile.html'], TR = F['treatments.html'], ST = F['settings.html'], CN = F['tx-consent.js'], PC = F['pp-clinical.js'], FJS = F['pp-face.js'];
    ok(/id="faceRepeatBtn" data-sub-write onclick="faceRepeatLast\(\)" style="display:none;"/.test(PP) && /data-face-status="completed" aria-pressed="true" onclick="faceSetStatus\('completed'\)"/.test(PP) && /data-face-status="planned" aria-pressed="false" onclick="faceSetStatus\('planned'\)"/.test(PP),
      'page: «repeat» is a recording control (hidden in read-only); the status pair starts on completed');
    ok(/canRep \? '<button type="button" class="sy-act" data-sub-write data-face-rep="/.test(FJS) && /var canRep = FACE\.on && faceWritable\(\);/.test(FJS), 'history: «repeat» only where a draft can be opened');
    {
      const a = PP.indexOf('async function maybePromptMaterialDeduction('), b = PP.indexOf('// 4) اعرض مودال التأكيد', a);
      const body = PP.slice(a, b) + '\n  return _matDeductList;\n}';
      const mk = (scale) => {
        const c = { Number, Math, Array, Object, String, window: { SyFaceCore: C, sb: { from: t => { const q = { select: () => q, eq: () => q, in: () => q,
          then: r => r(t === 'treatment_materials' ? { data: [{ item_id: 'i1', qty_per_use: 1 }, { item_id: 'i2', qty_per_use: 2 }, { item_id: 'i3', qty_per_use: 0.5 }], error: null }
            : { data: [{ id: 'i1', name: 'توكسين', unit: 'وحدة', quantity: 500 }, { id: 'i2', name: 'إبرة', unit: 'قطعة', quantity: 90 }, { id: 'i3', name: 'فيلر', unit: 'مل', quantity: 9 }], error: null }) }; return q; } } },
          currentUser: { id: 'U1' }, getTreatment: () => ({ dbId: 't1' }), _matDeductList: [] };
        return vm.runInNewContext('(' + body.replace('async function maybePromptMaterialDeduction', 'async function') + ')', c)('face-botox', 'بوتوكس', 1, ['S1'], scale);
      };
      const withS = await mk({ unit: 'u', total: 44 }), noS = await mk(undefined);
      eq(withS.map(m => [m.qty, m.contribs[0].qty]), [[44, 44], [2, 2], [0.5, 0.5]], 'materials: an item counted in the injection unit is suggested per unit × the session total; the rest stay per session');
      eq(noS.map(m => m.qty), [1, 2, 0.5], 'materials: every other caller is untouched');
    }
    ok(/\.concat\(\(typeof FACE_TREATMENTS !== 'undefined' && Array\.isArray\(FACE_TREATMENTS\)\) \? FACE_TREATMENTS : \[\]\)\.find\(/.test(PP)
      && /maybePromptMaterialDeduction\(_mdTr\.id, sess\.type, 1, \[sess\.id\], \(window\.SyFaceCore && window\.SyFaceCore\.isFaceSession\(sess\)\) \? \{ unit: sess\.face_points\[0\]\.u, total: window\.SyFaceCore\.total\(sess\.face_points\) \} : null\);/.test(PP),
      'plan: completing a planned face session asks for its materials the same way');
    /* consent + aftercare libraries */
    {
      const w = {}; const d = { getElementById: () => null, addEventListener() {} };
      new Function('window', 'document', CN)(w, d);
      const L = w.SyConsentTx;
      const tb = L.libFor({ treatment_key: 'face-botox', category: 'facial' }), tf = L.libFor({ treatment_key: 'face-filler', category: 'facial' }), tm = L.libFor({ treatment_key: 'custom_1', category: 'facial' }), tc = L.libFor({ treatment_key: 'crown', category: 'prosthodontics' });
      ok(/البوتوكس/.test(tb.title) && /الفيلر/.test(tf.title) && /الحقن التجميلي في الوجه/.test(tm.title) && /التيجان/.test(tc.title) && [tb, tf, tm].every(x => x.body.endsWith(L.TAIL)),
        'consent: botulinum toxin and filler have their own text, any other face treatment the general injection text — dental texts as before');
      ok(/ثلاثة إلى أربعة أشهر/.test(tb.body) && /حاملاً أو مرضعاً/.test(tb.body) && /الوهن العضلي/.test(tb.body) && /هبوطٌ مؤقّت في الجفن/.test(tb.body)
        && /انسدادُ وعاءٍ دموي/.test(tf.body) && /اضطرابٌ في الرؤية/.test(tf.body) && /شحوبٌ أو تغيّرٌ في لون الجلد/.test(tf.body) && /مميّعات الدم/.test(tf.body),
        'consent: the risks a patient must be told are in the text (temporary effect, eyelid droop, who must not be injected; vessel occlusion and its warning signs)');
      const a = PC.indexOf('var POST_OP_LIBRARY = ['), b = PC.indexOf('\n];', a), LIB = new Function(PC.slice(a, b + 3) + ';return POST_OP_LIBRARY;')();
      const l23 = LIB.filter(x => x.id === 'lib23')[0], l24 = LIB.filter(x => x.id === 'lib24')[0];
      ok(LIB.length === 24 && new Set(LIB.map(x => x.id)).size === 24 && l23 && l24 && l23.treatment_key === 'face-botox' && l24.treatment_key === 'face-filler' && LIB[22] === l23 && LIB[23] === l24, 'aftercare: two templates appended at the end — ids never reused');
      ok(/لا تفرك مواضع الحقن/.test(l23.body) && /بعد نحو أسبوعين/.test(l23.body) && /صعوبة في البلع أو الكلام أو التنفّس/.test(l23.body) && /شحوب أو لون أبيض أو أزرق/.test(l24.body) && /اضطراب في الرؤية/.test(l24.body) && /كمّادات باردة/.test(l24.body)
        && !/\d\s*(ملغ|مغ|mg)/.test(l23.body + l24.body), 'aftercare: what to avoid, what is normal, and when to come at once — no drug names or doses');
    }
    /* treatments: the reminder field */
    ok(/window\.__m244T = !!\(data && data\.length && Object\.prototype\.hasOwnProperty\.call\(data\[0\], 'recall_months'\)\);/.test(TR) && /<div class="form-group" id="faceRecallWrap" style="display:none;">/.test(TR)
      && /if \(rw\) rw\.style\.display = window\.__m244T \? '' : 'none';/.test(TR), 'treatments: the reminder field stays hidden until the column exists');
    ok(/if \(!isFinite\(_rcN\) \|\| Math\.round\(_rcN\) !== _rcN \|\| _rcN < 1 \|\| _rcN > 36\) \{ showToast\(/.test(TR) && /if \(window\.__m244T\) updatePayload\.recall_months = faceRecall;/.test(TR) && /if \(window\.__m244T\) insertPayload\.recall_months = faceRecall;/.test(TR)
      && /var faceRecall = null;\s*if \(faceOn && window\.__m244T\) \{/.test(TR), 'treatments: a whole number 1..36 or empty; a treatment that is not a face treatment saves no reminder');
    ok(/if \(res\.error && \/recall_months\/i\.test\(res\.error\.message \|\| ''\)\) \{\s*rows\.forEach\(function\(r\)\{ delete r\.recall_months; \}\);/.test(TR) && /if \(ins\.error && \/recall_months\/i\.test\(ins\.error\.message \|\| ''\)\) \{\s*rows\.forEach\(function \(r\) \{ delete r\.recall_months; \}\);/.test(ST),
      'seeding: before the migration the reminder alone is dropped and the treatments are still added (both seeding paths)');
  }
}

const FILES = ['face-core.js', 'pp-face.js', 'pp-core.js', 'patient-profile.html', 'treatments.html', 'settings.html', 'rpt-treat.js', 'i18n-en.js', 'scripts/cache-bust.sh', 'scripts/db-bootstrap.py', 'migrations/243_facial_injection_map.sql', 'tx-consent.js', 'pp-clinical.js', 'migrations/244_facial_recall_months.sql'];
const base = {}; FILES.forEach(f => { base[f] = read(f); });
const rep = (f, a, b) => F => Object.assign({}, F, { [f]: F[f].split(a).join(b) });
const MUTANTS = [
  ['side flipped', rep('face-core.js', "(x < 50 ? 'R' : 'L')", "(x < 50 ? 'L' : 'R')")],
  ['left not mirrored', rep('face-core.js', "out.push({ z: z.k, s: 'L', x: r2(100 - z.x), y: z.y });", "out.push({ z: z.k, s: 'L', x: z.x, y: z.y });")],
  ['zero amount accepted', rep('face-core.js', 'if (!(p.a > 0) || p.a > MAX_AMOUNT) return false;', 'if (p.a < 0 || p.a > MAX_AMOUNT) return false;')],
  ['mixed units accepted', rep('face-core.js', 'if (unit === null) unit = p.u; else if (p.u !== unit) return false;', 'unit = p.u;')],
  ['extra keys accepted', rep('face-core.js', 'if (keys.length !== 6) return false;', '')],
  ['point limit raised', rep('face-core.js', 'var MAX_POINTS = 120;', 'var MAX_POINTS = 500;')],
  ['negative amount kept', rep('face-core.js', 'var v = num(a); if (!(v > 0)) return 0;', 'var v = num(a);')],
  ['no per-point cap', rep('face-core.js', 'return v > U.max ? U.max : v;', 'return v;')],
  ['total drifts', rep('face-core.js', "(pts || []).forEach(function (p) { t += num(p && p.a); });\n    return r2(t);", "(pts || []).forEach(function (p) { t += num(p && p.a); });\n    return t;")],
  ['zones unsorted', rep('face-core.js', 'return order.map(function (k) { return map[k]; }).sort(function (a, b) { return rank(a) - rank(b); });', 'return order.map(function (k) { return map[k]; });')],
  ['description without the total', rep('face-core.js', " + ' — الإجمالي ' + fmtAmount(total(pts)) + ' ' + U.ar;", ';')],
  ['fixed price multiplied', rep('face-core.js', "var c = (tr && tr.face_per_unit === true) ? p * num(totalAmount) : p;", 'var c = p * num(totalAmount);')],
  ['SYP with decimals', rep('face-core.js', "return (currency === 'USD') ? r2(c) : Math.round(c);", 'return r2(c);')],
  ['category taken for the tag', rep('face-core.js', 'function isFaceTreatment(t) { return !!unitOf(t); }', "function isFaceTreatment(t) { return !!unitOf(t) || (!!t && t.category === 'facial'); }")],
  ['templates duplicated by name', rep('face-core.js', 'if (haveKey[t.treatment_key] || haveName[t.name]) return;', 'if (haveKey[t.treatment_key]) return;')],
  ['template on a tooth target', rep('face-core.js', "needs_lab: false, target_part: 'mouth', category: 'facial',", "needs_lab: false, target_part: 'crown', category: 'facial',")],
  ['session saved on a tooth', rep('pp-face.js', "tooth_num: null, surface: null, status: status,", "tooth_num: '11', surface: null, status: status,")],
  ['cost from the wrong product', rep('pp-face.js', 'cost: p.cost, date: date, notes: notes || null,', 'cost: plan[0].cost, date: date, notes: notes || null,')],
  ['clinic currency instead of the row\'s', rep('pp-face.js', 'provider_id: provId, treatment_key: p.t.id, currency: p.currency,', "provider_id: provId, treatment_key: p.t.id, currency: 'SYP',")],
  ['points of every product on each session', rep('pp-face.js', 'var pts = faceCorePts(facePtsOf(t.id), t.face_unit);\n    if (pts.length) rows.push', 'var pts = faceCorePts(FACE.pts, t.face_unit);\n    if (pts.length) rows.push')],
  ['write before validating all', rep('pp-face.js', "if (!isFinite(cost) || cost < 0) { showToast('⚠️ تكلفة «' + t.name + '» غير صحيحة'); inp.focus(); return; }", '')],
  ['future date allowed', rep('pp-face.js', "  if (date > toDay()) { showToast(status === 'planned'", "  if (false) { showToast(status === 'planned'")],
  ['saved product stays in the draft', rep('pp-face.js', 'FACE.pts = FACE.pts.filter(function (q) { return q.k !== p.t.id; });', '')],
  ['window closes on total failure', rep('pp-face.js', "if (!made.length) { showToast('⚠️ لم تُحفظ الجلسة — ' + failMsg); return; }", "if (!made.length) { showToast('⚠️ لم تُحفظ الجلسة — ' + failMsg); FACE.saving = null; closeModal('faceSaveModal'); return; }")],
  ['thrown write escapes', rep('pp-face.js', "catch (eIns) { res = { error: { message: (eIns && eIns.message) || 'تعذّر الاتصال' }, data: null }; }", 'catch (eIns) { throw eIns; }')],
  ['re-allocation per product', rep('pp-face.js', "    FACE.pts = FACE.pts.filter(function (q) { return q.k !== p.t.id; });\n  }", "    FACE.pts = FACE.pts.filter(function (q) { return q.k !== p.t.id; });\n    await reallocatePatientFunds();\n  }")],
  ['read-only can open the save window', rep('pp-face.js', "function faceOpenSave() {\n  if (window.SyDentSub && window.SyDentSub.blockReadOnly()) return;", 'function faceOpenSave() {')],
  ['read-only can save', rep('pp-face.js', "async function _faceSave_inner() {\n  if (window.SyDentSub && window.SyDentSub.blockReadOnly()) return;", 'async function _faceSave_inner() {')],
  ['inactive doctor can save', rep('pp-face.js', "showToast('🔒 حسابك غير نشط — لا يمكن تسجيل جلسات جديدة'); return;", "showToast('🔒 حسابك غير نشط — لا يمكن تسجيل جلسات جديدة');")],
  ['typed cost overwritten', rep('pp-face.js', "if (force || !r.touched) inp.value = String(faceSuggest(r, provId, cur));", 'inp.value = String(faceSuggest(r, provId, cur));')],
  ['doctor price ignored', rep('pp-face.js', 'return faceC().suggestCost(t, getPriceForDoctor(t, providerId), row.total, currency);', 'return faceC().suggestCost(t, t.price, row.total, currency);')],
  ['inactive product offered', rep('pp-face.js', ".filter(function (t) { return t.is_active !== false; });\n}\nfunction faceSessions", ";\n}\nfunction faceSessions")],
  ['tab shown with the feature off', rep('pp-face.js', 'function faceHasUi() { return FACE.on || faceSessions().length > 0; }', 'function faceHasUi() { return true; }')],
  ['old sessions hidden when turned off', rep('pp-face.js', 'function faceHasUi() { return FACE.on || faceSessions().length > 0; }', 'function faceHasUi() { return FACE.on; }')],
  ['view keeps presets', rep('pp-face.js', "var C = faceC(), viewing = !!FACE.view, canEdit = !viewing && faceWritable() && !!faceActiveTx();", "var C = faceC(), viewing = !!FACE.view, canEdit = faceWritable() && !!faceActiveTx();")],
  ['session type unescaped', rep('pp-face.js', "data-i18n-skip>' + faceEsc(s.type || '—') + '</span>'", "data-i18n-skip>' + (s.type || '—') + '</span>'")],
  ['orphan draft points kept', rep('pp-face.js', "FACE.pts = FACE.pts.filter(function (p) { return prods.some(function (t) { return t.id === p.k; }); });", '')],
  ['drawing follows the page direction', rep('pp-face.js', ' style="direction:ltr;">', '>')],
  ['face treatments in the tooth pickers', rep('pp-core.js', 'TREATMENTS = _allTx.filter(function(t){ return !_ppIsFaceTx(t); });', 'TREATMENTS = _allTx;')],
  ['warm cache unfiltered', rep('pp-core.js', '}).filter(function(t){ return !_ppIsFaceTx(t); });', '});')],
  ['stored face key not resolved', rep('pp-core.js', 'for (var f=0; f<FACE_TREATMENTS.length; f++) if (FACE_TREATMENTS[f].id === id) return FACE_TREATMENTS[f];', '')],
  ['tab visible by default', rep('patient-profile.html', '<button class="tab" id="tabBtnFace" onclick="switchTab(\'face\',this); faceOpenTab();" style="display:none;"', '<button class="tab" id="tabBtnFace" onclick="switchTab(\'face\',this); faceOpenTab();"')],
  ['save button shown in read-only mode', rep('patient-profile.html', 'id="faceSaveBtn" data-sub-write data-doctor-inactive-block', 'id="faceSaveBtn" data-doctor-inactive-block')],
  ['no refresh for a patient without sessions', rep('patient-profile.html', "    if (typeof faceRefresh === 'function') faceRefresh();   /* M243: مريضٌ بلا جلسات", "    /* M243: مريضٌ بلا جلسات")],
  ['face tile shown before the migration', rep('treatments.html', 'function faceUiOn() { return !!window.__m243T && (window.__faceOn === true || window.__faceAny === true); }', 'function faceUiOn() { return window.__faceOn === true || window.__faceAny === true; }')],
  ['face tile saved as its own target', rep('treatments.html', "if (ui === 'face') return { target_part: 'mouth', denture_svc: null };", '')],
  ['category without the tile', rep('treatments.html', "else if (category === 'facial') { showToast('⚠️ تصنيف «تجميل الوجه» يُطبَّق على «الوجه» فقط — اختر بلاطة «الوجه» أو تصنيفاً آخر'); return; }", '')],
  ['unit saved on a dental treatment', rep('treatments.html', "var faceUnit = faceOn ? (((document.getElementById('tFaceUnit') || {}).value === 'ml') ? 'ml' : 'u') : null;", "var faceUnit = (((document.getElementById('tFaceUnit') || {}).value === 'ml') ? 'ml' : 'u');")],
  ['templates restored with the feature off', rep('treatments.html', "(window.__m243T && window.__faceOn === true && window.SyFaceCore)", "(window.__m243T && window.SyFaceCore)")],
  ['settings section shown before the migration', rep('settings.html', '<div class="section" id="facialSection" style="display:none;">', '<div class="section" id="facialSection">')],
  ['templates added when turning off', rep('settings.html', 'if (val && window.SyFaceCore) {', 'if (window.SyFaceCore) {')],
  ['switch not restored on failure', rep('settings.html', "      box.checked = !val;\n      return;", '      return;')],
  ['validator open to anon', rep('migrations/243_facial_injection_map.sql', 'REVOKE ALL ON FUNCTION public.face_points_ok(jsonb) FROM anon;', '')],
  ['points allowed on a tooth session', rep('migrations/243_facial_injection_map.sql', 'tooth_num IS NULL AND surface IS NULL AND quadrant IS NULL AND arch IS NULL', 'surface IS NULL AND quadrant IS NULL AND arch IS NULL')],
  ['database limit differs from the client', rep('migrations/243_facial_injection_map.sql', 'IF n < 1 OR n > 120 THEN RETURN false; END IF;', 'IF n < 1 OR n > 200 THEN RETURN false; END IF;')],
  ['switch on by default', rep('migrations/243_facial_injection_map.sql', 'ADD COLUMN IF NOT EXISTS facial_enabled boolean NOT NULL DEFAULT false;', 'ADD COLUMN IF NOT EXISTS facial_enabled boolean NOT NULL DEFAULT true;')],
  ['inventory unit matches anything', rep('face-core.js', "return !!t && (UNIT_WORDS[unit] || []).indexOf(t) > -1;", "return !!t;")],
  ['month end overflows', rep('face-core.js', "if (d > last) d = last;", "")],
  ['reminder counted from the first session', rep('face-core.js', "if (!last[k] || d > last[k].date) last[k]", "if (!last[k] || d < last[k].date) last[k]")],
  ['reminder ignores a planned session', rep('face-core.js', "if (!(n >= 1) || planned[k]) return;", "if (!(n >= 1)) return;")],
  ['reminder a day late', rep('face-core.js', "if (!due || due > todayYmd) return;", "if (!due || due >= todayYmd) return;")],
  ['planned saved as completed', rep('pp-face.js', "var status = (FACE.status === 'planned') ? 'planned' : 'completed';", "var status = 'completed';")],
  ['status sticks between openings', rep('pp-face.js', "  faceSetStatus('completed');   /* كلُّ فتحٍ يبدأ منجزاً */\n", "")],
  ['planned counts as a visit', rep('pp-face.js', "if (status === 'completed' && (!patient.last_visit || date > patient.last_visit)) upd.last_visit = date;", "if (!patient.last_visit || date > patient.last_visit) upd.last_visit = date;")],
  ['planned consumes materials', rep('pp-face.js', "  if (status === 'completed') {\n    faceMatRun(", "  {\n    faceMatRun(")],
  ['materials without the session total', rep('pp-face.js', "[q.sid], { unit: q.unit, total: q.total });", "[q.sid]);")],
  ['materials scaled for every unit', rep('patient-profile.html', "if (_matScale && window.SyFaceCore.unitMatches(it.unit, _matScale.unit)) per =", "if (_matScale) per =")],
  ['completion forgets face treatments', rep('patient-profile.html', ".concat((typeof FACE_TREATMENTS !== 'undefined' && Array.isArray(FACE_TREATMENTS)) ? FACE_TREATMENTS : [])", "")],
  ['repeat doubles the draft', rep('pp-face.js', "    FACE.pts = FACE.pts.filter(function (q) { return q.k !== x.t.id; });\n    x.pts.forEach(", "    x.pts.forEach(")],
  ['repeat brings back a withdrawn product', rep('pp-face.js', "if (!t || t.is_active === false) { skipped++; return; }", "if (!t) { skipped++; return; }")],
  ['repeat in read-only', rep('pp-face.js', "  if (!faceWritable() || !FACE.on) return;\n  var C = faceC(), src =", "  var C = faceC(), src =")],
  ['repeat takes the planned over the done', rep('pp-face.js', "var pool = done.length ? done : list, d = '';", "var pool = list, d = '';")],
  ['print notes unescaped', rep('pp-face.js', "faceEsc(s.notes).replace(/\\n/g, '<br>')", "String(s.notes)")],
  ['print waits for the page translator', rep('pp-face.js', "' + T('المنطقة') + '</th>'", "المنطقة</th>'")],
  ['filler falls to the dental text', rep('tx-consent.js', "'face-botox': 'botox', 'face-filler': 'filler' };", "'face-botox': 'botox' };")],
  ['face category without a text', rep('tx-consent.js', "cosmetic: 'general', facial: 'injectables' };", "cosmetic: 'general' };")],
  ['aftercare id reused', rep('pp-clinical.js', '"id": "lib24"', '"id": "lib10"')],
  ['reminder accepts any number', rep('treatments.html', "|| _rcN < 1 || _rcN > 36) { showToast(", "|| _rcN < 0) { showToast(")],
  ['reminder field shown before the column', rep('treatments.html', "if (rw) rw.style.display = window.__m244T ? '' : 'none';", "if (rw) rw.style.display = '';")],
  ['seed fails before the migration', rep('settings.html', "if (ins.error && /recall_months/i.test(ins.error.message || '')) {", "if (false) {")],
  ['reminder range differs in the database', rep('migrations/244_facial_recall_months.sql', "recall_months <= 36));", "recall_months <= 120));")],
  ['category missing from the reports', rep('rpt-treat.js', "'pediatric','facial','other'];", "'pediatric','other'];")]
];
(async () => {
  await suite(base);
  const bp = pass, bf = fail;
  if (process.argv.includes('--self-test')) {
    let bit = 0;
    for (const [name, mut] of MUTANTS) {
      const F2 = mut(base);
      if (JSON.stringify(F2) === JSON.stringify(base)) { console.log('MUTANT DID NOT APPLY:', name); continue; }
      pass = 0; fail = 0;
      const log = console.log; console.log = () => {};
      try { await suite(F2); } catch (e) { fail++; }
      console.log = log;
      if (fail > 0) bit++; else console.log('MUTANT SURVIVED:', name);
    }
    pass = bp; fail = bf;
    const all = bit === MUTANTS.length;
    console.log((fail === 0 && all ? '✅' : '❌') + ' prove-face: ' + pass + '/' + (pass + fail) + ' · mutants ' + bit + '/' + MUTANTS.length);
    process.exit(fail === 0 && all ? 0 : 1);
  }
  console.log((fail === 0 ? '✅' : '❌') + ' prove-face: ' + pass + '/' + (pass + fail));
  process.exit(fail === 0 ? 0 : 1);
})();
