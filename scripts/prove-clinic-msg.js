#!/usr/bin/env node
/* prove-clinic-msg — «مين باعت؟»: كلُّ رسالةٍ تصل المريض تعرّف بالعيادة (طلبُ المالك 22/12/2026)
   يشغّل الكود الحيّ (SyDentName + SyClinicMsg من supabase-init.js، ودوالَّ الرسائل من ملفاتها) — لا نسخَ منه.
   (١) الاسم: المحفوظ · بديلُ اسم الطبيب بلقبٍ واحد · حسابٌ اسمُه عيادة · بلا أي اسم.
   (٢) «عيادة عيادة …» لا تخرج من أي قالبٍ محفوظ — واسمٌ بلا كلمة عيادة يبقى قالبُه كما هو.
   (٣) زرُّ 📱 بطلبات الحجز: تحية ⇐ معكم ⇐ الموضوع، بالحالتين، والوقتُ معزولُ الاتجاه.
   (٤) رسالةُ التأكيد وسطرُ الاستمارة: لا {عنصر نائب} يصل المريضَ حرفياً.
   (٥) الرسالةُ الحرة · شرحُ الخطة · ملخّصُ سجلّ المراسلات · رسالتا البوابة.
   (٦) جرد: لا بديلَ «عيادتنا» محلياً بملفات الرسائل.
   --self-test: طفراتٌ على المصدر الحيّ، كلٌّ منها يجب أن يُسقط الفحص. */
'use strict';
const fs = require('fs'), path = require('path'), vm = require('vm');
const ROOT = path.join(__dirname, '..');
const FILES = ['supabase-init.js', 'appt-time.js', 'appt-booking.js', 'appt-wa.js', 'appt-portal.js', 'pp-wa.js', 'pp-extras.js', 'pp-intake.js', 'pp-portal.js', 'pp-plan.js', 'pp-clinical.js', 'patients.html', 'settings.html'];
const LRM = '\u200E';

function slice(src, name) {
  const m = new RegExp('(?:async )?function ' + name + '\\s*\\(').exec(src);
  if (!m) throw new Error('missing function ' + name);
  let d = 0;
  for (let k = src.indexOf('{', src.indexOf(')', m.index)); k < src.length; k++) {
    if (src[k] === '{') d++;
    else if (src[k] === '}' && --d === 0) return src.slice(m.index, k + 1);
  }
  throw new Error('unbalanced ' + name);
}
function moduleSrc(init) {
  const cut = n => { const i = init.indexOf('window.' + n + ' = (function () {'); return init.slice(i, init.indexOf('\n', init.indexOf('})();', i)) + 1); };
  return cut('SyDentName') + cut('SyClinicMsg');
}
/* لباقي المثبتات: يركّب الوحدتين الحيّتين داخل سياق vm */
function install(ctx) {
  if (!ctx.window) ctx.window = {};
  if (!vm.isContext(ctx)) vm.createContext(ctx);
  vm.runInContext(moduleSrc(fs.readFileSync(path.join(ROOT, 'supabase-init.js'), 'utf8')), ctx);
  return ctx;
}

