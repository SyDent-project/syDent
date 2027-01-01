#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""lab-ready.js (M299 · 27/12/2026) — إبلاغُ المريض أن عمله من المخبر جاهز، بمتصفحٍ حقيقي فوق القاعدة الوهمية (e2e/backend.py).
  labs  — «تم الاستلام» ⇒ سؤال ⇒ الرسالة (اسمُ العيادة · العمل · رابطُ البوابة) ⇒ واتساب ⇒ ختمُ الطلب والمراسلاتُ والسطر ·
          دفعةٌ نصفُها عند المخبر ⇒ لا سؤال · ثلاثةُ تيجان ⇒ رسالةٌ واحدة تختمها كلَّها · «لاحقاً» ⇒ صفرُ كتابة · إلغاءُ النافذة ⇒ بلا ختم
  rules — له موعدٌ قادم ⇒ الموعدُ بدل الرابط وبلا إنشاء بوابة · رابطٌ نشط يُعاد كما هو · منتهٍ يُجدَّد على توكنه · قالبُ العيادة ·
          قسمُ المواعيد مطفأ ⇒ بلا رابط وبتنبيه · رقمٌ غير صالح ⇒ لا واتساب · مرحلةُ تجربة ⇒ «للتجربة»
  card  — تبويبُ المخابر ببطاقة المريض: المسارُ نفسه، والرسالةُ تظهر بتبويب المراسلات
  looks — حاسوب/هاتف · فاتح/داكن · عربي/إنجليزي: السطرُ والنافذةُ بلا فيض وأزرارُ الصف داخل الشاشة
