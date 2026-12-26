#!/usr/bin/env node
/* SyDent — check-audit-coverage.js: nothing a user does may be saved without a line in «سجل النشاطات».
   Owner's rule, 26/12/2026: «المفروض يسجل اصغر التفاصيل». The log is written by the page that writes the data
   (logAudit, supabase-init.js), so a new save path is silent until someone notices — that is how about fifty were missed.
   Reads the pages' own code with a JS parser:
   (1) every database write (insert · update · upsert · delete · rpc · auth.updateUser) sits in a function that logs — itself or through a
       logging helper (HELPERS) — or is listed, with its reason, in scripts/audit-coverage.json. An entry that is
       no longer needed fails too, so the list only shrinks.
   (2) every activity type written has a name (SyAudit.LABELS), a known prefix, a filter group (audit-log.html
       ACTION_GROUPS) and an English name; so do the types the database writes itself (db/schema.sql).
   (4) nothing in the pages changes or deletes a log line, archiving apart (M298).
   (3) every logAudit call carries a description (a row without one shows «—»).
   Limit: (1) is per function — a function that logs on one branch and not on another passes. The reviews cover that.
   --self-test breaks the live sources in memory and expects each break to be caught. --list prints unlisted writes. */
'use strict';
const fs = require('fs'), path = require('path'), vm = require('vm');
const ROOT = path.resolve(__dirname, '..');
const acorn = require('acorn');
/* every node with its ancestors (itself last), children first — acorn-walk is not installed at the gate */
function visit(n, anc, cb) {
  const a = anc.concat(n);
  for (const k in n) {
    const v = n[k];
    if (Array.isArray(v)) v.forEach(c => { if (c && typeof c.type === 'string') visit(c, a, cb); });
    else if (v && typeof v.type === 'string' && k[0] !== '_') visit(v, a, cb);
  }
  cb(n, a);
}

/* the platform's own console and the patient-facing pages do not write a clinic's log from the browser
   (the patient's actions are logged by the database functions they call) */
const SKIP = new Set(['sw.js', 'admin.html', 'admin-settings.js', 'admin-plans.js', 'admin-render.js', 'admin-wa.js', 'admin-modules.js',
  'book.html', 'portal.html', 'intake.html', 'i18n-en.js']);
/* functions whose only job is to write a log line */
const HELPERS = new Set(['logAudit', 'logClosing', '_apptAuditBatch', 'apptAuditLink', 'apptAuditDelete', 'apptAuditDetached', 'apptStampDone',
  'ppLabAudit', 'ppIntakeAudit', 'ppPortalAudit', 'orthAudit', 'audit', 'trtAudit', 'invAudit', '_bTookSess', 'stamp', 'labStatus', 'noteLogin', 'noteLogout',
  'logTemplate', 'stgAudit', 'chartLogEnd']);
const WRITES = new Set(['insert', 'update', 'upsert', 'delete', 'rpc', 'updateUser']);   /* updateUser: the account's own name, email or password */
const isFn = n => /Function/.test(n.type);
/* (function () { … })() around a whole file: one log line inside it says nothing about the other functions in it */
const isWrap = (n, up) => !!up && ((up.type === 'CallExpression' && up.callee === n) || (up.type === 'MemberExpression' && up.object === n));

