/* prove-lab-link — ربطُ طلب المخبر بجلسة علاج سنّه (lab-link.js · 15/12/2026)
   (١) الدوالّ النقيّة: المرشّحات (السنُّ نفسُه · بسعر · بلا متابعة · منجزة/مخطّطة · الأحدث أولاً)،
       والاقتراح (أحدثُ جلسةٍ غيرُ مربوطةٍ بطلبٍ آخر غير ملغى، ولا اقتراحَ إن رُبطت كلُّها).
   (٢) الحقل على DOM مزيّف: يظهر بجلسات السن ويُخفى بلاها · الاقتراحُ مختارٌ ويُكمل الطبيبَ إن كان فارغاً ·
       المقفولُ مخفيٌّ وvalue() = undefined · المخفيُّ بربطٍ محفوظ لا يمسحه (undefined) · «بلا ربط» = null ·
       ردٌّ قديم لجلسات المريض (seq) لا يكتب فوق نافذةٍ أحدث.
   (٣) التوصيل بالسطحين: بطاقة المريض (pp-clinical.js) وصفحة المخابر (labs.html) — الحمولةُ تقرأ value()،
       والمقفولُ يبقى على ربط الجلسة، وصفحةُ المخابر لا تكتب session_id حين value() = undefined.
   --self-test: طفراتٌ يجب أن تُكشف كلها. */
'use strict';
const fs = require('fs'), path = require('path'), vm = require('vm');
const R = f => fs.readFileSync(path.join(__dirname, '..', f), 'utf8');
const SELF = process.argv.includes('--self-test');

function el(tag) {
  const e = { tagName: tag, hidden: false, value: '', options: [], children: [], listeners: {}, _html: '',
    addEventListener(t, f) { (this.listeners[t] = this.listeners[t] || []).push(f); },
    fire(t) { (this.listeners[t] || []).forEach(f => f()); if (this['on' + t]) this['on' + t](); } };
  Object.defineProperty(e, 'innerHTML', {
    get() { return this._html; },
    set(h) {
      this._html = h; this.sel = null; this.hintEl = null;
      if (/<select/.test(h)) {
        const opts = [...h.matchAll(/<option value="([^"]*)"( selected)?>([^<]*)<\/option>/g)].map(m => ({ value: m[1], text: m[3] }));
        const sel = el('select'); sel.options = opts; sel.value = (opts.find((o, i) => / selected/.test(h.split('<option')[i + 1] || '')) || opts[0] || {}).value || '';
        this.sel = sel; this.hintEl = el('div');
      }
    }
  });
  e.querySelector = function (q) { return q === 'select' ? this.sel : (q === '.lab-link-hint' ? this.hintEl : null); };
  return e;
}
function load(src) {
  const ctx = { window: {}, console };
  ctx.window.SyDT = { numDate: d => String(d) };
  vm.createContext(ctx); vm.runInContext(src, ctx);
  return ctx.window.SyLabLink;
}
const SES = (id, tooth, cost, o) => Object.assign({ id, tooth_num: tooth, cost, status: 'completed', date: '2026-11-01', currency: 'SYP', type: 'تاج', provider_id: 'D1' }, o || {});

