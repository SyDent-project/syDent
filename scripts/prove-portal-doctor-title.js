#!/usr/bin/env node
/* M284 (20/12/2026 — قرار المالك): «د.» قبل اسم طبيب الأسنان ببوابة المريض. عقدٌ حرفي؛ القاعدةُ على Postgres حقيقي
   بـscripts/portal-doctor-title/run.sh.
   ١) portal_info بالهجرة = دالةُ M282 حرفياً إلا 'doctor', d.name ⇒ 'doctor', public._doc_title(d.name, d.provider_type)
      بمواضعها الأربعة — لا مفتاحَ جديد ولا تغييرَ آخر.
   ٢) _doc_title قبل portal_info بالملف، IMMUTABLE، مغلقةٌ عن anon/authenticated · BEGIN/COMMIT.
   ٣) db-bootstrap يطبّقها بعد 282.
   ٤) portal.html يهرّب اسمَ الطبيب حيث يعرضه (esc) — اللقبُ نصٌّ لا HTML.
   --self-test: طفراتٌ تعضّ. */
'use strict';
const fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '..');
const SELF = process.argv.includes('--self-test');
const M282 = 'migrations/282_implant_notes.sql', M284 = 'migrations/284_portal_doctor_title.sql';
const FILES = [M282, M284, 'scripts/db-bootstrap.py', 'portal.html'];
const OLD = "'doctor', d.name", NEW = "'doctor', public._doc_title(d.name, d.provider_type)";

function run(F) {
  const R = [], ok = (c, m) => R.push([!!c, m]);
  const fnOf = sql => { const i = sql.indexOf('CREATE OR REPLACE FUNCTION public.portal_info('); if (i < 0) return '';
    const e = 'GRANT EXECUTE ON FUNCTION public.portal_info(text) TO anon, authenticated;'; const j = sql.indexOf(e, i); return j < 0 ? '' : sql.slice(i, j + e.length); };
  const f282 = fnOf(F[M282]), f283 = fnOf(F[M284]);
  ok(f282 && f283, 'portal_info found in M282 and M284');
  ok(f283.split(NEW).length - 1 === 4, 'four titled doctor names');
  ok(f283.indexOf(OLD + ')') < 0 && f283.indexOf(OLD + ',') < 0, 'no bare doctor name left');
  ok(f283.split(NEW).join(OLD) === f282, 'otherwise M282 literally');
  const h = F[M284].indexOf('CREATE OR REPLACE FUNCTION public._doc_title(p_name TEXT');
  ok(h > 0 && h < F[M284].indexOf('CREATE OR REPLACE FUNCTION public.portal_info('), '_doc_title is created before portal_info');
  ok(/_doc_title\(p_name TEXT, p_type TEXT\)\nRETURNS TEXT\nLANGUAGE sql IMMUTABLE SET search_path = public\n/.test(F[M284]), '_doc_title: IMMUTABLE · search_path pinned · not SECURITY DEFINER');
  ok(F[M284].includes('REVOKE ALL ON FUNCTION public._doc_title(text, text) FROM PUBLIC;') && F[M284].includes('REVOKE ALL ON FUNCTION public._doc_title(text, text) FROM anon, authenticated;'), '_doc_title closed to the public roles');
  ok(/\nBEGIN;\n/.test(F[M284]) && /\nCOMMIT;\n$/.test(F[M284]), 'one transaction');
  const b = F['scripts/db-bootstrap.py'], i82 = b.indexOf("'migrations/282_implant_notes.sql'"), i83 = b.indexOf("'" + M284 + "'");
  ok(i82 > 0 && i83 > i82, 'db-bootstrap applies M284 after M282');
  const p = F['portal.html'];
  ok(p.includes('if (a.doctor) meta.push(esc(a.doctor));') && p.includes('if (it.doctor) sub.push(esc(it.doctor));') && p.includes("(r.doctor ? ' · ' + esc(r.doctor) : '')"), 'portal.html escapes the doctor name');
  return R;
}
const read = () => Object.fromEntries(FILES.map(f => [f, fs.readFileSync(path.join(ROOT, f), 'utf8')]));
if (!SELF) {
  const R = run(read()), bad = R.filter(r => !r[0]);
  bad.forEach(r => console.log('FAIL', r[1]));
  console.log((bad.length ? '❌' : '✅') + ' «د.» ببوابة المريض (M284): ' + (R.length - bad.length) + '/' + R.length);
  process.exit(bad.length ? 1 : 0);
}
const MUTS = [
  ['a bare name in the prescriptions', M284, "'notes', r.notes, " + NEW, "'notes', r.notes, " + OLD],
  ['a second change slipped in', M284, "'site', h.implant_site, 'units'", "'units'"],
  ['the helper after the portal', M284, 'CREATE OR REPLACE FUNCTION public._doc_title(p_name TEXT', 'CREATE OR REPLACE FUNCTION public._doc_titleX(p_name TEXT'],
  ['the helper SECURITY DEFINER', M284, 'LANGUAGE sql IMMUTABLE SET search_path', 'LANGUAGE sql IMMUTABLE SECURITY DEFINER SET search_path'],
  ['the helper open to anon', M284, 'REVOKE ALL ON FUNCTION public._doc_title(text, text) FROM anon, authenticated;', ''],
  ['no transaction', M284, '\nCOMMIT;\n', '\n'],
  ['bootstrap skips it', 'scripts/db-bootstrap.py', "'" + M284 + "',", "'migrations/283_other.sql',"],
  ['portal shows the name unescaped', 'portal.html', 'if (a.doctor) meta.push(esc(a.doctor));', 'if (a.doctor) meta.push(a.doctor);'],
];
let red = 0;
for (const [name, f, a, b] of MUTS) {
  const F = read();
  if (F[f].split(a).length !== 2) { console.log('❌ مرساةٌ مفقودة: ' + name); process.exit(1); }
  F[f] = F[f].replace(a, b);
  if (run(F).some(r => !r[0])) red++; else console.log('MUTANT SURVIVED: ' + name);
}
const R = run(read()), bad = R.filter(r => !r[0]);
bad.forEach(r => console.log('FAIL', r[1]));
console.log((red === MUTS.length && !bad.length ? '✅' : '❌') + ' «د.» ببوابة المريض (M284): ' + (R.length - bad.length) + '/' + R.length + ' توكيداً · ' + red + '/' + MUTS.length + ' طفرة تعضّ');
process.exit(red === MUTS.length && !bad.length ? 0 : 1);
