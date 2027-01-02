#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""«سجل النشاطات» يسجّل أصغر التفاصيل (طلب المالك 26/12/2026) — الصفحاتُ الحقيقية بمتصفحٍ حقيقي فوق القاعدة الوهمية (e2e/backend.py).
كلُّ فعلٍ يُنفَّذ كما ينفّذه المستخدم ثم يُقرأ صفُّ audit_log الذي كتبه: النوع · المريض · الوصفُ بما تغيّر · الموظف.
  appts — الأوقات (وصل · تعديلها) · تعديلُ الموعد بما تغيّر · الحذفُ من النافذة · الربطُ والفصل · الخروجُ بلا إكمال (فصل + تسليم المخبر) ·
          بقيةُ السلسلة · الوقتُ المحجوز · رفضُ الحجز وتأكيدُه · طلبُ البوابة · التذكير
  card  — تعديلُ المريض · طلبُ المخبر (إضافة · تعديل · حالة · حذف) · مخبرٌ جديد · موعدٌ (إضافة · جدولة · حذف) · الحضور · الرسالة · الاستمارة
  labs  — حالةُ الطلب · تعديلُه بما تغيّر · المخبر (إضافة · تعديل · حذف)      pats — تعديلُ المريض · الاستدعاء · ربطُ العائلة
  trt   — العلاجات: إضافة · تعديلٌ بالسعر والتصنيف · أثرٌ · تعطيل · مفضلة · ترتيب · مواد · حذف · استعادة
  inv   — المخزون: صنف (إضافة · تعديل · حذف) · حركات · صرفٌ يدوي · مرتجع · إنهاء دفعة · مورد · طلبية (إنشاء · استلام · إغلاق) · جرد · صرفُ جلسةٍ من البطاقة
  chart — المخطط: تشخيص · موجود · مراقبة (تجديد وإنهاء) · إزالة · فحصٌ أولي وتراجع · نوع الأسنان · قوالب البطاقة · خيار الخطة
  sets  — الإعدادات كلُّها · الحساب · قوالب المواعيد · المحاسبة · الأطباء · الموظفون · قوالب المخبر
  net   — الشبكة: انقطاعٌ بعد الحفظ · جوابٌ ضاع · بلا اتصال — السطرُ لا يضيع ولا يتكرر ويحمل وقتَه
  dash  — «وصل» من لوحة التحكم      auth — الدخولُ مرةً واحدة · الخروجُ قبل إنهاء الجلسة
  log   — صفحةُ السجل: كلُّ نوعٍ باسمه · الفلترُ يطلب بادئاته · الإنجليزية · الهاتف
