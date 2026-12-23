/* v528 — مثبتُ ورقة طلب المخبر (lab-slip.js) — مستقل، على الملفات الحيّة.
   (١) الأسنان: FDI صالحة فقط · بلا تكرار · مرتّبة · الفاصلةُ العربية · مخططُ الدائم/اللبني والمختارة ·
       أسنانُ الدفعة المحفوظة (المريض+المخبر+العمل+لحظة الإنشاء) وحقلُ السن لغير الدفعة;
   (٢) المحتوى: ترويسةُ العيادة · الطبيب · الترخيص (يتبع إعداد الروشتة M115) · الهاتف · رقمُ الطلب · المريض والمخبر ·
       العمل · اللون · الإرسال · «مطلوب قبل» · التعليمات · الإعادة — **مهرَّبٌ كلُّه** و**بلا تكلفة ولا هاتف مريض**;
   (٣) الطباعة: الحقولُ ناقصة ⇒ رسالةٌ ولا طباعة · وإلا الجذرُ ثم الصنفُ ثم print() متزامناً (بلا await — iOS);
   (٤) الترويسة تُجلب مرةً مسبقاً; (٥) الربط بالسطحين + theme.css + cache-bust.
   --self-test: طفراتٌ لا بدّ أن تحمّر. */
'use strict';
const fs = require('fs'), vm = require('vm'), path = require('path');
const ROOT = path.join(__dirname, '..');
const read = f => fs.readFileSync(path.join(ROOT, f), 'utf8');
let pass = 0, fail = 0;
const ok = (c, m) => { if (c) pass++; else { fail++; console.log('FAIL', m); } };
function fnSrc(src, sig) { const i = src.indexOf(sig); if (i < 0) return ''; const j = src.indexOf('\n}\n', i); return src.slice(i, j + 2); }