async function run(S) {
  let pass = 0; const fails = [];
  const ok = (c, n) => { if (c) pass++; else fails.push(n); };
  const eq = (a, b, n) => ok(a === b, n + '\n      got: ' + JSON.stringify(a) + '\n      exp: ' + JSON.stringify(b));
  const mk = (clinic, user, extra) => {
    const ctx = Object.assign({
      window: {}, console: { warn() {} }, currentUser: { id: 'u', user_metadata: user ? { full_name: user } : {} },
      CLINIC_SETTINGS_WA: { clinic_name: clinic, clinic_phone: '0933' }, CLINIC_DOCTORS: [], DAYS_AR: ['الأحد', 'الاثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة', 'السبت'],
      SyDT: { numDate: s => String(s).split('-').reverse().map(Number).join('/') }, location: { origin: 'https://sydent.app' }, patient: { name: 'براء المحمد' }
    }, extra || {});
    vm.createContext(ctx); vm.runInContext(moduleSrc(S['supabase-init.js']), ctx);
    return ctx;
  };
  const add = (ctx, f, names) => vm.runInContext(names.map(n => slice(S[f], n)).join('\n'), ctx);
  const N = 'عيادة الدكتور أحمد';

  /* (١) */
  const nm = (c, u) => mk(c, u).window.SyClinicMsg.name(c), it = (c, u) => mk(c, u).window.SyClinicMsg.intro(c);
  eq(nm('  ' + N + ' ', 'س'), N, 'saved name wins, trimmed');
  eq(nm('', 'أحمد غنيم'), 'عيادة د. أحمد غنيم', 'no saved name ⇒ the account owner');
  eq(nm(null, 'د . احمد غنيم'), 'عيادة د. احمد غنيم', 'title inside the name ⇒ exactly one «د.»');
  eq(nm(null, 'أ.د. سمير'), 'عيادة أ.د. سمير', 'professor title kept');
  eq(nm(null, 'مركز الشام'), 'مركز الشام', 'an account named after the clinic is used as it is');
  eq(nm('العيادة', 'دانا'), 'عيادة د. دانا', 'a generic fallback word is not a name · «دانا» not cut');
  { const c = mk('', 'اسم الحساب'); c.window.SyDentLock = { getOwnerPersonName: () => 'د. أيهم' }; eq(c.window.SyClinicMsg.name(''), 'عيادة د. أيهم', 'the owner\'s doctor card comes before the account name');
    c.currentUser = { id: 'u' }; eq(c.window.SyClinicMsg.name(''), 'عيادة د. أيهم', 'account without a name ⇒ the card alone is enough');
    c.window.SyDentLock = { getOwnerPersonName: () => null }; eq(c.window.SyClinicMsg.intro(''), '', 'card not loaded and no account name ⇒ no intro'); }
  ok(/window\.SyDentLock = \{[\s\S]{0,900}getOwnerPersonName: getOwnerPersonName,/.test(S['supabase-init.js']), 'SyDentLock exposes the owner name');
  eq(nm('', ''), 'عيادتنا', 'nothing known ⇒ generic');
  eq(it(N, 'س'), 'معكم ' + N + ' 🦷', 'intro line'); eq(it('', ''), '', 'nothing known ⇒ no empty intro');

  /* (٢) */
  const rem = 'تذكير بموعدك في عيادة {clinic_name}:';
  const T = (t, n) => mk(n).window.SyClinicMsg.tpl(t, n);
  eq(T(rem, N), 'تذكير بموعدك في {clinic_name}:', 'template word dropped when the name has it');
  eq(T(rem, 'مركز الشام'), 'تذكير بموعدك في {clinic_name}:', '«عيادة مركز» as well');
  eq(T(rem, 'د. أحمد'), rem, 'a name without the word keeps the template'); eq(T(rem, 'عيادةX'), rem, 'whole word only');
  eq(T('أهلاً بكم في العيادة', N), 'أهلاً بكم في العيادة', 'other text untouched');
  const fills = [['appt-wa.js', 'applyWaPlaceholders'], ['pp-wa.js', 'ppApplyPlaceholders'], ['patients.html', 'prmApplyPlaceholders'], ['settings.html', 'applyPlaceholders'], ['pp-intake.js', 'ppIntakeFill'], ['pp-portal.js', 'ppPortalFill']];
  fills.forEach(([f, n]) => { const c = mk(N); add(c, f, [n]); eq(c[n](rem, { clinic_name: N }), 'تذكير بموعدك في ' + N + ':', f + ' ' + n + ': no «عيادة عيادة»'); });

  /* (٣) */
  const bk = (clinic, user) => { const c = mk(clinic, user); add(c, 'appt-time.js', ['fmtTime12']); add(c, 'appt-booking.js', ['bookingFmtDate', 'bookingMsgTime', 'bookingMsgDoctor', 'bookingFillTpl', 'bookingReplyMsg', 'bookingReminderMsg', 'bookingBuildConfirmMsg']);
    add(c, 'appt-wa.js', ['formatArabicDate', 'applyWaPlaceholders', 'buildWaPlaceholderData']);
    const B = S['appt-booking.js'], W = S['appt-wa.js'], cut = (s, a) => s.slice(s.indexOf(a), s.indexOf(';\n', s.indexOf(a)) + 1).replace(/^const /, 'var ');
    vm.runInContext(cut(B, 'var BK_DEFAULT_CONFIRM_TPL') + cut(B, 'var BK_DEFAULT_REPLY_TPL') + cut(W, 'const DAYS_AR_FULL'), c); return c; };
  const t11 = LRM + '11:00 AM' + LRM;
  eq(bk(N).bookingReplyMsg('براء المحمد', '2026-12-14', '11:00'), 'مرحباً براء المحمد،\nمعكم ' + N + ' 🦷\nبخصوص طلب حجزكم يوم الاثنين 14/12/2026 الساعة ' + t11 + ':\n', 'booking reply');
  eq(bk(N).bookingReminderMsg('براء المحمد', '2026-12-14', '11:00'), 'مرحباً براء المحمد،\nمعكم ' + N + ' 🦷\nتذكير: موعدكم المؤكّد يوم الاثنين 14/12/2026 الساعة ' + t11 + '. نتطلع لرؤيتكم.', 'confirmed request reminder');
  ok(bk('', 'أحمد غنيم').bookingReplyMsg('ب', '2026-12-14', '11:00').includes('\nمعكم عيادة د. أحمد غنيم 🦷\n'), 'booking reply without a saved clinic name');
  ok(/var waMsg = isFinal \? bookingReminderMsg\(req\.patient_name, waDate, waTime\) : bookingReplyMsg\(req\.patient_name, waDate, waTime\);/.test(S['appt-booking.js']), 'the 📱 button: pending ⇒ reply template, confirmed ⇒ reminder');
  eq(bk('', '').bookingReplyMsg('ب', '2026-12-14', '11:00'), 'مرحباً ب،\nبخصوص طلب حجزكم يوم الاثنين 14/12/2026 الساعة ' + t11 + ':\n', 'no name at all ⇒ the clinic line is dropped, not «معكم عيادتنا»');
  /* M294 — القالبان من الإعدادات */
  { const c = bk(N); c.CLINIC_SETTINGS_WA.whatsapp_booking_reply_template = 'أهلاً {patient_first_name}، من {clinic_name} ({clinic_phone}) — {day_of_week} {date} {time}';
    eq(c.bookingReplyMsg('براء المحمد', '2026-12-14', '11:00'), 'أهلاً براء، من ' + N + ' (0933) — الاثنين 14/12/2026 ' + t11 + '\n', 'reply: the clinic template, every placeholder filled');
    c.CLINIC_SETTINGS_WA.whatsapp_booking_reply_template = '   '; ok(c.bookingReplyMsg('ب', '2026-12-14', '11:00').startsWith('مرحباً ب،\nمعكم '), 'reply: blank template ⇒ default');
    c.CLINIC_SETTINGS_WA.whatsapp_booking_confirm_template = 'تم الحجز لدى {clinic_name} مع {doctor_name} {time}';
    c.CLINIC_DOCTORS = [{ id: 'd1', name: 'براء محمد', provider_type: 'doctor' }, { id: 'd2', name: 'لينا', provider_type: 'aesthetic' }, { id: 'd3', name: 'د . سارة' }];
    const cm = p => c.bookingBuildConfirmMsg({ name: 'ب', requestedDate: '2026-12-14', requestedTime: '11:00' }, '2026-12-14', '11:00:00', p);
    eq(cm('d1'), 'تم الحجز لدى ' + N + ' مع د. براء محمد ' + t11, 'confirm: the clinic template · a dentist gets «د.»');
    ok(cm('d2').includes('مع لينا ') && cm('d3').includes('مع د. سارة '), 'confirm: aesthetic practitioner as written · one title only');
    const moved = c.bookingBuildConfirmMsg({ name: 'ب', requestedDate: '2026-12-14', requestedTime: '10:00' }, '2026-12-14', '11:00', 'd1');
    ok(moved.startsWith('تم الحجز لدى ') && /\nنرجو ملاحظة التوقيت الجديد/.test(moved) && !/التوقيت الجديد/.test(cm('d1')), 'confirm: a changed time is announced whatever the template says — and only then'); }
  { const st = S['settings.html']; ['Confirm', 'Reply'].forEach(k => {
      const id = 'fBk' + k + 'Template', col = 'whatsapp_booking_' + k.toLowerCase() + '_template', D = 'DEFAULT_BOOKING_' + k.toUpperCase() + '_TEMPLATE';
      ok(st.includes('id="' + id + '"') && st.includes("safe." + col + ' || ' + D) && st.includes("_tplOrNull('" + id + "', " + D + ')') && st.includes(col + ': bk' + k + 'Template,') && new RegExp("_optionalCols = \\[[^\\]]*'" + col + "'").test(st) && st.split("getElementById('" + id + "')").length === 4, 'settings ' + k + ': field · load · save (NULL when default) · optional column · preview · restore');
      const keys = [...st.matchAll(new RegExp("insertPlaceholderInto\\('" + id + "','\\{(\\w+)\\}'\\)", 'g'))].map(m => m[1]), known = Object.keys(bk(N).buildWaPlaceholderData({ patient_name: 'x', date: '2026-12-14', time: '11:00' }));
      ok(keys.length >= 7 && keys.every(x => known.includes(x)), 'settings ' + k + ': every offered placeholder is filled when sending — ' + keys);
      ok(S['294'].includes('ADD COLUMN IF NOT EXISTS ' + col + ' text'), 'M294 adds ' + col); }); }

  /* (٤) */
  const cf = bk(N).bookingBuildConfirmMsg({ name: 'براء' }, '2026-12-14', '11:00');
  eq(cf, 'مرحباً براء،\nمعكم ' + N + ' 🦷\nتم تأكيد حجزكم يوم الاثنين 14/12/2026 الساعة ' + t11 + '.\nنتطلع لرؤيتكم.', 'confirmation: default text');
  const q = { select() { return q; }, eq() { return q; }, order() { return q; }, limit: async () => ({ data: [] }), insert() { return q; }, single: async () => ({ data: { token: 'TOK' } }) };
  const ic = bk(N); ic.window.sb = { from: () => q };
  vm.runInContext('var INTAKE_FRESH_MS = 1, INTAKE_LINK_DAYS = 14;' + S['appt-booking.js'].slice(S['appt-booking.js'].indexOf('var BK_DEFAULT_INTAKE_TPL'), S['appt-booking.js'].indexOf('/* من القالب: نأخذ')), ic);
  add(ic, 'appt-booking.js', ['bookingIntakeLineOf', 'bookingIntakeLine']);
  const line = await ic.bookingIntakeLine('p1', 'براء المحمد');
  ok(line.includes('إلى ' + N + '،') && line.includes('intake.html?t=TOK') && !/[{}]/.test(line), 'intake line inside the confirmation: no raw placeholder — ' + JSON.stringify(line));
  ic.CLINIC_SETTINGS_WA.whatsapp_intake_template = 'أهلاً\nيا {patient_first_name} املأ لدى {clinic_name} ({clinic_phone}):\n{intake_link}';
  ok((await ic.bookingIntakeLine('p1', 'براء المحمد')).includes('يا براء املأ لدى ' + N + ' (0933):'), 'custom intake template filled too');
  ok(/await bookingIntakeLine\(savedAppt\.patient_id, ctx\.name\)/.test(S['appt-booking.js']), 'the patient name reaches the intake line');

  /* (٥) */
  const opened = []; const fr = mk(N, '', { closeModal() {}, ppWaComposeOpen: (...a) => opened.push(a) }); add(fr, 'pp-wa.js', ['ppWaHubFree', 'ppMsgSummary']); fr.ppWaHubFree();
  eq(opened[0][1], 'مرحباً براء المحمد 👋\nمعكم ' + N + ' 🦷\n\n', 'free message'); eq(opened[0][5], 'free', 'free message kind kept');
  eq(fr.ppMsgSummary(opened[0][1] + 'نص الرسالة'), 'نص الرسالة', 'correspondence log summarises the content, not the intro');
  const pl = mk(N); add(pl, 'pp-extras.js', ['aiPlanWithClinic']);
  eq(pl.aiPlanWithClinic('مرحباً،\n\nهذه خطتك'), 'مرحباً،\nمعكم ' + N + ' 🦷\n\nهذه خطتك', 'plan explanation: after the greeting line');
  eq(pl.aiPlanWithClinic('مرحباً، هذه خطة العلاج المقترحة لحالتك مشروحة ببساطة.\n1) تاج'), 'معكم ' + N + ' 🦷\n\nمرحباً، هذه خطة العلاج المقترحة لحالتك مشروحة ببساطة.\n1) تاج', 'plan explanation: greeting inside a sentence ⇒ on top');
  ok(/getElementById\('aiPlanText'\);\s+if \(tel\) tel\.textContent = aiPlanWithClinic\(text\);/.test(S['pp-extras.js']), 'plan explanation wired');
  const pt = bk('', 'أحمد غنيم'); vm.runInContext(S['appt-portal.js'], pt);
  ['moved', 'cancel_ok'].forEach(k => { const m = pt.portalTplMsg(k, { name: 'براء المحمد', date: '2026-12-14', time: '11:00:00' }); ok(m.includes('في عيادة د. أحمد غنيم') && m.includes(t11) && !/[{}]/.test(m), 'portal ' + k + ': ' + m); });

  /* (٦) */
  ['appt-booking.js', 'appt-wa.js', 'appt-portal.js', 'pp-wa.js', 'pp-intake.js', 'pp-portal.js', 'pp-plan.js', 'patients.html'].forEach(f => ok(!/\|\|\s*'(?:عيادتنا|عيادتي|العيادة)'/.test(S[f]), f + ': clinic-name fallback goes through SyClinicMsg'));
  ['pp-wa.js', 'pp-clinical.js', 'pp-plan.js'].forEach(f => ok(!/lines\.push\('[^']*— ' \+ c\.clinic_name/.test(S[f]), f + ': shared text headers go through SyClinicMsg'));
  return { pass, fails };
}
module.exports = { install };

if (require.main === module) (async () => {
  const S = {}; FILES.forEach(f => { S[f] = fs.readFileSync(path.join(ROOT, f), 'utf8'); });
  S['294'] = fs.readFileSync(path.join(ROOT, 'migrations/294_booking_message_templates.sql'), 'utf8');
  const r = await run(S);
  if (r.fails.length) { r.fails.forEach(f => console.log('  ✗ ' + f)); console.log('❌ prove-clinic-msg: ' + r.fails.length + ' فشل'); process.exit(1); }
  if (!process.argv.includes('--self-test')) { console.log('✅ prove-clinic-msg: ' + r.pass + '/' + r.pass); return; }
  const M = [
    ['reminder without intro', 'appt-booking.js', "(intro ? intro + '\\n' : '')", "''"],
    ['time not isolated', 'appt-booking.js', "return '\\u200E' + fmtTime12(t) + '\\u200E';", 'return fmtTime12(t);'],
    ['raw placeholder in the intake line', 'appt-booking.js', 'applyWaPlaceholders(bookingIntakeLineOf(', '((x) => x)(bookingIntakeLineOf('],
    ['patient name not passed', 'appt-booking.js', 'bookingIntakeLine(savedAppt.patient_id, ctx.name)', 'bookingIntakeLine(savedAppt.patient_id)'],
    ['doubled word (reminder)', 'appt-wa.js', 'window.SyClinicMsg.tpl(template, data && data.clinic_name)', "(template || '')"],
    ['doubled word (patient card)', 'pp-wa.js', 'window.SyClinicMsg.tpl(template, data && data.clinic_name)', "(template || '')"],
    ['doubled word (patients page)', 'patients.html', 'window.SyClinicMsg.tpl(tpl, data.clinic_name)', "(tpl || '')"],
    ['doubled word (settings preview)', 'settings.html', 'window.SyClinicMsg.tpl(template, data.clinic_name)', 'template'],
    ['title invented twice', 'supabase-init.js', "compose(parts.title || 'د.', parts.name)", "compose('د.', p)"],
    ['name with no clinic word loses it', 'supabase-init.js', 'return PLACE.test(clean(clinicName)) ?', 'return true ?'],
    ['owner card ignored', 'supabase-init.js', 'clean(card || md.full_name || md.name)', 'clean(md.full_name || md.name)'],
    ['reply ignores the clinic template', 'appt-booking.js', "bookingFillTpl('whatsapp_booking_reply_template'", "bookingFillTpl('x'"],
    ['confirm ignores the clinic template', 'appt-booking.js', "bookingFillTpl('whatsapp_booking_confirm_template'", "bookingFillTpl('x'"],
    ['changed time not announced', 'appt-booking.js', '+ (changed ? ', '+ (false ? '],
    ['dentist without title', 'appt-booking.js', "(d.provider_type === 'aesthetic' ? '' : 'د.')", "''"],
    ['«معكم عيادتنا» sent', 'supabase-init.js', 'if (GENERIC[clean(clinicName)])', 'if (false)'],
    ['settings do not save the reply', 'settings.html', 'whatsapp_booking_reply_template: bkReplyTemplate,', ''],
    ['default stored instead of NULL', 'settings.html', "_tplOrNull('fBkConfirmTemplate', DEFAULT_BOOKING_CONFIRM_TEMPLATE)", 'DEFAULT_BOOKING_CONFIRM_TEMPLATE'],
    ['free message without intro', 'pp-wa.js', "' 👋\\n' + (intro ? intro + '\\n' : '') + '\\n'", "' 👋\\n\\n'"],
    ['log shows the intro', 'pp-wa.js', '|السلام|معكم )/', '|السلام)/'],
    ['plan not wired', 'pp-extras.js', 'tel.textContent = aiPlanWithClinic(text);', 'tel.textContent = text;'],
    ['portal time', 'appt-portal.js', "time: '\\u200E' + fmtTime12", 'time: fmtTime12'],
    ['local fallback back', 'pp-portal.js', 'window.SyClinicMsg.name(cs.clinic_name)', "(cs.clinic_name || 'عيادتنا')"]
  ];
  let bit = 0;
  for (const [n, f, a, b] of M) {
    if (!S[f].includes(a)) { console.log('  ✗ mutation anchor missing: ' + n); process.exit(1); }
    let dead = false;
    try { dead = (await run(Object.assign({}, S, { [f]: S[f].split(a).join(b) }))).fails.length > 0; } catch (e) { dead = true; }
    if (dead) bit++; else console.log('  ✗ طفرة لم تعضّ: ' + n);
  }
  if (bit !== M.length) { console.log('❌ prove-clinic-msg: ' + bit + '/' + M.length + ' طفرات'); process.exit(1); }
  console.log('✅ prove-clinic-msg: ' + r.pass + '/' + r.pass + ' · ' + bit + '/' + M.length + ' طفرات عضّت');
})();
