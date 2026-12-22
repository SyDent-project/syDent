#!/usr/bin/env node
/* M270 — بوابةُ المريض تعرض خدمةَ الجسر (M266) بأسنان الجسر لا «الفك» كله.
   ١) العقد: portal_info = دالةُ M239 حرفياً إلا المفتاحَ 'bridge' (bridge_teeth) في السابقة (+ عمودُه بالاستعلام الفرعي بعد
      العمود 8) وبنودِ الخطة وبنودِ البدائل — لا مالَ ولا ملاحظةَ جديدة · SECURITY DEFINER · STABLE · الصلاحياتُ نفسها ·
      db-bootstrap يطبّقها.
   ٢) البوابة (portal.html في vm): whereOf يقرأ 'bridge' (أسنانٌ دائمة فقط، ≥ 2 جسراً · سنٌّ واحد M291) قبل الفك · غيرُه كما كان · نصٌّ لا HTML.
   السلوكُ على الصفحة الحقيقية: scripts/dom-smoke/bridge-svc/run.py portal.
   --self-test: طفراتٌ تعضّ. */
'use strict';
const fs = require('fs'), path = require('path'), vm = require('vm');
const ROOT = path.join(__dirname, '..');
const SELF = process.argv.includes('--self-test');
const FILES = ['migrations/239_plan_groups_portal.sql', 'migrations/270_portal_bridge_teeth.sql', 'portal.html', 'scripts/db-bootstrap.py'];

function run(F) {
  const R = [];
  const ok = (c, m) => R.push([!!c, m]);
  const fnOf = sql => { const i = sql.indexOf('CREATE OR REPLACE FUNCTION public.portal_info('); if (i < 0) return '';
    const e = 'GRANT EXECUTE ON FUNCTION public.portal_info(text) TO anon, authenticated;'; const j = sql.indexOf(e, i); return j < 0 ? '' : sql.slice(i, j + e.length); };
  const f239 = fnOf(F['migrations/239_plan_groups_portal.sql']), f270 = fnOf(F['migrations/270_portal_bridge_teeth.sql']);
  const back = f270
    .replace("'teeth', h.unit_teeth, 'bridge', h.bridge_teeth, 'units'", "'teeth', h.unit_teeth, 'units'")
    .replace("                   s.parent_id,           -- M217: صفّ متابعة (بعد العمود 8 أيضاً)\n                   s.bridge_teeth         -- M270: خدمةٌ على جسرٍ قائم ⇒ أسنانُ الجسر (بعد العمود 8 أيضاً)\n",
             "                   s.parent_id            -- M217: صفّ متابعة (بعد العمود 8 أيضاً)\n")
    .replace("'teeth', s.unit_teeth, 'bridge', s.bridge_teeth, 'phase'", "'teeth', s.unit_teeth, 'phase'")
    .replace("'teeth', lo.unit_teeth, 'bridge', lo.bridge_teeth, 'phase'", "'teeth', lo.unit_teeth, 'phase'");
  ok(f239 && f270 && f270 !== f239 && back === f239, 'M270: portal_info is the M239 function literally — only the «bridge» key (history · plan items · alternatives) and its history column');
  ok((f270.match(/'bridge', (h|s|lo)\.bridge_teeth/g) || []).length === 3, 'M270: the key rides history, plan items and alternatives items');
  ok(/LANGUAGE plpgsql SECURITY DEFINER STABLE SET search_path = public/.test(f270)
     && /REVOKE ALL ON FUNCTION public\.portal_info\(text\) FROM PUBLIC;\s+GRANT EXECUTE ON FUNCTION public\.portal_info\(text\) TO anon, authenticated;/.test(f270)
     && /^BEGIN;$/m.test(F['migrations/270_portal_bridge_teeth.sql']) && /^COMMIT;$/m.test(F['migrations/270_portal_bridge_teeth.sql']),
     'M270: SECURITY DEFINER · STABLE · search_path · same grants · one transaction');
  ok(/'migrations\/270_portal_bridge_teeth\.sql',/.test(F['scripts/db-bootstrap.py']), 'db-bootstrap applies M270');

  /* ── ٢) البوابة: whereOf في vm ── */
  const html = F['portal.html'];
  const pick = name => { const i = html.indexOf('function ' + name + '('); if (i < 0) return ''; let d = 0, j = html.indexOf('{', i);
    for (; j < html.length; j++) { if (html[j] === '{') d++; else if (html[j] === '}' && --d === 0) break; } return html.slice(i, j + 1); };
  const fa = html.match(/var FULL_ARCH = [^\n]+\n/);
  const src = 'function esc(s){return String(s).replace(/[&<>"]/g,function(c){return {"&":"&amp;","<":"&lt;",">":"&gt;","\\"":"&quot;"}[c];});}\n'
    + (fa ? fa[0] : '') + pick('ptSupPlace') + '\n' + pick('whereOf') + '\nthis.whereOf = whereOf;';
  const ctx = {}; let W = null;
  try { vm.runInNewContext(src, ctx); W = ctx.whereOf; } catch (e) { W = null; }
  const w = it => { try { return W ? W(it) : null; } catch (e) { return 'ERR'; } };
  ok(w({ arch: 'U', bridge: '14,15,16' }) === 'جسر الأسنان 14، 15، 16', 'portal: a bridge service reads «جسر الأسنان 14، 15، 16»');
  ok(w({ arch: 'L', bridge: '35,36,37', teeth: null }) === 'جسر الأسنان 35، 36، 37', 'portal: lower bridge too');
  ok(w({ arch: 'U' }) === 'الفك العلوي' && w({ arch: 'U', teeth: '14,15' }) === 'الفك العلوي — الأسنان 14، 15', 'portal: ordinary jaw rows unchanged');
  ok(w({ arch: 'U', bridge: '<b>1</b>' }) === 'الفك العلوي' && w({ arch: 'U', bridge: '19,20' }) === 'الفك العلوي' && w({ arch: 'U', bridge: '55' }) === 'الفك العلوي'
     && w({ arch: 'U', bridge: '16,' }) === 'الفك العلوي', 'portal: a malformed / impossible «bridge» is ignored (never HTML)');
  ok(w({ arch: 'U', bridge: '16' }) === 'السن 16', 'portal (M291): a service on one restored tooth reads «السن 16»');
  ok(w({ tooth: '14' }) === 'سن 14', 'portal: tooth rows unchanged');
  return R;
}

