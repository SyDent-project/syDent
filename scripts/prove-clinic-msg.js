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
const FILES = ['supabase-init.js', 'appt-time.js', 'appt-booking.js', 'appt-wa.js', 'appt-portal.js', 'pp-wa.js', 'pp-extras.js', 'pp-intake.js', 'pp-portal.js', 'pp-plan.js', 'pp-clinical.js', 'patients.html', 'settings.html', 'portal.html', 'appointments.html'];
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
function install(ctx, src) {   /* src: نصُّ supabase-init.js بديلاً عن الملف (طفراتُ المثبتات الأخرى) */
  if (!ctx.window) ctx.window = {};
  if (!vm.isContext(ctx)) vm.createContext(ctx);
  vm.runInContext(moduleSrc(src || fs.readFileSync(path.join(ROOT, 'supabase-init.js'), 'utf8')), ctx);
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
  const bk = (clinic, user) => { const c = mk(clinic, user); add(c, 'appt-time.js', ['fmtTime12']); add(c, 'appt-booking.js', ['bookingFmtDate', 'bookingMsgDoctor', 'bookingTplData', 'bookingFillTpl', 'bookingReplyMsg', 'bookingReminderMsg', 'bookingBuildConfirmMsg']);
    add(c, 'appt-wa.js', ['formatArabicDate', 'applyWaPlaceholders', 'buildWaPlaceholderData']);
    const B = S['appt-booking.js'], W = S['appt-wa.js'], cut = (s, a) => s.slice(s.indexOf(a), s.indexOf(';\n', s.indexOf(a)) + 1).replace(/^const /, 'var ');
    vm.runInContext(cut(B, 'var BK_DEFAULT_CONFIRM_TPL') + cut(B, 'var BK_DEFAULT_REPLY_TPL') + cut(B, 'var BK_DEFAULT_REMINDER_TPL') + cut(W, 'const DAYS_AR_FULL'), c); return c; };
  const t11 = LRM + '11:00 AM' + LRM;
  eq(bk(N).bookingReplyMsg('براء المحمد', '2026-12-14', '11:00'), 'مرحباً براء المحمد،\nمعكم ' + N + ' 🦷\nبخصوص طلب حجزكم يوم الاثنين 14/12/2026 الساعة ' + t11 + ':\n', 'booking reply');
  eq(bk(N).bookingReminderMsg('براء المحمد', '2026-12-14', '11:00'), 'مرحباً براء المحمد،\nمعكم ' + N + ' 🦷\nتذكير: موعدكم المؤكّد يوم الاثنين 14/12/2026 الساعة ' + t11 + '. نتطلع لرؤيتكم.', 'confirmed request reminder');
  ok(bk('', 'أحمد غنيم').bookingReplyMsg('ب', '2026-12-14', '11:00').includes('\nمعكم عيادة د. أحمد غنيم 🦷\n'), 'booking reply without a saved clinic name');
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
  /* M313 — تذكيرُ الحجز المؤكّد: قالبٌ من الإعدادات، والافتراضي هو النصُّ الثابتُ السابق حرفاً بحرف (أعلاه) */
  { const rm = (tpl, over) => { const c = bk(N); c.CLINIC_DOCTORS = [{ id: 'd1', name: 'براء محمد', provider_type: 'doctor' }]; if (tpl !== undefined) c.CLINIC_SETTINGS_WA.whatsapp_booking_reminder_template = tpl; Object.assign(c.CLINIC_SETTINGS_WA, over); return c.bookingReminderMsg('سامر خليل', '2026-12-14', '11:00:00', 'd1'); };
    const DF = 'مرحباً سامر خليل،\nمعكم ' + N + ' 🦷\nتذكير: موعدكم المؤكّد يوم الاثنين 14/12/2026 الساعة ' + t11 + '. نتطلع لرؤيتكم.';
    eq(rm(), DF, 'booking reminder: default'); eq(rm(null), DF, 'booking reminder: NULL ⇒ default'); eq(rm('  \n '), DF, 'booking reminder: blank ⇒ default');
    eq(rm('{patient_first_name} · {patient_name} · {clinic_name} · {clinic_phone} · {doctor_name} · {day_of_week} {date} {time}'), 'سامر · سامر خليل · ' + N + ' · 0933 · د. براء محمد · الاثنين 14/12/2026 ' + t11, 'booking reminder: the clinic template, every placeholder filled, the appointment doctor');
    eq(rm('ننتظركم في العيادة يوم {day_of_week} {date}.\nللتواصل عبر واتساب: {clinic_phone}', { clinic_phone: '' }), 'ننتظركم في العيادة يوم الاثنين 14/12/2026.', 'booking reminder: no clinic number ⇒ its line goes');
    eq(rm('مرحباً {patient_name}\nللتواصل: {clinic_phone}', { clinic_phone: null }), DF, 'booking reminder: nothing but the greeting left ⇒ the default');
    eq(bk('', '').bookingReminderMsg('ب', '2026-12-14', '11:00'), 'مرحباً ب،\nتذكير: موعدكم المؤكّد يوم الاثنين 14/12/2026 الساعة ' + t11 + '. نتطلع لرؤيتكم.', 'booking reminder: no clinic name at all ⇒ its line goes');
    { const w = (ap, req) => { const c = bk(N); add(c, 'appt-booking.js', ['bookingWaMsg']); vm.runInContext(/function isFinishedStatus\(s\) \{[\s\S]*?\n\}/.exec(S['appointments.html'])[0], c); c.dateStr = d => { c.__now = d; return '2026-12-14'; };
        c.CLINIC_DOCTORS = [{ id: 'd1', name: 'براء محمد', provider_type: 'doctor' }]; c.CLINIC_SETTINGS_WA.whatsapp_booking_reminder_template = 'تذكير {doctor_name} {date}'; c.CLINIC_SETTINGS_WA.whatsapp_booking_reply_template = 'رد {date} {time}';
        c.appointments = [{ id: 'zz', date: '2026-12-30', time: '08:00', status: 'scheduled' }].concat(ap ? [Object.assign({ id: 'a1', date: '2026-12-16', time: '11:00', provider_id: 'd1', status: 'confirmed' }, ap)] : []);
        return c.bookingWaMsg(Object.assign({ status: 'confirmed', appointment_id: 'a1', patient_name: 'سامر', requested_date: '2026-12-15', requested_time: '11:00' }, req)); };
      const RP = d => 'رد ' + d + '/12/2026 ' + t11 + '\n';
      eq(w({}), 'تذكير د. براء محمد 16/12/2026', '📱 a coming appointment ⇒ the reminder, final date, its doctor'); eq(w({ date: '2026-12-14' }), 'تذكير د. براء محمد 14/12/2026', '📱 today ⇒ still the reminder'); eq(w({ status: 'scheduled' }), 'تذكير د. براء محمد 16/12/2026', '📱 scheduled ⇒ the reminder');
      ['cancelled', 'no_show', 'broken', 'completed'].forEach(st => eq(w({ status: st }), RP(16), '📱 ' + st + ' ⇒ the reply with the appointment date, never «confirmed»'));
      eq(w({ date: '2026-12-14', dismissed_at: '2026-12-14T09:00:00Z' }), RP(14), '📱 already seen today ⇒ the reply');
      eq(w({ date: '2026-12-13' }), RP(13), '📱 a past appointment ⇒ the reply'); eq(w(null), RP(15), '📱 appointment deleted or not loaded ⇒ the reply, requested date'); eq(w({ time: null }), RP(15), '📱 appointment without a time ⇒ the reply'); eq(w({}, { status: 'pending', appointment_id: null }), RP(15), '📱 not confirmed ⇒ the reply');
      ok(/var waMsg = bookingWaMsg\(req\);/.test(slice(S['appt-booking.js'], 'bookingCard')), '📱 the card uses it'); }
    ok(slice(S['appt-booking.js'], 'bookingMsgSig').includes('s.whatsapp_booking_reminder_template'), 'booking reminder: edited on another device ⇒ cards rebuilt');
    ok(S['313'].includes('ADD COLUMN IF NOT EXISTS whatsapp_booking_reminder_template text') && /whatsapp_booking_reminder_template IS NULL OR char_length\(whatsapp_booking_reminder_template\) <= 2000/.test(S['313']) && /id="fBkReminderTemplate" maxlength="2000"/.test(S['settings.html']), 'M313 adds the column, same limit as the field'); }
  { const st = S['settings.html']; ['Confirm', 'Reply', 'Reminder'].forEach(k => {
      const id = 'fBk' + k + 'Template', col = 'whatsapp_booking_' + k.toLowerCase() + '_template', D = 'DEFAULT_BOOKING_' + k.toUpperCase() + '_TEMPLATE';
      ok(st.includes('id="' + id + '"') && st.includes("safe." + col + ' || ' + D) && st.includes("_tplOrNull('" + id + "', " + D + ')') && st.includes(col + ': bk' + k + 'Template,') && new RegExp("_optionalCols = \\[[^\\]]*'" + col + "'").test(st) && st.split("getElementById('" + id + "')").length === 3 && (st.includes("tplPreview('" + id + "', " + D + ', sample)') || st.includes("missingLinePreview('" + id + "', " + D + ', sample, {})')), 'settings ' + k + ': field · load · save (NULL when default) · optional column · preview · restore');
      const keys = [...st.matchAll(new RegExp("insertPlaceholderInto\\('" + id + "','\\{(\\w+)\\}'\\)", 'g'))].map(m => m[1]), known = Object.keys(bk(N).buildWaPlaceholderData({ patient_name: 'x', date: '2026-12-14', time: '11:00' }));
      ok(keys.length >= 7 && keys.every(x => known.includes(x)), 'settings ' + k + ': every offered placeholder is filled when sending — ' + keys);
      ok((S['294'] + S['313']).includes('ADD COLUMN IF NOT EXISTS ' + col + ' text'), 'migration adds ' + col); }); }

  /* M307 — «موعد أبكر» بقائمة الانتظار: قالبٌ من الإعدادات */
  { const we = tpl => { const c = bk(N); c.isPlannedAppt = a => !!a.is_planned; const W = S['appt-wa.js'], i = W.indexOf('const DEFAULT_EARLIER_SLOT_TPL'); vm.runInContext(W.slice(i, W.indexOf(';\n', i) + 1).replace(/^const /, 'var '), c); add(c, 'appt-wa.js', ['waitlistMsg']); if (tpl !== undefined) c.CLINIC_SETTINGS_WA.whatsapp_earlier_slot_template = tpl; return c; };
    const A = { patient_name: 'براء المحمد', date: '2026-12-14', time: '11:00' }, H = 'مرحباً براء المحمد،\nمعكم ' + N + ' 🦷\nتحرّر لدينا موعد أبكر — هل يناسبكم تقديم موعدكم؟\n', E = 'يرجى الرد لتأكيد الحجز 🙏';
    eq(we().waitlistMsg(A), H + 'موعدكم الحالي: يوم الاثنين 14/12/2026 الساعة ' + t11 + '\n' + E + '\nللتواصل عبر واتساب: 0933', 'earlier slot: default');
    eq(we().waitlistMsg({ patient_name: 'براء المحمد', is_planned: true, date: '2026-12-14' }), H + E + '\nللتواصل عبر واتساب: 0933', 'earlier slot: no date yet ⇒ no «current appointment» line');
    { const c = we(); c.CLINIC_SETTINGS_WA.clinic_phone = null; ok(!c.waitlistMsg(A).includes('واتساب') && c.waitlistMsg(A).endsWith(E), 'earlier slot: no clinic number ⇒ its line goes, the ask stays'); }
    eq(we('أهلاً {patient_first_name} — {clinic_name}').waitlistMsg(A), 'أهلاً براء — ' + N, 'earlier slot: the clinic template wins'); ok(we('  ').waitlistMsg(A).startsWith(H), 'earlier slot: blank ⇒ default');
    ok(/var msg = waitlistMsg\(a\)[\s\S]*encodeURIComponent\(msg\)[\s\S]*body: msg/.test(slice(S['appt-wa.js'], 'waitlistWa')), 'earlier slot: the button sends it');
    eq(we().waitlistMsg({ patient_name: 'براء المحمد', date: '2026-12-14', time: null }), H + 'موعدكم الحالي: يوم الاثنين 14/12/2026\n' + E + '\nللتواصل عبر واتساب: 0933', 'earlier slot: a date without a time ⇒ no hanging «الساعة»');
    eq(we('{date}').waitlistMsg({ patient_name: 'براء المحمد', date: null }), H + E + '\nللتواصل عبر واتساب: 0933', 'earlier slot: nothing left ⇒ the default');
    { const c = we('مرحباً {patient_name}\nعنا موعد أبكر راسلنا على {clinic_phone}'); c.CLINIC_SETTINGS_WA.clinic_phone = ''; ok(c.waitlistMsg(A).startsWith(H), 'earlier slot: only the greeting left ⇒ the default'); }
    const D = mk(N).window.SyClinicMsg.drop, P0 = { clinic_phone: '', booking_link: 'L' }, B0 = { clinic_phone: '0933', booking_link: '' };
    [['أ\nاحجز:\n🔗 {booking_link}\nب', B0, 'أ\nب', 'an intro line ending with a colon goes with its link'], ['أ:\nنص {booking_link}\nب', B0, 'أ:\nب', 'a line with words of its own leaves the one before it'],
      ['أ {booking_link}\nب {x}', P0, 'أ {booking_link}\nب {x}', 'nothing missing ⇒ untouched'], ['راسلنا على {clinic_phone}\nأو احجز {booking_link}', P0, 'احجز {booking_link}', '«أو» goes with the alternative before it'],
      ['نص\nراسلنا على {clinic_phone} أو احجز من {booking_link}', P0, 'نص\nاحجز من {booking_link}', 'each alternative goes with its own words'], ['للحجز: {clinic_phone} أو {booking_link}', P0, 'للحجز: {booking_link}', 'a shared lead stays'],
      ['راسلنا عبر واتساب: {clinic_phone} أو {booking_link}', P0, '{booking_link}', 'a lead about WhatsApp goes with the number'], ['راسلنا ({clinic_phone}) أو احجز [{booking_link}]', B0, 'راسلنا ({clinic_phone})', 'no empty brackets'],
      ['📞 {clinic_phone} - 🔗 {booking_link}', P0, '🔗 {booking_link}', 'no hanging dash'], ['{clinic_phone}/{booking_link}', B0, '{clinic_phone}', 'no hanging slash'], ['واتساب {clinic_phone} و{booking_link}', B0, 'واتساب {clinic_phone}', 'no hanging «و»'], ['راسلنا {clinic_phone} أو {booking_link}. شكراً', B0, 'راسلنا {clinic_phone}. شكراً', 'the sentence keeps its full stop'],
      ['نص هنا طويل\nللتواصل مع د. أحمد: {clinic_phone}', P0, 'نص هنا طويل', '«د.» is not the end of a sentence'], ['أهلاً\nيوم {date} الساعة {time}\nنص', { date: '1/1', time: '' }, 'أهلاً\nيوم {date}\nنص', 'the date stays without its time']
    ].forEach(([t, d, want, m]) => eq(D(t, d), want, 'drop: ' + m));
    { /* كلُّ أزواج الجمل × الترقيم والأسطر × كلُّ حالة قيم، بقواعد لا بأمثلة */
      const C = ['للتواصل مع {c} عبر واتساب: {clinic_phone}', 'أهلاً {n} راسلنا على {clinic_phone}', 'راسلونا عبر واتساب: {clinic_phone}', 'أو احجزوا من هنا: {booking_link}', 'احجز لدى {c} من {booking_link}', 'احجز مباشرة:\n{booking_link}', 'للحجز: {clinic_phone} أو {booking_link}', 'راسلنا على {clinic_phone} أو احجز من {booking_link}', 'راسلنا ({clinic_phone}) أو احجز ({booking_link})', '📞 {clinic_phone} - 🔗 {booking_link}', 'واتساب {clinic_phone} و{booking_link}', 'واتساب {clinic_phone} و {booking_link}', '{clinic_phone} | {booking_link}', '{clinic_phone}/{booking_link}', '{booking_link} أو {clinic_phone}', '{appt_outcome} يوم {last_date} راسلنا على {clinic_phone}', 'للتواصل مع د. أحمد: {clinic_phone}'];
      const HD = ['', 'مرحباً {n}\n', 'مرحباً {n}، {appt_outcome} يوم {last_date}. ', 'مرحباً {n}\n{appt_outcome} يوم {last_date}\n'], TL = ['', '\n{c}', '. شكراً لكم'], S9 = mk(N).window.SyClinicMsg, DF = vm.runInNewContext(/const DEFAULT_NOSHOW_TEMPLATE =([\s\S]*?);\n/.exec(S['settings.html'])[1]); let bad = [], seen = 0;
      const all = C.concat(...C.map(a => C.filter(b => b !== a).flatMap(b => [a + '\n' + b, a + '، ' + b])));
      for (const h of HD) for (const b9 of all) for (const z of TL) for (const [p, b] of [['0933', 'https://x/b'], ['0933', ''], ['', 'https://x/b'], ['', '']]) {
        const t = h + b9 + z, d = { n: 'سامر', c: N, patient_first_name: 'سامر', clinic_name: N, appt_outcome: 'لم تحضروا إلى موعدكم', last_date: '1/1/2027', clinic_phone: p, booking_link: b }, r = S9.fill(S9.missed(t, d, DF), d); seen++;
        const L = r.split('\n').map(x => x.trim()), why = !r.trim() ? 'empty' : /[{}]/.test(r) ? 'raw' : p && b ? (r !== S9.fill(t, d) ? 'touched' : '') : L.some((x, i) => !/^مرحباً سامر،$/.test(x) && !(/احجز مباشرة:$/.test(x) && b && (L[i + 1] || '').startsWith(b)) && /(?:[:،,\-|\/(\[]|(?:^|\s)(?:على|عبر|من|مع|هنا|في|أو|و|واتساب|يوم|د\.))$/.test(x)) ? 'hanging end' : /\(\s*\)|\[\s*\]/.test(r) ? 'brackets' : /^(?:أو|و)\s/.test(L[0]) && !/^أو/.test(t) ? 'leading or' : p && /clinic_phone/.test(t) && !r.includes(p) ? 'number lost' : b && /booking_link/.test(t) && !r.includes(b) ? 'link lost' : !p && !b && !r.includes('يرجى الرد على هذه الرسالة') ? 'no way to answer' : /appt_outcome/.test(t) && !r.includes('لم تحضروا') ? 'fact lost' : '';
        if (why) bad.push([why, t, p, b, r]); }
      ok(!bad.length && seen > 20000, 'missed: ' + seen + ' template × value combinations, ' + bad.length + ' broken — ' + JSON.stringify(bad.filter((x, i) => bad.findIndex(y => y[0] === x[0]) === i).slice(0, 6))); }
    const st = S['settings.html']; [['fNoShowTemplate', 'whatsapp_noshow_template', 'DEFAULT_NOSHOW_TEMPLATE'], ['fEarlierSlotTemplate', 'whatsapp_earlier_slot_template', 'DEFAULT_EARLIER_SLOT_TEMPLATE']].forEach(([id, col, D2]) => {
      ok(st.includes('id="' + id + '"') && st.includes('safe.' + col + ' || ' + D2) && st.includes("_tplOrNull('" + id + "', " + D2 + ')') && new RegExp("_optionalCols = \\[[^\\]]*'" + col + "'").test(st) && st.includes("['" + col + "', ") && st.split("getElementById('" + id + "')").length === 3, 'settings ' + id + ': field · load · save (NULL when default) · older database · activity log · restore');
      ok(S['307'].includes('ADD COLUMN IF NOT EXISTS ' + col + ' text') && S['307'].includes('char_length(' + col + ') <= 2000') && new RegExp('id="' + id + '" maxlength="2000"').test(st), 'M307 adds ' + col + ', same limit as the field'); }); }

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

  /* (٥ب) مراجعةُ 22/12: التعبئةُ لا تفسّر ما في الاسم · الملخّص · الرموزُ غير المدعومة · تحديثُ القوالب من جهازٍ آخر */
  fills.forEach(([f, n]) => { const c = mk(N); add(c, f, [n]); eq(c[n]('{patient_name}|{clinic_name}|{x}', { patient_name: "$& $' {clinic_name}", clinic_name: N }), "$& $' {clinic_name}|" + N + '|{x}', f + ' ' + n + ': a name with «$&» or a placeholder arrives as typed'); });
  ok(bk(N).bookingReplyMsg("$& {clinic_phone}", '2026-12-14', '11:00').startsWith("مرحباً $& {clinic_phone}،\nمعكم "), 'booking reply: the public form name is never interpreted');
  eq(fr.ppMsgSummary('معكم عيادة النور، موعدكم غداً'), 'معكم عيادة النور، موعدكم غداً', 'summary: a one-line message starting with «معكم» is shown');
  eq(fr.ppMsgSummary('مرحباً سامر، موعدك غداً'), 'مرحباً سامر، موعدك غداً', 'summary: only a greeting line ⇒ that line, not «—»'); eq(fr.ppMsgSummary(' \n '), '—', 'summary: empty');
  { const st = S['settings.html'], els = {}, dlg = [], rev = [];
    const c = { document: { getElementById: id => els[id] || null, querySelector: () => null }, SyDialog: { confirm: async o => { dlg.push(o); return c.__go; } }, stgReveal: id => rev.push(id), __go: false, window: {}, Object, String };
    vm.createContext(c); vm.runInContext(moduleSrc(S['supabase-init.js']) + st.slice(st.indexOf('var TPL_KEYS = '), st.indexOf('})();', st.indexOf('var TPL_KEYS = ')) + 5) + ['tplUnknown', 'tplConfirmUnknown', 'tplPreview', 'applyPlaceholders'].map(n => slice(st, n)).join('\n'), c);
    const put = (id, v) => { els[id] = { value: v, parentNode: { querySelector: () => ({ textContent: 'قالب ' + id }) } }; };
    put('fBkReplyTemplate', 'أهلاً {patient_name} {booking_link} {doctor_name} {booking_link} {الاسم}'); put('fRecallTemplate', '{patient_first_name} {booking_link}');
    eq(c.tplUnknown('fBkReplyTemplate').join(' '), '{booking_link} {الاسم}', 'unknown placeholders: found once each'); eq(c.tplUnknown('fRecallTemplate').length, 0, 'the same placeholder is fine where the sender fills it');
    ok(await c.tplConfirmUnknown(['fBkReplyTemplate', 'fRecallTemplate']) === false && dlg.length === 1 && dlg[0].message.includes('«قالب fBkReplyTemplate»: {booking_link} {الاسم}') && !dlg[0].message.includes('fRecall') && rev[0] === 'fBkReplyTemplate', 'save: asks, names the template and the placeholder; «back» opens it');
    c.__go = true; ok(await c.tplConfirmUnknown(['fBkReplyTemplate']) === true && await c.tplConfirmUnknown(['fRecallTemplate']) === true && dlg.length === 2, 'save: «as it is» goes on · nothing wrong ⇒ no question');
    ok(c.tplPreview('fBkReplyTemplate', '', { patient_name: 'س', booking_link: 'L', doctor_name: 'د', clinic_name: N }).startsWith('أهلاً س {booking_link} د '), 'preview: an unsupported placeholder shows raw, exactly as it is sent');
    /* ما تعد به TPL_KEYS = ما يملؤه المُرسِل */
    const K = c.TPL_KEYS, sent = Object.keys(bk(N).buildWaPlaceholderData({ patient_name: 'x', date: '2026-12-14', time: '11:00' })).sort().join();
    ['fTemplate', 'fBkConfirmTemplate', 'fBkReplyTemplate', 'fBkReminderTemplate'].forEach(i => eq(K[i].slice().sort().join(), sent, 'TPL_KEYS ' + i + ' = what is filled'));
    const inFn = (f, n) => slice(S[f], n), all = (keys, src) => keys.every(k => new RegExp('\\b' + k + '\\b').test(src));
    ok(all(K.fRecallTemplate, inFn('patients.html', 'prmMsgData')) && all(K.fBdayTemplate, inFn('patients.html', 'prmMsgData')) && all(K.fRecallTemplate, inFn('pp-wa.js', 'ppRecallShareText')), 'TPL_KEYS recall · birthday');
    eq(K.fEarlierSlotTemplate.slice().sort().join(), sent, 'TPL_KEYS earlier slot = what is filled'); ok(all(K.fNoShowTemplate, inFn('patients.html', 'prmMsgData') + inFn('patients.html', 'prmNoShowMsg')) && all(K.fNoShowTemplate, inFn('pp-wa.js', 'ppNoShowShareText')), 'TPL_KEYS missed appointment (both senders)');
    ['fNoShowTemplate', 'fEarlierSlotTemplate'].forEach(id => eq([...st.matchAll(new RegExp("insertPlaceholderInto\\('" + id + "','\\{(\\w+)\\}'\\)", 'g'))].map(m => m[1]).sort().join(), K[id].slice().sort().join(), id + ': the chips offered = the placeholders that work'));
    ok(all(K.fInstTemplate, inFn('patients.html', 'prmInstMsgData') + inFn('patients.html', 'prmMsgData')) && all(K.fInstTemplate, inFn('pp-plan.js', 'planWa') + inFn('pp-wa.js', 'ppWaVarData')), 'TPL_KEYS installment (both senders)');
    ok(all(K.fReviewTemplate, inFn('pp-wa.js', 'ppReviewShareText')) && !/clinic_phone/.test(inFn('pp-wa.js', 'ppReviewShareText')) && all(K.fIntakeTemplate, inFn('pp-intake.js', 'ppIntakeMsgText')) && all(K.fPortalTemplate, inFn('pp-portal.js', 'ppPortalMsgText')), 'TPL_KEYS review · intake · portal');
    { const lr = fs.readFileSync(path.join(ROOT, 'lab-ready.js'), 'utf8'), bt = lr.slice(lr.indexOf('window.SyClinicMsg.fill(t, {'), lr.indexOf('});', lr.indexOf('window.SyClinicMsg.fill(t, {')));
      ok(K.fLabReadyTemplate.slice().sort().join() === (bt.match(/\b([a-z_]+)(?=: )/g) || []).filter(k => /_|^date$|^time$/.test(k)).sort().join(), 'TPL_KEYS lab ready = what lab-ready.js fills'); }
    const grp = (src, n) => /\/\\\{\(([a-z_|]+)\)\\\}\/g/.exec(slice(src, n))[1].split('|').sort().join();
    ok(['ptMsgCancelled', 'ptMsgRequested', 'ptMsgTooLate', 'ptMsgRejected'].every(i => K[i].slice().sort().join() === grp(S['portal.html'], 'tplMsg')) && ['ptMsgMoved', 'ptMsgCancelOk'].every(i => K[i].slice().sort().join() === grp(S['appt-portal.js'], 'portalTplMsg')), 'TPL_KEYS portal messages = the two real fillers');
    ok(/^async function saveClinicSettings\(\) \{\n  if \(!await tplConfirmUnknown\(/m.test(st) && /async function savePortalSettings\(\) \{\n  if \(!currentUser\) return;\n  if \(!await tplConfirmUnknown\(/.test(st), 'both save buttons check first'); }
  { const c = mk(N, '', { view: 'booking', n: 0, next: null }); c.renderBookingRequests = () => { c.n++; }; c.loadClinicSettingsWa = async () => { if (c.next === 'fail') throw new Error('x'); if (c.next) c.CLINIC_SETTINGS_WA = c.next; }; add(c, 'appt-booking.js', ['bookingMsgSig', 'bookingRefreshSettings']);
    await c.bookingRefreshSettings(); const same = c.n; c.next = { clinic_name: N, clinic_phone: '0933', whatsapp_booking_reply_template: 'جديد' }; await c.bookingRefreshSettings(); const changed = c.n; c.next = 'fail'; await c.bookingRefreshSettings();
    ok(same === 0 && changed === 1 && c.n === 1 && c.CLINIC_SETTINGS_WA.whatsapp_booking_reply_template === 'جديد', 'settings changed elsewhere ⇒ cards rebuilt once; unchanged or failed read ⇒ nothing');
    const ap = S['appointments.html']; ok(/if \(v === 'booking' && typeof bookingRefreshSettings === 'function'\) bookingRefreshSettings\(\);/.test(slice(ap, 'setView')) && /bookingRefreshSettings\(\)/.test(slice(ap, 'apptLiveRefresh')) && /visibilitychange'[^\n]+bookingRefreshSettings\(\)/.test(ap) && /Promise\.race\(\[bookingRefreshSettings\(\)/.test(slice(S['appt-booking.js'], 'showBookingWaConfirm')), 'refresh: opening the tab · live event · coming back · before the confirmation'); }

  /* (٦) */
  ['appt-booking.js', 'appt-wa.js', 'appt-portal.js', 'pp-wa.js', 'pp-intake.js', 'pp-portal.js', 'pp-plan.js', 'patients.html'].forEach(f => ok(!/\|\|\s*'(?:عيادتنا|عيادتي|العيادة)'/.test(S[f]), f + ': clinic-name fallback goes through SyClinicMsg'));
  ['pp-wa.js', 'pp-clinical.js', 'pp-plan.js'].forEach(f => ok(!/lines\.push\('[^']*— ' \+ c\.clinic_name/.test(S[f]), f + ': shared text headers go through SyClinicMsg'));
  return { pass, fails };
}
module.exports = { install };

if (require.main === module) (async () => {
  const S = {}; FILES.forEach(f => { S[f] = fs.readFileSync(path.join(ROOT, f), 'utf8'); });
  S['294'] = fs.readFileSync(path.join(ROOT, 'migrations/294_booking_message_templates.sql'), 'utf8');
  S['313'] = fs.readFileSync(path.join(ROOT, 'migrations/313_booking_reminder_template.sql'), 'utf8');
  S['307'] = fs.readFileSync(path.join(ROOT, 'migrations/307_noshow_earlier_slot_templates.sql'), 'utf8');
  const r = await run(S);
  if (r.fails.length) { r.fails.forEach(f => console.log('  ✗ ' + f)); console.log('❌ prove-clinic-msg: ' + r.fails.length + ' فشل'); process.exit(1); }
  if (!process.argv.includes('--self-test')) { console.log('✅ prove-clinic-msg: ' + r.pass + '/' + r.pass); return; }
  const M = [
    ['time not isolated', 'appt-wa.js', "time: '\\u200E' + fmtTime12(appt.time) + '\\u200E',", 'time: fmtTime12(appt.time),'],
    ['raw placeholder in the intake line', 'appt-booking.js', 'applyWaPlaceholders(bookingIntakeLineOf(', '((x) => x)(bookingIntakeLineOf('],
    ['patient name not passed', 'appt-booking.js', 'bookingIntakeLine(savedAppt.patient_id, ctx.name)', 'bookingIntakeLine(savedAppt.patient_id)'],
    ['doubled word everywhere', 'supabase-init.js', "return tpl(template, d.clinic_name).replace(", "return String(template || '').replace("],
    ['reminder not filled by the shared fill', 'appt-wa.js', 'return window.SyClinicMsg.fill(template, data);', 'return template;'],
    ['patient card not filled by the shared fill', 'pp-wa.js', 'return window.SyClinicMsg.fill(template, data);', 'return template;'],
    ['patients page not filled by the shared fill', 'patients.html', 'return window.SyClinicMsg.fill(tpl, data);', 'return tpl;'],
    ['a placeholder promised but not filled', 'settings.html', "fReviewTemplate: ['patient_name',", "fReviewTemplate: ['clinic_phone', 'patient_name',"],
    ['save without the question', 'settings.html', "if (!bad.length) return true;", 'return true;'],
    ['preview pretends the placeholder works', 'settings.html', 'if (Object.prototype.hasOwnProperty.call(sample, k)) d[k] = sample[k]; });', '}); d = sample;'],
    ['cards not rebuilt after a change', 'appt-booking.js', "if (bookingMsgSig() !== before && view === 'booking') renderBookingRequests();", ''],
    ['title invented twice', 'supabase-init.js', "compose(parts.title || 'د.', parts.name)", "compose('د.', p)"],
    ['name with no clinic word loses it', 'supabase-init.js', 'return PLACE.test(clean(clinicName)) ?', 'return true ?'],
    ['owner card ignored', 'supabase-init.js', 'clean(card || md.full_name || md.name)', 'clean(md.full_name || md.name)'],
    ['reply ignores the clinic template', 'appt-booking.js', "bookingFillTpl('whatsapp_booking_reply_template'", "bookingFillTpl('x'"],
    ['reminder ignores the clinic template', 'appt-booking.js', "CLINIC_SETTINGS_WA.whatsapp_booking_reminder_template) || ''", "'') || ''"],
    ['reminder keeps the line of a missing number', 'appt-booking.js', 'C.drop(tpl, d) ||', 'tpl ||'],
    ['reminder left with a greeting only', 'appt-booking.js', '|| C.drop(BK_DEFAULT_REMINDER_TPL, d), d)', ', d)'],
    ['reminder default text changed', 'appt-booking.js', 'تذكير: موعدكم المؤكّد يوم', 'تذكير بموعدكم يوم'],
    ['reminder without the appointment doctor', 'appt-booking.js', 'ap.date, ap.time, ap.provider_id)', 'ap.date, ap.time)'],
    ['📱 reminds of a cancelled appointment', 'appt-booking.js', '!isFinishedStatus(ap.status) && ', ''],
    ['📱 reminds of a past appointment', 'appt-booking.js', ' && ap.date >= dateStr(new Date())', ''],
    ['📱 no reminder on the day itself', 'appt-booking.js', 'ap.date >= dateStr(new Date())', 'ap.date > dateStr(new Date())'],
    ['📱 reminds a patient already seen', 'appt-booking.js', ' && !ap.dismissed_at', ''],
    ['📱 a cancelled one with the requested date', 'appt-booking.js', ': bookingReplyMsg(req.patient_name, ap.date, ap.time);', ': bookingReplyMsg(req.patient_name, req.requested_date, req.requested_time);'],
    ['settings do not save the reminder', 'settings.html', 'whatsapp_booking_reminder_template: bkReminderTemplate,', ''],
    ['reminder edit not noticed on an open page', 'appt-booking.js', 's.whatsapp_booking_reminder_template, ', ''],
    ['confirm ignores the clinic template', 'appt-booking.js', "bookingFillTpl('whatsapp_booking_confirm_template'", "bookingFillTpl('x'"],
    ['changed time not announced', 'appt-booking.js', '+ (changed ? ', '+ (false ? '],
    ['dentist without title', 'appt-booking.js', "(d.provider_type === 'aesthetic' ? '' : 'د.')", "''"],
    ['«معكم عيادتنا» sent', 'supabase-init.js', 'if (GENERIC[clean(clinicName)])', 'if (false)'],
    ['settings do not save the reply', 'settings.html', 'whatsapp_booking_reply_template: bkReplyTemplate,', ''],
    ['default stored instead of NULL', 'settings.html', "_tplOrNull('fBkConfirmTemplate', DEFAULT_BOOKING_CONFIRM_TEMPLATE)", 'DEFAULT_BOOKING_CONFIRM_TEMPLATE'],
    ['free message without intro', 'pp-wa.js', "' 👋\\n' + (intro ? intro + '\\n' : '') + '\\n'", "' 👋\\n\\n'"],
    ['log shows the intro', 'pp-wa.js', '|السلام)|معكم .+ 🦷$)/', '|السلام))/'],
    ['plan not wired', 'pp-extras.js', 'tel.textContent = aiPlanWithClinic(text);', 'tel.textContent = text;'],
    ['portal time', 'appt-portal.js', "time: '\\u200E' + fmtTime12", 'time: fmtTime12'],
    ['earlier slot ignores the clinic template', 'appt-wa.js', "CLINIC_SETTINGS_WA.whatsapp_earlier_slot_template) || ''", "'') || ''"],
    ['a dateless appointment shows its date', 'appt-wa.js', "if (isPlannedAppt(a) || !a.date) {", 'if (false) {'],
    ['a sentence kept because it names the clinic', 'supabase-init.js', "if (ks.length && !ks.every(function (k) { return alive(s, k); })) {", "if (ks.length && ks.length === toks(s).length) {"],
    ['the fact lost with its sentence', 'supabase-init.js', "if (lostCore || !full(out)) return '';", "if (!full(out)) return '';"],
    ['only a greeting sent', 'supabase-init.js', "<= 2) return '';", "<= 2) return one;"],
    ['connectors left behind', 'supabase-init.js', "        if (ks.length) s = pick(s);\n", ''],
    ['the ask always in English', 'supabase-init.js', "/[\\u0621-\\u064A]/.test(src) || !words(src) ?", 'false ?'],
    ['«د.» ends a sentence', 'supabase-init.js', "return /^(?:\\S|أ\\.د|dr|mr|mrs|ms|prof)$/i.test(w) ? m : w + q", 'return w + q'],
    ['the orphan intro line stays', 'supabase-init.js', "if (!kept.length && !words(s) && out.length) {", 'if (false) {'],
    ['a leading «أو» stays', 'supabase-init.js', "out.push(gap ? l.replace(OR, '$1') : l); gap = false; return;", 'out.push(l); gap = false; return;'],
    ['no way to answer', 'supabase-init.js', "if (ask && at >= 0 && !out.some(contact)) {", 'if (false) {'],
    ['the filled alternative goes with the empty one', 'supabase-init.js', "if (ks.length && !ks.every(function (k) { return alive(s, k); })) {", 'if (ks.length) {'],
    ['hanging «الساعة»', 'supabase-init.js', "(k === 'time' ? '(?:\\\\s*(?:في\\\\s+)?(?:الساعة|at):?)?' : '')", "''"],
    ['a missing time not seen', 'appt-wa.js', "if (!a.time) d.time = '';", ''],
    ['settings do not save the missed-appointment text', 'settings.html', "_tplOrNull('fNoShowTemplate', DEFAULT_NOSHOW_TEMPLATE)", 'null'],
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
