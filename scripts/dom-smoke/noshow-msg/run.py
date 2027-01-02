#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""M307 (30/12/2026) — قالبا «الغياب عن الموعد» و«الموعد الأبكر» بمتصفحٍ حقيقي فوق القاعدة الوهمية (e2e/backend.py).
  send — «متابعة المرضى» ← «غابوا» ← واتساب: النصُّ الافتراضي لمن غاب ولمن أُلغي موعدُه · بلا رقمٍ وبلا حجز ⇒ السطران يُحذفان ·
         وقائمةُ الانتظار ← واتساب بموعدٍ له تاريخ وبلا تاريخ
  undo — «تم التواصل» ثم «تراجع»: المريضُ يعود وصفُّه يُحذف وحده · فشلُ الحذف يُقال · بعد انتهاء المدة لا زرَّ يُضغط
  card — بطاقةُ المريض ← واتساب ← «⚠️ غاب عن موعده» ولو ضُغط «تم التواصل»: النصُّ نفسُه، ويغيب الصفُّ عمّن حجز أو حضر
  booking — «طلبات الحجز» ← 📱 (M313): المؤكّدُ بقالب التذكير وموعدِه النهائي وطبيبِه، وغيرُ المؤكّد بقالب الرد
  edit — الإعدادات: القوالب يُفتحان على الافتراضي، يُعدَّلان ويُحفظان فيخرج نصُّ العيادة من الصفحتين · المعاينة · كالافتراضي ⇒ NULL ·
         الاستعادة · هاتف/حاسوب · فاتح/داكن · عربي/إنكليزي
