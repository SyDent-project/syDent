/* ج1 (M237) — مجموعاتُ البدائل: كلُّ مشكلةٍ (سن · وحدة جسر · جهاز) بدائلُها واعتمادُها لحالها (قرارُ المالك 1/12/2026 «ابدا»).
   الاعتمادُ والإنجازُ والحذفُ والاعتمادُ المعلّق داخل مجموعة البند وحدها · القلعُ المشترك بين بديلين (plan_also) ·
   الوسمُ اليدوي بلا مجموعةٍ قائمة = خطةُ المريض الكاملة كما كان · البياناتُ القديمة بلا مجموعة تعمل كما كانت.
   الكود الحقيقي (pp-core/pp-dental/pp-plan + دوالّ patient-profile.html) على قاعدةٍ وهمية — نمط run6/run8. */
const X = require('./sc.js'), h = require('./h.js'), S = require('./s0.js');
const T = X.T;
const L = { 1: 'A', 2: 'B', 3: 'C' };
const row = (b, key, tn) => b.db.T.ledger_sessions.find(x => x.treatment_key === key && String(x.tooth_num) === String(tn) && x.status === 'planned');
const opt = (b, key, tn) => { const r = row(b, key, tn); if (!r) return 'غائب'; if (r.plan_option == null) return '—'; let s = L[r.plan_option]; [1, 2, 3].forEach(o => { if (o !== r.plan_option && (r.plan_also & (1 << (o - 1)))) s += '/' + L[o]; }); return s; };
const grp = (b, key, tn) => { const r = row(b, key, tn); return r ? (r.plan_group || null) : undefined; };
async function fresh(extra) { const b = await h.bootAsync(); if (extra) extra(b); S.load(b); return b; }
async function save(b, tooth, surface, key, label, status, cost) {
  b.toasts.length = 0; b.ctx._cur = 'SYP';
  await b.run(`openToothModal(${tooth}, '${surface}')`);
  b.run(`pickToothTreatment('${key}', '${label}')`);
  b.run(`pickStatus('${status || 'planned'}')`);
  b.els.toothCost.value = String(cost || 1000); b.els.toothDate.value = '2026-12-01'; b.els.toothNotes.value = '';
  await b.run('saveToothTreatment()');
  return b.toasts.slice();
}
const sessRow = (id, tn, sf, key, type, extra) => Object.assign({ id, doctor_id:'D1', patient_id:'P1', type, treatment_key:key, cost:1000, tooth_num:String(tn), surface:sf, status:'planned',
  description:'', notes:'', provider_id:null, appointment_id:null, quadrant:null, arch:null, phase:null, currency:'SYP', plan_option:null, units:null, date:'2026-11-20', created_at:'2026-11-20T10:00:00Z' }, extra || {});
