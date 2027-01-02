/* عُدّةُ إقلاع المخطط بأوضاعه (الفحص الأولي · التحديد المتعدد) على الكود الحيّ وقاعدةٍ وهمية — مشتركةٌ بين
   prove-chart-modes.js و prove-batch-save.js. boot({file: text}) يقلع بنسخةٍ معدّلة (طفرة). */
const fs = require('fs'), path = require('path'), cp = require('child_process');
const ROOT = path.resolve(__dirname, '..', '..');
const { JSDOM, VirtualConsole } = require('jsdom');
cp.execFileSync('node', [path.join(__dirname, 'build-harness.js')], { stdio: 'ignore' });
const HARNESS = fs.readFileSync(path.join(__dirname, '.out', 'harness.html'), 'utf8');
const FILES = ['pp-dental.js', 'pp-modules.js', 'pp-core.js', 'pp-clinical.js', 'pp-wa.js', 'patient-profile.html', 'patient-profile.css'];
const LIVE = {}; FILES.forEach(f => { LIVE[f] = fs.readFileSync(path.join(ROOT, f), 'utf8'); });

const FAKE_DB = `
  window.__DB = { teeth_status: [], ledger_sessions: [], patients: [{ id: 'pat-1', doctor_id: 'doc-1' }] };
  window.__OPS = []; window.__SID = 0;
  (function(){
    function pk(r){ return [r.doctor_id, r.patient_id, String(r.tooth_num), r.surface].join('|'); }
    function match(row, fs){ for (var i = 0; i < fs.length; i++) { var f = fs[i], v = row[f[1]];
        if (f[0] === 'eq' && String(v) !== String(f[2])) return false;
        if (f[0] === 'neq' && String(v) === String(f[2])) return false;
        if (f[0] === 'in' && f[2].map(String).indexOf(String(v)) === -1) return false; }
      return true; }
    function run(st){
      window.__OPS.push(JSON.parse(JSON.stringify({ table: st.table, op: st.op, payload: st.payload })));
      var T = window.__DB[st.table] || (window.__DB[st.table] = []);
      if (st.op === 'insert' && st.table === 'ledger_sessions' && window.__FAIL_LEDGER) {   /* v805: فشلٌ محقون */
        var FL = window.__FAIL_LEDGER;
        if (Array.isArray(st.payload) ? FL.array : (FL.singleFrom !== undefined && (window.__LEDGER_SINGLES = (window.__LEDGER_SINGLES || 0) + 1) > FL.singleFrom))
          return { data: null, error: { message: 'insert refused (test)' } };
        if (Array.isArray(st.payload) && FL.short) { var c0 = JSON.parse(JSON.stringify(st.payload[0])); c0.id = 'sess-' + (++window.__SID); T.push(c0); return { data: [c0], error: null }; }
      }
      if (st.op === 'insert') { var rows = Array.isArray(st.payload) ? st.payload : [st.payload], made = [];
        rows.forEach(function(r){ var c = JSON.parse(JSON.stringify(r)); if (!c.id) c.id = 'sess-' + (++window.__SID);
          /* الخادم: created_at = now() بدقّة الميكروثانية إن لم يُرسَل */
          if (st.table === 'ledger_sessions' && !c.created_at && !window.__NO_CREATED) { window.__CLOCK = (window.__CLOCK || Date.UTC(2026, 10, 21, 10, 0, 0)) + 7; c.created_at = new Date(window.__CLOCK).toISOString().replace('Z', '') + '456+00:00'; }
          T.push(c); made.push(c); });
        return { data: st.single ? made[0] : made, error: null }; }
      if (st.op === 'upsert' && Array.isArray(st.payload) && window.__FAIL_BULK) return { data: null, error: { message: 'bulk refused (test)' } };
      if (st.op === 'upsert' && st.table === 'teeth_status') {   /* قيودُ الجدول الحيّ وزنادُه fn_teeth_status_dx (22/12/2026) */
        var vr = Array.isArray(st.payload) ? st.payload : [st.payload], SFX = /^(WHOLE|PONTIC|CROWN_FULL|BRIDGE|SPACER|SOCKET|COND|SN|DENTURE|VENEER|FURC|(R1)?(R2)?(R3)?|(P1)?(P2)?(P3)?|M?[OI]?D?B?L?V?)$/, seen = {}, cols = {};
        vr.forEach(function(r){ Object.keys(r).forEach(function(k){ cols[k] = 1; }); });
        for (var vi = 0; vi < vr.length; vi++) { var v0 = vr[vi], bad = '';
          if (Array.isArray(st.payload)) Object.keys(cols).forEach(function(k){ if (v0[k] === undefined) v0[k] = null; });
          if (!v0.surface || !SFX.test(v0.surface)) bad = 'teeth_status_surface_check ' + v0.surface;
          else if (['planned','completed','existing_current','existing_other','referred','condition'].indexOf(v0.status) === -1) bad = 'teeth_status_status_check ' + v0.status;
          else if (v0.dx_key && (v0.dx_key.length > 400 || !/^[A-Z0-9]+:!?cond-[a-z-]+(,[A-Z0-9]+:!?cond-[a-z-]+)*$/.test(v0.dx_key))) bad = 'teeth_status_dx_key_check ' + v0.dx_key;
          else if (seen[pk(v0)]) bad = 'ON CONFLICT DO UPDATE command cannot affect row a second time';
          if (bad) { (window.__DBERR = window.__DBERR || []).push(bad); return { data: null, error: { code: '23514', message: bad } }; }
          seen[pk(v0)] = 1; }
        vr.forEach(function(r){ var o = T.filter(function(x){ return pk(x) === pk(r); })[0], m = Object.assign({}, o || {}, r);
          if (m.status === 'condition') r.dx_key = null;
          else if (o && o.status === 'condition' && /^cond-/.test(o.treatment_key) && m.treatment_key !== o.treatment_key && (m.dx_key === null || m.dx_key === undefined)) r.dx_key = o.surface + ':' + o.treatment_key; });
      }
      if (st.op === 'upsert') { var ur = Array.isArray(st.payload) ? st.payload : [st.payload];
        ur.forEach(function(r){ var c = JSON.parse(JSON.stringify(r)), hit = -1;
          for (var i = 0; i < T.length; i++) if (st.table === 'teeth_status' && pk(T[i]) === pk(c)) hit = i;
          if (hit > -1) T[hit] = Object.assign({}, T[hit], c); else T.push(c); });
        return { data: ur, error: null }; }
      var hits = T.filter(function(r){ return match(r, st.filters); });
      if (st.op === 'update') { hits.forEach(function(r){ Object.assign(r, st.payload); }); return { data: hits, error: null }; }
      if (st.op === 'delete') { window.__DB[st.table] = T.filter(function(r){ return !match(r, st.filters); }); return { data: hits, error: null }; }
      return { data: st.single ? (hits[0] || null) : JSON.parse(JSON.stringify(hits)), error: null };
    }
    function Q(table){ var st = { table: table, op: 'select', filters: [], payload: null, single: false };
      var api = {
        insert: function(p){ st.op = 'insert'; st.payload = p; return api; }, upsert: function(p){ st.op = 'upsert'; st.payload = p; return api; },
        update: function(p){ st.op = 'update'; st.payload = p; return api; }, delete: function(){ st.op = 'delete'; return api; },
        select: function(){ return api; }, single: function(){ st.single = true; return api; }, maybeSingle: function(){ st.single = true; return api; },
        eq: function(k, v){ st.filters.push(['eq', k, v]); return api; }, neq: function(k, v){ st.filters.push(['neq', k, v]); return api; },
        in: function(k, v){ st.filters.push(['in', k, v]); return api; }, not: function(){ return api; },
        order: function(){ return api; }, limit: function(){ return api; }, or: function(){ return api; }, range: function(){ return api; },
        then: function(res, rej){ return Promise.resolve().then(function(){ return run(st); }).then(res, rej); }
      }; return api; }
    window.sb = { from: Q, rpc: function(){ return Promise.resolve({ data: null, error: null }); } };
  })();
  window.SyDialog = { confirm: function(){ return Promise.resolve(true); } };
  window.__REALLOC = 0; reallocatePatientFunds = function(){ window.__REALLOC++; return Promise.resolve(); };
  window.logAudit = function(){};
  window.__MAT = 0; maybePromptMaterialDeduction = function(){ window.__MAT++; return Promise.resolve(); };
  openLabOrderModal = function(){};
  function _rowLbl(){ return 'ل.س'; } function curLblOf(){ return 'ل.س'; } function fmt(n){ return String(n); }
`;

