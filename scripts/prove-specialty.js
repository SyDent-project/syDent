/* prover — اختصاصُ الطبيب قائمةً (specialty.js) واقتراحُ طبيب التقويم لزيارات التقويم (pp-ortho.js).
   (1) kindOf يعرف الصيغَ القديمة الحرّة (تقويم/Ortho/لب وجذور…) ولا يخلط («طبيب عام» ليس تقويماً) · كلُّ عنوانٍ في القائمة يعود لمفتاحه;
   (2) orthodontist: أوّلُ طبيبٍ نشط اختصاصُه تقويم، والموقوفُ لا يُقترح، ولا أحد ⇒ null;
   (3) الربط: الحقلان (employees · doctors) عليهما data-specialty والسكربتُ محمَّل · pp-core يجلب role · زيارةُ التقويم
       تقترح طبيبَ التقويم فقط حين لا زيارةَ تُعدَّل ولا آخرَ زيارة · cache-bust يرقّمه · لا بنفسجيّ للاختصاص · الإنجليزية;
   (4) لا قاعدةَ بيانات: الحقلُ نصٌّ كما هو (لا migration).
   --self-test: كلُّ متحوّلٍ يجب أن يحمرّ. */
'use strict';
const fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '..');
const FILES = ['specialty.js', 'employees.html', 'doctors.html', 'patient-profile.html', 'pp-core.js', 'pp-ortho.js', 'scripts/cache-bust.sh', 'i18n-en.js'];
const read = f => fs.readFileSync(path.join(ROOT, f), 'utf8');

function load(src) { const m = { exports: {} }; new Function('module', 'window', src)(m, undefined); return m.exports; }

