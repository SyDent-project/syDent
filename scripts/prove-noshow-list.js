/* v504 — مثبتُ قائمة «غابوا ولم يعيدوا الحجز» (patients.html · PRM) وقاعدةِ M156 للبوابة — مستقل، على الملفات الحيّة.
   (١) prmNoShowCompute: آخرُ موعدٍ منتهٍ للمريض هو الحَكَم — غيابٌ/broken ⇒ بالقائمة؛ إلغاءٌ بلا موعدٍ آخر بنفس اليوم ⇒ بالقائمة؛
       إلغاءٌ مع إعادةِ جدولةٍ بنفس اليوم أو مكتملٌ لاحقاً ⇒ لا؛ المخطّطُ وبلا مريض يُتجاهلان؛ الترتيبُ بالتاريخ ثم الوقت.
   (٢) prmNoShowList: يستثني من عاد وحجز (prmUpcomingApptPatients) ومن تواصلنا معه ضمن التهدئة (prmRecentRecalls)؛ الأحدثُ أولاً.
   (٣) الرسالة (M307): قالبُ العيادة من الإعدادات أو الافتراضي · {appt_outcome} بحسب ما جرى (غاب / أُلغي) · سطرُ الرقم أو الحجز بلا قيمة يُحذف.
   (٤) الربط: التبويب والعرض وخريطةُ prmSwitchTab والشارة وopenPrmModal وإعادةُ الرسم بعد «تم التواصل» والاستعلامُ المحصور.
   (٥) M156: البوابةُ تُغلق الفترةَ حين تشملها فترةٌ عامّة أو كلُّ الأطباء النشطين أو كلُّ الكراسي النشطة.
   (٦) بطاقةُ المريض: صفُّ «غاب عن موعده» بقائمة واتساب — متى يظهر ومتى لا، ونفسُ نصِّ «غابوا».
   --self-test: كلُّ الطفرات لا بدّ أن تحمّر. */
'use strict';
const fs = require('fs'), vm = require('vm'), path = require('path');
const ROOT = path.join(__dirname, '..');
const read = f => fs.readFileSync(path.join(ROOT, f), 'utf8');
const SRC = read('patients.html');
let pass = 0, fail = 0;
const ok = (c, m) => { if (c) pass++; else { fail++; console.log('FAIL', m); } };
function ext(src, name) { const i = src.indexOf(name); if (i < 0) throw new Error('missing ' + name); let j = src.indexOf('{', i), d = 0, k = j; for (; k < src.length; k++) { const c = src[k]; if (c === '{') d++; else if (c === '}') { d--; if (!d) break; } } return src.slice(i, k + 1); }
const A = (pid, date, status, extra) => Object.assign({ id: pid + date + status, patient_id: pid, date, status }, extra || {});

