#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""M272 — الحجز الإلكتروني بالخدمات على الصفحات الحقيقية بمتصفحٍ حقيقي (خادمُ الذاكرة من e2e/backend.py).
  book     — صفحة الحجز: الخدمات ثم الطبيب («أي طبيب متاح» أو طبيبٌ بعينه) ثم الأيام التي فيها وقت ثم الأوقات ·
             الطلب يحمل الخدمة والطبيب · «حُجز للتو» يجلب الأوقات من جديد ويُبقي الاسم والهاتف · طبيبٌ واحد ⇒ لا خطوة طبيب ·
             «المريض يختار الطبيب» مطفأ ⇒ لا خطوة طبيب ولا يُرسل طبيب · بلا خدمات ⇒ الصفحة القديمة حرفياً
             (أوقاتٌ مشغولة · الطلب بستة مفاتيح) · فشلُ نداء الخدمات ⇒ الصفحة القديمة · لا تمرير أفقي · أهدافُ لمس ≥44.
  settings — نافذة القالب: «يظهر بصفحة الحجز» وأطباؤه (أطباء الأسنان وحدهم) · تنبيهُ المدة خارج 10–240 · الحفظ يكتب
             الحقلين · طبيبٌ محفوظٌ لم يعد بالقائمة لا يُمحى · شارةُ «🌐 بالحجز» بالقائمة · ملخّصُ الخدمات ببطاقة الحجز ·
             «المريض يختار الطبيب» يُحفظ · الإنجليزية.
  appts    — تبويب طلبات الحجز: سطرُ الخدمة والمدة والطبيب و«(أي طبيب)» · «تأكيد» يفتح نافذة الموعد بالقالب والطبيب
             والمدة والوقت وملاحظة الخدمة · الإنجليزية.
