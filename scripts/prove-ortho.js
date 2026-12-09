/* M243 (ج1) — مثبتُ ملف التقويم: مستقل، على الملفات الحيّة (vm للدوال النقيّة + شواهدُ التوصيل).
   الطلب (المالك، 9 كانون الأول 2026): «ملف التقويم» ببطاقة المريض — الحالةُ والتشخيص، وقيدُه: لا مساسَ بالمحاسبة.
   (١) قاعدةُ المخطط: بلا ملفٍّ السلكُ كما كان · «قيد الدراسة» و«فعّال» يرسمان · بعد فكّ الجهاز (تثبيت · منتهٍ · متوقف)
       يختفي — إلا جلسةً سُجّلت بعد ذلك التاريخ · والشريحةُ (المدّة) تتبع القاعدةَ نفسها.
   (٢) رقعةُ الحالة تطابق قيودَ الهجرة: النهايةُ مع المنتهي/المتوقف وحدهما · السببُ مع المتوقف وحده · التثبيتُ بعد البدء.
   (٣) القياسات: المدى مرآةُ قيود الهجرة · فارغٌ ≠ صفر · الخطُّ المتوسط موقَّعٌ بالاتجاه · أرقامٌ عربية.
   (٤) الاقتراح من جلسة التقويم المسجّلة (الفك · المدّة · البدء) ولا يُكتب شيءٌ بـledger_sessions من هذا الملف.
   (٥) الهجرة: RLS للمالك مع ملكية المريض · بوابة الاشتراك · لا anon · ملفٌّ مفتوح واحد · النشر اللحظي.
   (٦) التوصيل: التحميلُ قبل أول رسم · التحديثُ اللحظي · النسخةُ الاحتياطية · سجلُّ النشاط · وضعُ القراءة · الإنجليزية.
   --self-test: كلُّ طفرةٍ لا بدّ أن تحمّر. */
'use strict';
const fs = require('fs'), path = require('path'), vm = require('vm');
const ROOT = path.join(__dirname, '..');
const read = f => fs.readFileSync(path.join(ROOT, f), 'utf8');
let pass = 0, fail = 0;
const ok = (c, m) => { if (c) pass++; else { fail++; console.log('FAIL', m); } };
const eq = (a, b, m) => ok(JSON.stringify(a) === JSON.stringify(b), m + ' — ' + JSON.stringify(a) + ' ≠ ' + JSON.stringify(b));
const FILES = ['pp-ortho.js', 'pp-dental.js', 'patient-profile.html', 'patient-profile.css', 'migrations/243_ortho_cases.sql', 'index.html', 'audit-log.html', 'i18n-en.js',
  'scripts/check-mirrors.js', 'scripts/cache-bust.sh', 'scripts/db-bootstrap.py', 'scripts/validate.sh'];
const base = {}; FILES.forEach(f => { base[f] = read(f); });

function load(F) {
  const ctx = { window: {}, console: { warn() {}, log() {} }, document: { getElementById() { return null; }, querySelectorAll() { return []; } } };
  ctx.sessions = []; ctx.orthoTreatmentNames = () => ({ 'تقويم ثابت': { id: 'ortho-fixed', name: 'تقويم ثابت' }, 'تقويم متحرك': { id: 'ortho-removable', name: 'تقويم متحرك' } });
  vm.createContext(ctx); vm.runInContext(F['pp-ortho.js'], ctx);
  return ctx;
}
const C = (o) => Object.assign({ id: 'c1', status: 'active', started_on: '2026-03-10', retention_on: null, ended_on: null, created_at: '2026-03-10T09:00:00Z' }, o);
const S = (o) => Object.assign({ id: 's1', type: 'تقويم ثابت', tooth_num: null, parent_id: null, status: 'completed', arch: 'U', quadrant: null, date: '2026-03-10', ortho_start: '2026-03-10', ortho_months: 18 }, o);

