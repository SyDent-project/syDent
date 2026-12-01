/* v842 — قرارُ المالك (1/12/2026 «نفذ الاقتراح»): حروفُ البدائل تلقائياً على السن الواحد.
   قلعٌ مخطّط مقابل الحفاظ على السن ⇒ حرفان · تاجان مختلفان ⇒ حرفان · ما يكمّل بعضه يبقى مشتركاً ·
   الوسمُ القائم يُحترم · المجدولُ بزيارةٍ حيّة لا يُوسَم. الكود الحقيقي على قاعدةٍ وهمية — نمط run6/run7. */
const X = require('./sc.js'), h = require('./h.js'), S = require('./s0.js');
const T = X.T;
const L = { 1: 'A', 2: 'B', 3: 'C' };
const opt = (b, key, tn) => { const r = b.db.T.ledger_sessions.find(x => x.treatment_key === key && String(x.tooth_num) === String(tn) && x.status === 'planned'); return r ? (r.plan_option == null ? '—' : L[r.plan_option]) : 'غائب'; };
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
  // ── A: قلعٌ ثم عصب ثم تاج على 42 ⇒ القلع أ · الحفاظ ب (العصب والتاج معاً) ──
  { const b = await fresh();
    await save(b, 42, 'WHOLE', 'extracted', 'قلع');
    T('A0: قلعٌ وحده ⇒ بلا حرف', opt(b, 'extracted', 42) === '—', opt(b, 'extracted', 42));
    const t1 = await save(b, 42, 'R1', 'rct', 'حشوة عصب');
    T('A1: قلع أ · عصب ب', opt(b, 'extracted', 42) === 'A' && opt(b, 'rct', 42) === 'B', opt(b, 'extracted', 42) + ' ' + opt(b, 'rct', 42));
    T('A1: التوستُ يسمّي الخيار والمنافس', t1.some(t => /كـ«الخيار ب» — بديلٌ لـ«قلع» \(أ\) على السن/.test(t)), t1.join(' | '));
    await save(b, 42, 'CROWN_FULL', 'czr', 'تاج زركون');
    T('A2: التاجُ ينضمّ لطرف الحفاظ (ب)', opt(b, 'czr', 42) === 'B' && opt(b, 'extracted', 42) === 'A', opt(b, 'czr', 42));
    X.invariants(b, 'A2');
    b.ctx._answers = [true, true, true];
    await b.run(`adoptPlanOption(2, { skipConfirm: true, quiet: true })`);
    T('A3: اعتمادُ «ب» ⇒ القلعُ حُذف والعصبُ والتاجُ باقيان بلا حرف', opt(b, 'extracted', 42) === 'غائب' && opt(b, 'rct', 42) === '—' && opt(b, 'czr', 42) === '—',
      [opt(b, 'extracted', 42), opt(b, 'rct', 42), opt(b, 'czr', 42)].join(' '));
    X.invariants(b, 'A3'); }

  // ── B: الترتيبُ المعاكس — الأقدمُ يأخذ «أ» ──
  { const b = await fresh();
    await save(b, 36, 'R1R2', 'rct', 'حشوة عصب');
    await save(b, 36, 'WHOLE', 'extracted', 'قلع');
    T('B1: عصب ثم قلع ⇒ عصب أ · قلع ب', opt(b, 'rct', 36) === 'A' && opt(b, 'extracted', 36) === 'B', opt(b, 'rct', 36) + ' ' + opt(b, 'extracted', 36));
    X.invariants(b, 'B1'); }

  // ── C: تاجان مختلفان ⇒ حرفان · العصبُ بعدهما يبقى مشتركاً ──
  { const b = await fresh();
    await save(b, 36, 'CROWN_FULL', 'czr', 'تاج زركون');
    T('C0: تاجٌ وحده ⇒ بلا حرف', opt(b, 'czr', 36) === '—');
    const t = await save(b, 36, 'CROWN_FULL', 'crown', 'تاج');
    T('C1: زركون أ · خزف ب', opt(b, 'czr', 36) === 'A' && opt(b, 'crown', 36) === 'B', opt(b, 'czr', 36) + ' ' + opt(b, 'crown', 36));
    T('C1: التوستُ يسمّي الخيار', t.some(x => /كـ«الخيار ب»/.test(x)), t.join(' | '));
    await save(b, 36, 'R1R2', 'rct', 'حشوة عصب');
    T('C2: العصبُ يكمّل أيَّ التاجين ⇒ مشترك', opt(b, 'rct', 36) === '—', opt(b, 'rct', 36));
    X.invariants(b, 'C2'); }

  // ── D: ما يكمّل بعضه بلا قلع ⇒ لا حرف ──
  { const b = await fresh();
    await save(b, 46, 'O', 'comp', 'حشوة');
    await save(b, 46, 'R1R2', 'rct', 'حشوة عصب');
    await save(b, 46, 'CROWN_FULL', 'czr', 'تاج زركون');
    T('D1: حشوة + عصب + تاج ⇒ كلُّها مشتركة', opt(b, 'comp', 46) === '—' && opt(b, 'rct', 46) === '—' && opt(b, 'czr', 46) === '—',
      [opt(b, 'comp', 46), opt(b, 'rct', 46), opt(b, 'czr', 46)].join(' '));
    X.invariants(b, 'D1'); }

  // ── E: قلعٌ + زرعةٌ عليه + عصب ⇒ القلعُ والزرعة حرفٌ واحد ──
  { const b = await fresh();
    await save(b, 42, 'WHOLE', 'extracted', 'قلع');
    await save(b, 42, 'WHOLE', 'implant', 'زراعة');
    T('E0: قلع + زرعة (خطةٌ واحدة) ⇒ بلا حرف', opt(b, 'extracted', 42) === '—' && opt(b, 'implant', 42) === '—');
    await save(b, 42, 'R1', 'rct', 'حشوة عصب');
    T('E1: قلع أ · زرعة أ · عصب ب', opt(b, 'extracted', 42) === 'A' && opt(b, 'implant', 42) === 'A' && opt(b, 'rct', 42) === 'B',
      [opt(b, 'extracted', 42), opt(b, 'implant', 42), opt(b, 'rct', 42)].join(' '));
    X.invariants(b, 'E1'); }

  // ── F: الوسمُ اليدوي يُحترم ──
  { const b = await fresh(b => { b.db.T.ledger_sessions.push(sessRow('m1', 42, 'WHOLE', 'extracted', 'قلع', { plan_option: 3 })); });
    await save(b, 42, 'R1', 'rct', 'حشوة عصب');
    T('F1: قلعٌ موسومٌ يدوياً ج ⇒ يبقى ج · العصبُ أ', opt(b, 'extracted', 42) === 'C' && opt(b, 'rct', 42) === 'A', opt(b, 'extracted', 42) + ' ' + opt(b, 'rct', 42));
    X.invariants(b, 'F1'); }
  { const b = await fresh(b => { b.db.T.ledger_sessions.push(sessRow('m2', 42, 'WHOLE', 'extracted', 'قلع', { plan_option: 1 })); });
    await save(b, 42, 'R1', 'rct', 'حشوة عصب');
    T('F2: قلعٌ موسومٌ أ ⇒ العصبُ لا يأخذ أ (ب)', opt(b, 'extracted', 42) === 'A' && opt(b, 'rct', 42) === 'B', opt(b, 'extracted', 42) + ' ' + opt(b, 'rct', 42)); }
  { const b = await fresh(b => { b.db.T.ledger_sessions.push(sessRow('m3', 42, 'O', 'comp', 'حشوة', { plan_option: 1 })); });
    await save(b, 42, 'WHOLE', 'extracted', 'قلع'); await save(b, 42, 'R1', 'rct', 'حشوة عصب');
    T('F3: حشوةٌ موسومة يدوياً أ على السن ⇒ العصبُ ينضمّ لطرف الحفاظ (أ) والقلعُ ب', opt(b, 'extracted', 42) === 'B' && opt(b, 'rct', 42) === 'A', opt(b, 'extracted', 42) + ' ' + opt(b, 'rct', 42)); }

  // ── G: بندٌ مجدولٌ بزيارةٍ حيّة ⇒ لا وسم ──
  { const b = await fresh(b => {
      b.db.T.appointments = (b.db.T.appointments || []).concat([{ id:'AP1', doctor_id:'D1', patient_id:'P1', date:'2099-01-01', time:'10:00', status:'مؤكد' }]);
      b.db.T.ledger_sessions.push(sessRow('s1', 42, 'WHOLE', 'extracted', 'قلع', { appointment_id: 'AP1' })); });
    await save(b, 42, 'R1', 'rct', 'حشوة عصب');
    T('G1: القلعُ مجدول ⇒ لا حرف لأيٍّ منهما', opt(b, 'extracted', 42) === '—' && opt(b, 'rct', 42) === '—', opt(b, 'extracted', 42) + ' ' + opt(b, 'rct', 42)); }

  // ── H: «منجز» لا يُوسَم ولا يوسِم ──
  { const b = await fresh();
    await save(b, 42, 'WHOLE', 'extracted', 'قلع');
    await save(b, 42, 'R1', 'rct', 'حشوة عصب', 'completed');
    T('H1: عصبٌ منجز مع قلعٍ مخطّط ⇒ لا حرف', opt(b, 'extracted', 42) === '—' && !b.db.T.ledger_sessions.some(r => r.plan_option != null), JSON.stringify(b.db.T.ledger_sessions.map(r => r.plan_option)));
    X.invariants(b, 'H1'); }

  // ── J: الإنجاز من البطاقة = اعتماد · حذفُ المنافس ⇒ الخيارُ الوحيد يصير ثابتاً · مسارُ «حفظ + مخبر» ──
  { const b = await fresh();
    await save(b, 42, 'WHOLE', 'extracted', 'قلع'); await save(b, 42, 'R1', 'rct', 'حشوة عصب');
    const ex = b.db.T.ledger_sessions.find(r => r.treatment_key === 'extracted'); b.ctx._answers = [true, true, true, true]; b.dialogs.length = 0;
    await b.run(`completeSessionFromProfile('${ex.id}')`);
    T('J1: إنجازُ القلع (أ) يعتمده ⇒ العصبُ (ب) حُذف والقلعُ منجزٌ بلا حرف', opt(b, 'rct', 42) === 'غائب' && b.db.T.ledger_sessions.length === 1 && b.db.T.ledger_sessions[0].plan_option == null && b.db.T.ledger_sessions[0].status === 'completed',
      JSON.stringify(b.db.T.ledger_sessions.map(r => [r.treatment_key, r.status, r.plan_option])));
    T('J1: … وسُئل مرةً واحدة عن الاعتماد', b.dialogs.some(d => /إنجازُه يعني اعتماد هذا الخيار/.test(d.message || '')), b.dialogs.map(d => d.message).join(' ## '));
    X.invariants(b, 'J1'); }
  { const b = await fresh();
    await save(b, 42, 'WHOLE', 'extracted', 'قلع'); await save(b, 42, 'R1', 'rct', 'حشوة عصب');
    const ex = b.db.T.ledger_sessions.find(r => r.treatment_key === 'extracted'); b.ctx._answers = [true, true, true];
    await b.run(`delSession('${ex.id}')`);
    T('J2: حذفُ القلع (أ) ⇒ العصبُ لم يبقَ خياراً وحيداً معلّقاً (صار ثابتاً)', opt(b, 'rct', 42) === '—', opt(b, 'rct', 42));
    T('J2: … والتوستُ يقول ذلك', b.toasts.some(t => /لم يبقَ إلا خيارٌ واحد/.test(t)), b.toasts.join(' | '));
    X.invariants(b, 'J2'); }
  { const b = await fresh();
    await save(b, 42, 'WHOLE', 'extracted', 'قلع'); await save(b, 42, 'R1', 'rct', 'حشوة عصب'); await save(b, 36, 'CROWN_FULL', 'czr', 'تاج زركون'); await save(b, 36, 'CROWN_FULL', 'crown', 'تاج');
    const ex = b.db.T.ledger_sessions.find(r => r.treatment_key === 'extracted'); b.ctx._answers = [true, true, true];
    await b.run(`delSession('${ex.id}')`);
    T('J3: ج1 — حذفُ القلع ⇒ مجموعةُ 42 وحدها تنحلّ (العصبُ ثابت) والتاجان على 36 يبقيان أ/ب بمجموعتهما', opt(b, 'rct', 42) === '—' && opt(b, 'czr', 36) === 'A' && opt(b, 'crown', 36) === 'B',
      [opt(b, 'rct', 42), opt(b, 'czr', 36), opt(b, 'crown', 36)].join(' ')); }
  { const b = await fresh(b => { b.ctx.openLabOrderModal = function () {}; });
    await save(b, 36, 'CROWN_FULL', 'czr', 'تاج زركون');
    b.toasts.length = 0; b.ctx._cur = 'SYP';
    await b.run(`openToothModal(36, 'CROWN_FULL')`); b.run(`pickToothTreatment('crown', 'تاج')`); b.run(`pickStatus('planned')`);
    b.els.toothCost.value = '1000'; b.els.toothDate.value = '2026-12-01'; b.els.toothNotes.value = '';
    { const acorn = require('../../node_modules/acorn'), src = require('fs').readFileSync(require('path').join(__dirname, '../../pp-clinical.js'), 'utf8');
      const fn = acorn.parse(src, { ecmaVersion: 'latest' }).body.find(n => n.type === 'FunctionDeclaration' && n.id.name === '_saveToothAndOpenLab_inner');
      b.run(src.slice(fn.start, fn.end), 'pp-clinical.js:_saveToothAndOpenLab_inner'); }
    b.run('openLabOrderModal = function(){}; labsPlanOk = function(){ return true; }; labsBlockedToast = function(){}; if (typeof syncPaymentStatus === "undefined") syncPaymentStatus = async function(){};');
    await b.run('_saveToothAndOpenLab_inner()');
    T('J4: «حفظ + مخبر» يمرّ بالوسم نفسه (زركون أ · خزف ب)', opt(b, 'czr', 36) === 'A' && opt(b, 'crown', 36) === 'B', opt(b, 'czr', 36) + ' ' + opt(b, 'crown', 36));
    T('J4: … والتوستُ يسمّي الخيار ويذكر المسودّة', b.toasts.some(t => /كـ«الخيار ب»/.test(t) && /مسودّة/.test(t)), b.toasts.join(' | ')); }

  // ── I: planToothSideOf — التصنيف ──
  { const b = await fresh();
    const c = k => b.run(`planToothSideOf({ treatment_key: '${k}', type: '' })`);
    T('I1: قلع/زرعة/تاج/عصب/حشوة', c('extracted') === 'ext' && c('implant') === 'extc' && c('czr') === 'crown' && c('crown') === 'crown' && c('rct') === 'keep' && c('comp') === 'keep',
      ['extracted', 'implant', 'czr', 'crown', 'rct', 'comp'].map(c).join(','));
    T('I2: الجسرُ لا يُصنَّف هنا (له آليته)', c('bridge') === null); }

  console.log(`\n${X.OK} نجح · ${X.BAD} فشل`);
  process.exitCode = X.BAD ? 1 : 0;
})().catch(e => { console.log('FATAL ' + (e && e.stack || e)); console.log(`\n${X.OK} نجح · ${X.BAD + 1} فشل`); process.exitCode = 1; });
