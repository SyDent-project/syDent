#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""18/12/2026 — زيارةُ المتابعة بخطوتها · «⏳ مستمر / ✅ اكتمل العلاج» عند إنهاء موعدها، على الصفحات الحقيقية بمتصفحٍ حقيقي
فوق القاعدة الوهمية (e2e/backend.py). طلبُ المالك (17/12): «كتب متابعة مع العلاج الاساسي ماكتب نوع المتابعة… المفروض ايضا يطلع
خيار اكتمل العلاج او لا»، وقراراه (18/12): يُسأل قبل إلغاء الزيارات المخطّطة الباقية · طلبُ المخبر المفتوح تنبيهٌ وسؤال ويُغيَّر منه.
  modal — نافذةُ «إنهاء الموعد + إكمال العلاجات»: الاسمُ «متابعة: حشو أقنية — معالجة لبية ارحاء» · «ضمن العلاج» لا «0» · الخياران تحت السطر،
          الافتراضيُّ «اكتمل» (لا زيارةَ باقية) أو «مستمر» (زيارةٌ باقية) · تنبيهُ المخبر تحت «اكتمل» · يختفيان بإلغاء تحديد السطر ·
          كلُّه داخل النافذة والشاشة — حاسوب/هاتف × فاتح/داكن × عربي/إنجليزي، صفرُ نصٍّ عربي بالإنجليزية (عدا بيانات العيادة)
  close — «اكتمل» ثم «خرج + إكمال المحدد» ⇒ الزيارةُ تكتمل ثم سؤال «اكتمل العلاج؟» بتنبيه المخبر ⇒ «اكتمل + تم التركيب»:
          الطلبُ «تم التركيب» ثم العلاجُ مكتمل
  keep  — «مستمر» ⇒ الزيارةُ تكتمل والعلاجُ يبقى قيد الإنجاز بلا أي سؤال ولا كتابة حالة
  dash  — لوحةُ التحكم: سؤالُ «خرج» يسمّي الزيارةَ بخطوتها وموضع علاجها و«ضمن العلاج»
  leave — M309 (بلاغ ربا 31/12/2026): «خرج + إكمال المحدد» ثم محاولةُ ترك الصفحة أثناء الحفظ ⇒ النافذةُ «جارٍ الحفظ…» بأزرارٍ معطّلة والمتصفحُ
          يسأل؛ ولو تُركت فالزيارةُ والموعدُ مكتملان معاً وبلا زرّ «خرج» ببطاقة المريض · فشلُ الحفظ يُبقي النافذة ولا يكتب شيئاً
  card  — بطاقةُ المريض: «✅ إكمال» زيارةِ متابعةٍ مخطّطة ⇒ «اكتمل العلاج؟» — «اكتمل» يغلقه ويُسقط الزيارةَ الملغاة من الجدول · «لا» لا يكتب
