/* v840 — بلاغ المالك (30 ت٢ 2026، السن 26): زرعةٌ مخطّطة على مقلوع ← جسرٌ فوقها (زرعة أ · جسر ب) ← جسرٌ
   بديل ثانٍ (زركون) أخذ «أ» مكرّراً بدل «ج». السبب: planTagAltBridge كان يحسب الحروف المأخوذة من جسور الوحدة
   وحدها ولا يرى الزرعة البديلة على السن الوهمي. الآن: كلُّ حرفٍ موسوم على أسنان الوحدة مأخوذ.
   الكود الحقيقي (pp-core/pp-dental/pp-plan) على قاعدةٍ وهمية — نمط run6. */
const X = require('./sc.js'), h = require('./h.js'), S = require('./s0.js');
const T = X.T;
const opt = (b, key, tn) => { const r = b.db.T.ledger_sessions.find(x => x.treatment_key === key && (!tn || String(x.tooth_num) === String(tn))); return r ? r.plan_option : 'غائب'; };
async function fresh(extra) { const b = await h.bootAsync(); if (extra) extra(b); S.load(b); return b; }
function setCost(b, c) { b.els.toothCost.value = String(c); b.els.toothDate.value = '2026-11-30'; b.els.toothNotes.value = ''; }
const seed45 = b => {
  b.db.T.teeth_status.push({ doctor_id:'D1', patient_id:'P1', tooth_num:'45', surface:'WHOLE', treatment_key:'extracted', status:'completed', unit_id:null, review_at:null, provider_id:null });
  b.db.T.ledger_sessions.push({ id:'x45', doctor_id:'D1', patient_id:'P1', type:'قلع', treatment_key:null, cost:0, tooth_num:'45', surface:'WHOLE', status:'completed',
    description:'', notes:'', provider_id:null, appointment_id:null, quadrant:null, arch:null, phase:null, currency:'SYP', plan_option:null, units:null, date:'2026-08-09', created_at:'2026-08-09T10:00:00Z' });
};
(async () => {
  // ── A: البلاغ حرفياً — زرعة ← جسر بديل للزرعة ← جسرٌ بديل ثانٍ ⇒ أ · ب · ج ──
  { const b = await fresh(seed45);
    b.ctx._cur = 'SYP';
    await b.run(`openToothModal(45, 'WHOLE')`); b.run(`pickToothTreatment('implant', 'زراعة')`); b.run(`pickStatus('planned')`); setCost(b, 350);
    await b.run('saveToothTreatment()');
    await b.run(`openToothModal(45, 'WHOLE')`); b.run('openImplantAltBridgePicker(45)'); b.run(`pickToothTreatment('bridge', 'جسر')`); setCost(b, 9000);
    await b.run('saveToothTreatment()');
    T('A1: زرعة أ · جسر ب', opt(b, 'implant', 45) === 1 && opt(b, 'bridge') === 2, 'imp=' + opt(b, 'implant', 45) + ' br=' + opt(b, 'bridge'));
    await b.run(`openToothModal(45, 'WHOLE')`); b.run('openAltBridgePicker(45)');
    T('A2: منتقي البديل فعّال ويعرض الزركون', !!b.run('_altBridge') && /pickToothTreatment\('c_zr'/.test(b.els.toothOptsContainer.innerHTML));
    b.toasts.length = 0;
    b.run(`pickToothTreatment('c_zr', 'جسر (زركون)')`); setCost(b, 25000);
    await b.run('saveToothTreatment()');
    T('A3: الجسرُ البديل الثاني يأخذ «ج» لا «أ» (البلاغ)', opt(b, 'c_zr') === 3, 'zr=' + opt(b, 'c_zr'));
    const os = [opt(b, 'implant', 45), opt(b, 'bridge'), opt(b, 'c_zr')];
    T('A3: … ثلاثة حروفٍ مختلفة على السن نفسه', new Set(os).size === 3, os.join(','));
    T('A3: … والتوستُ يسمّي «الخيار ج»', b.toasts.some(t => /الخيار ج/.test(t)), b.toasts.join(' | '));
    X.invariants(b, 'A3');
    await b.run(`openToothModal(45, 'WHOLE')`); b.run('openAltBridgePicker(45)');
    T('A4: بعد ثلاثة خيارات المنتقي يقول «اكتملت» ولا يفعّل وضع البديل',
      /اكتملت الخيارات الثلاثة/.test(b.els.toothOptsContainer.innerHTML) && !b.run('_altBridge'), b.els.toothOptsContainer.innerHTML.slice(0, 200));
    b.ctx._answers = [true, true, true];
    await b.run(`adoptPlanOption(3, { skipConfirm: true, quiet: true })`);
    T('A5: اعتمادُ «ج» يُبقي الزركون وحده ويحذف الزرعة والجسر', opt(b, 'c_zr') === null && opt(b, 'implant', 45) === 'غائب' && opt(b, 'bridge') === 'غائب',
      'zr=' + opt(b, 'c_zr') + ' imp=' + opt(b, 'implant', 45) + ' br=' + opt(b, 'bridge'));
    X.invariants(b, 'A5', { skipI4: true }); }

  // ── B: وسمٌ يدوي على سنٍّ من الوحدة (دعامة) يُحترم — البديلُ الجديد لا يأخذ حرفه ──
  { const b = await fresh(b => { seed45(b);
      b.db.T.ledger_sessions.push({ id:'m44', doctor_id:'D1', patient_id:'P1', type:'معالجة لبية', treatment_key:'rct', cost:0, tooth_num:'44', surface:'R1', status:'planned',
        description:'', notes:'', provider_id:null, appointment_id:null, quadrant:null, arch:null, phase:null, currency:'SYP', plan_option:1, units:null, date:'2026-11-30', created_at:'2026-11-29T10:00:00Z' }); });
    await X.modalSave(b, 45, 'WHOLE', 'bridge', 'جسر', 'planned', 9000, 'SYP', false);
    const ok0 = b.db.T.ledger_sessions.some(r => r.treatment_key === 'bridge');
    T('B0: جسرٌ مخطّط 44–46 رُسم', ok0, JSON.stringify(b.toasts));
    if (ok0) {
      await X.modalSave(b, 45, 'WHOLE', 'c_zr', 'جسر (زركون)', 'planned', 25000, 'SYP', true);
      const br = opt(b, 'bridge'), zr = opt(b, 'c_zr');
      T('B1: الأصلي والبديل لا يأخذان «أ» المحجوز يدوياً على الدعامة 44', br !== 1 && zr !== 1 && br !== zr && br && zr, 'br=' + br + ' zr=' + zr);
      X.invariants(b, 'B1');
      await b.run(`openToothModal(45, 'WHOLE')`); b.run('openAltBridgePicker(45)');
      T('B2: الحروفُ الثلاثة مأخوذة على الوحدة (يدوي + جسران) ⇒ لا زرعةَ بديلةً رابعة',
        !/pickToothTreatment\('implant'/.test(b.els.toothOptsContainer.innerHTML) && !b.run('_altBridge'), b.els.toothOptsContainer.innerHTML.slice(0, 200));
    }
  }

  // ── C: planOptsOnTeeth — التوكيدُ المباشر ──
  { const b = await fresh();
    b.ctx.sessions.push({ id:'p1', status:'planned', plan_option:2, tooth_num:'26' },
                        { id:'p2', status:'planned', plan_option:1, tooth_num:'25,26,27' },
                        { id:'p3', status:'planned', plan_option:3, tooth_num:null, unit_teeth:'24,25,26' },
                        { id:'p4', status:'completed', plan_option:3, tooth_num:'36' },
                        { id:'p5', status:'planned', plan_option:3, tooth_num:'36', parent_id:'zz' });
    const k = t => Object.keys(b.run(`planOptsOnTeeth(${JSON.stringify(t)})`)).sort().join(',');
    T('C1: السن 26 ⇒ أ،ب،ج (بما فيه الجهاز المتحرك unit_teeth)', k([26]) === '1,2,3', k([26]));
    T('C2: السن 27 ⇒ أ وحده', k([27]) === '1', k([27]));
    T('C3: المنجز وزيارةُ المتابعة لا يُحسبان', k([36]) === '', k([36])); }

  console.log(`\n${X.OK} نجح · ${X.BAD} فشل`);
  process.exitCode = X.BAD ? 1 : 0;
})().catch(e => { console.log('FATAL ' + (e && e.stack || e)); console.log(`\n${X.OK} نجح · ${X.BAD + 1} فشل`); process.exitCode = 1; });
