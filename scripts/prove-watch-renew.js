/* v589 — مثبتُ «مراجعة اليوم» 🔁 على بانر المراقبة (pp-dental.js) — مستقل، على الدوال الحيّة بسياق vm.
   (١) _snapWatchMonths: يقرّب لأقرب خيار 3/6/12 والافتراضي 3;
   (٢) _prevWatchMonths: يختار من السجل (M76) الكتابةَ التي ضبطت الموعد الحالي ويستنتج مدّتها، ويفشل بأمان إلى 3;
   (٣) renderWatchBanner: 🔁 على الشرائح المستحقّة فقط (لا «تحت المراقبة») مع stopPropagation فلا يصل النقر لـendToothWatch (#29) · الوسيط أرقام فقط;
   (٤) renewToothWatch: بوابةُ القراءة/المسودة/التاريخ/الفحص/الدفعة قبل أي await · إلغاءُ الحوار = صفر كتابة ·
       التأكيد ⇒ UPDATE review_at فقط، مقيّد بـstatus='condition' لكل سطح مراقب (لا حالة سريرية COND) · الذاكرة المحلية تُزامَن · إعادةُ الرسم;
   (٥) القراءة: 🔁 مخفية بوضع القراءة ضمن سطر الإخفاء الحرفي (check-mirrors).
   --self-test: 9 طفرات لا بدّ أن تحمّر. */
'use strict';
const fs = require('fs'), vm = require('vm'), path = require('path');
const ROOT = path.join(__dirname, '..');
const read = f => fs.readFileSync(path.join(ROOT, f), 'utf8');
let pass = 0, fail = 0;
const ok = (c, m) => { if (c) pass++; else { fail++; console.log('FAIL', m); } };

function slice(src, fnName) {
  let i = src.indexOf('async function ' + fnName + '(');
  if (i < 0) i = src.indexOf('function ' + fnName + '(');
  if (i < 0) throw new Error('missing ' + fnName);
  let depth = 0, j = src.indexOf('{', i);
  for (let k = j; k < src.length; k++) {
    if (src[k] === '{') depth++;
    else if (src[k] === '}') { depth--; if (!depth) return src.slice(i, k + 1); }
  }
  throw new Error('unbalanced ' + fnName);
}
const FN = ['renderWatchBanner', '_snapWatchMonths', '_prevWatchMonths', 'renewToothWatch', 'endToothWatch', '_endWatchUpdate', 'watchRowsOf', 'watchWho'];

function load(src, opt) {
  opt = opt || {};
  const writes = [], hist = opt.hist || [];
  const q = (table) => {
    const st = { table, f: {}, payload: null, op: null };
    const b = {
      select() { return b; }, eq(k, v) { st.f[k] = v; return b; }, in(k, v) { st.f[k] = v; return b; },
      neq() { return b; }, not() { return b; }, order() { return b; }, limit() { return b; },
      update(p) { st.op = 'update'; st.payload = p; return b; },
      then(res) {
        if (table === 'teeth_status_history') return res({ data: hist, error: null });
        writes.push({ f: Object.assign({}, st.f), payload: st.payload });
        return res({ error: opt.writeErr || null });
      }
    };
    return b;
  };
  const win = { sb: { from: q }, SyDentSub: { blockReadOnly: () => !!opt.readOnly }, __draftMode: !!opt.draft, __historyMode: !!opt.history,
    __examMode: false, __batchMode: false, _renewWatchInFlight: false, _endWatchInFlight: false };
  const el = { style: {}, innerHTML: '' };
  const ctx = {
    window: win, document: { getElementById: id => (id === 'watchDueBanner' ? el : null) }, console: { error() {}, warn() {} },
    Number, parseInt, String, Date, Array, Object, Promise, Math, RegExp, JSON, Infinity,
    teethMap: opt.teethMap || {}, currentUser: { id: 'doc' }, patientId: 'pat', COND_SURFACE: 'COND',
    isSupTooth: () => false, toothRef: n => n, supPlace: n => n,   /* ج1: السنُّ الزائد خارج هذا المثبت (اسمُه بـprove-supernumerary) */
    isConditionKey: k => String(k || '').indexOf('cond-') === 0, isExtracted: n => /^(extracted)$/.test(((opt.teethMap || {})[n] || {}).WHOLE || ''), isBridgeKey: k => k === 'bridge', archOf: () => [38, 37, 36, 35, 34, 33, 32, 31, 41, 42, 43, 44, 45, 46, 47, 48], isStatusConstraintError: () => false,
    getTreatment: k => ({ name: 'مراقبة ' + k }), escapeHtml: s => String(s), fmtDNum: d => String(d),
    toDay: () => opt.today || '2026-10-08', ppYmdLocal: d => d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'),
    showToast: m => { win.__toast = m; }, renderTeeth: () => { win.__rendered = (win.__rendered || 0) + 1; }, renderStats: () => {},
    SyDialog: { confirm: o => { win.__dialog = o; return Promise.resolve(opt.answer !== false); } }
  };
  vm.createContext(ctx);
  vm.runInContext(FN.map(f => slice(src, f)).join('\n') + '\nvar WATCH_MONTH_OPTS = [3, 6, 12];', ctx);
  return { ctx, win, el, writes };
}
const TM = () => ({
  '25': { __status: { O: 'condition', M: 'condition', COND: 'condition' }, __review: { O: '2026-09-01', M: '2026-09-01' }, O: 'watch', M: 'watch', COND: 'cond-caries' },
  '36': { __status: { O: 'condition' }, __review: { O: '2027-01-01' }, O: 'watch' }
});

