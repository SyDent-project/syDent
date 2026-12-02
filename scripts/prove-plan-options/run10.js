/* مراجعة ج2 — الاعتمادُ المعلّق مجموعةً مجموعة:
   (١) إنجازان من صفحة المواعيد بمجموعتين مختلفتين (36 · 46) ليسا تعارضاً — سطرٌ وزرٌّ لكل مجموعة، لا «خياران مختلفان» بلا زر.
   (٢) القلعُ المشترك بين الزرعة والجسر (أ/ب) يُنجز من المواعيد ⇒ زرُّ الاعتماد المعلّق يُبقي الزرعة والجسر معاً ويحذف «الحفاظ» وحده.
   (٣) خياران مختلفان بالمجموعة نفسها ⇒ رسالةُ المراجعة كما كانت.
   الكود الحقيقي على قاعدةٍ وهمية — نمط run9. */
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
const doneFromAppts = (b, id) => [b.db.T.ledger_sessions.find(r => r.id === id), b.ctx.sessions.find(r => r.id === id)].forEach(r => { r.status = 'completed'; });   /* صفحةُ المواعيد تُنجز ولا تعتمد */
const pendBlock = html => { const i = html.indexOf('data-plan-pending'); return i < 0 ? '' : html.slice(i); };
const strip = s => s.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
const clickOf = (blk, i) => ((blk.match(/onclick="(adoptPlanOption\([^"]*)"/g) || [])[i] || '').replace(/^onclick="/, '').replace(/"$/, '').replace(/ \}\)$/, ', skipConfirm: true, quiet: true })');
(async () => {
  // ── P1: مجموعتان، إنجازٌ معلّق بكلٍّ منهما ──
  { const b = await fresh();
    await save(b, 36, 'WHOLE', 'extracted', 'قلع'); await save(b, 36, 'R1R2', 'rct', 'حشوة عصب');
    await save(b, 46, 'CROWN_FULL', 'czr', 'تاج زركون'); await save(b, 46, 'CROWN_FULL', 'crown', 'تاج');
    const g36 = row(b, 'rct', 36).plan_group, g46 = row(b, 'crown', 46).plan_group;
    doneFromAppts(b, row(b, 'rct', 36).id); doneFromAppts(b, row(b, 'crown', 46).id);
    const blk = pendBlock(b.run('planOptionsBarHtml()'));
    T('P1: لا «خيارين مختلفين» بين مجموعتين مستقلّتين', blk && !/خيارين مختلفين/.test(blk), strip(blk));
    T('P1: سطرٌ وزرٌّ لكل مجموعة — بترتيب البطاقات (36 ثم 46)', blk.indexOf("adoptPlanOption(2, { group: '" + g36 + "' })") !== -1 && blk.indexOf("adoptPlanOption(2, { group: '" + g46 + "' })") !== -1
      && blk.indexOf('السن 36') !== -1 && blk.indexOf('السن 36') < blk.indexOf('السن 46'), strip(blk));
    b.ctx._answers = [true, true, true];
    await b.run(clickOf(blk, 0));
    T('P1: زرُّ 36 يحذف قلعَ 36 وحده — 46 باقٍ ومعلّق', opt(b, 'extracted', 36) === 'غائب' && opt(b, 'czr', 46) === 'A', [opt(b, 'extracted', 36), opt(b, 'czr', 46)].join(' '));
    const blk2 = pendBlock(b.run('planOptionsBarHtml()'));
    T('P1: يبقى سطرُ 46 وحده بالنصّ المعتاد (بلا اسم مجموعة)', /أُنجز بندٌ من «الخيار ب»/.test(blk2) && blk2.indexOf("group: '" + g46 + "'") !== -1 && blk2.indexOf('🦷') === -1, strip(blk2));
    await b.run(clickOf(blk2, 0));
    T('P1: بعد الزرّين لا اعتمادَ معلّق والتاجُ الزركون حُذف', JSON.parse(b.run('JSON.stringify(planPendingAdoption())')).length === 0 && opt(b, 'czr', 46) === 'غائب', b.run('JSON.stringify(planPendingAdoption())'));
    X.invariants(b, 'P1'); }

  // ── P2: القلعُ المشترك (أ/ب) يُنجز من المواعيد ──
  { const b = await fresh();
    await save(b, 42, 'WHOLE', 'extracted', 'قلع'); await save(b, 42, 'WHOLE', 'implant', 'زراعة');
    await save(b, 42, 'WHOLE', 'bridge', 'جسر', 'planned', 9000); await save(b, 42, 'R1', 'rct', 'حشوة عصب');
    T('P2: قلع أ/ب · زرعة أ · جسر ب · عصب ج', opt(b, 'extracted', 42) === 'A/B' && opt(b, 'implant', 42) === 'A' && opt(b, 'bridge', '41,42,43') === 'B' && opt(b, 'rct', 42) === 'C',
      [opt(b, 'extracted', 42), opt(b, 'implant', 42), opt(b, 'bridge', '41,42,43'), opt(b, 'rct', 42)].join(' '));
    doneFromAppts(b, row(b, 'extracted', 42).id);
    const P = JSON.parse(b.run('JSON.stringify(planPendingAdoption())'));
    T('P2: الاعتمادُ المعلّق يحمل حرفَي القلع', P.length === 1 && JSON.stringify(P[0].l) === '[1,2]', JSON.stringify(P));
    const blk = pendBlock(b.run('planOptionsBarHtml()'));
    T('P2: النصُّ والزرّ «أ أو ب» والزرُّ يمرّر الحرفين', /«الخيار أ أو ب»/.test(blk) && /اعتماد أ أو ب/.test(blk) && /letters: \[1,2\]/.test(blk), strip(blk));
    b.ctx._answers = [true, true, true];
    await b.run(clickOf(blk, 0));
    T('P2: بعد الاعتماد — الزرعةُ والجسرُ باقيان بديلين (أ · ب) والعصبُ حُذف', opt(b, 'implant', 42) === 'A' && opt(b, 'bridge', '41,42,43') === 'B' && opt(b, 'rct', 42) === 'غائب',
      [opt(b, 'implant', 42), opt(b, 'bridge', '41,42,43'), opt(b, 'rct', 42)].join(' '));
    T('P2: لا اعتمادَ معلّقٌ بعدها', JSON.parse(b.run('JSON.stringify(planPendingAdoption())')).length === 0, b.run('JSON.stringify(planPendingAdoption())'));
    X.invariants(b, 'P2'); }

  // ── P3: خياران مختلفان بالمجموعة نفسها ⇒ تعارضٌ حقيقي ──
  { const b = await fresh();
    await save(b, 36, 'WHOLE', 'extracted', 'قلع'); await save(b, 36, 'CROWN_FULL', 'czr', 'تاج زركون'); await save(b, 36, 'CROWN_FULL', 'crown', 'تاج');
    const tags = [opt(b, 'extracted', 36), opt(b, 'czr', 36), opt(b, 'crown', 36)];
    T('P3: قلع · زركون · خزف — ثلاثةُ حروفٍ مختلفة', new Set(tags).size === 3 && tags.every(t => /^[ABC]$/.test(t)), tags.join(' '));
    doneFromAppts(b, row(b, 'czr', 36).id); doneFromAppts(b, row(b, 'crown', 36).id);
    const blk = pendBlock(b.run('planOptionsBarHtml()'));
    T('P3: تعارضٌ بالمجموعة نفسها ⇒ «خيارين مختلفين» بلا زرّ اعتماد ولا اسم مجموعة', /خيارين مختلفين \([أبج] و[أبج]\)/.test(blk) && !/adoptPlanOption/.test(blk) && blk.indexOf('🦷') === -1, strip(blk)); }

  console.log(`\n${X.OK} نجح · ${X.BAD} فشل`);
  process.exitCode = X.BAD ? 1 : 0;
})().catch(e => { console.log('FATAL ' + (e && e.stack || e)); console.log(`\n${X.OK} نجح · ${X.BAD + 1} فشل`); process.exitCode = 1; });