--self-test: كلُّ طفرةٍ (ملفٌ يُخدَّم معدَّلاً) يجب أن تُسقط سيناريوها."""
import os, sys, re, time
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'e2e'))
try:
    from playwright.sync_api import sync_playwright
except ImportError:
    print('⏭️  playwright غير مثبت — تخطّي مثبت اكتمال المتابعة'); sys.exit(0)
import json
from backend import *
SELF = '--self-test' in sys.argv
PORT = 8902 + (1 if SELF else 0)
serve(PORT)
BASE = 'http://127.0.0.1:%d/' % PORT
FAILS, N, CTXS, MUT = [], [0], [], {}
SHOTS = os.environ.get('FU_SHOTS')
class Bite(Exception): pass
def ok(tag, c, info=''):
    N[0] += 1
    if not c:
        FAILS.append(tag + (' — ' + str(info)[:300] if info != '' else ''))
        if SELF: raise Bite(tag)

TODAY = time.strftime('%Y-%m-%d')
def day():   # سيناريو يبدأ قبل منتصف الليل بثوانٍ يعبر ليومٍ ثانٍ (الصفحةُ تقرأ الساعة والموعدُ بتاريخ الأمس) — فشلٌ بلا علّة رُئي 02/01/2027 00:00 UTC
    global TODAY
    left = 86400 - (time.localtime().tm_hour * 3600 + time.localtime().tm_min * 60 + time.localtime().tm_sec)
    if left < 75: time.sleep(left + 1)
    TODAY = time.strftime('%Y-%m-%d')
AR_RE = re.compile('[؀-ۿ]')
CLINIC_DATA = ('معالجة لبية ارحاء', 'سامر خليل', 'د. أيهم', 'مخبر النور', 'تاج زركون')

def mk_db(extra_planned=False, lab=True, step='حشو أقنية'):
    day(); db = base_db()
    for r in db.t['treatments']:
        for k in ('root_post', 'denture_svc', 'multi_visit', 'pulpotomy'): r.setdefault(k, None)
        r.setdefault('accepts_units', False)
    S = lambda sid, **kw: dict({'id': sid, 'doctor_id': UID, 'patient_id': 'P1', 'appointment_id': None, 'type': 'معالجة لبية ارحاء', 'description': 'معالجة لبية ارحاء', 'cost': 0, 'currency': 'SYP',
        'date': TODAY, 'status': 'planned', 'tooth_num': None, 'surface': None, 'quadrant': None, 'arch': None, 'provider_id': 'D0', 'notes': None, 'treatment_key': None,
        'parent_id': None, 'plan_option': None, 'followup_state': None, 'created_at': TODAY + 'T09:00:00Z'}, **kw)
    db.t['ledger_sessions'] = [
        S('B1', status='completed', cost=80000, date='2026-12-01', tooth_num='36', surface='R1R2', treatment_key=None, followup_state='open'),
        S('K0', status='completed', type='متابعة — معالجة لبية ارحاء', description='ضماد دوائي', parent_id='B1', date='2026-12-08'),
        S('K1', type='متابعة — معالجة لبية ارحاء', description=step, parent_id='B1', appointment_id='A1'),
    ]
    if extra_planned:
        db.t['ledger_sessions'].append(S('K2', type='متابعة — معالجة لبية ارحاء', description='حشو أقنية', parent_id='B1', date='2026-12-30'))
    ap = lambda aid, t: {'id': aid, 'doctor_id': UID, 'patient_id': 'P1', 'patient_name': 'سامر خليل', 'date': TODAY, 'time': t, 'duration': 30, 'status': 'confirmed',
        'is_planned': False, 'provider_id': 'D0', 'type': 'متابعة', 'notes': None, 'arrived_at': TODAY + 'T09:00:00Z', 'seated_at': TODAY + 'T09:05:00Z', 'dismissed_at': None,
        'created_at': TODAY + 'T08:00:00Z'}
    db.t['appointments'] = [ap('A1', '10:00')]
    db.t['teeth_status'] = []
    db.t['labs'] = [{'id': 'L1', 'doctor_id': UID, 'name': 'مخبر النور'}]
    db.t['lab_orders'] = [{'id': 'O1', 'doctor_id': UID, 'patient_id': 'P1', 'session_id': 'B1', 'appointment_id': None, 'lab_id': 'L1', 'work_type': 'تاج زركون',
                           'status': 'received', 'stages': None, 'stage_idx': None, 'tooth_num': '36', 'cost': 0, 'currency': 'SYP', 'date_sent': '2026-12-02'}] if lab else []
    def set_state(a):   # مرآةُ M241 session_followup_set_state ('closed' يلغي الزيارات المخطّطة)
        b = next((x for x in db.rows('ledger_sessions') if x['id'] == a.get('p_session')), None)
        if not b or b.get('parent_id') or b.get('status') != 'completed': return {'__error__': 'followup_base_invalid'}
        drop = 0
        if a.get('p_state') in ('closed', 'stopped'):
            keep = [x for x in db.rows('ledger_sessions') if not (x.get('parent_id') == b['id'] and x.get('status') == 'planned')]
            drop = len(db.rows('ledger_sessions')) - len(keep); db.t['ledger_sessions'] = keep
        b['followup_state'] = a.get('p_state')
        return {'id': b['id'], 'state': b['followup_state'], 'reason': None, 'dropped': drop}
    def lab_status(a):  # مرآةُ M207 داخل السلّم
        o = next((x for x in db.rows('lab_orders') if x['id'] == a.get('p_order')), None)
        if not o: return {'__error__': 'lab_status_not_allowed'}
        o['status'] = a.get('p_status'); return o
    db.rpc['session_followup_set_state'] = set_state
    db.rpc['lab_order_set_status'] = lab_status
    db.rpc['realloc_patient_splits'] = []
    return db

def page(b, db, url, w, h, theme, lang):
    ctx = context(b, db, w, h, theme, lang); CTXS.append(ctx)
    def serve_mut(rt):
        name = rt.request.url.split('?')[0].split('/')[-1]
        if name in MUT:
            s = open(os.path.join(ROOT, name), encoding='utf-8').read(); a, r = MUT[name]
            if a not in s: raise RuntimeError('طفرةٌ بلا مرساة: ' + name)
            ct = 'text/html; charset=utf-8' if name.endswith('.html') else ('text/css; charset=utf-8' if name.endswith('.css') else 'application/javascript; charset=utf-8')
            return rt.fulfill(status=200, content_type=ct, body=s.replace(a, r))
        return rt.fallback()
    ctx.route('http://127.0.0.1:%d/**' % PORT, serve_mut)
    p = ctx.new_page(); p.set_default_timeout(20000); errs = []
    p.on('pageerror', lambda e: errs.append(str(e)[:300]))
    p.goto(BASE + url, wait_until='domcontentloaded')
    return ctx, p, errs

def open_modal(p):
    p.wait_for_function("typeof openDismissedCompleteModal === 'function' && typeof sessionsByAppt !== 'undefined' && (sessionsByAppt['A1']||[]).length === 1 && !!window.SyApptFu", timeout=30000)
    p.wait_for_timeout(700)
    p.evaluate("openDismissedCompleteModal('A1')")
    p.wait_for_function("(function(){var r=document.querySelector('#dcmPlannedList .dcm-row[data-fu-base]');return !!r && !!r.querySelector('.dcm-fu-pill.on')})()", timeout=15000)
    p.wait_for_timeout(900)   # dcmFuLoad (قراءةُ العلاج وزياراته ومخبره) ثم الترجمة

STATE_JS = """()=>{var m=document.querySelector('#dismissedCompleteModal .modal'), r=document.querySelector('#dcmPlannedList .dcm-row[data-fu-base]');
  if(!m||!r) return null; var mr=m.getBoundingClientRect(), vw=innerWidth;
  var pills=Array.from(r.querySelectorAll('.dcm-fu-pill')).map(function(b){var x=b.getBoundingClientRect();return {t:b.textContent.trim(),on:b.classList.contains('on'),
    vis:x.width>0&&x.height>0, inside:x.left>=mr.left-1&&x.right<=mr.right+1&&x.left>=-1&&x.right<=vw+1, h:x.height};});
  var note=r.querySelector('.dcm-fu-note'), nr=note?note.getBoundingClientRect():null;
  return {row:r.innerText, modal:m.innerText, fu:r.getAttribute('data-fu'), pills:pills, note:note?note.textContent:'', noteVis:!!nr&&nr.height>0,
    noteInside:!nr||nr.height===0||(nr.left>=mr.left-1&&nr.right<=mr.right+1), modalInside:mr.left>=-1&&mr.right<=vw+1};}"""

def sc_modal(b):
    for w, h, theme, lang in ((1366, 768, 'light', 'ar'), (390, 844, 'dark', 'ar'), (1366, 768, 'dark', 'en'), (390, 844, 'light', 'en')):
        T = 'modal[%d %s %s]' % (w, theme, lang)
        db = mk_db(); ctx, p, errs = page(b, db, 'appointments.html', w, h, theme, lang)
        open_modal(p); s = p.evaluate(STATE_JS)
        ok(T + ': rendered', bool(s), s)
        if not s: ctx.close(); continue
        if lang == 'ar':
            ok(T + ': the visit is named by its step and treatment', 'متابعة: حشو أقنية — معالجة لبية ارحاء' in s['row'], s['row'][:200])
            ok(T + ': «ضمن العلاج», not «0»', 'ضمن العلاج' in s['row'] and not re.search(r'(^|\s)0(\.00)?\s', s['row']), s['row'][:200])
            ok(T + ': its treatment\'s place', 'السن 36' in s['row'], s['row'][:200])
            ok(T + ': two choices', [x['t'] for x in s['pills']] == ['⏳ مستمر', '✅ اكتمل العلاج'], s['pills'])
            ok(T + ': lab warning under «اكتمل»', s['noteVis'] and 'تاج زركون' in s['note'] and 'ستُسأل قبل الإغلاق' in s['note'], s['note'])
        else:
            ok(T + ': the visit is named by its step (English)', 'Follow-up: Canal obturation — معالجة لبية ارحاء' in s['row'], s['row'][:200])
            ok(T + ': «Part of the treatment»', 'Part of the treatment' in s['row'], s['row'][:200])
            ok(T + ': two choices (English)', [x['t'] for x in s['pills']] == ['⏳ Ongoing', '✅ The treatment is complete'], s['pills'])
            left = s['modal']
            for d in CLINIC_DATA: left = left.replace(d, '')
            ok(T + ': no Arabic left in the modal (clinic data aside)', not AR_RE.search(left), [l for l in left.split('\n') if AR_RE.search(l)][:3])
        ok(T + ': default «اكتمل» — nothing else planned', s['fu'] == 'close' and s['pills'][1]['on'] and not s['pills'][0]['on'], s['pills'])
        ok(T + ': choices visible, tappable and inside the modal and screen', all(x['vis'] and x['inside'] and x['h'] >= 30 for x in s['pills']) and s['noteInside'] and s['modalInside'], s['pills'])
        if SHOTS: p.screenshot(path=os.path.join(SHOTS, 'modal-%d-%s-%s.png' % (w, theme, lang)))
        p.click('#dcmPlannedList .dcm-fu-pill[data-v="open"]'); p.wait_for_timeout(200); s2 = p.evaluate(STATE_JS)
        ok(T + ': «مستمر» picked, the row stays ticked, the warning hides', s2['fu'] == 'open' and s2['pills'][0]['on'] and not s2['noteVis']
           and p.evaluate("document.querySelector('#dcmPlannedList .dcm-row').getAttribute('data-checked')") == '1', s2)
        p.click('#dcmPlannedList .dcm-row .dcm-chk', force=True); p.wait_for_timeout(200)
        ok(T + ': unticking the row hides its choice', p.evaluate("getComputedStyle(document.querySelector('#dcmPlannedList .dcm-fu')).display") == 'none')
        ok(T + ': nothing written while choosing', not [x for x in db.writes if x[0] in ('ledger_sessions', 'appointments', 'lab_orders')]
           and not [n for n, _ in db.rpc_calls if n in ('session_followup_set_state', 'lab_order_set_status')], db.writes[:3])
        ok(T + ': zero JS errors', not errs, errs[:2]); ctx.close()
    db = mk_db(extra_planned=True); ctx, p, errs = page(b, db, 'appointments.html', 1366, 768, 'light', 'ar')
    open_modal(p); s = p.evaluate(STATE_JS)
    ok('modal+planned: default «مستمر» while another visit is planned', s and s['fu'] == 'open' and s['pills'][0]['on'], s and s['pills'])
    p.click('#dcmPlannedList .dcm-fu-pill[data-v="close"]'); p.wait_for_timeout(200); s = p.evaluate(STATE_JS)
    ok('modal+planned: «اكتمل» warns that it will ask before cancelling the other visit', 'له زيارة مخطّطة أخرى — ستُسأل قبل إلغائها.' in s['note'] and s['noteVis'], s['note'])
    ok('modal+planned: zero JS errors', not errs, errs[:2]); ctx.close()
    # قرارُ المالك (18/12): «اكتمل» افتراضاً لخطوةٍ نهائية وحدها — خطوةٌ وسيطة أو بلا خطوة أو علاجٌ بلا خطواتٍ نهائية ⇒ «مستمر»
    for step, typ, want, why in (('غسل أقنية', None, 'open', 'a middle step'), ('', None, 'open', 'no step'), ('تحضير أقنية · حشو أقنية', None, 'close', 'combined steps holding a final one'),
                                 ('مراجعة', 'بتر لب', 'open', 'a treatment type without final steps (pediatric)')):
        db = mk_db(lab=False, step=step)
        if typ:
            for x in db.rows('ledger_sessions'):
                if x['id'] == 'B1': x['type'] = typ
                if x.get('parent_id') == 'B1': x['type'] = 'متابعة — ' + typ
        ctx, p, errs = page(b, db, 'appointments.html', 1366, 768, 'light', 'ar')
        open_modal(p); s2 = p.evaluate(STATE_JS)
        ok('modal/default: %s ⇒ «%s»' % (why, 'مستمر' if want == 'open' else 'اكتمل'), s2 and s2['fu'] == want, s2 and (s2['fu'], s2['row'][:120]))
        ok('modal/default %s: zero JS errors' % why, not errs, errs[:2]); ctx.close()

def dialog(p, ms=15000):
    p.wait_for_selector('.sy-dialog', timeout=ms); p.wait_for_timeout(300)
    return p.inner_text('.sy-dialog')

def sc_close(b):
    db = mk_db(extra_planned=True); ctx, p, errs = page(b, db, 'appointments.html', 390, 844, 'light', 'ar')
    open_modal(p)
    p.click('#dcmPlannedList .dcm-fu-pill[data-v="close"]'); p.wait_for_timeout(150)
    p.evaluate("setTimeout(function(){ dismissedConfirmComplete(); }, 0)")
    txt = dialog(p)
    ok('close: «اكتمل العلاج؟» asked after the visit completed', 'اكتمل العلاج؟' in txt and 'هل اكتمل علاج «معالجة لبية ارحاء — سن 36»؟' in txt, txt[:300])
    k1 = next((x for x in db.rows('ledger_sessions') if x['id'] == 'K1'), {})
    ok('close: the visit itself is already completed', k1.get('status') == 'completed', k1)
    ok('close: the question names the open lab order and the planned visit it cancels', 'تاج زركون' in txt and 'مخبر النور' in txt and 'تم الاستلام من المخبر' in txt
       and 'زيارته المخطّطة (30/12/2026) تُلغى' in txt, txt[:400])
    ok('close: «اكتمل + تم التركيب» offered, «لا» keeps it', '✅ اكتمل العلاج + طلب المخبر «تم التركيب»' in txt and 'لا، يبقى قيد الإنجاز' in txt, txt[:400])
    if SHOTS: p.screenshot(path=os.path.join(SHOTS, 'close-question-390.png'))
    p.locator('.sy-dialog .sy-dialog-choice').nth(1).click()
    until = time.time() + 15
    while time.time() < until and next(x for x in db.rows('ledger_sessions') if x['id'] == 'B1').get('followup_state') != 'closed': p.wait_for_timeout(150)
    names = [n for n, a in db.rpc_calls if n in ('lab_order_set_status', 'session_followup_set_state')]
    b1 = next(x for x in db.rows('ledger_sessions') if x['id'] == 'B1')
    ok('close: the lab order becomes «تم التركيب» first, then the treatment closes', names == ['lab_order_set_status', 'session_followup_set_state']
       and db.rows('lab_orders')[0]['status'] == 'delivered' and b1['followup_state'] == 'closed', (names, b1.get('followup_state')))
    ok('close: the other planned visit is cancelled with it', not any(x['id'] == 'K2' for x in db.rows('ledger_sessions')))
    ok('close: zero JS errors', not errs, errs[:2]); ctx.close()
    # «لا» بالسؤال ⇒ يبقى قيد الإنجاز
    db = mk_db(extra_planned=True); ctx, p, errs = page(b, db, 'appointments.html', 1366, 768, 'dark', 'ar')
    open_modal(p); p.click('#dcmPlannedList .dcm-fu-pill[data-v="close"]'); p.wait_for_timeout(150)
    p.evaluate("setTimeout(function(){ dismissedConfirmComplete(); }, 0)"); dialog(p)
    p.click('.sy-dialog .btn-sy-cancel'); p.wait_for_timeout(1200)
    b1 = next(x for x in db.rows('ledger_sessions') if x['id'] == 'B1')
    ok('close/«لا»: the treatment stays in progress, its visit and lab order untouched', b1['followup_state'] == 'open' and any(x['id'] == 'K2' for x in db.rows('ledger_sessions'))
       and db.rows('lab_orders')[0]['status'] == 'received' and not [n for n, a in db.rpc_calls if n in ('lab_order_set_status', 'session_followup_set_state')], b1)
    ok('close/«لا»: zero JS errors', not errs, errs[:2]); ctx.close()
    # «اكتمل» ولا زيارةَ باقية ولا مخبر ⇒ يُغلق مباشرةً بلا سؤالٍ ثانٍ (القرارُ اتُّخذ بالنافذة)
    db = mk_db(lab=False); ctx, p, errs = page(b, db, 'appointments.html', 1366, 768, 'light', 'ar')
    open_modal(p)
    s = p.evaluate(STATE_JS); ok('close/direct: default «اكتمل», no warning', s['fu'] == 'close' and not s['noteVis'], s)
    p.evaluate("setTimeout(function(){ dismissedConfirmComplete(); }, 0)")
    until = time.time() + 15
    while time.time() < until and next(x for x in db.rows('ledger_sessions') if x['id'] == 'B1').get('followup_state') != 'closed': p.wait_for_timeout(150)
    ok('close/direct: closed at once, no second question', next(x for x in db.rows('ledger_sessions') if x['id'] == 'B1')['followup_state'] == 'closed' and p.locator('.sy-dialog').count() == 0)
    ok('close/direct: zero JS errors', not errs, errs[:2]); ctx.close()

def sc_keep(b):
    db = mk_db(); ctx, p, errs = page(b, db, 'appointments.html', 1366, 768, 'light', 'en')
    open_modal(p); p.click('#dcmPlannedList .dcm-fu-pill[data-v="open"]'); p.wait_for_timeout(150)
    p.evaluate("setTimeout(function(){ dismissedConfirmComplete(); }, 0)")
    until = time.time() + 15
    while time.time() < until and next(x for x in db.rows('ledger_sessions') if x['id'] == 'K1').get('status') != 'completed': p.wait_for_timeout(150)
    p.wait_for_timeout(1200)
    b1 = next(x for x in db.rows('ledger_sessions') if x['id'] == 'B1')
    ok('keep: the visit completes, the treatment stays in progress, nothing asked', next(x for x in db.rows('ledger_sessions') if x['id'] == 'K1')['status'] == 'completed'
       and b1['followup_state'] == 'open' and p.locator('.sy-dialog').count() == 0 and not [n for n, a in db.rpc_calls if n == 'session_followup_set_state'], b1)
    ok('keep: zero JS errors', not errs, errs[:2]); ctx.close()

BUSY_JS = """()=>{var o=document.getElementById('dismissedCompleteModal'),m=o.querySelector('.modal').getBoundingClientRect();
  return {open:o.classList.contains('open'), busy:o.classList.contains('dcm-busy'), off:Array.from(o.querySelectorAll('button')).every(function(x){return x.disabled}),
    foot:o.querySelector('.modal-footer').innerText, inside:m.left>=-1&&m.right<=innerWidth+1&&Array.from(o.querySelectorAll('.modal-footer button')).every(function(x){var r=x.getBoundingClientRect();return r.left>=m.left-1&&r.right<=m.right+1})}}"""

def drop(held):
    for r in held:
        try: r.abort()
        except Exception: pass

def sc_leave(b):
    K = lambda db, t, i: next(x for x in db.rows(t) if x['id'] == i)
    for w, h, theme, lang, stay in ((1366, 768, 'light', 'ar', True), (390, 844, 'dark', 'ar', False), (1366, 768, 'dark', 'en', False), (390, 844, 'light', 'en', True)):
        T = 'leave[%d %s %s %s]' % (w, theme, lang, 'stay' if stay else 'leave')
        db = mk_db(lab=False, step='غسل أقنية'); ctx, p, errs = page(b, db, 'appointments.html', w, h, theme, lang)
        held, asked = [], []
        def slow(rt):   # قراءةُ الحسابات معلّقة = النتُ البطيء الذي قُطعت عنده السلسلة
            if rt.request.method == 'GET' and held is not None and slow.on: held.append(rt)
            else: rt.fallback()
        slow.on = False; ctx.route('**/rest/v1/ledger_payments*', slow)
        def dlg(d): asked.append(d.type); (d.dismiss() if stay else d.accept())
        p.on('dialog', dlg)
        open_modal(p); slow.on = True
        p.click('#dcmConfirmBtn'); until = time.time() + 15
        while time.time() < until and not held: p.wait_for_timeout(100)
        s = p.evaluate(BUSY_JS); ap, k1 = K(db, 'appointments', 'A1'), K(db, 'ledger_sessions', 'K1')
        ok(T + ': while saving the window stays, busy, every button off', s['open'] and s['busy'] and s['off'] and s['inside'], s)
        ok(T + ': it says so', ('⏳ Saving…' if lang == 'en' else '⏳ جارٍ الحفظ…') in s['foot'] and (lang == 'ar' or not AR_RE.search(s['foot'])), s['foot'])
        ok(T + ': the visit, «completed» and the checkout are already saved together', k1['status'] == 'completed' and ap['status'] == 'completed' and bool(ap['dismissed_at'])
           and [n for n, _ in db.rpc_calls].count('complete_appt_visit') == 1, (k1['status'], ap['status'], ap['dismissed_at']))
        if SHOTS: p.screenshot(path=os.path.join(SHOTS, 'busy-%d-%s-%s.png' % (w, theme, lang)))
        p.keyboard.press('Escape'); p.wait_for_timeout(150); ok(T + ': Escape does not close it', p.evaluate(BUSY_JS)['open'])
        try: p.evaluate("setTimeout(function(){ location.href = 'patients.html'; }, 0)"); p.wait_for_timeout(900)
        except Exception: pass
        ok(T + ': the browser asked before leaving', asked == ['beforeunload'], asked)
        slow.on = False
        if stay:
            for r in held: db.handle(r)
            p.wait_for_function("!document.getElementById('dismissedCompleteModal').classList.contains('open')", timeout=15000); p.wait_for_timeout(900)
            acts = [x[2].get('action_type') for x in db.writes if x[0] == 'audit_log' and isinstance(x[2], dict)]
            ok(T + ': stayed — finished, both log lines written once', acts.count('appointment.bulk_complete') == 1 and acts.count('appointment.stamp') == 1, acts)
            p.evaluate("setTimeout(function(){ location.href = 'patients.html'; }, 0)"); p.wait_for_url('**/patients.html*', timeout=15000)
            ok(T + ': once saved, leaving asks nothing', asked == ['beforeunload'], asked)
        else:
            drop(held); p.wait_for_url('**/patients.html*', timeout=15000)
            p.goto(BASE + 'patient-profile.html?id=P1', wait_until='domcontentloaded')
            p.wait_for_function("typeof ppApptNextStage === 'function' && typeof allAppointmentsForTl !== 'undefined' && allAppointmentsForTl.some(function(a){return a.id==='A1';})", timeout=30000)
            r = p.evaluate("(function(){var a=allAppointmentsForTl.filter(function(x){return x.id==='A1'})[0];return [a.status, !!a.dismissed_at, ppApptStageBtnHtml(a, toDay())];})()")
            ok(T + ': left anyway — the card shows it completed, no «خرج» button (the reported case)', r == ['completed', True, ''], r)
        ok(T + ': zero JS errors', not errs, errs[:2]); ctx.close()
    # فشلُ الحفظ ⇒ لا شيءَ مكتوب والنافذةُ تبقى · الضغطةُ الثانية تنجح
    for lang in ('ar', 'en'):
        db = mk_db(lab=False, step='غسل أقنية'); good = db.rpc['complete_appt_visit']; db.rpc['complete_appt_visit'] = lambda a: {'__error__': 'boom'}
        ctx, p, errs = page(b, db, 'appointments.html', 390, 844, 'light', lang); open_modal(p)
        p.click('#dcmConfirmBtn'); p.wait_for_timeout(700)
        s = p.evaluate(BUSY_JS); txt = p.inner_text('body')
        ok('leave/fail[%s]: nothing saved, the message says so, the window is ready again' % lang, K(db, 'ledger_sessions', 'K1')['status'] == 'planned' and not K(db, 'appointments', 'A1')['dismissed_at']
           and s['open'] and not s['busy'] and not s['off'] and ('nothing was saved' if lang == 'en' else 'لم يُحفظ شيء') in txt, (s, txt))
        if SHOTS: p.screenshot(path=os.path.join(SHOTS, 'fail-%s.png' % lang))
        db.rpc['complete_appt_visit'] = good; p.click('#dcmConfirmBtn')
        p.wait_for_function("!document.getElementById('dismissedCompleteModal').classList.contains('open')", timeout=15000)
        ok('leave/fail[%s]: pressing again completes it' % lang, K(db, 'appointments', 'A1')['status'] == 'completed' and K(db, 'ledger_sessions', 'K1')['status'] == 'completed')
        ok('leave/fail[%s]: zero JS errors' % lang, not errs, errs[:2]); ctx.close()
    # «فقط تسجيل الخروج» ولوحةُ التحكم «لم يُنجز»: الفكُّ والختمُ معاً
    for T, url in (('skip', 'appointments.html'), ('dash', 'index.html')):
        db = mk_db(lab=False); ctx, p, errs = page(b, db, url, 1366, 768, 'light', 'ar')
        if T == 'skip': open_modal(p); p.click('#dcmSkipBtn')
        else:
            p.wait_for_function("typeof recordDashApptTime === 'function' && typeof _dashUid !== 'undefined' && !!_dashUid && _dashApptsToday.length > 0", timeout=30000); p.wait_for_timeout(600)
            p.evaluate("setTimeout(function(){ recordDashApptTime('A1', 'dismissed_at', null); }, 0)")
            dialog(p); p.click('.sy-dialog .btn-sy-cancel'); p.wait_for_timeout(500); dialog(p); p.click('.sy-dialog .btn-sy-ok')
        until = time.time() + 15
        while time.time() < until and not K(db, 'appointments', 'A1')['dismissed_at']: p.wait_for_timeout(100)
        p.wait_for_timeout(900); k1, ap = K(db, 'ledger_sessions', 'K1'), K(db, 'appointments', 'A1')
        ok('leave/%s: checked out, the visit detached and still planned, in one call' % T, bool(ap['dismissed_at']) and ap['status'] == 'confirmed' and k1['appointment_id'] is None and k1['status'] == 'planned'
           and [n for n, _ in db.rpc_calls].count('complete_appt_visit') == 1 and not [x for x in db.writes if x[0] in ('appointments', 'ledger_sessions')], (ap['status'], k1['appointment_id'], db.writes[-3:]))
        ok('leave/%s: nothing left asking before leaving' % T, not p.evaluate('SyLeave.held()')); ok('leave/%s: zero JS errors' % T, not errs, errs[:2]); ctx.close()

def sc_dash(b):
    db = mk_db(); ctx, p, errs = page(b, db, 'index.html', 1366, 768, 'light', 'ar')
    p.wait_for_function("typeof recordDashApptTime === 'function' && typeof _dashUid !== 'undefined' && !!_dashUid", timeout=30000); p.wait_for_timeout(800)
    p.evaluate("setTimeout(function(){ recordDashApptTime('A1', 'dismissed_at', null); }, 0)")
    txt = dialog(p)
    ok('dash: the «dismissed» question names the visit by its step, its treatment\'s place and «ضمن العلاج»', '«متابعة: حشو أقنية — معالجة لبية ارحاء — السن 36 (كل الجذور) — ضمن العلاج»' in txt, txt[:300])
    ok('dash: no «0 ل.س»', '0 ل.س' not in txt, txt[:300])
    ok('dash: zero JS errors', not errs, errs[:2]); ctx.close()

def sc_card(b):
    """مراجعة 18/12: زيارةُ متابعةٍ مخطّطة تُكمَل من بطاقة المريض («✅ إكمال») ⇒ «اكتمل العلاج؟» كذلك."""
    for pick, T in ((0, 'card/اكتمل'), (None, 'card/لا')):
        db = mk_db(extra_planned=True, lab=False); ctx, p, errs = page(b, db, 'patient-profile.html?id=P1', 390, 844, 'dark', 'ar')
        p.wait_for_function("typeof completeSessionFromProfile === 'function' && typeof sessions !== 'undefined' && sessions.some(function(s){return s.id==='K1';}) && !!window.SyApptFu", timeout=30000)
        p.wait_for_timeout(700)
        p.evaluate("setTimeout(function(){ completeSessionFromProfile('K1'); }, 0)")
        dialog(p); p.click('.sy-dialog .btn-sy-ok')   # تأكيدُ الإكمال نفسه
        p.wait_for_function("(function(){var d=document.querySelector('.sy-dialog');return !!d && /اكتمل العلاج؟/.test(d.innerText)})()", timeout=15000); p.wait_for_timeout(300)
        txt = p.inner_text('.sy-dialog')
        ok(T + ': the visit completed, then «اكتمل العلاج؟» naming the visit it cancels', next(x for x in db.rows('ledger_sessions') if x['id'] == 'K1')['status'] == 'completed'
           and 'هل اكتمل علاج «معالجة لبية ارحاء — سن 36»؟' in txt and 'زيارته المخطّطة (30/12/2026) تُلغى' in txt, txt[:300])
        if pick is None:
            p.click('.sy-dialog .btn-sy-cancel'); p.wait_for_timeout(800)
            ok(T + ': «لا» keeps it in progress, nothing written', next(x for x in db.rows('ledger_sessions') if x['id'] == 'B1')['followup_state'] == 'open'
               and not [n for n, _ in db.rpc_calls if n == 'session_followup_set_state'] and any(x['id'] == 'K2' for x in db.rows('ledger_sessions')))
        else:
            p.locator('.sy-dialog .sy-dialog-choice').nth(pick).click()
            p.wait_for_function("(function(){var b=sessions.find(function(s){return s.id==='B1';});return !!b && b.followup_state==='closed' && !sessions.some(function(s){return s.id==='K2';})})()", timeout=15000)
            ok(T + ': closed in the database and on the card (the cancelled visit gone)', next(x for x in db.rows('ledger_sessions') if x['id'] == 'B1')['followup_state'] == 'closed'
               and not any(x['id'] == 'K2' for x in db.rows('ledger_sessions')))
        ok(T + ': zero JS errors', not errs, errs[:2]); ctx.close()

def sc_cardleave(b):
    """M309 للبطاقة: «✅ إكمال» من جدول الجلسات لعلاجٍ مربوطٍ بموعد اليوم ⇒ الموعدُ يكتمل معه بكتابةٍ واحدة — ولو تُركت الصفحة أثناء الحفظ."""
    K = lambda db, t, i: next(x for x in db.rows(t) if x['id'] == i)
    def start(db, w, h, theme, lang, sid='K1', stay=True):
        ctx, p, errs = page(b, db, 'patient-profile.html?id=P1', w, h, theme, lang); held, asked = [], []
        def slow(rt): held.append(rt) if slow.on else rt.fallback()
        slow.on = False; ctx.route('**/rest/v1/rpc/realloc_patient_splits*', slow); ctx.route('**/rest/v1/audit_log*', slow)
        p.on('dialog', lambda d: (asked.append(d.type), d.dismiss() if stay else d.accept()))
        p.wait_for_function("typeof completeSessionFromProfile === 'function' && typeof sessions !== 'undefined' && sessions.some(function(s){return s.id==='%s';}) && !!window.SyApptFu && allAppointmentsForTl.length > 0" % sid, timeout=30000); p.wait_for_timeout(700)
        p.evaluate("setTimeout(function(){ completeSessionFromProfile('%s'); }, 0)" % sid); dialog(p); slow.on = True
        p.click('.sy-dialog .btn-sy-ok'); until = time.time() + 15
        while time.time() < until and not held: p.wait_for_timeout(100)
        return ctx, p, errs, held, asked, slow
    def go(p):
        try: p.evaluate("setTimeout(function(){ location.href = 'patients.html'; }, 0)"); p.wait_for_timeout(900)
        except Exception: pass
    for w, h, theme, lang, stay in ((1366, 768, 'light', 'ar', True), (390, 844, 'dark', 'en', False)):
        T = 'cardleave[%d %s %s]' % (w, lang, 'stay' if stay else 'leave')
        db = mk_db(lab=False); ctx, p, errs, held, asked, slow = start(db, w, h, theme, lang, stay=stay)
        ap, k1 = K(db, 'appointments', 'A1'), K(db, 'ledger_sessions', 'K1')
        ok(T + ': while the rest is still saving, the visit and its appointment are already completed together', k1['status'] == 'completed' and ap['status'] == 'completed'
           and [n for n, _ in db.rpc_calls].count('complete_appt_visit') == 1 and not [x for x in db.writes if x[0] in ('appointments', 'ledger_sessions')], (k1['status'], ap['status'], db.writes[-3:]))
        r = p.evaluate("""(function(){var a=allAppointmentsForTl.filter(function(x){return x.id==='A1'})[0];return [a.status, ppApptStageBtnHtml(a, toDay()), document.querySelectorAll('[data-appt-act="stage"][data-id="A1"]').length];})()""")
        ok(T + ': no «خرج» button left on the card, without a reload', r == ['completed', '', 0], r)
        go(p); ok(T + ': the browser asked before leaving', asked == ['beforeunload'], asked); slow.on = False
        if stay:
            for x in held: db.handle(x)
            dialog(p); p.click('.sy-dialog .btn-sy-cancel'); p.wait_for_timeout(700)   # «اكتمل العلاج؟» ⇒ لا
            acts = [x[2].get('action_type') for x in db.writes if x[0] == 'audit_log' and isinstance(x[2], dict)]
            ok(T + ': both lines are in the log', acts.count('session.complete') == 1 and acts.count('appointment.status_change') == 1, acts)
            ok(T + ': nothing left asking', not p.evaluate('SyLeave.held()'))
        else: drop(held)
        ok(T + ': zero JS errors', not errs, errs[:2]); ctx.close()
    # علاجٌ آخر ما زال مخطّطاً على الموعد ⇒ يبقى مفتوحاً · موعدٌ بلا تاريخ ⇒ كما كان · فشلُ الحفظ ⇒ لا شيء
    for T in ('another', 'undated', 'fail'):
        db = mk_db(lab=False)
        if T == 'another': db.t['ledger_sessions'].append(dict(K(db, 'ledger_sessions', 'K1'), id='K3', description='مراجعة'))
        if T == 'undated': K(db, 'appointments', 'A1').update({'is_planned': True, 'date': None, 'time': None, 'arrived_at': None, 'seated_at': None})
        if T == 'fail': db.rpc['complete_appt_visit'] = lambda a: {'__error__': 'boom'}
        ctx, p, errs = page(b, db, 'patient-profile.html?id=P1', 1366, 768, 'light', 'ar')
        p.wait_for_function("typeof completeSessionFromProfile === 'function' && typeof sessions !== 'undefined' && sessions.some(function(s){return s.id==='K1';}) && !!window.SyApptFu", timeout=30000); p.wait_for_timeout(700)
        p.evaluate("setTimeout(function(){ completeSessionFromProfile('K1'); }, 0)"); dialog(p); p.click('.sy-dialog .btn-sy-ok'); p.wait_for_timeout(1500)
        ap, k1 = K(db, 'appointments', 'A1'), K(db, 'ledger_sessions', 'K1')
        if T == 'another': ok('cardleave/another: the visit is done, the appointment stays open for the other one', k1['status'] == 'completed' and ap['status'] == 'confirmed', (k1['status'], ap['status']))
        if T == 'undated': ok('cardleave/undated: completed as before', k1['status'] == 'completed' and ap['status'] == 'completed', (k1['status'], ap['status']))
        if T == 'fail': ok('cardleave/fail: nothing written, and it says so', k1['status'] == 'planned' and ap['status'] == 'confirmed' and 'لم يُحفظ شيء' in p.inner_text('body') and not [x for x in db.writes if x[0] in ('teeth_status', 'audit_log')]
                           and not p.evaluate('SyLeave.held()'), (k1['status'], db.writes[-2:]))
        ok('cardleave/%s: zero JS errors' % T, not errs, errs[:2]); ctx.close()
    # جهازٌ متحرك: موعدُه يكتمل بعد نجاح رسمه لا قبله
    for T, bad in (('drawn', False), ('undrawn', True)):
        db = mk_db(lab=False); s = K(db, 'ledger_sessions', 'K1'); DK = 'denture-partial-acrylic'
        s.update({'parent_id': None, 'type': 'جهاز جزئي', 'description': 'جهاز جزئي', 'treatment_key': DK, 'unit_teeth': '35,36', 'arch': 'L', 'cost': 9000})
        db.t['teeth_status'] = [{'id': 't%d' % n, 'doctor_id': UID, 'patient_id': 'P1', 'tooth_num': str(n), 'surface': 'DENTURE', 'treatment_key': DK, 'status': 'planned', 'provider_id': None, 'review_at': None, 'unit_id': 'K1', 'denture_clasps': None} for n in (35, 36)]
        ctx, p, errs = page(b, db, 'patient-profile.html?id=P1', 1366, 768, 'light', 'ar')
        if bad: ctx.route('**/rest/v1/teeth_status*', lambda rt: rt.fulfill(status=400, content_type='application/json', body='{"code":"X","message":"no"}') if rt.request.method == 'PATCH' else rt.fallback())
        p.wait_for_function("typeof completeSessionFromProfile === 'function' && typeof sessions !== 'undefined' && sessions.some(function(s){return s.id==='K1';}) && !!window.SyDenture && SyDenture.mayUndo(sessions.filter(function(s){return s.id==='K1'})[0])", timeout=30000); p.wait_for_timeout(700)
        p.evaluate("setTimeout(function(){ completeSessionFromProfile('K1'); }, 0)"); dialog(p); p.click('.sy-dialog .btn-sy-ok'); p.wait_for_timeout(1800)
        ap, k1 = K(db, 'appointments', 'A1'), K(db, 'ledger_sessions', 'K1'); want = ('planned', 'confirmed') if bad else ('completed', 'completed')
        ok('cardleave/denture %s: %s' % (T, 'session back to planned, the appointment never completed' if bad else 'both completed'), (k1['status'], ap['status']) == want and not p.evaluate('SyLeave.held()'), (k1['status'], ap['status']))
        ok('cardleave/denture %s: zero JS errors' % T, not errs, errs[:2]); ctx.close()

# 02/01/2027: موعدٌ «عدم حضور»/«ملغى» · بطاقةٌ قديمة · ختمٌ سابق يبقى · إنهاءٌ انقطع بترك الصفحة يُستكمل
FK = lambda db, t, i: next((x for x in db.rows(t) if x['id'] == i), None)
READY = "typeof completeSessionFromProfile === 'function' && typeof sessions !== 'undefined' && sessions.some(function(s){return s.id==='K1';}) && !!window.SyApptFu && allAppointmentsForTl.length > 0"
OLD = time.strftime('%Y-%m-%d', time.localtime(time.time() - 5 * 86400))
def card_open(b, db, lang='ar', w=1366, h=768, theme='light'):
    ctx, p, errs = page(b, db, 'patient-profile.html?id=P1', w, h, theme, lang); p.wait_for_function(READY, timeout=30000); p.wait_for_timeout(700); return ctx, p, errs
def card_press(p):
    p.evaluate("setTimeout(function(){ completeSessionFromProfile('K1'); }, 0)"); t = dialog(p); p.click('.sy-dialog .btn-sy-ok'); p.wait_for_timeout(1500); return t
acts = lambda db: [x[2] for x in db.writes if x[0] == 'audit_log' and isinstance(x[2], dict)]

def sc_dead(b):
    # ١ — موعدٌ لم يحضره المريض أو أُلغي: يبقى كما هو، والعلاجُ يُفصل عنه بتاريخ اليوم
    for st, lang, w, h, theme, word in (('no_show', 'ar', 1366, 768, 'light', 'بقي موعده «عدم حضور»'), ('cancelled', 'en', 390, 844, 'dark', 'cancelled'), ('late', 'ar', 390, 844, 'light', 'بقي موعده «عدم حضور»')):
        db = mk_db(lab=False); a = FK(db, 'appointments', 'A1'); a.update({'date': OLD, 'arrived_at': None, 'seated_at': None}); FK(db, 'ledger_sessions', 'K1')['date'] = OLD
        if st != 'late': a['status'] = st
        ctx, p, errs = card_open(b, db, lang, w, h, theme)
        if st == 'late': a['status'] = 'no_show'   # سُجّل «عدم حضور» ليلاً والبطاقةُ مفتوحة
        t = card_press(p); k1 = FK(db, 'ledger_sessions', 'K1'); body = p.inner_text('body')
        ok('edges/%s: the appointment stays as it is' % st, a['status'] == ('cancelled' if st == 'cancelled' else 'no_show') and not a['dismissed_at'] and not [x for x in db.writes if x[0] == 'appointments'], a)
        ok('edges/%s: the visit is done today, detached from it' % st, k1['status'] == 'completed' and k1['date'] == TODAY and k1['appointment_id'] is None, k1)
        ok('edges/%s: the question says so first' % st, st == 'late' or ('يُفصل عنه' in t if lang == 'ar' else 'detached' in t and not AR_RE.search(re.sub('|'.join(CLINIC_DATA), '', t))), t[:400])
        ok('edges/%s: and the message after' % st, word in body, body[-400:])
        ok('edges/%s: nothing left asking, no pending record' % st, not p.evaluate('SyLeave.held()') and p.evaluate("localStorage.getItem('sydent.visit.tail')") is None)
        ok('edges/%s: zero JS errors' % st, not errs, errs[:2]); ctx.close()

def sc_stale(b):
    # ٢ — بطاقةٌ مفتوحة منذ ساعات: فُصل · نُقل لموعدٍ آخر · اكتمل · حُذف
    for T in ('detached', 'moved', 'done', 'deleted'):
        db = mk_db(lab=False); a = FK(db, 'appointments', 'A1')
        db.t['appointments'].append(dict(a, id='A2', time='12:00'))
        ctx, p, errs = card_open(b, db); k1 = FK(db, 'ledger_sessions', 'K1')
        if T == 'detached': k1['appointment_id'] = None
        if T == 'moved': k1['appointment_id'] = 'A2'
        if T == 'done': k1['status'] = 'completed'
        if T == 'deleted': db.t['ledger_sessions'] = [x for x in db.t['ledger_sessions'] if x['id'] != 'K1']
        card_press(p); k1 = FK(db, 'ledger_sessions', 'K1'); body = p.inner_text('body'); st = [FK(db, 'appointments', i)['status'] for i in ('A1', 'A2')]
        if T == 'detached': ok('edges/detached: completed at the first press, the old appointment untouched', k1['status'] == 'completed' and st == ['confirmed', 'confirmed'], (k1, st))
        if T == 'moved': ok('edges/moved: completed with the appointment it is on now', k1['status'] == 'completed' and st == ['confirmed', 'completed'], (k1, st))
        if T in ('done', 'deleted'): ok('edges/%s: says so, refreshes the card, writes nothing' % T, ('اكتمل من مكان آخر' if T == 'done' else 'حُذف من مكان آخر') in body and not [x for x in db.writes if x[0] in ('ledger_sessions', 'appointments', 'audit_log')]
            and p.evaluate("sessions.some(function(s){return s.id==='K1' && s.status==='planned'})") is False and st == ['confirmed', 'confirmed'], (db.writes[-2:], st))
        ok('edges/%s: nothing left asking' % T, not p.evaluate('SyLeave.held()')); ok('edges/%s: zero JS errors' % T, not errs, errs[:2]); ctx.close()

def sc_stamp(b):
    # ٣ — خروجٌ مسجَّل من قبل: الإكمالُ لا يغيّر وقتَه
    db = mk_db(lab=False, step='غسل أقنية'); STAMP = TODAY + 'T00:10:00+00:00'; FK(db, 'appointments', 'A1')['dismissed_at'] = STAMP
    ctx, p, errs = page(b, db, 'appointments.html', 1366, 768, 'light', 'ar'); open_modal(p); p.click('#dcmConfirmBtn'); p.wait_for_timeout(2500); a = FK(db, 'appointments', 'A1')
    ok('edges/stamp: completed, the first checkout time kept', a['status'] == 'completed' and a['dismissed_at'] == STAMP, a); ok('edges/stamp: zero JS errors', not errs, errs[:2]); ctx.close()

def sc_cut(b):
    # ٤ — تُركت الصفحة بلا سؤال (الآيفون) بعد الحفظ وقبل بقية الخطوات ⇒ تُستكمل عند فتح المواعيد أو البطاقة، مرةً واحدة
    def cut(db, url, go, slow_on):
        ctx, p, errs = page(b, db, url, 390, 844, 'light', 'ar'); held = []
        ctx.add_init_script("window.addEventListener = (function (f) { return function (t) { if (t === 'beforeunload') return; return f.apply(this, arguments); }; })(window.addEventListener);")
        p.goto(BASE + url, wait_until='domcontentloaded')
        def slow(rt): held.append(rt) if slow.on else rt.fallback()
        slow.on = False; ctx.route(slow_on, slow); go(p, slow); until = time.time() + 15
        while time.time() < until and not held: p.wait_for_timeout(100)
        rec = json.loads(p.evaluate("localStorage.getItem('sydent.visit.tail') || '[]'")); slow.on = False
        return ctx, p, errs, rec, held
    def from_modal(p, slow): open_modal(p); p.click('#dcmPlannedList .dcm-fu-pill[data-v="close"]'); slow.on = True; p.click('#dcmConfirmBtn')
    def from_card(p, slow):
        p.wait_for_function(READY, timeout=30000); p.wait_for_timeout(700)
        p.evaluate("setTimeout(function(){ completeSessionFromProfile('K1'); }, 0)"); dialog(p); slow.on = True; p.click('.sy-dialog .btn-sy-ok')
    WAIT = "(localStorage.getItem('sydent.visit.tail') === null)"
    for T, url, go, hang, back in (('appt→appt', 'appointments.html', from_modal, '**/rest/v1/teeth_status*', 'appointments.html'), ('appt→card', 'appointments.html', from_modal, '**/rest/v1/ledger_payments*', 'patient-profile.html?id=P1'),
                                   ('card→card', 'patient-profile.html?id=P1', from_card, '**/rest/v1/teeth_status*', 'patient-profile.html?id=P1'), ('card→appt', 'patient-profile.html?id=P1', from_card, '**/rest/v1/teeth_status*', 'appointments.html')):
        db = mk_db(lab=False); k1 = FK(db, 'ledger_sessions', 'K1')
        if hang.endswith('teeth_status*'):   # علاجٌ أساسيٌّ مرسومٌ «مخطّطاً» على المخطط
            k1.update({'parent_id': None, 'type': 'قلع', 'description': 'قلع', 'tooth_num': '46', 'surface': 'WHOLE', 'treatment_key': 'extracted', 'cost': 5000})
            db.t['teeth_status'] = [{'id': 't46', 'doctor_id': UID, 'patient_id': 'P1', 'tooth_num': '46', 'surface': 'WHOLE', 'treatment_key': 'extracted', 'status': 'planned', 'provider_id': None, 'review_at': None, 'unit_id': None}]
        lab = T.startswith('appt'); db.t['lab_orders'] = [{'id': 'O9', 'doctor_id': UID, 'patient_id': 'P1', 'session_id': None, 'appointment_id': 'A1', 'lab_id': 'L1', 'work_type': 'تاج زركون', 'status': 'received', 'stages': None, 'stage_idx': None, 'tooth_num': '36', 'cost': 0, 'currency': 'SYP', 'date_sent': '2026-12-02'}] if lab else []
        if k1['parent_id'] is None:
            def go2(p, slow):
                p.wait_for_function("typeof openDismissedCompleteModal === 'function' && typeof sessionsByAppt !== 'undefined' && (sessionsByAppt['A1']||[]).length === 1", timeout=30000); p.wait_for_timeout(700)
                p.evaluate("openDismissedCompleteModal('A1')"); p.wait_for_timeout(700); slow.on = True; p.click('#dcmConfirmBtn')
            go = go2 if lab else go
        ctx, p, errs, rec, held = cut(db, url, go, hang); a = FK(db, 'appointments', 'A1'); calls0 = len(db.rpc_calls); log0 = len(acts(db))
        ok('edges/cut %s: saved together, the rest still pending on the device — ids only' % T, FK(db, 'ledger_sessions', 'K1')['status'] == 'completed' and a['status'] == 'completed' and len(rec) == 1 and rec[0]['sessions'] == ['K1'] and not AR_RE.search(json.dumps(rec, ensure_ascii=False)), (a['status'], rec))
        p.goto(BASE + back, wait_until='domcontentloaded'); drop(held); p.wait_for_timeout(1200)   # الصفحةُ أُغلقت والنداءُ معلّق
        if T == 'appt→card':   # المخبرُ والسجل من صفحة المواعيد
            p.wait_for_function("(JSON.parse(localStorage.getItem('sydent.visit.tail')||'[]')[0]||{done:{}}).done.close === 1", timeout=30000); p.wait_for_timeout(1500)
            ok('edges/cut %s: the card finished its part, the lab order waits for the appointments page' % T, FK(db, 'ledger_sessions', 'B1')['followup_state'] == 'closed' and db.rows('lab_orders')[0]['status'] == 'received')
            p.goto(BASE + 'appointments.html', wait_until='domcontentloaded')
        try: p.wait_for_function(WAIT, timeout=30000)
        except Exception: pass
        p.wait_for_timeout(1500); names = [n for n, _ in db.rpc_calls[calls0:]]
        ok('edges/cut %s: no pending record left' % T, p.evaluate(WAIT), p.evaluate("localStorage.getItem('sydent.visit.tail')"))
        if k1['parent_id'] is None: ok('edges/cut %s: the chart follows' % T, [x['status'] for x in db.rows('teeth_status') if x['tooth_num'] == '46'] == ['completed'], db.rows('teeth_status'))
        if lab: ok('edges/cut %s: the lab order is delivered' % T, db.rows('lab_orders')[0]['status'] == 'delivered')
        new = [x for x in acts(db)[log0:] if 'استُكمل' in (x.get('description') or '')]
        ok('edges/cut %s: one line in the log, the session and appointment not written again' % T, len(new) == 1 and 'complete_appt_visit' not in names, (new, names))
        n = len(db.writes); p.reload(wait_until='domcontentloaded'); p.wait_for_timeout(3500)
        ok('edges/cut %s: opening again repeats nothing' % T, not [x for x in db.writes[n:] if x[0] in ('teeth_status', 'lab_orders', 'audit_log', 'ledger_sessions', 'appointments')], db.writes[n:][:3])
        ok('edges/cut %s: zero JS errors' % T, not errs, errs[:2]); ctx.close()

def sc_unsaved(b):
    # لم يُحفظ شيء (انقطع النداءُ قبل وصوله) ⇒ السجلُّ يُرمى ولا يُكتب شيء · وسجلُّ حسابٍ آخر لا يُمسّ
    db = mk_db(lab=False); ctx, p, errs = page(b, db, 'appointments.html', 1366, 768, 'light', 'ar'); p.wait_for_timeout(1500)
    p.evaluate("""(function(u){var r=function(id,uid){return {id:id,uid:uid,at:Date.now(),kind:'appt',appt:'A1',patient:'P1',sessions:['K1'],prov:null,late:false,labs:true,close:['B1'],done:{},tries:0}};localStorage.setItem('sydent.visit.tail',JSON.stringify([r('K1',u),r('other','someone-else')]));})""" + "('%s')" % UID)
    for i in range(3):   # جوابٌ من نسخةٍ محفوظة على نتٍ سيّئ قد يبدو «لم يُحفظ» ⇒ يُرمى بالنظرة الثالثة لا الأولى
        p.reload(wait_until='domcontentloaded'); p.wait_for_function("typeof appointments !== 'undefined' && appointments.length > 0", timeout=30000); p.wait_for_timeout(1500)
        left = p.evaluate("JSON.parse(localStorage.getItem('sydent.visit.tail') || '[]').map(function(r){return r.id})")
        ok('edges/unsaved: look %d' % (i + 1), left == (['other'] if i == 2 else ['other', 'K1']), left)
    ok('edges/unsaved: nothing was saved, so nothing is written', FK(db, 'ledger_sessions', 'K1')['status'] == 'planned' and FK(db, 'ledger_sessions', 'B1')['followup_state'] == 'open' and not [x for x in db.writes if x[0] in ('teeth_status', 'audit_log', 'ledger_sessions', 'appointments')], db.writes[-2:])
    ok('edges/unsaved: another account\'s record is left alone', p.evaluate("JSON.parse(localStorage.getItem('sydent.visit.tail'))[0].uid") == 'someone-else'); ctx.close()


SCEN = {'dead': sc_dead, 'stale': sc_stale, 'stamp': sc_stamp, 'cut': sc_cut, 'unsaved': sc_unsaved, 'cardleave': sc_cardleave, 'modal': sc_modal, 'close': sc_close, 'keep': sc_keep, 'leave': sc_leave, 'dash': sc_dash, 'card': sc_card}
MUTANTS = [
    ('موعدُ «عدم حضور» يكتمل بعلاج البطاقة', 'dead', 'patient-profile.html', "if (_dead && !PP_APPT_DEAD[_dead.status]) _dead = null;", "_dead = null;"),
    ('الزيارةُ بتاريخ يومٍ لم يحضره', 'dead', 'patient-profile.html', "if (sess.parent_id) _p1.date = toDay(); }", "}"),
    ('البطاقةُ تكتب على حالتها القديمة', 'stale', 'patient-profile.html', "var _fr = sess.appointment_id ? await ppVisitFresh(sess) : null;", "var _fr = null;"),
    ('الإكمالُ يكتب فوق ختم الخروج الأول', 'stamp', 'appt-time.js', "a.id === apptId && a.dismissed_at; })) return true;", "false; })) return true;"),
    ('لا سجلَّ قبل الحفظ', 'cut', 'supabase-init.js', "        store({ id: id, uid: o.uid,", "        if (0) store({ id: id, uid: o.uid,"),
    ('صفحةُ المواعيد لا تستكمل', 'cut', 'appointments.html', "  apptTailResume().catch(", "  Promise.resolve().catch("),
    ('البطاقةُ لا تستكمل', 'cut', 'patient-profile.html', "ppTailResume().catch(", "Promise.resolve().catch("),
    ('المقطوعُ عند الإغلاق يُعلَّم تامّاً', 'cut', 'supabase-init.js', "lost: function () { fails++; }", "lost: function () { }"),
    ('يُستكمل ما لم يُحفظ', 'unsaved', 'appointments.html', "var list = (q.data || []).filter(function (s) { return (s.status || 'completed') === 'completed'; });", "var list = (q.data || []);"),
    ('سجلُّ حسابٍ آخر يُستكمل', 'unsaved', 'supabase-init.js', "return r.uid === uid && (!pick || pick(r));", "return (!pick || pick(r));"),
    ('النافذةُ تعرض النوعَ بلا الخطوة', 'modal', 'appt-time.js', "window.SyApptFu.name(s0)", "(s.type || 'علاج')"),
    ('«0» بدل «ضمن العلاج»', 'modal', 'appt-time.js', "(isFu ? '<span>ضمن العلاج</span>' : fmtCost(s.cost) + ' ' + _apptCurLblOf(s.currency))", "fmtCost(s.cost) + ' ' + _apptCurLblOf(s.currency)"),
    ('لا خيارَ تحت السطر', 'modal', 'appt-time.js', "+ (isFu ? dcmFuBlockHtml() : '')", "+ ''"),
    ('الافتراضيُّ لا يقرأ الزيارات الباقية', 'modal', 'appt-time.js', "dcmFuSet(row, (fin && !rest.length && !midStage) ? 'close' : 'open');", "dcmFuSet(row, (fin && !midStage) ? 'close' : 'open');"),
    ('الافتراضيُّ «اكتمل» لأي خطوة', 'modal', 'appt-time.js', "dcmFuSet(row, (fin && !rest.length && !midStage) ? 'close' : 'open');", "dcmFuSet(row, (!rest.length && !midStage) ? 'close' : 'open');"),
    ('الخطوةُ المركّبة لا تُقرأ', 'modal', 'appt-followup.js', ".split(/\\s*[·،,+]\\s*/)", ".split(/\\n/)"),
    ('النقرُ على الخيار يُلغي تحديدَ السطر', 'modal', 'appt-time.js', "padding-inline-start:30px;cursor:default;\" onclick=\"event.stopPropagation()\">'", "padding-inline-start:30px;cursor:default;\">'"),
    ('الخيارُ يبقى ظاهراً بسطرٍ غير محدّد', 'modal', 'appointments.css', '.dcm-row[data-checked="0"] .dcm-fu { display: none !important; }', ''),
    ('«مستمر» بلا ترجمة', 'modal', 'i18n-en.js', "    '⏳ مستمر': '⏳ Ongoing',\n", ''),
    ('الإكمالُ يتجاهل «اكتمل»', 'close', 'appt-time.js', "  window._apptFuChoices = (typeof dcmFuChoices === 'function') ? dcmFuChoices() : null;", '  window._apptFuChoices = null;'),
    ('الإغلاقُ بلا سؤالٍ رغم الزيارة الباقية والمخبر', 'close', 'appt-followup.js', 'if (opts.ask || planned.length || labs.length || !info.labsOk) {', 'if (false) {'),
    ('«مستمر» يُسأل/يُغلق', 'keep', 'appointments.html', "      if (_fb.v === 'open') continue;\n", ""),
    ('M309 للبطاقة: الموعدُ يُكتب بعد الحسابات', 'cardleave', 'patient-profile.html', "complete: _last && !_late });", "complete: false });"),
    ('M309 للبطاقة: الموعدُ قبل رسم الجهاز', 'cardleave', 'patient-profile.html', "complete: _last && !_late });", "complete: _last });"),
    ('M309 للبطاقة: موعدٌ عليه علاجٌ آخر يكتمل', 'cardleave', 'patient-profile.html', "(_fr ? !_fr.others :", "(_fr ? true :"),
    ('M309 للبطاقة: «خرج» يبقى حتى إعادة التحميل', 'cardleave', 'patient-profile.html', "{ a.status = 'completed'; if (_apptDone.dismissed_at)", "{ if (false)"),
    ('M309 للبطاقة: المتصفحُ لا يسأل', 'cardleave', 'patient-profile.html', "var _leave = window.SyLeave ? window.SyLeave.hold() : function(){};", "var _leave = function(){};"),
    ('M309 للبطاقة: الحارسُ يعلق بعد الفشل', 'cardleave', 'patient-profile.html', "    else if (_vis.error) {\n      _leave(); if (_tail)", "    else if (_vis.error) {\n      if (_tail)"),
    ('M309: النافذةُ تُغلق عند الضغط', 'leave', 'appt-time.js', "  dcmBusy(true, 'dcmConfirmBtn');", "  dcmClose();"),
    ('M309: المتصفحُ لا يسأل', 'leave', 'supabase-init.js', "if (n++ === 0) window.addEventListener('beforeunload', ask);", "n++;"),
    ('M309: الموعدُ لا يكتمل مع العلاج', 'leave', 'appointments.html', "    complete: _isFullSet,", "    complete: false,"),
    ('M309: «جارٍ الحفظ…» بلا ترجمة', 'leave', 'i18n-en.js', '  "⏳ جارٍ الحفظ…": "⏳ Saving…",\n', ''),
    ('M309: الفشلُ يُغلق النافذة', 'leave', 'appointments.html', "    if (dismissOpts) dismissOpts.retry = _vis.retry;\n", ""),
    ('البطاقةُ لا تسأل', 'card', 'patient-profile.html', '  if (sess.parent_id && window.SyApptFu && window.SyApptFu.closeAfter && !window.__historyMode) {', '  if (false) {'),
    ('البطاقةُ لا تعكس الإغلاق', 'card', 'patient-profile.html', "        if (_fuB) { _fuB.followup_state = 'closed'; _fuB.followup_reason = null; }", ''),
    ('سؤالُ اللوحة بالنوع وحده', 'dash', 'index.html', "summary = '«' + _fuNm(s) + area + costPart + '»';", "summary = '«' + (s.type || 'علاج') + area + costPart + '»';"),
]

def main():
    with sync_playwright() as pw:
        b = pw.chromium.launch()
        if not SELF:
            only = [a for a in sys.argv[1:] if a in SCEN]
            for k, fn in SCEN.items():
                if only and k not in only: continue
                try: fn(b)
                except Exception as e: FAILS.append(k + ': ' + str(e)[:300])
            b.close()
            if FAILS:
                for f in FAILS: print('❌ ' + f)
                sys.exit(1)
            print('dom-smoke/fu-close ✅ %d توكيداً على الصفحات الحقيقية' % N[0]); return
        bit = 0; only = [x for x in sys.argv[1:] if x in SCEN]; todo = [m for m in MUTANTS if not only or m[1] in only]
        lost = [m[0] for m in todo if m[3] not in open(os.path.join(ROOT, m[2]), encoding='utf-8').read()]
        if lost: print('❌ طفرةٌ بلا مرساة: ' + ' · '.join(lost)); sys.exit(1)   # داخل الصفحة تُعطّل الملفَّ فتبدو «مكشوفة»
        for why, scen, f, a, r in todo:
            t0 = time.time()
            MUT.clear(); MUT[f] = (a, r); FAILS.clear()
            try: SCEN[scen](b)
            except Bite: bit += 1; continue
            except Exception as e:
                if 'بلا مرساة' in str(e): print('❌ طفرةٌ بلا مرساة: ' + why); sys.exit(1)
                bit += 1; continue
            finally:
                for c in CTXS:
                    try: c.close()
                    except Exception: pass
                CTXS.clear()
                if os.environ.get('FU_TIME'): print('%5.1f %s %s' % (time.time() - t0, scen, why), file=sys.stderr)
            print('❌ الطفرة لم تُكشف: ' + why)
        b.close()
        if bit != len(todo): sys.exit(1)
        print('dom-smoke/fu-close ✅ %d/%d طفرة' % (bit, len(todo)))

main()