async function suite(src) {
  /* (١) */
  let L = load(src);
  const snap = L.ctx._snapWatchMonths;
  ok(snap(2.9) === 3 && snap(5.2) === 6 && snap(9.5) === 12 && snap(0) === 3 && snap(NaN) === 3 && snap(40) === 12, 'snap: nearest of 3/6/12, default 3');
  /* (٢) */
  L = load(src, { teethMap: TM(), hist: [
    { surface: 'O', review_at: '2026-12-01', changed_at: '2026-10-01T10:00:00Z' },      /* أحدث لكن ليس الموعد الحالي */
    { surface: 'O', review_at: '2026-09-01', changed_at: '2026-03-02T10:00:00Z' } ] });  /* ضبط الموعد الحالي: ~6 أشهر */
  ok(await L.ctx._prevWatchMonths('25', ['O', 'M']) === 6, 'prev: the write that set the current review_at wins (6 months), not the newest row');
  L = load(src, { teethMap: TM(), hist: [{ surface: 'O', review_at: '2026-12-01', changed_at: '2026-01-05T10:00:00Z' }] });
  ok(await L.ctx._prevWatchMonths('25', ['O']) === 12, 'prev: no matching row → newest dated row (~11 months → سنة)');
  L = load(src, { teethMap: TM(), hist: [] });
  ok(await L.ctx._prevWatchMonths('25', ['O']) === 3, 'prev: empty history → default 3');
  /* (٣) */
  L = load(src, { teethMap: TM() });
  L.ctx.renderWatchBanner();
  const html = L.el.innerHTML;
  const dueBlock = html.split('🔎')[0], soonBlock = html.split('🔎')[1] || '';
  ok(/renewToothWatch\('25'\)/.test(dueBlock) && /wend-r/.test(dueBlock), 'banner: due tooth 25 carries 🔁 (renewToothWatch)');
  ok(!/renewToothWatch/.test(soonBlock) && /endToothWatch\('36'\)/.test(soonBlock), 'banner: upcoming tooth 36 has ✕ only, no 🔁');
  ok(/onclick="event\.stopPropagation\(\);renewToothWatch\('25'\)"/.test(dueBlock), 'banner: 🔁 stops propagation so the chip\'s endToothWatch never fires (#29)');
  ok((dueBlock.match(/renewToothWatch/g) || []).length === 1, 'banner: one 🔁 per tooth even with two watched surfaces');
  /* (٤) */
  L = load(src, { teethMap: TM(), hist: [] });
  await L.ctx.renewToothWatch('25');
  ok(L.writes.length === 2 && L.writes.every(w => w.f.status === 'condition' && w.f.tooth_num === '25' && JSON.stringify(Object.keys(w.payload)) === '["review_at"]'),
     'renew: one UPDATE per watched surface, review_at only, constrained to status=condition');
  ok(L.writes.map(w => w.f.surface).sort().join() === 'M,O', 'renew: COND (clinical condition) surface untouched');
  const d = new Date(); d.setMonth(d.getMonth() + 3);   /* نفس اشتقاق الكود الحيّ — لا تاريخ مثبّت (#671؛ عضّ بعد منتصف الليل) */
  const exp = L.ctx.ppYmdLocal(d);
  ok(L.writes.every(w => w.payload.review_at === exp) && L.ctx.teethMap['25'].__review.O === exp && L.ctx.teethMap['25'].__review.M === exp, 'renew: today + 3 months written and mirrored into teethMap.__review');
  ok(L.win.__rendered === 1 && /🔁/.test(L.win.__toast) && L.win._renewWatchInFlight === false, 'renew: re-rendered, toast, in-flight released');
  ok(/تجديد المراقبة/.test(L.win.__dialog.confirmText) && /3 أشهر/.test(L.win.__dialog.message), 'renew: dialog names the period');
  L = load(src, { teethMap: TM(), answer: false });
  await L.ctx.renewToothWatch('25');
  ok(L.writes.length === 0 && !L.win.__rendered, 'renew: cancel → no write, no re-render');
  for (const g of [['readOnly', true], ['draft', true], ['history', true]]) {
    const o = { teethMap: TM() }; o[g[0]] = g[1];
    L = load(src, o); await L.ctx.renewToothWatch('25');
    ok(L.writes.length === 0 && !L.win.__dialog, 'renew: gate ' + g[0] + ' blocks before any dialog/write');
  }
  L = load(src, { teethMap: TM(), writeErr: { message: 'boom' } });
  await L.ctx.renewToothWatch('25');
  ok(/تعذّر/.test(L.win.__toast) && L.win._renewWatchInFlight === false, 'renew: write error → toast, in-flight released');
  /* (٦) 22/12/2026: الجسرُ وحدةٌ — الدميةُ بالبانر، والإنهاءُ والتجديدُ على أسنانه كلها، وجسرٌ مجاور لا يُمسّ */
  const BR = () => { const u = (t, s, id) => ({ [s]: 'bridge', __status: { [s]: 'condition' }, __review: { [s]: '2026-09-01' }, __unit: { [s]: id } });
    const m = { '35': u(35, 'WHOLE', 'U1'), '36': u(36, 'PONTIC', 'U1'), '37': u(37, 'WHOLE', 'U1'), '45': u(45, 'WHOLE', 'U2') }; m['36'].WHOLE = 'extracted'; m['36'].__status.WHOLE = 'completed'; return m; };
  L = load(src, { teethMap: BR(), hist: [] }); L.ctx.renderWatchBanner();
  ok(["35", "36", "37", "45"].every(t => L.el.innerHTML.indexOf("endToothWatch('" + t + "')") > -1), 'bridge: every tooth of the unit (the pontic too) is on the banner');
  await L.ctx.endToothWatch('36');
  ok(L.writes.map(w => w.f.tooth_num + '/' + w.f.surface).sort().join() === '35/WHOLE,36/PONTIC,37/WHOLE' && L.writes.every(w => w.payload.status === 'existing_other' && w.f.status === 'condition') && L.ctx.teethMap['36'].__status.WHOLE === 'completed'
     && /الجسر 37-36-35/.test(L.win.__dialog.message) && L.ctx.teethMap['45'].__status.WHOLE === 'condition', 'bridge: ending the watch ends it on the whole unit only');
  L = load(src, { teethMap: BR(), hist: [] }); await L.ctx.renewToothWatch('37');
  ok(L.writes.map(w => w.f.tooth_num + '/' + w.f.surface).sort().join() === '35/WHOLE,36/PONTIC,37/WHOLE' && ['35/WHOLE', '36/PONTIC', '37/WHOLE'].every(k => { const [t, s] = k.split('/'); return L.ctx.teethMap[t].__review[s] === exp; }) && L.ctx.teethMap['45'].__review.WHOLE === '2026-09-01', 'bridge: renewing moves the whole unit');
  const body = slice(src, 'renewToothWatch');
  const gate = body.indexOf("window.__draftMode) { showToast('✏️ أغلق المسودة أولاً'); return; }");
  ok(gate > -1 && body.indexOf('await ') > gate && body.indexOf('.update(') > gate, 'renew: draft gate precedes the first await/write');
  /* (٥) */
  const css = read('patient-profile.css');
  ok(/html\[data-sub-level="read"\] :is\([^\n]*\[onclick\*="renewToothWatch\("\][^\n]*\)\{display:none !important;\}/.test(css), 'css: 🔁 hidden in read-only mode');
  ok(/#watchDueBanner \.wend-r\{/.test(css), 'css: .wend-r styled');
  const cm = read('scripts/check-mirrors.js');
  ok(/'ppFlagToggle', 'renewToothWatch'\]/.test(cm) && /'endToothWatch', 'renewToothWatch', 'openNewSessionEntry'/.test(cm), 'check-mirrors: renewToothWatch classified as write + draft-gated');
}