/* الشريطان والسطرُ الرفيع يُقتطعان من الصفحة الحيّة نفسها (العُدّة لا تحمل شريط الدفعة) */
function sliceBars(PP) {
  const a = PP.indexOf('<div class="batch-bar" id="batchBar">'), b = PP.indexOf('<!-- E: read-only historical chart bar -->');
  if (a < 0 || b < a) throw new Error('batchBar: الاقتطاعُ فشل');
  return PP.slice(a, b);
}
function page(over) {
  const src = f => (over && over[f] != null) ? over[f] : LIVE[f];
  let html = HARNESS.replace(/<link rel="stylesheet"[^>]*>/g, '');
  html = html.replace('<div id="chartLegend"></div>', '<div id="chartLegend"></div>' + sliceBars(src('patient-profile.html')));
  html = html.replace(/<script src="file:\/\/([^"]+)"><\/script>/g, (m, f) => '<script>' + src(path.relative(ROOT, f)).replace(/<\/script/gi, '<\\/script') + '</script>');
  return html.replace('</body>', '<script>' + FAKE_DB + '</script></body>');
}
function boot(over) {
  const vc = new VirtualConsole(); vc.on('jsdomError', () => {});
  const dom = new JSDOM(page(over), { runScripts: 'dangerously', pretendToBeVisual: true, virtualConsole: vc, url: 'http://localhost/' });
  return new Promise(res => dom.window.addEventListener('load', () => setTimeout(() => res(dom.window), 50)));
}

const T = (id, name, tp, cat, fav) => ({ treatment_key: id, id, name, label: name[0], fill: '#60a5fa', stroke: '#1d4ed8', price: 50000, target_part: tp, category: cat, is_active: true, is_favorite: !!fav, currency: 'SYP', price_overrides: {} });
module.exports = { ROOT, LIVE, boot, T };
