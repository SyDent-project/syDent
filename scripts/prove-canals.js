#!/usr/bin/env node
/* prove-canals — M279 أطوالُ الأقنية (pp-canals.js · migrations/279_tooth_canals.sql) على الملفات الحيّة:
   (١) النقيّ: الأقنيةُ الافتراضية لكل سنٍّ دائمٍ ولبنيٍّ وزائد وعددُ جذورها = rootsCount بـpp-dental · الإضافةُ وانقسامُ
       القناة الوحيدة (C ⇒ الجهة المقابلة · D ⇒ DB مع DL) · الترقيمُ (MB2) والحدّ (8 أقنية · 3 لكل جهة) · الاقتراحات ·
       الأسماءُ (P بالعلوي · L بالسفلي) · المرجعُ الافتراضي · قراءةُ الطول (أرقامٌ عربية · فاصلة · الحدود) · الملخّص.
   (٢) مرآةُ القاعدة: cnCanalsOk = _canals_ok (القوائمُ نفسُها: المفاتيح · الجذور · الجهات · المراجع · الحالات)،
       وcnIsEndoSession = شرطُ _canals_session_cleanup.
   (٣) التوصيل: السكربتُ والنافذةُ بالصفحة · التحميلُ قبل الرسم · التحديثُ اللحظي · سطرُ الجلسة · تنبيهُ الحذف وذاكرتُه ·
       زرُّ نافذة السن والتلميح · النسخةُ الاحتياطية · سجلُّ النشاط · الهجرة (RLS · anon · الاشتراك · النشر · الدالّة الذرّية ·
       فحصُ «لم يتغيّر» · الحذفُ مع آخر جلسة) · الإنجليزية.
   --self-test: كلُّ طفرةٍ يجب أن تُسقط توكيداً. */
'use strict';
const fs = require('fs'), path = require('path'), vm = require('vm');
const ROOT = path.join(__dirname, '..');
const FILES = ['pp-canals.js', 'pp-dental.js', 'patient-profile.html', 'patient-profile.css', 'migrations/279_tooth_canals.sql', 'index.html', 'audit-log.html', 'i18n-en.js', 'pp-followup.js', 'pp-extras.js', 'xray-viewer.js'];
const SELF = process.argv.includes('--self-test');

function fnSrc(src, name) {
  const i = src.indexOf('function ' + name + '(');
  if (i < 0) throw new Error('no function ' + name);
  let d = 0, j = src.indexOf('{', i);
  for (let k = j; k < src.length; k++) { if (src[k] === '{') d++; else if (src[k] === '}') { d--; if (!d) return src.slice(i, k + 1); } }
  throw new Error('unbalanced ' + name);
}
function load(F) {
  const ctx = { window: {}, console, document: { documentElement: { getAttribute: () => null } } };
  vm.createContext(ctx);
  vm.runInContext(['supValidHost', 'isSupTooth', 'supHost', 'supMorph', 'rootsCount'].map(n => fnSrc(F['pp-dental.js'], n)).join('\n')
    + '\nwindow.__rootsCount = rootsCount; window.__isSup = isSupTooth;', ctx);
  vm.runInContext(F['pp-canals.js'], ctx);
  return ctx;
}
const sqlList = (sql, re) => { const m = re.exec(sql); return m ? [...m[1].matchAll(/'([A-Za-z0-9_]+)'/g)].map(x => x[1]) : null; };

