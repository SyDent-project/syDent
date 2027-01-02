/* ═══ pp-dental.js — SyDent decomposition extraction #9 ═══
 * محرّك مخطط الأسنان الكامل + المعالجة الإقليمية + سجل الزرعة.
 * نُقل بايت-بايت بست قصّات من patient-profile.html (commit 3de7072):
 * D1a 3327-3427 · D1b 3453-5606 · D1c 5678-6007 · D1d 6155-7057 · D2 7290-8526 · D3 12342-12576.
 * الجيوب المستبقاة inline عمداً: جذوع الربط DOM (dentition/tip/occ/status-filter IIFEs)،
 * جذعا exam/batch (سابقة الاستخراجين ٣/٤)، بلوك history كاملاً، وجيب flags/escapeHtml (مرايا G/F).
 * تعريفات صرفة + var حالة — صفر تنفيذ top-level. تُحمَّل بالـ<head> بعد pp-clinical.js. */
/* ── حالةُ وحدةِ الجسر/حافظ المسافة (تصريحٌ صريح) ──────────────────────────
   كان الاسمان يُنشآن كـ**عالميّين ضمنيّين** بالإسناد داخل persistSpecialTreatment
   (السطران 4081 و4147) ويُعاد تصفيرهما دفاعياً بـpp-modules.js. يعمل بالوضع
   غير الصارم لكنه ينكسر تحت 'use strict'، ولا يراه أي محلّلٍ ساكن — وهو الصنف
   نفسه الذي أوصل باغاً إلى المستخدم مرّتين بطبقة الأدمن (حارس النطاقات، 5 آب).

   ⚠️ التصريح **بلا قيمة ابتدائية** عمداً: `var x;` لا يدوس ربطاً قائماً، بينما
   `var x = null;` كان سيدوس تصفير pp-modules.js لو سبق تحميلَه. والأثر الدلالي
   صفر: القراءات كلها داخل persistSpecialTreatment بعد إسنادها مباشرةً، وsave
   ToothTreatment تحجبهما بمتغيّرين محليّين من _sp — فلا تتغيّر قيمةٌ ولا مسار.

   لم يُنقَلا إلى نطاق persistSpecialTreatment المحلي رغم أنه الأنظف: ذلك تغييرٌ
   دلاليّ حقيقيّ بطبقةٍ مالية، وهذا التصريح يحقّق الغرض (صرامة + قابلية تحليل)
   بمخاطرةٍ صفر. */
var bridgeUnitForLedger, spacerUnitForLedger;

/* ── TOOTH CHART ──
   Clinician-facing orientation: quadrants 1 (11-18) and 4 (41-48) render on the
   LEFT half, quadrants 2/3 on the RIGHT. The rows are laid out RTL, so the array
   order is reversed relative to the visual order (array[0] → rightmost). */
var UPPER_T = [28,27,26,25,24,23,22,21,11,12,13,14,15,16,17,18];
var LOWER_T = [38,37,36,35,34,33,32,31,41,42,43,44,45,46,47,48];

/* ═══════════════ Primary / mixed dentition (additive) ═══════════════
   FDI primary 51-85. Stored per-patient in patients.dentition_mode +
   patients.primary_teeth (Migration 56 — both nullable → graceful). The chart
   engine below reads activeUpper()/activeLower() instead of the raw permanent
   arches, so primary & mixed render with no other changes. */
var UPPER_P = [65,64,63,62,61, 51,52,53,54,55];
var LOWER_P = [75,74,73,72,71, 81,82,83,84,85];
/* ═══ السنُّ الزائد كسنٍّ مستقل (ج1 · قرارُ المالك 23 ت٢ 2026 · docs/SUPERNUMERARY.md) ═══════════════
   يحلّ محلَّ الخيار أ (v580: حالةٌ على السن المجاور بسطح SXM/SXD — أُزيل مع M226). الرمزُ الداخلي
   tooth_num = مضيف × 10 + موضع (3 خانات ⇒ لا يتصادم مع FDI): 1 الفراغُ الإنسي للمضيف · 2 وراء آخر سن
   بالربع · 3 دهليزي · 4 حنكي/لساني. فراغٌ واحد = رمزٌ واحد: الفراغُ بين سنّين بالربع نفسه «إنسيُّ الأبعد
   عن الخط الناصف»، والخطُّ الناصف 111 (11|21) · 411 (41|31) · 511 · 811. لا 51–82: تلك بـFDI الأسنانُ
   اللبنية. وجودُه صفٌّ بـteeth_status على السطح المحجوز SN (نمط DENTURE: خريطةٌ مستقلة supMap لا
   teethMap)، وكلُّ ما عداه (حشوات · لبية · تاج · قلع · حالات · جلسات) كأي سن على رمزه. الشكلُ شكلُ
   المضيف بحجمٍ أصغر: كلُّ دوال الشكل تمرّ بـsupMorph. */
var SUP_SURFACE = 'SN', SUP_KEY = 'sup-present', SUP_SCALE = 0.7;
function supValidHost(h){ h = parseInt(h, 10); var q = Math.floor(h / 10), p = h % 10; return (q >= 1 && q <= 4 && p >= 1 && p <= 8) || (q >= 5 && q <= 8 && p >= 1 && p <= 5); }
/* رمزٌ قانونيٌّ فقط: الخطُّ الناصف بربعه الأيمن (111 لا 211) · «وراء آخر سن» لآخر الربع وحده (x8 · لبني x5) */
function isSupTooth(num){
  if (num === null || num === undefined || num === '' || !/^\d{3}$/.test(String(num))) return false;
  var n = parseInt(num, 10), h = Math.floor(n / 10), p = n % 10, hq = Math.floor(h / 10), hp = h % 10;
  if (p < 1 || p > 4 || !supValidHost(h)) return false;
  if (p === 1 && hp === 1 && (hq === 2 || hq === 3 || hq === 6 || hq === 7)) return false;
  if (p === 2 && hp !== (hq >= 5 ? 5 : 8)) return false;
  return true;
}
function supHost(num){ return Math.floor(parseInt(num, 10) / 10); }
function supPos(num){ return parseInt(num, 10) % 10; }
/* الرقمُ الذي تُقرأ منه هندسةُ السن (المضيف للزائد) — دوالُّ الشكل وحدها */
function supMorph(num){ return isSupTooth(num) ? supHost(num) : num; }
function isPrimaryTooth(num){ num = supMorph(num); var q = Math.floor(parseInt(num,10)/10); return q >= 5 && q <= 8; }
function normQuad(num){ num = supMorph(num); var q = Math.floor(parseInt(num,10)/10); return (q >= 5 && q <= 8) ? q - 4 : q; }
function isFlippable(num){ if (isSupTooth(num)) return false; var p = parseInt(num,10) % 10; return p >= 1 && p <= 5; }
function primaryOf(permNum){ return parseInt(permNum,10) + 40; }
function permOf(num){ num = parseInt(num,10); return num >= 51 ? num - 40 : num; }
function defaultMixedFlips(){ var f = {}; [13,14,15,23,24,25,33,34,35,43,44,45].forEach(function(p){ f[p] = 'primary'; }); return f; }
var flipState = {};                     // { permPosition: 'primary' } — mixed only
var dentitionMode = 'permanent';        // 'permanent' | 'primary' | 'mixed'
function mapMixed(permArch){ return permArch.map(function(pn){ return (isFlippable(pn) && flipState[pn] === 'primary') ? primaryOf(pn) : pn; }); }
function activeUpper(){ return dentitionMode === 'primary' ? UPPER_P : dentitionMode === 'mixed' ? mapMixed(UPPER_T) : UPPER_T; }
function activeLower(){ return dentitionMode === 'primary' ? LOWER_P : dentitionMode === 'mixed' ? mapMixed(LOWER_T) : LOWER_T; }
function archOf(num){
  num = parseInt(num,10);
  var au = activeUpper(), al = activeLower();
  if (au.indexOf(num) >= 0) return au;
  if (al.indexOf(num) >= 0) return al;
  if (UPPER_T.indexOf(num) >= 0) return UPPER_T;
  if (LOWER_T.indexOf(num) >= 0) return LOWER_T;
  if (UPPER_P.indexOf(num) >= 0) return UPPER_P;
  if (LOWER_P.indexOf(num) >= 0) return LOWER_P;
  var qn = normQuad(num); return (qn === 1 || qn === 2) ? au : al;
}
/* Click a tooth NUMBER in mixed mode → flip that position primary↔permanent. */
function toggleToothDentition(num){
  if (isSupTooth(num)) return;   /* ج1: رقمُ السن الزائد «+» لا يبدّل التسنين */
  num = parseInt(num,10);
  if (!isFlippable(num)) { if (typeof showToast === 'function') showToast('السن ' + toothRef(num) + ' رحى دائمة — لا يوجد لها سن لبني مقابل'); return; }
  var pp = permOf(num);
  if (flipState[pp] === 'primary') delete flipState[pp]; else flipState[pp] = 'primary';
  renderTeeth(); saveDentitionState();
}
/* Persist dentition to the patient row (graceful if Migration 56 not applied yet). */
async function saveDentitionState(){
  if (!patient) return;
  // M141-ب: وضعُ القراءة — تبديلُ الإطباق عرضٌ محلّي بلا حفظ (ولا تنبيه: ليس فعلَ كتابةٍ مقصوداً)
  if (window.SyDentSub && window.SyDentSub.isReadOnly()) return;
  var pt = (dentitionMode === 'mixed')
    ? JSON.stringify(Object.keys(flipState).filter(function(k){ return flipState[k] === 'primary'; }).map(function(k){ return primaryOf(k); }))
    : null;
  var _was = { m: patient.dentition_mode, t: patient.primary_teeth };
  patient.dentition_mode = dentitionMode; patient.primary_teeth = pt;
  try {
    var r = await window.sb.from('patients').update({ dentition_mode: dentitionMode, primary_teeth: pt })
      .eq('id', patientId).eq('doctor_id', currentUser.id);
    if (!(r && r.error) && window.logAudit && (_was.m !== patient.dentition_mode || _was.t !== pt)) {
      var _nm = { permanent: 'دائمة', primary: 'لبنية', mixed: 'مختلطة' }, _tx = function (m, t) { var l = []; try { l = JSON.parse(t || '[]') || []; } catch (e) {} return (_nm[m] || 'حسب العمر') + (m === 'mixed' ? ' (لبنية: ' + (l.join('، ') || 'لا شيء') + ')' : ''); };
      window.logAudit('chart.dentition', { entityType: 'patient', entityId: patientId, patientId: patientId, patientName: patient.name || '',
        description: 'أسنان المخطط: \u2068' + _tx(_was.m, _was.t) + '\u2069 ← \u2068' + _tx(patient.dentition_mode, pt) + '\u2069', oldValue: { mode: _was.m || null, primary: _was.t || null }, newValue: { mode: dentitionMode, primary: pt } });
    }
  } catch (e) { /* graceful: columns added by Migration 56 */ }
}
/* Load saved dentition, or derive a default from the patient's age. */
function loadDentitionState(){
  if (!patient) return;
  var m = patient.dentition_mode;
  if (m === 'permanent' || m === 'primary' || m === 'mixed') {
    dentitionMode = m; flipState = {};
    if (m === 'mixed') {
      var arr = []; try { arr = JSON.parse(patient.primary_teeth || '[]') || []; } catch (e) { arr = []; }
      if (arr.length) arr.forEach(function(n){ flipState[permOf(n)] = 'primary'; });
      else flipState = defaultMixedFlips();
    }
  } else {
    var age = (patient.dob && typeof calcAge === 'function') ? parseInt(calcAge(patient.dob),10) : NaN;
    if (!isNaN(age) && age <= 6) { dentitionMode = 'primary'; flipState = {}; }
    else if (!isNaN(age) && age <= 12) { dentitionMode = 'mixed'; flipState = defaultMixedFlips(); }
    else { dentitionMode = 'permanent'; flipState = {}; }
  }
  var jw = document.getElementById('jawWrap'); if (jw) jw.setAttribute('data-dent', dentitionMode);
  // Adults in permanent dentition don't need the primary/mixed toggle — hide it and offer a
  // small "show options" link instead (escape hatch for the rare retained-primary or
  // young-adult-ortho case, so nobody is ever locked out). Still shown outright for children,
  // unknown age, or anyone already in mixed/primary. No data change either way.
  var _dseg = document.getElementById('dentSeg');
  var _dshow = document.getElementById('dentSegShow');
  if (_dseg) {
    var _ADULT_DENT_AGE = 16;   // age ≥ this hides the toggle (adjustable)
    var _dage = (patient.dob && typeof calcAge === 'function') ? parseInt(calcAge(patient.dob), 10) : NaN;
    var _dhide = !isNaN(_dage) && _dage >= _ADULT_DENT_AGE && dentitionMode === 'permanent';
    _dseg.style.display = _dhide ? 'none' : '';
    if (_dshow) _dshow.style.display = _dhide ? 'block' : 'none';
  }
  syncDentSeg();
}
function syncDentSeg(){
  var seg = document.getElementById('dentSeg');
  if (seg) { var bs = seg.querySelectorAll('button'); for (var i=0;i<bs.length;i++) bs[i].classList.toggle('active', bs[i].getAttribute('data-dent') === dentitionMode); }
  var h = document.getElementById('mixHint'); if (h) h.style.display = (dentitionMode === 'mixed') ? 'block' : 'none';
}
/* Escape hatch: reveal the dentition toggle for an adult whose segment was auto-hidden
   (e.g. a retained primary tooth, or a young adult still in active ortho). Stays visible
   for the rest of the session; re-collapses on next load if mode is still permanent. */
function showDentSeg(){
  var s = document.getElementById('dentSeg'); if (s) s.style.display = '';
  var b = document.getElementById('dentSegShow'); if (b) b.style.display = 'none';
}

/* ─── D1b ─── */



/* ═══════════════ Orthodontics overlay (reads the live `sessions`) ═══════════════
   A regional ortho session = a ledger_sessions row with tooth_num null whose
   `type` (treatment name) matches a TREATMENTS entry of category 'orthodontics'.
   Scope: arch 'U'/'L', quadrant 'UR/UL/LR/LL', or mouth (both null = both arches).
   Brackets + archwire are drawn inside buildTooth (gated on orthoColorForArch) —
   defining these functions activates that previously-dormant code. */
function orthoTreatmentNames(){
  var m = {};
  if (typeof TREATMENTS !== 'undefined' && TREATMENTS) {
    for (var i=0;i<TREATMENTS.length;i++){
      var t = TREATMENTS[i];
      // Robust: an orthodontics treatment by category OR by name/key (so a clinic
      // that left the category as 'أخرى' on a "تقويم" treatment still renders it).
      var isOrtho = ((t.category || '') === 'orthodontics') || /تقويم|ortho/i.test((t.id || '') + ' ' + (t.name || ''));
      if (isOrtho) m[t.name] = t;
    }
  }
  return m;
}
/* Fixed appliance (default) → brackets + archwire. Removable → labial bow only,
   no brackets. Detected by name/key so custom names ("تقويم متحرك") also work. */
function orthoIsRemovable(tr){
  if (!tr) return false;
  if (tr.__orthRemovable !== undefined) return !!tr.__orthRemovable;   // ج6: the open ortho file decides the appliance
  return /متحرك|removable|removeable/i.test((tr.id || '') + ' ' + (tr.name || ''));
}
function orthoForArch(isUpper){
  if (typeof orthChartHidden === 'function' && orthChartHidden()) return null;   // ج6: «إخفاء التقويم» — the drawing only, the data stay
  return orthoForArchRaw(isUpper);
}
function orthoForArchRaw(isUpper){
  // E: the historical view reconstructs teeth_status only — today's ortho
  // sessions must not overlay a past chart. One guard here hides wires AND banner.
  if (window.__historyMode) return null;
  // ج6: an active ortho file governs the drawn appliance (drawn even before its session is recorded) — undefined = no file, sessions draw as before
  var __ft = (typeof orthChartFileTr === 'function') ? orthChartFileTr(isUpper) : undefined;
  if (__ft !== undefined) return __ft;
  if (typeof sessions === 'undefined' || !sessions || !sessions.length) return null;
  var names = orthoTreatmentNames(), side = isUpper ? 'U' : 'L';
  for (var i=0;i<sessions.length;i++){
    var s = sessions[i];
    if (s.tooth_num) continue;                                       // regional rows only
    if (s.status && s.status !== 'completed' && s.status !== 'planned') continue;
    var tr = names[s.type]; if (!tr) continue;                       // an orthodontics treatment
    if (typeof orthSessionDrawn === 'function' && !orthSessionDrawn(s)) continue;   // M245: the ortho file says the appliance is off (retention · finished · stopped)
    var covers = (!s.quadrant && !s.arch) ? true                     // mouth → both arches
               : s.arch ? (s.arch === side)                          // arch 'U' / 'L'
               : s.quadrant ? (String(s.quadrant).charAt(0) === side) // quadrant 'U*' / 'L*'
               : false;
    if (covers) return tr;
  }
  return null;
}
function orthoColorForArch(isUpper){ var t = orthoForArch(isUpper); return t ? (t.fill || '#0284c7') : null; }
function orthoNameForArch(isUpper){ var t = orthoForArchRaw(isUpper); return t ? t.name : null; }   // ج6: the chip stays while the drawing is hidden
/* Slim active-ortho banner above the chart. Called at the end of renderTeeth. */
function renderOrthoOverlay(){
  var bar = document.getElementById('orthoBanner'); if (!bar) return;
  var _ut = orthoForArchRaw(true), _lt = orthoForArchRaw(false);
  var u = _ut ? _ut.name : null, uc = _ut ? (_ut.fill || '#0284c7') : null, um = orthoMonthsForArch(true);
  var l = _lt ? _lt.name : null, lc = _lt ? (_lt.fill || '#0284c7') : null, lm = orthoMonthsForArch(false);
  function esc(x){ return (typeof escapeHtml === 'function') ? escapeHtml(x) : x; }
  // ج6: each part in its own node — the treatment name is clinic text (skipped), the area and months translate
  function chip(nm,col,area,mo){ return '<span class="ortho-chip" style="color:'+col+';background:'+col+'1a;border-color:'+col+'55;"><span data-i18n-skip>'+esc(nm)+'</span><span>·</span><span>'+area+'</span>'+(mo?'<span>·</span><bdi dir="ltr">'+mo+'</bdi><span>شهر</span>':'')+'</span>'; }
  var items = [];
  if (u && l && u === l) items.push(chip(u, uc, 'الفكان', um||lm));
  else { if (u) items.push(chip(u, uc, 'الفك العلوي', um)); if (l) items.push(chip(l, lc, 'الفك السفلي', lm)); }
  var fileChip = (typeof orthBannerChip === 'function') ? orthBannerChip() : '';   // M245: the open ortho file — a shortcut to its tab
  if (fileChip) items.push(fileChip);
  if ((u || l) && typeof orthChartToggleHtml === 'function') items.push(orthChartToggleHtml());   // ج6: show/hide the drawing
  bar.innerHTML = items.join('');
  bar.style.display = items.length ? 'flex' : 'none';
  if (typeof orthChartSchedule === 'function') orthChartSchedule();   // ج6: the elastics layer, after layout
}
function rebuildToothMaps() {
  var fills = {'': '#e8d5b0'}, strokes = {'': '#b8956a'}, labels = {};
  /* v430: مكتبةُ الحالات تُحقن أولاً — صفُّ كتالوجٍ بنفس المفتاح يبقى الأقوى (يدهسها) */
  if (typeof COND_LIBRARY !== 'undefined') {
    for (var _ci=0; _ci<COND_LIBRARY.length; _ci++) {
      var _cd = COND_LIBRARY[_ci];
      fills[_cd.id] = _cd.fill; strokes[_cd.id] = _cd.stroke; labels[_cd.id] = _cd.label;
    }
  }
  for (var i=0; i<TREATMENTS.length; i++) {
    var t = TREATMENTS[i];
    fills[t.id]   = t.fill;
    strokes[t.id] = t.stroke;
    labels[t.id]  = t.label;
  }
  return { fill: fills, stroke: strokes, label: labels };
}
/* ⚠ الجذع المُستبقى: var _T = rebuildToothMaps() + T_FILL/T_STROKE/T_LABEL نُقلا عائدَين إلى patient-profile.html (موضع marker D1b) — تنفيذ top-level كان ينهار هنا قبل إعلان TREATMENTS فيُسقط الملف كاملاً */

/* Anterior teeth (incisors + canines) use Incisal Edge instead of Occlusal */
var ANTERIOR_TEETH = [11,12,13,21,22,23,31,32,33,41,42,43];
// Positional: positions 1-3 (central, lateral, canine) are anterior in EVERY
// quadrant — covers permanent (11-13…) AND primary (51-53…) with one rule.
function isAnterior(num){ num = supMorph(num); var p = parseInt(num,10) % 10; return p >= 1 && p <= 3; }

/* Surface labels in Arabic */
var SURFACE_LABELS = {
  'O': 'إطباقي',
  'I': 'قاطع',
  'M': 'إنسي',
  'D': 'وحشي',
  'B': 'دهليزي',
  'L': 'لساني',
  'V': 'لثوي',
  'R1': 'جذر 1',
  'R2': 'جذر 2',
  'R3': 'جذر 3',
  'WHOLE': 'السن كاملاً',
  'CROWN_FULL': 'التاج كامل',
  'BRIDGE': 'جسر',
  'PONTIC': 'سن وهمي (جسر)',
  'SPACER': 'حافظ مسافة',
  'SOCKET': 'موقع القلع',
  'FURC': 'بين الجذور',   /* M314: خانةُ تشخيص «إصابة مفترق الجذور» */
  'VENEER': 'الوجه الدهليزي كاملاً'   /* M287: الفينير */
};

/* ── COMPOSITE SURFACE SUPPORT (multi-surface restorations, e.g. MOD) ──
 * A single restoration can span several crown surfaces (MO, OD, MOD, MODBL…),
 * exactly how dentists classify restorations clinically (a MOD composite is ONE
 * restoration, ONE fee, ONE ledger session). The composite is stored as a SINGLE
 * surface code (e.g. 'MOD') on teeth_status / ledger_sessions — `surface` stays a
 * pure clinical LABEL with zero financial effect (FIFO / splitIsEarned / identity
 * tests A–E never read it). Single-surface codes remain valid and unchanged.
 *
 * Canonical order (matches the DB CHECK regex ^M?[OI]?D?B?L?V?$): M → O/I → D → B → L → V.
 * O and I share the central slot (O = posterior occlusal, I = anterior incisal). */
var SURFACE_ORDER = { M:1, O:2, I:2, D:3, B:4, L:5, V:6 };
/* Multi-character codes that are NOT composite crown surfaces (whole-tooth / crown / roots). */
var SPECIAL_SURFACE_CODES = ['WHOLE','PONTIC','CROWN_FULL','BRIDGE','R1','R2','R3','VENEER'];

/* True only for a multi-surface crown code (e.g. 'MOD'); false for single codes,
   roots (R1-R3) and the whole-tooth/crown special codes above. */
function isCompositeSurfaceCode(code){
  if (!code || code.length < 2) return false;
  if (SPECIAL_SURFACE_CODES.indexOf(code) !== -1) return false;
  return /^[MODBLIV]+$/.test(code);
}

/* Build a canonical-ordered composite code from a set of single surface letters.
   Dedupes + sorts by SURFACE_ORDER so MOD / DOM / OMD all normalize to 'MOD'. */
function buildCompositeCode(letters){
  var uniq = [];
  for (var i=0;i<(letters||[]).length;i++){ if (uniq.indexOf(letters[i])===-1) uniq.push(letters[i]); }
  uniq.sort(function(a,b){ return (SURFACE_ORDER[a]||99)-(SURFACE_ORDER[b]||99); });
  return uniq.join('');
}

/* ── COMPOSITE ROOT SUPPORT (multi-root endo, e.g. molar RCT on all canals) ──
 * Mirrors the composite crown-surface pattern (MOD) 1:1: a single root treatment
 * can span several roots and is stored as ONE composite code ('R1R2', 'R1R2R3')
 * on teeth_status / ledger_sessions — ONE row, ONE fee (a molar root canal is ONE
 * clinical procedure). `surface` remains a pure clinical LABEL with zero financial
 * effect. Single codes (R1/R2/R3) stay valid and unchanged (full back-compat).
 * DB CHECK widened by Migration 78 to accept R1R2 / R1R3 / R2R3 / R1R2R3. */

/* True for ANY root code — single ('R1') or composite ('R1R2R3'). */
function isRootCode(code){ return typeof code === 'string' && /^(R[123]){1,3}$/.test(code); }

/* True only for a MULTI-root composite code ('R1R2'…), false for single R codes. */
function isCompositeRootCode(code){ return isRootCode(code) && code.length > 2; }

/* Split a root code into its single-root parts: 'R1R2' → ['R1','R2']. */
function rootCodeParts(code){ return isRootCode(code) ? (code.match(/R[123]/g) || []) : []; }

/* ═══ v831 (M233): وتد الجذر (فايبر · برغي) — قرار المالك 29 ت٢ 2026 بعد مراجعة Open Dental (PostBU) · CareStack
   (Post and Pin) · Denticon (Pins) · SoftDent · Dentally.
   علاجٌ جذري (target_part='root') موسومٌ بـtreatments.root_post ('fiber' | 'screw')، وصفُّه على المخطط **مستقل** عن صفّ
   القناة: سطوحٌ محجوزة P1/P2/P3 (ومركّباتها) بمحاذاة R1/R2/R3 حرفاً بحرف ⇒ الوتدُ لا يدوس المعالجة اللبية (المخطّط صفٌّ
   واحد لكل سطح — بلاغ السن 36 بـv260)، وإزالتُه لا تمسّها. النافذةُ وشرائحُها تبقى تتكلّم بالجذور (R)، والتحويلُ إلى P
   عند الكتابة فقط (postStoreSurface). صفوفُ ما قبل M233 (وتدٌ على R) تُرسم بالشكل الجديد وتُزال بزرّها كما هي. */
function isPostCode(code){ return typeof code === 'string' && /^(P[123]){1,3}$/.test(code); }
function isCompositePostCode(code){ return isPostCode(code) && code.length > 2; }
function postCodeParts(code){ return isPostCode(code) ? (code.match(/P[123]/g) || []) : []; }
function postToRoot(code){ return String(code).replace(/P/g, 'R'); }
function rootToPost(code){ return String(code).replace(/R/g, 'P'); }
function postKindOf(key){ var t = key ? getTreatment(key) : null; var k = t && t.root_post; return (k === 'fiber' || k === 'screw') ? k : null; }
function isPostTreatmentKey(key){ return !!postKindOf(key); }
/* ═══ M287: الفينير (مباشر · غير مباشر) — قرار المالك 21/12/2026 بعد مراجعة Open Dental (Paint Type) · SoftDent (زرّ Veneer)
   · Denticon (الوجه الدهليزي) · CDT (D2960 بالكرسي · D2961 مخبري) والبروتوتايب المرسوم بهذا المحرك.
   علاجُ سطح تاج (target_part='crown') موسومٌ بـtreatments.resto_kind='veneer'، وصفُّه على السطح المحجوز VENEER (الوجه
   الدهليزي كاملاً) **بجانب** صفوف الأسطح ⇒ لا يدوس حشوةً ولا تدوسه. يُرسم الوجهُ كلُّه بالمنظور الدهليزي وشريطاً دهليزياً
   بعرض السن بالإطباقي. للأسنان الأمامية والضواحك الدائمة وحدها (نطاقُ الفينير السريري)؛ التاجُ الكامل يحلّ محلّه. */
var VENEER_SURFACE = 'VENEER';
function isVeneerTreatment(t){ return !!t && t.resto_kind === 'veneer' && (t.target_part || 'crown') === 'crown'; }
function isVeneerKey(key){ return key ? isVeneerTreatment(getTreatment(key)) : false; }
/* سنٌّ دائم من 1 إلى 5 بربعه (أمامي أو ضاحك)، لا سنٌّ زائد */
function veneerSiteOk(num){
  if (typeof isSupTooth === 'function' && isSupTooth(num)) return false;
  var n = parseInt(num, 10); if (isNaN(n)) return false;
  var q = Math.floor(n / 10), p = n % 10;
  return q >= 1 && q <= 4 && p >= 1 && p <= 5;
}
/* سببُ رفض الفينير على هذا السن ('' = مقبول) — مسندٌ واحد للنافذة والفحص الأولي والتحديد المتعدد */
function veneerRefusal(num, t){
  if (!isVeneerTreatment(t)) return '';
  if (!veneerSiteOk(num)) return 'الفينير للأسنان الأمامية والضواحك الدائمة فقط';
  if (typeof isBridgeAbut === 'function' && isBridgeAbut(num)) return 'السن دعامة جسر — الفينير لا يوضع عليه';
  var sm = teethMap[String(num)] || {}, st = sm.__status || {};
  var cf = sm.CROWN_FULL || (sm.WHOLE && (getTreatment(sm.WHOLE) || {}).target_part === 'crown_full' ? sm.WHOLE : null);
  var cfSf = sm.CROWN_FULL ? 'CROWN_FULL' : 'WHOLE';
  if (cf && (st[cfSf] || 'completed') !== 'planned') return 'على السن تاجٌ كامل — الفينير لا يوضع فوقه';
  return '';
}
/* الأسطحُ التي يغطّيها الفينير المنجز: الدهليزي واللثوي وحدهما أو معاً (B · V · BV) */
function isVeneerFaceCode(k){ return k === 'B' || k === 'V' || k === 'BV'; }
/* ═══ M289: Inlay و Onlay — قرار المالك 21/12/2026 (الجولة الثانية بعد الفينير) بعد مراجعة Open Dental (Paint Type) · CDT
   (D2510–D2664: بحسب المادة وعدد الأسطح، والـOnlay = تغطيةُ حدبة) والبروتوتايب المرسوم بهذا المحرك.
   علاجا سطح تاج عاديان (أسطحٌ مفردة أو مركّبة: MO · MOD · MODL…) موسومان بـtreatments.resto_kind = 'inlay' | 'onlay'.
   الوسمُ يعطيهما: الحصرَ بالأسنان الخلفية الدائمة · وللـOnlay حدبةً يغطيها دائماً (الدهليزي B أو اللساني L) تُضاف تلقائياً
   (الحدبةُ الوظيفية: الحنكية للعلوي، الدهليزية للسفلي) ويُمنع نزعُ آخرها · ورسمَه الخاص: الحدبةُ بعرض السن.
   إطارُ المخبر (حدٌّ داكن حول الترميم المنجز/القائم) لكل علاج سطح تاجٍ مخبري، موسوماً أو لا. */
function restoKindOf(t){ var k = t && t.resto_kind; return ((k === 'inlay' || k === 'onlay') && (t.target_part || 'crown') === 'crown') ? k : ''; }
function isInlayOnlayTreatment(t){ return !!restoKindOf(t); }
function isOnlayTreatment(t){ return restoKindOf(t) === 'onlay'; }
function isOnlayKey(key){ return key ? isOnlayTreatment(getTreatment(key)) : false; }
/* سنٌّ دائم خلفي (ضاحك أو رحى: 4 إلى 8 بربعه)، لا سنٌّ زائد */
function inlayOnlaySiteOk(num){
  if (typeof isSupTooth === 'function' && isSupTooth(num)) return false;
  var n = parseInt(num, 10); if (isNaN(n)) return false;
  var q = Math.floor(n / 10), p = n % 10;
  return q >= 1 && q <= 4 && p >= 4 && p <= 8;
}
/* سببُ رفض الـInlay/Onlay على هذا السن ('' = مقبول) — مسندٌ واحد للنافذة والفحص الأولي والتحديد المتعدد */
function inlayOnlayRefusal(num, t){
  if (!isInlayOnlayTreatment(t)) return '';
  if (!inlayOnlaySiteOk(num)) return 'الـ Inlay والـ Onlay للضواحك والأرحاء الدائمة فقط';
  return '';
}
/* الحدبةُ الوظيفية: الحنكية (L) للفك العلوي، الدهليزية (B) للسفلي */
function onlayCuspOf(num){ var q = Math.floor(parseInt(num, 10) / 10); return (q === 1 || q === 2) ? 'L' : 'B'; }
/* سطحُ الـOnlay: يحوي حدبةً (B أو L) وإلا تُضاف الحدبةُ الوظيفية. غيرُ سطوح التاج تمرّ كما هي. */
function onlaySurfaceCode(num, code){
  code = String(code || '');
  if (!/^[MODBLV]+$/.test(code) || /[BL]/.test(code)) return code;
  return buildCompositeCode(code.split('').concat([onlayCuspOf(num)]));
}
/* علاجُ سطح تاجٍ مخبري (أو Inlay/Onlay) ⇒ إطارُ المخبر بالرسم. الفينير له رسمُه الخاص. */
function isLabSurfaceKey(tk){
  var t = tk ? getTreatment(tk) : null;
  if (!t || (t.target_part || 'crown') !== 'crown' || isVeneerTreatment(t)) return false;
  return isInlayOnlayTreatment(t) || t.needs_lab === true;
}
/* سطحُ التخزين: وتدٌ على جذرٍ (R…) ⇒ سطحُ الوتد المقابل (P…)؛ غيرُه كما هو. */
function postStoreSurface(key, surface){ return (isPostTreatmentKey(key) && isRootCode(surface)) ? rootToPost(surface) : surface; }
/* صفوفُ السن التي تحمل وتداً: على P (الجديد) أو على R (ما قبل M233). */
function postRowsOf(sm){
  var out = [];
  for (var k in (sm || {})) { if (k.charAt(0) === '_' || !sm[k]) continue; if ((isPostCode(k) || isRootCode(k)) && isPostTreatmentKey(sm[k])) out.push(k); }
  return out.sort();
}
/* الصفُّ الذي يحمل وتدَ جذرٍ بعينه (rk = 'R1'…): المفردُ يفوز ثم أولُ مركّبٍ يحويه (مرآةُ قاعدة الجذور)، والجديدُ قبل القديم. */
function postRowForRoot(sm, rk){
  if (!sm) return null;
  var fams = [rootToPost(rk), rk];
  for (var f = 0; f < fams.length; f++) {
    var one = fams[f];
    if (sm[one] && isPostTreatmentKey(sm[one])) return one;
    for (var k in sm) { if (k.charAt(0) === '_' || !sm[k] || k.length <= 2) continue; if ((isPostCode(k) || isRootCode(k)) && k.charAt(0) === one.charAt(0) && k.indexOf(one) !== -1 && isPostTreatmentKey(sm[k])) return k; }
  }
  return null;
}
function postStatusOf(sm, pk){ return (sm && sm.__status && sm.__status[pk]) || 'completed'; }
/* الجذرُ الافتراضي للوتد: الأعرضُ والأقوم قناةً — الحنكي علوياً (R3 بالأرحاء · R2 بالضاحك الأول)، الوحشي بالأرحاء السفلية (R2). */
function postDefaultRoot(num){
  var c = rootsCount(parseInt(supMorph(num), 10));
  return c === 3 ? 'R3' : (c === 2 ? 'R2' : 'R1');
}
/* رسمُ الوتد داخل الجذر — فايبر: قضيبٌ أملس مستدقّ بألياف طولية حتى نحو ثلثَي القناة · برغي: جسمٌ مسنَّن أقصر برأسٍ عريض
   مشقوق. يبرز قليلاً داخل التاج (القلب). اللونُ للعلاج والحالةُ بالشكل (txPathAttrs — قاعدة v595). r = جذرُ toothAnatomy. */
function postDrawSvg(r, kind, st, fill, stroke, pid){
  if (!r || r.canalTopCx === undefined) return '';
  var top = r.canalTop, len = r.canalBot - r.canalTop;
  var L = (kind === 'screw') ? 0.46 : 0.62;                 /* عمقُ الوتد من طول القناة */
  var hh = (kind === 'screw') ? 10.5 : 11;                  /* ما يبرز داخل التاج */
  /* مركزُ القناة عند عمق الوتد — نفسُ منحني القناة المرسومة ببنّاء السن */
  function xAt(f){ var lo = 0, hi = 1, s = 0.5, i, y; for (i = 0; i < 22; i++) { s = (lo + hi) / 2; y = 3*(1-s)*(1-s)*s*0.40 + 3*(1-s)*s*s*0.78 + s*s*s; if (y < f) lo = s; else hi = s; }
    return r.canalTopCx + (r.canalApexCx - r.canalTopCx) * (3*s*s - 2*s*s*s); }
  var x0 = r.canalTopCx, y1 = top + len * L, x1 = xAt(L * (len - 5) / len);
  var sl = (x1 - x0) / (y1 - top);                           /* ميلُ المحور */
  var xh = x0 - sl * hh, yh = top - hh;                      /* قمّةُ الوتد داخل التاج */
  var wT = Math.max(2.3, Math.min(4.4, (r.canalTopW || 8) * 0.17)), wB = wT * (kind === 'screw' ? 0.5 : 0.62);
  var pa = txPathAttrs(st, fill, stroke, pid, 0.96), attrs = pa.attrs;
  if (attrs.indexOf('stroke=') === -1) attrs += ' stroke="' + stroke + '" stroke-width="0.7"';
  var solid = (st === 'completed' || st === 'existing_current' || st === 'existing_other' || st === 'existing');
  var f1 = function(v){ return v.toFixed(1); };
  var out = pa.defs, d;
  /* خلفيةٌ محايدة تحت تهشير المخطّط فلا تختلط خطوطُه بلون القناة تحته */
  var back = (st === 'planned') ? function(dd){ return '<path d="' + dd + '" fill="#f1e6cb" pointer-events="none"></path>'; } : function(){ return ''; };
  if (kind === 'screw') {
    var pitch = 4.4, yS = top + 1.5, n = Math.max(3, Math.floor((y1 - 3 - yS) / pitch)), i, rt = [], lf = [];
    for (i = 0; i <= n; i++) {
      var f = i / n, y = yS + (y1 - 3 - yS) * f, w = wT + (wB - wT) * f, cx = x0 + sl * (y - top);
      rt.push(f1(cx + w + 1.5) + ' ' + f1(y)); if (i < n) rt.push(f1(cx + w * 0.98 - 0.2) + ' ' + f1(y + pitch * 0.62));
      lf.unshift(f1(cx - w - 1.5) + ' ' + f1(y)); if (i < n) lf.unshift(f1(cx - w * 0.98 + 0.2) + ' ' + f1(y + pitch * 0.62));
    }
    var hw = wT * 2.05, hY = yh, hB = yh + 6.2, cxH = (xh + x0 - sl * (hh - 6.2)) / 2;
    d = 'M ' + f1(x0 - wT) + ' ' + f1(yS) + ' L ' + f1(x0 - sl*(hh-6.2) - wT) + ' ' + f1(hB)
      + ' L ' + f1(cxH - hw) + ' ' + f1(hB) + ' Q ' + f1(cxH - hw - 0.8) + ' ' + f1((hY + hB) / 2) + ' ' + f1(cxH - hw + 1.2) + ' ' + f1(hY)
      + ' L ' + f1(cxH + hw - 1.2) + ' ' + f1(hY) + ' Q ' + f1(cxH + hw + 0.8) + ' ' + f1((hY + hB) / 2) + ' ' + f1(cxH + hw) + ' ' + f1(hB)
      + ' L ' + f1(x0 - sl*(hh-6.2) + wT) + ' ' + f1(hB) + ' L ' + f1(x0 + wT) + ' ' + f1(yS)
      + ' L ' + rt.join(' L ') + ' L ' + f1(x1) + ' ' + f1(y1 + 1.5) + ' L ' + lf.join(' L ') + ' Z';
    out += back(d) + '<path class="tx-post tx-post-screw" d="' + d + '" ' + attrs + ' stroke-linejoin="round" pointer-events="none"></path>';
    /* شقُّ الرأس + لمعةُ المعدن */
    out += '<path d="M ' + f1(cxH) + ' ' + f1(hY - 0.2) + ' L ' + f1(cxH) + ' ' + f1(hY + 3.2) + '" stroke="' + stroke + '" stroke-width="1.3" stroke-linecap="round" fill="none" pointer-events="none"></path>';
    if (solid) out += '<path d="M ' + f1(x0 - wT * 0.35) + ' ' + f1(yS + 1) + ' L ' + f1(x1 - wB * 0.2) + ' ' + f1(y1 - 5) + '" stroke="#ffffff" stroke-opacity="0.55" stroke-width="0.9" stroke-linecap="round" fill="none" pointer-events="none"></path>';
  } else {
    d = 'M ' + f1(xh - wT) + ' ' + f1(yh + 2.2) + ' Q ' + f1(xh) + ' ' + f1(yh - 2) + ' ' + f1(xh + wT) + ' ' + f1(yh + 2.2)
      + ' L ' + f1(x1 + wB) + ' ' + f1(y1 - 2) + ' Q ' + f1(x1) + ' ' + f1(y1 + 2.2) + ' ' + f1(x1 - wB) + ' ' + f1(y1 - 2) + ' Z';
    out += back(d) + '<path class="tx-post tx-post-fiber" d="' + d + '" ' + attrs + ' stroke-linejoin="round" pointer-events="none"></path>';
    /* أليافٌ طولية */
    if (solid) [-0.38, 0.38].forEach(function(k){
      out += '<path d="M ' + f1(xh + wT * k) + ' ' + f1(yh + 3) + ' L ' + f1(x1 + wB * k) + ' ' + f1(y1 - 3) + '" stroke="#ffffff" stroke-opacity="0.7" stroke-width="0.65" stroke-linecap="round" fill="none" pointer-events="none"></path>';
    });
  }
  return out;
}
/* أيقونةُ الوتد بشكله (الدليل · أزرارُ النافذة · صفحةُ العلاجات تحمل مرآتَها) */
function postIconSvg(kind, fill, stroke, size){
  var r = { canalTopCx: 12, canalApexCx: 12, canalTop: 12, canalBot: 44, canalTopW: 20 };
  return '<svg class="tx-post-ico" width="' + Math.round(size * 0.62) + '" height="' + size + '" viewBox="2 -4 20 40" style="vertical-align:middle;margin-left:3px;overflow:visible;" aria-hidden="true">'
       + postDrawSvg(r, kind, 'completed', fill, stroke, 'lgp' + kind) + '</svg>';
}

/* Build a canonical-ordered composite root code from an array of single R codes.
   Dedupes + sorts (R1 < R2 < R3) so ['R2','R1'] and ['R1','R2'] both → 'R1R2'. */
function buildRootComposite(parts){
  var uniq = [];
  for (var i=0;i<(parts||[]).length;i++){ if (uniq.indexOf(parts[i])===-1) uniq.push(parts[i]); }
  uniq.sort();   // 'R1' < 'R2' < 'R3' lexicographically
  return uniq.join('');
}

/* ANATOMICAL root name for a SINGLE root key on a given tooth (FDI number).
   Mapping matches the SVG geometry comments exactly (R1=MB etc.):
   - 1-rooted teeth              → 'الجذر' (no numbering — the only root)
   - lower molars (perm+primary) → R1=الإنسي، R2=الوحشي
   - upper 1st premolar (14/24)  → R1=الدهليزي، R2=الحنكي
   - upper molars (perm+primary) → R1=الدهليزي الإنسي، R2=الدهليزي الوحشي، R3=الحنكي
   Falls back to the generic 'جذر N' for out-of-range keys (legacy defense). */
function rootLabelFor(rk, num){
  if (isPostCode(rk)) rk = postToRoot(rk);   /* v831: منطقةُ الوتد هي جذرُه */
  var generic = (typeof SURFACE_LABELS !== 'undefined' && SURFACE_LABELS[rk]) || rk;
  if (!isRootCode(rk) || rk.length !== 2) return generic;
  var n = parseInt(supMorph(num), 10);
  if (!n || typeof rootsCount !== 'function') return generic;
  var count = rootsCount(n);
  if (parseInt(rk.charAt(1), 10) > count) return generic;   // legacy defense: R3 on a 2-root tooth
  if (count === 1) return 'الجذر';
  var quad = Math.floor(n / 10);
  var quadN = (quad >= 5 && quad <= 8) ? quad - 4 : quad;
  var isUpper = (quadN === 1 || quadN === 2);
  if (count === 2) {
    if (isUpper) return rk === 'R1' ? 'الجذر الدهليزي' : 'الجذر الحنكي';       // 14/24
    return rk === 'R1' ? 'الجذر الإنسي' : 'الجذر الوحشي';                      // lower molars
  }
  if (count === 3) {                                                            // upper molars
    if (rk === 'R1') return 'الجذر الدهليزي الإنسي';
    if (rk === 'R2') return 'الجذر الدهليزي الوحشي';
    return 'الجذر الحنكي';
  }
  return generic;
}

/* Area label for ANY root code (single or composite) — used by modal titles,
   toasts, removal confirms and ledger descriptions. 'R1R2' on 36 →
   'الجذر الإنسي + الجذر الوحشي'. */
function rootAreaLabelFor(code, num){
  if (isPostCode(code)) code = postToRoot(code);   /* v831 */
  var parts = rootCodeParts(code);
  if (!parts.length) return code;
  if (parts.length === 1) return rootLabelFor(parts[0], num);
  if (typeof rootsCount === 'function' && parseInt(num,10) && parts.length === rootsCount(parseInt(num,10)))
    return 'كل الجذور';
  var out = [];
  for (var i=0;i<parts.length;i++) out.push(rootLabelFor(parts[i], num));
  return out.join(' + ');
}

/* RENDER RESOLVER: which treatment_key should COLOR a single crown region on a
   tooth, accounting for composite codes. An explicit single-surface row wins;
   otherwise the first composite code that includes this region letter colors it.
   (After composite-save subsumption cleanup, real overlaps don't occur — this is
   the safety net.) Returns the treatment_key or null. */

/* ═══ v595: الحالةُ تُرسم على الإجراء نفسه (قرار المالك 10 ت١ 2026 بعد مراجعة Open Dental · Dentrix Ascend · Sensei · Curve · Cloud 9):
   اللونُ للمادة/العلاج كما كان، والحالةُ بالشكل على كل سطحٍ وجذرٍ وتاجٍ بالمنظرين —
   منجز = تعبئةٌ صلبة · مخطط = تهشيرٌ مائل + إطار · موجود/عيادتنا = تعبئةٌ أفتح · موجود/عيادة أخرى = أفتح + إطارٌ متقطّع ·
   محوَّل = إطارٌ منقّط بلا تعبئة. حلّ محلّ تعتيم السن كله (opacity على الخلية) الذي كان يبهت التشريحَ السليم
   ولا يميّز سطحاً منجزاً عن مخططٍ على السن نفسه. الحالةُ السريرية لا تمرّ من هنا (رمزٌ لا طلاء — v434). */
function txStatusOf(sm, key){
  if (!sm) return 'completed';
  var st = sm.__status || {};
  /* v601 (مراجعة): نفسُ ترتيب قراءة العلاج (effectiveSurfaceTreatment / حلقة الجذر المركّب) — صفُّ السطح
     المفرد يفوز بحالته (أو «منجز» إن كان صفّاً قديماً بلا حالة)، ثم أولُ مركّبٍ بالخريطة يحوي الحرف. */
  if (sm[key]) return st[key] || 'completed';
  for (var k in sm) { if (k === '__status' || !sm[k]) continue; if ((isCompositeSurfaceCode(k) || isCompositeRootCode(k)) && k.indexOf(key) !== -1) return st[k] || 'completed'; }
  return st[key] || 'completed';
}
/* v601: حالةُ الوهمي — PONTIC، أو WHOLE على بيانات الجسر القديمة؛ الوهميُّ بين دعامتين بلا صفّ خاص يتبع «منجز» */
function txPonticStatus(sm){
  if (!sm) return 'completed';
  var st = sm.__status || {};
  if (sm.PONTIC) return st.PONTIC || 'completed';
  if (isBridgeKey(sm.WHOLE)) return st.WHOLE || 'completed';
  return 'completed';
}
function txPaint(st, fill, stroke, pid){
  stroke = stroke || fill;
  if (st === 'planned')          return { defs: '<pattern id="' + pid + '" width="5" height="5" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width="2.2" height="5" fill="' + fill + '"/></pattern>', fill: 'url(#' + pid + ')', fo: 0.95, stroke: stroke, sw: 1.7, dash: '' };
  if (st === 'referred')         return { defs: '', fill: fill, fo: 0.12, stroke: stroke, sw: 1.7, dash: '1.6 2.4' };
  if (st === 'existing_current') return { defs: '', fill: fill, fo: 0.55, stroke: null, sw: 0, dash: '' };
  if (st === 'existing_other' || st === 'existing') return { defs: '', fill: fill, fo: 0.38, stroke: stroke, sw: 1.2, dash: '2.2 2' };
  return { defs: '', fill: fill, fo: SURFACE_FILL_OPACITY, stroke: null, sw: 0, dash: '' };
}
function txRectSvg(x, y, w, h, p, clip, extra){
  return (p.defs ? '<defs>' + p.defs + '</defs>' : '')
    + '<rect ' + (extra || '') + ' x="' + x + '" y="' + y + '" width="' + w + '" height="' + h + '" rx="2" ry="2" fill="' + p.fill + '" fill-opacity="' + p.fo + '"'
    + (p.stroke ? ' stroke="' + p.stroke + '" stroke-width="' + p.sw + '"' + (p.dash ? ' stroke-dasharray="' + p.dash + '"' : '') : '')
    + (clip ? ' clip-path="url(#' + clip + ')"' : '') + ' pointer-events="none"></rect>';
}
/* إطارُ «السن كاملاً» وتعبئةُ التاج الكامل والقناة يأخذان الشكلَ نفسه بسمات الـpath */
function txPathAttrs(st, fill, stroke, pid, baseFo){
  var p = txPaint(st, fill, stroke, pid);
  if (st === 'planned') return { defs: '<defs>' + p.defs + '</defs>', attrs: 'fill="' + p.fill + '" fill-opacity="' + Math.min(0.95, baseFo + 0.3) + '" stroke="' + stroke + '" stroke-width="1.4"' };
  if (st === 'referred') return { defs: '', attrs: 'fill="' + fill + '" fill-opacity="0.12" stroke="' + stroke + '" stroke-width="1.4" stroke-dasharray="1.6 2.4"' };
  if (st === 'existing_current') return { defs: '', attrs: 'fill="' + fill + '" fill-opacity="' + (baseFo * 0.65).toFixed(2) + '"' };
  if (st === 'existing_other' || st === 'existing') return { defs: '', attrs: 'fill="' + fill + '" fill-opacity="' + (baseFo * 0.45).toFixed(2) + '" stroke="' + stroke + '" stroke-width="1" stroke-dasharray="2.2 2"' };
  return { defs: '', attrs: 'fill="' + fill + '" fill-opacity="' + baseFo + '"' };
}
function txRingDash(st){ return st === 'planned' ? ' stroke-dasharray="5 3"' : (st === 'referred' ? ' stroke-dasharray="1.6 2.4"' : ((st === 'existing_other' || st === 'existing') ? ' stroke-dasharray="2.2 2"' : '')); }

/* ═══ v605 (M179 · قرار المالك «ابدا» 11 ت١ 2026، بعد مراجعة Dentrix Ascend · Open Dental): التشخيصُ يبقى تحت العلاج.
   صفُّ teeth_status واحدٌ لكل سطح ⇒ حشوةٌ مخطّطة على «تسوس» كانت تمحو التشخيص. الآن زنادُ القاعدة
   (trg_teeth_status_dx) يحفظه بعمود dx_key «سطح:حالة[,سطح:حالة]» على صفّ العلاج، والعميلُ يعكسه بذاكرة
   window.teethDx (منفصلةٌ عن teethMap عمداً — حلقاتُ teethMap كثيرةٌ ولا تتخطّى كلُّها مفاتيحَ __meta).
   مخطّط/محوَّل ⇒ رمزُ الحالة يُرسم فوق التهشير + «التشخيص: …» بالتلميح · منجز/موجود ⇒ «عولج: …» بلا رمز ·
   إزالةُ العلاج عن سطحه ⇒ تعود الحالة (لا «سليم») · الجلسةُ تحمل «سبب العلاج». */
function dxMapOf(num){ var m = window.teethDx; return (m && m[String(num)]) || {}; }
/* v610: زوجٌ بعلامة «!» قبل مفتاح الحالة = **ملاحظةٌ على العلاج** (كسرُ حشوة · نخرٌ ثانوي…): حالةٌ جديدة سُجّلت على
   سطحٍ يحمل علاجاً منجزاً/قائماً — تبقى معلّقةً فوقه (رمزٌ على الترميم و«ملاحظة: …» بالتلميح) حتى يُخطَّط علاجٌ
   بديل فتنتقل إليه سبباً («التشخيص: …»). الزوجُ العادي = «عولج». التخزينُ بعمود dx_key نفسه بلا Migration،
   وزنادُ M179 لا يقرأ محتواه، والتاريخُ ينسخه كما هو. */
function dxPairs(str){
  if (!str) return [];
  return String(str).split(',').map(function(p){
    var i = p.indexOf(':'); if (i <= 0) return null;
    var k = p.slice(i + 1), pend = k.charAt(0) === '!';
    return { sf: p.slice(0, i), key: pend ? k.slice(1) : k, pending: pend };
  }).filter(function(x){ return x && isConditionKey(x.key); });
}
function dxJoin(pairs){
  var seen = {}, out = [];
  (pairs || []).forEach(function(p){ if (!p || !p.sf || !isConditionKey(p.key)) return; var k = p.sf + ':' + p.key; if (!seen[k]) { seen[k] = 1; out.push(p.sf + ':' + (p.pending ? '!' : '') + p.key); } });
  return out.join(',');
}
/* الملاحظاتُ تصير تشخيصاً حين يحملها علاجٌ جديد (الصفُّ الجديد هو علاجُها) */
function dxPromote(pairs){ return (pairs || []).map(function(p){ return { sf: p.sf, key: p.key, pending: false }; }); }
function dxNotesOf(num, surface){ return dxOf(num, surface).filter(function(p){ return p.pending; }); }
function dxOf(num, surface){ return dxPairs(dxMapOf(num)[surface]); }
function dxSet(num, surface, str){
  var tn = String(num), m = window.teethDx || (window.teethDx = {});
  if (str) { (m[tn] || (m[tn] = {}))[surface] = str; }
  else if (m[tn]) { delete m[tn][surface]; if (!Object.keys(m[tn]).length) delete m[tn]; }
}
/* «تسوس» أو «تسوس (إطباقي) · تآكل (إنسي)» حين يختلف سطحُ الحالة عن سطح العلاج (المركّب) */
function dxNames(num, surface, pairs){
  var order = [], by = {};
  (pairs || []).forEach(function(p){ if (!by[p.key]) { by[p.key] = []; order.push(p.key); } if (by[p.key].indexOf(p.sf) < 0) by[p.key].push(p.sf); });
  return order.map(function(k){ var d = getCondition(k), n = d ? d.name : k, sfs = by[k];
    if (sfs.length === 1 && sfs[0] === surface) return n;
    return n + ' — ' + dxSitesLabel(num, sfs, k); }).join(' · ');
}
function dxTipText(num, surface, st){
  if (window.__historyMode || st === 'condition') return '';   /* صفُّ الحالة نفسه لا يحمل تشخيصاً (حتى لو بقيت مرآةٌ قديمة) */
  var pairs = dxOf(num, surface); if (!pairs.length) return '';
  var pending = (st === 'planned' || st === 'referred');
  if (pending) return ' <span class="dx-tip" style="font-size:11px;">· التشخيص: ' + escapeHtml(dxNames(num, surface, pairs)) + '</span>';
  /* v610: منجز/قائم ⇒ «عولج: …» للأزواج العادية و«ملاحظة: …» للملاحظات المعلّقة فوقه */
  var done = pairs.filter(function(p){ return !p.pending; }), notes = pairs.filter(function(p){ return p.pending; }), h = '';
  if (done.length) h += ' <span class="dx-tip" style="font-size:11px;">· عولج: ' + escapeHtml(dxNames(num, surface, done)) + '</span>';
  if (notes.length) h += ' <span class="dx-tip dx-note" style="font-size:11px;color:var(--red);font-weight:700;">· ملاحظة: ' + escapeHtml(dxNames(num, surface, notes)) + '</span>';
  return h;
}
/* عرضُ الحالات للرسم: حالاتُ الخريطة + تشخيصاتٌ معلّقة تحت علاجٍ مخطّط/محوَّل حاضرٍ بالخريطة (المرشَّحة) */
function dxCondView(num, sm){
  var v = {};
  for (var k in sm) { if (k.charAt(0) === '_' || !sm[k]) continue; if (isConditionKey(sm[k])) v[k] = sm[k]; }
  if (window.__historyMode) return v;
  var dm = dxMapOf(num), st = (sm && sm.__status) || {};
  for (var c in dm) {
    if (!sm[c]) continue;
    var cs = st[c] || 'completed', pend = (cs === 'planned' || cs === 'referred');
    /* v610: تحت علاجٍ مخطّط كلُّ الأزواج تُرسم (تشخيص)؛ فوق علاجٍ منجز/قائم الملاحظاتُ «!» وحدها */
    dxPairs(dm[c]).forEach(function(p){ if ((pend || p.pending) && !v[p.sf]) v[p.sf] = p.key; });
  }
  return v;
}
/* عكسُ زناد القاعدة بالذاكرة بعد كتابةٍ ناجحة (يُستدعى قبل أن يحدّث المستدعي teethMap) */
function dxMirrorAfterWrite(row, prevKey, prevSt){
  if (!row || row.tooth_num == null || !row.surface) return;
  if (row.status === 'condition') { dxSet(row.tooth_num, row.surface, null); return; }
  if (row.dx_key) { dxSet(row.tooth_num, row.surface, row.dx_key); return; }
  if (!prevKey) { dxSet(row.tooth_num, row.surface, null); return; }
  if (prevSt === 'condition' && isConditionKey(prevKey) && prevKey !== row.treatment_key) dxSet(row.tooth_num, row.surface, row.surface + ':' + prevKey);
}
/* سطرُ «سبب العلاج» للجلسة (مخطّط/منجز) */
function dxSessionNote(num, surface, notes){
  var pairs = dxOf(num, surface); if (!pairs.length) return notes;
  var line = 'سبب العلاج: ' + dxNames(num, surface, pairs);
  return notes ? (notes + ' — ' + line) : line;
}
/* إزالةُ علاجٍ عن سطحه وهو يحمل تشخيصاً ⇒ تعود الحالاتُ على أسطحها بعد حذف الصف (pairs تُلتقط قبل الحذف).
   سطحٌ صار يحمل صفّاً آخر لا يُكتب فوقه. يعيد عدد الحالات المستعادة. */
async function dxRestoreAfterRemoval(num, carrierSurface, pairs){
  var tn = String(num), n = 0;
  dxSet(tn, carrierSurface, null);
  for (var i = 0; i < (pairs || []).length; i++) {
    var p = pairs[i];
    if ((teethMap[tn] || {})[p.sf]) continue;
    var r = await upsertTeethStatusWithFallback({ doctor_id: currentUser.id, patient_id: patientId, tooth_num: tn, surface: p.sf,
      treatment_key: p.key, status: 'condition', review_at: null }, { onConflict: 'doctor_id,patient_id,tooth_num,surface' });
    if (r.error) { console.warn('dxRestoreAfterRemoval:', r.error); continue; }
    if (!teethMap[tn]) teethMap[tn] = {};
    teethMap[tn][p.sf] = p.key;
    if (!teethMap[tn].__status) teethMap[tn].__status = {};
    teethMap[tn].__status[p.sf] = 'condition';
    if (teethMap[tn].__review) delete teethMap[tn].__review[p.sf];
    n++;
  }
  return n;
}
/* v608: القلعُ المنجز (أو القائم) يُنهي السنّ — كل صفوفه الأخرى (أسطحُ التاج والجذور والحالات)
   تُمحى من المخطط (بلاغُ المالك: سنٌّ عليه كسران قُلع وبقي الكسران بتلميحه وزرّا إزالتهما).
   حالاتُها وتشخيصاتُها تُحمل على صفّ القلع (نموذجُ v606) فيُقرأ «عولج: كسر — دهليزي · كسر — الجذر»،
   وإلغاءُ القلع يعيدها (dxRestoreAfterRemoval). التاريخُ محفوظ بزناد teeth_status_history.
   يُستثنى WHOLE (صفُّ القلع نفسه) وما بعد القلع (PONTIC/SOCKET/SPACER). يعيد dx المجموع أو ''. */
async function wipeToothAfterExtraction(num, pid) {
  var tn = String(num), sm = teethMap[tn] || {};
  var keep = { WHOLE: 1, PONTIC: 1, SOCKET: 1, SPACER: 1 };
  var del = Object.keys(sm).filter(function(k){ return k.charAt(0) !== '_' && !keep[k] && sm[k]; });
  if (!del.length) return '';
  var pairs = dxCollectSubsumed(tn, del);
  var r = await window.sb.from('teeth_status').delete()
    .eq('doctor_id', currentUser.id).eq('patient_id', pid || patientId).eq('tooth_num', tn).in('surface', del);
  if (r.error) { console.warn('wipeToothAfterExtraction:', r.error); return ''; }
  del.forEach(function(k){
    delete sm[k];
    ['__status', '__review', '__unit', '__prov'].forEach(function(b){ if (sm[b]) delete sm[b][k]; });
    dxSet(tn, k, null);
  });
  return dxJoin(pairs);
}
function isExtractionLandedStatus(st) { return st === 'completed' || st === 'existing_current' || st === 'existing_other' || st === 'existing'; }
/* v609: التاجُ الكامل (ومثبِّتُ الجسر على الدعامة) يغطّي كل أسطح التاج ⇒ صفوفُها تُمحى من المخطط كما يمحو
   المركّبُ حروفَه (v605): الحالاتُ (كسر/نخر…) دائماً وتُحمل dx على صفّ التاج («التشخيص: …» إن كان مخطّطاً،
   «عولج: …» إن أُنجز)، وعلاجاتُ الأسطح (حشوات) فقط حين يكون التاجُ منجزاً/قائماً — تاجٌ مخطّط يترك الحشواتِ
   ظاهرةً تحت تهشيره. الجذورُ (R*) ولبُّ السن لا تُمسّ. بلاغُ المالك (11 تشرين الأول 2026): تاجٌ على سنٍّ عليه
   نخرٌ «مراقبة» كان يُبقي النخرَ معروضاً تحت التاج. يعيد dx المجموع أو ''. */
async function subsumeCrownSurfaces(num, landed, pid) {
  var tn = String(num), sm = teethMap[tn] || {};
  var del = Object.keys(sm).filter(function(k){
    if (k.charAt(0) === '_' || !sm[k] || (!/^[MODBLIV]+$/.test(k) && k !== VENEER_SURFACE)) return false;   /* M287: والفينير */
    return isConditionKey(sm[k]) || landed;
  });
  if (!del.length) return '';
  var pairs = dxCollectSubsumed(tn, del);
  var r = await window.sb.from('teeth_status').delete()
    .eq('doctor_id', currentUser.id).eq('patient_id', pid || patientId).eq('tooth_num', tn).in('surface', del);
  if (r.error) { console.warn('subsumeCrownSurfaces:', r.error); return ''; }
  del.forEach(function(k){
    delete sm[k];
    ['__status', '__review', '__unit', '__prov'].forEach(function(b){ if (sm[b]) delete sm[b][k]; });
    dxSet(tn, k, null);
  });
  return dxJoin(pairs);
}
/* M287: فينيرٌ منجز/قائم ⇒ ما على الوجه الدهليزي (B · V · BV) يُمحى — الحالاتُ دائماً، الحشواتُ إن أُنجز — وتُحمل حالاتُه
   على صفّ الفينير (نمطُ التاج الكامل v609 على الوجه وحده). باقي الأسطح لا تُمسّ. */
async function subsumeVeneerFace(num, landed, pid) {
  var tn = String(num), sm = teethMap[tn] || {};
  var del = Object.keys(sm).filter(function(k){
    if (k.charAt(0) === '_' || !sm[k] || !isVeneerFaceCode(k)) return false;
    return isConditionKey(sm[k]) || landed;
  });
  if (!del.length) return '';
  var pairs = dxCollectSubsumed(tn, del);
  var r = await window.sb.from('teeth_status').delete()
    .eq('doctor_id', currentUser.id).eq('patient_id', pid || patientId).eq('tooth_num', tn).in('surface', del);
  if (r.error) { console.warn('subsumeVeneerFace:', r.error); return ''; }
  del.forEach(function(k){
    delete sm[k];
    ['__status', '__review', '__unit', '__prov'].forEach(function(b){ if (sm[b]) delete sm[b][k]; });
    dxSet(tn, k, null);
  });
  return dxJoin(pairs);
}
/* v609: الزرعةُ تمحو السنَّ كله (المسارُ القائم) — الآن تحمل حالاتِه dx على صفّها وتُصفّر مرآةَ dx الممحوّة */
function dxCollectWholeTooth(num) {
  var tn = String(num), sm = teethMap[tn] || {};
  var all = Object.keys(sm).filter(function(k){ return k.charAt(0) !== '_' && sm[k]; });
  var out = dxJoin(dxCollectSubsumed(tn, all));
  all.forEach(function(k){ dxSet(tn, k, null); });
  return out;
}
/* المركّبُ (MOD · R1R2) يمحو صفوفَ حروفه ⇒ تُجمع حالاتُها وتشخيصاتُها لتُحمل على صفّه الجديد */
function dxCollectSubsumed(num, surfaces){
  var sm = teethMap[String(num)] || {}, st = sm.__status || {}, out = [];
  (surfaces || []).forEach(function(sf){
    var k = sm[sf]; if (!k) return;
    if (isConditionKey(k) && (st[sf] || 'completed') === 'condition') out.push({ sf: sf, key: k });
    else out = out.concat(dxPromote(dxOf(num, sf)));   /* v610: ملاحظاتُ الصفّ الممحوّ تصير تشخيصَ الصفّ الجديد */
  });
  return out;
}
/* v610: تسجيلُ حالةٍ على سطحٍ يحمل علاجاً ⇒ لا يُمحى العلاج: الحالةُ تُضاف إلى dx_key صفِّه — ملاحظةً «!» إن كان
   منجزاً/قائماً، تشخيصاً عادياً إن كان مخطّطاً/محوَّلاً. الزنادُ (M179) لا يمسّ dx_key المرسل. يعيد false عند الفشل،
   وإلا true = ملاحظة / 'dx' = تشخيصٌ تحت مخطّط. */
async function dxAddNote(num, rowSurface, atSurface, condKey) {
  var tn = String(num), sm = teethMap[tn] || {}, st = (sm.__status && sm.__status[rowSurface]) || 'completed';
  var pend = !(st === 'planned' || st === 'referred');
  var pairs = dxOf(tn, rowSurface).filter(function(p){ return !(p.sf === atSurface && p.key === condKey); });
  if (!pend) pairs = dxPromote(pairs);   /* تحت علاجٍ مخطّط كلُّ ما يحمله تشخيصٌ له */
  pairs.push({ sf: atSurface, key: condKey, pending: pend });
  var str = dxJoin(pairs);
  var u = await window.sb.from('teeth_status').update({ dx_key: str })
    .eq('doctor_id', currentUser.id).eq('patient_id', patientId).eq('tooth_num', tn).eq('surface', rowSurface);
  if (u.error) { console.error('dxAddNote:', u.error); showToast('⚠️ خطأ حفظ الملاحظة: ' + u.error.message); return false; }
  dxSet(tn, rowSurface, str);
  return pend ? true : 'dx';
}
/* v610: إزالةُ ملاحظةٍ عن علاجها (زرُّ النافذة) — العلاجُ يبقى */
async function _removeDxNote_inner(num, rowSurface, atSurface, condKey) {
  if (window.SyDentLock && window.SyDentLock.isDoctorAccountInactive && window.SyDentLock.isDoctorAccountInactive()) { showToast('🔒 حسابك غير نشط — لا يمكن تعديل حالة الأسنان'); return; }
  var tn = String(num), def = getCondition(condKey);
  var pairs = dxOf(tn, rowSurface);
  if (!pairs.some(function(p){ return p.sf === atSurface && p.key === condKey; })) { showToast('⚠️ لا توجد هذه الملاحظة'); return; }
  if (!await SyDialog.confirm({ message: 'إزالة الملاحظة «' + (def ? def.name : condKey) + '» (' + conditionSiteLabel(num, atSurface) + ') عن علاج السن ' + toothRef(num) + '؟\nالعلاجُ نفسه يبقى.', danger: false })) return;
  var str = dxJoin(pairs.filter(function(p){ return !(p.sf === atSurface && p.key === condKey); })) || null;
  var u = await window.sb.from('teeth_status').update({ dx_key: str })
    .eq('doctor_id', currentUser.id).eq('patient_id', patientId).eq('tooth_num', tn).eq('surface', rowSurface);
  if (u.error) { console.error('removeDxNote:', u.error); showToast('⚠️ ' + u.error.message); return; }
  dxSet(tn, rowSurface, str);
  closeModal('toothModal');
  renderTeeth(); renderStats();
  showToast('✅ أُزيلت الملاحظة «' + (def ? def.name : condKey) + '» عن السن ' + toothRef(num));
}
var removeDxNote = ppGuarded('removeDxNote', _removeDxNote_inner, '⏳');
/* ملاحظاتُ السن كلُّها (لأزرار النافذة): [{row, sf, key, def}] */
function dxNoteRowsOf(num){
  var tn = String(num), dm = dxMapOf(tn), sm = teethMap[tn] || {}, out = [];
  for (var r in dm) { if (!sm[r]) continue; dxPairs(dm[r]).forEach(function(p){ if (p.pending) out.push({ row: r, sf: p.sf, key: p.key, def: getCondition(p.key) }); }); }
  return out;
}

function effectiveSurfaceTreatment(sm, regionKey){
  if (!sm) return null;
  if (sm[regionKey]) return sm[regionKey];
  for (var k in sm){
    if (k === '__status') continue;
    if (isCompositeSurfaceCode(k) && k.indexOf(regionKey) !== -1) return sm[k];
  }
  return null;
}

/* CHART STATUS FILTER (view-only). Returns a filtered copy of a tooth's surface
   map according to _chartStatusFilter. Value-only touch (rule #139 pattern):
   geometry/builders are untouched — they just receive fewer keys, so coloring
   AND both tooltips filter consistently. WHOLE + PONTIC are ALWAYS kept: they
   carry the anatomy/prosthetic layer (extraction/implant/pontic branch from the
   RAW teethMap before buildTooth anyway, so exempting them here keeps abutment
   rings consistent with pontics under any filter). Status badges + occlusal
   opacity intentionally read the RAW map — they hint that hidden content exists. */
function chartFilterSM(sm){
  if (_chartStatusFilter === 'all' || !sm) return sm;
  var st = sm.__status || {}, out = {}, outSt = {};
  for (var k in sm){
    if (k === '__status') continue;
    var keep;
    if (k === 'WHOLE' || k === 'PONTIC') keep = true;          // anatomy/prosthetic layer
    else {
      var s = st[k] || 'completed';
      if (_chartStatusFilter === 'planned')        keep = (s === 'planned');
      else if (_chartStatusFilter === 'completed') keep = (s === 'completed');
      else /* hide_existing */                     keep = (s !== 'existing_current' && s !== 'existing_other' && s !== 'existing');
    }
    if (keep){ out[k] = sm[k]; if (st[k]) outSt[k] = st[k]; }
  }
  out.__status = outSt;
  return out;
}

/* Returns the Arabic display name for a tooth surface. Special case: the inner
   surface of UPPER (maxillary) teeth is anatomically the PALATAL surface
   ("حنكي"), not lingual — the surface key stays 'L' (no data change), but the
   label shown to the clinician is "حنكي" for quadrants 1 & 2. Lower teeth keep
   "لساني". Pass the FDI tooth number so the quadrant can be determined; without
   a number it falls back to the plain SURFACE_LABELS value. */
function surfLabelFor(key, num){
  var L = (typeof SURFACE_LABELS !== 'undefined' && SURFACE_LABELS) || {};
  if (typeof isPostCode === 'function' && isPostCode(key)) key = postToRoot(key);   /* v831: سطحُ الوتد يُسمّى بجذره بكل قائمة */
  // Root codes (single R1/R2/R3 or composite R1R2…) → anatomical per-tooth names.
  if (typeof isRootCode === 'function' && isRootCode(key)) {
    var rParts = rootCodeParts(key);
    if (rParts.length === 1) return rootLabelFor(key, num);
    var rOut = [];
    for (var rpi=0; rpi<rParts.length; rpi++){ rOut.push(rootLabelFor(rParts[rpi], num)); }
    return rOut.join('·');
  }
  // Composite code (e.g. 'MOD') → join each component surface's label with '·'.
  if (typeof isCompositeSurfaceCode === 'function' && isCompositeSurfaceCode(key)) {
    var parts = key.split(''), out = [];
    for (var ci=0; ci<parts.length; ci++){ out.push(surfLabelFor(parts[ci], num)); }
    return out.join('·');
  }
  if (key === 'L' && num !== null && num !== undefined && num !== '') {
    var q = Math.floor(parseInt(supMorph(num), 10) / 10);  // FDI quadrant: 1,2 = upper (الزائد: ربعُ مضيفه)
    if (q === 1 || q === 2) return 'حنكي';
  }
  return L[key] || key;
}

/* Unified surface-fill opacity ("solidity") for treatment colors across BOTH
   the facial (buccal) and occlusal views. Higher = more solid / less see-through.
   Single source of truth so the two views always match. */
var SURFACE_FILL_OPACITY = 0.85;

/* Get the center surface key for a given tooth (O for posterior, I for anterior) */
function centerSurface(num){ return isAnterior(num) ? 'I' : 'O'; }

/* Get all valid surface keys for a tooth */
function surfacesFor(num){
  return isAnterior(num) ? ['I','M','D','B','V'] : ['O','M','D','B','V'];
}

/* ── TOOTH ANATOMY SYSTEM ──
 * Realistic tooth rendering based on standard dental anatomy proportions
 * (general scientific knowledge from dental anatomy textbooks).
 *
 * Each tooth has:
 *   - Crown outline (anatomically shaped silhouette)
 *   - 5 clickable overlay zones for surfaces (M/D/B/L + O/I)
 *   - 1-3 clickable root parts (R1/R2/R3)
 *   - Gum line (decorative)
 *
 * ViewBox: 100 × 160
 *   y = 0..70  → crown
 *   y = 65..75 → cervical/gum line
 *   y = 70..155 → root(s)
 *
 * Upper teeth are flipped vertically (roots point up toward palate).
 * Lower teeth stay normal (roots point down toward mandible).
 */

function toothType(num) {
  var n = parseInt(supMorph(num), 10), pos = n % 10, quad = Math.floor(n / 10);
  var primary = (quad >= 5 && quad <= 8);
  if (pos === 1 || pos === 2) return 'incisor';
  if (pos === 3) return 'canine';
  // Primary positions 4 & 5 are PRIMARY MOLARS (not premolars — primary dentition has none).
  if (pos === 4 || pos === 5) return primary ? 'molar' : 'premolar';
  return 'molar';
}

function rootsCount(num) {
  var n = parseInt(supMorph(num), 10);
  var pos = n % 10;
  var quad = Math.floor(n / 10);
  var primary = (quad >= 5 && quad <= 8);
  var quadN = primary ? quad - 4 : quad;
  var isUpper = (quadN === 1 || quadN === 2);
  if (primary) {
    // Primary incisors/canine single-rooted; primary molars (pos 4,5) multi-rooted:
    // maxillary 3 roots, mandibular 2 — same divergent pattern as permanent molars.
    if (pos <= 3) return 1;
    return isUpper ? 3 : 2;
  }
  if (pos <= 3) return 1;
  if (pos === 4) return isUpper ? 2 : 1;
  if (pos === 5) return 1;
  return isUpper ? 3 : 2;
}

/* Cell width in px — single source of truth for ALL facial builders (regular +
   implant + pontic + extracted) via anat.cellW, and for the occlusal view.
   Permanent = 60. Primary teeth are anatomically smaller, so they render at a
   reduced size (PRIMARY_TOOTH_SCALE) — a child's chart reads as primary, not just
   "permanent minus premolars". The whole tooth (crown + roots) scales uniformly
   because the SVG viewBox stays fixed; only the rendered px size shrinks. */
var PRIMARY_TOOTH_SCALE = 0.80;
function cellWidth(num) {
  var w = isPrimaryTooth(num) ? Math.round(60 * PRIMARY_TOOTH_SCALE) : 60;
  return isSupTooth(num) ? Math.round(w * SUP_SCALE) : w;   /* السنُّ الزائد: شكلُ مضيفه أصغر */
}

/* Anatomically realistic tooth drawing.
 * Returns an object with all the SVG pieces needed to render the tooth.
 *
 * The crown is drawn as a smooth outline. Overlay rectangles on top of the
 * crown serve as clickable zones for each surface. When a surface has a
 * treatment, the overlay tints that area with the treatment color.
 */
/* ═══ v833: حجرةُ اللب مع علاج الجذور — قرارُ المالك 29 ت٢ 2026 («ابدا» بعد مراجعة Open Dental · Dentally · Dentrix Ascend
   والبروتوتايب): علاجٌ جذري (target_part = 'root'، غير الوتد) يشمل **كلَّ** جذور السن يُرسم بحجرة اللب موصولةً بقنواته
   شكلاً واحداً؛ علاجُ جزءٍ من الجذور يبقى قناةً وحدها ⇒ يُقرأ الفرقُ بين معالجةٍ كاملة وجزئية من نظرة (Open Dental يرسم
   RCT «بلا حجرة اللب» ولا أحد من الثلاثة يفرّق). رسمٌ فقط: لا بيانات ولا إدخال ولا نصوص.
   الحجرةُ الجزءُ التاجي من الفراغ اللبّي: أرضيتُها عند الملتقى المينائي الملاطي ومنها تخرج القنوات، وسقفُها بقرونه تحت
   الحدبات (الإنسيُّ أعلى) · النابُ بقرنٍ واحد مدبَّب · القواطعُ بحجرةٍ أعرض نحو الحدّ القاطع · اللبنيةُ أكبر نسبياً. ═══ */
function pulpChamberD(anat, num){
  var rs = (anat && anat.roots) || [];
  if (!rs.length || rs[0].canalTopCx === undefined) return '';
  var cy = anat.crownTop + anat.crownH, cH = anat.crownH, cejW = anat.cejR - anat.cejL;
  var primary = isPrimaryTooth(num), t = anat.type, i;
  var q = normQuad(parseInt(supMorph(num), 10)), mesialRight = (q === 1 || q === 4);
  var f = function(v){ return Math.round(v * 100) / 100; };
  if (rs.length === 1) {
    var r = rs[0], a = (r.canalTopW || 8) * 0.22 / 2, x0 = r.canalTopCx, y0 = r.canalTop + 2.2;   /* يتراكب مع فوهة القناة (تبدأ عند canalTop + 1) */
    var k = (t === 'canine') ? 0.44 : (t === 'incisor' ? 0.40 : 0.34); if (primary) k += 0.05;
    var yR = cy - cH * k, H = y0 - yR;
    if (t === 'canine') {
      var bc = Math.max(a * 1.25, cejW * 0.15), tipX = x0 + (mesialRight ? 1 : -1);
      return 'M ' + f(x0 - a) + ' ' + f(y0)
        + ' C ' + f(x0 - a) + ' ' + f(y0 - H * 0.30) + ' ' + f(x0 - bc) + ' ' + f(y0 - H * 0.36) + ' ' + f(x0 - bc) + ' ' + f(y0 - H * 0.56)
        + ' C ' + f(x0 - bc) + ' ' + f(yR + H * 0.16) + ' ' + f(tipX - 1.6) + ' ' + f(yR + 1.5) + ' ' + f(tipX) + ' ' + f(yR)
        + ' C ' + f(tipX + 1.6) + ' ' + f(yR + 1.5) + ' ' + f(x0 + bc) + ' ' + f(yR + H * 0.16) + ' ' + f(x0 + bc) + ' ' + f(y0 - H * 0.56)
        + ' C ' + f(x0 + bc) + ' ' + f(y0 - H * 0.36) + ' ' + f(x0 + a) + ' ' + f(y0 - H * 0.30) + ' ' + f(x0 + a) + ' ' + f(y0) + ' Z';
    }
    var b = Math.max(a * 1.3, cejW * (t === 'incisor' ? 0.20 : 0.17)) * (primary ? 1.08 : 1);
    var hh = cH * (t === 'incisor' ? 0.06 : 0.075);
    var hL = hh * (mesialRight ? 0.75 : 1.1), hR = hh * (mesialRight ? 1.1 : 0.75);
    return 'M ' + f(x0 - a) + ' ' + f(y0)
      + ' C ' + f(x0 - a) + ' ' + f(y0 - H * 0.42) + ' ' + f(x0 - b) + ' ' + f(yR + H * 0.42) + ' ' + f(x0 - b) + ' ' + f(yR + 2.2)
      + ' C ' + f(x0 - b) + ' ' + f(yR - hL * 0.4) + ' ' + f(x0 - b * 0.86) + ' ' + f(yR - hL) + ' ' + f(x0 - b * 0.70) + ' ' + f(yR - hL)
      + ' C ' + f(x0 - b * 0.50) + ' ' + f(yR - hL) + ' ' + f(x0 - b * 0.34) + ' ' + f(yR + 1.2) + ' ' + f(x0) + ' ' + f(yR + 1.2)
      + ' C ' + f(x0 + b * 0.34) + ' ' + f(yR + 1.2) + ' ' + f(x0 + b * 0.50) + ' ' + f(yR - hR) + ' ' + f(x0 + b * 0.70) + ' ' + f(yR - hR)
      + ' C ' + f(x0 + b * 0.86) + ' ' + f(yR - hR) + ' ' + f(x0 + b) + ' ' + f(yR - hR * 0.4) + ' ' + f(x0 + b) + ' ' + f(yR + 2.2)
      + ' C ' + f(x0 + b) + ' ' + f(yR + H * 0.42) + ' ' + f(x0 + a) + ' ' + f(y0 - H * 0.42) + ' ' + f(x0 + a) + ' ' + f(y0) + ' Z';
  }
  var xL = Infinity, xR = -Infinity, yF = -Infinity;
  for (i = 0; i < rs.length; i++) { var cw = (rs[i].canalTopW || 8) * 0.22;
    xL = Math.min(xL, rs[i].canalTopCx - cw / 2); xR = Math.max(xR, rs[i].canalTopCx + cw / 2); yF = Math.max(yF, rs[i].canalTop + 1); }
  var pad = (t === 'molar') ? 1.4 : 1.8; xL -= pad; xR += pad;
  var w = xR - xL, yB = yF + 1.6, km = (t === 'molar') ? 0.27 : 0.33; if (primary) km += 0.05;
  var yT = cy - cH * km, hm = cH * 0.10, hd = cH * 0.065;
  var hLm = mesialRight ? hd : hm, hRm = mesialRight ? hm : hd, Hm = yB - yT;
  return 'M ' + f(xL) + ' ' + f(yB)
    + ' C ' + f(xL - 0.8) + ' ' + f(yB - Hm * 0.5) + ' ' + f(xL) + ' ' + f(yT + 1) + ' ' + f(xL + w * 0.05) + ' ' + f(yT - hLm * 0.55)
    + ' C ' + f(xL + w * 0.08) + ' ' + f(yT - hLm) + ' ' + f(xL + w * 0.15) + ' ' + f(yT - hLm) + ' ' + f(xL + w * 0.20) + ' ' + f(yT - hLm * 0.7)
    + ' C ' + f(xL + w * 0.30) + ' ' + f(yT + 0.4) + ' ' + f(xL + w * 0.40) + ' ' + f(yT + 1.6) + ' ' + f(xL + w * 0.5) + ' ' + f(yT + 1.6)
    + ' C ' + f(xR - w * 0.40) + ' ' + f(yT + 1.6) + ' ' + f(xR - w * 0.30) + ' ' + f(yT + 0.4) + ' ' + f(xR - w * 0.20) + ' ' + f(yT - hRm * 0.7)
    + ' C ' + f(xR - w * 0.15) + ' ' + f(yT - hRm) + ' ' + f(xR - w * 0.08) + ' ' + f(yT - hRm) + ' ' + f(xR - w * 0.05) + ' ' + f(yT - hRm * 0.55)
    + ' C ' + f(xR) + ' ' + f(yT + 1) + ' ' + f(xR + 0.8) + ' ' + f(yB - Hm * 0.5) + ' ' + f(xR) + ' ' + f(yB) + ' Z';
}
/* صاحبُ الحجرة — العلاجُ الذي «يشمل كل الجذور»:
   ① العلاجُ نفسُه ظاهرٌ على كل جذر (صفٌّ مركّب واحد أو صفوفٌ منفصلة) ⇒ هو، وحالتُه أقلُّ حالات جذوره إنجازاً
      (لا تُعدّ الحجرةُ منجزةً قبل آخر قناة)؛
   ② وإلا الصفُّ الذي يشمل كلَّ الجذور (المركّبُ الكامل) ما دام ظاهراً على جذرٍ واحد على الأقل — معالجةٌ قديمة كاملة
      علا أحدَ جذورها علاجٌ آخر (إعادةُ معالجة): الحجرةُ للقديمة والجذرُ المُعاد بلونه وحالته؛
   ③ وإلا لا حجرة (علاجاتٌ مختلفة بلا صفٍّ يشملها).
   per = لكل جذرٍ بترتيب anat.roots: {key, st} إن حمل علاجاً جذرياً يُرسم قناةً، وإلا null — جذرٌ واحد خارج العلاج يكفي ليُلغيها. */
function pulpOwner(sm, anat, per){
  var rs = (anat && anat.roots) || [], i;
  if (!sm || !rs.length || !per || per.length !== rs.length) return null;
  for (i = 0; i < per.length; i++) if (!per[i] || !per[i].key) return null;
  var same = true;
  for (i = 1; i < per.length; i++) if (per[i].key !== per[0].key) { same = false; break; }
  if (same) {
    var order = ['planned', 'referred', 'existing_other', 'existing', 'existing_current', 'completed'], best = 'completed', bi = order.length;
    for (i = 0; i < per.length; i++) { var oi = order.indexOf(per[i].st); if (oi !== -1 && oi < bi) { bi = oi; best = per[i].st; } }
    return { key: per[0].key, st: best };
  }
  var all = rs.map(function(r){ return r.key; }).sort().join(''), ak = sm[all];
  if (!ak || rs.length < 2) return null;
  var ast = (sm.__status || {})[all] || 'completed';
  for (i = 0; i < per.length; i++) if (per[i].key === ak && per[i].st === ast) return { key: ak, st: ast };
  return null;
}
/* شكلٌ واحد من مساراتٍ متراكبة (الحجرة + قنواتها): مسارٌ واحد متعدّدُ الأجزاء ⇒ تعبئةٌ لا تغمق عند التراكب، وإطارُ الحالة
   (مخطط/عيادة أخرى/محوَّل) يُقنَّع بالشكل نفسه فلا يبقى منه إلا محيطُه الخارجي. الحالةُ من txPathAttrs نفسِها (قاعدة v595
   مصدرٌ واحد) — تُفصل سماتُها إلى تعبئةٍ وإطار. */
function txUnionSvg(st, fill, stroke, pid, baseFo, d, cls){
  var a = txPathAttrs(st, fill, stroke, pid, baseFo), fillAt = '', sk = {}, m, re = /([\w-]+)="([^"]*)"/g;
  while ((m = re.exec(a.attrs))) { if (m[1].indexOf('stroke') === 0) sk[m[1]] = m[2]; else fillAt += ' ' + m[1] + '="' + m[2] + '"'; }
  var out = a.defs + '<path class="' + cls + '" d="' + d + '"' + fillAt + ' pointer-events="none"></path>';
  if (sk.stroke) out += '<defs><mask id="' + pid + 'm" maskUnits="userSpaceOnUse" x="0" y="0" width="100" height="210"><rect x="0" y="0" width="100" height="210" fill="#fff"></rect><path d="' + d + '" fill="#000"></path></mask></defs>'
    + '<path class="' + cls + '-line" d="' + d + '" fill="none" stroke="' + sk.stroke + '" stroke-width="' + (Math.round(parseFloat(sk['stroke-width'] || 1) * 160) / 100) + '"'
    + (sk['stroke-dasharray'] ? ' stroke-dasharray="' + sk['stroke-dasharray'] + '"' : '') + ' stroke-linejoin="round" mask="url(#' + pid + 'm)" pointer-events="none"></path>';
  return out;
}
function toothAnatomy(num) {
  var t = toothType(num);
  var nRoots = rootsCount(num);
  var n = parseInt(supMorph(num), 10);
  var primary = isPrimaryTooth(num);   // deciduous tooth → distinct morphology below
  var quad = normQuad(n);  // primary quadrants 5-8 → permanent analog 1-4 for anatomy
  // Mesial direction: quadrants 1 (UR) and 4 (LR) → mesial is on screen-right (toward midline of mouth)
  // Quadrants 2 (UL) and 3 (LL) → mesial on screen-left
  // (Patient is facing us, so their right is our left)
  var mesialOnRight = (quad === 1 || quad === 4);

  var cx = 50;
  // Lower anteriors are anatomically smaller/narrower than upper
  var quad_n = normQuad(num);
  var pos = parseInt(supMorph(num),10) % 10;
  var isLowerJaw = (quad_n === 3 || quad_n === 4);
  var isAntTooth = (t === 'incisor' || t === 'canine');
  var lowerAnt = isLowerJaw && isAntTooth;

  // Crown dimensions per tooth type
  var crownW, crownH, crownTopW;
  if (t === 'incisor') {
    if (lowerAnt && pos === 2) { crownW = 40; crownH = 64; crownTopW = 34; } // lower lateral -10%
    else if (lowerAnt)         { crownW = 44; crownH = 64; crownTopW = 38; }
    else if (pos === 2)        { crownW = 41; crownH = 70; crownTopW = 36; } // upper lateral +10%
    else                       { crownW = 60; crownH = 70; crownTopW = 54; }
  }
  else if (t === 'canine') {
    if (lowerAnt) { crownW = 50; crownH = 70; crownTopW = 32; }
    else          { crownW = 60; crownH = 74; crownTopW = 40; }
  }
  else if (t === 'premolar'){
    // Anatomical: BL≈8mm, MD≈7mm at crown widest, crown height≈8.5mm
    // In facial view we see MD (slightly narrower than BL) — ratio ~0.84-0.88
    if (pos === 4) { crownW = 60; crownH = 60; crownTopW = 54; } // first premolar slightly wider
    else           { crownW = 56; crownH = 58; crownTopW = 52; } // second premolar
  }
  else                      { crownW = 84; crownH = 56; crownTopW = 78; }

  // ── Deciduous (primary) morphology ──────────────────────────────────────
  // Primary crowns differ from permanent: noticeably SHORTER, and the anteriors
  // are squat (mesio-distally WIDE relative to height — a primary central incisor
  // is wider than it is tall). Primary molars are short with a slightly narrower
  // occlusal table and a bulbous body. We adjust the dimension variables only —
  // the outline-building math below is unchanged — and keep crownW within the
  // 0-100 viewBox so nothing clips. Combined with the smaller cell size and the
  // stronger cervical bulge, the chart reads unmistakably as primary.
  if (primary) {
    if (t === 'incisor') {
      // Wheeler's (mm): 51 crown 6.0h × 6.5w · 52 5.6h × 5.1w · 71 5.0h × 4.2w · 72 5.2h × 4.1w.
      // The primary central is the only incisor WIDER than it is tall; the laterals
      // and lowers are small and slender. Incisal edge nearly the full crown width
      // (squat, no mamelons), corners rounded.
      if (lowerAnt && pos === 2) { crownW = 44; crownH = 52; crownTopW = 38; }
      else if (lowerAnt)         { crownW = 44; crownH = 50; crownTopW = 38; }
      else if (pos === 2)        { crownW = 50; crownH = 55; crownTopW = 44; }
      else                       { crownW = 66; crownH = 58; crownTopW = 58; }
    }
    else if (t === 'canine')  { crownW = Math.round(crownW * 1.08); crownH = Math.round(crownH * 0.78); crownTopW = Math.round(crownTopW * 1.05); }
    else {
      // Primary molars at the SAME scale as the primary anteriors (≈9.5 units/mm,
      // Wheeler's): 54 5.1h × 7.3w · 55 5.7h × 8.2w · 74 6.0h × 7.7w · 75 5.5h × 9.9w.
      // The first primary molar is clearly narrower than the second; crowns are
      // short with an occlusal taper.
      if (isLowerJaw) { crownH = (pos === 4) ? 57 : 52; crownW = (pos === 4) ? 73 : 90; }
      else            { crownH = (pos === 4) ? 48 : 54; crownW = (pos === 4) ? 69 : 78; }
      crownTopW = Math.round(crownW * 0.87);
    }
  }

  var crownTop = 6;
  var crownBot = crownTop + crownH;       // gum line
  var crownL = cx - crownW/2;
  var crownR = cx + crownW/2;
  var bulge = primary ? 4.3 : 3.5;  // primary crowns have a more pronounced cervical/equatorial bulge

  // ── Cervical constriction & contact geometry (facial view) ──
  // Real crowns are widest at the contact areas (occlusal/middle third) and
  // narrow markedly toward the CEJ (Wheeler's: cervical MD width ≈ 70–80% of
  // the maximum). Roots emerge from that NARROWER cervical width — not from the
  // crown's widest line — which is what makes a facial-view drawing read as a
  // tooth instead of a block.
  var cejK, contactK;
  if (t === 'incisor')      { cejK = lowerAnt ? 0.70 : 0.78; contactK = lowerAnt ? 0.28 : 0.30; }
  else if (t === 'canine')  { cejK = 0.74; contactK = 0.40; }
  else if (t === 'premolar'){ cejK = 0.72; contactK = 0.36; }
  else                      { cejK = 0.78; contactK = 0.40; }
  if (primary) {
    if (t === 'incisor') { cejK = lowerAnt ? 0.71 : (pos === 2 ? 0.73 : 0.69); contactK = 0.38; }   // Wheeler's cervix/MD ratios; broad contacts, contour in the middle third
    else                 { cejK -= 0.06; contactK += 0.10; }                                          // other primary crowns: bulbous, marked cervical constriction, contour low
  }
  var cejW = crownW * cejK;
  var cejL = cx - cejW/2, cejR = cx + cejW/2;
  var contactY = crownTop + crownH * contactK;
  var distalRight = !mesialOnRight;

  // Both sides of the crown from the occlusal corners down to the CEJ:
  // occlusal corner → convex contact bulge (rounder and slightly more cervical
  // on the distal side) → taper to the cervical line.
  function crownSides(trX, trY, tlX, tlY) {
    var rBul = distalRight ? bulge*0.9 : bulge*0.5, lBul = distalRight ? bulge*0.5 : bulge*0.9;
    var rX = crownR + rBul, lX = crownL - lBul;
    var rCy = contactY + (distalRight ? crownH*0.06 : 0);
    var lCy = contactY + (distalRight ? 0 : crownH*0.06);
    return ' C ' + (trX + (rX-trX)*0.55) + ' ' + (trY + 1) + ' ' + rX + ' ' + (rCy - crownH*0.16) + ' ' + rX + ' ' + rCy
         + ' C ' + rX + ' ' + (rCy + (crownBot-rCy)*0.42) + ' ' + (cejR + (rX-cejR)*0.30) + ' ' + (crownBot - crownH*0.10) + ' ' + cejR + ' ' + crownBot
         + ' Q ' + cx + ' ' + (crownBot + 2.5) + ' ' + cejL + ' ' + crownBot
         + ' C ' + (cejL - (cejL-lX)*0.30) + ' ' + (crownBot - crownH*0.10) + ' ' + lX + ' ' + (lCy + (crownBot-lCy)*0.42) + ' ' + lX + ' ' + lCy
         + ' C ' + lX + ' ' + (lCy - crownH*0.16) + ' ' + (tlX + (lX-tlX)*0.55) + ' ' + (tlY + 1) + ' ' + tlX + ' ' + tlY + ' Z';
  }

  // ── Build crown outline path ──
  var outlineD;
  var facialGrooveD = '';     // buccal developmental groove(s) running down the facial surface (molars)
  var facialLobeD = '';       // faint labial developmental depressions (anteriors) — very low contrast
  var crownTL = cx - crownTopW/2;
  var crownTR = cx + crownTopW/2;
  if (t === 'incisor') {
    // Incisal edge: nearly straight; the mesio-incisal angle is sharp, the
    // disto-incisal angle rounder and more cervical (central); the lateral is
    // rounder overall; lower incisors are narrow fan-shaped with a flat edge.
    var mCornerY, dCornerY, edgeLift;
    if (primary)           { mCornerY = 3.5; dCornerY = 5; edgeLift = 0.8; }    // primary: flat edge, softly rounded corners
    else if (lowerAnt)     { mCornerY = 3; dCornerY = 3.5; edgeLift = 0.6; }
    else if (pos === 2)    { mCornerY = 4; dCornerY = 7;   edgeLift = 0;   }
    else                   { mCornerY = 2; dCornerY = 5;   edgeLift = -0.4; }
    var tlY = crownTop + (mesialOnRight ? dCornerY : mCornerY);
    var trY = crownTop + (mesialOnRight ? mCornerY : dCornerY);
    outlineD = 'M ' + crownTL + ' ' + tlY +
               ' Q ' + cx + ' ' + (crownTop + edgeLift) + ' ' + crownTR + ' ' + trY +
               crownSides(crownTR, trY, crownTL, tlY);
    if (!lowerAnt && !primary) {
      // two shallow labial depressions between the three developmental lobes
      var lobeX = crownW * 0.16;
      facialLobeD = 'M ' + (cx - lobeX) + ' ' + (crownTop + crownH*0.22) + ' Q ' + (cx - lobeX - 1) + ' ' + (crownTop + crownH*0.50) + ' ' + (cx - lobeX + 0.5) + ' ' + (crownTop + crownH*0.72) +
                    ' M ' + (cx + lobeX) + ' ' + (crownTop + crownH*0.22) + ' Q ' + (cx + lobeX + 1) + ' ' + (crownTop + crownH*0.50) + ' ' + (cx + lobeX - 0.5) + ' ' + (crownTop + crownH*0.72);
    }
  } else if (t === 'canine') {
    // Pointed cusp slightly mesial; the mesial cusp slope is shorter than the distal.
    var canineCuspX = cx + (mesialOnRight ? 2 : -2);
    var canineCuspY = crownTop - 1;
    var cMesY = crownTop + 7, cDisY = crownTop + 11;
    var ctlY = mesialOnRight ? cDisY : cMesY, ctrY = mesialOnRight ? cMesY : cDisY;
    outlineD = 'M ' + (crownTL - 1) + ' ' + ctlY +
               ' Q ' + (canineCuspX - 6) + ' ' + (crownTop + 1) + ' ' + canineCuspX + ' ' + canineCuspY +
               ' Q ' + (canineCuspX + 6) + ' ' + (crownTop + 1) + ' ' + (crownTR + 1) + ' ' + ctrY +
               crownSides(crownTR + 1, ctrY, crownTL - 1, ctlY);
  } else if (t === 'premolar') {
    // Buccal view: one buccal cusp. Upper FIRST premolar: cusp tip sits distal
    // to the crown centre (longer mesial slope — Wheeler's); all others mesial.
    var pShift = (pos === 4 && !isLowerJaw && !primary) ? -2 : 2;
    var pCuspX = cx + (mesialOnRight ? pShift : -pShift);
    var pCuspY = crownTop;
    var pCornerY = crownTop + 9;
    outlineD = 'M ' + (crownTL - 1) + ' ' + pCornerY +
               ' Q ' + (pCuspX - crownTopW*0.30) + ' ' + (crownTop + 2) + ' ' + pCuspX + ' ' + pCuspY +
               ' Q ' + (pCuspX + crownTopW*0.30) + ' ' + (crownTop + 2) + ' ' + (crownTR + 1) + ' ' + pCornerY +
               crownSides(crownTR + 1, pCornerY, crownTL - 1, pCornerY);
  } else {
    // Molars, facial view: the buccal cusps with the buccal groove(s) between
    // them. Upper molars & lower 2nd/3rd: two cusps (mesiobuccal larger and
    // higher). Lower FIRST molar: three (MB · DB · distal, the distal smallest
    // and lowest). The occlusal outline tilts slightly down distally.
    var threeCusps = (isLowerJaw && pos === 6 && !primary);
    var mesialLeft = !mesialOnRight;
    var cuspsM;   // cusps ordered mesial → distal: {dx (fraction of crownTopW from cx), dy}
    if (threeCusps) cuspsM = [{dx:-0.34, dy:1}, {dx:0.02, dy:2}, {dx:0.35, dy:4}];
    else            cuspsM = [{dx:-0.28, dy:1}, {dx:0.28, dy:2.5}];
    var cusps = cuspsM.map(function(c){ return { x: cx + (mesialLeft ? c.dx : -c.dx) * crownTopW, y: crownTop + c.dy }; });
    if (!mesialLeft) cusps.reverse();          // left → right on screen
    var mCorner = { x: crownTL - 1, y: crownTop + (mesialLeft ? 9 : 11) };
    var dCorner = { x: crownTR + 1, y: crownTop + (mesialLeft ? 11 : 9) };
    var edge = 'M ' + mCorner.x + ' ' + mCorner.y +
               ' Q ' + (mCorner.x + (cusps[0].x - mCorner.x)*0.6) + ' ' + (cusps[0].y + 0.3) + ' ' + cusps[0].x + ' ' + cusps[0].y;
    var dips = [];
    for (var ci = 1; ci < cusps.length; ci++) {
      var a = cusps[ci-1], b = cusps[ci];
      var dipX = (a.x + b.x)/2, dipY = crownTop + (cusps.length === 3 ? 6.5 : 8);
      var ctlY2 = dipY + (dipY - (a.y + b.y)/2)/3;
      edge += ' C ' + (a.x + (b.x-a.x)*0.35) + ' ' + ctlY2 + ' ' + (b.x - (b.x-a.x)*0.35) + ' ' + ctlY2 + ' ' + b.x + ' ' + b.y;
      dips.push({ x: dipX, y: dipY });
    }
    var last = cusps[cusps.length-1];
    edge += ' Q ' + (last.x + (dCorner.x - last.x)*0.4) + ' ' + (last.y + 0.3) + ' ' + dCorner.x + ' ' + dCorner.y;
    outlineD = edge + crownSides(dCorner.x, dCorner.y, mCorner.x, mCorner.y);
    // Buccal groove(s): from each dip down the facial surface (the mesial one
    // longer on a three-cusped lower first molar). Slight distal drift.
    var gDir = mesialOnRight ? -1 : 1;
    for (var di = 0; di < dips.length; di++) {
      var gLen = crownH * ((dips.length === 2 && di === 1) ? 0.30 : 0.42);
      facialGrooveD += 'M ' + dips[di].x + ' ' + (dips[di].y + 1.5) +
                       ' Q ' + (dips[di].x + gDir*0.6) + ' ' + (dips[di].y + gLen*0.55) +
                       ' '   + (dips[di].x + gDir*1.2) + ' ' + (dips[di].y + gLen) + ' ';
    }
  }

  // ── Surface overlay rectangles (clickable) ──
  // The crown is divided into a 3×3-ish grid:
  //   left strip = M (or D depending on quadrant)
  //   right strip = D (or M)
  //   top-middle = B (buccal/labial — outer face)
  //   bottom-middle = L (lingual/palatal)
  //   center = O (occlusal) or I (incisal) — small inset
  // These are simple rectangles overlaid on the crown silhouette.
  var sideStripW = crownW * 0.18;
  var stripL_x = crownL;
  var stripR_x = crownR - sideStripW;
  var stripY = crownTop + 4;
  var stripH = crownH - 8;

  var leftKey  = mesialOnRight ? 'D' : 'M';
  var rightKey = mesialOnRight ? 'M' : 'D';

  // Center column subdivision (top → bottom):
  //  O/I (occlusal/إطباقي for posteriors, incisal/قاطع for anteriors) — top 25%
  //  B (buccal/دهليزي) — large middle 50% (the main facial body of the tooth)
  //  L (lingual/لثوي) — bottom 25% (near the gum line)
  var midL = crownL + sideStripW;
  var midR = crownR - sideStripW;
  var midW = midR - midL;
  var oH = stripH * 0.25;  // occlusal/incisal — top 25%
  var bH = stripH * 0.50;  // buccal — middle 50%
  // lingual takes the remaining 25% at the bottom

  var oRect = { x: midL, y: stripY,            w: midW, h: oH,            key: (t === 'incisor' || t === 'canine') ? 'I' : 'O' };
  var bRect = { x: midL, y: stripY + oH,       w: midW, h: bH,            key: 'B' };
  var lRect = { x: midL, y: stripY + oH + bH,  w: midW, h: stripH-oH-bH,  key: 'V' };
  var leftRect  = { x: stripL_x, y: stripY, w: sideStripW, h: stripH, key: leftKey };
  var rightRect = { x: stripR_x, y: stripY, w: sideStripW, h: stripH, key: rightKey };

  // ── Roots (anatomically correct shapes) ──
  // Reference: standard dental anatomy — roots are tapered conical shapes that
  // diverge from the cervical area, with characteristic curvatures per tooth type.
  var rootTop = crownBot - 1;     // slight overlap to merge roots seamlessly with the crown

  // Anatomical root lengths per tooth type (FDI position)
  // Lateral incisor (pos 2) shortest, central (pos 1) longer, canine (pos 3) longest
  var pos = parseInt(supMorph(num),10) % 10;
  var rootBot;
  if (nRoots === 1) {
    var isUpperAnt = (!isLowerJaw) && isAntTooth;
    if (primary && pos <= 2) {
      var pRatio = isUpperAnt ? (pos === 2 ? 2.0 : 1.65) : (pos === 2 ? 1.9 : 1.8);
      rootBot = Math.round(crownBot + crownH * pRatio);   // 51→~160 · 52→~171 · 71→~146 · 72→~157
    }
    else if (pos === 2) rootBot = isUpperAnt ? 165 : 162;  // lateral (lower lateral root is LONGER than lower central)
    else if (pos === 1) rootBot = isUpperAnt ? 178 : 158;  // central
    else if (pos === 3) rootBot = isUpperAnt ? 192 : 169;  // canine
    else                rootBot = 168;  // premolar (root ~14mm vs crown ~8.5mm — ratio ~1.6:1)
  } else {
    // Multi-rooted: premolar (upper 1st) shorter than molars
    if (t === 'premolar') rootBot = 168;
    else if (nRoots === 3) rootBot = 160;  // upper molar buccal roots (MB/DB ≈12–13mm)
    else rootBot = 156;                     // lower molar (15% shorter than upper)
    if (primary && t === 'molar') {
      // Primary molar roots (Wheeler's, mm → ×9.5): 54 10.0 · 55 11.7 · 74 9.8 · 75 11.3
      var pmRoot = isLowerJaw ? (pos === 4 ? 93 : 107) : (pos === 4 ? 95 : 111);
      rootBot = crownBot + pmRoot;
    }
  }
  var rootLen = rootBot - rootTop;
  var roots = [];

  if (nRoots === 1) {
    // Cone-shaped root: cervical width matches crown, tapers to a pointed apex
    var rTopW, rApexW;
    rTopW = cejW * 0.94;                                      // the root fills the cervical width
    rApexW = (pos === 3) ? crownW * 0.11 : (primary ? crownW * 0.075 : crownW * 0.10);   // primary incisor roots taper to a slender apex
    var rTopL = cx - rTopW/2;
    var rTopR = cx + rTopW/2;
    var _dd1 = mesialOnRight ? -1 : 1;   // distal direction on screen
    var apexShift = (t === 'canine') ? _dd1*3 : (t === 'premolar') ? _dd1*1.5 : (pos === 2 && !isLowerJaw && !primary) ? _dd1*2.5 : 0;
    var apexCx = cx + apexShift;
    var d = 'M ' + rTopR + ' ' + rootTop +
            ' C ' + (rTopR - 1) + ' ' + (rootTop + rootLen*0.40) +
            ' '   + (apexCx + rApexW*1.5) + ' ' + (rootTop + rootLen*0.82) +
            ' '   + (apexCx + rApexW) + ' ' + (rootBot - 2) +
            ' Q ' + apexCx + ' ' + (rootBot + 1) +              // pointed apex tip
            ' '   + (apexCx - rApexW) + ' ' + (rootBot - 2) +
            ' C ' + (apexCx - rApexW*1.5) + ' ' + (rootTop + rootLen*0.82) +
            ' '   + (rTopL + 1) + ' ' + (rootTop + rootLen*0.40) +
            ' '   + rTopL + ' ' + rootTop +
            ' Z';
    roots.push({ key:'R1', d:d, canalTopCx:cx, canalApexCx:apexCx, canalTop:rootTop, canalBot:rootBot, canalTopW:rTopW });
  } else if (nRoots === 2 && t === 'premolar') {
    // Upper first premolar (14/24): BUCCAL + PALATAL roots lie one BEHIND the
    // other in a buccal (facial) view. Anatomy: a single wide root trunk that
    // bifurcates in the apical ~40% (Wheeler's). Drawn as the buccal root in front
    // (full trunk silhouette) with the palatal root BEHIND it, sharing the trunk
    // exactly and forking mesially near the apex — so the chart shows one wide
    // root with a two-tipped (bifid) apex instead of two separate spikes.
    var _ddP = mesialOnRight ? -1 : 1;             // distal direction on screen
    var pTopW = cejW * 0.94;
    var pTopL = cx - pTopW/2, pTopR = cx + pTopW/2;
    var pBifY = rootTop + rootLen * 0.55;          // bifurcation depth
    var pMidL = cx - pTopW * 0.40, pMidR = cx + pTopW * 0.40;
    var pAw = crownW * 0.085;
    var bApexCx = cx + _ddP * 5;                   // buccal apex tips distally
    var pApexCx = cx - _ddP * 10;                  // palatal apex peeks mesially
    var pBot = rootBot - 4;                        // palatal slightly shorter
    function premolarRoot(apexCx, bot) {
      var len2 = bot - pBifY;
      return 'M ' + pTopR + ' ' + rootTop +
             ' C ' + (pTopR - 0.5) + ' ' + (rootTop + (pBifY-rootTop)*0.5) +
             ' '   + (pMidR + 0.5) + ' ' + (pBifY - 6) +
             ' '   + pMidR + ' ' + pBifY +
             ' C ' + (pMidR - 0.5) + ' ' + (pBifY + len2*0.45) +
             ' '   + (apexCx + pAw*1.5) + ' ' + (pBifY + len2*0.80) +
             ' '   + (apexCx + pAw) + ' ' + (bot - 2) +
             ' Q ' + apexCx + ' ' + (bot + 1) +
             ' '   + (apexCx - pAw) + ' ' + (bot - 2) +
             ' C ' + (apexCx - pAw*1.5) + ' ' + (pBifY + len2*0.80) +
             ' '   + (pMidL + 0.5) + ' ' + (pBifY + len2*0.45) +
             ' '   + pMidL + ' ' + pBifY +
             ' C ' + (pMidL - 0.5) + ' ' + (pBifY - 6) +
             ' '   + (pTopL + 0.5) + ' ' + (rootTop + (pBifY-rootTop)*0.5) +
             ' '   + pTopL + ' ' + rootTop + ' Z';
    }
    // Z-order: palatal FIRST (behind), buccal on top — same convention as upper molars.
    roots.push({ key:'R2', behind:true, d: premolarRoot(pApexCx, pBot),
                 canalTopCx:cx - _ddP*5, canalApexCx:pApexCx, canalTop:rootTop, canalBot:pBot, canalTopW:pTopW*0.42 });
    roots.push({ key:'R1', d: premolarRoot(bApexCx, rootBot),
                 canalTopCx:cx + _ddP*5, canalApexCx:bApexCx, canalTop:rootTop, canalBot:rootBot, canalTopW:pTopW*0.42 });
  } else if (nRoots === 2) {
    // Lower molars (Wheeler's; Hou & Tsai): mesial + distal roots joined by a
    // ROOT TRUNK (≈3–4 mm) before the furcation — both roots fill the cervical
    // width edge-to-edge (meeting at the midline) and separate only below the trunk.
    var lowerCervL = cejL + 1;
    var lowerCervR = cejR - 1;
    var lowerCervW = lowerCervR - lowerCervL;
    var rW = lowerCervW * 0.46;
    var rApex = rW * 0.12;
    var lowerDivMul = primary ? 1.55 : (pos === 6) ? 1.0 : (pos === 7) ? 0.72 : 0.42;  // primary molar roots flare WIDELY (straddle the developing premolar); 3rd molar roots near-fused
    var trunkRatio = primary ? 0.08 : (pos === 6) ? 0.16 : (pos === 7) ? 0.22 : 0.34;   // furcation closer to the crown (Curve/Wheeler's ≈3mm trunk)
    if (!primary && pos === 7) rootBot -= 4;
    if (!primary && pos === 8) rootBot -= 10;
    var _lowerRootBot = rootBot;
    var trunkY = rootTop + rootLen * trunkRatio;
    var leftTopCx  = cx - lowerCervW * 0.25;
    var rightTopCx = cx + lowerCervW * 0.25;
    var lowerDivOffset = lowerCervW * 0.18 * lowerDivMul;
    var leftApexCx  = leftTopCx - lowerDivOffset;
    var rightApexCx = rightTopCx + lowerDivOffset;
    // outer edge = cervical edge; inner edge = midline down to the trunk, then diverges.
    function makeRoot(isOnLeft, apexCx, widthMul, isMesial) {
      var aw = rApex * widthMul;
      var rootBot = _lowerRootBot + (primary ? 0 : (isMesial ? 3 : -4));   // mesial root longer, distal shorter (Wheeler's)
      var rootLen = rootBot - rootTop;
      var outerX = isOnLeft ? lowerCervL : lowerCervR;
      var distalDir = isOnLeft ? -1 : 1;
      // Permanent: apices converge — both tips hook gently INWARD toward each other (mesial a touch more).
      // Primary: unchanged (mesial hooks distally 2.5, distal flares outward 2.0) — owner's call, v392.
      var apexShift = primary
        ? (isMesial ? (-distalDir * 2.5) : (distalDir * 2.0))
        : (-distalDir * (isMesial ? 4.0 : 2.8));
      var bx = apexCx + apexShift;
      var midBow = isMesial ? (distalDir * 1.2) : 0;
      var innerW = (lowerCervW * 0.5) * widthMul * 0.34;   // inner half-width just below the furcation
      var belowLen = rootBot - trunkY;
      var leftX  = isOnLeft ? outerX : cx;
      var rightX = isOnLeft ? cx : outerX;
      // right edge (top → apex)
      var rightEdge = isOnLeft
        ? (' L ' + cx + ' ' + trunkY +
           ' C ' + (cx - 0.5) + ' ' + (trunkY + belowLen*0.35) +
           ' '   + (bx + aw*1.5) + ' ' + (trunkY + belowLen*0.78) +
           ' '   + (bx + aw) + ' ' + (rootBot - 2))
        : (' C ' + (rightX + midBow) + ' ' + (rootTop + rootLen*0.40) +
           ' '   + (bx + aw*1.5) + ' ' + (rootTop + rootLen*0.82) +
           ' '   + (bx + aw) + ' ' + (rootBot - 2));
      var leftEdge = isOnLeft
        ? (' C ' + (bx - aw*1.5) + ' ' + (rootTop + rootLen*0.82) +
           ' '   + (leftX + midBow) + ' ' + (rootTop + rootLen*0.40) +
           ' '   + leftX + ' ' + rootTop)
        : (' C ' + (bx - aw*1.5) + ' ' + (trunkY + belowLen*0.78) +
           ' '   + (cx + 0.5) + ' ' + (trunkY + belowLen*0.35) +
           ' '   + cx + ' ' + trunkY +
           ' L ' + cx + ' ' + rootTop);
      return 'M ' + rightX + ' ' + rootTop + rightEdge +
             ' Q ' + bx + ' ' + (rootBot + 1) + ' ' + (bx - aw) + ' ' + (rootBot - 2) +
             leftEdge + ' Z';
    }
    // R1 = mesial (slightly wider), R2 = distal
    var mesialIsLeft = mesialOnRight ? false : true;
    if (mesialIsLeft) {
      roots.push({ key:'R1', d: makeRoot(true,  leftApexCx, 1.1, true),
                   canalTopCx:leftTopCx, canalApexCx:leftApexCx, canalTop:rootTop, canalBot:rootBot + (primary?0:3), canalTopW:rW*1.1 });
      roots.push({ key:'R2', d: makeRoot(false, rightApexCx, 0.95, false),
                   canalTopCx:rightTopCx, canalApexCx:rightApexCx, canalTop:rootTop, canalBot:rootBot - (primary?0:4), canalTopW:rW*0.95 });
    } else {
      roots.push({ key:'R1', d: makeRoot(false, rightApexCx, 1.1, true),
                   canalTopCx:rightTopCx, canalApexCx:rightApexCx, canalTop:rootTop, canalBot:rootBot + (primary?0:3), canalTopW:rW*1.1 });
      roots.push({ key:'R2', d: makeRoot(true,  leftApexCx, 0.95, false),
                   canalTopCx:leftTopCx, canalApexCx:leftApexCx, canalTop:rootTop, canalBot:rootBot - (primary?0:4), canalTopW:rW*0.95 });
    }
  } else {
    // Three roots (upper molars): MB + DB side by side on a shared ROOT TRUNK,
    // palatal BEHIND them (drawn first), visible in the furcation and below.
    var cervL = cejL + 1;
    var cervR = cejR - 1;
    var cervW = cervR - cervL;
    var rW3 = cervW * 0.46;
    var rApex3 = rW3 * 0.12;
    var divMul = primary ? 1.55 : (pos === 6) ? 1.0 : (pos === 7) ? 0.66 : 0.38;
    var trunkRatio3 = primary ? 0.08 : (pos === 6) ? 0.16 : (pos === 7) ? 0.22 : 0.34;  // furcation closer to the crown
    if (!primary && pos === 7) rootBot -= 4;
    if (!primary && pos === 8) rootBot -= 10;
    var _upperRootBot = rootBot;
    var trunkY3 = rootTop + rootLen * trunkRatio3;
    var mbTopCx = cx - cervW * 0.25;
    var dbTopCx = cx + cervW * 0.25;
    var divOffset = cervW * 0.18 * divMul;
    var mbApexCx = mbTopCx - divOffset;
    var dbApexCx = dbTopCx + divOffset;
    var palTopCx = cx, palApexCx = cx;
    var palStartY = rootTop;                  // hidden under the trunk anyway
    var palBot = rootBot + (primary ? 8 : (pos === 8 ? 6 : 12));    // palatal is the longest root (primary: proportionally +8)
    var palMul = 1.10, mbMul = 1.00, dbMul = 0.85;
    var distalDir3 = mesialOnRight ? -1 : 1;
    function makeBuccalRoot(isOnLeft, apexCx, widthMul, isMB) {
      var aw = rApex3 * widthMul;
      var rootBot = _upperRootBot + (primary ? 0 : (isMB ? 0 : -6));    // DB root shorter than MB (Wheeler's)
      var rootLen = rootBot - rootTop;
      // Permanent: apices converge — MB and DB tips hook INWARD toward the furcation (MB a touch more);
      // body direction as before. Primary: unchanged (both tips distal, 2.2) — owner's call, v392.
      var inward = isOnLeft ? 1 : -1;
      var apicalBend = primary ? 2.2 : (isMB ? 3.4 : 2.6);
      var bx = primary ? (apexCx + distalDir3 * apicalBend) : (apexCx + inward * apicalBend);
      var midBend = primary ? (distalDir3 * apicalBend * 0.4) : (distalDir3 * (isMB ? 1.4 : 0.4));
      var belowLen = rootBot - trunkY3;
      var outerX = isOnLeft ? cervL : cervR;
      var rightX = isOnLeft ? cx : outerX;
      var leftX  = isOnLeft ? outerX : cx;
      var rightEdge = isOnLeft
        ? (' L ' + cx + ' ' + trunkY3 +
           ' C ' + (cx - 0.5 + midBend) + ' ' + (trunkY3 + belowLen*0.35) +
           ' '   + (bx + aw*1.6 + midBend) + ' ' + (trunkY3 + belowLen*0.75) +
           ' '   + (bx + aw) + ' ' + (rootBot - 2))
        : (' C ' + (rightX + midBend) + ' ' + (rootTop + rootLen*0.40) +
           ' '   + (bx + aw*1.6 + midBend) + ' ' + (rootTop + rootLen*0.78) +
           ' '   + (bx + aw) + ' ' + (rootBot - 2));
      var leftEdge = isOnLeft
        ? (' C ' + (bx - aw*1.6 + midBend) + ' ' + (rootTop + rootLen*0.78) +
           ' '   + (leftX + midBend) + ' ' + (rootTop + rootLen*0.40) +
           ' '   + leftX + ' ' + rootTop)
        : (' C ' + (bx - aw*1.6 + midBend) + ' ' + (trunkY3 + belowLen*0.75) +
           ' '   + (cx + 0.5 + midBend) + ' ' + (trunkY3 + belowLen*0.35) +
           ' '   + cx + ' ' + trunkY3 +
           ' L ' + cx + ' ' + rootTop);
      return 'M ' + rightX + ' ' + rootTop + rightEdge +
             ' Q ' + bx + ' ' + (rootBot + 1) + ' ' + (bx - aw) + ' ' + (rootBot - 2) +
             leftEdge + ' Z';
    }
    function makePalatalRoot() {
      var w = rW3 * palMul;
      var aw = rApex3 * palMul;
      var topL = palTopCx - w/2, topR = palTopCx + w/2;
      var thisLen = palBot - palStartY;
      return 'M ' + topR + ' ' + palStartY +
             ' C ' + (topR + 0.3) + ' ' + (palStartY + thisLen*0.40) +
             ' '   + (palApexCx + aw*1.6) + ' ' + (palStartY + thisLen*0.82) +
             ' '   + (palApexCx + aw) + ' ' + (palBot - 2) +
             ' Q ' + palApexCx + ' ' + (palBot + 1) +
             ' '   + (palApexCx - aw) + ' ' + (palBot - 2) +
             ' C ' + (palApexCx - aw*1.6) + ' ' + (palStartY + thisLen*0.82) +
             ' '   + (topL - 0.3) + ' ' + (palStartY + thisLen*0.40) +
             ' '   + topL + ' ' + palStartY + ' Z';
    }
    // R1 = MB, R2 = DB, R3 = Palatal
    var mbOnLeft = !mesialOnRight;
    var mbApexX = mesialOnRight ? dbApexCx : mbApexCx;
    var dbApexX = mesialOnRight ? mbApexCx : dbApexCx;
    roots.push({ key:'R3', behind:true, d: makePalatalRoot(),
                 canalTopCx:palTopCx, canalApexCx:palApexCx, canalTop:palStartY, canalBot:palBot, canalTopW:rW3*palMul });
    roots.push({ key:'R1', d: makeBuccalRoot(mbOnLeft, mbApexX, mbMul, true),
                 canalTopCx:(mbOnLeft ? mbTopCx : dbTopCx), canalApexCx:mbApexX, canalTop:rootTop, canalBot:rootBot, canalTopW:rW3*mbMul });
    roots.push({ key:'R2', d: makeBuccalRoot(!mbOnLeft, dbApexX, dbMul, false),
                 canalTopCx:(mbOnLeft ? dbTopCx : mbTopCx), canalApexCx:dbApexX, canalTop:rootTop, canalBot:rootBot - (primary?0:6), canalTopW:rW3*dbMul });
  }

  // ── Occlusal/Incisal Surface Detail (drawn INSIDE the crown, near the top) ──
  // No separate path — these are subtle shading + groove lines that integrate into
  // the existing crown outline to give a 2.5D semi-occlusal feel
  var occlusalDetailD = '';   // groove lines (mesial-distal central + transverse)
  var occlusalBandD = '';     // soft shadow band representing the occlusal "table" depth
  var occlBandH;              // height of the occlusal shaded zone within the crown
  if (t === 'incisor' || t === 'canine') occlBandH = 6;
  else if (t === 'premolar')              occlBandH = 9;
  else                                    occlBandH = 12;

  // Occlusal band: a soft horizontal zone at the top of the crown (from cusp tips down)
  // This gives the impression of looking slightly down at the occlusal table
  var bandTop = crownTop + 1;
  var bandBot = crownTop + occlBandH;
  // The band follows the crown's top contour — narrower than the crown body
  var bandL = crownTL + 1;
  var bandR = crownTR - 1;

  if (t === 'incisor' || t === 'canine') {
    // Incisal edge: thin highlight band along the cutting edge (translucent enamel)
    occlusalBandD =
      'M ' + bandL + ' ' + bandBot +
      ' Q ' + cx + ' ' + (bandBot - 2) +
      ' '   + bandR + ' ' + bandBot +
      ' Q ' + (cx + (t === 'canine' ? (mesialOnRight ? -2 : 2) : 0)) + ' ' + (bandTop - 1) +
      ' '   + bandL + ' ' + bandBot + ' Z';
  }
  else if (t === 'premolar') {
    // Two-cusp occlusal: shading dips between the cusps (central groove visible)
    var pCuspL = cx - crownTopW * 0.27;
    var pCuspR = cx + crownTopW * 0.27;
    occlusalBandD =
      'M ' + bandL + ' ' + (bandBot - 0.5) +
      // Left cusp slope down into the band
      ' Q ' + (pCuspL - 4) + ' ' + (bandTop + 1) +
      ' '   + pCuspL + ' ' + (bandTop + 0.5) +
      // Down into central groove
      ' Q ' + (cx - crownTopW*0.10) + ' ' + (bandTop + 3) +
      ' '   + cx + ' ' + (bandTop + 4) +
      // Up to right cusp
      ' Q ' + (cx + crownTopW*0.10) + ' ' + (bandTop + 3) +
      ' '   + pCuspR + ' ' + (bandTop + 0.5) +
      // Down to right edge
      ' Q ' + (pCuspR + 4) + ' ' + (bandTop + 1) +
      ' '   + bandR + ' ' + (bandBot - 0.5) +
      // Bottom edge of the band (the "shelf" line)
      ' Q ' + cx + ' ' + (bandBot + 1.5) +
      ' '   + bandL + ' ' + (bandBot - 0.5) + ' Z';
    // Central groove line
    occlusalDetailD =
      'M ' + (bandL + 4) + ' ' + (bandBot - 0.5) +
      ' Q ' + cx + ' ' + (bandTop + 4) +
      ' '   + (bandR - 4) + ' ' + (bandBot - 0.5);
  }
  else {
    // Molar four-cusp occlusal band (MB/ML/DB/DL visible from semi-occlusal angle)
    var mC1 = bandL + (bandR - bandL) * 0.18;
    var mC2 = cx - crownTopW * 0.10;
    var mC3 = cx + crownTopW * 0.10;
    var mC4 = bandR - (bandR - bandL) * 0.18;
    occlusalBandD =
      'M ' + bandL + ' ' + (bandBot - 0.5) +
      // Up to first outer cusp
      ' Q ' + (bandL + 1) + ' ' + (bandTop + 1.5) +
      ' '   + mC1 + ' ' + (bandTop + 0.8) +
      // Dip then second cusp
      ' Q ' + (mC1 + 3) + ' ' + (bandTop + 3) +
      ' '   + mC2 + ' ' + (bandTop + 1.5) +
      // Central groove (deeper)
      ' Q ' + cx + ' ' + (bandTop + 5) +
      ' '   + mC3 + ' ' + (bandTop + 1.5) +
      // Up to fourth cusp
      ' Q ' + (mC4 - 3) + ' ' + (bandTop + 3) +
      ' '   + mC4 + ' ' + (bandTop + 0.8) +
      // Down to right edge
      ' Q ' + (bandR - 1) + ' ' + (bandTop + 1.5) +
      ' '   + bandR + ' ' + (bandBot - 0.5) +
      // Bottom edge of the band
      ' Q ' + cx + ' ' + (bandBot + 2) +
      ' '   + bandL + ' ' + (bandBot - 0.5) + ' Z';
    // Detail lines: central + transverse grooves
    occlusalDetailD =
      'M ' + (bandL + 3) + ' ' + (bandBot - 0.5) +
      ' Q ' + cx + ' ' + (bandTop + 5) +
      ' '   + (bandR - 3) + ' ' + (bandBot - 0.5) +
      ' M ' + ((mC1 + mC2)/2) + ' ' + (bandTop + 3) +
      ' L ' + ((mC1 + mC2)/2 + 0.3) + ' ' + (bandBot - 1) +
      ' M ' + ((mC3 + mC4)/2) + ' ' + (bandTop + 3) +
      ' L ' + ((mC3 + mC4)/2 - 0.3) + ' ' + (bandBot - 1);
  }

  return {
    type: t,
    cellW: cellWidth(num),
    outlineD: outlineD,
    occlusalBandD: occlusalBandD,
    occlusalDetailD: occlusalDetailD,
    surfaces: { B: bRect, O: oRect, L: lRect, left: leftRect, right: rightRect },
    centerKey: oRect.key,
    leftKey: leftKey,
    rightKey: rightKey,
    roots: roots,
    cervicalY: crownBot,
    crownL: crownL, crownR: crownR,
    cejL: cejL, cejR: cejR,
    facialGrooveD: facialGrooveD,
    facialLobeD: facialLobeD,
    crownTop: crownTop, crownH: crownH,
    furcationY: (typeof trunkY !== 'undefined') ? trunkY : (typeof trunkY3 !== 'undefined') ? trunkY3 : null,
    rootBot: rootBot   /* v429: ذروةُ الجذر — تقرؤها ✕ القلع المخطّط فقط */
  };
}

/* ── Extraction / Bridge helpers ── */
function isExtracted(num) {
  var sm = teethMap[String(num)] || {};
  if (isExtractionKey(sm.WHOLE)) return true;
  // Legacy: any surface marked as extracted
  for (var k in sm) {
    if (isExtractionKey(sm[k])) return true;
  }
  return false;
}
/* ═══ v429: القلع المخطّط — فصلُ «الرسم» عن «الأهلية» ═══════════════════════════
   isExtracted() تبقى عمياءَ عن الحالة **عمداً**: هي مسندُ الأهلية الذي تقرؤه الجسور
   والزرع والبريو ومنتقي العلاجات (قلعٌ مخطّط يفتح الزراعة/الجسر للتخطيط فوراً —
   pp-modules.js isAllowed/batchAllowed/examAllowed)، وتغييرُها يكسر مخططاتٍ قائمة.
   الراسمُ وحده يسأل isExtractionDone(): مفتاحُ قلعٍ بحالةٍ ليست «مخطط/محوّل» ⇒ الشبحُ
   المنقّط؛ وإلا يُرسم السن قائماً بكل علاجاته و✕ بلون حالته فوقه — نمط Open Dental
   («X كبيرة عند التخطيط، ويُخفى السن عند الإنجاز/الموجود مسبقاً»). Referred = ما زال بالفم. */
function extractionSurfaceOf(num) {
  var sm = teethMap[String(num)] || {};
  if (isExtractionKey(sm.WHOLE)) return 'WHOLE';
  for (var k in sm) {
    if (k === '__status' || k === '__review' || k === '__unit') continue;
    if (isExtractionKey(sm[k])) return k;
  }
  return null;
}
function extractionStatusIsOpen(st) { return st === 'planned' || st === 'referred'; }
function isExtractionPlanned(num) {
  var sf = extractionSurfaceOf(num);
  return !!sf && extractionStatusIsOpen(getStatus(num, sf));
}
function isExtractionDone(num) {
  var sf = extractionSurfaceOf(num);
  return !!sf && !extractionStatusIsOpen(getStatus(num, sf));
}
/* ✕ القلع المخطّط (وجهي/إطباقي): خطّان بلون الحالة عبر السن كاملاً، بلا أحداث مؤشّر
   فتبقى أسطحُ السن قابلةً للنقر تحته. */
function plannedExtractionMarkColor(st) {
  return (typeof STATUS_COLORS !== 'undefined' && (STATUS_COLORS[st] || STATUS_COLORS.planned)) || 'currentColor';   /* لونُ الحالة من مصدره الواحد — لا لون محفور */
}

/* ═══ v430 (M152): مكتبةُ الحالاتِ السريرية — مدمجةٌ بالكود لا بذرُ كتالوج ═══════════
   سابقةُ POST_OP_LIBRARY: تصل كلَّ عيادةٍ فوراً، وتصحيحُ نصٍّ سريريٍّ يُشحن مرةً
   للجميع — بلا صفوفٍ بكتالوج كل طبيب وبلا ترحيلٍ للعيادات القائمة.
   البنيةُ نفسُها كصفِّ علاج (id/name/fill/stroke/target_part…) فتمرّ بكل مسارات
   المخطط القائمة بلا استثناء: `getTreatment` بـpp-core.js يرتدّ إليها كنقطةِ خنقٍ
   واحدة، والتوجيهُ والتلميحُ والألوان تعمل كما هي.
   المالُ صفرٌ بالتعريف: الحالة تُحفظ دائماً بـ`status='condition'` (مقفولة)، وصفوفُ
   `condition` لا تُنشئ سطراً بالسجل أبداً — ومعها حارسٌ صريحٌ بمسار الدفعة أيضاً.
   التخزين (M152): حالةُ السن كاملاً على سطحٍ محجوز `COND` — نفس سابقة SPACER/SOCKET
   فلا تزاحم WHOLE (قلع/زرع/أشعة) ولا CROWN_FULL؛ وحالاتُ السطح (بقعة · تماس مفتوح)
   تبقى على سطحها الحقيقي. */
var COND_SURFACE = 'COND';
/* M314: خانةُ «إصابة مفترق الجذور» — محجوزةٌ لها وحدها (سابقةُ COND/SOCKET/VENEER): صفٌّ واحد للسن بدرجته */
var FURC_SURFACE = 'FURC';
/* v434 (بلاغ المالك بعد التجريب): نطاقُ كلِّ حالةٍ يتبع تشريحَها لا راحةَ التخزين —
   القلحُ والارتدادُ والحساسيةُ **مواضعُ سطحية** (تُسجَّل على السطح المنقور: لثوي/دهليزي/
   حنكي…)، والكسرُ قد يكون **تاجياً أو جذرياً** فيتبع ما نقره الطبيب حرفاً بحرف،
   والتماسُ المفتوح بين سنّين ⇒ إنسي/وحشي حصراً. وحدَها الحالاتُ التي لا موضعَ سطحيّاً
   لها (خراج · جذر متبقٍّ · انطمار) تبقى على السطح المحجوز COND.
   مطابقٌ لمفردات Dentrix Ascend: نخر/قلح/تآكل رموزُ **أسطح**، والخراجُ عند الذروة.
   scope: 'surface' = target_part 'crown' · 'both' = تاجٌ وجذر · 'tooth' = السن كاملاً.
   anchor: موضعُ الرمز حين يكون التخزينُ على COND فقط ('apex' = ذروة الجذر). */
var COND_DEFS = [
  { kind:'dx', id:'cond-fracture',    name:'كسر',                fill:'#b91c1c', stroke:'#7f1d1d', scope:'both',    symbol:'fracture', occ:true },
  { kind:'dx', id:'cond-sensitivity', name:'حساسية عاجية',       fill:'#0ea5e9', stroke:'#075985', scope:'surface', symbol:'waves', occ:true },
  { id:'cond-calculus',    name:'قلح',                fill:'#a16207', stroke:'#713f12', scope:'surface', symbol:'hatch', occ:true },
  { id:'cond-recession',   name:'انحسار لثوي',        fill:'#f472b6', stroke:'#9d174d', scope:'surface', symbol:'chevron', draw:'gum', anchor:'cej' },
  { kind:'dx', grp:'apex', id:'cond-abscess',     name:'خراج',               fill:'#dc2626', stroke:'#7f1d1d', scope:'apical',   symbol:'abscess', anchor:'apex' },
  /* v578: بلا رمز — «الرمزُ» هو غيابُ التاج نفسه (Dentrix والتخطيط الورقي)؛ المثلثُ أُزيل بقرار المالك */
  { kind:'dx', id:'cond-retained',    name:'جذر متبقٍّ (بقايا جذر)', fill:'#78716c', stroke:'#44403c', scope:'tooth', symbol:null, draw:'no-crown' },
  { kind:'dx', id:'cond-impacted',    name:'انطمار',             fill:'#7c3aed', stroke:'#4c1d95', scope:'tooth',   symbol:'impacted', draw:'impacted' },
  { id:'cond-white-spot',  name:'بقعة بيضاء (إزالة تمعدن)', fill:'#e5e7eb', stroke:'#6b7280', scope:'surface', symbol:'ring', occ:true },
  { id:'cond-open-contact',name:'تماس مفتوح (فراغ بين سنّين)', fill:'#0d9488', stroke:'#115e59', scope:'surface', symbol:'gap', only:['M','D'], occ:true },
  /* C3 (v489): «غير بازغ» — سنٌّ لم يطلع **بعد** وطريقُه سالك (نموٌّ طبيعي، أرحاءُ طفلٍ
     دائمة مثلاً) — يختلف عن «انطمار» (محبوسٌ يحتاج تدخّلاً): يُرسم **بمكانه باهتاً بحدٍّ
     منقّط** لا مُزاحاً. رمزُه «U» (اصطلاحُ Dentrix لكود Unerupted). ولا مواقعَ سبرٍ له
     ⇒ يُستثنى من البريو (perio:'skip'). التخزين على COND — M152 تكفي، بلا ترحيل. */
  { id:'cond-unerupted',   name:'غير بازغ',           fill:'#94a3b8', stroke:'#475569', scope:'tooth',   symbol:'unerupted', draw:'unerupted', perio:'skip' },
  /* v578 (مراجعةُ Dentrix Ascend بطلب المالك): ثلاثُ حالاتٍ سطحية كانت ناقصة —
     «تسوس» تعبئةٌ صلبة للسطح (Dentrix: Caries solid) فيُوثَّق نخرٌ مبدئي بلا التزامٍ بعلاج ·
     «تآكل» نقاطٌ على السطح (Abrasion/attrition dotted) · «انزياح» سهمٌ من مركز التاج نحو
     السطح المنقور = اتجاهُ الانزياح (Drifting/inclination)، إنسي/وحشي بالمنظرين، دهليزي/لساني إطباقياً. */
  { kind:'dx', id:'cond-caries',      name:'تسوس (نخر)',         fill:'#9f1239', stroke:'#4c0519', scope:'surface', symbol:'solid',  occ:true },
  /* DX: تشخيصاتُ اللب وحول الذروة (AAE) — سببُ المعالجة اللبية الحقيقي */
  { kind:'dx', grp:'pulp', id:'cond-pulpitis-rev',   name:'التهاب لب ردود (عكوس)',fill:'#d97706', stroke:'#92400e', scope:'tooth', symbol:'pulp' },
  { kind:'dx', grp:'pulp', id:'cond-pulpitis-irrev', name:'التهاب لب غير ردود',fill:'#b91c1c', stroke:'#7f1d1d', scope:'tooth', symbol:'pulp' },
  { kind:'dx', grp:'pulp', id:'cond-pulp-necrosis',  name:'تموّت لب',           fill:'#78716c', stroke:'#44403c', scope:'tooth', symbol:'pulp' },
  { kind:'dx', grp:'apex', id:'cond-apical',         name:'التهاب حول ذروي',    fill:'#d97706', stroke:'#92400e', scope:'apical', symbol:'apical', anchor:'apex' },
  /* M314 (طلب المالك 2/1/2027): إصابةُ مفترق الجذور — تشخيصٌ لثوي بدرجاته الثلاث (Glickman/Hamp: I · II · III)، للأسنان متعدّدة
     الجذور وحدها. الدرجةُ بالمفتاح نفسه (لا عمودَ جديداً)، وصفُّه على خانته المحجوزة FURC فيتعايش مع التشخيص اللبّي (خانة COND)
     والحول ذروي (R1…R3) ومع أي علاجٍ على السن. رمزُه عند المفترق بعُرف مخططات اللثة: ∧ · △ · ▲. */
  { kind:'dx', grp:'furc', id:'cond-furcation-1', name:'إصابة مفترق الجذور (درجة I)',   fill:'#f472b6', stroke:'#9d174d', scope:'furc', symbol:'furc1', anchor:'furc' },
  { kind:'dx', grp:'furc', id:'cond-furcation-2', name:'إصابة مفترق الجذور (درجة II)',  fill:'#f472b6', stroke:'#9d174d', scope:'furc', symbol:'furc2', anchor:'furc' },
  { kind:'dx', grp:'furc', id:'cond-furcation-3', name:'إصابة مفترق الجذور (درجة III)', fill:'#f472b6', stroke:'#9d174d', scope:'furc', symbol:'furc3', anchor:'furc' },
  { id:'cond-wear',        name:'تآكل (سحل / تآكل حمضي)', fill:'#d97706', stroke:'#92400e', scope:'surface', symbol:'dotted', occ:true },
  { id:'cond-drift',       name:'انزياح / ميلان',      fill:'#0369a1', stroke:'#0c4a6e', scope:'surface', symbol:'arrow',  occ:true, only:['M','D','B','L'] }
];
/* تُبنى مرةً بشكلِ صفِّ علاجٍ كامل: كلُّ قارئٍ للكتالوج يجدُ ما يتوقّعه. */
var COND_LIBRARY = COND_DEFS.map(function(c){
  return { id:c.id, name:c.name, label:c.name, fill:c.fill, stroke:c.stroke,
           price:0, currency:'SYP', price_overrides:{},
           target_part:(c.scope === 'surface') ? 'crown' : (c.scope === 'both' ? 'both' : 'whole'),
           category:(c.kind === 'dx' ? 'diagnosis' : 'condition'), cond_kind:(c.kind === 'dx' ? 'dx' : 'cond'), cond_grp:(c.grp || null), is_active:true, is_favorite:false, needs_lab:false,
           post_extraction:false, dentition_scope:'all', accepts_units:false,
           is_bundle:false, builtin:true, default_note:'', completion_note:'', layman_name:'',
           is_condition:true, cond_scope:c.scope, symbol:c.symbol,
           cond_anchor:c.anchor || null, cond_only:c.only || null, cond_draw:c.draw || null,
           cond_perio:c.perio || null,
           /* v576/v578: رايةُ «يُرى من الأعلى» — كلُّ حالةِ سطحٍ تُرسم بكل منظرٍ يظهر فيه سطحُها
              (قاعدةُ Dentrix؛ قرارُ المالك 5 ت١ 2026 ألغى استثناءَ v437). حالاتُ السن تشريحية. */
           cond_occ: !!c.occ };
});
/* 28/11 (طلب المالك): التشخيصُ اللبّي والحول ذروي «على الجذر» مهما كان السطح المنقور.
   • اللبّي (لبٌّ واحد للسن): صفٌّ واحد بخانة السن المحجوزة — يُسمّى ويُرسم على الجذر (حجرة اللب).
   • الحول ذروي (خراج · التهاب حول ذروي): صفٌّ لكل جذرٍ مختار R1…R3 — جذرٌ بعينه، عدّة جذور، أو كلها (كالعلاجات).
   فيتعايشان على السن نفسه (AAE: تشخيصٌ لبّي + تشخيصٌ حول ذروي) بلا تزاحمٍ على خانةٍ واحدة. */
function condRootList(num){
  var n = 1; try { n = (typeof rootsCount === 'function') ? (rootsCount(parseInt(supMorph(num), 10)) || 1) : 1; } catch (e) {}
  var o = []; for (var i = 1; i <= n; i++) o.push('R' + i); return o;
}
function condIsRootDx(c){ if (typeof c === 'string') c = getCondition(c); return !!(c && (c.cond_grp === 'pulp' || c.cond_grp === 'apex')); }
function condRootWord(num){ return condRootList(num).length > 1 ? 'كل الجذور' : 'الجذر'; }
/* مواضعُ تشخيصٍ واحد ⇒ نصٌّ واحد: جذران/كل الجذور تُدمج («الجذر الدهليزي + الجذر الحنكي» · «كل الجذور») */
function dxSitesLabel(num, sfs, key){
  var roots = (sfs || []).filter(function(x){ return /^R[123]$/.test(x); });
  if (roots.length === sfs.length && roots.length > 1) return rootAreaLabelFor(roots.slice().sort().join(''), num);
  return (sfs || []).map(function(x){ return (x === COND_SURFACE && condIsRootDx(key)) ? condRootWord(num) : surfLabelFor(x, num); }).join(' + ');
}
/* M314: تشخيصُ المفترق · ورفضُه على سنٍّ بجذرٍ واحد (لا مفترقَ له) — مسندٌ واحد تقرؤه نافذةُ السن والفحصُ الأولي */
function condIsFurc(c){ if (typeof c === 'string') c = getCondition(c); return !!(c && c.cond_grp === 'furc'); }
function furcRefusal(num, t){
  if (!t || t.cond_grp !== 'furc') return '';
  return condRootList(num).length > 1 ? '' : 'إصابة مفترق الجذور تُسجَّل على سنٍّ متعدّد الجذور (الأرحاء والضاحك الأول العلوي)';
}
function getCondition(id){
  if (!id) return null;
  for (var i=0;i<COND_LIBRARY.length;i++) if (COND_LIBRARY[i].id === id) return COND_LIBRARY[i];
  return null;
}
function isConditionKey(key){ return !!getCondition(key); }
/* 27/11: «تشخيص» أم «حالة سريرية» — كلمةُ الواجهة لعنصر المكتبة (مفتاحاً كان أو تعريفاً) */
function condIsDx(c){ if (typeof c === 'string') c = getCondition(c); return !!(c && c.cond_kind === 'dx'); }
function condWord(c){ return condIsDx(c) ? 'تشخيص' : 'حالة سريرية'; }
/* كلُّ صفوف السن حالاتُ مكتبة؟ (تُستدعى فقط حين تكون الحالةُ المسيطرة 'condition'،
   وعندها لا يوجد صفٌّ بحالةٍ أخرى أصلاً). تقرؤها طبقتا التعتيم: الوجهي والإطباقي. */
function condOnlyLibraryRows(num){
  var sm = teethMap[String(num)] || {}, any = false;
  for (var k in sm) {
    if (k === '__status' || k === '__review' || k === '__unit' || !sm[k]) continue;
    if (!isConditionKey(sm[k])) return false;
    any = true;
  }
  return any;
}
/* v435: حالاتٌ تغيّر **تشريحَ** الرسم لا ترمزَه فقط:
   «جذر متبقٍّ» ⇒ لا تاجَ أصلاً (draw='no-crown') · «انحسار لثوي» ⇒ خطُّ اللثة المرسوم
   ينزاح نحو الذروة فينكشف جزءٌ من الجذر (draw='gum'). المسندان يقرآن خريطةَ السن
   المفلترة نفسها التي يرسم منها buildTooth، فشريحةُ الفلترة تسري عليهما تلقائياً. */
function condDrawFlag(sm, flag){
  if (!sm) return false;
  for (var k in sm) {
    if (k === '__status' || k === '__review' || k === '__unit' || !sm[k]) continue;
    var d = getCondition(sm[k]);
    if (d && d.cond_draw === flag) return true;
  }
  return false;
}
/* مقدارُ الانزياح اللثوي بوحدات viewBox (التاجُ ~70 وحدة ≈ 10مم) ⇒ ~1.7مم: واضحٌ بلا مبالغة */
var COND_GUM_SHIFT = 12;
/* إزاحةُ السن المنطمر نحو الجذر (وحدات viewBox) — ~2مم: يُقرأ خارج مستوى الإطباق بلا خروجٍ عن الخلية */
var COND_IMPACT_SHIFT = 26;
/* تصغيرُ ظلّه بالمنظر الإطباقي — سنٌّ لم يبزغ لا يملك سطحاً إطباقياً بكامل حجمه */
var COND_IMPACT_OCC_SCALE = 0.5;
/* C3: شفافيةُ جسم السن غير البازغ بالمنظرين — يُقرأ «موجودٌ بمكانه ولم يظهر بعد»؛
   أخفُّ من «مخطّط» (0.55) كي لا يُقرأ كحالة علاج، والحدُّ المنقّط يميّزه نهائياً. */
var COND_UNERUPTED_OPACITY = 0.38;
/* C3: سنٌّ لا مواقعَ سبرٍ له (غير بازغ) — يقرؤه perioIsExtracted بـpp-modules.js */
function condPerioSkip(sm){
  if (!sm) return false;
  for (var k in sm) {
    if (k === '__status' || k === '__review' || k === '__unit' || !sm[k]) continue;
    var d = getCondition(sm[k]);
    if (d && d.cond_perio === 'skip') return true;
  }
  return false;
}
/* تعارضُ سطح: حالةُ سطحٍ لا تُكتب فوق علاجٍ مسجَّل على السطح نفسه أو على ترميبٍ مركّبٍ
   يشمله — المفتاحُ الأساسي صفٌّ واحدٌ لكل سطح، فالكتابةُ كانت ستمحو العلاج بصمت. */
function condSurfaceConflict(num, surf){
  var sm = teethMap[String(num)] || {}, target = String(surf || '');
  var isRootTarget = /^R[123]$/.test(target), letters = target.split('');
  for (var k in sm) {
    if (k === '__status' || k === '__review' || k === '__unit' || !sm[k]) continue;
    if (isConditionKey(sm[k])) continue;                 // حالةٌ أخرى تُستبدل بلا مانع
    if (isRootTarget) {                                  /* v434: الجذرُ المنقور محجوزٌ بعلاجٍ لبّي؟ */
      if (/^R[123]+$/.test(k) && k.indexOf(target) !== -1) return k;
      continue;
    }
    if (!/^[MODBLIV]+$/.test(k)) continue;               // أسطحُ التاج وحدها
    for (var i = 0; i < letters.length; i++) if (k.indexOf(letters[i]) !== -1) return k;
  }
  return null;
}
/* v434: حالةٌ محصورةٌ بأسطحٍ بعينها (التماسُ المفتوح بين سنّين ⇒ إنسي/وحشي).
   تُعيد رسالةَ الرفض أو null. */
/* ═══ السنُّ الزائد (ج1): الخريطة · الأسماء · الرمز ═══════════════════════════════════════════
   صفُّ الوجود (SN) بخريطته المستقلة كصفِّ الجهاز المتحرك (M202): لا يدخل teethMap فلا يقرؤه أيُّ راسمٍ
   أو عدّادٍ أو مُزيلٍ لأسطح السن — ومحوُ صفوف السن (القلع المنجز · «سليم») لا يطاله. */
var supMap = {}, _supLiveRef = null;
function supReset(){ supMap = {}; }
function supTake(row){
  if (!row || row.surface !== SUP_SURFACE) return false;
  if (isSupTooth(row.tooth_num)) supMap[String(row.tooth_num)] = { st: row.status || 'condition' };
  return true;   /* رمزٌ غير قانوني يُبلَع أيضاً — لا يتسرّب إلى teethMap */
}
function supHistBegin(){ if (_supLiveRef === null) _supLiveRef = supMap; supMap = {}; }
function supHistEnd(){ if (_supLiveRef !== null) { supMap = _supLiveRef; _supLiveRef = null; } }
function supExists(code){ return !!supMap[String(code)]; }
function supCodes(){ return Object.keys(supMap).filter(isSupTooth); }
/* ج3 (البيريو): الأسنانُ الزائدة الموجودة الآن بمضيفٍ دائم (الأرباع 1–4) — من الخريطة **الحيّة** حتى بالعرض
   التاريخي (كـperioIsExtracted)، بلا المقلوع. لا عمودَ لها بجدول القياسات: ملاحظةٌ لكلٍّ منها بصندوق «أسنان زائدة». */
function supPerioCodes(){
  var m = _supLiveRef || supMap, saved = teethMap;
  var live = (window.__historyMode && typeof liveTeethMapRef !== 'undefined' && liveTeethMapRef) ? liveTeethMapRef : null;
  if (live) teethMap = live;
  try {
    return Object.keys(m).filter(function(c){ return isSupTooth(c) && Math.floor(supHost(c) / 10) <= 4 && !isExtractionDone(c); }).sort();
  } finally { teethMap = saved; }
}
/* السنُّ الظاهر بالمخطط مكانَ رقمٍ دائم/لبني (التسنينُ المختلط يبدّل المواضع 1–5) */
function supTwin(n){ n = parseInt(n, 10); var p = n % 10; if (p < 1 || p > 5) return null; return n >= 51 ? n - 40 : n + 40; }
function supActiveHas(n){ n = parseInt(n, 10); return activeUpper().indexOf(n) !== -1 || activeLower().indexOf(n) !== -1; }
function supShown(n){ n = parseInt(n, 10); if (supActiveHas(n)) return n; var t = supTwin(n); return (t && supActiveHas(t)) ? t : null; }
/* الجارُ الإنسي للمضيف كما يظهر (الخطُّ الناصف: نظيرُه بالربع المقابل) */
function supMesialNb(h){
  h = parseInt(h, 10); var q = Math.floor(h / 10), p = h % 10;
  if (p === 1) return (q % 2 === 1 ? q + 1 : q - 1) * 10 + 1;   /* 11↔21 · 41↔31 · 51↔61 · 81↔71 */
  return supShown(h - 1) || (h - 1);
}
/* الجارُ الوحشي كما يظهر بالربع نفسه (null = آخرُ سن) */
function supDistalNb(h){
  h = parseInt(h, 10);
  var arch = archOf(h), i = arch.indexOf(supShown(h) || h); if (i === -1) return null;
  var qn = normQuad(h), step = (qn === 1 || qn === 4) ? 1 : -1, j = i + step;   /* المصفوفةُ 28→21 ثم 11→18 */
  if (j < 0 || j >= arch.length) return null;
  return normQuad(arch[j]) === qn ? arch[j] : null;
}
/* الرمزُ القانوني لموضعٍ حول المضيف: M · D · B · L (null = موضعٌ لا يوجد) */
function supCode(host, where){
  host = parseInt(host, 10); if (!supValidHost(host)) return null;
  var q = Math.floor(host / 10), p = host % 10, c;
  if (where === 'B') c = host * 10 + 3;
  else if (where === 'L') c = host * 10 + 4;
  else if (where === 'M') c = (p === 1) ? ((q === 2 || q === 3 || q === 6 || q === 7) ? (q % 2 === 0 ? q - 1 : q + 1) * 100 + 11 : host * 10 + 1) : host * 10 + 1;
  else if (where === 'D') { var nb = supDistalNb(host); c = nb ? nb * 10 + 1 : host * 10 + 2; }
  else return null;
  return isSupTooth(c) ? c : null;
}
/* «بين 12 و13» · «وحشي 18» · «دهليزي 16» · «حنكي 16» / «لساني 46» — بلا 51–82 (لبنيٌّ بـFDI) */
function supPlace(code){
  var h = supHost(code), p = supPos(code), up = (normQuad(h) === 1 || normQuad(h) === 2), hs = supShown(h) || h;
  if (p === 1) { var nb = supMesialNb(h); return 'بين ' + (h % 10 === 1 ? Math.min(hs, nb) + ' و' + Math.max(hs, nb) : nb + ' و' + hs); }
  if (p === 2) return 'وحشي ' + hs;
  if (p === 3) return 'دهليزي ' + hs;
  return (up ? 'حنكي ' : 'لساني ') + hs;
}
function supName(code){ return 'سن زائد ' + supPlace(code); }
/* رقمُ السن بالجُمل: «السن 12» كما هو · «السن الزائد بين 12 و13» للزائد */
function toothRef(n){ return isSupTooth(n) ? 'الزائد ' + supPlace(n) : n; }
/* v584 → ج1: شارةُ السن بقوائم الجلسات */
function sessionToothChipText(num, surface){
  if (num === null || num === undefined || num === '') return '';
  return isSupTooth(num) ? supName(num) : 'سن ' + num;
}
function condSurfaceNotAllowed(def, surf){
  if (!def || !def.cond_only) return null;
  var s = String(surf || '');
  for (var i = 0; i < def.cond_only.length; i++) if (s === def.cond_only[i]) return null;
  var L = { M:'الإنسي', D:'الوحشي', B:'الدهليزي', L:'اللساني', O:'الإطباقي', I:'القاطع', V:'العنقي' }, names = [];
  for (i = 0; i < def.cond_only.length; i++) names.push(L[def.cond_only[i]] || def.cond_only[i]);
  if (def.symbol === 'gap') return '🩺 «' + def.name + '» يُسجَّل على السطح الإنسي أو الوحشي (نقطة التماس مع السن المجاور)';
  return '🩺 «' + def.name + '» يُسجَّل على: ' + names.join(' / ') + ' (الجهةُ المنقورة = الاتجاه)';
}
/* v576: التماسُ المفتوح حدثٌ **بين سنّين** لا على سنٍّ واحد (المعيارُ: خطٌّ على إنسيّ
   سنٍّ وخطٌّ على وحشيّ جاره). يُسجَّل حيث نُقر (M/D) ويُرسم خطاً واحداً على حافّة
   ذلك السطح، **والجارُ يرسم خطَّه على حافّته المقابلة** عبر هذا المسند — بلا كتابةٍ
   على الجار (#668: الأثرُ البنيوي عبر مسندٍ واحد تقرؤه كلُّ المواضع). */
var COND_CONTACT_ID = 'cond-open-contact';
/* جيرانُ نقطة التماس بجهةٍ: [{num, surf}] — السطحُ المقابل: إنسيُّ السن ↔ وحشيُّ الأمامي،
   وعبر الخطِّ الناصف إنسيٌّ ↔ إنسيٌّ (11↔21 · 31↔41 · 51↔61 · 71↔81). التسنينُ المختلط:
   النظيرُ اللبني/الدائم للجار يُفحص أيضاً (16 ↔ 15 أو 55)، والرحى اللبنية الثانية
   تجاور الرحى الدائمة الأولى (55 ↔ 16). */
function proximalNeighbors(num, side){
  var n = parseInt(num, 10), q = Math.floor(n / 10), pos = n % 10, prim = isPrimaryTooth(n), out = [];
  if (!(q >= 1 && q <= 8) || !(pos >= 1 && pos <= 8)) return out;
  function add(qq, pp, surf){ if (qq >= 1 && qq <= 8 && pp >= 1 && pp <= (qq >= 5 ? 5 : 8)) out.push({ num: String(qq * 10 + pp), surf: surf }); }
  var twin = prim ? q - 4 : q + 4;
  if (side === 'M') {
    if (pos > 1) { add(q, pos - 1, 'D'); add(twin, pos - 1, 'D'); }
    else { var cq = (q % 2 === 1) ? q + 1 : q - 1; add(cq, 1, 'M'); add(prim ? cq - 4 : cq + 4, 1, 'M'); }
  } else if (side === 'D') {
    if (pos < (prim ? 5 : 8)) { add(q, pos + 1, 'M'); add(twin, pos + 1, 'M'); }
    else if (prim) add(q - 4, 6, 'M');
  }
  return out;
}
/* جهتا التماس المفتوح المرئيتان على هذا السن: ما سُجِّل عليه + ما سجّله جارُه على
   السطح المقابل. تقرأ خريطةَ الجار بالفلترة نفسها التي تصل buildTooth (العرضُ التاريخي). */
function condContactSides(num, sm){
  var res = { M: false, D: false }, s, i;
  for (s in res) if (sm && sm[s] === COND_CONTACT_ID) res[s] = true;
  for (s in res) {
    if (res[s]) continue;
    var nb = proximalNeighbors(num, s);
    for (i = 0; i < nb.length; i++) {
      var raw = (typeof teethMap !== 'undefined' && teethMap) ? teethMap[nb[i].num] : null;
      if (!raw) continue;
      var nsm = (typeof chartFilterSM === 'function') ? chartFilterSM(raw) : raw;
      if (nsm && nsm[nb[i].surf] === COND_CONTACT_ID) { res[s] = true; break; }
    }
  }
  return res;
}
/* خطُّ التماس المفتوح: عموديٌّ على حافّة السطح الإنسي/الوحشي، مقصوصٌ بصورة التاج */
function condContactLineSvg(x, y0, y1, clipId){
  var d = getCondition(COND_CONTACT_ID) || {};
  return '<line class="cond-contact" x1="' + x + '" y1="' + y0 + '" x2="' + x + '" y2="' + y1 + '" '
       + 'stroke="' + (d.stroke || '#115e59') + '" stroke-width="3.4" stroke-linecap="round"'
       + (clipId ? ' clip-path="url(#' + clipId + ')"' : '') + ' pointer-events="none"/>';
}
/* حالةُ سنٍّ على مستوى السن (سطح COND) — تقرؤها الرسومُ والتلميحُ وزرُّ الإزالة */
function toothConditionKey(num){
  var sm = teethMap[String(num)] || {};
  return isConditionKey(sm[COND_SURFACE]) ? sm[COND_SURFACE] : null;
}
/* رمزُ الحالة: أشكالٌ هندسية صرفة (لا محارف) بلون الحالة — نمطُ مفردات Dentrix
   Ascend للحالات. يُرسم داخل مجموعةِ السن، ويُعاد قلبُه حول مركزه بالفك العلوي
   (المجموعةُ مقلوبةٌ عمودياً) فيبقى معتدلاً. بلا أحداثِ مؤشّر: الأسطحُ تحته تُنقر. */
/* v434: أين يُرسم الرمز؟ حيث سُجِّل بالضبط — لا مركزَ التاج دائماً.
   جذر (R1/R2/R3) ⇒ منتصفُ القناة · سطحُ تاجٍ ⇒ مركزُ مستطيله · COND ⇒ الذروةُ للخراج
   ووسطُ التاج لغيره. */
function condAnchorFor(anat, key, def){
  var i;
  if (/^R[123]$/.test(key)) {
    for (i = 0; i < anat.roots.length; i++) {
      var r = anat.roots[i];
      if (r.key !== key) continue;
      if (def && def.cond_anchor === 'apex') return { x: r.canalApexCx, y: r.canalBot - 3, size: 21 };   /* DX: تشخيصٌ حول ذروي على جذرٍ بعينه ⇒ عند ذروته */
      return { x: (r.canalTopCx + r.canalApexCx) / 2,
               y: r.canalTop + (r.canalBot - r.canalTop) * 0.55, size: 22 };
    }
  }
  if (key === FURC_SURFACE) {
    /* M314: عند المفترق نفسه — الأرحاءُ من هندسة الجذع (furcationY)، والضاحكُ الأول العلوي عند تشعّبه (55% من طول الجذر) */
    var _fy = anat.furcationY, _fr0 = anat.roots.length ? anat.roots[anat.roots.length - 1] : null;
    if (!_fy && _fr0) _fy = _fr0.canalTop + (_fr0.canalBot - _fr0.canalTop) * (anat.roots.length > 1 ? 0.55 : 0.3);
    if (!_fy) _fy = anat.cervicalY + 20;
    return { x: 50, y: _fy + 9, size: 18 };
  }
  if (key === COND_SURFACE) {
    if (def && def.cond_grp === 'pulp' && anat.roots.length) {   /* 28/11: التشخيصُ اللبّي يُرسم على الجذر — عند حجرة اللب (مدخل القناة) لا بمركز التاج */
      var _px = 0, _pt = Infinity, _pb = -Infinity;
      for (i = 0; i < anat.roots.length; i++) { _px += anat.roots[i].canalTopCx; _pt = Math.min(_pt, anat.roots[i].canalTop); _pb = Math.max(_pb, anat.roots[i].canalBot); }
      return { x: _px / anat.roots.length, y: _pt + (_pb - _pt) * (anat.roots.length > 1 ? 0.16 : 0.3), size: 19 };
    }
    if (def && def.cond_anchor === 'apex' && anat.roots.length) {
      var deep = anat.roots[0];
      for (i = 1; i < anat.roots.length; i++) if (anat.roots[i].canalBot > deep.canalBot) deep = anat.roots[i];
      return { x: deep.canalApexCx, y: deep.canalBot - 3, size: 21 };
    }
    return { x: 50, y: anat.crownTop + anat.crownH * 0.5, size: 26 };
  }
  /* v437: حالةٌ مرساتُها «حدُّ التاج والجذر» (الانحسار) — تُرسم بمنتصف شريط الجذر
     المنكشف بين خطِّ الـCEJ الثابت وخطِّ اللثة المُزاح، لا بمركز مستطيل السطح. */
  if (def && def.cond_anchor === 'cej') {
    return { x: 50, y: anat.cervicalY + (typeof COND_GUM_SHIFT !== 'undefined' ? COND_GUM_SHIFT : 12) * 0.5, size: 24 };
  }
  var rects = [anat.surfaces.O, anat.surfaces.B, anat.surfaces.L, anat.surfaces.left, anat.surfaces.right];
  for (i = 0; i < rects.length; i++) {
    var rr = rects[i];
    if (rr && rr.key === key) {
      return { x: rr.x + rr.w / 2, y: rr.y + rr.h / 2, size: Math.min(rr.w, rr.h) * 0.9 + 6 };
    }
  }
  return { x: 50, y: anat.crownTop + anat.crownH * 0.5, size: 26 };   /* مركّبٌ أو لساني */
}
/* v578: سهمٌ من (x1,y1) إلى (x2,y2) برأسٍ عند النهاية — الانزياحُ يُشير إلى جهة الحركة */
function condArrowSvg(x1, y1, x2, y2, c, size){
  var ang = Math.atan2(y2 - y1, x2 - x1), h = size * 0.32, a1 = ang + Math.PI * 0.8, a2 = ang - Math.PI * 0.8;
  return '<path d="M ' + x1 + ' ' + y1 + ' L ' + x2 + ' ' + y2 + ' M ' + (x2 + h*Math.cos(a1)) + ' ' + (y2 + h*Math.sin(a1)) + ' L ' + x2 + ' ' + y2
       + ' L ' + (x2 + h*Math.cos(a2)) + ' ' + (y2 + h*Math.sin(a2)) + '" fill="none" stroke="' + c + '" stroke-width="' + (size*0.15) + '" stroke-linecap="round" stroke-linejoin="round"/>';
}
/* v581: مستطيلاتُ مفتاحٍ تاجيٍّ (مفرد أو مركّب كـMOD) من قائمة مستطيلاتٍ تحمل .key — بترتيب الحروف */
function condRectsFor(rects, key){
  var out = [], k = String(key || ''), i, j;
  if (!/^[MODBLIV]+$/.test(k)) { for (i = 0; i < rects.length; i++) if (rects[i] && rects[i].key === k) out.push(rects[i]); return out; }
  for (i = 0; i < k.length; i++) for (j = 0; j < rects.length; j++) if (rects[j] && rects[j].key === k.charAt(i)) out.push(rects[j]);
  return out;
}
/* v578: حالةٌ تملأ مساحةَ سطحها (تسوس: صلب · تآكل: نقاط) — مقصوصةٌ بصورة التاج، بلا أحداثِ مؤشّر */
function condSurfaceFillSvg(def, x, y, w, h, clipId, rx){
  if (!def || !def.symbol) return '';
  var cp = clipId ? ' clip-path="url(#' + clipId + ')"' : '', g = '';
  if (def.symbol === 'solid') {
    g = '<rect x="' + x + '" y="' + y + '" width="' + w + '" height="' + h + '"' + (rx ? ' rx="' + rx + '"' : '') + ' fill="' + def.fill + '" fill-opacity="0.62" stroke="' + def.stroke + '" stroke-width="0.8"' + cp + '/>';
  } else if (def.symbol === 'dotted') {
    var step = Math.max(4, Math.min(w, h) / 3.2), rr = step * 0.22;
    for (var yy = y + step/2; yy < y + h; yy += step) for (var xx = x + step/2; xx < x + w; xx += step)
      g += '<circle cx="' + xx.toFixed(1) + '" cy="' + yy.toFixed(1) + '" r="' + rr.toFixed(1) + '" fill="' + def.stroke + '"' + cp + '/>';
  } else return '';
  return '<g class="cond-sym cond-fill" pointer-events="none">' + g + '</g>';
}
/* v578: سهمُ الانزياح من مركز التاج نحو مركز السطح المنقور (الجهة = الاتجاه) */
function condDriftSvg(def, cx, cy, tx, ty, size, isUpper){
  var dx = tx - cx, dy = ty - cy, len = Math.sqrt(dx*dx + dy*dy) || 1, ux = dx/len, uy = dy/len;
  var g = condArrowSvg(cx - ux*size*0.45, cy - uy*size*0.45, cx + ux*size*0.45, cy + uy*size*0.45, def.stroke, size);
  /* بالعلوي تُقلب المجموعةُ عمودياً — السهمُ اتجاهيٌّ فيتبع القلبَ ولا يُعاد قلبُه */
  return '<g class="cond-sym cond-drift" pointer-events="none">' + g + '</g>';
}
function conditionSymbolSvg(def, cx, cy, size, isUpper){
  if (!def || !def.symbol) return '';
  var k = def.symbol, c = def.stroke || '#444', f = def.fill || '#888', r = size/2, g = '';
  if (k === 'fracture') {
    g = '<path d="M ' + (cx-r*0.45) + ' ' + (cy-r) + ' L ' + (cx+r*0.35) + ' ' + (cy-r*0.25)
      + ' L ' + (cx-r*0.35) + ' ' + (cy+r*0.25) + ' L ' + (cx+r*0.45) + ' ' + (cy+r) + '" '
      + 'fill="none" stroke="' + c + '" stroke-width="' + (size*0.16) + '" stroke-linecap="round" stroke-linejoin="round"/>';
  } else if (k === 'waves') {
    for (var w=-1; w<=1; w++) {
      var wy = cy + w*r*0.55;
      g += '<path d="M ' + (cx-r) + ' ' + wy + ' Q ' + (cx-r*0.5) + ' ' + (wy-r*0.35) + ' ' + cx + ' ' + wy
         + ' Q ' + (cx+r*0.5) + ' ' + (wy+r*0.35) + ' ' + (cx+r) + ' ' + wy + '" '
         + 'fill="none" stroke="' + c + '" stroke-width="' + (size*0.12) + '" stroke-linecap="round"/>';
    }
  } else if (k === 'hatch') {
    g = '<rect x="' + (cx-r) + '" y="' + (cy-r*0.6) + '" width="' + (2*r) + '" height="' + (1.2*r) + '" rx="' + (r*0.25) + '" fill="' + f + '" fill-opacity="0.35" stroke="' + c + '" stroke-width="' + (size*0.09) + '"/>';
    for (var h=-1; h<=1; h++) {
      g += '<line x1="' + (cx + h*r*0.55 - r*0.28) + '" y1="' + (cy+r*0.5) + '" x2="' + (cx + h*r*0.55 + r*0.28) + '" y2="' + (cy-r*0.5) + '" stroke="' + c + '" stroke-width="' + (size*0.1) + '" stroke-linecap="round"/>';
    }
  } else if (k === 'chevron') {
    /* v437: عودةُ شكل v430 حرفياً بطلب المالك (خطُّ الحافة + السهم تحته) — تغيّر موضعُه
       لا شكلُه: صار عند حدِّ التاج والجذر (anchor:'cej'). */
    g = '<path d="M ' + (cx-r) + ' ' + (cy-r*0.45) + ' L ' + cx + ' ' + (cy+r*0.5) + ' L ' + (cx+r) + ' ' + (cy-r*0.45) + '" '
      + 'fill="none" stroke="' + c + '" stroke-width="' + (size*0.15) + '" stroke-linecap="round" stroke-linejoin="round"/>'
      + '<line x1="' + (cx-r) + '" y1="' + (cy-r*0.9) + '" x2="' + (cx+r) + '" y2="' + (cy-r*0.9) + '" stroke="' + c + '" stroke-width="' + (size*0.11) + '" stroke-linecap="round"/>';
  } else if (k === 'abscess') {
    /* 28/11: الخراج — آفةٌ ممتلئة عند الذروة (دائرةٌ بهالة)، كمعيار الترميز الورقي «دائرة عند ذروة الجذر» */
    g = '<circle cx="' + cx + '" cy="' + cy + '" r="' + (r*0.98) + '" fill="' + f + '" fill-opacity="0.26" stroke="' + c + '" stroke-width="' + (size*0.06) + '"/>'
      + '<circle cx="' + cx + '" cy="' + cy + '" r="' + (r*0.5) + '" fill="' + f + '" stroke="' + c + '" stroke-width="' + (size*0.05) + '"/>';
  } else if (k === 'apical') {
    /* الالتهاب حول الذروي — شفوفيةٌ حول الذروة: حلقةٌ مفرّغة (بلا قلبٍ ممتلئ ⇒ تُميَّز عن الخراج بنظرة) */
    g = '<circle cx="' + cx + '" cy="' + cy + '" r="' + (r*0.82) + '" fill="' + f + '" fill-opacity="0.16" stroke="' + c + '" stroke-width="' + (size*0.13) + '"/>';
  } else if (k === 'furc1' || k === 'furc2' || k === 'furc3') {
    /* M314: رموزُ المفترق بعُرف مخططات اللثة — I: ∧ مفتوح · II: مثلثٌ مفرّغ · III: مثلثٌ ممتلئ؛ والرأسُ نحو التاج (سقف المفترق).
       هالةٌ بلون الخلفية تحته فيُقرأ فوق ظلّ المفترق وفوق أي علاجٍ جذري. */
    var _fp = 'M ' + (cx-r*0.82) + ' ' + (cy+r*0.62) + ' L ' + cx + ' ' + (cy-r*0.78) + ' L ' + (cx+r*0.82) + ' ' + (cy+r*0.62) + (k === 'furc1' ? '' : ' Z');
    g = '<path d="' + _fp + '" fill="none" stroke="#ffffff" stroke-opacity="0.85" stroke-width="' + (size*0.3) + '" stroke-linecap="round" stroke-linejoin="round"/>'
      + '<path d="' + _fp + '" fill="' + (k === 'furc3' ? c : (k === 'furc2' ? '#ffffff' : 'none')) + '" stroke="' + c + '" stroke-width="' + (size*0.15) + '" stroke-linecap="round" stroke-linejoin="round"/>';
  } else if (k === 'pulp') {
    g = '<circle cx="' + cx + '" cy="' + cy + '" r="' + (r*0.5) + '" fill="' + f + '" stroke="' + c + '" stroke-width="' + (size*0.1) + '"/>'
      + '<circle cx="' + cx + '" cy="' + cy + '" r="' + (r*0.86) + '" fill="none" stroke="' + c + '" stroke-width="' + (size*0.07) + '" stroke-dasharray="2 2"/>';
  } else if (k === 'solid') {
    /* v578: مربّعٌ صلبٌ (لافتةٌ فقط — على المخطط تُملأ مساحةُ السطح نفسها: condSurfaceFillSvg) */
    g = '<rect x="' + (cx-r*0.8) + '" y="' + (cy-r*0.8) + '" width="' + (1.6*r) + '" height="' + (1.6*r) + '" rx="' + (r*0.2) + '" fill="' + f + '" fill-opacity="0.75" stroke="' + c + '" stroke-width="' + (size*0.08) + '"/>';
  } else if (k === 'dotted') {
    for (var dy=-1; dy<=1; dy++) for (var dx=-1; dx<=1; dx++) g += '<circle cx="' + (cx+dx*r*0.55) + '" cy="' + (cy+dy*r*0.55) + '" r="' + (r*0.17) + '" fill="' + c + '"/>';
  } else if (k === 'arrow') {
    /* v578: سهمٌ أفقي (لافتة)؛ على المخطط يُوجَّه نحو السطح المنقور: condArrowSvg */
    g = condArrowSvg(cx-r*0.9, cy, cx+r*0.9, cy, c, size);
  } else if (k === 'impacted') {
    /* v576: السهمُ يشير **نحو الذروة** (اتجاهُ المحور الطولي للسن المنطمر — داخل العظم):
       +y بالإحداثيات المحلية = ذرويٌّ بالفكين، فلا يُقلب بالعلوي (انظر noFlip أدناه):
       سفلي ↘ · علوي ↗. قبل v576 كان يُثبَّت ↗ على الشاشة فيصير بالسفلي نحو الإطباق. */
    g = '<path d="M ' + (cx-r*0.9) + ' ' + (cy-r*0.9) + ' L ' + (cx+r*0.9) + ' ' + (cy+r*0.9) + '" stroke="' + c + '" stroke-width="' + (size*0.15) + '" stroke-linecap="round"/>'
      + '<path d="M ' + (cx+r*0.15) + ' ' + (cy+r*0.9) + ' L ' + (cx+r*0.9) + ' ' + (cy+r*0.9) + ' L ' + (cx+r*0.9) + ' ' + (cy+r*0.15) + '" '
      + 'fill="none" stroke="' + c + '" stroke-width="' + (size*0.13) + '" stroke-linecap="round" stroke-linejoin="round"/>';
  } else if (k === 'unerupted') {
    /* C3: حرفُ «U» هندسياً (اصطلاحُ Dentrix) — مفتوحُ الأعلى، بلا تعبئة */
    g = '<path d="M ' + (cx-r*0.62) + ' ' + (cy-r*0.85) + ' L ' + (cx-r*0.62) + ' ' + (cy+r*0.15)
      + ' Q ' + (cx-r*0.62) + ' ' + (cy+r*0.9) + ' ' + cx + ' ' + (cy+r*0.9)
      + ' Q ' + (cx+r*0.62) + ' ' + (cy+r*0.9) + ' ' + (cx+r*0.62) + ' ' + (cy+r*0.15)
      + ' L ' + (cx+r*0.62) + ' ' + (cy-r*0.85) + '" fill="none" stroke="' + c + '" stroke-width="' + (size*0.15) + '" stroke-linecap="round" stroke-linejoin="round"/>';
  } else if (k === 'ring') {
    g = '<circle cx="' + cx + '" cy="' + cy + '" r="' + (r*0.8) + '" fill="none" stroke="' + c + '" stroke-width="' + (size*0.15) + '"/>';
  } else if (k === 'gap') {
    g = '<line x1="' + (cx-r*0.55) + '" y1="' + (cy-r*0.8) + '" x2="' + (cx-r*0.55) + '" y2="' + (cy+r*0.8) + '" stroke="' + c + '" stroke-width="' + (size*0.15) + '" stroke-linecap="round"/>'
      + '<line x1="' + (cx+r*0.55) + '" y1="' + (cy-r*0.8) + '" x2="' + (cx+r*0.55) + '" y2="' + (cy+r*0.8) + '" stroke="' + c + '" stroke-width="' + (size*0.15) + '" stroke-linecap="round"/>';
  } else return '';
  /* كلُّ الرموز تُقلب مضاداً حول مركزها بالفك العلوي فتبقى معتدلةً على الشاشة
     (v437: أُلغي استثناءُ v436 مع عودة شكل الانحسار القديم). */
  /* v576: سهمُ الانطمار اتجاهيٌّ (ذروي) فيتبع قلبَ المجموعة ولا يُقلب مضاداً */
  var noFlip = (k === 'impacted');
  if (k === 'furc1' || k === 'furc2' || k === 'furc3') noFlip = true;   /* M314: رأسُ رمز المفترق نحو التاج بالفكّين */
  var open = (isUpper && !noFlip)
    ? '<g class="cond-sym" transform="translate(0,' + (2*cy) + ') scale(1,-1)" pointer-events="none">'
    : '<g class="cond-sym" pointer-events="none">';
  return open + g + '</g>';
}

/* ── Space maintainer (حافظ مسافة) helpers ──
   Detected by key/name (ortho precedent) so old clinics whose stored row still has
   target_part='arch' work without any data migration. All spacer behavior is gated
   on window.__m61 (Migration 61 applied) — pre-migration the UI is unchanged. */
/* M146: نوعُ الأسنان على مستوى العلاج (مكافئُ شرط Primary/Permanent بـAuto Codes عند
   Open Dental). مصدرٌ واحد تقرؤه المداخلُ الثلاثة التي تقرن علاجاً بسنّ: مودال السن
   (isAllowed) · التحديد المتعدد (batchAllowed) · الفحص الأولي (examAllowed).
   أيُّ قيمةٍ غير 'primary'/'permanent' = الكل ⇒ الكاشُ القديم وما قبل M146 بلا حجب. */
function txDentitionOk(t, n){
  var sc = t && t.dentition_scope;
  if (sc !== 'primary' && sc !== 'permanent') return true;
  return (sc === 'primary') === isPrimaryTooth(n);
}
function txDentitionMsg(t){
  return (t && t.dentition_scope === 'primary') ? 'علاجٌ للأسنان اللبنية فقط' : 'علاجٌ للأسنان الدائمة فقط';
}
function isSpacerTreatment(t){
  if (!t) return false;
  var key = t.id || t.treatment_key || '';
  if (key === 'pedo-spacer') return true;
  return /حافظ\s*مسافة|spacer/i.test(key + ' ' + (t.name || ''));
}
function isSpacerKey(key){ return key ? isSpacerTreatment(getTreatment(key)) : false; }
function toothHasSpacer(num){
  var sm = teethMap[String(num)];
  return !!(sm && sm.SPACER && isSpacerKey(sm.SPACER));
}
function spacerColorFor(num){
  var sm = teethMap[String(num)]; if (!sm || !sm.SPACER) return null;
  var tr = getTreatment(sm.SPACER); return (tr && tr.fill) || '#d946ef';
}
/* Post-extraction site treatment (M63): stored on surface='SOCKET' of an extracted tooth,
   a separate row from the extraction (WHOLE='extracted') so the ghost is kept and the
   treatment colour renders on top. surface is a pure clinical LABEL — zero financial effect. */
function toothHasSocket(num){
  var sm = teethMap[String(num)];
  return !!(sm && sm.SOCKET);
}
function socketColorFor(num){
  var sm = teethMap[String(num)]; if (!sm || !sm.SOCKET) return null;
  var tr = getTreatment(sm.SOCKET); return (tr && tr.fill) || '#f97316';
}
/* Band & loop anatomy: the BAND goes on the abutment DISTAL to the gap (farther
   from the midline); the loop only RESTS against the mesial tooth — nothing is
   charted or drawn on it. Falls back to the same-quadrant abutment when the gap
   touches the midline. */
function spacerBandToothOf(gapNum, abA, abB){
  function pos(n){ return parseInt(n,10) % 10; }
  var gq = normQuad(gapNum), aq = normQuad(abA), bq = normQuad(abB);
  var inA = (aq === gq), inB = (bq === gq);
  if (inA && inB) return pos(abA) > pos(abB) ? abA : abB;
  if (inA) return abA;
  if (inB) return abB;
  return abB;
}

/* Contiguous run of SPACER-marked teeth around num (abutments + gap). */
function spacerUnitOf(num){
  var arch = archOf(num), idx = arch.indexOf(parseInt(num,10));
  if (idx < 0) return [parseInt(num,10)];
  var s = idx, e = idx;
  while (s > 0 && toothHasSpacer(arch[s-1])) s--;
  while (e < arch.length - 1 && toothHasSpacer(arch[e+1])) e++;
  return arch.slice(s, e + 1);
}

/* Is this stored treatment_key a bridge treatment (built-in 'bridge' or any custom variant)? */
function isBridgeKey(key) {
  if (!key) return false;
  if (key === 'bridge') return true;
  var tr = getTreatment(key);
  return !!(tr && tr.target_part === 'bridge');
}

/* Is this stored treatment_key an extraction (built-in 'extracted' or any custom variant)? */
function isExtractionKey(key) {
  if (!key) return false;
  if (key === 'extracted') return true;
  var tr = getTreatment(key);
  return !!(tr && tr.target_part === 'extraction');
}

/* Get the treatment status for a surface of a tooth.
   Returns: 'planned' / 'completed' / 'existing_current' / 'existing_other' / 'existing' (legacy) / 'referred'
   Default 'completed' for legacy data without a stored status. */
function getStatus(num, surface) {
  var sm = teethMap[String(num)] || {};
  if (sm.__status && sm.__status[surface]) return sm.__status[surface];
  return 'completed';
}

/* Get the dominant status for a tooth (used for badge/indicator at tooth level).
   Priority: planned > completed > existing_current > existing_other > existing (legacy) > referred.
   EC outranks EO because it represents your own historical work (more clinically relevant).
   Legacy 'existing' falls between EO and referred so pre-migration data still surfaces. */
function getDominantStatus(num) {
  var sm = teethMap[String(num)] || {};
  if (!sm.__status) return 'completed';
  var statuses = [];
  for (var k in sm) {
    if (k === '__status') continue;
    var st = sm.__status[k] || 'completed';
    statuses.push(st);
  }
  if (statuses.indexOf('planned') >= 0) return 'planned';
  if (statuses.indexOf('completed') >= 0) return 'completed';
  if (statuses.indexOf('existing_current') >= 0) return 'existing_current';
  if (statuses.indexOf('existing_other') >= 0) return 'existing_other';
  if (statuses.indexOf('existing') >= 0) return 'existing';
  if (statuses.indexOf('referred') >= 0) return 'referred';
  if (statuses.indexOf('condition') >= 0) return 'condition';  // Phase 3 Feature F: weakest — actual treatments win
  return 'completed';
}

/* Is this stored treatment_key an implant (built-in 'implant' or any custom variant)? */
function isImplantKey(key) {
  if (!key) return false;
  if (key === 'implant') return true;
  var tr = getTreatment(key);
  return !!(tr && tr.target_part === 'implant');
}

function isBridgeTooth(num) {
  var sm = teethMap[String(num)] || {};
  // A tooth is a bridge member if it has any bridge treatment in any surface
  for (var k in sm) {
    if (isBridgeKey(sm[k])) return true;
  }
  return false;
}
/* Is this tooth an abutment (not a pontic)? Abutments have bridge at WHOLE; pontics have it at PONTIC */
function isBridgeAbut(num) {
  var sm = teethMap[String(num)] || {};
  return isBridgeKey(sm.WHOLE);
}
/* ═══ ج2 (27/12/2026 — طلب المالك «الزرع تحت الجسر»): الزرعةُ دعامةُ جسر ═══
   المراجعة: Open Dental و Dentally (الجسرُ يُرسم فوق الزرعة والزرعةُ برغيٌّ مستقل) · الترميز (كلُّ زرعةٍ تحمل الجسر لها مثبِّتها) ·
   سريرياً: جسرٌ على زرعتين هو الخيار الأول، وزرعةٌ مع سنٍّ طبيعي مقبولٌ بحالاتٍ ويُنبَّه إليه.
   النموذج: صفُّ الزرعة (WHOLE) لا يُمسّ؛ مثبِّتُ الجسر على الزرعة صفٌّ مستقل بسطح BRIDGE يحمل مفتاحَ الجسر ومعرّفَ وحدته
   (قيدُ القاعدة يقبل السطحَ أصلاً — بلا هجرة). فالزرعةُ تبقى زرعةً بكل مساراتها (ملف الزرع · الدعامة · الإزالة)، والجسرُ جسرٌ
   بكل مساراته (isBridgeTooth · الإزالة بمعرّف الوحدة · الإنجاز · خدمات الجسر). */
var IMPLANT_RETAINER_SURFACE = 'BRIDGE';
function isImplantRetainer(num) {
  var sm = teethMap[String(num)] || {};
  return isBridgeKey(sm[IMPLANT_RETAINER_SURFACE]) && isImplant(num);
}
/* لماذا لا تحمل هذه الزرعةُ جسراً ('' = تحمل) — ثابتُ السبب (لا يتبع حالةَ الجسر؛ الحالةُ بـ plannedExtRefusal):
   تاجٌ مفرد مسجَّل على الموقع (الزرعةُ تحمل تاجاً أو جسراً لا الاثنين) · زرعةٌ قديمة التسجيل ليست بسطح السن كاملاً. */
function implantRetainerWhy(num) {
  var sm = teethMap[String(num)] || {};
  if (!isImplantKey(sm.WHOLE)) return 'زرعة السن ' + toothRef(num) + ' مسجَّلة بصيغة قديمة — أعد تسجيلها ثم أضف الجسر';
  var c = (window.SyImplantSvc && window.SyImplantSvc.crownOf) ? window.SyImplantSvc.crownOf(num) : null;
  if (c) return 'على زرعة السن ' + toothRef(num) + ' «تاج على زرعة» ' + (c.st === 'planned' ? 'مخطّط' : 'مسجَّل') + ' — الزرعة تحمل تاجاً مفرداً أو جسراً، لا الاثنين. احذف التاج أولاً';
  return '';
}
/* زرعاتُ الوحدة التي ما زالت خطة (لم توضع) — جسرٌ غيرُ مخطّط لا يُسجَّل ولا يُنجز فوقها */
function plannedImplantsIn(teeth) {
  return (teeth || []).filter(function (n) { return isImplant(n) && implantRowsAllPlanned(n); });
}
function plannedImplantsPhrase(list) {
  return list.length === 1 ? 'زرعة السن ' + toothRef(list[0]) + ' مخطّطة ولم توضع بعد' : 'زرعات الأسنان ' + list.map(toothRef).join('، ') + ' مخطّطة ولم توضع بعد';
}
/* الوحدةُ تجمع زرعةً وسناً طبيعياً دعامتين؟ ⇒ نصُّ التنبيه ('' = لا) */
function bridgeMixedNote(unit) {
  var imp = [], nat = [];
  (unit || []).forEach(function (n) { if (isImplant(n)) imp.push(n); else if (!isExtracted(n)) nat.push(n); });
  if (!imp.length || !nat.length) return '';
  return 'الجسر يجمع ' + (imp.length === 1 ? 'الزرعة ' : 'الزرعات ') + imp.map(toothRef).join('، ') + ' مع ' + (nat.length === 1 ? 'السن الطبيعي ' : 'الأسنان الطبيعية ') + nat.map(toothRef).join('، ')
    + ' — الزرعة ثابتة بالعظم والسن يتحرك قليلاً، والخيار الأول جسرٌ على زرعتين';
}

/* M85.2 — is this tooth a PONTIC of a bridge unit? Two storage shapes count: the
   canonical PONTIC row, and the legacy pair (WHOLE='extracted' + a bridge row on
   another surface). An ULTRA-legacy pontic written straight into WHOLE='bridge'
   is indistinguishable from a retainer and is deliberately NOT counted here. */
function isPonticTooth(num) {
  var sm = teethMap[String(num)] || {};
  if (isBridgeKey(sm.PONTIC)) return true;
  return isBridgeTooth(num) && isExtracted(num);
}
/* M85.2 — the contiguous run of bridge teeth containing `num`, in arch order.
   A neighbour whose unit id differs from `num`'s own id (including null vs uuid)
   belongs to another generation/unit and terminates the run: M85 units are exact,
   so they are never merged with legacy rows by adjacency. */
function bridgeRunOf(num) {
  var arch = (UPPER_T.indexOf(num) >= 0) ? UPPER_T : LOWER_T;
  var i0 = arch.indexOf(num);
  if (i0 < 0 || !isBridgeTooth(num)) return [];
  var own = toothUnitId(num);
  var s = i0, e = i0;
  while (s > 0 && isBridgeTooth(arch[s-1]) && toothUnitId(arch[s-1]) === own) s--;
  while (e < arch.length-1 && isBridgeTooth(arch[e+1]) && toothUnitId(arch[e+1]) === own) e++;
  return arch.slice(s, e+1);
}
/* M85.2 — the prosthetic unit that owns `num` inside a LEGACY (uuid-less) run.
   Legacy rows carry no unit id, so one contiguous run may hold several bridges.
   The single invariant legacy data still preserves is clinical: a bridge spans a
   gap, so every unit holds >=1 pontic. Therefore a retainer<->retainer contact is
   a REAL boundary between two units only when a pontic remains on BOTH sides of
   it; otherwise that touching retainer is a double/pier retainer of the SAME unit.
   (The previous rule split at every retainer<->retainer contact — that is what
   stranded the second retainer of a double-abutment bridge as a lone abutment,
   and it split asymmetrically depending on which tooth was clicked.) */
function legacyBridgeUnitOf(num) {
  var run = bridgeRunOf(num);
  if (!run.length) return [num];
  function anyPontic(list) {
    for (var i = 0; i < list.length; i++) { if (isPonticTooth(list[i])) return true; }
    return false;
  }
  var segs = [], cur = [run[0]];
  for (var k = 1; k < run.length; k++) {
    if (!isPonticTooth(run[k-1]) && !isPonticTooth(run[k])
        && anyPontic(cur) && anyPontic(run.slice(k))) {
      segs.push(cur); cur = [];
    }
    cur.push(run[k]);
  }
  segs.push(cur);
  for (var g = 0; g < segs.length; g++) {
    if (segs[g].indexOf(num) >= 0) return segs[g];
  }
  return [num];
}

/* Is this tooth an implant? */
function isImplant(num) {
  var sm = teethMap[String(num)] || {};
  if (isImplantKey(sm.WHOLE)) return true;
  // Legacy fallback: any surface marked as implant
  for (var k in sm) {
    if (isImplantKey(sm[k])) return true;
  }
  return false;
}

/* Find bridge abutments: search outward from this missing tooth in BOTH directions
   along the same arch (upper or lower). Returns { mesial: num|null, distal: num|null,
   gap: [nums], implantBlock: {mesial, distal} }.
   "gap" = the contiguous missing teeth that share this bridge.
   IMPLANTS BLOCK the walk (they used to be silently skipped): a conventional
   bridge can never span across an implant — the body would have to cross the
   fixture site, and a natural tooth beyond it is not a valid abutment for this
   gap. The blocked side reports null + implantBlock so the caller can show a
   specific clinical message. An implant BEYOND the natural abutment is never
   reached (the walk stops at the abutment first) and stays untouched. */
function findBridgeAbutments(num, withImplants) {   /* ج2: withImplants ⇒ الزرعةُ الصالحة دعامةٌ (الجسر وحده؛ حافظُ المسافة كما كان) */
  var arch = archOf(num);
  var idx = arch.indexOf(num);
  if (idx < 0) return { mesial:null, distal:null, gap:[num], implantBlock:{mesial:false, distal:false} };
  // Walk LEFT: cross extracted teeth (multi-tooth gap); stop at first natural tooth
  var leftAbut = null, gap = [num], leftImplant = false;
  for (var i = idx - 1; i >= 0; i--) {
    if (isExtracted(arch[i])) { gap.unshift(arch[i]); continue; }
    if (isImplant(arch[i])) { leftImplant = true; if (withImplants && !implantRetainerWhy(arch[i])) leftAbut = arch[i]; break; }  // implant blocks — no abutment this side
    leftAbut = arch[i];
    break;
  }
  // Walk RIGHT
  var rightAbut = null, rightImplant = false;
  for (var j = idx + 1; j < arch.length; j++) {
    if (isExtracted(arch[j])) { gap.push(arch[j]); continue; }
    if (isImplant(arch[j])) { rightImplant = true; if (withImplants && !implantRetainerWhy(arch[j])) rightAbut = arch[j]; break; }
    rightAbut = arch[j];
    break;
  }
  return { mesial: leftAbut, distal: rightAbut, gap: gap,
           implantBlock: { mesial: leftImplant, distal: rightImplant } };
}

/* Build a dashed "ghost" silhouette for an extracted tooth (crown + roots),
   mirroring the dashed outline used in the occlusal view. The whole shape is
   clickable and opens the same modal as before (openToothModal(num,'WHOLE')). */
function extractedTipRows(num, sm) {
  var rows = '';
  var stBadge = function(sk){
    var st = (sm.__status && sm.__status[sk]) || null;
    if (!st || st === 'completed') return '';
    var col = STATUS_COLORS[st] || '#888';
    return ' <span style="display:inline-block;padding:0 5px;border-radius:6px;background:' + col + '33;color:' + col
         + ';font-size:10px;font-weight:700;margin-right:4px;">' + (STATUS_LABELS[st] || st) + '</span>';
  };
  var row = function(sk, label){
    var k = sm[sk]; if (!k) return;
    var t = getTreatment(k);
    rows += '<div class="tip-row"><span class="tip-dot" style="background:' + escapeHtml(T_FILL[k] || '#888') + '"></span><b>' + label + ':</b> '
          + escapeHtml(t ? t.name : k) + stBadge(sk) + tipRowOptBadge(num, sk, k, sm) + '</div>';
  };
  row('WHOLE', 'السن كاملاً');
  row('SOCKET', 'موقع القلع');
  row('SPACER', 'حافظ مسافة');
  row('CROWN_FULL', 'التاج كامل');
  for (var k in sm) {
    if (k === '__status' || k === '__review' || k === '__unit' || k === 'WHOLE' || k === 'SOCKET' || k === 'SPACER' || k === 'CROWN_FULL' || k === 'PONTIC') continue;
    if (!sm[k]) continue;
    row(k, (isRootCode(k) || isPostCode(k)) ? rootAreaLabelFor(k, num) : surfLabelFor(k, num));
  }
  return rows + sessionTipRows(num, sm);
}
/* ═══ السنُّ الزائد (ج1): مواضعُه بصفوف المخطط ═══════════════════════════════════════════════
   خليتُه خليةُ سنٍّ كاملة على رمزه (buildTooth · buildOcclusalTooth · شبحُ القلع) فكلُّ ما يُرسم على سنٍّ
   يُرسم عليه، وكلُّ نقرةٍ تمرّ بالقمع الواحد openToothModal. بين سنّين (1) ووراء آخر سن (2): خليةٌ بالصفّ
   بين الخليتين. دهليزي (3) وحنكي/لساني (4): «فوق/تحت المضيف» بممرٍّ يُفتح للصفّ كلّه حين يلزم فلا تنزاح
   محاذاةُ الأسنان (ممرُّ المنظر الوجهي جهةَ التاج؛ الإطباقيُّ: الدهليزيُّ جهةَ الخدّ والحنكيُّ/اللسانيُّ جهةَ الوسط).
   الصفوفُ DOM بترتيب 28→18 و38→48 والصفحةُ RTL: before = يمينُ السن البصري · after = يسارُه؛ والإنسيُّ
   يميناً بالربعين 1 و4 (مثبتٌ بمتصفح منذ v580). */
function supRowPlan(arch, isUpper){
  var plan = { before: {}, after: {}, lane: {}, laneB: false, laneL: false };
  function push(m, i, c){ (m[i] = m[i] || []).push(c); }
  supCodes().sort().forEach(function(c){
    if (isExtractionDone(c)) return;   /* قرارُ المالك (24 ت٢): القلعُ المنجز يُخفي السنَّ الزائد — لا شبحَ بين سنّين يوحي بسنٍّ ناقص؛ يبقى بالجلسات والسجل ويُعاد من منتقي المكان */
    var h = supHost(c), qn = normQuad(h);
    if ((qn === 1 || qn === 2) !== !!isUpper) return;
    var p = supPos(c), sh = supShown(h), i = sh ? arch.indexOf(sh) : -1, mr = (qn === 1 || qn === 4);
    if (i === -1) {   /* مضيفٌ لا يظهر بهذا التسنين (رحى دائمة بالوضع اللبني) ⇒ وراء آخر سنٍّ ظاهر بربعه */
      for (var k = 0; k < arch.length; k++) if (normQuad(arch[k]) === qn && (i === -1 || mr)) i = k;
      if (i === -1) return;
      push(mr ? plan.after : plan.before, i, c); return;
    }
    if (p === 1) push(mr ? plan.before : plan.after, i, c);
    else if (p === 2) push(mr ? plan.after : plan.before, i, c);
    else { push(plan.lane, i, c); if (p === 3) plan.laneB = true; else plan.laneL = true; }
  });
  return plan;
}
/* خليةُ السن الزائد بالمنظر الوجهي — موزّعُ renderTeeth نفسه (قلعٌ منجز ⇒ شبحٌ منقّط؛ وإلا سنٌّ قائم بعلاجاته) */
function supFacialCell(code, isUpper){
  return isExtractionDone(code) ? buildExtractedPlaceholder(code, isUpper)
       : buildTooth(code, chartFilterSM(teethMap[String(code)] || {}), isUpper);
}
function supInlineCells(list, isUpper, occ){
  var h = '';
  (list || []).forEach(function(c){ h += occ ? occCellHtml(c, isUpper) : supFacialCell(c, isUpper); });
  return h;
}
/* ممرُّ الدهليزي/الحنكي داخل خلية المضيف (موضعٌ مطلق ⇒ لا يزيح الصف) */
function supLaneHtml(list, isUpper, occ, side){
  var a = (list || []).filter(function(c){ return !side || (side === 'B' ? supPos(c) === 3 : supPos(c) === 4); });
  if (!a.length) return '';
  var h = '<div class="sup-lane-box' + (side ? ' sup-lane-' + side : '') + '">';
  a.forEach(function(c){ h += occ ? occCellHtml(c, isUpper) : supFacialCell(c, isUpper); });
  return h + '</div>';
}
function supWithLane(cellHtml, list, isUpper, occ){
  if (!list || !list.length) return cellHtml;
  var extra = occ ? (supLaneHtml(list, isUpper, true, 'B') + supLaneHtml(list, isUpper, true, 'L')) : supLaneHtml(list, isUpper, false, null);
  var k = cellHtml.lastIndexOf('</div>');
  return cellHtml.slice(0, k) + extra + cellHtml.slice(k);
}
/* رقمُ الخلية: رقمُ FDI · «+» للزائد (اسمُه الكامل بعنوان الخلية وتلميحها) */
function toothNumLabel(num){ return isSupTooth(num) ? '<div class="tooth-num sup-num">+</div>' : '<div class="tooth-num">' + num + '</div>'; }
/* ج0 (30/12/2026): طبقةُ التقويم لخلية السن — كانت داخل buildTooth وحده، فانقطع السلكُ فوق كل موضعٍ لا يبنيه (موقع قلع · زرعة · دمية جسر).
   kind: 'tooth' سنٌّ قائم (الرسمُ كما كان حرفياً) · 'site' زرعة/دمية (السلك، وحاصرةٌ إن سجّلها الملف) · 'gone' موقعُ قلعٍ منجز (السلكُ وحده، بلا مرساة مطاط). */
/* ج1 (31/12/2026 · M308): مكوّناتُ الجهاز المتحرك داخل خلية السن (إحداثياتُ السن: التاجُ أعلى y صغيرة واللثةُ y كبيرة بالفكين).
   القوسُ الشفوي خطٌّ على القواطع، وعند الناب ينتهي بعروةٍ لثوية تنزل وحشيَّه نحو الصفيحة. الضمّاتُ والنابض على التاج (لا تُرسم على موقع قلع). */
function orthoRemovableSvg(num, anat, bxM, byM, color, part, kind) {
  var q = Math.floor(+num / 10), p = +num % 10, mesialRight = (q === 1 || q === 4 || q === 5 || q === 8), dd = mesialRight ? -1 : 1;
  var st = ' fill="none" stroke="' + color + '" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round" opacity="0.92"', h = '';
  if (part.bow) {
    if (p < 3) h += '<line class="ortho-wire ortho-bow" x1="-24" y1="' + byM + '" x2="124" y2="' + byM + '"' + st + '/>';
    else h += '<path class="ortho-wire ortho-bow ortho-bow-loop" d="M' + (mesialRight ? 124 : -24) + ' ' + byM + ' L' + bxM + ' ' + byM + ' L' + bxM + ' ' + (byM + 17) + ' Q' + bxM + ' ' + (byM + 25) + ' ' + (bxM + dd * 7) + ' ' + (byM + 25)
      + ' Q' + (bxM + dd * 14) + ' ' + (byM + 25) + ' ' + (bxM + dd * 14) + ' ' + (byM + 17) + ' L' + (bxM + dd * 14) + ' ' + (byM + 6) + '"' + st + '/>';
  }
  if (part.part && kind !== 'gone') {
    var cL = anat.crownL, cR = anat.crownR, g = '';
    if (part.part === 'adams') g = '<path d="M' + (cL + 1) + ' ' + (byM + 20) + ' L' + (cL + 5) + ' ' + byM + ' L' + (cL + 10) + ' ' + (byM + 9) + ' L' + (cL + 15) + ' ' + byM + ' L' + (cR - 15) + ' ' + byM + ' L' + (cR - 10) + ' ' + (byM + 9) + ' L' + (cR - 5) + ' ' + byM + ' L' + (cR - 1) + ' ' + (byM + 20) + '"' + st + '/>';
    else if (part.part === 'ball') g = '<line x1="' + bxM + '" y1="' + (byM + 22) + '" x2="' + bxM + '" y2="' + (byM + 2) + '"' + st + '/><circle cx="' + bxM + '" cy="' + (byM - 3) + '" r="4.2" fill="' + color + '" stroke="#ffffff" stroke-width="1"/>';
    else if (part.part === 'cclasp') g = '<path d="M' + (cL + 1) + ' ' + (byM + 18) + ' Q' + (cL - 1) + ' ' + (byM - 8) + ' ' + bxM + ' ' + (byM - 8) + ' Q' + (cR + 1) + ' ' + (byM - 8) + ' ' + (cR - 1) + ' ' + (byM + 6) + '"' + st + '/>';
    else if (part.part === 'band') g = '<rect class="ortho-band" x="' + (cL + 2) + '" y="' + (byM - 8) + '" width="' + (cR - cL - 4) + '" height="16" rx="4" fill="' + color + '" fill-opacity="0.5" stroke="' + color + '" stroke-width="1.8"/><rect x="' + (bxM - 6) + '" y="' + (byM - 4) + '" width="12" height="8" rx="2" fill="#ffffff" fill-opacity="0.9" stroke="' + color + '" stroke-width="1.2"/>';   // ج2: طوقُ الموسّع
    else if (part.part === 'att') g = '<rect class="ortho-att" x="' + (bxM - 7) + '" y="' + (byM - 5) + '" width="14" height="10" rx="3.5" fill="#ffffff" fill-opacity="0.92" stroke="' + color + '" stroke-width="2"/>';   // ج2: أتاشمنت الشفاف
    else if (part.part === 'spring') g = '<circle cx="' + (bxM - 6) + '" cy="' + (byM + 12) + '" r="5"' + st + '/><line x1="' + (bxM - 1) + '" y1="' + (byM + 10) + '" x2="' + (bxM + 11) + '" y2="' + (byM - 9) + '"' + st + '/>';
    if (g) h += '<g class="ortho-part" data-part="' + part.part + '">' + g + '</g>';
  }
  return h;
}
/* ج1: الصفيحةُ الأكريلية بالمنظر الإطباقي — شريطٌ على الحافة اللسانية/الحنكية لخلايا الفك ذي الجهاز المتحرك (حتى الرحى الأولى) */
function orthoOccPlate(num, isUpper, b, up) {
  var tr = (typeof orthoForArch === 'function') ? orthoForArch(isUpper) : null;
  if (!tr || !orthoIsRemovable(tr) || typeof orthChartPart !== 'function') return '';
  var part = orthChartPart(num);
  if (!part) return '';
  var y = up ? 75.5 : 17.5, h = '', q = Math.floor(+num / 10), mesialRight = (q === 1 || q === 4 || q === 5 || q === 8), col = tr.fill || '#0284c7';
  if (part.plate) h += '<rect class="ortho-plate" x="16.67" y="' + y + '" width="66.67" height="7" fill="#f472b6" opacity="0.5" pointer-events="none"/>';   // حافةُ الخلية اللسانية: ارتفاعٌ واحد لكل الأسنان ⇒ شريطٌ مستوٍ
  // ج2: هيكلُ الموسّع المعدني خطٌّ على الحافة نفسها · البرغي نصفُ مستطيلٍ عند الحافة الأنسية للثنية (النصفان يلتقيان عند الخط المتوسط)
  if (part.frame) h += '<line class="ortho-frame" x1="16.67" y1="' + (y + 3.5) + '" x2="83.34" y2="' + (y + 3.5) + '" stroke="' + col + '" stroke-width="3" opacity="0.9" pointer-events="none"/>';
  if (part.block) h += '<rect class="ortho-block" x="20" y="28" width="60" height="44" rx="8" fill="#f472b6" fill-opacity="0.16" stroke="#f472b6" stroke-width="2" stroke-dasharray="5 3" pointer-events="none"/>';   // بلوكُ العضّ فوق السطح الإطباقي: إطارٌ شفّاف لا يحجب الحشوات
  if (part.screw) h += '<rect class="ortho-screw" x="' + (mesialRight ? 72.34 : 16.67) + '" y="' + (y - 1.5) + '" width="11" height="10" fill="#ffffff" stroke="' + col + '" stroke-width="2" pointer-events="none"/>';
  return h;
}
/* ج2 (31/12/2026): التقويمُ اللساني — الحاصراتُ والسلك على الحافة اللسانية بالمنظر الإطباقي (لا تُرى من الوجه) */
function orthoOccLingual(num, isUpper, up) {
  var tr = (typeof orthoForArch === 'function') ? orthoForArch(isUpper) : null;
  if (!tr || !tr.__orthLingual || typeof orthChartBracket !== 'function') return '';
  var y = up ? 79 : 21, col = tr.fill || '#0284c7', h = '', st = orthChartBracket(num);
  if (typeof orthChartWireOn !== 'function' || orthChartWireOn(num)) h += '<line class="ortho-wire ortho-wire-lingual" x1="16.67" y1="' + y + '" x2="83.34" y2="' + y + '" stroke="' + col + '" stroke-width="2.6" opacity="0.92" pointer-events="none"/>';
  if (st === 'bracket') h += '<rect class="ortho-lingual-b" x="43" y="' + (y - 5) + '" width="14" height="10" rx="2" fill="' + col + '" stroke="#ffffff" stroke-width="1.2" pointer-events="none"/>';
  else if (st === 'band') h += '<rect class="ortho-lingual-b ortho-band" x="30" y="' + (y - 5) + '" width="40" height="10" rx="3" fill="' + col + '" fill-opacity="0.5" stroke="' + col + '" stroke-width="1.6" pointer-events="none"/>';
  else if (st === 'off') h += '<rect class="ortho-lingual-b ortho-off" x="43" y="' + (y - 5) + '" width="14" height="10" rx="2" fill="#ffffff" fill-opacity="0.85" stroke="#dc2626" stroke-width="1.6" stroke-dasharray="3 2" pointer-events="none"/>';
  return h;
}
function orthoCellOverlay(num, isUpper, anat, kind) {
  var svg = '';
  // ── Ortho: archwire (always) + bracket (fixed appliance only) ──
  // Drawn inside the transform <g> so the upper-arch flip places it mid-crown
  // automatically. pointer-events:none → surface clicks still pass through.
  var __orthoT = (typeof orthoForArch === 'function') ? orthoForArch(isUpper) : null;
  if (__orthoT) {
    var __orthoC   = __orthoT.fill || '#0284c7';
    var __orthoRem = (typeof orthoIsRemovable === 'function') && orthoIsRemovable(__orthoT);  // removable = labial bow only
    var __orthoRet = (typeof orthTrIsRetainer === 'function') && orthTrIsRetainer(__orthoT);   // ج6: retainer = a wire across the anterior teeth, no brackets
    var bxM = (anat.crownL + anat.crownR) / 2;
    // ارتفاع ثابت لكل القوس (cellWidth ثابت = 60 دائم / 48 لبني) → سلك مستوٍ بلا
    // تقطّع. القيمة ضمن التاج لكل الأسنان (التاج من y=6 حتى العنق ≥62 دائم/≥46 لبني).
    var byM = isPrimaryTooth(num) ? 30 : 38;
    var bW = 21, bH = 15;                         // أكبر قليلاً + سلك ممتد ليتّصل
    // ج6: الملفُّ الثابت يقف بالسلك عند آخر سنٍّ عليه حاصرة · المثبّتُ بين الأنياب وحدها (المواضع 1–3)
    var __orthoWire = __orthoRet ? ((+num % 10) <= 3) : ((typeof orthChartWireOn === 'function') ? orthChartWireOn(num) : true);
    svg += '<g pointer-events="none">';
    // ج1 (M308): الجهازُ المتحرك يُرسم بمكوّناته (قوسٌ شفوي بين النابين · ضمّات · نابض) — null (لا pp-ortho · التاريخي · الوظيفي) ⇒ الخطُّ القديم على كل الأسنان
    var __orthoPart = (__orthoRem && typeof orthChartPart === 'function') ? orthChartPart(num) : null;
    if (__orthoPart) { svg += orthoRemovableSvg(num, anat, bxM, byM, __orthoC, __orthoPart, kind); __orthoWire = false; }
    var __orthoLing = !!__orthoT.__orthLingual;   // ج2: اللساني لا يُرى من الوجه — السلكُ والحاصرات بالمنظر الإطباقي (orthoOccLingual)، ومرساةُ المطاط تبقى
    if (__orthoLing) __orthoWire = false;
    if (__orthoWire) svg += '<line class="' + (__orthoRet ? 'ortho-retainer' : 'ortho-wire') + '" x1="-24" y1="' + (__orthoRet ? byM + 14 : byM) + '" x2="124" y2="' + (__orthoRet ? byM + 14 : byM) + '" stroke="' + __orthoC + '" stroke-width="' + (__orthoRet ? 2.4 : 3.2) + '" opacity="0.92" stroke-linecap="round"/>';
    if (!__orthoRem && !__orthoRet && kind !== 'gone') svg += '<circle class="ortho-anchor" data-anchor="' + num + '" cx="' + bxM + '" cy="' + byM + '" r="1.5" fill="none" stroke="none"/>';   // ج6: hook point for the elastics layer
    // M248 (ج3): الملفُّ المفتوح يحدّد حالةَ كل سن (حاصرة · طوق · ساقطة · بلا حاصرة) — بلا ملفٍّ null ⇒ حاصرةٌ على كل سن كما كان
    var __orthoBr = (typeof orthChartBracket === 'function') ? orthChartBracket(num) : null;
    if (kind === 'gone' || (kind === 'site' && !__orthoBr) || __orthoLing) __orthoBr = 'none';   // ج0: موقعُ القلع يمرّ به السلكُ وحده · الزرعةُ والدمية بلا ملفٍّ كما كانتا (لا حاصرة)
    if (__orthoRet) {
      /* المثبّت: لا حاصرات */
    } else if (!__orthoRem && (!__orthoBr || __orthoBr === 'bracket')) {   // الثابت فقط: براكت على السن
      svg += '<rect x="' + (bxM - bW/2) + '" y="' + (byM - bH/2) + '" width="' + bW + '" height="' + bH + '" rx="3" fill="' + __orthoC + '" stroke="#ffffff" stroke-width="1.6"/>'
          +  '<line x1="' + (bxM - bW/2 + 3) + '" y1="' + byM + '" x2="' + (bxM + bW/2 - 3) + '" y2="' + byM + '" stroke="rgba(255,255,255,0.92)" stroke-width="1.8"/>';
    } else if (!__orthoRem && __orthoBr === 'band') {               // طوق: شريطٌ بعرض التاج وأنبوبُه
      svg += '<rect class="ortho-band" x="' + (anat.crownL - 2) + '" y="' + (byM - 8) + '" width="' + (anat.crownR - anat.crownL + 4) + '" height="16" rx="4" fill="' + __orthoC + '" opacity="0.92" stroke="#ffffff" stroke-width="1.4"/>'
          +  '<rect x="' + (bxM - 7) + '" y="' + (byM - 3.5) + '" width="14" height="7" rx="2" fill="rgba(255,255,255,0.92)"/>';
    } else if (!__orthoRem && __orthoBr === 'off') {                // حاصرةٌ ساقطة: إطارٌ متقطّع أحمر بعلامة ✕
      svg += '<rect class="ortho-off" x="' + (bxM - bW/2) + '" y="' + (byM - bH/2) + '" width="' + bW + '" height="' + bH + '" rx="3" fill="#ffffff" stroke="#dc2626" stroke-width="2" stroke-dasharray="4 3"/>'
          +  '<path d="M ' + (bxM - 4) + ' ' + (byM - 4) + ' L ' + (bxM + 4) + ' ' + (byM + 4) + ' M ' + (bxM + 4) + ' ' + (byM - 4) + ' L ' + (bxM - 4) + ' ' + (byM + 4) + '" stroke="#dc2626" stroke-width="2.2" stroke-linecap="round" fill="none"/>';   // ✕ متناظرة — الفكُّ العلوي مقلوب
    }
    svg += '</g>';
  }
  return svg;
}
function buildExtractedPlaceholder(num, isUpper) {
  var anat = toothAnatomy(num);
  var W = anat.cellW;
  var H = Math.round(W * 2.1);
  var transform = isUpper ? 'transform="translate(0,210) scale(1,-1)"' : '';
  var DASH = 'fill="none" stroke="#9aa3b0" stroke-width="2.6" stroke-dasharray="5 4" stroke-linejoin="round" stroke-linecap="round"';
  var ghost = '';
  // موقع القلع (M63): a post-extraction site treatment (طعم عظمي / ضماد سنخ / …) fills the
  // silhouette in the treatment colour UNDERNEATH the dashed extraction outline — the tooth
  // reads "extracted (dashed) + treated (colour)". The dashes stay on top so it's never
  // mistaken for a present tooth.
  if (typeof toothHasSocket === 'function' && toothHasSocket(num)) {
    var _skc = socketColorFor(num) || '#f97316';
    ghost += '<path d="' + anat.outlineD + '" fill="' + _skc + '" fill-opacity="0.32" stroke="none"/>';
    for (var rk = 0; rk < anat.roots.length; rk++) {
      ghost += '<path d="' + anat.roots[rk].d + '" fill="' + _skc + '" fill-opacity="0.32" stroke="none"/>';
    }
  }
  ghost += '<path d="' + anat.outlineD + '" ' + DASH + '/>'; // crown silhouette (dashed, on top)
  for (var ri = 0; ri < anat.roots.length; ri++) {                // roots
    ghost += '<path d="' + anat.roots[ri].d + '" ' + DASH + '/>';
  }
  // حافظ مسافة: thin wire across the gap + ridge loop. Toward a SPACER-marked
  // neighbor the wire bleeds into the seam (visual continuity with the band);
  // toward the UNMARKED mesial tooth it stops at the cell edge — zero ink on it.
  if (typeof toothHasSpacer === 'function' && toothHasSpacer(num)) {
    var _spc = spacerColorFor(num) || '#d946ef';
    var _spY = isPrimaryTooth(num) ? 44 : 57;
    var _gArr = archOf(num), _gIx = _gArr.indexOf(parseInt(num,10));
    var _gL = _gIx > 0 && toothHasSpacer(_gArr[_gIx - 1]);
    var _gR = _gIx >= 0 && _gIx < _gArr.length - 1 && toothHasSpacer(_gArr[_gIx + 1]);
    var _gx1 = _gL ? -24 : 4, _gx2 = _gR ? 124 : 96;
    ghost += '<line x1="' + _gx1 + '" y1="' + _spY + '" x2="' + _gx2 + '" y2="' + _spY + '" stroke="' + _spc + '" stroke-width="2.5" opacity="0.95" stroke-linecap="round"/>'
          +  '<path d="M 22 ' + _spY + ' Q 50 ' + (_spY + 26) + ' 78 ' + _spY + '" fill="none" stroke="' + _spc + '" stroke-width="2.5" opacity="0.95" stroke-linecap="round"/>';
  }
  var svg = '<svg class="tooth-shape extract-ghost" data-tooth="' + num + '" '
    + 'viewBox="0 0 100 210" width="' + W + '" height="' + H + '" '
    + 'xmlns="http://www.w3.org/2000/svg" preserveAspectRatio="xMidYMid meet">'
    + '<g ' + transform + '>' + ghost + orthoCellOverlay(num, isUpper, anat, 'gone') + '</g></svg>';
  var slot = '<div class="extract-slot" data-tooth="' + num + '" '
    + 'style="display:flex;align-items:center;justify-content:center;'
    + 'width:' + W + 'px;height:' + H + 'px;cursor:pointer;position:relative;'
    + 'border:none;background:transparent;" '
    + 'onclick="openToothModal(' + num + ', &quot;WHOLE&quot;)" '
    + 'title="السن ' + toothRef(num) + ' — مقلوع (اضغط لإضافة علاج/جسر/زراعة)">'
    + svg
    + '</div>';
  /* M145-g: خليةُ السن المقلوع (وجهياً) كانت بلا .tooth-tip إطلاقاً. قلعٌ **مخطّط** يحوّل السن
     لهذه الخلية فوراً، فكل ما عليه (تيجان مخطّطة بخياراتها، جلسات السجل) كان يختفي من التلميح
     لحظة تخطيط القلع — مع أن بياناته سليمة. نفس بنية buildTooth: صفوف المخطط ثم سجل الجلسات. */
  var tip_html = '<div class="tooth-tip">' + extractedTipRows(num, teethMap[String(num)] || {}) + (window.SyImplantSvc ? window.SyImplantSvc.tipRow(num) : '') + '</div>';   /* M281: آخرُ خدمةٍ على الموقع */
  var num_html = toothNumLabel(num);
  var inner = isUpper ? (tip_html + slot + num_html) : (num_html + slot + tip_html);
  return '<div class="tooth-cell extract-cell' + (isSupTooth(num) ? ' sup-cell' : '') + '" data-tooth-cell="' + num + '">' + inner + '</div>';
}

/* Pontic: a crown-only tooth (no root) colored in bridge color.
   Drawn in place of an extracted tooth that's part of a bridge unit.
   The crown is rendered in the SAME viewBox position as a natural crown
   (so it lines up vertically with adjacent abutments). */
function buildPonticTooth(num, isUpper) {
  var anat = toothAnatomy(num);
  var W = anat.cellW;
  var H = Math.round(W * 2.1);
  // Use the actual stored bridge key (could be 'bridge' or a custom variant like 'custom_xyz')
  var sm = teethMap[String(num)] || {};
  var bridgeKey = isBridgeKey(sm.PONTIC) ? sm.PONTIC : (isBridgeKey(sm.WHOLE) ? sm.WHOLE : 'bridge');
  var bridgeColor = (T_FILL && T_FILL[bridgeKey]) || '#dc2626';
  var bridgeStroke = (T_STROKE && T_STROKE[bridgeKey]) || '#991b1b';
  var gid = 'p' + num;
  var crownTop = 6;
  var crownBot = anat.cervicalY || 80;
  var transform = isUpper ? 'transform="translate(0,210) scale(1,-1)"' : '';
  // SVG occupies the FULL tooth cell (same as a natural tooth) so it stays in
  // the row flow at the same height. The clipPath restricts drawing to the crown area only.
  /* v601 (مراجعة v595): الوهميُّ بلا سطوحٍ ولا تعتيمٍ للخلية الآن ⇒ حالتُه بالشكل نفسه على تاجه */
  var _pStat = txPonticStatus(teethMap[String(num)] || {});
  var _pPaint = (_pStat === 'completed')
    ? '<path d="' + anat.outlineD + '" fill="url(#pg' + gid + ')" stroke="' + bridgeStroke + '" stroke-width="1.2" stroke-linejoin="round" clip-path="url(#pclip' + gid + ')"/>'
    : (function(){ var a = txPathAttrs(_pStat, bridgeColor, bridgeStroke, 'pp' + gid, 0.92);
        return a.defs + '<path d="' + anat.outlineD + '" ' + a.attrs + ' stroke-linejoin="round" clip-path="url(#pclip' + gid + ')"/>'; })();
  var svg = '<svg class="tooth-shape pontic-shape" data-tooth="' + num + '" data-bridge="1" '
    + 'viewBox="0 0 100 210" width="' + W + '" height="' + H + '" '
    + 'xmlns="http://www.w3.org/2000/svg" preserveAspectRatio="xMidYMid meet" '
    + 'style="cursor:pointer;" '
    + 'onclick="openToothModal(' + num + ', &quot;WHOLE&quot;)">'
    + '<defs>'
    + '<linearGradient id="pg' + gid + '" x1="0" y1="0" x2="0" y2="1">'
      + '<stop offset="0%" stop-color="' + bridgeColor + '"/>'
      + '<stop offset="70%" stop-color="' + bridgeColor + '"/>'
      + '<stop offset="100%" stop-color="' + bridgeStroke + '"/>'
    + '</linearGradient>'
    + '<clipPath id="pclip' + gid + '">'
      + '<rect x="0" y="' + crownTop + '" width="100" height="' + (crownBot - crownTop) + '"/>'
    + '</clipPath>'
    + '</defs>'
    + '<g ' + transform + '>'
    + _pPaint
    + orthoCellOverlay(num, isUpper, anat, 'site')   // ج0
    + '</g>'
    + '<title>السن ' + toothRef(num) + ' — جسر (دعامة وهمية)</title>'
    + '</svg>';
  // Wrap in tooth-cell (same as buildTooth) so it occupies the proper row slot with its number
  var num_html = toothNumLabel(num);
  /* M145-e: خليةُ الوهمي كانت بلا .tooth-tip إطلاقاً ⇒ لا تلميحَ داكن عليها (عنوان المتصفح فقط)،
     فلا الجسر ولا بدائله ولا الزرعة البديلة تظهر عند المرور. نفس بنية buildTooth. */
  var _psm = teethMap[String(num)] || {};
  var _pk = _psm.PONTIC, _ptr = _pk ? getTreatment(_pk) : null;
  var _pst = (_psm.__status && _psm.__status.PONTIC) || 'completed';
  var _pbc = STATUS_COLORS[_pst] || '#888';
  var _pbadge = (_pst === 'completed') ? '' : ' <span style="display:inline-block;padding:0 5px;border-radius:6px;background:' + _pbc + '33;color:' + _pbc
              + ';font-size:10px;font-weight:700;margin-right:4px;">' + (STATUS_LABELS[_pst] || _pst) + '</span>';
  var _ptip = '<div class="tip-row"><span class="tip-dot" style="background:' + escapeHtml((_pk && T_FILL[_pk]) || bridgeColor) + '"></span><b>سن وهمي (جسر):</b> '
            + escapeHtml(_ptr ? _ptr.name : 'جسر') + _pbadge + tipUnitOptBadge(num, _pk, _pst) + '</div>'
            + (window.SyBridgeSvc ? window.SyBridgeSvc.tipRow(num) : '')   /* M266: آخرُ خدمةٍ على الجسر */
            + extractedTipRows(num, _psm);   /* ج1: كلُّ صفوف السن تحت الوهمي (قلعٌ مخطّط «خيار أ/ب» · عصبٌ «خيار ج») لا سجلُّ الجلسات وحده */
  var tip_html = '<div class="tooth-tip">' + _ptip + '</div>';
  var inner = isUpper ? (tip_html + svg + num_html) : (num_html + svg + tip_html);
  return '<div class="tooth-cell pontic-cell" data-tooth-cell="' + num + '" title="السن ' + toothRef(num) + ' — جسر">' + inner + '</div>';
}

/* M282: كيف يُرسم تاجُ الزرعة — { old: true } = الرسمُ القديم (لا وحدةَ خدمات، أو زرعةٌ «موجودة مسبقاً» بلا جلسة تاج)،
   وإلا { old: false, crown: { st, key } | null } (null = بلا تاج). مصدرٌ واحد للمنظرين الوجهي والإطباقي. */
function implantCrownView(num, st) {
  /* ج2: الزرعةُ دعامةُ جسر ⇒ تاجُها مثبِّتُ الجسر بلونه وحالته (صفُّ BRIDGE) — مصدرٌ واحد للمنظرين */
  var _sm = teethMap[String(num)] || {};
  if (isBridgeKey(_sm[IMPLANT_RETAINER_SURFACE])) {
    var _bs = (_sm.__status && _sm.__status[IMPLANT_RETAINER_SURFACE]) || 'completed';
    return { old: false, crown: { st: (_bs === 'planned' || _bs === 'referred') ? 'planned' : 'completed', key: _sm[IMPLANT_RETAINER_SURFACE], bridge: true, raw: _bs } };
  }
  var c = (window.SyImplantSvc && window.SyImplantSvc.crownOf) ? window.SyImplantSvc.crownOf(num) : undefined;
  if (c === undefined) return { old: true, crown: null };
  if (!c && st !== 'completed' && st !== 'planned' && st !== 'referred') return { old: true, crown: null };
  return { old: false, crown: c || null };
}
/* Implant: renders a metallic screw fixture instead of a natural root, with a crown on top.
   M282 (قرار المالك 19/12/2026): التاجُ تاجُ جلسة «تاج على زرعة» على الموقع (SyImplantSvc.crownOf) — بلاها تُرسم الزرعةُ
   بلا تاج (إطارٌ متقطّع فارغ)، مخطّطةً ⇒ تاجٌ مهشَّر، منجزةً ⇒ تاجٌ بلون علاج التاج. حالةُ الزرعة نفسها على غرستها
   (باهتةٌ غير مزروعة). الرسمُ القديم (تاجٌ بلون علاج الزرعة يحمل حالتها) يبقى حين لا وحدةَ خدمات (صفحةٌ أخرى/مثبت)
   وللزرعة «الموجودة مسبقاً» بلا جلسة تاج (وُضع تاجُها خارج العيادة ولا مدخلَ لتسجيله بلا جلسة). */
function buildImplantTooth(num, isUpper) {
  var anat = toothAnatomy(num);
  var W = anat.cellW;
  var H = Math.round(W * 2.1);
  // Use the actual stored implant key (could be 'implant' or a custom variant like 'زراعة سويسرية')
  var sm = teethMap[String(num)] || {};
  var implantKey = 'implant', _iSf = 'WHOLE';
  for (var k in sm) {
    if (k !== '__status' && isImplantKey(sm[k])) { implantKey = sm[k]; _iSf = k; break; }
  }
  var _iStat = (sm.__status && sm.__status[_iSf]) || 'completed';   /* v601: حالةُ الزرعة على تاجها + غرسةٌ باهتة غير مزروعة */
  var implantColor = (T_FILL && T_FILL[implantKey]) || '#a78bfa';
  var implantStroke = (T_STROKE && T_STROKE[implantKey]) || '#7c5cbf';
  var screwBody = '#7a7d82';
  var screwHi = '#c6c9cd';
  var screwLo = '#3e4146';
  var gid = 'im' + num;
  var crownTop = 6;
  var crownBot = anat.cervicalY || 80;
  var transform = isUpper ? 'transform="translate(0,210) scale(1,-1)"' : '';
  // Screw geometry: vertical fixture below the cervical line
  var screwTop = crownBot + 2;  // small gap between crown and screw collar
  // Length = 70% of the natural-root distance (shortened by 30% per design)
  var screwBot = screwTop + Math.round((195 - screwTop) * 0.70);
  var screwW = (anat.crownR - anat.crownL) * 0.55;  // narrower than crown
  var screwCx = (anat.crownL + anat.crownR) / 2;
  var screwL = screwCx - screwW/2;
  var screwR = screwCx + screwW/2;
  // Threads: horizontal stripes inside the fixture
  var threadStart = screwTop + 8;
  var threadEnd = screwBot - 6;
  var threadStep = 5;
  var threadsD = '';
  for (var ty = threadStart; ty < threadEnd; ty += threadStep) {
    // Each thread is a thin V-shape (looks like a screw thread from the side)
    threadsD += 'M ' + screwL + ' ' + ty
              + ' L ' + (screwL + screwW * 0.18) + ' ' + (ty + threadStep * 0.5)
              + ' L ' + screwR + ' ' + ty + ' ';
  }
  var _icv = implantCrownView(num, _iStat), _iOld = _icv.old, _icr = _icv.crown;
  var crownColor = implantColor, crownStroke = implantStroke, _iCrown;
  if (_iOld) {
    _iCrown = (_iStat === 'completed')
      ? '<path d="' + anat.outlineD + '" fill="url(#cg' + gid + ')" stroke="' + implantStroke + '" stroke-width="1.2" stroke-linejoin="round" clip-path="url(#cclip' + gid + ')"/>'
      : (function(){ var a = txPathAttrs(_iStat, implantColor, implantStroke, 'pi' + gid, 0.92);
          return a.defs + '<path d="' + anat.outlineD + '" ' + a.attrs + ' stroke-linejoin="round" clip-path="url(#cclip' + gid + ')"/>'; })();
  } else if (!_icr) {
    _iCrown = '<path class="implant-crown-none" d="' + anat.outlineD + '" fill="none" stroke="' + screwBody + '" stroke-width="1.5" stroke-dasharray="3.5 3" stroke-linejoin="round" clip-path="url(#cclip' + gid + ')"/>';
  } else {
    crownColor = (T_FILL && T_FILL[_icr.key]) || implantColor; crownStroke = (T_STROKE && T_STROKE[_icr.key]) || implantStroke;
    _iCrown = (_icr.st === 'completed')
      ? '<path class="implant-crown" data-crown="completed" d="' + anat.outlineD + '" fill="url(#cg' + gid + ')" stroke="' + crownStroke + '" stroke-width="1.2" stroke-linejoin="round" clip-path="url(#cclip' + gid + ')"/>'
      : (function(){ var a = txPathAttrs('planned', crownColor, crownStroke, 'pc' + gid, 0.92);
          return a.defs + '<path class="implant-crown" data-crown="planned" d="' + anat.outlineD + '" ' + a.attrs + ' stroke-linejoin="round" clip-path="url(#cclip' + gid + ')"/>'; })();
  }
  /* ج3 (M283): دعامةٌ مسجَّلة (جلسة «دعامة على زرعة» — SyImplantSvc.abutOf) تُرسم جذعاً معدنياً فوق طوق الزرعة ما دام لا تاجَ
     منجزاً يغطّيها؛ مخطّطةً ⇒ باهتةٌ متقطّعة. تحمل قصَّ التاج نفسَه فتخفيها طبقةُ الجهاز المتحرك معه. */
  if (_icr && _icr.bridge) _iCrown = _iCrown.replace('class="implant-crown"', 'class="implant-crown implant-retainer"');   /* ج2 */
  var _iAb = (!_iOld && !(_icr && _icr.st === 'completed') && window.SyImplantSvc && window.SyImplantSvc.abutOf) ? window.SyImplantSvc.abutOf(num) : null;
  var _iAbut = '';
  if (_iAb) {
    var _abH = (crownBot - crownTop) * 0.5, _abB = screwW * 0.95, _abT = screwW * 0.6;
    _iAbut = '<path class="implant-abutment" data-abut="' + _iAb.st + '" d="M ' + (screwCx - _abB / 2) + ' ' + crownBot + ' L ' + (screwCx + _abB / 2) + ' ' + crownBot
      + ' L ' + (screwCx + _abT / 2) + ' ' + (crownBot - _abH) + ' L ' + (screwCx - _abT / 2) + ' ' + (crownBot - _abH) + ' Z" fill="' + screwBody + '" stroke="' + screwLo + '" stroke-width="0.9" stroke-linejoin="round"'
      + (_iAb.st === 'planned' ? ' fill-opacity="0.3" stroke-dasharray="3 2.5"' : '') + ' clip-path="url(#cclip' + gid + ')"/>';
  }
  var _iScrewOpen = (_iStat === 'completed') ? '' : '<g class="implant-fixture-pending" opacity="' + (_iStat === 'planned' || _iStat === 'referred' ? '0.4' : '0.7') + '">';
  var _iScrewClose = (_iStat === 'completed') ? '' : '</g>';
  var svg = '<svg class="tooth-shape implant-shape" data-tooth="' + num + '" data-implant="1" '
    + 'viewBox="0 0 100 210" width="' + W + '" height="' + H + '" '
    + 'xmlns="http://www.w3.org/2000/svg" preserveAspectRatio="xMidYMid meet" '
    + 'style="cursor:pointer;" '
    + 'onclick="openToothModal(' + num + ', &quot;WHOLE&quot;)">'
    + '<defs>'
    + '<linearGradient id="cg' + gid + '" x1="0" y1="0" x2="0" y2="1">'
      + '<stop offset="0%" stop-color="' + crownColor + '"/>'
      + '<stop offset="70%" stop-color="' + crownColor + '"/>'
      + '<stop offset="100%" stop-color="' + crownStroke + '"/>'
    + '</linearGradient>'
    + '<linearGradient id="sg' + gid + '" x1="0" y1="0" x2="1" y2="0">'
      + '<stop offset="0%" stop-color="' + screwLo + '"/>'
      + '<stop offset="30%" stop-color="' + screwBody + '"/>'
      + '<stop offset="55%" stop-color="' + screwHi + '"/>'
      + '<stop offset="80%" stop-color="' + screwBody + '"/>'
      + '<stop offset="100%" stop-color="' + screwLo + '"/>'
    + '</linearGradient>'
    + '<clipPath id="cclip' + gid + '">'
      + '<rect x="0" y="' + crownTop + '" width="100" height="' + (crownBot - crownTop) + '"/>'
    + '</clipPath>'
    + '</defs>'
    + '<g ' + transform + '>'
    // Crown (clipped to crown area)
    + _iCrown + _iAbut + _iScrewOpen
    // Screw body (rounded rectangle with pointed apex)
    + '<path d="M ' + screwL + ' ' + screwTop
      + ' L ' + screwR + ' ' + screwTop
      + ' L ' + screwR + ' ' + (screwBot - 6)
      + ' Q ' + screwCx + ' ' + (screwBot + 4) + ' '
            + screwL + ' ' + (screwBot - 6)
      + ' Z" '
      + 'fill="url(#sg' + gid + ')" stroke="' + screwLo + '" stroke-width="0.8"/>'
    // Screw collar (slight wider band at the top, just below crown)
    + '<rect x="' + (screwL - 1.5) + '" y="' + screwTop + '" '
      + 'width="' + (screwW + 3) + '" height="5" '
      + 'fill="' + screwBody + '" stroke="' + screwLo + '" stroke-width="0.7"/>'
    // Threads (zig-zag pattern across the fixture)
    + '<path d="' + threadsD + '" fill="none" '
      + 'stroke="' + screwLo + '" stroke-width="0.6" opacity="0.85"/>'
    + _iScrewClose
    + orthoCellOverlay(num, isUpper, anat, 'site')   // ج0
    + '</g>'
    + '<title>السن ' + toothRef(num) + ' — زراعة</title>'
    + '</svg>';
  var num_html = toothNumLabel(num);
  /* M281: خدماتُ الموقع (طعم · غشاء · تاج…) بتلميحٍ داكن على السن المزروع — يُبنى حين توجد وحدها (بلاها الخليةُ كما كانت حرفياً) */
  var _isvTip = window.SyImplantSvc ? window.SyImplantSvc.tipRow(num) : '';
  /* ج2: الزرعةُ دعامةُ جسر ⇒ صفٌّ بالتلميح باسم الجسر وحالته */
  if (_icr && _icr.bridge) {
    var _rbT = getTreatment(_icr.key), _rbC = STATUS_COLORS[_icr.raw] || STATUS_COLORS.planned;
    _isvTip = '<div class="tip-row tip-implant-retainer"><span class="tip-dot" style="background:' + escapeHtml(T_FILL[_icr.key] || implantColor) + '"></span><b>دعامة جسر:</b> ' + escapeHtml(_rbT ? _rbT.name : _icr.key)
      + (_icr.raw !== 'completed' ? ' <span style="display:inline-block;padding:0 5px;border-radius:6px;background:' + _rbC + '33;color:' + _rbC + ';font-size:10px;font-weight:700;margin-right:4px;">' + (STATUS_LABELS[_icr.raw] || _icr.raw) + '</span>' : '')
      + tipUnitOptBadge(num, _icr.key, _icr.raw) + '</div>' + _isvTip;
  }
  var _iTipHtml = _isvTip ? '<div class="tooth-tip"><div class="tip-row"><span class="tip-dot" style="background:' + escapeHtml(implantColor) + '"></span><b>السن كاملاً:</b> ' + escapeHtml((getTreatment(implantKey) || {}).name || 'زراعة') + '</div>' + _isvTip + '</div>' : '';
  var inner = isUpper ? (_iTipHtml + svg + num_html) : (num_html + svg + _iTipHtml);
  return '<div class="tooth-cell implant-cell" data-tooth-cell="' + num + '"' + (_isvTip ? '' : ' title="السن ' + toothRef(num) + ' — زراعة"') + '>' + inner + '</div>';
}

/* v260: صفوف التلميح المستمدّة من سجل الجلسات.
   المخطّطُ يحمل صفاً واحداً لكل سطح (PK: doctor,patient,tooth,surface)، فحين
   تتشارك جلستان السطحَ نفسه (إعادة معالجة منجزة + وتد مخطّط على R1R2) لا يرى
   الطبيب إلا واحدة. هنا نُلحق بالتلميح كلَّ جلسة منجزة/مخطّطة على هذا السن
   لا يمثّلها صفُّ سطحها (علاجٌ مختلف أو حالةٌ مختلفة) — قراءةٌ صرفة، صفر كتابة،
   وصفر أثر على الرسم/الألوان (صفُّ السطح يبقى مصدر اللون). مخفيّة بالعرض
   التاريخي (E) كسائر طبقات «الآن». */
function sessionTreatmentKey(sess) {
  if (!sess) return null;
  if (sess.treatment_key && getTreatment(sess.treatment_key)) return sess.treatment_key;
  var list = (typeof TREATMENTS !== 'undefined' && Array.isArray(TREATMENTS)) ? TREATMENTS : [];
  for (var i = 0; i < list.length; i++) {
    var t = list[i];
    if (t && (t.name === sess.type || t.label === sess.type)) return t.id;
  }
  return null;
}
function isUnitLedgerSession(sess) {
  var tn = String((sess && sess.tooth_num) || '');
  if (!tn || tn.indexOf(',') !== -1) return true;
  var sf = (sess && sess.surface) || '';
  return sf === 'SPACER' || sf === 'BRIDGE' || sf === 'PONTIC';
}
/* M145-f: شارةُ «خيار أ/ب/ج» بتلميحات المخطط — لجلسةٍ بعينها، أو لصفّ مخططٍ تمثّله جلسةٌ موسومة. */
function tipOptBadge(x) {
  /* M145-h: الوسمُ معنىً للمخطَّط فقط — بندٌ أُنجز من مسارٍ لا يعتمد (المواعيد/اللوحة) قد يحمل وسمه */
  var o = (x && (x.status || 'completed') === 'planned' && typeof planOptOf === 'function') ? planOptOf(x) : null;
  return o ? ' <span style="display:inline-block;padding:0 5px;border-radius:6px;border:1px solid #6b8fe0;color:#9db7f5;font-size:10px;font-weight:700;margin-right:4px;">خيار '
           + ((typeof planLettersLabel === 'function') ? planLettersLabel(x) : PLAN_OPTION_LABELS[o]) + '</span>' : '';   /* ج1: بندٌ مشتركٌ بين خيارين ⇒ «خيار ب/ج» */
}
function tipRowOptBadge(num, sf, key, sm) {
  if (window.__historyMode || typeof sessions === 'undefined' || !sessions || !key) return '';
  var st = (sm && sm.__status && sm.__status[sf]) || 'completed';
  for (var i = 0; i < sessions.length; i++) {
    var x = sessions[i];
    if (!x || String(x.tooth_num || '') !== String(num) || (x.status || 'completed') !== st) continue;
    if ((x.surface || centerSurface(num)) !== sf || sessionTreatmentKey(x) !== key) continue;
    var b = tipOptBadge(x); if (b) return b;
  }
  return '';
}
/* M145-h: شارةُ خيار الجسر المرسوم على صفّ رأسه (دعامة/وهمي) — جلسةُ الوحدة المخطّطة التي تضمّ
   السنَّ وتحمل المفتاحَ المرسوم نفسه. بها لا يتكرّر الجسرُ نفسه بصفٍّ ثانٍ «الجسر المرسوم». */
function tipUnitOptBadge(num, key, st) {
  if (window.__historyMode || typeof sessions === 'undefined' || !sessions || !key || (st || 'completed') !== 'planned') return '';
  for (var i = 0; i < sessions.length; i++) {
    var x = sessions[i];
    if (!x || (x.status || 'completed') !== 'planned' || String(x.tooth_num || '').indexOf(',') === -1) continue;
    if (String(x.tooth_num).split(',').map(function(v){ return parseInt(v, 10); }).indexOf(parseInt(num, 10)) < 0) continue;
    if (sessionTreatmentKey(x) !== key) continue;
    var b = tipOptBadge(x); if (b) return b;
  }
  return '';
}
function sessionTipRows(num, sm) {
  if (window.__historyMode) return '';
  if (typeof sessions === 'undefined' || !sessions || !sessions.length) return '';
  var out = '', seen = {};
  sm = sm || {};
  var _optBadge = tipOptBadge;
  /* M145-e: جلساتُ الوحدة (جسور بديلة) لم تكن تظهر بتلميح أي سنٍّ من الوحدة — كان التلميح
     يعرض الجسر المرسوم وحده فيبدو البديل مفقوداً. تُعرض كلها بوسم خيارها؛ المرسوم بلا «سجل الجلسات». */
  for (var u = 0; u < sessions.length; u++) {
    var us = sessions[u];
    if (!us || String(us.tooth_num || '').indexOf(',') === -1) continue;
    var ust = us.status || 'completed';
    if (ust !== 'completed' && ust !== 'planned') continue;
    var uTeeth = String(us.tooth_num).split(',').map(function(v){ return parseInt(v, 10); });
    if (uTeeth.indexOf(parseInt(num, 10)) < 0) continue;
    var uKey = sessionTreatmentKey(us);
    if (!isBridgeKey(uKey)) continue;
    var drawnSf = isBridgeKey(sm.PONTIC) ? 'PONTIC' : (isBridgeKey(sm.WHOLE) ? 'WHOLE' : null);
    var drawn = drawnSf && sm[drawnSf] === uKey && (((sm.__status && sm.__status[drawnSf]) || 'completed') === ust);
    var ob = _optBadge(us);
    if (drawn) continue;                              // M145-h: المرسومُ معروضٌ بصفّ رأسه مع شارة خياره (tipUnitOptBadge)
    var udk = 'U|' + uKey + '|' + ust;
    if (seen[udk]) continue; seen[udk] = true;
    var utr = getTreatment(uKey);
    var ubc = STATUS_COLORS[ust] || '#888';
    out += '<div class="tip-row" style="opacity:0.85"><span class="tip-dot" style="background:' + escapeHtml((uKey && T_FILL[uKey]) || '#888') + '"></span><b>'
         + (drawn ? 'الجسر المرسوم' : 'جسر بديل') + ':</b> ' + escapeHtml(utr ? utr.name : (us.type || '—'))
         + ' <span style="display:inline-block;padding:0 5px;border-radius:6px;background:' + ubc + '33;color:' + ubc
         + ';font-size:10px;font-weight:700;margin-right:4px;">' + (STATUS_LABELS[ust] || ust) + '</span>' + ob + '</div>';
  }
  for (var i = 0; i < sessions.length; i++) {
    var s = sessions[i];
    if (!s || String(s.tooth_num || '') !== String(num)) continue;
    var st = s.status || 'completed';
    if (st !== 'completed' && st !== 'planned') continue;
    if (isUnitLedgerSession(s)) continue;
    var sf = s.surface || centerSurface(num);
    var key = sessionTreatmentKey(s);
    var rowKey = sm[sf] || null;
    var rowSt = (sm.__status && sm.__status[sf]) || (rowKey ? 'completed' : null);
    // الصفُّ يمثّل هذه الجلسة بالضبط ⇒ معروضة أصلاً
    if (key && rowKey === key && rowSt === st) continue;
    var dk = sf + '|' + (key || s.type || '') + '|' + st;
    if (seen[dk]) continue; seen[dk] = true;
    var tr = key ? getTreatment(key) : null;
    var name = tr ? tr.name : (s.type || '—');
    var col = (key && T_FILL[key]) || '#888';
    var areaLbl = (sf === 'WHOLE') ? 'السن كاملاً'
                : (sf === 'CROWN_FULL') ? 'التاج كامل'
                : (sf === 'SOCKET') ? 'موقع القلع'
                : (isRootCode(sf) || isPostCode(sf)) ? rootAreaLabelFor(sf, num)
                : surfLabelFor(sf, num);
    var bcol = STATUS_COLORS[st] || '#888';
    var badge = ' <span style="display:inline-block;padding:0 5px;border-radius:6px;background:' + bcol + '33;color:' + bcol
              + ';font-size:10px;font-weight:700;margin-right:4px;">' + (STATUS_LABELS[st] || st) + '</span>';
    out += '<div class="tip-row" style="opacity:0.85"><span class="tip-dot" style="background:' + escapeHtml(col) + '"></span><b>'
         + escapeHtml(areaLbl) + ':</b> ' + escapeHtml(name) + badge + _optBadge(s)
         + '<span style="font-size:10px;color:var(--text3);margin-right:4px;">(سجل الجلسات)</span></div>';
  }
  return out;
}

/* Shared tooth gradients (perf): identical for every tooth, so they live once in a hidden
   0×0 <svg> on <body> instead of 32 copies inside each tooth (~1,400 fewer DOM nodes on the chart).
   Gradients use objectBoundingBox units, so one definition fits every tooth; the per-tooth defs
   keep only the clip-paths, which follow each tooth's own outline. printChart and the draft export
   copy this block into their clones so a detached SVG still resolves the ids. */
var TOOTH_SHARED_DEFS = ''
    // Crown gradient: A1 enamel shade (bright cream-white, slightly warm)
    // Vita A1: light cream with subtle ivory tones — preserve gradient depth
    + '<linearGradient id="cgS" x1="0" y1="0" x2="0" y2="1">'
      + '<stop offset="0%" stop-color="#fdfaf2"/>'         // bright enamel tip (A1 light)
      + '<stop offset="25%" stop-color="#faf4e2"/>'         // upper enamel (A1 mid)
      + '<stop offset="60%" stop-color="#f5edd8"/>'         // mid-crown (A1 base)
      + '<stop offset="92%" stop-color="#ede1c4"/>'         // dentin warmth showing through near cervical
      + '<stop offset="100%" stop-color="#e3d3aa"/>'        // cervical (warm transition to root)
    + '</linearGradient>'
    // Root gradient: natural dentin color (warm yellowish-ivory) with depth
    + '<linearGradient id="rgS" x1="0" y1="0" x2="0" y2="1">'
      + '<stop offset="0%" stop-color="#e8d2a0"/>'          // pale dentin at cervical
      + '<stop offset="55%" stop-color="#dcc28a"/>'         // mid-root dentin
      + '<stop offset="100%" stop-color="#c8aa6e"/>'        // apex — deeper dentin
    + '</linearGradient>'
    // Side shadow on roots (light from upper-left → right side darker)
    + '<linearGradient id="rsS" x1="0" y1="0" x2="1" y2="0">'
      + '<stop offset="0%" stop-color="rgba(80,50,20,0.16)"/>'
      + '<stop offset="32%" stop-color="rgba(255,255,255,0.12)"/>'
      + '<stop offset="62%" stop-color="rgba(0,0,0,0)"/>'
      + '<stop offset="100%" stop-color="rgba(80,50,20,0.26)"/>'
    + '</linearGradient>'
    // Lateral crown shading (cylindrical body: both proximal edges recede)
    + '<linearGradient id="csS" x1="0" y1="0" x2="1" y2="0">'
      + '<stop offset="0%" stop-color="rgba(120,80,40,0.16)"/>'
      + '<stop offset="28%" stop-color="rgba(255,255,255,0.05)"/>'
      + '<stop offset="65%" stop-color="rgba(0,0,0,0)"/>'
      + '<stop offset="100%" stop-color="rgba(120,80,40,0.20)"/>'
    + '</linearGradient>'
    // Incisal/occlusal enamel translucency (cool grey-blue glow at the edge)
    + '<linearGradient id="itS" x1="0" y1="0" x2="0" y2="1">'
      + '<stop offset="0%" stop-color="rgba(190,205,215,0.45)"/>'
      + '<stop offset="100%" stop-color="rgba(190,205,215,0)"/>'
    + '</linearGradient>'
    // Soft inner shadow at the equator (3D bulge)
    + '<radialGradient id="shS" cx="50%" cy="48%" r="55%">'
      + '<stop offset="55%" stop-color="rgba(0,0,0,0)"/>'
      + '<stop offset="100%" stop-color="rgba(140,90,40,0.22)"/>'
    + '</radialGradient>'
    // Linear highlight band (enamel reflection — diagonal soft glow on upper-left)
    + '<linearGradient id="hiS" x1="0.20" y1="0.10" x2="0.55" y2="0.65">'
      + '<stop offset="0%" stop-color="rgba(255,255,255,0.65)"/>'
      + '<stop offset="40%" stop-color="rgba(255,255,255,0.25)"/>'
      + '<stop offset="100%" stop-color="rgba(255,255,255,0)"/>'
    + '</linearGradient>'
    // Subtle vertical perikymata pattern (growth lines on enamel)
    + '<pattern id="pkS" x="0" y="0" width="100" height="3" patternUnits="userSpaceOnUse">'
      + '<line x1="0" y1="1.5" x2="100" y2="1.5" stroke="#a8825a" stroke-width="0.15" opacity="0.06"/>'
    + '</pattern>'
    // Occlusal surface gradient: A1 enamel (brighter at table, light reflects off cusps)
    + '<linearGradient id="ogS" x1="0" y1="0" x2="0" y2="1">'
      + '<stop offset="0%" stop-color="#fefcf6"/>'
      + '<stop offset="50%" stop-color="#faf4e2"/>'
      + '<stop offset="100%" stop-color="#f0e6cc"/>'
    + '</linearGradient>'
    // Occlusal highlight (top-down light reflection)
    + '<radialGradient id="ohS" cx="50%" cy="20%" r="55%">'
      + '<stop offset="0%" stop-color="rgba(255,255,255,0.55)"/>'
      + '<stop offset="100%" stop-color="rgba(255,255,255,0)"/>'
    + '</radialGradient>'
    + '<radialGradient id="fsS" cx="50%" cy="50%" r="50%"><stop offset="0%" stop-color="rgba(90,58,24,0.18)"/><stop offset="100%" stop-color="rgba(90,58,24,0)"/></radialGradient>';
function ensureToothSharedDefs() {
  if (document.getElementById('toothSharedDefs')) return;
  var holder = document.createElement('div');
  holder.innerHTML = '<svg id="toothSharedDefs" width="0" height="0" aria-hidden="true" focusable="false" '
    + 'style="position:absolute;width:0;height:0;overflow:hidden" xmlns="http://www.w3.org/2000/svg"><defs>'
    + TOOTH_SHARED_DEFS + '</defs></svg>';
  document.body.appendChild(holder.firstChild);
}
function buildTooth(num, surfaceMap, isUpper) {
  ensureToothSharedDefs();
  var sm = surfaceMap || {};
  var anat = toothAnatomy(num);

  // Color resolver: returns the fill color for a surface key
  function colorFor(sKey, baseColor) {
    var tk = sm[sKey];
    if (!tk) return baseColor;
    /* v434: الحالةُ السريرية **وسمٌ** لا علاج — رمزُها يكفي، وطلاءُ السطح بلونها
       كان يجعل «كسر» على الجذر يبدو علاجاً منجزاً يملأ الجذر. */
    if (isConditionKey(tk)) return baseColor;
    return T_FILL[tk] || baseColor;
  }

  // Whole-tooth treatment paints the entire tooth one color
  // Detect treatment classification by inspecting target_part of the treatment, not just surface key.
  // Backward-compat: legacy records (saved before DB constraint was widened) may have
  // surface='WHOLE' for crown_full / bridge treatments — render them correctly here.
  var wholeT = sm.WHOLE;
  var wholeTreatObj = wholeT ? getTreatment(wholeT) : null;
  var wholeTargetPart = wholeTreatObj ? (wholeTreatObj.target_part || 'whole') : null;
  var isBridgeAbutment = isBridgeKey(wholeT);
  // A WHOLE entry is genuinely 'whole' only if the treatment's target_part is 'whole' (e.g. extraction, implant)
  // If target_part is 'crown_full', render as crown_full instead.
  var isStoredCrownFull = (wholeTargetPart === 'crown_full');
  var hasWhole = !!wholeT && !isBridgeAbutment && !isStoredCrownFull;
  var wholeColor = hasWhole ? (T_FILL[wholeT] || '#f5e6c8') : null;
  /* v837 (M235 · قرار المالك 30 ت٢ 2026 بعد مراجعة Open Dental · Dentrix Ascend والبروتوتايب): «بتر لب» يزيل لبَّ الحجرة ويترك لبَّ
     الجذور ⇒ علاجُ «السن كاملاً» الموسوم pulpotomy يُرسم حجرةَ اللب وحدها (بلا قنوات) بدل الحلقة حول السن. معالجةٌ جذرية تشمل
     كلَّ الجذور (حجرتُها وقنواتُها) تغلب رسمَه، ويبقى بالتلميح. سنٌّ بلا هندسة قناة ⇒ الحلقةُ كما كانت. */
  var wholePulp = hasWhole && !!wholeTreatObj && wholeTreatObj.pulpotomy === true && !!anat.roots.length && anat.roots[0].canalTopCx !== undefined;

  // crown_full: from CROWN_FULL surface OR from WHOLE with crown_full target_part OR bridge abutment.
  // For bridge abutments use the actual stored key (so custom bridge variants render with their own color).
  /* M145-f: على دعامة الجسر يفوز مِثبَتُ الجسر بالرسم دائماً. كان صفُّ CROWN_FULL يسبقه، فتاجٌ
     مخطّط على الدعامة (بديلٌ بخيارٍ آخر مثلاً) كان يطلي الدعامة بلون التاج ويقطع شكل الجسر
     المرسوم، ويُسمّى بالتلميح «دعامة جسر: تاج زركون». التاج يبقى صفاً مستقلاً بالتلميح. */
  var crownFullT = isBridgeAbutment ? (wholeT || 'bridge')
    : (sm.CROWN_FULL || (isStoredCrownFull ? wholeT : null));
  var hasCrownFull = !!crownFullT;
  var crownFullColor = hasCrownFull ? (T_FILL[crownFullT] || '#fb923c') : null;

  // Base colors: ivory crown, slightly darker ivory roots
  var crownBase = '#f4e4c1';
  var rootBase  = '#e8d5b0';
  var crownStroke = '#b08d5b';
  var rootStroke  = '#967048';

  /* v436: «انطمار» — السنُّ لم يبلغ مستوى الإطباق، فيُرسم **مزاحاً نحو الجذر** عن
     مستوى جيرانه (طلب المالك). الإزاحةُ محليةٌ بـ+y = ذرويّةٌ بالفكين معاً: بالفك
     العلوي يقلبها انعكاسُ المجموعة فترتفع على الشاشة، وبالسفلي تنزل — وكلاهما
     «بعيداً عن خط الإطباق». كلُّ ما داخل المجموعة (التاج والجذور وخطُّ اللثة والرمز)
     يُزاح معاً فيُقرأ السنُّ مغروساً أعلى من الصف. */
  /* v437: الإزاحةُ تُقصّ بطول جذر السن نفسه (viewBox ارتفاعه 210) فلا تُقطع الذروةُ
     عند سنٍّ طويل الجذر (الناب العلوي rootBot≈192) — أثرُها المرئي يبقى أقصى ما يسمح به. */
  var _impMax = Math.max(0, 206 - (anat.rootBot || 190));
  var _impShift = condDrawFlag(sm, 'impacted') ? Math.min(COND_IMPACT_SHIFT, _impMax) : 0;
  var _impT = _impShift ? ' translate(0,' + _impShift + ')' : '';
  var transform = isUpper ? ('transform="translate(0,210) scale(1,-1)' + _impT + '"')
                          : (_impShift ? ('transform="translate(0,' + _impShift + ')"') : '');
  var W = anat.cellW;
  var H = Math.round(W * 2.1);
  // Unique gradient ID per tooth to avoid SVG collisions
  var gid = 'g' + num;

  var svg = '<svg class="tooth-shape" viewBox="0 0 100 210" width="' + W + '" height="' + H + '" xmlns="http://www.w3.org/2000/svg" preserveAspectRatio="xMidYMid meet">'
    + '<defs>'
    // Crown clip-path: surface overlays and internal shading clip to the crown silhouette
    + '<clipPath id="cc' + gid + '"><path d="' + anat.outlineD + '"/></clipPath>'
    // A clip made of all root silhouettes (the furcation shadow gradient is in TOOTH_SHARED_DEFS)
    + '<clipPath id="rc' + gid + '">' + anat.roots.map(function(r){ return '<path d="' + r.d + '"/>'; }).join('') + '</clipPath>'
    + '</defs>'
    + '<g ' + transform + '>';
  /* C3: «غير بازغ» — جسمُ السن كلُّه داخل مجموعةٍ باهتة تُغلق قبل طبقة الرموز، فيبقى
     الرمزُ و✕ القلع المخطّط وسلكُ التقويم بكامل وضوحها فوقه. */
  var _unerupted = condDrawFlag(sm, 'unerupted');
  if (_unerupted) svg += '<g class="tooth-unerupted" opacity="' + COND_UNERUPTED_OPACITY + '">';

  // ── Roots (drawn first, behind crown) ──
  // Helper: detect if a treatment targets root (so we render a canal inside, not a full fill)
  function isRootCanalTreat(tkey) {
    if (!tkey) return false;
    var tr = getTreatment(tkey);
    return tr && tr.target_part === 'root';
  }
  var canalSvg = '';   // canals are painted AFTER all roots so a canal in a root drawn behind (palatal) stays visible
  var _pulpPer = [], _pulpCan = [];   /* v833: علاجُ كل جذرٍ وحالتُه ومسارُ قناته — لحجرة اللب */
  for (var ri = 0; ri < anat.roots.length; ri++) {
    var r = anat.roots[ri];
    // Composite root code (e.g. 'R1R2') colors every root it includes — explicit
    // single-root row wins (same precedence rule as effectiveSurfaceTreatment).
    /* v834: صفُّ وتدٍ قديم على R (قبل M233) ليس علاجَ الجذر — يُرسم وتداً أدناه، والبحثُ يكمل إلى ما تحته (معالجةٌ
       على كل الجذور مع وتدٍ قديم على جذرين كانت تختفي عن جذرَي الوتد حسب ترتيب الصفوف). الحالةُ من الصفّ المختار نفسه. */
    var rTreatKey = null, rRow = null;
    if (sm[r.key] && !isPostTreatmentKey(sm[r.key])) { rTreatKey = sm[r.key]; rRow = r.key; }
    if (!rTreatKey) {
      for (var rck in sm) {
        if (rck === '__status') continue;
        if (isCompositeRootCode(rck) && sm[rck] && rck.indexOf(r.key) !== -1 && !isPostTreatmentKey(sm[rck])) { rTreatKey = sm[rck]; rRow = rck; break; }
      }
    }
    var rSt = rRow ? ((sm.__status || {})[rRow] || 'completed') : 'completed';
    var isCanal = isRootCanalTreat(rTreatKey);
    var rFill;
    // whole-tooth is rendered as a colored OUTLINE (not a solid fill) so any
    // surface/root treatment beneath it stays visible. So the root keeps its
    // own treatment color (or the natural gradient) regardless of hasWhole.
    if (rTreatKey && !isCanal && !isConditionKey(rTreatKey) && T_FILL[rTreatKey]) rFill = T_FILL[rTreatKey];   /* v434: الحالةُ رمزٌ لا طلاء */
    else rFill = 'url(#rgS)';
    svg += '<path class="root-part" data-tooth="' + num + '" data-surface="' + r.key + '" '
        +  'd="' + r.d + '" fill="' + rFill + '" stroke="' + rootStroke + '" stroke-width="0.6"></path>';
    if (rTreatKey && !isCanal && !isConditionKey(rTreatKey) && T_FILL[rTreatKey]) {   /* v595: الحالةُ على تعبئة الجذر (وتد…) */
      var _rst = rSt;
      if (_rst !== 'completed') { var _rpa = txPathAttrs(_rst, rFill, T_STROKE[rTreatKey] || rootStroke, 'pr' + gid + r.key, 1);
        svg += '<path d="' + r.d + '" fill="url(#rgS)" pointer-events="none"></path>' + _rpa.defs + '<path d="' + r.d + '" ' + _rpa.attrs + ' pointer-events="none"></path>'; }
    }
    // Side shadow overlay on each root (only if no full-fill treatment)
    if (!(rTreatKey && !isCanal && T_FILL[rTreatKey])) {
      svg += '<path d="' + r.d + '" fill="url(#rsS)" pointer-events="none"></path>';
    }
    // Root canal: draw a thin vertical channel INSIDE the root, from CEJ down toward apex
    if (isCanal && r.canalTopCx !== undefined) {
      var canalColor = T_FILL[rTreatKey] || '#a78bfa';
      var canalTopW = (r.canalTopW || 8) * 0.22;  // canal opening ≈ 22% of root cervical width
      var canalApexW = canalTopW * 0.18;          // narrows toward apex
      var cTop = r.canalTop + 1;                   // start just inside the cervical
      var cBot = r.canalBot - 4;                   // stop short of the apex
      var cTopCx = r.canalTopCx;
      var cApexCx = r.canalApexCx;
      var cTopL = cTopCx - canalTopW/2;
      var cTopR = cTopCx + canalTopW/2;
      var cApexL = cApexCx - canalApexW/2;
      var cApexR = cApexCx + canalApexW/2;
      var cLen = cBot - cTop;
      // Build a tapered canal that follows the root curvature (S-curve via cubic beziers)
      var canalD = 'M ' + cTopR + ' ' + cTop +
                   ' C ' + cTopR + ' ' + (cTop + cLen*0.40) +
                   ' '   + cApexR + ' ' + (cTop + cLen*0.78) +
                   ' '   + cApexR + ' ' + cBot +
                   ' L ' + cApexL + ' ' + cBot +
                   ' C ' + cApexL + ' ' + (cTop + cLen*0.78) +
                   ' '   + cTopL + ' ' + (cTop + cLen*0.40) +
                   ' '   + cTopL + ' ' + cTop +
                   ' Z';
      _pulpCan.push({ key: rTreatKey, st: rSt, d: canalD, color: canalColor, stroke: T_STROKE[rTreatKey] || canalColor, pid: 'pc' + gid + r.key });
    }
    _pulpPer.push((isCanal && r.canalTopCx !== undefined) ? { key: rTreatKey, st: rSt } : null);
    // whole-tooth ring for a root drawn BEHIND: painted now so the roots in front
    // cover its hidden part (the ring shows only on the visible sliver).
    if (hasWhole && !wholePulp && r.behind) {
      svg += '<path d="' + r.d + '" fill="none" stroke="' + wholeColor + '" '
          +  'stroke-width="2.4" stroke-linejoin="round"' + txRingDash(txStatusOf(sm, 'WHOLE')) + ' pointer-events="none"></path>';
    }
  }
  // Furcation depth: a soft shadow where the roots part, clipped to the roots
  // so nothing paints on the background between them.
  if (anat.roots.length >= 2 && anat.furcationY && anat.type === 'molar' && !isPrimaryTooth(num)) {
    var fcW = (anat.cejR - anat.cejL) * 0.24;
    svg += '<ellipse cx="50" cy="' + (anat.furcationY + 1) + '" rx="' + fcW + '" ry="5.5" fill="url(#fsS)" '
        +  'clip-path="url(#rc' + gid + ')" pointer-events="none"></ellipse>';
  }
  /* v833: قنواتُ صاحب الحجرة (العلاجُ والحالةُ نفسُهما) تُرسم معها شكلاً واحداً فوق التاج (أدناه، قبل الوتد)؛ الباقي هنا كما كان */
  var _pulpOwn = pulpOwner(sm, anat, _pulpPer), _pulpD = '', _pcd = _pulpOwn ? pulpChamberD(anat, num) : '';
  if (!_pcd) _pulpOwn = null;   /* لا هندسةَ قناةٍ لهذا السن ⇒ القنواتُ كما كانت */
  for (var _pci = 0; _pci < _pulpCan.length; _pci++) {
    var _pc = _pulpCan[_pci];
    if (_pulpOwn && _pc.key === _pulpOwn.key) { _pulpOwn.color = _pc.color; _pulpOwn.stroke = _pc.stroke; }   /* لونُ الحجرة لونُ قنوات علاجها */
    if (_pulpOwn && _pc.key === _pulpOwn.key && _pc.st === _pulpOwn.st) { _pulpD += ' ' + _pc.d; continue; }
    var _cpa = txPathAttrs(_pc.st, _pc.color, _pc.stroke, _pc.pid, 0.85);   /* v595 */
    canalSvg += _cpa.defs + '<path d="' + _pc.d + '" ' + _cpa.attrs + ' pointer-events="none"></path>';
  }
  svg += canalSvg;

  // ── Crown outline (gradient + perikymata + inner shadow + highlight) ──
  // Crown always uses the natural enamel gradient. whole-tooth treatments are
  // drawn as a colored OUTLINE later (after the surface fills) so treatments
  // beneath them remain visible — same for crown_full (transparent overlay).
  /* v435: «جذر متبقٍّ» — التاجُ ليس موجوداً أصلاً بالفم، فلا يُرسم: لا مينا ولا ظلال
     ولا شقوق ولا خطُّ CEJ. الجذورُ رُسمت قبل هذه الكتلة فتبقى وحدَها، ومناطقُ النقر
     (الشفافة) تُرسم بعدها فيبقى السنُّ قابلاً للنقر والتلميحِ والإزالة. */
  var _noCrown = condDrawFlag(sm, 'no-crown');
  if (!_noCrown) {
  var crownFillBase = 'url(#cgS)';
  svg += '<path class="tooth-detail" d="' + anat.outlineD + '" fill="' + crownFillBase + '" '
      +  'stroke="' + crownStroke + '" stroke-width="0.75" stroke-linejoin="round"></path>';
  {
    // Perikymata (subtle horizontal growth-line texture)
    svg += '<path class="tooth-detail" d="' + anat.outlineD + '" fill="url(#pkS)" pointer-events="none"></path>';
    // Inner shadow at edges for 3D bulge
    svg += '<path class="tooth-detail" d="' + anat.outlineD + '" fill="url(#shS)" pointer-events="none"></path>';
    // Lateral (mesio-distal) shading — proximal edges recede
    svg += '<path class="tooth-detail" d="' + anat.outlineD + '" fill="url(#csS)" pointer-events="none"></path>';
    // Enamel translucency along the incisal/occlusal edge
    if (anat.crownTop !== undefined) {
      var itH = anat.crownH * ((anat.type === 'incisor' || anat.type === 'canine') ? 0.30 : 0.18);
      svg += '<rect x="0" y="' + anat.crownTop + '" width="100" height="' + itH + '" fill="url(#itS)" clip-path="url(#cc' + gid + ')" pointer-events="none"></rect>';
    }
    // Faint labial developmental depressions on anteriors
    if (anat.facialLobeD) {
      svg += '<path d="' + anat.facialLobeD + '" fill="none" stroke="rgba(120,80,40,0.12)" stroke-width="1.6" stroke-linecap="round" clip-path="url(#cc' + gid + ')" pointer-events="none"></path>';
    }
    // Linear highlight (enamel reflection band)
    svg += '<path class="tooth-detail" d="' + anat.outlineD + '" fill="url(#hiS)" pointer-events="none"></path>';
    // CEJ shadow line (cementoenamel junction — subtle dark band where crown meets root)
    svg += '<path d="M ' + ((anat.cejL !== undefined ? anat.cejL : anat.crownL) + 1) + ' ' + anat.cervicalY
         + ' Q 50 ' + (anat.cervicalY + 2.5) + ' ' + ((anat.cejR !== undefined ? anat.cejR : anat.crownR) - 1) + ' ' + anat.cervicalY + '" '
         + 'fill="none" stroke="rgba(120,75,35,0.35)" stroke-width="0.8" pointer-events="none"/>';
  }

  // ── Occlusal/Incisal band (drawn INSIDE the crown — clipped by crown outline) ──
  // (crown_full + whole-tooth outline are drawn AFTER the surface overlays, below,
  //  so the treatments beneath them stay visible.)
  if (anat.occlusalBandD) {
    var clipId = 'cc' + gid;
    // Soft shadow band representing the occlusal table depth
    svg += '<path d="' + anat.occlusalBandD + '" fill="rgba(160,110,55,0.18)" '
        +  'clip-path="url(#' + clipId + ')" pointer-events="none"></path>';
    // Bright highlight on top of cusps (light catches the cusp tips)
    svg += '<path d="' + anat.occlusalBandD + '" fill="url(#ohS)" '
        +  'clip-path="url(#' + clipId + ')" pointer-events="none"></path>';
    // Groove/fissure lines
    if (anat.occlusalDetailD) {
      svg += '<path d="' + anat.occlusalDetailD + '" fill="none" '
          +  'stroke="rgba(95,60,25,0.55)" stroke-width="0.45" stroke-linecap="round" '
          +  'clip-path="url(#' + clipId + ')" pointer-events="none"></path>';
    }
    // Buccal developmental groove(s) down the facial surface (molars)
    if (anat.facialGrooveD) {
      svg += '<path d="' + anat.facialGrooveD + '" fill="none" '
          +  'stroke="rgba(120,80,40,0.30)" stroke-width="0.9" stroke-linecap="round" '
          +  'clip-path="url(#' + clipId + ')" pointer-events="none"></path>';
      svg += '<path d="' + anat.facialGrooveD + '" fill="none" '
          +  'stroke="rgba(255,255,255,0.35)" stroke-width="0.5" stroke-linecap="round" transform="translate(0.8,0)" '
          +  'clip-path="url(#' + clipId + ')" pointer-events="none"></path>';
    }
  }
  }

  // ── Surface overlay rectangles (clickable) ──
  // Each overlay is transparent if no treatment, or filled with the treatment
  // color at SURFACE_FILL_OPACITY (unified "solidity" shared with the occlusal
  // view) if treated. The overlay is clipped to the crown outline.
  //
  // Crown silhouette fix (Phase 6 N follow-up):
  // For COLORED surfaces (has a treatment), expand the rect outward by OVERSHOOT
  // so the clip-path actually clips against the crown outline — otherwise small
  // inner rects sit entirely inside the silhouette and appear as floating
  // rectangles with sharp edges. The clipPath (cc${gid}) is built from
  // anat.outlineD, so any overshoot is trimmed exactly along the crown curve.
  //
  // The expansion is DIRECTIONAL per surface, and draw-order is M/D LAST so
  // that if both B and M (or D) carry colors, the M/D strip cleanly overlays
  // any lateral bleed-through.
  //
  // EXCEPTION (Dr. request): the B (facial) surface is NOT expanded to the
  // edges — it is a CENTERED patch covering the central 70% of the crown width
  // (inset 15% from both mesial and distal), so a facial filling reads as a
  // real restoration instead of an edge-to-edge band.
  //
  // Crown grid (recap):
  //   ┌──┬───────┬──┐
  //   │  │   O   │  │  ← top: O/I — overshoots UP toward incisal/occlusal edge
  //   │M │  [B]  │D │  ← middle: B — CENTERED 70% patch (no lateral overshoot)
  //   │  │   V   │  │  ← bottom: V — overshoots DOWN toward cervical
  //   └──┴───────┴──┘
  //   ↑              ↑
  //   M/D strips overshoot LATERALLY + slight vertical (drawn last → on top)
  //
  // Click zones (transparent rects) stay at their original geometry so that
  // hit-testing remains accurate and the inter-surface dividers below still
  // line up with the logical M/D/B/O/V boundaries.
  var OVERSHOOT = 12;
  function overlayRect(rect, isCenter, mode) {   /* M289: mode 'u' = طبقةُ إطار المخبر تحت التعبئات */
    var fillKey = rect.key;
    var tk = effectiveSurfaceTreatment(sm, fillKey);
    if (tk && isConditionKey(tk)) tk = null;   /* v434: الحالةُ السريرية رمزٌ لا طلاءُ سطح */
    var fill, opacity, useColor = false;
    // Surface treatments always paint at full solidity. whole-tooth (outline)
    // and crown_full (transparent overlay) are drawn separately AFTER these, so
    // the surface treatments beneath them remain visible.
    if (tk) { fill = T_FILL[tk] || crownBase; opacity = SURFACE_FILL_OPACITY; useColor = true; }
    else { fill = '#000'; opacity = 0; } // transparent click zone
    // Directional overshoot — only when actually painting a colored surface.
    var rx = rect.x, ry = rect.y, rw = rect.w, rh = rect.h;
    if (useColor) {
      var padT = 0, padB = 0, padL = 0, padR = 0;
      if (fillKey === 'M' || fillKey === 'D') {
        // Side strips: overshoot toward the lateral edge of the crown
        // (the bulge area). Direction depends on which side this strip sits on.
        if (rect.x <= anat.crownL + 0.1) { padL = OVERSHOOT; } else { padR = OVERSHOOT; }
        // Small vertical padding to cover the rounded crown corners
        padT = OVERSHOOT; padB = OVERSHOOT;
      } else if (fillKey === 'O' || fillKey === 'I') {
        // Incisal/occlusal: overshoot UP toward the edge, plus a small
        // lateral pad to hug the curving corners
        padT = OVERSHOOT;
        padL = OVERSHOOT; padR = OVERSHOOT;
      } else if (fillKey === 'V') {
        // Lingual: overshoot DOWN toward the cervical line ONLY. NO lateral
        // overshoot — the lingual fill stays confined to the central column
        // (between the M/D side strips) so it never covers the mesial/distal
        // zones, which are reserved for proximal treatments (Dr. red boundary).
        padB = OVERSHOOT;
      } else if (fillKey === 'B') {
        // Buccal/labial restoration: a CENTERED facial patch. Per Dr. request,
        // inset 15% from BOTH the mesial and distal edges → the color covers
        // the central 70% of the crown width instead of spanning edge-to-edge.
        // This reads as a real facial filling rather than a full lateral band,
        // and leaves the M/D surfaces visually free for their own colors.
        var crownW = anat.crownR - anat.crownL;
        rx = anat.crownL + crownW * 0.15;
        rw = crownW * 0.70;
        if (isOnlayKey(tk)) {   /* M289: Onlay — الحدباتُ الدهليزية = الثلثُ الإطباقي من الوجه بعرض التاج كاملاً */
          var _so = anat.surfaces.O; rx = anat.crownL; rw = crownW; ry = _so.y; rh = _so.h + rect.h * 0.35;
          padT = OVERSHOOT; padL = OVERSHOOT; padR = OVERSHOOT;
        }
      }
      rx -= padL; ry -= padT;
      rw += padL + padR; rh += padT + padB;
    }
    // rx/ry: rounded corners (2px) soften the rectangular look where the
    // surface fill sits inside the crown silhouette (clip-path can't help
    // there). Industry charting standards (Pabau, Quizlet) describe surface
    // fills as a "shaded patch" rather than a sharp rectangle, and rounded
    // edges read more naturally as a restoration rather than a UI element.
    if (mode === 'u') {   /* M289: إطارُ المخبر — حدٌّ داكن تحت التعبئة، تغطّي التعبئاتُ داخلَه فيبقى محيطُ الترميم وحده */
      if (!useColor || !isLabSurfaceKey(tk) || txStatusOf(sm, fillKey) === 'planned') return '';
      return '<rect class="tx-lab-frame" x="' + rx + '" y="' + ry + '" width="' + rw + '" height="' + rh + '" rx="2" ry="2" fill="' + crownBase + '" stroke="' + (T_STROKE[tk] || fill) + '" stroke-width="3" clip-path="url(#cc' + gid + ')" pointer-events="none"></rect>';
    }
    if (useColor) {   /* v595: الحالةُ بالشكل؛ المستطيلُ يبقى منطقةَ النقر نفسها */
      var _sp = txPaint(txStatusOf(sm, fillKey), fill, T_STROKE[tk] || fill, 'pf' + gid + fillKey);
      if (isLabSurfaceKey(tk) && txStatusOf(sm, fillKey) === 'completed') _sp.fo = 1;   /* M289: المخبريُّ المنجز صلب */
      return (_sp.defs ? '<defs>' + _sp.defs + '</defs>' : '')
        + '<rect class="crown-surface" data-tooth="' + num + '" data-surface="' + fillKey + '" '
        + 'x="' + rx + '" y="' + ry + '" width="' + rw + '" height="' + rh + '" rx="2" ry="2" '
        + 'fill="' + _sp.fill + '" fill-opacity="' + _sp.fo + '" '
        + (_sp.stroke ? 'stroke="' + _sp.stroke + '" stroke-width="' + _sp.sw + '" ' + (_sp.dash ? 'stroke-dasharray="' + _sp.dash + '" ' : '') : '')
        + 'clip-path="url(#cc' + gid + ')"><title>' + surfLabelFor(fillKey, num) + '</title></rect>';
    }
    return '<rect class="crown-surface" data-tooth="' + num + '" data-surface="' + fillKey + '" '
        + 'x="' + rx + '" y="' + ry + '" width="' + rw + '" height="' + rh + '" rx="2" ry="2" '
        + 'fill="' + fill + '" fill-opacity="' + opacity + '" '
        + 'clip-path="url(#cc' + gid + ')"><title>' + surfLabelFor(fillKey, num) + '</title></rect>';
  }

  var s = anat.surfaces;
  // Draw order: middle column (O → B → L) FIRST, then side strips (M/D) LAST.
  // The M/D strips drawn last cleanly overlay any lateral overshoot from B/O/L,
  // preserving the anatomical meaning of each surface when multiple are colored.
  svg += overlayRect(s.O, true, 'u') + overlayRect(s.B, false, 'u') + overlayRect(s.L, false, 'u') + overlayRect(s.left, false, 'u') + overlayRect(s.right, false, 'u');   /* M289 */
  svg += overlayRect(s.O, true);
  svg += overlayRect(s.B, false);
  svg += overlayRect(s.L, false);
  svg += overlayRect(s.left, false);
  svg += overlayRect(s.right, false);

  // Faint internal dividers between surfaces (decorative, very subtle)
  svg += '<g class="tooth-detail" stroke="' + crownStroke + '" stroke-width="0.3" opacity="0.18" fill="none">';
  // Horizontal lines: between B and O, between O and L
  svg += '<line x1="' + (s.O.x + 2) + '" y1="' + s.O.y + '" x2="' + (s.O.x + s.O.w - 2) + '" y2="' + s.O.y + '"></line>';
  svg += '<line x1="' + (s.O.x + 2) + '" y1="' + (s.O.y + s.O.h) + '" x2="' + (s.O.x + s.O.w - 2) + '" y2="' + (s.O.y + s.O.h) + '"></line>';
  // Vertical lines: between left strip and middle, between middle and right strip
  svg += '<line x1="' + (s.left.x + s.left.w) + '" y1="' + (s.left.y + 4) + '" x2="' + (s.left.x + s.left.w) + '" y2="' + (s.left.y + s.left.h - 4) + '"></line>';
  svg += '<line x1="' + s.right.x + '" y1="' + (s.right.y + 4) + '" x2="' + s.right.x + '" y2="' + (s.right.y + s.right.h - 4) + '"></line>';
  svg += '</g>';

  // ── Gum line (decorative, soft pink/blue) ──
  /* v435: الانحسارُ اللثوي يُزيح **خطَّ اللثة المرسوم** نحو الذروة فينكشف جزءٌ من الجذر —
     وهو تعريفُ الحالة نفسه (انزياحُ حافة اللثة عن عنق السن). خطُّ الـCEJ التشريحي
     لا يتحرّك (فوق، داخل كتلة التاج) — الفرقُ بينهما هو الانحسارُ المرئي. */
  var gumY = anat.cervicalY + (condDrawFlag(sm, 'gum') ? COND_GUM_SHIFT : 0);
  svg += '<path class="gum-line" d="M ' + (anat.crownL - 4) + ' ' + (gumY + 1)
      +  ' Q ' + 50 + ' ' + (gumY + 6)
      +  ' '  + (anat.crownR + 4) + ' ' + (gumY + 1) + '" '
      +  'fill="none" stroke="rgba(232,138,160,0.55)" stroke-width="3" stroke-linecap="round"></path>';
  svg += '<path class="gum-line" d="M ' + (anat.crownL - 3) + ' ' + (gumY + 4)
      +  ' Q ' + 50 + ' ' + (gumY + 9)
      +  ' '  + (anat.crownR + 3) + ' ' + (gumY + 4) + '" '
      +  'fill="none" stroke="rgba(120,180,220,0.4)" stroke-width="2" stroke-linecap="round"></path>';

  /* ── v831: وتد الجذر — فوق القناة (يبقى الثلثُ الذروي من حشوتها ظاهراً تحته) وفوق أسطح التاج، وتحت غسلة التاج الكامل ── */
  /* ── v833: حجرةُ اللب + قنواتُها — فوق أسطح التاج، تحت الوتد (رأسُه يستقرّ فيها) وتحت غسلة التاج الكامل ── */
  if (!_pulpOwn && wholePulp) svg += txUnionSvg(txStatusOf(sm, 'WHOLE'), wholeColor, T_STROKE[wholeT] || wholeColor, 'pt' + gid, 0.85, pulpChamberD(anat, num), 'tx-pulpotomy');   /* v837 */
  if (_pulpOwn) {
    svg += txUnionSvg(_pulpOwn.st, _pulpOwn.color, _pulpOwn.stroke, 'pu' + gid, 0.85, _pcd + _pulpD, 'tx-pulp');
  }
  for (var _pi = 0; _pi < anat.roots.length; _pi++) {
    var _pRow = postRowForRoot(sm, anat.roots[_pi].key);
    if (!_pRow) continue;
    var _pKey = sm[_pRow];
    svg += postDrawSvg(anat.roots[_pi], postKindOf(_pKey), postStatusOf(sm, _pRow), T_FILL[_pKey] || '#999999', T_STROKE[_pKey] || '#6b6b6b', 'pp' + gid + anat.roots[_pi].key);
  }
  // ── Full-coverage layers (drawn LAST so surface/root treatments stay visible) ──
  // crown_full: a SEMI-TRANSPARENT color wash over the whole crown — the
  // restoration reads as a cap while any treatment beneath shows through.
  // Bridge abutments stay near-solid (they represent a physical bridge crown).
  /* M287: الفينير — الوجهُ الدهليزي كاملاً (محيطُ التاج نفسه) بلون العلاج، والحالةُ بالشكل (v595). التاجُ الكامل يحلّ محلّه. */
  if (sm[VENEER_SURFACE] && T_FILL[sm[VENEER_SURFACE]] && !hasCrownFull) {
    var _vnK = sm[VENEER_SURFACE], _vnS = T_STROKE[_vnK] || T_FILL[_vnK];
    var _vna = txPathAttrs(txStatusOf(sm, VENEER_SURFACE), T_FILL[_vnK], _vnS, 'pv' + gid, 0.9);
    svg += _vna.defs + '<path class="tx-veneer" d="' + anat.outlineD + '" ' + _vna.attrs + (/stroke=/.test(_vna.attrs) ? '' : ' stroke="' + _vnS + '" stroke-width="1.1"') + ' stroke-linejoin="round" pointer-events="none"></path>';
  }
  if (hasCrownFull) {
    var cfOpacity = isBridgeAbutment ? 0.92 : 0.38;
    var _cfa = txPathAttrs(txStatusOf(sm, isBridgeAbutment ? 'WHOLE' : (sm.CROWN_FULL ? 'CROWN_FULL' : 'WHOLE')), crownFullColor, T_STROKE[crownFullT] || crownFullColor, 'pw' + gid, cfOpacity);   /* v595 */
    svg += _cfa.defs + '<path d="' + anat.outlineD + '" ' + _cfa.attrs + ' pointer-events="none"></path>';
  }
  // whole-tooth: a colored OUTLINE (ring) around the crown + each root, so the
  // tooth reads as fully treated while leaving the interior (and its surface
  // treatments) clearly visible.
  if (hasWhole && !wholePulp) {   /* v837: بتر اللب حجرةٌ لا حلقة */
    var _wrd = txRingDash(txStatusOf(sm, 'WHOLE'));   /* v595 */
    svg += '<path d="' + anat.outlineD + '" fill="none" stroke="' + wholeColor + '" '
        +  'stroke-width="3" stroke-linejoin="round"' + _wrd + ' pointer-events="none"></path>';
    for (var wri = 0; wri < anat.roots.length; wri++) {
      if (anat.roots[wri].behind) continue;   // already ringed inside the roots loop
      svg += '<path d="' + anat.roots[wri].d + '" fill="none" stroke="' + wholeColor + '" '
          +  'stroke-width="2.4" stroke-linejoin="round"' + _wrd + ' pointer-events="none"></path>';
    }
  }
  if (_unerupted) {
    svg += '</g>';   /* C3: نهايةُ الجسم الباهت */
    var _unD = getCondition(sm[COND_SURFACE]) || getCondition('cond-unerupted');
    svg += '<path class="unerupted-outline" d="' + anat.outlineD + '" fill="none" stroke="' + _unD.stroke + '" '
        +  'stroke-width="1.6" stroke-dasharray="4 3" stroke-linejoin="round" pointer-events="none"></path>';
  }
  /* v430: رموزُ الحالات السريرية — حالةُ السن (سطح COND) بمنتصف التاج، وحالةُ السطح
     بمركز مستطيلِ سطحها. تُرسم فوق الطبقات وتحت ✕ القلع، بلا أحداثِ مؤشّر. */
  {
    var _cAll = [], _cView = dxCondView(num, sm);   /* v605: + تشخيصاتٌ معلّقة تحت علاجٍ مخطّط */
    for (var _ck in _cView) {
      var _cDef = getCondition(_cView[_ck]); if (!_cDef) continue;
      _cAll.push({ k: _ck, d: _cDef });
    }
    var _fRects = [anat.surfaces.O, anat.surfaces.B, anat.surfaces.L, anat.surfaces.left, anat.surfaces.right];
    for (var _cx = 0; _cx < _cAll.length; _cx++) {
      var _cd2 = _cAll[_cx].d, _ck2 = _cAll[_cx].k;
      if (_cd2.symbol === 'gap') continue;                   /* v576: يُرسم بطبقة التماس */
      /* v581: المفتاحُ قد يكون مركّباً (MOD · BL) من شرائح المودال — كلُّ حرفٍ مستطيلُه (بلاغ المالك: نخرٌ على MOD لم يُرسم) */
      var _frs = condRectsFor(_fRects, _ck2), _fr = _frs.length === 1 ? _frs[0] : null;
      if (_cd2.symbol === 'solid' || _cd2.symbol === 'dotted') {          /* v578: تعبئةُ السطح */
        for (var _fj = 0; _fj < _frs.length; _fj++) {
          var _q2 = _frs[_fj], _px = (_q2 === anat.surfaces.left || _q2 === anat.surfaces.right);
          /* v587: الإنسيُّ/الوحشيُّ وجهياً = منطقةُ التماس (الثلثان الإطباقيان من الشريط) بزوايا مدوّرة — لا شريطٌ بطول التاج يبدو إطاراً */
          if (_px) svg += condSurfaceFillSvg(_cd2, _q2.x, _q2.y, _q2.w + 1.5, _q2.h * 0.6, 'cc' + gid, 2.5);
          else svg += condSurfaceFillSvg(_cd2, _q2.x, _q2.y, _q2.w, _q2.h, 'cc' + gid);
        }
        continue;
      }
      if (_cd2.symbol === 'arrow') {
        /* v578/581: الانزياح — إنسي/وحشي وجهياً؛ السهمُ عند الثلث الذروي للجذور (المعيارُ الورقي: سهمٌ أحمر
           بجهة الانزياح عند الجذر على المنظر الوجهي؛ الدوران/الميلانُ الدهليزي-اللساني إطباقياً) */
        if (_fr && (_ck2 === 'M' || _ck2 === 'D')) { var _cej = anat.crownTop + anat.crownH, _ry = anat.rootBot ? _cej + (anat.rootBot - _cej) * 0.62 : _cej + 40;
          svg += condDriftSvg(_cd2, 50, _ry, _fr.x + _fr.w/2, _ry, 30, isUpper); }
        continue;
      }
      if (_frs.length > 1) {                                                 /* v581: رمزٌ على مركّب ⇒ مركزُ الاتحاد */
        var _ux0 = Infinity, _uy0 = Infinity, _ux1 = -Infinity, _uy1 = -Infinity;
        for (var _fk = 0; _fk < _frs.length; _fk++) { var _q = _frs[_fk]; _ux0 = Math.min(_ux0, _q.x); _uy0 = Math.min(_uy0, _q.y); _ux1 = Math.max(_ux1, _q.x + _q.w); _uy1 = Math.max(_uy1, _q.y + _q.h); }
        svg += conditionSymbolSvg(_cd2, (_ux0 + _ux1) / 2, (_uy0 + _uy1) / 2, Math.min(_ux1 - _ux0, _uy1 - _uy0) * 0.7 + 6, isUpper);
        continue;
      }
      if (_ck2 === COND_SURFACE && _cd2.cond_grp === 'apex' && anat.roots.length) {   /* 28/11: حول ذروي قديم بخانة السن = كل الجذور ⇒ رمزٌ عند كل ذروة */
        for (var _ar = 0; _ar < anat.roots.length; _ar++) { var _aa = condAnchorFor(anat, anat.roots[_ar].key, _cd2); svg += conditionSymbolSvg(_cd2, _aa.x, _aa.y, _aa.size, isUpper); }
        continue;
      }
      var _an = condAnchorFor(anat, _ck2, _cd2);   /* v434 */
      /* M314: تشخيصٌ لبّي على السن نفسه يُرسم عند حجرة اللب (قرب المفترق بالأرحاء) ⇒ رمزُ المفترق ينزل تحته فلا يتراكبان */
      if (_ck2 === FURC_SURFACE && anat.furcationY && (getCondition(_cView[COND_SURFACE]) || {}).cond_grp === 'pulp') _an.y += 11;
      svg += conditionSymbolSvg(_cd2, _an.x, _an.y, _an.size, isUpper);
    }
    /* v576: التماسُ المفتوح — خطٌّ واحد على حافّة السطح الإنسي/الوحشي، وجارُه يرسم خطَّه
       على حافّته المقابلة (condContactSides) فيُقرأ الفراغُ بين السنّين كالمعيار. */
    var _ctS = condContactSides(num, sm), _ctL = anat.surfaces.left, _ctR = anat.surfaces.right;
    if (_ctL && _ctS[_ctL.key]) svg += condContactLineSvg(_ctL.x + 2.2, _ctL.y, _ctL.y + _ctL.h, 'cc' + gid);
    if (_ctR && _ctS[_ctR.key]) svg += condContactLineSvg(_ctR.x + _ctR.w - 2.2, _ctR.y, _ctR.y + _ctR.h, 'cc' + gid);
  }
  /* v429: قلعٌ مخطّط/محوّل على سنٍّ قائم ⇒ ✕ بلون الحالة عبر التاج والجذر. قبل v429 لم يكن
     هذا الخريطُ يصل buildTooth أصلاً (كان يُرسم شبحاً) — فالفرعُ حارسٌ لا يمسّ بايتاً قديماً. */
  var _pxSt = (hasWhole && isExtractionKey(wholeT) && sm.__status) ? sm.__status.WHOLE : null;
  if (_pxSt && extractionStatusIsOpen(_pxSt)) {
    var _pxC = plannedExtractionMarkColor(_pxSt), _pxB = (anat.rootBot || (anat.cervicalY + 90)) + 4;
    svg += '<path class="planned-x" d="M ' + (anat.crownL - 3) + ' ' + (anat.crownTop - 3) + ' L ' + (anat.crownR + 3) + ' ' + _pxB
        +  ' M ' + (anat.crownR + 3) + ' ' + (anat.crownTop - 3) + ' L ' + (anat.crownL - 3) + ' ' + _pxB + '" '
        +  'fill="none" stroke="' + _pxC + '" stroke-width="5.5" stroke-linecap="round" stroke-opacity="0.92" pointer-events="none"></path>';
  }

  svg += orthoCellOverlay(num, isUpper, anat, 'tooth');   // ج0: طبقةُ التقويم (سلك + حاصرة) — دالّةٌ واحدة لكل أنواع الخلايا

  // ── حافظ مسافة: cervical band on abutments + wire stub toward the gap side ──
  if (typeof toothHasSpacer === 'function' && toothHasSpacer(num)) {
    var __spC = spacerColorFor(num) || '#d946ef';
    var __spY = isPrimaryTooth(num) ? 44 : 57;   // cervical third, below the ortho wire
    var __bx1 = anat.crownL - 2, __bx2 = anat.crownR + 2;
    // The wire leaves the band on the GAP side ONLY — anatomically the MIDLINE
    // side of the band tooth. Quadrant-based (not neighbor-row based), so stale
    // rows can never paint a distal-side stub. The stub runs 8 units UNDER the
    // band (drawn first, rect covers the joint) → seamless connection.
    var __spQ = normQuad(num);
    var __spGapLeft = (__spQ === 2 || __spQ === 3);   // arch arrays: midline sits at the LEFT of Q2/Q3 teeth
    svg += '<g pointer-events="none">';
    if (__spGapLeft) svg += '<line x1="-24" y1="' + __spY + '" x2="' + (__bx1 + 8) + '" y2="' + __spY + '" stroke="' + __spC + '" stroke-width="2.5" opacity="0.95" stroke-linecap="round"/>';
    else             svg += '<line x1="' + (__bx2 - 8) + '" y1="' + __spY + '" x2="124" y2="' + __spY + '" stroke="' + __spC + '" stroke-width="2.5" opacity="0.95" stroke-linecap="round"/>';
    svg += '<rect x="' + __bx1 + '" y="' + (__spY - 5.5) + '" width="' + (__bx2 - __bx1) + '" height="11" rx="4" fill="' + __spC + '" opacity="0.92" stroke="#ffffff" stroke-width="1.2"/>'
        +  '</g>';
  }

  svg += '</g></svg>';
  // Phase 3 Feature F follow-up: surface tooltip now shows the status badge
  // (مراقبة/مخطط/محوّل/...) inline after the treatment name. Previously the
  // tooltip showed "وحشي: حشوة املغم" with no indication that the wحشي surface
  // was actually marked as 'condition' or 'planned' etc. Without this, the
  // doctor couldn't tell at a glance which surfaces have a real treatment vs
  // a watch/plan/referral. (Bug surfaced by live testing of tooth 47 — the
  // 'وحشي' surface was 'مراقبة' but tooltip showed just "حشوة املغم".)
  function tipStatusBadge(sm, sk) {
    if (!sm || !sm.__status) return '';
    var st = sm.__status[sk];
    if (!st || st === 'completed') return (sm[sk] ? dxTipText(num, sk, st || 'completed') : '');  // 'completed' is the default — no badge · v605: «عولج: …»
    var lbl = STATUS_LABELS[st] || st;
    var col = STATUS_COLORS[st] || '#888';
    return ' <span style="display:inline-block;padding:0 5px;border-radius:6px;'
         + 'background:' + col + '33;color:' + col + ';'
         + 'font-size:10px;font-weight:700;margin-right:4px;">' + lbl + '</span>' + dxTipText(num, sk, st);   /* v605 */
  }
  var tipRows = '';
  if (hasCrownFull) {
    var cft = getTreatment(crownFullT);
    var cfLabel = isBridgeAbutment ? 'دعامة جسر' : 'التاج كامل';
    var _cfSf = (isBridgeAbutment || (!sm.CROWN_FULL && isStoredCrownFull)) ? 'WHOLE' : 'CROWN_FULL';
    var cfBadge = tipStatusBadge(sm, _cfSf) + (isBridgeAbutment ? tipUnitOptBadge(num, crownFullT, sm.__status && sm.__status.WHOLE) : tipRowOptBadge(num, _cfSf, crownFullT, sm));
    tipRows += '<div class="tip-row"><span class="tip-dot" style="background:' + escapeHtml(crownFullColor) + '"></span><b>' + cfLabel + ':</b> ' + escapeHtml(cft ? cft.name : crownFullT) + cfBadge + '</div>';
    if (window.SyBridgeSvc) tipRows += window.SyBridgeSvc.tipRow(num);   /* M266: آخرُ خدمةٍ على الجسر · M291: وعلى التاج المفرد */
    if (isBridgeAbutment && sm.CROWN_FULL) {
      var _xct = getTreatment(sm.CROWN_FULL);
      tipRows += '<div class="tip-row"><span class="tip-dot" style="background:' + escapeHtml(T_FILL[sm.CROWN_FULL] || '#888') + '"></span><b>التاج كامل:</b> '
               + escapeHtml(_xct ? _xct.name : sm.CROWN_FULL) + tipStatusBadge(sm, 'CROWN_FULL') + tipRowOptBadge(num, 'CROWN_FULL', sm.CROWN_FULL, sm) + '</div>';
    }
  }
  if (sm[COND_SURFACE] && getCondition(sm[COND_SURFACE])) {   /* v430 */
    var _cdT = getCondition(sm[COND_SURFACE]);
    tipRows += '<div class="tip-row"><span class="tip-dot" style="background:' + escapeHtml(_cdT.fill) + '"></span><b>' + (condIsDx(_cdT) ? 'التشخيص' : 'حالة سريرية') + ':</b> '
             + escapeHtml(_cdT.name) + tipStatusBadge(sm, COND_SURFACE) + '</div>';
  }
  if (sm[FURC_SURFACE] && getCondition(sm[FURC_SURFACE])) {   /* M314: تشخيصُ المفترق بخانته */
    var _fuT = getCondition(sm[FURC_SURFACE]);
    tipRows += '<div class="tip-row"><span class="tip-dot" style="background:' + escapeHtml(_fuT.fill) + '"></span><b>التشخيص:</b> '
             + escapeHtml(_fuT.name) + tipStatusBadge(sm, FURC_SURFACE) + '</div>';
  }
  if (hasWhole) {
    var wt = getTreatment(wholeT);
    var wBadge = tipStatusBadge(sm, 'WHOLE') + tipRowOptBadge(num, 'WHOLE', wholeT, sm);
    tipRows += '<div class="tip-row"><span class="tip-dot" style="background:' + escapeHtml(wholeColor) + '"></span><b>' + (wholePulp ? 'حجرة اللب' : 'السن كاملاً') + ':</b> ' + escapeHtml(wt ? wt.name : wholeT) + wBadge + '</div>';
  }
  // ALWAYS list surface + lingual + root treatments — even under a whole/crown_full —
  // so the doctor sees every treatment on the tooth, not just the full-coverage one.
  {
    // Composite restorations (e.g. MOD) — ONE row. Composite ROOT treatments
    // (e.g. R1R2R3) — one row PER root, stacked like the old single-root rows,
    // each with its anatomical name (owner feedback: keep the stacked layout).
    for (var compK in sm) {
      if (compK === '__status') continue;
      if ((!isCompositeSurfaceCode(compK) && !isCompositeRootCode(compK)) || !sm[compK]) continue;
      var cTk = sm[compK];
      var cObj = getTreatment(cTk);
      if (isCompositeRootCode(compK)) {
        var _rps = rootCodeParts(compK);
        for (var _rpi = 0; _rpi < _rps.length; _rpi++) {
          tipRows += '<div class="tip-row"><span class="tip-dot" style="background:' + escapeHtml(T_FILL[cTk] || '#888') + '"></span><b>' + rootLabelFor(_rps[_rpi], num) + ':</b> ' + escapeHtml(cObj ? cObj.name : cTk) + tipStatusBadge(sm, compK) + '</div>';
        }
        continue;
      }
      tipRows += '<div class="tip-row"><span class="tip-dot" style="background:' + escapeHtml(T_FILL[cTk] || '#888') + '"></span><b>' + surfLabelFor(compK, num) + ':</b> ' + escapeHtml(cObj ? cObj.name : cTk) + tipStatusBadge(sm, compK) + '</div>';
    }
    var crownKeys = surfacesFor(num);
    for (var ki = 0; ki < crownKeys.length; ki++) {
      var sk = crownKeys[ki];
      var tk = sm[sk];
      if (tk) {
        var tobj = getTreatment(tk);
        var tname = tobj ? tobj.name : tk;
        var tcolor = T_FILL[tk] || '#888';
        var skBadge = tipStatusBadge(sm, sk) + tipRowOptBadge(num, sk, tk, sm);
        tipRows += '<div class="tip-row"><span class="tip-dot" style="background:' + escapeHtml(tcolor) + '"></span><b>' + surfLabelFor(sk, num) + ':</b> ' + escapeHtml(tname) + skBadge + '</div>';
      }
    }
    if (sm[VENEER_SURFACE]) {   /* M287: صفُّ الفينير */
      var _vtT = getTreatment(sm[VENEER_SURFACE]);
      tipRows += '<div class="tip-row"><span class="tip-dot" style="background:' + escapeHtml(T_FILL[sm[VENEER_SURFACE]] || '#888') + '"></span><b>' + SURFACE_LABELS.VENEER + ':</b> ' + escapeHtml(_vtT ? _vtT.name : sm[VENEER_SURFACE]) + tipStatusBadge(sm, VENEER_SURFACE) + tipRowOptBadge(num, VENEER_SURFACE, sm[VENEER_SURFACE], sm) + '</div>';
    }
    // Lingual (L) is recorded only from the occlusal view; surfacesFor() (facial) omits it,
    // so list it explicitly here to keep the facial hover tooltip complete.
    if (sm['L']) {
      var ltobj = getTreatment(sm['L']);
      var ltname = ltobj ? ltobj.name : sm['L'];
      var ltcolor = T_FILL[sm['L']] || '#888';
      tipRows += '<div class="tip-row"><span class="tip-dot" style="background:' + escapeHtml(ltcolor) + '"></span><b>' + surfLabelFor('L', num) + ':</b> ' + escapeHtml(ltname) + tipStatusBadge(sm, 'L') + '</div>';
    }
    for (var rj = 0; rj < anat.roots.length; rj++) {
      var rk = anat.roots[rj].key;
      var rtk = sm[rk];
      if (rtk) {
        var rtobj = getTreatment(rtk);
        var rtname = rtobj ? rtobj.name : rtk;
        var rtcolor = T_FILL[rtk] || '#888';
        var rkBadge = tipStatusBadge(sm, rk) + tipRowOptBadge(num, rk, rtk, sm);
        tipRows += '<div class="tip-row"><span class="tip-dot" style="background:' + escapeHtml(rtcolor) + '"></span><b>' + rootLabelFor(rk, num) + ':</b> ' + escapeHtml(rtname) + rkBadge + '</div>';
      }
    }
  }
  /* v831: صفوفُ الوتد (P…) — صفٌّ لكل جذر باسمه التشريحي كصفوف الجذور أعلاه */
  for (var _tpk in sm) {
    if (_tpk.charAt(0) === '_' || !isPostCode(_tpk) || !sm[_tpk]) continue;
    var _tpT = getTreatment(sm[_tpk]), _tpP = postCodeParts(_tpk);
    for (var _tpi = 0; _tpi < _tpP.length; _tpi++)
      tipRows += '<div class="tip-row"><span class="tip-dot" style="background:' + escapeHtml(T_FILL[sm[_tpk]] || '#888') + '"></span><b>' + rootLabelFor(_tpP[_tpi], num) + ':</b> ' + escapeHtml(_tpT ? _tpT.name : sm[_tpk]) + tipStatusBadge(sm, _tpk) + '</div>';
  }
  // v260: الجلسات (منجزة/مخطّطة) على هذا السن التي لا يحملها صفُّ السطح —
  // المخطّطُ صفٌّ واحد لكلّ سطح (PK) فإعادةُ معالجةٍ منجزة تحت وتدٍ مخطّط على
  // الجذور نفسها كانت تختفي كلياً من التلميح. تُقرأ من سجل الجلسات فقط.
  tipRows += sessionTipRows(num, sm);
  if (window.SyCanals) tipRows += window.SyCanals.tipRow(num);   /* M279: أطوالُ الأقنية */
  if (!hasCrownFull && window.SyBridgeSvc) tipRows += window.SyBridgeSvc.tipRow(num);   /* مراجعة M291: خدماتُ التعويض على فينير/Inlay/Onlay (التاجُ يحملها بسطره) */
  if (!tipRows) tipRows = '<div class="tip-row" style="color:var(--text3)">سليم — اضغط أي منطقة</div>';

  var num_html = toothNumLabel(num);
  var tip_html = '<div class="tooth-tip">' + tipRows + '</div>';

  var html = '<div class="tooth-cell' + (isSupTooth(num) ? ' sup-cell' : '') + '" data-tooth-cell="' + num + '" title="السن ' + toothRef(num) + '">';
  if (isUpper) {
    html += tip_html + svg + num_html;
  } else {
    html += num_html + svg + tip_html;
  }
  html += '</div>';
  return html;
}

/* ── Print chart — reuses the prescriptions print mechanism (#printRoot + body.printing).
   Snapshots the chart EXACTLY as displayed (active dentition, view toggle, status
   filter — the filter is named in the header so paper readers know what they see).
   The live #jawWrap is cloned AS-IS: SVG gradients reference url(#id), so ids must
   NOT be stripped; duplicate ids are harmless (originals come first in the DOM and
   the clone is short-lived). Pure read — zero DB writes, zero re-render. */
function printChart(){
  var jw = document.getElementById('jawWrap');
  var root = document.getElementById('printRoot');
  if (!jw || !root) return;
  var c = (typeof rxClinicInfo === 'function') ? rxClinicInfo() : { clinic_name:'العيادة', clinic_phone:'', license_no:'' };
  var dateStr = SyDT.numDate(new Date());   // v487: المطبوعُ أرقاماً
  var pName = (patient && patient.name) ? patient.name : '';
  var pAge = (patient && patient.dob) ? calcAge(patient.dob) : '';
  var dentLbl = (dentitionMode === 'primary') ? 'لبنية' : (dentitionMode === 'mixed' ? 'مختلطة' : 'دائمة');
  var filtLbl = ({ planned:'المخطّط فقط', completed:'المنجز فقط', hide_existing:'بدون الموجود مسبقاً' })[_chartStatusFilter] || '';
  var legEl = document.getElementById('chartLegend');

  var h = '<div class="chart-print" style="direction:rtl;font-family:Cairo,Tahoma,sans-serif;color:#111;padding:10px 14px;">';
  // الرأس — نفس بنية الروشتات
  h += '<div style="display:flex;justify-content:space-between;align-items:flex-start;border-bottom:3px solid var(--rx-accent, var(--green));padding-bottom:10px;margin-bottom:10px;">';
  h += '<div>' + (typeof rxClinicLogoHtml === 'function' ? rxClinicLogoHtml(c) : '') + '<div style="font-size:22px;font-weight:800;color:#111;">' + escapeHtml(c.clinic_name) + '</div>';
  if (c.license_no) h += '<div style="font-size:12px;color:#666;margin-top:2px;">رقم النقابة: ' + escapeHtml(c.license_no) + '</div>';
  h += '</div><div style="text-align:left;font-size:13px;color:#444;">';
  if (c.clinic_phone) h += '<div>📞 ' + escapeHtml(c.clinic_phone) + '</div>';
  h += (typeof rxClinicAddrHtml === 'function' ? rxClinicAddrHtml(c) : '');
  h += '<div style="margin-top:4px;">' + escapeHtml(dateStr) + '</div></div></div>';
  // شريط المريض
  h += '<div style="background:#f6f6f6;border-radius:10px;padding:9px 14px;margin-bottom:10px;font-size:13px;color:#222;">';
  h += '<strong>المريض:</strong> ' + escapeHtml(pName);
  if (pAge !== '') h += ' &nbsp;•&nbsp; العمر: ' + escapeHtml(String(pAge));
  h += ' &nbsp;•&nbsp; الإطباق: ' + dentLbl;
  if (filtLbl) h += ' &nbsp;•&nbsp; <strong>عرض مفلتر:</strong> ' + filtLbl;
  h += '</div>';
  // Self-contained FLAT clone — two distinct print bugs are handled here:
  // (1) WebKit (iOS Safari) rasterizes SVG gradient fills as BLACK in print
  //     output even when the url(#) refs resolve correctly on screen. Fix:
  //     flatten EVERY gradient to a solid color taken from that gradient's
  //     OWN stops (middle non-transparent stop) — works for dynamic gradients
  //     too (pontic 'pg' / implant shading derive from the live treatment
  //     palette, so no hardcoded map could cover them). Transparent-FADING
  //     decorative overlays — rim/shadow rings (rs/sh), fossa pits (fo), cusp
  //     eminences/cores (cu/cc), sheens/highlights (oh/hi/pk) — become none:
  //     flattened to solid they read as dark caries-like dots / white blobs /
  //     a flat wash on paper. The stroked grooves carry the printed anatomy.
  //     Gradient defs are then REMOVED so no
  //     renderer can ever paint an unresolved server black.
  // (2) Duplicate ids vs the display:none original (clipPaths remain id-based):
  //     prefix every id + url(#)/href(#) so the clone resolves only against
  //     its own visible defs. Both quote styles covered (' and ").
  var tmp = jw.cloneNode(true);
  var _sd = document.getElementById('toothSharedDefs');   // shared tooth gradients live outside jawWrap
  if (_sd) tmp.insertBefore(_sd.cloneNode(true), tmp.firstChild);
  var gradMap = {};
  tmp.querySelectorAll('linearGradient,radialGradient').forEach(function(g){
    var gidv = g.getAttribute('id') || '';
    var pick = null;
    if (!/^(rs|sh|fo|cc|cu|oh|hi|pk)/.test(gidv)) {
      var stops = g.querySelectorAll('stop');
      for (var si = 0; si < stops.length; si++) {
        var sc = stops[si].getAttribute('stop-color') || '';
        var so = stops[si].getAttribute('stop-opacity');
        if (/^rgba\([^)]*,\s*0(?:\.0+)?\s*\)$/.test(sc.replace(/\s+/g,''))) continue;  // alpha-0 stop
        if (so !== null && parseFloat(so) === 0) continue;
        pick = sc;
        if (si >= Math.floor(stops.length / 2)) break;   // settle on a middle-ish tone
      }
    }
    gradMap[gidv] = pick;                                // null → decorative ring/shadow → 'none'
    if (g.parentNode) g.parentNode.removeChild(g);
  });
  var allEls = tmp.querySelectorAll('*');
  for (var ei = 0; ei < allEls.length; ei++) {
    var pel = allEls[ei];
    for (var ai = 0; ai < 2; ai++) {
      var att = ai ? 'stroke' : 'fill';
      var v = pel.getAttribute && pel.getAttribute(att);
      if (!v || v.indexOf('url(#') !== 0) continue;
      var rid = v.slice(5, -1);
      if (rid in gradMap) pel.setAttribute(att, gradMap[rid] || 'none');  // clipPath refs aren't in the map → untouched
    }
  }
  var jwHtml = tmp.outerHTML
    .replace(/id="/g,  'id="prn-')
    .replace(/id='/g,  "id='prn-")
    .replace(/url\(#/g, 'url(#prn-')
    .replace(/href="#/g, 'href="#prn-')
    .replace(/href='#/g, "href='#prn-");
  h += '<div class="cp-jaw">' + jwHtml + '</div>';
  /* ج2-ج: شريطُ الأجهزة المتحركة فوق المخطط لا يُطبع ⇒ الورقةُ تسمّي الجهاز بسطر (الاسم · الفك والأسنان · الحالة) */
  var _dentLine = (window.SyDenture && window.SyDenture.printLine) ? window.SyDenture.printLine() : '';
  if (_dentLine) h += '<div class="cp-dent" style="margin:8px 0 2px;font-size:12.5px;color:#222;text-align:center;"><strong>الأجهزة المتحركة:</strong> ' + _dentLine + '</div>';
  var _edLine = (window.SyDenture && window.SyDenture.edentPrintLine) ? window.SyDenture.edentPrintLine() : '';
  if (_edLine) h += '<div class="cp-edent" style="margin:8px 0 2px;font-size:12.5px;color:#222;text-align:center;"><strong>الدرد:</strong> ' + _edLine + '</div>';
  if (legEl) h += '<div class="chart-legend cp-legend">' + legEl.innerHTML + '</div>';
  h += '</div>';

  root.innerHTML = h;
  document.body.classList.add('printing');
  var cleanup = function(){
    document.body.classList.remove('printing');
    window.removeEventListener('afterprint', cleanup);
  };
  window.addEventListener('afterprint', cleanup);
  window.print();   // sync inside the click gesture — iOS Safari blocks print() fired from setTimeout (transient user-activation is lost → 'blocked from automatically printing'). Content is inline SVG/CSS only; layout flushes before the print snapshot.
  setTimeout(cleanup, 60000);
}

function _sanHexLeg(v, d){ return /^#[0-9A-Fa-f]{3,8}$/.test(String(v || '')) ? v : d; }   /* v831: لونٌ يدخل سمةَ SVG ⇒ هيكس صِرف */
function renderLegend() {
  var leg = document.getElementById('chartLegend');
  if (!leg) return;
  var html = '<div class="leg"><div class="leg-dot" style="background:#e8d5b0;border:1px solid #b8956a;"></div>سليم</div>';
  for (var i=0; i<TREATMENTS.length; i++) {
    var t = TREATMENTS[i];
    if (t.is_active === false) continue;
    html += (t.root_post === 'fiber' || t.root_post === 'screw')   /* v831: الوتدُ بشكله لا بنقطة */
      ? '<div class="leg">' + postIconSvg(t.root_post, _sanHexLeg(t.fill, '#999999'), _sanHexLeg(t.stroke, '#6b6b6b'), 22) + escapeHtml(t.name) + '</div>'
      : '<div class="leg"><div class="leg-dot" style="background:' + escapeHtml(t.fill) + '"></div>' + escapeHtml(t.name) + '</div>'; // Rule #195
  }
  /* v430: الحالاتُ السريرية الموجودة على هذا المخطط وحدها — رمزُها ولونُها بنفس المصدر،
     فلا تتضخّم اللافتة بتسعِ حالاتٍ عند كل مريض. */
  var _legCond = {};
  Object.keys(teethMap || {}).forEach(function(n){
    var sm = teethMap[n]; if (!sm) return;
    Object.keys(sm).forEach(function(k){
      if (k === '__status' || k === '__review' || k === '__unit') return;
      var d = getCondition(sm[k]); if (d) _legCond[d.id] = d;
    });
  });
  var _legCondIds = Object.keys(_legCond);
  if (_legCondIds.length) {
    html += '<div class="leg-sep" style="width:1px;height:14px;background:var(--border);margin:0 6px;"></div>';
    for (var _lc = 0; _lc < _legCondIds.length; _lc++) {
      var _ld = _legCond[_legCondIds[_lc]];
      html += '<div class="leg" title="' + (condIsDx(_ld) ? 'تشخيص — يُربط بعلاجه' : 'حالة سريرية — بلا تكلفة') + '">'
            + (_ld.symbol
                ? '<svg width="16" height="16" viewBox="0 0 26 26" style="vertical-align:middle;margin-left:3px;">' + conditionSymbolSvg(_ld, 13, 13, 22, false) + '</svg>'
                : '<div class="leg-dot" style="background:' + escapeHtml(_ld.fill) + ';"></div>')   /* v578: حالةٌ بلا رمز (جذر متبقٍّ) */
            + escapeHtml(_ld.name) + '</div>';
    }
  }
  // Status legend (small separator)
  html += '<div class="leg-sep" style="width:1px;height:14px;background:var(--border);margin:0 6px;"></div>';
  /* v595: مفتاحُ الحالة بالشكل نفسه المرسوم على الإجراء (اللونُ للمادة؛ هنا لونُ الشارة) */
  function _legSw(st, col){ var p = txPaint(st, col, col, 'lg' + st); return '<svg width="22" height="14" viewBox="0 0 22 14" style="vertical-align:middle;margin-left:4px;">' + txRectSvg(1, 1, 20, 12, p, null, '') + '</svg>'; }
  html += '<div class="leg" title="العلاج المخطط (لم يُنجز بعد) — تهشيرٌ بلون العلاج">' + _legSw('planned', '#ef4444') + 'مخطط</div>';
  html += '<div class="leg" title="موجود مسبقاً من عيادتنا — تعبئةٌ أفتح · من عيادة أخرى — أفتح بإطارٍ متقطّع">' + _legSw('existing_other', '#9ca3af') + 'موجود مسبقاً</div>';
  html += '<div class="leg" title="العلاج المحوّل لطبيب آخر — إطارٌ منقّط">' + _legSw('referred', '#f59e0b') + 'محوّل</div>';
  html += '<div class="leg" title="حالة سريرية للمتابعة فقط — بدون تكلفة"><div class="leg-dot" style="background:#6b7280;border-radius:50%;"></div>مراقبة</div>';
  leg.innerHTML = html;
}

/* ===== OCCLUSAL (top) VIEW — second perspective of the same odontogram (shares teethMap). Lingual (L) only editable here; O/M/D/B synced. ===== */

/* ── OCCLUSAL (top-down) VIEW — SyDent enamel style, shares teethMap with facial ── */
function occSpline(pts){var n=pts.length,d='M'+pts[0][0].toFixed(1)+','+pts[0][1].toFixed(1);for(var i=0;i<n;i++){var p0=pts[(i-1+n)%n],p1=pts[i],p2=pts[(i+1)%n],p3=pts[(i+2)%n];d+=' C'+(p1[0]+(p2[0]-p0[0])/6).toFixed(1)+','+(p1[1]+(p2[1]-p0[1])/6).toFixed(1)+' '+(p2[0]-(p3[0]-p1[0])/6).toFixed(1)+','+(p2[1]-(p3[1]-p1[1])/6).toFixed(1)+' '+p2[0].toFixed(1)+','+p2[1].toFixed(1);}return d+' Z';}
function occMirror(g){g.outline=g.outline.map(function(p){return [p[0],100-p[1]];});g.cusps=g.cusps.map(function(c){return [c[0],100-c[1],c[2]];});g.fossae=g.fossae.map(function(f){return [f[0],100-f[1],f[2]];});g.ridges=g.ridges.map(function(r){return [r[0],100-r[1],r[2],100-r[3]];});g.grooves=g.grooves.replace(/(-?[0-9]+(?:[.][0-9]+)?),(-?[0-9]+(?:[.][0-9]+)?)/g,function(m,a,b){return a+','+(100-parseFloat(b));});return g;}
function occGeom(num){
  var t=toothType(num),p=supMorph(num)%10,quad=normQuad(num),upper=(quad===1||quad===2),primary=isPrimaryTooth(num),gid='o'+num,g,bbox;
  if(t==='incisor'){
    var mand=(quad>=3), central=(p===1), w=mand?(central?32:33):(central?42:35), hw=w/2;
    function X(f){return 50+f*hw;}
    var O=[[X(-0.95),40],[50,33.5],[X(0.95),40],[X(0.86),52],[X(0.34),61.5],[X(-0.34),61.5],[X(-0.86),52]];
    var crestY=40, crestMidY=35, edgeY=40;
    var mam=[X(-0.42),X(0),X(0.42)], cing=[50,57], fossa=[50,48,3.6];
    var mRidge=[X(-0.8),45,X(-0.28),60], dRidge=[X(0.8),45,X(0.28),60];
    function fy(q){return [q[0],100-q[1]];}
    if(!upper){O=O.map(fy);cing=fy(cing);fossa=[fossa[0],100-fossa[1],fossa[2]];mRidge=[mRidge[0],100-mRidge[1],mRidge[2],100-mRidge[3]];dRidge=[dRidge[0],100-dRidge[1],dRidge[2],100-dRidge[3]];crestY=100-crestY;crestMidY=100-crestMidY;edgeY=100-edgeY;}
    var ioutline=occSpline(O), ianat='<g clip-path="url(#cl'+gid+')">';
    ianat+='<ellipse cx="50" cy="'+(crestMidY+(upper?4:-4))+'" rx="'+(hw*0.92)+'" ry="7.5" fill="url(#cu'+gid+')"/>';
    ianat+='<ellipse cx="'+cing[0]+'" cy="'+cing[1]+'" rx="'+(hw*0.55)+'" ry="7" fill="url(#cu'+gid+')"/>';
    ianat+='<circle cx="'+fossa[0]+'" cy="'+fossa[1]+'" r="'+(fossa[2]+4)+'" fill="url(#fo'+gid+')"/>';
    ianat+='<path d="M'+X(-0.86)+','+crestY+' Q50,'+(crestMidY+(upper?-1:1))+' '+X(0.86)+','+crestY+'" fill="none" stroke="rgba(255,255,255,0.5)" stroke-width="2.2" stroke-linecap="round"/>';
    mam.forEach(function(mx){ianat+='<line x1="'+mx+'" y1="'+edgeY+'" x2="'+mx+'" y2="'+(upper?edgeY+7:edgeY-7)+'" stroke="rgba(120,82,40,0.28)" stroke-width="1.1" stroke-linecap="round"/>';});
    [mRidge,dRidge].forEach(function(r){ianat+='<line x1="'+r[0]+'" y1="'+r[1]+'" x2="'+r[2]+'" y2="'+r[3]+'" stroke="rgba(255,255,255,0.24)" stroke-width="2.2" stroke-linecap="round"/>';});
    ianat+='<rect x="0" y="0" width="100" height="100" fill="url(#rs'+gid+')"/></g>';
    var ixs=O.map(function(q){return q[0];}),iys=O.map(function(q){return q[1];});
    return {t:t,upper:upper,outline:ioutline,anat:ianat,bbox:{x0:Math.min.apply(null,ixs),x1:Math.max.apply(null,ixs),y0:Math.min.apply(null,iys),y1:Math.max.apply(null,iys)}};
  }
  if(t==='canine'){
    var mesialLeft=!(quad===1||quad===4);
    var O=[[50,26],[37,31],[30,45],[37,62],[50,71],[63,62],[70,45],[63,31]];
    var cuspTip=[49,42], cing=[50,64];
    var ridges=[[cuspTip[0],cuspTip[1],49,30],[cuspTip[0],cuspTip[1],36,47],[cuspTip[0],cuspTip[1],64,49]];
    var lingR=[cuspTip[0],cuspTip[1],50,61], fossae=[[44,57,2],[56,57,2]];
    function fy(p){return [p[0],100-p[1]];} function fyl(l){return [l[0],100-l[1],l[2],100-l[3]];}
    if(!upper){O=O.map(fy);cuspTip=fy(cuspTip);cing=fy(cing);ridges=ridges.map(fyl);lingR=fyl(lingR);fossae=fossae.map(function(f){return[f[0],100-f[1],f[2]];});}
    if(!mesialLeft){var fx=function(p){return[100-p[0],p[1]];};var fxl=function(l){return[100-l[0],l[1],100-l[2],l[3]];};O=O.map(fx);cuspTip=fx(cuspTip);cing=fx(cing);ridges=ridges.map(fxl);lingR=fxl(lingR);fossae=fossae.map(function(f){return[100-f[0],f[1],f[2]];});}
    var cxs=O.map(function(p){return p[0];}),cys=O.map(function(p){return p[1];});
    var cbb={x0:Math.min.apply(null,cxs),x1:Math.max.apply(null,cxs),y0:Math.min.apply(null,cys),y1:Math.max.apply(null,cys)};
    var coutline=occSpline(O), canat='<g clip-path="url(#cl'+gid+')">';
    canat+='<ellipse cx="'+cuspTip[0]+'" cy="'+cuspTip[1]+'" rx="18" ry="18" fill="url(#cu'+gid+')"/>';
    canat+='<ellipse cx="'+cing[0]+'" cy="'+cing[1]+'" rx="12" ry="9" fill="url(#cu'+gid+')"/>';
    canat+='<ellipse cx="'+cuspTip[0]+'" cy="'+cuspTip[1]+'" rx="5.5" ry="6" fill="url(#cc'+gid+')"/>';
    ridges.forEach(function(r){canat+='<line x1="'+r[0]+'" y1="'+r[1]+'" x2="'+r[2]+'" y2="'+r[3]+'" stroke="rgba(255,255,255,0.42)" stroke-width="2.8" stroke-linecap="round"/>';});
    canat+='<line x1="'+lingR[0]+'" y1="'+lingR[1]+'" x2="'+lingR[2]+'" y2="'+lingR[3]+'" stroke="rgba(255,255,255,0.22)" stroke-width="2.2" stroke-linecap="round"/>';
    fossae.forEach(function(f){canat+='<circle cx="'+f[0]+'" cy="'+f[1]+'" r="'+(f[2]+2.5)+'" fill="url(#fo'+gid+')"/>';});
    canat+='<rect x="0" y="0" width="100" height="100" fill="url(#rs'+gid+')"/></g>';
    return {t:t,upper:upper,outline:coutline,anat:canat,bbox:cbb};
  }
  if(t==='molar'){
    // ── Primary molar occlusal morphology (anatomically distinct from permanent) ──
    // Defined in the same convention as the permanent presets below (lower ones are
    // Y-mirrored by occMirror at the end). Clinical facts modelled:
    //  • maxillary 2nd primary molar (55/65) ≈ permanent maxillary 1st molar (rhomboid,
    //    4 cusps + oblique ridge ML→DB).
    //  • maxillary 1st primary molar (54/64): small, triangular, dominant mesiopalatal cusp.
    //  • mandibular 2nd primary molar (75/85) ≈ permanent mandibular 1st molar (5 cusps).
    //  • mandibular 1st primary molar (74/84): elongated mesio-distally, primitive 4-cusp.
    if(primary && upper && p===5)      g={outline:[[28,26],[72,22],[78,52],[74,74],[30,70],[22,50]],cusps:[[34,34,'MB'],[68,34,'DB'],[35,64,'ML'],[70,62,'DL']],grooves:'M50,46 L36,30 M50,46 L50,24 M50,46 Q44,58 40,70 M62,60 Q70,66 76,66',ridges:[[35,64,68,34]],fossae:[[50,46,4.2],[64,58,3]]};
    else if(primary && upper && p===4) g={outline:[[31,28],[69,28],[73,55],[50,72],[27,55]],cusps:[[38,38,'MB'],[63,38,'DB'],[50,63,'ML']],grooves:'M50,50 L40,35 M50,50 L61,36 M50,50 L50,67',ridges:[],fossae:[[50,50,3.4]]};
    else if(primary && p===5)          g={outline:[[22,34],[50,26],[78,34],[74,70],[28,72]],cusps:[[32,40,'MB'],[54,36,'DB'],[72,46,'D'],[64,66,'DL'],[34,66,'ML']],grooves:'M28,50 L72,50 M44,50 L40,32 M58,50 L62,34 M50,50 L50,72',ridges:[],fossae:[[40,50,3.4],[60,50,3.4],[50,50,2.6]]};
    else if(primary && p===4)          g={outline:[[20,37],[80,37],[77,67],[23,67]],cusps:[[34,45,'MB'],[64,45,'DB'],[63,60,'DL'],[35,60,'ML']],grooves:'M27,52 L73,52 M44,52 L41,39 M60,52 L63,39',ridges:[],fossae:[[45,52,2.8],[62,52,2.8]],cuspRX:11};
    else if(upper&&p===6) g={outline:[[28,26],[72,22],[78,52],[74,74],[30,70],[22,50]],cusps:[[34,34,'MB'],[68,34,'DB'],[35,64,'ML'],[70,62,'DL']],grooves:'M50,46 L36,30 M50,46 L50,24 M50,46 Q44,58 40,70 M62,60 Q70,66 76,66',ridges:[[35,64,68,34]],fossae:[[50,46,4.2],[64,58,3]]};
    else if(upper) g={outline:[[28,26],[72,26],[70,64],[30,68]],cusps:[[35,35,'MB'],[66,35,'DB'],[35,60,'ML'],[64,58,'DL']],grooves:'M50,46 L50,26 M50,46 L30,46 M50,46 L66,52 M50,46 L46,66',ridges:[],fossae:[[50,46,4]]};
    else if(p===6) g={outline:[[22,34],[50,26],[78,34],[74,70],[28,72]],cusps:[[32,40,'MB'],[54,36,'DB'],[72,46,'D'],[64,66,'DL'],[34,66,'ML']],grooves:'M28,50 L72,50 M44,50 L40,32 M58,50 L62,34 M50,50 L50,72',ridges:[],fossae:[[40,50,3.4],[60,50,3.4],[50,50,2.6]]};
    else if(p===7) g={outline:[[26,32],[74,32],[74,72],[26,72]],cusps:[[33,40,'MB'],[67,40,'DB'],[67,64,'DL'],[33,64,'ML']],grooves:'M30,52 L70,52 M50,34 L50,70',ridges:[],fossae:[[50,52,3.2]],cuspRX:12,cuspPull:0}; // lower 2nd molar (37/47) — natural anatomy: 4 equal cusps toward the corners (slightly smaller) + the cruciform "+" groove pattern (central + buccal + lingual), the defining occlusal morphology of mandibular 2nd molars
    else g={outline:[[26,32],[74,32],[74,72],[26,72]],cusps:[[37,44,'MB'],[63,44,'DB'],[63,62,'DL'],[37,62,'ML']],grooves:'M30,52 L70,52 M50,34 L50,70',ridges:[],fossae:[[50,52,3.6]]};
    if(!upper) g=occMirror(g);
  } else if(t==='premolar'){
    g={outline:[[50,24],[64.3,37],[66.5,50],[64.3,63],[50,76],[35.7,63],[33.5,50],[35.7,37]],cusps:[[50,37,'B'],[50,64,'L']],grooves:'M35.7,50 Q50,49 64.3,50',ridges:[],fossae:[[40.1,50,2.6],[59.9,50,2.6]]};
    if(!upper) g=occMirror(g);
  }
  var xs=g.outline.map(function(p){return p[0];}), ys=g.outline.map(function(p){return p[1];});
  bbox={x0:Math.min.apply(null,xs),x1:Math.max.apply(null,xs),y0:Math.min.apply(null,ys),y1:Math.max.apply(null,ys)};
  var outline=occSpline(g.outline), anat='<g clip-path="url(#cl'+gid+')">';
  // cusp eminences + bright cores — built ONCE, kept in the base anatomy (under the
  // surface fills) AND returned separately (G.cusps) so the caller can re-stamp them
  // ON TOP of partial surface fills (Dr.: large central cusps vanish under fills).
  var cuspStamp='';
  if(t==='molar'||t==='premolar'){
    var bcx=(bbox.x0+bbox.x1)/2, bcy=(bbox.y0+bbox.y1)/2;
    anat+='<ellipse cx="'+bcx+'" cy="'+bcy+'" rx="'+((bbox.x1-bbox.x0)*0.36)+'" ry="'+((bbox.y1-bbox.y0)*0.34)+'" fill="url(#bas'+gid+')"/>';
  }
  var cPull=(g.cuspPull!=null?g.cuspPull:0.16); // center-pull (0 = sit at the edge positions, per-tooth override)
  g.cusps.forEach(function(c){var dx=(50-c[0])*cPull,dy=(50-c[1])*cPull,rr=(g.cuspRX!=null?g.cuspRX:((t==='premolar'&&c[2]==='B')?17:15));cuspStamp+='<ellipse cx="'+(c[0]+dx+2.2)+'" cy="'+(c[1]+dy+2.4)+'" rx="'+(rr*0.95)+'" ry="'+((rr-1)*0.95)+'" fill="url(#csh'+gid+')"/>';});
  g.cusps.forEach(function(c){var dx=(50-c[0])*cPull,dy=(50-c[1])*cPull,rr=(g.cuspRX!=null?g.cuspRX:((t==='premolar'&&c[2]==='B')?17:15));cuspStamp+='<ellipse cx="'+(c[0]+dx-0.8)+'" cy="'+(c[1]+dy-1)+'" rx="'+rr+'" ry="'+(rr-1)+'" fill="url(#cu'+gid+')"/>';});
  g.cusps.forEach(function(c){var dx=(50-c[0])*cPull,dy=(50-c[1])*cPull,cr=(g.cuspRX!=null?g.cuspRX*0.42:6);cuspStamp+='<ellipse cx="'+(c[0]+dx)+'" cy="'+(c[1]+dy)+'" rx="'+cr+'" ry="'+(cr-0.5)+'" fill="url(#cc'+gid+')"/>';});
  anat+=cuspStamp;
  var cuspsTop='<g clip-path="url(#cl'+gid+')" pointer-events="none">'+cuspStamp+'</g>';
  // triangular ridges (skipped when the geometry asks for no inter-cusp lines)
  if(!g.noTriRidges) g.cusps.forEach(function(c){anat+='<line x1="'+c[0]+'" y1="'+c[1]+'" x2="'+(c[0]+(50-c[0])*0.46)+'" y2="'+(c[1]+(50-c[1])*0.46)+'" stroke="rgba(255,255,255,0.18)" stroke-width="2.6" stroke-linecap="round"/>';});
  // marginal ridges (mesial/distal) for posterior teeth
  if(t==='molar'||t==='premolar'){
    anat+='<path d="M'+(bbox.x0+5)+','+(bbox.y0+9)+' Q'+(bbox.x0+2)+','+((bbox.y0+bbox.y1)/2)+' '+(bbox.x0+5)+','+(bbox.y1-9)+'" fill="none" stroke="rgba(255,255,255,0.2)" stroke-width="2.6" stroke-linecap="round"/>';
    anat+='<path d="M'+(bbox.x1-5)+','+(bbox.y0+9)+' Q'+(bbox.x1-2)+','+((bbox.y0+bbox.y1)/2)+' '+(bbox.x1-5)+','+(bbox.y1-9)+'" fill="none" stroke="rgba(255,255,255,0.2)" stroke-width="2.6" stroke-linecap="round"/>';
  }
  g.ridges.forEach(function(r){anat+='<line x1="'+r[0]+'" y1="'+r[1]+'" x2="'+r[2]+'" y2="'+r[3]+'" stroke="rgba(255,255,255,0.2)" stroke-width="3" stroke-linecap="round"/>';});
  g.fossae.forEach(function(f){anat+='<circle cx="'+f[0]+'" cy="'+f[1]+'" r="'+(f[2]+3.5)+'" fill="url(#fo'+gid+')"/>';});
  // grooves: soft under-shadow + crisp line (lightened — were too dark per Dr.)
  if(g.grooves){
    anat+='<path d="'+g.grooves+'" fill="none" stroke="rgba(112,78,40,0.18)" stroke-width="2.6" stroke-linecap="round"/>';
    anat+='<path d="'+g.grooves+'" fill="none" stroke="rgba(120,84,44,0.42)" stroke-width="1.1" stroke-linecap="round"/>';
    anat+='<path d="'+g.grooves+'" fill="none" stroke="rgba(255,255,255,0.22)" stroke-width="0.7" stroke-linecap="round" transform="translate(-0.7,-0.7)"/>';
  }
  // inner rim shadow for depth
  anat+='<rect x="0" y="0" width="100" height="100" fill="url(#rs'+gid+')"/></g>';
  return {t:t,upper:upper,outline:outline,anat:anat,cusps:cuspsTop,bbox:bbox};
}
/* Occlusal (top) view — anatomical (cusp eminences + real groove pattern + fossae).
   ALL surfaces are registrable here, exactly like the facial view: hover paints the
   green per-surface box (CSS .crown-surface:hover) and a click opens the modal for
   that surface. Posterior = O(center)/B/L/M/D; anterior = I(center)/L/M/D — the
   incisal (I) takes the buccal position and there is NO buccal (B) band on an
   anterior tooth. V (cervical/لثوي) is never shown/registrable here — it is not
   visible from a top-down view. */
function buildOcclusalTooth(num, sm, isUpper){
  sm=sm||{};
  var G=occGeom(num), t=G.t, up=G.upper, gid='o'+num, outline=G.outline, b=G.bbox;
  var quad=normQuad(num), mesialOnRight=(quad===1||quad===4);
  var whole=sm.WHOLE, crownFull=sm.CROWN_FULL||null;
  var _oxSt=(isExtractionKey(whole)&&sm.__status)?sm.__status.WHOLE:null;   /* v429 */
  var occPlannedX=!!(_oxSt&&extractionStatusIsOpen(_oxSt));
  var isExtract=isExtractionKey(whole)&&!occPlannedX, isImplant=isImplantKey(whole);
  // Classify the WHOLE entry exactly like the facial view: a legacy WHOLE record
  // may actually be a crown_full or bridge abutment. crown_full → transparent wash;
  // genuine whole (e.g. x-ray) → colored outline. Keeps both views consistent.
  var occWTreat=whole?getTreatment(whole):null;
  var occWTP=occWTreat?(occWTreat.target_part||'whole'):null;
  var occIsBridge=isBridgeKey(whole);
  var occCrownFullKey=occIsBridge?whole:(crownFull||((occWTP==='crown_full')?whole:null));   /* M145-f: مِثبَت الجسر يفوز — مرآة المنظر الوجهي */
  var occHasCrownFull=!!occCrownFullKey;
  var occCrownFullColor=occHasCrownFull?(T_FILL[occCrownFullKey]||'#fb923c'):null;
  var occHasWhole=!!whole && !isExtract && !isImplant && !occIsBridge && occWTP!=='crown_full' && !((getTreatment(whole)||{}).pulpotomy === true);   /* v837: بتر اللب لا يُرى إطباقياً (كالمعالجة اللبية) */
  var occWholeColor=occHasWhole?(T_FILL[whole]||'#f5e6c8'):null;
  // Any PARTIAL surface treatment present (occlusal/buccal/lingual/mesial/distal/incisal)?
  // Used to decide whether to re-stamp the cusps on top so they stay visible.
  var occHasSurfaceFill=!!(effectiveSurfaceTreatment(sm,'O')||effectiveSurfaceTreatment(sm,'B')||effectiveSurfaceTreatment(sm,'L')||effectiveSurfaceTreatment(sm,'M')||effectiveSurfaceTreatment(sm,'D')||effectiveSurfaceTreatment(sm,'I'));
  var defs='<defs>'
    +'<radialGradient id="en'+gid+'" cx="46%" cy="40%" r="68%"><stop offset="0%" stop-color="#fcf7e9"/><stop offset="48%" stop-color="#f4ead3"/><stop offset="82%" stop-color="#e7d8b6"/><stop offset="100%" stop-color="#cfb98a"/></radialGradient>'
    +'<radialGradient id="bas'+gid+'" cx="50%" cy="50%" r="50%"><stop offset="0%" stop-color="rgba(120,84,44,0.22)"/><stop offset="60%" stop-color="rgba(120,84,44,0.08)"/><stop offset="100%" stop-color="rgba(120,84,44,0)"/></radialGradient>'
    +'<radialGradient id="csh'+gid+'" cx="50%" cy="50%" r="50%"><stop offset="0%" stop-color="rgba(110,72,32,0.26)"/><stop offset="70%" stop-color="rgba(110,72,32,0.08)"/><stop offset="100%" stop-color="rgba(110,72,32,0)"/></radialGradient>'
    +'<radialGradient id="cu'+gid+'" cx="50%" cy="50%" r="50%"><stop offset="0%" stop-color="rgba(255,253,245,0.4)"/><stop offset="60%" stop-color="rgba(247,238,214,0.2)"/><stop offset="100%" stop-color="rgba(247,238,214,0)"/></radialGradient>'
    +'<radialGradient id="fo'+gid+'" cx="50%" cy="50%" r="50%"><stop offset="0%" stop-color="rgba(120,82,40,0.6)"/><stop offset="100%" stop-color="rgba(120,82,40,0)"/></radialGradient>'
    +'<radialGradient id="cc'+gid+'" cx="50%" cy="50%" r="50%"><stop offset="0%" stop-color="rgba(255,255,255,0.9)"/><stop offset="100%" stop-color="rgba(255,255,255,0)"/></radialGradient>'
    +'<radialGradient id="rs'+gid+'" cx="50%" cy="50%" r="50%"><stop offset="70%" stop-color="rgba(120,85,45,0)"/><stop offset="100%" stop-color="rgba(120,85,45,0.32)"/></radialGradient>'
    +'<clipPath id="cl'+gid+'"><path d="'+outline+'"/></clipPath></defs>';
  var occSz=cellWidth(num);
  var svg='<svg class="tooth-shape" viewBox="16.67 16.67 66.67 66.67" width="'+occSz+'" height="'+occSz+'" xmlns="http://www.w3.org/2000/svg" preserveAspectRatio="xMidYMid meet">'+defs;
  if(isExtract){
    // Pontic occlusal (adjacent to Fix #1): a bridged extraction shows the
    // occlusal silhouette FILLED in the bridge colour, matching the facial
    // pontic — instead of the empty dashed extraction placeholder.
    if (typeof chartPonticSet !== 'undefined' && chartPonticSet[num]) {
      var rawP = teethMap[String(num)] || {};
      var pKey = isBridgeKey(rawP.PONTIC) ? rawP.PONTIC : (isBridgeKey(rawP.WHOLE) ? rawP.WHOLE : 'bridge');
      var pFill = (T_FILL && T_FILL[pKey]) || '#dc2626';
      var pStroke = (T_STROKE && T_STROKE[pKey]) || '#991b1b';
      var _pSt = txPonticStatus(rawP);   /* v601 */
      if (_pSt === 'completed') svg += '<path d="'+outline+'" fill="'+pFill+'" fill-opacity="0.92" stroke="'+pStroke+'" stroke-width="1.6" stroke-linejoin="round"/></svg>';
      else { var _opa = txPathAttrs(_pSt, pFill, pStroke, 'ppo'+gid, 0.92); svg += _opa.defs + '<path d="'+outline+'" '+_opa.attrs+' stroke-linejoin="round"/></svg>'; }
      return svg;
    }
    // موقع القلع (M63): tint the occlusal silhouette in the treatment colour under the dashes
    if(typeof toothHasSocket==='function' && toothHasSocket(num)){ svg+='<path d="'+outline+'" fill="'+(socketColorFor(num)||'#f97316')+'" fill-opacity="0.32" stroke="none"/>'; }
    svg+='<path d="'+outline+'" fill="none" stroke="#9aa3b0" stroke-width="2" stroke-dasharray="4 3"/></svg>'; return svg;
  }
  /* v437 (إصلاح): الفرعانِ التاليانِ كانا بعد رسم المينا فلا يُلغيانه —
     مكانُهما الصحيح **قبل أول خطٍّ يُرسم**، مباشرةً بعد مخرج السن المقلوع. */
  /* «جذر متبقٍّ»: لا سطحَ إطباقياً أصلاً ⇒ ظلٌّ منقّطٌ بلون الحالة بدل المينا (بلا رمز — v437). */
  if (sm[COND_SURFACE] && getCondition(sm[COND_SURFACE]) && getCondition(sm[COND_SURFACE]).cond_draw === 'no-crown') {
    var _rcD = getCondition(sm[COND_SURFACE]);
    svg += '<path d="' + outline + '" fill="' + _rcD.fill + '" fill-opacity="0.16" stroke="' + _rcD.stroke + '" stroke-width="1.8" stroke-dasharray="4 3" stroke-linejoin="round"/></svg>';
    return svg;
  }
  /* «انطمار»: سنٌّ لم يبزغ ⇒ ظلٌّ أصغر حول المركز. المجموعةُ تُفتح هنا — بعد كلِّ
     المخارج المبكرة (قلع · وهمي · جذر متبقٍّ) — وتُغلق قبل وسم الإغلاق حصراً. */
  var _occImp = condDrawFlag(sm, 'impacted');
  if (_occImp) svg += '<g class="occ-impacted" transform="translate(50,50) scale(' + COND_IMPACT_OCC_SCALE + ') translate(-50,-50)">';
  /* C3: «غير بازغ» — لا سطحَ إطباقياً ظاهراً بعد ⇒ الجسمُ باهتٌ بالمجموعة نفسها موضعاً وإغلاقاً */
  var _occUn = !_occImp && condDrawFlag(sm, 'unerupted');
  if (_occUn) svg += '<g class="occ-unerupted" opacity="' + COND_UNERUPTED_OPACITY + '">';
  /* M282: زرعةٌ بلا تاج — جسمُ السن من الأعلى باهتٌ (لا تاجَ يُرى) ودائرةُ الزرعة فوقه كما هي؛ المجموعةُ تُغلق قبل الدائرة */
  var _oicv = isImplant ? implantCrownView(num, (sm.__status && sm.__status.WHOLE) || 'completed') : null;
  var _occNoCrown = !!(_oicv && !_oicv.old && !_oicv.crown);
  if (_occNoCrown) svg += '<g class="occ-nocrown" opacity="0.3">';
  svg+='<path d="'+outline+'" fill="url(#en'+gid+')" stroke="#b08d5b" stroke-width="1.1"/>';
  // surface tints — clipped to the real outline, with directional OVERSHOOT so a
  // colored surface fills its full (curved) area instead of a floating rectangle
  // (Dr. note: M/D were showing as small rectangles). Draw order: middle bands
  // (O,B,L) first, then the M/D side strips LAST so they cleanly overlay the
  // lateral bleed from the middle bands — same unified logic as the facial view.
  var ant=isAnterior(num);
  var cap=(b.x1-b.x0)*0.20, third=(b.y1-b.y0)/3, midX=b.x0+cap, midW=(b.x1-b.x0)-2*cap;
  var bY=up?b.y0:(b.y1-third), lY=up?(b.y1-third):b.y0, oY=b.y0+third;
  // (Anterior incisal/lingual geometry is defined just below — full-width raised
  //  incisal edge + lingual fill — see the comment there.)
  // Anterior surfaces (Dr. request): the Incisal (I) band hugs the incisal EDGE,
  // RAISED toward it and spanning the FULL mesio-distal width — so an incisal
  // edge/corner filling reads across the whole edge. The M/D side strips (drawn
  // last) reclaim the true mesial/distal corners for proximal fillings. The
  // Lingual (L) then fills the REST toward the cingulum, covering the gap left by
  // raising I. iEdgeY/iHv = raised incisal band; lFillY/lHv = the remaining cingulum side.
  var bbH=(b.y1-b.y0);
  var iHv=bbH*0.45, lHv=bbH-iHv;
  var iEdgeY=up?b.y0:(b.y1-iHv);
  var lFillY=up?(b.y0+iHv):b.y0;
  var antX=b.x0, antW=(b.x1-b.x0);
  var leftKey=mesialOnRight?'D':'M', rightKey=mesialOnRight?'M':'D';
  var OS=16; // overshoot (occlusal units) — trimmed back to the crown by the clip-path
  var _regMode='';   /* M289: 'u' = طبقةُ إطار المخبر تحت التعبئات */
  function reg(key,rx,ry,rw,rh){var tk=effectiveSurfaceTreatment(sm,key),fill='#000',op=0;if(tk&&isConditionKey(tk))tk=null;/* v434 */if(tk&&T_FILL[tk]){fill=T_FILL[tk];op=SURFACE_FILL_OPACITY;}if(op===0)return '';
    if(!ant&&(key==='B'||key==='L')&&isOnlayKey(tk)){rx=b.x0-OS;rw=(b.x1-b.x0)+2*OS;}   /* M289: Onlay — الحدبةُ بعرض السن */
    var _st=txStatusOf(sm,key),_lab=isLabSurfaceKey(tk);
    if(_regMode==='u'){ if(!_lab||_st==='planned') return ''; return '<rect class="tx-lab-frame" x="'+rx+'" y="'+ry+'" width="'+rw+'" height="'+rh+'" rx="2" ry="2" fill="#f4ead3" stroke="'+(T_STROKE[tk]||fill)+'" stroke-width="3.4" clip-path="url(#cl'+gid+')" pointer-events="none"></rect>'; }
    var _p=txPaint(_st,fill,T_STROKE[tk]||fill,'po'+gid+key); if(_lab&&_st==='completed')_p.fo=1;   /* M289: المخبريُّ المنجز صلب */
    return txRectSvg(rx,ry,rw,rh,_p,'cl'+gid,'');}   /* v595 */
  // Anatomy (cusps / grooves / ridges / fossae) is drawn BEFORE the surface
  // tints so a colored surface (e.g. an occlusal filling) sits ON TOP of the
  // anatomy at full SURFACE_FILL_OPACITY — otherwise the pale cusp highlights
  // painted over it washed the filling out and made it look faint (Dr. note).
  svg+=G.anat;
  // Surface tints are ALWAYS drawn; the full-coverage layers (crown_full wash /
  // whole-tooth outline) are applied AFTER (below), so any treatment beneath a
  // crown/whole stays visible — matches the facial view.
  /* M289: الأشرطةُ مرتين بالهندسة نفسها — أولاً إطارُ المخبر (_regMode='u') ثم التعبئاتُ فوقه */
  var bTop=(bY<oY), lTop=(lY<oY); // which vertical end each band sits at
  function bands(){
    if(ant){
      // ── ANTERIOR (incisor / canine) ──
      // Incisal (I) takes the buccal+central position (Dr.: "القاطع مكان الدهليزي")
      // and spans the 2/3 nearest the incisal edge. There is NO buccal (B) band on
      // the top-down view of an anterior tooth. L keeps its EXACT original third
      // (Dr.: lingual position is excellent, don't change it). M/D drawn last.
      svg+=reg('I', antX-OS, up?iEdgeY-OS:iEdgeY, antW+2*OS, iHv+OS);
      // Lingual (L): CONFINED to the central column (midX/midW) with vertical
      // overshoot only — never spreads laterally into the M/D crown edges, which
      // are reserved for proximal treatments (Dr. red boundary — same rule as O).
      svg+=reg('L', midX, up?lFillY:lFillY-OS, midW, lHv+OS);
    } else {
      // ── POSTERIOR (premolar / molar) ──
      // O (central occlusal surface): BOUNDED to the central column — no lateral
      // overshoot. It is hemmed in by M/D (sides) and B/L (top/bottom), so it stays
      // a central patch and must NOT spread to the crown edges (Dr. red boundary).
      svg+=reg('O', midX, oY, midW, third);
      // B (buccal): no lateral overshoot — confined to the central column so it
      // never covers the M/D crown edges (reserved for proximal treatments —
      // Dr. red boundary, same rule as O and L). Vertical overshoot kept toward
      // its own buccal edge. Applies to molars AND premolars (this posterior path).
      svg+=reg('B', midX, bTop?bY-OS:bY,     midW, third+OS);
      // Lingual (L): no lateral overshoot — confined to the central column so it
      // never covers the M/D crown edges (reserved for proximal treatments).
      svg+=reg('L', midX, lTop?lY-OS:lY,     midW, third+OS);
    }
    // side strips LAST: outward lateral + vertical to hug the rounded M/D lobes
    svg+=reg(leftKey,  b.x0-OS,  b.y0-OS, cap+OS, (b.y1-b.y0)+2*OS);
    svg+=reg(rightKey, b.x1-cap, b.y0-OS, cap+OS, (b.y1-b.y0)+2*OS);
  }
  _regMode='u'; bands(); _regMode='';
  {
    bands();
    /* M287: الفينير إطباقياً — شريطٌ عند الحافة الدهليزية بعرض السن كاملاً (أعلى العلوي · أسفل السفلي) */
    if(sm[VENEER_SURFACE]&&T_FILL[sm[VENEER_SURFACE]]&&!occHasCrownFull){ var _vK=sm[VENEER_SURFACE], _vh=bbH*(ant?0.30:0.22);
      svg+=txRectSvg(b.x0-OS, bTop?b.y0-OS:b.y1-_vh, (b.x1-b.x0)+2*OS, _vh+OS, txPaint(txStatusOf(sm,VENEER_SURFACE),T_FILL[_vK],T_STROKE[_vK]||T_FILL[_vK],'pov'+gid),'cl'+gid,'class="tx-veneer"'); }
  }
  svg+='<path d="'+outline+'" fill="none" stroke="rgba(255,255,255,0.28)" stroke-width="1.3" clip-path="url(#cl'+gid+')" pointer-events="none"/>';
  // Re-stamp the cusps ON TOP of partial surface fills so the large central cusps
  // stay visible (Dr.: cusps vanish when an all-surface treatment is applied).
  // Posteriors only (G.cusps); skipped under a full-coverage crown_full/whole
  // (a full crown has no exposed cusp anatomy — Dr.: that case needs no fix).
  if(G.cusps && occHasSurfaceFill && !occHasCrownFull && !occHasWhole){ svg+=G.cusps; }
  // ── Full-coverage layers (drawn last so surface treatments beneath stay visible) ──
  // crown_full: semi-transparent wash (bridge abutment near-solid); whole: colored ring.
  if(occHasCrownFull){ var occCfOp=occIsBridge?0.92:0.38; var _ocfa=txPathAttrs(txStatusOf(sm, sm.CROWN_FULL&&!occIsBridge?'CROWN_FULL':'WHOLE'), occCrownFullColor, occCrownFullColor, 'pwo'+gid, occCfOp); svg+=_ocfa.defs+'<path d="'+outline+'" '+_ocfa.attrs+' pointer-events="none"/>'; }   /* v595 */
  if(occHasWhole){ svg+='<path d="'+outline+'" fill="none" stroke="'+occWholeColor+'" stroke-width="2.6" stroke-linejoin="round"'+txRingDash(txStatusOf(sm,'WHOLE'))+' pointer-events="none"/>'; }
  /* v437: **لا رموزَ حالاتٍ بالمنظر الإطباقي** (طلب المالك: تكرارٌ بلا فائدة — المنظرُ
     الوجهي يحملها بموضعها التشريحي الصحيح). يبقى بالإطباقي أثرُ الحالة على **التشريح**
     وحدَه (تصغيرُ المنطمر · ظلُّ الجذر المتبقّي المنقّط) وصفوفُ التلميح كما هي. */
  /* v576: استثناءٌ مُعلَن من v437 بطلب المالك — ما يُرى من الأعلى يُرسم من الأعلى: الحالاتُ
     ذاتُ الراية cond_occ (الكسرُ على سطح تاج · التماسُ المفتوح) بمكان سطحها بالضبط؛
     كسرُ الجذر وحالاتُ الذروة واللثة تبقى وجهيةً فقط (غيرُ مرئيةٍ من الأعلى). */
  {
    /* v581: مستطيلاتُ الحالات الإطباقية **الدلالية** لا مستطيلاتُ النقر — بالأمامي حزامُ القاطع/الحنكي
       يُضيَّق بعرض الشريطين الإنسي/الوحشي حتى لا يبدو نخرُ الحنكي نخراً على الإنسي والوحشي أيضاً (بلاغ المالك، السن 13). */
    var _oR = ant ? { I:[antX+cap,iEdgeY,antW-2*cap,iHv], L:[antX+cap,lFillY,antW-2*cap,lHv] }
                  : { O:[midX,oY,midW,third], B:[midX,bY,midW,third], L:[midX,lY,midW,third] };
    _oR[leftKey]=[b.x0,b.y0,cap,(b.y1-b.y0)]; _oR[rightKey]=[b.x1-cap,b.y0,cap,(b.y1-b.y0)];
    var _oRects=[]; for (var _rk2 in _oR) _oRects.push({ key:_rk2, x:_oR[_rk2][0], y:_oR[_rk2][1], w:_oR[_rk2][2], h:_oR[_rk2][3] });
    /* v594 (قرار المالك 10 ت١ بعد مراجعة Open Dental · Dentrix · Eaglesoft · Dentally · Curve): المنظرُ الإطباقي بالبرامج خريطةُ سطوح
       (مخطّطُ المربّعات الخمسة) لا إسقاطٌ تشريحيّ — فحزامُ B الخلفي جزءٌ منه، وحالةُ الدهليزي تُرسم عليه كما تُرسم الحشوةُ الدهليزية (حُمل v586).
       الأماميُّ بلا حزام B من الأعلى أصلاً (v581 · كالحشوات) فيبقى وجهياً. */
    var _oRectsCond=_oRects;
    var _oView=dxCondView(num, sm);   /* v605: + تشخيصاتٌ معلّقة تحت علاجٍ مخطّط */
    for (var _ok in _oView) {
      var _od=getCondition(_oView[_ok]); if(!_od||!_od.cond_occ||_od.symbol==='gap') continue;
      /* v581: الدهليزيُّ بالأمامي لا يُرى من الأعلى (المنظرُ القاطعي يُظهر الحافّةَ والحنكي فقط) — لا يُرسم؛
         والمفتاحُ المركّب (MOD · BL) يُحلّ إلى مستطيلات حروفه؛ وسهمُ الانزياح نحو الدهليزي يبقى (اتجاهٌ لا سطح). */
      /* v586 كان يستثني حزام B بكل الأسنان؛ v594 أعاده للخلفي (توحيدٌ مع طبقة الحشوات وخريطة السطوح عند المنافسين). */
      if(_od.symbol==='arrow'){ var _oa=_oR[_ok]||((ant&&_ok==='B')?_oR.I:null); if(_oa) svg+=condDriftSvg(_od,50,50,_oa[0]+_oa[2]/2,_oa[1]+_oa[3]/2,26,false); continue; }   /* v578: الجهةُ = الاتجاه */
      var _orcs = condRectsFor(_oRectsCond, _ok), _orc = _orcs.length === 1 ? [_orcs[0].x,_orcs[0].y,_orcs[0].w,_orcs[0].h] : null;
      if(_od.symbol==='solid'||_od.symbol==='dotted'){ for(var _oj=0;_oj<_orcs.length;_oj++){ var _r3=_orcs[_oj];
          /* v587 (بلاغ المالك بصورة 38، بعد مراجعة Dentrix ومعيار Class II): الإنسيُّ/الوحشيُّ من الأعلى صندوقٌ عند الحافّة الحفافية
             بالثلث الأوسط دهليزياً-لسانياً (أعرض قليلاً من القناة الإطباقية) لا شريطٌ بطول السن — فيبدو MOD كتحضيرٍ حقيقي لا حرفَ H. */
          if(_r3.key===leftKey||_r3.key===rightKey){ var _bh=(b.y1-b.y0), _cy=ant?(b.y0+_bh/2):(oY+third/2), _hh=ant?_bh*0.5:third*1.35;
            var _bx=(_r3.key===leftKey)?_r3.x:_r3.x-1.5; svg+=condSurfaceFillSvg(_od,_bx,_cy-_hh/2,_r3.w+1.5,_hh,'cl'+gid,2.5); }
          else svg+=condSurfaceFillSvg(_od,_r3.x,_r3.y,_r3.w,_r3.h,'cl'+gid); } continue; }   /* v578/581/587 */
      if(_orcs.length>1){ var _x0=Infinity,_y0=Infinity,_x1=-Infinity,_y1=-Infinity; for(var _om=0;_om<_orcs.length;_om++){ var _z=_orcs[_om]; _x0=Math.min(_x0,_z.x); _y0=Math.min(_y0,_z.y); _x1=Math.max(_x1,_z.x+_z.w); _y1=Math.max(_y1,_z.y+_z.h); }
        svg+=conditionSymbolSvg(_od,(_x0+_x1)/2,(_y0+_y1)/2,Math.min(_x1-_x0,_y1-_y0)*0.7+4,false); continue; }
      if(_orc) svg+=conditionSymbolSvg(_od,_orc[0]+_orc[2]/2,_orc[1]+_orc[3]/2,Math.min(_orc[2],_orc[3])*0.9+4,false);
      else if(_ok===COND_SURFACE) svg+=conditionSymbolSvg(_od,50,50,24,false);
    }
    var _octS=condContactSides(num, sm);
    if(_octS[leftKey])  svg+=condContactLineSvg(b.x0+2, b.y0, b.y1, 'cl'+gid);
    if(_octS[rightKey]) svg+=condContactLineSvg(b.x1-2, b.y0, b.y1, 'cl'+gid);
  }
  if(occPlannedX){ var _oxC=plannedExtractionMarkColor(_oxSt); svg+='<path class="planned-x" d="M '+(b.x0-1)+' '+(b.y0-1)+' L '+(b.x1+1)+' '+(b.y1+1)+' M '+(b.x1+1)+' '+(b.y0-1)+' L '+(b.x0-1)+' '+(b.y1+1)+'" fill="none" stroke="'+_oxC+'" stroke-width="3.2" stroke-linecap="round" stroke-opacity="0.92" pointer-events="none"/>'; }   /* v429 */
  if (_occNoCrown) svg += '</g>';
  if(isImplant){ var _ioF='#0ea5e9', _ioS='#0369a1', _ioSt=(sm.__status&&sm.__status.WHOLE)||'completed';   /* v601: حالةُ الزرعة بالشكل */
    /* M282: تاجُ الزرعة من الأعلى — غسلةٌ بلون علاج التاج (مخطّط ⇒ مهشَّرة) تحت دائرة الزرعة */
    if (_oicv && !_oicv.old && _oicv.crown) { var _ocC = (T_FILL && T_FILL[_oicv.crown.key]) || _ioF, _ocS = (T_STROKE && T_STROKE[_oicv.crown.key]) || _ioS;
      var _oca = txPathAttrs(_oicv.crown.st, _ocC, _ocS, 'pco' + gid, 0.5); svg += _oca.defs + '<path class="occ-implant-crown' + (_oicv.crown.bridge ? ' occ-implant-retainer' : '') + '" data-crown="' + _oicv.crown.st + '" d="' + outline + '" ' + _oca.attrs + ' pointer-events="none"/>'; }
    if(_ioSt==='completed') svg+='<circle cx="50" cy="50" r="13" fill="'+_ioF+'" fill-opacity="0.85" stroke="'+_ioS+'" stroke-width="1" pointer-events="none"/>';
    else { var _ioa=txPathAttrs(_ioSt,_ioF,_ioS,'pio'+gid,0.85); svg+=_ioa.defs+'<circle cx="50" cy="50" r="13" '+_ioa.attrs+' pointer-events="none"/>'; } }
  else {
    // Per-surface transparent hit-zones at LOGICAL geometry (no overshoot) so they
    // tile the crown without overlap → accurate hit-testing. Each is a .crown-surface
    // with data-tooth/data-surface, so attachSurfaceClicks() wires it to the modal and
    // the .crown-surface:hover CSS paints the green box — identical to the facial view.
    // Drawn LAST (on top) so they receive the click over the fills/anatomy underneath.
    // V (cervical) is intentionally omitted (not visible from the top-down view).
    var hit=function(key,rx,ry,rw,rh){
      return '<rect class="crown-surface" data-tooth="'+num+'" data-surface="'+key+'" '
           + 'x="'+rx+'" y="'+ry+'" width="'+rw+'" height="'+rh+'" rx="2" ry="2" '
           + 'fill="#000" fill-opacity="0" clip-path="url(#cl'+gid+')"><title>'+surfLabelFor(key, num)+'</title></rect>';
    };
    if(ant){
      svg+=hit('I', antX, iEdgeY, antW, iHv);
      svg+=hit('L', antX, lFillY, antW, lHv);
    } else {
      svg+=hit('O', midX, oY, midW, third);
      svg+=hit('B', midX, bY, midW, third);
      svg+=hit('L', midX, lY, midW, third);
    }
    svg+=hit(leftKey,  b.x0,     b.y0, cap, (b.y1-b.y0));
    svg+=hit(rightKey, b.x1-cap, b.y0, cap, (b.y1-b.y0));
  }
  if (_occImp) svg+='</g>';   /* v436 */
  if (_occUn) {
    svg+='</g>';   /* C3 */
    var _ouD = getCondition('cond-unerupted');
    svg+='<path class="unerupted-outline" d="'+outline+'" fill="none" stroke="'+_ouD.stroke+'" stroke-width="1.4" stroke-dasharray="4 3" stroke-linejoin="round" pointer-events="none"/>';
  }
  svg+=orthoOccPlate(num, isUpper, b, up);   /* ج1 (M308) */
  svg+=orthoOccLingual(num, isUpper, up);   /* ج2 */
  svg+='</svg>';
  return svg;
}

/* Tooltip rows for the OCCLUSAL view — lists every treatment visible from the
   top-down view: the full-coverage layer (التاج كامل / السن كاملاً / دعامة جسر)
   plus each registrable surface (anterior: I/L/M/D, posterior: O/B/L/M/D). V
   (cervical) and the roots are NOT shown — they aren't visible from above.
   Mirrors the facial tooltip content so both views agree (Rule #93). */
function occTipRows(num, sm){
  sm = sm || {};
  function badge(sk){
    var st = sm.__status ? sm.__status[sk] : null;
    if(!st || st==='completed') return sm[sk] ? dxTipText(num, sk, 'completed') : '';   /* v605 */
    var lbl=STATUS_LABELS[st]||st, col=STATUS_COLORS[st]||'#888';
    return ' <span style="display:inline-block;padding:0 5px;border-radius:6px;background:'+col+'33;color:'+col+';font-size:10px;font-weight:700;margin-right:4px;">'+lbl+'</span>' + dxTipText(num, sk, st);
  }
  function row(color,label,name,b){ return '<div class="tip-row"><span class="tip-dot" style="background:'+escapeHtml(color)+'"></span><b>'+label+':</b> '+escapeHtml(name)+b+'</div>'; } // Rule #195: name/fill are clinic-entered data
  var rows='', whole=sm.WHOLE, cf=sm.CROWN_FULL;
  var wt=whole?getTreatment(whole):null, wtp=wt?(wt.target_part||'whole'):null, isBr=isBridgeKey(whole);
  var cfKey=isBr?whole:(cf||((wtp==='crown_full')?whole:null));   /* M145-f */
  if(cfKey){ var cft=getTreatment(cfKey); var _ocSf=(isBr||!cf)?'WHOLE':'CROWN_FULL'; rows+=row(T_FILL[cfKey]||'#fb923c', isBr?'دعامة جسر':'التاج كامل', cft?cft.name:cfKey, badge(_ocSf)+(isBr?tipUnitOptBadge(num,cfKey,sm.__status&&sm.__status.WHOLE):tipRowOptBadge(num,_ocSf,cfKey,sm))); }
  if(isExtractionKey(whole)){ var _oet=getTreatment(whole); rows=row(T_FILL[whole]||'#888','السن كاملاً', _oet?_oet.name:whole, badge('WHOLE')+tipRowOptBadge(num,'WHOLE',whole,sm))+rows; }   /* M145-g */
  if(isBr && cf){ var _oxt=getTreatment(cf); rows+=row(T_FILL[cf]||'#888','التاج كامل', _oxt?_oxt.name:cf, badge('CROWN_FULL')+tipRowOptBadge(num,'CROWN_FULL',cf,sm)); }
  if(whole && !isExtractionKey(whole) && !isImplantKey(whole) && !isBr && wtp!=='crown_full'){ var wtt=getTreatment(whole); rows+=row(T_FILL[whole]||'#f5e6c8','السن كاملاً', wtt?wtt.name:whole, badge('WHOLE')); }
  if(sm[COND_SURFACE] && getCondition(sm[COND_SURFACE])){ var _ocd=getCondition(sm[COND_SURFACE]); rows+=row(_ocd.fill,(condIsDx(_ocd) ? 'التشخيص' : 'حالة سريرية'), _ocd.name, badge(COND_SURFACE)); }   /* v430 */
  if(sm.SPACER && isSpacerKey(sm.SPACER)){ var spT=getTreatment(sm.SPACER); rows+=row(T_FILL[sm.SPACER]||'#d946ef','حافظ مسافة', spT?spT.name:sm.SPACER, badge('SPACER')); }
  if(sm.SOCKET){ var skT=getTreatment(sm.SOCKET); rows+=row(T_FILL[sm.SOCKET]||'#f97316','موقع القلع', skT?skT.name:sm.SOCKET, badge('SOCKET')); }
  // Composite restorations (e.g. MOD) — ONE row each, before single surfaces.
  // (Root rows — single or composite — are intentionally absent here: the occlusal
  // view has no root geometry; root info lives in the facial tooltip.)
  for(var compO in sm){ if(compO==='__status') continue; if(!isCompositeSurfaceCode(compO)||!sm[compO]) continue; var coTk=sm[compO], coObj=getTreatment(coTk); rows+=row(T_FILL[coTk]||'#888', surfLabelFor(compO, num), coObj?coObj.name:coTk, badge(compO)); }
  var keys = isAnterior(num) ? ['VENEER','I','L','M','D'] : ['VENEER','O','B','L','M','D'];   /* M287: + الفينير */
  for(var i=0;i<keys.length;i++){ var k=keys[i], tk=sm[k]; if(tk){ var to=getTreatment(tk); rows+=row(T_FILL[tk]||'#888', surfLabelFor(k, num), to?to.name:tk, badge(k)); } }
  rows += sessionTipRows(num, sm);   /* M145-g: بدائلُ الخطة وجلساتُ السجل كانت غائبة عن تلميح المنظر الإطباقي كلياً */
  return rows || '<div class="tip-row" style="color:var(--text3)">سليم — اضغط أي منطقة</div>';
}

var chartPonticSet = {};   // filled by renderTeeth's findPontics; read by buildOcclusalTooth
function occCellHtml(num, isUpper){
  var sm=chartFilterSM(teethMap[String(num)]||{});
  var op=1, st=getDominantStatus(num);
  if(st==='condition') op=(condOnlyLibraryRows(num)?1:0.45);   /* v431 · v595: الحالاتُ الأخرى تُرسم على الإجراء نفسه — لا تعتيمَ للسن */
  return '<div class="occ-cell'+(isSupTooth(num)?' sup-cell':'')+'" data-occ-cell="'+num+'" title="السن '+toothRef(num)+'" style="opacity:'+op+'">'
       + '<div class="tooth-tip">'+occTipRows(num,sm)+'</div>'
       + buildOcclusalTooth(num, sm, isUpper)
       + toothNumLabel(num)+'</div>';
}
function renderOcclusal(){
  var rows=[['upperOcc',activeUpper(),true],['lowerOcc',activeLower(),false]];
  rows.forEach(function(R){
    var el=document.getElementById(R[0]); if(!el) return;
    var html='', plan=supRowPlan(R[1], R[2]);   /* ج1: السنُّ الزائد */
    var mid=R[1].length/2;
    for(var i=0;i<R[1].length;i++){
      if(i===mid) html+='<div class="midline"></div>';
      var num=R[1][i];
      html+=supInlineCells(plan.before[i], R[2], true)
          + supWithLane(occCellHtml(num, R[2]), plan.lane[i], R[2], true)
          + supInlineCells(plan.after[i], R[2], true);
    }
    el.innerHTML=html;
    /* الإطباقي: الدهليزيُّ جهةَ الخدّ (أعلى العلوي · أسفل السفلي) والحنكيُّ/اللسانيُّ جهةَ الوسط */
    el.classList.toggle('sup-lane-top', R[2] ? plan.laneB : plan.laneL);
    el.classList.toggle('sup-lane-bot', R[2] ? plan.laneL : plan.laneB);
  });
}

/* ─── D1c ─── */


function renderTeeth() {
  _T = rebuildToothMaps();
  T_FILL = _T.fill; T_STROKE = _T.stroke; T_LABEL = _T.label;
  renderLegend();
  var upperEl = document.getElementById('upperJaw');
  var lowerEl = document.getElementById('lowerJaw');
  if (!upperEl || !lowerEl) return;
  var uHtml = '', lHtml = '';
  // Determine which extracted teeth are part of a bridge unit (between 2 bridge abutments)
  chartPonticSet = {};              // module-level (declared above renderOcclusal) so the
  var ponticSet = chartPonticSet;   // occlusal view can tell pontics from plain extractions
  function findPontics(arch) {
    // A tooth is a pontic when:
    //  (a) extracted AND flagged with PONTIC='bridge', OR
    //  (b) extracted AND between two bridge-marked teeth, OR
    //  (c) marked WHOLE='bridge' AND between two other bridge-marked teeth (legacy data)
    for (var i=0; i<arch.length; i++) {
      var sm = teethMap[String(arch[i])] || {};
      var isExt = isExtractionKey(sm.WHOLE);
      var isBr = isBridgeKey(sm.WHOLE);
      // M85: a PRESENT tooth whose WHOLE=bridge row carries a unit_id is an
      // EXPLICIT retainer (secondary/pier abutment) — never a pontic. The
      // adjacency inference below (cases b/c) exists only for legacy uuid-less
      // data, where pontics were stored at WHOLE; running case (c) on a uuid
      // row strips the middle retainer's root from the drawing.
      // 23/12/2026: the historical view replays a log with no unit_id, so a bridge
      // that stores its pontics at PONTIC rows says the same thing (the rule bridge
      // removal already follows): its present teeth are retainers. Without this,
      // three touching retainers drew the middle one as a pontic on past dates.
      if (isBr && !isExt && ((sm.__unit && sm.__unit.WHOLE)
          || legacyBridgeUnitOf(arch[i]).some(function(t){ return isBridgeKey((teethMap[String(t)] || {}).PONTIC); }))) continue;
      // Case (a)
      if (isExt && isBridgeKey(sm.PONTIC)) { ponticSet[arch[i]] = true; continue; }
      // Cases (b) and (c) — must be flanked by other bridge-marked teeth in the unit
      if (!isExt && !isBr) continue;
      var hasLeftBr = false, hasRightBr = false;
      for (var L=i-1; L>=0; L--) {
        var smL = teethMap[String(arch[L])] || {};
        if (isBridgeKey(smL.WHOLE)) { hasLeftBr = true; break; }
        if (!isExtractionKey(smL.WHOLE)) break;
        // Case (c) guard (adjacent-bridges fix): the candidate is a REAL
        // (non-extracted) bridge-marked tooth — a real tooth next to a gap is
        // that gap's ABUTMENT, so never scan across the gap looking for flanks.
        // Only case (b) (the candidate itself extracted) may cross extractions
        // (multi-tooth gaps under one bridge).
        if (!isExt) break;
      }
      for (var R=i+1; R<arch.length; R++) {
        var smR = teethMap[String(arch[R])] || {};
        if (isBridgeKey(smR.WHOLE)) { hasRightBr = true; break; }
        if (!isExtractionKey(smR.WHOLE)) break;
        if (!isExt) break; // case (c) guard — same as the distal scan above
      }
      // Only mark as pontic if it's in the MIDDLE of a bridge unit (flanked on both sides)
      if (hasLeftBr && hasRightBr) ponticSet[arch[i]] = true;
    }
  }
  var AU = activeUpper(), AL = activeLower();
  findPontics(AU);
  findPontics(AL);

  var uMid = AU.length/2, lMid = AL.length/2;
  var _pU = supRowPlan(AU, true), _pL = supRowPlan(AL, false);   /* ج1: السنُّ الزائد — بين السنّين وبممرّ المضيف */
  for (var i=0; i<AU.length; i++) {
    if (i === uMid) uHtml += '<div class="midline"></div>';
    var un = AU[i], _cU;
    uHtml += supInlineCells(_pU.before[i], true, false);
    if (isImplant(un)) _cU = buildImplantTooth(un, true);
    else if (ponticSet[un]) _cU = buildPonticTooth(un, true);
    else if (isExtractionDone(un)) _cU = buildExtractedPlaceholder(un, true);   /* v429: المخطّط يبقى قائماً */
    else _cU = buildTooth(un, chartFilterSM(teethMap[String(un)]), true);
    uHtml += supWithLane(_cU, _pU.lane[i], true, false) + supInlineCells(_pU.after[i], true, false);
  }
  for (var j=0; j<AL.length; j++) {
    if (j === lMid) lHtml += '<div class="midline"></div>';
    var ln = AL[j], _cL;
    lHtml += supInlineCells(_pL.before[j], false, false);
    if (isImplant(ln)) _cL = buildImplantTooth(ln, false);
    else if (ponticSet[ln]) _cL = buildPonticTooth(ln, false);
    else if (isExtractionDone(ln)) _cL = buildExtractedPlaceholder(ln, false);
    else _cL = buildTooth(ln, chartFilterSM(teethMap[String(ln)]), false);
    lHtml += supWithLane(_cL, _pL.lane[j], false, false) + supInlineCells(_pL.after[j], false, false);
  }
  upperEl.innerHTML = uHtml;
  lowerEl.innerHTML = lHtml;
  upperEl.classList.toggle('sup-lane', _pU.laneB || _pU.laneL);
  lowerEl.classList.toggle('sup-lane', _pL.laneB || _pL.laneL);
  // Draw bridge connectors after teeth are in DOM
  setTimeout(renderBridges, 0);
  renderOcclusal();
  attachSurfaceClicks();
  addStatusBadges();
  addPhotoBadges();   // P2 Phase B: photo-count badges, after status badges so both coexist
  addLabBadges();     // open lab-order badges (bottom-left) — status ↗, photos ↖, lab ↙
  if (typeof renderOrthoOverlay === 'function') renderOrthoOverlay();
  if (window.SyDenture) window.SyDenture.paint();   /* M202: طبقةُ الجهاز المتحرك — بعد اكتمال المنظرين (بلا جهاز ⇒ صفر أثر) */
  renderWatchBanner();   // A: surface due 'مراقبة' reviews above the chart
  // M86: chart re-render wipes the DOM → restore the batch selection rings so
  // the visual state never desyncs from batchSel (e.g. a session completed
  // from another tab mid-selection).
  if (window.__batchMode && typeof batchSyncUI === 'function' && typeof batchSel !== 'undefined' && (batchSel.length || batchSelectedKey)) {   /* ومع الجسر/الخدمة: إبرازُ الأسنان المؤهَّلة */
    batchSyncUI();   // يعيد إبراز الخلايا (WHOLE) والمواضع السطحية/الجذرية معاً بعد إعادة الرسم
  }
  // وضع الفحص الأولي: يعيد تأطير الأسنان الموسومة بهذه الجلسة بعد إعادة الرسم
  if (window.__examMode && typeof examSyncCount === 'function') examSyncCount();
  if (typeof imfRefresh === 'function') imfRefresh();   /* ج2: ملفُّ الزرع يتبع المخطط (زرعةٌ أُضيفت · أُزيلت · أُنجزت) */
}

/* A: due-watch banner — lists 'condition' rows whose review_at has arrived.
   Data comes from teethMap.__review (loaded with the chart), so it stays in
   sync with every renderTeeth() (save / clear / treat all refresh it). */
function renderWatchBanner() {
  var el = document.getElementById('watchDueBanner');
  if (!el) return;
  if (window.__historyMode) { el.style.display = 'none'; el.innerHTML = ''; return; }
  var today = toDay();
  var due = [], soon = [];
  // A2: iterate __status (not __review) so 'condition' rows with NULL review_at
  // (legacy pre-M74 watches, or the explicit "بلا" chip) surface too.
  Object.keys(teethMap || {}).forEach(function(n){
    var st = teethMap[n].__status;
    if (!st) return;
    if (typeof isExtracted === 'function' && isExtracted(n) && !isBridgeKey(teethMap[n].PONTIC)) return;  // extracted → watch moot (دميةُ الجسر تُراقَب معه)
    var rev = teethMap[n].__review || {};
    Object.keys(st).forEach(function(s){
      if (st[s] !== 'condition') return;         // treated/overwritten → watch resolved
      if (s === COND_SURFACE || isConditionKey(teethMap[n][s])) return;   /* v430: حالةٌ سريرية = توثيقٌ دائم لا مراقبةٌ بموعد */
      var tr = getTreatment(teethMap[n][s]);
      var name = (tr && tr.name) || teethMap[n][s] || '';
      var r = rev[s] || null;
      if (r && String(r) <= today) {
        var days = Math.floor((new Date(today) - new Date(r)) / 86400000);
        due.push({ n: n, name: name, days: days });
      } else {
        soon.push({ n: n, name: name, when: r });  // r=null → undated
      }
    });
  });
  if (!due.length && !soon.length) { el.style.display = 'none'; el.innerHTML = ''; return; }
  var html = '';
  // A3: group rows by review date (or overdue-days) — the date anchors once per group,
  // teeth are deduped (teeth_status stores one row per surface), and the treatment
  // name appears once per (date,name) sub-group instead of repeating per tooth.
  function _watchGroupLines(list, keyOf, labelOf, renewable){
    var by = {}, keys = [];
    list.forEach(function(d){
      var k = keyOf(d);
      if (!by[k]) { by[k] = { label: labelOf(d), names: {}, nameKeys: [] }; keys.push(k); }
      var g = by[k];
      var nm = d.name || '';
      if (!g.names[nm]) { g.names[nm] = { seen: {}, teeth: [] }; g.nameKeys.push(nm); }
      var t = String(d.n);
      if (!g.names[nm].seen[t]) { g.names[nm].seen[t] = 1; g.names[nm].teeth.push(t); }
    });
    return keys.map(function(k){
      var g = by[k];
      var segs = g.nameKeys.map(function(nm){
        var teeth = g.names[nm].teeth.slice().sort(function(a, b){ return (+a) - (+b); });
        // ج: كل سن = chip قابل للنقر لإنهاء مراقبته (الوسيط أرقام فقط — تعقيم صارم للـonclick)
        return (teeth.length === 1 ? 'سن ' : 'الأسنان ') + teeth.map(function(t){
          var tn = String(t).replace(/[^0-9]/g, '');
          // v589: الشريحة المستحقّة تحمل 🔁 «مراجعة اليوم» (يجدّد المراقبة بنفس مدّتها السابقة — منطق Open Dental
          // بإعادة حساب الاستحقاق بعد المراجعة) إلى جانب ✕ (إنهاؤها). النقر على 🔁 لا يصل لـendToothWatch (#29).
          return '<span class="wend-chip" onclick="endToothWatch(\'' + tn + '\')" title="إنهاء مراقبة السن ' + toothRef(tn) + '">'
               + escapeHtml(isSupTooth(t) ? 'زائد ' + supPlace(t) : t)   /* ج1: «سن زائد بين 12 و13» لا «سن 131» */
               + (renewable ? '<span class="wend-r" onclick="event.stopPropagation();renewToothWatch(\'' + tn + '\')" title="مراجعة اليوم — تجديد مراقبة السن ' + toothRef(tn) + ' بنفس المدّة">🔁</span>' : '')
               + '<span class="wend-x">✕</span></span>';
        }).join('، ')
             + (nm ? ' (' + escapeHtml(nm) + ')' : '');
      });
      return '<b>' + escapeHtml(g.label) + '</b> — ' + segs.join('، ');
    });
  }
  if (due.length) {
    due.sort(function(a, b){ return b.days - a.days; });   // most overdue first
    var parts = _watchGroupLines(due,
      function(d){ return 'd' + d.days; },
      function(d){ return d.days === 0 ? 'اليوم' : ('منذ ' + d.days + (d.days === 1 ? ' يوم' : ' أيام')); },
      true);
    html += '<div><b>⏰ مراقبات مستحقّة للمراجعة:</b> ' + parts.join(' · ') + '</div>';
  }
  if (soon.length) {
    soon.sort(function(a, b){ return String(a.when || '9999-99') < String(b.when || '9999-99') ? -1 : 1; }); // nearest first, undated last
    var sp = _watchGroupLines(soon,
      function(d){ return d.when ? String(d.when) : ''; },
      function(d){ return d.when ? fmtDNum(d.when) : 'بلا موعد'; });
    html += '<div style="' + (due.length ? 'margin-top:4px;padding-top:4px;border-top:1px dashed rgba(107,114,128,.4);' : '') + 'font-size:12px;color:var(--text2);">🔎 <b>تحت المراقبة:</b> ' + sp.join(' · ') + '</div>';
  }
  el.innerHTML = html;
  el.style.display = '';
}

/* ج: إنهاء مراقبة سن — قرار سريري بأن لا حاجة لمراجعة إضافية.
   يحوّل كل أسطح السن ذات status='condition' إلى 'existing_other' (اللون يبقى على
   المخطط — المعلومة السريرية لا تُمسح) ويصفّر review_at. المنظومة كلها (البانر /
   قائمة المتابعة / الشارة / صف الـHub / ذيل الواتساب) تتعرف على المراقبة من شرط
   status==='condition' فتُحَلّ جميعها بكتابة واحدة. سجل التاريخ (M76) يلتقط
   التحديث تلقائياً عبر الـtrigger. */
/* صفوفُ مراقبة السن [[سن، سطح]] — والجسرُ وحدةٌ: مراقبتُه تنتهي وتُجدَّد على أسنانه كلها */
function watchRowsOf(tn) {
  var st = (teethMap[tn] || {}).__status || {}, out = [], ids = {};
  Object.keys(st).forEach(function (s) {
    if (st[s] !== 'condition' || s === COND_SURFACE || isConditionKey(teethMap[tn][s])) return;   /* v430: الحالةُ السريرية تُزال بزرّها لا بإنهاء المراقبة */
    out.push([tn, s]);
    var u = isBridgeKey(teethMap[tn][s]) && (teethMap[tn].__unit || {})[s]; if (u) ids[u] = 1;
  });
  Object.keys(teethMap).forEach(function (t) {
    var m = teethMap[t]; if (t === tn || !m || !m.__unit) return;
    Object.keys(m.__unit).forEach(function (s) { if (ids[m.__unit[s]] && isBridgeKey(m[s]) && (m.__status || {})[s] === 'condition') out.push([t, s]); });
  });
  return out;
}
function watchWho(rows, tn) {   /* «السن 36» أو «الجسر 35-36-37» */
  var seen = {}, ts = rows.map(function (x) { return x[0]; }).filter(function (t) { return !seen[t] && (seen[t] = 1); });
  if (ts.length < 2) return 'السن ' + toothRef(tn);
  var arch = archOf(parseInt(tn, 10)); ts.sort(function (a, b) { return arch.indexOf(+a) - arch.indexOf(+b); });
  return 'الجسر ' + ts.map(toothRef).join('-');
}
async function endToothWatch(num) {
  if (window.SyDentSub && window.SyDentSub.blockReadOnly()) return;   /* M141-ب: الشريحة تبقى (بيان المراقبة) و✕ مخفية */
  if (window.__draftMode) { showToast('✏️ أغلق المسودة أولاً'); return; }
  if (window.__historyMode) { showToast('🕰️ عرض تاريخي للقراءة فقط — أنهِ العرض للتعديل'); return; }
  if (window.__examMode) { showToast('🩺 أنهِ وضع الفحص الأولي أولاً'); return; }
  if (window.__batchMode) { showToast('☑️ أنهِ وضع التحديد المتعدد أولاً'); return; }
  if (window.SyDentLock && window.SyDentLock.isDoctorAccountInactive && window.SyDentLock.isDoctorAccountInactive()) {
    showToast('🔒 حسابك غير نشط — لا يمكن تعديل حالة الأسنان');
    return;
  }
  var tn = String(num).replace(/[^0-9]/g, '');
  var st = teethMap[tn] && teethMap[tn].__status;
  if (!st) return;
  var surfaces = watchRowsOf(tn), _who = watchWho(surfaces, tn);
  if (!surfaces.length) return;
  if (!await SyDialog.confirm({ message: 'إنهاء مراقبة ' + _who + '؟\nتتحول الحالة إلى «موجود مسبقاً» (يبقى اللون على المخطط) ويُلغى موعد المراجعة.', danger: true })) return;
  if (window._endWatchInFlight) return;   // حارس الإرسال المزدوج (#66)
  window._endWatchInFlight = true;
  var _cl = (typeof chartLogBegin === 'function') ? chartLogBegin('watchEnd') : null;
  try {
    for (var i = 0; i < surfaces.length; i++) {
      var wt = surfaces[i][0], s = surfaces[i][1];
      var r = await _endWatchUpdate(wt, s);
      if (r && r.error) {
        console.error('endToothWatch:', r.error);
        showToast('⚠️ تعذّر إنهاء المراقبة — حاول مجدداً');
        return;
      }
      if (teethMap[wt] && teethMap[wt].__status) teethMap[wt].__status[s] = 'existing_other';
      if (teethMap[wt] && teethMap[wt].__review) delete teethMap[wt].__review[s];
    }
    renderTeeth();   // يعيد الرسم + يحدّث بانر المراقبة تلقائياً
    if (typeof renderStats === 'function') renderStats();
    showToast('✅ أُنهيت مراقبة ' + _who);
  } finally { window._endWatchInFlight = false; if (_cl) chartLogEnd(_cl); }
}

/* v589: «مراجعة اليوم» — المراقبةُ المستحقّة فُحصت ولا يزال السن يحتاج متابعة: يُجدَّد
   موعدُ المراجعة من اليوم بنفس مدّة المراقبة السابقة (تُستنتَج من سجل التاريخ M76:
   review_at − changed_at للكتابة التي ضبطت الموعد الحالي، مقرّبةً لأقرب خيار 3/6/12)؛
   ولا تاريخ ⇒ الافتراضي 3 أشهر. الحالة تبقى 'condition' — فقط review_at يتقدّم، فتعود
   المراقبة «قادمة» بالبانر وقائمة المتابعة والشارة بكتابة واحدة. مرجعُ المنافسين:
   Open Dental يعيد حساب الاستحقاق التالي بعد كل مراجعة؛ ولا منصةَ تمسح المراقبة بانتهاء مدّتها. */
var WATCH_MONTH_OPTS = [3, 6, 12];
function _snapWatchMonths(m) {
  if (!(m > 0)) return 3;
  var best = 3, bd = Infinity;
  for (var i = 0; i < WATCH_MONTH_OPTS.length; i++) {
    var d = Math.abs(WATCH_MONTH_OPTS[i] - m);
    if (d < bd) { bd = d; best = WATCH_MONTH_OPTS[i]; }
  }
  return best;
}
/* الكتابة التي ضبطت review_at الحالي: أحدث صف condition غير محذوف بنفس التاريخ (أو أحدث صف مؤرَّخ). */
async function _prevWatchMonths(tn, surfaces) {
  try {
    var cur = (teethMap[tn] && teethMap[tn].__review) || {};
    var q = await window.sb.from('teeth_status_history')
      .select('surface,review_at,changed_at')
      .eq('doctor_id', currentUser.id).eq('patient_id', patientId)
      .eq('tooth_num', tn).in('surface', surfaces)
      .eq('status', 'condition').neq('op', 'D').not('review_at', 'is', null)
      .order('changed_at', { ascending: false }).limit(40);
    if (q.error || !q.data || !q.data.length) return 3;
    var row = null;
    for (var i = 0; i < q.data.length; i++) {
      var r = q.data[i];
      if (cur[r.surface] && String(r.review_at).slice(0, 10) === String(cur[r.surface]).slice(0, 10)) { row = r; break; }
    }
    if (!row) row = q.data[0];
    var set = new Date(String(row.changed_at).slice(0, 10)), due = new Date(String(row.review_at).slice(0, 10));
    return _snapWatchMonths((due - set) / 86400000 / 30.44);
  } catch (e) { return 3; }
}
async function renewToothWatch(num) {
  if (window.SyDentSub && window.SyDentSub.blockReadOnly()) return;   /* M141-ب: 🔁 مخفية بالقراءة أصلاً */
  if (window.__draftMode) { showToast('✏️ أغلق المسودة أولاً'); return; }
  if (window.__historyMode) { showToast('🕰️ عرض تاريخي للقراءة فقط — أنهِ العرض للتعديل'); return; }
  if (window.__examMode) { showToast('🩺 أنهِ وضع الفحص الأولي أولاً'); return; }
  if (window.__batchMode) { showToast('☑️ أنهِ وضع التحديد المتعدد أولاً'); return; }
  if (window.SyDentLock && window.SyDentLock.isDoctorAccountInactive && window.SyDentLock.isDoctorAccountInactive()) {
    showToast('🔒 حسابك غير نشط — لا يمكن تعديل حالة الأسنان');
    return;
  }
  var tn = String(num).replace(/[^0-9]/g, '');
  var st = teethMap[tn] && teethMap[tn].__status;
  if (!st) return;
  var surfaces = watchRowsOf(tn), _who = watchWho(surfaces, tn);
  if (!surfaces.length) return;
  if (window._renewWatchInFlight) return;   // حارس الإرسال المزدوج (#66)
  window._renewWatchInFlight = true;
  var _cl = (typeof chartLogBegin === 'function') ? chartLogBegin('watchRenew') : null;
  try {
    var months = await _prevWatchMonths(tn, surfaces.filter(function (x) { return x[0] === tn; }).map(function (x) { return x[1]; }));
    var d = new Date(); d.setMonth(d.getMonth() + months);
    var next = ppYmdLocal(d);
    var label = months === 12 ? 'سنة' : (months + ' أشهر');
    if (!await SyDialog.confirm({ title: 'مراجعة اليوم', message: 'تُسجَّل مراجعة ' + _who + ' اليوم وتُجدَّد مراقبته لـ' + label + ' (نفس المدّة السابقة) حتى ' + fmtDNum(next) + '.', confirmText: 'تجديد المراقبة' })) return;
    for (var i = 0; i < surfaces.length; i++) {
      var wt = surfaces[i][0], s = surfaces[i][1];
      var r = await window.sb.from('teeth_status').update({ review_at: next })
        .eq('doctor_id', currentUser.id).eq('patient_id', patientId)
        .eq('tooth_num', wt).eq('surface', s).eq('status', 'condition');
      if (r.error) {
        console.error('renewToothWatch:', r.error);
        showToast('⚠️ تعذّر تجديد المراقبة — حاول مجدداً');
        return;
      }
      if (!teethMap[wt].__review) teethMap[wt].__review = {};
      teethMap[wt].__review[s] = next;
    }
    renderTeeth();   // يعيد الرسم + البانر (السن ينتقل إلى «تحت المراقبة» بموعده الجديد)
    if (typeof renderStats === 'function') renderStats();
    showToast('🔁 جُدِّدت مراقبة ' + _who + ' حتى ' + fmtDNum(next));
  } finally { window._renewWatchInFlight = false; if (_cl) chartLogEnd(_cl); }
}

/* ج: UPDATE مقيّد بـstatus='condition' مع نفس تدهورَي upsertTeethStatusWithFallback:
   (1) قاعدة ما قبل M74 → إسقاط review_at؛ (2) قاعدة ما قبل EC/EO → 'existing' القديمة. */
async function _endWatchUpdate(tn, s) {
  function run(payload) {
    return window.sb.from('teeth_status').update(payload)
      .eq('doctor_id', currentUser.id).eq('patient_id', patientId)
      .eq('tooth_num', tn).eq('surface', s).eq('status', 'condition');
  }
  function isNoReviewCol(err) {
    return !!err && (err.code === '42703' || String(err.message || '').indexOf('review_at') !== -1);
  }
  var r = await run({ status: 'existing_other', review_at: null });
  if (r.error && isNoReviewCol(r.error)) r = await run({ status: 'existing_other' });
  if (r.error && isStatusConstraintError(r.error)) {
    r = await run({ status: 'existing', review_at: null });
    if (r.error && isNoReviewCol(r.error)) r = await run({ status: 'existing' });
    if (!r.error) warnEcEoMigrationOnce();
  }
  return r;
}

/* Add a small color dot on each tooth indicating its dominant treatment status.
   Skips teeth with no treatments. */
function addStatusBadges() {
  // Clean slate: restore each cell's title to its base (saved on first run)
  // and clear any opacity left over from a previous status. Without this,
  // a tooth that lost its badge (e.g. status changed to 'completed' or
  // its treatment was removed) would still show its old hover tooltip and
  // faded shape from the prior render.
  document.querySelectorAll('.tooth-cell').forEach(function(c){
    // Save the original title on first encounter so we can restore it later.
    if (!c.hasAttribute('data-base-title')) {
      c.setAttribute('data-base-title', c.title || '');
    }
    // Reset to base each render — we'll append the status label below if needed.
    c.title = c.getAttribute('data-base-title') || '';
    var sh = c.querySelector('.tooth-shape');
    if (sh && sh.style.opacity) sh.style.opacity = '';
  });
  var allTeeth = activeUpper().concat(activeLower()).concat(supCodes().filter(function(c){ return !isExtractionDone(c); }));   /* ج1: والسنُّ الزائد كأي سن (المقلوعُ مخفي) */
  for (var i=0; i<allTeeth.length; i++) {
    var num = allTeeth[i];
    var sm = teethMap[String(num)] || {};
    // Skip if no treatments stored
    var hasTreat = false;
    for (var k in sm) { if (k !== '__status') { hasTreat = true; break; } }
    if (!hasTreat) continue;
    var status = getDominantStatus(num);
    if (status === 'completed') continue;  // Don't badge completed (default state)
    /* v431: سنٌّ قائمٌ كلُّ ما عليه حالةُ مكتبةٍ (كسر/قلح…) لا يُعتَّم ولا يحمل شارة «مراقبة»:
       السنُّ موجودٌ وغيرُ معالَج، والرمزُ هو البيان — والتعتيمُ 0.45 كان يطمس الرمز نفسه. */
    if (status === 'condition' && condOnlyLibraryRows(num)) continue;
    var cell = document.querySelector('.tooth-cell[data-tooth-cell="' + num + '"]');
    if (!cell) continue;
    // Remove any old badge
    var old = cell.querySelector('.tooth-status-badge');
    if (old) old.remove();
    // Add new badge — pointer-events:none so the cell beneath receives the hover.
    // The browser tooltip is attached to the cell itself for a wider hover target.
    var badge = document.createElement('div');
    badge.className = 'tooth-status-badge status-' + status;
    cell.appendChild(badge);
    // Native browser tooltip on the cell — appears under the cursor automatically,
    // never gets clipped at screen edges (the browser handles positioning).
    // Combine the base title (e.g. "السن 13") with the status label so the user
    // sees both pieces of info on hover, e.g. "السن 13 — من عيادتنا".
    var statusLbl = STATUS_LABELS[status] || status;
    var baseTitle = cell.getAttribute('data-base-title') || '';
    cell.title = baseTitle ? (baseTitle + ' — ' + statusLbl) : statusLbl;
    // Apply visual treatment to the tooth shape
    var shape = cell.querySelector('.tooth-shape');
    if (shape) {
      /* v595: الحالةُ مرسومةٌ على الإجراء نفسه — التعتيمُ بقي للمراقبة الرمادية وحدها */
      if (status === 'condition') shape.style.opacity = '0.45';  // grey watch — most faded (v431: حالاتُ المكتبة لا تصل هنا)
    }
  }
}

/* Compute the on-screen vertical position of the GINGIVAL THIRD of the crown
   (the embrasure contact area where a bridge connector sits in real dentistry).
   The SVG viewBox is 0..210. Crown spans y=6 to y=cervicalY.
   For upper teeth, the SVG is flipped via transform, so crown sits at the bottom of the cell. */
function getConnectorFrac(num, isUpper) {
  var anat = toothAnatomy(num);
  var crownTop = 6;
  var crownBot = anat.cervicalY || 80;
  // Gingival third of crown — where bridge connectors anatomically sit
  var connY = crownTop + (crownBot - crownTop) * 0.72;
  var actualY = isUpper ? (210 - connY) : connY;
  return actualY / 210;
}

/* Render bridge connectors between adjacent crowns of a bridge unit.
   Each connector is a solid block in the bridge color at the crown's vertical center,
   sitting in the contact zone between two consecutive teeth. */
function renderBridges() {
  // Bridge connectors removed by user request. Bridges are now visually represented
  // by the bridge color on abutments + pontics only, without horizontal connectors.
  ['upperJaw','lowerJaw'].forEach(function(jawId){
    var jaw = document.getElementById(jawId);
    if (!jaw) return;
    var olds = jaw.querySelectorAll('.bridge-link');
    for (var i=0; i<olds.length; i++) olds[i].remove();
  });
}

/* Attach click handlers to all crown surfaces and root parts */
function attachSurfaceClicks() {
  var clickables = document.querySelectorAll('.tooth-shape .crown-surface, .tooth-shape .root-part');
  for (var i = 0; i < clickables.length; i++) {
    clickables[i].addEventListener('click', function(e){
      e.stopPropagation();
      var tooth = this.getAttribute('data-tooth');
      var surf  = this.getAttribute('data-surface');
      openToothModal(parseInt(tooth, 10), surf);
    });
  }
}

/* ─── D1d ─── */

/* ── Tooth Modal ── */
var currentTooth = null;
var currentSurface = null;
/* Selected single crown-surface letters for a composite restoration (e.g. ['M','O','D']).
   Used only for crown-surface clicks; currentSurface is rebuilt from this as the canonical
   composite code. Single selection → currentSurface stays a single letter (backward-compatible). */
var currentSurfaces = [];
var currentRootParts = [];   // composite-root selection (mirror of currentSurfaces for roots)
var pendingToothStatus = null;
var pendingToothLabel  = null;
var pendingTreatStatus = 'completed';  // 'planned' / 'completed' / 'existing_current' / 'existing_other' / 'referred' / 'condition'
/* M85 (long-span bridges): extra secondary retainers requested via the unit
   chips in the modal. Counts of STEPS beyond the derived mesial/distal
   abutments (bridgeStep: one retainer, with the missing teeth before it), no
   fixed limit. Reset on every modal open (to the recorded bridge's own extent
   when the tooth already carries one) and on exam-mode stamping so no stale
   extension ever leaks into a later save. Read exclusively by persistSpecialTreatment (Rule #201). */
var pendingBridgeExtra = { mesial: 0, distal: 0 };
/* ج3 (28/12/2026): الكابولي — أسنانٌ مفقودة بعد آخر دعامةٍ يحملها الجسر بلا دعامةٍ بعدها (طرفُ جسرٍ كامل على زرعات، أو
   جسرٌ بدعامتين وسنٍّ معلّق). تُخزَّن صفوفَ PONTIC بمعرّف الوحدة كأي فجوة — بلا هجرة. الحدُّ سنّان لكل طرف. */
var pendingBridgeCant = { mesial: 0, distal: 0 };
var BRIDGE_CANT_MAX = 2;
/* M85: unit id of the clicked tooth (any surface), or null for legacy rows. */
/* ═══ M145-b: «جسر بديل» — خيارٌ آخر بخطة العلاج لنفس وحدة الجسر ═══════════════
   المخطط يحمل جسراً واحداً لكل سن (صف WHOLE/PONTIC واحد + unit_id)، فجسرٌ ثانٍ على
   الأسنان نفسها كان يدهس صفوف الأول — ولهذا يحجب فلترُ المودال علاجاتِ الجسور عن
   الدعامة والوهمي. البديلُ هنا جلسةٌ مخطّطة بالسجل لنفس الوحدة **بلا أي كتابة على
   المخطط**: الجسر المرسوم يبقى كما هو، والجلستان تُوسَمان أ/ب (M145). عند حذف/اعتماد
   يُعاد مزامنة مفتاح المخطط مع الجسر الباقي (bridgeChartResync). متاح فقط لوحدةٍ
   كلُّ صفوفها «مخطّط» وتحمل unit_id — الجسر المنجز والقديم بلا معرّف يبقيان مقفولين. */
var _altBridge = null;   // { unit:[..], unitId, key } — يُصفَّر أولَ سطرٍ بكل فتحٍ للمودال
function altBridgeContext(num) {
  var uid = toothUnitId(num);
  if (!uid) return null;
  var unit = [], key = null;
  for (var tk in teethMap) {
    var uu = teethMap[tk].__unit || {};
    for (var us in uu) {
      if (uu[us] !== uid) continue;
      var k = teethMap[tk][us];
      if (!isBridgeKey(k)) continue;
      var st = (teethMap[tk].__status && teethMap[tk].__status[us]) || 'completed';
      if (st !== 'planned') return null;          // أي صفٍّ غير مخطّط ⇒ الوحدة مقفولة
      if (!key) key = k;
      if (unit.indexOf(parseInt(tk, 10)) < 0) unit.push(parseInt(tk, 10));
    }
  }
  if (unit.length < 2 || !key) return null;
  var arch = archOf(unit[0]);
  unit.sort(function(a, b){ return arch.indexOf(a) - arch.indexOf(b); });
  return { unit: unit, unitId: uid, key: key };
}
function _sameToothSet(toothNumStr, unit) {
  var a = String(toothNumStr || '').split(',').map(function(x){ return parseInt(x, 10); }).filter(function(x){ return !isNaN(x); });
  if (a.length !== unit.length) return false;
  for (var i = 0; i < unit.length; i++) { if (a.indexOf(unit[i]) < 0) return false; }
  return true;
}
/* جلساتُ الجسر المخطّطة لوحدةٍ بعينها (مطابقةُ مجموعة الأسنان لا ترتيبها). */
function plannedBridgeSessionsForUnit(unit) {
  return (sessions || []).filter(function(x){
    if (!x || (x.status || 'completed') !== 'planned') return false;
    if (String(x.tooth_num || '').indexOf(',') === -1) return false;
    if (!_sameToothSet(x.tooth_num, unit)) return false;
    return isBridgeKey(sessionTreatmentKey(x));
  });
}
/* M145-e: زرعةٌ بديلة للجسر — جلساتُ زرعةٍ مخطّطة على أسنان الوحدة المقلوعة (الوهمية)
   ما دام المخطط يرسم الجسر عليها (WHOLE='extracted' لا مفتاح زرعة). جلسةُ سجلٍّ فقط. */
function plannedAltImplantsForUnit(unit) {
  return (sessions || []).filter(function(x){
    if (!x || (x.status || 'completed') !== 'planned') return false;
    var tn = String(x.tooth_num || '');
    if (!tn || tn.indexOf(',') !== -1) return false;
    var t = parseInt(tn, 10);
    if (unit.indexOf(t) < 0 || !isExtracted(t) || isImplant(t)) return false;
    return isImplantKey(sessionTreatmentKey(x));
  });
}
/* M145-i: أُنجز البديلُ من صفحة المواعيد/اللوحة (لا منطق مخطط هناك) ثم اعتُمد خياره هنا ⇒ المخطط يتبع
   الجلسةَ المنجزة أيضاً، لا المخطّطة وحدها. */
function altImplantsForUnit(unit) {
  return (sessions || []).filter(function(x){
    var st = x && (x.status || 'completed');
    if (!x || (st !== 'planned' && st !== 'completed')) return false;
    /* M145-j: المنجزُ لا يأخذ المخطط إلا إن كان **علامةَ اعتمادٍ معلّق** (يحمل وسم خيار) — زرعةٌ منجزة قديمة
       بلا وسم على سنٍّ ما زال مقلوعاً (فشلت وأُزيلت مثلاً) لا يجوز أن تُرسم من جديد عند حذف جسرٍ مخطّط. */
    if (st === 'completed' && !(typeof planOptOf === 'function' && planOptOf(x))) return false;
    var tn = String(x.tooth_num || '');
    if (!tn || tn.indexOf(',') !== -1) return false;
    var t = parseInt(tn, 10);
    if (unit.indexOf(t) < 0 || !isExtracted(t) || isImplant(t)) return false;
    return isImplantKey(sessionTreatmentKey(x));
  });
}
function doneBridgeSessionsForUnit(unit) {
  return (sessions || []).filter(function(x){
    if (!x || (x.status || 'completed') !== 'completed') return false;
    if (!(typeof planOptOf === 'function' && planOptOf(x))) return false;   /* M145-j: علامة اعتمادٍ معلّق فقط — لا جسرٌ منجز قديم على الأسنان نفسها */
    if (String(x.tooth_num || '').indexOf(',') === -1 || !_sameToothSet(x.tooth_num, unit)) return false;
    return isBridgeKey(sessionTreatmentKey(x));
  });
}
function openAltBridgePicker(n) {
  _altBridge = null;                       // لا يُفعَّل الوضع إلا بقائمةٍ فعلية أدناه
  var ctx = altBridgeContext(n);
  if (!ctx) { showToast('⚠️ البديل متاح لجسرٍ مخطّط فقط'); return; }
  var brs = plannedBridgeSessionsForUnit(ctx.unit), ims = plannedAltImplantsForUnit(ctx.unit);
  var slots = Math.max(brs.length, 1) + (ims.length ? 1 : 0);      // عدد البدائل القائمة (الجسر المرسوم يُحسب ولو بلا جلسة)
  /* v840: الحروفُ المأخوذة فعلاً على أسنان الوحدة (جهازٌ متحرك بديل · وسمٌ يدوي) تُحسب كذلك */
  if (typeof planOptsOnTeeth === 'function') slots = Math.max(slots, Object.keys(planOptsOnTeeth(ctx.unit)).length);
  var have = {};
  brs.forEach(function(x){ have[sessionTreatmentKey(x)] = 1; });
  have[ctx.key] = 1;
  var isPonticHere = isExtracted(n) && !isPrimaryTooth(n);
  var implantHere = ims.some(function(x){ return parseInt(x.tooth_num, 10) === parseInt(n, 10); });
  var bridges = [], implants = [];
  for (var i = 0; i < TREATMENTS.length; i++) {
    var t = TREATMENTS[i];
    if (t.is_active === false) continue;
    var tp = t.target_part || 'crown';
    if (tp === 'bridge' && !have[t.id] && slots < 3) bridges.push(t);
    /* الزرعة تُعرض على السن المقلوع حصراً، ومرةً واحدة لكل موقع؛ وزرعاتُ مواقع الوحدة تتشارك خياراً واحداً */
    if (tp === 'implant' && isPonticHere && !implantHere && (ims.length > 0 || slots < 3)) implants.push(t);
  }
  var c = document.getElementById('toothOptsContainer');
  var tabs = document.getElementById('txTabs');
  if (!c) return;
  if (tabs) tabs.innerHTML = '';
  var cur = getTreatment(ctx.key);
  var head = '<div style="grid-column:1/-1;width:100%;padding:8px 10px;margin-bottom:6px;border:1px dashed var(--blue);border-radius:10px;font-size:12.5px;color:var(--text2);line-height:1.7;">'
    + '🔀 <b style="color:var(--blue);">بديل للجسر</b> — الوحدة ' + escapeHtml(ctx.unit.join('، '))
    + ' · المرسوم حالياً: <b>' + escapeHtml(cur ? cur.name : 'جسر') + '</b>.<br>يُضاف كخيارٍ آخر بخطة العلاج (أ/ب/ج) بسعره، والمخطط لا يتغيّر حتى تعتمد أحد الخيارات.'
    + (isPonticHere ? '' : '<br>لإضافة <b>زرعة</b> بديلة: افتح السن المقلوع نفسه.') + '</div>';
  if (!bridges.length && !implants.length) {
    c.innerHTML = head + '<div style="padding:16px;text-align:center;color:var(--text2);font-size:13px;">'
      + (slots >= 3 ? 'اكتملت الخيارات الثلاثة (أ/ب/ج) لهذا الجسر.' : 'لا يوجد بديل آخر مفعَّل بقائمة العلاجات.') + '</div>';
    return;
  }
  _altBridge = ctx;
  currentTooth = n;
  var sub = function(txt){ return '<div style="grid-column:1/-1;width:100%;font-size:12px;font-weight:800;color:var(--text2);margin:6px 0 2px;">' + txt + '</div>'; };
  var html = '';
  if (implants.length) { html += sub('🔩 زرعة مكان السن ' + toothRef(n)); for (var k = 0; k < implants.length; k++) html += txButtonHtml(implants[k]); }
  if (bridges.length)  { html += sub('🌉 نوع جسر آخر'); for (var j = 0; j < bridges.length; j++) html += txButtonHtml(bridges[j]); }
  c.innerHTML = head + html;
}
/* ═══ v600: «جسر بديل للزرعة» — الاتجاهُ المعاكس لـ M145-e ══════════════════════════
   كان البديلُ متاحاً باتجاهٍ واحد: جسرٌ مرسوم ⇒ زرعةٌ بديلة (جلسةُ سجل). زرعةٌ مخطّطة مرسومة
   لم تكن تقبل جسراً بديلاً (فرعُ «مزروع» يحجب كلَّ شيء). الحلُّ لا يبني آليةً ثانية: يحوّل السنَّ
   إلى الشكل المدعوم أصلاً — صفُّ الزرعة المخطّطة ⇒ صفُّ قلعٍ بحالته الحقيقية (مخطّط إن وُجدت جلسةُ
   قلعٍ مخطّطة على السن، وإلا منجز — كما يفعل removeImplant)، ثم يُرسم الجسرُ بمساره العادي، وجلسةُ
   الزرعة تبقى كما هي فتصير «زرعةً بديلة» يقرؤها plannedAltImplantsForUnit، ويوسَم الاثنان أ/ب.
   الاعتمادُ والحذفُ والتلميحُ ورسمُ الزرعة عند اعتمادها = آليةُ M145 القائمة حرفياً. */
var _implantAlt = null;   // { tooth } — يُصفَّر بكل فتحٍ للمودال وبختم الفحص
function implantRowsAllPlanned(num) {
  var sm = teethMap[String(num)] || {}, any = false;
  for (var k in sm) {
    if (k.charAt(0) === '_' || !isImplantKey(sm[k])) continue;
    any = true;
    if (((sm.__status && sm.__status[k]) || 'completed') !== 'planned') return false;
  }
  return any;
}
/* حالةُ صفّ القلع الذي يعود إليه موقعُ زرعةٍ تُزال/تُحوَّل: مخطّط إن كان القلعُ نفسه ما زال خطة. */
function extractionStatusUnderImplant(num) {
  var tn = String(num);
  var pl = (sessions || []).some(function(x){
    return x && (x.status || 'completed') === 'planned' && String(x.tooth_num || '') === tn && isExtractionKey(sessionTreatmentKey(x));
  });
  return pl ? 'planned' : 'completed';
}
function openImplantAltBridgePicker(n) {
  _implantAlt = null; _altBridge = null;
  if (!isImplant(n) || !implantRowsAllPlanned(n) || isPrimaryTooth(n)) { showToast('⚠️ الجسر البديل متاح لزرعةٍ مخطّطة على سنٍّ دائم فقط'); return; }
  var bridges = TREATMENTS.filter(function(t){ return t.is_active !== false && (t.target_part || 'crown') === 'bridge'; });
  var c = document.getElementById('toothOptsContainer');
  var tabs = document.getElementById('txTabs');
  if (!c) return;
  if (tabs) tabs.innerHTML = '';
  var head = '<div style="grid-column:1/-1;width:100%;padding:8px 10px;margin-bottom:6px;border:1px dashed var(--blue);border-radius:10px;font-size:12.5px;color:var(--text2);line-height:1.7;">'
    + '🔀 <b style="color:var(--blue);">جسر بديل للزرعة</b> — السن ' + toothRef(n) + '.<br>يُرسم الجسرُ على المخطط وتبقى الزرعةُ خياراً آخر بخطة العلاج (أ/ب) يظهر بتلميح السن؛ '
    + 'اعتمادُ الزرعة لاحقاً يعيد رسمها ويحذف الجسر.</div>';
  if (!bridges.length) { c.innerHTML = head + '<div style="padding:16px;text-align:center;color:var(--text2);font-size:13px;">لا يوجد جسرٌ مفعَّل بقائمة العلاجات.</div>'; return; }
  _implantAlt = { tooth: parseInt(n, 10) };
  currentTooth = n;
  var html = '<div style="grid-column:1/-1;width:100%;font-size:12px;font-weight:800;color:var(--text2);margin:6px 0 2px;">🌉 نوع الجسر</div>';
  for (var j = 0; j < bridges.length; j++) html += txButtonHtml(bridges[j]);
  c.innerHTML = head + html;
}
/* الخطوة الثانية: الحالةُ «مخطّط» قسراً (بديلٌ بالخطة)، بلا زر مخبر. */
function implantAltStep2(label) {
  if (!_implantAlt) return;
  pickStatus('planned');
  var sp = document.getElementById('toothStatusPicker'); if (sp) sp.style.display = 'none';
  var lb = document.getElementById('toothLabBtn'); if (lb) lb.style.display = 'none';
  var ti = document.getElementById('toothStep2Title');
  if (ti) ti.textContent = '🔀 ' + label + ' — جسر بديل (مخطّط) للزرعة مكان السن ' + _implantAlt.tooth;
}
/* تحويلُ صفوف الزرعة المخطّطة إلى صفّ قلع (القاعدة + الذاكرة). يعيد نسخةً للاستعادة أو null عند الفشل. */
async function _implantAltToExtraction(num) {
  var tn = String(num), before = JSON.parse(JSON.stringify(teethMap[tn] || {}));
  var st = extractionStatusUnderImplant(num);
  var d = await window.sb.from('teeth_status').delete()
    .eq('doctor_id', currentUser.id).eq('patient_id', patientId).eq('tooth_num', tn).neq('surface', 'DENTURE');   /* M202: محوُ السن لا يطال صفَّ الجهاز المتحرك (وحدتُه على أسنانٍ أخرى) */
  if (d.error) { console.warn('_implantAltToExtraction: wipe:', d.error); return null; }
  var r = await upsertTeethStatusWithFallback({
    doctor_id: currentUser.id, patient_id: patientId, tooth_num: tn, surface: 'WHOLE', treatment_key: 'extracted', status: st
  }, { onConflict: 'doctor_id,patient_id,tooth_num,surface' });
  if (r.error) { console.warn('_implantAltToExtraction: extracted row:', r.error); await _implantAltRestore(num, before); return null; }
  teethMap[tn] = { WHOLE: 'extracted', __status: { WHOLE: st } };
  return before;
}
async function _implantAltRestore(num, before) {
  var tn = String(num);
  await window.sb.from('teeth_status').delete().eq('doctor_id', currentUser.id).eq('patient_id', patientId).eq('tooth_num', tn).neq('surface', 'DENTURE');   /* M202 */
  for (var k in before) {
    if (k.charAt(0) === '_' || !before[k]) continue;
    var row = { doctor_id: currentUser.id, patient_id: patientId, tooth_num: tn, surface: k, treatment_key: before[k],
                status: (before.__status && before.__status[k]) || 'completed' };
    if (before.__unit && before.__unit[k]) row.unit_id = before.__unit[k];
    var w = await upsertTeethStatusWithFallback(row, { onConflict: 'doctor_id,patient_id,tooth_num,surface' });
    if (w.error) console.warn('_implantAltRestore:', w.error);
  }
  teethMap[tn] = before;
}
/* بعد رسم جسرٍ عادي: جلساتُ زرعةٍ مخطّطة على أسنان وحدته (زرعةٌ بقلعٍ مخطّط، أو زرعةٌ حُوّلت للتو)
   صارت بدائلَ له ⇒ وسمُ أ/ب (الأقدمُ أولاً؛ زرعاتُ الوحدة تتشارك خياراً). عرضيٌّ بحت. */
async function tagBridgeOverPendingImplants(newSess, unit) {
  if (!newSess || !unit || typeof planTagAltBridge !== 'function') return null;
  var imps = plannedAltImplantsForUnit(unit);
  if (!imps.length) return null;
  imps.sort(function(a, b){ return String(a.created_at || '').localeCompare(String(b.created_at || '')); });
  await planTagAltBridge(imps[0], [newSess].concat(plannedBridgeSessionsForUnit(unit).filter(function(x){ return x.id !== newSess.id; })), []);
  for (var i = 1; i < imps.length; i++) await planTagAltBridge(imps[i], [], [imps[0]]);
  return planOptOf(newSess);
}
/* الخطوة الثانية بوضع البديل: الحالةُ «مخطّط» قسراً، بلا شرائح وحدة ولا زر مخبر. */
function altBridgeStep2(label) {
  if (!_altBridge) return;
  pickStatus('planned');
  var sp = document.getElementById('toothStatusPicker'); if (sp) sp.style.display = 'none';
  var lb = document.getElementById('toothLabBtn'); if (lb) lb.style.display = 'none';
  var ch = document.getElementById('bridgeUnitRow'); if (ch) ch.style.display = 'none';
  var ti = document.getElementById('toothStep2Title');
  var _isImp = isImplantKey(pendingToothStatus);
  if (ti) ti.textContent = _isImp
    ? ('🔀 ' + label + ' — زرعة بديلة للجسر (مخطّط) مكان السن ' + toothRef(currentTooth))
    : ('🔀 ' + label + ' — جسر بديل (مخطّط) للأسنان ' + _altBridge.unit.join('، '));
}
/* مزامنةُ مفتاح المخطط لوحدةٍ مخطّطة مع جلسات جسرها الباقية: لو المفتاحُ المرسوم لم
   يعد له جلسةٌ مخطّطة وبقي بديلٌ ⇒ تُبدَّل صفوف الوحدة لمفتاح الباقي (preferKey أولاً).
   صفوفٌ مخطّطة حصراً، ونفس unit_id حصراً. لا بديل باقٍ ⇒ صفر مساس (السلوك السابق). */
async function bridgeChartResync(toothNumStr, preferKey) {
  var first = parseInt(String(toothNumStr || '').split(',')[0], 10);
  if (isNaN(first)) return false;
  var ctx = null, parts = String(toothNumStr).split(',');
  for (var i = 0; i < parts.length && !ctx; i++) ctx = altBridgeContext(parseInt(parts[i], 10));
  if (!ctx || !_sameToothSet(toothNumStr, ctx.unit)) return false;
  var left = plannedBridgeSessionsForUnit(ctx.unit);
  if (!left.length) {
    var done = doneBridgeSessionsForUnit(ctx.unit);        // M145-i: جسرٌ بديلٌ أُنجز من صفحة المواعيد
    if (done.length) return await _altChartToDoneBridge(ctx, sessionTreatmentKey(done[0]), done[0]);
    var imps = altImplantsForUnit(ctx.unit);               // مخطّطة أو منجزة
    if (!imps.length) return false;                       // لا بديل باقٍ ⇒ صفر مساس (السلوك السابق)
    return await _altChartToImplants(ctx, imps);
  }
  var keys = left.map(function(x){ return sessionTreatmentKey(x); });
  var target = (preferKey && keys.indexOf(preferKey) >= 0) ? preferKey
             : (keys.indexOf(ctx.key) >= 0 ? ctx.key : keys[0]);
  if (!target || target === ctx.key) return false;
  var u = await window.sb.from('teeth_status').update({ treatment_key: target })
    .eq('doctor_id', currentUser.id).eq('patient_id', patientId)
    .eq('unit_id', ctx.unitId).eq('status', 'planned').eq('treatment_key', ctx.key);
  if (u.error) { console.warn('bridgeChartResync:', u.error); return false; }
  for (var tk in teethMap) {
    var uu = teethMap[tk].__unit || {};
    for (var us in uu) { if (uu[us] === ctx.unitId && teethMap[tk][us] === ctx.key) teethMap[tk][us] = target; }
  }
  renderTeeth();
  return true;
}

/* M145-e: لم يبقَ للوحدة جسرٌ مخطّط وبقيت زرعةٌ بديلة ⇒ المخطط يتبع: تُحذف صفوف الجسر المخطّطة
   (نفس unit_id حصراً — صفّ القلع WHOLE='extracted' لا يُمَسّ هنا)، ثم يُكتب صفّ الزرعة المخطّطة
   على كل موقع بمرآةٍ حرفية لحفظ الزرعة العادي: مسحُ صفوف السن ثم WHOLE=مفتاح الزرعة. */
/* M145-k: حذفُ جلسة جسرٍ مخطّط من جدول الجلسات **بلا أي بديل باقٍ** كان يترك رسمه مخطّطاً بلا جلسة
   (الإزالةُ كانت بزر «إزالة الجسر» وحده) — وكذلك اعتمادُ خيارٍ لا جسر فيه. الآن يُزال رسمُ الوحدة بمرآة
   ما يفعله الزر لوحدةٍ ذات معرّف: حذفُ صفوف الجسر وحدها، والأسنانُ المقلوعة تبقى مقلوعة. شروطٌ صارمة كلها:
   الجلسة مخطّطة ومفتاحها جسر · الوحدة المرسومة **هي** هذه الجلسة (معرّفٌ واحد، أسنانُها = أسنانُ الجلسة، مفتاحها،
   حالتها «مخطّط») · لا جلسة جسرٍ أخرى (مخطّطة أو منجزة) على الأسنان نفسها · وإلا صفر مساس كما كان. */
/* 23/12/2026 (بلاغُ المالك: «أمحي الجلسة وتضل مرسومة»): الشروطُ نفسُها صارت مسنداً يقرؤه المخطّطُ والمنجز — الرسمُ بحالة الجلسة المحذوفة
   حصراً. يعيد { uid, key, st, teeth } أو null. */
function bridgeDrawingOfDeletedSession(sess) {
  if (!sess || String(sess.tooth_num || '').indexOf(',') === -1) return null;
  var key = sessionTreatmentKey(sess), want = sess.status || 'completed';
  if (!key || !isBridgeKey(key) || (want !== 'planned' && want !== 'completed')) return null;
  var teeth = String(sess.tooth_num).split(',').map(function(v){ return parseInt(v, 10); }).filter(function(v){ return !isNaN(v); });
  /* مراجعة 23/12/2026: الوحدةُ قد تنقص سناً (دعامةٌ قُلعت بعد التركيب · دعامةٌ أخذها جسرٌ مجاور) فكان رسمُها يعلق بلا جلسة ⇒ يكفي أن تقع كلُّ
     صفوفها ضمن أسنان الجلسة. وجسرٌ قديم بلا معرّف وحدة ('') يُقبل كاملاً على أسنانه وفيه دمية —
     المنجزُ وحده (بعد سؤال)؛ المخطّطُ القديم لا يُمحى تلقائياً. */
  var groups = {}, bad = {};
  Object.keys(teethMap).forEach(function(tk){
    var sm = teethMap[tk], t = parseInt(tk, 10);
    for (var sf in sm) {
      if (sf.charAt(0) === '_' || !isBridgeKey(sm[sf])) continue;
      var u = (sm.__unit || {})[sf] || '';
      if (!u && teeth.indexOf(t) < 0) continue;   /* بلا معرّف: صفوفُ أسنان الجلسة وحدها تعنينا */
      if (teeth.indexOf(t) < 0 || sm[sf] !== key || ((sm.__status || {})[sf] || 'completed') !== want) { bad[u] = 1; continue; }
      (groups[u] = groups[u] || []).push([t, sf]);
    }
  });
  var others = (sessions || []).filter(function(x){
    if (!x || x.id === sess.id || String(x.tooth_num || '').indexOf(',') === -1 || !isBridgeKey(sessionTreatmentKey(x))) return false;
    var st = x.status || 'completed'; return st === 'planned' || st === 'completed';
  });
  /* جلسةُ جسرٍ أخرى على الأسنان نفسها تملك الرسم (كما كان) */
  if (others.some(function(x){ return _sameToothSet(x.tooth_num, teeth); })) return null;
  var free = Object.keys(groups).filter(function(u){
    if (bad[u]) return false;
    var gt = groups[u].map(function(r){ return r[0]; }), has = function(x, t){ return String(x.tooth_num).split(',').some(function(v){ return parseInt(v, 10) === t; }); };
    if (!u) return want === 'completed' && teeth.every(function(t){ return gt.indexOf(t) >= 0; }) && groups[u].some(function(r){ return r[1] === 'PONTIC'; })
      && !others.some(function(x){ return gt.some(function(t){ return has(x, t); }); });
    /* أسنانُ الجلسة كلُّها مرسومة ⇒ الرسمُ لها؛ ناقصةٌ ⇒ إلا إن غطّت جلسةُ جسرٍ أخرى الباقي (حُفظ الجسرُ من جديد أضيق) */
    return teeth.every(function(t){ return gt.indexOf(t) >= 0; }) || !others.some(function(x){ return gt.every(function(t){ return has(x, t); }); });
  });
  if (free.length !== 1) return null;
  return { uid: free[0], rows: groups[free[0]], key: key, st: want, teeth: teeth };
}
async function bridgeDrawingRemoveForDeletedSession(sess) {
  var dr = bridgeDrawingOfDeletedSession(sess);
  if (!dr) return false;
  var back = [];
  var q = window.sb.from('teeth_status').delete()
    .eq('doctor_id', currentUser.id).eq('patient_id', patientId).eq('status', dr.st).eq('treatment_key', dr.key).neq('surface', 'DENTURE');
  var d = await (dr.uid ? q.eq('unit_id', dr.uid) : q.is('unit_id', null).in('tooth_num', dr.teeth.map(String)));
  if (d.error) { console.warn('bridgeDrawingRemoveForDeletedSession:', d.error); return false; }
  for (var ri = 0; ri < dr.rows.length; ri++) {
    var tk2 = String(dr.rows[ri][0]), s3 = dr.rows[ri][1], sm2 = teethMap[tk2]; if (!sm2) continue;
    if (dxOf(tk2, s3).length) back.push([tk2, s3, dxOf(tk2, s3)]);   /* حالاتٌ حملتها الدعامة (v609) تعود — كحذف التاج */
    delete sm2[s3];
    if (sm2.__status) delete sm2.__status[s3];
    if (sm2.__review) delete sm2.__review[s3];
    if (sm2.__unit) delete sm2.__unit[s3];
    if (sm2.__unit && !Object.keys(sm2.__unit).length) delete sm2.__unit;
    if (sm2.__status && !Object.keys(sm2.__status).length) delete sm2.__status;
    if (!Object.keys(sm2).length) delete teethMap[tk2];
  }
  for (var bk = 0; bk < back.length; bk++) await dxRestoreAfterRemoval(back[bk][0], back[bk][1], back[bk][2]);
  renderTeeth();
  return true;
}
/* حافظُ المسافة: صفوفُ SPACER التي تمثّل الجلسةَ المحذوفة — علاجُها وحالتُها، ولا جلسةَ حافظٍ باقيةً تشمل السن */
function spacerDrawingOfDeletedSession(sess) {
  var key = sess ? sessionTreatmentKey(sess) : null, st = (sess && sess.status) || 'completed';
  if (!key || !isSpacerKey(key) || (sess.surface || '') !== 'SPACER') return [];
  return String(sess.tooth_num || '').split(',').map(function(v){ return parseInt(v, 10); }).filter(function(t){
    var sm = teethMap[String(t)];
    if (!sm || sm.SPACER !== key || ((sm.__status && sm.__status.SPACER) || 'completed') !== st) return false;
    return !(sessions || []).some(function(x){
      return x && x.id !== sess.id && isSpacerKey(sessionTreatmentKey(x)) && (x.status === 'planned' || (x.status || 'completed') === 'completed')
        && String(x.tooth_num || '').split(',').indexOf(String(t)) > -1;
    });
  });
}
/* الصفُّ على سطح الجلسة المحذوفة يمثّل علاجاً آخر (دعامةُ جسرٍ تحت جلسة أشعة · قلعٌ «موجود» · علاجٌ «موجود مسبقاً» سُجّل بعدها)
   ⇒ لا يُمحى بحذفها. مجهولُ المفتاح (جلسةٌ حرة · علاجٌ حُذف من القائمة) ⇒ false = السلوكُ السابق. */
function rowIsAnotherTreatment(sess, rowKey) {
  var k = sessionTreatmentKey(sess), t = getTreatment(k), rt = rowKey ? getTreatment(rowKey) : null;
  if (!t || !rowKey || rowKey === k || rowKey === sess.treatment_key) return false;
  if (!rt) return txNoChart(t);
  return !(isExtractionKey(k) && isExtractionKey(rowKey)) && rt.name !== t.name;
}
/* مراجعة 23/12/2026: حُذفت المنجزةُ وبقيت على الأسنان نفسها جلسةٌ **مخطّطة** (جسرٌ بديل · حافظٌ سُجّل مرتين) ⇒ المخطط يتبع الباقية كعلاج السن
   الواحد (v260) بدل أن يعرض «منجزاً» لا جلسةَ له. يعيد true إن تبدّل الرسم. */
async function unitDrawingFollowPlanned(sess) {
  if (!sess || (sess.status || 'completed') !== 'completed' || String(sess.tooth_num || '').indexOf(',') === -1) return false;
  var key = sessionTreatmentKey(sess), isB = !!key && isBridgeKey(key);
  if (!isB && !(key && isSpacerKey(key) && sess.surface === 'SPACER')) return false;
  var same = (sessions || []).filter(function(x){ var k = x && sessionTreatmentKey(x);
    return x && x.id !== sess.id && !!k && (isB ? isBridgeKey(k) : isSpacerKey(k)) && _sameToothSet(x.tooth_num, String(sess.tooth_num).split(',').map(Number)); });
  if (!same.length || same.some(function(x){ return (x.status || 'completed') === 'completed'; })) return false;
  var to = same.filter(function(x){ return x.status === 'planned'; })[0]; if (!to) return false;
  var nk = sessionTreatmentKey(to), teeth = String(sess.tooth_num).split(','), rows = [], unit = null, ok = true;
  teeth.forEach(function(t){ var sm = teethMap[t] || {}, n = 0;
    for (var sf in sm) { if (sf.charAt(0) === '_' || (isB ? !isBridgeKey(sm[sf]) : sf !== 'SPACER')) continue;
      var u = (sm.__unit || {})[sf] || ''; if (sm[sf] !== key || ((sm.__status || {})[sf] || 'completed') !== 'completed' || (unit !== null && u !== unit)) { ok = false; continue; }
      unit = u; n++; rows.push([t, sf]); }
    if (!n) ok = false; });
  if (!ok) return false;
  var q = window.sb.from('teeth_status').update({ treatment_key: nk, status: 'planned', review_at: null })
    .eq('doctor_id', currentUser.id).eq('patient_id', patientId).eq('status', 'completed').eq('treatment_key', key).neq('surface', 'DENTURE').in('tooth_num', teeth);
  var r = await (unit ? q.eq('unit_id', unit) : (isB ? q.is('unit_id', null) : q.eq('surface', 'SPACER')));
  if (r.error) { console.warn('unitDrawingFollowPlanned:', r.error); return false; }
  rows.forEach(function(x){ var sm = teethMap[x[0]]; sm[x[1]] = nk; (sm.__status = sm.__status || {})[x[1]] = 'planned'; if (sm.__review) delete sm.__review[x[1]]; });
  renderTeeth();
  return true;
}
/* حُذفت جلسةٌ **منجزة** لعلاجٍ يمتدّ على أسنان (جسر · حافظ مسافة · جهاز متحرك) ورسمُها باقٍ ⇒ سؤالٌ صريح: قد يكون التعويضُ بفم
   المريض فعلاً (الجلسةُ قرارٌ ماليّ) أو سُجّل خطأً. يعيد '' (لا رسمَ لها) · 'kept' · 'removed' · 'failed'. */
async function askRemoveDrawingOfDeletedSession(sess) {
  if (!sess || (sess.status || 'completed') !== 'completed') return '';
  var br = bridgeDrawingOfDeletedSession(sess), sp = br ? [] : spacerDrawingOfDeletedSession(sess);
  var dn = (!br && !sp.length && window.SyDenture && window.SyDenture.drawnOfSession) ? window.SyDenture.drawnOfSession(sess) : [];
  var teeth = br ? br.teeth : (sp.length ? sp : dn);
  if (!teeth.length) return '';
  var gone = teeth.some(function(t){ return isExtracted(t); });
  if (!await SyDialog.confirm({ title: 'الرسم على المخطط',
      message: 'حُذفت الجلسة. هل تريد إزالة رسم «' + (sess.type || 'العلاج') + '»' + (teeth.length > 6 ? '' : ' عن الأسنان ' + teeth.join('، ')) + ' أيضاً؟\n\n'
        + 'أزِله إن سُجّلت الجلسة بالخطأ، وأبقِه إن كان موجوداً فعلاً بفم المريض.'
        + (gone ? '\nالأسنان المقلوعة تبقى مقلوعة.' : ''),
      confirmText: 'أزِل الرسم', cancelText: 'أبقِه', danger: true })) return 'kept';
  var ok = false;
  try {
    ok = br ? await bridgeDrawingRemoveForDeletedSession(sess)
      : (sp.length ? !(await clearSpacerRows(sp)) : await window.SyDenture.removeDrawingOfSession(sess));
    /* زرعةٌ بديلة مخطّطة مكان السن المقلوع تأخذ الرسم — كزرّ «إزالة الجسر» (M145-m) */
    var imps = (ok && br) ? altImplantsForUnit(br.teeth) : [];
    if (imps.length) await _altChartToImplants({ unitId: null }, imps);
  } catch (e) { console.warn('askRemoveDrawingOfDeletedSession:', e); }
  return ok ? 'removed' : 'failed';
}
async function _altChartToDoneBridge(ctx, key, sess) {
  var patch = { treatment_key: key, status: 'completed', review_at: null };
  if (sess && sess.provider_id) patch.provider_id = sess.provider_id;
  var u = await window.sb.from('teeth_status').update(patch)
    .eq('doctor_id', currentUser.id).eq('patient_id', patientId)
    .eq('unit_id', ctx.unitId).eq('status', 'planned');
  if (u.error) { console.warn('_altChartToDoneBridge:', u.error); return false; }
  for (var tk in teethMap) {
    var uu = teethMap[tk].__unit || {};
    for (var us in uu) {
      if (uu[us] !== ctx.unitId || ((teethMap[tk].__status && teethMap[tk].__status[us]) || 'completed') !== 'planned') continue;
      teethMap[tk][us] = key;
      teethMap[tk].__status[us] = 'completed';
      if (teethMap[tk].__review) delete teethMap[tk].__review[us];
    }
  }
  renderTeeth();
  return true;
}
async function _altChartToImplants(ctx, imps) {
  /* M145-m: بلا معرّف وحدة (زر «إزالة الجسر» أزال صفوف الجسر مسبقاً، أو جسرٌ قديم) ⇒ تُكتب الزرعات وحدها */
  if (ctx.unitId) {
  var d = await window.sb.from('teeth_status').delete()
    .eq('doctor_id', currentUser.id).eq('patient_id', patientId)
    .eq('unit_id', ctx.unitId).eq('status', 'planned');
  if (d.error) { console.warn('_altChartToImplants: bridge rows:', d.error); return false; }
  }
  if (ctx.unitId) for (var tk in teethMap) {
    var uu = teethMap[tk].__unit || {};
    for (var us in uu) {
      if (uu[us] !== ctx.unitId) continue;
      delete teethMap[tk][us];
      if (teethMap[tk].__status) delete teethMap[tk].__status[us];
      delete uu[us];
    }
    if (teethMap[tk].__unit && !Object.keys(teethMap[tk].__unit).length) delete teethMap[tk].__unit;
  }
  for (var i = 0; i < imps.length; i++) {
    var x = imps[i], tn = String(parseInt(x.tooth_num, 10)), key = sessionTreatmentKey(x);
    /* v600: قلعُ هذا الموقع ما زال مخطّطاً ⇒ الزرعةُ المخطّطة تبقى جلسةَ خطة (لا مسحَ لصفّ القلع ولا لعلاجات السن) */
    if (x.status !== 'completed' && isExtractionPlanned(tn)) continue;
    var w = await window.sb.from('teeth_status').delete()
      .eq('doctor_id', currentUser.id).eq('patient_id', patientId).eq('tooth_num', tn).neq('surface', 'DENTURE');   /* M202 */
    if (w.error) { console.warn('_altChartToImplants: pre-wipe:', w.error); continue; }
    var r = await upsertTeethStatusWithFallback({
      doctor_id: currentUser.id, patient_id: patientId, tooth_num: tn, surface: 'WHOLE',
      treatment_key: key, status: (x.status === 'completed' ? 'completed' : 'planned'), provider_id: x.provider_id || null
    }, { onConflict: 'doctor_id,patient_id,tooth_num,surface' });
    if (r.error) { console.warn('_altChartToImplants: implant row:', r.error); continue; }
    teethMap[tn] = { WHOLE: key, __status: { WHOLE: (x.status === 'completed' ? 'completed' : 'planned') } };   /* M145-i */
  }
  renderTeeth();
  return true;
}

function toothUnitId(num) {
  var u = (teethMap[String(num)] || {}).__unit;
  if (!u) return null;
  for (var s in u) { if (u[s]) return u[s]; }
  return null;
}
/* M85: can `num` serve as a bridge retainer? (present, natural, permanent) */
function isEligibleAbutment(num) {
  return num != null && !isExtracted(num) && !isImplant(num) && !isPrimaryTooth(num);
}
/* 23/12/2026: هل `num` من جسرٍ آخر غير الجسر الذي عليه `gapTooth`؟ التمديدُ يقف عنده: صفُّ الدعامة واحدٌ للسن،
   فأخذُه لوحدةٍ جديدة ينزعه من جسره. إعادةُ حفظ الجسر نفسه (المعرّفُ نفسه، أو الجريانُ القديم نفسه بلا معرّف) ليست «آخر». */
function bridgeUnitIdOf(num) {   /* معرّفُ وحدة الجسر وحدها — لا الجهاز المتحرك على السن نفسه (DENTURE له معرّفه) */
  var sm = teethMap[String(num)] || {}, u = sm.__unit || {};
  for (var s in u) { if (u[s] && isBridgeKey(sm[s])) return u[s]; }
  return null;
}
function isOtherBridgeTooth(num, gapTooth) {
  if (!isBridgeTooth(num)) return false;
  if (!isBridgeTooth(gapTooth)) return true;
  var a = bridgeUnitIdOf(num), b = bridgeUnitIdOf(gapTooth);
  if (a || b) return a !== b;
  return legacyBridgeUnitOf(gapTooth).indexOf(num) < 0;
}
/* 23/12/2026 (قرار المالك): دعامةُ جسرٍ مسجَّل لا تحمل جسراً ثانياً — صفُّ الدعامة واحدٌ للسن، فحفظُ الجديد كان ينزعها من القديم، وإزالةُ
   الجديد بعده تترك القديمَ بلا دعامة. يرجع {tooth, unit} لأول دعامةٍ أساسية من جسرٍ آخر، أو null. (التحديدُ المتعدد يرفضها ببابه.) */
function bridgeSharedAbutment(gapTooth) {
  var ab = findBridgeAbutments(gapTooth, true), t = [ab.mesial, ab.distal].filter(function (x) { return x != null && isOtherBridgeTooth(x, gapTooth); })[0];
  if (t == null) return null;
  var id = bridgeUnitIdOf(t), arch = archOf(t);
  return { tooth: t, unit: id ? arch.filter(function (x) { return bridgeUnitIdOf(x) === id; }) : legacyBridgeUnitOf(t) };
}
/* ج2: زرعةٌ ملاصقة للفجوة لا تحمل جسراً ⇒ سببُها ('' = لا مانع من جهة الزرعات) */
function bridgeImplantRefusal(gapTooth) {
  var arch = archOf(gapTooth), i0 = arch.indexOf(gapTooth), why = '';
  if (i0 < 0) return '';
  [-1, 1].forEach(function (d) {
    for (var k = i0 + d; k >= 0 && k < arch.length && !why; k += d) {
      if (isExtracted(arch[k])) continue;
      if (isImplant(arch[k])) why = implantRetainerWhy(arch[k]);
      break;
    }
  });
  return why;
}
function bridgeSharedMsg(sh) {
  return 'السن ' + toothRef(sh.tooth) + ' دعامة لجسر مسجّل (' + sh.unit.join('-') + ') — أزل ذلك الجسر من نافذة سنّه، ثم سجّل جسراً واحداً يشمل الفجوتين';
}
/* 23/12/2026 (طلب المالك: «عم يضيف فقط ثلاث دعامات… في حالات بكون في أكثر»): خطوةُ تمديدٍ واحدة خارج الموضع endIdx —
   الدعامةُ التالية، ومعها ما قبلها من أسنانٍ مفقودة (فجوةٌ أخرى بالجسر نفسه ⇒ دمى، والسنُّ بينهما دعامةٌ وسطية).
   ترجع الأسنانَ المضافة من الأقرب للأبعد وآخرُها الدعامة، أو null: طرفُ القوس · زرعة · سن لبني · سنٌّ من جسرٍ آخر. */
function bridgeStep(arch, endIdx, dir, gapTooth) {
  var add = [];
  for (var k = endIdx + dir; k >= 0 && k < arch.length; k += dir) {
    var n = arch[k];
    if ((isImplant(n) && implantRetainerWhy(n)) || isPrimaryTooth(n) || isOtherBridgeTooth(n, gapTooth)) return null;   /* ج2: الزرعةُ الصالحة دعامةٌ تالية */
    add.push(n);
    if (!isExtracted(n)) return add;
  }
  return null;
}
/* M85: single source of truth for the (possibly extended) bridge unit.
   Starts from the derived abutments of the gap and takes pendingBridgeExtra
   steps outward per side (bridgeStep: one more retainer, plus the missing
   teeth before it, if any) — no fixed limit, the arch itself decides.
   Walks the ACTIVE arch, so a primary tooth standing at a position stops it.
   Returns { unit:[...], mesialExtra:[...], distalExtra:[...],
     nextMesial:[...]|null, nextDistal:[...]|null }  (what one more step adds)
   — or null when the base abutments are missing (caller shows its own toast). */
function resolveBridgeUnit(gapTooth) {
  var abuts = findBridgeAbutments(gapTooth, true);
  if (!abuts.mesial || !abuts.distal) return null;
  if (isPrimaryTooth(gapTooth) || isPrimaryTooth(abuts.mesial) || isPrimaryTooth(abuts.distal)) return null;   // guard handles messaging
  var arch = archOf(gapTooth);
  var lo = arch.indexOf(abuts.mesial), hi = arch.indexOf(abuts.distal);   // findBridgeAbutments: mesial = the lower index
  if (lo < 0 || hi < 0) return null;
  function extend(endIdx, dir, want) {
    var got = [], i = endIdx, st;
    for (var c = 0; c < want && (st = bridgeStep(arch, i, dir, gapTooth)); c++) { got = got.concat(st); i += dir * st.length; }
    return { got: got, end: i, next: bridgeStep(arch, i, dir, gapTooth) };
  }
  var L = extend(lo, -1, pendingBridgeExtra.mesial), H = extend(hi, +1, pendingBridgeExtra.distal);
  /* ج3: الكابولي يبدأ بعد آخر دعامةٍ (بعد التمديد): مفقودٌ دائم ليس من جسرٍ آخر. next = السنُّ الذي تضيفه خطوةٌ أخرى (أو null) */
  function cant(endIdx, dir, want) {
    var got = [], i = endIdx;
    function free(k) { var n = arch[k]; return k >= 0 && k < arch.length && isExtracted(n) && !isImplant(n) && !isPrimaryTooth(n) && !isOtherBridgeTooth(n, gapTooth); }
    while (got.length < Math.min(want || 0, BRIDGE_CANT_MAX) && free(i + dir)) { i += dir; got.push(arch[i]); }
    return { got: got, end: i, next: (got.length < BRIDGE_CANT_MAX && free(i + dir)) ? arch[i + dir] : null };
  }
  function stepToImplant(nx) { return !!nx && isImplant(nx[nx.length - 1]); }
  var CL = cant(L.end, -1, pendingBridgeCant.mesial), CH = cant(H.end, +1, pendingBridgeCant.distal);
  return {
    unit: arch.slice(CL.end, CH.end + 1),
    mesialExtra: L.got, distalExtra: H.got,
    nextMesial: L.next, nextDistal: H.next,
    mesialCant: CL.got, distalCant: CH.got,
    /* طرفٌ دعامتُه التالية زرعة لا يُعرض عليه كابولي: الجسرُ يُمدّ إلى الزرعة (زرُّ الدعامة و«كل الزرعات») لا يُعلَّق قبلها */
    nextCantMesial: stepToImplant(L.next) ? null : CL.next, nextCantDistal: stepToImplant(H.next) ? null : CH.next
  };
}
/* فتحُ النافذة على فجوةٍ من جسرٍ مسجَّل يبدأ من مداه المسجَّل (دعاماتُه وفجواتُه) لا من الوحدة الأساسية ⇒ إعادةُ الحفظ
   لا تقصّ الجسرَ بصمت؛ و«−» يقصّه عن قصد. غيرُه يبدأ من الصفر. */
function bridgeExtraOf(gapTooth) {
  var keep = pendingBridgeExtra, keepC = pendingBridgeCant, x = { mesial: 0, distal: 0 };
  if (gapTooth == null || !isExtracted(gapTooth) || !isBridgeTooth(gapTooth)) return x;
  function own(next) { return !!next && next.every(function (t) { return isBridgeTooth(t) && !isOtherBridgeTooth(t, gapTooth); }); }
  pendingBridgeExtra = x; pendingBridgeCant = { mesial: 0, distal: 0 };
  for (var r = resolveBridgeUnit(gapTooth); r && (own(r.nextMesial) || own(r.nextDistal)); r = resolveBridgeUnit(gapTooth)) {
    if (own(r.nextMesial)) x.mesial++;
    if (own(r.nextDistal)) x.distal++;
  }
  pendingBridgeExtra = keep; pendingBridgeCant = keepC;
  return x;
}
/* ج3: كابوليُّ الجسر المسجَّل (بعد مداه extra) — إعادةُ الحفظ لا تقصّه بصمت */
function bridgeCantOf(gapTooth, extra) {
  var keep = pendingBridgeExtra, keepC = pendingBridgeCant, c = { mesial: 0, distal: 0 };
  if (gapTooth == null || !isExtracted(gapTooth) || !isBridgeTooth(gapTooth)) return c;
  function own(t) { return t != null && isBridgeTooth(t) && !isOtherBridgeTooth(t, gapTooth); }
  pendingBridgeExtra = extra || { mesial: 0, distal: 0 }; pendingBridgeCant = c;
  for (var r = resolveBridgeUnit(gapTooth); r && (own(r.nextCantMesial) || own(r.nextCantDistal)); r = resolveBridgeUnit(gapTooth)) {
    if (own(r.nextCantMesial)) c.mesial++;
    if (own(r.nextCantDistal)) c.distal++;
  }
  pendingBridgeExtra = keep; pendingBridgeCant = keepC;
  return c;
}
/* ج3: نصُّ تنبيه الكابولي لوحدةٍ محلولة ('' = بلا كابولي) */
function bridgeCantNote(res) {
  var c = (res && res.mesialCant || []).concat(res && res.distalCant || []);
  if (!c.length) return '';
  var two = (res.mesialCant.length > 1 || res.distalCant.length > 1);
  return (c.length === 1 ? 'السن ' + toothRef(c[0]) + ' كابولي — معلّق بلا دعامة بعده، وحمله على الدعامة الأخيرة'
      : 'الأسنان ' + c.map(toothRef).join('، ') + ' كابولية — معلّقة بلا دعامة بعدها، وحملها على الدعامة الأخيرة')
    + (two ? '. سنّان معلّقان بطرفٍ واحد حملٌ زائد' : '');
}
var pendingReviewMonths = 3;  // A: مراقبة → مراجعة بعد N أشهر (3|6|12|null). يُقرأ فقط عند status='condition'.
/* A: chip selection for the review interval (condition status only). */
function pickReviewMonths(m) {
  pendingReviewMonths = m;
  document.querySelectorAll('#condReviewPicker .status-opt').forEach(function(b){
    var v = b.getAttribute('data-rev');
    b.classList.toggle('selected', (m === null && v === '') || String(m) === v);
  });
}
/* A: resolve the review interval to a concrete date (yyyy-mm-dd) or null. */
function reviewDateFromMonths() {
  if (!pendingReviewMonths) return null;
  var d = new Date(); d.setMonth(d.getMonth() + pendingReviewMonths);
  return ppYmdLocal(d);
}
/* A: value for teeth_status.review_at on every user-status save — a real date only
   for 'condition'; explicit null otherwise so treating a tooth clears a stale watch. */
function _reviewAtVal() {
  /* v432: حالةُ المكتبة السريرية توثيقٌ دائم لا موعدُ مراجعة — شرائحُ المراجعة مخفيةٌ عنها
     (v430)، فكان يُكتب لها تاريخٌ لا يعرضه شيءٌ ولا يقرؤه البانر. الآن null صراحةً. */
  if (typeof isConditionKey === 'function' && isConditionKey(pendingToothStatus)) return null;
  return pendingTreatStatus === 'condition' ? reviewDateFromMonths() : null;
}
/* A: mirror the just-saved review_at into the in-memory teethMap so the banner
   stays accurate without a reload (e.g. re-saving a due watch as 'بلا'). */
function _syncReviewCache(n, s) {
  var v = _reviewAtVal(); n = String(n);
  if (!teethMap[n]) teethMap[n] = {};
  if (v) { if (!teethMap[n].__review) teethMap[n].__review = {}; teethMap[n].__review[s] = v; }
  else if (teethMap[n].__review) { delete teethMap[n].__review[s]; }
}
var pendingProviderId = null;  // Selected clinic doctor for this treatment
var pendingLabSessionId = null; // M79: ledger session the lab-order modal should link to (null = standalone order)
// M86-lab: when the lab-order modal is opened from a BATCH save, this holds one
// {session_id, tooth_num} entry per tooth → the save creates one lab order per
// tooth (OpenDental parity: the batch button repeats the logic per tooth).
// null / single entry ⇒ the classic single-order path runs byte-identically.
var pendingLabBatchUnits = null;
var CLINIC_DOCTORS = [];
var BUNDLE_ITEMS = [];

var STATUS_LABELS = {
  planned:          'مخطط',
  completed:        'منجز',
  existing_current: 'من عيادتنا',
  existing_other:   'من عيادة أخرى',
  existing:         'موجود مسبقاً',           // legacy: pre-migration rows
  referred:         'محوّل',
  condition:        'مراقبة'                  // Phase 3 Feature F: clinical watch only, no charge
};
/* ═══ سجلُّ المخطط ═══ كلُّ فعلٍ على المخطط بلا جلسة (تشخيص · حالة سريرية · موجود · مراقبة · فحص أولي · إزالة · تراجع) يُسجَّل بما تغيّر فعلاً:
   لقطةٌ قبل الفعل وبعده، والفرقُ هو السطر. لا فرقَ (إلغاءٌ أو فشل) ⇒ لا سطر. فعلٌ أضاف جلسةً ⇒ سطرُ «إضافة جلسة» يقوله. */
var CHART_LOG = {
  saveToothTreatment: ['chart.mark', 'تسجيل على المخطط'], saveToothAndOpenLab: ['chart.mark', 'تسجيل على المخطط'], supAdd: ['chart.mark', 'تسجيل على المخطط'],
  clearToothStatus: ['chart.remove', 'إزالة عن المخطط'], removeCondition: ['chart.remove', 'إزالة عن المخطط'], removeDxNote: ['chart.remove', 'إزالة ملاحظة'], removePost: ['chart.remove', 'إزالة وتد'],
  removeVeneer: ['chart.remove', 'إزالة فينير'], removeSocket: ['chart.remove', 'إزالة علاج موقع القلع'], undoExtraction: ['chart.remove', 'إزالة عن المخطط'], removeImplant: ['chart.remove', 'إزالة زرعة'],
  supRemove: ['chart.remove', 'إزالة سن زائد'], dentRemoveUnit: ['chart.remove', 'إزالة جهاز متحرك'],
  dentEdent: ['chart.edent', 'تسجيل درد'], dentEdentUndo: ['chart.edent', 'تراجع عن تسجيل الدرد'],
  examStamp: ['chart.exam', 'فحص أولي'], examUndo: ['chart.exam', 'تراجع بالفحص الأولي'],
  watchEnd: ['chart.watch', 'إنهاء مراقبة'], watchRenew: ['chart.watch', 'مراجعة اليوم وتجديد المراقبة']
};
function chartLogSnap() {
  var o = {}, put = function (tn, sf, k, s, r) { o[tn + '|' + sf] = JSON.stringify([k, s || '', r || '']); };
  Object.keys(teethMap || {}).forEach(function (tn) {
    var m = teethMap[tn] || {};
    Object.keys(m).forEach(function (sf) { if (sf.charAt(0) !== '_' && m[sf]) put(tn, sf, m[sf], (m.__status && m.__status[sf]) || 'completed', m.__review && m.__review[sf]); });
  });
  Object.keys(window.teethDx || {}).forEach(function (tn) { Object.keys(window.teethDx[tn] || {}).forEach(function (sf) { put(tn, sf + '#dx', window.teethDx[tn][sf]); }); });
  if (typeof dentureMap !== 'undefined') Object.keys(dentureMap).forEach(function (tn) { if (dentureMap[tn]) put(tn, 'DENTURE', dentureMap[tn].key, dentureMap[tn].st); });
  Object.keys(supMap || {}).forEach(function (tn) { put(tn, 'SUP', 'sup'); });
  return o;
}
function chartLogSite(tn, sf) {
  if (sf === 'DENTURE' || sf === 'SUP' || sf === 'WHOLE' || sf === COND_SURFACE) return '';
  return ' (' + (isRootCode(sf) ? rootAreaLabelFor(sf, tn) : surfLabelFor(sf, tn)) + ')';
}
function chartLogText(tn, sf, raw) {
  var v = JSON.parse(raw), k = v[0], t;
  if (sf === 'SUP') return 'سن زائد';
  if (/#dx$/.test(sf)) return 'ملاحظة/تشخيص: ' + dxNames(tn, sf.slice(0, -3), dxPairs(k));
  t = getTreatment(k);
  return (t ? t.name : isExtractionKey(k) ? 'قلع' : k) + (isConditionKey(k) ? '' : ' — ' + (STATUS_LABELS[v[1]] || v[1])) + (v[2] ? ' حتى \u2068' + fmtDNum(v[2]) + '\u2069' : '');
}
var _chartLogPartial = false;   /* كتابةٌ من وحدةٍ فشلت أثناء الفعل (persistSpecialTreatment) */
function chartLogBegin(name) {
  if (!CHART_LOG[name] || !window.logAudit || window.__draftMode || window.__historyMode) return null;
  _chartLogPartial = false;
  try {
    var ids = {}; (sessions || []).forEach(function (s) { if (s) ids[s.id] = 1; });
    return { name: name, pid: patientId, pname: (patient && patient.name) || '', snap: chartLogSnap(), ids: ids };
  } catch (e) { console.warn('chart log:', e); return null; }
}
function chartLogEnd(t, partial) {
  if (!t || t.pid !== patientId) return;
  try {
    var kind = CHART_LOG[t.name];
    if (kind[0] === 'chart.mark' && (sessions || []).some(function (s) { return s && !t.ids[s.id]; })) return;
    var now = chartLogSnap(), all = {}, by = {}, order = [], list = [];
    Object.keys(t.snap).concat(Object.keys(now)).forEach(function (k) { if (t.snap[k] !== now[k]) all[k] = 1; });
    Object.keys(all).sort().forEach(function (k) {
      var i = k.indexOf('|'), tn = k.slice(0, i), sf = k.slice(i + 1), a = t.snap[k] ? chartLogText(tn, sf, t.snap[k]) : '', b = now[k] ? chartLogText(tn, sf, now[k]) : '';
      if (a === b) return;
      var txt = chartLogSite(tn, sf.replace('#dx', '')) + ': ' + (!a ? b : !b ? 'أُزيل ' + a : '\u2068' + a + '\u2069 ← \u2068' + b + '\u2069');
      if (!by[txt]) { by[txt] = []; order.push(txt); }
      by[txt].push(tn); list.push({ tooth: tn, surface: sf, from: a || null, to: b || null });
    });
    if (!list.length) return;
    var lines = order.slice(0, 12).map(function (x) { return (by[x].length > 1 ? 'الأسنان ' : 'السن ') + by[x].map(toothRef).join('، ') + x; });
    window.logAudit(kind[0], { entityType: 'patient', entityId: t.pid, patientId: t.pid, patientName: t.pname,
      description: kind[1] + ' — ' + lines.join(' · ') + (order.length > 12 ? ' · و' + (order.length - 12) + ' غيرها' : '') + ((partial || _chartLogPartial) ? ' (لم يُحفظ كاملاً)' : ''),
      newValue: { changes: list.slice(0, 60) } });
  } catch (e) { console.warn('chart log:', e); }
}
var STATUS_COLORS = {
  planned:          '#ef4444',
  completed:        '#3b82f6',
  existing_current: '#0ea5e9',                 // sky blue: our practice's historical work
  existing_other:   '#9ca3af',                 // grey: external clinic's work
  existing:         '#9ca3af',                 // legacy: pre-migration rows
  referred:         '#f59e0b',
  condition:        '#6b7280'                  // Phase 3 Feature F: darker grey to differentiate from existing_other
};
/* v352: the same statuses as unified badge tones (timeline/list badges). STATUS_COLORS stays the
   chart palette — the chart keeps its own colours in both themes. */
var STATUS_TONES = {
  planned: 'red', completed: 'blue', existing_current: 'green', existing_other: 'gray',
  existing: 'gray', referred: 'yellow', condition: 'gray'
};

/* Detect "check constraint" errors on teeth_status.status / ledger_sessions.status
   so we can gracefully fall back to legacy 'existing' when the EC/EO migration
   hasn't been applied to the DB yet. Same pattern used for appointments_status_check
   in appointments.html (Gaps 1+5). */
function isStatusConstraintError(err) {
  if (!err) return false;
  var msg = (err.message || '') + ' ' + (err.code || '');
  return /check constraint|23514|teeth_status_status_check|ledger_sessions_status_check/i.test(msg);
}

/* Map new EC/EO statuses to legacy 'existing' for pre-migration DBs.
   Anything else passes through unchanged. */
function downgradeStatusForLegacy(s) {
  if (s === 'existing_current' || s === 'existing_other') return 'existing';
  return s;
}

/* Tracks whether we've already warned the user about the missing EC/EO migration,
   so the toast fires only once per page session. */
var ecEoMigrationWarned = false;
/* M85 mirror of the same pattern: the unit_id fallback used to be console-only,
   so a missing Migration 85 saved bridges without unit membership silently —
   later removal then split at touching retainers (orphaned secondary abutments).
   One visible toast per page session closes that gap. */
var unitIdMigrationWarned = false;
function warnUnitIdMigrationOnce() {
  if (unitIdMigrationWarned) return;
  unitIdMigrationWarned = true;
  showToast('⚠️ يلزم تطبيق Migration 85 — حُفظ الجسر بدون معرّف الوحدة (إزالة الوحدات الطويلة قد لا تكتمل)');
  console.warn('Migration 85 (teeth_status.unit_id) not applied yet — saving bridge rows without unit id.\nRun migrations/85_bridge_unit_id.sql in the SQL Editor.');
}
function warnEcEoMigrationOnce() {
  if (ecEoMigrationWarned) return;
  ecEoMigrationWarned = true;
  showToast('⚠️ تم الحفظ كـ "موجود مسبقاً" — يلزم ترقية قاعدة البيانات لتمييز EC/EO');
  console.warn(
    "Status 'existing_current'/'existing_other' rejected by DB constraint — falling back to legacy 'existing'. " +
    "Run migration:\n" +
    "ALTER TABLE teeth_status DROP CONSTRAINT IF EXISTS teeth_status_status_check;\n" +
    "ALTER TABLE teeth_status ADD CONSTRAINT teeth_status_status_check\n" +
    "  CHECK (status IN ('planned','completed','existing_current','existing_other','referred','condition'));\n" +
    "ALTER TABLE ledger_sessions DROP CONSTRAINT IF EXISTS ledger_sessions_status_check;\n" +
    "ALTER TABLE ledger_sessions ADD CONSTRAINT ledger_sessions_status_check\n" +
    "  CHECK (status IN ('planned','completed','existing_current','existing_other','referred','condition'));\n" +
    "UPDATE teeth_status SET status='existing_other' WHERE status='existing';\n" +
    "UPDATE ledger_sessions SET status='existing_other' WHERE status='existing';"
  );
}

/* Upsert a teeth_status row with automatic legacy fallback.
   If the DB rejects 'existing_current'/'existing_other' because the migration
   isn't applied yet, retry once with 'existing'. Returns the supabase result.
   Note: ledger_sessions inserts don't need a similar wrapper because their callers
   already guard with `if (pendingTreatStatus === 'completed' || 'planned')`, so
   existing_* statuses never reach the ledger insert path. */
async function _upsertTeethStatusRaw(row, opts) {
  var first = await window.sb.from('teeth_status').upsert(row, opts);
  if (first.error && isStatusConstraintError(first.error)
      && (row.status === 'existing_current' || row.status === 'existing_other')) {
    var legacyRow = Object.assign({}, row, { status: 'existing' });
    var retry = await window.sb.from('teeth_status').upsert(legacyRow, opts);
    if (!retry.error) warnEcEoMigrationOnce();
    return retry;
  }
  // Phase 3 Feature F: if 'condition' is rejected (DB pre-dates Gap 4 migration),
  // surface a clear migration warning to the user. We don't auto-rewrite to another
  // status because 'condition' has distinct clinical semantics — silently downgrading
  // to 'existing' would misrepresent the data.
  if (first.error && isStatusConstraintError(first.error) && row.status === 'condition') {
    showToast('⚠️ حالة "مراقبة" غير مدعومة بعد — يلزم تشغيل migration الـ EC/EO أولاً');
    console.warn(
      "Status 'condition' rejected by DB constraint. " +
      "Run migration:\n" +
      "ALTER TABLE teeth_status DROP CONSTRAINT IF EXISTS teeth_status_status_check;\n" +
      "ALTER TABLE teeth_status ADD CONSTRAINT teeth_status_status_check\n" +
      "  CHECK (status IN ('planned','completed','existing_current','existing_other','referred','condition'));"
    );
  }
  // M85: if the DB pre-dates the unit_id column, retry WITHOUT it (recursively, so
  // the review_at fallback below still gets its chance). Only unit precision is
  // lost — the bridge itself saves fine and deletion falls back to adjacency.
  // Message-based match (42703 / PGRST204 both name the column) so this branch
  // never steals a different column's error.
  if (first.error && Object.prototype.hasOwnProperty.call(row, 'unit_id')
      && String(first.error.message || '').indexOf('unit_id') !== -1) {
    warnUnitIdMigrationOnce();   // user-visible once — a silent console.warn let this slip live
    var noUnitRow = Object.assign({}, row); delete noUnitRow.unit_id;
    return await _upsertTeethStatusRaw(noUnitRow, opts);
  }
  // A (M74): if the DB pre-dates the review_at column, retry once without it so the
  // clinical save itself never fails — only the scheduled-review metadata is dropped.
  if (first.error && Object.prototype.hasOwnProperty.call(row, 'review_at')
      && (first.error.code === '42703' || String(first.error.message || '').indexOf('review_at') !== -1)) {
    console.warn("Migration 74 (teeth_status.review_at) not applied yet — saving without review date.");
    var noReviewRow = Object.assign({}, row); delete noReviewRow.review_at;
    return await window.sb.from('teeth_status').upsert(noReviewRow, opts);
  }
  return first;
}
/* v605: نقطةُ الاختناق لكل كتابات السطح — تعكس زنادَ M179 بالذاكرة (window.teethDx) بعد النجاح؛
   وقاعدةٌ أقدم بلا عمود dx_key ⇒ إعادةٌ بدونه (المركّبُ وحده يرسله). */
async function upsertTeethStatusWithFallback(row, opts) {
  var _tn = row && row.tooth_num != null ? String(row.tooth_num) : null;
  var _pm = _tn && typeof teethMap !== 'undefined' ? (teethMap[_tn] || {}) : {};
  var _pk = row ? (_pm[row.surface] || null) : null, _ps = row ? ((_pm.__status || {})[row.surface] || (_pk ? 'completed' : null)) : null;
  var res = await _upsertTeethStatusRaw(row, opts);
  if (res && res.error && row && row.dx_key && String(res.error.message || '').indexOf('dx_key') !== -1) {
    var _nd = Object.assign({}, row); delete _nd.dx_key;
    res = await _upsertTeethStatusRaw(_nd, opts);
    if (res && !res.error) row = _nd;
  }
  if (res && !res.error) { try { dxMirrorAfterWrite(row, _pk, _ps); } catch (e) { console.warn('dx mirror:', e); } }
  return res;
}
/* v801: صفٌّ كُتب للتوّ ضمن upsert جماعي ناجح (دفعةُ التحديد المتعدد بطلبٍ واحد) — المرآةُ بالذاكرة نفسُها التي
   يجريها upsertTeethStatusWithFallback بعد نجاحه، بالمفتاح والحالة السابقين كما هما قبل تحديث teethMap. */
function teethRowWrittenInBulk(row) {
  var _tn = String(row.tooth_num), _pm = (typeof teethMap !== 'undefined' ? (teethMap[_tn] || {}) : {});
  var _pk = _pm[row.surface] || null, _ps = (_pm.__status || {})[row.surface] || (_pk ? 'completed' : null);
  try { dxMirrorAfterWrite(row, _pk, _ps); } catch (e) { console.warn('dx mirror:', e); }
  return { error: null };
}

/* v430: قفلُ منتقي الحالة على «مراقبة» حين يكون المختارُ حالةً سريرية — والعكسُ يفكّه.
   الشرطُ الحاسم عند الكتابة لا بالواجهة (condNormalizePending)، وهذا للوضوح البصري. */
function condLockStatusPicker(on) {
  var picker = document.getElementById('toothStatusPicker');
  if (picker) picker.setAttribute('data-cond-lock', on ? '1' : '0');
  document.querySelectorAll('#toothStatusPicker .status-opt').forEach(function(b){
    var isCond = b.getAttribute('data-status') === 'condition';
    b.style.display = (on ? !isCond : (isCond && !!watchRefusal(pendingToothStatus, 'condition'))) ? 'none' : '';
  });
  if (!on && watchRefusal(pendingToothStatus, pendingTreatStatus)) pickStatus('completed');   /* «مراقبة» باقيةٌ من اختيارٍ سابق */
  condStep2Ui(on);   /* v612 */
  if (on) pickStatus('condition'); else plannedExtStatusUi();
}
/* v612 (بلاغ المالك بصورتين): الحالةُ السريرية توثيقٌ على المخطط لا جلسة — لا تكلفة ولا تاريخ ولا طبيب ولا
   ملاحظة/قالب/مساعد (لا شيءَ منها يُخزَّن للحالة)، والزرُّ «حفظ» لا «حفظ كجلسة». سمةٌ على الخطوة الثانية
   وCSS يخفي بـ!important فلا يتسرّب عرضٌ مضبوطٌ inline من مسارٍ آخر. */
function condStep2Ui(on) {
  var step = document.getElementById('toothStep2');
  if (step && step.setAttribute) { if (on) step.setAttribute('data-cond-ui', '1'); else if (step.removeAttribute) step.removeAttribute('data-cond-ui'); }
  var btn = document.querySelector ? document.querySelector('#toothFoot .btn-save-m') : null;
  if (btn) btn.textContent = on ? 'حفظ' : 'حفظ كجلسة';
}
/* «مراقبة» = أفحصه لاحقاً: لا معنى لها مع القلع (قرار المالك 22/12/2026: «بس عالقلع») — الزرعةُ والجسرُ القائمان يُراقَبان. '' = مقبولة */
function watchRefusal(key, status) {
  return (status === 'condition' && isExtractionKey(key)) ? '⏰ «مراقبة» لا تُسجَّل مع القلع' : '';
}
/* قرارُ المالك 23/12/2026 («كيف جسر مراقبة وتحتو لسا في سن؟ مو منطق»): ما يقوم مقامَ السن أو يعالج موقعَه (جسر · حافظ مسافة · علاجُ موقع القلع) لا
   يكون منجزاً ولا موجوداً ولا مراقَباً والسنُّ ما زال قائماً — فوق قلعٍ لم يُنجز يُضاف «مخطّطاً» فقط (قاعدةُ الزرعة v600 نفسُها). */
function siteTxKind(t) {   /* '' = لا يخصّه */
  if (!t) return '';
  if (t.target_part === 'bridge' || t.id === 'bridge') return 'الجسر';
  if (isSpacerTreatment(t)) return 'حافظ المسافة';
  if (t.target_part === 'implant' || t.id === 'implant') return '';   /* للزرعة رفضُها عند الإضافة (v600) — وإكمالُها أدناه */
  return t.post_extraction === true ? 'علاج موقع القلع' : '';
}
function openExtTeeth(teeth) { return (teeth || []).filter(function (n) { return n != null && isExtractionPlanned(n); }); }
function openExtPhrase(teeth) { return (teeth.length === 1 ? 'قلع السن ' : 'قلع الأسنان ') + teeth.map(toothRef).join('، ') + ' لم يُنجز بعد'; }
/* أسنانُ العلاج المختار: وحداتُ الدفعة · وحدةُ الجسر · فجوةُ الحافظ · السنُّ نفسه */
function siteTxTeeth(t) {
  if (window.__batchMode === true) { var o = []; (window.__batchApplySel || []).forEach(function (e) { o = o.concat(e.unit || [e.n]); }); return o; }
  if (currentTooth == null) return [];
  if (siteTxKind(t) === 'الجسر') { var r = resolveBridgeUnit(currentTooth); return r ? r.unit : [currentTooth]; }
  if (isSpacerTreatment(t)) return (findBridgeAbutments(currentTooth).gap || []).concat([currentTooth]).filter(function (n, i, a) { return a.indexOf(n) === i; });
  return [currentTooth];
}
function plannedExtRefusal(key, status, teeth) {   /* '' = مقبولة */
  if (status === 'planned') return '';
  var t = getTreatment(key), k = siteTxKind(t); if (!k) return '';
  var _tt = teeth || siteTxTeeth(t), open = openExtTeeth(_tt);
  if (open.length) return '🦷 ' + openExtPhrase(open) + ' — أنجزه أولاً، أو أضف ' + k + ' كعلاج «مخطّط»';
  /* ج2: جسرٌ منجز/موجود لا يُسجَّل فوق زرعةٍ ما زالت خطة */
  var _pi = (k === 'الجسر') ? plannedImplantsIn(_tt) : [];
  return _pi.length ? '🦴 ' + plannedImplantsPhrase(_pi) + ' — أنجز الزرعة أولاً، أو أضف الجسر كعلاج «مخطّط»' : '';
}
/* «إكمال» جلسةٍ مخطّطة: القلعُ أولاً */
function plannedExtCompleteWhy(sess) {
  var key = sessionTreatmentKey(sess), k = siteTxKind(getTreatment(key)) || (key && isImplantKey(key) ? 'الزرعة' : '');   /* مراجعة 23/12: والزرعةُ كانت تُنجز والسنُّ قائم */
  if (!k || !sess.tooth_num) return '';
  var _st = String(sess.tooth_num).split(',').map(function (v) { return parseInt(v, 10); }).filter(function (v) { return !isNaN(v); });
  var open = openExtTeeth(_st);
  if (open.length) return '🦷 ' + openExtPhrase(open) + ' — أنجز القلع أولاً ثم ' + k;
  /* ج2: جسرٌ دعامتُه زرعةٌ مخطّطة لا يُنجز قبلها (مرآتُه apptBridgeImplantBlock بصفحة المواعيد) */
  var _pi = (k === 'الجسر' && _st.length > 1) ? plannedImplantsIn(_st.filter(function (n) { return isImplantRetainer(n); })) : [];
  return _pi.length ? '🦴 ' + plannedImplantsPhrase(_pi) + ' — أنجز الزرعة أولاً ثم الجسر' : '';
}
/* خياراتُ الحالة بنافذة العلاج: المرفوضُ يُخفى، والباقي من اختيارٍ سابق يعود «مخطّطاً» ويُقال لماذا */
function plannedExtStatusUi() {
  document.querySelectorAll('#toothStatusPicker .status-opt').forEach(function (b) {
    var no = !!plannedExtRefusal(pendingToothStatus, b.getAttribute('data-status'));
    if (no) { b.style.display = 'none'; b.setAttribute('data-ext-open', '1'); }
    else if (b.getAttribute('data-ext-open')) { b.style.display = ''; b.removeAttribute('data-ext-open'); }
  });
  if (plannedExtRefusal(pendingToothStatus, pendingTreatStatus)) {
    var t = getTreatment(pendingToothStatus); pickStatus('planned');
    var _oxT = openExtTeeth(siteTxTeeth(t)), _piT = _oxT.length ? [] : plannedImplantsIn(siteTxTeeth(t));   /* ج2: السببُ زرعةٌ لم توضع لا قلعٌ لم يُنجز */
    showToast(_piT.length ? '🦴 ' + plannedImplantsPhrase(_piT) + ' — الجسر يُضاف «مخطّط» حتى توضع الزرعة'
      : '🦷 ' + openExtPhrase(_oxT) + ' — ' + siteTxKind(t) + ' يُضاف «مخطّط» حتى يُنجز القلع');
  }
}
/* حارسُ الكتابة: مفتاحُ حالةٍ ⇒ status='condition' دائماً وتكلفةٌ صفرية — مهما فعلت الواجهة */
function condNormalizePending() {
  if (!isConditionKey(pendingToothStatus)) return false;
  pendingTreatStatus = 'condition';
  var ce = document.getElementById('toothCost');
  if (ce) ce.value = '0';
  return true;
}
function pickStatus(s) {
  /* v430: لا تُسجَّل حالةٌ سريرية كمنجزٍ/مخطّط — ولا سطرَ مالياً لها بأي مسار */
  if (isConditionKey(pendingToothStatus) && s !== 'condition') {
    showToast(condIsDx(pendingToothStatus) ? '🔬 تشخيص — يُسجَّل بلا تكلفة، وتكلفتُه على علاجه' : '🩺 حالة سريرية — تُسجَّل للتوثيق فقط (بلا تكلفة)');
    s = 'condition';
  }
  var _wr = watchRefusal(pendingToothStatus, s) || plannedExtRefusal(pendingToothStatus, s); if (_wr) { showToast(_wr); return; }
  pendingTreatStatus = s;
  // Update visual selection
  document.querySelectorAll('#toothStatusPicker .status-opt').forEach(function(b){
    if (b.getAttribute('data-status') === s) b.classList.add('selected');
    else b.classList.remove('selected');
  });
  // Cost field is always visible — doctor can leave it 0 if not billable.
  // Phase 3 Feature F: for 'condition' (clinical watch), force cost to 0 and lock the field
  // so the doctor can't accidentally type a charge for something we don't bill for.
  // Restore editability when switching back to any other status.
  var costEl = document.getElementById('toothCost');
  // A: review-date chips are meaningful only for a tooth-based 'condition' save
  // (regional condition is a no-op by design — keep the box hidden there).
  var _crb = document.getElementById('condReviewBox');
  if (_crb) {
    var _showRev = (s === 'condition') && !pendingRegionalType && !isConditionKey(pendingToothStatus);   /* v430: الحالةُ السريرية توثيقٌ دائم لا موعدُ مراجعة */
    _crb.style.display = _showRev ? '' : 'none';
    if (_showRev) pickReviewMonths(3);   // fresh default each time مراقبة is picked
  }
  if (costEl) {
    if (s === 'condition') {
      costEl.value = '0';
      costEl.readOnly = true;
      costEl.style.opacity = '0.55';
      costEl.style.cursor = 'not-allowed';
      costEl.title = 'حالة "مراقبة" — لا تكلفة';
    } else {
      costEl.readOnly = false;
      costEl.style.opacity = '';
      costEl.style.cursor = '';
      costEl.title = '';
    }
  }
  // Auto-fill the notes textarea from the treatment's default/completion note
  var tr = getTreatment(pendingToothStatus);
  if (tr) {
    var notesEl = document.getElementById('toothNotes');
    var existingNote = (notesEl.value || '').trim();
    var defNote = (tr.default_note || '').trim();
    var compNote = (tr.completion_note || '').trim();
    // If the user hasn't typed anything custom, fill from the appropriate note
    if (!existingNote || existingNote === defNote || existingNote === compNote) {
      if (s === 'planned' && defNote) notesEl.value = defNote;
      else if (s === 'completed' && compNote) notesEl.value = compNote;
      else if (s === 'completed' && defNote) notesEl.value = defNote;  // fallback
    }
  }
  /* v712: مودالُ «تطبيق» بالتحديد المتعدد يتبع الحالة — «موجود مسبقاً» توثيقٌ لا جلسة */
  if (window.__batchMode === true && typeof batchDocUi === 'function') batchDocUi();
  if (typeof fuNeedSync === 'function') fuNeedSync(false);   /* M211: «يحتاج جلسات متابعة» للمنجز وحده */
}

/* ── Composite surface chips (multi-select) ──────────────────────────────────
 * Shown only for crown-surface clicks (not roots / whole / crown_full / regional).
 * Lets the dentist mark a single restoration spanning multiple surfaces (MOD…). */
function crownSurfacesForChips(num){
  // surfacesFor() gives the facial set (I|O, M, D, B, V); add L (recordable from occlusal).
  var set = surfacesFor(num).concat(['L']);
  // unique + canonical display order
  var uniq = [];
  for (var i=0;i<set.length;i++){ if (uniq.indexOf(set[i])===-1) uniq.push(set[i]); }
  uniq.sort(function(a,b){ return (SURFACE_ORDER[a]||99)-(SURFACE_ORDER[b]||99); });
  return uniq;
}

function renderSurfaceChips(){
  var wrap = document.getElementById('toothSurfaceChips');
  var rowEl = document.getElementById('toothSurfaceChipsRow');
  if (!wrap || !rowEl) return;
  if (!currentTooth || !currentSurfaces.length){ wrap.style.display = 'none'; rowEl.innerHTML = ''; return; }
  var _lbl = document.getElementById('toothSurfaceChipsLabel');
  if (_lbl) _lbl.innerHTML = 'الأسطح المشمولة بالترميم <span style="opacity:0.7;">(اضغط لإضافة/إزالة سطح)</span>:';
  var chips = crownSurfacesForChips(currentTooth);
  var html = '';
  for (var i=0;i<chips.length;i++){
    var sk = chips[i];
    var on = currentSurfaces.indexOf(sk) !== -1;
    html += '<button type="button" onclick="toggleSurfaceChip(\'' + sk + '\')" '
         + 'style="padding:5px 12px;border-radius:16px;font-family:Cairo,sans-serif;font-size:12px;font-weight:700;cursor:pointer;border:1.5px solid '
         + (on ? 'var(--green);background:rgba(var(--green-rgb),0.18);color:var(--green);' : 'var(--border);background:transparent;color:var(--text2);')
         + '">' + (on ? '✓ ' : '') + surfLabelFor(sk, currentTooth) + '</button>';
  }
  rowEl.innerHTML = html;
  wrap.style.display = 'block';
}

function toggleSurfaceChip(surf){
  var idx = currentSurfaces.indexOf(surf);
  if (idx === -1) currentSurfaces.push(surf);
  else {
    if (currentSurfaces.length <= 1) return;   // keep at least one surface selected
    /* M289: الـOnlay يغطي حدبةً دائماً — آخرُ حدبةٍ (B أو L) لا تُنزع */
    if ((surf === 'B' || surf === 'L') && isOnlayKey(pendingToothStatus)
        && currentSurfaces.filter(function(x){ return x === 'B' || x === 'L'; }).length <= 1) {
      showToast('🦷 الـ Onlay يغطي حدبة واحدة على الأقل (دهليزي أو لساني)'); return;
    }
    currentSurfaces.splice(idx, 1);
  }
  currentSurface = buildCompositeCode(currentSurfaces);   // single letter if only one
  renderSurfaceChips();
  updateToothModalAreaTitle();
}

/* ── ROOT CHIPS (mirror of the crown-surface chip pair above) ──
   Shown on a root click of a MULTI-root tooth: one chip per anatomical root
   (labels via rootLabelFor) + a «كل الجذور» shortcut. Multi-select builds a
   composite root code (R1R2 / R1R2R3) → ONE row, ONE fee, like MOD. */
function renderRootChips(){
  var wrap = document.getElementById('toothSurfaceChips');
  var rowEl = document.getElementById('toothSurfaceChipsRow');
  if (!wrap || !rowEl) return;
  if (!currentTooth || !currentRootParts.length){ wrap.style.display = 'none'; rowEl.innerHTML = ''; return; }
  var _lbl = document.getElementById('toothSurfaceChipsLabel');
  if (_lbl) _lbl.innerHTML = (window.__postPick === true ? 'الجذر الذي يحمل الوتد' : 'الجذور المشمولة بالعلاج') + ' <span style="opacity:0.7;">(اضغط لإضافة/إزالة جذر)</span>:';
  var nR = rootsCount(currentTooth);
  var html = '';
  for (var i=1; i<=nR; i++){
    var rk = 'R' + i;
    var on = currentRootParts.indexOf(rk) !== -1;
    html += '<button type="button" onclick="toggleRootChip(\'' + rk + '\')" '
         + 'style="padding:5px 12px;border-radius:16px;font-family:Cairo,sans-serif;font-size:12px;font-weight:700;cursor:pointer;border:1.5px solid '
         + (on ? 'var(--green);background:rgba(var(--green-rgb),0.18);color:var(--green);' : 'var(--border);background:transparent;color:var(--text2);')
         + '">' + (on ? '✓ ' : '') + rootLabelFor(rk, currentTooth) + '</button>';
  }
  // «كل الجذور» shortcut — selects every root in one tap (molar RCT common case)
  var allOn = currentRootParts.length === nR;
  html += '<button type="button" onclick="selectAllRootChips()" '
       + 'style="padding:5px 12px;border-radius:16px;font-family:Cairo,sans-serif;font-size:12px;font-weight:700;cursor:pointer;border:1.5px dashed '
       + (allOn ? 'var(--green);background:rgba(var(--green-rgb),0.10);color:var(--green);' : 'var(--border);background:transparent;color:var(--text2);')
       + '">كل الجذور</button>';
  rowEl.innerHTML = html;
  wrap.style.display = 'block';
}
function toggleRootChip(rk){
  var idx = currentRootParts.indexOf(rk);
  if (idx === -1) currentRootParts.push(rk);
  else {
    if (currentRootParts.length <= 1) return;   // keep at least one root selected
    currentRootParts.splice(idx, 1);
  }
  currentSurface = buildRootComposite(currentRootParts);   // single code if only one
  renderRootChips();
  updateToothModalAreaTitle();
}
function selectAllRootChips(){
  if (!currentTooth) return;
  var nR = rootsCount(currentTooth), all = [];
  for (var i=1; i<=nR; i++) all.push('R' + i);
  currentRootParts = all;
  currentSurface = buildRootComposite(currentRootParts);
  renderRootChips();
  updateToothModalAreaTitle();
}

/* Refresh the modal title's area label from the current (possibly composite) surface. */
function updateToothModalAreaTitle(){
  var el = document.getElementById('toothModalTitle');
  if (!el || !currentTooth) return;
  var areaLbl;
  if (currentSurface === 'WHOLE') areaLbl = 'السن كاملاً';
  else if (currentSurface === 'CROWN_FULL') areaLbl = 'التاج كامل';
  else if (currentSurface === VENEER_SURFACE) areaLbl = SURFACE_LABELS.VENEER;   /* M287 */
  else if (isRootCode(currentSurface)) areaLbl = rootAreaLabelFor(currentSurface, currentTooth);
  else areaLbl = 'السطح ' + surfLabelFor(currentSurface, currentTooth);
  el.textContent = 'السن ' + toothRef(currentTooth) + ' — ' + areaLbl;
  // v333: بالمدخل الجديد الشرائحُ تعيش بالخطوة الثانية — عنوانُها يتبع التبديل
  var s2 = document.getElementById('toothStep2');
  var t2 = document.getElementById('toothStep2Title');
  if ((toothEntryMode || window.__postPick === true || window.__onlayPick === true) && s2 && t2 && s2.style.display !== 'none' && pendingToothLabel) {   /* M289: وشرائحُ الـOnlay */   /* v831: شرائحُ الوتد تعيش بالخطوة الثانية دائماً */
    t2.textContent = '🦷 ' + pendingToothLabel + ' — السن ' + toothRef(currentTooth) + ' (' + areaLbl + ')';
  }
}


/* ═══════════════ Tooth-modal palette: category tabs + favorites ═══════════════
   The palette grid (#toothOptsContainer) is unchanged; a tab bar (#txTabs, above
   it) filters by category. Two pinned tabs lead: '⭐ المفضلة' (explicit, persisted
   in DB via treatments.is_favorite, starred from the treatments manager) and
   '🔥 شائعة' (usage-ranked via localStorage, falling back to ALL allowed treatments
   until usage exists). Default view is المفضلة when any favorite exists, else شائعة.
   The context action button (remove implant/bridge, undo extraction, mark sound)
   appears in every tab. */
var _txAllowed = [], _txSpecialHtml = '', _txTab = 'starred';
var TX_CAT_META = { diagnosis:'🔬 تشخيص', condition:'🩺 حالات سريرية', diagnostic:'🔍 تشخيصي', preventive:'🛡️ وقائي', restorative:'🦷 ترميمي', endodontics:'🌱 معالجة لبية', surgical:'🔪 جراحي', prosthodontics:'🔗 تعويضات ثابتة', prosth_removable:'🧩 تعويضات متحركة', implantology:'🔩 زراعة', cosmetic:'✨ تجميلي', prosth_cosmetic:'💎 تعويض تجميلي', orthodontics:'⚓ تقويم', periodontics:'🌿 معالجة لثوية', pediatric:'🧒 أطفال', other:'📋 أخرى' };
var TX_CAT_ORDER = ['diagnosis','condition','diagnostic','preventive','restorative','endodontics','surgical','prosthodontics','prosth_removable','implantology','cosmetic','prosth_cosmetic','orthodontics','periodontics','pediatric','other'];
function txUsage(){ try { return JSON.parse(localStorage.getItem('sydent_tx_usage') || '{}'); } catch(e){ return {}; } }
function bumpTxUsage(key){ try { var u = txUsage(); u[key] = (u[key]||0) + 1; localStorage.setItem('sydent_tx_usage', JSON.stringify(u)); } catch(e){} }
function txFavorites(){
  /* v430: الحالاتُ السريرية لا تختلط بالمفضلة/الشائعة — شريحتُها وحدها (درس مكتبة التعليمات v419) */
  var _pool = _txAllowed.filter(function(t){ return !t.is_condition; });
  var u = txUsage(), scored = _pool.filter(function(t){ return (u[t.id]||0) > 0; });
  if (!scored.length) return _pool.slice();   // no usage yet → show all (familiar default)
  scored.sort(function(a,b){ return (u[b.id]||0) - (u[a.id]||0); });
  return scored.slice(0, 8);
}
// Explicit favorites (starred in the treatments manager, persisted in DB via is_favorite).
// Distinct from txFavorites() which is ephemeral usage-based ranking.
function txStarred(){ return _txAllowed.filter(function(t){ return t.is_favorite && !t.is_condition; }); }
function txButtonHtml(t){
  var laymanLine = (t.layman_name && String(t.layman_name).trim())
    ? '<div style="font-size:11px;color:var(--cyan);margin-top:2px;font-weight:500;">👤 ' + escapeHtml(t.layman_name.trim()) + '</div>' : '';
  return '<button class="topt" style="border-color:' + t.fill + ';background:' + t.fill + '22;" '
       + 'onclick="pickToothTreatment(\'' + t.id + '\', \'' + escapeHtml(String(t.name || '').replace(/\\/g, '\\\\').replace(/'/g, "\\'")) /* JS-string escape (\\ then ') + escapeHtml: onclick attr needs BOTH layers - Rule #195 */ + '\')">'
       + '<span style="display:inline-block;width:20px;height:20px;border-radius:4px;background:' + t.fill + ';border:1px solid ' + t.stroke + ';margin-left:6px;vertical-align:middle;"></span>'
       + '<span>' + escapeHtml(t.name) + '</span>' + laymanLine + '</button>';
}
function txFirstPresentCat(present){ for (var c=0;c<TX_CAT_ORDER.length;c++){ var _c0 = TX_CAT_ORDER[c]; if (_c0 === 'condition' || _c0 === 'diagnosis') continue; /* v430: لا تُفتح شريحةُ الحالات افتراضياً */ if (present[_c0]) return _c0; } return 'other'; }
function txTabBtn(cat, label){ return '<button type="button" class="tx-tab' + (_txTab===cat?' tx-tab-active':'') + '" data-txtab="' + cat + '" onclick="switchTxTab(\'' + cat + '\')">' + label + '</button>'; }
function renderTxPalette(){
  var c = document.getElementById('toothOptsContainer'); if (!c) return;
  var list = (_txTab === 'starred') ? txStarred()
           : (_txTab === 'fav')     ? txFavorites()
           : _txAllowed.filter(function(t){ return (t.category||'other') === _txTab; });
  var html = '';
  if (_txTab === 'diagnosis') html += '<div class="tx-cond-hint tx-dx-hint"><b>التشخيص هو سببُ العلاج.</b> سجّله ثم اختر علاجه، فيظهران معاً على السن وبخطة العلاج مع الكلفة.<br>التسوّسُ والكسرُ والحساسيةُ على <b>السطح المنقور</b> · تشخيصُ اللب <b>للسن كاملاً</b> · الخراجُ والالتهابُ حول الذروي <b>على الجذر المنقور</b> — ويُسجَّل اللبّي وحول الذروي معاً للسن نفسه.</div>';
  if (_txTab === 'condition') html += '<div class="tx-cond-hint">حالةٌ سريرية للتوثيق فقط — بلا علاجٍ ولا تكلفة ولا سطرٍ بالحساب.<br>تُسجَّل <b>حيث نقرت</b>: القلحُ والانحسارُ والبقعةُ والتآكلُ على السطح المنقور، و«التماس المفتوح» على الإنسي أو الوحشي، و«غير بازغ» للسن كاملاً.</div>';
  /* v749: خدماتُ الجهاز آخرَ القائمة بعد فاصلٍ باسمها (كانت تختلط بالأجهزة بتبويب «تعويضات متحركة») */
  var _svc = (window.SyDentSvc && window.SyDentSvc.isTreatment) ? window.SyDentSvc.isTreatment : null;
  var _main = _svc ? list.filter(function (t) { return !_svc(t); }) : list, _srv = _svc ? list.filter(function (t) { return _svc(t); }) : [];
  /* M266: خدماتُ الجسر (على أسنان جسرٍ قائم وحدها) بفاصلٍ باسمها — كخدمات الجهاز */
  var _bsv = (window.SyBridgeSvc && window.SyBridgeSvc.isTreatment) ? window.SyBridgeSvc.isTreatment : null;
  var _bsr = _bsv ? _main.filter(function (t) { return _bsv(t); }) : [];
  if (_bsv) _main = _main.filter(function (t) { return !_bsv(t); });
  /* M281: خدماتُ موقع الزرع (على سنٍّ مزروع أو مفقود وحده) بفاصلٍ باسمها */
  var _isv = (window.SyImplantSvc && window.SyImplantSvc.isTreatment) ? window.SyImplantSvc.isTreatment : null;
  var _isr = _isv ? _main.filter(function (t) { return _isv(t); }) : [];
  if (_isv) _main = _main.filter(function (t) { return !_isv(t); });
  /* التاجُ أولُ خدمات الموقع أياً كان ترتيبُ العيادة (فرزٌ ثابت: التيجان ثم الدعامات — ج3 — ثم الباقي) */
  if (_isr.length > 1) _isr = _isr.filter(function (t) { return t.implant_svc === 'crown'; }).concat(_isr.filter(function (t) { return t.implant_svc === 'abutment'; }), _isr.filter(function (t) { return t.implant_svc !== 'crown' && t.implant_svc !== 'abutment'; }));
  /* على سنّ الجهاز نفسه الخدماتُ أولاً، والأجهزةُ الأخرى (بديل أو تبديل) بعدها بفاصلها */
  var _svcTop = _srv.length > 0 && !!currentTooth && !!window.SyDenture && window.SyDenture.has(currentTooth);
  if (_svcTop) html += '<div class="tx-sep">خدمات الجهاز</div>' + _srv.map(txButtonHtml).join('') + (_main.length ? '<div class="tx-sep">جهاز آخر (بديل أو تبديل)</div>' : '');
  for (var i=0;i<_main.length;i++) html += txButtonHtml(_main[i]);
  if (_srv.length && !_svcTop) html += (_main.length ? '<div class="tx-sep">خدمات الجهاز</div>' : '') + _srv.map(txButtonHtml).join('');
  if (_bsr.length) html += ((_main.length || _srv.length) ? '<div class="tx-sep">' + ((currentTooth && window.SyBridgeSvc.isBridge && !window.SyBridgeSvc.isBridge(currentTooth)) ? 'خدمات التعويض' : 'خدمات الجسر') + '</div>' : '') + _bsr.map(txButtonHtml).join('');   /* M291: سنٌّ بتعويضٍ مفرد ⇒ «خدمات التعويض» */
  if (_isr.length) html += ((_main.length || _srv.length || _bsr.length) ? '<div class="tx-sep">خدمات موقع الزرع</div>' : '') + _isr.map(txButtonHtml).join('');
  /* v491: إجراءاتُ السن (الإزالات · «سليم» · الجسر البديل) بصفٍّ مستقلٍّ تحت الشبكة بعنوانه —
     كانت تُسرد بين خيارات العلاج فيقع «🩺 إزالة…» بجانب «قلع» (بلاغ المالك: ليكن بسيطاً ومفهوماً). */
  c.innerHTML = html + (_txSpecialHtml ? '<div class="tx-special-row"><div class="tx-special-lbl">إجراءات على هذا السن:</div>' + _txSpecialHtml + '</div>' : '');
}
function switchTxTab(cat){
  _txTab = cat;
  var tabs = document.querySelectorAll('#txTabs .tx-tab, #txDxRow .tx-tab');
  for (var i=0;i<tabs.length;i++) tabs[i].classList.toggle('tx-tab-active', tabs[i].getAttribute('data-txtab') === cat);
  renderTxPalette();
}
function renderTxTabs(){
  var tabsEl = document.getElementById('txTabs'); if (!tabsEl) return;
  var present = {}; for (var i=0;i<_txAllowed.length;i++) present[_txAllowed[i].category||'other'] = 1;
  var starred = txStarred();   // explicit favorites (DB is_favorite)
  var common  = txFavorites(); // ephemeral usage-based
  // Validate active tab; prefer المفضلة → شائعة → first present category
  var valid = {};
  if (starred.length) valid.starred = 1;
  if (common.length)  valid.fav = 1;
  for (var k in present) valid[k] = 1;
  if (!valid[_txTab]) _txTab = starred.length ? 'starred' : (common.length ? 'fav' : txFirstPresentCat(present));
  var html = '';
  if (starred.length) html += txTabBtn('starred', '⭐ المفضلة');
  if (common.length)  html += txTabBtn('fav', '🔥 شائعة');
  // M146: على السن اللبني تتقدّم شريحة «أطفال» مباشرةً بعد المفضلة/الشائعة (بدل آخر الصف)
  var _pedoFirst = present.pediatric && typeof currentTooth !== 'undefined' && currentTooth && isPrimaryTooth(currentTooth);
  if (_pedoFirst) html += txTabBtn('pediatric', TX_CAT_META.pediatric);
  for (var c=0;c<TX_CAT_ORDER.length;c++){ var cat = TX_CAT_ORDER[c]; if (cat === 'condition' || cat === 'diagnosis') continue; if (_pedoFirst && cat === 'pediatric') continue; if (present[cat]) html += txTabBtn(cat, TX_CAT_META[cat] || TX_CAT_META.other); }
  /* v433: المكتبةُ السريرية بسطرٍ مستقلٍّ أسفل تصنيفات العيادة — لا تختلط بها ولا تُلتمس
     وسط اثنتي عشرة شريحة (طلب المالك: «حطها لحالها حتى تكون مميزة»). */
  /* DX: «التشخيص» أولاً (فوق أنواع العلاج — يُرى بلا تمرير على الهاتف)، و«الحالة السريرية» بصفّها أسفل التصنيفات */
  var _dxRow = document.getElementById('txDxRow');
  if (_dxRow) _dxRow.innerHTML = present.diagnosis
    ? '<span class="tx-cond-lead tx-dx-lead">🔬 التشخيص:</span>' + txTabBtn('diagnosis', 'تشخيص السن (سبب العلاج)').replace('class="tx-tab', 'class="tx-tab tx-tab-dx') : '';
  if (present.condition) {
    html += '<span class="tx-tabs-break"></span>'
          + '<span class="tx-cond-lead">🩺 حالة سريرية:</span>'
          + txTabBtn('condition', 'حالات سريرية (توثيق بلا تكلفة)').replace('class="tx-tab', 'class="tx-tab tx-tab-cond');
  }
  tabsEl.innerHTML = html;
  renderTxPalette();
}
/* ── v333: وضعُ مدخل «جلسة جديدة» ──────────────────────────────────────────
   _toothEntryNext: طلبٌ لمرّة واحدة يضعه nsePick ويستهلكه openToothModal أولَ سطر.
   toothEntryMode: حالةُ الفتحة الحالية (كل فتحٍ يعيد ضبطها) — يقرؤها الفلتر
   والتوجيه. نقرُ المخطط لا يضعها فيبقى مفلتراً بالمنطقة المنقورة كما كان. */
var _toothEntryNext = false;
var toothEntryMode = false;
function toothChipsPlace(inStep2) {
  var chips = document.getElementById('toothSurfaceChips');
  var dest = document.getElementById(inStep2 ? 'toothStep2AreaSlot' : 'toothChipsHome');
  if (chips && dest && chips.parentNode !== dest) dest.appendChild(chips);
}
/* المنطقةُ بعد اختيار العلاج (مدخل الجلسة الجديدة فقط):
   سطح ⇒ شرائحُ الأسطح (مبذورةٌ من ترميمٍ مركّبٍ قائم يشمل الوسط، وإلا الوسط) ·
   جذر ⇒ كلُّ الجذور افتراضياً (معالجةُ الرحى تشمل الأقنية كلها) وشرائحُها للمتعدّد ·
   غيرهما ⇒ بلا شرائح (التوجيهُ حدّد المنطقة). */
function toothEntryArea(tp) {
  var n = currentTooth;
  currentSurfaces = []; currentRootParts = [];
  /* مرآةُ نقر المخطط: السنُّ المقلوع/المزروع/دعامةُ الجسر بلا شرائح */
  var chipsOk = !isExtracted(n) && !isImplant(n) && !isBridgeAbut(n);
  if (tp === 'crown') {
    var ctr = centerSurface(n), sm = teethMap[String(n)] || {}, comp = null;
    for (var k in sm) {
      if (k === '__status') continue;
      if (isCompositeSurfaceCode(k) && sm[k] && k.indexOf(ctr) !== -1) { comp = k; break; }
    }
    currentSurfaces = comp ? comp.split('') : [ctr];
    currentSurface = buildCompositeCode(currentSurfaces);
    if (chipsOk) renderSurfaceChips();
    else { currentSurfaces = []; var w0 = document.getElementById('toothSurfaceChips'); if (w0) w0.style.display = 'none'; }
  } else if (tp === 'root') {
    var nR = rootsCount(n), parts = [], sm2 = teethMap[String(n)] || {};
    /* جذرٌ مركّبٌ قائم ⇒ يُحرَّر هو (مرآةُ بذر الشرائح بنقر الجذر)، وإلا كلُّ الجذور */
    for (var rk in sm2) {
      if (rk === '__status') continue;
      if (isCompositeRootCode(rk) && sm2[rk] && !isPostTreatmentKey(sm2[rk])) { parts = rootCodeParts(rk); break; }   /* v834: لا من صفّ وتدٍ قديم */
    }
    if (!parts.length) for (var i = 1; i <= nR; i++) parts.push('R' + i);
    currentSurface = buildRootComposite(parts);
    if (nR > 1 && chipsOk) { currentRootParts = parts; renderRootChips(); }
    else { var w = document.getElementById('toothSurfaceChips'); if (w) w.style.display = 'none'; }
  } else {
    var w2 = document.getElementById('toothSurfaceChips'); if (w2) w2.style.display = 'none';
  }
}

async function openToothModal(n, surface) {
  var _entryReq = (_toothEntryNext === true); _toothEntryNext = false;   /* v333: يُستهلك أولاً — أيُّ خروجٍ مبكر لا يورّثه */
  if (window.SyDentSub && window.SyDentSub.blockReadOnly()) return;   /* M141-ب: نقرُ السن بالمخطط — المخطط يبقى للعرض */
  _altBridge = null;   /* M145-b: وضعُ الجسر البديل لا يُورَّث لأي فتحٍ أو ختمِ فحص — قبل كل اعتراضات الأوضاع */
  _implantAlt = null;  /* v600: وضعُ «جسر بديل للزرعة» كذلك */
  var _spk = document.getElementById('toothStatusPicker'); if (_spk) _spk.style.display = '';
  if (typeof condLockStatusPicker === 'function') condLockStatusPicker(false);   /* v431: قفلُ الحالة السريرية لا يتسرّب لفتحةٍ تالية (المسارُ الإقليمي يفتح الخطوة الثانية بلا pickToothTreatment) */
  toothEntryMode = false;
  // ✏️ v342: المسودة طبقة شرح لا تعديل — القمع الوحيد يرفض ما دامت مفتوحة.
  if (window.__draftMode) { showToast('✏️ أغلق المسودة أولاً'); return; }
  // E: historical view is strictly read-only — same single funnel as exam mode.
  if (window.__historyMode) { showToast('🕰️ عرض تاريخي للقراءة فقط — أنهِ العرض للتعديل'); return; }
  // B: exam stamp mode intercepts every tooth/surface click (all entry paths
  // funnel here: buc/occ surfaces, roots, WHOLE areas, extracted ghosts).
  if (window.__examMode && n !== null && n !== undefined) { examStamp(n, surface); return; }
  // M86: batch multi-select intercepts every tooth/surface click (same single funnel).
  if (window.__batchMode && n !== null && n !== undefined) { batchToggleAt(n, surface); return; }
  pendingBridgeExtra = bridgeExtraOf(n);   // M85: fresh unit chips per modal open (a recorded bridge opens at its own extent)
  pendingBridgeCant = bridgeCantOf(n, pendingBridgeExtra);   /* ج3: … وبكابوليِّه المسجَّل */
  var _ilb = document.getElementById('implantLogBanner'); if (_ilb) _ilb.style.display = 'none';   // M91: default-hidden every open (regional path returns early)
  var _fuB0 = document.getElementById('toothFuBanner'); if (_fuB0) _fuB0.style.display = 'none';   /* بند ٢: كذلك شريطُ المتابعة — لا يبقى من سنٍّ سابق بنافذة العلاج الجماعي */
  if (window.SyImplantSvc) window.SyImplantSvc.clearPending();   /* M281: سياقُ خدمةِ موقع زرعٍ متروك (وحقلُ «النوع») يُمحى مع كل فتحة */
  await loadTreatmentsFromSupabase();
  var _ttClear = document.getElementById('txTabs'); if (_ttClear) _ttClear.innerHTML = '';   // reset tabs (regional path leaves it empty → collapses)
  // Phase 3 Feature G: 'regional mode' — opened via "+ علاج جماعي" button. No specific tooth.
  // In this mode we filter the treatment list to ONLY regional treatments.
  // Authoritative signal is `n === null` (the call-site contract). The window flag is
  // a belt-and-suspenders companion in case some legacy path passes 0/undefined.
  var isRegionalMode = (n === null || n === undefined) && (window.__regionalPickerMode === true);
  if (isRegionalMode) {
    currentTooth = null;
    currentSurface = null;
    currentSurfaces = [];
    currentRootParts = [];
    var _crw = document.getElementById('toothSurfaceChips'); if (_crw) _crw.style.display = 'none';
    document.getElementById('toothModalTitle').textContent = 'علاج جماعي (ربع / فك / فم / جهاز متحرك)';
    var containerR = document.getElementById('toothOptsContainer');
    var htmlR = '';
    var matchedR = 0;
    /* v749: خدماتُ الجهاز آخرَ القائمة بعد فاصلٍ باسمها */
    var _svcR = (window.SyDentSvc && window.SyDentSvc.isTreatment) ? window.SyDentSvc.isTreatment : function () { return false; };
    var _bsvR = (window.SyBridgeSvc && window.SyBridgeSvc.isTreatment) ? window.SyBridgeSvc.isTreatment : function () { return false; };   /* M266: خدمةُ الجسر من نافذة سنّه وحدها */
    var _isvR = (window.SyImplantSvc && window.SyImplantSvc.isTreatment) ? window.SyImplantSvc.isTreatment : function () { return false; };   /* M281: خدمةُ موقع الزرع من نافذة سنّها وحدها */
    var _orderR = TREATMENTS.filter(function (t) { return !_svcR(t) && !_bsvR(t) && !_isvR(t); }), _srvR = TREATMENTS.filter(function (t) { return _svcR(t) && t.is_active !== false; });
    if (_srvR.length && _orderR.some(function (t) { var p = t.target_part || 'crown'; return t.is_active !== false && (p === 'quadrant' || p === 'arch' || p === 'mouth' || (window.SyDenture && window.SyDenture.isTp(p))); }))
      _orderR.push({ __sep: true });
    _orderR = _orderR.concat(_srvR);
    for (var iR = 0; iR < _orderR.length; iR++) {
      var tR = _orderR[iR];
      if (tR.__sep) { htmlR += '<div class="tx-sep">خدمات الجهاز</div>'; continue; }
      if (tR.is_active === false) continue;
      var tpR = tR.target_part || 'crown';
      if (tpR !== 'quadrant' && tpR !== 'arch' && tpR !== 'mouth' && !(window.SyDenture && window.SyDenture.isTp(tpR))) continue;   /* M202: الجهازُ المتحرك مدخلُه من هنا */
      matchedR++;
      // Phase 3 Feature D: same patient-facing subtitle pattern for regional
      // treatments (denture, full-mouth exam, quadrant cleaning, etc.).
      var laymanLineR = (tR.layman_name && String(tR.layman_name).trim())
        ? '<div style="font-size:11px;color:var(--cyan);margin-top:2px;font-weight:500;">👤 ' + escapeHtml(tR.layman_name.trim()) + '</div>'
        : '';
      htmlR += '<button class="topt" style="border-color:' + tR.fill + ';background:' + tR.fill + '22;" '
            + 'onclick="pickToothTreatment(\'' + tR.id + '\',\'' + escapeHtml(String(tR.name || '').replace(/\\/g, '\\\\').replace(/'/g, "\\'")) + '\')">'   /* in-memory TREATMENTS: key lives on .id · v737: JS-string escape (\\ then ') + escapeHtml — the onclick attr needs both layers (as the single-tooth list) */
            + '<span class="topt-label" style="display:inline-block;width:20px;height:20px;border-radius:4px;background:' + tR.fill + ';border:1px solid ' + tR.stroke + ';margin-left:6px;vertical-align:middle;"></span>'
            + '<span>' + escapeHtml(tR.name) + '</span>'
            + laymanLineR
            + '</button>';
    }
    if (matchedR === 0) {
      htmlR = '<div style="text-align:center;color:var(--text2);padding:24px 12px;">'
            + 'لا توجد علاجات جماعية مفعّلة. اذهب إلى صفحة العلاجات وأضف علاجاً بنطاق "ربع/فك/فم".'
            + '</div>';
    }
    containerR.innerHTML = htmlR;
    document.getElementById('toothStep1').style.display = 'block';
    document.getElementById('toothStep2').style.display = 'none';
    document.getElementById('toothFoot').style.display  = 'none';
    document.getElementById('toothModal').classList.add('open');
    return;
  }
  toothChipsPlace(false);   /* v333: الشرائحُ تعود لبيتها بكل فتح */
  var _tmSup = document.getElementById('toothModal'); if (_tmSup) _tmSup.classList.remove('sup-picking');   /* ج1: منتقي مكان السن الزائد لا يُورَّث */
  toothEntryMode = _entryReq && !surface;
  currentTooth = n;
  currentSurface = surface || centerSurface(n);
  var sm = teethMap[String(n)] || {};
  var st = sm[currentSurface];
  var surfLabel = surfLabelFor(currentSurface, n);

  // Determine which treatments to show based on the clicked region
  // currentSurface is one of: O,M,D,B,L,I (crown surfaces) or R1,R2,R3 (roots) or WHOLE
  var isRootClick = /^R[123]$/.test(currentSurface);
  var isWholeClick = currentSurface === 'WHOLE';

  // Root clicked while its treatment is stored under a COMPOSITE root code (e.g.
  // clicked R1 on a tooth holding 'R1R2'): route to the composite so the modal
  // edits/removes the stored row instead of a phantom single root — exact mirror
  // of the crown-composite seeding below.
  if (isRootClick) {
    for (var _rk in sm) {
      if (_rk === '__status') continue;
      if (isCompositeRootCode(_rk) && sm[_rk] && _rk.indexOf(currentSurface) !== -1 && !isPostTreatmentKey(sm[_rk])) {   /* v834: لا إلى صفّ وتدٍ قديم */
        currentSurface = _rk; st = sm[_rk]; break;
      }
    }
  }

  window.__ppClickedSf = surface || null; window.__postPick = false; window.__onlayPick = false;   /* v831: الجذرُ المنقور (قبل توجيهه لمركّبٍ قائم) يبذر شرائحَ الوتد */
  // Title
  var clickedAreaLabel;
  if (isWholeClick) clickedAreaLabel = 'السن كاملاً';
  else if (isRootClick) clickedAreaLabel = rootAreaLabelFor(currentSurface, n);
  else clickedAreaLabel = 'السطح ' + surfLabel;

  document.getElementById('toothModalTitle').textContent = toothEntryMode
    ? 'السن ' + toothRef(n) + ' — اختر العلاج'   /* v333: المنطقةُ تُحدَّد بعد العلاج · ج1: «السن الزائد بين 12 و13» */
    : 'السن ' + toothRef(n) + ' — ' + clickedAreaLabel + (st ? ' — ' + (getTreatment(st) ? getTreatment(st).name : st) : ' (سليم)');

  // M91 (Backlog #8): implant documentation entry point — implant teeth only.
  // Covers both the canonical WHOLE marking and the legacy any-surface fallback (isImplant).
  if (_ilb && isImplant(n)) _ilb.style.display = 'block';

  // Composite surface chips: show only for crown-surface clicks (single letter like
  // O/I/B/L/M/D/V). Roots, WHOLE, CROWN_FULL keep single-surface behavior (no chips).
  // Seed the selection with the clicked surface; the dentist can add more for a MOD-style
  // restoration. If the clicked surface already holds a composite code, pre-select its letters.
  if (!toothEntryMode && !isRootClick && !isWholeClick && currentSurface !== 'CROWN_FULL'
      && /^[MODBLIV]+$/.test(currentSurface)
      && !isExtracted(n) && !isImplant(n) && !isBridgeAbut(n)) {
    // If the clicked region is already part of a stored composite (e.g. clicked M on a
    // tooth holding 'MOD'), seed the chips from that composite so the dentist edits it
    // as one restoration instead of starting over on a single surface.
    var _existComp = null, _smSeed = teethMap[String(n)] || {};
    for (var _ek in _smSeed) {
      if (_ek === '__status') continue;
      if (isCompositeSurfaceCode(_ek) && _smSeed[_ek] && _ek.indexOf(currentSurface) !== -1) { _existComp = _ek; break; }
    }
    if (_existComp) { currentSurface = _existComp; currentSurfaces = _existComp.split(''); }
    else { currentSurfaces = isCompositeSurfaceCode(currentSurface) ? currentSurface.split('') : [currentSurface]; }
    renderSurfaceChips();
    updateToothModalAreaTitle();
  } else if (!toothEntryMode && isRootClick && rootsCount(n) > 1 && !isExtracted(n) && !isImplant(n) && !isBridgeAbut(n)) {
    // ROOT CHIPS (mirror of crown chips): multi-root tooth → let the dentist pick
    // one root, several, or all (e.g. a molar RCT spans every canal). Seeded from
    // the clicked root — or the stored composite's parts (seeding above already
    // routed currentSurface to it).
    currentRootParts = rootCodeParts(currentSurface);
    renderRootChips();
    updateToothModalAreaTitle();
  } else {
    currentSurfaces = []; currentRootParts = [];
    var _chipWrap = document.getElementById('toothSurfaceChips');
    if (_chipWrap){ _chipWrap.style.display = 'none'; var _r=document.getElementById('toothSurfaceChipsRow'); if(_r) _r.innerHTML=''; }
  }

  // Phase 8B: detect if there's a planned ledger_session on this exact tooth+surface,
  // and if so show the "أكمل العلاج المخطّط" shortcut banner at the top of Step 1.
  // Match logic: same tooth_num + (same surface OR session.surface is null/empty
  // when the user clicked the center/default surface). Pick the most recent.
  // Hidden by default — only the planned-row banner needs surfacing.
  var _b = document.getElementById('toothPlannedBanner');
  var _bInfo = document.getElementById('toothPlannedInfo');
  if (_b && _bInfo) {
    _b.style.display = 'none';
    _bInfo.textContent = '';
    window.__toothPlannedSession = null;
    var _oldSel = document.getElementById('toothPlannedPick');   // v260: قائمة الاختيار من فتحة سابقة
    if (_oldSel) _oldSel.remove();
    try {
      var _ctr = (typeof centerSurface === 'function') ? centerSurface(n) : 'O';
      var _candidates = (sessions || []).filter(function(x){
        if (!x || x.status !== 'planned') return false;
        if (String(x.tooth_num || '') !== String(n)) return false;
        if (toothEntryMode) return true;   /* v333: المدخلُ بلا منطقة ⇒ كلُّ مخطّطات السن (تاج وجذر) */
        var xSurf = x.surface || _ctr;
        return xSurf === currentSurface;
      });
      if (_candidates.length) {
        // Most recent by created_at (DESC) — matches typical UI expectation
        _candidates.sort(function(a, b){
          var ac = String(a.created_at || '');
          var bc = String(b.created_at || '');
          return bc.localeCompare(ac);
        });
        var _picked = _candidates[0];
        window.__toothPlannedSession = _picked;
        var _surfLbl = (_picked.surface && _picked.surface !== 'WHOLE')
          ? ' / ' + surfLabelFor(_picked.surface, _picked.tooth_num)
          : '';
        _bInfo.textContent = (_picked.type || _picked.description || '—')
          + ' — السن ' + toothRef(_picked.tooth_num) + _surfLbl
          + ' • ' + fmt(_picked.cost) + ' ' + curLblOf(_picked.currency);
        // v260: أكثر من جلسة مخطّطة على السطح نفسه (إعادة معالجة + وتد) — كان
        // البانر يلتقط الأحدث فقط فتُخفى الأخرى. قائمةُ اختيار تُبنى بالـDOM
        // (textContent حصراً — صفر innerHTML)؛ الاختيارُ يحدّث __toothPlannedSession.
        if (_candidates.length > 1) {
          _bInfo.textContent = _candidates.length + ' علاجات مخطّطة على هذا السطح — اختر ما أُنجز:';
          var _sel = document.createElement('select');
          _sel.id = 'toothPlannedPick';
          _sel.style.cssText = 'width:100%;margin:6px 0 8px;padding:6px 8px;border-radius:6px;border:1px solid var(--border2);background:var(--bg2);color:var(--text);font-size:13px;';
          _candidates.forEach(function(c){
            var o = document.createElement('option');
            o.value = c.id;
            var cs = (c.surface && c.surface !== 'WHOLE') ? ' / ' + surfLabelFor(c.surface, c.tooth_num) : '';
            o.textContent = (c.type || c.description || '—') + cs + ' • ' + fmt(c.cost) + ' ' + curLblOf(c.currency);
            _sel.appendChild(o);
          });
          _sel.addEventListener('change', function(){
            var pick = _candidates.find(function(c){ return c.id === _sel.value; });
            if (pick) window.__toothPlannedSession = pick;
          });
          _bInfo.insertAdjacentElement('afterend', _sel);
        }
        _b.style.display = 'block';
      }
    } catch (e) { console.warn('toothPlannedBanner detect error:', e); }
  }

  // Detect tooth states for the picker
  /* v600 (بلاغ المالك 10 ت١ 2026 — 42/45/36): الأهليةُ تتبع **حالةَ** القلع لا وجودَه. قلعٌ مخطّط =
     سنٌّ ما زال بالفم ⇒ كلُّ علاجاته متاحة (عصب · تاج · حشوة · حالات) **مع** بدائل التعويض
     (زرعة · جسر · علاجات السنخ) كخياراتٍ مخطّطة — نمط Open Dental/Dentrix (X حتى الإنجاز) وCurve
     («اقلع أم حافظ» زوجُ خياراتٍ بديلة). كان السنُّ يصير «مقلوعاً» للمنتقي فور تخطيط القلع فيُحجب
     العصبُ عنه، ويسمح بالعصب فقط إن سبق القلعَ بالترتيب. isExtracted() تبقى عمياء للجسور والرسم. */
  var _ext = isExtracted(n);
  var smN = teethMap[String(n)] || {};
  var isAlreadyPontic = _ext && isBridgeKey(smN.PONTIC);
  var _extPlanned = _ext && !isAlreadyPontic && isExtractionPlanned(n);
  var isAlreadyExtracted = _ext && !_extPlanned;
  var isAlreadyBridgeAbut = isBridgeAbut(n);   // bridge abutment (not pontic)
  var isPartOfBridge = isAlreadyBridgeAbut || isAlreadyPontic;
  var isAlreadyImplant = isImplant(n);
  /* v600: زرعةٌ مخطّطة كلُّ صفوفها «مخطّط» ⇒ يُتاح «جسر بديل» للزرعة (خيار أ/ب) */
  var _implantPlanned = isAlreadyImplant && implantRowsAllPlanned(n);

  // UNIFIED LIST: Show ALL treatments regardless of where the user clicked.
  // The smart routing happens at save time based on each treatment's target_part.
  // State-based exceptions:
  //   - Implant: no treatments allowed (only remove button)
  //   - Pontic: no treatments allowed (only remove bridge)
  //   - Bridge abutment: all treatments allowed except those that would overwrite the bridge (implant, bridge) and "extracted"
  //   - Plain extracted: only bridge + implant (those that can replace a missing tooth)
  function isAllowed(t) {
    // Inactive treatments don't appear in the picker (but their rendering still works for legacy data)
    if (t.is_active === false) return false;
    /* ج1: السنُّ الزائد سنٌّ كامل (حشوات · لبية · تاج · قلع · حالات) — إلا ما يعوّض سناً مفقوداً أو يمتدّ لأسنانٍ أخرى:
       الجسر · الزرعة · الجهاز المتحرك وخدماته · حافظ المسافة · علاجات السنخ · التماس المفتوح (بين سنّين بالقوس) ·
       وبعد قلعه لا شيء (لا يُعوَّض). */
    if (supTxRefusal(n, t)) return false;   /* مسندٌ واحد مع الفحص الأولي والتحديد المتعدد (pp-modules.js) */
    // M146: علاجٌ «لبنية فقط» لا يُعرض على سنٍّ دائم والعكس — بكل حالات السن
    if (!txDentitionOk(t, n)) return false;
    if (veneerRefusal(n, t)) return false;   /* M287: الفينير للأمامية والضواحك الدائمة، ولا فوق تاجٍ كامل */
    if (inlayOnlayRefusal(n, t)) return false;   /* M289: Inlay/Onlay للضواحك والأرحاء الدائمة */
    if (furcRefusal(n, t)) return false;   /* M314: إصابةُ المفترق للأسنان متعدّدة الجذور */
    /* M202: الجهازُ المتحرك هندسةُ فكٍّ لا سنّ. ج2-أ (v717): السنُّ الذي يعوّضه جهازٌ يقبل الزرعةَ والجسر (بديلٌ بالخطة أو زرعةٌ تحت الجهاز) —
       صفُّ الجهاز بسطحه المحجوز لا يزاحمهما؛ حافظُ المسافة وحده يبقى مرفوضاً (جهازان متحركان على السن نفسه) */
    if (window.SyDenture) {
      if (window.SyDenture.isTreatment(t)) return true;   /* v710: يظهر على أي سنٍّ دائم (فئةُ «تعويضات متحركة») — نقرتُه تفتح منتقي الفك على فكّ هذا السن */
      if (window.SyDenture.has(n) && isSpacerKey(t.id)) return false;   /* v711: حافظ المسافة */
    }
    /* v749: خدمةُ الجهاز (تبطين · إصلاح · إضافة سن · ضمّة…) تظهر حيث يوجد جهازٌ بفك السن — وعلى سنّ الجهاز نفسه — لا على كل سن */
    if (window.SyDentSvc && window.SyDentSvc.isTreatment(t)) return window.SyDentSvc.allowedOnTooth(t, n);
    /* M266: خدمةُ الجسر (إلصاق · فك · إصلاح) على أسنان جسرٍ قائم — دعامةً أو وهمياً · M291: وعلى سنٍّ بتعويضٍ ثابت مركّب (تاج · فينير · Inlay/Onlay · تاج زرعة) */
    if (window.SyBridgeSvc && window.SyBridgeSvc.isTreatment(t)) return window.SyBridgeSvc.allowedOnTooth(n);
    /* M281: خدمةُ موقع الزرع (طعم · غشاء · رفع جيب · تاج على زرعة) على سنٍّ مزروع أو مفقود وحده — قبل قفل السن المزروع */
    if (window.SyImplantSvc && window.SyImplantSvc.isTreatment(t)) return !isSupTooth(n) && window.SyImplantSvc.allowedOnTooth(t, n);
    // ── Owner matrix (OpenDental treatment-area model) — applies to STANDING teeth
    //    only. The implant/pontic/extracted state branches below keep their own
    //    rules verbatim: a ghost (even a PLANNED extraction — isExtracted is
    //    status-blind) already offers bridge/implant/socket work exclusively.
    if (!isAlreadyImplant && !isAlreadyPontic && !isAlreadyExtracted) {
      var tpS = t.target_part || 'crown';
      // Implant needs a MISSING site: charting one on a standing tooth would draw
      // the implant with no extraction row in the clinical record. A PLANNED
      // extraction ghosts the tooth immediately, so the correct sequence stays
      // one tap away. (Exam mode intentionally still stamps implants anywhere —
      // it records EXISTING state, not new work.)
      /* v600: سنٌّ قلعُه مخطّط ⇒ بدائلُ التعويض متاحة كخيارٍ مخطّط (الزرعة جلسةُ خطةٍ تُرسم عند إنجاز
         القلع؛ الجسر يُرسم وهمياً فوق القلع المخطّط كما كان) — بنفس قيود اللبني و M61؛ وقلعٌ ثانٍ لا. */
      if (_extPlanned) {
        if (tpS === 'extraction') return false;
        if (tpS === 'implant' || tpS === 'bridge') return !isPrimaryTooth(n);
        if (t.post_extraction === true || (typeof isSpacerTreatment === 'function' && isSpacerTreatment(t))) return window.__m61 === true;
      }
      if (tpS === 'implant') return false;
      // Socket-site treatments (طعم عظمي/ضماد سنخ) and space maintainers anchor
      // at an extraction site — meaningless on a standing tooth. Hiding them here
      // makes the old pick-time spacer toast unreachable by construction.
      if (t.post_extraction === true) return false;
      if (typeof isSpacerTreatment === 'function' && isSpacerTreatment(t)) return false;
      if (toothEntryMode) {
        // v333: مدخلُ «جلسة جديدة» — لا منطقةَ منقورة: علاجاتُ التاج والجذر معاً،
        // والمنطقةُ تُحدَّد بعد الاختيار (toothEntryArea).
      } else if (isRootCode(currentSurface)) {
        // ROOT click: root-anchored work + everything tooth-wide-or-wider
        // (whole/extraction — covers بقايا الجذور — bridge, regional). Crown-only
        // work never applies to a root — that was the original wrong scenario.
        if (tpS === 'crown' || tpS === 'crown_full') return false;
      } else {
        // CROWN-side click (surface / WHOLE / CROWN_FULL): everything except
        // root-anchored work — RCT is a Tooth-area code in OpenDental terms;
        // surface selection never applies to it. Root work is charted by
        // clicking the root itself (default «الكل» view always draws roots).
        // 'both' (تاج وجذر legacy) stays visible on both sides.
        if (tpS === 'root') return false;
      }
    }
    if (isAlreadyImplant) return false;
    if (isAlreadyPontic) return false;
    if (isAlreadyBridgeAbut) {
      // Can still add any treatment (e.g. root canal) except those that would overwrite the bridge itself
      var tpA = t.target_part || 'crown';
      return tpA !== 'implant' && tpA !== 'extraction' && tpA !== 'bridge';
    }
    if (isAlreadyExtracted) {
      var tp = t.target_part || 'crown';
      // M61: doctor-flagged post-extraction treatments (ضماد، طعم…) + حافظ مسافة
      if (window.__m61 === true && (t.post_extraction === true || isSpacerTreatment(t))) return true;
      // Primary (deciduous) site: conventional bridges/implants are clinically
      // invalid — hide them here (mirrors the explicit save-time guards).
      if (isPrimaryTooth(n)) return false;
      // Match by target_part (so custom bridge variants like "جسر زركون" also work)
      return tp === 'bridge' || tp === 'implant';
    }
    // Normal tooth — every treatment is allowed; smart routing handles the surface
    return true;
  }

  var container = document.getElementById('toothOptsContainer');

  // Build the allowed treatment list (smart routing handles the surface at save time)
  var _allowed = [];
  for (var i=0; i<TREATMENTS.length; i++) { if (isAllowed(TREATMENTS[i])) _allowed.push(TREATMENTS[i]); }
  /* v430: مكتبةُ الحالات السريرية تمرّ بنفس بوابة isAllowed (فلا تظهر على مقلوعٍ أو مزروع أو دعامة)،
     وخارج وضعَي العلاج الجماعي والجسر البديل — كلاهما مسارُ جلسةٍ مالية لا توثيقِ حالة. */
  if (!window.__regionalPickerMode && !_altBridge) {
    for (var _cl=0; _cl<COND_LIBRARY.length; _cl++) { if (isAllowed(COND_LIBRARY[_cl])) _allowed.push(COND_LIBRARY[_cl]); }
  }

  // Context special action (shown below the palette, in every tab)
  var _special;
  /* ج2: زرعةٌ تحمل جسراً ⇒ زرُّ إزالة الجسر وحده (إزالةُ الزرعة تُرفض ما دام الجسرُ عليها — يُقال بالسطر تحته) */
  if (isAlreadyImplant && isImplantRetainer(n)) _special = '<button class="topt" style="border-color:var(--red);color:var(--red);font-weight:700;" onclick="undoExtraction(' + n + ')">🔗 إزالة الجسر</button>'
                                        + '<div class="implant-retainer-note" style="flex-basis:100%;font-size:12px;color:var(--text3);margin-top:4px;">الزرعة دعامة جسر — لإزالة الزرعة أزل الجسر أولاً</div>';
  else if (isAlreadyImplant)        _special = (_implantPlanned && !isPrimaryTooth(n) ? '<button class="topt" style="border-color:var(--blue);color:var(--blue);font-weight:700;" onclick="openImplantAltBridgePicker(' + n + ')" title="إضافة جسرٍ كخيارٍ بديل للزرعة بخطة العلاج (أ/ب) — يُرسم الجسر وتبقى الزرعة خياراً بتلميح السن حتى تعتمد أحدهما">🔀 جسر بديل للزرعة</button>' : '')
                                        + '<button class="topt tone tone-purple" style="font-weight:700;" onclick="removeImplant(' + n + ')">🔩 إزالة الزراعة</button>';
  else if (isPartOfBridge)     _special = (altBridgeContext(n) ? '<button class="topt" style="border-color:var(--blue);color:var(--blue);font-weight:700;" onclick="openAltBridgePicker(' + n + ')" title="إضافة نوع جسر آخر كخيارٍ بديل بخطة العلاج — المخطط لا يتغيّر">' + (isAlreadyPontic ? '🔀 بديل للجسر (جسر آخر / زرعة)' : '🔀 جسر بديل (خيار آخر بالخطة)') + '</button>' : '')
                                        + '<button class="topt" style="border-color:#dc2626;color:#dc2626;font-weight:700;" onclick="undoExtraction(' + n + ')">🔗 إزالة الجسر</button>';
  /* v749: سنٌّ يعوّضه جهازٌ متحرك (لا جسرٌ فوقه): «إلغاء القلع» يرفض دائماً هناك («أزل الجهاز أولاً») ⇒ لا يُعرض؛ زرُّ إزالة الجهاز بجانبه */
  else if ((isAlreadyExtracted || _extPlanned) && window.SyDenture && window.SyDenture.has(n)) _special = '';
  else if (isAlreadyExtracted) _special = '<button class="topt" style="border-color:var(--red);color:var(--red);font-weight:700;" onclick="undoExtraction(' + n + ')">↩️ إلغاء القلع (إعادة السن)</button>';
  else if (_extPlanned)        _special = '<button class="topt" style="border-color:var(--red);color:var(--red);font-weight:700;" onclick="undoExtraction(' + n + ')">↩️ إلغاء القلع المخطّط</button>'
                                        + '<button class="topt" style="border-color:var(--text2)" title="يزيل ما على السطح المنقور (علاجاً كان أو حالة)" onclick="clearToothStatus()">⬜ سليم (إلغاء)</button>';
  else                         _special = '<button class="topt" style="border-color:var(--text2)" title="يزيل ما على السطح المنقور (علاجاً كان أو حالة)؛ وعلى سطحٍ فارغ يعيد السنَّ كاملاً سليماً" onclick="clearToothStatus()">⬜ سليم (إلغاء)</button>';
  /* ج1: إضافةُ سنٍّ زائد حول هذا السن (المكان يُختار) · وعلى السن الزائد نفسه: إزالتُه */
  if (isSupTooth(n)) _special += '<button class="topt sup-remove-btn" onclick="supRemove(' + n + ')">🗑️ إزالة السن الزائد</button>';
  else if (!toothEntryMode) _special += '<button class="topt sup-add-btn" title="سنٌّ زائد بين سنّين أو وراء آخر سن أو دهليزي/حنكي لهذا السن" onclick="supOpenPicker(' + n + ')">➕ سن زائد</button>';

  // حافظ مسافة: removal action stacks on top of whatever context applies
  if (typeof toothHasSpacer === 'function' && toothHasSpacer(n)) {
    _special = '<button class="topt" style="border-color:#d946ef;color:#d946ef;font-weight:700;" onclick="removeSpacerUnit(' + n + ')">🧷 إزالة حافظ المسافة</button>' + _special;
  }
  /* M202: الجهازُ المتحرك — زرُّ إزالته من أي سنٍّ يعوّضه (يزيل الوحدةَ كلها) */
  if (window.SyDenture && window.SyDenture.has(n) && !isSupTooth(n)) {
    _special = window.SyDenture.releaseBtnHtml(n) + _special;   /* 27/12/2026: جسرٌ أو زرعة قائمة على سنٍّ ما زال ضمن الجهاز */
    _special = window.SyDenture.removeBtnHtml(n) + _special;
    if (window.SyDentSvc) _special = window.SyDentSvc.btnHtml(n) + _special;   /* ج4-أ (M208): خدماتُ الجهاز قبل زرّ إزالته */
  }
  /* v745: ضمّةُ الجهاز الجزئي على سنٍّ قائم — إلغاؤها أو رسمُها من نافذة السن (فارغٌ بلا جهازٍ جزئي بالفك) */
  if (window.SyDentSvc && window.SyDentSvc.claspBtnHtml && !isSupTooth(n)) _special = window.SyDentSvc.claspBtnHtml(n) + _special;
  /* ج6: «➕ إضافة السن للجهاز» على مفقودٍ أو زرعةٍ بلا تاج بفكٍّ فيه جهازٌ جزئي قائم (فارغٌ على غيره) — مقابلُ «إخراج من الجهاز» */
  if (window.SyDentSvc && window.SyDentSvc.addBtnHtml && !isSupTooth(n)) _special = window.SyDentSvc.addBtnHtml(n) + _special;
  /* M266: «🔧 خدمة على الجسر» على أي سنٍّ من جسرٍ قائم · M291: «🔧 خدمة على التعويض» على سنٍّ بتعويضٍ ثابت مركّب (فارغٌ على غيره) */
  if (window.SyBridgeSvc && !isSupTooth(n)) _special = window.SyBridgeSvc.btnHtml(n) + _special;
  /* M281: زرُّ «🦴 خدمة على موقع الزرعة» أُزيل من نافذة السن (21/12 — المالك: تكرار): بطاقاتُ تبويب «زراعة» تبدأ الخدمةَ نفسَها
     (isvStart)، وسجلُّ خدمات الموقع بتبويب «الزرع» بملف المريض وزرُّه «➕ خدمة على الموقع» (isvFromTooth) */
  /* M279: «📏 أطوال الأقنية» على سنٍّ عليه معالجةٌ لبية أو بطاقة أقنية (فارغٌ على غيره) */
  if (window.SyCanals) _special = window.SyCanals.toothBtn(n) + _special;
  /* v491: زرُّ إزالةٍ **لكلِّ حالةٍ سريرية** على السن (أيّاً كان موضعها)، باسمها وموضعها —
     وحالةُ السطح المنقور أولاً. «⬜ سليم (إلغاء)» يبقى لإعادة السطح/السن سليماً. */
  if (typeof conditionRowsOf === 'function') {
    var _cRows = conditionRowsOf(n);
    _cRows.sort(function(a, b){ return (a.surface === surface ? 0 : 1) - (b.surface === surface ? 0 : 1); });
    var _cBtns = '';
    for (var _ci2 = 0; _ci2 < _cRows.length; _ci2++) {
      var _cr = _cRows[_ci2];
      _cBtns += '<button class="topt tx-cond-remove" style="border-color:' + _cr.def.stroke + ';color:' + _cr.def.stroke + ';font-weight:700;" '
             +  'title="' + (_cr.def.cond_kind === 'dx' ? 'يزيل هذا التشخيص وحدَه — لا يمسّ العلاجات ولا غيرَه' : 'يزيل هذه الحالة وحدَها — لا يمسّ العلاجات ولا الحالات الأخرى') + '" '
             +  'onclick="removeCondition(' + n + ',\'' + _cr.surface + '\')">' + (_cr.def.cond_kind === 'dx' ? '🔬 إزالة تشخيص «' : '🩺 إزالة «') + escapeHtml(_cr.def.name) + '» — ' + escapeHtml(conditionSiteLabel(n, _cr.surface, true)) + '</button>';
    }
    /* v581: تماسٌ مفتوح يرسمه هذا السنُّ لأن **جارَه** سجّله (المسندُ condContactSides) — زرُّ إزالته من هنا أيضاً،
       وإلا بدا الخطُّ بلا زرٍّ يزيله على السن الذي يُرى عليه. */
    if (!isSupTooth(n)) {
      var _ctN = condContactSides(n, teethMap[String(n)] || {});
      ['M', 'D'].forEach(function(_sd){
        if (!_ctN[_sd] || (teethMap[String(n)] || {})[_sd] === COND_CONTACT_ID) return;
        var _nbs = proximalNeighbors(n, _sd);
        for (var _ni = 0; _ni < _nbs.length; _ni++) {
          var _nr = teethMap[_nbs[_ni].num];
          if (!_nr || _nr[_nbs[_ni].surf] !== COND_CONTACT_ID) continue;
          _cBtns += '<button class="topt tx-cond-remove" style="border-color:#115e59;color:#115e59;font-weight:700;" '
                 +  'title="التماسُ مسجَّل على السن المجاور — يُزال من هناك" '
                 +  'onclick="removeCondition(' + _nbs[_ni].num + ',\'' + _nbs[_ni].surf + '\')">🩺 إزالة «تماس مفتوح» — مع السن ' + _nbs[_ni].num + ' (' + escapeHtml(surfLabelFor(_sd, n)) + ')</button>';
        }
      });
    }
    _special = _cBtns + _special;
  }
  /* v610: ملاحظاتٌ معلّقة فوق علاجات السن — زرُّ إزالةٍ لكلٍّ منها */
  var _nRows = dxNoteRowsOf(n);
  if (_nRows.length) {
    var _nBtns = '';
    _nRows.forEach(function(_nr){
      var _nt = getTreatment((teethMap[String(n)] || {})[_nr.row]);
      _nBtns += '<button class="topt tx-cond-remove" style="border-color:var(--red);color:var(--red);font-weight:700;" '
             +  'onclick="removeDxNote(' + n + ',\'' + _nr.row + '\',\'' + _nr.sf + '\',\'' + _nr.key + '\')">🩺 إزالة ملاحظة «' + escapeHtml(_nr.def ? _nr.def.name : _nr.key) + '» — ' + escapeHtml(conditionSiteLabel(n, _nr.sf, true)) + ' (على ' + escapeHtml(_nt ? _nt.name : _nr.row) + ')</button>';
    });
    _special = _nBtns + _special;
  }
  /* v831: وتد الجذر — زرُّ إزالةٍ لكلِّ وتدٍ على السن باسمه وجذره، من أي نقرةٍ على السن (نمطُ أزرار الحالات وموقع القلع).
     يزيل الوتدَ وحده؛ «⬜ سليم (إلغاء)» يبقى لما على السطح المنقور. */
  if (typeof postRowsOf === 'function') {
    var _pBtns = '', _pSm = teethMap[String(n)] || {};
    postRowsOf(_pSm).forEach(function(_pr){
      var _pt = getTreatment(_pSm[_pr]);
      _pBtns += '<button class="topt tx-post-remove" style="border-color:var(--text2);font-weight:700;" '
             +  'title="يزيل الوتد وحده — المعالجة اللبية وباقي ما على السن لا يتغيّر" '
             +  'onclick="removePost(' + n + ',\'' + _pr + '\')">🔩 إزالة «' + escapeHtml(_pt ? _pt.name : 'وتد') + '» — ' + escapeHtml(rootAreaLabelFor(_pr, n)) + '</button>';
    });
    _special = _pBtns + _special;
  }
  /* M287: الفينير — زرُّ إزالته من أي نقرةٍ على السن (نمطُ زرّ الوتد)؛ يزيل الفينير وحده */
  var _vnSm = teethMap[String(n)] || {};
  if (_vnSm[VENEER_SURFACE]) {
    var _vnT = getTreatment(_vnSm[VENEER_SURFACE]);
    _special = '<button class="topt tx-veneer-remove" style="border-color:var(--text2);font-weight:700;" '
             + 'title="يزيل الفينير وحده — باقي ما على السن لا يتغيّر" '
             + 'onclick="removeVeneer(' + n + ')">🦷 إزالة «' + escapeHtml(_vnT ? _vnT.name : 'فينير') + '»</button>' + _special;
  }
  /* بند ٢ (طلب المالك 21/12/2026): سنٌّ عليه علاجٌ بحاجة متابعة ⇒ «🔁 متابعة» تفتح نافذةَ المتابعة مباشرةً (لا عبر تبويب الجلسات) —
     علاجاتُ السنّ ورفقتُها محدّدة. خارج العلاج الجماعي والجسر البديل (مساران لجلسةٍ جديدة لا لمتابعة). */
  var _fuBn = document.getElementById('toothFuBanner');
  if (_fuBn) {
    var _fuOk = !window.__regionalPickerMode && !_altBridge && typeof fuToothBases === 'function';
    var _fuTB = _fuOk ? fuToothBases(n) : [];
    /* بند ٣ (22/12/2026): لا شيءَ مفتوح لكن عليه تاجٌ/جسرٌ/فينيرٌ/Inlay مكتمل ⇒ الشريطُ نفسُه يعرض «🔁 إعادة إلصاق» */
    var _fuRB = (_fuOk && !_fuTB.length && typeof fuToothRecement === 'function') ? fuToothRecement(n) : [];
    var _fuBtn = document.getElementById('toothFuBtn');
    document.getElementById('toothFuInfo').textContent = _fuTB.length ? fuToothInfoText(_fuTB) : (_fuRB.length ? fuToothRecementText(_fuRB) : '');
    _fuBtn.setAttribute('data-tooth', (_fuTB.length || _fuRB.length) ? String(n) : '');
    _fuBtn.setAttribute('data-mode', _fuRB.length ? 'recement' : '');
    _fuBtn.textContent = _fuRB.length ? '🔁 إعادة إلصاق' : '🔁 تسجيل زيارة متابعة';
    _fuBn.classList[_fuRB.length ? 'add' : 'remove']('recement');
    _fuBn.style.display = (_fuTB.length || _fuRB.length) ? '' : 'none';   /* أعلى النافذة (نمطُ شريط «علاج مخطّط») — ظاهرٌ بلا تمرير على الهاتف */
  }
  // موقع القلع: removal of a post-extraction site treatment stacks on top too
  if (typeof toothHasSocket === 'function' && toothHasSocket(n)) {
    _special = '<button class="topt tone tone-orange" style="font-weight:700;" onclick="removeSocket(' + n + ')">🦴 إزالة علاج موقع القلع</button>' + _special;
  }

  if (_allowed.length === 0) {
    // Phase 4: only show "add treatment" link to Owner (others would hit blocked page)
    var addLink = '';
    if (!window.SyDentLock || window.SyDentLock.isOwner()) {
      addLink = '<br><a href="treatments.html" style="color:var(--green);text-decoration:none;font-weight:700;">⚙️ أضف علاجاً جديداً</a>';
    }
    container.innerHTML = '<div style="padding:20px;text-align:center;color:var(--text2);font-size:13px;">لا توجد علاجات متاحة لهذه المنطقة.' + addLink + '</div>' + _special;
  } else {
    // Categorized palette: tab bar (⭐شائعة + present categories) sits above the grid.
    _txAllowed = _allowed; _txSpecialHtml = _special; _txTab = 'starred';
    /* سنٌّ مزروع (قرار المالك 19/12/2026): النافذةُ تفتح على تبويب خدمات موقع الزرع (التاجُ أولاً) لا على «المفضلة/الشائعة» —
       مَن يضغط زرعةً يريد تاجَها أو خدمةً على موقعها، لا آخرَ ما استُعمل. التبويباتُ الأخرى تبقى بجانبه. */
    if (isAlreadyImplant && window.SyImplantSvc && window.SyImplantSvc.isTreatment) {
      var _isT = _allowed.filter(function (t) { return window.SyImplantSvc.isTreatment(t); })[0];
      if (_isT) _txTab = _isT.category || 'other';
    }
    /* سنُّ جهازٍ متحرك (بلاغ المالك 27/12/2026: «بس اضغط على الجهاز يطلعلي خدمات الجهاز»): النافذةُ تفتح على خدمات الجهاز — الجسرُ والزرعُ بتبويبيهما */
    if (window.SyDenture && window.SyDenture.has(n) && !_altBridge && !_implantAlt) {
      var _dT = (window.SyDentSvc ? _allowed.filter(function (t) { return window.SyDentSvc.isTreatment(t); })[0] : null) || _allowed.filter(function (t) { return window.SyDenture.isTreatment(t); })[0];
      if (_dT) _txTab = _dT.category || 'other';
    }
    renderTxTabs();
  }
  document.getElementById('toothStep1').style.display = 'block';
  document.getElementById('toothStep2').style.display = 'none';
  document.getElementById('toothFoot').style.display  = 'none';
  snTplRefresh();   /* M95: quick-note picker in the tooth modal too — non-blocking */
  mountToothCostPicker();
  ppDockToothModal(n);   /* DeepCode #20 (v562) — قبل الفتح: التمريرُ ممكنٌ قبل قفل الصفحة تحت النافذة */
  openModal('toothModal');
}

/* DeepCode #20 (v562): نافذةُ العلاج كانت بمنتصف الشاشة فوق المخطط فتغطّي السنَّ المختار نفسه.
   الحاسوب (v577 — قرارُ المالك 5 ت١ 2026 بصورة: «تطلع مرة عاليمين ومرة عاليسار — المفروض دائماً بنص
   الصفحة»): **لا إرساءَ جانبياً** — النافذةُ بمنتصف الشاشة دائماً؛ يبقى الغشاءُ الأخفّ وإبرازُ السن.
   (كان: لوحةٌ بالنصف المقابل لموضع السن — أُلغي.)
   الهاتف (ورقةٌ سفلية أصلاً): السنُّ يُمرَّر لأعلى الشاشة والورقةُ أقصر فيبقى ظاهراً فوقها.
   السنُّ المختار مُبرَز طوال فتح النافذة، ويُزال كلُّ ذلك عند إغلاقها (أيّاً كان مسارُ الإغلاق). */
function ppDockToothModal(n) {
  var m = document.getElementById('toothModal');
  if (!m || n === null || n === undefined) return;
  var prev = document.querySelectorAll('.pp-tooth-sel');
  for (var i = 0; i < prev.length; i++) prev[i].classList.remove('pp-tooth-sel');
  /* السنُّ الظاهر (قد يتكرّر data-tooth بمخططٍ آخر مخفيّ — اللثة) */
  var cand = document.querySelectorAll('[data-tooth="' + String(n).replace(/[^0-9]/g, '') + '"]'), t = null;
  /* عدّةُ عناصر تحمل رقمَ السن نفسه (الأسطح، الجذور، الرقم) — المختارُ أكبرُها الظاهر = السنُّ كاملاً */
  var vis = [];
  for (var k = 0, best = 0; k < cand.length; k++) { var cr = cand[k].getBoundingClientRect(), ar = cr.width * cr.height; if (ar > 0) vis.push(cand[k]); if (ar > best) { best = ar; t = cand[k]; } }
  if (!t) return;
  for (var v = 0; v < vis.length; v++) vis[v].classList.add('pp-tooth-sel');   /* التاجُ والجذورُ والأسطحُ معاً */
  m.classList.add('pp-dock');
  var narrow = window.matchMedia && window.matchMedia('(max-width: 560px)').matches;
  if (narrow) {
    /* المخططُ قرب آخر الصفحة فلا يتّسع التمريرُ لرفع الفكّ السفلي فوق الورقة — مساحةٌ مؤقتة أسفل الصفحة تُزال عند الإغلاق */
    document.documentElement.classList.add('pp-dock-room');
    try { t.scrollIntoView({ block: 'start', inline: 'center' }); window.scrollBy(0, -72); } catch (e) {}
  }   /* v577: الحاسوب بلا إرساءٍ جانبي — المنتصفُ دائماً (pp-dock وحده: غشاءٌ أخفّ + ارتفاعٌ أقصى) */
  if (!m.__ppDockWatch && typeof MutationObserver === 'function') {
    m.__ppDockWatch = true;
    new MutationObserver(function () {
      /* لا تُعدّل الصنفَ إلا إن وُجد ما يُزال — classList.remove يكتب السمةَ ولو بلا تغيير فيُعيد إطلاقَ المراقب (حلقة) */
      if (m.classList.contains('open') || !m.classList.contains('pp-dock')) return;
      m.classList.remove('pp-dock');
      document.documentElement.classList.remove('pp-dock-room');
      var s = document.querySelectorAll('.pp-tooth-sel');
      for (var j = 0; j < s.length; j++) s[j].classList.remove('pp-tooth-sel');
    }).observe(m, { attributes: true, attributeFilter: ['class'] });
  }
}

/* M125: مبدّل عملة سعر العلاج على #toothCost.
   كان مدفوناً بذيل openToothModal بتعليق يدّعي أنه «يخدم المسارات
   الثلاثة» — وهو صحيح للإقليمي (يمرّ من هنا) وكاذب للدفعة: وضع
   التحديد المتعدد يفتح المودال بنفسه ولا ينادي openToothModal إطلاقاً،
   فلم يكن المبدّل يُركّب له قطّ. ولأن الصفّ يبقى بالـDOM بعد تركيبه، كان
   يظهر بالدفعة متى سبقتها فتحة سن مفرد بنفس تحميل الصفحة ويغيب إن دخلها
   الطبيب باردة — ظهورٌ بالصدفة أسوأ من غيابٍ دائم لأنه لا يُعرف متى يُعتمد
   عليه. صار دالة واحدة يناديها كل مسار يفتح المودال — مصدر واحد بلا مرآة
   تنحرف، ومحروسة ستاتيكياً (المجموعة S بحارس المرايا).
   متكررة بأمان: الوحدة ترتدّ لـreset عند وجود الصفّ فلا يُحقن ثانٍ. */
function mountToothCostPicker() {
  try {
    // التفريغ عند التبديل اليدوي صار عقداً مركزياً بالوحدة المشتركة يغطّي
    // كل حقول المال بالمنصة، فسقط التفريغ المشروط المحلي (كان يشترط علاجاً
    // مختاراً من الكتالوج ولا يفرّغ عند العودة لعملته) — القاعدة صارت مطلقة.
    window.SyDentCurPick.mount('toothCost');
  } catch (e) {}
}

/* Switch the modal to "whole tooth" mode without closing */
function switchToWholeTooth() {
  currentSurface = 'WHOLE';
  openToothModal(currentTooth, 'WHOLE');
}

/* Remove a space-maintainer unit: deletes ONLY the SPACER rows of the contiguous
   unit (abutments + gap). Extraction markers are untouched — the gap stays a gap. */
async function removeSpacerUnit(num) {
  if (window.SyDentLock && window.SyDentLock.isDoctorAccountInactive && window.SyDentLock.isDoctorAccountInactive()) {
    showToast('🔒 حسابك غير نشط — لا يمكن تعديل حالة الأسنان');
    return;
  }
  var unit = spacerUnitOf(num);
  var _sp = spacerSessionsForUnit(unit);   /* v488: جلساتُ الحافظ — تُلتقط قبل حذف الصفوف */
  if (!await SyDialog.confirm({ message: 'إزالة حافظ المسافة (الأسنان ' + unit.join('، ') + ')؟\nلن يتغير شيء آخر — السن المقلوع يبقى مقلوعاً.'
      + removalSessionsNote(_sp.planned.length, _sp.done.length), danger: true })) return;
  var _spErr = await clearSpacerRows(unit);
  closeModal('toothModal');
  renderTeeth(); renderStats();
  /* v488: كان التوست ✅ حتى مع فشل الحذف (الخطأ بـconsole فقط — #651) */
  if (_spErr) { showToast('⚠️ تمّ جزئياً — بعض الخطوات لم تُحفظ، تحقّق من الاتصال وأعد المحاولة'); return; }
  var _fu = await followUpRemovedSessions(_sp.planned, _sp.done, 'أُزيل حافظ المسافة. هل تريد حذف '
    + (_sp.planned.length === 1 ? 'جلسته المخطّطة' : 'جلساته المخطّطة (' + _sp.planned.length + ')') + ' من السجل أيضاً؟');
  showToast(removalToast('✅', 'تمت إزالة حافظ المسافة', _fu));
}
/* v488: جلساتُ حافظ المسافة لوحدةٍ بعينها — المخطّطة كلها، والمنجزة إن كان صفُّ الحافظ منجزاً. */
function spacerSessionsForUnit(unit) {
  var doneRow = (unit || []).some(function(t){
    var sm = teethMap[String(t)] || {};
    return sm.SPACER && ((sm.__status && sm.__status.SPACER) || 'completed') === 'completed';
  });
  var ok = function(k){ return !!k && isSpacerKey(k); };
  return { planned: unitSessionsFor(unit, 'planned', ok), done: doneRow ? unitSessionsFor(unit, 'completed', ok) : [] };
}
/* يعيد true إن فشل حذفُ أيّ صف (v488: كان يبتلع الخطأ). */
async function clearSpacerRows(unit) {
  var err = false;
  for (var i = 0; i < unit.length; i++) {
    var tn = String(unit[i]);
    if (!(teethMap[tn] && teethMap[tn].SPACER)) continue;
    var dr = await window.sb.from('teeth_status').delete()
      .eq('doctor_id', currentUser.id).eq('patient_id', patientId)
      .eq('tooth_num', tn).eq('surface', 'SPACER');
    if (dr.error) { console.error('delete spacer entry error:', dr.error); err = true; continue; }
    delete teethMap[tn].SPACER;
    if (teethMap[tn].__status) delete teethMap[tn].__status.SPACER;
    var _restK = Object.keys(teethMap[tn]).filter(function(k){ return k !== '__status'; });
    if (_restK.length === 0) delete teethMap[tn];
  }
  return err;
}

/* Remove a post-extraction site treatment: deletes ONLY the SOCKET row of this tooth.
   The extraction (WHOLE='extracted') is untouched — the tooth stays missing. */
var removeSocket = ppGuarded('removeSocket', _removeSocket_inner, '⏳');   /* v284: قفل + انشغال */

/* v491: إزالةُ الحالة السريرية — **لكلِّ حالةٍ زرُّها**، على أيِّ سطحٍ سُجِّلت (COND · سطحٌ تاجي ·
   مركّب · جذر). منذ v434 صارت سبعٌ من العشر سطحيةً أو تاجيةً-جذرية فلم يكن لها زرُّ إزالة
   (الزرُّ القديم يقرأ COND وحده) ولم يبقَ إلا «سليم (إلغاء)».
   نمطُ المنافسين: Dentrix Ascend وOpen Dental يحذفان **كلَّ عنصرٍ مسجَّلٍ وحدَه** (من ملاحظات السير
   أو من الفحص السريع وقتَ الفحص) — لا زرَّ «إعادة السن» يمسح كلَّ شيء.
   أمانٌ: يُحذف الصفُّ فقط إن كان مفتاحُه **حالةً من المكتبة** — لا يحذف علاجاً أبداً مهما مُرِّر له.
   القاعدة #664 (سؤالُ الجلسات) لا تنطبق: صفُّ الحالة لا جلسةَ له بالبناء (ثلاثُ طبقاتٍ تمنع
   دخولَها السجل — v430/v431)، وهو ما قرّرته كتلة 283 (ج) أيضاً. */
function conditionRowsOf(num){
  var sm = teethMap[String(num)] || {}, out = [];
  for (var k in sm) {
    if (k === '__status' || k === '__review' || k === '__unit' || !sm[k]) continue;
    var d = getCondition(sm[k]);
    if (d) out.push({ surface: k, key: sm[k], def: d });
  }
  return out;
}
function conditionSiteLabel(num, surface, short, key){
  if (surface === COND_SURFACE) return condIsRootDx(key || (teethMap[String(num)] || {})[COND_SURFACE]) ? condRootWord(num) : 'السن كاملاً';   /* 28/11: اللبّي/الحول ذروي «على الجذر» */
  if (surface === FURC_SURFACE) return SURFACE_LABELS.FURC;   /* M314 */
  if (typeof isRootCode === 'function' && isRootCode(surface)) return rootAreaLabelFor(surface, num);
  return (short ? '' : 'السطح ') + surfLabelFor(surface, num);
}
/* v581: التماسُ المفتوح المسجَّل على الجارين معاً — صفوفُ الجار المقابلة لصفِّ (num, sf). مسندٌ واحد تقرؤه
   إزالةُ المودال وإلغاءُ ختم الفحص الأولي (مرآتان بالسلوك نفسه). */
function condContactTwins(num, sf, key){
  var twins = [];
  if (key !== COND_CONTACT_ID || !/^[MD]$/.test(String(sf || ''))) return twins;
  var nbs = proximalNeighbors(num, sf);
  for (var ni = 0; ni < nbs.length; ni++) { var nraw = teethMap[nbs[ni].num]; if (nraw && nraw[nbs[ni].surf] === COND_CONTACT_ID) twins.push(nbs[ni]); }
  return twins;
}
async function deleteContactTwinRows(twins){
  for (var ti = 0; ti < twins.length; ti++) {
    var tw = twins[ti];
    var dr2 = await window.sb.from('teeth_status').delete()
      .eq('doctor_id', currentUser.id).eq('patient_id', patientId)
      .eq('tooth_num', tw.num).eq('surface', tw.surf).eq('treatment_key', COND_CONTACT_ID);
    if (dr2.error) { console.error('delete twin contact row error:', dr2.error); showToast('⚠️ ' + dr2.error.message); continue; }
    if (teethMap[tw.num]) {
      delete teethMap[tw.num][tw.surf];
      if (teethMap[tw.num].__status) delete teethMap[tw.num].__status[tw.surf];
      if (teethMap[tw.num].__review) delete teethMap[tw.num].__review[tw.surf];
      if (!Object.keys(teethMap[tw.num]).filter(function(k){ return k !== '__status' && k !== '__review' && k !== '__unit'; }).length) delete teethMap[tw.num];
    }
  }
}
/* ═══ ج1: إضافةُ سنٍّ زائد من نافذة السن (المكانُ يُختار) · وإزالتُه ═══════════════════════════════
   «➕ سن زائد» بنافذة أي سن ⇒ أربعة أماكن حول هذا السن: بين سنّين (الإنسي) · بين سنّين أو وراء آخر سن
   (الوحشي) · دهليزي · حنكي/لساني. واحدٌ بكل مكان (مكانٌ مشغول يظهر معطّلاً). الإضافةُ صفُّ وجودٍ واحد
   (SN · existing_current — لا «condition» فلا يُقرأ مراقبةً بقائمة المتابعة ولا بالهدل). */
function supPickerHtml(n){
  var up = (normQuad(n) === 1 || normQuad(n) === 2), h = '';
  [['M', 'إنسي'], ['D', 'وحشي'], ['B', 'دهليزي'], ['L', up ? 'حنكي' : 'لساني']].forEach(function(o){
    var c = supCode(n, o[0]); if (!c) return;
    var taken = supExists(c), gone = taken && isExtractionDone(c);
    /* مكانٌ قُلع زائدُه (مخفيٌّ بالمخطط) ⇒ الزرُّ يعيده بمسار «إلغاء القلع» نفسه (أسئلةُ الجلسات كما هي) */
    h += (gone
          ? '<button type="button" class="topt sup-place sup-place-gone" data-sup-where="' + o[0] + '" onclick="undoExtraction(' + c + ')">'
          : '<button type="button" class="topt sup-place" data-sup-where="' + o[0] + '"' + (taken ? ' disabled' : '') + ' onclick="supAdd(' + n + ',\'' + o[0] + '\')">')
       + '<span class="sup-place-k">' + o[1] + '</span><span class="sup-place-v">' + escapeHtml(supName(c)) + '</span>'
       + (gone ? '<span class="sup-place-t">قُلع — اضغط لإعادته</span>' : taken ? '<span class="sup-place-t">موجودٌ هنا</span>' : '') + '</button>';
  });
  return '<div class="sup-picker"><div class="sup-picker-h">مكان السن الزائد حول السن ' + toothRef(n) + '</div>'
       + '<div class="sup-picker-grid">' + h + '</div>'
       + '<button type="button" class="topt sup-picker-back" onclick="supClosePicker()">↩ رجوع للعلاجات</button></div>';
}
function supOpenPicker(n){
  if (window.SyDentSub && window.SyDentSub.blockReadOnly()) return;
  var c = document.getElementById('toothOptsContainer'); if (!c) return;
  var tt = document.getElementById('txTabs'); if (tt) tt.innerHTML = '';
  var m = document.getElementById('toothModal'); if (m) m.classList.add('sup-picking');
  c.innerHTML = supPickerHtml(n);
}
function supClosePicker(){
  var m = document.getElementById('toothModal'); if (m) m.classList.remove('sup-picking');
  if (typeof renderTxTabs === 'function') renderTxTabs();
}
/* ج1 · ج2: ما لا يقبله السنُّ الزائد — مسندٌ واحد تقرؤه نافذةُ السن (isAllowed) والفحصُ الأولي (examAllowed) والتحديدُ
   المتعدد (batchAllowed). null = مسموح (أو ليس سنّاً زائداً). ما يعوّض سناً مفقوداً أو يمتدّ لأسنانٍ أخرى لا يقع عليه،
   والتماسُ المفتوح حدثٌ بين سنَّين بالقوس، وبعد قلعه المنجز لا شيء (يُعاد من منتقي المكان). */
function supTxRefusal(n, t){
  if (!isSupTooth(n) || !t) return null;
  var tp = t.target_part || 'crown';
  if (tp === 'bridge' || tp === 'implant' || tp === 'quadrant' || tp === 'arch' || tp === 'mouth') return 'السن الزائد لا يقبل جسراً ولا زرعة';
  if (t.post_extraction === true || (typeof isSpacerTreatment === 'function' && isSpacerTreatment(t))) return 'السن الزائد لا يقبل علاجات موقع القلع';
  if ((window.SyDenture && (window.SyDenture.isTreatment(t) || window.SyDenture.isTp(tp))) || (window.SyDentSvc && window.SyDentSvc.isTreatment(t))) return 'السن الزائد خارج الجهاز المتحرك';
  if (t.id === COND_CONTACT_ID) return 'التماس المفتوح بين سنَّين بالقوس';
  if (isExtracted(n) && !isExtractionPlanned(n)) return 'السن الزائد مقلوع';
  return null;
}
var supAdd = ppGuarded('supAdd', _supAdd_inner, '⏳');
async function _supAdd_inner(host, where) {
  if (window.SyDentSub && window.SyDentSub.blockReadOnly()) return;
  if (window.SyDentLock && window.SyDentLock.isDoctorAccountInactive && window.SyDentLock.isDoctorAccountInactive()) { showToast('🔒 حسابك غير نشط — لا يمكن تعديل حالة الأسنان'); return; }
  var c = supCode(host, where);
  if (!c) { showToast('⚠️ لا يوجد هذا المكان حول السن ' + host); return; }
  if (supExists(c)) { showToast('⚠️ يوجد ' + supName(c) + ' — واحدٌ بكل مكان'); return; }
  var r = await upsertTeethStatusWithFallback({ doctor_id: currentUser.id, patient_id: patientId, tooth_num: String(c), surface: SUP_SURFACE,
    treatment_key: SUP_KEY, status: 'existing_current', provider_id: null, review_at: null }, { onConflict: 'doctor_id,patient_id,tooth_num,surface' });
  if (r && r.error) { console.error('supAdd:', r.error); showToast('⚠️ ' + r.error.message); return; }
  supMap[String(c)] = { st: 'existing_current' };
  closeModal('toothModal');
  renderTeeth(); renderStats();
  showToast('✅ أُضيف ' + supName(c) + ' — انقره لتسجيل علاجاته');
}
/* الإزالة: تُرفض ما دام عليه علاجٌ مسجَّل بالسجل (منجزٌ أو مخطّط) — يُزال العلاجُ أولاً من نافذته؛
   الحالاتُ والمراقباتُ والموجودُ مسبقاً توثيقٌ يُزال معه بعد التأكيد. */
var supRemove = ppGuarded('supRemove', _supRemove_inner, '⏳');
async function _supRemove_inner(code) {
  if (window.SyDentSub && window.SyDentSub.blockReadOnly()) return;
  if (window.SyDentLock && window.SyDentLock.isDoctorAccountInactive && window.SyDentLock.isDoctorAccountInactive()) { showToast('🔒 حسابك غير نشط — لا يمكن تعديل حالة الأسنان'); return; }
  var tn = String(code); if (!isSupTooth(tn)) return;
  var sess = (sessions || []).filter(function(x){ return x && String(x.tooth_num || '') === tn && (x.status === 'completed' || x.status === 'planned'); });
  var sm = teethMap[tn] || {}, st = sm.__status || {};
  var work = Object.keys(sm).filter(function(k){ return k.charAt(0) !== '_' && sm[k] && (st[k] === 'completed' || st[k] === 'planned' || st[k] === 'referred'); });
  if (sess.length || work.length) {
    await SyDialog.alert({ message: 'على ' + supName(tn) + ' علاجاتٌ مسجّلة (' + (sess.length || work.length) + ').\nأزلها أولاً من نافذته، ثم أزل السن الزائد.' });
    return;
  }
  var docs = Object.keys(sm).filter(function(k){ return k.charAt(0) !== '_' && sm[k]; }).length;
  if (!await SyDialog.confirm({ message: 'إزالة ' + supName(tn) + ' من المخطط؟' + (docs ? '\nويُزال معه ما وُثّق عليه من حالات (' + docs + ').' : ''), danger: true })) return;
  var dr = await window.sb.from('teeth_status').delete()
    .eq('doctor_id', currentUser.id).eq('patient_id', patientId).eq('tooth_num', tn).neq('surface', 'DENTURE');   /* M202: نمطُ كلِّ محوٍ بلا سطح */
  if (dr.error) { console.error('supRemove:', dr.error); showToast('⚠️ ' + dr.error.message); return; }
  delete supMap[tn]; delete teethMap[tn];
  if (window.teethDx) delete window.teethDx[tn];
  closeModal('toothModal');
  renderTeeth(); renderStats();
  showToast('✅ أُزيل ' + supName(tn));
}
var removeCondition = ppGuarded('removeCondition', _removeCondition_inner, '⏳');
async function _removeCondition_inner(num, surface) {
  if (window.SyDentLock && window.SyDentLock.isDoctorAccountInactive && window.SyDentLock.isDoctorAccountInactive()) {
    showToast('🔒 حسابك غير نشط — لا يمكن تعديل حالة الأسنان');
    return;
  }
  var tn = String(num);
  var sf = surface || COND_SURFACE;
  var key = (teethMap[tn] || {})[sf];
  if (!key || !isConditionKey(key)) { showToast('⚠️ لا توجد حالةٌ سريرية على هذا الموضع'); return; }
  var def = getCondition(key), site = conditionSiteLabel(num, sf);
  /* v581: التماسُ المفتوح حدثٌ بين سنّين — إن سجّله الطبيبُ على الجارين معاً (قبل v576 كان الخطّان على سنٍّ واحد
     فاعتاد وسمَهما) فإزالتُه من سنٍّ واحد تُبقي الخطّين (الجارُ يرسم خطَّه وخطَّ جاره بالمسند) ويبدو أنه «لم يُزَل».
     يُحذف صفُّ الجار المقابل معه — هو التماسُ نفسه. */
  var twins = condContactTwins(num, sf, key);
  var twinTxt = twins.length ? '\nويُزال معه تسجيلُه المقابل على ' + twins.map(function(t){ return 'السن ' + t.num + ' (' + surfLabelFor(t.surf, t.num) + ')'; }).join(' و') + ' — هو التماسُ نفسه.' : '';
  if (!await SyDialog.confirm({ message: (condIsDx(def) ? 'إزالة التشخيص «' : 'إزالة الحالة السريرية «') + def.name + '» (' + site + ') عن السن ' + toothRef(num) + '؟' + twinTxt + '\nبقيةُ ما على السن من علاجاتٍ وحالاتٍ لا يتأثر.', danger: true })) return;
  var dr = await window.sb.from('teeth_status').delete()
    .eq('doctor_id', currentUser.id).eq('patient_id', patientId)
    .eq('tooth_num', tn).eq('surface', sf)
    .eq('treatment_key', key);   /* قيدٌ ثانٍ: لا يُحذف إلا صفُّ هذه الحالة بعينها */
  if (dr.error) { console.error('delete condition row error:', dr.error); showToast('⚠️ ' + dr.error.message); return; }
  delete teethMap[tn][sf];
  if (teethMap[tn].__status) delete teethMap[tn].__status[sf];
  if (teethMap[tn].__review) delete teethMap[tn].__review[sf];
  var _restC = Object.keys(teethMap[tn]).filter(function(k){ return k !== '__status' && k !== '__review' && k !== '__unit'; });
  if (_restC.length === 0) delete teethMap[tn];
  await deleteContactTwinRows(twins);   /* v581 */
  closeModal('toothModal');
  renderTeeth(); renderStats();
  showToast('✅ أُزيلت «' + def.name + '» (' + site + ') عن السن ' + toothRef(num));
}
/* v831: إزالةُ وتد الجذر — صفُّه وحده (P… أو صفُّ ما قبل M233 على R…)، بقيدَي السطح والعلاج معاً؛ المعالجةُ اللبية وباقي
   ما على السن لا يُمسّ. جلساتُه (المخطّطة ثم المنجزة للمالك) بنفس أدوات مسارات الإزالة الأخرى (v488). */
var removePost = ppGuarded('removePost', _removePost_inner, '⏳');
async function _removePost_inner(num, surface) {
  if (window.SyDentLock && window.SyDentLock.isDoctorAccountInactive && window.SyDentLock.isDoctorAccountInactive()) {
    showToast('🔒 حسابك غير نشط — لا يمكن تعديل حالة الأسنان');
    return;
  }
  var tn = String(num), sm = teethMap[tn] || {}, key = sm[surface];
  if (!key || !isPostTreatmentKey(key) || !(isPostCode(surface) || isRootCode(surface))) { showToast('⚠️ لا وتد على هذا الجذر'); return; }
  var tr = getTreatment(key), nm = tr ? tr.name : 'الوتد', area = rootAreaLabelFor(surface, num);
  var _pl = plannedToothSessions(num, [surface], function(k){ return k !== key; });
  var _done = completedToothSessionsForRows(num, removedRowsOf(sm, [surface]));
  if (!await SyDialog.confirm({ message: 'إزالة «' + nm + '» عن ' + area + ' للسن ' + toothRef(num) + '؟\nالوتد وحده يُزال — المعالجة اللبية وباقي ما على السن لا يتغيّر.'
      + removalSessionsNote(_pl.length, _done.length), danger: true })) return;
  var dr = await window.sb.from('teeth_status').delete()
    .eq('doctor_id', currentUser.id).eq('patient_id', patientId)
    .eq('tooth_num', tn).eq('surface', surface)
    .eq('treatment_key', key);   /* قيدٌ ثانٍ: لا يُحذف إلا صفُّ هذا الوتد بعينه */
  if (dr.error) { console.error('delete post row error:', dr.error); showToast('⚠️ ' + dr.error.message); return; }
  delete teethMap[tn][surface];
  if (teethMap[tn].__status) delete teethMap[tn].__status[surface];
  if (teethMap[tn].__review) delete teethMap[tn].__review[surface];
  var _restP = Object.keys(teethMap[tn]).filter(function(k){ return k.charAt(0) !== '_'; });
  if (_restP.length === 0) delete teethMap[tn];
  closeModal('toothModal');
  renderTeeth(); renderStats();
  var _fu = await followUpRemovedSessions(_pl, _done, 'أُزيل الوتد. هل تريد حذف '
    + (_pl.length === 1 ? 'جلسته المخطّطة' : 'جلساته المخطّطة (' + _pl.length + ')') + ' من السجل أيضاً؟');
  showToast(removalToast('✅', 'تمت إزالة ' + nm + ' عن ' + area + ' للسن ' + toothRef(num), _fu));
}
/* M287: إزالةُ الفينير — صفُّه وحده (VENEER) بقيدَي السطح والعلاج؛ باقي ما على السن لا يُمسّ. جلساتُه (المخطّطة ثم
   المنجزة للمالك) بنفس أدوات مسارات الإزالة الأخرى (v488)، وحالاتُ الوجه التي حملها (dx) تعود إلى أسطحها. */
var removeVeneer = ppGuarded('removeVeneer', _removeVeneer_inner, '⏳');
async function _removeVeneer_inner(num) {
  if (window.SyDentLock && window.SyDentLock.isDoctorAccountInactive && window.SyDentLock.isDoctorAccountInactive()) {
    showToast('🔒 حسابك غير نشط — لا يمكن تعديل حالة الأسنان');
    return;
  }
  var tn = String(num), sm = teethMap[tn] || {}, key = sm[VENEER_SURFACE];
  if (!key) { showToast('⚠️ لا فينير على هذا السن'); return; }
  var tr = getTreatment(key), nm = tr ? tr.name : 'الفينير';
  var _pl = plannedToothSessions(num, [VENEER_SURFACE], function(k){ return k !== key; });
  var _done = completedToothSessionsForRows(num, removedRowsOf(sm, [VENEER_SURFACE]));
  var _dxBack = dxOf(num, VENEER_SURFACE).filter(function(p){ return p.sf !== VENEER_SURFACE; });
  if (!await SyDialog.confirm({ message: 'إزالة «' + nm + '» عن السن ' + toothRef(num) + '؟\nالفينير وحده يُزال — باقي ما على السن لا يتغيّر.'
      + removalSessionsNote(_pl.length, _done.length), danger: true })) return;
  var dr = await window.sb.from('teeth_status').delete()
    .eq('doctor_id', currentUser.id).eq('patient_id', patientId)
    .eq('tooth_num', tn).eq('surface', VENEER_SURFACE)
    .eq('treatment_key', key);   /* قيدٌ ثانٍ: لا يُحذف إلا صفُّ هذا الفينير بعينه */
  if (dr.error) { console.error('delete veneer row error:', dr.error); showToast('⚠️ ' + dr.error.message); return; }
  delete teethMap[tn][VENEER_SURFACE];
  ['__status', '__review', '__unit', '__prov'].forEach(function(b){ if (teethMap[tn][b]) delete teethMap[tn][b][VENEER_SURFACE]; });
  dxSet(tn, VENEER_SURFACE, null);
  if (_dxBack.length) await dxRestoreAfterRemoval(num, VENEER_SURFACE, _dxBack);   /* حالاتُ الوجه تعود إلى أسطحها */
  var _restV = Object.keys(teethMap[tn] || {}).filter(function(k){ return k.charAt(0) !== '_'; });
  if (teethMap[tn] && _restV.length === 0) delete teethMap[tn];
  closeModal('toothModal');
  renderTeeth(); renderStats();
  var _fu = await followUpRemovedSessions(_pl, _done, 'أُزيل الفينير. هل تريد حذف '
    + (_pl.length === 1 ? 'جلسته المخطّطة' : 'جلساته المخطّطة (' + _pl.length + ')') + ' من السجل أيضاً؟');
  showToast(removalToast('✅', 'تمت إزالة ' + nm + ' عن السن ' + toothRef(num), _fu));
}
async function _removeSocket_inner(num) {
  if (window.SyDentLock && window.SyDentLock.isDoctorAccountInactive && window.SyDentLock.isDoctorAccountInactive()) {
    showToast('🔒 حسابك غير نشط — لا يمكن تعديل حالة الأسنان');
    return;
  }
  var tn = String(num);
  if (!(teethMap[tn] && teethMap[tn].SOCKET)) return;
  /* v488: جلساتُ موقع القلع — تُلتقط قبل حذف الصف */
  var _skPl = plannedToothSessions(num, ['SOCKET']);
  var _skDone = completedToothSessionsForRows(num, removedRowsOf(teethMap[tn], ['SOCKET']));
  if (!await SyDialog.confirm({ message: 'إزالة علاج موقع القلع عن السن ' + toothRef(num) + '؟\nلن يتغير شيء آخر — السن المقلوع يبقى مقلوعاً.'
      + removalSessionsNote(_skPl.length, _skDone.length), danger: true })) return;
  var dr = await window.sb.from('teeth_status').delete()
    .eq('doctor_id', currentUser.id).eq('patient_id', patientId)
    .eq('tooth_num', tn).eq('surface', 'SOCKET');
  if (dr.error) { console.error('delete socket entry error:', dr.error); showToast('⚠️ ' + dr.error.message); return; }
  delete teethMap[tn].SOCKET;
  if (teethMap[tn].__status) delete teethMap[tn].__status.SOCKET;
  var _restK = Object.keys(teethMap[tn]).filter(function(k){ return k !== '__status'; });
  if (_restK.length === 0) delete teethMap[tn];
  closeModal('toothModal');
  renderTeeth(); renderStats();
  var _fu = await followUpRemovedSessions(_skPl, _skDone, 'أُزيل علاج موقع القلع. هل تريد حذف '
    + (_skPl.length === 1 ? 'جلسته المخطّطة' : 'جلساته المخطّطة (' + _skPl.length + ')') + ' من السجل أيضاً؟');
  showToast(removalToast('✅', 'تمت إزالة علاج موقع القلع', _fu));
}

/* M85.2 safety net — after a unit is cleared, a neighbouring retainer can still be
   left behind by data the scope math cannot see: rows of an older, wider unit that
   a re-save shrank, or a legacy row sitting beside uuid rows. Such a leftover is
   provably not a bridge — it holds no pontic — so it is swept here instead of
   making the doctor remove each stranded abutment by hand.
   Deliberately conservative: only runs of <=2 teeth are swept, because an
   ULTRA-legacy unit may store its pontics as WHOLE='bridge' (indistinguishable
   from retainers) and such a unit is always >=3 teeth wide. */
async function sweepOrphanRetainers(clearedUnit) {
  if (!clearedUnit || !clearedUnit.length) return false;
  var arch = (UPPER_T.indexOf(clearedUnit[0]) >= 0) ? UPPER_T : LOWER_T;
  var seen = {}, swept = false;
  for (var i = 0; i < clearedUnit.length; i++) {
    var ci = arch.indexOf(clearedUnit[i]);
    if (ci < 0) continue;
    var cand = [arch[ci-1], arch[ci+1]];
    for (var c = 0; c < cand.length; c++) {
      var t = cand[c];
      if (t == null || seen[t] || !isBridgeTooth(t)) continue;
      var run = bridgeRunOf(t);
      for (var r = 0; r < run.length; r++) seen[run[r]] = 1;
      if (!run.length || run.length > 2) continue;
      var hasPontic = false;
      for (var p = 0; p < run.length; p++) { if (isPonticTooth(run[p])) { hasPontic = true; break; } }
      if (hasPontic) continue;
      for (var m = 0; m < run.length; m++) {
        var mt = String(run[m]);
        var msm = teethMap[mt] || {};
        for (var sk in msm) {
          if (!isBridgeKey(msm[sk])) continue;
          var dr = await window.sb.from('teeth_status').delete()
            .eq('doctor_id', currentUser.id).eq('patient_id', patientId)
            .eq('tooth_num', mt).eq('surface', sk);
          if (dr.error) { console.error('orphan retainer sweep error:', dr.error); continue; }
          delete teethMap[mt][sk];
          if (teethMap[mt].__status) delete teethMap[mt].__status[sk];
          if (teethMap[mt].__unit) delete teethMap[mt].__unit[sk];
          swept = true;
        }
        if (teethMap[mt] && teethMap[mt].__unit && !Object.keys(teethMap[mt].__unit).length) delete teethMap[mt].__unit;
        if (teethMap[mt] && teethMap[mt].__status && !Object.keys(teethMap[mt].__status).length) delete teethMap[mt].__status;
        if (teethMap[mt] && !Object.keys(teethMap[mt]).length) delete teethMap[mt];
      }
    }
  }
  return swept;
}

/* Undo extraction: delete all teeth_status rows for this tooth, redraw */
var undoExtraction = ppGuarded('undoExtraction', _undoExtraction_inner, '⏳');   /* v284: قفل + انشغال */
async function _undoExtraction_inner(num) {
  var _wErr = false;   /* v285: كانت تُظهر توست نجاح حتى مع فشل كتابة (console فقط) */
  // Phase 4.1: defense-in-depth — block destructive ops if locked doctor is inactive
  if (window.SyDentLock && window.SyDentLock.isDoctorAccountInactive && window.SyDentLock.isDoctorAccountInactive()) {
    showToast('🔒 حسابك غير نشط — لا يمكن تعديل حالة الأسنان');
    return;
  }
  /* M202: سنٌّ يعوّضه جهازٌ متحرك لا يعود قائماً والجهازُ عليه — يُزال الجهازُ أولاً (زرُّه بنافذة السن نفسها).
     ج2-أ: إزالةُ جسرٍ يمرّ فوقه ليست إلغاءَ قلع (المقلوعُ يبقى مقلوعاً) ⇒ تمرّ */
  if (window.SyDenture && window.SyDenture.has(num) && !isBridgeTooth(num)) { showToast('🦷 السن ' + toothRef(num) + ' يعوّضه جهاز متحرك — أزل الجهاز أولاً'); return; }
  // Determine the scope: just this tooth, or the whole bridge unit?
  var isPartOfBridge = isBridgeTooth(num);
  /* v488: إلغاءُ قلعٍ عادي يزيل صفَّ القلع + موقع القلع (+ حافظ المسافة إن وُجد) ⇒ نفس السؤالين عن جلساتها.
     تُلتقط قبل الحذف. الجسرُ مساره أدناه (M145-l + المنجز). */
  var _uxPl = [], _uxDone = [];
  if (!isPartOfBridge) {
    var _uxSm = teethMap[String(num)] || {};
    var _uxSurf = Object.keys(_uxSm).filter(function(k){ return k.charAt(0) !== '_' && isExtractionKey(_uxSm[k]); });
    if (_uxSm.SOCKET) _uxSurf.push('SOCKET');
    _uxPl = plannedToothSessions(num, _uxSurf);
    _uxDone = completedToothSessionsForRows(num, removedRowsOf(_uxSm, _uxSurf));
    if (typeof toothHasSpacer === 'function' && toothHasSpacer(num)) {
      var _uxSp = spacerSessionsForUnit(spacerUnitOf(num));
      _uxPl = _uxPl.concat(_uxSp.planned); _uxDone = _uxDone.concat(_uxSp.done);
    }
  }
  var confirmMsg = isPartOfBridge
    ? 'إزالة الجسر فقط؟ (الأسنان المقلوعة ستبقى مقلوعة)'
    : 'إلغاء القلع وإعادة السن ' + toothRef(num) + '؟' + removalSessionsNote(_uxPl.length, _uxDone.length);
  if (!await SyDialog.confirm({ message: confirmMsg, danger: false })) return;

  // If this tooth carries a space maintainer, the appliance is no longer valid
  // once the tooth returns — clear the WHOLE spacer unit first (no orphan wires).
  if (typeof toothHasSpacer === 'function' && toothHasSpacer(num)) {
    if (await clearSpacerRows(spacerUnitOf(num))) _wErr = true;   /* v488: الفشل لم يكن يُحتسب */
  }
  var unitToClear = [num];
  // M85 exact path: rows written since Migration 85 share a unit_id uuid — the
  // unit is simply "every tooth carrying that uuid". No walking, no heuristics,
  // and double/pier abutments (two touching PRESENT retainers inside ONE unit,
  // which the pre-M85.2 adjacency boundary mis-split) delete correctly.
  var clearUnitId = isPartOfBridge ? toothUnitId(num) : null;
  if (isPartOfBridge && clearUnitId) {
    unitToClear = [];
    for (var tk in teethMap) {
      var uu = teethMap[tk].__unit || {};
      for (var us in uu) { if (uu[us] === clearUnitId) { unitToClear.push(parseInt(tk, 10)); break; } }
    }
    if (!unitToClear.length) unitToClear = [num];   // defensive — never zero scope
  } else if (isPartOfBridge) {
    // M85.2: legacy (uuid-less) rows — the unit is parsed from the contiguous
    // bridge run through the "every unit holds >=1 pontic" invariant instead of
    // splitting at every touching retainer (which stranded double/pier retainers).
    unitToClear = legacyBridgeUnitOf(num);
    if (!unitToClear.length) unitToClear = [num];   // defensive — never zero scope
  }

  // M85.2: does this unit store its pontics at the PONTIC surface? If it does,
  // an interior WHOLE='bridge' row is a REAL secondary/pier retainer and must be
  // DELETED, not rewritten to 'extracted' (that would erase a present tooth).
  // Only an ULTRA-legacy unit — zero PONTIC rows — earns the interior heuristic.
  var _unitHasPonticRow = false;
  for (var _phi = 0; _phi < unitToClear.length; _phi++) {
    var _phm = teethMap[String(unitToClear[_phi])] || {};
    if (isBridgeKey(_phm.PONTIC)) { _unitHasPonticRow = true; break; }
  }
  for (var i=0; i<unitToClear.length; i++) {
    var tn = String(unitToClear[i]);
    var sm = teethMap[tn] || {};
    if (isPartOfBridge) {
      // Removing a bridge: delete ONLY bridge entries; keep 'extracted' so previously-extracted teeth stay extracted.
      for (var sk in sm) {
        if (isBridgeKey(sm[sk])) {
          // If the bridge was stored at WHOLE for a tooth that was originally extracted (legacy data),
          // we need to restore the 'extracted' marker so the tooth shows as missing again.
          // Heuristic: if this WHOLE='bridge' tooth is in the middle of the unit (not first/last), it was a pontic.
          // M85: LEGACY units only — a uuid unit stores pontics at PONTIC always, so an
          // interior WHOLE=bridge row there is a REAL secondary/pier retainer; running the
          // heuristic on it would rewrite a present tooth to 'extracted' (data corruption).
          var isInteriorTooth = !clearUnitId && !_unitHasPonticRow && (tn !== String(unitToClear[0]) && tn !== String(unitToClear[unitToClear.length-1]));
          if (sk === 'WHOLE' && isInteriorTooth) {
            // Convert WHOLE='bridge' (legacy pontic) back to WHOLE='extracted'
            var ur = await window.sb.from('teeth_status').upsert({
              doctor_id: currentUser.id, patient_id: patientId,
              tooth_num: tn, surface: 'WHOLE', treatment_key: 'extracted'
            }, { onConflict: 'doctor_id,patient_id,tooth_num,surface' });
            if (ur.error) { console.error('restore extracted error:', ur.error); _wErr = true; }
            teethMap[tn][sk] = 'extracted';
          } else {
            var dr = await window.sb.from('teeth_status').delete()
              .eq('doctor_id', currentUser.id).eq('patient_id', patientId)
              .eq('tooth_num', tn).eq('surface', sk);
            if (dr.error) { console.error('delete bridge entry error:', dr.error); _wErr = true; }
            delete teethMap[tn][sk];
          }
          if (teethMap[tn] && teethMap[tn].__unit) delete teethMap[tn].__unit[sk];   // M85 mirror cleanup
        }
      }
      if (teethMap[tn] && teethMap[tn].__unit && Object.keys(teethMap[tn].__unit).length === 0) delete teethMap[tn].__unit;
    } else {
      // Undoing a plain extraction: delete the 'extracted' marker only
      for (var sk2 in sm) {
        if (isExtractionKey(sm[sk2])) {
          var _xBack = dxOf(tn, sk2);   /* v608: حالاتٌ حملها القلع (كسر…) تعود مع عودة السن */
          var dr2 = await window.sb.from('teeth_status').delete()
            .eq('doctor_id', currentUser.id).eq('patient_id', patientId)
            .eq('tooth_num', tn).eq('surface', sk2);
          if (dr2.error) { console.error('delete extracted error:', dr2.error); _wErr = true; }
          delete teethMap[tn][sk2];
          if (!dr2.error && _xBack.length) await dxRestoreAfterRemoval(tn, sk2, _xBack);
        }
      }
      // A post-extraction site treatment (SOCKET) is no longer valid once the tooth returns —
      // delete its row too so no orphan SOCKET lingers on a now-present tooth.
      if (sm.SOCKET) {
        var drSk = await window.sb.from('teeth_status').delete()
          .eq('doctor_id', currentUser.id).eq('patient_id', patientId)
          .eq('tooth_num', tn).eq('surface', 'SOCKET');
        if (drSk.error) { console.error('delete socket entry error:', drSk.error); _wErr = true; }
        delete teethMap[tn].SOCKET;
        if (teethMap[tn].__status) delete teethMap[tn].__status.SOCKET;
      }
    }
    if (Object.keys(teethMap[tn] || {}).length === 0) delete teethMap[tn];
  }
  // M85.2: sweep any lone retainer the cleared unit left behind (see function docs).
  var _sweptOrphan = isPartOfBridge ? await sweepOrphanRetainers(unitToClear) : false;
  closeModal('toothModal');
  renderTeeth(); renderStats();
  if (_wErr) { showToast('⚠️ تمّ جزئياً — بعض الخطوات لم تُحفظ، تحقّق من الاتصال وأعد المحاولة'); return 'partial'; }
  /* M145-l: مرآةُ M145-k — الزرُّ كان يُزيل الرسم ويترك جلسةَ الجسر المخطّطة بالسجل (خطةٌ وتكلفةٌ بلا رسم).
     الآن يسأل صراحةً عن جلسات الجسر **المخطّطة** على أسنان الوحدة نفسها (المنجزة لا تُعرض — حذفُها قرارٌ
     ماليٌّ لا مكانه هنا)؛ الرفضُ = السلوك السابق حرفياً. الحذفُ عبر delSession القائم (إعادة التوزيع والتدقيق). */
  var _brSess = isPartOfBridge ? bridgeSessionsForRemovedUnit(unitToClear) : [];
  var _delCount = 0, _wantDel = false, _impDrawn = false;
  if (_brSess.length) {
    var _q = 'أُزيل رسمُ الجسر. هل تريد حذف ' + (_brSess.length === 1 ? 'جلسته المخطّطة' : 'جلساته المخطّطة (' + _brSess.length + ')') + ' من السجل أيضاً؟\n\n'
      + _brSess.map(function(x){ return '   – ' + (x.type || 'جسر') + ' — ' + fmt(x.cost || 0) + ' ' + curLblOf(_rowCur(x))
          + ((typeof planOptOf === 'function' && planOptOf(x)) ? ' [خيار ' + ((typeof planLettersLabel === 'function') ? planLettersLabel(x) : PLAN_OPTION_LABELS[planOptOf(x)]) + ']' : ''); }).join('\n')
      + (_brSess.some(function(x){ return !!x.appointment_id; }) ? '\n\n⚠️ منها ما هو مربوط بموعد — الموعد يبقى بالتقويم بلا هذا البند.' : '')
      + '\n\nإن اخترت «أبقِها» تبقى الجلسة بالسجل بلا رسمٍ على المخطط.';
    if (await SyDialog.confirm({ title: 'جلسة الجسر', message: _q, confirmText: 'احذفها', cancelText: 'أبقِها', danger: true })) {
      _wantDel = true;
      for (var _bi = 0; _bi < _brSess.length; _bi++) {
        var _before = sessions.length;
        await delSession(_brSess[_bi].id, { skipConfirm: true });
        if (sessions.length < _before) _delCount++;
      }
    }
  }
  /* v488: المنجزُ كذلك (قرار المالك بعد v482) — جلساتُ الجسر المنجزة على أسنان الوحدة نفسها، المالكُ وحده،
     بعد نافذة المخطّط. لا يمسّ M145-m (يفحص المخطّطة فقط) ولا bridgeChartResync (للمخطّط وحده). */
  var _brDoneFu = { parts: [], warn: false };
  if (isPartOfBridge) {
    var _brDone = unitSessionsFor(unitToClear, 'completed', function(k){ return !!k && isBridgeKey(k); });
    if (_brDone.length) _brDoneFu = await followUpRemovedSessions([], _brDone, '');
  }
  /* M145-m: لم يبقَ للوحدة أيُّ خطة جسر (حُذفت جلساتها أو لم تكن) وبقيت زرعةٌ بديلة مكان سنٍّ مقلوع ⇒
     الزرعةُ تأخذ المخطط — المسارُ نفسه الذي يسلكه حذفُ الجسور من جدول الجلسات (bridgeChartResync). */
  if (isPartOfBridge && !_wErr && !bridgeSessionsForRemovedUnit(unitToClear).length && typeof altImplantsForUnit === 'function') {
    var _imps = altImplantsForUnit(unitToClear);
    if (_imps.length) { try { _impDrawn = await _altChartToImplants({ unitId: null }, _imps); } catch (e) { console.warn('undoExtraction: implant follow-up:', e); } }
  }
  showToast(isPartOfBridge
    ? (((_wantDel && _delCount < _brSess.length) || _brDoneFu.warn ? '⚠️ ' : '✅ ') + 'تمت إزالة الجسر' + (_sweptOrphan ? ' (مع دعامة معلّقة)' : '')
        + (_delCount ? ' وحذف ' + (_delCount === 1 ? 'جلسته المخطّطة' : _delCount + ' من جلساته المخطّطة') : '')
        + (_wantDel && _delCount < _brSess.length ? (_delCount ? ' — وتعذّر حذف الباقي' : ' — لكن تعذّر حذف الجلسة') : '')
        + (_impDrawn ? ' · الزرعةُ البديلة رُسمت مكانه' : '')
        + (_brDoneFu.parts.length ? ' — ' + _brDoneFu.parts.join(' · ') : ''))
    : removalToast('✅', 'تمت إعادة السن ' + toothRef(num), await followUpRemovedSessions(_uxPl, _uxDone, 'أُعيد السن ' + toothRef(num) + '. هل تريد حذف '
        + (_uxPl.length === 1 ? 'العلاج المخطّط' : 'العلاجات المخطّطة (' + _uxPl.length + ')') + ' من السجل أيضاً؟')));
}
/* جلساتُ الجسر المخطّطة على أسنان وحدةٍ أُزيل رسمُها (مطابقةُ المجموعة لا الترتيب). */
function bridgeSessionsForRemovedUnit(unit) {
  if (!unit || unit.length < 2) return [];
  return (sessions || []).filter(function(x){
    if (!x || (x.status || 'completed') !== 'planned') return false;
    if (String(x.tooth_num || '').indexOf(',') === -1 || !_sameToothSet(x.tooth_num, unit)) return false;
    return isBridgeKey(sessionTreatmentKey(x));
  });
}

/* Remove an implant: delete only the implant entry; tooth becomes extracted again (since implants are typically placed in missing tooth slots) */
/* ═══ ج3 (M283 · 20/12/2026): فشلُ الزرعة/إزالتُها بسببها وتاريخها ═══
   الطلب (المالك 19/12): «فشل/إزالة الزرعة بسببها». المراجعة: Sensei Cloud و WinOMS (تاريخُ الإزالة وسببُها بسجل الزرعة) ·
   CareStack Implant Tracker (Failed/Removed بتاريخ) · سجلّات الزرع (فشلٌ مبكر قبل التحميل / متأخر بعده).
   النموذج: زرُّ «إزالة الزراعة» القائم يسأل — لزرعةٍ وُضعت فعلاً (لا لخطة) — عن السبب ثم التاريخ، ويحفظهما بصفّ implant_log
   للسن (removed_at · removal_reason · removal_note)؛ الخيارُ الأول «تصحيح تسجيل» لا يحفظ شيئاً ويُكمل المسارَ القديم حرفياً.
   الإلغاءُ بأي نافذةٍ يخرج قبل أي كتابة. المبكر/المتأخر لا يُخزَّن: يُشتق بملف الزرع من تاجٍ منجز قبل الإزالة. */
var IMPLANT_REMOVAL_REASONS = [
  ['no_osseo', 'لم تندمج بالعظم'], ['periimplantitis', 'التهاب حول الزرعة'], ['fracture', 'كسر الزرعة أو أحد مكوّناتها'],
  ['position', 'وضعية لا تصلح للتعويض'], ['pain', 'ألم أو خدر مستمر'], ['patient', 'طلب المريض'], ['other', 'سبب آخر']
];
function implantRemovalReasonLabel(k) {
  for (var i = 0; i < IMPLANT_REMOVAL_REASONS.length; i++) if (IMPLANT_REMOVAL_REASONS[i][0] === k) return IMPLANT_REMOVAL_REASONS[i][1];
  return '';
}
/* ⇒ null (أُلغي: لا شيءَ يتغيّر) · false (تصحيح تسجيل: لا سجلّ) · { reason, date, note, placed } */
async function implantRemovalAsk(num) {
  var choices = [{ label: 'تصحيح تسجيل', sub: 'سُجّلت الزرعة خطأً — لا يُحفظ شيء بسجل الزرع' }]
    .concat(IMPLANT_REMOVAL_REASONS.map(function (r) { return { label: r[1] }; }));
  var i = await SyDialog.choose({ title: 'سبب إزالة الزرعة — السن ' + toothRef(num),
    message: 'السبب والتاريخ يُحفظان بسجل الزرعة ويظهران بملف الزرع.', choices: choices });
  if (i === null || i === undefined || !(i >= 0) || i > IMPLANT_REMOVAL_REASONS.length) return null;
  if (i === 0) return false;
  var reason = IMPLANT_REMOVAL_REASONS[i - 1][0], today = toDay(), placed = _implantAutoPlacedDate(String(num)) || '';
  var d = await SyDialog.prompt({ title: 'تاريخ إزالة الزرعة', message: 'السن ' + toothRef(num) + ' — ' + IMPLANT_REMOVAL_REASONS[i - 1][1],
    inputType: 'date', value: today, min: placed || '', confirmText: 'متابعة' });
  if (d === null || d === undefined) return null;
  d = String(d).trim();
  if (!/^\d{4}-\d{2}-\d{2}$/.test(d) || isNaN(Date.parse(d + 'T00:00:00Z')) || d > today || (placed && d < placed)) {
    showToast('⚠️ تاريخ الإزالة غير صالح — يكون بين تاريخ الزرع واليوم. لم يتغيّر شيء');
    return null;
  }
  var note = '';
  if (reason === 'other') {
    var t = await SyDialog.prompt({ title: 'سبب الإزالة', message: 'اكتب السبب باختصار (اختياري).', maxlength: 200, value: '', confirmText: 'متابعة' });
    if (t === null || t === undefined) return null;
    note = String(t).replace(/\s+/g, ' ').trim().slice(0, 200);
  }
  return { reason: reason, date: d, note: note, placed: placed };
}
/* يكتب الإزالة بسجل الزرعة: كلُّ صفوف السن غيرِ المُزالة (زرعةٌ واحدة بالموضع) تُختم؛ بلا صفٍّ ⇒ صفٌّ جديد بتاريخ الزرع من جلستها.
   ⇒ true نجح · false تعذّر (المخططُ تغيّر والسببُ لم يُحفظ — يُقال للمستخدم). */
async function implantRemovalSave(num, rm) {
  try {
    var tn = String(num), rows = await _fetchImplantLog();
    var open = rows.filter(function (r) { return String(r.tooth_num) === tn && !r.removed_at; });
    var patch = { removed_at: rm.date, removal_reason: rm.reason, removal_note: rm.note || null }, res;
    if (open.length) {
      res = await window.sb.from('implant_log').update(patch).eq('owner_id', currentUser.id).eq('patient_id', patientId)
        .in('id', open.map(function (r) { return r.id; }));
    } else {
      res = await window.sb.from('implant_log').insert({ owner_id: currentUser.id, patient_id: patientId, tooth_num: tn,
        placed_at: rm.placed || null, removed_at: rm.date, removal_reason: rm.reason, removal_note: rm.note || null });
    }
    if (res.error) throw res.error;
    try { if (typeof logAudit === 'function') await logAudit('implant_log.remove', { entityType: 'implant_log', entityId: (open[0] && open[0].id) || null, patientId: patientId, patientName: (patient && patient.name) || null,
      description: 'السن ' + toothRef(num) + ' — ' + implantRemovalReasonLabel(rm.reason) + (rm.note ? ' (' + rm.note + ')' : '') }); } catch (e) {}
    implantLogCache = null;
    await _fetchImplantLog();
    renderImplantCard();
    return true;
  } catch (e) { console.error('implantRemovalSave:', e); return false; }
}

var removeImplant = ppGuarded('removeImplant', _removeImplant_inner, '⏳');   /* v284: قفل + انشغال */
async function _removeImplant_inner(num) {
  var _wErr = false;   /* v285: كانت تُظهر توست نجاح حتى مع فشل كتابة (console فقط) */
  // Phase 4.1: defense-in-depth — block destructive ops if locked doctor is inactive
  if (window.SyDentLock && window.SyDentLock.isDoctorAccountInactive && window.SyDentLock.isDoctorAccountInactive()) {
    showToast('🔒 حسابك غير نشط — لا يمكن تعديل حالة الأسنان');
    return;
  }
  /* ج2: الزرعةُ دعامةُ جسر ⇒ لا تُزال والجسرُ عليها (محوُ صفوف السن كان يترك الجسرَ بلا دعامة) */
  if (isImplantRetainer(num)) { showToast('🔗 زرعة السن ' + toothRef(num) + ' دعامة جسر — أزل الجسر أولاً ثم الزرعة'); return; }
  /* v488: تُمسح كلُّ صفوف السن ثم يُرسم «مقلوع» ⇒ جلساتُ ما أُزيل (عدا القلع الذي يبقى مرسوماً) تُعرض بالسؤالين.
     تُلتقط قبل الحذف. */
  var _imSm = teethMap[String(num)] || {};
  var _imSurf = Object.keys(_imSm).filter(function(k){ return k.charAt(0) !== '_' && _imSm[k]; });
  var _imPl = plannedToothSessions(num, _imSurf, isExtractionKey);
  /* مراجعة ج1 (20/12/2026): تاجُ الموقع المخطّط جلسةُ فكٍّ لا جلسةُ سن — يُسأل عن حذفه مع مخطّطات الزرعة (لا يُنجز بعدها على موقعٍ بلا زرعة) */
  if (window.SyImplantSvc && window.SyImplantSvc.plannedCrowns) _imPl = _imPl.concat(window.SyImplantSvc.plannedCrowns(num));
  var _imDone = completedToothSessionsForRows(num, removedRowsOf(_imSm, _imSurf).filter(function(r){ return !isExtractionKey(r.key); }));
  var choice = await SyDialog.confirm({ message: 'إزالة الزراعة من السن ' + toothRef(num) + '؟\n\nاضغط موافق لإزالة الزراعة (السن سيعود مقلوعاً)\nاضغط إلغاء للخروج بدون تغيير'
    + removalSessionsNote(_imPl.length, _imDone.length), danger: true });
  if (!choice) return;
  /* ج3: زرعةٌ وُضعت (ليست خطة) ⇒ السببُ والتاريخ قبل أي كتابة؛ الإلغاءُ يخرج والمخططُ كما هو */
  var _rm = false;
  if (!implantRowsAllPlanned(num)) {
    _rm = await implantRemovalAsk(num);
    if (_rm === null) return;
  }
  var tn = String(num);
  // First: wipe ALL surfaces (clears any legacy implant entries on R1/R2/etc.)
  var dAll = await window.sb.from('teeth_status').delete()
    .eq('doctor_id', currentUser.id).eq('patient_id', patientId)
    .eq('tooth_num', tn).neq('surface', 'DENTURE');   /* M202 */
  if (dAll.error) { console.error('clear surfaces error:', dAll.error); _wErr = true; }
  delete teethMap[tn];
  // Then: replace with extracted at WHOLE — typically an implant replaces a missing tooth
  /* v600: القلعُ يعود بحالته الحقيقية — مخطّطاً إن كانت جلسةُ قلعِ السن ما زالت خطة (كان يعود «منجزاً» دائماً
     فيُخفي سنّاً ما زال بالفم)؛ وإلا كما كان حرفياً. */
  var _rxSt = extractionStatusUnderImplant(num);
  var _rxRow = { doctor_id: currentUser.id, patient_id: patientId, tooth_num: tn, surface: 'WHOLE', treatment_key: 'extracted' };
  if (_rxSt === 'planned') _rxRow.status = 'planned';
  var rU = await window.sb.from('teeth_status').upsert(_rxRow, { onConflict: 'doctor_id,patient_id,tooth_num,surface' });
  if (rU.error) { console.error('restore extracted after implant removal error:', rU.error); _wErr = true; }
  teethMap[tn] = (_rxSt === 'planned') ? { WHOLE: 'extracted', __status: { WHOLE: 'planned' } } : { WHOLE: 'extracted' };
  closeModal('toothModal');
  renderTeeth(); renderStats();
  if (_wErr) { showToast('⚠️ تمّ جزئياً — بعض الخطوات لم تُحفظ، تحقّق من الاتصال وأعد المحاولة'); return 'partial'; }
  /* ج3: إزالةٌ بسبب = زرعةٌ حقيقية فشلت — جلساتُها المنجزة تاريخُها فلا يُعرض حذفُها (المخطّطةُ يُسأل عنها كما كان) */
  var _rmOk = _rm ? await implantRemovalSave(num, _rm) : true;
  var _fu = await followUpRemovedSessions(_imPl, _rm ? [] : _imDone, 'أُزيلت الزراعة. هل تريد حذف '
    + (_imPl.length === 1 ? 'جلستها المخطّطة' : 'جلساتها المخطّطة (' + _imPl.length + ')') + ' من السجل أيضاً؟');
  if (!_rmOk) { _fu.warn = true; _fu.parts.unshift('تعذّر حفظ سبب الإزالة بسجل الزرعة'); }
  else if (_rm) _fu.parts.unshift('حُفظ السبب: ' + implantRemovalReasonLabel(_rm.reason));
  showToast(removalToast('✅', 'تمت إزالة الزراعة — السن ' + toothRef(num) + (_rxSt === 'planned' ? ' قلعه مخطّط' : ' مقلوع'), _fu));
}

/* ─── D2 ─── */

// ============================================================
// Phase 3 Feature G — Regional Treatment Area Helpers
// ============================================================
// FDI numbering scheme: tens digit is the quadrant (1=UR, 2=UL, 3=LL, 4=LR for permanent;
// 5=UR, 6=UL, 7=LL, 8=LR for primary teeth). Units digit (1-8) is the tooth number.
// Examples: 11-18 = UR, 21-28 = UL, 31-38 = LL, 41-48 = LR.
function quadrantForTooth(toothNum) {
  if (!toothNum) return null;
  var n = parseInt(supMorph(toothNum), 10);   /* السنُّ الزائد بربع مضيفه */
  if (isNaN(n)) return null;
  var quadrantDigit = Math.floor(n / 10);
  switch (quadrantDigit) {
    case 1: case 5: return 'UR';  // upper right (incl. primary)
    case 2: case 6: return 'UL';  // upper left
    case 3: case 7: return 'LL';  // lower left
    case 4: case 8: return 'LR';  // lower right
    default: return null;
  }
}
function archForTooth(toothNum) {
  var q = quadrantForTooth(toothNum);
  if (!q) return null;
  return (q === 'UR' || q === 'UL') ? 'U' : 'L';
}

// Display labels for regional areas (Arabic) — single source of truth.
var QUADRANT_LABELS = {
  'UR': 'الربع العلوي الأيمن',
  'UL': 'الربع العلوي الأيسر',
  'LL': 'الربع السفلي الأيسر',
  'LR': 'الربع السفلي الأيمن'
};
var ARCH_LABELS = {
  'U': 'الفك العلوي',
  'L': 'الفك السفلي'
};

// Pending state for regional treatment (parallel to currentSurface for tooth-based flow).
var pendingRegionalType = null;     // 'quadrant' / 'arch' / 'mouth'
var pendingRegionalQuadrant = null; // 'UR' / 'UL' / 'LR' / 'LL' — first of the selection (title/compat)
var pendingRegionalQuadrants = [];  // M85.2 multi-quadrant: full selection; save loops it (one session per quadrant)
var pendingRegionalArch = null;     // 'U' / 'L' — first of the selection (title/compat)
var pendingRegionalArches = [];     // M85.2 multi-arch: full selection; save loops it (one session per arch)

// Open the regional area picker modal. For 'mouth' there's nothing to choose, so we
// skip straight to the cost/notes step. For 'quadrant'/'arch' we show a dropdown
// pre-selected to the auto-detected value (if the user clicked a tooth first).
function openRegionalAreaPicker(status, label, treatPart, autoQuadrant, autoArch) {
  if (window.SyDenture) window.SyDenture.pickerReset();   /* M202: النافذةُ مشتركة مع منتقي الجهاز المتحرك */
  pendingRegionalType = treatPart;
  pendingRegionalQuadrant = null;
  pendingRegionalQuadrants = [];
  pendingRegionalArch = null;
  pendingRegionalArches = [];   // M85.2

  // 'mouth' → no picker needed, jump straight to Step 2 with WHOLE-mouth marker
  if (treatPart === 'mouth') {
    closeModal('toothModal');  // close treatment-list modal if it was open
    proceedToRegionalStep2(status, label);
    return;
  }

  // Populate dropdown based on type
  var sel = document.getElementById('regionalAreaSelect');
  var chipsEl = document.getElementById('regionalQuadChips');
  var titleEl = document.getElementById('regionalAreaTitle');
  var hintEl = document.getElementById('regionalAreaHint');
  if (!sel) return;
  sel.innerHTML = '';
  if (treatPart === 'quadrant') {
    // M85.2: multi-quadrant chips (OpenDental parity — one click charts all
    // selected quadrants). The single-value select is hidden; save creates one
    // session PER selected quadrant at the entered price.
    titleEl.textContent = 'اختر الأرباع — ' + label;
    hintEl.textContent = (autoQuadrant
      ? 'تم اقتراح الربع تلقائياً من السن الذي اخترته. '
      : '') + 'يمكن اختيار أكثر من ربع — تُسجَّل جلسة لكل ربع بالسعر المدخل.';
    pendingRegionalQuadrants = autoQuadrant ? [autoQuadrant] : [];
    sel.style.display = 'none';
    if (chipsEl) { chipsEl.style.display = 'flex'; renderRegQuadChips(); }
  } else if (treatPart === 'arch') {
    // M85.2: multi-arch chips — same pattern as quadrant (e.g. whitening both
    // jaws = one save, one session per arch at the entered price).
    titleEl.textContent = 'اختر الفك — ' + label;
    hintEl.textContent = (autoArch
      ? 'تم اقتراح الفك تلقائياً من السن الذي اخترته. '
      : '') + 'يمكن اختيار الفكين معاً — تُسجَّل جلسة لكل فك بالسعر المدخل.';
    pendingRegionalArches = autoArch ? [autoArch] : [];
    sel.style.display = 'none';
    if (chipsEl) { chipsEl.style.display = 'flex'; renderRegArchChips(); }
  }

  // Close the treatment-list modal so it doesn't sit behind the area picker
  closeModal('toothModal');
  document.getElementById('regionalAreaModal').classList.add('open');
}

/* M85.2: multi-quadrant chips — toggle buttons for UR/UL/LL/LR + «الكل». All
   values are internal constants (no user data → no escaping surface). */
function renderRegQuadChips(){
  var el = document.getElementById('regionalQuadChips'); if (!el) return;
  var html = '';
  ['UR','UL','LL','LR'].forEach(function(q){
    var on = pendingRegionalQuadrants.indexOf(q) !== -1;
    var st = on
      ? 'border:1.5px solid var(--green);color:var(--on-accent,#fff);background:var(--green);font-weight:700;'
      : 'border:1.5px solid var(--border2);color:var(--text2);background:var(--bg2);';
    html += '<button type="button" onclick="regQuadToggle(\'' + q + '\')" style="padding:8px 12px;border-radius:var(--r-md,10px);font-size:13.5px;font-family:inherit;cursor:pointer;' + st + '">'
          + QUADRANT_LABELS[q] + '</button>';
  });
  var all = pendingRegionalQuadrants.length === 4;
  html += '<button type="button" onclick="regQuadAll()" style="padding:8px 12px;border-radius:var(--r-md,10px);font-size:13.5px;font-family:inherit;cursor:pointer;border:1.5px dashed var(--border2);color:var(--text2);background:transparent;">'
        + (all ? 'إلغاء الكل' : 'الفم كامل (4 أرباع)') + '</button>';
  el.innerHTML = html;
}
function regQuadToggle(q){
  var i = pendingRegionalQuadrants.indexOf(q);
  if (i === -1) pendingRegionalQuadrants.push(q); else pendingRegionalQuadrants.splice(i, 1);
  renderRegQuadChips();
}
function regQuadAll(){
  pendingRegionalQuadrants = (pendingRegionalQuadrants.length === 4) ? [] : ['UR','UL','LL','LR'];
  renderRegQuadChips();
}
/* M85.2: multi-arch chips — U/L toggles + «الفكان معاً». Internal constants only. */
function renderRegArchChips(){
  var el = document.getElementById('regionalQuadChips'); if (!el) return;
  var html = '';
  ['U','L'].forEach(function(a){
    var on = pendingRegionalArches.indexOf(a) !== -1;
    var st = on
      ? 'border:1.5px solid var(--green);color:var(--on-accent,#fff);background:var(--green);font-weight:700;'
      : 'border:1.5px solid var(--border2);color:var(--text2);background:var(--bg2);';
    html += '<button type="button" onclick="regArchToggle(\'' + a + '\')" style="padding:8px 12px;border-radius:var(--r-md,10px);font-size:13.5px;font-family:inherit;cursor:pointer;' + st + '">'
          + ARCH_LABELS[a] + '</button>';
  });
  var both = pendingRegionalArches.length === 2;
  html += '<button type="button" onclick="regArchAll()" style="padding:8px 12px;border-radius:var(--r-md,10px);font-size:13.5px;font-family:inherit;cursor:pointer;border:1.5px dashed var(--border2);color:var(--text2);background:transparent;">'
        + (both ? 'إلغاء الكل' : 'الفكان معاً') + '</button>';
  el.innerHTML = html;
}
function regArchToggle(a){
  var i = pendingRegionalArches.indexOf(a);
  if (i === -1) pendingRegionalArches.push(a); else pendingRegionalArches.splice(i, 1);
  renderRegArchChips();
}
function regArchAll(){
  pendingRegionalArches = (pendingRegionalArches.length === 2) ? [] : ['U','L'];
  renderRegArchChips();
}

// User confirmed the area selection — proceed to Step 2 with the selected value.

/* ═══════════════ Orthodontics session fields (start date + duration months) ═══════════════ */
function syncOrthoField(){
  var box = document.getElementById('toothOrthoBox'); if (!box) return;
  var tr = (typeof getTreatment === 'function') ? getTreatment(pendingToothStatus) : null;
  var isOrtho = !!(tr && (tr.category || '') === 'orthodontics');
  box.style.display = isOrtho ? 'block' : 'none';
  if (!isOrtho) { var mi = document.getElementById('toothOrthoMonths'); if (mi) mi.value = ''; }
}
/* ── M85: bridge unit chips (long-span / secondary retainers) ──────────────
   Shown in step 2 ONLY for a bridge-type treatment (built-in 'bridge' OR any
   custom treatment with target_part='bridge' — same predicate as
   persistSpecialTreatment, so custom bridges from the treatments list get the
   identical interaction) picked from an EXTRACTED tooth. Displays the derived
   unit and lets the doctor extend it step by step per side — an extra retainer,
   or across another gap — until the arch stops it (bridgeStep). State lives in pendingBridgeExtra; the save path
   re-resolves through the same resolveBridgeUnit(), so chips and persistence
   can never diverge. Hidden (and thus inert) in every other flow. */
function renderBridgeUnitChips(){
  var row = document.getElementById('bridgeUnitRow'); if (!row) return;
  var tr = (typeof getTreatment === 'function') ? getTreatment(pendingToothStatus) : null;
  var isBridgeCtx = !!((tr && tr.target_part === 'bridge') || pendingToothStatus === 'bridge');
  if (!isBridgeCtx || currentTooth == null || !isExtracted(currentTooth) || window.__batchMode === true) {   /* بالتحديد المتعدد الوحدةُ تُعدَّل على المخطط نفسه */
    row.style.display = 'none'; row.innerHTML = ''; return;
  }
  var res = resolveBridgeUnit(currentTooth);
  if (!res) {
    // M85.1: if the base derivation was blocked by an ADJACENT IMPLANT, tell the
    // doctor here (before save) instead of hiding silently — the save guard
    // repeats the same message as defense in depth.
    var _ibw = bridgeImplantRefusal(currentTooth);   /* ج2: الزرعةُ الملاصقة لا تحمل جسراً (عليها تاجٌ مفرد…) ⇒ يُقال لماذا */
    if (_ibw) {
      row.innerHTML = '<div class="bridge-implant-no" style="font-size:12.5px;color:var(--yellow-ink);border:1.5px solid var(--yellow-bd);border-radius:var(--r-md,10px);padding:7px 10px;background:var(--yellow-bg);">' + escapeHtml(_ibw) + '</div>';
      row.style.display = 'block';
      return;
    }
    /* ج3: سنٌّ كابولي من جسرٍ مسجَّل — لا دعامةَ بعده فلا تُشتقّ وحدتُه من هنا ⇒ يُقال من أين يُعدَّل */
    if (isPonticTooth(currentTooth) && isBridgeTooth(currentTooth)) {
      row.innerHTML = '<div class="bridge-cant-own" style="font-size:12.5px;color:var(--yellow-ink);border:1.5px solid var(--yellow-bd);border-radius:var(--r-md,10px);padding:7px 10px;background:var(--yellow-bg);">' + escapeHtml(bridgeCantOwnMsg(currentTooth)) + '</div>';
      row.style.display = 'block';
      return;
    }
    row.style.display = 'none'; row.innerHTML = ''; return;   // no base abutments → save guard messages
  }
  var _sh = bridgeSharedAbutment(currentTooth);   // told here, before the cost is typed; the save guard repeats it
  if (_sh) {
    row.innerHTML = '<div class="bridge-shared" style="font-size:12.5px;color:var(--yellow-ink);border:1.5px solid var(--yellow-bd);border-radius:var(--r-md,10px);padding:7px 10px;background:var(--yellow-bg);">' + escapeHtml(bridgeSharedMsg(_sh)) + '</div>';
    row.style.display = 'block';
    return;
  }
  var extraSet = {}, cantSet = {};
  res.mesialExtra.concat(res.distalExtra).forEach(function(t){ extraSet[t] = true; });
  res.mesialCant.concat(res.distalCant).forEach(function(t){ cantSet[t] = true; });
  var chips = '';
  for (var i = 0; i < res.unit.length; i++) {
    var t = res.unit[i], isPon = isExtracted(t);
    var st = cantSet[t] ? 'border:1.5px dashed var(--yellow-bd);color:var(--yellow-ink);background:var(--yellow-bg);'   /* ج3: كابولي */
      : isPon
      ? 'border:1.5px dashed var(--border2);color:var(--text3);'
      : isImplant(t) ? 'border:1.5px solid var(--blue);color:var(--blue);font-weight:700;'   /* ج2: دعامةٌ على زرعة */
      : (extraSet[t]
          ? 'border:1.5px solid var(--yellow-bd);color:var(--yellow-ink);font-weight:700;background:var(--yellow-bg);'
          : 'border:1.5px solid var(--green);color:var(--green);font-weight:700;');
    chips += '<span' + (isImplant(t) ? ' class="bridge-chip-implant" title="دعامة على زرعة"' : cantSet[t] ? ' class="bridge-chip-cant" title="كابولي"' : '') + ' style="display:inline-block;padding:3px 9px;border-radius:var(--r-full,999px);font-size:12.5px;' + st + '">' + t + '</span>';
  }
  /* ج2: الوحدةُ تحمل زرعة ⇒ يُقال قبل كتابة التكلفة: أيُّها الزرعة، وتنبيهُ الجمع مع سنٍّ طبيعي (الحفظُ يسأل عنه صراحةً) */
  var _mixT = bridgeMixedNote(res.unit);
  var _impNote = !res.unit.some(function (t) { return isImplant(t); }) ? ''
    : '<div class="bridge-implant-legend" style="font-size:12px;color:var(--text3);margin-top:5px;">الدعامة الزرقاء زرعة — صفّ الزرعة لا يتغيّر</div>'
      + (_mixT ? '<div class="bridge-mixed" style="font-size:12.5px;color:var(--yellow-ink);border:1.5px solid var(--yellow-bd);border-radius:var(--r-md,10px);padding:7px 10px;background:var(--yellow-bg);margin-top:5px;">⚠️ ' + escapeHtml(_mixT) + '</div>' : '');
  function extBtn(side, next){
    var minus = pendingBridgeExtra[side] > 0
      ? '<button type="button" class="topt" style="padding:2px 8px;font-size:12px;" onclick="bridgeExtraAdj(\'' + side + '\',-1)">−</button>' : '';
    var gap = next ? next.slice(0, -1) : [];   // missing teeth crossed on the way to the next retainer
    if (side === 'mesial') gap.reverse();
    var plus = next
      ? '<button type="button" class="topt" style="padding:2px 8px;font-size:12px;border-color:var(--yellow-bd);color:var(--yellow-ink);" onclick="bridgeExtraAdj(\'' + side + '\',1)">'
        + (gap.length ? '+ فجوة ' + gap.join('-') + ' ودعامة ' : '+ دعامة ') + next[next.length - 1] + '</button>' : '';
    return '<span style="display:inline-flex;gap:4px;">' + minus + plus + '</span>';
  }
  /* ج3: زرّا الكابولي لكل طرف (خارج زرَّي الدعامة) — «+ كابولي N» ما دام بعد الطرف مفقودٌ والحدُّ لم يُبلغ */
  function cantBtn(side, next){
    var minus = pendingBridgeCant[side] > 0
      ? '<button type="button" class="topt" style="padding:2px 8px;font-size:12px;" onclick="bridgeCantAdj(\'' + side + '\',-1)">− كابولي</button>' : '';
    var plus = next != null
      ? '<button type="button" class="topt" style="padding:2px 8px;font-size:12px;border-style:dashed;border-color:var(--yellow-bd);color:var(--yellow-ink);" onclick="bridgeCantAdj(\'' + side + '\',1)">+ كابولي ' + next + '</button>' : '';
    return (minus || plus) ? '<span style="display:inline-flex;gap:4px;">' + (side === 'mesial' ? plus + minus : minus + plus) + '</span>' : '';
  }
  /* ج3: «كل الزرعات» بنقرة — يظهر ما دامت الدعامةُ التالية بأحد الطرفين زرعة */
  function nextIsImp(nx) { return !!nx && isImplant(nx[nx.length - 1]); }
  var _allBtn = (nextIsImp(res.nextMesial) || nextIsImp(res.nextDistal))
    ? '<div style="margin-top:6px;"><button type="button" class="topt bridge-all-implants" style="padding:3px 10px;font-size:12.5px;border-color:var(--blue);color:var(--blue);" onclick="bridgeAllImplants()">⟷ مدّ الجسر لكل الزرعات</button></div>' : '';
  var _cantT = bridgeCantNote(res);
  var _cantNote = _cantT ? '<div class="bridge-cant-note" style="font-size:12.5px;color:var(--yellow-ink);border:1.5px solid var(--yellow-bd);border-radius:var(--r-md,10px);padding:7px 10px;background:var(--yellow-bg);margin-top:5px;">⚠️ ' + escapeHtml(_cantT) + '</div>' : '';
  row.innerHTML =
    '<div style="font-size:12px;color:var(--text3);margin-bottom:5px;">وحدة الجسر (الدعامات بالأخضر — دعامة إضافية بالكهرماني):</div>' +
    '<div style="display:flex;flex-wrap:wrap;gap:5px;align-items:center;">' +
      cantBtn('mesial', res.nextCantMesial) + extBtn('mesial', res.nextMesial) + chips + extBtn('distal', res.nextDistal) + cantBtn('distal', res.nextCantDistal) +
    '</div>' + _allBtn + _impNote + _cantNote;
  row.style.display = 'block';
}
function bridgeExtraAdj(side, delta){
  if (delta > 0) {   // a step only where the arch still offers one
    var r = resolveBridgeUnit(currentTooth);
    if (!r || !(side === 'mesial' ? r.nextMesial : r.nextDistal)) return;
  }
  pendingBridgeExtra[side] = Math.max(0, (pendingBridgeExtra[side] || 0) + delta);
  pendingBridgeCant[side] = 0;   /* ج3: طرفٌ تغيّرت دعامتُه الأخيرة يبدأ كابوليُّه من جديد */
  bridgeUnitChanged();
}
/* ج5 (29/12/2026): وحدةٌ تغيّرت من النافذة ⇒ الحالةُ تُراجَع فوراً: دخولُ زرعةٍ مخطّطة يحوّلها «مخطّط» بسببه (كان يُقال عند الحفظ وحده)،
   وخروجُها يعيد عرضَ باقي الحالات */
function bridgeUnitChanged() { renderBridgeUnitChips(); plannedExtStatusUi(); }
/* ج3: خطوةُ كابولي بطرف (+1/−1) — حيث يعرضها القوس وحده */
function bridgeCantAdj(side, delta){
  if (delta > 0) {
    var r = resolveBridgeUnit(currentTooth);
    if (!r || (side === 'mesial' ? r.nextCantMesial : r.nextCantDistal) == null) return;
  }
  pendingBridgeCant[side] = Math.max(0, Math.min(BRIDGE_CANT_MAX, (pendingBridgeCant[side] || 0) + delta));
  bridgeUnitChanged();
}
/* ج3: يمدّ الطرفين ما دامت الدعامةُ التالية زرعة (جسرٌ كامل على زرعات بنقرة) — السنُّ الطبيعي يوقفه */
function bridgeAllImplants(){
  for (var guard = 0; guard < 32; guard++) {
    var r = resolveBridgeUnit(currentTooth); if (!r) break;
    var m = r.nextMesial && isImplant(r.nextMesial[r.nextMesial.length - 1]), d = r.nextDistal && isImplant(r.nextDistal[r.nextDistal.length - 1]);
    if (!m && !d) break;
    if (m) { pendingBridgeExtra.mesial++; pendingBridgeCant.mesial = 0; }
    if (d) { pendingBridgeExtra.distal++; pendingBridgeCant.distal = 0; }
  }
  bridgeUnitChanged();
}
function bridgeCantOwnMsg(n) { return 'السن ' + toothRef(n) + ' كابولي من جسر مسجَّل — عدّل الجسر من فجوةٍ بين دعامتين، أو أزله من الزر أدناه'; }
/* Expected-duration (months) of the active ortho session for an arch — shown in the banner. */
function orthoMonthsForArch(isUpper){
  var __fm = (typeof orthChartFileMonths === 'function') ? orthChartFileMonths(isUpper) : undefined;   // ج6: the file's expected duration when it governs
  if (__fm !== undefined) return __fm;
  if (typeof sessions === 'undefined' || !sessions || !sessions.length) return null;
  var names = orthoTreatmentNames(), side = isUpper ? 'U' : 'L';
  for (var i=0;i<sessions.length;i++){
    var s = sessions[i];
    if (s.tooth_num) continue;
    if (s.status && s.status !== 'completed' && s.status !== 'planned') continue;
    if (!names[s.type]) continue;
    if (typeof orthSessionDrawn === 'function' && !orthSessionDrawn(s)) continue;   // M245: same rule as orthoForArch — the chip and the wire never disagree
    var covers = (!s.quadrant && !s.arch) ? true : s.arch ? (s.arch===side) : s.quadrant ? (String(s.quadrant).charAt(0)===side) : false;
    if (covers) return s.ortho_months || null;
  }
  return null;
}
function confirmRegionalAreaPick() {
  if (window.SyDenture && window.SyDenture.pickerActive()) { window.SyDenture.confirmPick(); return; }   /* M202 */
  if (pendingRegionalType === 'quadrant') {
    // M85.2: chips selection (multi). At least one quadrant required.
    if (!pendingRegionalQuadrants.length) { showToast('⚠️ اختر ربعاً واحداً على الأقل'); return; }
    pendingRegionalQuadrant = pendingRegionalQuadrants[0];   // title/compat
  } else if (pendingRegionalType === 'arch') {
    // M85.2: arch chips (multi). At least one arch required.
    if (!pendingRegionalArches.length) { showToast('⚠️ اختر فكاً واحداً على الأقل'); return; }
    pendingRegionalArch = pendingRegionalArches[0];   // title/compat
  }
  closeModal('regionalAreaModal');
  proceedToRegionalStep2(pendingToothStatus, pendingToothLabel);
}

// Open the cost/notes step for a regional treatment. Reuses the toothModal Step 2
// structure but with currentTooth/currentSurface unset, and an area label that
// describes the region instead of a specific surface.
function proceedToRegionalStep2(status, label) {
  // Reset tooth-specific state — this is a regional treatment, no tooth
  currentTooth = null;
  currentSurface = null;
  currentSurfaces = [];
  currentRootParts = [];
  var _prw = document.getElementById('toothSurfaceChips'); if (_prw) _prw.style.display = 'none';

  // Show the toothModal in Step 2 mode (skip Step 1 treatment list)
  document.getElementById('toothStep1').style.display = 'none';
  document.getElementById('toothStep2').style.display = 'block';
  document.getElementById('toothFoot').style.display  = 'flex';
  condStep2Ui(false);   /* v612: مسارُ المنطقة علاجٌ دائماً */
  syncOrthoField();   // ortho regional treatments → reveal the duration field
  renderBridgeUnitChips();   // M85: regional flow is never a bridge → self-hides (clears stale row)

  // Title reflects the regional scope
  var areaText;
  if (pendingRegionalType === 'mouth') areaText = 'الفم كامل';
  else if (pendingRegionalType === 'quadrant') {
    // M85.2: list every selected quadrant; multi-selection notes per-quadrant pricing.
    var _qList = (pendingRegionalQuadrants.length ? pendingRegionalQuadrants : [pendingRegionalQuadrant])
      .map(function(q){ return QUADRANT_LABELS[q] || q; }).join(' · ');
    areaText = _qList + (pendingRegionalQuadrants.length > 1 ? ' — جلسة لكل ربع بالسعر المدخل' : '');
  }
  else if (pendingRegionalType === 'arch') {
    // M85.2: list every selected arch; both-jaws selection notes per-arch pricing.
    var _aList = (pendingRegionalArches.length ? pendingRegionalArches : [pendingRegionalArch])
      .map(function(a){ return ARCH_LABELS[a] || a; }).join(' · ');
    areaText = _aList + (pendingRegionalArches.length > 1 ? ' — جلسة لكل فك بالسعر المدخل' : '');
  }
  else areaText = '';
  document.getElementById('toothStep2Title').textContent = '🦷 ' + label + ' — ' + areaText;
  document.getElementById('toothModalTitle').textContent = label;

  // Reset notes, date, status picker (same as the tooth flow)
  document.getElementById('toothNotes').value = '';
  document.getElementById('toothDate').value  = toDay();
  pendingTreatStatus = 'completed';
  document.querySelectorAll('#toothStatusPicker .status-opt').forEach(function(b){
    if (b.getAttribute('data-status') === 'completed') b.classList.add('selected');
    else b.classList.remove('selected');
  });
  if (typeof fuNeedSync === 'function') fuNeedSync(true);   /* M211 */
  // Defensive cost field reset (mirrors Feature F's modal init logic)
  var costEl = document.getElementById('toothCost');
  if (costEl) {
    costEl.readOnly = false;
    costEl.style.opacity = '';
    costEl.style.cursor = '';
    costEl.title = '';
  }
  // Phase 3 Feature G: hide the tooth-anchored "🥽 حفظ + إرسال لمخبر" button for
  // regional sessions — saveToothAndOpenLab() writes teeth_status via
  // currentTooth/currentSurface, both null here.
  var labBtn = document.getElementById('toothLabBtn');
  if (labBtn) labBtn.style.display = 'none';
  // M79: regional lab flow — its OWN button routes through saveRegionalAndOpenLab()
  // (session-anchored, no teeth_status write). Shown for orthodontics (fixed ortho
  // defaults needs_lab:false yet still lab-relevant) or any regional treatment
  // flagged needs_lab (e.g. arch denture).
  var regLabBtn = document.getElementById('regionalLabBtn');
  if (regLabBtn) {
    var _regTr = getTreatment(status);
    var _regShowLab = !!(_regTr && ((_regTr.category || '') === 'orthodontics' || _regTr.needs_lab === true)) && labsPlanOk();
    regLabBtn.style.display = _regShowLab ? 'inline-block' : 'none';
  }
  // M86-lab: the batch lab button belongs to the batch flow only — always hidden here
  var _blbHideR = document.getElementById('batchLabBtn');
  if (_blbHideR) _blbHideR.style.display = 'none';
  populateProviderPicker();
  var tr = getTreatment(status);
  var basePrice = tr ? Number(tr.price || 0) : 0;
  document.getElementById('toothCost').value = basePrice;
  toothUnitsSetup(tr, basePrice);   /* v425 (M150) */

  // Reuse the toothModal to show Step 2 (since it has all the cost/notes/status UI)
  document.getElementById('toothModal').classList.add('open');
}

/* ── v266: مدخل «جلسة جديدة» (chart-first) ────────────────────────────
   المودالُ الموازي (sessionModal) كان يحفظ بلا سن/سطح/treatment_key/teeth_status
   وبلا زرّ مخبر — فبقي للجلسات الحرّة فقط. هنا صفر منطق حفظ: نسأل «أين؟» ثم
   نسلّم للمسار القائم حرفياً (openToothModal يتكفّل بحالة السن: مقلوع ⇒ جسر/زرع،
   مزروع ⇒ إزالة، سليم ⇒ كل العلاجات؛ والسطحُ الافتراضي centerSurface). */
function openNewSessionEntry() {
  if (window.SyDentSub && window.SyDentSub.blockReadOnly()) return;   /* M141-ب */
  if (window.__draftMode) { showToast('✏️ أغلق المسودة أولاً'); return; }
  if (window.__historyMode) { showToast('🕰️ عرض تاريخي للقراءة فقط — أنهِ العرض للتعديل'); return; }
  if (window.__examMode) { showToast('🩺 أنهِ وضع الفحص الأولي أولاً'); return; }
  if (window.__batchMode) { showToast('☑️ أنهِ وضع التحديد المتعدد أولاً'); return; }
  if (window.SyDentLock && window.SyDentLock.isDoctorAccountInactive && window.SyDentLock.isDoctorAccountInactive()) {
    showToast('🔒 حسابك غير نشط — لا يمكن تسجيل جلسات جديدة');
    return;
  }
  nseRender();
  openModal('newSessionEntryModal');
}
/* أول علاجٍ مخطَّطٍ على السن (من teethMap) — لتلوين الزر بلونه كالمخطط.
   القلعُ والزرعُ لهما وسمُهما الخاص فيُستثنيان هنا. */
function nseToothTx(n) {
  var sm = teethMap[String(n)] || {};
  for (var k in sm) {
    if (k === '__status' || !sm[k]) continue;
    if (isExtractionKey(sm[k]) || isImplantKey(sm[k])) continue;
    var t = getTreatment(sm[k]);
    if (t) return t;
  }
  return null;
}
function nseRender() {
  var grid = document.getElementById('nseGrid');
  if (!grid) return;
  var rows = [activeUpper(), activeLower()];
  var html = '';
  for (var r = 0; r < rows.length; r++) {
    var arch = rows[r];
    html += '<div class="nse-row' + (arch.length <= 10 ? ' nse-primary' : '') + '">';
    for (var i = 0; i < arch.length; i++) {
      /* الخطُّ الناصف بين الربعين (11|21 · 41|31) — عمودٌ خاص بالشبكة */
      if (i === arch.length / 2) html += '<span class="nse-mid"></span>';
      var n = arch[i];
      var cls = 'nse-t', ttl = '', sty = '';
      if (isImplant(n)) { cls += ' nse-i'; ttl = 'مزروع'; }
      else if (isExtracted(n)) { cls += ' nse-x'; ttl = 'مقلوع — جسر / زرع / موقع القلع'; }
      else {
        var tx = nseToothTx(n);
        if (tx) {
          /* لونُ العلاج من الكتالوج (hex أو var(--*) حصراً — قاعدة #195) */
          var c = /^#[0-9a-fA-F]{3,8}$|^var\(--[a-z0-9-]+\)$/.test(String(tx.fill || '')) ? tx.fill : 'var(--green)';
          var planned = getDominantStatus(n) === 'planned';
          cls += planned ? ' nse-p' : ' nse-tx';
          sty = ' style="border-color:' + c + ';box-shadow:inset 0 -3px 0 ' + c + ';"';
          ttl = (planned ? 'مخطّط: ' : 'عليه علاج: ') + escapeHtml(tx.name || '');
        }
      }
      html += '<button type="button" class="' + cls + '" title="' + ttl + '"' + sty + ' onclick="nsePick(' + n + ')">' + n + '</button>';
    }
    html += '</div>';
  }
  /* ج2: أسنانُ المريض الزائدة (غيرُ المقلوعة) صفٌّ مستقلّ بأسمائها — المدخلُ نفسه (السن ← العلاج ← المنطقة) */
  var _sup = supCodes().filter(function (c) { return !isExtractionDone(c); }).sort();
  if (_sup.length) {
    html += '<div class="nse-row nse-sup">';
    _sup.forEach(function (c) {
      var tx = nseToothTx(c), sty = '', cls = 'nse-t nse-t-sup', ttl = '';
      if (tx) {
        var col = /^#[0-9a-fA-F]{3,8}$|^var\(--[a-z0-9-]+\)$/.test(String(tx.fill || '')) ? tx.fill : 'var(--green)', pl = getDominantStatus(c) === 'planned';
        cls += pl ? ' nse-p' : ' nse-tx'; sty = ' style="border-color:' + col + ';box-shadow:inset 0 -3px 0 ' + col + ';"';
        ttl = (pl ? 'مخطّط: ' : 'عليه علاج: ') + escapeHtml(tx.name || '');
      }
      html += '<button type="button" class="' + cls + '" title="' + ttl + '"' + sty + ' onclick="nsePick(' + c + ')">' + escapeHtml(supName(c)) + '</button>';
    });
    html += '</div>';
  }
  grid.innerHTML = html;   /* أرقامٌ من الثوابت + اسمُ علاجٍ مهرَّب — لا نصّ مستخدم حرّ */
}
function nsePick(n) {
  closeModal('newSessionEntryModal');
  /* v333: مدخلُ «جلسة جديدة» = السن ← العلاج ← المنطقة (نمط Open Dental/Dentrix:
     الإجراءُ أولاً ثم منطقتُه). لا منطقةَ منقورة هنا، فالقائمةُ تعرض علاجاتِ التاج
     والجذر معاً والشرائحُ تظهر بالخطوة الثانية بحسب نوع العلاج. */
  _toothEntryNext = true;
  openToothModal(n);
}
function nseRegional() {
  closeModal('newSessionEntryModal');
  openRegionalTreatmentPicker();
}
function nseFree() {
  closeModal('newSessionEntryModal');
  openSessionModal();
}

// Entry point: user clicks the "+ علاج جماعي" button. Opens Step 1 of toothModal
// filtered to show only regional treatments (target_part in quadrant/arch/mouth).
function openRegionalTreatmentPicker() {
  if (window.__draftMode) { showToast('✏️ أغلق المسودة أولاً'); return; }
  if (window.__examMode) { showToast('🩺 أنهِ وضع الفحص الأولي أولاً'); return; }
  if (window.__batchMode) { showToast('☑️ العلاج الجماعي (ربع/فك/فم) له مساره — أنهِ وضع التحديد المتعدد أولاً'); return; }
  // Reset tooth context — user picked "regional" mode, no specific tooth in mind
  currentTooth = null;
  currentSurface = null;
  // Reuse openToothModal's behavior, then flag it as regional-only via a global
  window.__regionalPickerMode = true;
  // Trigger the same modal open path as normal flow
  openToothModal(null, null);  // tooth=null signals "regional mode"
}

function pickToothTreatment(status, label) {
  pendingToothStatus = status;
  pendingToothLabel  = label;
  if (typeof bumpTxUsage === 'function') bumpTxUsage(status);   // usage ranking for the ⭐شائعة tab
  // Smart routing: pick the right surface based on the treatment's target_part,
  // not where the user clicked. This way the list can stay unified.
  var tr = getTreatment(status);
  var tp = tr ? (tr.target_part || 'crown') : 'crown';
  /* ج4-أ (M208): سياقُ خدمةِ جهازٍ متروك يُمحى مع كل اختيار — قبل أي مسارٍ يعود مبكراً */
  if (window.SyDentSvc) window.SyDentSvc.clearPending();
  if (window.SyBridgeSvc) window.SyBridgeSvc.clearPending();   /* M266 */
  if (window.SyImplantSvc) window.SyImplantSvc.clearPending();   /* M281 */
  /* M202: الجهازُ المتحرك — منتقيه الخاص (الفك ثم الأسنان المعوَّضة)؛ وسياقٌ متروك من فتحةٍ سابقة يُمحى دائماً */
  if (window.SyDenture) {
    window.SyDenture.clearPending();
    if (window.SyDenture.isTp(tp)) {
      var _dArch = (currentTooth && !window.__regionalPickerMode) ? archForTooth(currentTooth) : null;   /* v710: من نافذة سن ⇒ فكُّه */
      window.__regionalPickerMode = false;
      closeModal('toothModal');
      window.SyDenture.openPicker(status, label, _dArch ? { arch: _dArch } : null);
      return;
    }
  }
  /* ج4-أ (M208): خدمةُ جهازٍ متحرك — علاجُ فكٍّ موسوم؛ جهازُه يُحدَّد ثم خطوةُ التكلفة */
  if (window.SyDentSvc) {
    if (window.SyDentSvc.isTreatment(tr)) {
      var _svTooth = (currentTooth && !window.__regionalPickerMode) ? currentTooth : null;
      window.__regionalPickerMode = false;
      closeModal('toothModal');
      window.SyDentSvc.start(status, label, _svTooth ? { tooth: _svTooth } : null);
      return;
    }
  }
  /* M266: خدمةٌ على جسرٍ قائم — جلسةُ فكٍّ مربوطة بأسنان الجسر (بلا رسم) ثم خطوةُ التكلفة */
  if (window.SyBridgeSvc && window.SyBridgeSvc.isTreatment(tr)) {
    var _bsTooth = (currentTooth && !window.__regionalPickerMode) ? currentTooth : null;
    window.__regionalPickerMode = false;
    if (!_bsTooth) { showToast('🔧 خدمةُ الجسر تُسجَّل من نافذة سنٍّ من أسنان الجسر'); return; }
    window.SyBridgeSvc.start(status, label, { tooth: _bsTooth });
    return;
  }
  /* M281: خدمةٌ على موقع زرعة — جلسةُ فكٍّ مربوطة بالسن (بلا رسم) ثم خطوةُ التكلفة */
  if (window.SyImplantSvc && window.SyImplantSvc.isTreatment(tr)) {
    var _isTooth = (currentTooth && !window.__regionalPickerMode) ? currentTooth : null;
    window.__regionalPickerMode = false;
    if (!_isTooth) { showToast('🦴 خدمةُ موقع الزرع تُسجَّل من نافذة السن المزروع أو المفقود'); return; }
    window.SyImplantSvc.start(status, label, { tooth: _isTooth });
    return;
  }
  // ── حافظ مسافة: gap-unit flow (NOT regional) — gated on M61 ──
  var spacerFlow = window.__m61 === true && isSpacerTreatment(tr);
  if (spacerFlow) {
    window.__regionalPickerMode = false;
    if (!currentTooth) { showToast('🧷 انقر السن المفقود على المخطط لتطبيق حافظ المسافة'); closeModal('toothModal'); return; }
    if (!isExtracted(currentTooth)) { showToast('🧷 حافظ المسافة يُطبَّق بالنقر على السن المفقود (المقلوع)'); return; }
  }
  // ── Post-extraction site treatment (ضماد/طعم…): session on the socket only ──
  var socketCtx = !spacerFlow && window.__m61 === true && currentTooth && isExtracted(currentTooth)
                && tr && tr.post_extraction === true && tp !== 'bridge' && tp !== 'implant';
  // Phase 3 Feature G: regional treatments (quadrant/arch/mouth) don't use a specific
  // tooth/surface — they route to a dedicated area picker instead.
  if (!spacerFlow && (tp === 'quadrant' || tp === 'arch' || tp === 'mouth')) {
    // currentTooth may be set (user clicked a tooth then picked a regional treatment)
    // OR null (user opened from "+ علاج جماعي" button). Both paths converge here.
    // Auto-detect the quadrant/arch from the clicked tooth (FDI numbering) if available.
    var autoQuadrant = null, autoArch = null;
    if (currentTooth) {
      autoQuadrant = quadrantForTooth(currentTooth);
      autoArch = archForTooth(currentTooth);
    }
    // Done with the regional-picker entry flag — area picker is the next step
    window.__regionalPickerMode = false;
    openRegionalAreaPicker(status, label, tp, autoQuadrant, autoArch);
    return;
  }
  // Defensive: if user entered via "regional mode" but the treatment list is empty
  // for regional and they somehow picked a tooth-based treatment, fall back gracefully
  // (this branch shouldn't be reachable from the UI because openToothModal filters
  // the list to regional-only when __regionalPickerMode is true).
  if (window.__regionalPickerMode === true) {
    window.__regionalPickerMode = false;
    showToast('⚠️ هذا العلاج يحتاج اختيار سن — استخدم المخطط مباشرة');
    closeModal('toothModal');
    return;
  }
  // Phase 3 Feature G — defensive: clear any stale regional state from a previous
  // workflow that the user abandoned. Without this, a closed-then-reopened modal
  // could carry pendingRegionalType='quadrant' into a tooth-based save and the
  // saveToothTreatment's regional branch would incorrectly fire.
  pendingRegionalType = null;
  pendingRegionalQuadrant = null;
  pendingRegionalQuadrants = [];   // M85.2
  pendingRegionalArch = null;
  pendingRegionalArches = [];   // M85.2
  // Special treatments override:
  /* v430 (M152): حالةُ السن كاملاً تُرسى على سطحٍ محجوز — لا تزاحم WHOLE ولا CROWN_FULL.
     v434: والحالاتُ السطحية/التاجية-الجذرية تبقى **على ما نقره الطبيب حرفاً بحرف**
     (قلحٌ على اللثوي يُسجَّل لثوياً، وكسرٌ على الجذر يُسجَّل على ذلك الجذر)؛ ونقرةُ
     «السن كاملاً» أو «التاج كامل» تُحوَّل إلى COND فلا يُدهس قلعٌ أو زرعٌ أو تاج. */
  if (isConditionKey(status)) {
    if (tr && tr.cond_scope === 'apical') {
      /* 28/11: حول ذروي ⇒ على الجذور دائماً. نقرةُ جذرٍ = ذلك الجذر؛ غيرُها = كل الجذور (يعدّلها منتقي الجذور بالخطوة الثانية) */
      var _rl = condRootList(currentTooth), _onR = _rl.indexOf(String(currentSurface || '')) !== -1;
      window.__dxSites = _onR ? [currentSurface] : _rl.slice();
      currentSurface = window.__dxSites[0];
    }
    else if (tr && tr.cond_scope === 'furc') currentSurface = FURC_SURFACE;   /* M314: خانةُ المفترق أيّاً كان الموضعُ المنقور */
    else if (tr && tr.cond_scope === 'tooth') currentSurface = COND_SURFACE;
    else if (currentSurface === 'WHOLE' || currentSurface === 'CROWN_FULL' || !currentSurface) currentSurface = COND_SURFACE;
  } else if (spacerFlow || socketCtx) {
    currentSurface = 'WHOLE';            // unit/site flows anchor at WHOLE
  } else if (tp === 'implant' || tp === 'bridge') {
    currentSurface = 'WHOLE';
  } else if (tp === 'extraction') {
    currentSurface = 'WHOLE';
  } else if (tp === 'root') {
    // Root treatment: keep the root(s) already selected (single OR composite from
    // the root chips); default to R1 only when a non-root area was clicked
    if (!isRootCode(currentSurface)) currentSurface = 'R1';
  } else if (tp === 'crown_full') {
    currentSurface = 'CROWN_FULL';
  } else if (tp === 'whole' || tp === 'bridge') {
    currentSurface = 'WHOLE';
  } else if (tp === 'crown') {
    // Crown surface treatment: keep the clicked surface, or default to O (occlusal)
    if (isRootCode(currentSurface) || currentSurface === 'WHOLE' || currentSurface === 'CROWN_FULL') {
      currentSurface = 'O';
    }
  }
  // v333: مدخلُ الجلسة الجديدة — المنطقةُ تُبنى من نوع العلاج وتُعرض شرائحُها بالخطوة الثانية
  if (toothEntryMode && !spacerFlow && !socketCtx && currentTooth) {
    toothChipsPlace(true);
    toothEntryArea(tp);
  }
  /* M287: الفينير على الوجه الدهليزي كاملاً — سطحُه المحجوز، بلا شرائح أسطح (الوجهُ كلُّه لا سطحٌ منه) */
  if (isVeneerKey(status) && currentTooth && !spacerFlow && !socketCtx) {
    var _vRef = veneerRefusal(currentTooth, tr);
    if (_vRef) { showToast('🦷 ' + _vRef); return; }
    currentSurface = VENEER_SURFACE; currentSurfaces = [];
    var _vcw = document.getElementById('toothSurfaceChips'); if (_vcw) _vcw.style.display = 'none';
  }
  /* M289: Inlay/Onlay للضواحك والأرحاء الدائمة؛ والـOnlay يغطي حدبةً دائماً — تُضاف الحدبةُ الوظيفية إن غابت (والشرائحُ تعرضها) */
  var _onPick = false; window.__onlayPick = false;
  if (isInlayOnlayTreatment(tr) && currentTooth && !spacerFlow && !socketCtx) {
    var _ioRef = inlayOnlayRefusal(currentTooth, tr);
    if (_ioRef) { showToast('🦷 ' + _ioRef); return; }
    if (isOnlayTreatment(tr)) {
      var _onC = onlaySurfaceCode(currentTooth, currentSurface);
      if (_onC !== currentSurface) {
        currentSurface = _onC; _onPick = true;
        if (currentSurfaces.length) { currentSurfaces = _onC.split(''); renderSurfaceChips(); }
      }
      /* شرائحُ الأسطح تنتقل للخطوة الثانية فيعدّل الطبيبُ الحدبةَ أو يزيد سطحاً (مرآةُ شرائح الوتد) */
      if (currentSurfaces.length && window.__batchMode !== true) { window.__onlayPick = true; _onPick = true; toothChipsPlace(true); renderSurfaceChips(); }
    }
  }
  /* v831: وتد الجذر — يبدأ على الجذر المنقور، وإلا الجذر المعتاد للوتد (postDefaultRoot) لا «كل الجذور»؛ والشرائحُ بالخطوة
     الثانية ليعدّل الطبيبُ الجذر أو يزيد جذراً. currentSurface يبقى R… والتحويلُ إلى P… عند الكتابة (postStoreSurface). */
  window.__postPick = false;
  if (isPostTreatmentKey(status) && currentTooth && !spacerFlow && !socketCtx && window.__batchMode !== true) {
    var _pcS = window.__ppClickedSf, _prS = (/^R[123]$/.test(_pcS || '') && parseInt(_pcS.charAt(1), 10) <= rootsCount(currentTooth)) ? _pcS : postDefaultRoot(currentTooth);
    currentSurface = _prS; currentRootParts = []; window.__postPick = true;
    if (rootsCount(currentTooth) > 1 && !isExtracted(currentTooth) && !isImplant(currentTooth)) { currentRootParts = [_prS]; toothChipsPlace(true); renderRootChips(); }
    else { var _pcw = document.getElementById('toothSurfaceChips'); if (_pcw) _pcw.style.display = 'none'; }
  }
  document.getElementById('toothStep1').style.display = 'none';
  document.getElementById('toothStep2').style.display = 'block';
  document.getElementById('toothFoot').style.display  = 'flex';
  if (window.__postPick === true || currentSurface === VENEER_SURFACE || _onPick) updateToothModalAreaTitle();   /* M287: والفينير · M289: وحدبةُ الـOnlay */
  if (window.SyImplantSvc && window.SyImplantSvc.socketBox) window.SyImplantSvc.socketBox(status);   /* M282: «طعم عظمي (حفاظ سنخ)» — حقلُ نوع الطعم بخطوة التكلفة */
  syncOrthoField();   // tooth treatments aren't ortho → keep the field hidden (resets stale state)
  renderBridgeUnitChips();   // M85: unit chips for bridge-type treatments; hides itself otherwise
  // Build a label that reflects the area type (surface / root / whole)
  var areaLabel;
  if (spacerFlow) areaLabel = 'حافظ مسافة — الفجوة + الجارَين';
  else if (socketCtx) areaLabel = 'موقع القلع';
  else if (tr && tr.target_part === 'bridge') areaLabel = 'جسر — الوحدة موضّحة أدناه';
  else if (currentSurface === FURC_SURFACE) areaLabel = SURFACE_LABELS.FURC;   /* M314 */
  else if (currentSurface === COND_SURFACE) areaLabel = 'حالة سريرية — السن كاملاً';   /* v430 */
  else if (currentSurface === 'WHOLE') areaLabel = 'السن كاملاً';
  else if (currentSurface === 'CROWN_FULL') areaLabel = 'التاج كامل';
  else if (isRootCode(currentSurface)) areaLabel = rootAreaLabelFor(currentSurface, currentTooth);
  else areaLabel = 'السطح ' + surfLabelFor(currentSurface, currentTooth);
  document.getElementById('toothStep2Title').textContent = '🦷 ' + label + ' — السن ' + toothRef(currentTooth) + ' (' + areaLabel + ')';
  var t = getTreatment(status);
  document.getElementById('toothNotes').value = '';
  document.getElementById('toothDate').value  = toDay();
  // Default status = completed; reset visual selection then call pickStatus to pre-fill note
  pendingTreatStatus = 'completed';
  document.querySelectorAll('#toothStatusPicker .status-opt').forEach(function(b){
    if (b.getAttribute('data-status') === 'completed') b.classList.add('selected');
    else b.classList.remove('selected');
  });
  if (typeof fuNeedSync === 'function') fuNeedSync(true);   /* M211 */
  // Phase 3 Feature F: defensively reset cost field's readonly state in case the
  // previous modal session set it to readonly (e.g. user picked 'مراقبة' last time).
  // A: also hide the review-date box + reset its default (status resets to 'completed').
  var _crbR = document.getElementById('condReviewBox');
  if (_crbR) _crbR.style.display = 'none';
  pendingReviewMonths = 3;
  var costEl2 = document.getElementById('toothCost');
  if (costEl2) {
    costEl2.readOnly = false;
    costEl2.style.opacity = '';
    costEl2.style.cursor = '';
    costEl2.title = '';
  }
  // Populate provider picker if there are multiple clinic doctors
  populateProviderPicker();
  // Set price based on selected provider (uses override if available)
  document.getElementById('toothCost').value = t ? getPriceForDoctor(t, pendingProviderId) : '';
  toothUnitsSetup(t, t ? getPriceForDoctor(t, pendingProviderId) : 0);   /* v425 (M150) */
  /* M125: المبدّل يتبع عملة العلاج المختار */
  try { if (t && t.currency) window.SyDentCurPick.set('toothCost', (t.currency === 'USD') ? 'USD' : 'SYP'); } catch (e) {}
  // M125: عملة السعر تأتي من العلاج نفسه — تُضبط ولا تُقفَل. القفل كان يسلب
  // الطبيب حقاً مشروعاً (محاسبة هذا المريض بالدولار على علاجٍ مسعَّر بالليرة)،
  // وبمودال السن يوجد علاجٌ مختار دائماً فكان المبدّل يُولَد مقفولاً ولا يُفتح.
  // الأمان يبقى قائماً بمكان آخر: التبديل اليدوي يُفرّغ الحقل (انظر mount أدناه)
  // فلا يُحفَظ رقم كتالوجٍ بعملةٍ أخرى تحت وسمٍ كاذب.
  try {
    if (t) window.SyDentCurPick.set('toothCost', (t.currency === 'USD') ? 'USD' : 'SYP');
  } catch (e) {}
  // Pre-fill notes for completed (uses completion_note if available, else default_note)
  if (t) {
    var defaultNote = (t.completion_note || t.default_note || '').trim();
    if (defaultNote) document.getElementById('toothNotes').value = defaultNote;
  }
  // Show lab button only for treatments that need a lab
  // بوابة الخطة: الزر سطح إنشاء (يفتح مودال طلب مخبر بعد الحفظ).
  document.getElementById('toothLabBtn').style.display = (needsLab(status) && labsPlanOk()) ? 'inline-block' : 'none';
  // M79: the regional lab button belongs to the regional flow only — always hidden here
  var _rlbHide = document.getElementById('regionalLabBtn');
  if (_rlbHide) _rlbHide.style.display = 'none';
  // M86-lab: the batch lab button belongs to the batch flow only — always hidden here
  var _blbHide = document.getElementById('batchLabBtn');
  if (_blbHide) _blbHide.style.display = 'none';
  if (_altBridge) altBridgeStep2(label);   /* M145-b */
  if (_implantAlt) implantAltStep2(label);   /* v600 */
  condLockStatusPicker(isConditionKey(status));   /* v430: الحالةُ السريرية لا تُسجَّل بأي حالةٍ أخرى */
  if (isConditionKey(status)) return;             /* حقلُ التكلفة مقفولٌ بصفر — لا تركيزَ عليه */
  setTimeout(function(){
    if (document.querySelector('#bridgeUnitRow .bridge-shared')) return;   /* تنبيهُ الدعامة المشتركة يبقى ظاهراً — التمريرُ للكلفة كان يخفيه على الهاتف */
    document.getElementById('toothCost').focus(); document.getElementById('toothCost').select();
  }, 100);
}

function backToStep1() {
  if (window.__onlayPick === true) { window.__onlayPick = false; if (!toothEntryMode) toothChipsPlace(false); }   /* M289: شرائحُ الـOnlay تعود لبيتها بالخطوة الأولى */
  if (window.__postPick === true) { window.__postPick = false; toothChipsPlace(false); var _bcw = document.getElementById('toothSurfaceChips'); if (_bcw) _bcw.style.display = 'none'; currentRootParts = []; }   /* v831: شرائحُ الوتد لا تُورَّث لعلاجٍ آخر */
  document.getElementById('toothStep1').style.display = 'block';
  document.getElementById('toothStep2').style.display = 'none';
  document.getElementById('toothFoot').style.display  = 'none';
}

/* ═══ ما يغطّيه الصفُّ الجديد على السن (22/12/2026 — بلاغُ المالك عن «تحديد متعدد») ═══
   المركّبُ (MOD · R1R2R3) يمحو مفرداتِه، والوتدُ الجديد يمحو صفَّ الوتد القديم على جذره. كان هذا بزرّ «حفظ» وحده، فالتحديدُ المتعدد
   و«حفظ + إرسال لمخبر» يتركان القديمَ مرسوماً تحت الجديد. مصدرٌ واحد للمسارات الثلاثة (القاعدة #197). يعيد حالاتِ ما مُحي (تُحمل). */
async function subsumeCoveredRows(num, sf, key) {
  var _dxCarry = [];
  // Composite restoration (e.g. MOD): it physically occupies all its component
  // surfaces. Clear any existing crown-surface rows on this tooth whose letters are
  // a SUBSET of the new composite (single 'M' / 'MO' subsumed by 'MOD'), so they
  // don't linger underneath. Scoped to composite saves ONLY → single-surface save
  // behavior is unchanged. (Renders precedence is the safety net for rare overlaps.)
  if (isCompositeSurfaceCode(sf)) {
    var _newSet = sf.split('');
    var _smC = teethMap[String(num)] || {};
    var _toDel = [];
    for (var _ck in _smC) {
      if (_ck === '__status' || _ck === sf || !_smC[_ck]) continue;
      if (!/^[MODBLIV]+$/.test(_ck)) continue;  // crown single/composite codes only
      var _isSub = _ck.split('').every(function(l){ return _newSet.indexOf(l) !== -1; });
      if (_isSub) _toDel.push(_ck);
    }
    if (!isConditionKey(key)) _dxCarry = _dxCarry.concat(dxCollectSubsumed(num, _toDel));
    for (var _di=0; _di<_toDel.length; _di++) {
      var _dk = _toDel[_di];
      var _drc = await window.sb.from('teeth_status').delete()
        .eq('doctor_id', currentUser.id).eq('patient_id', patientId)
        .eq('tooth_num', String(num)).eq('surface', _dk);
      if (_drc.error) console.error('composite overlap clear error (' + _dk + '):', _drc.error);
      if (teethMap[String(num)]) {
        delete teethMap[String(num)][_dk];
        ['__status', '__review', '__unit', '__prov'].forEach(function(b){ if (teethMap[String(num)][b]) delete teethMap[String(num)][b][_dk]; });
      }
      dxSet(num, _dk, null);   /* تشخيصُه حُمل على الصفّ الجديد — المرآةُ لا تبقى على صفٍّ مُحي */
    }
  }
  // Composite ROOT treatment (e.g. R1R2R3): it covers all its component roots.
  // Clear any existing root rows on this tooth whose parts are a SUBSET of the
  // new composite (single 'R1' / 'R1R2' subsumed by 'R1R2R3') — exact mirror of
  // the crown-composite subsumption above. Scoped to composite-root saves ONLY.
  if (isCompositeRootCode(sf) || isCompositePostCode(sf)) {   /* v831: ومركّبُ الوتد يضمّ أوتادَ جذوره بالقاعدة نفسها — كلُّ عائلةٍ بصفوفها */
    var _pFam = isPostCode(sf);
    var _newRSet = _pFam ? postCodeParts(sf) : rootCodeParts(sf);
    var _smR = teethMap[String(num)] || {};
    var _toDelR = [];
    for (var _rkc in _smR) {
      if (_rkc === '__status' || _rkc === sf || !_smR[_rkc]) continue;
      if (_pFam ? !isPostCode(_rkc) : !isRootCode(_rkc)) continue;  // root (or post) single/composite codes only — same family
      if (!_pFam && isPostTreatmentKey(_smR[_rkc])) continue;   /* v834: صفُّ وتدٍ قديم على R ليس علاجَ جذر — لا يمحوه المركّبُ الجذري */
      var _isSubR = (_pFam ? postCodeParts(_rkc) : rootCodeParts(_rkc)).every(function(rp){ return _newRSet.indexOf(rp) !== -1; });
      if (_isSubR) _toDelR.push(_rkc);
    }
    if (!isConditionKey(key)) _dxCarry = _dxCarry.concat(dxCollectSubsumed(num, _toDelR));   /* v605: كسرٌ على R1 تحت R1R2R3 */
    for (var _dri=0; _dri<_toDelR.length; _dri++) {
      var _dkr = _toDelR[_dri];
      var _drr = await window.sb.from('teeth_status').delete()
        .eq('doctor_id', currentUser.id).eq('patient_id', patientId)
        .eq('tooth_num', String(num)).eq('surface', _dkr);
      if (_drr.error) console.error('root composite overlap clear error (' + _dkr + '):', _drr.error);
      if (teethMap[String(num)]) {
        delete teethMap[String(num)][_dkr];
        ['__status', '__review', '__unit', '__prov'].forEach(function(b){ if (teethMap[String(num)][b]) delete teethMap[String(num)][b][_dkr]; });
      }
      dxSet(num, _dkr, null);   /* تشخيصُه حُمل على الصفّ الجديد — المرآةُ لا تبقى على صفٍّ مُحي */
    }
  }
  /* v831: وتدٌ جديد يغطّي جذورَ صفِّ وتدٍ قديم (قبل M233، مكتوبٍ على R…) ⇒ القديمُ يُستبدل به — وإلا بقي صفّان لوتدٍ واحد
     وزرُّ إزالةٍ لكلٍّ منهما. صفوفُ القنوات لا تُمسّ: القيدُ بالعلاج أيضاً. */
  if (isPostCode(sf)) {
    var _lgSet = rootCodeParts(postToRoot(sf)), _smL = teethMap[String(num)] || {}, _lgDel = [];
    for (var _lk in _smL) {
      if (_lk.charAt(0) === '_' || !_smL[_lk] || !isRootCode(_lk) || !isPostTreatmentKey(_smL[_lk])) continue;
      if (rootCodeParts(_lk).every(function(rp){ return _lgSet.indexOf(rp) !== -1; })) _lgDel.push(_lk);
    }
    for (var _li = 0; _li < _lgDel.length; _li++) {
      var _lgr = await window.sb.from('teeth_status').delete()
        .eq('doctor_id', currentUser.id).eq('patient_id', patientId)
        .eq('tooth_num', String(num)).eq('surface', _lgDel[_li]).eq('treatment_key', _smL[_lgDel[_li]]);
      if (_lgr.error) { console.error('legacy post row clear error (' + _lgDel[_li] + '):', _lgr.error); continue; }
      delete _smL[_lgDel[_li]];
      ['__status', '__review', '__unit', '__prov'].forEach(function(b){ if (_smL[b]) delete _smL[b][_lgDel[_li]]; });
      dxSet(num, _lgDel[_li], null);
    }
  }
  return _dxCarry;
}
/* هل يغطّي الصفُّ الجديد صفوفاً قائمة على السن؟ (قراءةٌ صرف — الطلبُ الجماعي بالدفعة لا يمرّ إلا إن كان لا شيء يُمحى) */
function coversExistingRows(num, sf, key) {
  var sm = teethMap[String(num)] || {};
  var crown = isCompositeSurfaceCode(sf), root = isCompositeRootCode(sf), post = isPostCode(sf);
  if (!crown && !root && !post) return false;
  return Object.keys(sm).some(function (k) {
    if (k.charAt(0) === '_' || k === sf || !sm[k]) return false;
    if (crown) return /^[MODBLIV]+$/.test(k) && k.split('').every(function (l) { return sf.indexOf(l) !== -1; });
    if (post && isPostCode(k)) { var P = postCodeParts(sf); return isCompositePostCode(sf) && postCodeParts(k).every(function (p) { return P.indexOf(p) !== -1; }); }
    if (!isRootCode(k)) return false;
    var R = rootCodeParts(post ? postToRoot(sf) : sf);
    return (post === isPostTreatmentKey(sm[k])) && rootCodeParts(k).every(function (r) { return R.indexOf(r) !== -1; });
  });
}
/* كلُّ ما يسبق كتابةَ صفّ علاجٍ على سن: يُمحى ما يغطّيه (القلعُ المنجز · التاجُ الكامل · الفينير · المركّب · الوتد) ويعود نصُّ dx_key الذي
   يحمله الصفُّ الجديد ('' ⇒ لا يُرسل العمود، والزنادُ يتولّى السطحَ المفرد كما كان). carried = حالاتٌ جُمعت قبله (مسحُ الزرعة). */
async function writeRowDx(num, sf, key, status, carried) {
  var tr = getTreatment(key), tp = tr ? (tr.target_part || 'crown') : 'crown';
  var carry = (carried || []).slice(), landed = isExtractionLandedStatus(status), x;
  carry = carry.concat(await subsumeCoveredRows(num, sf, key));
  /* v608: قلعٌ منجز/قائم على WHOLE ⇒ تُمحى باقي صفوف السن أولاً وتُحمل حالاتُها على صفّ القلع */
  if (sf === 'WHOLE' && isExtractionKey(key) && landed) {
    x = await wipeToothAfterExtraction(num, patientId); if (x) carry = carry.concat(dxPairs(x));
  }
  /* v609: تاجٌ كامل (على CROWN_FULL أو WHOLE) ⇒ أسطحُ التاج تُمحى (الحالاتُ دائماً، الحشواتُ إن أُنجز) وتُحمل حالاتُها عليه */
  if ((sf === 'CROWN_FULL' || sf === 'WHOLE') && tp === 'crown_full' && status !== 'condition') {   /* «مراقبة» لا تمحو ما على السن */
    x = await subsumeCrownSurfaces(num, landed, patientId); if (x) carry = carry.concat(dxPairs(x));
  }
  /* M287: فينيرٌ منجز/قائم ⇒ ما على الوجه الدهليزي يُمحى (الحالاتُ دائماً) وتُحمل حالاتُه عليه */
  if (sf === VENEER_SURFACE && isVeneerKey(key) && status !== 'condition') {
    x = await subsumeVeneerFace(num, landed, patientId); if (x) carry = carry.concat(dxPairs(x));
  }
  if (status === 'condition' || isConditionKey(key)) return '';
  /* v605: الصفُّ يحمل حالاتِ ما محاه (+ حالةَ صفّه/تشخيصَه القائم) */
  if (carry.length) return dxJoin(carry.concat(dxCollectSubsumed(num, [sf])));
  /* v610: استبدالُ صفِّ **علاجٍ** يحمل ملاحظةً/تشخيصاً على السطح نفسه ⇒ الصفُّ الجديد يحمله صراحةً ومرقّىً
     (الملاحظةُ تصير تشخيصَه) — الزنادُ لا يحمل إلا حالة→علاج، فكانت العلامةُ «!» تبقى على البديل وتعود «ملاحظة»
     بعد إنجازه. صفُّ الحالة المفرد يبقى للزناد كما بـv606. */
  var sm = teethMap[String(num)] || {}, cur = sm[sf];
  var curCond = cur && isConditionKey(cur) && ((sm.__status && sm.__status[sf]) || 'completed') === 'condition';
  return (cur && !curCond) ? dxJoin(dxCollectSubsumed(num, [sf])) : '';
}
/* ── علاجُ «السن كاملاً» (WHOLE) والرسم ──
   الأشعةُ وما يشبهها تشخيصٌ لا أثرَ له على السن: جلسةٌ بلا صفّ مخطط. كان صفُّها يُكتب على WHOLE فيمحو دعامةَ الجسر أو القلعَ المخطّط
   أو بترَ اللب (صفٌّ واحد لكل سطح). وغيرُها من علاجات «السن كاملاً» لا يزيح جسراً ولا قلعاً ولا زرعة: تُسجَّل جلستُه ويبقى الرسم. */
function txNoChart(t) {
  if (!t || (t.target_part || '') !== 'whole' || t.post_extraction === true || t.pulpotomy === true) return false;
  return (t.category || '') === 'diagnostic' || t.id === 'xray' || /أشعة/.test(t.name || '');
}
function wholeRowHolder(num, key) {
  var t = getTreatment(key);
  if (!t || (t.target_part || '') !== 'whole' || t.post_extraction === true) return '';
  var k = (teethMap[String(num)] || {}).WHOLE;
  if (!k || k === key) return '';
  return isBridgeKey(k) ? 'دعامة جسر' : (isExtractionKey(k) ? 'عليه قلع' : (isImplantKey(k) ? 'مزروع' : (txNoChart(t) ? 'عليه علاج مسجَّل' : '')));   /* 23/12/2026: أشعةٌ «موجودة مسبقاً» كانت تمحو رسمَ بتر اللب */
}
/* جلسةٌ بلا رسم؟ (منجز/مخطّط وحدهما ينشئان جلسة — «موجود مسبقاً» توثيقُ مخططٍ صرف فلا معنى له بلا رسم) */
function wholeSessionOnly(num, key, status) {
  return (status === 'completed' || status === 'planned') && (txNoChart(getTreatment(key)) || !!wholeRowHolder(num, key));
}
/* v260: السطحُ يحمل صفاً واحداً — علاجٌ مخطّط آخر عليه يُستبدل بالرسم. تأكيدٌ واحد قبل أي كتابة، لكل المسارات (units = [{n, s}] بسطح التخزين). */
async function confirmReplacePlanned(units, key, label) {
  var hits = [];
  units.forEach(function (u) {
    var sm = teethMap[String(u.n)] || {}, k = sm[u.s] || null;
    if (k && k !== key && ((sm.__status && sm.__status[u.s]) || 'completed') === 'planned') hits.push({ n: u.n, k: k });
  });
  if (!hits.length) return true;
  var nm = function (h) { var t = getTreatment(h.k); return t ? t.name : h.k; };
  var tail = '\n\nالمخطّط يعرض علاجاً واحداً لكل سطح — سيُعرض «' + label + '» مكانه، '
           + 'وتبقى الجلستان معاً بسجل الجلسات (ويظهران بتلميح السن).\n\nمتابعة؟';
  var msg = units.length === 1
    ? 'هذا السطح عليه علاجٌ مخطّط آخر: ' + nm(hits[0]) + tail
    : 'أسنانٌ عليها علاجٌ مخطّط آخر على السطح نفسه:\n' + hits.map(function (h) { return 'السن ' + toothRef(h.n) + ' — مخطّط عليه: ' + nm(h); }).join('\n') + tail;
  return await SyDialog.confirm({ message: msg, danger: false });
}

/* ── Shared special-treatment persistence (Rule #197 write-path parity) ──
   BRIDGE / SPACE-MAINTAINER / IMPLANT need multi-row or pre-wipe writes. This
   single helper is called by BOTH save paths (saveToothTreatment and
   saveToothAndOpenLab) so the unit logic can never diverge again — the lab
   path previously wrote one plain row, which for a bridge overwrote
   WHOLE='extracted' on the missing tooth and skipped the abutments entirely.
   Reads the same module-level pending* / currentTooth state as the callers.
   Returns:
     { blocked:true }                        → clinical guard rejected; caller returns
     { handled:true, bridgeUnit|spacerUnit } → unit fully persisted; caller skips
                                               its plain single-row write
     { handled:false, implantWiped? }        → caller proceeds with its normal write */
async function persistSpecialTreatment() {
  var pendingTr = getTreatment(pendingToothStatus);
  var pendingTp = pendingTr ? (pendingTr.target_part || 'crown') : 'crown';
  var isBridgeTreatment = (pendingTp === 'bridge') || (pendingToothStatus === 'bridge');
  // ── Clinical guard (primary teeth) ──
  // Implants are never charted on a deciduous tooth number: fixtures are placed
  // after growth completion, at which point the site belongs to the permanent
  // tooth. Explicit message instead of charting a clinically-invalid record.
  if (pendingTp === 'implant' && isPrimaryTooth(currentTooth)) {
    showToast('🦷 الزراعة لا تُسجَّل على سن لبني — حوّل الموضع للسن الدائم ثم خطّطها');
    return { blocked: true };
  }
  /* ج2-أ (v717): حارسُ ج1 (لا زرعةَ ولا جسرَ على سنٍّ يعوّضه جهاز) رُفع — كلُّ محوٍ للسن أدناه يستثني صفَّ الجهاز (neq DENTURE) فيتعايشان */
  if (pendingTp === 'implant' && _altBridge) {
    /* M145-e: زرعةٌ بديلة للجسر = جلسةُ سجلٍّ فقط على السن المقلوع — صفر كتابة على المخطط،
       وقبل أي مسحٍ مسبق (مسحُ الزرعة العادي كان سيحذف صفّ القلع وصفّ الوهمي معاً). */
    if (pendingTreatStatus !== 'planned' || _altBridge.unit.indexOf(parseInt(currentTooth, 10)) < 0
        || !isExtracted(currentTooth) || isPrimaryTooth(currentTooth) || !altBridgeContext(currentTooth)) {
      showToast('⚠️ الزرعة البديلة تُضاف كعلاجٍ مخطّط على السن المقلوع من جسرٍ مخطّط');
      return { blocked: true };
    }
    currentSurface = 'WHOLE';
    return { handled: true, altImplant: true, altUnit: _altBridge.unit.slice() };
  }
  /* v600: زرعةٌ على سنٍّ قلعُه ما زال مخطّطاً = جلسةُ خطةٍ فقط (نمط M145-e) — **صفر مسح**. مسحُ الزرعة
     العادي أدناه كان يحذف صفَّ القلع المخطّط وكلَّ علاجات السن المخطّطة (اختفى قلعُ 45 من المخطط هكذا)؛
     السنُّ يبقى مرسوماً قائماً بـ✕، والزرعةُ تظهر بتلميحه وبالخطة، وتُرسم عند إنجاز القلع. */
  if (pendingTp === 'implant' && !_altBridge && !_implantAlt && window.__examMode !== true && isExtractionPlanned(currentTooth)
      && !isBridgeKey((teethMap[String(currentTooth)] || {}).PONTIC)) {
    if (pendingTreatStatus !== 'planned') {
      showToast('🔩 قلعُ السن ' + toothRef(currentTooth) + ' ما زال مخطّطاً — الزرعة تُضاف كعلاجٍ مخطّط وتُرسم عند إنجاز القلع');
      return { blocked: true };
    }
    currentSurface = 'WHOLE';
    return { handled: true, implantPending: true };
  }
  /* v600: «جسر بديل للزرعة» — تحويلُ صفّ الزرعة المخطّطة لصفّ قلع ثم رسمُ الجسر بمساره العادي (استدعاءٌ
     ذاتي بالوضع مُطفأ)؛ رفضُ أيّ حارسٍ للجسر ⇒ استعادةُ الزرعة كما كانت حرفياً. */
  if (isBridgeTreatment && _implantAlt) {
    var _ia = _implantAlt;
    if (pendingTreatStatus !== 'planned' || parseInt(currentTooth, 10) !== _ia.tooth || !isImplant(currentTooth) || !implantRowsAllPlanned(currentTooth)) {
      showToast('⚠️ الجسر البديل يُضاف كعلاجٍ مخطّط لزرعةٍ مخطّطة فقط');
      return { blocked: true };
    }
    var _iaBefore = await _implantAltToExtraction(currentTooth);
    if (!_iaBefore) { showToast('⚠️ تعذّر تجهيز موقع الزرعة للجسر — لم يتغيّر شيء'); return { blocked: true }; }
    _implantAlt = null;
    var _iaRes;
    try { _iaRes = await persistSpecialTreatment(); } catch (e) { console.warn('implant-alt bridge:', e); _iaRes = { blocked: true }; }
    if (!_iaRes || _iaRes.blocked || !_iaRes.bridgeUnit) {
      await _implantAltRestore(_ia.tooth, _iaBefore);
      renderTeeth();
      return { blocked: true };
    }
    _iaRes.implantAltBridge = true;
    return _iaRes;
  }
  /* 23/12/2026: علاجُ موقعٍ/حافظُ مسافة فوق قلعٍ لم يُنجز — حارسُ الكتابة لكل المسارات (الجسرُ أدناه بوحدته النهائية) */
  if (!isBridgeTreatment) { var _pxS = plannedExtRefusal(pendingToothStatus, pendingTreatStatus); if (_pxS) { showToast(_pxS); return { blocked: true }; } }
  /* 22/12/2026: أشعةٌ أو علاجُ «سن كامل» على دعامةِ جسرٍ/قلعٍ/زرعة ⇒ جلسةٌ بلا مساسٍ بالمخطط */
  if (pendingTp === 'whole' && window.__examMode !== true) {
    if (wholeSessionOnly(currentTooth, pendingToothStatus, pendingTreatStatus)) {
      currentSurface = 'WHOLE';
      return { handled: true, sessionOnly: true, holder: wholeRowHolder(currentTooth, pendingToothStatus) };
    }
    var _wh = wholeRowHolder(currentTooth, pendingToothStatus);
    if (_wh) { showToast('⚠️ السن ' + toothRef(currentTooth) + ' ' + _wh + ' — لا يُرسم فوقه علاجُ «السن كاملاً»'); return { blocked: true }; }
  }
  if (isBridgeTreatment && _altBridge) {
    /* M145-b: جسرٌ بديل = جلسةُ سجلٍّ فقط لنفس الوحدة — صفر كتابة على المخطط. */
    if (pendingTreatStatus !== 'planned' || _altBridge.unit.indexOf(parseInt(currentTooth, 10)) < 0 || !altBridgeContext(currentTooth)) {
      showToast('⚠️ الجسر البديل يُضاف كعلاجٍ مخطّط لجسرٍ مخطّط فقط');
      return { blocked: true };
    }
    return { handled: true, bridgeUnit: _altBridge.unit.slice(), altBridge: true };
  }
  if (isBridgeTreatment) {
    // ── Clinical guard (audit fix #4) ──
    // A bridge is charted by clicking the MISSING tooth (the gap); abutments are
    // derived automatically. Applying it from a PRESENT tooth would silently turn
    // that healthy tooth into a DB pontic with no extraction record (inconsistent
    // ghost after reload). Same pattern as the space-maintainer guard.
    if (!isExtracted(currentTooth)) {
      showToast('🌉 الجسر يُطبَّق بالنقر على السن المفقود (المقلوع) — الدعامات تُحدَّد تلقائياً');
      return { blocked: true };
    }
    var abuts = findBridgeAbutments(currentTooth, true);
    // ── Clinical guard (primary teeth) ──
    // Conventional bridges are never made on deciduous teeth: their roots resorb &
    // exfoliate, and a fixed prosthesis would block the permanent successor's
    // eruption (standard of care: a space maintainer). This also fixes a silent
    // no-op: the unit math below maps abutments against the PERMANENT arch
    // (UPPER_T/LOWER_T), so primary numbers returned indexOf=-1 → empty unit →
    // nothing was saved, with no error and no message.
    var _brProbe = [currentTooth, abuts.mesial, abuts.distal].concat(abuts.gap || []);
    for (var _bp = 0; _bp < _brProbe.length; _bp++) {
      if (_brProbe[_bp] != null && isPrimaryTooth(_brProbe[_bp])) {
        showToast('🦷 الجسر التقليدي لا يُطبَّق على الأسنان اللبنية — البديل السريري: «حافظ مسافة»');
        return { blocked: true };
      }
    }
    // ── Clinical guard (M85.1): implant adjacent to the gap ──
    // findBridgeAbutments now STOPS at implants; a blocked side means the bridge
    // body would have to cross a fixture site — clinically invalid for a
    // conventional bridge. Specific message instead of the generic one.
    /* ج2 (27/12/2026): الزرعةُ الملاصقة دعامةٌ للجسر؛ ما لا تحمله (تاجٌ مفرد عليها…) يُرفض بسببه */
    var _ibW = bridgeImplantRefusal(currentTooth);
    if (_ibW) { showToast('🦴 ' + _ibW); return { blocked: true }; }
    if ((!abuts.mesial || !abuts.distal) && isPonticTooth(currentTooth) && isBridgeTooth(currentTooth)) { showToast('🌉 ' + bridgeCantOwnMsg(currentTooth)); return { blocked: true }; }   /* ج3 */
    if (!abuts.mesial || !abuts.distal) {
      showToast('⚠️ يحتاج الجسر سن سليم على كلا الجانبين');
      return { blocked: true };
    }
    // M85: unit through the shared resolver — includes any secondary retainers the
    // doctor added via the modal chips (pendingBridgeExtra), re-validated here so a
    // stale/impossible extension silently clamps to what the arch actually allows.
    var resU = resolveBridgeUnit(currentTooth);
    if (!resU) {
      showToast('⚠️ يحتاج الجسر سن سليم على كلا الجانبين');
      return { blocked: true };
    }
    var _shared = bridgeSharedAbutment(currentTooth);
    if (_shared) { showToast('🌉 ' + bridgeSharedMsg(_shared)); return { blocked: true }; }
    /* 22/12/2026: «تحديد متعدد» يحمل الوحدةَ كما رآها الطبيب محدّدةً على المخطط (دعاماتٌ مضافة · جسرٌ بدعامةٍ وسطية) — أُعيد التحقّق منها
       قبل النداء مباشرةً (batchUnitWhy)؛ وغيرُه من resolveBridgeUnit كما كان */
    var _bUnit = window.__batchMode === true ? window.__batchUnit : null;
    var unit = (Array.isArray(_bUnit) && _bUnit.indexOf(parseInt(currentTooth, 10)) !== -1) ? _bUnit.slice() : resU.unit;
    var _unitErr = false;
    // Defense in depth (M85.1): with implants blocking the walk a unit can never
    // contain one — but if any path ever produces it, refuse rather than
    // overwrite the implant's WHOLE row (that would erase the fixture record).
    /* ج2: كلُّ زرعةٍ بالوحدة (ومنها ما حملته دفعةُ التحديد المتعدد) تُفحص قبل أي كتابة — صفُّها لا يُمسّ أبداً */
    for (var _iu = 0; _iu < unit.length; _iu++) {
      var _iuW = isImplant(unit[_iu]) ? implantRetainerWhy(unit[_iu]) : '';
      if (_iuW) { showToast('🦴 ' + _iuW); return { blocked: true }; }
    }
    var _pxB = plannedExtRefusal(pendingToothStatus, pendingTreatStatus, unit);   /* 23/12/2026: قبل أي كتابة */
    if (_pxB) { showToast(_pxB); return { blocked: true }; }
    /* ج2: زرعةٌ مع سنٍّ طبيعي بجسرٍ واحد ⇒ تنبيهٌ يُقبل صراحةً (الدفعةُ تُسأل مرةً قبلها؛ الفحصُ الأولي يوثّق ما بالفم بلا سؤال) */
    var _mixN = (window.__batchMode === true || window.__examMode === true) ? '' : bridgeMixedNote(unit);
    if (_mixN && !await SyDialog.confirm({ title: 'جسر على زرعة وسن طبيعي', message: _mixN + '.\n\nتسجّل الجسر كما هو؟', confirmText: 'سجّل الجسر', cancelText: 'إلغاء' })) return { blocked: true };
    /* 27/12/2026: مكانُ الجسر ضمن جهازٍ متحرك ⇒ سؤالٌ قبل أي كتابة (الدفعةُ تُسأل مرةً واحدة قبلها) */
    var _dnFree = [];
    if (window.SyDenture && window.__batchMode !== true) { _dnFree = await window.SyDenture.bridgeGate(unit, pendingToothLabel, pendingTreatStatus); if (!_dnFree) return { blocked: true }; }
    /* ج2-أ (v717): الوحدةُ قد تعبر سناً يعوّضه جهازٌ متحرك — الدميةُ بسطح PONTIC وصفُّ الجهاز بسطحه، فلا يدهس أحدُهما الآخر (حارسُ v711 رُفع) */
    bridgeUnitForLedger = unit;
    // ── M85.2: rows stranded by a RE-SAVE ─────────────────────────────────────
    // Every save mints a NEW unit id. If an earlier save of this same bridge was
    // wider (a secondary retainer added through the +/- chips — which reset on
    // every modal open), the teeth left outside the new unit keep the OLD id and
    // survive forever as a lone abutment. Those rows are deleted here, but ONLY
    // when what remains of that old unit holds no pontic: a remainder that still
    // has a pontic is a genuinely different bridge sharing an abutment, and
    // deleting it would erase a real prosthesis. The exception (long bridges over
    // several gaps): the new unit takes one of the old unit's own PONTICS ⇒ it is
    // the same bridge narrowed, so its cut-off gap goes too. Rows with NO unit id are never
    // touched (a legacy neighbour may be another bridge — removal handles those).
    var _oldIds = {};
    for (var _oi = 0; _oi < unit.length; _oi++) {
      var _om = (teethMap[String(unit[_oi])] || {}).__unit || {};
      for (var _os in _om) { if (_om[_os]) _oldIds[_om[_os]] = 1; }
    }
    var _willWrite = {};
    for (var _wi = 0; _wi < unit.length; _wi++) {
      _willWrite[String(unit[_wi]) + '|' + (isExtracted(unit[_wi]) ? 'PONTIC' : (isImplant(unit[_wi]) ? IMPLANT_RETAINER_SURFACE : 'WHOLE'))] = 1;
    }
    for (var _oid in _oldIds) {
      var _left = [];
      for (var _tk in teethMap) {
        var _tu = teethMap[_tk].__unit || {};
        for (var _ts in _tu) {
          if (_tu[_ts] !== _oid) continue;
          if (_willWrite[_tk + '|' + _ts]) continue;
          if (!isBridgeKey(teethMap[_tk][_ts])) continue;
          _left.push([_tk, _ts]);
        }
      }
      var _leftPontic = false;
      for (var _li = 0; _li < _left.length; _li++) { if (_left[_li][1] === 'PONTIC') { _leftPontic = true; break; } }
      var _sameBridge = unit.some(function (t) { return ((teethMap[String(t)] || {}).__unit || {}).PONTIC === _oid; });
      if (_leftPontic && !_sameBridge) continue;
      for (var _di = 0; _di < _left.length; _di++) {
        var _dt = _left[_di][0], _ds = _left[_di][1];
        var _dsr = await window.sb.from('teeth_status').delete()
          .eq('doctor_id', currentUser.id).eq('patient_id', patientId)
          .eq('tooth_num', _dt).eq('surface', _ds);
        if (_dsr.error) { console.error('stranded bridge row cleanup error:', _dsr.error); continue; }
        delete teethMap[_dt][_ds];
        if (teethMap[_dt].__status) delete teethMap[_dt].__status[_ds];
        if (teethMap[_dt].__unit) delete teethMap[_dt].__unit[_ds];
      }
    }
    // M85: one uuid shared by every row of this unit → deletion/grouping become
    // exact (no adjacency inference). Tiny v4 fallback for pre-randomUUID engines.
    var unitId = (window.crypto && crypto.randomUUID) ? crypto.randomUUID()
      : 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, function(c){
          var r = Math.random()*16|0; return (c === 'x' ? r : (r&0x3|0x8)).toString(16);
        });
    var bridgeKey = pendingToothStatus;  // Could be 'bridge' or a custom key like 'custom_xxx'
    for (var u=0; u<unit.length; u++) {
      var un = String(unit[u]);
      // M85 generalized rule: every PRESENT tooth in the unit is a retainer
      // (covers double abutments AND pier abutments); every extracted tooth is
      // a pontic. Replaces the old "endpoints only" comparison.
      var isAbut = !isExtracted(unit[u]);
      if (isAbut && isImplant(unit[u])) {
        /* ج2: مثبِّتُ الجسر على الزرعة صفٌّ مستقل بسطح BRIDGE — صفُّ الزرعة (WHOLE) وخدماتُ موقعها كما هي */
        var rI = await upsertTeethStatusWithFallback({
          doctor_id: currentUser.id, patient_id: patientId,
          tooth_num: un, surface: IMPLANT_RETAINER_SURFACE, treatment_key: bridgeKey, status: pendingTreatStatus, provider_id: pendingProviderId, review_at: _reviewAtVal(),
          unit_id: unitId
        }, { onConflict: 'doctor_id,patient_id,tooth_num,surface' });
        if (rI.error) {
          _unitErr = true; _chartLogPartial = true;
          console.error('bridge implant retainer save error:', rI.error);
          showToast('⚠️ خطأ حفظ السن ' + un + ': ' + rI.error.message);
        } else {
          teethMap[un][IMPLANT_RETAINER_SURFACE] = bridgeKey;
          if (!teethMap[un].__status) teethMap[un].__status = {};
          teethMap[un].__status[IMPLANT_RETAINER_SURFACE] = pendingTreatStatus;
          if (!teethMap[un].__unit) teethMap[un].__unit = {};
          teethMap[un].__unit[IMPLANT_RETAINER_SURFACE] = unitId;
          _syncReviewCache(un, IMPLANT_RETAINER_SURFACE);
        }
      } else if (isAbut) {
        /* v609: مثبِّتُ الجسر تاجٌ كامل على الدعامة ⇒ نفسُ محو أسطح التاج وحملِ حالاتها */
        var _aRow = {
          doctor_id: currentUser.id, patient_id: patientId,
          tooth_num: un, surface: 'WHOLE', treatment_key: bridgeKey, status: pendingTreatStatus, provider_id: pendingProviderId, review_at: _reviewAtVal(),
          unit_id: unitId
        };
        var _aDx = await subsumeCrownSurfaces(un, isExtractionLandedStatus(pendingTreatStatus), patientId);
        if (_aDx) _aRow.dx_key = _aDx;
        var rA = await upsertTeethStatusWithFallback(_aRow, { onConflict: 'doctor_id,patient_id,tooth_num,surface' });
        if (rA.error) {
          _unitErr = true; _chartLogPartial = true;
          console.error('bridge abutment save error:', rA.error);
          showToast('⚠️ خطأ حفظ السن ' + un + ': ' + rA.error.message);
        }
        if (!teethMap[un]) teethMap[un] = {};
        teethMap[un]['WHOLE'] = bridgeKey;
        if (!teethMap[un].__status) teethMap[un].__status = {};
        teethMap[un].__status.WHOLE = pendingTreatStatus;
        if (!teethMap[un].__unit) teethMap[un].__unit = {};
        teethMap[un].__unit.WHOLE = unitId;
        _syncReviewCache(un, 'WHOLE');
      } else {
        // Pontic: save at PONTIC surface (DB constraint accepts it)
        var rP = await upsertTeethStatusWithFallback({
          doctor_id: currentUser.id, patient_id: patientId,
          tooth_num: un, surface: 'PONTIC', treatment_key: bridgeKey, status: pendingTreatStatus, provider_id: pendingProviderId, review_at: _reviewAtVal(),
          unit_id: unitId
        }, { onConflict: 'doctor_id,patient_id,tooth_num,surface' });
        if (rP.error) {
          _unitErr = true; _chartLogPartial = true;
          console.error('bridge pontic save error:', rP.error);
          showToast('⚠️ خطأ حفظ السن ' + un + ': ' + rP.error.message);
        } else {
          if (!teethMap[un]) teethMap[un] = {};
          teethMap[un]['PONTIC'] = bridgeKey;
          if (!teethMap[un].__status) teethMap[un].__status = {};
          teethMap[un].__status.PONTIC = pendingTreatStatus;
          if (!isExtractionKey(teethMap[un]['WHOLE'])) teethMap[un]['WHOLE'] = 'extracted';
          if (!teethMap[un].__unit) teethMap[un].__unit = {};
          teethMap[un].__unit.PONTIC = unitId;
          _syncReviewCache(un, 'PONTIC');
        }
      }
    }
    return { handled: true, bridgeUnit: unit, unitId: unitId, unitError: _unitErr, dentFree: _dnFree };
  }
  if (window.__m61 === true && isSpacerTreatment(pendingTr) && isExtracted(currentTooth)) {
    // ── حافظ مسافة: unit save (mirror of the bridge unit) ──
    // findBridgeAbutments walks the ACTIVE arch (dentition-aware), so this works
    // on primary/mixed charts — where space maintainers actually live.
    var sAb = findBridgeAbutments(currentTooth);
    if (!sAb.mesial || !sAb.distal) {
      showToast('⚠️ حافظ المسافة يحتاج سنّين موجودَين على جانبي الفجوة');
      return { blocked: true };
    }
    // Band & loop: rows ONLY on the gap teeth + the DISTAL (band) abutment.
    // The mesial tooth gets NOTHING — the loop merely rests against it.
    var sArch = archOf(currentTooth);
    var sBand = spacerBandToothOf(currentTooth, sAb.mesial, sAb.distal);
    spacerUnitForLedger = (sAb.gap || [currentTooth]).slice();
    if (spacerUnitForLedger.indexOf(sBand) < 0) spacerUnitForLedger.push(sBand);
    spacerUnitForLedger.sort(function(a, b){ return sArch.indexOf(a) - sArch.indexOf(b); });
    for (var su = 0; su < spacerUnitForLedger.length; su++) {
      var sun = String(spacerUnitForLedger[su]);
      var rS = await upsertTeethStatusWithFallback({
        doctor_id: currentUser.id, patient_id: patientId,
        tooth_num: sun, surface: 'SPACER', treatment_key: pendingToothStatus, status: pendingTreatStatus, provider_id: pendingProviderId
      }, { onConflict: 'doctor_id,patient_id,tooth_num,surface' });
      if (rS.error) {
        console.error('spacer save error:', rS.error);
        showToast('⚠️ خطأ حفظ السن ' + sun + ': ' + rS.error.message);
      } else {
        if (!teethMap[sun]) teethMap[sun] = {};
        teethMap[sun]['SPACER'] = pendingToothStatus;
        if (!teethMap[sun].__status) teethMap[sun].__status = {};
        teethMap[sun].__status.SPACER = pendingTreatStatus;
      }
    }
    return { handled: true, spacerUnit: spacerUnitForLedger };
  }
  // For IMPLANT (built-in or any custom variant like 'زراعة سويسرية'):
  // wipe ALL existing surfaces for this tooth first
  // (so old root canals, fillings, etc. don't survive — an implant replaces the natural tooth completely)
  if (pendingTp === 'implant') {
      var _iDx = dxCollectWholeTooth(currentTooth);   /* v609 */
      var dAll = await window.sb.from('teeth_status').delete()
        .eq('doctor_id', currentUser.id).eq('patient_id', patientId)
        .eq('tooth_num', String(currentTooth)).neq('surface', 'DENTURE');   /* M202 */
      if (dAll.error) console.error('clear surfaces before implant error:', dAll.error);
      teethMap[String(currentTooth)] = {};
      return { handled: false, implantWiped: true, implantDx: _iDx };
    }
  return { handled: false };
}

// M79: regional (ortho) "حفظ + إرسال لمخبر" — mirrors saveToothAndOpenLab's intent
// WITHOUT duplicating the regional save branch. Sets a consume-once flag, then
// runs the canonical saveToothTreatment; inside its regional branch, a successful
// session insert opens the lab-order modal prefilled with session_id + provider.
// finally-reset guarantees the flag never leaks into a later plain save.
var _regOpenLabAfterSave = false;
async function saveRegionalAndOpenLab() {
  if (typeof labsPlanOk === 'function' && !labsPlanOk()) { labsBlockedToast(); return; }
  _regOpenLabAfterSave = true;
  try { await saveToothTreatment(); }
  finally { _regOpenLabAfterSave = false; }
}

// M86-lab: batch "حفظ + إرسال لمخبر" — exact mirror of the M79 wrapper above.
// Consume-once flag + finally-reset, so it can never leak into a later plain
// save even if saveToothTreatment throws or returns early.
var _batchOpenLabAfterSave = false;
async function saveBatchAndOpenLab() {
  if (typeof labsPlanOk === 'function' && !labsPlanOk()) { labsBlockedToast(); return; }
  _batchOpenLabAfterSave = true;
  try { await saveToothTreatment(); }
  finally { _batchOpenLabAfterSave = false; }
}

var saveToothTreatment = ppGuarded('saveToothTreatment', function () {   /* v284: قفل + انشغال · M211: «يحتاج جلسات متابعة» يُغلّف الحفظ من الخارج */
  return (typeof fuNeedRun === 'function') ? fuNeedRun(_saveToothTreatment_inner, this, arguments) : _saveToothTreatment_inner.apply(this, arguments);
}, 'جارٍ الحفظ…');
async function _saveToothTreatment_inner() {
  // Phase 4.1: defense-in-depth — block if locked doctor is inactive
  if (window.SyDentLock && window.SyDentLock.isDoctorAccountInactive && window.SyDentLock.isDoctorAccountInactive()) {
    showToast('🔒 حسابك غير نشط — لا يمكن تسجيل علاجات جديدة');
    return;
  }
  var costRaw = parseFloat(document.getElementById('toothCost').value);
  var units = toothUnitsValue();   /* v425 (M150): عرضيٌّ — cost يبقى الإجمالي */
  var date  = document.getElementById('toothDate').value;
  var notes = document.getElementById('toothNotes').value.trim();
  // Cost is OPTIONAL for all statuses. Default to 0 if empty/invalid.
  // The doctor can edit it later if needed (e.g. set a price on a planned treatment).
  var cost = (costRaw && costRaw > 0) ? costRaw : 0;
  var _wrS = watchRefusal(pendingToothStatus, pendingTreatStatus) || plannedExtRefusal(pendingToothStatus, pendingTreatStatus); if (_wrS) { showToast(_wrS); return; }
  if (condNormalizePending()) cost = 0;   /* v430: حالةٌ سريرية ⇒ مراقبة + صفر تكلفة، مهما وصل من الحقل */
  if (!date) { showToast('⚠️ اختر التاريخ'); return; }

  // ============================================================
  // Phase 3 Feature G: Regional treatments (quadrant/arch/mouth)
  // ============================================================
  // These don't write to teeth_status (no specific tooth). They create a single
  // ledger_sessions row with quadrant/arch columns set, and tooth_num/surface = null.
  // Following OpenDental's rule, regional procedures don't display on the tooth chart;
  // they appear only in the sessions list and timeline.
  /* M202: الجهازُ المتحرك جلسةُ فكٍّ + صفوفُ مخططٍ للأسنان المعوَّضة — مسارُه بـpp-denture.js (المالُ: الجلسةُ نفسها وإعادةُ التوزيع القائمة) */
  if (window.SyDenture && window.SyDenture.saveReady()) { await window.SyDenture.save(cost, units, date, notes); return; }
  /* ج4-أ (M208): خدمةُ جهازٍ قائم — جلسةُ فكٍّ مربوطة بجهازها (وإضافةُ السن ترسمه) — مسارُها بـpp-denture-svc.js */
  if (window.SyDentSvc && window.SyDentSvc.saveReady()) { await window.SyDentSvc.save(cost, units, date, notes); return; }
  /* M266: خدمةٌ على جسرٍ قائم — جلسةُ فكٍّ بأسنان الجسر، صفرُ كتابةٍ على المخطط — مسارُها بـpp-bridge-svc.js */
  if (window.SyBridgeSvc && window.SyBridgeSvc.saveReady()) { await window.SyBridgeSvc.save(cost, units, date, notes); return; }
  /* M281: خدمةٌ على موقع زرعة — جلسةُ فكٍّ بسنّها، صفرُ كتابةٍ على المخطط — مسارُها بـpp-implant-svc.js */
  if (window.SyImplantSvc && window.SyImplantSvc.saveReady()) { await window.SyImplantSvc.save(cost, units, date, notes); return; }
  if (pendingRegionalType === 'quadrant' || pendingRegionalType === 'arch' || pendingRegionalType === 'mouth') {
    // Build description that describes the region (no tooth number)
    var regAreaText, regDescription;
    // M85.2: multi-region — loop the selection, one session per region at the
    // entered price (OpenDental parity: one click charts all selected regions).
    // Quadrant loops the quadrant set, arch loops the arch set (U/L), mouth
    // iterates once with a null marker → its behavior is byte-identical.
    var _regQuads;
    if (pendingRegionalType === 'quadrant') {
      _regQuads = pendingRegionalQuadrants.length ? pendingRegionalQuadrants.slice() : [pendingRegionalQuadrant];
    } else if (pendingRegionalType === 'arch') {
      _regQuads = pendingRegionalArches.length ? pendingRegionalArches.slice() : [pendingRegionalArch];
    } else {
      _regQuads = [null];
    }
    if (pendingRegionalType === 'mouth') {
      regAreaText = 'الفم كامل';
    } else if (pendingRegionalType === 'quadrant') {
      regAreaText = _regQuads.map(function(q){ return QUADRANT_LABELS[q] || q; }).join(' · ');
    } else {
      regAreaText = _regQuads.map(function(a){ return ARCH_LABELS[a] || a; }).join(' · ');
    }

    var regNewSess = null, _regCreated = 0;
    if (pendingTreatStatus === 'completed' || pendingTreatStatus === 'planned') {
      for (var _rq = 0; _rq < _regQuads.length; _rq++) {
        var _q = _regQuads[_rq];
        regDescription = (pendingRegionalType === 'quadrant')
          ? (QUADRANT_LABELS[_q] || _q)
          : (pendingRegionalType === 'arch')
            ? (ARCH_LABELS[_q] || _q)
            : regAreaText;
        // Build the insert payload. Set quadrant/arch where applicable; everything else null.
        var regPayload = {
          doctor_id: currentUser.id, patient_id: patientId,
          type: pendingToothLabel, description: regDescription,
          cost: cost, date: date, notes: notes,
          tooth_num: null, surface: null,
          status: pendingTreatStatus,
          provider_id: pendingProviderId,
          treatment_key: getTreatment(pendingToothStatus) ? pendingToothStatus : null,   // v260
          currency: window.SyDentCurPick.read('toothCost')   // M125
        };
        if (units > 1) regPayload.units = units;   /* v425 (M150): يُكتب عند التعدّد فقط — NULL = وحدة */
        if (pendingRegionalType === 'quadrant') regPayload.quadrant = _q;
        else if (pendingRegionalType === 'arch') regPayload.arch = _q;
        // For 'mouth' both quadrant and arch stay null — the type itself signals scope.
        // Orthodontics: persist start date (= the session date) + expected duration (months).
        var _trOrtho = getTreatment(pendingToothStatus);
        if (_trOrtho && (_trOrtho.category || '') === 'orthodontics') {
          regPayload.ortho_start = date;
          var _omEl = document.getElementById('toothOrthoMonths');
          var _om = _omEl ? parseInt(_omEl.value, 10) : NaN;
          if (_om > 0) regPayload.ortho_months = _om;
        }

        var rReg = await window.sb.from('ledger_sessions').insert(regPayload).select().single();
        if (rReg.error && regPayload.units && /\bunits\b/.test((rReg.error.message || '') + ' ' + (rReg.error.code || ''))) {
          delete regPayload.units;   /* قبل M150 */
          rReg = await window.sb.from('ledger_sessions').insert(regPayload).select().single();
        }
        if (rReg.error) {
          // Graceful fallback if Migration 7.3 hasn't been applied yet
          if (rReg.error.code === '42703' || (rReg.error.message || '').indexOf('quadrant') >= 0 || (rReg.error.message || '').indexOf('arch') >= 0) {
            showToast('⚠️ يلزم تشغيل Migration 7.3 لإضافة أعمدة quadrant/arch');
          } else {
            showToast('⚠️ تسجيل الجلسة فشل: ' + rReg.error.message);
          }
          console.error('regional ledger insert error:', rReg.error);
          break;   // M85.2: stop the loop on the first failure (no partial-silent spam)
        } else if (rReg.data) {
          if (!regNewSess) regNewSess = rReg.data;   // first session anchors realloc guard + lab hook
          _regCreated++;
          sessions.unshift(rReg.data); sortByDateDesc(sessions);
          // Phase 5: audit log (regional treatment — quadrant/arch/mouth)
          if (window.logAudit) {
            window.logAudit('session.create', {
              entityId: rReg.data.id,
              patientId: patientId,
              patientName: (patient && patient.name) || '',
              description: 'إضافة جلسة (' + regDescription + '): ' + pendingToothLabel + ' — ' + cost + ' ' + _rowLbl(rReg.data),
              newValue: { type: pendingToothLabel, cost: cost, date: date, status: pendingTreatStatus, provider_id: pendingProviderId, scope: pendingRegionalType }
            });
          }
        }
      }
    }

    // Reallocate funds if a session was created (handles unearned-credit flow)
    if (regNewSess) await reallocatePatientFunds();

    // Update patient last_visit + status (same as tooth flow)
    var regUpdates = {};
    if (!patient.last_visit || date > patient.last_visit) regUpdates.last_visit = date;
    if (patient.status === 'جديد') regUpdates.status = 'تحت العلاج';
    if (Object.keys(regUpdates).length) {
      await window.sb.from('patients').update(regUpdates).eq('id', patientId).eq('doctor_id', currentUser.id);
      Object.assign(patient, regUpdates);
    }

    renderTeeth(); renderStats(); renderInfo(); renderSessions(); renderRecentSessions(); renderPayments(); renderTimeline();
    closeModal('toothModal');
    // Phase 3 Feature G: distinct toast for the two outcomes:
    //   - billable status (completed/planned): session created → confirm save
    //   - non-billable status (condition/existing_*/referred): no session created → tell the user
    //     why (regional clinical notes don't make much sense — we save nothing, so the
    //     user shouldn't think a record exists). This is consistent with the tooth-based
    //     flow where these statuses write only to teeth_status; for regional we have no
    //     teeth_status either, so the operation is effectively a no-op.
    if (regNewSess) {
      // M79: "حفظ + إرسال لمخبر" (regional) — the session saved fine, so hand off
      // to the lab-order modal prefilled with the fresh session link. tooth_num
      // stays empty (regional scope); provider follows the session's provider.
      if (_regOpenLabAfterSave) {
           /* M127: نفسُ قاعدة زرّ 🥽 بصفّ الجلسة — علاجٌ لم يُنجَز يعني أن الطبعة لم
          تُؤخذ، فالطلبُ يُفتح مسودّةً. وبدونها كان البابان يعطيان نتيجتين مختلفتين
          للحالة السريرية الواحدة: هذا الزرّ يُرسل و🥽 يُسوِّد — وهو فرقٌ لا يقدر
          الطبيبُ أن يتوقّعه. والمودالُ نموذجُ طلبٍ لا فعلَ إرسال؛ الإرسالُ هو التاريخ. */
        openLabOrderModal({
          session_id: regNewSess.id,
          treatment_key: pendingToothStatus,
          notes: notes,
          provider_id: pendingProviderId || null,
          draft: pendingTreatStatus !== 'completed'
        });
        showToast('✅ تم تسجيل ' + pendingToothLabel + ' لـ ' + regAreaText + ' — أكمل بيانات المخبر');
      } else if (_regCreated > 1) {
        // M85.2: multi-region — make the per-region session count explicit
        showToast(pendingRegionalType === 'arch'
          ? '✅ تم تسجيل ' + pendingToothLabel + ' للفكين (جلسة لكل فك)'
          : '✅ تم تسجيل ' + pendingToothLabel + ' لـ' + _regCreated + ' أرباع (جلسة لكل ربع)');
      } else {
        showToast('✅ تم تسجيل ' + pendingToothLabel + ' لـ ' + regAreaText);
      }
    } else if (pendingTreatStatus === 'condition' || pendingTreatStatus === 'existing_current'
            || pendingTreatStatus === 'existing_other' || pendingTreatStatus === 'referred') {
      showToast('ℹ️ حالة "' + (STATUS_LABELS[pendingTreatStatus] || pendingTreatStatus) + '" لا تُسجَّل لعلاج جماعي');
    }
    // Reset regional state for next save
    pendingRegionalType = null;
    pendingRegionalQuadrant = null;
    pendingRegionalQuadrants = [];   // M85.2
    pendingRegionalArch = null;
    pendingRegionalArches = [];   // M85.2
    return;
  }
  // ============================================================
  // End Feature G regional path — normal tooth-based flow below
  // ============================================================

  // ============================================================
  // M86: batch multi-select — one session per tooth (M85.2 loop pattern;
  // OpenDental parity: "loops through each tooth and repeats the logic").
  // Consume-once via __batchApplySel; double-keyed on __batchMode so a stale
  // value can never leak into a later plain save.
  // ============================================================
  if (window.__batchMode === true && window.__batchApplySel && window.__batchApplySel.length) {
    var _bSel = window.__batchApplySel.slice().sort(function(a, b){ return (a.n - b.n) || String(a.s).localeCompare(String(b.s)); });
    var _bAsked = window.__batchApplySel;   /* لا يُستهلك إلا بعد الفحص والتأكيد أدناه — الرفضُ يُبقي النافذةَ وتحديدَها */
    /* v831: وتدٌ بالدفعة ⇒ كلُّ موضعِ جذرٍ يُكتب على سطح الوتد المقابل (صفٌّ مستقل عن القناة) */
    if (isPostTreatmentKey(pendingToothStatus)) _bSel = _bSel.map(function(u){ return isRootCode(u.s) ? { n: u.n, s: rootToPost(u.s) } : u; });
    /* M287: فينيرٌ بالدفعة ⇒ صفٌّ واحد لكل سن على الوجه الدهليزي كاملاً، أيّاً كانت الأسطحُ المحدّدة عليه */
    if (isVeneerKey(pendingToothStatus)) {
      var _bVs = {};
      _bSel = _bSel.filter(function(u){ if (_bVs[u.n]) return false; _bVs[u.n] = true; return true; })
                   .map(function(u){ return { n: u.n, s: VENEER_SURFACE }; });
    }
    /* M289: Onlay بالدفعة ⇒ كلُّ موضعِ تاجٍ يغطي حدبةً (الوظيفيةُ إن غابت) — مرآةُ نافذة السن */
    if (isOnlayKey(pendingToothStatus)) _bSel = _bSel.map(function(u){ return { n: u.n, s: onlaySurfaceCode(u.n, u.s) }; });
    var _bTr = getTreatment(pendingToothStatus);
    var _bTp = _bTr ? (_bTr.target_part || 'crown') : 'whole';
    /* 22/12/2026: قبل أي كتابة — (أ) «موجود مسبقاً» لعلاج «سن كامل» على دعامةٍ/قلعٍ يُرفض باسم السن، (ب) مخطّطٌ آخر على السطح نفسه
       يُسأل عنه مرةً واحدة للدفعة كلها (كان يُستبدل بصمت، ونافذةُ السن تسأل). */
    var _bFin = pendingTreatStatus === 'completed' || pendingTreatStatus === 'planned';
    var _bUnitKind = batchUnitKind(_bTr), _bUnitSess = [];   /* جسرٌ أو خدمةُ تعويض ⇒ جلسةٌ لكل وحدة (batchUnitSave) */
    var _bNoRow = function (n) { return wholeSessionOnly(n, pendingToothStatus, pendingTreatStatus); };
    if (!_bFin) {
      var _bHeld = _bSel.filter(function (u) { return !!wholeRowHolder(u.n, pendingToothStatus); });
      if (_bHeld.length) { showToast('⚠️ لا يُرسم فوقها علاجُ «السن كاملاً»: ' + _bHeld.map(function (u) { return toothRef(u.n) + ' (' + wholeRowHolder(u.n, pendingToothStatus) + ')'; }).join('، ')); return; }
    } else if (_bTp !== 'implant' && !_bUnitKind) {
      if (!await confirmReplacePlanned(_bSel.filter(function (u) { return !_bNoRow(u.n); }), pendingToothStatus, pendingToothLabel)) return;
      if (window.__batchApplySel !== _bAsked || window.__batchMode !== true) return;   /* أُغلقت النافذةُ أو الوضعُ أثناء السؤال */
    }
    /* 27/12/2026: جسورٌ مكانُها ضمن جهازٍ متحرك ⇒ سؤالٌ واحد للدفعة كلها قبل أي كتابة */
    var _bDent = [], _bDentOk = [];
    if (_bUnitKind === 'bridge' && window.SyDenture) {
      _bDent = await window.SyDenture.bridgeGate(_bSel.reduce(function (a, u) { return a.concat(u.unit); }, []), pendingToothLabel, pendingTreatStatus);
      if (!_bDent || window.__batchApplySel !== _bAsked || window.__batchMode !== true) return;
    }
    /* ج2: جسورٌ تجمع زرعةً وسناً طبيعياً ⇒ تنبيهٌ واحد للدفعة كلها قبل أي كتابة */
    if (_bUnitKind === 'bridge') {
      var _bMix = _bSel.map(function (u) { return bridgeMixedNote(u.unit); }).filter(Boolean);
      if (_bMix.length && !await SyDialog.confirm({ title: 'جسر على زرعة وسن طبيعي', message: _bMix.join('.\n') + '.\n\nتسجّل ' + (_bMix.length === 1 ? 'الجسر كما هو' : 'الجسور كما هي') + '؟', confirmText: 'سجّل', cancelText: 'إلغاء' })) return;
      if (window.__batchApplySel !== _bAsked || window.__batchMode !== true) return;
    }
    window.__batchApplySel = null;
    var bNewSess = null, _bCreated = 0, _bFailed = false;
    // M86-lab: one lab order per TOOTH (not per unit) — a 'both' treatment can
    // yield two units on the same tooth (crown composite + root composite) and
    // two lab orders for one crown would be wrong. First session of each tooth
    // anchors that tooth's order.
    var _bLabUnits = [], _bLabSeen = {};
    var _bSessIds = [];   /* M169: كلُّ جلسةٍ أُنشئت بالدفعة — خصمُ المواد يتوزّع عليها */
    /* v801 (قياسٌ حيّ: كلُّ جولةٍ للخادم ~0.5–1 ث، والدفعةُ كانت جولةَ رسمٍ لكل موضع): صفوفُ المخطط «البسيطة» تُكتب
       كلُّها بطلبٍ واحد ثم تمضي الحلقةُ كما هي على صفوفٍ مكتوبة. «بسيط» = لا خطوةَ تسبق كتابةَ الصف لذلك الموضع
       (لا مسحَ زرعة · لا محوَ قلعٍ منجز · لا ضمَّ أسطح تاجٍ كامل) وكلُّ موضعٍ مؤهَّل ومفتاحُه (سن|سطح) فريد — فالأهليةُ
       لا يغيّرها صفٌّ بسيط كُتب قبله، والفحصُ المسبق = الفحصَ داخل الحلقة. أيُّ شرطٍ يختلّ أو أيُّ خطأٍ بالطلب الجماعي ⇒
       لا شيء كُتب (عبارةٌ واحدة) والحلقةُ تكتب موضعاً موضعاً كما كانت برسائلها وبدائلها للقواعد الأقدم. */
    var _bBulk = false;
    if (_bSel.length > 1 && _bTp !== 'implant' && !_bUnitKind) {
      var _bRows = [], _bKeys = {}, _bPlain = true;
      for (var _bp = 0; _bp < _bSel.length && _bPlain; _bp++) {
        var _bpn = _bSel[_bp].n, _bps = _bSel[_bp].s, _bpk = _bpn + '|' + _bps;
        /* v805: «بسيط» يشترط أيضاً موضعاً فارغاً (لا صفَّ قبله على السطح) — فإن تعذّر تسجيلُ جلسات الدفعة بعد الرسم الجماعي
           يُمحى صفُّه فيعود المخطط حرفياً كما كان (لا رسمَ بلا جلسة). موضعٌ عليه صف ⇒ المسارُ القديم موضعاً موضعاً. */
        if (_bNoRow(_bpn) && !_bKeys[_bpk] && batchAllowed(_bpn, _bTr || {}, _bps).ok) { _bKeys[_bpk] = true; continue; }   /* جلسةٌ بلا رسم */
        if (_bKeys[_bpk] || ((teethMap[String(_bpn)] || {})[_bps]) || !batchAllowed(_bpn, _bTr || {}, _bps).ok
            || coversExistingRows(_bpn, _bps, pendingToothStatus)   /* مركّبٌ فوق مفرداته ⇒ يُمحى قبله ⇒ موضعاً موضعاً */
            || (_bps === 'WHOLE' && isExtractionKey(pendingToothStatus) && isExtractionLandedStatus(pendingTreatStatus))
            || ((_bps === 'CROWN_FULL' || _bps === 'WHOLE') && _bTp === 'crown_full')
            || (_bps === VENEER_SURFACE && Object.keys(teethMap[String(_bpn)] || {}).some(isVeneerFaceCode))) { _bPlain = false; break; }   /* M287: وجهٌ عليه ما يُمحى ⇒ موضعاً موضعاً */
        _bKeys[_bpk] = true;
        _bRows.push({
          doctor_id: currentUser.id, patient_id: patientId,
          tooth_num: String(_bpn), surface: _bps, treatment_key: pendingToothStatus,
          status: pendingTreatStatus, provider_id: pendingProviderId,
          review_at: null
        });
      }
      if (_bPlain && !_bRows.length) _bBulk = true;   /* كلُّها جلساتٌ بلا رسم */
      else if (_bPlain) {
        var _bbr = null;
        try { _bbr = await window.sb.from('teeth_status').upsert(_bRows, { onConflict: 'doctor_id,patient_id,tooth_num,surface' }); }
        catch (eBulk) { _bbr = { error: eBulk }; }
        if (_bbr && !_bbr.error) _bBulk = true;
        else console.warn('batch bulk chart write failed — writing tooth by tooth:', _bbr && _bbr.error);
      }
    }
    var _bPend = [];   /* v805: جلساتُ الدفعة الجماعية — تُسجَّل بعد الحلقة بطلبين (لا طلبٍ لكل سن) */
    /* ما يجري لكل جلسةٍ سُجّلت — حرفياً كما كان داخل الحلقة (المسارُ الفردي والجماعي يمرّان من هنا) */
    var _bTookSess = function (row, n, sf, desc) {
      if (!bNewSess) bNewSess = row;   // first session anchors the realloc guard
      _bCreated++;
      _bSessIds.push(row.id);
      if (!_bLabSeen[String(n)]) {
        _bLabSeen[String(n)] = true;
        _bLabUnits.push(String(row.tooth_num || '').indexOf(',') !== -1
          ? { session_id: row.id, tooth_num: null, unit: String(row.tooth_num).split(',') }   /* جسر: الطلبُ لأسنانه كلّها من جلسته */
          : { session_id: row.id, tooth_num: n });
      }
      sessions.unshift(row);
      // Phase 5: audit log (batch — one entry per session, logAudit pattern)
      if (window.logAudit) {
        window.logAudit('session.create', {
          entityId: row.id,
          patientId: patientId,
          patientName: (patient && patient.name) || '',
          description: 'إضافة جلسة (' + desc + '): ' + pendingToothLabel + ' — ' + cost + ' ' + _rowLbl(row),
          newValue: { type: pendingToothLabel, cost: cost, date: date, status: pendingTreatStatus, provider_id: pendingProviderId, tooth_num: row.tooth_num || row.bridge_teeth || String(n), surface: sf, batch: true }
        });
      }
    };
    for (var _bi = 0; _bi < _bSel.length; _bi++) {
      var _bn = _bSel[_bi].n;
      if (_bUnitKind) {
        var _bu = await batchUnitSave(_bUnitKind, _bSel[_bi], { cost: cost, date: date, notes: notes });
        if (!_bu.ok) { showToast(_bu.msg); _bFailed = true; break; }
        if (_bUnitKind === 'bridge') _bDentOk = _bDentOk.concat(_bSel[_bi].unit);
        if (_bu.row) { _bTookSess(_bu.row, _bn, _bu.row.surface || null, _bu.row.description); _bUnitSess.push({ row: _bu.row, unit: _bSel[_bi].unit }); }
        else _bCreated++;
        continue;
      }
      var _bSurface = _bSel[_bi].s;   // محلول لحظة النقر عبر examRouteSurface — لا إعادة حساب
      var _bAreaLbl = _batchAreaLbl(_bn, _bSurface);
      // Re-validate right before writing (chart state may have shifted mid-modal).
      var _bv = batchAllowed(_bn, _bTr || {}, _bSurface);
      if (!_bv.ok) {
        showToast('⚠️ السن ' + toothRef(_bn) + ' لم يعد مؤهلاً (' + _bv.msg + ') — توقفت الدفعة');
        _bFailed = true; break;
      }
      /* v600: زرعةٌ على سنٍّ قلعُه مخطّط ⇒ جلسةُ خطةٍ فقط بلا مسحٍ ولا رسم (مرآةُ implantPending بالمودال) */
      var _bSessOnly = _bTp === 'implant' && isExtractionPlanned(_bn) && !isBridgeKey((teethMap[String(_bn)] || {}).PONTIC);
      if (_bSessOnly && pendingTreatStatus !== 'planned') {
        showToast('🔩 قلعُ السن ' + toothRef(_bn) + ' ما زال مخطّطاً — الزرعة عليه تُضاف كعلاجٍ مخطّط — توقفت الدفعة');
        _bFailed = true; break;
      }
      if (_bNoRow(_bn)) _bSessOnly = true;   /* 22/12/2026: أشعة… ⇒ جلسةٌ بلا رسم */
      if (_bSessOnly) _bSurface = 'WHOLE';
      // Implant replaces the natural tooth completely: wipe ALL existing surfaces
      // first (exact mirror of persistSpecialTreatment's implant pre-wipe).
      var _bImplantDx = '';
      if (_bTp === 'implant' && !_bSessOnly) {
        _bImplantDx = dxCollectWholeTooth(_bn);   /* v609 */
        var _bd = await window.sb.from('teeth_status').delete()
          .eq('doctor_id', currentUser.id).eq('patient_id', patientId)
          .eq('tooth_num', String(_bn)).neq('surface', 'DENTURE');   /* M202 */
        if (_bd.error) {
          console.error('batch implant pre-wipe error:', _bd.error);
          showToast('⚠️ خطأ بالسن ' + toothRef(_bn) + ': ' + _bd.error.message);
          _bFailed = true; break;
        }
        teethMap[String(_bn)] = {};
      }
      if (!_bSessOnly) {
        var _bRow = {
          doctor_id: currentUser.id, patient_id: patientId,
          tooth_num: String(_bn), surface: _bSurface, treatment_key: pendingToothStatus,
          status: pendingTreatStatus, provider_id: pendingProviderId,
          review_at: null
        };
        /* v608/v609/M287: ما يغطّيه الصفُّ يُمحى وحالاتُه تُحمل — writeRowDx نفسُها لنافذة السن (وبها المركّبُ ومفرداتُه) */
        if (!_bBulk) {
          var _bDx = await writeRowDx(_bn, _bSurface, pendingToothStatus, pendingTreatStatus, dxPairs(_bImplantDx || ''));
          if (_bDx) _bRow.dx_key = _bDx;
        }
        var _br = _bBulk ? teethRowWrittenInBulk(_bRow)   /* v801: كُتب بالطلب الجماعي أعلاه */
                         : await upsertTeethStatusWithFallback(_bRow, { onConflict: 'doctor_id,patient_id,tooth_num,surface' });
        if (_br.error) {
          console.error('batch teeth_status save error:', _br.error);
          showToast('⚠️ خطأ حفظ السن ' + toothRef(_bn) + ': ' + _br.error.message);
          _bFailed = true; break;   // M85.2: stop on the first failure (no partial-silent spam)
        }
        if (!teethMap[String(_bn)]) teethMap[String(_bn)] = {};
        teethMap[String(_bn)][_bSurface] = pendingToothStatus;
        if (!teethMap[String(_bn)].__status) teethMap[String(_bn)].__status = {};
        teethMap[String(_bn)].__status[_bSurface] = pendingTreatStatus;
        _syncReviewCache(_bn, _bSurface);
      }
      /* v430: حالةٌ سريرية بالدفعة ⇒ صفُّ مخططٍ فقط، بلا أي سطرٍ بالسجل (مسارُ الدفعة كان
         يُدرج بلا بوابة حالة). */
      if (isConditionKey(pendingToothStatus)) { _bCreated++; continue; }
      /* v712: «موجود مسبقاً» بالدفعة ⇒ صفُّ مخططٍ فقط — مرآةُ بوابة المسار الفردي حرفياً
         (completed/planned وحدهما يُنشئان سطراً بالسجل؛ ما عداهما توثيقٌ سريري بلا إنتاجٍ ولا ذمّة). */
      if (pendingTreatStatus !== 'completed' && pendingTreatStatus !== 'planned') { _bCreated++; continue; }
      // Ledger session per tooth — byte-identical fields to the single-tooth path.
      var _bDesc = (isSupTooth(_bn) ? supName(_bn) : 'السن رقم ' + _bn) + ' — ' + _bAreaLbl;   /* ج2 */
      var _bPay = {
        doctor_id: currentUser.id, patient_id: patientId,
        type: pendingToothLabel, description: _bDesc,
        cost: cost, date: date, notes: _bSessOnly ? notes : dxSessionNote(_bn, _bSurface, notes), tooth_num: String(_bn), surface: _bSurface,   /* v605 */
        status: pendingTreatStatus,
        provider_id: pendingProviderId,
        treatment_key: getTreatment(pendingToothStatus) ? pendingToothStatus : null,   // v260
        currency: window.SyDentCurPick.read('toothCost')     // M125
      };
      if (_bBulk) { _bPend.push({ n: _bn, s: _bSurface, desc: _bDesc, pay: _bPay, noRow: _bSessOnly }); continue; }   /* v805 */
      var _bl = await window.sb.from('ledger_sessions').insert(_bPay).select().single();
      if (_bl.error) {
        console.error('batch ledger insert error:', _bl.error);
        showToast('⚠️ تسجيل جلسة السن ' + toothRef(_bn) + ' فشل: ' + _bl.error.message);
        _bFailed = true; break;
      }
      if (_bl.data) _bTookSess(_bl.data, _bn, _bSurface, _bDesc);
    }
    /* v805: جلساتُ الدفعة الجماعية بطلبين بدل طلبٍ لكل سن. الأولى وحدها تعطي وقتَ الخادم (created_at)، والباقي بطلبٍ واحد
       بأوقاتٍ تتلوه بجزءٍ من الثانية بترتيب الأسنان — فالقوائمُ المرتّبة بالتاريخ ثم وقت الإنشاء ترتّبها كما كانت تماماً
       (كلُّ سنٍّ بعد سابقه، لا تعادل ولا ساعة الجهاز). الطلبُ الجماعي ذرّي: فشله ⇒ لا شيء أُدرج، فيُكمَل سناً سناً كما كان
       ويقف عند أول فشل. ما لم تُسجَّل جلستُه يُمحى صفُّ رسمه (كان موضعاً فارغاً) فيعود المخطط كما كان ولا يبقى رسمٌ بلا جلسة. */
    if (_bPend.length) {
      var _bDone = 0, _bGot = {};
      var _bOne = async function (k) {
        var r1 = await window.sb.from('ledger_sessions').insert(_bPend[k].pay).select().single();
        if (r1.error || !r1.data) {
          console.error('batch ledger insert error:', r1.error);
          showToast('⚠️ تسجيل جلسة السن ' + _bPend[k].n + ' فشل: ' + ((r1.error && r1.error.message) || ''));
          return null;
        }
        _bTookSess(r1.data, _bPend[k].n, _bPend[k].s, _bPend[k].desc); _bDone++; _bGot[k] = true;
        return r1.data;
      };
      var _bFirst = await _bOne(0);
      if (_bFirst && _bPend.length > 1) {
        var _bT0 = Date.parse(_bFirst.created_at);
        var _bRest = _bPend.slice(1).map(function (x, i) {
          var o = Object.assign({}, x.pay);
          if (isFinite(_bT0)) o.created_at = new Date(_bT0 + i + 1).toISOString();
          return o;
        });
        var _brr = null;
        if (isFinite(_bT0)) { try { _brr = await window.sb.from('ledger_sessions').insert(_bRest).select(); } catch (eBR) { _brr = { error: eBR }; } }
        var _bByKey = {};
        if (_brr && !_brr.error && Array.isArray(_brr.data) && _brr.data.length === _bRest.length) {
          _brr.data.forEach(function (row) { _bByKey[String(row.tooth_num) + '|' + row.surface] = row; });
        }
        var _bAll = _bPend.slice(1).every(function (x) { return !!_bByKey[String(x.n) + '|' + x.s]; });
        if (_bAll) {
          _bPend.slice(1).forEach(function (x, i) { _bTookSess(_bByKey[String(x.n) + '|' + x.s], x.n, x.s, x.desc); _bDone++; _bGot[i + 1] = true; });
        } else if (_brr && !_brr.error && Array.isArray(_brr.data) && _brr.data.length) {
          /* ردٌّ ناقص (لا يحدث مع إدراجٍ ذرّي — احتياط): ما عاد مُدرَجٌ فعلاً فيُعتمد، وما لم يعد لا يُعاد إدراجه (لا تكرار) */
          console.warn('batch ledger bulk insert: partial reply — keeping what was returned');
          _brr.data.forEach(function (row) { _bByKey[String(row.tooth_num) + '|' + row.surface] = row; });
          _bPend.forEach(function (x, i) { if (i && !_bGot[i] && _bByKey[String(x.n) + '|' + x.s]) { _bTookSess(_bByKey[String(x.n) + '|' + x.s], x.n, x.s, x.desc); _bDone++; _bGot[i] = true; } });
        } else {
          console.warn('batch ledger bulk insert failed — continuing tooth by tooth:', _brr && _brr.error);
          for (var _bk = 1; _bk < _bPend.length; _bk++) { if (!(await _bOne(_bk))) break; }   /* لا شيء أُدرج ⇒ الباقي سناً سناً */
        }
      }
      if (_bDone < _bPend.length) {
        _bFailed = true;
        /* رسمُ ما لم تُسجَّل جلستُه يُمحى (موضعٌ كان فارغاً ⇒ الحذفُ يعيده حرفياً) */
        var _bLeft = _bPend.filter(function (x, i) { return !_bGot[i] && !x.noRow; });   /* جلسةٌ بلا رسم: لا صفَّ لها يُمحى */
        for (var _bu = 0; _bu < _bLeft.length; _bu++) {
          var _bx = _bLeft[_bu];
          var _bdl = await window.sb.from('teeth_status').delete()
            .eq('doctor_id', currentUser.id).eq('patient_id', patientId)
            .eq('tooth_num', String(_bx.n)).eq('surface', _bx.s);
          if (_bdl.error) { console.error('batch chart rollback error:', _bdl.error); continue; }
          var _bm = teethMap[String(_bx.n)];
          if (_bm) { delete _bm[_bx.s]; if (_bm.__status) delete _bm.__status[_bx.s]; if (_bm.__review) delete _bm.__review[_bx.s]; }
          try { dxSet(_bx.n, _bx.s, null); } catch (eDx) {}
        }
      }
    }
    sortByDateDesc(sessions);
    // Reallocate funds ONCE after all inserts (FIFO rebuild covers every session).
    if (bNewSess) await reallocatePatientFunds();
    if (_bUnitKind === 'bridge') await batchBridgeTags(_bUnitSess);   /* جسرٌ فوق زرعةٍ أو جهازٍ مخطّط ⇒ خياران بالخطة (كنافذة السن) */
    var _bDentTxt = '';
    if (window.SyDenture) {
      if (_bDent.length) await window.SyDenture.release(_bDent.filter(function (t) { return _bDentOk.indexOf(t) !== -1; }));
      if (_bTp === 'implant' && _bSessIds.length) { try { await window.SyDenture.onFixedSessionsSaved(sessions.filter(function (x) { return x && _bSessIds.indexOf(x.id) !== -1; })); } catch (eDI) { console.warn('denture/implant question skipped (batch):', eDI); } }
      _bDentTxt = window.SyDenture.freeText(pendingToothLabel);
    }
    /* v842: الدفعةُ المخطّطة تمرّ بالوسم التلقائي سناً سناً (مرآةُ المسار الفردي) */
    var _bAuto = 0;
    if (pendingTreatStatus === 'planned' && !_bUnitKind && typeof planAutoTagTooth === 'function') {
      var _baSeen = {};
      for (var _ba = 0; _ba < _bSel.length; _ba++) {
        var _baN = String(_bSel[_ba].n); if (_baSeen[_baN]) continue; _baSeen[_baN] = 1;
        try { var _bar = await planAutoTagTooth(_baN); if (_bar && _bar.tagged.length) _bAuto++; } catch (eBA) { console.warn('planAutoTagTooth (batch):', eBA); }
      }
    }
    var _bUpd = {};
    /* v712: توثيقُ «موجود مسبقاً» ليس زيارةً ولا بدءَ علاج — لا يمسّ آخرَ زيارةٍ ولا حالةَ المريض (كالفحص الأولي) */
    var _bDoc = pendingTreatStatus !== 'completed' && pendingTreatStatus !== 'planned' && !isConditionKey(pendingToothStatus);
    if (!_bDoc && (!patient.last_visit || date > patient.last_visit)) _bUpd.last_visit = date;
    if (!_bDoc && patient.status === 'جديد') _bUpd.status = 'تحت العلاج';
    if (Object.keys(_bUpd).length) {
      await window.sb.from('patients').update(_bUpd).eq('id', patientId).eq('doctor_id', currentUser.id);
      Object.assign(patient, _bUpd);
    }
    renderTeeth(); renderStats(); renderInfo(); renderSessions(); renderRecentSessions(); renderPayments(); renderTimeline();
    closeModal('toothModal');
    batchClearSelection();   // stay in batch mode, ready for the next round
    // M86-lab: "حفظ + إرسال لمخبر" (batch) — the sessions saved fine, so hand off
    // to the lab-order modal carrying every tooth + its own fresh session link.
    // One lab order per tooth is created on save (same shape as the single path).
    if (_batchOpenLabAfterSave && _bLabUnits.length) {
      /* M127: نفسُ قاعدة زرّ 🥽 بصفّ الجلسة — علاجٌ لم يُنجَز يعني أن الطبعة لم
        تُؤخذ، فالطلبُ يُفتح مسودّةً. وبدونها كان البابان يعطيان نتيجتين مختلفتين
        للحالة السريرية الواحدة: هذا الزرّ يُرسل و🥽 يُسوِّد — وهو فرقٌ لا يقدر
        الطبيبُ أن يتوقّعه. والمودالُ نموذجُ طلبٍ لا فعلَ إرسال؛ الإرسالُ هو التاريخ. */
      await openLabOrderModal({
        tooth_num: _bLabUnits[0].tooth_num,
        session_id: _bLabUnits[0].session_id,
        treatment_key: pendingToothStatus,
        notes: notes,
        provider_id: pendingProviderId || null,
        draft: pendingTreatStatus !== 'completed',
        batch_units: _bLabUnits
      });
      // showToast REPLACES the visible message (single #syToast node) — so this
      // toast must carry the failure state itself, otherwise it would silently
      // wipe the per-tooth error raised inside the loop.
      showToast(_bFailed
        ? ('⚠️ توقفت الدفعة — سُجلت ' + _bCreated + ' من ' + _bSel.length + ' جلسات — أكمل بيانات المخبر للمسجَّل')
        : ('✅ تم تسجيل ' + pendingToothLabel + ' لـ' + _bCreated + ' أسنان — أكمل بيانات المخبر'));
    } else if (_bDentTxt && !_bFailed) {
      showToast(_bDentTxt);
    } else if (_bCreated && _bDoc) {
      showToast(_bFailed
        ? ('⚠️ توقفت الدفعة — وُثّق ' + _bCreated + ' من ' + _bSel.length + ' مواضع')
        : ('📌 وُثّق ' + pendingToothLabel + ' كموجودٍ مسبقاً على ' + _bCreated + (_bCreated === 1 ? ' موضع' : ' مواضع') + ' — بلا تكلفة'));
    } else if (_bCreated) {
      showToast(_bFailed
        ? ('⚠️ توقفت الدفعة — سُجلت ' + _bCreated + ' من ' + _bSel.length + ' جلسات')
        : _bUnitKind ? ('✅ تم تسجيل ' + pendingToothLabel + ' — ' + _bSel.map(batchUnitLabel).join('، '))
        : ('✅ تم تسجيل ' + pendingToothLabel + ' لـ' + _bCreated + ' أسنان (جلسة لكل سن)' + (_bAuto ? ' · 🔀 صار بديلاً بالخطة على ' + _bAuto + (_bAuto === 1 ? ' سن' : ' أسنان') + ' (أ/ب) — اعتمد أحدها من خطة العلاج' : '')));   /* v842 */
    }
    // P3-B: material deduction — ONE prompt for the whole batch, default
    // quantities ×N (editable in the modal). completed only, same gate as single.
    try {
      if (!_bFailed && _bCreated && pendingTreatStatus === 'completed' && getTreatment(pendingToothStatus)) {
        if (_batchOpenLabAfterSave && _bLabUnits.length) {
          // مؤجَّل: مودال المخبر فُتح للتو بهذا الفرع — فتح الخصم فوقه تراكب
          // مشوّش. نقطة الخنق closeModal('labOrderModal') تُطلقه بعد الإغلاق.
          window._pendingMatDeduct = { k: pendingToothStatus, l: pendingToothLabel, m: _bCreated, s: _bSessIds };
        } else {
          await maybePromptMaterialDeduction(pendingToothStatus, pendingToothLabel, _bCreated, _bSessIds);
        }
      }
    } catch (e) { console.warn('material deduction skipped (batch):', e); }
    return;
  }
  // ============================================================
  // End M86 batch path — single-tooth flow below
  // ============================================================

  /* v431: حارسا الحالة السريرية قبل أي كتابة —
     (أ) حالةُ سطحٍ فوق علاجٍ على السطح نفسه (أو داخل ترميمٍ مركّبٍ يشمله) ⇒ رفضٌ صريح،
         لأن المفتاح الأساسي صفٌّ واحدٌ لكل سطح فالكتابةُ كانت ستمحو العلاج بصمت
         (حارسُ «استبدال المخطط» القائم لا يشمل الحالات: شرطُه completed/planned).
     (ب) استبدالُ حالةِ سنٍّ قائمةٍ بأخرى ⇒ تأكيدٌ باسمَيهما، لا محوٌ صامت. */
  if (isConditionKey(pendingToothStatus) && currentTooth) {
    var _cdDef = getCondition(pendingToothStatus);
    var _onlyMsg = condSurfaceNotAllowed(_cdDef, currentSurface);   /* v434 */
    if (_onlyMsg) { showToast(_onlyMsg); return; }
    if (currentSurface !== COND_SURFACE) {
      var _cfK = condSurfaceConflict(currentTooth, currentSurface);
      if (_cfK) {
        /* v610: الحالةُ تُسجَّل على صفّ العلاج نفسه (ملاحظة/تشخيص) بدل منع التسجيل — العلاجُ لا يُمحى ولا يُغطّى */
        var _cfT = getTreatment((teethMap[String(currentTooth)] || {})[_cfK]);
        var _cfRes = await dxAddNote(currentTooth, _cfK, currentSurface, pendingToothStatus);
        if (_cfRes === false) return;
        renderTeeth(); renderStats();
        closeModal('toothModal');
        showToast(_cfRes === true
          ? '🩺 سُجّلت «' + pendingToothLabel + '» ملاحظةً على ' + (_cfT ? _cfT.name : _cfK) + ' (' + surfLabelFor(currentSurface, currentTooth) + ') — تنتقل سبباً لأي علاجٍ بديل تخطّطه على السطح'
          : '🩺 سُجّلت «' + pendingToothLabel + '» تشخيصاً تحت ' + (_cfT ? _cfT.name : _cfK) + ' المخطّط (' + surfLabelFor(currentSurface, currentTooth) + ')');
        return;
      }
    }
    /* v494 (تحقّقُ المحادثة): استبدالُ حالةٍ بأخرى يمرّ بتأكيدٍ يسمّيهما **على أيِّ موضع** —
       كان التأكيدُ لحالة السن (COND) وحدها، وحالةُ السطح تُستبدل بصمت (قلحٌ على اللثوي
       يمحو حساسيةً مسجَّلةً عليه بلا سؤال). */
    var _prevC = (teethMap[String(currentTooth)] || {})[currentSurface];
    if (_prevC && isConditionKey(_prevC) && _prevC !== pendingToothStatus) {
      var _pcD = getCondition(_prevC);
      if (!await SyDialog.confirm({ message: 'السن ' + toothRef(currentTooth) + (condIsDx(_pcD) ? ' يحمل تشخيص «' : ' يحمل حالة «') + (_pcD ? _pcD.name : _prevC) + '» (' + conditionSiteLabel(currentTooth, currentSurface) + ').\n' + (condIsDx(_pcD) ? 'استبداله بـ«' : 'استبدالها بـ«') + pendingToothLabel + '»؟', danger: false })) return;
    }
  }
  // Special handling (bridge / spacer / implant) is shared with saveToothAndOpenLab
  // via persistSpecialTreatment() — Rule #197 write-path parity (audit fix #1).
  var pendingTr = getTreatment(pendingToothStatus);
  var pendingTp = pendingTr ? (pendingTr.target_part || 'crown') : 'crown';
  var _rowErr = false, _ledErr = false;   /* ج7: فشلُ كتابة الرسم · فشلُ تسجيل الجلسة */
  var _sp = await persistSpecialTreatment();
  if (_sp.blocked) return;
  var _stSf = postStoreSurface(pendingToothStatus, currentSurface);   /* v831: سطحُ التخزين — وتدٌ على جذرٍ يُكتب على P… والتسمياتُ تبقى بالجذر */
  var bridgeUnitForLedger = _sp.bridgeUnit || null;
  var spacerUnitForLedger = _sp.spacerUnit || null;
  if (!_sp.handled) {
    // v260: السطحُ يحمل صفاً واحداً — لو عليه علاجٌ مخطّط آخر فالحفظُ سيستبدله
    // على المخطّط بصمت (الجلستان تبقيان بالسجل). كان هذا يحدث بلا أي تنبيه
    // (وتدٌ مخطّط داس إعادةَ معالجةٍ مخطّطة على R1R2). تأكيدٌ صريح قبل أي كتابة.
    if (pendingTreatStatus === 'completed' || pendingTreatStatus === 'planned') {
      if (!await confirmReplacePlanned([{ n: currentTooth, s: _stSf }], pendingToothStatus, pendingToothLabel)) return;
    }
    // ── Post-extraction site treatment (M61/M63): store on surface='SOCKET' — a SEPARATE
    //    row from the extraction (WHOLE='extracted'), so the ghost is kept AND the treatment
    //    colour renders on top. surface is a pure clinical LABEL → zero financial effect. ──
    var _socketSave = window.__m61 === true && pendingTr && pendingTr.post_extraction === true
                   && pendingTp !== 'bridge' && pendingTp !== 'implant'
                   && !isSpacerTreatment(pendingTr) && isExtracted(currentTooth);
    if (_socketSave) {
      // dedicated SOCKET surface (mirrors SPACER). The fallback wrapper only ever rewrites
      // `status` (never `surface`), so the WHOLE='extracted' row can never be clobbered.
      var rSk = await upsertTeethStatusWithFallback({
        doctor_id: currentUser.id, patient_id: patientId,
        tooth_num: String(currentTooth), surface: 'SOCKET', treatment_key: pendingToothStatus, status: pendingTreatStatus, provider_id: pendingProviderId,
        review_at: _reviewAtVal()
      }, { onConflict: 'doctor_id,patient_id,tooth_num,surface' });
      if (rSk.error) {
        console.error('socket save error:', rSk.error);
        _rowErr = true;
        showToast('⚠️ خطأ حفظ الحالة: ' + rSk.error.message);
      } else {
        if (!teethMap[String(currentTooth)]) teethMap[String(currentTooth)] = {};
        teethMap[String(currentTooth)].SOCKET = pendingToothStatus;
        if (!teethMap[String(currentTooth)].__status) teethMap[String(currentTooth)].__status = {};
        teethMap[String(currentTooth)].__status.SOCKET = pendingTreatStatus;
        _syncReviewCache(currentTooth, 'SOCKET');   // A
      }
    } else {
    // Normal save — DB constraint now accepts all valid surface values
    /* محوُ ما يغطّيه الصفُّ وحملُ حالاتِه — writeRowDx (مصدرٌ واحد مع التحديد المتعدد و«حفظ + إرسال لمخبر») */
    var _rowDx = await writeRowDx(currentTooth, _stSf, pendingToothStatus, pendingTreatStatus, dxPairs(_sp.implantDx || ''));   /* v609: الزرعة تحمل حالاتِ السن الممحوّة */
    var _rowN = {
      doctor_id: currentUser.id, patient_id: patientId,
      tooth_num: String(currentTooth), surface: _stSf, treatment_key: pendingToothStatus, status: pendingTreatStatus, provider_id: pendingProviderId,
      review_at: _reviewAtVal()
    };
    if (_rowDx) _rowN.dx_key = _rowDx;
    var rN = await upsertTeethStatusWithFallback(_rowN, { onConflict: 'doctor_id,patient_id,tooth_num,surface' });
    if (rN.error) {
      console.error('teeth_status save error:', rN.error);
      _rowErr = true;
      showToast('⚠️ خطأ حفظ الحالة: ' + rN.error.message);
    } else {
      if (!teethMap[String(currentTooth)]) teethMap[String(currentTooth)] = {};
      teethMap[String(currentTooth)][_stSf] = pendingToothStatus;
      if (!teethMap[String(currentTooth)].__status) teethMap[String(currentTooth)].__status = {};
      teethMap[String(currentTooth)].__status[_stSf] = pendingTreatStatus;
      _syncReviewCache(currentTooth, _stSf);   // A
    }
    }
  }

  // Build description for the ledger entry
  var areaForDesc, ledgerToothNum = String(currentTooth), ledgerDescription;
  if (spacerUnitForLedger) {
    areaForDesc = 'حافظ مسافة يشمل الأسنان ' + spacerUnitForLedger.join('، ');
    ledgerToothNum = spacerUnitForLedger.join(',');
    ledgerDescription = areaForDesc;
  } else if (bridgeUnitForLedger) {
    areaForDesc = 'جسر يشمل الأسنان ' + bridgeUnitForLedger.join('، ');
    ledgerToothNum = bridgeUnitForLedger.join(',');
    ledgerDescription = areaForDesc;
  } else {
    if (_socketSave) areaForDesc = 'موقع القلع';
    else if (currentSurface === 'WHOLE') areaForDesc = 'السن كاملاً';
    else if (currentSurface === 'CROWN_FULL') areaForDesc = 'التاج كامل';
    else if (currentSurface === VENEER_SURFACE) areaForDesc = SURFACE_LABELS.VENEER;   /* M287 */
    else if (isRootCode(currentSurface)) areaForDesc = rootAreaLabelFor(currentSurface, currentTooth);
    else areaForDesc = 'السطح ' + surfLabelFor(currentSurface, currentTooth);
    ledgerDescription = (isSupTooth(currentTooth) ? supName(currentTooth) : 'السن رقم ' + toothRef(currentTooth)) + ' — ' + areaForDesc;   /* ج1 */
  }

  // 2. Save session in the ledger.
  // DB constraint now accepts the full set of surface keys (O/I/B/L/M/D/V/WHOLE/PONTIC/CROWN_FULL/BRIDGE/R1/R2/R3)
  // so we save the true surface key for accurate per-surface reporting.
  var dbSurface = _stSf;   /* v831: جلسةُ الوتد تحمل سطحَ صفّه (P…) فتطابقه بالإنجاز والحذف والتلميح */
  if (spacerUnitForLedger) dbSurface = 'SPACER';
  if (_socketSave) dbSurface = 'SOCKET';
  // Only create a ledger entry for completed and planned treatments (financial records).
  // 'existing_current'/'existing_other' (pre-existing work, whether ours or external) and
  // 'referred' (sent away) are clinical notes only — they don't represent current chargeable production.
  var newSess = null;
  if (pendingTreatStatus === 'completed' || pendingTreatStatus === 'planned') {
    var _toothPayload = {
      doctor_id: currentUser.id, patient_id: patientId,
      type: pendingToothLabel, description: ledgerDescription,
      cost: cost, date: date, tooth_num: ledgerToothNum, surface: dbSurface,
      notes: (spacerUnitForLedger || bridgeUnitForLedger || _socketSave || _sp.sessionOnly) ? notes : dxSessionNote(currentTooth, _stSf, notes),   /* v605: «سبب العلاج» */
      status: pendingTreatStatus,
      provider_id: pendingProviderId,
      treatment_key: getTreatment(pendingToothStatus) ? pendingToothStatus : null,   // v260
      currency: window.SyDentCurPick.read('toothCost')       // M125
    };
    if (units > 1) _toothPayload.units = units;   /* v425 (M150) */
    /* M282: نوعُ طعم «حفاظ السنخ» على جلسة السن نفسها (القيدُ يقبله لمفتاح socket-graft وحده) */
    var _sgMat = (window.SyImplantSvc && window.SyImplantSvc.socketMat) ? window.SyImplantSvc.socketMat(_toothPayload.treatment_key) : '';
    if (_sgMat) _toothPayload.implant_mat = _sgMat;
    /* ج4-أ (M285): لوتُ طعم «حفاظ السنخ» على جلسة السن نفسها */
    var _sgLot = (window.SyImplantSvc && window.SyImplantSvc.socketLot) ? window.SyImplantSvc.socketLot(_toothPayload.treatment_key) : '';
    if (_sgLot) _toothPayload.implant_lot = _sgLot;
    var rL = await window.sb.from('ledger_sessions').insert(_toothPayload).select().single();
    /* قبل M285: العمودُ غائب ⇒ يُعاد الحفظ بلا اللوت بدل أن يضيع العلاج (نمط #250). */
    if (rL.error && _toothPayload.implant_lot && /implant_lot/.test((rL.error.message || '') + ' ' + (rL.error.details || ''))) {
      delete _toothPayload.implant_lot;
      rL = await window.sb.from('ledger_sessions').insert(_toothPayload).select().single();
    }
    /* قبل M282: القيدُ القديم يرفض النوع على جلسة سن ⇒ يُعاد الحفظ بلا النوع بدل أن يضيع العلاج (نمط #250). */
    if (rL.error && _toothPayload.implant_mat && /implant_mat/.test((rL.error.message || '') + ' ' + (rL.error.details || ''))) {
      delete _toothPayload.implant_mat;
      rL = await window.sb.from('ledger_sessions').insert(_toothPayload).select().single();
    }
    /* قبل M150: العمود غائب ⇒ يُعاد الحفظ بلا units بدل أن يضيع العلاج (نمط #250). */
    if (rL.error && _toothPayload.units && /\bunits\b/.test((rL.error.message || '') + ' ' + (rL.error.code || ''))) {
      delete _toothPayload.units;
      rL = await window.sb.from('ledger_sessions').insert(_toothPayload).select().single();
    }
    if (rL.error) {
      console.error('ledger insert error:', rL.error);
      _ledErr = true;
      showToast('⚠️ تسجيل الجلسة فشل: ' + rL.error.message);
    }
    newSess = rL.data;
    if (newSess) {
      sessions.unshift(newSess); sortByDateDesc(sessions);
      /* M145-b: وسمُ خياري الخطة تلقائياً (الأصلي أ، البديل التالي) — عرضيٌّ بحت. */
      /* v600: جسرٌ رُسم فوق موقعٍ عليه زرعةٌ مخطّطة (قلعٌ مخطّط + زرعة، أو «جسر بديل للزرعة») ⇒ وسمُ أ/ب */
      if (bridgeUnitForLedger && !_sp.altBridge) {
        try { _sp.overImplantOpt = await tagBridgeOverPendingImplants(newSess, bridgeUnitForLedger); } catch (e) { console.warn('tagBridgeOverPendingImplants:', e); }
      }
      if ((_sp.altBridge || _sp.altImplant) && typeof planTagAltBridge === 'function') {
        try {
          var _au = _sp.altBridge ? bridgeUnitForLedger : _sp.altUnit;
          var _sib = _sp.altImplant ? plannedAltImplantsForUnit(_au).filter(function(x){ return x.id !== newSess.id; }) : [];
          await planTagAltBridge(newSess, plannedBridgeSessionsForUnit(_au), _sib);
        } catch (e) { console.warn('planTagAltBridge:', e); }
      }
      /* v842: قلعٌ مقابل الحفاظ على السن · تاجان مختلفان ⇒ حرفان تلقائياً (planAutoTagTooth) */
      if (!bridgeUnitForLedger && !_sp.altBridge && !_sp.altImplant && newSess.status === 'planned' && typeof planAutoTagTooth === 'function') {
        try { _sp.autoTooth = await planAutoTagTooth(newSess.tooth_num); } catch (e) { console.warn('planAutoTagTooth:', e); }
      }
      // Phase 5: audit log (per-tooth treatment)
      if (window.logAudit) {
        window.logAudit('session.create', {
          entityId: newSess.id,
          patientId: patientId,
          patientName: (patient && patient.name) || '',
          description: 'إضافة جلسة (' + ledgerDescription + '): ' + pendingToothLabel + ' — ' + cost + ' ' + _rowLbl(newSess),
          newValue: { type: pendingToothLabel, cost: cost, date: date, status: pendingTreatStatus, provider_id: pendingProviderId, tooth_num: ledgerToothNum, surface: dbSurface }
        });
      }
    }
  }

  // Reallocate funds: if there was unearned credit, it auto-flows to this session.
  // Safe even when no session was created (early return inside the function).
  if (newSess) await reallocatePatientFunds();

  // 3. Update last_visit + status
  var updates = {};
  if (!patient.last_visit || date > patient.last_visit) updates.last_visit = date;
  if (patient.status === 'جديد') updates.status = 'تحت العلاج';
  if (Object.keys(updates).length) {
    await window.sb.from('patients').update(updates).eq('id', patientId).eq('doctor_id', currentUser.id);
    Object.assign(patient, updates);
  }

  /* ج2-ب (v720): زرعةٌ/جسرٌ مخطّط سُجّل على أسنانٍ عليها جهازٌ متحرك مخطّط ⇒ يُوسَمان خيارين بالخطة (عرضيٌّ بحت — plan_option وحده) */
  if (newSess && window.SyDenture) { try { await window.SyDenture.onFixedSessionSaved(newSess); } catch (eDt) { console.warn('denture option tagging skipped:', eDt); } }
  /* 27/12/2026: الجسرُ حُفظ ⇒ أسنانُه تخرج من الجهاز (فشلُ الجلسة أو الرسم ⇒ لا إخراج) */
  if (_sp.dentFree && _sp.dentFree.length && !_sp.unitError && (newSess || (pendingTreatStatus !== 'completed' && pendingTreatStatus !== 'planned'))) await window.SyDenture.release(_sp.dentFree);
  var _dnTxt = window.SyDenture ? window.SyDenture.freeText(pendingToothLabel) : '';
  renderTeeth(); renderStats(); renderInfo(); renderSessions(); renderRecentSessions(); renderPayments(); renderTimeline();
  closeModal('toothModal');
  // Build area label that reflects the type
  var areaLabelToast;
  if (currentSurface === COND_SURFACE) areaLabelToast = condIsDx(pendingToothStatus) ? 'تشخيص' : 'حالة سريرية';   /* v432: لا يُسرَّب رمزُ السطح الداخلي للطبيب */
  else if (currentSurface === FURC_SURFACE) areaLabelToast = 'تشخيص';   /* M314 */
  else if (currentSurface === 'WHOLE') areaLabelToast = 'السن كاملاً';
  else if (currentSurface === 'CROWN_FULL') areaLabelToast = 'التاج كامل';
  else if (isRootCode(currentSurface)) areaLabelToast = rootAreaLabelFor(currentSurface, currentTooth);
  else areaLabelToast = 'السطح ' + surfLabelFor(currentSurface, currentTooth);
  var _altTagged = (_sp.altBridge || _sp.altImplant) && newSess && typeof planOptOf === 'function' && planOptOf(newSess);
  /* ج7 (29/12/2026): ما فشل حفظُه لا يُقال عنه «✅ تمت إضافة» — رسالةُ الفشل هي الأخيرة */
  if (_sp.unitError) _rowErr = true;
  if (_ledErr || (_rowErr && !newSess)) { /* قيلت رسالةُ الفشل أعلاه */ }
  else if (_rowErr) showToast('⚠️ سُجّلت الجلسة لكن رسم السن ' + toothRef(currentTooth) + ' لم يُحفظ — حدّث الصفحة ثم راجعه');
  else if (_dnTxt) showToast(_dnTxt);
  else if (_sp.overImplantOpt) showToast('🔀 أُضيف «' + pendingToothLabel + '» كـ«الخيار ' + PLAN_OPTION_LABELS[_sp.overImplantOpt] + '» — بديلٌ للزرعة المخطّطة (الجسر مرسوم، والزرعة خيارٌ بتلميح السن)');
  else if (_sp.implantPending) showToast('🔩 أُضيفت ' + pendingToothLabel + ' للسن ' + toothRef(currentTooth) + ' كعلاجٍ مخطّط — المخطط يبقى بالقلع المخطّط، وتُرسم الزرعة عند إنجاز القلع');
  else if (_sp.autoTooth && typeof planAutoTagToast === 'function' && planAutoTagToast(_sp.autoTooth, newSess)) showToast(planAutoTagToast(_sp.autoTooth, newSess));   /* v842 — بعد «زرعةٍ على قلعٍ مخطّط»: رسالتُها أهمّ، والحرفُ ظاهرٌ بالتلميح والخطة */
  else if (_altTagged) showToast('🔀 أُضيف «' + pendingToothLabel + '» كـ«الخيار ' + PLAN_OPTION_LABELS[_altTagged] + '» — '
      + (_sp.altBridge ? 'بديلٌ للجسر ' + (bridgeUnitForLedger || []).join('، ') : 'زرعةٌ بديلة للجسر مكان السن ' + toothRef(currentTooth)));   /* M145-h */
  else if (_sp.sessionOnly && _sp.holder) showToast('✅ تمت إضافة ' + pendingToothLabel + ' للسن ' + toothRef(currentTooth) + ' بالجلسات — رسمُ السن بقي كما هو (' + _sp.holder + ')');
  else showToast('✅ تمت إضافة ' + pendingToothLabel + ' للسن ' + toothRef(currentTooth) + ' (' + areaLabelToast + ')');
  // P3-B: الخصم التلقائي للمواد (مسار مخطّط الأسنان) — معزول داخل try/catch.
  // pendingToothStatus يحمل treatment.id (getTreatment يجده). يُتجاهل لو لا مادة.
  // بوّابة الحالة: المواد تُستهلك عند الإنجاز لا عند التخطيط — الجلسة المخطّطة
  // تطلب الخصم لاحقاً لحظة قلبها completed (completeSessionFromProfile /
  // الإكمال الجماعي بالمواعيد)، لا هنا. completed فقط يمرّ.
  try {
    if (pendingTreatStatus === 'completed' && !_ledErr && pendingToothStatus && getTreatment(pendingToothStatus)) {   /* ج7: جلسةٌ لم تُسجَّل لا تخصم مواد */
      await maybePromptMaterialDeduction(pendingToothStatus, pendingToothLabel, 1, newSess ? [newSess.id] : []);   /* M169 */
    }
  } catch (e) { console.warn('material deduction skipped (tooth):', e); }
  /* v637: جلسةُ «أشعة» منجزةٌ على سن ⇒ عرضُ إرفاق صورتها مربوطةً بالسن والجلسة (حوارٌ اختياري — ورقةُ الرفع بمنتقيها). */
  try {
    var _xt = getTreatment(pendingToothStatus);
    if (pendingTreatStatus === 'completed' && newSess && _xt && (_xt.id === 'xray' || /أشعة/.test(_xt.name || '')) && typeof xrAttachForSession === 'function') {
      await xrAttachForSession(currentTooth, newSess.id);
    }
  } catch (e) { console.warn('xray attach offer skipped:', e); }
}

var clearToothStatus = ppGuarded('clearToothStatus', _clearToothStatus_inner, '⏳');   /* v284: قفل + انشغال */
async function _clearToothStatus_inner() {
  /* v711: حارسُ دفاع — «سليم» لا يعيد سناً يعوّضه جهازٌ متحرك قائماً (الزرُّ لا يُعرض على سنٍّ مقلوع؛ هذا لأي مسارٍ آخر).
     ج2-أ: والزرعةُ تحت الجهاز كذلك — إزالتُها من زرّها «إزالة الزراعة» (يعيد السن مفقوداً)، لا من «سليم» (كان سيتركه قائماً تحت الجهاز) */
  if (window.SyDenture && window.SyDenture.has(currentTooth) && ((typeof isExtracted === 'function' && isExtracted(currentTooth)) || isImplant(currentTooth))) {
    showToast('🦷 السن ' + toothRef(currentTooth) + ' يعوّضه جهاز متحرك — ' + (isImplant(currentTooth) ? 'أزل الزرعة من زرّ «إزالة الزراعة»' : 'أزل الجهاز أولاً')); return;
  }
  var _wErr = false;   /* v285: كانت تُظهر توست نجاح حتى مع فشل كتابة (console فقط) */
  // Determine what surfaces to clear.
  // Logic:
  //   1. If the clicked surface has its own treatment_key → clear just that surface (+ crown_full overlay)
  //   2. If the clicked surface is empty but WHOLE/CROWN_FULL covers the tooth → clear that
  //   3. If the clicked surface is empty and nothing covers the whole tooth → clear ALL surfaces
  //      (this is the user trying to make the tooth healthy by clicking anywhere on it)
  var sm = teethMap[String(currentTooth)] || {};
  var surfacesToClear = [];
  /* v831: الجذرُ المنقور بلا صفٍّ عليه لكنه يحمل وتداً ⇒ «سليم» يعني ذلك الوتد وحده — لا «نظّف السن كله» (قاعدةُ السطح الفارغ
     أدناه كانت ستمحو تاجَ السن وحشواته). صفُّ الوتد على P… لا على الجذر المنقور، فيُوجَّه لمساره (تأكيدُه وجلساتُه). */
  var _clkPost = (!sm[currentSurface] && /^R[123]$/.test(window.__ppClickedSf || '')) ? postRowForRoot(sm, window.__ppClickedSf) : null;
  if (_clkPost) { await _removePost_inner(currentTooth, _clkPost); return; }

  // Collect all surfaces that have a treatment_key (skip __status meta)
  var allTreatedSurfaces = [];
  for (var k in sm) {
    if (k === '__status') continue;
    if (sm[k]) allTreatedSurfaces.push(k);
  }

  if (allTreatedSurfaces.length === 0) {
    /* v478: لا رسمَ على السن لكن قد تبقى علاجاتٌ مخطّطة بالسجل (تظهر بالتلميح «سجل الجلسات») —
       كانت الرسالة «سليم بالفعل» طريقاً مسدوداً. الآن نعرض حذفها؛ وإلا السلوك السابق حرفياً. */
    var _orph = plannedToothSessions(currentTooth, null);
    closeModal('toothModal');
    if (!_orph.length) { showToast('السن ' + toothRef(currentTooth) + ' سليم بالفعل'); return; }
    var _orphTooth = currentTooth;
    var _or = await askDeletePlannedToothSessions(_orph, 'لا يوجد رسمٌ على السن ' + _orphTooth + '، لكن '
      + (_orph.length === 1 ? 'عليه علاجٌ مخطّط بالسجل:' : 'عليه ' + _orph.length + ' علاجات مخطّطة بالسجل:'), 'هل تحذفها من السجل؟');
    if (!_or.want) { showToast('السن ' + _orphTooth + ' بلا رسم — بقيت العلاجات المخطّطة بالسجل'); return; }
    showToast(_or.deleted === _orph.length
      ? '✅ حُذف ' + (_or.deleted === 1 ? 'العلاج المخطّط' : _or.deleted + ' علاجات مخطّطة') + ' عن السن ' + _orphTooth
      : '⚠️ ' + (_or.deleted ? 'حُذف ' + _or.deleted + ' وتعذّر حذف الباقي' : 'تعذّر حذف العلاج المخطّط') + ' — تحقّق من الاتصال وأعد المحاولة');
    return;
  }

  // Bridge-aware routing (audit fix #5): clearing a bridge key per-tooth would
  // orphan the rest of the unit (the other abutment + the pontics). Hand off to
  // the unit-aware remover, which deletes ONLY the bridge rows across the whole
  // unit and keeps extractions and any other treatments intact.
  for (var _bk in sm) {
    if (_bk !== '__status' && isBridgeKey(sm[_bk])) {
      closeModal('toothModal');
      undoExtraction(currentTooth);
      return;
    }
  }

  // If the clicked surface itself has a treatment, prefer clearing that (+ WHOLE/CROWN_FULL if they cover the area)
  if (sm[currentSurface]) {
    surfacesToClear.push(currentSurface);
    /* v490: حالةٌ سريرية على السطح المنقور ⇒ يُزال **ذلك السطح وحده**. قاعدةُ «أزل غطاءَ
       التاج معه» صُمّمت لترميمٍ تحت تاج؛ الوسمُ السريريّ ليس جزءاً من التاج — كان «سليم»
       على قلحٍ دهليزيٍّ يحذف تاجَ السن معه (مراجعةُ الحالات السريرية بعد v489). */
    var _clrCond = (typeof isConditionKey === 'function') && isConditionKey(sm[currentSurface]);
    // Also clear WHOLE/CROWN_FULL if they represent a full-tooth/full-crown overlay
    if (!_clrCond && currentSurface !== 'WHOLE' && currentSurface !== 'CROWN_FULL' && !isRootCode(currentSurface)) {
      if (sm.WHOLE && surfacesToClear.indexOf('WHOLE') < 0) {
        var wt = getTreatment(sm.WHOLE);
        var wtp = wt ? (wt.target_part || 'whole') : null;
        if (wtp === 'crown_full' || wtp === 'whole') surfacesToClear.push('WHOLE');
      }
      if (sm.CROWN_FULL && surfacesToClear.indexOf('CROWN_FULL') < 0) surfacesToClear.push('CROWN_FULL');
    }
  } else {
    // Clicked surface is empty — clear EVERYTHING on this tooth
    surfacesToClear = allTreatedSurfaces;
  }

  // Build a friendly label for the confirmation
  var areaLabel;
  if (surfacesToClear.length === allTreatedSurfaces.length && allTreatedSurfaces.length > 1) {
    areaLabel = 'جميع علاجات السن';
  } else if (surfacesToClear.indexOf('WHOLE') >= 0 || surfacesToClear.indexOf('CROWN_FULL') >= 0) {
    areaLabel = 'تغطية التاج';
  } else if (surfacesToClear[0] === 'WHOLE') areaLabel = 'السن كاملاً';
  else if (surfacesToClear[0] === 'CROWN_FULL') areaLabel = 'التاج كامل';
  else if (isRootCode(surfacesToClear[0])) areaLabel = rootAreaLabelFor(surfacesToClear[0], currentTooth);
  else areaLabel = 'السطح ' + surfLabelFor(surfacesToClear[0], currentTooth);

  /* v478: العلاجات المخطّطة على المنطقة المُزالة — الرسمُ وحده كان يُحذف وتبقى خطتُها بالسجل بلا رسم
     (M145-l عالج الجسر فقط). إزالةٌ كاملة للسن ⇒ كلُّ مخطّطات السن (ومنها يتيمةٌ بلا صف)؛ وإلا مخطّطاتُ الأسطح المُزالة. */
  var _fullClear = (surfacesToClear.length === allTreatedSurfaces.length);
  var _plSess = plannedToothSessions(currentTooth, _fullClear ? null : surfacesToClear);
  /* v482: والمنجزة كذلك — لكن بدقّةٍ أعلى: فقط الجلسات التي يمثّلها صفٌّ منجز يُزال الآن (السطح + العلاج نفسه)،
     لا تاريخُ السن كلّه (منجزٌ أُبقي سابقاً بلا رسم لا يُعاد السؤال عنه). حذفُها قرارٌ ماليّ ⇒ للمالك وحده
     (نظير صلاحية حذف الإجراء المنجز بـOpenDental)؛ غيره: الرسمُ يُزال والجلسة تبقى. */
  var _doneSess = completedToothSessionsForRows(currentTooth, surfacesToClear.map(function(sk){
    return { sf: sk, key: sm[sk], st: (sm.__status && sm.__status[sk]) || 'completed' };
  }));
  var _clrNote = removalSessionsNote(_plSess.length, _doneSess.length);
  /* v605: إزالةُ علاجٍ يحمل تشخيصاً (لا تنظيفُ السن كله) ⇒ يعود التشخيص بدل «سليم» — Dentrix: حذفُ الإجراء يُبقي الحالة */
  var _dxBack = {}, _dxBackNames = [];
  /* المعيارُ ما نُقر لا العدد: نقرةُ السطح المعالَج ⇒ يعود تشخيصُه (حتى لو كان العلاجَ الوحيد على السن)؛
     نقرةُ سطحٍ فارغ ⇒ «اجعل السن سليماً» فلا استعادة */
  if (!!sm[currentSurface]) surfacesToClear.forEach(function(sk){ var _pp = dxOf(currentTooth, sk); if (_pp.length) { _dxBack[sk] = _pp; _dxBackNames.push(dxNames(currentTooth, sk, _pp)); } });
  if (_dxBackNames.length) _clrNote += '\n\n↩︎ يعود التشخيص على السطح: ' + _dxBackNames.join(' · ');
  if (!await SyDialog.confirm({ message: 'هل تريد إزالة العلاج من ' + areaLabel + ' للسن ' + toothRef(currentTooth) + '؟' + _clrNote, danger: true })) return;

  // Delete each surface from DB + memory
  for (var s=0; s<surfacesToClear.length; s++) {
    var sk = surfacesToClear[s];
    var dr = await window.sb.from('teeth_status').delete()
      .eq('patient_id', patientId)
      .eq('tooth_num', String(currentTooth))
      .eq('surface', sk);
    if (dr.error) { console.error('clear surface ' + sk + ' error:', dr.error); _wErr = true; }
    if (teethMap[String(currentTooth)]) {
      delete teethMap[String(currentTooth)][sk];
      // Also clear the status meta for this surface
      if (teethMap[String(currentTooth)].__status) {
        delete teethMap[String(currentTooth)].__status[sk];
      }
    }
  }
  // Clean up if tooth is now fully empty (only __status meta left, or nothing)
  if (teethMap[String(currentTooth)]) {
    var remaining = [];
    for (var rk in teethMap[String(currentTooth)]) {
      if (rk !== '__status' && teethMap[String(currentTooth)][rk]) remaining.push(rk);
    }
    if (remaining.length === 0) delete teethMap[String(currentTooth)];
  }
  for (var _dcs = 0; _dcs < surfacesToClear.length; _dcs++) if (!_dxBack[surfacesToClear[_dcs]]) dxSet(currentTooth, surfacesToClear[_dcs], null);   /* v605: لا بقايا */
  if (!_wErr) { for (var _dbk in _dxBack) await dxRestoreAfterRemoval(currentTooth, _dbk, _dxBack[_dbk]); }   /* v605 */
  else { for (var _dbk2 in _dxBack) dxSet(currentTooth, _dbk2, null); }
  renderTeeth();
  closeModal('toothModal');
  if (_wErr) { showToast('⚠️ تمّ جزئياً — بعض الخطوات لم تُحفظ، تحقّق من الاتصال وأعد المحاولة'); return 'partial'; }
  var _clrTooth = currentTooth;
  var _fu = await followUpRemovedSessions(_plSess, _doneSess, 'أُزيل الرسم. هل تريد حذف '
    + (_plSess.length === 1 ? 'العلاج المخطّط' : 'العلاجات المخطّطة (' + _plSess.length + ')') + ' من السجل أيضاً؟');
  if (_fu.warn) { showToast(removalToast('', 'أُزيل الرسم', _fu)); return; }
  var _clrState = _dxBackNames.length ? ' عاد إلى التشخيص (' + _dxBackNames.join(' · ') + ')' : ' أصبح سليماً';   /* v605 */
  showToast(_fu.parts.length
    ? '✅ ' + areaLabel + ' للسن ' + toothRef(_clrTooth) + _clrState + ' — ' + _fu.parts.join(' · ')
    : '🔄 ' + areaLabel + ' للسن ' + toothRef(_clrTooth) + _clrState);
}

/* v478: العلاجاتُ المخطّطة على سنٍّ واحد (لا جلسات الوحدات: جسر/حافظ/وهمي — لها مسارها M145-l).
   surfaces = null ⇒ كلُّ مخطّطات السن؛ وإلا المطابِقة لأسطحها (سطحُ الجلسة الفارغ = السطح الأوسط). */
function plannedToothSessions(num, surfaces, skipKey) {
  var tn = String(num);
  return (typeof sessions !== 'undefined' && sessions ? sessions : []).filter(function(x){
    if (!x || (x.status || 'completed') !== 'planned') return false;
    if (String(x.tooth_num || '') !== tn || isUnitLedgerSession(x)) return false;
    if (skipKey && skipKey(sessionTreatmentKey(x))) return false;   /* v488: مفتاحٌ يبقى مرسوماً بعد الإزالة */
    return !surfaces || surfaces.indexOf(x.surface || centerSurface(num)) >= 0;
  });
}
/* v488: مساراتُ الإزالة كلها (سليم · إلغاء القلع · إزالة الزراعة · موقع القلع · حافظ المسافة · الجسر) تتشارك
   هذه الأدوات: السؤالُ عن المخطّطة ثم عن المنجزة (المالك وحده)، والنصّ والتوست بصيغةٍ واحدة. */
function canDeleteCompletedSessions() {
  return !window.SyDentLock || typeof window.SyDentLock.isOwner !== 'function' || window.SyDentLock.isOwner();
}
/* صفوفُ المخطط التي ستُزال: {sf, key, st} — تُلتقط **قبل** الحذف. */
function removedRowsOf(sm, surfaces) {
  return (surfaces || []).filter(function(k){ return sm && sm[k]; }).map(function(k){
    return { sf: k, key: sm[k], st: (sm.__status && sm.__status[k]) || 'completed' };
  });
}
/* جلساتُ وحدةٍ (حافظ/جسر) على مجموعة الأسنان نفسها — status + مُرشِّح المفتاح. */
function unitSessionsFor(unit, status, keyOk) {
  if (!unit || unit.length < 2) return [];
  return (typeof sessions !== 'undefined' && sessions ? sessions : []).filter(function(x){
    if (!x || (x.status || 'completed') !== status) return false;
    if (String(x.tooth_num || '').indexOf(',') === -1 || !_sameToothSet(x.tooth_num, unit)) return false;
    return keyOk(sessionTreatmentKey(x));
  });
}
/* سطرُ التأكيد الأول: يسمّي ما سيُسأل عنه بعد الإزالة. */
function removalSessionsNote(plN, doneN) {
  var askDone = doneN && canDeleteCompletedSessions();
  return (plN && askDone) ? '\n(بعد الإزالة نسألك عن حذف العلاجات المخطّطة ثم الجلسات المنجزة من السجل)'
    : plN ? '\n(بعد الإزالة نسألك عن حذف العلاجات المخطّطة من السجل — المنجزة تبقى في كشف الحساب)'
    : askDone ? '\n(بعد الإزالة نسألك إن كنت تريد حذف الجلسة المنجزة من السجل أيضاً)'
    : '\n(لن تُحذف الجلسة المسجلة في كشف الحساب)';
}
/* بعد نجاح الإزالة: المخطّط أولاً ثم المنجز — كلٌّ بنافذته فلا يختلط قرارُ تخطيطٍ بقرارٍ ماليّ.
   يعيد {parts, warn} ليصوغ كلُّ مسارٍ توسته بنفسه. */
async function followUpRemovedSessions(pl, done, plLead) {
  var parts = [], warn = false;
  if (pl && pl.length) {
    var r = await askDeletePlannedToothSessions(pl, plLead, null);
    if (r.want) {
      if (r.deleted === pl.length) parts.push('حُذف ' + (r.deleted === 1 ? 'العلاج المخطّط' : r.deleted + ' علاجات مخطّطة'));
      else { warn = true; parts.push(r.deleted ? 'حُذف ' + r.deleted + ' مخطّط وتعذّر حذف الباقي' : 'تعذّر حذف العلاج المخطّط'); }
    }
  }
  if (done && done.length) {
    if (!canDeleteCompletedSessions()) parts.push('بقيت الجلسة المنجزة بالسجل — حذفها يحتاج صلاحية المالك');
    else {
      var d = await askDeleteCompletedToothSessions(done);
      if (d.want) {
        if (d.deleted === done.length) parts.push('حُذف ' + (d.deleted === 1 ? 'العلاج المنجز' : d.deleted + ' علاجات منجزة') + ' من السجل');
        else { warn = true; parts.push(d.deleted ? 'حُذف ' + d.deleted + ' منجز وتعذّر حذف الباقي' : 'تعذّر حذف العلاج المنجز'); }
      }
    }
  }
  return { parts: parts, warn: warn };
}
/* توستُ الختام الموحّد: فشلُ حذفٍ ⇒ ⚠️ مكان أيقونة النجاح (#651)؛ وإلا الأيقونة + نصُّ المسار + ما حُذف. */
function removalToast(okIcon, base, fu) {
  if (fu.warn) return '⚠️ ' + base + ' — ' + fu.parts.join(' · ') + ' — تحقّق من الاتصال وأعد المحاولة';
  return okIcon + ' ' + base + (fu.parts.length ? ' — ' + fu.parts.join(' · ') : '');
}
/* موضعُ الجلسة بسطر القائمة: وحدةٌ ⇒ أسنانها؛ وإلا السطح (ما عدا السن كاملاً). */
function _removalSessWhere(x) {
  /* M202: جلسةُ فكٍّ (جهاز متحرك) — موضعُها وصفُها («الفك العلوي — الأسنان 14، 15») */
  if (x && !x.tooth_num) return x.description ? ' / ' + x.description : ((x.arch && ARCH_LABELS[x.arch]) ? ' / ' + ARCH_LABELS[x.arch] : '');
  if (isUnitLedgerSession(x)) return ' / الأسنان ' + String(x.tooth_num || '').split(',').join('، ');
  return (x.surface && x.surface !== 'WHOLE') ? ' / ' + surfLabelFor(x.surface, x.tooth_num) : '';
}
/* v482: الجلساتُ المنجزة التي تمثّلها صفوفُ المخطط المُزالة — الصفُّ منجز (status completed) والجلسةُ منجزة على
   السن نفسه والسطح نفسه وبالعلاج نفسه (sessionTreatmentKey). جلسةٌ بلا مفتاحٍ معروف لا تُعرض (تحفّظ). */
function completedToothSessionsForRows(num, rows) {
  var tn = String(num);
  var done = (rows || []).filter(function(r){ return r && r.key && r.st === 'completed'; });
  if (!done.length) return [];
  return (typeof sessions !== 'undefined' && sessions ? sessions : []).filter(function(x){
    if (!x || (x.status || 'completed') !== 'completed') return false;
    if (String(x.tooth_num || '') !== tn || isUnitLedgerSession(x)) return false;
    var xs = x.surface || centerSurface(num), xk = sessionTreatmentKey(x);
    return !!xk && done.some(function(r){ return r.sf === xs && r.key === xk; });
  });
}
/* نافذةُ «الجلسات المنجزة»: التاريخ والتكلفة والمدفوع عليها؛ «أبقِها» هو الزرّ المُركَّز افتراضياً (danger). */
async function askDeleteCompletedToothSessions(list) {
  var lines = list.map(function(x){
    var sf = _removalSessWhere(x);
    var dt = x.date ? ' — ' + ((window.SyDT && window.SyDT.numDate(x.date)) || String(x.date).slice(0, 10)) : '';
    var paid = (typeof computeSessionPaid === 'function') ? computeSessionPaid(x.id) : 0;
    var fk = (typeof fuChildren === 'function') ? fuChildren(x.id).length : 0;   /* M210: متابعاتُها تُحذف معها (ON DELETE CASCADE) — تُسمّى قبل القرار */
    return '   – ' + (x.type || x.description || 'علاج') + sf + dt + ' — ' + fmt(x.cost || 0) + ' ' + curLblOf(_rowCur(x))
      + (paid > 0 ? ' (مدفوع عليها ' + fmt(paid) + ')' : '')
      + (fk ? '\n     ↳ ' + fuDeleteNote(fk) : '');
  }).join('\n');
  var anyPaid = list.some(function(x){ return typeof computeSessionPaid === 'function' && computeSessionPaid(x.id) > 0; });
  var msg = 'هل تريد حذف ' + (list.length === 1 ? 'العلاج المنجز' : 'العلاجات المنجزة (' + list.length + ')') + ' من السجل أيضاً؟\n\n' + lines
    + (list.some(function(x){ return !!x.appointment_id; }) ? '\n\n⚠️ منها ما هو مربوط بموعد — الموعد يبقى بالتقويم بلا هذا البند.' : '')
    + '\n\nهذا قرارٌ ماليّ: تُحذف القيمة من كشف الحساب والإنتاج'
    + (anyPaid ? '، وما دُفع عليها لا يضيع — يُعاد توزيعه على جلسات المريض الأخرى أو يصير رصيداً مقدّماً له.' : '.')
    + '\n\nإن اخترت «أبقِها» يبقى العلاج المنجز بالسجل بلا رسمٍ على المخطط.';
  if (!await SyDialog.confirm({ title: 'الجلسات المنجزة', message: msg, confirmText: 'احذفها', cancelText: 'أبقِها', danger: true })) {
    return { want: false, deleted: 0 };
  }
  return { want: true, deleted: await deleteToothSessions(list) };
}
/* الحذفُ عبر delSession القائم (إعادة التوزيع + التدقيق + مزامنة المخطط)؛ العدُّ من طول sessions (#651). */
async function deleteToothSessions(list) {
  var deleted = 0;
  for (var i = 0; i < list.length; i++) {
    var before = sessions.length;
    await delSession(list[i].id, { skipConfirm: true });
    if (sessions.length < before) deleted++;
  }
  return deleted;
}
/* نافذةُ «احذفها/أبقِها» بنمط M145-l حرفياً؛ الحذفُ عبر delSession القائم (إعادة التوزيع + التدقيق +
   مزامنة المخطط). يعيد {want, deleted} — العدُّ من طول sessions لا من نجاح مفترض (قاعدة #651). */
async function askDeletePlannedToothSessions(list, lead, tail) {
  var lines = list.map(function(x){
    var sf = _removalSessWhere(x);
    var opt = (typeof planOptOf === 'function' && planOptOf(x)) ? ' [خيار ' + ((typeof planLettersLabel === 'function') ? planLettersLabel(x) : PLAN_OPTION_LABELS[planOptOf(x)]) + ']' : '';
    return '   – ' + (x.type || x.description || 'علاج') + sf + ' — ' + fmt(x.cost || 0) + ' ' + curLblOf(_rowCur(x)) + opt;
  }).join('\n');
  var msg = lead + '\n\n' + lines
    + (list.some(function(x){ return !!x.appointment_id; }) ? '\n\n⚠️ منها ما هو مربوط بموعد — الموعد يبقى بالتقويم بلا هذا البند.' : '')
    + (tail ? '\n\n' + tail : '\n\nإن اخترت «أبقِها» تبقى الجلسة بالسجل بلا رسمٍ على المخطط.');
  if (!await SyDialog.confirm({ title: 'العلاجات المخطّطة', message: msg, confirmText: 'احذفها', cancelText: 'أبقِها', danger: true })) {
    return { want: false, deleted: 0 };
  }
  return { want: true, deleted: await deleteToothSessions(list) };
}

/* ─── D3 ─── */

/* ══════════ Backlog #8 (M91): سجل الزرعة — Implant Log ══════════
   CareStack Implant Tracker parity. Documentation layer ONLY:
   zero financial writes, zero chart geometry changes. Lazy fetch +
   per-patient cache; graceful pre-M91 (42P01/PGRST205 → toast). */
var implantLogCache = null;          // all rows for this patient (newest first) — null = not fetched yet
var implantLogTooth = null;          // FDI tooth (string) the modal is open for

/* قوالب سجل الزرعات (نظير POST_OP_TEMPLATES) — قوالب المالك المشتركة عبر كل المرضى */
var IMPLANT_TEMPLATES = [];
var _implantEditingTemplateId = null;
var _saveImplantTplInFlight = false;

function _isImplantTplTableMissing(err) {
  if (!err) return false;
  if (err.code === '42P01' || err.code === 'PGRST205') return true;
  return String(err.message || '').toLowerCase().indexOf('implant_templates') !== -1;
}

function _isImplantLogTableMissing(err) {
  if (!err) return false;
  if (err.code === '42P01' || err.code === 'PGRST205') return true; // undefined_table / not in schema cache
  var m = (err.message || '').toLowerCase();
  return m.indexOf('implant_log') !== -1
      && (m.indexOf('does not exist') !== -1
       || m.indexOf('not found') !== -1
       || m.indexOf('schema cache') !== -1
       || m.indexOf('relation') !== -1);
}

async function _fetchImplantLog() {
  if (implantLogCache !== null) return implantLogCache;
  var res = await window.sb.from('implant_log')
    .select('*')
    .eq('owner_id', currentUser.id)
    .eq('patient_id', patientId)
    .order('created_at', { ascending: false });
  if (res.error) throw res.error;
  implantLogCache = res.data || [];
  return implantLogCache;
}

/* Compact spec line: "Straumann BLT — ⌀4.1×10 مم — Ref: X — Lot: Y" (escaped, empty parts skipped) */
function _implantSpecLine(r) {
  var parts = [];
  if (r.brand) parts.push(escapeHtml(r.brand));
  var dim = '';
  if (r.diameter !== null && r.diameter !== undefined && r.diameter !== '') dim += '⌀' + escapeHtml(String(r.diameter));
  if (r.length !== null && r.length !== undefined && r.length !== '') dim += (dim ? '×' : '') + escapeHtml(String(r.length));
  if (dim) parts.push(dim + ' مم');
  if (r.ref_no) parts.push('Ref: ' + escapeHtml(r.ref_no));
  if (r.lot_no) parts.push('Lot: ' + escapeHtml(r.lot_no));
  // bidi isolate: سلسلة تقنية لاتينية-الطابع (Ref/Lot/⌀/أرقام + «مم») داخل بطاقة RTL
  // كانت تُعاد ترتيب مقاطعها بصرياً. dir=ltr + isolate = قراءة منطقية ثابتة. البيانات لا تتغيّر.
  return parts.length ? '<span dir="ltr" style="unicode-bidi:isolate;">' + parts.join(' — ') + '</span>' : '';
}

/* ═══ ج4-أ (M285 · 20/12/2026): سجلُّ الزرعة الموسّع — العزم · ISQ (عند الوضع وعند الكشف) · نوع العظم · توقيت الزرع · المراحل ═══
   قرارُ المالك (20/12): «طبق توصياتك» ثم «ابدا» — أولُ ج4، وتقرؤه بطاقةُ الزرعة للمريض وتقريرُ الزرعات لاحقاً.
   كلُّها اختيارية؛ والسجلُّ صار يُعدَّل (زرّ «تعديل») لأن ISQ عند الكشف يُعرف بعد أشهر من الوضع.
   القوائمُ المغلقة = قيدُ القاعدة implant_log_details_valid حرفياً (prove-implant-file يقارنها). */
var IMPLANT_BONE = ['D1', 'D2', 'D3', 'D4'];
var IMPLANT_TIMING = [['immediate', 'زرع فوري', 'Immediate placement'], ['early', 'زرع مبكر', 'Early placement'], ['delayed', 'زرع متأخر', 'Delayed placement']];
var IMPLANT_STAGE = [['one', 'مرحلة واحدة', 'One-stage'], ['two', 'مرحلتان', 'Two-stage']];
var IMPLANT_DETAIL_COLS = ['torque_ncm', 'isq_place', 'isq_uncover', 'bone_type', 'timing', 'stage_mode'];
function _implantPick(list, k) { for (var i = 0; i < list.length; i++) if (list[i][0] === k) return list[i]; return null; }
/* سطرُ بيانات الجراحة لسجلٍّ (فارغٌ إن لم يُدخَل شيء). القيمُ أرقامٌ وقوائمُ مغلقة؛ تُهرَّب مع ذلك (صفٌّ من نسخةٍ احتياطية). */
function _implantSurgLine(r) {
  if (!r) return '';
  var p = [], n = function (v) { var x = Number(v); return (v !== null && v !== undefined && v !== '' && isFinite(x)) ? x : null; };
  var tq = n(r.torque_ncm), i1 = n(r.isq_place), i2 = n(r.isq_uncover);
  if (tq !== null) p.push('<span data-en="Torque ' + tq + ' Ncm">العزم ' + tq + ' Ncm</span>');
  if (i1 !== null) p.push('<span data-en="ISQ at placement ' + i1 + '">ISQ عند الوضع ' + i1 + '</span>');
  if (i2 !== null) p.push('<span data-en="ISQ at uncovering ' + i2 + '">ISQ عند الكشف ' + i2 + '</span>');
  if (IMPLANT_BONE.indexOf(r.bone_type) >= 0) p.push('<span data-en="Bone ' + r.bone_type + '">عظم ' + r.bone_type + '</span>');
  var tm = _implantPick(IMPLANT_TIMING, r.timing), sg = _implantPick(IMPLANT_STAGE, r.stage_mode);
  if (tm) p.push('<span data-en="' + tm[2] + '">' + tm[1] + '</span>');
  if (sg) p.push('<span data-en="' + sg[2] + '">' + sg[1] + '</span>');
  return p.length ? '<div class="implant-surg-line" data-il-surg="1">' + p.join(' · ') + '</div>' : '';
}
/* وضعُ التعديل: السجلُّ يملأ النموذج والحفظُ يحدّثه (لا صفَّ جديد). الإلغاءُ وفتحُ النافذة يعيدان «إضافة سجل جديد». */
var implantLogEditId = null;
var IL_FIELDS = ['ilBrand', 'ilRef', 'ilLot', 'ilDiameter', 'ilLength', 'ilPlaced', 'ilLoaded', 'ilNotes', 'ilTorque', 'ilIsqPlace', 'ilIsqUncover', 'ilBone', 'ilTiming', 'ilStage'];
function implantLogFormMode(id) {
  implantLogEditId = id || null;
  var t = document.getElementById('ilFormTitle'), b = document.getElementById('ilSaveBtn'), c = document.getElementById('ilCancelEdit');
  if (t) t.textContent = implantLogEditId ? 'تعديل السجل' : 'إضافة سجل جديد';
  if (b) b.textContent = implantLogEditId ? 'حفظ التعديل' : 'حفظ السجل';
  if (c) c.hidden = !implantLogEditId;
}
function implantLogClearForm() {
  IL_FIELDS.forEach(function (id) { var el = document.getElementById(id); if (el) el.value = ''; });
}
function editImplantLog(id) {
  if (window.SyDentSub && window.SyDentSub.blockReadOnly()) return;
  var r = (implantLogCache || []).filter(function (x) { return x.id === id; })[0];
  if (!r) return;
  var set = function (elId, v) { var el = document.getElementById(elId); if (el) el.value = (v === null || v === undefined) ? '' : String(v); };
  set('ilBrand', r.brand); set('ilRef', r.ref_no); set('ilLot', r.lot_no); set('ilDiameter', r.diameter); set('ilLength', r.length);
  set('ilPlaced', r.placed_at ? String(r.placed_at).slice(0, 10) : ''); set('ilLoaded', r.loaded_at ? String(r.loaded_at).slice(0, 10) : ''); set('ilNotes', r.notes);
  set('ilTorque', r.torque_ncm); set('ilIsqPlace', r.isq_place); set('ilIsqUncover', r.isq_uncover);
  set('ilBone', IMPLANT_BONE.indexOf(r.bone_type) >= 0 ? r.bone_type : ''); set('ilTiming', _implantPick(IMPLANT_TIMING, r.timing) ? r.timing : ''); set('ilStage', _implantPick(IMPLANT_STAGE, r.stage_mode) ? r.stage_mode : '');
  var pick = document.getElementById('implantTemplatePick'); if (pick) pick.value = '';
  var sat = document.getElementById('implantSaveAsTemplate'); if (sat) sat.checked = false;
  var sng = document.getElementById('implantTemplateNameGroup'); if (sng) sng.style.display = 'none';
  implantLogFormMode(id);
  renderImplantLog();
  var ft = document.getElementById('ilFormTitle'); if (ft && ft.scrollIntoView) { try { ft.scrollIntoView({ block: 'start', behavior: 'smooth' }); } catch (e) {} }
}
/* ج4-ج: «📦 من المخزون» تحت Lot بسجل الزرعة — الدفعاتُ المفتوحة ذاتُ اللوت (implant-lot.js). الاختيارُ يملأ Lot
   (والماركةَ إن كانت فارغة باسم الصنف) ولا يخصم شيئاً: الخصمُ نافذتُه بعد حفظ الجلسة كما كان. */
var _ilStock = [];
async function implantLotStockLoad() {
  var sel = document.getElementById('ilLotStock');
  if (!sel || !window.SyImplantLot) return;
  sel.hidden = true; _ilStock = [];
  var list = await window.SyImplantLot.stockLots(window.sb, currentUser.id);
  if (!list.length) return;
  _ilStock = list;
  sel.innerHTML = window.SyImplantLot.optionsHtml(list);
  sel.value = ''; sel.hidden = false;
}
function implantLotFromStock(sel) {
  var x = _ilStock[parseInt(sel && sel.value, 10)];
  if (!x) return;
  var lot = document.getElementById('ilLot'), br = document.getElementById('ilBrand');
  if (lot) lot.value = x.lot;
  if (br && !String(br.value || '').trim()) br.value = x.item;
  sel.value = '';
}
function implantLogCancelEdit() {
  implantLogClearForm();
  var ap = implantLogTooth ? _implantAutoPlacedDate(implantLogTooth) : null;
  if (ap) { var el = document.getElementById('ilPlaced'); if (el) el.value = ap; }
  implantLogFormMode(null);
  renderImplantLog();
}
/* يقرأ بياناتِ الجراحة من النموذج ⇒ { ok, msg, vals }. فارغٌ = NULL؛ خارج المدى ⇒ رسالةٌ ولا حفظ (القاعدةُ ترفضه أيضاً). */
function implantLogReadDetails() {
  var raw = function (id) { var el = document.getElementById(id); return el ? String(el.value || '').trim() : ''; };
  var out = {}, t = raw('ilTorque'), a = raw('ilIsqPlace'), b = raw('ilIsqUncover');
  if (t !== '') { var tv = Number(t); if (!isFinite(tv) || tv <= 0 || tv > 150) return { ok: false, msg: '⚠️ العزم بين 1 و150 Ncm' }; out.torque_ncm = Math.round(tv * 10) / 10; } else out.torque_ncm = null;
  var isq = function (s) { var v = Number(s); return (isFinite(v) && Math.floor(v) === v && v >= 1 && v <= 100) ? v : NaN; };
  if (a !== '') { var av = isq(a); if (isNaN(av)) return { ok: false, msg: '⚠️ ISQ رقم صحيح بين 1 و100' }; out.isq_place = av; } else out.isq_place = null;
  if (b !== '') { var bv = isq(b); if (isNaN(bv)) return { ok: false, msg: '⚠️ ISQ رقم صحيح بين 1 و100' }; out.isq_uncover = bv; } else out.isq_uncover = null;
  var bone = raw('ilBone'), tm = raw('ilTiming'), sg = raw('ilStage');
  out.bone_type = IMPLANT_BONE.indexOf(bone) >= 0 ? bone : null;
  out.timing = _implantPick(IMPLANT_TIMING, tm) ? tm : null;
  out.stage_mode = _implantPick(IMPLANT_STAGE, sg) ? sg : null;
  return { ok: true, vals: out };
}
function implantLogHasDetails(v) { for (var i = 0; i < IMPLANT_DETAIL_COLS.length; i++) if (v[IMPLANT_DETAIL_COLS[i]] !== null) return true; return false; }
/* قبل M285 الأعمدةُ غائبة ⇒ خطأُ PostgREST يسمّي أحدَها */
function _implantDetailColMissing(err) {
  var m = String((err && (err.message || '')) || '') + ' ' + String((err && (err.details || '')) || '');
  return IMPLANT_DETAIL_COLS.some(function (c) { return m.indexOf(c) !== -1; }) && /column|schema cache/i.test(m);
}

/* ج3 (M283): سطرُ «أُزيلت» لسجلِّ زرعةٍ أُزيلت — التاريخ · السبب · الملاحظة (مهرَّبة) */
function _implantRemovedLine(r) {
  if (!r || !r.removed_at) return '';
  var why = implantRemovalReasonLabel(r.removal_reason);
  return '<div class="implant-removed-line" data-il-removed="' + escapeHtml(String(r.removal_reason || '')) + '">❌ <span>أُزيلت</span>: <span>' + escapeHtml(fmtD(r.removed_at)) + '</span>'
    + (why ? ' — <span>' + escapeHtml(why) + '</span>' : '') + (r.removal_note ? ' <span class="implant-removed-note">(' + escapeHtml(r.removal_note) + ')</span>' : '') + '</div>';
}

function renderImplantLog() {
  var box = document.getElementById('implantLogList');
  var rows = (implantLogCache || []).filter(function(r){ return String(r.tooth_num) === String(implantLogTooth); });
  if (!rows.length) {
    box.innerHTML = '<div style="text-align:center;color:var(--text2);font-size:12.5px;padding:8px 0;">لا سجلات محفوظة لهذا السن بعد.</div>';
    return;
  }
  var html = '<div style="font-size:13px;font-weight:700;color:var(--text);margin-bottom:8px;">السجلات المحفوظة (' + rows.length + ')</div>';
  rows.forEach(function(r){
    var dates = [];
    if (r.placed_at) dates.push('زرع: ' + escapeHtml(fmtD(r.placed_at)));
    if (r.loaded_at) dates.push('تحميل: ' + escapeHtml(fmtD(r.loaded_at)));
    html += '<div class="implant-log-row' + (r.id === implantLogEditId ? ' editing' : '') + '" data-il-row="' + escapeHtml(String(r.id)) + '" style="border:1px solid var(--border);border-radius:8px;padding:8px 10px;margin-bottom:8px;background:var(--bg2);">'
          + '<div style="display:flex;justify-content:space-between;align-items:flex-start;flex-wrap:wrap;gap:8px;">'   /* v487: الزرُّ سطرٌ كامل بالهاتف */
          + '<div style="font-size:13px;font-weight:700;color:var(--text);">' + (_implantSpecLine(r) || '—') + '</div>'
          + '<div class="sy-acts"><button type="button" class="sy-act" onclick="editImplantLog(\'' + r.id + '\')" title="تعديل السجل أو إكمال بياناته">✏️ تعديل</button>'   /* ج4-أ */
          + '<button type="button" class="sy-act sy-act-danger" onclick="deleteImplantLog(\'' + r.id + '\')" title="حذف السجل">🗑️ حذف</button></div>'   /* v487 */
          + '</div>'
          + (dates.length ? '<div style="font-size:12px;color:var(--text2);margin-top:3px;">' + dates.join(' · ') + '</div>' : '')
          + _implantSurgLine(r)
          + (r.notes ? '<div style="font-size:12px;color:var(--text2);margin-top:3px;">' + escapeHtml(r.notes) + '</div>' : '')
          + _implantRemovedLine(r)
          + '</div>';
  });
  box.innerHTML = html;
}

/* ═══ Backlog #6 (M94): family linking — نُقلت الوحدة كاملة إلى pp-modules.js ضمن مشروع تفكيك الملف (26 تموز 2026) ═══ */

/* Patient-wide implants card (الملف tab) — CareStack Implant Tracker grid parity.
   Hidden when the patient has no records; each row opens the per-tooth modal. */
function renderImplantCard() {
  var card = document.getElementById('implantsCard');
  var list = document.getElementById('implantsCardList');
  if (!card || !list) return;
  var rows = implantLogCache || [];
  if (typeof imfRefresh === 'function') imfRefresh();   /* ج2: ملفُّ الزرع يقرأ سجلَّ الزرعة (حُفظ سجلٌّ · حُذف) */
  if (!rows.length) { card.style.display = 'none'; list.innerHTML = ''; return; }
  var cnt = document.getElementById('implantsCardCount');
  if (cnt) cnt.textContent = '(' + rows.length + ')';
  var html = '';
  rows.forEach(function(r){
    var dates = [];
    if (r.placed_at) dates.push('زرع: ' + escapeHtml(fmtD(r.placed_at)));
    if (r.loaded_at) dates.push('تحميل: ' + escapeHtml(fmtD(r.loaded_at)));
    html += '<div onclick="openImplantLog(\'' + escapeHtml(String(r.tooth_num)) + '\')" '
          + 'style="border:1px solid var(--border);border-radius:8px;padding:8px 10px;margin-bottom:8px;background:var(--bg2);cursor:pointer;" '
          + 'title="فتح سجل الزرعة للسن ' + escapeHtml(String(r.tooth_num)) + '">'
          + '<div style="font-size:13px;font-weight:700;color:var(--text);">'
          + '<span class="tone tone-purple" style="display:inline-block;border-width:1px;border-style:solid;font-size:11px;font-weight:800;padding:0 7px;border-radius:5px;margin-left:6px;">السن ' + escapeHtml(String(r.tooth_num)) + '</span>'
          + (_implantSpecLine(r) || '—')
          + '</div>'
          + (dates.length ? '<div style="font-size:12px;color:var(--text2);margin-top:3px;">' + dates.join(' · ') + '</div>' : '')
          + _implantSurgLine(r)
          + (r.notes ? '<div style="font-size:12px;color:var(--text2);margin-top:3px;">' + escapeHtml(r.notes) + '</div>' : '')
          + _implantRemovedLine(r)
          + '</div>';
  });
  list.innerHTML = html;
  card.style.display = 'block';
}

/* آخر جلسة زراعة مكتملة لسنٍّ محدد → YYYY-MM-DD أو null (توثيق فقط، صفر كتابة) */
function _implantAutoPlacedDate(tooth) {
  if (typeof sessions === 'undefined' || !sessions || !sessions.length) return null;
  var best = null;
  sessions.forEach(function(s){
    if (String(s.tooth_num) !== String(tooth)) return;
    if ((s.status || 'completed') !== 'completed') return;
    var isImp = (typeof isImplantKey === 'function' && isImplantKey(s.treatment_key))
             || String(s.type || '').indexOf('زراعة') !== -1;
    if (!isImp || !s.date) return;
    if (!best || String(s.date) > best) best = String(s.date);
  });
  return best;
}

async function openImplantLog(toothArg) {
  if (window.SyDentSub && window.SyDentSub.blockReadOnly()) return;   /* M141-ب: سجلُّ الزرعة نموذجُ كتابة */
  // toothArg: optional — passed by the patient-wide implants card rows.
  // Without it (tooth-modal banner path) we read the modal's currentTooth.
  var _t = (toothArg !== undefined && toothArg !== null && toothArg !== '') ? toothArg : currentTooth;
  if (_t === null || _t === undefined) return;
  implantLogTooth = String(_t);
  document.getElementById('implantModalTitle').textContent = '🦴 سجل الزرعة — السن ' + implantLogTooth;
  // fresh form (ج4-أ: وبياناتُ الجراحة، ووضعُ «إضافة» لا «تعديل»)
  implantLogClearForm();
  implantLogFormMode(null);
  implantLotStockLoad();   /* ج4-ج: بلا انتظار — المنتقي يظهر حين تصل الدفعات */
  /* تعبئة تلقائية لتاريخ الزرع من آخر جلسة زراعة مكتملة لنفس السن —
     اقتراح قابل للتعديل فقط؛ الحفظ لا يتغيّر. المطابقة عبر isImplantKey
     + fallback على النص (الجلسات القديمة treatment_key = null). */
  var _autoPlaced = _implantAutoPlacedDate(implantLogTooth);
  if (_autoPlaced) { var _ilp = document.getElementById('ilPlaced'); if (_ilp) _ilp.value = _autoPlaced; }
  closeModal('toothModal');   // same modal-transition pattern as the lab flow
  try {
    await _fetchImplantLog();
  } catch (e) {
    if (_isImplantLogTableMissing(e)) { showToast('⚠️ يلزم Migration 91 لتفعيل سجل الزرعة'); return; }
    console.error('openImplantLog:', e);
    showToast('⚠️ تعذّر تحميل سجل الزرعة');
    return;
  }
  renderImplantLog();
  // قوالب الزرعات: تحميل كسول + تعبئة البيكر + تصفير خانة الحفظ-كقالب (نظير postop)
  if (!IMPLANT_TEMPLATES.length) { try { await loadImplantTemplates(); } catch (e) {} }
  var _isaOpen = document.getElementById('implantSaveAsTemplate'); if (_isaOpen) _isaOpen.checked = false;
  var _itngOpen = document.getElementById('implantTemplateNameGroup'); if (_itngOpen) _itngOpen.style.display = 'none';
  implantPopulateTemplatePicker();
  openModal('implantModal');
}

var saveImplantLog = ppGuarded('saveImplantLog', _saveImplantLog_inner, 'جارٍ الحفظ…');   /* v284: قفل + انشغال */
async function _saveImplantLog_inner() {
  // Phase 4.1 pattern: defense-in-depth — block if locked doctor is inactive
  if (window.SyDentLock && window.SyDentLock.isDoctorAccountInactive && window.SyDentLock.isDoctorAccountInactive()) {
    showToast('🔒 حسابك غير نشط — لا يمكن تسجيل سجلات جديدة');
    return;
  }
  if (!implantLogTooth) return;
  var brand   = document.getElementById('ilBrand').value.trim();
  var refNo   = document.getElementById('ilRef').value.trim();
  var lotNo   = document.getElementById('ilLot').value.trim();
  var diaRaw  = parseFloat(document.getElementById('ilDiameter').value);
  var lenRaw  = parseFloat(document.getElementById('ilLength').value);
  var placed  = document.getElementById('ilPlaced').value;
  var loaded  = document.getElementById('ilLoaded').value;
  var notes   = document.getElementById('ilNotes').value.trim();
  var det = implantLogReadDetails();   /* ج4-أ (M285) */
  if (!det.ok) { showToast(det.msg); return; }
  if (!brand && !refNo && !lotNo && !placed && !loaded && !notes && !(diaRaw > 0) && !(lenRaw > 0) && !implantLogHasDetails(det.vals)) {
    showToast('أدخل تفصيلاً واحداً على الأقل'); return;
  }
  try {
    var row = {
      brand: brand || null,
      ref_no: refNo || null,
      lot_no: lotNo || null,
      diameter: (diaRaw > 0) ? diaRaw : null,
      length: (lenRaw > 0) ? lenRaw : null,
      placed_at: placed || null,
      loaded_at: loaded || null,
      notes: notes || null
    };
    var editId = implantLogEditId, noCols = false;
    /* التعديلُ يحدّث الصفَّ نفسَه مقيَّداً بالمالك والمريض؛ الإضافةُ صفٌّ جديد. قبل M285: يُعاد الحفظ بلا بيانات الجراحة (نمط #250) ويُقال. */
    var send = function (withDet) {
      var body = Object.assign({}, row);
      if (withDet) IMPLANT_DETAIL_COLS.forEach(function (c) { body[c] = det.vals[c]; });
      if (editId) return window.sb.from('implant_log').update(body).eq('id', editId).eq('owner_id', currentUser.id).eq('patient_id', patientId).select().single();
      return window.sb.from('implant_log').insert(Object.assign({ owner_id: currentUser.id, patient_id: patientId, tooth_num: implantLogTooth }, body)).select().single();
    };
    var ins = await send(true);
    if (ins.error && _implantDetailColMissing(ins.error)) { noCols = true; ins = await send(false); }
    if (ins.error) throw ins.error;
    implantLogCache = null;   // invalidate → next open refetches (covers other-device edits too)
    await _fetchImplantLog();
    if (editId) {
      try { if (typeof logAudit === 'function') await logAudit('implant_log.update', { entityType: 'implant_log', entityId: editId, patientId: patientId, patientName: (patient && patient.name) || null, description: 'السن ' + toothRef(implantLogTooth) + (brand ? ' — ' + brand : '') }); } catch (e) {}
      implantLogClearForm(); implantLogFormMode(null);
      renderImplantLog(); renderImplantCard();
      showToast(noCols ? '⚠️ حُفظ التعديل بلا بيانات الجراحة — حدّث الصفحة وأعد المحاولة' : '✅ حُفظ التعديل');
      return;
    }
    try { if (typeof logAudit === 'function') await logAudit('implant_log.create', { entityType: 'implant_log', entityId: ins.data && ins.data.id, patientId: patientId, patientName: (patient && patient.name) || null, description: 'السن ' + implantLogTooth + (brand ? ' — ' + brand : '') }); } catch(e){}
    // قوالب الزرعات: خانة «احفظ كقالب» مفعّلة → أنشئ قالباً من نفس المواصفة.
    // try/catch منفصل + toast موحّد: فشل القالب لا يمسّ نجاح حفظ السجل الأساسي (السجل محفوظ فعلاً).
    var _isaSave = document.getElementById('implantSaveAsTemplate');
    var _tplMsg = '';
    if (_isaSave && _isaSave.checked) {
      var _tplName = (document.getElementById('implantTemplateName').value || '').trim();
      if (!_tplName) {
        _tplMsg = '⚠️ حُفظ السجل — اكتب اسم القالب لحفظه';
      } else {
        try {
          var _tplIns = await window.sb.from('implant_templates').insert({
            owner_id: currentUser.id, name: _tplName,
            brand: brand || null, ref_no: refNo || null,
            diameter: (diaRaw > 0) ? diaRaw : null, length: (lenRaw > 0) ? lenRaw : null,
            notes: notes || null
          });
          if (_tplIns.error) throw _tplIns.error;
          if (window.SyAudit) window.SyAudit.logTemplate('template.create', 'قالب زرعة', _tplName, null);
          await loadImplantTemplates();
          implantPopulateTemplatePicker();
          _tplMsg = '✅ حُفظ السجل والقالب';
        } catch (te) {
          if (_isImplantTplTableMissing(te)) _tplMsg = '⚠️ حُفظ السجل — لكن يلزم Migration 99 لحفظ القالب';
          else { console.error('save implant template:', te); _tplMsg = '⚠️ حُفظ السجل — تعذّر حفظ القالب'; }
        }
      }
    }
    implantLogClearForm();
    if (_isaSave) _isaSave.checked = false;
    var _itngSave = document.getElementById('implantTemplateNameGroup'); if (_itngSave) _itngSave.style.display = 'none';
    var _itpSave = document.getElementById('implantTemplatePick'); if (_itpSave) _itpSave.value = '';
    renderImplantLog();
    renderImplantCard();
    showToast(noCols ? '⚠️ حُفظ السجل بلا بيانات الجراحة — حدّث الصفحة وأعد المحاولة' : (_tplMsg || '✅ حُفظ سجل الزرعة'));
  } catch (e) {
    if (_isImplantLogTableMissing(e)) { showToast('⚠️ يلزم Migration 91 لتفعيل سجل الزرعة'); return; }
    console.error('saveImplantLog:', e);
    showToast('⚠️ تعذّر حفظ السجل');
  }
}

var deleteImplantLog = ppGuarded('deleteImplantLog', _deleteImplantLog_inner, 'جارٍ الحذف…');   /* v284: قفل + انشغال */
async function _deleteImplantLog_inner(id) {
  if (!await SyDialog.confirm({ message: 'حذف هذا السجل نهائياً؟', danger: true })) return;
  try {
    // Resolve tooth/brand from cache BEFORE delete for a meaningful audit description.
    var _delRow = (implantLogCache || []).filter(function(r){ return r.id === id; })[0] || null;
    var _delDesc = _delRow ? ('السن ' + toothRef(_delRow.tooth_num) + (_delRow.brand ? ' — ' + _delRow.brand : '')) : null;
    var del = await window.sb.from('implant_log').delete().eq('id', id).eq('owner_id', currentUser.id);
    if (del.error) throw del.error;
    try { if (typeof logAudit === 'function') await logAudit('implant_log.delete', { entityType: 'implant_log', entityId: id, patientId: patientId, patientName: (patient && patient.name) || null, description: _delDesc }); } catch(e){}
    implantLogCache = null;
    await _fetchImplantLog();
    if (implantLogEditId === id) { implantLogClearForm(); implantLogFormMode(null); }   /* ج4-أ: السجلُّ المحذوف كان قيد التعديل */
    renderImplantLog();
    renderImplantCard();
    showToast('تم الحذف');
  } catch (e) { console.error('deleteImplantLog:', e); showToast('⚠️ تعذّر الحذف'); }
}


/* ═══════════════ عدد الوحدات (M150 · v425) ═══════════════
   «أشعة ×4» و«جلسة تبييض ×3» كانت تُدمج بالسعر فيضيع العدد. الآن حقلٌ اختياري
   بمودال العلاج يضرب سعر الوحدة لحظة الإدخال، ويُخزَّن العددُ **عرضياً** بينما يبقى
   `cost` **الإجمالي** كما كان — فلا يدخل units أيَّ حساب (قاعدة المالك #5).
   يظهر للعلاجات القابلة للتعدّد فقط: لا لسنٍّ بعينه (تاج/حشوة = وحدة واحدة بحكم
   السن) ولا للجسر (وحداته مشتقّة من tooth_num) ولا للتقويم (مدّته بالأشهر). */
/* v428 (M151): المفتاح صريحٌ بتعريف العلاج (`accepts_units`) لا مستنتَجٌ من التصنيف —
   نمطُ Open Dental («Unit Quantity» على مستوى الإجراء) وDenticon/Dentrix Ascend (سلوكُ
   الإدخال يُضبط للإجراء نفسه). الربطُ بالتصنيف (v425–v427) كان يحمّل التصنيفَ — وهو
   للتقارير والألوان — مسؤوليةَ سلوكِ الإدخال، ويحجب الحقلَ عن علاجاتٍ تحتاجه فعلاً
   (تقليحٌ بأربعة أرباع · معالجةٌ لبية متعددة الجذور). التصنيفاتُ الأربعة السابقة
   شُغّلت لها الراية بالهجرة فلا يتغيّر شيءٌ بالعيادات القائمة.
   احتياطٌ للعيادات قبل M151 (الرايةُ غائبةٌ من كل الصفوف ⇒ الحقل يختفي كلياً): يُرجَع
   إلى التصنيفات الأربعة حتى تُطبَّق الهجرة. */
var TU_CATS = { diagnostic: 1, preventive: 1, cosmetic: 1, other: 1 };
function tuHasFlagColumn() {
  var list = (typeof TREATMENTS !== 'undefined' && TREATMENTS) ? TREATMENTS : [];
  for (var i = 0; i < list.length; i++) {
    if (list[i] && Object.prototype.hasOwnProperty.call(list[i], 'accepts_units')) return true;
  }
  return false;
}
function tuAccepts(tr) {
  if (!tr) return false;
  if (isExtractionKey(tr.id) || isImplantKey(tr.id)) return false;
  if (tuHasFlagColumn()) return tr.accepts_units === true;
  return Object.prototype.hasOwnProperty.call(TU_CATS, String(tr.category || 'other'));
}
var _tuBase = 0, _tuOn = false;
function toothUnitsSetup(tr, basePrice) {
  var g = document.getElementById('toothUnitsGroup'), inp = document.getElementById('toothUnits');
  _tuBase = Number(basePrice || 0);
  _tuOn = tuAccepts(tr);
  if (inp) inp.value = '1';
  if (g) g.style.display = _tuOn ? '' : 'none';
  toothUnitsHint();
  if (typeof batchCostSync === 'function') batchCostSync();
}
/* سعرُ الوحدة تغيّر (تبديلُ الطبيب) — يُعاد الضرب بالعدد القائم بلا لمس العدد. */
function toothUnitsRebase(basePrice) {
  _tuBase = Number(basePrice || 0);
  if (_tuOn) toothUnitsChanged(); else toothUnitsHint();
  if (typeof batchCostSync === 'function') batchCostSync();
}
function toothUnitsValue() {
  if (!_tuOn) return 1;
  var inp = document.getElementById('toothUnits');
  var n = inp ? parseInt(inp.value, 10) : 1;
  return (n >= 1 && n <= 99) ? n : 1;
}
function toothUnitsChanged() {
  if (!_tuOn) return;
  var n = toothUnitsValue(), costEl = document.getElementById('toothCost');
  if (costEl && _tuBase > 0) costEl.value = String(_tuBase * n);
  toothUnitsHint();
}
function toothUnitsHint() {
  var h = document.getElementById('toothUnitsHint');
  if (!h) return;
  var n = toothUnitsValue();
  if (!_tuOn || n <= 1 || !(_tuBase > 0)) { h.style.display = 'none'; h.textContent = ''; return; }
  h.style.display = '';
  h.textContent = n + ' × ' + fmt(_tuBase) + ' = ' + fmt(_tuBase * n) + ' ' + (typeof curLblOf === 'function' ? curLblOf(window.SyDentCurPick.read('toothCost')) : '');
}
/* العدد المعروض لبندٍ ما: المخزَّن، أو وحدات الجسر المشتقّة من أسنانه. */
function sessUnitsOf(s) {
  if (!s) return 1;
  var u = parseInt(s.units, 10);
  if (u >= 2 && u <= 99) return u;
  var t = String(s.tooth_num || '');
  if (t.indexOf(',') > -1) {
    var n = t.split(',').filter(function (x) { return String(x).trim(); }).length;
    if (n >= 2) return n;
  }
  return 1;
}

/* ═══ التشخيص ← العلاج (27/11/2026 · طلبُ المالك بعد مراجعة Open Dental · Dentrix Ascend · CareStack · DentalTap · AAE) ═══
   مكتبةُ COND_DEFS انقسمت: «تشخيص» (سببُ علاج: تسوس · كسر · لبّ · حول ذروي…) و«حالة سريرية» (توثيق: قلح · انحسار…).
   هذه الوحدة طبقةُ عرضٍ وتوجيه فوق مودال السن — التخزينُ كما هو (teeth_status + dx_key من M179)، صفرُ جدولٍ وصفرُ أثرٍ مالي:
   (١) بطاقةُ «ملخّص السن»: تشخيص · علاج · كلفة · (٢) بعد اختيار تشخيص: علاجاتٌ مقترحة من كتالوج العيادة، و«حفظ ومتابعة العلاج»
   (٣) ربطُ التشخيص بالعلاج من الاتجاهين، ولو اختلف السطح (لبّي للسن كاملاً + حول ذروي على الجذر ← معالجة لبية واحدة)
   (٤) الصفُّ المضموم يُحذف ويُحمل بـdx_key (نموذج v605): يُرسم تحت المخطّط، «عولج» عند الإنجاز، ويعود إن أُزيل العلاج.
   تُغلّف دوالَّ المودال من الخارج (سابقةُ pp-followup.js مع saveToothTreatment). */
(function () {
  /* العلاجاتُ المقترحة لكل تشخيص: مفاتيحُ الكتالوج الافتراضي أولاً؛ وعيادةٌ غيّرت كتالوجها تسقط إلى قاعدة التصنيف/المنطقة (DX_RULE) */
  var DX_TX = {
    'cond-caries':         ['custom_1781292854422', 'treated', 'custom_1784821896689', 'crown'],
    'cond-fracture':       ['custom_1781292854422', 'custom_1784821896689', 'crown', 'extracted'],
    'cond-sensitivity':    ['custom_1781292854422'],
    'cond-pulpitis-rev':   ['custom_1781292854422', 'treated'],
    'cond-pulpitis-irrev': ['root-canal', 'custom_1784310641369', 'custom_1797065783502', 'extracted'],
    'cond-pulp-necrosis':  ['root-canal', 'custom_1784310641369', 'custom_1797065783502', 'extracted'],
    'cond-apical':         ['root-canal', 'custom_1784310641369', 'custom_1797065783502', 'custom_1783204794478', 'extracted'],
    'cond-abscess':        ['root-canal', 'custom_1784310641369', 'custom_1797065783502', 'custom_1783204794478', 'extracted'],
    'cond-retained':       ['extracted'],
    'cond-impacted':       ['extracted']
  };
  var DX_RULE = {
    'cond-caries': 'fill', 'cond-fracture': 'fill', 'cond-sensitivity': 'fill', 'cond-pulpitis-rev': 'fill',
    'cond-pulpitis-irrev': 'endo', 'cond-pulp-necrosis': 'endo', 'cond-apical': 'endo', 'cond-abscess': 'endo',
    'cond-retained': 'ext', 'cond-impacted': 'ext',
    /* M314: المفترق — علاجاتُ العيادة اللثوية التي تُسجَّل على السن (التقليحُ الجماعي يبقى من «علاج آخر»)، والقلعُ مع الدرجة III وحدها */
    'cond-furcation-1': 'perio', 'cond-furcation-2': 'perio', 'cond-furcation-3': 'perio-ext'
  };
  function ruleList(kind) {
    var all = (typeof TREATMENTS !== 'undefined' && Array.isArray(TREATMENTS)) ? TREATMENTS : [];
    return all.filter(function (t) {
      var tp = t.target_part || 'crown', c = t.category || 'other';
      if (kind === 'fill') return tp === 'crown' && c === 'restorative';
      if (kind === 'endo') return (tp === 'root' && c === 'endodontics' && !/وتد|post/i.test(t.name || '')) || tp === 'extraction';
      if (kind === 'perio' || kind === 'perio-ext') return (c === 'periodontics' && tp !== 'quadrant' && tp !== 'arch' && tp !== 'mouth') || (kind === 'perio-ext' && tp === 'extraction');   /* M314 */
      return tp === 'extraction';
    }).slice(0, 4);
  }
  function esc(s) { return escapeHtml(String(s == null ? '' : s)); }
  function isDx(key) { var d = getCondition(key); return !!(d && d.cond_kind === 'dx'); }
  function curTxt(cost, cur) { return fmt(cost) + ' ' + (cur === 'USD' ? '$' : 'ل.س'); }
  function siteTxt(n, sf, key) { return conditionSiteLabel(n, sf, true, key); }
  function toothArg(n) { return /^\d+$/.test(String(n)) ? Number(n) : n; }
  function modalOpen() { var m = document.getElementById('toothModal'); return !!(m && (m.classList.contains('open') || m.classList.contains('show'))); }
  function isCrownSf(sf) { return /^[MODBLIV]+$/.test(String(sf || '')); }

  /* «COND» لا يتسرّب للطبيب حين يُحمل تشخيصُ السن كاملاً على علاجٍ بسطحٍ آخر */
  var _slf = surfLabelFor;
  surfLabelFor = function (key, num) { return key === COND_SURFACE ? 'السن كاملاً' : _slf(key, num); };

  /* ── بطاقةُ ملخّص السن: تشخيص · علاج · كلفة ── */
  function cardData(n) {
    var tn = String(n), sm = teethMap[tn] || {}, st = sm.__status || {}, tx = [], used = {};
    Object.keys(sm).forEach(function (sf) {
      if (sf.charAt(0) === '_' || !sm[sf] || isConditionKey(sm[sf])) return;
      var k = sm[sf], status = st[sf] || 'completed', pairs = dxOf(n, sf).filter(function (p) { return !p.pending; });
      if (!(status === 'planned' || status === 'referred' || pairs.length)) return;
      pairs.forEach(function (p) { used[p.sf + ':' + p.key] = 1; });
      var all = (sessions || []).filter(function (s) { return String(s.tooth_num) === tn && s.surface === sf && s.treatment_key === k; });
      var ss = all.filter(function (s) { return (s.status || 'completed') === status; })[0] || all[0];
      var t = getTreatment(k);
      tx.push({ name: t ? t.name : k, status: status, sf: sf, pairs: pairs, cost: ss ? ss.cost : null, cur: ss ? ss.currency : null });
    });
    var open = [], finds = [];
    conditionRowsOf(n).forEach(function (r) {
      if (r.def.cond_kind === 'dx') { if (!used[r.surface + ':' + r.key]) open.push(r); }
      else finds.push(r);
    });
    return { tx: tx, open: open, finds: finds };
  }
  function dxLine(n, pairs) { return dxNames(n, null, pairs); }
  /* صفوفُ الجذور لتشخيصٍ واحد تُعرض وتُربط مجموعةً واحدة («خراج — كل الجذور») — أسطحُ التاج تبقى كلٌّ بصفّه (علاجٌ لكل سطح) */
  function grp(list) {
    var o = [], by = {};
    (list || []).forEach(function (p) { var sf = p.sf || p.surface, k = p.key + (/^R[123]$/.test(sf) ? ':R' : ':' + sf), g = by[k];
      if (!g) { g = by[k] = { key: p.key, sfs: [] }; o.push(g); } if (g.sfs.indexOf(sf) < 0) g.sfs.push(sf); });
    return o;
  }
  function grpTxt(n, g) { var d = getCondition(g.key); return (d ? d.name : g.key) + ' — ' + dxSitesLabel(n, g.sfs, g.key); }
  function renderCard(n) {
    var old = document.getElementById('toothDxCard'); if (old) old.remove();
    var host = document.getElementById('toothStep1'); if (!host || !n || !modalOpen() || window.__historyMode) return;
    var d = cardData(n); if (!d.tx.length && !d.open.length && !d.finds.length) return;
    var h = '<div class="dx-card-head"><span>🦷 ملخّص السن ' + esc(toothRef(n)) + '</span><small>تشخيص · علاج · كلفة</small></div>';
    d.tx.forEach(function (x) {
      var done = !(x.status === 'planned' || x.status === 'referred');
      h += '<div class="dx-card-item">'
        + '<div class="dx-row"><span class="dx-k">التشخيص</span><span class="dx-v ' + (x.pairs.length ? 'dx-v-dx' : 'dx-v-none') + '">' + (x.pairs.length ? esc(dxLine(n, x.pairs)) + (done ? ' <span class="dx-st dx-st-completed">عولج</span>' : '') : 'بلا تشخيص مسجَّل') + '</span></div>'
        + '<div class="dx-row"><span class="dx-k">العلاج</span><span class="dx-v">' + esc(x.name) + ' <span class="dx-st dx-st-' + (x.status === 'planned' ? 'planned' : (x.status === 'completed' ? 'completed' : 'x')) + '">' + esc(STATUS_LABELS[x.status] || x.status) + '</span></span></div>'
        + '<div class="dx-row"><span class="dx-k">الكلفة</span><span class="dx-v dx-v-cost">' + (x.cost != null ? esc(curTxt(x.cost, x.cur)) : '—') + '</span></div>'
        + '</div>';
    });
    grp(d.open).forEach(function (g) {
      h += '<div class="dx-card-item">'
        + '<div class="dx-row"><span class="dx-k">التشخيص</span><span class="dx-v dx-v-dx">' + esc(grpTxt(n, g)) + '</span></div>'
        + '<div class="dx-row"><span class="dx-k">العلاج</span><span class="dx-v dx-v-none">لم يُحدَّد بعد</span></div>'
        + '<button type="button" class="dx-go" data-sub-write onclick="dxChooseTx(\'' + esc(n) + '\',\'' + g.sfs[0] + '\',\'' + g.key + '\')">＋ اختر علاج هذا التشخيص</button>'
        + '</div>';
    });
    if (d.finds.length) h += '<div class="dx-card-foot">🩺 <b>حالة سريرية:</b> ' + d.finds.map(function (r) { return esc(r.def.name) + ' — ' + esc(siteTxt(n, r.surface, r.key)); }).join(' · ') + '</div>';
    var el = document.createElement('div'); el.id = 'toothDxCard'; el.className = 'dx-card'; el.innerHTML = h;
    host.insertBefore(el, host.firstChild);
    var mb = host.closest ? host.closest('.modal-body') : null; if (mb) mb.scrollTop = 0;
  }
  var _open = openToothModal;
  openToothModal = async function (n, surface) {
    try { var _dr = document.getElementById('txDxRow'); if (_dr) _dr.innerHTML = ''; } catch (e) {}
    var r = await _open.apply(this, arguments);
    try {
      if (!window.__dxKeep) window.__dxFlow = null;
      window.__dxNext = null; window.__dxExisting = null; window.__dxClick = surface;
      listHint();
      clearDeco(); renderCard(n);
    } catch (e) { console.warn('dx open', e); }
    return r;
  };
  /* إغلاقُ النافذة يُنهي أيَّ ربطٍ جارٍ — لا يتسرّب لختم فحصٍ أو تحديدٍ متعدد لاحق */
  function hookClose() {
    if (typeof closeModal !== 'function' || closeModal.__dx) return;
    var _cm = closeModal;
    closeModal = function (id) { if (id === 'toothModal' && !window.__dxKeep) { window.__dxFlow = null; window.__dxNext = null; window.__dxExisting = null; } return _cm.apply(this, arguments); };
    closeModal.__dx = true;
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', hookClose); else hookClose();

  /* ── الخطوة الثانية ── */
  function footBtn(txt) { var b = document.querySelector('#toothFoot .btn-save-m'); if (b) b.textContent = txt; }
  function clearDeco() { ['dxSuggestBox', 'dxSiteBox', 'dxBanner', 'condNote'].forEach(function (id) { var e = document.getElementById(id); if (e && e.remove) e.remove(); }); var s = document.getElementById('toothStep2'); if (s && s.removeAttribute) s.removeAttribute('data-dx-ui'); }
  function suggestions(key, n, sf) {
    var list = (DX_TX[key] || []).map(getTreatment).filter(function (t) { return t && !t.is_condition; });
    if (!list.length && DX_RULE[key]) list = ruleList(DX_RULE[key]);
    list = endoByTooth(list, n);
    return list.filter(function (t) {
      if (!t || t.is_condition || t.is_active === false) return false;
      try { return batchAllowed(n, t, isCrownSf(sf) ? sf : undefined).ok; } catch (e) { return true; }
    });
  }
  /* M262 (12/12/2026): الكتالوجُ الافتراضي صار ثلاثَ معالجاتٍ لبية بنوع السن (امامية · ضواحك · ارحاء) ⇒ ما يطابق السنَّ أولاً،
     والباقي بعده كما هو (عيادةٌ تسمّي علاجها بغير ذلك لا تخسر شيئاً). الأمامية 1–3 · الضواحك 4–5 · الأرحاء 6–8؛ واللبنية 4–5 أرحاء. */
  var ENDO_BY_TYPE = { ant: 'root-canal', pre: 'custom_1784310641369', mol: 'custom_1797065783502' };
  function toothType(n) {
    var m = String(n == null ? '' : n).match(/^([1-8])([1-8])$/);
    if (!m) return '';
    var q = Number(m[1]), d = Number(m[2]);
    if (d <= 3) return 'ant';
    if (q >= 5) return 'mol';
    return d <= 5 ? 'pre' : 'mol';
  }
  function endoByTooth(list, n) {
    var want = ENDO_BY_TYPE[toothType(n)];
    if (!want) return list;
    var i = -1;
    for (var k = 0; k < list.length; k++) if (list[k] && list[k].id === want) { i = k; break; }
    if (i <= 0) return list;
    return [list[i]].concat(list.slice(0, i), list.slice(i + 1));
  }
  function isSuggested(dxKey, txKey) {
    if ((DX_TX[dxKey] || []).indexOf(txKey) !== -1) return true;
    return suggestions(dxKey, currentTooth, null).some(function (t) { return t.id === txKey; });
  }
  function flowPairs() { var f = window.__dxFlow; return (f && f.tooth === String(currentTooth)) ? f.pairs : []; }
  function samePairs() {
    var sm = teethMap[String(currentTooth)] || {}, out = dxOf(currentTooth, currentSurface).filter(function (p) { return !p.pending; });
    (String(currentSurface || '').match(/R[123]|[MODBLIV]/g) || []).concat([currentSurface]).forEach(function (c) {
      if (sm[c] && isDx(sm[c]) && ((sm.__status || {})[c] || 'completed') === 'condition') out.push({ sf: c, key: sm[c] });
    });
    var seen = {}; return out.filter(function (p) { var k = p.sf + ':' + p.key; if (seen[k]) return false; seen[k] = 1; return true; });
  }
  function otherOpenDx() {
    var same = {}, link = {};
    samePairs().forEach(function (p) { same[p.sf + ':' + p.key] = 1; });
    flowPairs().forEach(function (p) { link[p.sf + ':' + p.key] = 1; });
    return conditionRowsOf(currentTooth).filter(function (r) { var k = r.surface + ':' + r.key; return r.def.cond_kind === 'dx' && !same[k] && !link[k]; });
  }
  function renderBanner() {
    var old = document.getElementById('dxBanner'); if (old) old.remove();
    var title = document.getElementById('toothStep2Title'); if (!title) return;
    var same = samePairs(), sameK = {}; same.forEach(function (p) { sameK[p.sf + ':' + p.key] = 1; });
    var linked = flowPairs().filter(function (p) { return !sameK[p.sf + ':' + p.key]; }), cands = otherOpenDx();
    if (!same.length && !linked.length && !cands.length) return;
    var h = '';
    if (same.length || linked.length) {
      h += '<div class="dx-b-line">🔬 التشخيص: ';
      h += grp(same).map(function (g) { return '<span class="dx-b-chip">' + esc(grpTxt(currentTooth, g)) + '</span>'; }).join('');
      h += grp(linked).map(function (g) { return '<button type="button" class="dx-b-chip dx-b-x" title="إلغاء الربط" onclick="dxUnlink(\'' + g.sfs.join(',') + '\',\'' + g.key + '\')"><span>' + esc(grpTxt(currentTooth, g)) + '</span> ✕</button>'; }).join('');
      h += '</div>';
    }
    if (cands.length) {
      h += '<div class="dx-b-line dx-b-ask">' + ((same.length || linked.length) ? 'تشخيصٌ آخر على السن:' : '🔬 هل هذا علاجٌ لتشخيصٍ مسجَّل؟') + ' '
        + grp(cands).map(function (g) { return '<button type="button" class="dx-b-chip dx-b-add" onclick="dxLink(\'' + g.sfs.join(',') + '\',\'' + g.key + '\')">＋ <span>' + esc(grpTxt(currentTooth, g)) + '</span></button>'; }).join('') + '</div>';
    }
    var b = document.createElement('div'); b.id = 'dxBanner'; b.className = 'dx-banner'; b.innerHTML = h;
    title.parentNode.insertBefore(b, title.nextSibling);
  }
  window.dxLink = function (sf, key) {
    var f = window.__dxFlow;
    if (!f || f.tooth !== String(currentTooth)) f = window.__dxFlow = { tooth: String(currentTooth), pairs: [], src: 'manual' };
    String(sf).split(',').forEach(function (x) { if (x && !f.pairs.some(function (p) { return p.sf === x && p.key === key; })) f.pairs.push({ sf: x, key: key }); }); renderBanner();
  };
  window.dxUnlink = function (sf, key) {
    var f = window.__dxFlow; if (!f) return;
    var _un = String(sf).split(','); f.pairs = f.pairs.filter(function (p) { return !(_un.indexOf(p.sf) !== -1 && p.key === key); });
    if (!f.pairs.length) window.__dxFlow = null;
    renderBanner();
  };
  function decorate(status) {
    clearDeco();
    var step = document.getElementById('toothStep2'), title = document.getElementById('toothStep2Title');
    if (!step || !title || step.style.display === 'none') return;
    if (isDx(status)) {
      step.setAttribute('data-dx-ui', '1');
      title.textContent = title.textContent.replace('🦷', '🔬').replace('حالة سريرية — السن كاملاً', 'تشخيص — السن كاملاً');
      dxTitle();
      var ex = window.__dxExisting, list = suggestions(status, currentTooth, currentSurface), box = document.createElement('div');
      box.id = 'dxSuggestBox'; box.className = 'dx-suggest';
      /* 28/11 (طلب المالك): الطبيبُ غيرُ مقيَّدٍ بالمقترحات — «علاج آخر من القائمة» يفتح قائمةَ العلاجات كاملةً والتشخيصُ مربوطٌ سلفاً */
      box.innerHTML = '<div class="dx-suggest-lbl">💡 العلاج المناسب لهذا التشخيص <small>(اختياري)</small></div>'
        + '<div class="dx-suggest-row">' + list.map(function (t) {
          var pr = getPriceForDoctor(t, pendingProviderId);
          return '<button type="button" class="dx-sg" data-tx="' + esc(t.id) + '" onclick="dxPickNext(\'' + esc(t.id) + '\')"><span class="sw" style="background:' + t.fill + ';"></span><span>' + esc(t.name) + '</span>'
            + (Number(pr) > 0 ? '<span class="pr">' + esc(curTxt(pr, t.currency)) + '</span>' : '') + '</button>';
        }).join('')
        + '<button type="button" class="dx-sg dx-sg-other" data-tx="__other" onclick="dxPickNext(\'__other\')">＋ علاج آخر من القائمة</button></div>'
        + (list.length
          ? '<div class="dx-suggest-hint">اختر علاجاً لتنتقل إلى تخطيطه مباشرةً مربوطاً بهذا التشخيص' + (ex ? '.' : ' — أو احفظ التشخيص وحده وحدّد علاجه لاحقاً.') + '</div>'
          : '<div class="dx-suggest-hint">لا علاجَ مقترحاً متاحاً على هذا السن — اختر «علاج آخر من القائمة» لتحديد علاجه' + (ex ? '.' : '، أو احفظ التشخيص وحده.') + '</div>');
      title.parentNode.insertBefore(box, title.nextSibling);
      window.__dxNext = null; footBtn(ex ? 'إغلاق' : 'حفظ التشخيص');
      try { if (!ex) apicalSitePicker(status); } catch (e) { console.warn('dx site', e); }
      return;
    }
    if (isConditionKey(status)) {
      var cn = document.createElement('div'); cn.id = 'condNote'; cn.className = 'cond-note';
      cn.innerHTML = '🩺 <b>حالة سريرية</b> — توثيقٌ على المخطط فقط: بلا علاجٍ ولا كلفة ولا سطرٍ بالحساب.';
      title.parentNode.insertBefore(cn, title.nextSibling);
      return;
    }
    /* علاجٌ اختير من القائمة مباشرةً وهو من مقترحات تشخيصٍ مفتوح على السن ⇒ يُربط تلقائياً (ويُلغى بنقرة) */
    /* تشخيصاتُ السن كاملاً/الجذر المفتوحة التي هذا العلاجُ من مقترحاتها تُربط تلقائياً (لبّي + حول ذروي ← معالجة لبية) */
    var f = window.__dxFlow, mine = f && f.tooth === String(currentTooth);
    if (!mine || !f.autoDone) {
      var auto = otherOpenDx().filter(function (r) { return (r.surface === COND_SURFACE || r.surface === FURC_SURFACE || /^R[123]$/.test(r.surface)) && isSuggested(r.key, status); })
        .map(function (r) { return { sf: r.surface, key: r.key }; });
      if (mine) { f.pairs = f.pairs.concat(auto); f.autoDone = true; }
      else if (auto.length) window.__dxFlow = { tooth: String(currentTooth), pairs: auto, src: 'auto', autoDone: true };
    }
    renderBanner();
  }
  /* عنوانُ الخطوة الثانية لتشخيصٍ جذري: «… (الجذر)» · «… (كل الجذور)» · «… (الجذر الدهليزي)» — لا «السن كاملاً» ولا السطح المنقور */
  function dxTitle() {
    var d = getCondition(pendingToothStatus), t = document.getElementById('toothStep2Title'); if (!t || !d || !condIsRootDx(d) || !currentTooth) return;
    var sfs = d.cond_scope === 'apical' ? ((window.__dxSites && window.__dxSites.length) ? window.__dxSites : [currentSurface]) : [COND_SURFACE];
    t.textContent = '🔬 ' + d.name + ' — السن ' + toothRef(currentTooth) + ' (' + dxSitesLabel(currentTooth, sfs, d.id) + ')';
  }
  /* تشخيصٌ حول ذروي على سنٍّ متعدّد الجذور: الطبيبُ يختار جذراً أو أكثر أو «كل الجذور» (كمنتقي جذور العلاجات) — صفٌّ لكل جذر */
  function sitePaint() {
    var roots = condRootList(currentTooth), sel = window.__dxSites || [];
    document.querySelectorAll('#dxSiteBox .dx-sg').forEach(function (b) { var o = b.getAttribute('data-site');
      b.classList.toggle('selected', o === 'ALL' ? sel.length === roots.length : sel.indexOf(o) !== -1); });
    dxTitle();
  }
  function apicalSitePicker(status) {
    var d = getCondition(status); if (!d || d.cond_scope !== 'apical' || !currentTooth) return;
    var roots = condRootList(currentTooth); if (roots.length < 2) return;
    var sel = (window.__dxSites || []).filter(function (x) { return roots.indexOf(x) !== -1; }); if (!sel.length) sel = roots.slice(); window.__dxSites = sel;
    var box = document.createElement('div'); box.id = 'dxSiteBox'; box.className = 'dx-suggest dx-site';
    box.innerHTML = '<div class="dx-suggest-lbl">📍 جذر التشخيص <small>(جذرٌ أو أكثر)</small></div><div class="dx-suggest-row">'
      + '<button type="button" class="dx-sg" data-site="ALL" onclick="dxPickSite(\'ALL\')">كل الجذور</button>'
      + roots.map(function (o) { return '<button type="button" class="dx-sg" data-site="' + o + '" onclick="dxPickSite(\'' + o + '\')">' + esc(rootLabelFor(o, currentTooth)) + '</button>'; }).join('') + '</div>';
    var title = document.getElementById('toothStep2Title'); title.parentNode.insertBefore(box, title.nextSibling);
    sitePaint();
  }
  window.dxPickSite = function (o) {
    var d = getCondition(pendingToothStatus); if (!d || d.cond_scope !== 'apical') return;
    var roots = condRootList(currentTooth), sel = (window.__dxSites || []).slice();
    if (o === 'ALL') sel = roots.slice();
    else if (roots.indexOf(o) === -1) return;
    else if (sel.length === roots.length) sel = [o];                       /* من «الكل» إلى جذرٍ بعينه */
    else { var i = sel.indexOf(o); if (i === -1) sel.push(o); else if (sel.length > 1) sel.splice(i, 1); }
    sel.sort(); window.__dxSites = sel; currentSurface = sel[0];
    sitePaint();
  };
  var _pick = pickToothTreatment;
  pickToothTreatment = function (status, label) {
    if (!isDx(status)) window.__dxExisting = null;
    var r = _pick.apply(this, arguments); try { decorate(status); } catch (e) { console.warn('dx deco', e); } try {
      var _lf = window.__dxFlow, _s2 = document.getElementById('toothStep2');
      if (_lf && _lf.list && _lf.tooth === String(currentTooth) && !isConditionKey(status) && _s2 && _s2.style.display !== 'none') pickStatus('planned');
    } catch (e) { console.warn('dx list', e); }
    try { var _as = document.getElementById('toothAppt'); if (_as) _as.value = ''; apptRow(); } catch (e) {}
    /* على الهاتف: تركيزُ حقل التكلفة يمرّر النافذة فتختفي لافتةُ التشخيص فوقها ⇒ نعيدها للأعلى حين توجد */
    setTimeout(function () { if (document.getElementById('dxBanner') || document.getElementById('dxSuggestBox')) { var mb = document.querySelector('#toothModal .modal-body'); if (mb) mb.scrollTop = 0; } }, 220);
    return r;
  };
  var _back = backToStep1;
  backToStep1 = function () {
    try {
      clearDeco(); window.__dxNext = null; window.__dxExisting = null;
      if (window.__dxFlow && window.__dxFlow.src !== 'go') window.__dxFlow = null;
      listHint();
    } catch (e) { console.warn('dx back', e); }
    return _back.apply(this, arguments);
  };
  window.dxPickNext = function (id) {
    window.__dxNext = (window.__dxNext === id) ? null : id;
    document.querySelectorAll('#dxSuggestBox .dx-sg').forEach(function (b) { b.classList.toggle('selected', b.getAttribute('data-tx') === window.__dxNext); });
    footBtn(window.__dxNext === '__other' ? (window.__dxExisting ? 'اختيار العلاج من القائمة ←' : 'حفظ التشخيص واختيار العلاج ←')
      : window.__dxNext ? (window.__dxExisting ? 'متابعة إلى العلاج ←' : 'حفظ التشخيص ومتابعة العلاج ←') : (window.__dxExisting ? 'إغلاق' : 'حفظ التشخيص'));
  };
  /* تشخيصٌ مسجَّل بلا علاج ⇒ افتح مقترحاتِه */
  window.dxChooseTx = function (n, sf, key) {
    var d = getCondition(key); if (!d) return;
    if (sf !== COND_SURFACE) currentSurface = sf;
    var ex = { tooth: String(n), sf: sf, key: key };
    pickToothTreatment(key, d.name);
    window.__dxExisting = ex; decorate(key);
  };

  /* سطرٌ أعلى قائمة العلاجات ما دام الربطُ جارياً من «علاج آخر من القائمة»: أيُّ تشخيصٍ يُختار له العلاج */
  function listHint() {
    var old = document.getElementById('dxListHint'); if (old && old.remove) old.remove();
    var f = window.__dxFlow, host = document.getElementById('toothStep1');
    if (!f || !f.list || !f.pairs.length || !host || !host.insertBefore || f.tooth !== String(currentTooth) || !modalOpen()) return;
    var b = document.createElement('div'); b.id = 'dxListHint'; b.className = 'dx-banner dx-list-hint';
    b.innerHTML = '<div class="dx-b-line">🔬 اختر من القائمة علاجَ: ' + grp(f.pairs).map(function (g) { return '<span class="dx-b-chip">' + esc(grpTxt(currentTooth, g)) + '</span>'; }).join('')
      + '</div><div class="dx-b-line dx-b-ask">يُفتح العلاجُ مخطّطاً ومربوطاً بهذا التشخيص.</div>';
    host.insertBefore(b, host.firstChild);
    var mb = host.closest ? host.closest('.modal-body') : null; if (mb) mb.scrollTop = 0;
  }
  async function goTreat(tooth, sf, key, next) {
    var other = next === '__other', t = other ? null : getTreatment(next); if (!other && !t) return;
    var tp = t ? (t.target_part || 'crown') : 'crown';
    window.__dxKeep = true;
    try {
      /* حشوةٌ لتشخيصِ سطح ⇒ السطحُ نفسُه؛ غيرُ ذلك ⇒ مدخلُ «السن ← العلاج ← المنطقة» (شرائحُ الجذور/الأسطح بالخطوة الثانية) */
      if (tp === 'crown' && isCrownSf(sf)) await openToothModal(toothArg(tooth), sf);
      else { _toothEntryNext = true; await openToothModal(toothArg(tooth)); }
      if (!modalOpen()) return;
      if (t && !(_txAllowed || []).some(function (x) { return x.id === t.id; })) { showToast('⚠️ «' + t.name + '» غير متاح على هذا السن — اختر علاجاً آخر من القائمة'); return; }
      var _gp = [{ sf: sf, key: key }];
      if (/^R[123]$/.test(sf)) conditionRowsOf(tooth).forEach(function (r) { if (r.key === key && r.surface !== sf && /^R[123]$/.test(r.surface)) _gp.push({ sf: r.surface, key: key }); });
      window.__dxFlow = { tooth: String(tooth), pairs: _gp, src: 'go' };
      if (other) { window.__dxFlow.list = true; listHint(); return; }   /* الطبيبُ يختار من القائمة كاملةً — أيُّ علاجٍ يختاره يُفتح مخطّطاً مربوطاً بالتشخيص */
      pickToothTreatment(t.id, t.name);
      if (document.getElementById('toothStep2').style.display !== 'none') pickStatus('planned');
    } finally { window.__dxKeep = false; }
  }
  /* تشخيصُ الجلسة للعرض: من ربط المخطط (dx_key) ما دام صفُّ علاجها قائماً، وإلا من سطر «سبب العلاج» بملاحظتها */
  window.dxSessionText = function (s) {
    try {
      if (s && s.tooth_num && s.surface && (teethMap[String(s.tooth_num)] || {})[s.surface] === s.treatment_key) {
        var p = dxOf(s.tooth_num, s.surface).filter(function (x) { return !x.pending; });
        if (p.length) return dxNames(s.tooth_num, s.surface, p);
      }
    } catch (e) {}
    var m = /(?:^|\s—\s)سبب العلاج: (.+)$/.exec((s && s.notes) || '');
    return m ? m[1] : '';
  };
  /* ── 28/11: علاجٌ «مخطّط» ⇒ خانةُ «ربط بموعد»: موعدٌ قائم أو موعدٌ جديد — الجلسةُ المخطّطة تُحفظ مربوطةً به
     (الربطُ نفسُه الذي تصنعه نافذةُ الموعد: ledger_sessions.appointment_id — جدوليٌّ بحت، صفر أثرٍ مالي). ── */
  function apptRow() {
    var g = document.getElementById('toothApptGroup'), step = document.getElementById('toothStep2'), pk = document.getElementById('toothStatusPicker');
    var on = !!(step && pk && step.style.display !== 'none' && pendingTreatStatus === 'planned' && pendingToothStatus && !isConditionKey(pendingToothStatus) && !window.__historyMode);
    if (!on) { if (g) g.style.display = 'none'; return; }
    if (!g) {
      var host = (pk.closest && pk.closest('.form-group')) || pk.parentNode; if (!host || !host.parentNode) return;
      g = document.createElement('div'); g.id = 'toothApptGroup'; g.className = 'form-group dx-appt';
      g.innerHTML = '<label for="toothAppt">📅 ربط بموعد (اختياري)</label><select id="toothAppt"></select><div class="dx-appt-hint">العلاج المخطّط يُحفظ مربوطاً بالموعد ويظهر ضمنه.</div>';
      host.parentNode.insertBefore(g, host.nextSibling);
    }
    var sel = document.getElementById('toothAppt'), keep = sel.value;
    var h = '<option value="">— بلا موعد —</option>';
    (typeof upcomingAppts !== 'undefined' && upcomingAppts ? upcomingAppts : []).forEach(function (a) {
      h += '<option value="' + esc(a.id) + '">' + esc(a.date + (a.time ? ' ' + fmtTime12(a.time) : '') + (a.type ? ' • ' + a.type : '')) + '</option>';
    });
    h += '<option value="__new">＋ موعد جديد…</option>';
    sel.innerHTML = h; sel.value = keep; if (sel.value !== keep) sel.value = '';
    g.style.display = '';
  }
  function apptChoice(key) {
    var g = document.getElementById('toothApptGroup'), sel = document.getElementById('toothAppt');
    if (!g || !sel || g.style.display === 'none' || pendingTreatStatus !== 'planned' || isConditionKey(key)) return '';
    return sel.value || '';
  }
  async function apptLink(before, ap) {
    var fresh = (sessions || []).filter(function (x) { return x && !before[x.id] && x.status === 'planned' && !x.appointment_id && !(typeof ppSessIsAltOption === 'function' && ppSessIsAltOption(x)); });
    if (!fresh.length) return;
    if (ap === '__new') {
      if (typeof openApptModal !== 'function') return;
      var ready = openApptModal(); try { if (ready && ready.then) await ready; } catch (e) {}
      var m = document.getElementById('apptModal'); if (!m || !(m.classList.contains('open') || m.classList.contains('show'))) return;
      fresh.forEach(function (x) { if (!_pendingAttachmentsPP.some(function (p) { return p.id === x.id; })) _pendingAttachmentsPP.push(x); });
      if (typeof renderApptProcedureListPP === 'function') renderApptProcedureListPP();
      showToast('📅 أكمل بيانات الموعد — العلاج المخطّط مربوطٌ به');
      return;
    }
    var ok = 0;
    for (var i = 0; i < fresh.length; i++) {
      var q = await window.sb.from('ledger_sessions').update({ appointment_id: ap }).eq('id', fresh[i].id).eq('doctor_id', currentUser.id);
      if (q && q.error) { console.warn('dx appt link', q.error); continue; }
      fresh[i].appointment_id = ap; ok++;
      if (window.logAudit) { try { window.logAudit('session.edit', { entityId: fresh[i].id, patientId: patientId, patientName: (patient && patient.name) || '',
        description: 'ربط علاج مخطّط بموعد من نافذة السن', oldValue: { appointment_id: null }, newValue: { appointment_id: ap } }); } catch (e) {} }
    }
    if (!ok) { showToast('❌ حُفظ العلاج المخطّط لكن تعذّر ربطه بالموعد — اربطه من نافذة الموعد'); return; }
    try { renderSessions(); } catch (e) {}
    try { if (typeof renderApptsTab === 'function') renderApptsTab(); } catch (e) {}
    showToast('📅 حُفظ العلاج المخطّط مربوطاً بالموعد');
  }
  var _pst = pickStatus;
  pickStatus = function () { var r = _pst.apply(this, arguments); try { apptRow(); } catch (e) { console.warn('dx appt row', e); } return r; };
  var _save = saveToothTreatment;
  saveToothTreatment = async function () {
    var key = pendingToothStatus, tooth = currentTooth, sf = currentSurface, next = window.__dxNext, dx = isDx(key);
    var ex = window.__dxExisting; window.__dxExisting = null;
    /* تشخيصٌ قائمٌ أصلاً ⇒ لا كتابةَ ثانية: انتقل للعلاج مباشرة */
    if (dx && ex && ex.tooth === String(tooth) && ex.key === key && (teethMap[ex.tooth] || {})[ex.sf] === key) {
      window.__dxNext = null;
      if (next) return goTreat(tooth, ex.sf, key, next);
      closeModal('toothModal'); return;
    }
    /* حول ذروي على عدّة جذور: الصفُّ الأساسي على أول جذرٍ حرّ من المختار (البقيةُ تُكتب مع الـupsert أدناه) */
    var dd = getCondition(key), sites = (dx && dd && dd.cond_scope === 'apical' && window.__dxSites) ? window.__dxSites.slice() : null;
    if (sites && sites.length) {
      var smS = teethMap[String(tooth)] || {}, free = sites.filter(function (x) { return !smS[x] || smS[x] === key; });
      sf = currentSurface = (free[0] || sites[0]);
    }
    var ap = apptChoice(key), before = {};
    if (ap) (sessions || []).forEach(function (x) { if (x) before[x.id] = 1; });
    var r = await _save.apply(this, arguments);
    window.__dxSites = null;
    if (ap) { try { await apptLink(before, ap); } catch (e) { console.warn('dx appt', e); } }
    if (dx && next && (teethMap[String(tooth)] || {})[sf] === key) { window.__dxNext = null; await goTreat(tooth, sf, key, next); }
    return r;
  };
  /* التشخيصُ يُحمل على صفّ العلاج المختار حتى لو اختلف السطح (خراج السن كاملاً ← معالجة لبية على الجذور).
     صفُّ التشخيص على سطحٍ آخر يُضمّ إلى العلاج (نموذجُ v605 للمركّب): يُرسم تحته وهو مخطّط، «عولج» عند الإنجاز،
     ويعود تشخيصاً مفتوحاً إن أُزيل العلاج. القلعُ/الزرعة يبقيان على مسارهما القائم (الضمُّ عند الإنجاز — v608/v609). */
  var _up = upsertTeethStatusWithFallback;
  upsertTeethStatusWithFallback = async function (row, opts) {
    var f = window.__dxFlow, carry = null;
    if (f && !f.done && row && String(row.tooth_num) === f.tooth && row.status !== 'condition' && row.treatment_key === pendingToothStatus && !isConditionKey(row.treatment_key)) {
      /* إرسالُ dx_key صريحاً يُسكت زنادَ M179 ⇒ تشخيصُ السطح نفسه (إن وُجد) يُحمل هنا صراحةً كي لا يضيع */
      var _sm0 = teethMap[f.tooth] || {}, _k0 = _sm0[row.surface], _same = [];
      if (_k0 && isConditionKey(_k0) && ((_sm0.__status || {})[row.surface] || 'completed') === 'condition') _same.push({ sf: row.surface, key: _k0 });
      /* تشخيصُ جذرٍ يُحمل على علاجٍ جذري فقط إن غطّى ذلك الجذر (معالجةُ جذرٍ واحد لا «تعالج» خراجَ الجذر الآخر) */
      var _rsS = isPostCode(row.surface) ? postToRoot(row.surface) : String(row.surface);   /* v831: وتدٌ على جذرٍ يغطّي ذلك الجذر وحده كأي علاجٍ جذري */
      var _rs = /^(R[123])+$/.test(_rsS) ? _rsS.match(/R[123]/g) : null;
      var _fp = _rs ? f.pairs.filter(function (p) { return !/^R[123]$/.test(p.sf) || _rs.indexOf(p.sf) !== -1; }) : f.pairs;
      row.dx_key = dxJoin(dxPairs(row.dx_key || '').concat(_same, _fp)); carry = _fp.slice();
    }
    /* حول ذروي على عدّة جذور ⇒ صفٌّ لكل جذرٍ مختار؛ جذرٌ يحمل علاجاً أو تشخيصاً آخر لا يُدهس */
    var extra = null;
    if (row && row.status === 'condition' && window.__dxSites && String(row.tooth_num) === String(currentTooth) && row.treatment_key === pendingToothStatus
        && /^R[123]$/.test(String(row.surface)) && (getCondition(row.treatment_key) || {}).cond_scope === 'apical') {
      extra = window.__dxSites.filter(function (x) { return x !== row.surface; }); window.__dxSites = null;
    }
    var res = await _up.apply(this, arguments);
    if (extra && extra.length && res && !res.error) {
      var smx = teethMap[String(row.tooth_num)] = teethMap[String(row.tooth_num)] || {}, skipped = [];
      for (var xi = 0; xi < extra.length; xi++) {
        var xs = extra[xi];
        if (smx[xs] && smx[xs] !== row.treatment_key) { skipped.push(xs); continue; }
        var r2 = {}; for (var rk in row) r2[rk] = row[rk]; r2.surface = xs;
        var e2 = null; try { e2 = await _up.call(this, r2, opts); } catch (e) { e2 = { error: e }; }
        if (e2 && !e2.error) { smx[xs] = row.treatment_key; smx.__status = smx.__status || {}; smx.__status[xs] = 'condition'; } else skipped.push(xs);
      }
      if (skipped.length) showToast('⚠️ لم يُسجَّل التشخيص على ' + skipped.map(function (x) { return rootLabelFor(x, row.tooth_num); }).join(' + ') + ' — الجذرُ يحمل علاجاً أو تشخيصاً آخر');
    }
    if (carry && res && !res.error) try {
      f.done = true;
      var t = getTreatment(row.treatment_key), tp = t ? (t.target_part || 'crown') : 'crown', sm = teethMap[f.tooth] || {};
      if (tp !== 'extraction' && tp !== 'implant' && tp !== 'bridge') {
        for (var i = 0; i < carry.length; i++) {
          var p = carry[i], d = getCondition(p.key);
          if (p.sf === row.surface || sm[p.sf] !== p.key || ((sm.__status || {})[p.sf] || 'completed') !== 'condition' || (d && d.cond_draw)) continue;
          var del = await window.sb.from('teeth_status').delete().eq('doctor_id', currentUser.id).eq('patient_id', patientId).eq('tooth_num', f.tooth).eq('surface', p.sf);
          if (del && del.error) { console.warn('dx absorb', del.error); continue; }
          delete sm[p.sf]; ['__status', '__review', '__unit', '__prov'].forEach(function (b) { if (sm[b]) delete sm[b][p.sf]; });
        }
      }
    } catch (e) { console.warn('dx absorb', e); }
    return res;
  };
})();
