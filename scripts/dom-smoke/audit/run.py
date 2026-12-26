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
    p.evaluate("()=>editAppt('A3')"); p.wait_for_timeout(600); one('فصل علاج', act(p, db, "()=>unlinkSessionFromAppt('S1')", 'session.edit'), ['فصل علاج', 'حشوة كومبوزت'])
    p.evaluate("()=>{const s=document.getElementById('addPlannedSelect');s.innerHTML='<option value=\"S1\">حشوة كومبوزت — السن 36</option>';s.value='S1'}")
    one('ربط علاج', act(p, db, '()=>attachPlannedToAppt()', 'session.edit'), ['ربط علاج بالموعد', 'حشوة كومبوزت']); p.evaluate('()=>closeModal()')
    k = len(rows(db)); p.evaluate("()=>{openDismissedCompleteModal('A4');return dismissedSkipComplete()}"); p.wait_for_timeout(500); new = rows(db)[k:]
    one('خرج بلا إكمال', [r for r in new if r['action_type'] == 'appointment.stamp'], ['خرج المريض'])
    one('خرج: فصلُ ما لم يُنجز', [r for r in new if r['action_type'] == 'session.edit'], ['فصل 1 علاج مخطّط'])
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
    one('رسالة', act(p, db, "()=>ppMsgLog('free','مرحبا','963933000001')", 'message.send'), ['واتساب', 'رسالة حرة', NM])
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

PARTS = {'appts': appts, 'card': card, 'labs': labs, 'pats': pats, 'trt': trt, 'inv': inv, 'dash': dash, 'auth': auth, 'log': lambda b: log(b, [(1366, 768, 'light', 'ar')] if SELF else [(1366, 768, 'light', 'ar'), (1366, 768, 'dark', 'en'), (390, 844, 'dark', 'ar'), (360, 740, 'light', 'en')])}
M = [
    ('appts', 'appointments.html', '  apptAuditDelete(editingId, _wlOrigM);', '  '),
    ('appts', 'appt-time.js', 'if (window.SyAudit) window.SyAudit.stamp(local,', 'if (0) window.SyAudit.stamp(local,'),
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
            if not only or k in only.split(','): PARTS[k](b)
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
