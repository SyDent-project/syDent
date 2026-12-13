/* v503 — مثبتُ تخطيط بطاقة الحجز الإلكتروني بالإعدادات (لقطة المالك على الجوال: شرائحُ الأيام وحقلا
   الوقت يخرجون عن البطاقة) — مستقل، على settings.html الحيّ. ثوابتُه من سبب العلّة لا من لقطة:
   (١) كل حقلٍ داخل البطاقة بلا عرضٍ ثابت ولا flex/min-width inline (مصدرُ الفيضان) ؛
   (٢) الأيامُ السبعة شرائحُ .bk-day بمربّعٍ مخفيٍّ يغطّيها، بمعرّفاتها التي يقرؤها JS (bkDay0..6) مرةً واحدة لكلٍّ؛
   (٣) الصفّان عمودان minmax(0,1fr) مع min-width:0 للخلايا والحقول؛ حقلا الوقت appearance:none؛
   (٤) صفُّ المفتاح أفقي؛ صفُّ الرابط flex بحقلٍ min-width:0؛
   (٥) JS يقرأ/يكتب الأيام بنفس المعرّفات.
   --self-test: 3 طفرات على CSS الحيّ لا بدّ أن تحمّر. */
'use strict';
const fs = require('fs'), path = require('path');
const SRC = fs.readFileSync(path.join(__dirname, '..', 'settings.html'), 'utf8');
function run(src) {
  let pass = 0, fail = 0; const bad = [];
  const ok = (c, m) => { if (c) pass++; else { fail++; bad.push(m); } };
  const i = src.indexOf('id="bookingSection"'), j = src.indexOf('id="btnSaveBooking"', i);
  const card = i > 0 && j > i ? src.slice(i, j) : '';
  ok(card.length > 0, 'booking card found');
  ok(!/style="[^"]*(flex:\s*1|min-width:\s*1[0-9]{2}px|display:flex;flex-wrap)/.test(card), '(1) no inline flex/min-width layout inside the card');
  /* M257: الأيامُ والساعات انتقلت إلى بطاقة «دوام العيادة» (صفٌّ لكل يوم) — بطاقةُ الحجز لا تحمل أياماً ولا بداية/نهاية دوام */
  const hi = src.indexOf('id="clinicHoursSection"'), hj = src.indexOf('id="btnSaveHours"', hi);
  const hcard = hi > 0 && hj > hi ? src.slice(hi, hj) : '';
  const days = [...hcard.matchAll(/<label class="ch-day"><input type="checkbox" id="chOn(\d)" onchange="chSync\(\)"><span>[^<]+<\/span><\/label>/g)].map(m => m[1]);
  ok(days.length === 7 && new Set(days).size === 7 && days.join() === '6,0,1,2,3,4,5', '(2) seven day rows in the hours card, Saturday first, ids chOn0..6 once each');
  ok(hi > 0 && hi < i && !/id="bkDay\d"|id="bkStart"|id="bkEnd"/.test(src), '(2) the hours card sits above the booking card, which no longer owns days or opening/closing fields');
  ok(!/accent-color/.test(card), '(2) no leftover native-checkbox styling on day inputs');
  const css = (src.match(/#bookingSection [^{]+\{[^}]*\}/g) || []).join('\n');
  ok(/#bookingSection \.bk-day input \{[^}]*position: absolute; inset: 0;[^}]*opacity: 0/.test(css), '(2) hidden input covers the whole chip');
  ok(/#bookingSection \.bk-day:has\(input:checked\) \{[^}]*background: var\(--green-bg\)/.test(css) && /\.bk-day:has\(input:focus-visible\)/.test(css), '(2) checked + keyboard-focus states');
  ok((card.match(/<div class="bk-grid2"[ >]/g) || []).length === 2, '(3) both two-field rows use the grid');
  ok(/#bookingSection \.bk-grid2 \{ display: grid; grid-template-columns: repeat\(2, minmax\(0, 1fr\)\)/.test(css), '(3) columns can shrink (minmax 0)');
  ok(/#bookingSection \.bk-grid2 > \.form-group \{ min-width: 0; \}/.test(css) && /#bookingSection \.bk-grid2 :is\(input, select\) \{ min-width: 0; max-width: 100%; \}/.test(css), '(3) cells and fields may shrink');
  ok(/#bookingSection input\[type="time"\] \{[^}]*appearance: none;[^}]*display: block/.test(css), '(3) iOS time input loses its intrinsic width');
  ok(/<div class="form-group bk-toggle-row">/.test(card) && /#bookingSection \.bk-toggle-row \{ flex-direction: row;/.test(css), '(4) toggle row horizontal');
  ok(/<div class="bk-link-row">\s*<input type="text" id="bkLink" readonly dir="ltr">/.test(card) && /#bookingSection \.bk-link-row input \{ flex: 1; min-width: 0;/.test(css), '(4) link row shrinks its field, keeps the button');
  ok(/class="btn bk-blocks-btn" onclick="openBlockModal\(\)" data-sub-write/.test(card), '(4) blocks button on a class, still sub-write gated');
  ok(/chEl\('chOn' \+ d\)\.checked = !!\(p && p\.length\)/.test(src) && /on: chEl\('chOn' \+ d\)\.checked/.test(src), '(5) JS reads/writes the same day ids');
  const hcss = (src.match(/#clinicHoursSection [^{]+\{[^}]*\}/g) || []).join('\n');
  ok(/#clinicHoursSection \.ch-row \{ display: grid; grid-template-columns: 96px minmax\(0, 1fr\)/.test(hcss) && /#clinicHoursSection select\.ch-time, #bookingSection select\.ch-time \{[^}]*min-width: 0; max-width: 100%/.test(hcss)
    && (hcard.match(/<select class="ch-time" id="ch[SE][0-6][ab]" aria-label="[^"]+"><\/select>/g) || []).length === 28 && !/type="time"/.test(hcard)
    && (hcard.match(/<div class="ch-per"><span class="ch-lbl">من<\/span><select class="ch-time" id="chS[0-6]a"/g) || []).length === 7
    && !/#clinicHoursSection \.ch-per \{[^}]*direction: ltr/.test(hcss),
    '(6) hours rows can shrink; times are one-click lists (no native picker that stays open), labelled «من … إلى» in the page\'s right-to-left order');
  ok(!/style="[^"]*(flex:\s*1|min-width:\s*1[0-9]{2}px)/.test(hcard) && (hcard.match(/<div class="ch-row" data-dow="\d">/g) || []).length === 7, '(6) no inline layout inside the hours card');
  return { pass, fail, bad };
}
const r = run(SRC);
r.bad.forEach(m => console.log('FAIL', m));
let total = r.pass + r.fail, failed = r.fail;
if (process.argv.includes('--self-test')) {
  const muts = [
    ['repeat(2, minmax(0, 1fr))', 'repeat(2, 1fr)', 'columns cannot shrink'],
    ['#bookingSection .bk-day input { position: absolute; inset: 0;', '#bookingSection .bk-day input { position: static; inset: 0;', 'input no longer covers chip'],
    ['<div class="bk-grid2">', '<div style="display:flex;flex-wrap:wrap;gap:12px;">', 'inline flex back']
  ];
  let red = 0;
  muts.forEach(([a, b, n]) => { if (!SRC.includes(a)) { console.log('FAIL mutation anchor missing:', n); failed++; return; } if (run(SRC.replace(a, b)).fail > 0) red++; else console.log('MUTANT SURVIVED:', n); });
  total++; if (red !== muts.length) { failed++; console.log('FAIL self-test', red + '/' + muts.length); }
}
console.log((failed ? '❌' : '✅') + ' مثبت تخطيط بطاقة الحجز: ' + (total - failed) + '/' + total);
process.exit(failed ? 1 : 0);
