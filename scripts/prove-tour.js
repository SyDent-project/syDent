/* prove-tour — الجولات التعريفية (tour.js): ثوابتٌ تُفحص من الملفات الحية.
   (١) الجولات الأربع موجودة (اللوحة · البطاقة · المخابر · المخزون) · كل خطوةٍ لها عنوانٌ ونصٌّ بالعربية والإنجليزية · الإنجليزية بلا حرفٍ عربي ·
       العربية عربيةٌ فعلاً · الدوال التي تعيد نصّاً تُفحص بفرعيها (بطاقة تجريبية / حقيقية).
   (٢) كل رابطٍ بالقائمة الجانبية تشير إليه الجولة العامة موجودٌ بـnavItems في sidebar.js.
   (٣) كل معرّفٍ (#id أو getElementById/rowOf) تشير إليه الجولة موجودٌ في صفحته أو في الوحدات التي تبنيها.
   (٤) sidebar.js يحمّل tour.js على الصفحات الأربع بتوكنه، والجولة لا تكتب شيئاً بالقاعدة (لا sb.from/rpc/insert).
   (٤ب) كل زرٍّ تشير إليه جولة المخزون بـonclick موجودٌ في inventory.html، و«30 يوماً» = عتبة الصلاحية في الصفحة.
   (٤د) الجولة المفصّلة: الفصول التسعة موجودة وكلٌّ يختم بخطوةٍ ختامية فيها أزرار الفصول · زرّ «جولة مفصّلة» يفتح البطاقة التجريبية
        بـtour=detail وfrom · كل دالةٍ تنقرها الفصول (onclick) موجودة في البطاقة · مفاتيح الحشوة والمعالجة اللبية مبنيّة في الكتالوج.
   (٤هـ) فصولُ التشخيص الثلاثة (29/11): بين «المعالجة اللبية» و«المخبر» والفصولُ الستة القديمة بترتيبها · التقدّمُ بمفتاح الفصل لا برقمه ·
        أسنانُها لا تمسّها الفصولُ الأخرى ولا بذورُ البطاقة · لا علاجَ «منجز» فيها (رصيدُ فصل الدفعات كما هو) · مفاتيحُ التشخيص والحالة بنوعها
        في COND_DEFS · إغلاقُ الفصل يُنهي الفحصَ الأولي والتحديدَ المتعدد · «Clinical finding» و«Diagnosis» بالإنجليزية كقاموس i18n-en.js.
   (٥) البطاقة التجريبية فيها «مخبر تجريبي» نشط بالطبقة المحلية وموعدُ تركيبٍ قادم — بالذاكرة وحدها.
   --self-test يشغّل طفراتٍ يجب أن تُكشف كلها. */
'use strict';
const fs = require('fs'), path = require('path'), vm = require('vm');
const R = f => fs.readFileSync(path.join(__dirname, '..', f), 'utf8');
const AR = /[؀-ۿ]/;

function loadTours(src, demo, en) {
  const store = {};
  const el = () => ({ style: {}, classList: { add() {}, remove() {}, toggle() {}, contains: () => false }, setAttribute() {}, appendChild() {}, addEventListener() {}, querySelector: () => null, querySelectorAll: () => [] });
  const ctx = {
    console, setTimeout: () => 0, clearTimeout() {}, setInterval: () => 0, clearInterval() {},
    localStorage: { getItem: k => store[k] || null, setItem: (k, v) => { store[k] = v; } },
    location: { search: demo ? '?id=demo' : '?id=1', pathname: '/patient-profile.html' },
    document: { querySelector: () => null, querySelectorAll: () => [], getElementById: () => null, createElement: el, createTextNode: () => ({}), head: el(), body: el(), addEventListener() {}, removeEventListener() {} },
    getComputedStyle: () => ({}), matchMedia: () => ({ matches: false }), innerWidth: 1366, innerHeight: 768,
    addEventListener() {}, removeEventListener() {}, Event: function () {}, MouseEvent: function () {}
  };
  ctx.window = ctx; ctx.SyI18n = { lang: en ? 'en' : 'ar' };
  vm.createContext(ctx); vm.runInContext(src, ctx);
  return ctx.SyDentTour;
}