(async () => {
  // ── A: سنّان مستقلّان — 36 (قلع أ / عصب ب) · 46 (زركون أ / خزف ب) ⇒ مجموعتان، واعتمادُ إحداهما لا يمسّ الأخرى ──
  { const b = await fresh();
    await save(b, 36, 'WHOLE', 'extracted', 'قلع'); await save(b, 36, 'R1R2', 'rct', 'حشوة عصب');
    await save(b, 46, 'CROWN_FULL', 'czr', 'تاج زركون'); await save(b, 46, 'CROWN_FULL', 'crown', 'تاج');
    T('A0: 36 قلع أ / عصب ب · 46 زركون أ / خزف ب', opt(b, 'extracted', 36) === 'A' && opt(b, 'rct', 36) === 'B' && opt(b, 'czr', 46) === 'A' && opt(b, 'crown', 46) === 'B',
      [opt(b, 'extracted', 36), opt(b, 'rct', 36), opt(b, 'czr', 46), opt(b, 'crown', 46)].join(' '));
    const g36 = grp(b, 'extracted', 36), g46 = grp(b, 'czr', 46);
    T('A0: مجموعتان مختلفتان، وكلُّ سنٍّ بنودُه بمجموعته', g36 && g46 && g36 !== g46 && grp(b, 'rct', 36) === g36 && grp(b, 'crown', 46) === g46, [g36, g46].join(' · '));
    const rc = row(b, 'rct', 36); b.ctx._answers = [true, true, true, true]; b.dialogs.length = 0;
    await b.run(`completeSessionFromProfile('${rc.id}')`);
    T('A1: إنجازُ العصب (ب) على 36 ⇒ قلعُ 36 حُذف — وزركونُ 46 وخزفُه باقيان أ/ب', opt(b, 'extracted', 36) === 'غائب' && opt(b, 'czr', 46) === 'A' && opt(b, 'crown', 46) === 'B',
      [opt(b, 'extracted', 36), opt(b, 'czr', 46), opt(b, 'crown', 46)].join(' '));
    T('A1: … والتأكيدُ يذكر قلعَ 36 وحده', b.dialogs.some(d => /سيُحذف 1 بند/.test(d.message || '') && /قلع/.test(d.message || '') && !/تاج/.test((d.message || '').split('سيُحذف')[1] || '')), b.dialogs.map(d => d.message).join(' ## '));
    X.invariants(b, 'A1');
    b.ctx._answers = [true, true, true];
    await b.run(`adoptPlanOption(1, { skipConfirm: true, quiet: true, group: '${g46}' })`);
    T('A2: اعتمادُ «أ» بمجموعة 46 ⇒ الخزفُ حُذف والزركونُ ثابت', opt(b, 'crown', 46) === 'غائب' && opt(b, 'czr', 46) === '—', opt(b, 'crown', 46) + ' ' + opt(b, 'czr', 46));
    X.invariants(b, 'A2'); }

  // ── B: الحذفُ يحلّ مجموعتَه وحدها ──
  { const b = await fresh();
    await save(b, 36, 'WHOLE', 'extracted', 'قلع'); await save(b, 36, 'R1R2', 'rct', 'حشوة عصب');
    await save(b, 46, 'CROWN_FULL', 'czr', 'تاج زركون'); await save(b, 46, 'CROWN_FULL', 'crown', 'تاج');
    b.ctx._answers = [true, true, true];
    await b.run(`delSession('${row(b, 'extracted', 36).id}')`);
    T('B1: حذفُ قلع 36 ⇒ عصبُ 36 ثابت · 46 باقٍ أ/ب', opt(b, 'rct', 36) === '—' && grp(b, 'rct', 36) === null && opt(b, 'czr', 46) === 'A' && opt(b, 'crown', 46) === 'B',
      [opt(b, 'rct', 36), grp(b, 'rct', 36), opt(b, 'czr', 46), opt(b, 'crown', 46)].join(' '));
    X.invariants(b, 'B1'); }

  // ── B2 (مراجعة ج1): علامةُ «اعتمادٍ معلّق» بحرف الباقي نفسه تُنهى مع انحلال المجموعة ──
  { const b = await fresh();
    await save(b, 36, 'WHOLE', 'extracted', 'قلع'); await save(b, 36, 'R1R2', 'rct', 'حشوة عصب');
    const rc = row(b, 'rct', 36);
    [b.db.T.ledger_sessions.find(r => r.id === rc.id), b.ctx.sessions.find(r => r.id === rc.id)].forEach(r => { r.status = 'completed'; });
    b.ctx._answers = [true, true, true];
    await b.run(`delSession('${row(b, 'extracted', 36).id}')`);
    const rcNow = b.db.T.ledger_sessions.find(r => r.id === rc.id);
    T('B2: حذفُ القلع بعد إنجاز العصب من المواعيد ⇒ العلامةُ (ب) تُنهى — لا وسمَ عالقٌ على منجز', rcNow.plan_option == null && rcNow.plan_group == null, JSON.stringify([rcNow.status, rcNow.plan_option, rcNow.plan_group]));
    X.invariants(b, 'B2'); }

  // ── C: الاعتمادُ المعلّق (إنجازٌ من صفحة المواعيد) لمجموعته وحدها ──
  { const b = await fresh();
    await save(b, 36, 'WHOLE', 'extracted', 'قلع'); await save(b, 36, 'R1R2', 'rct', 'حشوة عصب');
    await save(b, 46, 'CROWN_FULL', 'czr', 'تاج زركون'); await save(b, 46, 'CROWN_FULL', 'crown', 'تاج');
    const rc = row(b, 'rct', 36);
    [b.db.T.ledger_sessions.find(r => r.id === rc.id), b.ctx.sessions.find(r => r.id === rc.id)].forEach(r => { r.status = 'completed'; });   /* كما تفعل صفحةُ المواعيد: تُنجز ولا تعتمد */
    const pend = b.run('JSON.stringify(planPendingAdoption())');
    const P = JSON.parse(pend);
    T('C1: اعتمادٌ معلّق واحد — حرفُه ب ومجموعتُه 36', P.length === 1 && P[0].o === 2 && P[0].g === rc.plan_group, pend);
    const html = b.run('planOptionsBarHtml()');
    T('C2: زرُّ الاعتماد المعلّق يحمل مجموعتَه', html.indexOf("adoptPlanOption(2, { group: '" + rc.plan_group + "' })") !== -1, (html.match(/adoptPlanOption\(2[^)]*\)/) || [''])[0]);
    b.ctx._answers = [true, true, true];
    await b.run(`adoptPlanOption(2, { skipConfirm: true, quiet: true, group: '${rc.plan_group}' })`);
    const rcNow = b.db.T.ledger_sessions.find(r => r.id === rc.id);
    T('C3: قلعُ 36 حُذف والعلامةُ زالت · 46 لم يُمسّ', opt(b, 'extracted', 36) === 'غائب' && rcNow.plan_option == null && rcNow.plan_group == null && opt(b, 'czr', 46) === 'A' && opt(b, 'crown', 46) === 'B',
      JSON.stringify([opt(b, 'extracted', 36), rcNow.plan_option, opt(b, 'czr', 46), opt(b, 'crown', 46)])); }

  // ── D: القلعُ المشترك بين الزرعة والجسر لا مع «الحفاظ» (plan_also) ──
  { const b = await fresh();
    await save(b, 42, 'WHOLE', 'extracted', 'قلع');
    await save(b, 42, 'WHOLE', 'implant', 'زراعة');
    await save(b, 42, 'WHOLE', 'bridge', 'جسر', 'planned', 9000);
    T('D0: زرعة أ · جسر ب (وحدةٌ واحدة)', opt(b, 'implant', 42) === 'A' && opt(b, 'bridge', '41,42,43') === 'B' && grp(b, 'implant', 42) && grp(b, 'implant', 42) === grp(b, 'bridge', '41,42,43'),
      opt(b, 'implant', 42) + ' ' + opt(b, 'bridge', '41,42,43') + ' ' + b.db.T.ledger_sessions.map(r => r.tooth_num).join(','));
    const t = await save(b, 42, 'R1', 'rct', 'حشوة عصب');
    const g = grp(b, 'implant', 42);
    T('D1: العصبُ (الحفاظ) ج · القلعُ أ/ب (مع الزرعة ومع الجسر) — كلُّها بمجموعة الوحدة', opt(b, 'rct', 42) === 'C' && opt(b, 'extracted', 42) === 'A/B' && grp(b, 'rct', 42) === g && grp(b, 'extracted', 42) === g,
      [opt(b, 'rct', 42), opt(b, 'extracted', 42), grp(b, 'rct', 42) === g, grp(b, 'extracted', 42) === g].join(' '));
    T('D1: التوستُ يسمّي «ج» ومنافسَه «أ/ب»', t.some(x => /كـ«الخيار ج»/.test(x) && /\(أ\/ب\)/.test(x)), t.join(' | '));
    const totA = b.run('JSON.stringify(planSessionsForOption(1).map(function(s){ return s.treatment_key; }).sort())');
    T('D2: خيارُ «أ» = القلع + الزرعة (لا العصب ولا الجسر)', totA === JSON.stringify(['extracted', 'implant']), totA);
    X.invariants(b, 'D2');
    const ex = row(b, 'extracted', 42); b.ctx._answers = [true, true, true, true]; b.dialogs.length = 0;
    await b.run(`completeSessionFromProfile('${ex.id}')`);
    const exNow = b.db.T.ledger_sessions.find(r => r.id === ex.id);
    T('D3: إنجازُ القلع ⇒ العصبُ (ج) حُذف، والزرعة أ / الجسر ب ما زالا خيارين', opt(b, 'rct', 42) === 'غائب' && opt(b, 'implant', 42) === 'A' && opt(b, 'bridge', '41,42,43') === 'B',
      [opt(b, 'rct', 42), opt(b, 'implant', 42), opt(b, 'bridge', '41,42,43')].join(' '));
    T('D3: … والقلعُ المنجز بلا حرف (مشتركٌ بين الباقيين)', exNow.status === 'completed' && exNow.plan_option == null && exNow.plan_also == null && exNow.plan_group == null, JSON.stringify([exNow.status, exNow.plan_option, exNow.plan_also]));
    X.invariants(b, 'D3'); }
  { const b = await fresh();
    await save(b, 42, 'WHOLE', 'extracted', 'قلع'); await save(b, 42, 'WHOLE', 'implant', 'زراعة'); await save(b, 42, 'WHOLE', 'bridge', 'جسر', 'planned', 9000);
    await save(b, 42, 'R1', 'rct', 'حشوة عصب');
    const rc = row(b, 'rct', 42); b.ctx._answers = [true, true, true, true];
    await b.run(`completeSessionFromProfile('${rc.id}')`);
    T('D4: إنجازُ العصب (ج) ⇒ القلعُ والزرعةُ والجسرُ حُذفت', opt(b, 'extracted', 42) === 'غائب' && opt(b, 'implant', 42) === 'غائب' && opt(b, 'bridge', '41,42,43') === 'غائب',
      [opt(b, 'extracted', 42), opt(b, 'implant', 42), opt(b, 'bridge', '41,42,43')].join(' '));
    X.invariants(b, 'D4', { skipI4: true }); }

  { const b = await fresh();
    await save(b, 42, 'WHOLE', 'extracted', 'قلع'); await save(b, 42, 'WHOLE', 'implant', 'زراعة'); await save(b, 42, 'WHOLE', 'bridge', 'جسر', 'planned', 9000);
    await save(b, 42, 'R1', 'rct', 'حشوة عصب');
    b.ctx._answers = [true, true, true];
    await b.run(`delSession('${row(b, 'rct', 42).id}')`);
    T('D5: حذفُ العصب (ج) وبقي حرفان (أ/ب) ⇒ لا انحلال — الزرعة أ والجسر ب', opt(b, 'implant', 42) === 'A' && opt(b, 'bridge', '41,42,43') === 'B' && opt(b, 'extracted', 42) === 'A/B',
      [opt(b, 'implant', 42), opt(b, 'bridge', '41,42,43'), opt(b, 'extracted', 42)].join(' '));
    X.invariants(b, 'D5'); }

  // ── D6 (مراجعة ج1): جسرٌ وحيد مجدولٌ بزيارةٍ حيّة فوق قلعٍ مخطّط ⇒ إضافةُ عصبٍ لا توسم الجسرَ المجدول ──
  { const b = await fresh(b => { b.db.T.appointments = (b.db.T.appointments || []).concat([{ id:'AP9', doctor_id:'D1', patient_id:'P1', date:'2099-01-01', time:'10:00', status:'مؤكد' }]); });
    await save(b, 42, 'WHOLE', 'extracted', 'قلع');
    await save(b, 42, 'WHOLE', 'bridge', 'جسر', 'planned', 9000);
    const brId = row(b, 'bridge', '41,42,43').id;
    [b.db.T.ledger_sessions.find(r => r.id === brId), b.ctx.sessions.find(r => r.id === brId)].forEach(r => { r.appointment_id = 'AP9'; });
    await save(b, 42, 'R1', 'rct', 'حشوة عصب');
    T('D6: الجسرُ المجدول والقلعُ والعصبُ بلا حرف', opt(b, 'bridge', '41,42,43') === '—' && opt(b, 'extracted', 42) === '—' && opt(b, 'rct', 42) === '—',
      [opt(b, 'bridge', '41,42,43'), opt(b, 'extracted', 42), opt(b, 'rct', 42)].join(' ')); }

  // ── D7 (مراجعة ج1): نصُّ المساعد الذكي — القلعُ المشترك (أ/ب) يدخل الخيارين ──
  { const b = await fresh();
    await save(b, 42, 'WHOLE', 'extracted', 'قلع'); await save(b, 42, 'WHOLE', 'implant', 'زراعة'); await save(b, 42, 'WHOLE', 'bridge', 'جسر', 'planned', 9000);
    await save(b, 42, 'R1', 'rct', 'حشوة عصب');
    { const acorn = require('../../node_modules/acorn'), src = require('fs').readFileSync(require('path').join(__dirname, '../../pp-extras.js'), 'utf8');
      acorn.parse(src, { ecmaVersion: 'latest' }).body.filter(n => n.type === 'FunctionDeclaration' && /^(_ai|_planBagAddTo|_toothNameAr)/.test(n.id.name))
        .forEach(fn => b.run(src.slice(fn.start, fn.end), 'pp-extras.js:' + fn.id.name)); }
    let pa = null, pb = null;
    try { pa = b.run('_aiPlanPayload(1, true).plan'); pb = b.run('_aiPlanPayload(2, true).plan'); } catch (e) { pa = 'THREW ' + e.message; }
    T('D7: خطةُ «أ» و«ب» للمساعد تحويان القلع، و«ج» لا', /قلع/.test(pa || '') && /قلع/.test(pb || '') && !/قلع/.test(b.run('_aiPlanPayload(3, true).plan') || ''), String(pa).slice(0, 160) + ' || ' + String(pb).slice(0, 160)); }

  // ── D8 (ج2): نصُّ المساعد — المقارنةُ مجموعةً مجموعة، واختيارُ «حرف@مجموعة» = الثابت + ذلك الخيار وحده ──
  { const b = await fresh();
    await save(b, 36, 'WHOLE', 'extracted', 'قلع'); await save(b, 36, 'R1R2', 'rct', 'حشوة عصب');
    await save(b, 46, 'CROWN_FULL', 'czr', 'تاج زركون'); await save(b, 46, 'CROWN_FULL', 'crown', 'تاج');
    { const acorn = require('../../node_modules/acorn'), src = require('fs').readFileSync(require('path').join(__dirname, '../../pp-extras.js'), 'utf8');
      acorn.parse(src, { ecmaVersion: 'latest' }).body.filter(n => n.type === 'FunctionDeclaration' && /^(_ai|_planBagAddTo|_toothNameAr)/.test(n.id.name))
        .forEach(fn => b.run(src.slice(fn.start, fn.end), 'pp-extras.js:' + fn.id.name)); }
    const cmp = b.run("_aiPlanPayload('cmp', true).plan");
    T('D8: المقارنةُ بقسمٍ لكل سن ومجالٍ كليّ', /بدائل السن 36 — يُختار واحد/.test(cmp) && /بدائل السن 46 — يُختار واحد/.test(cmp) && /الإجمالي التقديري للخطة: 2,000 ل\.س/.test(cmp), cmp.slice(-120));
    const g36 = grp(b, 'extracted', 36);
    const one = b.run(`_aiPlanPayload('2@${g36}', true).plan`);
    T('D8: «ب@مجموعة 36» = العصب وحده (لا القلع ولا تاجا 46)', /حشوة عصب/.test(one) && !/قلع/.test(one) && !/تاج/.test(one), one.slice(0, 200)); }

  // ── E: الوسمُ اليدوي ──
  { const b = await fresh();
    await save(b, 36, 'O', 'comp', 'حشوة'); await save(b, 26, 'O', 'comp', 'حشوة');
    await b.run(`setSessionOption('${row(b, 'comp', 36).id}', 1)`); await b.run(`setSessionOption('${row(b, 'comp', 26).id}', 2)`);
    T('E1: وسمٌ يدوي بلا مجموعةٍ قائمة ⇒ خطةُ المريض الكاملة (بلا مجموعة) كما كان', grp(b, 'comp', 36) === null && grp(b, 'comp', 26) === null && opt(b, 'comp', 36) === 'A' && opt(b, 'comp', 26) === 'B');
    await save(b, 46, 'WHOLE', 'extracted', 'قلع'); await save(b, 46, 'R1R2', 'rct', 'حشوة عصب');
    const g46 = grp(b, 'extracted', 46);
    await save(b, 46, 'O', 'comp', 'حشوة');
    const f46 = b.db.T.ledger_sessions.find(r => r.treatment_key === 'comp' && String(r.tooth_num) === '46');
    await b.run(`setSessionOption('${f46.id}', 2)`);
    T('E2: وسمٌ يدوي على سنٍّ له مجموعة ⇒ ينضمّ لمجموعته', f46.plan_group === g46 && f46.plan_option === 2 && g46, String(f46.plan_group) + ' vs ' + g46);
    await b.run(`setSessionOption('${f46.id}', null)`);
    T('E3: «مشترك» يفرّغ الحرفَ والمجموعة والحروفَ الإضافية', f46.plan_option == null && f46.plan_group == null && f46.plan_also == null);
    b.ctx._answers = [true, true, true];
    await b.run(`adoptPlanOption(1, { skipConfirm: true, quiet: true })`);
    T('E4: بطاقةُ الخيار (بلا مجموعة) تعتمد «أ» بكل مجموعة — السلوكُ السابق', opt(b, 'comp', 26) === 'غائب' && opt(b, 'comp', 36) === '—' && opt(b, 'rct', 46) === 'غائب' && opt(b, 'extracted', 46) === '—',
      [opt(b, 'comp', 26), opt(b, 'comp', 36), opt(b, 'rct', 46), opt(b, 'extracted', 46)].join(' ')); }

  // ── F: بياناتٌ قديمة (حرفٌ بلا مجموعة) ⇒ مجموعةُ المريض: الإنجازُ يعتمد عبر الأسنان كما كان ──
  { const b = await fresh(b => {
      b.db.T.ledger_sessions.push(sessRow('o1', 36, 'R1R2', 'rct', 'حشوة عصب', { plan_option: 1 }), sessRow('o2', 46, 'WHOLE', 'extracted', 'قلع', { plan_option: 2 }),
                                  sessRow('o3', 46, 'R1R2', 'rct', 'حشوة عصب', { plan_option: 1 })); });
    b.ctx._answers = [true, true, true, true];
    await b.run(`completeSessionFromProfile('o1')`);
    T('F1: إنجازُ «أ» القديم على 36 ⇒ «ب» على 46 حُذف و«أ» على 46 ثابت — كما قبل ج1', opt(b, 'extracted', 46) === 'غائب' && opt(b, 'rct', 46) === '—',
      [opt(b, 'extracted', 46), opt(b, 'rct', 46)].join(' ')); }

  // ── G: الأدوات ──
  { const b = await fresh();
    T('G1: planLettersPayload', JSON.stringify(b.run('planLettersPayload([3, 1])')) === JSON.stringify({ plan_option: 1, plan_also: 4 }) && JSON.stringify(b.run('planLettersPayload([2])')) === JSON.stringify({ plan_option: 2, plan_also: null }) && JSON.stringify(b.run('planLettersPayload([])')) === JSON.stringify({ plan_option: null, plan_also: null }));
    T('G2: planSessHas/planLettersLabel', b.run(`planSessHas({ plan_option: 1, plan_also: 2 }, 2)`) === true && b.run(`planSessHas({ plan_option: 1, plan_also: 2 }, 3)`) === false && b.run(`planLettersLabel({ plan_option: 1, plan_also: 6 })`) === 'أ/ب/ج');
    T('G3: planGroupOf — بلا حرف null · حرفٌ بلا مجموعة P', b.run(`planGroupOf({ plan_option: null, plan_group: 'x' })`) === null && b.run(`planGroupOf({ plan_option: 2 })`) === 'P' && b.run(`planGroupOf({ plan_option: 2, plan_group: 'g1' })`) === 'g1');
    const id = b.run('planNewGroupId()');
    T('G4: معرّفُ مجموعةٍ بصيغة uuid', /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/.test(id), id); }

  console.log(`\n${X.OK} نجح · ${X.BAD} فشل`);
  process.exitCode = X.BAD ? 1 : 0;
})().catch(e => { console.log('FATAL ' + (e && e.stack || e)); console.log(`\n${X.OK} نجح · ${X.BAD + 1} فشل`); process.exitCode = 1; });