كلُّ فعلٍ يفشل حفظُه لا يُسجَّل (silent). --self-test: كلُّ طفرةٍ (ملفٌّ يُخدَّم معدَّلاً) يجب أن تُسقطه."""
import os, sys, re, json, time
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'e2e'))
try:
    from playwright.sync_api import sync_playwright
except ImportError:
    print('⏭️  playwright غير مثبت — تخطّي مثبت سجل النشاطات'); sys.exit(0)
from backend import *
SELF = '--self-test' in sys.argv; SHOT = os.environ.get('SHOT')
PORT = 8946 + (1 if SELF else 0); serve(PORT); BASE = 'http://127.0.0.1:%d/' % PORT
F, N, MUT = [], [0], [None]
class Bite(Exception): pass
def ok(tag, c, info=''):
    N[0] += 1
    if not c:
        F.append(tag + (' — ' + str(info)[:400] if info != '' else ''))
        if SELF: raise Bite(tag)
T = time.strftime('%Y-%m-%d'); FUT = '2027-03-0%d'; NM = 'سامر خليل'
def appt(i, **o):
    r = {'id': i, 'doctor_id': UID, 'patient_id': 'P1', 'patient_name': NM, 'date': T, 'time': '10:00:00', 'duration': 30, 'status': 'confirmed', 'confirmation_status': 'confirmed', 'is_planned': False,
         'provider_id': 'D0', 'operatory_id': None, 'type': 'حشوة', 'notes': None, 'asap': False, 'confirmed_at': None, 'arrived_at': None, 'seated_at': None, 'dismissed_at': None, 'series_id': None, 'created_at': T + 'T06:00:00Z'}
    r.update(o); return r
def order(i, **o):
    r = {'id': i, 'doctor_id': UID, 'patient_id': 'P1', 'lab_id': 'L1', 'lab_name': 'مخبر الشام', 'work_type': 'تاج زركون', 'tooth_num': 16, 'shade': 'A2', 'cost': 100, 'currency': 'SYP', 'status': 'sent', 'notes': None,
         'date_sent': T, 'date_due': None, 'appointment_id': None, 'session_id': None, 'provider_id': 'D0', 'treatment_key': None, 'created_at': T + 'T06:00:00Z'}
    r.update(o); return r
def data():
    db = base_db()
    db.t['clinic_employees'] = [{'id': 'E0', 'owner_id': UID, 'name': 'أيهم المالك', 'role': 'owner', 'is_active': True, 'has_system_access': True, 'created_at': '2026-01-01T00:00:00Z'}]
    db.t['patients'][0].update({'allergies': 'لا يوجد', 'medical_flags': [], 'status': 'جديد', 'payment': 'متبقي', 'notes': '', 'local_id': 'P001'})
    db.t['patients'].append(dict(db.t['patients'][0], id='P2', name='هبة خليل', phone='0933000002', local_id='P002'))
    db.t['appointments'] = [appt('A1'), appt('A2', time='11:00:00'), appt('A3', time='12:00:00'), appt('A4', time='13:00:00'),
        appt('AS1', date=FUT % 1, series_id='SER', series_index=1, series_total=3), appt('AS2', date=FUT % 2, series_id='SER', series_index=2, series_total=3), appt('AS3', date=FUT % 3, series_id='SER', series_index=3, series_total=3)]
    ses = lambda i, a: {'id': i, 'doctor_id': UID, 'patient_id': 'P1', 'appointment_id': a, 'type': 'حشوة كومبوزت', 'description': 'حشوة', 'cost': 500, 'currency': 'SYP', 'date': T, 'status': 'planned', 'tooth_num': '36',
        'surface': 'O', 'provider_id': 'D0', 'treatment_key': None, 'parent_id': None, 'plan_option': None, 'created_at': T + 'T06:00:00Z'}
    db.t['ledger_sessions'] = [ses('S1', 'A3'), ses('S2', 'A4')]
    db.t['labs'] = [{'id': 'L1', 'doctor_id': UID, 'name': 'مخبر الشام', 'phone': '0944000000', 'notes': None, 'is_active': True}]
    db.t['lab_orders'] = [order('O1'), order('O2', appointment_id='A4', status='received')]
    req = lambda i: {'id': i, 'clinic_id': UID, 'status': 'pending', 'patient_name': 'ليلى حسن', 'phone': '0933000009', 'requested_date': '2027-03-05', 'requested_time': '10:30', 'appointment_id': None, 'created_at': T + 'T05:00:00Z'}
    db.t['booking_requests'] = [req('B1'), req('B2')]
    db.t['portal_requests'] = [{'id': 'R1', 'owner_id': UID, 'patient_id': 'P1', 'appointment_id': 'A2', 'kind': 'change', 'status': 'new', 'patient_name_snapshot': NM, 'created_at': T + 'T05:00:00Z', 'applied': False}]
    return db
def start(b, db, url, w=1366, h=768, theme='light', lang='ar', ls=None, wait=None):
    ctx = context(b, db, w, h, theme, lang, ls); st = {'errs': []}
    if MUT[0]:
        fn, a, c = MUT[0]; s = open(os.path.join(ROOT, fn), encoding='utf-8').read(); assert s.count(a) == 1, 'mutant anchor (%d): %s' % (s.count(a), a[:70])
        ctx.route(re.compile(r'127\.0\.0\.1:\d+/' + re.escape(fn)), lambda r: r.fulfill(body=s.replace(a, c), content_type='text/html; charset=utf-8' if fn.endswith('html') else 'application/javascript; charset=utf-8'))
    p = ctx.new_page(); p.on('pageerror', lambda e: st['errs'].append(str(e)[:200])); p.goto(BASE + url, wait_until='domcontentloaded')
    if wait: p.wait_for_function(wait, timeout=20000); p.wait_for_timeout(300)
    p.evaluate("()=>{ if (window.SyDialog) { SyDialog.confirm=async()=>true; SyDialog.alert=async()=>{}; } if (window.SyDentWA) SyDentWA.open=(u,x,cb)=>{if(cb)cb()}; }")
    return ctx, p, st
def rows(db): return db.rows('audit_log')
def act(p, db, js, typ, n=1, wait=4000):
    """ينفّذ الفعل ويُرجع صفوفَ السجل الجديدة من هذا النوع."""
    k = len(rows(db)); p.evaluate(js); t0 = time.time()
    while time.time() - t0 < wait / 1000 and len([r for r in rows(db)[k:] if r['action_type'] == typ]) < n: p.wait_for_timeout(60)
    p.wait_for_timeout(120); return [r for r in rows(db)[k:] if r['action_type'] == typ]
def one(tag, got, has=(), patient=True, n=1):
    ok(tag + ': سطرٌ واحد بالسجل' if n == 1 else tag + ': %d أسطر' % n, len(got) == n, [(r['action_type'], r.get('description')) for r in got])
    if not got: return
    d = got[0].get('description') or ''
    ok(tag + ': الوصفُ يقول ما جرى', all(x in d for x in has) and 'undefined' not in d and 'null' not in d, d)
    if patient: ok(tag + ': مربوطٌ بالمريض', got[0].get('patient_id') == 'P1' and got[0].get('patient_name_snapshot') == NM, got[0])
    ok(tag + ': باسم صاحبه', got[0].get('employee_name_snapshot') == 'أيهم المالك' and got[0].get('employee_role_snapshot') == 'owner', got[0])

def appts(b):
    db = data(); ctx, p, st = start(b, db, 'appointments.html', wait="()=>typeof appointments!=='undefined'&&appointments.length>5&&typeof recordApptTime==='function'&&CLINIC_DOCTORS.length&&Object.keys(sessionsByAppt).length>1&&Object.keys(patientsCache).length")
    one('وصل', act(p, db, "()=>recordApptTime('A1','arrived_at')", 'appointment.stamp'), ['وصل المريض', NM, '10:00 AM'])
    p.evaluate("()=>{SyDialog.prompt=async()=>'09:45'}")
    one('تعديل وقت الوصول', act(p, db, "()=>overrideApptTime('A1','arrived_at')", 'appointment.edit'), ['وصل', '09:45 AM', '←'])
    p.evaluate("()=>editAppt('A2')"); p.wait_for_function("()=>document.getElementById('modalOverlay').classList.contains('open')"); p.wait_for_timeout(300)
    p.evaluate("()=>{const t=document.getElementById('fTime');t.value='11:30';t.dispatchEvent(new Event('change',{bubbles:true}));document.getElementById('fNotes').value='يحضر أشعة'}")
    got = act(p, db, "()=>submitAppt({preventDefault(){}})", 'appointment.edit'); one('تعديل موعد', got, ['الوقت', '11:00 AM', '11:30 AM', 'الملاحظات', 'يحضر أشعة'])
    ok('تعديل موعد: لا يدّعي ما لم يتغيّر', got and 'التاريخ' not in got[0]['description'] and 'الطبيب' not in got[0]['description'] and 'قائمة الانتظار' not in got[0]['description'], got and got[0]['description'])
    p.evaluate("()=>editAppt('A3')"); p.wait_for_timeout(500); p.evaluate("()=>{document.getElementById('fNotes').value='ملاحظة'}"); got = act(p, db, "()=>submitAppt({preventDefault(){}})", 'appointment.edit')
    ok('تعديل الملاحظة وحدها: «12:00:00» القاعدة = «12:00» الحقل', got and 'الملاحظات' in got[0]['description'] and 'الوقت' not in got[0]['description'], got and got[0]['description'])
    p.evaluate("()=>editAppt('A2')"); p.wait_for_timeout(500); one('حذف من نافذة الموعد', act(p, db, '()=>deleteApptFromModal()', 'appointment.delete'), ['حذف موعد', NM, '11:30'])
    ok('حذف من نافذة الموعد: حُذف فعلاً', not [a for a in db.rows('appointments') if a['id'] == 'A2'])
    p.evaluate("()=>editAppt('A3')"); p.wait_for_timeout(600); one('فصل علاج', act(p, db, "()=>unlinkSessionFromAppt('S1')", 'session.update'), ['فصل علاج', 'حشوة كومبوزت'])
    p.evaluate("()=>{const s=document.getElementById('addPlannedSelect');s.innerHTML='<option value=\"S1\">حشوة كومبوزت — السن 36</option>';s.value='S1'}")
    one('ربط علاج', act(p, db, '()=>attachPlannedToAppt()', 'session.update'), ['ربط علاج بالموعد', 'حشوة كومبوزت']); p.evaluate('()=>closeModal()')
    k = len(rows(db)); p.evaluate("()=>{openDismissedCompleteModal('A4');return dismissedSkipComplete()}"); p.wait_for_timeout(500); new = rows(db)[k:]
    one('خرج بلا إكمال', [r for r in new if r['action_type'] == 'appointment.stamp'], ['خرج المريض'])
    one('خرج: فصلُ ما لم يُنجز', [r for r in new if r['action_type'] == 'session.update'], ['فصل 1 علاج مخطّط'])
    one('خرج: تسليمُ المخبر', [r for r in new if r['action_type'] == 'lab.status'], ['تاج زركون', 'تم الاستلام من المخبر', 'تم التركيب', 'مع إنهاء الموعد'])
    p.evaluate("()=>{editingId='AS1'}"); one('بقية السلسلة', act(p, db, '()=>apptCancelSeriesRest()', 'appointment.status_change'), ['إلغاء بقية السلسلة', '2 موعد'])
    p.evaluate('()=>openBlockModal()'); p.wait_for_function("()=>document.getElementById('sbkErr')"); p.wait_for_timeout(300)
    p.evaluate("""()=>{window._mkBlk=()=>{_sbkCollect=()=>({row:{doctor_id:currentUser.id,title:'صيانة',kind:'other',date_from:'2027-03-10',date_to:'2027-03-10',weekdays:null,start_time:'09:00',end_time:'10:00',operatory_id:null,provider_id:null,blocks_scheduling:true,notes:null}});_sbkOk=()=>true;return saveBlock()}}""")
    one('حجز وقت', act(p, db, '()=>_mkBlk()', 'schedule_block.create'), ['صيانة', '10/3/2027', '09:00'], patient=False)
    bid = db.rows('schedule_blocks')[-1]['id']; one('حذف وقت محجوز', act(p, db, "()=>deleteBlock('%s')" % bid, 'schedule_block.delete'), ['صيانة', '10/3/2027'], patient=False)
    p.evaluate('()=>loadBookingRequests()'); p.wait_for_timeout(300)
    one('رفض حجز', act(p, db, "()=>rejectBookingRequest('B1')", 'booking.reject'), ['رفض طلب حجز', 'ليلى حسن', '5/3/2027 10:30 AM'], patient=False)
    one('تأكيد حجز', act(p, db, "()=>{window._bookingConfirmCtx={id:'B2',name:'%s',phone:'0933000001'};bookingMarkConfirmed('A1',{patient_id:'P1',date:'2027-03-05',time:'10:30'})}" % NM, 'booking.confirm'), ['تأكيد طلب حجز', '5/3/2027 10:30 AM'])
    p.evaluate('()=>loadPortalRequests()'); p.wait_for_timeout(300); one('طلب البوابة', act(p, db, "()=>portalReqSet('R1','handled')", 'appointment.portal_handled'), ['طلب من بوابة المريض', NM, 'تغيير موعد'])
    # الحفظُ الفاشل لا يُسجَّل
    ctx.route('**/rest/v1/appointments*', lambda r: r.fulfill(status=500, content_type='application/json', body='{"message":"x"}') if r.request.method in ('DELETE', 'PATCH') else r.fallback())
    ok('حفظٌ فشل لا يُسجَّل', act(p, db, "()=>deleteAppt('A3')", 'appointment.delete', wait=700) == [] and act(p, db, "()=>recordApptTime('A3','arrived_at')", 'appointment.stamp', wait=700) == [])
    ok('المواعيد: صفرُ خطأ JS', not st['errs'], st['errs']); ctx.close()

def card(b):
    db = data(); ctx, p, st = start(b, db, 'patient-profile.html?id=P1', wait="()=>typeof patient!=='undefined'&&patient&&patient.name&&typeof saveEditedPatient==='function'&&allLabs.length&&labOrders.length&&Array.isArray(sessions)")
    p.evaluate("()=>{openEditModal();document.getElementById('ePhone').value='0955111222';document.getElementById('eAllergies').value='بنسلين'}")
    got = act(p, db, '()=>saveEditedPatient()', 'patient.edit'); one('تعديل المريض', got, ['الهاتف', '0933000001', '0955111222', 'الحساسية', 'بنسلين'])
    ok('تعديل المريض: لا يدّعي ما لم يتغيّر', got and 'الاسم:' not in got[0]['description'] and 'الأعلام' not in got[0]['description'], got and got[0]['description'])
    one('تقديم حالة المخبر', act(p, db, "()=>advanceLabOrder('O1')", 'lab.status'), ['تاج زركون', 'تم التسليم للمخبر', 'تم الاستلام من المخبر'])
    p.evaluate("()=>editLabOrder('O1')"); p.wait_for_timeout(400); p.evaluate("()=>{document.getElementById('labOrderShade').value='B1'}")
    one('تعديل طلب مخبر', act(p, db, '()=>saveLabOrder()', 'lab.edit'), ['اللون', 'A2', 'B1']); p.wait_for_timeout(300)
    p.evaluate("()=>openLabOrderModal()"); p.wait_for_timeout(300)
    p.evaluate("()=>{document.getElementById('labOrderTooth').value='26';const w=document.getElementById('labOrderWorkType');w.value=[...w.options].map(o=>o.value).filter(v=>v&&v!=='_other')[0]||'_other';document.getElementById('labOrderLabSelect').value='L1';document.getElementById('labOrderDateSent').value='%s'}" % T)
    one('طلب مخبر جديد', act(p, db, '()=>saveLabOrder()', 'lab.create'), ['إرسال طلب مخبر', NM, 'السن 26']); p.wait_for_timeout(300)
    one('حذف طلب مخبر', act(p, db, "()=>delLabOrder('O1')", 'lab.delete'), ['حذف طلب مخبر', NM, 'السن 16'])
    p.evaluate("()=>{ppOpenLabModal();document.getElementById('ppLabName').value='مخبر حلب'}"); one('مخبر جديد', act(p, db, '()=>ppSaveLab()', 'lab.lab_create'), ['مخبر حلب'], patient=False)
    p.evaluate("()=>openApptModal()"); p.wait_for_timeout(400); p.evaluate("()=>{const d=document.getElementById('aDate'),t=document.getElementById('aTime');d.value='2027-04-01';t.value='09:30'}")
    one('موعد من البطاقة', act(p, db, '()=>saveAppt()', 'appointment.create'), ['إضافة موعد', '1/4/2027 09:30 AM']); p.wait_for_timeout(300)
    db.t['appointments'].append(appt('APL', date=None, time=None, is_planned=True)); p.evaluate("()=>{plannedAppts.push({id:'APL',type:'حشوة',date:null,time:null,status:'confirmed',is_planned:true})}")
    one('حذف موعد مخطّط', act(p, db, "()=>deletePlannedFromProfile('APL')", 'appointment.delete'), ['حذف موعد مخطّط', 'حشوة'])
    one('وصل من البطاقة', act(p, db, "()=>ppApptStamp('A1','arrived_at')", 'appointment.stamp'), ['وصل المريض', NM])
    one('رسالة', act(p, db, "()=>{SyWaSent.open('https://wa.me/963933000001', ppMsgRec('free','مرحبا','963933000001'))}", 'message.send'), ['واتساب', 'رسالة حرة', NM])
    p.evaluate("()=>loadPatientMessages(true)"); p.wait_for_timeout(300)
    one('حذف رسالة', act(p, db, "()=>ppMsgDelete(PATIENT_MESSAGES.find(m=>m.kind==='free').id)", 'message.delete'), ['حذف رسالة', 'رسالة حرة', NM])
    one('نسخ رابط', act(p, db, "()=>ppCopyLog('intake')", 'message.copy'), ['نسخ رابط', NM])
    one('استمارة', act(p, db, '()=>ppIntakeSend()', 'patient.intake_link'), ['إنشاء رابط استمارة', NM])
    ok('البطاقة: صفرُ خطأ JS', not st['errs'], st['errs']); ctx.close()

def labs(b):
    db = data(); ctx, p, st = start(b, db, 'labs.html', wait="()=>typeof allOrders!=='undefined'&&allOrders.length&&allLabs.length&&typeof saveLab==='function'")
    one('المخابر: حالة الطلب', act(p, db, "()=>advanceLabOrder('O1')", 'lab.status'), [NM, 'تم التسليم للمخبر', 'تم الاستلام من المخبر'])
    p.evaluate("()=>editLabOrder('O1')"); p.wait_for_timeout(400); p.evaluate("()=>{document.getElementById('labOrderShade').value='C3'}")
    one('المخابر: تعديل بما تغيّر', act(p, db, '()=>saveLabOrder()', 'lab.edit'), ['اللون', 'A2', 'C3']); p.wait_for_timeout(300)
    p.evaluate("()=>{openLabModal();document.getElementById('labModalName').value='مخبر حمص'}"); one('مخبر جديد (الصفحة)', act(p, db, '()=>saveLab()', 'lab.lab_create'), ['مخبر حمص'], patient=False)
    p.evaluate("()=>{openLabModal('L1');document.getElementById('labModalPhone').value='0966333444'}"); one('تعديل المخبر', act(p, db, '()=>saveLab()', 'lab.lab_edit'), ['مخبر الشام', '0944000000', '0966333444'], patient=False)
    one('حذف المخبر', act(p, db, "()=>delLab('L1')", 'lab.lab_delete'), ['مخبر الشام'], patient=False)
    ok('المخابر: صفرُ خطأ JS', not st['errs'], st['errs']); ctx.close()

def pats(b):
    db = data(); ctx, p, st = start(b, db, 'patients.html', wait="()=>typeof patients!=='undefined'&&patients.length>1&&typeof prmMarkRecalled==='function'")
    one('استدعاء', act(p, db, "()=>prmMarkRecalled('P1')", 'patient.recall'), ['استدعاء', NM])
    one('ربط عائلة', act(p, db, "()=>prmLinkFamily('P1','P2','%s')" % NM, 'family.link'), ['بعائلة هبة خليل', NM])
    ok('المرضى: صفرُ خطأ JS', not st['errs'], st['errs']); ctx.close()

def trt(b):
    db = data(); db.t['treatments'] = [dict(t, price=100, currency='SYP', is_active=True) for t in db.t['treatments'][:5]]; T5 = db.t['treatments']; nm = [t['name'] for t in T5]
    db.t['inventory_items'] = [{'id': 'I1', 'owner_id': UID, 'name': 'كومبوزت A2', 'unit': 'غ', 'quantity': 20, 'reorder_level': 5, 'is_active': True, 'currency': 'SYP'}]
    ctx, p, st = start(b, db, 'treatments.html', wait="()=>typeof treatments!=='undefined'&&treatments.length===5&&typeof saveTreatment==='function'"); I = [t['id'] for t in T5]
    kw = dict(patient=False)
    p.evaluate("id=>editTreatment(id)", I[1]); p.wait_for_timeout(500); p.evaluate("()=>{document.getElementById('tPrice').value='250';document.getElementById('tCategory').value='cosmetic'}")
    got = act(p, db, '()=>saveTreatment()', 'treatment.edit'); one('تعديل علاج', got, [nm[1], 'السعر', '100 ل.س', '250 ل.س', 'التصنيف', 'تجميلي'], **kw)
    ok('تعديل علاج: لا يدّعي ما لم يتغيّر', got and not [x for x in ('الاسم:', 'اللون', 'يُطبَّق على', 'المادة', 'متعدد', 'بعد القلع', 'نوع الأسنان', 'مخبر') if x in got[0]['description'].split(' — ', 1)[1]], got and got[0]['description']); p.wait_for_timeout(400)
    p.evaluate("()=>openAddModal()"); p.wait_for_timeout(400); p.evaluate("()=>{document.getElementById('tName').value='تبييض منزلي';document.getElementById('tPrice').value='900'}")
    one('إضافة علاج', act(p, db, '()=>saveTreatment()', 'treatment.create'), ['تبييض منزلي', '900 ل.س', 'يُطبَّق على سطح تاج'], **kw); p.wait_for_timeout(500)
    one('تعطيل', act(p, db, "()=>toggleActive('%s')" % I[2], 'treatment.toggle_active'), ['تعطيل علاج', nm[2]], **kw)
    one('مفضلة', act(p, db, "()=>toggleFavorite(treatments.find(t=>t.name==='تبييض منزلي').id)", 'treatment.favorite'), ['إلى المفضلة', 'تبييض منزلي'], **kw)
    one('ترتيب', act(p, db, "()=>{const a=treatments.filter(t=>t.is_active).map(t=>t.id);window.__mv=treatments.find(t=>t.id===a[a.length-1]).name;a.splice(1,0,a.pop());return reorderTreatmentsByOrder(a)}", 'treatment.reorder'), ['تغيير ترتيب العلاج', 'إلى 2'], **kw)
    ok('ترتيب: يسمّي المسحوب', p.evaluate('()=>window.__mv') in rows(db)[-1]['description'], rows(db)[-1]['description'])
    p.evaluate("id=>openMaterialsModal(id)", I[1]); p.wait_for_timeout(600); p.evaluate("()=>{document.querySelector('#matRowsWrap .mat-item').value='I1';document.querySelector('#matRowsWrap .mat-qty').value='0.5'}")
    one('مواد', act(p, db, '()=>saveMaterials()', 'treatment.materials'), [nm[1], 'كومبوزت A2 ×0.5 غ'], **kw)
    one('حذف علاج', act(p, db, "()=>deleteTreatment(treatments.find(t=>t.name==='تبييض منزلي').id)", 'treatment.delete'), ['حذف علاج', 'تبييض منزلي', '900 ل.س'], **kw); p.wait_for_timeout(300)
    one('استعادة', act(p, db, '()=>resetToDefaults()', 'treatment.restore'), ['استعادة العلاجات الجاهزة', 'غيرها'], **kw)
    ctx.route('**/rest/v1/treatments*', lambda r: r.fulfill(status=500, content_type='application/json', body='{"message":"x"}') if r.request.method == 'PATCH' else r.fallback())
    ok('العلاجات: حفظٌ فشل لا يُسجَّل', act(p, db, "()=>toggleFavorite('%s')" % I[1], 'treatment.favorite', wait=700) == [])
    ok('العلاجات: صفرُ خطأ JS', not st['errs'], st['errs']); ctx.close()

def consume_rpc(db, short=None):
    def h(a):
        out = []
        for l in a['p_lines']:
            it = next(i for i in db.rows('inventory_items') if i['id'] == l['item_id']); q = min(l['qty'], it['quantity']) if short is None else short; it['quantity'] -= q
            out.append({'item_id': l['item_id'], 'requested': l['qty'], 'deducted': q, 'skipped': None})
        return {'lines': out}
    return h
def inv(b):
    db = data(); it = lambda i, n, q: {'id': i, 'owner_id': UID, 'name': n, 'unit': 'علبة', 'quantity': q, 'reorder_level': 5, 'reorder_qty': None, 'purchase_price': 100, 'currency': 'SYP', 'note': None, 'is_active': True, 'created_at': T + 'T01:00:00Z'}
    db.t['inventory_items'] = [it('I1', 'قفازات', 20), it('I2', 'مخدر', 3)]
    db.t['inventory_batches'] = [{'id': 'BT1', 'owner_id': UID, 'item_id': 'I2', 'quantity': 3, 'received_qty': 3, 'lot': 'KX9', 'expiry_date': '2027-02-01', 'is_finished': False, 'note': None, 'created_at': T + 'T01:00:00Z'}]
    db.t['inventory_suppliers'] = [{'id': 'SU1', 'owner_id': UID, 'name': 'مستودع الشفاء', 'phone': '0911000000', 'note': None, 'is_active': True}]
    db.t['inventory_orders'] = [{'id': 'OR1', 'owner_id': UID, 'supplier_id': 'SU1', 'status': 'open', 'note': None, 'created_at': T + 'T01:00:00Z', 'closed_at': None,
        'inventory_order_lines': [{'id': 'OL1', 'item_id': 'I1', 'qty_ordered': 10, 'qty_received': 0, 'inventory_items': {'id': 'I1', 'name': 'قفازات', 'unit': 'علبة', 'currency': 'SYP', 'purchase_price': 100}}]}]
    db.t['inventory_order_lines'] = [dict(db.t['inventory_orders'][0]['inventory_order_lines'][0], order_id='OR1', owner_id=UID)]
    db.rpc.update({'inventory_consume': consume_rpc(db), 'inventory_return_supplier': {'remaining': 18}, 'inventory_finish_batch': {'removed': 3}, 'inventory_create_order': {'order_id': None}, 'inventory_receive': {'status': 'partial'}, 'inventory_apply_count': {'count_id': None}})
    ctx, p, st = start(b, db, 'inventory.html', wait="()=>typeof ITEMS!=='undefined'&&ITEMS.length===2&&typeof saveItem==='function'"); kw = dict(patient=False); V = "(i,v)=>{document.getElementById(i).value=v}"
    setv = lambda **o: [p.evaluate("([i,v])=>{const e=document.getElementById(i);e.value=v;e.dispatchEvent(new Event('change',{bubbles:true}))}", [k, v]) for k, v in o.items()]
    p.evaluate("()=>openItemModal()"); setv(itemName='كمامات', itemQty='50', itemPrice='70'); one('إضافة صنف', act(p, db, '()=>saveItem()', 'inventory.item_create'), ['كمامات', '50', '70'], **kw); p.wait_for_timeout(300)
    p.evaluate("()=>openItemModal('I1')"); p.wait_for_timeout(200); setv(itemReorder='8'); got = act(p, db, '()=>saveItem()', 'inventory.item_edit'); one('تعديل صنف', got, ['قفازات', 'حد التنبيه', '5', '8'], **kw)
    ok('تعديل صنف: لا يدّعي ما لم يتغيّر', got and 'الكمية' not in got[0]['description'] and 'سعر' not in got[0]['description'], got and got[0]['description']); p.wait_for_timeout(300)
    mv = lambda reason, **o: (p.evaluate("r=>{openMoveModal('I1');const e=document.getElementById('moveReason');e.value=r;onMoveReasonChange()}", reason), setv(**o))
    mv('purchase', moveQty='5'); one('شراء', act(p, db, '()=>saveMovement()', 'inventory.move'), ['شراء: قفازات', '20', '25'], **kw); p.wait_for_timeout(300)
    mv('adjust', moveAdjustTo='22'); one('تعديل جرد', act(p, db, '()=>saveMovement()', 'inventory.move'), ['تعديل جرد: قفازات', '25', '22'], **kw); p.wait_for_timeout(300)
    mv('consume', moveQty='2'); one('صرف يدوي', act(p, db, '()=>saveMovement()', 'inventory.consume'), ['صرف مواد (يدوي)', 'قفازات ×2 علبة'], **kw); p.wait_for_timeout(300)
    mv('return_supplier', moveQty='2'); one('مرتجع للمورد', act(p, db, '()=>saveMovement()', 'inventory.move'), ['مرتجع للمورّد: قفازات', '18'], **kw); p.wait_for_timeout(300)
    one('إنهاء دفعة', act(p, db, "()=>finishBatch('BT1')", 'inventory.batch_finish'), ['مخدر', 'KX9', '1/2/2027', 'خُصم'], **kw)
    p.evaluate("()=>openPoModal('suppliers')"); p.wait_for_function("()=>document.getElementById('poSupName')"); setv(poSupName='مستودع النور', poSupPhone='0922000000')
    one('إضافة مورد', act(p, db, '()=>poSupSave()', 'inventory.supplier_create'), ['مستودع النور', '0922000000'], **kw); p.wait_for_timeout(300)
    p.evaluate("()=>poSupEdit('SU1')"); setv(poSupPhone='0933999999'); one('تعديل مورد', act(p, db, '()=>poSupSave()', 'inventory.supplier_edit'), ['مستودع الشفاء', '0911000000', '0933999999'], **kw); p.wait_for_timeout(300)
    p.evaluate("()=>openPoModal('orders')"); p.wait_for_function("()=>_po.orders&&_po.orders.length"); p.wait_for_timeout(200); p.evaluate("()=>poOpenOrder('OR1')"); p.wait_for_function("()=>_po.view&&_po.view.rows"); p.evaluate("()=>poFillAll()"); one('استلام طلبية', act(p, db, '()=>poReceive()', 'inventory.order_receive'), ['استلام طلبية من مستودع الشفاء', 'قفازات ×10 علبة'], **kw); p.wait_for_timeout(400)
    one('إغلاق طلبية', act(p, db, '()=>poClose()', 'inventory.order_close'), ['إغلاق طلبية من مستودع الشفاء'], **kw); p.evaluate("()=>closeModal('poModal')")
    p.evaluate("()=>openOrderModal(true)"); p.wait_for_timeout(300); p.evaluate("()=>{_ivo.forEach(r=>{r.on=r.it.id==='I1';r.qty=4});document.getElementById('ivoSupplier').value='مستودع جديد'}")
    k = len(rows(db)); one('طلبية جديدة', act(p, db, '()=>ivoSave()', 'inventory.order_create'), ['طلبية جديدة من مستودع جديد', 'قفازات ×4 علبة'], **kw); one('مورد مع الطلبية', [x for x in rows(db)[k:] if x['action_type'] == 'inventory.supplier_create'], ['مستودع جديد'], **kw); p.evaluate("()=>closeModal('poModal')")
    p.evaluate("()=>openCountModal()"); p.wait_for_timeout(300); p.evaluate("()=>{const r=_ivc.find(x=>x.it.id==='I1');r.seen=18;r.counted='15'}"); one('جرد', act(p, db, '()=>applyCount()', 'inventory.count'), ['اعتماد جرد', '1 فرق', 'قفازات', '18', '15'], **kw)
    one('حذف صنف', act(p, db, "()=>deleteItem('I2')", 'inventory.item_delete'), ['حذف صنف: مخدر'], **kw)
    ok('المخزون: صفرُ خطأ JS', not st['errs'], st['errs']); ctx.close()
    # خصمُ مواد الجلسة من البطاقة: ما خُصم فعلاً لا ما طُلب، ومربوطٌ بالمريض
    db = data(); db.t['inventory_items'] = [it('I1', 'قفازات', 1)]; db.rpc['inventory_consume'] = consume_rpc(db)
    ctx, p, st = start(b, db, 'patient-profile.html?id=P1', wait="()=>typeof patient!=='undefined'&&patient&&patient.name&&typeof confirmMaterialDeduction==='function'")
    p.evaluate("()=>{_matDeductList=[{item_id:'I1',name:'قفازات',unit:'علبة',qty:4,contribs:[]}];document.getElementById('matDeductRows').innerHTML='<input class=\"mat-deduct-qty\" data-idx=\"0\" value=\"4\">'}")
    one('صرف جلسة', act(p, db, '()=>confirmMaterialDeduction()', 'inventory.consume'), ['صرف مواد (جلسة)', 'قفازات ×1 علبة'])
    # وصفٌ ينهار لا يوقف الخصم
    n = len(rows(db)); db.t['inventory_items'][0]['quantity'] = 9
    got = p.evaluate("()=>SyDentInvConsume.run(sb,[{item_id:'I1',qty:2}],'x',()=>{throw new Error('x')})"); ok('صرف: خطأ الوصف لا يُفشل الخصم', got.get('ok') is True and db.t['inventory_items'][0]['quantity'] == 7 and len(rows(db)) == n, got); ctx.close()

    # الصرف من صفحة المواعيد: المريض من جلسة الخصم نفسها
    db = data(); db.t['inventory_items'] = [it('I1', 'قفازات', 9)]; db.rpc['inventory_consume'] = consume_rpc(db)
    ctx, p, st = start(b, db, 'appointments.html', wait="()=>typeof appointments!=='undefined'&&appointments.length>5&&Object.keys(sessionsByAppt).length>1&&Object.keys(patientsCache).length&&typeof apptConfirmMaterialDeduction==='function'")
    p.evaluate("()=>{_apptMatDeductList=[{item_id:'I1',name:'قفازات',unit:'علبة',qty:3,contribs:[{session_id:'S1',qty:3}]}];document.getElementById('apptMatDeductRows').innerHTML='<input class=\"appt-mat-deduct-qty\" data-idx=\"0\" value=\"3\">'}")
    one('صرف إكمال موعد', act(p, db, '()=>apptConfirmMaterialDeduction()', 'inventory.consume'), ['صرف مواد (إكمال موعد)', 'قفازات ×3 علبة']); ctx.close()

def chart(b):
    db = data(); C = db.t['treatments']; key = lambda tp: next(t for t in C if t.get('target_part') == tp and t.get('treatment_key') and not t.get('is_bundle')); FL = key('crown'); CR = key('crown_full')
    ctx, p, st = start(b, db, 'patient-profile.html?id=P1', wait="()=>typeof patient!=='undefined'&&patient&&patient.name&&typeof saveToothTreatment==='function'&&typeof chartLogBegin==='function'&&document.querySelector('.tooth-cell')&&Array.isArray(sessions)&&sessions.length")
    p.evaluate("()=>{SyDialog.confirm=async()=>true;SyDialog.alert=async()=>true}"); cond = p.evaluate("()=>({dx:COND_LIBRARY.find(c=>c.cond_kind==='dx'&&c.cond_scope==='surface'),t:COND_LIBRARY.find(c=>c.cond_kind!=='dx'&&c.cond_scope==='tooth')})")
    def save(n, sf, k, stt, typ='chart.mark', name=None):
        p.evaluate("async([n,s])=>{await openToothModal(n,s)}", [n, sf]); p.wait_for_timeout(250); p.evaluate("([k,l,s])=>{pickToothTreatment(k,l);pickStatus(s)}", [k, name or k, stt]); p.wait_for_timeout(150); return act(p, db, '()=>{saveToothTreatment()}', typ)
    dx = cond['dx']; one('تشخيص على سطح', save(36, 'O', dx['id'], 'condition', name=dx['name']), ['تسجيل على المخطط', 'السن 36', 'إطباقي', dx['name']]); p.wait_for_timeout(200)
    k0 = len(rows(db)); p.evaluate("async()=>{SyDialog.confirm=async()=>false;await removeCondition('36','O');SyDialog.confirm=async()=>true}"); ok('إزالة تشخيص أُلغيت: لا سطر', len(rows(db)) == k0)
    one('إزالة تشخيص', act(p, db, "()=>{removeCondition('36','O')}", 'chart.remove'), ['إزالة عن المخطط', 'السن 36', 'أُزيل ' + dx['name']]); p.wait_for_timeout(200)
    one('موجود مسبقاً', save(26, 'O', FL['treatment_key'], 'existing_other', name=FL['name']), ['السن 26', 'من عيادة أخرى']); p.wait_for_timeout(200)
    got = save(46, 'O', CR['treatment_key'], 'condition', name=CR['name']); one('مراقبة', got, ['السن 46', 'مراقبة حتى']); p.wait_for_timeout(200)
    one('تجديد المراقبة', act(p, db, "()=>{teethMap['46'].__review[Object.keys(teethMap['46'].__review)[0]]='2026-12-28';renewToothWatch(46)}", 'chart.watch'), ['مراجعة اليوم وتجديد المراقبة', 'السن 46', '28/12/2026', '←']); p.wait_for_timeout(200)
    one('إنهاء المراقبة', act(p, db, "()=>{endToothWatch(46)}", 'chart.watch'), ['إنهاء مراقبة', 'السن 46', 'مراقبة حتى', 'من عيادة أخرى']); p.wait_for_timeout(200)
    k0 = len(rows(db)); got = save(25, 'O', FL['treatment_key'], 'planned', 'session.create', FL['name']); one('علاجٌ بجلسة', got, ['إضافة جلسة', 'السن رقم 25']); p.wait_for_timeout(300)
    ok('علاجٌ بجلسة: بلا سطر مخطط مكرر', not [x for x in rows(db)[k0:] if x['action_type'].startswith('chart.')], [x['action_type'] for x in rows(db)[k0:]])
    ctx.route('**/rest/v1/teeth_status*', lambda r: r.fulfill(status=500, content_type='application/json', body='{"message":"x"}') if r.request.method in ('POST', 'DELETE') else r.fallback())
    p.evaluate("()=>{closeModal('toothModal')}"); k0 = len(rows(db)); save(35, 'O', dx['id'], 'condition', name=dx['name']); p.wait_for_timeout(300); ok('المخطط: حفظٌ فشل لا يُسجَّل', len(rows(db)) == k0, [x['description'] for x in rows(db)[k0:]])
    ctx.unroute('**/rest/v1/teeth_status*'); p.evaluate("()=>{closeModal('toothModal')}"); p.wait_for_timeout(200)
    p.evaluate("()=>{currentTooth=26;currentSurface='O'}"); one('سليم', act(p, db, "async()=>{await openToothModal(26,'O');clearToothStatus()}", 'chart.remove'), ['إزالة عن المخطط', 'السن 26', 'أُزيل']); p.wait_for_timeout(300)
    one('سن زائد', act(p, db, "()=>{const w=['M','D','B','L','P','A','mesial','distal',1,2,3,4].find(x=>supCode(11,x));supAdd(11,w)}", 'chart.mark'), ['زائد']); p.wait_for_timeout(200)
    # الفحص الأولي: كلُّ نقرةٍ سطر، والنقرةُ الثانية والتراجعُ كذلك
    p.evaluate("async()=>{await toggleExamMode()}"); p.wait_for_timeout(500); p.evaluate("k=>examPick(k)", FL['treatment_key'])
    one('فحص أولي', act(p, db, "()=>{examStamp(14,'O')}", 'chart.exam'), ['فحص أولي', 'السن 14', 'من عيادة أخرى']); one('فحص: نقرةٌ ثانية', act(p, db, "()=>{examStamp(14,'O')}", 'chart.exam'), ['السن 14', 'أُزيل'])
    one('تراجع بالفحص', act(p, db, '()=>{examUndo()}', 'chart.exam'), ['تراجع بالفحص الأولي', 'السن 14'])
    p.evaluate("async()=>{await toggleExamMode()}"); p.wait_for_timeout(300)
    p.evaluate("()=>{dentOpenEdentulous();dentEdentScope('partial');dentToothToggle(44);dentToothToggle(45)}")
    one('درد جزئي', act(p, db, '()=>{SyDenture.confirmPick()}', 'chart.edent'), ['تسجيل درد', '44، 45', 'من عيادة أخرى']); one('تراجع الدرد', act(p, db, '()=>{dentEdentUndo()}', 'chart.edent'), ['تراجع عن تسجيل الدرد', '44، 45', 'أُزيل'])
    one('نوع الأسنان', act(p, db, "()=>{dentitionMode='mixed';flipState={13:'primary'};renderTeeth();saveDentitionState()}", 'chart.dentition'), ['أسنان المخطط', 'مختلطة', '53'])
    k0 = len(rows(db)); p.evaluate("()=>{saveDentitionState()}"); p.wait_for_timeout(400); ok('نوع الأسنان: بلا تغييرٍ لا سطر', len(rows(db)) == k0)
    k0 = len(rows(db)); p.evaluate("()=>{const t=chartLogBegin('saveToothTreatment');window.__draftMode=true;const d=chartLogBegin('saveToothTreatment');window.__draftMode=false;window.__n=d;chartLogEnd(t)}"); ok('المسودة لا تُسجَّل، ولا فرقَ ⇒ لا سطر', p.evaluate('()=>window.__n===null') and len(rows(db)) == k0)
    one('فرقُ عدة أسنان بسطرٍ واحد', act(p, db, "()=>{const t=chartLogBegin('examStamp');['15','16','17'].forEach(n=>{teethMap[n]={WHOLE:'extracted',__status:{WHOLE:'existing_other'}}});chartLogEnd(t)}", 'chart.exam'), ['الأسنان 15، 16، 17'])
    # جسرٌ «موجود» فشلت دعامةٌ منه ⇒ يقول إنه لم يُحفظ كاملاً
    BR = key('bridge'); p.evaluate("()=>{teethMap['45']={WHOLE:'extracted',__status:{WHOLE:'existing_other'}};renderTeeth()}")
    ctx.route('**/rest/v1/teeth_status*', lambda r: r.fulfill(status=500, content_type='application/json', body='{"message":"x"}') if r.request.method == 'POST' and '"44"' in (r.request.post_data or '') else r.fallback())
    one('جسرٌ لم يكتمل', save(45, 'WHOLE', BR['treatment_key'], 'existing_other', name=BR['name']), ['(لم يُحفظ كاملاً)', '46']); ctx.unroute('**/rest/v1/teeth_status*'); p.evaluate("()=>{closeModal('toothModal')}"); p.wait_for_timeout(200)
    # القوالب على البطاقة
    T = [('ملاحظة سريرية', "()=>{document.getElementById('sNotes').value='نص';_snTplSaveCurrent_inner()}", 'template.create', 'قالب ملاحظة سريرية'), ('حذف ملاحظة سريرية', "()=>{_snTplDeleteSelected_inner()}", 'template.delete', 'حذف قالب ملاحظة سريرية'),
         ('قالب زرعة', "()=>{_implantEditingTemplateId=null;document.getElementById('implantTplName').value='قالبي';saveImplantTemplate()}", 'template.create', 'قالب زرعة'),
         ('قالب تعليمات', "()=>{_postOpEditingTemplateId=null;document.getElementById('postOpTplName').value='قالبي';document.getElementById('postOpTplBody').value='نص';savePostOpTemplate()}", 'template.create', 'قالب تعليمات بعد العلاج')]
    p.evaluate("()=>{SyDialog.prompt=async()=>'قالبي'}")
    for nm, js, typ, has in T: one(nm, act(p, db, js, typ), [has, '«قالبي»'], patient=False); p.wait_for_timeout(200)
    one('خيارُ خطةٍ تلقائي', act(p, db, "()=>{planWriteTag([sessions[0]],[1],null)}", 'session.update'), ['خيار الخطة تلقائياً: الخيار أ'])
    k0 = len(rows(db)); p.evaluate("()=>planWriteTag([sessions[0]],[],null,true)"); p.wait_for_timeout(200); ok('خيارُ خطةٍ ضمن الاعتماد: بلا سطرٍ مكرر', len(rows(db)) == k0)
    ok('المخطط: صفرُ خطأ JS', not st['errs'], st['errs']); ctx.close()

def sets(b):
    db = data(); db.t['clinic_settings'][0].update({'clinic_phone': '0911000000', 'booking_enabled': False, 'booking_from': '10:00:00', 'booking_to': None, 'booking_max_days_ahead': 30, 'booking_note': None, 'booking_choose_doctor': False, 'ai_features_enabled': False,
        'work_hours': None, 'hours_rules': None, 'license_no': None, 'syndicate_branch': None, 'license_no_on_rx': True, 'no_show_fee_enabled': False, 'no_show_fee_amount': '50.00', 'no_show_fee_currency': None, 'contact_phone': None, 'patient_flag_defs': None, 'staff_msg_presets': None,
        'whatsapp_reminders_enabled': True, 'whatsapp_reminder_hours_before': 24, 'recall_interval_months': 6, 'google_review_url': None, 'whatsapp_reminder_template': 'مرحبا {patient_name}', 'whatsapp_recall_template': None, 'whatsapp_review_template': None, 'whatsapp_booking_confirm_template': None, 'whatsapp_booking_reply_template': None, 'whatsapp_booking_reminder_template': None, 'clinic_name_source': 'custom', 'currency': 'SYP'})
    db.t['appointment_types'] = [{'id': 'AT1', 'doctor_id': UID, 'name': 'فحص', 'default_duration_min': 30, 'default_treatment_id': None, 'default_provider_id': None, 'default_operatory_id': None, 'default_notes': None, 'online_bookable': False, 'online_provider_ids': None, 'online_operatory_ids': None, 'resource_ids': None, 'online_category': None, 'sort_order': 1}]
    ctx, p, st = start(b, db, 'settings.html', wait="()=>typeof CLINIC_SETTINGS_WA!=='undefined'&&CLINIC_SETTINGS_WA&&typeof saveBookingSettings==='function'&&_apptTypes.length&&document.getElementById('bkSlot')"); p.wait_for_timeout(900); kw = dict(patient=False); U = 'settings.update'
    p.evaluate("()=>{SyDialog.confirm=async()=>true;window.__v=(i,v)=>{const e=document.getElementById(i);if(e.type==='checkbox')e.checked=v;else e.value=v;e.dispatchEvent(new Event('change',{bubbles:true}))}}")
    p.evaluate("()=>{__v('bkEnabled',true);__v('bkMaxDays','45')}"); got = act(p, db, '()=>{saveBookingSettings()}', U); one('الحجز', got, ['إعدادات الحجز الإلكتروني', 'مفعّل', 'لا', 'نعم', 'أقصى أيام مقدماً', '30', '45'], **kw)
    ok('الحجز: لا يدّعي ما لم يتغيّر', got and 'الحجز من' not in got[0]['description'] and 'مدة الموعد' not in got[0]['description'], got and got[0]['description'])
    one('الحجز: حفظٌ ثانٍ', act(p, db, '()=>{saveBookingSettings()}', U), ['حُفظ بلا تغيير'], **kw)
    p.evaluate("()=>__v('aiEnabled',true)"); one('الذكاء الاصطناعي', act(p, db, '()=>{saveAiSettings()}', U), ['مساعد الذكاء الاصطناعي', '← \u2068نعم'], **kw)
    p.evaluate("()=>{const r=document.querySelector('#chRows input[type=checkbox]:checked')||document.querySelector('#chRows input[type=checkbox]');r.click()}"); one('الدوام', act(p, db, '()=>{saveClinicHours()}', U), ['دوام العيادة', 'السبت', 'عطلة'], **kw)
    p.evaluate("()=>{chRuleForm(true);__v('chRTitle','رمضان');__v('chRFrom','2027-02-08');__v('chRTo','2027-03-09')}"); one('دوام مؤقت', act(p, db, '()=>{saveHoursRule()}', U), ['إضافة دوام مؤقت', 'رمضان', '08/02/2027', '10:00', 'الأحد'], **kw); p.wait_for_timeout(200)
    one('حذف دوام مؤقت', act(p, db, "()=>{deleteHoursRule(CLINIC_SETTINGS_WA.hours_rules[0].id)}", U), ['حذف دوام مؤقت', 'رمضان'], **kw)
    p.evaluate("()=>__v('fClinicName','عيادة الشام')"); one('اسم العيادة', act(p, db, '()=>{saveClinicIdentity()}', U), ['اسم العيادة', 'عيادة النور', 'عيادة الشام'], **kw)
    p.evaluate("()=>{__v('fClinicPhone','0922000000');__v('fTemplate','نص جديد {patient_name}')}"); got = act(p, db, '()=>{saveClinicSettings()}', U); one('واتساب', got, ['إعدادات واتساب', '0911000000', '0922000000', 'تعديل نص رسالة: تذكير الموعد'], **kw)
    ok('واتساب: النصوصُ التي لم تُمسّ لا تُذكر', got and 'الاستدعاء' not in got[0]['description'] and 'التقييم' not in got[0]['description'], got and got[0]['description'])
    p.evaluate("()=>__v('fLicenseNo','1234')"); one('النقابة', act(p, db, '()=>{saveLicenseNo()}', U), ['المعلومات النقابية', 'رقم النقابة', '1234'], **kw)
    p.evaluate("()=>{__v('fNoShowFeeEnabled',true);__v('fNoShowFeeAmount','50')}"); got = act(p, db, '()=>{saveAppointmentSettings({preventDefault(){}})}', U); one('عدم الحضور', got, ['رسم عدم الحضور', 'مفعّل'], **kw); ok('عدم الحضور: 50.00 و50 مبلغٌ واحد', got and 'المبلغ' not in got[0]['description'], got and got[0]['description'])
    p.evaluate("()=>__v('fNoShowFeeAmount','60')"); one('عدم الحضور: المبلغ', act(p, db, '()=>{saveAppointmentSettings({preventDefault(){}})}', U), ['المبلغ', '50', '60'], **kw)
    p.evaluate("()=>{__v('fName','أيهم غنيم');__v('fContactPhone','0944123123')}"); one('الملف الشخصي', act(p, db, '()=>{saveProfile({preventDefault(){}})}', U), ['المعلومات الشخصية', 'الاسم', 'أيهم غنيم', 'رقم الاتصال الإضافي', '0944123123'], **kw)
    p.evaluate("()=>{__v('fPassNew','Zx9!kdPq77');__v('fPassConfirm','Zx9!kdPq77')}"); got = act(p, db, '()=>{changePassword({preventDefault(){}})}', 'account.password'); one('كلمة المرور', got, ['تغيير كلمة المرور'], **kw); ok('كلمة المرور: لا تُكتب بالسجل', 'Zx9' not in json.dumps(rows(db), ensure_ascii=False))
    p.evaluate("()=>__v('fEmailNew','new@example.com')"); one('البريد', act(p, db, '()=>{changeEmail({preventDefault(){}})}', 'account.email'), ['new@example.com', 'بعد التحقق'], **kw)
    p.evaluate("()=>{const t=document.getElementById('fStaffMsgPresets');t.value=t.value+'\\nتعال فوراً'}"); one('أزرار الموظفين', act(p, db, '()=>{saveStaffMsgPresets()}', U), ['أزرار رسائل الموظفين', 'أُضيف: تعال فوراً'], **kw)
    one('أعلام المرضى: لونٌ فقط', act(p, db, "()=>{const c=_pfdRows[0].tone;_pfdRows[0].tone=SyDentFlags.TONES.find(t=>t!==c);const o=pfdReadDom;pfdReadDom=()=>{};savePatientFlagDefs().finally(()=>{pfdReadDom=o})}", U), ['أعلام المرضى', 'تغيّر لون «'], **kw); p.wait_for_timeout(200)
    one('أعلام المرضى', act(p, db, "()=>{_pfdRows.pop();const o=pfdReadDom;pfdReadDom=()=>{};savePatientFlagDefs().finally(()=>{pfdReadDom=o})}", U), ['أعلام المرضى', 'حُذف: '], **kw)
    p.evaluate("()=>{editApptType('AT1')}"); p.wait_for_timeout(300); p.evaluate("()=>{document.getElementById('fAtDuration').value='45'}"); got = act(p, db, '()=>{saveApptType()}', 'appointment_type.edit'); one('قالب موعد', got, ['تعديل قالب موعد: فحص', 'المدة', '30', '45'], **kw)
    ok('قالب موعد: لا يدّعي ما لم يتغيّر', got and not [x for x in ('الطبيب', 'الغرفة', 'الأجهزة', 'العلاج:', 'الملاحظات') if x in got[0]['description']], got and got[0]['description']); p.wait_for_timeout(300)
    p.evaluate("()=>{openApptTypeModal()}"); p.wait_for_timeout(200); p.evaluate("()=>{document.getElementById('fAtName').value='قلع';document.getElementById('fAtDuration').value='60'}"); one('قالب موعد جديد', act(p, db, '()=>{saveApptType()}', 'appointment_type.create'), ['إضافة قالب موعد: قلع', '60'], **kw)
    ctx.route('**/rest/v1/clinic_settings*', lambda r: r.fulfill(status=500, content_type='application/json', body='{"message":"x"}') if r.request.method != 'GET' else r.fallback())
    ok('الإعدادات: حفظٌ فشل لا يُسجَّل', act(p, db, '()=>{saveBookingSettings()}', U, wait=700) == []); ok('الإعدادات: صفرُ خطأ JS', not st['errs'], st['errs']); ctx.close()
    # صفحاتٌ أخرى: المحاسبة · الأطباء · الموظفون · قوالب المخبر وواتساب
    db = data(); ctx, p, st = start(b, db, 'accounting.html', wait="()=>typeof saveAccUsdRate==='function'&&currentUser"); p.wait_for_timeout(900)
    p.evaluate("()=>{let e=document.getElementById('accUsdRateInput');if(!e){e=document.createElement('input');e.id='accUsdRateInput';document.body.appendChild(e)}e.value='120'}"); one('سعر الصرف', act(p, db, '()=>{saveAccUsdRate()}', U), ['سعر صرف التقارير', '120'], **kw); ctx.close()
    db = data(); db.t['clinic_doctors'].append({'id': 'D1', 'owner_id': UID, 'name': 'د. لينا', 'is_owner': False, 'is_active': True, 'provider_type': 'doctor', 'share_percent': 40}); ctx, p, st = start(b, db, 'doctors.html', wait="()=>typeof doctors!=='undefined'&&doctors.length&&currentUser")
    p.evaluate("()=>{SyDialog.confirm=async()=>true;if(!doctors.find(d=>d.id==='D1'))doctors.push({id:'D1',name:'د. لينا'})}"); one('المعالج الافتراضي', act(p, db, "()=>{_linkToUser_inner('D1')}", 'doctor.edit'), ['المعالج الافتراضي', 'د. لينا'], **kw); ctx.close()
    db = data(); db.t['clinic_employees'] += [{'id': 'E%d' % i, 'owner_id': UID, 'name': n, 'role': 'secretary', 'is_active': True, 'sort_order': i, 'created_at': '2026-01-0%dT00:00:00Z' % i} for i, n in ((1, 'رنا'), (2, 'سلمى'), (3, 'هدى'))]
    ctx, p, st = start(b, db, 'employees.html', wait="()=>typeof employees!=='undefined'&&employees.length>3"); one('ترتيب الموظفين', act(p, db, "()=>{reorderEmployees('E3','E1')}", 'employee.edit'), ['تغيير ترتيب الموظف: هدى', 'من الموضع 3 إلى 1'], **kw); ctx.close()
    db = data(); ctx, p, st = start(b, db, 'labs.html', wait="()=>typeof allLabs!=='undefined'&&allLabs.length&&typeof labTplSaveCurrent==='function'"); p.evaluate("()=>{SyDialog.confirm=async()=>true;SyDialog.prompt=async()=>'تاج زركون A2';document.getElementById('labOrderShade').value='A2'}")
    one('قالب مخبر', act(p, db, '()=>{labTplSaveCurrent()}', 'template.create'), ['إضافة قالب طلب مخبر: «تاج زركون A2»'], **kw); one('حذف قالب مخبر', act(p, db, '()=>{labTplDeleteSelected()}', 'template.delete'), ['حذف قالب طلب مخبر: «تاج زركون A2»'], **kw); ctx.close()

def net(b):
    db = data(); ctx, p, st = start(b, db, 'labs.html', wait="()=>typeof allLabs!=='undefined'&&allLabs.length&&window.logAudit&&window.SyDentOffline&&SyDentOffline.queueLog"); p.wait_for_timeout(3500)   # بعد رفع الإقلاع
    p.evaluate("()=>{window.__t=[];const o=window.showToast;window.showToast=function(m){__t.push(String(m));return o&&o.apply(this,arguments)}}"); box = lambda: p.evaluate("async()=>(await SyDentOffline._outboxAll()).map(r=>({t:r.table,b:JSON.parse(r.body)}))")
    mine = lambda d: [x for x in rows(db) if x.get('description') == d]; go = lambda d: p.evaluate("d=>logAudit('lab.lab_edit',{entityType:'lab',description:d})", d); up = lambda: p.evaluate('async()=>await SyDentOffline.drain()')
    ctx.route('**/rest/v1/audit_log*', lambda r: r.abort('connectionreset') if r.request.method == 'POST' else r.fallback())
    go('انقطع بعد الحفظ'); q = box(); ok('انقطاعٌ بعد الحفظ: السطرُ بالطابور لا ضائع', len(q) == 1 and q[0]['t'] == 'audit_log' and q[0]['b'].get('id') and q[0]['b'].get('created_at') and not mine('انقطع بعد الحفظ'), q)
    ok('سطرٌ بالطابور: لا يظهر للمستخدم كعمليةٍ معلّقة', p.evaluate("()=>![...document.querySelectorAll('body *')].some(e=>e.children.length===0&&/بانتظار المزامنة/.test(e.textContent)&&getComputedStyle(e).display!=='none'&&e.getBoundingClientRect().width>0)"))
    ctx.unroute('**/rest/v1/audit_log*'); p.wait_for_timeout(1200); up(); m = mine('انقطع بعد الحفظ'); ok('عاد الاتصال: وصل مرةً واحدة بوقته', len(m) == 1 and q and m[0].get('created_at') == q[0]['b']['created_at'] and m[0]['id'] == q[0]['b']['id'] and box() == [], m)
    ok('رفعُ سطر السجل: بلا رسالة «تمت مزامنة»', not [x for x in p.evaluate('()=>__t') if 'مزامنة' in x or 'لم تُرفع' in x], p.evaluate('()=>__t'))
    # وصل السطرُ وضاع الجواب ⇒ إعادةُ الرفع لا تكرّره ولا تتركه فاشلاً
    ctx.route('**/rest/v1/audit_log*', lambda r: r.abort('connectionreset') if r.request.method == 'POST' else r.fallback()); go('ضاع الجواب'); ctx.unroute('**/rest/v1/audit_log*')
    ctx.route('**/rest/v1/audit_log*', lambda r: r.fulfill(status=409, content_type='application/json', body='{"code":"23505","message":"duplicate key value violates unique constraint \\"audit_log_pkey\\"","details":""}') if r.request.method == 'POST' else r.fallback())
    p.wait_for_timeout(1200); d = up(); ok('سطرٌ وصل سابقاً: يُحسب تمّ', box() == [] and d.get('failed') == 0, (box(), d)); ctx.unroute('**/rest/v1/audit_log*')
    # بلا اتصال: الوقتُ وقتُ الفعل لا وقتُ الرفع
    p.evaluate("()=>{Object.defineProperty(navigator,'onLine',{configurable:true,get:()=>false})}"); go('بلا اتصال'); q = box(); p.evaluate("()=>{delete navigator.onLine}"); p.wait_for_timeout(1500); up(); m = mine('بلا اتصال')
    ok('بلا اتصال: يُسجَّل بوقته الحقيقي', len(m) == 1 and q and m[0].get('created_at') == q[0]['b'].get('created_at') and q[0]['b'].get('created_at'), (q, m)); go('متصل'); m = mine('متصل'); ok('متصل: الوقتُ من الخادم', len(m) == 1 and m[0].get('id'), m)
    ok('الشبكة: صفرُ خطأ JS', not st['errs'], st['errs']); ctx.close()

def dash(b):
    db = data(); ctx, p, st = start(b, db, 'index.html', wait="()=>typeof _dashApptsToday!=='undefined'&&_dashApptsToday.length>1&&typeof recordDashApptTime==='function'")
    one('وصل من اللوحة', act(p, db, "()=>recordDashApptTime('A1','arrived_at')", 'appointment.stamp'), ['وصل المريض', NM, '10:00 AM'])
    ok('اللوحة: صفرُ خطأ JS', not st['errs'], st['errs']); ctx.close()

def auth(b):
    db = data(); mark = json.dumps({'uid': UID, 'at': int(time.time() * 1000)})
    ctx, p, st = start(b, db, 'auth.html', ls={'sydent.auth': ''}, wait="()=>typeof noteSignedIn==='function'&&window.SyAudit")
    p.evaluate("()=>{localStorage.removeItem('sydent_login_mark');noteSignedIn({user:{id:'%s'}})}" % UID)
    ok('الدخول: صفحةُ الدخول تترك العلامة', UID in (p.evaluate("()=>localStorage.getItem('sydent_login_mark')") or '')); p.wait_for_timeout(200); ctx.close()
    ctx, p, st = start(b, db, 'labs.html', wait="()=>typeof allLabs!=='undefined'&&allLabs.length&&typeof doLogout==='function'")
    ok('الدخول: بلا دخولٍ جديد لا سطر', not [r for r in rows(db) if r['action_type'] == 'account.login'])
    p.evaluate("m=>localStorage.setItem('sydent_login_mark',m)", mark); p.reload(wait_until='domcontentloaded'); p.wait_for_function("()=>typeof allLabs!=='undefined'&&allLabs.length&&typeof doLogout==='function'"); p.evaluate("()=>{SyDialog.confirm=async()=>true}")
    t0 = time.time()
    while time.time() - t0 < 5 and not [r for r in rows(db) if r['action_type'] == 'account.login']: p.wait_for_timeout(80)
    one('الدخول', [r for r in rows(db) if r['action_type'] == 'account.login'], ['تسجيل دخول', 'Chrome'], patient=False)
    p2 = ctx.new_page(); p2.goto(BASE + 'patients.html', wait_until='domcontentloaded'); p2.wait_for_timeout(2500)
    ok('الدخول: صفحةٌ ثانية لا تعيده', len([r for r in rows(db) if r['action_type'] == 'account.login']) == 1); p2.close()
    seq = []; ctx.on('request', lambda r: seq.append('log' if '/audit_log' in r.url and r.method == 'POST' else 'out' if '/auth/v1/logout' in r.url else '')); p.evaluate('()=>{doLogout()}')
    t0 = time.time()
    while time.time() - t0 < 6 and 'auth.html' not in p.url: p.wait_for_timeout(80)
    one('الخروج', [r for r in rows(db) if r['action_type'] == 'account.logout'], ['تسجيل خروج'], patient=False)
    s = [x for x in seq if x]; ok('الخروج: يُسجَّل قبل إنهاء الجلسة', 'log' in s and ('out' not in s or s.index('log') < s.index('out')), s); ctx.close()

def log(b, looks):
    src = open(os.path.join(ROOT, 'supabase-init.js'), encoding='utf-8').read(); L = dict(re.findall(r"'([a-z_]+\.[a-z_]+)': '([^']+)'", src.split('var AUDIT_LABELS = {')[1].split('};')[0]))
    db = data(); now = time.strftime('%Y-%m-%dT%H:%M:%S+00:00', time.gmtime())
    for i, t in enumerate(L): db.rows('audit_log').append({'id': 'x%03d' % i, 'owner_id': UID, 'employee_id': 'E0', 'employee_name_snapshot': 'أيهم المالك', 'employee_role_snapshot': 'owner', 'action_type': t, 'entity_type': 'x',
        'patient_id': 'P1', 'patient_name_snapshot': NM, 'description': 'تعديل بيانات المريض: سامر خليل — الهاتف: \u20680933000001\u2069 ← \u20680955111222\u2069 · الحساسية: \u2068لا يوجد\u2069 ← \u2068بنسلين\u2069', 'is_alert': False, 'is_archived': False, 'created_at': now})
    for w, h, theme, lang in looks:
        G = 'السجل %d %s %s' % (w, theme, lang); ctx, p, st = start(b, db, 'audit-log.html', w, h, theme, lang, wait="()=>document.querySelectorAll('.log-row').length>=50")
        p.wait_for_timeout(500); tags = p.eval_on_selector_all('.ld-action', 'e=>e.map(x=>x.textContent.trim())')
        ok(G + ': كلُّ نوعٍ باسمه', len(tags) >= 50 and not [t for t in tags if re.search(r'^[a-z_]+\.[a-z_]+$|_', t)], [t for t in tags if '_' in t][:5])
        if lang == 'en':
            opts = p.eval_on_selector_all('#filterAction option', 'e=>e.map(x=>x.textContent.trim())'); ar = [t for t in tags + opts if re.search('[\u0600-\u06ff]', t)]; ok(G + ': الأسماءُ والفلترُ بالإنجليزية', not ar, ar[:6])
        lay = p.evaluate("()=>{const bad=[...document.querySelectorAll('.log-row')].filter(r=>{const b=r.getBoundingClientRect();return [...r.querySelectorAll('.ld-text,.ld-action,.sy-act')].some(e=>{const c=e.getBoundingClientRect();return c.width&&(c.left<b.left-1||c.right>b.right+1)})}).length;return {bad,page:document.documentElement.scrollWidth-innerWidth}}")
        ok(G + ': لا شيء يخرج من سطره', lay['bad'] == 0 and lay['page'] <= 1, lay)
        k = len(db.reads); p.select_option('#filterAction', 'appointment'); p.evaluate('()=>applyFilters()'); p.wait_for_timeout(500); q = [r[1].get('or', '') for r in db.reads[k:] if r[0] == 'audit_log' and r[1].get('or')]
        ok(G + ': فلترُ المواعيد يشمل الحجز والأوقات المحجوزة', q and all('"%s.*"' % x in q[0] for x in ('appointment', 'booking', 'schedule_block')) and 'appointment_type' not in q[0], q[:1])
        if SHOT: p.screenshot(path='%s/log-%d-%s-%s.png' % (SHOT, w, theme, lang))
        ok(G + ': صفرُ خطأ JS', not st['errs'], st['errs']); ctx.close()

PARTS = {'appts': appts, 'card': card, 'labs': labs, 'pats': pats, 'trt': trt, 'inv': inv, 'chart': chart, 'sets': sets, 'net': net, 'dash': dash, 'auth': auth, 'log': lambda b: log(b, [(1366, 768, 'light', 'ar')] if SELF else [(1366, 768, 'light', 'ar'), (1366, 768, 'dark', 'en'), (390, 844, 'dark', 'ar'), (360, 740, 'light', 'en')])}
M = [
    ('appts', 'appointments.html', '  apptAuditDelete(editingId, _wlOrigM);', '  '),
    ('appts', 'appt-time.js', 'if (window.SyAudit && !audited) window.SyAudit.stamp(local,', 'if (0) window.SyAudit.stamp(local,'),
    ('appts', 'appointments.html', "if (_chg) _desc += ' — ' + _chg;", ''),
    ('appts', 'appt-modal.js', 'if (window.logAudit && r.count) {', 'if (0) {'),
    ('appts', 'appt-booking.js', "if (window.logAudit) window.logAudit('booking.reject'", "if (0) window.logAudit('booking.reject'"),
    ('card', 'patient-profile.html', "description: 'تعديل بيانات المريض: ' + name + (_pch ? ' — ' + _pch : ''),", "description: 'تعديل بيانات المريض: ' + name,"),
    ('card', 'pp-clinical.js', "ppLabAudit('lab.delete',", 'void ('),
    ('card', 'pp-appt.js', "if (window.logAudit && savedRow && savedRow.id) {", 'if (0) {'),
    ('labs', 'labs.html', 'if (window.SyAudit) window.SyAudit.labStatus(lo, nx.next', 'if (0) window.SyAudit.labStatus(lo, nx.next'),
    ('pats', 'patients.html', "if (window.logAudit) window.logAudit('patient.recall'", "if (0) window.logAudit('patient.recall'"),
    ('trt', 'treatments.html', "if (d && (!_mv || d > _mv.d))", "if (d)"),
    ('trt', 'treatments.html', "trtAudit('treatment.delete', _t,", "void ('treatment.delete', _t,"),
    ('trt', 'treatments.html', "' — ' + _tCh : ' — حُفظ بلا تغيير')", "'' : '')"),
    ('inv', 'inv-consume.js', "' ×' + fmt(x.deducted)", "' ×' + fmt(x.requested)"),
    ('inv', 'inventory.html', "invAudit('inventory.order_close'", "void ('inventory.order_close'"),
    ('inv', 'appointments.html', 'if (sids[s.id]) {', 'if (false) {'),
    ('inv', 'patient-profile.html', "patientId: patientId, patientName: (patient && patient.name) || '', how: 'جلسة'", "how: 'جلسة'"),
    ('chart', 'pp-modules.js', "finally { done(); if (cl) chartLogEnd(cl, res === 'partial'); }", "finally { done(); }"),
    ('chart', 'pp-modules.js', "try { return await step(); } finally { if (cl) chartLogEnd(cl); }", "return await step();"),
    ('chart', 'pp-dental.js', "if (kind[0] === 'chart.mark' && (sessions", "if (false && (sessions"),
    ('chart', 'pp-dental.js', "finally { window._endWatchInFlight = false; if (_cl) chartLogEnd(_cl); }", "finally { window._endWatchInFlight = false; }"),
    ('chart', 'pp-plan.js', "if (!quiet && window.logAudit)", "if (window.logAudit)"),
    ('sets', 'settings.html', "if (x[0] in next) prev[x[0]] = next[x[0]];", ""),
    ('sets', 'settings.html', "a[k] = x[2] ? x[2](prev[k]) : prev[k];", "a[k] = prev[k];"),
    ('sets', 'labs.html', "window.SyAudit.logTemplate('template.delete'", "void ('template.delete'"),
    ('net', 'supabase-init.js', "if (await window.SyDentOffline.queueLog(row)) return;", ""),
    ('net', 'supabase-init.js', "|| logHasId(rec))) return false;", ")) return false;"),
    ('net', 'supabase-init.js', "window.navigator.onLine === false) row.created_at = at;", "window.navigator.onLine === false) row.zz = undefined;"),
    ('net', 'supabase-init.js', "        else if (r.table !== 'audit_log') pending++;", "        else pending++;"),
    ('chart', 'pp-dental.js', "((partial || _chartLogPartial) ?", "(partial ?"),
    ('dash', 'index.html', 'if (window.SyAudit) window.SyAudit.stamp(row', 'if (0) window.SyAudit.stamp(row'),
    ('auth', 'supabase-init.js', '    try { localStorage.removeItem(LS_LOGIN_MARK); } catch (e) { return; }', '    '),
    ('auth', 'sidebar.js', 'if (window.SyAudit) await window.SyAudit.noteLogout();', ''),
    ('labs', 'supabase-init.js', "if (!emp && getRole() === 'owner') {", 'if (0) {'),
    ('log', 'audit-log.html', "appointment: ['appointment', 'booking', 'schedule_block'],", "appointment: ['appointment'],"),
    ('log', 'audit-log.html', "hasOwnProperty.call(L, t) ? L[t] : (t || '—')", "hasOwnProperty.call(L, t) ? t : (t || '—')"),
]
with sync_playwright() as pw:
    b = pw.chromium.launch(); only = os.environ.get('ONLY')
    if not SELF:
        for k in PARTS:
            if only and k not in only.split(','): continue
            try: PARTS[k](b)
            except Exception as e: F.append(k + ': توقّف — ' + str(e)[:300])
        for f in F: print('FAIL ' + f)
        print(('✅' if not F else '❌') + ' سجلُّ النشاطات بمتصفحٍ حقيقي: %d/%d' % (N[0] - len(F), N[0])); sys.exit(1 if F else 0)
    red = 0
    for part, fn, a, c in M:
        MUT[0] = (fn, a, c); bit = None
        try: PARTS[part](b)
        except Bite as e: bit = str(e)
        except AssertionError as e: print('⛔ ' + str(e)); sys.exit(1)
        except Exception as e: bit = 'timeout: ' + str(e).split('\n')[0][:80]
        if bit: red += 1
        else: print('MUTANT SURVIVED: %s %s' % (fn, a[:60]))
        if os.environ.get('MB_VERBOSE'): print('  %s · %s ⇐ %s' % (fn, a[:40].strip(), bit))
    print(('✅' if red == len(M) else '❌') + ' سجلُّ النشاطات: %d/%d طفرة تعضّ' % (red, len(M))); sys.exit(0 if red == len(M) else 1)