(async () => {
  const SRC = read('pp-dental.js');
  await suite(SRC);
  const base = { pass, fail };
  if (process.argv.includes('--self-test')) {
    const muts = [
      ['no stopPropagation', s => s.replace("onclick=\"event.stopPropagation();renewToothWatch(", "onclick=\"renewToothWatch(")],
      ['🔁 on upcoming too', s => s.replace("function(d){ return d.when ? fmtDNum(d.when) : 'بلا موعد'; });", "function(d){ return d.when ? fmtDNum(d.when) : 'بلا موعد'; }, true);")],
      ['status filter dropped', s => s.replace(".eq('tooth_num', wt).eq('surface', s).eq('status', 'condition');\n      if (r.error) {\n        console.error('renewToothWatch:'", ".eq('tooth_num', wt).eq('surface', s);\n      if (r.error) {\n        console.error('renewToothWatch:'")],
      ['cache not mirrored', s => s.replace("teethMap[wt].__review[s] = next;", "")],
      ['snap default 6', s => s.replace("if (!(m > 0)) return 3;", "if (!(m > 0)) return 6;")],
      ['gate after await', s => { const f = slice(s, 'renewToothWatch'), g = "  if (window.__draftMode) { showToast('✏️ أغلق المسودة أولاً'); return; }\n"; return s.replace(f, () => f.replace(g, () => '').replace('_prevWatchMonths(tn', () => '_prevWatchMonths(tn').replace('    var label = ', () => g + '    var label = ')); }],
      ['bridge ends on one tooth', s => s.replace("if (ids[m.__unit[s]] && isBridgeKey(m[s])", "if (false && isBridgeKey(m[s])")],
      ['neighbour bridge ends too', s => s.replace("if (ids[m.__unit[s]] && isBridgeKey(m[s])", "if (isBridgeKey(m[s])")],
      ['pontic hidden on the banner', s => s.replace(" && !isBridgeKey(teethMap[n].PONTIC)) return;", ") return;")]
    ];
    let bit = 0;
    for (const [name, m] of muts) {
      const ms = m(SRC);
      if (ms === SRC) { console.log('MUTATION NOT APPLIED:', name); continue; }
      const before = fail; const log = console.log; console.log = () => {};
      try { await suite(ms); } catch (e) { fail++; }
      console.log = log;
      if (fail > before) bit++; else log('MUTATION SURVIVED:', name);
    }
    fail = base.fail; pass = base.pass;
    if (bit !== muts.length) { console.log('prove-watch-renew: self-test ' + bit + '/' + muts.length + ' mutations bit'); process.exit(1); }
    console.log('prove-watch-renew: ' + pass + '/' + (pass + fail) + ' passed · ' + bit + '/' + muts.length + ' mutations bit' + (fail ? ' ✗' : ' ✓'));
  } else console.log('prove-watch-renew: ' + pass + '/' + (pass + fail) + ' passed' + (fail ? ' ✗' : ' ✓'));
  process.exit(fail ? 1 : 0);
})();
