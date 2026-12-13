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
const NAMES = ['clinic-hours.js', 'sched-blocks.js', 'dash-gaps.js', 'appt-views.js', 'migrations/259_clinic_hours_rules.sql', 'settings.html', 'appointments.html', 'index.html', 'migrations/257_clinic_work_hours.sql', 'migrations/263_hours_periods_grant.sql', 'scripts/cache-bust.sh', 'scripts/db-bootstrap.py', 'book.html', 'portal.html'];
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

  /* ── (١ب) M259: دوامٌ مؤقت بتاريخ ودوامٌ ليوم واحد ── */
  const RAM = { id: 'ram', title: 'رمضان', from: '2027-02-08', to: '2027-03-09', hours: { '6': [['10:00', '15:00'], ['20:00', '23:00']], '0': [['10:00', '15:00']] } };
  const FRI1 = { id: 'fri', from: '2027-02-12', to: '2027-02-12', hours: { '5': [['10:00', '13:00']] } };
  const SHUT = { id: 'cls', from: '2027-02-13', to: '2027-02-13', hours: {} };
  const CR = Object.assign({}, LEG, { hours_rules: [RAM, FRI1, SHUT, { id: 'bad', from: '2027-13-01', to: '2027-13-02', hours: {} }, { id: 'rev', from: '2027-03-02', to: '2027-03-01', hours: {} }, { id: 'nomap', from: '2027-02-20', to: '2027-02-20', hours: { '9': [] } }] });
  ok(H.rulesOf(CR).length === 3 && H.rulesOf(LEG).length === 0 && H.rulesOf({ hours_rules: 'x' }).length === 0 && H.hasMap(CR) && H.okYmd('2028-02-29') && !H.okYmd('2027-02-29') && H.daysBetween('2027-02-08', '2027-03-09') === 29,
     '(1b) rules: only valid ones count (bad date · reversed range · bad map dropped); a clinic with rules is «mapped» even on the legacy week');
  ok(eq(H.periodsOn(CR, '2027-02-06'), [[600, 1080]]) && eq(H.periodsOn(CR, '2027-02-20'), [[600, 900], [1200, 1380]]) && eq(H.periodsOn(CR, '2027-02-15'), []) && eq(H.periodsOn(CR, '2027-03-13'), [[600, 1080]]),
     '(1b) a dated rule replaces the week inside its range only: its own periods, its missing weekdays are off, the base week before and after');
  ok(eq(H.periodsOn(CR, '2027-02-12'), [[600, 780]]) && eq(H.periodsOn(CR, '2027-02-13'), []) && H.ruleFor(CR, '2027-02-12').id === 'fri' && H.ruleFor(CR, '2027-02-14').id === 'ram' && H.ruleFor(CR, '2027-04-01') === null,
     '(1b) the shortest range wins: a one-day rule opens a Friday / closes a Saturday inside Ramadan hours');
  ok(H.ruleFor(Object.assign({}, LEG, { hours_rules: [RAM, Object.assign({}, RAM, { id: 'ram2', hours: { '6': [['11:00', '12:00']] } })] }), '2027-02-20').id === 'ram2', '(1b) equal ranges: the later entry wins');
  ok(B.isClosed(B.workHours(CR), '2027-02-20', 1000) && !B.isClosed(B.workHours(CR), '2027-02-20', 1250) && !B.isClosed(B.workHours(CR), '2027-02-12', 700) && B.isClosed(B.workHours(CR), '2027-02-13', 700),
     '(1b) shading follows the rule: the evening shift is open, the break is closed, the opened Friday is open, the closed Saturday is closed');
  ok(eq(G.gapsForDay(G.hoursOf(CR), '2027-02-20', [], [], NaN).map(g => [g.startMin, g.endMin]), [[600, 900], [1200, 1380]]) && G.gapsForDay(G.hoursOf(CR), '2027-02-13', [], [], NaN).length === 0
     && G.nextWorkDay(G.hoursOf(CR), '2027-02-11').day === '2027-02-12' && G.nextWorkDay(G.hoursOf(CR), '2027-02-12').day === '2027-02-14',
     '(1b) gaps and the next working day follow the rule (evening shift beyond the weekly envelope · opened Friday · closed Saturday)');
  const M9 = F['migrations/259_clinic_hours_rules.sql'], AV = F['appt-views.js'];
  ok(/ADD CONSTRAINT clinic_settings_hours_rules_ok CHECK \(public\._clinic_hours_rules_ok\(hours_rules\)\)/.test(M9) && /jsonb_array_length\(p\) > 30/.test(M9) && /IF dt < df OR \(dt - df\) > 366 THEN RETURN false;/.test(M9)
     && /NOT public\._clinic_hours_ok\(r -> 'hours', true\)/.test(M9) && /BEGIN df := f::date; dt := t::date; EXCEPTION WHEN others THEN RETURN false; END;/.test(M9),
     '(1b) M259 CHECK: a list of at most 30 rules with real dates, a range within a year and a valid map');
  ok(/ORDER BY \(\(r\.v ->> 'to'\)::date - \(r\.v ->> 'from'\)::date\), r\.ord DESC\s+LIMIT 1/.test(M9) && /WHERE cs\.work_hours IS NOT NULL AND NOT EXISTS \(SELECT 1 FROM rule\)/.test(M9)
     && /WHERE p\.d = s\.d AND s\.t >= p\.s AND s\.t::interval \+ make_interval\(mins => s\.dur\) <= p\.e::interval/.test(M9),
     '(1b) M259: the server resolves a date the same way (shortest range, later on a tie; rule → map → legacy) and closes slots per DATE');
  ok(/REVOKE ALL ON FUNCTION public\._clinic_hours_on\(uuid, date\) FROM PUBLIC, anon, authenticated;/.test(M9) && /REVOKE ALL ON FUNCTION public\._clinic_closed_slots\(uuid, date, date\) FROM PUBLIC, anon, authenticated;/.test(M9)
     && /IF public\.tenant_access_level\(p_clinic\) <> 'full' THEN RETURN; END IF;/.test(M9) && /IF v_status IN \('new','rejected','suspended'\) THEN RETURN; END IF;/.test(M9) && /IF v_allowed IS FALSE THEN RETURN; END IF;/.test(M9)
     && /AND cs\.booking_enabled = true/.test(M9) && /AND cs\.booking_slot_minutes BETWEEN 10 AND 240;/.test(M9) && /LEAST\(cs\.booking_work_start, x\.s\), GREATEST\(cs\.booking_work_end, x\.e\)/.test(M9),
     '(1b) M259: internal functions stay internal; booking_clinic_info keeps its three gates and only widens the envelope');
  ok(/_k3ComputeRange\(dayEvts\.concat\(_blockPseudoEvts\(dayBlocks\)\)\.concat\(_hoursPseudoEvts\(\[ds\]\)\)\)/.test(AV) && /\.concat\(_hoursPseudoEvts\(days\.map\(function \(d\) \{ return d\.ds; \}\)\)\)\)/.test(AV) && /var sp = H\.spanOn\(cs, ds\);/.test(AV),
     '(1b) the calendar grid stretches to that day\'s working hours (an evening shift past 8 pm is visible)');
  const rsave = (S0 => (S0.match(/async function saveHoursRule\(\) \{[\s\S]*?\n\}\n/) || [''])[0])(F['settings.html']);
  ok(/if \(window\.SyDentSub && window\.SyDentSub\.blockReadOnly\(\)\) return;/.test(rsave) && /if \(to < today\)/.test(rsave) && /H\.daysBetween\(from, to\) > 366/.test(rsave) && /if \(got\.error\) \{ showToast\('⚠️ ' \+ got\.error, true\); return; \}/.test(rsave)
     && /list\.length >= H\.MAX_RULES/.test(rsave) && /\.upsert\(\{ owner_id: currentUser\.id, hours_rules: list, updated_at: new Date\(\)\.toISOString\(\) \}, \{ onConflict: 'owner_id' \}\)/.test(F['settings.html']),
     '(1b) settings: a rule is validated (dates · a year at most · periods · the cap) before one named-column write');
  ok(/<span class="ch-rule-t">' \+ \(r\.title \? chEsc\(r\.title\)/.test(F['settings.html']) && F['settings.html'].includes('+ chEsc(r.id) +') && F['settings.html'].includes('ch-rule-del" onclick="deleteHoursRule(') && /SyDialog\.confirm\(\{ title: 'حذف الدوام المؤقت'/.test(F['settings.html']),
     '(1b) settings: the free-text title is escaped; delete asks first');
  ok(/var fresh = await chRulesFresh\(\);\n  if \(!fresh\) \{ btn\.disabled = false; return; \}\n  var list = fresh\.filter\(/.test(F['settings.html']) && /var fresh = await chRulesFresh\(\);\n  if \(!fresh\) return;\n  await chRulesWrite\(fresh\.filter\(/.test(F['settings.html'])
     && /select\('hours_rules'\)\.eq\('owner_id', currentUser\.id\)\.maybeSingle\(\)/.test(F['settings.html']) && !/async function saveHoursRule\(\) \{\n  if \(!currentUser \|\| !CLINIC_SETTINGS_WA\) return;/.test(F['settings.html']),
     '(1b) settings: save and delete re-read the list from the database first (an edit from another device is kept; a failed read writes nothing); no silent no-op without a settings row');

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
  /* M263: المشغِّلُ SECURITY INVOKER يعمل بدور العيادة — كلُّ دالةٍ يستدعيها يجب أن تكون منفَّذةً لـauthenticated (13/12/2026: «permission denied for function _hours_periods») */
  const trg = (M.match(/CREATE OR REPLACE FUNCTION public\._clinic_settings_hours_sync\(\)[\s\S]*?\$\$;/) || [''])[0];
  const M3 = F['migrations/263_hours_periods_grant.sql'];
  ok(!/SECURITY DEFINER/.test(trg) && /public\._hours_periods\(NEW\.work_hours/.test(trg)
     && /GRANT EXECUTE ON FUNCTION public\._hours_periods\(jsonb, integer\) TO authenticated, service_role;/.test(M3) && /REVOKE ALL ON FUNCTION public\._hours_periods\(jsonb, integer\) FROM anon;/.test(M3)
     && !/GRANT[^;]*_clinic_closed_slots|GRANT[^;]*_clinic_hours_on|GRANT[^;]*_provider_off_slots/.test(M3),
     '(5) M263: the invoker trigger runs as the clinic — the pure reader it calls is granted to authenticated (anon stays out; the definer readers stay internal)');
  ok(!/work_hours|booking_from|_clinic_closed_slots/.test(F['book.html']) && !/work_hours|_clinic_closed_slots/.test(F['portal.html']), '(5) book.html and portal.html are untouched');
  ok(F['scripts/db-bootstrap.py'].indexOf("'migrations/257_clinic_work_hours.sql'") > F['scripts/db-bootstrap.py'].indexOf("'migrations/255_login_gate.sql'"), '(5) the bootstrap plan carries the migration after 255');

  /* ── (٦) التوصيل ── */
  ['settings.html', 'appointments.html', 'index.html'].forEach(p => {
    const m = F[p].match(/<script src="clinic-hours\.js\?v=([0-9a-z]+)"><\/script>\n<script src="sched-blocks\.js\?v=([0-9a-z]+)"><\/script>/);
    ok(m && m[1] === m[2] && F[p].split('clinic-hours.js?v=').length === 2, '(6) ' + p + ': the module loads once, right before sched-blocks.js, on the fleet token');
  });
  ok(F['scripts/cache-bust.sh'].split('staff-leaves\\.js|clinic-hours\\.js|').length === 3, '(6) cache-bust knows the module in both lists');
  ok(/booking_slot_minutes, work_hours, hours_rules, production_goal_syp/.test(F['index.html']), '(6) the dashboard reads the map and the dated rules with the legacy columns');
  ok(!/addEventListener\(|document\.|\.from\(/.test(F['clinic-hours.js'].replace(/\/\*[\s\S]*?\*\//g, '')), '(6) the module is pure: no DOM, no listeners, no database');
  return { pass, fail, bad };
}

const r = run(LIVE);
r.bad.forEach(m => console.log('FAIL', m));
let total = r.pass + r.fail, failed = r.fail;
if (process.argv.includes('--self-test')) {
  const rep = (f, a, b) => [f, a, b];
  const muts = [
    ['rule ignored, base week always', rep('clinic-hours.js', "if (r) return mapOf(r.hours)[String(dowOf(ymd))] || [];", '')],
    ['longest range wins', rep('clinic-hours.js', 'if (len <= bestLen) { best = r; bestLen = len; }', 'if (len >= bestLen || !best) { best = r; bestLen = len; }')],
    ['earlier entry wins a tie', rep('clinic-hours.js', 'if (len <= bestLen) { best = r; bestLen = len; }', 'if (len < bestLen) { best = r; bestLen = len; }')],
    ['rule applies outside its range', rep('clinic-hours.js', 'if (ymd < r.from || ymd > r.to) return;', 'if (ymd < r.from) return;')],
    ['invalid rule kept', rep('clinic-hours.js', "return r && okYmd(r.from) && okYmd(r.to) && r.to >= r.from && !!mapOf(r.hours);", 'return !!r && !!mapOf(r.hours);')],
    ['rules do not make the clinic mapped', rep('clinic-hours.js', ' || rulesOf(cs).length));', '));')],
    ['M259 unbounded list', rep('migrations/259_clinic_hours_rules.sql', "jsonb_typeof(p) <> 'array' OR jsonb_array_length(p) > 30", "jsonb_typeof(p) <> 'array'")],
    ['M259 rule map unchecked', rep('migrations/259_clinic_hours_rules.sql', "IF r -> 'hours' IS NULL OR NOT public._clinic_hours_ok(r -> 'hours', true) THEN RETURN false; END IF;", '')],
    ['M259 longest range wins on the server', rep('migrations/259_clinic_hours_rules.sql', "ORDER BY ((r.v ->> 'to')::date - (r.v ->> 'from')::date), r.ord DESC", "ORDER BY ((r.v ->> 'to')::date - (r.v ->> 'from')::date) DESC, r.ord DESC")],
    ['M259 subscription gate dropped', rep('migrations/259_clinic_hours_rules.sql', "  IF public.tenant_access_level(p_clinic) <> 'full' THEN RETURN; END IF;\n", '')],
    ['M259 hours function public', rep('migrations/259_clinic_hours_rules.sql', 'REVOKE ALL ON FUNCTION public._clinic_hours_on(uuid, date) FROM PUBLIC, anon, authenticated;', '')],
    ['calendar range ignores the hours', rep('appt-views.js', '.concat(_hoursPseudoEvts([ds]))', '')],
    ['rule saved without validation', rep('settings.html', "  if (got.error) { showToast('⚠️ ' + got.error, true); return; }\n  /* ما انتهى", "  /* ما انتهى")],
    ['rule save from the page copy', rep('settings.html', "  var fresh = await chRulesFresh();\n  if (!fresh) { btn.disabled = false; return; }\n  var list = fresh.filter(", "  var fresh = window.SyClinicHours.rulesOf(CLINIC_SETTINGS_WA);\n  var list = fresh.filter(")],
    ['rule delete from the page copy', rep('settings.html', "  var fresh = await chRulesFresh();\n  if (!fresh) return;\n  await chRulesWrite(fresh.filter(", "  var fresh = cur;\n  await chRulesWrite(fresh.filter(")],
    ['rule title not escaped', rep('settings.html', "(r.title ? chEsc(r.title) :", "(r.title ? r.title :")],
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
    ['trigger callee not granted to the clinic', rep('migrations/263_hours_periods_grant.sql', 'GRANT EXECUTE ON FUNCTION public._hours_periods(jsonb, integer) TO authenticated, service_role;', '')],
    ['pure reader opened to anon', rep('migrations/263_hours_periods_grant.sql', 'REVOKE ALL ON FUNCTION public._hours_periods(jsonb, integer) FROM anon;', 'GRANT EXECUTE ON FUNCTION public._hours_periods(jsonb, integer) TO anon;')],
    ['closed-slots function public', rep('migrations/257_clinic_work_hours.sql', 'REVOKE ALL ON FUNCTION public._clinic_closed_slots(uuid, date, date) FROM PUBLIC, anon, authenticated;', '')],
    ['module after its consumer', rep('appointments.html', '<script src="clinic-hours.js?v=', '<script src="clinic-hours-x.js?v=')],
    ['cache-bust misses the module', rep('scripts/cache-bust.sh', 'staff-leaves\\.js|clinic-hours\\.js|', 'staff-leaves\\.js|')],
    ['dashboard does not read the map', rep('index.html', 'booking_slot_minutes, work_hours, hours_rules, production_goal_syp', 'booking_slot_minutes, production_goal_syp')]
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