function suite(F) {
  const X = load(F), OR = F['pp-ortho.js'], PP = F['patient-profile.html'], PD = F['pp-dental.js'], M = F['migrations/243_ortho_cases.sql'];

  /* ── (١) قاعدةُ المخطط ── */
  ok(X.orthSessionDrawn(S(), []) === true, 'no file ⇒ the wire draws exactly as before');
  ok(X.orthSessionDrawn(S(), [C({ status: 'assessment', started_on: null })]) === true, 'assessment ⇒ draws');
  ok(X.orthSessionDrawn(S(), [C()]) === true, 'active ⇒ draws');
  ok(X.orthSessionDrawn(S(), [C({ status: 'retention', retention_on: '2027-09-01' })]) === false, 'retention ⇒ the wire is off');
  ok(X.orthSessionDrawn(S(), [C({ status: 'finished', retention_on: '2027-09-01', ended_on: '2028-09-01' })]) === false, 'finished ⇒ off');
  ok(X.orthSessionDrawn(S(), [C({ status: 'stopped', ended_on: '2026-08-01' })]) === false, 'stopped ⇒ off');
  ok(X.orthSessionDrawn(S({ date: '2029-01-05' }), [C({ status: 'finished', retention_on: '2027-09-01', ended_on: '2028-09-01' })]) === true, 'a session recorded after the appliance came off draws (a new course without a file yet)');
  ok(X.orthSessionDrawn(S({ date: '2027-09-01' }), [C({ status: 'retention', retention_on: '2027-09-01' })]) === false, 'a session dated the removal day itself belongs to the closed course');
  ok(X.orthSessionDrawn(S({ date: '2028-01-01' }), [C({ status: 'finished', retention_on: '2027-09-01', ended_on: '2028-09-01' })]) === true, 'the appliance-off date is the retention start, not the file end');
  ok(X.orthSessionDrawn(S(), [C({ id: 'old', status: 'finished', ended_on: '2024-01-01', created_at: '2022-01-01T00:00:00Z' }), C({ id: 'new', status: 'active', created_at: '2026-03-10T00:00:00Z' })]) === true, 'an open file outranks an older closed one');
  ok(X.orthSessionDrawn(S(), [C({ id: 'a', status: 'active', created_at: '2020-01-01T00:00:00Z' }), C({ id: 'b', status: 'finished', ended_on: '2026-06-01', created_at: '2026-01-01T00:00:00Z' })]) === true, 'open before closed whatever the creation order');
  ok(/var tr = names\[s\.type\]; if \(!tr\) continue;[^\n]*\n\s+if \(typeof orthSessionDrawn === 'function' && !orthSessionDrawn\(s\)\) continue;/.test(PD), 'chart: orthoForArch asks the file before drawing');
  ok(/if \(!names\[s\.type\]\) continue;\n\s+if \(typeof orthSessionDrawn === 'function' && !orthSessionDrawn\(s\)\) continue;/.test(PD), 'chart: the months chip follows the same rule as the wire');
  ok(/var fileChip = \(typeof orthBannerChip === 'function'\) \? orthBannerChip\(\) : '';/.test(PD) && /if \(window\.__historyMode\) return '';\n\s+var c = orthOpenCase\(_orthCases\);/.test(OR), 'banner: the open file shows as a chip, never in the historical view');

  /* ── (٢) رقعةُ الحالة ── */
  eq(X.orthStatusPatch(C(), 'retention', '2027-09-01').patch, { status: 'retention', retention_on: '2027-09-01', ended_on: null, stop_reason: null }, 'active → retention');
  eq(X.orthStatusPatch(C(), 'retention', '2026-01-01'), { error: 'before_start' }, 'retention before the start is refused');
  eq(X.orthStatusPatch(C({ status: 'assessment', started_on: null }), 'retention', '2027-01-01'), { error: 'start_missing' }, 'retention needs a recorded start');
  eq(X.orthStatusPatch(C({ status: 'retention', retention_on: '2027-09-01' }), 'finished', '2028-09-01').patch, { status: 'finished', ended_on: '2028-09-01', stop_reason: null }, 'retention → finished keeps the removal date');
  eq(X.orthStatusPatch(C({ status: 'retention', retention_on: '2027-09-01' }), 'finished', '2027-08-01'), { error: 'before_retention' }, 'finish before the removal is refused');
  eq(X.orthStatusPatch(C(), 'stopped', '2026-08-01', '  لم يعد   المريض ').patch, { status: 'stopped', ended_on: '2026-08-01', stop_reason: 'لم يعد المريض' }, 'stopped carries its trimmed reason');
  eq(X.orthStatusPatch(C(), 'stopped', '2026-08-01', '').patch.stop_reason, null, 'an empty reason is stored as NULL');
  eq(X.orthStatusPatch(C(), 'stopped', '2026-08-01', 'x'.repeat(201)), { error: 'reason_long' }, 'a reason over 200 characters is refused');
  eq(X.orthStatusPatch(C({ status: 'finished', ended_on: '2028-01-01' }), 'active', '2026-03-10').patch, { status: 'active', started_on: '2026-03-10', retention_on: null, ended_on: null, stop_reason: null }, 're-opening clears the end, the removal and the reason');
  eq(X.orthStatusPatch(C(), 'assessment', '').patch, { status: 'assessment', started_on: null, retention_on: null, ended_on: null, stop_reason: null }, 'back to assessment clears every date');
  eq(X.orthStatusPatch(C(), 'finished', ''), { error: 'date_required' }, 'a closing status needs its date');
  eq(X.orthStatusPatch(C(), 'done', '2026-01-01'), { error: 'bad_status' }, 'an unknown status is refused');
  ['finished', 'stopped'].forEach(t => { const p = X.orthStatusPatch(C(), t, '2026-12-01').patch; ok(p.ended_on === '2026-12-01', t + ' always writes ended_on (ortho_cases_end_chk)'); });
  ['assessment', 'active', 'retention'].forEach(t => { const p = X.orthStatusPatch(C(), t, '2026-12-01').patch; ok(p.ended_on === null && p.stop_reason === null, t + ' never keeps an end date or a reason (ortho_cases_end_chk · stop_chk)'); });
  ok(X.orthStatusPatch(C({ status: 'assessment', started_on: null }), 'active', '2026-03-10').patch.started_on === '2026-03-10' && X.orthStatusPatch(C(), 'retention', '2027-01-01').patch.retention_on === '2027-01-01'
    && /CONSTRAINT ortho_cases_start_chk CHECK \(status NOT IN \('active', 'retention'\) OR started_on IS NOT NULL\)/.test(M) && /CONSTRAINT ortho_cases_ret_chk CHECK \(status <> 'retention' OR retention_on IS NOT NULL\)/.test(M),
    'an active file always has its start and a retained one its removal day — written by the patch and enforced by the migration');
  ok(/CONSTRAINT ortho_cases_end_chk CHECK \(\(status IN \('finished', 'stopped'\)\) = \(ended_on IS NOT NULL\)\)/.test(M) && /CONSTRAINT ortho_cases_stop_chk CHECK \(stop_reason IS NULL OR status = 'stopped'\)/.test(M), 'migration: the end date and the reason are tied to the status');

  /* ── (٣) القياسات ── */
  eq(X.orthReadMm('overjet_mm', ''), null, 'an empty measurement is NULL, not zero');
  eq(X.orthReadMm('overjet_mm', '0'), 0, 'zero is a value');
  eq(X.orthReadMm('overjet_mm', '6.3'), 6.5, 'rounded to the nearest half millimetre');
  eq(X.orthReadMm('overjet_mm', '٤٫٥'.replace('٫', ',')), 4.5, 'Arabic digits and a comma are read');
  ok(X.orthReadMm('overjet_mm', '26') === undefined && X.orthReadMm('overjet_mm', '-16') === undefined, 'overjet outside −15…25 is refused');
  ok(X.orthReadMm('crowd_u_mm', '-1') === undefined && X.orthReadMm('crowd_u_mm', '31') === undefined, 'crowding outside 0…30 is refused');
  ok(X.orthReadMm('overbite_mm', 'abc') === undefined && X.orthReadMm('nope', '1') === undefined, 'text and unknown keys are refused');
  eq(X.orthReadMm('overbite_mm', '-3'), -3, 'a negative overbite (open bite) is accepted');
  eq([X.orthMidline(2, 'left'), X.orthMidline(2, 'right'), X.orthMidline(0, 'left'), X.orthMidline(null, 'left')], [-2, 2, 0, null], 'midline: signed by its direction; zero has no sign; empty stays empty');
  Object.keys(X.ORTH_MM).forEach(k => {
    const lim = X.ORTH_MM[k], re = new RegExp(k + '\\s+NUMERIC\\(\\d,1\\) CHECK \\(' + k + '\\s+IS NULL OR ' + k + '\\s+BETWEEN (-?\\d+) AND (-?\\d+)\\)'), m = re.exec(M);
    ok(m && +m[1] === lim[0] && +m[2] === lim[1], 'range of ' + k + ' mirrors the migration CHECK');
  });
  eq([X.orthCrowdGrade(0), X.orthCrowdGrade(3.5), X.orthCrowdGrade(4), X.orthCrowdGrade(8), X.orthCrowdGrade(8.5), X.orthCrowdGrade(null)], ['لا يوجد', 'خفيف', 'متوسط', 'متوسط', 'شديد', ''], 'crowding grade: <4 mild · 4–8 moderate · >8 severe');
  const enumOf = (col) => { const m = new RegExp('\\n\\s+' + col + "\\s+(?:TEXT|SMALLINT)[\\s\\S]{0,90}?IN\\s*\\(([^)]*)\\)").exec(M); return m ? m[1].replace(/\s/g, '').replace(/'/g, '').split(',') : null; };
  [['status', 'ORTH_STATUS'], ['arches', 'ORTH_ARCHES'], ['vertical', 'ORTH_VERTICAL'], ['profile', 'ORTH_PROFILE'], ['angle_class', 'ORTH_ANGLE'], ['molar_r', 'ORTH_REL'],
   ['crossbite_post', 'ORTH_XB_POST'], ['openbite', 'ORTH_OPENBITE'], ['hygiene', 'ORTH_HYGIENE']].forEach(p => {
    eq((enumOf(p[0]) || []).slice().sort(), Object.keys(X[p[1]]).sort(), p[1] + ' ≡ the migration CHECK of ' + p[0]);
  });
  const appl = /appliance\s+TEXT CHECK \(appliance IS NULL OR appliance IN\s*\(([^)]*)\)\)/.exec(M);
  eq(appl ? appl[1].replace(/\s/g, '').replace(/'/g, '').split(',').sort() : null, Object.keys(X.ORTH_APPLIANCE).sort(), 'ORTH_APPLIANCE ≡ the migration CHECK');
  const hab = /habits <@ ARRAY\[([^\]]*)\]::text\[\]/.exec(M);
  eq(hab ? hab[1].replace(/\s/g, '').replace(/'/g, '').split(',').sort() : null, X.ORTH_HABIT_KEYS.slice().sort(), 'habit keys ≡ the migration CHECK');
  ok(X.ORTH_DX_FIELDS.every(k => new RegExp('\\n\\s+' + k + '\\s').test(M)), 'every diagnosis field the form names is a column of ortho_cases');
  eq(X.orthDxCount({ habits: [], overjet_mm: 0, angle_class: 'I', notes: '' }), 2, 'the «recorded» counter: zero counts, empty text and no habits do not');

  /* ── (٤) الاقتراح من الجلسة والمدّة ── */
  eq(X.orthPrefill([], null), { status: 'assessment', started_on: '', est_months: null, arches: 'both', appliance: null }, 'no orthodontic session ⇒ a blank assessment file');
  eq(X.orthPrefill([S()], null), { status: 'active', started_on: '2026-03-10', est_months: 18, arches: 'upper', appliance: null }, 'an upper-arch session ⇒ active, its start, its months, upper');
  eq(X.orthPrefill([S(), S({ id: 's2', arch: 'L', date: '2026-04-01', ortho_start: '2026-04-01', ortho_months: 20 })], null).arches, 'both', 'upper + lower sessions ⇒ both arches');
  eq(X.orthPrefill([S(), S({ id: 's2', arch: 'L', date: '2026-04-01', ortho_start: '2026-04-01', ortho_months: 20 })], null).started_on, '2026-03-10', 'the earliest session is the start');
  eq(X.orthPrefill([S({ status: 'planned' })], null).status, 'assessment', 'a planned session alone ⇒ still under assessment');
  eq(X.orthPrefill([S({ type: 'تقويم متحرك' })], null).appliance, 'removable', 'a removable-appliance session suggests the removable appliance');
  eq(X.orthPrefill([S({ tooth_num: 11 }), S({ id: 'k', parent_id: 's1' }), S({ id: 'x', type: 'حشوة' }), S({ id: 'c', status: 'cancelled' })], null).status, 'assessment', 'tooth rows, follow-ups, other treatments and cancelled rows are not orthodontic sessions');
  eq(X.orthMonthsBetween('2026-03-10', '2026-12-09'), 8, 'whole months: 10 Mar → 9 Dec = 8');
  eq(X.orthMonthsBetween('2026-03-10', '2026-12-10'), 9, 'whole months: 10 Mar → 10 Dec = 9');
  eq(X.orthMonthsBetween('2026-03-10', '2026-03-01'), null, 'an end before the start has no duration');
  eq(X.orthProgress(C({ est_months: 18 }), '2026-12-09'), { elapsed: 8, est: 18, pct: 44, over: false }, 'progress: elapsed of expected');
  eq(X.orthProgress(C({ est_months: 6 }), '2026-12-09').over, true, 'progress: past the expected duration is flagged');
  eq(X.orthProgress(C({ est_months: 18, status: 'retention', retention_on: '2027-03-10' }), '2029-01-01').elapsed, 12, 'progress stops counting at the appliance removal');
  eq(X.orthProgress(C({ started_on: null }), '2026-12-09'), null, 'no start ⇒ no progress line');
  ok(!/ledger_sessions|payment_splits|ledger_payments|realloc|buildFifoSplits/.test(OR.replace(/\/\*[\s\S]*?\*\//g, '')), 'accounting wall: pp-ortho.js names no financial table and never writes a session');
  ok((OR.match(/window\.sb\.from\('([a-z_]+)'\)/g) || []).every(x => x === "window.sb.from('ortho_cases')"), 'pp-ortho.js reads and writes ortho_cases only');
  ok(!/window\.sb\.rpc\(/.test(OR), 'no RPC: the demo card keeps the file in memory like every plain table');

  /* ── (٥) الهجرة ── */
  ok(/USING \(doctor_id = \(SELECT auth\.uid\(\)\)\)\s+WITH CHECK \(doctor_id = \(SELECT auth\.uid\(\)\)\s+AND EXISTS \(SELECT 1 FROM public\.patients p WHERE p\.id = patient_id AND p\.doctor_id = \(SELECT auth\.uid\(\)\)\)\)/.test(M), 'migration: owner-only RLS with the patient ownership check');
  ok(/REVOKE ALL ON public\.ortho_cases FROM anon;/.test(M) && /SELECT public\._sub_guard_table\('public\.ortho_cases'\);/.test(M), 'migration: no anon grant + the subscription gate');
  ok(/CREATE UNIQUE INDEX IF NOT EXISTS uq_ortho_cases_open ON public\.ortho_cases \(patient_id\)\s+WHERE status IN \('assessment', 'active', 'retention'\);/.test(M), 'migration: one open file per patient');
  ok(/ALTER PUBLICATION supabase_realtime ADD TABLE public\.ortho_cases;/.test(M) && /REFERENCES public\.patients\(id\) ON DELETE CASCADE/.test(M) && /REFERENCES auth\.users\(id\)\s+ON DELETE CASCADE/.test(M), 'migration: realtime + cascades with the patient and the account');
  ok(/'migrations\/243_ortho_cases\.sql',/.test(F['scripts/db-bootstrap.py']), 'the migration is registered for a fresh database');

  /* ── (٦) التوصيل ── */
  ok(/\(async function\(\)\{ if \(typeof orthLoad === 'function'\) await orthLoad\(\); \}\)\(\),/.test(PP), 'loadAll loads the file with the batch — before the first chart render');
  ok(/\{ t: 'ortho_cases', filter: _pf \}/.test(PP), 'live refresh watches ortho_cases for this patient');
  const iM = PP.indexOf('<script src="pp-modules.js?v='), iD = PP.indexOf('<script src="pp-dental.js?v='), iO = PP.indexOf('<script src="pp-ortho.js?v=');
  ok(iM > -1 && iD > iM && iO > iD, 'pp-ortho.js loads after pp-modules.js (ppGuarded) and pp-dental.js (orthoTreatmentNames)');
  ok(F['scripts/cache-bust.sh'].split('pp-ortho\\.js|').length === 3, 'pp-ortho.js is a cache-busted asset (both lists)');
  ok(/\['ortho_cases', 'doctor_id', 'ملفات التقويم'\]/.test(F['index.html']) && F['index.html'].indexOf("['ortho_cases'") > F['index.html'].indexOf("['patients', 'doctor_id'"), 'backup: ortho files are exported, after the patients they point at');
  ok(/'patient\.ortho_case', 'patient\.consent_sign'/.test(F['audit-log.html']) && (OR.match(/orthAudit\('patient\.ortho_case'/g) || []).length === 4, 'audit: create/edit · status · diagnosis · delete are logged under one visible action');
  const CM = F['scripts/check-mirrors.js'];
  ok(/'orthCaseOpen', 'orthCaseSave', 'orthStatusOpen', 'orthStatusSave', 'orthDxOpen', 'orthDxSave', 'orthCaseDelete',/.test(CM) && /'pp-ortho\.js', 'pp-followup\.js'\];\n\s+const PP_WRITE/.test(CM), 'read-only mode: every writing handler is registered (hidden by the generated CSS line)');
  ['orthCaseOpen', '_orthCaseSave_inner', 'orthStatusOpen', '_orthStatusSave_inner', 'orthDxOpen', '_orthDxSave_inner', '_orthCaseDelete_inner'].forEach(fn => {
    const m = new RegExp('function ' + fn + '\\([^)]*\\) \\{\\n\\s+if \\(orthLocked\\(\\)\\) return;').test(OR);
    ok(m, fn + ': the lock (read-only · historical view · inactive account) is its first line');
  });
  ok(/function orthLocked\(\) \{\n\s+if \(window\.SyDentSub && window\.SyDentSub\.blockReadOnly && window\.SyDentSub\.blockReadOnly\(\)\) return true;[^\n]*\n\s+if \(window\.__historyMode\)/.test(OR), 'orthLocked: read-only subscription first, then the historical view');
  ok((OR.match(/\.eq\('doctor_id', currentUser\.id\)/g) || []).length === 4 && /row\.doctor_id = currentUser\.id; row\.patient_id = patientId;/.test(OR), 'every update/delete is scoped to the owner, and the insert carries owner and patient');
  ok(/res\.error \|\| !res\.data \|\| !res\.data\.length/.test(OR), 'a delete that removed nothing is reported, not announced as done');
  ok(/var failed = true;[\s\S]{0,420}_orthCases = r\.data; _orthMissing = false; failed = false;[\s\S]{0,330}_orthFailed = failed;/.test(OR) && /if \(_orthFailed\) \{ body\.innerHTML = [^\n]*تعذّر تحميل ملف التقويم/.test(OR)
    && /if \(isNew && \(_orthFailed \|\| _orthMissing\)\) \{ showToast\(/.test(OR), 'a failed read is not «no file»: the tab says so and a new file is refused');
  eq([X.orthIsMissingTable({ code: 'PGRST205', message: "Could not find the table 'public.ortho_cases' in the schema cache" }), X.orthIsMissingTable({ code: '42P01', message: 'relation "public.ortho_cases" does not exist' }),
      X.orthIsMissingTable({ message: 'Failed to fetch' }), X.orthIsMissingTable({ code: '42501', message: 'new row violates row-level security policy' }), X.orthIsMissingTable(null)], [true, true, false, false, false], 'a missing table is told apart from a network failure and an RLS refusal');
  ok(/id="orthCephSlot"/.test(OR) && /data-sub="ceph" onclick="orthSub\('ceph'\)">سيفالومتريك</.test(PP), 'the cephalometric tab is a reserved place only');
  ok(/id="tabBtnOrtho" data-en="Orthodontics"/.test(PP) && /'ملف التقويم': 'Orthodontic file'/.test(F['i18n-en.js']) && /data-en="months">شهر</.test(OR), 'English: the ambiguous words carry explicit English');
  /* كلُّ نصٍّ عربي ثابت بالملف له ترجمة (الجمل المركّبة بقطعها) */
  const D = (() => { const c = { window: {} }; vm.createContext(c); vm.runInContext(F['i18n-en.js'], c); return c.window.SyI18nDict; })();
  const strs = new Set(); let m; const re = /'((?:[^'\\\n]|\\.)*[؀-ۿ](?:[^'\\\n]|\\.)*)'/g;
  const code = OR.replace(/\/\*[\s\S]*?\*\//g, '');
  while ((m = re.exec(code))) strs.add(m[1].replace(/\\n/g, '\n').replace(/\\'/g, "'"));
  const core = s => s.replace(/^[^؀-ۿ«(]+/, '').replace(/[^؀-ۿ.»)؟:…]+$/, '');
  const pieces = s => s.split(/<[^>]+>/).map(x => x.trim()).filter(x => /[؀-ۿ]/.test(x));
  /* سجلُّ النشاط يُخزَّن بالعربية كما كُتب (كلُّ أوصاف السجل كذلك) — خارج الترجمة */
  const AUDIT = ['تعديل بيانات ملف التقويم', 'تشخيص تقويمي:', 'بلا تصنيف', 'حالة ملف التقويم:'];
  const miss = [];
  strs.forEach(s => pieces(s).forEach(p => {
    if (/removable|replace\(|٠١٢٣٤٥٦٧٨٩/.test(p)) return;   // مصدرُ تعبيرٍ نمطي · جدولُ الأرقام العربية
    const k = p.replace(/\s+/g, ' ').trim(), c = core(k);
    if (AUDIT.indexOf(k) > -1) return;
    const variants = [k, c, c.replace(/[.:،]$/, ''), k.replace(/: $/, ':')];
    const data = /^(شهر|من)$/.test(c);   // carried by data-en
    if (!data && !variants.some(v => D[v] != null) && !(p.indexOf('\n') > -1 && p.split('\n').every(x => D[x.trim()] != null))) miss.push(k);
  }));
  eq(miss, [], 'every Arabic text of pp-ortho.js has its English entry');
  ok(/node "\$S\/prove-ortho\.js" --self-test \| tail -1 \|\| FAIL=1/.test(F['scripts/validate.sh']), 'this prover runs in the gate with its mutants');
}

const rep = (f, a, b) => F => { const o = Object.assign({}, F); if (o[f].indexOf(a) < 0) return o; o[f] = o[f].replace(a, b); return o; };
const MUTANTS = [
  ['retention still draws the wire', rep('pp-ortho.js', "  if (c.status === 'assessment' || c.status === 'active') return true;\n  var off = orthOffDate(c)", "  if (c.status !== 'finished') return true;\n  var off = orthOffDate(c)")],
  ['a file hides the wire while active', rep('pp-ortho.js', "  if (c.status === 'assessment' || c.status === 'active') return true;\n  var off = orthOffDate(c)", "  if (c.status === 'assessment') return true;\n  var off = orthOffDate(c)")],
  ['no file hides the wire', rep('pp-ortho.js', '  if (!c) return true;\n  if (c.status ===', '  if (!c) return false;\n  if (c.status ===')],
  ['a later session stays hidden', rep('pp-ortho.js', 'return !!(off && d && d > off);', 'return false;')],
  ['the removal day draws again', rep('pp-ortho.js', 'return !!(off && d && d > off);', 'return !!(off && d && d >= off);')],
  ['off date = the file end', rep('pp-ortho.js', 'return orthYmd(c.retention_on) || orthYmd(c.ended_on);', 'return orthYmd(c.ended_on) || orthYmd(c.retention_on);')],
  ['closed file outranks the open one', rep('pp-ortho.js', 'if (oa !== ob) return ob - oa;', 'if (oa !== ob) return oa - ob;')],
  ['chart ignores the file', rep('pp-dental.js', "    if (typeof orthSessionDrawn === 'function' && !orthSessionDrawn(s)) continue;   // M243: the ortho file says", '    // M243: the ortho file says')],
  ['months chip ignores the file', rep('pp-dental.js', "    if (typeof orthSessionDrawn === 'function' && !orthSessionDrawn(s)) continue;   // M243: same rule", '    // M243: same rule')],
  ['chip in the historical view', rep('pp-ortho.js', "  if (window.__historyMode) return '';\n  var c = orthOpenCase(_orthCases);", '  var c = orthOpenCase(_orthCases);')],
  ['retention without a start', rep('pp-ortho.js', "    if (!start) return { error: 'start_missing' };\n", '')],
  ['retention before the start', rep('pp-ortho.js', "    if (date < start) return { error: 'before_start' };\n    return { patch: { status: 'retention'", "    return { patch: { status: 'retention'")],
  ['finish before the removal', rep('pp-ortho.js', "  if (ret && date < ret) return { error: 'before_retention' };\n", '')],
  ['reason kept on a finished file', rep('pp-ortho.js', "return { patch: { status: 'finished', ended_on: date, stop_reason: null } };", "return { patch: { status: 'finished', ended_on: date } };")],
  ['re-open keeps the end date', rep('pp-ortho.js', "{ status: 'active', started_on: date, retention_on: null, ended_on: null, stop_reason: null }", "{ status: 'active', started_on: date, retention_on: null, stop_reason: null }")],
  ['closing without a date', rep('pp-ortho.js', "  if (target !== 'assessment' && !/^\\d{4}-\\d{2}-\\d{2}$/.test(date)) return { error: 'date_required' };\n", '')],
  ['long reason accepted', rep('pp-ortho.js', "  if (r.length > ORTH_STOP_MAX) return { error: 'reason_long' };\n", '')],
  ['empty measurement = zero', rep('pp-ortho.js', "  if (s === '') return null;\n  if (!/^-?", "  if (s === '') return 0;\n  if (!/^-?")],
  ['range not enforced', rep('pp-ortho.js', '  if (!lim || n < lim[0] || n > lim[1]) return undefined;', '  if (!lim) return undefined;')],
  ['overjet range drifted', rep('pp-ortho.js', 'overjet_mm: [-15, 25]', 'overjet_mm: [-15, 30]')],
  ['midline loses its side', rep('pp-ortho.js', "return side === 'left' ? -Math.abs(mag) : Math.abs(mag);", 'return Math.abs(mag);')],
  ['crowding grade shifted', rep('pp-ortho.js', "return mm < 4 ? 'خفيف'", "return mm <= 4 ? 'خفيف'")],
  ['appliance vocabulary drifted', rep('pp-ortho.js', "aligners: 'تقويم شفاف', ", "aligners: 'تقويم شفاف', clear: 'شفاف', ")],
  ['status vocabulary drifted', rep('migrations/243_ortho_cases.sql', "CHECK (status IN ('assessment', 'active', 'retention', 'finished', 'stopped')),", "CHECK (status IN ('assessment', 'active', 'retention', 'finished')),")],
  ['prefill from a planned session', rep('pp-ortho.js', "  if (done.length) { out.status = 'active'; out.started_on = start; }", "  out.status = 'active'; out.started_on = start;")],
  ['prefill counts follow-ups', rep('pp-ortho.js', 's && !s.tooth_num && !s.parent_id && N[s.type]', 's && !s.tooth_num && N[s.type]')],
  ['months off by the day', rep('pp-ortho.js', '  if (+b.slice(8, 10) < +a.slice(8, 10)) m -= 1;\n', '')],
  ['progress ignores the removal', rep('pp-ortho.js', 'var end = orthYmd(c.retention_on) || orthYmd(c.ended_on) || orthYmd(today);', 'var end = orthYmd(today);')],
  ['writes a session', rep('pp-ortho.js', "  orthAudit('patient.ortho_case', res.data, 'حالة ملف التقويم: '", "  await window.sb.from('ledger_sessions').update({ followup_state: 'closed' }).eq('patient_id', patientId);\n  orthAudit('patient.ortho_case', res.data, 'حالة ملف التقويم: '")],
  ['RLS without the patient check', rep('migrations/243_ortho_cases.sql', "\n                  AND EXISTS (SELECT 1 FROM public.patients p WHERE p.id = patient_id AND p.doctor_id = (SELECT auth.uid())));", ');')],
  ['anon grant left', rep('migrations/243_ortho_cases.sql', 'REVOKE ALL ON public.ortho_cases FROM anon;\n', '')],
  ['no subscription gate', rep('migrations/243_ortho_cases.sql', "SELECT public._sub_guard_table('public.ortho_cases');\n", '')],
  ['two open files allowed', rep('migrations/243_ortho_cases.sql', 'CREATE UNIQUE INDEX IF NOT EXISTS uq_ortho_cases_open', 'CREATE INDEX IF NOT EXISTS uq_ortho_cases_open')],
  ['end date free of the status', rep('migrations/243_ortho_cases.sql', "  CONSTRAINT ortho_cases_end_chk CHECK ((status IN ('finished', 'stopped')) = (ended_on IS NOT NULL)),\n", '')],
  ['retention without its removal day in the database', rep('migrations/243_ortho_cases.sql', "  CONSTRAINT ortho_cases_ret_chk CHECK (status <> 'retention' OR retention_on IS NOT NULL)\n", '')],
  ['active without a start in the database', rep('migrations/243_ortho_cases.sql', "  CONSTRAINT ortho_cases_start_chk CHECK (status NOT IN ('active', 'retention') OR started_on IS NOT NULL),\n", '')],
  ['a failed read shows «open a file»', rep('pp-ortho.js', '  _orthFailed = failed;\n', '  _orthFailed = false;\n')],
  ['a network failure read as a missing table', rep('pp-ortho.js', "return /^(42P01|PGRST205)$/.test(String(e.code || '')) || /schema cache|does not exist|Could not find the table/i.test(String(e.message || ''));", 'return true;')],
  ['file loaded after the chart', rep('patient-profile.html', "    (async function(){ if (typeof orthLoad === 'function') await orthLoad(); })(),", '')],
  ['no live refresh', rep('patient-profile.html', ", { t: 'ortho_cases', filter: _pf }", '')],
  ['not in the backup', rep('index.html', "  ['ortho_cases', 'doctor_id', 'ملفات التقويم'],   // M243\n", '')],
  ['audit action invisible', rep('audit-log.html', "'patient.ortho_case', ", '')],
  ['save without the lock', rep('pp-ortho.js', 'async function _orthDxSave_inner() {\n  if (orthLocked()) return;', 'async function _orthDxSave_inner() {')],
  ['delete without the lock', rep('pp-ortho.js', 'async function _orthCaseDelete_inner() {\n  if (orthLocked()) return;', 'async function _orthCaseDelete_inner() {')],
  ['lock ignores read-only', rep('pp-ortho.js', '  if (window.SyDentSub && window.SyDentSub.blockReadOnly && window.SyDentSub.blockReadOnly()) return true;   /* M141-ب */\n  if (window.__historyMode) { showToast(\'🕰️ عرض تاريخي للقراءة فقط — أنهِ العرض للتعديل\'); return true; }\n  if (window.SyDentLock && window.SyDentLock.isDoctorAccountInactive && window.SyDentLock.isDoctorAccountInactive()) {\n    showToast(\'🔒 حسابك غير نشط — لا يمكن تعديل ملف التقويم\');', '  if (window.__historyMode) { showToast(\'🕰️ عرض تاريخي للقراءة فقط — أنهِ العرض للتعديل\'); return true; }\n  if (window.SyDentLock && window.SyDentLock.isDoctorAccountInactive && window.SyDentLock.isDoctorAccountInactive()) {\n    showToast(\'🔒 حسابك غير نشط — لا يمكن تعديل ملف التقويم\');')],
  ['update not scoped to the owner', rep('pp-ortho.js', "update(out.row).eq('id', _orthEditId).eq('doctor_id', currentUser.id)", "update(out.row).eq('id', _orthEditId)")],
  ['silent empty delete', rep('pp-ortho.js', 'if (res.error || !res.data || !res.data.length)', 'if (res.error)')],
  ['handler unregistered', rep('scripts/check-mirrors.js', "'orthDxOpen', 'orthDxSave', 'orthCaseDelete',", "'orthDxOpen', 'orthCaseDelete',")],
  ['not cache-busted', rep('scripts/cache-bust.sh', 'pp-followup\\.js|pp-ortho\\.js|', 'pp-followup\\.js|')],
  ['a text without English', rep('i18n-en.js', "    'حُفظ التشخيص': 'Diagnosis saved',\n", '')],
  ['months word reads «Month»', rep('pp-ortho.js', '<span data-en="months">شهر</span>', '<span>شهر</span>')],
  ['tab reads as the calendar', rep('patient-profile.html', 'id="tabBtnOrtho" data-en="Orthodontics"', 'id="tabBtnOrtho"')]
];

(function main() {
  suite(base);
  const bp = pass, bf = fail;
  if (process.argv.includes('--self-test')) {
    let bit = 0;
    for (const [name, mut] of MUTANTS) {
      const F2 = mut(base);
      if (JSON.stringify(F2) === JSON.stringify(base)) { console.log('MUTANT DID NOT APPLY:', name); continue; }
      pass = 0; fail = 0; const lg = console.log; console.log = () => {};
      try { suite(F2); } catch (e) { fail++; }
      console.log = lg;
      if (fail > 0) bit++; else console.log('MUTANT SURVIVED:', name);
    }
    pass = bp; fail = bf;
    const all = bit === MUTANTS.length;
    console.log((fail === 0 && all ? '✅' : '❌') + ' prove-ortho: ' + pass + '/' + (pass + fail) + ' · mutants ' + bit + '/' + MUTANTS.length);
    process.exit(fail === 0 && all ? 0 : 1);
  }
  console.log((fail === 0 ? '✅' : '❌') + ' prove-ortho: ' + pass + '/' + (pass + fail));
  process.exit(fail === 0 ? 0 : 1);
})();
