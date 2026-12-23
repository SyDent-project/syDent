#!/usr/bin/env node
/* 23/12/2026 — «أمحي الجلسة وتضل مرسومة» (بلاغُ المالك): حذفُ الجلسة من تبويب الجلسات والرسمُ على المخطط، على الكود الحيّ وقاعدةٍ بالذاكرة.
   (١) جسرٌ/حافظُ مسافة/جهازٌ منجز ⇒ سؤالٌ صريح: «أزِل الرسم» يزيله · «أبقِه» لا يمسّه · skipConfirm بلا سؤال. (٢) حافظٌ مخطّط يُزال مع جلسته.
   (٣) أشعةٌ باقية على السن لا تُبقي رسمَ ما حُذف. (٤) حذفُ جلسةٍ لا رسمَ لها لا يمحو رسمَ علاجٍ آخر. (٥) النصوصُ تُترجَم كاملةً.
   --self-test: كلُّ طفرةٍ يجب أن تعضّ. */
'use strict';
const fs = require('fs'), path = require('path'), vm = require('vm');
const R = path.join(__dirname, '..') + '/', h = require('./prove-plan-options/h.js');
const LIVE = {}; ['pp-dental.js', 'pp-denture.js', 'patient-profile.html', 'i18n-en.js', 'theme.js'].forEach(f => { LIVE[f] = fs.readFileSync(R + f, 'utf8'); });
const S = (id, k, type, tn, sf, st, o) => Object.assign({ id, doctor_id: 'D1', patient_id: 'P1', type, treatment_key: k, cost: 1, date: '2026-12-20', tooth_num: tn, surface: sf, status: st, currency: 'SYP', created_at: '2026-12-20' }, o);
const W = (tn, sf, k, st, u, dx) => ({ doctor_id: 'D1', patient_id: 'P1', tooth_num: String(tn), surface: sf, treatment_key: k, status: st, unit_id: u || null, dx_key: dx || null });
const TX = [['xray', 'أشعة', 'whole', 'diagnostic'], ['pulpo', 'بتر لب', 'whole', 'pediatric'], ['pedo-spacer', 'حافظ مسافة', 'space_maintainer', 'pediatric'], ['dfull', 'جهاز كامل', 'denture_full', 'prosthodontics']];
async function boot(F, ss, rr) {
  const b = h.boot();
  if (F['pp-dental.js'] !== LIVE['pp-dental.js']) b.run(F['pp-dental.js'], 'mutant:pp-dental.js');
  b.run(F['pp-denture.js'], 'pp-denture.js');
  const PH = F['patient-profile.html'], a = PH.indexOf('async function _delSession_inner('), z = PH.indexOf('\n}\n', a) + 3;
  b.run(PH.slice(a, z) + '; delSession = _delSession_inner;');
  b.db.T.treatments.push(...TX.map((t, i) => ({ id: 'Z' + i, treatment_key: t[0], name: t[1], label: t[1], target_part: t[2], category: t[3], fill: '#111111', stroke: '#222222', is_active: true, builtin: true, price: 0, sort_order: 50 + i, post_extraction: false })));
  await b.ctx.__bootCatalog();
  b.db.T.ledger_sessions = ss.map(x => ({ ...x })); b.db.T.teeth_status = rr.map(x => ({ ...x }));
  b.ctx.sessions = ss.map(x => ({ ...x })); b.ctx.teethMap = h.mapFromDB({ T: { teeth_status: rr.filter(r => r.surface !== 'DENTURE') } });
  b.ctx.__rows = rr; b.run("window.teethDx = {}; __rows.forEach(function(r){ if (r.surface === 'DENTURE') window.SyDenture.take(r); if (r.dx_key) dxSet(r.tooth_num, r.surface, r.dx_key); });");
  return b;
}
const drawn = b => b.db.T.teeth_status.map(r => r.tooth_num + '/' + r.surface + '=' + r.treatment_key + ':' + r.status).sort().join(' ');
const mem = b => b.run("Object.keys(teethMap).map(function(n){ return Object.keys(teethMap[n]).filter(function(k){ return k.charAt(0) !== '_' && teethMap[n][k]; }).map(function(k){ return n + '/' + k + '=' + teethMap[n][k] + ':' + ((teethMap[n].__status || {})[k] || 'completed'); }).join(' '); }).filter(Boolean).join(' ')").split(' ').filter(Boolean).sort().join(' ');
const bridge = (st, dx) => [W(35, 'WHOLE', 'bridge', st, 'U', dx), W(36, 'WHOLE', 'extracted', 'completed'), W(36, 'PONTIC', 'bridge', st, 'U'), W(37, 'WHOLE', 'bridge', st, 'U')];
const BR = (st, id) => S(id || 'x', 'bridge', 'جسر', '37,36,35', 'WHOLE', st), SP = (st, id, tn) => S(id || 'x', 'pedo-spacer', 'حافظ مسافة', tn || '74,75', 'SPACER', st);
const EX = '36/WHOLE=extracted:completed', FULLBR = st => `35/WHOLE=bridge:${st} 36/PONTIC=bridge:${st} ${EX} 37/WHOLE=bridge:${st}`;
const DS = st => S('x', 'dfull', 'جهاز كامل', null, null, st, { arch: 'L', unit_teeth: '36,37' }), DR = st => [W(36, 'WHOLE', 'extracted', 'completed'), W(37, 'WHOLE', 'extracted', 'completed'), W(36, 'DENTURE', 'dfull', st, 'x'), W(37, 'DENTURE', 'dfull', st, 'x')];
const X2 = '36/WHOLE=extracted:completed 37/WHOLE=extracted:completed';
/* [اسم، جلسات، صفوف، خيارات{keep,skip,fail}، الرسمُ المتوقّع، عددُ النوافذ، نهايةُ التوست] */
const CASES = [
  ['جسر منجز · أزِل', [BR('completed')], bridge('completed'), {}, EX, 2, 'ورسمها'],
  ['جسر منجز · أبقِه', [BR('completed')], bridge('completed'), { keep: 1 }, FULLBR('completed'), 2, 'باقٍ على المخطط'],
  ['جسر منجز · skipConfirm', [BR('completed')], bridge('completed'), { skip: 1 }, FULLBR('completed'), 0, 'تم حذف الجلسة'],
  ['جسر منجز · فشلُ القاعدة يُقال', [BR('completed')], bridge('completed'), { fail: 1 }, FULLBR('completed'), 2, 'أزله من نافذة السن'],
  ['جسر منجز · حالةُ الدعامة تعود', [BR('completed')], bridge('completed', 'O:cond-caries'), {}, '35/O=cond-caries:condition ' + EX, 2, 'ورسمها'],
  ['جسر منجز · جلستُه مكرّرة ⇒ الرسمُ للباقية', [BR('completed'), BR('completed', 'y')], bridge('completed'), {}, FULLBR('completed'), 1, 'تم حذف الجلسة'],
  ['جسر «موجود مسبقاً» لا يُسأل عنه', [BR('completed')], bridge('existing_other'), {}, FULLBR('existing_other'), 1, 'تم حذف الجلسة'],
  ['جسر مخطّط كما كان', [BR('planned')], bridge('planned'), {}, EX, 1, 'تم حذف الجلسة'],
  ['حافظ منجز · أزِل', [SP('completed')], [W(74, 'SPACER', 'pedo-spacer', 'completed'), W(75, 'SPACER', 'pedo-spacer', 'completed')], {}, '', 2, 'ورسمها'],
  ['حافظ منجز · أبقِه', [SP('completed')], [W(74, 'SPACER', 'pedo-spacer', 'completed'), W(75, 'SPACER', 'pedo-spacer', 'completed')], { keep: 1 }, '74/SPACER=pedo-spacer:completed 75/SPACER=pedo-spacer:completed', 2, 'باقٍ على المخطط'],
  ['حافظ مخطّط يُزال وحده', [SP('planned')], [W(74, 'SPACER', 'pedo-spacer', 'planned'), W(75, 'SPACER', 'pedo-spacer', 'planned'), W(75, 'WHOLE', 'extracted', 'completed')], {}, '75/WHOLE=extracted:completed', 1, 'تم حذف الجلسة'],
  ['حافظ مخطّط باعتماد خيار', [SP('planned')], [W(74, 'SPACER', 'pedo-spacer', 'planned'), W(75, 'SPACER', 'pedo-spacer', 'planned')], { skip: 1 }, '', 0, 'تم حذف الجلسة'],
  ['حافظان متجاوران ⇒ سنُّ الآخر يبقى', [SP('planned'), SP('planned', 'y', '75,36')], [W(74, 'SPACER', 'pedo-spacer', 'planned'), W(75, 'SPACER', 'pedo-spacer', 'planned'), W(36, 'SPACER', 'pedo-spacer', 'planned')], {}, '36/SPACER=pedo-spacer:planned 75/SPACER=pedo-spacer:planned', 1, 'تم حذف الجلسة'],
  ['جهاز منجز · أزِل', [DS('completed')], DR('completed'), {}, X2, 2, 'ورسمها'],
  ['جهاز منجز · أبقِه', [DS('completed')], DR('completed'), { keep: 1 }, '36/DENTURE=dfull:completed 36/WHOLE=extracted:completed 37/DENTURE=dfull:completed 37/WHOLE=extracted:completed', 2, 'باقٍ على المخطط'],
  ['جهاز مخطّط كما كان', [DS('planned')], DR('planned'), {}, X2, 1, 'تم حذف الجلسة'],
  ['بتر لب وبقيت أشعة', [S('x', 'pulpo', 'بتر لب', '64', 'WHOLE', 'completed'), S('y', 'xray', 'أشعة', '64', 'WHOLE', 'completed')], [W(64, 'WHOLE', 'pulpo', 'completed')], {}, '', 1, 'تم حذف الجلسة'],
  ['أشعة تُحذف وبتر اللب يبقى', [S('x', 'xray', 'أشعة', '64', 'WHOLE', 'completed'), S('y', 'pulpo', 'بتر لب', '64', 'WHOLE', 'completed')], [W(64, 'WHOLE', 'pulpo', 'completed')], {}, '64/WHOLE=pulpo:completed', 1, 'تم حذف الجلسة'],
  ['أشعة على دعامة جسر', [S('x', 'xray', 'أشعة', '35', 'WHOLE', 'completed'), BR('completed', 'b')], bridge('completed'), {}, FULLBR('completed'), 1, 'تم حذف الجلسة'],
  ['أشعة على قلعٍ موجود', [S('x', 'xray', 'أشعة', '36', 'WHOLE', 'completed')], [W(36, 'WHOLE', 'extracted', 'existing_other')], {}, '36/WHOLE=extracted:existing_other', 1, 'تم حذف الجلسة'],
  ['حشوة تُحذف', [S('x', 'comp', 'حشوة كومبوزت', '36', 'O', 'completed')], [W(36, 'O', 'comp', 'completed')], {}, '', 1, 'تم حذف الجلسة'],
  ['حشوة وبقيت أخرى على السطح', [S('x', 'comp', 'حشوة كومبوزت', '36', 'O', 'completed'), S('y', 'comp', 'حشوة كومبوزت', '36', 'O', 'completed')], [W(36, 'O', 'comp', 'completed')], {}, '36/O=comp:completed', 1, 'تم حذف الجلسة'],
  ['علاجٌ حُذف من القائمة ⇒ رسمُه يُمحى', [S('x', 'gone', 'علاج قديم', '36', 'O', 'completed')], [W(36, 'O', 'gone', 'completed')], {}, '', 1, 'تم حذف الجلسة'],
  /* مراجعة 23/12/2026: حالاتٌ طرفية كان الرسمُ يعلق فيها بصمت */
  ['جسر منجز ودعامتُه قُلعت بعده', [BR('completed'), S('e', 'extracted', 'قلع', '35', 'WHOLE', 'completed')], [W(35, 'WHOLE', 'extracted', 'completed')].concat(bridge('completed').slice(1)), {}, '35/WHOLE=extracted:completed ' + EX, 2, 'ورسمها'],
  ['جسر مخطّط ودعامتُه قُلعت بعده', [BR('planned'), S('e', 'extracted', 'قلع', '35', 'WHOLE', 'completed')], [W(35, 'WHOLE', 'extracted', 'completed')].concat(bridge('planned').slice(1)), {}, '35/WHOLE=extracted:completed ' + EX, 1, 'تم حذف الجلسة'],
  ['حُفظ أضيق ⇒ حذفُ جلسة الأوسع لا يمسّ الجديد', [S('x', 'bridge', 'جسر', '34,35,36,37', 'WHOLE', 'completed'), BR('completed', 'n')], bridge('completed'), {}, FULLBR('completed'), 1, 'تم حذف الجلسة'],
  ['دعامةٌ مشتركة مع جسرٍ مجاور تبقى له', [BR('completed'), S('n', 'bridge', 'جسر', '37,38,39', 'WHOLE', 'completed')], bridge('completed').slice(0, 3).concat([W(37, 'WHOLE', 'bridge', 'completed', 'V'), W(38, 'PONTIC', 'bridge', 'completed', 'V'), W(38, 'WHOLE', 'extracted', 'completed')]), {}, EX + ' 37/WHOLE=bridge:completed 38/PONTIC=bridge:completed 38/WHOLE=extracted:completed', 2, 'ورسمها'],
  ['جسر منجز وبقي بديلُه المخطّط ⇒ الرسمُ له', [BR('completed'), S('p', 'c_zr', 'جسر (زركون)', '35,36,37', 'WHOLE', 'planned')], bridge('completed'), {}, FULLBR('planned').replace(/=bridge/g, '=c_zr'), 1, 'تم حذف الجلسة'],
  ['حافظ منجز وبقي المخطّط ⇒ الرسمُ مخطّط', [SP('completed'), SP('planned', 'y')], [W(74, 'SPACER', 'pedo-spacer', 'completed'), W(75, 'SPACER', 'pedo-spacer', 'completed')], {}, '74/SPACER=pedo-spacer:planned 75/SPACER=pedo-spacer:planned', 1, 'تم حذف الجلسة'],
  ['جسر منجز وزرعةٌ بديلة مخطّطة ⇒ الزرعةُ تُرسم', [BR('completed'), S('i', 'implant', 'زراعة', '36', 'WHOLE', 'planned')], bridge('completed'), {}, '36/WHOLE=implant:planned', 2, 'ورسمها'],
  ['جسر قديم بلا معرّف وحدة', [BR('completed')], bridge('completed').map(r => Object.assign(r, { unit_id: null })), {}, EX, 2, 'ورسمها'],
  ['جسران قديمان بدعامةٍ مشتركة بلا معرّف ⇒ لا مساس', [BR('completed'), S('n', 'bridge', 'جسر', '37,38,39', 'WHOLE', 'completed')], bridge('completed').map(r => Object.assign(r, { unit_id: null })), {}, FULLBR('completed'), 1, 'تم حذف الجلسة'],
  ['العرضُ التاريخي ⇒ الحذفُ مرفوض', [S('x', 'comp', 'حشوة كومبوزت', '36', 'O', 'completed')], [W(36, 'O', 'comp', 'completed')], { hist: 1 }, '36/O=comp:completed', 0, 'أنهِ العرض للتعديل'],
  ['قلع بمفتاحٍ مخصّص', [S('x', 'extracted', 'قلع', '36', 'WHOLE', 'completed')], [W(36, 'WHOLE', 'extracted', 'completed')], {}, '', 1, 'تم حذف الجلسة']
];
function translator(F) {
  const store = { 'sydent.lang': 'en' }, el = () => ({ getAttribute: () => null, setAttribute() {}, closest: () => null, nodeName: 'DIV' });
  const c = { console, setTimeout: () => 0, localStorage: { getItem: k => store[k] || null, setItem() {} }, location: { search: '', pathname: '/patient-profile.html', reload() {} },
    document: { readyState: 'complete', title: '', documentElement: { classList: { add() {} } }, body: el(), write() {}, querySelector: () => null, getElementById: () => null, addEventListener() {}, createTreeWalker: () => ({ nextNode: () => null }), createElement: () => Object.assign(el(), { addEventListener() {} }) }, MutationObserver: function () { this.observe = () => {}; } };
  c.window = c; c.addEventListener = () => {}; vm.createContext(c);
  const t = F['theme.js'], a = t.indexOf('/* ── SyI18n'); vm.runInContext(F['i18n-en.js'], c); vm.runInContext(t.slice(a, t.indexOf('})();', a) + 5), c);
  return s => c.SyI18n.t(s);
}
async function suite(over) {
  const F = Object.assign({}, LIVE, over), bad = [], tr = translator(F), AR = /[\u0600-\u06FF]/;
  for (const [name, ss, rr, o, want, dlg, toast] of CASES) {
    try {
      const b = await boot(F, ss, rr); b.ctx._answers = o.keep ? [true, false] : [true, true];
      if (o.fail) { const f0 = b.ctx.sb.from; b.ctx.sb.from = t => { const q = f0(t); if (t !== 'teeth_status') return q; const d = q.delete; q.delete = () => { d(); q.then = r => r({ data: null, error: { message: 'x' } }); return q; }; return q; }; }
      if (o.hist) b.ctx.__historyMode = true;
      await b.run(`delSession('x'${o.skip ? ', { skipConfirm: true }' : ''})`);
      if (drawn(b) !== want) bad.push(`${name}: الرسم «${drawn(b)}» ≠ «${want}»`);
      const m = drawn(b).split(' ').filter(x => x && !x.includes('/DENTURE=')).join(' '); if (mem(b) !== m) bad.push(`${name}: الذاكرة «${mem(b)}» ≠ القاعدة «${m}»`);
      if (b.dialogs.length !== dlg) bad.push(`${name}: ${b.dialogs.length} نافذة ≠ ${dlg}`);
      const last = b.toasts[b.toasts.length - 1] || ''; if (!last.endsWith(toast)) bad.push(`${name}: التوست «${last}»`);
      if (b.db.T.ledger_sessions.some(s => s.id === 'x') !== !!o.hist) bad.push(name + ': الجلسةُ لم تُحذف');
      const txt = [last]; if (b.dialogs[1]) { const d = b.dialogs[1]; txt.push(d.title, d.confirmText, d.cancelText, ...d.message.split('\n').filter(Boolean)); }
      txt.forEach(s => { const e = tr(s).replace(/«[^»]*»/g, ''); if (AR.test(e)) bad.push(`${name}: بلا ترجمة «${s}»`); });
    } catch (e) { bad.push(name + ': THROW ' + e.message); }
  }
  return bad;
}
(async () => {
  const bad = await suite({});
  if (bad.length) { bad.forEach(x => console.log('  ✗ ' + x)); console.log('⛔ prove-delete-drawing: ' + bad.length + ' خلل'); process.exit(1); }
  if (!process.argv.includes('--self-test')) { console.log(`✅ prove-delete-drawing: ${CASES.length} حالة`); return; }
  const D = 'pp-dental.js', P = 'patient-profile.html', N = 'pp-denture.js', I = 'i18n-en.js', MUT = [
    ['لا سؤالَ عن المنجز', P, "_drw = _drw || await askRemoveDrawingOfDeletedSession(sess);", ";"],
    ['السؤالُ رغم skipConfirm', P, "if (!(opts && opts.skipConfirm === true) && !(await unit", "if (!(await unit"],
    ['الحافظُ المخطّط يبقى', P, "if (_spGo.length && await", "if (false && await"],
    ['الأشعةُ تُبقي الرسم', P, " && !txNoChart(getTreatment(sessionTreatmentKey(s)));", ";"],
    ['حذفُ الأشعة يمحو غيرَها', P, "!stillUsed && rowIsAnotherTreatment(", "false && rowIsAnotherTreatment("],
    ['«أبقِه» يُزيل', D, "danger: true })) return 'kept';\n  var ok", "danger: true })) { }\n  var ok"],
    ['الفشلُ يُقال نجاحاً', D, "return ok ? 'removed' : 'failed';", "return 'removed';"],
    ['حالةُ الدعامة تضيع', D, "if (dxOf(tk2, s3).length) back.push", "if (false) back.push"],
    ['حالةُ الرسم لا تُطابَق', D, "|| 'completed') !== want) { bad[u] = 1; continue; }", "|| 'completed') === 'referred') { bad[u] = 1; continue; }"],
    ['الجلسةُ المكرّرة تفقد رسمَها', D, "if (others.some(function(x){ return _sameToothSet(x.tooth_num, teeth); })) return null;", ";"],
    ['سنُّ حافظٍ آخر يُمحى', D, "return x && x.id !== sess.id && isSpacerKey(", "return false && isSpacerKey("],
    ['علاجٌ محذوف من القائمة يعلق', D, "if (!t || !rowKey || rowKey === k || rowKey === sess.treatment_key) return false;", "if (!rowKey) return false; if (!t) return true; if (rowKey === k) return false;"],
    ['الجهازُ المنجز بلا سؤال', N, "drawnOfSession: dentDrawnOfSession,", ""],
    ['الوحدةُ الناقصة تعلق', D, "return teeth.every(function(t){ return gt.indexOf(t) >= 0; }) || !others", "return teeth.every(function(t){ return gt.indexOf(t) >= 0; }) && !others"],
    ['جسرٌ أضيق يُمحى بجلسة الأوسع', D, "|| !others.some(function(x){ return gt.every(", "|| !others.some(function(x){ return false && gt.every("],
    ['القديمُ بلا معرّف يعلق', D, "if (!u) return want === 'completed' && teeth", "if (!u) return false && teeth"],
    ['القديمُ يأخذ دعامةَ جاره', D, "      && !others.some(function(x){ return gt.some(", "      && !others.some(function(x){ return false && gt.some("],
    ['البديلُ المخطّط لا يأخذ الرسم', P, "!(await unitDrawingFollowPlanned(sess))", "true"],
    ['الزرعةُ البديلة لا تُرسم', D, "if (imps.length) await _altChartToImplants({ unitId: null }, imps);", ";"],
    ['الحذفُ بالعرض التاريخي', P, "if (window.__historyMode && !(opts && opts.skipConfirm === true)) { showToast('🕰️ عرض تاريخي للقراءة فقط — أنهِ العرض للتعديل'); return; }\n  // find session to check", "// find session to check"],
    ['التوستُ بلا ترجمة', I, "'🗑️ تم حذف الجلسة ورسمها':", "'x':"]
  ];
  const alive = [];
  for (const [n, f, a, z] of MUT) { if (LIVE[f].split(a).length !== 2) { alive.push(n + ' (المرساة)'); continue; } if (!(await suite({ [f]: LIVE[f].replace(a, () => z) })).length) alive.push(n); }
  if (alive.length) { console.log('⛔ طفراتٌ لم تعضّ: ' + alive.join(' · ')); process.exit(1); }
  console.log(`✅ prove-delete-drawing: ${CASES.length} حالة · ${MUT.length}/${MUT.length} طفرة تعضّ`);
})();