function run(F) {
  let pass = 0, fail = 0;
  const ok = (c, m) => { if (c) pass++; else { fail++; if (!run.quiet) console.log('FAIL', m); } };
  let S; try { S = load(F['specialty.js']); } catch (e) { ok(false, 'loads: ' + e.message); return { pass, fail }; }

  /* (1) */
  const cases = [['تقويم', 'ortho'], ['تقويم الأسنان', 'ortho'], ['Orthodontist', 'ortho'], [' اختصاصي تقويم ', 'ortho'], ['لب وجذور', 'endo'], ['مداواة لبية', 'endo'],
    ['جراحة الفم والفكين', 'surgery'], ['زراعة', 'implant'], ['أمراض اللثة', 'perio'], ['طب أسنان الأطفال', 'pedo'], ['طبيب عام', 'general'], ['طبيب أسنان عام', 'general'],
    ['', null], [null, null], ['مدير', null]];
  cases.forEach(([t, k]) => ok(S.kindOf(t) === k, 'kindOf(' + JSON.stringify(t) + ') = ' + k + ' — got ' + S.kindOf(t)));
  ok(S.LIST.length >= 8 && S.LIST.every(it => S.kindOf(it[1]) === it[0] && S.keyOfLabel(it[1]) === it[0] && S.labelOf(it[0]) === it[1]), 'every listed label maps back to its own key');
  ok(new Set(S.LIST.map(it => it[0])).size === S.LIST.length, 'unique keys');

  /* (2) */
  const docs = [{ id: 'a', role: 'طبيب عام' }, { id: 'b', role: 'تقويم', is_active: false }, { id: 'c', role: 'تقويم الأسنان' }, { id: 'd', role: 'Ortho' }];
  ok(S.orthodontist(docs) && S.orthodontist(docs).id === 'c', 'first ACTIVE orthodontist is suggested');
  ok(S.orthodontist([{ id: 'a', role: 'طبيب عام' }]) === null && S.orthodontist(null) === null, 'no orthodontist ⇒ null');

  /* (3) */
  ok(/<input type="text" id="eDocRole" data-specialty /.test(F['employees.html']) && /<input type="text" id="dRole" data-specialty /.test(F['doctors.html']), 'both specialty fields are marked data-specialty');
  ['employees.html', 'doctors.html', 'patient-profile.html'].forEach(p => ok(/<script src="specialty\.js\?v=[A-Za-z0-9]+"><\/script>/.test(F[p]), p + ' loads specialty.js'));
  ok(/<script src="specialty\.js[^>]*><\/script>\n<script src="pp-ortho\.js/.test(F['patient-profile.html']), 'specialty.js loads before pp-ortho.js');
  { const sels = F['pp-core.js'].match(/\.select\('id, name, color, is_owner, is_active, user_id[^']*'\)/g) || [];
    ok(sels.length >= 1 && sels.every(x => /, role[',]/.test(x)), 'the patient card fetches the doctors\' specialty (every doctors read — the M286 fallback too)'); }
  const O = F['pp-ortho.js'];
  ok(/var want = v \? v\.provider_id : \(last \? last\.provider_id : null\);\n[\s\S]{0,1200}if \(!want && window\.SySpecialty\) \{ var od = window\.SySpecialty\.orthodontist\(show\); if \(od\) want = od\.id; \}/.test(O),
     'ortho visit: the visit\'s doctor, else the last visit\'s, else the orthodontist, else the default');
  ok(/\|specialty\\\\?\.js\)/.test(F['scripts/cache-bust.sh']) || /specialty\\\.js/.test(F['scripts/cache-bust.sh']), 'cache-bust numbers specialty.js');
  ok(/\.role-badge\{[^}]*var\(--cyan-bg\)/.test(F['doctors.html']) && !/\.role-badge\{[^}]*purple/.test(F['doctors.html']), 'specialty badge is not purple (purple = AI only)');
  const SJ = F['specialty.js'];
  ok(/VALUE\.set\.call\(input, sel\.value \? labelOf\(sel\.value\) : ''\)/.test(SJ) && /set: function \(v\) \{ VALUE\.set\.call\(input, v\); sync\(\); \}/.test(SJ), 'choosing writes the label into the same field; filling the field updates the list');
  ok(/else \{ sel\.value = OTHER; show\(true\); \}/.test(SJ), 'legacy free text shows as «أخرى…» with its text kept');
  ok(!/innerHTML/.test(SJ), 'no innerHTML');
  const I = F['i18n-en.js'];
  S.LIST.map(it => it[1]).concat(['— اختر الاختصاص —', 'أخرى…', 'اكتب الاختصاص', 'الاختصاص']).forEach(t => ok(I.indexOf("'" + t + "':") >= 0, 'English: ' + t));
  return { pass, fail };
}

const F = {}; FILES.forEach(f => { F[f] = read(f); });
const rep = (f, a, b) => ({ f, a, b });
const MUTANTS = [
  ['general before ortho', rep('specialty.js', "    ['ortho', /تقويم|ortho/i],\n", "")],
  ['inactive suggested', rep('specialty.js', "list[i].is_active !== false && kindOf", "kindOf")],
  ['field unmarked', rep('doctors.html', 'id="dRole" data-specialty ', 'id="dRole" ')],
  ['script missing', rep('employees.html', '<script src="specialty.js?v=', '<script src="specialtyX.js?v=')],
  ['role not fetched', rep('pp-core.js', "is_active, user_id, role, ", "is_active, user_id, ")],
  ['role not fetched by the fallback', rep('pp-core.js', "is_active, user_id, role')", "is_active, user_id')")],
  ['ortho default overrides last visit', rep('pp-ortho.js', "if (!want && window.SySpecialty)", "if (window.SySpecialty)")],
  ['choice not written', rep('specialty.js', "VALUE.set.call(input, sel.value ? labelOf(sel.value) : '');", "")],
  ['legacy text dropped', rep('specialty.js', "else { sel.value = OTHER; show(true); }", "else { sel.value = ''; show(false); }")],
  ['purple badge', rep('doctors.html', 'background:var(--cyan-bg);color:var(--cyan-fg);border:1px solid var(--cyan-bd);', 'background:var(--purple-bg);color:var(--purple-fg);border:1px solid var(--purple-bd);')],
  ['English missing', rep('i18n-en.js', "    'مداواة لبية': 'Endodontics',\n", "")]
];

if (process.argv.includes('--self-test')) {
  const base = run(F);
  let bit = 0; run.quiet = true;
  MUTANTS.forEach(([name, m]) => {
    if (F[m.f].indexOf(m.a) < 0) { console.log('MUTANT ANCHOR MISSING:', name); return; }
    const G = Object.assign({}, F); G[m.f] = F[m.f].replace(m.a, m.b);
    let r; try { r = run(G); } catch (e) { r = { fail: 1 }; }
    if (r.fail > 0) bit++; else console.log('MUTANT SURVIVED:', name);
  });
  run.quiet = false;
  const all = bit === MUTANTS.length;
  console.log((base.fail === 0 && all ? '✅' : '❌') + ' prove-specialty: ' + base.pass + '/' + (base.pass + base.fail) + ' · mutants ' + bit + '/' + MUTANTS.length);
  process.exit(base.fail === 0 && all ? 0 : 1);
} else {
  const r = run(F);
  console.log((r.fail === 0 ? '✅' : '❌') + ' prove-specialty: ' + r.pass + '/' + (r.pass + r.fail));
  process.exit(r.fail === 0 ? 0 : 1);
}
