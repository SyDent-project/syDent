/* M245 (ج1) — مثبتُ ملف التقويم: مستقل، على الملفات الحيّة (vm للدوال النقيّة + شواهدُ التوصيل).
   الطلب (المالك، 9 كانون الأول 2026): «ملف التقويم» ببطاقة المريض — الحالةُ والتشخيص، وقيدُه: لا مساسَ بالمحاسبة.
   (١) قاعدةُ المخطط: بلا ملفٍّ السلكُ كما كان · «قيد الدراسة» و«فعّال» يرسمان · بعد فكّ الجهاز (تثبيت · منتهٍ · متوقف)
       يختفي — إلا جلسةً سُجّلت بعد ذلك التاريخ · والشريحةُ (المدّة) تتبع القاعدةَ نفسها.
   (٢) رقعةُ الحالة تطابق قيودَ الهجرة: النهايةُ مع المنتهي/المتوقف وحدهما · السببُ مع المتوقف وحده · التثبيتُ بعد البدء.
   (٣) القياسات: المدى مرآةُ قيود الهجرة · فارغٌ ≠ صفر · الخطُّ المتوسط موقَّعٌ بالاتجاه · أرقامٌ عربية.
   (٤) الاقتراح من جلسة التقويم المسجّلة (الفك · المدّة · البدء) ولا يُكتب شيءٌ بـledger_sessions من هذا الملف.
   (٥) الهجرة: RLS للمالك مع ملكية المريض · بوابة الاشتراك · لا anon · ملفٌّ مفتوح واحد · النشر اللحظي.
   (٦) التوصيل: التحميلُ قبل أول رسم · التحديثُ اللحظي · النسخةُ الاحتياطية · سجلُّ النشاط · وضعُ القراءة · الإنجليزية.
   ج2 (M247): (٧) الزيارات — السلكُ الحالي ومسارُ الأسلاك و«سلك جديد» · المطاطُ الحالي · قراءةُ النموذج مرآةُ قيود الهجرة ·
       موعدُ الزيارة القادمة · متابعاتُ سجل الجلسات للقراءة · لا كتابةَ بجلسة (آخرُ زيارة المريض وحدها) · RLS بملكية الملف.
   --self-test: كلُّ طفرةٍ لا بدّ أن تحمّر. */