function suite(F) {
  let pass = 0, fail = 0; const fails = [];
  const ok = (c, n) => { if (c) pass++; else { fail++; fails.push(n); if (!SELF) console.log('  ✗ ' + n); } };
  let L;
  try { L = load(F['lab-link.js']); } catch (e) { return { pass, fail: 1, fails: ['module throws: ' + e.message] }; }
  /* (١) */
  const sess = [SES('a', '16', 600, { date: '2026-10-01' }), SES('b', '16', 500, { date: '2026-11-05' }), SES('c', '26', 300),
    SES('f', '16', 0), SES('g', null, 400), SES('h', '16', 100, { parent_id: 'b' }), SES('x', '16', 700, { status: 'existing_current' }),
    SES('p', '16', 800, { status: 'planned', date: '2026-12-01' })];
  const c16 = L.candidates(sess, '16').map(x => x.id);
  ok(JSON.stringify(c16) === '["p","b","a"]', 'candidates: same tooth, priced, no follow-up, completed/planned only, newest first — ' + JSON.stringify(c16));
  ok(L.candidates(sess, '').length === 0 && L.candidates(sess, ' 26 ').map(x => x.id).join() === 'c', 'candidates: empty tooth ⇒ none · tooth trimmed and matched as text');
  const cands = L.candidates(sess, '16');
  ok(L.suggest(cands, [], '') === 'p', 'suggest: newest when none is linked');
  ok(L.suggest(cands, [{ id: 'o1', session_id: 'p', status: 'sent' }], '') === 'b', 'suggest: skips a session already linked to another order');
  ok(L.suggest(cands, [{ id: 'o1', session_id: 'p', status: 'rejected' }], '') === 'p', 'suggest: a rejected order does not hold the session');
  ok(L.suggest(cands, [{ id: 'o1', session_id: 'p' }], 'o1') === 'p', 'suggest: the order being edited does not block its own session');
  ok(L.suggest(cands, ['p', 'b', 'a'].map((s, i) => ({ id: 'o' + i, session_id: s })), '') === '', 'suggest: all linked ⇒ no suggestion');
  /* (٢) */
  const mk = (opts) => {
    L = load(F['lab-link.js']);
    const box = el('div'), tooth = el('input'), prov = el('select');
    prov.options = [{ value: '' }, { value: 'D1' }, { value: 'D2' }]; prov.value = opts.prov || '';
    tooth.value = opts.tooth || '';
    const seq = L.mount(Object.assign({ box, toothEl: tooth, providerEl: prov, sessions: sess, orders: [] }, opts.m || {}));
    return { box, tooth, prov, seq, L };
  };
  let t = mk({ tooth: '16' });
  ok(!t.box.hidden && t.box.sel && t.box.sel.value === 'p' && t.L.value() === 'p', 'field: shown with the tooth sessions, suggestion selected, value = suggestion');
  ok(t.prov.value === 'D1', 'field: the suggestion fills an empty treating dentist');
  t = mk({ tooth: '16', prov: 'D2' });
  ok(t.prov.value === 'D2', 'field: a chosen treating dentist is never overwritten');
  t = mk({ tooth: '36' });
  ok(t.box.hidden && t.L.value() === null, 'field: no session for the tooth ⇒ hidden, value null (not linked)');
  t = mk({ tooth: '36' }); t.tooth.value = '16'; t.tooth.fire('input');
  ok(!t.box.hidden && t.L.value() === 'p', 'field: typing the tooth re-renders and suggests');
  t = mk({ tooth: '16' }); t.box.sel.value = ''; t.box.sel.fire('change');
  ok(t.L.value() === null, 'field: «بلا ربط» ⇒ null');
  t.tooth.fire('input');
  ok(t.L.value() === null, 'field: the doctor’s «بلا ربط» survives a re-render');
  t = mk({ tooth: '16', m: { locked: true } });
  ok(t.box.hidden && t.L.value() === undefined, 'field: locked ⇒ hidden and value undefined (link untouched)');
  t = mk({ tooth: '36', m: { current: 'zz' } });
  ok(t.box.hidden && t.L.value() === undefined, 'field: hidden with a stored link (session not on this tooth / not loaded) ⇒ undefined, never wiped');
  t = mk({ tooth: '26', m: { current: 'b', orderId: 'o9' } });
  ok(!t.box.hidden && t.box.sel.value === 'b' && t.L.value() === 'b' && t.box.sel.options.some(o => o.value === 'c'), 'field: edit keeps the stored link selected, listed with the tooth sessions');
  t = mk({ tooth: '16', m: { sessions: [] } });
  ok(t.box.hidden, 'field: sessions not arrived yet ⇒ hidden');
  t.L.setSessions(sess, t.seq + 1);
  ok(t.box.hidden, 'field: a stale sessions reply (old seq) does not write');
  t.L.setSessions(sess, t.seq);
  ok(!t.box.hidden && t.L.value() === 'p', 'field: the current reply renders and suggests');
  ok(/esc\(label\(x\)\)/.test(F['lab-link.js']) && /value="' \+ esc\(x\.id\)/.test(F['lab-link.js']), 'field: option text and value escaped');
  /* (٣) */
  const PC = F['pp-clinical.js'], LH = F['labs.html'], PP = F['patient-profile.html'];
  ok(/session_id: \(function \(\) \{ var v = window\.SyLabLink \? SyLabLink\.value\(\) : undefined; return \(v !== undefined\) \? v : \(pendingLabSessionId \|\| null\); \}\)\(\),/.test(PC), 'patient card: the payload reads the field, locked ⇒ the session link as before');
  ok(/labLinkMount\(null, !!pendingLabSessionId \|\| !!\(pendingLabBatchUnits && pendingLabBatchUnits\.length > 1\)\);/.test(PC), 'patient card: an order opened from a session or a batch is locked');
  ok(/labLinkMount\(lo, !!\(lo\.session_id && !lo\.tooth_num\)\);/.test(PC), 'patient card: editing a tooth-less appliance linked to its session is locked');
  ok(/var _lsk = window\.SyLabLink \? SyLabLink\.value\(\) : undefined;\n    if \(_lsk !== undefined\) payload\.session_id = _lsk;/.test(LH), 'labs page: session_id written only when the field speaks');
  ok(/var cur = \(lo && lo\.patient_id === pid\) \? \(lo\.session_id \|\| null\) : null;/.test(LH) && /locked: !!\(lo && lo\.patient_id === pid && lo\.session_id && !lo\.tooth_num\)/.test(LH), 'labs page: another patient ⇒ no carried link · tooth-less linked appliance locked');
  ok(/\.eq\('doctor_id', currentUser\.id\)\.eq\('patient_id', pid\)/.test(LH) && /SyLabLink\.setSessions\(r\.data \|\| \[\], seq\)/.test(LH), 'labs page: sessions read in the owner scope, reply bound to its window');
  ok(/onLabOrderPatientChange\(\) \{[\s\S]*?labLinkMount\(_lo, pid\);/.test(LH), 'labs page: changing the patient re-mounts the field');
  ok(PP.split('id="labLinkBox"').length === 2 && LH.split('id="labLinkBox"').length === 2, 'one field box per order modal');
  const tok = (PP.match(/lab-due\.js\?v=([0-9a-z]+)/) || [])[1];
  ok(tok && PP.indexOf('lab-link.js?v=' + tok + '"') > -1 && LH.indexOf('lab-link.js?v=' + tok + '"') > -1, 'script loaded on both pages with the fleet token');
  ok(/lab-link\\\.js\|/.test(F['scripts/cache-bust.sh']) && F['scripts/cache-bust.sh'].split('lab-link\\.js|').length === 3, 'cache-bust: lab-link.js in the fleet allow-list');
  return { pass, fail, fails };
}

const FILES = ['lab-link.js', 'pp-clinical.js', 'labs.html', 'patient-profile.html', 'scripts/cache-bust.sh'];
const F0 = {}; FILES.forEach(f => { F0[f] = R(f); });
if (!SELF) {
  const r = suite(F0);
  console.log((r.fail ? '❌' : '✅') + ' prove-lab-link: ' + r.pass + '/' + (r.pass + r.fail));
  process.exit(r.fail ? 1 : 0);
}
const rep = (f, a, b) => Object.assign({}, F0, { [f]: (() => { if (F0[f].indexOf(a) < 0) throw new Error('mutant anchor missing: ' + a.slice(0, 60)); return F0[f].replace(a, b); })() });
const MUT = [
  ['follow-ups offered', () => rep('lab-link.js', 'if (!x || !x.id || x.parent_id) return false;', 'if (!x || !x.id) return false;')],
  ['zero-price sessions offered', () => rep('lab-link.js', "return s_(x.tooth_num) === t && (Number(x.cost) || 0) > 0;", 'return s_(x.tooth_num) === t;')],
  ['oldest first', () => rep('lab-link.js', 'if (ad !== bd) return ad < bd ? 1 : -1;', 'if (ad !== bd) return ad < bd ? -1 : 1;')],
  ['linked sessions suggested', () => rep('lab-link.js', 'if (!linkedElsewhere(orders, cands[i].id, orderId)) return cands[i].id;', 'return cands[i].id;')],
  ['rejected order holds the session', () => rep('lab-link.js', " && o.status !== 'rejected';", ';')],
  ['dentist overwritten', () => rep('lab-link.js', 'if (!S.provEl || S.provEl.value || !sid) return;', 'if (!S.provEl || !sid) return;')],
  ['hidden stored link wiped', () => rep('lab-link.js', 'if (!S.sel) return S.current ? undefined : null;', 'if (!S.sel) return null;')],
  ['locked still writes', () => rep('lab-link.js', '    if (S.locked) return undefined;\n', '')],
  ['stale reply writes', () => rep('lab-link.js', 'if (seq != null && seq !== S.seq) return;', '')],
  ['unescaped option', () => rep('lab-link.js', "'>' + esc(label(x)) + '</option>'", "'>' + label(x) + '</option>'")],
  ['card ignores the field', () => rep('pp-clinical.js', 'return (v !== undefined) ? v : (pendingLabSessionId || null);', 'return pendingLabSessionId || null;')],
  ['session order not locked', () => rep('pp-clinical.js', 'labLinkMount(null, !!pendingLabSessionId || ', 'labLinkMount(null, ')],
  ['labs page always writes', () => rep('labs.html', 'if (_lsk !== undefined) payload.session_id = _lsk;', 'payload.session_id = _lsk || null;')],
  ['labs page carries another patient link', () => rep('labs.html', 'var cur = (lo && lo.patient_id === pid) ? (lo.session_id || null) : null;', 'var cur = lo ? (lo.session_id || null) : null;')]
];
let bit = 0;
for (const [name, mk] of MUT) {
  let r; try { r = suite(mk()); } catch (e) { console.log('❌ ' + e.message); continue; }
  if (r.fail > 0) bit++; else console.log('❌ طفرةٌ لم تعضّ: ' + name);
}
const base = suite(F0);
console.log(((bit === MUT.length && !base.fail) ? '✅' : '❌') + ' prove-lab-link: ' + base.pass + '/' + (base.pass + base.fail) + ' · mutants ' + bit + '/' + MUT.length);
process.exit((bit === MUT.length && !base.fail) ? 0 : 1);
