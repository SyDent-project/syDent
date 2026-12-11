/* M257 — مثبتُ دوام العيادة (كل يومٍ بساعاته · فترتان باليوم) — مستقل، على الملفات الحيّة.
   (١) clinic-hours.js: الخريطة · النموذجُ القديم · المغلق بين الفترتين · المغلّف · جمعُ النموذج ورسائلُه.
   (٢) sched-blocks.js: التظليلُ من الخريطة حين توجد، ومن النموذج القديم كما كان حين تغيب.
   (٣) dash-gaps.js: يومُ العمل ومداه من الخريطة، وما بين الفترتين ليس فجوةً تُملأ.
   (٤) settings.html: بطاقةٌ مستقلة فوق بطاقة الحجز · الحفظُ يرسل الخريطة وحدها · بطاقةُ الحجز لا تكتب أعمدةَ الدوام.
   (٥) الهجرة 257: القيد · المشغِّل · فرعُ (d) · الدوالُّ الداخلية بلا صلاحية · book.html وportal.html لم يُمسّا.
   (٦) التوصيل: الوحدةُ قبل sched-blocks.js بالتوكن نفسه · cache-bust يعرفها · اللوحةُ تقرأ العمود.
   --self-test: كلُّ طفرةٍ يجب أن تحمّر توكيداً واحداً على الأقل. */
'use strict';
const fs = require('fs'), path = require('path'), vm = require('vm');
const ROOT = path.join(__dirname, '..');
const NAMES = ['clinic-hours.js', 'sched-blocks.js', 'dash-gaps.js', 'settings.html', 'appointments.html', 'index.html', 'migrations/257_clinic_work_hours.sql', 'scripts/cache-bust.sh', 'scripts/db-bootstrap.py', 'book.html', 'portal.html'];
const LIVE = {}; NAMES.forEach(n => { LIVE[n] = fs.readFileSync(path.join(ROOT, n), 'utf8'); });

