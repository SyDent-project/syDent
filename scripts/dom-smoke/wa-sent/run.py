#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""wa-sent.js (01/01/2027) — «هل أرسلت الرسالة؟»: لا يُسجَّل بالمراسلات إلا ما أكّد المستخدمُ إرسالَه، بمتصفحٍ حقيقي فوق القاعدة الوهمية (e2e/backend.py).
  card  — الرسالةُ الحرة: فتحُ واتساب لا يكتب شيئاً · «لا» ⇒ صفرُ كتابة · «نعم» ⇒ صفٌّ واحد وسجلُّ نشاطٍ والقائمةُ تتحدّث · لا سؤالَ ما دام المستخدمُ بواتساب ·
          التذكير («أُرسل ✓» بعد نعم فقط) · شرحُ الخطة · نسخُ الرابط ليس رسالة
  later — أُغلقت الصفحةُ قبل الجواب ⇒ لا شيءَ بالسجل، والسؤالُ عند فتح بطاقة المريض نفسه (لا غيره) · جوابٌ متأخر بوقت الإرسال · أقدمُ من أسبوع يُنسى · الخروجُ يمسحها
  fail  — لا تطبيقَ واتساب ⇒ لا سؤال · تعذّرت الكتابة ⇒ تبقى ويُعاد السؤال · ردٌّ ضاع ⇒ لا تكرار · قراءةٌ فقط ⇒ تُنسى
  other — صفحةُ المرضى (استدعاء · تهنئة · غياب، رسالتان متتاليتان ⇒ سؤالان) · المواعيد (تذكير · موعدٌ أبكر · ردُّ البوابة)
  erase — حذفُ رسالةٍ وتذكير · ما كتبه المريضُ من بوابته بلا زرّ · وضعُ القراءة بلا زرّ
  looks — هاتف/حاسوب · فاتح/داكن · عربي/إنكليزي
