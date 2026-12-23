#!/usr/bin/env node
/* 23/12/2026 — «خلطةُ المخطط»: خطواتٌ عشوائية من كل مسارات الكتابة معاً على الكود الحيّ (الفحص الأولي · التحديد المتعدد · نافذة السن · حذف الجلسات · اعتماد خيار)
   فوق قاعدةٍ وهمية تطبّق قيودَ teeth_status وزنادَه الحقيقيين. بعد كل خطوة: الذاكرةُ = القاعدة (علاجاً وحالةً وتشخيصاً) · لا رفضَ من القاعدة · لا دميةَ
   ولا علاجَ سنخ على سنٍّ قائم · لا علاجاتِ على سنٍّ مفقود · لا رسمَ مخطّطاً بلا جلسة · جلساتُ الدفعة بعدد وحداتها. طلبُ المالك: «راجع الإجراءات… وتأكد».
   --self-test: كلُّ طفرةٍ يجب أن تعضّ · --seed=N --rounds=N لجولةٍ أطول. */
let jsdomOk = true; try { require.resolve('jsdom'); } catch (e) { jsdomOk = false; }
if (!jsdomOk) { console.warn('⚠️  jsdom غائبة — تخطّي مثبت خلطة المخطط (npm install jsdom --no-save)'); process.exit(0); }
const fs = require('fs'), path = require('path'); process.chdir(path.join(__dirname, '..'));
const { boot, T, LIVE } = require('./dom-smoke/chart-modes-boot.js');
const arg = (n, d) => +((process.argv.find(a => a.startsWith('--' + n + '=')) || '').split('=')[1] || d);
const X=(id,n,tp,c,o)=>Object.assign(T(id,n,tp,c,true),o||{});
const TX=[X('bx','جسر','bridge','prosthodontics'),X('imp','زراعة','implant','implantology'),X('ext','قلع٢','extraction','surgical'),X('cr','تاج٢','crown_full','prosthodontics'),X('f1','حشوة١','crown','restorative'),X('f2','حشوة٢','crown','restorative'),X('rct','لبية','root','endodontics'),X('xray','أشعة','whole','diagnostic'),X('pulp','بتر لب','whole','pediatric',{pulpotomy:true}),X('wh','سن كامل','whole','surgical'),X('sock','ضماد سنخ','whole','surgical',{post_extraction:true}),X('ven','فينير','crown','prosth_cosmetic',{resto_kind:'veneer'}),X('onl','Onlay','crown','prosth_cosmetic',{resto_kind:'onlay'}),X('inl','Inlay','crown','prosth_cosmetic',{resto_kind:'inlay'}),X('po','وتد','root','endodontics',{root_post:'fiber'}),X('svc','إعادة إلصاق','arch','prosthodontics',{bridge_svc:true})];
let seed = 1; const rnd=n=>{seed=(seed*1103515245+12345)&0x7fffffff;return (seed>>8)%n;}, pick=a=>a[rnd(a.length)];
async function walk(over, sd, N) { seed = sd; const PD = over['pp-dental.js'] || LIVE['pp-dental.js'];
 const w=await boot(Object.assign({}, over, {'pp-dental.js':PD.replace('  // Context special action (shown','  window.__allowed=_allowed.map(function(x){return x.id;});\n  // Context special action (shown')})); w.eval(fs.readFileSync('pp-bridge-svc.js','utf8')); const $=i=>w.document.getElementById(i), tick=m=>new Promise(f=>setTimeout(f,m||0));
 w.eval('loadTreatmentsFromSupabase=function(){return Promise.resolve();};syncPaymentStatus=function(){return Promise.resolve();};labsPlanOk=function(){return true;};renderTeeth=function(){};renderStats=function(){};renderSessions=renderRecentSessions=renderTimeline=renderInfo=function(){};window._rowLbl=function(){return "";};');
 TX.forEach(t=>w.TREATMENTS.push(t)); let ans=()=>true; w.SyDialog={confirm:()=>Promise.resolve(ans()),choose:()=>Promise.resolve(null),alert:()=>Promise.resolve()};
 const PH=over['patient-profile.html']||LIVE['patient-profile.html'],a0=PH.indexOf('async function _delSession_inner('),a1=PH.indexOf('\n}\n',a0)+3; w.eval('window._delX='+PH.slice(a0,a1).replace('async function _delSession_inner','async function')+';');
 const did=w.eval('currentUser.id'),pid=w.eval('patientId');
 const mem=()=>w.eval(`Object.keys(teethMap).map(function(n){return Object.keys(teethMap[n]).filter(function(k){return k.charAt(0)!=='_'&&teethMap[n][k];}).map(function(k){return n+'/'+k+'='+teethMap[n][k]+':'+((teethMap[n].__status||{})[k]||'completed');}).join(' ');}).filter(Boolean).join(' ').split(' ').sort().join(' ')`);
 const db=()=>w.__DB.teeth_status.map(x=>`${x.tooth_num}/${x.surface}=${x.treatment_key}:${x.status}`).sort().join(' ');
 const dxm=()=>w.eval(`Object.keys(teethDx).map(function(n){return Object.keys(teethDx[n]).map(function(k){return n+'/'+k+'{'+teethDx[n][k]+'}';}).join(' ');}).filter(Boolean).join(' ').split(' ').filter(Boolean).sort().join(' ')`);
 const dxd=()=>w.__DB.teeth_status.filter(x=>x.dx_key).map(x=>`${x.tooth_num}/${x.surface}{${x.dx_key}}`).sort().join(' ');
 const fam=s=>/^[MODBLIV]+$/.test(s)?'c':/^(R[123])+$/.test(s)?'r':/^(P[123])+$/.test(s)?'p':'';
 const inv=()=>{ const by={}; w.__DB.teeth_status.forEach(x=>(by[x.tooth_num]=by[x.tooth_num]||[]).push(x)); const out=[];
  if (w.__DB.teeth_status.some(x => x.treatment_key === 'xray' && /completed|planned/.test(x.status))) out.push('xray drawn');
  for(const n in by){const R=by[n],W=R.find(x=>x.surface==='WHOLE'),ex=W&&/ext/.test(W.treatment_key),land=ex&&W.status!=='planned'&&W.status!=='referred'; if(ex&&!land)R.filter(x=>/^(PONTIC|SOCKET|SPACER)$/.test(x.surface)&&x.status!=='planned').forEach(x=>out.push('not-planned over open extraction '+n+' '+x.surface+':'+x.status));   /* قرار المالك 23/12/2026 */
   if(R.some(x=>x.surface==='PONTIC')&&!ex)out.push('pontic standing '+n);
   if(R.some(x=>x.surface==='SOCKET')&&!ex)out.push('socket standing '+n);
   if(land&&R.some(x=>!/^(WHOLE|PONTIC|SOCKET|SPACER|DENTURE)$/.test(x.surface)))out.push('rows on missing '+n+' '+R.map(x=>x.surface+':'+x.treatment_key+':'+x.status));
   if(W&&W.treatment_key==='imp'&&R.length>1)out.push('implant+rows '+n+R.map(x=>x.surface));
}
  const S=w.__DB.ledger_sessions; w.__DB.teeth_status.forEach(x=>{ if(x.surface==='PONTIC'||x.surface==='SPACER')return; if((x.status==='planned')&&!S.some(q=>String(q.tooth_num||'').split(',').indexOf(String(x.tooth_num))>-1))out.push('planned-no-session '+x.tooth_num+' '+x.surface+':'+x.treatment_key); });
  /* مراجعة حذف الجلسة: منجزٌ مرسوم لا جلسةَ له (القلعُ مستثنى: السنُّ مفقود) — النوافذُ بخطوة الحذف تُجاب «نعم» */
  w.__DB.teeth_status.forEach(x=>{ if(x.status!=='completed'||/^ext/.test(x.treatment_key)||x.surface==='SOCKET')return; if(!S.some(q=>(q.status||'completed')==='completed'&&String(q.tooth_num||'').split(',').indexOf(String(x.tooth_num))>-1&&(q.treatment_key===x.treatment_key)))out.push('completed-no-session '+x.tooth_num+' '+x.surface+':'+x.treatment_key); });
  return out; };
 const TT=[34,35,36,37,11,21,75],SF=['M','O','D','B','L','R1','R2','WHOLE'],FX=(n,s)=>(s==='O'&&/^[1-8][1-3]$/.test(String(n))?'I':(s==='R2'&&n<30&&n!==26?'R1':s)),ST=['completed','planned','existing_other','existing_current','condition','referred'],bad={}; let steps=0,saves=0;
 let focus=0; const pickT=()=>(rnd(2)?focus:pick(TT));   /* نصفُ خطوات الجولة على سنٍّ واحد — تراكبُ الأسطح والتشخيصات يُختبر دائماً لا بحظّ البذرة */
 const note=(k,tr)=>{(bad[k]=bad[k]||[]).push(tr);};
 /* خطوتان مرسومتان قبل العشوائي (مراجعة 23/12/2026): طفرتاهما كانتا «تعضّان» ببذرةٍ يتعثّر بها الكودُ السليم نفسه */
 const fix=(rows,ses)=>{ w.__DB.teeth_status=[];w.__DB.ledger_sessions=[];w.__DBERR=[];w.eval('teethMap={};sessions=[];window.teethDx={};teethDx=window.teethDx;');
  rows.forEach(([n,sf,k,st,dx])=>{ w.__DB.teeth_status.push({doctor_id:did,patient_id:pid,tooth_num:String(n),surface:sf,treatment_key:k,status:st,provider_id:null,review_at:null,dx_key:dx||null,unit_id:null}); w.__f=[String(n),sf,k,st,dx||''];
   w.eval("(function(f){var m=teethMap[f[0]]=teethMap[f[0]]||{};m[f[1]]=f[2];(m.__status=m.__status||{})[f[1]]=f[3];if(f[4])dxSet(f[0],f[1],f[4]);})(window.__f)"); });
  ses.forEach(x=>{ const q=Object.assign({id:'f'+(++w.__SID),doctor_id:did,patient_id:pid,cost:0,type:x.treatment_key,date:'2026-12-01'},x); w.__DB.ledger_sessions.push(q); w.__pre=JSON.stringify(q); w.eval('sessions.push(JSON.parse(window.__pre))'); }); };
 const chk=(k,want)=>{ if(w.__DBERR.length)note('dberr '+k,w.__DBERR.splice(0)[0]); if(mem()!==db())note('mem≠db '+k,mem()+' | '+db()); if(dxm()!==dxd())note('dx '+k,dxm()+' | '+dxd()); if(!want.test(db()))note('directed '+k,db()); };
 fix([[36,'MOD','f1','existing_other']],[]); await w.toggleExamMode(); w.examSetStatus('existing_other'); w.examPick('f2'); await w.examStamp(36,'O'); await w.toggleExamMode(); chk('MOD−O',/36\/MD=f1:existing_other 36\/O=f2:existing_other/);
 fix([[36,'M','f1','planned','M:cond-caries']],[{tooth_num:'36',surface:'M',treatment_key:'f1',status:'planned'}]); w.toggleBatchMode(); await tick(); w.batchSetStatus('completed'); w.batchPickTx('f2'); w.batchToggleAt(36,'M'); w.batchToggleAt(36,'O'); w.batchApply(); $('toothDate').value='2026-12-23'; $('toothCost').value='1'; ans=()=>true; await w.saveToothTreatment(); await tick(4); w.closeModal('toothModal'); chk('M+O',/36\/MO=f2:completed/);
 for(let r=0;r<N;r++){ if(w.eval('window.__examMode'))await w.toggleExamMode(); if(w.eval('window.__batchMode'))w.toggleBatchMode(); w.closeModal('toothModal');
  w.__DB.teeth_status=[];w.__DB.ledger_sessions=[];w.__DBERR=[];focus=pick(TT);w.eval('teethMap={};sessions=[];window.teethDx={};teethDx=window.teethDx;');let tr=[],prev=new Set();
  /* بدايةُ الجولة: جسرٌ على قلعٍ مخطّط · جسرٌ على قلعٍ منجز · علاجُ سنخ على مقلوع · مخططٌ فارغ */
  const st0 = [null, ['planned', 'planned', 'bx'], ['completed', 'completed', 'bx'], ['completed', 'planned', 'bx'], ['completed', 'completed', 'sock']][rnd(5)];
  if (st0) { const put = (n, sf, k, st, u) => { w.__DB.teeth_status.push({ doctor_id: did, patient_id: pid, tooth_num: String(n), surface: sf, treatment_key: k, status: st, provider_id: null, review_at: null, dx_key: null, unit_id: u || null });
      w.eval(`(function(){ var m = teethMap['${n}'] = teethMap['${n}'] || {}; m['${sf}'] = '${k}'; (m.__status = m.__status || {})['${sf}'] = '${st}'; ${u ? `(m.__unit = m.__unit || {})['${sf}'] = '${u}';` : ''} })()`); };
    const ses = (n, k, st, sf) => { const x = { id: 'p' + (++w.__SID), doctor_id: did, patient_id: pid, tooth_num: n, surface: sf || 'WHOLE', treatment_key: k, status: st, cost: 0, type: k, date: '2026-12-01' }; w.__DB.ledger_sessions.push(x); w.__pre = JSON.stringify(x); w.eval('sessions.push(JSON.parse(window.__pre))'); };
    put(36, 'WHOLE', 'ext', st0[0]); ses('36', 'ext', st0[0]);
    if (st0[2] === 'bx') { put(35, 'WHOLE', 'bx', st0[1], 'u1'); put(36, 'PONTIC', 'bx', st0[1], 'u1'); put(37, 'WHOLE', 'bx', st0[1], 'u1'); ses('37,36,35', 'bx', st0[1]); } else { put(36, 'SOCKET', 'sock', st0[1]); ses('36', 'sock', st0[1], 'SOCKET'); }
    tr.push('بداية: قلع 36 ' + st0[0] + ' + ' + st0[2] + ' ' + st0[1]); }
  for(let i=0;i<10;i++){ const mode=pick(['exam','exam','batch','batch','win','win','del','del']); let d=''; w.__TOASTS.length=0; const s0=w.__DB.ledger_sessions.length;
   try{
   if(mode==='exam'){ if(!w.eval('window.__examMode')){await w.toggleExamMode();} w.examSetStatus(pick(['existing_other','existing_current','condition'])); const k=pick(['f1','f2','rct','cr','ven','onl','inl','po','ext','imp','bx','sock','pulp','cond-caries','cond-fracture']); w.examPick(k); const n=pickT(),s=FX(n,pick(SF)); d=`exam ${w.eval('examStatus')} ${k} ${n}/${s}`; if(rnd(6)===0){d+=' +undo';await w.examStamp(n,s);await w.examUndo();}else await w.examStamp(n,s); await w.toggleExamMode(); }
   else if(mode==='batch'){ w.toggleBatchMode(); await tick(); const st=pick(['completed','planned','existing_other']),k=pick(['f1','f2','rct','cr','ven','onl','po','ext','imp','bx','xray','wh','pulp','svc']); w.batchSetStatus(st);w.batchPickTx(k); const c=[]; for(let q=0;q<1+rnd(4);q++){const n=pickT(),s=FX(n,pick(SF));c.push(n+'/'+s);w.batchToggleAt(n,s);} const u=w._batchMergedUnits().length; d=`batch ${st} ${k} ${c}`; if(u){w.batchApply(); if($('toothModal').classList.contains('open')){$('toothDate').value='2026-12-23';$('toothCost').value='100';ans=()=>rnd(5)>0;await w.saveToothTreatment();ans=()=>true;await tick(4); const add=w.__DB.ledger_sessions.length-s0; const fin=w.__TOASTS.some(x=>/^✅/.test(x)); if(fin&&st!=='existing_other'&&add!==u)note('batch sessions '+add+'≠'+u,tr.concat(d).join(' > ')); if(st==='existing_other'&&k!=='svc'&&add)note('doc made sessions',d); saves++;}} if(w.eval('window.__batchMode'))w.toggleBatchMode(); w.closeModal('toothModal'); }
   else if(mode==='win'){ const n=pickT(),s=FX(n,pick(SF)),k=pick(['f1','f2','rct','cr','ven','onl','po','ext','imp','bx','sock','xray','pulp']),st=pick(ST); d=`win ${st} ${k} ${n}/${s}`; await w.openToothModal(n,s); if(w.eval('window.__allowed').indexOf(k)>-1){ w.pickToothTreatment(k,w.getTreatment(k).name); if($('toothStep2').style.display!=='none'){w.pickStatus(st);$('toothDate').value='2026-12-23';$('toothCost').value='50';await w.saveToothTreatment();await tick(4);saves++;} } else d+=' (not offered)'; w.closeModal('toothModal'); }
   else { ans = () => (rnd(5), true); const ss = w.eval('sessions'); if (ss.length) { const x = ss[rnd(ss.length)], sk = rnd(2) && x.status === 'planned'; d = `del ${x.treatment_key}:${x.status} ${x.tooth_num}/${x.surface}`;
     if (sk) { d += ' (adopt)'; const near = String(x.tooth_num || '').split(','), L = ss.filter(q => q === x || (q.status === 'planned' && String(q.tooth_num || '').split(',').some(z => near.includes(z)))).map(q => q.id); if (rnd(2)) L.reverse(); for (const id of L) await w._delX(id, { skipConfirm: true }); }
     else await w._delX(x.id); await tick(2); } }
   }catch(e){note('throw '+e.message.slice(0,90),tr.concat(d).join(' > '));}
   if(!d)continue; tr.push(d); steps++;
   if(w.__DBERR.length){note('dberr '+w.__DBERR.splice(0)[0].slice(0,60),tr.join(' > '));}
   if(mem()!==db()){note('mem≠db after '+mode,tr.join(' > ')+'\n      M '+mem()+'\n      D '+db());break;}
   if(dxm()!==dxd()){note('dx mem≠db after '+mode,tr.join(' > ')+'\n      M '+dxm()+'\n      D '+dxd());break;}
   const v=inv().filter(x=>!prev.has(x)); if(v.length){note(v[0].split(' ').slice(0,2).join(' ')+' after '+mode,tr.join(' > ')+'\n      '+v.join(' ; '));inv().forEach(x=>prev.add(x));}
  } }
 (w.__ERRORS || []).slice(0, 3).forEach(e => note('js ' + String(e).slice(0, 120), '')); w.close(); return { bad, steps, saves };
}
(async () => {
  const S = arg('seed', 31337), N = arg('rounds', 80), r = await walk({}, S, N), ks = Object.keys(r.bad);
  ks.forEach(k => console.log('  ✗ ' + k + ' ×' + r.bad[k].length + '\n    ' + r.bad[k].sort((a, b) => a.length - b.length)[0]));
  if (ks.length || r.saves < N * 2) { console.log(`⛔ prove-chart-mix: ${r.steps} خطوة · ${ks.length} خلل · ${r.saves} حفظاً`); process.exit(1); }
  if (!process.argv.includes('--self-test')) { console.log(`✅ prove-chart-mix: ${r.steps} خطوة عشوائية بلا خلل (${r.saves} حفظاً)`); process.exit(0); }
  const PM = 'pp-modules.js', PD = 'pp-dental.js', PH = 'patient-profile.html', MUT = [
    ['planned extraction outlives its session', PH, " && !isExtractionPlanned(sess.tooth_num) && !!(isBridgeKey(_smX.PONTIC)", " && !!(isBridgeKey(_smX.PONTIC)"],
    ['deleted extraction leaves a standing pontic', PH, ' || _siteKeepsExtraction)) {', ')) {'],
    ['planned extraction deleted from under a bridge', PH, "if (_onP) { showToast(", "if (false) { showToast("],
    ['socket treatment on an abutment', PM, "    if (t.post_extraction === true) return { ok: false, msg: '🦷 علاج موقع القلع يُسجَّل على سن مقلوع' };\n    if (typeof wholeRowHolder", "    if (typeof wholeRowHolder"],
    ['merged surface keeps its diagnosis in memory', PD, "      dxSet(num, _dk, null);", "      "],
    ['x-ray draws', PD, "return (t.category || '') === 'diagnostic' || t.id === 'xray' || /أشعة/.test(t.name || '');", 'return false;'],
    ['existing extraction keeps the tooth rows', PD, "    x = await wipeToothAfterExtraction(num, patientId); if (x) carry", "    x = ''; if (x) carry"],
    ['composite code out of order', PM, "buildCompositeCode(parts) :", "parts.slice().reverse().join('') :"]
  ];
  let bit = 0; const alive = [];
  for (const [name, f, a, b] of MUT) {
    if (LIVE[f].split(a).length !== 2) { alive.push(name + ' (المرساة ليست فريدة/غائبة)'); continue; }
    const o = { [f]: LIVE[f].replace(a, () => b) }; let hit = false;
    for (const sd of [S, 7777777, 424242, 55501234]) { const m = await walk(o, sd, N); if (Object.keys(m.bad).length) { hit = true; break; } }
    if (hit) bit++; else alive.push(name);
  }
  console.log(alive.length ? `  طفراتٌ نجت: ${alive.join(' · ')}\n⛔ prove-chart-mix: ${bit}/${MUT.length}` : `✅ prove-chart-mix: ${r.steps} خطوة عشوائية بلا خلل · ${bit}/${MUT.length} طفرة تعضّ`);
  process.exit(alive.length ? 1 : 0);
})();