function run(F) {
  let pass = 0, fail = 0; const bad = [];
  const ok = (c, m) => { if (c) pass++; else { fail++; bad.push(m); } };
  const eq = (a, b) => JSON.stringify(a) === JSON.stringify(b);
  let H, B, G;
  try {
    const ctx = { console: { warn() {}, log() {} } }; ctx.window = ctx; vm.createContext(ctx);
    vm.runInContext(F['clinic-hours.js'], ctx); vm.runInContext(F['sched-blocks.js'], ctx); vm.runInContext(F['dash-gaps.js'], ctx);
    H = ctx.SyClinicHours; B = ctx.SyDentBlocks; G = ctx.SyDentGaps;
  } catch (e) { ok(false, 'modules load: ' + e.message); return { pass, fail, bad }; }

  /* ── (١) المنطقُ النقي ── */
  const MAP = { '6': [['09:00', '13:00'], ['16:00', '20:00']], '0': [['10:00', '15:00']], '4': [['09:00', '14:00']] };
  const LEG = { booking_work_days: '0,1,2,3,4,6', booking_work_start: '10:00:00', booking_work_end: '18:00:00', booking_slot_minutes: 30 };
  const CS = Object.assign({}, LEG, { work_hours: MAP, booking_work_days: '0,4,6', booking_work_start: '09:00', booking_work_end: '20:00' });
  const SAT = '2026-12-12', SUN = '2026-12-13', MON = '2026-12-14', THU = '2026-12-17', FRI = '2026-12-18';
  ok(eq(H.mapOf(MAP)['6'], [[540, 780], [960, 1200]]) && eq(H.mapOf({ '2': ['09:00', '12:00'] })['2'], [[540, 720]]), '(1) map: two periods in minutes; the flat single pair is accepted');
  ok(H.mapOf({ '7': [['09:00', '12:00']] }) === null && H.mapOf({ '1': [['12:00', '09:00']] }) === null && H.mapOf({ '1': [['09:00', '13:00'], ['12:00', '15:00']] }) === null
     && H.mapOf({ '1': [['09:00', '10:00'], ['11:00', '12:00'], ['13:00', '14:00']] }) === null && H.mapOf({ '1': [['25:00', '26:00']] }) === null && H.mapOf([]) === null,
     '(1) map: bad weekday · end before start · overlap · three periods · bad clock · not an object ⇒ rejected whole');
  ok(!H.hasMap(LEG) && H.hasMap(CS) && !H.hasMap(Object.assign({}, LEG, { work_hours: {} })), '(1) hasMap: only a non-empty valid map');
  ok(eq(H.periodsOn(LEG, SAT), [[600, 1080]]) && eq(H.periodsOn(LEG, FRI), []) && H.periodsOn(null, SAT) === null && H.periodsOn({}, SAT) === null, '(1) legacy model: one period on working days, none on the day off, null when undefined');
  ok(eq(H.periodsOn(CS, SAT), [[540, 780], [960, 1200]]) && eq(H.periodsOn(CS, MON), []) && eq(H.periodsOn(CS, THU), [[540, 840]]), '(1) the map wins over the legacy columns, per weekday');
  ok(H.isOpen(CS, SAT, 540) && H.isOpen(CS, SAT, 779) && !H.isOpen(CS, SAT, 780) && !H.isOpen(CS, SAT, 900) && H.isOpen(CS, SAT, 960) && !H.isOpen(CS, SAT, 1200) && !H.isOpen(CS, MON, 600) && H.isOpen(null, SAT, 0),
     '(1) isOpen: inside either period · closed between them and after the end · closed all day off · open when undefined');
  ok(eq(H.closedWithin(CS, SAT, 540, 1200), [[780, 960]]) && eq(H.closedWithin(CS, SUN, 540, 1200), [[540, 600], [900, 1200]]) && eq(H.closedWithin(CS, MON, 540, 600), [[540, 600]]) && eq(H.closedWithin(LEG, SAT, 600, 1080), []),
     '(1) closedWithin: the break between periods · before/after a shorter day · a whole day off · nothing for a full legacy day');
  ok(eq(H.spanOn(CS, SAT), { startMin: 540, endMin: 1200 }) && H.spanOn(CS, MON) === null && eq(H.envelope(H.mapOf(MAP)), { days: [0, 4, 6], startMin: 540, endMin: 1200 }) && H.envelope({}) === null, '(1) span and envelope');
  ok(eq(H.toStore(H.mapOf(MAP)), { '0': [['10:00', '15:00']], '4': [['09:00', '14:00']], '6': [['09:00', '13:00'], ['16:00', '20:00']] }), '(1) toStore round-trips the stored shape');
  const row = (d, on, a, b, two, c, e) => ({ dow: d, on: on, p1: [a, b], two: !!two, p2: [c || '', e || ''] });
  ok(eq(H.collect([row(6, true, '09:00', '13:00', true, '16:00', '20:00'), row(5, false, '', '')]).map, { '6': [[540, 780], [960, 1200]] }), '(1) collect: enabled days only, both periods');
  ok(/واحداً على الأقل/.test(H.collect([row(6, false, '', '')]).error || '') && eq(H.collect([row(6, false, '', '')], true).map, {}), '(1) collect: at least one day, unless an all-closed schedule is allowed');
  ok(/السبت/.test(H.collect([row(6, true, '13:00', '09:00')]).error || '') && /الثانية يجب أن تبدأ بعد نهاية الأولى/.test(H.collect([row(6, true, '09:00', '13:00', true, '12:00', '15:00')]).error || '')
     && /الفترة الثانية/.test(H.collect([row(6, true, '09:00', '13:00', true, '', '')]).error || '') && /أدخل بداية ونهاية دوام يوم الأحد/.test(H.collect([row(0, true, '', '18:00')]).error || ''),
     '(1) collect: each refusal names its weekday (end before start · overlap · empty second period · missing time)');

  /* ── (٢) التظليل ── */
  const whL = B.workHours(LEG), whM = B.workHours(CS);
  ok(whL && !B.isClosed(whL, SAT, 600) && B.isClosed(whL, SAT, 599) && B.isClosed(whL, SAT, 1080) && B.isClosed(whL, FRI, 700), '(2) shading: the legacy model behaves as before');
  ok(whM && !B.isClosed(whM, SAT, 540) && B.isClosed(whM, SAT, 800) && !B.isClosed(whM, SAT, 1000) && B.isClosed(whM, THU, 850) && B.isClosed(whM, MON, 700) && !B.isClosed(whM, SUN, 600) && B.isClosed(whM, SUN, 560),
     '(2) shading: per weekday — the break between two shifts, the short Thursday, the day off, a later Sunday start');

  /* ── (٣) الفجوات ── */
  const hM = G.hoursOf(CS), hL = G.hoursOf(LEG);
  ok(eq(G.gapsForDay(hM, SAT, [], [], NaN).map(g => [g.startMin, g.endMin]), [[540, 780], [960, 1200]]), '(3) gaps: the break between periods is not a gap');
  ok(eq(G.gapsForDay(hM, THU, [{ date: THU, time: '10:00', duration: 60, status: 'confirmed' }], [], NaN).map(g => [g.startMin, g.endMin]), [[540, 600], [660, 840]]) && G.gapsForDay(hM, MON, [], [], NaN).length === 0
     && G.gapsForDay(G.hoursOf(Object.assign({}, CS, { booking_work_days: '0,1,2,3,4,6' })), MON, [], [], NaN).length === 0,
     '(3) gaps: the day ends at ITS closing time; a day off has none');
  const h3 = G.hoursOf(Object.assign({}, LEG, { work_hours: { '6': [['09:00', '13:00']], '0': [['09:15', '15:00']] }, booking_work_days: '0,6', booking_work_start: '09:00', booking_work_end: '15:00' }));
  ok(G.gapsForDay(h3, SUN, [], [], 560)[0].startMin === 585, '(3) gaps: «from now» rounds up on THAT day\'s grid (09:15 start ⇒ 09:45, not the envelope\'s 09:30)');
  ok(eq(G.gapsForDay(hL, SAT, [], [], NaN).map(g => [g.startMin, g.endMin]), [[600, 1080]]) && G.gapsForDay(hL, FRI, [], [], NaN).length === 0, '(3) gaps: the legacy model as before');
  ok(G.nextWorkDay(hM, SAT).day === SUN && G.nextWorkDay(hM, SUN).day === THU && G.nextWorkDay(hL, THU).day === '2026-12-19', '(3) next working day follows the map (Sunday → Thursday) and the legacy days (Thursday → Saturday)');

  /* ── (٤) الإعدادات ── */
  const S = F['settings.html'];
  const iH = S.indexOf('id="clinicHoursSection"'), iB = S.indexOf('id="bookingSection"');
  ok(iH > 0 && iB > iH && S.indexOf('id="btnSaveHours"') > iH && S.indexOf('id="btnSaveHours"') < iB, '(4) the hours card is its own section above the booking card, with its own save button');
  const save = (S.match(/async function saveClinicHours\(\) \{[\s\S]*?\n\}\n/) || [''])[0];
  ok(/if \(window\.SyDentSub && window\.SyDentSub\.blockReadOnly\(\)\) return;/.test(save) && /H\.collect\(chRows\(\), false\)/.test(save) && /if \(got\.error\) \{ showToast\('⚠️ ' \+ got\.error, true\); return; \}/.test(save),
     '(4) save: read-only gate first, then validation refuses before any write');
  ok(/\.upsert\(\{ owner_id: currentUser\.id, work_hours: stored, updated_at: new Date\(\)\.toISOString\(\) \}, \{ onConflict: 'owner_id' \}\)/.test(save) && !/booking_work_/.test(save.split('if (CLINIC_SETTINGS_WA)')[0].replace(/\/\*[\s\S]*?\*\//g, '')),
     '(4) save: named columns only — the map; the server derives the legacy columns');
  const bsave = (S.match(/async function saveBookingSettings\(\) \{[\s\S]*?\n\}\n/) || [''])[0];
  ok(bsave && !/booking_work_(days|start|end)/.test(bsave) && /booking_from: bkFrom,\s*booking_to: bkTo,/.test(bsave), '(4) the booking save no longer writes working days/hours; it writes the patient window');
  ok(/await loadClinicHours\(\);[^\n]*\n\s*await loadBookingSettings\(\);/.test(S) && /\[onclick\*="saveClinicHours\("\]/.test(S.slice(0, S.indexOf('</style>'))), '(4) hours load before (and independent of) the plan-locked booking card; save hidden in read-only');
  ok(/if \(row && !\('work_hours' in row\)\)/.test(S) && /id="hoursMigNotice"/.test(S), '(4) before the migration the card says so and cannot save');

  /* ── (٥) الهجرة ── */
  const M = F['migrations/257_clinic_work_hours.sql'];
  ok(/ADD CONSTRAINT clinic_settings_work_hours_ok CHECK \(public\._clinic_hours_ok\(work_hours, false\)\)/.test(M) && /jsonb_array_length\(v\) NOT BETWEEN 1 AND 2/.test(M) && /IF prev IS NOT NULL AND a < prev THEN RETURN false;/.test(M) && /RETURN n > 0 OR p_allow_empty;/.test(M),
     '(5) CHECK: one or two ascending periods per weekday; the base map may not be empty');
  ok(/BEFORE INSERT OR UPDATE ON public\.clinic_settings/.test(M) && /string_agg\(DISTINCT k\.key, ',' ORDER BY k\.key\), min\(p\.s\), max\(p\.e\)/.test(M) && /NEW\.work_hours := NULL;/.test(M),
     '(5) trigger: legacy columns = distinct days + envelope; a legacy-only edit by an old client puts the legacy model back');
  ok(/OR EXISTS \(SELECT 1 FROM shut c WHERE c\.d = s\.d AND c\.t = s\.t\);/.test(M) && /s\.t >= p\.s AND s\.t::interval \+ make_interval\(mins => s\.dur\) <= p\.e::interval/.test(M)
     && /cs\.booking_from IS NOT NULL AND s\.t < cs\.booking_from/.test(M) && /s\.t::interval \+ make_interval\(mins => s\.dur\) > cs\.booking_to::interval/.test(M),
     '(5) blocked slots: branch (d) — a slot must sit wholly inside a period and inside the patient window');
  ok(/REVOKE ALL ON FUNCTION public\._clinic_closed_slots\(uuid, date, date\) FROM PUBLIC, anon, authenticated;/.test(M) && /REVOKE ALL ON FUNCTION public\._hours_periods\(jsonb, integer\) FROM PUBLIC, anon, authenticated;/.test(M)
     && /REVOKE ALL ON FUNCTION public\._clinic_hours_ok\(jsonb, boolean\) FROM PUBLIC, anon;/.test(M) && (M.match(/SECURITY DEFINER SET search_path = public/g) || []).length === 2,
     '(5) internal functions are not callable by anon/authenticated; definers pin search_path');
  ok(!/work_hours|booking_from|_clinic_closed_slots/.test(F['book.html']) && !/work_hours|_clinic_closed_slots/.test(F['portal.html']), '(5) book.html and portal.html are untouched');
  ok(F['scripts/db-bootstrap.py'].indexOf("'migrations/257_clinic_work_hours.sql'") > F['scripts/db-bootstrap.py'].indexOf("'migrations/255_login_gate.sql'"), '(5) the bootstrap plan carries the migration after 255');

  /* ── (٦) التوصيل ── */
  ['settings.html', 'appointments.html', 'index.html'].forEach(p => {
    const m = F[p].match(/<script src="clinic-hours\.js\?v=([0-9a-z]+)"><\/script>\n<script src="sched-blocks\.js\?v=([0-9a-z]+)"><\/script>/);
    ok(m && m[1] === m[2] && F[p].split('clinic-hours.js?v=').length === 2, '(6) ' + p + ': the module loads once, right before sched-blocks.js, on the fleet token');
  });
  ok(F['scripts/cache-bust.sh'].split('staff-leaves\\.js|clinic-hours\\.js|').length === 3, '(6) cache-bust knows the module in both lists');
  ok(/booking_slot_minutes, work_hours, production_goal_syp/.test(F['index.html']), '(6) the dashboard reads the map with the legacy columns');
  ok(!/addEventListener\(|document\.|\.from\(/.test(F['clinic-hours.js'].replace(/\/\*[\s\S]*?\*\//g, '')), '(6) the module is pure: no DOM, no listeners, no database');
  return { pass, fail, bad };
}

const r = run(LIVE);
r.bad.forEach(m => console.log('FAIL', m));
let total = r.pass + r.fail, failed = r.fail;
if (process.argv.includes('--self-test')) {
  const rep = (f, a, b) => [f, a, b];
  const muts = [
    ['overlapping periods accepted', rep('clinic-hours.js', 'e <= s || s < prev', 'e <= s')],
    ['three periods accepted', rep('clinic-hours.js', 'if (list.length > MAX_PERIODS) return null;', '')],
    ['closing minute counted open', rep('clinic-hours.js', 'if (min >= p[i][0] && min < p[i][1]) return true;', 'if (min >= p[i][0] && min <= p[i][1]) return true;')],
    ['map ignored, legacy always', rep('clinic-hours.js', "if (m && Object.keys(m).length) return m;", '')],
    ['break not closed', rep('clinic-hours.js', 'if (x[0] > cur) out.push([cur, x[0]]);', '')],
    ['second period may start early', rep('clinic-hours.js', "if (s2 < e1) return { error: 'يوم ' + nm + ': الفترة الثانية يجب أن تبدأ بعد نهاية الأولى.' };", '')],
    ['empty schedule saved', rep('clinic-hours.js', "if (!n && !allowEmpty) return { error: 'اختر يوم دوام واحداً على الأقل.' };", '')],
    ['shading ignores the map', rep('sched-blocks.js', 'return !window.SyClinicHours.isOpen(wh.cs, dateYmd, min);', 'return false;')],
    ['gaps fill the break', rep('dash-gaps.js', 'window.SyClinicHours.closedWithin(h.cs, day, h.startMin, h.endMin).forEach(function (c) { busy.push([c[0], c[1]]); });', '')],
    ['gaps keep the envelope for every day', rep('dash-gaps.js', 'h = { days: h.days, startMin: sp.startMin, endMin: sp.endMin, slot: h.slot, cs: h.cs };', '')],
    ['work day from the legacy days', rep('dash-gaps.js', 'if (mapped(h)) return !!window.SyClinicHours.spanOn(h.cs, ymd);', '')],
    ['save skips the read-only gate', rep('settings.html', "async function saveClinicHours() {\n  if (!currentUser) return;\n  if (window.SyDentSub && window.SyDentSub.blockReadOnly()) return;", "async function saveClinicHours() {\n  if (!currentUser) return;")],
    ['booking save writes hours again', rep('settings.html', 'booking_from: bkFrom,', "booking_work_start: '10:00', booking_from: bkFrom,")],
    ['hours load after the booking lock', rep('settings.html', '  await loadClinicHours();', '  void 0;')],
    ['empty base map allowed by the CHECK', rep('migrations/257_clinic_work_hours.sql', 'CHECK (public._clinic_hours_ok(work_hours, false))', 'CHECK (public._clinic_hours_ok(work_hours, true))')],
    ['duplicate weekday in derived days', rep('migrations/257_clinic_work_hours.sql', "string_agg(DISTINCT k.key, ',' ORDER BY k.key)", "string_agg(k.key, ',' ORDER BY k.key)")],
    ['slot may overhang a period', rep('migrations/257_clinic_work_hours.sql', 's.t >= p.s AND s.t::interval + make_interval(mins => s.dur) <= p.e::interval', 's.t >= p.s AND s.t < p.e')],
    ['branch (d) dropped', rep('migrations/257_clinic_work_hours.sql', '     OR EXISTS (SELECT 1 FROM shut c WHERE c.d = s.d AND c.t = s.t);', ';')],
    ['closed-slots function public', rep('migrations/257_clinic_work_hours.sql', 'REVOKE ALL ON FUNCTION public._clinic_closed_slots(uuid, date, date) FROM PUBLIC, anon, authenticated;', '')],
    ['module after its consumer', rep('appointments.html', '<script src="clinic-hours.js?v=', '<script src="clinic-hours-x.js?v=')],
    ['cache-bust misses the module', rep('scripts/cache-bust.sh', 'staff-leaves\\.js|clinic-hours\\.js|', 'staff-leaves\\.js|')],
    ['dashboard does not read the map', rep('index.html', 'booking_slot_minutes, work_hours, production_goal_syp', 'booking_slot_minutes, production_goal_syp')]
  ];
  let red = 0;
  muts.forEach(([name, [f, a, b]]) => {
    if (!LIVE[f].includes(a)) { console.log('FAIL mutation anchor missing:', name); failed++; return; }
    const F2 = Object.assign({}, LIVE); F2[f] = LIVE[f].split(a).join(b);
    let rr; try { rr = run(F2); } catch (e) { rr = { fail: 1 }; }
    if (rr.fail > 0) red++; else console.log('MUTANT SURVIVED:', name);
  });
  total += muts.length; failed += muts.length - red;
  console.log((failed ? '❌' : '✅') + ' prove-clinic-hours: ' + (r.pass) + '/' + (r.pass + r.fail) + ' · mutants ' + red + '/' + muts.length);
} else console.log((failed ? '❌' : '✅') + ' prove-clinic-hours: ' + (total - failed) + '/' + total);
process.exit(failed ? 1 : 0);
