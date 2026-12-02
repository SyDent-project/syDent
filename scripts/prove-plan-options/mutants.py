# v600: طفراتُ مثبت run6 (قاعدة #637) — كلُّ طفرةٍ يجب أن تُسقط المثبت ثم يُستعاد الملفُّ حرفياً
import subprocess,sys
import os
R=os.path.abspath(os.path.join(os.path.dirname(__file__),'..','..'))+'/'
M=[('pp-dental.js',"var isAlreadyExtracted = _ext && !_extPlanned;","var isAlreadyExtracted = _ext;"),
 ('pp-dental.js',"window.__examMode !== true && isExtractionPlanned(currentTooth)","window.__examMode !== true && false && isExtractionPlanned(currentTooth)"),
 ('pp-dental.js',"if (x.status !== 'completed' && isExtractionPlanned(tn)) continue;",""),
 ('patient-profile.html',"try { await drawPendingImplantAfterExtraction(tn); }","try { }"),
 ('pp-dental.js',"      await _implantAltRestore(_ia.tooth, _iaBefore);\n      renderTeeth();",""),
 ('pp-dental.js',"_sp.overImplantOpt = await tagBridgeOverPendingImplants(newSess, bridgeUnitForLedger);",""),
 ('pp-dental.js',"if (_rxSt === 'planned') _rxRow.status = 'planned';",""),
 ('pp-modules.js',"var _xPl = (typeof isExtractionPlanned === 'function') && isExtractionPlanned(n);","var _xPl = false;"),
 ('patient-profile.html',"if (_orph.length && await SyDialog.confirm({","if (false && await SyDialog.confirm({"),
 ('pp-dental.js',"if (tpS === 'implant' || tpS === 'bridge') return !isPrimaryTooth(n);",""),
 # v840: طفراتُ run7 — حروفُ البدائل على أسنان الوحدة
 ('pp-plan.js',"  var used = planOptsOnTeeth(teeth);\n  planGroupLetters(g || 'P').forEach(function(o){ used[o] = true; });\n","  var used = {};\n",'run7.js'),
 ('pp-plan.js',"if (planSessTeeth(x).some(function(t){ return set[t]; })) planLettersOf(x).forEach(function(o){ used[o] = true; });","",'run7.js'),
 ('pp-dental.js',"if (typeof planOptsOnTeeth === 'function') slots = Math.max(slots, Object.keys(planOptsOnTeeth(ctx.unit)).length);","",'run7.js'),
 # v842: طفراتُ run8 — حروفُ البدائل تلقائياً على السن الواحد
 ('pp-dental.js',"try { _sp.autoTooth = await planAutoTagTooth(newSess.tooth_num); }","try { }",'run8.js'),
 ('pp-plan.js',"  if (crownSides.length >= 2) {\n","  if (false) {\n",'run8.js'),
 ('pp-plan.js',"if (members.some(function(x){ return x.appointment_id && !planSessIsStale(x); })) { out.skipped = 'scheduled'; return out; }","",'run8.js'),
 ('pp-plan.js',"    sd.list.forEach(function(x){ if (planOptOf(x) && !sd.letters) sd.letters = planLettersOf(x); });\n","",'run8.js'),
 ('pp-plan.js',"    var extList = by.ext.concat(by.extc, replMulti","    var extList = by.ext.concat(replMulti",'run8.js'),
 ('pp-dental.js',"newSess)) showToast(planAutoTagToast(_sp.autoTooth, newSess));","newSess)) showToast('');",'run8.js'),
 ('pp-clinical.js',"try { var _labAuto = await planAutoTagTooth(newSess.tooth_num);","try { var _labAuto = null;",'run8.js'),
 ('patient-profile.html',"try { _loneDone = await planCollapseLoneOption(planGroupOf(sess)); }","try { }",'run8.js'),
 ('pp-plan.js',"  if (left.length > 1) return false;\n","  if (left.length > 2) return false;\n",'run9.js'),
 # ج1 (M237): طفراتُ run9 — مجموعاتُ البدائل
 ('pp-plan.js',"var scopeOf = function(s){ return planOptOf(s) !== null && (!opts.group || planGroupOf(s) === opts.group); };","var scopeOf = function(s){ return planOptOf(s) !== null; };",'run9.js'),
 ('pp-plan.js',"    return planGroupOf(x) === g && !planLettersOf(x)","    return !planLettersOf(x)",'run9.js'),
 ('pp-plan.js',"  if (left.length > 1) return false;\n","  if (planOptionsUsed().length > 1) return false;\n",'run9.js'),
 ('pp-plan.js',"letters: RL.length ? RL : null });","letters: null });",'run9.js'),
 ('pp-plan.js',"', { group: \\'' + gsafe(g) + '\\'' + arg + ' })\">اعتماد","')\">اعتماد",'run9.js'),
 ('pp-plan.js',"grp = await planGroupFor(planSessTeeth(s), [], true);","grp = await planGroupFor(planSessTeeth(s), []);",'run9.js'),
 ('patient-profile.html',", group: planGroupOf(sess), letters: planLettersOf(sess) });",", group: planGroupOf(sess) });",'run9.js'),
 ('pp-plan.js',"      if (R.length <= 1 || R.every(function(o){ return mine.indexOf(o) !== -1; })) { clr.push(s); continue; }","      { clr.push(s); continue; }",'run9.js'),
 # مراجعة ج1
 ('pp-extras.js',"return o2 === null || has(s, sel);","return o2 === null || o2 === sel;",'run9.js'),
 ('pp-plan.js',"  var lone = planGroupItems(g).concat(marks);\n","  var lone = planGroupItems(g);\n",'run9.js'),
 ('pp-plan.js',"var members = by.ext.concat(by.extc, by.crown, by.keep, replMulti);","var members = by.ext.concat(by.extc, by.crown, by.keep);",'run9.js'),
 # ج2
 ('pp-extras.js',"list = all.filter(function(s){ return optOf(s) === null || (((typeof planGroupOf === 'function') ? planGroupOf(s) : 'P') === g && has(s, o)); });","list = all.filter(function(s){ return optOf(s) === null || has(s, o); });",'run9.js'),
 ('pp-plan.js',"      _section(planGroups(planGroupOptionItems(gr, o)), 'إجمالي الخيار ' + PLAN_OPTION_LABELS[o]);\n      });\n    });\n    h +=","      _section(planGroups(gr.items), 'إجمالي الخيار ' + PLAN_OPTION_LABELS[o]);\n      });\n    });\n    h +=",'run2.js'),
 ('pp-plan.js',"    lines.push('💰 الإجمالي التقديري — ' + planRangeText(planPlanRange()));","    lines.push('💰 الإجمالي التقديري — ');",'run2.js'),
 # مراجعة ج2: الاعتمادُ المعلّق مجموعةً مجموعة (run10)
 ('pp-plan.js',"out.push({ o: mine[0], g: g, l: mine });","out.push({ o: mine[0], g: g, l: [mine[0]] });",'run10.js'),
 ('pp-plan.js',"      if (ps.length === 1) {\n","      if (pend.length === 1) {\n",'run10.js'),
 ('pp-plan.js',"var arg = ls.length > 1 ? ', letters: [' + ls.join(',') + ']' : '';","var arg = '';",'run10.js'),
 ('pp-plan.js',"    pgOrder.sort(function(a, b){","    if (0) pgOrder.sort(function(a, b){",'run10.js'),
 ('pp-plan.js',"(many && grLbl[g] ?","(false && grLbl[g] ?",'run10.js'),
]
bad=0
for i,m in enumerate(M,1):
  f,a,b=m[0],m[1],m[2]; tgt=m[3] if len(m)>3 else 'run6.js'
  p=R+f; o=open(p,encoding='utf-8').read(); assert o.count(a)==1,(i,a)
  open(p,'w',encoding='utf-8').write(o.replace(a,b))
  r=subprocess.run(['node',R+'scripts/prove-plan-options/'+tgt],capture_output=True,text=True,timeout=300)
  open(p,'w',encoding='utf-8').write(o)
  fails=[l for l in r.stdout.splitlines() if l.startswith('✗') or l.startswith('FATAL')]
  if not any(l.startswith('✓') for l in r.stdout.splitlines()):
    print('⛔ طفراتُ run6–run9: العُدّة لم تُقلع (M%d) — %s' % (i, (r.stderr or r.stdout).strip().splitlines()[-1:] )); sys.exit(1)
  bad += 0 if fails else 1
  if '-v' in sys.argv or not fails: print(('🦷 عضّت' if fails else '⛔ لم تعضّ'),'M%d'%i, (fails[0][:90] if fails else ''))
print(('✅' if not bad else '⛔'), 'طفراتُ run6–run9: %d/%d تعضّ' % (len(M)-bad, len(M)))
sys.exit(1 if bad else 0)