async function suite(F) {
  const log = [];
  const fields = { labOrderWorkType: { value: 'crown', options: [{ text: 'تاج زيركون (معطل)' }], selectedIndex: 0 }, labOrderProvider: { value: 'd1', options: [{ text: 'د. مجد' }], selectedIndex: 0 },
    labOrderTooth: { value: '36' }, labOrderShade: { value: 'A2' }, labOrderDateSent: { value: '2026-09-29' }, labOrderDateDue: { value: '2026-10-04' }, labOrderNotes: { value: 'حواف كتف 1مم\n<script>x</script>' } };
  let root = null, bodyCls = [];
  const doc = { getElementById: id => (id === 'lslPrintRoot' ? root : fields[id] || null),
    createElement: () => ({ id: '', innerHTML: '' }), body: { appendChild(e) { root = e; log.push('root'); }, classList: { add(c) { bodyCls.push(c); log.push('class'); }, remove(c) { bodyCls = bodyCls.filter(x => x !== c); } } } };
  const win = { addEventListener() {}, removeEventListener() {}, print() { log.push('print:' + (root ? root.innerHTML.length : 0) + ':' + bodyCls.join()); } };
  let toast = '';
  const ctx = { window: win, document: doc, console: { warn() {} }, setTimeout() {}, showToast: m => { toast = m; }, String, Number, Date, Array, Object, parseInt, JSON, RegExp };
  vm.createContext(ctx); vm.runInContext(F['lab-slip.js'], ctx);
  const S = win.SyLabSlip;
  /* (١) */
  ok(JSON.stringify(S.parseTeeth('23، 22 24,22 19 90 10 0 55')) === '[22,23,24,55]', 'parseTeeth: valid FDI only, deduped, sorted, Arabic comma');
  const orders = [{ id: 'a', patient_id: 'p', lab_id: 'L', treatment_key: 'bridge', created_at: 'T1', tooth_num: 24 },
                  { id: 'b', patient_id: 'p', lab_id: 'L', treatment_key: 'bridge', created_at: 'T1', tooth_num: 22 },
                  { id: 'c', patient_id: 'p', lab_id: 'L', treatment_key: 'bridge', created_at: 'T2', tooth_num: 11 }];
  ok(JSON.stringify(S.batchTeeth(orders, 'a')) === '[22,24]' && JSON.stringify(S.batchTeeth(orders, 'c')) === '[11]', 'batchTeeth: same insert only');
  let d = S.fromForm({ patientName: 'سامي', orderId: '4fa1ad91-d3c7', orders });
  ok(JSON.stringify(d.teeth) === '[36]' && d.orderNo === '4FA1AD91' && d.workType === 'تاج زيركون' && d.providerName === 'د. مجد', 'fromForm: single order uses the tooth field · order no · inactive suffix stripped');
  d = S.fromForm({ patientName: 'سامي', orderId: 'a', orders });
  ok(JSON.stringify(d.teeth) === '[22,24]', 'fromForm: a saved batch prints all its teeth');
  const hp = S.build({ teeth: [16, 21] }), hd = S.build({ teeth: [55] });
  ok(/<td class="lsl-t on">16<\/td>/.test(hp) && /<td class="lsl-t on">21<\/td>/.test(hp) && /<td class="lsl-t mid">11<\/td>/.test(hp) && !/>55</.test(hp) && /<td class="lsl-t on">55<\/td>/.test(hd) && !/>18</.test(hd),
     'chart: permanent/deciduous rows, selected teeth marked, midline');
  /* 23/12/2026: طلبُ جسرٍ — أسنانُ وحدته كلُّها من جلسته (tooth_num «13,14,15») بالورقة والمخطط والحقل */
  const br = S.area({ tooth_num: '15,14,13', description: 'جسر يشمل الأسنان 15، 14، 13' }), sp = S.area({ tooth_num: '54,55', description: 'حافظ مسافة يشمل الأسنان 54، 55' });
  ok(br && br.unit === true && br.text === 'جسر الأسنان 15، 14، 13' && br.teeth.join() === '15,14,13' && sp.text === 'حافظ مسافة — الأسنان 54، 55' && S.area({ tooth_num: '14', arch: 'U', unit_teeth: '14' }) === null, 'area: a bridge / space maintainer session names its whole unit; a single tooth does not');
  fields.labOrderTooth = { value: '', readOnly: false, a: { placeholder: 'مثال: 36' }, getAttribute(k) { return k in this.a ? this.a[k] : null; }, setAttribute(k, v) { this.a[k] = v; }, removeAttribute(k) { delete this.a[k]; } };
  fields.labOrderToothName = { textContent: '', hidden: true };
  const hb = S.build(S.fromForm({ patientName: 'سامي', area: br }));
  ok(/جسر الأسنان 15، 14، 13/.test(hb) && [13, 14, 15].every(t => hb.indexOf('<td class="lsl-t on">' + t + '</td>') > -1) && (hb.match(/lsl-t on/g) || []).length === 3, 'slip: a bridge order prints and shades every tooth of the bridge');
  S.fieldHint(br); ok(fields.labOrderTooth.readOnly === true && fields.labOrderTooth.a.placeholder === '—' && fields.labOrderToothName.hidden === false && fields.labOrderToothName.textContent === br.text, 'field: locked and names the bridge teeth');
  S.fieldHint(null); ok(fields.labOrderTooth.readOnly === false && fields.labOrderTooth.a.placeholder === 'مثال: 36', 'field: back to normal for the next order');
  fields.labOrderTooth = { value: '36' };
  /* (٢) */
  S._setClinic({ clinic_name: 'عيادة <b>', clinic_phone: '011-222', clinic_address: 'دمشق <u>ركن الدين', license_no: 'L-9' });
  d = S.fromForm({ patientName: '<img src=x onerror=1>', lab: { name: 'مخبر الشام', phone: '0911' }, orderId: 'a1b2', redo: [{ reason: 'اللون غير مطابق' }, { reason: 'حواف <i>' }] });
  const h = S.build(d);
  ok(h.indexOf('<img') === -1 && h.indexOf('&lt;img') > -1 && h.indexOf('<script>') === -1 && h.indexOf('عيادة &lt;b&gt;') > -1 && h.indexOf('<i>') === -1, 'build: every free text escaped');
  ok(/د\. مجد/.test(h) && /رقم الترخيص: L-9/.test(h) && /011-222/.test(h) && /#A1B2/.test(h) && /مخبر الشام/.test(h) && /0911/.test(h) && /تاج زيركون/.test(h) && />A2</.test(h) && /29\/9\/2026/.test(h) && /class="lsl-due">4\/10\/2026/.test(h),
     'build: clinic, doctor, licence, phone, order no, lab, work, shade, sent, due');
  ok(h.indexOf('📍 دمشق &lt;u&gt;ركن الدين</div>') > -1 && h.indexOf('<u>') === -1, 'build: clinic address under the phone, escaped (M261)');
  ok(/حواف كتف 1مم/.test(h) && /lsl-pre/.test(h) && /إعادة \(المرة 2\)<\/strong>: حواف &lt;i&gt;/.test(h) && /استلام المخبر/.test(h), 'build: instructions (line breaks kept), latest redo reason, signatures');
  ok(!/التكلفة|ل\.س|\$/.test(h) && !/0933/.test(h), 'build: no cost and no patient phone on the slip');
  /* (٣) */
  root = null; log.length = 0; toast = '';
  ok(S.print(S.fromForm({ patientName: '' })) === false && log.length === 0 && /المريض/.test(toast), 'print: missing patient ⇒ message, no print');
  fields.labOrderWorkType.value = ''; toast = '';
  ok(S.print(S.fromForm({ patientName: 'سامي' })) === false && /نوع العمل/.test(toast), 'print: missing work ⇒ message, no print');
  fields.labOrderWorkType.value = 'crown';
  ok(S.print(S.fromForm({ patientName: 'سامي' })) === true && log[0] === 'root' && log[1] === 'class' && /^print:\d{3,}:lsl-printing$/.test(log[2]), 'print: root filled, body class set, then print() — synchronously ' + JSON.stringify(log));
  ok(!/await/.test(fnSrc(F['lab-slip.js'], '  function print(d) {').replace(/\/\*[\s\S]*?\*\//g, '')), 'print: no await inside (iOS user activation)');
  /* (٤) */
  let calls = 0;
  const sbC = on => ({ from() { calls++; const q = { select() { return q; }, eq() { return q; }, maybeSingle() { return Promise.resolve({ data: { clinic_name: 'ع', clinic_phone: '1', clinic_address: 'حلب، العزيزية', license_no: 'L', license_no_on_rx: on }, error: null }); } }; return q; } });
  const ctx2 = { window: {}, document: doc, console: { warn() {} }, String, Number, Date, Array, Object, parseInt, JSON, RegExp, setTimeout() {} };
  vm.createContext(ctx2); vm.runInContext(F['lab-slip.js'], ctx2);
  await ctx2.window.SyLabSlip.prefetch(sbC(false), 'u'); await ctx2.window.SyLabSlip.prefetch(sbC(false), 'u');
  ok(calls === 1 && !/رقم الترخيص/.test(ctx2.window.SyLabSlip.build(ctx2.window.SyLabSlip.fromForm({ patientName: 'x' }))), 'prefetch: once per page · licence hidden when the prescription setting hides it (M115)');
  ok(/📍 حلب، العزيزية/.test(ctx2.window.SyLabSlip.build(ctx2.window.SyLabSlip.fromForm({ patientName: 'x' }))), 'prefetch: the clinic address is loaded with the header (M261)');
  /* الشعار (M261): يُطبع فوق اسم العيادة إن كان صورةً نقطية؛ يُطلب مرةً ثم يُقرأ من نسخة المتصفح */
  const PNG = 'data:image/png;base64,iVBORw0KGgo=';
  S._setClinic({ clinic_name: 'ع', clinic_logo: PNG });
  const hL = S.build(S.fromForm({ patientName: 'x' }));
  ok(hL.indexOf('<img class="lsl-logo" src="' + PNG + '"') > -1 && hL.indexOf('lsl-logo') < hL.indexOf('lsl-clinic'), 'build: the clinic logo above the clinic name');
  S._setClinic({ clinic_name: 'ع', clinic_logo: 'data:image/svg+xml;base64,PHN2Zz4=' });
  ok(S.build(S.fromForm({ patientName: 'x' })).indexOf('<img') === -1, 'build: a non-raster logo is not printed');
  S._setClinic({ clinic_name: 'ع', clinic_logo: PNG + '" onerror="x' });
  ok(S.build(S.fromForm({ patientName: 'x' })).indexOf('<img') === -1, 'build: a logo value that breaks out of the attribute is not printed');
  const mkLogo = (store, data) => { const t = []; const ls = { getItem: k => (k in store ? store[k] : null), setItem: (k, v) => { store[k] = v; } };
    const sb = { from(tb) { t.push(tb); const q = { select() { return q; }, eq() { return q; }, maybeSingle() { return Promise.resolve(tb === 'clinic_logos' ? { data: { data: data }, error: null } : { data: { clinic_name: 'ع', clinic_logo_at: 'T1' }, error: null }); } }; return q; } };
    const c = { window: {}, document: doc, localStorage: ls, console: { warn() {} }, String, Number, Date, Array, Object, parseInt, JSON, RegExp, setTimeout() {} };
    vm.createContext(c); vm.runInContext(F['lab-slip.js'], c); return { t, sb, c }; };
  const store = {}; let L1 = mkLogo(store, PNG); await L1.c.window.SyLabSlip.prefetch(L1.sb, 'u');
  ok(L1.t.join() === 'clinic_settings,clinic_logos' && L1.c.window.SyLabSlip.build(L1.c.window.SyLabSlip.fromForm({})).indexOf('src="' + PNG + '"') > -1 && JSON.parse(store['sydent.logo.u']).at === 'T1', 'prefetch: the logo is fetched with its marker and kept under the shared key');
  let L2 = mkLogo(store, 'x'); await L2.c.window.SyLabSlip.prefetch(L2.sb, 'u');
  ok(L2.t.join() === 'clinic_settings' && L2.c.window.SyLabSlip.build(L2.c.window.SyLabSlip.fromForm({})).indexOf('src="' + PNG + '"') > -1, 'prefetch: same marker — the logo comes from the browser copy, no request');
  let L3 = mkLogo({}, '<svg onload=1>'); await L3.c.window.SyLabSlip.prefetch(L3.sb, 'u');
  ok(L3.c.window.SyLabSlip.build(L3.c.window.SyLabSlip.fromForm({})).indexOf('<img') === -1 && /lsl-clinic/.test(L3.c.window.SyLabSlip.build(L3.c.window.SyLabSlip.fromForm({}))), 'prefetch: a stored value that is not a raster image is dropped, the slip still prints');
  /* قاعدةٌ قبل M261: العمود غائب ⇒ يُعاد بلا العنوان ويبقى اسمُ العيادة */
  let sel = [];
  const sbOld = { from() { const q = { _c: '', select(c) { q._c = c; sel.push(c); return q; }, eq() { return q; }, maybeSingle() { return Promise.resolve(/clinic_address/.test(q._c) ? { data: null, error: { message: 'column clinic_settings.clinic_address does not exist' } } : { data: { clinic_name: 'عيادة قديمة', clinic_phone: '2' }, error: null }); } }; return q; } };
  const ctx3 = { window: {}, document: doc, console: { warn() {} }, String, Number, Date, Array, Object, parseInt, JSON, RegExp, setTimeout() {} };
  vm.createContext(ctx3); vm.runInContext(F['lab-slip.js'], ctx3);
  await ctx3.window.SyLabSlip.prefetch(sbOld, 'u');
  const hOld = ctx3.window.SyLabSlip.build(ctx3.window.SyLabSlip.fromForm({ patientName: 'x' }));
  ok(sel.length === 2 && /عيادة قديمة/.test(hOld) && !/📍/.test(hOld), 'prefetch: before the migration the header still loads, without an address');
  /* (٥) */
  for (const [page, js] of [['labs.html', 'labs.html'], ['patient-profile.html', 'pp-clinical.js']]) {
    const P = F[page], J = F[js];
    const a = P.indexOf('<script src="lab-slip.js?v='), b = P.indexOf('<script src="lab-due.js?v=');
    ok(a > b && b > -1 && /<button type="button" class="lsl-btn" onclick="labSlipPrint\(\)">🖨️ طباعة ورقة الطلب للمخبر<\/button>/.test(P) && !/id="lsl/.test(P), page + ': print button in the lab modal + script loaded');
    const fp = fnSrc(J, 'function labSlipPrint() {');
    ok(/SyLabSlip\.print\(SyLabSlip\.fromForm\(\{/.test(fp) && /orders: (allOrders|labOrders)/.test(fp) && /SyLabRedo\.list\(id\)/.test(fp) && !/await/.test(fp), js + ': labSlipPrint passes batch orders + redo history, no await');
    ok(/SyLabSlip\.prefetch\(window\.sb, currentUser\.id\)/.test(fnSrc(J, 'function labDueOpen(isNew) {')), js + ': header prefetched when the modal opens');
  }
  const T = F['theme.css'];
  ok(/body\.lsl-printing > \*:not\(#lslPrintRoot\) \{ display: none !important; \}/.test(T) && /#lslPrintRoot \{ display: none; \}/.test(T), 'theme.css: slip printed alone, hidden on screen');
  ok(/lab-slip\\\.js/.test(F['scripts/cache-bust.sh']), 'cache-bust: lab-slip.js in the allow-list');
}

const FILES = ['lab-slip.js', 'labs.html', 'patient-profile.html', 'pp-clinical.js', 'theme.css', 'scripts/cache-bust.sh'];
const base = {}; FILES.forEach(f => { base[f] = read(f); });
const rep = (f, a, b) => F => Object.assign({}, F, { [f]: F[f].replace(a, b) });
const MUTANTS = [
  ['bridge order prints no teeth', rep('lab-slip.js', "if (sess && String(sess.tooth_num == null ? '' : sess.tooth_num).indexOf(',') !== -1) {", 'if (false) {')],
  ['tooth field stays locked', rep('lab-slip.js', "else if (i.getAttribute('data-unit')) {", 'else if (false) {')],
  ['any logo value printed', rep('lab-slip.js', "if (LOGO_RE.test(c.clinic_logo || '')) h +=", "if (c.clinic_logo) h +=")],
  ['logo not loaded', rep('lab-slip.js', "clinic_logo: await brandLogo(sb, uid, s.clinic_logo_at ? String(s.clinic_logo_at) : '') };", "clinic_logo: '' };")],
  ['logo re-fetched every time', rep('lab-slip.js', "if (j && j.at === at && LOGO_RE.test(j.data || '')) return j.data;", '')],
  ['address unescaped', rep('lab-slip.js', "'<div>📍 ' + esc(c.clinic_address) + '</div>'", "'<div>📍 ' + c.clinic_address + '</div>'")],
  ['address not loaded', rep('lab-slip.js', "clinic_address: s.clinic_address || '', ", '')],
  ['no fallback before the migration', rep('lab-slip.js', "if (r && r.error && /clinic_address/.test(r.error.message || ''))", 'if (false)')],
  ['patient name unescaped', rep('lab-slip.js', "esc(d.patientName || '—')", "(d.patientName || '—')")],
  ['licence ignores the setting', rep('lab-slip.js', "(s.license_no_on_rx !== false) ? (s.license_no || '') : ''", "(s.license_no || '')")],
  ['prints without a patient', rep('lab-slip.js', "if (!d.patientName) return 'اختر المريض أولاً';", '')],
  ['deciduous chart never used', rep('lab-slip.js', 'var kids = teeth.some(function (t) { return t >= 51; });', 'var kids = false;')],
  ['batch ignored', rep('lab-slip.js', 'var teeth = bt.length > 1 ? bt :', 'var teeth =')],
  ['invalid teeth kept', rep('lab-slip.js', 'n % 10 >= 1 && n % 10 <= 8) || sup)', 'true) || sup)')],   /* ج2: السنُّ الزائد يُقبل برمزه القانوني وحده */
  ['prefetch every click', rep('lab-slip.js', 'if (clinic || loading || !sb || !uid) return loading;', 'if (!sb || !uid) return loading;')],
  ['slip not isolated in print', rep('theme.css', 'body.lsl-printing > *:not(#lslPrintRoot) { display: none !important; }', '')],
  ['profile header not prefetched', rep('pp-clinical.js', "  if (window.SyLabSlip && currentUser) SyLabSlip.prefetch(window.sb, currentUser.id);   /* v528: ترويسةُ الورقة مسبقاً (print متزامن — iOS) */\n", '')]
];
(async () => {
  await suite(base);
  const bp = pass, bf = fail;
  if (process.argv.includes('--self-test')) {
    let bit = 0;
    for (const [name, mut] of MUTANTS) {
      const F2 = mut(base);
      if (JSON.stringify(F2) === JSON.stringify(base)) { console.log('MUTANT DID NOT APPLY:', name); continue; }
      pass = 0; fail = 0; const lg = console.log; console.log = () => {};
      try { await suite(F2); } catch (e) { fail++; }
      console.log = lg;
      if (fail > 0) bit++; else console.log('MUTANT SURVIVED:', name);
    }
    pass = bp; fail = bf;
    const all = bit === MUTANTS.length;
    console.log((fail === 0 && all ? '✅' : '❌') + ' prove-lab-slip: ' + pass + '/' + (pass + fail) + ' · mutants ' + bit + '/' + MUTANTS.length);
    process.exit(fail === 0 && all ? 0 : 1);
  }
  console.log((fail === 0 ? '✅' : '❌') + ' prove-lab-slip: ' + pass + '/' + (pass + fail));
  process.exit(fail === 0 ? 0 : 1);
})();