--self-test: كلُّ طفرةٍ (ملفٌّ يُخدَّم معدَّلاً) يجب أن تُسقط سيناريو."""
import os, sys, json, datetime
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'e2e'))
try:
    from playwright.sync_api import sync_playwright
except ImportError:
    print('⏭️  playwright غير مثبت — تخطّي مثبت تأكيد الإرسال'); sys.exit(0)
from backend import *
SELF = '--self-test' in sys.argv
PORT = 8951 + (1 if SELF else 0)
serve(PORT)
BASE = 'http://127.0.0.1:%d/' % PORT
FAILS, N, MUT = [], [0], {}
SHOTS = os.environ.get('WAS_SHOTS')
class Bite(Exception): pass
def ok(tag, c, info=''):
    N[0] += 1
    if not c:
        FAILS.append(tag + (' — ' + str(info)[:400] if info != '' else ''))
        if SELF: raise Bite(tag)
NOW = datetime.date.today()
def iso(n): return (NOW + datetime.timedelta(days=n)).isoformat()
KEY = 'sydent.wa_pending.' + UID
def ago(**k): return (datetime.datetime.now(datetime.timezone.utc) - datetime.timedelta(**k)).strftime('%Y-%m-%dT%H:%M:%S.000Z')

def mk(**t):
    db = base_db()
    db.t['clinic_settings'][0].update({'clinic_phone': '0999999999', 'booking_enabled': True, 'whatsapp_reminders_enabled': True})
    P = lambda i, n, **k: dict({'id': i, 'doctor_id': UID, 'name': n, 'phone': '093300000' + i[1], 'created_at': '2026-01-01T10:00:00Z'}, **k)
    db.t['patients'] = [P('P1', 'سامر خليل'), P('P2', 'لينا حداد', dob='1990-' + iso(0)[5:]), P('P3', 'رنا عيسى')]
    A = lambda i, p, n, d, **k: dict({'id': i, 'doctor_id': UID, 'patient_id': p, 'patient_name': n, 'date': iso(d), 'time': '10:30:00', 'duration': 30, 'type': 'فحص',
                                     'status': 'scheduled', 'confirmation_status': 'confirmed', 'is_planned': False, 'asap': False, 'created_at': '2026-11-01T10:00:00Z'}, **k)
    db.t['appointments'] = [A('A1', 'P1', 'سامر خليل', 3), A('A2', 'P2', 'لينا حداد', -2, status='no_show'), A('A3', 'P3', 'رنا عيسى', 5, asap=True)]
    db.t['patient_messages'] = []; db.t['reminder_logs'] = []; db.t.update(t); return db
INIT = "window.__wa=[];window.open=function(u){window.__wa.push(String(u));return {focus:function(){},close:function(){},location:{}};};"
READY = {'patient-profile': "()=>typeof patient!=='undefined'&&!!patient&&typeof upcomingAppts!=='undefined'&&!!CLINIC_SETTINGS_WA",
         'patients': "()=>typeof patients!=='undefined'&&patients.length===3&&typeof prmNoShowLast!=='undefined'&&PRM_CLINIC_NAME!==''",
         'appointments': "()=>typeof appointments!=='undefined'&&appointments.length===3&&!!CLINIC_SETTINGS_WA&&Object.keys(patientsCache||{}).length>0"}
def goto(p, url): p.goto(BASE + url); p.wait_for_function(READY[url.split('.')[0]], timeout=20000); p.wait_for_timeout(400)
def page(b, db, url, w=390, h=844, theme='light', lang='ar', mode='web', ls=None, hook=None):
    L = {'sydent_wa_mode': mode} if mode else {}; L.update(ls or {})
    ctx = context(b, db, w, h, theme, lang, L)
    def mut(rt):
        name = rt.request.url.split('?')[0].split('/')[-1]
        if name in MUT:
            s = open(os.path.join(ROOT, name), encoding='utf-8').read(); a, r = MUT[name]
            if a not in s: raise RuntimeError('طفرةٌ بلا مرساة: ' + name)
            return rt.fulfill(status=200, content_type=('text/html' if name.endswith('.html') else 'application/javascript') + '; charset=utf-8', body=s.replace(a, r, 1))
        return rt.fallback()
    ctx.route('http://127.0.0.1:%d/**' % PORT, mut)
    if hook: ctx.route('**/rest/v1/patient_messages*', hook)
    ctx.add_init_script(INIT)
    p = ctx.new_page(); p.set_default_timeout(8000); errs = []
    p.on('pageerror', lambda e: errs.append(str(e)[:300])); goto(p, url); return ctx, p, errs
def wr(db, t, m='POST'): return [w for w in db.writes if w[0] == t and w[1] == m]
def rows(db, t='patient_messages'): return db.t.get(t) or []
def acts(db, t):
    return [r for w in wr(db, 'audit_log') for r in (w[2] if isinstance(w[2], list) else [w[2] or {}]) if r.get('action_type') == t]
def pend(p): return json.loads(p.evaluate("(k)=>localStorage.getItem(k)||'[]'", KEY))
ASK = '.sy-dialog:has-text("هل أرسلت الرسالة؟"), .sy-dialog:has-text("Did you send the message?")'
def asked(p, ms=4000):
    try: p.wait_for_selector(ASK, timeout=ms); return True
    except Exception: return False
def answer(p, yes):
    if not asked(p): raise Bite('no question') if SELF else AssertionError('لم يظهر السؤال')
    p.click(ASK.split(',')[0] + ' [data-sy-act="%s"]' % ('ok' if yes else 'cancel')); p.wait_for_timeout(600)
def free(p, txt):
    p.evaluate("()=>{ppWaHubFree()}"); p.wait_for_selector('#ppWaComposeModal.open'); p.fill('#ppWaComposeMsg', txt); p.click('#ppWaComposeSendBtn'); p.wait_for_timeout(150)
def tab(p): p.evaluate("()=>{var t=[...document.querySelectorAll('.tab')].find(e=>/'msgs'/.test(e.getAttribute('onclick')));t.click();}"); p.wait_for_timeout(500)

def card(b):
    db = mk(); ctx, p, errs = page(b, db, 'patient-profile.html?id=P1'); tab(p)
    free(p, 'مرحباً سامر، نص أول')
    ok('card: WhatsApp opens with the text', len(p.evaluate('__wa')) == 1)
    ok('card: opening WhatsApp logs nothing', not rows(db) and not wr(db, 'patient_messages') and not acts(db, 'message.send') and len(pend(p)) == 1)
    ok('card: on return the question names the patient', asked(p) and 'سامر خليل' in p.inner_text('.sy-dialog') and 'نعم، أُرسلت' in p.inner_text('.sy-dialog'))
    ok('card: still nothing before the answer', not rows(db) and p.locator('.msg-card').count() == 0)
    answer(p, False)
    ok('card: «no» ⇒ nothing logged, nothing left waiting', not rows(db) and not acts(db, 'message.send') and not pend(p) and p.locator('.msg-card').count() == 0 and p.locator('.sy-dialog').count() == 0)
    free(p, 'مرحباً سامر، نص ثان'); answer(p, True); R = rows(db)
    ok('card: «yes» ⇒ one row with the text, kind and number', len(R) == 1 and R[0]['body'] == 'مرحباً سامر، نص ثان' and R[0]['kind'] == 'free' and R[0]['channel'] == 'whatsapp_link' and R[0]['recipient_phone'] == '963933000001' and R[0]['owner_id'] == UID and R[0]['patient_id'] == 'P1', R)
    ok('card: answered right away ⇒ the time is the server\'s', 'created_at' not in (wr(db, 'patient_messages')[0][2] or {}), wr(db, 'patient_messages'))
    ok('card: the list and its count follow, without a reload', p.locator('.msg-card').count() == 1 and p.inner_text('#msgsBadge') == '1' and not pend(p))
    a = acts(db, 'message.send'); ok('card: one activity line', len(a) == 1 and 'رسالة حرة' in a[0]['description'] and 'سامر خليل' in a[0]['description'], a)
    # المستخدمُ ما زال بواتساب ⇒ لا سؤال
    p.evaluate("()=>{window.__h=true;Object.defineProperty(document,'visibilityState',{configurable:true,get:()=>window.__h?'hidden':'visible'})}")
    free(p, 'نص ثالث'); p.wait_for_timeout(2600)
    ok('card: no question while the user is in WhatsApp', p.locator('.sy-dialog').count() == 0 and len(pend(p)) == 1)
    p.evaluate("()=>{window.__h=false;document.dispatchEvent(new Event('visibilitychange'))}")
    answer(p, True); ok('card: asked when they come back', len(rows(db)) == 2)
    # التذكير
    p.evaluate("()=>{openWaReminderFromProfile()}"); p.wait_for_selector('#ppWaModal.open'); p.click('#ppWaSendBtn'); p.wait_for_timeout(200)
    ok('reminder: not logged and not marked sent when WhatsApp opens', not rows(db, 'reminder_logs') and not p.evaluate("()=>!!lastReminderLogByAppt['A1']") and p.locator('#ppWaModal.open').count() == 0)
    answer(p, False); ok('reminder: «no» ⇒ the appointment is not marked as reminded', not rows(db, 'reminder_logs') and not p.evaluate("()=>!!lastReminderLogByAppt['A1']"))
    p.evaluate("()=>{openWaReminderFromProfile()}"); p.click('#ppWaSendBtn'); answer(p, True); R = rows(db, 'reminder_logs')
    ok('reminder: «yes» ⇒ logged and marked', len(R) == 1 and R[0]['appointment_id'] == 'A1' and R[0]['status'] == 'sent' and p.evaluate("()=>!!lastReminderLogByAppt['A1']") and p.locator('.msg-card').count() == 3, R)
    ok('reminder: its activity line names the appointment time', any('تذكير بموعد' in x['description'] and '10:30' in x['description'] for x in acts(db, 'message.send')), acts(db, 'message.send'))
    # شرحُ الخطة
    p.evaluate("()=>{document.getElementById('aiPlanText').textContent='شرح الخطة للمريض';aiPlanWaSend()}"); answer(p, True)
    ok('plan: logged under its kind after «yes»', rows(db)[-1]['kind'] == 'plan' and rows(db)[-1]['body'] == 'شرح الخطة للمريض', rows(db)[-1])
    # النسخُ ليس رسالة
    n = len(rows(db)); p.evaluate("()=>{navigator.clipboard.writeText=async()=>{};return ppIntakeCopyLink()}"); p.wait_for_timeout(500)
    p.evaluate("()=>{ppPortalCopyLink()}"); p.wait_for_selector('.sy-dialog-choice'); p.locator('.sy-dialog-choice').first.click(); p.wait_for_selector('.sy-dialog:has-text("ماذا تريد أن تنسخ")'); p.locator('.sy-dialog-choice').first.click(); p.wait_for_timeout(600)
    ok('copy: a copied link is not a message, but stays in the activity log', len(rows(db)) == n and len(acts(db, 'message.copy')) == 2 and p.locator('.sy-dialog').count() == 0, acts(db, 'message.copy'))
    ok('card: no JS error', not errs, errs[:3]); ctx.close()

def later(b):
    db = mk(); ctx, p, errs = page(b, db, 'patient-profile.html?id=P1')
    free(p, 'نص قبل الإغلاق'); goto(p, 'patient-profile.html?id=P2')
    ok('later: closed before answering ⇒ nothing logged; another patient\'s card does not ask', not rows(db) and not asked(p, 2500) and len(pend(p)) == 1)
    goto(p, 'patient-profile.html?id=P1')
    ok('later: the patient\'s own card asks', asked(p) and not rows(db)); answer(p, True)
    ok('later: «yes» logs it', len(rows(db)) == 1 and rows(db)[0]['body'] == 'نص قبل الإغلاق' and not pend(p))
    def put(at, **k): p.evaluate("([k,v])=>localStorage.setItem(k,v)", [KEY, json.dumps([dict({'id': 'aaaaaaaa-0000-4000-8000-000000000001', 'uid': UID, 'at': at, 'page': 'patients', 'type': 'msg', 'pid': 'P1', 'name': 'سامر خليل', 'kind': 'recall', 'label': 'استدعاء مراجعة', 'body': 'نص قديم', 'phone': '963933000001'}, **k)])])
    t = ago(hours=20); put(t); goto(p, 'patient-profile.html?id=P1'); answer(p, True)
    ok('later: a late answer keeps the time it was sent', len(rows(db)) == 2 and rows(db)[1].get('created_at') == t, rows(db)[1:])
    put(ago(days=8)); goto(p, 'patient-profile.html?id=P1'); ok('later: older than a week ⇒ forgotten, never logged', not asked(p, 2500) and len(rows(db)) == 2)
    put(ago(hours=1)); goto(p, 'patients.html'); ok('later: the page it was sent from asks too', asked(p)); answer(p, False)
    put(ago(hours=20)); goto(p, 'patients.html'); ok('later: … only for recent ones', not asked(p, 2500))
    put(ago(hours=1), uid='other'); p.evaluate("([a,b])=>{localStorage.setItem(b,localStorage.getItem(a));localStorage.removeItem(a)}", [KEY, 'sydent.wa_pending.other']); goto(p, 'patient-profile.html?id=P1')
    ok('later: another account on this device is not asked about', not asked(p, 2500))
    p.evaluate("()=>SyDentOffline.wipeCache()"); ok('later: signing out clears the waiting texts', p.evaluate("()=>Object.keys(localStorage).filter(k=>k.indexOf('sydent.wa_pending')===0).length") == 0)
    # قفلُ التطبيق
    put(ago(hours=1)); p.evaluate("()=>document.documentElement.classList.add('sy-applocked')"); p.evaluate("()=>{SyWaSent._resume()}"); p.wait_for_timeout(900)
    ok('later: no question over the app lock', p.locator('.sy-dialog').count() == 0); p.evaluate("()=>document.documentElement.classList.remove('sy-applocked')"); ok('later: … asked once unlocked', asked(p)); answer(p, False)
    ok('later: no JS error', not errs, errs[:3]); ctx.close()

def fail(b):
    db = mk(); ctx, p, errs = page(b, db, 'patient-profile.html?id=P1', 1366, 768, mode=None)   # حاسوبٌ بلا تطبيق
    free(p, 'نص'); p.wait_for_selector('.sy-dialog:has-text("تطبيق WhatsApp لم يُفتح")'); p.click('.sy-dialog [data-sy-act="cancel"]'); p.wait_for_timeout(2200)
    ok('no app: WhatsApp never opened ⇒ no question, nothing waiting, nothing logged', p.locator('.sy-dialog').count() == 0 and not pend(p) and not rows(db)); ctx.close()
    st = {'mode': 'down'}; db = mk()
    def hook(rt):
        if rt.request.method != 'POST': return rt.fallback()
        if st['mode'] == 'down': return rt.abort()
        if st['mode'] == 'lost':
            st['mode'] = 'dup'; db.t['patient_messages'].append(dict(json.loads(rt.request.post_data), created_at=ago(minutes=1))); return rt.abort()
        if st['mode'] == 'dup' and any(r.get('id') and r['id'] == json.loads(rt.request.post_data).get('id') for r in rows(db)): return rt.fulfill(status=409, content_type='application/json', body=json.dumps({'code': '23505', 'message': 'duplicate key'}))
        if st['mode'] == 'read': return rt.fulfill(status=403, content_type='application/json', body=json.dumps({'code': '42501', 'message': 'row-level security'}))
        return rt.fallback()
    ctx, p, errs = page(b, db, 'patient-profile.html?id=P1', hook=hook); free(p, 'نص بلا شبكة'); answer(p, True); p.wait_for_timeout(600)
    ok('offline: «yes» that could not be saved is kept and said', not rows(db) and len(pend(p)) == 1 and 'تعذّر تسجيل الرسالة' in p.inner_text('#syToast') and p.locator('.sy-dialog').count() == 0, p.inner_text('#syToast'))
    st['mode'] = 'ok'; goto(p, 'patient-profile.html?id=P1'); answer(p, True); ok('offline: asked again and saved', len(rows(db)) == 1 and not pend(p))
    st['mode'] = 'lost'; free(p, 'رد ضائع'); answer(p, True); p.wait_for_timeout(500); goto(p, 'patient-profile.html?id=P1'); answer(p, True)
    ok('lost reply: the second try does not duplicate the row', len(rows(db)) == 2 and not pend(p), (rows(db), st, pend(p)))
    st['mode'] = 'read'; free(p, 'قراءة فقط'); answer(p, True); ok('refused by the database ⇒ dropped, not asked forever', not pend(p) and len(rows(db)) == 2); ctx.close()

def other(b):
    db = mk(); ctx, p, errs = page(b, db, 'patients.html')
    p.evaluate("()=>{prmDoWaNoShow('P2');prmDoWaBday('P2')}"); p.wait_for_timeout(200)
    ok('patients: nothing logged when WhatsApp opens', len(p.evaluate('__wa')) == 2 and not rows(db) and len(pend(p)) == 2)
    answer(p, True); answer(p, False); p.wait_for_timeout(300)
    ok('patients: two messages ⇒ two questions, each on its own', len(rows(db)) == 1 and rows(db)[0]['patient_id'] == 'P2' and rows(db)[0]['kind'] == 'other' and 'لم تحضروا' in rows(db)[0]['body'] and p.locator('.sy-dialog').count() == 0, rows(db))
    p.evaluate("()=>{prmDoWaRecall('P1')}"); answer(p, True); p.evaluate("()=>{prmDoWaBday('P2')}"); answer(p, True)
    p.evaluate("()=>{prmComposeRecall('P3')}"); p.wait_for_selector('#prmAiSendBtn'); p.fill('#prmAiText', 'استدعاء معدّل'); p.click('#prmAiSendBtn'); answer(p, True)
    ok('patients: recall, birthday and the edited recall reach the patient\'s log', [(r['patient_id'], r['kind']) for r in rows(db)[1:]] == [('P1', 'recall'), ('P2', 'birthday'), ('P3', 'recall')] and rows(db)[-1]['body'] == 'استدعاء معدّل', rows(db)[1:])
    ok('patients: activity lines say what was sent', [x['description'].split(' — ')[1].split(':')[0] for x in acts(db, 'message.send')] == ['غياب عن موعد', 'استدعاء مراجعة', 'تهنئة', 'استدعاء مراجعة'], acts(db, 'message.send'))
    ok('patients: no JS error', not errs, errs[:3]); ctx.close()
    db = mk(); ctx, p, errs = page(b, db, 'appointments.html')
    p.evaluate("()=>{openWaReminderModal('A1')}"); p.wait_for_selector('#waReminderModal.open'); p.click('#waSendBtn'); p.wait_for_timeout(200)
    ok('calendar: the reminder is not marked when WhatsApp opens', not rows(db, 'reminder_logs') and p.locator('#waReminderModal.open').count() == 0)
    answer(p, False); ok('calendar: «no» ⇒ not marked', not rows(db, 'reminder_logs') and not p.evaluate("()=>!!reminderLogsByAppt['A1']"))
    p.evaluate("()=>{openWaReminderModal('A1')}"); p.click('#waSendBtn'); answer(p, True); p.wait_for_timeout(400)
    ok('calendar: «yes» ⇒ logged and marked on the appointment', len(rows(db, 'reminder_logs')) == 1 and p.evaluate("()=>!!reminderLogsByAppt['A1']"))
    p.evaluate("()=>{waitlistWa('A3')}"); answer(p, True)
    ok('waitlist: the earlier-slot message reaches the patient\'s log', len(rows(db)) == 1 and rows(db)[0]['patient_id'] == 'P3' and 'موعد أبكر' in rows(db)[0]['body'], rows(db))
    p.evaluate("()=>portalWaCard({title:'تم',sub:'',patientId:'P1',name:'سامر خليل',msg:'رد على طلبك'})"); p.click('.pt-moved-wa'); p.wait_for_timeout(200)
    ok('portal reply: opens WhatsApp once, logs nothing yet', p.evaluate('__wa').pop().startswith('https://web.whatsapp.com/send?phone=963933000001&text=') and len(rows(db)) == 1 and p.locator('#ptMovedCard').count() == 0); answer(p, True)
    ok('portal reply: logged after «yes»', len(rows(db)) == 2 and rows(db)[1]['kind'] == 'portal' and rows(db)[1]['body'] == 'رد على طلبك', rows(db)[1:])
    ok('calendar: no JS error', not errs, errs[:3]); ctx.close()

def three():
    M = lambda i, k, ch, bd: {'id': i, 'owner_id': UID, 'patient_id': 'P1', 'kind': k, 'channel': ch, 'body': bd, 'recipient_phone': '963933000001' if ch != 'portal' else None, 'sent_by': None, 'created_at': '2026-12-31T1%d:00:00Z' % (0 if k == 'portal' else 5)}
    return mk(patient_messages=[M('M1', 'free', 'whatsapp_link', 'مرحباً سامر خليل 👋\nلم تُرسل'), M('M2', 'portal', 'portal', 'طلب تغيير الموعد من البوابة')],
              reminder_logs=[{'id': 'R1', 'owner_id': UID, 'patient_id': 'P1', 'appointment_id': 'A1', 'message_text': 'تذكير بموعدك', 'recipient_phone': '963933000001', 'status': 'sent', 'channel': 'whatsapp_link', 'sent_at': '2026-12-30T10:00:00Z', 'created_at': '2026-12-30T10:00:00Z'}])
def erase(b):
    db = three(); ctx, p, errs = page(b, db, 'patient-profile.html?id=P1'); tab(p)
    ok('delete: three entries to start', p.locator('.msg-card').count() == 3)
    for i in range(3): p.locator('.msg-top').nth(i).click(); p.wait_for_timeout(80)
    C = lambda t: p.locator('.msg-card', has_text=t)
    ok('delete: a button on what the clinic sent, none on what the patient wrote', C('لم تُرسل').locator('.msg-del').count() == 1 and C('تذكير بموعد').locator('.msg-del').count() == 1 and C('من البوابة').locator('.msg-del').count() == 0 and 'بوابة المريض' in C('من البوابة').locator('.msg-ch').inner_text())
    C('لم تُرسل').locator('.msg-del').click(); p.wait_for_selector('.sy-dialog'); p.click('.sy-dialog [data-sy-act="cancel"]'); p.wait_for_timeout(200)
    ok('delete: cancel keeps it', len(rows(db)) == 2 and p.locator('.msg-card').count() == 3)
    C('لم تُرسل').locator('.msg-del').click(); p.click('.sy-dialog [data-sy-act="ok"]'); p.wait_for_timeout(600); w = wr(db, 'patient_messages', 'DELETE')
    ok('delete: only that row, only this clinic\'s', [r['id'] for r in rows(db)] == ['M2'] and len(w) == 1 and w[0][3].get('owner_id') == 'eq.' + UID and p.locator('.msg-card').count() == 2 and p.inner_text('#msgsBadge') == '2', w)
    a = acts(db, 'message.delete'); ok('delete: the activity log keeps what was deleted', len(a) == 1 and 'رسالة حرة' in a[0]['description'] and 'لم تُرسل' in json.dumps(a[0], ensure_ascii=False), a)
    C('تذكير بموعد').locator('.msg-del').click(); p.click('.sy-dialog [data-sy-act="ok"]'); p.wait_for_timeout(700)
    ok('delete: a reminder also unmarks its appointment', not rows(db, 'reminder_logs') and not p.evaluate("()=>!!lastReminderLogByAppt['A1']") and p.locator('.msg-card').count() == 1)
    ok('delete: no JS error', not errs, errs[:3]); ctx.close()
    db = three(); db.rpc['my_subscription_state'] = {'level': 'read', 'plan': 'pro', 'status': 'expired'}; ctx, p, errs = page(b, db, 'patient-profile.html?id=P1'); tab(p); p.locator('.msg-top').nth(0).click(); p.wait_for_timeout(200)
    ok('read-only subscription: no delete button', p.locator('.msg-full').count() == 1 and p.locator('.msg-del:visible').count() == 0); ctx.close()

def looks(b):
    for w, h, theme, lang in ((390, 844, 'light', 'ar'), (360, 740, 'dark', 'en'), (1366, 768, 'dark', 'ar'), (1366, 768, 'light', 'en')):
        tag = 'look %d %s %s' % (w, theme, lang); db = three(); ctx, p, errs = page(b, db, 'patient-profile.html?id=P1', w, h, theme, lang); tab(p)
        p.locator('.msg-top').first.click(); p.wait_for_timeout(300); p.locator('.msg-del').first.scroll_into_view_if_needed()
        g = p.evaluate("""()=>{var d=document.querySelector('.msg-del').getBoundingClientRect(),c=document.querySelector('.msg-card.open').getBoundingClientRect();
          return {in:d.left>=c.left&&d.right<=c.right&&d.bottom<=c.bottom&&d.width>30&&d.height>=30,over:document.documentElement.scrollWidth-innerWidth,d:[d.left,d.right,d.width,d.height],c:[c.left,c.right]}}""")
        ok(tag + ': the delete button sits inside its card', g['in'] and g['over'] <= 1, g)
        if SHOTS: p.screenshot(path=os.path.join(SHOTS, 'list-%d-%s-%s.png' % (w, theme, lang)))
        free(p, 'hi'); ok(tag + ': the question shows', asked(p)); p.wait_for_timeout(300); t = p.inner_text('.sy-dialog')
        q = p.evaluate("()=>[...document.querySelectorAll('.sy-dialog button')].every(e=>{var r=e.getBoundingClientRect();return r.width>0&&r.left>=0&&r.right<=innerWidth&&r.bottom<=innerHeight&&r.height>=36})")
        ok(tag + ': both answers reachable, no toast over them', q and p.locator('#syToast.show').count() == 0)
        if lang == 'en': ok(tag + ': reads in English', not any('\u0621' <= c <= '\u064a' for c in t.replace('سامر خليل', '')) and not any('\u0621' <= c <= '\u064a' for c in p.inner_text('#msgsChips') + p.locator('.msg-meta').first.inner_text()), (t, p.inner_text('#msgsChips')))
        if SHOTS: p.screenshot(path=os.path.join(SHOTS, 'ask-%d-%s-%s.png' % (w, theme, lang)))
        ok(tag + ': no JS error', not errs, errs[:3]); ctx.close()

MUTANTS = [
    ('wa-sent.js', "if (!yes) { drop(e.uid, e.id); continue; }", "", card),
    ('wa-sent.js', "      if (track(rec)) watch();", "      if (track(rec)) save(read(rec.uid).pop());", card),
    ('wa-sent.js', "if (document.visibilityState === 'hidden') return false;", "", card),
    ('wa-sent.js', "card ? e.pid === pid :", "card ? true :", later),
    ('wa-sent.js', "if (late) row.created_at = e.at;", "", later),
    ('wa-sent.js', " && age(e) < TTL_MS; });", "; });", later),
    ('wa-sent.js', "await unlocked();", "", later),
    ('wa-sent.js', "if (tip) tip.classList.remove('show');", "", looks),
    ('supabase-init.js', " || lk.indexOf('sydent.wa_pending.') === 0", "", later),
    ('wa-sent.js', "code !== '23505'", "true", fail),
    ('wa-sent.js', "var row = { id: e.id, owner_id: e.uid, patient_id", "var row = { owner_id: e.uid, patient_id", fail),
    ('wa-sent.js', "if (/^(42501|23503|23514)$/.test(code))", "if (false)", fail),
    ('wa-sent.js', "      toast('⚠️ تعذّر تسجيل الرسالة", "      drop(e.uid, e.id); toast('⚠️ تعذّر تسجيل الرسالة", fail),
    ('pp-wa.js', "if (e.pid !== patientId) return;", "return;", card),
    ('pp-portal.js', "ppCopyLog('portal');", "window.SyWaSent.open('https://wa.me/1', ppMsgRec('portal', text, null));", card),
    ('patients.html', "prmWa(p, prmRecallMsg(p), 'recall')", "prmWa(p, prmRecallMsg(p), 'free')", other),
    ('appt-wa.js', "  await loadReminderLogs();\n  render();\n});", "});", other),
    ('pp-wa.js', "(m.channel === 'portal' ? '' : '<button", "(false ? '' : '<button", erase),
    ('pp-wa.js', "var r = await q.eq('owner_id', currentUser.id)", "var r = await q", erase),
]
with sync_playwright() as pw:
    b = pw.chromium.launch()
    if not SELF:
        for f in (card, later, fail, other, erase, looks):
            try: f(b)
            except Exception as e: FAILS.append('%s: %s' % (f.__name__, str(e)[:500]))
        for f in FAILS: print('FAIL ' + f)
        print(('✅' if not FAILS else '❌') + ' wa-sent: %d/%d على الصفحات الحقيقية' % (N[0] - len(FAILS), N[0]))
        b.close(); sys.exit(1 if FAILS else 0)
    bit = 0
    for f, a, r, sc in MUTANTS:
        MUT.clear(); MUT[f] = (a, r); FAILS.clear()
        if a not in open(os.path.join(ROOT, f), encoding='utf-8').read(): print('❌ طفرةٌ بلا مرساة: ' + f + ' :: ' + a[:60]); continue
        try: sc(b)
        except Bite: pass
        except Exception as e: FAILS.append('x')
        if FAILS: bit += 1
        else: print('❌ طفرةٌ لم تعضّ: ' + f + ' :: ' + a[:60])
    b.close()
    print(('✅' if bit == len(MUTANTS) else '❌') + ' wa-sent --self-test: %d/%d طفرات تعضّ' % (bit, len(MUTANTS)))
    sys.exit(0 if bit == len(MUTANTS) else 1)