--self-test: كلُّ طفرةٍ (ملفٌّ يُخدَّم معدَّلاً) يجب أن تُسقط سيناريو."""
import os, sys, datetime
from urllib.parse import unquote
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'e2e'))
try:
    from playwright.sync_api import sync_playwright
except ImportError:
    print('⏭️  playwright غير مثبت — تخطّي مثبت رسالة الغياب'); sys.exit(0)
from backend import *
SELF = '--self-test' in sys.argv
PORT = 8931 + (1 if SELF else 0)
serve(PORT)
BASE = 'http://127.0.0.1:%d/' % PORT
FAILS, N, MUT = [], [0], {}
SHOTS = os.environ.get('NSM_SHOTS')
class Bite(Exception): pass
def ok(tag, c, info=''):
    N[0] += 1
    if not c:
        FAILS.append(tag + (' — ' + str(info)[:400] if info != '' else ''))
        if SELF: raise Bite(tag)
NOW = datetime.date.today()
def iso(n): return (NOW + datetime.timedelta(days=n)).isoformat()
def num(n): d = NOW + datetime.timedelta(days=n); return '%d/%d/%d' % (d.day, d.month, d.year)

def mk(cs=None):
    db = base_db()
    db.t['clinic_settings'][0].update({'clinic_phone': '0999999999', 'booking_enabled': True}); db.t['clinic_settings'][0].update(cs or {})
    P = lambda i, n: {'id': i, 'doctor_id': UID, 'name': n, 'phone': '093300000' + i[1], 'created_at': '2026-11-01T10:00:00Z'}
    db.t['patients'] = [P('P1', 'سامر خليل'), P('P2', 'لينا حداد'), P('P3', 'رنا عيسى'), P('P4', 'ماهر سعيد')]
    A = lambda i, p, n, d, st, **k: dict({'id': i, 'doctor_id': UID, 'patient_id': p, 'patient_name': n, 'date': iso(d) if d is not None else None, 'time': '10:30:00', 'duration': 30,
                                          'status': st, 'confirmation_status': 'confirmed', 'is_planned': False, 'asap': False, 'created_at': '2026-11-01T10:00:00Z'}, **k)
    db.t['appointments'] = [A('A1', 'P1', 'سامر خليل', -1, 'no_show'), A('A2', 'P2', 'لينا حداد', -2, 'cancelled'),
                            A('B1', 'P4', 'ماهر سعيد', 3, 'scheduled', provider_id='D2', booking_request_id='Q1'),
                            A('A3', 'P3', 'رنا عيسى', 5, 'scheduled', asap=True), A('A4', 'P4', 'ماهر سعيد', None, 'scheduled', asap=True, is_planned=True, time=None)]
    db.t['clinic_doctors'].append({'id': 'D2', 'owner_id': UID, 'name': 'براء محمد', 'is_owner': False, 'is_active': True, 'provider_type': 'doctor'})
    Q = lambda i, st, n, ap: {'id': i, 'clinic_id': UID, 'status': st, 'patient_name': n, 'phone': '0933000002', 'requested_date': iso(2), 'requested_time': '09:00:00', 'duration': 30, 'appointment_id': ap, 'created_at': '2026-11-01T10:00:00Z'}
    db.t['booking_requests'] = [Q('Q1', 'confirmed', 'ماهر سعيد', 'B1'), Q('Q2', 'pending', 'سامي نجار', None)]
    return db
def page(b, db, url, ready, w=1366, h=768, theme='light', lang='ar'):
    ctx = context(b, db, w, h, theme, lang)
    def serve_mut(rt):
        name = rt.request.url.split('?')[0].split('/')[-1]
        if name in MUT:
            s = open(os.path.join(ROOT, name), encoding='utf-8').read(); a, r = MUT[name]
            if a not in s: raise RuntimeError('طفرةٌ بلا مرساة: ' + name)
            ct = 'text/html; charset=utf-8' if name.endswith('.html') else 'application/javascript; charset=utf-8'
            return rt.fulfill(status=200, content_type=ct, body=s.replace(a, r, 1))
        return rt.fallback()
    ctx.route('http://127.0.0.1:%d/**' % PORT, serve_mut)
    p = ctx.new_page(); p.set_default_timeout(15000); errs = []
    p.on('pageerror', lambda e: errs.append(str(e)[:300]))
    p.goto(BASE + url); p.wait_for_function(ready, timeout=20000); p.wait_for_timeout(500)
    p.evaluate("()=>{window.__wa=[]; if(window.SyDentWA) window.SyDentWA.open=function(u){window.__wa.push(String(u));};}")   # الرابطُ كما يُسلَّم للفاتح المشترك (تطبيقٌ على الحاسوب · wa.me على الهاتف)
    return ctx, p, errs
PT = "()=>typeof prmNoShowLast!=='undefined' && Object.keys(prmNoShowLast).length===2 && PRM_CLINIC_NAME!=='' && patients.length===4"
AP = "()=>typeof CLINIC_SETTINGS_WA!=='undefined' && !!CLINIC_SETTINGS_WA && typeof appointments!=='undefined' && appointments.some(a=>a.asap) && Object.keys(patientsCache||{}).length>0"
ST = "()=>typeof CLINIC_SETTINGS_WA!=='undefined' && !!CLINIC_SETTINGS_WA && !!document.querySelector('.stg-tpl-btn[data-tpl=\"fNoShowTemplate\"]') && document.getElementById('fNoShowTemplate').value!==''"
def last(p): u = p.evaluate("()=>window.__wa"); return unquote(u[-1]).split('text=', 1)[-1].replace('\u200e', '') if u else ''
def missed(b, db, *look):
    """نصّا «غابوا»: {المريض: النص}"""
    ctx, p, errs = page(b, db, 'patients.html', PT, *look)
    p.evaluate("()=>openPrmModal()"); p.wait_for_timeout(300); p.locator('#prmTabNoShow').click(); p.wait_for_timeout(200)
    out = {}
    for pid in ('P1', 'P2'):
        p.evaluate("()=>{window.__wa=[]}"); p.locator('#prmNoShowView [onclick*="prmDoWaNoShow(\'%s\')"]' % pid).click(); p.wait_for_timeout(500); out[pid] = last(p)
    if SHOTS and look: p.screenshot(path=os.path.join(SHOTS, 'missed-%s-%s.png' % (look[0], look[2])))
    ctx.close(); return out, errs
def waiting(b, db, *look):
    ctx, p, errs = page(b, db, 'appointments.html', AP, *look)
    p.evaluate("()=>openWaitlistModal()"); p.wait_for_timeout(300); out = {}
    for a in ('A3', 'A4'):
        p.evaluate("()=>{window.__wa=[]}"); p.locator('#waitlistBody [onclick*="waitlistWa(\'%s\')"]' % a).click(); p.wait_for_timeout(500); out[a] = last(p)
    ctx.close(); return out, errs

def send(b):
    base = BASE.rstrip('/'); link = base + '/book.html?c=' + UID
    m, e = missed(b, mk()); H = lambda n: 'مرحباً %s،\nمعكم عيادة النور 🦷\n' % n; C = '\nلتحديد موعد جديد راسلونا عبر واتساب: 0999999999\nأو احجزوا من هنا: ' + link
    ok('missed: the default text, clinic first, both contact means', m['P1'] == H('سامر') + 'لم تحضروا إلى موعدكم يوم ' + num(-1) + '.' + C, m['P1'])
    ok('missed: a cancelled appointment is said to be cancelled', m['P2'] == H('لينا') + 'أُلغي موعدكم يوم ' + num(-2) + '.' + C, m['P2'])
    ok('missed: no JS error', not e, e[:3])
    m, e = missed(b, mk({'clinic_phone': None, 'booking_enabled': False}))
    ok('missed: no number and booking off ⇒ asks for a reply', m['P1'] == H('سامر') + 'لم تحضروا إلى موعدكم يوم ' + num(-1) + '.\nلتحديد موعد جديد يرجى الرد على هذه الرسالة.', m['P1'])
    m, e = missed(b, mk({'clinic_phone': None}))
    ok('missed: no number, booking on ⇒ the link line stands alone, no leading «أو»', m['P1'] == H('سامر') + 'لم تحضروا إلى موعدكم يوم ' + num(-1) + '.\nاحجزوا من هنا: ' + link, m['P1'])
    m, e = missed(b, mk({'clinic_phone': None, 'booking_enabled': False, 'whatsapp_noshow_template': 'أهلاً {patient_name}\n{appt_outcome} يوم {last_date}\nللتواصل مع {clinic_name} عبر واتساب: {clinic_phone}'}))
    ok('missed: the clinic text, its number missing ⇒ no cut sentence, asks for a reply', m['P1'] == 'أهلاً سامر خليل\nلم تحضروا إلى موعدكم يوم ' + num(-1) + '\nلتحديد موعد جديد يرجى الرد على هذه الرسالة.' and not e, (m['P1'], e[:3]))
    w, e = waiting(b, mk()); H2 = lambda n: 'مرحباً %s،\nمعكم عيادة النور 🦷\nتحرّر لدينا موعد أبكر — هل يناسبكم تقديم موعدكم؟\n' % n; T = 'يرجى الرد لتأكيد الحجز 🙏\nللتواصل عبر واتساب: 0999999999'
    ok('earlier slot: names the current appointment', w['A3'].startswith(H2('رنا عيسى') + 'موعدكم الحالي: يوم ') and num(5) + ' الساعة 10:30 AM\n' + T in w['A3'], w['A3'])
    ok('earlier slot: no date yet ⇒ the line is left out', w['A4'] == H2('ماهر سعيد') + T, w['A4'])
    ok('earlier slot: no JS error', not e, e[:3])
    db = mk(); next(a for a in db.t['appointments'] if a['id'] == 'A3')['time'] = None; w, e = waiting(b, db)
    ok('earlier slot: a date without a time ⇒ no hanging «الساعة»', 'الساعة' not in w['A3'] and num(5) + '\n' + T in w['A3'] and not e, (w['A3'], e[:3]))

LOOKS = ((1366, 768, 'light', 'ar'), (1366, 768, 'dark', 'en'), (390, 844, 'dark', 'ar'), (360, 740, 'light', 'en'))
def arabic(s): return any('\u0621' <= c <= '\u064a' for c in s)
TOAST = """()=>{var t=document.getElementById('syToast'), b=t&&t.querySelector('button'); if(!b) return null; var q=t.getBoundingClientRect(), r=b.getBoundingClientRect();
  var e=document.elementFromPoint(r.left+r.width/2, r.top+r.height/2);
  return {text:t.innerText, label:b.innerText.trim(), fit:q.left>=0&&q.right<=innerWidth&&q.bottom<=innerHeight, hit:e===b||b.contains(e), h:r.height, over:b.scrollWidth-b.clientWidth};}"""
def undo(b):
    for look in (LOOKS[0], LOOKS[2]) if SELF else LOOKS:
        w, h, theme, lang = look; tag = 'undo %d %s %s' % (w, theme, lang); db = mk()
        old = {'id': 'R0', 'owner_id': UID, 'patient_id': 'P1', 'recalled_at': '2026-01-01T10:00:00Z', 'channel': 'whatsapp'}; db.t['patient_recalls'] = [dict(old)]
        ctx, p, errs = page(b, db, 'patients.html', PT, *look)
        p.evaluate("()=>openPrmModal()"); p.wait_for_timeout(300); p.locator('#prmTabNoShow').click(); p.wait_for_timeout(200)
        mark = lambda i: (p.locator('#prmNoShowView [onclick*="prmMarkRecalled(\'%s\')"]' % i).click(), p.wait_for_timeout(700))
        rows = lambda: [i for i in ('P1', 'P2') if p.locator('#prmNoShowView [onclick*="prmMarkRecalled(\'%s\')"]' % i).count()]
        mark('P1'); t = p.evaluate(TOAST)
        ok(tag + ': marked, hidden, and «undo» offered on the screen', rows() == ['P2'] and len(db.t['patient_recalls']) == 2 and t and t['fit'] and t['hit'] and t['h'] >= 36 and t['over'] <= 0, (rows(), t))
        ok(tag + ': says it in the language of the page', t and (not arabic(t['text']) and 'Undo' in t['label'] if lang == 'en' else 'تراجع' in t['label'] and 'تم تسجيل الاستدعاء' in t['text']), t)
        ok(tag + ': does not cover the buttons of the next patient', p.evaluate("()=>[...document.querySelectorAll('#prmNoShowView button')].every(function(b){var r=b.getBoundingClientRect(),e=document.elementFromPoint(r.left+r.width/2,r.top+r.height/2);return e===b||b.contains(e)})"))
        if SHOTS: p.screenshot(path=os.path.join(SHOTS, 'undo-%d-%s-%s.png' % (w, theme, lang)))
        p.locator('#syToast button').click(); p.wait_for_timeout(700)
        ok(tag + ': the patient is back, only the new record is deleted', rows() == ['P1', 'P2'] and [r['id'] for r in db.t['patient_recalls']] == ['R0'] and p.locator('#prmNoShowCount').inner_text() == '2', (rows(), db.t['patient_recalls']))
        ok(tag + ': the next message carries no button', p.locator('#syToast button').count() == 0 and (lang == 'ar' or not arabic(p.locator('#syToast').inner_text())), p.locator('#syToast').inner_text())
        mark('P1'); db.t['patient_recalls'] = [r for r in db.t['patient_recalls'] if r['id'] == 'R0']   # حُذف من جهازٍ آخر ⇒ صفرُ صفوف
        p.locator('#syToast button').click(); p.wait_for_timeout(700)
        ok(tag + ': nothing deleted ⇒ says it failed, no false success', rows() == ['P2'] and p.evaluate("()=>document.getElementById('syToast').classList.contains('err')"), rows())
        if look == LOOKS[0]:
            mark('P2'); p.wait_for_timeout(8300)
            ok(tag + ': gone after its time, and not pressable', p.evaluate("()=>{var t=document.getElementById('syToast');return !t.classList.contains('show')&&getComputedStyle(t).pointerEvents==='none'&&t.querySelector('button').disabled}"))
        ok(tag + ': no JS error', not errs, errs[:3]); ctx.close()

CD = "()=>typeof openWaHub==='function' && typeof patient!=='undefined' && !!patient && !!patient.name && Array.isArray(allAppointmentsForTl) && allAppointmentsForTl.length>0 && !!CLINIC_SETTINGS_WA"
def card(b):
    base = BASE.rstrip('/'); C = '\nلتحديد موعد جديد راسلونا عبر واتساب: 0999999999\nأو احجزوا من هنا: ' + base + '/book.html?c=' + UID
    def hub(pid, db, *look):
        ctx, p, errs = page(b, db, 'patient-profile.html?id=' + pid, CD, *look); p.evaluate("()=>openWaHub()"); p.wait_for_selector('#ppWaHubModal .wa-hub-item'); p.wait_for_timeout(300)
        return ctx, p, errs, p.locator('#ppWaHubBody [onclick="ppWaHubMissed()"]')
    for look in LOOKS[:1] if SELF else LOOKS:
        w, h, theme, lang = look; tag = 'card %d %s %s' % (w, theme, lang); db = mk(); db.t['patient_messages'] = []
        db.t['patient_recalls'] = [{'id': 'R1', 'owner_id': UID, 'patient_id': 'P1', 'recalled_at': NOW.isoformat() + 'T00:00:00Z', 'channel': 'whatsapp'}]   # ضُغط «تم التواصل»
        ctx, p, errs, r = hub('P1', db, *look); n = r.count(); txt = r.inner_text() if n else ''
        ok(tag + ': the row, with the date, though «contacted» was pressed', n == 1 and num(-1) in txt and ('غاب عن موعده' in txt if lang == 'ar' else not arabic(txt)), txt)
        fit = n and r.evaluate("(e)=>{var q=e.getBoundingClientRect();return q.left>=0&&q.right<=innerWidth+1&&e.scrollWidth<=e.clientWidth+1&&document.documentElement.scrollWidth<=innerWidth+1}")
        ok(tag + ': inside the screen', bool(fit))
        if SHOTS: p.screenshot(path=os.path.join(SHOTS, 'hub-%d-%s-%s.png' % (w, theme, lang)))
        r.click(); p.wait_for_selector('#ppWaComposeSendBtn'); p.wait_for_timeout(300)
        ok(tag + ': the same text as «غابوا»', p.input_value('#ppWaComposeMsg') == 'مرحباً سامر،\nمعكم عيادة النور 🦷\nلم تحضروا إلى موعدكم يوم ' + num(-1) + '.' + C, p.input_value('#ppWaComposeMsg'))
        if lang == 'en': ok(tag + ': the title reads in English', not arabic(p.inner_text('#ppWaComposeTitle')), p.inner_text('#ppWaComposeTitle'))
        if SHOTS: p.screenshot(path=os.path.join(SHOTS, 'compose-%d-%s-%s.png' % (w, theme, lang)))
        p.evaluate("()=>{window.__wa=[];window.SyDentWA.open=(u,x,cb)=>{window.__wa.push(String(u));if(cb)cb()}}"); p.locator('#ppWaComposeSendBtn').click()
        p.wait_for_selector('.sy-dialog [data-sy-act="ok"]'); ok(tag + ': not in the message log before «yes, sent» (wa-sent.js)', not db.t.get('patient_messages')); p.click('.sy-dialog [data-sy-act="ok"]'); p.wait_for_timeout(700)
        ok(tag + ': sent and kept in the message log', 'لم تحضروا إلى موعدكم' in last(p) and [m['kind'] for m in db.t['patient_messages']] == ['other'], (last(p), db.t['patient_messages']))
        ok(tag + ': no JS error', not errs, errs[:3]); ctx.close()
    ctx, p, errs, r = hub('P2', mk()); t = r.inner_text() if r.count() else ''
    ok('card: a cancelled appointment is said to be cancelled', 'أُلغي موعده ولم يحجز بعده' in t and num(-2) in t, t); ctx.close()
    db = mk(); db.t['appointments'].append(dict(db.t['appointments'][0], id='A9', date=iso(4), status='scheduled')); ctx, p, errs, r = hub('P1', db)
    ok('card: booked again ⇒ no row', r.count() == 0); ctx.close()
    ctx, p, errs, r = hub('P3', mk()); ok('card: a patient who only has a coming appointment ⇒ no row', r.count() == 0 and not errs, errs[:3]); ctx.close()

DOW = ['الاثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة', 'السبت', 'الأحد']
def day(n): return DOW[(NOW + datetime.timedelta(days=n)).weekday()] + ' ' + num(n)
def booked(b, db, *look):
    """{اسم المريض: نصُّ زرِّ 📱 على بطاقة طلبه}"""
    ctx, p, errs = page(b, db, 'appointments.html', "()=>typeof bookingRequests!=='undefined' && bookingRequests.length===2 && !!CLINIC_SETTINGS_WA && CLINIC_DOCTORS.some(d=>d.id==='D2') && appointments.some(a=>a.id==='B1')", *look)
    p.evaluate("()=>setView('booking')"); p.wait_for_selector('.booking-item'); p.wait_for_timeout(500)
    L = p.evaluate("()=>[...document.querySelectorAll('#bookingContent .booking-item')].map(function(c){var a=c.querySelector('a[href*=\"wa.me\"]');return [c.innerText, a?a.getAttribute('href'):'']})"); ctx.close()
    return {n: next((unquote(h).split('text=', 1)[-1].replace('\u200e', '') for t, h in L if n in t), None) for n in ('ماهر', 'سامي')}, errs
def booking(b):
    H = 'مرحباً %s،\nمعكم عيادة النور 🦷\n'
    m, e = booked(b, mk())
    ok('booking: confirmed ⇒ the reminder, with the final time and not the requested one', m['ماهر'] == H % 'ماهر سعيد' + 'تذكير: موعدكم المؤكّد يوم ' + day(3) + ' الساعة 10:30 AM. نتطلع لرؤيتكم.', m)
    ok('booking: not confirmed ⇒ the reply, not the reminder', m['سامي'] == H % 'سامي نجار' + 'بخصوص طلب حجزكم يوم ' + day(2) + ' الساعة 09:00 AM:\n', m)
    m, e2 = booked(b, mk({'whatsapp_booking_reminder_template': 'أهلاً {patient_first_name}، موعدكم مع {doctor_name} {date} {time}\nللتواصل: {clinic_phone}', 'clinic_phone': None}))
    ok('booking: the clinic template, the appointment doctor, no line for a missing number', m['ماهر'] == 'أهلاً ماهر، موعدكم مع د. براء محمد ' + num(3) + ' 10:30 AM', m)
    for why, ch, when in (('cancelled', {'status': 'cancelled'}, 3), ('past', {'date': iso(-4)}, -4)):
        db = mk(); next(a for a in db.t['appointments'] if a['id'] == 'B1').update(ch); m, e3 = booked(b, db); e2 = e2 + e3
        ok('booking: %s appointment ⇒ the reply with its date, not «confirmed»' % why, m['ماهر'] == H % 'ماهر سعيد' + 'بخصوص طلب حجزكم يوم ' + day(when) + ' الساعة 10:30 AM:\n', m)
    ok('booking: no JS error', not e and not e2, (e + e2)[:3])

def edit(b):
    combos = ((1366, 768, 'light', 'ar'),) if SELF else ((1366, 768, 'light', 'ar'), (1366, 768, 'dark', 'en'), (390, 844, 'dark', 'ar'), (360, 740, 'light', 'en'))
    for look in combos:
        w, h, theme, lang = look; tag = 'edit %d %s %s' % (w, theme, lang); db = mk(); row = db.t['clinic_settings'][0]
        ctx, p, errs = page(b, db, 'settings.html#templates', ST, *look); D = {}
        for f, n in (('fNoShowTemplate', 7), ('fEarlierSlotTemplate', 8), ('fBkReminderTemplate', 8)):
            D[f] = p.input_value('#' + f); p.locator('.stg-tpl-btn[data-tpl="%s"]' % f).click(); p.wait_for_timeout(200)
            g = p.evaluate("""(f)=>{var t=document.getElementById(f), x=t.parentNode, W=innerWidth, L=[...x.querySelectorAll('.wa-placeholder-pill')];
              return {fit:[t].concat(L).every(function(e){var q=e.getBoundingClientRect();return q.width>0&&q.left>=0&&q.right<=W+1}), n:L.length, over:document.documentElement.scrollWidth-W, box:t.scrollHeight<=t.clientHeight+2, text:x.innerText};}""", f)
            ok(tag + ': %s shown with its placeholders, inside the screen' % f, g['fit'] and g['n'] == n and g['over'] <= 1 and g['box'], g)
            if lang == 'en': ok(tag + ': %s reads in English' % f, not any('\u0621' <= c <= '\u064a' for c in g['text']), g['text'])
            if SHOTS: p.screenshot(path=os.path.join(SHOTS, 'set-%s-%d-%s-%s.png' % (f, w, theme, lang)))
        p.evaluate("()=>previewTemplate()"); p.wait_for_timeout(200); pv = p.evaluate("()=>document.getElementById('waPreviewBubble').textContent"); p.evaluate("()=>closeWaPreview()")
        ok(tag + ': the preview shows both cases of each, nothing raw', '{' not in pv and 'أُلغي موعدكم يوم ' in pv and 'لم تحضروا إلى موعدكم يوم ' + num(-1) in pv and pv.count('تحرّر لدينا موعد أبكر') == 2 and pv.count('موعدكم الحالي') == 1, pv[-900:])
        p.locator('#btnSaveWa').click(); p.wait_for_timeout(900)
        ok(tag + ': untouched ⇒ stored as «default»', 'whatsapp_noshow_template' in row and row['whatsapp_noshow_template'] is None and row.get('whatsapp_earlier_slot_template', 0) is None and row.get('whatsapp_booking_reminder_template', 0) is None, row)
        p.locator('.stg-tpl-btn[data-tpl="fNoShowTemplate"]').click(); p.fill('#fNoShowTemplate', 'نص العيادة {patient_name} ')
        p.evaluate("()=>{var t=document.getElementById('fNoShowTemplate'); t.setSelectionRange(t.value.length,t.value.length);}"); p.locator('.wa-placeholder-pill[onclick*="fNoShowTemplate"]', has_text='{last_date}').click()
        p.locator('.stg-tpl-btn[data-tpl="fEarlierSlotTemplate"]').click(); p.fill('#fEarlierSlotTemplate', 'عرض {patient_first_name} لدى {clinic_name}')
        p.locator('.stg-tpl-btn[data-tpl="fBkReminderTemplate"]').click(); p.fill('#fBkReminderTemplate', 'حجز {patient_name} {date}')
        p.locator('#btnSaveWa').click(); p.wait_for_timeout(900)
        ok(tag + ': all three saved', row.get('whatsapp_booking_reminder_template') == 'حجز {patient_name} {date}' and row.get('whatsapp_noshow_template') == 'نص العيادة {patient_name} {last_date}' and row.get('whatsapp_earlier_slot_template') == 'عرض {patient_first_name} لدى {clinic_name}', row)
        m, e1 = missed(b, db, *look); a, e2 = waiting(b, db, *look); k, e3 = booked(b, db, *look)
        ok(tag + ': the clinic text goes out from every page', k['ماهر'] == 'حجز ماهر سعيد ' + num(3) and m['P1'] == 'نص العيادة سامر خليل ' + num(-1) and a['A3'] == 'عرض رنا لدى عيادة النور', (m, a, k))
        p.evaluate("()=>{resetTemplate()}"); p.wait_for_selector('.sy-dialog .btn-sy-ok'); p.wait_for_timeout(200); dt = p.inner_text('.sy-dialog'); p.locator('.sy-dialog .btn-sy-ok').click(); p.wait_for_timeout(300)
        ok(tag + ': restore names both and brings them back', all(p.input_value('#' + f) == D[f] for f in D) and (('missed appointment' in dt and 'confirmed booking reminder' in dt and 'fourteen' in dt) if lang == 'en' else ('الغياب عن الموعد' in dt and 'الموعد الأبكر' in dt and 'تذكير الحجز المؤكّد' in dt)), dt)
        ok(tag + ': no JS error', not errs and not e1 and not e2 and not e3, (errs + e1 + e2 + e3)[:3]); ctx.close()

MUTANTS = [
    ('patients.html', "      PRM_NOSHOW_TPL   = cs.data.whatsapp_noshow_template || '';\n", "", edit),
    ('patients.html', "window.SyClinicMsg.outcome(last.status)", "window.SyClinicMsg.outcome('')", send),
    ('patients.html', "window.SyClinicMsg.missed(PRM_NOSHOW_TPL.trim() || DEFAULT_NOSHOW_TPL, d, DEFAULT_NOSHOW_TPL)", "(PRM_NOSHOW_TPL.trim() || DEFAULT_NOSHOW_TPL)", send),
    ('patients.html', "{ label: '↩️ تراجع', fn:", "{ label: '', fn:", undo),
    ('patients.html', ".delete().eq('id', rowId)", ".delete().eq('patient_id', id)", undo),
    ('patients.html', "    if (!del.data || del.data.length !== 1) throw new Error('no row deleted');\n", "", undo),
    ('sidebar.js', "'#syToast.act.show{pointer-events:auto;}' +", "", undo),
    ('sidebar.js', "{bottom:auto;top:calc(", "{top:auto;bottom:calc(", undo),
    ('sidebar.js', "if (on) bt.disabled = true; }", "}", undo),
    ('pp-wa.js', "  if (_ms) rows.push(", "  if (false) rows.push(", card),
    ('pp-wa.js', "if ((list || []).some(", "if (false && (list || []).some(", card),
    ('pp-wa.js', "ppNoShowShareText(last), undefined, undefined, undefined, 'other'", "ppNoShowShareText(last), undefined, undefined, undefined, 'recall'", card),
    ('supabase-init.js', "if (ask && at >= 0 && !out.some(contact)) {", "if (false) {", send),
    ('supabase-init.js', "if (ks.length && !ks.every(function (k) { return alive(s, k); })) {", "if (ks.length && ks.length === toks(s).length) {", send),
    ('appt-wa.js', "if (!a.time) d.time = '';", "", send),
    ('appt-wa.js', "encodeURIComponent(msg);\n  if (!pid)", "encodeURIComponent('');\n  if (!pid)", send),
    ('appt-wa.js', "window.SyClinicMsg.drop(tpl, d) ||", "tpl ||", send),
    ('appt-booking.js', "!isFinishedStatus(ap.status) && ", "", booking),
    ('appt-booking.js', " && ap.date >= dateStr(new Date())", "", booking),
    ('appt-booking.js', "C.drop(tpl, d) ||", "tpl ||", booking),
    ('appt-booking.js', "ap.date, ap.time, ap.provider_id)", "ap.date, ap.time)", booking),
    ('settings.html', "    whatsapp_booking_reminder_template: bkReminderTemplate,\n", "", edit),
    ('settings.html', "if (bm) bm.value = DEFAULT_BOOKING_REMINDER_TEMPLATE;", "", edit),
    ('settings.html', "    whatsapp_noshow_template: noShowTemplate,\n", "", edit),
    ('settings.html', "    whatsapp_earlier_slot_template: earlierSlotTemplate,\n", "", edit),
    ('settings.html', "if (ns) ns.value = DEFAULT_NOSHOW_TEMPLATE;", "", edit),
    ('settings.html', "{ clinic_phone: document.getElementById('fClinicPhone').value.trim() }, over)", "{}, {})", edit),
]
with sync_playwright() as pw:
    b = pw.chromium.launch()
    if not SELF:
        send(b); undo(b); card(b); booking(b); edit(b)
        for f in FAILS: print('FAIL ' + f)
        print(('✅' if not FAILS else '❌') + ' noshow-msg: %d/%d على الصفحات الحقيقية' % (N[0] - len(FAILS), N[0]))
        b.close(); sys.exit(1 if FAILS else 0)
    bit = 0
    for f, a, r, fn in MUTANTS:
        MUT.clear(); MUT[f] = (a, r); FAILS.clear()
        try: fn(b)
        except Bite: pass
        except Exception as e: print('⚠️ ' + str(e)[:200]); FAILS.append('exception')
        if FAILS: bit += 1
        else: print('❌ طفرةٌ لم تعضّ: ' + f + ' :: ' + a[:60])
    b.close()
    print(('✅' if bit == len(MUTANTS) else '❌') + ' noshow-msg --self-test: %d/%d طفرات تعضّ' % (bit, len(MUTANTS)))
    sys.exit(0 if bit == len(MUTANTS) else 1)
