#!/usr/bin/env node
/* M202 — مثبتُ التعويضات المتحركة (ج1 + ج2-أ + ج2-ب) على الكود الحيّ: pp-denture.js · pp-dental.js · pp-modules.js ·
   patient-profile.html · appointments.html · treatments.html · الهجرة 202 ومرآتها.
   (١) العقدُ الثابت: الهجرة (قيدان + كتالوج 33) ومرآةُ db/schema.sql وخطةُ البناء · الكتالوج بصفحة العلاجات ·
       المحمّلُ والعرضُ التاريخي يوجّهان صفَّ الجهاز لخريطته · كلُّ محوٍ/تحديثٍ للسن بلا سطحٍ يستثني صفَّ الجهاز ·
       تسجيلُ الملف بكسر الكاش ووضع القراءة.
   (٢) السلوك بـjsdom على عُدّة dom-smoke الحقيقية وقاعدةٍ وهميةٍ تحترم المفتاح الأساسي والفلاتر:
       مخططٌ بلا جهاز لا يتغيّر فيه بايت (ثابتٌ ذاتي: الطبقةُ حاضرة = الطبقةُ غائبة — #671) · المدخلُ من «علاج جماعي»
       لا من نقرة سن · الجزئي (الافتراضي · التبديل · الحفظ: جلسةُ فكٍّ واحدة + صفوفُ وحدةٍ بمعرّف الجلسة) ·
       الكامل (تأكيدُ الأسنان القائمة · تعليمُها مفقودة · الموانع · الفكّان = جلستان) · الحالات (موجود بلا جلسة ·
       مراقبة مرفوضة) · التراجعُ عند فشل الرسم · الرسمُ بالمنظرين والحالةُ بالشكل والرابط · الإزالةُ وسؤالُ الجلسات ·
       الإنجازُ والحذف · حرّاسُ القلع والزرعة والفحص والدفعة · الفحصُ الأولي · العرضُ التاريخي · سياقٌ متروك لا يحفظ.
       ج2-أ (التعايش): المخطّطُ (زرعة/دمية جسر) يقبل الجهازَ بديلاً بنقرةٍ صريحة · الكاملُ فوق زرعاتٍ منجزة · زرعةٌ وجسرٌ على سنٍّ
       يعوّضه جهاز (صفُّ الجهاز ينجو من المحو) · القاعدةُ وحدها فوق الزرعة/الدمية · إزالةُ الزرعة بأي طريقٍ تعيد السن مفقوداً.
       ج2-ب (M204 — البدائل والتبديل): جهازٌ مخطّط فوق جهازٍ مرسوم = جلسةٌ معلّقة بأسنانها (بلا صفوف) · وسمُ أ/ب مقابل جهازٍ/زرعةٍ/جسرٍ
       مخطّط (وبالعكس) · حذفُ المرسوم أو إزالتُه يرسم المعلّق · إنجازُ المعلّق يبدّل الرسم · منجزٌ فوق قائم بتأكيد · المرفوض بصفر كتابة.
   (٣) طفراتٌ متعمَّدة — كلٌّ منها يجب أن تُحمرّ توكيداً واحداً على الأقل (#342). */
const fs = require('fs'), path = require('path'), cp = require('child_process'), vm = require('vm');
const ROOT = path.resolve(__dirname, '..');
let jsdomOk = true; try { require.resolve('jsdom'); } catch (e) { jsdomOk = false; }
if (!jsdomOk) { console.warn('⚠️  jsdom غائبة — تخطّي مثبت التعويضات المتحركة (npm install jsdom --no-save)'); process.exit(0); }
const { JSDOM, VirtualConsole } = require('jsdom');
const POOL = require('./mutant-pool');   /* الطفراتُ على كل الأنوية + التوقّفُ عند أول توكيدٍ أحمر */
let MK_R = () => ({});   /* وعاءُ نتائج behave: عاديٌّ بالتشغيل الحيّ، ويوقف الطفرةَ عند أول أحمر نهائي */
cp.execFileSync('node', [path.join(__dirname, 'dom-smoke', 'build-harness.js')], { stdio: 'ignore' });
const HARNESS = fs.readFileSync(path.join(__dirname, 'dom-smoke', '.out', 'harness.html'), 'utf8');

const FILES = ['migrations/209_denture_clasps.sql', 'migrations/208_denture_services.sql', 'migrations/204_ledger_sessions_unit_teeth.sql', 'pp-denture.js', 'pp-dental.js', 'pp-modules.js', 'pp-core.js', 'pp-clinical.js', 'pp-wa.js', 'patient-profile.html', 'patient-profile.css',
  'appointments.html', 'treatments.html', 'rpt-treat.js', 'migrations/202_removable_prosthetics_core.sql', 'migrations/203_removable_prosthetics_category.sql', 'db/schema.sql', 'scripts/db-bootstrap.py',
  'scripts/cache-bust.sh', 'scripts/check-mirrors.js', 'i18n-en.js', 'theme.js', 'pp-implant-svc.js', 'pp-plan.js', 'pp-timeline.js', 'pp-appt.js', 'pp-extras.js'];
/* 14/12/2026: مرآةُ الكتالوج بـdb/schema.sql تتبع أحدثَ ترحيلٍ يحمل العلامتين (كما check-catalog-parity) — كانت مثبّتةً
   على M208 فرفضت لقطةَ القاعدة الحيّة (الحيُّ = M266) وعلّقت schema-snapshot الأسبوعي */
const CATALOG_MIG = 'migrations/' + fs.readdirSync(path.join(ROOT, 'migrations')).filter(f => /\.sql$/.test(f) && fs.readFileSync(path.join(ROOT, 'migrations', f), 'utf8').indexOf('-- CATALOG-PARITY-START') >= 0)
  .sort((a, b) => parseInt(a, 10) - parseInt(b, 10)).pop();
if (FILES.indexOf(CATALOG_MIG) < 0) FILES.push(CATALOG_MIG);
const LIVE = {}; FILES.forEach(f => { LIVE[f] = fs.readFileSync(path.join(ROOT, f), 'utf8'); });

/* ── القاعدةُ الوهمية: تحترم المفتاح الأساسي لـteeth_status والفلاتر (eq/neq/in/not) وتسجّل كلَّ عملية ── */
const FAKE_DB = `
  window.__DB = { teeth_status: [], ledger_sessions: [], patients: [{ id: 'pat-1', doctor_id: 'doc-1' }] };
  window.__OPS = []; window.__FAIL = null; window.__SID = 0;
  (function(){
    function pk(r){ return [r.doctor_id, r.patient_id, String(r.tooth_num), r.surface].join('|'); }
    function match(row, fs){ for (var i = 0; i < fs.length; i++) { var f = fs[i], v = row[f[1]];
        if (f[0] === 'eq' && String(v) !== String(f[2])) return false;
        if (f[0] === 'neq' && String(v) === String(f[2])) return false;
        if (f[0] === 'in' && f[2].map(String).indexOf(String(v)) === -1) return false;
        if (f[0] === 'notnull' && (v === null || v === undefined)) return false; }
      return true; }
    function run(st){
      window.__OPS.push(JSON.parse(JSON.stringify({ table: st.table, op: st.op, payload: st.payload, filters: st.filters })));
      var fail = window.__FAIL ? window.__FAIL(st) : null;
      if (fail) return { data: null, error: { message: fail, code: 'XX000' } };
      var T = window.__DB[st.table] || (window.__DB[st.table] = []);
      if (st.op === 'insert') {
        var rows = Array.isArray(st.payload) ? st.payload : [st.payload], made = [];
        if (st.table === 'teeth_status') {
          var seen = {}; T.forEach(function(r){ seen[pk(r)] = 1; });
          for (var i = 0; i < rows.length; i++) { if (seen[pk(rows[i])]) return { data: null, error: { code: '23505', message: 'duplicate key value violates unique constraint "teeth_status_pkey"' } }; seen[pk(rows[i])] = 1; }
        }
        rows.forEach(function(r){ var c = JSON.parse(JSON.stringify(r)); if (st.table === 'ledger_sessions' && !c.id) c.id = 'sess-' + (++window.__SID); T.push(c); made.push(JSON.parse(JSON.stringify(c))); });
        return { data: st.single ? made[0] : made, error: null };
      }
      if (st.op === 'upsert') {
        var ur = Array.isArray(st.payload) ? st.payload : [st.payload];
        ur.forEach(function(r){ var c = JSON.parse(JSON.stringify(r)), hit = -1;
          for (var i = 0; i < T.length; i++) if (st.table === 'teeth_status' && pk(T[i]) === pk(c)) hit = i;
          if (hit > -1) T[hit] = Object.assign({}, T[hit], c); else T.push(c); });
        return { data: ur, error: null };
      }
      var hits = T.filter(function(r){ return match(r, st.filters); });
      if (st.op === 'update') { hits.forEach(function(r){ Object.assign(r, st.payload); }); return { data: hits, error: null }; }
      if (st.op === 'delete') { window.__DB[st.table] = T.filter(function(r){ return !match(r, st.filters); }); return { data: hits, error: null }; }
      return { data: st.single ? (hits[0] || null) : JSON.parse(JSON.stringify(hits)), error: null };
    }
    function Q(table){ var st = { table: table, op: 'select', filters: [], payload: null, single: false };
      var api = {
        insert: function(p){ st.op = 'insert'; st.payload = p; return api; },
        upsert: function(p){ st.op = 'upsert'; st.payload = p; return api; },
        update: function(p){ st.op = 'update'; st.payload = p; return api; },
        delete: function(){ st.op = 'delete'; return api; },
        select: function(){ return api; }, single: function(){ st.single = true; return api; }, maybeSingle: function(){ st.single = true; return api; },
        eq: function(k, v){ st.filters.push(['eq', k, v]); return api; }, neq: function(k, v){ st.filters.push(['neq', k, v]); return api; },
        in: function(k, v){ st.filters.push(['in', k, v]); return api; }, not: function(k){ st.filters.push(['notnull', k]); return api; },
        order: function(){ return api; }, limit: function(){ return api; }, or: function(){ return api; }, range: function(){ return api; },
        then: function(res, rej){ return Promise.resolve().then(function(){ return run(st); }).then(res, rej); }
      }; return api; }
    window.sb = { from: Q, rpc: function(){ return Promise.resolve({ data: null, error: null }); } };
  })();
  window.__DIALOGS = []; window.__DIALOG_ANSWER = true;
  window.SyDialog = { confirm: function(o){ window.__DIALOGS.push(o);
    if (window.__i18nAdd) { [o.title || 'تأكيد', o.confirmText || 'تأكيد', o.cancelText || 'إلغاء'].forEach(window.__i18nAdd); String(o.message || '').split('\\n').forEach(window.__i18nAdd); } var a = window.__DIALOG_ANSWER; return Promise.resolve(typeof a === 'function' ? a(o) : a); },
    /* ج3 (M283): نافذةُ سبب إزالة الزرعة — المثبتُ يجيب «تصحيح تسجيل» (الخيار 0: المسارُ القديم حرفياً، لا سجلّ) */
    choose: function(o){ window.__CHOICES = (window.__CHOICES || 0) + 1; return Promise.resolve(0); } };
  /* v722 — التقاطُ كلِّ نصٍّ يراه الطبيب من وحدة الجهاز (عُقدُ نصٍّ وسمات · رسائل · حوارات) لفحص الترجمة الإنجليزية */
  window.__I18N = {};
  window.__i18nAdd = function(s){ s = String(s == null ? '' : s).replace(/\\s+/g, ' ').trim(); if (s && /[\\u0600-\\u06FF]/.test(s)) window.__I18N[s] = 1; };
  window.__i18nGrab = function(){
    if (window.__noGrab) return;   /* طفرةٌ سلوكية: النصوصُ لا تُقرأ فلا تُجمع */
    var roots = [], q = function(sel){ var l = document.querySelectorAll(sel); for (var i = 0; i < l.length; i++) roots.push(l[i]); };
    q('#regionalAreaModal'); q('#dentureBanner'); q('#edentLine'); q('.dent-tip'); q('.dent-tip-pend'); q('.dent-tip-clasp'); q('#toothStep2Title'); q('.dent-remove'); q('[data-dent-title]');
    roots.forEach(function(r){
      var els = [r].concat(Array.prototype.slice.call(r.querySelectorAll('*')));
      els.forEach(function(el){
        if (el.offsetParent === undefined) return;
        ['title', 'aria-label', 'placeholder'].forEach(function(a){ var v = el.getAttribute && el.getAttribute(a); if (v) window.__i18nAdd(v); });
        for (var c = el.firstChild; c; c = c.nextSibling) if (c.nodeType === 3) window.__i18nAdd(c.nodeValue);
      });
    });
  };
  (function(){
    if (typeof dentPickerRender !== 'function') return;
    var pr = dentPickerRender; dentPickerRender = function(){ var o = pr.apply(this, arguments); window.__i18nGrab(); return o; };
    var pp = dentPaint; dentPaint = function(){ var o = pp.apply(this, arguments); window.__i18nGrab(); return o; }; window.SyDenture.paint = dentPaint;
    var s2 = dentStep2; dentStep2 = function(){ var o = s2.apply(this, arguments); window.__i18nGrab(); return o; };
    var st = showToast; showToast = function(m){ window.__i18nAdd(m); return st.apply(this, arguments); };
    var rb = dentRemoveBtnHtml; dentRemoveBtnHtml = function(){ var h = rb.apply(this, arguments); var d = document.createElement('div'); d.innerHTML = h; var b = d.firstChild; if (b) { window.__i18nAdd(b.textContent); window.__i18nAdd(b.getAttribute('title')); } return h; }; window.SyDenture.removeBtnHtml = dentRemoveBtnHtml;
  })();
  window.__REALLOC = 0; reallocatePatientFunds = function(){ window.__REALLOC++; return Promise.resolve(); };
  window.__AUDIT = []; window.logAudit = function(a, d){ window.__AUDIT.push({ a: a, d: d }); };
  window.__MAT = []; maybePromptMaterialDeduction = function(k, l, n, ids){ window.__MAT.push({ k: k, n: n, ids: ids }); return Promise.resolve(); };
  window.__LAB = []; openLabOrderModal = function(p){ window.__LAB.push(p); };
  window.__DELS = []; delSession = function(id){ window.__DELS.push(id); sessions = sessions.filter(function(s){ return s.id !== id; }); return Promise.resolve(); };
  function _rowLbl(){ return 'ل.س'; } function _rowCur(){ return 'SYP'; } function curLblOf(){ return 'ل.س'; } function fmt(n){ return String(n); }
  function computeSessionPaid(){ return 0; }
  sessionTreatmentKey = function(x){ return x ? x.treatment_key : null; };
  /* مرآةُ pp-plan.js الحرفية (الملفُّ خارج العُدّة): plan_option 1..3 = أ/ب/ج */
  var PLAN_OPTION_LABELS = { 1: 'أ', 2: 'ب', 3: 'ج' };
  function planOptOf(s) { return (s && s.plan_option >= 1 && s.plan_option <= 3) ? s.plan_option : null; }
`;

function page(over) {
  const src = f => (over && over[f] != null) ? over[f] : LIVE[f];
  const PP = src('patient-profile.html');
  const a = PP.search(/<div class="modal-overlay[^"]*" id="regionalAreaModal">/);
  const b = PP.indexOf('<!-- Modal: السن -->');
  if (a < 0 || b < a) throw new Error('regionalAreaModal: الاقتطاعُ فشل');
  const regional = PP.slice(a, b);
  let html = HARNESS.replace(/<link rel="stylesheet"[^>]*>/g, '');
  html = html.replace('<div id="chartLegend"></div>', '<div id="chartLegend"></div><div class="ortho-banner" id="orthoBanner"></div><div class="ortho-banner dent-banner" id="dentureBanner" style="display:none;"></div>' + (/<div class="edent-line" id="edentLine"/.test(PP) ? '<div class="edent-line" id="edentLine" style="display:none;"></div>' : '') + regional);
  html = html.replace(/<script src="file:\/\/([^"]+)"><\/script>/g, (m, f) => {
    const rel = path.relative(ROOT, f);
    let out = '<script>' + src(rel).replace(/<\/script/gi, '<\\/script') + '</script>';
    if (rel === 'pp-dental.js' && !(over && over.__noDenture)) out += '<script>' + src('pp-denture.js').replace(/<\/script/gi, '<\\/script') + '</script>';
    return out;
  });
  const ia = PP.indexOf('function ppIngestToothRow(t) {'), ib = ia < 0 ? -1 : PP.indexOf('\n}\n', ia);
  const ingest = (ia > -1 && ib > ia && !(over && over.__noIngest)) ? PP.slice(ia, ib + 2) : '';
  /* 27/12/2026: دالتا إنجاز الوحدة الحقيقيتان — من ملف المريض ومن صفحة المواعيد (معزولةً بنطاقها) */
  const cut = (f, name) => { const s = src(f), i = s.indexOf(name), j = i < 0 ? -1 : s.indexOf('\n}\n', i); return i > -1 && j > i ? s.slice(i, j + 2) : ''; };
  const unitFns = cut('patient-profile.html', 'async function syncUnitRowsOnComplete(sess) {') + '\nwindow.__APPT = (function () { var getPatientName = function () { return ""; };\n'
    + ['function _apptSessionTreatmentKey(sess) {', 'function _apptKeyPart(key) {', 'async function _apptSyncUnitRowsOnComplete(s, providerOverride) {', 'async function _apptDentureFree(s, teeth) {'].map(n => cut('appointments.html', n)).join('\n')
    + '\nreturn { unit: _apptSyncUnitRowsOnComplete, free: _apptDentureFree }; })();\n';
  return html.replace('</body>', '<script>' + FAKE_DB + '\n' + ingest + unitFns + '</script></body>');
}
function boot(over) {
  const vc = new VirtualConsole(); vc.on('jsdomError', () => {});
  const dom = new JSDOM(page(over), { runScripts: 'dangerously', pretendToBeVisual: true, virtualConsole: vc, url: 'http://localhost/' });
  return new Promise(res => dom.window.addEventListener('load', () => setTimeout(() => res(dom.window), 50)));
}