const INIT = read('supabase-init.js'), WA = read('pp-wa.js');
const CUR = { init: INIT, wa: WA };
function load(src, env, init) {
  const ctx = Object.assign({ Object, Array, String, Date, Math, parseInt, console, currentUser: null }, env || {});
  vm.createContext(ctx);
  require('./prove-clinic-msg.js').install(ctx, init || CUR.init);
  const tpl = /var DEFAULT_NOSHOW_TPL = '((?:[^'\\]|\\.)*)';/.exec(src);
  vm.runInContext('var PRM_NOSHOW_DAYS = 90; var PRM_COOLDOWN_DAYS = 30; var DEFAULT_NOSHOW_TPL = \'' + (tpl ? tpl[1] : '') + '\'; var PRM_NOSHOW_TPL = this.TPL || \'\';\n' + ext(src, 'function prmNoShowCompute') + '\n' + ext(src, 'function prmNoShowList') + '\n' + ext(src, 'function prmNoShowMsg') + '\n' + ext(src, 'function prmApplyPlaceholders') + '\nthis.C = prmNoShowCompute; this.L = prmNoShowList; this.M = prmNoShowMsg;', ctx);
  return ctx;
}
function suite(src) {
  const c = load(src).C;
  ok(c([A('p', '2026-09-20', 'no_show')]).p && c([A('p', '2026-09-20', 'no_show')]).p.status === 'no_show', 'compute: last = no_show → listed');
  ok(c([A('p', '2026-09-20', 'broken')]).p && c([A('p', '2026-09-20', 'broken')]).p.status === 'broken', 'compute: legacy broken → listed');
  ok(!('p' in c([A('p', '2026-09-10', 'no_show'), A('p', '2026-09-20', 'completed')])), 'compute: came back and completed later → not listed');
  ok(c([A('p', '2026-09-10', 'completed'), A('p', '2026-09-20', 'no_show')]).p.date === '2026-09-20', 'compute: latest by date decides');
  ok(c([A('p', '2026-09-20', 'completed', { time: '09:00' }), A('p', '2026-09-20', 'no_show', { time: '15:00' })]).p, 'compute: same day, later time decides');
  ok(c([A('p', '2026-09-20', 'cancelled')]).p && c([A('p', '2026-09-20', 'cancelled')]).p.status === 'cancelled', 'compute: cancelled without rebook → listed');
  ok(!('p' in c([A('p', '2026-09-20', 'cancelled', { time: '09:00' }), A('p', '2026-09-20', 'completed', { time: '08:00' })])), 'compute: cancelled but another non-cancelled same day (reschedule) → not listed');
  ok(!('p' in c([A('p', '2026-09-20', 'no_show', { is_planned: true })])) && !('x' in c([A(null, '2026-09-20', 'no_show')])), 'compute: planned / no patient ignored');
  const m = c([A('a', '2026-09-20', 'no_show'), A('b', '2026-09-20', 'completed')]);
  ok(m.a && !m.b, 'compute: patients independent');
  // list
  const env = { _prmFind: id => ({ id, name: 'N ' + id, phone: '09' }), prmUpcomingApptPatients: { b: true }, prmRecentRecalls: { c: Date.now() - 5 * 86400000, d: Date.now() - 40 * 86400000 },
    prmNoShowLast: { a: { date: '2026-09-01' }, b: { date: '2026-09-02' }, c: { date: '2026-09-03' }, d: { date: '2026-09-04' }, z: { date: '2026-09-05' } } };
  env._prmFind = id => id === 'z' ? null : { id, name: 'N ' + id, phone: '09' };
  const L = load(src, env).L();
  ok(L.map(r => r.p.id).join() === 'd,a', 'list: excludes rebooked (b), within-cooldown (c), unknown patient (z); keeps expired-cooldown (d); newest first');
  // message
  const vals = { patient_first_name: 'سامر', patient_name: 'سامر س', clinic_name: 'عيادة النور', clinic_phone: '0933', booking_link: 'https://x' };
  const M = (status, over, tpl) => load(src, { TPL: tpl, prmNoShowLast: { p: { date: '2026-09-20', status } }, prmMsgData: () => Object.assign({}, vals, over), prmFmtNum: () => '20/9/2026' }).M({ id: 'p', name: 'سامر س' });
  const HEAD = 'مرحباً سامر،\nمعكم عيادة النور 🦷\n', PH = '\nلتحديد موعد جديد راسلونا عبر واتساب: 0933', BK = '\nأو احجزوا من هنا: https://x';
  const eq = (a, b, m) => ok(a === b, m + ' — ' + JSON.stringify(a));
  eq(M('no_show'), HEAD + 'لم تحضروا إلى موعدكم يوم 20/9/2026.' + PH + BK, 'message: default text for a missed appointment');
  eq(M('broken'), HEAD + 'لم تحضروا إلى موعدكم يوم 20/9/2026.' + PH + BK, 'message: legacy broken = missed');
  eq(M('cancelled'), HEAD + 'أُلغي موعدكم يوم 20/9/2026.' + PH + BK, 'message: a cancelled appointment is not called a no-show');
  eq(M('no_show', { booking_link: '' }), HEAD + 'لم تحضروا إلى موعدكم يوم 20/9/2026.' + PH, 'message: booking off ⇒ its whole line goes');
  const ASK = 'لتحديد موعد جديد يرجى الرد على هذه الرسالة.', NONE = { clinic_phone: '', booking_link: '' };
  eq(M('no_show', { clinic_phone: ' ' }), HEAD + 'لم تحضروا إلى موعدكم يوم 20/9/2026.\nاحجزوا من هنا: https://x', 'message: no clinic number ⇒ its line goes and the next one does not start with «أو»');
  eq(M('no_show', NONE), HEAD + 'لم تحضروا إلى موعدكم يوم 20/9/2026.\n' + ASK, 'message: no number and no booking ⇒ asks for a reply, does not end at «لم تحضروا»');
  eq(M('no_show', NONE, 'أهلاً {patient_name}\nللحجز: {clinic_phone} أو {booking_link}\n{clinic_name}'), 'أهلاً سامر س\n' + ASK + '\nعيادة النور', 'message: the ask takes the place of the missing contact line');
  eq(M('no_show', { clinic_phone: '' }, 'أهلاً {patient_name}\nللحجز: {clinic_phone} أو {booking_link}'), 'أهلاً سامر س\nللحجز: https://x', 'message: both on one line, number missing ⇒ the link stays');
  eq(M('no_show', { booking_link: '' }, 'أهلاً {patient_name}\nللحجز: {clinic_phone} أو {booking_link}'), 'أهلاً سامر س\nللحجز: 0933', 'message: both on one line, booking off ⇒ the number stays');
  eq(M('no_show', { clinic_phone: '' }, 'أهلاً {patient_name}، لم تحضر إلى موعدك. راسلنا على {clinic_phone}'), 'أهلاً سامر س، لم تحضر إلى موعدك.\n' + ASK, 'message: a one-paragraph template loses its sentence, not the whole text');
  const DEF0 = HEAD + 'لم تحضروا إلى موعدكم يوم 20/9/2026.\n' + ASK;
  eq(M('no_show', NONE, '{clinic_phone}'), DEF0, 'message: nothing left of the template ⇒ the default');
  eq(M('no_show', NONE, 'مرحباً {patient_name}\n{appt_outcome} يوم {last_date}\nللتواصل مع {clinic_name} عبر واتساب: {clinic_phone}'), 'مرحباً سامر س\nلم تحضروا إلى موعدكم يوم 20/9/2026\n' + ASK, 'message: a sentence that also names the clinic goes whole when its number is missing');
  eq(M('no_show', { clinic_phone: '' }, '{appt_outcome} يوم {last_date} راسلنا على {clinic_phone}'), HEAD + 'لم تحضروا إلى موعدكم يوم 20/9/2026.\nاحجزوا من هنا: https://x', 'message: the fact would go with the sentence ⇒ the default');
  eq(M('no_show', NONE, 'Hi {patient_name}, you missed your visit. WhatsApp: {clinic_phone}'), 'Hi سامر س, you missed your visit.\nTo book a new appointment, please reply to this message.', 'message: the ask is in the language of the template');
  eq(M('no_show', NONE, 'أهلاً {patient_name}\nنراكم قريباً'), 'أهلاً سامر س\nنراكم قريباً', 'message: a template with no contact placeholder is left as the clinic wrote it');
  eq(M('no_show', {}, 'أ\n\n\nب {patient_name}'), 'أ\n\n\nب سامر س', 'message: nothing missing ⇒ the spacing stays as written');
  eq(M('no_show', {}, 'أهلاً {patient_name}\n{appt_outcome} {last_date}\nاحجز مباشرة:\n{booking_link}\n{clinic_name}'), 'أهلاً سامر س\nلم تحضروا إلى موعدكم 20/9/2026\nاحجز مباشرة:\nhttps://x\nعيادة النور', 'message: the clinic template wins');
  eq(M('no_show', { booking_link: '' }, 'أهلاً {patient_name}\nاحجز مباشرة:\n{booking_link}\n{clinic_name}'), 'أهلاً سامر س\n' + ASK + '\nعيادة النور', 'message: a dropped link takes the «احجز مباشرة:» line before it');
  ok(M('no_show', {}, '   ').startsWith(HEAD), 'message: blank template ⇒ default');
  eq(M('no_show', { patient_first_name: '{clinic_phone}$&' }).split('\n')[0], 'مرحباً {clinic_phone}$&،', 'message: a name is never interpreted');
  /* (٦) البطاقة: قائمةُ واتساب ← «⚠️ غاب عن موعده» */
  const T = '2026-12-31', wa = CUR.wa;
  const card = (appts, cs, over) => {
    const opened = [], rows = [], tp = /var PP_DEFAULT_NOSHOW_TPL = '((?:[^'\\]|\\.)*)';/.exec(wa);
    const x = Object.assign({ Object, Array, String, Date, Math, console, currentUser: null, patient: { name: 'سامر خليل' }, CLINIC_SETTINGS_WA: Object.assign({ clinic_name: 'عيادة النور', clinic_phone: '0933' }, cs), allAppointmentsForTl: appts,
      toDay: () => T, ppBookingLink: () => 'https://x', fmtDNum: s => { const p = s.slice(0, 10).split('-'); return +p[2] + '/' + +p[1] + '/' + p[0]; }, closeModal() {}, ppWaComposeOpen: (...a) => opened.push(a),
      upcomingAppts: [], ppCollectWatches: () => ({ due: [], soon: [] }), ppWaHubRow: (i, t, s, c) => { rows.push([t, s, c]); return ''; }, PRESCRIPTIONS: [], POST_OP_NOTES: [], document: { getElementById: () => ({}) }, lastReminderLogByAppt: {} }, over);
    vm.createContext(x); require('./prove-clinic-msg.js').install(x, CUR.init);
    vm.runInContext("var PP_DEFAULT_NOSHOW_TPL = '" + (tp ? tp[1] : '') + "'; var PP_NOSHOW_DAYS = " + /var PP_NOSHOW_DAYS = (\d+);/.exec(wa)[1] + ';\n' + ['ppLastMissed', 'ppMissedNow', 'ppNoShowShareText', 'ppWaHubMissed', 'ppWaHubRender', 'ppApplyPlaceholders'].map(f => ext(wa, 'function ' + f + '(')).join('\n'), x);
    x.ppWaHubRender(); const r = rows.find(z => z[2] === 'ppWaHubMissed()'); x.ppWaHubMissed();
    return { row: r ? r[0] + ' ' + r[1] : null, sent: opened[0] || null };
  };
  const row = (a, m, exp) => { const r = card(a); ok(r.row === exp && !!r.sent === !!exp, 'card: ' + m + ' — ' + JSON.stringify(r.row)); };
  row([A('p', '2026-12-30', 'no_show')], 'missed yesterday ⇒ the row, with the date', 'غاب عن موعده 30/12/2026');
  row([A('p', '2026-12-31', 'no_show')], 'missed earlier today', 'غاب عن موعده 31/12/2026');
  row([A('p', '2026-12-30', 'broken')], 'legacy broken', 'غاب عن موعده 30/12/2026');
  row([A('p', '2026-12-30', 'cancelled')], 'cancelled is not called a no-show', 'أُلغي موعده ولم يحجز بعده 30/12/2026');
  row([A('p', '2026-12-30', 'cancelled', { time: '09:00' }), A('p', '2026-12-30', 'confirmed', { time: '12:00' })], 'rescheduled the same day', null);
  row([A('p', '2026-12-30', 'no_show'), A('p', '2027-01-05', 'scheduled')], 'booked again', null);
  row([A('p', '2026-12-30', 'no_show'), A('p', '2026-12-31', 'confirmed')], 'comes today', null);
  row([A('p', '2026-12-30', 'no_show'), A('p', '2026-12-31', 'scheduled', { is_planned: true })], 'a planned visit dated today counts as coming (as in «غابوا»)', null);
  row([A('p', '2026-12-30', 'no_show'), A('p', '2027-01-05', 'cancelled')], 'the new booking was cancelled too ⇒ still offered', 'غاب عن موعده 30/12/2026');
  row([A('p', '2026-12-20', 'no_show'), A('p', '2026-12-28', 'completed')], 'came since', null);
  row([A('p', '2026-12-20', 'no_show'), A('p', '2026-12-28', 'confirmed')], 'a later visit without an outcome ⇒ says nothing', null);
  row([A('p', '2026-10-02', 'no_show')], 'exactly 90 days ago', 'غاب عن موعده 2/10/2026');
  row([A('p', '2026-10-01', 'no_show')], 'older than 90 days', null);
  row([A('p', '2026-12-30', 'no_show', { is_planned: true }), A('p', null, 'scheduled', { is_planned: true })], 'planned or undated do not count', null);
  row([], 'no appointments', null); row(null, 'not loaded', null);
  const sent = card([A('p', '2026-12-30', 'no_show')]).sent || [];
  eq(sent[1], HEAD + 'لم تحضروا إلى موعدكم يوم 30/12/2026.' + PH + BK, 'card: the same text «غابوا» sends'); ok(sent[5] === 'other', 'card: logged under a kind the database accepts');
  eq((card([A('p', '2026-12-30', 'cancelled')], { whatsapp_noshow_template: 'أهلاً {patient_name}: {appt_outcome} {last_date}' }).sent || [])[1], 'أهلاً سامر خليل: أُلغي موعدكم 30/12/2026', 'card: the clinic template wins');
  eq((card([A('p', '2026-12-30', 'no_show')], { clinic_phone: '', whatsapp_noshow_template: ' ' }, { ppBookingLink: () => '' }).sent || [])[1], HEAD + 'لم تحضروا إلى موعدكم يوم 30/12/2026.\n' + ASK, 'card: no number and no booking ⇒ asks for a reply');
}
suite(SRC);
ok(/var PRM_NOSHOW_DAYS = 90;/.test(SRC) && /var PP_NOSHOW_DAYS = 90;/.test(WA), 'the card and the list look back the same 90 days');