function load() {
  const src = {};
  fs.readdirSync(ROOT).filter(f => /\.(html|js)$/.test(f) && !SKIP.has(f)).forEach(f => { src[f] = fs.readFileSync(path.join(ROOT, f), 'utf8'); });
  src['i18n-en.js'] = fs.readFileSync(path.join(ROOT, 'i18n-en.js'), 'utf8');
  src['db/schema.sql'] = fs.readFileSync(path.join(ROOT, 'db/schema.sql'), 'utf8');
  return src;
}
function scripts(f, s) {
  if (f.endsWith('.js')) return [[s, 0]];
  const out = [], re = /<script\b([^>]*)>([\s\S]*?)<\/script>/gi; let m;
  while ((m = re.exec(s))) {
    if (/\bsrc=/i.test(m[1]) || /type=["'](?!text\/javascript|module)/i.test(m[1])) continue;
    out.push([m[2], s.slice(0, m.index + m[0].indexOf('>') + 1).split('\n').length - 1]);
  }
  return out;
}
const calleeName = c => c.type === 'Identifier' ? c.name : (c.type === 'MemberExpression' && !c.computed ? c.property.name : null);
const literals = n => !n ? [] : n.type === 'Literal' && typeof n.value === 'string' ? [n.value]
  : n.type === 'ConditionalExpression' ? literals(n.consequent).concat(literals(n.alternate)) : [];

const parsed = new Map();   // the self-test changes one file at a time
function analyse(f, s) {
  const hit = parsed.get(f); if (hit && hit.s === s) return hit;
  const r = { s, writes: [], types: [], bare: [], locked: [], errors: [] };
  for (const [code, off] of scripts(f, s)) {
    let ast;
    try { ast = acorn.parse(code, { ecmaVersion: 'latest', locations: true, allowReturnOutsideFunction: true, allowAwaitOutsideFunction: true }); }
    catch (e) { try { ast = acorn.parse(code, { ecmaVersion: 'latest', sourceType: 'module', locations: true }); } catch (e2) { r.errors.push(f + ': ' + e.message); continue; } }
    visit(ast, [], (n, anc) => {
      if (isFn(n)) {
        const p = anc[anc.length - 2];
        n._nm = n.id ? n.id.name : !p ? null : p.type === 'VariableDeclarator' ? p.id.name
          : p.type === 'AssignmentExpression' && calleeName(p.left) ? calleeName(p.left) : p.type === 'Property' ? (p.key.name || p.key.value) : null;
      }
      if (n.type !== 'CallExpression') return;
      const nm = calleeName(n.callee), encl = anc.filter((x, i) => isFn(x) && !isWrap(x, anc[i - 1])), line = n.loc.start.line + off;
      if (HELPERS.has(nm)) {
        encl.forEach(e => { e._logs = true; });
        literals(n.arguments[0]).filter(t => /^[a-z_]+\.[a-z_]+$/.test(t)).forEach(t => r.types.push({ t, at: f + ':' + line }));
        if (nm === 'logAudit') {
          const o = n.arguments[1];
          if (!o || (o.type === 'ObjectExpression' && !o.properties.some(p => p.key && (p.key.name || p.key.value) === 'description'))) r.bare.push(f + ':' + line);
        }
      }
      if (n.callee.type !== 'MemberExpression' || !WRITES.has(nm)) return;
      let table = null;
      if (nm === 'updateUser') table = 'auth';
      else if (nm === 'rpc') table = 'rpc:' + ((n.arguments[0] && n.arguments[0].value) || '?');
      else for (let o = n.callee.object; o && o.type === 'CallExpression'; o = o.callee.object) {
        if (o.callee.type === 'MemberExpression' && o.callee.property.name === 'from') { table = (o.arguments[0] && (o.arguments[0].value || '(dynamic)')) || '?'; break; }
        if (o.callee.type !== 'MemberExpression') break;
      }
      if (table === 'audit_log' && nm !== 'insert') {   /* M298: the database refuses anything but adding and archiving */
        const o = n.arguments[0], keys = nm === 'update' && o && o.type === 'ObjectExpression' ? o.properties.map(p => p.key && (p.key.name || p.key.value)) : ['?'];
        if (keys.some(k => k !== 'is_archived' && k !== 'archived_at')) r.locked.push(f + ':' + line);
      }
      if (table && table !== 'audit_log') r.writes.push({ table, line, encl });
    });
  }
  r.writes.forEach(w => { const named = w.encl.filter(e => e._nm); w.fn = named.length ? named[0]._nm : '(page)'; w.key = f + ' · ' + w.fn + ' · ' + w.table; });
  parsed.set(f, r);
  return r;
}

function between(s, a, b) { const i = s.indexOf(a); return i < 0 ? '' : s.slice(i + a.length, s.indexOf(b, i)); }
function run(src, listed) {
  const bad = [], open = new Map(); let writes = 0, types = [];
  Object.keys(src).filter(f => /\.(html|js)$/.test(f) && f !== 'i18n-en.js').forEach(f => {
    const r = analyse(f, src[f]);
    r.errors.forEach(e => bad.push('cannot parse ' + e));
    r.writes.forEach(w => { writes++; if (!w.encl.some(e => e._logs)) { if (!open.has(w.key)) open.set(w.key, f + ':' + w.line); } });
    r.bare.forEach(at => bad.push(at + ' — logAudit without a description (the row shows «—»)'));
    r.locked.forEach(at => bad.push(at + ' — changes or deletes a log line: the log is append and archive only (M298)'));
    types = types.concat(r.types);
  });
  open.forEach((at, k) => { if (!listed[k]) bad.push(at + ' — saved without a log line: ' + k); });
  Object.keys(listed).forEach(k => {
    if (!open.has(k)) bad.push('audit-coverage.json lists «' + k + '», which now logs or is gone — remove the entry');
    else if (String(listed[k]).trim().length < 8) bad.push('audit-coverage.json: «' + k + '» needs a reason');
  });
  /* an action the chart log covers must be named in it, and every name in it must be a guarded or explicit action */
  const dental = src['pp-dental.js'], chart = new Set([...between(dental, 'var CHART_LOG = {', '\n};').matchAll(/(\w+): \['chart\./g)].map(m => m[1])), all = src['pp-clinical.js'] + dental + src['pp-denture.js'] + src['pp-modules.js'];
  Object.keys(listed).filter(k => /^logged by the chart log/.test(listed[k])).forEach(k => {
    const m = /^_(\w+)_inner$/.exec(k.split(' · ')[1]); if (m && !chart.has(m[1])) bad.push('«' + m[1] + '» writes to the chart but is not in CHART_LOG (pp-dental.js)');
  });
  chart.forEach(n => { if (!all.includes("ppGuarded('" + n + "'") && !all.includes("chartLogBegin('" + n + "')") && !all.includes("'" + n + "' : '") && !all.includes(": '" + n + "')")) bad.push('CHART_LOG names «' + n + '», which nothing runs'); });
  /* the names, prefixes and filter groups */
  const init = src['supabase-init.js'], page = src['audit-log.html'];
  const labels = vm.runInNewContext('({' + between(init, 'var AUDIT_LABELS = {', '};') + '})');
  const prefixes = vm.runInNewContext('[' + between(init, 'var VALID_ACTION_PREFIXES = [', '];') + ']');
  const groups = vm.runInNewContext('({' + between(page, 'var ACTION_GROUPS = {', '};') + '})');
  const options = [...between(page, 'id="filterAction">', '</select>').matchAll(/value="([a-z_]+)"/g)].map(m => m[1]).filter(v => v !== 'all');
  const grouped = new Set([].concat(...Object.values(groups)));
  options.forEach(o => { if (!groups[o]) bad.push('filter option «' + o + '» has no group'); });
  Object.keys(groups).forEach(g => { if (!options.includes(g)) bad.push('filter group «' + g + '» has no option on the page'); });
  const dict = { window: {} }; dict.window.SyI18nDict = {}; dict.window.SyI18nPatterns = []; vm.createContext(dict);
  vm.runInContext(src['i18n-en.js'], dict);
  const known = new Set(prefixes.map(p => p.replace(/\.$/, '')));
  for (const m of src['db/schema.sql'].matchAll(/'([a-z_]+)\.([a-z_]+)'/g)) if (known.has(m[1])) types.push({ t: m[1] + '.' + m[2], at: 'db/schema.sql' });
  const seen = new Set();
  types.concat(Object.keys(labels).map(t => ({ t, at: 'SyAudit.LABELS' }))).forEach(({ t, at }) => {
    if (seen.has(t)) return; seen.add(t);
    const p = t.split('.')[0];
    if (!labels[t]) bad.push(at + ' — type «' + t + '» has no name in SyAudit.LABELS');
    else if (!dict.window.SyI18nDict[labels[t]]) bad.push('«' + labels[t] + '» (' + t + ') has no English in i18n-en.js');
    if (!known.has(p)) bad.push(at + ' — prefix «' + p + '.» is not in VALID_ACTION_PREFIXES');
    if (!grouped.has(p)) bad.push(at + ' — prefix «' + p + '.» is in no filter group (audit-log.html ACTION_GROUPS)');
  });
  return { bad, open, writes, types: seen.size };
}

const LIST = path.join(__dirname, 'audit-coverage.json');
const listed = fs.existsSync(LIST) ? JSON.parse(fs.readFileSync(LIST, 'utf8')) : {};
const src = load(), res = run(src, listed);
if (process.argv.includes('--list')) { res.open.forEach((at, k) => console.log((listed[k] ? '= ' : '+ ') + k + '   ' + at)); process.exit(0); }
if (!process.argv.includes('--self-test')) {
  res.bad.forEach(b => console.log('  ✗ ' + b));
  if (res.bad.length) { console.log('❌ سجل النشاطات: ' + res.bad.length + ' مشكلة'); process.exit(1); }
  console.log('✅ سجل النشاطات: ' + res.writes + ' كتابةً على القاعدة — كلُّها مسجَّلة أو مُعلَّلة (' + Object.keys(listed).length + ') · ' + res.types + ' نوعاً باسمه وفلتره وإنكليزيّته');
  process.exit(0);
}
if (res.bad.length) { console.log('❌ self-test needs a clean tree first'); process.exit(1); }
const M = [
  ['delete from the appointment window', 'appointments.html', '  apptAuditDelete(editingId, _wlOrigM);', '  '],
  ['lab order delete on the patient card', 'pp-clinical.js', "  ppLabAudit('lab.delete',", "  void ("],
  ['a new silent write', 'labs.html', 'function editLab(id) {', "async function _zz() { await window.sb.from('labs').update({ a: 1 }).eq('id', 1); }\nfunction editLab(id) {"],
  ['a new silent rpc', 'labs.html', 'function editLab(id) {', "async function _zz() { await window.sb.rpc('some_write', {}); }\nfunction editLab(id) {"],
  ['patient edit', 'patient-profile.html', "    window.logAudit('patient.edit', {", "    window.console.info('patient.edit', {"],
  ['a write hidden in a wrapped file', 'emp-time.js', "  async function saveAllowance() {", "  async function _zz() { await window.sb.from('labs').update({ a: 1 }).eq('id', 1); }\n  async function saveAllowance() {"],
  ['a chart removal the chart log forgot', 'pp-dental.js', "removeCondition: ['chart.remove', 'إزالة عن المخطط'], ", ''],
  ['a silent password change', 'settings.html', "window.logAudit('account.password'", "window.console.info('account.password'"],
  ['a log line deleted from the page', 'audit-log.html', ".update({ is_archived: true, archived_at: new Date().toISOString() })", '.delete()'],
  ['a log line rewritten while archiving', 'audit-log.html', ".update({ is_archived: true, archived_at: new Date().toISOString() })", ".update({ is_archived: true, description: '' })"],
  ['type without a name', 'supabase-init.js', "    'booking.reject': 'رفض طلب حجز',\n", ''],
  ['unknown prefix', 'supabase-init.js', "'booking.', 'message.'", "'message.'"],
  ['prefix outside every filter', 'audit-log.html', "['appointment', 'booking', 'schedule_block']", "['appointment', 'schedule_block']"],
  ['option without a group', 'audit-log.html', '<option value="rx">', '<option value="rxx">'],
  ['no English name', 'i18n-en.js', '"رفض طلب حجز": ', '"رفض طلب حجز ما": '],
  ['log line without a description', 'patients.html', "description: 'تسجيل استدعاء المريض للمتابعة: '", "descr: 'تسجيل استدعاء المريض للمتابعة: '"]
];
let ok = 0;
M.forEach(([name, f, a, b]) => {
  if (src[f].split(a).length !== 2) { console.log('  ✗ mutant «' + name + '»: anchor found ' + (src[f].split(a).length - 1) + ' times'); return; }
  const r = run(Object.assign({}, src, { [f]: src[f].replace(a, () => b) }), listed);
  if (r.bad.length) ok++; else console.log('  ✗ survived: ' + name);
});
const stale = run(src, Object.assign({ 'labs.html · _zz · labs': 'an entry nobody needs' }, listed)); if (stale.bad.length) ok++; else console.log('  ✗ survived: stale entry');
const total = M.length + 1;
console.log((ok === total ? '✅' : '❌') + ' check-audit-coverage self-test: ' + ok + '/' + total + ' طفرة مكشوفة');
process.exit(ok === total ? 0 : 1);