function run(F) {
  const out = [], ok = (c, m) => out.push([!!c, m]);
  let X;
  try { X = load(F); } catch (e) { ok(false, 'pp-canals.js loads: ' + e.message); return out; }
  const S = X.window.SyCanals, M = F['migrations/279_tooth_canals.sql'];
  ok(S && typeof S.open === 'function' && typeof S.sessLine === 'function' && typeof S.toothBtn === 'function' && typeof S.tipRow === 'function' && typeof S.afterSessionDelete === 'function', 'window.SyCanals exposes open · sessLine · toothBtn · tipRow · afterSessionDelete');
  const T = n => X.cnTemplate(n).map(c => X.cnAbbr(c, n) + '@' + c.r).join(',');

  /* (١) الأقنيةُ الافتراضية وجذورُها */
  const perm = [], prim = [];
  for (let q = 1; q <= 4; q++) for (let p = 1; p <= 8; p++) perm.push(q * 10 + p);
  for (let q = 5; q <= 8; q++) for (let p = 1; p <= 5; p++) prim.push(q * 10 + p);
  const sup = []; for (const h of [11, 16, 36, 46, 54, 85]) for (let p = 1; p <= 4; p++) { const c = h * 10 + p; if (X.window.__isSup(String(c))) sup.push(c); }
  const rootsMis = perm.concat(prim, sup).filter(n => {
    const t = X.cnTemplate(String(n)), roots = new Set(t.map(c => c.r));
    return roots.size !== X.window.__rootsCount(String(n)) || X.cnMorph(String(n)).roots !== X.window.__rootsCount(String(n)) || !X.cnCanalsOk(t);
  });
  ok(rootsMis.length === 0 && sup.length >= 12, 'every permanent, primary and supernumerary tooth: the default canals cover exactly rootsCount roots and pass the shape check (' + (rootsMis.join(',') || perm.length + prim.length + sup.length + ' teeth') + ')');
  ok(T('16') === 'MB@R1,DB@R2,P@R3' && T('26') === 'MB@R1,DB@R2,P@R3' && T('17') === T('16') && T('55') === T('16'), 'upper molars (and upper primary molars): MB · DB · P');
  ok(T('36') === 'MB@R1,ML@R1,D@R2' && T('47') === T('36') && T('75') === T('36'), 'lower molars (and lower primary molars): MB · ML · D');
  ok(T('14') === 'B@R1,P@R2' && T('24') === 'B@R1,P@R2', 'upper first premolars: buccal + palatal on their two roots');
  ok(['11', '13', '15', '21', '31', '33', '35', '44', '45', '41', '52', '83'].every(n => T(n) === 'C@R1'), 'single-root teeth: one canal');
  ok(T('164') === T('16') && T('361') === T('36'), 'a supernumerary tooth takes its host\'s shape (164 ⇒ 16 · 361 ⇒ 36)');

  /* الإضافة وانقسامُ القناة الوحيدة */
  const add = (n, list, r, s) => X.cnAdd(list, r, s);
  const abbr = (n, list) => (list || []).map(c => X.cnAbbr(c, n)).join(',');
  let l = add('16', X.cnTemplate('16'), 'R1', 'MB');
  ok(abbr('16', l) === 'MB,MB2,DB,P' && l.find(c => c.s === 'MB' && c.i === 2), 'MB2 on 16: the second mesiobuccal canal is MB2, ordered by root');
  ok(add('16', l, 'R1', 'MB').map(c => X.cnAbbr(c, '16')).join(',') === 'MB,MB2,MB3,DB,P' && add('16', add('16', l, 'R1', 'MB'), 'R1', 'MB') === null, 'a third canal on the same side is MB3 — a fourth is refused');
  l = add('41', X.cnTemplate('41'), 'R1', 'L');
  ok(abbr('41', l) === 'B,L', 'lower incisor + lingual canal: the single canal becomes buccal (B · L)');
  l = add('15', X.cnTemplate('15'), 'R1', 'L');
  ok(abbr('15', l) === 'B,P', 'upper second premolar + palatal canal: B · P (L is drawn P on the upper jaw)');
  l = add('36', X.cnTemplate('36'), 'R2', 'DL');
  ok(abbr('36', l) === 'MB,ML,DB,DL', 'lower molar + distolingual canal: the distal canal becomes distobuccal (DB · DL)');
  l = add('36', X.cnTemplate('36'), 'R1', 'MM');
  ok(abbr('36', l) === 'MB,ML,MM,D', 'lower molar + middle mesial canal (MM)');
  ok(add('11', X.cnTemplate('11'), 'R1', 'C') === null && add('11', X.cnTemplate('11'), 'R4', 'B') === null && add('11', X.cnTemplate('11'), 'R1', 'XX') === null, 'refused: a second «C» · a root that does not exist · an unknown side');
  let big = X.cnTemplate('16'); ['MB', 'MB', 'DB', 'ML', 'DL'].forEach((s, i) => { big = add('16', big, s === 'DB' || s === 'DL' ? 'R2' : 'R1', s) || big; });
  ok(big.length === 8 && add('16', big, 'R3', 'MB') === null && X.cnCanalsOk(big), 'at most 8 canals per tooth');
  const t0 = X.cnTemplate('36'); add('36', t0, 'R2', 'DL');
  ok(t0.map(c => c.s).join() === 'MB,ML,D', 'adding never changes the list it was given (a new list comes back)');

  /* الاقتراحات */
  const sg = (n, list) => X.cnSuggest(n, list || X.cnTemplate(n)).map(c => X.cnAbbr(c, n)).join(',');
  ok(sg('16') === 'MB2' && sg('26') === 'MB2', 'upper molar: MB2 is suggested');
  ok(sg('36') === 'DL,MM' && sg('46') === 'DL,MM' && sg('75') === 'DL', 'lower molar: DL and MM suggested (primary: DL only)');
  ok(sg('31') === 'L' && sg('43') === 'L' && sg('44') === 'L' && sg('15') === 'P' && sg('11') === '' && sg('13') === '', 'lingual canal on lower incisors, canines and premolars · palatal on the upper second premolar · none on upper incisors/canines');
  ok(sg('36', X.cnTemplate('36').filter(c => c.r === 'R1')) === 'D,DL,MM', 'a template canal left out (mesial root only) comes back as a suggestion');
  ok(sg('16', add('16', X.cnTemplate('16'), 'R1', 'MB')) === 'MB3', 'after MB2 the suggestion moves on (MB3)');

  /* الأسماء */
  const nm = (n, s, i, en) => X.cnName({ s, i: i || 1 }, n, en);
  ok(nm('16', 'L') === 'الحنكية' && nm('36', 'L') === 'اللسانية' && nm('16', 'ML') === 'الإنسية الحنكية' && nm('46', 'DL', 1, true) === 'Distolingual' && nm('16', 'MB', 2) === 'الإنسية الدهليزية الثانية' && nm('16', 'MB', 2, true) === 'Mesiobuccal 2',
     'names follow the jaw (palatal up · lingual down) and the index (الثانية · 2)');
  ok(X.cnAbbr({ s: 'L', i: 1 }, '26') === 'P' && X.cnAbbr({ s: 'ML', i: 1 }, '26') === 'MP' && X.cnAbbr({ s: 'L', i: 1 }, '36') === 'L' && X.cnAbbr({ s: 'MB', i: 1, nm: 'X1' }, '36') === 'X1', 'abbreviation: P/MP on the upper jaw, L on the lower, a custom name wins');
  ok(X.cnDefaultRef({ s: 'C' }, '11') === 'IE' && X.cnDefaultRef({ s: 'C' }, '13') === 'CT' && X.cnDefaultRef({ s: 'L' }, '14') === 'LC' && X.cnDefaultRef({ s: 'B' }, '14') === 'BC'
     && X.cnDefaultRef({ s: 'MB' }, '16') === 'MBC' && X.cnDefaultRef({ s: 'L' }, '16') === 'MLC' && X.cnDefaultRef({ s: 'D' }, '36') === 'DBC' && X.cnDefaultRef({ s: 'DL' }, '36') === 'DLC',
     'default reference: incisal edge · cusp tip · buccal/palatal cusp · the cusp over each molar canal');
  ok(X.cnRefLabel('LC', '14') === 'الحدبة الحنكية' && X.cnRefLabel('LC', '44') === 'الحدبة اللسانية' && X.cnRefLabel('MLC', '36', true) === 'Mesiolingual cusp', 'reference names follow the jaw');

  /* الطول */
  const pl = v => X.cnParseLen(v);
  ok(pl('21') === 21 && pl('21.5') === 21.5 && pl('٢١٫٥') === 21.5 && pl('21,5') === 21.5 && pl(' 22 مم') === 22 && pl('۲۳') === 23 && pl('') === null && pl('  ') === null, 'length: Arabic and Persian digits · Arabic or comma decimal · «مم» suffix · empty = none');
  ok([pl('4.9'), pl('40.1'), pl('abc'), pl('21.55'), pl('2 1'), pl('-21'), pl('100')].every(v => v !== v) && pl('5') === 5 && pl('40') === 40, 'length: below 5, above 40, two decimals or text are refused (NaN)');
  const card = [{ r: 'R1', s: 'MB', i: 1, wl: 21 }, { r: 'R1', s: 'MB', i: 2, wl: 20.5 }, { r: 'R2', s: 'DB', i: 1, wl: 20 }, { r: 'R3', s: 'L', i: 1, wl: 22, e: true }, { r: 'R3', s: 'ML', i: 1 }];
  ok(X.cnSummary(card, '16') === 'MB 21 · MB2 20.5 · DB 20 · P 22~ مم' && X.cnSummary(card, '16', true) === 'MB 21 · MB2 20.5 · DB 20 · P 22~ mm' && X.cnSummary([{ r: 'R1', s: 'C', i: 1, wl: 23 }], '11') === '23 مم' && X.cnSummary([{ r: 'R1', s: 'C', i: 1 }], '11') === '',
     'summary: canals with a length only, in order · ~ marks an X-ray estimate · a one-canal tooth reads «23 مم» · nothing measured ⇒ empty');

  /* (٢) مرآةُ القاعدة */
  const sqlKeys = sqlList(M, /IF k NOT IN \(([^)]*)\) THEN RETURN false; END IF;\s*END LOOP;/);
  const sqlSides = sqlList(M, /\(e ->> 's'\) NOT IN \(([^)]*)\)/), sqlRefs = sqlList(M, /\(e ->> 'ref'\) NOT IN \(([^)]*)\)/), sqlSt = sqlList(M, /\(e ->> 'st'\) NOT IN \(([^)]*)\)/);
  const sqlMeth = sqlList(M, /method IN \(([^)]*)\)/);
  ok(sqlKeys && sqlKeys.join() === 'r,s,i,wl,ref,f,tp,cone,st,n,rx,e,nm' && sqlSides.join() === X.CN_SIDES.join() && sqlRefs.join() === X.CN_REFS.join() && sqlSt.join() === X.CN_STATES.join() && sqlMeth.join() === X.CN_METHODS.join(),
     'mirror: keys · sides · references · states · methods are the same lists in _canals_ok / the table and pp-canals.js');
  ok(/jsonb_array_length\(p\) > 8/.test(M) && X.CN_MAX === 8 && /v < 5 OR v > 40 OR v \* 10 <> trunc\(v \* 10\)/.test(M) && X.CN_WL_MIN === 5 && X.CN_WL_MAX === 40 && /v < 0\.02 OR v > 0\.12/.test(M) && /v < 6 OR v > 140/.test(M) && /char_length\(e ->> 'n'\) > 120/.test(M) && /BETWEEN 1 AND 24/.test(M),
     'mirror: 1–8 canals · length 5–40 with one decimal · taper 0.02–0.12 · file/cone 6–140 · note 120 · name 24');
  const bad = [[], [{ r: 'R1', s: 'MB', i: 1 }, { r: 'R1', s: 'MB', i: 1 }], [{ r: 'R4', s: 'MB', i: 1 }], [{ r: 'R1', s: 'X', i: 1 }], [{ r: 'R1', s: 'MB', i: 4 }],
    [{ r: 'R1', s: 'MB', i: 1, wl: 41 }], [{ r: 'R1', s: 'MB', i: 1, wl: 21.25 }], [{ r: 'R1', s: 'MB', i: 1, wl: '21' }], [{ r: 'R1', s: 'MB', i: 1, ref: 'XX' }], [{ r: 'R1', s: 'MB', i: 1, f: 25.5 }],
    [{ r: 'R1', s: 'MB', i: 1, tp: 0.065 }], [{ r: 'R1', s: 'MB', i: 1, st: 'broken' }], [{ r: 'R1', s: 'MB', i: 1, zz: 1 }], [{ r: 'R1', s: 'MB', i: 1, nm: '  ' }], [{ r: 'R1', s: 'MB', i: 1, rx: 'yes' }]];
  ok(bad.every(b => !X.cnCanalsOk(b)) && X.cnCanalsOk([{ r: 'R1', s: 'MB', i: 1, wl: 21.5, ref: 'MBC', f: 25, tp: 0.06, cone: 25, st: 'calc', n: 'x', rx: true, e: true, nm: 'قناة' }]),
     'cnCanalsOk refuses the same 15 shapes the database test refuses, and accepts a full canal');
  const tx = { root: { target_part: 'root' }, post: { target_part: 'root', root_post: 'fiber' }, crown: { target_part: 'crown' } };
  const E = (s, t) => X.cnIsEndoSession(s, t || null);
  ok(E({ tooth_num: '36', surface: 'R1R2' }) && E({ tooth_num: '11', surface: null }, tx.root) && E({ tooth_num: '164', surface: 'R1' }) && !E({ tooth_num: '36', surface: 'P1' }, tx.post) && !E({ tooth_num: '36', surface: 'R1' }, tx.post)
     && !E({ tooth_num: '36', surface: 'MOD' }, tx.crown) && !E({ tooth_num: '36', surface: 'R1', status: 'condition' }) && !E({ tooth_num: '36', surface: 'R1', parent_id: 'x' }) && !E({ tooth_num: null, surface: 'R1' }) && !E({ tooth_num: '36,37', surface: 'R1' }),
     'root-canal session: a tooth session on a root code or of a root treatment — not a post, a condition, a follow-up, a jaw/unit session');
  ok(/COALESCE\(s\.surface, ''\) ~ '\^\(R\[123\]\)\{1,3\}\$'/.test(M) && /t\.target_part = 'root'/.test(M) && /t\.root_post IS NOT NULL/.test(M) && /s\.parent_id IS NULL AND COALESCE\(s\.status, 'completed'\) <> 'condition'/.test(M),
     'the database cleanup uses the same rule (root code or root treatment · not a post · not a follow-up or condition)');

  /* (٣) التوصيل */
  const PP = F['patient-profile.html'], PD = F['pp-dental.js'];
  ok(/<script src="pp-canals\.js\?v=[A-Za-z0-9]+"><\/script>/.test(PP) && PP.indexOf('pp-canals.js') > PP.indexOf('pp-dental.js') && /id="canalModal"/.test(PP) && /class="modal-overlay sy-m sy-m-xl" id="canalModal"/.test(PP), 'the page loads pp-canals.js after pp-dental.js and has the canal window (sy-m)');
  ok(/id="cnSaveBtn" data-sub-write onclick="cnSave\(\)"/.test(PP) && /id="cnDelBtn" data-sub-write onclick="cnDelete\(\)"/.test(PP) && (PP.match(/onclick="cnClose\(\)"/g) || []).length === 2, 'save and delete hide in read-only (data-sub-write) · ✕ and «إلغاء» go through cnClose (unsaved changes are asked about)');
  ok(/\(async function\(\)\{ if \(typeof cnLoad === 'function'\) await cnLoad\(\); \}\)\(\),/.test(PP) && PP.indexOf('await cnLoad()') < PP.indexOf('payments = pd2'), 'cards load in the same batch as the sessions (before the first draw)');
  ok(/\{ t: 'tooth_canals', filter: _pf \}/.test(PP) && /ALTER PUBLICATION supabase_realtime ADD TABLE public\.tooth_canals;/.test(M), 'live: the patient card watches tooth_canals and the table is published');
  ok(/if \(window\.SyCanals\) detHtml \+= window\.SyCanals\.sessLine\(s\);/.test(PP), 'sessions table: the canal line under a root-canal session');
  ok(/if \(sess && window\.SyCanals\) window\.SyCanals\.afterSessionDelete\(sess\);[^\n]*\n\s+sessions = sessions\.filter/.test(PP) && /_fuTail \+= '\\n\\nبطاقة أطوال أقنية السن تُحذف معها\.';/.test(PP), 'deleting a session: the warning names the card when it goes with it, and memory follows the database');
  ok(/if \(window\.SyCanals\) _special = window\.SyCanals\.toothBtn\(n\) \+ _special;/.test(PD) && /if \(window\.SyCanals\) tipRows \+= window\.SyCanals\.tipRow\(num\);/.test(PD), 'tooth window button and tooth tooltip line');
  ok(/\['tooth_canals', 'doctor_id', 'أطوال الأقنية'\]/.test(F['index.html']) && F['index.html'].indexOf("['tooth_canals'") > F['index.html'].indexOf("['ledger_sessions'"), 'backup: tooth_canals after the sessions it points at');
  ok(require('./audit-visible.js')(F, 'patient.canals') && (F['pp-canals.js'].match(/window\.logAudit\('patient\.canals'/g) || []).length === 2, 'activity log: «patient.canals» on save and on delete, listed under patients');
  /* الهجرة */
  ok(/CREATE POLICY tooth_canals_owner_all ON public\.tooth_canals\s+USING \(doctor_id = \(SELECT auth\.uid\(\)\)\)\s+WITH CHECK \(doctor_id = \(SELECT auth\.uid\(\)\)\s+AND EXISTS \(SELECT 1 FROM public\.patients p WHERE p\.id = patient_id AND p\.doctor_id = \(SELECT auth\.uid\(\)\)\)\);/.test(M)
     && /REVOKE ALL ON public\.tooth_canals FROM anon;/.test(M) && /SELECT public\._sub_guard_table\('public\.tooth_canals'\);/.test(M) && /ENABLE ROW LEVEL SECURITY/.test(M),
     'migration: owner-only RLS with the patient check · no anon · subscription gate');
  ok(/LANGUAGE plpgsql SECURITY INVOKER SET search_path = public/.test(M) && !/SECURITY DEFINER/.test(M) && /REVOKE ALL ON FUNCTION public\.tooth_canals_save\([^)]*\) FROM PUBLIC, anon;/.test(M), 'migration: the save runs as the caller (RLS applies), never as definer, and anon cannot call it');
  ok(/IF cur\.id <> p_id OR p_expect IS NULL OR cur\.updated_at <> p_expect THEN\s+RAISE EXCEPTION 'canals_stale'/.test(M) && /IF p_id IS NULL THEN RAISE EXCEPTION 'canals_exists'/.test(M) && /ELSIF p_id IS NOT NULL THEN\s+RAISE EXCEPTION 'canals_stale'/.test(M) && /FOR UPDATE;/.test(M),
     'migration: a card changed elsewhere is never overwritten (row lock + updated_at check · first card refused if one appeared)');
  ok(/CREATE UNIQUE INDEX IF NOT EXISTS uq_tooth_canals_active ON public\.tooth_canals \(doctor_id, patient_id, tooth_num\) WHERE state = 'active';/.test(M) && /UPDATE public\.tooth_canals SET state = 'previous', archived_at = now\(\) WHERE id = cur\.id;/.test(M), 'migration: one current card per tooth · a retreatment archives the current card in the same transaction');
  ok(/CREATE TRIGGER trg_ledger_sessions_canals_cleanup AFTER DELETE ON public\.ledger_sessions/.test(M) && !/payment_splits|realloc|ledger_payments|buildFifo/.test(M.replace(/--[^\n]*/g, '')), 'migration: cleanup after a session delete — and nothing financial is read or written');
  ok(/'canals_session_invalid'/.test(M) && /'canals_provider_invalid'/.test(M) && /'canals_date_future'/.test(M) && /'canals_fixed'/.test(M) && /tooth_num ~ '\^\[1-8\]\[1-8\]\[1-4\]\?\$'/.test(M), 'migration: guard — session of this tooth · doctor of this clinic · no future date · identity fixed · FDI or supernumerary code');
  /* البطاقةُ التجريبية: الحفظُ بالذاكرة بنفس دلالة الدالّة (لا كتابة للقاعدة) */
  ok(/if \(name === 'tooth_canals_save'\) return Promise\.resolve\(demoCanalsRpc\(args \|\| \{\}\)\);/.test(PP), 'demo card: tooth_canals_save answered in memory');
  try {
    const dc = { DB: {}, _idc: 0 }; vm.createContext(dc);
    vm.runInContext('function rows(t){ if (!DB[t]) DB[t] = []; return DB[t]; }\n' + fnSrc(PP, 'demoCanalsRpc'), dc);
    const C1 = [{ r: 'R1', s: 'C', i: 1, wl: 21 }];
    const r1 = dc.demoCanalsRpc({ p_patient: 'demo', p_tooth: '11', p_id: null, p_canals: C1, p_new: false });
    const r2 = dc.demoCanalsRpc({ p_patient: 'demo', p_tooth: '11', p_id: null, p_canals: C1 });
    const r3 = dc.demoCanalsRpc({ p_patient: 'demo', p_tooth: '11', p_id: r1.data.id, p_expect: 'x', p_canals: C1 });
    const r4 = dc.demoCanalsRpc({ p_patient: 'demo', p_tooth: '11', p_id: r1.data.id, p_expect: r1.data.updated_at, p_canals: C1, p_new: true });
    ok(r1.data && r1.data.state === 'active' && /canals_exists/.test(r2.error.message) && /canals_stale/.test(r3.error.message) && r4.data.archived === r1.data.id
       && dc.DB.tooth_canals.filter(x => x.state === 'active').length === 1 && dc.DB.tooth_canals.length === 2, 'demo card: first card · second «first» refused · stale refused · p_new archives');
  } catch (e) { ok(false, 'demo card rpc runs: ' + e.message); }
  /* الواجهة: القراءةُ فقط · بلا اتصال · المهرّب */
  const C = F['pp-canals.js'];
  ok(/async function _cnSaveInner\(\) \{\s+var E = _cnEdit; if \(!E\) return;\s+if \(window\.SyDentSub && window\.SyDentSub\.blockReadOnly\(\)\) return;\s+if \(window\.navigator && window\.navigator\.onLine === false\)/.test(C)
     && /async function _cnDeleteInner\(\) \{\s+var E = _cnEdit; if \(!E \|\| !E\.card\) return;\s+if \(window\.SyDentSub && window\.SyDentSub\.blockReadOnly\(\)\) return;\s+if \(window\.navigator && window\.navigator\.onLine === false\)/.test(C),
     'save and delete: refused in read-only and offline (clear message), before any write');
  ok(!/\.from\('tooth_canals'\)\.(insert|update|upsert)/.test(C) && (C.match(/\.rpc\('tooth_canals_save'/g) || []).length === 1 && !/ledger_|payment_splits|realloc/.test(C.replace(/\/\*[\s\S]*?\*\//g, '')), 'writes go through the atomic function only (delete aside) · no financial name in the module');
  ok(/cnEsc\(c\.nm \? c\.nm : cnName\(c, n\)\)/.test(C) && /cnEsc\(E\.note\)/.test(C) && /cnEsc\(d\.name\)/.test(C) && /cnEsc\(cnSessOpt\(s\)\)/.test(C) && /cnEsc\(c\.n \|\| ''\)/.test(C), 'free text (custom name · notes · doctor · treatment names) is escaped before it is drawn');
  ok(/'أطوال الأقنية': 'Canal lengths'/.test(F['i18n-en.js']) && /أطوال الأقنية — السن \(\.\+\)\$/.test(F['i18n-en.js']) && /data-en="' \+ cnEsc\(sumEn\)/.test(C), 'English: dictionary block, title pattern, the summary carries its own English (mm)');
  /* ج2: إعادةُ المعالجة · النسخ · المساعد · المتابعة */
  ok(['إعادة معالجة', 'اعادة معالجة', 'إِعَادَة مُعَالَجَة', 'إعادة المعالجة اللبية', 'اعادة معالجة ارحاء', 'Re-treatment'].every(X.cnIsRetreatName) && !['معالجة لبية', 'حشوة عصب', 'وتد فايبر', ''].some(X.cnIsRetreatName),
     'retreatment by name (hamza, diacritics, «ال», English) — a first root canal, an obturation or a post are not');
  const carried = X.cnCarryAnatomy([{ r: 'R1', s: 'MB', i: 2, wl: 20, ref: 'MBC', f: 25, st: 'calc', e: true }, { r: 'R1', s: 'MB', i: 1, wl: 21, nm: 'X', rx: true, n: 'note' }]);
  ok(JSON.stringify(carried) === JSON.stringify([{ r: 'R1', s: 'MB', i: 1, nm: 'X', rx: true }, { r: 'R1', s: 'MB', i: 2 }]) && X.cnCanalsOk(carried), 'a retreatment card keeps the anatomy (root · side · index · custom name · extra root) and drops every measurement');
  const ct = X.cnCopyText({ method: 'both', c_shaped: false, note: 'انحناء', canals: [{ r: 'R2', s: 'L', i: 1, wl: 22, ref: 'MLC', e: true }, { r: 'R1', s: 'MB', i: 1, wl: 21.5, ref: 'MBC', f: 25, tp: 0.06, cone: 30 }, { r: 'R1', s: 'MB', i: 2, st: 'calc' }] }, '16', '16');
  ok(ct === 'السن 16 — أطوال الأقنية (محدد الذروة + الأشعة)\n• MB: 21.5 مم — الحدبة الإنسية الدهليزية — مبرد #25 0.06 — قمع #30\n• MB2: متكلسة\n• P: 22 مم (تقدير من الأشعة) — الحدبة الإنسية الحنكية\nملاحظة: انحناء',
     'copy text: header with method, one line per canal in order (length · reference · file/taper · cone · state), the estimate said, the note last');
  ok(X.cnCopyText({ canals: [{ r: 'R1', s: 'C', i: 1, wl: 23, ref: 'IE' }] }, '11', '11') === 'السن 11 — أطوال الأقنية\n• القناة: 23 مم — الحافة القاطعة' && X.cnCopyText(null, '11') === '', 'copy text: a one-canal tooth reads «القناة» · nothing to copy without a card');
  const L = 'أطوال الأقنية: MB 21.5 · MB2 20 · P 22~ مم';
  ok(X.cnAiEnsure('معالجة لبية للسن 16، طول MB 21.5 وMB2 20 وP 22 مم.', L) === 'معالجة لبية للسن 16، طول MB 21.5 وMB2 20 وP 22 مم.' && X.cnAiEnsure('معالجة لبية للسن 16.', L) === 'معالجة لبية للسن 16.\n' + L
     && X.cnAiEnsure('MB 21 و20 و22', L) === 'MB 21 و20 و22\n' + L && X.cnAiEnsure('MB 21.55 MB2 20 P 22', L).endsWith(L) && X.cnAiEnsure('x', '') === 'x',
     'AI note: kept as written when every length is there exactly, else the canal line is added verbatim (21 ≠ 21.5 · 21.55 ≠ 21.5)');
  const FU = F['pp-followup.js'], EX = F['pp-extras.js'];
  ok(/if \(window\.SyCanals\) h \+= window\.SyCanals\.fuLine\(base\);\s+[^\n]*\n\s+return h;\n\}/.test(FU), 'follow-up window: the canal line under the base treatment summary');
  ok(/var _cnLine = \(taId === 'toothNotes' && window\.SyCanals && window\.SyCanals\.aiLine\) \? window\.SyCanals\.aiLine\(\) : '';/.test(EX) && /if \(_cnLine && window\.SyCanals\.aiEnsure\) text = window\.SyCanals\.aiEnsure\(text, _cnLine\);\s+ta\.value = text;/.test(EX), 'AI note: the lengths go in with the doctor\'s words, and come out verbatim');
  ok(/if \(s && s\.parent_id\) return cnFuChildLine\(s\);/.test(C) && /p_new: !!E\.newCard/.test(C) && /if \(del\) del\.style\.display = \(E\.card && !ro && !E\.newCard\)/.test(C), 'a follow-up row shows its base tooth\'s card · a new retreatment card saves with p_new · no delete while starting one');
  /* ج3: القياسُ من الأشعة */
  const has = (f, n) => (f.teeth || []).indexOf(String(n)) > -1;
  const xr = [{ id: 'pan', xray_type: 'panoramic', teeth: ['36'], taken_at: '2026-12-15' }, { id: 'old', xray_type: 'periapical', teeth: ['36'], taken_at: '2026-11-01' },
              { id: 'new', xray_type: 'periapical', teeth: ['36'], taken_at: '2026-12-10' }, { id: 'bw', xray_type: 'bitewing', teeth: ['36'], taken_at: '2026-12-12' },
              { id: 'other', xray_type: 'periapical', teeth: ['11'], taken_at: '2026-12-16' }, { id: 'none', xray_type: 'other', teeth: [], taken_at: '2026-12-17' }];
  ok(X.cnXrSort(xr, '36', has).map(f => f.id).join() === 'new,old,bw,pan,other,none', 'X-rays for measuring: the tooth\'s own first — periapical, then bitewing, then panoramic, newest first — then the patient\'s others');
  const E3 = { canals: [{ r: 'R1', s: 'MB', i: 1, wl: 21 }], method: '' };
  ok(X.cnApplyMeasure(E3, 0, 21.46) && E3.canals[0].wl === 21.5 && E3.canals[0].e === true && E3.method === 'xray' && E3.dirty === true, 'a measurement becomes the length (one decimal), flagged as an X-ray estimate, method «الأشعة»');
  const E4 = { canals: [{ r: 'R1', s: 'MB', i: 1 }], method: 'eal' };
  ok(X.cnApplyMeasure(E4, 0, 22) && E4.method === 'both' && !X.cnApplyMeasure(E4, 0, 4.9) && !X.cnApplyMeasure(E4, 0, 40.5) && !X.cnApplyMeasure(E4, 3, 22) && E4.canals[0].wl === 22,
     'after the apex locator the method becomes «الاثنان» · out of 5–40 mm or a missing canal changes nothing');
  const V = F['xray-viewer.js'];
  const mseg = V.slice(V.indexOf("if (t.t === 'ruler' && S.meas) {"), V.indexOf("if (t.t === 'ruler' && S.ro) {"));
  ok(mseg.length > 100 && /var cal = calibNow\(\);\s+if \(!cal\) \{ render\(\); status\('📏 الصورة غير معايَرة/.test(mseg) && /if \(!\(mm >= 5 && mm <= 40\)\)/.test(mseg) && !/addAnn|scheduleSave|save\(/.test(mseg) && /m\.onMeasure\(mm\);[\s\S]*close\(true\);/.test(mseg),
     'viewer measure mode: needs a calibration (image or DICOM), refuses outside 5–40 mm, returns mm to the card and saves no annotation on the image');
  ok(/if \(S\.meas\) \{ S\.toolBefore = S\.tool; S\.tool = 'ruler'; \}/.test(V) && /if \(S\.toolBefore\) \{ S\.tool = S\.toolBefore; S\.toolBefore = null; \}/.test(V) && /S\.meas = null; E\.meas\.hidden = true;/.test(V) && /E\.meas\.hidden = !S\.meas;/.test(V),
     'viewer: measure mode starts on the ruler, shows its bar, and leaves the next ordinary open as it was');
  ok(/'<div class="cn-acts">' \+ \(!ro && window\.SyXrayViewer \?/.test(C) && /under\.forEach\(function \(el\) \{ el\.classList\.remove\('open'\); \}\);/.test(C) && /under\.forEach\(function \(el\) \{ el\.classList\.add\('open'\); \}\);/.test(C) && /f\.xray_type !== 'cephalometric'/.test(C),
     'card: «📐 من الأشعة» only when it can write · windows under the viewer are hidden and come back · cephalometric images are not offered');
  return out;
}

const F = {}; FILES.forEach(f => { F[f] = fs.readFileSync(path.join(ROOT, f), 'utf8'); });
const res = run(F), failed = res.filter(r => !r[0]);
if (!SELF) {
  res.forEach(r => console.log((r[0] ? '  ✓ ' : '  ✗ ') + r[1]));
  console.log(failed.length ? '❌ prove-canals: ' + failed.length + '/' + res.length + ' فشل' : '✅ prove-canals: ' + res.length + '/' + res.length + ' توكيداً');
  process.exit(failed.length ? 1 : 0);
}
if (failed.length) { failed.forEach(r => console.log('  ✗ ' + r[1])); console.log('❌ prove-canals --self-test: الأصلُ أحمر'); process.exit(1); }
const MUT = [
  ['template: upper molar loses P', 'pp-canals.js', "return [c('R1', 'MB'), c('R2', 'DB'), c('R3', 'L')];", "return [c('R1', 'MB'), c('R2', 'DB')];"],
  ['roots: upper first premolar one root', 'pp-canals.js', ": pos === 4 ? (upper ? 2 : 1)", ": pos === 4 ? 1"],
  ['split rule off', 'pp-canals.js', "    if (op && op !== s) onRoot[0].s = op;", ""],
  ['D ⇒ DB rule off', 'pp-canals.js', "    onRoot[0].s = s.charAt(0) + CN_OPP[s.charAt(1)];", ""],
  ['index cap off', 'pp-canals.js', "  if (c.i > 3) return null;", ""],
  ['max canals off', 'pp-canals.js', "  if (out.length >= CN_MAX ||", "  if ("],
  ['P on lower jaw', 'pp-canals.js', "var a = up ? s.replace('L', 'P') : s;", "var a = s.replace('L', 'P');"],
  ['MB2 suggestion gone', 'pp-canals.js', "push('R1', 'MB');             // MB2", ""],
  ['Arabic digits not read', 'pp-canals.js', ".replace(/[٠-٩]/g,", ".replace(/[x]/g,"],
  ['length upper bound', 'pp-canals.js', "var CN_MAX = 8, CN_WL_MIN = 5, CN_WL_MAX = 40,", "var CN_MAX = 8, CN_WL_MIN = 5, CN_WL_MAX = 45,"],
  ['two decimals accepted', 'pp-canals.js', "if (!/^\\d{1,2}(\\.\\d)?$/.test(s)) return NaN;", "if (!/^\\d{1,2}(\\.\\d+)?$/.test(s)) return NaN;"],
  ['summary keeps empty canals', 'pp-canals.js', ".filter(function (c) { return c.wl != null; });\n  if (!withLen.length) return '';", ".filter(function (c) { return true; });\n  if (!withLen.length) return '';"],
  ['mirror: ref list drifts', 'migrations/279_tooth_canals.sql', "'IE', 'CT', 'BC', 'LC', 'MBC', 'DBC', 'MLC', 'DLC', 'AC', 'RS')) THEN RETURN false;", "'IE', 'CT', 'BC', 'LC', 'MBC', 'DBC', 'MLC', 'DLC', 'AC')) THEN RETURN false;"],
  ['post counted as endo', 'pp-canals.js', "  if (tx && tx.root_post) return false;\n", ""],
  ['follow-up counted as endo', 'pp-canals.js', "if (!s || !s.tooth_num || s.parent_id ||", "if (!s || !s.tooth_num ||"],
  ['duplicate canal accepted', 'pp-canals.js', "    if (seen[id]) return false; seen[id] = 1;", "    seen[id] = 1;"],
  ['script tag gone', 'patient-profile.html', '<script src="pp-canals.js?v=', '<script src="pp-canalz.js?v='],
  ['load not in the batch', 'patient-profile.html', "(async function(){ if (typeof cnLoad === 'function') await cnLoad(); })(),", ""],
  ['live table gone', 'patient-profile.html', ", { t: 'tooth_canals', filter: _pf }", ""],
  ['session line gone', 'patient-profile.html', "if (window.SyCanals) detHtml += window.SyCanals.sessLine(s);", ""],
  ['delete memory hook gone', 'patient-profile.html', "if (sess && window.SyCanals) window.SyCanals.afterSessionDelete(sess);", ""],
  ['tooth button gone', 'pp-dental.js', "if (window.SyCanals) _special = window.SyCanals.toothBtn(n) + _special;", ""],
  ['tooltip line gone', 'pp-dental.js', "if (window.SyCanals) tipRows += window.SyCanals.tipRow(num);", ""],
  ['backup entry gone', 'index.html', "  ['tooth_canals', 'doctor_id', 'أطوال الأقنية'],", ""],
  ['audit filter gone', 'audit-log.html', "patient: ['patient', ", "patient: ["],
  ['save not read-only guarded', 'pp-canals.js', "  var E = _cnEdit; if (!E) return;\n  if (window.SyDentSub && window.SyDentSub.blockReadOnly()) return;", "  var E = _cnEdit; if (!E) return;"],
  ['save button not hidden in read-only', 'patient-profile.html', 'id="cnSaveBtn" data-sub-write', 'id="cnSaveBtn"'],
  ['RLS patient check gone', 'migrations/279_tooth_canals.sql', "                  AND EXISTS (SELECT 1 FROM public.patients p WHERE p.id = patient_id AND p.doctor_id = (SELECT auth.uid())));", ");"],
  ['anon not revoked', 'migrations/279_tooth_canals.sql', "REVOKE ALL ON public.tooth_canals FROM anon;", ""],
  ['subscription gate gone', 'migrations/279_tooth_canals.sql', "SELECT public._sub_guard_table('public.tooth_canals');", ""],
  ['stale check gone', 'migrations/279_tooth_canals.sql', "IF cur.id <> p_id OR p_expect IS NULL OR cur.updated_at <> p_expect THEN", "IF cur.id <> p_id THEN"],
  ['definer function', 'migrations/279_tooth_canals.sql', "RETURNS JSONB\nLANGUAGE plpgsql SECURITY INVOKER SET search_path = public", "RETURNS JSONB\nLANGUAGE plpgsql SECURITY DEFINER SET search_path = public"],
  ['cleanup trigger gone', 'migrations/279_tooth_canals.sql', "CREATE TRIGGER trg_ledger_sessions_canals_cleanup AFTER DELETE ON public.ledger_sessions", "CREATE TRIGGER trg_ledger_sessions_canals_cleanup AFTER UPDATE ON public.ledger_sessions"],
  ['custom name drawn raw', 'pp-canals.js', "cnEsc(c.nm ? c.nm : cnName(c, n))", "(c.nm ? c.nm : cnName(c, n))"],
  ['demo: rpc not answered', 'patient-profile.html', "    if (name === 'tooth_canals_save') return Promise.resolve(demoCanalsRpc(args || {}));   /* M279 */\n", ""],
  ['demo: stale accepted', 'patient-profile.html', "if (cur.id !== a.p_id || cur.updated_at !== a.p_expect) return err('canals_stale');", "if (false) return err('canals_stale');"],
  ['English summary gone', 'pp-canals.js', 'data-en="\' + cnEsc(sumEn)', 'data-x="\' + cnEsc(sumEn)'],
  ['retreat: hamza not folded', 'pp-canals.js', ".replace(/[أإآ]/g, 'ا')", ""],
  ['retreat: measurements carried', 'pp-canals.js', "    var o = { r: c.r, s: c.s, i: c.i || 1 };\n    if (c.nm) o.nm = c.nm;", "    var o = Object.assign({}, c);\n    if (c.nm) o.nm = c.nm;"],
  ['copy: estimate not said', 'pp-canals.js', "(c.e ? ' (تقدير من الأشعة)' : '')", "''"],
  ['copy: unsorted', 'pp-canals.js', "  cnSort(card.canals).forEach(function (c) {\n    var bits = [];", "  (card.canals).forEach(function (c) {\n    var bits = [];"],
  ['AI: prefix match accepted', 'pp-canals.js', "'(?![\\\\d.]*\\\\d)'", "''"],
  ['AI: line never added', 'pp-canals.js', "  return have ? text : (text.replace(/\\s+$/, '') + '\\n' + line);", "  return text;"],
  ['follow-up hook gone', 'pp-followup.js', "  if (window.SyCanals) h += window.SyCanals.fuLine(base);", ""],
  ['ج3: tooth images not first', 'pp-canals.js', "    if (ta !== tb) return ta - tb;\n", ""],
  ['ج3: estimate flag dropped', 'pp-canals.js', "  c.wl = Math.round(mm * 10) / 10; c.e = true;", "  c.wl = Math.round(mm * 10) / 10;"],
  ['ج3: eal not → both', 'pp-canals.js', "E.method === 'eal' ? 'both' : E.method;", "E.method;"],
  ['ج3: uncalibrated accepted', 'xray-viewer.js', "      if (!cal) { render(); status(", "      if (false) { render(); status("],
  ['ج3: range not checked', 'xray-viewer.js', "      if (!(mm >= 5 && mm <= 40)) {", "      if (false) {"],
  ['ج3: tool not restored', 'xray-viewer.js', "    if (S.toolBefore) { S.tool = S.toolBefore; S.toolBefore = null; }", ""],
  ['ج3: windows stay under', 'pp-canals.js', "  under.forEach(function (el) { el.classList.remove('open'); });", ""],
  ['AI hook gone', 'pp-extras.js', "    if (_cnLine && window.SyCanals.aiEnsure) text = window.SyCanals.aiEnsure(text, _cnLine);\n", ""]
];
let missed = [];
for (const [tag, f, a, b] of MUT) {
  if (F[f].indexOf(a) < 0) { missed.push(tag + ' (بلا مرساة)'); continue; }
  const G = Object.assign({}, F); G[f] = F[f].replace(a, b);
  let r; try { r = run(G); } catch (e) { r = [[false, e.message]]; }
  if (!r.some(x => !x[0])) missed.push(tag);
}
if (missed.length) { console.log('❌ prove-canals --self-test: طفراتٌ لم تُكشف: ' + missed.join(' · ')); process.exit(1); }
console.log('✅ prove-canals --self-test: ' + res.length + ' توكيداً · ' + MUT.length + '/' + MUT.length + ' طفرة كُشفت');