const F = {};
for (const f of FILES) F[f] = fs.readFileSync(path.join(ROOT, f), 'utf8');
const R = run(F), bad = R.filter(r => !r[0]);
if (!SELF) {
  bad.forEach(r => console.log('FAIL', r[1]));
  console.log((bad.length ? '❌' : '✅') + ' prove-portal-bridge: ' + (R.length - bad.length) + '/' + R.length);
  process.exit(bad.length ? 1 : 0);
}
const rep = (file, a, b) => G => { if (G[file].indexOf(a) === -1) throw new Error('mutant anchor missing: ' + a.slice(0, 60)); const o = Object.assign({}, G); o[file] = G[file].replace(a, b); return o; };
const MUT = [
  ['history drops the key', rep('migrations/270_portal_bridge_teeth.sql', "'bridge', h.bridge_teeth, ", '')],
  ['alternatives drop the key', rep('migrations/270_portal_bridge_teeth.sql', "'bridge', lo.bridge_teeth, ", '')],
  ['a money column leaks', rep('migrations/270_portal_bridge_teeth.sql', "'bridge', s.bridge_teeth, ", "'bridge', s.bridge_teeth, 'notes', s.notes, ")],
  ['history column before 8 (ORDER BY 8 moves)', rep("migrations/270_portal_bridge_teeth.sql", "      FROM (SELECT s.type, s.tooth_num,", "      FROM (SELECT s.bridge_teeth, s.type, s.tooth_num,")],
  ['grant to PUBLIC', rep('migrations/270_portal_bridge_teeth.sql', 'REVOKE ALL ON FUNCTION public.portal_info(text) FROM PUBLIC;', 'GRANT EXECUTE ON FUNCTION public.portal_info(text) TO PUBLIC;')],
  ['portal ignores the key', rep('portal.html', "  if (it.bridge && /^[1-4][1-8](,[1-4][1-8])+$/.test(String(it.bridge)))", '  if (false)')],
  ['portal trusts any value', rep('portal.html', "/^[1-4][1-8](,[1-4][1-8])+$/.test(String(it.bridge))", 'true')],
  ['M291: one tooth shows the jaw', rep('portal.html', "  if (it.bridge && /^[1-4][1-8]$/.test(String(it.bridge))) return 'السن ' + String(it.bridge);", '')],
  ['M291: any single value trusted', rep('portal.html', "/^[1-4][1-8]$/.test(String(it.bridge))", 'true')],
  ['bootstrap skips M270', rep('scripts/db-bootstrap.py', "'migrations/270_portal_bridge_teeth.sql',", "'migrations/270_x.sql',")],
];
let bit = 0;
for (const [t, m] of MUT) { let r; try { r = run(m(F)); } catch (e) { console.log('  ✗ ' + t + ': ' + e.message); continue; } if (r.some(x => !x[0])) bit++; else console.log('MUTANT SURVIVED: ' + t); }
console.log((bit === MUT.length ? '✅' : '❌') + ' prove-portal-bridge: ' + R.filter(r => r[0]).length + '/' + R.length + ' · mutants ' + bit + '/' + MUT.length);
process.exit(bad.length || bit !== MUT.length ? 1 : 0);