/* (٤) الربط */
ok(/PRM_NOSHOW_TPL   = cs\.data\.whatsapp_noshow_template \|\| '';/.test(SRC), 'wiring: the template is read from the settings row');
ok(/<button id="prmTabNoShow" onclick="prmSwitchTab\('noshow'\)"/.test(SRC) && /<div id="prmNoShowView" style="display:none;"><\/div>/.test(SRC) && /id="prmNoShowCount"/.test(SRC), 'wiring: tab + view + count');
ok(/noshow:'prmNoShowView'/.test(SRC) && /noshow:'prmTabNoShow'/.test(SRC), 'wiring: prmSwitchTab knows the tab');
ok(/renderPrmNoShow\(\);\s*\/\* v504 \*\//.test(ext(SRC, 'function openPrmModal')), 'wiring: rendered on modal open');
ok(/var noShow = prmNoShowList\(\)\.length;/.test(SRC) && /var total = recalls \+ bdayToday \+ instDue \+ noShow;/.test(SRC), 'wiring: badge counts the list');
ok(/renderPrmRecall\(\); renderPrmNoShow\(\); updatePrmBadge\(\);/.test(ext(SRC, 'async function prmMarkRecalled')), 'wiring: «تم التواصل» re-renders the tab (cooldown hides the row)');
ok(/\.select\('id, patient_id, date, time, status, is_planned'\)\s*\.eq\('doctor_id', currentUser\.id\)\s*\.gte\('date', prmYmdLocal\(_nsFrom\)\)\.lte\('date', prmYmdLocal\(\)\)\s*\.in\('status', \['completed', 'no_show', 'broken', 'cancelled'\]\)/.test(SRC), 'wiring: one doctor-scoped 90-day query of finished appointments');
const view = ext(SRC, 'function renderPrmNoShow');
ok(/prmDoWaNoShow\(/.test(view) && /prmDoCopyNoShow\(/.test(view) && /prmMarkRecalled\(/.test(view) && /SySlots\.finalize\(/.test(view) && /prmRowHtml\(/.test(view), 'view: WhatsApp / copy / done on the kit rows');
ok(/prmEsc\(prmFmtNum\(r\.last\.date\)\)/.test(view) && !/\+ p\.name \+/.test(view), 'view: dates escaped, name goes through prmRowHtml');
ok(/function prmDoWaNoShow\(id\)\{ var p=_prmFind\(id\); if\(p\) prmWa\(p, prmNoShowMsg\(p\), 'other'\); \}/.test(SRC), 'send: through the shared prmWa (mirrored wa.me builder), no new sender');

/* (٥) M156 */
const M = read('migrations/156_booking_blocks_all_providers.sql');
ok(/provs AS \(SELECT id FROM public\.clinic_doctors WHERE owner_id = p_clinic AND is_active IS NOT FALSE\)/.test(M) && /ops\s+AS \(SELECT id FROM public\.operatories\s+WHERE doctor_id = p_clinic AND is_active IS NOT FALSE\)/.test(M), 'M156: active providers and chairs');
ok(/\(SELECT count\(\*\) FROM provs\) > 0 AND NOT EXISTS \(\s*SELECT 1 FROM provs p WHERE NOT EXISTS/.test(M) && /\(SELECT count\(\*\) FROM ops\) > 0 AND NOT EXISTS \(\s*SELECT 1 FROM ops o WHERE NOT EXISTS/.test(M), 'M156: closed only when EVERY active provider / chair is blocked (double NOT EXISTS), never with zero providers');
ok(/i\.operatory_id IS NULL AND i\.provider_id IS NULL/.test(M) && /i\.provider_id = p\.id AND i\.operatory_id IS NULL/.test(M) && /i\.operatory_id = o\.id AND i\.provider_id IS NULL/.test(M), 'M156: general / provider-only / chair-only scopes kept apart');
ok(/b\.date_to IS NULL OR dd\.d <= b\.date_to/.test(M) && /CASE WHEN b\.end_time IS NULL THEN '24:00'::interval/.test(M), 'M156: open-ended rows and all-day blocks expanded');
ok(/CREATE OR REPLACE FUNCTION public\.booking_blocked_slots\(p_clinic uuid, p_from date, p_to date\)/.test(M) && /RETURNS TABLE\(d date, t time without time zone, dur integer\)/.test(M), 'M156: same signature as M154 (busy_slots + create_request unchanged)');

if (process.argv.includes('--self-test')) {
  const muts = [   /* [الملف, من, إلى, الاسم] */
    ['init', "if (last.status === 'no_show' || last.status === 'broken')", "if (last.status === 'no_show')", 'broken dropped'],
    ['init', "var rebooked = list.some(function (b) { return b !== last && b.date === last.date && b.status !== 'cancelled'; });", 'var rebooked = false;', 'reschedule counted'],
    ['init', "a && a.date && !a.is_planned", 'a && a.date', 'planned counted'],
    ['init', "status === 'cancelled' ? 'أُلغي موعدكم' : 'لم تحضروا إلى موعدكم'", "'لم تحضروا إلى موعدكم'", 'cancelled told he missed'],
    ['src', "if (prmUpcomingApptPatients[pid]) return;                    /* عاد وحجز ⇒ خارج القائمة */", '', 'rebooked patients listed'],
    ['src', "var rr = prmRecentRecalls[pid]; if (rr && (now - rr) < cooldownMs) return;   /* تواصلنا مؤخراً */", '', 'cooldown ignored'],
    ['src', "PRM_NOSHOW_TPL.trim() || DEFAULT_NOSHOW_TPL", 'DEFAULT_NOSHOW_TPL', 'clinic template ignored'],
    ['src', "window.SyClinicMsg.missed(PRM_NOSHOW_TPL.trim() || DEFAULT_NOSHOW_TPL, d, DEFAULT_NOSHOW_TPL)", "(PRM_NOSHOW_TPL.trim() || DEFAULT_NOSHOW_TPL)", 'empty lines sent'],
    ['wa', "day(a) >= today && !done[a.status]", 'false', 'card: shown though he booked again'],
    ['wa', "day(a) >= today && !done", 'day(a) > today && !done', 'card: today\'s visit ignored'],
    ['wa', "&& !done[a.status]; })) return null;", '; })) return null;', 'card: a cancelled future booking hides it'],
    ['wa', "return d && d >= lo && d <= today;", 'return d && d <= today;', 'card: no 90-day limit'],
    ['wa', "return d && d >= lo && d <= today;", 'return d && d >= lo;', 'card: a future cancelled one decides'],
    ['wa', "return d && d >= lo && d <= today;", 'return d && d >= lo && d <= today && done[a.status];', 'card: unknown later visit ignored'],
    ['wa', "window.SyClinicMsg.missed(tpl, d, PP_DEFAULT_NOSHOW_TPL)", 'tpl', 'card: empty lines sent'],
    ['wa', "((CLINIC_SETTINGS_WA && CLINIC_SETTINGS_WA.whatsapp_noshow_template) || '').trim() ||", '', 'card: clinic template ignored'],
    ['wa', "ppNoShowShareText(last), undefined, undefined, undefined, 'other'", "ppNoShowShareText(last), undefined, undefined, undefined, 'no_show'", 'card: a kind the database refuses'],
    ['wa', "_ms.status === 'cancelled' ? 'أُلغي موعده ولم يحجز بعده' : 'غاب عن موعده'", "'غاب عن موعده'", 'card: cancelled shown as missed']
  ];
  let red = 0;
  const OF = { src: SRC, init: INIT, wa: WA };
  for (const [f, a, b, n] of muts) {
    if (!OF[f].includes(a)) { ok(false, 'mutation anchor missing: ' + n); continue; }
    const f0 = fail, p0 = pass, lg = console.log; console.log = () => {};
    if (f !== 'src') CUR[f] = OF[f].replace(a, () => b);
    try { suite(f === 'src' ? SRC.replace(a, () => b) : SRC); } catch (e) { fail++; }
    CUR.init = INIT; CUR.wa = WA;
    console.log = lg;
    if (fail > f0) red++; else console.log('MUTANT SURVIVED:', n);
    fail = f0; pass = p0;
  }
  ok(red === muts.length, 'self-test: all ' + muts.length + ' mutants caught (' + red + ')');
}
console.log((fail ? '❌' : '✅') + ' مثبت قائمة «غابوا» + M156: ' + pass + '/' + (pass + fail));
process.exit(fail ? 1 : 0);