--self-test: كلُّ طفرةٍ (ملفٌّ يُخدَّم معدَّلاً) يجب أن تُسقط سيناريو."""
import os, sys, json, datetime
from urllib.parse import unquote
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'e2e'))
try:
    from playwright.sync_api import sync_playwright
except ImportError:
    print('⏭️  playwright غير مثبت — تخطّي مثبت جاهزية المخبر'); sys.exit(0)
from backend import *
SELF = '--self-test' in sys.argv
PORT = 8911 + (1 if SELF else 0)
serve(PORT)
BASE = 'http://127.0.0.1:%d/' % PORT
FAILS, N, MUT = [], [0], {}
SHOTS = os.environ.get('LRY_SHOTS')
class Bite(Exception): pass
def ok(tag, c, info=''):
    N[0] += 1
    if not c:
        FAILS.append(tag + (' — ' + str(info)[:400] if info != '' else ''))
        if SELF: raise Bite(tag)
def day(n): return (datetime.date.today() + datetime.timedelta(days=n)).isoformat()
def LO(i, st, **o):
    r = {'id': i, 'doctor_id': UID, 'patient_id': 'P1', 'session_id': None, 'tooth_num': 16, 'treatment_key': 'crown_zirconia', 'lab_id': 'L1', 'lab_name': 'مخبر الشام',
         'work_type': 'تاج زركون', 'cost': 100000, 'currency': 'SYP', 'status': st, 'date_sent': day(-5) + 'T08:00:00+00:00', 'date_due': None, 'appointment_id': None,
         'date_received': day(-1) + 'T08:00:00+00:00' if st in ('received', 'checked') else None, 'ready_notified_at': None, 'created_at': day(-5) + 'T08:00:00+00:00', 'stages': None, 'stage_idx': None}
    r.update(o); return r
def mk(orders, cs=None, **t):
    db = base_db()
    db.t['labs'] = [{'id': 'L1', 'doctor_id': UID, 'name': 'مخبر الشام', 'is_active': True}]
    db.t['lab_orders'] = orders
    c = {'owner_id': UID, 'clinic_name': 'عيادة الدكتور براء', 'clinic_phone': '0911', 'booking_enabled': True}; c.update(cs or {})
    db.t['clinic_settings'] = [c]
    db.t.update(t); return db
# window.open يُسجَّل ولا يفتح (الهاتف)؛ الحاسوبُ بوضع WhatsApp Web كي لا يُطلَب التطبيق
INIT = "window.__wa=[];window.open=function(u){window.__wa.push(String(u));return {focus:function(){},close:function(){},location:{}};};"
READY = {'labs.html': "()=>Array.isArray(allLabs)&&allLabs.length>0&&Array.isArray(allOrders)&&allOrders.length>0&&!!document.querySelector('#ordersTbody tr, .order-card')",
         'patient-profile.html?id=P1': "()=>typeof renderLabOrders==='function'&&Array.isArray(labOrders)&&labOrders.length>0&&!!document.querySelector('#labOrdersContent .lab-row')"}
def page(b, db, url, w=390, h=844, theme='light', lang='ar'):
    ctx = context(b, db, w, h, theme, lang, {'sydent_wa_mode': 'web'})
    def mut(rt):
        name = rt.request.url.split('?')[0].split('/')[-1]
        if name in MUT:
            s = open(os.path.join(ROOT, name), encoding='utf-8').read(); a, r = MUT[name]
            if a not in s: raise RuntimeError('طفرةٌ بلا مرساة: ' + name)
            return rt.fulfill(status=200, content_type=('text/html' if name.endswith('.html') else 'application/javascript') + '; charset=utf-8', body=s.replace(a, r, 1))
        return rt.fallback()
    ctx.route('http://127.0.0.1:%d/**' % PORT, mut); ctx.add_init_script(INIT)
    p = ctx.new_page(); p.set_default_timeout(12000); errs = []
    p.on('pageerror', lambda e: errs.append(str(e)[:300]))
    p.goto(BASE + url); p.wait_for_function(READY[url].replace('#ordersTbody tr', 'tbody tr'), timeout=20000); p.wait_for_timeout(700)
    if url.startswith('patient'):
        p.evaluate("()=>{var t=[...document.querySelectorAll('[onclick*=\"labs\"]')].find(e=>/switchTab|showTab|setTab/.test(e.getAttribute('onclick')));if(t)t.click();}"); p.wait_for_timeout(400)
    return ctx, p, errs
def wr(db, t, m): return [w for w in db.writes if w[0] == t and w[1] == m]
def stamps(db): return [w for w in wr(db, 'lab_orders', 'PATCH') if 'ready_notified_at' in (w[2] or {})]
def msg(p): p.wait_for_selector('.lry-dialog #lryMsg'); return p.input_value('#lryMsg')
def send(p): p.click('.lry-dialog [data-lry-act="send"]'); p.wait_for_timeout(700)
def yes(p, v=True): p.wait_for_selector('.sy-dialog:has-text("هل أرسلت الرسالة؟")'); p.click('.sy-dialog [data-sy-act="%s"]' % ('ok' if v else 'cancel')); p.wait_for_timeout(700)   # wa-sent.js
def sent_text(p): u = p.evaluate("()=>window.__wa"); return unquote(u[-1]) if u else ''
def start(p, i): p.evaluate("(i)=>{SyLabReady.open(i)}", i)

def flow(b, url, arr):
    pre = 'card: ' if arr == 'labOrders' else 'labs: '
    db = mk([LO('A', 'sent')]); ctx, p, errs = page(b, db, url)
    ok(pre + 'work still at the lab ⇒ no line', p.locator('.lry-line').count() == 0)
    p.evaluate("()=>{advanceLabOrder('A')}"); p.wait_for_selector('.sy-dialog')
    ok(pre + 'receiving the work asks once', 'إبلاغ المريض' in p.inner_text('.sy-dialog') and p.evaluate("(a)=>window[a]?window[a][0].status:eval(a)[0].status", arr) == 'received')
    p.click('.sy-dialog [data-sy-act="ok"]'); t = msg(p)
    tok = (db.t.get('patient_portals') or [{}])[0].get('token', '—')
    L = t.split('\n')
    ok(pre + 'message: greeting, then the clinic, then the work ready for fitting, then the portal link', L[0] == 'مرحباً سامر،' and L[1] == 'معكم عيادة الدكتور براء 🦷' and L[2] == 'وصلنا عملك من المخبر وصار جاهزاً للتركيب: تاج زركون ✅'
       and L[3].startswith('📅 احجز موعدك من هنا: http') and L[3].endswith('/portal.html?t=' + tok) and len(L) == 4 and '🌟' not in t, t)
    ok(pre + 'nothing is stamped before WhatsApp opens', not stamps(db) and not wr(db, 'patient_messages', 'POST'))
    send(p); ok(pre + 'opening WhatsApp stamps and logs nothing', not stamps(db) and not wr(db, 'patient_messages', 'POST'))
    yes(p); s, m = stamps(db), wr(db, 'patient_messages', 'POST')
    ok(pre + 'WhatsApp opens on the patient number with the reviewed text', '963933000001' in sent_text(p) and 'وصار جاهزاً للتركيب: تاج زركون' in sent_text(p) and p.locator('.lry-dialog').count() == 0, sent_text(p))
    ok(pre + 'the order is stamped (only while ready) and the message is logged', len(s) == 1 and s[0][3].get('doctor_id') == 'eq.' + UID and 'received' in s[0][3].get('status', '') and set(s[0][2]) == {'ready_notified_at'} and len(m) == 1 and m[0][2]['kind'] == 'lab_ready' and m[0][2]['patient_id'] == 'P1', (s, m))
    vis = p.locator('.lry-line:visible')
    ok(pre + 'the row says the patient was notified', vis.count() == 1 and 'أُبلغ المريض' in vis.first.inner_text() and 'إعادة الإرسال' in vis.first.inner_text(), vis.all_inner_texts())
    ok(pre + 'audit: the message', any((w[2] or {}).get('action_type') == 'message.send' or 'message.send' in json.dumps(w[2] or {}) for w in wr(db, 'audit_log', 'POST')), [w[2] for w in wr(db, 'audit_log', 'POST')][-2:])
    if arr == 'labOrders': ok('card: the message joins the correspondence list', p.evaluate("()=>PATIENT_MESSAGES===null||PATIENT_MESSAGES.some(m=>m.kind==='lab_ready')") and p.evaluate("()=>ppMsgKindOk('lab_ready')"))
    ok(pre + 'no JS error', not errs, errs[:3]); ctx.close()

def labs(b):
    flow(b, 'labs.html', 'allOrders')
    # دفعة: تاجان، أحدهما ما زال عند المخبر ⇒ لا سؤال · الأخير ⇒ سؤالٌ واحد ورسالةٌ واحدة
    db = mk([LO('A', 'sent'), LO('B', 'sent', tooth_num=17), LO('C', 'received', tooth_num=26, work_type='جسر', treatment_key='bridge', created_at=day(-9) + 'T08:00:00+00:00'), LO('X', 'received', patient_id='P2')])
    ctx, p, errs = page(b, db, 'labs.html')
    p.evaluate("()=>{advanceLabOrder('A')}"); p.wait_for_timeout(900)
    ok('batch: a crown still at the lab ⇒ no question', p.locator('.sy-dialog').count() == 0)
    p.evaluate("()=>{advanceLabOrder('B')}"); p.wait_for_selector('.sy-dialog'); p.click('.sy-dialog [data-sy-act="ok"]'); t = msg(p)
    ok('batch: one message names all the ready work of this patient', 'جاهزاً للتركيب: تاج زركون ×2، جسر ✅' in t, t)
    send(p); yes(p); s = stamps(db)
    ok('batch: every order named is stamped, no other patient', len(s) == 1 and all(o['ready_notified_at'] for o in db.t['lab_orders'] if o['id'] in 'ABC') and not db.t['lab_orders'][3]['ready_notified_at'], s); ctx.close()
    # «لاحقاً» و«إلغاء»
    db = mk([LO('A', 'sent')]); ctx, p, errs = page(b, db, 'labs.html')
    p.evaluate("()=>{advanceLabOrder('A')}"); p.wait_for_selector('.sy-dialog'); p.click('.sy-dialog [data-sy-act="cancel"]'); p.wait_for_timeout(300)
    ok('later: no portal link is created and the row keeps its button', not db.t.get('patient_portals') and p.locator('.lry-btn:visible').count() == 1 and p.locator('.lry-dialog').count() == 0)
    p.locator('.lry-btn:visible').first.click(); msg(p); p.click('.lry-dialog .btn-cancel-m'); p.wait_for_timeout(200)
    ok('cancel: closed without WhatsApp and without a stamp', p.locator('.lry-dialog').count() == 0 and p.evaluate("()=>window.__wa.length") == 0 and not stamps(db)); ctx.close()

def rules(b):
    AP = {'id': 'AP1', 'doctor_id': UID, 'patient_id': 'P1', 'patient_name': 'سامر خليل', 'date': day(3), 'time': '14:30:00', 'type': 'تركيب', 'status': 'confirmed', 'is_planned': False}
    d3 = datetime.date.today() + datetime.timedelta(days=3); wd = ['الاثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة', 'السبت', 'الأحد'][d3.weekday()]
    for url in ('labs.html', 'patient-profile.html?id=P1'):
        db = mk([LO('A', 'received')], appointments=[dict(AP)]); ctx, p, errs = page(b, db, url); start(p, 'A'); t = msg(p)
        ok(url + ' upcoming appointment ⇒ its day, date and time instead of the link', ('موعدك يوم %s %d/%d/%d الساعة' % (wd, d3.day, d3.month, d3.year)) in t and '02:30 PM' in t and 'portal.html' not in t and not db.t.get('patient_portals'), t); ctx.close()
    P = lambda **o: dict({'id': 'PP', 'owner_id': UID, 'patient_id': 'P1', 'token': 'a' * 64, 'expires_at': '2099-01-01T00:00:00+00:00', 'revoked_at': None, 'created_at': day(-2) + 'T00:00:00Z'}, **o)
    for nm, row, writes in (('active', P(), 0), ('permanent', P(expires_at='infinity'), 0), ('expired', P(expires_at=day(-1) + 'T00:00:00+00:00'), 1)):
        db = mk([LO('A', 'checked')], patient_portals=[row]); ctx, p, errs = page(b, db, 'labs.html'); start(p, 'A'); t = msg(p)
        ok('portal link %s: same token, %d write' % (nm, writes), ('t=' + 'a' * 64) in t and len(wr(db, 'patient_portals', 'PATCH')) == writes and not wr(db, 'patient_portals', 'POST'), db.writes); ctx.close()
    db = mk([LO('A', 'received')], patient_portals=[P(revoked_at=day(-1) + 'T00:00:00Z')]); ctx, p, errs = page(b, db, 'labs.html'); start(p, 'A'); t = msg(p)
    ok('a stopped portal link is never revived — a new one is made', 'a' * 64 not in t and len(wr(db, 'patient_portals', 'POST')) == 1, t); ctx.close()
    db = mk([LO('A', 'received')], {'whatsapp_lab_ready_template': 'أهلاً {patient_name} — {lab_work} {lab_step}\n{portal_link}\nموعدك {date}'}); ctx, p, errs = page(b, db, 'labs.html'); start(p, 'A'); t = msg(p)
    ok('the clinic own template is used', t.startswith('أهلاً سامر خليل — تاج زركون للتركيب\nhttp') and 'موعدك' not in t, t); ctx.close()
    db = mk([LO('A', 'received')], {'portal_show_appts': False}); ctx, p, errs = page(b, db, 'labs.html'); start(p, 'A'); t = msg(p)
    ok('portal appointments off ⇒ no dead booking link, and the doctor is told', 'portal' not in t and '{' not in t and 'قسم المواعيد مطفأ' in p.inner_text('#lryNote') and not db.t.get('patient_portals'), t); ctx.close()
    db = mk([LO('A', 'received', work_type='أخرى', stages=[{'k': 'trial', 'n': 'تجربة'}, {'k': 'fit', 'n': 'تسليم'}], stage_idx=0)]); ctx, p, errs = page(b, db, 'labs.html'); start(p, 'A'); t = msg(p)
    ok('a try-in stage says «for try-in», and «other» is not named to the patient', 'وصار جاهزاً للتجربة ✅' in t, t); ctx.close()
    db = mk([LO('A', 'received')]); db.t['patients'][0]['phone'] = '05551234567'; ctx, p, errs = page(b, db, 'labs.html'); start(p, 'A'); msg(p); send(p)
    ok('an unusable number ⇒ no WhatsApp, no stamp, the text stays', p.evaluate("()=>window.__wa.length") == 0 and not stamps(db) and p.locator('.lry-dialog').count() == 1); ctx.close()

def review(b):
    """مراجعة 27/12/2026: موعدُ اليوم الفائت · بلا وقت · سباقُ الرابط · ما يمنع الحجز · نافذةُ التعديل · النسخ · البطاقةُ التجريبية"""
    A = lambda i, d, t, **o: dict({'id': i, 'doctor_id': UID, 'patient_id': 'P1', 'patient_name': 'سامر خليل', 'date': day(d), 'time': t, 'type': 'فحص', 'status': 'confirmed', 'is_planned': False}, **o)
    for url in ('labs.html', 'patient-profile.html?id=P1'):
        db = mk([LO('A', 'received')], appointments=[A('T', 0, '00:01:00')]); ctx, p, errs = page(b, db, url); start(p, 'A'); t = msg(p)
        ok(url + " today's appointment whose time passed is not «we await you» — the link, and the doctor is told", 'بانتظارك' not in t and 'portal.html?t=' in t and 'لم يُنهَ بعد' in p.inner_text('#lryNote'), t); ctx.close()
        db = mk([LO('A', 'received')], appointments=[A('T', 0, '23:59:00', arrived_at=day(0) + 'T05:00:00+00:00'), A('N', 4, '09:00:00')]); ctx, p, errs = page(b, db, url); start(p, 'A'); t = msg(p)
        ok(url + ' the patient already came today ⇒ the next appointment is the one named', '09:00 AM' in t and 'portal.html' not in t, t); ctx.close()
        db = mk([LO('A', 'received', appointment_id='L')], appointments=[A('F', 2, '09:00:00'), A('L', 6, '16:15:00')]); ctx, p, errs = page(b, db, url); start(p, 'A'); t = msg(p)
        ok(url + ' the appointment linked to the order comes first', '04:15 PM' in t and '09:00 AM' not in t, t); ctx.close()
        db = mk([LO('A', 'received')], appointments=[A('Z', 2, None)]); ctx, p, errs = page(b, db, url); start(p, 'A'); t = msg(p)
        ok(url + ' an appointment without a time ⇒ no empty «at»', 'موعدك يوم' in t and 'الساعة' not in t and '— بانتظارك' in t, t); ctx.close()
        # الاستلام من نافذة التعديل: السؤالُ نفسه · التصحيحُ رجوعاً لا يسأل
        for st, to, asks in (('sent', 'received', 1), ('checked', 'received', 0)):
            db = mk([LO('A', st)]); db.rpc['lab_order_set_status'] = lambda a, d=db: (d.t['lab_orders'][0].update({'status': a['p_status'], 'date_received': day(0) + 'T08:00:00+00:00'}), d.t['lab_orders'][0])[1]
            ctx, p, errs = page(b, db, url); p.evaluate("()=>{editLabOrder('A')}"); p.wait_for_selector('#lsxSel'); p.wait_for_timeout(300); p.select_option('#lsxSel', to); p.evaluate("()=>{saveLabOrder()}"); p.wait_for_timeout(1300)
            ok('%s edit window %s → %s: %d question' % (url, st, to, asks), p.locator('.sy-dialog:has-text("إبلاغ المريض")').count() == asks and db.t['lab_orders'][0]['status'] == to, p.locator('.sy-dialog').all_inner_texts()); ctx.close()
    P = {'id': 'PP', 'owner_id': UID, 'patient_id': 'P1', 'token': 'c' * 64, 'expires_at': day(1) + 'T20:00:00+00:00', 'revoked_at': None, 'created_at': day(-2) + 'T00:00:00Z'}
    db = mk([LO('A', 'received')], patient_portals=[dict(P)]); ctx, p, errs = page(b, db, 'labs.html'); start(p, 'A'); t = msg(p)
    ok('a link about to expire: kept as the doctor set it, and he is told', 'c' * 64 in t and 'أقل من 3 أيام' in p.inner_text('#lryNote') and not wr(db, 'patient_portals', 'PATCH'), t); ctx.close()
    db = mk([LO('A', 'received')], {'booking_enabled': False, 'clinic_phone': ''}); ctx, p, errs = page(b, db, 'labs.html'); start(p, 'A'); t = msg(p)
    ok('booking off and no clinic number ⇒ no link that leads nowhere', 'portal.html' not in t and 'لا طريقة للحجز' in p.inner_text('#lryNote') and not db.t.get('patient_portals'), t); ctx.close()
    db = mk([LO('A', 'received')], {'booking_enabled': False}); ctx, p, errs = page(b, db, 'labs.html'); start(p, 'A'); t = msg(p)
    ok('booking off with a clinic number ⇒ the link stays, and the window says how the patient asks', 'portal.html?t=' in t and 'عبر واتساب' in p.inner_text('.lry-dialog'), t); ctx.close()
    # جهازان معاً: الإنشاءُ يُرفض (23505) ⇒ يُقرأ الرابطُ الذي سبق
    db = mk([LO('A', 'received')]); ctx, p, errs = page(b, db, 'labs.html')
    def race(rt):
        if rt.request.method == 'POST':
            db.t['patient_portals'] = [dict(P, token='d' * 64, expires_at='2099-01-01T00:00:00+00:00')]
            return rt.fulfill(status=409, content_type='application/json', body='{"code":"23505","message":"duplicate key value violates unique constraint \\"uq_patient_portals_live\\""}')
        return rt.fallback()
    ctx.route('**/rest/v1/patient_portals**', race); start(p, 'A'); t = msg(p)
    ok('two devices at once ⇒ the link the other one made', 'd' * 64 in t and p.locator('#lryNote:visible').count() == 0, t); ctx.close()
    db = mk([LO('A', 'received')]); db.t['patients'][0]['phone'] = None; ctx, p, errs = page(b, db, 'labs.html')
    p.evaluate("()=>{window.__cp='';Object.defineProperty(navigator,'clipboard',{configurable:true,value:{writeText:t=>{window.__cp=t;return Promise.resolve()}}})}"); start(p, 'A'); t = msg(p); p.click('.lry-dialog [data-lry-act="copy"]'); p.wait_for_timeout(200)
    ok('no number: said at once · copying works and stamps nothing', 'رقم المريض غير موجود' in p.inner_text('#lryNote') and p.evaluate("()=>window.__cp") == t and not stamps(db) and p.inner_text('#lryCount').startswith(str(p.evaluate("()=>document.getElementById('lryMsg').value.length"))), p.inner_text('.lry-dialog')); ctx.close()
    # البطاقةُ التجريبية: لا كتابةَ على القاعدة
    db = mk([]); ctx = context(b, db, 390, 844, 'light', 'ar', {'sydent_wa_mode': 'web'}); ctx.add_init_script(INIT); p = ctx.new_page(); errs = []; p.on('pageerror', lambda e: errs.append(str(e)[:300]))
    p.goto(BASE + 'patient-profile.html?id=demo'); p.wait_for_function("()=>typeof renderLabOrders==='function'&&Array.isArray(sessions)&&sessions.length>0", timeout=20000); p.wait_for_timeout(700)
    p.evaluate("(o)=>{labOrders=[o];renderLabOrders();SyLabReady.open('A')}", LO('A', 'received', patient_id='demo')); p.wait_for_timeout(1500)
    ok('demo card: nothing reaches the database, no JS error', not wr(db, 'patient_portals', 'POST') and not wr(db, 'patient_messages', 'POST') and not stamps(db) and not errs, (db.writes, errs)); ctx.close()

def looks(b):
    long_ = LO('A', 'received', work_type='تاج خزف على معدن مع كتف خزفي'); done = LO('B', 'checked', tooth_num=36, ready_notified_at=day(0) + 'T09:00:00+00:00', created_at=day(-8) + 'T08:00:00+00:00')
    for w, h, theme, lang in ((1366, 768, 'light', 'ar'), (1366, 768, 'dark', 'en'), (390, 844, 'light', 'ar'), (390, 844, 'dark', 'en'), (360, 740, 'dark', 'ar')):
        for url in ('labs.html', 'patient-profile.html?id=P1'):
            nm = '%s %dx%d %s %s' % (url.split('.')[0], w, h, theme, lang)
            db = mk([dict(long_), dict(done)]); ctx, p, errs = page(b, db, url, w, h, theme, lang)
            g = p.evaluate("""()=>{var v=e=>{var r=e.getBoundingClientRect();return r.width>0&&r.height>0};
              var L=[...document.querySelectorAll('.lry-line')].filter(v), B=[...document.querySelectorAll('.sy-act,.lry-btn')].filter(v);
              return {n:L.length, txt:L.map(e=>e.innerText).join(' | '), over:document.documentElement.scrollWidth-innerWidth,
                del:B.filter(e=>/delLabOrder/.test(e.getAttribute('onclick')||'')).length,
                out:B.filter(e=>{var r=e.getBoundingClientRect(),h=e.closest('.order-card,.card,.table-scroll,.no-scrollbar'),q=h?h.getBoundingClientRect():{left:0,right:innerWidth};return r.left<Math.max(0,q.left)-1||r.right>Math.min(innerWidth,q.right)+1}).map(e=>e.innerText)}}""")
            ok(nm + ': two lines, delete buttons there, every button inside its card', g['n'] == 2 and g['del'] == 2 and not g['out'] and g['over'] <= 1, g)
            if lang == 'en': ok(nm + ': the line reads in English', 'Tell the patient' in g['txt'] and 'Patient notified' in g['txt'] and 'Resend' in g['txt'], g['txt'])
            if SHOTS:
                p.evaluate("()=>{var e=[...document.querySelectorAll('.lry-line')].find(x=>x.getBoundingClientRect().height>0);e.scrollIntoView({block:'center'})}"); p.wait_for_timeout(250); p.screenshot(path=os.path.join(SHOTS, nm.replace(' ', '-') + '-row.png'))
            start(p, 'A'); msg(p); p.wait_for_timeout(250)
            m = p.evaluate("""()=>{var o=document.querySelector('.lry-dialog'),x=o.querySelector('.modal-box').getBoundingClientRect(),t=o.querySelector('#lryMsg');
              return {inside:x.left>=-1&&x.right<=innerWidth+1&&x.bottom<=innerHeight+1&&x.top>=-1, btn:[...o.querySelectorAll('button')].every(b=>{var r=b.getBoundingClientRect();return r.left>=x.left-1&&r.right<=x.right+1}), txt:o.innerText, th:t.clientHeight, same:(()=>{var k=e=>{var c=getComputedStyle(e);return [c.backgroundColor,c.color,c.borderRadius,c.borderTopColor].join()};return k(o.querySelector('[data-lry-act=copy]'))===k(o.querySelector('.modal-foot [data-lry-act=close]'))})(), n:[...o.querySelectorAll('button')].filter(b=>b.getBoundingClientRect().height>0).length}}""")
            ok(nm + ': the message window fits the screen', m['inside'] and m['btn'] and m['th'] >= 100 and m['n'] == 4 and m['same'], m)
            if lang == 'en': ok(nm + ': the window reads in English', 'their work is ready' in m['txt'] and 'Open WhatsApp' in m['txt'] and 'book-appointment button' in m['txt'] and 'راجع' not in m['txt'], m['txt'])
            if SHOTS: p.screenshot(path=os.path.join(SHOTS, nm.replace(' ', '-') + '-dialog.png'))
            ok(nm + ': no JS error', not errs, errs[:3]); ctx.close()

MUTANTS = [
    ('lab-ready.js', "&& !o.ready_notified_at && stepText(o) === st", "&& false"),
    ('lab-ready.js', "o.patient_id === lo.patient_id && isReady(o)", "isReady(o)"),
    ('lab-ready.js', "      if (!hasAppt && /", "      if (false && /"),
    ('lab-ready.js', "    if (row && live(row)) return row;\n", ""),
    ('lab-ready.js', ".is('revoked_at', null).order(", ".order("),
    ('lab-ready.js', "else if (cs.portal_show_appts === false)", "else if (false)"),
    ('lab-ready.js', ", orders: d.ids }", " }"),
    ('lab-ready.js', "if (o) o.ready_notified_at = r.ready_notified_at; });\n    cfg.render();", "});"),
    ('wa-sent.js', ".in('status', ['received', 'checked'])", ""),
    ('lab-ready.js', "if (batch.some(", "if (false && batch.some("),
    ('lab-ready.js', "'للتجربة' : 'للزيارة القادمة'", "'للتركيب' : 'للزيارة القادمة'"),
    ('lab-ready.js', "String(cs.whatsapp_lab_ready_template || '').trim() || LRY_DEFAULT_TPL", "LRY_DEFAULT_TPL"),
    ('labs.html', "appts: labReadyAppts", "appts: function () { return []; }"),
    ('lab-ready.js', "      if (a.arrived_at || a.seated_at || (a.time && String(a.time).slice(0, 5) <= hm)) { stale = true; return false; }\n", ""),
    ('lab-ready.js', "if (w.error && !row && String(w.error.code) === '23505')", "if (false)"),
    ('lab-ready.js', "    if (a && !a.time) t = ", "    if (false) t = "),
    ('lab-ready.js', "else if (!cs.booking_enabled && !String(", "else if (false && !String("),
    ('labs.html', "if (_stRow && res.data.status === 'sent' && window.SyLabReady)", "if (_stRow && window.SyLabReady)"),
    ('pp-clinical.js', "if (_stRow && res.data.status === 'sent' && window.SyLabReady)", "if (false)"),
    ('labs.html', "  if (nx.next === 'received' && window.SyLabReady) SyLabReady.ask(id);", "  "),
    ('pp-clinical.js', "appts: labReadyAppts", "appts: function () { return []; }"),
    ('pp-clinical.js', "      +   (window.SyLabReady ? SyLabReady.line(lo) : '')", "      +   ''"),
]
with sync_playwright() as pw:
    b = pw.chromium.launch()
    if not SELF:
        labs(b); rules(b); flow(b, 'patient-profile.html?id=P1', 'labOrders'); review(b); looks(b)
        for f in FAILS: print('FAIL ' + f)
        print(('✅' if not FAILS else '❌') + ' lab-ready: %d/%d على الصفحات الحقيقية' % (N[0] - len(FAILS), N[0]))
        b.close(); sys.exit(1 if FAILS else 0)
    bit = 0
    for f, a, r in MUTANTS:
        MUT.clear(); MUT[f] = (a, r); FAILS.clear()
        try: labs(b); rules(b); flow(b, 'patient-profile.html?id=P1', 'labOrders'); review(b)
        except Bite: pass
        except Exception as e:
            FAILS.append('x') if 'مرساة' not in str(e) else print('⚠️ ' + str(e)[:200])
        if FAILS: bit += 1
        else: print('❌ طفرةٌ لم تعضّ: ' + f + ' :: ' + a[:60])
    b.close()
    print(('✅' if bit == len(MUTANTS) else '❌') + ' lab-ready --self-test: %d/%d طفرات تعضّ' % (bit, len(MUTANTS)))
    sys.exit(0 if bit == len(MUTANTS) else 1)
