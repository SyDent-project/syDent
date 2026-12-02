/* M238 — توصيتا مراجعة ج2 (قرارُ المالك 2/12/2026 «طبق توصياتك»):
   (أ) «⭐ موصى به» لكل مجموعة (plan_rec) — يُكتب على بنود مجموعته وحدها، يُلغى بنقرةٍ ثانية، يرثه البندُ الداخل إلى المجموعة،
       ويسقط حين تُحذف بنودُ حرفه · يظهر بالبطاقة والطباعة والنسخ ونصّ المساعد.
   (ب) «🗂️ البدائل المرفوضة»: الاعتمادُ يحفظ لقطةَ ما حذفه (الحرف · المعتمد بدلَه · التوصية · السعر) — من البطاقة ومن الإنجاز
       ومن الاعتماد المعلّق، وتعذّرُ الحفظ لا يوقف الاعتماد.
   الكود الحقيقي على قاعدةٍ وهمية — نمط run9/run10. */
const X = require('./sc.js'), h = require('./h.js'), S = require('./s0.js');
const T = X.T;
const L = { 1: 'A', 2: 'B', 3: 'C' };
const row = (b, key, tn) => b.db.T.ledger_sessions.find(x => x.treatment_key === key && String(x.tooth_num) === String(tn) && x.status === 'planned');
const opt = (b, key, tn) => { const r = row(b, key, tn); if (!r) return 'غائب'; if (r.plan_option == null) return '—'; let s = L[r.plan_option]; [1, 2, 3].forEach(o => { if (o !== r.plan_option && (r.plan_also & (1 << (o - 1)))) s += '/' + L[o]; }); return s; };
async function fresh() { const b = await h.bootAsync(); S.load(b); return b; }
async function save(b, tooth, surface, key, label, status, cost) {
  b.toasts.length = 0; b.ctx._cur = 'SYP';
  await b.run(`openToothModal(${tooth}, '${surface}')`);
  b.run(`pickToothTreatment('${key}', '${label}')`);
  b.run(`pickStatus('${status || 'planned'}')`);
  b.els.toothCost.value = String(cost || 1000); b.els.toothDate.value = '2026-12-01'; b.els.toothNotes.value = '';
  await b.run('saveToothTreatment()');
}
const strip = s => String(s || '').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
const recs = (b, g) => b.db.T.ledger_sessions.filter(r => r.status === 'planned' && r.plan_group === g).map(r => r.plan_rec == null ? '-' : r.plan_rec).join(',');
const rej = b => (b.db.T.plan_rejected_items || []);
async function twoTeeth(b) {
  await save(b, 36, 'WHOLE', 'extracted', 'قلع', 'planned', 50000); await save(b, 36, 'R1R2', 'rct', 'حشوة عصب', 'planned', 300000);
  await save(b, 46, 'CROWN_FULL', 'czr', 'تاج زركون', 'planned', 400000); await save(b, 46, 'CROWN_FULL', 'crown', 'تاج', 'planned', 250000);
  return { g36: row(b, 'rct', 36).plan_group, g46: row(b, 'czr', 46).plan_group };
}
(async () => {
  // ── R: الخيارُ الموصى به ──
  { const b = await fresh(); const { g36, g46 } = await twoTeeth(b);
    T('R0: 36 قلع أ / عصب ب · 46 زركون أ / خزف ب — مجموعتان بلا توصية', opt(b, 'extracted', 36) === 'A' && opt(b, 'rct', 36) === 'B' && g36 !== g46 && b.run(`planGroupRec('${g36}')`) === null, [opt(b, 'extracted', 36), opt(b, 'rct', 36)].join(' '));
    await b.run(`setPlanRec('${g36}', 2)`);
    T('R1: التوصيةُ بـ«ب» على 36 ⇒ كلُّ بنود مجموعة 36 تحمل 2 وبنودُ 46 لا شيء', recs(b, g36) === '2,2' && recs(b, g46) === '-,-' && b.run(`planGroupRec('${g36}')`) === 2 && b.run(`planGroupRec('${g46}')`) === null, recs(b, g36) + ' | ' + recs(b, g46));
    const html = b.run('planOptionsBarHtml()'), blk36 = html.slice(html.indexOf(`data-plan-group="${g36}"`), html.indexOf(`data-plan-group="${g46}"`));
    T('R1: بطاقةُ «ب» بمجموعة 36 وحدها مميّزة «⭐ موصى به» والبقيةُ «☆ توصية»', (html.match(/data-plan-rec="1"/g) || []).length === 1 && /data-plan-opt="2" data-plan-rec="1"/.test(blk36) && (html.match(/⭐ موصى به/g) || []).length === 1 && (html.match(/☆ توصية/g) || []).length === 3, strip(html).slice(0, 400));
    T('R1: زرُّ التوصية يحمل مجموعتَه وحرفَه', html.indexOf(`setPlanRec('${g36}', 2)`) !== -1 && html.indexOf(`setPlanRec('${g46}', 1)`) !== -1, '');
    const doc = strip(b.run('buildPlanHtml()'));
    T('R2: المستندُ المطبوع يذكر «⭐ موصى به» بجانب «الخيار ب» بقسم 36 وحده', (doc.match(/⭐ موصى به/g) || []).length === 1 && doc.indexOf('الخيار ب ⭐ موصى به') > doc.indexOf('السن 36 — يُختار واحد') && doc.indexOf('الخيار ب ⭐ موصى به') < doc.indexOf('السن 46 — يُختار واحد'), doc.slice(0, 500));
    b.ctx.navigator = { clipboard: { writeText: async t => { b.ctx.__copied = t; } } };
    await b.run('copyTreatmentPlan()'); const cp = b.ctx.__copied || '';
    T('R2: النصُّ المنسوخ «الخيار ب ⭐ موصى به» مرةً واحدة', (cp.match(/الخيار ب ⭐ موصى به/g) || []).length === 1 && (cp.match(/⭐/g) || []).length === 1, cp.slice(0, 400));
    { const acorn = require('../../node_modules/acorn'), src = require('fs').readFileSync(require('path').join(__dirname, '../../pp-extras.js'), 'utf8');
      acorn.parse(src, { ecmaVersion: 'latest' }).body.filter(n => n.type === 'FunctionDeclaration' && /^(_ai|_planBagAddTo|_toothNameAr)/.test(n.id.name))
        .forEach(fn => b.run(src.slice(fn.start, fn.end), 'pp-extras.js:' + fn.id.name)); }
    const cmp = b.run("_aiPlanPayload('cmp', true).plan");
    T('R2: نصُّ المقارنة للمساعد «الخيار ب (يوصي به الطبيب)» مرةً واحدة', (String(cmp).match(/\(يوصي به الطبيب\)/g) || []).length === 1 && /الخيار ب \(يوصي به الطبيب\):/.test(cmp), String(cmp).slice(0, 400));
    // بندٌ جديد يدخل مجموعة 36 يرث توصيتَها
    await save(b, 36, 'WHOLE', 'implant', 'زراعة', 'planned', 900000);
    const imp = row(b, 'implant', 36);
    T('R3: الزرعةُ الداخلة إلى مجموعة 36 ترث التوصية (2)', imp && imp.plan_group === g36 && imp.plan_rec === 2, JSON.stringify(imp && [imp.plan_option, imp.plan_group === g36, imp.plan_rec]));
    await b.run(`setPlanRec('${g36}', 2)`);
    T('R4: نقرةٌ ثانية على الموصى به ⇒ تُلغى عن كل بنود المجموعة', recs(b, g36).split(',').every(x => x === '-') && b.run(`planGroupRec('${g36}')`) === null && !/data-plan-rec/.test(b.run('planOptionsBarHtml()')), recs(b, g36));
    await b.run(`setPlanRec('${g46}', 9)`); await b.run(`setPlanRec('${g46}', 3)`);
    T('R4: حرفٌ ليس بالمجموعة (ج على 46) أو خارج 1..3 ⇒ لا كتابة', recs(b, g46) === '-,-', recs(b, g46));
    X.invariants(b, 'R'); }
  { const b = await fresh();
    await save(b, 26, 'WHOLE', 'extracted', 'قلع'); await save(b, 26, 'CROWN_FULL', 'czr', 'تاج زركون'); await save(b, 26, 'CROWN_FULL', 'crown', 'تاج');
    const g = row(b, 'crown', 26).plan_group, lc = row(b, 'crown', 26).plan_option;
    await b.run(`setPlanRec('${g}', ${lc})`);
    T('R5: ثلاثةُ بدائل على 26 والتوصيةُ على الخزف', b.run(`planGroupRec('${g}')`) === lc && b.run(`planGroupLetters('${g}').length`) === 3, String(b.run(`planGroupRec('${g}')`)));
    b.ctx._answers = [true, true, true]; await b.run(`delSession('${row(b, 'crown', 26).id}', { skipConfirm: true })`);
    T('R5: حذفُ بنود الحرف الموصى به (والبديلان الآخران باقيان) ⇒ لا توصيةَ معروضة رغم بقاء القيمة على صفوفهما',
      b.run(`planGroupLetters('${g}').length`) === 2 && b.db.T.ledger_sessions.some(r => r.status === 'planned' && r.plan_group === g && r.plan_rec === lc) && b.run(`planGroupRec('${g}')`) === null && !/data-plan-rec/.test(b.run('planOptionsBarHtml()')),
      String(b.run(`planGroupRec('${g}')`)) + ' ' + b.run(`planGroupLetters('${g}').join()`)); }

  // ── J: سجلُّ البدائل المرفوضة ──
  { const b = await fresh(); const { g36, g46 } = await twoTeeth(b);
    await b.run(`setPlanRec('${g36}', 2)`);
    const ex = row(b, 'extracted', 36);
    b.ctx._answers = [true, true, true];
    await b.run(`adoptPlanOption(1, { skipConfirm: true, quiet: true, group: '${g36}' })`);
    const R = rej(b);
    T('J1: اعتمادُ «أ» على 36 (والموصى به ب) ⇒ لقطةُ العصب المرفوض', R.length === 1 && R[0].treatment_key === 'rct' && String(R[0].tooth_num) === '36' && R[0].letters === 2 && R[0].adopted === 1 && R[0].recommended === 2
      && R[0].plan_group === g36 && R[0].group_label === 'السن 36' && Number(R[0].cost) === 300000 && R[0].currency === 'SYP' && R[0].patient_id === 'P1' && R[0].doctor_id === b.ctx.currentUser.id, JSON.stringify(R));
    const exNow = b.db.T.ledger_sessions.find(r => r.id === ex.id);
    T('J1: القلعُ المعتمد ثابتٌ بلا حرفٍ ولا توصية · 46 لم يُمسّ ولم يُسجَّل', exNow.plan_option == null && exNow.plan_rec == null && opt(b, 'czr', 46) === 'A' && opt(b, 'crown', 46) === 'B' && rej(b).every(r => r.plan_group === g36), JSON.stringify([exNow.plan_option, exNow.plan_rec]));
    b.run('renderSessions()');
    const rh = strip(b.run('planRejectedHtml()'));
    T('J2: القائمةُ «🗂️ البدائل المرفوضة (1)» · السن 36 · اعتُمد أ · الموصى به كان ب · ✕ الخيار ب حشوة عصب (36) 300,000', /🗂️ البدائل المرفوضة \(1\)/.test(rh) && /السن 36 — اعتُمد الخيار أ · ⭐ الموصى به كان ب/.test(rh) && /✕ الخيار ب حشوة عصب \(36\) 300,000 ل\.س/.test(rh), rh);
    T('J2: القائمةُ تحت جدول الجلسات', (b.els.sessionsContent && /data-plan-rejected="1"/.test(b.els.sessionsContent.innerHTML || '')) || /data-plan-rejected/.test(b.run('planRejectedHtml()')), '');
    // إنجازُ خيارٍ من البطاقة يسجّل كذلك
    b.ctx._answers = [true, true, true, true];
    await b.run(`completeSessionFromProfile('${row(b, 'crown', 46).id}')`);
    const R2 = rej(b).filter(r => r.plan_group === g46);
    T('J3: إنجازُ الخزف (ب) على 46 ⇒ لقطةُ الزركون المرفوض (أ) · بلا توصية', R2.length === 1 && R2[0].treatment_key === 'czr' && R2[0].letters === 1 && R2[0].adopted === 2 && R2[0].recommended == null && Number(R2[0].cost) === 400000, JSON.stringify(R2));
    T('J3: القائمةُ بالذاكرة الأحدث أولاً (2)', b.run('planRejected.length') === 2 && b.run('planRejected[0].plan_group') === g46, String(b.run('planRejected.length')));
    X.invariants(b, 'J'); }

  // ── K: القلعُ المشترك + الاعتمادُ المعلّق ──
  { const b = await fresh();
    await save(b, 42, 'WHOLE', 'extracted', 'قلع'); await save(b, 42, 'WHOLE', 'implant', 'زراعة', 'planned', 900000);
    await save(b, 42, 'WHOLE', 'bridge', 'جسر', 'planned', 600000); await save(b, 42, 'R1', 'rct', 'حشوة عصب', 'planned', 300000);
    const ex = row(b, 'extracted', 42);
    [b.db.T.ledger_sessions.find(r => r.id === ex.id), b.ctx.sessions.find(r => r.id === ex.id)].forEach(r => { r.status = 'completed'; });
    const blk = b.run('planOptionsBarHtml()');
    const call = (blk.match(/onclick="(adoptPlanOption\([^"]*letters[^"]*)"/) || [])[1];
    b.ctx._answers = [true, true, true];
    await b.run(call.replace(/ \}\)$/, ', skipConfirm: true, quiet: true })'));
    const R = rej(b);
    T('K1: الاعتمادُ المعلّق «أ أو ب» ⇒ لقطةُ العصب (ج) وحده · المعتمدُ أ+ب', R.length === 1 && R[0].treatment_key === 'rct' && R[0].letters === 4 && R[0].adopted === 3, JSON.stringify(R));
    T('K1: النصّ «اعتُمد الخيار أ أو ب» و«✕ الخيار ج»', /اعتُمد الخيار أ أو ب/.test(strip(b.run('planRejectedHtml()'))) && /✕ الخيار ج/.test(strip(b.run('planRejectedHtml()'))), strip(b.run('planRejectedHtml()')));
    X.invariants(b, 'K'); }

  // ── F: تعذّرُ حفظ السجل لا يوقف الاعتماد ──
  { const b = await fresh(); const { g36 } = await twoTeeth(b);
    b.db.T.plan_rejected_items = { push() { throw new Error('boom'); }, filter() { return []; }, concat(x) { return x; }, map() { return []; } };
    b.ctx._answers = [true, true, true];
    await b.run(`adoptPlanOption(1, { skipConfirm: true, quiet: true, group: '${g36}' })`);
    T('F1: الكتابةُ فشلت ⇒ الاعتمادُ تمّ (العصبُ حُذف والقلعُ ثابت) والقائمةُ فارغة', opt(b, 'rct', 36) === 'غائب' && opt(b, 'extracted', 36) === '—' && b.run('planRejected.length') === 0 && b.run('planRejectedHtml()') === '', [opt(b, 'rct', 36), opt(b, 'extracted', 36)].join(' '));
    T('F1: … مع تنبيهٍ بالـconsole', b.ctx._warns.some(w => /planRecordRejected/.test(w)), b.ctx._warns.slice(-3).join(' | ')); }

  // ── N: لا بدائل ⇒ لا شيء جديد (الخطةُ البسيطة كما كانت) ──
  { const b = await fresh();
    await save(b, 16, 'O', 'composite', 'حشوة');
    T('N1: بلا بدائل ⇒ لا شريط ولا قائمةَ مرفوضات', b.run('planOptionsBarHtml()') === '' && b.run('planRejectedHtml()') === '' && !/موصى به/.test(b.run('buildPlanHtml()')), ''); }

  console.log(`\n${X.OK} نجح · ${X.BAD} فشل`);
  process.exitCode = X.BAD ? 1 : 0;
})().catch(e => { console.log('FATAL ' + (e && e.stack || e)); console.log(`\n${X.OK} نجح · ${X.BAD + 1} فشل`); process.exitCode = 1; });
