#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""v1181 (29/12/2026) — طلبُ المخبر المربوطُ بموعدٍ ولم يُسلَّم للمخبر بعد (draft)، بصفحة المواعيد الحقيقية فوق القاعدة الوهمية (e2e/backend.py).
  badge — موعدٌ قادم ⇒ برتقالي · يومُه حلّ ⇒ أحمر · منجز ⇒ برتقالي «أُنجز…» · ملغى ⇒ لا شارة · مسودّةٌ غير مربوطة ⇒ لا شارة ولا تدخل فهرس المريض ·
          مسودّةٌ مع عملٍ جاهز ⇒ التنبيهُ يسبق «جاهز» · مُرسَلٌ بعيد ⇒ كما كان (لا شارة) · الشارةُ مرسومةٌ بالقائمة
  modal — نافذةُ الموعد تعرض الطلب «لم تُسلَّم للمخبر بعد»
  done  — إكمالُ الموعد: المسودّةُ لا تُقلب «تم التركيب» (لا تسليمَ يُختلق) والرسالةُ تنبّه · نافذةُ «خرج» لا تُفتح لمسودّةٍ وحدها
  looks — هاتف داكن إنجليزي: العناوينُ مترجمة وبلا أخطاء JS
--self-test: كلُّ طفرةٍ (ملفٌّ يُخدَّم معدَّلاً) يجب أن تُسقط سيناريو."""
import os, sys, time, datetime
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'e2e'))
try:
    from playwright.sync_api import sync_playwright
except ImportError:
    print('⏭️  playwright غير مثبت — تخطّي مثبت المخبر غير المُسلَّم بالمواعيد'); sys.exit(0)
from backend import *
SELF = '--self-test' in sys.argv
PORT = 8911 + (1 if SELF else 0)
serve(PORT)
BASE = 'http://127.0.0.1:%d/' % PORT
FAILS, N, MUT = [], [0], {}
class Bite(Exception): pass
def ok(tag, c, info=''):
    N[0] += 1
    if not c:
        FAILS.append(tag + (' — ' + str(info)[:300] if info != '' else ''))
        if SELF: raise Bite(tag)
D = lambda k: (datetime.date.today() + datetime.timedelta(days=k)).isoformat()
TODAY = D(0)

def mk_db():
    db = base_db()
    for r in db.t['treatments']:
        for k in ('root_post', 'denture_svc', 'multi_visit', 'pulpotomy'): r.setdefault(k, None)
        r.setdefault('accepts_units', False)
    db.t['patients'].append({'id': 'P2', 'doctor_id': UID, 'name': 'ليلى حداد', 'phone': '0933000002', 'gender': 'أنثى', 'created_at': '2026-11-01T10:00:00Z'})
    ap = lambda aid, day, t, status='confirmed', pid='P1': {'id': aid, 'doctor_id': UID, 'patient_id': pid, 'patient_name': 'سامر خليل' if pid == 'P1' else 'ليلى حداد', 'date': day, 'time': t,
        'duration': 30, 'status': status, 'is_planned': False, 'provider_id': 'D0', 'type': 'تركيب', 'notes': None, 'arrived_at': None, 'seated_at': None, 'dismissed_at': None, 'created_at': TODAY + 'T08:00:00Z'}
    db.t['appointments'] = [ap('A_FUT', D(5), '10:00'), ap('A_TODAY', TODAY, '11:00'), ap('A_DONE', D(-1), '10:00', 'completed'), ap('A_CANC', D(4), '10:00', 'cancelled'),
                            ap('A_P2', D(5), '12:00', pid='P2'), ap('A_SENT', D(20), '10:00'), ap('A_MIX', D(6), '10:00')]
    lo = lambda i, status, appt, pid='P1': {'id': i, 'doctor_id': UID, 'patient_id': pid, 'session_id': None, 'appointment_id': appt, 'lab_id': 'L1', 'lab_name': 'مخبر الشام', 'work_type': 'تاج زركون',
        'status': status, 'stages': None, 'stage_idx': None, 'tooth_num': '24', 'cost': 100000, 'currency': 'SYP', 'date_sent': None if status == 'draft' else D(-3), 'date_due': None, 'created_at': D(-3) + 'T10:00:00Z'}
    db.t['labs'] = [{'id': 'L1', 'doctor_id': UID, 'name': 'مخبر الشام', 'is_active': True}]
    db.t['lab_orders'] = [lo('O_FUT', 'draft', 'A_FUT'), lo('O_TODAY', 'draft', 'A_TODAY'), lo('O_DONE', 'draft', 'A_DONE'), lo('O_CANC', 'draft', 'A_CANC'),
                          lo('O_P2', 'draft', None, 'P2'), lo('O_SENT', 'sent', 'A_SENT'), lo('O_MIXa', 'checked', 'A_MIX'), lo('O_MIXb', 'draft', 'A_MIX')]
    db.t['ledger_sessions'] = [{'id': 'S1', 'doctor_id': UID, 'patient_id': 'P1', 'appointment_id': 'A_TODAY', 'type': 'تاج زركون', 'description': 'تاج زركون', 'cost': 0, 'currency': 'SYP',
        'date': TODAY, 'status': 'planned', 'tooth_num': '24', 'surface': None, 'quadrant': None, 'arch': None, 'provider_id': 'D0', 'notes': None, 'treatment_key': None,
        'parent_id': None, 'plan_option': None, 'followup_state': None, 'created_at': TODAY + 'T09:00:00Z'}]
    db.t['teeth_status'] = []
    db.rpc['realloc_patient_splits'] = []
    return db

def page(b, db, w=1366, h=768, theme='light', lang='ar'):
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
    p = ctx.new_page(); p.set_default_timeout(20000); errs = []
    p.on('pageerror', lambda e: errs.append(str(e)[:300]))
    p.goto(BASE + 'appointments.html', wait_until='domcontentloaded')
    p.wait_for_function("typeof getApptLabBadge==='function' && typeof appointments!=='undefined' && appointments.length>=7 && typeof sessionsByAppt!=='undefined' && (sessionsByAppt['A_TODAY']||[]).length===1", timeout=30000)
    p.wait_for_timeout(800)
    return ctx, p, errs
BADGES = """()=>{var o={}; appointments.forEach(function(a){var b=getApptLabBadge(a); o[a.id]=b?{tone:b.tone,icon:b.icon,title:b.title,color:b.color}:null;});
  o.__p2=Object.keys(labOrdersByPatient).length; o.__idx=Object.keys(labOrdersByAppt).sort(); return o;}"""

def badge(b):
    ctx, p, errs = page(b, mk_db()); s = p.evaluate(BADGES)
    ok('badge: a coming appointment with an unsent linked order ⇒ orange 📝', s['A_FUT'] and s['A_FUT']['tone'] == 'orange' and s['A_FUT']['icon'] == '📝' and s['A_FUT']['title'] == 'طلب المخبر المرتبط بهذا الموعد لم يُسلَّم للمخبر بعد', s['A_FUT'])
    ok('badge: on the appointment day ⇒ red', s['A_TODAY'] and s['A_TODAY']['tone'] == 'red' and 'حلّ يوم الموعد' in s['A_TODAY']['title'], s['A_TODAY'])
    ok('badge: a completed appointment keeps the alert, orange', s['A_DONE'] and s['A_DONE']['tone'] == 'orange' and s['A_DONE']['title'].startswith('أُنجز الموعد'), s['A_DONE'])
    ok('badge: a cancelled appointment has none', s['A_CANC'] is None, s['A_CANC'])
    ok('badge: an unlinked unsent order never marks the patient\'s appointments, nor enters the patient index', s['A_P2'] is None and s['__p2'] == 0, (s['A_P2'], s['__p2']))
    ok('badge: a far sent order is as before (no badge)', s['A_SENT'] is None, s['A_SENT'])
    ok('badge: unsent beats «ready» of another order on the same appointment', s['A_MIX'] and s['A_MIX']['icon'] == '📝' and s['A_MIX']['tone'] == 'orange', s['A_MIX'])
    ok('badge: drawn on the page', p.evaluate("()=>[...document.querySelectorAll('[title]')].some(x=>x.getAttribute('title').indexOf('لم يُسجَّل تسليمه')>-1 && x.textContent.indexOf('📝')>-1 && x.offsetParent)"))
    ok('badge: no JS error', not errs, errs[:3]); ctx.close()

def modal(b):
    ctx, p, errs = page(b, mk_db())
    p.evaluate("editAppt('A_FUT')"); p.wait_for_function("(function(){var s=document.getElementById('apptLabSection');return !!s && s.style.display!=='none' && document.getElementById('apptLabList').innerText.length>5})()")
    t = p.evaluate("document.getElementById('apptLabList').innerText")
    ok('modal: the appointment window lists the order as «لم تُسلَّم للمخبر بعد»', 'لم تُسلَّم للمخبر بعد' in t and 'تاج زركون' in t, t)
    ok('modal: no JS error', not errs, errs[:3]); ctx.close()

def done(b):
    db = mk_db(); ctx, p, errs = page(b, db)
    toasts = p.evaluate("()=>{window.__toasts=[]; var f=window.showToast; window.showToast=function(m){window.__toasts.push(String(m)); return f.apply(this, arguments);}; return 1;}")
    ok('done: «خرج» with only an unsent order and a planned session still opens the usual window, labs section hidden',
       p.evaluate("()=>{openDismissedCompleteModal('A_TODAY'); var s=document.getElementById('dcmLabsSection'); return !!s && s.style.display==='none';}"))
    p.evaluate("()=>{var m=document.getElementById('dismissedCompleteModal'); if(m) m.classList.remove('open');}")
    p.evaluate("()=>{setTimeout(function(){ completeApptWithProcedures('A_TODAY'); }, 0)}")
    p.wait_for_selector('.sy-dialog.open .btn-sy-ok'); p.click('.sy-dialog.open .btn-sy-ok')
    until = time.time() + 15
    while time.time() < until and next(x for x in db.rows('appointments') if x['id'] == 'A_TODAY')['status'] != 'completed': p.wait_for_timeout(150)
    p.wait_for_timeout(600)
    o = next(x for x in db.rows('lab_orders') if x['id'] == 'O_TODAY'); ts = p.evaluate("window.__toasts")
    ok('done: the appointment completes', next(x for x in db.rows('appointments') if x['id'] == 'A_TODAY')['status'] == 'completed')
    ok('done: the unsent order is not turned «fitted» — no handover is invented', o['status'] == 'draft' and not o.get('date_sent') and not o.get('date_delivered'), o)
    ok('done: the message says the linked order was never marked as sent', any('تم إكمال 1 علاج' in x and '📝 طلب مخبر مربوط لم يُسجَّل تسليمه للمخبر' in x for x in ts), ts)
    ok('done: no JS error', not errs, errs[:3]); ctx.close()

def looks(b):
    ctx, p, errs = page(b, mk_db(), 390, 844, 'dark', 'en'); p.click('#btnList'); p.wait_for_timeout(900)   # الهاتف يفتح على الشهر (نقاط) — الشارةُ بعرضَي «يوم» و«القادمة»
    ts = p.evaluate("()=>[...document.querySelectorAll('[title]')].filter(x=>x.textContent.indexOf('📝')>-1 && x.offsetParent).map(x=>x.getAttribute('title'))")
    ok('phone-dark-en: the badges show in the «upcoming» list, titles in English', len(ts) >= 3 and any('not been handed to the lab yet' in x for x in ts) and any('never marked as sent' in x for x in ts) and not any('المخبر' in x for x in ts), ts)
    ok('phone-dark-en: each badge stays inside the screen', p.evaluate("()=>[...document.querySelectorAll('[title]')].filter(x=>x.textContent.indexOf('📝')>-1 && x.offsetParent).every(x=>{var r=x.getBoundingClientRect(); return r.left>=0 && r.right<=innerWidth+1 && r.width>0;})"))
    ok('phone-dark-en: no page overflow', p.evaluate("document.documentElement.scrollWidth<=window.innerWidth+1"))
    ok('phone-dark-en: no JS error', not errs, errs[:3]); ctx.close()

MUTANTS = [
    ('appointments.html', ".in('status', ['draft','sent','received','checked']));   /* v1181", ".in('status', ['sent','received','checked']));   /* v1181"),
    ('appointments.html', "if (o.status === 'draft' && !o.appointment_id) return;", ""),
    ('appointments.html', "if (o.status === 'draft') { if (linkedDirectly) hasUnsent = true; return; }", "if (o.status === 'draft') { return; }"),
    ('appointments.html', "if (hasUnsent && ['cancelled', 'broken', 'no_show'].indexOf(appt.status) === -1) {", "if (hasUnsent) {"),
    ('appointments.html', "var _unDone = appt.status === 'completed', _unDue", "var _unDone = false, _unDue"),
    ('appointments.html', "_unDue = apptDate <= dateStr(new Date());", "_unDue = false;"),
    ('appointments.html', "if (_isFullSet && _labUnsentN) parts.push(", "if (false) parts.push("),
    ('appt-modal.js', "if (o.status === 'draft')    { statusAr = 'لم تُسلَّم للمخبر بعد';", "if (false)    { statusAr = 'لم تُسلَّم للمخبر بعد';"),
]
with sync_playwright() as pw:
    b = pw.chromium.launch()
    if not SELF:
        badge(b); modal(b); done(b); looks(b)
        for f in FAILS: print('FAIL ' + f)
        print(('✅' if not FAILS else '❌') + ' appt-unsent: %d/%d على الصفحات الحقيقية' % (N[0] - len(FAILS), N[0]))
        b.close(); sys.exit(1 if FAILS else 0)
    bit = 0
    for f, a, r in MUTANTS:
        if a not in open(os.path.join(ROOT, f), encoding='utf-8').read(): print('❌ طفرةٌ بلا مرساة: ' + f + ' :: ' + a[:60]); continue
        MUT.clear(); MUT[f] = (a, r); FAILS.clear()
        try: badge(b); modal(b); done(b)
        except Bite: pass
        except Exception as e: print('⚠️ ' + str(e)[:200]); FAILS.append('exception')
        if FAILS: bit += 1
        else: print('❌ طفرةٌ لم تعضّ: ' + f + ' :: ' + a[:60])
    b.close()
    print(('✅' if bit == len(MUTANTS) else '❌') + ' appt-unsent --self-test: %d/%d طفرات تعضّ' % (bit, len(MUTANTS)))
    sys.exit(0 if bit == len(MUTANTS) else 1)