'use strict';
const fs = require('fs'), path = require('path'), vm = require('vm');
const ROOT = path.join(__dirname, '..');
const read = f => fs.readFileSync(path.join(ROOT, f), 'utf8');
let pass = 0, fail = 0;
const ok = (c, m) => { if (c) pass++; else { fail++; console.log('FAIL', m); } };
const eq = (a, b, m) => ok(JSON.stringify(a) === JSON.stringify(b), m + ' — ' + JSON.stringify(a) + ' ≠ ' + JSON.stringify(b));
const FILES = ['pp-ortho.js', 'pp-dental.js', 'patient-profile.html', 'patient-profile.css', 'migrations/245_ortho_cases.sql', 'migrations/247_ortho_visits.sql', 'migrations/248_ortho_brackets.sql', 'migrations/308_ortho_components.sql', 'migrations/249_ortho_photos.sql', 'migrations/250_ortho_plan.sql', 'migrations/253_ortho_visit_elastics_set.sql', 'migrations/254_ortho_visit_session.sql', 'index.html', 'audit-log.html', 'i18n-en.js',
  'scripts/check-mirrors.js', 'scripts/cache-bust.sh', 'scripts/db-bootstrap.py', 'scripts/validate.sh', 'scripts/dom-smoke/ortho/run.py', 'migrations/310_ortho_appliance_lower.sql', 'migrations/311_ortho_appliance_note_lower.sql', 'migrations/312_ortho_components_primary.sql', 'migrations/315_ortho_brackets_primary.sql'];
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
  const X = load(F), OR = F['pp-ortho.js'], PP = F['patient-profile.html'], PD = F['pp-dental.js'], M = F['migrations/245_ortho_cases.sql'];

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
  const froms = (OR.match(/window\.sb\.from\('([a-z_]+)'\)[^;\n]{0,40}/g) || []);
  ok(froms.length > 0 && froms.every(x => /^window\.sb\.from\('ortho_(cases|visits)'\)/.test(x) || /^window\.sb\.from\('patients'\)\.update\(\{ last_visit: row\.visit_date \}\)/.test(x)
      || /^window\.sb\.from\('patient_documents'\)\.(select\('\*,ortho_case_id|update\(\{ ortho_case_id: c\.id)/.test(x)),
    'pp-ortho.js touches ortho_cases and ortho_visits only — plus the patient\'s last-visit date, and the orthodontic tag of a clinical photo (ج4)');
  ok(!/window\.sb\.rpc\(/.test(OR), 'no RPC: the demo card keeps the file in memory like every plain table');

  /* ── (٥) الهجرة ── */
  ok(/USING \(doctor_id = \(SELECT auth\.uid\(\)\)\)\s+WITH CHECK \(doctor_id = \(SELECT auth\.uid\(\)\)\s+AND EXISTS \(SELECT 1 FROM public\.patients p WHERE p\.id = patient_id AND p\.doctor_id = \(SELECT auth\.uid\(\)\)\)\)/.test(M), 'migration: owner-only RLS with the patient ownership check');
  ok(/REVOKE ALL ON public\.ortho_cases FROM anon;/.test(M) && /SELECT public\._sub_guard_table\('public\.ortho_cases'\);/.test(M), 'migration: no anon grant + the subscription gate');
  ok(/CREATE UNIQUE INDEX IF NOT EXISTS uq_ortho_cases_open ON public\.ortho_cases \(patient_id\)\s+WHERE status IN \('assessment', 'active', 'retention'\);/.test(M), 'migration: one open file per patient');
  ok(/ALTER PUBLICATION supabase_realtime ADD TABLE public\.ortho_cases;/.test(M) && /REFERENCES public\.patients\(id\) ON DELETE CASCADE/.test(M) && /REFERENCES auth\.users\(id\)\s+ON DELETE CASCADE/.test(M), 'migration: realtime + cascades with the patient and the account');
  ok(/'migrations\/245_ortho_cases\.sql',/.test(F['scripts/db-bootstrap.py']), 'the migration is registered for a fresh database');

  /* ── (٦) التوصيل ── */
  ok(/\(async function\(\)\{ if \(typeof orthLoad === 'function'\) await orthLoad\(\); \}\)\(\),/.test(PP), 'loadAll loads the file with the batch — before the first chart render');
  ok(/\{ t: 'ortho_cases', filter: _pf \}/.test(PP), 'live refresh watches ortho_cases for this patient');
  const iM = PP.indexOf('<script src="pp-modules.js?v='), iD = PP.indexOf('<script src="pp-dental.js?v='), iO = PP.indexOf('<script src="pp-ortho.js?v=');
  ok(iM > -1 && iD > iM && iO > iD, 'pp-ortho.js loads after pp-modules.js (ppGuarded) and pp-dental.js (orthoTreatmentNames)');
  ok(F['scripts/cache-bust.sh'].split('pp-ortho\\.js|').length === 3, 'pp-ortho.js is a cache-busted asset (both lists)');
  ok(/\['ortho_cases', 'doctor_id', 'ملفات التقويم'\]/.test(F['index.html']) && F['index.html'].indexOf("['ortho_cases'") > F['index.html'].indexOf("['patients', 'doctor_id'"), 'backup: ortho files are exported, after the patients they point at');
  ok(require('./audit-visible.js')(F, 'patient.ortho_case', 'patient.ortho_visit', 'patient.consent_sign') && (OR.match(/orthAudit\('patient\.ortho_case'/g) || []).length === 9, 'audit: create/edit · status · diagnosis · brackets · appliance parts · photos · plan · delete are logged under one visible action');
  const CM = F['scripts/check-mirrors.js'];
  ok(/'orthCaseOpen', 'orthCaseSave', 'orthStatusOpen', 'orthStatusSave', 'orthDxOpen', 'orthDxSave', 'orthCaseDelete',/.test(CM) && /'pp-ortho\.js', 'pp-followup\.js'/.test(CM), 'read-only mode: every writing handler is registered (hidden by the generated CSS line)');
  ['orthCaseOpen', '_orthCaseSave_inner', 'orthStatusOpen', '_orthStatusSave_inner', 'orthDxOpen', '_orthDxSave_inner', '_orthCaseDelete_inner'].forEach(fn => {
    const m = new RegExp('function ' + fn + '\\([^)]*\\) \\{\\n\\s+if \\(orthLocked\\(\\)\\) return;').test(OR);
    ok(m, fn + ': the lock (read-only · historical view · inactive account) is its first line');
  });
  ok(/function orthLocked\(\) \{\n\s+if \(window\.SyDentSub && window\.SyDentSub\.blockReadOnly && window\.SyDentSub\.blockReadOnly\(\)\) return true;[^\n]*\n\s+if \(window\.__historyMode\)/.test(OR), 'orthLocked: read-only subscription first, then the historical view');
  ok((OR.match(/\.eq\('doctor_id', currentUser\.id\)/g) || []).length === 11 && /row\.doctor_id = currentUser\.id; row\.patient_id = patientId;/.test(OR), 'every update/delete is scoped to the owner, and the insert carries owner and patient');
  ok((OR.match(/res\.error \|\| !res\.data \|\| !res\.data\.length/g) || []).length === 2, 'a delete that removed nothing (file or visit) is reported, not announced as done');
  ok(/var failed = true;[\s\S]{0,1500}_orthCases = r\.data; _orthMissing = false; failed = false;[\s\S]{0,1700}_orthFailed = failed;/.test(OR) && /if \(_orthFailed\) \{\n[^\n]*\n\s+body\.innerHTML = [^\n]*تعذّر تحميل ملف التقويم/.test(OR)
    && /if \(isNew && \(_orthFailed \|\| _orthMissing\)\) \{ showToast\(/.test(OR), 'a failed read is not «no file»: the tab says so and a new file is refused');
  eq([X.orthIsMissingTable({ code: 'PGRST205', message: "Could not find the table 'public.ortho_cases' in the schema cache" }), X.orthIsMissingTable({ code: '42P01', message: 'relation "public.ortho_cases" does not exist' }),
      X.orthIsMissingTable({ message: 'Failed to fetch' }), X.orthIsMissingTable({ code: '42501', message: 'new row violates row-level security policy' }), X.orthIsMissingTable(null)], [true, true, false, false, false], 'a missing table is told apart from a network failure and an RLS refusal');
  ok(/id="orthCephSlot"/.test(OR) && /data-sub="ceph" onclick="orthSub\('ceph'\)">سيفالومتريك</.test(PP) && /window\.SyCeph\.renderSlot\(document\.getElementById\('orthCephSlot'\), c\)/.test(OR),
     'the cephalometric tab hands its place to ceph.js (M251) with the open file');
  ok(/id="tabBtnOrtho" data-en="Orthodontics"/.test(PP) && /'ملف التقويم': 'Orthodontic file'/.test(F['i18n-en.js']) && /data-en="' \+ \(\+n === 1 \? 'month' : 'months'\) \+ '">/.test(OR), 'English: the ambiguous words carry explicit English');
  /* كلُّ نصٍّ عربي ثابت بالملف له ترجمة (الجمل المركّبة بقطعها) */
  const D = (() => { const c = { window: {} }; vm.createContext(c); vm.runInContext(F['i18n-en.js'], c); return c.window.SyI18nDict; })();
  const strs = new Set(); let m; const re = /'((?:[^'\\\n]|\\.)*[؀-ۿ](?:[^'\\\n]|\\.)*)'/g;
  const code = OR.replace(/\/\*[\s\S]*?\*\//g, '');
  while ((m = re.exec(code))) strs.add(m[1].replace(/\\n/g, '\n').replace(/\\'/g, "'"));
  const core = s => s.replace(/^[^؀-ۿ«(]+/, '').replace(/[^؀-ۿ.»)؟:…]+$/, '');
  /* قطعُ النص الظاهر من سلسلةٍ تبني HTML: قيمُ السمات المترجَمة (title · aria-label · placeholder) ثم النصُّ بين الوسوم — الوسمُ قد يبدأ أو ينتهي خارج السلسلة */
  const pieces = s => {
    const out = [];
    s.replace(/(?:title|aria-label|placeholder)="([^"]*)"/g, (m, v) => { out.push(v); return m; });
    s.replace(/[\w-]+="[^"]*"?/g, ' ').replace(/<[^>]*(>|$)/g, '\u0001').replace(/^[^<>\u0001]*>/, '\u0001').split('\u0001').forEach(x => out.push(x));
    return out.map(x => x.trim()).filter(x => /[\u0600-\u06FF]/.test(x));
  };
  /* سجلُّ النشاط يُخزَّن بالعربية كما كُتب (كلُّ أوصاف السجل كذلك) — خارج الترجمة */
  const AUDIT = ['تعديل بيانات ملف التقويم', 'تشخيص تقويمي:', 'بلا تصنيف', 'حالة ملف التقويم:', 'تعديل زيارة تقويم', 'زيارة تقويم', '— علوي', '— سفلي', 'حذف زيارة تقويم', 'حاصرات ملف التقويم', 'صور ملف التقويم:', 'حذف صورة من ملف التقويم', 'الخطة الجراحية لملف التقويم', 'خطة ملف التقويم'];
  const PAT = (() => { const c = { window: {} }; vm.createContext(c); vm.runInContext(F['i18n-en.js'], c); return c.window.SyI18nPatterns || []; })();
  const miss = [];
  strs.forEach(s => pieces(s).forEach(p => {
    if (/removable|replace\(|٠١٢٣٤٥٦٧٨٩/.test(p)) return;   // مصدرُ تعبيرٍ نمطي · جدولُ الأرقام العربية
    const k = p.replace(/\s+/g, ' ').trim(), c = core(k);
    if (AUDIT.indexOf(k) > -1) return;
    const variants = [k, c, c.replace(/[.:،]$/, ''), k.replace(/: $/, ':')];
    const data = /^(شهر|شهران|أشهر|شهراً|أسبوع|أسبوعان|أسابيع|أسبوعاً|من|بعد|الحالي)$/.test(c);   // carried by data-en
    if (k === 'تُحذف الزيارة المسجّلة بتاريخ' || k === 'نهائياً.') { if (PAT.some(x => x[0].test('تُحذف الزيارة المسجّلة بتاريخ 1/1/2026 نهائياً.'))) return; }   // one sentence around a date — a pattern
    if (!data && !variants.some(v => D[v] != null) && !(p.indexOf('\n') > -1 && p.split('\n').filter(x => x.trim()).every(x => D[x.trim()] != null))) miss.push(k);
  }));
  eq(miss, [], 'every Arabic text of pp-ortho.js has its English entry');

  /* ══ ج2 (M247): الزيارات ══ */
  const M2 = F['migrations/247_ortho_visits.sql'];
  const V = (o) => Object.assign({ id: 'v1', case_id: 'c1', visit_date: '2026-03-10', created_at: '2026-03-10T09:00:00Z', wire_u: null, wire_l: null, elastics: [], done: [], next_weeks: null }, o);
  const VS = [V({ id: 'a', wire_u: 'NiTi 0.012' }), V({ id: 'b', visit_date: '2026-04-10', created_at: '2026-04-10T09:00:00Z', wire_u: 'NiTi 0.014', wire_l: 'NiTi 0.012', next_weeks: 4, elastics: [{ kind: 'class2', side: 'right' }] }),
    V({ id: 'd', visit_date: '2026-05-10', created_at: '2026-05-10T09:00:00Z', wire_u: 'NiTi 0.014', wire_l: 'CuNiTi 0.014', next_weeks: 6 })];
  eq([X.orthCurrentWire(VS, 'U'), X.orthCurrentWire(VS, 'L'), X.orthCurrentWire([], 'U')], ['NiTi 0.014', 'CuNiTi 0.014', ''], 'current wire = the wire of the newest visit that recorded one, per arch');
  eq(X.orthCurrentWire([V({ id: 'x', visit_date: '2026-06-01', wire_u: null }), VS[2]], 'U'), 'NiTi 0.014', 'a visit that recorded no wire keeps the earlier wire current');
  eq([X.orthWireChanged(VS[0], VS, 'U'), X.orthWireChanged(VS[1], VS, 'U'), X.orthWireChanged(VS[2], VS, 'U'), X.orthWireChanged(VS[2], VS, 'L'), X.orthWireChanged(VS[0], VS, 'L')], [true, true, false, true, false],
    '«new wire»: the first wire and every change, never a repeat and never an empty arch');
  eq(X.orthVisitsSorted([VS[0], VS[2], VS[1]]).map(v => v.id), ['d', 'b', 'a'], 'visits newest first');
  eq(X.orthVisitsSorted([V({ id: 'p', created_at: '2026-03-10T09:00:00Z' }), V({ id: 'q', created_at: '2026-03-10T11:00:00Z' })]).map(v => v.id), ['q', 'p'], 'the same day: the later record first');
  const TR = X.orthWireTrack(VS, 'U'), TL = X.orthWireTrack(VS, 'L');
  eq(TR.filter(x => x.state !== 'none').map(x => x.wire + ':' + x.state + ':' + x.since), ['NiTi 0.012:used:2026-03-10', 'NiTi 0.014:current:2026-04-10'], 'wire track: used and current in the standard order, each with its first day');
  eq(TR.map(x => x.wire).slice(0, X.ORTH_WIRES.length), X.ORTH_WIRES, 'wire track: the whole standard sequence is shown in its order');
  eq(TL[TL.length - 1], { wire: 'CuNiTi 0.014', state: 'current', since: '2026-05-10', custom: true }, 'wire track: a wire outside the standard list is appended, marked custom');
  eq(X.orthCurrentElastics(VS), [], 'current elastics = those of the newest visit (an empty list there = stopped)');
  eq(X.orthCurrentElastics(VS.slice(0, 2)), [{ kind: 'class2', side: 'right' }], 'current elastics of the newest visit');
  eq([X.orthNextDue(VS), X.orthNextDue(VS.slice(0, 1)), X.orthAddDays('2026-12-25', 14), X.orthAddDays('2028-02-28', 2), X.orthAddDays('x', 1)], ['2026-06-21', '', '2027-01-08', '2028-03-01', ''], 'next visit due = the last visit + its weeks; day arithmetic crosses months, years and leap days');
  eq(X.orthVisitClean({ visit_date: '2026-05-10', wire_u: '  NiTi   0.014 ', wire_l: '', elastics: [{ kind: 'class2', side: 'right', hours: '22', size: ' 3/16 ' }, { kind: '', side: '' }], done: ['rebond', 'nope', 'wire_change'], next_weeks: '4', next_plan: ' x ', notes: '' }, '2026-12-09').row,
    { visit_date: '2026-05-10', provider_id: null, wire_u: 'NiTi 0.014', wire_l: null, elastics: [{ kind: 'class2', side: 'right', size: '3/16', hours: 22 }], elastics_set: true, done: ['wire_change', 'rebond'], hygiene: null, cooperation: null, next_weeks: 4, next_plan: 'x', notes: null },
    'the form is cleaned: trimmed wires · an empty elastics row dropped · unknown «done» keys dropped and the rest in the fixed order');
  eq([X.orthVisitClean({ visit_date: '' }, '2026-12-09').error, X.orthVisitClean({ visit_date: '2026-12-10', wire_u: 'x' }, '2026-12-09').error, X.orthVisitClean({ visit_date: '2026-05-10' }, '2026-12-09').error,
      X.orthVisitClean({ visit_date: '2026-05-10', wire_u: 'w'.repeat(41) }, '2026-12-09').error, X.orthVisitClean({ visit_date: '2026-05-10', wire_u: 'x', next_weeks: '53' }, '2026-12-09').error,
      X.orthVisitClean({ visit_date: '2026-05-10', wire_u: 'x', next_weeks: '0' }, '2026-12-09').error, X.orthVisitClean({ visit_date: '2026-05-10', elastics: [{ kind: 'class2', side: 'right', hours: '25' }] }, '2026-12-09').error,
      X.orthVisitClean({ visit_date: '2026-05-10', elastics: [{ kind: 'class2', side: 'up' }] }, '2026-12-09').error, X.orthVisitClean({ visit_date: '2026-05-10', wire_u: 'x', next_plan: 'p'.repeat(301) }, '2026-12-09').error,
      X.orthVisitClean({ visit_date: '2026-05-10', elastics: Array(7).fill({ kind: 'box', side: 'both' }) }, '2026-12-09').error],
    ['date_required', 'future', 'empty', 'wire_long', 'weeks', 'weeks', 'elastic', 'elastic', 'long', 'elastic_many'], 'refused: no date · a future date · an empty visit · a long wire name · weeks outside 1–52 · hours outside 1–24 · an unknown side · long text · a seventh elastics row');
  eq(X.orthVisitClean({ visit_date: '2026-12-09', notes: 'ملاحظة' }, '2026-12-09').row.notes, 'ملاحظة', 'today is accepted and a note alone is a visit');
  eq(X.orthCleanElastic({ kind: 'cross', side: 'left', from: 16, to: '46', size: '' }), { kind: 'cross', side: 'left', from: 16, to: 46 }, 'an elastic keeps its two teeth when given (ج3 draws them)');
  eq(X.orthCleanElastic({ kind: 'cross', side: 'left', from: 19, to: 51 }), { kind: 'cross', side: 'left' }, 'tooth numbers outside 11–48 are dropped');
  const kinds = /\(e ->> 'kind'\) NOT IN \(([^)]*)\)/.exec(M2), sides = /\(e ->> 'side'\) NOT IN \(([^)]*)\)/.exec(M2), dones = /p <@ ARRAY\[([^\]]*)\]::text\[\]/.exec(F['migrations/308_ortho_components.sql']);   /* M308 extends M247's list */
  const lst = m => m ? m[1].replace(/\s/g, '').replace(/'/g, '').split(',').sort() : null;
  eq(lst(kinds), Object.keys(X.ORTH_EL_KIND).sort(), 'elastic kinds ≡ the migration validator');
  eq(lst(sides), Object.keys(X.ORTH_EL_SIDE).sort(), 'elastic sides ≡ the migration validator');
  eq(lst(dones), X.ORTH_DONE_KEYS.slice().sort(), '«done» keys ≡ the migration validator');
  eq(Object.keys(X.ORTH_DONE).sort(), X.ORTH_DONE_KEYS.slice().sort(), 'every «done» key has its label');
  ok(/jsonb_array_length\(p\) > 6/.test(M2) && X.ORTH_EL_MAX === 6 && /char_length\(e ->> 'size'\) > 30/.test(M2) && X.ORTH_SIZE_MAX === 30 && /char_length\(wire_u\) BETWEEN 1 AND 40/.test(M2) && X.ORTH_WIRE_MAX === 40
    && /next_weeks BETWEEN 1 AND 52/.test(M2) && /char_length\(next_plan\) <= 300/.test(M2) && X.ORTH_PLAN_MAX === 300 && /char_length\(notes\) <= 2000/.test(M2) && X.ORTH_VNOTE_MAX === 2000, 'every limit of the form mirrors the migration');
  ok(X.ORTH_WIRES.every(w => w.length <= 40 && /^(NiTi|TMA|SS) 0\.\d{3}(x0\.\d{3})?$/.test(w)) && new Set(X.ORTH_WIRES).size === X.ORTH_WIRES.length && X.ORTH_WIRE_GROUPS.every(g => X.ORTH_WIRES.some(w => w.indexOf(g[0] + ' ') === 0)), 'the standard wires are unique, well-formed and every material group has wires');
  const SS = (o) => Object.assign({ id: 's1', type: 'تقويم ثابت', tooth_num: null, parent_id: null, status: 'completed', arch: 'U', date: '2026-03-10' }, o);
  eq(X.orthFollowups([SS(), SS({ id: 'k1', parent_id: 's1', type: '↳ تبديل السلك' }), SS({ id: 'k2', parent_id: 's1', status: 'planned' }), SS({ id: 'z', type: 'حشوة' }), SS({ id: 'k3', parent_id: 'z' })], null).map(s => s.id), ['k1'],
    'follow-ups shown with the visits: completed children of orthodontic sessions only');
  ok(/WITH CHECK \(doctor_id = \(SELECT auth\.uid\(\)\)\s+AND EXISTS \(SELECT 1 FROM public\.ortho_cases c WHERE c\.id = case_id AND c\.doctor_id = \(SELECT auth\.uid\(\)\) AND c\.patient_id = ortho_visits\.patient_id\)\s+AND \(provider_id IS NULL OR EXISTS \(SELECT 1 FROM public\.clinic_doctors d WHERE d\.id = provider_id AND d\.owner_id = \(SELECT auth\.uid\(\)\)\)\)\)/.test(M2),
    'migration: a visit belongs to the owner, to one of his files of the same patient, and names only his own doctors');
  ok(/REVOKE ALL ON public\.ortho_visits FROM anon;/.test(M2) && /SELECT public\._sub_guard_table\('public\.ortho_visits'\);/.test(M2) && /ALTER PUBLICATION supabase_realtime ADD TABLE public\.ortho_visits;/.test(M2)
    && /case_id\s+UUID NOT NULL REFERENCES public\.ortho_cases\(id\) ON DELETE CASCADE/.test(M2), 'migration: no anon · subscription gate · realtime · visits go with their file');
  ok(/REVOKE ALL ON FUNCTION public\._ortho_elastics_ok\(jsonb\) FROM PUBLIC, anon;/.test(M2) && /REVOKE ALL ON FUNCTION public\._ortho_done_ok\(text\[\]\) FROM PUBLIC, anon;/.test(M2) && !/SECURITY DEFINER/.test(M2.replace(/--[^\n]*/g, '')), 'migration: the validators are closed to anon and nothing is SECURITY DEFINER');
  ok(!/ledger_sessions|parent_id/.test(M2.replace(/--[^\n]*/g, '')), 'migration: a visit is not a session and references none');
  ok(/'migrations\/247_ortho_visits\.sql',/.test(F['scripts/db-bootstrap.py']) && F['scripts/db-bootstrap.py'].indexOf('247_ortho_visits') > F['scripts/db-bootstrap.py'].indexOf('245_ortho_cases'), 'M245 is registered after M244');
  ok(/\{ t: 'ortho_visits', filter: _pf \}/.test(PP) && /\['ortho_visits', 'doctor_id', 'زيارات التقويم'\]/.test(F['index.html']) && F['index.html'].indexOf("['ortho_visits'") > F['index.html'].indexOf("['ortho_cases'"), 'visits: live refresh + backup after their files');
  ok(/'orthVisitOpen', 'orthVisitSave', 'orthVisitDelete',/.test(CM), 'read-only mode: the three visit writers are registered');
  ['orthVisitOpen', '_orthVisitSave_inner', '_orthVisitDelete_inner'].forEach(fn => ok(new RegExp('function ' + fn + '\\([^)]*\\) \\{\\n\\s+if \\(orthLocked\\(\\)\\) return;').test(OR), fn + ': the lock is its first line'));
  ok(/out\.row\.doctor_id = currentUser\.id; out\.row\.patient_id = patientId; out\.row\.case_id = c\.id;/.test(OR) && /if \(!editing && !orthIsOpen\(c\)\) \{ showToast\(/.test(OR) && /if \(!v && !orthIsOpen\(c\)\) \{ showToast\(/.test(OR), 'a visit is written to the viewed file with its owner, and a closed file takes no new visit');
  ok(/if \(!editing && typeof patient !== 'undefined' && patient && \(!patient\.last_visit \|\| row\.visit_date > patient\.last_visit\)\)/.test(OR), 'the patient\'s last visit moves forward only, and only for a new visit');
  ok(/_orthVisitsMissing = !!\(rv && rv\.error && orthIsMissingTable\(rv\.error\)\); if \(!_orthVisitsMissing && !_orthMissing\) \{ failed = true;/.test(OR) && /if \(_orthVisitsMissing\) return '<div class="empty">[^\n]*سجل الزيارات يحتاج تحديث قاعدة البيانات/.test(OR),
    'visits table missing ⇒ the file still works and the tab says so; a failed visits read fails the whole load');
  ok(/_orthVisits = _orthVisits\.filter\(function \(v\) \{ return v\.case_id !== c\.id; \}\);/.test(OR) && /وزياراته المسجّلة نهائياً/.test(OR), 'deleting a file says its visits go with it and drops them locally');
  ok(/data-sub="visits" onclick="orthSub\('visits'\)">الزيارات</.test(PP) && /id="orthVisitModal"/.test(PP) && /name === 'visits'/.test(OR), 'the «الزيارات» tab and its window are wired');
  eq([1, 2, 3, 10, 11, 18, 100].map(n => X.orthCountWord(n, 'a', 'b', 'c', 'd')).join(''), 'abccddd', 'Arabic number agreement: 1 · 2 · 3–10 · 11+');
  ok(/^sy 'node "\$S\/prove-ortho\.js" --self-test \| tail -1'/m.test(F['scripts/validate.sh']), 'this prover runs in the gate with its mutants');
  /* ج3 (31/12/2026): طفراتُ المتصفح موزّعةٌ على أسطرٍ بالبوابة — كلُّ وسمِ طفرةٍ بسطرٍ واحد بالضبط، فلا طفرةَ تُنسى ولا تُشغَّل مرتين */
  (() => {
    const RUN = F['scripts/dom-smoke/ortho/run.py'], blk = RUN.slice(RUN.indexOf('\nMUTANTS = ['), RUN.indexOf('\n]\n', RUN.indexOf('\nMUTANTS = [')));
    const tags = [...new Set([...blk.matchAll(/^  \((?:'[^'\n]*'|"[^"\n]*"), '([a-z0-9-]+)', '/gm)].map(m => m[1]))].sort(), rows = (blk.match(/^  \(/gm) || []).length;
    const lines = [...F['scripts/validate.sh'].matchAll(/^sy 'python3 "\$S\/dom-smoke\/ortho\/run\.py" --self-test([^|']*)\| tail -1'/gm)].map(m => m[1].trim().split(/\s+/).filter(Boolean));
    const listed = [].concat(...lines);
    ok(rows > 200 && [...blk.matchAll(/^  \((?:'[^'\n]*'|"[^"\n]*"), '([a-z0-9-]+)', '/gm)].length === rows, 'gate: every browser mutant of the ortho suite carries a readable scenario tag');
    eq(listed.slice().sort(), tags, 'gate: every mutant tag of the ortho browser suite is on exactly one self-test line of validate.sh');
    ok(lines.length >= 2 && lines.every(l => l.length > 0), 'gate: no bare «--self-test» line is left to run every mutant a second time');
  })();
  /* أنماطُ التبويب بالمستوى الأعلى: قوسٌ ناقص قبلها يحبسها باستعلام هاتفٍ فتظهر بلا تنسيق على الحاسوب (وقع عند دمج #277) */
  (() => {
    const css = F['patient-profile.css'].replace(/\/\*[\s\S]*?\*\//g, '');
    const depthAt = i => { const h = css.slice(0, i); return h.split('{').length - h.split('}').length; };
    ok(css.split('{').length === css.split('}').length, 'patient-profile.css: braces are balanced');
    ok(css.indexOf('.orth-head{') > -1 && depthAt(css.indexOf('.orth-head{')) === 0 && depthAt(css.indexOf('.orth-subtabs{')) === 0, 'the ortho styles sit at the top level — not inside a phone media query');
  })();
  /* ══ ج3 (M248): الحاصراتُ لكل سن · نهايتا المطاط ══ */
  const M3 = F['migrations/248_ortho_brackets.sql'], CSS = F['patient-profile.css'];
  eq([11, 15, 16, 26, 36, 46, 17, 27, 37, 47, 18, 28, 38, 48].map(n => X.orthBrDefault(n)), ['bracket', 'bracket', 'band', 'band', 'band', 'band', 'none', 'none', 'none', 'none', 'none', 'none', 'none', 'none'], 'default: brackets up to the second premolar, a band on every first molar, nothing on second and third molars');
  eq(X.ORTH_ROW_U.concat(X.ORTH_ROW_L).map(n => X.orthBrDefault(n)).join(','), [X.ORTH_ROW_U, X.ORTH_ROW_L].map(r => r.map(n => { const q = n % 10; return q >= 7 ? 'none' : q === 6 ? 'band' : 'bracket'; }).join(',')).join(','), 'default: the same rule on all 32 teeth');
  eq([X.orthBrState({}, 16), X.orthBrState({ 16: 'bracket' }, 16), X.orthBrState({ 16: 'weird' }, 16), X.orthBrState(null, 18), X.orthBrState({ 18: 'bracket' }, 18), X.orthBrState({}, 17), X.orthBrState({ 17: 'band' }, 17)], ['band', 'bracket', 'band', 'none', 'bracket', 'none', 'band'], 'state: the stored value when known, else the default');
  eq(['bracket', 'band', 'off', 'none'].map(X.orthBrNext), ['band', 'off', 'none', 'bracket'], 'tap cycle: bracket → band → debonded → none → bracket');
  eq(X.orthBrClean({ 16: 'band', 26: 'bracket', 17: 'none', 27: 'band', 13: 'off', 11: 'bracket', 18: 'none', 28: 'bracket', 55: 'band', 99: 'off', 14: 'weird' }), { 26: 'bracket', 27: 'band', 13: 'off', 28: 'bracket' }, 'stored map: valid permanent teeth that differ from their default — nothing else');
  eq(X.orthBrClean(null), {}, 'no map ⇒ an empty object (the column is NOT NULL)');
  eq((() => { const n = X.orthBrCount({ 16: 'bracket', 17: 'band', 13: 'off', 44: 'off' }, ['U', 'L']); return [n.bracket, n.band, n.off, n.none, n.offTeeth]; })(), [19, 4, 2, 7, [13, 44]], 'count over both arches (32 teeth)');
  eq((() => { const n = X.orthBrCount({ 17: 'band', 44: 'off' }, ['U']); return [n.bracket, n.band, n.off, n.none, n.offTeeth]; })(), [10, 3, 0, 3, []], 'count: only the treated arch');
  eq((() => { const n = X.orthBrCount({}, ['U', 'L']); return [n.bracket, n.band, n.off, n.none]; })(), [20, 4, 0, 8], 'count: an untouched file — 20 brackets, 4 first-molar bands, 8 molars left out');

  /* ── ج0 (30/12/2026): الأسنانُ المفقودة — مقلوعٌ/غيرُ بازغ 'gone' · زرعةٌ/دمية 'site' ── */
  const SL = { 14: 'gone', 24: 'gone', 16: 'gone', 36: 'site', 45: 'site' };
  eq([X.orthSlot(SL, 14), X.orthSlot(SL, '36'), X.orthSlot(SL, 11), X.orthSlot(null, 14), X.orthSlot({ 14: 'weird' }, 14)], ['gone', 'site', '', '', ''], 'slot: gone · site · standing; an unknown value or no map is a standing tooth');
  eq([14, 24, 16, 17, 15, 26, 27, 36, 37, 45, 46, 47, 18].map(n => X.orthBrDefault(n, SL)), ['none', 'none', 'none', 'band', 'bracket', 'band', 'none', 'none', 'band', 'none', 'band', 'none', 'none'],
    'default with missing teeth: nothing on a gone tooth or a site, and the band moves to the second molar when the first cannot carry it');
  eq(X.ORTH_ROW_U.concat(X.ORTH_ROW_L).map(n => X.orthBrDefault(n, {})).join(','), X.ORTH_ROW_U.concat(X.ORTH_ROW_L).map(n => X.orthBrDefault(n)).join(','), 'default: an empty slot map changes nothing');
  eq(X.orthBrDefault(17, { 16: 'gone', 17: 'gone' }), 'none', 'default: a gone second molar carries nothing even when the first is gone');
  eq([X.orthBrState({ 14: 'bracket' }, 14, SL), X.orthBrState({ 36: 'bracket' }, 36, SL), X.orthBrState({}, 36, SL), X.orthBrState({ 17: 'none' }, 17, SL), X.orthBrState({ 14: 'bracket' }, 14)], ['none', 'bracket', 'none', 'none', 'bracket'],
    'state: a gone tooth carries nothing whatever is stored · a site takes what the doctor set · without slots as before');
  eq(X.orthBrClean({ 14: 'bracket', 17: 'band', 27: 'band', 36: 'bracket', 45: 'none', 37: 'none', 13: 'off' }, SL), { 27: 'band', 36: 'bracket', 37: 'none', 13: 'off' },
    'clean with missing teeth: nothing for a gone tooth, and only what differs from the slot-aware default');
  eq((() => { const n = X.orthBrCount({ 13: 'off' }, ['U', 'L'], SL); return [n.bracket, n.band, n.off, n.none, n.gone, n.offTeeth]; })(), [16, 4, 1, 8, 3, [13]], 'count: gone teeth are counted apart, never as «no bracket»');
  eq((() => { const n = X.orthBrCount({}, ['U', 'L']); return n.gone; })(), 0, 'count: no slots ⇒ no gone teeth');
  eq([X.orthWireSpan({}, 'U', SL), X.orthWireSpan({}, 'L', SL), X.orthWireSpan({}, 'U', { 16: 'gone', 17: 'gone', 26: 'gone' }), X.orthWireSpan({}, 'U', { 15: 'gone' })], [[1, 13], [2, 14], [3, 14], [2, 13]],
    'wire span with missing teeth: it ends at the tooth that carries the band, and a gap inside the span does not cut it');
  eq([X.orthElasticShift(16, SL), X.orthElasticShift(14, SL), X.orthElasticShift(13, SL), X.orthElasticShift(17, { 17: 'gone' }), X.orthElasticShift(36, SL)], [17, 15, 13, null, 36], 'elastic end on a gone tooth moves distally to the next present tooth (a site keeps it) — none left ⇒ null');
  eq([X.orthElasticEnds({ kind: 'class3', side: 'right' }, SL), X.orthElasticEnds({ kind: 'class2', side: 'both' }, SL), X.orthElasticEnds({ kind: 'box', side: 'right' }, { 43: 'gone' }), X.orthElasticEnds({ kind: 'triangle', side: 'right' }, { 43: 'gone' })],
    [[[43, 17]], [[13, 46], [23, 36]], [[13, 44], [14, 44]], [[13, 44]]], 'usual elastic paths never hook a gone tooth, and two paths that land on the same pair are drawn once');
  eq([X.orthElasticEnds({ kind: 'class2', side: 'right', from: 14, to: 47 }, SL), X.orthElasticEnds({ kind: 'class2', side: 'right', from: 15, to: 47 }, SL), X.orthElasticEnds({ kind: 'cross', side: 'right' }, { 16: 'gone', 17: 'gone' })], [[], [[15, 47]], []],
    'written teeth are drawn as written — a gone one among them is not drawn; a usual path with no tooth left is not drawn');
  eq(X.orthElasticPairs([{ kind: 'class3', side: 'right' }, { kind: 'cross', side: 'right' }], SL), [[43, 17], [17, 46]], 'pairs for the chart pass the slots on');
  /* مراجعة ج0: بلا ملفٍّ يحكم — السلكُ فوق موضعٍ فارغ داخليٍّ فقط */
  eq([18, 17, 14, 13, 27, 28].map(n => X.orthWireLegacy(n, { 18: 'gone', 14: 'gone', 28: 'gone', 27: 'site' })), [false, true, true, true, false, false], 'legacy wire: over an inner gap only — never past the last standing tooth (a gone third molar, an end implant)');
  eq([[14, {}], [14, { 14: 'site' }], [48, { 48: 'gone' }], [38, { 38: 'gone', 37: 'gone' }], [37, { 38: 'gone', 37: 'gone' }], [36, { 36: 'gone' }], [11, { 11: 'gone', 12: 'gone', 13: 'gone' }]].map(a => X.orthWireLegacy(a[0], a[1])),
    [true, true, false, false, false, true, true], 'legacy wire: a standing tooth as before · an inner implant takes it · a run of gone end teeth takes none · gone incisors between standing teeth take it');

  /* ── ج1 (31/12/2026 · M308): مكوّناتُ الجهاز المتحرك ── */
  const M308 = F['migrations/308_ortho_components.sql'];
  eq([X.orthPartKind({ appliance: 'removable' }), X.orthPartKind({ appliance: 'functional' }), X.orthPartKind({ appliance: 'fixed_metal' }), X.orthPartKind({ appliance: 'aligners' }), X.orthPartKind(null)], ['removable', 'functional', '', 'aligners', ''], 'parts: drawn for the appliances without a wire');
  eq([X.orthPartKind({ appliance: 'expander' }), X.orthPartKind({ appliance: 'lingual' }), X.orthPartKind({ appliance: 'other' }), X.orthPartKind({ appliance: 'toString' })], ['expander', '', '', ''], 'parts (ج2): the expander too; lingual and «other» keep the bracket map');
  eq(X.orthPartDefault('removable', ['U', 'L'], {}), { kind: 'removable', teeth: { 16: 'adams', 26: 'adams', 46: 'adams', 36: 'adams' }, extras: ['bow_u', 'bow_l'] }, 'default: an Adams clasp on every first molar and a labial bow on each treated arch');
  eq([X.orthPartDefault('removable', ['U'], {}), X.orthPartDefault('removable', ['L'], {})], [{ kind: 'removable', teeth: { 16: 'adams', 26: 'adams' }, extras: ['bow_u'] }, { kind: 'removable', teeth: { 46: 'adams', 36: 'adams' }, extras: ['bow_l'] }], 'default: the treated arch only');
  eq([X.orthPartDefault('removable', ['U'], { 16: 'gone' }).teeth, X.orthPartDefault('removable', ['U'], { 16: 'gone', 17: 'gone' }).teeth, X.orthPartDefault('removable', ['U'], { 16: 'site' }).teeth], [{ 17: 'adams', 26: 'adams' }, { 26: 'adams' }, { 16: 'adams', 26: 'adams' }],
    'default: a gone first molar passes its clasp to the second, none left ⇒ no clasp; an implant crown keeps it');
  eq([X.orthPartDefault('', ['U', 'L'], {}), X.orthPartDefault('functional', ['U'], {})], [{ kind: '', teeth: {}, extras: [] }, { kind: 'functional', teeth: { 16: 'adams', 26: 'adams' }, extras: ['bow_u', 'blocks'] }], 'default: no type ⇒ nothing · functional = clasps on the first molars, the upper bow and the bite blocks');
  eq([X.orthPartDefault('functional', ['U', 'L'], {}), X.orthPartDefault('functional', ['L'], {})], [{ kind: 'functional', teeth: { 16: 'adams', 26: 'adams', 46: 'adams', 36: 'adams' }, extras: ['bow_u', 'blocks'] }, { kind: 'functional', teeth: { 46: 'adams', 36: 'adams' }, extras: ['blocks'] }], 'default functional: both arches clasped, one upper bow (none on a lower-only file)');
  eq([X.orthPartDefault('expander', ['U'], {}), X.orthPartDefault('expander', ['U', 'L'], {}).extras, X.orthPartDefault('expander', ['U'], { 16: 'gone', 26: 'site' }).teeth, X.orthPartDefault('expander', ['U'], { 16: 'gone', 17: 'site' }).teeth],
    [{ kind: 'expander', teeth: { 16: 'band', 26: 'band' }, extras: ['screw_u'] }, ['screw_u', 'screw_l'], { 17: 'band', 27: 'band' }, { 26: 'band' }], 'default expander: a band on each first molar and the screw; a molar that cannot carry a band (gone · implant) passes it to the second, or to none');
  eq([X.orthPartDefault('aligners', ['U', 'L'], {}), X.orthPartDefault('nope', ['U'], {})], [{ kind: 'aligners', teeth: {}, extras: [] }, { kind: 'nope', teeth: {}, extras: [] }], 'default aligners: no attachment until the doctor places one');
  eq([X.orthPartTools('removable'), X.orthPartTools('functional'), X.orthPartTools('expander'), X.orthPartTools('aligners'), X.orthPartTools('fixed_metal')], [['adams', 'ball', 'cclasp', 'spring'], ['adams', 'ball', 'cclasp', 'spring'], ['band'], ['att'], []], 'tools: each appliance has its own tooth parts');
  eq([X.orthPartExtras('removable', ['U']), X.orthPartExtras('functional', ['L']), X.orthPartExtras('expander', ['U', 'L']), X.orthPartExtras('expander', ['L']), X.orthPartExtras('aligners', ['U', 'L']), X.orthPartExtras('x', ['U'])],
    [['bow_u', 'screw_u', 'bite_ant', 'bite_post'], ['bow_l', 'screw_l', 'bite_ant', 'bite_post', 'blocks'], ['screw_u', 'screw_l'], ['screw_l'], [], []], 'extras: each appliance has its own, for the treated arch only');
  eq([X.orthPartClean({ teeth: { 16: 'band', 26: 'adams', 14: 'att' }, extras: ['screw_u', 'bow_u', 'blocks'] }, 'expander', ['U'], {}), X.orthPartClean({ teeth: { 16: 'band', 13: 'att', 23: 'adams' }, extras: ['screw_u'] }, 'aligners', ['U'], {}),
    X.orthPartClean({ teeth: { 16: 'band', 26: 'adams' }, extras: ['blocks', 'bow_u'] }, 'functional', ['U'], {}), X.orthPartClean({ teeth: { 16: 'band', 26: 'adams' }, extras: ['blocks', 'bow_u'] }, 'removable', ['U'], {})],
    [{ kind: 'expander', teeth: { 16: 'band' }, extras: ['screw_u'] }, { kind: 'aligners', teeth: { 13: 'att' }, extras: [] }, { kind: 'functional', teeth: { 26: 'adams' }, extras: ['bow_u', 'blocks'] }, { kind: 'removable', teeth: { 26: 'adams' }, extras: ['bow_u'] }],
    'clean (ج2): a part or an extra that does not belong to the appliance type is dropped');
  eq((() => { const d = { kind: 'expander', teeth: {}, extras: [] }; X.orthPartToggle(d, 16, 'adams'); X.orthPartToggle(d, 14, 'band'); X.orthPartToggleX(d, 'bow_u'); X.orthPartToggleX(d, 'screw_u'); return [d.teeth, d.extras]; })(), [{ 14: 'band' }, ['screw_u']], 'tap (ج2): only the parts and extras of the draft\'s appliance type');
  eq([X.orthDoneKeysFor({ appliance: 'expander' }, []).filter(k => X.ORTH_DONE_WIRED.concat(X.ORTH_DONE_PLATE).indexOf(k) > -1), X.orthDoneKeysFor({ appliance: 'aligners' }, []).filter(k => X.ORTH_DONE_EXPANDER.indexOf(k) > -1), X.orthDoneKeysFor({ appliance: 'lingual' }, []).filter(k => X.ORTH_DONE_WIRED.indexOf(k) > -1).length],
    [['band', 'debond', 'screw'], [], X.ORTH_DONE_WIRED.length], '«done» chips (ج2): the expander shows banding, screw activation and removal; aligners none of them; lingual all the wire keys');
  eq(X.orthPartClean({ kind: 'zzz', teeth: { 16: 'adams', 55: 'adams', 11: 'weird', 14: 'ball', 36: 'spring', 24: 'cclasp', 99: 'adams' }, extras: ['bite_ant', 'bow_l', 'nope', 'bow_u', 'bow_u', 'screw_l'] }, 'removable', ['U'], { 14: 'gone' }),
    { kind: 'removable', teeth: { 16: 'adams', 24: 'cclasp' }, extras: ['bow_u', 'bite_ant'] }, 'clean: permanent teeth of the treated arch that are present, known parts only; extras known, once, in a fixed order, of the treated arch');
  eq([X.orthPartClean(null, 'removable', ['U', 'L'], {}), X.orthPartClean({ teeth: [], extras: 'x' }, 'removable', ['U'], {})], [{ kind: 'removable', teeth: {}, extras: [] }, { kind: 'removable', teeth: {}, extras: [] }], 'clean: garbage becomes an empty appliance');
  eq([X.orthPartSame({ teeth: { 16: 'adams' }, extras: ['bow_u'] }, { teeth: { 16: 'adams' }, extras: ['bow_u'] }), X.orthPartSame({ teeth: { 16: 'adams' }, extras: [] }, { teeth: { 16: 'ball' }, extras: [] }), X.orthPartSame({ teeth: { 16: 'adams' }, extras: [] }, { teeth: { 16: 'adams', 26: 'adams' }, extras: [] }), X.orthPartSame({ teeth: {}, extras: ['bow_u'] }, { teeth: {}, extras: [] })],
    [true, false, false, false], 'same: teeth, their parts and the extras');
  eq((() => { const s = X.orthPartState({ appliance: 'removable', arches: 'upper', components: { kind: 'removable', teeth: { 14: 'ball', 36: 'adams' }, extras: ['screw_u'] } }, {}); return [s.custom, s.teeth, s.extras]; })(), [true, { 14: 'ball' }, ['screw_u']], 'state: what the doctor saved for this type, cleaned for the file as it is now');
  eq([{}, null, undefined, { kind: 'functional', teeth: { 14: 'ball' }, extras: [] }, 'x'].map(v => { const s = X.orthPartState({ appliance: 'removable', arches: 'upper', components: v }, {}); return [s.custom, Object.keys(s.teeth).join(','), s.extras.join(',')]; }),
    Array(5).fill([false, '16,26', 'bow_u']), 'state: an empty, missing or other-type record is the default appliance');
  eq((() => { const s = X.orthPartState({ appliance: 'removable', arches: 'upper', components: { kind: 'removable', teeth: {}, extras: [] } }, {}); return [s.custom, s.teeth, s.extras]; })(), [true, {}, []], 'state: an appliance the doctor emptied stays empty (not the default)');
  eq([X.orthPartPayload({ teeth: { 16: 'adams', 26: 'adams' }, extras: ['bow_u'] }, 'removable', ['U'], {}), X.orthPartPayload({ teeth: { 16: 'adams' }, extras: ['bow_u'] }, 'removable', ['U'], {})], [{}, { kind: 'removable', teeth: { 16: 'adams' }, extras: ['bow_u'] }],
    'payload: the default is written as {} (the file keeps following the default), anything else as the whole state with its kind');
  eq((() => { const d = { kind: 'removable', teeth: {}, extras: [] }; X.orthPartToggle(d, 16, 'adams'); const a = JSON.stringify(d.teeth); X.orthPartToggle(d, 16, 'ball'); const b = JSON.stringify(d.teeth); X.orthPartToggle(d, 16, 'ball'); const c = JSON.stringify(d.teeth); X.orthPartToggle(d, 16, 'nope'); X.orthPartToggle(d, 56, 'adams'); X.orthPartToggle(d, 19, 'adams'); X.orthPartToggle(d, 91, 'adams'); const e = JSON.stringify(d.teeth); X.orthPartToggle(d, 55, 'adams'); X.orthPartToggle(d, 85, 'ball'); return [a, b, c, e, JSON.stringify(d.teeth)]; })(),
    ['{"16":"adams"}', '{"16":"ball"}', '{}', '{}', '{"55":"adams","85":"ball"}'], 'tap: places the picked part, replaces another, removes the same; an unknown part or a number outside FDI changes nothing; a primary tooth (ج5) takes a part');
  eq((() => { const d = { kind: 'removable', teeth: {}, extras: ['bite_ant'] }; X.orthPartToggleX(d, 'bow_u'); const a = d.extras.join(','); X.orthPartToggleX(d, 'bite_ant'); const b = d.extras.join(','); X.orthPartToggleX(d, 'nope'); return [a, b, d.extras.join(',')]; })(), ['bow_u,bite_ant', 'bow_u', 'bow_u'], 'extras: toggled, kept in the fixed order, unknown ignored');
  eq(X.orthPartTeeth({ teeth: { 26: 'adams', 16: 'adams', 11: 'spring', 46: 'adams' } }), { adams: [16, 26, 46], ball: [], cclasp: [], spring: [11], band: [], att: [] }, 'teeth of each part in the order of the arch rows');
  eq([X.orthPartBiteArch(['U', 'L']), X.orthPartBiteArch(['L']), X.orthPartBiteArch(['U'])], ['U', 'L', 'U'], 'the bite plane sits on the upper appliance when the upper arch is treated');
  eq([X.orthHasPlate({ appliance: 'removable' }), X.orthHasPlate({ appliance: 'functional' }), X.orthHasPlate({ appliance: 'aligners' }), X.orthHasPlate({ appliance: 'fixed_metal' }), X.orthHasPlate(null)], [true, true, false, false, false], 'plate appliances: removable and functional');
  eq([X.orthDoneKeysFor({ appliance: 'fixed_metal' }, []).filter(k => X.ORTH_DONE_PLATE.indexOf(k) > -1), X.orthDoneKeysFor({ appliance: 'removable' }, []).filter(k => X.ORTH_DONE_WIRED.indexOf(k) > -1), X.orthDoneKeysFor({ appliance: 'removable' }, []).filter(k => X.ORTH_DONE_PLATE.indexOf(k) > -1),
    X.orthDoneKeysFor({ appliance: 'aligners' }, []).filter(k => X.ORTH_DONE_PLATE.concat(X.ORTH_DONE_WIRED).indexOf(k) > -1), X.orthDoneKeysFor({ appliance: 'removable' }, ['wire_change', 'screw']).filter(k => k === 'wire_change' || k === 'screw')],
    [[], [], ['screw', 'spring', 'trim', 'clasp_adjust'], [], ['wire_change', 'screw']], '«done» chips fit the file\'s appliance — and a ticked one always stays visible');
  eq(X.orthDoneKeysFor({ appliance: 'fixed_metal' }, []).length + X.ORTH_DONE_PLATE.length, X.ORTH_DONE_KEYS.length, '«done» chips: a fixed file hides the plate keys only');
  ok(X.ORTH_DONE_WIRED.concat(X.ORTH_DONE_PLATE).every(k => X.ORTH_DONE_KEYS.indexOf(k) > -1) && X.ORTH_DONE_WIRED.every(k => X.ORTH_DONE_PLATE.indexOf(k) < 0), '«done» families are real, disjoint keys');
  /* الفاحصُ بالهجرة ≡ مفرداتُ الواجهة */
  const m8t = /\(v #>> '\{\}'\) NOT IN \('adams'([^)]*)\)/.exec(M308), m8x = /\(v #>> '\{\}'\) NOT IN \('bow_u'([^)]*)\)/.exec(M308), m8k = /\(p ->> 'kind'\) NOT IN \(([^)]*)\)/.exec(M308);
  const l8 = (m, first) => m ? (first + m[1]).replace(/\s/g, '').replace(/'/g, '').split(',').filter(Boolean) : [];
  ok(X.ORTH_PART_ORDER.every(k => l8(m8t, 'adams').indexOf(k) > -1) && X.ORTH_PART_X_ORDER.every(k => l8(m8x, 'bow_u').indexOf(k) > -1) && l8(m8k, '').indexOf('removable') > -1, 'M308: every part, extra and kind the client writes is accepted by the validator');
  eq([Object.keys(X.ORTH_PART).sort(), Object.keys(X.ORTH_PART_X).sort()], [X.ORTH_PART_ORDER.slice().sort(), X.ORTH_PART_X_ORDER.slice().sort()], 'every part and extra has its label');
  ok(/ADD COLUMN IF NOT EXISTS components JSONB NOT NULL DEFAULT '\{\}'::jsonb;/.test(M308) && /ADD CONSTRAINT ortho_cases_components_ok CHECK \(public\._ortho_components_ok\(components\)\);/.test(M308)
    && /REVOKE ALL ON FUNCTION public\._ortho_components_ok\(jsonb\) FROM PUBLIC, anon;/.test(M308) && /GRANT EXECUTE ON FUNCTION public\._ortho_components_ok\(jsonb\) TO authenticated, service_role;/.test(M308) && !/SECURITY DEFINER/.test(M308.replace(/--[^\n]*/g, '')) && !/\bDROP\b/.test(M308.replace(/--[^\n]*/g, '')),
    'M308: a defaulted column behind a CHECK, the validator callable by the clinic only, no definer and no drop');
  ok(/IF p = '\{\}'::jsonb THEN RETURN true; END IF;/.test(M308) && /IF k NOT IN \('kind', 'teeth', 'extras'\) THEN RETURN false; END IF;/.test(M308) && /IF k !~ '\^\[1-4\]\[1-8\]\$' THEN RETURN false; END IF;/.test(M308) && /count\(DISTINCT e\)/.test(M308) && /cardinality\(p\) <= 18/.test(M308),
    'M308: {} is the default, only the three keys, permanent teeth, no repeated extra; the «done» ceiling fits its 18 keys');
  ok(F['scripts/db-bootstrap.py'].indexOf("'migrations/308_ortho_components.sql',") > F['scripts/db-bootstrap.py'].indexOf("'migrations/307_"), 'M308 is registered after M307');
  /* ── ج5 (2/1/2027 · M312): مكوّناتُ الجهاز على سنٍّ لبني ── */
  (() => {
    const M = F['migrations/312_ortho_components_primary.sql'], body = M.replace(/^--.*$/gm, '');
    const fn = t => { const i = t.indexOf('CREATE OR REPLACE FUNCTION public._ortho_components_ok(p JSONB)'), j = t.indexOf('END; $$;', i); return i > -1 && j > -1 ? t.slice(i, j + 8) : ''; };
    const f8 = fn(M308), f12 = fn(M);
    ok(f8 && f12 && f12 !== f8 && f12.replace("    IF k !~ '^([1-4][1-8]|[5-8][1-5])$' THEN RETURN false; END IF;   -- M312: permanent 11–48 or primary 51–85", () => "    IF k !~ '^[1-4][1-8]$' THEN RETURN false; END IF;") === f8,
      'M312: the validator is the function of M308 with the tooth-key line alone changed');
    const re = new RegExp(/IF k !~ '([^']+)' THEN RETURN false;/.exec(f12)[1]);
    eq(['11', '18', '48', '51', '55', '65', '75', '85', '56', '58', '91', '19', '10', '50', '5', '555', '1a', ''].map(k => re.test(k)), [true, true, true, true, true, true, true, true, false, false, false, false, false, false, false, false, false, false], 'M312: a permanent tooth (11–48) or a primary one (51–85), nothing else');
    eq(['11', '48', '55', '85', '56', '91', '19', '5', '555'].map(k => X.orthPartToothOk(k)), ['11', '48', '55', '85', '56', '91', '19', '5', '555'].map(k => re.test(k)), 'M312: the client accepts exactly the keys the validator accepts');
    ok(!/CREATE TABLE|CREATE POLICY|ADD COLUMN|ADD CONSTRAINT|GRANT |REVOKE |SECURITY DEFINER|^\s*DROP /m.test(body) && (body.match(/CREATE OR REPLACE FUNCTION/g) || []).length === 1 && /^BEGIN;$/m.test(M) && /^COMMIT;$/m.test(M) && !/ledger_|payment|realloc|buildFifo/.test(body),
      'M312: one function replaced in one transaction — no table, column, constraint, grant, definer or drop, no financial name');
    ok(/^    'migrations\/312_ortho_components_primary\.sql',/m.test(F['scripts/db-bootstrap.py']) && F['scripts/db-bootstrap.py'].indexOf("'migrations/312_ortho_components_primary.sql',") > F['scripts/db-bootstrap.py'].indexOf("'migrations/311_ortho_appliance_note_lower.sql',"), 'M312 is registered after M311');
    ok(/IF k !~ '\^\[1-4\]\[1-8\]\$' THEN RETURN false; END IF;/.test(F['migrations/248_ortho_brackets.sql']) && /function orthToothOk\(n\) \{ return \/\^\[1-4\]\[1-8\]\$\/\.test\(String\(n\)\); \}/.test(OR), 'brackets stay on permanent teeth: their validator and orthToothOk are untouched');
    /* القارئ */
    eq([11, 18, 21, 28, 31, 38, 41, 48, 51, 55, 61, 65, 71, 75, 81, 85].map(n => X.orthToothArch(n)), ['U', 'U', 'U', 'U', 'L', 'L', 'L', 'L', 'U', 'U', 'U', 'U', 'L', 'L', 'L', 'L'], 'arch of a tooth: quadrants 1–2 and 5–6 upper, 3–4 and 7–8 lower');
    eq([55, 51, 65, 75, 85, 16, 48].map(n => X.orthPerm(n)), [15, 11, 25, 35, 45, 16, 48], 'a primary tooth sits at the place of its permanent counterpart');
    eq([X.orthAppX(55), X.orthAppX(65), X.orthAppX(85), X.orthAppY(55), X.orthAppY(85)], [X.orthAppX(15), X.orthAppX(25), X.orthAppX(45), X.orthAppY(15), X.orthAppY(45)], 'tab drawing: a primary tooth is drawn where its permanent counterpart would be');
    const mix = { rows: { U: [18, 17, 16, 55, 54, 53, 12, 11, 21, 22, 63, 64, 65, 26, 27, 28], L: [48, 47, 46, 85, 84, 83, 42, 41, 31, 32, 73, 74, 75, 36, 37, 38] } };
    const pri = { rows: { U: [55, 54, 53, 52, 51, 61, 62, 63, 64, 65], L: [85, 84, 83, 82, 81, 71, 72, 73, 74, 75] } };
    eq([X.orthRowOf(null, 'U'), X.orthRowOf({}, 'L'), X.orthRowOf({ 16: 'gone' }, 'U'), X.orthRowOf(mix, 'U'), X.orthRowOf(pri, 'L'), X.orthRowOf({ rows: { U: [] } }, 'U')], [X.ORTH_ROW_U, X.ORTH_ROW_L, X.ORTH_ROW_U, mix.rows.U, pri.rows.L, X.ORTH_ROW_U], 'row of an arch: the permanent row unless the chart shows another');
    eq([X.orthPartStands(null, 16), X.orthPartStands(null, 55), X.orthPartStands(mix, 55), X.orthPartStands(mix, 15), X.orthPartStands(mix, 16), X.orthPartStands(Object.assign({ 55: 'gone' }, mix), 55), X.orthPartStands(Object.assign({ 55: 'site' }, mix), 55), X.orthPartStands(pri, 16), X.orthPartStands(pri, 85), X.orthPartStands(mix, 56), X.orthPartStands({ 16: 'gone' }, 16)],
      [true, false, true, false, true, false, true, false, true, false, false], 'a tooth carries a part when the chart shows it and it is not gone — a primary tooth only in a mixed or primary dentition');
    /* التنظيف والحالة */
    const raw = { kind: 'removable', teeth: { 16: 'adams', 55: 'adams', 15: 'ball', 85: 'cclasp', 53: 'spring', 56: 'adams', 75: 'band' }, extras: ['bow_u'] };
    eq([X.orthPartClean(raw, 'removable', ['U', 'L'], null).teeth, X.orthPartClean(raw, 'removable', ['U', 'L'], mix).teeth, X.orthPartClean(raw, 'removable', ['U'], mix).teeth, X.orthPartClean(raw, 'removable', ['U', 'L'], pri).teeth, X.orthPartClean(raw, 'removable', ['U', 'L'], Object.assign({ 55: 'gone' }, mix)).teeth],
      [{ 15: 'ball', 16: 'adams' }, { 16: 'adams', 53: 'spring', 55: 'adams', 85: 'cclasp' }, { 16: 'adams', 53: 'spring', 55: 'adams' }, { 53: 'spring', 55: 'adams', 85: 'cclasp' }, { 16: 'adams', 53: 'spring', 85: 'cclasp' }],
      'clean: a part stays on a tooth the chart shows — a primary tooth in a mixed/primary dentition, never in a permanent one; the hidden counterpart, a gone tooth and a part of another kind are dropped');
    const S5 = (o) => Object.assign({ id: 'c1', status: 'active', arches: 'both', appliance: 'removable', appliance_l: null, brackets: {}, components: {}, components_l: {} }, o);
    eq([X.orthPartDefault('removable', ['U', 'L'], null).teeth, X.orthPartDefault('removable', ['U', 'L'], mix).teeth, X.orthPartDefault('removable', ['U', 'L'], pri).teeth, X.orthPartDefault('removable', ['U', 'L'], Object.assign({ 16: 'gone', 17: 'gone' }, mix)).teeth,
      X.orthPartDefault('expander', ['U'], pri).teeth, X.orthPartDefault('expander', ['U'], Object.assign({ 55: 'site' }, pri)).teeth, X.orthPartDefault('removable', ['U'], { 16: 'gone', 17: 'gone' }).teeth, X.orthPartDefault('aligners', ['U', 'L'], pri).teeth],
      [{ 16: 'adams', 26: 'adams', 36: 'adams', 46: 'adams' }, { 16: 'adams', 26: 'adams', 36: 'adams', 46: 'adams' }, { 55: 'adams', 65: 'adams', 75: 'adams', 85: 'adams' }, { 26: 'adams', 36: 'adams', 46: 'adams', 55: 'adams' }, { 55: 'band', 65: 'band' }, { 65: 'band' }, { 26: 'adams' }, {}],
      'default: the first molar, else the second, else — where the chart shows it — the second primary molar; a permanent dentition never gets a primary tooth');
    eq([X.orthPartState(S5({ components: { kind: 'removable', teeth: { 55: 'adams', 26: 'adams' }, extras: [] } }), mix).teeth, X.orthPartState(S5({ components: { kind: 'removable', teeth: { 55: 'adams', 26: 'adams' }, extras: [] } }), null).teeth, X.orthPartState(S5({}), pri).custom,
      X.orthPartPayload({ kind: 'removable', teeth: { 55: 'adams', 65: 'adams', 85: 'adams', 75: 'adams' }, extras: ['bow_u', 'bow_l'] }, 'removable', ['U', 'L'], pri), X.orthPartPayload({ kind: 'removable', teeth: { 55: 'ball' }, extras: [] }, 'removable', ['U', 'L'], mix)],
      [{ 26: 'adams', 55: 'adams' }, { 26: 'adams' }, false, {}, { kind: 'removable', teeth: { 55: 'ball' }, extras: [] }], 'state and payload: a stored primary part shows while the chart shows its tooth; the primary default is written as {}; a primary part is written under its own number');
    eq([X.orthPartTeeth({ teeth: { 26: 'adams', 55: 'adams', 16: 'adams', 85: 'ball', 75: 'ball', 53: 'spring', 56: 'adams' } }).adams, X.orthPartTeeth({ teeth: { 85: 'ball', 75: 'ball', 31: 'ball' } }).ball, X.orthPartTeeth({ teeth: {} }).adams, X.orthPartTeeth(null).ball], [[16, 55, 26], [85, 31, 75], [], []],
      'legend: teeth in arch order with a primary tooth at its counterpart\'s place');
    /* الرسم */
    const svgM = X.orthPartSvg({ kind: 'removable', teeth: { 55: 'adams', 26: 'ball', 85: 'cclasp' }, extras: [] }, ['U', 'L'], mix);
    ok((svgM.match(/data-tooth-part="55"/g) || []).length === 1 && /data-part="adams" data-tooth-part="55"/.test(svgM) && /data-part="cclasp" data-tooth-part="85"/.test(svgM) && /data-part="ball" data-tooth-part="26"/.test(svgM), 'tab drawing: a part on a primary tooth is drawn, once, with its number');
    const plateX = h => { const m = /class="orth-p-plate" data-arch="U" x="([\d.]+)" y="[\d.]+" width="([\d.]+)"/.exec(h); return m ? [+m[1], +m[2]] : null; };
    eq([plateX(X.orthPartSvg({ kind: 'removable', teeth: {}, extras: [] }, ['U'], null)), plateX(X.orthPartSvg({ kind: 'removable', teeth: {}, extras: [] }, ['U'], mix)), plateX(X.orthPartSvg({ kind: 'removable', teeth: {}, extras: [] }, ['U'], pri))],
      [[X.orthAppX(16) - 19, X.orthAppX(26) - X.orthAppX(16) + 38], [X.orthAppX(16) - 19, X.orthAppX(26) - X.orthAppX(16) + 38], [X.orthAppX(55) - 19, X.orthAppX(65) - X.orthAppX(55) + 38]], 'tab drawing: the plate runs first molar to first molar, and only as far as the shown teeth in a primary dentition');
    const frame = /class="orth-p-frame" data-arch="U" x1="([\d.]+)" y1="[\d.]+" x2="([\d.]+)"/.exec(X.orthPartSvg({ kind: 'expander', teeth: { 55: 'band', 65: 'band' }, extras: ['screw_u'] }, ['U'], pri));
    eq(frame ? [+frame[1], +frame[2]] : null, [X.orthAppX(55), X.orthAppX(65)], 'tab drawing: the expander frame joins bands on primary molars');
    ok(/    row = orthRowOf\(slots, arch\);/.test(OR) && /var prim = n >= 51;/.test(OR) && /\(prim \? ' prim' : ''\)/.test(OR) && /\(prim \? '<rect class="orth-t-body" x="' \+ \(x - 14\) \+ '" y="' \+ \(y - 22\) \+ '" width="28" height="44" rx="9"\/>'/.test(OR),
      'tab drawing: an arch shows the teeth the chart shows, a primary tooth smaller (ج6: an arch with brackets too)');
    /* مراجعة ج5: المسودةُ تُرسم كما ستُحفظ */
    const dr = { kind: 'removable', teeth: { 55: 'adams', 16: 'adams', 15: 'ball', 46: 'adams' }, extras: ['bow_u'], col: 'components' }, gg = { kind: 'removable', arches: ['U', 'L'] };
    eq([X.orthPartDraftView(dr, gg, null).teeth, X.orthPartDraftView(dr, gg, mix).teeth, X.orthPartDraftView(dr, gg, Object.assign({ 16: 'gone' }, mix)).teeth, X.orthPartDraftView(dr, { kind: 'removable', arches: ['L'] }, mix).teeth, X.orthPartDraftView(dr, gg, mix).extras, dr.teeth[15]],
      [{ 15: 'ball', 16: 'adams', 46: 'adams' }, { 16: 'adams', 46: 'adams', 55: 'adams' }, { 46: 'adams', 55: 'adams' }, { 46: 'adams' }, ['bow_u'], 'ball'],
      'edit draft view: what is drawn during an edit is what the save would write — a tooth the chart stopped showing or that went missing carries nothing; the draft itself is not changed');
    eq(JSON.stringify(X.orthPartDraftView(dr, gg, mix).teeth), JSON.stringify(X.orthPartClean(dr, 'removable', ['U', 'L'], mix).teeth), 'edit draft view: exactly the cleaner the payload uses');
    ok(/h \+= orthPartSvg\(\(pEdit && _orthPartDraft\.col === g\.col\) \? orthPartDraftView\(_orthPartDraft, g, slots\) : orthPartState\(g\.view, slots\), g\.arches, slots\);/.test(OR)
      && /h \+= orthPartLegendHtml\(\(pEdit && _orthPartDraft\.col === g\.col\) \? orthPartDraftView\(_orthPartDraft, g, slots\) : orthPartState\(g\.view, slots\)\);/.test(OR), 'edit draft view: the tab drawing and its legend both use it');
    /* المخطط الرئيسي: تسنينٌ مختلط (53–55 · 63–65 · 73–75 · 83–85 لبنية) و75 مقلوع */
    const Y5 = load(F);
    vm.runInContext("var teethMap = {}, dentitionMode = 'mixed'; function activeUpper() { return [28,27,26,65,64,63,22,21,11,12,53,54,55,16,17,18]; } function activeLower() { return [38,37,36,75,74,73,32,31,41,42,83,84,85,46,47,48]; } function isExtractionDone(n) { return +n === 75; }"
      + " _orthCases = [{ id: 'c1', status: 'active', started_on: '2026-03-10', created_at: '2026-03-10T09:00:00Z', arches: 'both', appliance: 'removable', appliance_l: null, est_months: 12, brackets: {}, components: { kind: 'removable', teeth: { 55: 'adams', 26: 'adams', 75: 'ball', 85: 'ball', 15: 'spring' }, extras: ['bow_u'] }, components_l: {} }];", Y5);
    eq([Y5.orthChartRows(), Y5.orthSlots()], [mix.rows, { rows: mix.rows, 75: 'gone' }], 'slots with a mixed dentition: the rows in the order of the permanent row, and a shown primary tooth checked like a permanent one');
    eq([55, 15, 26, 85, 75, 54, 53].map(n => Y5.orthChartPart(n).part).concat([Y5.orthChartPart(53).bow, Y5.orthChartPart(55).plate, Y5.orthChartPart(54).bow]), ['adams', '', 'adams', 'ball', '', '', '', true, true, false],
      'main chart: the part of a primary tooth is drawn on its cell; the hidden permanent counterpart and a gone primary tooth carry nothing; bow and plate as before');
    vm.runInContext("_orthCases[0].appliance = 'expander'; _orthCases[0].components = { kind: 'expander', teeth: { 55: 'band', 26: 'band' }, extras: ['screw_u'] };", Y5);
    eq([Y5.orthChartPart(55).part, Y5.orthChartPart(55).frame, Y5.orthChartPart(16).frame, Y5.orthChartPart(54).frame, Y5.orthChartPart(26).frame, Y5.orthChartPart(27).frame, Y5.orthChartPart(11).screw], ['band', true, false, true, true, false, true],
      'main chart: an expander band on a primary molar, and the frame reaches it but not beyond');
    vm.runInContext("dentitionMode = 'permanent';", Y5);
    eq([Y5.orthChartRows(), Y5.orthSlots(), Y5.orthChartPart(55).part, Y5.orthChartPart(26).part], [null, {}, '', 'band'], 'permanent dentition: no rows (slots exactly as before) and a stored primary part is not drawn');
    vm.runInContext("dentitionMode = 'primary'; activeUpper = function () { return [65,64,63,62,61,51,52,53,54,55]; }; activeLower = function () { return [75,74,73,72,71,81,82,83,84,85]; };", Y5);
    eq([Y5.orthChartRows(), Y5.orthPartState(Y5._orthCases[0], Y5.orthSlots()).teeth], [pri.rows, { 55: 'band' }], 'primary dentition: ten teeth an arch in the order of the permanent row; a part on a permanent tooth the chart does not show is not kept');
    ok(/var rows = orthChartRows\(\), all = ORTH_ROW_U\.concat\(ORTH_ROW_L\);\n  if \(rows\) \{ out\.rows = rows; rows\.U\.concat\(rows\.L\)\.forEach\(function \(n\) \{ if \(all\.indexOf\(n\) < 0\) all\.push\(n\); \}\); \}/.test(OR)
      && /if \(typeof dentitionMode === 'undefined' \|\| dentitionMode === 'permanent' \|\| typeof activeUpper !== 'function' \|\| typeof activeLower !== 'function'\) return null;/.test(OR), 'slots: the rows come from the main chart; a permanent dentition adds nothing (as before), and shown primary teeth are checked like permanent ones');
  })();
  /* ── ج6 (2/1/2027 · M315): حاصراتٌ على الأسنان اللبنية — «بلا حاصرة» تلقائياً ── */
  (() => {
    const M = F['migrations/315_ortho_brackets_primary.sql'], M248 = F['migrations/248_ortho_brackets.sql'], body = M.replace(/^--.*$/gm, '');
    const fn = t => { const i = t.indexOf('CREATE OR REPLACE FUNCTION public._ortho_brackets_ok(p JSONB)'), j = t.indexOf('END; $$;', i); return i > -1 && j > -1 ? t.slice(i, j + 8) : ''; };
    const f48 = fn(M248), f15 = fn(M);
    ok(f48 && f15 && f15 !== f48 && f15.replace("    IF k !~ '^([1-4][1-8]|[5-8][1-5])$' THEN RETURN false; END IF;   -- M315: permanent 11–48 or primary 51–85", () => "    IF k !~ '^[1-4][1-8]$' THEN RETURN false; END IF;") === f48,
      'M315: the validator is the function of M248 with the tooth-key line alone changed');
    const re = new RegExp(/IF k !~ '([^']+)' THEN RETURN false;/.exec(f15)[1]);
    eq(['11', '48', '51', '55', '85', '56', '91', '19', '5', '555', ''].map(k => re.test(k)), ['11', '48', '51', '55', '85', '56', '91', '19', '5', '555', ''].map(k => X.orthPartToothOk(k)), 'M315: the validator and the client accept exactly the same tooth keys');
    ok(X.ORTH_BR_ORDER.every(k => new RegExp("'" + k + "'").test(/\(v #>> '\{\}'\) NOT IN \(([^)]*)\)/.exec(f15)[1])), 'M315: every bracket state the client writes is accepted');
    ok(!/CREATE TABLE|CREATE POLICY|ADD COLUMN|ADD CONSTRAINT|GRANT |REVOKE |SECURITY DEFINER|^\s*DROP /m.test(body) && (body.match(/CREATE OR REPLACE FUNCTION/g) || []).length === 1 && /^BEGIN;$/m.test(M) && /^COMMIT;$/m.test(M) && !/ledger_|payment|realloc|buildFifo/.test(body),
      'M315: one function replaced in one transaction — no table, column, constraint, grant, definer or drop, no financial name');
    ok(/^    'migrations\/315_ortho_brackets_primary\.sql',/m.test(F['scripts/db-bootstrap.py']) && F['scripts/db-bootstrap.py'].indexOf("'migrations/315_ortho_brackets_primary.sql',") > F['scripts/db-bootstrap.py'].indexOf("'migrations/312_ortho_components_primary.sql',"), 'M315 is registered after M312');
    const mix = { rows: { U: [18, 17, 16, 55, 54, 53, 12, 11, 21, 22, 63, 64, 65, 26, 27, 28], L: [48, 47, 46, 85, 84, 83, 42, 41, 31, 32, 73, 74, 75, 36, 37, 38] } };
    const pri = { rows: { U: [55, 54, 53, 52, 51, 61, 62, 63, 64, 65], L: [85, 84, 83, 82, 81, 71, 72, 73, 74, 75] } };
    /* الافتراض والحالة */
    eq([51, 53, 55, 65, 71, 75, 85].map(n => X.orthBrDefault(n, mix)).concat([11, 15, 16, 17, 18].map(n => X.orthBrDefault(n, mix))), ['none', 'none', 'none', 'none', 'none', 'none', 'none', 'bracket', 'bracket', 'band', 'none', 'none'],
      'default: a primary tooth carries no bracket (the owner\'s decision, 2/1/2027); permanent teeth as before');
    eq([X.orthBrState({}, 55, mix), X.orthBrState({ 55: 'bracket' }, 55, mix), X.orthBrState({ 53: 'off' }, 53, mix), X.orthBrState({ 55: 'band' }, 55, mix), X.orthBrState({ 15: 'bracket' }, 15, mix), X.orthBrState({}, 15, mix), X.orthBrState({ 55: 'bracket' }, 55, null),
      X.orthBrState({ 55: 'bracket' }, 55, Object.assign({ 55: 'gone' }, mix)), X.orthBrState({}, 16, mix), X.orthBrState({}, 11, mix), X.orthBrState({}, 16, pri), X.orthBrState({ 16: 'band' }, 16, null), X.orthBrState({}, 15, null)],
      ['none', 'bracket', 'off', 'band', 'none', 'none', 'none', 'none', 'band', 'bracket', 'none', 'band', 'bracket'],
      'state: a primary tooth takes the stored state while the chart shows it; a tooth the chart does not show (the unerupted successor, a primary tooth in a permanent dentition) or a gone one carries none; a permanent dentition as before');
    eq([X.orthBrClean({ 53: 'bracket', 55: 'none', 15: 'off', 16: 'none', 11: 'bracket', 85: 'band', 56: 'bracket', 75: 'off' }, Object.assign({ 75: 'gone' }, mix)), X.orthBrClean({ 53: 'bracket', 16: 'none', 15: 'off' }, null), X.orthBrClean({ 55: 'band', 16: 'band' }, pri)],
      [{ 16: 'none', 53: 'bracket', 85: 'band' }, { 15: 'off', 16: 'none' }, { 55: 'band' }],
      'clean: what is written is a shown tooth whose state differs from its default — a primary tooth under its own number; a hidden, gone or unknown tooth and a default state are not written');
    const cm = X.orthBrCount({}, ['U', 'L'], mix), cu = X.orthBrCount({ 53: 'off', 85: 'off' }, ['U'], mix), cp = X.orthBrCount({}, ['U', 'L'], pri), c0 = X.orthBrCount({}, ['U', 'L'], null);
    eq([[cm.bracket, cm.band, cm.off, cm.none, cm.gone], [cu.bracket, cu.band, cu.off, cu.none, cu.offTeeth], [cp.bracket, cp.band, cp.none], [c0.bracket, c0.band, c0.none], X.orthBrCount({ 53: 'off' }, ['U', 'L'], Object.assign({ 53: 'gone' }, mix)).gone],
      [[8, 4, 0, 20, 0], [4, 2, 1, 9, [53]], [0, 0, 20], [20, 4, 8], 1], 'count: the teeth the chart shows — a mixed dentition is the 2×4 appliance by default (4 brackets and 2 bands an arch), a primary dentition carries nothing, a permanent one as before');
    eq([X.orthWireSpan({}, 'U', null), X.orthWireSpan({}, 'U', mix), X.orthWireSpan({}, 'L', mix), X.orthWireSpan({}, 'U', pri), X.orthWireSpan({ 55: 'band', 65: 'band' }, 'U', pri), X.orthWireSpan({ 16: 'none', 26: 'none' }, 'U', mix), X.orthWireSpan({ 16: 'none', 26: 'none', 53: 'bracket' }, 'U', mix), X.orthWireSpan({ 16: 'none' }, 'U', Object.assign({ 26: 'gone', 27: 'gone' }, mix))],
      [[2, 13], [2, 13], [2, 13], null, [3, 12], [6, 9], [5, 9], [6, 9]], 'wire span: from the first to the last shown tooth that carries something, as places in the permanent row — a primary tooth at its counterpart\'s place');
    /* المخطط الرئيسي */
    const Y6 = load(F);
    vm.runInContext("var teethMap = {}, dentitionMode = 'mixed'; function activeUpper() { return [28,27,26,65,64,63,22,21,11,12,53,54,55,16,17,18]; } function activeLower() { return [38,37,36,75,74,73,32,31,41,42,83,84,85,46,47,48]; }"
      + " _orthCases = [{ id: 'c1', status: 'active', started_on: '2026-03-10', created_at: '2026-03-10T09:00:00Z', arches: 'both', appliance: 'fixed_metal', appliance_l: null, est_months: 12, brackets: {}, components: {}, components_l: {} }];", Y6);
    eq([16, 55, 54, 53, 12, 11, 17, 85, 41, 46].map(n => Y6.orthChartBracket(n)), ['band', 'none', 'none', 'none', 'bracket', 'bracket', 'none', 'none', 'bracket', 'band'], 'main chart, mixed dentition: the file governs a primary tooth too — no bracket by default, brackets on the permanent incisors and bands on the first molars');
    eq([16, 55, 53, 11, 26, 17, 27, 85, 73].map(n => Y6.orthChartWireOn(n)), [true, true, true, true, true, false, false, true, true], 'main chart: the wire runs band to band and passes a primary tooth that carries nothing');
    eq([Y6.orthChartBracket(111), Y6.orthChartBracket(19), Y6.orthChartBracket(56), Y6.orthChartWireOn(111)], [null, null, null, true], 'main chart: a number outside FDI (a supernumerary tooth\'s code) is not governed — drawn as before');
    vm.runInContext("_orthCases[0].brackets = { 53: 'bracket', 85: 'off', 55: 'band', 15: 'bracket' };", Y6);
    eq([Y6.orthChartBracket(53), Y6.orthChartBracket(85), Y6.orthChartBracket(55), Y6.orthChartBracket(54), /53/.test(Y6.orthBrAlertHtml(Y6._orthCases[0])), /85/.test(Y6.orthBrAlertHtml(Y6._orthCases[0]))], ['bracket', 'off', 'band', 'none', false, true], 'main chart: a stored state on a primary tooth is drawn, and a fallen bracket on one is named in the alert');
    vm.runInContext("_orthCases[0].brackets = {}; _orthCases[0].appliance_l = 'removable';", Y6);
    eq([Y6.orthChartBracket(85), Y6.orthChartBracket(53), Y6.orthChartWireOn(53)], [null, 'none', true], 'split file: a primary tooth of the arch without brackets is not governed (its parts draw it); the other arch as above');
    vm.runInContext("_orthCases[0].appliance_l = null; _orthCases[0].status = 'assessment'; _orthCases[0].started_on = null;", Y6);
    eq([Y6.orthChartBracket(55), Y6.orthChartWireOn(55), Y6.orthChartWireOn(16)], ['none', true, true], 'a file still in assessment: the bracket of a primary tooth follows the file as a permanent tooth\'s does (any open file), and the wire follows the legacy rule (an active file alone governs it)');
    vm.runInContext("_orthCases[0].status = 'active'; _orthCases[0].started_on = '2026-03-10'; dentitionMode = 'primary'; activeUpper = function () { return [65,64,63,62,61,51,52,53,54,55]; }; activeLower = function () { return [75,74,73,72,71,81,82,83,84,85]; };", Y6);
    eq([Y6.orthChartBracket(55), Y6.orthChartBracket(51), Y6.orthChartWireOn(55), Y6.orthChartWireOn(51)], ['none', 'none', false, false], 'primary dentition: nothing by default, so no wire');
    vm.runInContext("_orthCases[0].brackets = { 55: 'band', 65: 'band', 51: 'bracket' };", Y6);
    eq([Y6.orthChartBracket(55), Y6.orthChartBracket(51), Y6.orthChartBracket(52), Y6.orthChartWireOn(55), Y6.orthChartWireOn(52), Y6.orthChartWireOn(65)], ['band', 'bracket', 'none', true, true, true], 'primary dentition: what the dentist adds is drawn and the wire joins it');
    Y6.window.__historyMode = true; eq([Y6.orthChartBracket(55), Y6.orthChartWireOn(55)], [null, true], 'historical view: the file has no say on a primary tooth either'); Y6.window.__historyMode = false;
    /* التوصيل */
    ok(/    row = orthRowOf\(slots, arch\);   \/\* ج5 · ج6/.test(OR) && !/if \(!fixed\) row = orthRowOf/.test(OR), 'tab drawing: every arch shows the teeth the chart shows, with brackets or without');
    ok(/else if \(st === 'band'\) h \+= \(n >= 51 \? '<rect class="orth-b band' \+ lg \+ '" x="' \+ \(x - 14\) \+ '" y="' \+ \(y - 7\) \+ '" width="28" height="14" rx="4"\/>'/.test(OR), 'tab drawing: a band on a primary molar is as wide as the smaller tooth');
    ok(/function orthBrTap\(n\) \{\n\s+if \(!_orthBrDraft \|\| !orthPartToothOk\(n\)\) return;/.test(OR) && /if \(!orthPartStands\(slots, n\)\) return;   \/\* ج0: سنٌّ مفقود · ج6/.test(OR), 'bracket tap: a primary tooth is tappable; a gone tooth or one the chart does not show is not');
    ok(/if \(n >= 51 && orthPartToothOk\(n\)\) \{ showToast\('⚠️ المطاط يُمدّ بين الأسنان الدائمة'\); return; \}/.test(OR) && /'⚠️ المطاط يُمدّ بين الأسنان الدائمة': '⚠️ Elastics run between permanent teeth',/.test(F['i18n-en.js'])
      && /if \(orthToothOk\(e\.from\) && orthToothOk\(e\.to\)/.test(OR), 'elastics stay between permanent teeth: a tap on a primary tooth in a quick visit says so (translated) and places nothing');
    ok(/if \(orthIsOpen\(c\) && brA\.some\(function \(a\) \{ return orthRowOf\(slots, a\)\.some\(function \(t\) \{ return t >= 51; \}\); \}\)\) hints\.push\('الأسنان اللبنية بلا حاصرة تلقائياً — أضفها من «تعديل الحاصرات»\.'\);/.test(OR)
      && /'الأسنان اللبنية بلا حاصرة تلقائياً — أضفها من «تعديل الحاصرات»\.': 'Primary teeth carry no bracket by default — add one from “Edit brackets”\.',/.test(F['i18n-en.js']), 'tab: an open file whose bracket arch shows primary teeth explains the default (translated)');
  })();

  eq([X.orthHasBrackets({ appliance: 'fixed_metal' }), X.orthHasBrackets({ appliance: null }), X.orthHasBrackets({ appliance: 'removable' }), X.orthHasBrackets({ appliance: 'aligners' }), X.orthHasBrackets({ appliance: 'functional' }), X.orthHasBrackets({ appliance: 'expander' }), X.orthHasBrackets({ appliance: 'lingual' }), X.orthHasBrackets({ appliance: 'other' })], [true, true, false, false, false, false, true, true], 'removable · functional · aligners · expander carry no brackets; lingual and «other» do');
  eq(X.orthElasticEnds({ kind: 'class2', side: 'right' }), [[13, 46]], 'Class II right: upper canine → lower first molar');
  eq(X.orthElasticEnds({ kind: 'class2', side: 'both' }), [[13, 46], [23, 36]], 'both sides ⇒ two elastics');
  eq(X.orthElasticEnds({ kind: 'class3', side: 'left' }), [[33, 26]], 'Class III left: lower canine → upper first molar');
  eq(X.orthElasticEnds({ kind: 'class2', side: 'right', from: 14, to: 47 }), [[14, 47]], 'the two written teeth outrank the usual path');
  eq([X.orthElasticEnds({ kind: 'other', side: 'right' }), X.orthElasticEnds({ kind: 'class2', side: 'anterior' }), X.orthElasticEnds(null)], [[], [], []], 'no usual path ⇒ not drawn');
  eq(X.orthElasticEnds({ kind: 'box', side: 'anterior' }), [[12, 42], [22, 32]], 'anterior box');
  ok(X.orthCleanElastic({ kind: 'class2', side: 'right', from: 13 }) === undefined && X.orthCleanElastic({ kind: 'class2', side: 'right', from: 13, to: 13 }) === undefined, 'an elastic with one tooth only, or the same tooth twice, is rejected');
  /* المخطط الرئيسي */
  (() => {
    const Y = load(F); Y._orthCases = undefined;
    vm.runInContext("_orthCases = [{ id: 'c1', status: 'active', started_on: '2026-03-10', created_at: '2026-03-10T09:00:00Z', appliance: 'fixed_metal', brackets: { 26: 'bracket', 13: 'off' } }];", Y);
    eq([Y.orthChartBracket(16), Y.orthChartBracket(26), Y.orthChartBracket('13'), Y.orthChartBracket(11), Y.orthChartBracket(17), Y.orthChartBracket(18), Y.orthChartBracket(55)], ['band', 'bracket', 'off', 'bracket', 'none', 'none', 'none'], 'chart: the open file gives each tooth its state; a primary tooth the chart does not show (permanent dentition) carries none');
    Y.window.__historyMode = true; eq(Y.orthChartBracket(16), null, 'chart: the historical view ignores the file'); Y.window.__historyMode = false;
    vm.runInContext("_orthCases[0].appliance = 'aligners';", Y); eq(Y.orthChartBracket(16), null, 'chart: an appliance without brackets leaves the drawing alone');
    vm.runInContext("_orthCases = [{ id: 'c1', status: 'finished', started_on: '2026-03-10', ended_on: '2027-01-01', created_at: '2026-03-10T09:00:00Z', brackets: { 16: 'band' } }];", Y);
    eq(Y.orthChartBracket(16), null, 'chart: a closed file does not govern the brackets');
    vm.runInContext("_orthCases = [];", Y); eq(Y.orthChartBracket(16), null, 'chart: no file ⇒ null (a bracket on every tooth, as before)');
    /* مسودةُ التعديل */
    vm.runInContext("_orthCases = [{ id: 'c1', status: 'active', arches: 'upper', started_on: '2026-03-10', created_at: '2026-03-10T09:00:00Z', brackets: { 17: 'band' } }]; _orthLoaded = true;", Y);
    Y.orthBrTap(11); eq(vm.runInContext('_orthBrDraft', Y), null, 'a tap outside the edit mode does nothing');
    Y.showToast = () => {}; Y.orthBrEdit();
    eq(vm.runInContext('JSON.stringify(_orthBrDraft)', Y), '{"17":"band"}', 'edit starts from the stored map');
    Y.orthBrTap(11); Y.orthBrTap(16); Y.orthBrTap(18); Y.orthBrTap(46); Y.orthBrTap(55);
    eq(vm.runInContext('JSON.stringify(_orthBrDraft)', Y), '{"11":"band","16":"off","17":"band","18":"bracket"}', 'taps cycle the draft; a tooth of an untreated arch or a primary tooth is ignored');
    Y.orthBrTap(18); Y.orthBrTap(18); Y.orthBrTap(18);
    eq(vm.runInContext('JSON.stringify(_orthBrDraft)', Y), '{"11":"band","16":"off","17":"band"}', 'back at its default, a tooth leaves the map');
    Y.orthBrTap(16); Y.orthBrTap(16); Y.orthBrTap(16); Y.orthBrTap(17); Y.orthBrTap(17);
    eq(vm.runInContext('JSON.stringify(_orthBrDraft)', Y), '{"11":"band"}', 'a first molar back at its band and a second molar back at «none» leave the map too');
    Y.orthBrTap(17); Y.orthBrTap(17);
    eq(vm.runInContext('JSON.stringify(_orthCases[0].brackets)', Y), '{"17":"band"}', 'the draft never touches the stored file before saving');
    Y.orthBrCancel(); eq(vm.runInContext('_orthBrDraft', Y), null, 'cancel drops the draft');
    Y.window.__historyMode = true; Y.orthBrEdit(); eq(vm.runInContext('_orthBrDraft', Y), null, 'no edit mode in the historical view'); Y.window.__historyMode = false;
    vm.runInContext("_orthCases[0].status = 'finished'; _orthCases[0].ended_on = '2027-01-01';", Y); Y.orthBrEdit(); eq(vm.runInContext('_orthBrDraft', Y), null, 'no edit mode on a closed file');
  })();
  ok(/var __orthoBr = \(typeof orthChartBracket === 'function'\) \? orthChartBracket\(num\) : null;\n\s+if \(kind === 'gone' \|\| \(kind === 'site' && !__orthoBr\) \|\| __orthoLing\) __orthoBr = 'none';[^\n]*\n\s+if \(__orthoRet\) \{\n[^\n]*\n\s+\} else if \(!__orthoRem && \(!__orthoBr \|\| __orthoBr === 'bracket'\)\) \{/.test(PD), 'chart: without a file (null) the bracket draws exactly as before on a standing tooth');
  ok(/\} else if \(!__orthoRem && __orthoBr === 'band'\) \{/.test(PD) && /\} else if \(!__orthoRem && __orthoBr === 'off'\) \{/.test(PD), 'chart: band and debonded bracket have their own drawing; «none» draws the wire alone');
  ['orthBrEdit', '_orthBrSave_inner'].forEach(fn => ok(new RegExp('function ' + fn + '\\([^)]*\\) \\{\\n\\s+if \\(orthLocked\\(\\)\\) return;').test(OR), fn + ': the lock is its first line'));
  ok(/function orthBrTap\(n\) \{\n\s+if \(!_orthBrDraft \|\| !orthPartToothOk\(n\)\) return;/.test(OR), 'orthBrTap: nothing without a draft');
  ok(/update\(\{ brackets: map \}\)\.eq\('id', c\.id\)\.eq\('doctor_id', currentUser\.id\)/.test(OR) && /var map = orthBrClean\(_orthBrDraft, orthSlots\(\)\);/.test(OR), 'save: the cleaned map only, scoped to the owner');
  ok(OR.indexOf("    if ((typeof isImplant === 'function' && isImplant(n)) || (typeof chartPonticSet !== 'undefined' && chartPonticSet && chartPonticSet[n])) { out[n] = 'site'; return; }\n    if ((typeof isExtractionDone === 'function' && isExtractionDone(n)) || (typeof condDrawFlag === 'function' && condDrawFlag(teethMap[String(n)], 'unerupted'))) out[n] = 'gone';") > OR.indexOf('function orthSlots() {') && OR.indexOf('function orthSlots() {') > -1,
    'slots: read from the chart itself in the chart\'s own order — implant · pontic · finished extraction · unerupted');
  ok(/return orthBrState\(c\.brackets, num, orthSlots\(\)\);/.test(OR) && /span = orthWireSpan\(c\.brackets, arch, orthSlots\(\)\);/.test(OR) && /orthElasticPairs\(orthCurrentElastics\(orthVisitsOf\(c\.id, _orthVisits\)\), orthSlots\(\)\);/.test(OR), 'slots: the main chart\'s bracket, wire and elastics all read them');
  ok(/if \(!orthPartStands\(slots, n\)\) return;   \/\* ج0: سنٌّ مفقود · ج6/.test(OR) && /\(editing && on && fixed && !gone \? ' onclick="orthBrTap\(' \+ n \+ '\)"' : ''\)/.test(OR), 'slots: a gone tooth is neither tappable nor changed by a tap (and only on an arch that carries brackets)');
  ok(/function orthoCellOverlay\(num, isUpper, anat, kind\) \{/.test(PD) && /svg \+= orthoCellOverlay\(num, isUpper, anat, 'tooth'\);/.test(PD) && /ghost \+ orthoCellOverlay\(num, isUpper, anat, 'gone'\) \+ '<\/g><\/svg>'/.test(PD) && (PD.match(/\+ orthoCellOverlay\(num, isUpper, anat, 'site'\)/g) || []).length === 2,
    'chart: one ortho overlay for every cell kind — standing tooth, extraction site, implant and pontic');
  ok(/if \(!__orthoRem && !__orthoRet && kind !== 'gone'\) svg \+= '<circle class="ortho-anchor"/.test(PD), 'chart: an extraction site offers no elastic hook');
  ok(/if \(window\.__historyMode \|\| !orthPartToothOk\(num\)\) return true;\n  if \(!c \|\| c\.status !== 'active'\) return orthToothOk\(num\) \? orthWireLegacy\(num, orthSlots\(\)\) : true;/.test(OR), 'chart: with no file in charge the wire follows the legacy rule (history and primary teeth as before)');
  ok(/if \(wireRow\) wireRow\.style\.display = anyWire \? '' : 'none';\n  if \(wireTitle && wireTitle\.classList\.contains\('orth-form-title'\)\) wireTitle\.style\.display = anyWire \? '' : 'none';/.test(OR), 'visit window: the wire section title goes with its fields');
  /* ── ج4 (1/1/2027 · M310): جهازٌ مختلف لكل فك ── */
  (() => {
    const S = (o) => Object.assign({ id: 'c1', status: 'active', arches: 'both', appliance: 'fixed_metal', appliance_l: null, brackets: {}, components: {}, components_l: {} }, o);
    eq([X.orthSplit(S({})), X.orthSplit(S({ appliance_l: 'removable' })), X.orthSplit(S({ appliance_l: 'fixed_metal' })), X.orthSplit(S({ appliance_l: 'removable', arches: 'upper' })), X.orthSplit(S({ appliance_l: 'removable', arches: 'lower' })),
      X.orthSplit(S({ appliance: null, appliance_l: 'removable' })), X.orthSplit(S({ appliance_l: 'braces' })), X.orthSplit(S({ appliance_l: 'toString' })), X.orthSplit(S({ appliance_l: '' })), X.orthSplit(null), X.orthSplit(S({ appliance: 'expander', appliance_l: 'fixed_ceramic' }))],
      [false, true, false, false, false, false, false, false, false, false, true], 'split: two appliances only for both arches, with a file appliance and a known, different lower one');
    const one = S({ appliance: 'removable' }), two = S({ appliance: 'expander', appliance_l: 'removable', components: { kind: 'expander', teeth: { 14: 'band' }, extras: [] }, components_l: { kind: 'removable', teeth: { 46: 'ball' }, extras: ['bow_l'] } });
    ok(X.orthArchCase(one, 'U') === one && X.orthArchCase(one, 'L') === one && X.orthArchCases(one).length === 1 && X.orthArchCases(one)[0] === one && X.orthArchCases(null).length === 0, 'view: a file with one appliance is its own view (no copy, no other path)');
    const vu = X.orthArchCase(two, 'U'), vl = X.orthArchCase(two, 'L');
    eq([vu.appliance, vu.arches, vu.components, vu.appliance_l, vu.__col, vl.appliance, vl.arches, vl.components, vl.appliance_l, vl.__col, vl.id, vl.status],
      ['expander', 'upper', { kind: 'expander', teeth: { 14: 'band' }, extras: [] }, null, 'components', 'removable', 'lower', { kind: 'removable', teeth: { 46: 'ball' }, extras: ['bow_l'] }, null, 'components_l', 'c1', 'active'],
      'view: each arch reads its own appliance, its own arch and its own parts column; the rest of the file is the file');
    ok(two.appliance === 'expander' && two.arches === 'both' && two.appliance_l === 'removable' && X.orthArchCases(two).length === 2, 'view: the file itself is not changed by reading its views');
    eq([X.orthBrArches(S({})), X.orthBrArches(S({ arches: 'upper' })), X.orthBrArches(S({ appliance: 'removable' })), X.orthBrArches(S({ appliance_l: 'removable' })), X.orthBrArches(S({ appliance: 'expander', appliance_l: 'fixed_ceramic' })),
      X.orthBrArches(S({ appliance: 'fixed_ceramic', appliance_l: 'fixed_metal' })), X.orthBrArches(S({ appliance: 'expander', appliance_l: 'aligners' })), X.orthBrArches(S({ appliance: null })), X.orthBrArches(S({ appliance_l: 'removable', arches: 'lower' }))],
      [['U', 'L'], ['U'], [], ['U'], ['L'], ['U', 'L'], [], ['U', 'L'], ['L']], 'bracket arches: the treated arches whose own appliance carries brackets (a lower appliance on a one-arch file is not read)');
    eq([X.orthFileAppliance(S({ appliance_l: 'removable' }), 'U'), X.orthFileAppliance(S({ appliance_l: 'removable' }), 'L'), X.orthFileAppliance(S({ appliance: 'expander', appliance_l: 'lingual' }), 'U'), X.orthFileAppliance(S({ appliance: 'expander', appliance_l: 'lingual' }), 'L'),
      X.orthFileAppliance(S({ appliance_l: 'removable', status: 'assessment' }), 'L')], ['fixed', 'removable', 'removable', 'fixed', undefined], 'chart: each arch of a split file is drawn by its own appliance');
    eq([X.orthPartGroups(S({})).length, X.orthPartGroups(one).map(g => [g.col, g.kind, g.arches]), X.orthPartGroups(two).map(g => [g.col, g.kind, g.arches]), X.orthPartGroups(S({ appliance_l: 'aligners' })).map(g => [g.col, g.kind, g.arches]),
      X.orthPartGroups(S({ appliance: 'functional', appliance_l: 'fixed_metal' })).map(g => [g.col, g.kind, g.arches]), X.orthPartGroups(S({ appliance: 'removable', arches: 'lower', appliance_l: 'expander' })).map(g => [g.col, g.kind, g.arches])],
      [0, [['components', 'removable', ['U', 'L']]], [['components', 'expander', ['U']], ['components_l', 'removable', ['L']]], [['components_l', 'aligners', ['L']]], [['components', 'functional', ['U']]], [['components', 'removable', ['L']]]],
      'part groups: one for a wireless appliance on the whole file, one per arch when the two differ — each with its own column');
    eq([X.orthPartGroup(two, 'components_l').kind, X.orthPartGroup(two, 'components').kind, X.orthPartGroup(one, 'components_l'), X.orthPartGroup(S({}), 'components')], ['removable', 'expander', null, null], 'part group: found by its column, null when the file has none there');
    const gl = X.orthPartGroup(two, 'components_l'), gu = X.orthPartGroup(two, 'components');
    eq([X.orthPartState(gl.view, {}), X.orthPartState(gu.view, {})], [{ kind: 'removable', teeth: { 46: 'ball' }, extras: ['bow_l'], custom: true }, { kind: 'expander', teeth: { 14: 'band' }, extras: [], custom: true }], 'part state: each group reads its own column');
    const swapped = S({ appliance: 'expander', appliance_l: 'removable', components: { kind: 'removable', teeth: { 16: 'adams' }, extras: [] }, components_l: { kind: 'expander', teeth: { 46: 'band' }, extras: [] } });
    eq([X.orthPartState(X.orthPartGroup(swapped, 'components').view, {}), X.orthPartState(X.orthPartGroup(swapped, 'components_l').view, {})],
      [{ kind: 'expander', teeth: { 16: 'band', 26: 'band' }, extras: ['screw_u'], custom: false }, { kind: 'removable', teeth: { 46: 'adams', 36: 'adams' }, extras: ['bow_l'], custom: false }],
      'part state: a stored state of another type is ignored per arch, and each default covers its own arch only');
    eq(X.orthPartState(X.orthPartGroup(S({ appliance: 'expander', appliance_l: 'removable', components_l: { kind: 'removable', teeth: { 16: 'adams', 46: 'adams' }, extras: ['bow_u', 'bow_l', 'screw_u'] } }), 'components_l').view, {}),
      { kind: 'removable', teeth: { 46: 'adams' }, extras: ['bow_l'], custom: true }, 'part state: a tooth or an extra of the other arch is dropped from the lower appliance');
    const K = (c) => X.orthDoneKeysFor(c, []);
    ok(['wire_change', 'rebond', 'screw', 'trim', 'clasp_adjust'].every(k => K(S({ appliance_l: 'removable' })).indexOf(k) > -1), '«done» chips: braces above and a removable below show the keys of both');
    ok(['band', 'screw', 'debond', 'wire_change', 'ligature'].every(k => K(S({ appliance: 'expander', appliance_l: 'fixed_metal' })).indexOf(k) > -1) && K(S({ appliance: 'expander', appliance_l: 'fixed_metal' })).indexOf('trim') < 0, '«done» chips: an expander above and braces below show the expander keys and the wire keys, not the plate keys');
    ok(K(S({ appliance: 'expander', appliance_l: 'aligners' })).indexOf('wire_change') < 0 && K(S({ appliance: 'expander', appliance_l: 'aligners' })).indexOf('band') > -1, '«done» chips: no wire key when neither arch carries a wire');
    eq([K(S({})), K(S({ appliance: 'removable' })), K(S({ appliance: 'expander' })), K(null)], [K({ appliance: 'fixed_metal' }), K({ appliance: 'removable' }), K({ appliance: 'expander' }), X.ORTH_DONE_KEYS.filter(k => X.ORTH_DONE_PLATE.indexOf(k) < 0)], '«done» chips: a file with one appliance shows exactly what it showed');
    eq([X.orthApplianceParts(S({})), X.orthApplianceParts(two), X.orthApplianceParts(S({ appliance: null, appliance_l: 'removable' })), X.orthApplianceParts(null)], [[{ arch: '', key: 'fixed_metal', note: '' }], [{ arch: 'U', key: 'expander', note: '' }, { arch: 'L', key: 'removable', note: '' }], [], []], 'appliance name: one, or upper and lower when they differ');
    eq([['both', 'fixed_metal', 'removable'], ['both', 'fixed_metal', 'fixed_metal'], ['both', 'fixed_metal', ''], ['both', null, 'removable'], ['upper', 'fixed_metal', 'removable'], ['lower', 'fixed_metal', 'removable'], ['both', 'fixed_metal', 'braces'], ['both', 'fixed_metal', 'constructor'], ['both', 'expander', 'lingual']].map(a => X.orthApplianceLClean(a[0], a[1], a[2])),
      ['removable', null, null, null, null, null, null, null, 'lingual'], 'case form: the lower appliance is written only for both arches, with a file appliance, known and different — otherwise null');
    eq([X.orthBrCount({ 46: 'off', 16: 'off' }, X.orthBrArches(S({ appliance_l: 'removable' })), {}).offTeeth, X.orthBrCount({ 46: 'off', 16: 'off' }, X.orthBrArches(S({})), {}).offTeeth], [[16], [16, 46]], 'fallen brackets are counted on the arches that carry brackets only');
    /* القاعدة */
    const M = F['migrations/310_ortho_appliance_lower.sql'], M245 = F['migrations/245_ortho_cases.sql'];
    const v310 = /appliance_l IS NULL OR appliance_l IN\s*\(([^)]*)\)/.exec(M), v245 = /appliance IS NULL OR appliance IN\s*\(([^)]*)\)/.exec(M245), list = t => t.split(',').map(x => x.trim().replace(/'/g, '')).filter(Boolean);
    ok(v310 && v245, 'M310: the vocabulary CHECK is readable in both migrations');
    eq(list(v310[1]), list(v245[1]), 'M310: the lower appliance takes the vocabulary of the file appliance (M245), in its order');
    eq(list(v310[1]), Object.keys(X.ORTH_APPLIANCE), 'M310: and that vocabulary is the client list');
    ok(/ADD COLUMN IF NOT EXISTS appliance_l TEXT;/.test(M) && /ADD COLUMN IF NOT EXISTS components_l JSONB NOT NULL DEFAULT '\{\}'::jsonb;/.test(M) && /ADD CONSTRAINT ortho_cases_components_l_ok CHECK \(public\._ortho_components_ok\(components_l\)\);/.test(M),
      'M310: two additive columns; the lower parts use the validator of M308');
    ok(!/CREATE (OR REPLACE )?FUNCTION|CREATE TABLE|CREATE POLICY|GRANT |^\s*DROP /m.test(M.replace(/^--.*$/gm, '')) && !/arches|appliance\s*<>|appliance IS NOT NULL/.test(/ADD CONSTRAINT ortho_cases_appliance_l_check CHECK \(([\s\S]*?)\);/.exec(M)[1]),
      'M310: no function, table, policy, grant or drop — and no cross-column rule an older client could trip');
    ok(/^BEGIN;$/m.test(M) && /^COMMIT;$/m.test(M) && (M.match(/IF NOT EXISTS \(SELECT 1 FROM pg_constraint WHERE conname = /g) || []).length === 2, 'M310: one transaction, idempotent constraints');
    ok(/^    'migrations\/310_ortho_appliance_lower\.sql',/m.test(F['scripts/db-bootstrap.py']) && F['scripts/db-bootstrap.py'].indexOf("'migrations/310_ortho_appliance_lower.sql',") > F['scripts/db-bootstrap.py'].indexOf("'migrations/308_ortho_components.sql',"), 'M310 is registered after M308');
    ok(!/ledger_|payment|realloc|buildFifo/.test(M.replace(/^--.*$/gm, '')), 'M310 touches no financial name');
    /* التوصيل */
    ok(/var lower = orthApplianceLClean\(arches, appliance, lSel \? lSel\.value : ''\), noteL = orthNoteLClean\(lower, nlEl \? nlEl\.value : ''\);/.test(OR)
      && /var row = \{ est_months: months, arches: arches, appliance: appliance, appliance_l: lower, appliance_note: note \|\| null, appliance_note_l: noteL \};/.test(OR), 'case form: the save always writes the lower appliance and its details through their cleaners (so a one-appliance file clears both)');
    /* M311 (2/1/2027): تفاصيلُ جهاز الفك السفلي */
    eq([X.orthNoteLClean('removable', '  Hawley   0.7  '), X.orthNoteLClean(null, 'Hawley'), X.orthNoteLClean('removable', '   '), X.orthNoteLClean('removable', null), X.orthNoteLClean('', 'x')], ['Hawley 0.7', null, null, null, null],
      'lower details: trimmed and single-spaced; null without a different lower appliance or without text');
    const nt = S({ appliance: 'fixed_ceramic', appliance_l: 'removable', appliance_note: 'MBT 0.022', appliance_note_l: 'Hawley' });
    eq([X.orthApplianceParts(nt), X.orthApplianceParts(S({ appliance_note: 'MBT 0.022', appliance_note_l: 'Hawley' })), X.orthApplianceParts(S({ arches: 'upper', appliance_l: 'removable', appliance_note_l: 'Hawley' }))],
      [[{ arch: 'U', key: 'fixed_ceramic', note: 'MBT 0.022' }, { arch: 'L', key: 'removable', note: 'Hawley' }], [{ arch: '', key: 'fixed_metal', note: 'MBT 0.022' }], [{ arch: '', key: 'fixed_metal', note: '' }]],
      'details: each appliance of a split file carries its own; a one-appliance file ignores a leftover lower text');
    eq([X.orthArchCase(nt, 'U').appliance_note, X.orthArchCase(nt, 'L').appliance_note, X.orthArchCase(nt, 'L').appliance_note_l, X.orthArchCase(nt, 'U').appliance_note_l, nt.appliance_note_l], ['MBT 0.022', 'Hawley', null, null, 'Hawley'], 'view: each arch reads its own details; the file is not changed');
    ok(/Hawley/.test(X.orthSummaryHtml(nt)) && /MBT 0\.022/.test(X.orthSummaryHtml(nt)) && X.orthSummaryHtml(nt).indexOf('MBT 0.022') < X.orthSummaryHtml(nt).indexOf('سفلي') && X.orthSummaryHtml(nt).indexOf('Hawley') > X.orthSummaryHtml(nt).indexOf('سفلي')
      && !/Hawley/.test(X.orthSummaryHtml(S({ appliance_note: 'MBT 0.022', appliance_note_l: 'Hawley' }))), 'summary: the upper details sit with the upper appliance and the lower with the lower; a leftover lower text is not shown');
    ok(/\.orth-app-part,\.orth-app-note\{display:inline-block;max-width:100%;\}/.test(F['patient-profile.css']) && /return '<span class="orth-app-part">' \+ \(p\.arch \?/.test(OR) && /\(i < all\.length - 1 \? ' <span class="orth-sub" aria-hidden="true" data-i18n-skip>·<\/span>' : ''\) \+ '<\/span>'; \}\)\.join\(' '\)/.test(OR), 'summary: each appliance with its details is one piece, so a narrow screen breaks the line between the two appliances');
    ok(/<div class="form-group" id="orthCaseApplianceNoteLGroup" style="display:none;"><label>تفاصيل جهاز الفك السفلي \(اختياري\)<\/label><input type="text" id="orthCaseApplianceNoteL" maxlength="120"><\/div>/.test(PP)
      && /var ng = document\.getElementById\('orthCaseApplianceNoteLGroup'\);[^\n]*\n    if \(ng\) ng\.style\.display = l\.value \? '' : 'none';/.test(OR)
      && /if \(nl\) nl\.value = \(c && orthSplit\(c\) && c\.appliance_note_l\) \|\| '';/.test(OR), 'case form: the lower details field appears with a chosen lower appliance, is capped at 120 and opens with the stored text of a split file only');
    ok(/if \(noteL && noteL\.length > ORTH_NOTE_MAX\) \{ showToast\('⚠️ النص طويل — اختصره'\); return; \}/.test(OR) && /'تفاصيل جهاز الفك السفلي \(اختياري\)': 'Lower-arch appliance details \(optional\)',/.test(F['i18n-en.js']), 'case form: a long lower text is refused before the write; the label is translated');
    (() => {
      const M = F['migrations/311_ortho_appliance_note_lower.sql'], M245 = F['migrations/245_ortho_cases.sql'], body = M.replace(/^--.*$/gm, '');
      ok(/ADD COLUMN IF NOT EXISTS appliance_note_l TEXT;/.test(M) && /ADD CONSTRAINT ortho_cases_appliance_note_l_check CHECK \(appliance_note_l IS NULL OR char_length\(appliance_note_l\) <= 120\);/.test(M)
        && /appliance_note\s+TEXT CHECK \(appliance_note IS NULL OR char_length\(appliance_note\) <= 120\)/.test(M245) && X.ORTH_NOTE_MAX === 120, 'M311: one additive column with the limit of appliance_note (M245) and of the client');
      ok(!/CREATE (OR REPLACE )?FUNCTION|CREATE TABLE|CREATE POLICY|GRANT |^\s*DROP /m.test(body) && !/arches|appliance_l\b|appliance IS/.test(/ADD CONSTRAINT ortho_cases_appliance_note_l_check CHECK \(([\s\S]*?)\);/.exec(M)[1]), 'M311: no function, table, policy, grant or drop — and no cross-column rule an older client could trip');
      ok(/^BEGIN;$/m.test(M) && /^COMMIT;$/m.test(M) && (M.match(/IF NOT EXISTS \(SELECT 1 FROM pg_constraint WHERE conname = /g) || []).length === 1 && !/ledger_|payment|realloc|buildFifo/.test(body), 'M311: one transaction, idempotent constraint, no financial name');
      ok(/^    'migrations\/311_ortho_appliance_note_lower\.sql',/m.test(F['scripts/db-bootstrap.py']) && F['scripts/db-bootstrap.py'].indexOf("'migrations/311_ortho_appliance_note_lower.sql',") > F['scripts/db-bootstrap.py'].indexOf("'migrations/310_ortho_appliance_lower.sql',"), 'M311 is registered after M310');
    })();
    /* مراجعة ج4: السلكُ الحالي ومسارُ الأسلاك لفكٍّ يحمل سلكاً */
    const wv = [{ id: 'v1', case_id: 'c1', visit_date: '2026-05-01', created_at: '2026-05-01T09:00:00Z', wire_u: 'NiTi 0.014', wire_l: 'NiTi 0.012' }];
    eq([X.orthTrackArches(S({}), []), X.orthTrackArches(S({ appliance_l: 'removable' }), []), X.orthTrackArches(S({ appliance_l: 'removable' }), wv), X.orthTrackArches(S({ appliance: 'aligners' }), []), X.orthTrackArches(S({ appliance: 'aligners' }), wv),
      X.orthTrackArches(S({ appliance: 'aligners', arches: 'lower' }), [{ id: 'v1', visit_date: '2026-05-01', wire_u: 'NiTi 0.014' }]), X.orthTrackArches(S({ appliance: null }), [])],
      [['U', 'L'], ['U'], ['U', 'L'], [], ['U', 'L'], [], ['U', 'L']], 'wire track: an arch that carries a wire, or one with a wire recorded before (history stays); never the untreated arch');
    ok(/  orthBrArches\(c\)\.forEach\(function \(a\) \{[^\n]*\n    var w = orthCurrentWire\(vs, a\);\n    h \+= '<div class="orth-brief-cell"><div class="orth-brief-k">' \+ \(a === 'L' \? 'السلك السفلي الحالي' : 'السلك العلوي الحالي'\)/.test(OR), 'follow-up box: a «current wire» tile for an arch that carries a wire only');
    ok(/<div class="orth-hint">' \+ \(orthBrArches\(c\)\.length \? 'سجّل في كل زيارة السلك والمطاط وما تمّ — يظهر مسار الأسلاك تلقائياً\.' : 'سجّل في كل زيارة ما تمّ وموعد الزيارة القادمة\.'\) \+ '<\/div>/.test(OR) && /'سجّل في كل زيارة ما تمّ وموعد الزيارة القادمة\.': 'Record what was done and the next appointment at each visit\.',/.test(F['i18n-en.js']),
      'visits tab: the empty hint promises a wire track only to a file that carries a wire; both hints are translated');
    ok(/  var ta = orthTrackArches\(c, vs\);\n  if \(ta\.length\) h \+= '<div class="orth-box orth-tracks">/.test(OR), 'visits tab: the wire track box is drawn for the arches that have one, and left out when none does');
    ok(/  brA\.forEach\(function \(a\) \{\n    var w = _orthVisitsMissing \? '' : orthCurrentWire\(vs, a\);\n    if \(w && wired\)/.test(OR) && /    orthBrArches\(c\)\.forEach\(function \(a\) \{ var w = orthCurrentWire\(vs, a\); if \(w\) cur\.push\(row\(a === 'L' \? 'السلك السفلي الحالي'/.test(OR),
      'appliance tab and print: the current wire of an arch that carries a wire only');
    ok(/<div class="form-row" id="orthCaseApplianceLGroup" style="display:none;">\s*<div class="form-group"><label>جهاز الفك السفلي \(إن اختلف\)<\/label><select id="orthCaseApplianceL" onchange="orthCaseSync\(\)"><\/select><\/div>/.test(PP)
      && /<select id="orthCaseArches" onchange="orthCaseSync\(\)">/.test(PP) && /<select id="orthCaseAppliance" onchange="orthCaseSync\(\)">/.test(PP), 'case form: the lower-appliance field is hidden until both arches and an appliance are chosen');
    ok(/var show = !!\(ar && ar\.value === 'both' && ap && ap\.value\);\n    lg\.style\.display = show \? '' : 'none';\n    if \(!show \|\| l\.value === ap\.value\) l\.value = '';/.test(OR), 'case form: hiding the field, or choosing the same appliance, returns it to «same as the upper arch»');
    ok(/if \(_orthPartDraft \|\| !orthBrArches\(c\)\.length\) return;/.test(OR) && /if \(_orthBrDraft\) return;   \/\* ج4: تعديلُ حاصراتٍ قائم \*\//.test(OR), 'one edit mode at a time on a split file: brackets or parts');
    ok(/var g = orthPartLive\(\); if \(!g \|\| g\.arches\.indexOf\(orthToothArch\(n\)\) < 0\) return;/.test(OR) && /_orthPartDraft = \{ kind: st\.kind, teeth: JSON\.parse\(JSON\.stringify\(st\.teeth\)\), extras: st\.extras\.slice\(\), col: g\.col \}; _orthPartDraftId = c\.id;/.test(OR),
      'parts edit: the draft carries its column and a tap reaches the teeth of its arch only');
    ok(/\.orth-app-svg \.orth-b\.lg:not\(\.off\)\{/.test(F['patient-profile.css']) && /\.orth-app-svg \.orth-app-wire\.lg\{stroke-dasharray:7 5;\}/.test(F['patient-profile.css']) && !/\.orth-app-svg\.lingual \.orth-/.test(F['patient-profile.css']), 'lingual look is per arch (on its own brackets and wire), not on the whole drawing');
  })();
  /* ج1 (M308): الواجهة */
  ok(/async function _orthPartSave_inner\(\) \{\n  if \(orthLocked\(\)\) return;/.test(OR) && /function orthPartEdit\(col\) \{\n  if \(orthLocked\(\)\) return;/.test(OR)
    && /var patch = \{\}; patch\[g\.col === 'components_l' \? 'components_l' : 'components'\] = orthPartPayload\(_orthPartDraft, g\.kind, g\.arches, orthSlots\(\)\);[^\n]*\n  var res = await window\.sb\.from\('ortho_cases'\)\.update\(patch\)\.eq\('id', c\.id\)\.eq\('doctor_id', currentUser\.id\)\.select\('\*'\)\.single\(\);/.test(OR),
    'parts: edit and save stop in read-only mode; the save writes the payload alone, scoped to the owner');
  ok(/orthAudit\('patient\.ortho_case', res\.data, 'مكوّنات جهاز التقويم', \{ op: 'components',/.test(OR), 'parts: the save is logged');
  ok(/\(pEdit && pArches\.indexOf\(arch\) > -1 && !gone \? ' onclick="orthPartTap\(' \+ n \+ '\)"' : ''\)/.test(OR) && /if \(!_orthPartDraft \|\| !orthPartToothOk\(n\)\) return;/.test(OR) && /if \(!orthPartStands\(orthSlots\(\), n\)\) return;[^\n]*\n  orthPartToggle\(_orthPartDraft, n, _orthPartTool\);/.test(OR), 'parts: teeth are tappable in edit mode only, on the arch of the edited appliance, and never a gone tooth or one the chart does not show');
  ok(/if \(_orthPartDraft && \(!c \|\| c\.id !== _orthPartDraftId \|\| !orthPartGroup\(c, _orthPartDraft\.col\) \|\| orthPartGroup\(c, _orthPartDraft\.col\)\.kind !== _orthPartDraft\.kind\)\) \{ _orthPartDraft = null; _orthPartDraftId = null; \}/.test(OR) && /_orthBrDraft = null; _orthBrDraftId = null; _orthPartDraft = null; _orthPartDraftId = null; _orthQv = null; _orthCmp = null; orthRender\(\); \}/.test(OR),
    'parts: the draft belongs to its file and its appliance type, and leaving the file drops it');
  ok(/var has = orthBrArches\(c\)\.indexOf\(a\) > -1 \|\| \(v && v\[orthWireKey\(a\)\]\);/.test(OR) && /getElementById\('orthVisitDone'\)\.innerHTML = orthDoneKeysFor\(c, done\)\.map\(/.test(OR), 'visit window: no wire fields for an appliance without a wire (a recorded wire stays), and the «done» chips of the file\'s appliance');
  ok(/var __orthoPart = \(__orthoRem && typeof orthChartPart === 'function'\) \? orthChartPart\(num\) : null;\n    if \(__orthoPart\) \{ svg \+= orthoRemovableSvg\(num, anat, bxM, byM, __orthoC, __orthoPart, kind\); __orthoWire = false; \}/.test(PD) && /svg\+=orthoOccPlate\(num, isUpper, b, up\);/.test(PD),
    'chart: a removable appliance draws its parts instead of the straight wire, and its plate in the occlusal view');
  ok(/\[onclick\*="orthPartEdit\("\],\[onclick\*="orthPartSave\("\],/.test(F['patient-profile.css']), 'parts: the edit and save buttons are hidden in read-only mode');
  ok(/'orthBrEdit', 'orthBrSave',/.test(CM) && /'orthBrTap', 'orthBrCancel',/.test(CM) && /\[onclick\*="orthBrEdit\("\],\[onclick\*="orthBrSave\("\]/.test(CSS) && !/onclick\*="orthBrTap\("/.test(CSS), 'read-only mode: edit and save are hidden; the teeth stay visible');
  ok(/data-sub="appliance" onclick="orthSub\('appliance'\)">الجهاز<\/button>/.test(PP) && /name === 'appliance' \|\| name === 'photos' \|\| name === 'plan' \|\| name === 'surg'\) \? name : 'summary'/.test(OR), 'the «الجهاز» sub-tab exists and is routed');
  ok(/class="orth-el-from"/.test(OR) && /class="orth-el-to"/.test(OR) && /from: r\.querySelector\('\.orth-el-from'\)\.value \|\| null/.test(OR), 'visit window: an elastic can name its two teeth');
  /* الهجرة */
  ok(/ADD COLUMN IF NOT EXISTS brackets JSONB NOT NULL DEFAULT '\{\}'::jsonb;/.test(M3) && /ADD CONSTRAINT ortho_cases_brackets_ok CHECK \(public\._ortho_brackets_ok\(brackets\)\);/.test(M3), 'migration: the column and its CHECK');
  ok(/IF k !~ '\^\[1-4\]\[1-8\]\$' THEN RETURN false;/.test(M3) && /NOT IN \('bracket', 'band', 'off', 'none'\) THEN RETURN false;/.test(M3) && /jsonb_typeof\(p\) <> 'object' THEN RETURN false;/.test(M3), 'migration: the validator mirrors orthBrClean (permanent teeth · four states · an object)');
  eq(Object.keys(X.ORTH_BR).sort(), ['band', 'bracket', 'none', 'off'], 'the four states — same vocabulary as the migration');
  ok(/REVOKE ALL ON FUNCTION public\._ortho_brackets_ok\(jsonb\) FROM PUBLIC, anon;/.test(M3) && !/GRANT[^;]*\banon\b/.test(M3.replace(/--[^\n]*/g, '')), 'migration: the validator is not callable by anon');
  ok(/^BEGIN;$/m.test(M3) && /^COMMIT;$/m.test(M3) && /ROLLBACK:/.test(M3), 'migration: one transaction with a written rollback');
  ok(/'migrations\/248_ortho_brackets\.sql',/.test(F['scripts/db-bootstrap.py']) && F['scripts/db-bootstrap.py'].indexOf('248_ortho_brackets') > F['scripts/db-bootstrap.py'].indexOf('245_ortho_cases'), 'bootstrap: 247 after 245');
  /* ══ ج4 (M249): صورُ التقويم بالمراحل ══ */
  const M4 = F['migrations/249_ortho_photos.sql'];
  const PH = (id, stage, view, at, cid) => ({ id, ortho_case_id: cid || 'c1', ortho_stage: stage, ortho_view: view, created_at: at, storage_path: 'o/p/' + id });
  const PL = [PH('a', 'before', 'intra_front', '2026-03-01T10:00:00Z'), PH('b', 'before', 'intra_front', '2026-03-02T10:00:00Z'), PH('c', 'before', 'face_front', '2026-03-01T09:00:00Z'),
    PH('d', 'during', 'intra_front', '2026-09-01T10:00:00Z'), PH('e', 'end', 'intra_front', '2027-09-01T10:00:00Z'), PH('f', 'end', 'other', '2027-09-01T11:00:00Z'), PH('g', 'before', 'other', '2026-03-03T10:00:00Z'),
    PH('x', 'before', 'intra_front', '2026-03-01T10:00:00Z', 'c2'), PH('y', 'weird', 'intra_front', '2026-03-01T10:00:00Z'), { id: 'z', ortho_case_id: null, ortho_stage: null }];
  eq([X.orthPhStageFor({ status: 'assessment' }), X.orthPhStageFor({ status: 'active' }), X.orthPhStageFor({ status: 'retention' }), X.orthPhStageFor({ status: 'finished' }), X.orthPhStageFor({ status: 'stopped' })],
    ['before', 'during', 'retention', 'end', 'during'], 'suggested stage follows the file status');
  eq(X.orthPhotosOf('c1', PL).map(f => f.id), ['c', 'a', 'b', 'g', 'd', 'e', 'f'], 'photos of a file: its own, with a known stage, oldest first');
  eq((() => { const by = X.orthPhotosByStage(X.orthPhotosOf('c1', PL)); return X.ORTH_PH_STAGES.map(k => by[k].length); })(), [4, 1, 2, 0], 'grouped by stage, in stage order');
  eq(X.orthPhotoPairs(X.orthPhotosOf('c1', PL), 'before', 'end').map(p => [p.view, p.a.id, p.b.id]), [['intra_front', 'b', 'e']], 'pairs: the latest photo of each shared view; «other» is never paired');
  eq([X.orthPhotoPairs(X.orthPhotosOf('c1', PL), 'before', 'before'), X.orthPhotoPairs(X.orthPhotosOf('c1', PL), 'before', 'retention'), X.orthPhotoPairs(X.orthPhotosOf('c1', PL), 'before', 'nope')], [[], [], []], 'no pair for the same stage, an empty stage or an unknown one');
  eq(X.orthCmpDefault(X.orthPhotosOf('c1', PL)), ['before', 'end'], 'default comparison: the first and the last stage that have photos');
  eq(X.orthCmpDefault(X.orthPhotosOf('c1', PL.slice(0, 3))), null, 'one stage only ⇒ nothing to compare');
  eq([X.orthPhView({ ortho_view: 'face_smile' }), X.orthPhView({ ortho_view: 'weird' }), X.orthPhView({})], ['face_smile', 'other', 'other'], 'an unknown view reads as «other»');
  ok(M4.indexOf("ortho_stage IN ('" + X.ORTH_PH_STAGES.join("', '") + "')") > -1 && M4.indexOf("ortho_view IN ('" + X.ORTH_PH_VIEWS.join("', '") + "')") > -1, 'migration: the stage and view vocabularies are the client\'s, letter for letter');
  ok(/ADD COLUMN IF NOT EXISTS ortho_case_id UUID REFERENCES public\.ortho_cases\(id\) ON DELETE SET NULL,/.test(M4), 'migration: deleting the file keeps the photo (SET NULL)');
  ok(/ortho_case_id IS NULL OR \(ortho_stage IS NOT NULL AND ortho_view IS NOT NULL AND category = 'clinical_photo'\)/.test(M4), 'migration: a file photo always carries its stage and view and is a clinical photo');
  ok(/WHERE c\.id = NEW\.ortho_case_id AND c\.doctor_id = NEW\.owner_id AND c\.patient_id = NEW\.patient_id\) THEN\n\s+RAISE EXCEPTION 'ortho_case_not_owned'/.test(M4)
    && /BEFORE INSERT OR UPDATE OF ortho_case_id, owner_id, patient_id ON public\.patient_documents/.test(M4), 'migration: the file must be the same clinic\'s and the same patient\'s (trigger)');
  ok(/^BEGIN;$/m.test(M4) && /^COMMIT;$/m.test(M4) && /ROLLBACK:/.test(M4) && !/GRANT/.test(M4.replace(/--[^\n]*/g, '')), 'migration: one transaction, a written rollback, no grant');
  ok(/'migrations\/249_ortho_photos\.sql',/.test(F['scripts/db-bootstrap.py']) && F['scripts/db-bootstrap.py'].indexOf('249_ortho_photos') > F['scripts/db-bootstrap.py'].indexOf('245_ortho_cases'), 'bootstrap: 248 after 245');
  ['orthPhotoPick', '_orthPhotoPicked_inner', '_orthPhotoDelete_inner'].forEach(fn => ok(new RegExp('function ' + fn + '\\([^)]*\\) \\{\\n\\s+if \\(orthLocked\\(\\)\\) return;').test(OR), fn + ': the lock is its first line'));
  ok(/window\.SyDentFiles\.upload\(patientId, files\[i\], \{ category: 'clinical_photo', usage: usage \}\)/.test(OR) && !/storage\.from\(/.test(OR), 'upload goes through SyDentFiles (quota · compression · read-only) — never the bucket directly');
  ok(/update\(\{ ortho_case_id: c\.id, ortho_stage: stage, ortho_view: view \}\)\.eq\('id', r\.row\.id\)\.eq\('owner_id', r\.row\.owner_id\)/.test(OR), 'the tag is written on the uploaded row, scoped to its owner');
  ok(/if \(tag\.error \|\| !tag\.data\) \{\n\s+try \{ await window\.SyDentFiles\.remove\(r\.row\); \}/.test(OR), 'a failed tag rolls the upload back — no photo without its stage');
  ok(/var r = await window\.SyDentFiles\.remove\(f\);\n\s+if \(!r\.ok\) \{[^\n]*return; \}\n\s+_orthPhotos = _orthPhotos\.filter/.test(OR), 'delete: through SyDentFiles; the list changes only after it succeeded');
  ok(/\/\^image\\\/\(jpeg\|png\|webp\)\$\/\.test\(f\.type \|\| ''\)/.test(OR) && /files\.length > ORTH_PH_BATCH/.test(OR) && X.ORTH_PH_BATCH === 12, 'only images, twelve at most at a time');
  ok(/'orthPhotoPick', 'orthPhotoDelete',/.test(CM) && /'orthPhotoView', 'orthCmpPick', 'orthPhotoCompare',/.test(CM) && /'orthPhotoPicked',/.test(CM)
    && /\[onclick\*="orthPhotoPick\("\],\[onclick\*="orthPhotoDelete\("\]/.test(F['patient-profile.css']) && !/onclick\*="orthPhotoView\("/.test(F['patient-profile.css']), 'read-only mode: add and delete are hidden; the photos stay viewable');
  ok(/data-sub="photos" onclick="orthSub\('photos'\)">الصور<\/button>/.test(PP), 'the «الصور» sub-tab exists');
  ok(/else \{ _orthPhotosMissing = !!\(rp && rp\.error && orthIsMissingTable\(rp\.error\)\); if \(!_orthPhotosMissing\) console\.warn/.test(OR) && !/rp[^\n]*failed = true/.test(OR), 'photos that fail to load never take the file or its visits down');
  /* ══ ج5 (M250): الخطةُ التقويمية والجراحية · الطباعة ══ */
  const M5 = F['migrations/250_ortho_plan.sql'];
  eq(X.orthTeethParse('14, 24 ٣٤،44').teeth, [14, 24, 34, 44], 'teeth: commas, spaces and Arabic digits are read');
  eq(X.orthTeethParse('44-14 14 55').teeth, [14, 44, 55], 'teeth: no repeats, sorted, primary teeth accepted');
  eq([X.orthTeethParse('').teeth, X.orthTeethParse(null).teeth], [[], []], 'teeth: empty ⇒ none');
  eq([X.orthTeethParse('19').error, X.orthTeethParse('14, x').error, X.orthTeethParse('56').error, X.orthTeethParse('11 12 13 14 15 16 17 18 21 22 23 24 25').error], ['tooth', 'tooth', 'tooth', 'tooth_many'], 'teeth: a number outside FDI, or more than twelve, is refused');
  eq(X.orthPlanClean({ plan_type: 'extraction', plan_anchorage: 'max', plan_extract: '14 24', plan_goals: '  هدف  ', plan_mechanics: '', plan_retention: null, plan_notes: 'x' }).row,
    { plan_type: 'extraction', plan_anchorage: 'max', plan_extract: [14, 24], plan_goals: 'هدف', plan_mechanics: null, plan_retention: null, plan_notes: 'x' }, 'plan: cleaned row, empty text ⇒ null');
  eq(X.orthPlanClean({ plan_type: 'weird', plan_anchorage: 'huge' }).row, { plan_type: null, plan_anchorage: null, plan_extract: [], plan_goals: null, plan_mechanics: null, plan_retention: null, plan_notes: null }, 'plan: unknown vocabulary ⇒ null');
  eq([X.orthPlanClean({ plan_extract: '99' }).error, X.orthPlanClean({ plan_goals: 'x'.repeat(1001) }).error, X.orthPlanClean({ plan_retention: 'x'.repeat(301) }).error], ['tooth', 'long', 'long'], 'plan: a bad tooth or a long text is refused');
  eq(X.orthSurgClean({ surg_needed: false, surg_stage: 'done', surg_date: '2026-01-01', surg_procedures: ['bsso'], surg_notes: 'x' }).row,
    { surg_needed: false, surg_procedures: [], surg_moves: null, surg_surgeon: null, surg_date: null, surg_stage: null, surg_notes: null }, 'surgery: not needed ⇒ every surgical field is cleared');
  eq(X.orthSurgClean({ surg_needed: true, surg_stage: 'pre', surg_procedures: ['bsso', 'weird', 'lefort1'], surg_moves: ' تقديم ', surg_surgeon: '', surg_date: '', surg_notes: null }, '2026-12-09').row,
    { surg_needed: true, surg_procedures: ['lefort1', 'bsso'], surg_moves: 'تقديم', surg_surgeon: null, surg_notes: null, surg_date: null, surg_stage: 'pre' }, 'surgery: known procedures in catalogue order; a planned stage needs no date');
  eq([X.orthSurgClean({ surg_needed: true, surg_stage: 'done' }, '2026-12-09').error, X.orthSurgClean({ surg_needed: true, surg_stage: 'post', surg_date: '2027-01-01' }, '2026-12-09').error,
    X.orthSurgClean({ surg_needed: true, surg_stage: 'ready', surg_date: '2027-01-01' }, '2026-12-09').error, X.orthSurgClean({ surg_needed: true, surg_moves: 'x'.repeat(601) }).error],
    ['date_required', 'future', undefined, 'long'], 'surgery: «done» needs its date and not a future one; a planned date may be ahead');
  eq([X.orthPlanHas({}), X.orthPlanHas({ plan_extract: [] }), X.orthPlanHas({ plan_extract: [14] }), X.orthPlanHas({ plan_type: 'extraction' }), X.orthPlanHas(null)], [false, false, true, true, false], 'a plan exists once any of its fields is filled');
  ok(M5.indexOf("plan_type IN ('" + Object.keys(X.ORTH_PLAN_TYPE).join("', '") + "')") > -1 && M5.indexOf("plan_anchorage IN ('" + Object.keys(X.ORTH_ANCH).join("', '") + "')") > -1
    && M5.indexOf("surg_stage IN ('" + Object.keys(X.ORTH_SURG_STAGE).join("', '") + "')") > -1 && M5.indexOf("ARRAY['" + X.ORTH_SURG_KEYS.join("', '") + "']::text[]") > -1, 'migration: the four vocabularies are the client\'s, letter for letter');
  ok([['plan_goals', 1000], ['plan_mechanics', 1500], ['plan_retention', 300], ['plan_notes', 1000]].every(x => X.ORTH_PLAN_TEXT[x[0]] === x[1] && M5.indexOf('char_length(' + x[0] + ') <= ' + x[1]) > -1)
    && [['surg_moves', 600], ['surg_surgeon', 120], ['surg_notes', 1000]].every(x => X.ORTH_SURG_TEXT[x[0]] === x[1] && M5.indexOf('char_length(' + x[0] + ') <= ' + x[1]) > -1), 'migration: every text limit equals the client\'s');
  ok(/cardinality\(p\) <= 12/.test(M5) && X.ORTH_EXTRACT_MAX === 12 && /n::text !~ '\^\(\[1-4\]\[1-8\]\|\[5-8\]\[1-5\]\)\$'/.test(M5), 'migration: the teeth validator mirrors orthTeethParse');
  ok(/surg_stage NOT IN \('done', 'post'\) OR surg_date IS NOT NULL/.test(M5) && /surg_needed OR \(surg_stage IS NULL AND surg_date IS NULL AND surg_surgeon IS NULL AND surg_moves IS NULL AND surg_notes IS NULL AND cardinality\(surg_procedures\) = 0\)/.test(M5), 'migration: a done surgery has its date; no surgery ⇒ no surgical details');
  ok(/^BEGIN;$/m.test(M5) && /^COMMIT;$/m.test(M5) && /ROLLBACK:/.test(M5) && /REVOKE ALL ON FUNCTION public\._ortho_teeth_ok\(smallint\[\]\) FROM PUBLIC, anon;/.test(M5) && !/GRANT[^;]*\banon\b/.test(M5.replace(/--[^\n]*/g, '')), 'migration: one transaction, a written rollback, nothing for anon');
  ok(/'migrations\/250_ortho_plan\.sql',/.test(F['scripts/db-bootstrap.py']) && F['scripts/db-bootstrap.py'].indexOf('250_ortho_plan') > F['scripts/db-bootstrap.py'].indexOf('245_ortho_cases'), 'bootstrap: 249 after 245');
  ['orthPlanOpen', '_orthPlanSave_inner'].forEach(fn => ok(new RegExp('function ' + fn + '\\([^)]*\\) \\{\\n\\s+if \\(orthLocked\\(\\)\\) return;').test(OR), fn + ': the lock is its first line'));
  ok(/'orthPlanOpen', 'orthPlanSave',/.test(CM) && /'orthPrint',/.test(CM) && /\[onclick\*="orthPlanOpen\("\],\[onclick\*="orthPlanSave\("\]/.test(F['patient-profile.css']) && !/onclick\*="orthPrint\("/.test(F['patient-profile.css']), 'read-only mode: plan editing is hidden; printing stays');
  ok(/id="orthPlanModal"/.test(PP) && /data-sub="plan" onclick="orthSub\('plan'\)">الخطة<\/button>/.test(PP) && /data-sub="surg" onclick="orthSub\('surg'\)">الجراحة التقويمية<\/button>/.test(PP), 'the plan window and both sub-tabs exist');
  ok(/function orthPrint\(\) \{[\s\S]{0,400}root\.innerHTML = orthPrintHtml\(c\);\n\s+document\.body\.classList\.add\('printing'\);[\s\S]{0,300}\n\s+window\.print\(\);/.test(OR) && !/function orthPrint\(\) \{[\s\S]{0,700}window\.sb/.test(OR), 'print: synchronous inside the click (iOS), and it writes nothing');
  (() => {
    const Y = load(F); Y.patient = { name: 'سامر <b>' }; Y.toDay = () => '2026-12-09';
    vm.runInContext("_orthVisits = [{ id: 'v1', case_id: 'c1', visit_date: '2026-04-10', created_at: '2026-04-10T09:00:00Z', wire_u: 'NiTi 0.014', wire_l: null, elastics: [{ kind: 'class2', side: 'both' }], done: ['wire_change'], notes: 'ملاحظة <i>' }];", Y);
    const html = Y.orthPrintHtml({ id: 'c1', status: 'active', started_on: '2026-03-10', arches: 'upper', appliance: 'fixed_metal', angle_class: 'II1', overjet_mm: 6, brackets: { 13: 'off' },
      plan_type: 'extraction', plan_extract: [14, 24], plan_goals: 'سطر1\nسطر2 <script>', surg_needed: true, surg_stage: 'pre', surg_procedures: ['bsso'], dx_summary: 'خلاصة' });
    ok(html.indexOf('<script>') < 0 && html.indexOf('<b>') < 0 && html.indexOf('<i>') < 0 && html.indexOf('سامر &lt;b&gt;') > -1, 'print: every free text is escaped');
    ok(['ملف التقويم', 'التشخيص التقويمي', 'الخطة التقويمية', 'الخطة الجراحية التقويمية', 'الزيارات', 'NiTi 0.014', '14 · 24', 'سطر1<br>سطر2', 'علاج مع قلع', 'شطر سهمي'].every(x => html.indexOf(x) > -1), 'print: file · diagnosis · plan · surgical plan · appliance · visits');
    const html2 = Y.orthPrintHtml({ id: 'c9', status: 'assessment', arches: 'both' });
    ok(html2.indexOf('الخطة التقويمية') < 0 && html2.indexOf('الخطة الجراحية') < 0 && html2.indexOf('التشخيص التقويمي') < 0 && html2.indexOf('بيانات الملف') > -1, 'print: empty sections are left out');
  })();
  /* ══ ج6: الجهازُ على المخطط الرئيسي ══ */
  eq([X.orthFileAppliance(null, 'U'), X.orthFileAppliance({ status: 'assessment' }, 'U'), X.orthFileAppliance({ status: 'retention' }, 'U')], [undefined, undefined, undefined], 'no active file ⇒ no say (sessions draw as before)');
  eq([X.orthFileAppliance({ status: 'active', arches: 'upper', appliance: 'fixed_metal' }, 'U'), X.orthFileAppliance({ status: 'active', arches: 'upper' }, 'L'), X.orthFileAppliance({ status: 'active', appliance: 'aligners' }, 'U'),
      X.orthFileAppliance({ status: 'active', appliance: 'removable' }, 'L'), X.orthFileAppliance({ status: 'active', appliance: 'functional' }, 'U'), X.orthFileAppliance({ status: 'active' }, 'L')],
    ['fixed', null, 'removable', 'removable', 'removable', 'fixed'], 'active file: fixed · the no-wire family (removable · functional · aligners) · nothing on an untreated arch');
  eq([X.orthFileAppliance({ status: 'active', appliance: 'expander' }, 'U'), X.orthFileAppliance({ status: 'active', appliance: 'lingual' }, 'U'), X.orthFileAppliance({ status: 'active', arches: 'lower', appliance: 'aligners' }, 'U'), X.orthFileAppliance({ status: 'assessment', appliance: 'expander' }, 'U')],
    ['removable', 'fixed', null, undefined], 'active file (ج2): the expander joins the no-wire family, lingual stays fixed; an untreated arch draws nothing and a file not yet active leaves the sessions alone');
  eq([X.orthWireSpan({}, 'U'), X.orthWireSpan({}, 'L'), X.orthWireSpan({ 17: 'band', 27: 'bracket' }, 'U'), X.orthWireSpan({ 18: 'bracket' }, 'U'), X.orthWireSpan({ 16: 'off', 47: 'band' }, 'L'), X.orthWireSpan({ 16: 'none', 26: 'none' }, 'U')], [[2, 13], [2, 13], [1, 14], [0, 13], [1, 13], [3, 12]], 'wire span: first to last tooth carrying a bracket, band or debonded bracket');
  eq(X.orthWireSpan(Object.fromEntries(X.ORTH_ROW_U.map(n => [n, 'none'])), 'U'), null, 'no bracket left ⇒ no wire');
  eq(X.orthElasticPairs([{ kind: 'class2', side: 'both' }, { kind: 'class2', side: 'right' }, { kind: 'other', side: 'left' }, { kind: 'class3', side: 'left', from: 33, to: 26 }]), [[13, 46], [23, 36], [33, 26]], 'elastic pairs: drawn ones only, each pair once');
  (() => {
    const Y = load(F);
    vm.runInContext("TREATMENTS = []; orthoTreatmentNames = function () { return { 'تقويم ثابت': { id: 'ortho-fixed', name: 'تقويم ثابت', fill: '#f25100' }, 'تقويم متحرك': { id: 'ortho-removable', name: 'تقويم متحرك', fill: '#22d3ee' }, 'مثبّت تقويم': { id: 'ortho-retainer', name: 'مثبّت تقويم', fill: '#5eead4' } }; }; sessions = [];", Y);
    vm.runInContext("_orthCases = [{ id: 'c1', status: 'active', started_on: '2026-03-10', created_at: '2026-03-10T09:00:00Z', arches: 'upper', appliance: 'fixed_metal', est_months: 24, brackets: {} }];", Y);
    const up = Y.orthChartFileTr(true), low = Y.orthChartFileTr(false);
    ok(up && up.name === 'تقويم ثابت' && up.fill === '#f25100' && up.__orthRemovable === false && up.__orthFile === 'c1' && low === null, 'file without a session: drawn from the matching catalog treatment; the untreated arch draws nothing');
    eq([Y.orthChartFileMonths(true), Y.orthChartFileMonths(false)], [24, null], 'the chip months come from the file');
    vm.runInContext("sessions = [{ id: 's1', type: 'مثبّت تقويم', arch: 'U', status: 'completed' }, { id: 's2', type: 'تقويم متحرك', arch: 'U', status: 'completed' }];", Y);
    ok(Y.orthChartFileTr(true).name === 'تقويم متحرك' && Y.orthChartFileTr(true).__orthRemovable === false, 'a recorded session lends its colour and name (never a retainer), the file still decides fixed or removable');
    vm.runInContext("_orthCases[0].appliance = 'removable';", Y); ok(Y.orthChartFileTr(true).__orthRemovable === true, 'a removable file draws the labial bow');
    vm.runInContext("_orthCases[0].appliance = 'aligners';", Y); ok(Y.orthChartFileTr(true).__orthRemovable === true && Y.orthChartFileTr(true).__orthLingual === false, 'aligners (ج2): drawn by their parts, no wire and no brackets');
    vm.runInContext("sessions = []; _orthCases[0].appliance = 'expander';", Y); ok(Y.orthChartFileTr(true).name === 'موسّع فك' && Y.orthChartFileTr(true).__orthRemovable === true, 'expander with no session: its own name, never the «removable» treatment of the list');
    vm.runInContext("_orthCases[0].appliance = 'aligners';", Y); ok(Y.orthChartFileTr(true).name === 'تقويم شفاف', 'aligners with no session: their own name');
    vm.runInContext("_orthCases[0].appliance = 'lingual';", Y); ok(Y.orthChartFileTr(true).name === 'تقويم لساني' && Y.orthChartFileTr(true).__orthLingual === true && Y.orthChartFileTr(true).__orthRemovable === false, 'lingual: its own name, fixed, flagged for the occlusal drawing');
    vm.runInContext("_orthCases[0].appliance = 'removable';", Y); ok(/متحرك/.test(Y.orthChartFileTr(true).name), 'a removable file with no session still takes the list\'s removable treatment');
    /* ج4: ملفٌّ بجهازين على المخطط */
    vm.runInContext("_orthCases[0].appliance = 'expander'; _orthCases[0].appliance_l = 'fixed_metal'; _orthCases[0].arches = 'both'; _orthCases[0].components = {}; _orthCases[0].components_l = {}; _orthCases[0].brackets = { 46: 'off', 16: 'off' };", Y);
    eq([Y.orthChartFileTr(true).name, Y.orthChartFileTr(true).__orthRemovable, Y.orthChartFileTr(false).__orthRemovable, Y.orthChartFileTr(false).__orthLingual, /ثابت/.test(Y.orthChartFileTr(false).name)], ['موسّع فك', true, false, false, true], 'split chart: expander above (its own name, drawn by parts), braces below (a fixed treatment)');
    eq([Y.orthChartBracket(16), Y.orthChartBracket(11), Y.orthChartBracket(46), Y.orthChartBracket(41), Y.orthChartBracket(36)], [null, null, 'off', 'bracket', 'band'], 'split chart: brackets on the arch that carries them only (a stored state on the other arch is ignored)');
    eq([Y.orthChartPart(16).kind, Y.orthChartPart(16).part, Y.orthChartPart(11).screw, Y.orthChartPart(16).frame, Y.orthChartPart(16).plate], ['expander', 'band', true, true, false], 'split chart: the upper arch draws the expander parts');
    vm.runInContext("_orthCases[0].appliance = 'fixed_metal'; _orthCases[0].appliance_l = 'removable'; _orthCases[0].components_l = { kind: 'removable', teeth: { 46: 'ball' }, extras: ['bow_l', 'screw_l'] }; _orthCases[0].components = { kind: 'removable', teeth: { 16: 'adams' }, extras: ['bow_u'] };", Y);
    eq([Y.orthChartPart(46).part, Y.orthChartPart(36).part, Y.orthChartPart(41).bow, Y.orthChartPart(41).screw, Y.orthChartPart(46).plate, Y.orthChartBracket(16), Y.orthChartBracket(46)], ['ball', '', true, true, true, 'off', null],
      'split chart: the lower arch draws its own parts from its own column; the upper keeps its brackets');
    ok(/16/.test(Y.orthBrAlertHtml(Y._orthCases ? Y._orthCases[0] : vm.runInContext('_orthCases[0]', Y))) && !/46/.test(Y.orthBrAlertHtml(vm.runInContext('_orthCases[0]', Y))), 'split: the fallen-bracket alert names the teeth of the arch that carries brackets only');
    vm.runInContext("sessions = [{ id: 's1', type: 'تقويم ثابت', status: 'completed' }];", Y);
    ok(/ثابت/.test(Y.orthChartFileTr(true).name) && !/ثابت/.test(Y.orthChartFileTr(false).name) && Y.orthChartFileTr(false).__orthRemovable === true, 'split chart: a session without an arch lends its name to the arch that matches its treatment only');
    vm.runInContext("sessions = [{ id: 's1', type: 'تقويم ثابت', status: 'completed', arch: 'L' }];", Y);
    ok(/ثابت/.test(Y.orthChartFileTr(false).name) && Y.orthChartFileTr(false).__orthRemovable === true, 'split chart: a session recorded on an arch still lends its name there (the file governs the drawing)');
    vm.runInContext("_orthCases[0].appliance_l = 'lingual'; sessions = [];", Y);
    eq([Y.orthChartFileTr(false).__orthLingual, Y.orthChartFileTr(true).__orthLingual, Y.orthChartFileTr(false).name], [true, false, 'تقويم لساني'], 'split chart: lingual on one arch only');
    /* مراجعة ج4 (2/1/2027): اسمُ العلاج لجهازٍ من نوعه وحده */
    eq(['تقويم ثابت', 'تقويم متحرك', 'تقويم شفاف', 'Invisalign', 'تقويم ثابت شفاف', 'تقويم خزفي', 'موسّع فك', 'موسع ثابت', 'جهاز وظيفي ثابت', 'Twin Block', 'تقويم لساني', 'تقويم الأسنان', 'Clear aligners', 'تقويم متحرك شفاف'].map(n => Y.orthTrKind({ id: 'x', name: n })).concat([Y.orthTrKind({ id: 'ortho-removable', name: 'جهاز' }), Y.orthTrKind(null), Y.orthTrKind({ id: 'ortho-fixed', name: 'تقويم شفاف' }), Y.orthTrKind({ id: 'ortho-fixed', name: 'تقويم الأسنان' }), Y.orthTrKind({ id: 'ortho-removable', name: 'تقويم ثابت' })]),
      ['fixed', 'removable', 'aligners', 'aligners', 'fixed', 'fixed', 'expander', 'expander', 'functional', 'functional', 'lingual', 'fixed', 'aligners', 'removable', 'removable', 'fixed', 'aligners', 'fixed', 'fixed'], 'treatment kind: the specific word wins over «ثابت», «ثابت/خزفي» over «شفاف»; the name the dentist sees wins over the key, the key speaks when the name says nothing, and an unknown one is fixed');
    eq([['تقويم شفاف', 'aligners'], ['تقويم شفاف', 'fixed_metal'], ['تقويم ثابت', 'fixed_ceramic'], ['تقويم ثابت', 'self_ligating'], ['تقويم ثابت', 'other'], ['تقويم ثابت', null], ['تقويم ثابت', 'lingual'], ['تقويم لساني', 'lingual'], ['تقويم متحرك', 'removable'], ['تقويم متحرك', 'functional'], ['جهاز وظيفي', 'functional'], ['جهاز وظيفي', 'removable'], ['تقويم متحرك', 'expander'], ['تقويم متحرك', 'aligners'], ['موسّع فك', 'expander']].map(a => Y.orthTrFits({ id: 'x', name: a[0] }, a[1])),
      [true, false, true, true, true, true, false, true, true, true, true, false, false, false, true], 'a treatment names an appliance of its own kind only (a functional appliance also takes «متحرك»)');
    vm.runInContext("orthoTreatmentNames = function () { return { 'تقويم شفاف': { id: 't-al', name: 'تقويم شفاف', fill: '#111111' }, 'تقويم ثابت': { id: 'ortho-fixed', name: 'تقويم ثابت', fill: '#f25100' }, 'تقويم متحرك': { id: 'ortho-removable', name: 'تقويم متحرك', fill: '#22d3ee' }, 'مثبّت تقويم': { id: 'ortho-retainer', name: 'مثبّت تقويم', fill: '#5eead4' } }; };", Y);
    vm.runInContext("_orthCases[0].appliance = 'fixed_metal'; _orthCases[0].appliance_l = 'aligners'; sessions = [{ id: 's1', type: 'تقويم شفاف', status: 'completed' }];", Y);
    eq([Y.orthChartFileTr(true).name, Y.orthChartFileTr(false).name, Y.orthChartFileTr(false).fill, Y.orthChartFileTr(true).__orthRemovable, Y.orthChartFileTr(false).__orthRemovable], ['تقويم ثابت', 'تقويم شفاف', '#111111', false, true],
      'split chart: an «aligners» session without an arch names the aligner arch, not the fixed one (which takes a fixed treatment of the list)');
    vm.runInContext("_orthCases[0].appliance = 'expander'; _orthCases[0].appliance_l = 'aligners'; sessions = [{ id: 's1', type: 'تقويم متحرك', status: 'completed' }];", Y);
    eq([Y.orthChartFileTr(true).name, Y.orthChartFileTr(false).name], ['موسّع فك', 'تقويم شفاف'], 'split chart: a «removable» session names neither an expander nor aligners');
    vm.runInContext("_orthCases[0].appliance = 'fixed_metal'; _orthCases[0].appliance_l = 'functional'; sessions = [{ id: 's1', type: 'تقويم متحرك', status: 'completed' }];", Y);
    eq([Y.orthChartFileTr(true).name, Y.orthChartFileTr(false).name], ['تقويم ثابت', 'تقويم متحرك'], 'split chart: a «removable» session still names a functional appliance');
    vm.runInContext("_orthCases[0].appliance_l = null; sessions = [];", Y);
    eq([Y.orthChartFileTr(true).name, Y.orthChartFileTr(true).fill], ['تقويم ثابت', '#f25100'], 'one appliance, no session: a fixed file takes a FIXED treatment of the list, not the first one that is not removable');
    vm.runInContext("sessions = [{ id: 's1', type: 'تقويم شفاف', status: 'completed' }];", Y);
    eq(Y.orthChartFileTr(true).name, 'تقويم شفاف', 'one appliance: a recorded session still lends its name whatever its kind (as before)');
    vm.runInContext("sessions = []; _orthCases[0].appliance = 'aligners';", Y);
    eq([Y.orthChartFileTr(true).name, Y.orthChartFileTr(true).fill], ['تقويم شفاف', '#111111'], 'no session: aligners take the clinic\'s own aligner treatment (its colour) when the list has one');
    vm.runInContext("_orthCases[0].appliance = 'fixed_metal';", Y);
    vm.runInContext("orthoTreatmentNames = function () { return { 'تقويم ثابت': { id: 'ortho-fixed', name: 'تقويم ثابت', fill: '#f25100' }, 'تقويم متحرك': { id: 'ortho-removable', name: 'تقويم متحرك', fill: '#22d3ee' }, 'مثبّت تقويم': { id: 'ortho-retainer', name: 'مثبّت تقويم', fill: '#5eead4' } }; }; sessions = [];", Y);
    vm.runInContext("_orthCases[0].appliance_l = null; _orthCases[0].components_l = {}; _orthCases[0].components = {}; _orthCases[0].brackets = {}; sessions = [];", Y);
    vm.runInContext("sessions = [{ id: 's1', type: 'مثبّت تقويم', arch: 'U', status: 'completed' }, { id: 's2', type: 'تقويم متحرك', arch: 'U', status: 'completed' }];", Y);
    vm.runInContext("_orthCases[0].appliance = 'fixed_metal';", Y);
    eq([16, 11, 26, 17, 27, 18, 55].map(n => Y.orthChartWireOn(n)), [true, true, true, false, false, false, true], 'wire stops at the first-molar band by default; a primary tooth keeps the old drawing');
    vm.runInContext("_orthCases[0].brackets = { 17: 'band' };", Y); eq([17, 27, 18].map(n => Y.orthChartWireOn(n)), [true, false, false], 'a second molar the doctor banded takes the wire');
    vm.runInContext("_orthCases[0].brackets = {};", Y);
    Y.window.__historyMode = true; eq([Y.orthChartFileTr(true), Y.orthChartWireOn(17)], [undefined, true], 'historical view: the file has no say'); Y.window.__historyMode = false;
    vm.runInContext("_orthVisits = [{ id: 'v1', case_id: 'c1', visit_date: '2026-04-10', created_at: '2026-04-10T09:00:00Z', elastics: [{ kind: 'class2', side: 'both' }] }]; _orthVisitsMissing = false;", Y);
    eq(Y.orthChartElasticPairs(), [[13, 46], [23, 36]], 'chart elastics: the latest visit of the active file');
    vm.runInContext("_orthCases[0].status = 'retention'; _orthCases[0].retention_on = '2027-01-01';", Y); eq(Y.orthChartElasticPairs(), [], 'retention: no elastics on the chart');
    eq(Y.orthChartFileTr(true), undefined, 'retention: sessions decide again (the retainer)');
    ok(Y.orthTrIsRetainer({ id: 'ortho-retainer', name: 'مثبّت تقويم' }) && Y.orthTrIsRetainer({ name: 'Retainer' }) && !Y.orthTrIsRetainer({ id: 'ortho-fixed', name: 'تقويم ثابت' }) && !Y.orthTrIsRetainer({ name: 'مثبت', __orthFile: 'c1' }), 'retainer detection by key or name');
  })();
  ok(/function orthoForArch\(isUpper\)\{\n\s+if \(typeof orthChartHidden === 'function' && orthChartHidden\(\)\) return null;[^\n]*\n\s+return orthoForArchRaw\(isUpper\);\n\}/.test(PD), 'the hide switch sits in front of every drawing (orthoForArch)');
  ok(/function orthChartHidden\(\) \{ try \{ return window\.localStorage\.getItem\(ORTH_HIDE_KEY\) === '1'; \} catch \(e\) \{ return false; \} \}/.test(OR) && /if \(window\.__historyMode \|\| _orthVisitsMissing \|\| orthChartHidden\(\)\) return \[\];/.test(OR), 'hidden: no elastics either · blocked storage keeps the drawing visible');
  ok(/'orthChartToggle',/.test(CM) && !/onclick\*="orthChartToggle\("/.test(F['patient-profile.css']), 'the switch is a display preference: allowed in read-only mode');
  ok(/var __ft = \(typeof orthChartFileTr === 'function'\) \? orthChartFileTr\(isUpper\) : undefined;\n\s+if \(__ft !== undefined\) return __ft;/.test(PD) && PD.indexOf('if (window.__historyMode) return null;\n  // ج6') > -1, 'orthoForArch: the history guard first, then the file, then the sessions');
  ok(/if \(tr\.__orthRemovable !== undefined\) return !!tr\.__orthRemovable;/.test(PD), 'orthoIsRemovable: the file decides');
  ok(/var __orthoWire = __orthoRet \? \(\(\+num % 10\) <= 3\) : \(\(typeof orthChartWireOn === 'function'\) \? orthChartWireOn\(num\) : true\);/.test(PD), 'wire: retainer across the anterior teeth · the file stops it at the last bracket');
  ok(/if \(typeof orthChartSchedule === 'function'\) orthChartSchedule\(\);/.test(PD), 'the elastics layer is redrawn with every chart render');
  ok(/pointer-events:none/.test(F['patient-profile.css'].slice(F['patient-profile.css'].indexOf('.orth-el-layer{'), F['patient-profile.css'].indexOf('.orth-el-layer{') + 120)) && /#printRoot \.orth-el-layer\{display:none !important;\}/.test(F['patient-profile.css']), 'the layer never catches clicks and stays out of print');
  /* ══ ج7 (M253): الزيارةُ الجديدة فارغة · بلا تغيير / تغيير / إيقاف ══ */
  const M7s = F['migrations/253_ortho_visit_elastics_set.sql'];
  const V7 = (id, d, extra) => Object.assign({ id, case_id: 'c1', visit_date: d, created_at: d + 'T09:00:00Z', elastics: [] }, extra || {});
  const EL7 = [{ kind: 'class2', side: 'both' }];
  eq(X.orthCurrentElastics([V7('a', '2026-03-01', { elastics: EL7 }), V7('b', '2026-04-01', { elastics_set: false }), V7('c', '2026-05-01', { elastics_set: false })]), EL7, '«no change» visits leave the current elastics');
  eq(X.orthCurrentElastics([V7('a', '2026-03-01', { elastics: EL7 }), V7('b', '2026-04-01', { elastics_set: true })]), [], 'a «stop» visit ends them');
  eq(X.orthCurrentElastics([V7('a', '2026-03-01', { elastics: EL7 }), V7('b', '2026-04-01')]), [], 'rows from before M253 (no flag) keep their old meaning: their list is the elastics');
  eq([X.orthVisitElMode(null), X.orthVisitElMode(V7('a', 'x', { elastics_set: false })), X.orthVisitElMode(V7('a', 'x', { elastics: EL7 })), X.orthVisitElMode(V7('a', 'x'))], ['keep', 'keep', 'set', 'stop'], 'mode of a visit');
  const base7 = { visit_date: '2026-05-10', done: ['rebond'] };
  eq((() => { const r = X.orthVisitClean(Object.assign({ elastics_mode: 'keep', elastics: EL7 }, base7), '2026-12-09').row; return [r.elastics, r.elastics_set]; })(), [[], false], 'keep: nothing written into the list, the flag says «unchanged»');
  eq((() => { const r = X.orthVisitClean(Object.assign({ elastics_mode: 'stop', elastics: EL7 }, base7), '2026-12-09').row; return [r.elastics, r.elastics_set]; })(), [[], true], 'stop: an empty list that counts');
  eq((() => { const r = X.orthVisitClean(Object.assign({ elastics_mode: 'set', elastics: EL7 }, base7), '2026-12-09').row; return [r.elastics.length, r.elastics_set]; })(), [1, true], 'set: the rows');
  eq(X.orthVisitClean(Object.assign({ elastics_mode: 'set', elastics: [] }, base7), '2026-12-09').error, 'elastic_none', 'set without a row is refused (choose stop instead)');
  eq([X.orthVisitClean({ visit_date: '2026-05-10', elastics_mode: 'keep' }, '2026-12-09').error, X.orthVisitClean({ visit_date: '2026-05-10', elastics_mode: 'stop' }, '2026-12-09').error], ['empty', undefined], 'an otherwise empty visit: «no change» is empty, «stop» is a visit');
  ok(/ADD COLUMN IF NOT EXISTS elastics_set BOOLEAN NOT NULL DEFAULT true;/.test(M7s) && /CHECK \(elastics_set OR elastics = '\[\]'::jsonb\)/.test(M7s) && /^BEGIN;$/m.test(M7s) && /^COMMIT;$/m.test(M7s) && /ROLLBACK:/.test(M7s), 'migration: default true (old rows and cached clients keep their meaning) · «no change» carries no elastics');
  ok(/'migrations\/253_ortho_visit_elastics_set\.sql',/.test(F['scripts/db-bootstrap.py']) && F['scripts/db-bootstrap.py'].indexOf('253_ortho_visit') > F['scripts/db-bootstrap.py'].indexOf('252_face_session_product'), 'bootstrap: 253 last, after 247 and 252');
  ok(/orthWireSet\(a, v \? \(v\[orthWireKey\(a\)\] \|\| ''\) : ''\);/.test(OR) && /document\.getElementById\('orthVisitWeeks'\)\.value = v && v\.next_weeks \? String\(v\.next_weeks\) : '';/.test(OR)
    && /_orthElMode = orthVisitElMode\(v\);/.test(OR), 'a new visit opens empty: no wire, no elastics, no interval — the current ones as hints');
  ok(/elastics_mode: _orthElMode, elastics: _orthElMode === 'set' \? orthElRowsRead\(\) : \[\],/.test(OR), 'the save sends the mode and the rows of «change» only');
  ok(/'orthElModePick',/.test(CM), 'the mode buttons are registered (inside the visit window)');
  /* ══ ج8 (M254): رسمُ الزيارة — المالُ بنافذة الجلسة وحدها ══ */
  const M8 = F['migrations/254_ortho_visit_session.sql'], PPH = F['patient-profile.html'];
  eq([X.orthPriceClean('', 'SYP').price, X.orthPriceClean('150000', 'SYP').price, X.orthPriceClean('12.5', 'USD').price, X.orthPriceClean(' 7 ', 'USD').price], [null, 150000, 12.5, 7], 'price: empty ⇒ none · pounds whole · dollars with cents');
  eq(['12.5|SYP', '1.234|USD', '0|SYP', '-5|SYP', '1e5|SYP', 'abc|SYP', '2000000000|SYP'].map(x => X.orthPriceClean(x.split('|')[0], x.split('|')[1]).error), Array(7).fill('price'), 'price refused: pound fractions · three decimals · zero · negative · exponent · text · above the cap');
  const PL8 = [{ id: 'a', status: 'active', currency: 'SYP' }, { id: 'b', status: 'cancelled', currency: 'SYP' }, { id: 'c', status: 'active', currency: 'USD' }, { id: 'd', status: 'active' }];
  eq([X.orthChargePlans(PL8, 'SYP').map(p => p.id), X.orthChargePlans(PL8, 'USD').map(p => p.id), X.orthChargePlans(PL8, null).map(p => p.id)], [['a', 'd'], ['c'], ['a', 'c', 'd']], 'plans offered: active · same currency (no currency = pounds)');
  eq([X.orthPlanTotalPlus(5000000, 150000), X.orthPlanTotalPlus(10.1, 0.2)], [5150000, 10.3], 'plan total + fee (cents kept)');
  eq(X.orthCostTotals([{ cost: 100, currency: 'SYP' }, { cost: 50 }, { cost: 2.5, currency: 'USD' }, { cost: 0, currency: 'USD' }, null]), { SYP: 150, USD: 2.5 }, 'totals per currency');
  eq([X.orthVisitSession({ session_id: 's2' }, [{ id: 's1' }, { id: 's2', cost: 9 }]).cost, X.orthVisitSession({ session_id: 'gone' }, [{ id: 's1' }]), X.orthVisitSession({}, [])], [9, null, null], 'the visit’s session, if still in the log');
  ok(/ADD COLUMN IF NOT EXISTS session_id UUID REFERENCES public\.ledger_sessions\(id\) ON DELETE SET NULL;/.test(M8) && /CREATE UNIQUE INDEX IF NOT EXISTS uq_ortho_visits_session ON public\.ortho_visits \(session_id\) WHERE session_id IS NOT NULL;/.test(M8)
    && /s\.id = NEW\.session_id AND s\.doctor_id = NEW\.doctor_id AND s\.patient_id = NEW\.patient_id/.test(M8) && /SECURITY INVOKER SET search_path = public/.test(M8) && /BEFORE INSERT OR UPDATE OF session_id, patient_id, doctor_id ON public\.ortho_visits/.test(M8)
    && /^BEGIN;$/m.test(M8) && /^COMMIT;$/m.test(M8) && /ROLLBACK:/.test(M8), 'migration: link only · deleting the session empties it · one visit per session · same owner and patient');
  ok(F['scripts/db-bootstrap.py'].indexOf('254_ortho_visit_session') > F['scripts/db-bootstrap.py'].indexOf('253_ortho_visit_elastics_set'), 'bootstrap: 254 after 253');
  ok(!/from\('(ledger_sessions|ledger_payments|payment_splits|payment_plans|account_adjustments)'\)/.test(OR) && !/reallocatePatientFunds|syncPaymentStatus/.test(OR), 'pp-ortho writes no money: no ledger/payment/plan table, no reallocation');
  ok(/update\(\{ session_id: sess\.id \}\)\.eq\('id', visitId\)\.eq\('doctor_id', currentUser\.id\)/.test(OR), 'the link is the only write, scoped to the owner');
  ok(/var _afterOnce = window\.SyAfterSessionSaveOnce; window\.SyAfterSessionSaveOnce = null;\n  if \(typeof _afterOnce === 'function'\) \{ try \{ _afterOnce\(newSess\); \} catch \(e\) \{/.test(PPH)
    && /function openSessionModal\(\) \{\n  window\.SyAfterSessionSaveOnce = null;/.test(PPH), 'session window: a one-shot hook after a saved session, cleared before the call and on every open');
  ok(/if \(pr\.price\) setTimeout\(function \(\) \{ orthCharge\(row\.id, pr\.price, priceCur\); \}, 0\);/.test(OR) && /if \(pr\.error\) \{ showToast\(/.test(OR), 'the fee is checked before the visit is written and charged after it');
  ok(/async function orthCharge\(visitId, price, cur\) \{\n  if \(orthLocked\(\)\) return;/.test(OR) && /function orthPlanFromFile\(\) \{\n  if \(orthLocked\(\)\) return;/.test(OR), 'charge and plan entries: the lock is the first line');
  ok(/'orthCharge', 'orthPlanFromFile',/.test(CM), 'both registered as writing handlers (hidden in read-only)');
  ok(/if \(orthCur\(pl\.currency\) !== orthCur\(sess\.currency\)\) \{ showToast/.test(OR) && /if \(!pl \|\| pl\.status !== 'active'\)/.test(OR), 'the plan is changed only if still active and in the session’s currency');
  /* ══ أسنانُ المطاط من فكّ الجهاز (10/12/2026) ══ */
  eq([X.orthArchOfTooth(11), X.orthArchOfTooth('28'), X.orthArchOfTooth(31), X.orthArchOfTooth(48), X.orthArchOfTooth(19), X.orthArchOfTooth(51)], ['U', 'U', 'L', 'L', 'U', null], 'arch of a tooth');
  eq([X.orthElTeethOk([{ from: 33, to: 46 }], ['L']), X.orthElTeethOk([{ from: 13, to: 46 }], ['L']), X.orthElTeethOk([{ from: 13, to: 46 }], ['U', 'L']), X.orthElTeethOk([{ kind: 'cross' }], ['U'])], [true, false, true, true], 'teeth on the appliance arch only (no teeth = fine)');
  eq([X.orthElTeethOk([{ from: 13, to: 46 }], ['L'], [{ from: 13, to: 46 }]), X.orthElTeethOk([{ from: 14, to: 46 }], ['L'], [{ from: 13, to: 46 }])], [true, false], 'a tooth saved before the arches changed is kept, a new one is not');
  const TO = (sel, a) => X.orthToothOptions(sel, 'x', a);
  ok(!/value="1[1-8]"|value="2[1-8]"/.test(TO(null, ['L'])) && (TO(null, ['L']).match(/value="[34][1-8]"/g) || []).length === 16 && !/optgroup/.test(TO(null, ['L'])), 'lower appliance: 16 lower teeth, no groups');
  ok((TO(null, ['U', 'L']).match(/<optgroup/g) || []).length === 2 && (TO(null, ['U', 'L']).match(/value="[1-4][1-8]"/g) || []).length === 32, 'both arches: two groups, 32 teeth');
  ok(/value="14" selected/.test(TO(14, ['L'])) && (TO(14, ['L']).match(/value="1[1-8]"/g) || []).length === 1, 'a saved tooth of the other arch stays, selected, alone');
  ok(/if \(!out\.error && !orthElTeethOk\(out\.row\.elastics, orthArchKeys\(c\), editing && Array\.isArray\(editing\.elastics\) \? editing\.elastics : \(f\.elastics_keep \|\| \[\]\)\)\) out = \{ error: 'elastic_arch' \};/.test(OR), 'the save checks the arch (keeping the edited visit’s own teeth, or the elastics a quick visit carried forward)');
  /* ── ج3 (31/12/2026): الزيارة السريعة من تبويب الجهاز — النقيّ ── */
  eq([X.orthWireNext(''), X.orthWireNext(null), X.orthWireNext('NiTi 0.014'), X.orthWireNext('NiTi 0.018'), X.orthWireNext('NiTi 0.019x0.025'), X.orthWireNext('TMA 0.017x0.025'), X.orthWireNext('TMA 0.019x0.025'), X.orthWireNext('SS 0.019x0.025'), X.orthWireNext('CuNiTi 0.014')],
    ['NiTi 0.012', 'NiTi 0.012', 'NiTi 0.016', 'NiTi 0.016x0.022', '', 'TMA 0.019x0.025', '', '', ''], 'quick: the next wire is the next of the same material; none past its end, across materials, or for a wire outside the sequence');
  ok(X.ORTH_WIRES.every(w => { const n = X.orthWireNext(w); return n === '' || (X.ORTH_WIRES.indexOf(n) === X.ORTH_WIRES.indexOf(w) + 1 && n.split(' ')[0] === w.split(' ')[0]); }), 'quick: every suggestion is a wire of the standard sequence, one step on');
  eq([[13, 46], [23, 36], [46, 13], [43, 16], [33, 26], [16, 46], [26, 37], [13, 43], [14, 44], [24, 35], [13, 33], [23, 43], [13, 16], [13, 23], [41, 31], [13, 13], [13, 55], [13, 49]].map(q => { const g = X.orthQvElGuess(q[0], q[1]); return g ? g.kind + '/' + g.side : null; }),
    ['class2/right', 'class2/left', 'class2/right', 'class3/right', 'class3/left', 'cross/right', 'cross/left', 'vertical/right', 'vertical/right', 'vertical/left', 'midline/anterior', 'midline/anterior', 'other/right', 'other/anterior', 'other/anterior', null, null, null],
    'quick: the elastic is named from its two teeth (class II · class III · cross · vertical · midline · other) with its side; the same tooth or a tooth that is not permanent gives nothing');
  ok(Object.keys(X.ORTH_EL_PATH).filter(k => k === 'class2' || k === 'class3' || k === 'cross').every(k => ['right', 'left'].every(sd => X.ORTH_EL_PATH[k][sd].every(q => { const g = X.orthQvElGuess(q[0], q[1]); return g.kind === k && g.side === sd; }))),
    'quick: the default path of class II, class III and cross elastics is named as itself');
  ok([[13, 46], [43, 16], [16, 46], [13, 43], [13, 33], [13, 16]].every(q => { const g = X.orthQvElGuess(q[0], q[1]); return X.orthCleanElastic({ kind: g.kind, side: g.side, from: q[0], to: q[1] }) !== undefined && X.orthCleanElastic({ kind: g.kind, side: g.side, from: q[0], to: q[1] }).from === q[0]; }), 'quick: a stretched elastic is one the save accepts');
  (() => {
    let r = X.orthQvElToggle([], 13, 46);
    eq(r, { els: [{ kind: 'class2', side: 'right', from: 13, to: 46 }] }, 'quick: two taps stretch an elastic between the two teeth');
    const base = [{ kind: 'class2', side: 'both', hours: 22 }];
    r = X.orthQvElToggle(base, 23, 36); eq([r.els.length, r.els[0], base.length], [2, base[0], 1], 'quick: the elastics already worn stay, and the list given is not changed');
    eq(X.orthQvElToggle(r.els, 36, 23).els, base, 'quick: the same two teeth again (either order) remove it');
    const six = [1, 2, 3, 4, 5, 6].map(i => ({ kind: 'other', side: 'right', from: 11, to: 11 + i }));
    eq([X.orthQvElToggle(six, 21, 22).error, X.orthQvElToggle(six, 21, 22).els.length, X.orthQvElToggle(six, 12, 11).els.length, X.orthQvElToggle(six, 12, 11).error], ['elastic_many', 6, 5, undefined], 'quick: six elastics at most — a seventh is refused, removing still works');
    eq(X.orthQvElToggle(base, 13, 13), { els: base }, 'quick: the same tooth twice stretches nothing');
    eq([X.orthQvElMode([], []), X.orthQvElMode(base, [{ kind: 'class2', side: 'both', hours: '22' }]), X.orthQvElMode(base, base.concat([{ kind: 'vertical', side: 'right', from: 13, to: 43 }])), X.orthQvElMode(base, []), X.orthQvElMode([], [{ kind: 'cross', side: 'left', from: 26, to: 36 }]),
      X.orthQvElMode(base, [{ kind: 'class3', side: 'both', hours: 22 }]), X.orthQvElMode([{ kind: 'class2', side: 'right', from: 13, to: 46 }], [{ kind: 'class2', side: 'right', from: 13, to: 47 }])],
      ['keep', 'keep', 'set', 'stop', 'set', 'set', 'set'], 'quick: elastics left as they were are not touched (keep); a change writes them (set); removing them all stops them (stop)');
    eq(X.orthQvElCopy({ kind: 'class2', side: 'both', size: '3/16', hours: 22, from: null, to: null, junk: 1 }), { kind: 'class2', side: 'both', size: '3/16', hours: 22 }, 'quick: the carried elastic keeps its size and hours and nothing else');
    const d = { caseId: 'c1', wire: { U: '', L: '' }, base: base, els: base.slice(), done: ['activation'], weeks: null, pick: null }, cur = { U: 'NiTi 0.014', L: '' };
    X.orthQvDoneSync(d, cur); eq(d.done, ['activation'], 'quick: no wire chosen ⇒ «wire change» is not ticked');
    d.wire.U = 'NiTi 0.016'; X.orthQvDoneSync(d, cur); X.orthQvDoneSync(d, cur); eq(d.done, ['activation', 'wire_change'], 'quick: a wire other than the current one ticks «wire change» once');
    d.wire.U = 'NiTi 0.014'; X.orthQvDoneSync(d, cur); eq(d.done, ['activation'], 'quick: the current wire again is not a change');
    d.wire.U = ''; d.wire.L = 'NiTi 0.012'; X.orthQvDoneSync(d, cur); eq(d.done, ['activation', 'wire_change'], 'quick: the first wire of an arch is a change');
    d.weeks = 4;
    const f = X.orthQvForm(d, '2026-12-31', 'D1'), out = X.orthVisitClean(f, '2026-12-31');
    eq([f.elastics_mode, f.elastics, f.visit_date, f.provider_id, f.next_weeks], ['keep', [], '2026-12-31', 'D1', 4], 'quick form: untouched elastics are sent as «keep» with an empty list');
    eq(out.row, { visit_date: '2026-12-31', provider_id: 'D1', wire_u: null, wire_l: 'NiTi 0.012', elastics: [], elastics_set: false, done: ['wire_change', 'activation'], hygiene: null, cooperation: null, next_weeks: 4, next_plan: null, notes: null }, 'quick form: the visit row is the row the full window writes');
    d.els = X.orthQvElToggle(d.els, 13, 43).els;
    const o2 = X.orthVisitClean(X.orthQvForm(d, '2026-12-31', null), '2026-12-31');
    eq([o2.row.elastics_set, o2.row.elastics, o2.row.provider_id], [true, [{ kind: 'class2', side: 'both', hours: 22 }, { kind: 'vertical', side: 'right', from: 13, to: 43 }], null], 'quick form: a changed list is written whole (what was worn + what was added)');
    d.els = [];
    const o3 = X.orthVisitClean(X.orthQvForm(d, '2026-12-31', null), '2026-12-31');
    eq([o3.row.elastics_set, o3.row.elastics], [true, []], 'quick form: all removed ⇒ elastics stopped');
    eq(X.orthVisitClean(X.orthQvForm({ wire: { U: '', L: '' }, base: base, els: base.slice(), done: [], weeks: 4 }, '2026-12-31', 'D1'), '2026-12-31'), { error: 'empty' }, 'quick form: nothing done ⇒ refused as an empty visit (a next-visit date alone is not a visit)');
    eq(X.ORTH_QV_WEEKS, [3, 4, 6, 8], 'quick: the next-visit steps are those of the full window');
  })();
  ok(/async function _orthQvSave_inner\(\) \{\n  if \(orthLocked\(\)\) return;/.test(OR) && /function orthQvOpen\(\) \{\n  if \(orthLocked\(\)\) return;/.test(OR) && /var orthQvSave = \(typeof ppGuarded === 'function'\) \? ppGuarded\('orthQvSave', _orthQvSave_inner,/.test(OR), 'quick: opening and saving stop in read-only mode; the save is guarded against a double tap');
  ok(/var checked = orthVisitCheck\(c, null, f\);\n  if \(!checked\) return;\n  var row = await orthVisitWrite\(c, null, checked, true\);/.test(OR) && /var row = await orthVisitWrite\(c, editing, checked, false\);/.test(OR) && (OR.match(/window\.sb\.from\('ortho_visits'\)\.insert\(/g) || []).length === 1,
    'quick: the quick visit and the full window write through the same check and the same single insert');
  ok(!/orthCharge|orthPrice/.test(OR.slice(OR.indexOf('function orthQvBarHtml'), OR.indexOf('function orthApplianceHtml'))), 'quick: no fee and no accounting from the quick visit');
  ok(/if \(_orthQv && \(!c \|\| c\.id !== _orthQv\.caseId \|\| !orthIsOpen\(c\) \|\| _orthVisitsMissing\)\) _orthQv = null;/.test(OR) && /function orthQvLive\(\) \{ var c = orthViewed\(\); return \(_orthQv && c && c\.id === _orthQv\.caseId\) \? c : null; \}/.test(OR), 'quick: the draft belongs to its open file alone');
  ok(/onclick="orthNextPick\(3\)">3<\/button><button type="button" class="fu-step" onclick="orthNextPick\(4\)">4<\/button><button type="button" class="fu-step" onclick="orthNextPick\(6\)">6<\/button><button type="button" class="fu-step" onclick="orthNextPick\(8\)">8<\/button>/.test(read('patient-profile.html')), 'quick: the full window offers the same steps (3 · 4 · 6 · 8)');
  /* ══ مراجعة 11/12/2026: جلسةُ رسمٍ حُذفت ⇒ الزيارةُ غيرُ «مسجّلة» محلياً أيضاً (مرآةُ ON DELETE SET NULL) ══ */
  ok(/function orthVisitCharged\(v\) \{ return !!orthVisitSession\(v\); \}/.test(OR) && /function orthPriceOn\(v\) \{ return !orthVisitCharged\(v\); \}/.test(OR)
    && /if \(orthVisitCharged\(v\)\) \{ showToast\('ℹ️ رسم هذه الزيارة مسجّل بجلسة/.test(OR) && !/if \(v\.session_id\) return '';/.test(OR), 'a visit is «charged» only while its session is in the log');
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
  ['chart ignores the file', rep('pp-dental.js', "    if (typeof orthSessionDrawn === 'function' && !orthSessionDrawn(s)) continue;   // M245: the ortho file says", '    // M245: the ortho file says')],
  ['months chip ignores the file', rep('pp-dental.js', "    if (typeof orthSessionDrawn === 'function' && !orthSessionDrawn(s)) continue;   // M245: same rule", '    // M245: same rule')],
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
  ['status vocabulary drifted', rep('migrations/245_ortho_cases.sql', "CHECK (status IN ('assessment', 'active', 'retention', 'finished', 'stopped')),", "CHECK (status IN ('assessment', 'active', 'retention', 'finished')),")],
  ['prefill from a planned session', rep('pp-ortho.js', "  if (done.length) { out.status = 'active'; out.started_on = start; }", "  out.status = 'active'; out.started_on = start;")],
  ['prefill counts follow-ups', rep('pp-ortho.js', 's && !s.tooth_num && !s.parent_id && N[s.type]', 's && !s.tooth_num && N[s.type]')],
  ['months off by the day', rep('pp-ortho.js', '  if (+b.slice(8, 10) < +a.slice(8, 10)) m -= 1;\n', '')],
  ['progress ignores the removal', rep('pp-ortho.js', 'var end = orthYmd(c.retention_on) || orthYmd(c.ended_on) || orthYmd(today);', 'var end = orthYmd(today);')],
  ['writes a session', rep('pp-ortho.js', "  orthAudit('patient.ortho_case', res.data, 'حالة ملف التقويم: '", "  await window.sb.from('ledger_sessions').update({ followup_state: 'closed' }).eq('patient_id', patientId);\n  orthAudit('patient.ortho_case', res.data, 'حالة ملف التقويم: '")],
  ['RLS without the patient check', rep('migrations/245_ortho_cases.sql', "\n                  AND EXISTS (SELECT 1 FROM public.patients p WHERE p.id = patient_id AND p.doctor_id = (SELECT auth.uid())));", ');')],
  ['anon grant left', rep('migrations/245_ortho_cases.sql', 'REVOKE ALL ON public.ortho_cases FROM anon;\n', '')],
  ['no subscription gate', rep('migrations/245_ortho_cases.sql', "SELECT public._sub_guard_table('public.ortho_cases');\n", '')],
  ['two open files allowed', rep('migrations/245_ortho_cases.sql', 'CREATE UNIQUE INDEX IF NOT EXISTS uq_ortho_cases_open', 'CREATE INDEX IF NOT EXISTS uq_ortho_cases_open')],
  ['end date free of the status', rep('migrations/245_ortho_cases.sql', "  CONSTRAINT ortho_cases_end_chk CHECK ((status IN ('finished', 'stopped')) = (ended_on IS NOT NULL)),\n", '')],
  ['retention without its removal day in the database', rep('migrations/245_ortho_cases.sql', "  CONSTRAINT ortho_cases_ret_chk CHECK (status <> 'retention' OR retention_on IS NOT NULL)\n", '')],
  ['active without a start in the database', rep('migrations/245_ortho_cases.sql', "  CONSTRAINT ortho_cases_start_chk CHECK (status NOT IN ('active', 'retention') OR started_on IS NOT NULL),\n", '')],
  ['a failed read shows «open a file»', rep('pp-ortho.js', '  _orthFailed = failed;\n', '  _orthFailed = false;\n')],
  ['a network failure read as a missing table', rep('pp-ortho.js', "return /^(42P01|PGRST205)$/.test(String(e.code || '')) || /schema cache|does not exist|Could not find the table/i.test(String(e.message || ''));", 'return true;')],
  ['ortho styles trapped in a phone media query', rep('patient-profile.css', "  .face-body{padding-bottom:72px;}   /* زرُّ الرسائل العائم لا يغطّي محرّرَ النقطة بآخر الصفحة */\n}\n", "  .face-body{padding-bottom:72px;}   /* زرُّ الرسائل العائم لا يغطّي محرّرَ النقطة بآخر الصفحة */\n")],
  /* ── ج2 ── */
  ['current wire = the oldest', rep('pp-ortho.js', "  for (var i = 0; i < L.length; i++) if (L[i][k]) return String(L[i][k]);\n  return '';", "  for (var i = L.length - 1; i >= 0; i--) if (L[i][k]) return String(L[i][k]);\n  return '';")],
  ['a repeated wire reads as new', rep('pp-ortho.js', "if (L[i][k]) return String(L[i][k]) !== String(v[k]);\n  return true;", "if (L[i][k]) return true;\n  return true;")],
  ['first wire not marked new', rep('pp-ortho.js', "if (L[i][k]) return String(L[i][k]) !== String(v[k]);\n  return true;", "if (L[i][k]) return String(L[i][k]) !== String(v[k]);\n  return false;")],
  ['visits oldest first', rep('pp-ortho.js', "    var x = orthYmd(a.visit_date) + '|' + String(a.created_at || ''), y = orthYmd(b.visit_date) + '|' + String(b.created_at || '');\n    return x < y ? 1 : (x > y ? -1 : 0);", "    var x = orthYmd(a.visit_date) + '|' + String(a.created_at || ''), y = orthYmd(b.visit_date) + '|' + String(b.created_at || '');\n    return x < y ? -1 : (x > y ? 1 : 0);")],
  ['custom wire lost from the track', rep('pp-ortho.js', "  order.forEach(function (w) { if (ORTH_WIRES.indexOf(w) < 0) out.push(", "  order.forEach(function (w) { if (false) out.push(")],
  ['track marks every wire used', rep('pp-ortho.js', "state: w === cur ? 'current' : (first[w] ? 'used' : 'none')", "state: w === cur ? 'current' : 'used'")],
  ['stopped elastics stay current', rep('pp-ortho.js', "if (L[i].elastics_set !== false) return Array.isArray(L[i].elastics) ? L[i].elastics : [];", "if (Array.isArray(L[i].elastics) && L[i].elastics.length) return L[i].elastics;")],
  ['next due in days not weeks', rep('pp-ortho.js', "orthAddDays(L[0].visit_date, +L[0].next_weeks * 7)", "orthAddDays(L[0].visit_date, +L[0].next_weeks)")],
  ['day arithmetic in local time', rep('pp-ortho.js', "d.setUTCDate(d.getUTCDate() + n);\n  return d.toISOString().slice(0, 10);", "d.setUTCDate(d.getUTCDate() + n + 1);\n  return d.toISOString().slice(0, 10);")],
  ['future visit accepted', rep('pp-ortho.js', "  if (today && date > orthYmd(today)) return { error: 'future' };\n", '')],
  ['empty visit accepted', rep('pp-ortho.js', "  if (!row.wire_u && !row.wire_l && mode === 'keep' && !row.done.length && !row.notes && !row.next_plan) return { error: 'empty' };\n", '')],
  ['25 hours accepted', rep('pp-ortho.js', "if (!/^\\d{1,2}$/.test(h) || +h < 1 || +h > 24) return undefined;", "if (!/^\\d{1,2}$/.test(h)) return undefined;")],
  ['unknown elastic side accepted', rep('pp-ortho.js', "  if (!ORTH_EL_KIND[e.kind] || !ORTH_EL_SIDE[e.side]) return undefined;", "  if (!ORTH_EL_KIND[e.kind]) return undefined;")],
  ['53 weeks accepted', rep('pp-ortho.js', "else if (!/^\\d{1,2}$/.test(w) || +w < 1 || +w > 52) bad = bad || 'weeks';", "else if (!/^\\d{1,2}$/.test(w) || +w < 1) bad = bad || 'weeks';")],
  ['unknown «done» key stored', rep('pp-ortho.js', "row.done = ORTH_DONE_KEYS.filter(function (k) { return (f.done || []).indexOf(k) > -1; });", "row.done = (f.done || []).slice();")],
  ['seventh elastics row accepted', rep('pp-ortho.js', "  if (els.length > ORTH_EL_MAX) bad = bad || 'elastic_many';\n", '')],
  ['elastic kinds drifted', rep('pp-ortho.js', "midline: 'مطاط الخط المتوسط', other: 'مطاط آخر' };", "midline: 'مطاط الخط المتوسط', zig: 'مطاط', other: 'مطاط آخر' };")],
  ['«done» vocabulary drifted', rep('migrations/308_ortho_components.sql', "'elastics', 'debond', 'retainer', 'retainer_check', 'records', 'emergency', 'screw', 'spring', 'trim', 'clasp_adjust']::text[]);", "'elastics', 'debond', 'retainer', 'retainer_check', 'records', 'emergency', 'screw', 'spring', 'trim']::text[]);")],
  ['planned follow-ups listed', rep('pp-ortho.js', "return s && s.parent_id && bases[s.parent_id] && (s.status || 'completed') === 'completed'; });", "return s && s.parent_id && bases[s.parent_id]; });")],
  ['visit RLS without the file check', rep('migrations/247_ortho_visits.sql', "\n                  AND EXISTS (SELECT 1 FROM public.ortho_cases c WHERE c.id = case_id AND c.doctor_id = (SELECT auth.uid()) AND c.patient_id = ortho_visits.patient_id)", '')],
  ['visit RLS without the doctor check', rep('migrations/247_ortho_visits.sql', "\n                  AND (provider_id IS NULL OR EXISTS (SELECT 1 FROM public.clinic_doctors d WHERE d.id = provider_id AND d.owner_id = (SELECT auth.uid()))));", ');')],
  ['visits survive their file', rep('migrations/247_ortho_visits.sql', "REFERENCES public.ortho_cases(id) ON DELETE CASCADE", "REFERENCES public.ortho_cases(id) ON DELETE SET NULL")],
  ['visits: anon grant left', rep('migrations/247_ortho_visits.sql', 'REVOKE ALL ON public.ortho_visits FROM anon;\n', '')],
  ['validator open to anon', rep('migrations/247_ortho_visits.sql', 'REVOKE ALL ON FUNCTION public._ortho_elastics_ok(jsonb) FROM PUBLIC, anon;\n', '')],
  ['a visit written as a follow-up session', rep('pp-ortho.js', "    res = await window.sb.from('ortho_visits').insert(out.row).select('*').single();", "    res = await window.sb.from('ledger_sessions').insert(out.row).select('*').single();")],
  ['visit added to a closed file', rep('pp-ortho.js', "  if (!editing && !orthIsOpen(c)) { showToast('⚠️ الملف مغلق — لا تُضاف إليه زيارات'); return; }\n", '')],
  ['visit save without the lock', rep('pp-ortho.js', 'async function _orthVisitSave_inner() {\n  if (orthLocked()) return;', 'async function _orthVisitSave_inner() {')],
  ['last visit moves backwards', rep('pp-ortho.js', "(!patient.last_visit || row.visit_date > patient.last_visit)", "(true)")],
  ['failed visits read shows zero visits', rep('pp-ortho.js', "if (!_orthVisitsMissing && !_orthMissing) { failed = true;", "if (false) { failed = true;")],
  ['visits not in the backup', rep('index.html', "  ['ortho_visits', 'doctor_id', 'زيارات التقويم'],   // M247 — بعد ملفاتها\n", '')],
  ['visits without live refresh', rep('patient-profile.html', ", { t: 'ortho_visits', filter: _pf }", '')],
  ['visit handler unregistered', rep('scripts/check-mirrors.js', "'orthVisitOpen', 'orthVisitSave', 'orthVisitDelete',", "'orthVisitOpen', 'orthVisitDelete',")],
  ['a visit text without English', rep('i18n-en.js', "    'مسار الأسلاك': 'Wire sequence',", '')],
  ['the delete sentence without its pattern', rep('i18n-en.js', "    [/^تُحذف الزيارة المسجّلة بتاريخ (.+) نهائياً\\.$/, 'The visit recorded on $1 is deleted permanently.']\n", '')],
  ['eleven reads as plural-few', rep('pp-ortho.js', "(n >= 3 && n <= 10 ? few : many)", "(n >= 3 ? few : many)")],
  ['file loaded after the chart', rep('patient-profile.html', "    (async function(){ if (typeof orthLoad === 'function') await orthLoad(); })(),", '')],
  ['no live refresh', rep('patient-profile.html', ", { t: 'ortho_cases', filter: _pf }", '')],
  ['not in the backup', rep('index.html', "  ['ortho_cases', 'doctor_id', 'ملفات التقويم'],   // M245\n", '')],
  ['audit action invisible', rep('audit-log.html', "patient: ['patient', ", 'patient: [')],
  ['save without the lock', rep('pp-ortho.js', 'async function _orthDxSave_inner() {\n  if (orthLocked()) return;', 'async function _orthDxSave_inner() {')],
  ['delete without the lock', rep('pp-ortho.js', 'async function _orthCaseDelete_inner() {\n  if (orthLocked()) return;', 'async function _orthCaseDelete_inner() {')],
  ['lock ignores read-only', rep('pp-ortho.js', '  if (window.SyDentSub && window.SyDentSub.blockReadOnly && window.SyDentSub.blockReadOnly()) return true;   /* M141-ب */\n  if (window.__historyMode) { showToast(\'🕰️ عرض تاريخي للقراءة فقط — أنهِ العرض للتعديل\'); return true; }\n  if (window.SyDentLock && window.SyDentLock.isDoctorAccountInactive && window.SyDentLock.isDoctorAccountInactive()) {\n    showToast(\'🔒 حسابك غير نشط — لا يمكن تعديل ملف التقويم\');', '  if (window.__historyMode) { showToast(\'🕰️ عرض تاريخي للقراءة فقط — أنهِ العرض للتعديل\'); return true; }\n  if (window.SyDentLock && window.SyDentLock.isDoctorAccountInactive && window.SyDentLock.isDoctorAccountInactive()) {\n    showToast(\'🔒 حسابك غير نشط — لا يمكن تعديل ملف التقويم\');')],
  ['update not scoped to the owner', rep('pp-ortho.js', "update(out.row).eq('id', _orthEditId).eq('doctor_id', currentUser.id)", "update(out.row).eq('id', _orthEditId)")],
  ['silent empty delete', rep('pp-ortho.js', 'if (res.error || !res.data || !res.data.length)', 'if (res.error)')],
  ['handler unregistered', rep('scripts/check-mirrors.js', "'orthDxOpen', 'orthDxSave', 'orthCaseDelete',", "'orthDxOpen', 'orthCaseDelete',")],
  ['not cache-busted', rep('scripts/cache-bust.sh', 'pp-followup\\.js|pp-ortho\\.js|', 'pp-followup\\.js|')],
  ['a text without English', rep('i18n-en.js', "    'حُفظ التشخيص': 'Diagnosis saved',\n", '')],
  ['months word reads «Month»', rep('pp-ortho.js', "<span data-en=\"' + (+n === 1 ? 'month' : 'months') + '\">' + orthCountWord(n, 'شهر'", "<span>' + orthCountWord(n, 'شهر'")],
  ['tab reads as the calendar', rep('patient-profile.html', 'id="tabBtnOrtho" data-en="Orthodontics"', 'id="tabBtnOrtho"')],
  /* ── ج3 ── */
  ['next wire crosses materials', rep('pp-ortho.js', "  return (nx && nx.split(' ')[0] === String(cur).split(' ')[0]) ? nx : '';", "  return nx;")],
  ['no first wire suggested', rep('pp-ortho.js', "  if (!cur) return ORTH_WIRES[0];\n  var i = ORTH_WIRES.indexOf(String(cur)), nx", "  if (!cur) return '';\n  var i = ORTH_WIRES.indexOf(String(cur)), nx")],
  ['next wire skips one', rep('pp-ortho.js', "nx = i > -1 ? (ORTH_WIRES[i + 1] || '') : '';", "nx = i > -1 ? (ORTH_WIRES[i + 2] || '') : '';")],
  ['class II and III swapped', rep('pp-ortho.js', "    else if (l - u >= 2) kind = 'class2';\n    else if (u - l >= 2) kind = 'class3';", "    else if (l - u >= 2) kind = 'class3';\n    else if (u - l >= 2) kind = 'class2';")],
  ['elastic class read from the tap order', rep('pp-ortho.js', "    var u = (a === 'U' ? +from : +to) % 10, l = (a === 'U' ? +to : +from) % 10;", "    var u = +from % 10, l = +to % 10;")],
  ['molars vertical not cross', rep('pp-ortho.js', "    else kind = (u >= 6 && l >= 6) ? 'cross' : 'vertical';", "    else kind = 'vertical';")],
  ['cross-midline elastic not midline', rep('pp-ortho.js', "    if (sa !== sb) kind = 'midline';\n    else if (l - u >= 2)", "    if (false) kind = 'midline';\n    else if (l - u >= 2)")],
  ['elastic side always right', rep('pp-ortho.js', "side = sa === sb ? sa : 'anterior', kind = 'other';", "side = 'right', kind = 'other';")],
  ['same-arch elastic named class II', rep('pp-ortho.js', "side = sa === sb ? sa : 'anterior', kind = 'other';", "side = sa === sb ? sa : 'anterior', kind = 'class2';")],
  ['elastic on the same tooth', rep('pp-ortho.js', "  if (!a || !b || !orthToothOk(from) || !orthToothOk(to) || +from === +to) return null;", "  if (!a || !b || !orthToothOk(from) || !orthToothOk(to)) return null;")],
  ['elastic on a tooth that is not permanent', rep('pp-ortho.js', "  if (!a || !b || !orthToothOk(from) || !orthToothOk(to) || +from === +to) return null;", "  if (+from === +to) return null;")],
  ['same pair never removes', rep('pp-ortho.js', "  if (at > -1) { out.splice(at, 1); return { els: out }; }", "  if (false) { out.splice(at, 1); return { els: out }; }")],
  ['pair matched in one order only', rep('pp-ortho.js', "Math.min(+e.from, +e.to) === Math.min(+from, +to) && Math.max(+e.from, +e.to) === Math.max(+from, +to)) at = i; });", "+e.from === +from && +e.to === +to) at = i; });")],
  ['seventh quick elastic accepted', rep('pp-ortho.js', "  if (out.length >= ORTH_EL_MAX) return { els: out, error: 'elastic_many' };\n", '')],
  ['toggle edits the given list', rep('pp-ortho.js', "  var g = orthQvElGuess(from, to), out = (els || []).slice(), at = -1;", "  var g = orthQvElGuess(from, to), out = (els || []), at = -1;")],
  ['untouched elastics rewritten', rep('pp-ortho.js', "  if (norm(base) === norm(els)) return 'keep';\n", '')],
  ['removed elastics kept', rep('pp-ortho.js', "  return (els || []).length ? 'set' : 'stop';\n}", "  return (els || []).length ? 'set' : 'keep';\n}")],
  ['elastic kind change unseen', rep('pp-ortho.js', "return [e.kind, e.side, e.size || '',", "return [e.side, e.size || '',")],
  ['elastic teeth change unseen', rep('pp-ortho.js', "e.from == null ? '' : +e.from, e.to == null ? '' : +e.to]; })); };", "e.from == null ? '' : +e.from]; })); };")],
  ['wire change never ticked', rep('pp-ortho.js', "  if (changed && i < 0) d.done.push('wire_change'); else if (!changed && i > -1) d.done.splice(i, 1);", "  if (!changed && i > -1) d.done.splice(i, 1);")],
  ['wire change stays ticked', rep('pp-ortho.js', "  if (changed && i < 0) d.done.push('wire_change'); else if (!changed && i > -1) d.done.splice(i, 1);", "  if (changed && i < 0) d.done.push('wire_change');")],
  ['same wire counts as a change', rep('pp-ortho.js', "return !!d.wire[a] && d.wire[a] !== ((cur && cur[a]) || ''); }), i = d.done.indexOf('wire_change');", "return !!d.wire[a]; }), i = d.done.indexOf('wire_change');")],
  ['quick form sends the list on keep', rep('pp-ortho.js', "elastics_mode: mode, elastics: mode === 'set' ? d.els : [],\n    done: d.done.slice(),", "elastics_mode: mode, elastics: d.els,\n    done: d.done.slice(),")],
  ['quick form always keeps elastics', rep('pp-ortho.js', "  var mode = orthQvElMode(d.base, d.els);\n  return { visit_date: today,", "  var mode = 'keep';\n  return { visit_date: today,")],
  ['quick form drops the next visit', rep('pp-ortho.js', "next_weeks: d.weeks == null ? '' : d.weeks, next_plan: '', notes: '' };", "next_weeks: '', next_plan: '', notes: '' };")],
  ['quick form drops the provider', rep('pp-ortho.js', "  return { visit_date: today, provider_id: providerId || null, wire_u: d.wire.U || '',", "  return { visit_date: today, provider_id: null, wire_u: d.wire.U || '',")],
  ['quick form swaps the arches', rep('pp-ortho.js', "wire_u: d.wire.U || '', wire_l: d.wire.L || '', elastics_mode: mode,", "wire_u: d.wire.L || '', wire_l: d.wire.U || '', elastics_mode: mode,")],
  ['carried elastic loses its hours', rep('pp-ortho.js', " if (e.hours != null && e.hours !== '') o.hours = e.hours;", "")],
  ['quick save skips the read-only guard', rep('pp-ortho.js', "async function _orthQvSave_inner() {\n  if (orthLocked()) return;", "async function _orthQvSave_inner() {")],
  ['quick open skips the read-only guard', rep('pp-ortho.js', "function orthQvOpen() {\n  if (orthLocked()) return;", "function orthQvOpen() {")],
  ['gate drops a mutant scenario', rep('scripts/validate.sh', "--self-test quick | tail -1'", "--self-test | tail -1'")],
  ['gate runs a scenario twice', rep('scripts/validate.sh', "--self-test removable missing | tail -1'", "--self-test removable missing chart | tail -1'")],
  ['gate forgets one scenario', rep('scripts/validate.sh', " plan chart reload guard looks ", " plan reload guard looks ")],
  ['split on a one-arch file', rep('pp-ortho.js', "  return !!(c && c.arches === 'both' && c.appliance && c.appliance_l && Object.prototype.hasOwnProperty.call(ORTH_APPLIANCE, String(c.appliance_l)) && c.appliance_l !== c.appliance);", '  return !!(c && c.appliance && c.appliance_l && Object.prototype.hasOwnProperty.call(ORTH_APPLIANCE, String(c.appliance_l)) && c.appliance_l !== c.appliance);')],
  ['split without a file appliance', rep('pp-ortho.js', "  return !!(c && c.arches === 'both' && c.appliance && c.appliance_l && Object.prototype.hasOwnProperty.call(ORTH_APPLIANCE, String(c.appliance_l)) && c.appliance_l !== c.appliance);", "  return !!(c && c.arches === 'both' && c.appliance_l && Object.prototype.hasOwnProperty.call(ORTH_APPLIANCE, String(c.appliance_l)) && c.appliance_l !== c.appliance);")],
  ['split with the same appliance twice', rep('pp-ortho.js', "  return !!(c && c.arches === 'both' && c.appliance && c.appliance_l && Object.prototype.hasOwnProperty.call(ORTH_APPLIANCE, String(c.appliance_l)) && c.appliance_l !== c.appliance);", "  return !!(c && c.arches === 'both' && c.appliance && c.appliance_l && Object.prototype.hasOwnProperty.call(ORTH_APPLIANCE, String(c.appliance_l)));")],
  ['split with an unknown lower appliance', rep('pp-ortho.js', "  return !!(c && c.arches === 'both' && c.appliance && c.appliance_l && Object.prototype.hasOwnProperty.call(ORTH_APPLIANCE, String(c.appliance_l)) && c.appliance_l !== c.appliance);", "  return !!(c && c.arches === 'both' && c.appliance && c.appliance_l && true && c.appliance_l !== c.appliance);")],
  ['split vocabulary looked up through the prototype', rep('pp-ortho.js', "  return !!(c && c.arches === 'both' && c.appliance && c.appliance_l && Object.prototype.hasOwnProperty.call(ORTH_APPLIANCE, String(c.appliance_l)) && c.appliance_l !== c.appliance);", "  return !!(c && c.arches === 'both' && c.appliance && c.appliance_l && ORTH_APPLIANCE[c.appliance_l] && c.appliance_l !== c.appliance);")],
  ['one-appliance file copied into a view', rep('pp-ortho.js', '  if (!orthSplit(c)) return c;\n  var v = {}, k;', '  if (!c) return c;\n  var v = {}, k;')],
  ['lower view keeps the upper appliance', rep('pp-ortho.js', "  if (arch === 'L') { v.appliance = c.appliance_l; v.components = c.components_l;", "  if (arch === 'L') { v.components = c.components_l;")],
  ['lower view reads the upper parts', rep('pp-ortho.js', "  if (arch === 'L') { v.appliance = c.appliance_l; v.components = c.components_l;", "  if (arch === 'L') { v.appliance = c.appliance_l;")],
  ['lower view spans both arches', rep('pp-ortho.js', "v.arches = 'lower'; v.__col = 'components_l'; }", "v.__col = 'components_l'; }")],
  ['upper view spans both arches', rep('pp-ortho.js', "  else { v.arches = 'upper'; v.__col = 'components'; }", "  else { v.__col = 'components'; }")],
  ['lower view saved into the upper column', rep('pp-ortho.js', "v.arches = 'lower'; v.__col = 'components_l'; }", "v.arches = 'lower'; v.__col = 'components'; }")],
  ['view still split (reads itself again)', rep('pp-ortho.js', '  v.appliance_l = null; v.components_l = null; v.appliance_note_l = null;\n  return v;', '  return v;')],
  ['split file gives one view', rep('pp-ortho.js', "function orthArchCases(c) { return orthSplit(c) ? [orthArchCase(c, 'U'), orthArchCase(c, 'L')] : (c ? [c] : []); }", 'function orthArchCases(c) { return c ? [c] : []; }')],
  ['bracket arches ignore the arch appliance', rep('pp-ortho.js', 'function orthBrArches(c) { return orthArchKeys(c).filter(function (a) { return orthHasBrackets(orthArchCase(c, a)); }); }', 'function orthBrArches(c) { return orthArchKeys(c).filter(function (a) { return orthHasBrackets(c); }); }')],
  ['bracket arches include the untreated arch', rep('pp-ortho.js', 'function orthBrArches(c) { return orthArchKeys(c).filter(function (a) { return orthHasBrackets(orthArchCase(c, a)); }); }', "function orthBrArches(c) { return ['U', 'L'].filter(function (a) { return orthHasBrackets(orthArchCase(c, a)); }); }")],
  ['chart draws both arches by the file appliance', rep('pp-ortho.js', '  c = orthArchCase(c, arch);   /* ج4: جهازُ هذا الفك */\n', '')],
  ['part groups: wired arch gets a group', rep('pp-ortho.js', 'return orthArchCases(c).filter(function (v) { return !!orthPartKind(v); }).map(', 'return orthArchCases(c).map(')],
  ['part groups: one column for both', rep('pp-ortho.js', "return { col: v.__col || 'components', kind: orthPartKind(v), arches: orthArchKeys(v), view: v }; });", "return { col: 'components', kind: orthPartKind(v), arches: orthArchKeys(v), view: v }; });")],
  ['part groups: arches of the whole file', rep('pp-ortho.js', "return { col: v.__col || 'components', kind: orthPartKind(v), arches: orthArchKeys(v), view: v }; });", "return { col: v.__col || 'components', kind: orthPartKind(v), arches: orthArchKeys(c), view: v }; });")],
  ['done chips read the file appliance only', rep('pp-ortho.js', '  var vs = orthArchCases(c); if (!vs.length) vs = [c];', '  var vs = [c];')],
  ['done chips need every arch to agree', rep('pp-ortho.js', '    return vs.some(function (v) { return orthDoneKeyOn(v, k); });', '    return vs.every(function (v) { return orthDoneKeyOn(v, k); });')],
  ['appliance name: lower not shown', rep('pp-ortho.js', "  return orthSplit(c) ? [{ arch: 'U', key: c.appliance, note: c.appliance_note || '' }, { arch: 'L', key: c.appliance_l, note: c.appliance_note_l || '' }] : [{", "  return [{")],
  ['case form: lower written on a one-arch file', rep('pp-ortho.js', "  return (arches === 'both' && appliance && lower && Object.prototype.hasOwnProperty.call(ORTH_APPLIANCE, lower) && lower !== appliance) ? lower : null;", '  return (appliance && lower && Object.prototype.hasOwnProperty.call(ORTH_APPLIANCE, lower) && lower !== appliance) ? lower : null;')],
  ['case form: lower written without a file appliance', rep('pp-ortho.js', "  return (arches === 'both' && appliance && lower && Object.prototype.hasOwnProperty.call(ORTH_APPLIANCE, lower) && lower !== appliance) ? lower : null;", "  return (arches === 'both' && lower && Object.prototype.hasOwnProperty.call(ORTH_APPLIANCE, lower) && lower !== appliance) ? lower : null;")],
  ['case form: lower equal to the file appliance written', rep('pp-ortho.js', "  return (arches === 'both' && appliance && lower && Object.prototype.hasOwnProperty.call(ORTH_APPLIANCE, lower) && lower !== appliance) ? lower : null;", "  return (arches === 'both' && appliance && lower && Object.prototype.hasOwnProperty.call(ORTH_APPLIANCE, lower)) ? lower : null;")],
  ['case form: unknown lower appliance written', rep('pp-ortho.js', "  return (arches === 'both' && appliance && lower && Object.prototype.hasOwnProperty.call(ORTH_APPLIANCE, lower) && lower !== appliance) ? lower : null;", "  return (arches === 'both' && appliance && lower && lower !== appliance) ? lower : null;")],
  ['case form: lower appliance not saved', rep('pp-ortho.js', "appliance: appliance, appliance_l: lower, appliance_note", 'appliance: appliance, appliance_note')],
  ['chart bracket by the file appliance', rep('pp-ortho.js', '  if (!c || !orthPartToothOk(num) || !orthHasBrackets(orthArchCase(c, orthToothArch(num)))) return null;', '  if (!c || !orthPartToothOk(num) || !orthHasBrackets(c)) return null;')],
  ['chart parts by the file appliance', rep('pp-ortho.js', 'var av = orthArchCase(c, arch); kind = orthPartKind(av);', 'var av = c; kind = orthPartKind(av);')],
  ['chart name by the file appliance', rep('pp-ortho.js', "  var split = orthSplit(c0), c = orthArchCase(c0, isUpper ? 'U' : 'L');", '  var split = orthSplit(c0), c = c0;')],
  ['split: any session names both arches', rep('pp-ortho.js', "    if (covers && split && !s.quadrant && !s.arch && !orthTrFits(t, c.appliance)) covers = false;\n", '')],
  ['split: a session on its arch loses its name', rep('pp-ortho.js', "    if (covers && split && !s.quadrant && !s.arch && !orthTrFits(t, c.appliance)) covers = false;", "    if (covers && split && !orthTrFits(t, c.appliance)) covers = false;")],
  ['brackets and parts edited together', rep('pp-ortho.js', '  if (_orthPartDraft || !orthBrArches(c).length) return;   /* ج4: تعديلُ مكوّناتٍ قائم، أو لا فكَّ يحمل حاصرات */\n', '')],
  ['parts edited over a bracket draft', rep('pp-ortho.js', '  if (_orthBrDraft) return;   /* ج4: تعديلُ حاصراتٍ قائم */\n', '')],
  ['parts tap reaches the other arch', rep('pp-ortho.js', '  var g = orthPartLive(); if (!g || g.arches.indexOf(orthToothArch(n)) < 0) return;', '  var g = orthPartLive(); if (!g) return;')],
  ['parts draft loses its column', rep('pp-ortho.js', 'extras: st.extras.slice(), col: g.col }; _orthPartDraftId = c.id;', 'extras: st.extras.slice() }; _orthPartDraftId = c.id;')],
  ['fallen brackets counted on every arch', rep('pp-ortho.js', '  var n = orthBrCount(c.brackets, bra, orthSlots());', '  var n = orthBrCount(c.brackets, orthArchKeys(c), orthSlots());')],
  ['M310 vocabulary drifted', rep('migrations/310_ortho_appliance_lower.sql', "('fixed_metal', 'fixed_ceramic', 'self_ligating', 'lingual', 'removable', 'functional', 'expander', 'aligners', 'other'));", "('fixed_metal', 'fixed_ceramic', 'self_ligating', 'lingual', 'removable', 'functional', 'expander', 'aligners'));")],
  ['M310 cross-column rule', rep('migrations/310_ortho_appliance_lower.sql', 'CHECK (appliance_l IS NULL OR appliance_l IN', "CHECK (appliance_l IS NULL OR arches = 'both' AND appliance_l IN")],
  ['M310 lower parts unvalidated', rep('migrations/310_ortho_appliance_lower.sql', 'CHECK (public._ortho_components_ok(components_l));', 'CHECK (components_l IS NOT NULL);')],
  ['M310 lower parts nullable', rep('migrations/310_ortho_appliance_lower.sql', "ADD COLUMN IF NOT EXISTS components_l JSONB NOT NULL DEFAULT '{}'::jsonb;", 'ADD COLUMN IF NOT EXISTS components_l JSONB;')],
  ['M310 not in the bootstrap plan', rep('scripts/db-bootstrap.py', "    'migrations/310_ortho_appliance_lower.sql',", "    # 'migrations/310_ortho_appliance_lower.sql',")],
  ['lingual look on the whole drawing', rep('patient-profile.css', '.orth-app-svg .orth-app-wire.lg{stroke-dasharray:7 5;}', '.orth-app-svg.lingual .orth-app-wire{stroke-dasharray:7 5;}')],
  ['M311 limit drifted', rep('migrations/311_ortho_appliance_note_lower.sql', 'char_length(appliance_note_l) <= 120);', 'char_length(appliance_note_l) <= 200);')],
  ['M311 cross-column rule', rep('migrations/311_ortho_appliance_note_lower.sql', 'CHECK (appliance_note_l IS NULL OR char_length', 'CHECK (appliance_note_l IS NULL OR appliance_l IS NOT NULL AND char_length')],
  ['M311 not in the bootstrap plan', rep('scripts/db-bootstrap.py', "    'migrations/311_ortho_appliance_note_lower.sql',", "    # 'migrations/311_ortho_appliance_note_lower.sql',")],
  ['lower details kept without a lower appliance', rep('pp-ortho.js', "  return (applianceL && note) ? note : null;", "  return note ? note : null;")],
  ['lower details not cleaned', rep('pp-ortho.js', "  note = String(note == null ? '' : note).replace(/\\s+/g, ' ').trim();\n  return (applianceL && note)", "  note = String(note == null ? '' : note);\n  return (applianceL && note)")],
  ['lower details not written', rep('pp-ortho.js', "appliance_note: note || null, appliance_note_l: noteL };", "appliance_note: note || null };")],
  ['long lower details reach the database', rep('pp-ortho.js', "  if (noteL && noteL.length > ORTH_NOTE_MAX) { showToast('⚠️ النص طويل — اختصره'); return; }\n", '')],
  ['leftover lower details shown', rep('pp-ortho.js', "{ arch: '', key: c.appliance, note: c.appliance_note || '' }];", "{ arch: '', key: c.appliance, note: c.appliance_note || c.appliance_note_l || '' }];")],
  ['lower appliance shows the file details', rep('pp-ortho.js', "{ arch: 'L', key: c.appliance_l, note: c.appliance_note_l || '' }", "{ arch: 'L', key: c.appliance_l, note: c.appliance_note || '' }")],
  ['lower view keeps the upper details', rep('pp-ortho.js', " v.appliance_note = c.appliance_note_l || null; v.arches = 'lower';", " v.arches = 'lower';")],
  ['summary drops the details', rep('pp-ortho.js', "        + (p.note ? ' <span class=\"orth-sub orth-app-note\" data-i18n-skip>' + orthEsc(p.note) + '</span>' : '') + (i < all.length - 1", "        + (i < all.length - 1")],
  ['summary line breaks inside the details', rep('patient-profile.css', '.orth-app-part,.orth-app-note{display:inline-block;max-width:100%;}', '.orth-app-part,.orth-app-note{display:inline;}')],
  ['lower details field always shown', rep('patient-profile.html', '<div class="form-group" id="orthCaseApplianceNoteLGroup" style="display:none;">', '<div class="form-group" id="orthCaseApplianceNoteLGroup">')],
  ['lower details field never appears', rep('pp-ortho.js', "    if (ng) ng.style.display = l.value ? '' : 'none';", "    if (ng) ng.style.display = 'none';")],
  ['form opens with a leftover lower text', rep('pp-ortho.js', "  if (nl) nl.value = (c && orthSplit(c) && c.appliance_note_l) || '';", "  if (nl) nl.value = (c && c.appliance_note_l) || '';")],
  ['wire track for a wireless arch', rep('pp-ortho.js', "  return orthArchKeys(c).filter(function (a) { return br.indexOf(a) > -1 || !!orthCurrentWire(vs, a); });", "  return orthArchKeys(c);")],
  ['wire track hides recorded history', rep('pp-ortho.js', "  return orthArchKeys(c).filter(function (a) { return br.indexOf(a) > -1 || !!orthCurrentWire(vs, a); });", "  return br;")],
  ['wire tile for a wireless arch', rep('pp-ortho.js', "  orthBrArches(c).forEach(function (a) {   /* فكٌّ بجهازٍ بلا سلك", "  orthArchKeys(c).forEach(function (a) {   /* فكٌّ بجهازٍ بلا سلك")],
  ['wire hint for a wireless file', rep('pp-ortho.js', "' + (orthBrArches(c).length ? 'سجّل في كل زيارة السلك والمطاط وما تمّ — يظهر مسار الأسلاك تلقائياً.' : 'سجّل في كل زيارة ما تمّ وموعد الزيارة القادمة.') + '", 'سجّل في كل زيارة السلك والمطاط وما تمّ — يظهر مسار الأسلاك تلقائياً.')],
  ['new hint untranslated', rep('i18n-en.js', "    'سجّل في كل زيارة ما تمّ وموعد الزيارة القادمة.': 'Record what was done and the next appointment at each visit.',\n", '')],
  ['lower details label untranslated', rep('i18n-en.js', "    'تفاصيل جهاز الفك السفلي (اختياري)': 'Lower-arch appliance details (optional)',\n", '')],
  ['empty wire track box', rep('pp-ortho.js', "  if (ta.length) h += '<div class=\"orth-box orth-tracks\">", "  h += '<div class=\"orth-box orth-tracks\">")],
  ['appliance tab wire of a wireless arch', rep('pp-ortho.js', "  brA.forEach(function (a) {\n    var w = _orthVisitsMissing", "  orthArchKeys(c).forEach(function (a) {\n    var w = _orthVisitsMissing")],
  ['print wire of a wireless arch', rep('pp-ortho.js', "    orthBrArches(c).forEach(function (a) { var w = orthCurrentWire(vs, a); if (w) cur.push(", "    arches.forEach(function (a) { var w = orthCurrentWire(vs, a); if (w) cur.push(")],
  ['key wins over the name', rep('pp-ortho.js', "function orthTrKind(t) { return orthTrKindOf(t && t.name) || orthTrKindOf(t && t.id) || 'fixed'; }", "function orthTrKind(t) { return orthTrKindOf(t && t.id) || orthTrKindOf(t && t.name) || 'fixed'; }")],
  ['key ignored', rep('pp-ortho.js', "function orthTrKind(t) { return orthTrKindOf(t && t.name) || orthTrKindOf(t && t.id) || 'fixed'; }", "function orthTrKind(t) { return orthTrKindOf(t && t.name) || 'fixed'; }")],
  ['«ثابت شفاف» read as aligners', rep('pp-ortho.js', "  if (/ثابت|fixed|خزف|سيراميك|ceramic|معدن|metal|حاصر|brace/i.test(s)) return 'fixed';\n", '')],
  ['fixed expander read as fixed', rep('pp-ortho.js', "  if (/موس[ّ]?ع|توسيع|expan/i.test(s)) return 'expander';\n", '')],
  ['aligners name read as fixed', rep('pp-ortho.js', "  if (/شفاف|aligner|invisalign/i.test(s)) return 'aligners';\n", '')],
  ['functional refuses a removable name', rep('pp-ortho.js', "  if (appliance === 'functional') return k === 'functional' || k === 'removable';", "  if (appliance === 'functional') return k === 'functional';")],
  ['lingual takes a fixed name', rep('pp-ortho.js', "  if (appliance === 'lingual' || appliance === 'expander' ||", "  if (appliance === 'expander' ||")],
  ['split name by wire family only', rep('pp-ortho.js', "    if (covers && split && !s.quadrant && !s.arch && !orthTrFits(t, c.appliance)) covers = false;", "    if (covers && split && !s.quadrant && !s.arch && (orthTrKind(t) === 'removable') !== (app === 'removable')) covers = false;")],
  ['list name of another kind', rep('pp-ortho.js', "      if (orthTrFits(t, c.appliance)) base = t;", "      if ((orthTrKind(t) === 'removable') === (app === 'removable')) base = t;")],
  ['one-appliance session filtered by kind', rep('pp-ortho.js', "    if (covers && split && !s.quadrant && !s.arch && !orthTrFits(t, c.appliance)) covers = false;", "    if (covers && !s.quadrant && !s.arch && !orthTrFits(t, c.appliance)) covers = false;")],
  ['lower field always shown', rep('patient-profile.html', '<div class="form-row" id="orthCaseApplianceLGroup" style="display:none;">', '<div class="form-row" id="orthCaseApplianceLGroup">')],
  ['hidden lower field keeps its value', rep('pp-ortho.js', "    if (!show || l.value === ap.value) l.value = '';", "    if (l.value === ap.value) l.value = '';")],
  ['parts drawn for another appliance type', rep('pp-ortho.js', "function orthPartKind(c) { return (c && orthPartSpec(c.appliance)) ? c.appliance : ''; }", "function orthPartKind(c) { return c ? c.appliance : ''; }")],
  ['kind looked up through the prototype', rep('pp-ortho.js', "return Object.prototype.hasOwnProperty.call(ORTH_PART_KIND, String(kind)) ? ORTH_PART_KIND[kind] : null; }", "return ORTH_PART_KIND[kind] || null; }")],
  ['default without the labial bow', rep('pp-ortho.js', "(kind === 'functional' ? ['bow_u', 'blocks'] : ['bow_u', 'bow_l']);", "(kind === 'functional' ? ['bow_u', 'blocks'] : []);")],
  ['functional default without its blocks', rep('pp-ortho.js', "(kind === 'functional' ? ['bow_u', 'blocks'] : ['bow_u', 'bow_l']);", "(kind === 'functional' ? ['bow_u'] : ['bow_u', 'bow_l']);")],
  ['expander default without its screw', rep('pp-ortho.js', "var want = kind === 'expander' ? ['screw_u', 'screw_l'] :", "var want = kind === 'expander' ? [] :")],
  ['expander default clasps instead of bands', rep('pp-ortho.js', "if (t) out.teeth[String(t)] = kind === 'expander' ? 'band' : 'adams';", "if (t) out.teeth[String(t)] = 'adams';")],
  ['expander band left on an implant', rep('pp-ortho.js', "        if (t || !orthPartStands(slots, k) || (kind === 'expander' && orthSlot(slots, k))) return;", "        if (t || !orthPartStands(slots, k)) return;")],
  ['aligners get default parts', rep('pp-ortho.js', "  if (!orthPartSpec(kind) || kind === 'aligners') return out;", "  if (!orthPartSpec(kind)) return out;")],
  ['default bow on an untreated arch', rep('pp-ortho.js', "  out.extras = orthPartExtras(kind, ar).filter(function (k) { return want.indexOf(k) > -1; });", "  out.extras = want;")],
  ['default clasp on a gone molar', rep('pp-ortho.js', "        if (t || !orthPartStands(slots, k) || (kind === 'expander' && orthSlot(slots, k))) return;", "        if (t || (kind === 'expander' && orthSlot(slots, k))) return;")],
  ['default clasp moves off an implant', rep('pp-ortho.js', "        if (t || !orthPartStands(slots, k) || (kind === 'expander' && orthSlot(slots, k))) return;", "        if (t || !orthPartStands(slots, k) || orthSlot(slots, k)) return;")],
  ['clean keeps a part of another appliance', rep('pp-ortho.js', "    if (v && tools.indexOf(v) > -1 && ar.indexOf(orthToothArch(n)) > -1 && orthPartStands(slots, n)) out.teeth[String(n)] = v;", "    if (v && ORTH_PART[v] && ar.indexOf(orthToothArch(n)) > -1 && orthPartStands(slots, n)) out.teeth[String(n)] = v;")],
  ['clean keeps the untreated arch', rep('pp-ortho.js', "    if (v && tools.indexOf(v) > -1 && ar.indexOf(orthToothArch(n)) > -1 && orthPartStands(slots, n)) out.teeth[String(n)] = v;", "    if (v && tools.indexOf(v) > -1 && orthPartStands(slots, n)) out.teeth[String(n)] = v;")],
  ['clean keeps a gone tooth', rep('pp-ortho.js', "    if (v && tools.indexOf(v) > -1 && ar.indexOf(orthToothArch(n)) > -1 && orthPartStands(slots, n)) out.teeth[String(n)] = v;", '    if (v && tools.indexOf(v) > -1 && ar.indexOf(orthToothArch(n)) > -1) out.teeth[String(n)] = v;')],
  ['clean keeps extras of the untreated arch', rep('pp-ortho.js', "  out.extras = orthPartExtras(kind, ar).filter(function (k) { return x.indexOf(k) > -1; });\n  return out;", "  out.extras = orthPartExtras(kind, ['U', 'L']).filter(function (k) { return x.indexOf(k) > -1; });\n  return out;")],
  ['clean keeps extras of another appliance', rep('pp-ortho.js', "  out.extras = orthPartExtras(kind, ar).filter(function (k) { return x.indexOf(k) > -1; });\n  return out;", "  out.extras = ORTH_PART_X_ORDER.filter(function (k) { return x.indexOf(k) > -1 && (!ORTH_PART_X_ARCH[k] || ar.indexOf(ORTH_PART_X_ARCH[k]) > -1); });\n  return out;")],
  ['tap places a part of another appliance', rep('pp-ortho.js', "  if (!draft || orthPartTools(draft.kind).indexOf(tool) < 0 || !orthPartToothOk(n)) return draft;", "  if (!draft || !ORTH_PART[tool] || !orthPartToothOk(n)) return draft;")],
  ['extra of another appliance toggled', rep('pp-ortho.js', "  if (!draft || !orthPartSpec(draft.kind) || orthPartSpec(draft.kind).extras.indexOf(k) < 0) return draft;", "  if (!draft || !ORTH_PART_X[k]) return draft;")],
  ['expander without its own done keys', rep('pp-ortho.js', "  if (c && c.appliance === 'expander' && ORTH_DONE_EXPANDER.indexOf(k) > -1) return true;   /* ج2: تطويق · تفعيل البرغي · فكّ الجهاز */\n", "")],
  ['expander named after the removable treatment', rep('pp-ortho.js', "  if (appliance === 'lingual' || appliance === 'expander' || appliance === 'aligners' || appliance === 'removable') return k === appliance;\n  if (appliance === 'functional') return", "  if (appliance === 'lingual' || appliance === 'aligners' || appliance === 'removable') return k === appliance;\n  if (appliance === 'functional' || appliance === 'expander') return")],
  ['aligners named after the removable treatment', rep('pp-ortho.js', "  if (appliance === 'lingual' || appliance === 'expander' || appliance === 'aligners' || appliance === 'removable') return k === appliance;\n  if (appliance === 'functional') return", "  if (appliance === 'lingual' || appliance === 'expander' || appliance === 'removable') return k === appliance;\n  if (appliance === 'functional' || appliance === 'aligners') return")],
  ['lingual not flagged', rep('pp-ortho.js', "out.__orthLingual = (c.appliance === 'lingual');", "out.__orthLingual = false;")],
  ['state trusts another type', rep('pp-ortho.js', "  if (kind && st && typeof st === 'object' && st.kind === kind) {", "  if (kind && st && typeof st === 'object' && st.kind) {")],
  ['state loses the custom flag', rep('pp-ortho.js', "out = orthPartClean(st, kind, arches, slots); out.custom = true; return out; }", "out = orthPartClean(st, kind, arches, slots); out.custom = false; return out; }")],
  ['payload stores the default', rep('pp-ortho.js', "  return orthPartSame(st, orthPartDefault(kind, arches, slots)) ? {} : st;", "  return st;")],
  ['payload drops a real edit', rep('pp-ortho.js', "  return orthPartSame(st, orthPartDefault(kind, arches, slots)) ? {} : st;", "  return {};")],
  ['same ignores the part of a tooth', rep('pp-ortho.js', "  return ka.every(function (k) { return a.teeth[k] === b.teeth[k]; });", "  return true;")],
  ['same ignores the extras', rep('pp-ortho.js', "  if (ka.join(',') !== kb.join(',') || ((a && a.extras) || []).join(',') !== ((b && b.extras) || []).join(',')) return false;", "  if (ka.join(',') !== kb.join(',')) return false;")],
  ['tap never removes', rep('pp-ortho.js', "  if (draft.teeth[String(n)] === tool) delete draft.teeth[String(n)]; else draft.teeth[String(n)] = tool;", "  draft.teeth[String(n)] = tool;")],
  ['extras lose their order', rep('pp-ortho.js', "else draft.extras = ORTH_PART_X_ORDER.filter(function (q) { return q === k || draft.extras.indexOf(q) > -1; });", "else draft.extras.push(k);")],
  ['bite plane on the lower arch first', rep('pp-ortho.js', "function orthPartBiteArch(arches) { return (arches || ['U', 'L']).indexOf('U') > -1 ? 'U' : 'L'; }", "function orthPartBiteArch(arches) { return (arches || ['U', 'L']).indexOf('L') > -1 ? 'L' : 'U'; }")],
  ['plate keys shown on a fixed file', rep('pp-ortho.js', "  if (ORTH_DONE_PLATE.indexOf(k) > -1) return orthHasPlate(c);", "  if (ORTH_DONE_PLATE.indexOf(k) > -1) return true;")],
  ['wire keys shown on a removable file', rep('pp-ortho.js', "  if (ORTH_DONE_WIRED.indexOf(k) > -1) return orthHasBrackets(c);", "  if (ORTH_DONE_WIRED.indexOf(k) > -1) return true;")],
  ['a ticked key can hide', rep('pp-ortho.js', "    if ((done || []).indexOf(k) > -1) return true;\n", "")],
  ['parts save without the read-only stop', rep('pp-ortho.js', "async function _orthPartSave_inner() {\n  if (orthLocked()) return;", "async function _orthPartSave_inner() {")],
  ['parts edit without the read-only stop', rep('pp-ortho.js', "function orthPartEdit(col) {\n  if (orthLocked()) return;", "function orthPartEdit(col) {")],
  ['parts save not scoped to the owner', rep('pp-ortho.js', ".update(patch).eq('id', c.id).eq('doctor_id', currentUser.id)", ".update(patch).eq('id', c.id)")],
  ['parts save not logged', rep('pp-ortho.js', "  orthAudit('patient.ortho_case', res.data, 'مكوّنات جهاز التقويم',", "  void ('patient.ortho_case', res.data, 'مكوّنات جهاز التقويم',")],
  ['wire fields shown for a removable file', rep('pp-ortho.js', "    var has = orthBrArches(c).indexOf(a) > -1 || (v && v[orthWireKey(a)]);", "    var has = arches.indexOf(a) > -1 || (v && v[orthWireKey(a)]);")],
  ['M312 accepts a sixth primary tooth', rep('migrations/312_ortho_components_primary.sql', "'^([1-4][1-8]|[5-8][1-5])$'", "'^([1-4][1-8]|[5-8][1-8])$'")],
  ['M312 accepts any two digits', rep('migrations/312_ortho_components_primary.sql', "'^([1-4][1-8]|[5-8][1-5])$'", "'^[1-8][1-8]$'")],
  ['M312 pattern unanchored', rep('migrations/312_ortho_components_primary.sql', "'^([1-4][1-8]|[5-8][1-5])$'", "'^[1-4][1-8]|[5-8][1-5]$'")],
  ['M312 loses a part of the M308 body', rep('migrations/312_ortho_components_primary.sql', "    IF n > 32 THEN RETURN false; END IF;\n", '')],
  ['M312 opens the validator to anon', rep('migrations/312_ortho_components_primary.sql', 'COMMIT;', 'GRANT EXECUTE ON FUNCTION public._ortho_components_ok(jsonb) TO anon;\nCOMMIT;')],
  ['M312 not in the bootstrap plan', rep('scripts/db-bootstrap.py', "    'migrations/312_ortho_components_primary.sql',", "    # 'migrations/312_ortho_components_primary.sql',")],
  ['client accepts a key the validator refuses', rep('pp-ortho.js', "function orthPartToothOk(n) { return /^([1-4][1-8]|[5-8][1-5])$/.test(String(n)); }", "function orthPartToothOk(n) { return /^[1-8][1-8]$/.test(String(n)); }")],
  ['brackets opened to primary teeth', rep('pp-ortho.js', "function orthToothOk(n) { return /^[1-4][1-8]$/.test(String(n)); }", "function orthToothOk(n) { return /^([1-4][1-8]|[5-8][1-5])$/.test(String(n)); }")],
  ['upper primary teeth read as lower', rep('pp-ortho.js', "return (q <= 2 || q === 5 || q === 6) ? 'U' : 'L'; }", "return (q <= 2) ? 'U' : 'L'; }")],
  ['primary tooth drawn at its own index', rep('pp-ortho.js', "function orthAppX(n) { n = orthPerm(n); var r =", "function orthAppX(n) { n = +n; var r =")],
  ['primary part kept in a permanent dentition', rep('pp-ortho.js', "function orthPartStands(slots, n) { return orthPartToothOk(n) && orthRowOf(slots, orthToothArch(n)).indexOf(+n) > -1 && orthSlot(slots, n) !== 'gone'; }", "function orthPartStands(slots, n) { return orthPartToothOk(n) && orthSlot(slots, n) !== 'gone'; }")],
  ['part on a gone primary tooth', rep('pp-ortho.js', "orthRowOf(slots, orthToothArch(n)).indexOf(+n) > -1 && orthSlot(slots, n) !== 'gone'; }", "orthRowOf(slots, orthToothArch(n)).indexOf(+n) > -1; }")],
  ['chart rows ignored', rep('pp-ortho.js', "  return (r && r.length) ? r : (arch === 'L' ? ORTH_ROW_L : ORTH_ROW_U);", "  return (arch === 'L' ? ORTH_ROW_L : ORTH_ROW_U);")],
  ['clean walks the permanent row', rep('pp-ortho.js', "  orthRowOf(slots, 'U').concat(orthRowOf(slots, 'L')).forEach(function (n) {\n    var v = t[String(n)];", "  ORTH_ROW_U.concat(ORTH_ROW_L).forEach(function (n) {\n    var v = t[String(n)];")],
  ['default never reaches the primary molar', rep('pp-ortho.js', "      [n, n + 1, n + 39].forEach(function (k) {", "      [n, n + 1].forEach(function (k) {")],
  ['default prefers the primary molar', rep('pp-ortho.js', "      [n, n + 1, n + 39].forEach(function (k) {", "      [n + 39, n, n + 1].forEach(function (k) {")],
  ['legend drops primary teeth', rep('pp-ortho.js', "  Object.keys((st && st.teeth) || {}).filter(orthPartToothOk).map(Number).sort(", "  Object.keys((st && st.teeth) || {}).filter(orthToothOk).map(Number).sort(")],
  ['legend unsorted', rep('pp-ortho.js', ".map(Number).sort(function (a, b) { return pos(a) - pos(b); }).forEach(function (n) { var v = st.teeth[String(n)];", ".map(Number).forEach(function (n) { var v = st.teeth[String(n)];")],
  ['tab draws permanent parts only', rep('pp-ortho.js', "    var mine = Object.keys(st.teeth).filter(function (k) { return orthPartToothOk(k) && orthToothArch(k) === arch; }).map(Number);", "    var mine = Object.keys(st.teeth).filter(function (k) { return orthToothOk(k) && orthToothArch(k) === arch; }).map(Number);")],
  ['tab draws a part on both arches', rep('pp-ortho.js', "    var mine = Object.keys(st.teeth).filter(function (k) { return orthPartToothOk(k) && orthToothArch(k) === arch; }).map(Number);", "    var mine = Object.keys(st.teeth).filter(function (k) { return orthPartToothOk(k); }).map(Number);")],
  ['plate ignores the shown teeth', rep('pp-ortho.js', "    var pl = span(2, 13);", "    var pl = [2, 13];")],
  ['tab keeps the permanent row for parts', rep('pp-ortho.js', "    row = orthRowOf(slots, arch);   /* ج5 · ج6", "    /* ج5 · ج6")],
  ['tap places a part on a hidden tooth', rep('pp-ortho.js', "  if (!orthPartStands(orthSlots(), n)) return;   /* ج5", "  if (orthSlot(orthSlots(), n) === 'gone') return;   /* ج5")],
  ['chart part refused on a primary tooth', rep('pp-ortho.js', "part: orthPartToothOk(num) ? (st.teeth[String(+num)] || '') : '',", "part: orthToothOk(num) ? (st.teeth[String(+num)] || '') : '',")],
  ['slots add rows to a permanent dentition', rep('pp-ortho.js', "  if (typeof dentitionMode === 'undefined' || dentitionMode === 'permanent' || typeof activeUpper", "  if (typeof dentitionMode === 'undefined' || typeof activeUpper")],
  ['chart frame stops short of a primary band', rep('pp-ortho.js', "  if (kind === 'expander') Object.keys(st.teeth).forEach(function (k) { var pn = orthPerm(k);", "  if (kind === 'expander') Object.keys(st.teeth).filter(orthToothOk).forEach(function (k) { var pn = orthPerm(k);")],
  ['gone primary tooth not checked', rep('pp-ortho.js', "  if (rows) { out.rows = rows; rows.U.concat(rows.L).forEach(function (n) { if (all.indexOf(n) < 0) all.push(n); }); }", "  if (rows) { out.rows = rows; }")],
  ['chart rows in the chart order', rep('pp-ortho.js', "    var out = []; perm.forEach(function (n) { if (has[n]) out.push(n); else if (n % 10 <= 5 && has[n + 40]) out.push(n + 40); });\n    return out;", "    return (shown || []).map(Number);")],
  ['draft drawn raw on the tab', rep('pp-ortho.js', "    h += orthPartSvg((pEdit && _orthPartDraft.col === g.col) ? orthPartDraftView(_orthPartDraft, g, slots) :", "    h += orthPartSvg((pEdit && _orthPartDraft.col === g.col) ? _orthPartDraft :")],
  ['draft listed raw in the legend', rep('pp-ortho.js', "h += orthPartLegendHtml((pEdit && _orthPartDraft.col === g.col) ? orthPartDraftView(_orthPartDraft, g, slots) :", "h += orthPartLegendHtml((pEdit && _orthPartDraft.col === g.col) ? _orthPartDraft :")],
  ['draft view is the raw draft', rep('pp-ortho.js', "function orthPartDraftView(draft, g, slots) { return orthPartClean(draft, g.kind, g.arches, slots); }", "function orthPartDraftView(draft, g, slots) { return draft; }")],
  ['draft view ignores the chart', rep('pp-ortho.js', "function orthPartDraftView(draft, g, slots) { return orthPartClean(draft, g.kind, g.arches, slots); }", "function orthPartDraftView(draft, g, slots) { return orthPartClean(draft, g.kind, g.arches, null); }")],
  ['M315 accepts a sixth primary tooth', rep('migrations/315_ortho_brackets_primary.sql', "'^([1-4][1-8]|[5-8][1-5])$'", "'^([1-4][1-8]|[5-8][1-8])$'")],
  ['M315 pattern unanchored', rep('migrations/315_ortho_brackets_primary.sql', "'^([1-4][1-8]|[5-8][1-5])$'", "'^[1-4][1-8]|[5-8][1-5]$'")],
  ['M315 loses the ceiling of M248', rep('migrations/315_ortho_brackets_primary.sql', "    IF n > 32 THEN RETURN false; END IF;\n", '')],
  ['M315 loses a state', rep('migrations/315_ortho_brackets_primary.sql', "NOT IN ('bracket', 'band', 'off', 'none')", "NOT IN ('bracket', 'band', 'none')")],
  ['M315 opens the validator to anon', rep('migrations/315_ortho_brackets_primary.sql', 'COMMIT;', 'GRANT EXECUTE ON FUNCTION public._ortho_brackets_ok(jsonb) TO anon;\nCOMMIT;')],
  ['M315 not in the bootstrap plan', rep('scripts/db-bootstrap.py', "    'migrations/315_ortho_brackets_primary.sql',", "    # 'migrations/315_ortho_brackets_primary.sql',")],
  ['primary tooth bracketed by default', rep('pp-ortho.js', "  if (+n >= 51) return 'none';   /* ج6: السنُّ اللبني بلا حاصرة تلقائياً */\n", '')],
  ['hidden tooth keeps a state', rep('pp-ortho.js', "  if (!orthPartStands(slots, n)) return 'none';   /* مفقودٌ (ج0)", "  if (orthSlot(slots, n) === 'gone') return 'none';   /* مفقودٌ (ج0)")],
  ['bracket clean walks the permanent row', rep('pp-ortho.js', "  orthRowOf(slots, 'U').concat(orthRowOf(slots, 'L')).forEach(function (n) {   /* ج6: أسنانُ المخطط الظاهرة — دائمةً ولبنية */", "  ORTH_ROW_U.concat(ORTH_ROW_L).forEach(function (n) {")],
  ['bracket clean keeps a hidden tooth', rep('pp-ortho.js', "    if (!orthPartStands(slots, n)) return;   /* ج0: السنُّ المفقود لا يُكتب له شيء */\n", '')],
  ['bracket count walks the permanent row', rep('pp-ortho.js', "  orthRowOf(slots, 'U').concat(orthRowOf(slots, 'L')).forEach(function (n) {   /* ج6: أسنانُ المخطط الظاهرة */", "  ORTH_ROW_U.concat(ORTH_ROW_L).forEach(function (n) {")],
  ['wire span walks the permanent row', rep('pp-ortho.js', "  orthRowOf(slots, arch).forEach(function (n) {\n    var i = perm.indexOf(orthPerm(n));", "  perm.forEach(function (n) {\n    var i = perm.indexOf(orthPerm(n));")],
  ['wire span by the index of the shown row', rep('pp-ortho.js', "  orthRowOf(slots, arch).forEach(function (n) {\n    var i = perm.indexOf(orthPerm(n));", "  orthRowOf(slots, arch).forEach(function (n, i) {")],
  ['chart bracket ignores primary teeth', rep('pp-ortho.js', "  if (!c || !orthPartToothOk(num) || !orthHasBrackets(orthArchCase(c, orthToothArch(num)))) return null;", "  if (!c || !orthToothOk(num) || !orthHasBrackets(orthArchCase(c, orthToothArch(num)))) return null;")],
  ['chart wire always on a primary tooth', rep('pp-ortho.js', "  if (window.__historyMode || !orthPartToothOk(num)) return true;\n  if (!c || c.status !== 'active') return orthToothOk(num)", "  if (window.__historyMode || !orthToothOk(num)) return true;\n  if (!c || c.status !== 'active') return orthToothOk(num)")],
  ['chart wire legacy rule on a primary tooth', rep('pp-ortho.js', "  if (!c || c.status !== 'active') return orthToothOk(num) ? orthWireLegacy(num, orthSlots()) : true;", "  if (!c || c.status !== 'active') return orthToothOk(num) ? orthWireLegacy(num, orthSlots()) : false;")],
  ['chart wire place of a primary tooth', rep('pp-ortho.js', "  var i = (arch === 'L' ? ORTH_ROW_L : ORTH_ROW_U).indexOf(orthPerm(num));", "  var i = (arch === 'L' ? ORTH_ROW_L : ORTH_ROW_U).indexOf(+num);")],
  ['tab keeps the permanent row under brackets', rep('pp-ortho.js', "    row = orthRowOf(slots, arch);   /* ج5 · ج6", "    if (!fixed) row = orthRowOf(slots, arch);   /* ج5 · ج6")],
  ['primary band as wide as a permanent one', rep('pp-ortho.js', "else if (st === 'band') h += (n >= 51 ? '<rect class=\"orth-b band' + lg + '\" x=\"' + (x - 14) + '\" y=\"' + (y - 7) + '\" width=\"28\" height=\"14\" rx=\"4\"/>' : ", "else if (st === 'band') h += (false ? '' : ")],
  ['bracket tap refuses a primary tooth', rep('pp-ortho.js', "  if (!_orthBrDraft || !orthPartToothOk(n)) return;", "  if (!_orthBrDraft || !orthToothOk(n)) return;")],
  ['bracket tap on a hidden tooth', rep('pp-ortho.js', "  if (!orthPartStands(slots, n)) return;   /* ج0: سنٌّ مفقود · ج6: أو لا يعرضه المخطط */", "  if (orthSlot(slots, n) === 'gone') return;")],
  ['elastic on a primary tooth', rep('pp-ortho.js', "  if (n >= 51 && orthPartToothOk(n)) { showToast('⚠️ المطاط يُمدّ بين الأسنان الدائمة'); return; }   /* ج6: السنُّ اللبني ظاهرٌ بالتبويب لكنه لا يحمل مطاطاً */\n", '')],
  ['primary-default hint dropped', rep('pp-ortho.js', "hints.push('الأسنان اللبنية بلا حاصرة تلقائياً — أضفها من «تعديل الحاصرات».');", "void 0;")],
  ['primary-default hint untranslated', rep('i18n-en.js', "    'الأسنان اللبنية بلا حاصرة تلقائياً — أضفها من «تعديل الحاصرات».': 'Primary teeth carry no bracket by default — add one from “Edit brackets”.',\n", '')],
  ['elastic toast untranslated', rep('i18n-en.js', "    '⚠️ المطاط يُمدّ بين الأسنان الدائمة': '⚠️ Elastics run between permanent teeth',\n", '')],
  ['M308 validator accepts any key', rep('migrations/308_ortho_components.sql', "    IF k NOT IN ('kind', 'teeth', 'extras') THEN RETURN false; END IF;\n", "")],
  ['M308 validator loses a part', rep('migrations/308_ortho_components.sql', "NOT IN ('adams', 'ball', 'cclasp', 'spring', 'band', 'att')", "NOT IN ('adams', 'ball', 'cclasp', 'band', 'att')")],
  ['M308 validator loses an extra', rep('migrations/308_ortho_components.sql', "NOT IN ('bow_u', 'bow_l', 'screw_u', 'screw_l', 'bite_ant', 'bite_post', 'blocks')", "NOT IN ('bow_u', 'bow_l', 'screw_u', 'screw_l', 'bite_ant', 'blocks')")],
  ['M308 validator open to anon', rep('migrations/308_ortho_components.sql', "REVOKE ALL ON FUNCTION public._ortho_components_ok(jsonb) FROM PUBLIC, anon;\n", "")],
  ['M308 column without its check', rep('migrations/308_ortho_components.sql', "    ALTER TABLE public.ortho_cases ADD CONSTRAINT ortho_cases_components_ok CHECK (public._ortho_components_ok(components));\n", "")],
  ['chart removable keeps the straight wire', rep('pp-dental.js', "    if (__orthoPart) { svg += orthoRemovableSvg(num, anat, bxM, byM, __orthoC, __orthoPart, kind); __orthoWire = false; }\n", "")],
  ['legacy wire over an end gap', rep('pp-ortho.js', "  return before && after;\n}", "  return true;\n}")],
  ['legacy wire cut over every gap', rep('pp-ortho.js', "  return before && after;\n}", "  return false;\n}")],
  ['legacy wire needs one side only', rep('pp-ortho.js', "  return before && after;\n}", "  return before || after;\n}")],
  ['legacy wire cut on a standing tooth', rep('pp-ortho.js', "  if (!orthSlot(slots, num)) return true;\n  var row = orthToothArch(num) === 'L'", "  var row = orthToothArch(num) === 'L'")],
  ['legacy wire counts a gap as a tooth', rep('pp-ortho.js', "  row.forEach(function (n, j) { if (orthSlot(slots, n)) return; if (j < i) before = true;", "  row.forEach(function (n, j) { if (j < i) before = true;")],
  ['chart wire ignores the legacy rule', rep('pp-ortho.js', "  if (!c || c.status !== 'active') return orthToothOk(num) ? orthWireLegacy(num, orthSlots()) : true;", "  if (!c || c.status !== 'active') return true;")],
  ['molars get a bracket by default', rep('pp-ortho.js', "  if (orthSlot(slots, n) || p >= 8) return 'none';\n  if (p === 7) return orthSlot(slots, +n - 1) ? 'band' : 'none';\n  return p === 6 ? 'band' : 'bracket';", "  if (orthSlot(slots, n)) return 'none';\n  return 'bracket';")],
  ['first molars get a bracket by default', rep('pp-ortho.js', "  return p === 6 ? 'band' : 'bracket';\n}\nfunction orthBrState", "  return 'bracket';\n}\nfunction orthBrState")],
  ['second molars get a bracket by default', rep('pp-ortho.js', "  if (p === 7) return orthSlot(slots, +n - 1) ? 'band' : 'none';", "  if (p === 7) return orthSlot(slots, +n - 1) ? 'band' : 'bracket';")],
  ['second molars get a band by default', rep('pp-ortho.js', "  if (p === 7) return orthSlot(slots, +n - 1) ? 'band' : 'none';", "  if (p === 7) return 'band';")],
  ['third molars get a bracket by default', rep('pp-ortho.js', "  if (orthSlot(slots, n) || p >= 8) return 'none';", "  if (orthSlot(slots, n)) return 'none';")],
  ['a gone tooth keeps the default bracket', rep('pp-ortho.js', "  if (orthSlot(slots, n) || p >= 8) return 'none';", "  if (p >= 8) return 'none';")],
  ['the band never moves to the second molar', rep('pp-ortho.js', "  if (p === 7) return orthSlot(slots, +n - 1) ? 'band' : 'none';", "  if (p === 7) return 'none';")],
  ['a stored state survives on a gone tooth', rep('pp-ortho.js', "  if (!orthPartStands(slots, n)) return 'none';   /* مفقودٌ (ج0) أو سنٌّ لا يعرضه المخطط (ج6: الدائمُ الذي لم يبزغ مكان اللبني، واللبنيُّ بتسنينٍ دائم) */\n  var v = map", "  var v = map")],
  ['a site is treated as gone', rep('pp-ortho.js', "return (v === 'gone' || v === 'site') ? v : ''; }", "return (v === 'gone' || v === 'site') ? 'gone' : ''; }")],
  ['clean writes a gone tooth', rep('pp-ortho.js', "    if (!orthPartStands(slots, n)) return;   /* ج0: السنُّ المفقود لا يُكتب له شيء */\n", "")],
  ['gone teeth counted as no bracket', rep('pp-ortho.js', "    if (orthSlot(slots, n) === 'gone') { out.gone += 1; return; }\n", "")],
  ['wire span ignores missing teeth', rep('pp-ortho.js', "    if (i > -1 && orthBrState(map, n, slots) !== 'none') { if (lo < 0 || i < lo) lo = i; if (i > hi) hi = i; }", "    if (i > -1 && orthBrState(map, n) !== 'none') { if (lo < 0 || i < lo) lo = i; if (i > hi) hi = i; }")],
  ['elastic hooks a gone tooth', rep('pp-ortho.js', "    var a = orthElasticShift(q[0], slots), b = orthElasticShift(q[1], slots);", "    var a = q[0], b = q[1];")],
  ['elastic shift runs past the second molar', rep('pp-ortho.js', "for (var t = +n; (t % 10) <= 7; t++)", "for (var t = +n; (t % 10) <= 8; t++)")],
  ['elastic shift moves off a site', rep('pp-ortho.js', "if (orthSlot(slots, t) !== 'gone') return t;", "if (!orthSlot(slots, t)) return t;")],
  ['written teeth drawn on a gone tooth', rep('pp-ortho.js', "return (orthSlot(slots, e.from) === 'gone' || orthSlot(slots, e.to) === 'gone') ? [] : [[+e.from, +e.to]];", "return [[+e.from, +e.to]];")],
  ['duplicate elastic pairs drawn twice', rep('pp-ortho.js', "if (a == null || b == null || seen[a + '-' + b]) return;", "if (a == null || b == null) return;")],
  ['chart pairs ignore the slots', rep('pp-ortho.js', "    orthElasticEnds(e, slots).forEach(function (p) {\n      var k = Math.min", "    orthElasticEnds(e).forEach(function (p) {\n      var k = Math.min")],
  ['chart bracket ignores the slots', rep('pp-ortho.js', "  return orthBrState(c.brackets, num, orthSlots());", "  return orthBrState(c.brackets, num);")],
  ['gone tooth tappable', rep('pp-ortho.js', "  if (!orthPartStands(slots, n)) return;   /* ج0: سنٌّ مفقود · ج6: أو لا يعرضه المخطط */\n", "")],
  ['extraction site offers an elastic hook', rep('pp-dental.js', "if (!__orthoRem && !__orthoRet && kind !== 'gone') svg +=", "if (!__orthoRem && !__orthoRet) svg +=")],
  ['no overlay on the extraction site', rep('pp-dental.js', "ghost + orthoCellOverlay(num, isUpper, anat, 'gone') + '</g></svg>'", "ghost + '</g></svg>'")],
  ['an unknown state is trusted', rep('pp-ortho.js', "return (v && ORTH_BR[v]) ? v : orthBrDefault(n, slots);\n}", "return v ? v : orthBrDefault(n, slots);\n}")],
  ['tap cycle stuck', rep('pp-ortho.js', "return ORTH_BR_ORDER[(i + 1) % ORTH_BR_ORDER.length]; }", "return ORTH_BR_ORDER[i]; }")],
  ['defaults stored in the map', rep('pp-ortho.js', "if (v && ORTH_BR[v] && v !== orthBrDefault(n, slots)) out[String(n)] = v;", "if (v && ORTH_BR[v]) out[String(n)] = v;")],
  ['count ignores the treated arch', rep('pp-ortho.js', "    if ((arches || ['U', 'L']).indexOf(orthToothArch(n)) < 0) return;\n    if (orthSlot(slots, n) === 'gone') { out.gone += 1; return; }", "    if (orthSlot(slots, n) === 'gone') { out.gone += 1; return; }")],
  ['aligners draw brackets', rep('pp-ortho.js', "c.appliance === 'functional' || c.appliance === 'aligners' || c.appliance === 'expander')); }", "c.appliance === 'functional' || c.appliance === 'expander')); }")],
  ['expander draws brackets', rep('pp-ortho.js', "c.appliance === 'functional' || c.appliance === 'aligners' || c.appliance === 'expander')); }", "c.appliance === 'functional' || c.appliance === 'aligners')); }")],
  ['Class II drawn as Class III', rep('pp-ortho.js', "class2:   { right: [[13, 46]], left: [[23, 36]] },", "class2:   { right: [[43, 16]], left: [[33, 26]] },")],
  ['written teeth ignored', rep('pp-ortho.js', "  if (orthToothOk(e.from) && orthToothOk(e.to) && +e.from !== +e.to) return (orthSlot(slots, e.from) === 'gone' || orthSlot(slots, e.to) === 'gone') ? [] : [[+e.from, +e.to]];\n", '')],
  ['both sides draw one elastic', rep('pp-ortho.js', "var raw = e.side === 'both' ? (p.right || []).concat(p.left || []) : (p[e.side] || [])", "var raw = e.side === 'both' ? (p.right || []) : (p[e.side] || [])")],
  ['half an elastic accepted', rep('pp-ortho.js', "  if ((out.from == null) !== (out.to == null) || (out.from != null && out.from === out.to)) return undefined;", "")],
  ['chart: a closed file governs', rep('pp-ortho.js', "  var c = orthOpenCase(_orthCases);\n  if (!c || !orthPartToothOk(num) || !orthHasBrackets(orthArchCase(c, orthToothArch(num)))) return null;", "  var c = orthLatest(_orthCases);\n  if (!c || !orthPartToothOk(num) || !orthHasBrackets(orthArchCase(c, orthToothArch(num)))) return null;")],
  ['chart: brackets in the historical view', rep('pp-ortho.js', "function orthChartBracket(num) {\n  if (window.__historyMode) return null;\n", "function orthChartBracket(num) {\n")],
  ['chart: a number outside FDI governed', rep('pp-ortho.js', '  if (!c || !orthPartToothOk(num) || !orthHasBrackets(orthArchCase(c, orthToothArch(num)))) return null;', '  if (!c || !orthHasBrackets(orthArchCase(c, orthToothArch(num)))) return null;')],
  ['chart: no file hides the bracket', rep('pp-dental.js', "if (!__orthoRem && (!__orthoBr || __orthoBr === 'bracket')) {", "if (!__orthoRem && (__orthoBr === 'bracket')) {")],
  ['chart: a band drawn as a bracket', rep('pp-dental.js', "} else if (!__orthoRem && __orthoBr === 'band') {", "} else if (false) {")],
  ['tap works without a draft', rep('pp-ortho.js', "  if (!_orthBrDraft || !orthPartToothOk(n)) return;\n", "  if (!orthPartToothOk(n)) return; _orthBrDraft = _orthBrDraft || {}; _orthBrDraftId = _orthBrDraftId || (orthViewed() || {}).id;\n")],
  ['tap reaches an untreated arch', rep('pp-ortho.js', "if (!c || c.id !== _orthBrDraftId || orthBrArches(c).indexOf(orthToothArch(n)) < 0) return;", "if (!c || c.id !== _orthBrDraftId) return;")],
  ['edit writes straight to the file', rep('pp-ortho.js', "  _orthBrDraft = orthBrClean(c.brackets, orthSlots()); _orthBrDraftId = c.id;", "  c.brackets = c.brackets || {}; _orthBrDraft = c.brackets; _orthBrDraftId = c.id;")],
  ['edit mode without the lock', rep('pp-ortho.js', "function orthBrEdit() {\n  if (orthLocked()) return;\n", "function orthBrEdit() {\n")],
  ['edit mode on a closed file', rep('pp-ortho.js', "  var c = orthViewed(); if (!c || !orthIsOpen(c)) return;\n  if (_orthQv) return;   /* ج3: زيارةٌ سريعة قائمة — تُحفظ أو تُلغى أولاً (وضعٌ واحد بكل مرة) */", "  var c = orthViewed(); if (!c) return;\n  if (_orthQv) return;   /* ج3: زيارةٌ سريعة قائمة — تُحفظ أو تُلغى أولاً (وضعٌ واحد بكل مرة) */")],
  ['bracket save without the lock', rep('pp-ortho.js', "async function _orthBrSave_inner() {\n  if (orthLocked()) return;\n", "async function _orthBrSave_inner() {\n")],
  ['bracket save not scoped to the owner', rep('pp-ortho.js', "update({ brackets: map }).eq('id', c.id).eq('doctor_id', currentUser.id)", "update({ brackets: map }).eq('id', c.id)")],
  ['bracket save unregistered', rep('scripts/check-mirrors.js', "    'orthBrEdit', 'orthBrSave',", "    'orthBrEdit',")],
  ['migration: primary teeth accepted', rep('migrations/248_ortho_brackets.sql', "IF k !~ '^[1-4][1-8]$' THEN RETURN false; END IF;", "IF k !~ '^[1-8][1-8]$' THEN RETURN false; END IF;")],
  ['migration: any state accepted', rep('migrations/248_ortho_brackets.sql', " OR (v #>> '{}') NOT IN ('bracket', 'band', 'off', 'none') THEN RETURN false;", " THEN RETURN false;")],
  ['migration: no CHECK', rep('migrations/248_ortho_brackets.sql', "ALTER TABLE public.ortho_cases ADD CONSTRAINT ortho_cases_brackets_ok CHECK (public._ortho_brackets_ok(brackets));", "NULL;")],
  ['migration: validator open to anon', rep('migrations/248_ortho_brackets.sql', "REVOKE ALL ON FUNCTION public._ortho_brackets_ok(jsonb) FROM PUBLIC, anon;\n", '')],
  ['a ج3 text without English', rep('i18n-en.js', "    '💾 حفظ الحاصرات': '💾 Save brackets',\n", '')],
  /* ── ج4 ── */
  ['photos of another file shown', rep('pp-ortho.js', "return f && f.ortho_case_id === caseId && ORTH_PH_STAGE[f.ortho_stage]; })", "return f && ORTH_PH_STAGE[f.ortho_stage]; })")],
  ['photos newest first', rep('pp-ortho.js', "var x = String(a.created_at || ''), y = String(b.created_at || ''); return x < y ? -1 : (x > y ? 1 : 0);", "var x = String(a.created_at || ''), y = String(b.created_at || ''); return x < y ? 1 : (x > y ? -1 : 0);")],
  ['pair takes the oldest photo', rep('pp-ortho.js', "by[stage].forEach(function (f) { if (orthPhView(f) === view) hit = f; }); return hit; };", "by[stage].forEach(function (f) { if (!hit && orthPhView(f) === view) hit = f; }); return hit; };")],
  ['«other» views paired', rep('pp-ortho.js', "    if (v === 'other') return;\n    var x = last(a, v), y = last(b, v);", "    var x = last(a, v), y = last(b, v);")],
  ['a stage compared with itself', rep('pp-ortho.js', "if (!ORTH_PH_STAGE[a] || !ORTH_PH_STAGE[b] || a === b) return [];", "if (!ORTH_PH_STAGE[a] || !ORTH_PH_STAGE[b]) return [];")],
  ['default comparison = first two stages', rep('pp-ortho.js', "return have.length >= 2 ? [have[0], have[have.length - 1]] : null;", "return have.length >= 2 ? [have[0], have[1]] : null;")],
  ['finished file suggests «during»', rep('pp-ortho.js', "(st === 'finished' ? 'end' : 'during'));", "'during');")],
  ['photo pick without the lock', rep('pp-ortho.js', "function orthPhotoPick() {\n  if (orthLocked()) return;\n", "function orthPhotoPick() {\n")],
  ['photo upload without the lock', rep('pp-ortho.js', "async function _orthPhotoPicked_inner(inp) {\n  if (orthLocked()) return;\n", "async function _orthPhotoPicked_inner(inp) {\n")],
  ['photo delete without the lock', rep('pp-ortho.js', "async function _orthPhotoDelete_inner(id) {\n  if (orthLocked()) return;\n", "async function _orthPhotoDelete_inner(id) {\n")],
  ['a failed tag leaves an untagged upload', rep('pp-ortho.js', "        try { await window.SyDentFiles.remove(r.row); } catch (e) { console.warn('ortho photo rollback failed:', e); }\n", "")],
  ['tag not scoped to the owner', rep('pp-ortho.js', ".eq('id', r.row.id).eq('owner_id', r.row.owner_id)", ".eq('id', r.row.id)")],
  ['any file type accepted', rep('pp-ortho.js', "  if (files.some(function (f) { return !/^image\\/(jpeg|png|webp)$/.test(f.type || ''); })) { showToast('⚠️ صور JPG أو PNG أو WebP فقط'); return; }\n", "")],
  ['photos failure takes the file down', rep('pp-ortho.js', "if (!_orthPhotosMissing) console.warn('ortho photos load failed:', rp && rp.error); }", "if (!_orthPhotosMissing) { failed = true; console.warn('ortho photos load failed:', rp && rp.error); } }")],
  ['photo add unregistered', rep('scripts/check-mirrors.js', "    'orthPhotoPick', 'orthPhotoDelete',", "    'orthPhotoDelete',")],
  ['migration: stage vocabulary drifted', rep('migrations/249_ortho_photos.sql', "ortho_stage IN ('before', 'during', 'end', 'retention')", "ortho_stage IN ('before', 'during', 'after', 'retention')")],
  ['migration: file delete removes the photo', rep('migrations/249_ortho_photos.sql', "REFERENCES public.ortho_cases(id) ON DELETE SET NULL,", "REFERENCES public.ortho_cases(id) ON DELETE CASCADE,")],
  ['migration: no tenant guard', rep('migrations/249_ortho_photos.sql', " AND c.doctor_id = NEW.owner_id AND c.patient_id = NEW.patient_id) THEN", ") THEN")],
  ['migration: a file photo without its stage', rep('migrations/249_ortho_photos.sql', "(ortho_stage IS NOT NULL AND ortho_view IS NOT NULL AND category = 'clinical_photo')", "(category = 'clinical_photo')")],
  ['a ج4 text without English', rep('i18n-en.js', "    'مقارنة مرحلتين': 'Compare two stages',\n", '')],
  /* ── ج5 ── */
  ['a tooth outside FDI accepted', rep('pp-ortho.js', "    if (!/^([1-4][1-8]|[5-8][1-5])$/.test(x)) { bad = true; return; }\n", "")],
  ['teeth repeated', rep('pp-ortho.js', "    if (out.indexOf(+x) < 0) out.push(+x);\n  });\n  if (bad) return { error: 'tooth' };", "    out.push(+x);\n  });\n  if (bad) return { error: 'tooth' };")],
  ['Arabic digits not read', rep('pp-ortho.js', ".replace(/[٠-٩]/g, function (d) { return String(ar.indexOf(d)); }).trim();", ".trim();")],
  ['any number of teeth', rep('pp-ortho.js', "  if (out.length > ORTH_EXTRACT_MAX) return { error: 'tooth_many' };\n", "")],
  ['plan text limit ignored', rep('pp-ortho.js', "    if (v.length > ORTH_PLAN_TEXT[k]) bad = bad || 'long';\n", "")],
  ['unknown plan type stored', rep('pp-ortho.js', "var row = { plan_type: ORTH_PLAN_TYPE[f.plan_type] ? f.plan_type : null,", "var row = { plan_type: f.plan_type || null,")],
  ['surgical details survive «no surgery»', rep('pp-ortho.js', "  if (!f.surg_needed) return { row: empty };\n", "")],
  ['done surgery without a date', rep('pp-ortho.js', "    if (!row.surg_date) return { error: 'date_required' };\n", "")],
  ['done surgery in the future', rep('pp-ortho.js', "    if (today && row.surg_date > orthYmd(today)) return { error: 'future' };\n  }\n  return { row: row };\n}\nfunction orthPlanHas", "  }\n  return { row: row };\n}\nfunction orthPlanHas")],
  ['a planned surgery date refused', rep('pp-ortho.js', "  if (row.surg_stage === 'done' || row.surg_stage === 'post') {\n    if (!row.surg_date)", "  if (true) {\n    if (!row.surg_date)")],
  ['unknown procedure stored', rep('pp-ortho.js', "surg_procedures: ORTH_SURG_KEYS.filter(function (k) { return (f.surg_procedures || []).indexOf(k) > -1; }) }", "surg_procedures: (f.surg_procedures || []).slice() }")],
  ['plan open without the lock', rep('pp-ortho.js', "function orthPlanOpen(mode) {\n  if (orthLocked()) return;\n", "function orthPlanOpen(mode) {\n")],
  ['plan save without the lock', rep('pp-ortho.js', "async function _orthPlanSave_inner() {\n  if (orthLocked()) return;\n", "async function _orthPlanSave_inner() {\n")],
  ['plan save unregistered', rep('scripts/check-mirrors.js', "    'orthPlanOpen', 'orthPlanSave',", "    'orthPlanOpen',")],
  ['print leaves free text raw', rep('pp-ortho.js', "var txt = function (v) { return (v == null || v === '') ? '—' : E(v).replace(/\\n/g, '<br>'); };", "var txt = function (v) { return (v == null || v === '') ? '—' : String(v).replace(/\\n/g, '<br>'); };")],
  ['print leaves the patient name raw', rep('pp-ortho.js', "<strong>' + T('المريض') + ':</strong> ' + E(pName) + '</div>';", "<strong>' + T('المريض') + ':</strong> ' + pName + '</div>';")],
  ['print shows an empty plan', rep('pp-ortho.js', "  if (orthPlanHas(c)) {\n    h += sec('الخطة التقويمية'", "  if (true) {\n    h += sec('الخطة التقويمية'")],
  ['print from a timer', rep('pp-ortho.js', "  window.print();   /* متزامنٌ داخل النقرة — iOS يمنع الطباعة من مؤقّت */\n  setTimeout(cleanup, 60000);\n}", "  setTimeout(function () { window.print(); }, 50);\n  setTimeout(cleanup, 60000);\n}")],
  ['migration: plan vocabulary drifted', rep('migrations/250_ortho_plan.sql', "'nonextraction', 'extraction', 'camouflage', 'growth', 'surgical'", "'nonextraction', 'extraction', 'camouflage', 'surgical'")],
  ['migration: surgical details without surgery', rep('migrations/250_ortho_plan.sql', "      AND (surg_needed OR (surg_stage IS NULL AND surg_date IS NULL AND surg_surgeon IS NULL AND surg_moves IS NULL AND surg_notes IS NULL AND cardinality(surg_procedures) = 0))\n", "")],
  ['migration: done surgery without a date', rep('migrations/250_ortho_plan.sql', "      AND (surg_stage IS NULL OR surg_stage NOT IN ('done', 'post') OR surg_date IS NOT NULL)\n", "")],
  ['migration: a text limit drifted', rep('migrations/250_ortho_plan.sql', "char_length(plan_mechanics) <= 1500", "char_length(plan_mechanics) <= 1000")],
  ['migration: validator open to anon (teeth)', rep('migrations/250_ortho_plan.sql', "REVOKE ALL ON FUNCTION public._ortho_teeth_ok(smallint[]) FROM PUBLIC, anon;\n", '')],
  ['a ج5 text without English', rep('i18n-en.js', "    'الخطة التقويمية': 'Orthodontic plan',\n", '')],
  /* ── أسنانُ فكّ الجهاز ── */
  ['teeth: any arch', rep('pp-ortho.js', "return n == null || arches.indexOf(orthArchOfTooth(n)) > -1 || k[+n] === 1;", "return true;")],
  ['teeth: saved ones dropped', rep('pp-ortho.js', " || k[+n] === 1; });", "; });")],
  ['options: both arches always', rep('pp-ortho.js', "  arches = arches && arches.length ? arches : ['U', 'L'];", "  arches = ['U', 'L'];")],
  ['options: no groups', rep('pp-ortho.js', "h += both ? '<optgroup label=\"' + orthEsc(orthArchLabel(a)) + '\">' + row + '</optgroup>' : row;", "h += row;")],
  ['save: arch unchecked', rep('pp-ortho.js', "  if (!out.error && !orthElTeethOk(", "  if (false && !orthElTeethOk(")],
  ['arch message without English', rep('i18n-en.js', '    "⚠️ سنّا المطاط من فكّ الجهاز فقط": "⚠️ Elastic teeth must be on the appliance arch",\n', '')],
  /* ── ج8 ── */
  ['pound fractions accepted', rep('pp-ortho.js', "  if (cur === 'USD' ? !/^\\d+(\\.\\d{1,2})?$/.test(t) : !/^\\d+$/.test(t)) return { error: 'price' };\n", '')],
  ['zero price accepted', rep('pp-ortho.js', "  if (!(n > 0) || n > ORTH_PRICE_MAX) return { error: 'price' };", "  if (n > ORTH_PRICE_MAX) return { error: 'price' };")],
  ['plans of another currency offered', rep('pp-ortho.js', " && (cur == null || orthCur(pl.currency) === orthCur(cur)); });", "; });")],
  ['cancelled plans offered', rep('pp-ortho.js', "return pl && pl.status === 'active' && (cur", "return pl && (cur")],
  ['totals mix currencies', rep('pp-ortho.js', "var c = orthCur(s.currency); out[c]", "var c = 'SYP'; out[c]")],
  ['link unscoped', rep('pp-ortho.js', "update({ session_id: sess.id }).eq('id', visitId).eq('doctor_id', currentUser.id)", "update({ session_id: sess.id }).eq('id', visitId)")],
  ['hook not cleared on open', rep('patient-profile.html', "  window.SyAfterSessionSaveOnce = null;   /* M254", "  /* M254")],
  ['hook kept after the call', rep('patient-profile.html', "var _afterOnce = window.SyAfterSessionSaveOnce; window.SyAfterSessionSaveOnce = null;", "var _afterOnce = window.SyAfterSessionSaveOnce;")],
  ['fee unchecked', rep('pp-ortho.js', "  if (pr.error) { showToast(", "  if (false) { showToast(")],
  ['charge not locked', rep('pp-ortho.js', "async function orthCharge(visitId, price, cur) {\n  if (orthLocked()) return;", "async function orthCharge(visitId, price, cur) {")],
  ['plan currency unchecked', rep('pp-ortho.js', "  if (orthCur(pl.currency) !== orthCur(sess.currency)) { showToast", "  if (false) { showToast")],
  ['migration cascades the visit', rep('migrations/254_ortho_visit_session.sql', "REFERENCES public.ledger_sessions(id) ON DELETE SET NULL;", "REFERENCES public.ledger_sessions(id) ON DELETE CASCADE;")],
  ['migration: any patient', rep('migrations/254_ortho_visit_session.sql', " AND s.patient_id = NEW.patient_id) THEN", ") THEN")],
  ['charge handler unregistered', rep('scripts/check-mirrors.js', "    'orthCharge', 'orthPlanFromFile',", "    'orthPlanFromFile',")],
  /* ── ج7 ── */
  ['«no change» ends the elastics', rep('pp-ortho.js', "  for (var i = 0; i < L.length; i++) if (L[i].elastics_set !== false) return Array.isArray(L[i].elastics) ? L[i].elastics : [];", "  for (var i = 0; i < L.length; i++) return Array.isArray(L[i].elastics) ? L[i].elastics : [];")],
  ['old rows read as «no change»', rep('pp-ortho.js', "if (L[i].elastics_set !== false) return", "if (L[i].elastics_set === true) return")],
  ['keep writes the rows', rep('pp-ortho.js', "  if (mode === 'set') (f.elastics || []).forEach(", "  (f.elastics || []).forEach(")],
  ['flag always true', rep('pp-ortho.js', "  row.elastics_set = mode !== 'keep';", "  row.elastics_set = true;")],
  ['set without rows accepted', rep('pp-ortho.js', "  if (mode === 'set' && !els.length && !bad) bad = 'elastic_none';\n", "")],
  ['stop counts as empty', rep('pp-ortho.js', "&& mode === 'keep' && !row.done.length", "&& !els.length && !row.done.length")],
  ['new visit carries the wire', rep('pp-ortho.js', "    orthWireSet(a, v ? (v[orthWireKey(a)] || '') : '');", "    orthWireSet(a, v ? (v[orthWireKey(a)] || '') : orthCurrentWire(prev, a));")],
  ['new visit carries the interval', rep('pp-ortho.js', "  document.getElementById('orthVisitWeeks').value = v && v.next_weeks ? String(v.next_weeks) : '';", "  document.getElementById('orthVisitWeeks').value = v && v.next_weeks ? String(v.next_weeks) : (last && last.next_weeks ? String(last.next_weeks) : '');")],
  ['migration: default false', rep('migrations/253_ortho_visit_elastics_set.sql', "ADD COLUMN IF NOT EXISTS elastics_set BOOLEAN NOT NULL DEFAULT true;", "ADD COLUMN IF NOT EXISTS elastics_set BOOLEAN NOT NULL DEFAULT false;")],
  ['migration: no CHECK', rep('migrations/253_ortho_visit_elastics_set.sql', "    ALTER TABLE public.ortho_visits ADD CONSTRAINT ortho_visits_elastics_set_chk CHECK (elastics_set OR elastics = '[]'::jsonb);\n", "    NULL;\n")],
  ['a ج7 text without English', rep('i18n-en.js', "    'إيقاف المطاط': 'Stop elastics',\n", '')],
  /* ── ج6 ── */
  ['hide switch ignored', rep('pp-dental.js', "  if (typeof orthChartHidden === 'function' && orthChartHidden()) return null;   // ج6: «إخفاء التقويم» — the drawing only, the data stay\n", "")],
  ['hidden still draws elastics', rep('pp-ortho.js', "if (window.__historyMode || _orthVisitsMissing || orthChartHidden()) return [];", "if (window.__historyMode || _orthVisitsMissing) return [];")],
  ['blocked storage hides the drawing', rep('pp-ortho.js', "function orthChartHidden() { try { return window.localStorage.getItem(ORTH_HIDE_KEY) === '1'; } catch (e) { return false; } }", "function orthChartHidden() { try { return window.localStorage.getItem(ORTH_HIDE_KEY) === '1'; } catch (e) { return true; } }")],
  ['file ignored on the chart', rep('pp-dental.js', "  if (__ft !== undefined) return __ft;\n", "")],
  ['history view draws the file', rep('pp-ortho.js', "function orthChartFileTr(isUpper) {\n  if (window.__historyMode) return undefined;\n", "function orthChartFileTr(isUpper) {\n")],
  ['untreated arch drawn', rep('pp-ortho.js', "  if (orthArchKeys(c).indexOf(arch) < 0) return null;\n  c = orthArchCase(c, arch);", "  c = orthArchCase(c, arch);")],
  ['no-wire family drawn fixed', rep('pp-ortho.js', "  return orthHasBrackets(c) ? 'fixed' : 'removable';", "  return 'fixed';")],
  ['retention keeps the file drawing', rep('pp-ortho.js', "function orthFileAppliance(c, arch) {\n  if (!c || c.status !== 'active') return undefined;", "function orthFileAppliance(c, arch) {\n  if (!c || c.status === 'assessment') return undefined;")],
  ['removable file draws brackets', rep('pp-dental.js', "  if (tr.__orthRemovable !== undefined) return !!tr.__orthRemovable;", "")],
  ['a retainer session lends the appliance', rep('pp-ortho.js', "    if (!t || orthTrIsRetainer(t) || (s.status && s.status !== 'completed' && s.status !== 'planned')) continue;", "    if (!t || (s.status && s.status !== 'completed' && s.status !== 'planned')) continue;")],
  ['wire span ignores debonded brackets', rep('pp-ortho.js', "    if (i > -1 && orthBrState(map, n, slots) !== 'none') { if (lo < 0 || i < lo) lo = i; if (i > hi) hi = i; }", "    if (i > -1 && orthBrState(map, n, slots) === 'bracket') { if (lo < 0 || i < lo) lo = i; if (i > hi) hi = i; }")],
  ['wire runs to the third molars', rep('pp-ortho.js', "  return i >= span[0] && i <= span[1];\n}", "  return true;\n}")],
  ['primary teeth lose their wire', rep('pp-ortho.js', "  if (!c || c.status !== 'active') return orthToothOk(num) ? orthWireLegacy(num, orthSlots()) : true;", "  if (!c || c.status !== 'active') return orthWireLegacy(num, orthSlots());")],
  ['retainer drawn with brackets', rep('pp-dental.js', "    if (__orthoRet) {\n      /* المثبّت: لا حاصرات */\n    } else if", "    if (false) {\n    } else if")],
  ['retainer runs the whole arch', rep('pp-dental.js', "var __orthoWire = __orthoRet ? ((+num % 10) <= 3) :", "var __orthoWire = __orthoRet ? true :")],
  ['elastics of a finished visit list', rep('pp-ortho.js', "  if (!c || c.status !== 'active') return [];\n  return orthElasticPairs(", "  if (!c) return [];\n  return orthElasticPairs(")],
  ['elastic pairs repeated', rep('pp-ortho.js', "      if (!seen[k]) { seen[k] = 1; out.push([p[0], p[1]]); }", "      out.push([p[0], p[1]]);")],
  ['layer not redrawn with the chart', rep('pp-dental.js', "  if (typeof orthChartSchedule === 'function') orthChartSchedule();   // ج6: the elastics layer, after layout\n", "")],
  ['layer catches clicks', rep('patient-profile.css', ".orth-el-layer{position:absolute;left:0;top:0;pointer-events:none;", ".orth-el-layer{position:absolute;left:0;top:0;")],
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
