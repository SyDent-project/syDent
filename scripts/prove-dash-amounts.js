/* v1097 — مثبتُ عرض مبالغ الليرة في بطاقات لوحة التحكم («إيراد اليوم» · «المستحقات على المرضى») على index.html الحي.
   الخلل: «إيراد اليوم» اختصر كلَّ ما فوق الألف لأقرب ألف (2,500 ⇒ «3K») و«المستحقات» كلَّ ما فوق العشرة آلاف (14,750 ⇒ «15K»)،
   فخالفت اللوحةُ كشفَ اليوم بعد الليرة الجديدة. القاعدة: الليرة كاملةٌ بفواصل تحت المليون · المليون فما فوق بمنزلتين · الدولار كما كان.
   --self-test: طفراتٌ لا بدّ أن تحمّر. */
'use strict';
const fs = require('fs'), path = require('path');
const LIVE = fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8');
function suite(src) {
  let pass = 0, fail = 0; const bad = [];
  const ok = (c, m) => { if (c) pass++; else { fail++; bad.push(m); } };
  const h = src.match(/function _dashSypFmt\(n\) \{[\s\S]*?\n\}\n/);
  ok(!!h, 'helper _dashSypFmt exists at top level');
  let F = () => null;
  if (h) { try { F = new Function(h[0] + '; return _dashSypFmt;')(); } catch (e) { ok(false, 'helper compiles'); } }
  const cases = [[0, '0'], [950, '950'], [2500, '2,500'], [14750, '14,750'], [999999, '999,999'], [1000000, '1M'], [1250000, '1.25M'], [15300000, '15.3M'], [2499.6, '2,500']];
  cases.forEach(([n, want]) => ok(F(n) === want, 'format ' + n + ' ⇒ ' + want + ' (got ' + F(n) + ')'));
  const inc = src.match(/const _incFmt = n => ([^;]+);/);
  ok(inc && /^_dashSypFmt\(n\)$/.test(inc[1].trim()), '«إيراد اليوم»: SYP goes through _dashSypFmt');
  ok(!/\(n\/1000\)\.toFixed\(0\) \+ 'K' : String\(n\)/.test(src), '«إيراد اليوم»: the old round-to-thousand SYP path is gone');
  const due = src.match(/function fmtDueAmount\(n, cur\) \{([\s\S]*?)\n  \}/);
  ok(due && /if \(cur !== 'USD'\) return _dashSypFmt\(n\);/.test(due[1]) && due[1].indexOf("cur !== 'USD'") < due[1].indexOf("'K'"), '«المستحقات»: SYP goes through _dashSypFmt before any K abbreviation');
  ok(/const _incFmtUsd = n => \(n >= 1000000\)[\s\S]{0,200}\(n >= 10000\)[\s\S]{0,200}maximumFractionDigits: 2/.test(src), 'USD on «إيراد اليوم» unchanged (cents below 10,000)');
  return { pass, fail, bad };
}
const r = suite(LIVE);
r.bad.forEach(m => console.log('FAIL', m));
let selfOk = true;
if (process.argv.includes('--self-test')) {
  const muts = [
    ["const _incFmt = n => _dashSypFmt(n);", "const _incFmt = n => (n >= 1000) ? (n/1000).toFixed(0) + 'K' : String(n);"],
    ["    if (cur !== 'USD') return _dashSypFmt(n);\n", ''],
    ["  return n.toLocaleString('en-US');\n}", "  return (n >= 10000) ? Math.round(n/1000) + 'K' : n.toLocaleString('en-US');\n}"],
    ["(Math.round(n / 10000) / 100)", "(n / 1000000).toFixed(1)"],
  ];
  let red = 0;
  muts.forEach(([a, b], i) => { if (LIVE.indexOf(a) < 0) { console.log('FAIL self-test: mutant ' + i + ' anchor missing'); return; } if (suite(LIVE.split(a).join(b)).fail > 0) red++; else console.log('FAIL self-test: mutant ' + i + ' survived'); });
  selfOk = red === muts.length;
  console.log((selfOk ? '' : 'FAIL ') + 'self-test: ' + red + '/' + muts.length + ' mutants caught');
}
const okAll = r.fail === 0 && selfOk;
console.log((okAll ? '✅' : '❌') + ' مثبت مبالغ اللوحة: ' + r.pass + '/' + (r.pass + r.fail));
process.exit(okAll ? 0 : 1);