function run(F) {
  const out = [], ok = (c, m) => out.push([!!c, m]);
  let tours;
  try { tours = loadTours(F['tour.js'], false, false).tours; }
  catch (e) { ok(false, 'tour.js throws on load: ' + e.message); return out; }
  ok(tours && tours.dashboard && tours.patient && tours.labs && tours.inventory, 'the four tours exist (dashboard · patient · labs · inventory)');
  if (!tours || !tours.dashboard || !tours.patient || !tours.labs || !tours.inventory) return out;

  // (١) النصوص
  const texts = [];
  for (const demo of [true, false]) {
    const t = loadTours(F['tour.js'], demo, false).tours;
    for (const p of Object.keys(t)) t[p].forEach((s, i) => ['title', 'body', 'tip'].forEach(k => {
      let v = s[k]; if (typeof v === 'function') v = v(); if (v == null) return;
      texts.push({ where: p + '#' + (i + 1) + '.' + k, v });
    }));
  }
  const noPair = texts.filter(x => typeof x.v !== 'object' || !x.v.ar || !x.v.en);
  ok(noPair.length === 0, 'every title/body/tip has Arabic and English' + (noPair.length ? ' — missing: ' + noPair[0].where : ''));
  // نصٌّ مبنيٌّ بدالّة (tn: رقمُ السن المختار) لا يظهر «undefined»: المعرضُ يناديها لكل حقلٍ يحمل دالّةً بأي خطوة (ظهر بتلميح فصل التشخيص، 2/12)
  const fnFields = new Set();
  for (const demo of [true, false]) { const t = loadTours(F['tour.js'], demo, false).tours; for (const p of Object.keys(t)) t[p].forEach(s => ['title', 'body', 'tip'].forEach(k => { if (typeof s[k] === 'function') fnFields.add(k); })); }
  const unresolved = [...fnFields].filter(k => !new RegExp("T\\(typeof s\\." + k + " === 'function' \\? s\\." + k + "\\(\\) : s\\." + k + "\\)").test(F['tour.js']));
  ok(fnFields.size > 0 && unresolved.length === 0, 'every step field built by a function (' + [...fnFields].join(', ') + ') is called when the card is drawn' + (unresolved.length ? ' — not called: ' + unresolved.join(', ') : ''));
  const arInEn = texts.filter(x => x.v && x.v.en && AR.test(x.v.en));
  ok(arInEn.length === 0, 'English texts carry no Arabic letter' + (arInEn.length ? ' — ' + arInEn[0].where : ''));
  const notAr = texts.filter(x => x.v && x.v.ar && !AR.test(x.v.ar));
  ok(notAr.length === 0, 'Arabic texts are Arabic' + (notAr.length ? ' — ' + notAr[0].where : ''));
  const DCH = ['d-sess', 'd-fill', 'd-endo', 'd-fu', 'd-dx', 'd-dxroot', 'd-cond', 'd-plan', 'd-perio', 'd-lab', 'd-fixed', 'd-impl', 'd-dent', 'd-ortho', 'd-face', 'd-docs', 'd-pay', 'd-appt', 'd-card'];
  const untitled = ['dashboard', 'patient', 'labs', 'inventory'].concat(DCH).some(p => tours[p] && tours[p].some(s => !s.title || !s.body));
  ok(!untitled, 'every step has a title and a body');
  const finals = ['dashboard', 'patient', 'labs', 'inventory'].concat(DCH.filter(k => tours[k])).every(p => tours[p][tours[p].length - 1].final === true);
  ok(finals, 'each tour ends on a final step');
  const uiMatch = F['tour.js'].match(/var UI = \{([\s\S]*?)\n  \};/);
  const uiBad = uiMatch ? [...uiMatch[1].matchAll(/en: '([^']*)'/g)].filter(m => AR.test(m[1])) : [1];
  ok(uiMatch && uiBad.length === 0, 'button and counter labels have English without Arabic');

  // (٢) روابط القائمة
  const hrefs = [...F['tour.js'].matchAll(/nav\('([^']+)'\)/g)].map(m => m[1]);
  const navHrefs = new Set([...F['sidebar.js'].matchAll(/href: '([^']+)'/g)].map(m => m[1]));
  const lostHref = hrefs.filter(h => !navHrefs.has(h));
  ok(hrefs.length >= 9 && lostHref.length === 0, 'every sidebar link the dashboard tour points at exists in sidebar.js (' + hrefs.length + ')' + (lostHref.length ? ' — missing: ' + lostHref.join(', ') : ''));

  // (٣) المعرّفات
  const ids = new Set();
  for (const m of F['tour.js'].matchAll(/\$\('#([A-Za-z][\w-]*)/g)) ids.add(m[1]);
  for (const m of F['tour.js'].matchAll(/(?:getElementById|rowOf|modalOpen)\('([A-Za-z][\w-]*)'\)/g)) ids.add(m[1]);
  for (const m of F['tour.js'].matchAll(/#(labOrdersContent|labsList|ordersBody|ordersCards|toothModal|labOrderModal|itemsList)\b/g)) ids.add(m[1]);
  const homes = F['patient-profile.html'] + F['labs.html'] + F['inventory.html'] + F['index.html'] + F['lab-files.js'] + F['lab-stages.js'] + F['sidebar.js'] + F['pp-dental.js'] + F['pp-clinical.js'];
  const own = new Set(['sdtStyle', 'sdtTtl']);
  const declared = id => homes.includes('id="' + id + '"') || homes.includes("id='" + id + "'") || homes.includes('id=\\"' + id + '\\"') || homes.includes(".id = '" + id + "'");
  const missing = [...ids].filter(id => !own.has(id) && !declared(id));
  ok(ids.size >= 20 && missing.length === 0, 'every id the tours use exists in its page or module (' + ids.size + ')' + (missing.length ? ' — missing: ' + missing.join(', ') : ''));
  const tabNames = [...F['tour.js'].matchAll(/goTab\('(\w+)'\)/g)].map(m => m[1]);
  const lostTab = tabNames.filter(n => !F['patient-profile.html'].includes("switchTab('" + n + "'") || !F['patient-profile.html'].includes('id="tab-' + n + '"'));
  ok(tabNames.length >= 4 && lostTab.length === 0, 'every patient tab the tour opens exists (' + [...new Set(tabNames)].join(', ') + ')' + (lostTab.length ? ' — missing: ' + lostTab.join(', ') : ''));
  ok(F['tour.js'].includes("pickToothTreatment\\('crown'") && /treatment_key:'crown'/.test(R('treatments.html')), 'the crown the demo chapter picks is a built-in catalogue treatment');

  // (٤) التحميل · لا كتابة
  const sb = F['sidebar.js'];
  ok(/function loadTour\(/.test(sb) && /\n  loadTour\(activeId\);/.test(sb) && /'tour\.js' \+ \(q \? '\?' \+ q : ''\)/.test(sb) && /\['index', 'patient-profile', 'labs', 'inventory'\]/.test(sb), 'sidebar.js loads tour.js on the four pages with its own version token');
  const invSrc = F['tour.js'].slice(F['tour.js'].indexOf('var INVENTORY = ['), F['tour.js'].indexOf('الجولة المفصّلة (طلب المالك'));
  const onc = [...invSrc.matchAll(/\[onclick\^?="([\w]+)/g)].map(m => m[1]);
  const lostOnc = onc.filter(fn => !F['inventory.html'].includes('onclick="' + fn + '(') && !F['inventory.html'].includes("onclick=\"" + fn + "(\\''"));
  ok(onc.length >= 5 && lostOnc.length === 0, 'every inventory button the tour points at exists in inventory.html (' + [...new Set(onc)].join(', ') + ')' + (lostOnc.length ? ' — missing: ' + lostOnc.join(', ') : ''));
  ok(/if \(days <= 30\) return \{ state:'soon'/.test(F['inventory.html']) && /30 يوماً/.test(invSrc) && /30 days/.test(invSrc), 'the inventory tour\'s «30 days» matches the page\'s expiry threshold');
  ok(!/\bsb\.(from|rpc)\b|window\.sb\b|\.insert\(|\.update\(|\.upsert\(|\.delete\(/.test(F['tour.js'].replace(/\/\*[\s\S]*?\*\//g, '')), 'the tour never touches the database');
  ok(!/setAttribute\('data-i18n-skip'/.test(F['tour.js']) && /el\.card\.dir = EN \? 'ltr' : 'rtl'/.test(F['tour.js']), 'the card is written in the chosen language with its direction (no data-i18n-skip — that marks Arabic content and turns it right-to-left)');

  ok(/navigator\.webdriver && localStorage\.getItem\('sydent\.tour\.autostart'\) !== '1'/.test(F['tour.js']) && /!st\.done && !st\.snoozed && !automated/.test(F['tour.js']), 'no self-start under browser automation (E2E clicks are never blocked) unless the test asks for it');

  // (٤ج) نافذة الطلب البطيئة: خطوات السن قبلها تتقدّم إليها متى فُتحت، والنقر على «حفظ + إرسال لمخبر» يُمهل فتحها
  const aheadN = (F['tour.js'].match(/ahead: AHEAD_LAB/g) || []).length;
  ok(aheadN >= 4 && /id: 'lab-fill'/.test(F['tour.js']) && /closest\('#toothLabBtn'\)\) labWaitUntil = Date\.now\(\) \+ \d+/.test(F['tour.js']) && /dir >= 0 && s\.ahead && s\.ahead\.when\(\) && jumpTo/.test(F['tour.js']),
    'a slow lab window never sends the tour back to the tooth (wait after «Save + send to lab» · tooth steps jump ahead once it opens)');
  // (٤د) الجولة المفصّلة
  const lostCh = DCH.filter(k => !tours[k] || !tours[k].length || !tours[k][tours[k].length - 1].chapEnd);
  ok(lostCh.length === 0, 'the nineteen detailed-tour chapters exist and each ends on a chapter-end step' + (lostCh.length ? ' — ' + lostCh.join(', ') : ''));
  const T0 = F['tour.js'];
  ok(/'patient-profile\.html\?id=demo&tour=detail' \+ \(id \? '&from=' \+ id : ''\)/.test(T0) && /isDemo\(\) && \/\[\?&\]tour=detail/.test(T0) && /sd-tour-detail/.test(T0),
    'the «Detailed tour» button opens the demo card with tour=detail and from, and the demo card opens the chapter picker');
  const ppAll = F['patient-profile.html'] + F['pp-dental.js'] + F['pp-clinical.js'] + F['pp-core.js'] + F['pp-plan.js'] + F['pp-denture.js'] + F['pp-implant-file.js'] + F['pp-modules.js'] + F['pp-implant-svc.js'] + F['pp-ortho.js'] + F['pp-face.js'] + F['pp-extras.js'];
  const fns = [...new Set([...T0.matchAll(/\[onclick="([A-Za-z_]\w*)\(/g), ...T0.matchAll(/\[onclick\^?="([A-Za-z_]\w*)\(/g)].map(m => m[1]))];
  const lostFn = fns.filter(fn => !new RegExp('function ' + fn + '\\b|var ' + fn + ' = |' + fn + ' = function').test(ppAll + F['labs.html'] + F['inventory.html']));
  ok(fns.length >= 8 && lostFn.length === 0, 'every page function the tours tap exists (' + fns.length + ')' + (lostFn.length ? ' — missing: ' + lostFn.join(', ') : ''));
  ok(/'custom_1781292854422'/.test(T0) && /'custom_1797065783502'/.test(T0) && /treatment_key:'custom_1797065783502'/.test(R('treatments.html')) && /'root-canal'/.test(T0) && /treatment_key:'custom_1781292854422'/.test(R('treatments.html')) && /treatment_key:'root-canal'/.test(R('treatments.html')), 'the filling and root-canal fallbacks are built-in catalogue treatments');
  ok(/var PEND_SEL = '#nseGrid button, \.sd-page-head__actions button, \.crown-surface, \.root-part/.test(T0) && /if \(s\.need && !s\.need\(\) && s\.onLost\) \{\s*if \(pending\(\)\)/.test(T0) &&
     /if \(s && s\.act && !s\.act\.done\(\)\) \{ if \(pending\(\) && !\(s\.need && s\.need\(\)\)\) return;/.test(T0) && (T0.match(/ahead: AH_(TOOTH|S2|FILL|ENDO)/g) || []).length >= 10,
    'a window still opening (slow phone) never sends a chapter back to its start, «Do it for me» is not repeated meanwhile, and chapters catch up when the dentist is ahead');
  // (٤هـ) فصولُ التشخيص
  const chKeys = [...((T0.match(/var CHAPTERS = \[([\s\S]*?)\n  \];/) || [])[1] || '').matchAll(/\{ k: '([\w-]+)'/g)].map(m => m[1]);
  ok(JSON.stringify(chKeys) === JSON.stringify(DCH), 'chapter order: the earlier chapters keep their order, «Follow-up sessions» follows «Root canals» in the basics, then the three diagnosis chapters and the plan chapter, all before «Lab»; bridges, implants and dentures follow the lab, then orthodontics, the face map and documents (' + chKeys.join(' · ') + ')');
  ok(/load\(c\.k\)\.done/.test(T0) && /var ck = b\.getAttribute\('data-k'\); closePicker\(\); if \(!needFresh\(ck\)\) start\(ck, 0\);/.test(T0) && /localStorage\.getItem\(KEY \+ p\)/.test(T0) && /save\(P, \{ at: idx \}\)/.test(T0),
    'chapter progress is stored under the chapter key, not its number — a tour begun before the update survives the new order');
  const nb = T0.slice(T0.indexOf('var DX_POOL = '), T0.indexOf('/* ⑤ الدفعات والحساب */'));
  const old = T0.slice(T0.indexOf('var PATIENT = ['), T0.indexOf('var DX_POOL = ')) + T0.slice(T0.indexOf('/* ⑤ الدفعات والحساب */'), T0.indexOf('var CHAPTERS = ['));
  const pools = ['DX_POOL', 'DR_POOL', 'DC_POOL', 'EX_POOL'].map(n => ((nb.match(new RegExp(n + ' = \\[([\\d, ]+)\\]')) || [])[1] || '').split(',').filter(x => x.trim()).map(Number));
  const tv = [].concat(...pools);
  const used = new Set([...old.matchAll(/nsePick\((\d+)\)|surfaceTarget\((\d+)\)|data-tooth(?:-cell)?="(\d+)|data-occ-cell="(\d+)"/g)].map(m => Number(m[1] || m[2] || m[3] || m[4])));
  [...F['patient-profile.html'].slice(demoS0(F), demoS1(F)).matchAll(/tooth_num:(\d+)/g)].forEach(m => used.add(Number(m[1])));
  const clash = tv.filter(n => used.has(n));
  ok(pools.every(x => x.length >= 2) && new Set(tv).size === tv.length && used.size >= 6 && clash.length === 0 && !/surfaceTarget\(\d|crownSurf\(\d|data-tooth-cell="\d/.test(nb),
    'the diagnosis chapters use their own teeth (' + tv.join(', ') + '), never one of the other chapters or the demo seeds (' + [...used].sort().join(', ') + ')' + (clash.length ? ' — clash: ' + clash.join(', ') : ''));
  ok(/var DX_T = DX_POOL\[0\], DR_T = DR_POOL\[0\], DC_T = DC_POOL\[0\], EX_T = EX_POOL\[0\];/.test(nb) && /k: 'd-dx', init: function \(\) \{ DX_T = freeTooth\(DX_POOL\); \}/.test(T0) &&
     /k: 'd-dxroot', init: function \(\) \{ DR_T = freeTooth\(DR_POOL\); \}/.test(T0) && /k: 'd-cond', init: function \(\) \{ DC_T = freeTooth\(DC_POOL\); EX_T = freeTooth\(EX_POOL\); \}/.test(T0) &&
     /if \(ci0\.init\) \{ try \{ ci0\.init\(\); \}/.test(T0) && !/(السن|tooth) (\d\d)\b/.test(nb.replace(/\/\*[\s\S]*?\*\//g, '')),
    'a diagnosis chapter run again on the same card starts on the first free tooth of its own set, and its texts name that tooth');
  ok(/if \(i >= list\.length \|\| !active\) return;/.test(nb) && /if \(active && f && dxSugOn\(\)\) f\.click\(\)/.test(nb), 'a chained «Do it for me» stops clicking once the chapter is closed');
  ok(nb.length > 2000 && !/'completed'|pickStatus\(/.test(nb) && /«مخطط»/.test(nb), 'the diagnosis chapters only save planned work and documentation — the payments chapter after them sees the same balance');
  const cd = F['pp-dental.js'];
  const kindOf = k => { const m = cd.match(new RegExp("\\{ (kind:'dx', )?(?:grp:'\\w+', )?id:'" + k + "'")); return m ? (m[1] ? 'dx' : 'cond') : null; };
  const keys = [['cond-caries', 'dx'], ['cond-pulpitis-irrev', 'dx'], ['cond-abscess', 'dx'], ['cond-calculus', 'cond']];
  const badK = keys.filter(([k, w]) => !nb.includes("'" + k + "'") || kindOf(k) !== w).map(x => x[0]);
  ok(badK.length === 0, 'every diagnosis and clinical finding the chapters pick exists in COND_DEFS with its kind' + (badK.length ? ' — ' + badK.join(', ') : ''));
  ok(/if \(window\.__examMode === true && typeof window\.toggleExamMode === 'function'\)/.test(T0) && /if \(window\.__batchMode === true && typeof window\.toggleBatchMode === 'function'\)/.test(T0) &&
     /function toggleExamMode\(/.test(F['pp-modules.js']) && /function toggleBatchMode\(/.test(F['pp-modules.js']) && /function examPick\(key\)/.test(F['pp-modules.js']) && /onclick="examPick\(\\'' \+ t\.id \+ '\\'\)"/.test(F['pp-modules.js']),
    'closing a chapter ends the initial exam and multi-select, and the exam buttons the chapter taps exist in pp-modules.js');
  ok(/Clinical finding/.test(nb) && /Diagnosis/.test(nb) && !/Clinical condition/i.test(nb) && /"حالة سريرية": "Clinical finding"/.test(F['i18n-en.js']) && /"التشخيص": "Diagnosis"/.test(F['i18n-en.js']),
    'English wording matches the dictionary: «Clinical finding» and «Diagnosis»');
  ok(/scrollSig\(t\) === placedSig &&\s*Math\.abs\(t\.getBoundingClientRect\(\)\.top - placedTop\) > 40\) bring\(t, false\);/.test(T0) && /placedTop = r\.top; placedSig = scrollSig\(t\);/.test(T0) && /curT = t; placedSig = null;/.test(T0),
    'a target pushed away by content changing above it (scroll unchanged) is brought back into view; the dentist\'s own scrolling is left alone');
  ok(/if \(t && !placedVis && shown\(t\) && !\(t\.closest && t\.closest\('\.sb-nav'\)\)\) reveal\(t, s, false\);/.test(T0) && /placedVis = shown\(t\);/.test(T0) && /curT = t; placedSig = null; placedVis = false;/.test(T0) &&
     /function placeable\(t, s\) \{ return t && \(shown\(t\) \|\| \(!pending\(\) && !s\.final\)\) \? t : null; \}/.test(T0) &&
     /place\(placeable\(t, s\), s\);/.test(T0) && /place\(placeable\(s\.sel \? s\.sel\(\) : null, s\), s\);/.test(T0) && /if \(t\) reveal\(t, s, inNav\);/.test(T0),
    'a target that shows up after its step was drawn (the chart redrawn late after a save) is scrolled into view, and a closing card stays centred — no frame on a hidden target — until it shows');
  // (٤هـ) تحديث 27/12/2026 — خطواتُ ما بعد M271 · M279 · M286: عناصرُها حيّة، ونصوصُها تطابق الصفحة، ولا تدور حين يغيب عنصرها
  ok(T0.includes('[data-test="pp-session-edit"]') && F['patient-profile.html'].includes('data-test="pp-session-edit"') && /function sessEditOpen\(/.test(F['patient-profile.html']),
    'the session-row step points at the live «✏️ Edit» button');
  ok(T0.includes("'#sessionsContent .cn-line'") && /class="cn-line/.test(F['pp-canals.js']) && /sessLine: cnSessLine/.test(F['pp-canals.js']) && /SyCanals\.sessLine\(s\)/.test(F['patient-profile.html']) && /name === 'tooth_canals_save'/.test(F['patient-profile.html']),
    'the canal-lengths step taps the live line under the root canal session, and the demo card keeps its card in memory');
  ok(/id="adjSession"/.test(F['patient-profile.html']) && /id="adjBearer"/.test(F['patient-profile.html']) && ['مَن يتحمّل الخصم؟', 'العيادة فقط', 'مشترك حسب نسبة الطبيب', 'الطبيب كاملاً'].every(x => F['patient-profile.html'].includes(x) && T0.includes(x)),
    'the adjustment step names the session field and the three «Who bears the discount?» choices as the window writes them');
  ok(/id: 'de-cnm'[^\n]*onLost: \{ to: 'de-end' \}/.test(T0) && /id: 'de-end', final: true/.test(T0) && /id: 'dp-adjm'[^\n]*onLost: \{ to: 'dp-end' \}/.test(T0) && /ico: '🗓️', id: 'dp-end'/.test(T0),
    'a window step whose opener is missing for this user moves on to the chapter end — it never bounces back to a skipped step');
  ok(/'payModal', 'apptModal', 'canalModal', 'adjModal', 'regionalAreaModal', 'implantModal'\]\.forEach/.test(T0) && /#labOrderSaveBtn, \.cn-line, \.plan-opt-bar button, #edentOpenBtn/.test(T0),
    'closing a chapter closes the canal and adjustment windows, and a tap on the canal line waits for its window');
  const fuEndo = (F['pp-followup.js'].match(/endodontics: \[([^\]]*)\]/) || ['', ''])[1];
  ok(['غسل أقنية', 'ضماد دوائي', 'تحضير أقنية', 'حشو أقنية', 'ترميم نهائي'].every(x => fuEndo.includes("'" + x + "'")) && /غسل أقنية · ضماد دوائي · تحضير أقنية · حشو أقنية · ترميم نهائي/.test(T0),
    'the root canal chapter lists the follow-up steps exactly as the follow-up window offers them');
  const cat = R('treatments.html');
  ok(/name:'وتد فايبر'/.test(cat) && /name:'وتد برغي'/.test(cat) && /وتد فايبر ووتد برغي/.test(T0) && (/أملغم/.test(cat) || !/أملغم/.test(T0)) && /Inlay/.test(cat) && /Onlay/.test(cat),
    'treatments the chapters name are in the default catalogue (posts · Inlay · Onlay — no amalgam)');
  ok(F['pp-appt.js'].includes("'— بدون تحديد —'") && T0.includes('«— بدون تحديد —»') && /"— بدون تحديد —": "— Not specified —"/.test(F['i18n-en.js']) && T0.includes('«— Not specified —»'),
    'the appointment step quotes the type list\'s first option as the window writes it, in both languages');
  ok(/id="tabBtnOrtho"/.test(F['patient-profile.html']) && /id="tabBtnImplant"[^>]*style="display:none;"/.test(F['patient-profile.html']) && /id="tabBtnFace"[^>]*style="display:none;"/.test(F['patient-profile.html']) && /aria-label="التواصل"[\s\S]{0,400}switchTab\('appts'[\s\S]{0,400}switchTab\('msgs'/.test(F['patient-profile.html']),
    'the tabs step matches the tab strip: orthodontics always, implants and the face map when they apply, appointments and messages under Contact');
  // (٤و) فصل «خطة العلاج والبدائل» (ج2 — 28/12/2026)
  const plS = T0.indexOf('var PL_POOL = '), plE = T0.indexOf('/* ④ المخبر: الفصل التفاعلي نفسه'), pl = plS > -1 && plE > plS ? T0.slice(plS, plE) : '';
  const plPool = ((pl.match(/var PL_POOL = \[([\d, ]+)\]/) || [])[1] || '').split(',').filter(x => x.trim()).map(Number);
  const plClash = plPool.filter(n => used.has(n) || tv.includes(n));
  ok(plPool.length >= 2 && plClash.length === 0 && /k: 'd-plan', init: function \(\) \{ PL_T = freeTooth\(PL_POOL\); plSavedAt = 0; \}/.test(T0) && !/(السن|tooth) (\d\d)\b/.test(pl.replace(/\/\*[\s\S]*?\*\//g, '')) && !/surfaceTarget\(\d|data-tooth="\d/.test(pl),
    'the plan chapter uses its own teeth (' + plPool.join(', ') + '), starts a rerun on the first free one, and its texts name that tooth' + (plClash.length ? ' — clash: ' + plClash.join(', ') : ''));
  const catPl = R('treatments.html');
  ok(/'prosthodontics', 'crown',/.test(pl) && /'surgical', 'extracted',/.test(pl) && /treatment_key:'crown'[^}]*builtin:true[^}]*target_part:'crown_full'[^}]*category:'prosthodontics'/.test(catPl) && /treatment_key:'extracted'[^}]*builtin:true[^}]*target_part:'extraction'[^}]*category:'surgical'/.test(catPl),
    'the two alternatives are built-in treatments every clinic has, under the categories the steps open (crown · extraction)');
  ok(/if \(tp === 'extraction'\) return 'ext';/.test(F['pp-plan.js']) && /if \(tp === 'crown_full'\) return/.test(F['pp-plan.js']) && /var hasExt = by\.ext\.length > 0, hasKeep = \(by\.keep\.length \+ by\.crown\.length\) > 0;/.test(F['pp-plan.js']),
    'a planned extraction and a planned crown on one tooth are the pair the plan tags as alternatives by itself');
  ok(!/pickStatus\(|data-status="completed"/.test(pl) && /status-opt\[data-status="planned"\]/.test(pl) && /class="status-opt" data-status="planned"/.test(F['patient-profile.html']),
    'the plan chapter only saves planned work — the payments chapter after it sees the same balance');
  ok(['po-group', 'po-card', 'po-recbtn', 'po-adopt', 'po-range', 'po-rejected', 'plan-visits', 'plan-opt-bar'].every(c => pl.includes(c) && F['pp-plan.js'].includes(c)) && /data-plan-rec="1"/.test(F['pp-plan.js']) && /data-plan-group="/.test(F['pp-plan.js']) && /onclick="planRowCtlToggle\(/.test(F['pp-plan.js']),
    'every plan element the chapter points at is drawn by pp-plan.js (options bar · cards · recommend · adopt · range · declined · visits · row chip)');
  ok(/'modal-overlay sy-m sy-m-sm open sy-dialog'/.test(F['sy-modal.js']) && /data-sy-kind/.test(F['sy-modal.js']) && /class="btn-sy-ok/.test(F['sy-modal.js']) && /\.sy-dialog\[data-sy-kind="confirm"\] \.btn-sy-ok/.test(pl) && /SyDialog\.confirm\(\{ message: msg, danger: drop\.length > 0 \}\)/.test(F['pp-plan.js']) &&
     /var dq = \$\('\.sy-dialog \[data-sy-act="cancel"\]'\); if \(dq\)/.test(T0),
    'adopting goes through the confirm window the chapter taps, and closing the chapter cancels a confirm left open');
  ok(/if \(Date\.now\(\) - plRecAt < 1500\) return;/.test(pl) && /if \(Date\.now\(\) - plAdoptAt < 1500\) return;/.test(pl) && /var prev = planGroupRec\(g\), val = prev === opt \? null : opt;/.test(F['pp-plan.js']),
    '«Do it for me» never taps the recommend toggle or the adopt button twice in a row');
  ok(/function plPickSel\(cat, key\) \{[^\n]*\|\| surfaceTarget\(PL_T\); \}/.test(pl) && /if \(Date\.now\(\) - plSavedAt > 5000\)|return Date\.now\(\) - plSavedAt > 5000;/.test(pl) &&
     ['dpl-bar', 'dpl-range', 'dpl-rec', 'dpl-row', 'dpl-adopt', 'dpl-rej', 'dpl-visits'].every(id => new RegExp("id: '" + id + "'[^\\n]*onLost: \\{ to: 'dpl-end' \\}").test(pl)) && /id: 'dpl-ok'[^\n]*onLost: \{ to: 'dpl-adopt' \}/.test(pl),
    'the plan chapter cannot loop or hang: a pick step always has a target, an untagged pair moves on, and a lost screen goes to the chapter end');
  ok(/⭐ موصى به/.test(F['pp-plan.js']) && /function printTreatmentPlan\(/.test(F['pp-plan.js']) && /onclick="copyTreatmentPlan\(\)"/.test(F['patient-profile.html']) && /🦷 خطة العلاج/.test(F['patient-profile.html']) && /أدوات ← 🦷 خطة العلاج/.test(pl),
    'the closing step names the print and copy entries as the Tools menu writes them');
  // (٤ز) فصل «الدرد والأجهزة المتحركة» (ج4 — 28/12/2026)
  const dnS = T0.indexOf('var DN_A = '), dnE = T0.indexOf('/* ═══ خطة العلاج والبدائل'), dnB = dnS > -1 && T0.indexOf('var D_DENT = [') > dnS ? T0.slice(dnS, T0.indexOf('/* ④ المخبر: الفصل التفاعلي نفسه')) : '';
  const dnT = [Number((dnB.match(/var DN_A = (\d+)/) || [])[1]), Number((dnB.match(/DN_B = (\d+)/) || [])[1])];
  const dnClash = dnT.filter(n => !n || used.has(n) || tv.includes(n) || plPool.includes(n));
  ok(dnB.length > 3000 && dnT[0] !== dnT[1] && dnClash.length === 0 && dnT.every(n => n > 30 && n < 49) && !/(السن|السنّ|tooth|teeth) (\d\d)\b/.test(dnB.replace(/\/\*[\s\S]*?\*\//g, '')) && !/data-tooth(-cell)?="\d/.test(dnB),
    'the denture chapter marks its own two lower teeth (' + dnT.join(', ') + '), never one of the other chapters or the demo seeds, and its texts name them from the variables' + (dnClash.length ? ' — clash: ' + dnClash.join(', ') : ''));
  const dj = F['pp-denture.js'], dsv = F['pp-denture-svc.js'];
  ok(/id="edentOpenBtn" onclick="dentOpenEdentulous\(\)"/.test(F['patient-profile.html']) && /data-dent-scope="' \+ o\[0\] \+ '"/.test(dj) && /\[\['full', 'درد كامل'\], \['partial', 'درد جزئي'\]\]/.test(dj) && /onclick="dentToothToggle\(/.test(dj) && /dent-on/.test(dj) && /kind: 'edent'/.test(dj) && /علّمها مفقودة/.test(dj) &&
     /id="dentScopeSeg"/.test(F['patient-profile.html']) && /id="edentLine"/.test(F['patient-profile.html']) && /↩️ تراجع/.test(dj),
    'the edentulism steps point at the live button, the complete/partial switch, the tooth grid, its confirm label and the line under the chart');
  ok(/target_part:'denture_partial'[^}]*category:'prosth_removable'/.test(cat) && (dnB.match(/t\.target_part === 'denture_partial'/g) || []).length === 2 && /txTab\('prosth_removable'\)/.test(dnB) && /id: 'dn-notx'[^\n]*when: function \(\) \{ return dnWas\.fresh && !dnWas\.tx; \}/.test(dnB) &&
     /k: 'd-dent', init: function \(\) \{ dnWas = \{ fresh: dnFresh\(\), tx: dnHasTx\(\) \}; \}/.test(T0) && /استعادة الافتراضي/.test(cat),
    'the denture is picked by how it applies (a partial denture), not by its name — and a clinic without one is shown where to add it instead of steps that cannot run');
  ok(!/pickStatus\(|data-status="completed"/.test(dnB) && /sel: plPlannedBtn/.test(dnB) && /existing_other/.test(dj),
    'the denture chapter saves a planned denture and cost-free missing teeth only — the payments chapter after it sees the same balance');
  ok(['🛠 خدمات الجهاز', '✕ إلغاء الضمّة', '＋ ضمّة على الرسم'].every(x => dsv.includes(x) && dnB.includes(x)) && /id="dentureBanner"/.test(F['patient-profile.html']) && /function dentClaspChip\(/.test(dj),
    'the clasp and service buttons the chapter names are the ones the denture windows draw');
  ok(/'adjModal', 'regionalAreaModal', 'implantModal'\]\.forEach/.test(T0) && /#edentOpenBtn, #regionalAreaModal \.modal-foot button';/.test(T0) &&
     ['dn-scope', 'dn-teeth', 'dn-mark'].every(id => new RegExp("id: '" + id + "'[^\\n]*onLost: \\{ to: 'dn-edent' \\}").test(dnB)) && ['dn-grid', 'dn-planned', 'dn-save'].every(id => new RegExp("id: '" + id + "'[^\\n]*onLost: \\{ to: 'dn-pick' \\}").test(dnB)) &&
     /id: 'dn-banner'[^\n]*onLost: \{ to: 'dn-end' \}/.test(dnB) && /\|\| dnCell\(DN_A\);\n  \}/.test(dnB) && /done: function \(\) \{ return dnEdentOn\(\) \|\| dnMarked\(\); \}/.test(dnB),
    'the denture chapter cannot loop or hang: every opener is always there, a finished part is never asked again, and closing the chapter closes the picker');
  // (٤ح) عناوين مجموعات قائمة الفصول
  const grp = [...((T0.match(/var CHAPTERS = \[([\s\S]*?)\n  \];/) || [])[1] || '').matchAll(/\{ k: '([\w-]+)'[^\n]*, g: '(\w+)' \}/g)].map(m => m[2]);
  const grpDef = (T0.match(/var CH_GROUPS = \{([^\n]*)\};/) || [])[1] || '';
  const grpRuns = grp.filter((g, i) => i === 0 || grp[i - 1] !== g);
  ok(grp.length === DCH.length && new Set(grpRuns).size === grpRuns.length && grp.every(g => new RegExp('\\b' + g + ": \\{ ar: '[^']+', en: '[^']+' \\}").test(grpDef)) && /CHAPTERS\[i - 1\]\.g !== c\.g/.test(T0) && /\.sdt-chg\{/.test(T0),
    'every chapter sits in a titled group, each group is one unbroken run in the picker, and its title has Arabic and English (' + grpRuns.join(' · ') + ')');
  // (٤ط) فصلا «الجسر والتعويضات الثابتة» و«الزرع» (ج3 — 28/12/2026)
  const fiS = T0.indexOf('var FX_G = '), fiB = fiS > -1 ? T0.slice(fiS, T0.indexOf('/* ④ المخبر: الفصل التفاعلي نفسه')) : '';
  const fiT = ['FX_G', 'FX_A', 'FX_B', 'IM_T'].map(n => Number((fiB.match(new RegExp(n + ' = (\\d+)')) || [])[1]));
  const fiClash = fiT.filter(n => !n || used.has(n) || tv.includes(n) || plPool.includes(n) || dnT.includes(n));
  ok(fiB.length > 6000 && new Set(fiT).size === 4 && fiClash.length === 0 && fiT.every(n => n > 10 && n < 29) && Math.abs(fiT[0] - fiT[1]) === 1 && Math.abs(fiT[0] - fiT[2]) === 1 &&
     !/(السن|السنّ|tooth|teeth) (\d\d)\b/.test(fiB.replace(/\/\*[\s\S]*?\*\//g, '')) && !/data-tooth(-cell)?="\d/.test(fiB),
    'the bridge and implant chapters use their own upper teeth (' + fiT.join(', ') + ') — the gap sits between its two abutments, none belongs to another chapter or a demo seed — and their texts name them from the variables' + (fiClash.length ? ' — clash: ' + fiClash.join(', ') : ''));
  ok(/'prosthodontics', 'bridge'/.test(fiB) && /'surgical', 'extracted'/.test(fiB) && /'implantology', 'implant'/.test(fiB) && /treatment_key:'bridge'[^}]*builtin:true[^}]*target_part:'bridge'[^}]*category:'prosthodontics'/.test(cat) &&
     /treatment_key:'implant'[^}]*builtin:true[^}]*target_part:'implant'[^}]*category:'implantology'/.test(cat),
    'the bridge, the extraction and the implant are built-in treatments every clinic has, under the categories the steps open');
  ok(!/pickStatus\(|data-status="completed"/.test(fiB) && /stBtn\('existing_other'\)/.test(fiB) && /class="status-opt" data-status="existing_other"/.test(F['patient-profile.html']) && (fiB.match(/sel: plPlannedBtn/g) || []).length >= 2,
    'the bridge and implant chapters save planned work and a cost-free missing tooth only — the payments chapter after them sees the same balance');
  ok(/id="bridgeUnitRow"/.test(F['patient-profile.html']) && /onclick="bridgeExtraAdj\(/.test(F['pp-dental.js']) && ['🔗 إزالة الجسر', '🔀 جسر بديل'].every(x => F['pp-dental.js'].includes(x) && fiB.includes(x)) && /🔧 خدمة على التعويض/.test(F['pp-bridge-svc.js']) && /🔧 خدمة على التعويض/.test(fiB) && /🔁 إعادة إلصاق/.test(F['pp-followup.js']),
    'the bridge steps point at the live unit row, and name the bridge and re-cementation buttons as their windows write them');
  ok(/id="tabBtnImplant"/.test(F['patient-profile.html']) && /id="tab-implfile"/.test(F['patient-profile.html']) && /class="imf-card"/.test(F['pp-implant-file.js']) && /isvFromTooth\(/.test(F['pp-implant-file.js']) && /openImplantLog\(/.test(F['pp-implant-file.js']) &&
     /id="implantModal"/.test(F['patient-profile.html']) && ['➕ خدمة على الموقع', '🦴 سجل الزرعة'].every(x => F['pp-implant-file.js'].includes(x)) && ['🔀 جسر بديل للزرعة', '🔩 إزالة الزراعة'].every(x => F['pp-dental.js'].includes(x) && fiB.includes(x)),
    'the implant steps point at the live tab, its file card, the site-service and record buttons, and the implant record window');
  ok(/'regionalAreaModal', 'implantModal'\]\.forEach/.test(T0) && ['fx-unit', 'fx-planned', 'fx-save'].every(id => new RegExp("id: '" + id + "'[^\\n]*onLost: \\{ to: 'fx-pick' \\}").test(fiB)) && /id: 'fx-chart'[^\n]*onLost: \{ to: 'fx-end' \}/.test(fiB) &&
     ['im-exist', 'im-extsave'].every(id => new RegExp("id: '" + id + "'[^\\n]*onLost: \\{ to: 'im-ext' \\}").test(fiB)) && ['im-planned', 'im-save'].every(id => new RegExp("id: '" + id + "'[^\\n]*onLost: \\{ to: 'im-pick' \\}").test(fiB)) &&
     ['im-tab', 'im-file', 'im-svc', 'im-log', 'im-logm'].every(id => new RegExp("id: '" + id + "'[^\\n]*onLost: \\{ to: 'im-end' \\}").test(fiB)) && /\|\| dnCell\(n\);\n  \}/.test(fiB) &&
     /k: 'd-fixed', init: function \(\) \{ fxWas = \{ fresh: fxFresh\(\) \}; \}/.test(T0) && /k: 'd-impl', init: function \(\) \{ imWas = \{ fresh: imFresh\(\) \}; \}/.test(T0),
    'the bridge and implant chapters cannot loop or hang: a pick step always has a target, a finished part is never asked again, a rerun explains what is there, and closing a chapter closes the implant record');
  // (٤ي) فصلا «ملف التقويم» و«خريطة الوجه» (ج5 — 28/12/2026)
  const ofS = T0.indexOf('function orCase() {'), ofB = ofS > -1 ? T0.slice(ofS, T0.indexOf('/* عناوينُ مجموعات قائمة الفصول')) : '';
  const orB = ofB.slice(0, ofB.indexOf('function fcBtn() {')), fcB = ofB.slice(ofB.indexOf('function fcBtn() {'));
  const PP = F['patient-profile.html'], OJ = F['pp-ortho.js'], FJ = F['pp-face.js'];
  ok(orB.length > 6000 && /id="tabBtnOrtho"/.test(PP) && /id="orthSubtabs"/.test(PP) && /id="orthBody"/.test(PP) && /id="orthActions"/.test(PP) &&
     ['summary', 'visits', 'appliance', 'photos', 'dx', 'plan', 'ceph'].every(k => new RegExp('data-sub="' + k + '"').test(PP) && new RegExp("orGo\\('" + k + "'\\)").test(orB)) &&
     /id="orthCaseModal"/.test(PP) && /id="orthVisitModal"/.test(PP) && /id="orthCaseStatus"/.test(PP) && /id="orthCaseStart"/.test(PP) && /onclick="orthCaseSave\(\)"/.test(PP) &&
     /orthCaseOpen\(\\'new\\'\)/.test(OJ) && /onclick="orthVisitOpen\(\)"/.test(OJ) && ['orth-box', 'orth-span', 'orth-cost', 'orth-tracks', 'orth-app-scroll'].every(c => OJ.includes(c)) && /assessment: \{/.test(OJ),
    'the orthodontics chapter points at the live tab, its sub-tabs, the case and visit windows and the boxes each sub-tab draws');
  ok(['🔄 تغيير الحالة', '✏️ بيانات الملف', '📋 تعديل التشخيص', '🖨 طباعة الملف', '＋ زيارة جديدة', '✏️ تعديل الحاصرات', '💰 خطة أقساط للتقويم', '＋ فتح ملف تقويم'].every(x => OJ.includes(x) && orB.includes(x)) &&
     /✨ اقتراح النقاط/.test(F['ceph.js']) && /✨ اقتراح النقاط/.test(orB) && /Steiner · Downs · McNamara/.test(F['ceph.js'] + OJ) && /حفظ الملف/.test(PP),
    'the orthodontics chapter names the file buttons as the page writes them');
  ok(!/orthVisitSave|orthBrSave|orthDxSave|orthPlanSave|orthStatusSave|orthCaseDelete|orthCharge\(/.test(orB) && (orB.match(/orthCaseSave\(\)/g) || []).length === 2 && /st\.value = 'assessment'/.test(orB) &&
     /\['orthCaseModal', 'orthVisitModal', 'orthDxModal', 'orthPlanModal', 'orthStatusModal', 'faceSaveModal', 'rxModal', 'rxTemplatesModal', 'postOpModal'\]\.forEach/.test(T0) && ['orthDxModal', 'orthPlanModal', 'orthStatusModal', 'faceSaveModal'].every(id => new RegExp('id="' + id + '"').test(PP)),
    'the orthodontics chapter saves one thing only — a file «under study», which is documentation: no visit, no fee, no bracket change — and closing a chapter closes its windows unsaved');
  const orNeed = [...orB.matchAll(/id: '(or-[\w-]+)'[^\n]*?need: [^\n]*?onLost: (LOST_OR|\{ to: '([\w-]+)' \})/g)].map(m => [m[1], m[3] || 'or-end']);
  const orIds = [...orB.matchAll(/id: '(or-[\w-]+)'/g)].map(m => m[1]);
  ok(orNeed.length === 15 && orNeed.every(([id, to]) => orIds.includes(to) && (to === 'or-tab' || to === 'or-open' || orIds.indexOf(to) > orIds.indexOf(id))) && /var LOST_OR = \{ to: 'or-end' \};/.test(orB) &&
     /id: 'or-tab'[^\n]*sel: function \(\) \{ return \$\('#tabBtnOrtho'\); \}/.test(orB) && /id: 'or-open'[^\n]*\|\| orBody\(\); \}/.test(orB) && /done: function \(\) \{ return orCaseOn\(\) \|\| orCase\(\); \}/.test(orB) &&
     /id: 'or-end', final: true, chapEnd: true/.test(orB),
    'the orthodontics chapter cannot loop or hang: a lost screen only moves forward (or back to the two steps that always have a target), and a file that is already open skips its opening steps');
  ok(fcB.length > 3000 && /id="tabBtnFace"/.test(PP) && /id="faceSaveBtn"/.test(PP) && /id="faceCanvas"/.test(FJ) && ['face-prods', 'face-side-panel', 'face-note'].every(c => FJ.includes(c)) &&
     /FACE_TREATMENTS = _allTx\.filter/.test(F['pp-core.js']) && /window\.FACE_TREATMENTS/.test(fcB) &&
     ['🔁 تكرار آخر جلسة', '📍 نقطة حرة', '💾 حفظ الجلسة'].every(x => PP.includes(x) && fcB.includes(x)) && /↔ مقارنة قبل \/ بعد/.test(FJ) && /↔ مقارنة قبل \/ بعد/.test(fcB) && /＋ صورة/.test(FJ) && /＋ صورة/.test(fcB) &&
     /💉 تجميل الوجه \(بوتوكس · فيلر\)/.test(F['settings.html']) && /تفعيل تجميل الوجه/.test(F['settings.html']) && /💉 تجميل الوجه \(بوتوكس · فيلر\)/.test(fcB) && /تفعيل تجميل الوجه/.test(fcB),
    'the face-map chapter points at the live tab and names its buttons and the setting that turns it on as the pages write them');
  const fcWhen = id => (fcB.match(new RegExp("id: '" + id + "'[^\\n]*?when: (\\w+)")) || [])[1] || '';
  ok(fcWhen('fc-off') === 'fcHid' && fcWhen('fc-how') === 'fcHid' && fcWhen('fc-tab') === 'fcVis' && fcWhen('fc-noprod') === 'fcNoProds' && ['fc-prod', 'fc-face', 'fc-pts', 'fc-save'].every(id => fcWhen(id) === 'fcProds') &&
     !fcWhen('fc-start') && !fcWhen('fc-more') && !fcWhen('fc-end') && /id: 'fc-more', center: true/.test(fcB) && /id: 'fc-end', final: true, chapEnd: true, center: true/.test(fcB) &&
     ['fc-noprod', 'fc-prod', 'fc-face', 'fc-pts', 'fc-save'].every(id => new RegExp("id: '" + id + "'[^\\n]*need: fcOn, onLost: LOST_FC").test(fcB)) && /var LOST_FC = \{ to: 'fc-more' \};/.test(fcB) &&
     !/faceOpenSave|faceAddPoint|faceToggleFree|faceRepeat|FACE\.on\s*=/.test(fcB),
    'the face-map chapter is there for every clinic: it explains and shows where to turn the feature on while the tab is hidden, walks the tab when it is shown, and never adds a point or saves a session');
  // (٤ك) فصل «الوثائق» (ج6 — 28/12/2026)
  const dcS = T0.indexOf('function dcPane(n) {'), dcB = dcS > -1 ? T0.slice(dcS, T0.indexOf('/* عناوينُ مجموعات قائمة الفصول')) : '';
  ok(dcB.length > 4000 && ['files', 'rx', 'postop'].every(n => new RegExp("switchTab\\('" + n + "',this\\)").test(PP) && new RegExp('id="tab-' + n + '"').test(PP) && new RegExp("tabBtn\\('" + n + "'\\)").test(dcB)) &&
     /id="pfUploadCategory"/.test(PP) && /id="pfDropZone"/.test(PP) && /onclick="openRxModal\(\)"/.test(PP) && /onclick="openPostOpModal\(\)"/.test(PP) && /id="rxModal"/.test(PP) && /id="postOpModal"/.test(PP) &&
     /class="pp-tabgroup" role="group" aria-label="الوثائق"/.test(PP) && /id="consentRow"[^>]*><span class="ikey">موافقات العلاج</.test(PP),
    'the documents chapter points at the three live tabs, the upload type and drop zone, and the prescription and instructions windows');
  ok(['📷 تصوير بالكاميرا', '📸 كاميرا الفم', '📁 تعبئة من قالب', '📚 مكتبة SyDent الجاهزة', '📁 قوالبي الخاصة', 'روشتة جديدة', 'تعليمات جديدة'].every(x => PP.includes(x) && dcB.includes(x)) &&
     ['📋 نسخ', '🖨️ طباعة'].every(x => F['pp-clinical.js'].includes(x) && dcB.includes(x)) && ['شكل الدواء', 'العيار', 'الكمية كل مرة', 'التكرار', 'المدة'].every(x => F['pp-clinical.js'].includes('<span>' + x + '</span>')) &&
     /SyXrayViewer\.open\(/.test(F['pp-extras.js']) && /var KINDS = \['arrow', 'circle', 'text', 'ruler'\]/.test(F['xray-viewer.js']) && /أرشيف الأشعة/.test(F['sidebar.js']) && /أرشيف الأشعة/.test(dcB),
    'the documents chapter names the buttons, the drug fields and the viewer tools as the page has them');
  const dcNeed = [...dcB.matchAll(/id: '(dc-[\w-]+)'[^\n]*?need: \w+, onLost: \{ to: '([\w-]+)' \}/g)].map(m => [m[1], m[2]]);
  const dcIds = [...dcB.matchAll(/id: '(dc-[\w-]+)'/g)].map(m => m[1]);
  ok(dcNeed.length === 6 && dcNeed.every(([id, to]) => dcIds.includes(to) && (/^dc-(rx|post)$/.test(to) || dcIds.indexOf(to) > dcIds.indexOf(id))) &&
     ['dc-files', 'dc-rx', 'dc-post'].every(id => new RegExp("id: '" + id + "'[^\\n]*reveal: true[^\\n]*sel: function \\(\\) \\{ return tabBtn\\('").test(dcB)) && /id: 'dc-view', center: true/.test(dcB) && /id: 'dc-consent', center: true/.test(dcB) &&
     !/savePrescription|savePostOp|pfOnFilesPicked|pfCamPick|pfLiveCam|deletePrescription|deletePostOp/.test(dcB) &&
     /'faceSaveModal', 'rxModal', 'rxTemplatesModal', 'postOpModal'\]\.forEach/.test(T0) && /id="rxTemplatesModal"/.test(PP),
    'the documents chapter saves nothing and cannot hang: each tab step scrolls the tab bar to its tab, a lost window moves forward or back to a tab step, and closing a chapter closes the two windows unsaved');
  // (٤م) فصل «جلسات المتابعة» (طلب المالك 31/12/2026): بعد «المعالجة اللبية» بالأساسيات — زيارةٌ تمّت ثم الزيارة التالية مربوطةً بموعد البطاقة
  const fuS = T0.indexOf('function fuOn() {'), fuB = fuS > -1 ? T0.slice(fuS, T0.indexOf('/* ═══ فصولُ التشخيص')) : '';
  const FUJ = F['pp-followup.js'], fuIds = [...fuB.matchAll(/id: '(fu[\w-]*)'/g)].map(m => m[1]);
  const fuLost = [...fuB.matchAll(/\b(LOST_FUP?) = \{ to: '([\w-]+)' \}/g)].map(m => m[2]).concat([...fuB.matchAll(/onLost: \{ to: '([\w-]+)' \}/g)].map(m => m[1]));
  ok(/\{ k: 'd-endo'[^\n]*\n    \{ k: 'd-fu'[^\n]*g: 'basic' \},\n    \{ k: 'd-dx'/.test(T0) && fuIds.length >= 12 && new Set(fuIds).size === fuIds.length && fuLost.length >= 4 && fuLost.every(t => fuIds.includes(t) || t === 'fu0-save') &&
     /FU0_SAVE\.id = 'fu0-save'; FU0_SAVE\.when = fuNoBase;/.test(fuB) && /FU0_TAB\.when = fuNoBase;/.test(fuB) && (fuB.match(/when: fuNoBase/g) || []).length === 3 &&
     /function fuNoBase\(\) \{ return !\(window\.sessions \|\| \[\]\)\.some\(function \(x\) \{ return x && !x\.parent_id && \(x\.status \|\| 'completed'\) === 'completed' && !!x\.followup_state; \}\); \}/.test(fuB),
    'the follow-up chapter sits after «Root canals» in the basics, continues on a treatment already in progress and records the root canal first only on a card that has none');
  ok(['fuModal', 'fuBase', 'fuTabs', 'fuDateRow', 'fuStepGroup', 'fuSteps', 'fuStep', 'fuStepEdit', 'fuLast', 'fuSaveBtn', 'fuApptGroup'].every(id => fuB.includes("'#" + id) || fuB.includes("('" + id + "')") || fuB.includes('#' + id + ' ')) &&
     /data-test="pp-session-followup"/.test(FUJ) && /data-test="pp-fu-toggle"/.test(FUJ) && /class="fu-step"/.test(FUJ) && /class="fu-row'/.test(FUJ) && /class="fu-tag"/.test(FUJ) &&
     /class="fu-tab" role="tab" aria-selected="false" data-mode="plan"/.test(PP) && /b\.classList\.toggle\('on', on\)/.test(FUJ) && /data-sy-kind/.test(F['sy-modal.js']),
    'every control the follow-up chapter points at exists: the ＋ Follow-up chip, the window\'s parts, the step chips, the next-visit tab, the follow-ups toggle and the follow-up rows');
  ok(/\['fuModal', 'fuPickModal', 'sessEditModal'\]\.forEach/.test(T0) && /id: 'fu-ask'[^\n]*sel: function \(\) \{ return fuAskBtn\(\) \|\| \(fuOn\(\) \? \$\('#fuModal \.fu-tab\[data-mode="plan"\]'\) : fuChip\(\)\); \}/.test(fuB) && /act: \{ done: fuPlanOn,/.test(fuB) &&
     /if \(fuAskBtn\(\)\) return true;\n    if \(!fuSavedAt\) fuSavedAt = Date\.now\(\);\n    return Date\.now\(\) - fuSavedAt > 2500;/.test(fuB) && /id: 'fu-psave'[^\n]*need: function \(\) \{ return fuPlanOn\(\) \|\| fuKidN\('planned'\) > fuPlanBase; \}/.test(fuB) &&
     /id: 'fu-rows'[^\n]*closest\('td'\)/.test(fuB) && !/fuOpen\(|fuSave\(|fuSetMode\(|fuLinkAppt\(|session_followup/.test(fuB),
    'the follow-up chapter cannot hang or loop: it waits for the next-visit question and still finds its way without it, a saved visit is never asked again, closing the chapter closes the window, and it only reads the screen');
  const fuDemo = PP.slice(PP.indexOf('var IS_DEMO = '));
  ok(/var plan = name === 'session_followup_plan';/.test(fuDemo) && /session_followup_add/.test(fuDemo) && /fb\.followup_state = \(!plan && args\.p_close\) \? 'closed' : 'open';/.test(fuDemo) &&
     /if \(b !== 'upcoming'\) return false;/.test(FUJ) && /_fuAppt = fuApptDefault\(fuApptsHere\(base\)\);/.test(FUJ) && /if \(!await fuLinkAppt\(kids\[i\], appt, kb2\)\) return;/.test(FUJ) &&
     /if \(await SyDialog\.confirm\(\{\s*title: '✅ حُفظت زيارة اليوم', message: fuNextAskText\(base\), confirmText: '📅 احجز الزيارة القادمة'/.test(FUJ),
    'the demo card can run the follow-up chapter in memory: it mirrors recording and planning a visit, its upcoming appointment is offered and preselected, saving links the visit to it, and an unfinished treatment asks for the next visit');
  const fuAr = ['＋ متابعة', 'حفظ جلسة المتابعة', '📅 احجز الزيارة القادمة', '🔗 حفظ واربط بالموعد', '📅 حفظ واحجز الموعد', 'آخر جلسة — اكتمل العلاج', '✏️ تعديل القائمة', '📅 غير محجوزة', '✅ زيارة تمّت', '📅 الزيارة التالية', '➕ موعد جديد', '✅ اكتمل العلاج', '⏹ توقّف العلاج', '🔁 تسجيل زيارة متابعة', 'استعادة الافتراضي', '⏳ مستمر', 'زيارة متابعة؟', 'علاج قيد الإنجاز بلا موعد قادم', 'المتابعات (', 'غسل أقنية', 'حشو أقنية'];
  const fuEn = ['＋ Follow-up', 'Save follow-up session', '📅 Book the next visit', '🔗 Save and link to the appointment', '📅 Save and book the appointment', 'Last session — the treatment is complete', '✏️ Edit the list', '📅 Not booked', '✅ Visit done', '📅 Next visit', 'New appointment', '✅ The treatment is complete', '⏹ Treatment stopped', '🔁 Record a follow-up visit', 'Restore defaults', '⏳ Ongoing', 'A follow-up visit?', 'Treatment in progress, no upcoming appointment', 'Follow-ups (', 'Canal irrigation', 'Canal obturation'];
  const fuPages = FUJ + PP + F['pp-dental.js'] + F['appt-followup.js'] + F['index.html'] + F['appt-time.js'], fuTxt = fuB.replace(/<\/?b>/g, '');
  const fuArLost = fuAr.filter(x => !fuPages.includes(x) || !fuTxt.includes(x)), fuEnLost = fuEn.filter(x => !(F['i18n-en.js'] + FUJ).includes(x) || !fuTxt.toLowerCase().includes(x.toLowerCase()));
  ok(fuArLost.length === 0 && fuEnLost.length === 0, 'the follow-up chapter names the buttons as the page writes them, in Arabic and in the dictionary\'s English (' + fuAr.length + ')' + (fuArLost.length || fuEnLost.length ? ' — ' + fuArLost.concat(fuEnLost).join(' | ') : ''));
  // (٤ن) تبويب «المواعيد» بفصل الموعد (1/1/2027): شرحٌ على سجلّ البطاقة التجريبية — القادم والتذكير · الفلاتر ونسبة الحضور · ما حضره وما فاته · يوم الموعد
  const apS = T0.indexOf('function apClosed() {'), apB = apS > -1 ? T0.slice(apS, T0.indexOf('/* ═══ خطة العلاج والبدائل')) : '';
  const apTab = apB.slice(apB.indexOf("id: 'da-tab'"), apB.indexOf("title: { ar: 'مع المخبر'"));
  const apIds = ['da-tab', 'da-next', 'da-remind', 'da-chips', 'da-att', 'da-miss', 'da-day'];
  const apSeed = PP.slice(PP.indexOf("appointments: [\n      { id:'demo-a1'"), PP.indexOf('teeth_status: ['));
  ok(apIds.every(id => new RegExp("id: '" + id + "'[^\\n]*need: apClosed").test(apTab)) && !/\bact: \{/.test(apTab) && !/ppApptRemind|ppApptRebook|recordApptTime|data-appt-act="(rebook|stage)"\]'\)\.click/.test(apTab) &&
     /function apRow\(id\) \{ return \$\('#apptsContent \[data-appt-open="' \+ id \+ '"\]'\); \}/.test(apB) && ['demo-a3', 'demo-a4', 'demo-a1'].every(id => apTab.includes("apRow('" + id + "')")) &&
     /data-appt-open="' \+ id \+ '"/.test(F['pp-appt.js']) && /id="apptsSummary"/.test(PP) && /id="apptsChips"/.test(PP) && /class="appts-next"/.test(F['pp-appt.js']) && /data-appt-act="remind"/.test(F['pp-appt.js']),
    'the appointments-tab steps only explain — no tap writes or sends — each stays in the chapter until its screen is drawn, and the rows they point at are the demo card\'s own');
  ok(/\{ id:'demo-a2'[^}]*date:_d\(\d+\)[^}]*status:'completed'[^}]*dismissed_at:_at\(/.test(apSeed) && /\{ id:'demo-a3'[^}]*date:_d\(\d+\)[^}]*status:'completed'[^}]*dismissed_at:_at\(/.test(apSeed) &&
     /\{ id:'demo-a4'[^}]*date:_d\(\d+\)[^}]*status:'no_show'[^}]*arrived_at:null/.test(apSeed) && (apSeed.match(/\{ id:'demo-a\d+'/g) || []).length === 4 && (apSeed.match(/date:_fd\(/g) || []).length === 1 &&
     /var _at = function\(days, hm\)/.test(PP) && /var resolved = g\.attended\.length \+ g\.missed\.length;\n  if \(resolved >= 3\)/.test(F['pp-appt.js']) && ['حشوة', 'قلع', 'تنظيف'].every(t => apSeed.includes("type:'" + t + "'") && new RegExp('"' + t + '": "[A-Z]').test(F['i18n-en.js'])),
    'the demo card carries a short appointment history in memory — two attended, one missed and not rebooked, all in the past so only the fitting appointment is offered for linking — enough for the attendance rate, with type names that have English');
  ok(/"الحضور": "Attendance",/.test(F['i18n-en.js']) && /"لم يُعَد حجزه": "Not rebooked",/.test(F['i18n-en.js']) && /"📅 إعادة حجز": "📅 Rebook",/.test(F['i18n-en.js']) && /\[\/\^\\\(\(\\d\+\) من \(\\d\+\)\\\)\$\/, '\(\$1 of \$2\)'\]/.test(F['i18n-en.js']) &&
     ['Not rebooked', '📅 Rebook', 'Attendance', '↻ Rebooked'].every(x => apTab.replace(/<\/?b>/g, '').includes(x)),
    'the appointments tab reads in English — attendance, «Not rebooked», «Rebook» and «(2 of 3)» — and the chapter uses the same words');
  // (٤س) فصلا «فحص اللثة» و«الملف والسجل» (1/1/2027): ما بقي بلا خطوة بالبطاقة
  const peS = T0.indexOf('function peNew() {'), peB = peS > -1 ? T0.slice(peS, T0.indexOf('/* الملف والسجل (مراجعة')) : '';
  const dkS = T0.indexOf('function fileOn() {'), dkB = dkS > -1 ? T0.slice(dkS, T0.indexOf('var D_LAB = ')) : '';
  const MJ = F['pp-modules.js'];
  ok(/\{ k: 'd-plan'[^\n]*\n    \{ k: 'd-perio'[^\n]*g: 'dx' \},\n    \{ k: 'd-lab'/.test(T0) && !/perioSave\(|perioDeleteExam|perioSetVal|\.value = /.test(peB) &&
     /var pn = document\.getElementById\('perioNewModal'\); if \(pn && pn\.style\.display === 'flex'\) \{ pn\.style\.display = 'none';/.test(T0) && /if \(Date\.now\(\) - peAt < 2500\) return; peAt = Date\.now\(\); t\.click\(\);/.test(peB) &&
     ['pe-form', 'pe-create', 'pe-grid', 'pe-stats', 'pe-cmp'].every(id => new RegExp("id: '" + id + "'[^\\n]*onLost: LOST_PE").test(peB)) && /LOST_PE = \{ to: 'pe-new' \}/.test(peB) && /id: 'pe-new'[^\n]*firstShown\(\$\$\('#tab-perio \[onclick="perioNewExam\(\)"\]'\)\)/.test(peB) &&
     /document\.getElementById\('perioNewModal'\)\.style\.display = 'flex';/.test(MJ) && /document\.getElementById\('perioBody'\)\.style\.display  = has \? 'block' : 'none';/.test(MJ) && /id: 'pe-grid', reveal: true/.test(peB),
    'the perio chapter opens one empty exam and explains the chart without typing or saving: its steps read the page\'s own show/hide, a lost screen returns to the «new exam» button that is always there, «Create» is not tapped twice, and closing the chapter hides the dialog');
  ok(/\{ k: 'd-appt'[^\n]*g: 'acct' \},\n    \{ k: 'd-card'[^\n]*g: 'file' \}\n/.test(T0) && !/\bact: \{/.test(dkB.slice(dkB.indexOf('var D_CARD'))) && /id="familyCard"/.test(PP) && /id="dentSeg"/.test(PP) && /id="dentSegShow"/.test(PP) && /getElementById\('pFlags'\)/.test(F['pp-extras.js']) &&
     /➕ سن زائد<\/button>/.test(F['pp-dental.js']) && dkB.includes('➕ سن زائد') && /آخر 100 عملية/.test(PP) && dkB.includes('آخر 100 عملية') && /id="tab-audit"/.test(PP) && /id="tab-timeline"/.test(PP) &&
     /if \(!isNaN\(age\) && age <= 6\) \{ dentitionMode = 'primary'/.test(F['pp-dental.js']),
    'the «file and history» chapter only explains — flags, family, dentition, supernumerary tooth, no-tooth and group sessions, changes, all events — on controls that exist, with the page\'s own words');
  // (٤ل) بلاغ المالك 28/12/2026: الجولة على بطاقةٍ تجريبية كُتب عليها قبلها كانت تدور إلى أولها
  const PPd = F['patient-profile.html'];
  ok(/window\.__demoTouched = false;/.test(PPd) && /var QUIET = \{ staff_messages:1, audit_log:1, clinic_employees:1, clinic_doctors:1 \};\n  function touch\(t\)\{ if \(!QUIET\[t\]\) window\.__demoTouched = true; \}/.test(PPd) && /if \(b\._op !== 'select'\) touch\(b\._t\);/.test(PPd) && /if \(mode !== 'select'\) touch\(table\);/.test(PPd) &&
     /if \(\/\^\(session_\|followup_steps_save\|tooth_canals_save\)\/\.test\(name\)\) touch\(\);/.test(PPd),
    'every write to the demo card — tables, clinic overlays and mirrored functions — marks it as used, and background housekeeping does not');
  ok(/closePicker\(\); if \(!needFresh\(ck\)\) start\(ck, 0\);/.test(T0) && /if \(needFresh\(HOME\)\) return; var s = load\(HOME\);/.test(T0) && /if \(!isDemo\(\) \|\| window\.__demoTouched !== true\) return false;/.test(T0) &&
     /if \(fc && chapOf\(fc\) > -1\) \{ startFresh\(fc, 0\); return; \}/.test(T0) && /history\.replaceState\(history\.state, '', 'patient-profile\.html\?id=demo'/.test(T0),
    'a chapter picked from the list, and the file tour, start on a fresh demo card when the current one was used — and a page refresh does not restart them');
  ok(/bk > -1 && bk < idx && \(loops\[idx\] = \(loops\[idx\] \|\| 0\) \+ 1\) > 1\) \{ later\(\); toast\(T\(UI\.stuck\)\); return; \}/.test(T0) && /active = true; loops = \{\};/.test(T0),
    'a step whose screen never comes sends the chapter back once at most — the second time it stops and says so instead of looping');
  // (٥) البطاقة التجريبية
  const pp = F['patient-profile.html'];
  const demoStart = pp.indexOf('var IS_DEMO = '), demoEnd = pp.indexOf('real.from = function', demoStart);
  const demo = demoStart > -1 ? pp.slice(demoStart, demoEnd) : '';
  ok(/ovRows\('labs'\)\.push\(\{ id:'demo-lab1'[^}]*is_active:true/.test(demo), 'the demo card has an active «Demo lab» in its local overlay only');
  ok(/appointments: \[\s*\{ id:'demo-a1'[^}]*date:_fd\(\d+\)[^}]*status:'confirmed'/.test(demo), 'the demo card has an upcoming fitting appointment in memory');
  ok(/'مخبر تجريبي': 'Demo lab'/.test(F['i18n-en.js']) && /'تركيب تاج': 'Crown fitting'/.test(F['i18n-en.js']), 'the demo lab and appointment names have English entries');
  return out;
}

function demoS0(F) { return F['patient-profile.html'].indexOf('var IS_DEMO = '); }
function demoS1(F) { return F['patient-profile.html'].indexOf('real.from = function', demoS0(F)); }
function files() {
  const F = {};
  ['tour.js', 'sidebar.js', 'patient-profile.html', 'labs.html', 'inventory.html', 'pp-core.js', 'index.html', 'lab-files.js', 'lab-stages.js', 'pp-dental.js', 'pp-clinical.js', 'i18n-en.js', 'pp-modules.js', 'pp-canals.js', 'pp-followup.js', 'pp-appt.js', 'pp-plan.js', 'sy-modal.js', 'pp-denture.js', 'pp-denture-svc.js', 'pp-implant-file.js', 'pp-bridge-svc.js', 'pp-implant-svc.js', 'pp-ortho.js', 'pp-face.js', 'ceph.js', 'settings.html', 'pp-extras.js', 'xray-viewer.js', 'appt-followup.js', 'appt-time.js'].forEach(f => { F[f] = R(f); });
  return F;
}

const F = files();
const res = run(F);
const bad = res.filter(r => !r[0]);
res.forEach(r => console.log((r[0] ? '✓ ' : '✗ ') + r[1]));

if (process.argv.includes('--self-test')) {
  const M = [
    ['drop an English body', f => { f['tour.js'] = f['tour.js'].replace(", en: 'Your clinic day at a glance", ", xx: 'Your clinic day at a glance"); }],
    ['Arabic inside English', f => { f['tour.js'] = f['tour.js'].replace("en: 'Reports'", "en: 'التقارير'"); }],
    ['a sidebar link that does not exist', f => { f['tour.js'] = f['tour.js'].replace("nav('inventory.html')", "nav('stock.html')"); }],
    ['an id that does not exist', f => { f['tour.js'] = f['tour.js'].replace("$('#labOrderSaveBtn')", "$('#labOrderSaveButton')"); }],
    ['a tab that does not exist', f => { f['tour.js'] = f['tour.js'].replace("goTab('payments')", "goTab('billing')"); }],
    ['sidebar stops loading the tour', f => { f['sidebar.js'] = f['sidebar.js'].replace('loadTour(activeId);\n}', '\n}'); }],
    ['the tour writes to the database', f => { f['tour.js'] = f['tour.js'].replace('function goTab(name) {', 'function goTab(name) { window.sb.from("x");'); }],
    ['the demo lab is inactive', f => { f['patient-profile.html'] = f['patient-profile.html'].replace("notes:'', is_active:true, created_at:_ts(30)", "notes:'', created_at:_ts(30)"); }],
    ['the demo appointment is gone', f => { f['patient-profile.html'] = f['patient-profile.html'].replace("{ id:'demo-a1'", "{ id:'demo-x1'"); }],
    ['the demo chapter picks a crown that is not built in', f => { f['tour.js'] = f['tour.js'].split("pickToothTreatment\\('crown'").join("pickToothTreatment\\('crown_x'"); }],
    ['the card is marked as Arabic content', f => { f['tour.js'] = f['tour.js'].replace("el.card.tabIndex = -1;", "el.card.tabIndex = -1; el.card.setAttribute('data-i18n-skip', '');"); }],
    ['the tour self-starts under automation', f => { f['tour.js'] = f['tour.js'].replace('!st.done && !st.snoozed && !automated', '!st.done && !st.snoozed'); }],
    ['sidebar stops loading the inventory tour', f => { f['sidebar.js'] = f['sidebar.js'].replace("'labs', 'inventory'].indexOf", "'labs'].indexOf"); }],
    ['an inventory button that does not exist', f => { f['tour.js'] = f['tour.js'].replace('[onclick="openCountModal()"]', '[onclick="openStockCount()"]'); }],
    ['the expiry window changes without the tour', f => { f['inventory.html'] = f['inventory.html'].replace('if (days <= 30) return', 'if (days <= 45) return'); }],
    ['the inventory tour is gone', f => { f['tour.js'] = f['tour.js'].replace('labs: LABS, inventory: INVENTORY', 'labs: LABS'); }],
    ['the tooth steps no longer jump ahead to the open lab window', f => { f['tour.js'] = f['tour.js'].split('ahead: AHEAD_LAB, ').join(''); }],
    ['no wait after «Save + send to lab»', f => { f['tour.js'] = f['tour.js'].replace("labWaitUntil = Date.now() + 15000", "labWaitUntil = 0"); }],
    ['the session edit button is renamed', f => { f['patient-profile.html'] = f['patient-profile.html'].split('data-test="pp-session-edit"').join('data-test="pp-session-change"'); }],
    ['the canal line loses its class', f => { f['pp-canals.js'] = f['pp-canals.js'].split('class="cn-line').join('class="cn-row'); }],
    ['the demo card forgets the canal card', f => { f['patient-profile.html'] = f['patient-profile.html'].replace("name === 'tooth_canals_save'", "name === 'tooth_canals_put'"); }],
    ['a bearer choice is reworded in the window', f => { f['patient-profile.html'] = f['patient-profile.html'].replace('<span>مشترك حسب نسبة الطبيب</span>', '<span>مناصفة</span>'); }],
    ['the canal window step bounces back to its opener', f => { f['tour.js'] = f['tour.js'].replace("need: canalOn, onLost: { to: 'de-end' }", "need: canalOn, onLost: { to: 'de-cn' }"); }],
    ['the adjustment window step bounces back to its opener', f => { f['tour.js'] = f['tour.js'].replace("need: adjOn, onLost: { to: 'dp-end' }", "need: adjOn, onLost: { to: 'dp-adj' }"); }],
    ['closing a chapter leaves the canal window open', f => { f['tour.js'] = f['tour.js'].replace("'apptModal', 'canalModal', 'adjModal', 'regionalAreaModal', 'implantModal'].forEach", "'apptModal', 'adjModal', 'regionalAreaModal', 'implantModal'].forEach"); }],
    ['a follow-up step is renamed in the window', f => { f['pp-followup.js'] = f['pp-followup.js'].replace("endodontics: ['غسل أقنية', 'ضماد دوائي'", "endodontics: ['غسل أقنية', 'ضماد'"); }],
    ['a post leaves the default catalogue', f => { f['tour.js'] = f['tour.js'].replace('وتد فايبر ووتد برغي', 'وتد'); }],
    ['the appointment type placeholder is reworded', f => { f['pp-appt.js'] = f['pp-appt.js'].replace("'— بدون تحديد —'", "'— اختر —'"); }],
    ['the implants tab is always shown', f => { f['patient-profile.html'] = f['patient-profile.html'].replace(/(id="tabBtnImplant"[^>]*) style="display:none;"/, '$1'); }],
    ['the denture chapter reuses a diagnosis tooth', f => { f['tour.js'] = f['tour.js'].replace('var DN_A = 31, DN_B = 41', 'var DN_A = 33, DN_B = 41'); }],
    ['the denture chapter reuses the extracted seed tooth', f => { f['tour.js'] = f['tour.js'].replace('var DN_A = 31, DN_B = 41', 'var DN_A = 31, DN_B = 36'); }],
    ['the denture is picked by a fixed name', f => { f['tour.js'] = f['tour.js'].replace("t.target_part === 'denture_partial' && t.is_active !== false", "t.name === 'جهاز' && t.is_active !== false"); }],
    ['a clinic without denture treatments gets steps that cannot run', f => { f['tour.js'] = f['tour.js'].replace("init: function () { dnWas = { fresh: dnFresh(), tx: dnHasTx() }; }, ", ''); }],
    ['the edentulism switch loses its attribute', f => { f['pp-denture.js'] = f['pp-denture.js'].replace("data-dent-scope=\"' + o[0] + '\"", "data-scope=\"' + o[0] + '\""); }],
    ['the denture chapter completes the denture', f => { f['tour.js'] = f['tour.js'].replace("id: 'dn-planned', ico: '📌', when: dnNewTx,", "id: 'dn-planned', ico: '📌', when: dnNewTx, prep: function () { window.pickStatus('completed'); return 0; },"); }],
    ['a clasp button is renamed in the denture window', f => { f['pp-denture-svc.js'] = f['pp-denture-svc.js'].split('＋ ضمّة على الرسم').join('＋ ضمّة'); }],
    ['closing a chapter leaves the denture picker open', f => { f['tour.js'] = f['tour.js'].replace("'adjModal', 'regionalAreaModal', 'implantModal'].forEach", "'adjModal', 'implantModal'].forEach"); }],
    ['a lost denture screen bounces to a step that may be skipped', f => { f['tour.js'] = f['tour.js'].replace("id: 'dn-banner', ico: '🏷️', need: function () { return !!dnSess(); }, onLost: { to: 'dn-end' }", "id: 'dn-banner', ico: '🏷️', need: function () { return !!dnSess(); }, onLost: { to: 'dn-save' }"); }],
    ['a chapter loses its group', f => { f['tour.js'] = f['tour.js'].replace(/(\{ k: 'd-fill'[^\n]*), g: 'basic' \}/, '$1 }'); }],
    ['a group is split in two runs', f => { f['tour.js'] = f['tour.js'].replace(/(\{ k: 'd-fill'[^\n]*), g: 'basic' \}/, "$1, g: 'acct' }"); }],
    ['a group has no title', f => { f['tour.js'] = f['tour.js'].replace("pros: { ar: 'المخبر والتعويضات', en: 'Lab and prosthetics' }, ", ''); }],
    ['the bridge gap is not between its abutments', f => { f['tour.js'] = f['tour.js'].replace('var FX_G = 22, FX_A = 21, FX_B = 23', 'var FX_G = 22, FX_A = 21, FX_B = 24'); }],
    ['the plan chapter takes a bridge abutment back', f => { f['tour.js'] = f['tour.js'].replace('var PL_POOL = [11, 12]', 'var PL_POOL = [11, 21]'); }],
    ['the implant chapter reuses a diagnosis tooth', f => { f['tour.js'] = f['tour.js'].replace('IM_T = 13,', 'IM_T = 14,'); }],
    ['the implant chapter completes the implant', f => { f['tour.js'] = f['tour.js'].replace("id: 'im-planned', ico: '📌', when: imNew,", "id: 'im-planned', ico: '📌', when: imNew, prep: function () { window.pickStatus('completed'); return 0; },"); }],
    ['the implant file card loses its class', f => { f['pp-implant-file.js'] = f['pp-implant-file.js'].replace('class="imf-card"', 'class="imf-box"'); }],
    ['the bridge unit row is renamed', f => { f['patient-profile.html'] = f['patient-profile.html'].replace('id="bridgeUnitRow"', 'id="bridgeUnits"'); }],
    ['a lost implant screen bounces to a step that may be skipped', f => { f['tour.js'] = f['tour.js'].replace("id: 'im-file', ico: '🦴', need: imTabOn, onLost: { to: 'im-end' }", "id: 'im-file', ico: '🦴', need: imTabOn, onLost: { to: 'im-tab' }"); }],
    ['closing a chapter leaves the implant record open', f => { f['tour.js'] = f['tour.js'].replace("'regionalAreaModal', 'implantModal'].forEach", "'regionalAreaModal'].forEach"); }],
    ['a bridge rerun records a second bridge', f => { f['tour.js'] = f['tour.js'].replace("init: function () { fxWas = { fresh: fxFresh() }; }, ", ''); }],
    ['the orthodontics chapter saves a visit', f => { f['tour.js'] = f['tour.js'].replace("doIt: function () { var b = orIn('[onclick=\"orthVisitOpen()\"]'); if (b) b.click(); } },", "doIt: function () { window.orthVisitSave(); } },"); }],
    ['an orthodontic sub-tab is renamed', f => { f['patient-profile.html'] = f['patient-profile.html'].replace('data-sub="appliance"', 'data-sub="device"'); }],
    ['a lost orthodontic screen goes back to a step that may be skipped', f => { f['tour.js'] = f['tour.js'].replace("id: 'or-visitm', ico: '📝', need: function () { return modalOpen('orthVisitModal'); }, onLost: { to: 'or-wires' }", "id: 'or-visitm', ico: '📝', need: function () { return modalOpen('orthVisitModal'); }, onLost: { to: 'or-acts' }"); }],
    ['the orthodontic open step can lose its target', f => { f['tour.js'] = f['tour.js'].replace("return orIn('[onclick=\"orthCaseOpen(\\'new\\')\"]') || orBody(); },", "return orIn('[onclick=\"orthCaseOpen(\\'new\\')\"]'); },"); }],
    ['closing a chapter leaves an orthodontic window open', f => { f['tour.js'] = f['tour.js'].replace("['orthCaseModal', 'orthVisitModal', 'orthDxModal',", "['orthCaseModal', 'orthDxModal',"); }],
    ['an orthodontic button is renamed', f => { f['pp-ortho.js'] = f['pp-ortho.js'].split('✏️ تعديل الحاصرات').join('✏️ الحاصرات'); }],
    ['the face chapter is hidden from clinics without the feature', f => { f['tour.js'] = f['tour.js'].replace("id: 'fc-start', center: true, ico: '💉',", "id: 'fc-start', center: true, ico: '💉', when: fcVis,"); }],
    ['the face chapter walks a hidden tab', f => { f['tour.js'] = f['tour.js'].replace("id: 'fc-tab', ico: '👆', when: fcVis,", "id: 'fc-tab', ico: '👆',"); }],
    ['the face chapter turns the feature on by itself', f => { f['tour.js'] = f['tour.js'].replace("function fcVis() { return !!fcBtn(); }", "function fcVis() { window.FACE.on = true; return !!fcBtn(); }"); }],
    ['the facial setting is renamed', f => { f['settings.html'] = f['settings.html'].split('تفعيل تجميل الوجه').join('تشغيل تجميل الوجه'); }],
    ['the face canvas loses its id', f => { f['pp-face.js'] = f['pp-face.js'].split('id="faceCanvas"').join('id="faceBoard"'); }],
    ['the documents chapter saves a prescription', f => { f['tour.js'] = f['tour.js'].replace("id: 'dc-rxm', ico: '📝', need: dcRxOn,", "id: 'dc-rxm', ico: '📝', prep: function () { window.savePrescription(); return 0; }, need: dcRxOn,"); }],
    ['closing a chapter leaves the prescription window open', f => { f['tour.js'] = f['tour.js'].replace("'faceSaveModal', 'rxModal', 'rxTemplatesModal', 'postOpModal'].forEach", "'faceSaveModal', 'rxTemplatesModal', 'postOpModal'].forEach"); }],
    ['a documents tab step does not scroll to its tab', f => { f['tour.js'] = f['tour.js'].replace("id: 'dc-post', ico: '👆', reveal: true, prep:", "id: 'dc-post', ico: '👆', prep:"); }],
    ['a lost documents window goes back to a step that may be skipped', f => { f['tour.js'] = f['tour.js'].replace("id: 'dc-postm', ico: '📚', need: dcPostOn, onLost: { to: 'dc-consent' }", "id: 'dc-postm', ico: '📚', need: dcPostOn, onLost: { to: 'dc-drop' }"); }],
    ['the instructions button is renamed', f => { f['patient-profile.html'] = f['patient-profile.html'].replace('onclick="openPostOpModal()"', 'onclick="openPostOpNew()"'); }],
    ['the upload type select loses its id', f => { f['patient-profile.html'] = f['patient-profile.html'].replace('id="pfUploadCategory"', 'id="pfUploadType"'); }],
    ['a chapter starts on a used demo card', f => { f['tour.js'] = f['tour.js'].replace('if (!needFresh(ck)) start(ck, 0);', 'start(ck, 0);'); }],
    ['the file tour starts on a used demo card', f => { f['tour.js'] = f['tour.js'].replace('if (needFresh(HOME)) return; ', ''); }],
    ['a demo write does not mark the card', f => { f['patient-profile.html'] = f['patient-profile.html'].replace("if (b._op !== 'select') touch(b._t);", ''); }],
    ['a lost chapter loops for ever', f => { f['tour.js'] = f['tour.js'].replace('(loops[idx] || 0) + 1) > 1)', '(loops[idx] || 0) + 1) > 1e9)'); }],
    ['a detailed chapter is gone', f => { f['tour.js'] = f['tour.js'].replace("'d-pay': D_PAY, ", ''); }],
    ['a chapter loses its chapter-end', f => { f['tour.js'] = f['tour.js'].split("final: true, chapEnd: true, ico: '🗓️'").join("final: true, ico: '🗓️'"); }],
    ['a chapter taps a page function that does not exist', f => { f['tour.js'] = f['tour.js'].replace('[onclick="openApptModal()"]', '[onclick="openAppointment()"]'); }],
    ['the detailed tour no longer passes from', f => { f['tour.js'] = f['tour.js'].replace("(id ? '&from=' + id : '')", "''"); }],
    ['a slow tooth window sends the chapter back again', f => { f['tour.js'] = f['tour.js'].replace('if (pending()) { lostAt = 0; place(null, s); syncWait(s); return; }', ''); }],
    ['«Do it for me» repeats while a window opens', f => { f['tour.js'] = f['tour.js'].replace('if (s && s.act && !s.act.done()) { if (pending() && !(s.need && s.need())) return;', 'if (s && s.act && !s.act.done()) {'); }],
    ['a diagnosis chapter moves after the lab chapter', f => { f['tour.js'] = f['tour.js'].replace(/(    \{ k: 'd-cond'[^\n]*\n)(    \{ k: 'd-plan'[^\n]*\n)(    \{ k: 'd-perio'[^\n]*\n)(    \{ k: 'd-lab'[^\n]*\n)/, '$2$3$4$1'); }],
    ['the plan chapter moves after the lab chapter', f => { f['tour.js'] = f['tour.js'].replace(/(    \{ k: 'd-plan'[^\n]*\n)(    \{ k: 'd-perio'[^\n]*\n)(    \{ k: 'd-lab'[^\n]*\n)/, '$2$3$1'); }],
    ['the plan chapter reuses the session tooth', f => { f['tour.js'] = f['tour.js'].replace('var PL_POOL = [11, 12]', 'var PL_POOL = [15, 12]'); }],
    ['the plan chapter reuses a diagnosis tooth', f => { f['tour.js'] = f['tour.js'].replace('var PL_POOL = [11, 12]', 'var PL_POOL = [11, 24]'); }],
    ['a plan rerun keeps the used tooth', f => { f['tour.js'] = f['tour.js'].replace("init: function () { PL_T = freeTooth(PL_POOL); plSavedAt = 0; }, ", ''); }],
    ['the plan chapter completes a treatment', f => { f['tour.js'] = f['tour.js'].replace("function plPlannedBtn() { return $('#toothStatusPicker .status-opt[data-status=\"planned\"]'); }", "function plPlannedBtn() { window.pickStatus('completed'); return $('#toothStatusPicker .status-opt[data-status=\"planned\"]'); }"); }],
    ['the crown stops being a keep-the-tooth treatment', f => { f['pp-plan.js'] = f['pp-plan.js'].replace("if (tp === 'crown_full') return", "if (tp === 'crown_whole') return"); }],
    ['the options bar loses its adopt button class', f => { f['pp-plan.js'] = f['pp-plan.js'].split('po-adopt').join('po-accept'); }],
    ['the recommend toggle can be tapped twice', f => { f['tour.js'] = f['tour.js'].replace('if (Date.now() - plRecAt < 1500) return; ', ''); }],
    ['a lost plan screen bounces back', f => { f['tour.js'] = f['tour.js'].replace("id: 'dpl-rec', ico: '⭐', need: plBarOn, onLost: { to: 'dpl-end' }", "id: 'dpl-rec', ico: '⭐', need: plBarOn, onLost: { to: 'dpl-bar' }"); }],
    ['a pick step can lose its target', f => { f['tour.js'] = f['tour.js'].replace(": txTab(cat))) || surfaceTarget(PL_T); }", ": txTab(cat))); }"); }],
    ['a confirm stays open under the next chapter', f => { f['tour.js'] = f['tour.js'].replace("var dq = $('.sy-dialog [data-sy-act=\"cancel\"]'); if (dq)", "var dq = null; if (dq)"); }],
    ['the confirm button class changes', f => { f['sy-modal.js'] = f['sy-modal.js'].replace('class="btn-sy-ok', 'class="btn-sy-yes'); }],

    ['the follow-up chapter leaves the basics', f => { f['tour.js'] = f['tour.js'].replace(/(    \{ k: 'd-fu'[^\n]*\n)(    \{ k: 'd-dx'[^\n]*\n)/, '$2$1'); }],
    ['the follow-up chapter records the root canal again on a card that has it', f => { f['tour.js'] = f['tour.js'].replace("FU0_SAVE.id = 'fu0-save'; FU0_SAVE.when = fuNoBase;", "FU0_SAVE.id = 'fu0-save';"); }],
    ['the ＋ Follow-up chip loses its hook', f => { f['pp-followup.js'] = f['pp-followup.js'].replace('data-test="pp-session-followup"', 'data-test="pp-session-fu"'); }],
    ['closing a chapter leaves the follow-up window open', f => { f['tour.js'] = f['tour.js'].replace("['fuModal', 'fuPickModal', 'sessEditModal'].forEach", "['fuPickModal', 'sessEditModal'].forEach"); }],
    ['the next-visit step has no way on without the question', f => { f['tour.js'] = f['tour.js'].replace("return fuAskBtn() || (fuOn() ? $('#fuModal .fu-tab[data-mode=\"plan\"]') : fuChip());", 'return fuAskBtn();'); }],
    ['the follow-up chapter calls the page\'s follow-up functions', f => { f['tour.js'] = f['tour.js'].replace("act: { done: fuOn, doIt: function (t) { t.click(); } },\n      title: { ar: '«＋ متابعة»'", "act: { done: fuOn, doIt: function (t) { window.fuOpen(t.id); } },\n      title: { ar: '«＋ متابعة»'"); }],
    ['the demo card stops mirroring a planned follow-up', f => { f['patient-profile.html'] = f['patient-profile.html'].replace("var plan = name === 'session_followup_plan';", "var plan = name === 'session_followup_next';"); }],
    ['a button the follow-up chapter names is renamed on the page', f => { f['pp-followup.js'] = f['pp-followup.js'].split('🔗 حفظ واربط بالموعد').join('🔗 حفظ وربط'); }],
    ['the follow-up chapter\'s English drifts from the dictionary', f => { f['tour.js'] = f['tour.js'].split('Save follow-up session').join('Save the follow-up'); }],
    ['an appointments-tab step taps a button', f => { f['tour.js'] = f['tour.js'].replace("id: 'da-remind', ico: '📱', need: apClosed,", "id: 'da-remind', ico: '📱', need: apClosed, act: { done: function () { return false; }, doIt: function (t) { t.click(); } },"); }],
    ['an appointments-tab step is dropped before its screen is drawn', f => { f['tour.js'] = f['tour.js'].replace("id: 'da-miss', ico: '⚠️', need: apClosed,", "id: 'da-miss', ico: '⚠️',"); }],
    ['the demo card loses its missed appointment', f => { f['patient-profile.html'] = f['patient-profile.html'].replace("type:'تنظيف', status:'no_show'", "type:'تنظيف', status:'completed'"); }],
    ['a seeded past appointment becomes linkable', f => { f['patient-profile.html'] = f['patient-profile.html'].replace("{ id:'demo-a3', doctor_id:'*', patient_id:'demo', patient_name:'مريض تجريبي', date:_d(12)", "{ id:'demo-a3', doctor_id:'*', patient_id:'demo', patient_name:'مريض تجريبي', date:_fd(12)"); }],
    ['«Not rebooked» stays Arabic in English', f => { f['i18n-en.js'] = f['i18n-en.js'].replace('  "لم يُعَد حجزه": "Not rebooked",\n', ''); }],
    ['the perio chapter saves the exam', f => { f['tour.js'] = f['tour.js'].replace("id: 'pe-end', final: true, chapEnd: true, ico: '💾', prep: function () { return peClose()", "id: 'pe-end', final: true, chapEnd: true, ico: '💾', prep: function () { window.perioSave(); return peClose()"); }],
    ['«Create» can be tapped twice (two exams)', f => { f['tour.js'] = f['tour.js'].replace('if (Date.now() - peAt < 2500) return; peAt = Date.now(); t.click();', 't.click();'); }],
    ['closing a chapter leaves the new-exam dialog open', f => { f['tour.js'] = f['tour.js'].replace("if (pn && pn.style.display === 'flex') { pn.style.display = 'none';", "if (false) { pn.style.display = 'none';"); }],
    ['the perio page shows its dialog another way', f => { f['pp-modules.js'] = f['pp-modules.js'].replace("document.getElementById('perioNewModal').style.display = 'flex';", "document.getElementById('perioNewModal').style.display = 'grid';"); }],
    ['the file chapter taps a control', f => { f['tour.js'] = f['tour.js'].replace("id: 'dk-fam', ico: '👨‍👩‍👧', need: fileOn,", "id: 'dk-fam', ico: '👨‍👩‍👧', need: fileOn, act: { done: function () { return false; }, doIt: function (t) { t.click(); } },"); }],
    ['the supernumerary button is renamed', f => { f['pp-dental.js'] = f['pp-dental.js'].replace('➕ سن زائد</button>', '➕ زائد</button>'); }],
    ['an earlier chapter is reordered', f => { f['tour.js'] = f['tour.js'].replace(/(    \{ k: 'd-fill'[^\n]*\n)(    \{ k: 'd-endo'[^\n]*\n)/, '$2$1'); }],
    ['chapter progress keyed by number', f => { f['tour.js'] = f['tour.js'].replace('var d = load(c.k).done', 'var d = load(String(i)).done'); }],
    ['a diagnosis chapter reuses the filling tooth', f => { f['tour.js'] = f['tour.js'].replace('var DX_POOL = [45, 24, 25]', 'var DX_POOL = [46, 24, 25]'); }],
    ['a diagnosis chapter reuses a demo seed tooth', f => { f['tour.js'] = f['tour.js'].replace('DC_POOL = [44, 43, 33]', 'DC_POOL = [44, 16, 33]'); }],
    ['two diagnosis chapters share a tooth', f => { f['tour.js'] = f['tour.js'].replace('EX_POOL = [34, 35, 14]', 'EX_POOL = [34, 35, 44]'); }],
    ['the findings chapter rerun keeps its used teeth', f => { f['tour.js'] = f['tour.js'].replace("init: function () { DC_T = freeTooth(DC_POOL); EX_T = freeTooth(EX_POOL); }, ", ''); }],
    ['a rerun keeps the used tooth', f => { f['tour.js'] = f['tour.js'].replace("init: function () { DR_T = freeTooth(DR_POOL); }, ", ''); }],
    ['a text names a fixed tooth', f => { f['tour.js'] = f['tour.js'].replace('<b>انقر السن {T} مرةً أخرى</b>', '<b>انقر السن 37 مرةً أخرى</b>'); }],
    ['a chained click survives closing the chapter', f => { f['tour.js'] = f['tour.js'].replace('if (i >= list.length || !active) return;', 'if (i >= list.length) return;'); }],
    ['a diagnosis chapter completes its treatment', f => { f['tour.js'] = f['tour.js'].replace("act: { done: sugOn, doIt: function (t) { t.click(); } },", "act: { done: sugOn, doIt: function (t) { t.click(); window.pickStatus('completed'); } },"); }],
    ['a chapter picks a finding that is not in the library', f => { f['tour.js'] = f['tour.js'].split("'cond-calculus'").join("'cond-tartar'"); }],
    ['a diagnosis becomes a finding in the library', f => { f['pp-dental.js'] = f['pp-dental.js'].replace("{ kind:'dx', id:'cond-caries'", "{ id:'cond-caries'"); }],
    ['closing a chapter leaves the initial exam open', f => { f['tour.js'] = f['tour.js'].replace("if (window.__examMode === true && typeof window.toggleExamMode === 'function')", 'if (false)'); }],
    ['English says «Clinical condition»', f => { f['tour.js'] = f['tour.js'].split('Clinical finding').join('Clinical condition'); }],
    ['a target pushed off-screen by a layout shift stays off-screen', f => { f['tour.js'] = f['tour.js'].replace('Math.abs(t.getBoundingClientRect().top - placedTop) > 40) bring(t, false);', 'Math.abs(t.getBoundingClientRect().top - placedTop) > 40) {}'); }],
    ['a target that shows up late is framed off-screen', f => { f['tour.js'] = f['tour.js'].replace("if (t && !placedVis && shown(t) && !(t.closest && t.closest('.sb-nav'))) reveal(t, s, false);", ''); }],
    ['a closing card frames its hidden target', f => { f['tour.js'] = f['tour.js'].replace('(shown(t) || (!pending() && !s.final))', '(shown(t) || !pending())'); }],
    ['a tip built by a function is drawn as «undefined»', f => { f['tour.js'] = f['tour.js'].replace("tip.innerHTML = T(typeof s.tip === 'function' ? s.tip() : s.tip);", 'tip.innerHTML = T(s.tip);'); }],
    ['a tour loses its final step', f => { f['tour.js'] = f['tour.js'].replace("{ center: true, final: true, ico: '🎉',\n      title: { ar: 'أنت جاهز!', en: 'You\\'re all set!' },\n      body: { ar: 'الدورة", "{ center: true, ico: '🎉',\n      title: { ar: 'أنت جاهز!', en: 'You\\'re all set!' },\n      body: { ar: 'الدورة"); }]
  ];
  let caught = 0;
  M.forEach(([name, mut]) => {
    const f = Object.assign({}, F); mut(f);
    if (JSON.stringify(f) === JSON.stringify(F)) { console.log('✗ mutation did not apply: ' + name); return; }
    const r = run(f);
    if (r.some(x => !x[0])) caught++; else console.log('✗ mutation survived: ' + name);
  });
  console.log((caught === M.length && !bad.length ? '✅' : '❌') + ' prove-tour: ' + (res.length - bad.length) + '/' + res.length + ' · mutations caught ' + caught + '/' + M.length);
  process.exit(bad.length || caught !== M.length ? 1 : 0);
}
console.log((bad.length ? '❌' : '✅') + ' prove-tour: ' + (res.length - bad.length) + '/' + res.length);
process.exit(bad.length ? 1 : 0);