/* ── (١) العقدُ الثابت ── */
function scanWipes(src) {
  const out = { bad: [], guarded: 0 }; let i = 0;
  while ((i = src.indexOf("from('teeth_status')", i)) > -1) {
    const end = src.indexOf(';', i), st = src.slice(i, end + 1); i = end + 1;
    if (!/\.delete\(\)/.test(st) && !/\.update\(/.test(st)) continue;
    const scoped = /\.(eq|in)\('surface'/.test(st) || /\.eq\('unit_id'/.test(st);
    const spared = st.indexOf(".neq('surface', 'DENTURE')") > -1;
    if (spared) out.guarded++;
    if (!scoped && !spared) out.bad.push(st.replace(/\s+/g, ' ').slice(0, 110));
  }
  return out;
}
function staticChecks(over) {
  const F = f => (over && over[f] != null) ? over[f] : LIVE[f];
  const r = {};
  const M = F('migrations/202_removable_prosthetics_core.sql'), SCH = F('db/schema.sql'), TR = F('treatments.html'), PPH = F('patient-profile.html');
  r.migTargetPart = /treatments_target_part_check\s+CHECK \(target_part = ANY \(ARRAY\[[^\]]*'mouth'::text,\s*'denture_full'::text, 'denture_partial'::text\s*\]\)\)/.test(M);
  r.migSurface = /teeth_status_surface_check[\s\S]{0,400}'SXM'::text, 'SXD'::text, 'DENTURE'::text/.test(M) && !/ALTER TABLE public\.ledger_sessions/.test(M);
  const rows = (M.match(/\(NEW\.id, '[^']+', '[^\n]*\)[,\n]/g) || []);
  const dent = rows.filter(x => /'denture_(full|partial)'/.test(x));
  r.migCatalog33 = rows.length === 33 && dent.length === 4 && dent.every(x => /, 0, false, true, 'denture_(full|partial)', 'prosthodontics', 3[0-3], false, false, true, '[^']+', 'permanent'\)/.test(x))
    && /'denture-full'[^\n]*'denture_full'/.test(M) && (M.match(/'denture_partial', 'prosthodontics'/g) || []).length === 3;
  r.migFunctionKept = /SECURITY DEFINER\s+SET search_path TO 'public'/.test(M) && /EXCEPTION WHEN OTHERS THEN/.test(M) && /-- CATALOG-PARITY-START/.test(M) && !/GRANT /i.test(M);
  /* M209 (v739): عمودُ الضمّات — nullable بلا تعبئة ولا دالة ولا منحة، وقيدُه يحصره بصفوف الجهاز وبصيغة الأسنان؛ ومرآتُه وخطةُ البناء */
  const M9 = F('migrations/209_denture_clasps.sql'), CSS9 = F('patient-profile.css');
  r.m209Column = /ALTER TABLE public\.teeth_status\s+ADD COLUMN IF NOT EXISTS denture_clasps text;/.test(M9)
    && /CHECK \(denture_clasps IS NULL OR \(surface = 'DENTURE' AND denture_clasps ~ '\^\(\[1-4\]\[1-8\]\(,\[1-4\]\[1-8\]\)\{0,15\}\)\?\$'\)\);/.test(M9)
    && /DROP CONSTRAINT IF EXISTS teeth_status_denture_clasps_format;/.test(M9) && /^BEGIN;$/m.test(M9) && /^COMMIT;$/m.test(M9);
  r.m209Inert = !/\bUPDATE\s+public\./i.test(M9) && !/\bGRANT\b/i.test(M9) && !/CREATE (OR REPLACE )?FUNCTION/i.test(M9) && !/ledger_sessions|payment/i.test(M9.replace(/^--.*$/gm, ''));
  r.m209Mirror = SCH.indexOf('    "denture_clasps" "text",\n    CONSTRAINT "teeth_status_denture_clasps_format"') > -1   /* v752: العمودُ بجدول teeth_status (سجلُّ التاريخ يحمل مثله منذ M212) */
    && SCH.indexOf(`CONSTRAINT "teeth_status_denture_clasps_format" CHECK ((("denture_clasps" IS NULL) OR (("surface" = 'DENTURE'::"text") AND ("denture_clasps" ~ '^([1-4][1-8](,[1-4][1-8]){0,15})?$'::"text"))))`) > -1
    && /'migrations\/208_denture_services\.sql',[^\n]*\n\s*'migrations\/209_denture_clasps\.sql',/.test(F('scripts/db-bootstrap.py'));
  /* أرضيةُ قطع الجهاز تتبع الثيمَ والوضعين والطباعة، وخلايا الامتداد بلا فلتر CSS */
  r.cssDentBack = /\.jaw-wrap\{--dent-back:var\(--bg2\);\}/.test(CSS9) && /:root\[data-theme="light"\] \.jaw-wrap\{--dent-back:var\(--bg3\);\}/.test(CSS9)
    && /body\.exam-on \.jaw-wrap\{--dent-back:color-mix\(in srgb, var\(--green\) 5%, var\(--bg3\)\);\}/.test(CSS9) && /body\.batch-on \.jaw-wrap\{--dent-back:color-mix\(in srgb, var\(--purple\) 5%, var\(--bg3\)\);\}/.test(CSS9)
    && /#printRoot \.jaw-wrap\{--dent-back:#fff !important;\}/.test(CSS9) && /\.dent-back\{fill:var\(--dent-back,var\(--bg2\)\);\}/.test(CSS9);
  /* الطباعة (printChart تسطّح كلَّ تدرّجٍ إلى لونٍ مصمت): تدرّجُ إضاءة اللثة يبدأ بـ«hi» فيُحذف كزينة (لا بقعةَ بيضاء)، ولا فلترَ على الورق */
  r.printSafe = /<radialGradient id="hidn' \+ n \+ '">/.test(F('pp-denture.js')) && !/radialGradient id="dn/.test(F('pp-denture.js'))
    && /#printRoot \.dent-fx\{filter:none !important;\}/.test(CSS9) && /if \(!\/\^\(rs\|sh\|fo\|cc\|cu\|oh\|hi\|pk\)\/\.test\(gidv\)\) \{/.test(F('pp-dental.js'));
  r.cssSpanFlat = /\.tooth-shape\.dent-flat,[^{]*:root\[data-theme="light"\] \.tooth-shape\.dent-flat,[^{]*\{filter:none;\}/.test(CSS9) && /\.tooth-cell\.dent-in:hover,\.occ-cell\.dent-in:hover\{transform:none;\}/.test(CSS9)
    && /\.dent-banner \.dent-clasps::before\{content:" · ";\}/.test(CSS9);
  const seg = (t) => { const a = t.indexOf('-- CATALOG-PARITY-START'), b = t.indexOf('-- CATALOG-PARITY-END', a); return a > -1 && b > a ? t.slice(a, b) : null; };
  /* M203: فئةُ «تعويضات متحركة» — الكتالوجُ المرجعي صار بـM203، وصفوفُ M202 المزروعة تُنقل (المفاتيحُ الأربعة على فئتها الافتراضية حصراً) */
  const M3 = F('migrations/203_removable_prosthetics_category.sql');
  const rows3 = (M3.match(/\(NEW\.id, '[^']+', '[^\n]*\)[,\n]/g) || []), dent3 = rows3.filter(x => /'denture_(full|partial)'/.test(x));
  r.m203Catalog = rows3.length === 33 && dent3.length === 4 && dent3.every(x => /, 0, false, true, 'denture_(full|partial)', 'prosth_removable', 3[0-3], false, false, true, '[^']+', 'permanent'\)/.test(x))
    && rows3.filter(x => /'prosth_removable'/.test(x)).length === 4 && rows3.filter(x => /, 'prosthodontics', /.test(x)).length === 4
    && /SECURITY DEFINER\s+SET search_path TO 'public'/.test(M3) && !/GRANT /i.test(M3) && !/ALTER TABLE/.test(M3);
  r.m203Backfill = /UPDATE public\.treatments\s+SET category = 'prosth_removable'\s+WHERE treatment_key IN \('denture-full', 'denture-partial-acrylic', 'denture-partial-metal', 'denture-partial-flex'\)\s+AND target_part IN \('denture_full', 'denture_partial'\)\s+AND category = 'prosthodontics';/.test(M3)
    && (M3.match(/UPDATE public\./g) || []).length === 1;
  const RT = F('rpt-treat.js'), PDn = F('pp-dental.js');
  r.categorySplit = /<option value="prosthodontics">تعويضات ثابتة \(تاج، جسر\)<\/option>\s*<option value="prosth_removable">تعويضات متحركة \(جهاز كامل، جزئي\)<\/option>/.test(TR)
    && /'surgical','prosthodontics','prosth_removable',\s*'implantology'/.test(TR) && /'prosthodontics':\s+'🔗 تعويضات ثابتة'/.test(TR) && /'prosth_removable':'🧩 تعويضات متحركة'/.test(TR)
    && /'prosth_removable':true,/.test(TR) && /prosth_removable:'denture_partial',/.test(TR)
    && /'surgical','prosthodontics','prosth_removable',\s*'implantology'/.test(RT) && /'prosthodontics':\s+'🔗 تعويضات ثابتة',\s*'prosth_removable':'🧩 تعويضات متحركة'/.test(RT)
    && /prosthodontics:'🔗 تعويضات ثابتة', prosth_removable:'🧩 تعويضات متحركة'/.test(PDn) && /'surgical','prosthodontics','prosth_removable','implantology'/.test(PDn);
  /* M208 (ج4-أ): الكتالوجُ المرجعي صار بـM208 (33 → 40 + عمود denture_svc) — المرآةُ تتبع أحدثَ ترحيلٍ يحمل العلامتين */
  r.schemaMirror = seg(SCH) !== null && seg(SCH) === seg(F(CATALOG_MIG))
    && /"treatments_target_part_check" CHECK[^\n]*'mouth'::"text", 'denture_full'::"text", 'denture_partial'::"text"\]/.test(SCH)
    /* 14/12: M226/M233 أضافتا 'COND'·'SN'·P1–P3 بين القيم — يكفي أن يحمل القيدُ 'DENTURE' بجانب 'SOCKET' بأي ترتيب */
    && /"teeth_status_surface_check" CHECK[^\n]*'SOCKET'::"text"/.test(SCH) && /"teeth_status_surface_check" CHECK[^\n]*'DENTURE'::"text"/.test(SCH);
  /* M204: عمودُ أسنان الجهاز على جلسته — إضافيٌّ عرضي + تعبئةٌ محصورة بجلسات الأجهزة · ومرآتُه · وخطةُ البناء */
  const M4 = F('migrations/204_ledger_sessions_unit_teeth.sql');
  r.m204 = /ADD COLUMN IF NOT EXISTS unit_teeth text;/.test(M4) && /CHECK \(unit_teeth IS NULL OR \(unit_teeth ~ '\^\[1-4\]\[1-8\]\(,\[1-4\]\[1-8\]\)\{0,15\}\$' AND tooth_num IS NULL\)\);/.test(M4)
    && /WHERE t\.surface = 'DENTURE' AND t\.unit_id IS NOT NULL/.test(M4) && /WHERE s\.id = d\.unit_id\s+AND s\.tooth_num IS NULL\s+AND s\.unit_teeth IS NULL;/.test(M4)
    && (M4.match(/UPDATE public\./g) || []).length === 1 && !/\bcost\b\s*=/.test(M4) && !/GRANT |CREATE (OR REPLACE )?FUNCTION|POLICY/i.test(M4);
  r.m204Mirror = /"units" smallint,\n    "unit_teeth" "text",/.test(SCH) && /CONSTRAINT "ledger_sessions_unit_teeth_format" CHECK \(\(\("unit_teeth" IS NULL\) OR \(\("unit_teeth" ~ '\^\[1-4\]\[1-8\]\(,\[1-4\]\[1-8\]\)\{0,15\}\$'::"text"\) AND \("tooth_num" IS NULL\)\)\)\),/.test(SCH)
    && /'migrations\/203_removable_prosthetics_category\.sql',[^\n]*\n\s+'migrations\/204_ledger_sessions_unit_teeth\.sql',/.test(F('scripts/db-bootstrap.py'));
  r.bootstrapPlan = /'migrations\/201_expense_system_category_supplier_link\.sql',[^\n]*\n\s+'migrations\/202_removable_prosthetics_core\.sql',[^\n]*\n\s+'migrations\/203_removable_prosthetics_category\.sql',/.test(F('scripts/db-bootstrap.py'));
  /* صفحة العلاجات: الكتالوج · البلاطتان · الفلتر · الشارة · الحماية */
  const cat = (TR.match(/\{ treatment_key:'denture-[a-z-]+',[^\n]*\}/g) || []).filter(x => /target_part:'denture_(full|partial)'/.test(x));   /* خدماتُ M208 علاجاتُ فكّ — يحرسها prove-denture-svc */
  /* M236 (30/11): «تحضير» left the default catalog · M262 (12/12): amalgam out, two rows in before them ⇒ the four dentures at 30–33 */
  r.treatCatalog = cat.length === 4 && cat.every(x => /price:0, builtin:false, needs_lab:true, target_part:'denture_(full|partial)', category:'prosth_removable', sort_order:(3[0-3]),/.test(x) && /dentition_scope:'permanent'/.test(x));
  r.treatTargetUi = /data-target="denture_full"/.test(TR) && /data-target="denture_partial"/.test(TR) && /\['denture_full','جهاز كامل'\], \['denture_partial','جهاز جزئي'\]/.test(TR)
    && /'denture_full':\s+\{ text:'جهاز كامل'/.test(TR) && /'denture_partial':\s+\{ text:'جهاز جزئي'/.test(TR);
  r.treatProtected = /\|\| tp === 'denture_full' \|\| tp === 'denture_partial'/.test(TR.slice(TR.indexOf('function isProtectedTreatment'), TR.indexOf('function isProtectedTreatment') + 1800));   /* M287: سطرُ الفينيرين قبل سطر الجهاز */
  /* المحمّل والعرض التاريخي */
  r.loaderRoutes = /if \(window\.SyDenture\) window\.SyDenture\.reset\(\);[^\n]*\n\s+\(td \|\| \[\]\)\.forEach\(ppIngestToothRow\);/.test(PPH)
    && /function ppIngestToothRow\(t\) \{\n  if \(window\.SyDenture && window\.SyDenture\.take\(t\)\) return;/.test(PPH) && (PPH.match(/teethMap\[n\]\[s\] = t\.treatment_key;/g) || []).length === 1;
  /* v711: حذفُ جلسة قلعٍ لسنٍّ يعوّضه جهاز — الجلسةُ تُحذف وصفُّ القلع يبقى (الدالةُ بملف الصفحة، خارج العُدّة) */
  r.delSessionKeepsExtractionUnderDenture = /var _dentKeepsExtraction = !!\(window\.SyDenture && window\.SyDenture\.has\(sess\.tooth_num\) && sessSurface === 'WHOLE'\s+&& typeof isExtractionKey === 'function' && isExtractionKey\(\(teethMap\[String\(sess\.tooth_num\)\] \|\| \{\}\)\.WHOLE\)\s+&& !\(typeof isExtractionPlanned === 'function' && isExtractionPlanned\(sess\.tooth_num\)\)\);[\s\S]{0,700}?if \(!stillUsed && \(_rowIsExtraction \|\| _dentKeepsExtraction \|\| _siteKeepsExtraction\)\) \{/.test(PPH)
    && /يبقى مفقوداً على المخطط \(يعوّضه جهاز متحرك\)/.test(PPH);
  /* ج2-أ: حذفُ جلسة زرعةٍ على سنٍّ يعوّضه جهاز يعيده مفقوداً (الدالةُ بملف الصفحة، خارج العُدّة) — بعد محو الصف وقبل الرسم */
  r.delSessionRestoresMissingUnderDenture = /if \(!tsDel\.error && window\.SyDenture && window\.SyDenture\.has\(sess\.tooth_num\) && typeof isImplantKey === 'function' && isImplantKey\(sessionTreatmentKey\(sess\)\)\) \{\s+await window\.SyDenture\.restoreMissing\(sess\.tooth_num\);\s+\}\s+renderTeeth\(\);/.test(PPH);
  r.historyRoutes = /if \(window\.SyDenture\) window\.SyDenture\.histBegin\(\);/.test(PPH) && /if \(window\.SyDenture && window\.SyDenture\.take\(ev\)\) return;/.test(PPH) && /if \(window\.SyDenture\) window\.SyDenture\.histEnd\(\);/.test(PPH);
  r.sessionHooks = /await window\.SyDenture\.onSessionDeleted\(sess\)/.test(PPH) && /if \(sess && !sess\.tooth_num && window\.SyDenture\) \{ await window\.SyDenture\.onSessionComplete\(sess\); return window\.SyDenture\.completeNote \? window\.SyDenture\.completeNote\(sess\) : ''; \}/.test(PPH);
  /* ج2-ج: القلعُ المخطّط تحت جهازٍ فوري لا تُحذف جلستُه تفاعلياً (السنُّ يعود قائماً والجهازُ فوقه) — والرفضُ قبل سؤال التأكيد وقبل أي كتابة */
  const iGuard = PPH.indexOf("showToast('🦷 قلع السن ' + sess.tooth_num + ' مخطّط وعليه جهاز فوري — أزل الجهاز أولاً');"), iAsk = PPH.indexOf("SyDialog.confirm({ message: 'حذف هذه الجلسة؟'"), iDel = PPH.indexOf("var delRes = await window.sb.from('ledger_sessions').delete()");
  r.delSessionRefusesPlannedExtractionUnderImmediate = iGuard > -1 && iGuard < iAsk && iAsk < iDel
    && /if \(!\(opts && opts\.skipConfirm === true\) && sess && sess\.tooth_num && \(sess\.status \|\| 'completed'\) === 'planned'\s+&& window\.SyDenture && window\.SyDenture\.has\(sess\.tooth_num\)\s+&& typeof isExtractionKey === 'function' && isExtractionKey\(sessionTreatmentKey\(sess\)\)\s+&& typeof isExtractionPlanned === 'function' && isExtractionPlanned\(sess\.tooth_num\)\) \{/.test(PPH);
  /* ج2-ج: جلسةُ الجهاز تُسمّى بفكّها وأسنانها حيث لا يُعرض وصفُها — مصدرٌ واحد (SyDenture.sessWhere) */
  const SW = 'window.SyDenture.sessWhere', nSW = f => F(f).split(SW + '(').length - 1;
  r.sessWhereSites = nSW('pp-plan.js') === 1 && F('pp-plan.js').split('planDentWhere(s)').length - 1 === 7 /* M238: + موضعُ البديل المرفوض */ && nSW('pp-core.js') === 1 && nSW('pp-timeline.js') === 2 && nSW('pp-appt.js') === 3 && nSW('pp-extras.js') === 1
    && PPH.indexOf("toothPart = '\\nالنطاق: ' + (((window.SyDenture && window.SyDenture.sessWhere) ? window.SyDenture.sessWhere(sess) : '') || ARCH_LABELS[sess.arch]);") > -1;
  r.chartPrintNamesDentures = /var _dentLine = \(window\.SyDenture && window\.SyDenture\.printLine\) \? window\.SyDenture\.printLine\(\) : '';\s+if \(_dentLine\) h \+= '<div class="cp-dent"[^']*<strong>الأجهزة المتحركة:<\/strong> ' \+ _dentLine \+ '<\/div>';/.test(F('pp-dental.js'));
  r.scriptOrder = PPH.indexOf('<script src="pp-denture.js?v=') > PPH.indexOf('<script src="pp-dental.js?v=') && PPH.indexOf('<script src="pp-denture.js?v=') < PPH.indexOf('<script src="pp-plan.js?v=')
    && /id="dentPickBox"/.test(PPH) && /id="dentTeethGrid"/.test(PPH) && /id="dentureBanner"/.test(PPH)
    && /onclick="nseRegional\(\)">🦷 علاج جماعي \(ربع \/ فك \/ فم \/ جهاز متحرك\)<\/button>/.test(PPH)
    && /<button type="button" class="exam-btn exam-btn-edent" onclick="dentOpenEdentulous\(\)"[^>]*>🦷 درد<\/button>/.test(PPH)
    && /<button type="button" id="edentOpenBtn" onclick="dentOpenEdentulous\(\)"/.test(PPH) && /<div class="edent-line" id="edentLine" style="display:none;"><\/div>/.test(PPH) && /id="dentScopeSeg"/.test(PPH);
  /* كلُّ محوٍ/تحديثٍ للسن بلا سطحٍ ولا وحدة يستثني صفَّ الجهاز */
  const sc = ['pp-dental.js', 'pp-modules.js', 'patient-profile.html', 'appointments.html', 'pp-denture.js'].map(f => scanWipes(F(f)));
  r.wipesSpareDenture = sc.every(x => x.bad.length === 0) && sc.reduce((n, x) => n + x.guarded, 0) === 17;   /* ج1: + إزالةُ السن الزائد (supRemove) · 22/12: + تراجعُ جسر التحديد المتعدد (batchUnitSave) · 23/12: + رسمُ الجلسة المحذوفة (bridgeDrawingRemoveForDeletedSession · unitDrawingFollowPlanned) */
  /* مرآةُ صفحة المواعيد: إنجازُ جلسة الجهاز يقلب صفوفَ وحدتها بمعرّف الجلسة */
  const AP = F('appointments.html');
  r.apptCompleteMirror = /if \(s && !s\.tooth_num\) \{ await _apptSyncDentureRowsOnComplete\(s, providerOverride\); return; \}/.test(AP)
    && /\.eq\('unit_id', s\.id\)\.eq\('surface', 'DENTURE'\)\.eq\('status', 'planned'\)/.test(AP);
  /* ج2-ب: مرآةُ إنجاز الجلسة المعلّقة بصفحة المواعيد — لا صفوفَ انقلبت ⇒ يُرسم جهازُ الجلسة من unit_teeth مكان المرسوم */
  r.apptPendingDentureMirror = /\.eq\('status', 'planned'\)\.select\('tooth_num'\);\s+if \(u\.error\) \{[^}]*return; \}\s+if \(\(u\.data \|\| \[\]\)\.length\) return;\s+await _apptDrawPendingDenture\(s, providerOverride\);/.test(AP)
    && /if \(ls\.error \|\| !ls\.data \|\| !ls\.data\.unit_teeth \|\| !ls\.data\.treatment_key\) return;/.test(AP) && /if \(mine\.error \|\| \(mine\.data \|\| \[\]\)\.length\) return;/.test(AP)
    && /\.eq\('surface', 'DENTURE'\)\.in\('unit_id', units\);/.test(AP) && /treatment_key: ls\.data\.treatment_key, status: 'completed', provider_id: prov, unit_id: s\.id, review_at: null \};/.test(AP);
  /* v737: خطأُ رسم الجهاز عند الإنجاز ⇒ الجلسةُ تعود «مخطّطة» قبل السجلّ والتوزيع (ملف المريض)، وتُعدّ مما لم يكتمل (صفحة المواعيد) */
  { const PPc = F('patient-profile.html'), iHook = PPc.indexOf('var _tsNote = await syncToothStatusOnComplete(sess);'),
      iBack = PPc.indexOf('if (window.SyDenture && window.SyDenture.drawFailed && window.SyDenture.drawFailed(sess)) {', iHook), iAudit = PPc.indexOf("window.logAudit('session.complete'", iHook),
      iRe = PPc.indexOf('await reallocatePatientFunds();', iHook), blk = (iBack > -1 && iAudit > iBack) ? PPc.slice(iBack, iAudit) : '';
    r.completionRollbackOnDrawFailure = iHook > -1 && iBack > iHook && iBack < iAudit && iBack < iRe
      && /\.update\(\{ status: 'planned' \}\)\s+\.eq\('id', sessionId\)\.eq\('doctor_id', currentUser\.id\);\s+if \(!uBack\.error\) \{\s+sess\.status = 'planned';/.test(blk)
      && blk.indexOf("showToast('⚠️ تعذّر رسم الجهاز على المخطط — لم يُنجَز العلاج. تحقّق من الاتصال وأعد المحاولة');") > -1 && blk.indexOf("_tsNote = '⚠️ تعذّر رسم الجهاز على المخطط — حدّث الصفحة وراجع المخطط';") > -1
      && /\n      return;\n    \}/.test(blk) && /window\.SyDenture\.clearDrawFail\(sess\);/.test(blk);
    r.apptRollbackOnDrawFailure = /_apptDentFail = false;\n    try \{ await _apptSyncToothStatusOnComplete\(/.test(AP)
      && /if \(_apptDentFail\) \{[\s\S]{0,300}?var backPatch = \{ status: 'planned' \};[\s\S]{0,500}?if \(!uBack\.error\) \{ failed\+\+; continue; \}[\s\S]{0,160}?\n    completedForDeduct\.push\(s\);\n  \}/.test(AP)
      && /if \(u\.error\) \{ console\.warn\('denture rows complete warn:', u\.error\); _apptDentFail = true; return; \}/.test(AP); }
  /* 27/12/2026: الخطّافاتُ خارج العُدّة — زرُّ المخبر · «تاج على زرعة» · الإنجازُ بالبطاقة وبالمواعيد */
  r.freeHooks = /if \(newSess && _sp\.dentFree && _sp\.dentFree\.length && !_sp\.unitError\) await window\.SyDenture\.release\(_sp\.dentFree\);/.test(F('pp-clinical.js'))
    && /window\.SyDenture\.freedBy\(sess\)\.length\) \{ await window\.SyDenture\.release\(window\.SyDenture\.freedBy\(sess\)\); return window\.SyDenture\.freeText\(\); \}/.test(PPH)
    && /\+ \(window\.SyDenture \? window\.SyDenture\.completeAsk\(sess\) : ''\)/.test(PPH) && /await window\.SyDenture\.askImplantStays\(\[sess\.tooth_num\]\)/.test(PPH)
    && /if \(_cr && _cr\.implant_svc === 'crown' && apptImplantSite\(s\)\) \{ await _apptDentureFree\(s, \[apptImplantSite\(s\)\]\); return; \}/.test(AP);
  { const IS = F('pp-implant-svc.js'), a = IS.indexOf("window.SyDenture.freeable([p.tooth])"), b = IS.indexOf("insert(payload)"), c = IS.indexOf('await window.SyDenture.release(dnFree);');
    r.implantCrownAsksBeforeWrite = a > -1 && b > a && c > b && /if \(dnFree\.length && !\(await SyDialog\.confirm\(\{ title: 'التاج يحل محل سن الجهاز'/.test(IS); }
  r.fixedSaveHook = /if \(newSess && window\.SyDenture\) \{ try \{ await window\.SyDenture\.onFixedSessionSaved\(newSess\); \}/.test(F('pp-dental.js'));
  /* التسجيل: كسرُ الكاش ×2 · وضعُ القراءة */
  const CB = F('scripts/cache-bust.sh');
  r.cacheBustAsset = (CB.match(/pp-denture\\\.js/g) || []).length === 2 && /pp-dental\.js · pp-denture\.js · pp-plan\.js/.test(CB);
  const CSS = F('patient-profile.css'), DN = F('pp-denture.js');
  r.bannerChipWraps = /\.dent-banner \.dent-chip\{white-space:normal;max-width:100%;text-align:center;\}/.test(CSS);   /* v722: شريحةٌ أطول من الشاشة تلتفّ ولا تُقصّ */
  r.bleedMirrorsCss = /\.jaw-row\{display:flex;justify-content:center;gap:4px;/.test(CSS) && /\.jaw-wrap\[data-dent="mixed"\] \.jaw-row\{gap:7px;\}/.test(CSS) && /\.jaw-wrap\[data-dent="primary"\] \.jaw-row\{gap:11px;\}/.test(CSS)
    && /\.midline\{width:2px;[^}]*margin:0 6px;/.test(CSS) && /var DENT_ROW_GAP_PX = \{ permanent: 4, mixed: 7, primary: 11 \};/.test(DN) && /var DENT_MIDLINE_PX = 14;/.test(DN)
    && /\.tooth-shape\{\s*display:block;\s*overflow:visible;/.test(CSS);
  r.readOnlyRegistry = /\[onclick\*="dentReleaseTooth\("\]/.test(F('patient-profile.css')) && /\[onclick\*="dentRemoveUnit\("\]/.test(F('patient-profile.css')) && /'removeSpacerUnit', 'dentRemoveUnit' \/\* M202[^*]*\*\/, 'dentReleaseTooth' \/\*[^*]*\*\/, 'dentOpenEdentulous', 'dentEdentUndo' \/\*[^*]*\*\/, 'removeSocket'/.test(F('scripts/check-mirrors.js'))
    && /'dentArchToggle', 'dentArchBoth', 'dentToothToggle', 'dentToothWhy', 'dentEdentScope'\];/.test(F('scripts/check-mirrors.js'))
    && /\[onclick\*="dentOpenEdentulous\("\],\[onclick\*="dentEdentUndo\("\]/.test(F('patient-profile.css'));
  r.edentPrintAndPhoneRows = true
    && /var _edLine = \(window\.SyDenture && window\.SyDenture\.edentPrintLine\) \? window\.SyDenture\.edentPrintLine\(\) : '';\s+if \(_edLine\) h \+= '<div class="cp-edent"/.test(F('pp-dental.js'))
    && /#dentTeethGrid \.dent-row>\.dent-t:nth-child\(-n\+8\)\{order:2;\}/.test(F('patient-profile.css'));
  return r;
}

/* ── (٢) السلوك ── */
const T_FULL = { treatment_key: 'denture-full', id: 'denture-full', name: 'جهاز متحرك كامل', label: 'ك', fill: '#e11d74', stroke: '#9d174d', price: 900000, target_part: 'denture_full', category: 'prosth_removable', is_active: true, needs_lab: true, dentition_scope: 'permanent', currency: 'SYP', price_overrides: {} };
const T_PART = { treatment_key: 'denture-partial-acrylic', id: 'denture-partial-acrylic', name: 'جهاز متحرك جزئي (أكريل)', label: 'ج', fill: '#fb7185', stroke: '#be123c', price: 400000, target_part: 'denture_partial', category: 'prosth_removable', is_active: true, needs_lab: true, dentition_scope: 'permanent', currency: 'SYP', price_overrides: {} };
const T_PMET = { treatment_key: 'denture-partial-metal', id: 'denture-partial-metal', name: 'جهاز متحرك جزئي (هيكل معدني)', label: 'ج', fill: '#9aa8bd', stroke: '#56657b', price: 600000, target_part: 'denture_partial', category: 'prosth_removable', is_active: true, needs_lab: true, dentition_scope: 'permanent', currency: 'SYP', price_overrides: {} };
const T_IMPL = { treatment_key: 'implant', id: 'implant', name: 'زراعة', label: 'ز', fill: '#bfdbfe', stroke: '#3b82f6', price: 0, target_part: 'implant', category: 'implantology', is_active: true, currency: 'SYP', price_overrides: {} };
const T_BRDG = { treatment_key: 'bridge', id: 'bridge', name: 'جسر', label: 'ج', fill: '#ef4444', stroke: '#b91c1c', price: 0, target_part: 'bridge', category: 'prosthodontics', is_active: true, currency: 'SYP', price_overrides: {} };
const T_SOCK = { treatment_key: 'socket-dressing', id: 'socket-dressing', name: 'ضماد سنخ', label: 'ض', fill: '#fbbf24', stroke: '#b45309', price: 0, target_part: 'whole', category: 'surgical', is_active: true, post_extraction: true, currency: 'SYP', price_overrides: {} };
const T_SPCR = { treatment_key: 'pedo-spacer', id: 'pedo-spacer', name: 'حافظ مسافة', label: 'م', fill: '#d946ef', stroke: '#86198f', price: 0, target_part: 'arch', category: 'pediatric', is_active: true, currency: 'SYP', price_overrides: {} };
const T_ARCH = { treatment_key: 'whitening', id: 'whitening', name: 'تبييض', label: 'ب', fill: '#84cc16', stroke: '#5a9410', price: 100000, target_part: 'arch', category: 'cosmetic', is_active: true, currency: 'SYP', price_overrides: {} };

async function behave(w, hasDenture) {
  const r = MK_R(), doc = w.document;
  const $ = id => doc.getElementById(id);
  const tick = (ms) => new Promise(res => setTimeout(res, ms || 0));
  [T_FULL, T_PART, T_PMET, T_IMPL, T_BRDG, T_SOCK, T_SPCR, T_ARCH].forEach(t => w.TREATMENTS.push(JSON.parse(JSON.stringify(t))));
  const K = 'custom_1781292854422';
  const row = (tooth, surface, key, status, unit) => ({ doctor_id: 'doc-1', patient_id: 'pat-1', tooth_num: String(tooth), surface, treatment_key: key, status: status || 'completed', unit_id: unit || null, provider_id: null });
  /* تحميلٌ بمحاكاة المحمّل الحرفية (المطابقةُ الثابتة r.loaderRoutes تحرس الأصل) */
  const load = (rows, sess) => {
    w.__DB.teeth_status = JSON.parse(JSON.stringify(rows)); w.__DB.ledger_sessions = JSON.parse(JSON.stringify(sess || []));
    w.__OPS = []; w.__DIALOGS = []; w.__TOASTS.length = 0; w.__REALLOC = 0; w.__AUDIT = []; w.__MAT = []; w.__LAB = []; w.__DELS = []; w.__FAIL = null; w.__DIALOG_ANSWER = true;
    const tm = {};
    if (w.SyDenture) w.SyDenture.reset();
    rows.forEach(t => { if (w.SyDenture && w.SyDenture.take(t)) return;
      const n = String(t.tooth_num); tm[n] = tm[n] || {}; tm[n][t.surface] = t.treatment_key; tm[n].__status = tm[n].__status || {}; tm[n].__status[t.surface] = t.status || 'completed';
      if (t.unit_id) { tm[n].__unit = tm[n].__unit || {}; tm[n].__unit[t.surface] = t.unit_id; } });
    w.eval('teethMap = ' + JSON.stringify(tm) + '; sessions = ' + JSON.stringify(sess || []) + '; window.teethDx = {};');
    const t = w.rebuildToothMaps(); w.T_FILL = t.fill; w.T_STROKE = t.stroke; w.T_LABEL = t.label;
    w.eval('currentTooth = null; currentSurface = null; pendingProviderId = "d1"; window.__examMode = false; window.__batchMode = false; window.__historyMode = false;');
    ['toothModal', 'regionalAreaModal'].forEach(id => $(id).classList.remove('open'));
  };
  const X = (t, st) => row(t, 'WHOLE', 'extracted', st || 'completed');
  const snap = () => ['upperJaw', 'lowerJaw', 'upperOcc', 'lowerOcc', 'chartLegend'].map(id => $(id).innerHTML).join('\n@@\n');
  const ops = (table, op) => w.__OPS.filter(o => o.table === table && o.op === op);
  const toasts = () => w.__TOASTS.join(' || ');
  const DB = (t) => w.__DB[t];

  /* ① مخططٌ بلا جهاز: الطبقةُ حاضرةٌ بخريطةٍ فارغة = الطبقةُ غائبة تماماً (بايت ببايت) */
  const mixed = [row(46, 'O', K), row(45, 'O', K, 'planned'), X(36), X(26, 'planned'), row(16, 'CROWN_FULL', 'crown', 'planned'),
    row(14, 'WHOLE', 'bridge', 'completed', 'u-b'), row(15, 'WHOLE', 'extracted'), row(15, 'PONTIC', 'bridge', 'completed', 'u-b'), row(16, 'WHOLE', 'bridge', 'completed', 'u-b'), row(11, 'WHOLE', 'implant', 'planned')];
  load(mixed); w.renderTeeth(); const withLayer = snap();
  const keep = w.SyDenture; w.SyDenture = undefined; w.renderTeeth(); const without = snap(); w.SyDenture = keep;
  r.noDentureByteParity = withLayer === without && withLayer.length > 20000 && !/dent-layer|dent-tip/.test(withLayer);
  if (!hasDenture) { r.noJsErrors = (w.__ERRORS || []).length === 0; return r; }
  r.bannerHiddenWithoutDenture = $('dentureBanner').style.display === 'none' && $('dentureBanner').innerHTML === '';

  /* ② المدخل: «علاج جماعي» يعرض الجهاز؛ نقرةُ السن (قائماً أو مقلوعاً) لا تعرضه */
  load([X(14), X(15), X(18), X(24, 'planned'), row(25, 'WHOLE', 'implant'), row(36, 'O', K)]);
  w.eval('window.__regionalPickerMode = true;'); await w.openToothModal(null, null);
  const regHtml = $('toothOptsContainer').innerHTML;
  r.regionalListsDenture = regHtml.indexOf(T_FULL.name) > -1 && regHtml.indexOf(T_PART.name) > -1 && regHtml.indexOf(T_ARCH.name) > -1 && /جهاز متحرك/.test($('toothModalTitle').textContent);
  w.closeModal('toothModal'); w.eval('window.__regionalPickerMode = false;');
  /* v737: اسمُ علاجٍ جماعي فيه فاصلةٌ عليا وشرطةٌ مائلة — زرُّه يعمل ويمرّر الاسمَ حرفياً ولا يُنفَّذ منه شيء (طبقتا التهريب كقائمة السن — #195) */
  { const qName = "x');window.__pwnReg=1;//O'B\\";
    w.TREATMENTS.push(Object.assign({}, JSON.parse(JSON.stringify(T_ARCH)), { treatment_key: 'arch-q', id: 'arch-q', name: qName }));
    w.eval('window.__regionalPickerMode = true;'); await w.openToothModal(null, null);
    const qBtn = Array.from($('toothOptsContainer').querySelectorAll('[onclick]')).filter(b => b.getAttribute('onclick').indexOf("'arch-q'") > -1)[0];
    const qPick = w.pickToothTreatment; let qGot = null, qErr = '';
    w.pickToothTreatment = (k, l) => { qGot = [k, l]; };
    try { if (qBtn) qBtn.click(); } catch (e) { qErr = String(e); }
    w.pickToothTreatment = qPick;
    r.regionalNameIsInertInOnclick = !!qBtn && !!qGot && qGot[0] === 'arch-q' && qGot[1] === qName && w.__pwnReg !== 1 && !qErr;
    w.TREATMENTS.pop(); w.closeModal('toothModal'); w.eval('window.__regionalPickerMode = false;'); }
  /* القائمةُ المسموحة كاملةً (_txAllowed) لا التبويبُ الظاهر وحده */
  const allowed = () => w.eval('_txAllowed.map(function(t){ return t.id; })');
  await w.openToothModal(36, 'O'); const stIds = allowed();
  await w.openToothModal(14, 'WHOLE'); const exIds = allowed();
  r.toothClickListsDenture = stIds.indexOf(T_FULL.id) > -1 && stIds.indexOf(T_PART.id) > -1 && exIds.indexOf(T_FULL.id) > -1 && exIds.indexOf(T_PART.id) > -1
    && stIds.indexOf(K) > -1 && stIds.indexOf('crown') > -1 && exIds.indexOf('implant') > -1 && exIds.indexOf('bridge') > -1 && exIds.indexOf(K) === -1;
  /* فئتان: «تعويضات ثابتة» (المفتاحُ القائم) و«تعويضات متحركة» (الجديد) — تبويبُ الجهاز يظهر بنافذة السن */
  w.switchTxTab('prosth_removable');
  const tabsHtml = $('txTabs').textContent + ' || ' + $('toothOptsContainer').innerHTML;
  r.categoryTabs = w.TX_CAT_META.prosthodontics === '🔗 تعويضات ثابتة' && w.TX_CAT_META.prosth_removable === '🧩 تعويضات متحركة'
    && w.TX_CAT_ORDER.indexOf('prosth_removable') === w.TX_CAT_ORDER.indexOf('prosthodontics') + 1
    && tabsHtml.indexOf('تعويضات متحركة') > -1 && tabsHtml.indexOf(T_PART.name) > -1 && tabsHtml.indexOf(T_FULL.name) > -1;
  /* نقرةُ العلاج من نافذة سن ⇒ المنتقي على فكّ ذلك السن (36 ⇒ السفلي؛ لا مفقودَ فيه ⇒ تنبيهٌ لا فكٌّ آخر) */
  await w.openToothModal(36, 'O'); w.pickToothTreatment(T_PART.id, T_PART.name);
  const fromLower = $('regionalAreaModal').classList.contains('open') && !$('toothModal').classList.contains('open')
    && !!doc.querySelector('#dentTeethGrid [data-dent-tooth="36"]') && !doc.querySelector('#dentTeethGrid [data-dent-tooth="14"]') && /لا أسنان مفقودة مسجّلة بهذا الفك/.test($('dentPickNote').textContent);
  w.closeModal('regionalAreaModal');
  await w.openToothModal(14, 'WHOLE'); w.pickToothTreatment(T_PART.id, T_PART.name);
  const fromUpper = !!doc.querySelector('#dentTeethGrid [data-dent-tooth="14"].dent-on') && !doc.querySelector('#dentTeethGrid [data-dent-tooth="36"]');
  w.closeModal('regionalAreaModal');
  await w.openToothModal(36, 'O'); w.pickToothTreatment(T_FULL.id, T_FULL.name);
  const fullFromTooth = /الفك السفلي:/.test($('dentPickNote').textContent) && !/الفك العلوي:/.test($('dentPickNote').textContent);
  w.closeModal('regionalAreaModal'); w.SyDenture.clearPending();
  r.pickFromToothUsesItsArch = fromLower && fromUpper && fullFromTooth;
  w.closeModal('toothModal');

  /* ③ الجزئي: الافتراضي (المفقودُ عدا رحى العقل) · الحالاتُ بالشبكة · التبديل */
  w.eval('window.__regionalPickerMode = true;'); await w.openToothModal(null, null);
  w.pickToothTreatment(T_PART.id, T_PART.name);
  const cell = n => doc.querySelector('#dentTeethGrid [data-dent-tooth="' + n + '"]');
  r.partialPickerDefault = $('regionalAreaModal').classList.contains('open') && !$('toothModal').classList.contains('open') && $('dentPickBox').style.display !== 'none'
    && doc.querySelectorAll('#dentTeethGrid [data-dent-tooth]').length === 16
    && cell(14).classList.contains('dent-on') && cell(15).classList.contains('dent-on') && cell(18).classList.contains('dent-miss')
    && cell(16).classList.contains('dent-stand') && !cell(16).classList.contains('dent-on') && cell(24).classList.contains('dent-miss') && cell(24).classList.contains('dent-alt') && !cell(24).classList.contains('dent-on') && cell(25).classList.contains('dent-on') && cell(25).classList.contains('dent-onimp') && !cell(25).classList.contains('dent-off')
    && /قلعه مخطّط — جهاز فوري/.test(cell(24).getAttribute('title')) && /زرعة — الجهاز يركب فوقها \(بلا تاج\)، انقرها لاستبعادها/.test(cell(25).getAttribute('title')) && /جهاز فوق الزرعات — الزرعة 25: سنّ الجهاز فوقها بلا تاج، وسجلّ الزرعة لا يتغيّر\. انقرها لاستبعادها\./.test($('dentPickNote').textContent) && /قائم/.test(cell(16).getAttribute('title'))
    && $('regionalAreaModal').classList.contains('sy-m-md') && !$('regionalAreaModal').classList.contains('sy-m-sm') && $('regionalAreaSelect').style.display === 'none';
  w.dentToothToggle(18); const on18 = cell(18).classList.contains('dent-on'); w.dentToothToggle(18);
  /* ج4 ثم ج6 (29/12/2026 — «ساويها متل الجهاز الكامل»): الزرعةُ المنجزة محدَّدةٌ مسبقاً، نقرُها يستبعدها ويقول كيف تعود، وثانيةً تدخل */
  w.dentToothToggle(25); const imOff = cell(25).classList.contains('dent-imp') && !cell(25).classList.contains('dent-on') && /زرعة — انقرها ليركب الجهاز فوقها \(بلا تاج\)/.test(cell(25).getAttribute('title')) && /الزرعة 25 — انقرها إن كان الجهاز يركب فوقها\./.test($('dentPickNote').textContent);
  w.dentToothToggle(25); r.implantCarriesByTap = imOff && cell(25).classList.contains('dent-on') && cell(25).classList.contains('dent-onimp') && !/قائمة بالمخطط وتُعلَّم/.test($('dentPickNote').textContent);
  w.dentToothToggle(25);
  /* 26/12: السنُّ القائم يُنقر فيُحدَّد بعلامته، وثانيةً فيعود */
  w.dentToothToggle(16); const on16 = cell(16).classList.contains('dent-on') && cell(16).classList.contains('dent-mark') && /قائمة بالمخطط وتُعلَّم «مفقودة مسبقاً» عند الحفظ: 16\./.test($('dentPickNote').textContent);
  w.dentToothToggle(16);
  r.partialToggle = on18 && on16 && cell(18).classList.contains('dent-miss') && cell(16).classList.contains('dent-stand') && !cell(16).classList.contains('dent-on') && !cell(25).classList.contains('dent-on');
  w.dentToothWhy(16); r.offToothExplains = /السن 16: سن قائم/.test(toasts());
  /* «متابعة» عبر زرّ النافذة المشتركة ⇒ الخطوةُ الثانية بعنوانٍ يسمّي الأسنان */
  w.confirmRegionalAreaPick(); await tick(20);
  r.partialStep2 = $('toothModal').classList.contains('open') && !$('regionalAreaModal').classList.contains('open') && $('toothStep2').style.display === 'block'
    && /جهاز متحرك جزئي \(أكريل\) — الفك العلوي — الأسنان 14، 15$/.test($('toothStep2Title').textContent) && $('toothCost').value === '400000'
    && $('regionalLabBtn').style.display !== 'none' && $('toothLabBtn').style.display === 'none'
    && $('regionalAreaModal').classList.contains('sy-m-sm') && $('dentPickBox').style.display === 'none';
  /* الحفظ «منجز»: جلسةُ فكٍّ واحدة + صفّان بمعرّفها + إعادةُ توزيعٍ واحدة — وteethMap لا تُمسّ */
  const tmBefore = JSON.stringify(w.eval('teethMap'));
  $('toothCost').value = '500000'; $('toothNotes').value = 'ملاحظة';
  await w.saveToothTreatment();
  const li = ops('ledger_sessions', 'insert'), ti = ops('teeth_status', 'insert');
  const s1 = DB('ledger_sessions')[0] || {};
  r.partialSaveLedger = li.length === 1 && DB('ledger_sessions').length === 1 && s1.tooth_num === null && s1.surface === null && s1.arch === 'U' && s1.type === T_PART.name
    && s1.description === 'الفك العلوي — الأسنان 14، 15' && s1.cost === 500000 && s1.status === 'completed' && s1.treatment_key === T_PART.id && s1.currency === 'SYP' && s1.provider_id === 'd1' && s1.notes === 'ملاحظة';
  const dr = DB('teeth_status').filter(x => x.surface === 'DENTURE');
  r.partialSaveRows = ti.length === 1 && Array.isArray(ti[0].payload) && dr.length === 2 && dr.every(x => x.unit_id === s1.id && x.status === 'completed' && x.treatment_key === T_PART.id && x.provider_id === 'd1')
    && dr.map(x => x.tooth_num).sort().join() === '14,15' && ops('teeth_status', 'upsert').length === 0 && ops('teeth_status', 'delete').length === 0;
  r.partialSaveMoney = w.__REALLOC === 1 && w.eval('sessions.length') === 1 && w.eval('sessions[0].id') === s1.id && w.__AUDIT.length === 1 && w.__AUDIT[0].a === 'session.create';
  r.teethMapUntouched = JSON.stringify(w.eval('teethMap')) === tmBefore && w.SyDenture.has(14) && w.SyDenture.has(15) && !w.SyDenture.has(18);
  r.partialSaveUi = !$('toothModal').classList.contains('open') && /تم تسجيل جهاز متحرك جزئي \(أكريل\) — الفك العلوي — الأسنان 14، 15/.test(toasts()) && w.eval('pendingRegionalType') === null && !w.SyDenture.saveReady();
  r.completedPromptsMaterials = w.__MAT.length === 1 && w.__MAT[0].k === T_PART.id && w.__MAT[0].ids.length === 1 && w.__MAT[0].ids[0] === s1.id;

  /* ④ الرسم: السنُّ الصناعي والقاعدة بالمنظرين · التلميح · الشريط · الحالةُ بالشكل */
  const fsvg = n => doc.querySelector('.tooth-cell[data-tooth-cell="' + n + '"] svg.tooth-shape'), osvg = n => doc.querySelector('.occ-cell[data-occ-cell="' + n + '"] svg.tooth-shape');
  const L = (svg) => svg ? svg.querySelector('g.dent-layer') : null;
  /* v739: نصُّ الشريط بلا عقدة الضمّات (عقدةٌ مستقلة تُفحص وحدها) · طبقةُ السن القائم الإطباقية: صفيحةٌ بلا سنٍّ صناعي */
  const banTxt = () => { const c = $('dentureBanner').cloneNode(true); c.querySelectorAll('.dent-clasps').forEach(x => x.remove()); return c.textContent.trim(); };
  const chipTxt = el => { const c = el.cloneNode(true); c.querySelectorAll('.dent-clasps').forEach(x => x.remove()); return c.textContent.trim(); };
  const plateOnly = n => !!L(osvg(n)) && !!L(osvg(n)).querySelector('.dent-plate') && !L(osvg(n)).querySelector('.dent-tooth');
  r.paintFacial = !!L(fsvg(14)) && !!L(fsvg(14)).querySelector('path.dent-tooth') && !!L(fsvg(14)).querySelector('.dent-base') && !L(fsvg(14)).querySelector('pattern')
    && L(fsvg(14)).getAttribute('transform') === 'translate(0,210) scale(1,-1)' && L(fsvg(14)).getAttribute('pointer-events') === 'none' && L(fsvg(14)).getAttribute('data-dent-unit') === s1.id
    && L(fsvg(14)).querySelector('path.dent-tooth').getAttribute('fill') === T_PART.fill && L(fsvg(14)).querySelector('.dent-base').getAttribute('fill') === 'url(#dnb14)'
    && Array.from(L(fsvg(14)).querySelectorAll('linearGradient#dnb14 stop')).pop().getAttribute('stop-color') === T_PART.stroke   /* v739: المنجزُ تدرّجٌ ينتهي بلون إطار العلاج */
    && !!L(fsvg(15)) && !L(fsvg(16)) && !L(fsvg(13)) && fsvg(14).classList.contains('extract-ghost');
  r.paintOcclusal = !!L(osvg(14)) && !!L(osvg(14)).querySelector('path.dent-tooth') && !L(osvg(14)).getAttribute('transform') && !!L(osvg(15)) && !L(osvg(16));
  const tip = n => doc.querySelector('.tooth-cell[data-tooth-cell="' + n + '"] .tooth-tip .dent-tip'), otip = n => doc.querySelector('.occ-cell[data-occ-cell="' + n + '"] .tooth-tip .dent-tip');
  r.paintTips = !!tip(14) && /جهاز متحرك:/.test(tip(14).textContent) && tip(14).textContent.indexOf(T_PART.name) > -1 && !!otip(15) && !tip(16)
    && doc.querySelectorAll('.tooth-cell[data-tooth-cell="14"] .tooth-tip .dent-tip').length === 1;
  r.paintBanner = $('dentureBanner').style.display === 'flex' && /جهاز متحرك جزئي \(أكريل\) · الفك العلوي · سنّان$/.test(banTxt());
  w.SyDenture.paint(); r.paintIdempotent = fsvg(14).querySelectorAll('g.dent-layer').length === 1 && osvg(14).querySelectorAll('g.dent-layer').length === 1 && doc.querySelectorAll('.tooth-cell[data-tooth-cell="14"] .dent-tip').length === 1;
  /* الجارُ داخل الوحدة: القاعدةُ تمتدّ نحوه (الصفُّ يُرسم من اليمين إلى اليسار: 14 قبل 15 بالمصفوفة ⇒ 15 على يسار 14) */
  const bx = n => { const b = L(fsvg(n)).querySelector('.dent-base'); return [+b.getAttribute('data-x1'), +b.getAttribute('data-x2')]; };
  /* نصفُ فراغ الصف (4px من 60 ⇒ 3.33) + تراكبٌ 0.9 = 4.23 (v739: التعبئةُ مصمتة فالتراكبُ لا يغمّق)؛ والطرفُ الحرّ على 5/95 بزاويةٍ مدوّرة */
  r.baseBleedsTowardNeighbour = bx(14)[0] === -4.23 && bx(14)[1] === 95 && bx(15)[0] === 5 && bx(15)[1] === 104.23;
  const paintSt = (st) => { load([X(36), X(37), row(36, 'DENTURE', T_PART.id, st, 'u1'), row(37, 'DENTURE', T_PART.id, st, 'u1')]); w.renderTeeth();
    const g = L(fsvg(36)), o = L(osvg(36)), t = g.querySelector('path.dent-tooth'), b = g.querySelector('.dent-base');
    return { g, o, t, b, tipTxt: tip(36).textContent, ban: $('dentureBanner').textContent }; };
  const pl = paintSt('planned');
  r.plannedHatched = /^url\(#dn36\)$/.test(pl.t.getAttribute('fill')) && !!pl.g.querySelector('pattern#dn36') && /^url\(#dnb36\)$/.test(pl.b.getAttribute('fill')) && !!pl.g.querySelector('pattern#dnb36')
    && /^url\(#dno36\)$/.test(pl.o.querySelector('path.dent-tooth').getAttribute('fill')) && !pl.g.getAttribute('transform') && /مخطط/.test(pl.tipTxt) && /مخطط/.test(pl.ban);
  const eo = paintSt('existing_other');
  r.existingOtherDashed = eo.t.getAttribute('stroke-dasharray') === '2.2 2' && eo.t.getAttribute('fill') === T_PART.fill && +eo.t.getAttribute('fill-opacity') < 0.5 && eo.g.querySelector('.dent-edge').getAttribute('stroke-dasharray') === '2.2 2'
    && /color-mix\(in srgb, .+ 38%, var\(--dent-back/.test(eo.b.getAttribute('style'));   /* v739: القاعدةُ مصمتة — لونُها ممزوجٌ بأرضية المخطط بنسبة الحالة */
  const rf = paintSt('referred');
  r.referredDotted = rf.t.getAttribute('stroke-dasharray') === '1.6 2.4' && +rf.t.getAttribute('fill-opacity') < 0.2;
  const cp2 = paintSt('completed');
  r.completedSolid = cp2.t.getAttribute('fill') === T_PART.fill && !cp2.t.getAttribute('stroke-dasharray') && !cp2.g.querySelector('pattern') && !/مخطط|موجود/.test(cp2.tipTxt);
  /* الرابط: جهازٌ على 14 و24 ⇒ خطٌّ رابط على ما بينهما بلا سنٍّ صناعي، وخارج الطرفين لا شيء */
  load([X(14), X(24), row(14, 'DENTURE', T_PART.id, 'completed', 'u2'), row(24, 'DENTURE', T_PART.id, 'completed', 'u2')]); w.renderTeeth();
  const between = [13, 12, 11, 21, 22, 23];
  const cx = n => { const l = L(fsvg(n)).querySelector('.dent-conn'); return [l.getAttribute('data-x1'), l.getAttribute('data-x2')].join(); };
  r.connectorAcrossSpan = between.every(n => { const g = L(fsvg(n)); return !!g && !!g.querySelector('.dent-conn') && !g.querySelector('.dent-tooth') && !g.querySelector('.dent-base')
      && !g.querySelector('.dent-conn').getAttribute('opacity') && !!L(osvg(n)) && !!L(osvg(n)).querySelector('.dent-plate') && !L(osvg(n)).querySelector('.dent-tooth') && !tip(n); })
    && cx(13) === '-4.23,104.23' && cx(12) === '-4.23,104.23' && cx(22) === '-4.23,104.23'
    && !L(fsvg(15)) && !L(fsvg(25)) && !!L(fsvg(14)).querySelector('.dent-tooth') && !!L(fsvg(24)).querySelector('.dent-tooth')
    && w.SyDenture.units().length === 1 && w.SyDenture.units()[0].teeth.join() === '24,14';
  /* عبر الخط الناصف: فراغان + الخط (4+14+4 = 22px ⇒ نصفُه 18.33 + ε) — 21 يمين 11 بالمخطط */
  r.connectorBridgesMidline = cx(11) === '-4.23,121.33' && cx(21) === '-21.33,104.23' && bx(14)[1] === 95 && bx(14)[0] === 5 && bx(24)[0] === 5 && bx(24)[1] === 95;

  /* ④-ب v739 (M209 — قرارُ المالك 16–17/11/2026): الرسمُ الجديد والضمّات.
     اللثةُ منحنيةٌ متصلة · الواصلُ خلف الأسنان وأعرض · الجزئي بقاعدته إطباقياً والكاملُ أسنانٌ فقط · الضمّاتُ اقتراحٌ تلقائي
     (رباعي ≤ 4) والطبيبُ يضيف ويلغي · قائمتُه تُحفظ على صفوف الوحدة كلِّها. */
  const DR = (t, key, st, unit, clasps) => { const x = row(t, 'DENTURE', key, st, unit); if (clasps !== undefined) x.denture_clasps = clasps; return x; };
  const unitOf = id => w.SyDenture.units().find(u => u.id === id);
  const claspG = sv => sv ? sv.querySelector('g.dent-clasp') : null;
  const arm = sv => claspG(sv) ? claspG(sv).querySelector('.dent-clasp-arm') : null;
  /* (أ) v745 (المالك 17/11/2026: «الإنسية فقط»): سرجان محصوران (حالةُ البروتوتايب) ⇒ ضمّةٌ على الدعامة الإنسية لكلٍّ منهما (13 · 23) */
  load([14, 15, 16, 24, 25, 26].map(t => X(t)).concat([14, 15, 16, 24, 25, 26].map(t => DR(t, T_PART.id, 'completed', 'c1')))); w.renderTeeth();
  r.claspAutoBoundedMesialOnly = w.SyDenture.clasps(unitOf('c1')).slice().sort().join() === '13,23' && w.SyDenture.claspIsAuto(unitOf('c1')) === true
    && $('dentureBanner').querySelector('.dent-clasps').textContent === 'ضمّات: 13، 23' && !!claspG(fsvg(13)) && !!claspG(fsvg(23)) && !claspG(fsvg(17)) && !claspG(fsvg(27));
  /* الرسمُ بالطرفين (قائمةُ الطبيب 13 · 17 · 23 · 27) — ما بعده يفحص الضمّةَ الملاصقة من الجهتين */
  load([14, 15, 16, 24, 25, 26].map(t => X(t)).concat([14, 15, 16, 24, 25, 26].map(t => DR(t, T_PART.id, 'completed', 'c1', '13,17,23,27')))); w.renderTeeth();
  r.claspListBothEndsDrawn = w.SyDenture.clasps(unitOf('c1')).slice().sort().join() === '13,17,23,27' && w.SyDenture.claspIsAuto(unitOf('c1')) === false
    && $('dentureBanner').querySelector('.dent-clasps').textContent === 'ضمّات: 13، 17، 23، 27';
  r.claspDrawnBothViews = [13, 17, 23, 27].every(n => !!claspG(fsvg(n)) && !!claspG(fsvg(n)).querySelector('path.dent-wire') && claspG(fsvg(n)).getAttribute('data-dent-unit') === 'c1'
      && claspG(fsvg(n)).getAttribute('transform') === 'translate(0,210) scale(1,-1)' && !!claspG(osvg(n)) && !claspG(osvg(n)).getAttribute('transform') && !!claspG(osvg(n)).querySelector('path.dent-wire'))
    && !claspG(fsvg(12)) && !claspG(fsvg(18)) && !claspG(fsvg(14)) && !claspG(osvg(12));
  /* الضمّةُ الملاصقة تخرج من داخل قاعدة السرج المجاور (طرفُها على 5 من خليتها = -(6.66+5) من خلية السن، والذراعُ تبدأ داخلها بوحدةٍ ونصف) — لا «طايرة بالهوا» */
  r.claspAnchoredInSaddle = +arm(fsvg(13)).getAttribute('data-x0') === -13.16 && +arm(fsvg(17)).getAttribute('data-x0') === 113.16
    && +arm(fsvg(23)).getAttribute('data-x0') === 113.16 && +arm(fsvg(27)).getAttribute('data-x0') === -13.16
    && +arm(osvg(13)).getAttribute('data-x0') < 16.67 - 4.44 && +arm(osvg(17)).getAttribute('data-x0') > 83.33 + 4.44;
  /* الضمّةُ الملاصقة لا تمدّ الواصل: 17 و27 خارج امتداد الجهاز بلا طبقة؛ والواصلُ بين السرجين خلف الأسنان */
  r.adjacentClaspKeepsSpan = !L(fsvg(17)) && !L(fsvg(27)) && !L(osvg(17)) && !!L(fsvg(13)) && !!L(fsvg(13)).querySelector('.dent-conn') && !L(fsvg(13)).querySelector('.dent-base');
  r.connectorBehindTeeth = [13, 12, 11, 21, 22, 23].every(n => fsvg(n).firstElementChild === L(fsvg(n)) && osvg(n).firstElementChild === L(osvg(n)))
    && fsvg(14).lastElementChild === L(fsvg(14))
    && L(fsvg(12)).querySelector('.dent-conn').getAttribute('d') === 'M-4.23,69 L104.23,69 L104.23,83 L-4.23,83 L-4.23,69 Z';   /* صفيحةٌ بعرض 14 وحدة (كانت خطاً 3.2) */
  r.claspTipRow = doc.querySelectorAll('.tooth-cell[data-tooth-cell="13"] .tooth-tip .dent-tip-clasp').length === 1 && /ضمّة:/.test(doc.querySelector('.tooth-cell[data-tooth-cell="13"] .dent-tip-clasp').textContent)
    && doc.querySelectorAll('.occ-cell[data-occ-cell="13"] .tooth-tip .dent-tip-clasp').length === 1 && !doc.querySelector('.tooth-cell[data-tooth-cell="12"] .dent-tip-clasp');
  w.SyDenture.paint();
  r.claspPaintIdempotent = fsvg(13).querySelectorAll('g.dent-clasp').length === 1 && osvg(13).querySelectorAll('g.dent-clasp').length === 1 && fsvg(13).querySelectorAll('g.dent-layer').length === 1
    && doc.querySelectorAll('.tooth-cell[data-tooth-cell="13"] .dent-tip-clasp').length === 1 && fsvg(13).querySelectorAll('g.dent-fx').length === 1;
  /* اللثة: مسارٌ منحنٍ (لا مستطيل)، والحليمةُ بين الجارين على ارتفاعٍ واحد (15 يسار 14: يسارُ 14 = يمينُ 15) والطرفُ الحرّ مدوّر */
  const gb = n => L(fsvg(n)).querySelector('.dent-base');
  r.gumCurvedAndContinuous = !L(fsvg(14)).querySelector('rect') && gb(14).tagName.toLowerCase() === 'path' && / C[-\d.]+,/.test(gb(14).getAttribute('d')) && / Q[-\d.]+,/.test(gb(14).getAttribute('d'))
    && gb(14).getAttribute('data-pl') === gb(15).getAttribute('data-pr') && gb(15).getAttribute('data-pl') === gb(16).getAttribute('data-pr')
    && +gb(14).getAttribute('data-pl') === 49 && +gb(15).getAttribute('data-pl') === 47;   /* عنقُ 14 على 66 و15 على 64 و16 على 62 ⇒ الأدنى − 15 */
  /* خلايا الامتداد بلا فلتر CSS، وما فيها داخل مجموعة ظلٍّ واحدة؛ خارجها كما كان */
  r.spanCellsFlat = [16, 14, 13, 11, 21, 24].every(n => fsvg(n).classList.contains('dent-flat') && fsvg(n).querySelectorAll(':scope > g.dent-fx').length === 1 && fsvg(n).querySelector(':scope > g.dent-fx').getAttribute('filter') === 'url(#dfxf' + n + ')'
      && !!fsvg(n).querySelector('filter#dfxf' + n + ' feFlood.dent-fxc')   /* تعريفُ الفلتر داخل الـsvg نفسه: نسخةُ الطباعة ولقطةُ المسودة تحملانه */
      && osvg(n).classList.contains('dent-flat') && osvg(n).querySelector(':scope > g.dent-fx').getAttribute('filter') === 'url(#dfxo' + n + ')' && !!osvg(n).querySelector('filter#dfxo' + n))
    && !fsvg(17).classList.contains('dent-flat') && !fsvg(18).classList.contains('dent-flat') && !osvg(18).querySelector('g.dent-fx') && !fsvg(18).querySelector('filter')
    && doc.querySelector('.tooth-cell[data-tooth-cell="12"]').classList.contains('dent-in') && !doc.querySelector('.tooth-cell[data-tooth-cell="18"]').classList.contains('dent-in');
  /* الجزئي إطباقياً: قاعدةُ السرج خلف السن الصناعي، وطرفُها نحو السن القائم «conn» ونحو الطرف الحرّ «end» */
  const pl8 = n => L(osvg(n)).querySelector('.dent-plate');
  r.partialOcclusalBase = !!pl8(14) && !!L(osvg(14)).querySelector('.dent-tooth') && pl8(16).getAttribute('data-side') === 'end,join' && pl8(14).getAttribute('data-side') === 'join,conn'
    && pl8(12).getAttribute('data-side') === 'conn,conn' && !L(osvg(12)).querySelector('.dent-tooth');
  /* (ب) سرجان حرّان: الضمّةُ على السن الإنسي وحده (لا سنَّ خلف الفراغ) */
  load([48, 47, 46, 35, 36, 37, 38].map(t => X(t)).concat([47, 46, 35, 36, 37].map(t => DR(t, T_PMET.id, 'completed', 'c2')))); w.renderTeeth();
  r.claspAutoFreeEndMesialOnly = w.SyDenture.clasps(unitOf('c2')).slice().sort().join() === '34,45' && w.SyDenture.claspAuto(unitOf('c2')).slice().sort().join() === '34,45' && $('dentureBanner').querySelector('.dent-clasps').textContent === 'ضمّات: 34، 45'
    && !!claspG(fsvg(45)) && !claspG(fsvg(45)).getAttribute('transform') && !claspG(fsvg(44)) && w.SyDenture.claspOk(48) === false && w.SyDenture.claspOk(44) === true;
  /* (ج) أكثر من أربع: ثلاثةُ سروجٍ بكل جهة ⇒ إنسياتُها 13 · 15 · 17 (و23 · 25 · 27) ⇒ بكل جهةٍ الأبعدُ خلفاً والأبعدُ أماماً فقط (15 و25 يسقطان) */
  load([14, 16, 18, 24, 26, 28].map(t => X(t)).concat([14, 16, 18, 24, 26, 28].map(t => DR(t, T_PART.id, 'completed', 'c3')))); w.renderTeeth();
  r.claspAutoMaxFour = w.SyDenture.clasps(unitOf('c3')).slice().sort().join() === '13,17,23,27' && w.SyDenture.claspAuto(unitOf('c3')).length === 4;
  /* (ج-2) v745: الدعامةُ الإنسية قاطع ⇒ الوحشية بدلاً منها (12 ⇒ 13) · وإن كانت الوحشيةُ قاطعاً أيضاً فلا ضمّة (11) ·
     سرجٌ يعبر الخط الناصف بلا إنسية ⇒ طرفاه الوحشيّان ما لم يكونا قاطعين (11 · 12 · 21 · 22 ⇒ 13 · 23) · حالةُ صورة المالك (34 · 35 · 44 · 46 ⇒ 33 · 43 · 45) */
  const autoOf = (teeth, id) => { load(teeth.map(t => X(t)).concat(teeth.map(t => DR(t, T_PART.id, 'completed', id)))); w.renderTeeth(); return w.SyDenture.claspAuto(unitOf(id)).slice().sort().join(); };
  r.claspAutoIncisorToDistal = autoOf([12], 'i1') === '13' && autoOf([11], 'i2') === '' && autoOf([11, 12, 21, 22], 'i3') === '13,23' && autoOf([11, 21], 'i4') === ''
    && autoOf([42], 'i5') === '43' && autoOf([34, 35, 44, 46], 'i6') === '33,43,45' && autoOf([13, 14, 15, 16, 17], 'i7') === '18';
  /* (د) سنٌّ لا يحمل ضمّة: قلعُه مخطّط · مزروع · مفقود ⇒ لا اقتراحَ عليه */
  load([X(14), X(15), X(13, 'planned'), row(16, 'WHOLE', T_IMPL.id), DR(14, T_PART.id, 'completed', 'c4'), DR(15, T_PART.id, 'completed', 'c4')]); w.renderTeeth();
  r.claspAutoSkipsUnfitTeeth = w.SyDenture.clasps(unitOf('c4')).length === 0 && w.SyDenture.claspAuto(unitOf('c4')).length === 0 && w.SyDenture.claspOk(13) === false && w.SyDenture.claspOk(16) === false && w.SyDenture.claspOk(14) === false
    && !$('dentureBanner').querySelector('.dent-clasps') && !doc.querySelector('g.dent-clasp');
  /* (هـ) قائمةُ الطبيب تغلب الاقتراح، وتُنقّى مما لم يعد يحمل ضمّة؛ والفارغةُ = بلا ضمّات؛ وأولُ صفٍّ يحملها يكفي */
  load([X(14), X(15), DR(14, T_PART.id, 'completed', 'c5', '13,23,15,44'), DR(15, T_PART.id, 'completed', 'c5')]); w.renderTeeth();
  r.claspExplicitListWins = w.SyDenture.clasps(unitOf('c5')).slice().sort().join() === '13,23' && w.SyDenture.claspIsAuto(unitOf('c5')) === false && unitOf('c5').clasps === '13,23,15,44'
    && !claspG(fsvg(16)) && !!claspG(fsvg(13)) && !!claspG(fsvg(23));
  /* ضمّةٌ بعيدة: الواصلُ يمتدّ إليها وينتهي خلف سنّها (نصفُ خليته)، وذراعُها تخرج من الواصل (-2) لا من سرج */
  r.farClaspReachedByConnector = [13, 12, 11, 21, 22].every(n => !!L(fsvg(n)) && cx(n) !== null) && cx(23) === '-4.23,50' && +arm(fsvg(23)).getAttribute('data-x0') === -2
    && !L(fsvg(24)) && plateOnly(23) && plateOnly(22);
  load([X(14), X(15), DR(14, T_PART.id, 'completed', 'c6', ''), DR(15, T_PART.id, 'completed', 'c6', '')]); w.renderTeeth();
  r.claspExplicitEmpty = w.SyDenture.clasps(unitOf('c6')).length === 0 && w.SyDenture.claspIsAuto(unitOf('c6')) === false && !doc.querySelector('g.dent-clasp') && !$('dentureBanner').querySelector('.dent-clasps');
  /* (و) الحفظ: نقرةُ سنٍّ = تحديثٌ واحد لكل صفوف الوحدة بالقيمة نفسها (المخططُ يُعاد رسمُه) */
  load([X(14), X(15), DR(14, T_PART.id, 'completed', 'c7'), DR(15, T_PART.id, 'completed', 'c7')]); w.renderTeeth();
  const tg1 = await w.SyDenture.claspToggle(unitOf('c7'), 16);   /* الاقتراحُ 13 وحدها (الإنسية) + 16 */
  const cu = ops('teeth_status', 'update');
  r.claspToggleWritesAllUnitRows = tg1 === true && cu.length === 1 && Object.keys(cu[0].payload).join() === 'denture_clasps' && cu[0].payload.denture_clasps === '13,16'
    && cu[0].filters.some(f => f[0] === 'eq' && f[1] === 'surface' && f[2] === 'DENTURE') && cu[0].filters.some(f => f[0] === 'in' && f[1] === 'tooth_num' && f[2].join() === '14,15')
    && cu[0].filters.some(f => f[0] === 'eq' && f[1] === 'doctor_id') && cu[0].filters.some(f => f[0] === 'eq' && f[1] === 'patient_id')
    && DB('teeth_status').filter(x => x.surface === 'DENTURE').every(x => x.denture_clasps === '13,16') && DB('teeth_status').filter(x => x.surface !== 'DENTURE').every(x => x.denture_clasps === undefined)
    && unitOf('c7').clasps === '13,16' && !!claspG(fsvg(13)) && !!claspG(fsvg(16)) && ops('ledger_sessions', 'insert').length === 0 && w.__REALLOC === 0;
  const tg2 = await w.SyDenture.claspToggle(unitOf('c7'), 13);
  r.claspToggleRemoves = tg2 === true && unitOf('c7').clasps === '16' && !claspG(fsvg(13)) && !!claspG(fsvg(16)) && $('dentureBanner').querySelector('.dent-clasps').textContent === 'ضمّة: 16';
  const tg3 = await w.SyDenture.claspSave(unitOf('c7'), null);
  r.claspBackToAuto = tg3 === true && unitOf('c7').clasps === null && w.SyDenture.clasps(unitOf('c7')).slice().sort().join() === '13' && DB('teeth_status').filter(x => x.surface === 'DENTURE').every(x => x.denture_clasps === null);
  /* سنٌّ لا يحمل ضمّة لا يُضاف · فشلُ الكتابة لا يغيّر الخريطة · وضعُ القراءة والعرضُ التاريخي بلا كتابة */
  w.__OPS = []; const tgBad = await w.SyDenture.claspToggle(unitOf('c7'), 14);
  r.claspRefusesUnfitTooth = tgBad === false && w.__OPS.length === 0;
  w.__FAIL = (st) => (st.table === 'teeth_status' && st.op === 'update') ? 'boom' : null;
  const tgF = await w.SyDenture.claspToggle(unitOf('c7'), 13); w.__FAIL = null;
  r.claspFailureKeepsState = tgF === false && unitOf('c7').clasps === null && /تعذّر حفظ الضمّات: boom/.test(toasts()) && !!claspG(fsvg(13));
  w.__OPS = []; const subC = w.SyDentSub.blockReadOnly; w.SyDentSub.blockReadOnly = () => true;
  const tgRO = await w.SyDenture.claspToggle(unitOf('c7'), 13); w.SyDentSub.blockReadOnly = subC;
  w.eval('window.__historyMode = true'); const tgH = await w.SyDenture.claspToggle(unitOf('c7'), 13); w.eval('window.__historyMode = false');
  r.claspReadOnlyAndHistoryBlocked = tgRO === false && tgH === false && w.__OPS.length === 0 && unitOf('c7').clasps === null;
  /* (ز) الكامل: بلا ضمّات وبلا قاعدةٍ إطباقية (الأسنانُ وحدها كما كان — قرارُ المالك)، ولثتُه الوجهية منحنيةٌ متصلة عبر المنتصف */
  const FULL_L = [47, 46, 45, 44, 43, 42, 41, 31, 32, 33, 34, 35, 36, 37];
  load(FULL_L.map(t => X(t)).concat(FULL_L.map(t => DR(t, T_FULL.id, 'completed', 'c8')))); w.renderTeeth();
  r.fullDentureOcclusalTeethOnly = FULL_L.every(n => !!L(osvg(n)) && !!L(osvg(n)).querySelector('.dent-tooth') && !L(osvg(n)).querySelector('.dent-plate') && !osvg(n).classList.contains('dent-flat'))
    && w.SyDenture.clasps(unitOf('c8')).length === 0 && w.SyDenture.isPartialUnit(unitOf('c8')) === false && !doc.querySelector('g.dent-clasp') && !$('dentureBanner').querySelector('.dent-clasps');
  r.fullDentureGumAcrossMidline = FULL_L.every(n => !!gb(n) && fsvg(n).classList.contains('dent-flat')) && gb(41).getAttribute('data-pr') === gb(31).getAttribute('data-pl')
    && +gb(41).getAttribute('data-x2') === 121.33 && +gb(31).getAttribute('data-x1') === -21.33 && +gb(47).getAttribute('data-x1') === 5 && +gb(37).getAttribute('data-x2') === 95;
  /* الحالةُ بالشكل والتعبئةُ مصمتة: المخطّطُ تهشيرٌ خلفيتُه بلون أرضية المخطط (التراكبُ عند الوصلة لا يغمّق) */
  load([X(36), X(37), DR(36, T_PART.id, 'planned', 'c9'), DR(37, T_PART.id, 'planned', 'c9')]); w.renderTeeth();
  r.plannedBodyOpaqueHatch = !!L(fsvg(36)).querySelector('pattern#dnb36 rect[style*="--dent-back"]') && !gb(36).getAttribute('fill-opacity') && !!L(osvg(36)).querySelector('pattern#dnp36 rect[style*="--dent-back"]')
    && claspG(fsvg(35)).querySelector('path.dent-wire').getAttribute('stroke-dasharray') === '5 3';
  load([X(14), X(24), row(14, 'DENTURE', T_PART.id, 'completed', 'u2'), row(24, 'DENTURE', T_PART.id, 'completed', 'u2')]); w.renderTeeth();

  /* ⑤ الكامل: تأكيدُ الأسنان القائمة ثم تعليمُها مفقودة (ومحوُ صفوفها) + 14 صفاً + جلسةُ الفك */
  const lowerMissing = [47, 46, 45, 44, 43, 42, 41, 31, 32, 33].map(t => X(t));
  load(lowerMissing.concat([row(34, 'O', K), row(35, 'O', K, 'planned'), X(38), row(11, 'O', K)]));
  w.SyDenture.openPicker(T_FULL.id, T_FULL.name, null);
  r.fullPickerUi = $('dentTeethGrid').style.display === 'none' && doc.querySelectorAll('#regionalQuadChips [data-dent-arch]').length === 3 && /اختر فكاً/.test($('dentPickNote').textContent);
  w.dentArchToggle('L');
  r.fullNoteListsStanding = /الفك السفلي: أسنان قائمة بالمخطط \(4\): 34، 35، 36، 37 —/.test($('dentPickNote').textContent.replace(/\s+/g, ' '));
  w.__DIALOG_ANSWER = false; await w.SyDenture.confirmPick();
  r.confirmNamesDrawnTreatments = /على الأسنان 34، 35 علاجاتٌ مرسومة تُزال عن المخطط \(جلساتُها تبقى بالسجل\)/.test(w.__DIALOGS[0].message);
  r.fullConfirmCanCancel = w.__DIALOGS.length === 1 && /34، 35، 36، 37/.test(w.__DIALOGS[0].message) && $('regionalAreaModal').classList.contains('open') && !w.SyDenture.saveReady() && w.__OPS.length === 0;
  w.__DIALOG_ANSWER = true; await w.SyDenture.confirmPick();
  r.fullStep2 = /جهاز متحرك كامل — الفك السفلي — كامل$/.test($('toothStep2Title').textContent) && w.SyDenture.saveReady() && w.__OPS.length === 0;
  w.pickStatus('planned'); $('toothCost').value = '900000';
  await w.saveToothTreatment();
  const s5 = DB('ledger_sessions')[0] || {};
  const miss = DB('teeth_status').filter(x => x.surface === 'WHOLE' && ['34', '35', '36', '37'].indexOf(x.tooth_num) > -1);
  r.fullMarksMissing = miss.length === 4 && miss.every(x => x.treatment_key === 'extracted' && x.status === 'existing_other')
    && DB('teeth_status').filter(x => x.tooth_num === '34' || x.tooth_num === '35').every(x => x.surface === 'WHOLE' || x.surface === 'DENTURE')
    && w.eval('teethMap["34"].WHOLE') === 'extracted' && w.eval('teethMap["34"].__status.WHOLE') === 'existing_other' && w.eval('teethMap["34"].O') === undefined
    && DB('teeth_status').some(x => x.tooth_num === '11' && x.surface === 'O') && !DB('teeth_status').some(x => x.tooth_num === '38' && x.surface === 'DENTURE');
  const d5 = DB('teeth_status').filter(x => x.surface === 'DENTURE');
  r.fullSaveRows = d5.length === 14 && d5.every(x => x.unit_id === s5.id && x.status === 'planned') && s5.arch === 'L' && s5.description === 'الفك السفلي — كامل' && s5.status === 'planned' && s5.cost === 900000
    && DB('ledger_sessions').length === 1 && w.__MAT.length === 0 && /جهاز متحرك كامل · الفك السفلي · كامل · مخطط$/.test($('dentureBanner').textContent.trim());
  /* الموانع: فكٌّ فيه جسرٌ منجز (دعامةً ودمية) لا يقبل الكامل — والزرعةُ المنجزة ليست مانعاً (ج2-أ: جهازٌ فوق الزرعات) ولا القلعُ المخطّط (ج2-ج: جهازٌ فوري) */
  load([X(14), row(25, 'WHOLE', 'implant'), X(24, 'planned'), row(21, 'WHOLE', 'bridge', 'completed', 'u-b'), X(22), row(22, 'PONTIC', 'bridge', 'completed', 'u-b'), row(23, 'WHOLE', 'bridge', 'completed', 'u-b')]);
  w.SyDenture.openPicker(T_FULL.id, T_FULL.name, null); w.dentArchToggle('U');
  const blkNote = $('dentPickNote').textContent;
  await w.SyDenture.confirmPick();
  r.fullBlockers = /لا يقبل جهازاً كاملاً/.test(blkNote) && !/25 \(مزروع\)/.test(blkNote) && !/24 \(/.test(blkNote) && /21 \(ضمن جسر\)/.test(blkNote) && /22 \(ضمن جسر\)/.test(blkNote) && /23 \(ضمن جسر\)/.test(blkNote)
    && /لا يقبل جهازاً كاملاً/.test(toasts()) && w.__DIALOGS.length === 0 && w.__OPS.length === 0 && !w.SyDenture.saveReady();
  /* الفكّان معاً ⇒ جلستان ووحدتان بالسعر المدخل لكلٍّ */
  load(w.DENT_FULL_TEETH.U.concat(w.DENT_FULL_TEETH.L).map(t => X(t)));
  w.SyDenture.openPicker(T_FULL.id, T_FULL.name, null); w.dentArchBoth(); await w.SyDenture.confirmPick();
  $('toothCost').value = '700000'; await w.saveToothTreatment();
  const both = DB('ledger_sessions'), bd = DB('teeth_status').filter(x => x.surface === 'DENTURE');
  r.bothArchesTwoSessions = w.__DIALOGS.length === 0 && both.length === 2 && both[0].arch === 'U' && both[1].arch === 'L' && both.every(s => s.cost === 700000) && both[0].id !== both[1].id
    && bd.length === 28 && bd.filter(x => x.unit_id === both[0].id).length === 14 && bd.filter(x => x.unit_id === both[1].id).length === 14 && w.__REALLOC === 1 && w.SyDenture.units().length === 2
    && /جلسة لكل فك/.test(toasts());

  /* ⑥ الحالات: «موجود مسبقاً» صفوفٌ بلا جلسة · «مراقبة» مرفوضة بصفر كتابة */
  const two = [X(46), X(47)];
  load(two); w.SyDenture.openPicker(T_PART.id, T_PART.name, null); await w.SyDenture.confirmPick(); w.pickStatus('existing_other'); await w.saveToothTreatment();
  const e6 = DB('teeth_status').filter(x => x.surface === 'DENTURE');
  r.existingNoLedger = DB('ledger_sessions').length === 0 && ops('ledger_sessions', 'insert').length === 0 && e6.length === 2 && e6.every(x => x.status === 'existing_other' && /^[0-9a-f-]{36}$/.test(x.unit_id))
    && e6[0].unit_id === e6[1].unit_id && w.__REALLOC === 0 && w.__AUDIT.length === 1 && w.__AUDIT[0].a === 'chart.mark' && /الأسنان 46، 47: /.test(w.__AUDIT[0].d.description) && /سُجّل جهاز متحرك جزئي/.test(toasts());
  load(two); w.SyDenture.openPicker(T_PART.id, T_PART.name, null); await w.SyDenture.confirmPick(); w.pickStatus('condition'); await w.saveToothTreatment();
  r.conditionRejected = w.__OPS.length === 0 && /«مراقبة» لا تُسجَّل لجهازٍ متحرك/.test(toasts()) && !w.SyDenture.has(46) && $('toothModal').classList.contains('open');
  /* زرّ «حفظ + إرسال لمخبر»: الجلسةُ تُسلَّم لطلب المخبر بوصف الأسنان */
  w.pickStatus('planned'); await w.saveRegionalAndOpenLab();
  r.labHandoff = w.__LAB.length === 1 && w.__LAB[0].session_id === DB('ledger_sessions')[0].id && w.__LAB[0].treatment_key === T_PART.id && w.__LAB[0].draft === true && /^الفك السفلي — الأسنان 46، 47/.test(w.__LAB[0].notes);

  /* ⑦ فشلُ الرسم ⇒ الجلسةُ تُسحب ولا يبقى نصفُ حفظ (صفٌّ قائم بالقاعدة لا يراه هذا الجهاز) */
  load(two); w.SyDenture.openPicker(T_PART.id, T_PART.name, null); await w.SyDenture.confirmPick();
  w.__DB.teeth_status.push(row(46, 'DENTURE', T_FULL.id, 'completed', 'other-device'));
  await w.saveToothTreatment();
  r.rollbackOnRowsFailure = DB('ledger_sessions').length === 0 && ops('ledger_sessions', 'insert').length === 1 && ops('ledger_sessions', 'delete').length === 1 && w.eval('sessions.length') === 0
    && DB('teeth_status').filter(x => x.surface === 'DENTURE').length === 1 && DB('teeth_status').filter(x => x.surface === 'DENTURE')[0].unit_id === 'other-device'
    && !w.SyDenture.has(47) && w.__REALLOC === 0 && /تعذّر حفظ الجهاز على المخطط/.test(toasts());
  r.failureKeepsStepForRetry = w.SyDenture.saveReady() === true && $('toothModal').classList.contains('open') && w.eval('pendingRegionalType') === 'arch';
  w.__DB.teeth_status = w.__DB.teeth_status.filter(x => x.unit_id !== 'other-device'); await w.saveToothTreatment();
  r.retryAfterFailureSaves = DB('ledger_sessions').length === 1 && DB('teeth_status').filter(x => x.surface === 'DENTURE' && x.unit_id === DB('ledger_sessions')[0].id).length === 2 && !w.SyDenture.saveReady() && !$('toothModal').classList.contains('open');
  /* تغيّرُ المخطط بين المنتقي والحفظ ⇒ رفضٌ بصفر كتابة */
  load(two); w.SyDenture.openPicker(T_PART.id, T_PART.name, null); await w.SyDenture.confirmPick();
  w.SyDenture.take(row(47, 'DENTURE', T_FULL.id, 'completed', 'u-x'));
  await w.saveToothTreatment();
  r.revalidatesAtSave = w.__OPS.length === 0 && /تغيّر المخطط — السن 47: عليه جهاز متحرك مسجّل/.test(toasts());

  /* ⑧ سياقٌ متروك لا يخطف حفظَ مسارٍ آخر */
  load(two); w.SyDenture.openPicker(T_PART.id, T_PART.name, null); await w.SyDenture.confirmPick();
  const readyA = w.SyDenture.saveReady();
  w.pickToothTreatment(T_ARCH.id, T_ARCH.name);
  const afterArch = w.SyDenture.saveReady();
  w.eval('pendingRegionalArches = ["U"];'); w.confirmRegionalAreaPick(); await w.saveToothTreatment();
  r.stalePendingNeverSaves = readyA === true && afterArch === false && ops('teeth_status', 'insert').length === 0 && DB('ledger_sessions').length === 1 && DB('ledger_sessions')[0].type === T_ARCH.name
    && $('regionalAreaModal').classList.contains('sy-m-sm') && $('dentPickBox').style.display === 'none';
  load(two); w.SyDenture.openPicker(T_PART.id, T_PART.name, null);
  const openedMd = $('regionalAreaModal').classList.contains('sy-m-md') && $('dentPickBox').style.display !== 'none';
  w.closeModal('regionalAreaModal');   /* إلغاءٌ بلا متابعة */
  w.pickToothTreatment(T_ARCH.id, T_ARCH.name);
  r.cancelledPickerRestoresRegionalModal = openedMd && $('regionalAreaModal').classList.contains('open') && $('regionalAreaModal').classList.contains('sy-m-sm') && !$('regionalAreaModal').classList.contains('sy-m-md')
    && $('dentPickBox').style.display === 'none' && !w.SyDenture.pickerActive() && doc.querySelectorAll('#regionalQuadChips [data-dent-arch]').length === 0 && doc.querySelectorAll('#regionalQuadChips button').length === 3;
  w.closeModal('regionalAreaModal');
  load(two); w.SyDenture.openPicker(T_PART.id, T_PART.name, null); await w.SyDenture.confirmPick();
  w.eval('currentTooth = 36;'); const r1 = w.SyDenture.saveReady(); w.eval('currentTooth = null; window.__batchMode = true;'); const r2 = w.SyDenture.saveReady(); w.eval('window.__batchMode = false;');
  r.saveReadyNeedsItsOwnStep = r1 === false && r2 === false && w.SyDenture.saveReady() === true;
  w.SyDenture.clearPending();

  /* ⑨ الإزالة: زرٌّ بنافذة أيّ سنٍّ يعوّضه · تُحذف صفوفُ الوحدة وحدها · السؤالُ عن الجلسة المخطّطة */
  const unitRows = [X(14), X(15), X(26), row(14, 'DENTURE', T_PART.id, 'planned', 'sess-9'), row(15, 'DENTURE', T_PART.id, 'planned', 'sess-9'), row(26, 'DENTURE', T_FULL.id, 'completed', 'u-keep')];
  const unitSess = [{ id: 'sess-9', patient_id: 'pat-1', type: T_PART.name, description: 'الفك العلوي — الأسنان 14، 15', cost: 400000, status: 'planned', tooth_num: null, arch: 'U', treatment_key: T_PART.id, date: '2026-11-01' }];
  load(unitRows, unitSess); w.renderTeeth();
  await w.openToothModal(15, 'WHOLE');
  const sp = $('toothOptsContainer').innerHTML;
  const dIds = allowed();
  await w.openToothModal(26, 'WHOLE'); const sp26 = $('toothOptsContainer').innerHTML;
  /* v749: «إلغاء القلع» على سنٍّ يعوّضه جهاز يرفض دائماً («أزل الجهاز أولاً») ⇒ لا يُعرض؛ زرُّ إزالة الجهاز وحده */
  r.removeButtonOnDentureTooth = /onclick="dentRemoveUnit\(15\)"/.test(sp) && /إزالة «جهاز متحرك جزئي \(أكريل\)»/.test(sp) && !/undoExtraction\(15\)/.test(sp) && !/clearToothStatus\(\)/.test(sp) && !/undoExtraction\(26\)/.test(sp26)
    && /onclick="dentRemoveUnit\(26\)"/.test(sp26) && /إزالة «جهاز متحرك كامل»/.test(sp26);
  /* ج2-أ: على سنٍّ يعوّضه جهاز تُعرض الزرعةُ والجسر (بديلٌ بالخطة أو زرعةٌ تحت الجهاز) — حافظُ المسافة وحده يبقى مرفوضاً */
  r.dentureToothOffersImplantAndBridge = dIds.indexOf('implant') > -1 && dIds.indexOf('bridge') > -1 && dIds.indexOf('pedo-spacer') === -1 && dIds.indexOf('socket-dressing') > -1 && dIds.indexOf(T_PART.id) > -1 && dIds.indexOf(T_FULL.id) > -1;
  await w.dentRemoveUnit(15);
  const delOp = ops('teeth_status', 'delete')[0] || { filters: [] };
  r.removeUnitRows = w.__DIALOGS.length === 2 && /إزالة «جهاز متحرك جزئي \(أكريل\)» \(الفك العلوي — الأسنان 14، 15\)/.test(w.__DIALOGS[0].message) && w.__DIALOGS[0].danger === true
    && /نسألك عن حذف العلاجات المخطّطة/.test(w.__DIALOGS[0].message)
    && delOp.filters.some(f => f[0] === 'eq' && f[1] === 'surface' && f[2] === 'DENTURE') && delOp.filters.some(f => f[0] === 'in' && f[1] === 'tooth_num' && f[2].join() === '14,15')
    && DB('teeth_status').filter(x => x.surface === 'DENTURE').length === 1 && DB('teeth_status').filter(x => x.surface === 'DENTURE')[0].tooth_num === '26'
    && DB('teeth_status').filter(x => x.surface === 'WHOLE').length === 3 && !w.SyDenture.has(14) && w.SyDenture.has(26);
  r.removeAsksAboutSession = /جهاز متحرك جزئي \(أكريل\) \/ الفك العلوي — الأسنان 14، 15/.test(w.__DIALOGS[1].message) && w.__DELS.join() === 'sess-9' && /تمت إزالة جهاز متحرك جزئي/.test(toasts());
  load(unitRows, unitSess); w.__DIALOG_ANSWER = false; await w.dentRemoveUnit(14);
  r.removeCancelKeepsAll = w.__OPS.length === 0 && w.SyDenture.has(14) && w.__DELS.length === 0;
  load(unitRows, unitSess); w.__FAIL = (st) => (st.table === 'teeth_status' && st.op === 'delete') ? 'network' : null; await w.dentRemoveUnit(14);
  r.removeFailureIsLoud = w.SyDenture.has(14) && w.__DIALOGS.length === 1 && /لم تُحفظ الإزالة/.test(toasts());

  /* ⑩ خطّافا الجلسة: الإنجازُ يقلب صفوفَ وحدتها · حذفُ المخطّطة يزيل رسمَها · المنجزةُ يبقى رسمُها */
  load(unitRows, unitSess);
  const c1 = await w.SyDenture.onSessionComplete(unitSess[0]);
  r.completeFlipsUnit = c1 === true && DB('teeth_status').filter(x => x.unit_id === 'sess-9').every(x => x.status === 'completed') && w.SyDenture.map()['14'].st === 'completed'
    && DB('teeth_status').find(x => x.tooth_num === '26' && x.surface === 'DENTURE').status === 'completed' && ops('teeth_status', 'update').length === 1
    && (await w.SyDenture.onSessionComplete({ id: 'sess-none', patient_id: 'pat-1' })) === false;
  load(unitRows, unitSess);
  const d1 = await w.SyDenture.onSessionDeleted(unitSess[0]);
  r.deletePlannedRemovesDrawing = d1 === true && DB('teeth_status').filter(x => x.surface === 'DENTURE').length === 1 && !w.SyDenture.has(14) && !w.SyDenture.has(15) && w.SyDenture.has(26);
  const doneRows = unitRows.map(x => x.unit_id === 'sess-9' ? Object.assign({}, x, { status: 'completed' }) : x), doneSess = [Object.assign({}, unitSess[0], { status: 'completed' })];
  load(doneRows, doneSess);
  r.deleteCompletedKeepsDrawing = (await w.SyDenture.onSessionDeleted(doneSess[0])) === false && w.__OPS.length === 0 && w.SyDenture.has(14);

  /* ⑪ الحرّاس: إلغاءُ القلع · الزرعة/الجسر (الكتابة) · الفحص الأولي · التحديد المتعدد */
  load(unitRows, unitSess);
  await w.undoExtraction(14);
  r.undoExtractionBlocked = w.__OPS.length === 0 && w.__DIALOGS.length === 0 && /السن 14 يعوّضه جهاز متحرك — أزل الجهاز أولاً/.test(toasts()) && w.eval('teethMap["14"].WHOLE') === 'extracted';
  /* ج2-أ: الزرعةُ تُكتب على سنٍّ يعوّضه جهاز — المحوُ المسبق يستثني صفَّ الجهاز فيتعايشان */
  w.eval('currentTooth = 14; currentSurface = "WHOLE"; pendingToothStatus = "implant"; pendingToothLabel = "زراعة"; pendingTreatStatus = "planned";');
  const spI = await w.persistSpecialTreatment();
  r.implantWriteKeepsDentureRow = !!spI && spI.blocked !== true && DB('teeth_status').filter(x => x.surface === 'DENTURE').length === 3 && w.SyDenture.has(14)
    && ops('teeth_status', 'delete').length >= 1 && ops('teeth_status', 'delete').every(o => o.filters.some(f => f[0] === 'neq' && f[1] === 'surface' && f[2] === 'DENTURE'));
  /* ج2-أ: جسرٌ تعبر وحدتُه سناً يعوّضه جهاز — الدميةُ بسطح PONTIC وصفُّ الجهاز باقٍ؛ الخليةُ ترسم القاعدةَ وحدها فوق الدمية */
  load([X(35), X(36), row(36, 'DENTURE', T_PART.id, 'completed', 'u1')]);
  w.eval('currentTooth = 35; currentSurface = "WHOLE"; pendingToothStatus = "bridge"; pendingToothLabel = "جسر"; pendingTreatStatus = "planned"; pendingBridgeExtra = { mesial: 0, distal: 0 };');
  const spN = await w.persistSpecialTreatment(); w.renderTeeth();
  const g36 = L(fsvg(36));
  r.bridgeMayCrossDentureTooth = !!spN && spN.handled === true && DB('teeth_status').some(x => x.tooth_num === '36' && x.surface === 'PONTIC') && DB('teeth_status').some(x => x.tooth_num === '36' && x.surface === 'DENTURE')
    && DB('teeth_status').some(x => x.tooth_num === '36' && x.surface === 'WHOLE' && x.treatment_key === 'extracted') && w.SyDenture.has(36)
    && doc.querySelector('.tooth-cell[data-tooth-cell="36"]').classList.contains('pontic-cell') && !!g36 && !!g36.querySelector('.dent-base') && !g36.querySelector('path.dent-tooth') && plateOnly(36) && !!tip(36);
  /* إزالةُ الجسر عن سنٍّ يعوّضه جهاز تمرّ (ليست إلغاءَ قلع): الدمى تُحذف والقلعُ والجهازُ باقيان */
  await w.undoExtraction(36);
  r.bridgeRemovalPassesOnDentureTooth = w.__DIALOGS.length === 2 && w.__DIALOGS[0].title === 'الجسر فوق جهاز متحرك' && /إزالة الجسر فقط/.test((w.__DIALOGS[1] || {}).message || '') && !DB('teeth_status').some(x => x.surface === 'PONTIC' || x.treatment_key === 'bridge')
    && DB('teeth_status').some(x => x.tooth_num === '36' && x.surface === 'WHOLE' && x.treatment_key === 'extracted') && DB('teeth_status').some(x => x.tooth_num === '36' && x.surface === 'DENTURE') && w.SyDenture.has(36);
  load([X(35)]); w.eval('currentTooth = 35; currentSurface = "WHOLE"; pendingToothStatus = "bridge"; pendingToothLabel = "جسر"; pendingTreatStatus = "planned"; pendingBridgeExtra = { mesial: 0, distal: 0 };');
  const spOk = await w.persistSpecialTreatment();
  r.bridgeWithoutDentureStillWorks = !!spOk && spOk.handled === true && DB('teeth_status').some(x => x.tooth_num === '35' && x.surface === 'PONTIC');
  /* «سليم» لا يعيد سناً يعوّضه جهازٌ قائماً */
  load(unitRows, unitSess); w.eval('currentTooth = 14; currentSurface = "WHOLE";'); await w.clearToothStatus();
  r.clearToothGuard = w.__OPS.length === 0 && w.eval('teethMap["14"].WHOLE') === 'extracted' && /السن 14 يعوّضه جهاز متحرك/.test(toasts());
  load(unitRows, unitSess);
  w.eval('currentTooth = null; currentSurface = null;');
  const eaI = w.examAllowed(14, T_IMPL), eaB = w.examAllowed(15, T_BRDG), baI = w.batchAllowed(14, T_IMPL, 'WHOLE'), eaFree = w.examAllowed(26, T_IMPL);
  load([X(14)]); const eaOk = w.examAllowed(14, T_IMPL), baOk = w.batchAllowed(14, T_IMPL, 'WHOLE');
  /* ج2-أ: الفحصُ الأولي والتحديدُ المتعدد يقبلان الزرعةَ والجسر على سنٍّ يعوّضه جهاز (زرعاتٌ قائمة تحت جهازٍ قائم) */
  r.examBatchAllowOnDentureTooth = eaI.ok === true && eaB.ok === true && baI.ok === true && eaFree.ok === true && eaOk.ok === true && baOk.ok === true;

  /* ⑪-ب ج2-أ — التعايش: المخطّطُ (زرعة/دمية جسر) يقبل الجهازَ بديلاً بنقرةٍ صريحة · المنجزُ لا يعوّضه الجزئي */
  const altRows = [X(35), row(36, 'WHOLE', 'implant', 'planned'), row(46, 'WHOLE', 'implant'), X(33), row(33, 'PONTIC', 'bridge', 'planned', 'u-pb'), row(32, 'WHOLE', 'bridge', 'planned', 'u-pb'), row(34, 'WHOLE', 'bridge', 'planned', 'u-pb')];
  load(altRows); w.SyDenture.openPicker(T_PART.id, T_PART.name, { arch: 'L' });
  const altNote = $('dentPickNote').textContent.replace(/\s+/g, ' ');
  r.plannedSitesSelectableNotPreselected = cell(35).classList.contains('dent-on') && cell(36).classList.contains('dent-miss') && cell(36).classList.contains('dent-alt') && /زرعة مخطّطة — الجهاز فوقها أو بديل عنها/.test(cell(36).getAttribute('title'))
    && cell(33).classList.contains('dent-alt') && !cell(33).classList.contains('dent-on') && /دمية جسر مخطّط — الجهاز بديل/.test(cell(33).getAttribute('title'))
    && cell(46).classList.contains('dent-on') && cell(46).classList.contains('dent-onimp') && cell(32).classList.contains('dent-off') && /ضمن جسر/.test(cell(32).getAttribute('title'))
    && !cell(35).classList.contains('dent-alt') && /الأسنان 33، 36 عليها زرعة أو جسر مخطّط — انقرها لتدخل بالجهاز\./.test(altNote);
  w.dentToothToggle(46);   /* ج6: تُستبعد هنا — المقصودُ البديلُ عن الزرعة المخطّطة */
  w.dentToothToggle(36); const alt36On = cell(36).classList.contains('dent-on') && !cell(36).classList.contains('dent-alt');
  await w.SyDenture.confirmPick(); w.pickStatus('planned'); $('toothCost').value = '300000'; await w.saveToothTreatment(); w.renderTeeth();
  const aD = DB('teeth_status').filter(x => x.surface === 'DENTURE'), aS = DB('ledger_sessions')[0] || {};
  r.dentureAsAlternativeToPlannedImplant = alt36On && aD.length === 2 && aD.map(x => x.tooth_num).sort().join() === '35,36' && aD.every(x => x.unit_id === aS.id && x.status === 'planned')
    && DB('teeth_status').some(x => x.tooth_num === '36' && x.surface === 'WHOLE' && x.treatment_key === 'implant' && x.status === 'planned') && w.eval('teethMap["36"].WHOLE') === 'implant'
    && aS.description === 'الفك السفلي — الأسنان 35، 36' && ops('teeth_status', 'delete').length === 0 && ops('teeth_status', 'upsert').length === 0;
  /* v719 — الرسم: الجهازُ يركب على الزرعة ⇒ تاجُها يُخفى وبرغيُّها يبقى، وسنُّ الجهاز يُرسم فوقه بالمنظرين (والإطباقيُّ بلا رسم الزرعة)؛ عنوانُ الخلية يسمّي الجهاز */
  const c36 = doc.querySelector('.tooth-cell[data-tooth-cell="36"]');
  w.SyDenture.paint();
  const crown36 = fsvg(36).querySelectorAll('path[clip-path^="url(#cclip"]'), occKids36 = Array.from(osvg(36).children).filter(c => !/^(defs|title)$/i.test(c.tagName) && !c.classList.contains('dent-layer'));
  r.dentureToothOverImplantFixture = c36.classList.contains('implant-cell') && !!L(fsvg(36)) && !!L(fsvg(36)).querySelector('.dent-base') && !!L(fsvg(36)).querySelector('path.dent-tooth')
    && crown36.length === 1 && crown36[0].getAttribute('display') === 'none' && !!fsvg(36).querySelector('path[fill^="url(#sgim36"]') && fsvg(36).querySelector('path[fill^="url(#sgim36"]').getAttribute('display') !== 'none'
    && !!L(osvg(36)) && !!L(osvg(36)).querySelector('path.dent-tooth') && osvg(36).querySelectorAll('g.dent-layer').length === 1 && occKids36.length > 0 && occKids36.every(c => c.getAttribute('display') === 'none')
    && Array.from(fsvg(46).querySelectorAll('path[clip-path^="url(#cclip"]')).every(p => p.getAttribute('display') !== 'none') && !L(fsvg(46))
    && !!L(fsvg(35)).querySelector('path.dent-tooth') && !!L(osvg(35)) && fsvg(36).querySelectorAll('g.dent-layer').length === 1
    && (c36.getAttribute('title').match(/جهاز متحرك: /g) || []).length === 1 && c36.getAttribute('title').indexOf(T_PART.name) > -1
    && !/جهاز متحرك/.test(doc.querySelector('.tooth-cell[data-tooth-cell="46"]').getAttribute('title'));

  /* جهازٌ فوق الزرعات: الكاملُ يُسجَّل على فكٍّ فيه زرعاتٌ منجزة — بلا سؤال، والزرعاتُ لا تُمسّ */
  const ovRows = w.DENT_FULL_TEETH.U.filter(t => t !== 13 && t !== 23).map(t => X(t)).concat([row(13, 'WHOLE', 'implant'), row(23, 'WHOLE', 'implant')]);
  load(ovRows); const ovMap = JSON.stringify(w.eval('teethMap'));
  w.SyDenture.openPicker(T_FULL.id, T_FULL.name, null); w.dentArchToggle('U');
  const ovNote = $('dentPickNote').textContent.replace(/\s+/g, ' ');
  await w.SyDenture.confirmPick(); $('toothCost').value = '900000'; await w.saveToothTreatment(); w.renderTeeth();
  const ovD = DB('teeth_status').filter(x => x.surface === 'DENTURE');
  r.overdentureOnCompletedImplants = /الفك العلوي: جهاز فوق الزرعات — الزرعات 13، 23 تبقى كما هي تحت الجهاز/.test(ovNote) && !/لا يقبل جهازاً كاملاً/.test(ovNote) && w.__DIALOGS.length === 0
    && ovD.length === 14 && ovD.some(x => x.tooth_num === '13') && ovD.some(x => x.tooth_num === '23') && DB('ledger_sessions').length === 1 && DB('ledger_sessions')[0].description === 'الفك العلوي — كامل'
    && DB('teeth_status').filter(x => x.treatment_key === 'implant').length === 2 && JSON.stringify(w.eval('teethMap')) === ovMap
    && !!L(fsvg(13)).querySelector('.dent-base') && !!L(fsvg(13)).querySelector('path.dent-tooth') && fsvg(13).querySelector('path[clip-path^="url(#cclip"]').getAttribute('display') === 'none' && !!L(osvg(13)) && !!L(fsvg(14)).querySelector('path.dent-tooth');
  /* «سليم» لا يزيل زرعةً تحت جهاز (كان سيترك السن قائماً تحته) — زرُّ «إزالة الزراعة» يعيده مفقوداً والجهازُ باقٍ */
  w.__OPS = []; w.__TOASTS.length = 0; w.eval('currentTooth = 13; currentSurface = "WHOLE";'); await w.clearToothStatus();
  const clrImp = w.__OPS.length === 0 && /السن 13 يعوّضه جهاز متحرك — أزل الزرعة من زرّ «إزالة الزراعة»/.test(toasts()) && w.eval('teethMap["13"].WHOLE') === 'implant';
  await w.removeImplant(13);
  r.implantUnderDentureRemovedToMissing = clrImp && DB('teeth_status').some(x => x.tooth_num === '13' && x.surface === 'WHOLE' && x.treatment_key === 'extracted')
    && !DB('teeth_status').some(x => x.tooth_num === '13' && x.treatment_key === 'implant') && DB('teeth_status').filter(x => x.surface === 'DENTURE').length === 14 && w.SyDenture.has(13) && w.eval('isExtracted(13)') === true;
  /* restoreMissing (حذفُ جلسة الزرعة بملف الصفحة يستدعيه): سنٌّ عليه جهاز وبلا صفّ WHOLE يعود مفقوداً — وغيرُه لا يُمسّ */
  load([X(14), row(14, 'DENTURE', T_PART.id, 'completed', 'u1'), row(15, 'DENTURE', T_PART.id, 'completed', 'u1'), row(16, 'O', K)]);
  const rm15 = await w.SyDenture.restoreMissing(15), rm14 = await w.SyDenture.restoreMissing(14), rm16 = await w.SyDenture.restoreMissing(16);
  r.restoreMissingOnlyBareDentureTooth = rm15 === true && rm14 === false && rm16 === false && ops('teeth_status', 'upsert').length === 1 && w.__OPS.length === 1
    && DB('teeth_status').some(x => x.tooth_num === '15' && x.surface === 'WHOLE' && x.treatment_key === 'extracted' && x.status === 'completed') && w.eval('isExtractionDone(15)') === true
    && !DB('teeth_status').some(x => x.tooth_num === '16' && x.surface === 'WHOLE');
  /* الفحصُ الأولي: زرعةٌ قائمة تُختم على سنٍّ يعوّضه جهاز؛ والنقرةُ الثانية (إلغاءُ الختم) تعيده مفقوداً لا قائماً */
  load([X(36), X(37), row(36, 'DENTURE', T_PART.id, 'existing_other', 'u1'), row(37, 'DENTURE', T_PART.id, 'existing_other', 'u1')]);
  w.eval('window.__examMode = true; examStatus = "existing_other"; examSelectedKey = "implant"; examCount = 0; examUndoStack = [];');
  await w.examStamp(36, 'WHOLE');
  const stI = DB('teeth_status').some(x => x.tooth_num === '36' && x.treatment_key === 'implant' && x.status === 'existing_other') && DB('teeth_status').filter(x => x.surface === 'DENTURE').length === 2 && w.eval('isImplant(36)') === true;
  w.eval('examUndoStack = [];');   /* زرعةٌ مسجَّلة من قبل هذه الجلسة — لا لقطةَ تعيد القلع، فيُكتب */
  await w.examStamp(36, 'WHOLE');
  r.examImplantUnderDentureAndUnstamp = stI && !DB('teeth_status').some(x => x.treatment_key === 'implant') && DB('teeth_status').some(x => x.tooth_num === '36' && x.surface === 'WHOLE' && x.treatment_key === 'extracted')
    && DB('teeth_status').filter(x => x.surface === 'DENTURE').length === 2 && w.eval('isExtracted(36)') === true && w.eval('isImplant(36)') === false;
  w.eval('window.__examMode = false; examSelectedKey = null; currentTooth = null; currentSurface = null;');

  /* ⑪-ج ج2-ب — بدائلُ الجهاز وتبديلُه: جهازٌ ثانٍ على أسنانٍ يعوّضها جهازٌ مرسوم = جلسةٌ معلّقة تحمل أسنانَها (unit_teeth) */
  const sA = { id: 'sess-A', doctor_id: 'doc-1', patient_id: 'pat-1', type: T_PART.name, description: 'الفك السفلي — الأسنان 35، 36', cost: 400000, status: 'planned', tooth_num: null, arch: 'L', treatment_key: T_PART.id, unit_teeth: '35,36', date: '2026-11-01', created_at: '2026-11-01T10:00:00Z' };
  const rowsA = [X(35), X(36), row(35, 'DENTURE', T_PART.id, 'planned', 'sess-A'), row(36, 'DENTURE', T_PART.id, 'planned', 'sess-A')];
  const S = (expr) => w.eval(expr);
  /* (١) مخطّطٌ فوق مخطّط = بديل: لا صفوف · وسمٌ أ/ب · الشريطُ والتلميح يسمّيانه */
  load(rowsA, [sA]); w.renderTeeth(); w.SyDenture.openPicker(T_PMET.id, T_PMET.name, { arch: 'L' });
  const ovNoteP = $('dentPickNote').textContent.replace(/\s+/g, ' ');
  r.overTeethSelectableNotPreselected = cell(35).classList.contains('dent-miss') && cell(35).classList.contains('dent-alt') && !cell(35).classList.contains('dent-on')
    && /عليه جهاز مسجّل — الجديد بديل أو تبديل/.test(cell(35).getAttribute('title')) && /الأسنان 35، 36 عليها جهاز مسجّل — انقرها ليُسجَّل الجديد بديلاً عنه \(مخطّط\) أو تبديلاً له/.test(ovNoteP);
  w.dentToothToggle(35); w.dentToothToggle(36); await w.SyDenture.confirmPick(); w.pickStatus('planned'); $('toothCost').value = '600000'; await w.saveToothTreatment(); w.renderTeeth();
  const bS = DB('ledger_sessions').find(x => x.treatment_key === T_PMET.id) || {};
  r.altDentureIsLedgerOnly = ops('ledger_sessions', 'insert').length === 1 && bS.unit_teeth === '35,36' && bS.tooth_num === null && bS.arch === 'L' && bS.status === 'planned'
    && ops('teeth_status', 'insert').length === 0 && ops('teeth_status', 'delete').length === 0 && DB('teeth_status').filter(x => x.surface === 'DENTURE').every(x => x.unit_id === 'sess-A')
    && w.SyDenture.pendingSessions().length === 1 && w.SyDenture.pendingSessions()[0].id === bS.id && w.__REALLOC === 1 && !w.SyDenture.saveReady();
  r.altDentureTaggedAsOptions = S('sessions.find(function(x){ return x.id === "sess-A"; }).plan_option') === 1 && S('sessions.find(function(x){ return x.id === "' + bS.id + '"; }).plan_option') === 2
    && ops('ledger_sessions', 'update').length === 2 && ops('ledger_sessions', 'update').every(o => Object.keys(o.payload).join() === 'plan_option')
    && /أُضيف «جهاز متحرك جزئي \(هيكل معدني\)» بديلاً بالخطة \[خيار ب\]/.test(toasts());
  const pendChip = doc.querySelector('#dentureBanner .dent-chip-pend');
  w.SyDenture.paint();
  r.pendingShownInBannerAndTip = !!pendChip && /جهاز متحرك جزئي \(هيكل معدني\) · الفك السفلي · سنّان · مخطط — بديل \[خيار ب\]$/.test(pendChip.textContent.trim()) && pendChip.getAttribute('data-dent-pending') === bS.id
    && doc.querySelectorAll('.tooth-cell[data-tooth-cell="35"] .tooth-tip .dent-tip-pend').length === 1 && /جهاز مخطّط \(بديل\):/.test(doc.querySelector('.tooth-cell[data-tooth-cell="35"] .dent-tip-pend').textContent)
    && !doc.querySelector('.tooth-cell[data-tooth-cell="34"] .dent-tip-pend') && L(fsvg(35)).getAttribute('data-dent-unit') === 'sess-A'
    && /جهاز متحرك جزئي \(أكريل\) · الفك السفلي · سنّان · مخطط \[خيار أ\]$/.test(chipTxt(doc.querySelector('#dentureBanner .dent-chip:not(.dent-chip-pend)'))) && /\[خيار أ\]/.test(tip(35).textContent);
  /* المعلّقُ لا يُرسم ما دامت أسنانُه يعوّضها جهاز */
  w.__OPS = []; r.settleKeepsPendingWhileOccupied = (await w.SyDenture.settlePending()) === false && w.__OPS.length === 0 && w.SyDenture.pendingSessions().length === 1;
  /* حُذف المرسوم (اعتمادُ البديل يمرّ بالمسار نفسه: delSession ← onSessionDeleted) ⇒ المعلّقُ يأخذ الرسم */
  w.__OPS = []; S('sessions = sessions.filter(function(x){ return x.id !== "sess-A"; });');
  const delA = await w.SyDenture.onSessionDeleted(sA);
  const afterDel = DB('teeth_status').filter(x => x.surface === 'DENTURE');
  r.pendingTakesChartWhenDrawnDeleted = delA === true && afterDel.length === 2 && afterDel.every(x => x.unit_id === bS.id && x.status === 'planned' && x.treatment_key === T_PMET.id)
    && w.SyDenture.pendingSessions().length === 0 && w.SyDenture.unitOf(35).id === bS.id;
  /* (٢) مخطّطٌ فوق قائم = تبديل: بلا وسم خيار · القديمُ يبقى حتى الإنجاز، ثم يأخذ الجديدُ الرسم */
  const oldRows = [X(46), X(47), row(46, 'DENTURE', T_PART.id, 'existing_other', 'u-old'), row(47, 'DENTURE', T_PART.id, 'existing_other', 'u-old')];
  const pickOver = async (st) => { w.SyDenture.openPicker(T_PMET.id, T_PMET.name, { arch: 'L' }); w.dentToothToggle(46); w.dentToothToggle(47); await w.SyDenture.confirmPick(); w.pickStatus(st); $('toothCost').value = '600000'; await w.saveToothTreatment(); };
  load(oldRows); await pickOver('planned'); w.renderTeeth();
  const rS = DB('ledger_sessions')[0] || {};
  r.replacementStaysPendingUntilDone = rS.unit_teeth === '46,47' && !rS.plan_option && ops('ledger_sessions', 'update').length === 0 && ops('teeth_status', 'insert').length === 0
    && DB('teeth_status').filter(x => x.surface === 'DENTURE').every(x => x.unit_id === 'u-old') && /يأخذ مكان الجهاز الحالي على المخطط عند إنجازه/.test(toasts())
    && /مخطط — تبديل عند الإنجاز$/.test(doc.querySelector('#dentureBanner .dent-chip-pend').textContent.trim());
  w.__OPS = [];
  const done2 = await S('(async function(){ sessions[0].status = "completed"; return await SyDenture.onSessionComplete(sessions[0]); })()');
  const swapped = DB('teeth_status').filter(x => x.surface === 'DENTURE'), swapDel = ops('teeth_status', 'delete')[0] || { filters: [] };
  r.completingReplacementSwapsDrawing = done2 === true && swapped.length === 2 && swapped.every(x => x.unit_id === rS.id && x.status === 'completed' && x.treatment_key === T_PMET.id)
    && swapDel.filters.some(f => f[0] === 'eq' && f[1] === 'surface' && f[2] === 'DENTURE') && swapDel.filters.some(f => f[0] === 'in' && f[1] === 'tooth_num' && f[2].join() === '46,47')
    && DB('teeth_status').filter(x => x.surface === 'WHOLE').length === 2 && w.SyDenture.pendingSessions().length === 0;
  /* v737: إنجازُ المعلّق وكتابةُ رسمه تفشل ⇒ رسمُ القديم يعود (v721) والجلسةُ تُوسَم «تعذّر رسمُها» — الصفحةُ تعيدها مخطّطة */
  load(oldRows); await pickOver('planned'); w.renderTeeth();
  { const fS = DB('ledger_sessions')[0] || {};
    w.__FAIL = (st) => (st.table === 'teeth_status' && st.op === 'insert' && Array.isArray(st.payload) && st.payload[0].unit_id !== 'u-old') ? 'network' : null;
    const doneF = await S('(async function(){ sessions[0].status = "completed"; return await SyDenture.onSessionComplete(sessions[0]); })()'); w.__FAIL = null;
    const backF = DB('teeth_status').filter(x => x.surface === 'DENTURE');
    const flagged = w.SyDenture.drawFailed({ id: fS.id }) === true && w.SyDenture.drawFailed({ id: 'other' }) === false;
    w.SyDenture.clearDrawFail({ id: fS.id });
    r.failedCompletionSwapIsFlagged = doneF === false && !!fS.id && backF.length === 2 && backF.every(x => x.unit_id === 'u-old' && x.status === 'existing_other') && flagged && w.SyDenture.drawFailed({ id: fS.id }) === false; }
  /* … وكذلك جهازٌ مخطّط مرسوم تعذّر قلبُ صفوفه: الصفوفُ تبقى مخطّطة والجلسةُ تُوسَم */
  load([X(46), X(47)]); w.SyDenture.openPicker(T_PART.id, T_PART.name, { arch: 'L' }); await w.SyDenture.confirmPick(); w.pickStatus('planned'); $('toothCost').value = '1'; await w.saveToothTreatment();
  { const pS = DB('ledger_sessions')[0] || {}, drawn = DB('teeth_status').filter(x => x.surface === 'DENTURE' && x.unit_id === pS.id).length;
    w.__FAIL = (st) => (st.table === 'teeth_status' && st.op === 'update') ? 'network' : null;
    const doneP = await S('(async function(){ sessions[0].status = "completed"; return await SyDenture.onSessionComplete(sessions[0]); })()'); w.__FAIL = null;
    r.failedCompletionFlipIsFlagged = drawn === 2 && doneP === false && DB('teeth_status').filter(x => x.surface === 'DENTURE').every(x => x.status === 'planned') && w.SyDenture.drawFailed({ id: pS.id }) === true;
    w.SyDenture.clearDrawFail({ id: pS.id });
    /* إنجازٌ ناجح لا يوسَم */
    const doneOk = await S('(async function(){ return await SyDenture.onSessionComplete(sessions[0]); })()');
    r.successfulCompletionIsNotFlagged = doneOk === true && w.SyDenture.drawFailed({ id: pS.id }) === false && DB('teeth_status').filter(x => x.surface === 'DENTURE').every(x => x.status === 'completed'); }
  /* جلسةُ فكٍّ ليست جهازاً (تبييض) لا ترسم شيئاً عند إنجازها */
  w.__OPS = []; r.archSessionCompletionDrawsNothing = (await w.SyDenture.onSessionComplete({ id: 'w1', patient_id: 'pat-1', tooth_num: null, arch: 'L', treatment_key: 'whitening', status: 'completed' })) === false && w.__OPS.length === 0;
  /* (٣) منجزٌ فوق قائم = تبديلٌ فوري بتأكيد؛ الرفضُ صفرُ كتابة */
  load(oldRows); w.__DIALOG_ANSWER = false; await pickOver('completed');
  const swapAsk = w.__DIALOGS.length === 1 && w.__DIALOGS[0].title === 'تبديل الجهاز' && /«جهاز متحرك جزئي \(أكريل\)» \(الفك السفلي — الأسنان 46، 47\)/.test(w.__DIALOGS[0].message) && w.__OPS.length === 0 && w.SyDenture.saveReady();
  w.__DIALOG_ANSWER = true; await w.saveToothTreatment();
  const sw3 = DB('teeth_status').filter(x => x.surface === 'DENTURE'), s3 = DB('ledger_sessions')[0] || {};
  r.immediateReplacementAfterConfirm = swapAsk && sw3.length === 2 && sw3.every(x => x.unit_id === s3.id && x.status === 'completed' && x.treatment_key === T_PMET.id) && s3.unit_teeth === '46,47' && DB('ledger_sessions').length === 1;
  /* v721: فشلُ كتابة الجديد بعد إزالة القديم ⇒ الجلسةُ تُسحب ورسمُ القديم يعود كما كان (قاعدةً وذاكرة) */
  load(oldRows); w.SyDenture.openPicker(T_PMET.id, T_PMET.name, { arch: 'L' }); w.dentToothToggle(46); w.dentToothToggle(47); await w.SyDenture.confirmPick(); w.pickStatus('completed');
  w.__FAIL = (st) => (st.table === 'teeth_status' && st.op === 'insert' && Array.isArray(st.payload) && st.payload[0].unit_id !== 'u-old') ? 'network' : null;
  await w.saveToothTreatment(); w.__FAIL = null;
  const back = DB('teeth_status').filter(x => x.surface === 'DENTURE');
  r.failedSwapRestoresOldDrawing = back.length === 2 && back.every(x => x.unit_id === 'u-old' && x.status === 'existing_other' && x.treatment_key === T_PART.id) && DB('ledger_sessions').length === 0
    && ops('ledger_sessions', 'delete').length === 1 && w.SyDenture.unitOf(46).id === 'u-old' && w.SyDenture.map()['47'].st === 'existing_other' && /تعذّر حفظ الجهاز على المخطط/.test(toasts()) && w.SyDenture.saveReady();
  w.closeModal('toothModal'); w.SyDenture.clearPending(); w.eval('pendingRegionalType = null;');
  /* (٤) المرفوض: «موجود مسبقاً» فوق جهاز · منجزٌ فوق مخطّط — صفرُ كتابة */
  load(oldRows); await pickOver('existing_other'); const blkEx = w.__OPS.length === 0 && /لا يُسجَّلان فوق جهازٍ آخر/.test(toasts());
  load(rowsA, [sA]); w.SyDenture.openPicker(T_PMET.id, T_PMET.name, { arch: 'L' }); w.dentToothToggle(35); await w.SyDenture.confirmPick(); w.pickStatus('completed'); await w.saveToothTreatment();
  r.overlapRefusals = blkEx && w.__OPS.length === 0 && w.__DIALOGS.length === 0 && /على الأسنان جهاز مخطّط «جهاز متحرك جزئي \(أكريل\)»/.test(toasts());
  /* الفحصُ الأولي يسجّل القائمَ وحده ⇒ السنُّ الذي عليه جهازٌ يبقى فيه مانعاً */
  load(oldRows); w.eval('window.__examMode = true; examStatus = "existing_other"; examSelectedKey = null;'); w.examPick(T_PMET.id); w.dentArchToggle('L');
  r.examKeepsDentureToothBlocked = cell(46).classList.contains('dent-off') && /عليه جهاز متحرك مسجّل/.test(cell(46).getAttribute('title'));
  w.closeModal('regionalAreaModal'); w.SyDenture.clearPending(); w.eval('window.__examMode = false;');
  /* الكاملُ فوق جهازٍ مسجّل: ليس مانعاً، ويُسمّى */
  load(w.DENT_FULL_TEETH.L.map(t => X(t)).concat([row(46, 'DENTURE', T_PART.id, 'completed', 'u-old'), row(47, 'DENTURE', T_PART.id, 'completed', 'u-old')]));
  w.SyDenture.openPicker(T_FULL.id, T_FULL.name, null); w.dentArchToggle('L');
  /* v721: اسمُ العلاج (نصُّ العيادة) يُهرَّب بملاحظة المنتقي — لا HTML منه */
  w.TREATMENTS.push(Object.assign({}, JSON.parse(JSON.stringify(T_PART)), { treatment_key: 'dent-x', id: 'dent-x', name: 'جهاز <i id="xss">x</i>' }));
  { const t2 = w.rebuildToothMaps(); w.T_FILL = t2.fill; w.T_STROKE = t2.stroke; w.T_LABEL = t2.label; }
  w.SyDenture.take(row(45, 'DENTURE', 'dent-x', 'completed', 'u-x2')); w.dentPickerRender();
  r.noteEscapesTreatmentName = !doc.getElementById('xss') && /&lt;i id="xss"&gt;x&lt;\/i&gt;/.test($('dentPickNote').innerHTML);
  w.SyDenture.map()['45'] && delete w.SyDenture.map()['45']; w.dentPickerRender();
  r.fullOverExistingDentureNamed = /الفك السفلي: عليه «جهاز متحرك جزئي \(أكريل\)» — الجديد يُسجَّل بديلاً عنه \(مخطّط\) أو تبديلاً له/.test($('dentPickNote').textContent.replace(/\s+/g, ' ')) && !/لا يقبل جهازاً كاملاً/.test($('dentPickNote').textContent);
  w.closeModal('regionalAreaModal'); w.SyDenture.clearPending();
  /* إزالةُ القديم من زرّه والجديدُ معلّق ⇒ الجديدُ يُرسم مخطّطاً */
  const sR = { id: 'sess-R', doctor_id: 'doc-1', patient_id: 'pat-1', type: T_PMET.name, status: 'planned', tooth_num: null, arch: 'L', treatment_key: T_PMET.id, unit_teeth: '46,47', created_at: '2026-11-02T10:00:00Z' };
  load(oldRows, [sR]); await w.dentRemoveUnit(46);
  const afterRm = DB('teeth_status').filter(x => x.surface === 'DENTURE');
  r.removingOldDrawsPending = afterRm.length === 2 && afterRm.every(x => x.unit_id === 'sess-R' && x.status === 'planned') && w.SyDenture.pendingSessions().length === 0;
  /* (٥) الوسمُ التلقائي مقابل الثابت: جهازٌ مخطّط على سنٍّ عليه زرعةٌ مخطّطة ⇒ الزرعةُ «أ» والجهازُ «ب» — وبالعكس */
  const sImp = { id: 's-imp', doctor_id: 'doc-1', patient_id: 'pat-1', type: 'زراعة', status: 'planned', tooth_num: '36', surface: 'WHOLE', treatment_key: 'implant', created_at: '2026-11-01T09:00:00Z' };
  load([X(35), row(36, 'WHOLE', 'implant', 'planned')], [sImp]);
  w.SyDenture.openPicker(T_PART.id, T_PART.name, { arch: 'L' }); w.dentToothToggle(36); await w.SyDenture.confirmPick(); w.pickStatus('planned'); await w.saveToothTreatment();
  const dT = DB('ledger_sessions').find(x => x.treatment_key === T_PART.id) || {};
  r.dentureVsPlannedImplantTagged = S('sessions.find(function(x){ return x.id === "s-imp"; }).plan_option') === 1 && S('sessions.find(function(x){ return x.id === "' + dT.id + '"; }).plan_option') === 2
    && dT.unit_teeth === '35,36' && DB('teeth_status').filter(x => x.surface === 'DENTURE').length === 2
    && w.__DIALOGS.length === 1 && w.__DIALOGS[0].title === 'الجهاز والزرعة المخطّطة' && /على السن 36 زرعة مخطّطة/.test(w.__DIALOGS[0].message) && w.__DIALOGS[0].confirmText === 'بديل عنها' && w.__DIALOGS[0].cancelText === 'يركب عليها';
  /* v721: «بديل» ⇒ الزرعةُ تبقى بتاجها والقاعدةُ وحدها فوقها (لا سنَّ جهازٍ ولا إطباقي) */
  w.renderTeeth();
  const rvCrown = fsvg(36).querySelector('path[clip-path^="url(#cclip"]');
  r.rivalImplantKeepsCrown = !!L(fsvg(36)) && !!L(fsvg(36)).querySelector('.dent-base') && !L(fsvg(36)).querySelector('path.dent-tooth') && !!rvCrown && rvCrown.getAttribute('display') !== 'none' && plateOnly(36)
    && !!L(fsvg(35)).querySelector('path.dent-tooth');
  /* v721: «يركب عليها» (أو إغلاقُ السؤال) ⇒ خطةٌ واحدة: لا وسم، والجهازُ يُرسم فوق برغي الزرعة */
  load([X(35), row(36, 'WHOLE', 'implant', 'planned')], [sImp]); w.__DIALOG_ANSWER = false;
  w.SyDenture.openPicker(T_PART.id, T_PART.name, { arch: 'L' }); w.dentToothToggle(36); await w.SyDenture.confirmPick(); w.pickStatus('planned'); await w.saveToothTreatment(); w.renderTeeth();
  const ovCrown = fsvg(36).querySelector('path[clip-path^="url(#cclip"]');
  r.overdenturePlanIsOnePlan = w.__DIALOGS.length === 1 && ops('ledger_sessions', 'update').length === 0 && !S('sessions.find(function(x){ return x.id === "s-imp"; }).plan_option') && S('sessions.every(function(x){ return !x.plan_option; })') === true
    && DB('teeth_status').filter(x => x.surface === 'DENTURE').length === 2 && DB('ledger_sessions').length === 2
    && !!L(fsvg(36)).querySelector('path.dent-tooth') && ovCrown.getAttribute('display') === 'none' && !!L(osvg(36));
  /* الزرعةُ والجهازُ بالخيار نفسه (خطةٌ واحدة داخل خيار) ليسا بديلين ⇒ الجهازُ فوق برغيها */
  load([X(35), row(36, 'WHOLE', 'implant', 'planned'), row(35, 'DENTURE', T_PART.id, 'planned', 'sD'), row(36, 'DENTURE', T_PART.id, 'planned', 'sD')],
    [Object.assign({}, sImp, { plan_option: 1 }), { id: 'sD', doctor_id: 'doc-1', patient_id: 'pat-1', type: T_PART.name, status: 'planned', tooth_num: null, arch: 'L', treatment_key: T_PART.id, unit_teeth: '35,36', plan_option: 1, created_at: '2026-11-02T09:00:00Z' }]);
  w.renderTeeth();
  r.sameOptionImplantIsUnderDenture = !!L(fsvg(36)).querySelector('path.dent-tooth') && fsvg(36).querySelector('path[clip-path^="url(#cclip"]').getAttribute('display') === 'none';
  /* الجسرُ المخطّط بديلٌ دائماً — لا سؤال */
  const sBr = { id: 's-br', doctor_id: 'doc-1', patient_id: 'pat-1', type: 'جسر', status: 'planned', tooth_num: '32,33,34', surface: 'BRIDGE', treatment_key: 'bridge', created_at: '2026-11-01T08:00:00Z' };
  load([X(33), row(33, 'PONTIC', 'bridge', 'planned', 'u-pb'), row(32, 'WHOLE', 'bridge', 'planned', 'u-pb'), row(34, 'WHOLE', 'bridge', 'planned', 'u-pb')], [sBr]);
  w.SyDenture.openPicker(T_PART.id, T_PART.name, { arch: 'L' }); w.dentToothToggle(33); await w.SyDenture.confirmPick(); w.pickStatus('planned'); await w.saveToothTreatment();
  r.plannedBridgeAlwaysRival = w.__DIALOGS.length === 0 && S('sessions.find(function(x){ return x.id === "s-br"; }).plan_option') === 1 && S('sessions.filter(function(x){ return x.id !== "s-br"; })[0].plan_option') === 2;
  load(rowsA, [sA]); S('sessions.push(' + JSON.stringify(Object.assign({}, sImp, { created_at: '2026-11-03T09:00:00Z' })) + ');');
  const tagRev = await S('SyDenture.onFixedSessionSaved(sessions[sessions.length - 1])');
  const askedRev = w.__DIALOGS.length === 1 && w.__DIALOGS[0].title === 'الجهاز والزرعة المخطّطة';
  const noTouch = await S('SyDenture.onFixedSessionSaved({ id: "s-x", status: "planned", tooth_num: "11", treatment_key: "implant" })');
  const doneFix = await S('SyDenture.onFixedSessionSaved({ id: "s-y", status: "completed", tooth_num: "36", treatment_key: "implant" })');
  r.fixedOnPlannedDentureTagged = tagRev === true && S('sessions.find(function(x){ return x.id === "sess-A"; }).plan_option') === 1 && S('sessions.find(function(x){ return x.id === "s-imp"; }).plan_option') === 2
    && noTouch === false && doneFix === false && ops('ledger_sessions', 'update').length === 2 && askedRev && w.__DIALOGS.length === 1;
  /* v721: زرعةٌ تحت الجهاز المخطّط («يركب عليها») ⇒ لا وسم بالاتجاه المعاكس أيضاً */
  load(rowsA, [sA]); S('sessions.push(' + JSON.stringify(Object.assign({}, sImp, { created_at: '2026-11-03T09:00:00Z' })) + ');'); w.__DIALOG_ANSWER = false;
  r.implantUnderPlannedDentureUntagged = (await S('SyDenture.onFixedSessionSaved(sessions[sessions.length - 1])')) === false && w.__DIALOGS.length === 1 && w.__OPS.length === 0
    && S('sessions.every(function(x){ return !x.plan_option; })') === true;
  w.__DIALOG_ANSWER = true;
  /* لا بدائل ⇒ لا وسم (جهازٌ مخطّط عادي) */
  load([X(35), X(36)]); w.SyDenture.openPicker(T_PART.id, T_PART.name, { arch: 'L' }); await w.SyDenture.confirmPick(); w.pickStatus('planned'); await w.saveToothTreatment();
  r.plainPlannedDentureUntagged = ops('ledger_sessions', 'update').length === 0 && !DB('ledger_sessions')[0].plan_option && DB('ledger_sessions')[0].unit_teeth === '35,36' && DB('teeth_status').filter(x => x.surface === 'DENTURE').length === 2;

  /* ═══ 27/12/2026 — جسرٌ أو زرعة فوق جهازٍ قائم (بلاغُ المالك بصورة: جسرٌ منجز فوق جهازٍ منجز على السن نفسه) ═══ */
  {
    const dRows = (st, teeth) => teeth.map(X).concat(teeth.map(t => row(t, 'DENTURE', T_PART.id, st, 'u-d')));
    const dentT = () => DB('teeth_status').filter(x => x.surface === 'DENTURE').map(x => x.tooth_num).sort().join();
    const pont = () => DB('teeth_status').filter(x => x.surface === 'PONTIC').map(x => x.tooth_num + ':' + x.status).sort().join();
    const save = async (n, key, label, st) => { await w.openToothModal(n, 'WHOLE'); w.pickToothTreatment(key, label); w.pickStatus(st); await w.saveToothTreatment(); };
    /* النافذةُ تفتح على خدمات الجهاز أولاً */
    const SVC = { treatment_key: 'denture-reline-lab', id: 'denture-reline-lab', name: 'تبطين الجهاز', label: 'ت', fill: '#fda4af', stroke: '#be123c', price: 0, target_part: 'arch', denture_svc: 'service', category: 'prosth_removable', is_active: true, currency: 'SYP', price_overrides: {} };
    w.TREATMENTS.push(JSON.parse(JSON.stringify(SVC))); w.TREATMENTS.forEach(t => { if (t.id === 'bridge') t.is_favorite = true; });
    const svcOld = w.SyDentSvc; w.SyDentSvc = Object.assign({ allowedOnTooth: () => true, btnHtml: () => '', claspBtnHtml: () => '', clearPending: () => {}, saveReady: () => false, decorate: () => {}, isSession: () => false }, svcOld || {}, { isTreatment: t => !!(t && t.denture_svc) });
    const keysOf = () => Array.from($('toothOptsContainer').children).map(e => e.classList.contains('tx-sep') ? '|' + e.textContent : (((e.getAttribute('onclick') || '').match(/pickToothTreatment\('([^']+)'/) || [])[1] || '')).filter(Boolean);
    load(dRows('completed', [34, 35, 36])); await w.openToothModal(34, 'WHOLE');
    const onD = keysOf(), tabD = w.eval('_txTab'); [onD.filter(k => k[0] === '|')].forEach(a => a.forEach(s => w.__i18nAdd(s.slice(1))));
    load([X(34)]); await w.openToothModal(34, 'WHOLE'); const tabX = w.eval('_txTab');
    r.dentureToothOpensOnItsServices = tabD === 'prosth_removable' && onD[0] === '|خدمات الجهاز' && onD[1] === 'denture-reline-lab' && onD.indexOf('|جهاز آخر (بديل أو تبديل)') > 1
      && onD.indexOf(T_PART.id) > onD.indexOf('|جهاز آخر (بديل أو تبديل)') && onD.indexOf('bridge') === -1 && onD.indexOf('implant') === -1 && tabX === 'starred';
    w.SyDentSvc = svcOld; w.TREATMENTS.pop(); w.TREATMENTS.forEach(t => { if (t.id === 'bridge') delete t.is_favorite; });

    /* منجزٌ فوق منجز: سؤالٌ واحد ثم الأسنانُ تخرج من الجهاز وباقيه يبقى */
    load(dRows('completed', [34, 35, 26]).concat([]), []); await save(34, 'bridge', 'جسر', 'completed');
    r.completedBridgeTakesTeethOut = w.__DIALOGS.length === 1 && w.__DIALOGS[0].danger === true && /الأسنان 34، 35 ضمن «جهاز متحرك جزئي \(أكريل\)»/.test(w.__DIALOGS[0].message) && /باقي أسنان الجهاز تبقى/.test(w.__DIALOGS[0].message)
      && dentT() === '26' && pont() === '34:completed,35:completed' && !w.SyDenture.has(34) && w.SyDenture.has(26) && DB('ledger_sessions').length === 1
      && /✅ تمت إضافة جسر — خرج من الجهاز المتحرك: الأسنان 34، 35$/.test(w.__TOASTS[w.__TOASTS.length - 1]) && w.__AUDIT.some(a => a.a === 'chart.remove' && /الأسنان 34، 35/.test(a.d.description));
    load(dRows('completed', [34, 35])); await save(34, 'bridge', 'جسر', 'completed');
    r.lastTeethOutRemovesDenture = dentT() === '' && /فيُزال رسمه/.test(w.__DIALOGS[0].message) && /لم يبقَ له أسنان/.test(toasts());
    load(dRows('completed', [34, 35])); w.__DIALOG_ANSWER = false; await save(34, 'bridge', 'جسر', 'completed');
    r.bridgeSwapCancelWritesNothing = w.__DIALOGS.length === 1 && ops('teeth_status', 'upsert').length === 0 && ops('teeth_status', 'delete').length === 0 && DB('ledger_sessions').length === 0 && dentT() === '34,35' && pont() === '';
    load(dRows('completed', [34, 35])); w.__FAIL = st => (st.table === 'ledger_sessions' && st.op === 'insert') ? 'network' : null; await save(34, 'bridge', 'جسر', 'completed');
    r.failedBridgeSessionKeepsDenture = dentT() === '34,35' && w.SyDenture.has(34);
    load(dRows('completed', [34, 35])); w.__FAIL = st => (st.table === 'teeth_status' && st.op === 'delete' && st.filters.some(f => f[1] === 'surface' && f[2] === 'DENTURE' && f[0] === 'eq')) ? 'network' : null; await save(34, 'bridge', 'جسر', 'completed');
    r.releaseFailureIsLoud = dentT() === '34,35' && w.SyDenture.has(34) && /^⚠️ تمت إضافة جسر — تعذّر إخراج الأسنان 34، 35 من الجهاز المتحرك/.test(w.__TOASTS[w.__TOASTS.length - 1]);
    load(dRows('completed', [34, 35])); await save(34, 'bridge', 'جسر', 'existing_other');
    r.existingBridgeTakesTeethOut = w.__DIALOGS.length === 1 && dentT() === '' && pont() === '34:existing_other,35:existing_other' && DB('ledger_sessions').length === 0;

    /* مخطّط فوق منجز: يُقال، ولا يخرج شيءٌ حتى الإنجاز */
    load(dRows('completed', [34, 35, 26])); await save(34, 'bridge', 'جسر', 'planned');
    r.plannedBridgeKeepsDenture = w.__DIALOGS.length === 1 && !w.__DIALOGS[0].danger && /عند إنجاز الجسر يخرج منه: الأسنان 34، 35/.test(w.__DIALOGS[0].message) && dentT() === '26,34,35' && pont() === '34:planned,35:planned' && !DB('ledger_sessions')[0].plan_option;
    const bs = DB('ledger_sessions')[0], live = JSON.parse(JSON.stringify(DB('teeth_status')));
    const ask = w.SyDenture.completeAsk(bs); w.__i18nAdd(ask); w.eval('bsLive = sessions[0]');
    const note = await w.eval('syncUnitRowsOnComplete(bsLive)'); w.__i18nAdd('✅ تم إكمال العلاج • ' + note);
    r.completingPlannedBridgeTakesTeethOut = /يخرج من الجهاز المتحرك: الأسنان 34، 35$/.test(ask) && note === '🦷 خرج من الجهاز المتحرك: الأسنان 34، 35' && dentT() === '26' && pont() === '34:completed,35:completed' && w.SyDenture.completeAsk(bs) === '';
    /* المرآة بصفحة المواعيد: النتيجةُ نفسها على القاعدة */
    w.__DB.teeth_status = JSON.parse(JSON.stringify(live)); await w.__APPT.unit(bs);
    r.apptCompletingBridgeMirrors = dentT() === '26' && pont() === '34:completed,35:completed';
    w.__DB.teeth_status = JSON.parse(JSON.stringify(live)).map(x => x.surface === 'DENTURE' ? Object.assign(x, { status: 'planned' }) : x); await w.__APPT.unit(bs);
    const apptPl = dentT(); w.__DB.teeth_status = JSON.parse(JSON.stringify(live)).map(x => x.surface === 'DENTURE' ? Object.assign(x, { treatment_key: T_FULL.id }) : x); await w.__APPT.unit(bs);
    r.apptSparesPlannedAndFull = apptPl === '26,34,35' && dentT() === '26,34,35';

    /* مخطّط فوق مخطّط: سؤالٌ ثم خياران أ/ب · منجزٌ فوق مخطّط مرفوض · محوّل مرفوض · الكامل يُزال أولاً */
    const sD = { id: 'u-d', doctor_id: 'doc-1', patient_id: 'pat-1', type: T_PART.name, status: 'planned', tooth_num: null, arch: 'L', treatment_key: T_PART.id, unit_teeth: '34,35', created_at: '2026-11-02T09:00:00Z' };
    load(dRows('planned', [34, 35]), [sD]); await save(34, 'bridge', 'جسر', 'planned');
    r.plannedDentureNotFreeable = w.SyDenture.freeable([34, 35]).length === 0;
    r.plannedBridgeOnPlannedDentureIsAlternative = w.__DIALOGS.length === 1 && /خيارين بخطة العلاج/.test(w.__DIALOGS[0].message) && DB('ledger_sessions').map(x => x.plan_option).sort().join() === '1,2' && dentT() === '34,35';
    load(dRows('planned', [34, 35]), [sD]); await save(34, 'bridge', 'جسر', 'completed');
    const refPl = w.__DIALOGS.length === 0 && pont() === '' && /على مكان الجسر جهاز مخطّط/.test(toasts());
    load(dRows('completed', [34, 35])); await save(34, 'bridge', 'جسر', 'referred');
    r.bridgeRefusals = refPl && w.__DIALOGS.length === 0 && pont() === '' && /سجّل الجسر «مخطّط» أو «منجز»/.test(toasts());
    load([34, 35].map(X).concat([34, 35].map(t => row(t, 'DENTURE', T_FULL.id, 'completed', 'u-f')))); await save(34, 'bridge', 'جسر', 'completed');
    r.fullDentureNotSplit = w.__DIALOGS.length === 0 && pont() === '' && dentT() === '34,35' && /أزل الجهاز أولاً/.test(toasts());
    load([X(35), X(36), row(36, 'DENTURE', T_PART.id, 'completed', 'u1')]); w.eval('window.__examMode = true; examSelectedKey = "bridge"; examStatus = "existing_other";');
    await w._examStamp_inner(35, 'O'); w.eval('window.__examMode = false;');
    r.examBridgeOnDentureRefused = pont() === '' && dentT() === '36' && /السن 36 ضمن جهاز متحرك — سجّل الجسر من نافذة السن/.test(toasts());

    /* الزرعة: منجزةً فوق جهازٍ قائم تُسأل — تبقى تحته (الإغلاق) أو يخرج السن · الكامل والمخطّطة بلا سؤال */
    load(dRows('completed', [35, 36])); w.__DIALOG_ANSWER = false; await save(36, 'implant', 'زراعة', 'completed');
    const stay = w.__DIALOGS.length === 1 && w.__DIALOGS[0].title === 'الزرعة والجهاز المتحرك' && dentT() === '35,36';
    load(dRows('completed', [35, 36])); await save(36, 'implant', 'زراعة', 'completed');
    const outI = w.__DIALOGS.length === 1 && dentT() === '35' && /✅ تمت إضافة زراعة — خرج من الجهاز المتحرك: السن 36$/.test(w.__TOASTS[w.__TOASTS.length - 1]);
    load(dRows('completed', [35, 36])); await save(36, 'implant', 'زراعة', 'planned'); const plI = w.__DIALOGS.length === 0 && dentT() === '35,36';
    load([X(36), row(36, 'DENTURE', T_FULL.id, 'completed', 'u-f')]); await save(36, 'implant', 'زراعة', 'completed');
    r.implantOverStandingDentureAsks = stay && outI && plI && w.__DIALOGS.length === 0 && dentT() === '36';
    const iS = (id, t, st) => ({ id, doctor_id: 'doc-1', patient_id: 'pat-1', type: 'زراعة', status: st, tooth_num: String(t), treatment_key: 'implant', created_at: '2026-11-03T09:00:0' + id.slice(-1) + 'Z' });
    load([row(35, 'WHOLE', 'implant', 'planned'), row(36, 'WHOLE', 'implant', 'planned')].concat([34, 35, 36].map(t => row(t, 'DENTURE', T_PART.id, 'planned', 'u-d'))), [iS('i-1', 35, 'planned'), iS('i-2', 36, 'planned'), Object.assign({}, sD, { unit_teeth: '34,35,36' })]);
    await w.eval('SyDenture.onFixedSessionsSaved(sessions.filter(function(x){ return x.treatment_key === "implant"; }))');
    r.implantBatchAskedOnce = w.__DIALOGS.length === 1 && /الأسنان 35، 36 زرعات/.test(w.__DIALOGS[0].message) && DB('ledger_sessions').filter(x => x.plan_option).length === 3
      && DB('ledger_sessions').find(x => x.id === 'i-1').plan_option === DB('ledger_sessions').find(x => x.id === 'i-2').plan_option && DB('ledger_sessions').find(x => x.id === 'u-d').plan_option !== DB('ledger_sessions').find(x => x.id === 'i-1').plan_option;

    /* الزرّ: على تعارضٍ قائم وحده، ويُخرج أسنانَ الجسر معاً */
    const conf = dRows('completed', [34, 35, 26]).concat([row(34, 'PONTIC', 'bridge', 'completed', 'u-b'), row(35, 'PONTIC', 'bridge', 'completed', 'u-b'), row(33, 'WHOLE', 'bridge', 'completed', 'u-b'), row(36, 'WHOLE', 'bridge', 'completed', 'u-b')]);
    load(conf); await w.openToothModal(34, 'WHOLE'); const bH = $('toothOptsContainer').innerHTML; w.__i18nAdd(w.SyDenture.releaseBtnHtml(34).replace(/<[^>]+>/g, '')); w.__i18nAdd('يُزال من رسم الجهاز وحده — الجسر أو الزرعة والجلسات تبقى كما هي');
    const none = w.SyDenture.releaseBtnHtml(26); w.__DIALOG_ANSWER = false; await w.dentReleaseTooth(34); const kept = dentT(); w.__DIALOG_ANSWER = true; await w.dentReleaseTooth(34);
    r.releaseButtonOnConflict = /onclick="dentReleaseTooth\(34\)"/.test(bH) && /إخراج الأسنان 34، 35 من الجهاز/.test(bH) && /إخراج السن 26 من الجهاز/.test(none) && /السن يبقى مفقوداً والجلسات تبقى كما هي/.test(none) && w.SyDenture.releaseBtnHtml(26) === '' && kept === '26,34,35' && dentT() === '26' && pont() === '34:completed,35:completed';
    load(conf.map(x => x.surface === 'PONTIC' || x.treatment_key === 'bridge' ? Object.assign({}, x, { status: 'planned' }) : x));
    r.releaseButtonHiddenOnPlan = w.SyDenture.releaseBtnHtml(34) === '';
    /* «تاج على زرعة»: المنجزُ يُخرج السن · الدعامةُ وزيارةُ المتابعة والمخطّطُ على جهازٍ كامل لا */
    const isv = w.SyImplantSvc; w.SyImplantSvc = { isSession: s => !!s.implant_site, site: s => parseInt(s.implant_site, 10), kind: t => t.kind0 };
    const gt = w.getTreatment; w.getTreatment = k => k === 'cr' ? { kind0: 'crown' } : (k === 'ab' ? { kind0: 'abutment' } : gt(k));
    load([row(36, 'WHOLE', 'implant'), row(36, 'DENTURE', T_PART.id, 'completed', 'u-d')]);
    const cS = k => ({ id: 'c1', implant_site: '36', treatment_key: k, status: 'planned' });
    /* ج5 (29/12/2026): إنجازُ جسرٍ مخطّط — مواضعُه من الجهاز دُماه وزرعاتُه الدعامات؛ والسنُّ الطبيعي الدعامة ليس منها؛ والكاملُ يُزال أولاً */
    const brRows = (dk) => [row(34, 'WHOLE', 'bridge', 'planned', 'u-b'), row(35, 'WHOLE', 'extracted'), row(35, 'PONTIC', 'bridge', 'planned', 'u-b'), row(36, 'WHOLE', 'implant'), row(36, 'BRIDGE', 'bridge', 'planned', 'u-b'), row(35, 'DENTURE', dk, 'completed', 'u-d'), row(36, 'DENTURE', dk, 'completed', 'u-d')];
    const bS = { id: 'b1', tooth_num: '34,35,36', treatment_key: 'bridge', status: 'planned' };
    load(brRows(T_PART.id));
    r.plannedBridgeFreesItsImplants = w.SyDenture.freedBy(bS).join() === '35,36' && w.SyDenture.completeWhy(bS) === '' && /35/.test(w.SyDenture.completeAsk(bS)) && /36/.test(w.SyDenture.completeAsk(bS));
    load(brRows(T_FULL.id));
    r.plannedBridgeWaitsForFullDenture = w.SyDenture.freedBy(bS).length === 0 && /أزل الجهاز أولاً ثم أنجز الجسر/.test(w.SyDenture.completeWhy(bS)) && w.SyDenture.completeWhy(Object.assign({}, bS, { parent_id: 'x' })) === '';
    load([row(36, 'WHOLE', 'implant'), row(36, 'DENTURE', T_PART.id, 'completed', 'u-d')]);
    r.implantCrownFreesItsTooth = w.SyDenture.freedBy(cS('cr')).join() === '36' && w.SyDenture.freedBy(cS('ab')).length === 0 && w.SyDenture.freedBy(Object.assign(cS('cr'), { parent_id: 'x' })).length === 0;
    /* ج7: تحت كاملٍ قائم — التاجُ ينتظر إزالته، والدعامةُ (الجهازُ يركب عليها) لا */
    load([row(36, 'WHOLE', 'implant'), row(36, 'DENTURE', T_FULL.id, 'completed', 'u-d')]);
    r.crownWaitsForFullDenture = /أزل الجهاز أولاً ثم أنجز التاج/.test(w.SyDenture.completeWhy(cS('cr'))) && w.SyDenture.completeWhy(cS('ab')) === '';
    w.getTreatment = gt; w.SyImplantSvc = isv;
  }

  /* ⑪-د ج2-ج — الجهاز الفوري: سنٌّ قلعُه مخطّط يقبل جهازاً **مخطّطاً** بنقرةٍ صريحة · قاعدتُه وحدها مرسومة حتى إنجاز القلع ثم يظهر سنُّه */
  const immRows = [X(14), X(24, 'planned'), X(15, 'referred'), row(16, 'O', K)];
  load(immRows); w.SyDenture.openPicker(T_PART.id, T_PART.name, { arch: 'U' });
  const immNote = $('dentPickNote').textContent.replace(/\s+/g, ' ');
  const immPick = cell(14).classList.contains('dent-on') && cell(24).classList.contains('dent-alt') && !cell(24).classList.contains('dent-on') && cell(15).classList.contains('dent-alt') && !cell(15).classList.contains('dent-on')
    && cell(16).classList.contains('dent-stand') && /الأسنان 15، 24 قلعها مخطّط — انقرها لتدخل بالجهاز \(جهاز فوري: يُسجَّل مخطّطاً ويُرسم سنُّه بعد القلع\)\./.test(immNote);
  w.dentToothToggle(24); await w.SyDenture.confirmPick();
  /* «منجز» (ومثله موجود/محوّل) مرفوضٌ قبل أي كتابة: الجهازُ بالفم والسنُّ ما زال فيه */
  w.pickStatus('completed'); $('toothCost').value = '250000'; await w.saveToothTreatment();
  const immRefusedDone = w.__OPS.length === 0 && /السن 24 قلعه مخطّط — الجهاز الفوري يُسجَّل «مخطّط»/.test(toasts()) && w.SyDenture.saveReady();
  w.__TOASTS.length = 0; w.pickStatus('existing_other'); await w.saveToothTreatment();
  const immRefusedExisting = w.__OPS.length === 0 && /الجهاز الفوري يُسجَّل «مخطّط»/.test(toasts());
  w.__TOASTS.length = 0; w.pickStatus('planned'); await w.saveToothTreatment(); w.renderTeeth();
  const iS = DB('ledger_sessions')[0] || {}, iD = DB('teeth_status').filter(x => x.surface === 'DENTURE');
  r.immediatePartialPlannedOnly = immPick && immRefusedDone && immRefusedExisting && iS.status === 'planned' && iS.unit_teeth === '14,24' && iS.description === 'الفك العلوي — الأسنان 14، 24'
    && iD.length === 2 && iD.every(x => x.unit_id === iS.id && x.status === 'planned') && iD.map(x => x.tooth_num).sort().join() === '14,24'
    && DB('teeth_status').some(x => x.tooth_num === '24' && x.surface === 'WHOLE' && x.treatment_key === 'extracted' && x.status === 'planned') && w.eval('teethMap["24"].__status.WHOLE') === 'planned'
    && ops('teeth_status', 'delete').length === 0 && ops('teeth_status', 'upsert').length === 0 && /تم تسجيل .* — جهاز فوري: سنُّه يُرسم بعد إنجاز القلع/.test(toasts());
  /* الرسم: 14 مقلوع ⇒ سنٌّ صناعي · 24 قائمٌ بعلامة القلع ⇒ القاعدةُ وحدها · الشريحةُ والتلميحُ يقولان «فوري» */
  const c24 = doc.querySelector('.tooth-cell[data-tooth-cell="24"]');
  r.immediateDrawsBaseUntilExtraction = !c24.classList.contains('extract-cell') && !!L(fsvg(24)) && !!L(fsvg(24)).querySelector('.dent-base') && !L(fsvg(24)).querySelector('path.dent-tooth') && plateOnly(24)
    && !!L(fsvg(14)).querySelector('path.dent-tooth') && !!L(osvg(14))
    && / · مخطط · فوري$/.test(banTxt()) && !!c24.querySelector('.dent-tip .dent-imm') && !doc.querySelector('.tooth-cell[data-tooth-cell="14"] .dent-tip .dent-imm');
  /* الإنجازُ والقلعُ مخطّط لا يُرفض (قرارُ المالك — الخيار أ) لكنه يُقال */
  const immNoteOpen = w.SyDenture.completeNote(iS), immLine = w.SyDenture.printLine(), immNoteTooth = w.SyDenture.completeNote({ id: 'y', tooth_num: '24', unit_teeth: '24' });
  /* أُنجز القلع ⇒ السنُّ شبح ⇒ سنُّ الجهاز يظهر، والوسمُ يزول، والتنبيهُ يسكت */
  DB('teeth_status').forEach(x => { if (x.tooth_num === '24' && x.surface === 'WHOLE') x.status = 'completed'; });
  w.eval('teethMap["24"].__status.WHOLE = "completed"'); w.renderTeeth();
  const c24b = doc.querySelector('.tooth-cell[data-tooth-cell="24"]');
  r.immediateToothAppearsAfterExtraction = c24b.classList.contains('extract-cell') && !!L(fsvg(24)).querySelector('path.dent-tooth') && !!L(osvg(24))
    && !/فوري/.test($('dentureBanner').textContent) && !c24b.querySelector('.dent-imm') && w.SyDenture.completeNote(iS) === '';
  r.immediateCompletionIsFlagged = immNoteOpen === '⚠️ قلع السن 24 ما زال مخطّطاً — أنجزه ليظهر سنُّ الجهاز' && w.SyDenture.completeNote({ id: 'x', tooth_num: null, arch: 'U' }) === '' && immNoteTooth === '';
  r.printLineNamesDentures = immLine === w.escapeHtml(T_PART.name + ' — الفك العلوي — الأسنان 14، 24 (مخطط) · فوري') && w.SyDenture.printLine() === w.escapeHtml(T_PART.name + ' — الفك العلوي — الأسنان 14، 24 (مخطط)');
  /* الكاملُ الفوري: أسنانٌ قلعُها مخطّط تدخل بلا سؤال «علّمها مفقودة» — ولا تُعلَّم مفقودة */
  load(w.DENT_FULL_TEETH.L.filter(t => t !== 33 && t !== 43).map(t => X(t)).concat([X(33, 'planned'), X(43, 'planned'), X(38)]));
  w.SyDenture.openPicker(T_FULL.id, T_FULL.name, null); w.dentArchToggle('L');
  const immFullNote = $('dentPickNote').textContent.replace(/\s+/g, ' ');
  await w.SyDenture.confirmPick(); w.pickStatus('planned'); $('toothCost').value = '800000'; await w.saveToothTreatment();
  const fD = DB('teeth_status').filter(x => x.surface === 'DENTURE');
  r.immediateFullNeedsNoMarking = /الفك السفلي: الأسنان 33، 43 قلعها مخطّط — جهاز فوري: يُسجَّل مخطّطاً ويُرسم سنُّه بعد القلع\./.test(immFullNote) && !/كلُّ أسنانه مفقودة/.test(immFullNote) && w.__DIALOGS.length === 0
    && fD.length === 14 && fD.every(x => x.status === 'planned') && DB('teeth_status').filter(x => x.surface === 'WHOLE' && (x.tooth_num === '33' || x.tooth_num === '43')).every(x => x.status === 'planned')
    && ops('teeth_status', 'delete').length === 0 && DB('ledger_sessions').length === 1 && DB('ledger_sessions')[0].unit_teeth.split(',').length === 14;
  /* الفحصُ الأولي يسجّل واقعاً: سنٌّ قلعُه مخطّط ما زال بالفم ⇒ لا يدخل جهازاً قائماً */
  load([X(14), X(24, 'planned')]); w.eval('window.__examMode = true; examStatus = "existing_other";');
  w.SyDenture.openPicker(T_PART.id, T_PART.name, { exam: true, arch: 'U' });
  r.examRefusesPlannedExtractionTooth = cell(24).classList.contains('dent-off') && /قلعه مخطّط — أنجز القلع أولاً/.test(cell(24).getAttribute('title')) && cell(14).classList.contains('dent-on');
  w.closeModal('regionalAreaModal'); w.SyDenture.clearPending(); w.eval('window.__examMode = false;');
  /* موضعُ جلسة الجهاز للقوائم — من أسنانها؛ وجلسةُ فكٍّ عادية أو جلسةُ سنٍّ لا موضعَ جهازٍ لها */
  r.sessWhereFromUnitTeeth = w.SyDenture.sessWhere({ tooth_num: null, arch: 'U', unit_teeth: '24,14' }) === 'الفك العلوي — الأسنان 14، 24'
    && w.SyDenture.sessWhere({ tooth_num: null, arch: 'L', unit_teeth: w.DENT_FULL_TEETH.L.join(',') }) === 'الفك السفلي — كامل'
    && w.SyDenture.sessWhere({ tooth_num: null, arch: 'L', unit_teeth: '36' }) === 'الفك السفلي — السن 36'
    && w.SyDenture.sessWhere({ tooth_num: null, arch: 'U' }) === '' && w.SyDenture.sessWhere({ tooth_num: '14', arch: 'U', unit_teeth: '14' }) === '' && w.SyDenture.sessWhere(null) === '' && w.SyDenture.sessWhere({ tooth_num: null, unit_teeth: '14' }) === '';

  /* ⑪-هـ v724 — مراجعةُ ج2-ج: (١) الخطوةُ الثانية للجهاز الفوري تُفتح على «مخطّط» وغيرُه على «منجز» */
  load([X(14), X(24, 'planned')]); w.SyDenture.openPicker(T_PART.id, T_PART.name, { arch: 'U' }); w.dentToothToggle(24); await w.SyDenture.confirmPick();
  const stImm = w.eval('pendingTreatStatus'), selImm = (doc.querySelector('#toothStatusPicker .status-opt.selected') || { getAttribute: () => null }).getAttribute('data-status');
  w.closeModal('toothModal'); w.SyDenture.clearPending();
  load([X(14), X(24, 'planned')]); w.SyDenture.openPicker(T_PART.id, T_PART.name, { arch: 'U' }); await w.SyDenture.confirmPick();
  r.immediateStepOpensOnPlanned = stImm === 'planned' && selImm === 'planned' && w.eval('pendingTreatStatus') === 'completed';
  w.closeModal('toothModal'); w.SyDenture.clearPending();
  /* (٢) زرعةٌ مخطّطة لم تُرسم بعد (قلعُ سنّها مخطّط ⇒ جلسةٌ وحدها) تحت جهازٍ فوري: يُسأل «يركب عليها / بديل عنها» كالمرسومة */
  const sExt24 = { id: 's-ext24', doctor_id: 'doc-1', patient_id: 'pat-1', type: 'قلع', status: 'planned', tooth_num: '24', surface: 'WHOLE', treatment_key: 'extracted', created_at: '2026-11-01T08:00:00Z' };
  const sImp24 = { id: 's-imp24', doctor_id: 'doc-1', patient_id: 'pat-1', type: 'زراعة', status: 'planned', tooth_num: '24', surface: 'WHOLE', treatment_key: 'implant', created_at: '2026-11-01T09:00:00Z' };
  const immImplant = async (answer) => {
    load([X(14), X(24, 'planned')], [sExt24, sImp24]); w.__DIALOG_ANSWER = answer;
    w.SyDenture.openPicker(T_PART.id, T_PART.name, { arch: 'U' }); w.dentToothToggle(24); await w.SyDenture.confirmPick(); $('toothCost').value = '1'; await w.saveToothTreatment();
    const d = DB('ledger_sessions').find(x => x.treatment_key === T_PART.id) || {};
    return { asked: w.__DIALOGS.filter(x => x.title === 'الجهاز والزرعة المخطّطة').length, msg: (w.__DIALOGS[0] || {}).message || '', dent: d.plan_option || null, imp: (DB('ledger_sessions').find(x => x.id === 's-imp24') || {}).plan_option || null,
      ext: (DB('ledger_sessions').find(x => x.id === 's-ext24') || {}).plan_option || null, saved: !!d.id && d.status === 'planned' };
  };
  const iaRival = await immImplant(true), iaOn = await immImplant(false);
  r.immediateOverPlannedImplantIsAsked = iaRival.asked === 1 && /على السن 24 زرعة مخطّطة\./.test(iaRival.msg) && iaRival.saved && iaRival.imp === 1 && iaRival.dent === 2 && iaRival.ext === null
    && iaOn.asked === 1 && iaOn.saved && iaOn.imp === null && iaOn.dent === null;
  /* (٣) إزالةُ جهازٍ فوري: النصُّ لا يسمّي السنَّ القائم «مفقوداً»؛ وجهازٌ على أسنانٍ مفقودة يبقى نصُّه كما كان */
  const immUnit = [X(14), X(24, 'planned'), row(14, 'DENTURE', T_PART.id, 'planned', 'u-imm'), row(24, 'DENTURE', T_PART.id, 'planned', 'u-imm')];
  load(immUnit); w.renderTeeth(); const immBtn = w.SyDenture.removeBtnHtml(24); w.__DIALOG_ANSWER = false; await w.dentRemoveUnit(24);
  const immMsg = (w.__DIALOGS[0] || {}).message || '';
  load([X(14), X(15), row(14, 'DENTURE', T_PART.id, 'planned', 'u-n'), row(15, 'DENTURE', T_PART.id, 'planned', 'u-n')]); w.renderTeeth(); const nBtn = w.SyDenture.removeBtnHtml(14); w.__DIALOG_ANSWER = false; await w.dentRemoveUnit(14);
  const nMsg = (w.__DIALOGS[0] || {}).message || '';
  r.removalWordingKnowsImmediate = /الأسنان وقلعُها المخطّط تبقى كما هي\./.test(immMsg) && !/مفقودة/.test(immMsg) && /الأسنان وقلعُها المخطّط تبقى كما هي"/.test(immBtn) && !/مفقودة/.test(immBtn)
    && /الأسنان تبقى مفقودة كما هي\./.test(nMsg) && /الأسنان تبقى مفقودة"/.test(nBtn) && DB('teeth_status').filter(x => x.surface === 'DENTURE').length === 2;
  w.eval('currentTooth = null; currentSurface = null;');
  /* v712: اللوحتان مفلترتان بالتصنيف — يُفتح تصنيفُ كلِّ علاجٍ قبل البحث عنه (الجهازُ بـ«تعويضات متحركة» بالفحص، وغائبٌ عن كل شرائح الدفعة) */
  const bp = doc.createElement('div'); bp.id = 'batchPalette'; doc.body.appendChild(bp);
  w.eval('modeTxTab.batch = "implantology"'); w.renderBatchPalette();
  const bpImpl = bp.innerHTML;
  let bpAll = ''; w.eval('modeTxTabsOf(TREATMENTS)').forEach(x => { w.eval('modeTxTab.batch = ' + JSON.stringify(x[0])); w.renderBatchPalette(); bpAll += bp.innerHTML; });
  w.eval('modeTxTab.exam = "prosth_removable"'); w.renderExamBar();
  r.palettes = bpAll.indexOf('جهاز متحرك') === -1 && bpImpl.indexOf(T_IMPL.name) > -1 && $('examPalette').innerHTML.indexOf(T_FULL.name) > -1 && $('examPalette').innerHTML.indexOf(T_PART.name) > -1;

  /* ⑫ الفحص الأولي: الجهازُ القائم يُسجَّل بحالة الشريط — صفوفٌ بلا جلسة ولا خطوةٍ ثانية */
  load([X(36), X(37)]); w.eval('window.__examMode = true; examStatus = "existing_current"; examSelectedKey = null; examCount = 0;');
  w.examPick(T_PART.id);
  const exOpen = $('regionalAreaModal').classList.contains('open') && w.eval('examSelectedKey') === null;
  await w.SyDenture.confirmPick();
  const ex = DB('teeth_status').filter(x => x.surface === 'DENTURE');
  r.examRecordsExisting = exOpen && ex.length === 2 && ex.every(x => x.status === 'existing_current') && DB('ledger_sessions').length === 0 && !$('toothModal').classList.contains('open')
    && w.eval('examCount') === 1 && /«تراجع» يلغيه/.test(toasts()) && !w.SyDenture.saveReady();
  /* v711: «تراجع» يلغي الجهازَ المسجَّل بالفحص — صفوفُه تُحذف وقلعُ أسنانه يبقى */
  await w.examUndo();
  r.examUndoRemovesDenture = DB('teeth_status').filter(x => x.surface === 'DENTURE').length === 0 && DB('teeth_status').filter(x => x.surface === 'WHOLE').length === 2
    && !w.SyDenture.has(36) && w.eval('examCount') === 0 && /أُلغي تسجيل الجهاز/.test(toasts());
  /* جهازٌ كامل بالفحص على فكٍّ فيه أسنانٌ قائمة عليها علاجات: «تراجع» يعيد الأسنان بصفوفها */
  load(w.DENT_FULL_TEETH.L.filter(t => t !== 34 && t !== 35).map(t => X(t)).concat([row(34, 'O', K), row(35, 'CROWN_FULL', 'crown', 'planned'), row(11, 'O', K)]));
  w.eval('window.__examMode = true; examStatus = "existing_other"; examSelectedKey = null; examCount = 0; examUndoStack = [];');
  const fxBefore = JSON.stringify(DB('teeth_status').slice().sort((a, b) => (a.tooth_num + a.surface).localeCompare(b.tooth_num + b.surface))), fxMap = JSON.stringify(w.eval('teethMap'));
  w.examPick(T_FULL.id); w.dentArchToggle('L'); await w.SyDenture.confirmPick();
  const fxDone = DB('teeth_status').filter(x => x.surface === 'DENTURE').length === 14 && !DB('teeth_status').some(x => x.tooth_num === '34' && x.surface === 'O') && w.eval('examUndoStack.length') === 1;
  await w.examUndo();
  r.examUndoRestoresMarkedTeeth = fxDone && JSON.stringify(DB('teeth_status').slice().sort((a, b) => (a.tooth_num + a.surface).localeCompare(b.tooth_num + b.surface))) === fxBefore
    && JSON.stringify(w.eval('teethMap')) === fxMap && Object.keys(w.SyDenture.map()).length === 0;
  /* ختمُ قلعٍ ثم جهازٌ عليه ثم «تراجع» مرتين: الأولى تلغي الجهاز، والثانية القلع — لا جهازَ على سنٍّ قائم بأي لحظة */
  load([row(45, 'O', K)]); w.eval('window.__examMode = true; examStatus = "existing_other"; examSelectedKey = "extracted"; examCount = 0; examUndoStack = [];');
  await w.examStamp(46, 'O'); w.examPick(T_PART.id); await w.SyDenture.confirmPick();
  await w.examUndo(); const u1 = { dent: DB('teeth_status').some(x => x.surface === 'DENTURE'), whole: DB('teeth_status').some(x => x.tooth_num === '46' && x.surface === 'WHOLE') };
  await w.examUndo(); const u2 = DB('teeth_status').some(x => x.tooth_num === '46');
  r.examUndoOrderNeverStrandsDenture = u1.dent === false && u1.whole === true && u2 === false;
  /* نقرةُ الفحص الثانية على سنٍّ يعوّضه جهاز لا تزيل قلعَه */
  load([X(36), X(37, 'existing_other'), row(36, 'DENTURE', T_PART.id, 'completed', 'u1'), row(37, 'DENTURE', T_PART.id, 'completed', 'u1')]);
  w.eval('window.__examMode = true; examStatus = "existing_other"; examSelectedKey = "extracted"; examUndoStack = [];');
  await w.examStamp(36, 'O'); await w.examStamp(37, 'O');
  r.examClickKeepsExtractionUnderDenture = w.__OPS.length === 0 && DB('teeth_status').filter(x => x.surface === 'WHOLE').length === 2 && /السن 36 يعوّضه جهاز متحرك — أزل الجهاز أولاً/.test(toasts()) && w.eval('examUndoStack.length') === 0;
  w.eval('examStatus = "condition";'); w.__TOASTS.length = 0; $('regionalAreaModal').classList.remove('open'); w.examPick(T_PART.id);
  r.examConditionRefused = !$('regionalAreaModal').classList.contains('open') && /اختر «موجود»/.test(toasts());
  w.eval('examStatus = "existing_other"; examSelectedKey = "' + T_PART.id + '";'); w.__OPS = []; w.__TOASTS.length = 0;
  await w.examStamp(46, 'O');
  r.examStampNeverWritesDentureOnSurface = w.__OPS.length === 0 && /الجهاز المتحرك يُسجَّل من زرّه/.test(toasts());
  w.eval('window.__examMode = false; examSelectedKey = null;');

  /* ⑬ العرضُ التاريخي: خريطةُ ذلك اليوم مؤقتة، والحيّةُ تعود بهويتها */
  load(unitRows, unitSess); const live = w.SyDenture.map();
  w.SyDenture.histBegin(); const emptied = Object.keys(w.SyDenture.map()).length === 0;
  w.SyDenture.take({ tooth_num: '36', surface: 'DENTURE', treatment_key: T_PART.id, status: 'planned' });
  w.SyDenture.histBegin(); const again = Object.keys(w.SyDenture.map()).length === 0;
  w.SyDenture.take({ tooth_num: '37', surface: 'DENTURE', treatment_key: T_PART.id, status: 'planned' });
  const histUnit = w.SyDenture.units();
  w.SyDenture.histEnd();
  r.historyKeepsLiveMap = emptied && again && histUnit.length === 1 && histUnit[0].id === null && histUnit[0].teeth.join() === '37' && w.SyDenture.map() === live && w.SyDenture.has(14) && !w.SyDenture.has(37);
  w.eval('window.__historyMode = true;'); const hOpen = w.SyDenture.openPicker(T_PART.id, T_PART.name, null); w.eval('window.__historyMode = false;');
  r.historyReadOnly = hOpen === true && !$('regionalAreaModal').classList.contains('open') && /عرض تاريخي للقراءة فقط/.test(toasts());

  /* ⑬-ب «فك أدرد» (شريط الفحص الأولي): القائمُ يُعلَّم مفقوداً بحالة الشريط · الزرعةُ والقلعُ المخطّط والمفقودُ لا تُمسّ · بلا جلسة */
  const edRows = [row(36, 'O', K), row(46, 'WHOLE', 'implant'), X(45, 'planned'), X(31), row(11, 'O', K)];
  load(edRows); w.eval('window.__examMode = true; examStatus = "existing_current"; examCount = 0;');
  w.dentOpenEdentulous();
  const edOpen = $('regionalAreaModal').classList.contains('open') && $('regionalAreaTitle').textContent === '🦷 درد' && $('dentTeethGrid').style.display === 'none'
    && doc.querySelectorAll('#regionalQuadChips [data-dent-arch]').length === 3;
  await w.SyDenture.confirmPick(); const edNeedsArch = /اختر فكاً واحداً/.test(toasts()) && w.__OPS.length === 0;
  w.dentArchToggle('L');
  const edNote = $('dentPickNote').textContent.replace(/\s+/g, ' ');
  r.edentPicker = edOpen && edNeedsArch && /الفك السفلي: الأسنان القائمة \(13\) تُعلَّم مفقودة: /.test(edNote) && /يبقى كما هو: /.test(edNote) && /46 \(مزروع\)/.test(edNote) && /45 \(قلعه مخطّط/.test(edNote) && !/31/.test(edNote.split('يبقى كما هو')[1]);
  w.__DIALOG_ANSWER = false; await w.SyDenture.confirmPick();
  r.edentCancelWritesNothing = w.__DIALOGS.length === 1 && w.__OPS.length === 0 && $('regionalAreaModal').classList.contains('open') && w.__DIALOGS[0].danger === true
    && /على السن 36 علاجاتٌ مرسومة تُزال/.test(w.__DIALOGS[0].message) && /الفك السفلي — الأسنان القائمة \(13\) تُعلَّم مفقودة:/.test(w.__DIALOGS[0].message) && /«تراجع» بشريط الفحص يعيدها/.test(w.__DIALOGS[0].message);
  const edBefore = JSON.stringify(DB('teeth_status').slice().sort((a, b) => (a.tooth_num + a.surface).localeCompare(b.tooth_num + b.surface)));
  const edMapBefore = JSON.stringify(w.eval('teethMap'));
  w.__DIALOG_ANSWER = true; await w.SyDenture.confirmPick();
  const edW = DB('teeth_status').filter(x => x.surface === 'WHOLE' && x.treatment_key === 'extracted');
  r.edentMarks = edW.filter(x => x.status === 'existing_current').length === 13 && edW.length === 15
    && DB('teeth_status').find(x => x.tooth_num === '45').status === 'planned' && DB('teeth_status').find(x => x.tooth_num === '31').status === 'completed'
    && DB('teeth_status').find(x => x.tooth_num === '46').treatment_key === 'implant' && !DB('teeth_status').some(x => x.tooth_num === '36' && x.surface === 'O')
    && DB('teeth_status').some(x => x.tooth_num === '11' && x.surface === 'O') && !DB('teeth_status').some(x => x.surface === 'DENTURE')
    && DB('ledger_sessions').length === 0 && w.__REALLOC === 0 && w.eval('teethMap["36"].WHOLE') === 'extracted' && w.eval('teethMap["36"].__status.WHOLE') === 'existing_current'
    && !$('regionalAreaModal').classList.contains('open') && $('regionalAreaModal').classList.contains('sy-m-sm') && !w.SyDenture.pickerActive() && w.eval('examCount') === 13
    && /الفك السفلي: عُلّمت الأسنان القائمة مفقودة \(13\) — «تراجع» يعيدها/.test(toasts());
  /* v711: «تراجع» يعيد «فك أدرد» كاملاً — القاعدةُ والذاكرةُ كما كانتا حرفياً (والحشوةُ المرسومة على 36 تعود) */
  await w.examUndo();
  const edAfter = JSON.stringify(DB('teeth_status').map(x => { const c = Object.assign({}, x); return c; }).sort((a, b) => (a.tooth_num + a.surface).localeCompare(b.tooth_num + b.surface)));
  r.examUndoRestoresEdentulous = edAfter === edBefore && JSON.stringify(w.eval('teethMap')) === edMapBefore && w.eval('examCount') === 0 && w.eval('examUndoStack.length') === 0
    && DB('teeth_status').some(x => x.tooth_num === '36' && x.surface === 'O') && /أُلغي تسجيل الدرد/.test(toasts());
  w.dentOpenEdentulous(); w.dentArchToggle('L'); await w.SyDenture.confirmPick();   /* يُعاد التعليم لتكملة الحالات التالية */
  w.eval('examStatus = "condition";'); w.dentOpenEdentulous(); w.dentArchBoth(); await w.SyDenture.confirmPick();
  const edU = DB('teeth_status').filter(x => x.surface === 'WHOLE' && x.status === 'existing_other');
  r.edentBothArchesDefaultStatus = edU.length === 16 && /الفك العلوي والفك السفلي — الأسنان القائمة \(16\) تُعلَّم مفقودة:/.test(w.__DIALOGS[w.__DIALOGS.length - 1].message)
    && !DB('teeth_status').some(x => x.tooth_num === '11' && x.surface === 'O');
  w.__TOASTS.length = 0; w.__OPS = []; w.dentOpenEdentulous(); w.dentArchToggle('U'); await w.SyDenture.confirmPick();
  r.edentNothingToMark = /لا أسنان قائمة تُعلَّم/.test(toasts()) && w.__OPS.length === 0;
  w.closeModal('regionalAreaModal'); w.SyDenture.clearPending(); w.eval('window.__examMode = false; examStatus = "existing_other";');

  /* ⑬-ج «درد جزئي» ومن خارج الفحص (26/12/2026) */
  const sortDb = () => JSON.stringify(DB('teeth_status').slice().sort((a, b) => (a.tooth_num + a.surface).localeCompare(b.tooth_num + b.surface)));
  const line = a => { const c = doc.querySelector('#edentLine [data-edent="' + a + '"]'); return c ? Array.from(c.children).map(x => x.textContent).join(' | ') : ''; };
  const undoBtn = () => doc.querySelector('#edentLine .edent-undo');
  const pRows = [row(36, 'O', K), row(46, 'WHOLE', 'implant'), X(45, 'planned'), X(31), row(24, 'WHOLE', 'bridge')];
  load(pRows); w.eval('window.__examMode = false; examStatus = "existing_current"; examCount = 0; examUndoStack = []; pendingProviderId = "stale-doc";'); w.renderTeeth();
  const lineBefore = line('L') === 'درد جزئي سفلي | المفقود: 31' && line('U') === '' && !undoBtn();
  w.dentOpenEdentulous();
  const fullFirst = doc.querySelector('#dentScopeSeg [data-dent-scope="full"]').classList.contains('active') && !$('regionalAreaModal').classList.contains('dent-noarch');
  w.dentEdentScope('partial');
  const foot = () => doc.querySelector('#regionalAreaModal .btn-save-m').textContent;
  r.edentPartialPicker = fullFirst && doc.querySelector('#dentScopeSeg [data-dent-scope="partial"]').classList.contains('active') && $('regionalAreaModal').classList.contains('dent-noarch')
    && doc.querySelectorAll('#dentTeethGrid [data-dent-tooth]').length === 32 && !doc.querySelector('#dentTeethGrid .dent-on') && foot() === 'علّمها مفقودة'
    && cell(36).classList.contains('dent-stand') && cell(31).classList.contains('nse-x') && [46, 45, 24, 31].every(n => cell(n).classList.contains('dent-off') && cell(n).getAttribute('aria-disabled') === 'true');
  await w.SyDenture.confirmPick(); const pNeeds = /اختر سناً واحداً/.test(toasts()) && w.__OPS.length === 0;
  [46, 45, 24, 31, 37, 14, 15].forEach(n => w.dentToothToggle(n)); w.dentToothToggle(15);
  const pSel = Array.from(doc.querySelectorAll('#dentTeethGrid .dent-on')).map(x => x.getAttribute('data-dent-tooth')).sort().join() === '14,37' && /المحدَّد: 14، 37/.test($('dentPickNote').textContent);
  w.dentToothWhy(31); const pWhy = /السن 31: مفقود/.test(toasts());
  w.dentEdentScope('full'); w.dentEdentScope('partial'); const pKept = cell(14).classList.contains('dent-on');
  const pBefore = sortDb(), pMap = JSON.stringify(w.eval('teethMap'));
  await w.SyDenture.confirmPick();
  const pNew = DB('teeth_status').filter(x => x.treatment_key === 'extracted' && (x.tooth_num === '14' || x.tooth_num === '37'));
  r.edentPartialMarks = pNeeds && pSel && pWhy && pKept && w.__DIALOGS.length === 0 && pNew.length === 2 && pNew.every(x => x.surface === 'WHOLE' && x.status === 'existing_other' && x.provider_id !== 'stale-doc')
    && DB('teeth_status').length === 7 && DB('ledger_sessions').length === 0 && w.__REALLOC === 0 && w.eval('examUndoStack.length') === 0 && w.eval('examCount') === 0
    && /عُلّمت مفقودة \(2\): 14، 37 — «تراجع» يعيدها/.test(toasts()) && !$('regionalAreaModal').classList.contains('open') && !$('regionalAreaModal').classList.contains('dent-noarch') && $('dentScopeSeg').style.display === 'none' && foot() === 'متابعة';
  r.edentLinePartial = lineBefore && line('U') === 'درد جزئي علوي | المفقود: 14' && line('L') === 'درد جزئي سفلي | المفقود: 31، 37' && !!undoBtn();
  w.eval('window.__examMode = true;'); w.renderTeeth(); const hidInExam = !undoBtn(); w.eval('window.__examMode = false;'); w.renderTeeth();
  undoBtn().click(); await tick(20);
  r.edentUndoOutsideExam = hidInExam && sortDb() === pBefore && JSON.stringify(w.eval('teethMap')) === pMap && !undoBtn() && line('U') === '' && /أُلغي تسجيل الدرد/.test(toasts());
  /* سنٌّ عليه علاجٌ مرسوم ⇒ يُسأل؛ والرفضُ لا يكتب */
  w.dentOpenEdentulous(); w.dentEdentScope('partial'); w.dentToothToggle(36); w.__OPS = []; w.__DIALOG_ANSWER = false; await w.SyDenture.confirmPick();
  const pAsk = w.__DIALOGS.length === 1 && w.__OPS.length === 0 && w.__DIALOGS[0].danger === true && w.__DIALOGS[0].title === 'درد جزئي' && /الأسنان المحدَّدة \(1\) تُعلَّم مفقودة:/.test(w.__DIALOGS[0].message) && /«تراجع» تحت المخطط يعيدها/.test(w.__DIALOGS[0].message);
  w.__DIALOG_ANSWER = true; await w.SyDenture.confirmPick();
  /* تغيّرُ السن بعدها يُسقط «تراجع»: لا شيء يُداس */
  const gone = !DB('teeth_status').some(x => x.tooth_num === '36' && x.surface === 'O') && !!undoBtn();
  w.eval('teethMap["36"].WHOLE = "implant";'); w.renderTeeth(); w.__OPS = []; w.__TOASTS.length = 0;
  const stale = !undoBtn(); await w.dentEdentUndo();
  r.edentUndoStaleRefused = pAsk && gone && stale && w.__OPS.length === 0 && /تغيّرت الأسنان بعد هذه الخطوة/.test(toasts());
  /* سطرُ الدرد: كامل · زرعاتٌ تحته · رحى العقل وحدها ليست درداً · غيرُ البازغة لا تمنع الكامل · الجسرُ المنجز يعوّض والمخطّطُ لا · القلعُ المخطّط قائم */
  const FL = w.DENT_FULL_TEETH.L, FU = w.DENT_FULL_TEETH.U;
  const L1 = (rows) => { load(rows); w.renderTeeth(); return [line('U'), line('L')].join(' / '); };
  r.edentLineRules = L1(FL.concat([38, 48]).map(t => X(t))) === ' / درد كامل سفلي'
    && L1(FL.filter(t => t !== 33 && t !== 43).concat([38, 48]).map(t => X(t)).concat([row(33, 'WHOLE', 'implant'), row(43, 'WHOLE', 'implant')])) === ' / درد كامل سفلي | زرعات: 33، 43'
    && L1([X(18), X(28), X(38)]) === ' / '
    && L1(FU.map(t => X(t)).concat([X(18), row(28, 'COND', 'cond-unerupted', 'condition')])) === 'درد كامل علوي / '
    && /^درد جزئي علوي \| المفقود: 11، /.test(L1(FU.map(t => X(t)).concat([X(18)])))
    && L1([X(14), row(14, 'PONTIC', 'bridge'), row(13, 'WHOLE', 'bridge'), row(15, 'WHOLE', 'bridge')]) === ' / '
    && L1([X(14), row(14, 'PONTIC', 'bridge', 'planned')]) === 'درد جزئي علوي | المفقود: 14 / '
    && L1([X(14, 'planned')]) === ' / ' && L1([row(14, 'WHOLE', 'implant', 'planned')]) === 'درد جزئي علوي | المفقود: 14 / ' && L1([row(14, 'WHOLE', 'implant')]) === ' / '
    && L1([]) === ' / ' && $('edentLine').style.display === 'none';
  /* الجهازُ المتحرك لا يُلغي الدرد */
  r.edentLineUnderDenture = L1([X(36), X(37), row(36, 'DENTURE', T_PART.id, 'completed', 'u1'), row(37, 'DENTURE', T_PART.id, 'completed', 'u1')]) === ' / درد جزئي سفلي | المفقود: 36، 37';
  /* الأبواب المغلقة: التحديدُ المتعدد · المسودة · اللبني */
  load([]); const shut = (on, off, re) => { w.__TOASTS.length = 0; $('regionalAreaModal').classList.remove('open'); w.eval(on); w.dentOpenEdentulous(); w.eval(off); return !$('regionalAreaModal').classList.contains('open') && re.test(toasts()); };
  r.edentEntryGuards = shut('window.__batchMode = true;', 'window.__batchMode = false;', /أنهِ وضع التحديد المتعدد/) && shut('window.__draftMode = true;', 'window.__draftMode = false;', /أغلق المسودة/)
    && shut('window.__historyMode = true;', 'window.__historyMode = false;', /عرض تاريخي/) && shut("dentitionMode = 'primary';", "dentitionMode = 'permanent';", /الأسنان الدائمة/);
  /* المختلط: موضعٌ يعرض سناً لبنياً لا يُعلَّم مفقوداً */
  w.eval("dentitionMode = 'mixed'; flipState = { 15: 'primary' };");
  const mixU = w.eval('activeUpper()'), prim = w.DENT_FULL_TEETH.U.filter(t => mixU.indexOf(t) === -1);
  w.dentOpenEdentulous(); w.dentEdentScope('partial');
  r.edentMixedSkipsPrimary = prim.length > 0 && prim.every(t => cell(t).classList.contains('dent-off') && /مكانه سن لبني/.test(cell(t).getAttribute('title'))) && w.dentEdentCheck('U').skip.length === prim.length;
  w.closeModal('regionalAreaModal'); w.SyDenture.clearPending();
  /* مراجعة 26/12: ونافذةُ الجهاز الجزئي كذلك — الموضعُ اللبني باهتٌ لا يُنقر */
  w.SyDenture.openPicker(T_PART.id, T_PART.name, { arch: 'U' }); w.dentToothToggle(prim[0]);
  r.partialPickerSkipsPrimary = cell(prim[0]).classList.contains('dent-off') && !cell(prim[0]).classList.contains('dent-on') && /مكانه سن لبني/.test(cell(prim[0]).getAttribute('title'));
  w.closeModal('regionalAreaModal'); w.SyDenture.clearPending(); w.eval("dentitionMode = 'permanent'; flipState = {};");
  /* كبستان متتاليتان: حفظٌ واحد وسطرُ تراجعٍ واحد، والقفلُ يُفكّ بعدها */
  load([]); w.eval('window.__examMode = false;'); w.dentOpenEdentulous(); w.dentEdentScope('partial'); w.dentToothToggle(14); w.__OPS = [];
  const twoTaps = [w.SyDenture.confirmPick(), w.SyDenture.confirmPick()]; await Promise.all(twoTaps);
  const once = ops('teeth_status', 'upsert').length === 1 && ops('teeth_status', 'select').length <= 1;
  w.dentOpenEdentulous(); w.dentEdentScope('partial'); w.dentToothToggle(15); await w.SyDenture.confirmPick();
  r.confirmRunsOnce = once && DB('teeth_status').filter(x => x.treatment_key === 'extracted').length === 2;
  /* الورقةُ المطبوعة تسمّي الدرد */
  load(FL.concat([38, 48]).map(t => X(t)).concat([X(14)]));
  r.edentPrintLine = w.SyDenture.edentPrintLine() === 'درد جزئي علوي (المفقود: 14) &nbsp;•&nbsp; درد كامل سفلي';
  /* الجهازُ الجزئي على سنٍّ قائم: تأكيدٌ ثم يُعلَّم مفقوداً مع الحفظ — والرجوعُ لا يكتب */
  load([X(14), row(16, 'O', K)]); w.SyDenture.openPicker(T_PART.id, T_PART.name, { arch: 'U' }); w.dentToothToggle(16);
  w.__DIALOG_ANSWER = false; await w.SyDenture.confirmPick();
  const mk0 = w.__DIALOGS.length === 1 && /وبين المحدَّد أسنان قائمة \(1\):\n16\n/.test(w.__DIALOGS[0].message) && $('regionalAreaModal').classList.contains('open') && w.__OPS.length === 0;
  w.__DIALOG_ANSWER = true; await w.SyDenture.confirmPick(); const mk1 = w.__OPS.length === 0;
  w.pickStatus('completed'); $('toothCost').value = '100'; await w.saveToothTreatment();
  r.partialMarksStandingOnSave = mk0 && mk1 && DB('teeth_status').some(x => x.tooth_num === '16' && x.surface === 'WHOLE' && x.treatment_key === 'extracted' && x.status === 'existing_other') && !DB('teeth_status').some(x => x.tooth_num === '16' && x.surface === 'O')
    && DB('teeth_status').filter(x => x.surface === 'DENTURE').map(x => x.tooth_num).sort().join() === '14,16' && DB('ledger_sessions').length === 1 && DB('ledger_sessions')[0].unit_teeth === '14,16';
  w.eval('window.__examMode = false; examStatus = "existing_other"; pendingProviderId = null;');

  /* ⑭ نصوصُ الموضع والوحدات */
  r.areaText = w.dentAreaText('U', [16, 14, 15]) === 'الفك العلوي — الأسنان 14، 15، 16' && w.dentAreaText('L', [36]) === 'الفك السفلي — السن 36'
    && w.dentAreaText('U', w.DENT_FULL_TEETH.U) === 'الفك العلوي — كامل' && w.dentAreaText('U', w.DENT_FULL_TEETH.U.concat([18, 28])) === 'الفك العلوي — كامل'
    && w.dentAreaText('U', [24, 14, 15]) === 'الفك العلوي — الأسنان 14، 15، 24';
  r.countedNoun = w.dentTeethWord(1) === 'سن واحد' && w.dentTeethWord(2) === 'سنّان' && w.dentTeethWord(3) === '3 أسنان' && w.dentTeethWord(10) === '10 أسنان' && w.dentTeethWord(11) === '11 سناً' && w.dentTeethWord(14) === '14 سناً';
  /* v711: نقطةُ «موجود مسبقاً» الرمادية تختفي عن السن الذي يعوّضه الجهاز وحده — ونقطةُ المخطّط تبقى */
  load(w.DENT_FULL_TEETH.U.map(t => X(t, 'existing_other')).concat([X(18, 'existing_other'), row(16, 'SOCKET', 'socket-dressing', 'planned')])
    .concat(w.DENT_FULL_TEETH.U.map(t => row(t, 'DENTURE', T_FULL.id, 'completed', 'u-f'))));
  w.renderTeeth();
  const badge = n => doc.querySelector('.tooth-cell[data-tooth-cell="' + n + '"] .tooth-status-badge');
  r.greyDotsHiddenUnderDenture = !badge(17) && !badge(11) && !badge(27) && !!badge(18) && badge(18).classList.contains('status-existing_other') && !!badge(16) && badge(16).classList.contains('status-planned');
  r.typePredicates = w.SyDenture.isTp('denture_full') && w.SyDenture.isTp('denture_partial') && !w.SyDenture.isTp('arch') && w.SyDenture.isKey(T_FULL.id) && !w.SyDenture.isKey('whitening') && !w.SyDenture.isKey(null);
  /* وضعُ القراءة: لا منتقي ولا إزالة */
  load(unitRows, unitSess); const sub = w.SyDentSub.blockReadOnly; w.SyDentSub.blockReadOnly = () => true;
  const ro1 = w.SyDenture.openPicker(T_PART.id, T_PART.name, null); await w.dentRemoveUnit(14);
  w.SyDentSub.blockReadOnly = sub;
  r.readOnlyBlocks = ro1 === true && !$('regionalAreaModal').classList.contains('open') && w.__OPS.length === 0 && w.__DIALOGS.length === 0 && w.SyDenture.has(14);
  r.noJsErrors = (w.__ERRORS || []).length === 0;
  if (!r.noJsErrors) console.error('JS errors:', (w.__ERRORS || []).slice(0, 4));
  return r;
}


/* ── (٢-ب) v722 — الواجهة الإنجليزية: كلُّ نصٍّ التقطه السلوكُ أعلاه (عُقد نصّ · سمات · رسائل · حوارات) يمرّ بالمحرّك الحقيقي
   (theme.js + i18n-en.js) فلا يبقى فيه حرفٌ عربي خارج اسم العلاج (بياناتُ العيادة تبقى كما كُتبت)، ولا يضيع رقم. ── */
const I18N_NAMES = ['جهاز متحرك جزئي (هيكل معدني)', 'جهاز متحرك جزئي (أكريل)', 'جهاز متحرك كامل', 'جهاز <i id="xss">x</i>'];
function i18nEngine(over) {
  const F = f => (over && over[f] != null) ? over[f] : LIVE[f];
  const store = { 'sydent.lang': 'en' }, el = () => ({ getAttribute: () => null, setAttribute() {}, closest: () => null, nodeName: 'DIV' });
  const ctx = { console, setTimeout: () => 0, localStorage: { getItem: k => store[k] || null, setItem: (k, v) => { store[k] = v; } },
    location: { search: '', pathname: '/patient-profile.html', reload() {} },
    document: { readyState: 'complete', title: '', documentElement: { classList: { add() {} } }, body: el(), write() {}, querySelector: () => null, getElementById: () => null,
      addEventListener() {}, createTreeWalker: () => ({ nextNode: () => null }), createElement: () => Object.assign(el(), { addEventListener() {} }) },
    MutationObserver: function () { this.observe = () => {}; } };
  ctx.window = ctx; ctx.window.addEventListener = () => {}; vm.createContext(ctx);
  const theme = F('theme.js'), start = theme.indexOf('/* ── SyI18n'), end = theme.indexOf('})();', start) + 5;
  vm.runInContext(F('i18n-en.js'), ctx); vm.runInContext(theme.slice(start, end), ctx);
  return { t: s => ctx.window.SyI18n.t(s), dict: ctx.window.SyI18nDict };
}
function i18nChecks(strings, over) {
  const r = {}, AR = /[؀-ۿ]/, X = 'جهاز متحرك جزئي (أكريل)';
  let E; try { E = i18nEngine(over); } catch (e) { return { i18nEngineLoads: false }; }
  const mask = s => { I18N_NAMES.forEach((n, i) => { s = s.split(n).join('«N' + i + '»'); }); return s; };
  const numsOf = s => (mask(s).match(/\d+/g) || []).sort().join(' ');
  const has = s => strings.indexOf(s) > -1;
  /* قنواتُ الالتقاط الأربع حيّة: رسالة · سطرُ حوار · شريطُ الأجهزة · عنوانُ خلية */
  r.i18nCaptureAlive = strings.length >= 180 && has('↩️ أُلغي تسجيل الجهاز') && has('لن يتغيّر شيء آخر — الأسنان تبقى مفقودة كما هي.')
    && has(X + ' · الفك السفلي · سنّان · مخطط') && has('السن 36 — زراعة — مخطط · جهاز متحرك: ' + X);
  const left = [], lost = [], renamed = [];
  strings.forEach(s => {
    const o = String(E.t(s));
    if (AR.test(mask(o))) left.push(s);
    const a = numsOf(s).split(' ').filter(Boolean), b = numsOf(o).split(' ').filter(Boolean);
    if (a.some(n => { const i = b.indexOf(n); if (i === -1) return true; b.splice(i, 1); return false; })) lost.push(s);
    if (I18N_NAMES.some(n => s.split(n).length !== o.split(n).length)) renamed.push(s);
  });
  r.i18nNoArabicLeft = left.length === 0;
  if (left.length && !over) console.error('نصوصٌ بقيت عربية بالواجهة الإنجليزية:\n  ' + left.slice(0, 12).join('\n  '));
  r.i18nNumbersKept = lost.length === 0;
  r.i18nTreatmentNamesKept = renamed.length === 0;
  /* صياغاتٌ بعينها: المنطقة المتعددة · العدّ · وسمُ الخيار · قائمةُ الأسباب · ذيلُ الإزالة · الفكّان */
  const SPOT = [
    /* v737: رسالتا تعذّر رسم الجهاز عند الإنجاز — النصُّ نفسه بالصفحة (r.completionRollbackOnDrawFailure) */
    ['⚠️ تعذّر رسم الجهاز على المخطط — لم يُنجَز العلاج. تحقّق من الاتصال وأعد المحاولة', '⚠️ The denture could not be drawn on the chart — the treatment was not completed. Check the connection and try again'],
    ['✅ تم إكمال العلاج • وأُكمل الموعد المرتبط تلقائياً • ⚠️ تعذّر رسم الجهاز على المخطط — حدّث الصفحة وراجع المخطط', '✅ Treatment completed • and the linked appointment was completed automatically • ⚠️ the denture could not be drawn on the chart — refresh the page and review the chart'],
    [X + ' · الفك السفلي · سنّان · مخطط — بديل [خيار ب]', X + ' · Lower jaw · 2 teeth · planned — alternative [option B]'],
    ['✅ تم تسجيل ' + X + ' — الفك العلوي — كامل · الفك السفلي — كامل (جلسة لكل فك)', '✅ ' + X + ' recorded — Upper jaw — complete · Lower jaw — complete (one session per jaw)'],
    ['لا يقبل جهازاً كاملاً — 21 (ضمن جسر)، 24 (قلعه مخطّط — أنجز القلع أولاً). سجّله جهازاً جزئياً على الأسنان المفقودة.', 'Cannot take a complete denture — 21 (part of a bridge), 24 (extraction planned — complete the extraction first). Record it as a partial denture on the missing teeth.'],
    ['⚠️ تمت إزالة ' + X + ' — حُذف 2 مخطّط وتعذّر حذف الباقي — تحقّق من الاتصال وأعد المحاولة', '⚠️ ' + X + ' removed — 2 planned deleted, the rest could not be deleted — check the connection and try again'],
    ['✓ الفك العلوي والفك السفلي: عُلّمت الأسنان القائمة مفقودة (16) — «تراجع» يعيدها', '✓ Upper jaw and Lower jaw: standing teeth marked missing (16) — «Undo» restores them'],
    ['السن 36 — زراعة — مخطط · جهاز متحرك: ' + X, 'Tooth 36 — implant — planned · removable denture: ' + X],
    ['– ' + X + ' / الفك العلوي — الأسنان 14، 15 — 400000 ل.س [خيار أ]', '– ' + X + ' / Upper jaw — teeth 14, 15 — 400000 SYP [option A]'],
    ['⚠️ تمت إزالة الجسر وحذف 2 من جلساته المخطّطة — وتعذّر حذف الباقي', '⚠️ Bridge removed and 2 of its planned sessions deleted — but the rest could not be deleted'],
    ['– ' + X + ' / الفك السفلي — كامل — 14/11/2026 — 1,200,000 ل.س (مدفوع عليها 300,000)', '– ' + X + ' / Lower jaw — complete — 14/11/2026 — 1,200,000 SYP (300,000 paid on it)'],
    ['✅ تمت إزالة الجسر (مع دعامة معلّقة) وحذف جلسته المخطّطة · الزرعةُ البديلة رُسمت مكانه — حُذف العلاج المنجز من السجل', '✅ Bridge removed (with a dangling abutment) and its planned session deleted · the alternative implant was drawn in its place — the completed treatment was deleted from the ledger'],
    ['⚠️ تمت إزالة الزراعة — السن 13 قلعه مخطّط — تعذّر حذف العلاج المخطّط — تحقّق من الاتصال وأعد المحاولة', '⚠️ Implant removed — tooth 13 has a planned extraction — the planned treatment could not be deleted — check the connection and try again'],
    ['⚠️ حُفظ الفك العلوي — كامل فقط — network', '⚠️ Saved only: Upper jaw — complete — network'],
    [X + ' · الفك العلوي · سنّان · مخطط · فوري [خيار أ]', X + ' · Upper jaw · 2 teeth · planned · immediate [option A]'],
    ['✅ تم إكمال العلاج • وأُكمل الموعد المرتبط تلقائياً • ⚠️ قلع الأسنان 33، 43 ما زال مخطّطاً — أنجزه ليظهر سنُّ الجهاز', '✅ Treatment completed • and the linked appointment was completed automatically • ⚠️ the extraction of teeth 33, 43 is still planned — complete it to show the denture tooth'],
    ['🦷 قلع السن 24 مخطّط وعليه جهاز فوري — أزل الجهاز أولاً', '🦷 The extraction of tooth 24 is planned and an immediate denture sits on it — remove the denture first'],
    [X + ' — الفك العلوي — الأسنان 14، 24', X + ' — Upper jaw — teeth 14, 24'],
    [X + ' (الفك السفلي — كامل) ×2', X + ' (Lower jaw — complete) ×2'],
    ['12 سناً', '12 teeth'],
    ['المفقود: 36، 37', 'Missing: 36, 37'], ['زرعات: 33، 43', 'Implants: 33, 43'], ['درد جزئي سفلي', 'Lower: partial edentulism'],
    ['✓ عُلّمت مفقودة (2): 14، 37 — «تراجع» يعيدها', '✓ Marked missing (2): 14, 37 — «Undo» restores them']
  ];
  const off = SPOT.filter(p => E.t(p[0]) !== p[1]);
  r.i18nWording = off.length === 0;
  if (off.length && !over) off.forEach(p => console.error('صياغةٌ غير المتوقّعة: ' + p[0] + '\n   ⇐ ' + E.t(p[0])));
  /* قيمةٌ خارج الجداول المغلقة لا تُترجَم نصفَ ترجمة — يبقى السطر عربياً كاملاً */
  const WHOLE = ['✅ تم إكمال العلاج • ملاحظةٌ لم تُعرَّف', '🦷 السن 16: سببٌ لم يُعرَّف بعد', '✅ تمت إزالة الجسر بصيغةٍ لم تُعرَّف', '⚠️ تمت إزالة الزراعة — السن 13 بحالٍ لم تُعرَّف', X + ' · الفك السفلي · سنّان · حالةٌ جديدة'];
  r.i18nUnknownStaysWhole = WHOLE.every(s => E.t(s) === s);
  /* الأسبابُ المضافة للقاموس لا تدوس كلمةً قائمة فيه (تُقرأ بصفحاتٍ أخرى) */
  r.i18nOlderWordsUntouched = E.dict['مزروع'] === 'Implant' && E.dict['مقلوع'] === 'Extracted' && E.dict['مخطط'] === 'Planned';
  return r;
}

(async () => {
  const st = staticChecks(null);
  const w = await boot(null);
  const CNT = POOL.counter(); MK_R = CNT.make;
  const bh = await behave(w, true);
  MK_R = () => ({});
  const BAIL_R = POOL.bailing(CNT.once());   /* مفاتيحُ تُكتب مرةً واحدة بالتشغيل الحيّ ⇒ قيمتُها نهائية */
  const STR = Object.keys(w.__I18N || {});
  const res = Object.assign({}, st, bh, i18nChecks(STR, null));
  const keys = Object.keys(res), bad = keys.filter(k => !res[k]);
  if (process.argv.indexOf('--verbose') > -1 || bad.length) keys.forEach(k => console.log((res[k] ? '  ✓ ' : '  ✗ ') + k));
  if (bad.length) { console.log(`⛔ prove-denture: ${keys.length - bad.length}/${keys.length}`); process.exit(1); }
  if (process.argv.indexOf('--self-test') === -1) { console.log(`✅ prove-denture: ${keys.length}/${keys.length} توكيداً`); return; }

  /* ── (٣) الطفرات ── */
  const D = 'pp-denture.js', PD = 'pp-dental.js', PM = 'pp-modules.js', PH = 'patient-profile.html', AP = 'appointments.html', MG = 'migrations/202_removable_prosthetics_core.sql';
  const MUT = [
    /* 27/12/2026 — جسرٌ أو زرعة فوق جهازٍ قائم */
    ['denture-tooth-opens-on-favourites', PD, "      if (_dT) _txTab = _dT.category || 'other';\n", ''],
    ['services-not-first-on-denture-tooth', PD, "  var _svcTop = _srv.length > 0 && !!currentTooth", "  var _svcTop = false && !!currentTooth"],
    ['bridge-gate-removed', PD, "if (window.SyDenture && window.__batchMode !== true) { _dnFree = await", "if (false) { _dnFree = await"],
    ['teeth-stay-in-denture', PD, "(pendingTreatStatus !== 'completed' && pendingTreatStatus !== 'planned'))) await window.SyDenture.release(_sp.dentFree);", "(pendingTreatStatus !== 'completed' && pendingTreatStatus !== 'planned'))) { }"],
    ['released-although-session-failed', PD, "if (_sp.dentFree && _sp.dentFree.length && !_sp.unitError && (newSess ||", "if (_sp.dentFree && _sp.dentFree.length && !_sp.unitError && (true ||"],
    ['release-takes-planned-too', D, "return !!u && u.st !== 'planned' && dentIsPartialUnit(u);", "return !!u && dentIsPartialUnit(u);"],
    ['release-splits-full-denture', D, "return !!u && u.st !== 'planned' && dentIsPartialUnit(u);", "return !!u && u.st !== 'planned';"],
    ['release-failure-silent', D, "_dentFree = { out: out, err: true }; return false; }", "return false; }"],
    ['release-not-logged', D, "    window.logAudit('chart.remove', { entityType: 'patient', entityId: patientId, patientId: patientId, patientName: (typeof patient", "    false && window.logAudit('chart.remove', { entityType: 'patient', entityId: patientId, patientId: patientId, patientName: (typeof patient"],
    ['release-wipes-the-tooth', D, ".eq('surface', DENT_SURFACE).in('tooth_num', out.map(String));", ".in('tooth_num', out.map(String));"],
    ['planned-bridge-frees-at-once', D, "    return okP ? [] : null;", "    return okP ? free : null;"],
    ['completed-over-planned-allowed', D, "  if (status !== 'planned' && planned.length) {", "  if (false) {"],
    ['referred-bridge-allowed', D, "  if (status === 'referred') {", "  if (false) {"],
    ['full-denture-gate-open', D, "  if (full) { showToast('🦷 مكان الجسر ضمن", "  if (false) { showToast('🦷 مكان الجسر ضمن"],
    ['exam-stamps-bridge-on-denture', PM, "    if (_dnT) { showToast(", "    if (false) { showToast("],
    ['implant-not-asked', D, "  if (placed.length) { await dentAskImplantStays(", "  if (false) { await dentAskImplantStays("],
    ['implant-leaves-on-close', D, "  if (!out) return false;\n  await dentRelease(free);", "  await dentRelease(free);"],
    ['completion-keeps-denture-tooth', PH, "  if (window.SyDenture) { await window.SyDenture.release(window.SyDenture.freedBy(sess)); return window.SyDenture.freeText(); }\n  return '';\n", "  return '';\n"],
    ['completion-keeps-implant-abutment', D, "return isBridgeKey(sm.PONTIC) || isBridgeKey(sm.BRIDGE);", "return isBridgeKey(sm.PONTIC);"],
    ['bridge-completes-inside-full-denture', D, "  return full ? '🦷 مكان الجسر ضمن «' + dentUnitName(full) + '» — أزل الجهاز أولاً ثم", "  return false ? '🦷 مكان الجسر ضمن «' + dentUnitName(full) + '» — أزل الجهاز أولاً ثم"],
    ['appt-completion-keeps-denture-tooth', AP, "  await _apptDentureFree(s, hits.filter(function(h){ return h.surface === 'PONTIC' || h.surface === 'BRIDGE'; })", "  await _apptDentureFree(s, hits.filter(function(h){ return false; })"],
    ['appt-frees-planned-denture', AP, "return r.status !== 'planned' && _apptKeyPart(r.treatment_key) !== 'denture_full'; })", "return _apptKeyPart(r.treatment_key) !== 'denture_full'; })"],
    ['appt-splits-full-denture', AP, "return r.status !== 'planned' && _apptKeyPart(r.treatment_key) !== 'denture_full'; })", "return r.status !== 'planned'; })"],
    ['appt-crown-hook-removed', AP, "  if (_cr && _cr.implant_svc === 'crown' && apptImplantSite(s)) {", "  if (false) {"],
    ['button-on-planned-bridge', D, "    if (st[sf] === 'planned') return [];\n", ''],
    ['button-frees-one-tooth-of-bridge', D, "return dentFreeable(uid ? Object.keys(teethMap)", "return dentFreeable(false ? Object.keys(teethMap)"],
    ['button-missing', PD, "    _special = window.SyDenture.releaseBtnHtml(n) + _special;", "    "],
    ['abutment-frees-its-tooth', D, "return (t && S.kind(t) === 'crown') ? dentFreeable(", "return t ? dentFreeable("],
    ['abutment-refused-under-full', D, "return (t && S.kind(t) === 'crown') ? dentCrownWhy(", "return t ? dentCrownWhy("],
    ['crown-saved-without-asking', 'pp-implant-svc.js', "  if (dnFree.length && !(await SyDialog.confirm(", "  if (false && !(await SyDialog.confirm("],
    ['lab-path-keeps-denture-tooth', 'pp-clinical.js', "    if (newSess && _sp.dentFree && _sp.dentFree.length && !_sp.unitError) await window.SyDenture.release(_sp.dentFree);", ""],
    ['paint-draws-nothing', D, "        svg.insertAdjacentHTML(inUnit ? 'beforeend' : 'afterbegin', dentFacialLayer(n, cx, inUnit, !(ghost || onImplant)));\n", ''],
    ['planned-drawn-solid', D, "var a = txPathAttrs(st, c.fill, c.stroke, pid, 0.92);", "var a = txPathAttrs('completed', c.fill, c.stroke, pid, 0.92);"],
    ['no-connector', D, "      var n = row[i], inUnit = cx.has(n);\n", "      var n = row[i], inUnit = cx.has(n); if (!inUnit) continue;\n"],
    ['base-bleeds-wrong-side', D, "var xL = Lf ? -dentBleed(n, cx.midLeft(n)) : 5, xR = Rf ? 100 + dentBleed(n, cx.midRight(n)) : 95;", "var xL = Rf ? -dentBleed(n, cx.midLeft(n)) : 5, xR = Lf ? 100 + dentBleed(n, cx.midRight(n)) : 95;"],
    ['midline-gap-left-open', D, "midLeft: function (n) { return row.indexOf(n) === mid - 1; }, midRight: function (n) { return row.indexOf(n) === mid; },", "midLeft: function (n) { return false; }, midRight: function (n) { return false; },"],
    ['bases-overlap-again', D, "return Math.round((px * 100 / w + (acrossMidline ? DENT_BLEED_EPS_MID : DENT_BLEED_EPS)) * 100) / 100;", "return 24;"],
    /* v739 (M209): الرسمُ الجديد والضمّات */
    ['connector-in-front-again', D, "svg.insertAdjacentHTML(inUnit ? 'beforeend' : 'afterbegin', dentFacialLayer(", "svg.insertAdjacentHTML('beforeend', dentFacialLayer("],
    ['connector-thin-again', D, "var DENT_CONN_T = 69, DENT_CONN_B = 83;", "var DENT_CONN_T = 75, DENT_CONN_B = 78;"],
    ['gum-step-between-teeth', D, "var pL = Lf ? Math.min(a.cervicalY, toothAnatomy(nl).cervicalY) - DENT_PAPILLA :", "var pL = Lf ? a.cervicalY - DENT_PAPILLA :"],
    ['gum-square-again', D, "  pb.C(sx + (50 - sx) * 0.3, pL, 50 - w * 0.9, Z, 50, Z).C(50 + w * 0.9, Z, ex - (ex - 50) * 0.3, pR, ex, pR);\n", "  pb.L(ex, pR);\n"],
    ['seam-filter-kept', D, "        dentFlatten(svg, false, n);\n", ''],
    ['print-highlight-becomes-white-blob', D, "'<defs><radialGradient id=\"hidn' + n + '\">", "'<defs><radialGradient id=\"dnh' + n + '\">"],
    ['print-keeps-svg-filter', 'patient-profile.css', "  #printRoot .dent-fx{filter:none !important;}", ""],
    ['filter-defs-outside-the-svg', D, "  svg.insertAdjacentHTML('afterbegin', '<defs class=\"dent-fxd\"><filter id=\"' + fid + '\"", "  document.body.insertAdjacentHTML('beforeend', '<defs class=\"dent-fxd\"><filter id=\"' + fid + '\""],
    ['full-denture-gets-occlusal-base', D, "  if (cx.partial) inner += '<g' + (u.arch === 'L'", "  if (true) inner += '<g' + (u.arch === 'L'"],
    ['partial-loses-occlusal-base', D, "      if (osvg && (cx.partial || toothToo) && !dentLayerOf(osvg, u)) {", "      if (osvg && toothToo && !dentLayerOf(osvg, u)) {"],
    ['body-translucent-again', D, "<rect width=\"5\" height=\"5\" style=\"fill:' + back + '\"/>", ""],
    ['clasp-floats-off-the-saddle', D, "var x0 = adj ? (near === 'L' ? -(gap + 6.5) : 100 + gap + 6.5) : (near === 'L' ? -2 : 102)", "var x0 = (near === 'L' ? -2 : 102)"],
    ['adjacent-clasp-drags-connector', D, "if (i < 0 || set[row[i - 1]] || set[row[i + 1]]) return;", "if (i < 0) return;"],
    ['far-clasp-without-connector', D, "    var i = row.indexOf(t); if (i < 0 || set[row[i - 1]] || set[row[i + 1]]) return;\n    all.push(i);\n", "    var i = row.indexOf(t); if (i < 0 || set[row[i - 1]] || set[row[i + 1]]) return;\n"],
    ['clasp-not-drawn', D, "      if (fs && !has(fs)) fs.insertAdjacentHTML('beforeend', dentLayerHtml(u, 'dent-clasp', dentClaspFacial(t, cx, near, adj, u.st), u.arch === 'U' ? 'translate(0,210) scale(1,-1)' : ''));\n", ''],
    ['clasp-chip-missing', D, " + dentClaspChip(u) + '</span>';", " + '</span>';"],
    ['undo-extraction-shown-on-denture-tooth', 'pp-dental.js', "  else if ((isAlreadyExtracted || _extPlanned) && window.SyDenture && window.SyDenture.has(n)) _special = '';\n", ''],
    ['clasp-auto-on-unfit-tooth', D, "picks.forEach(function (t) { if (dentClaspOk(t) && cand.indexOf(t) === -1) cand.push(t); });", "picks.forEach(function (t) { if (cand.indexOf(t) === -1) cand.push(t); });"],
    ['clasp-auto-both-ends-again', D, "      : (!dentIsIncisor(mes) ? [mes] : dis.filter(function (t) { return !dentIsIncisor(t); }));", "      : [mes].concat(dis);"],
    ['clasp-auto-on-incisor', D, "      : (!dentIsIncisor(mes) ? [mes] : dis.filter(", "      : (true ? [mes] : dis.filter("],
    ['clasp-auto-no-distal-fallback', D, "      : (!dentIsIncisor(mes) ? [mes] : dis.filter(function (t) { return !dentIsIncisor(t); }));", "      : (!dentIsIncisor(mes) ? [mes] : []);"],
    ['clasp-auto-distal-incisor-kept', D, "      : (!dentIsIncisor(mes) ? [mes] : dis.filter(function (t) { return !dentIsIncisor(t); }));", "      : (!dentIsIncisor(mes) ? [mes] : dis);"],
    ['clasp-auto-midline-saddle-bare', D, "    var picks = (mes === null) ? dis.filter(function (t) { return !dentIsIncisor(t); })", "    var picks = (mes === null) ? []"],
    ['clasp-mesial-side-flipped', D, "  return qa !== qb || (nb % 10) < (t % 10);", "  return qa !== qb || (nb % 10) > (t % 10);"],
    ['clasp-incisor-test-wrong', D, "function dentIsIncisor(n) { var d = parseInt(n, 10) % 10; return d === 1 || d === 2; }", "function dentIsIncisor(n) { var d = parseInt(n, 10) % 10; return d === 1; }"],
    ['clasp-on-planned-extraction', D, "  if (s.standing) return true;\n  var sm = teethMap[String(n)] || {};\n  return !s.ok && !s.implant", "  if (s.standing || s.imm) return true;\n  var sm = teethMap[String(n)] || {};\n  return !s.ok && !s.implant"],
    ['clasp-max-ignored', D, "    if (c.length > DENT_CLASP_MAX / 2) c = [c[0], c[c.length - 1]];\n", ''],
    ['clasp-explicit-ignored', D, "var list = (u.clasps !== null && u.clasps !== undefined) ? dentClaspParse(u.clasps) : dentClaspAuto(u);", "var list = dentClaspAuto(u);"],
    ['clasp-list-not-filtered', D, "return dentSortTeeth(list.filter(function (t) { return dentArchOf(t) === u.arch && u.teeth.indexOf(t) === -1 && dentClaspOk(t); }), u.arch);", "return dentSortTeeth(list, u.arch);"],
    ['clasp-empty-list-reads-auto', D, "clasps: (row.denture_clasps === null || row.denture_clasps === undefined) ? null : String(row.denture_clasps)", "clasps: row.denture_clasps ? String(row.denture_clasps) : null"],
    ['clasp-save-one-row', D, "    .in('tooth_num', u.teeth.map(String));\n  if (r && r.error) { console.error('dentClaspSave:'", "    .eq('tooth_num', String(u.teeth[0]));\n  if (r && r.error) { console.error('dentClaspSave:'"],
    ['clasp-save-touches-other-surfaces', D, ".eq('doctor_id', currentUser.id).eq('patient_id', patientId).eq('surface', DENT_SURFACE)\n    .in('tooth_num', u.teeth.map(String));", ".eq('doctor_id', currentUser.id).eq('patient_id', patientId)\n    .in('tooth_num', u.teeth.map(String));"],
    ['clasp-save-ignores-readonly', D, "  if (window.SyDentSub && window.SyDentSub.blockReadOnly()) return false;   /* وضعُ القراءة: لا كتابة */\n", ''],
    ['clasp-save-in-history', D, "  if (window.__historyMode) { showToast('🕰️ عرض تاريخي للقراءة فقط — أنهِ العرض للتعديل'); return false; }\n  var val = (list === null)", "  var val = (list === null)"],
    ['clasp-failure-changes-state', D, "showToast('❌ تعذّر حفظ الضمّات: ' + (r.error.message || 'خطأ بالاتصال')); return false; }", "showToast('❌ تعذّر حفظ الضمّات: ' + (r.error.message || 'خطأ بالاتصال')); }"],
    ['clasp-toggle-accepts-unfit', D, "if (!dentClaspOk(n) || dentArchOf(n) !== u.arch) return false; cur.push(n);", "cur.push(n);"],
    ['m209-format-open', 'migrations/209_denture_clasps.sql', "CHECK (denture_clasps IS NULL OR (surface = 'DENTURE' AND denture_clasps ~ '^([1-4][1-8](,[1-4][1-8]){0,15})?$'));", "CHECK (denture_clasps IS NULL OR surface = 'DENTURE');"],
    ['m209-backfills', 'migrations/209_denture_clasps.sql', "COMMIT;\n", "UPDATE public.teeth_status SET denture_clasps = '' WHERE surface = 'DENTURE';\nCOMMIT;\n"],
    ['m209-mirror-drifts', 'db/schema.sql', '    "denture_clasps" "text",\n    CONSTRAINT "teeth_status_denture_clasps_format"', '    CONSTRAINT "teeth_status_denture_clasps_format"'],
    ['m209-not-in-build-plan', 'scripts/db-bootstrap.py', "    'migrations/209_denture_clasps.sql',", "    # 'migrations/209_denture_clasps.sql',"],
    ['css-back-ignores-light-theme', 'patient-profile.css', ':root[data-theme="light"] .jaw-wrap{--dent-back:var(--bg3);}\n', ''],
    ['css-span-keeps-shadow-filter', 'patient-profile.css', ":root[data-theme=\"light\"] .tooth-shape.dent-flat,", ""],
    ['i18n-clasp-chip-untranslated', 'i18n-en.js', "    [/^(ضمّة|ضمّات): (\\d+(?:، \\d+)*)$/, function (m, k, l) { return (k === 'ضمّة' ? 'Clasp: ' : 'Clasps: ') + nums(l); }],\n", ''],
    ['i18n-clasp-tip-untranslated', 'i18n-en.js', "'الضمّات': 'Clasps', 'ضمّة:': 'Clasp:',", "'الضمّات': 'Clasps',"],
    ['rows-upsert-not-insert', D, "var r = await window.sb.from('teeth_status').insert(rows);", "var r = await window.sb.from('teeth_status').upsert(rows, { onConflict: 'doctor_id,patient_id,tooth_num,surface' });"],
    ['no-rollback', D, "var rb = await window.sb.from('ledger_sessions').delete().eq('id', sess.id).eq('doctor_id', currentUser.id);", "var rb = null;"],
    ['unit-not-session-id', D, "sess = rS.data; unitId = sess.id;", "sess = rS.data; unitId = dentUuid();"],
    ['existing-creates-session', D, "var billable = (status === 'completed' || status === 'planned');", "var billable = true;"],
    ['condition-accepted', D, "if (status === 'condition') { showToast('🩺 «مراقبة» لا تُسجَّل لجهازٍ متحرك — اختر منجز أو مخطّط أو موجود مسبقاً'); return; }", ''],
    ['no-revalidation', D, "if (bad) { showToast('⚠️ تغيّر المخطط — ' + bad); return; }\n  var billable", "var billable"],
    ['mark-missing-skipped', D, "var mErr = await dentMarkMissing(markNow, pendingProviderId);\n      if (mErr) { failMsg", "var mErr = '';\n      if (mErr) { failMsg"],
    ['failure-drops-step-context', D, "  if (!made.length) { showToast('⚠️ ' + (failMsg || 'لم يُحفظ الجهاز')); return; }\n  pendingDenture = null;", "  pendingDenture = null;\n  if (!made.length) { showToast('⚠️ ' + (failMsg || 'لم يُحفظ الجهاز')); return; }"],
    ['area-text-unsorted', D, "var sorted = nums.slice().sort(function (a, b) { return a - b; });", "var sorted = nums.slice();"],
    ['standing-not-confirmed', D, "if (toMark.length && !await dentAskMarkMissing(", "if (false && !await dentAskMarkMissing("],
    ['blockers-ignored', D, "if (c.blockers.length) {\n        showToast(", "if (false) {\n        showToast("],
    ['planned-extraction-treated-as-standing', D, "  if (typeof isExtractionPlanned === 'function' && isExtractionPlanned(n)) return { ok: true, imm: true, why: 'قلعه مخطّط — جهاز فوري (يُسجَّل مخطّطاً)' };\n", ''],
    ['immediate-implant-session-not-asked', D, "if ((b.alt && b.implant) || dentHasPlannedImplantSession(t)) impT.push(t);", "if (b.alt && b.implant) impT.push(t);"],
    ['immediate-step-opens-on-done', D, "  if (typeof pickStatus === 'function' && pd.units.some(function (u) { return dentOpenExtractions(u.teeth).length > 0; })) pickStatus('planned');\n", ''],
    ['every-denture-step-opens-on-planned', D, "pd.units.some(function (u) { return dentOpenExtractions(u.teeth).length > 0; })) pickStatus('planned');", "true) pickStatus('planned');"],
    ['immediate-removal-says-missing', D, "(dentOpenExtractions(u.teeth).length\n        ? 'لن يتغيّر شيء آخر — الأسنان وقلعُها المخطّط تبقى كما هي.'", "(false\n        ? 'لن يتغيّر شيء آخر — الأسنان وقلعُها المخطّط تبقى كما هي.'"],
    ['immediate-remove-button-says-missing', D, "'title=\"' + (dentOpenExtractions(u.teeth).length ? ", "'title=\"' + (false ? "],
    ['immediate-blocked-again', D, "return { ok: true, imm: true, why: 'قلعه مخطّط — جهاز فوري (يُسجَّل مخطّطاً)' };", "return { ok: false, block: true, why: 'قلعه مخطّط — جهاز فوري (يُسجَّل مخطّطاً)' };"],
    ['immediate-preselected', D, "return s.ok ? (!s.alt && !s.imm) :", "return s.ok ? (!s.alt) :"],
    ['immediate-recorded-as-done', D, "  if (immAll.length && status !== 'planned') {", "  if (false) {"],
    ['immediate-in-exam', D, "  if (s.imm && pendingDenture && pendingDenture.exam) return { ok: false, block: true, why: 'قلعه مخطّط — أنجز القلع أولاً' };\n", ''],
    ['immediate-full-marks-teeth-missing', D, "    else if (s.imm) imms.push(t);", "    else if (s.imm) standing.push(t);"],
    ['immediate-chip-untagged', D, "      + (dentOpenExtractions(u.teeth).length ? ' · فوري' : '') + escapeHtml(dentOptBadgeText(dentSessionOfUnit(u))) + dentClaspChip(u) + '</span>';", "      + escapeHtml(dentOptBadgeText(dentSessionOfUnit(u))) + dentClaspChip(u) + '</span>';"],
    ['immediate-tag-on-every-tooth', D, "((n && dentOpenExtractions([n]).length) ? ' <span class=\"dent-imm\">", "(true ? ' <span class=\"dent-imm\">"],
    ['immediate-tag-outlives-extraction', D, "  return (teeth || []).filter(function (t) { return typeof isExtractionPlanned === 'function' && isExtractionPlanned(t); })", "  return (teeth || []).filter(function (t) { return typeof isExtracted === 'function' && isExtracted(t); })"],
    ['completion-note-silent', D, "  return open.length ? '⚠️ قلع ' + dentTeethPhrase(open)", "  return false ? '⚠️ قلع ' + dentTeethPhrase(open)"],
    ['completion-note-for-any-session', D, "  if (!sess || sess.tooth_num || !sess.unit_teeth) return '';\n  var open = dentOpenExtractions(dentSessTeeth(sess));", "  if (!sess) return '';\n  var open = dentOpenExtractions(dentSessTeeth(sess));"],
    ['sess-where-on-tooth-sessions', D, "  if (!s || s.tooth_num || !s.unit_teeth || (s.arch !== 'U' && s.arch !== 'L')) return '';", "  if (!s || !s.unit_teeth || (s.arch !== 'U' && s.arch !== 'L')) return '';"],
    ['print-line-forgets-status', D, "    return escapeHtml(dentUnitName(u) + ' — ' + dentAreaText(u.arch, u.teeth) + st + ", "    return escapeHtml(dentUnitName(u) + ' — ' + dentAreaText(u.arch, u.teeth) + "],
    ['chart-print-line-dropped', PD, "  if (_dentLine) h += '<div class=\"cp-dent\"", "  if (false) h += '<div class=\"cp-dent\""],
    ['planned-extraction-deletable-under-immediate', PH, "      && typeof isExtractionPlanned === 'function' && isExtractionPlanned(sess.tooth_num)) {\n    showToast('🦷 قلع السن '", "      && false) {\n    showToast('🦷 قلع السن '"],
    ['planned-extraction-row-orphaned', PH, "\n      && !(typeof isExtractionPlanned === 'function' && isExtractionPlanned(sess.tooth_num)));", ");"],
    ['timeline-names-jaw-only', 'pp-timeline.js', "      toothPart = ' — ' + escapeHtml(((window.SyDenture && window.SyDenture.sessWhere) ? window.SyDenture.sessWhere(s) : '') || ARCH_LABELS[s.arch]);", "      toothPart = ' — ' + escapeHtml(ARCH_LABELS[s.arch]);"],
    ['plan-card-names-jaw-only', 'pp-plan.js', "' (' + (planDentWhere(s) || ARCH_LABELS[s.arch]) + ')'", "' (' + ARCH_LABELS[s.arch] + ')'"],
    ['i18n-immediate-chip-untranslated', 'i18n-en.js', "'(?: · ' + ST_RE + ')?( · فوري)?' + OPT_RE + '$'), function (m, n, a, c, st, imm, o)", "'(?: · ' + ST_RE + ')?()' + OPT_RE + '$'), function (m, n, a, c, st, imm, o)"],
    ['bare-implant-not-preselected', D, "(!!s.carry && !dentCarryPlannedFixed(t));", "false;"],
    ['wisdom-preselected', D, "    if ((t % 10) === 8) return false;\n    var s = dentToothState(t);\n    if (s.over)", "    var s = dentToothState(t);\n    if (s.over)"],
    ['planned-site-preselected', D, "return s.ok ? (!s.alt && !s.imm) :", "return s.ok ? (!s.imm) :"],
    ['save-ready-always', D, "&& pendingRegionalType === 'arch' && pendingToothStatus === pd.key && !currentTooth && !window.__batchMode && !window.__examMode);", ");"],
    ['picker-not-reset', PD, "  if (window.SyDenture) window.SyDenture.pickerReset();   /* M202: النافذةُ مشتركة مع منتقي الجهاز المتحرك */\n", ''],
    ['exam-click-unextracts', PM, "      if (window.SyDenture && window.SyDenture.has(n)) { showToast('🦷 السن ' + n + ' يعوّضه جهاز متحرك — أزل الجهاز أولاً'); return; }\n", ''],
    ['exam-undo-skips-denture', PM, "if (a.type === 'denture' || a.type === 'edent') {", "if (false) {"],
    ['exam-undo-not-pushed', D, "    if (typeof examUndoStack !== 'undefined') examUndoStack.push(undo);\n    done.push(", "    done.push("],
    ['edent-undo-not-pushed', D, "    if (typeof examUndoStack !== 'undefined') examUndoStack.push(undo);\n    if (!err", "    if (!err"],
    ['restore-keeps-current-rows', D, "    .in('tooth_num', tns).neq('surface', 'DENTURE');\n  if (d && d.error) return d.error.message || 'تعذّر المحو';", "    .in('tooth_num', []).neq('surface', 'DENTURE');\n  if (d && d.error) return d.error.message || 'تعذّر المحو';"],
    ['restore-drops-snapshot', D, "    var i = await window.sb.from('teeth_status').insert(rows);\n    if (i && i.error) return i.error.message || 'تعذّرت الاستعادة';", "    var i = null;"],
    ['undo-leaves-denture-rows', D, "if (a.type === 'denture' && a.unit) {", "if (false) {"],
    ['spacer-on-denture-tooth', PD, "      if (window.SyDenture.has(n) && isSpacerKey(t.id)) return false;   /* v711: حافظ المسافة */\n", ''],
    ['clear-tooth-unguarded', PD, "  if (window.SyDenture && window.SyDenture.has(currentTooth) && ((typeof isExtracted === 'function' && isExtracted(currentTooth)) || isImplant(currentTooth))) {", "  if (false) {"],
    ['clear-tooth-eats-implant-under-denture', PD, "((typeof isExtracted === 'function' && isExtracted(currentTooth)) || isImplant(currentTooth))) {", "((typeof isExtracted === 'function' && isExtracted(currentTooth)))) {"],
    ['bridge-removal-blocked-on-denture-tooth', PD, "if (window.SyDenture && window.SyDenture.has(num) && !isBridgeTooth(num)) {", "if (window.SyDenture && window.SyDenture.has(num)) {"],
    ['implant-gate-back-on-denture-tooth', PD, "      if (window.SyDenture.has(n) && isSpacerKey(t.id)) return false;   /* v711: حافظ المسافة */", "      if (window.SyDenture.has(n)) return false;"],
    ['planned-implant-blocks-again', D, "    if (plannedImp) return { ok: true, alt: true, implant: true, why: 'زرعة مخطّطة — الجهاز فوقها أو بديل عنها' };", "    if (false) return { ok: true, alt: true, implant: true, why: 'زرعة مخطّطة — الجهاز فوقها أو بديل عنها' };"],
    ['completed-implant-replaced-by-partial', D, "    return { ok: false, block: true, implant: true, carry: !cw, why: cw || 'مزروع' };", "    return { ok: true, alt: true, implant: true, why: 'مزروع' };"],
    ['placed-implant-not-offered-to-a-partial', D, "    return { ok: false, block: true, implant: true, carry: !cw, why: cw || 'مزروع' };", "    return { ok: false, block: true, implant: true, why: 'مزروع' };"],
    ['implant-tap-ignored', D, "if (!st.ok && !st.standing && !st.carry) return; }", "if (!st.ok && !st.standing) return; }"],
    ['implant-note-missing', D, "      if (cyOn.length) lines.push(", "      if (false) lines.push("],
    ['planned-pontic-blocks-again', D, "return (((sm.__status || {}).PONTIC) === 'planned') ? { ok: true, alt: true, why:", "return false ? { ok: true, alt: true, why:"],
    ['completed-pontic-replaceable', D, "return (((sm.__status || {}).PONTIC) === 'planned') ? { ok: true, alt: true, why:", "return true ? { ok: true, alt: true, why:"],
    ['abutment-treated-as-standing', D, "  if (isBridgeKey(sm.WHOLE)) return { ok: false, block: true, why: 'ضمن جسر' };\n", ''],
    ['implants-block-overdenture', D, "    if (s.block && s.carry) implants.push(t);   /* ج6: زرعةٌ عليها تاجٌ أو جسرٌ منجز سنٌّ قائم ⇒ مانعٌ بسببه (كان الكاملُ يُسجَّل فوقها بلا تنبيه) */\n    else if (s.block) blockers.push", "    if (s.block) blockers.push"],
    ['revalidation-rejects-overdenture', D, "if (s.block && !s.carry) return", "if (s.block && !(pd.kind === 'partial' && s.carry)) return"],
    ['artificial-tooth-over-pontic', D, "    if (!bandOnly) inner += dentToothSvg(toothAnatomy(n).outlineD, st, c, 'dn' + n);", "    if (true) inner += dentToothSvg(toothAnatomy(n).outlineD, st, c, 'dn' + n);"],
    ['occlusal-drawn-over-pontic', D, "      var toothToo = inUnit && (ghost || onImplant);\n", "      var toothToo = inUnit;\n"],
    ['implant-keeps-band-only', D, "dentFacialLayer(n, cx, inUnit, !(ghost || onImplant)));", "dentFacialLayer(n, cx, inUnit, !ghost));"],
    ['implant-crown-stays-under-denture', D, "      if (onImplant && svg) dentHideImplantCrown(svg);\n", ''],
    ['implant-fixture-hidden-too', D, "var ps = svg.querySelectorAll('path[clip-path^=\"url(#cclip\"]');", "var ps = svg.querySelectorAll('path');"],
    ['occlusal-implant-shows-through', D, "        if (inUnit && onImplant) dentHideOccImplant(osvg);\n", ''],
    ['occlusal-denture-missing-over-implant', D, "      var toothToo = inUnit && (ghost || onImplant);\n      /* v739:", "      var toothToo = inUnit && ghost;\n      /* v739:"],
    ['implant-cell-not-titled', D, "        cell.setAttribute('title', (cell.getAttribute('title') || ('السن ' + n)) + ' · جهاز متحرك: ' + dentUnitName(u));\n", ''],
    ['implant-cell-titled-twice', D, "else if (cell && !cell.hasAttribute('data-dent-title')) {", "else if (cell) {"],
    ['restore-missing-noop', D, "  if (!dentHas(tn)) return false;\n  var sm = teethMap[tn] || {};", "  return false;\n  var sm = teethMap[tn] || {};"],
    ['restore-missing-hits-any-tooth', D, "  if (!dentHas(tn)) return false;\n  var sm = teethMap[tn] || {};", "  var sm = teethMap[tn] || {};"],
    ['restore-missing-overwrites-row', D, "  if (sm.WHOLE || (typeof isExtracted === 'function' && isExtracted(tn)) || (typeof isImplant === 'function' && isImplant(tn))) return false;\n", ''],
    ['exam-unstamp-leaves-standing-under-denture', PM, "err = await _examPut(n, 'WHOLE', 'extracted', extractionStatusUnderImplant(n)) || await _examDel(", "err = await _examDel(n, ['WHOLE']) || await _examDel("],
    ['session-delete-leaves-standing-under-denture', PH, "        await window.SyDenture.restoreMissing(sess.tooth_num);\n", ''],
    ['pending-writes-rows', D, "    if (asPending) pendingMade.push(", "    if (false) pendingMade.push("],
    ['unit-teeth-not-saved', D, "unit_teeth: dentTeethCsv(u.teeth)   /* M204 */", "unit_teeth: null"],
    ['no-option-tagging', D, "if (sess && status === 'planned') { try { await dentTagOptions(sess, impRival); }", "if (false) { try { await dentTagOptions(sess, impRival); }"],
    ['newest-gets-first-option', D, "groups.sort(function (a, b) { var x = first(a), y = first(b); return x < y ? -1 : (x > y ? 1 : 0); });", "groups.sort(function (a, b) { var x = first(a), y = first(b); return x < y ? 1 : (x > y ? -1 : 0); });"],
    ['fixed-sessions-not-rivals', D, "return await dentAssignOptions([fixed].concat(dents.map(function (d) { return [d]; })).concat([[dSess]]));", "return await dentAssignOptions(dents.map(function (d) { return [d]; }).concat([[dSess]]));"],
    ['reverse-tag-ignores-status', D, "  list = list.filter(dentPlannedOf);\n", ''],
    ['reverse-tag-hook-removed', PD, "  if (newSess && window.SyDenture) { try { await window.SyDenture.onFixedSessionSaved(newSess); } catch (eDt) { console.warn('denture option tagging skipped:', eDt); } }\n", ''],
    ['pending-never-settles-on-delete', D, "  try { await dentSettlePending(); } catch (eS) { console.warn('settle after delete skipped:', eS); }\n", ''],
    ['pending-never-settles-on-removal', D, "  if (!err) { try { await dentSettlePending(); } catch (eS) { console.warn('settle after removal skipped:', eS); } }   /* ج2-ب: المعلّقُ يأخذ الرسم */\n", ''],
    ['settle-draws-over-a-denture', D, "    if (!teeth.length || teeth.some(dentHas)) continue;", "    if (!teeth.length) continue;"],
    ['completion-skips-pending-denture', D, "  if (!hit.length) return (dentIsSession(sess) && !dentSessDrawn(sess)) ? await dentDrawCompleted(sess) : false;", "  if (!hit.length) return false;"],
    ['replacement-keeps-old-rows', D, "    .eq('surface', DENT_SURFACE).in('tooth_num', teeth);\n  if (d && d.error) return d.error.message || 'تعذّرت إزالة رسم الجهاز القديم';", "    .eq('surface', DENT_SURFACE).in('tooth_num', []);\n  if (d && d.error) return d.error.message || 'تعذّرت إزالة رسم الجهاز القديم';"],
    ['failed-swap-loses-old-rows', D, "    var back = await window.sb.from('teeth_status').insert(oldRows);", "    var back = null;"],
    ['failed-swap-loses-old-map', D, "  Object.keys(oldMap).forEach(function (tn) { dentureMap[tn] = oldMap[tn]; });\n", ''],
    ['implant-under-denture-always-rival', D, "    if (impT.length) impRival = await dentAskImplantRival(label, impT);", "    if (impT.length) impRival = true;"],
    ['implant-tagged-despite-answer', D, "\n    && (impRival || !dentIsImplantSess(x)); });", "; });"],
    ['bridge-asked-like-implant', D, "var b = dentBareState(t); if ((b.alt && b.implant) || dentHasPlannedImplantSession(t)) impT.push(t);", "var b = dentBareState(t); if (b.alt || dentHasPlannedImplantSession(t)) impT.push(t);"],
    ['reverse-implant-never-asked', D, "  if (dentIsImplantSess(fSess) && !(await dentAskImplantRival(dents[0].type || 'الجهاز المتحرك', Object.keys(mine).map(Number).filter(function (t) { return all[t]; })))) return false;\n", ''],
    ['rival-implant-loses-crown', D, "var onImplant = !!(cell && cell.classList.contains('implant-cell')) && !dentImplantIsRival(n, u);", "var onImplant = !!(cell && cell.classList.contains('implant-cell'));"],
    ['every-tagged-implant-is-rival', D, "var xo = planOptOf(x); return !!xo && xo !== o;", "return true;"],
    ['note-name-unescaped', D, "عليه ' + escapeHtml(dentOverNames(c.overs)) + ' — الجديد", "عليه ' + dentOverNames(c.overs) + ' — الجديد"],
    ['immediate-replacement-unconfirmed', D, "confirmText: 'بدّل الجهاز', cancelText: 'رجوع', danger: true\n    })) return;", "confirmText: 'بدّل الجهاز', cancelText: 'رجوع', danger: true\n    }) && false) return;"],
    ['existing-recorded-over-a-denture', D, "  if (ovAll.length && !billable) {", "  if (false) {"],
    ['completed-over-planned-allowed', D, "var plOld = ovAll.filter(function (o) { return o.st === 'planned'; })[0];", "var plOld = null;"],
    ['exam-allows-second-denture', D, "if (over && pendingDenture && pendingDenture.exam) return", "if (false) return"],
    ['denture-teeth-preselected', D, "    if (s.over) return false;\n    return s.ok ?", "    return s.ok ?"],
    ['late-denture-not-detected', D, "      if (dentHas(t) && (u.over || []).indexOf(t) === -1) return 'السن ' + t + ': عليه جهاز متحرك مسجّل';   /* ج2-ب: جهازٌ ظهر بعد المنتقي */\n", ''],
    ['drawn-option-not-labelled', D, "      + (dentOpenExtractions(u.teeth).length ? ' · فوري' : '') + escapeHtml(dentOptBadgeText(dentSessionOfUnit(u))) + dentClaspChip(u) + '</span>';", "      + (dentOpenExtractions(u.teeth).length ? ' · فوري' : '') + dentClaspChip(u) + '</span>';"],
    ['pending-missing-from-banner', D, "dentBannerHtml(units) + dentPendingBannerHtml(pend)", "dentBannerHtml(units)"],
    ['pending-tip-missing', D, "  dentPaintPendingTips(pend);\n", ''],
    ['pending-tip-duplicated', D, "        for (var i = 0; i < had.length; i++) { if (had[i].getAttribute('data-dent-pending') === String(s.id)) return; }\n", ''],
    ['pending-kind-always-alt', D, "return ov.some(function (u) { return u.st === 'planned'; }) ? 'alt' : 'replace';\n}", "return 'alt';\n}"],
    ['v737-regional-name-single-layer', PD, "escapeHtml(String(tR.name || '').replace(/\\\\/g, '\\\\\\\\').replace(/'/g, \"\\\\'\")) + '\\')\">'   /* in-memory TREATMENTS", "escapeHtml(tR.name) + '\\')\">'   /* in-memory TREATMENTS"],
    ['v737-failed-swap-not-flagged', D, "console.warn('dentDrawCompleted:', wErr); dentMarkDrawFail(sess.id); return false;", "console.warn('dentDrawCompleted:', wErr); return false;"],
    ['v737-failed-flip-not-flagged', D, "console.warn('dentOnSessionComplete warn:', u.error); dentMarkDrawFail(sess.id); return false;", "console.warn('dentOnSessionComplete warn:', u.error); return false;"],
    ['v737-profile-keeps-undrawn-completed', PH, "  if (window.SyDenture && window.SyDenture.drawFailed && window.SyDenture.drawFailed(sess)) {\n    window.SyDenture.clearDrawFail(sess);", "  if (false) {\n    window.SyDenture.clearDrawFail(sess);"],
    ['v737-profile-rollback-after-realloc', PH, "  var _tsNote = await syncToothStatusOnComplete(sess);\n", "  var _tsNote = await syncToothStatusOnComplete(sess);\n  await reallocatePatientFunds();\n"],
    ['v737-appt-keeps-undrawn-completed', AP, "    if (_apptDentFail) {\n      _apptDentFail = false;", "    if (false) {\n      _apptDentFail = false;"],
    ['v737-appt-flip-error-not-flagged', AP, "console.warn('denture rows complete warn:', u.error); _apptDentFail = true; return; }", "console.warn('denture rows complete warn:', u.error); return; }"],
    ['appt-pending-mirror-removed', AP, "  await _apptDrawPendingDenture(s, providerOverride);\n", ''],
    ['appt-pending-redraws-drawn-unit', AP, "  if (mine.error || (mine.data || []).length) return;\n", ''],
    ['m204-backfill-unscoped', 'migrations/204_ledger_sessions_unit_teeth.sql', "   AND s.tooth_num IS NULL\n", ''],
    ['m204-mirror-drifts', 'db/schema.sql', '    "unit_teeth" "text",\n', ''],
    ['i18n-new-denture-text-untranslated', PM, ": '↩️ أُلغي تسجيل الجهاز');", ": '↩️ أُلغي تسجيل الجهاز المتحرك');"],
    ['i18n-toast-entry-dropped', 'i18n-en.js', "    '↩️ أُلغي تسجيل الجهاز': '↩️ The denture record was undone',\n", ''],
    ['i18n-reason-overwrites-older-word', 'i18n-en.js', "    'الفكان معاً': 'Both jaws', ", "    'الفكان معاً': 'Both jaws', 'مزروع': 'has an implant', "],
    ['i18n-standalone-reason-dropped', 'i18n-en.js', "    [R('^' + WHY_RE + '$'), function (m, r) { return WHY[r].charAt(0).toUpperCase() + WHY[r].slice(1); }],\n", ''],
    ['i18n-teeth-list-keeps-arabic-comma', 'i18n-en.js', "  function nums(s) { return s.replace(/،\\s*/g, ', '); }\n  function area1(s) {", "  function nums(s) { return s; }\n  function area1(s) {"],
    ['i18n-count-loses-number', 'i18n-en.js', "[/^(\\d+) (?:أسنان|سناً)$/, '$1 teeth'],", "[/^(\\d+) (?:أسنان|سناً)$/, 'teeth'],"],
    ['i18n-option-letter-lost', 'i18n-en.js', "var OPT = { 'أ': 'A', 'ب': 'B', 'ج': 'C' };", "var OPT = { 'أ': 'A' };"],
    ['i18n-reason-table-open', 'i18n-en.js', "[R('^🦷 السن (\\\\d+): ' + WHY_RE + '$'), function (m, n, r) {", "[R('^🦷 السن (\\\\d+): (.+)$'), function (m, n, r) {"],
    ['i18n-removal-swallows-unknown', 'i18n-en.js', "(?!الجسر|الزراعة|حافظ المسافة|علاج موقع القلع)(.+?)", "(.+?)"],
    ['i18n-status-table-open', 'i18n-en.js', "var ST_RE = '(مخطط|من عيادة أخرى|من عيادتنا|محوّل)';", "var ST_RE = '([^·\\\\[]+?)';"],
    ['i18n-name-translated-away', 'i18n-en.js', "function (m, n, a, c, st, imm, o) { return n + ' · ' + ARCH[a]", "function (m, n, a, c, st, imm, o) { return 'Denture · ' + ARCH[a]"],
    ['banner-chip-clipped-on-phone', 'patient-profile.css', ".dent-banner .dent-chip{white-space:normal;max-width:100%;text-align:center;}", ""],
    ['grey-dots-stay', D, "      if (dot) dot.remove();\n", ''],
    ['grey-rule-eats-planned-dot', D, "var dot = cell ? cell.querySelector('.tooth-status-badge.status-existing_other, .tooth-status-badge.status-existing_current, .tooth-status-badge.status-existing') : null;", "var dot = cell ? cell.querySelector('.tooth-status-badge') : null;"],
    ['counted-noun-flat', D, "return n + (n >= 3 && n <= 10 ? ' أسنان' : ' سناً');", "return n + ' أسنان';"],
    ['session-delete-unextracts', PH, "if (!stillUsed && (_rowIsExtraction || _dentKeepsExtraction || _siteKeepsExtraction)) {", "if (!stillUsed && (_rowIsExtraction || _siteKeepsExtraction)) {"],
    ['denture-hidden-on-tooth', PD, "if (window.SyDenture.isTreatment(t)) return true;   /* v710", "if (window.SyDenture.isTreatment(t)) return false;   /* v710"],
    ['tooth-arch-ignored', PD, "window.SyDenture.openPicker(status, label, _dArch ? { arch: _dArch } : null);", "window.SyDenture.openPicker(status, label, null);"],
    ['removable-tab-missing', PD, "prosthodontics:'🔗 تعويضات ثابتة', prosth_removable:'🧩 تعويضات متحركة', implantology", "prosthodontics:'🔗 تعويضات ثابتة', implantology"],
    ['edent-marks-implants-too', D, "if (s.standing) mark.push(t); else if (s.block) skip.push({ t: t, why: s.why });", "mark.push(t);"],
    ['edent-touches-missing-teeth', D, "    if (typeof isExtractionDone === 'function' && isExtractionDone(t)) return;\n    var s = dentToothState(t);\n    if (s.standing) mark.push(t);", "    var s = { standing: true };\n    if (s.standing) mark.push(t);\n    if (s.standing)"],
    ['edent-partial-takes-blocked', D, "if (pd.scope !== 'partial' || !dentEdentTooth(t).pick) return;", "if (pd.scope !== 'partial') return;"],
    ['edent-partial-silent-wipe', D, "if ((!part || charted) && !await SyDialog.confirm({", "if (!part && !await SyDialog.confirm({"],
    ['edent-outside-on-exam-stack', D, "  if (inExam) {\n    if (typeof examUndoStack", "  if (true) {\n    if (typeof examUndoStack"],
    ['edent-outside-stale-provider', D, "inExam ? pendingProviderId : dentDefaultProvider()", "pendingProviderId"],
    ['edent-outside-bar-status', D, "var st = (inExam && typeof examStatus", "var st = (typeof examStatus"],
    ['edent-undo-tramples-later-work', D, "    && !l.undo.marked.some(dentHas) && _examSig(l.undo.marked) === l.sig);", ");"],
    ['edent-undo-shown-in-exam', D, "l.pid === patientId && !window.__examMode && ", "l.pid === patientId && "],
    ['edent-line-counts-wisdom', D, "if (!miss.some(function (t) { return t % 10 !== 8; })) return null;", "if (!miss.length) return null;"],
    ['edent-line-unerupted-blocks-full', D, "    if (t % 10 === 8 && condDrawFlag(sm, 'unerupted')) return;\n", ""],
    ['edent-line-ignores-bridge', D, "    if (isPonticTooth(t) && (sm.__status || {}).PONTIC !== 'planned') return;", ""],
    ['edent-line-planned-bridge-fills', D, "if (isPonticTooth(t) && (sm.__status || {}).PONTIC !== 'planned') return;", "if (isPonticTooth(t)) return;"],
    ['edent-line-planned-extraction-missing', D, "    if (isExtractionPlanned(t)) { standing++; return; }\n", "    if (isExtractionPlanned(t)) { miss.push(t); return; }\n"],
    ['edent-line-not-painted', D, "function dentPaint() {\n  dentEdentPaint();\n", "function dentPaint() {\n"],
    ['edent-opens-in-batch', D, "  if (window.__batchMode) { showToast('☑️ أنهِ وضع التحديد المتعدد أولاً'); return; }\n", ""],
    ['primary-position-marked-missing', D, "  if (s.standing && dentPrimaryAt(n)) return { ok: false, block: true, why: 'مكانه سن لبني' };\n", ""],
    ['confirm-runs-twice', D, "  if (_dentPickBusy) return;\n", ""],
    ['confirm-lock-stuck', D, "finally { _dentPickBusy = false; }", "finally { }"],
    ['edent-print-line-dropped', PD, "  if (_edLine) h += '<div class=\"cp-edent\"", "  if (false) h += '<div class=\"cp-edent\""],
    ['phone-rows-right-half-first', 'patient-profile.css', "#dentTeethGrid .dent-row>.dent-t:nth-child(-n+8){order:2;}", ""],
    ['edent-foot-label-stays', D, "  dentPickerFoot('متابعة');\n}", "}"],
    ['partial-standing-unasked', D, "if (stand.length && !await dentAskMarkMissing(", "if (false && !await dentAskMarkMissing("],
    ['partial-standing-not-marked', D, "mark: stand, over:", "mark: [], over:"],
    ['edent-without-confirm', D, "confirmText: 'علّمها مفقودة', cancelText: 'رجوع', danger: !!charted\n  })) return;", "confirmText: 'علّمها مفقودة', cancelText: 'رجوع', danger: !!charted\n  }) && false) return;"],
    ['edent-ignores-bar-status', D, "var st = (inExam && typeof examStatus !== 'undefined' && examStatus === 'existing_current') ? 'existing_current' : 'existing_other';\n  /* اللقطةُ قبل", "var st = 'existing_other';\n  /* اللقطةُ قبل"],
    ['drawn-treatments-not-named', D, "return n.length ? '\\n\\n⚠️ على '", "return false ? '\\n\\n⚠️ على '"],
    ['m203-category-drifts', 'migrations/203_removable_prosthetics_category.sql', "'denture_full', 'prosth_removable', 30,", "'denture_full', 'prosthodontics', 30,"],
    ['m203-backfill-unscoped', 'migrations/203_removable_prosthetics_category.sql', "   AND category = 'prosthodontics';", "   ;"],
    ['report-category-missing', 'rpt-treat.js', "    'prosth_removable':'🧩 تعويضات متحركة',\n", ''],
    ['regional-list-without-denture', PD, "if (tpR !== 'quadrant' && tpR !== 'arch' && tpR !== 'mouth' && !(window.SyDenture && window.SyDenture.isTp(tpR))) continue;", "if (tpR !== 'quadrant' && tpR !== 'arch' && tpR !== 'mouth') continue;"],
    ['save-branch-removed', PD, "  if (window.SyDenture && window.SyDenture.saveReady()) { await window.SyDenture.save(cost, units, date, notes); return; }\n", ''],
    ['undo-extraction-open', PD, "  if (window.SyDenture && window.SyDenture.has(num) && !isBridgeTooth(num)) { showToast('🦷 السن ' + toothRef(num) + ' يعوّضه جهاز متحرك — أزل الجهاز أولاً'); return; }\n", ''],
    ['remove-button-missing', PD, "    _special = window.SyDenture.removeBtnHtml(n) + _special;\n", ''],
    ['wipe-hits-denture-row', PD, "        .eq('tooth_num', String(currentTooth)).neq('surface', 'DENTURE');   /* M202 */", "        .eq('tooth_num', String(currentTooth));"],
    ['paint-hook-removed', PD, "  if (window.SyDenture) window.SyDenture.paint();   /* M202: طبقةُ الجهاز المتحرك — بعد اكتمال المنظرين (بلا جهاز ⇒ صفر أثر) */\n", ''],
    ['session-where-empty', PD, "  if (x && !x.tooth_num) return x.description ? ' / ' + x.description : ((x.arch && ARCH_LABELS[x.arch]) ? ' / ' + ARCH_LABELS[x.arch] : '');\n", ''],
    ['exam-pick-stamps', PM, "  if (window.SyDenture && window.SyDenture.isKey(key)) {\n    if (examStatus === 'condition')", "  if (false) {\n    if (examStatus === 'condition')"],
    ['exam-stamp-open', PM, "  if (window.SyDenture && window.SyDenture.isTreatment(t)) { showToast('🦷 الجهاز المتحرك يُسجَّل من زرّه بشريط الفحص — لا بالنقر على سن'); return; }   /* M202 */\n", ''],
    ['batch-palette-lists-denture', PM, "  if (window.SyDenture && window.SyDenture.isTp(tp)) return false;               // M202: جهاز متحرك → منتقيه الخاص («علاج جماعي»)\n", ''],
    ['loader-keeps-denture-in-teethmap', PH, "  if (window.SyDenture && window.SyDenture.take(t)) return;   /* M202: صفُّ الجهاز المتحرك (surface='DENTURE') بخريطته المنفصلة — لا يدخل teethMap */\n", ''],
    ['history-live-map-lost', PH, "    if (window.SyDenture) window.SyDenture.histEnd();   /* M202: خريطةُ الجهاز الحيّة تعود كما كانت */\n", ''],
    ['profile-complete-hook-removed', PH, "  if (sess && !sess.tooth_num && window.SyDenture) { await window.SyDenture.onSessionComplete(sess); return window.SyDenture.completeNote ? window.SyDenture.completeNote(sess) : ''; }\n", ''],
    ['profile-complete-note-dropped', PH, "return window.SyDenture.completeNote ? window.SyDenture.completeNote(sess) : ''; }", "return ''; }"],
    ['profile-wipe-hits-denture', PH, ".eq('tooth_num', tn).neq('surface', 'DENTURE');   /* M202: محوُ السن لا يطال صفَّ الجهاز المتحرك */\n  if (w.error) { console.warn('drawPendingImplant wipe:'", ".eq('tooth_num', tn);\n  if (w.error) { console.warn('drawPendingImplant wipe:'"],
    ['appt-complete-mirror-removed', AP, "  if (s && !s.tooth_num) { await _apptSyncDentureRowsOnComplete(s, providerOverride); return; }   /* M202 */\n", ''],
    ['appt-wipe-hits-denture', AP, ".eq('tooth_num', tn).neq('surface', 'DENTURE');   /* M202 */\n      if (wI.error) { console.warn('implant-complete wipe warn:'", ".eq('tooth_num', tn);\n      if (wI.error) { console.warn('implant-complete wipe warn:'"],
    ['migration-drops-surface', MG, "'SXM'::text, 'SXD'::text, 'DENTURE'::text,", "'SXM'::text, 'SXD'::text,"],
    ['migration-catalog-drifts', MG, "'denture-partial-flex', 'جهاز متحرك جزئي (مرن)', 'ج', '#b45309', '#78350f', 0, false, true,", "'denture-partial-flex', 'جهاز متحرك جزئي (مرن)', 'ج', '#b45309', '#78350f', 0, false, false,"]
  ];
  /* كل طفرةٍ مستقلة ⇒ تتوزّع على الأنوية (mutant-pool.js)، والتشغيلُ السلوكي يقف عند أول توكيدٍ أحمر نهائي —
     توكيدٌ واحد يحمرّ يكفي لإثبات أن الطفرة تعضّ؛ لا حاجة لباقي المئتين. */
  const one = async ([name, file, find, repl]) => {
    if (LIVE[file].split(find).length !== 2) { console.log('  ✗ الطفرة «' + name + '»: مرساتُها ليست فريدة بـ' + file); return false; }
    const over = {}; over[file] = LIVE[file].replace(find, repl);
    if (/^i18n-/.test(name)) {   /* طفراتُ الترجمة: تعضّها فحوصُ الترجمة وحدها (لا يُنسب عضُّها لتوكيدٍ سلوكي) — تحتاج النصوصَ كاملة فلا توقّف */
      let S2 = STR;
      if (file !== 'i18n-en.js' && file !== 'theme.js') { const w3 = await boot(over); try { await behave(w3, true); S2 = Object.keys(w3.__I18N || {}); } finally { w3.close(); } }
      const i2 = i18nChecks(S2, over); return Object.keys(i2).some(k => !i2[k]);
    }
    const s2 = staticChecks(over);
    if (Object.keys(s2).some(k => !s2[k])) return true;
    if (!(/\.js$/.test(file) || file === 'patient-profile.html' || file === 'appointments.html')) return false;
    const w2 = await boot(over);
    w2.__noGrab = true; MK_R = BAIL_R;
    try { const b2 = await behave(w2, true); return Object.keys(b2).some(k => !b2[k]); }
    catch (e) { return true; }
    finally { MK_R = () => ({}); w2.close(); }
  };
  const pool = await POOL.runMutants(MUT, one);
  const bit = pool.bit, dull = pool.dull.map(i => MUT[i][0]);
  pool.dull.forEach(i => console.log('  ✗ الطفرة «' + MUT[i][0] + '» لم تُحمرّ شيئاً'));
  if (pool.failed.length) { console.log('  ✗ عاملُ طفراتٍ سقط بلا نتيجة: ' + pool.failed.join('، ')); dull.push('worker'); }
  /* الطبقةُ نفسها غائبة (الملفُّ لم يُحمَّل): المخططُ يُرسم كما كان — الخطّافاتُ كلها محروسةٌ بوجودها */
  const w0 = await boot({ __noDenture: true }); const b0 = await behave(w0, false);
  const absentOk = Object.keys(b0).every(k => b0[k]);
  if (!absentOk) console.log('  ✗ بلا pp-denture.js: ' + Object.keys(b0).filter(k => !b0[k]).join('، '));
  if (dull.length || !absentOk) { console.log(`⛔ prove-denture: ${keys.length} توكيداً · ${bit}/${MUT.length} طفرة تعضّ`); process.exit(1); }
  console.log(`✅ prove-denture: ${keys.length}/${keys.length} توكيداً · ${bit}/${MUT.length} طفرة تعضّ · الصفحةُ تعمل بلا الطبقة`);
  process.exit(0);
})().catch(e => { console.error('⛔ prove-denture:', e && e.stack || e); process.exit(1); });