حاسوب/هاتف × فاتح/داكن × عربي/إنجليزي. --self-test: كلُّ طفرةٍ (ملفٌّ يُخدَّم معدَّلاً) يجب أن تُسقط توكيداً."""
import sys, os, json, re, datetime
HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.join(HERE, '..', 'e2e'))
try:
    from playwright.sync_api import sync_playwright
except ImportError:
    print('⏭️  playwright غير مثبت — تخطّي مثبت الحجز بالخدمات'); sys.exit(0)
from backend import *
SELF = '--self-test' in sys.argv
PORT = 8892 + (1 if SELF else 0); serve(PORT); BASE = 'http://127.0.0.1:%d/' % PORT
MUT = {}
res = []
def opened(p):   # the window focuses the name field 50 ms after opening: typing before that lands in the name (seen on a slow runner, 02/01/2027)
    p.wait_for_selector('#apptTypeModal.open'); p.wait_for_function("document.activeElement && document.activeElement.id === 'fAtName'", timeout=8000)

def ok(t, c, info=''): res.append((bool(c), t, str(info)[:300]))
AR = re.compile('[؀-ۿ]')
try:
    from zoneinfo import ZoneInfo
    TODAY = datetime.datetime.now(ZoneInfo('Asia/Damascus')).date()
except Exception:
    TODAY = datetime.date.today()
# 29/12/2026: السيناريو يحجز بعد يومين وبعد ثلاثة من شهرٍ واحدٍ معروض، فكان يحمرّ آخر ثلاثة أيامٍ من كل شهر (على main أيضاً).
# آخرَ الشهر يُرجَع «اليوم» خمسة أيام — هنا وبساعة الصفحة معاً (page). BKS_TODAY=YYYY-MM-DD يجرّب يوماً بعينه.
_REAL = TODAY
if os.environ.get('BKS_TODAY'): TODAY = datetime.date.fromisoformat(os.environ['BKS_TODAY'])
if (TODAY + datetime.timedelta(days=3)).month != TODAY.month: TODAY -= datetime.timedelta(days=5)
CLOCK_SHIFT_MS = (TODAY - _REAL).days * 86400000
CLOCK_JS = '(()=>{const D=Date,S=%d;class T extends D{constructor(...a){a.length?super(...a):super(D.now()+S);}static now(){return D.now()+S;}}window.Date=T;})()' % CLOCK_SHIFT_MS
def day(n): return (TODAY + datetime.timedelta(days=n)).isoformat()
T1, T2, T3 = 'a1a1a1a1-0000-4000-8000-000000000001', 'a1a1a1a1-0000-4000-8000-000000000002', 'a1a1a1a1-0000-4000-8000-000000000003'
D2, A3 = 'b2b2b2b2-0000-4000-8000-000000000002', 'b2b2b2b2-0000-4000-8000-000000000003'

def page(b, db, url, w, h, theme='light', lang='ar'):
    ctx = context(b, db, w, h, theme, lang)
    if CLOCK_SHIFT_MS: ctx.add_init_script(CLOCK_JS)
    def serve_mut(rt):
        name = rt.request.url.split('?')[0].split('/')[-1]
        if name in MUT:
            s = open(os.path.join(ROOT, name), encoding='utf-8').read(); a, r = MUT[name]
            if a not in s: raise RuntimeError('طفرةٌ بلا مرساة: ' + name)
            ct = 'text/html; charset=utf-8' if name.endswith('.html') else 'application/javascript; charset=utf-8'
            return rt.fulfill(status=200, content_type=ct, body=s.replace(a, r))
        return rt.fallback()
    ctx.route('http://127.0.0.1:%d/**' % PORT, serve_mut)
    p = ctx.new_page(); p.set_default_timeout(20000); errs = []
    p.on('pageerror', lambda e: errs.append(str(e)[:300]))
    p.goto(BASE + url, wait_until='domcontentloaded')
    return ctx, p, errs

# ── صفحة الحجز: أبوابٌ مجهولةٌ بالذاكرة ──────────────────────────────────────────
def book_db(services=True, choose=True, one_doc=False, svc_fail=False):
    db = base_db()
    db.rpc['booking_clinic_info'] = [{'clinic_name': 'مركز النور', 'clinic_phone': '0933123456', 'slot_minutes': 30, 'work_days': '0,1,2,3,4,5,6',
                                       'work_start': '10:00:00', 'work_end': '18:00:00', 'max_days_ahead': 14, 'booking_note': None}]
    db.rpc['booking_brand'] = None
    docs = [{'id': 'D0', 'name': 'د. أيهم'}] if one_doc else [{'id': 'D0', 'name': 'د. أيهم'}, {'id': D2, 'name': 'د. سارة'}]
    if svc_fail: db.rpc['booking_services'] = {'__error__': 'boom'}
    else:
        db.rpc['booking_services'] = {'choose_doctor': choose, 'services': ([
            {'id': T1, 'name': 'فيلر شفاه', 'dur': 45, 'doctors': docs if choose else []},
            {'id': T2, 'name': 'بوتوكس', 'dur': 30, 'doctors': [docs[-1]] if choose else []}] if services else [])}
    taken = {'n': 0}
    def slots(a):   # D0: يوم +2 الساعة 10:00 و10:30 · د. سارة: يوم +3 الساعة 12:00 · «أي طبيب» = الاتحاد · بعد «حُجز للتو» يسقط 10:00
        m = {'D0': [(day(2), '10:00:00'), (day(2), '10:30:00')], D2: [(day(3), '12:00:00')]}
        pv = a.get('p_provider'); keys = [pv] if pv else list(m)
        out = sorted(set(x for k in keys for x in m.get(k, [])))
        if taken['n']: out = [x for x in out if x != (day(2), '10:00:00')]
        return [{'d': d, 't': t} for d, t in out]
    db.rpc['booking_service_slots'] = slots
    db.rpc['booking_busy_slots'] = [{'d': day(2), 't': '10:00:00', 'dur': 30}]
    db.taken = taken
    def create(a):
        if a.get('p_type') and a.get('p_time') == '10:00' and taken.get('arm'):
            taken['arm'] = False; taken['n'] = 1
            return {'__error__': 'slot_taken'}
        return 'c0c0c0c0-0000-4000-8000-000000000001'
    db.rpc['booking_create_request'] = create
    return db
def creates(db): return [a for n, a in db.rpc_calls if n == 'booking_create_request']
def calls(db, n): return [a for k, a in db.rpc_calls if k == n]

def wait_txt(p, sel, txt, ms=8000):
    try: p.wait_for_function("([s,t])=>{var e=document.querySelector(s);return !!e && e.innerText.indexOf(t)>-1}", arg=[sel, txt], timeout=ms); return True
    except Exception: return False

def sc_book(b):
    for w, h in ((1366, 768), (390, 844)):
        T = 'book[%d]' % w
        db = book_db(); ctx, p, errs = page(b, db, 'book.html?c=' + UID, w, h)
        p.wait_for_selector('.svc')
        st = p.evaluate("""()=>({svc: document.querySelectorAll('.svc').length, cal: getComputedStyle(document.getElementById('calCard')).display,
            first: document.querySelector('.svc').innerText, small: [].filter.call(document.querySelectorAll('.svc'), e=>e.getBoundingClientRect().height<44).length,
            busy: calls_busy()}); function calls_busy(){return 0}""")
        ok(T + ' services first; calendar waits for a choice; cards ≥44px', st['svc'] == 2 and st['cal'] == 'none' and 'فيلر شفاه' in st['first'] and '45 دقيقة' in st['first'] and st['small'] == 0, st)
        ok(T + ' service mode does not load the clinic-wide busy grid', not calls(db, 'booking_busy_slots'), calls(db, 'booking_busy_slots'))
        p.click('.svc >> nth=0'); p.wait_for_selector('.doc')
        st = p.evaluate("()=>({docs: [].map.call(document.querySelectorAll('.doc'), e=>e.innerText), cal: getComputedStyle(document.getElementById('calCard')).display, sel: document.querySelector('.svc.sel') && document.querySelector('.svc.sel').getAttribute('aria-pressed'), small: [].filter.call(document.querySelectorAll('.doc'), e=>e.getBoundingClientRect().height<44).length})")
        ok(T + ' two doctors ⇒ «any available» + each doctor; calendar still waits', st['docs'] == ['أي طبيب متاح', 'د. أيهم', 'د. سارة'] and st['cal'] == 'none' and st['sel'] == 'true' and st['small'] == 0, st)
        p.click('.doc >> nth=0'); p.wait_for_selector('.cal-cell.ok')
        sl = calls(db, 'booking_service_slots')[-1]
        ok(T + ' «any» asks the server with no doctor, for the whole window', sl.get('p_type') == T1 and sl.get('p_provider') is None and sl.get('p_from') == TODAY.isoformat() and sl.get('p_to') == day(14), sl)
        okd = p.evaluate("()=>[].map.call(document.querySelectorAll('.cal-cell.ok'), e=>e.textContent)")
        ok(T + ' only days with a free time are bookable', sorted(okd) == sorted([str(int(day(2)[8:])), str(int(day(3)[8:]))]) or len(okd) == 2, okd)
        # a specific doctor narrows the days
        p.click('.doc >> nth=2'); p.wait_for_function("document.querySelectorAll('.cal-cell.ok').length === 1")
        ok(T + ' picking a doctor re-asks the server for that doctor', calls(db, 'booking_service_slots')[-1].get('p_provider') == D2)
        p.click('.doc >> nth=1'); p.wait_for_function("document.querySelectorAll('.cal-cell.ok').length === 1")
        p.click('.cal-cell.ok'); p.wait_for_selector('.slot')
        sl = p.evaluate("()=>[].map.call(document.querySelectorAll('.slot'), e=>e.textContent + (e.classList.contains('busy')?'(busy)':''))")
        ok(T + ' the day shows the server\'s times only (no crossed-out times)', sl == ['10:00 ص', '10:30 ص'], sl)
        p.click('.slot >> nth=0')
        line = p.inner_text('#chosenLine')
        ok(T + ' the summary names the service and the doctor', 'فيلر شفاه' in line and 'د. أيهم' in line and '10:00' in line, line)
        p.fill('#bName', 'ليلى حسن'); p.fill('#bPhone', '٠٩٣٣١١١٢٢٢')
        db.taken['arm'] = True
        p.click('#bGo'); p.wait_for_function("document.getElementById('bErr').style.display==='block'")
        st = p.evaluate("()=>({err: document.getElementById('bErr').innerText, name: document.getElementById('bName').value, slots: [].map.call(document.querySelectorAll('.slot'), e=>e.textContent), form: getComputedStyle(document.getElementById('formCard')).display})")
        ok(T + ' «taken just now»: times re-fetched, the name and phone stay', 'حُجز هذا الوقت للتو' in st['err'] and st['name'] == 'ليلى حسن' and st['slots'] == ['10:30 ص'] and st['form'] == 'block', st)
        p.click('.slot >> nth=0'); p.click('#bGo'); p.wait_for_selector('text=تم استلام طلبك')
        a = creates(db)[-1]
        ok(T + ' the request carries the service, the doctor and the Latin phone', a.get('p_type') == T1 and a.get('p_provider') == 'D0' and a.get('p_time') == '10:30' and a.get('p_date') == day(2) and a.get('p_phone') == '0933111222', a)
        done = p.inner_text('#app')
        ok(T + ' success repeats service · doctor · day · time', 'فيلر شفاه' in done and 'د. أيهم' in done and '10:30' in done, done[:200])
        ok(T + ' no horizontal scroll', p.evaluate("document.documentElement.scrollWidth <= innerWidth + 1"))
        p.click('text=حجز موعد آخر'); p.wait_for_selector('.svc')
        ok(T + ' «book another» starts again from the services', p.evaluate("document.querySelectorAll('.svc.sel').length === 0 && getComputedStyle(document.getElementById('calCard')).display === 'none'"))
        # «any» sends no doctor
        p.click('.svc >> nth=0'); p.wait_for_selector('.doc'); p.click('.doc >> nth=0'); p.wait_for_selector('.cal-cell.ok')
        p.click('.cal-cell.ok >> nth=1'); p.wait_for_selector('.slot'); p.click('.slot >> nth=0')
        ok(T + ' «any» shows in the summary', 'أي طبيب متاح' in p.inner_text('#chosenLine'))
        p.fill('#bName', 'سامر'); p.fill('#bPhone', '0944000111'); p.click('#bGo'); p.wait_for_selector('text=تم استلام طلبك')
        a = creates(db)[-1]
        ok(T + ' «any» request has the service and a null doctor', a.get('p_type') == T1 and 'p_provider' in a and a.get('p_provider') is None and a.get('p_date') == day(3), a)
        # one-doctor service: no doctor step, the doctor named in the summary
        p.click('text=حجز موعد آخر'); p.wait_for_selector('.svc'); p.click('.svc >> nth=1'); p.wait_for_selector('.cal-cell.ok')
        ok(T + ' a one-doctor service skips the doctor step', p.locator('.doc').count() == 0 and calls(db, 'booking_service_slots')[-1].get('p_type') == T2)
        ok(T + ' no page errors', not errs, errs); ctx.close()
    # «patient picks the doctor» off
    db = book_db(choose=False); ctx, p, errs = page(b, db, 'book.html?c=' + UID, 390, 844)
    p.wait_for_selector('.svc'); p.click('.svc >> nth=0'); p.wait_for_selector('.cal-cell.ok')
    p.click('.cal-cell.ok >> nth=0'); p.wait_for_selector('.slot'); p.click('.slot >> nth=0'); p.fill('#bName', 'هبة'); p.fill('#bPhone', '0933222333'); p.click('#bGo'); p.wait_for_selector('text=تم استلام طلبك')
    a = creates(db)[-1]
    ok('book[choose off] no doctor step and no doctor sent', p.locator('.doc').count() == 0 and a.get('p_type') == T1 and a.get('p_provider') is None, a)
    ok('book[choose off] no page errors', not errs, errs); ctx.close()
    # no services ⇒ the old page, byte for byte in behaviour
    for svc_fail in (False, True):
        T = 'book[legacy%s]' % (' · services call fails' if svc_fail else '')
        db = book_db(services=False, svc_fail=svc_fail); ctx, p, errs = page(b, db, 'book.html?c=' + UID, 390, 844)
        p.wait_for_selector('.cal-cell.ok')
        st = p.evaluate("()=>({svc: document.querySelectorAll('.svc').length, title: document.querySelector('.step-title').innerText})")
        ok(T + ' no service step; «choose the day» is step 1; the busy grid is loaded', st['svc'] == 0 and st['title'].startswith('1') and 'اختر اليوم' in st['title'] and calls(db, 'booking_busy_slots'), st)
        k = day(2)
        p.evaluate("(k)=>{var ds=buildDays();for(var i=0;i<ds.length;i++)if(ds[i].key===k){pickDay(k,ds[i].offset);return}}", k)
        p.wait_for_selector('.slot')
        busy = p.evaluate("()=>[].map.call(document.querySelectorAll('.slot.busy'), e=>e.textContent)")
        ok(T + ' the grid is the clinic grid with the busy time crossed out', busy == ['10:00 ص'] and p.locator('.slot').count() == 16, busy)
        p.click('.slot:not(.busy) >> nth=0'); p.fill('#bName', 'قديم'); p.fill('#bPhone', '0933444555'); p.click('#bGo'); p.wait_for_selector('text=تم استلام طلبك')
        a = creates(db)[-1]
        ok(T + ' the request is the old six keys exactly', sorted(a) == sorted(['p_clinic', 'p_name', 'p_phone', 'p_date', 'p_time', 'p_note']), a)
        ok(T + ' no page errors', not errs, errs); ctx.close()

# ── الإعدادات ───────────────────────────────────────────────────────────────
def settings_db():
    db = base_db()
    db.t['clinic_settings'][0].update({'booking_enabled': True, 'booking_max_days_ahead': 30, 'booking_choose_doctor': True, 'booking_from': None, 'booking_to': None, 'work_hours': None})
    db.t['clinic_doctors'] += [{'id': D2, 'owner_id': UID, 'name': 'د. سارة', 'is_owner': False, 'is_active': True, 'provider_type': 'doctor', 'color': '#e11d48'},
                               {'id': A3, 'owner_id': UID, 'name': 'مساعدة الكرسي', 'is_owner': False, 'is_active': True, 'provider_type': 'assistant', 'color': '#64748b'}]
    db.t['appointment_types'] = [
        {'id': T1, 'doctor_id': UID, 'name': 'فيلر شفاه', 'default_duration_min': 45, 'is_active': True, 'sort_order': 1, 'online_bookable': True, 'online_provider_ids': [D2, 'gone-doctor'], 'created_at': '2026-12-01T10:00:00Z'},
        {'id': T2, 'doctor_id': UID, 'name': 'تنظيف', 'default_duration_min': 30, 'is_active': True, 'sort_order': 2, 'online_bookable': False, 'online_provider_ids': None, 'created_at': '2026-12-01T10:00:00Z'}]
    return db
def sc_settings(b):
    for w, h, theme, lang in ((1366, 768, 'light', 'ar'), (390, 844, 'dark', 'ar'), (1366, 768, 'dark', 'en')):
        T = 'settings[%d %s %s]' % (w, theme, lang)
        db = settings_db(); ctx, p, errs = page(b, db, 'settings.html#apptTypes', w, h, theme, lang)
        p.wait_for_function("document.querySelectorAll('#apptTypesList [data-tid]').length === 2", timeout=30000); p.wait_for_timeout(300)
        p.evaluate("(function(){window.__toasts=[];var o=window.showToast;window.showToast=function(m){window.__toasts.push(String(m));return o&&o.apply(this,arguments);};})()")
        card = p.evaluate("(id)=>document.querySelector('#apptTypesList [data-tid=\"'+id+'\"]').innerText", T1)
        badge = 'Online: د. سارة' if lang == 'en' else 'بالحجز: د. سارة'
        ok(T + ' the list marks the online template with its doctor', badge in card and 'gone-doctor' not in card, card)
        other = p.evaluate("(id)=>document.querySelector('#apptTypesList [data-tid=\"'+id+'\"]').innerText", T2)
        ok(T + ' a template not on the page has no badge', '🌐' not in other, other)
        p.evaluate("(id)=>editApptType(id)", T2); opened(p)
        st = p.evaluate("()=>({on: document.getElementById('fAtOnline').checked, more: document.getElementById('fAtOnlineMore').hidden})")
        ok(T + ' an offline template opens unticked, doctors hidden', st == {'on': False, 'more': True}, st)
        p.locator('label[for=fAtOnline]').click()
        st = p.evaluate("()=>({more: document.getElementById('fAtOnlineMore').hidden, chips: [].map.call(document.querySelectorAll('#fAtOnlineDocs .at-doc'), e=>e.innerText.trim()), warn: document.getElementById('fAtOnlineDurWarn').hidden})")
        ok(T + ' ticking it shows the dentists only (no chair assistant), no length warning at 30 min', not st['more'] and st['chips'] == ['د. أيهم', 'د. سارة'] and st['warn'], st)
        p.fill('#fAtDuration', '300')
        ok(T + ' a length outside 10–240 warns', p.evaluate("!document.getElementById('fAtOnlineDurWarn').hidden"))
        p.fill('#fAtDuration', '40')
        inside = p.evaluate("""()=>{var m=document.querySelector('#apptTypeModal .modal-box').getBoundingClientRect();return [].every.call(document.querySelectorAll('#fAtOnlineWrap .at-doc, #fAtOnlineWrap input.bk-switch'), function(e){var r=e.getBoundingClientRect();return r.left>=m.left-1&&r.right<=m.right+1;})}""")
        ok(T + ' the switch and doctor chips stay inside the window', inside)
        if lang == 'en':
            hd = {'title': p.evaluate("document.getElementById('apptTypeModalTitle').textContent.trim()"), 'line': next((l.strip() for l in other.split('\n') if re.match(r'^\s*\d+ ', l)), other)}
            ok(T + ' the edit window title and the card length line are English', hd['title'] == 'Edit template' and hd['line'].startswith('30 min — ') and not AR.search(hd['line']), hd)
            txt = p.evaluate("()=>document.getElementById('fAtOnlineWrap').innerText.replace(/د\\. (أيهم|سارة)/g,'')")
            ok(T + ' the window part is fully English', not AR.search(txt), txt)
        p.locator('#fAtOnlineDocs .at-doc', has_text='د. أيهم').click()
        p.click('#btnSaveApptType'); p.wait_for_function("!document.getElementById('apptTypeModal').classList.contains('open')")
        r = next(x for x in db.t['appointment_types'] if x['id'] == T2)
        ok(T + ' save writes «on the page» and the picked doctor', r.get('online_bookable') is True and r.get('online_provider_ids') == ['D0'] and r.get('default_duration_min') == 40, {k: r.get(k) for k in ('online_bookable', 'online_provider_ids', 'default_duration_min')})
        # a stored doctor no longer in the list survives an edit
        p.wait_for_function("document.querySelectorAll('#apptTypesList [data-tid]').length === 2"); p.wait_for_timeout(200)
        p.evaluate("(id)=>editApptType(id)", T1); opened(p)
        ok(T + ' an online template opens ticked with its doctor', p.evaluate("()=>document.getElementById('fAtOnline').checked && [].map.call(document.querySelectorAll('#fAtOnlineDocs input:checked'), e=>e.value).join()") == D2)
        p.click('#btnSaveApptType'); p.wait_for_function("!document.getElementById('apptTypeModal').classList.contains('open')")
        r = next(x for x in db.t['appointment_types'] if x['id'] == T1)
        ok(T + ' a saved doctor that is no longer listed is kept, not erased', r.get('online_provider_ids') == [D2, 'gone-doctor'], r.get('online_provider_ids'))
        # new template on the page with no doctor ⇒ every dentist (null)
        p.wait_for_function("document.querySelectorAll('#apptTypesList [data-tid]').length === 2")
        p.evaluate("openApptTypeModal()"); opened(p); p.wait_for_timeout(200)   # the window focuses the name field 50 ms after opening
        ok(T + ' a new template starts off the page', p.evaluate("!document.getElementById('fAtOnline').checked && document.getElementById('fAtOnlineMore').hidden"))
        p.fill('#fAtName', 'بوتوكس جبهة'); p.fill('#fAtDuration', '30'); p.locator('label[for=fAtOnline]').click()
        p.click('#btnSaveApptType'); p.wait_for_function("document.querySelectorAll('#apptTypesList [data-tid]').length === 3")
        n = next((x for x in db.t['appointment_types'] if x.get('name') == 'بوتوكس جبهة'), {'names': [x.get('name') for x in db.t['appointment_types']], 'w': [x[:3] for x in db.writes if x[0]=='appointment_types']})
        ok(T + ' a new online template with no doctor ticked = every dentist (null)', n.get('online_bookable') is True and n.get('online_provider_ids') is None, n)
        # booking card summary + choose-doctor switch
        p.evaluate("stgReveal('bookingSection')"); p.wait_for_timeout(300)
        summ = p.inner_text('#bkSvcSummary')
        want = '3 services:' if lang == 'en' else '3 خدمات:'
        ok(T + ' the booking card counts the services on the page', want in summ and ('تنظيف' in summ or 'Cleaning' in summ) and 'بوتوكس جبهة' in summ, summ)
        if lang == 'en':
            ok(T + ' the summary is English apart from the template names', not AR.search(re.sub('فيلر شفاه|تنظيف|بوتوكس جبهة|،', '', summ)), summ)
            sec = p.evaluate("()=>[document.querySelector('label[for=bkChooseDoc]').innerText, document.querySelector('#bkSvcNote').closest('.form-group').querySelector('label').innerText, document.querySelector('#bkSvcNote button').innerText].join(' | ')")
            ok(T + ' the booking card\'s new labels are English', not AR.search(sec), sec)
        ok(T + ' «patient picks the doctor» loads on', p.evaluate("document.getElementById('bkChooseDoc').checked && !document.getElementById('bkChooseDoc').disabled"))
        p.locator('label[for=bkChooseDoc]').click(); p.click('#btnSaveBooking')
        p.wait_for_function("window.__toasts.some(function(t){return t.indexOf('حُفظت إعدادات الحجز')>-1})", timeout=8000)
        ok(T + ' the switch is saved', db.t['clinic_settings'][0].get('booking_choose_doctor') is False, db.t['clinic_settings'][0].get('booking_choose_doctor'))
        ok(T + ' «manage services» leads to the templates', (p.evaluate("bkGoServices(), !!document.getElementById('apptTypes').closest('.stg-view.on') && getComputedStyle(document.getElementById('apptTypes')).display !== 'none'")))
        ok(T + ' no horizontal scroll', p.evaluate("document.documentElement.scrollWidth <= innerWidth + 1"))
        ok(T + ' no page errors', not errs, errs); ctx.close()
    # before M272: the switch is disabled and not sent; the template save keeps provider/room/notes
    db = settings_db(); db.t['clinic_settings'][0].pop('booking_choose_doctor')
    for r in db.t['appointment_types']: r.pop('online_bookable'); r.pop('online_provider_ids')
    real = db.handle
    def pre(rt):   # PostgREST: an unknown column in a write ⇒ PGRST204 naming it
        req = rt.request
        if '/rest/v1/appointment_types' in req.url and req.method in ('POST', 'PATCH') and 'online_bookable' in (req.post_data or ''):
            return rt.fulfill(status=400, content_type='application/json', body=json.dumps({'code': 'PGRST204', 'message': "Could not find the 'online_bookable' column of 'appointment_types' in the schema cache"}))
        return real(rt)
    db.handle = pre
    ctx, p, errs = page(b, db, 'settings.html#apptTypes', 1366, 768)
    p.wait_for_function("document.querySelectorAll('#apptTypesList [data-tid]').length === 2", timeout=30000); p.wait_for_timeout(300)
    p.evaluate("(id)=>editApptType(id)", T2); opened(p)
    p.select_option('#fAtProvider', D2); p.fill('#fAtNotes', 'ملاحظة القالب'); p.locator('label[for=fAtOnline]').click(); p.click('#btnSaveApptType')
    p.wait_for_function("!document.getElementById('apptTypeModal').classList.contains('open')")
    r = next(x for x in db.t['appointment_types'] if x['id'] == T2)
    ok('settings[pre-M272] the template still saves its doctor and notes', r.get('default_provider_id') == D2 and r.get('default_notes') == 'ملاحظة القالب' and 'online_bookable' not in r, r)
    p.evaluate("stgReveal('bookingSection')"); p.wait_for_timeout(200)
    ok('settings[pre-M272] the switch is disabled', p.evaluate("document.getElementById('bkChooseDoc').disabled"))
    ok('settings[pre-M272] no page errors', not errs, errs); ctx.close()

# ── المواعيد: تبويب طلبات الحجز ───────────────────────────────────────────────
def appt_db():
    db = settings_db()
    db.t['appointments'] = []
    db.t['booking_requests'] = [
        {'id': 'R1', 'clinic_id': UID, 'patient_name': 'ليلى حسن', 'phone': '0933111222', 'requested_date': day(2), 'requested_time': '11:00:00', 'duration': 45, 'note': 'أول مرة',
         'status': 'pending', 'source': 'web', 'appointment_type_id': T1, 'provider_id': D2, 'service_name': 'فيلر شفاه', 'any_provider': True, 'created_at': '2026-12-16T08:00:00Z'},
        {'id': 'R2', 'clinic_id': UID, 'patient_name': 'قديم', 'phone': '0933444555', 'requested_date': day(3), 'requested_time': '12:00:00', 'duration': 30, 'note': None,
         'status': 'pending', 'source': 'web', 'appointment_type_id': None, 'provider_id': None, 'service_name': None, 'any_provider': False, 'created_at': '2026-12-16T08:00:00Z'}]
    return db
def sc_appts(b):
    for w, h, theme, lang in ((1366, 768, 'light', 'ar'), (390, 844, 'dark', 'en')):
        T = 'appts[%d %s %s]' % (w, theme, lang)
        db = appt_db(); ctx, p, errs = page(b, db, 'appointments.html', w, h, theme, lang)
        p.wait_for_function("typeof setView === 'function' && typeof bookingRequests !== 'undefined' && bookingRequests.length === 2 && CLINIC_DOCTORS.length === 3", timeout=30000)
        p.evaluate("setView('booking')"); p.wait_for_selector('.booking-item'); p.wait_for_timeout(500)
        items = p.evaluate("()=>[].map.call(document.querySelectorAll('.booking-item'), e=>e.innerText)")
        r1 = next((x for x in items if '0933111222' in x), ''); r2 = next((x for x in items if '0933444555' in x), '')
        if lang == 'en':
            ok(T + ' the request names service · length · doctor · «any doctor» in English', 'فيلر شفاه · ⏱ 45 min · 👨‍⚕️ د. سارة' in r1 and '(any doctor)' in r1, items)
        else:
            ok(T + ' the request names service · length · doctor · «any doctor»', '🩺 فيلر شفاه · ⏱ 45 د · 👨‍⚕️ د. سارة' in r1 and '(أي طبيب)' in r1, r1)
        ok(T + ' an old request has no service line', '🩺' not in r2, r2)
        ok(T + ' the confirm button stays inside its card', p.evaluate("""()=>{var c=[].find.call(document.querySelectorAll('.booking-item'), e=>e.innerText.indexOf('0933111222')>-1), b=c.querySelector('.sy-act-primary'), r=b.getBoundingClientRect(), k=c.getBoundingClientRect(); return r.width>0 && r.left>=k.left-1 && r.right<=k.right+1;}"""))
        p.evaluate("setTimeout(function(){ confirmBookingRequest('R1'); }, 0)")
        p.wait_for_function("document.getElementById('fTime') && document.getElementById('fTime').value && document.getElementById('fApptTypePicker').value", timeout=15000); p.wait_for_timeout(300)
        st = p.evaluate("()=>({tpl: document.getElementById('fApptTypePicker').value, prov: document.getElementById('fProvider').value, dur: document.getElementById('fDuration').value, time: document.getElementById('fTime').value, notes: document.getElementById('fNotes').value, name: document.getElementById('fPatient').value})")
        ok(T + ' «confirm» opens the appointment with the template, the doctor, the length and the time', st['tpl'] == T1 and st['prov'] == D2 and st['dur'] == '45' and st['time'].startswith('11:00') and st['name'] == 'ليلى حسن', st)
        ok(T + ' the note keeps the phone, the service and the patient\'s note', '0933111222' in st['notes'] and '🩺 فيلر شفاه' in st['notes'] and 'أول مرة' in st['notes'], st['notes'])
        ok(T + ' no page errors', not errs, errs); ctx.close()


# ── M274 (ج2): الأجهزة والكراسي ────────────────────────────────────────────────
DV, C1, C2 = 'd5d5d5d5-0000-4000-8000-000000000001', 'c1c1c1c1-0000-4000-8000-000000000001', 'c1c1c1c1-0000-4000-8000-000000000002'
def res_db():
    db = settings_db()
    db.t['operatories'] = [{'id': C1, 'doctor_id': UID, 'name': 'غرفة 1', 'color': '#0284c7', 'is_active': True, 'sort_order': 1, 'created_at': '2026-12-01T10:00:00Z'},
                           {'id': C2, 'doctor_id': UID, 'name': 'غرفة الليزر', 'color': '#e11d48', 'is_active': True, 'sort_order': 2, 'created_at': '2026-12-01T10:00:00Z'}]
    db.t['clinic_resources'] = []
    return db
def sc_resources(b):
    for w, h, theme, lang in ((1366, 768, 'light', 'ar'), (390, 844, 'dark', 'en')):
        T = 'resources[%d %s %s]' % (w, theme, lang)
        db = res_db(); ctx, p, errs = page(b, db, 'settings.html#stgSecDevices', w, h, theme, lang)
        p.wait_for_function("document.querySelectorAll('#apptTypesList [data-tid]').length === 2", timeout=30000); p.wait_for_timeout(300)
        p.evaluate("(function(){window.__toasts=[];var o=window.showToast;window.showToast=function(m){window.__toasts.push(String(m));return o&&o.apply(this,arguments);};})()")
        ok(T + ' the devices section is on the appointments page and starts empty', p.evaluate("!!document.getElementById('stgSecDevices').closest('.stg-view.on') && getComputedStyle(document.getElementById('stgSecDevices')).display !== 'none' && !document.querySelector('#devicesList .sy-acts')"))
        if lang == 'en':
            txt = p.evaluate("()=>document.getElementById('stgSecDevices').innerText")
            ok(T + ' the section is English', not AR.search(txt), txt)
        # a template without devices in the clinic: no devices block
        p.evaluate("(id)=>editApptType(id)", T2); opened(p)
        ok(T + ' no devices yet ⇒ the template has no devices block', p.evaluate("document.getElementById('fAtDevicesWrap').hidden"))
        p.evaluate("closeApptTypeModal()")
        # add a device: validation then save
        p.click('#btnNewDevice'); p.wait_for_selector('#deviceModal.open'); p.wait_for_timeout(150)
        p.fill('#fDevName', 'جهاز الليزر'); p.fill('#fDevQty', '30'); p.click('#btnSaveDevice'); p.wait_for_timeout(300)
        ok(T + ' more than 20 units is refused, nothing written', not db.t['clinic_resources'], db.t['clinic_resources'])
        p.fill('#fDevQty', '1'); p.click('#btnSaveDevice')
        p.wait_for_function("!document.getElementById('deviceModal').classList.contains('open')")
        dv = db.t['clinic_resources'][0] if db.t['clinic_resources'] else {}
        ok(T + ' the device is saved for this clinic', dv.get('name') == 'جهاز الليزر' and dv.get('quantity') == 1 and dv.get('owner_id') == UID and dv.get('is_active') is True, dv)
        p.wait_for_function("document.querySelectorAll('#devicesList .sy-acts').length === 1")
        row = p.evaluate("()=>{var r=document.querySelector('#devicesList .sy-acts').closest('div[style]'), b=r.querySelector('.sy-act-danger').getBoundingClientRect(), c=r.getBoundingClientRect(); return {t: r.innerText, inside: b.width>0 && b.left>=c.left-1 && b.right<=c.right+1}}")
        ok(T + ' the list shows it with its units, delete inside its row', ('Units: 1' if lang == 'en' else 'الوحدات: 1') in row['t'] and row['inside'], row)
        # template: devices chips (all appointments) and chairs chips (online)
        p.evaluate("(id)=>editApptType(id)", T2); opened(p)
        st = p.evaluate("()=>({dev: !document.getElementById('fAtDevicesWrap').hidden, chips: [].map.call(document.querySelectorAll('#fAtDevices .at-doc'), e=>e.innerText.trim())})")
        ok(T + ' the template offers the device', st['dev'] and st['chips'] == ['جهاز الليزر'], st)
        p.locator('#fAtDevices .at-doc', has_text='جهاز الليزر').click()
        p.locator('label[for=fAtOnline]').click()
        st = p.evaluate("()=>({ops: !document.getElementById('fAtOnlineOpsWrap').hidden, chips: [].map.call(document.querySelectorAll('#fAtOnlineOps .at-doc'), e=>e.innerText.trim())})")
        ok(T + ' on the page: the rooms are offered', st['ops'] and st['chips'] == ['غرفة 1', 'غرفة الليزر'], st)
        p.locator('#fAtOnlineOps .at-doc', has_text='غرفة الليزر').click()
        inside = p.evaluate("""()=>{var m=document.querySelector('#apptTypeModal .modal-box').getBoundingClientRect();return [].every.call(document.querySelectorAll('#fAtDevices .at-doc, #fAtOnlineOps .at-doc'), function(e){var r=e.getBoundingClientRect();return r.left>=m.left-1&&r.right<=m.right+1;})}""")
        ok(T + ' the chips stay inside the window', inside)
        p.click('#btnSaveApptType'); p.wait_for_function("!document.getElementById('apptTypeModal').classList.contains('open')")
        r = next(x for x in db.t['appointment_types'] if x['id'] == T2)
        ok(T + ' save writes the device and the room', r.get('resource_ids') == [dv.get('id')] and r.get('online_operatory_ids') == [C2] and r.get('online_bookable') is True, {k: r.get(k) for k in ('resource_ids', 'online_operatory_ids')})
        p.wait_for_timeout(300)
        card = p.evaluate("(id)=>document.querySelector('#apptTypesList [data-tid=\"'+id+'\"]').innerText", T2)
        ok(T + ' the template card names the device and the room', 'جهاز الليزر' in card and 'غرفة الليزر' in card, card)
        ok(T + ' the device row counts its template', ('templates: 1' if lang == 'en' else 'قوالب: 1') in p.inner_text('#devicesList'), p.inner_text('#devicesList'))
        # delete: asks, then removes it from the template too
        p.locator('#devicesList .sy-act-danger').click(); p.wait_for_selector('.sy-dialog'); p.wait_for_timeout(300)
        ok(T + ' delete asks first and says how many templates use it', not p.evaluate("!document.querySelector('.sy-dialog')") and db.t['clinic_resources'] and ('1' in p.inner_text('.sy-dialog')))
        p.locator('.sy-dialog .btn-sy-cancel').click(); p.wait_for_timeout(500)
        ok(T + ' cancelling keeps the device and its template link', len(db.t['clinic_resources']) == 1 and next(x for x in db.t['appointment_types'] if x['id'] == T2).get('resource_ids') == [dv.get('id')])
        p.locator('#devicesList .sy-act-danger').click(); p.wait_for_selector('.sy-dialog'); p.wait_for_timeout(300)
        p.locator('.sy-dialog .btn-sy-ok').click()
        for _ in range(60):
            if not db.t['clinic_resources'] and next(x for x in db.t['appointment_types'] if x['id'] == T2).get('resource_ids') is None: break
            p.wait_for_timeout(100)
        ok(T + ' the device is gone and no template keeps its id', not db.t['clinic_resources'] and next(x for x in db.t['appointment_types'] if x['id'] == T2).get('resource_ids') is None, db.t['appointment_types'])
        ok(T + ' no horizontal scroll', p.evaluate("document.documentElement.scrollWidth <= innerWidth + 1"))
        ok(T + ' no page errors', not errs, errs); ctx.close()
    # appointments: the request's room, and the device guard when booking from the clinic
    for w, h, theme, lang in ((1366, 768, 'light', 'ar'), (390, 844, 'dark', 'en')):
        T = 'resources-appts[%d %s %s]' % (w, theme, lang)
        db = appt_db(); db.t['operatories'] = res_db().t['operatories']
        db.t['clinic_resources'] = [{'id': DV, 'owner_id': UID, 'name': 'جهاز الليزر', 'quantity': 1, 'is_active': True}]
        for x in db.t['appointment_types']: x['resource_ids'] = [DV] if x['id'] == T1 else None
        db.t['booking_requests'][0]['operatory_id'] = C2
        db.t['appointments'] = [{'id': 'A8', 'doctor_id': UID, 'patient_name': 'رنا', 'date': day(4), 'time': '14:00:00', 'duration': 30, 'status': 'confirmed', 'provider_id': 'D0', 'operatory_id': C1, 'appointment_type_id': T2, 'is_planned': False},
                                {'id': 'A9', 'doctor_id': UID, 'patient_name': 'سامر', 'date': day(4), 'time': '11:00:00', 'duration': 30, 'status': 'confirmed', 'provider_id': 'D0', 'operatory_id': C1, 'appointment_type_id': T1, 'is_planned': False}]
        ctx, p, errs = page(b, db, 'appointments.html', w, h, theme, lang)
        p.wait_for_function("typeof setView === 'function' && typeof bookingRequests !== 'undefined' && bookingRequests.length === 2 && OPERATORIES_ALL.length === 2", timeout=30000)
        p.evaluate("setView('booking')"); p.wait_for_selector('.booking-item'); p.wait_for_timeout(400)
        r1 = next((x for x in p.evaluate("()=>[].map.call(document.querySelectorAll('.booking-item'), e=>e.innerText)") if '0933111222' in x), '')
        ok(T + ' the request names the room the system held', '🪑 غرفة الليزر' in r1, r1)
        p.evaluate("setTimeout(function(){ confirmBookingRequest('R1'); }, 0)")
        p.wait_for_function("document.getElementById('fTime') && document.getElementById('fTime').value && document.getElementById('fApptTypePicker').value", timeout=15000); p.wait_for_timeout(300)
        ok(T + ' «confirm» puts the appointment in that room', p.evaluate("document.getElementById('fOperatory').value") == C2)
        p.evaluate("closeModal()")
        g = p.evaluate("""async ([d, t, uid])=>{var r=await SyDentConflict.check({date:d,time:'11:15',duration:30,appointment_type_id:t,operatory_id:null,provider_id:null},uid);
            return {n: r.devices.length, name: r.devices[0] && r.devices[0].name, msg: SyDentConflict.describe(r.conflicts, null, 'الحجز', r.blocks, r.devices), err: !!r.error}}""", [day(4), T1, UID])
        ok(T + ' booking a laser service over a laser appointment warns with the device named', g['n'] == 1 and g['name'] == 'جهاز الليزر' and '«جهاز الليزر» مشغول' in g['msg'] and not g['err'], g)
        g2 = p.evaluate("""async ([d, t, uid])=>{var r=await SyDentConflict.check({date:d,time:'11:30',duration:30,appointment_type_id:t},uid); return r.devices.length}""", [day(4), T1, UID])
        ok(T + ' right after it the device is free', g2 == 0, g2)
        g3 = p.evaluate("""async ([d, t, uid])=>{var r=await SyDentConflict.check({date:d,time:'11:15',duration:30,appointment_type_id:t},uid); return r.devices.length}""", [day(4), T2, UID])
        ok(T + ' a template without the device is not warned', g3 == 0, g3)
        g4 = p.evaluate("""async ([d, t, uid])=>{var r=await SyDentConflict.check({date:d,time:'14:00',duration:30,appointment_type_id:t},uid); return r.devices.length}""", [day(4), T1, UID])
        ok(T + ' an appointment whose template does not need the device does not hold it', g4 == 0, g4)
        ok(T + ' no page errors', not errs, errs); ctx.close()

# ── M275 (ج3): التصنيفات وأكثرُ من خدمة بزيارة ─────────────────────────────────
T4 = 'a1a1a1a1-0000-4000-8000-000000000004'
def multi_db():
    db = book_db()
    db.rpc['booking_services'] = {'choose_doctor': True, 'services': [
        {'id': T1, 'name': 'فيلر شفاه', 'dur': 45, 'category': 'تجميل', 'doctors': [{'id': 'D0', 'name': 'د. أيهم'}, {'id': D2, 'name': 'د. سارة'}]},
        {'id': T2, 'name': 'بوتوكس', 'dur': 30, 'category': 'تجميل', 'doctors': [{'id': D2, 'name': 'د. سارة'}]},
        {'id': T4, 'name': 'تنظيف بشرة', 'dur': 180, 'category': None, 'doctors': [{'id': 'D0', 'name': 'د. أيهم'}]},
        {'id': T3, 'name': 'قلع', 'dur': 30, 'category': 'أسنان', 'doctors': [{'id': 'D0', 'name': 'د. أيهم'}]}]}
    return db
def sc_multi(b):
    for w, h in ((1366, 768), (390, 844)):
        T = 'multi[%d]' % w
        db = multi_db(); ctx, p, errs = page(b, db, 'book.html?c=' + UID, w, h)
        p.wait_for_selector('.svc')
        heads = p.evaluate("()=>[].map.call(document.querySelectorAll('.svc-cat'), e=>e.textContent)")
        ok(T + ' services grouped by category, uncategorised last as «other services»', heads == ['تجميل', 'أسنان', 'خدمات أخرى'], heads)
        p.click('.svc[data-svc="%s"]' % T1); p.wait_for_selector('.doc')
        p.click('.svc[data-svc="%s"]' % T2); p.wait_for_selector('.cal-cell.ok')
        st = p.evaluate("()=>({sel: [].map.call(document.querySelectorAll('.svc.sel'), e=>e.dataset.svc), docs: document.querySelectorAll('.doc').length, more: (document.querySelector('.svc-more')||{}).textContent||''})")
        ok(T + ' two services in one visit; only the doctor who does both ⇒ no doctor step; total shown', st['sel'] == [T1, T2] and st['docs'] == 0 and '75 دقيقة' in st['more'], st)
        sl = calls(db, 'booking_service_slots')[-1]
        ok(T + ' the server is asked for the whole visit, in order', sl.get('p_type') == T1 and sl.get('p_types') == [T1, T2], sl)
        p.click('.svc[data-svc="%s"]' % T4); p.wait_for_timeout(200)
        err = p.evaluate("()=>{var e=document.getElementById('svcErr');return e&&e.style.display==='block'?e.textContent:''}")
        ok(T + ' a visit over 4 hours is refused, nothing added', 'تتجاوز 4 ساعات' in err and p.locator('.svc.sel').count() == 2, err)
        p.click('.svc[data-svc="%s"]' % T3); p.wait_for_timeout(300)
        ok(T + ' no doctor does all three ⇒ said plainly, no calendar', 'لا طبيبَ يقدّم كل هذه الخدمات معاً' in p.inner_text('#app') and p.evaluate("getComputedStyle(document.getElementById('calCard')).display") == 'none')
        p.click('.svc[data-svc="%s"]' % T3); p.wait_for_selector('.cal-cell.ok')
        p.click('.cal-cell.ok >> nth=0'); p.wait_for_selector('.slot'); p.click('.slot >> nth=0')
        line = p.inner_text('#chosenLine')
        ok(T + ' the summary names the whole visit and its doctor', 'فيلر شفاه + بوتوكس' in line and 'د. سارة' in line, line)
        p.fill('#bName', 'زيارة'); p.fill('#bPhone', '0933555666'); p.click('#bGo'); p.wait_for_selector('text=تم استلام طلبك')
        a = creates(db)[-1]
        ok(T + ' the request carries every service in order', a.get('p_type') == T1 and a.get('p_types') == [T1, T2], a)
        p.click('text=حجز موعد آخر'); p.wait_for_selector('.svc')
        p.click('.svc[data-svc="%s"]' % T3); p.wait_for_selector('.cal-cell.ok')
        sl = calls(db, 'booking_service_slots')[-1]
        ok(T + ' one service = the old call (no p_types)', sl.get('p_type') == T3 and 'p_types' not in sl, sl)
        p.click('.svc[data-svc="%s"]' % T3); p.wait_for_timeout(200)
        ok(T + ' unticking the only service hides the steps after it', p.locator('.svc.sel').count() == 0 and p.evaluate("getComputedStyle(document.getElementById('calCard')).display") == 'none')
        ok(T + ' no horizontal scroll', p.evaluate("document.documentElement.scrollWidth <= innerWidth + 1"))
        ok(T + ' no page errors', not errs, errs); ctx.close()
    # settings: the category is saved and shown
    db = settings_db()
    for x in db.t['appointment_types']: x['online_category'] = None
    ctx, p, errs = page(b, db, 'settings.html#apptTypes', 390, 844, 'dark', 'ar')
    p.wait_for_function("document.querySelectorAll('#apptTypesList [data-tid]').length === 2", timeout=30000); p.wait_for_timeout(300)
    p.evaluate("(id)=>editApptType(id)", T1); opened(p); p.wait_for_timeout(150)
    p.fill('#fAtOnlineCat', 'تجميل'); p.click('#btnSaveApptType'); p.wait_for_function("!document.getElementById('apptTypeModal').classList.contains('open')")
    r = next(x for x in db.t['appointment_types'] if x['id'] == T1)
    ok('multi-settings the category is saved', r.get('online_category') == 'تجميل', r.get('online_category'))
    p.wait_for_timeout(300)
    ok('multi-settings the template card shows it', '🏷️ تجميل' in p.evaluate("(id)=>document.querySelector('#apptTypesList [data-tid=\"'+id+'\"]').innerText", T1))
    p.evaluate("(id)=>editApptType(id)", T2); opened(p)
    ok('multi-settings other templates are offered the existing categories', p.evaluate("[].map.call(document.querySelectorAll('#fAtOnlineCats option'), o=>o.value).join()") == 'تجميل')
    ok('multi-settings no page errors', not errs, errs); ctx.close()

# ── M276 (ج4): «اختصاصي تجميل» — نوعُ موظفٍ سريريّ يُحجز عنده، بلا لقب «د.» ─────────────────────
E5 = 'e5000000-0000-4000-8000-000000000005'; H6 = 'b6000000-0000-4000-8000-000000000006'
def aest_db():
    db = appt_db()
    db.t['clinic_doctors'] += [{'id': E5, 'owner_id': UID, 'name': 'لينا', 'is_owner': False, 'is_active': True, 'provider_type': 'aesthetic', 'color': '#a855f7'},
                               {'id': H6, 'owner_id': UID, 'name': 'متدرب', 'is_owner': False, 'is_active': True, 'provider_type': 'hygienist', 'color': '#64748b'}]
    db.t['clinic_employees'] = [{'id': 'E0', 'owner_id': UID, 'name': 'د. أيهم', 'role': 'owner', 'doctor_id': None, 'is_active': True, 'has_system_access': True, 'sort_order': 0},
                                {'id': 'E5', 'owner_id': UID, 'name': 'لينا', 'role': 'doctor', 'doctor_id': E5, 'is_active': True, 'has_system_access': True, 'provider_type': 'aesthetic', 'sort_order': 1}]
    return db
def sc_aesthetic(b):
    for w, h, theme, lang in ((1366, 768, 'light', 'ar'), (390, 844, 'dark', 'en')):
        T = 'aesthetic[%d %s %s]' % (w, theme, lang)
        # employees: the new type is one pick away, and saving it writes the type on both rows
        db = base_db()
        db.t['clinic_employees'] = [{'id': 'E0', 'owner_id': UID, 'name': 'د. أيهم', 'role': 'owner', 'doctor_id': None, 'is_active': True, 'has_system_access': True, 'sort_order': 0}]
        ctx, p, errs = page(b, db, 'employees.html', w, h, theme, lang)
        p.wait_for_function("document.querySelectorAll('.emp-card').length >= 1", timeout=30000)
        p.evaluate("openAddModal()"); p.wait_for_timeout(400)
        opt = p.evaluate("(function(){var o=document.querySelector('#eRole option[value=\"doctor:aesthetic\"]');return o?o.textContent.trim():null})()")
        ok(T + ' employees: «اختصاصي تجميل» is a role pick', opt == ('Aesthetic practitioner' if lang == 'en' else 'اختصاصي تجميل'), opt)
        p.select_option('#eRole', 'doctor:aesthetic'); p.fill('#eName', 'لينا'); p.wait_for_timeout(200)
        ok(T + ' employees: paid by share of production by default, like a dentist', p.evaluate("document.getElementById('eDocCompensation').value") == 'percentage')
        # a fixed salary with no amount asks first («تأكيد») — the save goes through the confirm window, not around it
        p.select_option('#eDocCompensation', 'salary'); p.click('#saveBtn')
        seen = []
        for _ in range(6):
            p.wait_for_timeout(700)
            # the window is position:fixed — offsetParent is always null for it, so judge by its box
            m = p.evaluate("(function(){var d=document.querySelector('.sy-dialog.open');if(!d||!d.getBoundingClientRect().width)return null;var t=(d.querySelector('.sy-dialog-msg')||d).innerText;d.querySelector('.btn-sy-ok').click();return t;})()")
            if not m: break
            seen.append(m)
        ok(T + ' employees: the «no salary entered» confirm window is shown and confirmed', len(seen) == 1 and ('راتب' in seen[0] or 'salary' in seen[0].lower()), seen)
        p.wait_for_function("document.querySelectorAll('.emp-card').length >= 2", timeout=15000); p.wait_for_timeout(300)
        e = next((x for x in db.rows('clinic_employees') if x.get('name') == 'لينا'), {}); d = next((x for x in db.rows('clinic_doctors') if x.get('name') == 'لينا'), {})
        ok(T + ' employees: saved as a clinical «doctor» role with type aesthetic and a bookable provider row (salary as picked)',
           e.get('role') == 'doctor' and e.get('provider_type') == 'aesthetic' and d.get('provider_type') == 'aesthetic' and e.get('doctor_id') == d.get('id') and d.get('compensation_model') == 'salary', [e, d])
        card = p.evaluate("[].map.call(document.querySelectorAll('.emp-card'),function(c){return c.innerText.replace(/\\s+/g,' ')}).join(' | ')")
        ok(T + ' employees: her card says what she is, with no «د.» added', ('✨ Aesthetic practitioner' if lang == 'en' else '✨ اختصاصي تجميل') in card and 'د. لينا' not in card, card)
        acts = p.evaluate("[].every.call(document.querySelectorAll('.emp-card .sy-act'),function(x){var r=x.getBoundingClientRect(),c=x.closest('.emp-card').getBoundingClientRect();return r.width>0&&r.left>=c.left-1&&r.right<=c.right+1;})")
        ok(T + ' employees: row buttons (delete included) stay inside the cards', acts and not p.evaluate("document.documentElement.scrollWidth > innerWidth + 1"))
        nm = p.evaluate("""async () => {   // the served supabase-init.js (mutations included), not the file on disk
            const s = await (await fetch('supabase-init.js?v=' + Date.now())).text();
            const i = s.indexOf('  function staffDisplayName(emp) {'), j = s.indexOf('\\n  }\\n', i) + 4;
            const f = new Function('window', 'var N = window.SyDentName; ' + s.slice(i, j).replace('var N = window.SyDentName;', '') +
              '; return [staffDisplayName({role:"doctor",provider_type:"aesthetic",name:"لينا"}), staffDisplayName({role:"doctor",provider_type:"aesthetic",name:"د. ريم"}), staffDisplayName({role:"doctor",provider_type:"doctor",name:"سامر"})];');
            return f(window); }""")
        ok(T + ' lock/name: no automatic «د.» for her, her own «د.» kept, a dentist still gets it', nm == ['لينا', 'د. ريم', 'د. سامر'], nm)
        ok(T + ' employees: no page errors', not errs, errs); ctx.close()
        # appointments: she is in the provider picker with her mark
        db = aest_db(); ctx, p, errs = page(b, db, 'appointments.html', w, h, theme, lang)
        p.wait_for_function("typeof openModal === 'function' && typeof CLINIC_DOCTORS !== 'undefined' && CLINIC_DOCTORS.length >= 3", timeout=30000)
        p.evaluate("openModal()"); p.wait_for_function("document.querySelectorAll('#fProvider option').length >= 3", timeout=15000)
        opts = p.evaluate("[].map.call(document.querySelectorAll('#fProvider option'),function(o){return o.textContent.trim()})")
        ok(T + ' appointments: the provider list carries «✨ لينا» (and the trainee as before)', '✨ لينا' in opts and any('متدرب' in o for o in opts), opts)
        ok(T + ' appointments: no page errors', not errs, errs); ctx.close()
        # settings: the template's online provider chips offer her (marked), never the trainee
        db = aest_db(); ctx, p, errs = page(b, db, 'settings.html#apptTypes', w, h, theme, lang)
        p.wait_for_function("document.querySelectorAll('#apptTypesList [data-tid]').length === 2", timeout=30000); p.wait_for_timeout(300)
        p.evaluate("(id)=>editApptType(id)", T2); opened(p); p.locator('label[for=fAtOnline]').click(); p.wait_for_timeout(200)
        chips = p.evaluate("[].map.call(document.querySelectorAll('#fAtOnlineDocs .at-doc'), e=>e.innerText.trim())")
        ok(T + ' settings: online provider chips = dentists + «✨ لينا», no trainee or assistant', chips == ['د. أيهم', 'د. سارة', '✨ لينا'], chips)
        if lang == 'en':
            hint = p.evaluate("document.querySelector('#fAtOnlineMore .at-hint').textContent.trim()")
            ok(T + ' settings: the chips hint is English and names both kinds', hint.startswith('Who offers it on the page') and not AR.search(hint), hint)
        ok(T + ' settings: no page errors', not errs, errs); ctx.close()
        # doctors page: her badge
        db = aest_db(); ctx, p, errs = page(b, db, 'doctors.html', w, h, theme, lang)
        p.wait_for_function("document.querySelectorAll('.doc-card').length >= 1", timeout=30000); p.wait_for_timeout(300)
        bd = p.evaluate("[].map.call(document.querySelectorAll('.role-badge'),e=>e.textContent.trim())")
        ok(T + ' doctors page: «✨ اختصاصي تجميل» badge', ('✨ Aesthetic practitioner' if lang == 'en' else '✨ اختصاصي تجميل') in bd, bd)
        ok(T + ' doctors page: no page errors', not errs, errs); ctx.close()
    # reports filter and payouts label
    db = aest_db(); ctx, p, errs = page(b, db, 'provider-reports.html', 1366, 768)
    p.wait_for_function("typeof providerTypePrefix === 'function'", timeout=30000)
    ok('aesthetic reports: a filter «اختصاصيو التجميل فقط» and her ✨ prefix', p.evaluate("!!document.querySelector('#providerTypeFilter option[value=\"aesthetic\"]') && providerTypePrefix('aesthetic') === '✨ '"))
    ctx.close()
    db = aest_db(); ctx, p, errs = page(b, db, 'payouts.html', 1366, 768)
    p.wait_for_function("typeof providerTypeLabel === 'function'", timeout=30000)
    ok('aesthetic payouts: her type label', p.evaluate("providerTypeLabel('aesthetic')") == '✨ اختصاصي تجميل')
    ctx.close()
    # booking page: «المختص» when an aesthetic practitioner offers the service, «الطبيب» otherwise
    for w, h in ((1366, 768), (390, 844)):
        T = 'aesthetic-book[%d]' % w
        db = book_db()
        db.rpc['booking_services'] = {'choose_doctor': True, 'services': [
            {'id': T1, 'name': 'بوتوكس', 'dur': 30, 'category': None, 'doctors': [{'id': 'D0', 'name': 'د. أيهم', 'kind': 'doctor'}, {'id': E5, 'name': 'لينا', 'kind': 'aesthetic'}]},
            {'id': T2, 'name': 'حشوة', 'dur': 30, 'category': None, 'doctors': [{'id': 'D0', 'name': 'د. أيهم', 'kind': 'doctor'}, {'id': D2, 'name': 'سارة', 'kind': 'doctor'}]}]}
        ctx, p, errs = page(b, db, 'book.html?c=' + UID, w, h)
        p.wait_for_selector('.svc'); p.click('.svc[data-svc="%s"]' % T1); p.wait_for_selector('.doc')
        st = p.evaluate("()=>({title: document.querySelector('#docCard .step-title').innerText, any: document.querySelector('.doc[data-doc=\"\"]').innerText.trim(), docs: [].map.call(document.querySelectorAll('.doc'), e=>e.innerText.trim())})")
        ok(T + ' her service: «اختر المختص» · «أي مختص متاح» · her name without «د.»', 'اختر المختص' in st['title'] and st['any'] == 'أي مختص متاح' and 'لينا' in st['docs'], st)
        p.click('.svc[data-svc="%s"]' % T1); p.click('.svc[data-svc="%s"]' % T2); p.wait_for_selector('.doc')
        st = p.evaluate("()=>({title: document.querySelector('#docCard .step-title').innerText, any: document.querySelector('.doc[data-doc=\"\"]').innerText.trim(), docs: [].map.call(document.querySelectorAll('.doc'), e=>e.innerText.trim())})")
        ok(T + ' a dentists-only service keeps «اختر الطبيب» · «أي طبيب متاح»', 'اختر الطبيب' in st['title'] and st['any'] == 'أي طبيب متاح', st)
        ok(T + ' a dentist saved without a title shows «د. سارة»; a typed «د.» is not doubled',
           st['docs'] == ['أي طبيب متاح', 'د. أيهم', 'د. سارة'], st)
        ok(T + ' no page errors', not errs, errs); ctx.close()

SCEN = {'book': sc_book, 'settings': sc_settings, 'appts': sc_appts, 'resources': sc_resources, 'multi': sc_multi, 'aesthetic': sc_aesthetic}
def run_once(only=None):
    del res[:]
    with sync_playwright() as pw:
        b = pw.chromium.launch()
        try:
            for k, f in SCEN.items():
                if only and k != only: continue
                f(b)
        finally: b.close()
    return [r for r in res if not r[0]]

if not SELF:
    bad = run_once()
    for r in bad: print('FAIL', r[1], '—', r[2])
    print(('❌' if bad else '✅') + ' الحجز الإلكتروني بالخدمات بمتصفحٍ حقيقي: %d/%d' % (len(res) - len(bad), len(res)))
    sys.exit(1 if bad else 0)
MUTS = [
  ('حفظٌ بلا نافذة التأكيد', 'aesthetic', 'employees.html', "        if (!await SyDialog.confirm({ message: 'اخترت \"راتب ثابت شهري\" لكن لم تدخل المبلغ. هل تريد المتابعة بدون راتب؟' })) {", "        if (false) {"),
  ('الأجرُ الافتراضي ليس نسبة', 'aesthetic', 'employees.html', "  if (pt === 'aesthetic') return 'percentage';  // M276: like the dentist\n", ''),
  ('صفحةُ الحجز تُسقط نوعَ المقدِّم', 'aesthetic', 'book.html', "var k = d.kind === 'aesthetic' ? 'aesthetic' : 'doctor';", "var k = 'doctor';"),
  ('صفحةُ الحجز بلا «د.» تلقائي', 'aesthetic', 'book.html', "  return 'د. ' + n;\n}", "  return n;\n}"),
  ('لا خيارَ «اختصاصي تجميل»', 'aesthetic', 'employees.html', '          <option value="doctor:aesthetic">اختصاصي تجميل</option>', ''),
  ('يُحفظ طبيبَ أسنان', 'aesthetic', 'employees.html', "      if (['doctor','aesthetic','hygienist','assistant'].indexOf(docProviderTypeField) === -1) {", "      if (['doctor','hygienist','assistant'].indexOf(docProviderTypeField) === -1) {"),
  ('بلا صفّ مقدِّمٍ يُحجز عنده', 'aesthetic', 'employees.html', "                                    docProviderTypeField === 'aesthetic' ||   /* M276 */\n", ''),
  ('لقبُ «د.» تلقائياً', 'aesthetic', 'supabase-init.js', "\n                    && emp.provider_type !== 'aesthetic';", ';'),
  ('غائبةٌ عن قائمة المواعيد', 'aesthetic', 'appt-modal.js', "    return pt === 'doctor' || pt === 'aesthetic' || pt === 'hygienist' || pt === 'assistant';", "    return pt === 'doctor' || pt === 'hygienist' || pt === 'assistant';"),
  ('غائبةٌ عن أطباء القالب', 'aesthetic', 'settings.html', "return k === 'doctor' || k === 'aesthetic'; });", "return k === 'doctor'; });"),
  ('بلا شارةٍ بصفحة الأطباء', 'aesthetic', 'doctors.html', "    } else if (d.provider_type === 'aesthetic') {   /* M276 */", "    } else if (false) {"),
  ('صفحةُ الحجز تقول «الطبيب» دائماً', 'aesthetic', 'book.html', "return aest ? { the: 'المختص'", "return false ? { the: 'المختص'"),
  ('بلا فلترٍ بالتقارير', 'aesthetic', 'provider-reports.html', '        <option value="aesthetic">اختصاصيو التجميل فقط</option>   <!-- M276 -->\n', ''),
  ('بلا تسميةٍ بالمستحقات', 'aesthetic', 'payouts.html', "  if (pt === 'aesthetic') return '✨ اختصاصي تجميل';   /* M276 */\n", ''),
  ('عنوانُ نافذة القالب بلا ترجمة', 'settings', 'i18n-en.js', '  "تعديل قالب": "Edit template",\n', ''),
  ('سطرُ مدة القالب بلا ترجمة', 'settings', 'i18n-en.js', "  [/^(\\d+) د — — بدون علاج —$/, '$1 min — — No treatment —'],\n", ''),
  ('الزيارةُ خدمةٌ واحدة دائماً', 'multi', 'book.html', "  if (at !== -1) next.splice(at, 1);\n  else {", "  if (at !== -1) next.splice(at, 1);\n  else { next = [];"),
  ('الأطباءُ دون تقاطع', 'multi', 'book.html', "    docs = docs.filter(function(d){ return ok[d.id]; });", ""),
  ('الزيارةُ بلا حدّ مدة', 'multi', 'book.html', "      : ((selSvc ? selSvc.dur : 0) + v.dur > SEL_MAX_MIN ?", "      : (false ?"),
  ('الأوقاتُ للخدمة الأولى وحدها', 'multi', 'book.html', "      p_types: selSvc.ids.length > 1 ? selSvc.ids : undefined   /* M275", "      p_types: undefined   /* M275"),
  ('الطلبُ بلا خدماته الإضافية', 'multi', 'book.html', "      p_types:    SVCS && selSvc && selSvc.ids.length > 1 ? selSvc.ids : undefined   /* M275 */", "      p_types:    undefined   /* M275 */"),
  ('«خدمات أخرى» ليست آخراً', 'multi', 'book.html', "cats = cats.filter(function(c){ return c; }).concat(['']);", "void 0;"),
  ('بلا تجميعٍ بالتصنيف', 'multi', 'book.html', "    var grouped = cats.length > 1;", "    var grouped = false;"),
  ('التصنيفُ لا يُحفظ', 'multi', 'settings.html', "v.online_category = cv || null; }", "void cv; }"),
  ('الأجهزةُ لا تدخل حارس التعارض', 'resources', 'appt-conflict.js', "      var needDev = !!cand.appointment_type_id;   /* M274: قالبٌ قد يحتاج جهازاً */", "      var needDev = false;"),
  ('عددُ الوحدات لا يُحترم', 'resources', 'appt-conflict.js', "      if (peak >= res[rid].quantity) out.push(", "      if (peak > res[rid].quantity) out.push("),
  ('جهازٌ بلا قالبٍ يحتاجه يُحسب', 'resources', 'appt-conflict.js', "        if ((types[x.appointment_type_id] || []).indexOf(rid) < 0) return;", ""),
  ('الطلبُ بلا غرفته', 'resources', 'appt-booking.js', "      _opSel.value = req.operatory_id;", "      void 0;"),
  ('القالبُ لا يحفظ أجهزته', 'resources', 'settings.html', "v.resource_ids = atChipsValue('fAtDevices', _atDevGhostIds);", "v.resource_ids = null;"),
  ('حذفُ الجهاز يترك معرّفه بالقوالب', 'resources', 'settings.html', "    await window.sb.from('appointment_types').update({ resource_ids: left.length ? left : null })", "    void (0 && left)"),
  ('حذفُ الجهاز بلا سؤال', 'resources', 'settings.html', "  if (!ok) return;\n  var res = await window.sb.from('clinic_resources').delete()", "  var res = await window.sb.from('clinic_resources').delete()"),
  ('الخدماتُ لا تُطلب', 'book', 'book.html', "    await loadServices();   /* M272 */\n", ""),
  ('خطوةُ الطبيب تختفي', 'book', 'book.html', "function svcNeedsDoc(){ return svcDoctors().length >= 2; }", "function svcNeedsDoc(){ return false; }"),
  ('الطلبُ بلا خدمة', 'book', 'book.html', "      p_type:     SVCS && selSvc ? selSvc.id : undefined,", "      p_type:     undefined,"),
  ('الطلبُ القديم يحمل مفتاحين جديدين', 'book', 'book.html', "      p_provider: SVCS && selSvc ? (selDoc || null) : undefined", "      p_provider: SVCS && selSvc ? (selDoc || null) : null"),
  ('الأوقاتُ لا تُجلب بعد «حُجز للتو»', 'book', 'book.html', "        await loadSvcSlots(true);   /* M272: الأوقات من جديد — الاسم والهاتف يبقيان */", "        void 0;"),
  ('«حُجز للتو» يمحو النموذج', 'book', 'book.html', "        await loadSvcSlots(true);   /* M272: الأوقات من جديد — الاسم والهاتف يبقيان */", "        await loadSvcSlots();"),
  ('أيامُ الخدمة = كل أيام الدوام', 'book', 'book.html', "  var days = SVCS ? svcDays() : buildDays();", "  var days = buildDays();"),
  ('«أي طبيب» يُرسل طبيباً', 'book', 'book.html', "      p_clinic: clinicId, p_type: selSvc.id, p_provider: selDoc || null,", "      p_clinic: clinicId, p_type: selSvc.id, p_provider: selDoc || 'D0',"),
  ('المساعدُ يظهر طبيباً للخدمة', 'settings', 'settings.html', "var k = d.provider_type || 'doctor'; return k === 'doctor' || k === 'aesthetic'; });", "return true; });"),
  ('الطبيبُ الغائب يُمحى عند الحفظ', 'settings', 'settings.html', "  var all = picked.concat(_atOnlineGhostIds.filter(function (id) { return picked.indexOf(id) === -1; }));", "  var all = picked;"),
  ('الحقلان لا يُحفظان', 'settings', 'settings.html', "      Object.assign(updatePayload, _onl);   // M272", ""),
  ('قاعدةٌ بلا M272 تُسقط الطبيب والملاحظات', 'settings', 'settings.html', "      if (res.error && _isOnlineColMissing(res.error)) {   // M272 ناقصة: احفظ الباقي ونبّه\n        delete updatePayload.online_bookable;", "      if (false) {\n        delete updatePayload.online_bookable;"),
  ('مفتاحُ اختيار الطبيب لا يُحفظ', 'settings', 'settings.html', "  if (_cd && !_cd.disabled) payload.booking_choose_doctor = !!_cd.checked;", ""),
  ('الملخّصُ بلا ترجمة', 'settings', 'i18n-en.js', "[/^(\\d+) (خدمة|خدمات): (.+) — يبدأ", "[/^XX(\\d+) (خدمة|خدمات): (.+) — يبدأ"),
  ('الطلبُ بلا سطر الخدمة', 'appts', 'appt-booking.js', "    +   bookingSvcLine(req)\n", ""),
  ('«تأكيد» بلا القالب', 'appts', 'appt-booking.js', "  if (req.appointment_type_id) {\n    var _tp", "  if (false) {\n    var _tp"),
  ('«تأكيد» بلا طبيب الطلب', 'appts', 'appt-booking.js', "      _pv.value = req.provider_id;", "      void 0;"),
]
# every mutant must find its anchor exactly once BEFORE anything runs: a lost anchor would make the served file fail,
# and that failure would be counted as «caught» — a mutant that tests nothing
lost = [n for n, sc, f, a, r in MUTS if open(os.path.join(ROOT, f), encoding='utf-8').read().count(a) != 1]
if lost:
    print('❌ طفراتٌ بلا مرساةٍ وحيدة (لا تختبر شيئاً): ' + ' · '.join(lost)); sys.exit(1)
red = 0
for name, sc, f, a, r in MUTS:
    MUT.clear(); MUT[f] = (a, r)
    try: bad = run_once(sc)
    except Exception as e: bad = [(False, 'exception', str(e)[:120])]
    if bad: red += 1
    else: print('MUTANT SURVIVED:', name)
MUT.clear()
print(('✅' if red == len(MUTS) else '❌') + ' الحجز الإلكتروني بالخدمات بمتصفحٍ حقيقي — الطفرات: %d/%d' % (red, len(MUTS)))
sys.exit(0 if red == len(MUTS) else 1)
